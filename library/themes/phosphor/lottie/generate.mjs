#!/usr/bin/env node
// Writes the phosphor theme's original Lottie accents in animations/*.json.
// Authored as code so they stay small, editable and licence-clean. The look follows the theme kit (kit.js): night
// terminal HUD marks in outline with a soft lime glow (segmented meters, brackets, reticles, spinners, block cursors,
// window frames), and its motion: flicker-on with hard cuts, CRT line open and collapse, segments lighting in steps,
// signal pulses. Nothing bounces or casts a shadow. The colours below are the kit's (theme.json); they are repeated
// here because the kit is a browser module and this file runs in Node.
// Run: node library/themes/phosphor/lottie/generate.mjs
import {readFileSync as readScene} from 'node:fs';
import {writeFileSync, mkdirSync} from 'node:fs';

const P = {paper: '#0B0D10', stone: '#12161B', fog: '#27303A', ink: '#F2F5EE', umber: '#9AA7B2', wine: '#8FCC1B', lime: '#C6FF3D', blush: '#26330F', rule: '#3A4652'};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const rgba = h => rgb(h).concat(1);
const arr = v => Array.isArray(v) ? v : [v];

// Keyframes: [[frame, value, ease?], ...]. ease (for the move out of that key): 'glide' quart-out (default),
// 'io' cubic in-out, 'in' cubic in (exits), 'lin' linear, 'hold' a hard cut.
const EASE = {glide: [[.25, 1], [.5, 1]], io: [[.65, 0], [.35, 1]], in: [[.55, 0], [.85, .3]], lin: [[0, 0], [1, 1]]};
const keys = frames => ({a: 1, k: frames.map(([t, s, e = 'glide'], i) => {
  if (i === frames.length - 1) return {t, s: arr(s)};
  if (e === 'hold') return {t, s: arr(s), h: 1};
  const [o, ii] = EASE[e]; return {t, s: arr(s), o: {x: [o[0]], y: [o[1]]}, i: {x: [ii[0]], y: [ii[1]]}};
})});
const isKeys = v => Array.isArray(v) && v.length > 1 && v.every(k => Array.isArray(k) && typeof k[0] === 'number' && k.length >= 2 && k.length <= 3 && (typeof k[1] === 'number' || Array.isArray(k[1])));
const prop = v => v && v.a !== undefined ? v : isKeys(v) ? keys(v) : {a: 0, k: v};

const fill = (color, o = 100) => ({ty: 'fl', c: prop(rgba(color)), o: prop(o), r: 1});
const stroke = (color, width, o = 100) => ({ty: 'st', c: prop(rgba(color)), o: prop(o), w: prop(width), lc: 1, lj: 1, ml: 4});
/** A stroke with its glow: the core on top, a wide faint copy under it. */
const lit = (width, color = P.lime) => [stroke(color, width), stroke(color, width * 2.8, 16)];
const rect = (size, at = [0, 0]) => ({ty: 'rc', p: prop(at), s: prop(size), r: prop(0)});
const ellipse = (size, at = [0, 0]) => ({ty: 'el', p: prop(at), s: prop(size)});
const trim = (s, e, o = 0) => ({ty: 'tm', s: prop(s), e: prop(e), o: prop(o), m: 1});
const path = (points, closed = false) => ({ty: 'sh', ks: prop({v: points, i: points.map(() => [0, 0]), o: points.map(() => [0, 0]), c: closed})});
const circle = (r, a0 = -90, n = 64) => path(Array.from({length: n + 1}, (_, i) => { const a = (a0 + 360 * i / n) * Math.PI / 180; return [Math.cos(a) * r, Math.sin(a) * r]; }));
const group = (items, tr = {}) => ({ty: 'gr', it: [...items, {ty: 'tr', p: prop(tr.p ?? [0, 0]), a: prop(tr.a ?? [0, 0]), s: prop(tr.s ?? [100, 100]), r: prop(tr.r ?? 0), o: prop(tr.o ?? 100)}]});
/** A shape layer; ks: {p, a, s, r, o} (values or key lists), centred at 200,200 by default. */
const layer = (name, shapes, ks = {}) => ({ddd: 0, ind: 0, ty: 4, nm: name, sr: 1, ao: 0, bm: 0, ip: ks.ip ?? 0, op: ks.op ?? 9999, st: 0,
  ks: {o: prop(ks.o ?? 100), r: prop(ks.r ?? 0), p: prop(ks.p ?? [200, 200, 0]), a: prop(ks.a ?? [0, 0, 0]), s: prop(ks.s ?? [100, 100, 100])}, shapes});
const doc = (name, frames, layers, loop = false) => ({v: '5.12.2', fr: 30, ip: 0, op: frames, w: 400, h: 400, nm: name, ddd: 0, assets: [],
  layers: layers().filter(Boolean).map((l, i) => ({...l, ind: i + 1})), meta: {g: 'library/themes/phosphor/lottie/generate.mjs', background: P.paper, loop}});
const S = v => [v, v, 100];
/** Opacity keys of a flicker-on at frame f: hard cuts, then steady (at `to`). */
const flick = (f, to = 100) => [...(f > 0 ? [[0, 0, 'hold']] : []), [f, to, 'hold'], [f + 2, to * .12, 'hold'], [f + 4, to, 'hold'], [f + 6, to * .4, 'hold'], [f + 7, to]];
/** Opacity keys of a hard cut on at frame f. */
const on = (f, to = 100) => f > 0 ? [[0, 0, 'hold'], [f, to]] : to;
/** A blinking block from frame f: `n` half-periods of `half` frames. */
const blinking = (f, half = 7, n = 8) => [[0, 0, 'hold'], ...Array.from({length: n}, (_, i) => [f + i * half, i % 2 ? 12 : 100, 'hold']), [f + n * half, 100]];
/** A filled cell, at [x, y]. */
const cell = (x, y, w, h, color, o = 100) => group([rect([w, h], [x, y]), fill(color)], {o});
/** A segment that is dim from the start and lights at frame f (white for two frames, then `color`). */
const segment = (x, y, w, h, f, color = P.lime) => [group([rect([w, h], [x, y]), fill(P.ink)], {o: [[0, 0, 'hold'], [f, 100, 'hold'], [f + 2, 0, 'hold']]}), cell(x, y, w, h, color, on(f)), cell(x, y, w, h, P.fog, 100)];
/** Corner brackets of a w x h box, as four paths. */
const corners = (w, h, len) => [-1, 1].flatMap(sx => [-1, 1].map(sy => path([[sx * (w / 2 - len), sy * h / 2], [sx * w / 2, sy * h / 2], [sx * w / 2, sy * (h / 2 - len)]])));
/** Dashes of a typed line: words of the given widths from x, each cut on in turn. */
const words = (x, y, widths, f, color, h = 12) => widths.map((w, i) => { const x0 = x + widths.slice(0, i).reduce((s, v) => s + v + 12, 0); return cell(x0 + w / 2, y, w, h, color, on(f + i * 3)); });
const radial = (a, r0, r1) => { const x = Math.sin(a), y = -Math.cos(a); return path([[x * r0, y * r0], [x * r1, y * r1]]); };

const animations = {
  'rule-draw': doc('Rule draw', 60, () => [
    // A segmented rule fills cell by cell from the left over a hairline with end ticks, a chip block above its start.
    layer('chip', [group([rect([46, 18]), fill(P.lime)])], {p: [73, 160, 0], o: flick(2)}),
    layer('cells', Array.from({length: 18}, (_, i) => segment(58 + i * 16.7, 200, 11, 30, 4 + i)).flat(), {p: [0, 0, 0]}),
    layer('hair', [group([path([[-150, 0], [150, 0]]), trim(0, [[2, 0], [24, 100]]), stroke(P.rule, 3)])], {p: [200, 238, 0]}),
    layer('ends', [group([path([[-150, -12], [-150, 12]]), path([[150, -12], [150, 12]]), stroke(P.umber, 4)])], {p: [200, 238, 0], o: flick(18)}),
  ]),
  'underline-swipe': doc('Underline swipe', 60, () => [
    // A lime signal underline shoots in behind a block cursor, holds, and drains away to the right.
    layer('cursor', [group([rect([22, 46]), fill(P.ink)])], {p: [[0, [50, 214, 0], 'hold'], [2, [50, 214, 0], 'io'], [18, [354, 214, 0], 'hold']], o: [[0, 100, 'hold'], [24, 0, 'hold'], [28, 100, 'hold'], [33, 0, 'hold'], [37, 100, 'hold'], [43, 0]]}),
    layer('bar', [group([path([[-150, 0], [150, 0]]), trim([[0, 0, 'hold'], [40, 0, 'in'], [52, 100]], [[2, 0, 'io'], [18, 100]]), ...lit(14)])], {p: [200, 244, 0]}),
    layer('dashes', Array.from({length: 15}, (_, i) => cell(-140 + i * 20, 0, 10, 4, P.rule, on(4 + i))), {p: [200, 272, 0]}),
  ]),
  'folio-flip': doc('Folio flip', 60, () => {
    // A terminal window CRT-collapses to a line and opens on the next one, twice; a page counter of cells under it.
    const win = (n, from, to, hot) => layer('window ' + n, [
      group([path([[-96, -78], [96, -78]]), stroke(hot ? P.lime : P.rule, 4)]),
      group([rect([14, 14], [78, -96]), fill(P.lime)]),
      ...words(-90, -96, [48, 26], from, hot ? P.lime : P.umber, 10),
      ...(n === 1 ? [0, 1, 2, 3].flatMap(i => words(-90, -42 + i * 34, [30, 60 + i % 2 * 40, 34], from + 2 + i * 2, i === 3 ? P.ink : P.umber)) : n === 2 ? [0, 1, 2, 3, 4].map(i => cell(-72 + i * 36, 98 - [60, 96, 76, 150, 118][i] / 2 - 4, 24, [60, 96, 76, 150, 118][i], i === 3 ? P.lime : P.umber, on(from + 2 + i))) : [group([path([[-48, 14], [-12, 50], [56, -26]]), trim(0, [[from + 3, 0], [from + 12, 100]]), ...lit(20)])]),
      group([rect([220, 240]), fill(hot ? P.blush : P.stone), ...lit(5, hot ? P.lime : P.umber)]),
    ], {ip: from, op: to, p: [200, 184, 0], s: [[from, [100, from ? 2 : 100, 100], from ? 'io' : 'hold'], [from + 5, [100, 100, 100], 'hold'], ...(to < 60 ? [[to - 5, [100, 100, 100], 'in'], [to, [100, 2, 100]]] : [[60, [100, 100, 100]]])]});
    return [win(1, 0, 19, false), win(2, 19, 38, false), win(3, 38, 60, true), layer('pages', [0, 1, 2].flatMap(i => [cell((i - 1) * 40, 0, 28, 12, P.lime, on(i * 19)), cell((i - 1) * 40, 0, 28, 12, P.fog)]), {p: [200, 340, 0]})];
  }),
  'quote-marks': doc('Quote marks', 60, () => [
    // Two slanted quote strokes flicker on inside brackets, then a block cursor blinks after them: a quote being typed.
    ...[0, 1].map(i => layer('quote ' + i, [group([path([[18, -62], [48, -62], [4, 50], [-26, 50]], true), fill(P.lime)]), group([path([[18, -62], [48, -62], [4, 50], [-26, 50]], true), stroke(P.lime, 16, 16)])], {p: [118 + i * 76, 184, 0], o: flick(3 + i * 6)})),
    layer('cursor', [group([rect([34, 112]), fill(P.ink)])], {p: [284, 178, 0], o: blinking(18, 7, 6)}),
    layer('brackets', [group([...corners(300, 220, 36), stroke(P.umber, 6)])], {s: [[0, S(124)], [14, S(100)]], o: flick(0)}),
    layer('line', words(-110, 0, [60, 36, 88], 22, P.umber, 8), {p: [200, 268, 0]}),
  ]),
  'asterisk-spin': doc('Asterisk spin', 72, () => [
    // A process spinner: twelve segments round a core, the lit head stepping round with a fading tail.
    layer('spokes', Array.from({length: 12}, (_, i) => { const a = i / 12 * Math.PI * 2, steps = Array.from({length: 24}, (_, k) => { const age = ((k - i) % 12 + 12) % 12; return [k * 3, k < i ? 0 : Math.max(0, 100 - age * 17), 'hold']; }); steps.push([72, 100]);
      return [group([radial(a, 66, 118), ...lit(18)], {o: steps}), group([radial(a, 66, 118), stroke(P.fog, 18)], {o: flick(i)})]; }).flat()),
    layer('core', [group([rect([34, 34]), fill(P.ink)])], {r: [[0, 0, 'lin'], [72, 180]], o: flick(2)}),
  ]),
  'check': doc('Check', 54, () => [
    // A reticle closes in, a lime tick draws, and the box flashes once as it locks.
    layer('tick', [group([path([[-60, 4], [-18, 46], [66, -46]]), trim(0, [[14, 0], [28, 100]]), ...lit(22)])]),
    layer('flash', [group([rect([208, 208]), fill(P.lime)])], {o: [[0, 0, 'hold'], [28, 28, 'hold'], [30, 0, 'hold'], [32, 16, 'hold'], [34, 7]]}),
    layer('reticle', [group([...corners(244, 244, 52), ...lit(9)])], {s: [[0, S(138)], [16, S(100), 'hold'], [28, S(106), 'io'], [36, S(100)]], o: flick(0)}),
    layer('box', [group([rect([208, 208]), stroke(P.rule, 3)])], {o: flick(6)}),
  ]),
  'arrow': doc('Arrow', 60, () => [
    // A data feed pointing right: three chevrons light in turn, again and again, over a dashed bus into a node.
    ...[0, 1, 2].map(i => layer('chevron ' + i, [group([path([[-30, -64], [30, 0], [-30, 64]]), ...lit(22)])], {p: [96 + i * 76, 190, 0], o: [[0, 0, 'hold'], ...[0, 1, 2].flatMap(k => { const f = 3 + i * 5 + k * 18; return [[f, 100, 'hold'], [f + 9, 32, 'hold']]; }), [57, 100]]})),
    layer('node', [group([rect([26, 26]), fill(P.ink)])], {p: [336, 190, 0], o: flick(14)}),
    layer('bus', Array.from({length: 13}, (_, i) => cell(-132 + i * 22, 0, 12, 6, P.umber, on(2 + i * 2))), {p: [200, 292, 0]}),
  ]),
  'bracket-pair': doc('Bracket pair', 60, () => [
    // Square brackets open outwards from a bright line around a segmented meter that fills.
    ...[-1, 1].map(sx => layer(sx < 0 ? 'left' : 'right', [group([path([[sx * -34, -104], [0, -104], [0, 104], [sx * -34, 104]]), ...lit(12)])], {p: [[0, [200 + sx * 20, 200, 0], 'hold'], [10, [200 + sx * 20, 200, 0]], [24, [200 + sx * 156, 200, 0]]], s: [[0, [100, 3, 100], 'hold'], [2, [100, 3, 100]], [11, [100, 100, 100]]]})),
    layer('meter', Array.from({length: 8}, (_, i) => segment(95 + i * 30, 200, 20, 62, 22 + i * 3, i === 7 ? P.ink : P.lime)).flat(), {p: [0, 0, 0], o: flick(16)}),
  ]),
  'column-grid': doc('Column grid', 60, () => [
    // An equaliser: six columns of cells step up one after another; one column is the lime one.
    layer('columns', [5, 7, 4, 9, 6, 8].flatMap((n, i) => Array.from({length: 9}, (_, j) => { const x = 75 + i * 50, y = 304 - j * 24; return j < n ? segment(x, y, 38, 17, 4 + i * 3 + j * 2, i === 3 ? P.lime : j === n - 1 ? P.ink : P.umber) : [cell(x, y, 38, 17, P.fog, 55)]; }).flat()), {p: [0, 0, 0]}),
    layer('base', [group([path([[-156, 0], [156, 0]]), trim(0, [[0, 0], [14, 100]]), stroke(P.umber, 5)])], {p: [200, 326, 0]}),
  ]),
  'seal-ring': doc('Seal ring', 72, () => [
    // A ring gauge: thirty-six ticks light round to full inside a turning scale, then a lime hexagon locks in the middle.
    layer('hex', [group([path([0, 1, 2, 3, 4, 5].map(k => { const a = k * Math.PI / 3; return [Math.cos(a) * 54, Math.sin(a) * 54]; }), true), fill(P.blush), ...lit(8)]), group([path([[-22, 2], [-6, 18], [24, -16]]), ...lit(10)])].reverse(), {s: [[0, S(0), 'hold'], [42, [100, 4, 100]], [50, S(100)]], o: on(42)}),
    layer('ticks', Array.from({length: 36}, (_, i) => { const a = (i + .5) / 36 * Math.PI * 2; return [group([radial(a, 88, 122), ...lit(8)], {o: on(5 + i)}), group([radial(a, 88, 122), stroke(P.fog, 8)])]; }).flat(), {o: flick(0)}),
    layer('scale', [group([...Array.from({length: 60}, (_, i) => radial(i / 60 * Math.PI * 2, 140, i % 5 ? 147 : 156)), stroke(P.umber, 3)])], {r: [[0, 0, 'lin'], [72, 30]], o: flick(4)}),
  ]),
  'plus': doc('Plus', 45, () => [
    // A crosshair: the strokes shoot out from the centre, a ring draws, and a centre block blinks.
    layer('core', [group([rect([26, 26]), fill(P.ink)])], {o: blinking(16, 5, 5)}),
    layer('cross', [group([path([[-128, 0], [-34, 0]]), path([[128, 0], [34, 0]]), path([[0, -128], [0, -34]]), path([[0, 128], [0, 34]]), trim(0, [[2, 0], [14, 100]]), ...lit(16)])], {r: [[0, 45, 'hold'], [10, 45, 'io'], [24, 0]]}),
    layer('ring', [group([circle(82), trim(0, [[8, 0], [28, 100]]), stroke(P.umber, 5)])]),
  ]),
  'bookmark': doc('Bookmark', 60, () => [
    // A file window with a lime save tag that steps down its edge and locks, then reticle brackets hold it.
    layer('lock', [group([...corners(126, 250, 30), stroke(P.ink, 5)])], {p: [250, 168, 0], s: [[28, S(132)], [38, S(100)]], o: flick(28)}),
    layer('tag', [group([path([[-40, -112], [40, -112], [40, 98], [0, 62], [-40, 98]], true), fill(P.lime)]), group([path([[-40, -112], [40, -112], [40, 98], [0, 62], [-40, 98]], true), stroke(P.lime, 18, 18)])], {p: [[0, [250, -140, 0], 'hold'], [4, [250, -70, 0], 'hold'], [8, [250, 6, 0], 'hold'], [12, [250, 74, 0], 'hold'], [16, [250, 130, 0], 'hold'], [20, [250, 168, 0]]], o: on(4)}),
    layer('lines', [0, 1, 2, 3, 4].flatMap(i => words(-108, -56 + i * 36, i < 3 ? [44, 70] : [64, 130], 10 + i * 4, P.umber, 10))),
    layer('window', [group([path([[-136, -90], [136, -90]]), stroke(P.rule, 4)]), group([rect([14, 14], [-116, -111]), fill(P.lime)]), group([rect([272, 264]), fill(P.stone), stroke(P.umber, 5)])], {p: [200, 214, 0], s: [[0, [100, 2, 100]], [9, [100, 100, 100]]]}),
  ]),
  'drop-cap': doc('Drop cap', 60, () => [
    // A prompt: a big lime block cursor opens with a chevron cut into it, and lines of output type out beside and under it.
    layer('chevron', [group([path([[-18, -30], [16, 0], [-18, 30]]), stroke(P.paper, 18)])], {p: [102, 138, 0], o: on(9)}),
    layer('cap', [group([rect([112, 112]), fill(P.lime)]), group([rect([112, 112]), stroke(P.lime, 18, 18)])], {p: [102, 138, 0], s: [[0, [100, 3, 100]], [8, [100, 100, 100]]], o: [[0, 100, 'hold'], [44, 55, 'hold'], [50, 100]]}),
    layer('beside', [0, 1, 2].flatMap(i => words(180, 94 + i * 44, [[72, 44, 36], [48, 100], [90, 30, 20]][i], 10 + i * 8, i ? P.umber : P.ink, i ? 12 : 18)), {p: [0, 0, 0]}),
    layer('under', [0, 1, 2].flatMap(i => words(46, 240 + i * 42, [[80, 52, 118, 24], [130, 40, 90], [60, 76]][i], 32 + i * 7, P.umber)), {p: [0, 0, 0]}),
    layer('cursor', [group([rect([18, 24]), fill(P.lime)])], {p: [208, 324, 0], o: blinking(52, 3, 2)}),
  ]),
  // ---- scenes big enough to be the main visual (catalog "main": true); colours from theme.json
  ...(() => {
    const T = JSON.parse(readScene(new URL('../theme.json', import.meta.url), 'utf8')).colors;
    const rr = (w, h, r = 0, at = [0, 0]) => ({ty: 'rc', p: prop(at), s: prop([w, h]), r: prop(r)});
    const box = (w, h, c, at = [0, 0], r = 0) => group([rr(w, h, r, at), fill(c)]);
    const edge = (w, h, c, sw, at = [0, 0], r = 0) => group([rr(w, h, r, at), stroke(c, sw)]);
    const dot = (d, c, at = [0, 0]) => group([ellipse([d, d], at), fill(c)]);
    const ring = (d, c, sw, at = [0, 0]) => group([ellipse([d, d], at), stroke(c, sw)]);
    const ln = (pts, c, sw, a = 1, len = 14) => group([path(pts), trim(0, [[a, 0], [a + len, 100]]), stroke(c, sw)]);
    const poly = (pts, c) => group([path(pts, true), fill(c)]);
    const arc = (r, a0, a1, n = 32) => Array.from({length: n + 1}, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [+(Math.cos(a) * r).toFixed(2), +(Math.sin(a) * r).toFixed(2)]; });
    const L = (name, shapes, ks = {}) => layer(name, [].concat(shapes), ks);
    const seen = f => [[0, 0, 'hold'], [f, 100, 'hold'], [f + 1, 100]];
    const pop = (x, y, f, extra = {}) => ({p: [x, y, 0], s: [[0, [0, 0, 100], 'hold'], [f, [0, 0, 100]], [f + 8, [113, 113, 100], 'io'], [f + 14, [100, 100, 100]]], o: seen(f), ...extra});
    const slide = (x, y, dx, dy, f, len = 14, extra = {}) => ({p: [[0, [x + dx, y + dy, 0], 'hold'], [f, [x + dx, y + dy, 0]], [f + len, [x, y, 0]]], o: seen(f), ...extra});
    const wide = (x, y, f, len = 10) => ({p: [x, y, 0], s: [[0, [0, 100, 100], 'hold'], [f, [0, 100, 100]], [f + len, [100, 100, 100]]], o: seen(f)});
    const bar = (name, x, y, w, h, c, f, r = 0) => L(name, box(w, h, c, [w / 2, 0], r), wide(x, y, f));
    const glow = (name, shapes, c, sw, ks) => L(name, [...shapes, stroke(c, sw)], ks);
    return {
      'terminal-boot': doc('Terminal window booting', 100, () => [
        L('cursor', box(16, 26, T.crimson), {p: [212, 268, 0], o: [[0, 0, 'hold'], [58, 100, 'hold'], [68, 0, 'hold'], [76, 100, 'hold'], [86, 0, 'hold'], [92, 100]]}),
        bar('prompt', 66, 268, 24, 10, T.crimson, 20), bar('typed', 102, 268, 96, 10, T.ink, 44),
        ...[188, 132, 216, 96].map((w, i) => bar('out ' + i, 66, 138 + i * 30, w, 10, i === 2 ? T.crimson : T.umber, 22 + i * 6)),
        L('lamps', [dot(12, T.crimson, [-130, 0]), dot(12, T.mute, [-108, 0]), dot(12, T.mute, [-86, 0])], {p: [200, 94, 0], o: seen(14)}),
        L('head', ln([[-156, 0], [156, 0]], T.crimson, 4, 10, 10), {p: [200, 112, 0]}),
        L('frame', [edge(312, 240, T.crimson, 4), edge(312, 240, T.blush, 16), box(312, 240, T.stone)], {p: [200, 190, 0], s: [[0, [0, 2, 100]], [8, [100, 2, 100], 'io'], [18, [100, 100, 100]]]}),
      ]),
      'radar-sweep': doc('Radar sweep finding signals', 120, () => [
        ...[[262, 138, 34], [128, 238, 58], [238, 276, 76]].map(([x, y, f], i) => L('blip ' + i, [dot(16, T.crimson), ring(36, T.crimson, 3)], pop(x, y, f))),
        L('sweep', [group([path([[0, 0], [150, 0]]), stroke(T.crimson, 6)]), poly([[0, 0], ...arc(150, -34, 0, 10)], T.blush)], {r: [[0, -90, 'lin'], [120, 450]], o: seen(18)}),
        L('cross', [ln([[-166, 0], [166, 0]], T.rule, 3, 6, 14), ln([[0, -166], [0, 166]], T.rule, 3, 10, 14)]),
        ...[100, 200, 300].map((d, i) => L('ring ' + i, [group([path(arc(d / 2, -90, 270, 64)), trim(0, [[2 + i * 5, 0], [22 + i * 5, 100]]), stroke(i === 2 ? T.crimson : T.rule, i === 2 ? 5 : 3)])])),
        L('disc', dot(300, T.stone), pop(200, 200, 1)),
      ]),
      'signal-bars': doc('Signal spectrum lighting up', 96, () => {
        const heights = [3, 5, 4, 7, 6, 9, 11];
        const cells = heights.flatMap((n, i) => Array.from({length: n}, (_, k) => L('cell ' + i + '-' + k, box(30, 15, i === 6 ? T.crimson : k === n - 1 ? T.ink : T.wine), {p: [74 + i * 42, 316 - k * 22, 0], o: seen(8 + i * 6 + k * 2)})));
        return [
          L('peak', ln([[74, 262], [116, 218], [158, 240], [200, 174], [242, 196], [284, 130], [326, 76]], T.ink, 5, 52, 24), {p: [0, -8, 0]}),
          L('marker', [ring(30, T.crimson, 4), dot(10, T.crimson)], pop(326, 68, 76)),
          ...cells,
          L('base', ln([[-160, 0], [160, 0]], T.crimson, 4, 1, 10), {p: [200, 336, 0]}),
        ];
      }),
    };
  })(),
};

const dir = new URL('./animations/', import.meta.url);
mkdirSync(dir, {recursive: true});
for (const [id, data] of Object.entries(animations)) writeFileSync(new URL(`${id}.json`, dir), JSON.stringify(data));
console.log(`Wrote ${Object.keys(animations).length} animations`);
