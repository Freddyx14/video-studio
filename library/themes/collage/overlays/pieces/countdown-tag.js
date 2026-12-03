import {rig, pose, place, boil, disc, marker, t, C, frame, spring, put} from './_ov2.js';

// COUNTDOWN TAG, collage OVERLAY (see-through, top band, centre y 410): a die-cut sun-yellow sticker disc with a thick white border slaps on; its numeral ticks
// 3 - 2 - 1 once a second (each tick pops with an overshoot, a tomato ring draws itself round the disc during the second), then GO lands in tomato.
// Props: from (3, 2..5), go (word), x (540), y (410), r (118), life, seed.
export const meta = {duration: 4.8, live: true};
export const defaults = {from: 3, go: 'GO', x: 540, y: 410, r: 118};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 27, from = Math.max(2, Math.min(5, Math.round(props.from ?? defaults.from))), R = props.r ?? defaults.r, x = props.x ?? defaults.x, y = props.y ?? defaults.y, goW = String(props.go ?? defaults.go);
  const root = st.root.append('g'); disc(st, root, R, C.sun, {seed});
  const ring = []; for (let i = 0; i <= 48; i++) { const a = -Math.PI / 2 + i / 48 * Math.PI * 2; ring.push([Math.cos(a) * (R + 30), Math.sin(a) * (R + 30)]); }
  const rg = marker(root, ring, {color: C.crimson, width: 12, seed, wob: .6});
  const nums = []; for (let k = from; k >= 1; k--) { const g = root.append('g'); t(g, 0, 0, String(k), {size: 190, anchor: 'middle'}); nums.push(g); }
  const go = root.append('g'); t(go, 0, 0, goW, {size: goW.length > 3 ? 90 : 130, color: C.crimson, anchor: 'middle'});
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {seed, wob: 30}), [bx, by, br] = boil(fr, seed);
    place(root, x + bx, y + by, -5 + br, p);
    nums.forEach((g, i) => {
      const f0 = 6 + i * 12, a = spring(fr, f0, 5);
      if (!a || fr >= f0 + 12) g.attr('display', 'none'); else put(g, 0, 62, (i % 2 ? 5 : -5) * a.e, Math.max(.2, 1 - .6 * a.e), 1);
    });
    const a = spring(fr, 6 + from * 12, 6); a ? put(go, 0, 46, 6 * a.e, Math.max(.2, 1 - .6 * a.e), 1) : go.attr('display', 'none');
    const k = (fr - 6) / 12; rg.set(k < 0 || k >= from ? 0 : (k % 1) + .02);
  }};
}
