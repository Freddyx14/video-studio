// A user's own theme holds files of several kinds. Where each sits in the theme's folder is decided here, once,
// for the worker (which lays the folder out for a job) and the preview service (which serves it to the browser).
/** A theme's own file, as the database keeps it. */
export interface OwnThemeFile {
  kind: CustomThemeFileKind;
  category: string;
  item_id: string;
  file_name: string;
  name: string;
  description?: string | null;
  meta?: Record<string, unknown>;
}
export type CustomThemeFileKind = 'font' | 'piece' | 'shader' | 'kit' | 'captions' | 'lottie' | 'art' | 'effects' | 'transitions';

/**
 * The kinds that run inside the pipeline's own process, not in the browser's sandbox or on the GPU: the Python
 * (effects, transitions), and the caption styles, which the pipeline imports itself to learn which phrase is on
 * screen (pipeline/cache.mjs). Kept and written out only where that is allowed (ALLOW_THEME_PYTHON).
 */
export const IN_PROCESS_THEME_KINDS: readonly CustomThemeFileKind[] = ['effects', 'transitions', 'captions'];

/** Where the renderer looks for a custom theme's own file, inside the theme's folder. */
export function themeFilePath(file: Pick<OwnThemeFile, 'kind' | 'category' | 'item_id' | 'file_name'>, shaderDir = 'custom'): string {
  switch (file.kind) {
    case 'font':
      return `fonts/files/${file.file_name}`;
    case 'shader':
      return `${file.category}/${shaderDir}/${file.item_id}.glsl`;
    case 'piece':
      return `${file.category}/pieces/${file.item_id}.js`;
    case 'kit':
      return 'kit.js';
    case 'captions':
      return 'captions/styles.js';
    case 'lottie':
      return `lottie/animations/${file.item_id}.json`;
    case 'art':
      return `art/${file.file_name}`;
    case 'effects':
      return 'effects/theme_effects.py';
    case 'transitions':
      return 'transitions/theme_transitions.py';
  }
}

/** Its entry in that category's catalog.json, for the kinds a catalog lists; null for the others. */
export function themeFileEntry(file: OwnThemeFile): Record<string, unknown> | null {
  switch (file.kind) {
    case 'font':
      return { id: file.item_id, family: (file.meta?.family as string | undefined) ?? file.name, file: `files/${file.file_name}`, group: 'Yours', weights: file.meta?.weights ?? [400] };
    case 'shader':
      return { id: file.item_id, name: file.name, group: 'Yours', description: file.description ?? '' };
    case 'piece':
      return { id: file.item_id, name: file.name, group: 'Yours', piece: `${file.category}/${file.item_id}`, description: file.description ?? '' };
    case 'lottie':
      return { id: file.item_id, name: file.name, group: 'Yours', piece: `lottie/${file.item_id}`, description: file.description ?? '' };
    case 'kit':
    case 'captions':
    case 'art':
    case 'effects':
    case 'transitions':
      return null;
  }
}

/**
 * Every catalog entry a file stands for. Most files are one item; a theme's caption styles and its Python effects or
 * transitions file define several, named in `meta.items` when it was saved.
 */
export function themeFileEntries(file: OwnThemeFile): Record<string, unknown>[] {
  if (file.kind === 'captions') {
    const items = Array.isArray(file.meta?.items) ? (file.meta.items as { id?: unknown; name?: unknown; description?: unknown; backed?: unknown }[]) : [];
    return items
      .filter((item) => typeof item.id === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(item.id))
      .map((item) => ({
        id: item.id,
        name: typeof item.name === 'string' ? item.name : item.id,
        group: 'Yours',
        description: typeof item.description === 'string' ? item.description : '',
        ...(item.backed === true ? { backed: true } : {}),
      }));
  }
  if (file.kind === 'effects' || file.kind === 'transitions') {
    const items = Array.isArray(file.meta?.items) ? (file.meta.items as { id?: unknown; name?: unknown; description?: unknown }[]) : [];
    return items
      .filter((item) => typeof item.id === 'string' && /^[a-z][a-z0-9_]{0,39}$/.test(item.id))
      .map((item) => ({ id: item.id, name: typeof item.name === 'string' ? item.name : String(item.id).replace(/_/g, ' '), group: 'Yours', description: typeof item.description === 'string' ? item.description : '' }));
  }
  const entry = themeFileEntry(file);
  return entry ? [entry] : [];
}

/**
 * A category's catalog with a theme's own file laid over the parent's. An entry takes the place of the parent's of the
 * same name; caption styles take the place of the whole list, as captions/styles.js takes the place of the parent's
 * file. A file that names no entry (a kit, or caption styles saved before their names were kept) changes nothing.
 */
export function layOverCatalog<T extends { items?: Record<string, unknown>[]; retired?: unknown }>(catalog: T, file: OwnThemeFile): T {
  const entries = themeFileEntries(file);
  if (entries.length === 0) return catalog;
  if (file.kind === 'captions') return { ...catalog, items: entries, retired: [] };
  return { ...catalog, items: [...(catalog.items ?? []).filter((item) => !entries.some((entry) => entry.id === item.id)), ...entries] };
}

/** The most a file of each kind may weigh, in bytes. */
export const THEME_FILE_LIMITS: Record<CustomThemeFileKind, number> = { font: 8 * 1024 * 1024, art: 8 * 1024 * 1024, piece: 300 * 1024, kit: 300 * 1024, captions: 300 * 1024, lottie: 600 * 1024, shader: 40 * 1024, effects: 300 * 1024, transitions: 300 * 1024 };
