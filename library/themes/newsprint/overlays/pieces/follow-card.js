import {C, stage, card, span, leave, clamp, mix, POP} from '../../kit.js';
import {pop, wob, mono, monoW, grot, grotFit, box, heart, burst, marker, tickPath, strip} from './_np.js';

// A follow as a switch being flipped: a notification card drops in with a square app-style avatar, the handle and a big
// toggle; at `pressAt` it is tapped, the knob springs across, the track turns red with a tick and hearts burst out.
// Props: handle, sub, initial, photo (a server path: your picture instead of the initial), label, done, pressAt,
// x (centre), y (top), w, field, doneColor (fills the switched track). The handle shrinks to fit.
export const meta = {duration: 2.4, live: true};
export const defaults = {handle: 'yourhandle', sub: 'daily notes', initial: 'Y', label: 'follow', done: 'following', pressAt: .75, x: 540, y: 280, w: 900, field: 'paper'};

const loadPhoto = url => !url ? Promise.resolve(null) : new Promise(done => {
  const img = new Image(); img.onerror = () => done(null);
  img.onload = () => { const c = document.createElement('canvas'), d = 240; c.width = c.height = d;
    const k = Math.max(d / img.naturalWidth, d / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
    c.getContext('2d').drawImage(img, (d - w) / 2, (d - h) * .3, w, h); done(c.toDataURL('image/jpeg', .9)); };
  img.src = url;
});

export async function mount(el, props = defaults) {
  const photo = await loadPhoto(props.photo);
  const st = stage(el, {mode: 'overlay'}), w = props.w ?? 900, x = (props.x ?? 540) - w / 2, y = props.y ?? 280, h = 220;
  const all = st.root.append('g'), cd = card(st, all, {x, y, w, h, field: props.field, radius: 56}), f = cd.f, cy = y + h / 2;
  const av = cd.body.append('g'), ax = x + 36, s = 148; box(st, av, ax, cy - s / 2, s, s, {fill: C.crimson, r: 42, shadow: false});
  if (photo) { const clip = st.uid('photo'); st.defs.append('clipPath').attr('id', clip).append('rect').attr('x', ax + 7).attr('y', cy - s / 2 + 7).attr('width', s - 14).attr('height', s - 14).attr('rx', 36);
    av.append('image').attr('href', photo).attr('x', ax + 7).attr('y', cy - s / 2 + 7).attr('width', s - 14).attr('height', s - 14).attr('clip-path', `url(#${clip})`);
  } else grot(av, ax + s / 2, cy + 36, props.initial ?? 'Y', {size: 100, weight: 900, anchor: 'middle', color: C.card});
  const tw = 230, th = 108, tx = x + w - tw - 40, ty = y + 36, room = tx - (x + 214) - 26;
  grot(cd.body, x + 214, cy + (props.sub ? 0 : 22), props.handle, {size: grotFit(props.handle, room, 66, 900), weight: 900, color: f.fg});
  if (props.sub) { const sb = strip(props.sub).toLowerCase(); mono(cd.body, x + 216, cy + 52, sb, {size: Math.max(24, Math.min(28, 28 * room / monoW(sb, 28))), color: f.sub}); }
  const sw = cd.body.append('g'), track = sw.append('rect').attr('x', tx).attr('y', ty).attr('width', tw).attr('height', th).attr('rx', th / 2);
  const tk = marker(sw, tickPath(tx + 66, ty + th / 2, 40), {color: C.card, width: 9, smooth: false});
  const ky = ty + th / 2, knob = sw.append('circle').attr('cy', ky).attr('r', th / 2 - 10).attr('fill', C.card).attr('filter', st.url('lift'));
  const lb = mono(cd.body, tx + tw / 2, y + h - 30, '', {size: 28, weight: 700, anchor: 'middle', color: f.fg});
  const tap = all.append('circle').attr('cy', ky).attr('fill', 'none').attr('stroke', C.crimson).attr('stroke-width', 7);
  const hearts = Array.from({length: 7}, (_, i) => { const g = all.append('g'); heart(g, 0, 0, 40 + (i % 3) * 14); return {g, i}; });
  const plus = all.append('g'); plus.append('circle').attr('cx', ax + s - 2).attr('cy', cy - s / 2 + 2).attr('r', 36).attr('fill', C.night); grot(plus, ax + s - 2, cy - s / 2 + 14, '+1', {size: 34, weight: 900, anchor: 'middle', color: C.paper});
  const sp = burst(all, tx + tw - th / 2, ky, {r: 80, len: 36});
  const life = props.life ?? meta.duration, pa = props.pressAt ?? .75;
  return {seek(t) {
    pop(all, x + w / 2, cy, span(t, 0, .45), {out: leave(t, life, .26), from: .6, rot: -6, dy: -180, tilt: -.8 + wob(t, 0, .4)}); cd.set({a: 1});
    const k = POP(span(t, pa, .4)), done = t >= pa;
    pop(av, ax + s / 2, cy, span(t, .1, .45), {from: .3, rot: -22, dy: 0, tilt: wob(t, 1, 2.4)});
    track.attr('fill', done ? (props.doneColor ?? C.crimson) : C.mute); knob.attr('cx', mix(tx + th / 2, tx + tw - th / 2, k)).attr('r', (th / 2 - 10) * (1 - Math.sin(Math.PI * span(t, pa - .12, .26)) * .18));
    tk.draw(span(t, pa + .18, .25)); lb.text(String((done ? props.done : props.label) ?? '').toLowerCase()).attr('fill', done ? C.crimson : f.fg);
    const r = span(t, pa - .22, .35); tap.attr('cx', tx + th / 2).attr('r', 16 + r * 80).attr('opacity', r > 0 && r < 1 ? 1 - r : 0);
    hearts.forEach(({g, i}) => { const a = span(t, pa + .06 + i * .05, .85), d = 60 + a * (150 + (i % 3) * 50); g.attr('transform', `translate(${(tx + tw / 2 + Math.cos(Math.PI * (.12 + i / 8)) * d * 1.1).toFixed(1)} ${(ky + Math.sin(Math.PI * (.12 + i / 8)) * d * .55 + a * a * 150).toFixed(1)}) scale(${Math.min(1, a * 5).toFixed(3)}) rotate(${(i - 3) * 15 + a * 40})`).attr('opacity', a <= 0 ? 0 : 1 - clamp((a - .6) / .4)); });
    pop(plus, ax + s - 2, cy - s / 2 + 2, span(t, pa + .16, .45), {from: .1, rot: -60, dy: 30, tilt: 8}); sp.set(span(t, pa + .12, .45));
  }};
}
