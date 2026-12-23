import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sign, startHarness, USER_A, USER_B, type Harness } from './harness';

let h: Harness;
let api: Harness['api'];
let userA: string;
let userB: string;

beforeAll(async () => {
  h = await startHarness();
  api = h.api;
  userA = await sign(USER_A);
  userB = await sign(USER_B);
});

afterAll(() => h.close());

const brand = {
  slug: 'my-brand',
  extends: 'glass',
  title: 'My brand',
  manifest: { colors: { azure: '#FF0066' }, look: { accent: '#FF0066' } },
};

describe('library: built-in', () => {
  it('needs a signed-in user', async () => {
    h.as(null);
    expect((await api.library.listThemes()).status).toBe(401);
  });

  it('lists every built-in theme, kit and the shared collection', async () => {
    h.as(userA);
    const result = await api.library.listThemes();
    if (!result.ok) throw new Error(result.error.message);
    const themes = result.data.themes;
    expect(themes.filter((theme) => theme.kind === 'theme')).toHaveLength(19);
    expect(themes.map((theme) => theme.slug)).toEqual(expect.arrayContaining(['glass', 'blank', 'ui/claude', 'shared']));
    expect(themes.every((theme) => theme.source === 'builtin')).toBe(true);
  });

  it('returns a theme with its settings and categories, including slugs with a slash', async () => {
    h.as(userA);
    const glass = await api.library.getTheme({ params: { slug: 'glass' } });
    expect(glass).toMatchObject({ ok: true, data: { slug: 'glass', extends: 'fashion', source: 'builtin', overrides: null } });

    const kit = await api.library.getTheme({ params: { slug: 'ui/claude' } });
    expect(kit).toMatchObject({ ok: true, data: { slug: 'ui/claude', kind: 'kit' } });

    expect((await api.library.getTheme({ params: { slug: 'nope' } })).status).toBe(404);
  });

  it('opens every built-in theme, kit and the shared collection, and each of their categories', async () => {
    h.as(userA);
    const listed = await api.library.listThemes();
    if (!listed.ok) throw new Error(listed.error.message);
    expect(listed.data.themes.length).toBeGreaterThanOrEqual(24);
    for (const theme of listed.data.themes) {
      const opened = await api.library.getTheme({ params: { slug: theme.slug } });
      expect(opened.status, theme.slug).toBe(200);
      if (!opened.ok) continue;
      for (const category of opened.data.categories) {
        expect((await api.library.listItems({ params: { slug: theme.slug, category: category.id }, query: {} })).status, `${theme.slug}/${category.id}`).toBe(200);
      }
    }
  });

  it('shows a theme as the dashboard does: with the shared overlays, the shared effects and the voices', async () => {
    h.as(userA);
    const modern = await api.library.getTheme({ params: { slug: 'modern' } });
    if (!modern.ok) throw new Error(modern.error.message);
    const ids = modern.data.categories.map((category) => category.id);
    expect(ids.indexOf('moments')).toBe(ids.indexOf('effects') - 1);
    expect(ids).toContain('voiceover');
    // 17 of its own overlays plus the 72 every theme wears.
    expect(modern.data.categories.find((category) => category.id === 'overlays')!.count).toBeGreaterThan(17);
    const overlays = await api.library.listItems({ params: { slug: 'modern', category: 'overlays' }, query: {} });
    expect(overlays.ok && overlays.data.items.some((item) => item.extra?.shared === true)).toBe(true);
    expect(overlays.ok && overlays.data.items[0]?.extra?.shared).toBeUndefined();
    const moments = await api.library.listItems({ params: { slug: 'modern', category: 'moments' }, query: { search: 'cel_poster' } });
    expect(moments.ok && moments.data.items[0]?.previewUrl).toContain('_shared/signature/clips/cel_poster.mp4');
  });

  it('lists and searches the items of a category, with hosted preview links', async () => {
    h.as(userA);
    const effects = await api.library.listItems({ params: { slug: 'modern', category: 'effects' }, query: {} });
    if (!effects.ok) throw new Error(effects.error.message);
    expect(effects.data.items).toHaveLength(effects.data.category.count);
    expect(effects.data.items[0]?.previewUrl).toBe('https://assets.test/library/themes/modern/effects/clips/editorial_grade.mp4');

    const sounds = await api.library.listItems({ params: { slug: 'shared', category: 'sfx' }, query: { search: 'whoosh' } });
    if (!sounds.ok) throw new Error(sounds.error.message);
    expect(sounds.data.items.map((item) => item.id).sort()).toEqual(['whoosh', 'whoosh_fast', 'whoosh_low']);

    // The Spanish line the dashboard shows is found too.
    const spanish = await api.library.listItems({ params: { slug: 'shared', category: 'sfx' }, query: { search: 'campanita suave' } });
    expect(spanish.ok && spanish.data.items.map((item) => item.id)).toEqual(['ding']);
    expect(spanish.ok && spanish.data.items[0]?.blurb).toContain('campanita');

    const missing = await api.library.listItems({ params: { slug: 'modern', category: 'nope' }, query: {} });
    expect(missing.status).toBe(404);
  });
});

describe('library: custom themes', () => {
  it('creates a theme over a built-in one and shows it resolved', async () => {
    h.as(userA);
    const created = await api.library.createTheme({ body: brand });
    if (!created.ok) throw new Error(created.error.message);
    expect(created.data).toMatchObject({ slug: 'my-brand', source: 'custom', extends: 'glass', overrides: brand.manifest });
    // Changed settings win; untouched ones come from the parent.
    expect(created.data.manifest.colors).toMatchObject({ azure: '#FF0066', mint: '#6FE3C4' });

    // It carries the parent's pieces, so a storyboard can use them under its own name.
    const items = await api.library.listItems({ params: { slug: 'my-brand', category: 'overlays' }, query: {} });
    const parent = await api.library.listItems({ params: { slug: 'glass', category: 'overlays' }, query: {} });
    if (!items.ok || !parent.ok) throw new Error('listing failed');
    expect(items.data.items.length).toBe(parent.data.items.length);

    const listed = await api.library.listThemes();
    if (!listed.ok) throw new Error(listed.error.message);
    expect(listed.data.themes[0]).toMatchObject({ slug: 'my-brand', source: 'custom' });
  });

  it('refuses a duplicate id, a built-in id and invalid settings, saying why', async () => {
    h.as(userA);
    expect(await api.library.createTheme({ body: brand })).toMatchObject({ status: 409, error: { code: 'theme_slug_taken' } });
    expect(await api.library.createTheme({ body: { ...brand, slug: 'glass' } })).toMatchObject({ status: 422, error: { code: 'theme_invalid' } });
    const bad = await api.library.createTheme({ body: { ...brand, slug: 'other', manifest: { colors: { accent: 'red' } } } });
    expect(bad).toMatchObject({ status: 422 });
    expect(!bad.ok && bad.error.message).toContain('hex colour');
  });

  it('keeps one user’s themes invisible and untouchable to another', async () => {
    h.as(userB);
    const listed = await api.library.listThemes();
    if (!listed.ok) throw new Error(listed.error.message);
    expect(listed.data.themes.some((theme) => theme.slug === 'my-brand')).toBe(false);
    expect((await api.library.getTheme({ params: { slug: 'my-brand' } })).status).toBe(404);
    expect((await api.library.updateTheme({ params: { slug: 'my-brand' }, body: { title: 'Mine now' } })).status).toBe(404);
    expect((await api.library.deleteTheme({ params: { slug: 'my-brand' } })).status).toBe(404);
    // The same id is free for the other user.
    expect((await api.library.createTheme({ body: brand })).ok).toBe(true);
  });

  it('updates and deletes own themes, and never built-in ones', async () => {
    h.as(userA);
    const updated = await api.library.updateTheme({
      params: { slug: 'my-brand' },
      body: { title: 'Brand 2', manifest: { colors: { azure: '#00AA55' } } },
    });
    if (!updated.ok) throw new Error(updated.error.message);
    expect(updated.data.title).toBe('Brand 2');
    expect(updated.data.overrides).toEqual({ colors: { azure: '#00AA55' } });
    expect(updated.data.manifest.look).toMatchObject({ accent: '#3D7BFF' });

    const invalid = await api.library.updateTheme({ params: { slug: 'my-brand' }, body: { manifest: { look: { headWeight: 12 } } } });
    expect(invalid.status).toBe(422);

    expect(await api.library.updateTheme({ params: { slug: 'glass' }, body: { title: 'x' } })).toMatchObject({ status: 403, error: { code: 'theme_builtin' } });
    expect((await api.library.deleteTheme({ params: { slug: 'glass' } })).status).toBe(403);

    expect(await api.library.deleteTheme({ params: { slug: 'my-brand' } })).toMatchObject({ ok: true, data: { deleted: true } });
    expect((await api.library.getTheme({ params: { slug: 'my-brand' } })).status).toBe(404);
  });
});

describe('library: seeing your own themes drawn live', () => {
  it('hands a signed-in browser a link to the preview service that names its user, and nothing to a stranger', async () => {
    h.as(userA);
    const link = await api.library.previewLink();
    expect(link.ok && link.data.url).toMatch(/^http:\/\/preview\.test\/library-start\?token=/);
    h.as(userB);
    const other = await api.library.previewLink();
    // Each user's link carries their own identity.
    expect(other.ok && link.ok && other.data.url !== link.data.url).toBe(true);
    h.as('');
    expect((await api.library.previewLink()).status).toBe(401);
  });
});
