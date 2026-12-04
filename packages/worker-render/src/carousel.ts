import type { JobsTable } from '@contentskills/db';
import { mkdtemp, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Selectable } from 'kysely';
import type { JobDeps } from './run-job';

const TEXT = /^(references|raw-videos|style|weeks)(\/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){0,4}\/[A-Za-z0-9_][A-Za-z0-9_.-]{0,76}\.json$/;
const FOLDER = /^(weeks|style)(\/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){1,4}$/;
/** The open-source carousel renderer, beside the pipeline's own scripts. */
const SCRIPT = '../skills/personal-brand-os/scripts/render-carousel.mjs';

/**
 * Draws a carousel: the open-source render-carousel.mjs, run unchanged on a style and a slides file from the
 * user's brand workspace. The PNGs it writes become `slide-NN.png` in the post folder, replacing the ones there.
 * The two files are data: they are read by the script from a scratch folder under fixed names, never run.
 */
export async function runCarouselJob(deps: JobDeps, job: Selectable<JobsTable>, finish: (status: 'succeeded' | 'failed', fields: { error?: string | null; files?: string[]; log?: string }) => Promise<unknown>): Promise<void> {
  const { db, storage } = deps;
  const input = job.input as { style?: unknown; slides?: unknown; out?: unknown };
  if (typeof input.style !== 'string' || typeof input.slides !== 'string' || typeof input.out !== 'string' || !TEXT.test(input.style) || !TEXT.test(input.slides) || !FOLDER.test(input.out)) {
    return void (await finish('failed', { error: 'This carousel job names a file outside the brand workspace.' }));
  }
  const out = input.out;
  const keyOf = async (path: string) =>
    (await db.selectFrom('brand_files').select('storage_key').where('owner_id', '=', job.owner_id).where('path', '=', path).where('status', '=', 'ready').executeTakeFirst())?.storage_key ?? null;
  const [styleKey, slidesKey] = [await keyOf(input.style), await keyOf(input.slides)];
  if (!styleKey || !slidesKey) return void (await finish('failed', { error: `There is no file at ${styleKey ? input.slides : input.style} in the brand workspace any more.` }));

  const scratch = await mkdtemp(join(tmpdir(), 'contentskills-carousel-'));
  let output = '';
  const beat = setInterval(() => void db.updateTable('jobs').set({ heartbeat_at: new Date() }).where('id', '=', job.id).execute().catch(() => undefined), 10_000);
  try {
    await db.updateTable('jobs').set({ step: 'Drawing the slides' }).where('id', '=', job.id).execute();
    await storage.downloadTo(styleKey, join(scratch, 'style.json'));
    await storage.downloadTo(slidesKey, join(scratch, 'slides.json'));
    const made = join(scratch, 'out');
    const exitCode = await deps.runCommand(
      { label: 'Drawing the slides', script: SCRIPT, args: ['--style', join(scratch, 'style.json'), '--slides', join(scratch, 'slides.json'), '--out', made] },
      { pipelineDir: deps.pipelineDir, timeoutMs: deps.commandTimeoutMs, onOutput: (chunk) => (output += chunk) },
    );
    const log = output.split(`${scratch}/`).join('').split(`${deps.pipelineDir}/`).join('').slice(-6000);
    const names = (await readdir(made).catch(() => [] as string[])).filter((name) => /^slide-\d{2,3}\.png$/.test(name)).sort();
    if (exitCode !== 0 || names.length === 0) {
      return void (await finish('failed', { log, error: log.trim().split('\n').slice(-6).join('\n') || 'No slides were drawn.' }));
    }

    const paths: string[] = [];
    for (const name of names) {
      const path = `${out}/${name}`;
      const key = `users/${job.owner_id}/brand/${path}`;
      const file = join(made, name);
      await storage.uploadFrom(key, file, 'image/png');
      const values = { status: 'ready' as const, bytes: (await stat(file)).size };
      await db
        .insertInto('brand_files')
        .values({ owner_id: job.owner_id, path, storage_key: key, content_type: 'image/png', ...values })
        .onConflict((conflict) => conflict.columns(['owner_id', 'path']).doUpdateSet({ ...values, updated_at: new Date() }))
        .execute();
      paths.push(path);
    }
    // A shorter deck leaves no slide of the longer one behind.
    const before = await db.selectFrom('brand_files').select(['id', 'path', 'storage_key']).where('owner_id', '=', job.owner_id).where('path', 'like', `${out.replace(/[\\%_]/g, '\\$&')}/slide-%`).execute();
    const stale = before.filter((row) => /\/slide-\d+\.png$/.test(row.path) && row.path.slice(0, row.path.lastIndexOf('/')) === out && !paths.includes(row.path));
    if (stale.length > 0) {
      await storage.remove(stale.map((row) => row.storage_key));
      await db.deleteFrom('brand_files').where('owner_id', '=', job.owner_id).where('id', 'in', stale.map((row) => row.id)).execute();
    }
    await finish('succeeded', { files: paths, log });
    deps.log.info({ jobId: job.id, kind: job.kind, files: paths.length }, 'job finished');
  } catch (error) {
    deps.log.error({ err: error, jobId: job.id }, 'carousel job crashed');
    await finish('failed', { error: 'The carousel could not be drawn. Try again; if it keeps failing, the service has a problem.' });
  } finally {
    clearInterval(beat);
    await rm(scratch, { recursive: true, force: true }).catch(() => undefined);
  }
}
