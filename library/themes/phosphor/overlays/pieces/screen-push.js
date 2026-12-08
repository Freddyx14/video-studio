import {C, stage, brackets, scanlines, loadImages, mix, span, ease, smooth} from '../../kit.js';
import {panel, mono, box, shape, typeOn, flick, blink} from './_hud.js';

// A real screenshot on a wireframe monitor: the screen powers on showing the whole image, then zooms in on one region
// (`focus`, as shares of the image) while a targeting reticle closes onto it with crosshair guides and a zoom readout.
// Props: image (url), label, labelSize, kicker, focus {x, y, w, h} (0..1 of the image), pushAt, pushFor, drift, x, y (top), w, field.
export const meta = {duration: 2.6, live: true};
export const defaults = {image: '', label: 'open the edit', kicker: 'live', focus: {x: .33, y: .5, w: .42, h: .34}, pushAt: .6, pushFor: .6, drift: .06,
  x: 70, y: 280, w: 940, aspect: 1.72, field: 'paper'};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 70, y = props.y ?? 280, w = props.w ?? 940, pd = 22, head = 68, A = props.aspect ?? defaults.aspect;
  const iw = w - pd * 2, ih = Math.round(iw / A), h = head + pd + ih + 74;
  const [src] = await loadImages([props.image], Math.round(iw * 3), Math.round(iw * 3 / A));
  const p = panel(st, {x, y, w, h, field: props.field ?? 'paper', title: props.label ?? '', tag: props.kicker, pad: pd + 6}), f = p.f;
  const ix = x + pd, iy = y + head + pd - 6, cid = st.uid('scr');
  st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', ix).attr('y', iy).attr('width', iw).attr('height', ih);
  const win = p.body.append('g').attr('clip-path', `url(#${cid})`);
  box(win, ix, iy, iw, ih, {fill: C.night});
  // with no screenshot: a wireframe of an app, so the push still reads
  const world = win.append('g');
  if (src) world.append('image').attr('href', src).attr('preserveAspectRatio', 'none').attr('x', 0).attr('y', 0).attr('width', iw).attr('height', ih);
  else { box(world, 14, 14, iw - 28, 44, {stroke: C.rule}); box(world, 14, 72, iw * .24, ih - 86, {stroke: C.rule}); for (let i = 0; i < 9; i++) box(world, 30, 92 + i * 40, iw * (.1 + (i * 7 % 5) * .022), 12, {fill: C.rule});
    for (let i = 0; i < 3; i++) box(world, iw * .27 + i * iw * .24, 72, iw * .225, ih * .3, {stroke: C.rule}); box(world, iw * .27, ih * .5, iw * .705, ih * .5 - 14, {stroke: C.rule}); for (let i = 0; i < 24; i++) { const bh = 20 + (i * 37 % 23) * ih * .014; box(world, iw * .29 + i * iw * .028, ih - 40 - bh, iw * .016, bh, {fill: i > 17 ? C.crimson : C.umber}); } }
  scanlines(win, {x: ix, y: iy, w: iw, h: ih, opacity: .06});
  const scan = box(win, ix, iy, iw, 4, {fill: f.accent, op: .8});
  const hl = shape(win, '', {stroke: f.accent, sw: 2}).attr('stroke-dasharray', '6 8');
  const ret = brackets(win, 0, 0, 10, 10, {len: 40, width: 7});
  box(p.body, ix, iy, iw, ih, {stroke: f.line});
  const read = mono(p.body, x + pd + 4, y + h - 26, '', {size: 28, color: f.fg}), zoom = mono(p.body, x + w - pd - 4, y + h - 26, '', {size: 28, color: f.accent, anchor: 'end', weight: 700});
  const F0 = props.focus ?? defaults.focus, k1 = Math.max(1, Math.min(1 / F0.w, 1 / F0.h) * .86), life = props.life ?? meta.duration;
  const pushAt = props.pushAt ?? .6, pushFor = props.pushFor ?? .6, drift = props.drift ?? .06;
  return {seek(t) {
    p.seek(t, life, .26);
    const q = smooth(span(t, pushAt, pushFor)), d = span(t, pushAt + pushFor, Math.max(.01, life - pushAt - pushFor));
    const k = mix(1, k1, q) * (1 + drift * d), cx = mix(.5, F0.x + F0.w / 2, q), cy = mix(.5, F0.y + F0.h / 2, q);
    const W = iw * k, H = ih * k, X = Math.min(ix, Math.max(ix + iw - W, ix + iw / 2 - cx * W)), Y = Math.min(iy, Math.max(iy + ih - H, iy + ih / 2 - cy * H));
    world.attr('transform', `translate(${X.toFixed(1)} ${Y.toFixed(1)}) scale(${k.toFixed(4)})`);
    const fx = X + F0.x * W, fy = Y + F0.y * H, fw = F0.w * W, fh = F0.h * H, a = ease(span(t, pushAt - .25, pushFor + .35)), out = (1 - a) * 90;
    ret.set(fx - out, fy - out, fw + out * 2, fh + out * 2); ret.g.attr('opacity', flick(t, pushAt - .25));
    hl.attr('d', `M${ix} ${fy + fh / 2}H${fx - out}M${fx + fw + out} ${fy + fh / 2}H${ix + iw}M${fx + fw / 2} ${iy}V${fy - out}M${fx + fw / 2} ${fy + fh + out}V${iy + ih}`).attr('opacity', a * .8).attr('stroke-dashoffset', -t * 40);
    scan.attr('y', iy + ((t * .8) % 1) * ih);
    typeOn(read, q < 1 ? '> scanning screen' : '> locked on region', q < 1 ? span(t, .2, .35) : span(t, pushAt + pushFor, .3));
    zoom.text(`ZOOM x${k.toFixed(1)}`).attr('opacity', flick(t, .3) * (q > 0 && q < 1 ? blink(t, 6) : 1));
  }};
}
