import type { Db } from '@contentskills/db';
import { sealSecret } from '@contentskills/shared';

export interface SecretService {
  /** False when the service has no sealing key, so secrets cannot be stored. */
  readonly available: boolean;
  status(userId: string): Promise<{ elevenlabs: { hint: string } | null }>;
  has(userId: string, name: 'elevenlabs'): Promise<boolean>;
  set(userId: string, name: 'elevenlabs', value: string): Promise<void>;
  remove(userId: string, name: 'elevenlabs'): Promise<void>;
}

/** Stores users' own service keys sealed. The API can seal; only a worker running that user's job opens one. */
export function makeSecretService(deps: { db: Db; secretsKey?: string }): SecretService {
  const { db, secretsKey } = deps;
  return {
    available: Boolean(secretsKey),
    async status(userId) {
      const row = await db.selectFrom('user_secrets').select('hint').where('user_id', '=', userId).where('name', '=', 'elevenlabs').executeTakeFirst();
      return { elevenlabs: row ? { hint: row.hint } : null };
    },
    async has(userId, name) {
      return Boolean(await db.selectFrom('user_secrets').select('name').where('user_id', '=', userId).where('name', '=', name).executeTakeFirst());
    },
    async set(userId, name, value) {
      if (!secretsKey) throw new Error('No SECRETS_KEY configured.');
      const values = { sealed: sealSecret(value, secretsKey), hint: value.slice(-4), updated_at: new Date() };
      await db
        .insertInto('user_secrets')
        .values({ user_id: userId, name, ...values })
        .onConflict((conflict) => conflict.columns(['user_id', 'name']).doUpdateSet(values))
        .execute();
    },
    async remove(userId, name) {
      await db.deleteFrom('user_secrets').where('user_id', '=', userId).where('name', '=', name).execute();
    },
  };
}
