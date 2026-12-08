import {C, F, stage, g, text, measure, span, POP, leave} from '../../kit.js';
import {sc, labelW, box, spring, heartD} from './_local.js';

// App status chips in the four corners of the footage, inside the app-safe zone: each pops in with its own live part
// (a blinking record dot, a flipping toggle, a beating heart, bouncing level bars), a first line in mono capitals and
// further lines in heavy grotesque. Optional `mark`: a word in a black island pill near the top centre.
// Props: topLeft, topRight, bottomLeft, bottomRight ('\n' = new line), mark, inset (from the frame's sides, at least 70),
// top, bottom, color (ink = white chips | paper = dark chips), ground ('none' removes the chips).
export const meta = {duration: 4, live: true};
export const defaults = {topLeft: 'Live\nBehind the build', topRight: 'Raw\nOne take', bottomLeft: 'Keep\nwatching', bottomRight: 'Part 01\nof 03', mark: '', inset: 70, top: 270, bottom: 1430, color: 'ink', ground: 'soft'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), dark = /paper|white/.test(props.color ?? ''), fg = dark ? C.paper : C.ink, bg = dark ? C.night : C.card, chip = props.ground !== 'none', inx = Math.max(70, props.inset ?? 70), T = Math.max(254, props.top ?? 270), B = Math.min(1440, props.bottom ?? 1430);
  const mo = {font: F.mono, weight: 700, track: .06}, go = {font: F.grot, weight: 800}, icon = 58;
  let topH = 0;
  const spots = [['topLeft', 0, 0], ['topRight', 1, 0], ['bottomLeft', 0, 1], ['bottomRight', 1, 1]].map(([key, r, b], k) => {
    if (!props[key]) return null;
    const ls = String(props[key]).split('\n'), rest = ls.slice(1).map(s => sc(s, false)), tw = Math.max(labelW(ls[0], 26, mo), ...rest.map(s => measure(s, 34, go))), w = tw + icon + 78, h = 76 + rest.length * 42 + (rest.length ? 8 : 0);
    const edge = b && r ? Math.min(1080 - inx, 945) : 1080 - inx, x = r ? edge - w : inx, y = b ? B - h : T, grp = g(st), my = y + h / 2, ix = x + 24 + icon / 2;
    if (!b) topH = Math.max(topH, h);
    if (chip) box(grp, x, y, w, h, {fill: bg, r: Math.min(38, h / 2), shadow: st.url('lift')});
    const halo = chip ? null : st.url(dark ? 'shade' : 'halo'), tx = x + icon + 50;
    const a = text(grp, tx, rest.length ? y + 46 : my + 9, ls[0].toUpperCase(), {...mo, size: 26, color: C.crimson}); if (halo) a.attr('filter', halo);
    rest.forEach((s, j) => { const n = text(grp, tx, y + 90 + j * 42, s, {...go, size: 34, color: fg}); if (halo) n.attr('filter', halo); });
    let live;
    if (k === 0) { grp.append('circle').attr('cx', ix).attr('cy', my).attr('r', 26).attr('fill', 'none').attr('stroke', C.crimson).attr('stroke-width', 5); const d = grp.append('circle').attr('cx', ix).attr('cy', my).attr('fill', C.crimson); live = t => d.attr('r', 11 + 5 * Math.abs(Math.sin(t * 3.4))); }
    else if (k === 1) { const tr = box(grp, ix - 29, my - 17, 58, 34, {fill: C.crimson, r: 17}), kn = grp.append('circle').attr('cy', my).attr('r', 13).attr('fill', C.card); live = t => { const u = t % 1.8, on = u < 1.2, p = POP(span(u, on ? 0 : 1.2, .35)); kn.attr('cx', ix + (on ? -12 + 24 * p : 12 - 24 * p)); tr.attr('fill', on ? C.crimson : C.mute); }; }
    else if (k === 2) { const hp = grp.append('path').attr('d', heartD(54)).attr('fill', C.crimson); live = t => hp.attr('transform', `translate(${ix} ${my + 2}) scale(${(1 + .18 * Math.max(0, Math.sin(t * 6.5))).toFixed(3)})`); }
    else { const bars = [0, 1, 2, 3].map(i => box(grp, ix - 28 + i * 16, my, 9, 10, {fill: C.crimson, r: 4})); live = t => bars.forEach((n, i) => { const v = 14 + 34 * Math.abs(Math.sin(t * (4 + i) + i * 1.7)); n.attr('y', my + 24 - v).attr('height', v); }); }
    return {live, go: spring(grp, {cx: x + w / 2, cy: my, at: k * .12, dx: r ? 200 : -200, dy: b ? 80 : -80, from: .5, rot: r ? 12 : -12, tilt: r ? 1.2 : -1.2, bob: 3, phase: k * 1.6})};
  }).filter(Boolean);
  let mk = null;
  if (props.mark) {
    const s = sc(props.mark), w = measure(s, 46, go) + 110, y = topH ? T + topH + 26 : T, grp = g(st);
    box(grp, 540 - w / 2, y, w, 86, {fill: C.night, r: 43, shadow: st.url('lift')}); grp.append('circle').attr('cx', 540 - w / 2 + 44).attr('cy', y + 43).attr('r', 11).attr('fill', C.crimson); text(grp, 540 + 20, y + 59, s, {...go, size: 46, color: C.card, anchor: 'middle'});
    mk = spring(grp, {cx: 540, cy: y + 43, at: .45, dy: -110, from: .3, rot: 0, bob: 3});
  }
  const life = props.life ?? meta.duration;
  return {seek(t) {
    const out = leave(t, life, .28) > 0 ? life - .28 : null;
    spots.forEach(s => { s.go(t, out); s.live(t); }); mk?.(t, out);
  }};
}
