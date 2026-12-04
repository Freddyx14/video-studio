import type { Db } from '@contentskills/db';
import { startTestDatabase } from '@contentskills/db/testing';
import { createMemoryStorage } from '@contentskills/storage';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { RunCommand } from '../src/run-command';
import { runJob, type JobDeps } from '../src/run-job';

const USER = '7b0b6a7e-5d1c-4a0e-9a53-0d6c3a1f2b10';
const OTHER = '1c9d2f4a-8e3b-4c6d-a1f0-5b7e9d2c4a68';
const OUT = 'weeks/2026-11-30/01-mon-ig-carousel';
let db: Db;
let pipelineDir: string;
const storage = createMemoryStorage();
let seen: { script: string; style: string; slides: string } | null = null;
let slidesToDraw = 2;

/** Stands in for render-carousel.mjs: reads the two files it is given and writes PNGs and a stray page. */
const runCommand: RunCommand = async (command, { onOutput }) => {
  const arg = (name: string) => command.args[command.args.indexOf(name) + 1]!;
  seen = { script: command.script, style: readFileSync(arg('--style'), 'utf8'), slides: readFileSync(arg('--slides'), 'utf8') };
  mkdirSync(arg('--out'), { recursive: true });
  for (let n = 1; n <= slidesToDraw; n++) writeFileSync(join(arg('--out'), `slide-0${n}.png`), `png ${n}`);
  writeFileSync(join(arg('--out'), '_slide-01.html'), '<html>');
  onOutput(`Rendered ${slidesToDraw} slides to ${arg('--out')}\n`);
  return slidesToDraw > 0 ? 0 : 1;
};
const deps = (): JobDeps => ({ db, storage, pipelineDir, cacheDir: join(pipelineDir, '.cache'), runCommand, log: { info: () => {}, error: () => {} } });

async function put(owner: string, path: string, text: string) {
  const key = `users/${owner}/brand/${path}`;
  storage.put(key, text);
  await db.insertInto('brand_files').values({ owner_id: owner, path, storage_key: key, content_type: 'application/json', status: 'ready', bytes: text.length }).onConflict((c) => c.columns(['owner_id', 'path']).doNothing()).execute();
}
const queue = async (input: Record<string, unknown>) =>
  (await db.insertInto('jobs').values({ owner_id: USER, project_id: null, kind: 'carousel', revision: 0, input: JSON.stringify(input) }).returning('id').executeTakeFirstOrThrow()).id;
const slidesOf = async (owner: string) => (await db.selectFrom('brand_files').select('path').where('owner_id', '=', owner).where('path', 'like', '%slide-%').orderBy('path').execute()).map((row) => row.path);

beforeAll(async () => {
  ({ db } = await startTestDatabase());
  pipelineDir = mkdtempSync(join(tmpdir(), 'pipeline-'));
  await db.insertInto('users').values([{ id: USER, email: 'a@example.com' }, { id: OTHER, email: 'b@example.com' }]).execute();
  await put(USER, 'style/carousels/warm/style.json', '{"name":"Warm"}');
  await put(USER, `${OUT}/_src/slides.json`, '{"slides":[{"title":"One"},{"title":"Two"}]}');
  await put(USER, `${OUT}/slide-03.png`, 'an old third slide');
  await put(OTHER, `${OUT}/slide-01.png`, 'theirs');
});
afterAll(async () => {
  await db.destroy();
  rmSync(pipelineDir, { recursive: true, force: true });
});

describe('a carousel job', () => {
  it('runs the open-source renderer on the user’s two files and keeps the slides in their workspace', async () => {
    const id = await queue({ style: 'style/carousels/warm/style.json', slides: `${OUT}/_src/slides.json`, out: OUT });
    await runJob(deps(), id);
    expect(seen).toEqual({ script: '../skills/personal-brand-os/scripts/render-carousel.mjs', style: '{"name":"Warm"}', slides: '{"slides":[{"title":"One"},{"title":"Two"}]}' });
    const job = await db.selectFrom('jobs').selectAll().where('id', '=', id).executeTakeFirstOrThrow();
    expect(job).toMatchObject({ status: 'succeeded', error: null, result: { files: [`${OUT}/slide-01.png`, `${OUT}/slide-02.png`] } });
    expect(job.log).not.toContain(tmpdir());
    expect(storage.read(`users/${USER}/brand/${OUT}/slide-02.png`)?.toString()).toBe('png 2');
    // The longer deck's third slide is gone; the page the renderer leaves beside the slides is not kept.
    expect(await slidesOf(USER)).toEqual([`${OUT}/slide-01.png`, `${OUT}/slide-02.png`]);
    expect(storage.keys().some((key) => key.endsWith('.html'))).toBe(false);
    // Another user's slides in a folder of the same name are untouched.
    expect(storage.read(`users/${OTHER}/brand/${OUT}/slide-01.png`)?.toString()).toBe('theirs');
  });

  it('fails with the renderer’s own words when no slide comes out, and leaves the slides that were there', async () => {
    slidesToDraw = 0;
    const id = await queue({ style: 'style/carousels/warm/style.json', slides: `${OUT}/_src/slides.json`, out: OUT });
    await runJob(deps(), id);
    expect(await db.selectFrom('jobs').select(['status', 'error']).where('id', '=', id).executeTakeFirstOrThrow()).toMatchObject({ status: 'failed', error: expect.stringContaining('Rendered 0 slides') });
    expect(await slidesOf(USER)).toHaveLength(2);
  });

  it('refuses a job that names a file outside the workspace, or one that is not there', async () => {
    seen = null;
    for (const input of [{ style: '../../etc/passwd.json', slides: `${OUT}/_src/slides.json`, out: OUT }, { style: 'style/carousels/warm/style.json', slides: `${OUT}/_src/slides.json`, out: '../../x' }, { style: 'style/carousels/none/style.json', slides: `${OUT}/_src/slides.json`, out: OUT }]) {
      const id = await queue(input);
      await runJob(deps(), id);
      expect((await db.selectFrom('jobs').select('status').where('id', '=', id).executeTakeFirstOrThrow()).status).toBe('failed');
    }
    expect(seen).toBeNull();
  });
});
