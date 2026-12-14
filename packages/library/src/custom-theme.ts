import type { CatalogIndex } from './catalog';
import type { Collection, CustomTheme, CustomThemeItem, LibraryCategory, LibraryItem, ThemeManifest } from './types';

/** Categories a custom piece may join: the ones the renderer loads pieces from. */
export const PIECE_CATEGORIES = ['overlays', 'text', 'd3', 'three', 'scenes', 'panels', 'hud'] as const;

export const SLUG_PATTERN = '^[a-z0-9][a-z0-9-]{1,39}$';
const SLUG = new RegExp(SLUG_PATTERN);
const COLOR = /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const COLOR_KEY = /^[a-z][a-zA-Z0-9]{0,23}$/;
const FONT_SHORTHAND = /^[1-9]00 \d{1,3}px .{1,60}$/;

/** `look` keys that hold colours; the rest are type and shape settings. */
const LOOK_COLORS = ['surface', 'ink', 'dim', 'line', 'accent', 'accent2'] as const;
const LOOK_TEXT = ['head', 'body', 'mono', 'card'] as const;
const FRAME_KEYS = ['background', 'headingFont', 'headingColor'] as const;
const MANIFEST_KEYS = ['look', 'colors', 'frame', 'pieceFonts', 'fonts'];

/**
 * Checks a custom theme the way `check-theme` checks a theme folder, for the
 * parts a custom theme can carry. Returns problems written for a person.
 */
export function validateCustomTheme(theme: CustomTheme, catalog: CatalogIndex): string[] {
  const issues: string[] = [];

  if (!theme.title.trim()) issues.push('Give the theme a name.');

  if (!SLUG.test(theme.slug)) {
    issues.push('The id must be 2 to 40 characters: lowercase letters, digits and hyphens.');
  } else if (theme.slug === 'shared' || catalog.get(theme.slug)) {
    issues.push(`"${theme.slug}" is the id of a built-in theme. Choose another.`);
  }

  const base = catalog.get(theme.extends);
  if (!base || base.kind !== 'theme') {
    const names = catalog.all().filter((c) => c.kind === 'theme').map((c) => c.slug);
    issues.push(`A custom theme extends a built-in theme. "${theme.extends}" is not one of: ${names.join(', ')}.`);
  }

  const { look, colors, frame, pieceFonts } = theme.manifest;
  for (const key of Object.keys(theme.manifest)) {
    if (!MANIFEST_KEYS.includes(key)) issues.push(`"${key}" is not a theme setting.`);
  }

  for (const [name, value] of Object.entries(colors ?? {})) {
    if (!COLOR_KEY.test(name)) issues.push(`Colour name "${name}" must be a short word such as "accent".`);
    if (typeof value !== 'string' || !COLOR.test(value)) issues.push(`colors.${name} must be a hex colour such as #3D7BFF.`);
  }
  if (Object.keys(colors ?? {}).length > 24) issues.push('A theme holds at most 24 named colours.');

  for (const [name, value] of Object.entries(look ?? {})) {
    if ((LOOK_COLORS as readonly string[]).includes(name)) {
      if (typeof value !== 'string' || !COLOR.test(value)) issues.push(`look.${name} must be a hex colour.`);
    } else if ((LOOK_TEXT as readonly string[]).includes(name)) {
      if (typeof value !== 'string' || value.length < 1 || value.length > 60) issues.push(`look.${name} must be a short name.`);
    } else if (name === 'headWeight') {
      if (typeof value !== 'number' || value < 100 || value > 900 || value % 100 !== 0) issues.push('look.headWeight must be a font weight from 100 to 900.');
    } else if (name === 'radius') {
      if (typeof value !== 'number' || value < 0 || value > 200) issues.push('look.radius must be between 0 and 200.');
    } else {
      issues.push(`look.${name} is not a look setting.`);
    }
  }

  for (const [name, value] of Object.entries(frame ?? {})) {
    if (!(FRAME_KEYS as readonly string[]).includes(name)) issues.push(`frame.${name} is not a frame setting.`);
    else if (name === 'headingFont') {
      if (typeof value !== 'string' || value.length < 1 || value.length > 60) issues.push('frame.headingFont must be a font name.');
    } else if (typeof value !== 'string' || !COLOR.test(value)) issues.push(`frame.${name} must be a hex colour.`);
  }

  for (const [name, value] of Object.entries(theme.manifest.fonts ?? {})) {
    if (!COLOR_KEY.test(name) || typeof value !== 'string' || value.length < 1 || value.length > 60) issues.push(`fonts.${name} must be a font family name.`);
  }

  if (pieceFonts !== undefined) {
    if (!Array.isArray(pieceFonts) || pieceFonts.length > 16) issues.push('pieceFonts must be a list of at most 16 fonts.');
    else {
      for (const font of pieceFonts) {
        if (typeof font !== 'string' || !FONT_SHORTHAND.test(font)) {
          issues.push(`pieceFonts entry "${String(font)}" must look like: 800 20px "Inter Tight".`);
        }
      }
    }
  }

  return issues;
}

const mergeRecord = <T>(base: Record<string, T> | undefined, own: Record<string, T> | undefined) =>
  base || own ? { ...base, ...own } : undefined;

/**
 * The theme's own captions/styles.js takes the place of its parent's, so the styles it defines (read from its text when
 * it was saved, and kept in meta.items) take the place of the parent's list. One saved before they were kept changes nothing.
 */
function withOwnCaptions(categories: LibraryCategory[], own: CustomThemeItem): LibraryCategory[] {
  const defined = Array.isArray(own.meta.items) ? (own.meta.items as { id: string; name?: string; description?: string; backed?: boolean }[]) : [];
  if (defined.length === 0) return categories;
  const items = defined.map(
    (style): LibraryItem => ({
      id: style.id,
      name: style.name ?? style.id,
      group: 'Yours',
      description: style.description ?? null,
      ref: null,
      asset: null,
      ...(style.backed ? { extra: { backed: true } } : {}),
    }),
  );
  const parent = categories.find((category) => category.id === 'captions');
  const next: LibraryCategory = { ...(parent ?? { id: 'captions', title: 'Captions', summary: null, usage: null }), groups: ['Yours'], items, retired: [] };
  return parent ? categories.map((category) => (category === parent ? next : category)) : [...categories, next];
}

/**
 * The theme as it renders: the parent's pieces and catalogs, with the custom
 * palette, type and frame laid over the parent's.
 */
export function resolveCustomTheme(theme: CustomTheme, base: Collection): Collection {
  const manifest: ThemeManifest = { ...base.manifest };
  const look = mergeRecord(base.manifest.look, theme.manifest.look);
  const colors = mergeRecord(base.manifest.colors, theme.manifest.colors);
  const frame = mergeRecord(base.manifest.frame, theme.manifest.frame);
  if (look) manifest.look = look;
  if (colors) manifest.colors = colors;
  if (frame) manifest.frame = frame;
  if (theme.manifest.pieceFonts) manifest.pieceFonts = theme.manifest.pieceFonts;
  const fonts = mergeRecord(base.manifest.fonts, theme.manifest.fonts);
  if (fonts) manifest.fonts = fonts;

  // The theme's own fonts and pieces join the parent's categories; one of the same name wins.
  let categories = base.categories;
  // A Python effects or transitions file stands for every name it defines (kept in meta.items when it was saved).
  const owned = (theme.items ?? []).flatMap((own) =>
    own.kind === 'effects' || own.kind === 'transitions'
      ? (Array.isArray(own.meta.items) ? (own.meta.items as { id: string; name?: string; description?: string }[]) : []).map((item) => ({
          ...own,
          kind: 'shader' as const,
          id: item.id,
          name: item.name ?? item.id.replace(/_/g, ' '),
          description: item.description ?? null,
          meta: {},
        }))
      : [own],
  );
  for (const own of owned) {
    // A kit and art are files of the theme, not items of a category.
    if (own.kind === 'kit' || own.kind === 'art') continue;
    if (own.kind === 'captions') {
      categories = withOwnCaptions(categories, own);
      continue;
    }
    const item: LibraryItem = {
      id: own.id,
      name: own.name,
      group: 'Yours',
      description: own.description,
      // How a storyboard names it: a piece by category and id, an animation as lottie/<id>.
      ref: own.kind === 'piece' ? `${own.category}/${own.id}` : own.kind === 'lottie' ? `lottie/${own.id}` : null,
      asset: null,
      ...(Object.keys(own.meta).length ? { extra: own.meta } : {}),
    };
    const existing = categories.find((category) => category.id === own.category);
    const next: LibraryCategory = existing
      ? { ...existing, items: [item, ...existing.items.filter((other) => other.id !== own.id)] }
      : { id: own.category, title: own.category, summary: null, usage: null, groups: ['Yours'], items: [item], retired: [] };
    categories = existing ? categories.map((category) => (category === existing ? next : category)) : [...categories, next];
  }

  return {
    ...base,
    slug: theme.slug,
    kind: 'theme',
    title: theme.title,
    titleEs: undefined,
    blurb: theme.summary ? undefined : base.blurb,
    summary: theme.summary ?? base.summary,
    extends: base.slug,
    manifest,
    categories,
  };
}
