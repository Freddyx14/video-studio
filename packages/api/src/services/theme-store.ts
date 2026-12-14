import type { CustomTheme, CustomThemeItem, ThemeManifest } from '@contentskills/library';
import { isUniqueViolation, json, type Db } from '@contentskills/db';
import { IN_PROCESS_THEME_KINDS } from '@contentskills/shared';

/** Where a user's own themes are kept. Every call is scoped to one owner. */
export interface ThemeStore {
  list(ownerId: string): Promise<CustomTheme[]>;
  get(ownerId: string, slug: string): Promise<CustomTheme | null>;
  /** Returns false when the owner already has a theme with that slug. */
  insert(ownerId: string, theme: CustomTheme): Promise<boolean>;
  update(ownerId: string, slug: string, changes: Partial<Pick<CustomTheme, 'title' | 'summary' | 'manifest'>>): Promise<CustomTheme | null>;
  delete(ownerId: string, slug: string): Promise<boolean>;
}

const COLUMNS = ['slug', 'title', 'summary', 'extends', 'manifest'] as const;

const toTheme = (row: { slug: string; title: string; summary: string | null; extends: string; manifest: Record<string, unknown> }): CustomTheme => ({
  slug: row.slug,
  title: row.title,
  summary: row.summary,
  extends: row.extends,
  manifest: (row.manifest ?? {}) as ThemeManifest,
});

export function makeThemeStore(db: Db, options: { allowPython?: boolean } = {}): ThemeStore {
  /**
   * The fonts and pieces that have finished uploading, by theme. Where files that run inside the pipeline are not
   * allowed, the worker uses the parent's in their place, so what they define is left out here too.
   */
  const itemsOf = async (themeIds: string[]) => {
    const byTheme = new Map<string, CustomThemeItem[]>();
    if (themeIds.length === 0) return byTheme;
    const rows = await db
      .selectFrom('theme_files')
      .select(['theme_id', 'kind', 'category', 'item_id', 'name', 'description', 'meta'])
      .where('theme_id', 'in', themeIds)
      .where('status', '=', 'ready')
      .orderBy('created_at')
      .execute();
    for (const row of rows) {
      if (options.allowPython !== true && IN_PROCESS_THEME_KINDS.includes(row.kind)) continue;
      const list = byTheme.get(row.theme_id) ?? [];
      list.push({ kind: row.kind, category: row.category, id: row.item_id, name: row.name, description: row.description, meta: row.meta ?? {} });
      byTheme.set(row.theme_id, list);
    }
    return byTheme;
  };

  return {
    async list(ownerId) {
      const rows = await db.selectFrom('themes').select(['id', ...COLUMNS]).where('owner_id', '=', ownerId).orderBy('title').execute();
      const items = await itemsOf(rows.map((row) => row.id));
      return rows.map((row) => ({ ...toTheme(row), items: items.get(row.id) ?? [] }));
    },
    async get(ownerId, slug) {
      const row = await db.selectFrom('themes').select(['id', ...COLUMNS]).where('owner_id', '=', ownerId).where('slug', '=', slug).executeTakeFirst();
      return row ? { ...toTheme(row), items: (await itemsOf([row.id])).get(row.id) ?? [] } : null;
    },
    async insert(ownerId, theme) {
      try {
        await db
          .insertInto('themes')
          .values({ owner_id: ownerId, slug: theme.slug, title: theme.title, summary: theme.summary, extends: theme.extends, manifest: json(theme.manifest) })
          .execute();
        return true;
      } catch (error) {
        if (isUniqueViolation(error)) return false;
        throw error;
      }
    },
    async update(ownerId, slug, changes) {
      const row = await db
        .updateTable('themes')
        .set({
          ...(changes.title !== undefined ? { title: changes.title } : {}),
          ...(changes.summary !== undefined ? { summary: changes.summary } : {}),
          ...(changes.manifest !== undefined ? { manifest: json(changes.manifest) } : {}),
          updated_at: new Date(),
        })
        .where('owner_id', '=', ownerId)
        .where('slug', '=', slug)
        .returning(COLUMNS)
        .executeTakeFirst();
      return row ? toTheme(row) : null;
    },
    async delete(ownerId, slug) {
      const result = await db.deleteFrom('themes').where('owner_id', '=', ownerId).where('slug', '=', slug).executeTakeFirst();
      return result.numDeletedRows > 0n;
    },
  };
}
