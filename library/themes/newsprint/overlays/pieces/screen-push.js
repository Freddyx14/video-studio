import {C, stage, scribble, loadImages, mix, span, smooth, leave, clamp} from '../../kit.js';
import {TINTS} from '../../kit.js';
import {sampleArt} from '../../art.js';
import {pop, wob, mono, box, pill, strip} from './_np.js';

// A real screenshot in an app window: the black window springs up showing the whole screen, the camera pushes in on one
// region (`focus`, as shares of the image) and keeps drifting, a red marker circles it, a tap ripples and the label
// sticker slaps on. With no image, a mock of cards stands in.
// Props: image (url), label, labelSize, kicker, focus {x, y, w, h} (0..1 of the image), pushAt, pushFor, drift, x, y (top), w, field.
export const meta = {duration: 2, live: true};
export const defaults = {image: '', label: 'the edit', kicker: 'this video', focus: {x: .35, y: .52, w: .32, h: .28}, pushAt: .5, pushFor: .6, drift: .06,
  x: 70, y: 280, w: 875, aspect: 1.15, field: 'ink'};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 70, y = props.y ?? 280, w = props.w ?? 875, pd = 18, head = 92, A = props.aspect ?? defaults.aspect;
  const iw = w - pd * 2, ih = Math.round(iw / A), h = head + ih + pd, light = ['stone', 'blush'].includes(props.field);
  const [src] = await loadImages([props.image], Math.round(iw * 3), Math.round(iw * 3 / A));
  const all = st.root.append('g'); box(st, all, x, y, w, h, {fill: light ? C.card : C.night, r: 40});
  [C.crimson, C.blush, C.mute].forEach((c, i) => all.append('circle').attr('cx', x + 40 + i * 36).attr('cy', y + 46).attr('r', 11).attr('fill', c));
  box(st, all, x + 160, y + 20, w - 200, 54, {fill: light ? C.stone : C.night2, r: 27, shadow: false}); mono(all, x + 190, y + 56, strip(props.kicker ?? '').toLowerCase(), {size: 26, color: light ? C.ink : C.paper});
  const load = all.append('rect').attr('x', x + 160).attr('y', y + 78).attr('height', 6).attr('rx', 3).attr('fill', C.crimson);
  const ix = x + pd, iy = y + head, cid = st.uid('scr'); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', ix).attr('y', iy).attr('width', iw).attr('height', ih).attr('rx', 26);
  const win = all.append('g').attr('clip-path', `url(#${cid})`); win.append('rect').attr('x', ix).attr('y', iy).attr('width', iw).attr('height', ih).attr('fill', C.paper);
  const shot = win.append('g');
  if (src) shot.append('image').attr('href', src).attr('width', iw).attr('height', ih).attr('preserveAspectRatio', 'none');
  else { shot.append('rect').attr('x', iw * .04).attr('y', ih * .05).attr('width', iw * .92).attr('height', ih * .13).attr('rx', 18).attr('fill', C.night);
    for (let i = 0; i < 6; i++) { const cx = iw * (.04 + (i % 3) * .313), cy = ih * (.22 + Math.floor(i / 3) * .31); shot.append('rect').attr('x', cx).attr('y', cy).attr('width', iw * .29).attr('height', ih * .27).attr('rx', 18).attr('fill', i === 4 ? C.blush : C.card);
      shot.append('rect').attr('x', cx + 22).attr('y', cy + 28).attr('width', iw * .17).attr('height', 20).attr('rx', 10).attr('fill', C.ink); [0, 1, 2, 3].forEach(k => { const bh = 24 + (k * 29 + i * 31) % 80; shot.append('rect').attr('x', cx + 22 + k * 48).attr('y', cy + ih * .27 - 24 - bh).attr('width', 32).attr('height', bh).attr('rx', 5).attr('fill', k === 3 ? C.crimson : C.fog); }); }
    shot.append('rect').attr('x', iw * .04).attr('y', ih * .86).attr('width', iw * .92).attr('height', ih * .09).attr('rx', 30).attr('fill', C.crimson); }
  const F0 = props.focus ?? defaults.focus, k1 = Math.max(1, Math.min(1 / F0.w, 1 / F0.h) * .72);
  const over = all.append('g'), ringG = over.append('g'), tap = over.append('circle').attr('fill', 'none').attr('stroke', C.crimson).attr('stroke-width', 8);
  let ring = null, key = '';
  const lab = strip(props.label ?? '').toLowerCase(), lb = lab ? pill(st, st.root, x + w / 2, y + h - 30, lab, {size: Math.max(32, (props.labelSize ?? 24) * 1.35), anchor: 'middle'}) : null;
  const life = props.life ?? meta.duration, pushAt = props.pushAt ?? .5, pushFor = props.pushFor ?? .6, drift = props.drift ?? .06;
  return {seek(t) {
    const o = leave(t, life, .26);
    pop(all, x + w / 2, y + h / 2, span(t, 0, .45), {out: o, from: .6, rot: -7, dy: 220, tilt: -.8 + wob(t, 0, .35)});
    load.attr('width', (w - 200) * clamp(span(t, .05, .45))).attr('opacity', t < .62 ? 1 : 0);
    const q = smooth(span(t, pushAt, pushFor)), d = span(t, pushAt + pushFor, Math.max(.01, life - pushAt - pushFor));
    const k = mix(1, k1, q) * (1 + drift * d), cx = mix(.5, F0.x + F0.w / 2, q), cy = mix(.5, F0.y + F0.h / 2, q), W = iw * k, H = ih * k;
    const X = Math.min(ix, Math.max(ix + iw - W, ix + iw / 2 - cx * W)), Y = Math.min(iy, Math.max(iy + ih - H, iy + ih / 2 - cy * H));
    shot.attr('transform', `translate(${X.toFixed(1)} ${Y.toFixed(1)}) scale(${k.toFixed(4)})`);
    const rx = Math.min(iw * .46, F0.w * W * .6), ry = Math.min(ih * .44, F0.h * H * .66), mx = X + (F0.x + F0.w / 2) * W, my = Y + (F0.y + F0.h / 2) * H, now = `${mx.toFixed(0)},${my.toFixed(0)},${rx.toFixed(0)}`;
    if (now !== key) { key = now; ringG.selectAll('*').remove(); ring = scribble(ringG, mx, my, rx, ry, {width: 10}); }
    ring.draw(span(t, pushAt + pushFor * .6, .35));
    const r = span(t, pushAt + pushFor + .22, .45); tap.attr('cx', mx).attr('cy', my).attr('r', 18 + r * 90).attr('opacity', r > 0 && r < 1 ? 1 - r : 0);
    if (lb) pop(lb.g, lb.cx, lb.cy, span(t, .3, .45), {out: o, side: 1, from: 1.8, rot: -24, dy: 0, tilt: -3 + wob(t, 1, 1)});
  }};
}
