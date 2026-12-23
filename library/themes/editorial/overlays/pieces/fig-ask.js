import {C, F, text, label, span, clamp, ease, POP, MAIN, FALL} from '../../kit.js';
import {tool, rrD, circD, put, HAIR, REG} from './_tool.js';
import {lerp} from './_dense.js';

// One printed illustration per phrase for a script about giving an AI one task at a time (editorial hand: cream outline drawn stroke by stroke, flat fills
// offset against it, ONE gold spot on the focal part), shown over the shared ground (story-ground with figure.set = 'ask'). props.beat picks the drawing,
// props.ev = seconds into the shot at which the spoken words land, props.contIn / contOut = the drawing carries on from / into the neighbouring shot (no fade,
// the objects are already standing), props.n = figure number. Beats: ask, avg, one, check, fix, next, slow, redo, loop. Pure in t.
export const meta = {duration: 2, live: true};
export const defaults = {beat: 'ask', ev: {}, n: 1, dur: 2, sc: 1.5, contIn: false, contOut: false};

const NOW = {t0: -1, t1: -.5, f0: -1, fd: .01};
const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}Z`;
const tm = (now, t0, d = .3) => now ? NOW : {t0, t1: t0 + d, f0: t0 + d * .6};
const CD = {x: -112, y: -150, w: 224, h: 300, r: 20}, LY = [-72, -30, 12, 54], LW = [150, 170, 120, 150];
const SH = {x: -33, y: -45, w: 66, h: 90, r: 10};
const SX = i => -160 + i * 80;

/** a small answer sheet: stone page, three text lines */
function sheet(T, g, i, o = {}) {
  const n = g.append('g'), now = o.now, t0 = o.t0 ?? .2 + i * .08;
  T.shape(n, rrD(SH.x, SH.y, SH.w, SH.h, SH.r), {fill: C.stone, reg: [3, 4], ...tm(now, t0, .3)});
  T.shape(n, 'M-19 -22h38M-19 -6h38M-19 10h26', {stroke: C.ink, sw: 3.5, ...tm(now, t0 + .15, .2)});
  return n;
}
/** the big card (the task / its answer): body, chip, four lines */
function card(T, g, {now = true, t0 = .1, chip = 'TAREA', chipFill = C.accent, lines = true, skip = -1, lineCol = C.ink} = {}) {
  const n = g.append('g'), ls = [];
  T.shape(n, rrD(CD.x, CD.y, CD.w, CD.h, CD.r), {fill: C.stone, reg: REG, ...tm(now, t0, .35)});
  T.shape(n, rrD(-92, -136, 124, 40, 13), {fill: chipFill, stroke: C.ink, sw: 2.5, reg: [3, 3], ...tm(now, t0 + .1, .2)});
  T.fade(text(n, -30, -108, chip, {font: F.mono, size: 22, weight: 500, color: C.ink, anchor: 'middle', opacity: 0}), now ? -1 : t0 + .25, now ? .01 : .15);
  if (lines) LY.forEach((y, i) => { if (i === skip) return; const l = n.append('g'); T.shape(l, `M-88 ${y}h${LW[i]}`, {stroke: lineCol, sw: 5, ...tm(now, t0 + .2 + i * .06, .2)}); ls[i] = l; });
  return {n, ls};
}

const BEATS = {
  // five tasks go into one prompt bar at once
  ask(T, g, ev) {
    const bar = g.append('g');
    T.shape(bar, rrD(-172, 66, 344, 88, 44), {fill: C.stone, reg: REG, t0: .05, t1: .4, f0: .25});
    T.fade(text(bar, -134, 118, 'PREGUNTA', {font: F.mono, size: 22, weight: 500, color: C.ink, opacity: 0}), .3, .15);
    T.shape(bar, circD(124, 110, 28), {fill: C.accent, reg: [3, 3], t0: .25, t1: .5, f0: .4});
    T.shape(bar, 'M112 110H136M127 99L138 110L127 121', {stroke: C.ink, sw: 4, t0: .45, t1: .65});
    const glyph = [
      n => { T.shape(n, rrD(-16, -11, 32, 22, 4), {stroke: C.ink, sw: 3, t0: 0, t1: .2}); T.shape(n, 'M-16 -8L0 4L16 -8', {stroke: C.ink, sw: 3, t0: .1, t1: .25}); },
      n => T.shape(n, 'M-14 13V1M0 13V-13M14 13V-5', {stroke: C.ink, sw: 6, t0: 0, t1: .25}),
      n => { T.shape(n, rrD(-16, -14, 32, 28, 5), {stroke: C.ink, sw: 3, t0: 0, t1: .2}); T.shape(n, 'M-16 -4H16M-7 -19V-10M7 -19V-10', {stroke: C.ink, sw: 3, t0: .1, t1: .25}); },
      n => T.shape(n, 'M-13 13L13 -13M-13 13L-14 6M-13 13L-6 12', {stroke: C.ink, sw: 5, t0: 0, t1: .25}),
      n => { T.shape(n, rrD(-17, -15, 34, 24, 9), {stroke: C.ink, sw: 3, t0: 0, t1: .2}); T.shape(n, 'M-6 9L-10 17L3 9', {stroke: C.ink, sw: 3, t0: .1, t1: .25}); }];
    const chips = [0, 1, 2, 3, 4].map(i => { const n = g.append('g'), t0 = ev.five - .35 + i * .12;
      T.shape(n, rrD(-30, -30, 60, 60, 16), {fill: i === 2 ? C.surface : C.stone, reg: [3, 4], t0, t1: t0 + .25, f0: t0 + .15}); glyph[i](n); return {n, i, t0, x: -144 + i * 72}; });
    return {sc: 1.75, anchor: [540, 800], tick: t => {
      chips.forEach(({n, i, t0, x}) => { const a = POP(span(t, t0, .3), 1.5), q = FALL(span(t, ev.once + i * .02, .22)), y = -130 + q * 226 + Math.sin(t * 5 + i * 1.3) * 3 * (1 - q);
        put(n, x + (0 - x) * q * .15, y, Math.max(0, a) * (1 - .35 * q)); n.attr('opacity', (clamp(a * 2) * (1 - clamp((q - .7) / .3))).toFixed(3)); });
      const sq = Math.sin(Math.PI * span(t, ev.once + .12, .3)); bar.attr('transform', `translate(0 110) scale(${(1 + .04 * sq).toFixed(3)} ${(1 - .09 * sq).toFixed(3)}) translate(0 -110)`);
    }};
  },
  // five identical middling answers: a gold dashed average line through all of them
  avg(T, g, ev) {
    const ss = [0, 1, 2, 3, 4].map(i => ({n: sheet(T, g, i), i, t0: .2 + i * .08}));
    let d = ''; for (let x = -210; x < 200; x += 28) d += `M${x} 8h16`;
    T.shape(g, d, {stroke: C.accent, sw: 5, t0: ev.avg, t1: ev.avg + .3});
    T.shape(g, rrD(-84, 84, 168, 44, 14), {fill: C.surface, stroke: C.ink, sw: 2.5, reg: [3, 3], t0: ev.avg + .25, t1: ev.avg + .45, f0: ev.avg + .35});
    T.fade(text(g, 0, 115, 'NORMAL', {font: F.mono, size: 22, weight: 500, color: C.ink, anchor: 'middle', opacity: 0}), ev.avg + .4, .15);
    const marks = ss.map(({i}) => { const m = g.append('g'); T.shape(m, 'M-14 0q7 -9 14 0t14 0', {stroke: C.surface, sw: 4, t0: ev.ans + i * .05, t1: ev.ans + i * .05 + .18}); return {m, i}; });
    return {sc: 1.8, anchor: [540, 850], tick: t => { ss.forEach(({n, i, t0}) => { const a = POP(span(t, t0, .3), 1.4); put(n, SX(i), 0, Math.max(0, a)); n.attr('opacity', clamp(a * 3).toFixed(3)); });
      marks.forEach(({m, i}) => put(m, SX(i), -68, 1)); }};
  },
  // four answers go, one sheet grows into the one task
  one(T, g, ev) {
    const ex = g.append('g'); let d = ''; for (let x = -210; x < 200; x += 28) d += `M${x} 8h16`;
    T.shape(ex, d, {stroke: C.accent, sw: 5, ...NOW}); T.shape(ex, rrD(-84, 84, 168, 44, 14), {fill: C.surface, stroke: C.ink, sw: 2.5, reg: [3, 3], ...NOW});
    T.fade(text(ex, 0, 115, 'NORMAL', {font: F.mono, size: 22, weight: 500, color: C.ink, anchor: 'middle', opacity: 0}), -1, .01);
    [0, 1, 2, 3, 4].forEach(i => { const m = ex.append('g'); T.shape(m, 'M-14 0q7 -9 14 0t14 0', {stroke: C.surface, sw: 4, ...NOW}); put(m, SX(i), -68, 1); });
    const ss = [0, 1, 2, 3, 4].map(i => ({n: sheet(T, g, i, {now: true}), i}));
    const mf = g.append('path').attr('fill', C.stone).attr('opacity', 0), ms = g.append('path').attr('fill', 'none').attr('stroke', C.surface).attr('stroke-width', 3).attr('stroke-linejoin', 'round').attr('opacity', 0);
    const c = card(T, g, {now: false, t0: ev.task - .1, lines: true}); c.n.selectAll('path').filter(function () { return false; });
    return {sc: 1.5, anchor: [540, 820], tick: t => {
      const o = 1 - ease(span(t, .02, .25)); ex.attr('opacity', o.toFixed(3));
      ss.forEach(({n, i}) => { if (i === 2) { n.attr('opacity', t < ev.one - .2 ? 1 : 0); return; } const q = ease(span(t, .05 + Math.abs(i - 2) * .04, .3)); put(n, SX(i) + (i - 2) * 26 * q, 20 * q, 1 - .35 * q); n.attr('opacity', (1 - q).toFixed(3)); });
      const q = MAIN(span(t, ev.one - .2, .45)), L = (a, b) => lerp(a, b, q);
      const x = L(SX(2) + SH.x, CD.x), y = L(SH.y, CD.y), w = L(SH.w, CD.w), h = L(SH.h, CD.h), r = L(SH.r, CD.r), d2 = rrD(x, y, w, h, r);
      mf.attr('d', d2).attr('transform', `translate(${L(3, REG[0])} ${L(4, REG[1])})`).attr('opacity', q > 0 ? 1 : 0); ms.attr('d', d2).attr('opacity', q > 0 ? 1 : 0);
      c.n.attr('opacity', ease(span(t, ev.task - .1, .05)));
    }, hideBody: true};
  },
  // the same card, a loupe scans the answer, a gold tick lands on "answer"
  check(T, g, ev) {
    card(T, g, {chip: 'RESPUESTA'});
    T.shape(g, circD(68, 112, 30), {fill: C.accent, reg: [3, 3], stroke: C.ink, sw: 2.5, t0: ev.ans, t1: ev.ans + .2, f0: ev.ans + .1});
    T.shape(g, 'M54 112L64 123L84 100', {stroke: C.ink, sw: 7, t0: ev.ans + .1, t1: ev.ans + .35});
    const lp = g.append('g'); lp.append('circle').attr('r', 34).attr('fill', C.surface).attr('fill-opacity', .45).attr('stroke', C.ink).attr('stroke-width', 5);
    lp.append('path').attr('d', 'M24 24L52 52').attr('stroke', C.ink).attr('stroke-width', 11).attr('stroke-linecap', 'round');
    return {sc: 1.5, anchor: [540, 800], tick: t => { const u = MAIN(span(t, .06, .5)), vis = ease(span(t, .02, .1)) * (1 - ease(span(t, ev.ans + .1, .2)));
      put(lp, lerp(-40, 30, u) + 14 * Math.sin(u * Math.PI * 3), lerp(-72, 54, u) + 4, 1); lp.attr('opacity', vis.toFixed(3)); }};
  },
  // one wrong line struck in red, rewritten in gold with a pencil; the rest of the answer is untouched
  fix(T, g, ev) {
    const c = card(T, g, {chip: 'RESPUESTA', skip: 2}), wrong = g.append('g');
    T.shape(wrong, `M-88 ${LY[2]}h${LW[2]}`, {stroke: C.ink, sw: 5, ...NOW});
    const strike = T.shape(g, `M-96 ${LY[2] + 3}L-6 ${LY[2] - 7}`, {stroke: C.alert, sw: 7, t0: ev.fix, t1: ev.fix + .2}).g;
    T.shape(g, `M-88 ${LY[2]}h150`, {stroke: C.accent, sw: 7, t0: ev.one, t1: ev.thing + .1});
    const pen = g.append('g'); pen.append('path').attr('d', 'M0 0L-7 -20H7Z').attr('fill', C.ink);
    pen.append('rect').attr('x', -7).attr('y', -86).attr('width', 14).attr('height', 66).attr('rx', 3).attr('fill', C.surface).attr('stroke', C.ink).attr('stroke-width', 2.5);
    pen.append('rect').attr('x', -7).attr('y', -102).attr('width', 14).attr('height', 17).attr('rx', 5).attr('fill', C.rose).attr('stroke', C.ink).attr('stroke-width', 2.5);
    return {sc: 1.5, anchor: [540, 800], tick: t => {
      wrong.attr('opacity', (1 - ease(span(t, ev.fix + .3, .12))).toFixed(3)); strike.attr('opacity', (1 - ease(span(t, ev.thing + .05, .2))).toFixed(3));
      const u = MAIN(span(t, ev.one, ev.thing + .1 - ev.one)), enter = ease(span(t, ev.fix + .05, .25)), vis = enter * (1 - ease(span(t, ev.thing + .18, .15)));
      const px = lerp(150, -88 + 150 * u, enter) , py = lerp(-60, LY[2], enter) ; put(pen, px, py, 1, 34); pen.attr('opacity', vis.toFixed(3));
    }};
  },
  // the finished card slides away, the next task glides in from the same track
  next(T, g, ev) {
    const A = g.append('g'), B = g.append('g'); card(T, A, {chip: 'RESPUESTA', skip: 2}); T.shape(A, `M-88 ${LY[2]}h150`, {stroke: C.accent, sw: 7, ...NOW});
    card(T, B, {chip: 'TAREA', now: false, t0: ev.give + .1, lines: true});
    T.shape(g, 'M-200 196H200M180 184L200 196L180 208', {stroke: C.surface, sw: 3.5, t0: ev.give - .05, t1: ev.give + .35});
    return {sc: 1.5, anchor: [540, 800], tick: t => { const q = MAIN(span(t, ev.give - .05, .6));
      put(A, lerp(0, -205, q), lerp(0, -10, q), lerp(1, .5, q)); A.attr('opacity', lerp(1, .55, q).toFixed(3));
      put(B, lerp(330, 0, q), lerp(-10, 0, q), lerp(.5, 1, q)); B.attr('opacity', clamp(ease(span(t, ev.give - .05, .2))).toFixed(3)); }};
  },
  // a stopwatch ticks in small steps while footprints land with each tick
  slow(T, g, ev) {
    const sw = g.append('g'); T.shape(sw, rrD(-14, -122, 28, 24, 7), {fill: C.stone, reg: [3, 3], t0: .05, t1: .3, f0: .2}); T.shape(sw, circD(0, 0, 86), {fill: C.stone, reg: REG, t0: .05, t1: .5, f0: .3});
    T.shape(sw, circD(0, 0, 70), {stroke: C.ink, sw: 2.2, sop: .6, t0: .3, t1: .6});
    let tk = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r0 = i % 3 ? 60 : 54; tk += `M${(Math.sin(a) * r0).toFixed(1)} ${(-Math.cos(a) * r0).toFixed(1)}L${(Math.sin(a) * 68).toFixed(1)} ${(-Math.cos(a) * 68).toFixed(1)}`; }
    T.shape(sw, tk, {stroke: C.ink, sw: 3, t0: .4, t1: .65});
    const wedge = sw.append('path').attr('fill', C.accent).attr('opacity', 0), hand = sw.append('path').attr('stroke', C.ink).attr('stroke-width', 6).attr('stroke-linecap', 'round'); sw.append('circle').attr('r', 7).attr('fill', C.ink);
    const steps = [0, 1, 2, 3, 4].map(i => ev.s0 + i * .26);
    const feet = steps.map((t0, i) => { const n = g.append('g'); T.shape(n, ell(0, -6, 10, 16), {fill: C.stone, reg: [2, 3], t0: t0 - .05, t1: t0 + .15, f0: t0 + .05}); T.shape(n, ell(0, 16, 7, 8), {fill: C.stone, reg: [2, 3], t0: t0 - .02, t1: t0 + .15, f0: t0 + .05}); return {n, t0, i}; });
    return {sc: 1.5, anchor: [540, 840], tick: t => {
      put(sw, 0, -50, 1);
      let a = 0; steps.forEach(t0 => { a += 20 * MAIN(span(t, t0, .12)); });
      const a1 = (a - 90) * Math.PI / 180, x1 = Math.cos(a1) * 62, y1 = Math.sin(a1) * 62;
      wedge.attr('opacity', a > 1 ? .95 : 0).attr('d', `M0 0L0 -62A62 62 0 ${a > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}Z`);
      hand.attr('d', `M0 0L${x1.toFixed(1)} ${y1.toFixed(1)}`);
      feet.forEach(({n, t0, i}) => { const k = POP(span(t, t0 - .05, .25), 1.4); put(n, -150 + i * 75, 138 + (i % 2 ? 16 : -16), Math.max(0, k), 8 * (i % 2 ? 1 : -1)); n.attr('opacity', clamp(k * 3).toFixed(3)); });
    }};
  },
  // the redo loop around a messy pile is struck out, the pile settles into one neat stack with a gold tick
  redo(T, g, ev) {
    const pile = g.append('g'), S = [[-30, -6, -15], [24, -22, 10], [-8, 18, -5], [28, 22, 13], [-26, 34, 7]], items = S.map(([x, y, r], i) => { const n = pile.append('g'), t0 = .05 + i * .06;
      T.shape(n, rrD(-52, -70, 104, 140, 14), {fill: i === 4 ? C.surface : C.stone, reg: [4, 5], t0, t1: t0 + .25, f0: t0 + .15}); T.shape(n, 'M-30 -34h60M-30 -10h60M-30 14h40', {stroke: C.ink, sw: 5, t0: t0 + .12, t1: t0 + .3}); return {n, x, y, r, i}; });
    const lp = g.append('g'), arc = []; for (let k = 0; k <= 50; k++) { const a = (-70 + k * 5.4) * Math.PI / 180; arc.push([Math.cos(a) * 150, Math.sin(a) * 150]); }
    const e = arc[50], tg = (-70 + 270) * Math.PI / 180 + Math.PI / 2, hd = (s) => [e[0] + Math.cos(tg + s) * -26, e[1] + Math.sin(tg + s) * -26];
    const h1 = hd(.5), h2 = hd(-.5);
    T.shape(lp, 'M' + arc.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + `M${h1[0].toFixed(1)} ${h1[1].toFixed(1)}L${e[0].toFixed(1)} ${e[1].toFixed(1)}L${h2[0].toFixed(1)} ${h2[1].toFixed(1)}`, {stroke: C.surface, sw: 6, t0: .1, t1: .6});
    T.fade(text(lp, 0, -176, 'REHACER', {font: F.mono, size: 22, weight: 500, color: C.surface, anchor: 'middle', opacity: 0}), .5, .15);
    T.shape(lp, 'M-132 -150L138 150', {stroke: C.alert, sw: 10, t0: ev.redo, t1: ev.redo + .25});
    const bd = g.append('g'); T.shape(bd, circD(0, 0, 38), {fill: C.accent, stroke: C.ink, sw: 3, reg: [3, 3], t0: ev.end, t1: ev.end + .2, f0: ev.end + .1}); T.shape(bd, 'M-16 2L-4 15L18 -12', {stroke: C.ink, sw: 8, t0: ev.end + .12, t1: ev.end + .35});
    return {sc: 1.4, anchor: [540, 780], tick: t => {
      const tidy = MAIN(span(t, ev.every, .5));
      items.forEach(({n, x, y, r, i}) => put(n, x * (1 - tidy), y * (1 - tidy) + (i - 2) * 11 * tidy + 10 * tidy, 1, r * (1 - tidy)));
      lp.attr('transform', `rotate(${(t * 35).toFixed(2)})`).attr('opacity', (1 - ease(span(t, ev.redo + .5, .3))).toFixed(3));
      const k = POP(span(t, ev.end, .3), 1.5); put(bd, 74, 78, Math.max(0, k)); bd.attr('opacity', clamp(k * 3).toFixed(3));
    }};
  },
  // one task, one check, repeat: a ring of three nodes, a gold dot keeps going round
  loop(T, g, ev) {
    const R = 130, pos = a => [Math.sin(a * Math.PI / 180) * R, -Math.cos(a * Math.PI / 180) * R], nodes = [0, 120, 240].map(a => pos(a));
    const arc = (a0, a1) => { const p0 = pos(a0 + 24), p1 = pos(a1 - 24), th = (a1 - 24) * Math.PI / 180, tx = Math.cos(th), ty = Math.sin(th), nx = -ty, ny = tx;
      const c1 = [p1[0] - tx * 18 + nx * 11, p1[1] - ty * 18 + ny * 11], c2 = [p1[0] - tx * 18 - nx * 11, p1[1] - ty * 18 - ny * 11];
      return `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)}A${R} ${R} 0 0 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}M${c1[0].toFixed(1)} ${c1[1].toFixed(1)}L${p1[0].toFixed(1)} ${p1[1].toFixed(1)}L${c2[0].toFixed(1)} ${c2[1].toFixed(1)}`; };
    T.shape(g, arc(0, 120), {stroke: C.surface, sw: 5, t0: ev.task + .2, t1: ev.check - .05});
    T.shape(g, arc(120, 240), {stroke: C.surface, sw: 5, t0: ev.check + .1, t1: ev.rep - .05});
    T.shape(g, arc(240, 360), {stroke: C.surface, sw: 5, t0: ev.rep + .05, t1: ev.rep + .35});
    const mk = (k, t0) => { const n = g.append('g'); n.__t0 = t0; return n; }, n1 = mk(0, ev.task), n2 = mk(1, ev.check), n3 = mk(2, ev.rep);
    T.shape(n1, circD(0, 0, 44), {fill: C.stone, reg: REG, t0: 0, t1: .3, f0: .15}); T.shape(n1, rrD(-15, -20, 30, 40, 6), {stroke: C.ink, sw: 3.5, t0: .1, t1: .3}); T.shape(n1, 'M-8 -7h16M-8 4h11', {stroke: C.ink, sw: 3.5, t0: .2, t1: .38});
    T.shape(n2, circD(0, 0, 44), {fill: C.accent, reg: REG, stroke: C.surface, t0: 0, t1: .3, f0: .15}); T.shape(n2, 'M-16 1L-4 14L17 -12', {stroke: C.ink, sw: 8, t0: .12, t1: .38});
    T.shape(n3, circD(0, 0, 44), {fill: C.stone, reg: REG, t0: 0, t1: .3, f0: .15}); T.shape(n3, 'M-17 -3A17 17 0 0 1 13 -11M13 -22V-10H1M17 3A17 17 0 0 1 -13 11M-13 22V10H-1', {stroke: C.ink, sw: 4, t0: .1, t1: .4});
    const lab = (s, x, y, t0) => T.fade(text(g, x, y, s, {font: F.mono, size: 22, weight: 500, color: C.surface, anchor: 'middle', opacity: 0}), t0 + .2, .15);
    lab('TAREA', 0, -188, ev.task); lab('REVISA', nodes[1][0], nodes[1][1] + 78, ev.check); lab('REPITE', nodes[2][0], nodes[2][1] + 78, ev.rep);
    const dot = g.append('circle').attr('r', 11).attr('fill', C.glow).attr('opacity', 0);
    return {sc: 1.5, anchor: [540, 780], tick: t => {
      [[n1, ev.task, 0], [n2, ev.check, 1], [n3, ev.rep, 2]].forEach(([n, t0, k]) => { const a = POP(span(t, t0 - .02, .3), 1.5); put(n, nodes[k][0], nodes[k][1], Math.max(0, a)); n.attr('opacity', clamp(a * 3).toFixed(3)); });
      const s = ev.rep + .4, on = ease(span(t, s, .2)), a = 240 + (t - s) * 210, p = pos(a); dot.attr('cx', p[0].toFixed(1)).attr('cy', p[1].toFixed(1)).attr('opacity', on.toFixed(3));
    }};
  },
};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, T = tool(el, {dur: p.dur}), g = T.obj, notes = T.st.root.append('g');
  const build = BEATS[p.beat] ?? BEATS.ask, ev = {five: .7, once: 1.4, avg: .8, ans: 1.1, one: .35, task: .58, fix: .1, thing: .6, give: .35, s0: .15, redo: .65, every: 1.0, end: 1.6, check: 1, rep: 1.3, ...p.ev}, B = build(T, g, ev);
  const now = p.contIn;
  T.shape(notes, 'M436 1292H644', {stroke: C.line, sw: HAIR, ...tm(now, .3, .3)});
  T.fade(label(notes, 540, 1334, `FIG. ${String(p.n).padStart(2, '0')}`, {font: F.mono, size: 28, weight: 500, track: .22, caps: false, anchor: 'middle', color: C.rose, opacity: 0}), now ? -1 : .45, now ? .01 : .25);
  return {seek(t) {
    T.apply(t);
    const enter = p.contIn ? 1 : ease(span(t, 0, .3)), out = p.contOut ? 0 : ease(span(t, p.dur - .12, .12)), sc = B.sc ?? p.sc;
    put(g, 540, 960 + (1 - enter) * 14, sc * (.96 + .04 * enter)); g.attr('opacity', (clamp(enter * 2.5) * (1 - out)).toFixed(3)); notes.attr('opacity', (1 - out).toFixed(3));
    B.tick?.(t);
  }};
}
