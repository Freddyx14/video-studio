import {C, loadImages, clamp, card, flick, mono, cut, monoFit, box, frame, stroke, ring, ticks, brackets, hash} from './_card.js';
import {spark} from '/library/ui/claude/ui.js';

// Who made the cuts: two terminal sessions side by side. Left, the user (`a.image` in a monitor feed, or a wireframe
// head) and a mono figure; right, the Claude spark (drawn by the repo's Claude UI kit, library/ui/claude) spinning
// inside a tick ring while its figure counts up. Under them an audio trace of the take: a beam sweeps it and drops one
// lime cut marker per count, the trace splitting at each. The larger side takes the lime.
// Props: title, unit, note, index, a {label, value, image}, b {label, value}, countAt, countFor, field, clear.
export const meta = {duration: 3, live: true};
export const defaults = {title: 'Cuts in *this* video', unit: 'git log --cuts --by author', note: 'Illustrative data · jump cuts', index: '02', field: 'paper', clear: false, a: {label: 'By me', value: 0, image: ''}, b: {label: 'By Claude', value: 12}, countAt: .45, countFor: .85};

export async function mount(el, props = defaults) {
  const a = props.a ?? {}, b = props.b ?? {}, [img] = await loadImages([a.image || null], 320, 320);
  const pg = card(el, props), {ink, body: g, st} = pg, W = (pg.w - 24) / 2, y = pg.y0 + 8, H = Math.min(390, (pg.y1 - y) * .7);
  const panel = (x, d, hot) => {
    const o = g.append('g'); box(o, x, y, W, H, ink.faint, .35); frame(o, x, y, W, H, hot ? ink.accent : ink.line, 2); if (hot) brackets(o, x, y, W, H, {gap: 7});
    const s = `$ ${String(d.label ?? '').toLowerCase().replace(/\s+/g, '_')}`, fs = monoFit(s, W - 44, 30); mono(o, x + 22, y + 46, cut(s, W - 44, fs), {size: fs, color: hot ? ink.accent : ink.sub});
    stroke(o, `M${x} ${y + 66}H${x + W}`, ink.line, 2); return o;
  };
  const L = panel(pg.x0, a, false), R = panel(pg.x0 + W + 24, b, true), ax = pg.x0 + W / 2, bx = pg.x0 + W + 24 + W / 2, iy = y + 150;
  if (img) { const cid = st.uid('av'); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', ax - 62).attr('y', iy - 64).attr('width', 124).attr('height', 128); L.append('image').attr('href', img).attr('x', ax - 64).attr('y', iy - 64).attr('width', 128).attr('height', 128).attr('clip-path', `url(#${cid})`); }
  else { ring(L, ax, iy - 18, 26, ink.fg, 3); stroke(L, `M${ax - 48} ${iy + 54}Q${ax - 42} ${iy + 18} ${ax} ${iy + 16}Q${ax + 42} ${iy + 18} ${ax + 48} ${iy + 54}`, ink.fg, 3); stroke(L, `M${ax - 26} ${iy - 18}H${ax + 26}M${ax} ${iy - 44}V${iy + 8}`, ink.line, 1.5); }
  brackets(L, ax - 64, iy - 64, 128, 128, {len: 20, width: 4, color: ink.sub});
  const dial = ticks(R, bx, iy, 58, 70, 36, {width: 3}); R.append('circle').attr('cx', bx).attr('cy', iy).attr('r', 48).attr('fill', ink.fg); const sp = R.append('g');
  spark(sp.node(), 0, 0, 33, 0);
  const sizeOf = d => monoFit(String(d.value ?? 0), W - 60, Math.min(140, H - 250), 50, 700);
  mono(L, ax, y + H - 28, String(a.value ?? 0), {size: sizeOf(a), weight: 700, anchor: 'middle', color: ink.fg});
  const figB = mono(R, bx, y + H - 28, '0', {size: sizeOf(b), weight: 700, anchor: 'middle', color: ink.accent}).attr('filter', st.url('glow'));
  const n = Math.max(1, Math.round(b.value ?? 12)), ty = y + H + 28, th = pg.y1 - ty - 4, mid = ty + th / 2, trace = g.append('g'), segs = [], marks = [];
  const w = pg.w / (n + 1);
  for (let i = 0; i <= n; i++) { const x = pg.x0 + w * i, s = trace.append('g'); let d = ''; for (let q = 4; q < w - 2; q += 6) { const h = 4 + th * .34 * hash(i * 31 + q, 4); d += `M${(x + q).toFixed(1)} ${(mid - h).toFixed(1)}V${(mid + h).toFixed(1)}`; } stroke(s, d, ink.sub, 3); segs.push(s);
    if (i) { const m = g.append('g'); stroke(m, `M${x} ${ty + 4}V${ty + th - 4}`, ink.accent, 5); box(m, x - 7, ty - 4, 14, 14, ink.accent); marks.push(m); } }
  const beam = g.append('g'); stroke(beam, `M0 ${ty - 12}V${ty + th + 4}`, ink.fg, 3); box(beam, -24, ty - 6, 24, th + 8, ink.accent, .16);
  const ca = props.countAt ?? .45, cf = props.countFor ?? .85;
  return {seek(t) {
    pg.seek(t); L.attr('opacity', flick(t, pg.T)); R.attr('opacity', flick(t, pg.T + .1)); trace.attr('opacity', flick(t, pg.T + .16));
    const q = clamp((t - ca) / cf), done = Math.floor(q * n + 1e-6), spin = t < ca + cf ? t * 260 : (ca + cf) * 260 + (t - ca - cf) * 40;
    sp.attr('transform', `translate(${bx} ${iy}) rotate(${spin.toFixed(1)})`); figB.text(String(done));
    dial.set((i, s) => ({color: s <= q ? ink.accent : ink.faint, opacity: q >= 1 && Math.floor(t * 20) % 36 === i ? .3 : 1}));
    beam.attr('transform', `translate(${(pg.x0 + pg.w * clamp(q * n / (n + 1) + .01)).toFixed(1)} 0)`).attr('opacity', t > ca - .1 && t < ca + cf + .15 ? 1 : 0);
    marks.forEach((m, i) => m.attr('opacity', i < done ? flick(t, ca + cf * (i + 1) / n, .15) : 0));
    segs.forEach((s, i) => { const l = i > 0 && i <= done ? 1 : 0, r = i < n && i + 1 <= done ? 1 : 0; s.attr('transform', `translate(${(l - r) * 4} ${(i % 2 ? 1 : -1) * Math.max(l, r) * 6})`); });
  }};
}
