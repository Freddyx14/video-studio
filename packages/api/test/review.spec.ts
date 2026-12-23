import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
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

describe('review notes', () => {
  it('numbers notes m1, m2, … and never reuses a number', async () => {
    const first = await api.marks.add({ params, body: { start: 18.2337, end: 20.4, note: '  make this chart bigger ' } });
    expect(first).toMatchObject({ ok: true, data: { id: 'm1', start: 18.234, end: 20.4, note: 'make this chart bigger', kind: 'change', status: 'open', stage: 'video', reply: '', shots: [] } });
    const second = await api.marks.add({ params, body: { start: 0, end: 1, note: 'too slow', stage: 'storyboard', section: 'hook', kind: 'question' } });
    expect(second.ok && second.data.id).toBe('m2');

    expect((await api.marks.remove({ params: { ...params, id: 'm2' } })).ok).toBe(true);
    const third = await api.marks.add({ params, body: { start: 1, end: 2, note: 'again' } });
    expect(third.ok && third.data.id).toBe('m3');
    const listed = await api.marks.list({ params });
    expect(listed.ok && listed.data.marks.map((mark) => mark.id)).toEqual(['m1', 'm3']);
  });

  it('tells the list of videos how many notes are waiting, and stops counting one once it is done', async () => {
    const waiting = async () => {
      const listed = await api.projects.list();
      return listed.ok ? listed.data.projects.find((project) => project.name === params.name)?.activity : undefined;
    };
    const before = (await waiting())!.openNotes;
    const added = await api.marks.add({ params, body: { start: 1, end: 2, note: 'count me' } });
    if (!added.ok) throw new Error(added.error.message);
    expect(await api.marks.add({ params, body: { start: 1, end: 2, note: 'love this', kind: 'keep' } })).toMatchObject({ ok: true, data: { kind: 'keep', status: 'done' } });
    expect(await waiting()).toMatchObject({ openNotes: before + 1, working: false });
    await api.marks.update({ params: { ...params, id: added.data.id }, body: { status: 'done' } });
    expect((await waiting())!.openNotes).toBe(before);
    const one = await api.projects.get({ params });
    expect(one.ok && one.data.activity.openNotes).toBe(before);
  });

  it('keeps screenshots with a note, and only from the project’s screenshot folder', async () => {
    const withShot = await api.marks.add({ params, body: { start: 4, end: 5, note: 'this frame', shots: ['review-shots/4.20s-1.jpg', 'review-shots/4.20s-1.jpg'] } });
    expect(withShot).toMatchObject({ ok: true, data: { shots: ['review-shots/4.20s-1.jpg'] } });
    expect((await api.marks.add({ params, body: { start: 4, end: 5, note: 'x', shots: ['out/cut.mp4'] } })).status).toBe(400);
    expect((await api.marks.add({ params, body: { start: 4, end: 5, note: 'x', shots: ['review-shots/../../secret.jpg'] } })).status).toBe(400);
    const upload = await api.files.createUpload({ params, body: { path: 'review-shots/4.20s-1.jpg', contentType: 'image/jpeg' } });
    expect(upload.ok).toBe(true);
    if (withShot.ok) await api.marks.remove({ params: { ...params, id: withShot.data.id } });
  });

  it('refuses a range that ends before it starts, and an empty note', async () => {
    expect(await api.marks.add({ params, body: { start: 5, end: 5, note: 'x' } })).toMatchObject({ status: 422, error: { code: 'mark_invalid' } });
    expect((await api.marks.add({ params, body: { start: 1, end: 2, note: '   ' } })).status).toBe(422);
    expect((await api.marks.update({ params: { ...params, id: 'm1' }, body: { end: 3 } })).status).toBe(422);
  });

  it('lets the agent answer and resolve a note', async () => {
    const updated = await api.marks.update({ params: { ...params, id: 'm1' }, body: { status: 'done', reply: 'Chart is 40% bigger.' } });
    expect(updated).toMatchObject({ ok: true, data: { status: 'done', reply: 'Chart is 40% bigger.', note: 'make this chart bigger' } });
    expect((await api.marks.update({ params: { ...params, id: 'm99' }, body: { status: 'done' } })).status).toBe(404);
  });

  it('keeps notes private to the project’s owner', async () => {
    h.as(await sign(USER_B));
    expect((await api.marks.list({ params })).status).toBe(404);
    expect((await api.marks.add({ params, body: { start: 1, end: 2, note: 'hi' } })).status).toBe(404);
    expect((await api.marks.update({ params: { ...params, id: 'm1' }, body: { reply: 'x' } })).status).toBe(404);
    expect((await api.marks.remove({ params: { ...params, id: 'm1' } })).status).toBe(404);
    h.as(userA);
  });
});

describe('sending notes to the agent', () => {
  const sent = { name: 'sent' };
  const FIRST = 'listener1';
  const SECOND = 'listener2';
  const ids = (result: { ok: true; data: { marks: { id: string }[] } } | { ok: false }) => (result.ok ? result.data.marks.map((mark) => mark.id) : null);
  const add = async (note: string, body: { kind?: 'keep' } = {}) => {
    const added = await api.marks.add({ params: sent, body: { start: 1, end: 2, note, ...body } });
    if (!added.ok) throw new Error(added.error.message);
    return added.data.id;
  };
  const send = (...notes: string[]) => api.marks.send({ params: sent, body: { ids: notes } });
  const receive = (listener: string, body: { start?: boolean; received?: { id: string; sentAt: string }[]; stop?: boolean } = {}) => api.marks.receive({ params: sent, body: { listener, ...body } });
  const update = (id: string, body: { note?: string; status?: 'open' | 'in-progress' | 'done'; kind?: 'keep' | 'cut'; start?: number; end?: number; shots?: string[]; reply?: string }) => api.marks.update({ params: { ...sent, id }, body });
  const read = async (id: string) => {
    const listed = await api.marks.list({ params: sent });
    return listed.ok ? listed.data.marks.find((mark) => mark.id === id) : undefined;
  };
  /** A note as it is now, the way a listener acknowledges it. */
  const had = async (id: string) => ({ id, sentAt: (await read(id))!.sentAt! });
  const listening = async () => {
    const listed = await api.marks.list({ params: sent });
    return listed.ok ? listed.data.listening : null;
  };
  /** The listener was last seen this many seconds ago. */
  const seenAgo = (seconds: number) => h.db.updateTable('projects').set({ listener_seen_at: new Date(Date.now() - seconds * 1000) }).where('name', '=', 'sent').execute();
  /** The row as Postgres stores it: `version` changes on any write, even one that changes nothing. */
  const row = async () => (await h.pg.query<{ version: string; updated: string }>(`select xmin::text || ctid::text as version, updated_at::text as updated from projects where name = 'sent'`)).rows[0]!;

  beforeAll(async () => {
    h.as(userA);
    await api.projects.create({ body: { name: 'sent', storyboard: faceless as Record<string, unknown> } });
  });
  // Every test starts with nobody listening and no notes.
  beforeEach(async () => {
    h.as(userA);
    await h.db.deleteFrom('review_marks').where('project_id', 'in', h.db.selectFrom('projects').select('id').where('name', '=', 'sent')).execute();
    await h.db.updateTable('projects').set({ listener_id: null, listener_seen_at: null, finished_at: null }).where('name', '=', 'sent').execute();
  });

  it('keeps a note sent while nobody listens for the next listener, and counts it as received only when told', async () => {
    const [one, two, saved] = [await add('one'), await add('two'), await add('only saved')];
    expect(await read(one)).toMatchObject({ status: 'open', sentAt: null, receivedAt: null });
    const result = await send(two, one);
    expect(result).toMatchObject({ ok: true, data: { listening: false } });
    expect(ids(result)).toEqual([one, two]);
    expect(await read(one)).toMatchObject({ status: 'in-progress', sentAt: expect.any(String), receivedAt: null });

    const first = await receive(FIRST, { start: true });
    expect(first).toMatchObject({ ok: true, data: { replaced: false, kind: 'shots' } });
    expect(ids(first)).toEqual([one, two]);
    // Not acknowledged: given again, so a listener that died in between loses nothing.
    expect(ids(await receive(FIRST))).toEqual([one, two]);
    expect(ids(await receive(FIRST, { received: [await had(one)] }))).toEqual([two]);
    expect((await read(one))!.receivedAt).toBeTruthy();
    // A note that is only saved cannot be received, and one that is gone is no error.
    expect(ids(await receive(FIRST, { received: [{ id: saved, sentAt: (await had(two)).sentAt }, { id: 'm999', sentAt: (await had(two)).sentAt }] }))).toEqual([two]);
    expect(await read(saved)).toMatchObject({ status: 'open', sentAt: null, receivedAt: null });
  });

  it('says what kind of video the notes are for', async () => {
    await api.projects.create({ body: { name: 'sent-talk', storyboard: talkingHead as Record<string, unknown> } });
    expect(await api.marks.receive({ params: { name: 'sent-talk' }, body: { listener: FIRST } })).toMatchObject({ ok: true, data: { kind: 'footage', replaced: false } });
  });

  it('gives the notes to the newest listener, and nothing to the one it replaced', async () => {
    const id = await add('one');
    await receive(FIRST, { start: true });
    await send(id);
    expect(ids(await receive(SECOND, { start: true }))).toEqual([id]);
    expect(await receive(FIRST, { received: [await had(id)] })).toMatchObject({ ok: true, data: { replaced: true, marks: [] } });
    expect((await read(id))!.receivedAt).toBeNull();
    // The replaced one cannot stop the new one either, and the new one still has its notes.
    expect(await receive(FIRST, { stop: true })).toMatchObject({ ok: true, data: { replaced: true } });
    expect(await listening()).toBe(true);
    expect(ids(await receive(SECOND))).toEqual([id]);
    // Quiet is not gone: only another start takes its place.
    await seenAgo(60);
    expect(await receive(FIRST)).toMatchObject({ ok: true, data: { replaced: true, marks: [] } });
  });

  it('leaves exactly one current listener when several start at once', async () => {
    const all = ['racer001', 'racer002', 'racer003', 'racer004'];
    await Promise.all(all.map((listener) => receive(listener, { start: true })));
    const after = await Promise.all(all.map((listener) => receive(listener)));
    expect(after.filter((result) => result.ok && !result.data.replaced)).toHaveLength(1);
  });

  it('stops: nobody is listening, notes wait, and any listener can take the empty place', async () => {
    const [given, waits] = [await add('had'), await add('waits')];
    await receive(FIRST, { start: true });
    expect(await listening()).toBe(true);
    await send(given, waits);
    expect(await receive(FIRST, { received: [await had(given)], stop: true })).toMatchObject({ ok: true, data: { replaced: false, marks: [] } });
    expect(await listening()).toBe(false);
    expect((await read(given))!.receivedAt).toBeTruthy();
    // Stopping twice does not make it listen again.
    await receive(FIRST, { stop: true });
    expect(await listening()).toBe(false);
    const next = await receive(SECOND);
    expect(next).toMatchObject({ ok: true, data: { replaced: false } });
    expect(ids(next)).toEqual([waits]);
    expect(await listening()).toBe(true);
  });

  it('takes a listener that has not asked for ten seconds as gone, and one that asks again as back', async () => {
    const id = await add('one');
    await receive(FIRST, { start: true });
    await seenAgo(8);
    expect(await listening()).toBe(true);
    await seenAgo(11);
    expect(await listening()).toBe(false);
    expect(await send(id)).toMatchObject({ ok: true, data: { listening: false } });
    expect(ids(await receive(FIRST))).toEqual([id]);
    expect(await listening()).toBe(true);
  });

  it('writes nothing while presence is fresh, and never makes the video look changed', async () => {
    const before = await row();
    await receive(FIRST, { start: true });
    const started = await row();
    expect(started.version).not.toBe(before.version);
    await receive(FIRST);
    await receive(FIRST);
    expect(await row()).toEqual(started);
    await seenAgo(4);
    const old = await row();
    await receive(FIRST);
    expect((await row()).version).not.toBe(old.version);
    await receive(FIRST, { stop: true });
    await receive(FIRST, { stop: true });
    expect((await row()).updated).toBe(before.updated);
    // A real change still moves it.
    await api.projects.update({ params: sent, body: { archived: false } });
    expect((await row()).updated).not.toBe(before.updated);
  });

  it('hands out again a note that is sent again', async () => {
    const id = await add('one');
    await send(id);
    await receive(FIRST, { start: true });
    await receive(FIRST, { received: [await had(id)] });
    expect(ids(await receive(FIRST))).toEqual([]);
    expect(await send(id)).toMatchObject({ ok: true, data: { listening: true, marks: [{ id, receivedAt: null }] } });
    expect(ids(await receive(FIRST))).toEqual([id]);
  });

  it('forgets that a note was sent when it is opened again', async () => {
    const [waiting, given] = [await add('waiting'), await add('had')];
    await send(waiting, given);
    await receive(FIRST, { start: true });
    await receive(FIRST, { received: [await had(given)] });
    for (const id of [waiting, given]) expect(await update(id, { status: 'open' })).toMatchObject({ ok: true, data: { status: 'open', sentAt: null, receivedAt: null } });
    expect(ids(await receive(FIRST))).toEqual([]);
  });

  it('delivers the text as it is now, not as it was when sent', async () => {
    const id = await add('bigger');
    await send(id);
    await update(id, { note: 'much bigger' });
    expect(await receive(FIRST, { start: true })).toMatchObject({ ok: true, data: { marks: [{ id, note: 'much bigger' }] } });
  });

  it('does not take an old version as received: one changed or sent again after it was handed out is given again', async () => {
    const [id, again] = [await add('bigger'), await add('again')];
    await send(id, again);
    await receive(FIRST, { start: true });
    let given = [await had(id), await had(again)];
    // Whatever it asks for counts, not only the words.
    for (const change of [{ note: 'much bigger' }, { end: 3 }, { kind: 'cut' as const }, { shots: ['review-shots/1.jpg'] }]) {
      expect(await update(id, change)).toMatchObject({ ok: true, data: { ...change, status: 'in-progress', receivedAt: null } });
      expect(ids(await receive(FIRST, { received: [given[0]!] })), JSON.stringify(change)).toEqual([id, again]);
      given = [await had(id), given[1]!];
    }
    await send(again);
    expect(ids(await receive(FIRST, { received: given }))).toEqual([again]);
    expect(await read(id)).toMatchObject({ receivedAt: expect.any(String) });
    // A reply, a status or the same words again are no change to what it asks.
    const last = await had(again);
    await update(again, { reply: 'On it', status: 'in-progress', note: ' again ' });
    expect(ids(await receive(FIRST, { received: [last] }))).toEqual([]);
  });

  it('acknowledges a note whose time was stored finer than a millisecond', async () => {
    const id = await add('one');
    await send(id);
    await h.pg.query(`update review_marks set sent_at = '2026-01-01T10:00:00.123456Z' where note = 'one' and sent_at is not null`);
    const first = await receive(FIRST, { start: true });
    if (!first.ok) throw new Error(first.error.message);
    expect(first.data.marks[0]!.sentAt).toBe('2026-01-01T10:00:00.123Z');
    expect(ids(await receive(FIRST, { received: [{ id, sentAt: first.data.marks[0]!.sentAt! }] }))).toEqual([]);
  });

  it('refuses to change what a note asks for while the agent has it, and leaves it as it was', async () => {
    const id = await add('bigger');
    await send(id);
    await receive(FIRST, { start: true });
    await receive(FIRST, { received: [await had(id)] });
    const before = await read(id);
    for (const change of [{ note: 'smaller' }, { note: 'smaller', status: 'open' as const }, { start: 0 }, { kind: 'cut' as const }, { shots: ['review-shots/1.jpg'] }]) {
      expect(await update(id, change), JSON.stringify(change)).toMatchObject({ status: 409, error: { code: 'mark_received' } });
    }
    expect(await read(id)).toEqual(before);
    // The agent still answers it; once it is finished, its text can change again.
    expect(await update(id, { status: 'done', reply: 'Done.' })).toMatchObject({ ok: true, data: { status: 'done', receivedAt: before!.receivedAt } });
    expect(await update(id, { note: 'smaller', status: 'open' })).toMatchObject({ ok: true, data: { note: 'smaller', sentAt: null, receivedAt: null } });
  });

  it('holds the notes of a finished video until it is reopened', async () => {
    const id = await add('one');
    await send(id);
    const finished = (at: Date | null) => h.db.updateTable('projects').set({ finished_at: at }).where('name', '=', 'sent').execute();
    await finished(new Date());
    expect(ids(await receive(FIRST, { start: true }))).toEqual([]);
    expect(ids(await receive(FIRST))).toEqual([]);
    await finished(null);
    expect(ids(await receive(FIRST))).toEqual([id]);
  });

  it('never hands out a note that is done or became a 👍', async () => {
    const [done, liked] = [await add('done'), await add('liked')];
    await send(done, liked);
    await update(done, { status: 'done' });
    await update(liked, { kind: 'keep' });
    expect(ids(await receive(FIRST, { start: true }))).toEqual([]);
  });

  it('sends all or nothing: not with a done note, a 👍, an unknown one, or on a finished video', async () => {
    const [id, done, keep] = [await add('one'), await add('done'), await add('love it', { kind: 'keep' })];
    await update(done, { status: 'done' });
    const refusedDone = await send(id, done);
    expect(refusedDone).toMatchObject({ status: 422, error: { code: 'mark_invalid' } });
    expect(!refusedDone.ok && refusedDone.error.message).toContain(`${done} is already done`);
    expect(await send(id, keep)).toMatchObject({ status: 422, error: { message: expect.stringContaining(keep) } });
    expect((await send(id, 'm999')).status).toBe(404);
    expect((await api.marks.send({ params: { name: 'nowhere' }, body: { ids: [id] } })).status).toBe(404);
    expect((await send()).status).toBe(400);
    await h.db.updateTable('projects').set({ finished_at: new Date() }).where('name', '=', 'sent').execute();
    expect(await send(id)).toMatchObject({ status: 409, error: { code: 'project_finished' } });
    expect(await read(id)).toMatchObject({ status: 'open', sentAt: null });
  });

  it('is the owner’s alone, and only the person can send', async () => {
    const id = await add('one');
    const key = await api.apiKeys.create({ body: { name: 'agent' } });
    if (!key.ok) throw new Error(key.error.message);
    for (const agent of [key.data.key, await sign(USER_A, { clientId: 'claude-desktop' })]) {
      h.as(agent);
      expect(await send(id)).toMatchObject({ status: 403, error: { code: 'session_required' } });
      expect((await receive(FIRST, { start: true })).ok).toBe(true);
    }
    h.as(await sign(USER_B));
    expect((await send(id)).status).toBe(404);
    expect((await receive(SECOND, { start: true })).status).toBe(404);
    h.as(userA);
    expect(await read(id)).toMatchObject({ status: 'open', sentAt: null });
    expect((await receive(FIRST)).ok && (await listening())).toBe(true);
  });

  it('does not use up the requests the web app has left', async () => {
    const left = async () => Number((await fetch(`${h.baseUrl}/v1/projects/sent/marks`, { headers: { authorization: `Bearer ${userA}` } })).headers.get('x-ratelimit-remaining'));
    const before = await left();
    expect(before).toBeGreaterThan(0);
    for (let poll = 0; poll < 5; poll++) await receive(FIRST);
    expect(await left()).toBe(before - 1);
  });
});

describe('notes and approval', () => {
  it('will not take an approval while the user’s own storyboard notes are unanswered', async () => {
    await api.projects.create({ body: { name: 'noted', storyboard: faceless as Record<string, unknown> } });
    const noted = { name: 'noted' };
    const note = await api.marks.add({ params: noted, body: { start: 0, end: 1, note: 'too slow', stage: 'storyboard', section: 'hook' } });
    expect(await api.projects.approve({ params: noted, body: { revision: 1 } })).toMatchObject({ status: 409, error: { code: 'open_notes' } });
    // A note on the finished video does not hold up a storyboard sign-off; an answered one does not either.
    await api.marks.update({ params: { ...noted, id: note.ok ? note.data.id : '' }, body: { status: 'done' } });
    await api.marks.add({ params: noted, body: { start: 1, end: 2, note: 'later', stage: 'video' } });
    expect((await api.projects.approve({ params: noted, body: { revision: 1 } })).ok).toBe(true);
  });
});

describe('settings and style', () => {
  it('lays the user’s settings over the defaults, key by key', async () => {
    const before = await api.settings.get();
    expect(before).toMatchObject({ ok: true, data: { own: {}, merged: { me: { handle: 'yourhandle' }, audio: { voiceLufs: -14 }, voice: { provider: 'kokoro' } } } });

    const saved = await api.settings.update({ body: { own: { me: { name: 'Ada', handle: 'ada' }, audio: { voiceLufs: -13 } } } });
    if (!saved.ok) throw new Error(saved.error.message);
    const merged = saved.data.merged as { me: Record<string, string>; audio: { voiceLufs: number; truePeak: number } };
    expect(merged.me).toMatchObject({ name: 'Ada', handle: 'ada', role: 'Creator' });
    expect(merged.audio).toMatchObject({ voiceLufs: -13, truePeak: -1.5 });
    expect(saved.data.own).toEqual({ me: { name: 'Ada', handle: 'ada' }, audio: { voiceLufs: -13 } });
  });

  it('refuses settings that are not settings, saying which', async () => {
    const bad = await api.settings.update({ body: { own: { audio: { voiceLufs: 'loud' }, secrets: { key: 1 }, voice: { provider: 'siri' } } } });
    expect(bad).toMatchObject({ status: 422, error: { code: 'settings_invalid' } });
    const message = !bad.ok ? bad.error.message : '';
    expect(message).toContain('"audio.voiceLufs" must be a number');
    expect(message).toContain('"secrets" is not a setting');
    // A style profile put under settings would be stored and never used; it is refused, so the agent uses the style tool.
    expect((await api.settings.update({ body: { own: { style: { colors: { accent: '#FFD23F' } } } } })).status).toBe(422);
    expect(message).toContain('"voice.provider" is one of');
  });

  it('stores, validates and removes a style profile, one per user', async () => {
    expect(await api.settings.getStyle()).toMatchObject({ ok: true, data: { style: null } });
    expect((await api.settings.updateStyle({ body: { style: { colors: { accent: 'yellow' } } } })).status).toBe(422);
    const style = { name: 'Clean dark', colors: { accent: '#FFD23F' }, prefs: [{ note: 'no emoji', date: '2026-12-01' }] };
    expect(await api.settings.updateStyle({ body: { style } })).toMatchObject({ ok: true, data: { style } });

    h.as(await sign(USER_B));
    expect(await api.settings.getStyle()).toMatchObject({ ok: true, data: { style: null } });
    h.as(userA);
    expect(await api.settings.updateStyle({ body: { style: null } })).toMatchObject({ ok: true, data: { style: null } });
  });
});

describe('writing skills and the brand brief', () => {
  it('serves the playbooks, written for this service', async () => {
    const listed = await api.library.listSkills();
    expect(listed.ok && listed.data.skills.map((skill) => skill.id)).toEqual(expect.arrayContaining(['brand-brief', 'content-coach', 'post-writer', 'post-grader', 'viral-hooks', 'repurpose', 'post-scheduler', 'make-video', 'quality-check', 'generate', 'personal-brand-os', 'setup', 'video-rules', 'building-a-theme', 'reference', 'automate-instagram', 'automate-youtube', 'automate-linkedin', 'automate-facebook', 'automate-twitter']));
    // This repository's own skills/ are the ones served: they name the service's tools themselves.
    expect(listed.ok && listed.data.skills.find((skill) => skill.id === 'make-video')).toMatchObject({ ported: true });
    const brand = await api.library.getSkill({ params: { id: 'personal-brand-os' } });
    // The local viewer's scripts are left out; its reference pages come along.
    expect(brand.ok && brand.data.files.map((file) => file.path).some((path) => path.startsWith('scripts/'))).toBe(false);
    expect(brand.ok && brand.data.files.map((file) => file.path)).toContain('references/style-engine.md');
    const hooks = await api.library.getSkill({ params: { id: 'viral-hooks' } });
    expect(hooks.ok && hooks.data.body).toContain('100 proven hook frameworks');
    expect((await api.library.getSkill({ params: { id: 'nope' } })).status).toBe(404);
  });

  it('keeps reference styles by name, makes one the profile, and lets a storyboard name one', async () => {
    const style = { name: 'Reel look', theme: 'minimal', fonts: { display: 'Inter', text: 'Inter' }, pace: { cutsPerSecond: 0.5 } };
    expect((await api.settings.saveNamedStyle({ params: { name: 'profile' }, body: { style } })).status).toBe(400);
    expect((await api.settings.saveNamedStyle({ params: { name: 'Not A Name' }, body: { style } })).status).toBe(400);
    expect(await api.settings.saveNamedStyle({ params: { name: 'reel-look' }, body: { style: { ...style, todo: 'fill in fonts' } } })).toMatchObject({ ok: true });
    // As measured it is not finished: it cannot become the profile yet.
    expect(await api.settings.useStyle({ params: { name: 'reel-look' } })).toMatchObject({ status: 422, error: { message: expect.stringContaining('"todo"') } });
    await api.settings.saveNamedStyle({ params: { name: 'reel-look' }, body: { style } });
    await api.settings.updateStyle({ body: { style: { name: 'Old', prefs: [{ note: 'bigger captions' }] } } });
    expect(await api.settings.useStyle({ params: { name: 'reel-look' } })).toMatchObject({ ok: true, data: { style: { name: 'Reel look', prefs: [{ note: 'bigger captions' }] } } });

    // A storyboard that names it passes the check; one that names a style nobody has does not.
    const named = await api.projects.saveStoryboard({ params, body: { storyboard: { ...(faceless as Record<string, unknown>), style: 'reel-look' } } });
    expect(named.ok && named.data.check.problems.some((problem) => problem.includes('style'))).toBe(false);
    const missing = await api.projects.saveStoryboard({ params, body: { storyboard: { ...(faceless as Record<string, unknown>), style: 'no-such' } } });
    expect(missing.ok && missing.data.check.problems.join(' ')).toContain('style "no-such" does not exist (the user\'s reference styles: reel-look)');
    await api.projects.saveStoryboard({ params, body: { storyboard: faceless as Record<string, unknown> } });

    const mine = await sign(USER_B);
    h.as(mine);
    expect(await api.settings.listStyles()).toMatchObject({ ok: true, data: { styles: {} } });
    expect((await api.settings.useStyle({ params: { name: 'reel-look' } })).status).toBe(404);
    h.as(userA);
    expect((await api.settings.deleteNamedStyle({ params: { name: 'reel-look' } })).ok).toBe(true);
    await api.settings.updateStyle({ body: { style: null } });
  });

  it('keeps one brand brief per user', async () => {
    expect(await api.settings.getBrandBrief()).toMatchObject({ ok: true, data: { brief: null } });
    expect(await api.settings.updateBrandBrief({ body: { brief: '# Acme\nWe sell anvils.' } })).toMatchObject({ ok: true, data: { brief: '# Acme\nWe sell anvils.' } });
    h.as(await sign(USER_B));
    expect(await api.settings.getBrandBrief()).toMatchObject({ ok: true, data: { brief: null } });
    h.as(userA);
    expect(await api.settings.updateBrandBrief({ body: { brief: '  ' } })).toMatchObject({ ok: true, data: { brief: null } });
  });
});

describe('capturing a page and measuring a reel', () => {
  it('captures only a public web page', async () => {
    const clip = (url: string) => api.jobs.start({ params, body: { kind: 'clip', url, source: 'news' } });
    for (const url of ['http://127.0.0.1:4000/health', 'http://169.254.169.254/latest/meta-data/', 'https://internal.example/x']) {
      const refused = await clip(url);
      expect(refused.status, url).toBe(422);
    }
    expect((await api.jobs.start({ params, body: { kind: 'clip', url: 'file:///etc/passwd' } })).status).toBe(400);
    expect((await api.jobs.start({ params, body: { kind: 'clip', url: 'https://news.example/a', quotes: ['--selector'] } })).status).toBe(400);
    expect(await clip('https://news.example/article')).toMatchObject({ ok: true, data: { kind: 'clip' } });
    await h.db.updateTable('jobs').set({ status: 'failed' }).where('status', '=', 'queued').execute();
  });

  it('measures a reel only once it is uploaded', async () => {
    expect((await api.jobs.start({ params, body: { kind: 'style', reel: 'assets/reel.mp4' } })).status).toBe(422);
  });
});

describe('templates and the editing jobs', () => {
  it('lists the templates with what each takes', async () => {
    const listed = await api.library.listTemplates();
    if (!listed.ok) throw new Error(listed.error.message);
    expect(listed.data.templates.map((template) => template.id).sort()).toEqual(['chatgpt-visual-codes', 'compare-videos', 'pointer-bad-good-great', 'pointer-paid-free', 'reaction-demo', 'video-effects-showcase', 'watchlist']);
    const watchlist = listed.data.templates.find((template) => template.id === 'watchlist')!;
    expect(watchlist.kind).toBe('storyboard');
    expect(Object.keys(watchlist.inputs)).toContain('items');
    expect(watchlist.example).toBeTruthy();
  });

  it('builds from a template only with a spec that stays inside the project', async () => {
    await api.projects.create({ body: { name: 'list' } });
    const start = (body: Record<string, unknown>) => api.jobs.start({ params: { name: 'list' }, body: { kind: 'template', ...body } as never });
    expect((await start({ template: 'nope', spec: {} })).status).toBe(422);
    expect((await start({ template: 'watchlist' })).status).toBe(422);
    for (const video of ['/etc/passwd', '../../projects/other/edit/clean.mp4', 'assets/../../x.mp4', 'file:///etc/hosts']) {
      const refused = await start({ template: 'watchlist', spec: { video, items: [] } });
      expect(refused.status, video).toBe(422);
      expect(!refused.ok && refused.error.message).toContain('outside the project');
    }
    const ok = await start({ template: 'watchlist', spec: { video: 'edit/clean.mp4', items: [{ thumbnail: 'assets/01.jpg' }] } });
    expect(ok).toMatchObject({ ok: true, data: { kind: 'template', status: 'queued' } });
  });

  it('checks a storyboard’s style against the user’s profile', async () => {
    const styled = { ...(faceless as Record<string, unknown>), style: 'profile' };
    const before = await api.projects.create({ body: { name: 'styled', storyboard: styled } });
    expect(before.ok && before.data.check.problems[0]).toContain('no style profile yet');
    await api.settings.updateStyle({ body: { style: { fonts: { display: 'Sora' } } } });
    const after = await api.projects.get({ params: { name: 'styled' } });
    expect(after.ok && after.data.check.problems).toEqual([]);
    await api.settings.updateStyle({ body: { style: null } });
  });

  it('previews a section and narrates without approval, and lists a cut before making it', async () => {
    await h.db.updateTable('jobs').set({ status: 'failed' }).where('status', '=', 'queued').execute();
    const run = async (name: string, body: Record<string, unknown>) => {
      const started = await api.jobs.start({ params: { name }, body: body as never });
      await h.db.updateTable('jobs').set({ status: 'failed' }).where('status', '=', 'queued').execute();
      return started;
    };
    expect((await run('video', { kind: 'preview' })).status).toBe(422);
    expect(await run('video', { kind: 'preview', section: 'hook' })).toMatchObject({ ok: true });
    expect(await run('video', { kind: 'voice' })).toMatchObject({ ok: true });
    expect((await run('video', { kind: 'frames' })).status).toBe(422); // a faceless project uses stills
    expect((await run('video', { kind: 'cut', raw: 'raw/take.mp4', drop: '12-15;rm -rf' })).status).toBe(400);

    const started = await run('list', { kind: 'template', template: 'watchlist', spec: { items: [] } });
    expect(started.ok).toBe(true);
    const stored = await h.db.selectFrom('jobs').select('input').where('kind', '=', 'preview').executeTakeFirstOrThrow();
    expect(stored.input).toEqual({ section: 'hook' });
  });

  it('patches, trims and undoes only a finished talking-head video', async () => {
    const story = structuredClone(talkingHead) as Record<string, unknown> & { footage: Record<string, unknown> };
    story.footage.uncut = true;
    await api.projects.create({ body: { name: 'talk', storyboard: story } });
    const talk = { name: 'talk' };
    const trim = () => api.jobs.start({ params: talk, body: { kind: 'trim', cuts: [{ start: 3.2, end: 3.45 }] } });

    const early = await trim();
    expect(early.status).toBe(422);
    expect(!early.ok && early.error.message).toContain('Make the video first');
    expect((await api.jobs.start({ params, body: { kind: 'patch', section: 'hook' } })).status).toBe(422); // a faceless project

    await api.projects.approve({ params: talk, body: { revision: 1 } });
    await h.db.updateTable('projects').set({ made_at: new Date() }).where('name', '=', 'talk').execute();
    // Straight after the first video, before any edit, it already counts as made.
    const fresh = await api.projects.get({ params: talk });
    expect(fresh).toMatchObject({ ok: true, data: { approval: { state: 'approved' } } });
    expect(fresh.ok && fresh.data.madeAt).toBeTruthy();
    expect((await api.jobs.start({ params: talk, body: { kind: 'undo' } })).ok).toBe(true);
    await h.db.updateTable('jobs').set({ status: 'failed' }).where('status', '=', 'queued').execute();
    await api.projects.saveStoryboard({ params: talk, body: { storyboard: { ...story, title: 'Edited' } } });

    expect((await api.jobs.start({ params: talk, body: { kind: 'trim' } })).status).toBe(422);
    expect((await api.jobs.start({ params: talk, body: { kind: 'trim', cuts: [{ start: 4, end: 3 }] } })).status).toBe(422);
    expect((await api.jobs.start({ params: talk, body: { kind: 'patch', section: '--no-cache' } })).status).toBe(400);
    const patched = await api.jobs.start({ params: talk, body: { kind: 'patch', section: 'hook', label: 'bigger title', marks: ['m1'] } });
    expect(patched).toMatchObject({ ok: true, data: { kind: 'patch', status: 'queued' } });
    const stored = await h.db.selectFrom('jobs').select('input').where('id', '=', patched.ok ? patched.data.id : '').executeTakeFirstOrThrow();
    expect(stored.input).toEqual({ section: 'hook', label: 'bigger title', marks: ['m1'] });
  });
});
