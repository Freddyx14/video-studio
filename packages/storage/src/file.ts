import { createHmac, timingSafeEqual } from 'node:crypto';
import { copyFile, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, normalize, sep } from 'node:path';
import type { ObjectStorage } from './types';

export interface FileStorage extends ObjectStorage {
  /** The file an object is kept in. Throws for a key that would leave the folder. */
  fileOf(key: string): string;
  /** Whether a link this storage handed out is genuine and still good. */
  allows(method: 'GET' | 'PUT', key: string, expires: string | undefined, signature: string | undefined): boolean;
}

/**
 * Object storage in a folder on this computer, for running the whole service on one machine: the same
 * contract as the hosted one. Links are signed and time-limited like the hosted ones; whoever serves them
 * (the local server) asks `allows` before reading or writing a byte.
 */
export function createFileStorage(options: { dir: string; baseUrl: string; secret: string; now?: () => number }): FileStorage {
  const root = normalize(options.dir);
  const now = options.now ?? Date.now;
  const fileOf = (key: string) => {
    const file = normalize(join(root, key));
    if (!file.startsWith(root + sep) || key.includes('\0')) throw new Error('That is not a file of this storage.');
    return file;
  };
  const sign = (method: string, key: string, expires: number) => createHmac('sha256', options.secret).update(`${method}\n${key}\n${expires}`).digest('base64url');
  const link = (method: 'GET' | 'PUT', key: string, seconds: number) => {
    const expires = Math.floor(now() / 1000) + seconds;
    return `${options.baseUrl.replace(/\/+$/, '')}/${key.split('/').map(encodeURIComponent).join('/')}?expires=${expires}&signature=${sign(method, key, expires)}`;
  };
  const put = async (key: string, bytes: Buffer | string) => {
    const file = fileOf(key);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, bytes);
  };

  return {
    fileOf,
    allows(method, key, expires, signature) {
      const until = Number(expires);
      if (!signature || !Number.isFinite(until) || until * 1000 < now()) return false;
      const [given, wanted] = [Buffer.from(signature), Buffer.from(sign(method, key, until))];
      return given.length === wanted.length && timingSafeEqual(given, wanted);
    },
    async createUploadTarget(key, contentType) {
      return { url: link('PUT', key, 3600), method: 'PUT', headers: { 'content-type': contentType } };
    },
    async createDownloadUrl(key, expiresInSeconds) {
      return link('GET', key, expiresInSeconds);
    },
    async size(key) {
      try {
        const info = await stat(fileOf(key));
        return info.isFile() ? info.size : null;
      } catch {
        return null;
      }
    },
    async readText(key) {
      try {
        return await readFile(fileOf(key), 'utf8');
      } catch {
        return null;
      }
    },
    async downloadTo(key, file) {
      await mkdir(dirname(file), { recursive: true });
      await copyFile(fileOf(key), file);
    },
    putText: (key, text) => put(key, text),
    async uploadFrom(key, file) {
      await mkdir(dirname(fileOf(key)), { recursive: true });
      await copyFile(file, fileOf(key));
    },
    async copy(from, to) {
      await mkdir(dirname(fileOf(to)), { recursive: true });
      await copyFile(fileOf(from), fileOf(to));
    },
    async remove(keys) {
      await Promise.all(keys.map((key) => rm(fileOf(key), { force: true })));
    },
  };
}
