#!/usr/bin/env node
// Writes the newsprint theme's original Lottie accents in animations/*.json.
// Authored as code so they stay small, editable and licence-clean. The look is the theme's "signal press": fat round
// marker strokes, stickers, stamps, calendar leaves, notification bubbles and app buttons in ink and ONE signal red
// on warm paper. The motion is the kit's: everything arrives with an elastic overshoot (POP, sampled here into
// keyframes) and a tilt that wobbles out, exits whip sideways. The colours below are the theme.json values; they are
// repeated here because the kit is a browser module and this file runs in Node.
// Run: node library/themes/newsprint/lottie/generate.mjs
import {readFileSync as readScene} from 'node:fs';
import {writeFileSync, mkdirSync} from 'node:fs';

const P = {paper: '#EFEDE8', stone: '#E4E0D8', fog: '#D6D2CA', ink: '#16110F', umber: '#5B5551', mute: '#8A817A', wine: '#B01A22', crimson: '#E3262E', blush: '#F4B9B4', rule: '#B9B3AA', card: '#FFFFFF', night: '#0E0E10'};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const rgba = h => rgb(h).concat(1);
const arr = v => Array.isArray(v) ? v : [v];

// Keyframes: [[frame, value, ease?], ...]. ease (for the move out of that key): 'glide' quart-out (default), 'io'
// cubic in-out, 'in' cubic in (exits), 'lin' linear, 'hold' a hard cut.
const EASE = {glide: [[.25, 1], [.5, 1]], io: [[.65, 0], [.35, 1]], in: [[.55, 0], [.85, .3]], lin: [[0, 0], [1, 1]]};
const keys = frames => ({a: 1, k: frames.map(([t, s, e = 'glide'], i) => {
  if (i === frames.length - 1) return {t, s: arr(s)};
  if (e === 'hold') return {t, s: arr(s), h: 1};
  const [o, ii] = EASE[e]; return {t, s: arr(s), o: {x: [o[0]], y: [o[1]]}, i: {x: [ii[0]], y: [ii[1]]}};
})});
const isKeys = v => Array.isArray(v) && v.length > 1 && v.every(k => Array.isArray(k) && typeof k[0] === 'number' && k.length >= 2 && k.length <= 3 && (typeof k[1] === 'number' || Array.isArray(k[1])));
const prop = v => v && v.a !== undefined ? v : isKeys(v) ? keys(v) : {a: 0, k: v};

/** The elastic arrival 0..1: overshoots, then settles. */
const POP = q => q <= 0 ? 0 : q >= 1 ? 1 : 1 - Math.exp(-6 * q) * Math.cos(10.5 * q);
const lerp = (a, b, e) => Array.isArray(a) ? a.map((v, i) => +(v + (b[i] - v) * e).toFixed(2)) : +(a + (b - a) * e).toFixed(2);
/** Keys that spring from a to b starting at `at` over `len` frames; holds a before. */
const spring = (a, b, at = 0, len = 20) => [...(at > 0 ? [[0, a, 'hold']] : []), ...Array.from({length: len + 1}, (_, i) => [at + i, lerp(a, b, POP(i / len)), 'lin'])];
const S = v => [v, v, 100];
const pops = (at = 0, len = 20, to = 100, from = 0) => spring(S(from), S(to), at, len);
const show = at => at > 0 ? [[0, 0, 'hold'], [at, 100, 'hold'], [at + 1, 100]] : 100;

const fill = (color, o = 100) => ({ty: 'fl', c: prop(rgba(color)), o: prop(o), r: 1});
const stroke = (color, width, o = 100) => ({ty: 'st', c: prop(rgba(color)), o: prop(o), w: prop(width), lc: 2, lj: 2});
const rect = (size, at = [0, 0], r = 0) => ({ty: 'rc', p: prop(at), s: prop(size), r: prop(r)});
const ellipse = (size, at = [0, 0]) => ({ty: 'el', p: prop(at), s: prop(size)});
const trim = (s, e, o = 0) => ({ty: 'tm', s: prop(s), e: prop(e), o: prop(o), m: 1});
const path = (points, closed = false) => ({ty: 'sh', ks: prop({v: points, i: points.map(() => [0, 0]), o: points.map(() => [0, 0]), c: closed})});
/** A smooth open curve through points (Catmull-Rom tangents). */
const curve = pts => { const tan = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; return [(b[0] - a[0]) / 6, (b[1] - a[1]) / 6]; });
  return {ty: 'sh', ks: prop({v: pts, i: tan.map(t => [-t[0], -t[1]]), o: tan, c: false})}; };
const circle = (r, a0 = -90, n = 64) => path(Array.from({length: n + 1}, (_, i) => { const a = (a0 + 360 * i / n) * Math.PI / 180; return [+(Math.cos(a) * r).toFixed(2), +(Math.sin(a) * r).toFixed(2)]; }));
const star = (n, r0, r1) => path(Array.from({length: n * 2}, (_, i) => { const a = i / (n * 2) * Math.PI * 2, r = i % 2 ? r1 : r0; return [+(Math.sin(a) * r).toFixed(2), +(-Math.cos(a) * r).toFixed(2)]; }), true);
const group = (items, tr = {}) => ({ty: 'gr', it: [...items, {ty: 'tr', p: prop(tr.p ?? [0, 0]), a: prop(tr.a ?? [0, 0]), s: prop(tr.s ?? [100, 100]), r: prop(tr.r ?? 0), o: prop(tr.o ?? 100)}]});
/** A shape layer; ks: {p, a, s, r, o} (values or key lists), centred at 200,200 by default. The first layer is on top. */
const layer = (name, shapes, ks = {}) => ({ddd: 0, ind: 0, ty: 4, nm: name, sr: 1, ao: 0, bm: 0, ip: ks.ip ?? 0, op: ks.op ?? 9999, st: 0,
  ks: {o: prop(ks.o ?? 100), r: prop(ks.r ?? 0), p: prop(ks.p ?? [200, 200, 0]), a: prop(ks.a ?? [0, 0, 0]), s: prop(ks.s ?? [100, 100, 100])}, shapes});
const doc = (name, frames, layers, loop = false) => ({v: '5.12.2', fr: 30, ip: 0, op: frames, w: 400, h: 400, nm: name, ddd: 0, assets: [],
  layers: layers().filter(Boolean).map((l, i) => ({...l, ind: i + 1})), meta: {g: 'library/themes/newsprint/lottie/generate.mjs', background: P.paper, loop}});
/** A quotation mark (a "6" shape): a filled dot with a tail rising to the right. */
const quote = () => [ellipse([46, 46], [0, 16]), path([[-23, 16], [-23, 3], [-16, -18], [6, -40], [14, -32], [-2, -14], [-3, 2]], true)];
/** A soft shade under an object: the same rounded box, ink at low opacity, dropped a little. */
const shadow = (w, h, r) => group([rect([w, h], [0, 12], r), fill(P.ink, 14)]);

const animations = {
  'rule-draw': doc('Rule draw', 60, () => [
    // A fat red marker line draws across with a slight wobble; an ink dot springs in at its end.
    layer('dot', [group([ellipse([46, 46]), fill(P.ink)])], {p: [346, 188, 0], s: pops(16, 22), o: show(16)}),
    layer('marker', [group([curve([[-150, 12], [-70, -2], [20, 6], [108, -10]]), trim(0, [[2, 0], [18, 100]]), stroke(P.crimson, 24)])], {p: [200, 198, 0]}),
    layer('pass', [group([curve([[-138, 28], [-40, 22], [44, 24]]), trim(0, [[11, 0], [25, 100]]), stroke(P.crimson, 7, 70)])], {p: [200, 206, 0]}),
  ]),
  'underline-swipe': doc('Underline swipe', 60, () => [
    // A double pass of red marker swipes under a word (two ink slugs), then whips off to the right.
    ...[[-86, 120], [66, 150]].map(([x, w], i) => layer('word ' + i, [group([rect([w, 58], [0, 0], 14), fill(P.ink)])], {p: [200 + x, 176, 0], s: pops(i * 3, 18, 100, 40), r: spring(i ? 7 : -7, 0, i * 3, 18), o: show(i * 3)})),
    layer('swipe', [group([curve([[-160, 6], [-40, -6], [70, -2], [162, -14]]), trim([[0, 0, 'hold'], [43, 0, 'in'], [53, 100]], [[7, 0], [19, 100]]), stroke(P.crimson, 26)]),
      group([curve([[152, 12], [30, 18], [-130, 30]]), trim([[0, 0, 'hold'], [45, 0, 'in'], [55, 100]], [[17, 0], [28, 100]]), stroke(P.crimson, 13)])],
      {p: [[0, [200, 232, 0], 'hold'], [43, [200, 232, 0], 'in'], [55, [236, 232, 0]]]}),
  ]),
  'folio-flip': doc('Folio flip', 60, () => {
    // Calendar leaves rip off a block one after another and fly away; a red day mark waits on the last one.
    const leaf = (name, at, dir, marks) => layer(name, [
      group([rect([44, 12], [-52, -110], 6), rect([44, 12], [52, -110], 6), fill(P.card)]),
      group([rect([204, 58], [0, -81], 16), fill(P.crimson)]),
      ...marks,
      group([rect([204, 220], [0, 0], 16), fill(P.card), stroke(P.fog, 3)]),
    ], {p: at == null ? [200, 208, 0] : [[0, [200, 208, 0], 'hold'], [at, [200, 208, 0], 'in'], [at + 14, [200 + dir * 270, 330, 0]]],
      r: at == null ? 0 : [[0, 0, 'hold'], [at, 0, 'in'], [at + 14, dir * 52]], o: at == null ? 100 : [[0, 100, 'hold'], [at + 8, 100, 'lin'], [at + 15, 0]]});
    const day = (w, color) => [group([rect([w, 64], [0, 22], 18), fill(color)])];
    return [
      layer('ring', [group([ellipse([128, 112]), trim(0, [[40, 0], [54, 100]]), stroke(P.crimson, 10)])], {p: [200, 230, 0], r: -8}),
      leaf('leaf 1', 10, -1, day(40, P.ink)), leaf('leaf 2', 22, 1, day(72, P.umber)), leaf('leaf 3', 34, -1, day(54, P.ink)), leaf('leaf 4', null, 0, day(78, P.ink)),
      layer('block', [group([rect([204, 220], [0, 16], 16), fill(P.fog)]), shadow(204, 232, 16)], {p: [200, 208, 0]}),
    ];
  }),
  'quote-marks': doc('Quote marks', 60, () => [
    // A message bubble springs in and two red quotation marks pop inside it one after the other.
    ...[0, 1].map(i => layer('quote ' + i, [group([...quote(), fill(P.crimson)])], {p: [164 + i * 76, 184, 0], s: pops(8 + i * 5, 20, 140), r: spring(i ? 28 : -28, 0, 8 + i * 5, 22), o: show(8 + i * 5)})),
    layer('bubble', [group([rect([280, 196], [0, 0], 52), path([[-96, 80], [-126, 138], [-34, 92]], true), fill(P.card)]), shadow(280, 196, 52)], {p: [200, 188, 0], s: pops(0, 22, 100, 30), r: spring(-12, -3, 0, 26)}),
  ]),
  'asterisk-spin': doc('Asterisk spin', 72, () => [
    // A red starburst sticker pops with a bounce and keeps turning slowly.
    layer('star', [group([0, 60, 120].map(a => { const r = a * Math.PI / 180, x = +(Math.sin(r) * 62).toFixed(2), y = +(Math.cos(r) * 62).toFixed(2); return path([[-x, -y], [x, y]]); }).concat([stroke(P.card, 22)]))],
      {s: pops(6, 24), r: [...spring(-120, 0, 6, 24), [72, 34]]}),
    layer('burst', [group([star(16, 150, 118), fill(P.crimson)])], {s: pops(0, 24), r: [[0, -50, 'glide'], [26, 0, 'lin'], [72, -26]]}),
    layer('shade', [group([star(16, 150, 118), fill(P.ink, 14)])], {p: [200, 212, 0], s: pops(0, 24), r: [[0, -50, 'glide'], [26, 0, 'lin'], [72, -26]]}),
  ]),
  'check': doc('Check', 54, () => {
    // A round rubber stamp slams down at a tilt, a tick inside it; ink flecks jump out on the hit.
    const slam = {s: [[0, S(230), 'in'], [8, S(88), 'lin'], ...spring(S(88), S(100), 9, 18).slice(1)], r: [[0, 14, 'in'], [8, -9, 'lin'], [18, -4, 'glide'], [28, -6]], o: [[0, 0, 'lin'], [5, 100]]};
    return [
      layer('tick', [group([path([[-56, 4], [-16, 44], [62, -42]]), trim(0, [[9, 0], [20, 100]]), stroke(P.crimson, 28)])], slam),
      layer('stamp', [group([circle(124), stroke(P.crimson, 15)]), group([circle(101), stroke(P.crimson, 5)])], slam),
      ...[18, 66, 132, 205, 262, 318].map((a, i) => { const r = a * Math.PI / 180, at = d => [200 + Math.cos(r) * d, 200 + Math.sin(r) * d, 0];
        return layer('fleck ' + i, [group([ellipse([i % 2 ? 14 : 22, i % 2 ? 14 : 22]), fill(P.crimson)])], {p: [[0, at(120), 'hold'], [8, at(130), 'glide'], [22, at(168 + (i % 3) * 8)]], s: [[8, S(100), 'hold'], [28, S(100), 'in'], [44, S(0)]], o: show(8)}); }),
    ];
  }),
  'arrow': doc('Arrow', 60, () => [
    // A curved red marker arrow draws, its head pops open at the point, and the whole arrow nudges forward twice.
    layer('arrow', [
      group([path([[-52, -52], [0, 0], [-62, 36]]), stroke(P.crimson, 24)], {p: [128, -34], s: spring([0, 0], [100, 100], 15, 18), r: spring(-40, -4, 15, 20), o: show(15)}),
      group([curve([[-140, 70], [-70, -20], [30, -56], [128, -34]]), trim(0, [[2, 0], [17, 100]]), stroke(P.crimson, 24)]),
    ], {p: [[0, [196, 212, 0], 'hold'], [32, [196, 212, 0], 'io'], [39, [214, 214, 0], 'io'], [46, [196, 212, 0], 'io'], [52, [210, 213, 0], 'io'], [59, [198, 212, 0]]]}),
  ]),
  'bracket-pair': doc('Bracket pair', 60, () => [
    // Four crop corners snap in elastically round a tilted sticky note with two ink lines on it.
    ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y], i) => layer('corner ' + i, [group([path([[-x * 54, 0], [0, 0], [0, -y * 54]]), stroke(P.ink, 15)])], {p: spring([200 + x * 196, 200 + y * 196, 0], [200 + x * 142, 200 + y * 128, 0], 6 + i * 2, 22), o: show(6 + i * 2)})),
    layer('note', [group([rect([76, 28], [0, -88], 3), fill(P.fog, 90)]), group([path([[-70, -10], [70, -10]]), stroke(P.ink, 16)]), group([path([[-70, 30], [24, 30]]), stroke(P.crimson, 16)]), group([rect([208, 178], [0, 0], 8), fill(P.blush)]), shadow(208, 178, 8)],
      {s: pops(0, 22, 100, 20), r: spring(16, -4, 0, 28)}),
  ]),
  'column-grid': doc('Column grid', 60, () => [3, 2, 1, 0].map(i => {
    // Notification cards spring down into a stack one after another; the top one, last to arrive, is marked red.
    const at = (3 - i) * 7, y = 88 + i * 76, top = i === 0;
    return layer('card ' + i, [group([ellipse([22, 22], [128, -16]), fill(P.crimson)], {o: top ? 100 : 0}),
      group([path([[-62, -10], [56, -10]]), stroke(P.ink, 12)]), group([path([[-62, 14], [96, 14]]), stroke(P.rule, 9)]),
      group([rect([46, 46], [-112, 0], 13), fill(top ? P.crimson : P.ink)]), group([rect([304, 66], [0, 0], 22), fill(P.card)]), shadow(304, 66, 22)],
      {p: spring([200, y - 150, 0], [200, y, 0], at, 22), r: spring(i % 2 ? 11 : -11, 0, at, 24), s: pops(at, 20, 100, 60), o: show(at)});
  }).reverse()),
  'seal-ring': doc('Seal ring', 72, () => {
    // A red seal slams down: a double ring and a star on a solid disc, a circle of ticks around it that keeps turning.
    const n = 24, ticks = Array.from({length: n}, (_, i) => { const a = i / n * Math.PI * 2, c = Math.sin(a), s = -Math.cos(a); return group([path([[+(c * 150).toFixed(2), +(s * 150).toFixed(2)], [+(c * 172).toFixed(2), +(s * 172).toFixed(2)]]), stroke(P.ink, 10)], {o: [[0, 0, 'hold'], [10 + Math.floor(i / 2), 100]]}); });
    const slam = {s: [[0, S(240), 'in'], [9, S(86), 'lin'], ...spring(S(86), S(100), 10, 20).slice(1)], o: [[0, 0, 'lin'], [5, 100]]};
    return [
      layer('star', [group([star(5, 54, 23), fill(P.card)])], {s: pops(12, 24), r: spring(-140, -8, 12, 28), o: show(12)}),
      layer('seal', [group([circle(98), stroke(P.card, 5)]), group([circle(80), stroke(P.card, 3)]), group([ellipse([246, 246]), fill(P.crimson)])], slam),
      layer('ticks', ticks, {r: [[0, -30, 'glide'], [28, 0, 'lin'], [72, 26]]}),
    ];
  }),
  'plus': doc('Plus', 45, () => [
    // A red rounded app button springs in, its white plus pops with a twist and a ripple ring spreads from under it.
    layer('plus', [group([path([[-54, 0], [54, 0]]), path([[0, -54], [0, 54]]), stroke(P.card, 30)])], {s: pops(8, 22), r: spring(-110, 0, 8, 24), o: show(8)}),
    layer('button', [group([rect([210, 210], [0, 0], 62), fill(P.crimson)]), shadow(210, 210, 62)], {s: pops(0, 22, 100, 20), r: spring(-14, 0, 0, 26)}),
    layer('ripple', [group([rect([210, 210], [0, 0], 62), stroke(P.crimson, 9)])], {s: [[0, S(100), 'hold'], [16, S(100), 'glide'], [42, S(172)]], o: [[0, 0, 'hold'], [16, 90, 'lin'], [42, 0]]}),
  ]),
  'bookmark': doc('Bookmark', 60, () => [
    // A sticky note drops in with a wobble and a strip of tape slaps onto its top edge.
    layer('tape', [group([rect([118, 42], [0, 0], 3), fill(P.fog, 88)])], {p: [200, 92, 0], s: [[0, S(200), 'hold'], [17, S(200), 'in'], [22, S(92), 'glide'], [28, S(100)]], r: [[0, -22, 'hold'], [17, -22, 'in'], [22, -5]], o: show(17)}),
    layer('writing', [group([path([[-78, -34], [78, -34]]), path([[-78, 6], [52, 6]]), trim(0, [[22, 0], [38, 100]]), stroke(P.ink, 15)]), group([curve([[-78, 56], [-30, 46], [20, 54]]), trim(0, [[34, 0], [46, 100]]), stroke(P.crimson, 15)])], {p: spring([200, -90, 0], [200, 212, 0], 0, 24), r: spring(22, 3, 0, 32)}),
    layer('note', [group([rect([240, 240], [0, 0], 8), fill(P.blush)]), shadow(240, 240, 8)], {p: spring([200, -90, 0], [200, 212, 0], 0, 24), r: spring(22, 3, 0, 32)}),
  ]),
  'drop-cap': doc('Drop cap', 60, () => [
    // A big app icon springs in, a red notification badge pops on its corner and keeps nodding; text lines slide out.
    layer('count', [group([path([[-7, -10], [4, -20], [4, 20]]), stroke(P.card, 11)])], {p: [180, 76, 0], s: [...pops(14, 22), [44, S(100), 'io'], [49, S(116), 'io'], [55, S(100)]], o: show(14)}),
    layer('badge', [group([ellipse([76, 76]), fill(P.crimson), stroke(P.paper, 9)])], {p: [180, 76, 0], s: [...pops(14, 22), [44, S(100), 'io'], [49, S(116), 'io'], [55, S(100)]], o: show(14)}),
    layer('icon', [group([path([[-34, 14], [-8, -20], [10, 4], [36, -30]]), stroke(P.paper, 14)]), group([rect([128, 128], [0, 0], 36), fill(P.ink)]), shadow(128, 128, 36)], {p: [118, 138, 0], s: pops(0, 22, 100, 20), r: spring(-18, -4, 0, 28)}),
    ...[[216, 120, 130, P.ink, 20], [216, 164, 90, P.rule, 14], [56, 246, 288, P.ink, 20], [56, 292, 244, P.rule, 14], [56, 336, 170, P.rule, 14]].map(([x, y, len, color, w], i) =>
      layer('line ' + i, [group([path([[0, 0], [len, 0]]), stroke(color, w)])], {p: spring([x - 90, y, 0], [x, y, 0], 6 + i * 3, 22), s: spring([20, 100, 100], [100, 100, 100], 6 + i * 3, 22), o: show(6 + i * 3)})),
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
    return {
      'press-stamp': doc('Rubber stamp hits a card', 90, () => {
        const hit = {p: [[0, [200, -150, 0], 'hold'], [16, [200, -150, 0], 'in'], [26, [200, 168, 0], 'io'], [34, [200, 168, 0], 'in'], [52, [200, -170, 0]]]};
        return [
          L('stamp', [box(96, 44, T.ink, [0, -92], 20), box(44, 62, T.ink, [0, -46], 8), box(190, 34, T.ink, [0, -4], 14), box(172, 14, T.crimson, [0, 20], 6)], hit),
          L('mark', [edge(196, 76, T.crimson, 10, [0, 0], 14), box(128, 14, T.crimson, [0, -10], 7), box(84, 10, T.crimson, [0, 15], 5)], {p: [200, 214, 0], r: -9, o: seen(26), s: [[0, [128, 128, 100], 'hold'], [26, [128, 128, 100]], [34, [100, 100, 100]]]}),
          ...[0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3 + .4; return L('splat ' + i, dot(14 - (i % 3) * 3, T.crimson), {p: [[0, [200, 214, 0], 'hold'], [26, [200, 214, 0]], [38, [200 + Math.cos(a) * 150, 214 + Math.sin(a) * 100, 0]]], o: seen(26)}); }),
          L('card', [box(260, 190, T.card, [0, 0], 18), edge(260, 190, T.ink, 6, [0, 0], 18)], pop(200, 224, 1, {r: 3})),
        ];
      }),
      'receipt-roll': doc('Receipt printing out of a slot', 100, () => {
        const feed = {p: [[0, [200, -230, 0], 'io'], [46, [200, 96, 0]]]};
        const rows = [0, 1, 2, 3].flatMap(i => [box(104 - (i % 2) * 24, 10, T.umber, [-30 - (i % 2) * 12, 62 + i * 32], 5), box(38, 10, T.ink, [66, 62 + i * 32], 5)]);
        return [
          L('slot', [box(268, 38, T.ink, [0, 0], 19), box(210, 7, T.crimson, [0, 10], 3)], pop(200, 84, 1)),
          L('total', [box(86, 20, T.crimson, [-38, 0], 6), box(54, 20, T.ink, [58, 0], 6)], pop(200, 306, 52)),
          L('paper', [...rows, box(120, 18, T.ink, [0, 28], 6), ln([[-78, 188], [78, 188]], T.ink, 5, 40, 10), poly([[-98, 0], [98, 0], [98, 246], [74, 232], [49, 246], [24, 232], [0, 246], [-25, 232], [-50, 246], [-74, 232], [-98, 246]], T.card)], feed),
        ];
      }),
      'message-stack': doc('Messages popping into a thread', 96, () => {
        const say = (i, x, y, w, back, ink, f) => L('message ' + i, [box(w - 56, 10, ink, [0, -9], 5), box((w - 56) * .6, 10, ink, [-(w - 56) * .2, 12], 5), box(w, 68, back, [0, 0], 26), poly(i % 2 ? [[w / 2 - 34, 24], [w / 2 + 10, 44], [w / 2 - 4, 8]] : [[-w / 2 + 34, 24], [-w / 2 - 10, 44], [-w / 2 + 4, 8]], back)], pop(x, y, f, {r: i % 2 ? 2 : -2}));
        return [
          L('count', [dot(20, T.card), dot(58, T.crimson)], pop(330, 58, 62)),
          say(0, 164, 90, 236, T.card, T.ink, 4), say(1, 232, 188, 252, T.crimson, T.card, 24), say(2, 150, 286, 200, T.ink, T.card, 44),
        ];
      }),
    };
  })(),
};

const dir = new URL('./animations/', import.meta.url);
mkdirSync(dir, {recursive: true});
for (const [id, data] of Object.entries(animations)) writeFileSync(new URL(`${id}.json`, dir), JSON.stringify(data));
console.log(`Wrote ${Object.keys(animations).length} animations`);
