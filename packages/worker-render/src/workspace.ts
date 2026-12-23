import { nextSentAt, type Db } from '@contentskills/db';
import { storageKey, type ObjectStorage } from '@contentskills/storage';
import { sql } from 'kysely';
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { SPEC_FILE, TRIAL_SCRIPT } from './commands';
import { IN_PROCESS_THEME_KINDS, layOverCatalog, THEME_FILE_LIMITS, themeFileEntries, themeFilePath } from '@contentskills/shared';

/**
 * A project's scratch folder inside the pipeline checkout. Object storage is
 * the project's durable disk: files are brought down before a job and what the
 * job changed is sent back up after it.
 */
export interface Workspace {
  dir: string;
  /** Size and modified time of each file as it stood before the job ran. */
  before: Map<string, string>;
  /** Folders made for the user's own themes, removed afterwards. */
  themeDirs: string[];
  storyboardText: string;
  /** review.json as written from the database, to see whether the job changed the notes. */
  reviewText: string;
  /** Files outside the project folder written for this job, removed afterwards. */
  extraFiles: string[];
  /** Pipeline files changed for this job, put back as they were afterwards. */
  restore: { file: string; text: string }[];
  /** Variables the pipeline needs for this job. */
  env: Record<string, string>;
}

interface ProjectForJob {
  id: string;
  ownerId: string;
  name: string;
  storyboard: Record<string, unknown>;
  plan: Record<string, unknown> | null;
  approved: boolean;
}

export interface JobExtras {
  /** The owner's own settings and style profile. */
  settings: Record<string, unknown>;
  style: Record<string, unknown> | null;
  /** For a template job: the spec to build from. */
  spec?: Record<string, unknown>; trialScript?: string[] | undefined;
}

const TYPES: Record<string, string> = {
  '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.wav': 'audio/wav', '.mp3': 'audio/mpeg',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json',
  '.html': 'text/html', '.log': 'text/plain', '.md': 'text/markdown', '.txt': 'text/plain',
};

const SHADER_DIR = 'custom';
const SHADER_LOADER = `
# --- added by the hosted worker: the theme owner's own shader transitions ---
import pathlib as _pathlib
PIXEL = dict(globals().get('PIXEL', {}))
for _file in sorted((_pathlib.Path(__file__).parent / '${SHADER_DIR}').glob('*.glsl')):
    PIXEL[_file.stem] = globals().get('HELPERS', '') + _file.read_text()
`;

/** Written from the database before each job, so never read back as a file. */
const AUTHORED = new Set(['storyboard.json', 'approval.json', 'review.json', SPEC_FILE, TRIAL_SCRIPT]);
/** Scratch the pipeline keeps for itself: caches, locks, its own undo history. */
const skip = (path: string) =>
  path.split('/').some((part) => part.startsWith('.')) || path.startsWith('out/jobs/');

const stamp = async (file: string) => {
  const info = await stat(file);
  return `${info.size}:${Math.round(info.mtimeMs)}`;
};

async function walk(dir: string, prefix = ''): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (skip(path)) continue;
    if (entry.isDirectory()) out.push(...(await walk(join(dir, entry.name), path)));
    else if (entry.isFile()) out.push(path);
  }
  return out;
}

/** Files the worker itself writes into a project: a storyboard may not name any of them as its plan. */
const RESERVED = new Set(['storyboard.json', 'approval.json', 'review.json', SPEC_FILE, 'faces.json', 'words.json', 'final.json', 'archived.json', 'template.json']);
const planPath = (storyboard: Record<string, unknown>) =>
  typeof storyboard.plan === 'string' && /^[a-z0-9-]{1,40}\.json$/.test(storyboard.plan) && !RESERVED.has(storyboard.plan) ? storyboard.plan : 'plan.json';

/** A theme name a storyboard may carry: a built-in or custom slug, or a UI kit. Never a path. */
const THEME_NAME = /^(ui\/)?[a-z0-9][a-z0-9-]{0,39}$/;

/** The first theme name in a storyboard that is not a plain name, or null. */
export const badThemeName = (storyboard: Record<string, unknown>): string | null => [...themesNamed(storyboard)].find((name) => !THEME_NAME.test(name)) ?? null;

/**
 * Removes whatever an earlier job left behind in the pipeline folder: another
 * project's files, a custom theme's folder, a settings or style file. A job that
 * ended normally cleaned up after itself; this is for one whose worker died.
 * `builtinThemes` are the theme folders that belong to the pipeline.
 */
export async function sweep(deps: { pipelineDir: string; builtinThemes: Set<string>; musicCatalog?: string }): Promise<void> {
  const projects = join(deps.pipelineDir, 'projects');
  if (existsSync(projects)) for (const name of await readdir(projects)) await rm(join(projects, name), { recursive: true, force: true });
  const themes = join(deps.pipelineDir, 'library/themes');
  if (existsSync(themes)) {
    // The library's own list, read now: a base theme added or removed since the worker started is known at once.
    const builtin = (await listedThemes(deps.pipelineDir)) ?? deps.builtinThemes;
    for (const entry of await readdir(themes, { withFileTypes: true })) {
      if (entry.isDirectory() && !builtin.has(entry.name)) await rm(join(themes, entry.name), { recursive: true, force: true });
    }
  }
  await rm(join(deps.pipelineDir, 'style/profile.json'), { force: true });
  // Reference styles are the users': the pipeline ships none of its own.
  await rm(join(deps.pipelineDir, 'style/references'), { recursive: true, force: true });
  await mkdir(join(deps.pipelineDir, 'style/references'), { recursive: true });
  // Music beds: the pipeline's own catalog as it shipped, and no track that is not in it.
  if (deps.musicCatalog !== undefined) {
    const musicDir = join(deps.pipelineDir, 'library/_shared/music');
    if (existsSync(musicDir)) {
      const listed = new Set(((JSON.parse(deps.musicCatalog) as { items?: { file?: string }[] }).items ?? []).map((item) => item.file));
      for (const name of await readdir(musicDir)) if (name !== 'catalog.json' && !listed.has(name)) await rm(join(musicDir, name), { force: true });
      await writeFile(join(musicDir, 'catalog.json'), deps.musicCatalog);
    }
  }
}

/** The themes the library lists as its own (library/themes/index.json), or null when it has no list. */
async function listedThemes(pipelineDir: string): Promise<Set<string> | null> {
  try {
    const index = JSON.parse(await readFile(join(pipelineDir, 'library/themes/index.json'), 'utf8')) as unknown;
    return Array.isArray(index) && index.every((name) => typeof name === 'string') ? new Set(index as string[]) : null;
  } catch {
    return null;
  }
}

/** The theme folders the pipeline ships with: the library's own list, or failing that the folders found when the worker starts. */
export async function builtinThemesOf(pipelineDir: string): Promise<Set<string>> {
  const listed = await listedThemes(pipelineDir);
  if (listed) return listed;
  const themes = join(pipelineDir, 'library/themes');
  return new Set(existsSync(themes) ? (await readdir(themes, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name) : []);
}

/** Every theme a storyboard names: its own, and any a single piece borrows. */
export function themesNamed(value: unknown, found = new Set<string>()): Set<string> {
  if (Array.isArray(value)) for (const item of value) themesNamed(item, found);
  else if (value && typeof value === 'object') {
    for (const [key, inner] of Object.entries(value)) {
      if (key === 'theme' && typeof inner === 'string') found.add(inner);
      else themesNamed(inner, found);
    }
  }
  return found;
}

/**
 * Gives the pipeline a folder for each of the user's own themes: a copy of the
 * built-in theme it extends, with the user's palette, type and frame laid over
 * its theme.json. Every piece then draws with the user's settings.
 */
async function materialiseThemes(deps: { db: Db; storage: ObjectStorage; pipelineDir: string; allowThemePython?: boolean }, ownerId: string, storyboard: Record<string, unknown>, made: string[]): Promise<void> {
  const themesDir = join(deps.pipelineDir, 'library/themes');
  // Only names that are not the pipeline's own. A folder left there by anything else was swept before this job.
  const wanted = [...themesNamed(storyboard)].filter((slug) => /^[a-z0-9][a-z0-9-]{1,39}$/.test(slug) && !existsSync(join(themesDir, slug)));
  if (wanted.length === 0) return;
  const rows = await deps.db.selectFrom('themes').select(['id', 'slug', 'title', 'extends', 'manifest']).where('owner_id', '=', ownerId).where('slug', 'in', wanted).execute();
  for (const row of rows) {
    const parentDir = join(themesDir, row.extends);
    if (!/^[a-z0-9-]+$/.test(row.extends) || !existsSync(join(parentDir, 'theme.json'))) continue;
    const dir = join(themesDir, row.slug);
    made.push(dir);
    await writeThemeFolder(deps, row, parentDir, dir);
  }
}

/**
 * Writes a user's own theme out as a whole theme folder, as the open-source layout has it: the parent's folder,
 * the theme's own colours, type and frame laid over its theme.json, and each of its files where the renderer looks
 * for it. Used for a job (inside the pipeline's run folder) and to turn a private theme into a base theme
 * (inside this repository's library/themes).
 */
export async function writeThemeFolder(
  deps: { db: Db; storage: ObjectStorage; allowThemePython?: boolean },
  row: { id: string; slug: string; title: string; manifest: unknown },
  parentDir: string,
  dir: string,
): Promise<void> {
    await cp(parentDir, dir, { recursive: true });
    const base = JSON.parse(await readFile(join(parentDir, 'theme.json'), 'utf8')) as Record<string, unknown>;
    const own = row.manifest as Record<string, unknown>;
    const merged: Record<string, unknown> = { ...base, id: row.slug, title: row.title };
    for (const key of ['look', 'colors', 'frame', 'fonts'] as const) {
      if (own[key] && typeof own[key] === 'object') merged[key] = { ...(base[key] as object | undefined), ...(own[key] as object) };
    }
    if (Array.isArray(own.pieceFonts)) merged.pieceFonts = own.pieceFonts;
    await writeFile(join(dir, 'theme.json'), `${JSON.stringify(merged, null, 2)}\n`);

    // The theme's own fonts and pieces: each file where the renderer looks for it,
    // and an entry in that category's catalog so the pipeline's checker knows it.
    const ownFiles = await deps.db.selectFrom('theme_files').selectAll().where('theme_id', '=', row.id).where('status', '=', 'ready').execute();
    for (const file of ownFiles) {
      // The size was checked when the upload was confirmed; check again what is really in storage.
      // The theme's Python (effects, transitions) and its caption styles run inside the pipeline's own process. The
      // API refuses to store them where that is not allowed; a worker that does not allow it never writes them out
      // either, so the parent's file, copied above, is the one the pipeline reads.
      if (IN_PROCESS_THEME_KINDS.includes(file.kind) && deps.allowThemePython !== true) continue;
      const size = await deps.storage.size(file.storage_key);
      if (size === null || size > THEME_FILE_LIMITS[file.kind]) continue;
      const categoryDir = join(dir, file.category);
      const target = join(dir, themeFilePath(file, SHADER_DIR));
      await mkdir(dirname(target), { recursive: true });
      await deps.storage.downloadTo(file.storage_key, target);
      // A kit and art are files only; the rest are listed in their category's catalog, so the pipeline's checker knows them.
      if (themeFileEntries(file).length === 0) continue;
      const catalogFile = join(categoryDir, 'catalog.json');
      const catalog = existsSync(catalogFile)
        ? (JSON.parse(await readFile(catalogFile, 'utf8')) as { items?: Record<string, unknown>[] })
        : { id: file.category, title: file.category, items: [] };
      await writeFile(catalogFile, `${JSON.stringify(layOverCatalog(catalog, file), null, 1)}\n`);
    }
    // The shader engine reads a theme's transitions from a Python file. The user's GLSL
    // stays in files of its own and a fixed loader, appended here, hands it to the
    // engine: nothing the user wrote is ever placed inside Python source.
    if (ownFiles.some((file) => file.kind === 'shader')) {
      const engineFile = join(dir, 'transitions/theme_transitions.py');
      const existing = existsSync(engineFile) ? await readFile(engineFile, 'utf8') : '';
      await mkdir(dirname(engineFile), { recursive: true });
      await writeFile(engineFile, `${existing}\n${SHADER_LOADER}`);
    }
}

async function prepare(
  deps: { db: Db; storage: ObjectStorage; pipelineDir: string; cacheDir: string; allowThemePython?: boolean },
  project: ProjectForJob,
  extras: JobExtras,
  partial: Workspace,
): Promise<Workspace> {
  const { dir } = partial;
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });

  const files = await deps.db.selectFrom('files').select(['path', 'storage_key']).where('project_id', '=', project.id).where('status', '=', 'ready').execute();
  // A few at a time: enough to be quick, not so many that a big project floods the network.
  const queue = files.filter((file) => !AUTHORED.has(file.path) && !skip(file.path));
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let file = queue.pop(); file; file = queue.pop()) await deps.storage.downloadTo(file.storage_key, join(dir, file.path));
    }),
  );

  // A project with no storyboard yet gets no file, so that preparing footage
  // writes its starter storyboard, as it does for a new local project.
  const blank = Object.keys(project.storyboard).length === 0;
  const storyboardText = blank ? '' : `${JSON.stringify(project.storyboard, null, 1)}\n`;
  if (!blank) await writeFile(join(dir, 'storyboard.json'), storyboardText);
  if (project.plan) await writeFile(join(dir, planPath(project.storyboard)), `${JSON.stringify(project.plan, null, 1)}\n`);
  // The pipeline makes the final video only from an approved storyboard, and
  // checks the approval against the file's fingerprint. The API has already
  // enforced the user's sign-off; this hands that fact to the pipeline.
  if (project.approved) {
    const fingerprint = createHash('sha256').update(storyboardText).digest('hex');
    await writeFile(join(dir, 'approval.json'), `${JSON.stringify({ storyboard: fingerprint, via: 'web app', at: new Date().toISOString() })}\n`);
  }

  // Frames drawn by earlier jobs on this machine make a re-make much faster.
  const cached = join(deps.cacheDir, project.id);
  if (existsSync(cached)) await rename(cached, join(dir, '.cache')).catch(() => undefined);

  // The user's notes, as the pipeline's review.json: a trim moves their times.
  const marks = await deps.db.selectFrom('review_marks').selectAll().where('project_id', '=', project.id).orderBy('number').execute();
  const reviewText = `${JSON.stringify(
    {
      project: project.name,
      lastId: Math.max(0, ...marks.map((mark) => mark.number)),
      marks: marks.map((mark) => ({
        id: `m${mark.number}`, ref: mark.ref, section: mark.section, start: mark.start_seconds, end: mark.end_seconds, kind: mark.kind, status: mark.status,
        note: mark.note, reply: mark.reply, video: 'cut.mp4', stage: mark.stage, ...(Array.isArray(mark.shots) && mark.shots.length ? { shots: mark.shots } : {}), created: new Date(mark.created_at).toISOString(), updated: new Date(mark.updated_at).toISOString(),
      })),
    },
    null,
    2,
  )}\n`;
  await writeFile(join(dir, 'review.json'), reviewText);
  if (extras.spec) await writeFile(join(dir, SPEC_FILE), JSON.stringify(extras.spec));
  if (extras.trialScript) await writeFile(join(dir, TRIAL_SCRIPT), `${extras.trialScript.join('\n')}\n`);

  // The owner's settings, read by the pipeline through CONTENTSKILLS_SETTINGS; their
  // style profile where the pipeline looks for it. Both are removed after the job.
  const settingsFile = join(deps.pipelineDir, 'projects', `.settings-${project.id}.json`);
  await writeFile(settingsFile, JSON.stringify(extras.settings));
  partial.extraFiles.push(settingsFile);
  const styleFile = join(deps.pipelineDir, 'style/profile.json');
  await rm(styleFile, { force: true });
  if (extras.style) {
    await mkdir(dirname(styleFile), { recursive: true });
    await writeFile(styleFile, JSON.stringify(extras.style));
    partial.extraFiles.push(styleFile);
  }
  // A reference style the storyboard names: where the pipeline looks for it (style/references/<name>/style.json).
  const named = project.storyboard.style;
  if (typeof named === 'string' && named !== 'profile' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(named)) {
    const reference = await deps.db.selectFrom('user_styles').select('style').where('owner_id', '=', project.ownerId).where('name', '=', named).executeTakeFirst();
    if (reference) {
      const file = join(deps.pipelineDir, 'style/references', named, 'style.json');
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, JSON.stringify(reference.style));
      partial.extraFiles.push(file);
    }
  }

  const before = new Map<string, string>();
  for (const path of await walk(dir)) before.set(path, await stamp(join(dir, path)));

  // The user's own music bed, where the mixer looks for one: the file beside the catalog, and an entry in it.
  const bedName = (project.storyboard.music as { name?: unknown } | undefined)?.name;
  if (typeof bedName === 'string' && /^[a-z0-9][a-z0-9_-]{0,39}$/.test(bedName)) {
    const bed = await deps.db.selectFrom('music_beds').selectAll().where('owner_id', '=', project.ownerId).where('slug', '=', bedName).where('status', '=', 'ready').executeTakeFirst();
    const musicDir = join(deps.pipelineDir, 'library/_shared/music');
    const catalogFile = join(musicDir, 'catalog.json');
    if (bed && existsSync(catalogFile)) {
      const original = await readFile(catalogFile, 'utf8');
      const catalog = JSON.parse(original) as { items?: Record<string, unknown>[] };
      if (!(catalog.items ?? []).some((item) => item.id === bed.slug)) {
        // The mixer opens `<name>.mp3` whatever the track is; ffmpeg reads it by its content, so a wav or m4a is fine there.
        const fileName = `${bed.slug}.mp3`;
        const file = join(musicDir, fileName);
        await deps.storage.downloadTo(bed.storage_key, file);
        partial.extraFiles.push(file);
        partial.restore.push({ file: catalogFile, text: original });
        catalog.items = [...(catalog.items ?? []), { id: bed.slug, file: fileName, ...(bed.seconds ? { seconds: bed.seconds } : {}), ...(bed.beat_at !== null ? { beatAt: bed.beat_at } : {}), ...(bed.mood ? { mood: bed.mood } : {}) }];
        await writeFile(catalogFile, `${JSON.stringify(catalog, null, 1)}\n`);
      }
    }
  }

  Object.assign(partial, { before, storyboardText, reviewText, env: { CONTENTSKILLS_SETTINGS: settingsFile } });
  await materialiseThemes(deps, project.ownerId, project.storyboard, partial.themeDirs);
  return partial;
}

export async function prepareWorkspace(
  deps: { db: Db; storage: ObjectStorage; pipelineDir: string; cacheDir: string; allowThemePython?: boolean },
  project: ProjectForJob,
  extras: JobExtras = { settings: {}, style: null },
): Promise<Workspace> {
  // Filled in as it goes, so that a failure half-way still knows what to remove.
  const partial: Workspace = { dir: join(deps.pipelineDir, 'projects', project.name), before: new Map(), themeDirs: [], storyboardText: '', reviewText: '', extraFiles: [], restore: [], env: {} };
  try {
    return await prepare(deps, project, extras, partial);
  } catch (error) {
    await disposeWorkspace(deps, project.id, partial).catch(() => undefined);
    throw error;
  }
}

/** Uploads what the job made or changed and records each file. Returns their paths. */
export async function collectOutputs(
  deps: { db: Db; storage: ObjectStorage },
  project: Pick<ProjectForJob, 'id' | 'ownerId' | 'storyboard'>,
  workspace: Workspace,
): Promise<string[]> {
  const changed: string[] = [];
  const authored = new Set([...AUTHORED, planPath(project.storyboard)]);
  for (const path of await walk(workspace.dir)) {
    if (authored.has(path)) continue;
    const file = join(workspace.dir, path);
    if (workspace.before.get(path) === (await stamp(file))) continue;
    const key = storageKey(project.ownerId, project.id, path);
    const contentType = TYPES[extname(path).toLowerCase()] ?? 'application/octet-stream';
    await deps.storage.uploadFrom(key, file, contentType);
    const { size } = await stat(file);
    await deps.db
      .insertInto('files')
      .values({ owner_id: project.ownerId, project_id: project.id, path, role: 'output', storage_key: key, content_type: contentType, bytes: size, status: 'ready' })
      // A file the user uploaded stays theirs even when a job rewrites it.
      .onConflict((conflict) => conflict.columns(['project_id', 'path']).doUpdateSet({ content_type: contentType, bytes: size, status: 'ready', updated_at: new Date() }))
      .execute();
    changed.push(path);
  }
  return changed.sort();
}

/** The storyboard as the job left it, when the job rewrote it (preparing footage writes a starter one). */
export async function changedStoryboard(workspace: Workspace): Promise<Record<string, unknown> | null> {
  try {
    const text = await readFile(join(workspace.dir, 'storyboard.json'), 'utf8');
    if (text === workspace.storyboardText) return null;
    const value: unknown = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** The visual plan as the job left it: a trim moves it with the storyboard. The one the job was given when it cannot be read. */
export async function planAfter(project: Pick<ProjectForJob, 'plan' | 'storyboard'>, workspace: Workspace): Promise<Record<string, unknown> | null> {
  if (!project.plan) return null;
  try {
    const value: unknown = JSON.parse(await readFile(join(workspace.dir, planPath(project.storyboard)), 'utf8'));
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : project.plan;
  } catch {
    return project.plan;
  }
}

/**
 * Carries back what the job did to the user's notes: a trim moves every note onto
 * the new timeline. Only what differs from the review.json the job was given is
 * written: the user may have sent a note, or the agent answered one, while it ran.
 * Notes are never created or removed by a job.
 */
export async function syncReview(deps: { db: Db }, projectId: string, workspace: Workspace): Promise<void> {
  let text: string;
  try {
    text = await readFile(join(workspace.dir, 'review.json'), 'utf8');
  } catch {
    return;
  }
  if (text === workspace.reviewText) return;
  let marks: unknown;
  try {
    marks = (JSON.parse(text) as { marks?: unknown }).marks;
  } catch {
    return;
  }
  if (!Array.isArray(marks)) return;
  const given = new Map((JSON.parse(workspace.reviewText) as { marks: Record<string, unknown>[] }).marks.map((mark) => [mark.id, mark]));
  for (const mark of marks as Record<string, unknown>[]) {
    const number = Number(/^m(\d+)$/.exec(String(mark?.id))?.[1]);
    const { start, end, status, reply } = mark ?? {};
    if (!number || typeof start !== 'number' || typeof end !== 'number' || !(end > start)) continue;
    const before = given.get(mark.id);
    if (!before) continue;
    const moved = start !== before.start || end !== before.end;
    const answered = status !== before.status && (status === 'open' || status === 'in-progress' || status === 'done');
    const replied = reply !== before.reply && typeof reply === 'string';
    if (!moved && !answered && !replied) continue;
    await deps.db
      .updateTable('review_marks')
      .set({
        // A note on its way to the agent now has other times: an acknowledgement of the old ones does not cover it.
        ...(moved ? { start_seconds: start, end_seconds: end, sent_at: sql<Date | null>`case when received_at is null and sent_at is not null then ${nextSentAt} else sent_at end` } : {}),
        ...(answered ? { status } : {}),
        // Open again is only saved again, as in the API.
        ...(answered && status === 'open' ? { sent_at: null, received_at: null } : {}),
        ...(replied ? { reply: reply.slice(0, 4000) } : {}),
      })
      .where('project_id', '=', projectId)
      .where('number', '=', number)
      .execute();
  }
}

const MAX_CACHED_PROJECTS = 8;

export async function disposeWorkspace(deps: { cacheDir: string }, projectId: string, workspace: Workspace): Promise<void> {
  const cache = join(workspace.dir, '.cache');
  if (existsSync(cache)) {
    const target = join(deps.cacheDir, projectId);
    await mkdir(dirname(target), { recursive: true });
    await rm(target, { recursive: true, force: true });
    await rename(cache, target).catch(() => undefined);
    // Keep the most recent few; a frame cache can reach gigabytes per project.
    const kept = await Promise.all((await readdir(deps.cacheDir)).map(async (name) => ({ name, at: (await stat(join(deps.cacheDir, name))).mtimeMs })));
    for (const old of kept.sort((a, b) => b.at - a.at).slice(MAX_CACHED_PROJECTS)) await rm(join(deps.cacheDir, old.name), { recursive: true, force: true });
  }
  await rm(workspace.dir, { recursive: true, force: true });
  for (const dir of workspace.themeDirs) await rm(dir, { recursive: true, force: true });
  for (const file of workspace.extraFiles) await rm(file, { force: true });
  for (const { file, text } of workspace.restore) await writeFile(file, text);
}
