import {card, sourced, grow, fade, flick, fmt, mono, box, frame, stroke, hash, reticle, smooth, span, mix} from './_card.js';

// A buffer edit: the recording is a top track of signal bars, the kept takes lit off-white and the pauses dim and
// dashed. A scan line marks the takes, then each is copied down in hard steps, turns lime and packs against the one
// before, so the lower track is as much shorter as the edit really is. Both lengths read out in mono, with the cut
// count and the seconds freed. With `use: 'project'` this is the video's real edit decision list (props.project.edl:
// before, after, cuts, segments [{in, out, at, length}]); otherwise `before` and `segments` [{in, out}] are drawn and
// the command line should say they are illustrative.
// Props: title, unit, use ('project' | ''), before, segments, a, b (track names), suffix, decimals, cutAt (when the
// takes drop), note, index, field, clear.
export const meta = {duration: 4, live: true};
export const defaults = {title: 'Raw take in, *reel* out', unit: 'pack take.raw > reel.mp4', note: 'Illustrative data · one take, to scale', index: '12', field: 'paper', clear: false, use: '', a: 'raw_take', b: 'edited_reel', suffix: ' s', decimals: 1, cutAt: .6,
  before: 60, segments: [{in: 2, out: 9}, {in: 13, out: 21}, {in: 24, out: 30}, {in: 37, out: 44}, {in: 52, out: 56}]};

export function mount(el, props = defaults) {
  const edl = props.use === 'project' ? props.project?.edl : null, real = Boolean(edl?.segments?.length);
  const pg = card(el, sourced(props, defaults, real, {unit: 'empacar esta-toma > reel', note: 'De la lista de cortes de este video'})), {ink, body: g, st} = pg, p = {decimals: props.decimals ?? 1, suffix: props.suffix ?? ''};
  let at = 0; const segs = (real ? edl.segments : props.segments).map(s => { const o = {in: s.in, out: s.out, len: s.out - s.in, at: s.at ?? at}; at = o.at + o.len; return o; });
  const before = (real ? edl.before : props.before) || Math.max(...segs.map(s => s.out)), after = (real ? edl.after : null) ?? at, cuts = real ? edl.cuts ?? segs.length - 1 : segs.length - 1, k = pg.w / before, H = 112;
  const ya = pg.y0 + 136, yb = ya + H + 100, x = v => pg.x0 + v * k;
  const bars = (parent, x0, y, w, color, seed) => { let d = ''; for (let q = 4; q < w - 3; q += 7) { const h = 8 + H * .34 * hash(seed * 53 + q, 2); d += `M${(x0 + q).toFixed(1)} ${(y + H / 2 - h).toFixed(1)}V${(y + H / 2 + h).toFixed(1)}`; } return stroke(parent, d, color, 4); };
  const la = mono(g, pg.x0, ya - 30, props.a, {size: 30, color: ink.sub}), fa = mono(g, pg.x1, ya - 26, '', {size: 80, weight: 700, anchor: 'end', color: ink.fg});
  const lb = mono(g, pg.x0, yb + H + 66, props.b, {size: 30, weight: 700, color: ink.accent}), fb = mono(g, pg.x1, yb + H + 94, '', {size: 100, weight: 700, anchor: 'end', color: ink.accent}).attr('filter', st.url('glow'));
  const rawG = g.append('g'); frame(rawG, pg.x0, ya, pg.w, H, ink.line, 2); stroke(rawG, `M${pg.x0} ${ya + H / 2}H${pg.x1}`, ink.mute, 3).attr('stroke-dasharray', '4 9');
  const kept = segs.map((s, i) => { const o = rawG.append('g'), w = Math.max(6, s.len * k); box(o, x(s.in), ya + 3, w, H - 6, ink.bg); bars(o, x(s.in), ya, w, ink.fg, i + 1); frame(o, x(s.in), ya + 3, w, H - 6, ink.fg, 2); return o; });
  const slot = frame(g, pg.x0, yb, pg.w, H, ink.line, 2).attr('stroke-dasharray', '8 8');
  const movers = segs.map((s, i) => { const o = g.append('g'), w = Math.max(5, s.len * k - 3); box(o, 0, 3, w, H - 6, ink.bg); box(o, 0, 3, w, H - 6, ink.accent, .16); bars(o, 0, 0, w, ink.accent, i + 1); frame(o, 0, 3, w, H - 6, ink.accent, 2.5); return o; });
  const scan = box(g, pg.x0, ya - 14, 4, H + 28, ink.accent, 0), end = reticle(g, pg.x0, yb, Math.max(40, after * k), H, {from: 36, len: 22});
  const info = `[ ${cuts} cortes ]  -${fmt(before - after, p)} libres`, side = mono(g, pg.x0, pg.y1 - 6, '', {size: 32, color: ink.fg});
  return {seek(t) {
    pg.seek(t); const q = grow(t, pg.T, .4), c = props.cutAt ?? .6;
    rawG.attr('opacity', flick(t, pg.T)); slot.attr('opacity', flick(t, pg.T + .1));
    const s0 = span(t, pg.T + .05, c - pg.T); scan.attr('x', pg.x0 + pg.w * s0 - 2).attr('opacity', s0 > 0 && s0 < 1 ? 1 : 0);
    kept.forEach((o, i) => o.attr('opacity', (s0 * before >= segs[i].in ? 1 : .35) * mix(1, .3, fade(t, c + .1, .4))));
    movers.forEach((m, i) => { const s = segs[i], d = smooth(span(t, c + .1 * i, .36)), step = Math.round(d * 8) / 8; m.attr('opacity', t >= c + .1 * i ? 1 : 0).attr('transform', `translate(${mix(x(s.in), x(s.at), step).toFixed(1)} ${mix(ya, yb, step).toFixed(1)})`); });
    const done = c + .1 * segs.length + .3;
    end.set(span(t, done, .35));
    fa.text(fmt(before * q, p)).attr('opacity', flick(t, pg.T)); la.attr('opacity', flick(t, pg.T + .06));
    const qb = grow(t, c + .1, .1 * segs.length + .3); fb.text(fmt(mix(before, after, qb), p)).attr('opacity', flick(t, c)); lb.attr('opacity', flick(t, c + .1));
    const s1 = span(t, done, .4); side.text(info.slice(0, Math.round(info.length * s1)) + (s1 > 0 && s1 < 1 ? '█' : ''));
  }};
}
