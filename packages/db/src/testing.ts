import { PGlite } from '@electric-sql/pglite';
import { PGliteDialect } from 'kysely-pglite-dialect';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createDbFromDialect, type Db } from './client';

const MIGRATIONS = join(import.meta.dirname, '../../../supabase/migrations');

// The parts of a Supabase project the migrations refer to but do not create.
const SUPABASE_STUBS = `
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create schema storage;
  create table storage.buckets (id text primary key, name text not null, public boolean default false, file_size_limit bigint);
`;

/**
 * A real Postgres, in process, with the project's real migrations applied: tests
 * exercise the same SQL and the same queries that run in production.
 */
export async function startTestDatabase(): Promise<{ db: Db; pg: PGlite }> {
  const pg = new PGlite();
  await pg.exec(SUPABASE_STUBS);
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    try {
      await pg.exec(readFileSync(join(MIGRATIONS, file), 'utf8'));
    } catch (error) {
      throw new Error(`Migration ${file} failed: ${(error as Error).message}`);
    }
  }
  // The dialect is typed against its own copy of PGlite; the instance is compatible.
  return { db: createDbFromDialect(new PGliteDialect(pg as never)), pg };
}
