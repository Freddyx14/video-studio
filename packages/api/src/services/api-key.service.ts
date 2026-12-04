import type { ApiKey } from '@contentskills/api-schema';
import { createHash, randomBytes } from 'node:crypto';
import { iso, type Db } from '@contentskills/db';

export const API_KEY_PREFIX = 'csk_';
export const MAX_API_KEYS = 20;

export interface ApiKeyService {
  /** The full key is returned here once and never again. */
  create(userId: string, name: string): Promise<{ key: string; record: ApiKey } | 'limit_reached'>;
  list(userId: string): Promise<ApiKey[]>;
  revoke(userId: string, id: string): Promise<boolean>;
  /** Who a key belongs to, or null when it is unknown or revoked. */
  authenticate(key: string): Promise<{ userId: string; email: string | null } | null>;
}

const hash = (key: string) => createHash('sha256').update(key).digest('hex');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function makeApiKeyService(db: Db): ApiKeyService {
  const toKey = (row: { id: string; name: string; prefix: string; last_used_at: Date | null; created_at: Date }): ApiKey => ({
    id: row.id,
    name: row.name,
    prefix: row.prefix,
    lastUsedAt: row.last_used_at ? iso(row.last_used_at) : null,
    createdAt: iso(row.created_at),
  });
  const COLUMNS = ['id', 'name', 'prefix', 'last_used_at', 'created_at'] as const;

  return {
    async create(userId, name) {
      const existing = await db.selectFrom('api_keys').select((eb) => eb.fn.countAll<string>().as('n')).where('user_id', '=', userId).executeTakeFirstOrThrow();
      if (Number(existing.n) >= MAX_API_KEYS) return 'limit_reached';
      const key = `${API_KEY_PREFIX}${randomBytes(32).toString('base64url')}`;
      const row = await db
        .insertInto('api_keys')
        .values({ user_id: userId, name: name.trim(), prefix: key.slice(0, 12), key_hash: hash(key) })
        .returning(COLUMNS)
        .executeTakeFirstOrThrow();
      return { key, record: toKey(row) };
    },
    async list(userId) {
      const rows = await db.selectFrom('api_keys').select(COLUMNS).where('user_id', '=', userId).orderBy('created_at', 'desc').execute();
      return rows.map(toKey);
    },
    async revoke(userId, id) {
      if (!UUID.test(id)) return false;
      const result = await db.deleteFrom('api_keys').where('user_id', '=', userId).where('id', '=', id).executeTakeFirst();
      return result.numDeletedRows > 0n;
    },
    async authenticate(key) {
      if (!key.startsWith(API_KEY_PREFIX)) return null;
      const row = await db
        .selectFrom('api_keys')
        .innerJoin('users', 'users.id', 'api_keys.user_id')
        .select(['api_keys.id', 'api_keys.user_id', 'api_keys.last_used_at', 'users.email'])
        .where('api_keys.key_hash', '=', hash(key))
        .executeTakeFirst();
      if (!row) return null;
      // Refresh "last used" at most once a minute, so a busy key is not a write per request.
      if (!row.last_used_at || Date.now() - new Date(row.last_used_at).getTime() > 60_000) {
        await db.updateTable('api_keys').set({ last_used_at: new Date() }).where('id', '=', row.id).execute();
      }
      return { userId: row.user_id, email: row.email };
    },
  };
}
