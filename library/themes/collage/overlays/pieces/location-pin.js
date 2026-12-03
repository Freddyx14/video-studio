import {rig, pose, place, boil, sheet, t, C, F, text, measure, frame, spring, put, px} from './_ov.js';

// LOCATION PIN, collage OVERLAY (see-through, top band, map scrap centre 330, 410): a torn scrap of map (sand paper, creases, a dashed road and a river
// strip in sky blue) lands first; a tomato paper pin drops onto it from above and bounces twice, its shadow squashing; a white place-name strip slaps
// on below. Props: place, sub (small line, optional), x (330), y (410), life, seed.
export const meta = {duration: 3.6, live: true};
export const defaults = {place: 'Lisbon', sub: 'Portugal', x: 330, y: 410};
const PIN = 'M0 0 C-36 -46 -50 -76 -50 -98 A50 50 0 1 1 50 -98 C50 -76 36 -46 0 0Z';

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 16, x = props.x ?? defaults.x, y = props.y ?? defaults.y, name = String(props.place ?? defaults.place), sub = String(props.sub ?? defaults.sub);
  const root = st.root.append('g'), map = root.append('g'), W = 520, H = 300; sheet(st, map, W, H, {fill: C.stone, torn: 'tblr', seed, lift: 2});
  map.append('path').attr('d', `M${-W / 2 + 10} 60 C-120 20 -40 110 60 70 S${W / 2 - 10} 20 ${W / 2 - 10} 30`).attr('fill', 'none').attr('stroke', C.sky).attr('stroke-opacity', .55).attr('stroke-width', 26).attr('stroke-linecap', 'round');
  map.append('path').attr('d', 'M-210 -90 L-90 -20 L40 -110 L170 -40 L220 -100').attr('fill', 'none').attr('stroke', C.umber).attr('stroke-opacity', .7).attr('stroke-width', 5).attr('stroke-dasharray', '14 11').attr('stroke-linecap', 'round');
  map.append('path').attr('d', 'M-130 -150 L-110 150 M70 -150 L110 150').attr('stroke', C.umber).attr('stroke-opacity', .22).attr('stroke-width', 3).attr('fill', 'none');
  const shadow = root.append('ellipse').attr('rx', 36).attr('ry', 11).attr('fill', C.ink).attr('opacity', .3);
  const pin = root.append('g'); const pb = pin.append('g'); pb.append('path').attr('d', PIN).attr('fill', C.crimson).attr('stroke', C.card).attr('stroke-width', 8).attr('stroke-linejoin', 'round').attr('paint-order', 'stroke');
  pb.append('circle').attr('cy', -98).attr('r', 19).attr('fill', C.card);
  const nw = Math.max(measure(name, 54, {font: F.head, weight: 900}), measure(sub, 28, {font: F.mono, weight: 500}) + 8) + 70, lab = root.append('g');
  sheet(st, lab, nw, sub ? 128 : 96, {fill: C.card, torn: 'lr', seed: seed + 4, lift: 2}); t(lab, 0, sub ? -4 : 18, name, {size: 54, anchor: 'middle'}); if (sub) text(lab, 0, 44, sub.toUpperCase(), {font: F.mono, weight: 500, size: 26, color: C.umber, anchor: 'middle', track: .1});
  const tipX = 40, tipY = 70;
  return {seek(t_) {
    const fr = frame(t_), pm = pose(fr, 1, outF, {from: [-520, 0], seed, wob: 5}), [bx, by, br] = boil(fr, seed);
    place(map, x + bx, y + by, -2 + br, pm);
    const f = outF != null && fr > outF ? 1 : 0, tt = fr - 6, drop = tt < 0 ? null : tt < 5 ? -(1 - tt / 5) * 420 : tt < 8 ? -Math.abs(Math.sin((tt - 5) / 3 * Math.PI)) * 46 : tt < 10 ? -Math.abs(Math.sin((tt - 8) / 2 * Math.PI)) * 14 : 0;
    if (drop == null || (f && pm?.op < .02)) { pin.attr('display', 'none'); shadow.attr('display', 'none'); }
    else { const fall = pm && f ? pm : {dx: 0, dy: 0, rot: 0, op: 1}; put(pin, x + tipX + fall.dx + bx, y + tipY + drop + fall.dy + by, (f ? fall.rot : 0) + br, 1, fall.op); const sq = 1 - (-drop) / 460;
      put(shadow, x + tipX + fall.dx, y + tipY + 4 + fall.dy, 0, Math.max(.4, sq), fall.op); }
    const lp = pose(fr, 11, outF, {from: [0, 140], seed: seed + 5, lag: 2, wob: 7}); place(lab, x + 70 + bx, y + H / 2 + 20 + by, 2 + br, lp);
  }};
}
