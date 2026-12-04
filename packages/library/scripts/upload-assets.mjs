// Uploads the built-in library's preview files (clips, sounds, fonts, samples)
// to the public `library` storage bucket of the database project, so the web
// app can play them. Safe to run again: unchanged files are skipped.
//
//   npm run library:upload
import { createClient } from '@supabase/supabase-js';
import { existsSync, readFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const here = import.meta.dirname;
const rootEnv = resolve(here, '../../../.env');
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const { SUPABASE_DB_URL, SUPABASE_DB_SECRET_KEY } = process.env;
if (!SUPABASE_DB_URL || !SUPABASE_DB_SECRET_KEY) {
  console.error('Set SUPABASE_DB_URL and SUPABASE_DB_SECRET_KEY in .env first.');
  process.exit(1);
}
const libraryDir = join(resolve(process.env.CONTENTSKILLS_DIR ?? join(here, '../../..')), 'library');

const TYPES = {
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.wav': 'audio/wav', '.mp3': 'audio/mpeg',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
  '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.json': 'application/json',
};

const catalog = JSON.parse(readFileSync(join(here, '../src/catalog.gen.json'), 'utf8'));
const assets = [...new Set(
  catalog.collections.flatMap((c) => c.categories.flatMap((category) => category.items.map((item) => item.asset))).filter(Boolean),
)];

// Theme pictures come from the README's folder and are kept under _thumbs/.
const thumbs = new Map(catalog.collections.filter((c) => c.thumb).map((c) => [c.thumb, join(libraryDir, '../docs/readme/themes', c.thumb.replace('_thumbs/', ''))]));
assets.push(...thumbs.keys());

const bucket = createClient(SUPABASE_DB_URL, SUPABASE_DB_SECRET_KEY, { auth: { persistSession: false } }).storage.from('library');

/** What is already there, by path and size, so a second run uploads only changes. */
async function existing(prefix = '', found = new Map()) {
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await bucket.list(prefix, { limit: 1000, offset });
    if (error) throw new Error(`Could not list the bucket: ${error.message}`);
    for (const entry of data) {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.id === null) await existing(path, found);
      else found.set(path, entry.metadata?.size);
    }
    if (data.length < 1000) return found;
  }
}

const have = await existing();
let uploaded = 0;
let skipped = 0;
const failed = [];
const queue = [...assets];

async function worker() {
  for (let asset = queue.pop(); asset; asset = queue.pop()) {
    const file = thumbs.get(asset) ?? join(libraryDir, asset);
    try {
      const { size } = await stat(file);
      if (have.get(asset) === size) {
        skipped += 1;
        continue;
      }
      const { error } = await bucket.upload(asset, await readFile(file), {
        contentType: TYPES[extname(asset).toLowerCase()] ?? 'application/octet-stream',
        cacheControl: '31536000',
        upsert: true,
      });
      if (error) throw new Error(error.message);
      uploaded += 1;
      if (uploaded % 100 === 0) console.log(`  ${uploaded} uploaded…`);
    } catch (error) {
      failed.push(`${asset}: ${error.message}`);
    }
  }
}
await Promise.all(Array.from({ length: 8 }, worker));

console.log(`${uploaded} uploaded, ${skipped} already there, ${failed.length} failed (of ${assets.length}).`);
if (failed.length > 0) {
  console.error(failed.slice(0, 20).join('\n'));
  process.exit(1);
}
console.log(`Set LIBRARY_ASSETS_URL=${SUPABASE_DB_URL.replace(/\/+$/, '')}/storage/v1/object/public/library`);
