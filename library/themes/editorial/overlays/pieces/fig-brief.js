import {C, F, text, label, span, clamp, ease, POP, MAIN, FALL, RISE, measure} from '../../kit.js';
import {tool, rrD, circD, put, hatchD, REG, HAIR} from './_tool.js';
import {sp4} from './_obj.js';

// One printed illustration per phrase for a script about briefs vs wishes, in the editorial hand (cream outline drawn on stroke by stroke, flat fills offset
// against it, ONE gold spot on the focal part), shown over the shared ground (story-ground, props.figure.kit = 'brief'). props.beat picks the drawing,
// props.ev holds seconds into the shot at which the spoken words land, props.n is the figure number. Objects that carry across a cut (the wish star, the speech
// bubble, the brief sheet, the two AI chips) are drawn again fully settled at the start of the next shot (`settled`) and skip the fade in/out (`cin`/`cout`),
// so the eye never sees a re-entrance. Beats: wrong, wish, brief, says, post, who, do, good, three, reading, next, example, sameai, minute, diff, first.
// Pure in t: no timers, no randomness.
export const meta = {duration: 2, live: true};
export const defaults = {beat: 'wrong', ev: {}, n: 1, dur: 2, sc: 1.5};

const poly = pts => 'M' + pts.map(q => q[0] + ' ' + q[1]).join('L') + 'Z';
const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}Z`;
const spin = (n, px, py, a) => n.attr('transform', `translate(${px} ${py}) rotate(${a.toFixed(2)}) translate(${-px} ${-py})`);
const starD = (cx, cy, R, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * q).toFixed(1) + ' ' + (cy + Math.sin(a) * q).toFixed(1); } return d + 'Z'; };
const wave = (x0, x1, y, amp, seed = 0) => { let d = ''; const N = 28; for (let k = 0; k <= N; k++) { const x = x0 + (x1 - x0) * k / N; d += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + (y + Math.sin(k * 1.35 + seed * 2.1) * amp * (.6 + .4 * Math.sin(k * .5 + seed))).toFixed(1); } return d; };
const loopD = (rx, ry, seed = 0) => { let d = ''; const N = 60; for (let k = 0; k <= N; k++) { const a = -2.2 + k / N * 7.2, w = 1 + .05 * Math.sin(a * 2 + seed) + .03 * Math.sin(a * 5 + seed * 2), r = 1 + (k / N) * .06; d += (k ? 'L' : 'M') + (Math.cos(a) * rx * w * r).toFixed(1) + ' ' + (Math.sin(a) * ry * w * r).toFixed(1); } return d; };
const heartD = s => `M0 ${12 * s}C${-22 * s} ${-4 * s} ${-14 * s} ${-24 * s} 0 ${-10 * s}C${14 * s} ${-24 * s} ${22 * s} ${-4 * s} 0 ${12 * s}Z`;
const scallop = (R, n, bump) => { let d = ''; const N = n * 12; for (let k = 0; k <= N; k++) { const a = k / N * Math.PI * 2, r = R + bump * Math.cos(a * n); d += (k ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); } return d + 'Z'; };

/** shape / fade wrappers: when `settled` the part is simply there from the first frame (it carried over a cut) */
const mk = (T, settled) => ({
  sh: (p, d, o = {}) => T.shape(p, d, settled ? {...o, t0: 0, t1: .01, f0: 0, fd: .01} : o),
  fa: (n, t0, d) => T.fade(n, settled ? 0 : t0, settled ? .01 : d),
  settled,
});
const tag = (M, g, x, y, str, t0, o = {}) => { // a small mono tag chip, rounded, arrives at t0
  const w = o.w ?? (str.length * 13 + 30), n = g.append('g'); M.sh(n, rrD(x - w / 2, y - 20, w, 40, 14), {fill: o.fill ?? C.surface, reg: [3, 3], t0, t1: t0 + .2, f0: t0 + .1, stroke: o.stroke});
  M.fa(text(n, x, y + 7, str, {font: F.mono, size: 20, weight: 500, color: o.ink ?? C.ink, anchor: 'middle', opacity: 0}), t0 + .12, .15); return n; };

// ---- shared objects --------------------------------------------------------------------------------------------------------------------------------
/** the wish: a five-point star, gold, with a hairline trail behind it. centred at (cx, cy) */
function wishStar(M, g, cx, cy, k = 1, t = 0) {
  const n = g.append('g'), R = 78 * k, r = 36 * k;
  [[-.9, -.55, 1], [-1.15, -.2, .8], [-.85, .2, .6]].forEach(([dx, dy, q], i) => M.sh(n, `M${cx + dx * 60 * k} ${cy + dy * 60 * k}L${cx + dx * 300 * k} ${cy + dy * 300 * k - 70 * k}`, {stroke: C.surface, sw: HAIR + .5 * q, sop: .75 * q, t0: t + .05 + i * .07, t1: t + .4 + i * .07}));
  M.sh(n, starD(cx, cy, R, r), {fill: C.accent, reg: REG, t0: t + .02, t1: t + .4, f0: t + .25});
  M.sh(n, `M${cx - 38 * k} ${cy - 6 * k}L${cx - 10 * k} ${cy - 30 * k}`, {stroke: C.ink, sw: 2, sop: .6, t0: t + .3, t1: t + .45});
  return n;
}
/** the speech bubble of the wish (x -170..170, y -130..70) with its tail at bottom left */
function bubble(M, g, t = 0) {
  const n = g.append('g');
  M.sh(n, rrD(-175, -135, 350, 205, 34), {fill: C.surface, reg: REG, t0: t + .02, t1: t + .4, f0: t + .25});
  M.sh(n, 'M-110 70L-135 128L-62 70', {fill: C.surface, reg: REG, t0: t + .25, t1: t + .45, f0: t + .35});
  return n;
}
/** the brief sheet (x -125..125, y -165..165): rows y -75 / 5 / 85; a gold clip at the top. `rows` = how many ruled rows to show, each at its own time */
const ROWY = [-65, 15, 95];
function sheet(M, g, {t = 0, rows = [], icons = false} = {}) {
  const n = g.append('g');
  M.sh(n, rrD(-125, -165, 250, 330, 22), {fill: C.surface, reg: REG, t0: t + .02, t1: t + .42, f0: t + .25});
  M.sh(n, rrD(-46, -186, 92, 42, 16), {fill: C.accent, reg: REG, t0: t + .15, t1: t + .42, f0: t + .35});
  ROWY.forEach((y, i) => { const tr = rows[i] ?? 9;
    M.sh(n, `M-40 ${y}H92`, {stroke: C.ink, sw: 3.5, t0: tr, t1: tr + .22});
    M.sh(n, `M-40 ${y + 24}H44`, {stroke: C.ink, sw: 3, sop: .5, t0: tr + .08, t1: tr + .26});
    if (icons) miniIcon(M, n, i, -82, y + 8, tr + .05);
  });
  return n;
}
/** the three little marks of the brief: who (a head and shoulders in a ring), do (a target), good (a seal) */
function miniIcon(M, g, i, x, y, t) {
  const n = g.append('g'); n.attr('transform', `translate(${x} ${y})`);
  if (i === 0) { M.sh(n, circD(0, 0, 26), {fill: C.stone, stroke: C.ink, sw: 2.5, t0: t, t1: t + .2, f0: t + .1}); M.sh(n, circD(0, -7, 8), {fill: C.ink, stroke: null, t0: t + .1, f0: t + .12, fd: .1}); M.sh(n, 'M-14 17Q-14 5 0 5Q14 5 14 17Q0 24 -14 17Z', {fill: C.ink, stroke: null, t0: t + .1, f0: t + .14, fd: .1}); }
  if (i === 1) { M.sh(n, circD(0, 0, 26), {fill: C.stone, stroke: C.ink, sw: 2.5, t0: t, t1: t + .2, f0: t + .1}); M.sh(n, circD(0, 0, 15), {stroke: C.ink, sw: 2.5, t0: t + .08, t1: t + .24}); M.sh(n, circD(0, 0, 6), {fill: C.accent, stroke: null, t0: t + .15, f0: t + .17, fd: .1}); }
  if (i === 2) { M.sh(n, circD(0, 0, 26), {fill: C.stone, stroke: C.ink, sw: 2.5, t0: t, t1: t + .2, f0: t + .1}); M.sh(n, 'M-12 1L-3 11L13 -9', {stroke: C.ink, sw: 5, t0: t + .1, t1: t + .28}); }
  return n;
}

const BRACE = 'M150 -100Q176 -100 176 -70V-10Q176 15 196 15Q176 15 176 40V100Q176 130 150 130';
const MARK = rrD(-118, -92, 236, 62, 16);

/** the two identical AI chips: left = wish, right = brief; tags under them; "=" between (on `same`) */
function chips(M, g, ev) {
  [-105, 105].forEach((x, i) => {
    const t = i * .1, n = g.append('g');
    M.sh(n, rrD(x - 70, -190, 140, 140, 30), {fill: C.surface, reg: REG, t0: .05 + t, t1: .4 + t, f0: .25 + t});
    const sg = n.append('g').attr('transform', `translate(${x} -144)`); M.sh(sg, sp4(34), {fill: C.accent, stroke: null, t0: .3 + t, f0: .3 + t, fd: .2});
    M.fa(text(n, x, -80, 'IA', {font: F.grot, size: 34, weight: 900, color: C.ink, anchor: 'middle', opacity: 0}), .3 + t, .2);
    M.fa(label(g, x, -20, i ? 'BRIEF' : 'DESEO', {font: F.mono, size: 22, weight: 500, track: .2, anchor: 'middle', color: C.rose, opacity: 0}), .45 + t, .2);
  });
  M.sh(g, 'M-22 -126H22M-22 -108H22', {stroke: C.accent, sw: 7, t0: ev.same ?? .2, t1: (ev.same ?? .2) + .2});
}

const BEATS = {
  // "Your AI answers are bad,": an answer card, its lines a scribble, struck through on "bad"
  wrong(T, g, ev, M) {
    const card = g.append('g');
    M.sh(card, rrD(-125, -160, 250, 320, 22), {fill: C.surface, reg: REG, t0: .05, t1: .4, f0: .25});
    tag(M, card, -40, -118, 'RESPUESTA', .22, {w: 112, fill: C.stone, stroke: C.ink});
    for (let i = 0; i < 6; i++) M.sh(card, wave(-88, 88, -56 + i * 36, 5 + (i % 3) * 2.5, i), {stroke: C.ink, sw: 3, sop: .7, t0: .25 + i * .07, t1: .5 + i * .07});
    M.sh(card, 'M-92 -96L92 96M92 -96L-92 96', {stroke: C.alert, sw: 14, t0: ev.bad, t1: ev.bad + .24});
    return {sc: 1.5, anchor: [540, 800], tick: t => spin(card, 0, 0, -4 * MAIN(span(t, ev.bad, .35)))};
  },
  // "because your prompt is a wish,": a wishing star with its trail
  wish(T, g, ev, M) {
    const n = wishStar(M, g, 40, -30, 1.35, .05);
    return {sc: 1.5, anchor: [540 + 60, 880], cout: true, tick: t => put(n, 0, 0, 1 + .05 * Math.sin(Math.PI * span(t, ev.wish, .5)))};
  },
  // "not a brief.": the star slips away left and shrinks, the brief sheet draws in where it was
  brief(T, g, ev, M, K) {
    const star = wishStar(K, g, 40, -30, 1.35, 0), sh = sheet(M, g, {t: .15, rows: [.45, .6, .75]});
    return {sc: 1.5, anchor: [540, 880], cin: true, tick: t => { const e = MAIN(span(t, .05, .45));
      put(star, -190 * e, -80 * e, 1 - .62 * e); star.attr('opacity', (1 - clamp((e - .55) * 2.2)).toFixed(3)); put(sh, 0, (1 - e) * 24, .98 + .02 * e); sh.attr('opacity', ease(span(t, .1, .2)).toFixed(3)); }};
  },
  // "A wish says:" the quote bubble, the star pinned to its corner
  says(T, g, ev, M) {
    const b = bubble(M, g, .05);
    M.fa(text(b, 0, 95, '“”', {font: F.head, size: 230, color: C.ink, anchor: 'middle', opacity: 0}), .35, .3);
    const st = wishStar(M, g, 0, 0, .5, .2); st.attr('transform', 'translate(-150 -138)');
    return {sc: 1.5, anchor: [540, 880], cout: true, tick() {}};
  },
  // "write me a post about productivity.": the same bubble, the request typed in word by word, a vague tag
  post(T, g, ev, M, K) {
    const b = bubble(K, g, 0), st = wishStar(K, g, 0, 0, .5, 0); st.attr('transform', 'translate(-150 -138)');
    const W = ev.w, f = F.sans, size = 33, sp = measure(' ', size, {font: f}) || 9, L1 = ['write', 'me', 'a', 'post'], L2 = ['about', 'productivity.'];
    [[L1, -78], [L2, -28]].forEach(([ws, y], li) => { const wd = ws.map(w => measure(w, size, {font: f})), tot = wd.reduce((a, c) => a + c, 0) + sp * (ws.length - 1); let x = -tot / 2;
      ws.forEach((w, j) => { const idx = li ? 4 + j : j; M.fa(text(b, x, y, w, {font: f, size, weight: 500, color: C.ink, anchor: 'start', opacity: 0}), W[idx], .12); x += wd[j] + sp; }); });
    M.sh(b, wave(-30, 118, -14, 4, 2), {stroke: C.rose, sw: 4, t0: W[5] + .1, t1: W[5] + .4});
    tag(M, g, 100, 150, 'VAGO', ev.vague, {w: 120, fill: C.rose});
    return {sc: 1.5, anchor: [540, 880], cin: true, tick() {}};
  },
  // "A brief says who it is for,": a reader (head and shoulders in a ring); a gold ring marks them on "for"
  who(T, g, ev, M) {
    M.sh(g, circD(0, -20, 135), {fill: C.stone, reg: REG, t0: .05, t1: .45, f0: .3});
    M.sh(g, circD(0, -58, 46), {fill: C.ink, stroke: null, t0: .25, t1: .5, f0: .3});
    M.sh(g, 'M-92 66Q-92 -2 0 -2Q92 -2 92 66Q46 100 0 100Q-46 100 -92 66Z', {fill: C.ink, stroke: null, t0: .35, t1: .62, f0: .45});
    M.sh(g, loopD(168, 168, 1), {stroke: C.accent, sw: 6, t0: ev.who, t1: ev.who + .5});
    tag(M, g, 0, 214, 'PARA QUIÉN', ev.who + .1, {w: 150});
    return {sc: 1.4, anchor: [540, 860], tick() {}};
  },
  // "what it should do,": a target, an arrow lands in the gold centre
  do(T, g, ev, M) {
    [[132, C.surface], [92, C.wine], [52, C.surface]].forEach(([r, col], i) => M.sh(g, circD(0, 0, r), {fill: col, reg: REG, stroke: C.surface, t0: .04 + i * .1, t1: .34 + i * .1, f0: .2 + i * .1}));
    M.sh(g, circD(0, 0, 18), {fill: C.accent, reg: REG, t0: .4, t1: .6, f0: .5});
    const ar = g.append('g'); M.sh(ar, 'M0 0L150 -150', {stroke: C.surface, sw: 6, t0: .3, t1: .5});
    M.sh(ar, 'M118 -118L110 -150M118 -118L150 -110M140 -140L132 -172M140 -140L172 -132', {stroke: C.accent, sw: 5, t0: .5, t1: .62});
    tag(M, g, 0, 190, 'QUÉ HACER', ev.do, {w: 170});
    return {sc: 1.45, anchor: [540 + 120, 760], tick: t => { const q = FALL(span(t, ev.do - .3, .3)); put(ar, (1 - q) * 70, -(1 - q) * 70, 1); ar.attr('opacity', clamp(span(t, ev.do - .34, .06) * 3)); }};
  },
  // "and what good looks like.": a gold rosette seal with a check and two ribbon tails
  good(T, g, ev, M) {
    M.sh(g, 'M-58 70L-84 170L-44 150L-22 184L-6 78Z', {fill: C.umber, reg: REG, stroke: C.surface, t0: .2, t1: .5, f0: .4});
    M.sh(g, 'M58 70L84 170L44 150L22 184L6 78Z', {fill: C.wine, reg: REG, stroke: C.surface, t0: .25, t1: .55, f0: .45});
    M.sh(g, scallop(122, 14, 7), {fill: C.accent, reg: REG, t0: .04, t1: .5, f0: .3});
    M.sh(g, circD(0, 0, 92), {stroke: C.ink, sw: 2.5, sop: .7, t0: .35, t1: .6});
    M.sh(g, 'M-44 4L-12 38L48 -32', {stroke: C.ink, sw: 14, t0: ev.good, t1: ev.good + .3});
    const sp = [[-150, -110], [158, -90], [150, 120]].map(([x, y], i) => ({n: g.append('path').attr('d', sp4(26)).attr('fill', C.surface).attr('opacity', 0), x, y, i}));
    return {sc: 1.45, anchor: [540, 840], tick: t => sp.forEach(({n, x, y, i}) => { const k = POP(span(t, ev.good + .2 + i * .1, .3), 1.6); put(n, x, y, Math.max(0, k)); n.attr('opacity', clamp(k * 2)); })};
  },
  // "Three lines is enough.": the sheet, three rows each with its mark (who, do, good), a gold brace and a 3
  three(T, g, ev, M) {
    sheet(M, g, {t: .02, rows: [ev.w[0], ev.w[1], ev.w[1] + .2], icons: true});
    M.sh(g, BRACE, {stroke: C.accent, sw: 7, t0: ev.w[3], t1: ev.w[3] + .4});
    M.fa(text(g, 232, 36, '3', {font: F.serif, size: 84, weight: 500, color: C.surface, anchor: 'middle', opacity: 0}), ev.w[3] + .3, .25);
    return {sc: 1.4, anchor: [540, 830], cout: true, tick() {}};
  },
  // "Who is reading.": the first row lit by a gold marker (the brace of the last shot lets go)
  reading(T, g, ev, M, K) {
    sheet(K, g, {t: 0, rows: [0, 0, 0], icons: true});
    const bg = g.append('g'); K.sh(bg, BRACE, {stroke: C.accent, sw: 7, t0: 0, t1: .01}); K.fa(text(bg, 232, 36, '3', {font: F.serif, size: 84, weight: 500, color: C.surface, anchor: 'middle', opacity: 0}), 0, .01);
    const bar = g.append('g'); M.sh(bar, MARK, {fill: C.accent, fop: .45, stroke: C.accent, sop: .9, sw: 3, t0: ev.hl, t1: ev.hl + .35, f0: ev.hl + .1});
    return {sc: 1.4, anchor: [540, 870], cin: true, cout: true, tick: t => bg.attr('opacity', (1 - ease(span(t, 0, .3))).toFixed(3))};
  },
  // "What they should do next.": the marker slides to row two, a small arrow points the way out
  next(T, g, ev, M, K) {
    sheet(K, g, {t: 0, rows: [0, 0, 0], icons: true});
    const bar = g.append('g'); K.sh(bar, MARK, {fill: C.accent, fop: .45, stroke: C.accent, sop: .9, sw: 3, t0: 0, t1: .01, f0: 0, fd: .01});
    M.sh(g, 'M138 18H236M206 -8L236 18L206 44', {stroke: C.accent, sw: 7, t0: ev.next - .05, t1: ev.next + .3});
    return {sc: 1.4, anchor: [540, 880], cin: true, cout: true, tick: t => bar.attr('transform', `translate(0 ${(80 * MAIN(span(t, ev.slide, .35))).toFixed(1)})`)};
  },
  // "One example you like.": the marker settles on row three, a small example card slides in and gets a heart
  example(T, g, ev, M, K) {
    sheet(K, g, {t: 0, rows: [0, 0, 0], icons: true});
    const ag = g.append('g'); K.sh(ag, 'M138 18H236M206 -8L236 18L206 44', {stroke: C.accent, sw: 7, t0: 0, t1: .01});
    const bar = g.append('g'); K.sh(bar, MARK, {fill: C.accent, fop: .45, stroke: C.accent, sop: .9, sw: 3, t0: 0, t1: .01, f0: 0, fd: .01});
    const ex = g.append('g'); M.sh(ex, rrD(-70, -62, 140, 124, 18), {fill: C.stone, reg: REG, stroke: C.ink, t0: ev.example, t1: ev.example + .3, f0: ev.example + .15});
    [-26, -2, 22].forEach((y, i) => M.sh(ex, `M-44 ${y}H${44 - i * 14}`, {stroke: C.ink, sw: 3, sop: .7, t0: ev.example + .25 + i * .08, t1: ev.example + .4 + i * .08}));
    const hr = g.append('path').attr('d', heartD(1.7)).attr('fill', C.rose).attr('stroke', C.ink).attr('stroke-width', 2.5).attr('stroke-linejoin', 'round').attr('opacity', 0);
    return {sc: 1.4, anchor: [540, 880], cin: true, tick: t => { const e = MAIN(span(t, .02, .35)); bar.attr('transform', `translate(0 ${(80 + 80 * e).toFixed(1)})`); ag.attr('opacity', (1 - ease(span(t, 0, .25))).toFixed(3));
      const q = MAIN(span(t, ev.example, .45)); put(ex, 250 - 90 * q, 110 + 20 * q, .9 + .1 * q, 6 * (1 - q)); ex.attr('opacity', clamp(span(t, ev.example, .1) * 4));
      const k = POP(span(t, ev.like, .3), 1.6); put(hr, 190 - 90 * q, 66 + 20 * q, Math.max(0, k)); hr.attr('opacity', clamp(k * 2)); }};
  },
  // "Same AI.": two identical chips, an equals sign between them
  sameai(T, g, ev, M) { chips(M, g, ev); return {sc: 1.45, oy: -40, anchor: [540, 760], cout: true, tick() {}}; },
  // "Same minute.": the same two chips, hanging from one stopwatch whose hand makes a turn
  minute(T, g, ev, M, K) {
    chips(K, g, ev);
    [-105, 105].forEach(x => M.sh(g, `M${x} 6Q${x} 44 ${x * .45} 62`, {stroke: C.surface, sw: HAIR + .5, sop: .8, t0: .05, t1: .35}));
    M.sh(g, circD(0, 140, 78), {fill: C.surface, reg: REG, t0: .1, t1: .45, f0: .3});
    M.sh(g, rrD(-14, 52, 28, 14, 5), {fill: C.stone, stroke: C.ink, sw: 2.5, t0: .3, t1: .45, f0: .35});
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; M.sh(g, `M${(Math.sin(a) * 60).toFixed(1)} ${(140 - Math.cos(a) * 60).toFixed(1)}L${(Math.sin(a) * 69).toFixed(1)} ${(140 - Math.cos(a) * 69).toFixed(1)}`, {stroke: C.ink, sw: 2.5, t0: .4, t1: .5}); }
    const hand = g.append('g'); M.sh(hand, 'M0 0L0 -54', {stroke: C.accent, sw: 7, t0: .3, t1: .5}); M.sh(hand, circD(0, 0, 8), {fill: C.ink, stroke: null, t0: .3, f0: .35, fd: .1});
    return {sc: 1.45, oy: -40, anchor: [540, 960], cin: true, cout: true, tick: t => { const q = MAIN(span(t, ev.min, .6)); put(hand, 0, 140, 1, 360 * q); }};
  },
  // "Completely different answer.": a crossed-out grey answer against a crisp one with a gold line and a check
  diff(T, g, ev, M, K) {
    chips(K, g, ev);
    [-105, 105].forEach(x => M.sh(g, `M${x} 6V30`, {stroke: C.surface, sw: HAIR + .5, sop: .8, t0: .05, t1: .3}));
    const l = g.append('g'), r = g.append('g');
    M.sh(l, rrD(-190, 30, 170, 210, 18), {fill: C.fog, reg: REG, t0: ev.a, t1: ev.a + .3, f0: ev.a + .15});
    for (let i = 0; i < 5; i++) M.sh(l, wave(-166, -44, 76 + i * 34, 4 + (i % 2) * 3, i), {stroke: C.ink, sw: 3, sop: .6, t0: ev.a + .15 + i * .05, t1: ev.a + .32 + i * .05});
    M.sh(l, 'M-176 44L-34 226M-34 44L-176 226', {stroke: C.alert, sw: 11, t0: ev.b, t1: ev.b + .22});
    M.sh(r, rrD(20, 30, 170, 210, 18), {fill: C.surface, reg: REG, t0: ev.a + .1, t1: ev.a + .4, f0: ev.a + .25});
    [[76, 120], [110, 100], [144, 120], [178, 80]].forEach(([y, w], i) => M.sh(r, `M44 ${y}H${44 + w}`, {stroke: i ? C.ink : C.accent, sw: i ? 3.5 : 8, sop: i ? .8 : 1, t0: ev.b + i * .08, t1: ev.b + .2 + i * .08}));
    M.sh(r, circD(150, 214, 28), {fill: C.accent, reg: REG, t0: ev.c, t1: ev.c + .2, f0: ev.c + .1}); M.sh(r, 'M136 214L146 226L165 202', {stroke: C.ink, sw: 6, t0: ev.c + .1, t1: ev.c + .3});
    return {sc: 1.45, oy: -40, anchor: [540, 960], cin: true, tick: t => { spin(l, -105, 135, -3 * MAIN(span(t, ev.b, .4))); }};
  },
  // "Next time, write the brief first.": a pen writes the three lines of the sheet, a gold "1" lands on it
  first(T, g, ev, M) {
    const tr = ev.rows; sheet(M, g, {t: .05, rows: tr, icons: true});
    const pen = g.append('g'); M.sh(pen, poly([[0, 0], [-9, -26], [9, -26]]), {fill: C.stone, stroke: C.ink, sw: 2.5, t0: 0, t1: .01, f0: 0, fd: .01});
    M.sh(pen, rrD(-9, -150, 18, 124, 7), {fill: C.accent, reg: REG, stroke: C.ink, t0: 0, t1: .01, f0: 0, fd: .01});
    const one = g.append('g'); M.sh(one, circD(0, 0, 44), {fill: C.accent, reg: REG, t0: ev.one, t1: ev.one + .25, f0: ev.one + .1}); M.fa(text(one, 0, 22, '1', {font: F.grot, size: 58, weight: 900, color: C.ink, anchor: 'middle', opacity: 0}), ev.one + .1, .15);
    return {sc: 1.4, anchor: [540, 880], tick: t => {
      const r = Math.max(0, tr.filter(a => t >= a).length - 1), q = MAIN(span(t, tr[r], .22)), x0 = -40, x1 = 92, y = ROWY[r] + 6;
      put(pen, x0 + (x1 - x0) * q + 10, y, 1, 24); pen.attr('opacity', (ease(span(t, .45, .2)) * (1 - ease(span(t, ev.one - .05, .25)))).toFixed(3));
      const e = POP(span(t, ev.one, .35), 1.5); put(one, -112, -150, Math.max(0, e), -8); one.attr('opacity', clamp(e * 2)); }};
  },
};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, T = tool(el, {dur: p.dur}), g = T.obj, notes = T.st.root.append('g');
  const build = BEATS[p.beat] ?? BEATS.wrong, ev = {bad: 1, wish: 1, same: .13, ...p.ev};
  // parts that carry over a cut (K) are drawn settled from frame 0: the previous shot's last frame is the same picture
  const M = mk(T, false), K = mk(T, true), B = build(T, g, ev, M, K);
  T.shape(notes, 'M436 1292H644', {stroke: C.line, sw: HAIR, t0: .3, t1: .6});
  T.fade(label(notes, 540, 1334, `FIG. ${String(p.n).padStart(2, '0')}`, {font: F.mono, size: 28, weight: 500, track: .22, caps: false, anchor: 'middle', color: C.rose, opacity: 0}), .45, .25);
  return {seek(t) {
    T.apply(t);
    const enter = B.cin ? 1 : ease(span(t, 0, .3)), out = B.cout ? 0 : ease(span(t, p.dur - .12, .12)), sc = B.sc ?? p.sc;
    put(g, 540, 960 + (B.oy ?? 0) + (1 - enter) * 14, sc * (.96 + .04 * enter)); g.attr('opacity', (clamp(enter * 2.5) * (1 - out)).toFixed(3)); notes.attr('opacity', (1 - out).toFixed(3));
    B.tick?.(t);
  }};
}
