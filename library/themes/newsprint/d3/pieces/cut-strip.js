import {card, sourced, fade, grow, pop, sway, enter, fmt, num, say, rect, dot, slab, path, chip, smooth, span, mix, C} from './_card.js';

// A raw take as a roll of tickets, drawn to one scale: the long strip feeds off its spool, red scissors run along it
// snipping at every cut, the kept stubs (ink) tear free, tumble down and click together into a shorter red strip,
// while the pauses stay behind as pale scraps. Both lengths count on price tags, with the cuts and time removed on a
// red chip. With `use: 'project'` this is the video's real edit decision list (props.project.edl: before, after,
// cuts, segments [{in, out, at, length}]); otherwise `before` and `segments` [{in, out}] are drawn and the section
// strip should say they are illustrative.
// Props: title, unit, use ('project' | ''), before, segments, a, b (strip names), suffix, decimals, cutAt (when the
// stubs drop), note, index, field, clear.
export const meta = {duration: 4, live: true};
export const defaults = {title: 'Raw take in, *reel* out', unit: 'Illustrative · one take, to scale', note: 'Illustrative data', index: '12', field: 'paper', clear: false, use: '', a: 'Raw take', b: 'Edited reel', suffix: ' s', decimals: 1, cutAt: .42,
  before: 60, segments: [{in: 2, out: 9}, {in: 13, out: 21}, {in: 24, out: 30}, {in: 37, out: 44}, {in: 52, out: 56}]};

export function mount(el, props = defaults) {
  const edl = props.use === 'project' ? props.project?.edl : null, real = Boolean(edl?.segments?.length);
  const pg = card(el, sourced(props, defaults, real, {unit: 'Esta toma · a escala', note: 'De la lista de cortes de este video'})), {ink, body: g, st} = pg, p = {decimals: props.decimals ?? 1, suffix: props.suffix ?? ''};
  let at = 0; const segs = (real ? edl.segments : props.segments).map(s => { const o = {in: s.in, out: s.out, len: s.out - s.in, at: s.at ?? at}; at = o.at + o.len; return o; });
  const before = (real ? edl.before : props.before) || Math.max(...segs.map(s => s.out)), after = (real ? edl.after : null) ?? at, cuts = real ? edl.cuts ?? segs.length - 1 : segs.length - 1, k = pg.w / before, H = 112;
  const ya = pg.y0 + 168, yb = ya + H + 120, x = v => pg.x0 + v * k;
  const tagOf = (y, name, hot) => {
    const t = g.append('g'), w = 400; slab(st, t, pg.x0, y, w, 124, {r: 22, fill: hot ? C.ink : C.card}); dot(t, pg.x0 + 32, y + 62, 11, hot ? C.paper : C.fog);
    const n = num(t, pg.x0 + 62, y + 90, '', {size: 78, color: hot ? C.card : C.ink}); say(t, pg.x0 + w + 28, y + 76, name, pg.w - w - 34, {size: 40, color: hot ? ink.accent : ink.fg}); return {t, n, y};
  };
  const ta = tagOf(pg.y0 + 4, props.a, false), tb = tagOf(yb + H + 24, props.b, true);
  const raw = g.append('g'); slab(st, raw, pg.x0, ya, pg.w, H, {r: 10});
  for (let hx = pg.x0 + 14; hx < pg.x1 - 10; hx += 30) { dot(raw, hx, ya + 11, 4, C.fog); dot(raw, hx, ya + H - 11, 4, C.fog); }
  segs.forEach(s => rect(raw, x(s.in), ya + 22, Math.max(6, s.len * k - 3), H - 44, C.fog, 4));
  const slot = rect(g, pg.x0, yb, after * k, H, 'none', 12).attr('stroke', ink.sub).attr('stroke-width', 4).attr('stroke-dasharray', '10 12');
  const movers = segs.map((s, i) => { const m = g.append('g'), w = Math.max(5, s.len * k - 4), body = rect(m, 0, 22, w, H - 44, C.ink, 5); if (w > 24) path(m, `M${w / 2} 32V${H - 32}`, {stroke: C.paper, width: 3, dash: '4 7', opacity: .7}); return {m, body, w, s, i}; });
  const spool = g.append('g'); dot(spool, 0, 0, 44, C.ink); dot(spool, 0, 0, 16, C.paper); path(spool, 'M0 -44V-18M0 18V44M-44 0H-18M18 0H44', {stroke: C.paper, width: 6});
  const marks = segs.flatMap(s => [s.in, s.out]).filter(v => v > 0 && v < before).map(v => ({v, m: path(g, `M${x(v)} ${ya - 16}V${ya + H + 16}`, {stroke: ink.hot, width: 5, dash: '9 8'})}));
  const scis = g.append('g'), blades = [-1, 1].map(s => { const b = scis.append('g'); path(b, `M0 0L${s * 8} 56`, {stroke: ink.hot, width: 12}); path(b, `M0 0L${-s * 16} -46`, {stroke: C.ink, width: 10}); dot(b, -s * 22, -62, 17, 'none').attr('stroke', C.ink).attr('stroke-width', 9); return {b, s}; }); dot(scis, 0, 0, 7, C.card);
  const side = chip(g, pg.x1, yb - 38, `${cuts} cortes · −${fmt(before - after, p)}`, {anchor: 'end', size: 28, fill: ink.hot});
  return {seek(t) {
    pg.seek(t); const c = props.cutAt ?? .42, qa = grow(t, pg.T, .45);
    enter(ta.t, t, pg.T - .1, pg.x0 + 200, ta.y + 62, {tilt: 8, dx: -200, dy: 0}); ta.n.text(fmt(before * qa, p));
    enter(raw, t, pg.T, 500, ya + H / 2, {tilt: 3, dx: -300, dy: 0, from: .9});
    spool.attr('opacity', 1 - fade(t, c + .5, .2)).attr('transform', `translate(${(pg.x0 + pg.w * qa).toFixed(1)} ${ya + H / 2}) rotate(${(t * 420).toFixed(0)}) scale(${pop(t, pg.T).toFixed(3)})`);
    const sq = span(t, c - .12, .6), sx = mix(pg.x0, pg.x1, sq), snip = Math.abs(Math.sin(t * 26)) * 22;
    scis.attr('transform', `translate(${sx.toFixed(1)} ${ya + H / 2})`).attr('opacity', fade(t, c - .2, .1) * (1 - fade(t, c + .55, .15)));
    blades.forEach(b => b.b.attr('transform', `rotate(${(b.s * (4 + snip)).toFixed(1)})`));
    marks.forEach(m => m.m.attr('opacity', sx >= x(m.v) && t > c - .12 ? 1 : 0));
    slot.attr('opacity', fade(t, c, .3));
    movers.forEach(o => {
      const s = o.s, from = c + .3 + .3 * o.i / segs.length, d = span(t, from, .45), e = smooth(d), snap = d <= 0 ? 0 : pop(t, from, .55);
      const px = mix(x(s.in), x(s.at), e), py = mix(ya, yb, snap), r = Math.sin(d * Math.PI) * (o.i % 2 ? 11 : -11);
      o.m.attr('transform', `translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${r.toFixed(1)} ${o.w / 2} ${H / 2})`).attr('opacity', fade(t, pg.T + .15 + o.i * .04, .12));
      o.body.attr('fill', d > .5 ? ink.hot : C.ink).attr('y', mix(22, 0, e)).attr('height', mix(H - 44, H, e));
    });
    const qb = grow(t, c + .35, .6); enter(tb.t, t, c + .3, pg.x0 + 200, tb.y + 62, {tilt: 8, dy: 80, rest: sway(t, 2, 2) * .8}); tb.n.text(fmt(mix(before, after, qb), p));
    enter(side.g, t, c + .95, side.cx, side.cy, {tilt: 20, dy: 0, from: .2, rest: -3 + sway(t, 3, 3) * 1.5});
  }};
}
