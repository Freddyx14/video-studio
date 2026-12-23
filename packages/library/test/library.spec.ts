import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { builtinCatalog, indexCatalog, resolveCustomTheme, validateCustomTheme, type CustomTheme } from '../src';

const catalog = indexCatalog(builtinCatalog);
const theme = (changes: Partial<CustomTheme> = {}): CustomTheme => ({
  slug: 'my-brand',
  title: 'My brand',
  summary: null,
  extends: 'glass',
  manifest: {},
  ...changes,
});

describe('built-in catalog', () => {
  it('carries every theme of the library, each look with pieces to use, and the empty starter', () => {
    const themes = catalog.all().filter((collection) => collection.kind === 'theme');
    expect(themes).toHaveLength(19);
    // Blank is the empty theme a from-scratch theme starts as: no scenes of its own, by design.
    expect(catalog.get('blank')?.categories.find((category) => category.id === 'scenes')?.items).toHaveLength(0);
    for (const collection of themes.filter((theme) => theme.slug !== 'blank')) {
      const items = collection.categories.flatMap((category) => category.items);
      expect(items.length, collection.slug).toBeGreaterThan(30);
      expect(collection.manifest.colors, collection.slug).toBeTruthy();
    }
    expect(catalog.get('shared')?.categories.find((c) => c.id === 'sfx')?.items).toHaveLength(29);
    expect(catalog.get('ui/claude')?.kind).toBe('kit');
    // Only some themes read their palette from theme.json; the catalog says which.
    expect(themes.filter((collection) => collection.recolorable).map((collection) => collection.slug).sort()).toEqual(['blank', 'collage', 'editorial', 'newsprint', 'phosphor', 'psychedelic', 'tech']);
  });

  it('gives each Spanish line of library/i18n/items.es.json to an item that exists', () => {
    const file = fileURLToPath(new URL('../../../library/i18n/items.es.json', import.meta.url));
    const lines = Object.entries(JSON.parse(readFileSync(file, 'utf8')) as Record<string, string | Record<string, string>>).filter(([key]) => key !== '_nota');
    const wrong = lines.flatMap(([key, items]) => {
      const at = key.lastIndexOf('/');
      const category = catalog.get(key.slice(0, at))?.categories.find((candidate) => candidate.id === key.slice(at + 1));
      return Object.entries(items as Record<string, string>).filter(([id, text]) => category?.items.find((item) => item.id === id)?.blurb !== text).map(([id]) => `${key}/${id}`);
    });
    expect(wrong).toEqual([]);
    // Every item a person can browse has its Spanish line, and a Spanish name (fonts keep theirs); voices are names.
    const shown = catalog.all().flatMap((collection) => collection.categories.filter((category) => category.id !== 'voiceover').flatMap((category) => category.items.map((item) => ({ item, category, at: `${collection.slug}/${category.id}/${item.id}` }))));
    expect(shown.filter(({ item }) => !item.blurb).map(({ at }) => at)).toEqual([]);
    expect(shown.filter(({ item, category }) => category.id !== 'fonts' && !item.nameEs).map(({ at }) => at)).toEqual([]);
  });

  it('gives each Spanish example text of library/i18n/samples to a piece and an effect that exist', () => {
    const i18n = fileURLToPath(new URL('../../../library/i18n/', import.meta.url));
    const files = readdirSync(join(i18n, 'samples'), { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.json'));
    const missing = files.flatMap((file) => {
      const slug = file.replace(/\\/g, '/').replace(/\.json$/, '');
      const pieces = JSON.parse(readFileSync(join(i18n, 'samples', file), 'utf8')) as Record<string, unknown>;
      const refs = new Set(catalog.get(slug)?.categories.flatMap((category) => category.items.map((item) => item.ref)));
      return Object.keys(pieces).filter((ref) => !refs.has(ref)).map((ref) => `${slug}/${ref}`);
    });
    expect(files.length).toBeGreaterThan(20);
    expect(missing).toEqual([]);

    const effects = JSON.parse(readFileSync(join(i18n, 'effects.es.json'), 'utf8')) as Record<string, Record<string, unknown>>;
    for (const category of ['edit-fx', 'element-fx', 'signature']) {
      const ids = catalog.get('shared')?.categories.find((candidate) => candidate.id === category)?.items.map((item) => item.id);
      expect(Object.keys(effects[category]!).filter((id) => !ids?.includes(id)), category).toEqual([]);
    }
  });

  it('has no two items with the same id in one category', () => {
    for (const collection of catalog.all()) {
      for (const category of collection.categories) {
        const ids = category.items.map((item) => item.id);
        expect(new Set(ids).size, `${collection.slug}/${category.id}`).toBe(ids.length);
      }
    }
  });
});

describe('skills', () => {
  // Skill loaders (the plugin, the MCP skills extension) skip a skill whose description is empty or over 1,024 characters.
  it('gives every skill in skills/ a name and a description of 1 to 1,024 characters', () => {
    const dir = fileURLToPath(new URL('../../../skills', import.meta.url));
    const ids = readdirSync(dir).filter((id) => existsSync(join(dir, id, 'SKILL.md')));
    expect(ids.length).toBeGreaterThan(10);
    for (const id of ids) {
      const front = /^---\n([\s\S]*?)\n---\n/.exec(readFileSync(join(dir, id, 'SKILL.md'), 'utf8'))?.[1] ?? '';
      const field = (name: string) => new RegExp(`^${name}:\\s*(.*)$`, 'm').exec(front)?.[1]?.replace(/^"|"$/g, '') ?? '';
      expect(field('name'), id).toBe(id);
      expect(field('description').length, `${id}: description length`).toBeGreaterThan(0);
      expect(field('description').length, `${id}: description length`).toBeLessThanOrEqual(1024);
    }
  });

  // An automate walkthrough does nothing itself: it sends the agent to other playbooks, step by step. One that was
  // renamed or is not served would leave a beginner stranded in the middle of a step.
  it('sends an agent only to playbooks that are served, from each automate walkthrough', () => {
    const dir = fileURLToPath(new URL('../../../skills', import.meta.url));
    const served = new Set(builtinCatalog.skills.map((skill) => skill.id));
    const walkthroughs = readdirSync(dir).filter((id) => id.startsWith('automate-')).sort();
    expect(walkthroughs).toEqual(['automate-facebook', 'automate-instagram', 'automate-linkedin', 'automate-twitter', 'automate-youtube']);
    for (const id of walkthroughs) {
      expect(served.has(id), `${id} is served`).toBe(true);
      const text = readFileSync(join(dir, id, 'SKILL.md'), 'utf8');
      // The steps table: | step | what the user gets | the playbook |
      const playbooks = [...text.matchAll(/^\| \d \|[^|]*\|([^|]*)\|$/gm)].flatMap((row) => [...row[1]!.matchAll(/`([a-z-]+)`/g)].map((name) => name[1]!));
      expect(playbooks.length, `${id}: playbooks in its steps table`).toBeGreaterThanOrEqual(4);
      for (const playbook of playbooks) expect(served.has(playbook), `${id} names ${playbook}`).toBe(true);
      // The other walkthroughs it offers when the user asks for another platform.
      for (const other of text.match(/automate-[a-z]+/g) ?? []) expect(walkthroughs, `${id} names ${other}`).toContain(other);
    }
  });

  // A look is a theme. What is particular to it lives in the theme's RULES.md, which the service returns with the
  // theme. A playbook named after a theme would keep a second copy of its rules, colours and piece list, and go stale.
  it('serves no playbook named after a theme', () => {
    const themes = new Set(catalog.all().filter((collection) => collection.kind === 'theme').map((collection) => collection.slug));
    expect(builtinCatalog.skills.map((skill) => skill.id).filter((id) => themes.has(id))).toEqual([]);
  });

  // A theme's rules send the agent on to the playbooks that hold the method. One that was renamed or removed would
  // leave it looking for a playbook that is not there.
  it('names only playbooks that are served, in each theme\'s rules', () => {
    const served = new Set(builtinCatalog.skills.map((skill) => skill.id));
    let named = 0;
    for (const collection of catalog.all().filter((entry) => entry.kind === 'theme' && entry.rules)) {
      for (const mention of collection.rules!.matchAll(/(?:playbooks?|skills?) ((?:`[a-z-]+`(?:,? and |, )?)+)|`([a-z-]+)` (?:playbook|skill)\b/g)) {
        for (const id of [...(mention[1] ?? '').matchAll(/`([a-z-]+)`/g)].map((name) => name[1]!).concat(mention[2] ?? [])) {
          named += 1;
          expect(served.has(id), `${collection.slug}: its rules name the playbook ${id}`).toBe(true);
        }
      }
    }
    expect(named).toBeGreaterThan(0);
  });
});

describe('custom themes', () => {
  it('accepts a palette laid over a built-in theme', () => {
    const issues = validateCustomTheme(
      theme({ manifest: { colors: { azure: '#FF0066' }, look: { accent: '#FF0066', headWeight: 700, head: 'Sora' }, pieceFonts: ['700 20px Sora'] } }),
      catalog,
    );
    expect(issues).toEqual([]);
  });

  it('refuses a built-in id, an unknown parent, a kit as parent and bad values', () => {
    expect(validateCustomTheme(theme({ slug: 'glass' }), catalog)).toHaveLength(1);
    expect(validateCustomTheme(theme({ slug: 'Bad Slug' }), catalog)).toHaveLength(1);
    expect(validateCustomTheme(theme({ extends: 'nope' }), catalog)).toHaveLength(1);
    expect(validateCustomTheme(theme({ extends: 'ui/claude' }), catalog)).toHaveLength(1);
    expect(validateCustomTheme(theme({ manifest: { colors: { accent: 'red' } } }), catalog)).toHaveLength(1);
    expect(validateCustomTheme(theme({ manifest: { look: { headWeight: 750 } } }), catalog)).toHaveLength(1);
    expect(validateCustomTheme(theme({ manifest: { look: { nonsense: 1 } } }), catalog)).toHaveLength(1);
    expect(validateCustomTheme(theme({ manifest: { script: 'x' } }), catalog)).toHaveLength(1);
  });

  it('resolves to the parent with only the given settings changed', () => {
    const base = catalog.get('glass')!;
    const resolved = resolveCustomTheme(theme({ manifest: { colors: { azure: '#FF0066' }, look: { accent: '#FF0066' } } }), base);
    expect(resolved.slug).toBe('my-brand');
    expect(resolved.extends).toBe('glass');
    expect(resolved.categories).toBe(base.categories);

    // Its own font and piece join the parent's, and are found by the name a storyboard uses.
    const withItems = resolveCustomTheme(
      theme({ items: [{ kind: 'piece', category: 'overlays', id: 'my-card', name: 'My card', description: null, meta: {} }, { kind: 'font', category: 'fonts', id: 'sora', name: 'Sora', description: null, meta: { family: 'Sora' } }] }),
      base,
    );
    const overlays = withItems.categories.find((category) => category.id === 'overlays')!;
    expect(overlays.items[0]).toMatchObject({ id: 'my-card', ref: 'overlays/my-card', group: 'Yours' });
    expect(overlays.items).toHaveLength(base.categories.find((category) => category.id === 'overlays')!.items.length + 1);
    expect(withItems.categories.find((category) => category.id === 'fonts')!.items[0]).toMatchObject({ id: 'sora', extra: { family: 'Sora' } });
    expect(base.categories.find((category) => category.id === 'overlays')!.items.some((item) => item.id === 'my-card')).toBe(false);
    expect(resolved.manifest.colors).toEqual({ ...base.manifest.colors, azure: '#FF0066' });
    expect(resolved.manifest.look).toEqual({ ...base.manifest.look, accent: '#FF0066' });
    expect(resolved.manifest.frame).toEqual(base.manifest.frame);
    // The built-in is not changed by resolving a child of it.
    expect(base.manifest.colors?.azure).toBe('#3D7BFF');
  });
});
