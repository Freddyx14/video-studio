import { builtinCatalog, indexCatalog, resolveCustomTheme } from '@contentskills/library';
import { describe, expect, it } from 'vitest';
import { checkProject, type CheckInput, type Storyboard } from '../src';
import faceless from './fixtures/faceless-ai-voice.storyboard.json' with { type: 'json' };
import talkingHead from './fixtures/talking-head.storyboard.json' with { type: 'json' };

const catalog = indexCatalog(builtinCatalog);
const base = {
  themes: (slug: string) => catalog.get(slug),
  shared: catalog.get('shared')!,
  safeZone: builtinCatalog.safeZone,
};
const check = (storyboard: Storyboard, more: Partial<CheckInput> = {}) => checkProject({ ...base, storyboard, ...more });
const copy = <T>(value: T): T => structuredClone(value);

describe('the real example storyboards', () => {
  it('passes the faceless example and prints its running order', () => {
    const result = check(faceless);
    expect(result.problems).toEqual([]);
    expect(result.summary).toContain(`"${faceless.title}" · ${faceless.shots.length} shots`);
    expect(result.summary).toContain('Storyboard is valid.');
    expect(result.summary).toContain('Sections:');
  });

  it('passes the talking-head example, which is marked as built on its cut', () => {
    const result = check(talkingHead, { edl: { duration: { after: 36.167 } }, faces: { duration: 36.167 } });
    expect(result.problems).toEqual([]);
    expect(result.summary).toContain('footage, 36.167s');
  });
});

describe('what the checker catches', () => {
  it('suggests the close spelling of a mistyped candidate field, and none for an unrelated one', () => {
    const broken = copy(faceless) as Storyboard;
    const shot = broken.shots[0];
    Object.assign(shot.candidates[0], { overlays: [], efects: {}, unrelated: true });
    const label = `Shot "${shot.id}", candidate 1`;
    const fields = 'A candidate has "visual", "overlay", "background", "effect", "status".';
    expect(check(broken).problems).toEqual([
      `${label}: "overlays" is not a candidate field, so it would not be drawn. Did you mean "overlay"? ${fields}`,
      `${label}: "efects" is not a candidate field, so it would not be drawn. Did you mean "effect"? ${fields}`,
      `${label}: "unrelated" is not a candidate field, so it would not be drawn. ${fields}`,
    ]);
  });

  it('names a piece, sound or theme that does not exist', () => {
    const broken = copy(faceless) as Storyboard;
    broken.shots[1].candidates[0].background.piece = 'scenes/does-not-exist';
    broken.shots[1].sounds = [{ name: 'kazoo', at: 0 }];
    const { problems } = check(broken);
    expect(problems.some((problem) => problem.includes('scenes/does-not-exist'))).toBe(true);
    expect(problems.some((problem) => problem.includes('"kazoo" is not in'))).toBe(true);

    expect(check({ ...faceless, theme: 'nope' }).problems).toEqual(['No such theme "nope". List the themes to see which exist.']);
  });

  it('names a candidate field it does not know instead of dropping it', () => {
    const broken = copy(faceless) as Storyboard;
    broken.shots[0].candidates[0].overlays = [{ piece: 'scenes/backdrop' }];
    broken.shots[1].candidates[0].caption = 'x';
    const { problems } = check(broken);
    expect(problems.some((problem) => problem.includes('"overlays" is not a candidate field') && problem.includes('Did you mean "overlay"?'))).toBe(true);
    expect(problems.some((problem) => problem.includes('"caption" is not a candidate field') && !problem.includes('Did you mean'))).toBe(true);
  });

  it('names a candidate or a shot that is not an object, and still checks the rest', () => {
    const first = `Shot "${faceless.shots[0]!.id}"`;
    const isCandidate = 'A candidate is an object with "visual", "overlay", "background", "effect", "status".';
    const withCandidate = (value: unknown) => {
      const broken = copy(faceless) as Storyboard;
      broken.shots[0].candidates[0] = value;
      return check(broken).problems;
    };
    expect(withCandidate(null)).toEqual([`${first}, candidate 1: is null, not a candidate. ${isCandidate}`]);
    expect(withCandidate('scenes/backdrop')).toEqual([`${first}, candidate 1: is the text "scenes/backdrop", not a candidate. ${isCandidate}`]);
    expect(withCandidate(5)).toEqual([`${first}, candidate 1: is the number 5, not a candidate. ${isCandidate}`]);
    expect(withCandidate([])).toEqual([`${first}, candidate 1: is a list, not a candidate. ${isCandidate}`]);

    // One malformed entry is one problem, and the mistakes after it are still found.
    const several = copy(faceless) as Storyboard;
    several.shots[0].candidates[0] = null;
    several.shots[1].candidates[0].background.piece = 'scenes/does-not-exist';
    several.shots[2].candidates.push(null);
    expect(check(several).problems).toEqual([
      `${first}, candidate 1: is null, not a candidate. ${isCandidate}`,
      `Shot "${faceless.shots[1]!.id}", candidate 1: background piece "scenes/does-not-exist" is not in the storyboard theme.`,
      `Shot "${faceless.shots[2]!.id}", candidate 2: is null, not a candidate. ${isCandidate}`,
    ]);

    // "candidates" that is not a list at all.
    for (const value of [null, {}, 'scenes/backdrop']) {
      const broken = copy(faceless) as Storyboard;
      broken.shots[0].candidates = value;
      expect(check(broken).problems).toEqual([`${first}: needs "candidates", a list of one or more pieces to try for this line.`]);
    }

    // A shot that is not a shot.
    for (const [value, what] of [[null, 'null'], ['hook', 'the text "hook"'], [[], 'a list']] as const) {
      const broken = copy(faceless) as Storyboard;
      broken.shots[0] = value;
      expect(check(broken).problems).toEqual([`Shot 1: is ${what}, not a shot. A shot is an object with "id", "narration" (or "duration") and "candidates".`]);
    }
  });

  it('refuses a raw take that was never cut, unless it says it is uncut', () => {
    expect(check(talkingHead).problems[0]).toContain('The footage was never cut');
    const uncut = copy(talkingHead) as Storyboard;
    uncut.footage.uncut = true;
    expect(check(uncut).problems).toEqual([]);
  });

  it('keeps footage overlays out of the apps’ top bar', () => {
    const story = copy(talkingHead) as Storyboard;
    story.footage.uncut = true;
    story.overlays[0].region = { x: 100, y: 40, width: 600, height: 300 };
    delete story.overlays[0].cutaway;
    delete story.overlays[0].behind;
    expect(check(story).problems.some((problem) => problem.includes("under the app's top bar"))).toBe(true);
  });

  it('holds a plan to completeness and variety', () => {
    const story = { ...copy(faceless), plan: 'plan.json' } as Storyboard;
    delete story.visuals; // the example is text-led on purpose, which waives variety
    expect(check(story).problems[0]).toContain('asks for a visual plan');

    const beats = Array.from({ length: 6 }, (_, i) => ({ at: i, said: `line ${i}`, idea: 'x', visual: 'words', kind: 'text', piece: i % 2 ? 'scenes/backdrop' : 'scenes/before-after' }));
    const { problems } = check(story, { plan: { beats } });
    expect(problems.some((problem) => problem.includes('three "text" moments in a row'))).toBe(true);
    expect(problems.some((problem) => problem.includes('uses only text'))).toBe(true);
    expect(problems.some((problem) => problem.includes('explain with a picture'))).toBe(true);
  });

  it('reports malformed input as a problem instead of throwing', () => {
    expect(check([] as unknown as Storyboard).problems).toHaveLength(1);
    expect(check({ title: 'x', theme: 'minimal', shots: 'no' }).problems.length).toBeGreaterThan(0);
  });
});

describe('styles', () => {
  it('lets a style repaint only the theme it was made for', () => {
    const colours = { colors: { accent: '#FFD23F' }, fonts: { display: 'Montserrat' } };
    expect(check({ ...faceless, style: colours }).problems[0]).toContain('would repaint the "minimal" theme');
    expect(check({ ...faceless, style: { ...colours, theme: 'minimal' } }).problems).toEqual([]);
    expect(check({ ...faceless, style: { fonts: { display: 'Montserrat' }, pace: {} } }).problems).toEqual([]);
    // A video that exists keeps re-making under the style it was made with.
    expect(check({ ...faceless, style: colours }, { made: true }).problems).toEqual([]);
  });

  it('needs the profile to exist when the storyboard names it, and knows no other names', () => {
    expect(check({ ...faceless, style: 'profile' }).problems[0]).toContain('no style profile yet');
    expect(check({ ...faceless, style: 'profile' }, { style: { fonts: { display: 'Sora' } } }).problems).toEqual([]);
    expect(check({ ...faceless, style: 'someone-elses' }).problems[0]).toContain('does not exist');
  });
});

describe('custom themes', () => {
  it('checks a storyboard in a custom theme against its parent’s pieces', () => {
    const custom = resolveCustomTheme(
      { slug: 'my-brand', title: 'Mine', summary: null, extends: 'minimal', manifest: { colors: { accent: '#FF0066' } } },
      catalog.get('minimal')!,
    );
    const themes = (slug: string) => (slug === 'my-brand' ? custom : catalog.get(slug));
    expect(check({ ...faceless, theme: 'my-brand' }, { themes }).problems).toEqual([]);
  });
});
