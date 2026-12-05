import type { Db } from '@contentskills/db';
import { startTestDatabase } from '@contentskills/db/testing';
import { ApiSpec, createApiClient, type ApiClient } from '@contentskills/api-schema';
import { createMemoryQueue } from '@contentskills/queue';
import { createTokenVerifier } from '@contentskills/shared';
import { createMemoryStorage, type MemoryStorage } from '@contentskills/storage';
import type { FastifyInstance } from 'fastify';
import { SignJWT } from 'jose';
import { makeDeps } from '../src/deps';
import { buildServer } from '../src/server';

export const AUTH_URL = 'http://auth.test';
export const SECRET = 'test-secret-that-is-at-least-32-bytes-long';
export const PREVIEW_SECRET = 'preview-secret-for-tests-only-0123456789';
export const SECRETS_KEY = Buffer.alloc(32, 7).toString('base64');
export const USER_A = '7b0b6a7e-5d1c-4a0e-9a53-0d6c3a1f2b10';
export const USER_B = '1c9d2f4a-8e3b-4c6d-a1f0-5b7e9d2c4a68';

export function sign(
  userId: string,
  options: { secret?: string; expires?: string; email?: string; clientId?: string } = {},
): Promise<string> {
  return new SignJWT({
    email: options.email ?? `${userId.slice(0, 4)}@example.com`,
    // Supabase puts the OAuth client's id in tokens it issues to that client.
    ...(options.clientId ? { client_id: options.clientId } : {}),
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(`${AUTH_URL}/auth/v1`)
    .setAudience('authenticated')
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(options.expires ?? '5m')
    .sign(new TextEncoder().encode(options.secret ?? SECRET));
}

export interface Harness {
  app: FastifyInstance;
  db: Db;
  pg: Awaited<ReturnType<typeof startTestDatabase>>['pg'];
  baseUrl: string;
  storage: MemoryStorage;
  queue: ReturnType<typeof createMemoryQueue>;
  /** The real typed client over real HTTP, so spec, server and client are tested together. */
  api: ApiClient<typeof ApiSpec>;
  /** Sets who the next calls are made as: a token, an API key, or null for nobody. */
  as(token: string | null): void;
  close(): Promise<void>;
}

export async function startHarness(options: { allowCustomCode?: boolean; allowThemePython?: boolean; localOnly?: boolean } = {}): Promise<Harness> {
  let token: string | null = null;
  const { db, pg } = await startTestDatabase();
  const storage = createMemoryStorage();
  const queue = createMemoryQueue();
  const app = await buildServer(
    makeDeps({
      db,
      storage,
      queue,
      verifier: createTokenVerifier({ authUrl: AUTH_URL, jwtSecret: SECRET }),
      libraryAssetsUrl: 'https://assets.test/library/',
      allowCustomCode: options.allowCustomCode,
      allowThemePython: options.allowThemePython,
      secretsKey: SECRETS_KEY,
      // No network in tests: only this made-up public site counts as public.
      isPublicUrl: async (url) => url.startsWith('https://news.example/'),
    }),
    { webOrigins: ['http://localhost:3000'], logLevel: 'silent', preview: { url: 'http://preview.test', secret: PREVIEW_SECRET }, localOnly: options.localOnly },
  );
  const baseUrl = await app.listen({ port: 0, host: '127.0.0.1' });
  return {
    app,
    db,
    pg,
    baseUrl,
    storage,
    queue,
    api: createApiClient(ApiSpec, { baseUrl, getToken: () => token }),
    as: (next) => {
      token = next;
    },
    close: async () => {
      await app.close();
      await db.destroy();
    },
  };
}
