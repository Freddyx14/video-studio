import { json, type Db } from '@contentskills/db';
import { mergedSettings } from '@contentskills/engine';
import { isLocalHost, themeFileEntry, themeFilePath, verifyToken } from '@contentskills/shared';
import type { ObjectStorage } from '@contentskills/storage';
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';

/**
 * The live preview: the open-source draft player, served on an origin of its
 * own. The player's code and the built-in library are public static files; a
 * project's storyboard and media are served only to a browser holding a cookie
 * for that one project, set from a short-lived link the API signs.
 *
 * It is a separate origin from the API and the web app on purpose: the player
 * runs theme code (and, where allowed, pieces users wrote), which must not share
 * an origin with anything that holds a session.
 */
export interface PreviewOptions {
  db: Db;
  storage: ObjectStorage;
  /** A checkout of the open-source repo; only its static folders are served. */
  pipelineDir: string;
  /** Where this service's own embed pages are. Defaults to the package's static folder. */
  staticDir?: string;
  /** Shared with the API, which signs the links. */
  secret: string;
  /** Origins allowed to show the preview in a frame: the web app. */
  webOrigins: string[];
  /**
   * Where a stored file is on this disk, when storage is a folder here (a person's own computer). A project's files
   * are then answered from this address, not by a link to storage: pieces draw pictures onto canvases, and a picture
   * from another address taints the canvas, so a 3D piece could not use it.
   */
  localFile?: (storageKey: string) => string;
  /** Set on a person's own computer: answer only a request that names this computer, never one sent through another name. */
  localOnly?: boolean;
  logLevel?: string;
  isDev?: boolean;
}

interface Session {
  userId: string;
  projectId: string;
  project: string;
}

const COOKIE = 'cs_preview';
/** Who is looking at the Library: lets them see their own themes drawn live. Separate from a project's cookie, so neither replaces the other. */
const LIBRARY_COOKIE = 'cs_library';
/** The pages a library link may go on to: the ones that draw one piece or one caption style. */
const LIBRARY_PAGE = /^\/(library\/_shared\/stage\.html|embed\/caption\.html)\?[A-Za-z0-9_.~%&=+\/-]*$/;
const STATIC_ROOTS = ['library', 'pipeline', 'dashboard', 'gallery'];
const TYPES: Record<string, string> = {
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.wav': 'audio/wav', '.mp3': 'audio/mpeg',
  '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2',
};

/**
 * What a page here may run: scripts from this origin and a page's own inline scripts (by hash), nothing a link or a
 * storyboard adds to it. A piece writes text it is given into the page, so a crafted link could otherwise run script
 * here, where the browser sends the project's cookie. Libraries the pieces use need eval (Lottie, d3) and
 * WebAssembly: eval runs only what a script of this origin hands it. Pictures, clips, fonts, styles and data a piece
 * asks for may come from anywhere on the web, as before. The same policy as the pipeline's own page server
 * (`dashboard/serve.mjs`), plus who may frame the preview.
 */
export const pagePolicy = (hashes: string[], frameAncestors: string[]) =>
  [
    "default-src 'self'",
    `script-src 'self' blob: 'unsafe-eval' 'wasm-unsafe-eval'${hashes.map((hash) => ` 'sha256-${hash}'`).join('')}`,
    "style-src 'self' 'unsafe-inline' https:",
    "img-src 'self' data: blob: https: http:",
    "media-src 'self' data: blob: https: http:",
    "font-src 'self' data: https:",
    "connect-src 'self' data: blob: https:",
    "frame-src 'self' https:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
    // 'self': the storyboard preview page here frames the draft player, also here.
    `frame-ancestors 'self' ${frameAncestors.join(' ')}`.trim(),
  ].join('; ');

/** A page's inline <script> blocks, as CSP hashes: the page's own script runs, and nothing added to it does. */
export const inlineHashes = (html: string) =>
  [...html.matchAll(/<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi)].map((match) => createHash('sha256').update(match[1] ?? '', 'utf8').digest('base64'));

const cookieOf = (request: FastifyRequest, cookie = COOKIE) =>
  (request.headers.cookie ?? '')
    .split(';')
    .map((part) => part.trim().split('='))
    .find(([name]) => name === cookie)?.[1];

export function buildPreviewServer(options: PreviewOptions): FastifyInstance {
  const { db, storage, pipelineDir } = options;
  const app = Fastify({
    logger: {
      level: options.logLevel ?? 'info',
      // The sign-in link carries its token in the query string: never write it to the log.
      serializers: { req: (request) => ({ method: request.method, url: request.url.split('?')[0] }) },
      ...(options.isDev ? { transport: { target: 'pino-pretty' } } : {}),
    },
    trustProxy: true,
    bodyLimit: 64 * 1024,
  });
  // The player posts JSON without a content type.
  app.addContentTypeParser('*', { parseAs: 'string' }, (_request, body, done) => done(null, body));

  if (options.localOnly) {
    app.addHook('onRequest', async (request, reply) => {
      if (isLocalHost(request.headers.host)) return;
      return reply.status(403).type('text/plain').send('This ContentSkills runs on one computer and only answers at its own address there (localhost).');
    });
  }

  const policy = (hashes: string[] = []) => pagePolicy(hashes, options.webOrigins);
  app.addHook('onSend', async (_request, reply) => {
    // A page sets its own, with the hashes of its inline scripts; anything else gets the policy with none.
    if (!reply.hasHeader('content-security-policy')) reply.header('content-security-policy', policy());
    reply.header('x-content-type-options', 'nosniff');
    reply.header('referrer-policy', 'no-referrer');
  });

  const sessionOf = (request: FastifyRequest): Session | null => verifyToken<Session & Record<string, unknown>>(cookieOf(request), options.secret);
  const notFound = (reply: FastifyReply) => reply.status(404).type('text/plain').send('No encontrado');

  /** A file inside one of the public static folders, or null. Never a dotfile, never outside. */
  function staticFile(urlPath: string): string | null {
    const relative = normalize(decodeURIComponent(urlPath)).replace(/^[/\\]+/, '');
    const parts = relative.split(sep);
    if (!STATIC_ROOTS.includes(parts[0] ?? '') || parts.some((part) => part.startsWith('.') || part === '')) return null;
    const file = join(pipelineDir, relative);
    return file.startsWith(join(pipelineDir, parts[0]!) + sep) ? file : null;
  }

  const parentOf = (themeDir: string): string | null => {
    try {
      const parent = (JSON.parse(readFileSync(join(themeDir, 'theme.json'), 'utf8')) as { extends?: unknown }).extends;
      return typeof parent === 'string' && /^[a-z0-9-]+$/.test(parent) && existsSync(join(themeDir, '..', parent)) ? parent : null;
    } catch {
      return null;
    }
  };

  /** One of this service's pages, allowed to run its own inline scripts and nothing else. */
  const page = (reply: FastifyReply, html: string) => reply.type(TYPES['.html']!).header('content-security-policy', policy(inlineHashes(html))).send(html);

  function send(reply: FastifyReply, file: string) {
    if (!existsSync(file) || !statSync(file).isFile()) return notFound(reply);
    reply
      .header('cache-control', 'public, max-age=300')
      // The open-source library and gallery are public files; the web app reads their indexes.
      .header('access-control-allow-origin', '*');
    if (extname(file).toLowerCase() === '.html') return page(reply, readFileSync(file, 'utf8'));
    return reply.type(TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream').send(createReadStream(file));
  }

  /** One of the viewer's own files, from this disk: never kept by the browser, and in parts when a video asks for a part. */
  function sendOwn(request: FastifyRequest, reply: FastifyReply, file: string) {
    if (!existsSync(file) || !statSync(file).isFile()) return notFound(reply);
    const { size } = statSync(file);
    reply.type(TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream').header('cache-control', 'no-store').header('accept-ranges', 'bytes');
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? '');
    if (range && (range[1] || range[2])) {
      const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      if (start >= size || start > end) return reply.status(416).header('content-range', `bytes */${size}`).send();
      return reply.status(206).header('content-range', `bytes ${start}-${end}/${size}`).header('content-length', end - start + 1).send(createReadStream(file, { start, end }));
    }
    return reply.header('content-length', size).send(createReadStream(file));
  }

  // --- Signing in to one project ------------------------------------------------
  app.get('/start', async (request, reply) => {
    const token = (request.query as { token?: string }).token;
    const session = verifyToken<Session & Record<string, unknown>>(token, options.secret);
    if (!session) return reply.status(403).type('text/plain').send('Este enlace de vista previa venció. Abre la vista previa de nuevo desde la página del proyecto.');
    // The player runs in a frame of the web app, which may be another site: over https the cookie is
    // allowed there (and kept separate per embedding site); over plain http, on one machine, Lax is enough.
    const scope = request.protocol === 'https' ? 'SameSite=None; Secure; Partitioned' : 'SameSite=Lax';
    return reply
      .header('set-cookie', `${COOKIE}=${token}; Path=/; HttpOnly; ${scope}; Max-Age=3600`)
      // The storyboard page's own preview (the picture with the full sound mix), or the rough-draft player.
      .redirect(`${(request.query as { view?: string }).view === 'storyboard' ? '/embed/storyboard-player.html' : '/pipeline/draft/'}?project=${encodeURIComponent(session.project)}`);
  });

  // --- Looking at your own themes in the Library ---------------------------------
  app.get('/library-start', async (request, reply) => {
    const { token, to } = request.query as { token?: string; to?: string };
    const viewer = verifyToken<{ userId: string; library?: boolean } & Record<string, unknown>>(token, options.secret);
    if (!viewer || viewer.library !== true) return reply.status(403).type('text/plain').send('Este enlace de vista previa venció. Recarga la página de la Biblioteca.');
    if (!to || !LIBRARY_PAGE.test(to)) return reply.status(400).type('text/plain').send('Esa no es una página de la biblioteca.');
    const scope = request.protocol === 'https' ? 'SameSite=None; Secure; Partitioned' : 'SameSite=Lax';
    return reply.header('set-cookie', `${LIBRARY_COOKIE}=${token}; Path=/library/themes; HttpOnly; ${scope}; Max-Age=3600`).redirect(to);
  });

  app.get('/health', async () => ({ status: 'ok' }));

  // Small pages of our own that draw one library item live, for the web app's cards.
  app.get('/embed/caption.html', async (_request, reply) =>
    page(reply.header('cache-control', 'public, max-age=300'), readFileSync(join(options.staticDir ?? join(import.meta.dirname, '../static'), 'caption.html'), 'utf8')),
  );

  app.get('/embed/storyboard-player.html', async (_request, reply) =>
    page(reply.header('cache-control', 'no-store'), readFileSync(join(options.staticDir ?? join(import.meta.dirname, '../static'), 'storyboard-player.html'), 'utf8')),
  );

  // A music bed is the user's own (none ship): the storyboard names it, and the preview plays it from their storage.
  app.get('/library/_shared/music/:file', async (request, reply) => {
    const session = sessionOf(request);
    const name = /^([a-z0-9][a-z0-9_-]{0,39})\.mp3$/.exec((request.params as { file: string }).file)?.[1];
    if (!session || !name) return notFound(reply);
    const bed = await db.selectFrom('music_beds').select('storage_key').where('owner_id', '=', session.userId).where('slug', '=', name).where('status', '=', 'ready').executeTakeFirst();
    if (!bed) return notFound(reply);
    // From this address, like the project's files: the page measures how loud the bed is, and may not read another address over http.
    if (options.localFile) return sendOwn(request, reply, options.localFile(bed.storage_key));
    return reply.header('cache-control', 'no-store').redirect(await storage.createDownloadUrl(bed.storage_key, 3600));
  });

  // --- What the player asks the local dashboard for -----------------------------
  app.get('/api/settings', async (request) => {
    const session = sessionOf(request);
    const own = session ? (await db.selectFrom('users').select('settings').where('id', '=', session.userId).executeTakeFirst())?.settings : {};
    return mergedSettings(own ?? {});
  });
  app.get('/api/projects', async () => []);

  // Marking a candidate, as `npm run mark` does: usable, rejected, draft, or the pick for the cut.
  app.post('/api/projects/:project/shots/:shot/candidates/:index', async (request, reply) => {
    const session = sessionOf(request);
    const params = request.params as { project: string; shot: string; index: string };
    if (!session || session.project !== params.project) return reply.status(403).send({ error: 'Abre la vista previa de nuevo desde la página del proyecto.' });
    let body: { status?: unknown; pick?: unknown };
    try {
      body = JSON.parse(String(request.body ?? '{}')) as typeof body;
    } catch {
      return reply.status(400).send({ error: 'Solicitud no válida.' });
    }
    const row = await db.selectFrom('projects').select(['storyboard', 'revision', 'plan']).where('id', '=', session.projectId).where('owner_id', '=', session.userId).executeTakeFirst();
    const shots: unknown = row?.storyboard.shots;
    const shot = (Array.isArray(shots) ? shots : []).find((entry): entry is { id?: string; pick?: number; candidates?: unknown } => Boolean(entry) && typeof entry === 'object' && (entry as { id?: unknown }).id === params.shot);
    const index = Number(params.index);
    const found: unknown = Array.isArray(shot?.candidates) ? shot.candidates[index] : undefined;
    if (!row || !shot || !found || typeof found !== 'object') return reply.status(404).send({ error: 'No existe esa escena o esa opción.' });
    const candidate = found as { status?: string };

    if (body.pick === true) {
      candidate.status = 'usable';
      shot.pick = index;
    } else if (typeof body.status === 'string' && ['draft', 'usable', 'rejected'].includes(body.status)) {
      candidate.status = body.status;
      if (body.status !== 'usable' && shot.pick === index) delete shot.pick;
    } else {
      return reply.status(400).send({ error: 'El estado debe ser draft, usable o rejected.' });
    }

    const saved = await db.transaction().execute(async (trx) => {
      const next = await trx
        .updateTable('projects')
        .set({ storyboard: json(row.storyboard), revision: row.revision + 1, updated_at: new Date() })
        .where('id', '=', session.projectId)
        .where('revision', '=', row.revision)
        .returning('revision')
        .executeTakeFirst();
      if (next) await trx.insertInto('project_revisions').values({ project_id: session.projectId, revision: next.revision, storyboard: json(row.storyboard), plan: row.plan ? json(row.plan) : null, source: 'web' }).execute();
      return next;
    });
    if (!saved) return reply.status(409).send({ error: 'El storyboard cambió mientras tanto. Recarga la vista previa.' });
    return { status: candidate.status, pick: shot.pick ?? null };
  });

  // The viewer's style profile, where the player looks for it when a storyboard says "style": "profile".
  app.get('/style/profile.json', async (request, reply) => {
    const session = sessionOf(request);
    const style = session && (await db.selectFrom('users').select('style').where('id', '=', session.userId).executeTakeFirst())?.style;
    return style ? reply.header('cache-control', 'no-store').send(style) : notFound(reply);
  });

  // --- The project: its storyboard from the database, its files from storage ----
  app.get('/projects/:project/*', async (request, reply) => {
    const session = sessionOf(request);
    const params = request.params as { project: string; '*': string };
    if (!session || session.project !== params.project) return reply.status(403).type('text/plain').send('Abre la vista previa de nuevo desde la página del proyecto.');
    const path = params['*'];
    if (path === 'storyboard.json') {
      const row = await db.selectFrom('projects').select('storyboard').where('id', '=', session.projectId).where('owner_id', '=', session.userId).executeTakeFirst();
      return row ? reply.header('cache-control', 'no-store').send(row.storyboard) : notFound(reply);
    }
    const file = await db.selectFrom('files').select('storage_key').where('project_id', '=', session.projectId).where('path', '=', path).where('status', '=', 'ready').executeTakeFirst();
    if (!file) return notFound(reply);
    if (options.localFile) return sendOwn(request, reply, options.localFile(file.storage_key));
    return reply.header('cache-control', 'no-store').redirect(await storage.createDownloadUrl(file.storage_key, 3600));
  });

  // The themes' pictures (the open-source README's own), for when this service is also where the library's files come from.
  app.get('/library/_thumbs/:file', async (request, reply) => {
    const name = (request.params as { file: string }).file;
    if (!/^[a-z0-9][a-z0-9-]{0,39}\.jpg$/.test(name)) return notFound(reply);
    return send(reply, join(pipelineDir, 'docs/readme/themes', name));
  });

  // --- The player and the library: public static files --------------------------
  app.get('/*', async (request, reply) => {
    let path = request.url.split('?')[0]!;
    if (path.endsWith('/')) path += 'index.html';
    const file = staticFile(path);
    if (!file) return notFound(reply);
    if (existsSync(file)) return send(reply, file);

    const theme = /^\/library\/themes\/([a-z0-9][a-z0-9-]{1,39})\/(.+)$/.exec(path);
    if (!theme) return notFound(reply);
    const [, slug, rest] = theme as unknown as [string, string, string];
    const themesDir = join(pipelineDir, 'library/themes');

    // A built-in theme that extends another: a piece it lacks is its parent's, read at its own address.
    if (existsSync(join(themesDir, slug))) {
      let current = slug;
      for (let hop = 0; hop < 4; hop++) {
        const parent = parentOf(join(themesDir, current));
        if (!parent || !/^[^/]+\/pieces\/[^/]+\.js$/.test(rest)) break;
        if (existsSync(join(themesDir, parent, rest))) return send(reply, join(themesDir, parent, rest));
        current = parent;
      }
      return notFound(reply);
    }

    // The viewer's own theme: the parent's files, with their settings, fonts and pieces laid over.
    // Whoever is looking: through a project's preview, or through the Library page.
    const session = sessionOf(request) ?? verifyToken<{ userId: string } & Record<string, unknown>>(cookieOf(request, LIBRARY_COOKIE), options.secret);
    const own = session && (await db.selectFrom('themes').select(['id', 'title', 'extends', 'manifest']).where('owner_id', '=', session.userId).where('slug', '=', slug).executeTakeFirst());
    if (!own || !/^[a-z0-9-]+$/.test(own.extends) || !existsSync(join(themesDir, own.extends, 'theme.json'))) return notFound(reply);
    const parentDir = join(themesDir, own.extends);
    const readJson = (relative: string) => (existsSync(join(parentDir, relative)) ? (JSON.parse(readFileSync(join(parentDir, relative), 'utf8')) as Record<string, unknown>) : null);

    if (rest === 'theme.json') {
      const base = readJson('theme.json') ?? {};
      const merged: Record<string, unknown> = { ...base, id: slug, title: own.title };
      for (const key of ['look', 'colors', 'frame', 'fonts']) {
        if (own.manifest[key] && typeof own.manifest[key] === 'object') merged[key] = { ...(base[key] as object | undefined), ...(own.manifest[key] as object) };
      }
      if (Array.isArray(own.manifest.pieceFonts)) merged.pieceFonts = own.manifest.pieceFonts;
      return reply.header('cache-control', 'no-store').send(merged);
    }

    const files = await db.selectFrom('theme_files').selectAll().where('theme_id', '=', own.id).where('status', '=', 'ready').execute();
    const catalogOf = /^([a-z0-9]+)\/catalog\.json$/.exec(rest);
    if (catalogOf) {
      const catalog = readJson(rest) ?? { id: catalogOf[1], items: [] };
      const added = files.filter((file) => file.category === catalogOf[1]).flatMap((file) => {
        const entry = file.kind === 'shader' ? null : themeFileEntry(file);
        return entry ? [entry as { id: string }] : [];
      });
      catalog.items = [...((catalog.items as { id: string }[] | undefined) ?? []).filter((item) => !added.some((entry) => entry.id === item.id)), ...added];
      return reply.header('cache-control', 'no-store').send(catalog);
    }

    // The theme's own kit, caption styles, animations, art, fonts and pieces, each at the address the renderer asks for.
    const ownFile = files.find((file) => file.kind !== 'shader' && rest === themeFilePath(file));
    if (ownFile) {
      // Served from here, not redirected: a piece's relative imports (../../kit.js) must resolve on this origin.
      const upstream = await fetch(await storage.createDownloadUrl(ownFile.storage_key, 300)).catch(() => null);
      if (!upstream?.ok) return notFound(reply);
      return reply
        .type(TYPES[extname(themeFilePath(ownFile)).toLowerCase()] ?? 'application/octet-stream')
        .header('cache-control', 'no-store')
        .send(Buffer.from(await upstream.arrayBuffer()));
    }
    return send(reply, join(parentDir, rest));
  });

  return app;
}
