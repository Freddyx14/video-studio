import {C, stage, card, lines, wrap, picture, span, leave} from '../../kit.js';
import {pop, wob, mono, monoW, heart, burst, box, strip} from './_np.js';

// A quote as a message that just landed: a big speech bubble springs up with typing dots, the words spring in
// (*marked* word in red italic serif), a heart reaction slaps onto the corner and the speaker's avatar sits below.
// Props: quote, by, x, y (top), w, size, field.
export const meta = {duration: 4, live: true};
export const defaults = {quote: 'Then I just *talked* to it.', by: 'On editing', x: 80, y: 270, w: 900, size: 100, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 80, y = props.y ?? 270, w = props.w ?? 900, size = props.size ?? 100, pd = 54;
  const arr = wrap(props.quote, size, w - pd * 2), h = pd * 2 + arr.length * size * 1.12;
  const all = st.root.append('g'), bub = all.append('g'), cd = card(st, bub, {x, y, w, h, field: props.field, radius: 60}), f = cd.f;
  cd.body.append('path').attr('d', `M${x + 74} ${y + h - 4}q4 52 -40 70q70 6 112 -66z`).attr('fill', f.bg);
  const q = lines(st, cd.body, arr, x + pd, y + pd - 6, size, {color: f.fg, accent: f.accent});
  const dots = [0, 1, 2].map(i => cd.body.append('circle').attr('cx', x + pd + 16 + i * 46).attr('r', 15).attr('fill', C.mute));
  const react = all.append('g'), rx = x + w - 70, ry = y + 4; box(st, react, rx - 54, ry - 42, 108, 84, {r: 42}); heart(react, rx, ry, 58); const sp = burst(all, rx, ry, {r: 62, len: 24, width: 7});
  let who = null; const ay = y + h + 108;
  if (props.by) { who = all.append('g'); const cid = st.uid('av'); st.defs.append('clipPath').attr('id', cid).append('circle').attr('cx', x + 100).attr('cy', ay).attr('r', 46);
    const name = strip(props.by).toLowerCase(); box(st, who, x + 130, ay - 42, Math.min(w - 140, monoW(name, 28, 700) + 90), 84, {fill: C.night, r: 42}); mono(who, x + 184, ay + 10, name, {size: 28, weight: 700, color: C.paper});
    who.append('circle').attr('cx', x + 100).attr('cy', ay).attr('r', 54).attr('fill', C.crimson); picture(st, who.append('g').attr('clip-path', `url(#${cid})`), {x: x + 54, y: ay - 46, w: 92, h: 92, tint: 'skin', border: false, taped: false}); }
  const life = props.life ?? meta.duration;
  return {seek(t) {
    pop(all, x + w / 2, y + h / 2, 1, {out: leave(t, life, .28), tilt: -1 + wob(t, 0, .45)});
    cd.set({a: span(t, 0, .45)});
    dots.forEach((d, i) => d.attr('opacity', t < .5 && t > .12 ? 1 : 0).attr('cy', y + h / 2 - Math.max(0, Math.sin(t * 16 - i * 1.1)) * 18));
    q.seek(t, .48, null, .16, .45);
    pop(react, rx, ry, span(t, 1.05, .45), {from: .1, rot: -40, tilt: 10 + wob(t, 3, 4, 3), dy: 0, scale: 1 + Math.max(0, Math.sin(t * 5)) * .05}); sp.set(span(t, 1.12, .45));
    if (who) pop(who, x + 100, ay, span(t, .28, .45), {dx: -160, dy: 0, rot: -14});
  }};
}
