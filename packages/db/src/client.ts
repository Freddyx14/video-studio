import { Kysely, PostgresDialect, type Dialect } from 'kysely';
import pg from 'pg';
import type { Database } from './schema';

export type Db = Kysely<Database>;

/** Any Kysely dialect: Postgres in production, an in-process Postgres in tests. */
export const createDbFromDialect = (dialect: Dialect): Db => new Kysely<Database>({ dialect });

/**
 * The only database client in the system. It connects as a privileged role and
 * so bypasses RLS: every query must be scoped to the user by hand.
 */
export function createDb(connectionString: string): Db {
  return createDbFromDialect(new PostgresDialect({ pool: new pg.Pool({ connectionString, max: 10 }) }));
}

/** jsonb columns take their value as JSON text. */
export const json = (value: unknown): string => JSON.stringify(value);

export const isUniqueViolation = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && (error as { code?: string }).code === '23505';

export const iso = (value: Date | string): string => new Date(value).toISOString();
