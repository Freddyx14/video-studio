import type { Db } from '@contentskills/db';
import { startTestDatabase } from '@contentskills/db/testing';
import { signToken } from '@contentskills/shared';
import { createMemoryStorage, storageKey } from '@contentskills/storage';
import type { FastifyInstance } from 'fastify';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildPreviewServer } from '../src/server';

const SECRET = 'preview-secret-for-tests-only-0123456789';
const USER = '7b0b6a7e-5d1c-4a0e-9a53-0d6c3a1f2b10';
const OTHER = '1c9d2f4a-8e3b-4c6d-a1f0-5b7e9d2c4a68';
let db: Db;
let app: FastifyInstance;
let pipelineDir: string;
let projectId: string;
let cookie: string;

const get = (url: string, headers: Record<string, string> = {}) => app.inject({ method: 'GET', url, headers });
const signedIn = () => ({ cookie });

/** The stage's own inline script: a piece writes a prop it is given into the page. */
const STAGE_SCRIPT = "document.getElementById('stage').innerHTML = new URLSearchParams(location.search).get('props');";

beforeAll(async () => {
  ({ db } = await startTestDatabase());
  const storage = createMemoryStorage();
  pipelineDir = mkdtempSync(join(tmpdir(), 'preview-'));
  const write = (path: string, text: string) => {
    mkdirSync(join(pipelineDir, path, '..'), { recursive: true });
    writeFileSync(join(pipelineDir, path), text);
  };
  write('pipeline/draft/index.html', '<!doctype html><head><title>Rough draft</title></head>');
  write('pipeline/timeline.js', 'export const x = 1;');
  write('library/_shared/stage.html', `<!doctype html><div id=stage></div><script type="module">${STAGE_SCRIPT}</script>`);
  write('pipeline/make.mjs', 'secret build script');
  write('library/themes/fashion/theme.json', JSON.stringify({ id: 'fashion', colors: { ink: '#111111', paper: '#eeeeee' }, look: { accent: '#ff0000' } }));
  write('library/themes/fashion/overlays/pieces/card.js', 'export const from = "fashion";');
  write('library/themes/fashion/fonts/catalog.json', JSON.stringify({ id: 'fonts', items: [{ id: 'inter', family: 'Inter', file: 'files/Inter.ttf' }] }));
  write('library/themes/glass/theme.json', JSON.stringify({ id: 'glass', extends: 'fashion' }));
  write('.env', 'SECRET=1');
  write('settings/user.json', '{}');

  await db.insertInto('users').values([{ id: USER, email: 'a@example.com', settings: JSON.stringify({ me: { handle: 'ada' } }), style: JSON.stringify({ fonts: { display: 'Sora' } }) }, { id: OTHER, email: 'b@example.com' }]).execute();
  const project = await db
    .insertInto('projects')
    .values({ owner_id: USER, name: 'video', storyboard: JSON.stringify({ title: 'Hi', shots: [{ id: 'one', candidates: [{ status: 'draft' }, { status: 'draft' }] }] }) })
    .returning('id')
    .executeTakeFirstOrThrow();
  projectId = project.id;
  const key = storageKey(USER, projectId, 'voice/voice.json');
  storage.put(key, '{}');
  await db.insertInto('files').values({ owner_id: USER, project_id: projectId, path: 'voice/voice.json', role: 'output', storage_key: key, status: 'ready' }).execute();
  const theme = await db.insertInto('themes').values({ owner_id: USER, slug: 'my-brand', title: 'Mine', extends: 'fashion', manifest: JSON.stringify({ colors: { ink: '#00ff00' } }) }).returning('id').executeTakeFirstOrThrow();
  await db.insertInto('theme_files').values({ theme_id: theme.id, owner_id: USER, kind: 'font', category: 'fonts', item_id: 'sora', name: 'Sora', meta: JSON.stringify({ family: 'Sora' }), file_name: 'Sora.ttf', storage_key: 'k1', status: 'ready' }).execute();

  app = buildPreviewServer({ db, storage, pipelineDir, secret: SECRET, webOrigins: ['http://localhost:3000'], logLevel: 'silent' });
  await app.ready();
});

afterAll(async () => {
  await app.close();
  await db.destroy();
  rmSync(pipelineDir, { recursive: true, force: true });
});

describe('the preview on a person’s own computer', () => {
  it('answers a request that names this computer and refuses one sent through another name', async () => {
    const local = buildPreviewServer({ db, storage: createMemoryStorage(), pipelineDir, secret: SECRET, webOrigins: ['http://localhost:3000'], localOnly: true, logLevel: 'silent' });
    await local.ready();
    const ask = (host: string) => local.inject({ method: 'GET', url: '/pipeline/draft/index.html', headers: { host } });
    expect((await ask('localhost:4200')).statusCode).toBe(200);
    expect((await ask('127.0.0.1:4200')).statusCode).toBe(200);
    for (const host of ['evil.example', 'evil.example:4200', 'localhost.evil.example:4200']) {
      const refused = await ask(host);
      expect(refused.statusCode, host).toBe(403);
      expect(refused.body).not.toContain('Rough draft');
    }
    await local.close();

    // A hosted preview answers at whatever name it is given.
    expect((await get('/pipeline/draft/index.html', { host: 'preview.example.com' })).statusCode).toBe(200);
  });
});

describe('the preview origin', () => {
  it('serves the player and the library to anyone, and nothing else from the checkout', async () => {
    expect((await get('/pipeline/draft/?project=video')).body).toContain('Rough draft');
    expect((await get('/pipeline/draft/index.html')).headers['content-type']).toContain('text/html');
    expect((await get('/pipeline/timeline.js')).headers['content-type']).toContain('text/javascript');
    expect((await get('/embed/caption.html?theme=fashion&style=box')).body).toContain('mountCaptions');
    expect((await get('/embed/storyboard-player.html?project=video')).body).toContain('buildTimeline');
    // A music bed is the signed-in user's own: nobody else is given one.
    expect((await get('/library/_shared/music/night-drive.mp3')).statusCode).toBe(404);
    expect((await get('/library/themes/fashion/theme.json')).statusCode).toBe(200);
    for (const url of ['/.env', '/settings/user.json', '/library/../.env', '/library/%2e%2e/.env', '/library/..%2f.env', '/pipeline/%2e%2e/%2e%2e/etc/passwd', '/projects/video/storyboard.json']) {
      expect((await get(url)).statusCode, url).not.toBe(200);
    }
  });

  it('may only be framed by the web app', async () => {
    expect((await get('/pipeline/timeline.js')).headers['content-security-policy']).toContain("frame-ancestors 'self' http://localhost:3000");
  });

  it('runs a page’s own inline script and nothing a link adds to it', async () => {
    const hash = createHash('sha256').update(STAGE_SCRIPT, 'utf8').digest('base64');
    const stage = await get('/library/_shared/stage.html?theme=minimal&props=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E');
    const policy = String(stage.headers['content-security-policy']);
    const scriptSrc = policy.split(';').map((part) => part.trim()).find((part) => part.startsWith('script-src')) ?? '';
    // The page's own script is allowed by its hash; an event handler or a script the props add is not.
    expect(scriptSrc).toContain(`'sha256-${hash}'`);
    expect(scriptSrc).not.toContain("'unsafe-inline'");
    expect(scriptSrc).not.toMatch(/(^|\s)(https?:|\*)(\s|$)/);
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("base-uri 'self'");
    expect(stage.headers['x-content-type-options']).toBe('nosniff');
    // The service's own embed pages, and every other answer, get the same rule for script.
    for (const url of ['/embed/caption.html?theme=fashion&style=box', '/embed/storyboard-player.html?project=video', '/pipeline/draft/index.html', '/pipeline/timeline.js']) {
      const other = String((await get(url)).headers['content-security-policy']);
      expect(other, url).toMatch(/script-src 'self' blob: 'unsafe-eval' 'wasm-unsafe-eval'/);
      expect(other, url).not.toContain("'unsafe-inline' 'self'");
    }
    // The embed pages' own inline scripts are allowed by hash, so they still run.
    const caption = await get('/embed/caption.html?theme=fashion&style=box');
    const inline = /<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/i.exec(caption.body)?.[1] ?? '';
    expect(String(caption.headers['content-security-policy'])).toContain(`'sha256-${createHash('sha256').update(inline, 'utf8').digest('base64')}'`);
  });

  it('gives a built-in theme its parent’s piece at its own address', async () => {
    expect((await get('/library/themes/glass/overlays/pieces/card.js')).body).toBe('export const from = "fashion";');
    expect((await get('/library/themes/glass/overlays/pieces/missing.js')).statusCode).toBe(404);
  });

  it('turns a signed link into a cookie for that one project, and refuses a forged or expired one', async () => {
    const token = signToken({ userId: USER, projectId, project: 'video' }, SECRET, 3600);
    const started = await get(`/start?token=${token}`);
    expect(started.statusCode).toBe(302);
    expect(started.headers.location).toBe('/pipeline/draft/?project=video');
    expect((await get(`/start?token=${token}&view=storyboard`)).headers.location).toBe('/embed/storyboard-player.html?project=video');
    const setCookie = String(started.headers['set-cookie']);
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');
    cookie = setCookie.split(';')[0]!;

    expect((await get(`/start?token=${token.slice(0, -2)}xx`)).statusCode).toBe(403);
    expect((await get(`/start?token=${signToken({ userId: USER, projectId, project: 'video' }, 'another-secret', 3600)}`)).statusCode).toBe(403);
    expect((await get(`/start?token=${signToken({ userId: USER, projectId, project: 'video' }, SECRET, -10)}`)).statusCode).toBe(403);
  });

  it('serves the project’s storyboard, files and the owner’s settings only with that cookie', async () => {
    expect((await get('/projects/video/storyboard.json', signedIn())).json()).toMatchObject({ title: 'Hi' });
    const file = await get('/projects/video/voice/voice.json', signedIn());
    expect(file.statusCode).toBe(302);
    expect(String(file.headers.location)).toContain('voice/voice.json');
    expect((await get('/projects/video/nope.json', signedIn())).statusCode).toBe(404);
    expect((await get('/api/settings', signedIn())).json()).toMatchObject({ me: { handle: 'ada', role: 'Creator' } });
    expect((await get('/style/profile.json', signedIn())).json()).toEqual({ fonts: { display: 'Sora' } });
    expect((await get('/style/profile.json')).statusCode).toBe(404);

    expect((await get('/projects/video/storyboard.json')).statusCode).toBe(403);
    expect((await get('/projects/other/storyboard.json', signedIn())).statusCode).toBe(403);
    // A cookie for someone else's account does not open this user's project, whatever name it claims.
    const forged = `cs_preview=${signToken({ userId: OTHER, projectId, project: 'video' }, SECRET, 3600)}`;
    expect((await get('/projects/video/storyboard.json', { cookie: forged })).statusCode).toBe(404);
  });

  it('answers a project’s files from its own address when they are on this disk, so a piece can draw them', async () => {
    const stored = join(pipelineDir, 'stored-voice.json');
    writeFileSync(stored, '0123456789');
    const local = buildPreviewServer({ db, storage: createMemoryStorage(), pipelineDir, secret: SECRET, webOrigins: ['http://localhost:3000'], localFile: () => stored, logLevel: 'silent' });
    await local.ready();
    try {
      const whole = await local.inject({ method: 'GET', url: '/projects/video/voice/voice.json', headers: signedIn() });
      expect(whole.statusCode).toBe(200);
      expect(whole.headers.location).toBeUndefined();
      expect(whole.body).toBe('0123456789');
      expect(whole.headers['cache-control']).toBe('no-store');
      // A video is read in parts.
      const part = await local.inject({ method: 'GET', url: '/projects/video/voice/voice.json', headers: { ...signedIn(), range: 'bytes=2-5' } });
      expect(part.statusCode).toBe(206);
      expect(part.body).toBe('2345');
      expect(part.headers['content-range']).toBe('bytes 2-5/10');
      expect((await local.inject({ method: 'GET', url: '/projects/video/voice/voice.json', headers: { ...signedIn(), range: 'bytes=50-' } })).statusCode).toBe(416);
      // Still only for the browser that holds the project's cookie, and only files the project has.
      expect((await local.inject({ method: 'GET', url: '/projects/video/voice/voice.json' })).statusCode).toBe(403);
      expect((await local.inject({ method: 'GET', url: '/projects/video/nope.json', headers: signedIn() })).statusCode).toBe(404);
    } finally {
      await local.close();
    }
  });

  it('answers a music bed from its own address when it is on this disk, so the page can measure and mix it', async () => {
    await db.insertInto('music_beds').values({ owner_id: USER, slug: 'techno', name: 'Techno', file_name: 'techno.mp3', storage_key: 'bed-key', status: 'ready' }).execute();
    const stored = join(pipelineDir, 'stored-bed.mp3');
    writeFileSync(stored, '0123456789');
    const local = buildPreviewServer({ db, storage: createMemoryStorage(), pipelineDir, secret: SECRET, webOrigins: ['http://localhost:3000'], localFile: () => stored, logLevel: 'silent' });
    await local.ready();
    const bed = (headers: Record<string, string> = {}) => local.inject({ method: 'GET', url: '/library/_shared/music/techno.mp3', headers });
    try {
      // Not sent on to storage: the page's own policy does not let it read another address over http, so the bed stayed silent.
      const whole = await bed(signedIn());
      expect(whole.statusCode).toBe(200);
      expect(whole.headers.location).toBeUndefined();
      expect(whole.headers['content-type']).toBe('audio/mpeg');
      expect(whole.body).toBe('0123456789');
      expect((await bed({ ...signedIn(), range: 'bytes=2-5' })).body).toBe('2345');
      // Still only its owner's: nobody signed in, or someone else, is told there is no such bed.
      expect((await bed()).statusCode).toBe(404);
      expect((await bed({ cookie: `cs_preview=${signToken({ userId: OTHER, projectId, project: 'video' }, SECRET, 3600)}` })).statusCode).toBe(404);
    } finally {
      await local.close();
    }
    // Hosted, the bed is read from object storage by a signed link.
    expect((await get('/library/_shared/music/techno.mp3', signedIn())).statusCode).toBe(302);
  });

  it('serves the viewer’s own theme as its parent with their settings and fonts laid over', async () => {
    expect((await get('/library/themes/my-brand/theme.json', signedIn())).json()).toEqual({ id: 'my-brand', title: 'Mine', colors: { ink: '#00ff00', paper: '#eeeeee' }, look: { accent: '#ff0000' } });
    expect((await get('/library/themes/my-brand/overlays/pieces/card.js', signedIn())).body).toBe('export const from = "fashion";');
    const fonts = (await get('/library/themes/my-brand/fonts/catalog.json', signedIn())).json() as { items: { id: string }[] };
    expect(fonts.items.map((item) => item.id)).toEqual(['inter', 'sora']);
    // Nobody else can read it.
    expect((await get('/library/themes/my-brand/theme.json')).statusCode).toBe(404);
  });

  it('lets the Library page show a user their own theme, with no project open, and nobody else', async () => {
    const page = '/library/_shared/stage.html?theme=my-brand&piece=overlays%2Fcard';
    const started = await get(`/library-start?token=${signToken({ userId: USER, library: true }, SECRET, 3600)}&to=${encodeURIComponent(page)}`);
    expect(started.statusCode).toBe(302);
    expect(started.headers.location).toBe(page);
    const library = String(started.headers['set-cookie']).split(';')[0]!;
    expect(library.startsWith('cs_library=')).toBe(true);
    expect((await get('/library/themes/my-brand/theme.json', { cookie: library })).json()).toMatchObject({ id: 'my-brand', title: 'Mine' });
    // It opens themes, not projects.
    expect((await get('/projects/video/storyboard.json', { cookie: library })).statusCode).toBe(403);

    // Another user's link does not show this user's theme; a project's token is not a library link; it goes nowhere but a library page.
    const other = String((await get(`/library-start?token=${signToken({ userId: OTHER, library: true }, SECRET, 3600)}&to=${encodeURIComponent(page)}`)).headers['set-cookie']).split(';')[0]!;
    expect((await get('/library/themes/my-brand/theme.json', { cookie: other })).statusCode).toBe(404);
    expect((await get(`/library-start?token=${signToken({ userId: USER, projectId, project: 'video' }, SECRET, 3600)}&to=${encodeURIComponent(page)}`)).statusCode).toBe(403);
    expect((await get(`/library-start?token=${signToken({ userId: USER, library: true }, SECRET, 3600)}&to=${encodeURIComponent('https://example.com/')}`)).statusCode).toBe(400);
    expect((await get(`/library-start?token=${signToken({ userId: USER, library: true }, SECRET, 3600)}&to=${encodeURIComponent('//example.com/library/_shared/stage.html?x=1')}`)).statusCode).toBe(400);
  });

  it('marks a candidate as the player’s buttons do, saving a new revision', async () => {
    const mark = (index: number, body: object, headers: Record<string, string> = signedIn()) =>
      app.inject({ method: 'POST', url: `/api/projects/video/shots/one/candidates/${index}`, headers, payload: JSON.stringify(body) });
    expect((await mark(1, { pick: true })).json()).toEqual({ status: 'usable', pick: 1 });
    expect((await mark(1, { status: 'rejected' })).json()).toEqual({ status: 'rejected', pick: null });
    expect((await mark(0, { status: 'nonsense' })).statusCode).toBe(400);
    expect((await mark(5, { pick: true })).statusCode).toBe(404);
    expect((await mark(0, { pick: true }, {})).statusCode).toBe(403);

    const project = await db.selectFrom('projects').select(['revision', 'storyboard']).where('id', '=', projectId).executeTakeFirstOrThrow();
    expect(project.revision).toBe(3);
    expect((project.storyboard.shots as { candidates: { status: string }[] }[])[0]!.candidates[1]!.status).toBe('rejected');
    const history = await db.selectFrom('project_revisions').select('source').where('project_id', '=', projectId).execute();
    expect(history.map((row) => row.source)).toEqual(['web', 'web']);
  });
});
