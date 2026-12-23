import {C, F, clamp, span, mix, FR, POP, RISE, MAIN, ease, text} from '../../kit.js';

// Shared helpers of the "story3" group (clock-9to5, way-card): small vector glyphs (generic shapes only, no brand art),
// a scale/rotate placer and the five way-card scenes. Every scene is a pure function of u (seconds since the panel opened).
export const sp = (t, start, frames) => span(t, start, FR(frames));
export const BG = C.ink, SOFT = C.muted;
export const GROT = {font: F.grot, weight: 900};
/** translate / rotate / scale a node */
export const place = (node, x, y, s = 1, r = 0) => node.attr('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(2)}) scale(${Math.max(0, s).toFixed(4)})`);
export const rr = (p, x, y, w, h, r, fill, o = {}) => { const n = p.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', r).attr('fill', fill ?? 'none'); if (o.stroke) n.attr('stroke', o.stroke).attr('stroke-width', o.sw ?? 3); if (o.so != null) n.attr('stroke-opacity', o.so); return n; };
export const circ = (p, cx, cy, r, fill, o = {}) => { const n = p.append('circle').attr('cx', cx).attr('cy', cy).attr('r', r).attr('fill', fill ?? 'none'); if (o.stroke) n.attr('stroke', o.stroke).attr('stroke-width', o.sw ?? 3); return n; };
export const path = (p, d, o = {}) => p.append('path').attr('d', d).attr('fill', o.fill ?? 'none').attr('stroke', o.stroke ?? 'none').attr('stroke-width', o.sw ?? 0).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
/** smooth 0..1..0 cycle (bell-shaped), period in seconds */
export const bellLoop = (u, period) => { const q = (((u % period) + period) % period) / period; return MAIN(q < .5 ? q * 2 : 2 - q * 2); };
export const tickD = s => `M${-s * .5},${s * .02} L${-s * .14},${s * .38} L${s * .52},${-s * .36}`;

/** A person glyph (head + shoulders) centred on 0,0 inside radius r. */
export function avatar(p, r, fill = C.cream) {
  const g = p.append('g');
  circ(g, 0, -r * .22, r * .3, fill);
  path(g, `M${-r * .58},${r * .6} C${-r * .58},${r * .1} ${r * .58},${r * .1} ${r * .58},${r * .6} Z`, {fill});
  return g;
}
/** Briefcase glyph, about s wide, centred on 0,0. */
export function briefcase(p, s, color = C.cream, hole = BG) {
  const g = p.append('g'), w = s, h = s * .7, y0 = -h / 2 + s * .08;
  path(g, `M${-w * .18},${y0} V${y0 - s * .14} H${w * .18} V${y0}`, {stroke: color, sw: s * .08});
  rr(g, -w / 2, y0, w, h, s * .09, color);
  g.append('rect').attr('x', -w / 2).attr('y', y0 + h * .44).attr('width', w).attr('height', s * .05).attr('fill', hole).attr('opacity', .55);
  rr(g, -s * .075, y0 + h * .44 - s * .06, s * .15, s * .17, s * .03, hole);
  return g;
}
/** Padlock, s wide; setOpen(q 0..1) lifts and swings the shackle. */
export function lock(p, s, color = C.cream, hole = BG) {
  const g = p.append('g'), sh = g.append('g');
  path(sh, `M${-s * .26},${-s * .06} V${-s * .3} A${s * .26},${s * .26} 0 0 1 ${s * .26},${-s * .3} V${-s * .06}`, {stroke: color, sw: s * .12});
  rr(g, -s * .42, -s * .08, s * .84, s * .62, s * .1, color);
  circ(g, 0, s * .17, s * .09, hole); rr(g, -s * .035, s * .2, s * .07, s * .17, s * .03, hole);
  return {g, setOpen(q) { sh.attr('transform', `translate(${(s * .1 * q).toFixed(1)} ${(-q * s * .14).toFixed(1)}) rotate(${(q * 24).toFixed(1)} ${s * .26} ${-s * .06})`); }};
}
/** Phone handset glyph (a thick curved receiver), about s wide, centred on 0,0. */
export function handset(p, s, color = C.cream) {
  const g = p.append('g');
  path(g, `M${-s * .38},${-s * .26} C${-s * .38},${s * .26} ${s * .12},${s * .38} ${s * .38},${s * .26}`, {stroke: color, sw: s * .2});
  rr(g, -s * .5, -s * .4, s * .3, s * .2, s * .06, color); rr(g, s * .2, s * .16, s * .3, s * .2, s * .06, color);
  return g;
}

// ---------------------------------------------------------------- way-card scenes. (g, W, H, props) -> {seek(u)}; local origin = scene centre.
function bubble(g, w, h, fill, tailLeft) {
  const b = g.append('g');
  rr(b, -w / 2, -h / 2, w, h, h / 2.2, fill);
  path(b, tailLeft ? `M${-w / 2 + 12},${h / 2 - 16} L${-w / 2 - 10},${h / 2 + 10} L${-w / 2 + 42},${h / 2 - 6} Z` : `M${w / 2 - 12},${h / 2 - 16} L${w / 2 + 10},${h / 2 + 10} L${w / 2 - 42},${h / 2 - 6} Z`, {fill});
  return b;
}
function coaching(g, W) {
  const ax = W / 2 - 46, rows = [-84, 0, 84], bh = 66;
  const av = [-1, 1].map(s => { const a = g.append('g'); circ(a, 0, 0, 40, s < 0 ? C.cream : SOFT); avatar(a, 40, BG); return a; });
  const msgs = [{y: rows[0], left: true, w: 360, s: .1, fill: C.cream, kind: 'q'}, {y: rows[1], left: false, w: 400, s: .6, fill: SOFT, kind: 'a'}, {y: rows[2], left: true, w: 300, s: 1.05, fill: C.cream, kind: 'q'}].map(m => {
    const x = m.left ? -ax + 60 + m.w / 2 : ax - 60 - m.w / 2, root = g.append('g');
    bubble(root, m.w, bh, m.fill, m.left);
    if (m.kind === 'q') {
      rr(root, -m.w / 2 + 34, -6, m.w * .5, 12, 6, BG).attr('opacity', .5);
      circ(root, m.w / 2 - 44, 0, 18, BG).attr('opacity', .85); text(root, m.w / 2 - 44, 12, '?', {...GROT, size: 30, anchor: 'middle', color: m.fill});
    } else {
      rr(root, -m.w / 2 + 34, -6, m.w * .5, 12, 6, BG).attr('opacity', .5); rr(root, -m.w / 2 + 34 + m.w * .5 + 14, -6, m.w * .1, 12, 6, BG).attr('opacity', .5);
      path(root, 'M-14,0 L-4,11 L14,-10', {stroke: BG, sw: 7}).attr('transform', `translate(${m.w / 2 - 40} 0)`);
    }
    return {...m, x, root};
  });
  const dots = g.append('g'); rr(dots, -56, -30, 112, 60, 30, C.cream); const dd = [-26, 0, 26].map(x => circ(dots, x, 0, 8, BG, {}));
  const tag = g.append('g'); rr(tag, -86, -34, 172, 68, 34, null, {stroke: C.cream, sw: 5}); text(tag, 0, 20, '1:1', {...GROT, size: 52, anchor: 'middle', color: C.cream});
  return {seek(u) {
    place(av[0], -ax, 0, POP(sp(u, 0, 5))); place(av[1], ax, 0, POP(sp(u, .2, 5)));
    for (const m of msgs) { const q = POP(sp(u, m.s, 5), 1.5); m.root.attr('opacity', sp(u, m.s, 2)); place(m.root, m.x + (m.left ? -1 : 1) * 50 * (1 - q), m.y + (1 - q) * 16, mix(.4, 1, Math.min(q, 1.2))); }
    place(dots, ax - 60 - 56, rows[2], POP(sp(u, 1.5, 5)));
    dd.forEach((c, i) => c.attr('cy', (-9 * bellLoop(u - i * .12, .9)).toFixed(1)));
    const tq = sp(u, 1.25, 5); place(tag, W / 2 - 150, rows[0], POP(tq), -8 + 8 * RISE(sp(u, 1.25, 8)));
  }};
}
function product(g, W, H, p) {
  const doc = g.append('g'), dw = 168, dh = 212;
  rr(doc, -dw / 2, -dh / 2, dw, dh, 14, C.cream);
  path(doc, `M${dw / 2 - 46},${-dh / 2} L${dw / 2},${-dh / 2 + 46} L${dw / 2 - 46},${-dh / 2 + 46} Z`, {fill: SOFT});
  rr(doc, -dw / 2 + 24, -dh / 2 + 24, dw * .38, 14, 7, BG).attr('opacity', .8);
  rr(doc, -dw / 2 + 24, -dh / 2 + 62, dw - 48, 56, 8, BG).attr('opacity', .22);
  for (let i = 0; i < 3; i++) rr(doc, -dw / 2 + 24, dh / 2 - 66 + i * 22, (dw - 48) * (i === 2 ? .55 : 1), 10, 5, BG).attr('opacity', .5);
  const dl = g.append('g'); circ(dl, 0, 0, 66, C.cream); const arrow = dl.append('g');
  path(arrow, 'M0,-28 V16 M-22,-6 L0,18 L22,-6', {stroke: BG, sw: 10});
  const tray = path(dl, 'M-34,34 H34', {stroke: BG, sw: 8});
  const chev = g.append('g').attr('opacity', 0); [-W * .15, W * .15].forEach(x => path(chev, 'M-8,-14 L8,0 L-8,14', {stroke: C.cream, sw: 7}).attr('opacity', .55).attr('transform', `translate(${x} 0)`));
  const tag = g.append('g'), tw = 214, th = 128;
  path(tag, `M${-tw / 2},0 L${-tw / 2 + 48},${-th / 2} H${tw / 2 - 10} Q${tw / 2},${-th / 2} ${tw / 2},${-th / 2 + 10} V${th / 2 - 10} Q${tw / 2},${th / 2} ${tw / 2 - 10},${th / 2} H${-tw / 2 + 48} Z`, {fill: C.cream});
  circ(tag, -tw / 2 + 48, 0, 9, BG);
  text(tag, 24, 24, p.price ?? '$29', {...GROT, size: 68, anchor: 'middle', color: BG});
  return {seek(u) {
    place(doc, -W * .3, 0, POP(sp(u, .1, 6)), -4 * (1 - ease(sp(u, .1, 10))));
    place(dl, 0, 0, POP(sp(u, .55, 5)));
    const run = u > .85, loop = bellLoop(u - .85, 1.2);
    arrow.attr('transform', `translate(0 ${(run ? -10 + 20 * loop : 0).toFixed(1)})`); tray.attr('opacity', run ? .4 + .6 * loop : .4);
    chev.attr('opacity', ease(sp(u, .7, 6)));
    const q = sp(u, 1.05, 6), w = u - 1.05 - FR(6);
    place(tag, W * .3 + 4, 0, POP(q), 6 + (w > 0 ? Math.sin(w * 9) * 7 * Math.exp(-w * 3) : 8 * (1 - POP(q, 1.2))));
  }};
}
function consulting(g, W) {
  const cal = g.append('g'), cw = 340, ch = 236, cols = 5, rows = 3, hx = -W * .27;
  rr(cal, -cw / 2, -ch / 2, cw, ch, 16, C.cream);
  path(cal, `M${-cw / 2},${-ch / 2 + 62} V${-ch / 2 + 16} Q${-cw / 2},${-ch / 2} ${-cw / 2 + 16},${-ch / 2} H${cw / 2 - 16} Q${cw / 2},${-ch / 2} ${cw / 2},${-ch / 2 + 16} V${-ch / 2 + 62} Z`, {fill: SOFT});
  [-1, 1].forEach(s => rr(cal, s * cw * .28 - 6, -ch / 2 - 14, 12, 34, 6, BG));
  const cells = [], gx = -cw / 2 + 24, gy = -ch / 2 + 82, cwid = (cw - 48) / cols, chgt = (ch - 82 - 20) / rows;
  let hiNode = null, hiC = null;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const hi = r === 1 && c === 2, cxx = gx + c * cwid + cwid / 2, cyy = gy + r * chgt + chgt / 2;
    const n = hi ? rr(cal, -(cwid - 8) / 2, -(chgt - 8) / 2, cwid - 8, chgt - 8, 6, BG) : rr(cal, cxx - (cwid - 8) / 2, cyy - (chgt - 8) / 2, cwid - 8, chgt - 8, 6, null, {stroke: BG, sw: 2.5, so: .35});
    if (hi) { hiNode = cal.append('g'); hiNode.node().appendChild(n.node()); hiC = [cxx, cyy]; path(hiNode, 'M-12,0 L-3,9 L13,-9', {stroke: C.cream, sw: 6}); } else cells.push({n, i: r * cols + c});
  }
  const call = g.append('g'), cr = 84, cx = W * .27;
  circ(call, 0, 0, cr, C.cream); const hs = handset(call, 86, BG);
  const waves = [0, 1, 2].map(() => circ(call, 0, 0, cr, null, {stroke: C.cream, sw: 6}));
  const link = path(g, 'M0 0', {stroke: C.cream, sw: 6}).attr('stroke-dasharray', '2 16');
  const sx = hx + hiC[0], sy = hiC[1];
  return {seek(u) {
    place(cal, hx, 0, POP(sp(u, .05, 6)));
    cells.forEach(c => c.n.attr('opacity', ease(sp(u, .25 + c.i * .02, 4))));
    const hq = sp(u, .75, 5), pulse = 1 + (hq >= 1 ? .07 * bellLoop(u - 1.2, 1.1) : 0);
    hiNode.attr('opacity', hq > 0 ? 1 : 0).attr('transform', `translate(${hiC[0]} ${hiC[1]}) scale(${(Math.max(0, POP(hq)) * pulse).toFixed(3)})`);
    const lq = RISE(sp(u, 1.05, 14));
    link.attr('d', `M${sx + 40} ${sy - 10} L${mix(sx + 40, cx - cr - 16, lq)} ${mix(sy - 10, 0, lq)}`).attr('opacity', lq > 0 ? .9 : 0);
    place(call, cx, 0, POP(sp(u, 1.3, 6)));
    const ring = u > 1.55, w = u - 1.55;
    place(hs, 0, 0, 1, ring ? 10 * Math.sin(w * 20) * Math.exp(-(w % .9) * 3) : 0);
    waves.forEach((wv, i) => { const q = ((w - i * .3) % 1 + 1) % 1, on = ring && w > i * .3 ? 1 : 0; wv.attr('r', cr + 6 + q * 44).attr('opacity', on * (1 - q) * .85); });
  }};
}
function community(g, W, H, p) {
  const ring = g.append('g'), rx = -W * .27, R = 108, n = p.avatars ?? 8, count = p.count ?? 240;
  const avs = Array.from({length: n}, (_, i) => { const a = -Math.PI / 2 + i / n * Math.PI * 2, node = ring.append('g'); circ(node, 0, 0, 24, i % 3 === 0 ? C.cream : i % 3 === 1 ? SOFT : '#C7C4B5'); avatar(node, 24, BG); return {node, x: Math.cos(a) * R, y: Math.sin(a) * R}; });
  const num = text(ring, 0, 20, '0', {...GROT, size: 50, anchor: 'middle', color: C.cream});
  const wrap = g.append('g'), lk = lock(wrap, 120, C.cream);
  const keyg = g.append('g'); circ(keyg, 0, 0, 20, null, {stroke: C.cream, sw: 8}); path(keyg, 'M20,0 H72 M58,0 V16 M44,0 V12', {stroke: C.cream, sw: 8});
  const pill = g.append('g'); rr(pill, -72, -32, 144, 64, 32, null, {stroke: C.cream, sw: 5}); text(pill, 0, 15, 'PAGADO', {...GROT, size: 42, anchor: 'middle', color: C.cream});
  const lx = W * .27;
  return {seek(u) {
    place(ring, rx, 0, 1);
    avs.forEach((a, i) => { const s = .1 + i * .11, k = mix(.55, 1, ease(sp(u, s, 8))); place(a.node, a.x * k, a.y * k, POP(sp(u, s, 5))); });
    num.text(Math.round(count * MAIN(sp(u, .1, 26))));
    place(wrap, lx, -34, POP(sp(u, .9, 6)));
    const kq = MAIN(sp(u, 1.2, 10)), oq = MAIN(sp(u, 1.5, 8));
    place(keyg, lx + mix(150, 36, kq), -30 + 56, 1, 0); keyg.attr('opacity', kq > 0 && oq < 1 ? 1 : 0).attr('transform', `translate(${(lx + mix(150, 40, kq)).toFixed(1)} 26) rotate(${(-90 * 0).toFixed(0)})`);
    lk.setOpen(oq); place(pill, lx, 118, POP(sp(u, 1.7, 5)));
  }};
}
function app(g, W) {
  const ph = g.append('g'), pw = 128, phh = 238;
  rr(ph, -pw / 2 - 6, -phh / 2 - 6, pw + 12, phh + 12, 28, C.deep, {stroke: C.cream, sw: 5});
  rr(ph, -pw / 2 + 8, -phh / 2 + 8, pw - 16, phh - 16, 18, C.wine);
  rr(ph, -16, -phh / 2 + 12, 32, 7, 3.5, C.cream).attr('opacity', .5);
  const rowsY = [-56, 4, 64], taps = [.95, 1.45, 1.95];
  const rowN = rowsY.map(y => { const r = ph.append('g'), bg = rr(r, -pw / 2 + 16, y - 22, pw - 32, 44, 10, C.cream).attr('opacity', .18); circ(r, -pw / 2 + 38, y, 11, C.cream).attr('opacity', .8); rr(r, -pw / 2 + 56, y - 7, 36, 14, 4, C.cream).attr('opacity', .6); return {r, bg}; });
  const rip = circ(ph, 0, 0, 10, null, {stroke: C.cream, sw: 5}), finger = ph.append('g'); circ(finger, 0, 0, 22, C.cream).attr('opacity', .55); circ(finger, 0, 0, 9, C.cream);
  const icon = g.append('g'), ix = -W * .3; rr(icon, -70, -70, 140, 140, 34, C.cream);
  [[-22, -22], [22, -22], [-22, 22], [22, 22]].forEach(([x, y], i) => rr(icon, x - 15, y - 15, 30, 30, 8, i === 3 ? SOFT : BG));
  const arrow = path(g, 'M-34,0 H34 M14,-20 L34,0 L14,20', {stroke: C.cream, sw: 8}).attr('opacity', 0);
  const feats = [0, 1, 2].map(i => { const r = g.append('g'); circ(r, 0, 0, 26, C.cream); path(r, 'M-10,1 L-3,9 L11,-8', {stroke: BG, sw: 6}); rr(r, 44, -10, 170 - i * 28, 20, 10, C.cream).attr('opacity', .7); return r; });
  const fx = W * .2;
  return {seek(u) {
    place(icon, ix, 0, POP(sp(u, .05, 6))); arrow.attr('opacity', .6 * ease(sp(u, .35, 5))).attr('transform', `translate(${ix + 118} 0)`);
    place(ph, -W * .06, 0, POP(sp(u, .3, 6)));
    rowN.forEach((r, i) => { r.r.attr('opacity', ease(sp(u, .55 + i * .08, 4))); r.bg.attr('opacity', .18 + .5 * ease(sp(u, taps[i], 3))); });
    const fq = sp(u, .7, 10); let fy = mix(rowsY[0] + 110, rowsY[0], RISE(fq));
    for (let i = 1; i < 3; i++) if (u > taps[i - 1] + .2) fy = mix(rowsY[i - 1], rowsY[i], MAIN(sp(u, taps[i - 1] + .2, 10)));
    const press = taps.reduce((m, t) => Math.max(m, Math.exp(-Math.pow((u - t) / .08, 2))), 0);
    place(finger, 8, fy, 1 - .18 * press); finger.attr('opacity', ease(fq));
    const ti = taps.findIndex((t, i) => u >= t && (i === 2 || u < taps[i + 1]));
    if (ti >= 0) { const rq = clamp((u - taps[ti]) / .45); rip.attr('cx', 8).attr('cy', rowsY[ti]).attr('r', 10 + 44 * RISE(rq)).attr('opacity', (1 - rq) * .9); } else rip.attr('opacity', 0);
    feats.forEach((f, i) => place(f, fx, rowsY[i], POP(sp(u, taps[i] + .1, 5))));
  }};
}
export const SCENES = {coaching, product, consulting, community, app};
export const DEFAULTS = {
  coaching: {label: 'ASESORÍA', number: 1},
  product: {label: 'PRODUCTO DIGITAL', number: 2},
  consulting: {label: 'CONSULTORÍA', number: 3},
  community: {label: 'COMUNIDAD', number: 4},
  app: {label: 'TU PROPIA APP', number: 5},
};
