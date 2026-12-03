import {C, F, stage, unit, label, up, span, snap, glide} from '../../kit.js';

// A chat prompt typing itself: one glass bar (a small mark, the typed text, a caret) sitting above the speaker's head. `text` types in white and
// `keyword` follows in the accent; an optional round badge pops at the end. Whole bar is ONE unit. Overlay, top band only.
// Props: text, keyword, badge, y, size.
export const meta = {duration: 3, live: true};
export const defaults = {text: 'LEARN ', keyword: 'ANYTHING', badge: '', y: 300, size: 40};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), {W} = st, p = {...defaults, ...props}, s = p.size, bh = s * 2.5, y = p.y, x = 70, bw = W - 140;
  const u = unit(st, st.root, {x, y, w: bw, h: bh, r: bh / 2, from: [0, 26]});
  const cx = x + bh * .55, cy = y + bh / 2;
  const mark = u.g.append('g'), pulse = u.g.append('circle').attr('cx', cx).attr('cy', cy).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 3);
  mark.append('path').attr('d', `M${cx} ${cy - s * .55} L${cx + s * .16} ${cy - s * .16} L${cx + s * .55} ${cy} L${cx + s * .16} ${cy + s * .16} L${cx} ${cy + s * .55} L${cx - s * .16} ${cy + s * .16} L${cx - s * .55} ${cy} L${cx - s * .16} ${cy - s * .16}Z`).attr('fill', C.accent);
  const tx = x + bh * 1.15, ty = cy + s * .36, cw = s * .62;
  const a = label(u.g, tx, ty, '', {size: s, weight: 700, font: F.mono, track: .02, color: C.white}), b = label(u.g, tx, ty, '', {size: s, weight: 700, font: F.mono, track: .02, color: C.accent});
  const caret = u.g.append('rect').attr('width', 4).attr('height', s * 1.1).attr('rx', 2).attr('fill', C.white).attr('y', cy - s * .55);
  const bsize = bh * .62, badge = p.badge ? unit(st, st.root, {x: x + bw - bsize - bh * .2, y: y + (bh - bsize) / 2, w: bsize * 1.7, h: bsize, r: bsize / 2, from: [0, 20]}) : null;
  if (badge) label(badge.g, x + bw - bsize - bh * .2 + bsize * .85, y + bh / 2 + s * .36, up(p.badge), {size: s * .95, anchor: 'middle', weight: 800, font: F.head, color: C.accent});
  const A = up(p.text), B = up(p.keyword), life = props.life ?? meta.duration, out = Math.max(1.2, life - .45);
  return {seek(t) {
    u.set(span(t, 0, .5), span(t, out, .35));
    const n = A.length + B.length, q = Math.round(n * snap(span(t, .35, Math.min(1.4, out - .6)))), na = Math.min(A.length, q), nb = Math.max(0, q - A.length);
    a.selectAll('tspan').attr('x', tx).text(A.slice(0, na)); b.selectAll('tspan').attr('x', tx + na * cw).text(B.slice(0, nb));
    caret.attr('x', tx + (na + nb) * cw + 6).attr('opacity', (t % .7 < .45 ? 1 : .15) * glide(span(t, .2, .2)));
    const tDone = .35 + Math.min(1.4, out - .6) + .1, ph3 = ((t - tDone) % 1.2) / 1.2;
    mark.attr('transform', `rotate(${(t * 60) % 360} ${cx} ${cy}) translate(${cx} ${cy}) scale(${(1 + .18 * Math.sin(t * 5)).toFixed(3)}) translate(${-cx} ${-cy})`);
    pulse.attr('r', s * (.6 + ph3 * 1.4)).attr('opacity', t > tDone ? (1 - ph3) * .6 : 0);
    badge?.set(span(t, .35 + 1.5, .5), span(t, out, .35));
  }};
}
