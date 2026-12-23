import {C, F, stage, chip, label, mono, fx, faceAt, span, spring, snap, glide, count, clamp} from '../../kit.js';

// Four glowing corner brackets fly in from wide, snap onto the face with a spring and then follow it with a small living drift; a scan line
// sweeps the box and a readout counts up. Props: box ({x,y,w,h} as fractions of the frame; or pass `track`/`locate` to follow the real face), word, readout.
export const meta = {duration: 4, live: true};
export const defaults = {word: 'LOCKED ON', readout: '98%'};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), PAD = 26, L = 64;
  const brk = st.root.append('g').attr('filter', fx('glow')), corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) =>
    ({sx, sy, n: brk.append('path').attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 8).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round')}));
  const scan = st.root.append('g'), sl = scan.append('rect').attr('rx', 3).attr('height', 6).attr('fill', C.accent).attr('filter', fx('glow'));
  const tag = chip(st, st.root, p.word, {x: 540, y: 0, size: 22, dot: 'accent', align: 'middle'});
  const read = mono(st.root, 0, 0, '', {size: 26, anchor: 'end', color: 'accent'}), cap = label(st.root, 0, 0, 'COINCIDE', {size: 16, anchor: 'end', track: .3, color: 'dim'});
  const life = props.life ?? meta.duration, out = Math.max(1.8, life - .6);
  return {seek(t) {
    const b = faceAt(props.box ? props : {box: {x: .3, y: .3, w: .4, h: .22}, ...props}, t), sway = Math.sin(t * 1.7) * 5, sy2 = Math.cos(t * 1.3) * 4;
    const cx = (b.x + b.w / 2) * 1080 + sway, cy = (b.y + b.h / 2) * 1920 + sy2, hw = b.w * 540 + PAD, hh = b.h * 960 + PAD;
    const q = span(t, .2, .8), a = spring(q), o = glide(span(t, .2, .25)) * (1 - glide(span(t, out, .4))), k = 1 + (1 - Math.min(1, a)) * 1.1 + glide(span(t, out, .4)) * .5, br = 1 + .02 * Math.sin(t * 3);
    corners.forEach(c => {
      const x = cx + c.sx * hw * k * br, y = cy + c.sy * hh * k * br;
      c.n.attr('d', `M${x - c.sx * L} ${y} L${x} ${y} L${x} ${y - c.sy * L}`).attr('opacity', o);
    });
    const sp = (t * .55) % 1, sa = o * clamp(1 - Math.abs(sp - .5) * 2) * glide(span(t, .9, .3));
    sl.attr('x', cx - hw + 16).attr('width', (hw - 16) * 2).attr('y', cy - hh + 20 + sp * (hh * 2 - 40)).attr('opacity', sa * .7);
    tag.set(o);
    tag.g.attr('transform', `translate(0 ${(cy - hh - 100 + (1 - snap(q)) * 14).toFixed(1)})`);
    read.attr('x', cx + hw).attr('y', cy + hh + 56).attr('opacity', o * glide(span(t, .8, .3))).text(count(p.readout, snap(span(t, .8, .9))));
    cap.attr('x', cx + hw).attr('y', cy + hh + 84).attr('opacity', o * glide(span(t, .8, .3)) * .8);
  }};
}
