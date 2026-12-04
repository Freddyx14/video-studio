import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import faceless from '../../engine/test/fixtures/faceless-ai-voice.storyboard.json' with { type: 'json' };
import { sign, startHarness, USER_A, USER_B, type Harness } from './harness';

const keyOf = (url: string) => url.replace('memory://upload/', '');
const bed = { slug: 'night-drive', name: 'Night drive', fileName: 'My Track.final.mp3'.replace(/ /g, '_'), beatAt: 13, seconds: 120, mood: 'dark, driving' };

describe('a user’s own music beds', () => {
  let h: Harness;
  beforeAll(async () => {
    h = await startHarness();
    h.as(await sign(USER_A));
  });
  afterAll(() => h.close());

  it('refuses a storyboard that names a bed the user does not have, and says what to do', async () => {
    await h.api.projects.create({ body: { name: 'with-music', storyboard: { ...faceless, music: { name: 'night-drive' } } } });
    const checked = await h.api.projects.get({ params: { name: 'with-music' } });
    expect(checked.ok && checked.data.check.problems.join(' ')).toContain('music "night-drive" is not a music bed (the user has not added any music beds)');
  });

  it('adds a bed once its file has arrived, stored under its id, and the storyboard then passes', async () => {
    const added = await h.api.music.add({ body: bed });
    if (!added.ok) throw new Error(added.error.message);
    expect(keyOf(added.data.upload.url)).toBe(`users/${USER_A}/music/night-drive.mp3`);
    expect(added.data.bed).toMatchObject({ slug: 'night-drive', status: 'pending', url: null, beatAt: 13 });
    expect((await h.api.music.complete({ params: { id: added.data.bed.id } })).status).toBe(409);

    // Not usable until the bytes are there.
    const before = await h.api.projects.get({ params: { name: 'with-music' } });
    expect(before.ok && before.data.check.problems.some((problem) => problem.includes('music'))).toBe(true);

    h.storage.put(keyOf(added.data.upload.url), 'mp3 bytes');
    expect(await h.api.music.complete({ params: { id: added.data.bed.id } })).toMatchObject({ ok: true, data: { status: 'ready', url: expect.any(String) } });
    const after = await h.api.projects.get({ params: { name: 'with-music' } });
    expect(after.ok && after.data.check.problems.some((problem) => problem.includes('music'))).toBe(false);

    expect(await h.api.music.add({ body: bed })).toMatchObject({ status: 409, error: { code: 'music_taken' } });
  });

  it('refuses a file that is not audio, an id that is a path, and a name of spaces', async () => {
    expect((await h.api.music.add({ body: { ...bed, slug: 'a', fileName: 'track.js' } })).status).toBe(400);
    expect((await h.api.music.add({ body: { ...bed, slug: '../a' } })).status).toBe(400);
    expect((await h.api.music.add({ body: { ...bed, slug: 'b', name: '   ' } })).status).toBe(422);
  });

  it('is invisible to a second user, who can neither confirm nor remove it', async () => {
    const mine = await h.api.music.list();
    const id = mine.ok ? mine.data.beds[0]!.id : '';
    h.as(await sign(USER_B));
    expect(await h.api.music.list()).toMatchObject({ ok: true, data: { beds: [] } });
    expect((await h.api.music.complete({ params: { id } })).status).toBe(404);
    expect((await h.api.music.remove({ params: { id } })).status).toBe(404);
    h.as(await sign(USER_A));
  });

  it('removes a bed and its file', async () => {
    const mine = await h.api.music.list();
    const id = mine.ok ? mine.data.beds[0]!.id : '';
    expect((await h.api.music.remove({ params: { id } })).ok).toBe(true);
    expect(await h.storage.size(`users/${USER_A}/music/night-drive.mp3`)).toBeNull();
    const checked = await h.api.projects.get({ params: { name: 'with-music' } });
    expect(checked.ok && checked.data.check.problems.some((problem) => problem.includes('music'))).toBe(true);
  });
});
