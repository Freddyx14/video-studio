import {C, F, text, label, span, clamp, ease, POP, MAIN, FALL, RISE, hash} from '../../kit.js';
import {tool, rrD, circD, put, hatchD, REG, HAIR} from './_tool.js';
import {sp4} from './_obj.js';
import {spline} from './_ink.js';

// One printed illustration per phrase, in the editorial hand (cream outline drawn on stroke by stroke, flat fills offset against it, hatching for shade,
// ONE gold spot colour on the focal part), shown over the shared ground (story-ground). props.beat picks the drawing; props.ev = seconds into the shot
// at which the spoken words land (from the narration); props.n = the figure number. Each drawing is built for the phrase it carries:
//   list, same, find, just, window, protect, check, busy, small, direction, fast, finish, lighter, again.
// A mono "FIG. nn" label and hairline come in under each drawing. Pure in t: no timers, no randomness.
export const meta = {duration: 2, live: true};
export const defaults = {beat: 'list', ev: {}, n: 1, dur: 2, sc: 1.6};

const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}Z`;
const poly = pts => 'M' + pts.map(q => q[0] + ' ' + q[1]).join('L') + 'Z';
const spin = (n, px, py, a) => n.attr('transform', `translate(${px} ${py}) rotate(${a.toFixed(2)}) translate(${-px} ${-py})`);
const dot = (T, g, x, y, r, col, t0, o = {}) => T.shape(g, circD(x, y, r), {fill: col, stroke: null, t0, f0: t0, fd: .2, ...o});
/** a hand-drawn closed loop around a box (a scribble circle): polyline through a wobbling ellipse, 1.15 turns */
const loopD = (rx, ry, seed = 0) => { let d = ''; const N = 60; for (let k = 0; k <= N; k++) { const a = -2.2 + k / N * 7.2, w = 1 + .05 * Math.sin(a * 2 + seed) + .03 * Math.sin(a * 5 + seed * 2), r = 1 + (k / N) * .06; d += (k ? 'L' : 'M') + (Math.cos(a) * rx * w * r).toFixed(1) + ' ' + (Math.sin(a) * ry * w * r).toFixed(1); } return d; };

const BEATS = {
  list(T, g, ev) {
    T.shape(g, rrD(-110, -150, 220, 300, 18), {fill: C.stone, reg: REG, t0: .05, t1: .45, f0: .3});
    T.shape(g, rrD(-42, -172, 84, 42, 14), {fill: C.accent, reg: REG, t0: .15, t1: .45, f0: .35});
    for (let i = 0; i < 6; i++) { const y = -92 + i * 44; T.shape(g, rrD(-84, y - 13, 26, 26, 7), {stroke: C.ink, sw: 2.5, t0: .25 + i * .05, t1: .4 + i * .05}); T.shape(g, `M-40 ${y}H72`, {stroke: C.ink, sw: 3, t0: .3 + i * .05, t1: .46 + i * .05}); }
    const tg = g.append('g'); T.shape(tg, rrD(-88, -28, 176, 56, 14), {fill: C.surface, reg: REG, t0: ev.tag, t1: ev.tag + .22, f0: ev.tag + .1});
    T.fade(text(tg, 0, 10, 'PROBLEM', {font: F.mono, size: 28, weight: 500, color: C.ink, anchor: 'middle', opacity: 0}), ev.tag + .12, .15);
    T.shape(tg, 'M-102 6L102 -8', {stroke: C.alert, sw: 7, t0: ev.strike, t1: ev.strike + .22});
    return {sc: 1.5, anchor: [540, 760], tick: t => put(tg, 150, -40, Math.max(0, POP(span(t, ev.tag, .3), 1.4)), 9)};
  },
  same(T, g, ev) {
    const cols = [-110, 0, 110], rows = [-70, 50];
    cols.forEach((x, c) => rows.forEach((y, r) => { const i = r * 3 + c, t0 = .05 + i * .08; T.shape(g, rrD(x - 42, y - 42, 84, 84, 16), {fill: C.stone, reg: REG, t0, t1: t0 + .22, f0: t0 + .15});
      T.hatch(g, rrD(x - 42, y - 42, 84, 84, 16), [x - 42, y - 42, x + 42, y + 42], {gap: 9, t0: ev.size + i * .05, t1: ev.size + i * .05 + .25, color: C.ink, op: .55}); }));
    cols.forEach((x, j) => T.shape(g, `M${x - 44} 130v14H${x + 44}v-14`, {stroke: C.surface, sw: HAIR + .5, t0: ev.eq + j * .08, t1: ev.eq + j * .08 + .22}));
    [-55, 55].forEach((x, j) => T.shape(g, `M${x - 14} 136H${x + 14}M${x - 14} 150H${x + 14}`, {stroke: C.accent, sw: 5, t0: ev.eq + .2 + j * .1, t1: ev.eq + .2 + j * .1 + .18}));
    return {sc: 1.45, anchor: [540, 800], tick() {}};
  },
  find(T, g, ev) {
    const X = i => -165 + i * 55, ds = [];
    T.shape(g, 'M-195 74H195', {stroke: C.surface, sw: HAIR + .5, t0: .05, t1: .4});
    for (let i = 0; i < 7; i++) { const x = X(i), t0 = .15 + i * .07, d = g.append('g'), gold = i === 0;
      T.shape(d, rrD(x - 15, -40, 30, 110, 8), {fill: gold ? C.accent : C.stone, reg: REG, t0, t1: t0 + .25, f0: t0 + .18});
      T.shape(d, `M${x - 15} 15H${x + 15}`, {stroke: C.ink, sw: 2, t0: t0 + .15, t1: t0 + .3}); dot(T, d, x, -12, 4.5, C.ink, t0 + .2); dot(T, d, x, 42, 4.5, C.ink, t0 + .22);
      if (gold) T.shape(d, rrD(x - 28, -52, 56, 134, 18), {stroke: C.accent, sw: 3.5, t0: ev.one, t1: ev.one + .3, sop: .95});
      ds.push({d, x}); }
    return {sc: 1.5, anchor: [540 - 165 * 1.5, 880], tick: t => ds.forEach(({d, x}, i) => spin(d, x + 15, 70, 76 * FALL(span(t, ev.fall + i * .1, .33))))};
  },
  just(T, g, ev) {
    const d = g.append('g'); T.shape(d, rrD(-40, -100, 80, 200, 18), {fill: C.accent, reg: REG, t0: .05, t1: .4, f0: .3});
    T.shape(d, 'M-40 0H40', {stroke: C.ink, sw: 3, t0: .25, t1: .45}); dot(T, d, 0, -50, 8, C.ink, .35); dot(T, d, 0, 50, 8, C.ink, .4);
    T.shape(g, loopD(96, 150, 1), {stroke: C.surface, sw: 4, t0: .35, t1: .8});
    return {sc: 1.55, anchor: [540, 860], tick() {}};
  },
  window(T, g, ev) {
    T.shape(g, rrD(-128, -150, 256, 286, 22), {fill: C.deep, fop: .6, reg: REG, t0: .05, t1: .45, f0: .3});
    T.shape(g, rrD(-150, 132, 300, 24, 9), {fill: C.stone, reg: REG, t0: .2, t1: .5, f0: .4});
    T.shape(g, circD(0, -8, 96), {fill: C.stone, reg: REG, t0: .3, t1: .65, f0: .5});
    let d = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r0 = i % 3 ? 78 : 70, r1 = 88; d += `M${(Math.sin(a) * r0).toFixed(1)} ${(-8 - Math.cos(a) * r0).toFixed(1)}L${(Math.sin(a) * r1).toFixed(1)} ${(-8 - Math.cos(a) * r1).toFixed(1)}`; }
    T.shape(g, d, {stroke: C.ink, sw: 2.5, t0: .5, t1: .8});
    const wedge = g.append('path').attr('fill', C.accent).attr('stroke', C.ink).attr('stroke-width', 2.5).attr('stroke-linejoin', 'round').attr('opacity', 0), hand = g.append('path').attr('stroke', C.ink).attr('stroke-width', 5).attr('stroke-linecap', 'round');
    return {sc: 1.5, anchor: [540, 900], tick: t => {
      const th = 130 * MAIN(span(t, ev.sweep, .8)), a1 = (th - 90) * Math.PI / 180, x1 = Math.cos(a1) * 84, y1 = -8 + Math.sin(a1) * 84;
      wedge.attr('opacity', th > 1 ? 1 : 0).attr('d', `M0 -8L0 -92A84 84 0 ${th > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}Z`);
      hand.attr('d', `M0 -8L${(x1 * .95).toFixed(1)} ${(-8 + (y1 + 8) * .95).toFixed(1)}`).attr('opacity', ease(span(t, .55, .2)));
    }};
  },
  protect(T, g, ev) {
    T.shape(g, rrD(-130, -120, 260, 230, 20), {fill: C.stone, reg: REG, t0: .05, t1: .42, f0: .28});
    T.shape(g, 'M-130 -62H130', {stroke: C.ink, sw: 2.5, t0: .25, t1: .45});
    T.fade(text(g, -104, -80, 'MEETING', {font: F.mono, size: 28, weight: 500, color: C.wine, opacity: 0}), .3, .15);
    T.shape(g, 'M-100 -20H40M-100 12H10', {stroke: C.ink, sw: 4, t0: .35, t1: .6});
    [-96, -50, -4].forEach((x, i) => T.shape(g, circD(x, 66, 19), {fill: [C.surface, C.rose, C.line][i], stroke: C.ink, sw: 2.5, t0: .45 + i * .08, t1: .6 + i * .08, f0: .55 + i * .08}));
    const sh = g.append('g'); T.shape(sh, 'M0 -100C36 -80 74 -74 88 -70V-6C88 52 40 88 0 108C-40 88 -88 52 -88 -6V-70C-74 -74 -36 -80 0 -100Z', {fill: C.accent, reg: REG, t0: ev.shield, t1: ev.shield + .3, f0: ev.shield + .22, sw: 3.5});
    T.shape(sh, circD(0, -8, 17), {fill: C.ink, stroke: null, t0: ev.shield + .3, f0: ev.shield + .3, fd: .15}); T.shape(sh, rrD(-6, 4, 12, 36, 4), {fill: C.ink, stroke: null, t0: ev.shield + .32, f0: ev.shield + .32, fd: .15});
    return {sc: 1.5, anchor: [540, 840], tick: t => { const e = MAIN(span(t, ev.shield, .32)); put(sh, 78, 48 + (1 - e) * -120, .8 * (.9 + .1 * e)); sh.attr('opacity', clamp(e * 3)); }};
  },
  check(T, g, ev) {
    const c = g.append('g'), ringD = ell(0, 0, 144, 144) + ell(0, 0, 118, 118);
    T.shape(c, ringD, {fill: C.stone, ew: true, reg: REG, stroke: null, t0: .05, f0: .5});
    T.shape(c, circD(0, 0, 144), {t0: .05, t1: .5}); T.shape(c, circD(0, 0, 118), {t0: .2, t1: .6, fill: C.surface, reg: REG, f0: .5});
    T.hatch(c, 'M0 -144A144 144 0 0 1 0 144A118 118 0 0 0 0 -118Z', [-150, -150, 150, 150], {gap: 7, t0: .5, t1: .85, op: .6});
    let d = ''; for (let i = 0; i < 72; i++) { const a = i * Math.PI * 2 / 72, L = i % 18 === 0 ? 17 : i % 6 === 0 ? 15 : 8; d += `M${(Math.sin(a) * 108).toFixed(1)} ${(-Math.cos(a) * 108).toFixed(1)}L${(Math.sin(a) * (108 - L)).toFixed(1)} ${(-Math.cos(a) * (108 - L)).toFixed(1)}`; }
    T.shape(c, d, {stroke: C.ink, sw: 2, t0: .4, t1: .8});
    [['N', 0, -70, C.wine, 36], ['E', 70, 0, C.ink, 28], ['S', 0, 70, C.ink, 28], ['W', -70, 0, C.ink, 28]].forEach(([s, x, y, col, size], i) => T.fade(text(c, x, y + size * .34, s, {font: F.head, size, color: col, anchor: 'middle', opacity: 0}), .6 + i * .05, .2));
    const needle = c.append('g'); T.shape(needle, 'M0 -104L15 0L-15 0Z', {fill: C.accent, reg: [3, 3], t0: .5, t1: .8, f0: .75}); T.shape(needle, 'M0 104L15 0L-15 0Z', {fill: C.wine, reg: [3, 3], t0: .55, t1: .85, f0: .8});
    T.hatch(needle, 'M0 -104L15 0H0Z', [-20, -108, 20, 4], {gap: 5, t0: .8, t1: 1.0, op: .8}); T.shape(needle, circD(0, 0, 13), {fill: C.surface, t0: .6, t1: .9, f0: .85});
    return {sc: 1.45, anchor: [540, 960], tick: t => { const u = clamp((t - ev.swing) / .85), tgt = 38, a0 = tgt - 170, s = u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.exp(-3.4 * u * 1.25) * Math.cos(9 * u * 1.25); put(needle, 0, 0, 1, a0 + (tgt - a0) * s); }};
  },
  busy(T, g, ev) {
    T.shape(g, circD(0, 0, 112), {fill: C.rose, fop: .3, stroke: null, t0: .05, f0: .1, fd: .3});
    const P = []; for (let k = 0; k < 20; k++) { const a = k * 2.5, r = 50 + 64 * hash(k, 3); P.push({x: Math.cos(a) * r, y: Math.sin(a * 1.3) * r}); }
    const pts = spline(P, 8); T.shape(g, 'M' + pts.map(q => q.x.toFixed(1) + ' ' + q.y.toFixed(1)).join('L'), {stroke: C.surface, sw: 3, t0: .05, t1: .65});
    T.shape(g, 'M-132 -132L132 132', {stroke: C.alert, sw: 10, t0: ev.cross, t1: ev.cross + .22});
    return {sc: 1.5, anchor: [540, 900], tick() {}};
  },
  small(T, g, ev) {
    const D = 'M-170 130V88H-100V43H-30V-2H40V-47H110V130Z';
    T.shape(g, D, {fill: C.stone, reg: REG, t0: .05, t1: .45, f0: .3}); T.hatch(g, D, [-170, -50, 110, 130], {gap: 9, t0: .35, t1: .7, color: C.ink, op: .5});
    const fp = [[-135, 62], [-65, 17], [5, -28], [75, -73]].map(([x, y], i) => { const n = g.append('g'); T.shape(n, ell(0, 0, 13, 21), {fill: C.accent, stroke: C.ink, sw: 2.5, t0: .35 + i * .13, t1: .5 + i * .13, f0: .4 + i * .13}); return {n, x, y, i}; });
    return {sc: 1.55, anchor: [540 - 135 * 1.55, 1000], tick: t => fp.forEach(({n, x, y, i}) => put(n, x, y, Math.max(0, POP(span(t, .35 + i * .13, .2), 1.5)), i % 2 ? 14 : -14))};
  },
  direction(T, g, ev) {
    T.shape(g, 'M-160 140H160', {stroke: C.surface, sw: HAIR + .5, t0: .05, t1: .35});
    T.shape(g, rrD(-9, -150, 18, 290, 6), {fill: C.stone, reg: REG, t0: .05, t1: .4, f0: .25});
    const b1 = g.append('g'); T.shape(b1, poly([[-104, -136], [58, -136], [112, -98], [58, -60], [-104, -60]]), {fill: C.accent, reg: REG, t0: .3, t1: .65, f0: .5});
    ['-62', '-30', '2'].forEach((x, i) => T.shape(b1, `M${x} -118L${+x + 18} -98L${x} -78`, {stroke: C.ink, sw: 4, t0: .55 + i * .08, t1: .7 + i * .08}));
    const b2 = g.append('g'); T.shape(b2, poly([[96, -22], [-44, -22], [-92, 12], [-44, 46], [96, 46]]), {fill: C.umber, reg: REG, t0: .45, t1: .75, f0: .6, stroke: C.line});
    return {sc: 1.5, anchor: [540, 860], tick: t => put(b1, 0, 0, 1, -3 * Math.sin(Math.PI * span(t, .5, .5)) * (1 - span(t, .5, .5)))};
  },
  fast(T, g, ev) {
    const cs = []; for (let i = 0; i < 6; i++) { const y = 98 - i * 30, n = g.append('g'), t0 = .05 + i * .1;
      T.shape(n, `M-72 ${y}V${y + 16}A72 26 0 0 0 72 ${y + 16}V${y}Z`, {fill: C.clay, stroke: C.surface, sw: 2.5, t0, t1: t0 + .18, f0: t0 + .1});
      T.shape(n, ell(0, y, 72, 26), {fill: C.accent, reg: [2, 2], t0: t0 + .05, t1: t0 + .22, f0: t0 + .15}); T.shape(n, ell(0, y, 52, 17), {stroke: C.ink, sw: 2, t0: t0 + .15, t1: t0 + .3, sop: .8}); cs.push({n, t0}); }
    T.shape(g, 'M130 100V-70M108 -44L130 -76L152 -44', {stroke: C.surface, sw: 4.5, t0: .75, t1: 1.0});
    return {sc: 1.5, anchor: [540, 860], tick: t => cs.forEach(({n, t0}) => { const q = FALL(span(t, t0 - .06, .26)); n.attr('transform', `translate(0 ${(-(1 - q) * 240).toFixed(1)})`).attr('opacity', clamp(span(t, t0 - .06, .08) * 3)); })};
  },
  finish(T, g, ev) {
    T.shape(g, rrD(-105, -105, 210, 210, 38), {fill: C.stone, reg: REG, t0: .05, t1: .4, f0: .25});
    T.shape(g, 'M-55 5L-15 50L60 -55', {stroke: C.accent, sw: 30, t0: .3, t1: .65});
    const stars = [[-150, -112], [152, -86], [150, 100], [-140, 96]].map(([x, y], i) => ({n: g.append('path').attr('d', sp4(28)).attr('fill', C.surface).attr('opacity', 0), x, y, i}));
    return {sc: 1.5, anchor: [540, 880], tick: t => stars.forEach(({n, x, y, i}) => { const k = POP(span(t, .65 + i * .08, .3), 1.6); put(n, x, y, Math.max(0, k)); n.attr('opacity', clamp(k * 2)); })};
  },
  lighter(T, g, ev) {
    const lift = g.append('g'), bx = [[-34, 118, 74], [40, 124, 62], [-4, 62, 56]];
    bx.forEach(([x, y, s], i) => T.shape(lift, rrD(x - s / 2, y - s / 2, s, s, 12), {fill: C.stone, reg: REG, t0: .05 + i * .06, t1: .3 + i * .06, f0: .2 + i * .06}));
    const bl = [[-96, -92, C.rose], [0, -122, C.accent], [96, -92, C.surface]].map(([x, y, col], i) => { const n = lift.append('g'); T.shape(n, ell(x, y, 46, 58), {fill: col, reg: REG, t0: .1 + i * .1, t1: .4 + i * .1, f0: .3 + i * .1}); T.shape(n, `M${x - 7} ${y + 58}L${x} ${y + 70}L${x + 7} ${y + 58}Z`, {fill: col, t0: .35 + i * .1, f0: .4 + i * .1, fd: .1}); T.shape(n, `M${x} ${y + 70}Q${x * .4} 8 -4 40`, {stroke: C.surface, sw: HAIR + .5, t0: .4 + i * .1, t1: .6 + i * .1}); return {n, i}; });
    return {sc: 1.3, anchor: [540, 880], tick: t => { const e = ease(span(t, ev.lift, 1.0)); lift.attr('transform', `translate(0 ${(-80 * e).toFixed(1)})`); bl.forEach(({n, i}) => spin(n, [-96, 0, 96][i], -60, 3.5 * Math.sin(t * 2.4 + i * 1.7) * e)); }};
  },
  again(T, g, ev) {
    const under = g.append('g'), sheet = g.append('g'), cells = [];
    T.shape(under, rrD(-120, -140, 240, 280, 18), {fill: C.surface, reg: REG, t0: .05, t1: .4, f0: .25}); T.shape(under, rrD(-120, -140, 240, 56, 18), {fill: C.wine, stroke: null, t0: .2, f0: .3});
    T.fade(text(under, 0, -100, 'TOMORROW', {font: F.mono, size: 28, weight: 500, color: C.surface, anchor: 'middle', opacity: 0}), .5, .2);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = -78 + c * 52, y = -48 + r * 56; T.shape(under, rrD(x - 18, y - 18, 36, 36, 8), {stroke: C.ink, sw: 2.2, t0: .55 + (r * 4 + c) * .025, t1: .7 + (r * 4 + c) * .025}); }
    T.shape(sheet, rrD(-120, -140, 240, 280, 18), {fill: C.stone, reg: REG, t0: .02, t1: .25, f0: .1}); T.shape(sheet, rrD(-120, -140, 240, 56, 18), {fill: C.umber, stroke: null, t0: .1, f0: .15});
    T.fade(text(sheet, 0, -100, 'TODAY', {font: F.mono, size: 28, weight: 500, color: C.surface, anchor: 'middle', opacity: 0}), .15, .1);
    const loop = T.shape(g, loopD(34, 32, 2), {stroke: C.accent, sw: 5, t0: ev.pick, t1: ev.pick + .28}).g;
    const star = g.append('path').attr('d', sp4(26)).attr('fill', C.accent).attr('opacity', 0);
    return {sc: 1.5, anchor: [540, 900], tick: t => {
      const e = MAIN(span(t, ev.flip, .4)); sheet.attr('transform', `translate(0 -140) scale(1 ${Math.max(.001, 1 - e).toFixed(3)}) translate(0 140)`).attr('opacity', (1 - clamp((e - .6) * 2.5)).toFixed(3));
      loop.attr('transform', 'translate(26 8)'); const k = POP(span(t, ev.again, .3), 1.6); put(star, 96, -92, Math.max(0, k)); star.attr('opacity', clamp(k * 2));
    }};
  },
};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, T = tool(el, {dur: p.dur}), g = T.obj, notes = T.st.root.append('g');
  const build = BEATS[p.beat] ?? BEATS.list, ev = {tag: 1, strike: 1.3, size: 1.6, eq: 1, one: 1, fall: 1.5, sweep: .5, shield: .6, swing: .4, cross: .6, lift: .45, pick: .9, flip: .4, again: 1.2, ...p.ev}, B = build(T, g, ev);
  T.shape(notes, 'M436 1292H644', {stroke: C.line, sw: HAIR, t0: .3, t1: .6});
  T.fade(label(notes, 540, 1334, `FIG. ${String(p.n).padStart(2, '0')}`, {font: F.mono, size: 28, weight: 500, track: .22, caps: false, anchor: 'middle', color: C.rose, opacity: 0}), .45, .25);
  return {seek(t) {
    T.apply(t);
    const enter = ease(span(t, 0, .3)), out = ease(span(t, p.dur - .12, .12)), sc = B.sc ?? p.sc;
    put(g, 540, 960 + (1 - enter) * 14, sc * (.96 + .04 * enter)); g.attr('opacity', (clamp(enter * 2.5) * (1 - out)).toFixed(3)); notes.attr('opacity', (1 - out).toFixed(3));
    B.tick?.(t);
  }};
}
