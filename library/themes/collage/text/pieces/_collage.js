// RANSOM-NOTE COLLAGE TEXT for collage: every letter is its own cut-out scrap of paper (own paper, typeface, size, tilt,
// baseline, cut edge), slammed in on a STEPPED 12 fps clock with an elastic overshoot, then "boiled" (3 poses, +-1.5 deg, +-2 px)
// like stop-motion, and shaken off the table at the end. Everything is a pure function of the frame number; ragged edges and
// choices come from hash() only.
import {C, clamp, hash, text} from '../../kit.js';
import {paperDefs, tornPath, tape} from '../../overlays/pieces/_paper.js';

export const FPS = 12;
/** the stepped clock: t (s) -> integer frame at 12 fps */
export const frame = t => Math.floor(Math.max(0, t) * FPS + 1e-4);
const f1 = n => (+n).toFixed(1);

// ---------------------------------------------------------------- the cabinet: typefaces and papers
const STYLES = [
  {f: '"Fraunces"', w: 900, c: 'u', m: 1.0}, {f: '"Fraunces Italic"', w: 700, c: 'l', m: 1.08}, {f: '"Archivo"', w: 900, c: 'u', m: .96},
  {f: '"Inter Tight"', w: 800, c: 'u', m: 1.02}, {f: '"DM Sans"', w: 900, c: 'u', m: .96}, {f: '"Bodoni Moda"', w: 800, c: 'u', m: 1.0},
  {f: '"Playfair Display"', w: 900, c: 'u', m: .98}, {f: '"Playfair Display"', w: 700, c: 'l', m: 1.04}, {f: '"DM Serif Display"', w: 400, c: 'l', m: 1.04},
  {f: '"Instrument Serif"', w: 400, c: 'l', m: 1.2}, {f: '"Instrument Serif Italic"', w: 400, c: 'l', m: 1.2}, {f: '"DM Mono"', w: 500, c: 'u', m: .92},
  {f: '"Newsreader"', w: 800, c: 'l', m: 1.04},
];
export const PAPERS = {
  cream: {fill: C.paper, glyph: C.ink, wt: 2}, kraft: {fill: C.clay, glyph: C.ink, wt: 2}, white: {fill: C.card, glyph: C.ink, wt: 2},
  ink: {fill: C.ink, glyph: C.paper, wt: 1.6}, news: {fill: '#D2CFC6', glyph: C.ink, wt: 2, dots: true}, sand: {fill: C.stone, glyph: C.ink, wt: 1.4},
  teal: {fill: C.crimson, glyph: C.card, wt: 0}, deep: {fill: C.wine, glyph: C.blush, wt: 0},
  sun: {fill: C.sun, glyph: C.ink, wt: 1.3}, sky: {fill: C.sky, glyph: '#FFFFFF', wt: 1.1}, pink: {fill: C.pink, glyph: C.ink, wt: 1.0},
};
const ctx = document.createElement('canvas').getContext('2d');
function metrics(ch, st, gs) {
  ctx.font = `${st.w} ${gs}px ${st.f}`; const m = ctx.measureText(ch);
  const l = m.actualBoundingBoxLeft || 0, r = m.actualBoundingBoxRight || m.width, a = m.actualBoundingBoxAscent || gs * .7, d = m.actualBoundingBoxDescent || 0;
  return {adv: m.width, bw: Math.max(m.width, l + r), asc: a, desc: Math.max(0, d)};
}
const pick = (h, entries) => { const tot = entries.reduce((s, e) => s + e[1], 0); let x = h * tot; for (const [k, w] of entries) { if ((x -= w) < 0) return k; } return entries[0][0]; };

/** A scissor-cut (4-7 corners, a chamfer or a kink) or torn scrap outline in base units, centred on 0,0. */
function outline(w, h, seed, torn) {
  if (torn) return tornPath(-w / 2, -h / 2, w, h, {seed, amp: 2.4, step: 8, sides: ['tb', 'lr', 'tblr', 'tr', 'bl', 'tbl'][Math.floor(hash(1, seed) * 6)]});
  const j = Math.min(w, h) * .085, q = k => (hash(k, seed) - .5) * 2 * j;
  let pts = [[-w / 2 + q(1) + j, -h / 2 + q(2) + j], [w / 2 + q(3) - j, -h / 2 + q(4) + j], [w / 2 + q(5) - j, h / 2 + q(6) - j], [-w / 2 + q(7) + j, h / 2 + q(8) - j]];
  const out = [], cut = Math.min(w, h) * (.16 + hash(9, seed) * .1), which = Math.floor(hash(10, seed) * 4), chamfer = hash(11, seed) < .38, kink = hash(12, seed) < .4;
  pts.forEach((p, i) => {
    const prev = pts[(i + 3) % 4], next = pts[(i + 1) % 4];
    if (chamfer && i === which) { const a = [p[0] + Math.sign(prev[0] - p[0] || 1) * 0, p[1]], n1 = unit(p, prev), n2 = unit(p, next); out.push([p[0] + n1[0] * cut, p[1] + n1[1] * cut], [p[0] + n2[0] * cut, p[1] + n2[1] * cut]); void a; }
    else out.push(p);
    if (kink && i === (which + 2) % 4) out.push([(p[0] + next[0]) / 2 + q(13) * .8, (p[1] + next[1]) / 2 + q(14) * .8]);
  });
  return 'M' + out.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
}
const unit = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; };

// ---------------------------------------------------------------- planning (pure, no DOM): one row of scraps at base size 100
/** str: letters, spaces and *marked* runs (teal scraps). opts: seed, avoid [paper names], rotMax (deg), teal (weight of teal blocks among unmarked). Metrics are at size 100; scale by size/100. */
export function planWord(str, {seed = 1, avoid = [], rotMax = 9, tealWt = null, lowerBias = .5} = {}) {
  const parts = String(str ?? '').split('*'), chars = [];
  parts.forEach((p, i) => [...p].forEach(ch => chars.push({ch, mark: i % 2 === 1})));
  const hasMark = chars.some(c => c.mark), teal = tealWt ?? (hasMark ? 0 : .9);
  let pen = 0, prevStyle = -1, prevPaper = '', n = 0; const letters = [];
  chars.forEach((c, i) => {
    if (c.ch === ' ') { pen += 34; letters.push({space: true}); return; }
    const s = seed * 17 + i * 5 + n;
    let si = Math.floor(hash(1, s) * STYLES.length); if (si === prevStyle) si = (si + 1 + Math.floor(hash(2, s) * 3)) % STYLES.length;
    const style = STYLES[si]; prevStyle = si;
    const upper = style.c === 'u' ? hash(3, s) < .86 : hash(3, s) < (.22 + (1 - lowerBias) * .3), ch = upper ? c.ch.toUpperCase() : c.ch.toLowerCase();
    const m = 1 + (hash(4, s) - .5) * .24, gs = 100 * m * style.m, mt = metrics(ch, style, gs), pad = gs * .15;
    const bw = mt.bw + 2 * pad, bh = Math.max(mt.asc + mt.desc + 2 * pad, gs * .58);
    let paper;
    if (c.mark) paper = n % 2 === 0 || hash(5, s) < .35 ? 'teal' : 'deep';
    else { const ent = Object.entries(PAPERS).map(([k, v]) => [k, avoid.includes(k) || k === prevPaper ? 0 : (k === 'teal' ? teal : v.wt)]).filter(e => e[1] > 0); paper = pick(hash(6, s), ent); }
    prevPaper = paper; n++;
    const gap = -.04 * 100 + hash(7, s) * 6, cx = pen + bw / 2;
    letters.push({ch, style, gs, paper, mark: c.mark, bw, bh, asc: mt.asc, desc: mt.desc, cx, dy: (hash(8, s) - .5) * 14, rot: (hash(9, s) - .5) * 2 * rotMax, d: outline(bw, bh, s + 3, hash(10, s) < .3), seed: s,
      wob: (hash(11, s) < .5 ? -1 : 1) * (9 + hash(12, s) * 9)});
    pen += bw + gap;
  });
  const real = letters.filter(l => !l.space), w100 = pen;
  const marked = real.filter(l => l.mark);
  return {letters, real, w100, h100: 128, seed, markedX: marked.length ? [Math.min(...marked.map(l => l.cx - l.bw / 2)), Math.max(...marked.map(l => l.cx + l.bw / 2))] : null};
}

// ---------------------------------------------------------------- drawing
const dotsPattern = st => st._ht ??= (() => {
  const p = st.defs.append('pattern').attr('id', `${st.id}-ht`).attr('width', 7).attr('height', 7).attr('patternUnits', 'userSpaceOnUse').attr('patternTransform', 'rotate(28)');
  p.append('circle').attr('cx', 3.5).attr('cy', 3.5).attr('r', 1.5).attr('fill', C.ink).attr('opacity', .38); return `url(#${st.id}-ht)`;
})();

/** One word (a row of scraps) centred on (x, y); y is the middle of the capitals. size = glyph size in px. rot = whole-word tilt (deg). */
export function makeWord(st, parent, plan, size, {x = 0, y = 0, rot = 0, boil = 1, lowRes = false, len = 7} = {}) {
  const k = size / 100, pp = paperDefs(st), ht = dotsPattern(st), root = (parent.root ?? parent).append('g'), W = plan.w100 * k;
  root.attr('transform', `translate(${f1(x)} ${f1(y)}) rotate(${rot})`);
  const x0 = -W / 2, baseY = size * .35, nodes = [];
  plan.real.forEach((L, j) => {
    const P = PAPERS[L.paper], wrap = root.append('g'), body = wrap.append('g');
    body.append('path').attr('d', L.d).attr('fill', P.fill).attr('stroke', C.card).attr('stroke-width', 4.6).attr('stroke-linejoin', 'round');
    body.append('path').attr('d', L.d).attr('fill', pp.fibre).attr('opacity', .42).attr('pointer-events', 'none');
    if (P.dots) body.append('path').attr('d', L.d).attr('fill', ht).attr('pointer-events', 'none');
    const yb = (L.asc - L.desc) / 2;
    text(body, 0, yb, L.ch, {font: L.style.f, size: L.gs, weight: L.style.w, anchor: 'middle', color: P.glyph});
    const px = x0 + L.cx * k, py = baseY - (L.asc - L.desc) / 2 * k + L.dy * k * .7;
    nodes.push({L, j, wrap, body, px, py, k});
  });
  const api = {g: root, w: W, h: size * 1.2, size, nodes, plan, x, y, rot};
  /** boxes (in the word's parent space, ignoring tilt) of the marked letters, or of the whole word */
  api.box = (marked = true) => { const a = marked && plan.markedX ? plan.markedX : [0, plan.w100]; return {cx: x + (x0 + (a[0] + a[1]) / 2 * k), cy: y, w: (a[1] - a[0]) * k, h: size * 1.25}; };
  /** pose every scrap for frame fr: slam start frame of letter j = f0 + j * step (+ jit frames), exit from frame outF (null = stay). */
  api.seek = (fr, f0, {step = 1, jit = 0, outF = null, tint = null} = {}) => {
    nodes.forEach(n => {
      const L = n.L, s0 = f0 + n.j * step + (jit ? Math.floor(hash(n.j, plan.seed + 3) * (jit + 1)) : 0), u = (fr - s0) / len;
      if (u < 0) { n.wrap.attr('display', 'none'); return; }
      let sc = 1, rr = 0, dy = 0, lift = 1;
      if (u < 1) { const e = Math.exp(-5.5 * u) * Math.cos(3.3 * Math.PI * u); sc = 1 + .6 * e; rr = e * L.wob; dy = -e * size * .1; lift = sc > 1.1 ? 2 : 1; }
      const pose = (fr + n.j * 2) % 3, bs = size / 130, bx = (hash(pose, L.seed + 40) - .5) * 4 * bs * boil, by = (hash(pose, L.seed + 50) - .5) * 4 * bs * boil, br = (hash(pose, L.seed + 60) - .5) * 3 * boil;
      let ox = 0, oy = 0, or = 0, op = 1;
      if (outF != null) { const tt = (fr - outF - Math.floor(hash(n.j, plan.seed + 77) * 5)) / FPS; if (tt > 0) { const f = fall(tt, hash(n.j, plan.seed + 78)); ox = f.dx; oy = f.dy; or = f.r; sc *= f.s; op = f.op; lift = 2; } }
      if (op <= .01) { n.wrap.attr('display', 'none'); return; }
      n.wrap.attr('display', null).attr('opacity', op >= .999 ? null : op.toFixed(2)).attr('filter', lift === 2 ? pp.lift2 : pp.lift1);
      n.body.attr('transform', `translate(${f1(n.px + bx + ox)} ${f1(n.py + dy + by + oy)}) rotate(${(L.rot + rr + br + or).toFixed(2)}) scale(${(k * sc).toFixed(4)})`);
    });
  };
  /** frames a word needs to finish arriving, and the first frame it is complete */
  api.arrive = (step = 1, jit = 0) => (plan.real.length - 1) * step + jit + len + 1;
  return api;
}
/** a scrap shaken off the table: tt seconds since it was released */
export function fall(tt, h) {
  return {dx: (h - .5) * 170 * tt + Math.sin(tt * 16 + h * 6) * 20 * Math.min(1, tt * 4), dy: -50 * tt + 2500 * tt * tt, r: (h - .5) * 420 * tt, s: 1 - .14 * clamp(tt * 2), op: 1 - clamp((tt - .14) / .3)};
}
/** frames at which a staggered exit is over (max delay 4 frames + .45 s) */
export const EXIT_S = .8;

// ---------------------------------------------------------------- decoration: torn tape strips, dashed hand-drawn arrows and circles
/** elastic stepped pop of a decoration that sticks on at frame f0: returns {sc, op, rot} for frame fr */
export function pop(fr, f0, len = 6) {
  const u = (fr - f0) / len; if (u < 0) return null;
  if (u >= 1) return {sc: 1, rot: 0};
  const e = Math.exp(-5.5 * u) * Math.cos(3.3 * Math.PI * u); return {sc: 1 + .35 * e, rot: e * 7};
}
/** a washi strip with a quick stick-on; returns {g, seek(fr, f0, outF)} (x, y centre, rot deg) */
export function tapeStrip(st, parent, x, y, rot, {w = 120, h = 36, fill = C.blush, op = .86} = {}) {
  const wrap = (parent.root ?? parent).append('g'), g = wrap.append('g'); tape(g, w, h, {fill, op, stripe: true});
  return {g: wrap, seek(fr, f0, outF = null) {
    const p = pop(fr, f0); if (!p) { wrap.attr('display', 'none'); return; }
    let dx = 0, dy = 0, rr = 0, o = 1;
    if (outF != null) { const tt = (fr - outF - 2) / FPS; if (tt > 0) { const f = fall(tt, hash(Math.round(x), 5)); dx = f.dx; dy = f.dy; rr = f.r; o = f.op; } }
    if (o <= .01) { wrap.attr('display', 'none'); return; }
    wrap.attr('display', null).attr('opacity', o >= .999 ? null : o.toFixed(2)).attr('transform', `translate(${f1(x + dx)} ${f1(y + dy)}) rotate(${(rot + p.rot + rr).toFixed(2)}) scale(${p.sc.toFixed(3)})`);
  }};
}
function dashSegments(pathNode, dash, gap) {
  const L = pathNode.getTotalLength(), segs = [];
  for (let s = 0; s < L - 2; s += dash + gap) {
    const e = Math.min(L, s + dash), a = pathNode.getPointAtLength(s), m = pathNode.getPointAtLength((s + e) / 2), b = pathNode.getPointAtLength(e);
    segs.push(`M${f1(a.x)} ${f1(a.y)}L${f1(m.x)} ${f1(m.y)}L${f1(b.x)} ${f1(b.y)}`);
  }
  return segs;
}
/** draw-on, stepped: a dashed marker path revealed one dash at a time. d = svg path. head: [x, y, angle] arrowhead (solid) shown when drawn. */
function dashed(st, parent, d, {color = C.ink, width = 5.5, dash = 26, gap = 15, head = null, seedKey = 1} = {}) {
  const g = (parent.root ?? parent).append('g').attr('fill', 'none').attr('stroke', color).attr('stroke-width', width).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  const probe = g.append('path').attr('d', d).attr('opacity', 0), segs = dashSegments(probe.node(), dash, gap); probe.remove();
  const body = g.append('path'), hd = head ? g.append('path').attr('d', head) : null;
  return {g, n: segs.length, seek(fr, f0, len = 7, outF = null) {
    const u = (fr - f0) / len; if (u < 0) { g.attr('display', 'none'); return; }
    let o = 1, dy = 0; if (outF != null) { const tt = (fr - outF - 1) / FPS; if (tt > 0) { const f = fall(tt, hash(seedKey, 9)); o = f.op; dy = f.dy; } }
    if (o <= .01) { g.attr('display', 'none'); return; }
    const k = Math.ceil(segs.length * clamp(u));
    g.attr('display', null).attr('opacity', o >= .999 ? null : o.toFixed(2)).attr('transform', dy ? `translate(0 ${f1(dy)})` : null);
    body.attr('d', segs.slice(0, k).join('')); hd?.attr('opacity', u >= 1 ? 1 : 0);
  }};
}
/** a wobbly hand-drawn ring (dashed) around a box {cx, cy, w, h}; it overshoots its own start a little */
export function handCircle(st, parent, box, {seed = 1, color = C.crimson, pad = 26, width = 5.5} = {}) {
  const rx = box.w / 2 + pad + 14, ry = box.h / 2 + pad * .6, N = 56, a0 = -2.2 + (hash(1, seed) - .5) * .6, pts = [];
  for (let i = 0; i <= N; i++) { const a = a0 + i / N * Math.PI * 2 * 1.07, w = 1 + (hash(i, seed + 4) - .5) * .05 + i / N * .035; pts.push([box.cx + Math.cos(a) * rx * w, box.cy + Math.sin(a) * ry * w]); }
  return dashed(st, parent, 'M' + pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L'), {color, width, seedKey: seed});
}
/** a curved dashed arrow from p0 to p1 (bending towards c) with a hand-drawn head */
export function handArrow(st, parent, p0, c, p1, {color = C.ink, width = 5.5, seed = 1} = {}) {
  const ang = Math.atan2(p1[1] - c[1], p1[0] - c[0]), L = 34, spread = .5, wob = (hash(1, seed) - .5) * .2;
  const h = [[p1[0] - Math.cos(ang - spread + wob) * L, p1[1] - Math.sin(ang - spread + wob) * L], [p1[0] - Math.cos(ang + spread + wob) * L * .9, p1[1] - Math.sin(ang + spread + wob) * L * .9]];
  const head = `M${f1(h[0][0])} ${f1(h[0][1])}L${f1(p1[0])} ${f1(p1[1])}L${f1(h[1][0])} ${f1(h[1][1])}`;
  return dashed(st, parent, `M${f1(p0[0])} ${f1(p0[1])}Q${f1(c[0])} ${f1(c[1])} ${f1(p1[0])} ${f1(p1[1])}`, {color, width, head, seedKey: seed});
}
/** a fibre-grain wash over a ground (title cards), so the table reads as card stock */
export function grain(st, op = .4) { const pp = paperDefs(st); return st.root.append('rect').attr('width', st.W).attr('height', st.H).attr('fill', pp.fibre).attr('opacity', st.field.dark ? .1 : op).attr('pointer-events', 'none'); }
/** shuffle-free seed from a string */
export const seedOf = (s, extra = 0) => { let h = 7 + extra; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h || 1; };
