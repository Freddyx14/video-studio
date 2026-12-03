import {C, F, stage, glass, label, fx, span, glide, snap, spring, up, clamp} from '../../kit.js';

// A Follow button pops up, a finger-tap ripple lands on it, it flips over and becomes Following with a check and a few sparks.
// Props: label, done, y (button centre).
export const meta = {duration: 3.4, live: true};
export const defaults = {label: 'FOLLOW', done: 'FOLLOWING', y: 1230};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W} = st, cx = W / 2, cy = p.y, bw = 480, bh = 124;
  const root = st.root.append('g'), flip = root.append('g');
  const a = flip.append('g'); a.append('rect').attr('x', cx - bw / 2).attr('y', cy - bh / 2).attr('width', bw).attr('height', bh).attr('rx', bh / 2).attr('fill', C.accent).attr('filter', fx('glow'));
  label(a, cx, cy + 14, up(p.label), {size: 42, anchor: 'middle', weight: 900, font: F.head, track: .08, color: 'ink'});
  const b = flip.append('g'); glass(st, b, {x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh, r: bh / 2});
  label(b, cx + 22, cy + 13, up(p.done), {size: 36, anchor: 'middle', weight: 800, font: F.head, track: .08});
  b.append('path').attr('d', `M${cx - 172} ${cy + 2} l12 14 l24 -28`).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 7).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('filter', fx('glow'));
  const tapx = cx + 110, tapy = cy + 22;
  const dot = root.append('circle').attr('cx', tapx).attr('cy', tapy).attr('fill', C.white).attr('filter', fx('glow'));
  const ring = root.append('circle').attr('cx', tapx).attr('cy', tapy).attr('fill', 'none').attr('stroke', C.white).attr('stroke-width', 5);
  const sparks = Array.from({length: 8}, (_, i) => ({i, n: root.append('circle').attr('fill', C.accent).attr('filter', fx('glow'))}));
  const life = props.life ?? meta.duration, out = Math.max(2.6, life - .45), TAP = 1.0, FLIP = 1.18;
  return {seek(t) {
    const e = spring(span(t, .1, .6)), o = glide(span(t, out, .4));
    root.attr('opacity', glide(span(t, .1, .2)) * (1 - o)).attr('transform', `translate(${cx} ${(cy + o * 24).toFixed(1)}) scale(${Math.max(.001, e * (1 - o * .1)).toFixed(3)}) translate(${-cx} ${-cy})`);
    const f = span(t, FLIP, .34), sy = f > 0 && f < 1 ? Math.max(.03, Math.abs(Math.cos(Math.PI * f))) : 1;
    flip.attr('transform', `translate(${cx} ${cy}) scale(${(1 + .06 * Math.sin(Math.PI * f)).toFixed(3)} ${sy.toFixed(3)}) translate(${-cx} ${-cy})`);
    a.attr('opacity', f < .5 ? 1 : 0); b.attr('opacity', f < .5 ? 0 : 1);
    const tp = span(t, TAP, .5);
    dot.attr('r', 30 * Math.sin(Math.PI * clamp(tp * 1.4))).attr('opacity', tp > 0 && tp < 1 ? .55 : 0);
    ring.attr('r', 24 + 90 * snap(tp)).attr('opacity', tp > 0 && tp < 1 ? .6 * (1 - tp) : 0);
    const sp = span(t, FLIP + .2, .7);
    sparks.forEach(({i, n}) => { const ang = i / 8 * Math.PI * 2 + .3, d = bw / 2 + 20 + 90 * snap(sp); n.attr('cx', cx + Math.cos(ang) * d * (i % 2 ? .9 : 1)).attr('cy', cy + Math.sin(ang) * (bh / 2 + 20 + 90 * snap(sp))).attr('opacity', sp > 0 && sp < 1 ? 1 - sp : 0).attr('r', Math.max(0, 8 * (1 - sp))); });
  }};
}
