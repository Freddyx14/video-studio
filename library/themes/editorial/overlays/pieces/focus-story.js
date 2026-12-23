import {C, F, stage, text, span, clamp, ease, RISE, POP, MAIN, FALL, measure, hash} from '../../kit.js';
import {rr, pathD, xf, ring, burst, twinkle, draw, lerp, sparkD, TAU} from './_dense.js';

// One continuous full-screen scene for a whole script ("one task that moves everything"). The scene is a pure function of the STORY clock
// T = props.base + t, so every shot that mounts it at its own start shows the same picture: the cuts between shots are invisible and the
// ground (gradient, pools, grid) never restarts. One persistent ground, one headline slot, one hero object that changes shape:
//   a to-do list of six identical rows  >  a scan lands on one row, it grows  >  it stands alone  >  it becomes a time block on a day grid
//   (a lock closes, guests join: a meeting)  >  a compass whose needle settles on the star (busy bars fall away)  >  a ball that climbs five steps
//   >  it flies back as a finished row; the other rows return heavy and float up lighter  >  the page lifts away, tomorrow's list arrives, one row is picked.
// Event times (seconds on the story clock) come from the narration words (props.ev, written by build-storyboard.mjs).
export const meta = {duration: 4, live: true};
export const defaults = {base: 0, ev: {
  find: .13, pick: 1.19, moves: 1.5, just: 3.6, window: 4.5, protect: 5.2, meet: 5.9, compass: 6.5, heading: 7.3, busy: 8.6, steps: 9.3, right: 10.5, fast: 11.9,
  finish: 12.2, rest: 13.8, lighter: 14.4, tomorrow: 16.2, pickAgain: 17.0, again: 17.4, same: 3, problem: 2.4, every: 2.8, dur: 18}};

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, q) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * clamp(q)).toString(16).padStart(2, '0')).join('');
const mixS = (a, b, q) => ({x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q), w: lerp(a.w, b.w, q), h: lerp(a.h, b.h, q), rad: lerp(a.rad, b.rad, q), fill: mixHex(a.fill, b.fill, q)});
const LABELS_A = ['Responder correos', 'Comprar vuelos', 'Enviar propuesta', 'Ordenar la mesa', 'Ajustar láminas', 'Pagar facturas'];
const LABELS_B = ['Leer mensajes', 'Renovar el plan', 'Hacer el esquema', 'Vaciar correo', 'Planear lanzamiento', 'Pagar facturas'];
const HERO = 2, HERO_B = 4, CX = 540;
const rowPos = i => ({x: 140, y: 580 + i * 134, w: 800, h: 112, rad: 36});
const restPos = k => ({x: 140, y: 790 + k * 118, w: 800, h: 100, rad: 34});
const GRID_Y = k => 650 + k * 130;
const STEP = i => ({x: 120 + i * 168, top: 1400 - (i + 1) * 120});

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, E = {...defaults.ev, ...(props.ev ?? {})}, id = st.uid('fs');
  // ---- the ground (absolute clock, shared by every shot) ----
  const grad = st.defs.append('linearGradient').attr('id', `${id}-bg`).attr('gradientUnits', 'userSpaceOnUse').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1920);
  [[0, C.deep], [.5, C.wine], [.8, C.ink], [1, C.deep]].forEach(([o, c]) => grad.append('stop').attr('offset', o).attr('stop-color', c));
  const pool = (n, color, op) => { const r = st.defs.append('radialGradient').attr('id', `${id}-${n}`); r.append('stop').attr('offset', 0).attr('stop-color', color).attr('stop-opacity', op); r.append('stop').attr('offset', 1).attr('stop-color', color).attr('stop-opacity', 0); };
  pool('p1', C.umber, .75); pool('p2', C.rose, .22); pool('p3', C.accent, .15);
  const field = st.root.append('g'); field.append('rect').attr('width', 1080).attr('height', 1920).attr('fill', `url(#${id}-bg)`);
  const blobs = [['p1', 900], ['p2', 620], ['p3', 520]].map(([n, r]) => field.append('circle').attr('r', r).attr('fill', `url(#${id}-${n})`));
  let gd = ''; for (let i = -1; i < 14; i++) gd += `M${i * 90} -90V2010`; for (let j = -1; j < 24; j++) gd += `M-90 ${j * 90}H1170`;
  const grid = pathD(field, gd, {stroke: C.surface, sw: 1.2, op: .05}), g = st.root.append('g');

  // ---- running head (mono folio + hairline) ----
  const heads = [[0, "LISTA DE HOY"], [E.find, 'ENCUÉNTRALA'], [E.just, 'SOLO UNA'], [E.window, 'DALE UN ESPACIO'], [E.compass, 'REVISA EL RUMBO'], [E.steps, 'PASOS CORTOS'], [E.finish, 'TERMINADO'], [E.tomorrow, 'MAÑANA']];
  const headTxt = text(g, 72, 288, '', {font: F.mono, size: 28, weight: 500, track: .06, color: C.rose}), numTxt = text(g, 1008, 288, '', {font: F.mono, size: 28, weight: 500, track: .06, color: C.rose, anchor: 'end'});
  const headRule = pathD(g, 'M72 312H1008', {stroke: C.rose, sw: 2, op: .6});

  // ---- the headline slot ----
  const fitW = (s, font, w, max) => Math.min(max, 100 * w / measure(s, 100, {font}));
  const SLOT_Y = 480, words = [
    [.08, [['tu', C.surface, F.head], ['lista', C.rose, F.italic]]],
    [E.notAt ?? 1.2, [['no es el', C.surface, F.head], ['problema.', C.accent, F.italic]]],
    [E.every, [['cada', C.surface, F.head], ['tarea.', C.accent, F.italic]]],
    [E.same, [['mismo', C.surface, F.head], ['tamaño.', C.accent, F.italic]]],
    [E.find + .66, [['busca', C.surface, F.head], ['la clave', C.accent, F.italic]]],
    [E.just, [['solo', C.surface, F.head], ['una.', C.accent, F.italic]]],
    [E.window, [['un', C.surface, F.head], ['espacio.', C.accent, F.italic]]],
    [E.protect + .75, [['como una', C.surface, F.head], ['reunión.', C.accent, F.italic]]],
    [E.compass, [['tu', C.surface, F.head], ['rumbo.', C.accent, F.italic]]],
    [E.steps, [['pasos', C.surface, F.head], ['cortos.', C.accent, F.italic]]],
    [E.fast - .35, [['suman', C.surface, F.head], ['rápido.', C.accent, F.italic]]],
    [E.finish, [['termina', C.surface, F.head], ['una.', C.accent, F.italic]]],
    [E.rest + .3, [['el resto,', C.surface, F.head], ['más fácil.', C.accent, F.italic]]],
    [E.tomorrow, [['mañana', C.surface, F.head], ['.', C.accent, F.italic]]],
    [E.pickAgain - .1, [['elige', C.surface, F.head], ['otra vez.', C.accent, F.italic]]]].map(([at, parts], i, a) => {
    const joined = parts.map(q => q[0]).join(' '), size = fitW(joined, F.head, 880, 196), gap = size * .16, ws = parts.map(([s, , f]) => measure(s, size, {font: f})), tot = ws.reduce((x, y) => x + y, 0) + gap * (parts.length - 1);
    let x = CX - tot / 2; const gg = g.append('g'), nodes = parts.map(([s, col, f], j) => { const n = text(gg, x, SLOT_Y, s, {font: f, size, color: col}), cx = x + ws[j] / 2; x += ws[j] + gap; return {n, cx}; });
    const ul = pathD(gg, `M${(CX - tot / 2).toFixed(1)} ${SLOT_Y + 34}H${(CX + tot / 2).toFixed(1)}`, {stroke: C.accent, sw: 4, op: .85});
    return {gg, nodes, ul, len: tot, size, at, out: i + 1 < a.length ? a[i + 1][0] : 99, accentX: nodes.at(-1).cx}; });

  const slotSp = twinkle(g, C.glow);
  // ---- the day grid (window beat) ----
  const dayG = g.append('g'), dayLines = [], dayLbl = [];
  ['9', '10', '11', '12', '1', '2'].forEach((s, k) => { dayLines.push(pathD(dayG, `M140 ${GRID_Y(k)}H940`, {stroke: C.rose, sw: 2, op: .5})); dayLbl.push(text(dayG, 140, GRID_Y(k) - 12, s, {font: F.mono, size: 28, color: C.rose})); });

  // ---- rows (set A: today, set B: tomorrow) ----
  const mkRow = (parent, label) => {
    const rg = parent.append('g'), body = rr(rg, 0, 0, 10, 10, 10, C.wine), edge = rr(rg, .75, .75, 8, 8, 10, 'none', {stroke: C.surface, sw: 1.5, so: .3}), inner = rg.append('g');
    const box = rr(inner, 0, 0, 44, 44, 13, 'none', {stroke: C.surface, sw: 3}), tickG = inner.append('g'), tick = pathD(tickG, 'M10 23L19 32L35 12', {stroke: C.accent, sw: 6}), tx = text(inner, 104, 0, label, {font: F.sans, size: 34, weight: 500, color: C.surface});
    return {rg, body, edge, inner, box, tickG, tick, tx};
  };
  const place = (r, s) => {
    const sc = s.sc ?? 1, cx = s.x + s.w / 2, cy = s.y + s.h / 2;
    r.rg.attr('transform', `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${(s.rot ?? 0).toFixed(2)}) scale(${sc.toFixed(4)}) translate(${(-s.w / 2).toFixed(1)} ${(-s.h / 2).toFixed(1)})`).attr('opacity', clamp(s.op ?? 1).toFixed(3));
    r.body.attr('width', s.w).attr('height', s.h).attr('rx', s.rad).attr('fill', s.fill).attr('fill-opacity', (s.fop ?? 1).toFixed(3));
    r.edge.attr('width', s.w - 1.5).attr('height', s.h - 1.5).attr('rx', Math.max(0, s.rad - .75)).attr('stroke', s.edgeC ?? C.surface).attr('stroke-opacity', (s.eo ?? .3).toFixed(3)).attr('stroke-width', s.ew ?? 1.5);
    const by = s.h / 2 - 22, ink = s.textC ?? C.surface;
    r.box.attr('x', 34).attr('y', by).attr('stroke', s.boxC ?? ink); r.tickG.attr('transform', `translate(34 ${by.toFixed(1)})`); r.tx.attr('y', s.h / 2 + 12).attr('fill', ink);
    r.inner.attr('opacity', clamp(s.content ?? 1).toFixed(3));
  };
  const gA = g.append('g'), gB = g.append('g');
  const rowsA = LABELS_A.map(l => mkRow(gA, l)), rowsB = LABELS_B.map(l => mkRow(gB, l));

  // ---- hero extras: block, compass, stairs, ball, comet, scan bracket ----
  const scan = rr(g, 0, 0, 10, 10, 40, 'none', {stroke: C.surface, sw: 4}), comet = g.append('g'), cometTail = pathD(comet, 'M0 0', {stroke: C.accent, sw: 8, op: .55}), cometHead = comet.append('circle').attr('r', 13).attr('fill', C.glow);
  const ruler = pathD(g, 'M104 580V1362', {stroke: C.surface, sw: 2, op: .55}), rulerTicks = pathD(g, Array.from({length: 12}, (_, i) => `M92 ${580 + Math.floor(i / 2) * 134 + (i % 2) * 112}H116`).join(''), {stroke: C.surface, sw: 2, op: .6});
  const stairs = g.append('g'), steps = Array.from({length: 5}, (_, i) => { const n = stairs.append('g'), s = STEP(i); rr(n, 0, 0, 164, 1400 - s.top, 26, i === 4 ? C.umber : C.wine); rr(n, .75, .75, 162.5, 1400 - s.top - 1.5, 25, 'none', {stroke: C.surface, sw: 1.5, so: .35}); return n; });
  const stairPath = pathD(stairs, 'M150 1170L905 665', {stroke: C.surface, sw: 5, op: .6}).attr('stroke-dasharray', '14 18'), stairHead = pathD(stairs, 'M870 668L905 665L890 697', {stroke: C.surface, sw: 5, op: .85});
  const block = g.append('g'), bLabel = text(block, 0, 0, 'ENFOQUE', {font: F.mono, size: 28, weight: 500, track: .06, color: C.ink}), bTitle = text(block, 0, 0, LABELS_A[HERO], {font: F.sans, size: 42, weight: 600, color: C.ink}), bBusy = text(block, 0, 0, 'OCUPADO', {font: F.mono, size: 28, weight: 500, track: .06, color: C.ink, anchor: 'end'});
  const lock = block.append('g'), lockBody = rr(lock, -26, 0, 52, 42, 11, C.ink), lockSh = pathD(lock, 'M-14 0V-12A14 14 0 0 1 14 -12V0', {stroke: C.ink, sw: 7}), guests = [C.surface, C.rose, C.line].map(c => block.append('circle').attr('r', 22).attr('fill', c).attr('stroke', C.ink).attr('stroke-width', 3));
  const comp = g.append('g'), ticks = pathD(comp, Array.from({length: 24}, (_, i) => { const a = i / 24 * TAU, r0 = i % 6 ? 176 : 164, r1 = 190; return `M${(Math.sin(a) * r0).toFixed(1)} ${(-Math.cos(a) * r0).toFixed(1)}L${(Math.sin(a) * r1).toFixed(1)} ${(-Math.cos(a) * r1).toFixed(1)}`; }).join(''), {stroke: C.ink, sw: 4}),
    star = comp.append('path').attr('d', sparkD(30)).attr('fill', C.accent), needle = comp.append('g');
  needle.append('path').attr('d', 'M0 -128L22 0L-22 0Z').attr('fill', C.accent); needle.append('path').attr('d', 'M0 128L22 0L-22 0Z').attr('fill', C.ink); needle.append('circle').attr('r', 14).attr('fill', C.ink);
  const busy = g.append('g'), busyLbl = text(busy, 180, 1222, 'OCUPADO', {font: F.mono, size: 28, weight: 500, track: .06, color: C.rose}), bars = Array.from({length: 9}, (_, i) => rr(busy, 180 + i * 80, 1390, 56, 20, 16, C.rose));
  const ringA = ring(g, C.accent, 6), ringB = ring(g, C.surface, 4), bu = burst(g, 12, C.accent, 5), sp = [0, 1, 2, 3].map(i => twinkle(g, i % 2 ? C.rose : C.glow));
  const rest = Array.from({length: 5}, (_, k) => twinkle(g, k % 2 ? C.surface : C.glow));

  // more motion: equal-size chips, row dots, clock, badge, ball trail, extra rings and bursts, second scan
  const eqs = Array.from({length: 6}, (_, i) => { const n = g.append('g'); rr(n, -28, -22, 56, 44, 14, C.surface); text(n, 0, 10, '=', {font: F.mono, size: 30, weight: 500, color: C.ink, anchor: 'middle'}); return n; });
  const scan2 = rr(g, 0, 0, 10, 10, 40, 'none', {stroke: C.surface, sw: 4}), scanSp = twinkle(g, C.glow), scanSp2 = twinkle(g, C.glow);
  const badge = g.append('g'); badge.append('circle').attr('r', 46).attr('fill', C.accent); text(badge, 0, 20, '1', {font: F.grot, weight: 900, size: 58, color: C.ink, anchor: 'middle'}); const badgeRing = ring(g, C.accent, 5);
  const clock = g.append('g'); clock.append('circle').attr('r', 38).attr('fill', 'none').attr('stroke', C.surface).attr('stroke-width', 4); const hand = pathD(clock, 'M0 0V-26', {stroke: C.accent, sw: 5}), hand2 = pathD(clock, 'M0 0V-16', {stroke: C.surface, sw: 5});
  const trail = Array.from({length: 6}, (_, k) => g.append('circle').attr('fill', C.accent).attr('r', 40 - k * 5)), ringC = ring(g, C.surface, 5), ringD = ring(g, C.accent, 6), ringE = ring(g, C.accent, 5), bu2 = burst(g, 14, C.accent, 5), bu3 = burst(g, 10, C.surface, 4);
  const bounce = x => x > 0 ? Math.exp(-7 * x) * Math.sin(x * 26) * .075 : 0, jolt = x => x > 0 ? Math.exp(-9 * x) * Math.sin(x * 70) : 0;
  const ballPos = T => {
    const u = T - E.right, s0 = STEP(0), c = i => ({x: STEP(i).x + 82, y: STEP(i).top - 46});
    if (u <= 0) return c(0); const k = Math.min(4, Math.floor(u / .4)); if (k >= 4 || u >= 1.6) return c(4);
    const q = clamp((u - k * .4) / .36), a = c(k), b = c(k + 1), m = MAIN(q); return {x: lerp(a.x, b.x, m), y: lerp(a.y, b.y, m) - 96 * Math.sin(Math.PI * q)};
  };

  return {seek(t) {
    const T = p.base + t, D = E.dur;
    // ground
    blobs[0].attr('cx', 540 + Math.sin(T * .52) * 300).attr('cy', 520 + Math.cos(T * .39) * 260); blobs[1].attr('cx', 860 + Math.sin(T * .46 + 2) * 240).attr('cy', 1250 + Math.cos(T * .6) * 300);
    blobs[2].attr('cx', 200 + Math.sin(T * .22 + 4) * 200).attr('cy', 900 + Math.cos(T * .29 + 1) * 380); grid.attr('transform', `translate(${((T * 16) % 90).toFixed(1)} ${((T * 22) % 90).toFixed(1)})`);
    field.attr('opacity', 1);
    // running head
    let hd = heads[0][1], hn = 1; heads.forEach(([at, s], i) => { if (T >= at) { hd = s; hn = i + 1; } }); headTxt.text(hd); numTxt.text(`0${hn} / 0${heads.length}`);
    draw(headRule, ease(span(T, 0, .8)), 936).attr('opacity', .6);
    // slot
    words.forEach(w => { const q = ease(span(T, w.out, .22)); w.gg.attr('opacity', (1 - clamp(q * 1.4)).toFixed(3)); w.nodes.forEach((o, j) => { const pin = POP(span(T, w.at + j * .08, .34), 1.6), y = (1 - pin) * w.size * .85 - q * w.size * .7, sc = .82 + .18 * clamp(pin, 0, 1.2); o.n.attr('opacity', clamp(pin * 2.5).toFixed(3)).attr('transform', `translate(${o.cx.toFixed(1)} ${(SLOT_Y + y).toFixed(1)}) scale(${sc.toFixed(3)}) translate(${(-o.cx).toFixed(1)} ${-SLOT_Y})`); }); });
    words.forEach(w => draw(w.ul, ease(span(T, w.at + .28, .28)), w.len));
    const aw = [...words].reverse().find(w => T >= w.at); if (aw) slotSp.set(span(T, aw.at + .2, .55), aw.accentX, SLOT_Y - 150, 1.1, 10);

    // ---- hero chain ----
    const S0 = {...rowPos(HERO), fill: C.wine}, S1 = {x: 110, y: rowPos(HERO).y - 28, w: 860, h: 168, rad: 46, fill: C.surface}, S2 = {x: 140, y: 860, w: 800, h: 190, rad: 50, fill: C.surface};
    const S3 = {x: 300, y: GRID_Y(1) + 2, w: 640, h: 260, rad: 40, fill: C.accent}, S5 = {x: CX - 220, y: 740, w: 440, h: 440, rad: 220, fill: C.surface};
    const bp = ballPos(T), S6 = {x: bp.x - 46, y: bp.y - 46, w: 92, h: 92, rad: 46, fill: C.accent}, S7 = {x: 140, y: 590, w: 800, h: 130, rad: 40, fill: C.accent};
    const m1 = MAIN(span(T, E.moves, .5)), m2 = MAIN(span(T, E.just, .55)), m3 = MAIN(span(T, E.window, .6)), m5 = MAIN(span(T, E.compass, .6)), m6 = MAIN(span(T, E.steps, .55)), m7 = MAIN(span(T, E.finish, .7));
    let h = S0; h = mixS(h, S1, m1); h = mixS(h, S2, m2); h = mixS(h, S3, m3); h = mixS(h, S5, m5); h = mixS(h, S6, m6); h = mixS(h, S7, m7);
    const enter = i => POP(span(T, .02 + i * .06, .42), 1.5), bob = i => 3.5 * Math.sin(T * 2.6 + i * .9), tomorrow = ease(span(T, E.tomorrow, .55));
    const rowAlpha = T < E.window ? 1 - clamp(m3 * 3) : (T >= E.finish ? clamp((m7 - .55) * 2.2) : 0);
    const light = ease(span(T, E.lighter, .7)), same = span(T, E.same, 1.3);
    // hero row (set A)
    const hE = enter(HERO), heroDone = T >= E.finish;
    const heroText = heroDone ? C.ink : mixHex(C.surface, C.ink, m1);
    const heroBox = heroDone ? C.ink : mixHex(C.surface, C.ink, m1);
    const wpulse = (E.words ?? []).reduce((q, w0) => { const d = T - w0; return d > 0 && d < .4 ? q + .02 * Math.exp(-11 * d) : q; }, 0);   // the hero breathes on every spoken word
    const hb = 1 + wpulse + bounce(T - E.moves - .3) + bounce(T - E.just - .3) + bounce(T - E.window - .55) + bounce(T - E.protect - .4) + bounce(T - E.heading - .45) + bounce(T - E.finish - .7), wg = k0 => T < E.pick ? 2.2 * (jolt(T - E.notAt - k0) + jolt(T - E.problem - k0)) : 0, wig = wg(0), fl = i => Math.sin(Math.PI * clamp(span(T, E.every + .05 + i * .08, .3)));
    const pulse = T >= E.same && T < E.find ? 1 + .03 * Math.sin(Math.PI * clamp(span(T, E.same + .1 + HERO * .06, .35))) : 1;
    place(rowsA[HERO], {...h, y: h.y + (T < E.moves ? (1 - hE) * 60 + bob(HERO) : 0), op: (T < E.moves ? clamp(hE * 2) : 1) * (1 - tomorrow), rot: wig, sc: (T < E.just ? pulse * (1 + .045 * fl(HERO)) : 1) * hb, edgeC: C.accent, eo: Math.max(.3, m1 * (1 - m3)), ew: 1.5 + 4 * m1 * (1 - m3), textC: heroText, boxC: heroBox, content: rowAlpha});
    draw(rowsA[HERO].tick, T >= E.finish ? span(T, E.finish + .55, .35) : 0, 60); rowsA[HERO].tick.attr('stroke', C.ink);
    // other rows (set A)
    rowsA.forEach((r, i) => {
      if (i === HERO) return; const k = i < HERO ? i : i - 1, e = enter(i), base = rowPos(i), pu = T >= E.same && T < E.find ? 1 + .03 * Math.sin(Math.PI * clamp(span(T, E.same + .1 + i * .06, .35))) : 1;
      if (T < E.rest - .15) {
        const dim = ease(span(T, E.pick + .1, .3)), gq = span(T, E.just + .02 + k * .045, .42), dir = k % 2 ? 1 : -1;
        place(r, {...base, x: base.x + dir * FALL(gq) * 760, y: base.y + (1 - e) * 60 + bob(i) * (1 - clamp(gq * 3)), rot: dir * gq * 16 + wg(k * .03) * dir, op: clamp(e * 2) * (1 - .62 * dim) * (1 - clamp(gq * 1.25)) * (1 - tomorrow), sc: pu * (1 + .045 * fl(i)), fill: mixHex(C.wine, C.umber, fl(i)), edgeC: C.rose, eo: .3 + .5 * fl(i)}); draw(r.tick, 0, 60);
      } else {
        const rp = restPos(k), a = POP(span(T, E.rest - .15 + k * .06, .45), 1.4), fy = Math.sin(T * 2.1 + i) * 5 * light;
        place(r, {...rp, y: rp.y + (1 - a) * 90 - 34 * light + fy, rot: (k % 2 ? 1 : -1) * (7 * (1 - a) + 1.6 * light * Math.sin(T * 2 + i)), op: clamp(a * 2) * (1 - tomorrow), sc: 1 - .05 * light, fill: mixHex(C.wine, C.surface, light * .9), fop: lerp(1, .12, light), edgeC: C.surface, eo: lerp(.3, .55, light), textC: mixHex(C.surface, C.rose, light * .5)});
        draw(r.tick, 0, 60);
      }
    });
    gA.attr('transform', `translate(0 ${(-170 * tomorrow).toFixed(1)}) rotate(${(-7 * tomorrow).toFixed(2)} 540 900)`).attr('opacity', (1 - tomorrow).toFixed(3));
    // set B (tomorrow)
    const pa = ease(span(T, E.pickAgain, .5)), dimB = ease(span(T, E.pickAgain + .05, .35));
    rowsB.forEach((r, j) => {
      const e = POP(span(T, E.tomorrow + .22 + j * .06, .42), 1.5), base = rowPos(j), isH = j === HERO_B, sh = isH ? mixS({...base, fill: C.wine}, {x: 110, y: base.y - 28, w: 860, h: 168, rad: 46, fill: C.surface}, MAIN(pa)) : {...base, fill: C.wine};
      place(r, {...sh, y: sh.y + (1 - e) * 70 + (isH ? 0 : bob(j)), sc: isH ? 1 + bounce(T - E.pickAgain - .35) : 1, op: clamp(e * 2) * (isH ? 1 : 1 - .62 * dimB), edgeC: C.accent, eo: isH ? Math.max(.3, pa) : .3, ew: 1.5 + 4 * (isH ? pa : 0), textC: isH ? mixHex(C.surface, C.ink, pa) : C.surface, boxC: isH ? mixHex(C.surface, C.ink, pa) : C.surface});
      draw(r.tick, isH ? span(T, E.again, .35) : 0, 60); r.tick.attr('stroke', C.ink);
    });
    gB.attr('opacity', T >= E.tomorrow ? 1 : 0);

    // ---- ruler (same size) ----
    const rq = ease(span(T, E.same + .05, .8)), rOut = ease(span(T, E.pick, .3)); draw(ruler, rq, 790); draw(rulerTicks, rq, 400); ruler.attr('opacity', .55 * (1 - rOut)); rulerTicks.attr('opacity', .6 * (1 - rOut));
    eqs.forEach((n, i) => { const k = POP(span(T, E.same + .1 + i * .09, .32), 1.8); xf(n, 884, rowPos(i).y + 56, Math.max(0, k)); n.attr('opacity', (clamp(k * 2.5) * (1 - ease(span(T, E.pick - .05, .25)))).toFixed(3)); });
    // ---- scan bracket: row 0 > 4 > 1 > 5 > 2 ----
    const wp = [0, 4, 1, 5, HERO], sq = span(T, E.find, E.pick - E.find), seg = Math.min(3, Math.floor(sq * 4)), sl = MAIN(clamp(sq * 4 - seg)), ya = rowPos(wp[seg]).y, yb = rowPos(wp[seg + 1]).y, sy = lerp(ya, yb, sl);
    const so = clamp(span(T, E.find, .15) * 2) * (1 - ease(span(T, E.pick + .5, .3)));
    scan.attr('x', 126).attr('y', sy - 14).attr('width', 828).attr('height', 140).attr('rx', 50).attr('stroke', T >= E.pick ? C.accent : C.surface).attr('opacity', so.toFixed(3));
    scanSp.set(((T * 2.4) % 1) * (so > .1 ? 1 : 0), 958, sy + 30, 1, 0); scanSp2.set(((T * 2.4 + .5) % 1) * (so > .1 ? 1 : 0), 126, sy + 100, .9, 20);
    const wpB = [0, 5, 1, 3, HERO_B], sqB = span(T, E.tomorrow + .55, E.pickAgain - E.tomorrow - .55), segB = Math.min(3, Math.floor(sqB * 4)), slB = MAIN(clamp(sqB * 4 - segB)), syB = lerp(rowPos(wpB[segB]).y, rowPos(wpB[segB + 1]).y, slB), soB = clamp(span(T, E.tomorrow + .55, .12) * 2) * (1 - ease(span(T, E.pickAgain + .35, .25)));
    scan2.attr('x', 126).attr('y', syB - 14).attr('width', 828).attr('height', 140).attr('rx', 50).attr('stroke', T >= E.pickAgain ? C.accent : C.surface).attr('opacity', soB.toFixed(3));
    // comet: slot word > hero row (eye-lead)
    const cq = span(T, E.pick + .05, E.moves - E.pick - .02), ch = rowPos(HERO), cx0 = 700, cy0 = SLOT_Y - 70, ce = MAIN(cq), cxp = lerp(cx0, 540, ce), cyp = lerp(cy0, ch.y + 56, ce) + Math.sin(Math.PI * ce) * -50;
    comet.attr('opacity', (cq > 0 && cq < 1 ? 1 : 0)); cometHead.attr('cx', cxp).attr('cy', cyp); cometTail.attr('d', `M${lerp(cx0, cxp, 0).toFixed(1)} ${cy0}Q${(lerp(cx0, cxp, .5) + 30).toFixed(1)} ${(lerp(cy0, cyp, .5) - 60).toFixed(1)} ${cxp.toFixed(1)} ${cyp.toFixed(1)}`);
    // ---- day grid ----
    const da = ease(span(T, E.window - .1, .5)) * (1 - ease(span(T, E.compass, .4))); dayG.attr('opacity', da.toFixed(3));
    dayLines.forEach((l, k) => draw(l, ease(span(T, E.window - .05 + k * .06, .5)), 800)); dayLbl.forEach((l, k) => l.attr('opacity', ease(span(T, E.window + .05 + k * .06, .3))));
    const bq = POP(span(T, E.just + .22, .38), 1.9) * (1 - clamp(m3 * 3)); xf(badge, h.x + 18, h.y + 8, Math.max(0, bq)); badge.attr('opacity', clamp(bq * 2).toFixed(3)); badgeRing.set(span(T, E.just + .2, .6), h.x + 18, h.y + 8, 40, 150);
    const wa = T - E.window, cka = clamp(wa * 4) * (1 - ease(span(T, E.compass, .3))); xf(clock, 880, 596, POP(span(T, E.window, .35), 1.7)); clock.attr('opacity', cka.toFixed(3)); hand.attr('transform', `rotate(${(wa * 700 * Math.exp(-wa * .25)).toFixed(1)})`); hand2.attr('transform', `rotate(${(wa * 58).toFixed(1)})`);
    // ---- block content (time block + lock + guests) ----
    const ba = clamp((m3 - .5) * 2) * (1 - clamp(m5 * 3)); const shake = 9 * jolt(T - E.protect - .42); block.attr('opacity', ba.toFixed(3)).attr('transform', `translate(${(h.x + h.w / 2 + shake).toFixed(1)} ${(h.y + h.h / 2).toFixed(1)}) scale(${hb.toFixed(4)}) translate(${(-h.w / 2).toFixed(1)} ${(-h.h / 2).toFixed(1)})`);
    bLabel.attr('x', 36).attr('y', 58); bTitle.attr('x', 36).attr('y', 124); bBusy.attr('x', S3.w - 36).attr('y', S3.h - 36);
    const lq = MAIN(span(T, E.protect, .45)); xf(lock, S3.w - 80, 52, 1.05 * (1 + .9 * (1 - lq) * (1 - lq))); lockSh.attr('transform', `translate(0 ${((1 - lq) * -10).toFixed(1)}) rotate(${((1 - lq) * -28).toFixed(1)} 14 0)`);
    guests.forEach((c, i) => { const k = POP(span(T, E.meet + .1 * i, .4), 1.7); c.attr('cx', 56 + i * 40).attr('cy', S3.h - 50).attr('r', 22 * k).attr('opacity', clamp(k * 2)); });
    ringA.set(span(T, E.protect, .8), h.x + S3.w / 2, h.y + S3.h / 2, 120, 420); ringB.set(span(T, E.meet, .8), h.x + S3.w / 2, h.y + S3.h / 2, 120, 380); ringC.set(span(T, E.protect + .42, .7), h.x + S3.w / 2, h.y + S3.h / 2, 80, 300);
    // ---- compass ----
    const ca = clamp((m5 - .5) * 2) * (1 - clamp(m6 * 3)); comp.attr('opacity', ca.toFixed(3)); xf(comp, h.x + h.w / 2, h.y + h.h / 2, h.w / 440 * hb); ticks.attr('transform', `rotate(${(T * 38).toFixed(1)})`); ringD.set(span(T, E.heading + .4, .6), h.x + h.w / 2, h.y + h.h / 2, 200, 420);
    xf(star, 0, -128, 1 + .08 * Math.sin(T * 5));
    const amp = 72 * (1 - ease(span(T, E.heading - .15, .7))); needle.attr('transform', `rotate(${(amp * Math.sin(T * 7.3 + 1) + 0).toFixed(2)})`); star.attr('opacity', 1);
    const ba2 = POP(span(T, E.busy, .4), 1.4) * (1 - ease(span(T, E.steps, .4))); busy.attr('opacity', clamp(ba2).toFixed(3));
    bars.forEach((b, i) => { const hh = (30 + 105 * Math.abs(Math.sin(T * 15 + i * 1.7 + hash(i) * 6))) * (1 - .8 * ease(span(T, E.busy + 1.1, .5))); b.attr('y', 1390 - hh).attr('height', hh); });
    // ---- stairs + ball ----
    const sa = 1 - ease(span(T, E.finish + .1, .4)); stairs.attr('opacity', (T >= E.steps ? sa : 0).toFixed(3));
    steps.forEach((n, i) => { const k = POP(span(T, E.steps + .08 + i * .17, .4), 1.1); n.attr('transform', `translate(${STEP(i).x} ${(STEP(i).top + (1 - clamp(k)) * 180).toFixed(1)})`).attr('opacity', clamp(k * 2)); });
    draw(stairPath, ease(span(T, E.right, 1.5)), 1000); stairHead.attr('opacity', ease(span(T, E.right + 1.3, .25)));
    trail.forEach((c, k) => { const q = ballPos(T - .05 * (k + 1)); c.attr('cx', q.x).attr('cy', q.y).attr('opacity', (T > E.right && T < E.right + 1.75 ? .42 / (k + 1) ** .7 : 0).toFixed(3)); });
    // ---- sparkle moments ----
    bu2.set(span(T, E.finish + .55, .6), 540, h.y + 55, 120, 330); bu3.set(span(T, E.again, .6), CX, rowPos(HERO_B).y + 56, 100, 280); ringE.set(span(T, E.pickAgain + .1, .6), CX, rowPos(HERO_B).y + 56, 80, 360);
    bu.set(span(T, E.moves, .6), h.x + h.w / 2, h.y + h.h / 2, 90, 240);
    sp.forEach((q, i) => { const at = [E.pick + .1, E.finish + .55, E.again, E.just][i], pos = [[CX, rowPos(HERO).y + 56], [900, 600], [900, rowPos(HERO_B).y], [CX, 800]][i]; q.set(span(T, at, .8), pos[0] + (i ? 0 : 0), pos[1] - 40, 1.2, i * 30); });
    rest.forEach((q, k) => { const base = restPos(k); q.set(clamp(((T - E.lighter - k * .22) % 1.4) / 1.4) * (T > E.lighter && T < E.tomorrow ? 1 : 0), 150 + (k * 191) % 780, base.y - 28 - 34, 1, k * 20); });
  }};
}
