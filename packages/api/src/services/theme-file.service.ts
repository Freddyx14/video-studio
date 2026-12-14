import type { ThemeFile } from '@contentskills/api-schema';
import { isUniqueViolation, json, type Db, type ThemeFilesTable } from '@contentskills/db';
import { PIECE_CATEGORIES, type CatalogIndex } from '@contentskills/library';
import type { ObjectStorage, UploadTarget } from '@contentskills/storage';
import type { Selectable } from 'kysely';
import { readCaptionStyles, type CaptionStyleEntry } from '../lib/caption-styles';

export const MAX_THEME_FILES = 40;
const MAX_FONT_BYTES = 8 * 1024 * 1024;
const MAX_PIECE_BYTES = 300 * 1024;

export interface ThemeFileInput {
  kind: 'font' | 'piece' | 'art';
  category?: string;
  itemId: string;
  name: string;
  description?: string;
  fileName: string;
  weights?: number[];
}

export interface CodeInput {
  kind: 'piece' | 'shader' | 'kit' | 'captions' | 'lottie' | 'effects' | 'transitions';
  category?: string;
  /** For Python effects and transitions: the names the file defines. */
  items?: { id: string; name?: string; description?: string }[];
  itemId: string;
  name: string;
  description?: string;
  code: string;
}

const MAX_SHADER_BYTES = 40 * 1024;
const MAX_LOTTIE_BYTES = 600 * 1024;
/** The kinds that are one file of the theme, not an item with an id of its own: where each is kept. */
const SINGLE: Record<string, { category: string; itemId: string; file: string }> = { kit: { category: 'kit', itemId: 'kit', file: 'kit.js' }, captions: { category: 'captions', itemId: 'styles', file: 'styles.js' },
  effects: { category: 'effects', itemId: 'theme_effects', file: 'theme_effects.py' },
  transitions: { category: 'transitions', itemId: 'theme_transitions', file: 'theme_transitions.py' },
};

/** What is wrong with a piece or shader's source, or null. A first look; the render is the real test. */
export function codeProblem(kind: CodeInput['kind'], code: string): string | null {
  if (kind === 'kit' || kind === 'captions') {
    if (Buffer.byteLength(code) > MAX_PIECE_BYTES) return 'This file can be up to 300 KB.';
    // Whether caption styles export their list is for the reader to say (readCaptionStyles): it knows every way to write it.
    if (kind === 'kit' && !/\bexport\b/.test(code)) return 'A kit exports what the theme’s pieces import from it (colours, type and drawing helpers).';
    return null;
  }
  if (kind === 'effects' || kind === 'transitions') {
    if (Buffer.byteLength(code) > MAX_PIECE_BYTES) return 'This file can be up to 300 KB.';
    if (kind === 'effects' && !/^EFFECTS\s*=/m.test(code)) return 'An effects file defines: EFFECTS = {"name": fn(img, progress, amount, frame, seed) -> img}';
    if (kind === 'transitions' && !/^(PALETTE|PIXEL|VERTEX)\s*=/m.test(code)) return 'A transitions file defines PALETTE (its colours), and PIXEL = {"name": fragment GLSL} or VERTEX = {"name": mesh spec} for transitions of its own.';
    return null;
  }
  if (kind === 'lottie') {
    if (Buffer.byteLength(code) > MAX_LOTTIE_BYTES) return 'An animation can be up to 600 KB.';
    try {
      const data = JSON.parse(code) as { fr?: unknown; ip?: unknown; op?: unknown; layers?: unknown };
      // What the loader reads: the frame rate and the first and last frame.
      if (typeof data.fr !== 'number' || typeof data.ip !== 'number' || typeof data.op !== 'number' || !(data.op > data.ip) || !Array.isArray(data.layers)) return 'A Lottie animation has "fr" (frames per second), "ip" and "op" (first and last frame) and "layers".';
    } catch {
      return 'A Lottie animation is JSON, as exported from After Effects or written by hand.';
    }
    return null;
  }
  if (kind === 'piece') {
    if (Buffer.byteLength(code) > MAX_PIECE_BYTES) return 'A piece can be up to 300 KB.';
    if (!/export\s+(?:async\s+)?function\s+mount\b|export\s+(?:const|let)\s+mount\b/.test(code)) return 'A piece exports mount(el, props), which returns {seek(t)}.';
    if (!/export\s+(?:const|let)\s+meta\b/.test(code)) return 'A piece exports meta, for example: export const meta = {duration: 4};';
    return null;
  }
  if (Buffer.byteLength(code) > MAX_SHADER_BYTES) return 'A shader can be up to 40 KB.';
  if (!/\bvec3\s+transition\s*\(\s*vec2\s+\w+\s*\)/.test(code)) return 'A shader transition defines: vec3 transition(vec2 uv) { … }';
  // The engine supplies the version, the uniforms and main(); a shader that brings its own would not compile with them.
  if (/^\s*#\s*(version|extension|include)\b/m.test(code)) return 'Leave out #version, #extension and #include: the engine supplies the header.';
  if (/\bvoid\s+main\s*\(/.test(code)) return 'Leave out main(): the engine calls transition(uv) for every pixel.';
  return null;
}

export type ThemeFileResult =
  | { t: 'ok'; file: ThemeFile; upload: UploadTarget }
  | { t: 'theme_not_found' }
  | { t: 'code_disabled' }
  | { t: 'invalid'; message: string }
  | { t: 'taken' }
  | { t: 'limit_reached' };

export interface ThemeFileService {
  readonly codeAllowed: boolean;
  /** Adds or replaces a piece or shader from its source text. */
  saveCode(userId: string, slug: string, input: CodeInput): Promise<{ t: 'ok'; file: ThemeFile } | { t: 'theme_not_found' } | { t: 'code_disabled' } | { t: 'invalid'; message: string } | { t: 'limit_reached' }>;
  list(userId: string, slug: string): Promise<ThemeFile[] | null>;
  add(userId: string, slug: string, input: ThemeFileInput): Promise<ThemeFileResult>;
  complete(userId: string, slug: string, id: string): Promise<ThemeFile | 'not_found' | 'not_uploaded' | 'too_large'>;
  delete(userId: string, slug: string, id: string): Promise<boolean>;
  /** The source of one of the theme's own text files (a piece, shader, kit, caption styles, animation); null for a font or picture. */
  readCode(userId: string, slug: string, id: string): Promise<{ file: ThemeFile; code: string } | null>;
  /** Removes every stored object of a theme, before the theme itself is deleted. */
  removeAll(userId: string, slug: string): Promise<void>;
}

const toFile = (row: Selectable<ThemeFilesTable>): ThemeFile => ({
  id: row.id,
  kind: row.kind,
  category: row.category,
  itemId: row.item_id,
  name: row.name,
  description: row.description,
  fileName: row.file_name,
  bytes: row.bytes === null ? null : Number(row.bytes),
  status: row.status,
  ...(Array.isArray(row.meta?.items) ? { defines: (row.meta.items as { id: string }[]).map((item) => item.id) } : {}),
});

/**
 * Fonts and pieces a user adds to their own theme. A piece is code the renderer
 * runs, so pieces are accepted only where the operator has switched them on
 * (and runs the renderer somewhere that is safe for other people's code).
 */
export function makeThemeFileService(deps: { db: Db; storage: ObjectStorage; catalog: CatalogIndex; allowCode: boolean; allowPython?: boolean }): ThemeFileService {
  const { db, storage } = deps;
  const themeOf = (userId: string, slug: string) => db.selectFrom('themes').select(['id', 'extends']).where('owner_id', '=', userId).where('slug', '=', slug).executeTakeFirst();
  const fileOf = async (userId: string, slug: string, id: string) => {
    const theme = await themeOf(userId, slug);
    return theme ? ((await db.selectFrom('theme_files').selectAll().where('theme_id', '=', theme.id).where('id', '=', id).executeTakeFirst()) ?? null) : null;
  };

  /** A built-in theme's caption styles, for a file that takes them in (`...parent`). */
  const stylesOfTheme = (slug: string): CaptionStyleEntry[] | undefined =>
    deps.catalog
      .get(slug)
      ?.categories.find((category) => category.id === 'captions')
      ?.items.map(({ id, name, description, extra }) => ({ id, name, ...(description ? { description } : {}), ...(extra?.backed === true ? { backed: true as const } : {}) }));

  return {
    codeAllowed: deps.allowCode,

    async saveCode(userId, slug, input) {
      if (!deps.allowCode) return { t: 'code_disabled' };
      const isPython = input.kind === 'effects' || input.kind === 'transitions';
      // Python runs inside the process that makes the video, with its files and its network: only where that is the
      // user's own computer, or a service that runs every job in isolation.
      if (isPython && deps.allowPython !== true) {
        return { t: 'invalid', message: 'Python effects and transitions in your own theme are switched off on this service, because they run on the machine that makes the video. They work when ContentSkills runs on your own computer; here, use a shader transition (GLSL) or a piece.' };
      }
      // So do a theme's caption styles: the pipeline imports the file itself, to learn which phrase is on screen.
      if (input.kind === 'captions' && deps.allowPython !== true) {
        return { t: 'invalid', message: 'Caption styles of your own are switched off on this service, because the file runs on the machine that makes the video, not only in the browser. They work when ContentSkills runs on your own computer; here, use one of the theme’s caption styles ("captions": "<id>", see contentskills_list_library_items), or build your theme on one whose captions suit it.' };
      }
      if (input.kind === 'effects' && !(input.items ?? []).length) return { t: 'invalid', message: 'List every effect the file defines in "items": [{"id": "ink_wash", "name": "Ink wash", "description": "…"}], with the ids used as keys of EFFECTS.' };
      if (isPython) {
        // A first look only: the name must at least be written in the file, as a key of the dictionary that defines it.
        const missing = (input.items ?? []).find((item) => !input.code.includes(`"${item.id}"`) && !input.code.includes(`'${item.id}'`));
        if (missing) return { t: 'invalid', message: `"${missing.id}" is in "items" but is not named in the file. The ids are the keys of ${input.kind === 'effects' ? 'EFFECTS' : 'PIXEL or VERTEX'}.` };
      }
      const isPiece = input.kind === 'piece';
      const single = SINGLE[input.kind];
      if (single) input = { ...input, itemId: single.itemId };
      const category = single ? single.category : input.kind === 'lottie' ? 'lottie' : isPiece ? input.category : 'transitions';
      if (!category || (isPiece && !(PIECE_CATEGORIES as readonly string[]).includes(category))) {
        return { t: 'invalid', message: `A piece needs a "category", one of: ${PIECE_CATEGORIES.join(', ')}.` };
      }
      if (single ? false : input.kind === 'shader' ? !/^[a-z][a-z0-9_]*$/.test(input.itemId) : !/^[a-z0-9][a-z0-9-]*$/.test(input.itemId)) {
        return { t: 'invalid', message: input.kind === 'shader' ? 'A shader id uses lowercase letters, digits and underscores, and starts with a letter.' : 'An id uses lowercase letters, digits and hyphens.' };
      }
      if (!input.name.trim()) return { t: 'invalid', message: 'Give it a name.' };
      const problem = codeProblem(input.kind, input.code);
      if (problem) return { t: 'invalid', message: problem };
      const theme = await themeOf(userId, slug);
      if (!theme) return { t: 'theme_not_found' };
      // The names the file defines, kept beside it so the checks know them without running it. Python lists its own;
      // caption styles are read from the text, beside the theme this one is made from: a style that keeps one of its
      // ids keeps what its catalog says of it.
      let items: { id: string }[] | null = isPython ? (input.items ?? []) : null;
      if (input.kind === 'captions') {
        const read = readCaptionStyles(input.code, stylesOfTheme, theme.extends);
        if (read.t === 'invalid') return read;
        items = read.items;
      }

      const existing = await db.selectFrom('theme_files').select(['id', 'kind']).where('theme_id', '=', theme.id).where('category', '=', category).where('item_id', '=', input.itemId).executeTakeFirst();
      if (existing && existing.kind !== input.kind) return { t: 'invalid', message: 'This theme already has another kind of item with that id.' };
      if (!existing) {
        const count = await db.selectFrom('theme_files').select((eb) => eb.fn.countAll<string>().as('n')).where('theme_id', '=', theme.id).executeTakeFirstOrThrow();
        if (Number(count.n) >= MAX_THEME_FILES) return { t: 'limit_reached' };
      }
      const fileName = single ? single.file : `${input.itemId}.${input.kind === 'lottie' ? 'json' : isPiece ? 'js' : 'glsl'}`;
      const key = `users/${userId}/themes/${theme.id}/${category}/${fileName}`;
      await storage.putText(key, input.code, input.kind === 'lottie' ? 'application/json' : input.kind === 'shader' || isPython ? 'text/plain' : 'text/javascript');
      const values = { name: input.name.trim(), description: input.description?.trim() || null, bytes: Buffer.byteLength(input.code), status: 'ready' as const, ...(items ? { meta: json({ items }) } : {}) };
      const row = existing
        ? await db.updateTable('theme_files').set(values).where('id', '=', existing.id).returningAll().executeTakeFirstOrThrow()
        : await db.insertInto('theme_files').values({ ...values, theme_id: theme.id, owner_id: userId, kind: input.kind, category, item_id: input.itemId, file_name: fileName, storage_key: key }).returningAll().executeTakeFirstOrThrow();
      return { t: 'ok', file: toFile(row) };
    },

    async list(userId, slug) {
      const theme = await themeOf(userId, slug);
      if (!theme) return null;
      return (await db.selectFrom('theme_files').selectAll().where('theme_id', '=', theme.id).orderBy('created_at').execute()).map(toFile);
    },

    async add(userId, slug, input) {
      const isPiece = input.kind === 'piece';
      if (isPiece && !deps.allowCode) return { t: 'code_disabled' };
      const isArt = input.kind === 'art';
      const wanted = isPiece ? /\.js$/ : isArt ? /\.(png|jpe?g|webp)$/i : /\.(ttf|otf|woff2)$/i;
      if (!wanted.test(input.fileName)) {
        return { t: 'invalid', message: isPiece ? 'A piece is a .js file.' : isArt ? 'Art is a .png, .jpg or .webp picture.' : 'A font is a .ttf, .otf or .woff2 file.' };
      }
      const category = isPiece ? input.category : isArt ? 'art' : 'fonts';
      if (!category || (isPiece && !(PIECE_CATEGORIES as readonly string[]).includes(category))) {
        return { t: 'invalid', message: `A piece needs a "category", one of: ${PIECE_CATEGORIES.join(', ')}.` };
      }
      if (!input.name.trim()) return { t: 'invalid', message: 'Give it a name.' };
      const theme = await themeOf(userId, slug);
      if (!theme) return { t: 'theme_not_found' };
      const count = await db.selectFrom('theme_files').select((eb) => eb.fn.countAll<string>().as('n')).where('theme_id', '=', theme.id).executeTakeFirstOrThrow();
      if (Number(count.n) >= MAX_THEME_FILES) return { t: 'limit_reached' };

      // A piece is stored under its id, so the name it has in a storyboard is the file the renderer loads.
      const fileName = isPiece ? `${input.itemId}.js` : input.fileName;
      const key = `users/${userId}/themes/${theme.id}/${category}/${fileName}`;
      const extension = fileName.split('.').pop()!.toLowerCase();
      const contentType = isPiece ? 'text/javascript' : isArt ? `image/${extension === 'jpg' ? 'jpeg' : extension}` : `font/${extension}`;
      try {
        const row = await db
          .insertInto('theme_files')
          .values({
            theme_id: theme.id,
            owner_id: userId,
            kind: input.kind,
            category,
            item_id: input.itemId,
            name: input.name.trim(),
            description: input.description?.trim() || null,
            meta: json(isPiece ? {} : { family: input.name.trim(), weights: input.weights ?? [400] }),
            file_name: fileName,
            storage_key: key,
          })
          .returningAll()
          .executeTakeFirstOrThrow();
        return { t: 'ok', file: toFile(row), upload: await storage.createUploadTarget(key, contentType) };
      } catch (error) {
        if (isUniqueViolation(error)) return { t: 'taken' };
        throw error;
      }
    },

    async complete(userId, slug, id) {
      const row = await fileOf(userId, slug, id);
      if (!row) return 'not_found';
      const bytes = await storage.size(row.storage_key);
      if (bytes === null) return 'not_uploaded';
      if (bytes > (row.kind === 'piece' ? MAX_PIECE_BYTES : MAX_FONT_BYTES)) {
        // (Art has the font's limit: 8 MB.)
        await storage.remove([row.storage_key]);
        await db.deleteFrom('theme_files').where('id', '=', row.id).execute();
        return 'too_large';
      }
      return toFile(await db.updateTable('theme_files').set({ status: 'ready', bytes }).where('id', '=', row.id).returningAll().executeTakeFirstOrThrow());
    },

    async removeAll(userId, slug) {
      const theme = await themeOf(userId, slug);
      if (!theme) return;
      const rows = await db.selectFrom('theme_files').select('storage_key').where('theme_id', '=', theme.id).execute();
      if (rows.length > 0) await storage.remove(rows.map((row) => row.storage_key));
    },

    async readCode(userId, slug, id) {
      const row = await fileOf(userId, slug, id);
      if (!row || row.status !== 'ready' || row.kind === 'font' || row.kind === 'art') return null;
      const code = await storage.readText(row.storage_key);
      return code === null ? null : { file: toFile(row), code };
    },
    async delete(userId, slug, id) {
      const row = await fileOf(userId, slug, id);
      if (!row) return false;
      await storage.remove([row.storage_key]);
      await db.deleteFrom('theme_files').where('id', '=', row.id).execute();
      return true;
    },
  };
}
