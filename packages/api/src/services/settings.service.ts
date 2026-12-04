import type { Settings } from '@contentskills/api-schema';
import { json, type Db } from '@contentskills/db';
import { mergedSettings, settingsProblems, styleProblems } from '@contentskills/engine';

type Obj = Record<string, unknown>;

export interface SettingsService {
  get(userId: string): Promise<Settings>;
  /** Returns the problems instead of saving when the settings are not valid. */
  update(userId: string, own: Obj): Promise<Settings | { problems: string[] }>;
  getBrandBrief(userId: string): Promise<string | null>;
  updateBrandBrief(userId: string, brief: string | null): Promise<string | null>;
  getStyle(userId: string): Promise<Obj | null>;
  updateStyle(userId: string, style: Obj | null): Promise<{ style: Obj | null } | { problems: string[] }>;
  /** Reference styles: looks kept by name. */
  listStyles(userId: string): Promise<Record<string, Obj>>;
  saveNamedStyle(userId: string, name: string, style: Obj): Promise<'ok' | 'limit_reached' | { problems: string[] }>;
  deleteNamedStyle(userId: string, name: string): Promise<boolean>;
  /** Makes a reference style the profile, keeping what the profile has learnt (`prefs`). */
  useStyle(userId: string, name: string): Promise<{ style: Obj } | 'not_found' | { problems: string[] }>;
}

export const MAX_STYLES = 30;

export function makeSettingsService(db: Db): SettingsService {
  const row = (userId: string) => db.selectFrom('users').select(['settings', 'style']).where('id', '=', userId).executeTakeFirst();
  return {
    async get(userId) {
      const own = (await row(userId))?.settings ?? {};
      return { merged: mergedSettings(own), own };
    },
    async update(userId, own) {
      const problems = settingsProblems(own);
      if (problems.length > 0) return { problems };
      await db.updateTable('users').set({ settings: json(own) }).where('id', '=', userId).execute();
      return { merged: mergedSettings(own), own };
    },
    async getBrandBrief(userId) {
      return (await db.selectFrom('users').select('brand_brief').where('id', '=', userId).executeTakeFirst())?.brand_brief ?? null;
    },
    async updateBrandBrief(userId, brief) {
      const text = brief?.trim() || null;
      await db.updateTable('users').set({ brand_brief: text }).where('id', '=', userId).execute();
      return text;
    },
    async getStyle(userId) {
      return (await row(userId))?.style ?? null;
    },
    async listStyles(userId) {
      const rows = await db.selectFrom('user_styles').select(['name', 'style']).where('owner_id', '=', userId).orderBy('name').execute();
      return Object.fromEntries(rows.map((entry) => [entry.name, entry.style as Obj]));
    },
    async saveNamedStyle(userId, name, style) {
      const problems = styleProblems(style);
      if (problems.length > 0) return { problems };
      const existing = await db.selectFrom('user_styles').select('name').where('owner_id', '=', userId).execute();
      if (existing.length >= MAX_STYLES && !existing.some((entry) => entry.name === name)) return 'limit_reached';
      await db.insertInto('user_styles').values({ owner_id: userId, name, style: json(style) }).onConflict((conflict) => conflict.columns(['owner_id', 'name']).doUpdateSet({ style: json(style) })).execute();
      return 'ok';
    },
    async deleteNamedStyle(userId, name) {
      return (await db.deleteFrom('user_styles').where('owner_id', '=', userId).where('name', '=', name).executeTakeFirst()).numDeletedRows > 0n;
    },
    async useStyle(userId, name) {
      const reference = await db.selectFrom('user_styles').select('style').where('owner_id', '=', userId).where('name', '=', name).executeTakeFirst();
      if (!reference) return 'not_found';
      const style = reference.style as Obj;
      // As `npm run style -- use`: a measured style still waiting for its fonts and captions is not ready.
      if (style.todo) return { problems: [`The style "${name}" still has a "todo": look at its sheet, fill in "fonts" and "captions", delete "todo" and save it, then use it.`] };
      const old = (await row(userId))?.style as Obj | null | undefined;
      const profile = { ...style, ...(Array.isArray(old?.prefs) && old.prefs.length ? { prefs: old.prefs } : {}) };
      await db.updateTable('users').set({ style: json(profile) }).where('id', '=', userId).execute();
      return { style: profile };
    },
    async updateStyle(userId, style) {
      if (style !== null) {
        const problems = styleProblems(style);
        if (problems.length > 0) return { problems };
      }
      await db.updateTable('users').set({ style: style === null ? null : json(style) }).where('id', '=', userId).execute();
      return { style };
    },
  };
}
