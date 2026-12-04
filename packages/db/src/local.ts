import { PGlite } from '@electric-sql/pglite';
import { PGliteDialect } from 'kysely-pglite-dialect';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createDbFromDialect, type Db } from './client';

const MIGRATIONS = join(import.meta.dirname, '../../../supabase/migrations');

// The parts of a Supabase project the migrations refer to but do not create.
const SUPABASE_STUBS = `
  create schema if not exists auth;
  create table if not exists auth.users (id uuid primary key, email text);
  create schema if not exists storage;
  create table if not exists storage.buckets (id text primary key, name text not null, public boolean default false, file_size_limit bigint);
  create table if not exists public._local_migrations (name text primary key, applied_at timestamptz not null default now());
`;

/**
 * The database for running the whole service on one computer: a real Postgres inside this process, kept in a
 * folder, with the project's own migrations applied (each once, as it appears). The same SQL and the same
 * queries as the hosted database; only one process may have the folder open.
 */
export async function openLocalDatabase(dir: string): Promise<{ db: Db; applied: string[]; close(): Promise<void> }> {
  const pg = new PGlite(dir);
  await pg.exec(SUPABASE_STUBS);
  const done = new Set((await pg.query<{ name: string }>('select name from public._local_migrations')).rows.map((row) => row.name));
  const applied: string[] = [];
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    if (done.has(file)) continue;
    try {
      await pg.transaction(async (tx) => {
        await tx.exec(readFileSync(join(MIGRATIONS, file), 'utf8'));
        await tx.query('insert into public._local_migrations (name) values ($1)', [file]);
      });
      applied.push(file);
    } catch (error) {
      throw new Error(`The database could not be brought up to date (${file}): ${(error as Error).message}`);
    }
  }
  // The dialect is typed against its own copy of PGlite; the instance is compatible.
  const db = createDbFromDialect(new PGliteDialect(pg as never));
  return { db, applied, close: () => db.destroy() };
}
