import { describe, expect, it } from 'vitest';
import { connectionFrom, type RedisOptions } from '../src/index';

// BullMQ's ConnectionOptions is a union (a single Redis, a cluster, a ready client); connectionFrom always
// returns the first, so the test reads its plain fields.
type Plain = { host?: string; port?: number; username?: string; password?: string; db?: number; tls?: object; maxRetriesPerRequest?: number | null };
const plain = (url: string, options?: RedisOptions) => connectionFrom(url, options) as Plain;

const TLS = 'rediss://:s3cret@redis.example:6380';
const NO_TLS = 'redis://127.0.0.1:6379';

describe('how the queue reaches Redis', () => {
  it('verifies the certificate of a rediss: address unless it is told not to', () => {
    for (const options of [undefined, {}, { rejectUnauthorized: true }, { rejectUnauthorized: undefined }]) {
      const { tls } = plain(TLS, options);
      expect(tls, JSON.stringify(options)).toStrictEqual({});
      expect(tls).not.toHaveProperty('rejectUnauthorized');
    }
  });

  it('stays on TLS but skips the check for a self-signed certificate', () => {
    expect(plain(TLS, { rejectUnauthorized: false }).tls).toStrictEqual({ rejectUnauthorized: false });
  });

  it('uses no TLS for a redis: address, whatever the setting', () => {
    for (const options of [undefined, { rejectUnauthorized: true }, { rejectUnauthorized: false }]) {
      expect(plain(NO_TLS, options).tls, JSON.stringify(options)).toBeUndefined();
    }
  });

  it('reads the rest of the address the same way with the setting as without', () => {
    const address = 'rediss://worker:p%40ss@redis.example:6380/2';
    const expected = { host: 'redis.example', port: 6380, username: 'worker', password: 'p@ss', db: 2, maxRetriesPerRequest: null };
    expect(plain(address)).toMatchObject(expected);
    expect(plain(address, { rejectUnauthorized: false })).toMatchObject(expected);
  });
});
