import { Kysely, PostgresDialect, sql, type Dialect } from 'kysely';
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

/**
 * A review note's `sent_at` when it is sent, or changed after being sent. A listener acknowledges the note by this
 * time, so it is always later than the one before, and in whole milliseconds, which is all a JSON timestamp carries.
 */
export const nextSentAt = sql<Date>`greatest(date_trunc('milliseconds', now()), date_trunc('milliseconds', review_marks.sent_at) + interval '1 millisecond')`;

export const iso = (value: Date | string): string => new Date(value).toISOString();
