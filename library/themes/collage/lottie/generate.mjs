#!/usr/bin/env node
// Writes the collage theme's original Lottie accents to animations/*.json (12 pieces).
// Look: scraps torn from paper with a white fibre rim and a soft ink shadow, hand-drawn marker strokes, tape; the
// kit's motion: elastic overshoot entries (about 0.3 s), a boil (every vertex re-jitters, 3 states) on a stepped
// 12 fps clock, exits are a fall. The file is 24 fps and every value is held for 2 frames, which is 12 fps stepped.
// Colours come from library/themes/collage/theme.json (roles only, no hex here). One loud accent per animation.
// Run: node library/themes/collage/lottie/generate.mjs
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';

const T = JSON.parse(readFileSync(new URL('../theme.json', import.meta.url), 'utf8')).colors;
const P = {paper: T.paper, card: T.card, ink: T.ink, tomato: T.crimson, sun: T.sun, sky: T.sky, pink: T.pink, clay: T.clay, tile: T.tile, blush: T.blush, stone: T.stone};
const rgba = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).concat(1);
const FR = 24, STEP = 2;                       // 24 fps file, values held 2 frames = 12 fps
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const jit = (seed, i, s, amp) => (hash(seed * 97 + i * 13.7 + (s % 3) * 5.31) - .5) * 2 * amp;   // boil: 3 states
/** Elastic overshoot entry (about 0.3 s): 0 -> ~1.18 -> settles at 1. */
const pop = (f, at, len = 7) => { const q = (f - at) / len; return q <= 0 ? 0 : q >= 1.8 ? 1 : 1 - Math.exp(-4.2 * q) * Math.cos(2 * Math.PI * 1.15 * q); };
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;

let CUR;
const sample = (N, fn) => { const k = []; for (let f = 0; f <= N + STEP; f += STEP) { const v = fn(f, f / STEP); k.push({t: f, s: Array.isArray(v) ? v : [v], h: 1}); } return {a: 1, k}; };
const still = v => ({a: 0, k: v});
const pathItem = (fn, closed) => ({ty: 'sh', ks: sample(CUR.N, (f, s) => { const v = fn(f, s); return {v, i: v.map(() => [0, 0]), o: v.map(() => [0, 0]), c: closed}; })});
const fill = (c, o = 100) => ({ty: 'fl', c: still(rgba(c)), o: still(o), r: 1});
const stroke = (c, w, o = 100) => ({ty: 'st', c: still(rgba(c)), o: still(o), w: still(w), lc: 2, lj: 2, ml: 4});
const trim = fn => ({ty: 'tm', s: still(0), e: sample(CUR.N, fn), o: still(0), m: 1});
const group = (items, p = [0, 0]) => ({ty: 'gr', it: [...items, {ty: 'tr', p: still(p), a: still([0, 0]), s: still([100, 100]), r: still(0), o: still(100)}]});
/** A layer; p/s/r/o are functions (frame, step) -> value. Every layer boils a little and falls at the end unless the doc loops. */
const L = (name, shapes, o = {}) => {
  const {N, fall} = CUR, fp = o.p || (() => [200, 200]), fs = o.s || (() => 100), fr = o.r || (() => 0), fo = o.o || (() => 100), seed = (o.seed ?? 3) + CUR.n++;
  const q = f => fall ? clamp((f - (N - 9)) / 9) : 0;
  return {ddd: 0, ind: 0, ty: 4, nm: name, sr: 1, ao: 0, bm: 0, ip: 0, op: N, st: 0, shapes,
    ks: {o: sample(N, fo), a: still([0, 0, 0]),
      r: sample(N, (f, s) => fr(f, s) + jit(seed, 1, s, o.boil ?? 1.6) + q(f) * 26 * (hash(seed) > .5 ? 1 : -1)),
      p: sample(N, (f, s) => { const p = fp(f, s); return [p[0] + jit(seed, 2, s, 1.2), p[1] + jit(seed, 3, s, 1.2) + q(f) ** 2 * 460, 0]; }),
      s: sample(N, (f, s) => { const v = fs(f, s); return Array.isArray(v) ? v : [v, v, 100]; })}};
};
const doc = (name, N, build, o = {}) => {
  CUR = {N, fall: o.fall ?? !o.loop, n: 0};
  const layers = build().filter(Boolean).map((l, i) => ({...l, ind: i + 1}));
  return {v: '5.12.2', fr: FR, ip: 0, op: N, w: 400, h: 400, nm: name, ddd: 0, assets: [], layers, meta: {g: 'library/themes/collage/lottie/generate.mjs', background: P.paper, loop: !!o.loop}};
};

// ---------------------------------------------------------------- torn-paper geometry (every point boils)
const ellipseTorn = (rx, ry, n, seed, amp = 5) => (f, s) => Array.from({length: n}, (_, i) => { const a = i / n * 2 * Math.PI, k = 1 + jit(seed, i, s, amp / Math.min(rx, ry)); return [Math.cos(a) * rx * k, Math.sin(a) * ry * k]; });
const polyTorn = (base, seed, amp = 4) => (f, s) => base.map(([x, y], i) => [x + jit(seed, i * 2, s, amp), y + jit(seed, i * 2 + 1, s, amp)]);
const rectTorn = (w, h, seed, amp = 3.5, seg = 22) => {
  const pts = [], add = (x0, y0, x1, y1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / seg)); for (let i = 0; i < n; i++) pts.push([lerp(x0, x1, i / n), lerp(y0, y1, i / n)]); };
  add(-w / 2, -h / 2, w / 2, -h / 2); add(w / 2, -h / 2, w / 2, h / 2); add(w / 2, h / 2, -w / 2, h / 2); add(-w / 2, h / 2, -w / 2, -h / 2);
  return polyTorn(pts, seed, amp);
};
const starPts = (R, r, n) => Array.from({length: n * 2}, (_, i) => { const a = i / (n * 2) * 2 * Math.PI - Math.PI / 2, k = i % 2 ? r : R; return [Math.cos(a) * k, Math.sin(a) * k]; });
const heartPts = (sc, n = 36) => Array.from({length: n}, (_, i) => { const t = i / n * 2 * Math.PI; return [sc * 16 * Math.sin(t) ** 3, -sc * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; });
/** A paper scrap: fill, white fibre rim (a fat card-coloured stroke) and a soft ink shadow, from one or more path functions. */
const scrap = (parts, color, o = {}) => {
  const mk = extra => group([...parts.map(p => pathItem(p, true)), ...extra]);
  const rimW = o.rimW ?? 13, rim = o.rim ?? P.card;
  return [mk([fill(color)]), mk([fill(rim), stroke(rim, rimW)]), group([...parts.map(p => pathItem(p, true)), fill(P.ink, 20), stroke(P.ink, rimW, 20)], [5, 9])];
};
const popS = (at, len) => f => { const v = pop(f, at, len) * 100; return [v, v, 100]; };
/** A hand-drawn marker line from a point function of u in 0..1; boils, draws on with trim. */
const marker = (fn, n, seed, amp = 1.1) => (f, s) => Array.from({length: n + 1}, (_, i) => { const [x, y] = fn(i / n); return [x + jit(seed, i * 2, s, amp), y + jit(seed, i * 2 + 1, s, amp)]; });
const draw = (a, b, ease = x => 1 - (1 - x) ** 2) => f => ease(clamp((f - a) / (b - a))) * 100;
const line = (fn, n, seed, a, b, color, w, ease) => group([pathItem(marker(fn, n, seed), false), trim(draw(a, b, ease)), stroke(color, w)]);

const animations = {
  'arrow-scribble': doc('Arrow scribble', 66, () => {
    // A marker arrow with a loop in its shaft: it draws on, the head scratches in after it.
    const base = u => [-140 + 250 * u, 55 - 105 * u];
    const shaft = u => { const w = smooth((u - .34) / .26), th = 2 * Math.PI * w, [x, y] = base(u); return [x + 36 * Math.sin(th), y + 36 * (1 - Math.cos(th))]; };
    const ang = Math.atan2(-105, 250), tip = base(1), head = s => { const a = ang + Math.PI + s * .52; return [tip[0] + Math.cos(a) * 52, tip[1] + Math.sin(a) * 52]; };
    const arm = s => u => [tip[0] + (head(s)[0] - tip[0]) * u, tip[1] + (head(s)[1] - tip[1]) * u];
    return [
      L('head b', [line(arm(-1), 6, 11, 30, 38, P.tomato, 15)]),
      L('head a', [line(arm(1), 6, 12, 24, 32, P.tomato, 15)]),
      L('shaft', [line(shaft, 48, 13, 2, 26, P.tomato, 15, smooth)]),
    ];
  }),
  'hand-circle': doc('Hand circle', 66, () => {
    // A loose marker circle, drawn round about one and a quarter times, spiralling outwards a little.
    const circ = u => { const a = (-100 + 450 * u) * Math.PI / 180, r = 92 + 20 * u; return [Math.cos(a) * r * 1.12, Math.sin(a) * r]; };
    return [L('ring', [line(circ, 72, 21, 2, 20, P.tomato, 14, smooth)])];
  }),
  'underline-squiggle': doc('Underline squiggle', 66, () => [
    // A highlighter bar, a wavy marker underline over it and a short second squiggle.
    L('second', [line(u => [-60 + 150 * u, 62 + 5 * Math.sin(u * 22)], 30, 33, 16, 28, P.ink, 8)]),
    L('squiggle', [line(u => [-150 + 300 * u, 20 + 11 * Math.sin(u * 34)], 56, 32, 4, 20, P.tomato, 14, smooth)]),
    L('bar', [line(u => [-150 + 300 * u, -6 + 6 * Math.sin(u * 5)], 20, 31, 0, 12, P.sun, 44)]),
  ]),
  'star-burst': doc('Star burst', 66, () => {
    const outer = polyTorn(starPts(132, 86, 12), 41, 5), inner = polyTorn(starPts(82, 54, 12), 42, 3.5);
    const rays = Array.from({length: 12}, (_, i) => { const a = i / 12 * 2 * Math.PI; return group([pathItem(() => [[Math.cos(a) * 158, Math.sin(a) * 158], [Math.cos(a) * 184, Math.sin(a) * 184]], false), stroke(P.ink, 9)]); });
    return [
      L('rays', rays, {s: popS(6), r: f => 14 * (1 - clamp((f - 6) / 12))}),
      L('inner', scrap([inner], P.tomato, {rimW: 8}), {s: popS(4), r: f => -22 * (1 - clamp((f - 4) / 8))}),
      L('outer', scrap([outer], P.sun), {s: popS(0), r: f => 20 * (1 - clamp(f / 8))}),
    ];
  }),
  'sparkle-scraps': doc('Sparkle scraps', 66, () => {
    const spark = (R, seed) => polyTorn(starPts(R, R * .2, 4), seed, 3.5);
    const one = (name, R, at, color, x, y, seed) => L(name, scrap([spark(R, seed)], color, {rimW: 11}), {p: () => [x, y], s: (f, s) => { const v = pop(f, at) * (100 + (f > at + 14 ? 9 * Math.sin(s * 1.7 + seed) : 0)); return [v, v, 100]; }, r: (f, s) => 18 * (1 - clamp((f - at) / 8)) + (f > at + 14 ? 6 * Math.sin(s * .9 + seed) : 0)});
    return [one('small', 46, 12, P.tomato, 268, 262, 53), one('mid', 62, 6, P.pink, 276, 120, 52), one('big', 92, 0, P.sun, 140, 190, 51)];
  }),
  'tape-strip': doc('Tape strip', 66, () => {
    // A tile of paper with ink lines; a strip of tape slaps across its corner.
    const zig = (w, h, seed) => { const pts = [], n = 6; for (let i = 0; i <= n; i++) pts.push([-w / 2 + (i % 2 ? 7 : 0), -h / 2 + h * i / n]); for (let i = n; i >= 0; i--) pts.push([w / 2 - (i % 2 ? 7 : 0), -h / 2 + h * i / n]); return polyTorn(pts, seed, 1.2); };
    const slap = f => { const q = clamp((f - 8) / 5); return q * q; };
    return [
      L('tape', [group([pathItem(zig(150, 46, 62), true), fill(P.tile, 90)])], {p: f => [262, 114 - 110 * (1 - slap(f))], s: f => { const v = f < 8 ? 0 : lerp(150, 100, slap(f)) + (f > 12 ? 10 * (pop(f, 12, 6) - 1) : 0); return [v, v, 100]; }, r: f => lerp(-18, 24, slap(f))}),
      L('lines', [line(u => [-80 + 130 * u, -34], 8, 63, 16, 28, P.ink, 9), line(u => [-80 + 160 * u, 2], 8, 64, 22, 34, P.ink, 9), line(u => [-80 + 100 * u, 38], 8, 65, 28, 40, P.tomato, 11)], {r: () => -5}),
      L('tile', scrap([rectTorn(220, 170, 66)], P.card, {rim: P.stone, rimW: 8}), {s: popS(0), r: f => -5 + 12 * (1 - clamp(f / 8))}),
    ];
  }),
  'heart-pop': doc('Heart pop', 66, () => {
    const beat = f => { const a = f - 22, b = f - 34; return 1 + .13 * (a >= 0 ? Math.exp(-a / 3) * Math.sin(a * .9) * 1.4 : 0) + .09 * (b >= 0 ? Math.exp(-b / 3) * Math.sin(b * .9) * 1.4 : 0); };
    const ticks = Array.from({length: 7}, (_, i) => { const a = (-150 + i * 50) * Math.PI / 180; return group([pathItem(() => [[Math.cos(a) * 128, Math.sin(a) * 128 - 10], [Math.cos(a) * 160, Math.sin(a) * 160 - 10]], false), trim(f => clamp((f - 10) / 6) * 100 * (1 - clamp((f - 22) / 8))), stroke(P.ink, 9)]); });
    return [L('ticks', ticks), L('heart', scrap([polyTorn(heartPts(8.6), 71, 4)], P.tomato, {rimW: 14}), {p: () => [200, 206], s: f => { const v = pop(f, 0) * beat(f) * 100; return [v, v, 100]; }, r: f => -12 * (1 - clamp(f / 9))})];
  }),
  'check-cut': doc('Check cut', 66, () => {
    const chk = polyTorn([[-74, 4], [-48, -22], [-22, 6], [52, -66], [78, -40], [-22, 60]], 81, 2.4);
    return [
      L('check', scrap([chk], P.card, {rimW: 6}), {p: () => [200, 204], s: f => { const v = pop(f, 6, 6) * lerp(150, 100, clamp((f - 6) / 6)); return [v, v, 100]; }, r: f => -24 * (1 - clamp((f - 6) / 8))}),
      L('disc', scrap([ellipseTorn(112, 106, 22, 82, 5)], P.tomato, {rimW: 13}), {s: popS(0), r: f => 14 * (1 - clamp(f / 8))}),
    ];
  }),
  'paper-confetti': doc('Paper confetti', 72, () => {
    const cols = [P.tomato, P.sun, P.sky, P.pink, P.clay, P.card, P.ink];
    return Array.from({length: 20}, (_, i) => {
      const vx = (hash(i * 3.1) - .5) * 520, vy = -260 - hash(i * 5.7) * 260, w = 34 + hash(i * 7.3) * 30, h = 22 + hash(i * 9.9) * 20, spin = (hash(i * 2.3) - .5) * 900, at = Math.floor(hash(i) * 3);
      return L('scrap ' + i, scrap([rectTorn(w, h, 90 + i, 2.2, 14)], cols[i % cols.length], {rimW: 8}), {p: f => { const t = Math.max(0, f - at) / FR; return [200 + vx * t, 230 + vy * t + 330 * t * t]; }, r: f => spin * Math.max(0, f - at) / FR, s: f => { const v = f < at ? 0 : 100 * Math.min(1.1, .4 + (f - at) / 4); return [v, v, 100]; }, boil: 4});
    });
  }, {fall: false}),
  'speech-pop': doc('Speech pop', 66, () => {
    const body = ellipseTorn(138, 92, 24, 91, 5), tail = polyTorn([[-70, 70], [-96, 138], [-6, 88]], 92, 3);
    return [
      L('lines', [line(u => [-80 + 150 * u, -28], 8, 93, 14, 26, P.ink, 11), line(u => [-80 + 120 * u, 4], 8, 94, 20, 32, P.ink, 11), line(u => [-80 + 76 * u, 36], 6, 95, 26, 38, P.tomato, 12)], {p: () => [200, 178]}),
      L('bubble', scrap([body, tail], P.sun, {rimW: 14}), {p: () => [200, 178], s: popS(0), r: f => -10 * (1 - clamp(f / 8))}),
    ];
  }),
  'pointing-hand': doc('Pointing hand', 66, () => {
    // A hand cut from paper (blush, white rim) with a tomato cuff; it slides in from the left and pokes twice.
    const rr = (x, y, w, h, seed) => { const out = [], r = Math.min(w, h) / 2, c = [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]]; for (const [cx, cy, a0] of c) for (let k = 0; k <= 4; k++) { const a = (a0 + k * 22.5) * Math.PI / 180; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return polyTorn(out, seed, 1.6); };
    const parts = [rr(-70, -36, 100, 90, 101), rr(10, -16, 134, 30, 102), rr(-6, 12, 52, 26, 103), rr(-6, 36, 48, 24, 104), rr(-30, -58, 66, 28, 105)];
    const poke = f => { const a = f - 30, b = f - 42; return 16 * (a >= 0 && a < 12 ? Math.sin(a / 12 * Math.PI) : 0) + 16 * (b >= 0 && b < 12 ? Math.sin(b / 12 * Math.PI) : 0); };
    const pos = f => [214 + poke(f) - 220 * (1 - Math.min(1, pop(f, 0, 9))), 202];
    return [
      L('cuff', scrap([rr(-122, -50, 50, 118, 106)], P.tomato, {rimW: 12}), {p: pos}),
      L('hand', scrap(parts, P.blush, {rimW: 12}), {p: pos}),
    ];
  }),
  'loading-dots': doc('Loading dots', 36, () => {
    // Three paper dots hop one after another; loops.
    const cols = [P.ink, P.tomato, P.sun];
    return [2, 1, 0].map(i => L('dot ' + i, scrap([ellipseTorn(36, 36, 18, 111 + i, 3)], cols[i], {rimW: 9}), {
      p: f => [118 + i * 82, 216 - 64 * Math.max(0, Math.sin((f / 36 - i * .12) * 2 * Math.PI)) ** 2],
      s: f => { const v = 100 + 8 * Math.sin((f / 36 - i * .12) * 4 * Math.PI); return [v, v, 100]; }}));
  }, {loop: true}),
};

const dir = new URL('./animations/', import.meta.url);
mkdirSync(dir, {recursive: true});
for (const [id, data] of Object.entries(animations)) writeFileSync(new URL(`${id}.json`, dir), JSON.stringify(data));
console.log(`Wrote ${Object.keys(animations).length} animations`);
