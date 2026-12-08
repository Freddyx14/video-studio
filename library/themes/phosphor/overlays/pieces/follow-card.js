import {F, stage, text, fit, mix, span, smooth} from '../../kit.js';
import {panel, mono, box, line, shape, ring, hex, flick, clean, fitMono} from './_hud.js';

// Opening a link: your hex node (initial or photo) with a turning ring, the handle, and a follow key. At `pressAt`
// a signal pulse runs along the wire from the node into the key, the key is hit, square waves spread from it and it
// reads FOLLOWING with a tick.
// Props: handle, sub, initial, photo (a server path), label, done, pressAt, x (centre), y (top), w, field, doneColor.
export const meta = {duration: 2.4, live: true};
export const defaults = {handle: 'yourhandle', sub: 'daily notes', initial: 'Y', label: 'Follow', done: 'Following', pressAt: .8, x: 540, y: 270, w: 900, field: 'paper'};

const loadPhoto = url => !url ? Promise.resolve(null) : new Promise(done => {
  const img = new Image(); img.onerror = () => done(null);
  img.onload = () => { const c = document.createElement('canvas'), d = 240; c.width = c.height = d;
    const k = Math.max(d / img.naturalWidth, d / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
    c.getContext('2d').drawImage(img, (d - w) / 2, (d - h) * .3, w, h); done(c.toDataURL('image/jpeg', .9)); };
  img.src = url;
});

export async function mount(el, props = defaults) {
  const photo = await loadPhoto(props.photo);
  const st = stage(el, {mode: 'overlay'}), w = props.w ?? 900, x = (props.x ?? 540) - w / 2, y = props.y ?? 270, h = 218;
  const p = panel(st, {x, y, w, h, field: props.field}), f = p.f, cx = x + 98, cy = y + 94;
  const orbit = ring(p.body, cx, cy, 72, {stroke: f.accent, sw: 4}).attr('stroke-dasharray', '52 16 8 16');
  if (photo) { const clip = st.uid('photo'); st.defs.append('clipPath').attr('id', clip).append('path').attr('d', hex(cx, cy, 58)); p.body.append('image').attr('href', photo).attr('x', cx - 58).attr('y', cy - 58).attr('width', 116).attr('height', 116).attr('clip-path', `url(#${clip})`); shape(p.body, hex(cx, cy, 58), {stroke: f.accent, sw: 3}); }
  else { shape(p.body, hex(cx, cy, 58), {fill: f.accent}); text(p.body, cx, cy + 22, clean(props.initial ?? 'Y').toUpperCase(), {font: F.grot, weight: 900, size: 62, anchor: 'middle', color: f.bg}); }
  const bw = 316, bh = 92, bx = x + w - 34 - bw, by = y + 48, tx = x + 200, room = bx - tx - 26;
  const handle = `@${clean(props.handle)}`, nm = text(p.body, tx, y + (props.sub ? 92 : 112), handle, {font: F.grot, weight: 800, size: fit(handle, room, 58, {font: F.grot, weight: 800}), color: f.fg});
  const sub = props.sub ? mono(p.body, tx, y + 138, clean(props.sub), {size: Math.max(24, fitMono(props.sub, room, 28)), color: f.sub}) : null;
  const wy = y + 190, wire = shape(p.body, `M${cx} ${cy + 76}V${wy}H${bx + bw / 2}V${by + bh}`, {stroke: f.line, sw: 3}).attr('stroke-dasharray', '8 8');
  const pulse = box(p.body, 0, wy - 7, 44, 14, {fill: f.accent});
  const waves = [0, 1, 2].map(() => box(p.body, bx, by, bw, bh, {stroke: f.accent, sw: 3}));
  const btn = box(p.body, bx, by, bw, bh, {fill: f.accent, stroke: f.accent, sw: 3}), lb = mono(p.body, bx + bw / 2, by + 58, '', {size: 34, anchor: 'middle', weight: 700, color: f.bg});
  const life = props.life ?? meta.duration, pa = props.pressAt ?? .8;
  return {seek(t) {
    p.seek(t, life, .26); orbit.attr('transform', `rotate(${(t * 60).toFixed(1)} ${cx} ${cy})`);
    nm.attr('opacity', flick(t, .18)); sub?.attr('opacity', flick(t, .28)); wire.attr('stroke-dashoffset', -t * 40);
    const done = t >= pa + .1, press = t >= pa - .04 && t < pa + .1, q = smooth(span(t, pa - .4, .4));
    pulse.attr('x', mix(cx, bx + bw / 2 - 44, q)).attr('opacity', q > 0 && q < 1 ? 1 : 0);
    const str = clean((done ? props.done : props.label) ?? '').toUpperCase(), full = done ? `✓ ${str}` : `+ ${str}`;
    lb.text(full).attr('fill', done ? (props.doneColor ? f.fg : f.accent) : f.bg).style('font', `700 ${Math.max(24, fitMono(full, bw - 30, 34, 700))}px ${F.mono}`);
    btn.attr('fill', done ? (props.doneColor ?? f.bg) : f.accent).attr('opacity', flick(t, .3) * (press ? .45 : 1));
    lb.attr('opacity', flick(t, .35));
    waves.forEach((r, i) => { const a = span(t, pa + .08 + i * .16, .55), g = a * 44; r.attr('x', bx - g).attr('y', by - g * .6).attr('width', bw + g * 2).attr('height', bh + g * 1.2).attr('opacity', a > 0 && a < 1 ? (1 - a) * .8 : 0); });
  }};
}
