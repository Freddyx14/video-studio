import {C, F, stage, g, text, measure, up, span, glide, leave} from '../../kit.js';
import {sc, fade, typer, segments, blink, crt} from './_local.js';

// A viewfinder HUD in the four corners of the footage, inside the app-safe zone: each corner bracket draws, its first
// line types in lime mono capitals and the lines after it in off-white; the top corners carry a blinking record square,
// the bottom ones a stepping level bar. Optional `mark`: a chip at the top centre. Props: topLeft, topRight,
// bottomLeft, bottomRight ('\n' = new line), mark, inset (from the frame's sides, at least 70), top, bottom, color
// (ink = off-white type | paper = dark type), ground ('soft' = a dark patch behind each corner | 'none').
export const meta = {duration: 4, live: true};
export const defaults = {topLeft: 'rec\nbehind the build', topRight: 'cam 01\none take', bottomLeft: 'keep\nwatching', bottomRight: 'part 01\nof 03', mark: '', inset: 70, top: 270, bottom: 1430, color: 'ink', ground: 'soft'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), light = /paper|white/.test(props.color ?? ''), fg = light ? C.paper : C.ink, bg = light ? C.ink : C.night, acc = light ? C.blush : C.crimson, soft = props.ground !== 'none', inx = Math.max(70, props.inset ?? 70), T = Math.max(240, props.top ?? 270), B = Math.min(1450, props.bottom ?? 1430);
  const o1 = {font: F.mono, weight: 700, track: .08}, o2 = {font: F.mono, weight: 500, track: 0}, root = g(st);
  const spots = [['topLeft', 0, 0], ['topRight', 1, 0], ['bottomLeft', 0, 1], ['bottomRight', 1, 1]].filter(s => props[s[0]]).map(([key, r, b], i) => {
    const x = r ? (b ? Math.min(945, 1080 - inx) : 1080 - inx) : inx, dir = r ? -1 : 1, anchor = r ? 'end' : 'start', grp = root.append('g');
    const strs = String(props[key]).split('\n').map((s, j) => j ? sc(s, false) : up(s)), n = strs.length, w0 = measure(strs[0], 30, o1), tw = Math.max(w0 + (b ? 0 : 32), ...strs.slice(1).map(s => measure(s, 32, o2)), 130), H = 62 + (n - 1) * 42 + (b ? 28 : 0), y = b ? B - H : T;
    if (soft) grp.append('rect').attr('x', r ? x - tw - 44 : x).attr('y', y).attr('width', tw + 44).attr('height', H + 8).attr('fill', bg).attr('fill-opacity', .84);
    const br = grp.append('path').attr('fill', 'none').attr('stroke', acc).attr('stroke-width', 6), tx = x + dir * 22;
    const led = b ? null : grp.append('rect').attr('x', r ? tx - w0 - 32 : tx).attr('y', y + 23).attr('width', 18).attr('height', 18).attr('fill', acc);
    const t0 = typer(grp, b || r ? tx : tx + 32, y + 42, strs[0], {...o1, size: 30, color: acc, anchor});
    const rest = strs.slice(1).map((s, j) => typer(grp, tx, y + 86 + j * 42, s, {...o2, size: 32, color: fg, anchor}));
    const bar = b ? segments(grp, r ? tx - 120 : tx, y + H - 20, 120, 10, 8, {color: acc, off: light ? C.umber : C.rule, gap: 4}) : null;
    if (!soft) grp.attr('filter', st.url(light ? 'shade' : 'halo'));
    return {grp, br, t0, rest, led, bar, at: i * .14, x, dir, edge: b ? y + H + 8 : y, vy: b ? -1 : 1, cy: y + H / 2, cx: x + dir * (tw + 44) / 2};
  });
  const mark = props.mark ? up(props.mark) : '', mw = measure(`[ ${mark} ]`, 34, o1) + 44, mg = mark ? g(st) : null;
  if (mg) { mg.append('rect').attr('x', 540 - mw / 2).attr('y', T - 4).attr('width', mw).attr('height', 62).attr('fill', bg).attr('stroke', acc).attr('stroke-width', 3); text(mg, 540, T + 39, `[ ${mark} ]`, {...o1, size: 34, color: fg, anchor: 'middle'}); }
  const life = props.life ?? meta.duration;
  return {seek(t) {
    const q = leave(t, life, .28);
    spots.forEach(s => { const k = glide(span(t, s.at, .35)), L = 20 + 40 * k, off = (1 - k) * 46;
      crt(s.grp, s.cx, s.cy, q); if (q <= 0) s.grp.attr('opacity', fade(t, s.at));
      const px = s.x - s.dir * off, py = s.edge - s.vy * off; s.br.attr('d', `M${px} ${py + s.vy * L}V${py}H${px + s.dir * L}`);
      s.t0.seek(t, s.at + .2, null, 30); s.rest.forEach((r, j) => r.seek(t, s.at + .45 + j * .3, null, 36)); s.led?.attr('opacity', .2 + .8 * blink(t, 1.2)); s.bar?.set(((Math.floor((t + s.at) * 6) % 8) + 1) / 8 * glide(span(t, s.at + .3, .3))); });
    if (mg) { crt(mg, 540, T + 27, q); if (q <= 0) mg.attr('opacity', fade(t, .5)); }
  }};
}
