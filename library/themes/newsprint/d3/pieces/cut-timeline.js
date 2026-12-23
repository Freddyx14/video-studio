import {sampleArt} from '../../art.js';
import {card, sourced, fade, grow, pop, sway, enter, fmt, num, fig, say, rect, dot, slab, path, loadImages, smooth, easeIn, span, mix, clamp, hash, halftone, C, TINTS} from './_card.js';

// Watching the edit happen inside an editing app: a dark editor surface with ONE clip track of the raw take, made of
// real frames of the recording (`images`, evenly spaced over the take) over its voice waveform and a mono time ruler.
// A "quitar silencios" toggle flips on, the pauses light up red, a playhead runs left to right and each pause it
// passes drops off the track, leaving a red cut mark, while the big figure above counts down by the seconds removed
// and the red cut counter counts up. Then the kept clips snap together into the edited reel, to the same scale, so it
// ends as much shorter as the edit really is, and the figure's label flips from `a` to `b`.
// With `use: 'project'` this is the video's real edit decision list (props.project.edl: before, after, cuts,
// segments [{in, out, at, length}]); otherwise `before` and `segments` [{in, out}] are drawn and the section strip
// says they are illustrative. With no `images` the frames are halftone prints.
// Props: title, unit, use ('project' | ''), images (server paths, frames evenly spaced over the raw take; every
// second one is shown when there are more than 8), a, b (labels of the figure before / after), cutsLabel, removed
// (the words under the seconds removed, false to hide), suffix, decimals, bladeAt, bladeFor (when the playhead starts
// and how long it takes to cross), closeAt, closeFor (when the clips snap together, and for how long), before,
// segments (fallback), note, index, field, clear.
export const meta = {duration: 4, live: true};
export const defaults = {title: 'One take, *cut* down', unit: 'Illustrative · one take, seconds', note: 'Illustrative data', index: '16', field: 'paper', clear: false, use: '', images: [], a: 'Raw take', b: 'Edited reel', cutsLabel: 'Cuts', removed: 'of pauses cut', suffix: ' s', decimals: 1,
  bladeAt: .3, bladeFor: .8, closeAt: 1.15, closeFor: .5,
  before: 60, segments: [{in: 2, out: 9}, {in: 13, out: 21}, {in: 24, out: 30}, {in: 37, out: 44}, {in: 52, out: 56}]};

const TINT = ['wall', 'plaid', 'skin', 'shade', 'wine', 'hair', 'wall', 'ink'];
const clock = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

export async function mount(el, props = defaults) {
  const edl = props.use === 'project' ? props.project?.edl : null, real = Boolean(edl?.segments?.length);
  const pg = card(el, sourced(props, defaults, real, {unit: 'Esta grabación · segundos', note: 'De la lista de cortes de este video'})), {ink, body: g, st} = pg, p = {decimals: props.decimals ?? 1, suffix: props.suffix ?? ''};
  let at = 0; const segs = (real ? edl.segments : props.segments ?? []).map(s => { const o = {in: s.in, out: s.out, len: s.out - s.in, at: s.at ?? at}; at = o.at + o.len; return o; }).filter(s => s.len > 0);
  const before = (real ? edl.before : props.before) || Math.max(...segs.map(s => s.out)), after = (real ? edl.after : null) ?? at, n = segs.length, cuts = (real ? edl.cuts : null) ?? Math.max(0, n - 1);
  const pauses = []; segs.forEach((s, i) => { const from = i ? segs[i - 1].out : 0; if (s.in - from > .001) pauses.push({from, to: s.in}); }); if (n && before - segs[n - 1].out > .001) pauses.push({from: segs[n - 1].out, to: before});
  const hot = ink.hot;
  // the figure and the counter, on the board
  const big = num(g, pg.x0, pg.y0 + 108, '', {size: 126, color: ink.fg}), la = say(g, pg.x0 + 4, pg.y0 + 152, props.a, 420, {size: 32, color: ink.fg}), lb = say(g, pg.x0 + 4, pg.y0 + 152, props.b, 420, {size: 32, color: ink.accent});
  const counter = g.append('g'); dot(counter, pg.x1 - 84, pg.y0 + 74, 78, hot).attr('filter', st.url('lift'));
  const nCuts = num(counter, pg.x1 - 84, pg.y0 + 80, '0', {size: 70, anchor: 'middle', color: C.card}); say(counter, pg.x1 - 84, pg.y0 + 118, props.cutsLabel ?? 'Cuts', 118, {size: 26, anchor: 'middle', color: C.card});
  // the editor
  const AY = pg.y0 + 182, AH = pg.y1 - AY + 8, app = g.append('g'); slab(st, app, pg.x0, AY, pg.w, AH, {fill: C.night, r: 36});
  const x0 = pg.x0 + 28, W = pg.w - 56, k = W / before, x = v => x0 + v * k;
  [0, 1, 2].forEach(i => dot(app, pg.x0 + 38 + i * 28, AY + 40, 9, i ? C.umber : hot));
  say(app, pg.x1 - 140, AY + 50, 'quitar silencios', 340, {size: 28, weight: 700, anchor: 'end', color: C.card});
  const track = rect(app, pg.x1 - 122, AY + 15, 94, 50, C.umber, 25), knob = dot(app, pg.x1 - 97, AY + 40, 19, C.card);
  const sy = AY + 96, waveH = 62, H = Math.max(96, Math.min(172, AH - 96 - waveH - 84)), band = H + waveH, ry = sy + band + 18;
  const urls = (props.images ?? []).filter(Boolean), cells = urls.length ? Math.min(8, urls.length) : 8, cw = W / cells;
  const shots = await loadImages(Array.from({length: cells}, (_, c) => urls[Math.min(urls.length - 1, Math.round((c + .5) / cells * urls.length - .5))] ?? null), Math.round(cw * 2.5), Math.round(H * 2.5));
  const sid = st.uid('film'), film = st.defs.append('g').attr('id', sid);
  rect(film, x0, sy, W, band, C.night2);
  shots.forEach((src, c) => {
    const fx = x0 + c * cw + 1.5, fw = cw - 3;
    if (src) film.append('image').attr('href', src).attr('x', fx).attr('y', sy).attr('width', fw).attr('height', H).attr('preserveAspectRatio', 'xMidYMid slice');
    else film.append('image').attr('href', sampleArt(TINTS[TINT[c % TINT.length]], {w: fw, h: H, seed: c, ink: C.ink, light: C.paper ?? C.surface ?? C.cream ?? C.white})).attr('x', fx).attr('y', sy).attr('width', fw).attr('height', H).attr('preserveAspectRatio', 'xMidYMid slice');
  });
  const quiet = v => pauses.some(q => v >= q.from && v <= q.to);
  for (let i = 0; i < W / 9 - 1; i++) { const v = (i + .5) * 9 / k, h = quiet(v) ? 5 : 12 + hash(i, 3) * 42; rect(film, x0 + i * 9 + 2, sy + H + waveH / 2 - h / 2, 5, h, C.card, 2.5); }
  const slot = rect(g, x0, sy, 0, band, C.night2, 10);
  const strip = g.append('g');
  const piece = (from, to, gap = 0) => { const outer = strip.append('g'), cid = st.uid('win'), w = Math.max(2, (to - from) * k - gap); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', x(from)).attr('y', sy).attr('width', w).attr('height', band).attr('rx', Math.min(12, w / 3)); const inner = outer.append('g').attr('clip-path', `url(#${cid})`); inner.append('use').attr('href', `#${sid}`); return {outer, inner, w}; };
  const gone = pauses.map(q => { const pc = piece(q.from, q.to); const veil = rect(pc.inner, x(q.from), sy, pc.w, band, hot, 0, 0); return {...q, ...pc, veil, len: q.to - q.from}; });
  const kept = segs.map((s, i) => { const pc = piece(s.in, s.out, 3), frame = rect(pc.outer, x(s.in) + 1.5, sy + 1.5, Math.max(0, pc.w - 3), band - 3, 'none', Math.min(11, pc.w / 3)).attr('stroke', C.card).attr('stroke-width', 3), mark = i ? rect(pc.outer, x(s.in) - 3, sy - 10, 6, band + 20, hot, 3) : null; return {...s, ...pc, frame, mark}; });
  const step = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600].find(v => before / v <= 5) ?? 600, minor = step / 3 >= 5 ? step / 3 : step / 2, ticks = g.append('g');
  for (let v = 0; v <= before + .001; v += minor) { const major = Math.abs(v / step - Math.round(v / step)) < .001; rect(ticks, x(v) - (v ? 1.5 : 0), ry, 3, major ? 14 : 8, C.mute); if (major) fig(ticks, x(v), ry + 44, clock(v), {size: 24, color: C.rule, anchor: !v ? 'start' : x(v) > x0 + W - 40 ? 'end' : 'middle'}); }
  const reel = rect(g, x0, ry - 6, 0, 10, hot, 5);
  const blade = g.append('g'); rect(blade, -3, sy - 8, 6, band + 20, C.card, 3); path(blade, `M -15 ${sy - 28} H 15 V ${sy - 15} L 0 ${sy - 2} L -15 ${sy - 15} Z`, {fill: C.card});
  const free = x0 + W - x(after), mid = x(after) + free / 2, lost = props.removed !== false && free > 250 ? g.append('g') : null;
  if (lost) { num(lost, mid, sy + band / 2, `−${fmt(before - after, p)}`, {size: 52, anchor: 'middle', color: C.card}); say(lost, mid, sy + band / 2 + 42, props.removed ?? 'de pausas quitadas', free - 30, {size: 26, weight: 700, anchor: 'middle', color: C.rule}); }
  const bladeAt = props.bladeAt ?? .3, bladeFor = props.bladeFor ?? .8, closeAt = props.closeAt ?? 1.15, closeFor = props.closeFor ?? .5, when = v => bladeAt + bladeFor * v / before, total = gone.reduce((s, q) => s + q.len, 0) || 1;
  return {seek(t) {
    pg.seek(t); enter(app, t, pg.T - .12, 500, AY + AH / 2, {tilt: 3, dy: 110, from: .85});
    const arrive = pop(t, pg.T, .4); strip.attr('opacity', fade(t, pg.T, .15)).attr('transform', `translate(${((1 - arrive) * 300).toFixed(1)} 0)`); ticks.attr('opacity', fade(t, pg.T + .1));
    const on = pop(t, bladeAt - .14, .35); knob.attr('cx', pg.x1 - 97 + 44 * on); track.attr('fill', t > bladeAt - .12 ? hot : C.umber);
    const bq = span(t, bladeAt, bladeFor); blade.attr('transform', `translate(${mix(x0, x0 + W, bq).toFixed(1)} 0)`).attr('opacity', fade(t, bladeAt - .1, .12) * (1 - fade(t, bladeAt + bladeFor + .02, .16)));
    let removed = 0, made = 0;
    gone.forEach((q, i) => { const d = span(t, when(q.from), .3), a = easeIn(d); removed += q.len * smooth(span(t, when(q.from), .26)); q.veil.attr('opacity', .8 * fade(t, bladeAt - .08 + i * .02, .15)); q.outer.attr('transform', `translate(0 ${(a * 190 - Math.sin(d * Math.PI) * 34).toFixed(1)}) rotate(${(a * (i % 2 ? 14 : -14)).toFixed(1)} ${x((q.from + q.to) / 2)} ${sy + band / 2})`).attr('opacity', 1 - a); });
    slot.attr('width', W * fade(t, bladeAt, .3));
    kept.forEach((s, i) => { const from = closeAt + .12 * i / Math.max(1, n), d = span(t, from, closeFor), e = d <= 0 ? 0 : pop(t, from, closeFor * 1.15), bob = Math.sin(clamp(d) * Math.PI) * -14 + (t > closeAt + closeFor + .3 ? Math.max(0, Math.sin(t * 5 - i * .8)) ** 6 * -6 : 0); s.outer.attr('transform', `translate(${((x(s.at) - x(s.in)) * e).toFixed(1)} ${bob.toFixed(1)})`); s.frame.attr('opacity', fade(t, bladeAt, .2)); if (s.mark) { s.mark.attr('opacity', fade(t, when(s.in), .1)); if (t >= when(s.in)) made++; } });
    const c = smooth(span(t, closeAt, closeFor * .7));
    big.text(fmt(mix(before, after, clamp(removed / total)), p)).attr('fill', c > .5 ? ink.accent : ink.fg).attr('opacity', fade(t, pg.T - .06, .2)); la.attr('opacity', fade(t, pg.T) * (1 - c)); lb.attr('opacity', c);
    enter(counter, t, pg.T + .06, pg.x1 - 84, pg.y0 + 74, {tilt: 40, dy: 0, from: .2, rest: -6 + sway(t, 1, 2.4) * 3}); nCuts.text(Math.round(cuts * (n > 1 ? made / (n - 1) : 0)));
    reel.attr('width', after * k * grow(t, closeAt + .05, closeFor));
    if (lost) enter(lost, t, closeAt + closeFor * .7, mid, sy + band / 2, {tilt: 16, dy: 0, from: .4});
  }};
}
