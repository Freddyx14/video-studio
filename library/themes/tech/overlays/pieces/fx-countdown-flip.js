import {C, F, stage, unit, label, chip, bar, span, glide, io, fx} from '../../kit.js';

// A 3-2-1 flip clock above the head: one glass tile whose digit folds shut and opens on the next number, a glowing hairline across its
// middle, a progress bar underneath that fills over the count, and "GO" on the last flip.
// Props: from (first number), start (s), step (s per number), end (last word), kicker, y.
export const meta = {duration: 3.6, live: true};
export const defaults = {from: 3, start: .45, step: .7, end: 'GO', kicker: 'STARTING IN', y: 246};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W} = st, y = p.y, w = 300, h = 210, x = W / 2 - w / 2;
  const u = unit(st, st.root, {x, y, w, h, r: 44, from: [0, -30]});
  const seq = [...Array(p.from)].map((_, i) => String(p.from - i)).concat(p.end), n = seq.length;
  const dg = u.g.append('g'), txt = label(dg, W / 2, y + h / 2 + 44, seq[0], {size: 130, weight: 900, font: F.head, anchor: 'middle', track: 0, color: C.white, glow: true});
  u.g.append('line').attr('x1', x + 14).attr('x2', x + w - 14).attr('y1', y + h / 2).attr('y2', y + h / 2).attr('stroke', C.accent).attr('stroke-opacity', .55).attr('stroke-width', 3).attr('stroke-linecap', 'round').attr('filter', fx('glow'));
  const kick = chip(st, st.root, p.kicker, {x: W / 2, y: y + h + 12, size: 20, dot: 'accent', align: 'middle'});
  const b = bar(st, st.root, {x: W / 2 - (w - 80) / 2, y: y + h - 22, w: w - 80, h: 10, color: 'accent'});
  const life = props.life ?? meta.duration, out = Math.max(p.start + n * p.step, life - .5);
  return {seek(t) {
    let idx = 0, sy = 1;
    for (let j = 1; j < n; j++) { const tt = p.start + j * p.step, q = span(t, tt - .15, .3); if (t >= tt) idx = j; if (q > 0 && q < 1) sy = Math.min(sy, .04 + .96 * Math.abs(1 - 2 * io(q))); }
    txt.text(seq[idx]);
    dg.attr('transform', `translate(0 ${y + h / 2}) scale(1 ${sy.toFixed(3)}) translate(0 ${-(y + h / 2)})`);
    u.set(span(t, .05, .6), span(t, out, .4));
    const o = 1 - glide(span(t, out, .3)); kick.set(span(t, .3, .5) * o); b.g.attr('opacity', o * glide(span(t, .3, .4)));
    b.set(span(t, p.start, (n - 1) * p.step + .3));
  }};
}
