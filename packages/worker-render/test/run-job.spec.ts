import type { Db } from '@contentskills/db';
import { startTestDatabase } from '@contentskills/db/testing';
import { sealSecret } from '@contentskills/shared';
import { createMemoryStorage, storageKey, type MemoryStorage } from '@contentskills/storage';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PipelineCommand } from '../src/commands';
import { pipelineEnv, type RunCommand } from '../src/run-command';
import { commandsFor } from '../src/commands';
import { runJob, timingsReport, type JobDeps } from '../src/run-job';

const USER = '7b0b6a7e-5d1c-4a0e-9a53-0d6c3a1f2b10';
let db: Db;
let storage: MemoryStorage;
let pipelineDir: string;
let projectId: string;
/** What the fake pipeline was asked to run, and what it saw on disk. */
let ran: { command: PipelineCommand; env: Record<string, string>; seen: Record<string, string | null> }[] = [];
let behaviour: (dir: string) => number | Promise<number> = () => 0;

const runCommand: RunCommand = async (command, { pipelineDir: root, onOutput, env = {} }) => {
  const dir = join(root, 'projects/video');
  const read = (path: string) => (existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf8') : null);
  ran.push({
    command,
    env,
    seen: {
      settings: env.CONTENTSKILLS_SETTINGS ? read(env.CONTENTSKILLS_SETTINGS.replace(`${root}/`, '')) : null,
      style: read('style/profile.json'),
      review: read('projects/video/review.json'),
      spec: read('projects/video/template-spec.json'),
      storyboard: read('projects/video/storyboard.json'),
      approval: read('projects/video/approval.json'),
      asset: read('projects/video/assets/photo.jpg'),
      brandTheme: read('library/themes/my-brand/theme.json'),
      brandPiece: read('library/themes/my-brand/overlays/pieces/card.js'),
    },
  });
  onOutput(`\n— Combine\nrendering ${root}/projects/video/out/cut.mp4\n`);
  return behaviour(dir);
};

const deps = (): JobDeps => ({ db, storage, pipelineDir, cacheDir: join(pipelineDir, '.worker-cache'), runCommand, builtinThemes: new Set(['glass']), log: { info: () => {}, error: () => {} } });

async function queueJob(kind: 'make' | 'stills' | 'footage' | 'trim' | 'patch' | 'template' | 'clip' | 'style' | 'example', input: Record<string, unknown> = {}) {
  await db.updateTable('jobs').set({ status: 'failed' }).where('status', 'in', ['queued', 'running']).execute();
  const project = await db.selectFrom('projects').select(['revision', 'storyboard', 'plan']).where('id', '=', projectId).executeTakeFirstOrThrow();
  // As the API does on every save: the storyboard of this revision, kept for the job to run.
  await db
    .insertInto('project_revisions')
    .values({ project_id: projectId, revision: project.revision, storyboard: JSON.stringify(project.storyboard), plan: project.plan ? JSON.stringify(project.plan) : null, source: 'api' })
    .onConflict((conflict) => conflict.columns(['project_id', 'revision']).doUpdateSet({ storyboard: JSON.stringify(project.storyboard), plan: project.plan ? JSON.stringify(project.plan) : null }))
    .execute();
  const job = await db.insertInto('jobs').values({ owner_id: USER, project_id: projectId, kind, revision: project.revision, input: JSON.stringify(input) }).returning('id').executeTakeFirstOrThrow();
  ran = [];
  return job.id;
}
const jobRow = (id: string) => db.selectFrom('jobs').selectAll().where('id', '=', id).executeTakeFirstOrThrow();

beforeAll(async () => {
  ({ db } = await startTestDatabase());
  storage = createMemoryStorage();
  // A stand-in for the pipeline checkout: one built-in theme with one piece.
  pipelineDir = mkdtempSync(join(tmpdir(), 'pipeline-'));
  mkdirSync(join(pipelineDir, 'library/themes/glass/overlays/pieces'), { recursive: true });
  writeFileSync(join(pipelineDir, 'library/themes/glass/theme.json'), JSON.stringify({ id: 'glass', title: 'Glass', colors: { azure: '#3D7BFF', mint: '#6FE3C4' }, look: { accent: '#3D7BFF', head: 'Inter Tight' }, fonts: { head: 'Inter Tight', mono: 'DM Mono' } }));
  writeFileSync(join(pipelineDir, 'library/themes/glass/overlays/pieces/card.js'), 'export const piece = 1;');

  await db.insertInto('users').values({ id: USER, email: 'a@example.com' }).execute();
  await db.insertInto('themes').values({ owner_id: USER, slug: 'my-brand', title: 'My brand', extends: 'glass', manifest: JSON.stringify({ colors: { azure: '#FF0066' }, look: { accent: '#FF0066' }, fonts: { head: 'Sora' } }) }).execute();
  const project = await db
    .insertInto('projects')
    .values({ owner_id: USER, name: 'video', storyboard: JSON.stringify({ title: 'Hi', theme: 'my-brand', shots: [] }) })
    .returning('id')
    .executeTakeFirstOrThrow();
  projectId = project.id;

  const key = storageKey(USER, projectId, 'assets/photo.jpg');
  storage.put(key, 'the photo');
  await db.insertInto('files').values({ owner_id: USER, project_id: projectId, path: 'assets/photo.jpg', role: 'upload', storage_key: key, status: 'ready' }).execute();
});

afterAll(async () => {
  await db.destroy();
  rmSync(pipelineDir, { recursive: true, force: true });
});

describe('the worked example', () => {
  it('copies examples/faceless-ai-voice into a new, empty project and runs no command', async () => {
    // The repository's own example, as the "Open an example video" button copies it.
    cpSync(join(__dirname, '../../../examples/faceless-ai-voice'), join(pipelineDir, 'examples/faceless-ai-voice'), { recursive: true });
    const fresh = await db.insertInto('projects').values({ owner_id: USER, name: 'example', storyboard: JSON.stringify({}) }).returning('id').executeTakeFirstOrThrow();
    const saved = projectId;
    projectId = fresh.id;
    try {
      behaviour = () => 0;
      const id = await queueJob('example', { example: 'faceless-ai-voice' });
      await runJob(deps(), id);
      const job = await jobRow(id);
      expect(job).toMatchObject({ status: 'succeeded', error: null });
      expect(ran).toEqual([]);
      const row = await db.selectFrom('projects').select('storyboard').where('id', '=', fresh.id).executeTakeFirstOrThrow();
      const storyboard = row.storyboard as { title: string; voice: { provider: string; voice: string }; shots: unknown[] };
      expect(storyboard.title).toBe('Cómo editar un video con IA sin saber editar');
      expect(storyboard.voice).toMatchObject({ provider: 'kokoro', voice: 'ef_dora' });
      expect(storyboard.shots).toHaveLength(6);
      expect(JSON.stringify(storyboard)).not.toMatch(/elevenlabs|projects\/faceless-ai-voice\//i);
    } finally {
      projectId = saved;
    }
  });
});

describe('a render job', () => {
  it('gives the pipeline the project from the database and storage, runs it, and keeps what it made', async () => {
    behaviour = (dir) => {
      mkdirSync(join(dir, 'out/review'), { recursive: true });
      mkdirSync(join(dir, '.cache/frames'), { recursive: true });
      writeFileSync(join(dir, 'out/review/01-hook.jpg'), 'a still');
      writeFileSync(join(dir, 'out/.make.lock'), 'lock');
      writeFileSync(join(dir, '.cache/frames/f1.jpg'), 'frame');
      return 0;
    };
    const id = await queueJob('stills');
    await runJob(deps(), id);

    expect(ran.map((entry) => `${entry.command.script} ${entry.command.args.join(' ')}`)).toEqual(['stills.mjs video']);
    expect(JSON.parse(ran[0]!.seen.storyboard!)).toEqual({ title: 'Hi', theme: 'my-brand', shots: [] });
    expect(ran[0]!.seen.asset).toBe('the photo');
    // Not approved, so the pipeline is given no approval and would refuse a final make.
    expect(ran[0]!.seen.approval).toBeNull();

    const job = await jobRow(id);
    expect(job).toMatchObject({ status: 'succeeded', error: null, step: null, result: { files: ['out/review/01-hook.jpg'] } });
    // Paths on the worker's own disk are not shown to the user.
    expect(job.log).toContain('rendering out/cut.mp4');
    expect(job.log).not.toContain(pipelineDir);

    // The still is in storage and recorded; the upload was not re-uploaded; scratch was not kept.
    expect(storage.read(storageKey(USER, projectId, 'out/review/01-hook.jpg'))?.toString()).toBe('a still');
    const files = await db.selectFrom('files').select(['path', 'role']).where('project_id', '=', projectId).orderBy('path').execute();
    expect(files).toEqual([{ path: 'assets/photo.jpg', role: 'upload' }, { path: 'out/review/01-hook.jpg', role: 'output' }]);
    expect(storage.keys().some((key) => key.includes('.cache') || key.includes('.make.lock') || key.endsWith('storyboard.json'))).toBe(false);
  });

  it('ends the log with how long each step took, only where that is asked for', async () => {
    behaviour = () => 0;
    const plain = await queueJob('stills');
    await runJob(deps(), plain);
    expect((await jobRow(plain)).log).not.toContain('— Timings');

    const timed = await queueJob('stills');
    await runJob({ ...deps(), timings: true }, timed);
    const lines = (await jobRow(timed)).log!.split('— Timings\n')[1]!.trimEnd().split('\n').map((line) => line.trim().replace(/^[\d.]+ s {2}/, ''));
    // The wait, the worker's own steps and the stage the pipeline announced ("— Combine"), in order.
    expect(lines).toEqual(['waited in line', 'Getting the project ready', expect.any(String), 'Combine', 'Saving what was made', 'in all']);

    expect(timingsReport([{ name: 'Narrate', at: 1000 }, { name: 'Combine', at: 3500 }], 9500, 250)).toBe('\n— Timings\n   0.3 s  waited in line\n   2.5 s  Narrate\n   6.0 s  Combine\n   8.5 s  in all\n');
  });

  it('draws the user’s own theme: the parent’s pieces with their colours, gone again afterwards', async () => {
    const theme = JSON.parse(ran[0]!.seen.brandTheme!);
    expect(theme).toMatchObject({ id: 'my-brand', title: 'My brand', colors: { azure: '#FF0066', mint: '#6FE3C4' }, look: { accent: '#FF0066', head: 'Inter Tight' }, fonts: { head: 'Sora', mono: 'DM Mono' } });
    expect(ran[0]!.seen.brandPiece).toBe('export const piece = 1;');

    expect(readdirSync(join(pipelineDir, 'library/themes'))).toEqual(['glass']);
    expect(existsSync(join(pipelineDir, 'projects/video'))).toBe(false);
    // The frame cache is kept on this machine for the project's next job.
    expect(existsSync(join(pipelineDir, '.worker-cache', projectId, 'frames/f1.jpg'))).toBe(true);
  });

  it('hands an approved storyboard’s sign-off to the pipeline, and marks the first video as made', async () => {
    await db.updateTable('projects').set({ approved_revision: 1, approved_at: new Date() }).where('id', '=', projectId).execute();
    behaviour = (dir) => {
      // Earlier outputs and the frame cache are back in place for this job.
      if (!existsSync(join(dir, 'out/review/01-hook.jpg')) || !existsSync(join(dir, '.cache/frames/f1.jpg'))) return 9;
      writeFileSync(join(dir, 'out/cut.mp4'), 'the video');
      return 0;
    };
    const id = await queueJob('make');
    await runJob(deps(), id);

    const approval = JSON.parse(ran[0]!.seen.approval!);
    expect(approval.storyboard).toBe(createHash('sha256').update(ran[0]!.seen.storyboard!).digest('hex'));
    expect(await jobRow(id)).toMatchObject({ status: 'succeeded', result: { files: ['out/cut.mp4'] } });
    const project = await db.selectFrom('projects').select('made_at').where('id', '=', projectId).executeTakeFirstOrThrow();
    expect(project.made_at).not.toBeNull();
  });

  it('keeps the video and says why when the pipeline fails', async () => {
    behaviour = (dir) => {
      writeFileSync(join(dir, 'out/cut.mp4'), 'a video that failed its quality check');
      return 1;
    };
    const id = await queueJob('make');
    await runJob(deps(), id);
    const job = await jobRow(id);
    expect(job.status).toBe('failed');
    expect(job.error).toContain('rendering out/cut.mp4');
    // The video that was there before this make is kept beside the new one, as an earlier version.
    expect(job.result).toEqual({ files: ['out/cut-v1.mp4', 'out/cut.mp4'] });
    expect(storage.read(storageKey(USER, projectId, 'out/cut.mp4'))?.toString()).toBe('a video that failed its quality check');
    // The video exists, so the project counts as made even though the check failed.
    expect((await db.selectFrom('projects').select('made_at').where('id', '=', projectId).executeTakeFirstOrThrow()).made_at).not.toBeNull();
  });

  it('saves a storyboard the job rewrote as a new revision, unless the user edited it meanwhile', async () => {
    behaviour = (dir) => {
      writeFileSync(join(dir, 'storyboard.json'), JSON.stringify({ title: 'Starter', theme: 'glass', footage: { file: 'footage.mp4' } }));
      return 0;
    };
    await runJob(deps(), await queueJob('footage'));
    let project = await db.selectFrom('projects').select(['revision', 'storyboard']).where('id', '=', projectId).executeTakeFirstOrThrow();
    expect(project).toMatchObject({ revision: 2, storyboard: { title: 'Starter' } });
    const history = await db.selectFrom('project_revisions').select(['revision', 'source']).where('project_id', '=', projectId).where('source', '=', 'worker').execute();
    expect(history).toEqual([{ revision: 2, source: 'worker' }]);

    behaviour = (dir) => {
      writeFileSync(join(dir, 'storyboard.json'), JSON.stringify({ title: 'From the job' }));
      return 0;
    };
    const id = await queueJob('footage');
    const racing: RunCommand = async (command, options) => {
      await db.updateTable('projects').set({ storyboard: JSON.stringify({ title: 'From the user' }), revision: 3 }).where('id', '=', projectId).execute();
      return runCommand(command, options);
    };
    await runJob({ ...deps(), runCommand: racing }, id);
    project = await db.selectFrom('projects').select(['revision', 'storyboard']).where('id', '=', projectId).executeTakeFirstOrThrow();
    expect(project).toMatchObject({ revision: 3, storyboard: { title: 'From the user' } });
  });

  it('saves the plan a trim moved together with the storyboard it moved', async () => {
    const storyboard = { title: 'Cut', plan: 'plan.json' };
    const saved = { storyboard: JSON.stringify(storyboard), plan: JSON.stringify({ beats: [{ at: 1 }, { at: 6 }, { at: 10 }] }) };
    await db.updateTable('projects').set(saved).where('id', '=', projectId).execute();
    await db.updateTable('project_revisions').set(saved).where('project_id', '=', projectId).execute();
    behaviour = (dir) => {
      writeFileSync(join(dir, 'storyboard.json'), JSON.stringify({ ...storyboard, title: 'Cut shorter' }));
      writeFileSync(join(dir, 'plan.json'), JSON.stringify({ beats: [{ at: 1 }, { at: 6 }] }));
      return 0;
    };
    await runJob(deps(), await queueJob('trim', { cuts: [{ start: 6, end: 10 }] }));
    const moved = { storyboard: { title: 'Cut shorter' }, plan: { beats: [{ at: 1 }, { at: 6 }] } };
    const project = await db.selectFrom('projects').select(['revision', 'storyboard', 'plan']).where('id', '=', projectId).executeTakeFirstOrThrow();
    expect(project).toMatchObject(moved);
    expect(await db.selectFrom('project_revisions').select(['storyboard', 'plan']).where('project_id', '=', projectId).where('revision', '=', project.revision).executeTakeFirstOrThrow()).toMatchObject(moved);
  });

  it('leaves a project with no storyboard without a file, so the pipeline writes its starter one', async () => {
    await db.updateTable('projects').set({ storyboard: '{}', revision: 10 }).where('id', '=', projectId).execute();
    behaviour = (dir) => {
      if (existsSync(join(dir, 'storyboard.json'))) return 7;
      writeFileSync(join(dir, 'storyboard.json'), JSON.stringify({ title: 'video', theme: 'glass', footage: { file: 'footage.mp4' } }));
      return 0;
    };
    const id = await queueJob('footage');
    await runJob(deps(), id);
    expect((await jobRow(id)).status).toBe('succeeded');
    const project = await db.selectFrom('projects').select(['revision', 'storyboard']).where('id', '=', projectId).executeTakeFirstOrThrow();
    expect(project).toMatchObject({ revision: 11, storyboard: { title: 'video', footage: { file: 'footage.mp4' } } });
  });

  it('gives the pipeline the owner’s settings and style for the job only', async () => {
    await db.updateTable('users').set({ settings: JSON.stringify({ me: { handle: 'ada' } }), style: JSON.stringify({ colors: { accent: '#FFD23F' } }) }).where('id', '=', USER).execute();
    behaviour = () => 0;
    await runJob(deps(), await queueJob('stills'));
    expect(JSON.parse(ran[0]!.seen.settings!)).toEqual({ me: { handle: 'ada' } });
    expect(JSON.parse(ran[0]!.seen.style!)).toEqual({ colors: { accent: '#FFD23F' } });
    // Neither is left behind for the next user's job on this machine.
    expect(existsSync(ran[0]!.env.CONTENTSKILLS_SETTINGS!)).toBe(false);
    expect(existsSync(join(pipelineDir, 'style/profile.json'))).toBe(false);
  });

  it('hands the user’s notes to the pipeline and carries back what a trim or patch did to them', async () => {
    await db.insertInto('review_marks').values([
      { project_id: projectId, number: 1, start_seconds: 10, end_seconds: 12, note: 'bigger chart' },
      { project_id: projectId, number: 2, start_seconds: 20, end_seconds: 22, note: 'cut this' },
    ]).execute();
    behaviour = (dir) => {
      const review = JSON.parse(readFileSync(join(dir, 'review.json'), 'utf8'));
      review.marks[0].status = 'done';
      review.marks[0].reply = 'made it bigger';
      review.marks[1].start = 18.5;
      review.marks[1].end = 20.5;
      // A job must not be able to invent a note or break one.
      review.marks.push({ id: 'm9', start: 1, end: 2, note: 'made up' }, { id: 'm1', start: 5, end: 1 });
      writeFileSync(join(dir, 'review.json'), JSON.stringify(review));
      return 0;
    };
    await runJob(deps(), await queueJob('trim', { cuts: [{ start: 3.2, end: 3.45 }, { start: 12, end: 12.2 }] }));

    expect(ran[0]!.command).toMatchObject({ script: 'trim.mjs', args: ['video', '--cut', '3.2-3.45,12-12.2'] });
    expect(JSON.parse(ran[0]!.seen.review!).marks.map((mark: { id: string; note: string }) => [mark.id, mark.note])).toEqual([['m1', 'bigger chart'], ['m2', 'cut this']]);
    const marks = await db.selectFrom('review_marks').select(['number', 'status', 'reply', 'start_seconds', 'end_seconds']).where('project_id', '=', projectId).orderBy('number').execute();
    expect(marks).toEqual([
      { number: 1, status: 'done', reply: 'made it bigger', start_seconds: 10, end_seconds: 12 },
      { number: 2, status: 'open', reply: '', start_seconds: 18.5, end_seconds: 20.5 },
    ]);
    // review.json is the database's, not a project file.
    expect(storage.keys().some((key) => key.endsWith('review.json'))).toBe(false);
  });

  it('leaves alone what the user and the agent did to a note while a trim ran, and moves its times', async () => {
    await db.deleteFrom('review_marks').where('project_id', '=', projectId).execute();
    const note = (number: number) => ({ project_id: projectId, number, start_seconds: 10, end_seconds: 12, note: `note ${number}` });
    const sentBefore = new Date('2026-01-01T10:00:00.000Z');
    await db.insertInto('review_marks').values([
      note(1),
      { ...note(2), status: 'in-progress' },
      { ...note(3), status: 'in-progress', sent_at: sentBefore },
      { ...note(4), status: 'in-progress', sent_at: sentBefore, received_at: sentBefore },
      { ...note(5), start_seconds: 1, end_seconds: 2 },
    ]).execute();
    const sentMeanwhile = new Date('2026-01-01T10:05:00.000Z');
    const change = (number: number, set: Record<string, unknown>) => db.updateTable('review_marks').set(set).where('project_id', '=', projectId).where('number', '=', number).execute();
    behaviour = async (dir) => {
      await change(1, { status: 'in-progress', sent_at: sentMeanwhile });
      await change(2, { status: 'done', reply: 'It is bigger now.' });
      await change(5, { start_seconds: 1.5 });
      // As pipeline/trim.mjs does: the whole file again, with the notes after the cut moved.
      const review = JSON.parse(readFileSync(join(dir, 'review.json'), 'utf8'));
      for (const mark of review.marks) if (mark.start >= 10) Object.assign(mark, { start: mark.start - 1, end: mark.end - 1, round: 1 });
      writeFileSync(join(dir, 'review.json'), JSON.stringify(review));
      return 0;
    };
    const job = await queueJob('trim', { cuts: [{ start: 3, end: 4 }] });
    await runJob(deps(), job);
    expect((await jobRow(job)).status).toBe('succeeded');

    const marks = await db.selectFrom('review_marks').selectAll().where('project_id', '=', projectId).orderBy('number').execute();
    expect(marks.map(({ status, reply, start_seconds, end_seconds }) => [status, reply, start_seconds, end_seconds])).toEqual([
      ['in-progress', '', 9, 11],
      ['done', 'It is bigger now.', 9, 11],
      ['in-progress', '', 9, 11],
      ['in-progress', '', 9, 11],
      ['open', '', 1.5, 2],
    ]);
    // Still sent. One not received has new times to give, so it counts as sent anew; one received stays as it was.
    expect(marks[0]!.sent_at!.getTime()).toBeGreaterThan(sentMeanwhile.getTime());
    expect(marks[2]!.sent_at!.getTime()).toBeGreaterThan(sentBefore.getTime());
    expect(marks[2]!.received_at).toBeNull();
    expect(marks[3]).toMatchObject({ sent_at: sentBefore, received_at: sentBefore });
    expect(marks[1]!.sent_at).toBeNull();
  });

  it('runs the other pipeline commands with the arguments they take', async () => {
    behaviour = () => 0;
    await runJob(deps(), await queueJob('patch', { section: 'hook', label: 'bigger chart', marks: ['m1', 'm2'] }));
    expect(ran[0]!.command.args).toEqual(['video', 'hook', '--label', 'bigger chart', '--marks', 'm1,m2']);

    await runJob(deps(), await queueJob('template', { template: 'watchlist', spec: { title: 'Five videos', items: [] } }));
    expect(ran[0]!.command).toMatchObject({ script: 'template.mjs', args: ['watchlist', 'projects/video/template-spec.json', 'video'] });
    expect(JSON.parse(ran[0]!.seen.spec!)).toEqual({ title: 'Five videos', items: [] });
    expect(storage.keys().some((key) => key.endsWith('template-spec.json'))).toBe(false);
  });

  it('captures a page and measures a reel, keeping the measured style in the project', async () => {
    behaviour = () => 0;
    await runJob(deps(), await queueJob('clip', { url: 'https://example.com/a', source: 'nature', quotes: ['the key sentence'] }));
    expect(ran[0]!.command).toMatchObject({ script: 'clip.mjs', args: ['video', 'https://example.com/a', '--name', 'nature', '--quote', 'the key sentence'] });

    behaviour = () => {
      mkdirSync(join(pipelineDir, 'style/references/measured'), { recursive: true });
      writeFileSync(join(pipelineDir, 'style/references/measured/style.json'), '{"pace":{"cutsPerMinute":40}}');
      return 0;
    };
    const id = await queueJob('style', { reel: 'assets/reel.mp4' });
    await runJob(deps(), id);
    expect(ran[0]!.command.args).toEqual(['from', 'projects/video/assets/reel.mp4', '--name', 'measured']);
    expect((await jobRow(id)).result).toEqual({ files: ['style-reference/style.json'] });
    expect(existsSync(join(pipelineDir, 'style/references/measured'))).toBe(false);
  });

  it('gives the pipeline the owner’s own ElevenLabs key, and only for a job that uses that voice', async () => {
    const secretsKey = Buffer.alloc(32, 9).toString('base64');
    await db.insertInto('user_secrets').values({ user_id: USER, name: 'elevenlabs', sealed: sealSecret('el-user-key-1234', secretsKey), hint: '1234' }).execute();
    behaviour = () => 0;
    const withKey = { ...deps(), secretsKey };
    await runJob(withKey, await queueJob('stills'));
    expect(ran[0]!.env.ELEVENLABS_API_KEY).toBeUndefined();

    await db.updateTable('users').set({ settings: JSON.stringify({ voice: { provider: 'elevenlabs' } }) }).where('id', '=', USER).execute();
    await runJob(withKey, await queueJob('stills'));
    expect(ran[0]!.env.ELEVENLABS_API_KEY).toBe('el-user-key-1234');

    // A worker holding a different sealing key cannot open it, and passes nothing on.
    await runJob({ ...deps(), secretsKey: Buffer.alloc(32, 1).toString('base64') }, await queueJob('stills'));
    expect(ran[0]!.env.ELEVENLABS_API_KEY).toBeUndefined();
    await db.updateTable('users').set({ settings: '{}' }).where('id', '=', USER).execute();
  });

  it('puts the theme’s own font, piece and shader where the renderer and the checker look for them', async () => {
    const theme = await db.selectFrom('themes').select('id').where('slug', '=', 'my-brand').executeTakeFirstOrThrow();
    const add = async (kind: 'font' | 'piece' | 'shader', category: string, itemId: string, fileName: string, meta: object, body: string, status: 'ready' | 'pending' = 'ready') => {
      const key = `users/${USER}/themes/${theme.id}/${category}/${fileName}`;
      storage.put(key, body);
      await db.insertInto('theme_files').values({ theme_id: theme.id, owner_id: USER, kind, category, item_id: itemId, name: kind === 'font' ? 'Sora' : 'My card', meta: JSON.stringify(meta), file_name: fileName, storage_key: key, status }).execute();
    };
    await add('font', 'fonts', 'sora', 'Sora-Variable.ttf', { family: 'Sora', weights: [100, 800] }, 'font bytes');
    await add('piece', 'overlays', 'my-card', 'my-card.js', {}, 'export const mine = 1;');
    await add('piece', 'overlays', 'unfinished', 'unfinished.js', {}, 'x', 'pending');
    await add('shader', 'transitions', 'ink_wipe', 'ink_wipe.glsl', {}, 'vec3 transition(vec2 uv) { return getB(uv); } // """ \'\'\' not python');
    writeFileSync(join(pipelineDir, 'library/themes/glass/overlays/catalog.json'), JSON.stringify({ id: 'overlays', items: [{ id: 'card', piece: 'overlays/card' }] }));
    mkdirSync(join(pipelineDir, 'library/themes/glass/transitions'), { recursive: true });
    writeFileSync(join(pipelineDir, 'library/themes/glass/transitions/theme_transitions.py'), "HELPERS = '// helpers\\n'\nPIXEL = {'own': HELPERS + 'vec3 transition(vec2 uv) { return getA(uv); }'}\n");
    await db.updateTable('projects').set({ storyboard: JSON.stringify({ title: 'Hi', theme: 'my-brand', shots: [] }) }).where('id', '=', projectId).execute();

    let seen: Record<string, string | null> = {};
    const enginePath = join(pipelineDir, 'engine-copy.py');
    behaviour = () => {
      // Keep a copy of the generated engine file with its shader beside it, to run after the job has cleaned up.
      mkdirSync(join(pipelineDir, 'custom'), { recursive: true });
      writeFileSync(enginePath, readFileSync(join(pipelineDir, 'library/themes/my-brand/transitions/theme_transitions.py')));
      writeFileSync(join(pipelineDir, 'custom/ink_wipe.glsl'), readFileSync(join(pipelineDir, 'library/themes/my-brand/transitions/custom/ink_wipe.glsl')));
      const read = (path: string) => (existsSync(join(pipelineDir, 'library/themes/my-brand', path)) ? readFileSync(join(pipelineDir, 'library/themes/my-brand', path), 'utf8') : null);
      seen = {
        glsl: read('transitions/custom/ink_wipe.glsl'),
        engine: read('transitions/theme_transitions.py'),
        transitions: read('transitions/catalog.json'),
        font: read('fonts/files/Sora-Variable.ttf'),
        fonts: read('fonts/catalog.json'),
        piece: read('overlays/pieces/my-card.js'),
        overlays: read('overlays/catalog.json'),
        pending: read('overlays/pieces/unfinished.js'),
      };
      return 0;
    };
    await runJob(deps(), await queueJob('stills'));

    expect(seen.font).toBe('font bytes');
    expect(JSON.parse(seen.fonts!).items).toEqual([{ id: 'sora', family: 'Sora', file: 'files/Sora-Variable.ttf', group: 'Yours', weights: [100, 800] }]);
    expect(seen.piece).toBe('export const mine = 1;');
    expect(JSON.parse(seen.overlays!).items.map((item: { piece: string }) => item.piece)).toEqual(['overlays/card', 'overlays/my-card']);
    expect(seen.pending).toBeNull();

    // The shader stays a file of its own; the engine's Python gains only a fixed loader, never the user's text.
    expect(seen.glsl).toContain('vec3 transition(vec2 uv)');
    expect(seen.engine).toContain("PIXEL = {'own'");
    expect(seen.engine).toContain(".glob('*.glsl')");
    expect(seen.engine).not.toContain('not python');
    expect(JSON.parse(seen.transitions!).items).toEqual([{ id: 'ink_wipe', name: 'My card', group: 'Yours', description: '' }]);
    // The loader really gives the engine both the parent's transition and the user's, with the theme's helpers.
    const python = spawnSync('python3', ['-c', `import runpy,sys,json; m=runpy.run_path(sys.argv[1]); print(json.dumps(m['PIXEL']))`, enginePath], { encoding: 'utf8' });
    if (python.status === 0) {
      const pixel = JSON.parse(python.stdout) as Record<string, string>;
      expect(Object.keys(pixel)).toEqual(['own', 'ink_wipe']);
      expect(pixel.ink_wipe).toMatch(/^\/\/ helpers\nvec3 transition/);
    }
    // The built-in theme it was copied from is untouched.
    expect(JSON.parse(readFileSync(join(pipelineDir, 'library/themes/glass/overlays/catalog.json'), 'utf8')).items).toHaveLength(1);
    expect(readFileSync(join(pipelineDir, 'library/themes/glass/transitions/theme_transitions.py'), 'utf8')).not.toContain('glob');
  });

  it('leaves out the theme’s own files that would run inside the pipeline itself, unless this worker allows them', async () => {
    const theme = await db.selectFrom('themes').select('id').where('slug', '=', 'my-brand').executeTakeFirstOrThrow();
    // Rows as a service that allowed them would have stored them.
    const add = async (kind: 'captions' | 'effects', itemId: string, fileName: string, body: string) => {
      const key = `users/${USER}/themes/${theme.id}/${kind}/${fileName}`;
      storage.put(key, body);
      await db.insertInto('theme_files').values({ theme_id: theme.id, owner_id: USER, kind, category: kind, item_id: itemId, name: kind, meta: JSON.stringify({ items: [] }), file_name: fileName, storage_key: key, status: 'ready' }).execute();
    };
    await add('captions', 'styles', 'styles.js', 'export const styles = [{id: "mine"}]; // the user’s');
    await add('effects', 'theme_effects', 'theme_effects.py', 'EFFECTS = {}  # the user’s');
    mkdirSync(join(pipelineDir, 'library/themes/glass/captions'), { recursive: true });
    writeFileSync(join(pipelineDir, 'library/themes/glass/captions/styles.js'), 'export const styles = [{id: "box"}]; // the parent’s');
    await db.updateTable('projects').set({ storyboard: JSON.stringify({ title: 'Hi', theme: 'my-brand', shots: [] }) }).where('id', '=', projectId).execute();

    let seen: { captions: string | null; effects: string | null } = { captions: null, effects: null };
    behaviour = () => {
      const read = (path: string) => (existsSync(join(pipelineDir, 'library/themes/my-brand', path)) ? readFileSync(join(pipelineDir, 'library/themes/my-brand', path), 'utf8') : null);
      seen = { captions: read('captions/styles.js'), effects: read('effects/theme_effects.py') };
      return 0;
    };

    // The pipeline imports captions/styles.js and runs theme_effects.py in its own process: it is given the parent's.
    await runJob(deps(), await queueJob('stills'));
    expect(seen.captions).toContain('the parent’s');
    expect(seen.effects).toBeNull();

    // On a person's own computer, or where every job runs alone, they are the theme's.
    await runJob({ ...deps(), allowThemePython: true }, await queueJob('stills'));
    expect(seen.captions).toContain('the user’s');
    expect(seen.effects).toContain('the user’s');

    await db.deleteFrom('theme_files').where('theme_id', '=', theme.id).where('kind', 'in', ['captions', 'effects']).execute();
  });

  it('lists the theme’s own caption styles in the folder’s catalog, in place of the parent’s, so the pipeline’s checker knows them', async () => {
    const theme = await db.selectFrom('themes').select('id').where('slug', '=', 'my-brand').executeTakeFirstOrThrow();
    const key = `users/${USER}/themes/${theme.id}/captions/styles.js`;
    storage.put(key, 'export const styles = [{id: "marker-slip"}, {id: "marker-box"}];');
    const items = [{ id: 'marker-slip', name: 'Marker slip' }, { id: 'marker-box', name: 'Marker box', backed: true }];
    await db.insertInto('theme_files').values({ theme_id: theme.id, owner_id: USER, kind: 'captions', category: 'captions', item_id: 'styles', name: 'Captions', meta: JSON.stringify({ items }), file_name: 'styles.js', storage_key: key, status: 'ready' }).execute();
    mkdirSync(join(pipelineDir, 'library/themes/glass/captions'), { recursive: true });
    writeFileSync(join(pipelineDir, 'library/themes/glass/captions/catalog.json'), JSON.stringify({ id: 'captions', title: 'Captions', items: [{ id: 'box' }], retired: [{ id: 'old-box' }] }));
    await db.updateTable('projects').set({ storyboard: JSON.stringify({ title: 'Hi', theme: 'my-brand', shots: [] }) }).where('id', '=', projectId).execute();

    let seen: { items: { id: string; backed?: boolean }[]; retired?: { id: string }[] } = { items: [] };
    behaviour = () => {
      seen = JSON.parse(readFileSync(join(pipelineDir, 'library/themes/my-brand/captions/catalog.json'), 'utf8')) as typeof seen;
      return 0;
    };
    await runJob({ ...deps(), allowThemePython: true }, await queueJob('stills'));
    expect(seen.items.map(({ id, backed }) => ({ id, backed }))).toEqual([{ id: 'marker-slip', backed: undefined }, { id: 'marker-box', backed: true }]);
    expect(seen.retired).toEqual([]);

    // Where the file itself is not written out, the parent's file and the parent's list go together.
    await runJob(deps(), await queueJob('stills'));
    expect(seen.items).toEqual([{ id: 'box' }]);

    await db.deleteFrom('theme_files').where('theme_id', '=', theme.id).where('kind', '=', 'captions').execute();
  });

  it('runs the storyboard the job was started on, not one saved afterwards', async () => {
    await db.updateTable('projects').set({ storyboard: JSON.stringify({ title: 'Checked', theme: 'glass', shots: [] }), revision: 40 }).where('id', '=', projectId).execute();
    behaviour = () => 0;
    const id = await queueJob('stills');
    // Saved after the job was accepted: never checked for this job, so it must not be what runs.
    await db.updateTable('projects').set({ storyboard: JSON.stringify({ title: 'Swapped in', theme: '../../projects/video/assets/t', shots: [] }), revision: 41 }).where('id', '=', projectId).execute();
    await runJob(deps(), id);
    expect(JSON.parse(ran[0]!.seen.storyboard!)).toEqual({ title: 'Checked', theme: 'glass', shots: [] });
    expect((await jobRow(id)).status).toBe('succeeded');
  });

  it('refuses a theme name that is a path, whatever the job', async () => {
    await db.updateTable('projects').set({ storyboard: JSON.stringify({ title: 'x', theme: '../../projects/video/assets/t', shots: [] }), revision: 50 }).where('id', '=', projectId).execute();
    const id = await queueJob('footage');
    await runJob(deps(), id);
    expect(ran).toEqual([]);
    expect(await jobRow(id)).toMatchObject({ status: 'failed' });
    expect((await jobRow(id)).error).toContain('is not a theme name');

    // The same for a single piece that borrows a "theme".
    await db.updateTable('projects').set({ storyboard: JSON.stringify({ title: 'x', theme: 'glass', overlays: [{ piece: 'overlays/card', theme: '/etc' }] }), revision: 51 }).where('id', '=', projectId).execute();
    const second = await queueJob('stills');
    await runJob(deps(), second);
    expect((await jobRow(second)).status).toBe('failed');
  });

  it('never lets a plan take the name of a file the worker writes', async () => {
    for (const [revision, plan] of [[60, 'approval.json'], [61, 'storyboard.json'], [62, 'review.json']] as const) {
      await db.updateTable('projects').set({ storyboard: JSON.stringify({ title: 'x', theme: 'glass', plan, shots: [] }), plan: JSON.stringify({ storyboard: 'forged', beats: [] }), revision, approved_revision: null, made_at: null }).where('id', '=', projectId).execute();
      let seen: Record<string, string | null> = {};
      behaviour = (dir) => {
        const read = (name: string) => (existsSync(join(dir, name)) ? readFileSync(join(dir, name), 'utf8') : null);
        seen = { approval: read('approval.json'), storyboard: read('storyboard.json'), plan: read('plan.json') };
        return 0;
      };
      await runJob(deps(), await queueJob('stills'));
      // Not approved, so there is no approval record; the storyboard is the storyboard; the plan went to plan.json.
      expect(seen.approval, plan).toBeNull();
      expect(JSON.parse(seen.storyboard!).title, plan).toBe('x');
      expect(JSON.parse(seen.plan!).storyboard, plan).toBe('forged');
    }
    await db.updateTable('projects').set({ plan: null }).where('id', '=', projectId).execute();
  });

  it('clears away what a crashed job left behind before the next user’s job', async () => {
    // Left by a worker that died: another user's theme folder under the same name, their project, their style.
    mkdirSync(join(pipelineDir, 'library/themes/my-brand/overlays/pieces'), { recursive: true });
    writeFileSync(join(pipelineDir, 'library/themes/my-brand/theme.json'), JSON.stringify({ id: 'my-brand', colors: { azure: '#000000' } }));
    writeFileSync(join(pipelineDir, 'library/themes/my-brand/overlays/pieces/card.js'), 'export const someoneElses = 1;');
    mkdirSync(join(pipelineDir, 'projects/their-project'), { recursive: true });
    mkdirSync(join(pipelineDir, 'style'), { recursive: true });
    writeFileSync(join(pipelineDir, 'style/profile.json'), '{"theirs":true}');
    await db.updateTable('users').set({ style: null }).where('id', '=', USER).execute();
    await db.updateTable('projects').set({ storyboard: JSON.stringify({ title: 'Hi', theme: 'my-brand', shots: [] }), revision: 70 }).where('id', '=', projectId).execute();

    behaviour = () => 0;
    await runJob(deps(), await queueJob('stills'));
    expect(JSON.parse(ran[0]!.seen.brandTheme!).colors.azure).toBe('#FF0066'); // this user's theme, rebuilt
    expect(ran[0]!.seen.brandPiece).toBe('export const piece = 1;');
    expect(ran[0]!.seen.style).toBeNull();
    expect(existsSync(join(pipelineDir, 'projects/their-project'))).toBe(false);
  });

  it('cleans up after itself when getting the project ready fails', async () => {
    const failing = { ...storage, downloadTo: async () => { throw new Error('storage is down'); } } as unknown as MemoryStorage;
    const id = await queueJob('stills');
    await runJob({ ...deps(), storage: failing }, id);
    expect((await jobRow(id)).status).toBe('failed');
    expect(existsSync(join(pipelineDir, 'projects/video'))).toBe(false);
    expect(readdirSync(join(pipelineDir, 'library/themes'))).toEqual(['glass']);
    expect(readdirSync(join(pipelineDir, 'projects')).filter((name) => name.startsWith('.settings'))).toEqual([]);
  });

  it('runs a job once, even if the queue delivers it twice', async () => {
    behaviour = () => 0;
    const id = await queueJob('stills');
    await runJob(deps(), id);
    await runJob(deps(), id);
    expect(ran).toHaveLength(1);
  });

  it('reports a crash without leaking its cause, and never leaves the job running', async () => {
    const id = await queueJob('stills');
    await runJob({ ...deps(), runCommand: async () => { throw new Error('ENOENT /secret/path'); } }, id);
    const job = await jobRow(id);
    expect(job.status).toBe('failed');
    expect(job.error).not.toContain('secret');
  });
});

describe('several jobs asked of one video', () => {
  it('runs them one after another, and leaves one alone while another is running', async () => {
    behaviour = () => 0;
    const first = await queueJob('stills');
    const insert = async (kind: 'stills' | 'make') => (await db.insertInto('jobs').values({ owner_id: USER, project_id: projectId, kind, revision: (await db.selectFrom('jobs').select('revision').where('id', '=', first).executeTakeFirstOrThrow()).revision, input: '{}' }).returning('id').executeTakeFirstOrThrow()).id;
    const second = await insert('stills');
    const third = await insert('stills');
    ran = [];

    // The queue delivers the newest first; it finds the project free, runs, and then takes the ones waiting.
    await runJob(deps(), third);
    expect(ran).toHaveLength(3);
    const rows = await db.selectFrom('jobs').select(['id', 'status']).where('id', 'in', [first, second, third]).execute();
    expect(rows.every((row) => row.status === 'succeeded')).toBe(true);

    // While one is running (on another worker, say), a second is not started here.
    const running = await insert('stills');
    await db.updateTable('jobs').set({ status: 'running', started_at: new Date(), heartbeat_at: new Date() }).where('id', '=', running).execute();
    const waits = await insert('stills');
    ran = [];
    await runJob(deps(), waits);
    expect(ran).toHaveLength(0);
    expect((await jobRow(waits)).status).toBe('queued');
    await db.updateTable('jobs').set({ status: 'failed' }).where('id', 'in', [running, waits]).execute();
  });

  it('where jobs run in several lines, hands the next one waiting to its own line instead of running it here', async () => {
    behaviour = () => 0;
    const first = await queueJob('stills');
    const waiting = (await db.insertInto('jobs').values({ owner_id: USER, project_id: projectId, kind: 'make', revision: (await jobRow(first)).revision, input: '{}' }).returning('id').executeTakeFirstOrThrow()).id;
    ran = [];
    const handed: string[] = [];

    await runJob({ ...deps(), handOff: async (jobId) => void handed.push(jobId) }, first);
    expect(ran).toHaveLength(1);
    expect(handed).toEqual([waiting]);
    expect((await jobRow(waiting)).status).toBe('queued');
    await db.updateTable('jobs').set({ status: 'failed' }).where('id', '=', waiting).execute();
  });
});

describe('what each job runs', () => {
  const run = (kind: Parameters<typeof commandsFor>[0], input: Record<string, unknown>) => commandsFor(kind, { project: 'video', input, theme: 'glass' }).map((command) => `${command.script} ${command.args.join(' ')}`);

  it('passes the open-source commands’ own flags, and only as separate arguments', () => {
    expect(run('make', { noCache: true, qaWarn: true, scale: 0.5 })).toEqual(['make.mjs video --scale 0.5 --qa-warn --no-cache']);
    expect(run('cut', { raw: 'raw/take.mp4', gap: 0.2, padEnd: 0.3, tight: 70, lufs: -16, drop: '12-15', sounds: '12.3-12.9,40-40.6' })).toEqual(['cut.mjs video projects/video/raw/take.mp4 --gap 0.2 --pad-end 0.3 --tight 70 --lufs -16 --drop 12-15 --sounds 12.3-12.9,40-40.6']);
    expect(run('cut', { relevel: true, lufs: -14 })).toEqual(['cut.mjs video --relevel --lufs -14']);
    expect(run('footage', { uncut: true, video: 'raw/edited.mp4' })).toEqual(['footage.mjs video projects/video/raw/edited.mp4 --theme glass --uncut']);
    expect(run('voice', { recording: 'voice/take.wav', shots: ['hook', 'two'], accept: ['three'], list: true })).toEqual(['voice.mjs video --from projects/video/voice/take.wav --shot hook,two --accept three --list']);
    expect(run('frames', { mode: 'run', from: 3, to: 6 })).toEqual(['frames.mjs video --from 3 --to 6 --fps 6']);
    expect(run('lean', { from: 2, to: 9, noSound: true })).toEqual(['lean-make.mjs video --from 2 --to 9 --no-sound']);
    expect(run('transcribe', { file: 'raw/take.mp4' })).toEqual(['transcribe.mjs projects/video/raw/take.mp4 projects/video/transcript-take.json']);
    expect(run('transcribe', { file: 'footage.mp4', replaceWords: true })).toEqual(['transcribe.mjs projects/video/footage.mp4 projects/video/words.json']);
    expect(run('qa', { preview: true })).toEqual(['qa.mjs video --preview']);
    // A value that is not what the flag takes is left out, never passed on.
    expect(run('voice', { recording: 'voice/take.wav', shots: ['a', '--list'] })).toEqual(['voice.mjs video --from projects/video/voice/take.wav']);
    expect(run('cut', { raw: 'raw/take.mp4', gap: '--list' })).toEqual(['cut.mjs video projects/video/raw/take.mp4']);
  });
});

describe('the pipeline’s environment', () => {
  it('never includes the worker’s database or storage secrets', () => {
    const env = pipelineEnv({ PATH: '/bin', HOME: '/home/w', SUPABASE_DB_SECRET_KEY: 's', SUPABASE_DB_POSTGRES_URL: 'p', REDIS_URL: 'r', CONTENTSKILLS_JOBS: '2', ELEVENLABS_API_KEY: 'k' });
    expect(env).toEqual({ PATH: '/bin', HOME: '/home/w', CONTENTSKILLS_JOBS: '2' });
  });
});
