import { createClient } from '@supabase/supabase-js';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ObjectStorage } from './types';

/** Storage of the database Supabase project, in one private bucket. */
export function createSupabaseStorage(options: { url: string; secretKey: string; bucket?: string }): ObjectStorage {
  const bucketName = options.bucket ?? 'media';
  const client = createClient(options.url, options.secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const bucket = client.storage.from(bucketName);

  // A page that lists a project's files asks for hundreds of links at once. One request each would open hundreds of
  // connections to the storage service, which it refuses: links asked for in the same moment are signed together,
  // a few hundred per request.
  type Waiting = { key: string; resolve: (url: string) => void; reject: (error: Error) => void };
  const waiting = new Map<number, Waiting[]>();
  const BATCH = 200;
  const flush = async (expiresInSeconds: number) => {
    const asked = waiting.get(expiresInSeconds) ?? [];
    waiting.delete(expiresInSeconds);
    for (let at = 0; at < asked.length; at += BATCH) {
      const part = asked.slice(at, at + BATCH);
      try {
        const { data, error } = await bucket.createSignedUrls([...new Set(part.map((entry) => entry.key))], expiresInSeconds);
        if (error || !data) throw new Error(error?.message ?? 'no answer');
        const links = new Map(data.map((entry) => [entry.path, entry.signedUrl]));
        for (const entry of part) {
          const link = links.get(entry.key);
          if (link) entry.resolve(link);
          else entry.reject(new Error(`Could not sign ${entry.key}: it is not in storage.`));
        }
      } catch (error) {
        for (const entry of part) entry.reject(new Error(`Could not sign ${entry.key}: ${(error as Error).message}`));
      }
    }
  };
  const downloadUrl = (key: string, expiresInSeconds: number) =>
    new Promise<string>((resolve, reject) => {
      const list = waiting.get(expiresInSeconds);
      if (list) return void list.push({ key, resolve, reject });
      waiting.set(expiresInSeconds, [{ key, resolve, reject }]);
      setImmediate(() => void flush(expiresInSeconds));
    });

  return {
    async createUploadTarget(key, contentType) {
      const { data, error } = await bucket.createSignedUploadUrl(key, { upsert: true });
      if (error) throw new Error(`Could not prepare the upload of ${key}: ${error.message}`);
      return { url: data.signedUrl, method: 'PUT', headers: { 'content-type': contentType, 'x-upsert': 'true' } };
    },
    createDownloadUrl: downloadUrl,
    async size(key) {
      const { data, error } = await bucket.info(key);
      if (error || !data) return null;
      return data.size ?? null;
    },
    async readText(key) {
      const { data, error } = await bucket.download(key);
      return error || !data ? null : data.text();
    },
    async downloadTo(key, file) {
      // Streamed, so a long video never has to fit in memory.
      const response = await fetch(await downloadUrl(key, 600));
      if (!response.ok || !response.body) throw new Error(`Could not download ${key}: ${response.status}`);
      await mkdir(dirname(file), { recursive: true });
      await pipeline(Readable.fromWeb(response.body as import('node:stream/web').ReadableStream), createWriteStream(file));
    },
    async putText(key, text, contentType) {
      const { error } = await bucket.upload(key, Buffer.from(text), { contentType, upsert: true });
      if (error) throw new Error(`Could not store ${key}: ${error.message}`);
    },
    async uploadFrom(key, file, contentType) {
      const { error } = await bucket.upload(key, createReadStream(file), { contentType, upsert: true, duplex: 'half' });
      if (error) throw new Error(`Could not upload ${key}: ${error.message}`);
    },
    async copy(from, to) {
      // Supabase refuses to copy onto an existing object, so clear the way first.
      await bucket.remove([to]);
      const { error } = await bucket.copy(from, to);
      if (error) throw new Error(`Could not copy ${from}: ${error.message}`);
    },
    async remove(keys) {
      for (let start = 0; start < keys.length; start += 500) {
        const { error } = await bucket.remove(keys.slice(start, start + 500));
        if (error) throw new Error(`Could not remove files: ${error.message}`);
      }
    },
  };
}
