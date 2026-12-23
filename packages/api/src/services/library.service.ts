import type { LibraryItem, Template, ThemeDetail, ThemeSummary } from '@contentskills/api-schema';
import {
  resolveCustomTheme,
  validateCustomTheme,
  type CatalogIndex,
  type Collection,
  type CustomTheme,
  type LibraryCategory,
  type ThemeManifest,
} from '@contentskills/library';
import type { ThemeStore } from './theme-store';

export const MAX_CUSTOM_THEMES = 50;

type CategorySummary = ThemeDetail['categories'][number];

type SkillSummary = { id: string; kind: 'writing' | 'video' | 'local'; ported: boolean; description: string; argumentHint: string | null };

export type ThemeWriteResult =
  | { t: 'ok'; theme: ThemeDetail }
  | { t: 'invalid'; issues: string[] }
  | { t: 'slug_taken' }
  | { t: 'limit_reached' }
  | { t: 'not_found' }
  | { t: 'builtin' };

export interface LibraryService {
  listThemes(userId: string): Promise<ThemeSummary[]>;
  listTemplates(): Template[];
  listSkills(): SkillSummary[];
  getSkill(id: string): (SkillSummary & { body: string; files: { path: string; bytes: number }[] }) | null;
  getSkillFile(id: string, path: string): { path: string; text: string } | null;
  getTheme(userId: string, slug: string): Promise<ThemeDetail | null>;
  listItems(userId: string, slug: string, category: string, search?: string): Promise<{ category: CategorySummary; items: LibraryItem[] } | null>;
  createTheme(userId: string, input: { slug: string; extends: string; title: string; summary?: string | null; manifest?: ThemeManifest }): Promise<ThemeWriteResult>;
  updateTheme(userId: string, slug: string, changes: { title?: string; summary?: string | null; manifest?: ThemeManifest }): Promise<ThemeWriteResult>;
  deleteTheme(userId: string, slug: string): Promise<'ok' | 'not_found' | 'builtin'>;
  /** Themes as this user sees them, by the name a storyboard uses. */
  themesFor(userId: string): Promise<(slug: string) => Collection | undefined>;
}

const categorySummary = (category: LibraryCategory): CategorySummary => ({
  id: category.id,
  title: category.title,
  ...(category.titleEs ? { titleEs: category.titleEs, blurb: category.blurb } : {}),
  summary: category.summary,
  usage: category.usage,
  groups: category.groups,
  count: category.items.length,
});

/** A picture of the theme at work; for a kit or the shared pieces, the first clip or picture they have. */
const previewOf = (collection: Collection, assetsUrl: string | null | undefined): string | null => {
  if (!assetsUrl) return null;
  const asset = collection.thumb ?? collection.categories.flatMap((category) => category.items).find((item) => item.asset && /\.(mp4|webm|jpe?g|png|webp)$/i.test(item.asset))?.asset;
  return asset ? `${assetsUrl.replace(/\/+$/, '')}/${asset.split('/').map(encodeURIComponent).join('/')}` : null;
};

const summary = (collection: Collection, source: ThemeSummary['source'], assetsUrl?: string | null): ThemeSummary => ({
  previewUrl: previewOf(collection, assetsUrl),
  slug: collection.slug,
  kind: collection.kind,
  source,
  title: collection.title,
  ...(collection.titleEs ? { titleEs: collection.titleEs } : {}),
  ...(collection.blurb ? { blurb: collection.blurb } : {}),
  summary: collection.summary,
  extends: collection.extends,
  colors: collection.manifest.colors ?? {},
  recolorable: collection.recolorable,
  categories: collection.categories.map(({ id, title, titleEs, items }) => ({ id, title, ...(titleEs ? { titleEs } : {}), count: items.length })),
});

const detail = (collection: Collection, own: CustomTheme | null): ThemeDetail => ({
  slug: collection.slug,
  kind: collection.kind,
  source: own ? 'custom' : 'builtin',
  title: collection.title,
  ...(collection.titleEs ? { titleEs: collection.titleEs } : {}),
  ...(collection.blurb ? { blurb: collection.blurb } : {}),
  summary: collection.summary,
  extends: collection.extends,
  manifest: collection.manifest,
  overrides: own ? own.manifest : null,
  rules: collection.rules,
  categories: collection.categories.map(categorySummary),
});

/**
 * The library a user sees: the built-in catalog that ships with the code, plus
 * their own themes from the database, resolved against the theme each extends.
 */
export function makeLibraryService(deps: {
  catalog: CatalogIndex;
  store: ThemeStore;
  /** Where the library's files are hosted; previews are omitted without it. */
  assetsUrl?: string;
}): LibraryService {
  const { catalog, store } = deps;
  const assetsUrl = deps.assetsUrl?.replace(/\/+$/, '');

  /** A custom theme whose parent has since left the catalog cannot be shown. */
  const resolve = (theme: CustomTheme): Collection | null => {
    const base = catalog.get(theme.extends);
    return base ? resolveCustomTheme(theme, base) : null;
  };

  /**
   * A theme as the dashboard shows it: its own categories, with the shared overlays every theme wears listed in its
   * overlays (marked shared; the theme's own piece of the same name wins), the shared set pieces as "Effects" before
   * the theme's own filters, and the voices, which are the same for every theme.
   */
  const shared = catalog.get('shared');
  const sharedCategory = (id: string) => shared?.categories.find((category) => category.id === id);
  const asShown = (collection: Collection): Collection => {
    if (collection.kind !== 'theme' || !shared) return collection;
    const worn = sharedCategory('overlays');
    let categories = collection.categories.map((category) => {
      if (category.id !== 'overlays' || !worn) return category;
      const have = new Set(category.items.map((item) => item.ref));
      const extra = worn.items.filter((item) => !have.has(item.ref)).map((item) => ({ ...item, extra: { ...item.extra, shared: true } }));
      return { ...category, groups: [...new Set([...category.groups, ...worn.groups])], items: [...category.items, ...extra] };
    });
    if (worn && !categories.some((category) => category.id === 'overlays')) {
      categories = [...categories, { ...worn, items: worn.items.map((item) => ({ ...item, extra: { ...item.extra, shared: true } })) }];
    }
    const moments = sharedCategory('signature');
    if (moments) {
      const at = categories.findIndex((category) => category.id === 'effects');
      const entry = { ...moments, id: 'moments', title: 'Effects', titleEs: 'Efectos' };
      categories = at >= 0 ? [...categories.slice(0, at), entry, ...categories.slice(at)] : [entry, ...categories];
    }
    const voices = sharedCategory('voiceover');
    if (voices) categories = [...categories, voices];
    return { ...collection, categories };
  };

  const find = async (userId: string, slug: string): Promise<{ collection: Collection; own: CustomTheme | null } | null> => {
    const builtin = catalog.get(slug);
    if (builtin) return { collection: asShown(builtin), own: null };
    const own = await store.get(userId, slug);
    const collection = own && resolve(own);
    return own && collection ? { collection: asShown(collection), own } : null;
  };

  return {
    listSkills: () => catalog.catalog.skills.map(({ id, kind, ported, description, argumentHint }) => ({ id, kind, ported: ported === true, description, argumentHint })),
    getSkill: (id) => {
      const skill = catalog.catalog.skills.find((candidate) => candidate.id === id);
      if (!skill) return null;
      const { id: skillId, kind, ported, description, argumentHint, body, files } = skill;
      return { id: skillId, kind, ported: ported === true, description, argumentHint, body, files: files.map((file) => ({ path: file.path, bytes: Buffer.byteLength(file.text) })) };
    },
    getSkillFile: (id, path) => catalog.catalog.skills.find((skill) => skill.id === id)?.files.find((file) => file.path === path) ?? null,
    listTemplates: () => catalog.catalog.templates.map(({ id, title, kind, summary, inputs, example, readme }) => ({ id, title, kind, summary, inputs, example, readme })),

    async listThemes(userId) {
      const own = (await store.list(userId)).flatMap((theme) => {
        const collection = resolve(theme);
        return collection ? [summary(collection, 'custom', assetsUrl)] : [];
      });
      return [...own, ...catalog.all().map((collection) => summary(collection, 'builtin', assetsUrl))];
    },

    async getTheme(userId, slug) {
      const found = await find(userId, slug);
      return found ? detail(found.collection, found.own) : null;
    },

    async listItems(userId, slug, categoryId, search) {
      const found = await find(userId, slug);
      const category = found?.collection.categories.find((candidate) => candidate.id === categoryId);
      if (!category) return null;
      const needle = search?.trim().toLowerCase();
      const items = category.items
        .filter((item) => !needle || [item.id, item.name, item.group, item.description, item.nameEs, item.blurb].some((text) => text?.toLowerCase().includes(needle)))
        .map(({ asset, ...item }) => ({
          ...item,
          previewUrl: asset && assetsUrl ? `${assetsUrl}/${asset.split('/').map(encodeURIComponent).join('/')}` : null,
        }));
      return { category: categorySummary(category), items };
    },

    async createTheme(userId, input) {
      const theme: CustomTheme = {
        slug: input.slug,
        extends: input.extends,
        title: input.title.trim(),
        summary: input.summary?.trim() || null,
        manifest: input.manifest ?? {},
      };
      const issues = validateCustomTheme(theme, catalog);
      if (issues.length > 0) return { t: 'invalid', issues };
      if ((await store.list(userId)).length >= MAX_CUSTOM_THEMES) return { t: 'limit_reached' };
      if (!(await store.insert(userId, theme))) return { t: 'slug_taken' };
      return { t: 'ok', theme: detail(resolveCustomTheme(theme, catalog.get(theme.extends)!), theme) };
    },

    async updateTheme(userId, slug, changes) {
      if (catalog.get(slug)) return { t: 'builtin' };
      const current = await store.get(userId, slug);
      if (!current) return { t: 'not_found' };
      const next: CustomTheme = {
        ...current,
        ...(changes.title !== undefined ? { title: changes.title.trim() } : {}),
        ...(changes.summary !== undefined ? { summary: changes.summary?.trim() || null } : {}),
        ...(changes.manifest !== undefined ? { manifest: changes.manifest } : {}),
      };
      const issues = validateCustomTheme(next, catalog);
      if (issues.length > 0) return { t: 'invalid', issues };
      const saved = await store.update(userId, slug, { title: next.title, summary: next.summary, manifest: next.manifest });
      if (!saved) return { t: 'not_found' };
      return { t: 'ok', theme: detail(resolveCustomTheme(saved, catalog.get(saved.extends)!), saved) };
    },

    async deleteTheme(userId, slug) {
      if (catalog.get(slug)) return 'builtin';
      return (await store.delete(userId, slug)) ? 'ok' : 'not_found';
    },

    async themesFor(userId) {
      const own = new Map<string, Collection>();
      for (const theme of await store.list(userId)) {
        const collection = resolve(theme);
        if (collection) own.set(theme.slug, collection);
      }
      return (slug) => catalog.get(slug) ?? own.get(slug);
    },
  };
}
