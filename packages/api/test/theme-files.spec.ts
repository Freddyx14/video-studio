import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import faceless from '../../engine/test/fixtures/faceless-ai-voice.storyboard.json' with { type: 'json' };
import { sign, startHarness, USER_A, USER_B, type Harness } from './harness';

const keyOf = (url: string) => url.replace('memory://upload/', '');
const font = { kind: 'font' as const, itemId: 'sora', name: 'Sora', fileName: 'Sora-Variable.ttf', weights: [100, 800] };
const piece = { kind: 'piece' as const, category: 'scenes', itemId: 'my-scene', name: 'My scene', fileName: 'my-scene.js' };
const params = { slug: 'my-brand' };

describe('a theme’s own fonts', () => {
  let h: Harness;
  beforeAll(async () => {
    h = await startHarness();
    h.as(await sign(USER_A));
    await h.api.library.createTheme({ body: { slug: 'my-brand', extends: 'minimal', title: 'Mine' } });
  });
  afterAll(() => h.close());

  it('adds a font once its file has arrived, and lists it in the theme', async () => {
    const added = await h.api.library.addThemeFile({ params, body: font });
    if (!added.ok) throw new Error(added.error.message);
    expect(keyOf(added.data.upload.url)).toMatch(new RegExp(`^users/${USER_A}/themes/[0-9a-f-]{36}/fonts/Sora-Variable\\.ttf$`));

    // Not part of the theme until the bytes are there.
    const before = await h.api.library.listItems({ params: { slug: 'my-brand', category: 'fonts' }, query: {} });
    expect(before.ok && before.data.items.some((item) => item.id === 'sora')).toBe(false);

    h.storage.put(keyOf(added.data.upload.url), 'font bytes');
    expect(await h.api.library.completeThemeFile({ params: { ...params, id: added.data.file.id } })).toMatchObject({ ok: true, data: { status: 'ready', bytes: 10 } });
    const after = await h.api.library.listItems({ params: { slug: 'my-brand', category: 'fonts' }, query: {} });
    expect(after.ok && after.data.items[0]).toMatchObject({ id: 'sora', name: 'Sora', group: 'Yours', extra: { family: 'Sora', weights: [100, 800] } });

    expect((await h.api.library.addThemeFile({ params, body: font })).status).toBe(409);
  });

  it('refuses a piece while pieces are switched off, a wrong file type, and a built-in theme', async () => {
    expect(await h.api.library.addThemeFile({ params, body: piece })).toMatchObject({ status: 403, error: { code: 'custom_code_disabled' } });
    expect((await h.api.library.addThemeFile({ params, body: { ...font, itemId: 'x', fileName: 'font.js' } })).status).toBe(422);
    expect((await h.api.library.addThemeFile({ params, body: { ...font, itemId: 'y', fileName: '../evil.ttf' } })).status).toBe(400);
    expect((await h.api.library.addThemeFile({ params: { slug: 'glass' }, body: font })).status).toBe(404);
    const listed = await h.api.library.listThemeFiles({ params });
    expect(listed).toMatchObject({ ok: true, data: { codeAllowed: false } });
  });

  it('refuses names that are only spaces, with a reason rather than a crash', async () => {
    expect(await h.api.library.addThemeFile({ params, body: { ...font, itemId: 'blank', name: '   ' } })).toMatchObject({ status: 422 });
    expect(await h.api.library.createTheme({ body: { slug: 'blank', extends: 'minimal', title: '   ' } })).toMatchObject({ status: 422, error: { code: 'theme_invalid' } });
    expect(await h.api.apiKeys.create({ body: { name: '   ' } })).toMatchObject({ status: 422 });
  });

  it('keeps another user out, and removes the file with its bytes', async () => {
    const listed = await h.api.library.listThemeFiles({ params });
    const id = listed.ok ? listed.data.files[0]!.id : '';
    h.as(await sign(USER_B));
    expect((await h.api.library.listThemeFiles({ params })).status).toBe(404);
    expect((await h.api.library.deleteThemeFile({ params: { ...params, id } })).status).toBe(404);
    h.as(await sign(USER_A));
    expect((await h.api.library.deleteThemeFile({ params: { ...params, id } })).ok).toBe(true);
    expect(h.storage.keys()).toEqual([]);
  });
});

describe('a theme’s own pieces, where the operator allows them', () => {
  let h: Harness;
  beforeAll(async () => {
    h = await startHarness({ allowCustomCode: true });
    h.as(await sign(USER_A));
    await h.api.library.createTheme({ body: { slug: 'my-brand', extends: 'minimal', title: 'Mine' } });
  });
  afterAll(() => h.close());

  it('lets a storyboard use the piece once it is uploaded, and not before', async () => {
    const story = structuredClone(faceless) as unknown as { theme: string; shots: { candidates: { background: { piece: string } }[] }[] };
    story.theme = 'my-brand';
    story.shots[1]!.candidates[0]!.background.piece = 'scenes/my-scene';
    const storyboard = story as unknown as Record<string, unknown>;

    const before = await h.api.projects.create({ body: { name: 'video', storyboard } });
    expect(before.ok && before.data.check.problems.join(' ')).toContain('scenes/my-scene');

    const added = await h.api.library.addThemeFile({ params, body: piece });
    if (!added.ok) throw new Error(added.error.message);
    expect(keyOf(added.data.upload.url)).toMatch(/\/scenes\/my-scene\.js$/);
    h.storage.put(keyOf(added.data.upload.url), 'export const meta = {};');
    await h.api.library.completeThemeFile({ params: { ...params, id: added.data.file.id } });

    const after = await h.api.projects.get({ params: { name: 'video' } });
    expect(after.ok && after.data.check.problems).toEqual([]);
    expect((await h.api.library.addThemeFile({ params, body: { ...piece, itemId: 'other', category: 'effects' } })).status).toBe(422);
  });

  it('takes a piece or a shader as source text from the agent, checks its shape, and lets a storyboard use it', async () => {
    const piece = 'export const meta = {duration: 4};\nexport function mount(el, props) { return {seek(t) {}}; }';
    const saved = await h.api.library.saveThemeCode({ params, body: { kind: 'piece', category: 'overlays', itemId: 'brand-card', name: 'Brand card', code: piece } });
    expect(saved).toMatchObject({ ok: true, data: { kind: 'piece', category: 'overlays', itemId: 'brand-card', status: 'ready', bytes: piece.length } });
    expect(h.storage.keys().some((key) => key.endsWith('/overlays/brand-card.js'))).toBe(true);

    const glsl = 'vec3 transition(vec2 uv) { return mix(getA(uv), getB(uv), ease(progress)); }';
    expect(await h.api.library.saveThemeCode({ params, body: { kind: 'shader', itemId: 'soft_mix', name: 'Soft mix', code: glsl } })).toMatchObject({ ok: true, data: { kind: 'shader', category: 'transitions', fileName: 'soft_mix.glsl' } });
    const transitions = await h.api.library.listItems({ params: { slug: 'my-brand', category: 'transitions' }, query: { search: 'soft' } });
    expect(transitions.ok && transitions.data.items[0]).toMatchObject({ id: 'soft_mix', group: 'Yours' });

    // Saving again replaces it rather than adding a second one.
    await h.api.library.saveThemeCode({ params, body: { kind: 'shader', itemId: 'soft_mix', name: 'Softer mix', code: glsl } });
    const listed = await h.api.library.listThemeFiles({ params });
    expect(listed.ok && listed.data.files.filter((file) => file.itemId === 'soft_mix').map((file) => file.name)).toEqual(['Softer mix']);

    const bad = (body: Record<string, unknown>) => h.api.library.saveThemeCode({ params, body: { kind: 'shader', itemId: 'x', name: 'X', code: glsl, ...body } as never });
    expect((await bad({ code: 'void main() {}' })).status).toBe(422);
    expect((await bad({ code: `#version 330\n${glsl}` })).status).toBe(422);
    expect((await bad({ code: `${glsl}\nvoid main() { }` })).status).toBe(422);
    expect((await bad({ itemId: 'bad-id' })).status).toBe(422);
    expect((await bad({ kind: 'piece', category: 'overlays', code: 'export const x = 1;' })).status).toBe(422);
    expect((await h.api.library.saveThemeCode({ params: { slug: 'glass' }, body: { kind: 'shader', itemId: 'x', name: 'X', code: glsl } })).status).toBe(404);
  });

  it('throws away a piece that is too large', async () => {
    const added = await h.api.library.addThemeFile({ params, body: { ...piece, itemId: 'huge', fileName: 'huge.js' } });
    if (!added.ok) throw new Error(added.error.message);
    h.storage.put(keyOf(added.data.upload.url), 'x'.repeat(400 * 1024));
    expect((await h.api.library.completeThemeFile({ params: { ...params, id: added.data.file.id } })).status).toBe(413);
    expect(h.storage.keys().some((key) => key.endsWith('huge.js'))).toBe(false);
  });
});

describe('deleting a theme', () => {
  it('removes its fonts and pieces from storage too', async () => {
    const h = await startHarness();
    h.as(await sign(USER_A));
    await h.api.library.createTheme({ body: { slug: 'gone', extends: 'minimal', title: 'Gone' } });
    const added = await h.api.library.addThemeFile({ params: { slug: 'gone' }, body: font });
    if (!added.ok) throw new Error(added.error.message);
    h.storage.put(keyOf(added.data.upload.url), 'font bytes');
    await h.api.library.completeThemeFile({ params: { slug: 'gone', id: added.data.file.id } });
    expect(h.storage.keys()).toHaveLength(1);
    expect((await h.api.library.deleteTheme({ params: { slug: 'gone' } })).ok).toBe(true);
    expect(h.storage.keys()).toEqual([]);
    await h.close();
  });
});

describe('what else a theme of your own can hold', () => {
  let h: Harness;
  const save = (body: Parameters<Harness['api']['library']['saveThemeCode']>[0]['body']) => h.api.library.saveThemeCode({ params, body });
  const lottie = JSON.stringify({ v: '5.7.0', fr: 30, ip: 0, op: 60, w: 1080, h: 1080, layers: [] });
  beforeAll(async () => {
    // As on a person's own computer: caption styles are among the files that run inside the pipeline itself.
    h = await startHarness({ allowCustomCode: true, allowThemePython: true });
    h.as(await sign(USER_A));
    await h.api.library.createTheme({ body: { slug: 'my-brand', extends: 'minimal', title: 'Mine' } });
  });
  afterAll(() => h.close());

  it('takes a Lottie animation and lists it as a piece a storyboard can name', async () => {
    expect(await save({ kind: 'lottie', itemId: 'rocket', name: 'Rocket', code: lottie })).toMatchObject({ ok: true, data: { kind: 'lottie', category: 'lottie', itemId: 'rocket', status: 'ready' } });
    expect(await h.storage.readText((await h.db.selectFrom('theme_files').select('storage_key').where('item_id', '=', 'rocket').executeTakeFirstOrThrow()).storage_key)).toBe(lottie);
    const items = await h.api.library.listItems({ params: { slug: 'my-brand', category: 'lottie' }, query: {} });
    expect(items.ok && items.data.items.find((item) => item.id === 'rocket')).toMatchObject({ name: 'Rocket', group: 'Yours', ref: 'lottie/rocket' });
    expect(await save({ kind: 'lottie', itemId: 'bad', name: 'Bad', code: '{"fr": 30}' })).toMatchObject({ status: 422, error: { message: expect.stringContaining('"ip"') } });
    expect(await save({ kind: 'lottie', itemId: 'worse', name: 'Worse', code: 'not json' })).toMatchObject({ status: 422 });
  });

  it('takes a kit and caption styles of its own, one of each, replaced when saved again', async () => {
    expect(await save({ kind: 'kit', itemId: 'anything', name: 'Kit', code: 'export const C = {ink: "#111"};' })).toMatchObject({ ok: true, data: { kind: 'kit', itemId: 'kit' } });
    expect(await save({ kind: 'kit', itemId: 'kit', name: 'Kit', code: 'export const C = {ink: "#222"};' })).toMatchObject({ ok: true });
    expect(await save({ kind: 'captions', itemId: 'styles', name: 'Captions', code: 'export const styles = [{id: "mine", name: "Mine", font: "Inter", css: ""}];' })).toMatchObject({ ok: true, data: { kind: 'captions', itemId: 'styles' } });
    expect(await save({ kind: 'captions', itemId: 'styles', name: 'Captions', code: 'const styles = [];' })).toMatchObject({ status: 422, error: { message: expect.stringContaining('export const styles') } });
    const files = await h.api.library.listThemeFiles({ params });
    expect(files.ok && files.data.files.filter((file) => file.kind === 'kit')).toHaveLength(1);
    // Neither is an item of a category: the theme's overlays are still only its parent's.
    const theme = await h.api.library.getTheme({ params });
    expect(theme.ok && theme.data.categories.some((category) => category.id === 'kit' || category.id === 'art')).toBe(false);
  });

  it('takes painted art as a picture, and nothing else under that name', async () => {
    const added = await h.api.library.addThemeFile({ params, body: { kind: 'art', itemId: 'sky', name: 'Sky', fileName: 'sky.png' } });
    if (!added.ok) throw new Error(added.error.message);
    expect(added.data.upload.url).toMatch(/themes\/[0-9a-f-]{36}\/art\/sky\.png$/);
    expect((await h.api.library.addThemeFile({ params, body: { kind: 'art', itemId: 'script', name: 'x', fileName: 'x.js' } })).status).toBe(422);
  });

  it('reads back the code it holds, and not a picture', async () => {
    const files = await h.api.library.listThemeFiles({ params });
    if (!files.ok) throw new Error(files.error.message);
    const kit = files.data.files.find((file) => file.kind === 'kit')!;
    expect(await h.api.library.readThemeCode({ params: { ...params, id: kit.id } })).toMatchObject({ ok: true, data: { code: 'export const C = {ink: "#222"};', file: { kind: 'kit' } } });
    const art = files.data.files.find((file) => file.kind === 'art')!;
    expect((await h.api.library.readThemeCode({ params: { ...params, id: art.id } })).status).toBe(404);
    // The built-in library's source is on the preview service, which the tests do not run: a path is still checked first.
    expect((await h.api.library.readSource({ query: { path: '../../etc/passwd.js' } })).status).toBe(400);
    expect((await h.api.library.readSource({ query: { path: 'themes/glass/.env.js' } })).status).toBe(400);
    h.as(await sign(USER_B));
    expect((await h.api.library.readThemeCode({ params: { ...params, id: kit.id } })).status).toBe(404);
    h.as(await sign(USER_A));
  });

  it('is refused for someone else’s theme', async () => {
    h.as(await sign(USER_B));
    expect((await save({ kind: 'lottie', itemId: 'rocket', name: 'Rocket', code: lottie })).status).toBe(404);
  });
});

describe('a theme’s own caption styles', () => {
  it('can be named in a storyboard by the ids the file defines, and only by those', async () => {
    const h = await startHarness({ allowCustomCode: true, allowThemePython: true });
    h.as(await sign(USER_A));
    await h.api.library.createTheme({ body: { slug: 'my-brand', extends: 'minimal', title: 'Mine' } });
    const save = (code: string) => h.api.library.saveThemeCode({ params, body: { kind: 'captions', itemId: 'styles', name: 'Captions', code } });
    const problemsWith = async (name: string, changes: Record<string, unknown>) => {
      const created = await h.api.projects.create({ body: { name, storyboard: { ...structuredClone(faceless), theme: 'my-brand', ...changes } as Record<string, unknown> } });
      if (!created.ok) throw new Error(created.error.message);
      return created.data.check.problems;
    };

    // Until there is a file, the parent's.
    expect(await problemsWith('before', { captions: 'marker-slip' })).toEqual(['Unknown caption style "marker-slip". Options: top-line.']);

    const own = `const boxed = (id, name) => ({id, name, font: 'Caveat', backed: true, css: '', render: () => ''});
      export const styles = [{id: 'marker-slip', name: 'Marker slip', font: 'Caveat', css: '', render: () => ''}, boxed('marker-box', 'Marker box')];`;
    expect(await save(own)).toMatchObject({ ok: true, data: { kind: 'captions', defines: ['marker-slip', 'marker-box'] } });
    expect(await problemsWith('slip', { captions: 'marker-slip' })).toEqual([]);
    expect(await problemsWith('box', { captions: 'marker-box' })).toEqual([]);
    // The storyboard refused before is right now, without saving it again.
    const before = await h.api.projects.get({ params: { name: 'before' } });
    expect(before.ok && before.data.check.problems).toEqual([]);

    // In neither file; and the parent's, whose file this one takes the place of: the video would have no captions.
    expect(await problemsWith('neither', { captions: 'sticky-note' })).toEqual(['Unknown caption style "sticky-note". Options: marker-slip, marker-box.']);
    expect(await problemsWith('parents', { captions: 'top-line' })).toEqual(['Unknown caption style "top-line". Options: marker-slip, marker-box.']);

    const listed = await h.api.library.listItems({ params: { slug: 'my-brand', category: 'captions' }, query: {} });
    expect(listed.ok && listed.data.items.map(({ id, name, group, extra }) => ({ id, name, group, extra }))).toEqual([
      { id: 'marker-slip', name: 'Marker slip', group: 'Yours', extra: undefined },
      { id: 'marker-box', name: 'Marker box', group: 'Yours', extra: { backed: true } },
    ]);

    // Saved again, starting from the parent's list: both. A file that is refused changes nothing.
    expect((await save(`import {styles as parent} from '/library/themes/minimal/captions/styles.js';\nexport const styles = [...parent, {id: 'marker-slip'}];`)).ok).toBe(true);
    expect(await save(`export const styles = [{id: ['marker', 'dot'].join('-')}];`)).toMatchObject({ status: 422, error: { message: expect.stringMatching(/^Line 1: the id .* plain text/) } });
    expect(await problemsWith('both', { captions: 'top-line' })).toEqual([]);
    expect(await problemsWith('both-own', { captions: 'marker-slip' })).toEqual([]);

    // Taken away, the theme is back to its parent's.
    const files = await h.api.library.listThemeFiles({ params });
    await h.api.library.deleteThemeFile({ params: { ...params, id: files.ok ? files.data.files[0]!.id : '' } });
    expect(await problemsWith('after', { captions: 'marker-slip' })).toEqual(['Unknown caption style "marker-slip". Options: top-line.']);
    await h.close();
  });

  // A built-in theme's catalog says which of its styles have a box of their own; its styles.js does not. A file that
  // starts as a copy of it must not lose that, or the check warns about a boxed style over a bright picture.
  it('keep the box of a parent’s style the file writes again, and refuse a file whose list the text does not settle', async () => {
    const h = await startHarness({ allowCustomCode: true, allowThemePython: true });
    h.as(await sign(USER_A));
    await h.api.library.createTheme({ body: { slug: 'my-board', extends: 'chalkboard', title: 'Board' } });
    const board = { slug: 'my-board' };
    const save = (code: string) => h.api.library.saveThemeCode({ params: board, body: { kind: 'captions', itemId: 'styles', name: 'Captions', code } });
    const listed = async () => {
      const items = await h.api.library.listItems({ params: { slug: 'my-board', category: 'captions' }, query: {} });
      return items.ok && items.data.items.map(({ id, extra }) => ({ id, backed: extra?.backed === true }));
    };

    const style = (id: string, more = '') => `{id: '${id}', name: '${id}', font: 'Caveat', css: '', render: () => ''${more}}`;
    expect((await save(`export const styles = [${style('chalk-slate')}, ${style('chalk-line')}, ${style('chalk-note', ', backed: false')}, ${style('mine')}];`)).ok).toBe(true);
    expect(await listed()).toEqual([
      { id: 'chalk-slate', backed: true },
      { id: 'chalk-line', backed: false },
      { id: 'chalk-note', backed: false },
      { id: 'mine', backed: false },
    ]);

    // Refused, and what was saved before stands.
    const looped = await save(`export const styles = [${style('chalk-slate')}];\nfor (const id of ['late']) styles.push({id, font: 'Caveat', css: '', render: () => ''});`);
    expect(looped).toMatchObject({ status: 422, error: { message: expect.stringMatching(/^Line 2: the list of caption styles is changed here/) } });
    expect(await listed()).toHaveLength(4);

    // A list exported after it is written is a list all the same: the video imports `styles` either way.
    expect(await save(`const styles = [${style('chalk-word')}, ${style('mine')}];\nexport {styles};`)).toMatchObject({ ok: true, data: { defines: ['chalk-word', 'mine'] } });
    expect(await listed()).toEqual([
      { id: 'chalk-word', backed: true },
      { id: 'mine', backed: false },
    ]);
    expect(await save(`const styles = [${style('mine')}];`)).toMatchObject({ status: 422, error: { message: expect.stringContaining('Caption styles export a list: export const styles = [{id: "marker-slip"') } });
    await h.close();
  });

  it('are refused where the service does not run each job in isolation, with the reason, while a kit is still taken', async () => {
    const h = await startHarness({ allowCustomCode: true });
    h.as(await sign(USER_A));
    await h.api.library.createTheme({ body: { slug: 'my-brand', extends: 'minimal', title: 'Mine' } });
    const refused = await h.api.library.saveThemeCode({ params, body: { kind: 'captions', itemId: 'styles', name: 'Captions', code: 'export const styles = [{id: "mine", name: "Mine", font: "Inter", css: ""}];' } });
    expect(refused.status).toBe(422);
    expect(!refused.ok && refused.error.message).toMatch(/your own computer/);
    expect(!refused.ok && refused.error.message).toMatch(/one of the theme’s caption styles/);
    expect(h.storage.keys().some((key) => key.endsWith('/captions/styles.js'))).toBe(false);

    // One kept from when the service did allow them: the video is made with the parent's, so the parent's are checked.
    const theme = await h.db.selectFrom('themes').select('id').where('slug', '=', 'my-brand').executeTakeFirstOrThrow();
    await h.db.insertInto('theme_files').values({ theme_id: theme.id, owner_id: USER_A, kind: 'captions', category: 'captions', item_id: 'styles', name: 'Captions', meta: JSON.stringify({ items: [{ id: 'mine' }] }), file_name: 'styles.js', storage_key: 'old', status: 'ready' }).execute();
    const captions = await h.api.library.listItems({ params: { slug: 'my-brand', category: 'captions' }, query: {} });
    expect(captions.ok && captions.data.items.map((item) => item.id)).toEqual(['top-line']);
    // The kit runs only in the browser that draws the pieces.
    expect(await h.api.library.saveThemeCode({ params, body: { kind: 'kit', itemId: 'kit', name: 'Kit', code: 'export const C = {ink: "#111"};' } })).toMatchObject({ ok: true });
    await h.close();
  });
});

describe('a theme’s own Python effects and transitions', () => {
  const effects = 'import numpy as np\n\ndef ink_wash(img, progress, amount, frame, seed):\n    return img\n\nEFFECTS = {"ink_wash": ink_wash}\n';
  const transitions = 'PALETTE = {"backdrop": "#101014"}\nPIXEL = {"paper_tear": "vec3 transition(vec2 uv) { return getA(uv); }"}\n';
  const items = [{ id: 'ink_wash', name: 'Ink wash', description: 'Footage as a wet ink drawing.' }];

  it('are refused where the service does not run each job in isolation, with the reason', async () => {
    const h = await startHarness({ allowCustomCode: true });
    h.as(await sign(USER_A));
    await h.api.library.createTheme({ body: { slug: 'my-brand', extends: 'minimal', title: 'Mine' } });
    const refused = await h.api.library.saveThemeCode({ params, body: { kind: 'effects', itemId: 'theme_effects', name: 'Effects', code: effects, items } });
    expect(refused.status).toBe(422);
    expect(!refused.ok && refused.error.message).toMatch(/your own computer/);
    expect(h.storage.keys().some((key) => key.endsWith('.py'))).toBe(false);
    await h.close();
  });

  it('are kept as the theme’s own files where they are allowed, and a storyboard can name what they define', async () => {
    const h = await startHarness({ allowCustomCode: true, allowThemePython: true });
    h.as(await sign(USER_A));
    await h.api.library.createTheme({ body: { slug: 'my-brand', extends: 'minimal', title: 'Mine' } });
    const save = (body: Parameters<Harness['api']['library']['saveThemeCode']>[0]['body']) => h.api.library.saveThemeCode({ params, body });

    expect(await save({ kind: 'effects', itemId: 'theme_effects', name: 'Effects', code: effects, items })).toMatchObject({ ok: true, data: { kind: 'effects', category: 'effects', fileName: 'theme_effects.py' } });
    expect(h.storage.keys().some((key) => key.endsWith('/effects/theme_effects.py'))).toBe(true);
    const listed = await h.api.library.listItems({ params: { slug: 'my-brand', category: 'effects' }, query: { search: 'ink' } });
    expect(listed.ok && listed.data.items[0]).toMatchObject({ id: 'ink_wash', group: 'Yours' });

    expect(await save({ kind: 'transitions', itemId: 'theme_transitions', name: 'Transitions', code: transitions, items: [{ id: 'paper_tear' }] })).toMatchObject({ ok: true, data: { kind: 'transitions', fileName: 'theme_transitions.py' } });
    const cuts = await h.api.library.listItems({ params: { slug: 'my-brand', category: 'transitions' }, query: { search: 'paper' } });
    expect(cuts.ok && cuts.data.items[0]).toMatchObject({ id: 'paper_tear', group: 'Yours' });

    // Saved again, it replaces the file: one of each.
    await save({ kind: 'effects', itemId: 'theme_effects', name: 'Effects', code: effects, items });
    const files = await h.api.library.listThemeFiles({ params });
    expect(files.ok && files.data.files.filter((file) => file.kind === 'effects')).toHaveLength(1);

    // What the file must hold, and that every listed name is really in it.
    expect((await save({ kind: 'effects', itemId: 'theme_effects', name: 'Effects', code: 'print(1)', items })).status).toBe(422);
    expect((await save({ kind: 'effects', itemId: 'theme_effects', name: 'Effects', code: effects, items: [] })).status).toBe(422);
    expect((await save({ kind: 'effects', itemId: 'theme_effects', name: 'Effects', code: effects, items: [{ id: 'not_there' }] })).status).toBe(422);
    expect((await save({ kind: 'transitions', itemId: 'theme_transitions', name: 'T', code: 'x = 1', items: [] })).status).toBe(422);

    h.as(await sign(USER_B));
    expect((await save({ kind: 'effects', itemId: 'theme_effects', name: 'Effects', code: effects, items })).status).toBe(404);
    await h.close();
  });
});
