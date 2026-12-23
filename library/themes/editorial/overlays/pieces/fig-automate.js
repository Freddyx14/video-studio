import {C, F, text, label, span, clamp, ease, POP, MAIN, RISE, measure} from '../../kit.js';
import {tool, rrD, circD, put, REG, HAIR} from './_tool.js';
import {sp4} from './_obj.js';

// One printed illustration per phrase for the script "three questions before you automate anything" (editorial hand: 3 px cream outline drawn on stroke by
// stroke, flat fills offset against it, hatching for shade, ONE gold spot on the focal part), plus the video's own device: a three-box rail ("P1 SEMANAL",
// "P2 IGUAL", "P3 FÁCIL") at the bottom of the figure area that is asked, answered yes (gold) or no (alert) as the script goes. The rail is the same in
// every shot (same place, same look) and only changes state on its own times, so a cut between shots never moves it.
// props: beat (hooka hookb seal q1b q2b q3b yeses auto else hand start hate), ev (seconds into the shot where the spoken words land), n (figure number),
// dur, roman (seal numeral), rail {from:[s,s,s], to:[s,s,s], at:[t,t,t]} with s in idle|ask|yes|no, railIn (true on the first shot: the rail draws in).
// Pure in t: no timers, no randomness.
export const meta = {duration: 2, live: true};
export const defaults = {beat: 'hooka', ev: {}, n: 1, dur: 2, roman: 'I', rail: {from: ['idle', 'idle', 'idle'], to: ['idle', 'idle', 'idle'], at: [0, 0, 0]}, railIn: false, fade: 1};

const TAU = Math.PI * 2, cs = Math.cos, sn = Math.sin;
const spin = (n, px, py, a) => n.attr('transform', `translate(${px} ${py}) rotate(${a.toFixed(2)}) translate(${-px} ${-py})`);
const dot = (T, g, x, y, r, col, t0, o = {}) => T.shape(g, circD(x, y, r), {fill: col, stroke: null, t0, f0: t0, fd: .2, ...o});
const tickD = (x, y, s = 1) => `M${x - 20 * s} ${y + 2 * s}L${x - 6 * s} ${y + 17 * s}L${x + 22 * s} ${y - 16 * s}`;
const crossD = (x, y, s = 1) => `M${x - 17 * s} ${y - 17 * s}L${x + 17 * s} ${y + 17 * s}M${x + 17 * s} ${y - 17 * s}L${x - 17 * s} ${y + 17 * s}`;
const arrowD = (x1, x2, y) => `M${x1} ${y}H${x2}M${x2 - 13} ${y - 11}L${x2} ${y}L${x2 - 13} ${y + 11}`;
/** gear outline: n trapezoid teeth, outer radius ro, root radius rr */
const gearD = (n, ro, rr) => { const p = TAU / n; let d = ''; for (let i = 0; i < n; i++) { const a = i * p, pts = [[a - .3 * p, rr], [a - .15 * p, ro], [a + .15 * p, ro], [a + .3 * p, rr]]; pts.forEach(([ang, r], k) => { d += (i === 0 && k === 0 ? 'M' : 'L') + (cs(ang) * r).toFixed(1) + ' ' + (sn(ang) * r).toFixed(1); }); } return d + 'Z'; };
/** scalloped seal edge */
const sealD = (r, n, amp) => { let d = ''; for (let k = 0; k <= 96; k++) { const a = k / 96 * TAU, rad = r + amp * cs(a * n); d += (k ? 'L' : 'M') + (cs(a) * rad).toFixed(1) + ' ' + (sn(a) * rad).toFixed(1); } return d + 'Z'; };

const BEATS = {
  // "Most people automate": two meshing cogs turning
  hooka(T, g, ev) {
    const big = g.append('g'), small = g.append('g'), BX = -40, BY = 30, SX = 97, SY = -66;
    const bd = gearD(12, 124, 92), sd = gearD(7, 78, 50);
    const bb = big.append('g').attr('transform', `translate(${BX} ${BY})`), ss = small.append('g').attr('transform', `translate(${SX} ${SY})`), bi = bb.append('g'), si = ss.append('g');
    T.shape(bi, bd, {fill: C.stone, reg: REG, t0: .05, t1: .5, f0: .3});
    T.hatch(bi, bd, [-130, -130, 130, 130], {gap: 9, t0: .35, t1: .7, color: C.ink, op: .35});
    T.shape(bi, circD(0, 0, 58), {stroke: C.ink, sw: 2.5, t0: .3, t1: .55});
    T.shape(bi, circD(0, 0, 24), {fill: C.accent, reg: REG, t0: .4, t1: .65, f0: .55});
    T.shape(si, sd, {fill: C.stone, reg: REG, t0: .12, t1: .5, f0: .35});
    T.shape(si, circD(0, 0, 28), {stroke: C.ink, sw: 2.5, t0: .35, t1: .6});
    T.shape(si, circD(0, 0, 11), {fill: C.deep, stroke: null, t0: .5, f0: .5, fd: .15});
    return {sc: 1.9, anchor: [540, 900], tick: t => { const w = ease(span(t, .1, .5)) * 46 * t; spin(bi, 0, 0, w); spin(si, 0, 0, -w * 12 / 7 + 180 / 7); }};
  },
  // "the wrong thing first": three parcels on a belt, the first one struck
  hookb(T, g, ev) {
    T.shape(g, rrD(-200, 76, 400, 40, 20), {fill: C.stone, reg: REG, t0: .05, t1: .3, f0: .2});
    [-168, 168].forEach((x, i) => T.shape(g, circD(x, 96, 17), {stroke: C.ink, sw: 2.5, t0: .15 + i * .05, t1: .35 + i * .05}));
    [-110, 0, 110].forEach((x, i) => { const t0 = .1 + i * .08, last = i === 2, pk = g.append('g');
      T.shape(pk, rrD(x - 46, -30, 92, 106, 14), {fill: last ? C.accent : C.surface, reg: REG, t0, t1: t0 + .25, f0: t0 + .15});
      T.shape(pk, `M${x - 46} 10H${x + 46}`, {stroke: C.ink, sw: 2.5, sop: .7, t0: t0 + .15, t1: t0 + .3});
      T.shape(pk, `M${x} -30V10`, {stroke: C.ink, sw: 2.5, sop: .7, t0: t0 + .18, t1: t0 + .32}); });
    T.shape(g, `M-146 -46L-74 22M-74 -46L-146 22`, {stroke: C.alert, sw: 9, t0: ev.wrong, t1: ev.wrong + .2});
    const tag = g.append('g'); T.shape(tag, rrD(-52, -22, 104, 48, 14), {fill: C.surface, reg: REG, t0: ev.first, t1: ev.first + .2, f0: ev.first + .08});
    T.fade(text(tag, 0, 12, '1ST', {font: F.mono, size: 28, weight: 500, color: C.ink, anchor: 'middle', opacity: 0}), ev.first + .1, .12);
    return {sc: 2.0, anchor: [540 - 110 * 2, 900], tick: t => put(tag, -110, -92, Math.max(0, POP(span(t, ev.first, .3), 1.4)), -4)};
  },
  // "Question one/two/three:": a printed seal with the numeral
  seal(T, g, ev, p) {
    const sg = g.append('g'), a = sealD(128, 18, 7), ring = circD(0, 0, 96);
    T.shape(sg, `M-52 100L-84 192L-48 176L-22 196L-6 110Z`, {fill: C.wine, reg: REG, t0: ev.stamp + .05, t1: ev.stamp + .3, f0: ev.stamp + .15});
    T.shape(sg, `M52 100L84 192L48 176L22 196L6 110Z`, {fill: C.wine, reg: REG, t0: ev.stamp + .08, t1: ev.stamp + .33, f0: ev.stamp + .18});
    T.shape(sg, a, {fill: C.accent, reg: REG, t0: ev.stamp - .05, t1: ev.stamp + .3, f0: ev.stamp});
    T.shape(sg, ring, {stroke: C.ink, sw: 2.5, t0: ev.stamp + .1, t1: ev.stamp + .35});
    T.fade(text(sg, 0, -46, 'PREGUNTA', {font: F.mono, size: 28, weight: 500, track: .12, color: C.ink, anchor: 'middle', opacity: 0}), ev.stamp + .15, .12);
    T.fade(text(sg, 0, 80, p.roman, {font: F.head, size: 124, color: C.ink, anchor: 'middle', opacity: 0}), ev.stamp + .12, .15);
    T.shape(sg, 'M-64 -28H64', {stroke: C.ink, sw: HAIR, sop: .7, t0: ev.stamp + .2, t1: ev.stamp + .4});
    const sparks = [[-150, -120, 24], [150, -90, 18]].map(([x, y, r], i) => ({n: g.append('path').attr('d', sp4(r)).attr('fill', C.surface).attr('opacity', 0), x, y, i}));
    return {sc: 1.55, anchor: [540, 900], tick: t => {
      const k = POP(span(t, ev.stamp - .05, .3), 1.8); put(sg, 0, 0, .55 + .45 * clamp(k, 0, 1.4)); sg.attr('opacity', clamp(k * 3));
      sparks.forEach(({n, x, y, i}) => { const q = POP(span(t, ev.stamp + .3 + i * .08, .3), 1.6); put(n, x, y, Math.max(0, q)); n.attr('opacity', clamp(q * 2)); });
    }};
  },
  // "do I do this every week?": a wall calendar, the same weekday marked in every row
  q1b(T, g, ev) {
    const X = i => -126 + i * 42, Y = r => -40 + r * 44;
    T.shape(g, rrD(-165, -130, 330, 262, 22), {fill: C.surface, reg: REG, t0: .05, t1: .4, f0: .25});
    T.shape(g, `M-165 -74V-108A22 22 0 0 1 -143 -130H143A22 22 0 0 1 165 -108V-74Z`, {fill: C.wine, stroke: null, t0: .2, f0: .25, fd: .2});
    [-72, 72].forEach((x, i) => T.shape(g, rrD(x - 8, -150, 16, 40, 8), {fill: C.stone, reg: [2, 3], t0: .15 + i * .04, t1: .35 + i * .04, f0: .3}));
    let d = ''; for (let r = 0; r < 5; r++) d += `M-147 ${Y(r) - 22}H147`; for (let c = 0; c < 8; c++) d += `M${-147 + c * 42} -66V110`;
    T.shape(g, d, {stroke: C.ink, sw: HAIR, sop: .35, t0: .25, t1: .6});
    'LMMJVSD'.split('').forEach((ch, i) => T.fade(text(g, X(i), -90, ch, {font: F.mono, size: 28, weight: 500, color: C.surface, anchor: 'middle', opacity: 0}), .3 + i * .02, .12));
    const marks = []; for (let r = 0; r < 4; r++) { const t0 = ev.d0 + r * ev.step, n = g.append('g'); marks.push({n, t0, y: Y(r)}); T.shape(n, circD(0, 0, 16), {fill: C.accent, reg: [2, 3], t0, t1: t0 + .12, f0: t0, fd: .1}); }
    T.shape(g, `M${X(0)} ${Y(0)}V${Y(3)}`, {stroke: C.accent, sw: 4, t0: ev.d0 + 3 * ev.step + .1, t1: ev.d0 + 3 * ev.step + .4});
    return {sc: 2.0, anchor: [540 + X(0) * 2, 960 + Y(0) * 2], tick: t => marks.forEach(({n, t0, y}) => put(n, X(0), y, Math.max(0, POP(span(t, t0, .28), 1.8))))};
  },
  // "are the steps always the same?": two identical rows of numbered steps, an equals sign between
  q2b(T, g, ev) {
    const xs = [-140, 0, 140], rows = [-92, 92];
    rows.forEach((y, ri) => {
      const base = ri ? ev.again : ev.steps;
      xs.forEach((x, i) => { const t0 = base + i * .09; T.shape(g, circD(x, y, 42), {fill: C.stone, reg: REG, t0, t1: t0 + .2, f0: t0 + .1});
        T.fade(text(g, x, y + 19, String(i + 1), {font: F.head, size: 56, color: C.ink, anchor: 'middle', opacity: 0}), t0 + .12, .1);
        if (i < 2) T.shape(g, arrowD(x + 52, xs[i + 1] - 52, y), {stroke: C.surface, sw: 3, t0: t0 + .12, t1: t0 + .3}); });
      if (ri) T.hatch(g, circD(xs[0], y, 42), [xs[0] - 44, y - 44, xs[0] + 44, y + 44], {gap: 9, t0: base + .3, t1: base + .5, color: C.ink, op: .4});
    });
    T.shape(g, `M-40 -10H40M-40 12H40`, {stroke: C.accent, sw: 9, t0: ev.same, t1: ev.same + .2});
    xs.forEach((x, i) => T.shape(g, `M${x} -48V-26M${x} 26V48`, {stroke: C.surface, sw: HAIR + .5, sop: .7, t0: ev.same + .05 + i * .05, t1: ev.same + .2 + i * .05}));
    return {sc: 1.9, anchor: [540 - 140 * 1.9, 960 - 92 * 1.9], tick() {}};
  },
  // "would a mistake be easy to spot?": a row of checked tiles, one wrong, a magnifier lands on it
  q3b(T, g, ev) {
    const xs = [-176, -88, 0, 88, 176], bad = 3, lens = g.append('g');
    xs.forEach((x, i) => { const t0 = .05 + i * .06; if (i === bad) return;
      T.shape(g, rrD(x - 34, -62, 68, 92, 12), {fill: C.surface, reg: REG, t0, t1: t0 + .2, f0: t0 + .12});
      T.shape(g, tickD(x, -16, .8), {stroke: C.ink, sw: 4, t0: t0 + .15, t1: t0 + .3}); });
    const wr = g.append('g'); T.shape(wr, rrD(-34, -62, 68, 92, 12), {fill: C.surface, reg: REG, t0: .3, t1: .45, f0: .35});
    T.shape(wr, rrD(-34, -62, 68, 92, 12), {fill: C.alert, reg: REG, t0: ev.mis, t1: ev.mis + .2, f0: ev.mis + .05, fd: .12});
    T.shape(wr, crossD(0, -16, .85), {stroke: C.surface, sw: 5, t0: ev.mis + .1, t1: ev.mis + .3});
    T.shape(lens, circD(0, 0, 58), {fill: C.surface, fop: .14, stroke: C.accent, sw: 8, t0: ev.sweep - .1, t1: ev.sweep + .2, f0: ev.sweep, fd: .15});
    T.shape(lens, `M41 41L96 96`, {stroke: C.accent, sw: 17, t0: ev.sweep - .05, t1: ev.sweep + .25});
    const xA = xs[0], xB = xs[bad];
    return {sc: 1.95, anchor: [540 + xs[0] * 1.95, 960 - 16 * 1.95], tick: t => { const e = MAIN(span(t, ev.sweep, ev.land - ev.sweep)), x = xA + (xB - xA) * e, s = 1 + .08 * sn(Math.PI * clamp((t - ev.land) / .3)) * (t > ev.land ? 1 : 0);
      put(wr, xs[bad], 0, 1, 7 * ease(span(t, ev.mis, .25))); put(lens, x, -16, s); lens.attr('opacity', clamp((t - (ev.sweep - .1)) * 8)); }};
  },
  // "Three yeses": three boxes, each ticked in gold, a brace under them
  yeses(T, g, ev) {
    const xs = [-130, 0, 130];
    xs.forEach((x, i) => { const t0 = .05 + i * .06; T.shape(g, rrD(x - 52, -62, 104, 104, 22), {fill: C.surface, reg: REG, t0, t1: t0 + .22, f0: t0 + .12});
      T.shape(g, tickD(x, -12, 1.5), {stroke: C.accent, sw: 15, t0: ev.t0 + i * .1, t1: ev.t0 + i * .1 + .16}); });
    T.shape(g, `M-170 76Q-170 100 -142 100H-24Q0 100 0 124Q0 100 24 100H142Q170 100 170 76`, {stroke: C.surface, sw: 3.5, t0: ev.t0 + .35, t1: ev.t0 + .62});
    const star = g.append('path').attr('d', sp4(22)).attr('fill', C.surface).attr('opacity', 0);
    return {sc: 1.9, anchor: [540 - 130 * 1.9, 960 - 12 * 1.9], tick: t => { const k = POP(span(t, ev.t0 + .55, .3), 1.6); put(star, 0, 136, Math.max(0, k)); star.attr('opacity', clamp(k * 2)); }};
  },
  // "means automate it.": a toggle that switches on and starts a cog
  auto(T, g, ev) {
    const cog = g.append('g').attr('transform', 'translate(0 -112)'), ci = cog.append('g'), d = gearD(10, 82, 62);
    T.shape(ci, d, {fill: C.stone, reg: REG, t0: .05, t1: .4, f0: .25});
    T.shape(ci, circD(0, 0, 34), {stroke: C.ink, sw: 2.5, t0: .25, t1: .45});
    T.shape(ci, circD(0, 0, 12), {fill: C.accent, reg: REG, t0: .4, t1: .55, f0: .45, fd: .12});
    T.shape(g, rrD(-130, 36, 260, 120, 60), {fill: C.stone, reg: REG, t0: .12, t1: .45, f0: .3});
    const on = T.shape(g, rrD(-130, 36, 260, 120, 60), {fill: C.accent, reg: REG, stroke: null, t0: ev.on, t1: ev.on + .1, f0: ev.on, fd: .2}), knob = g.append('g');
    T.shape(knob, circD(0, 0, 46), {fill: C.surface, reg: REG, t0: .25, t1: .5, f0: .4});
    T.shape(knob, circD(0, 0, 26), {stroke: C.ink, sw: 2, sop: .5, t0: .45, t1: .6});
    T.fade(text(g, -48, 106, 'SÍ', {font: F.mono, size: 28, weight: 500, color: C.ink, anchor: 'middle', opacity: 0}), ev.on + .2, .15);
    return {sc: 1.8, anchor: [540, 960 - 112 * 1.8], tick: t => { const q = MAIN(span(t, ev.on, .3)); put(knob, -70 + 140 * q, 96, 1); spin(ci, 0, 0, ease(span(t, ev.on + .2, .4)) * 120 * (t - ev.on - .2 > 0 ? t - ev.on - .2 + .3 : .3)); }};
  },
  // "Anything else,": a traffic light, the red lamp lights
  else(T, g, ev) {
    T.shape(g, rrD(-76, -184, 152, 368, 44), {fill: C.wine, reg: REG, t0: .05, t1: .4, f0: .25});
    [-104, 0, 104].forEach((y, i) => { const lit = i === 0;
      T.shape(g, circD(0, y, 42), {fill: C.deep, stroke: C.line, sw: 2.5, t0: .15 + i * .06, t1: .38 + i * .06, f0: .3 + i * .06});
      if (lit) T.shape(g, circD(0, y, 42), {fill: C.alert, reg: [3, 4], t0: ev.red, t1: ev.red + .15, f0: ev.red, fd: .12}); });
    T.hatch(g, circD(0, -104, 42), [-44, -148, 44, -60], {gap: 8, t0: ev.red + .1, t1: ev.red + .35, color: C.ink, op: .45});
    let rays = ''; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; rays += `M${(cs(a) * 62).toFixed(1)} ${(-104 + sn(a) * 62).toFixed(1)}L${(cs(a) * 84).toFixed(1)} ${(-104 + sn(a) * 84).toFixed(1)}`; }
    T.shape(g, rays, {stroke: C.alert, sw: 4, t0: ev.red + .1, t1: ev.red + .3});
    return {sc: 1.7, anchor: [540, 960 - 104 * 1.7], tick() {}};
  },
  // "keep doing it by hand.": a pencil writing on a ruled sheet
  hand(T, g, ev) {
    T.shape(g, rrD(-175, -160, 350, 320, 20), {fill: C.surface, reg: REG, t0: .05, t1: .4, f0: .25});
    const ys = [-84, -8, 68], segs = ys.map((y, i) => ({y, t0: ev.w0 + i * ev.step, dur: ev.step * .9}));
    ys.forEach((y, i) => { T.shape(g, rrD(-142, y - 20, 40, 40, 10), {stroke: C.ink, sw: 2.5, t0: .15 + i * .06, t1: .35 + i * .06});
      T.shape(g, `M-80 ${y + 24}H140`, {stroke: C.ink, sw: HAIR, sop: .4, t0: .25 + i * .06, t1: .45 + i * .06}); });
    const wave = (s, q) => { const x = -76 + 200 * q; return [x, s.y + 2 - 12 * sn(q * 17) * (1 - .3 * q)]; };
    segs.forEach(s => { let d = ''; for (let k = 0; k <= 40; k++) { const [x, y] = wave(s, k / 40); d += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); } T.shape(g, d, {stroke: C.ink, sw: 4, t0: s.t0, t1: s.t0 + s.dur}); });
    const pen = g.append('g'), pn = pen.append('g').attr('transform', 'rotate(32)');
    T.shape(pn, `M0 0L-9 -30L9 -30Z`, {fill: C.stone, t0: .1, t1: .3, f0: .2, fd: .15});
    T.shape(pn, rrD(-9, -150, 18, 120, 3), {fill: C.accent, reg: [2, 3], t0: .1, t1: .35, f0: .2});
    T.shape(pn, rrD(-9, -176, 18, 26, 6), {fill: C.rose, reg: [2, 3], t0: .15, t1: .35, f0: .25});
    const tip = t => { let pos = wave(segs[0], 0); segs.forEach((s, i) => { const a = wave(s, 0), b = wave(s, 1), q = MAIN(span(t, s.t0, s.dur));
      if (t >= s.t0) pos = q < 1 || t < s.t0 + s.dur + .001 ? wave(s, q) : b;
      const nx = segs[i + 1]; if (nx && t > s.t0 + s.dur) { const m = ease(span(t, s.t0 + s.dur, nx.t0 - s.t0 - s.dur)); pos = [b[0] + (wave(nx, 0)[0] - b[0]) * m, b[1] + (wave(nx, 0)[1] - b[1]) * m]; } }); return pos; };
    return {sc: 1.85, anchor: [540 + wave(segs[0], 0)[0] * 1.85, 960 + wave(segs[0], 0)[1] * 1.85], tick: t => { const [x, y] = tip(t); put(pen, x, y, 1); pen.attr('opacity', clamp((t - .1) * 6)); }};
  },
  // "Start with the boring task": a stack of ruled forms, a flag planted on it
  start(T, g, ev) {
    [[-22, 18, C.fog], [-11, 9, C.stone]].forEach(([dx, dy, col], i) => T.shape(g, rrD(-120 + dx, -140 + dy, 240, 300, 14), {fill: col, reg: REG, t0: .05 + i * .06, t1: .3 + i * .06, f0: .2 + i * .06}));
    T.shape(g, rrD(-120, -140, 240, 300, 14), {fill: C.surface, reg: REG, t0: .15, t1: .45, f0: .3});
    let d = ''; for (let r = 0; r < 8; r++) d += `M-92 ${-96 + r * 34}H92`; T.shape(g, d, {stroke: C.ink, sw: 2.5, sop: .6, t0: ev.rows, t1: ev.rows + .4});
    T.shape(g, `M-48 -120V150`, {stroke: C.rose, sw: 2, sop: .8, t0: ev.rows + .05, t1: ev.rows + .35});
    const fl = g.append('g'); T.shape(fl, `M0 0V-112`, {stroke: C.surface, sw: 5, t0: ev.flag, t1: ev.flag + .15});
    T.shape(fl, `M0 -112L84 -86L0 -60Z`, {fill: C.accent, reg: REG, t0: ev.flag + .08, t1: ev.flag + .25, f0: ev.flag + .12});
    const zs = [[-150, -150, 44], [-176, -206, 36], [-134, -250, 30]].map(([x, y, s], i) => ({n: text(g, 0, 0, 'z', {font: F.italic, size: s, color: C.rose, anchor: 'middle', opacity: 0}), x, y, i}));
    return {sc: 1.5, anchor: [540, 900], tick: t => { const q = POP(span(t, ev.flag, .3), 1.4); put(fl, 78, -136 - (1 - Math.min(1, q)) * 50, 1); fl.attr('opacity', clamp(q * 3));
      zs.forEach(({n, x, y, i}) => { const k = ease(span(t, ev.zzz + i * .12, .35)); n.attr('opacity', (k * (1 - ease(span(t, ev.zzz + .9, .3)))).toFixed(3)).attr('transform', `translate(${x} ${(y - 26 * k).toFixed(1)})`); }); }};
  },
  // "you hate.": a heart that splits down a jagged crack
  hate(T, g, ev) {
    const heart = 'M0 100C-170 -10 -118 -128 -50 -112C-22 -106 -6 -86 0 -62C6 -86 22 -106 50 -112C118 -128 170 -10 0 100Z', zz = [[0, -62], [16, -30], [-14, 2], [14, 32], [-8, 62], [0, 100]];
    const cut = s => 'M' + zz.map(([x, y]) => `${x} ${y}`).join('L') + `L${300 * s} 100L${300 * s} -200L0 -200Z`;
    const hv = [-1, 1].map(s => { const h = g.append('g'), cl = T.clip(cut(s));
      T.shape(h, heart, {fill: C.rose, reg: REG, clip: cl, t0: .05, t1: .35, f0: .2});
      T.hatch(h, heart, [-170, -130, 170, 110], {gap: 9, t0: .25, t1: .5, color: C.ink, op: .35});
      return h; });
    const crack = T.shape(g, 'M' + zz.map(([x, y]) => `${x} ${y}`).join('L'), {stroke: C.alert, sw: 6, t0: ev.crack, t1: ev.crack + .15});
    return {sc: 2.0, anchor: [540, 960 - 70 * 2], tick: t => { const e = MAIN(span(t, ev.hate, .35)); hv.forEach((h, i) => { const s = i ? 1 : -1; crack.g.attr('opacity', 1 - clamp(e * 4)); h.attr('transform', `translate(${(s * 26 * e).toFixed(1)} ${(8 * e).toFixed(1)}) rotate(${(s * 7 * e).toFixed(2)} ${s * 30} 90)`); }); }};
  },
};

const RAIL = [['P1 SEMANAL'], ['P2 IGUAL'], ['P3 FÁCIL']], ST = {idle: [0, 0, 0], ask: [1, 0, 0], yes: [0, 1, 0], no: [0, 0, 1]}, RAIL_Y = 1394, RW = 276, RH = 66, RG = 20, RX = 72;

function rail(st, parent, p) {
  const g = parent.append('g'), boxes = RAIL.map(([lab], i) => { const x = RX + i * (RW + RG), n = g.append('g');
    const base = n.append('path').attr('d', rrD(x, RAIL_Y, RW, RH, 22)).attr('fill', C.deep).attr('fill-opacity', .45).attr('stroke', C.rose).attr('stroke-width', 2).attr('stroke-opacity', .75);
    const ask = n.append('path').attr('d', rrD(x, RAIL_Y, RW, RH, 22)).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 4);
    const yes = n.append('path').attr('d', rrD(x, RAIL_Y, RW, RH, 22)).attr('fill', C.accent);
    const no = n.append('path').attr('d', rrD(x, RAIL_Y, RW, RH, 22)).attr('fill', C.alert);
    const ty = RAIL_Y + 43, tc = text(n, x + 24, ty, lab, {font: F.mono, size: 28, weight: 500, track: .06, color: C.surface}), ti = text(n, x + 24, ty, lab, {font: F.mono, size: 28, weight: 500, track: .06, color: C.ink, opacity: 0});
    const tk = n.append('path').attr('d', tickD(x + RW - 42, RAIL_Y + 33, .8)).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 4.5).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
    const xx = n.append('path').attr('d', crossD(x + RW - 42, RAIL_Y + 33, .62)).attr('fill', 'none').attr('stroke', C.surface).attr('stroke-width', 4.5).attr('stroke-linecap', 'round');
    return {base, ask, yes, no, tc, ti, tk, xx}; });
  return {g, set(t) {
    boxes.forEach((b, i) => { const a = ST[p.rail.from[i]], z = ST[p.rail.to[i]], q = ease(span(t, p.rail.at[i], .25)), v = a.map((x, k) => x + (z[k] - x) * q);
      b.ask.attr('opacity', v[0].toFixed(3)); b.yes.attr('opacity', v[1].toFixed(3)); b.no.attr('opacity', v[2].toFixed(3)); b.ti.attr('opacity', v[1].toFixed(3)); b.tc.attr('opacity', (1 - v[1]).toFixed(3));
      b.tk.attr('opacity', v[1].toFixed(3)); b.xx.attr('opacity', v[2].toFixed(3)); });
    const q = p.railIn ? ease(span(t, .3, .4)) : 1, out = p.railFade ? ease(span(t, p.railFade, .35)) : 0; g.attr('opacity', (q * (1 - out)).toFixed(3)).attr('transform', `translate(0 ${((1 - q) * 18).toFixed(1)})`);
  }};
}

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, T = tool(el, {dur: p.dur}), g = T.obj, notes = T.st.root.append('g'), ev = {...p.ev}, B = (BEATS[p.beat] ?? BEATS.hooka)(T, g, ev, p), rl = rail(T.st, T.st.root, p);
  T.shape(notes, 'M436 1292H644', {stroke: C.line, sw: HAIR, t0: .3, t1: .6});
  T.fade(label(notes, 540, 1334, `FIG. ${String(p.n).padStart(2, '0')}`, {font: F.mono, size: 28, weight: 500, track: .22, caps: false, anchor: 'middle', color: C.rose, opacity: 0}), .45, .25);
  return {seek(t) {
    T.apply(t); rl.set(t);
    const enter = ease(span(t, 0, .3)), out = ease(span(t, p.dur - .12, .12)), sc = B.sc ?? 1.5;
    put(g, 540, 960 + (1 - enter) * 14, sc * (.96 + .04 * enter)); g.attr('opacity', (clamp(enter * 2.5) * (1 - out)).toFixed(3)); notes.attr('opacity', (1 - out).toFixed(3));
    B.tick?.(t);
  }};
}
