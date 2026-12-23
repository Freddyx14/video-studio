import {C, F, stage, text, span, clamp, ease, POP, MAIN, RISE} from '../../kit.js';
import {pathD, draw, lerp, rr, sparkD, ring, burst, TAU} from './_dense.js';

// TRACK WORLD (editorial, hyper v4): ONE closed production track (a rounded loop of belt) drawn as a pure function of the absolute story time T = props.base + t, so every
// shot of the video mounts the same world with a different offset and cuts are invisible. The script's ideas sit at stations on the loop, in the order they are spoken, and the camera
// rides the track: a whip pan to each station, a punch-in on the stressed word, a roll through a corner, a pull-back. The story is the track: five tasks dumped on it at once come out
// five identical average answers; ONE task rides to a check gantry; ONE wrong line is fixed; the next task slides in; small steps (a snail on stairs); a crossed-out pile of redone work;
// the finish; and the last pull-back shows that the whole thing is a loop: task, check, repeat. Layers move at different rates (hairline grid 0.35, the track 1, crop marks 1.35),
// the whip blurs along its direction, nothing fades or swaps: every object pops in on its spoken word and stays.
// props: base (story seconds at shot open), wt (46 absolute word start times, in script order)
export const meta = {duration: 14, live: true};
export const defaults = {base: 0, wt: [0, .277, .462, .739, 1, 1.2, 1.338, 1.715, 1.976, 2.115, 2.222, 2.53, 2.868, 3.291, 3.398, 3.522, 3.86, 4.345, 4.56, 4.714, 5.075, 5.352, 5.644, 6.005, 6.174, 6.405, 6.497, 6.589, 6.728, 7.166, 7.212, 7.443, 7.674, 8.32, 8.505, 8.643, 8.858, 9.166, 9.581, 9.843, 9.95, 10.28, 10.357, 10.795, 10.933, 11.294]};

const CREAM = C.surface, W_ = 2100, H_ = 2300, R_ = 330, A_ = W_ - 2 * R_, B_ = H_ - 2 * R_, Q_ = Math.PI * R_ / 2, P_ = 2 * A_ + 2 * B_ + 4 * Q_;
const LOOP_D = `M${R_} 0H${W_ - R_}A${R_} ${R_} 0 0 1 ${W_} ${R_}V${H_ - R_}A${R_} ${R_} 0 0 1 ${W_ - R_} ${H_}H${R_}A${R_} ${R_} 0 0 1 0 ${H_ - R_}V${R_}A${R_} ${R_} 0 0 1 ${R_} 0Z`;
function loopPt(s) {
  s = ((s % P_) + P_) % P_;
  if (s < A_) return {x: R_ + s, y: 0};
  s -= A_; if (s < Q_) { const t = s / R_; return {x: W_ - R_ + Math.sin(t) * R_, y: R_ - Math.cos(t) * R_}; }
  s -= Q_; if (s < B_) return {x: W_, y: R_ + s};
  s -= B_; if (s < Q_) { const t = s / R_; return {x: W_ - R_ + Math.cos(t) * R_, y: H_ - R_ + Math.sin(t) * R_}; }
  s -= Q_; if (s < A_) return {x: W_ - R_ - s, y: H_};
  s -= A_; if (s < Q_) { const t = s / R_; return {x: R_ - Math.sin(t) * R_, y: H_ - R_ + Math.cos(t) * R_}; }
  s -= Q_; if (s < B_) return {x: 0, y: H_ - R_ - s};
  s -= B_; const t = s / R_; return {x: R_ - Math.cos(t) * R_, y: R_ - Math.sin(t) * R_};
}
const sOnBottom = x => A_ + Q_ + B_ + Q_ + (W_ - R_ - x);

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), toHex = a => '#' + a.map(v => Math.round(clamp(v / 255) * 255).toString(16).padStart(2, '0')).join('');
const hexLerp = (a, b, q) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * clamp(q))); };
const whipE = q => { q = clamp(q); return q < .5 ? 16 * q ** 5 : 1 - Math.pow(-2 * q + 2, 5) / 2; };
const softE = q => .5 - .5 * Math.cos(Math.PI * clamp(q));
const EASE = {out: RISE, main: MAIN, whip: whipE, soft: softE, lin: clamp};

// camera waypoints: [t, x, y, zoom, roll deg, ease of the move that ENDS here, roll bump mid-move, zoom dip mid-move]
const CAM = [
  [0, 450, -330, .92, -2.5],
  [.62, 450, -360, 1.1, 1, 'out'],
  [1.2, 450, -250, 1.0, -1.5, 'main'],
  [1.62, 450, -190, 1.16, 0, 'soft'],
  [1.98, 1380, -60, .96, 0, 'whip', -6, .08],
  [2.5, 1380, -50, 1.0, 1.2, 'soft'],
  [2.64, 1380, -20, 1.12, -1, 'out'],
  [3.12, 1380, -30, 1.08, -2, 'soft'],
  [3.5, 2100, 640, 1.0, 0, 'whip', 5, .08],
  [3.86, 2100, 700, 1.12, 0, 'out'],
  [4.16, 2100, 720, 1.22, 2, 'out'],
  [4.5, 2100, 1330, 1.1, 0, 'whip', -6, .1],
  [4.8, 2110, 1400, 1.6, -1.5, 'out'],
  [4.98, 2110, 1405, 1.55, 0, 'soft'],
  [5.28, 2100, 1880, 1.05, 0, 'whip', 6, .1],
  [5.7, 2150, 1900, 1.3, -1.5, 'out'],
  [5.95, 2180, 1880, 1.55, 0, 'out'],
  [6.38, 1250, 2300, 1.0, 3, 'whip', -5, .1],
  [6.8, 1230, 2290, 1.12, 0, 'out'],
  [7.1, 1000, 2290, 1.0, 1.5, 'soft'],
  [7.5, 460, 1950, .95, 0, 'whip', 8, .08],
  [8.2, 470, 1960, 1.2, -1, 'soft'],
  [8.6, 450, 1260, 1.0, 0, 'whip', -8, .08],
  [8.86, 450, 1270, 1.12, 0, 'out'],
  [9.45, 450, 1250, .95, -2, 'main'],
  [9.85, 200, 1000, 1.1, 0, 'whip', 6, .08],
  [10.12, 150, 1000, 1.45, 0, 'out'],
  [10.85, 900, 1000, .55, -5, 'main'],
  [12.8, 1050, 817, .36, 0, 'soft'],
];
function camAt(T) {
  let i = 1; while (i < CAM.length - 1 && T > CAM[i][0]) i++;
  const a = CAM[i - 1], b = CAM[i], q = clamp((T - a[0]) / (b[0] - a[0])), e = (EASE[b[5]] ?? softE)(q), bump = Math.sin(Math.PI * q);
  const sway = T < 10.1 ? 1 : .3;
  return {x: lerp(a[1], b[1], e) + 9 * Math.sin(T * 1.7) * sway, y: lerp(a[2], b[2], e) + 7 * Math.cos(T * 1.3) * sway,
    z: a[3] * Math.pow(b[3] / a[3], e) * (1 - (b[7] ?? 0) * bump), r: lerp(a[4], b[4], e) + (b[6] ?? 0) * bump + .5 * Math.sin(T * .9) * sway};
}

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, wt = p.wt, id = st.uid('tw'), ups = [], UP = f => ups.push(f);
  const w = i => wt[i];
  const S = {ask: 0, ai: 1, for: 2, five: 3, things: 4, at: 5, once: 6, and: 7, you: 8, get: 9, five2: 10, avg: 11, ans: 12, give: 13, it: 14, one: 15, task: 16, check: 17, the: 18, answer: 19, fix: 20, one2: 21, thing: 22,
    then: 23, give2: 24, it2: 25, the2: 26, next: 27, task2: 28, small: 29, steps: 30, feel: 31, slower: 32, but: 33, you2: 34, stop: 35, redoing: 36, every: 37, at2: 38, the3: 39, end: 40, one3: 41, task3: 42, one4: 43, check2: 44, rep: 45};
  const t_ = k => w(S[k]);

  // ------------------------------------------------------------------ layers: screen ground, parallax grid, the world, crop marks
  const screen = st.root.append('g');
  const grad = st.defs.append('linearGradient').attr('id', `${id}-bg`).attr('gradientUnits', 'userSpaceOnUse').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1920);
  [[0, C.deep], [.5, C.wine], [.82, C.ink], [1, C.deep]].forEach(([o, c]) => grad.append('stop').attr('offset', o).attr('stop-color', c));
  const pool = (n, color, op) => { const r = st.defs.append('radialGradient').attr('id', `${id}-${n}`); r.append('stop').attr('offset', 0).attr('stop-color', color).attr('stop-opacity', op); r.append('stop').attr('offset', 1).attr('stop-color', color).attr('stop-opacity', 0); };
  pool('p1', C.umber, .75); pool('p2', C.rose, .22); pool('spot', CREAM, .3);
  screen.append('rect').attr('width', 1080).attr('height', 1920).attr('fill', `url(#${id}-bg)`);
  const blobs = [['p1', 900], ['p2', 640]].map(([n, r]) => screen.append('circle').attr('r', r).attr('fill', `url(#${id}-${n})`));
  const layer = k => ({g: screen.append('g'), k});
  const gridL = layer(.35), world0 = screen.append('g'), cropL = layer(1.35);
  let gd = ''; for (let i = -30; i <= 30; i++) gd += `M${i * 90} -2700V2700M-2700 ${i * 90}H2700`;
  pathD(gridL.g, gd, {stroke: CREAM, sw: 1.4, op: .07});
  // crop marks (plus signs), hashed, in the near parallax layer
  const hs = n => { const x = Math.sin(n * 127.1 + 74.7) * 43758.5453; return x - Math.floor(x); };
  let cd = ''; for (let i = 0; i < 70; i++) { const x = -900 + hs(i) * 4400, y = -1300 + hs(i + 99) * 4800; cd += `M${x.toFixed(0)} ${y - 16}V${y + 16}M${x - 16} ${y.toFixed(0)}H${x + 16}`; }
  pathD(cropL.g, cd, {stroke: C.rose, sw: 4, op: .3});
  const blurF = st.defs.append('filter').attr('id', `${id}-mb`).attr('filterUnits', 'userSpaceOnUse').attr('x', 0).attr('y', 0).attr('width', 1080).attr('height', 1920);
  const blurN = blurF.append('feGaussianBlur').attr('stdDeviation', '0 0');
  const worldS = world0.append('g'), world = worldS.append('g');
  const place = (L, c, kx) => L.g.attr('transform', `translate(540 845) rotate(${c.r.toFixed(2)}) scale(${(1 + (c.z - 1) * L.k).toFixed(4)}) translate(${(-c.x * L.k).toFixed(1)} ${(-c.y * L.k).toFixed(1)})`);

  // ------------------------------------------------------------------ primitives
  const node = (parent, fn) => { const n = parent.append('g').style('display', 'none'); UP(T => { const o = fn(T); if (!o || o.o <= 0) { n.style('display', 'none'); return; }
    n.style('display', null).attr('opacity', o.o === 1 ? null : o.o.toFixed(3)).attr('transform', `translate(${o.x.toFixed(1)} ${o.y.toFixed(1)}) rotate(${(o.rot ?? 0).toFixed(2)}) scale(${Math.max(o.s ?? 1, .001).toFixed(4)})`); }); return n; };
  const POPF = (parent, {x = 0, y = 0, s = 1, rot = 0, at, d = .3, ov = 1.8, from = [0, 0]}) => node(parent, T => { const k = span(T, at, d); if (k <= 0) return null; const a = POP(k, ov), e = ease(k);
    return {x: x + from[0] * (1 - e), y: y + from[1] * (1 - e), s: s * a, rot, o: clamp(k * 5)}; });
  const SH = (parent, x, y, wd, h, r) => rr(parent, x + 5, y + 11, wd, h, r, C.deep, {op: .5});
  const BOX = (parent, x, y, wd, h, r, fill = CREAM, o = {}) => { SH(parent, x, y, wd, h, r); return rr(parent, x, y, wd, h, r, fill, {stroke: o.stroke ?? C.ink, sw: o.sw ?? 4}); };
  const MONO = (parent, x, y, str, o = {}) => text(parent, x, y, str, {font: F.mono, size: 36, weight: 500, track: .06, ...o});
  const NUM = (parent, x, y, str, size, color = C.ink) => text(parent, x, y + size * .35, str, {font: F.grot, size, weight: 900, anchor: 'middle', color});
  const tickD = (x, y, s = 1) => `M${x - 11 * s} ${y} l${9 * s} ${10 * s} l${17 * s} ${-20 * s}`;
  const STROKE = (parent, d, {at, dur = .3, col = C.rose, sw = 9, op = 1} = {}) => { const n = pathD(parent, d, {stroke: col, sw, op}).style('display', 'none'); let L = 600; try { L = n.node().getTotalLength() || 600; } catch (e) { /* hidden */ }
    UP(T => { const k = span(T, at, dur); if (k <= 0) { n.style('display', 'none'); return; } n.style('display', null); draw(n, ease(k), L); }); return n; };
  const FX = (x, y, at, {col = C.accent, n = 10, R = 120, ringR = 150} = {}) => { const b = burst(world, n, col, 6), r = ring(world, C.glow, 6); UP(T => { b.set(span(T, at, .5), x, y, R * .3, R); r.set(span(T, at, .55), x, y, 20, ringR); }); };
  const arrowTo = (parent, d, head, o) => { STROKE(parent, d, o); STROKE(parent, head, {...o, at: o.at + o.dur * .85, dur: .12}); };
  const aiSpark = (parent, x, y, s = 1, col = C.rose) => parent.append('path').attr('d', sparkD(26)).attr('fill', col).attr('transform', `translate(${x} ${y}) scale(${s})`);

  // ------------------------------------------------------------------ the track
  const tr = world.append('g');
  pathD(tr, LOOP_D, {stroke: C.deep, sw: 262, op: .55}).attr('transform', 'translate(0 18)');
  pathD(tr, LOOP_D, {stroke: C.rose, sw: 254, op: .6});
  pathD(tr, LOOP_D, {stroke: C.ink, sw: 242});
  pathD(tr, LOOP_D, {stroke: C.deep, sw: 190, op: .55});
  pathD(tr, LOOP_D, {stroke: C.rose, sw: 8, op: .28}).attr('stroke-dasharray', '34 78').attr('stroke-linecap', 'butt');

  const mark = () => world.node().children.length;
  const wrap = (i0, tq, floor = .26, len = .5) => { const kids = Array.from(world.node().children).slice(i0), g = world.append('g'); kids.forEach(k => g.node().appendChild(k)); UP(T => g.attr('opacity', (1 - (1 - floor) * ease(span(T, tq, len))).toFixed(3))); return g; };
  const i0 = mark();
  // ------------------------------------------------------------------ 1. ASK: a prompt window over the track, five task chips, a chute (T 0 - 1.7)
  const WX = 140, WY = -730, WW = 620, WH = 520;
  const win = POPF(world, {x: 0, y: 0, at: -.5, d: .01});
  BOX(win, WX, WY, WW, WH, 44);
  rr(win, WX + 20, WY + 16, WW - 40, 52, 26, C.stone);
  [0, 1, 2].forEach(i => win.append('circle').attr('cx', WX + 52 + i * 30).attr('cy', WY + 42).attr('r', 9).attr('fill', C.rose));
  for (let i = 0; i < 5; i++) rr(win, WX + 50, -625 + i * 76 - 26, WW - 100, 52, 26, C.stone, {op: .55});
  const caret = rr(win, WX + 70, -651, 7, 44, 3, C.ink); UP(T => caret.attr('opacity', T < .7 ? (Math.sin(T * 22) > 0 ? 1 : .15) : 0));
  const aib = POPF(world, {x: WX + WW - 40, y: WY - 10, at: -.3, d: .01, rot: 6});
  BOX(aib, -62, -62, 124, 124, 36, C.ink, {stroke: CREAM, sw: 4}); text(aib, 0, 24, 'IA', {font: F.grot, size: 66, weight: 900, anchor: 'middle', color: CREAM}); aiSpark(aib, 58, -58, 1.1, C.rose);
  UP(T => aib.attr('transform', `translate(${WX + WW - 40} ${WY - 10}) rotate(${(6 + 4 * Math.sin(T * 5)).toFixed(1)}) scale(${(T < t_('ai') + .25 ? 1 + .25 * Math.sin(Math.PI * span(T, t_('ai') - .02, .25)) : 1).toFixed(3)})`));
  const x5 = POPF(world, {x: 250, y: WY - 20, at: t_('five'), d: .34, ov: 2.2, rot: -5}); BOX(x5, -90, -46, 180, 92, 46, C.accent, {stroke: C.ink, sw: 5}); text(x5, 0, 20, '×5', {font: F.grot, size: 66, weight: 900, anchor: 'middle', color: C.ink});
  FX(250, WY - 20, t_('five') + .02, {n: 12, R: 140, ringR: 170});
  const chute = POPF(world, {x: 450, y: -165, at: t_('things') - .05, d: .3, from: [0, -30]});
  chute.append('path').attr('d', 'M-150 -45 H150 L96 45 H-96 Z').attr('fill', C.deep).attr('opacity', .5).attr('transform', 'translate(5 11)');
  chute.append('path').attr('d', 'M-150 -45 H150 L96 45 H-96 Z').attr('fill', C.stone).attr('stroke', C.ink).attr('stroke-width', 4).attr('stroke-linejoin', 'round');
  rr(chute, -92, -30, 184, 40, 20, C.deep, {op: .75});
  // the five items: a chip in the window -> dropped on the belt in one jam -> spread into five answer cards -> all the same height of bar
  const BARS = [[30, 70, 48], [64, 36, 72], [44, 74, 30], [70, 50, 38], [34, 60, 66]];
  for (let i = 0; i < 5; i++) {
    const slotY = -625 + i * 76, atWin = .70 + i * .1, tDrop = t_('once') + i * .012, jamX = 450 + (i - 2) * 36, jamY = -4 - (i % 2) * 12, xF = 1020 + i * 180;
    const n = world.append('g').style('display', 'none'), sh = rr(n, 0, 0, 10, 10, 10, C.deep, {op: .5}), body = rr(n, 0, 0, 10, 10, 10, C.stone, {stroke: C.ink, sw: 4});
    const chipBar = rr(n, 0, 0, 10, 10, 8, C.fog), badge = rr(n, 0, 0, 44, 44, 14, C.ink), num = text(n, 0, 0, String(i + 1), {font: F.grot, size: 30, weight: 900, anchor: 'middle', color: CREAM});
    const bars = BARS[i].map(() => rr(n, 0, 0, 28, 10, 8, C.muted));
    UP(T => {
      const k = span(T, atWin, .26); if (k <= 0) { n.style('display', 'none'); return; }
      const m = MAIN(span(T, tDrop, .26)), fall = Math.pow(span(T, tDrop, .28), 2.2), q2 = MAIN(span(T, 1.64 + i * .045, .5)), gray = ease(span(T, t_('avg') + i * .035, .2)), eq = MAIN(span(T, t_('avg') + .05 + i * .035, .28));
      const x = lerp(lerp(450, jamX, fall), xF, q2), y = lerp(slotY, jamY, fall), wd = lerp(520, 150, m), h = lerp(58, 190, m), r = lerp(29, 30, m);
      const fill = hexLerp(hexLerp(C.stone, CREAM, m), C.fog, gray), sc = POP(k, 1.8) * (1 + .08 * Math.sin(Math.PI * span(T, t_('five2') + i * .02, .22)));
      n.style('display', null).attr('opacity', clamp(k * 5).toFixed(3)).attr('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${Math.max(sc, .001).toFixed(3)})`);
      sh.attr('x', -wd / 2 + 5).attr('y', -h / 2 + 11).attr('width', wd).attr('height', h).attr('rx', r); body.attr('x', -wd / 2).attr('y', -h / 2).attr('width', wd).attr('height', h).attr('rx', r).attr('fill', fill);
      chipBar.attr('x', -wd / 2 + 86).attr('y', -9).attr('width', Math.max(0, wd - 120)).attr('height', 18).attr('opacity', 1 - m);
      const bx = -wd / 2 + 36 + lerp(0, 10, m), by = lerp(0, -h / 2 + 38, m); badge.attr('x', bx - 22).attr('y', by - 22); num.attr('x', bx).attr('y', by + 11);
      bars.forEach((b, j) => { const hh = lerp(BARS[i][j], 46, eq); b.attr('x', -44 + j * 32).attr('y', 74 - hh).attr('height', hh).attr('width', 26).attr('opacity', m).attr('fill', hexLerp(C.muted, C.line, eq)); });
    });
  }
  FX(450, -40, t_('once') + .02, {n: 14, R: 190, ringR: 230, col: CREAM});

  // ------------------------------------------------------------------ 2. AVG: the same bar on every card, an average line across, a bracket "5" (T 1.7 - 3.2)
  const avgLine = pathD(world, 'M935 22H1825', {stroke: C.accent, sw: 8}).attr('stroke-dasharray', '26 18').style('display', 'none');
  UP(T => { const k = span(T, t_('avg') + .1, .28); if (k <= 0) { avgLine.style('display', 'none'); return; } avgLine.style('display', null).attr('stroke-dasharray', `${(26)} ${18}`).attr('opacity', clamp(k * 3)).attr('transform', `translate(${(1 - ease(k)) * -140} 0)`); });
  const avgLab = POPF(world, {x: 1380, y: -205, at: t_('avg') + .12, d: .3, from: [0, -20]}); BOX(avgLab, -170, -40, 340, 80, 40, C.ink, {stroke: C.accent, sw: 4}); MONO(avgLab, 0, 12, 'NORMAL', {anchor: 'middle', color: C.accent, size: 38});
  STROKE(world, 'M935 135Q935 162 962 162H1798Q1825 162 1825 135M1380 162V190', {at: t_('five2'), dur: .32, col: C.rose, sw: 9});
  const five5 = POPF(world, {x: 1380, y: 275, at: t_('five2') + .12, d: .3, ov: 2.2}); NUM(five5, 0, 0, '5', 100, CREAM);
  FX(1380, 275, t_('ans'), {n: 10, R: 120, ringR: 160, col: CREAM});

  // ------------------------------------------------------------------ 3. ONE TASK: a prompt bubble, ONE gold-edged box under a spotlight (T 3.3 - 4.3), the box then morphs into the answer card
  const TX = 2100, TY = 700;
  const spot = POPF(world, {x: TX, y: TY, at: t_('one'), d: .4, ov: 1}); spot.append('circle').attr('r', 250).attr('fill', `url(#${id}-spot)`);
  const bub = POPF(world, {x: 1840, y: 560, at: t_('give'), d: .32, from: [-60, 0]}); BOX(bub, -165, -78, 330, 156, 50); aiSpark(bub, -112, 0, 1.1, C.wine); rr(bub, -68, -22, 205, 22, 11, C.ink); rr(bub, -68, 18, 130, 18, 9, C.fog);
  arrowTo(world, 'M2010 560Q2096 540 2098 574', 'M2072 556L2098 584L2124 556', {at: t_('it'), dur: .22, col: C.rose, sw: 10});
  const taskChip = POPF(world, {x: TX, y: 498, at: t_('task'), d: .3, ov: 2.1, from: [0, -30]}); BOX(taskChip, -125, -38, 250, 76, 38, C.accent, {stroke: C.ink, sw: 4}); MONO(taskChip, 0, 12, 'TAREA', {anchor: 'middle', color: C.ink, size: 40});
  FX(TX, 560, t_('task') + .02, {n: 12, R: 190, ringR: 250});

  // ------------------------------------------------------------------ the hero card (task box -> answer card -> fixed card), riding the track
  const HK = [[3.2, 2328], [4.1, 2395], [4.62, 2978], [4.9, 3000], [5.3, 3528], [5.95, 3560], [6.45, sOnBottom(980)], [7.1, sOnBottom(760)], [7.45, 6075 + 70], [8.5, 6075 + 70], [9.3, 6075 + 790], [12.9, 6075 + 790]];
  const heroS = T => { let i = 1; while (i < HK.length - 1 && T > HK[i][0]) i++; const a = HK[i - 1], b = HK[i]; return lerp(a[1], b[1], MAIN(span(T, a[0], b[0] - a[0]))); };
  const hero = world.append('g').style('display', 'none');
  const hSh = rr(hero, 0, 0, 10, 10, 10, C.deep, {op: .5}), hBody = rr(hero, 0, 0, 10, 10, 10, CREAM, {stroke: C.ink, sw: 4}), hGold = rr(hero, 0, 0, 10, 10, 10, 'none', {stroke: C.accent, sw: 12});
  const hNum = NUM(hero, 0, 0, '1', 150, C.ink), hLine = rr(hero, -70, 82, 140, 16, 8, C.fog);
  const hCard = hero.append('g'); rr(hCard, -98, -158, 120, 24, 12, C.ink, {op: .85});
  const ROWY = [-80, -10, 60, 130], ROWW = [150, 120, 140, 100], rowG = ROWY.map(() => hCard.append('g')), rowBar = [], rowBox = [];
  ROWY.forEach((y, i) => { rowBox.push(rr(rowG[i], -118, y - 19, 38, 38, 12, 'none', {stroke: C.ink, sw: 4})); rowBar.push(rr(rowG[i], -64, y - 11, ROWW[i], 22, 11, C.fog)); });
  const tickPaths = [0, 1, 3].map(i => STROKE(rowG[i], tickD(-99, ROWY[i], 1), {at: [4.58, 4.64, 4.7][[0, 1, 3].indexOf(i)], dur: .14, col: C.wine, sw: 7}));
  const bad = node(hCard, T => { const k = span(T, 4.8, .26); return k <= 0 || T > t_('thing') + .02 ? null : {x: 118, y: ROWY[2], s: POP(k, 2.4), o: 1}; }); rr(bad, -22, -22, 44, 44, 15, C.alert, {stroke: C.ink, sw: 3}); text(bad, 0, 12, '!', {font: F.grot, size: 36, weight: 900, anchor: 'middle', color: CREAM});
  const fixTick = STROKE(rowG[2], tickD(-99, ROWY[2], 1), {at: t_('thing') + .03, dur: .16, col: C.ink, sw: 8});
  const hl = rr(hCard, -126, ROWY[2] - 34, 252, 68, 22, 'none', {stroke: C.accent, sw: 7}).style('display', 'none');
  const scan = rr(hCard, -135, 0, 270, 9, 4, C.rose);
  const done = POPF(hero, {x: 112, y: -150, at: t_('then'), d: .3, ov: 2.3, rot: 8}); rr(done, -34, -34, 68, 68, 22, C.accent, {stroke: C.ink, sw: 4}); done.append('path').attr('d', tickD(0, 2, 1.4)).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 9).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  UP(T => {
    const k = span(T, 3.2, .34); if (k <= 0) { hero.style('display', 'none'); return; }
    const pt = loopPt(heroS(T)), q1 = MAIN(span(T, 4.12, .36)), wd = lerp(230, 270, q1), h = lerp(230, 350, q1), r = lerp(46, 38, q1);
    const drop = T < 3.6 ? (1 - RISE(span(T, 3.2, .34))) * -170 : 0, sc = POP(k, 1.9);
    hero.style('display', null).attr('opacity', clamp(k * 5).toFixed(3)).attr('transform', `translate(${pt.x.toFixed(1)} ${(pt.y + drop).toFixed(1)}) scale(${Math.max(sc * lerp(1, .62, MAIN(span(T, 8.8, .6))), .001).toFixed(3)})`);
    hSh.attr('x', -wd / 2 + 5).attr('y', -h / 2 + 11).attr('width', wd).attr('height', h).attr('rx', r); hBody.attr('x', -wd / 2).attr('y', -h / 2).attr('width', wd).attr('height', h).attr('rx', r);
    hGold.attr('x', -wd / 2).attr('y', -h / 2).attr('width', wd).attr('height', h).attr('rx', r).attr('opacity', 1 - q1);
    hNum.attr('opacity', clamp(1 - q1 * 2)).attr('y', -6 + 52); hLine.attr('opacity', clamp(1 - q1 * 2));
    hCard.attr('opacity', clamp((q1 - .35) * 2.6));
    const sk = span(T, 4.5, .2); scan.attr('opacity', sk > 0 && sk < 1 ? .85 : 0).attr('y', -170 + 340 * ease(sk));
    const alertQ = ease(span(T, 4.76, .12)), fq = ease(span(T, t_('thing'), .18)), dim = span(T, t_('one2'), .16) * (1 - span(T, 5.92, .16));
    const barFill = hexLerp(hexLerp(C.fog, C.alert, alertQ), C.accent, fq); rowBar[2].attr('fill', barFill);
    [0, 1, 3].forEach(i => rowG[i].attr('opacity', 1 - .55 * dim));
    hl.style('display', T > t_('one2') && T < 5.98 ? null : 'none').attr('opacity', ease(span(T, t_('one2'), .14)));
    rowBox[2].attr('stroke', fq > .1 ? C.accent : C.ink);
  });

  // ------------------------------------------------------------------ 4. CHECK: a gantry over the track, a scan line, ticks, a magnifier on the wrong line (T 4.3 - 5.0)
  const GX = 2100, GY = 1350, gan = POPF(world, {x: 0, y: 0, at: t_('check') - .22, d: .01});
  gan.append('path').attr('d', `M${GX - 90} ${GY - 255}L${GX + 90} ${GY - 255}L${GX + 150} ${GY + 190}L${GX - 150} ${GY + 190}Z`).attr('fill', C.rose).attr('opacity', .13);
  [GX - 200, GX + 152].forEach(x => { rr(gan, x + 5, GY - 262 + 11, 48, 440, 22, C.deep, {op: .5}); rr(gan, x, GY - 262, 48, 440, 22, C.stone, {stroke: C.ink, sw: 4}); });
  SH(gan, GX - 250, GY - 300, 500, 76, 36); rr(gan, GX - 250, GY - 300, 500, 76, 36, C.stone, {stroke: C.ink, sw: 4}); rr(gan, GX - 190, GY - 272, 380, 18, 9, C.rose);
  const mag = POPF(world, {x: GX + 70, y: GY + 78, at: t_('answer') + .0, d: .3, ov: 1.9, from: [90, 90]});
  rr(mag, 38, 48, 110, 32, 16, C.stone, {stroke: C.ink, sw: 4}).attr('transform', 'rotate(42 38 48)'); mag.append('circle').attr('r', 78).attr('fill', C.rose).attr('fill-opacity', .2).attr('stroke', CREAM).attr('stroke-width', 14);
  mag.append('circle').attr('r', 78).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 3).attr('transform', 'scale(1.1)');
  FX(GX + 70, GY + 78, t_('answer') + .04, {n: 10, R: 130, ringR: 170, col: C.alert});

  // ------------------------------------------------------------------ 5. FIX: a pencil, ONE row lit gold, the rest dimmed, the line turns gold (T 5.0 - 5.95)
  const pen = node(world, T => { const k = span(T, 5.12, .3); if (k <= 0) return null; const a = POP(k, 1.8), wr = span(T, t_('one2'), .3) * (1 - span(T, 5.9, .1)), jig = Math.sin(T * 38) * 6 * wr;
    const pt = loopPt(heroS(T)); return {x: pt.x + lerp(210, 78, MAIN(span(T, 5.12, .26))) + jig, y: pt.y + 60 + lerp(-120, 20, MAIN(span(T, 5.12, .26))), s: a, rot: -38, o: clamp(k * 5) * (1 - span(T, 6.0, .2))}; });
  rr(pen, 4, -14, 170, 56, 20, C.stone, {stroke: C.ink, sw: 4}); rr(pen, 4, -14, 36, 56, 18, C.rose, {stroke: C.ink, sw: 4}); pen.append('path').attr('d', 'M4 -14 L-60 14 L4 42Z').attr('fill', CREAM).attr('stroke', C.ink).attr('stroke-width', 4).attr('stroke-linejoin', 'round'); pen.append('path').attr('d', 'M-38 4 L-60 14 L-38 24Z').attr('fill', C.accent);
  const fixChip = node(world, T => { const k = span(T, t_('fix') + .05, .3); if (k <= 0) return null; const pt = loopPt(heroS(T)); return {x: pt.x - 20, y: pt.y - 250, s: POP(k, 2), o: clamp(k * 5) * (1 - span(T, 6.0, .2)), rot: -4}; });
  BOX(fixChip, -140, -42, 280, 84, 42, C.ink, {stroke: C.accent, sw: 5}); MONO(fixChip, 0, 14, 'AJUSTE ×1', {anchor: 'middle', color: C.accent, size: 42});
  UP(T => { /* gold burst on the fixed line */ });
  const fp = () => { const pt = loopPt(heroS(5.7)); return pt; };
  FX(2100 + 60, 1900 + 60, t_('thing') + .04, {n: 14, R: 200, ringR: 260});

  // ------------------------------------------------------------------ 6. NEXT: an arrow to the next task box, a queue of ghosts behind it (T 5.95 - 7.1)
  arrowTo(world, 'M1010 2095Q1120 1935 1230 2140', 'M1204 2132L1233 2146L1238 2114', {at: t_('give2'), dur: .3, col: C.rose, sw: 11});
  const nbox = node(world, T => { const k = span(T, t_('the2'), .3); if (k <= 0) return null; const slide = MAIN(span(T, t_('the2'), .32)); return {x: lerp(1800, 1250, slide), y: 2300, s: POP(span(T, t_('task2') - .02, .3), 2.4) * .08 + .92 + (span(T, t_('the2'), .3) >= 1 ? .0 : 0), o: clamp(k * 5)}; });
  BOX(nbox, -115, -115, 230, 230, 46, CREAM, {stroke: C.ink, sw: 4}); const nGold = rr(nbox, -115, -115, 230, 230, 46, 'none', {stroke: C.accent, sw: 12}); UP(T => nGold.attr('opacity', ease(span(T, t_('task2'), .14)))); NUM(nbox, 0, -6, '2', 150, C.ink);
  [[1470, 2300, '3', 0], [1620, 2300, '4', .07]].forEach(([x, y, s, d]) => { const g = POPF(world, {x, y, at: t_('next') + d, d: .3, ov: 2, from: [60, 0], s: .85}); rr(g, -85, -85, 170, 170, 36, CREAM, {op: .14, stroke: CREAM, sw: 3, so: .5}); NUM(g, 0, -2, s, 100, CREAM).attr('opacity', .4); });
  FX(1250, 2300, t_('task2') + .02, {n: 12, R: 190, ringR: 250});

  wrap(i0, 10.15); let i1 = mark();
  // ------------------------------------------------------------------ 7. SMALL STEPS: four small stairs, a snail climbing them slowly, a slime trail (T 7.1 - 8.3)
  const STX = 240, STB = 2130, stepTop = x => STB - 64 * (1 + [1, 2, 3].reduce((a, i) => a + ease(span(x, STX + 150 * i - 34, 68)), 0));
  for (let i = 0; i < 4; i++) { const g = POPF(world, {x: STX + 75 + i * 150, y: STB, at: t_('small') + i * .075, d: .28, ov: 1.6, from: [0, 50]}), hh = 64 * (i + 1);
    SH(g, -75, -hh, 150, hh, 20); rr(g, -75, -hh, 150, hh, 20, C.stone, {stroke: C.ink, sw: 4}); rr(g, -57, -hh + 14, 114, 14, 7, CREAM); }
  const snX = T => lerp(330, 790, clamp((T - t_('feel')) / .95));
  for (let i = 0; i < 6; i++) { const dx = 330 + i * 80, g = node(world, T => snX(T) > dx + 40 ? {x: dx, y: stepTop(dx) + 2, s: 1, o: clamp((snX(T) - dx - 40) / 20) * .7} : null); rr(g, -22, -6, 44, 12, 6, C.rose); }
  const snail = node(world, T => { const k = span(T, t_('feel'), .3); if (k <= 0) return null; const x = snX(T); return {x, y: stepTop(x) - 4 + 3 * Math.sin(T * 7), s: POP(k, 2) * 1.0, o: clamp(k * 5)}; });
  rr(snail, -70, -30, 140, 44, 22, C.clay, {stroke: C.ink, sw: 4}); rr(snail, 40, -62, 34, 52, 17, C.clay, {stroke: C.ink, sw: 4});
  [[50, -90, 14], [72, -86, -10]].forEach(([x, y]) => { snail.append('line').attr('x1', x - 6).attr('y1', -58).attr('x2', x + 10).attr('y2', y).attr('stroke', C.ink).attr('stroke-width', 4).attr('stroke-linecap', 'round'); snail.append('circle').attr('cx', x + 10).attr('cy', y).attr('r', 7).attr('fill', CREAM).attr('stroke', C.ink).attr('stroke-width', 3); });
  snail.append('circle').attr('cx', -14).attr('cy', -50).attr('r', 52).attr('fill', CREAM).attr('stroke', C.ink).attr('stroke-width', 4);
  snail.append('path').attr('d', 'M-14 -50m0 0a8 8 0 0 1 16 0a20 20 0 0 1-30 12a32 32 0 0 1 8-54a44 44 0 0 1 56 40').attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 8).attr('stroke-linecap', 'round');
  FX(560, 1900, t_('slower') + .02, {n: 10, R: 150, ringR: 190, col: CREAM});

  wrap(i1, 8.25, .2); i1 = mark();
  // ------------------------------------------------------------------ 8. REDO: a pile of redone work with a turning arrow, crossed out with a big "no" (T 8.2 - 9.5)
  const RX = 450, RY = 1450, PS = 1.25, pile = [[-20, -30, -22, t_('redoing')], [10, 0, 2, t_('redoing') + .09], [40, -20, 20, t_('redoing') + .18], [-60, 30, -38, t_('every') - .02], [64, 34, 32, t_('every') + .07], [0, 54, -6, t_('every') + .16]];
  pile.forEach(([dx, dy, rot, at]) => { const g = POPF(world, {x: RX + dx * PS, y: RY + dy * PS, s: PS, rot, at, d: .28, ov: 2, from: [0, -40]}); BOX(g, -75, -100, 150, 200, 26, CREAM); rr(g, -48, -64, 96, 14, 7, C.fog); rr(g, -48, -36, 70, 14, 7, C.fog); rr(g, -48, -8, 86, 14, 7, C.fog); });
  const redoArr = node(world, T => { const k = span(T, t_('redoing'), .3); if (k <= 0) return null; return {x: RX, y: RY, s: 1.15 * POP(k, 1.8) * (1 + .12 * ease(span(T, t_('every'), .3))), rot: T * 140, o: clamp(k * 5)}; });
  pathD(redoArr, 'M0 -150A150 150 0 1 1 -150 0', {stroke: C.rose, sw: 22}); redoArr.append('path').attr('d', 'M-190 -34L-150 22L-104 -28Z').attr('fill', C.rose).attr('stroke', C.rose).attr('stroke-width', 8).attr('stroke-linejoin', 'round');
  const nope = POPF(world, {x: RX, y: RY, at: t_('stop'), d: .3, ov: 2.1}); nope.append('circle').attr('r', 215).attr('fill', 'none').attr('stroke', C.alert).attr('stroke-width', 30); pathD(nope, 'M-152 -152L152 152', {stroke: C.alert, sw: 30});
  FX(RX, RY, t_('every') + .04, {n: 14, R: 260, ringR: 300, col: C.alert});

  wrap(i1, 9.5, .2); i1 = mark();
  // ------------------------------------------------------------------ 9. THE END: a finish flag, three done cards ticked in a row (T 9.5 - 10.2)
  const flag = POPF(world, {x: 270, y: 780, at: t_('at2') + .1, d: .3, from: [0, 40]}); rr(flag, -6, -10, 14, 230, 7, CREAM, {stroke: C.ink, sw: 3});
  { const g = flag.append('g').attr('transform', 'translate(8 -2)'); SH(g, 0, 0, 180, 112, 18); rr(g, 0, 0, 180, 112, 18, CREAM, {stroke: C.ink, sw: 4}); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) if ((r + c) % 2 === 0) rr(g, 10 + c * 26, 10 + r * 23, 26, 23, 5, C.ink); }
  [[940, .1], [700, .2]].forEach(([y, d]) => { const g = POPF(world, {x: 0, y, s: .62, at: t_('end') - .22 + d, d: .3, ov: 2.1, from: [0, 80]}); BOX(g, -135, -175, 270, 350, 38); rr(g, -98, -158, 120, 24, 12, C.ink, {op: .85});
    ROWY.forEach((ry, i) => { rr(g, -118, ry - 19, 38, 38, 12, 'none', {stroke: C.ink, sw: 4}); rr(g, -64, ry - 11, ROWW[i], 22, 11, C.fog); pathD(g, tickD(-99, ry, 1), {stroke: C.wine, sw: 7}); });
    const dn = POPF(g, {x: 112, y: -150, at: t_('end') - .1 + d, d: .3, ov: 2.4, rot: 8}); rr(dn, -34, -34, 68, 68, 22, C.accent, {stroke: C.ink, sw: 4}); dn.append('path').attr('d', tickD(0, 2, 1.4)).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 9).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round'); });
  const endChip = POPF(world, {x: 150, y: 515, at: t_('end'), d: .3, ov: 2.2, from: [0, -30]}); BOX(endChip, -110, -38, 220, 76, 38, C.accent, {stroke: C.ink, sw: 4}); MONO(endChip, 0, 12, 'FIN', {anchor: 'middle', color: C.ink, size: 40});
  FX(0, 940, t_('end') + .02, {n: 14, R: 220, ringR: 280});

  wrap(i1, 10.15);
  // ------------------------------------------------------------------ 10. REPEAT: task, check, repeat inside the loop; three markers circulate the track (T 10.2 - end)
  const LX = 930, WORDS = [['Una tarea.', 820, t_('one3'), 0], ['Una revisión.', 1210, t_('one4'), 0], ['Repite.', 1600, t_('rep'), 1]];
  WORDS.forEach(([str, y, at, gold]) => { const n = node(world, T => { const k = span(T, at, .34); if (k <= 0) return null; return {x: LX, y: y + (1 - RISE(k)) * 70, s: 1, o: clamp(k * 4)}; });
    text(n, 0, 0, str, {font: gold ? F.italic : F.head, size: gold ? 250 : 225, anchor: 'start', color: gold ? C.accent : CREAM}); });
  const ic = (y, at, draw_) => { const g = POPF(world, {x: 790, y: y - 70, at, d: .32, ov: 2.1}); draw_(g); return g; };
  ic(820, t_('one3'), g => { BOX(g, -80, -80, 160, 160, 40); NUM(g, 0, -2, '1', 110, C.ink); });
  ic(1210, t_('one4'), g => { BOX(g, -80, -80, 160, 160, 40); g.append('circle').attr('cx', -10).attr('cy', -10).attr('r', 36).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 10); pathD(g, 'M18 18L52 52', {stroke: C.ink, sw: 12}); pathD(g, tickD(-10, -8, 1.2), {stroke: C.accent, sw: 10}); });
  ic(1600, t_('rep'), g => { BOX(g, -80, -80, 160, 160, 40); pathD(g, 'M0 -44A44 44 0 1 1 -44 0', {stroke: C.accent, sw: 14}); g.append('path').attr('d', 'M-62 -14L-44 14L-22 -12Z').attr('fill', C.accent).attr('stroke', C.accent).attr('stroke-width', 5).attr('stroke-linejoin', 'round'); });
  arrowTo(world, 'M790 960V1050', 'M768 1030L790 1060L812 1030', {at: t_('one4') - .05, dur: .22, col: C.rose, sw: 11});
  arrowTo(world, 'M790 1350V1440', 'M768 1420L790 1450L812 1420', {at: t_('rep') - .05, dur: .22, col: C.rose, sw: 11});
  arrowTo(world, 'M1720 1500Q1850 1500 1850 1200V930Q1850 760 1720 760', 'M1750 734L1716 760L1750 786', {at: t_('rep') + .12, dur: .7, col: C.accent, sw: 14});
  const CIR = [[t_('task3'), 0, '1'], [t_('check2'), P_ / 3, '✓'], [t_('rep'), 2 * P_ / 3, '↻']];
  CIR.forEach(([at, off, glyph], i) => { const g = node(world, T => { const k = span(T, at, .3); if (k <= 0) return null; const pt = loopPt(7000 + off + 900 * Math.max(0, T - 10.3)); return {x: pt.x, y: pt.y, s: POP(k, 2) * 1.0, o: clamp(k * 5)}; });
    BOX(g, -75, -75, 150, 150, 38, CREAM, {stroke: i === 0 ? C.accent : C.ink, sw: i === 0 ? 10 : 4});
    if (glyph === '1') NUM(g, 0, -2, '1', 100, C.ink); else if (glyph === '✓') pathD(g, tickD(0, 2, 2.4), {stroke: C.ink, sw: 14}); else { pathD(g, 'M0 -40A40 40 0 1 1 -40 0', {stroke: C.ink, sw: 13}); g.append('path').attr('d', 'M-58 -12L-40 14L-20 -10Z').attr('fill', C.ink).attr('stroke', C.ink).attr('stroke-width', 5); } });

  // ------------------------------------------------------------------ the camera
  let lastT = null;
  return {seek(t) {
    const T = p.base + t, c = camAt(T), c0 = camAt(T - 1 / 45);
    ups.forEach(f => f(T));
    world.attr('transform', `translate(540 845) rotate(${c.r.toFixed(2)}) scale(${c.z.toFixed(4)}) translate(${(-c.x).toFixed(1)} ${(-c.y).toFixed(1)})`);
    const vx = Math.abs(c.x - c0.x) * c.z * 45, vy = Math.abs(c.y - c0.y) * c.z * 45, vz = Math.abs(Math.log(c.z / c0.z)) * 45 * 700;
    const bx = clamp(vx * .011 + vz * .0012, 0, 30), by = clamp(vy * .011 + vz * .0012, 0, 30);
    if (bx + by > .8) { blurN.attr('stdDeviation', `${bx.toFixed(1)} ${by.toFixed(1)}`); worldS.attr('filter', `url(#${id}-mb)`); } else worldS.attr('filter', null);
    place(gridL, c); place(cropL, c);
    blobs[0].attr('cx', 540 + Math.sin(T * .7) * 300).attr('cy', 520 + Math.cos(T * .5) * 260); blobs[1].attr('cx', 860 + Math.sin(T * .6 + 2) * 240).attr('cy', 1250 + Math.cos(T * .8) * 300);
  }};
}
