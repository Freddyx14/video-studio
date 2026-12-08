import {card, fade, grow, sway, put, enter, count, num, fig, rect, dot, slab, path, lines, wrap, fit, measure, scribble, span, clamp, easeIn, C, F} from './_card.js';

// One figure on a tear-off calendar block: the block springs in with its red binding and rings, pages rip off and
// tumble away while the figure counts up on each new leaf, then a red marker circles the final one. Underneath, a
// grotesque line says what it is (one *key* word in red italic) with a small mono caption.
// Props: unit (section strip), value (number or string with digits, e.g. "2,400" or "4.5"), prefix, suffix, line,
// caption, note, index, field, clear. (No `title`: the figure is the headline.)
export const meta = {duration: 4};
export const defaults = {unit: 'Illustrative · the number', value: '2,400', prefix: '', suffix: '', line: 'hours saved, *every* month', caption: 'across the whole team', note: 'Illustrative data', index: '03', field: 'paper', clear: false};

export function mount(el, props = defaults) {
  const pg = card(el, {...props, title: ''}), {ink, body: g, st} = pg, full = `${props.prefix ?? ''}${props.value}${props.suffix ?? ''}`;
  const X = 150, W = 700, Y = 178, H = 440, BAND = 96, block = g.append('g'), FIG = {font: F.grot, weight: 900, track: -.04};
  rect(block, X + 26, Y + 40, W - 52, H, C.fog, 24); slab(st, block, X + 13, Y + 20, W - 26, H, {r: 26, fill: C.stone});
  const size = Math.min(270, fit(full, W - 130, 270, FIG)), base = Y + BAND + (H - BAND) / 2 + size * .36;
  const leaf = str => {
    const l = block.append('g'); slab(st, l, X, Y, W, H, {r: 28});
    path(l, `M${X} ${Y + BAND}V${Y + 28}Q${X} ${Y} ${X + 28} ${Y}H${X + W - 28}Q${X + W} ${Y} ${X + W} ${Y + 28}V${Y + BAND}Z`, {fill: ink.hot});
    for (let i = 0; i < 13; i++) dot(l, X + 38 + i * (W - 76) / 12, Y + BAND + 18, 5, C.fog);
    return {l, n: num(l, 500, base, str, {size, anchor: 'middle', color: C.ink, track: -.04})};
  };
  const main = leaf('');
  // the leaves that will be torn off, lowest first so the first to go is on top
  const torn = [.62, .4, .2].map(q => leaf(`${props.prefix ?? ''}${count(props.value, q)}${props.suffix ?? ''}`)).reverse();
  const rings = block.append('g'); for (const cx of [X + 150, X + W - 150]) { dot(rings, cx, Y + 50, 17, C.night); rect(rings, cx - 11, Y - 34, 22, 88, C.ink, 11); }
  const ring = scribble(block, 500, base - size * .36, Math.min(W / 2 - 24, measure(full, size, FIG) / 2 + 52), size * .58, {color: ink.hot, width: 9});
  const bottom = pg.y1 + 2, cap = props.caption ? fig(g, 500, bottom, `// ${props.caption}`, {size: 28, anchor: 'middle', color: ink.sub}) : null;
  let ls = Math.min(76, fit(props.line ?? '', pg.w, 76)), arr = [props.line ?? ''];
  if (ls < 60) { ls = 64; arr = wrap(props.line ?? '', ls, pg.w).slice(0, 2); ls = Math.min(ls, fit(arr, pg.w, ls)); }
  const say = lines(st, g, arr, 500, Y + H + (arr.length > 1 ? 62 : 96), ls, {color: ink.fg, accent: ink.accent, anchor: 'middle'});
  const tears = [.82, .58, .34];       // by torn[] index: the top leaf (last) goes first
  return {seek(t) {
    pg.seek(t); enter(block, t, .08, 500, Y + H / 2, {tilt: 7, dy: 130, from: .65, rest: sway(t, 1, 1.5) * .8});
    main.n.text(`${props.prefix ?? ''}${count(props.value, .62 + .38 * grow(t, .86, .5))}${props.suffix ?? ''}`);
    torn.forEach((p, i) => {
      const d = span(t, tears[i], .5), a = easeIn(d), dir = i % 2 ? 1 : -1;
      put(p.l, dir > 0 ? X : X + W, Y + BAND, {r: dir * a * 34, dx: dir * a * 640, dy: a * 520 - Math.sin(d * Math.PI) * 70, o: d >= 1 ? 0 : 1 - clamp((d - .6) / .4)});
    });
    ring.draw(grow(t, 1.35, .45)); say.seek(t, .75, null, .1, .5); cap?.attr('opacity', fade(t, 1.1, .3));
  }};
}
