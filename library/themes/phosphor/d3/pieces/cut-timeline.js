import {card, sourced, grow, fade, flick, fmt, mono, cut, box, frame, stroke, picture, loadImages, rule, smooth, easeIn, span, mix, clamp, C} from './_card.js';

// Watching the edit happen in a terminal editor: one track of the raw take across the screen, made of real frames of
// the recording (`images`, evenly spaced over the take; wireframe monitor feeds without), over a mono timecode ruler.
// The pauses (everything between the kept takes, plus head and tail) are struck with lime hatching. A scan beam runs
// left to right; each pause it passes collapses to a bright line and is gone, a cut marker is left on the take that
// follows, the big readout counts down by the seconds removed and the cut counter counts up. Then the kept takes
// slide together into the edited reel, to the same scale, and the readout turns lime.
// With `use: 'project'` this is the video's real edit decision list (props.project.edl: before, after, cuts,
// segments [{in, out, at, length}]); otherwise `before` and `segments` [{in, out}] are drawn and the command line
// says they are illustrative.
// Props: title, unit, use ('project' | ''), images (server paths, frames evenly spaced over the raw take; every
// second one is shown when there are more than 8), a, b (labels of the figure before / after), cutsLabel, removed
// (the words under the seconds removed, false to hide), suffix, decimals, bladeAt, bladeFor (when the beam starts
// and how long it takes to cross), closeAt, closeFor (when the takes close up, and for how long), before, segments
// (fallback), note, index, field, clear.
export const meta = {duration: 4, live: true};
export const defaults = {title: 'One take, *cut* down', unit: 'cut take.raw --silence', note: 'Illustrative data · one take, seconds', index: '16', field: 'paper', clear: false, use: '', images: [], a: 'raw_take', b: 'edited_reel', cutsLabel: 'cuts', removed: 'of pauses cut', suffix: ' s', decimals: 1,
  bladeAt: .4, bladeFor: .8, closeAt: 1.25, closeFor: .5,
  before: 60, segments: [{in: 2, out: 9}, {in: 13, out: 21}, {in: 24, out: 30}, {in: 37, out: 44}, {in: 52, out: 56}]};

const TINT = ['wall', 'plaid', 'skin', 'shade', 'wine', 'hair', 'wall', 'ink'];
const clock = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

export async function mount(el, props = defaults) {
  const edl = props.use === 'project' ? props.project?.edl : null, real = Boolean(edl?.segments?.length);
  const urls = (props.images ?? []).filter(Boolean), cells = urls.length ? Math.min(8, urls.length) : 8;
  const shots = await loadImages(Array.from({length: cells}, (_, c) => urls[Math.min(urls.length - 1, Math.round((c + .5) / cells * urls.length - .5))] ?? null), 270, 600);
  const pg = card(el, sourced(props, defaults, real, {unit: 'cortar esta-grabacion --silencio', note: 'De la lista de cortes de este video'})), {ink, body: g, st} = pg, p = {decimals: props.decimals ?? 1, suffix: props.suffix ?? ''};
  let at = 0; const segs = (real ? edl.segments : props.segments ?? []).map(s => { const o = {in: s.in, out: s.out, len: s.out - s.in, at: s.at ?? at}; at = o.at + o.len; return o; }).filter(s => s.len > 0);
  const before = (real ? edl.before : props.before) || Math.max(...segs.map(s => s.out)), after = (real ? edl.after : null) ?? at, n = segs.length, cuts = (real ? edl.cuts : null) ?? Math.max(0, n - 1);
  const pauses = []; segs.forEach((s, i) => { const from = i ? segs[i - 1].out : 0; if (s.in - from > .001) pauses.push({from, to: s.in}); }); if (n && before - segs[n - 1].out > .001) pauses.push({from: segs[n - 1].out, to: before});
  const k = pg.w / before, x = v => pg.x0 + v * k, sy = pg.y0 + 224, H = Math.min(240, pg.y1 - sy - 98), ry = sy + H + 32, cw = pg.w / cells;
  const big = mono(g, pg.x0, pg.y0 + 112, '', {size: 108, weight: 700, color: ink.fg}), la = mono(g, pg.x0, pg.y0 + 162, props.a, {size: 28, color: ink.sub}), lb = mono(g, pg.x0, pg.y0 + 162, props.b, {size: 28, weight: 700, color: ink.accent});
  const nCuts = mono(g, pg.x1, pg.y0 + 112, '0', {size: 92, weight: 700, anchor: 'end', color: ink.fg}), lc = mono(g, pg.x1, pg.y0 + 162, props.cutsLabel ?? 'cuts', {size: 28, anchor: 'end', color: ink.sub});
  // the strip of frames, drawn once and shown through a window per take and per pause
  const sid = st.uid('film'), film = st.defs.append('g').attr('id', sid);
  shots.forEach((src, c) => picture(st, film, {x: pg.x0 + c * cw + 2, y: sy, w: cw - 4, h: H, image: src, tint: TINT[c % TINT.length], border: false, seed: c + 2}));
  const hid = st.uid('hatch'), pat = st.defs.append('pattern').attr('id', hid).attr('width', 14).attr('height', 14).attr('patternUnits', 'userSpaceOnUse').attr('patternTransform', 'rotate(45)'); pat.append('rect').attr('width', 4).attr('height', 14).attr('fill', ink.accent);
  const slot = frame(g, pg.x0, sy, pg.w, H, ink.line, 2).attr('stroke-dasharray', '8 8');
  const rid = st.uid('reveal'), reveal = st.defs.append('clipPath').attr('id', rid).append('rect').attr('x', pg.x0 - 8).attr('y', sy - 60).attr('height', H + 160).attr('width', 0), strip = g.append('g').attr('clip-path', `url(#${rid})`);
  const piece = (from, to, gap = 0) => { const outer = strip.append('g'), cid = st.uid('win'), w = Math.max(1.5, (to - from) * k - gap); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', x(from)).attr('y', sy).attr('width', w).attr('height', H); const inner = outer.append('g').attr('clip-path', `url(#${cid})`); inner.append('use').attr('href', `#${sid}`); return {outer, inner, w}; };
  const gone = pauses.map(q => { const pc = piece(q.from, q.to); box(pc.inner, x(q.from), sy, pc.w, H, C.night, .7); box(pc.inner, x(q.from), sy, pc.w, H, `url(#${hid})`, .75); const flash = box(pc.outer, x(q.from), sy, pc.w, H, ink.fg, 0); return {...q, ...pc, flash, len: q.to - q.from}; });
  const kept = segs.map((s, i) => { const pc = piece(s.in, s.out, 2); frame(pc.outer, x(s.in) + 1, sy + 1, Math.max(1, pc.w - 2), H - 2, ink.sub, 2); const mark = i ? pc.outer.append('g') : null; if (mark) { box(mark, x(s.in) - 3, sy - 16, 4, H + 32, ink.accent); box(mark, x(s.in) - 9, sy - 24, 16, 12, ink.accent); } return {...s, ...pc, mark}; });
  const step = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600].find(v => before / v <= 5) ?? 600, minor = step / 5, base = rule(g, pg.x0, ry, pg.x1, ry, {width: 2, color: ink.line}), marks = g.append('g');
  for (let v = 0; v <= before + .001; v += minor) { const major = Math.abs(v / step - Math.round(v / step)) < .001; stroke(marks, `M${x(v)} ${ry}v${major ? 18 : 9}`, ink.mute, 2); if (major) mono(marks, x(v), ry + 50, clock(v), {size: 26, color: ink.sub, anchor: !v ? 'start' : x(v) > pg.x1 - 46 ? 'end' : 'middle'}); }
  const reel = box(g, pg.x0, ry - 4, 0, 8, ink.accent);
  const blade = g.append('g'); box(blade, -40, sy - 20, 40, H + 40, ink.accent, .14); stroke(blade, `M0 ${sy - 26}V${sy + H + 26}`, ink.accent, 4); stroke(blade, `M-14 ${sy - 26}H14M-14 ${sy + H + 26}H14`, ink.accent, 4);
  const free = pg.x1 - x(after), mid = x(after) + free / 2, lost = props.removed !== false && free > 270 ? [mono(g, mid, sy + H / 2 - 6, `-${fmt(before - after, p)}`, {size: 46, weight: 700, anchor: 'middle', color: ink.fg}), mono(g, mid, sy + H / 2 + 38, cut(String(props.removed ?? 'de pausas quitadas').toLowerCase(), free - 30, 26), {size: 26, anchor: 'middle', color: ink.sub})] : [];
  const bladeAt = props.bladeAt ?? .4, bladeFor = props.bladeFor ?? .8, closeAt = props.closeAt ?? 1.25, closeFor = props.closeFor ?? .5, when = v => bladeAt + bladeFor * v / before, total = gone.reduce((s, q) => s + q.len, 0) || 1, my = sy + H / 2;
  return {seek(t) {
    pg.seek(t); const arrive = grow(t, pg.T - .08, .34);
    reveal.attr('width', (pg.w + 16) * arrive); base.draw(grow(t, pg.T - .04, .4)); marks.attr('opacity', flick(t, pg.T + .04));
    const bq = span(t, bladeAt, bladeFor); blade.attr('transform', `translate(${mix(pg.x0, pg.x1, bq).toFixed(1)} 0)`).attr('opacity', fade(t, bladeAt - .1, .12) * (1 - fade(t, bladeAt + bladeFor + .02, .16)));
    let removed = 0, made = 0;
    gone.forEach(q => { const d = span(t, when(q.from), .26), s = Math.max(.012, 1 - easeIn(d)); removed += q.len * smooth(span(t, when(q.from), .26)); q.outer.attr('transform', `translate(0 ${my}) scale(1 ${s.toFixed(3)}) translate(0 ${-my})`).attr('opacity', d >= 1 ? 0 : 1); q.flash.attr('opacity', d > .35 ? .85 : 0); });
    slot.attr('opacity', fade(t, bladeAt, .3));
    kept.forEach((s, i) => { const d = smooth(span(t, closeAt + .12 * i / Math.max(1, n), closeFor - .12)); s.outer.attr('transform', `translate(${((x(s.at) - x(s.in)) * d).toFixed(1)} 0)`); if (s.mark) { s.mark.attr('opacity', flick(t, when(s.in), .15)); if (t >= when(s.in)) made++; } });
    const c = smooth(span(t, closeAt, closeFor * .7));
    big.text(fmt(mix(before, after, clamp(removed / total)), p)).attr('fill', c > .5 ? ink.accent : ink.fg).attr('opacity', flick(t, pg.T - .06)); la.attr('opacity', c > .5 ? 0 : flick(t, pg.T)); lb.attr('opacity', c > .5 ? 1 : 0);
    nCuts.text(Math.round(cuts * (n > 1 ? made / (n - 1) : 0))).attr('opacity', flick(t, pg.T)); lc.attr('opacity', flick(t, pg.T + .06));
    reel.attr('width', after * k * grow(t, closeAt + .05, closeFor));
    lost.forEach((l, i) => l.attr('opacity', flick(t, closeAt + closeFor * .6 + i * .08)));
  }};
}
