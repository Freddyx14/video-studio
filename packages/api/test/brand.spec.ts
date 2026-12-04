import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sign, startHarness, USER_A, USER_B, type Harness } from './harness';

const keyOf = (url: string) => url.replace('memory://upload/', '');
const post = 'weeks/2026-11-30/01-mon-ig-carousel/post.md';

describe('a user’s brand workspace', () => {
  let h: Harness;
  beforeAll(async () => {
    h = await startHarness();
    h.as(await sign(USER_A));
  });
  afterAll(() => h.close());

  it('writes, reads and replaces a text file, kept under the user’s own folder', async () => {
    expect(await h.api.brand.writeText({ body: { path: post, text: '# Monday\n' } })).toMatchObject({ ok: true, data: { path: post, status: 'ready', bytes: 9 } });
    expect(await h.storage.readText(`users/${USER_A}/brand/${post}`)).toBe('# Monday\n');
    await h.api.brand.writeText({ body: { path: post, text: '# Monday, again\n' } });
    expect(await h.api.brand.readText({ query: { path: post } })).toMatchObject({ ok: true, data: { text: '# Monday, again\n' } });
    const listed = await h.api.brand.listFiles({ query: {} });
    expect(listed.ok && listed.data.files.map((file) => file.path)).toEqual([post]);
  });

  it('takes a slide once its bytes have arrived', async () => {
    const slide = 'weeks/2026-11-30/01-mon-ig-carousel/slide-01.png';
    const created = await h.api.brand.createUpload({ body: { path: slide } });
    if (!created.ok) throw new Error(created.error.message);
    expect(keyOf(created.data.upload.url)).toBe(`users/${USER_A}/brand/${slide}`);
    expect((await h.api.brand.completeUpload({ params: { id: created.data.file.id } })).status).toBe(409);
    h.storage.put(keyOf(created.data.upload.url), 'png bytes');
    expect(await h.api.brand.completeUpload({ params: { id: created.data.file.id } })).toMatchObject({ ok: true, data: { status: 'ready', bytes: 9 } });
  });

  it('refuses paths outside the workspace folders, hidden files, and the wrong kind of file', async () => {
    for (const path of ['../secrets.md', '/etc/passwd.md', 'weeks/../../x.md', 'weeks/.env.md', 'settings/user.json', 'weeks/2026-11-30/run.js', '-weeks/x.md', 'brand-brief.md']) {
      expect((await h.api.brand.writeText({ body: { path, text: 'x' } })).status, path).toBe(400);
    }
    expect((await h.api.brand.createUpload({ body: { path: 'weeks/2026-11-30/post.md' } })).status).toBe(400);
    expect((await h.api.brand.writeText({ body: { path: 'weeks/2026-11-30/slide-01.png', text: 'x' } })).status).toBe(400);
  });

  it('is invisible to a second user', async () => {
    h.as(await sign(USER_B));
    expect(await h.api.brand.listFiles({ query: {} })).toMatchObject({ ok: true, data: { files: [] } });
    expect((await h.api.brand.readText({ query: { path: post } })).status).toBe(404);
    expect(await h.api.brand.removeFiles({ query: { prefix: 'weeks' } })).toMatchObject({ ok: true, data: { deleted: 0 } });
    h.as(await sign(USER_A));
    expect((await h.api.brand.readText({ query: { path: post } })).ok).toBe(true);
  });

  it('removes a folder by whole path segments, and the bytes with it', async () => {
    await h.api.brand.writeText({ body: { path: 'weeks/2026-11-30-b/calendar.md', text: 'other week' } });
    expect(await h.api.brand.removeFiles({ query: { prefix: 'weeks/2026-11-30' } })).toMatchObject({ ok: true, data: { deleted: 2 } });
    expect(await h.storage.readText(`users/${USER_A}/brand/${post}`)).toBeNull();
    const left = await h.api.brand.listFiles({ query: {} });
    expect(left.ok && left.data.files.map((file) => file.path)).toEqual(['weeks/2026-11-30-b/calendar.md']);
  });

  it('copies a project’s video into a post’s folder, from the user’s own project only', async () => {
    await h.api.projects.create({ body: { name: 'reel', storyboard: {} } });
    const upload = await h.api.files.createUpload({ params: { name: 'reel' }, body: { path: 'assets/clip.mp4', contentType: 'video/mp4' } });
    if (!upload.ok) throw new Error(upload.error.message);
    h.storage.put(upload.data.upload.url.replace('memory://upload/', ''), 'video bytes');
    await h.api.files.completeUpload({ params: { name: 'reel', id: upload.data.file.id } });
    const to = 'weeks/2026-12-07/06-sat-tiktok-video/video.mp4';
    expect(await h.api.brand.copyFromProject({ body: { project: 'reel', file: 'assets/clip.mp4', to } })).toMatchObject({ ok: true, data: { path: to, status: 'ready', bytes: 11 } });
    expect(h.storage.read(`users/${USER_A}/brand/${to}`)?.toString()).toBe('video bytes');
    expect((await h.api.brand.copyFromProject({ body: { project: 'reel', file: 'assets/none.mp4', to } })).status).toBe(404);
    expect((await h.api.brand.copyFromProject({ body: { project: 'reel', file: '../../x.mp4', to } })).status).toBe(400);
    h.as(await sign(USER_B));
    expect((await h.api.brand.copyFromProject({ body: { project: 'reel', file: 'assets/clip.mp4', to } })).status).toBe(404);
    h.as(await sign(USER_A));
  });

  it('queues a carousel only from files that are there, one at a time, and keeps it from a second user', async () => {
    const body = { style: 'style/carousels/warm/style.json', slides: 'weeks/2026-12-07/01-mon-ig-carousel/_src/slides.json', out: 'weeks/2026-12-07/01-mon-ig-carousel' };
    expect(await h.api.brand.renderCarousel({ body })).toMatchObject({ status: 422, error: { message: expect.stringContaining(body.style) } });
    await h.api.brand.writeText({ body: { path: body.style, text: '{}' } });
    await h.api.brand.writeText({ body: { path: body.slides, text: '{"slides":[{"title":"Hi"}]}' } });
    for (const bad of [{ ...body, out: '../x' }, { ...body, out: 'weeks/x/../../y' }, { ...body, style: 'style/x.md/../../y.json' }, { ...body, out: '--out' }]) {
      expect((await h.api.brand.renderCarousel({ body: bad })).status).toBe(400);
    }
    const started = await h.api.brand.renderCarousel({ body });
    if (!started.ok) throw new Error(started.error.message);
    expect(started.data).toMatchObject({ status: 'queued', out: body.out, slides: [] });
    expect(h.queue.messages.at(-1)).toMatchObject({ message: { jobId: started.data.id } });
    expect(await h.api.brand.renderCarousel({ body })).toMatchObject({ status: 409, error: { code: 'job_in_progress' } });

    h.as(await sign(USER_B));
    expect((await h.api.brand.carouselJob({ params: { id: started.data.id } })).status).toBe(404);
    h.as(await sign(USER_A));
    expect((await h.api.brand.carouselJob({ params: { id: started.data.id } })).ok).toBe(true);
  });

});

describe('the Brand Studio', () => {
  let h: Harness;
  const W = 'weeks/2026-11-30';
  const write = (path: string, text: string) => h.api.brand.writeText({ body: { path, text } });
  beforeAll(async () => {
    h = await startHarness();
    h.as(await sign(USER_B));
    await write(`${W}/01-mon-x-thread/post.md`, '# Theirs\n');
    h.as(await sign(USER_A));
    await h.api.settings.updateBrandBrief({ body: { brief: '# Brand\n**Display Name:** Ada Makes\n**Locked Handle:** `@adamakes`\n**Keyword:** PLAN\n' } });
    await write(`${W}/calendar.md`, '# Week\n');
    await write(`${W}/01-mon-ig-carousel/post.md`, '# Stop guessing\n**Day:** Mon\n**Platform:** Instagram\n**Format:** Carousel\n**DM Keyword:** `PLAN`\n**Status:** Ready\n\n## Hook\nStop guessing what to post.\n\n## Caption\nA caption.\n');
    await write(`${W}/03-wed-x-thread/post.md`, '# Lessons\n**Platform:** X\n\n## Thread\n**1/2:** First.\n**2/2:** Second.\n');
    const slide = await h.api.brand.createUpload({ body: { path: `${W}/01-mon-ig-carousel/slide-01.png` } });
    if (!slide.ok) throw new Error(slide.error.message);
    h.storage.put(slide.data.upload.url.replace('memory://upload/', ''), 'png');
    await h.api.brand.completeUpload({ params: { id: slide.data.file.id } });
    await write('style/carousels/warm-paper/style.json', JSON.stringify({ name: 'Warm Paper', colors: { accent: '#D95D39', paper: 'url(javascript:alert(1))' }, fonts: { display: 'Georgia"; x' } }));
    await write('style/carousels/warm-paper/instructions.md', 'Use warm paper.');
    await write('style/videos/punchy/style.json', JSON.stringify({ name: 'Punchy', baseTheme: 'modern', colors: { accent: '#FF0066' }, captions: { words: 2 } }));
  });
  afterAll(() => h.close());

  it('reads the week, its posts and slides as the open-source Studio reads its folder', async () => {
    const studio = await h.api.brand.studioData();
    if (!studio.ok) throw new Error(studio.error.message);
    expect(studio.data.brand).toMatchObject({ displayName: 'Ada Makes', handle: '@adamakes' });
    expect(studio.data.weeks).toHaveLength(1);
    expect(studio.data.weeks[0]).toMatchObject({ id: '2026-11-30', startDate: '2026-11-30', label: 'Nov 30 – Dec 6, 2026' });
    const [monday, wednesday] = studio.data.weeks[0]!.posts;
    expect(monday).toMatchObject({ folder: '01-mon-ig-carousel', title: 'Stop guessing', platform: 'Instagram', format: 'Carousel', keyword: 'PLAN', status: 'Ready', hook: 'Stop guessing what to post.', dateIso: '2026-11-30', dateLabel: 'Mon, Nov 30' });
    expect(monday!.slides).toHaveLength(1);
    expect(monday!.slides[0]).toContain('slide-01.png');
    // A post with no day written takes it from its folder; an X thread is split into its tweets.
    expect(wednesday).toMatchObject({ dateIso: '2026-12-02', tweets: ['First.', 'Second.'] });
  });

  it('lists saved styles with plain colours and fonts only, the starter styles and the library’s themes', async () => {
    const studio = await h.api.brand.studioData();
    if (!studio.ok) throw new Error(studio.error.message);
    const style = studio.data.carouselStyles.custom[0]!;
    expect(style).toMatchObject({ id: 'warm-paper', label: 'Warm Paper', instructions: 'Use warm paper.', isDefault: false });
    // A colour or font from a workspace file ends up in a style attribute: anything else is dropped.
    expect(style.colors).toEqual({ paper: '#FAF7F2', ink: '#18181B', accent: '#D95D39' });
    expect(style.fonts.display).toBe('Georgia');
    expect(studio.data.carouselStyles.builtin.map((entry) => entry.id)).toEqual(['editorial-paper', 'dark-neon', 'bold-creator']);
    expect(studio.data.videoStyles.themes.length).toBeGreaterThanOrEqual(17);
    expect(studio.data.videoStyles.themes.find((theme) => theme.id === 'editorial')).toMatchObject({ isDefault: true, thumbUrl: 'https://assets.test/library/_thumbs/editorial.jpg' });
    expect(studio.data.videoStyles.custom[0]).toMatchObject({ id: 'punchy', label: 'Punchy', baseTheme: 'modern' });
  });

  it('shows a second user their own workspace only', async () => {
    h.as(await sign(USER_B));
    const studio = await h.api.brand.studioData();
    expect(studio.ok && studio.data.weeks[0]!.posts.map((post) => post.title)).toEqual(['Theirs']);
    expect(studio.ok && studio.data.carouselStyles.custom).toEqual([]);
    expect((await h.api.brand.setDefault({ body: { kind: 'carousel', id: 'warm-paper' } })).status).toBe(422);
    h.as(await sign(USER_A));
  });

  it('sets a default only to a style that exists, and carries a video style to the video editor', async () => {
    expect((await h.api.brand.setDefault({ body: { kind: 'carousel', id: 'no-such-style' } })).status).toBe(422);
    expect((await h.api.brand.setDefault({ body: { kind: 'carousel', id: '../x' } })).status).toBe(400);
    expect(await h.api.brand.setDefault({ body: { kind: 'carousel', id: 'warm-paper' } })).toMatchObject({ ok: true, data: { carousel: 'warm-paper', video: 'editorial' } });
    const after = await h.api.brand.studioData();
    expect(after.ok && after.data.active).toMatchObject({ carousel: 'warm-paper', carouselLabel: 'Warm Paper' });

    expect(await h.api.brand.setDefault({ body: { kind: 'video', id: 'punchy' } })).toMatchObject({ ok: true, data: { video: 'punchy' } });
    const style = await h.api.settings.getStyle();
    expect(style.ok && style.data.style).toMatchObject({ theme: 'modern', name: 'Ada Makes — Punchy', colors: { accent: '#FF0066' }, captions: { words: 2 } });
    const settings = await h.api.settings.get();
    expect(settings.ok && settings.data.own.me).toMatchObject({ name: 'Ada Makes', handle: 'adamakes', keyword: 'PLAN' });
  });
});
