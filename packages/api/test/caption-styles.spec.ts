import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readCaptionStyles, type CaptionStyleEntry } from '../src/lib/caption-styles';

const themesDir = join(import.meta.dirname, '../../../library/themes');
const parent: CaptionStyleEntry[] = [{ id: 'top-line', name: 'Top line' }, { id: 'chalk-slate', backed: true }];
/** `madeFrom`: the built-in theme the file's own theme is made from. */
const read = (code: string, madeFrom?: string) => readCaptionStyles(code, (slug) => (slug === 'minimal' ? parent : undefined), madeFrom);
const ids = (code: string) => {
  const result = read(code);
  if (result.t === 'invalid') throw new Error(result.message);
  return result.items.map((item) => item.id);
};
const problem = (code: string) => {
  const result = read(code);
  return result.t === 'invalid' ? result.message : `read: ${result.items.map((item) => item.id).join(', ')}`;
};

describe('reading caption styles from a theme’s own file', () => {
  // The built-in themes are what people start from, and each lists its ids in its catalog: the two must agree.
  // Which styles have a box of their own is in the catalog and not in the file, so a copy of the file, saved into a
  // theme made from that one, must get it from there.
  it.each(readdirSync(themesDir).filter((name) => existsSync(join(themesDir, name, 'captions/styles.js'))))('finds every style of the built-in theme %s, and a copy of its file keeps which have a box of their own', (name) => {
    const catalog = JSON.parse(readFileSync(join(themesDir, name, 'captions/catalog.json'), 'utf8')) as { items: { id: string; backed?: boolean }[] };
    const code = readFileSync(join(themesDir, name, 'captions/styles.js'), 'utf8');
    expect(ids(code).sort()).toEqual(catalog.items.map((item) => item.id).sort());

    const boxed = (items: { id: string; backed?: boolean }[]) => items.filter((item) => item.backed === true).map((item) => item.id).sort();
    const copy = readCaptionStyles(code, () => catalog.items.map(({ id, backed }) => ({ id, ...(backed === true ? { backed: true as const } : {}) })), name);
    expect(copy.t === 'ok' && boxed(copy.items)).toEqual(boxed(catalog.items));
  });

  it('reads the name, the description and whether a style has a box of its own, and runs nothing', () => {
    const code = `
      // id: "in-a-comment"
      globalThis.captionStylesRan = true;
      const SLIP = 'marker-slip';
      const boxed = (id, name, paint = {}) => { const font = 'Caveat'; return {id, name, font, backed: true, css: \`.cap-\${id}{id: 'in-the-css'}\`}; };
      export const styles = [
        {id: SLIP, name: \`Marker slip\`, description: 'A strip of marker.', font: 'Caveat', css: 'x', render: () => ({id: 'in-a-function'})},
        boxed('paper-box', 'Paper box', {ink: '#111'}),
      ];
      styles.push({...boxed('wide-box', 'Wide box'), backed: false});
    `;
    expect(read(code)).toEqual({
      t: 'ok',
      items: [
        { id: 'marker-slip', name: 'Marker slip', description: 'A strip of marker.' },
        { id: 'paper-box', name: 'Paper box', backed: true },
        { id: 'wide-box', name: 'Wide box' },
      ],
    });
    expect((globalThis as { captionStylesRan?: boolean }).captionStylesRan).toBeUndefined();
  });

  it('reads a table of values made into styles', () => {
    expect(ids(`export const styles = ['thin', 'wide'].map((id) => ({id}));`)).toEqual(['thin', 'wide']);
    expect(ids(`const rows = [{key: 'thin', label: 'Thin'}, {key: 'wide'}];\nexport const styles = [{id: 'first'}, ...rows.map(({key: id, label = 'None'}) => ({id, name: label}))];`)).toEqual(['first', 'thin', 'wide']);
    expect(problem(`export const styles = [['Thin', 'thin'], ['Wide']].map(([name, id]) => ({id, name}));`)).toMatch(/^Line 1: the id /);
  });

  it('takes in the list of a built-in theme, and the theme’s own style wins over one of the same name', () => {
    const from = (path: string) => `import {styles as parent} from '${path}'; export const styles = [{id: 'top-line', name: 'Mine'}, ...parent];`;
    for (const path of ['/library/themes/minimal/captions/styles.js', '../../minimal/captions/styles.js']) {
      expect(read(from(path))).toEqual({ t: 'ok', items: [{ id: 'top-line', name: 'Mine' }, { id: 'chalk-slate', backed: true }] });
    }
    expect(problem(from('/library/themes/nowhere/captions/styles.js'))).toContain('Line 1: these caption styles cannot be read');
    expect(problem(from('https://example.com/minimal/captions/styles.js'))).toContain('cannot be read');
  });

  it('refuses a style whose id it cannot read, with the line and what to write', () => {
    expect(problem(`export const styles = [\n  {id: 'fine'},\n  {id: 'sl' + 'ip'},\n];`)).toMatch(/^Line 3: the id .* as plain text/);
    expect(problem(`export const styles = [\n  {name: 'No id'},\n];`)).toMatch(/^Line 2: the id /);
    expect(problem(`export const styles = 'a b'.split(' ').map((id) => ({id}));`)).toContain('cannot be read');
    expect(problem(`export const styles = [{id: 'a"b'}];`)).toContain('cannot be a caption style’s id');
    expect(problem('export const styles = [];')).toContain('empty');
    expect(problem('const styles = [{id: "kept-inside"}];\nexport const other = 1;')).toContain('Caption styles export a list');
    expect(problem('export const styles = [{id: "a"};')).toMatch(/not valid JavaScript: .* on line 1/);
  });

  // Each of these was once read as "a" alone, the check then refused a storyboard that named "b", and the video drew it.
  it('refuses a list that is changed where the text does not say what is added, with the line', () => {
    expect(problem(`export const styles = [{id: 'a'}];\nfor (const id of ['b']) styles.push({id});`)).toMatch(/^Line 2: the list of caption styles is changed here .* styles\.push\(\{id: "marker-slip"/);
    expect(problem(`export const styles = [{id: 'a'}];\nif (globalThis.wide) {\n  styles.push({id: 'b'});\n}`)).toMatch(/^Line 3: the list /);
    expect(problem(`export const styles = [{id: 'a'}];\nconst more = () => styles.push({id: 'b'});\nmore();`)).toMatch(/^Line 2: the list /);
    expect(problem(`export const styles = [{id: 'a'}];\nstyles.unshift({id: 'b'});`)).toMatch(/^Line 2: the list /);
    expect(problem(`export const styles = [{id: 'a'}, {id: 'b'}];\n\nstyles.splice(0, 1);`)).toMatch(/^Line 3: the list /);
    expect(problem(`export let styles = [{id: 'a'}];\nstyles = styles.concat({id: 'b'});`)).toMatch(/^Line 2: the list /);
    expect(problem(`export const styles = [{id: 'a'}];\nstyles[0].id = 'b';`)).toMatch(/^Line 2: the list /);
    expect(problem(`export const styles = [{id: 'a'}];\nstyles.length = 0;`)).toMatch(/^Line 2: the list /);
    expect(problem(`export const styles = [{id: 'a'}];\nconst add = 'push';\nstyles[add]({id: 'b'});`)).toMatch(/^Line 3: the list /);
    // A push on a line of its own is followed, and reading the list is no change to it.
    expect(ids(`export const styles = [{id: 'a'}];\nstyles.push({id: 'b'}, {id: 'c'});\nexport const count = styles.length, first = styles.find((style) => style.id === 'a'), names = styles.map((style) => style.name);`)).toEqual(['a', 'b', 'c']);
  });

  // These were once read as "real", "a", "a", "a" and "a": none is the id the file gives the style.
  it('refuses an id the file may not give the style, rather than guessing it', () => {
    expect(problem(`const make = (id) => {\n  id = 'p-' + id;\n  return {id};\n};\nexport const styles = [make('real')];`)).toMatch(/^Line 5: the id .* What "id" holds is changed on line 2/);
    expect(problem(`let which = 'a';\nwhich = 'b';\nexport const styles = [{id: which}];`)).toMatch(/^Line 3: the id .* What "which" holds is changed on line 2/);
    expect(problem(`const base = {id: 'a'};\nbase.id = 'b';\nexport const styles = [base];`)).toMatch(/^Line 3: the id .* What "base" holds is changed on line 2/);
    expect(problem(`import {base} from './base.js';\nexport const styles = [\n  {id: 'a',\n   ...base},\n];`)).toMatch(/^Line 3: the id .* What line 4 puts into this style cannot be read .* write the id after it/);
    expect(problem(`const key = globalThis.key;\nexport const styles = [{id: 'a', [key]: 'b'}];`)).toMatch(/^Line 2: the id .* What line 2 puts into this style/);
    expect(problem(`const make = (id, big) => {\n  if (big) return {id: id + '-big'};\n  return {id};\n};\nexport const styles = [make('a', true)];`)).toMatch(/^Line 5: the id .* Its helper returns in more than one place \(line 2\)/);
    // The id written after what cannot be read stands, and so does one beside a spread that can be read.
    expect(ids(`import {base} from './base.js';\nconst shared = {font: 'Inter', name: 'Shared'};\nexport const styles = [{...base, id: 'a'}, {id: 'b', ...shared}, {...{id: 'x'}, id: 'c'}];`)).toEqual(['a', 'b', 'c']);
    // A name given a new value elsewhere does not stop an id written as plain text, here or in a helper.
    expect(ids(`let n = 0;\nn += 1;\nconst make = (id) => ({id, render: () => { let out = ''; out += id; return out; }});\nexport const styles = [make('a'), {id: 'b'}];`)).toEqual(['a', 'b']);
  });

  // What a name holds where it is used, not what a name of the same spelling holds further out. These were once read
  // as "top", "top", "top", "a", "a", "a" alone, "a", and the parent's whole list.
  it('follows a name to what it holds where it is used, or refuses', () => {
    expect(problem(`const id = 'top';\nconst make = ({['i' + 'd']: id}) => ({id});\nexport const styles = [make({id: 'real'})];`)).toMatch(/^Line 3: the id /);
    expect(problem(`const id = 'top';\nconst make = (row) => {\n  const {id} = row;\n  return {id};\n};\nexport const styles = [make({id: 'real'})];`)).toMatch(/^Line 6: the id /);
    expect(ids(`const first = 'top';\nconst make = (first, id = first) => ({id});\nexport const styles = [make('real')];`)).toEqual(['real']);
    expect(ids(`const make = ({id}) => ({id});\nexport const styles = [make({id: 'a', id: 'b'})];`)).toEqual(['b']);
    expect(problem(`import {base} from './base.js';\nconst make = ({id}) => ({id});\nexport const styles = [make({id: 'a', ...base})];`)).toMatch(/^Line 3: the id /);
    expect(problem(`const rows = [['a']];\nrows.push(['b']);\nexport const styles = rows.map(([id]) => ({id}));`)).toMatch(/^Line 3: these caption styles cannot be read .* What "rows" holds is changed on line 2/);
    expect(problem(`const base = {id: 'a'};\nObject.assign(base, {id: 'b'});\nexport const styles = [base];`)).toMatch(/^Line 3: the id .* What "base" holds is changed on line 2/);
    expect(problem(`import {styles as parent} from '/library/themes/minimal/captions/styles.js';\nparent.pop();\nexport const styles = [...parent, {id: 'mine'}];`)).toMatch(/^Line 3: these caption styles cannot be read .* What "parent" holds is changed on line 2/);
    // What is left of a row after its id is taken out is read too.
    expect(read(`const rows = [{id: 'a', name: 'A', backed: true}, {id: 'b'}];\nexport const styles = rows.map(({id, ...rest}) => ({id, ...rest, render: () => ''}));`)).toEqual({ t: 'ok', items: [{ id: 'a', name: 'A', backed: true }, { id: 'b' }] });
  });

  it('reads a file whose names are changed through a chain as long as the file, without falling over', () => {
    expect(ids(`export const styles = [{id: 'a'}];\nconst deep = {};\ndeep${'.a'.repeat(100_000)} = 1;`)).toEqual(['a']);
  });

  it('keeps the box of a style that has the id of one of the parent theme’s, unless the file says', () => {
    const copy = `export const styles = [{id: 'chalk-slate', name: 'Slate'}, {id: 'top-line'}, {id: 'mine'}];\nstyles.push({id: 'pushed', backed: true});`;
    expect(read(copy, 'minimal')).toEqual({ t: 'ok', items: [{ id: 'chalk-slate', name: 'Slate', backed: true }, { id: 'top-line' }, { id: 'mine' }, { id: 'pushed', backed: true }] });
    // Its box taken away, said in the file.
    expect(read(`export const styles = [{id: 'chalk-slate', backed: false}];`, 'minimal')).toEqual({ t: 'ok', items: [{ id: 'chalk-slate' }] });
    // A theme made from another one has nothing to keep.
    const unboxed = { t: 'ok', items: [{ id: 'chalk-slate', name: 'Slate' }, { id: 'top-line' }, { id: 'mine' }, { id: 'pushed', backed: true }] };
    expect(read(copy, 'blank')).toEqual(unboxed);
    expect(read(copy)).toEqual(unboxed);
  });

  it('reads a list that is exported after it is written, under its own name or another', () => {
    expect(ids(`const styles = [{id: 'a'}];\nstyles.push({id: 'b'});\nexport {styles};`)).toEqual(['a', 'b']);
    expect(ids(`const mine = [{id: 'a'}];\nmine.push({id: 'b'});\nexport {mine as styles};`)).toEqual(['a', 'b']);
    expect(problem(`const mine = [{id: 'a'}];\nfor (const id of ['b']) mine.push({id});\nexport {mine as styles};`)).toMatch(/^Line 2: the list .* mine\.push\(/);
    expect(problem(`const styles = [{id: 'a'}];\nexport {styles as other};`)).toContain('Caption styles export a list');
    expect(problem(`export {styles} from './other.js';`)).toContain('Caption styles export a list');
  });

  it('gives up on a file written to never end, rather than following it', () => {
    const doubling = Array.from({ length: 11 }, (_, n) => `const l${n} = [${Array(40).fill(`...l${n + 1}`).join(',')}];`).join('\n');
    expect(problem(`${doubling}\nconst l11 = [{id: 'x'}];\nexport const styles = l0;`)).toContain('too tangled');
    expect(problem(`const again = (id) => again(id);\nexport const styles = [again('x')];`)).toContain('too tangled');
    expect(problem('const a = b; const b = a;\nexport const styles = [a];')).toContain('cannot be read');
    expect(problem(`export const styles = ${'['.repeat(100_000)}`)).toContain('not valid JavaScript');
  });
});
