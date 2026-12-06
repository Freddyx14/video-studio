// ContentSkills on one computer, in one process: no Docker, no accounts, nothing to sign in to.
//
//   npm start            (after npm run setup)
//
// The same API, agent server, preview service and render worker as the hosted service, with what a hosted
// deployment gets from outside swapped for something that lives in the .data/ folder:
//   the database    Postgres inside this process (PGlite), with the project's own migrations
//   file storage    a folder, behind signed links served by the API
//   the queue       in memory, in two lines: long jobs (making a video) one at a time, and short ones (the storyboard's
//                   pictures) one at a time beside them, each line in a run folder of its own
//   sign-in         none. This computer's one user is whoever opens the web app; their agent connects without a key.
// Everything listens on this computer only (127.0.0.1).
import { makeDeps } from '@contentskills/api/deps';
import { buildServer } from '@contentskills/api/server';
import { openLocalDatabase } from '@contentskills/db/local';
import { buildMcpHttpServer } from '@contentskills/mcp-server/server';
import { tools } from '@contentskills/mcp-server/tools';
import { buildPreviewServer } from '@contentskills/preview/server';
import { createLocalLanes, RENDER_QUEUE } from '@contentskills/queue';
import type { TokenVerifier } from '@contentskills/shared';
import { createFileStorage } from '@contentskills/storage';
import { isQuickKind } from '@contentskills/worker-render/commands';
import { startEgressProxy } from '@contentskills/worker-render/egress-proxy';
import { runPipelineCommand } from '@contentskills/worker-render/run-command';
import { runJob } from '@contentskills/worker-render/run-job';
import { builtinThemesOf, writeThemeFolder } from '@contentskills/worker-render/workspace';
import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { mkdir, rename } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { pathToFileURL } from 'node:url';
import pino from 'pino';

const root = resolve(import.meta.dirname, '../../..');
const dataDir = resolve(process.env.CONTENTSKILLS_DATA ?? join(root, '.data'));
const pipelineDir = resolve(process.env.PIPELINE_DIR ?? join(root, '.pipeline'));
const HOST = '127.0.0.1';
const port = (name: string, fallback: number) => Number(process.env[name] ?? fallback);
const PORTS = { web: port('WEB_PORT', 3000), api: port('API_PORT', 4000), mcp: port('MCP_PORT', 4100), preview: port('PREVIEW_PORT', 4200) };
const url = (name: keyof typeof PORTS) => `http://localhost:${PORTS[name]}`;
const log = pino({ level: process.env.LOG_LEVEL ?? 'warn', transport: { target: 'pino-pretty' } });
const say = (text: string) => console.log(text);

if (!existsSync(join(pipelineDir, '.tools'))) {
  console.error('The video pipeline is not installed yet. Run:  npm run setup');
  process.exit(1);
}
// The pipeline runs from a copy of this repository's library/, pipeline/ and templates/: bring it up to date, so a
// theme or a piece changed here is what the next video is made with. Only changed files are copied.
// Short jobs run beside the long ones, and two jobs cannot share a run folder (each writes its user's theme, music and
// style into it, and sweeps it first): the short line has a second copy, with the installed tools linked, not copied.
// With a run folder of your own (PIPELINE_DIR) there is the one folder, and so one line.
let quickDir: string | null = null;
if (process.env.PIPELINE_DIR === undefined) {
  const { syncPipeline } = (await import(pathToFileURL(join(root, 'scripts/pipeline-sync.mjs')).href)) as { syncPipeline: (options?: { target?: string }) => { copied: number; removed: number } };
  const synced = syncPipeline();
  quickDir = `${pipelineDir}-quick`;
  const quick = syncPipeline({ target: quickDir });
  let linked = false;
  try {
    linked = lstatSync(join(quickDir, '.tools')).isSymbolicLink();
  } catch {
    // Not there yet.
  }
  // A junction on Windows needs no special rights; elsewhere this is an ordinary link.
  if (!linked) symlinkSync(join(pipelineDir, '.tools'), join(quickDir, '.tools'), 'junction');
  const changed = synced.copied + synced.removed + quick.removed;
  if (changed > 0) say(`Updated the pipeline from this folder (${synced.copied} files copied, ${synced.removed + quick.removed} removed).`);
}

// --- What makes this install this install: made once, kept in .data/local.json
interface Identity {
  userId: string;
  /** What the web app sends: the person. */
  userToken: string;
  /** What an agent that sends nothing is given: it can do everything but what only the person may (approve, finish). */
  agentToken: string;
  storageSecret: string;
  previewSecret: string;
  secretsKey: string;
}
mkdirSync(dataDir, { recursive: true });
const identityFile = join(dataDir, 'local.json');
const secret = () => randomBytes(32).toString('base64url');
const identity: Identity = existsSync(identityFile)
  ? (JSON.parse(readFileSync(identityFile, 'utf8')) as Identity)
  : { userId: randomUUID(), userToken: secret(), agentToken: secret(), storageSecret: secret(), previewSecret: secret(), secretsKey: randomBytes(32).toString('base64') };
if (!existsSync(identityFile)) writeFileSync(identityFile, `${JSON.stringify(identity, null, 2)}\n`, { mode: 0o600 });

/** No accounts here: the two tokens of this install stand for its one user, as themselves or through their agent. */
const verifier: TokenVerifier = {
  async verify(token) {
    const who = token === identity.userToken ? null : token === identity.agentToken ? 'local-agent' : undefined;
    if (who === undefined) return { t: 'invalid', reason: 'This is not a token of this install.' };
    return { t: 'ok', identity: { userId: identity.userId, email: 'you@this-computer', expiresAt: Math.floor(Date.now() / 1000) + 3600, clientId: who } };
  },
};

say('Starting ContentSkills on this computer…');
const database = await openLocalDatabase(join(dataDir, 'db'));
const { db } = database;
if (database.applied.length > 0) say(`  database brought up to date (${database.applied.length} change${database.applied.length === 1 ? '' : 's'})`);
const storage = createFileStorage({ dir: join(dataDir, 'storage'), baseUrl: `${url('api')}/local-storage`, secret: identity.storageSecret });

// --- The render worker: jobs run here as the queue hands them over, long ones in one line and short ones in another
const egress = await startEgressProxy();
process.env.CONTENTSKILLS_EGRESS_PROXY = egress.url;
const musicCatalog = join(pipelineDir, 'library/_shared/music/catalog.json');
const jobDeps = {
  db,
  storage,
  pipelineDir,
  cacheDir: join(pipelineDir, '.worker-cache'),
  runCommand: runPipelineCommand,
  secretsKey: identity.secretsKey,
  commandTimeoutMs: Number(process.env.JOB_TIMEOUT_MINUTES ?? 45) * 60_000,
  allowThemePython: true,
  // JOB_TIMINGS=true npm start: each job's log ends with how long every step took.
  timings: process.env.JOB_TIMINGS === 'true',
  builtinThemes: await builtinThemesOf(pipelineDir),
  musicCatalog: existsSync(musicCatalog) ? readFileSync(musicCatalog, 'utf8') : undefined,
  // The next waiting job of a project joins the line it belongs to: a video to make never lands in the short line.
  handOff: (jobId: string) => queue.enqueue(RENDER_QUEUE, { jobId }),
  log,
};
// The short line: its own run folder, the same frame cache (a project has one job at a time, whichever line it is in).
const quickDeps = quickDir ? { ...jobDeps, pipelineDir: quickDir, builtinThemes: await builtinThemesOf(quickDir) } : jobDeps;
const queue = createLocalLanes(
  { long: (message) => runJob(jobDeps, message.jobId), quick: (message) => runJob(quickDeps, message.jobId) },
  async (message) => {
    if (!quickDir) return 'long';
    const job = await db.selectFrom('jobs').select('kind').where('id', '=', message.jobId).executeTakeFirst();
    return job && isQuickKind(job.kind) ? 'quick' : 'long';
  },
  (error) => log.error({ err: error }, 'a job could not be run'),
);
// A job that was running when this was last stopped never finished: say so, rather than leave it looking busy.
await db.updateTable('jobs').set({ status: 'failed', finished_at: new Date(), step: null, error: 'ContentSkills was stopped before this finished. Start it again.' }).where('status', 'in', ['queued', 'running']).execute();

// --- The API, with the storage links it hands out served by itself
const api = await buildServer(
  makeDeps({
    db,
    verifier,
    storage,
    queue,
    // The library's preview clips and pictures come straight from the pipeline's folder, through the preview service.
    libraryAssetsUrl: `${url('preview')}/library`,
    allowCustomCode: true,
    // This is the user's own computer: their theme's Python runs as the open-source pipeline always ran it.
    allowThemePython: true,
    secretsKey: identity.secretsKey,
  }),
  { webOrigins: [url('web')], logLevel: log.level, isDev: true, preview: { url: url('preview'), secret: identity.previewSecret }, trustProxy: false, localOnly: true },
);
const TYPES: Record<string, string> = {
  '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.m4v': 'video/mp4', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.glsl': 'text/plain; charset=utf-8',
  '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2', '.html': 'text/plain; charset=utf-8',
};
// Turning a private theme into a base theme: the theme, as the whole folder a job would run it from, written into
// this repository's library/themes/ and listed in its index. Only on this computer, for the person or their agent
// here; `npm run theme:export -- <name>` calls it.
api.post('/local/themes/:slug/export', async (request, reply) => {
  const token = /^Bearer (.+)$/.exec(request.headers.authorization ?? '')?.[1];
  if (token !== identity.userToken && token !== identity.agentToken) return reply.status(401).send({ message: 'This is only for this computer’s own user.' });
  const { slug } = request.params as { slug: string };
  if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(slug)) return reply.status(400).send({ message: 'A theme name uses lowercase letters, digits and hyphens.' });
  const row = await db.selectFrom('themes').select(['id', 'slug', 'title', 'extends', 'manifest']).where('owner_id', '=', identity.userId).where('slug', '=', slug).executeTakeFirst();
  if (!row) return reply.status(404).send({ message: `You have no theme called "${slug}". Your own themes are on the Library page.` });
  const themes = join(root, 'library/themes');
  const target = join(themes, slug);
  if (existsSync(target)) return reply.status(409).send({ message: `library/themes/${slug} already exists. Rename your theme, or remove that folder first.` });
  const parent = join(themes, row.extends);
  if (!existsSync(join(parent, 'theme.json'))) return reply.status(409).send({ message: `Its parent theme "${row.extends}" is not in library/themes.` });
  await writeThemeFolder({ db, storage, allowThemePython: true }, row, parent, target);
  // In a private theme its own pieces are grouped as "Yours"; in a base theme they are simply the theme's.
  for (const entry of readdirSync(target, { withFileTypes: true })) {
    const catalogFile = join(target, entry.name, 'catalog.json');
    if (!entry.isDirectory() || !existsSync(catalogFile)) continue;
    const text = readFileSync(catalogFile, 'utf8');
    const catalog = JSON.parse(text) as { groups?: string[]; items?: { group?: string }[] };
    if (!(catalog.items ?? []).some((item) => item.group === 'Yours')) continue;
    for (const item of catalog.items ?? []) if (item.group === 'Yours') item.group = row.title;
    if (Array.isArray(catalog.groups) && !catalog.groups.includes(row.title)) catalog.groups = [row.title, ...catalog.groups];
    writeFileSync(catalogFile, `${JSON.stringify(catalog, null, 1)}\n`);
  }
  const indexFile = join(themes, 'index.json');
  const index = JSON.parse(readFileSync(indexFile, 'utf8')) as string[];
  if (!index.includes(slug)) writeFileSync(indexFile, `[${[...index, slug].map((name) => JSON.stringify(name)).join(', ')}]\n`);
  return { folder: `library/themes/${slug}`, parent: row.extends };
});

await api.register(async (files) => {
  // An upload is bytes, whatever it calls itself: never parsed, streamed straight to its file.
  files.removeAllContentTypeParsers();
  files.addContentTypeParser('*', (_request, payload, done) => done(null, payload));
  const keyOf = (request: { params: unknown }) => (request.params as { '*': string })['*'];
  const query = (request: { query: unknown }) => request.query as { expires?: string; signature?: string };

  files.put('/local-storage/*', { bodyLimit: 4 * 1024 * 1024 * 1024, config: { rateLimit: false } }, async (request, reply) => {
    const key = keyOf(request);
    const { expires, signature } = query(request);
    if (!storage.allows('PUT', key, expires, signature)) return reply.status(403).send({ message: 'This upload link has expired. Ask for a new one.' });
    const file = storage.fileOf(key);
    await mkdir(dirname(file), { recursive: true });
    // Written beside itself first, so a broken upload never looks like a finished file.
    const partial = `${file}.uploading`;
    await pipeline(request.body as NodeJS.ReadableStream, createWriteStream(partial));
    await rename(partial, file);
    return reply.status(200).send({ stored: true });
  });

  files.get('/local-storage/*', { config: { rateLimit: false } }, async (request, reply) => {
    const key = keyOf(request);
    const { expires, signature } = query(request);
    if (!storage.allows('GET', key, expires, signature)) return reply.status(403).send({ message: 'This link has expired. Reload the page.' });
    const file = storage.fileOf(key);
    if (!existsSync(file) || !statSync(file).isFile()) return reply.status(404).send({ message: 'Not found' });
    const { size } = statSync(file);
    // The link is signed, so the signature is what lets a reader in: any page may read the file it names, as with hosted
    // object storage. The storyboard's live picture (on the preview's own address) reads the voice and the words this way.
    reply
      .header('accept-ranges', 'bytes')
      .header('cache-control', 'private, max-age=3600')
      .header('cross-origin-resource-policy', 'cross-origin')
      .header('access-control-allow-origin', '*')
      .type(TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream');
    // `download=<name>` on a link saves the file instead of opening it, as hosted object storage does: a page cannot
    // ask for that itself when the file is on another address.
    const saveAs = (request.query as { download?: unknown }).download;
    if (typeof saveAs === 'string' && saveAs) {
      const plain = saveAs.replace(/[^\w .-]+/g, '').trim().slice(0, 120) || 'download';
      reply.header('content-disposition', `attachment; filename="${plain}"`);
    }
    // A video is read in parts by the browser: answer the part it asks for.
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? '');
    if (range && (range[1] || range[2])) {
      const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      if (start >= size || start > end) return reply.status(416).header('content-range', `bytes */${size}`).send();
      return reply.status(206).header('content-range', `bytes ${start}-${end}/${size}`).header('content-length', end - start + 1).send(createReadStream(file, { start, end }));
    }
    return reply.header('content-length', size).send(createReadStream(file));
  });
});

// --- The preview service and the agent server
const preview = buildPreviewServer({ db, storage, pipelineDir, secret: identity.previewSecret, webOrigins: [url('web')], localFile: (key) => storage.fileOf(key), localOnly: true, logLevel: log.level, isDev: true });
const mcp = buildMcpHttpServer({
  verifier,
  tools,
  apiUrl: url('api'),
  publicUrl: url('mcp'),
  webUrl: url('web'),
  authorizationServer: url('api'),
  // An agent on this computer needs no key: it is this install's agent.
  localToken: identity.agentToken,
  logLevel: log.level,
  isDev: true,
});

const listen = async (app: { listen(options: { port: number; host: string }): Promise<string> }, name: keyof typeof PORTS) => {
  try {
    await app.listen({ port: PORTS[name], host: HOST });
  } catch (error) {
    if ((error as { code?: string }).code === 'EADDRINUSE') {
      console.error(`\nPort ${PORTS[name]} is already in use (is ContentSkills already running in another window?). Close that one, or set ${name.toUpperCase()}_PORT to another number.`);
      process.exit(1);
    }
    throw error;
  }
};
await listen(api, 'api');
await listen(preview, 'preview');
await listen(mcp, 'mcp');

// --- The web app, told there is nobody to sign in
const web = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['next', process.env.NODE_ENV === 'production' ? 'start' : 'dev', '--port', String(PORTS.web), '--hostname', HOST], {
  cwd: join(root, 'packages/web'),
  stdio: ['ignore', 'pipe', 'pipe'],
  shell: process.platform === 'win32',
  env: {
    ...process.env,
    NEXT_PUBLIC_API_URL: url('api'),
    NEXT_PUBLIC_PREVIEW_URL: url('preview'),
    MCP_URL: url('mcp'),
    // Where a request that names another host is sent (next.config.ts): the pages are this computer's only.
    WEB_URL: url('web'),
    NEXT_PUBLIC_LOCAL_TOKEN: identity.userToken,
  },
});
let ready = false;
const onWeb = (chunk: Buffer) => {
  const text = chunk.toString('utf8');
  if (!ready && /Ready in|ready started|started server/i.test(text)) {
    ready = true;
    say(`
ContentSkills is running.

  Open            ${url('web')}
  Connect Claude  claude mcp add --transport http contentskills ${url('mcp')}/mcp
  Other agents    add an MCP server at ${url('mcp')}/mcp  (no key needed on this computer)

Leave this window open while you work. Press Ctrl+C to stop.`);
  } else if (/error/i.test(text) && !/warn/i.test(text)) process.stderr.write(text);
};
web.stdout.on('data', onWeb);
web.stderr.on('data', onWeb);
web.on('exit', (code) => {
  if (code !== null && code !== 0) console.error('The web app stopped. Run npm start again; if it keeps stopping, run npm run setup.');
});

let stopping = false;
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    if (stopping) return;
    stopping = true;
    say('\nStopping…');
    web.kill();
    void Promise.allSettled([api.close(), preview.close(), mcp.close(), egress.close()])
      .then(() => database.close())
      .finally(() => process.exit(0));
  });
}
