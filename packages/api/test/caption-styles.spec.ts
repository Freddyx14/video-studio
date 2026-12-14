import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readCaptionStyles, type CaptionStyleEntry } from '../src/lib/caption-styles';

const themesDir = join(import.meta.dirname, '../../../library/themes');
const parent: CaptionStyleEntry[] = [{ id: 'top-line', name: 'Top line' }, { id: 'chalk-slate', backed: true }];
const read = (code: string) => readCaptionStyles(code, (slug) => (slug === 'minimal' ? parent : undefined));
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
  it.each(readdirSync(themesDir).filter((name) => existsSync(join(themesDir, name, 'captions/styles.js'))))('finds every style of the built-in theme %s', (name) => {
    const catalog = JSON.parse(readFileSync(join(themesDir, name, 'captions/catalog.json'), 'utf8')) as { items: { id: string }[] };
    expect(ids(readFileSync(join(themesDir, name, 'captions/styles.js'), 'utf8')).sort()).toEqual(catalog.items.map((item) => item.id).sort());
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

  it('gives up on a file written to never end, rather than following it', () => {
    const doubling = Array.from({ length: 11 }, (_, n) => `const l${n} = [${Array(40).fill(`...l${n + 1}`).join(',')}];`).join('\n');
    expect(problem(`${doubling}\nconst l11 = [{id: 'x'}];\nexport const styles = l0;`)).toContain('too tangled');
    expect(problem(`const again = (id) => again(id);\nexport const styles = [again('x')];`)).toContain('too tangled');
    expect(problem('const a = b; const b = a;\nexport const styles = [a];')).toContain('cannot be read');
    expect(problem(`export const styles = ${'['.repeat(100_000)}`)).toContain('not valid JavaScript');
  });
});
