// Reads this repository's library/ folder and writes src/catalog.gen.json: every
// built-in theme, UI kit and shared collection, in one normalised shape.
//
//   npm run library:build
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, posix, resolve } from 'node:path';

const here = import.meta.dirname;
const sourceDir = resolve(process.env.CONTENTSKILLS_DIR ?? join(here, '../../..'));
const libraryDir = join(sourceDir, 'library');
if (!existsSync(join(libraryDir, 'themes/index.json'))) {
  console.error(`No library found at ${libraryDir}. It should be this repository's own library/ folder.`);
  process.exit(1);
}

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const subdirs = (dir) =>
  readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

// Spanish display text for the web UI only (library/i18n/es.json). The English title/summary stay as the agent reads them.
const esFile = join(libraryDir, 'i18n/es.json');
const es = existsSync(esFile) ? readJson(esFile) : { collections: {}, categories: {} };
// The same for single items: "<collection>/<category>" → item id → one line.
const esItemsFile = join(libraryDir, 'i18n/items.es.json');
const esItems = existsSync(esItemsFile) ? readJson(esItemsFile) : {};
// Display names, by the catalog's own name. Font names stay as they are.
const esNamesFile = join(libraryDir, 'i18n/names.es.json');
const esNames = existsSync(esNamesFile) ? readJson(esNamesFile) : {};

const KNOWN = new Set(['id', 'name', 'family', 'title', 'group', 'description', 'note', 'prompt', 'piece', 'src', 'file', 'sample']);

/** One catalog entry, whatever its original spelling, in the shared item shape. */
function normaliseItem(raw, categoryPath, spanish = {}, names = {}) {
  const file = raw.src ?? raw.file ?? raw.sample ?? null;
  const asset = file ? posix.join(categoryPath, file) : null;
  const extra = Object.fromEntries(Object.entries(raw).filter(([key]) => !KNOWN.has(key)));
  const id = String(raw.id ?? raw.file);
  const name = String(raw.name ?? raw.family ?? raw.title ?? id);
  return {
    id,
    name,
    ...(names[name] ? { nameEs: names[name] } : {}),
    group: raw.group ?? null,
    description: raw.description ?? raw.note ?? raw.prompt ?? null,
    ...(spanish[id] ? { blurb: spanish[id] } : {}),
    // How a storyboard names it, for example "overlays/big-word".
    ref: raw.piece ?? null,
    // A previewable file, relative to the library root.
    asset: asset && existsSync(join(libraryDir, asset)) ? asset : null,
    ...(Object.keys(extra).length ? { extra } : {}),
  };
}

function readCategory(categoryPath, id, owner = null) {
  const file = join(libraryDir, categoryPath, 'catalog.json');
  if (!existsSync(file)) return null;
  const raw = readJson(file);
  const list = Array.isArray(raw) ? raw : (raw.items ?? raw.images ?? raw.voices ?? []);
  const spanish = (owner && es.categories[`${owner}/${id}`]) || es.categories[id];
  return {
    id,
    title: (!Array.isArray(raw) && raw.title) || id,
    ...(spanish ? { titleEs: spanish.title, blurb: spanish.blurb } : {}),
    summary: (!Array.isArray(raw) && (raw.summary ?? raw.note)) || null,
    usage: (!Array.isArray(raw) && raw.usage) || null,
    groups: (!Array.isArray(raw) && raw.groups) || [],
    items: list.map((item) => normaliseItem(item, categoryPath, esItems[`${owner ?? 'shared'}/${id}`], id === 'fonts' ? {} : esNames)),
    // Off the menu for new storyboards, still valid in old ones.
    retired: (Array.isArray(raw) ? [] : (raw.retired ?? [])).map((item) => normaliseItem(item, categoryPath)),
  };
}

function readCollection(path, slug, kind) {
  const dir = join(libraryDir, path);
  const manifestFile = join(dir, 'theme.json');
  const manifest = existsSync(manifestFile) ? readJson(manifestFile) : {};
  const rulesFile = join(dir, 'RULES.md');
  const { id: _id, title, summary, categories: _categories, ...rest } = manifest;
  return {
    slug,
    kind,
    title: title ?? slug,
    ...(es.collections[slug] ? { titleEs: es.collections[slug].title, blurb: es.collections[slug].blurb } : {}),
    summary: summary ?? null,
    extends: typeof manifest.extends === 'string' ? manifest.extends : null,
    reel: manifest.reel === true,
    // Whether the theme's own pieces draw from theme.json. Many kits carry their palette in code;
    // a custom theme over one of those changes shared pieces, fonts and frame, not the theme's own pieces.
    // A picture of the theme at work (the README's own), uploaded with the library's preview files.
    thumb: existsSync(join(sourceDir, 'docs/readme/themes', `${slug}.jpg`)) ? `_thumbs/${slug}.jpg` : null,
    recolorable: ['kit.js', 'hud.js'].some((file) => existsSync(join(dir, file)) && /theme\.json/.test(readFileSync(join(dir, file), 'utf8'))),
    manifest: rest,
    rules: existsSync(rulesFile) ? readFileSync(rulesFile, 'utf8') : null,
    categories: subdirs(dir)
      .map((name) => readCategory(posix.join(path, name), name, slug))
      .filter(Boolean),
  };
}

const themes = readJson(join(libraryDir, 'themes/index.json')).map((slug) =>
  readCollection(`themes/${slug}`, slug, 'theme'),
);
const kits = subdirs(join(libraryDir, 'ui')).map((name) => readCollection(`ui/${name}`, `ui/${name}`, 'kit'));

// Everything every theme can use: shared overlays, sounds, signature effects, voices.
const sharedCategories = [
  readCategory('_shared/common/overlays', 'overlays'),
  ...subdirs(join(libraryDir, '_shared'))
    .filter((name) => name !== 'common')
    .map((name) => readCategory(`_shared/${name}`, name)),
  readCategory('voiceover', 'voiceover'),
  presenters(),
].filter(Boolean);

/**
 * Presenters: a small character at the bottom of a script video whose mouth follows the narration
 * ("presenter": {"name": "<id>"}). The open-source folder has no catalog of its own: one item per character there.
 */
function presenters() {
  const dir = join(libraryDir, '_shared/presenters');
  const names = existsSync(dir) ? subdirs(dir).filter((name) => existsSync(join(dir, name, 'body.json'))) : [];
  if (names.length === 0) return null;
  return {
    id: 'presenters',
    title: 'Presenters',
    ...(es.categories.presenters ? { titleEs: es.categories.presenters.title, blurb: es.categories.presenters.blurb } : {}),
    summary: 'A character that talks along at the bottom of a video made from a script. Its mouth follows the narration.',
    usage: 'In the storyboard: "presenter": {"name": "<id>"}. Its "room" scales the graphics so they sit above it.',
    groups: [],
    items: names.map((name) => ({ id: name, name: name.replace(/[-_]+/g, ' ').replace(/^./, (letter) => letter.toUpperCase()), ...(esNames[name.replace(/[-_]+/g, ' ').replace(/^./, (letter) => letter.toUpperCase())] ? { nameEs: esNames[name.replace(/[-_]+/g, ' ').replace(/^./, (letter) => letter.toUpperCase())] } : {}), group: null, description: 'Talks along with the narration at the bottom of the frame.', ...(esItems['shared/presenters']?.[name] ? { blurb: esItems['shared/presenters'][name] } : {}), ref: null, asset: null })),
  };
}
const shared = {
  slug: 'shared',
  kind: 'shared',
  title: 'Shared',
  ...(es.collections.shared ? { titleEs: es.collections.shared.title, blurb: es.collections.shared.blurb } : {}),
  summary: 'Pieces, effects, sounds and voices available in every theme.',
  extends: null,
  reel: false,
  thumb: null,
  recolorable: false,
  manifest: {},
  rules: null,
  categories: sharedCategories,
};

let commit = null;
try {
  commit = execFileSync('git', ['-C', sourceDir, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
} catch {
  // Not a git checkout; the catalog simply carries no revision.
}

// Templates: reusable video structures. A short spec becomes a whole project.
const templatesDir = join(sourceDir, 'templates');
const templates = subdirs(templatesDir)
  .filter((name) => existsSync(join(templatesDir, name, 'template.json')))
  .map((name) => {
    const manifest = readJson(join(templatesDir, name, 'template.json'));
    const read = (file) => (existsSync(join(templatesDir, name, file)) ? readFileSync(join(templatesDir, name, file), 'utf8') : null);
    const example = read('example.json');
    return {
      id: manifest.id,
      title: manifest.title ?? manifest.id,
      // "storyboard": writes a storyboard to review and make. "direct": renders the video itself.
      kind: manifest.kind,
      summary: manifest.summary ?? null,
      inputs: manifest.inputs ?? {},
      uses: manifest.uses ?? null,
      example: example ? JSON.parse(example) : null,
      readme: read('README.md'),
    };
  });

// The skills: playbooks an agent follows.
//   writing  needs nothing but the conversation and the brand brief
//   video    written around the local commands; served with a map from each command to its hosted tool
//   local    runs scripts on the user's own machine with their own keys; the results are then uploaded
const SKILLS = [
  ['brand-brief', 'writing'], ['content-coach', 'writing'], ['post-writer', 'writing'], ['post-grader', 'writing'],
  ['viral-hooks', 'writing'], ['repurpose', 'writing'], ['post-scheduler', 'writing'],
  ['make-video', 'video'], ['quality-check', 'video'], ['reverse-engineer', 'video'],
  ['generate', 'local'], ['personal-brand-os', 'local'], ['setup', 'writing'],
  // One walkthrough per platform for a beginner, each running the skills above in order.
  ['automate-instagram', 'writing'], ['automate-youtube', 'writing'], ['automate-linkedin', 'writing'], ['automate-facebook', 'writing'], ['automate-twitter', 'writing'],
];
// A skill's scripts are run by the worker (the carousel renderer), not read by an agent: they are not served.
const SKIP_FILES = /^scripts\//;
// This repository's own skills/ and docs/: the open-source ones rewritten for this service. Each is used when it is
// there; a skill not ported yet is served as the open-source text, with a map from its commands to the tools.
const repoDir = resolve(here, '../../..');
const ownSkill = (id) => join(repoDir, 'skills', id, 'SKILL.md');
const ownOr = (own, upstream) => (existsSync(own) ? { file: own, ported: true } : { file: upstream, ported: false });
const TEXT_FILE = /\.(md|sh|py|mjs|js|json|txt)$/;

function skillFiles(dir, prefix = '', skip = SKIP_FILES) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return skillFiles(join(dir, entry.name), path, skip);
    if (path === 'SKILL.md' || skip?.test(path) || !TEXT_FILE.test(path)) return [];
    return [{ path, text: readFileSync(join(dir, entry.name), 'utf8') }];
  });
}

function readSkill(id, kind, file, files = [], ported = false) {
  const text = readFileSync(file, 'utf8');
  const front = /^---\n([\s\S]*?)\n---\n/.exec(text);
  const field = (name) => new RegExp(`^${name}:\\s*(.*)$`, 'm').exec(front?.[1] ?? '')?.[1]?.replace(/^"|"$/g, '') ?? null;
  return { id, kind, ported, description: field('description') ?? '', argumentHint: field('argument-hint'), body: text.slice(front?.[0].length ?? 0).trim(), files };
}

const skills = [
  ...SKILLS.filter(([id]) => existsSync(ownSkill(id)) || existsSync(join(sourceDir, 'skills', id, 'SKILL.md'))).map(([id, kind]) =>
    existsSync(ownSkill(id))
      ? readSkill(id, kind, ownSkill(id), skillFiles(join(repoDir, 'skills', id)), true)
      : readSkill(id, kind, join(sourceDir, 'skills', id, 'SKILL.md'), skillFiles(join(sourceDir, 'skills', id))),
  ),
  // The repository's standing rules for making a video: the visual plan, pacing, the safe zone, approval.
  { ...(({ file, ported }) => readSkill('video-rules', 'video', file, [], ported))(ownOr(join(repoDir, 'docs/VIDEO-RULES.md'), join(sourceDir, 'AGENTS.md'))), description: 'The standing rules for making a video: the visual plan, pacing and variety, the safe zone, captions, sound, and the user’s approval. Read before writing a storyboard.' },
  // How a theme and its pieces are built: the piece contract, categories, what the kit provides.
  { ...(({ file, ported }) => readSkill('building-a-theme', 'video', file, [], ported))(ownOr(join(repoDir, 'docs/BUILDING-A-THEME.md'), join(libraryDir, 'themes/BUILDING-A-THEME.md'))), description: 'How a theme and its pieces are built: the piece contract (meta, defaults, mount, seek), each category, fonts, effects and transitions. Read before writing a piece or a shader.' },
  // The storyboard, plan and piece formats in full.
  { ...(({ file, ported }) => readSkill('reference', 'video', file, [], ported))(ownOr(join(repoDir, 'docs/REFERENCE.md'), join(sourceDir, 'docs/REFERENCE.md'))), description: 'The reference for the storyboard and plan formats, every key a shot or footage storyboard takes, layouts, captions, sounds and effects.' },
];

const catalog = {
  source: { commit },
  safeZone: readJson(join(libraryDir, '_shared/safe-zone.json')),
  collections: [...themes, ...kits, shared],
  templates,
  skills,
};

const out = join(here, '../src/catalog.gen.json');
writeFileSync(out, `${JSON.stringify(catalog)}\n`);

const items = catalog.collections.flatMap((c) => c.categories.flatMap((category) => category.items));
console.log(
  `Wrote ${out}\n  ${themes.length} themes, ${kits.length} kits, ${sharedCategories.length} shared categories, ` +
    `${templates.length} templates, ${skills.length} skills, ${items.length} items (${items.filter((item) => item.asset).length} with a preview file)`,
);
