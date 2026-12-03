import {C, F, stage, unit, label, mono, up, span, snap, glide} from '../../kit.js';

// "Any chat will do": two app pills (CLAUDE, MUSE) either side of a small OR, and a check pill under them. Each pill is ONE unit
// with its own mark; the check pill lands last. Overlay in the band above the speaker's head. Props: a, b, note, y.
export const meta = {duration: 3, live: true};
export const defaults = {a: 'CLAUDE', b: 'MUSE', note: 'ANY CHAT WORKS', y: 290};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), W = st.W, p = {...defaults, ...props}, h = 120, y = p.y, w = 380, gap = 90, x0 = W / 2 - w - gap / 2, x1 = W / 2 + gap / 2;
  const pill = (x, str, i) => { const u = unit(st, st.root, {x, y, w, h, r: h / 2, from: [i ? 40 : -40, 20]}), cx = x + 62, cy = y + h / 2;
    u.g.append('rect').attr('x', cx - 22).attr('y', cy - 22).attr('width', 44).attr('height', 44).attr('rx', 14).attr('fill', C.accent).attr('fill-opacity', .22).attr('stroke', C.accent).attr('stroke-width', 3);
    u.g.append('path').attr('d', `M${cx - 9} ${cy + 8} L${cx} ${cy - 9} L${cx + 9} ${cy + 8}M${cx - 5} ${cy + 2} H${cx + 5}`).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 4).attr('stroke-linecap', 'round');
    label(u.g, x + 118, cy + 13, up(str), {size: 36, weight: 800, font: F.head, track: .08}); return u; };
  const A = pill(x0, p.a, 0), B = pill(x1, p.b, 1);
  const or = label(st.root, W / 2, y + h / 2 + 11, 'OR', {size: 28, anchor: 'middle', font: F.mono, weight: 700, track: .1, color: C.dim});
  const nw = 520, note = unit(st, st.root, {x: W / 2 - nw / 2, y: y + h + 24, w: nw, h: 84, r: 42, from: [0, 18]});
  note.g.append('path').attr('d', `M${W / 2 - nw / 2 + 44} ${y + h + 66} l14 14 l28 -30`).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 6).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  label(note.g, W / 2 - nw / 2 + 110, y + h + 24 + 53, up(p.note), {size: 28, weight: 800, track: .14});
  const life = props.life ?? meta.duration, out = Math.max(1.2, life - .45);
  return {seek(t) {
    A.set(span(t, 0, .55), span(t, out, .35)); B.set(span(t, .12, .55), span(t, out + .04, .35));
    or.attr('opacity', glide(span(t, .3, .3)) * (t < out ? 1 : 1 - glide(span(t, out, .3))));
    note.set(span(t, .75, .55), span(t, out + .08, .35));
  }};
}
