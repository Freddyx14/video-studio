import {C, F, SERIES, stage, span, mix, clamp, FR, POP, ease, leave, text, fit} from '../../kit.js';
import {GROT, rr, circ, path, place, sp} from './_story3.js';

// "Type this keyword, get this kind of visual": a big b-roll stage (merlot gradient, soft glow, faint dot grid) that holds one polished
// mini-illustration of a kind of visual, with a number badge, a label and 1..5 progress dots. Built for the top half of a "bottom" layout
// (the speaker's clip in the lower half), so it is large: about 960 x 660 centred at y 590. Every colour and font comes from theme.json via kit.js.
// variant: manga (comic page: speed lines, halftone, skyline, speech bubble, POW) | timeline (glowing path, five milestones, a travelling marker) |
//   exploded (an isometric stack that lifts apart, callouts) | mindmap (a hub, six branches, second-level nodes, pulse) | cheatsheet (a one-page sheet filling in).
// Props: variant (also intro: a big title + the five keywords as pills; props title '... *italic*'), sceneAt (s: hold the empty stage, e.g. under a prompt bar, and start the scene then), number, label (default per variant), begin (s delay; never `at`), x, y (panel centre), w, h, life.
export const meta = {duration: 3.4, live: true};
export const defaults = {variant: 'manga', number: null, label: null, begin: .15, x: 540, y: 590, w: 960, h: 660};

const DEF = {intro: {number: 0, label: ''}, manga: {number: 1, label: 'Explicado en anime'}, timeline: {number: 2, label: 'Línea de tiempo'}, exploded: {number: 3, label: 'Vista en capas'},
  mindmap: {number: 4, label: 'Mapa mental'}, cheatsheet: {number: 5, label: 'Resumen visual'}};

const grad = (st, kind, stops, a = {}) => { const id = st.uid('kg'), g = st.defs.append(kind === 'r' ? 'radialGradient' : 'linearGradient').attr('id', id);
  Object.entries(a).forEach(([k, v]) => g.attr(k, v)); stops.forEach(([o, c, op]) => g.append('stop').attr('offset', o).attr('stop-color', c).attr('stop-opacity', op ?? 1)); return `url(#${id})`; };
const dots = (st, color, r = 3, pitch = 14, op = .5) => { const id = st.uid('kd'), p = st.defs.append('pattern').attr('id', id).attr('width', pitch).attr('height', pitch).attr('patternUnits', 'userSpaceOnUse');
  p.append('circle').attr('cx', pitch / 2).attr('cy', pitch / 2).attr('r', r).attr('fill', color).attr('opacity', op); return `url(#${id})`; };
const bar = (g, x, y, w, h, fill = C.ink, op = 1) => rr(g, x, y, w, h, h / 2, fill).attr('opacity', op);
const alpha = (n, q) => n.attr('opacity', clamp(q).toFixed(3));

// ---------------------------------------------------------------- 1 manga
function manga(g, W, H, p, st) {
  const page = g.append('g'), pw = 880, ph = 470;
  rr(page, -pw / 2, -ph / 2, pw, ph, 10, C.surface).attr('filter', st.url('lift'));
  const A = {x: -pw / 2 + 14, y: -ph / 2 + 14, w: 450, h: ph - 28}, B = {x: A.x + A.w + 14, y: A.y, w: pw - 28 - A.w - 14, h: (ph - 42) / 2}, Cc = {x: B.x, y: B.y + B.h + 14, w: B.w, h: B.h};
  const cell = r => { const c = page.append('g'), id = st.uid('mc'); st.defs.append('clipPath').attr('id', id).append('rect').attr('x', r.x).attr('y', r.y).attr('width', r.w).attr('height', r.h);
    const art = c.append('g').attr('clip-path', `url(#${id})`); rr(c, r.x, r.y, r.w, r.h, 4, null, {stroke: C.ink, sw: 5}); return {c, art, r}; };
  const a = cell(A), b = cell(B), c = cell(Cc);
  rr(a.art, A.x, A.y, A.w, A.h, 0, grad(st, 'r', [[0, C.glow], [.55, C.accent], [1, C.clay]], {cx: .5, cy: .45, r: .75}));
  rr(a.art, A.x, A.y + A.h * .5, A.w, A.h * .5, 0, dots(st, C.ink, 3.4, 15, .45));
  const cx = A.x + A.w / 2, cy = A.y + A.h * .52, lines = a.art.append('g');
  Array.from({length: 40}, (_, i) => { const t = i / 40 * Math.PI * 2, r1 = 120 + (i % 3) * 18, r2 = 420; return path(lines, `M${(Math.cos(t) * r1).toFixed(1)},${(Math.sin(t) * r1).toFixed(1)} L${(Math.cos(t) * r2).toFixed(1)},${(Math.sin(t) * r2).toFixed(1)}`, {stroke: C.ink, sw: i % 2 ? 2.5 : 6}); });
  const fig = a.art.append('g');
  path(fig, 'M-150,170 C-150,60 -80,40 0,40 C80,40 150,60 150,170 Z', {fill: C.ink});
  path(fig, 'M-26,40 L0,92 L26,40 Z', {fill: C.surface});
  circ(fig, 0, -38, 74, C.surface, {stroke: C.ink, sw: 6});
  path(fig, 'M-84,-30 L-96,-112 L-52,-86 L-36,-134 L-8,-92 L26,-140 L40,-90 L84,-118 L76,-30 C60,-70 -60,-70 -84,-30 Z', {fill: C.ink});
  path(fig, 'M-46,-26 L-18,-34', {stroke: C.ink, sw: 9}); path(fig, 'M18,-34 L46,-26', {stroke: C.ink, sw: 9});
  circ(fig, -30, -12, 9, C.ink); circ(fig, 30, -12, 9, C.ink); path(fig, 'M-16,26 Q0,42 16,26', {stroke: C.ink, sw: 6});
  const burst = a.c.append('g'); path(burst, 'M0,-74 L18,-30 L66,-48 L38,-6 L84,22 L34,28 L42,76 L4,48 L-30,86 L-34,36 L-86,40 L-50,6 L-80,-40 L-30,-34 Z', {fill: C.alert, stroke: C.ink, sw: 5});
  text(burst, 0, 14, '¡PUM!', {...GROT, size: 40, anchor: 'middle', color: C.surface});
  rr(b.art, B.x, B.y, B.w, B.h, 0, grad(st, 'l', [[0, C.rose], [1, C.glow]], {x1: 0, y1: 0, x2: 0, y2: 1}));
  const sun = circ(b.art, B.x + B.w * .66, B.y + B.h * .62, 48, C.surface, {stroke: C.ink, sw: 4});
  [[0, 60, 30], [34, 86, 26], [66, 54, 34], [104, 100, 28], [136, 70, 32], [172, 92, 26], [204, 58, 34], [240, 80, 30], [272, 104, 30], [306, 64, 28]].forEach(([dx, hh, ww]) => rr(b.art, B.x + dx, B.y + B.h - hh, ww, hh, 0, C.ink));
  rr(c.art, Cc.x, Cc.y, Cc.w, Cc.h, 0, C.ink); rr(c.art, Cc.x, Cc.y, Cc.w, Cc.h, 0, dots(st, C.rose, 3.2, 14, .55));
  const bub = c.art.append('g').attr('transform', `translate(${Cc.x + Cc.w / 2} ${Cc.y + Cc.h / 2 - 6})`);
  path(bub, 'M-120,-44 Q-120,-62 -100,-62 H100 Q120,-62 120,-44 V30 Q120,48 100,48 H30 L-8,84 L-6,48 H-100 Q-120,48 -120,30 Z', {fill: C.surface, stroke: C.ink, sw: 5});
  text(bub, 0, 20, '¡QUÉ BUENO!', {...GROT, size: 40, anchor: 'middle', color: C.ink});
  const tag = g.append('g'); rr(tag, -120, -26, 240, 52, 26, C.accent, {stroke: C.ink, sw: 4}); text(tag, 0, 14, 'ESTILO MANGA', {...GROT, size: 32, anchor: 'middle', color: C.ink});
  return {seek(u) {
    [[a, .05, -3], [b, .3, 3], [c, .5, -2]].forEach(([k, s0, r]) => { const q = sp(u, s0, 8), mx = k.r.x + k.r.w / 2, my = k.r.y + k.r.h / 2;
      k.c.attr('transform', `translate(${mx} ${my}) rotate(${((1 - ease(q)) * r).toFixed(2)}) scale(${Math.max(.001, POP(q, 1.3)).toFixed(3)}) translate(${-mx} ${-my})`); alpha(k.c, q * 3); });
    const lq = ease(sp(u, .12, 14)); lines.attr('transform', `translate(${cx} ${cy}) scale(${(.7 + .3 * lq).toFixed(3)})`); alpha(lines, lq);
    fig.attr('transform', `translate(${cx} ${cy + 30 + (1 - ease(sp(u, .2, 10))) * 40})`);
    sun.attr('cy', B.y + B.h * .62 - ease(sp(u, .4, 24)) * 26);
    const bq = sp(u, 1.0, 7); place(burst, A.x + A.w - 78, A.y + 82, Math.max(.001, POP(bq, 2)) * (1 + .04 * Math.sin(u * 16)), -8); alpha(burst, bq * 4);
    const tq = sp(u, 1.35, 7); place(tag, 0, ph / 2 + 4, Math.max(.001, POP(tq, 1.8)), -3); alpha(tag, tq * 4);
    page.attr('transform', `rotate(${(-1.2 + Math.sin(u * 1.3) * .25).toFixed(3)})`);
  }};
}

// ---------------------------------------------------------------- 2 timeline
function timeline(g, W, H, p, st) {
  const pts = [[-400, 120], [-200, -60], [0, 100], [200, -70], [400, 90]];
  const d = `M${pts[0]} C-300,120 -300,-60 ${pts[1]} S-100,100 ${pts[2]} S100,-70 ${pts[3]} S300,90 ${pts[4]}`;
  const glow = path(g, d, {stroke: C.accent, sw: 22}).attr('filter', st.url('lift')), track = path(g, d, {stroke: C.line, sw: 6}), live = path(g, d, {stroke: C.accent, sw: 8});
  const nodes = pts.map(([x, y], i) => { const n = g.append('g'), up = y > 0 ? -1 : 1;
    path(n, `M0,0 V${up * 66}`, {stroke: C.surface, sw: 3}).attr('opacity', .6);
    circ(n, 0, 0, 22, C.accent, {stroke: C.ink, sw: 6}); text(n, 0, 8, String(i + 1), {...GROT, size: 22, anchor: 'middle', color: C.ink});
    const card = n.append('g').attr('transform', `translate(0 ${up * 112})`); rr(card, -84, -48, 168, 96, 14, C.surface).attr('filter', st.url('lift'));
    rr(card, -84, -48, 168, 26, 14, SERIES[i % SERIES.length]); bar(card, -62, -38, 76, 8, C.ink, .8); bar(card, -62, -6, 124, 9, C.ink, .85); bar(card, -62, 14, 92, 9, C.ink, .35);
    return {n, x, y}; });
  const ring = g.append('g'); circ(ring, 0, 0, 14, C.surface, {stroke: C.accent, sw: 5});
  const probe = path(g, d, {stroke: 'none'}).node();
  return {seek(u) {
    const q = ease(sp(u, .1, 30)), L = probe.getTotalLength ? probe.getTotalLength() : 1100;
    glow.attr('stroke-dasharray', L).attr('stroke-dashoffset', (L * (1 - q)).toFixed(1)).attr('opacity', .18);
    live.attr('stroke-dasharray', L).attr('stroke-dashoffset', (L * (1 - q)).toFixed(1)); track.attr('opacity', .45);
    nodes.forEach(({n, x, y}, i) => { const k = sp(u, .2 + i * .24, 8); place(n, x, y, Math.max(.001, POP(k, 1.6))); alpha(n, k * 3); });
    const m = probe.getPointAtLength ? probe.getPointAtLength(L * q) : {x: 0, y: 0}; place(ring, m.x, m.y, 1 + .15 * Math.sin(u * 9)); alpha(ring, q > .02 && q < .995 ? 1 : 0);
  }};
}

// ---------------------------------------------------------------- 3 exploded
function exploded(g, W, H, p, st) {
  const tints = [C.surface, C.glow, C.rose, C.accent, C.line], names = ['TAPA', 'PANTALLA', 'CIRCUITO', 'BATERÍA', 'MARCO'], lw = 380, lh = 92, sk = 78;
  const shadow = g.append('ellipse').attr('rx', 230).attr('ry', 34).attr('fill', C.black).attr('opacity', .3).attr('cy', 205);
  const layers = tints.map((t, i) => { const n = g.append('g'), s = n.append('g');
    path(s, `M${-lw / 2},0 L${-lw / 2 + sk},${-lh / 2} H${lw / 2 + sk} L${lw / 2},0 Z`, {fill: t, stroke: C.ink, sw: 4});
    path(s, `M${-lw / 2},0 H${lw / 2} V18 H${-lw / 2} Z`, {fill: t, stroke: C.ink, sw: 4}).attr('filter', 'brightness(.8)');
    path(s, `M${lw / 2},0 L${lw / 2 + sk},${-lh / 2} V${-lh / 2 + 18} L${lw / 2},18 Z`, {fill: t, stroke: C.ink, sw: 4}).attr('filter', 'brightness(.65)');
    if (i === 2) [[-60, -4], [20, -16], [90, -2], [150, -18]].forEach(([x, y]) => rr(s, x - 18, y - 8, 36, 16, 3, C.ink));
    if (i === 3) rr(s, -50, -34, 200, 30, 8, C.ink).attr('opacity', .75);
    if (i === 1) rr(s, -30, -36, 220, 34, 6, C.ink).attr('opacity', .8);
    const tag = n.append('g'); rr(tag, 0, -17, 150, 34, 17, C.ink, {stroke: C.surface, sw: 2}); text(tag, 75, 8, names[i], {font: F.mono, weight: 500, size: 21, anchor: 'middle', color: C.surface});
    const guide = path(n, 'M0,0', {stroke: C.surface, sw: 2.5}).attr('stroke-dasharray', '8 8'); return {n, tag, guide, i}; });
  return {seek(u) {
    const e = ease(sp(u, .6, 18)), gap = 78, float = Math.sin(u * 2.2) * 4;
    shadow.attr('rx', mix(210, 250, e)).attr('opacity', mix(.35, .18, e));
    layers.forEach(({n, tag, guide, i}) => { const y = (i - 2) * mix(22, gap, e) + 30 + float * (i % 2 ? 1 : -1), k = sp(u, .05 + (4 - i) * .09, 7);
      place(n, -70, y, Math.max(.001, POP(k, 1.3))); alpha(n, k * 3);
      tag.attr('transform', `translate(${lw / 2 + sk + 70} 0)`); alpha(tag, (e - .4) * 2.5); guide.attr('d', `M${lw / 2 + sk - 10},-4 H${lw / 2 + sk + 66}`).attr('opacity', e); });
  }};
}

// ---------------------------------------------------------------- 4 mind map
function mindmap(g, W, H, p, st) {
  const R = [[-330, -140], [-350, 60], [-190, 190], [0, -210], [210, -150], [340, 40]], hub = g.append('g');
  const rings = [0, 1].map(() => circ(g, 0, 0, 70, null, {stroke: C.accent, sw: 3}));
  const subs = R.map(([x, y]) => [0, 1].map(j => { const a = Math.atan2(y, x) + (j ? .6 : -.6); return [x + Math.cos(a) * 118, y + Math.sin(a) * 118]; }));
  const edges = R.map(([x, y]) => path(g, `M0,0 Q${x * .3},${y * .9} ${x},${y}`, {stroke: C.surface, sw: 4}).attr('opacity', .8));
  const sEdges = subs.map((s, i) => s.map(([sx, sy]) => path(g, `M${R[i][0]},${R[i][1]} L${sx},${sy}`, {stroke: C.line, sw: 2.5})));
  const sNodes = subs.map((s, i) => s.map(() => { const n = g.append('g'); circ(n, 0, 0, 16, SERIES[i % SERIES.length], {stroke: C.ink, sw: 4}); return n; }));
  circ(hub, 0, 0, 78, grad(st, 'r', [[0, C.glow], [1, C.accent]], {cx: .4, cy: .35, r: .8}), {stroke: C.ink, sw: 7}); text(hub, 0, 11, 'TEMA', {...GROT, size: 32, anchor: 'middle', color: C.ink});
  const nodes = R.map((_, i) => { const n = g.append('g'); rr(n, -74, -34, 148, 68, 34, C.surface, {stroke: C.ink, sw: 5}).attr('filter', st.url('lift')); circ(n, -42, 0, 12, SERIES[i % SERIES.length]); bar(n, -22, -10, 80, 9, C.ink, .85); bar(n, -22, 6, 56, 8, C.ink, .35); return n; });
  return {seek(u) {
    const h = sp(u, .05, 8); place(hub, 0, 0, Math.max(.001, POP(h, 1.5)) * (1 + .03 * Math.sin(u * 5)));
    rings.forEach((r, i) => { const q = ((u - .3 - i * .7) % 1.4) / 1.4; r.attr('r', 78 + Math.max(0, q) * 150).attr('opacity', q > 0 ? (1 - q) * .55 : 0); });
    R.forEach(([x, y], i) => { const t0 = .25 + i * .17, q = ease(sp(u, t0, 9)), k = sp(u, t0 + .1, 8);
      edges[i].attr('d', `M0,0 Q${(x * .3 * q).toFixed(1)},${(y * .9 * q).toFixed(1)} ${(x * q).toFixed(1)},${(y * q).toFixed(1)}`); place(nodes[i], x, y, Math.max(.001, POP(k, 1.5))); alpha(nodes[i], k * 3);
      subs[i].forEach(([sx, sy], j) => { const s = sp(u, t0 + .45 + j * .1, 7); sEdges[i][j].attr('opacity', s); place(sNodes[i][j], sx, sy, Math.max(.001, POP(s, 1.6))); alpha(sNodes[i][j], s * 3); }); });
  }};
}

// ---------------------------------------------------------------- 5 cheat sheet
function cheatsheet(g, W, H, p, st) {
  const sw = 760, sh = 480, sheet = g.append('g'), pg = sheet.append('g');
  rr(pg, -sw / 2, -sh / 2, sw, sh, 14, C.surface).attr('filter', st.url('lift')); rr(pg, -sw / 2, -sh / 2, sw, 64, 14, C.accent); rr(pg, -sw / 2, -sh / 2 + 40, sw, 24, 0, C.accent);
  text(pg, -sw / 2 + 28, -sh / 2 + 44, 'DATOS CLAVE', {...GROT, size: 34, color: C.ink}); [0, 1, 2].forEach(i => circ(pg, sw / 2 - 40 - i * 30, -sh / 2 + 32, 9, C.ink).attr('opacity', .8 - i * .25));
  const rows = [0, 1, 2, 3, 4].map(i => { const y = -sh / 2 + 112 + i * 56, r = pg.append('g'), hot = i === 1 || i === 3;
    if (hot) rr(r, -sw / 2 + 18, y - 20, 400, 40, 10, C.accent).attr('opacity', .35);
    circ(r, -sw / 2 + 44, y, 14, hot ? C.accent : C.surface, {stroke: C.ink, sw: 4}); const tick = path(r, `M${-sw / 2 + 37},${y} l6,7 l12,-14`, {stroke: C.ink, sw: 4.5});
    bar(r, -sw / 2 + 76, y - 9, 150 + (i * 47) % 130, 18, C.ink, .88); bar(r, -sw / 2 + 76 + 150 + (i * 47) % 130 + 14, y - 9, 56, 18, hot ? C.alert : C.rose); return {r, tick}; });
  const chart = pg.append('g').attr('transform', `translate(${sw / 2 - 170} ${-sh / 2 + 126})`); rr(chart, -130, -30, 260, 200, 14, C.ink);
  const bars = [80, 130, 100, 160, 120].map((h, i) => ({n: rr(chart, -100 + i * 44, 140 - h, 30, h, 8, SERIES[i % SERIES.length]), h}));
  const formula = pg.append('g').attr('transform', `translate(${sw / 2 - 170} ${sh / 2 - 74})`); rr(formula, -130, -26, 260, 52, 14, C.wine); text(formula, 0, 11, 'A + B = C', {font: F.mono, weight: 500, size: 30, anchor: 'middle', color: C.glow});
  const note = g.append('g'); rr(note, -64, -52, 128, 104, 8, C.rose).attr('filter', st.url('lift')); text(note, 0, 8, 'CLAVE', {...GROT, size: 40, anchor: 'middle', color: C.ink}); bar(note, -40, 24, 80, 8, C.ink, .4);
  return {seek(u) {
    const q = sp(u, .05, 9); place(sheet, 0, 0, Math.max(.001, POP(q, 1.25)), mix(-6, -2, ease(q)) + Math.sin(u * 1.4) * .4); alpha(sheet, q * 3);
    rows.forEach(({r, tick}, i) => { const k = sp(u, .35 + i * .2, 7); alpha(r, k * 3); tick.attr('opacity', clamp((k - .5) * 3)); r.attr('transform', `translate(${((1 - ease(k)) * -30).toFixed(1)} 0)`); });
    chart.attr('opacity', ease(sp(u, .5, 8))); bars.forEach(({n, h}, i) => { const k = ease(sp(u, .6 + i * .1, 14)); n.attr('height', Math.max(.01, h * k)).attr('y', 140 - h * k); }); alpha(formula, sp(u, 1.5, 8));
    const nq = sp(u, 1.6, 7); place(note, sw / 2 - 40, sh / 2 - 6, Math.max(.001, POP(nq, 1.9)), 8); alpha(note, nq * 4);
  }};
}
// ---------------------------------------------------------------- 0 intro: the five keywords as pills under a big serif title
function intro(g, W, H, p, st) {
  const names = p.pills ?? ['EXPLICACIÓN ANIME', 'LÍNEA DE TIEMPO', 'VISTA EN CAPAS', 'MAPA MENTAL', 'HOJA RESUMEN'], title = (p.title ?? 'Cinco *palabras clave* visuales').split('*');
  const t1 = text(g, 0, -150, title[0].trim().toUpperCase(), {font: F.head, size: 118, anchor: 'middle', color: C.surface}), t2 = text(g, 0, -42, (title[1] ?? '').trim().toLowerCase(), {font: F.italic, size: 150, anchor: 'middle', color: C.accent});
  const pos = names.length === 5 ? [[-230, 70], [230, 70], [-300, 150], [0, 150], [300, 150]] : names.length === 3 ? [[-230, 70], [230, 70], [0, 150]] : [];
  const pills = names.map((n, i) => { const k = g.append('g'); rr(k, -190 + (i > 1 ? 40 : 0), -34, 380 - (i > 1 ? 80 : 0), 68, 34, C.surface).attr('filter', st.url('lift')); circ(k, -150 + (i > 1 ? 40 : 0), 0, 22, C.accent); text(k, -150 + (i > 1 ? 40 : 0), 9, String(i + 1), {...GROT, size: 26, anchor: 'middle', color: C.ink});
    text(k, -112 + (i > 1 ? 40 : 0), 10, n, {...GROT, size: 25, color: C.ink}); return k; });
  return {seek(u) {
    const q = sp(u, .05, 10); place(t1, 0, 0, 1); alpha(t1, q * 3); t1.attr('transform', `translate(0 ${((1 - ease(q)) * 30).toFixed(1)})`);
    const q2 = sp(u, .2, 10); alpha(t2, q2 * 3); t2.attr('transform', `translate(0 ${((1 - ease(q2)) * 30).toFixed(1)})`);
    pills.forEach((k, i) => { const z = sp(u, .45 + i * .16, 7); place(k, pos[i][0] * .96, pos[i][1] + 70, Math.max(.001, POP(z, 1.6))); alpha(k, z * 3); });
  }};
}
const SCENES = {manga, timeline, exploded, mindmap, cheatsheet, intro};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, life = props.life ?? null;
  const variant = SCENES[p.variant] ? p.variant : 'manga', d = DEF[variant], W = p.w, H = p.h;
  const number = p.number ?? d.number, label = String(p.label ?? d.label).toUpperCase();
  const root = st.root.append('g'), panel = root.append('g');
  const cid = st.uid('kc'); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', -W / 2).attr('y', -H / 2).attr('width', W).attr('height', H).attr('rx', 28);
  const bgG = panel.append('g').attr('clip-path', `url(#${cid})`);
  rr(bgG, -W / 2, -H / 2, W, H, 0, grad(st, 'l', [[0, C.wine], [.55, C.ink], [1, C.deep]], {x1: 0, y1: 0, x2: .6, y2: 1}));
  const blobs = [[-.3, -.35, 360, C.accent, .22], [.35, .4, 320, C.rose, .16], [.4, -.3, 240, C.glow, .12]].map(([bx, by, r, c, o]) => ({b: circ(bgG, bx * W, by * H, r, grad(st, 'r', [[0, c, o], [1, c, 0]])), bx, by}));
  rr(bgG, -W / 2, -H / 2, W, H, 0, dots(st, C.surface, 1.6, 26, .09));
  rr(panel, -W / 2, -H / 2, W, H, 28, null, {stroke: C.surface, sw: 2, so: .22});
  const badge = panel.append('g').attr('transform', `translate(${-W / 2 + 64} ${-H / 2 + 62})`);
  if (number) { circ(badge, 0, 0, 38, C.accent); text(badge, 0, 16, String(number), {...GROT, size: 48, anchor: 'middle', color: C.ink}); }
  const size = Math.min(60, fit(label || 'X', W - 420, 60, GROT)); if (label) text(panel, -W / 2 + 120, -H / 2 + 62 + size * .36, label, {...GROT, size, color: C.surface});
  if (number) Array.from({length: 5}, (_, i) => circ(panel, W / 2 - 52 - (4 - i) * 30, -H / 2 + 62, i + 1 === number ? 9 : 6, i + 1 === number ? C.accent : C.surface).attr('opacity', i + 1 === number ? 1 : .35));
  const scene = panel.append('g').attr('transform', `translate(0 ${(H / 2 - 262).toFixed(1)})`);
  const s = SCENES[variant](scene, W, H - 130, p, st);
  return {seek(t) {
    const u = t - p.begin, out = ease(leave(t, life, .2)), pq = POP(span(u, 0, FR(7)), 1.3), a = clamp(u / FR(2));
    root.attr('opacity', (a * (1 - out)).toFixed(3));
    place(root, p.x, p.y + out * 24, Math.max(0.001, pq) * mix(1, .94, out));
    blobs.forEach(({b, bx, by}, i) => b.attr('cx', bx * W + Math.sin(u * .7 + i * 2) * 40).attr('cy', by * H + Math.cos(u * .6 + i) * 30));
    const su = u - (p.sceneAt ?? 0) - .12; scene.attr('visibility', su < 0 ? 'hidden' : null); if (su >= 0) s.seek(su);
  }};
}
