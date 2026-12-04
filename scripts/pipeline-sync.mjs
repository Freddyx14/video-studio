// npm run pipeline:sync
// Fills .pipeline/ (the folder the render worker and the previews run the pipeline in) from this repository's own
// folders: library/, pipeline/, templates/, examples/, settings/, style/, dashboard/, docs/readme/ and the carousel
// script. Only files that changed are copied, so it is quick to run again; `npm start` and `npm run dev` run it
// themselves. What setup installed there (.tools) and what jobs leave (projects, the frame cache) are not touched.
//
// Why a copy and not the folders themselves: a job writes a user's private theme, their music and their style into
// the pipeline's folders for the time it runs, and the worker sweeps them out again. None of that may ever land in,
// or be swept from, the files this repository tracks.
import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Copied whole. */
const COPIED = ['library', 'pipeline', 'templates', 'examples', 'settings', 'style', 'dashboard', 'docs/readme', 'skills/personal-brand-os/scripts'];
/** Read only and large: linked, not copied. */
const LINKED = ['gallery'];
/** Where a file that is gone from this repository is also removed from the copy (a deleted or renamed theme, piece or template). Not pipeline/: its scripts keep caches of their own there. */
const PRUNED = ['library/themes', 'templates'];
/** Never copied, never removed: what the pipeline or a job makes for itself. */
const LOCAL = /(^|[\\/])(__pycache__|\.DS_Store|node_modules|\.tools)$|\.py[cod]$/;
const OWN = new Set(['settings/user.json', 'style/profile.json', 'style/references']);

/**
 * Brings .pipeline/ in line with this repository. Returns how many files were copied and removed.
 * @param {{ target?: string }} [options]
 */
export function syncPipeline(options = {}) {
  const target = resolve(options.target ?? process.env.PIPELINE_DIR ?? join(root, '.pipeline'));
  if (!existsSync(join(root, 'pipeline/make.mjs'))) throw new Error(`This is not the ContentSkills repository: ${join(root, 'pipeline/make.mjs')} is missing.`);
  let copied = 0;
  let removed = 0;

  const copyTree = (relative, prune) => {
    const from = join(root, relative);
    const to = join(target, relative);
    mkdirSync(to, { recursive: true });
    const names = new Set();
    for (const entry of readdirSync(from, { withFileTypes: true })) {
      const path = `${relative}/${entry.name}`;
      if (LOCAL.test(entry.name) || OWN.has(path)) continue;
      names.add(entry.name);
      if (entry.isDirectory()) {
        copyTree(path, prune);
        continue;
      }
      if (!entry.isFile()) continue;
      const source = statSync(join(from, entry.name));
      const existing = existsSync(join(to, entry.name)) ? statSync(join(to, entry.name)) : null;
      // The copy keeps the source's time, so an unchanged file is recognised by its size and time.
      if (existing && existing.isFile() && existing.size === source.size && Math.abs(existing.mtimeMs - source.mtimeMs) < 2000) continue;
      if (existing && !existing.isFile()) rmSync(join(to, entry.name), { recursive: true, force: true });
      copyFileSync(join(from, entry.name), join(to, entry.name));
      utimesSync(join(to, entry.name), source.atime, source.mtime);
      copied += 1;
    }
    if (!prune) return;
    for (const entry of readdirSync(to, { withFileTypes: true })) {
      if (names.has(entry.name) || LOCAL.test(entry.name) || OWN.has(`${relative}/${entry.name}`)) continue;
      // A theme folder that is not this repository's is a private theme a job is running with right now. It is the
      // worker's to remove (it sweeps before every job, by library/themes/index.json), never this script's.
      if (relative === 'library/themes' && entry.isDirectory()) continue;
      rmSync(join(to, entry.name), { recursive: true, force: true });
      removed += 1;
    }
  };

  mkdirSync(target, { recursive: true });
  for (const relative of COPIED) {
    if (!existsSync(join(root, relative))) continue;
    copyTree(relative, PRUNED.some((dir) => relative === dir || relative.startsWith(`${dir}/`)));
  }
  // A pruned folder inside a copied one (library/themes inside library).
  for (const relative of PRUNED) {
    if (COPIED.includes(relative) || !existsSync(join(root, relative))) continue;
    const prune = (dir) => {
      const names = new Set(readdirSync(join(root, dir)));
      for (const entry of readdirSync(join(target, dir), { withFileTypes: true })) {
        if (LOCAL.test(entry.name)) continue;
        if (!names.has(entry.name)) {
          // See above: a theme folder of a running job is left alone.
          if (dir === 'library/themes' && entry.isDirectory()) continue;
          rmSync(join(target, dir, entry.name), { recursive: true, force: true });
          removed += 1;
        } else if (entry.isDirectory()) prune(`${dir}/${entry.name}`);
      }
    };
    prune(relative);
  }
  for (const relative of LINKED) {
    const to = join(target, relative);
    if (!existsSync(join(root, relative))) continue;
    let link = null;
    try {
      link = lstatSync(to);
    } catch {
      // Not there yet.
    }
    if (link?.isSymbolicLink()) continue;
    if (link) rmSync(to, { recursive: true, force: true });
    // A junction on Windows needs no special rights; elsewhere this is an ordinary link.
    symlinkSync(join(root, relative), to, 'junction');
  }
  // The pipeline's scripts are ES modules: the folder they run in says so.
  if (!existsSync(join(target, 'package.json')) || options.target === undefined) {
    writeFileSync(join(target, 'package.json'), `${JSON.stringify({ name: 'contentskills-pipeline', private: true, type: 'module' }, null, 2)}\n`);
  }
  return { target, copied, removed };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const started = Date.now();
  const { target, copied, removed } = syncPipeline();
  console.log(`${target} is up to date: ${copied} file${copied === 1 ? '' : 's'} copied, ${removed} removed (${((Date.now() - started) / 1000).toFixed(1)} s).`);
  if (copied + removed > 0) console.log('If the library changed: npm run library:build   (and npm run engine:sync after a change to pipeline/timeline.js or sections.js)');
}
