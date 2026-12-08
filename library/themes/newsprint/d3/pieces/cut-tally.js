import {card, grow, sway, enter, num, say, dot, slab, path, scribble, loadImages, smooth, clamp, hash, C} from './_card.js';
import {spark} from '/library/ui/claude/ui.js';

// Who made the cuts, as a score board: two player cards slap down, hers white with a round portrait (`a.image`, or a
// drawn head and shoulders), Claude's a dark app card with the Claude spark (drawn by the repo's Claude UI kit,
// library/ui/claude) spinning; their counts tick up in heavy digits. Under them a paper pad collects the score in
// marker tally strokes, five to a bundle, one stroke per cut as the counter clicks.
// Props: title, unit, note, index, a {label, value, image}, b {label, value}, countAt, countFor, field, clear.
export const meta = {duration: 3, live: true};
export const defaults = {title: 'Cuts in *this* video', unit: 'Illustrative · jump cuts', note: 'Illustrative data', index: '02', field: 'paper', clear: false, a: {label: 'By me', value: 0, image: ''}, b: {label: 'By Claude', value: 12}, countAt: .35, countFor: .8};

export async function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g, st} = pg, a = props.a ?? {}, b = props.b ?? {};
  const [img] = await loadImages([a.image || null], 320, 320);
  const Y = pg.y0 + 8, H = 356, w = (pg.w - 28) / 2, bx = pg.x0 + w + 28;
  const L = g.append('g'); slab(st, L, pg.x0, Y, w, H, {r: 30});
  const R = 52, ax = pg.x0 + 84, ay = Y + 84;
  dot(L, ax, ay, R, C.blush);
  if (img) { const cid = st.uid('av'); st.defs.append('clipPath').attr('id', cid).append('circle').attr('cx', ax).attr('cy', ay).attr('r', R); L.append('image').attr('href', img).attr('x', ax - R).attr('y', ay - R).attr('width', R * 2).attr('height', R * 2).attr('clip-path', `url(#${cid})`); }
  else { dot(L, ax, ay - 14, 19, C.ink); path(L, `M${ax - 34} ${ay + 36}a34 30 0 0 1 68 0z`, {fill: C.ink}); }
  say(L, ax + R + 22, ay + 13, a.label, w - R - 122, {size: 38});
  const figA = num(L, pg.x0 + w / 2, Y + H - 48, '0', {size: 196, anchor: 'middle'});
  const Rg = g.append('g'); slab(st, Rg, bx, Y, w, H, {r: 30, fill: C.night});
  const sx = bx + 84; dot(Rg, sx, ay, R, C.card); const sp = Rg.append('g'); spark(sp.node(), 0, 0, 34, 0);
  say(Rg, sx + R + 22, ay + 13, b.label, w - R - 122, {size: 38, color: C.card});
  const figB = num(Rg, bx + w / 2, Y + H - 48, '0', {size: 196, anchor: 'middle', color: C.card});
  const n = Math.max(1, Math.round(b.value ?? 12)), PY = Y + H + 28, PH = pg.y1 - PY, pad = g.append('g');
  slab(st, pad, pg.x0, PY, pg.w, PH, {r: 24});
  const shown = Math.min(n, 60), bundles = Math.ceil(shown / 5), per = Math.min(6, bundles), rows = Math.ceil(bundles / per), bw = (pg.w - 60) / Math.max(4, per), th = Math.min(120, (PH - 44) / rows - 12), gap = bw / 6.6;
  const strokes = Array.from({length: shown}, (_, i) => {
    const k = Math.floor(i / 5), j = i % 5, row = Math.floor(k / per), inRow = Math.min(per, bundles - row * per), x0 = 500 - inRow * bw / 2 + (k % per) * bw + bw * .19, y0 = PY + (PH - rows * (th + 12) + 12) / 2 + row * (th + 12);
    const d = j < 4 ? `M${x0 + j * gap + hash(i, 1) * 7} ${y0}L${x0 + j * gap - hash(i, 2) * 8} ${y0 + th}` : `M${x0 - gap * .7} ${y0 + th * .74}L${x0 + gap * 3.7} ${y0 + th * .22}`;
    const m = path(pad, d, {stroke: j < 4 ? C.ink : ink.hot, width: Math.min(13, gap * .55)}); const len = m.node().getTotalLength(); m.attr('stroke-dasharray', `${len} ${len}`); return {m, len};
  });
  const ring = scribble(Rg, bx + w / 2, Y + H - 118, Math.min(w / 2 - 24, 70 + String(n).length * 52), 104, {color: ink.hot, width: 9});
  const ca = props.countAt ?? .35, cf = props.countFor ?? .8;
  return {seek(t) {
    pg.seek(t);
    enter(L, t, .12, pg.x0 + w / 2, Y + H / 2, {tilt: 12, dx: -240, dy: 0, rest: -1.4 + sway(t, 1, 1.6) * .4});
    const q = clamp((t - ca) / cf), done = Math.floor(smooth(q) * n + 1e-6), click = q > 0 && q < 1 ? 1 - ((smooth(q) * n) % 1) : 0;
    enter(Rg, t, .22, bx + w / 2, Y + H / 2, {tilt: 12, dx: 240, dy: 0, rest: 1.4 + sway(t, 2, 1.6) * .4, seed: 1});
    enter(pad, t, .28, 500, PY + PH / 2, {tilt: 3, dy: 120, from: .85});
    const spin = t < ca + cf ? t * 260 : (ca + cf) * 260 + (t - ca - cf) * 40;
    sp.attr('transform', `translate(${sx} ${ay}) rotate(${spin.toFixed(1)})`);
    figA.text(String(a.value ?? 0)); figB.text(String(done)).attr('transform', `translate(0 ${(click * -9).toFixed(1)})`);
    strokes.forEach((s, i) => { const at = ca + cf * (i / shown) * .96, d = grow(t, at, .14); s.m.attr('stroke-dashoffset', s.len * (1 - d)).attr('opacity', t > at ? 1 : 0); });
    ring.draw(grow(t, ca + cf + .15, .4));
  }};
}
