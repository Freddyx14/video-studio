import {C, F, stage, text, span, clamp, ease, RISE, POP, MAIN, measure} from '../../kit.js';
import {rr, pathD, xf, ring, burst, twinkle, draw, lerp, sparkD, TAU} from './_dense.js';

// One full-screen cutaway for "burn out / post every day / they grow / hope to get paid by the platforms" (3.8 s on). Everything stands on ONE morphing object
// and ONE headline slot, so the eye never has to find a new place:
//   the object: a candle that burns down to a stub, the stub grows into a tear-off calendar, the calendar shrinks into a flower pot with a sprout, the pot
//   flattens into the base of an hourglass whose sand keeps falling while three pedestals ("platforms") each hold a coin that dips toward its slot and fades before it lands;
//   the slot (top, baseline 700): giant serif words roll up through it one after another: "burn out." > "post every day" > "crecen" > "esperar…" > "paid?".
// Reveals are slow on purpose (one thing at a time, 0.3 s or more apart). Times are seconds from the overlay start (= the cut).
export const meta = {duration: 6.18, live: true};
export const defaults = {dur: 6.18, drift: 3.8, t: {melt: .12, burn: .84, out: 1.0, post: 1.48, tick: 1.8, flip: .26, grow: 2.52, hope: 3.28, paid: 4.02, social: 4.78, media: 5.0, platforms: 5.32}};

const B = 1340, CX = 540, SLOT = 700;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mixHex = (a, b, q) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * q).toString(16).padStart(2, '0')).join('');

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, T = {...defaults.t, ...(props.t ?? {})}, id = st.uid('ph');
  // ---- the ground ----
  const grad = st.defs.append('linearGradient').attr('id', `${id}-bg`).attr('gradientUnits', 'userSpaceOnUse').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1920);
  [[0, C.deep], [.5, C.wine], [.78, C.ink], [1, C.deep]].forEach(([o, c]) => grad.append('stop').attr('offset', o).attr('stop-color', c));
  const pool = (n, color, op) => { const r = st.defs.append('radialGradient').attr('id', `${id}-${n}`); r.append('stop').attr('offset', 0).attr('stop-color', color).attr('stop-opacity', op); r.append('stop').attr('offset', 1).attr('stop-color', color).attr('stop-opacity', 0); };
  pool('p1', C.umber, .75); pool('p2', C.rose, .24); pool('p3', C.accent, .16); pool('fl', C.glow, .55);
  const field = st.root.append('g'); field.append('rect').attr('width', 1080).attr('height', 1920).attr('fill', `url(#${id}-bg)`);
  const blobs = [['p1', 900], ['p2', 620], ['p3', 520]].map(([n, r]) => field.append('circle').attr('r', r).attr('fill', `url(#${id}-${n})`));
  let gd = ''; for (let i = -1; i < 14; i++) gd += `M${i * 90} -90V2010`; for (let j = -1; j < 24; j++) gd += `M-90 ${j * 90}H1170`;
  const grid = pathD(field, gd, {stroke: C.surface, sw: 1.2, op: .05}), g = st.root.append('g');

  // ---- the headline slot: words roll up through it ----
  const fit = (s, w, font, max) => Math.min(max, 100 * w / measure(s, 100, {font}));
  const slotWords = [
    {parts: [['sin', C.surface, F.head], ['energía.', C.alert, F.italic]], at: T.burn, out: 1.42},
    {parts: [['publica', C.surface, F.head], ['cada día', C.accent, F.italic]], at: T.post, out: 2.34},
    {parts: [['crecen', C.surface, F.head]], at: T.grow, out: 3.18},
    {parts: [['esperar…', C.rose, F.italic]], at: T.hope, out: 3.92},
    {parts: [['¿pago', C.surface, F.head], ['?', C.accent, F.italic]], at: T.paid, out: 99}].map(w => {
    const joined = w.parts.map(q => q[0]).join(' '), size = Math.min(fit(joined, 900, w.parts[0][2], 240), 240), ws = w.parts.map(([s, , f]) => measure(s, size, {font: f})), gap = 22, tot = ws.reduce((a, b) => a + b, 0) + gap * (w.parts.length - 1);
    let x = CX - tot / 2; const gg = g.append('g'), nodes = w.parts.map(([s, col, f], i) => { const n = text(gg, x, SLOT, s, {font: f, size, color: col}); x += ws[i] + gap; return n; }); return {...w, gg, size}; });

  // ---- the one object ----
  const body = rr(g, 0, 0, 10, 10, 10, C.surface);
  const cwrap = g.append('g'), flameGlow = cwrap.append('circle').attr('r', 120).attr('fill', `url(#${id}-fl)`), wick = pathD(cwrap, 'M0 0V-30', {stroke: C.ink, sw: 6}), flame = cwrap.append('path').attr('d', 'M0 -92 C 40 -44 46 -6 0 26 C -46 -6 -40 -44 0 -92Z').attr('fill', C.accent);
  const flameIn = cwrap.append('path').attr('d', 'M0 -52 C 20 -26 22 -4 0 14 C -22 -4 -20 -26 0 -52Z').attr('fill', C.glow), smoke = pathD(g, 'M0 0', {stroke: C.rose, sw: 7, op: .8});
  const cal = g.append('g'), CW = 460, CH = 440, cy0 = B - CH;
  rr(cal, CX - CW / 2, cy0, CW, 110, 48, C.ink); rr(cal, CX - CW / 2, cy0 + 60, CW, 60, 0, C.surface);
  [-110, 110].forEach(x => { cal.append('circle').attr('cx', CX + x).attr('cy', cy0 + 22).attr('r', 15).attr('fill', C.surface); cal.append('rect').attr('x', CX + x - 5).attr('y', cy0 - 10).attr('width', 10).attr('height', 34).attr('rx', 5).attr('fill', C.accent); });
  text(cal, CX, cy0 + 168, 'DÍA', {font: F.mono, size: 30, weight: 500, color: C.muted, anchor: 'middle'}); const num = text(cal, CX, cy0 + 360, '1', {font: F.grot, weight: 900, size: 230, color: C.ink, anchor: 'middle'});
  const rim = rr(g, CX - 150, B - 168, 300, 38, 19, C.clay), plant = g.append('g'), STEM = 'M540 1200 C 520 1125 566 1055 540 985 C 530 955 540 940 540 922';
  const stem = pathD(plant, STEM, {stroke: C.accent, sw: 11}), leaves = [[528, 1120, -34, C.accent, 2.9], [556, 1040, 34, C.glow, 3.02]].map(([x, y, a, col, at]) => { const l = plant.append('g'); l.append('ellipse').attr('rx', 56).attr('ry', 22).attr('fill', col).attr('cx', a < 0 ? -50 : 50); return {l, x, y, a, at}; });
  const bud = plant.append('circle').attr('r', 24).attr('fill', C.glow), budRing = ring(plant, C.accent, 4), budSp = twinkle(plant, C.glow);
  const hg = g.append('g'), GLASS = 'M382 914 C 382 1010 520 1050 520 1100 C 520 1150 382 1190 382 1296 H698 C 698 1190 560 1150 560 1100 C 560 1050 698 1010 698 914 Z', cp = st.defs.append('clipPath').attr('id', `${id}-gl`); cp.append('path').attr('d', GLASS);
  const topPlate = rr(hg, CX - 190, 0, 380, 44, 22, C.surface), glassFill = pathD(hg, GLASS, {fill: C.rose, stroke: C.surface, sw: 5}).attr('fill-opacity', .1), sand = hg.append('g').attr('clip-path', `url(#${id}-gl)`);
  const sTop = rr(sand, 360, 0, 360, 200, 0, C.accent), sBot = rr(sand, 360, 0, 360, 200, 0, C.accent), stream = pathD(sand, 'M540 1100V1290', {stroke: C.glow, sw: 5}).attr('stroke-dasharray', '10 12');
  const peds = [200, 540, 880].map((x, i) => { const n = g.append('g'); rr(n, -115, 0, 230, 40, 20, C.wine); rr(n, -114.25, .75, 228.5, 38.5, 19, 'none', {stroke: C.surface, sw: 1.5, so: .35});
    n.append('ellipse').attr('rx', 60).attr('ry', 11).attr('cy', -10).attr('fill', 'none').attr('stroke', C.rose).attr('stroke-width', 3).attr('stroke-dasharray', '9 8');
    const coin = g.append('g'); coin.append('circle').attr('r', 36).attr('fill', C.accent); coin.append('circle').attr('r', 26).attr('fill', 'none').attr('stroke', C.glow).attr('stroke-width', 3); text(coin, 0, 14, '$', {font: F.grot, weight: 900, size: 40, color: C.ink, anchor: 'middle'}); return {n, coin, x}; });
  const sp = [0, 1].map(i => twinkle(g, i ? C.rose : C.glow)), flash = ring(g, C.alert, 6);

  return {seek(t) {
    const T0 = p.drift + t, out = ease(span(t, p.dur - .22, .22));
    field.attr('opacity', (clamp(RISE(span(t, 0, .25)) * 2) * (1 - out)).toFixed(3)); g.attr('opacity', (1 - out).toFixed(3));
    blobs[0].attr('cx', 540 + Math.sin(T0 * .31) * 300).attr('cy', 520 + Math.cos(T0 * .23) * 260); blobs[1].attr('cx', 860 + Math.sin(T0 * .27 + 2) * 240).attr('cy', 1250 + Math.cos(T0 * .35) * 300);
    blobs[2].attr('cx', 200 + Math.sin(T0 * .22 + 4) * 200).attr('cy', 900 + Math.cos(T0 * .29 + 1) * 380); grid.attr('transform', `translate(${((T0 * 9) % 90).toFixed(1)} ${((T0 * 13) % 90).toFixed(1)})`);
    // slot
    slotWords.forEach(w => { const pin = RISE(span(t, w.at, .45)), q = ease(span(t, w.out, .3)), y = (1 - pin) * w.size * .9 - q * w.size * .9; w.gg.attr('transform', `translate(0 ${y.toFixed(1)})`).attr('opacity', (clamp(pin * 2) * (1 - clamp(q * 1.3))).toFixed(3)); });
    // object
    const hC = lerp(470, 100, ease(span(t, T.melt, .78))), m1 = MAIN(span(t, 1.2, .38)), m2 = MAIN(span(t, 2.25, .36)), m3 = MAIN(span(t, 3.3, .38));
    const mixS = (a, b, q) => ({w: lerp(a.w, b.w, q), h: lerp(a.h, b.h, q), rx: lerp(a.rx, b.rx, q), fill: mixHex(a.fill, b.fill, q)});
    let s = {w: 190, h: hC, rx: 44, fill: C.surface}; s = mixS(s, {w: CW, h: CH, rx: 48, fill: C.surface}, m1); s = mixS(s, {w: 270, h: 150, rx: 44, fill: C.clay}, m2); s = mixS(s, {w: 380, h: 44, rx: 22, fill: C.surface}, m3);
    const rise0 = POP(span(t, 0, .5), 1.3); body.attr('x', CX - s.w / 2).attr('y', B - s.h + (1 - rise0) * 120).attr('width', s.w).attr('height', s.h).attr('rx', s.rx).attr('fill', s.fill).attr('opacity', clamp(rise0 * 2));
    // candle: flame, wick, smoke
    const cOp = (1 - m1) * clamp(rise0 * 2), top = B - hC, gut = 1 - ease(span(t, 1.0, .25)), fl = gut * (1 + .06 * Math.sin(T0 * 15) + .03 * Math.sin(T0 * 23));
    cwrap.attr('opacity', cOp.toFixed(3)); xf(wick.attr('transform', null), CX, top, 1); xf(flame, CX + Math.sin(T0 * 9) * 3 * gut, top - 30, fl * .9); xf(flameIn, CX + Math.sin(T0 * 9) * 3 * gut, top - 26, fl * .85); xf(flameGlow, CX, top - 70, gut * (1 + .1 * Math.sin(T0 * 13)));
    let d = ''; for (let i = 0; i <= 14; i++) { const y = top - 24 - i * 22; d += (i ? 'L' : 'M') + (CX + Math.sin(i * .8 + T0 * 2.2) * (6 + i * 2.2)).toFixed(1) + ' ' + y.toFixed(1); }
    smoke.attr('d', d); draw(smoke, MAIN(span(t, 1.0, .5)), 400); smoke.attr('opacity', (.8 * (1 - ease(span(t, 1.45, .4))) * (1 - m1)).toFixed(2));
    flash.set(span(t, T.burn + .14, .6), CX, top - 20, 40, 260);
    // calendar
    const calOp = clamp((m1 - .45) * 2) * (1 - clamp(m2 * 2.2)); cal.attr('opacity', calOp.toFixed(3));
    const f1 = T.tick + .05, f2 = f1 + .3, ph = q => Math.abs(Math.cos(Math.PI * clamp(q))), v1 = span(t, f1, T.flip), v2 = span(t, f2, T.flip), scY = v1 > 0 && v1 < 1 ? ph(v1) : v2 > 0 && v2 < 1 ? ph(v2) : 1;
    num.text(String(1 + (v1 >= .5 ? 1 : 0) + (v2 >= .5 ? 1 : 0))); num.attr('transform', `translate(0 ${(cy0 + 360 - (cy0 + 360) * scY).toFixed(1)}) scale(1 ${scY.toFixed(3)})`);
    // pot + sprout
    const potOp = clamp((m2 - .7) * 3.3) * (1 - clamp(m3 * 3)); rim.attr('opacity', potOp.toFixed(3));
    const gq = MAIN(span(t, T.grow - .05, .75)), plOut = ease(span(t, 3.16, .3)); plant.attr('opacity', (clamp(span(t, T.grow - .1, .1)) * (1 - plOut)).toFixed(3)).attr('transform', `translate(540 1200) scale(${(1 - plOut * .35).toFixed(3)}) translate(-540 -1200)`); draw(stem, gq, 420);
    leaves.forEach(({l, x, y, a, at}) => { const k = POP(span(t, at, .4), 1.7); xf(l, x, y, k, a); l.attr('opacity', clamp(k * 3)); });
    const bk = POP(span(t, 3.04, .4), 1.8); xf(bud, 540, 922, bk); budRing.set(span(t, 3.08, .7), 540, 922, 20, 110); budSp.set((t * .9) % 1, 600, 870, 1.2, 0);
    // hourglass
    const hq = clamp(span(t, 3.5, .5)), tp = lerp(-120, 870, MAIN(span(t, 3.45, .6))); hg.attr('opacity', hq.toFixed(3)); topPlate.attr('x', CX - 190).attr('y', tp);
    const fall = clamp((t - 4.0) * .1), topY = lerp(935, 1085, fall), botY = lerp(1296, 1190, fall); sTop.attr('y', topY).attr('height', 1100 - topY); sBot.attr('y', botY).attr('height', 1296 - botY); stream.attr('stroke-dashoffset', (-T0 * 60).toFixed(0)).attr('opacity', clamp(span(t, 3.9, .3)) * .9);
    // platforms + coins that never land
    peds.forEach(({n, coin, x}, i) => { const at = [T.social, T.media, T.platforms][i], k = MAIN(span(t, at, .5)); xf(n, x, 1412 + (1 - k) * 70, 1).attr('opacity', clamp(k * 2));
      const ph0 = ((t - at - .3) / 1.5) % 1, cph = t > at + .3 ? ph0 : 0; xf(coin, x, lerp(1318, 1372, cph), .8).attr('opacity', (t > at + .3 ? Math.sin(Math.PI * cph) ** .6 : 0).toFixed(2)); });
    sp.forEach((q, i) => q.set(((T0 * .6 + i * .5) % 1), 150 + i * 780, 560 + i * 140, 1.1, i * 30));
  }};
}
