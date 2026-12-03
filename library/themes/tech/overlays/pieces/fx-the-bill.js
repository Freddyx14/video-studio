import {C, F, stage, unit, label, mono, fx, up, typed, span, glide, snap, easeIn} from '../../kit.js';

// Each instruction prints like a ticket: a glass receipt rises out of a glowing slot under the speaker's chin, header first, then every line types
// itself, then a total in the accent. It leaves by lifting and fading. Props: header, lines (up to 4), total (defaults to "TOTAL · n STEPS").
export const meta = {duration: 4, live: true};
export const defaults = {header: 'THE BILL', lines: ['01  FOLLOW MY FACE', '02  ORBIT THE REELS', '03  CUT THE LIGHTS'], total: ''};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), lines = p.lines.slice(0, 4).map(up), X = 140, Wd = 800, Y = 1440 - (150 + lines.length * 56 + 60), Ht = 1440 - Y, SLOT = 1452;
  const cid = st.uid('bill'); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', 60).attr('y', 900).attr('width', 960).attr('height', SLOT - 900);
  const clip = st.root.append('g').attr('clip-path', `url(#${cid})`), slide = clip.append('g');
  const u = unit(st, slide, {x: X, y: Y, w: Wd, h: Ht, r: 30, from: [0, 0]});
  label(u.g, X + 44, Y + 58, up(p.header), {size: 22, track: .34, color: 'dim'});
  u.g.append('line').attr('x1', X + 44).attr('x2', X + Wd - 44).attr('y1', Y + 82).attr('y2', Y + 82).attr('stroke', C.white).attr('stroke-opacity', .2).attr('stroke-width', 3).attr('stroke-linecap', 'round').attr('stroke-dasharray', '2 14');
  const rows = lines.map((l, i) => ({l, n: mono(u.g, X + 44, Y + 142 + i * 56, '', {size: 34, color: 'white'})}));
  const total = mono(u.g, X + Wd - 44, Y + Ht - 38, '', {size: 26, anchor: 'end', color: 'accent'});
  const tot = up(p.total || `TOTAL · ${lines.length} STEPS`);
  const slot = st.root.append('rect').attr('x', X - 20).attr('y', SLOT - 6).attr('width', Wd + 40).attr('height', 14).attr('rx', 7).attr('fill', C.ink).attr('stroke', C.accent).attr('stroke-opacity', .6).attr('stroke-width', 2).attr('filter', fx('glow'));
  const life = props.life ?? meta.duration, out = Math.max(2, life - .6);
  return {seek(t) {
    const s = glide(span(t, .15, .9)), b = span(t, out, .5);
    slide.attr('transform', `translate(0 ${((1 - s) * Ht * .96 - easeIn(b) * 60).toFixed(1)})`);
    u.set(1, b);
    rows.forEach((r, i) => r.n.text(typed(r.l, span(t, 1 + i * .4, .35))));
    total.text(typed(tot, span(t, 1 + lines.length * .4, .4)));
    slot.attr('opacity', glide(span(t, 0, .2)) * (1 - glide(span(t, out + .1, .4))));
  }};
}
