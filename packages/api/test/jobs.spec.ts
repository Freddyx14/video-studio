import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import faceless from '../../engine/test/fixtures/faceless-ai-voice.storyboard.json' with { type: 'json' };
import talkingHead from '../../engine/test/fixtures/talking-head.storyboard.json' with { type: 'json' };
import { sign, startHarness, USER_A, USER_B, type Harness } from './harness';

let h: Harness;
let api: Harness['api'];
let userA: string;
const params = { name: 'video' };

beforeAll(async () => {
  h = await startHarness();
  api = h.api;
  userA = await sign(USER_A);
  h.as(userA);
  await api.projects.create({ body: { name: 'video', storyboard: faceless as Record<string, unknown> } });
});
afterAll(() => h.close());

/** Stands in for the browser sending the bytes to the signed link. */
const keyOf = (url: string) => url.replace('memory://upload/', '');

describe('uploads', () => {
  let fileId: string;

  it('hands out a link to send a file straight to storage, inside the user’s own folder', async () => {
    const created = await api.files.createUpload({ params, body: { path: 'assets/photo.jpg', contentType: 'image/jpeg' } });
    if (!created.ok) throw new Error(created.error.message);
    fileId = created.data.file.id;
    expect(created.data.file).toMatchObject({ path: 'assets/photo.jpg', role: 'upload', status: 'pending', url: null });
    expect(keyOf(created.data.upload.url)).toMatch(new RegExp(`^users/${USER_A}/projects/[0-9a-f-]{36}/assets/photo\\.jpg$`));

    // Not ready until the bytes have arrived.
    expect(await api.files.completeUpload({ params: { ...params, id: fileId } })).toMatchObject({ status: 409, error: { code: 'file_not_uploaded' } });

    h.storage.put(keyOf(created.data.upload.url), 'jpeg bytes');
    const ready = await api.files.completeUpload({ params: { ...params, id: fileId } });
    expect(ready).toMatchObject({ ok: true, data: { status: 'ready', bytes: 10 } });
    expect(ready.ok && ready.data.url).toContain('memory://download/');
  });

  it('refuses paths outside the upload folders, and files that are not media', async () => {
    const bad = (path: string, contentType = 'image/png') => api.files.createUpload({ params, body: { path, contentType } });
    expect((await bad('out/cut.mp4')).status).toBe(400);
    expect((await bad('assets/../../other/secret.png')).status).toBe(400);
    expect((await bad('assets/.hidden/x.png')).status).toBe(400);
    expect((await bad('storyboard.json')).status).toBe(400);
    expect((await bad('assets/page.html', 'text/html')).status).toBe(400);
    // Nothing a renderer could run as code, whatever it claims to be.
    for (const path of ['assets/t/captions/styles.js', 'assets/t/transitions/theme_transitions.py', 'assets/kit.mjs', 'assets/noextension']) {
      expect((await bad(path, 'image/png')).status, path).toBe(400);
    }
    expect((await bad('assets/clips/0-raw.jpg', 'image/jpeg')).ok).toBe(true);
  });

  it('lists files by folder and keeps them private to their owner', async () => {
    const listed = await api.files.list({ params, query: { prefix: 'assets/' } });
    expect(listed.ok && listed.data.files.map((file) => file.path)).toContain('assets/photo.jpg');
    expect((await api.files.list({ params, query: { prefix: 'a%' } })).ok && true).toBe(true);
    const literal = await api.files.list({ params, query: { prefix: 'a%' } });
    expect(literal.ok && literal.data.files).toEqual([]);

    h.as(await sign(USER_B));
    expect((await api.files.list({ params, query: {} })).status).toBe(404);
    expect((await api.files.delete({ params: { ...params, id: fileId } })).status).toBe(404);
    h.as(userA);
  });

  it('deletes an upload and its bytes', async () => {
    expect(h.storage.keys()).toHaveLength(1);
    expect((await api.files.delete({ params: { ...params, id: fileId } })).ok).toBe(true);
    expect(h.storage.keys()).toEqual([]);
  });
});

describe('jobs', () => {
  let jobId: string;

  it('will not make the video before the user has approved the storyboard', async () => {
    const refused = await api.jobs.start({ params, body: { kind: 'make' } });
    expect(refused).toMatchObject({ status: 409, error: { code: 'approval_required' } });
    expect(h.queue.messages).toEqual([]);
  });

  it('queues stills without approval, and one job per project at a time', async () => {
    const started = await api.jobs.start({ params, body: { kind: 'stills' } });
    if (!started.ok) throw new Error(started.error.message);
    jobId = started.data.id;
    expect(started.data).toMatchObject({ project: 'video', kind: 'stills', status: 'queued', revision: 1, outputs: [] });
    expect(h.queue.messages).toEqual([{ queue: 'render', message: { jobId } }]);

    expect(await api.jobs.start({ params, body: { kind: 'sketch' } })).toMatchObject({ status: 409, error: { code: 'job_in_progress' } });
  });

  it('shows what a finished job made, with links to each file', async () => {
    // What the worker does when it finishes: record the files, then the result.
    const project = await h.db.selectFrom('projects').select('id').where('name', '=', 'video').executeTakeFirstOrThrow();
    const key = `users/${USER_A}/projects/${project.id}/out/review/01-hook.jpg`;
    h.storage.put(key, 'jpg');
    await h.db.insertInto('files').values({ owner_id: USER_A, project_id: project.id, path: 'out/review/01-hook.jpg', role: 'output', storage_key: key, content_type: 'image/jpeg', bytes: 3, status: 'ready' }).execute();
    await h.db.updateTable('jobs').set({ status: 'succeeded', finished_at: new Date(), result: JSON.stringify({ files: ['out/review/01-hook.jpg'] }) }).where('id', '=', jobId).execute();

    const job = await api.jobs.get({ params: { id: jobId } });
    if (!job.ok) throw new Error(job.error.message);
    expect(job.data.status).toBe('succeeded');
    expect(job.data.outputs).toMatchObject([{ path: 'out/review/01-hook.jpg', role: 'output', status: 'ready' }]);
    expect(job.data.outputs[0]?.url).toContain(key);

    // A file a job made cannot be deleted as if it were an upload.
    const made = job.data.outputs[0]!;
    expect((await api.files.delete({ params: { ...params, id: made.id } })).status).toBe(409);

    h.as(await sign(USER_B));
    expect((await api.jobs.get({ params: { id: jobId } })).status).toBe(404);
    h.as(userA);
  });

  it('makes the video once approved, and refuses a storyboard with problems', async () => {
    await api.projects.approve({ params, body: { revision: 1 } });
    const made = await api.jobs.start({ params, body: { kind: 'make' } });
    expect(made).toMatchObject({ ok: true, data: { kind: 'make', status: 'queued' } });
    await h.db.updateTable('jobs').set({ status: 'failed', finished_at: new Date() }).where('status', '=', 'queued').execute();

    await api.projects.saveStoryboard({ params, body: { storyboard: { title: 'x', theme: 'minimal', shots: [] } } });
    expect(await api.jobs.start({ params, body: { kind: 'stills' } })).toMatchObject({ status: 422, error: { code: 'storyboard_not_valid' } });
  });

  it('cuts a raw take only once it is uploaded, and then checks footage against the cut', async () => {
    await api.projects.create({ body: { name: 'talk', storyboard: talkingHead as Record<string, unknown> } });
    const talk = { name: 'talk' };
    const before = await api.projects.get({ params: talk });
    expect(before.ok && before.data.check.problems[0]).toContain('The footage was never cut');

    expect(await api.jobs.start({ params: talk, body: { kind: 'cut' } })).toMatchObject({ status: 422, error: { code: 'job_input_missing' } });
    expect((await api.jobs.start({ params: talk, body: { kind: 'cut', raw: 'raw/take.mp4' } })).status).toBe(422);

    const upload = await api.files.createUpload({ params: talk, body: { path: 'raw/take.mp4', contentType: 'video/mp4' } });
    if (!upload.ok) throw new Error(upload.error.message);
    h.storage.put(keyOf(upload.data.upload.url), 'mp4');
    await api.files.completeUpload({ params: { ...talk, id: upload.data.file.id } });
    // Sounds to remove are times and nothing else: they become an argument of the cut.
    for (const sounds of ['--list', '12.3', '1-2;rm', '../1-2']) expect((await api.jobs.start({ params: talk, body: { kind: 'cut', raw: 'raw/take.mp4', sounds } })).status).toBe(400);
    expect(await api.jobs.start({ params: talk, body: { kind: 'cut', raw: 'raw/take.mp4', sounds: '12.3-12.9,40-40.6' } })).toMatchObject({ ok: true, data: { kind: 'cut' } });

    // Once the cut and footage jobs have left their measurements, the storyboard checks clean.
    const project = await h.db.selectFrom('projects').select('id').where('name', '=', 'talk').executeTakeFirstOrThrow();
    for (const [path, body] of [['edit/edl.json', { duration: { after: 36.167 } }], ['faces.json', { duration: 36.167 }]] as const) {
      const key = `users/${USER_A}/projects/${project.id}/${path}`;
      h.storage.put(key, JSON.stringify(body));
      await h.db.insertInto('files').values({ owner_id: USER_A, project_id: project.id, path, role: 'output', storage_key: key, status: 'ready' }).execute();
    }
    const after = await api.projects.get({ params: talk });
    expect(after.ok && after.data.check.problems).toEqual([]);
  });
});

describe('jobs that stop without finishing', () => {
  it('fails a running job whose worker has gone quiet, so the project is not blocked for ever', async () => {
    await api.projects.create({ body: { name: 'stuck', storyboard: faceless as Record<string, unknown> } });
    const stuck = { name: 'stuck' };
    const started = await api.jobs.start({ params: stuck, body: { kind: 'stills' } });
    if (!started.ok) throw new Error(started.error.message);
    // The worker claimed it and then died three minutes ago.
    await h.db.updateTable('jobs').set({ status: 'running', started_at: new Date(Date.now() - 300_000), heartbeat_at: new Date(Date.now() - 180_000) }).where('id', '=', started.data.id).execute();

    const again = await api.jobs.start({ params: stuck, body: { kind: 'stills' } });
    expect(again).toMatchObject({ ok: true, data: { status: 'queued' } });
    const old = await api.jobs.get({ params: { id: started.data.id } });
    expect(old).toMatchObject({ ok: true, data: { status: 'failed' } });
    expect(old.ok && old.data.error).toContain('stopped before the job finished');
  });

  it('leaves alone a running job that is still saying it is alive', async () => {
    await h.db.updateTable('jobs').set({ status: 'running', started_at: new Date(Date.now() - 1_800_000), heartbeat_at: new Date() }).where('status', '=', 'queued').execute();
    expect(await api.jobs.start({ params: { name: 'stuck' }, body: { kind: 'stills' } })).toMatchObject({ status: 409, error: { code: 'job_in_progress' } });
    await h.db.updateTable('jobs').set({ status: 'failed' }).where('status', '=', 'running').execute();
  });

  it('shows what a failed job still made', async () => {
    const project = await h.db.selectFrom('projects').select('id').where('name', '=', 'stuck').executeTakeFirstOrThrow();
    const key = `users/${USER_A}/projects/${project.id}/out/cut.mp4`;
    h.storage.put(key, 'video');
    await h.db.insertInto('files').values({ owner_id: USER_A, project_id: project.id, path: 'out/cut.mp4', role: 'output', storage_key: key, status: 'ready' }).execute();
    const job = await h.db.insertInto('jobs').values({ owner_id: USER_A, project_id: project.id, kind: 'make', status: 'failed', revision: 1, input: '{}', error: 'FAIL: quality check', result: JSON.stringify({ files: ['out/cut.mp4'] }) }).returning('id').executeTakeFirstOrThrow();
    const shown = await api.jobs.get({ params: { id: job.id } });
    expect(shown.ok && shown.data.outputs.map((file) => file.path)).toEqual(['out/cut.mp4']);
  });

  it('reads and corrects word timings, for their owner only', async () => {
    expect((await api.files.getWords({ params })).status).toBe(404);
    expect(await api.files.saveWords({ params, body: { words: [{ text: 'Cloud', start: 0, end: 0.4 }, { text: 'edits', start: 0.4, end: 0.9, probability: 0.8 } as { text: string; start: number; end: number }] } })).toMatchObject({ ok: true, data: { words: 2 } });
    expect(await api.files.saveWords({ params, body: { words: [{ text: 'Claude', start: 0, end: 0.4 }, { text: 'edits', start: 0.4, end: 0.9, probability: 0.8 } as { text: string; start: number; end: number }] } })).toMatchObject({ ok: true });
    expect(await api.files.getWords({ params })).toMatchObject({ ok: true, data: { words: [{ text: 'Claude' }, { text: 'edits', probability: 0.8 }] } });
    expect(await api.files.saveWords({ params, body: { words: [{ text: 'x', start: 2, end: 1 }] } })).toMatchObject({ status: 422, error: { message: expect.stringContaining('ends before it starts') } });
    h.as(await sign(USER_B));
    expect((await api.files.getWords({ params })).status).toBe(404);
    expect((await api.files.saveWords({ params, body: { words: [] } })).status).toBe(404);
    h.as(userA);
  });

  it('asks for what each of the newer commands needs before queuing it', async () => {
    const start = (name: string, body: Parameters<typeof api.jobs.start>[0]['body']) => api.jobs.start({ params: { name }, body });
    await api.projects.create({ body: { name: 'newer', storyboard: faceless as Record<string, unknown> } });
    expect(await start('newer', { kind: 'footage', uncut: true })).toMatchObject({ status: 422, error: { message: expect.stringContaining('"video"') } });
    expect(await start('newer', { kind: 'footage', uncut: true, video: 'raw/edited.mp4' })).toMatchObject({ status: 422, error: { message: expect.stringContaining('raw/edited.mp4') } });
    expect(await start('newer', { kind: 'cut', relevel: true })).toMatchObject({ status: 422, error: { message: expect.stringContaining('re-level') } });
    expect(await start('newer', { kind: 'transcribe' })).toMatchObject({ status: 422, error: { message: expect.stringContaining('"file"') } });
    expect(await start('newer', { kind: 'qa' })).toMatchObject({ status: 422, error: { message: expect.stringContaining('"preview": true') } });
    expect((await start('newer', { kind: 'transcribe', file: '../../etc/passwd.mp4' })).status).toBe(400);
    expect((await start('newer', { kind: 'footage', uncut: true, video: '--theme' })).status).toBe(400);
    expect((await start('newer', { kind: 'voice', recording: 'voice/take.wav', shots: ['a,--list'] })).status).toBe(400);
    expect((await start('newer', { kind: 'qa', preview: true })).ok).toBe(true);
  });

  it('lets changes to several sections wait in line for one video, and refuses anything else while it is busy', async () => {
    await h.db.updateTable('jobs').set({ status: 'failed' }).where('status', 'in', ['queued', 'running']).execute();
    const footage = (talkingHead as { footage: Record<string, unknown> }).footage;
    await api.projects.create({ body: { name: 'sections', storyboard: { ...(talkingHead as Record<string, unknown>), footage: { ...footage, uncut: true } } } });
    const id = (await h.db.selectFrom('projects').select('id').where('name', '=', 'sections').executeTakeFirstOrThrow()).id;
    await h.db.updateTable('projects').set({ made_at: new Date() }).where('id', '=', id).execute();
    const patch = (section: string) => api.jobs.start({ params: { name: 'sections' }, body: { kind: 'patch', section } });
    const first = await patch('1-2');
    if (!first.ok) throw new Error(first.error.message);
    expect((await patch('3-4')).ok).toBe(true);
    expect((await patch('5-6')).ok).toBe(true);
    expect(await api.jobs.start({ params: { name: 'sections' }, body: { kind: 'undo' } })).toMatchObject({ status: 409 });
    const listed = await api.jobs.list({ params: { name: 'sections' } });
    expect(listed.ok && listed.data.jobs.filter((job) => job.status === 'queued')).toHaveLength(3);
    await h.db.updateTable('jobs').set({ status: 'failed' }).where('project_id', '=', id).execute();
  });

  it('lets the video be asked for while the scenes are still waiting to be drawn, and only once', async () => {
    const name = 'sections';
    const id = (await h.db.selectFrom('projects').select('id').where('name', '=', name).executeTakeFirstOrThrow()).id;
    const drawing = await api.jobs.start({ params: { name }, body: { kind: 'frames', mode: 'scenes' } });
    if (!drawing.ok) throw new Error(drawing.error.message);
    const project = await api.projects.get({ params: { name } });
    if (!project.ok) throw new Error(project.error.message);
    const approved = await api.projects.approve({ params: { name }, body: { revision: project.data.revision } });
    if (!approved.ok) throw new Error(approved.error.message);
    const make = await api.jobs.start({ params: { name }, body: { kind: 'make' } });
    expect(make).toMatchObject({ ok: true, data: { status: 'queued' } });
    // a second video, or anything else, still waits for this one
    expect(await api.jobs.start({ params: { name }, body: { kind: 'make' } })).toMatchObject({ status: 409 });
    expect(await api.jobs.start({ params: { name }, body: { kind: 'frames', mode: 'scenes' } })).toMatchObject({ status: 409 });
    await h.db.updateTable('jobs').set({ status: 'failed' }).where('project_id', '=', id).execute();
  });

  it('offers the lean draft only for a talking-head video', async () => {
    await api.projects.create({ body: { name: 'from-a-script', storyboard: faceless as Record<string, unknown> } });
    const refused = await api.jobs.start({ params: { name: 'from-a-script' }, body: { kind: 'lean' } });
    expect(refused).toMatchObject({ status: 422, error: { message: expect.stringContaining('talking-head') } });
  });

  it('gives the list of videos a preview once something has been drawn, and none to another user', async () => {
    const listed = await api.projects.list();
    const video = listed.ok ? listed.data.projects.find((project) => project.name === 'video') : undefined;
    // The stills job earlier in this file drew out/review/01-…jpg for it.
    expect(video?.preview).toMatchObject({ kind: expect.stringMatching(/image|video/), url: expect.any(String) });
    h.as(await sign(USER_B));
    const theirs = await api.projects.list();
    expect(theirs.ok && theirs.data.projects.every((project) => project.preview === null)).toBe(true);
    h.as(userA);
  });

  it('shows in the list of videos that one is being worked on', async () => {
    const listed = await api.projects.list();
    const busy = listed.ok ? listed.data.projects.filter((project) => project.activity.working).map((project) => project.name) : [];
    const jobs = await h.db.selectFrom('jobs').innerJoin('projects', 'projects.id', 'jobs.project_id').select('projects.name').where('jobs.status', 'in', ['queued', 'running']).execute();
    expect(busy.sort()).toEqual([...new Set(jobs.map((job) => job.name))].sort());
  });

  it('previews a part, not the whole video', async () => {
    expect((await api.jobs.start({ params: { name: 'stuck' }, body: { kind: 'preview', section: '0-36000' } })).status).toBe(422);
    expect((await api.jobs.start({ params: { name: 'stuck' }, body: { kind: 'preview', section: '3-9.5' } })).ok).toBe(true);
  });
});

describe('deleting', () => {
  it('removes a project’s stored files along with it', async () => {
    expect(h.storage.keys().some((key) => key.includes('/out/cut.mp4'))).toBe(true);
    const before = h.storage.keys().length;
    expect((await api.projects.delete({ params: { name: 'stuck' } })).ok).toBe(true);
    expect(h.storage.keys().length).toBeLessThan(before);
    const project = await h.db.selectFrom('projects').select('id').where('name', '=', 'stuck').executeTakeFirst();
    expect(project).toBeUndefined();
    expect(h.storage.keys().filter((key) => key.endsWith('/out/cut.mp4') && !key.includes('video'))).toEqual(expect.not.arrayContaining([expect.stringContaining('stuck')]));
  });
});

