import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { ObjectStorage } from './types';

export interface MemoryStorage extends ObjectStorage {
  /** Test helper: what a client's PUT to an upload target would have stored. */
  put(key: string, bytes: Uint8Array | string): void;
  keys(): string[];
  read(key: string): Buffer | undefined;
}

/** Storage kept in a Map, for tests. Same contract as the Supabase one. */
export function createMemoryStorage(): MemoryStorage {
  const objects = new Map<string, Buffer>();
  return {
    put: (key, bytes) => void objects.set(key, Buffer.from(bytes)),
    keys: () => [...objects.keys()].sort(),
    read: (key) => objects.get(key),
    async createUploadTarget(key, contentType) {
      return { url: `memory://upload/${key}`, method: 'PUT', headers: { 'content-type': contentType } };
    },
    async createDownloadUrl(key, expiresInSeconds) {
      return `memory://download/${key}?expires=${expiresInSeconds}`;
    },
    async size(key) {
      return objects.get(key)?.byteLength ?? null;
    },
    async readText(key) {
      return objects.get(key)?.toString('utf8') ?? null;
    },
    async downloadTo(key, file) {
      const bytes = objects.get(key);
      if (!bytes) throw new Error(`Could not download ${key}: not found`);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, bytes);
    },
    async putText(key, text) {
      objects.set(key, Buffer.from(text));
    },
    async uploadFrom(key, file) {
      objects.set(key, await readFile(file));
    },
    async copy(from, to) {
      const bytes = objects.get(from);
      if (!bytes) throw new Error(`Could not copy ${from}: not found`);
      objects.set(to, Buffer.from(bytes));
    },
    async remove(keys) {
      for (const key of keys) objects.delete(key);
    },
  };
}
