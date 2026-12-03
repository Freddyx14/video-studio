import {stage} from '../../kit.js';
import {C, sheet, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, hash} from './_fx.js';

// NOTIFICATION STACK, collage OVERLAY (see-through, clear band above the speaker's head, y ~ 235-595): up to 3 torn paper notification cards drop
// in from above one after another (0.33 s apart, elastic overshoot and tilt wobble), each with a tomato dot that pops on and a short
// ransom-note text. They pile up slightly crooked and are shaken off the table, one by one, at `life`.
// Props: items [up to 3 short strings], x (540), y (centre of the stack, 415), life, seed.
export const meta = {duration: 3.6, live: true};
export const defaults = {items: ['New follower', 'Video is trending', 'New comment']};

const grow = a => Math.max(0, 1 - 1.25 * a.e);
export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 540, y = props.y ?? 415, items = [].concat(props.items ?? defaults.items).map(String).slice(0, 3), seed = props.seed ?? seedOf(items.join()), pitch = 122, n = items.length;
  const fills = [C.card, C.sun, C.card], avoid = [['white'], ['sun'], ['white']];
  const cards = items.map((s, i) => {
    let words = s.split(/\s+/).filter(Boolean), plan = planWord(words.join(' '), {seed: seed + i * 13, avoid: avoid[i], rotMax: 5}), size = 720 / plan.w100 * 100;
    while (size < 44 && words.length > 1) { words = words.slice(0, -1); plan = planWord(words.join(' '), {seed: seed + i * 13, avoid: avoid[i], rotMax: 5}); size = 720 / plan.w100 * 100; }
    size = Math.max(44, Math.min(56, size));
    const g = st.root.append('g'); sheet(st, g, 860, 112, {fill: fills[i % 3], torn: 'tblr', seed: seed + i * 7, lift: 2});
    const dot = g.append('g'); dot.append('circle').attr('r', 27).attr('fill', C.card2); dot.append('circle').attr('r', 20).attr('fill', C.crimson);
    const w = makeWord(st, g, plan, size, {x: -335 + plan.w100 * size / 200 + 20, y: 0, rot: -.8, len: 5});
    return {g, dot, w, cy: y - (n - 1) * pitch / 2 + i * pitch, tilt: (hash(i, seed) - .5) * 4.5};
  });
  const outF = props.life ? Math.round((props.life - .8) * FPS) : null;
  return {seek(t) {
    const fr = frame(t);
    cards.forEach((c, i) => {
      const f0 = 1 + i * 4, a = spring(fr, f0, 6), ex = outF != null && fr > outF + i * 2 ? (fr - outF - i * 2) / FPS : 0, f = ex ? fall(ex, hash(i, seed + 9)) : {dx: 0, dy: 0, r: 0, op: 1};
      if (!a) { c.g.attr('display', 'none'); return; }
      put(c.g, x + f.dx, c.cy + f.dy - (a.u < 1 ? (1 - a.u) * (c.cy + 180) : 0) + a.e * -40 * 0 - a.e * 60, c.tilt + a.e * 9 * (i % 2 ? -1 : 1) + f.r, 1 + a.e * -.12, f.op);
      const d = spring(fr, f0 + 3, 5); d ? put(c.dot, -380, 0, 0, grow(d) * (d.u < 1 ? 1 : (fr % 2 ? 1.08 : .96))) : c.dot.attr('display', 'none');
      c.w.seek(fr, f0 + 3, {step: 0, jit: 5});
    });
  }};
}
