import {C, F, stage, chip, label, fx, span, glide, snap, spring, mix, up, mono} from '../../kit.js';

// The speaker's video shrinks into a reel card: the frame is dimmed everywhere but a rounded window that eases in from full size, then the
// app chrome (REELS chip, handle, heart / comment / share) springs on around it. Props: handle, likes.
export const meta = {duration: 3.8, live: true};
export const defaults = {handle: '@you', likes: '12.4K'};

const rr = (x, y, w, h, r) => `M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h - r} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${r} 0 0 1 ${x} ${y + h - r} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z`;

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W, H} = st;
  const veil = st.root.append('path').attr('fill', C.ink).attr('fill-rule', 'evenodd');
  const edge = st.root.append('path').attr('fill', 'none').attr('stroke', C.white).attr('stroke-width', 3).attr('filter', fx('glow'));
  const ui = st.root.append('g');
  const top = chip(st, ui, 'REELS', {x: W / 2, y: 242, size: 22, dot: 'accent', align: 'middle'});
  const hy = 1522;
  ui.append('circle').attr('cx', 112).attr('cy', hy).attr('r', 30).attr('fill', C.graphite);
  ui.append('circle').attr('cx', 112).attr('cy', hy).attr('r', 30).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 3);
  label(ui, 162, hy + 9, p.handle, {size: 30, weight: 800, font: F.head, track: .02});
  const icons = [
    {x: 700, d: 'M0 14 C-26 -4 -16 -26 0 -10 C16 -26 26 -4 0 14 Z', fill: true, txt: p.likes},
    {x: 820, d: 'M-18 -14 H18 Q24 -14 24 -8 V8 Q24 14 18 14 H-4 L-16 24 V14 H-18 Q-24 14 -24 8 V-8 Q-24 -14 -18 -14 Z', txt: '482'},
    {x: 940, d: 'M-22 -4 L22 -18 L8 20 L-2 4 Z M-2 4 L22 -18', txt: ''},
  ].map(ic => {
    const g = ui.append('g').attr('transform', `translate(${ic.x} ${hy})`), gi = g.append('g');
    gi.append('path').attr('d', ic.d).attr('fill', ic.fill ? C.accent : 'none').attr('stroke', ic.fill ? 'none' : C.white).attr('stroke-width', 4).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round').attr('filter', ic.fill ? fx('glow') : null);
    if (ic.txt) label(g, 0, 64, ic.txt, {size: 20, anchor: 'middle', font: F.mono, weight: 700, track: .02, color: 'dim'});
    return {...ic, g, gi};
  });
  const HX = 80, HY = 310, HW = 920, HH = 1150, HR = 56;
  const life = props.life ?? meta.duration, out = Math.max(2.8, life - .6);
  return {seek(t) {
    const a = spring(span(t, .2, .9)), b = snap(span(t, out, .5)), q = Math.max(0, a) * (1 - b);
    const x = mix(0, HX, q), y = mix(0, HY, q), w = mix(W, HW, q), h = mix(H, HH, q), r = mix(0, HR, Math.min(1, q));
    veil.attr('d', `M0 0 H${W} V${H} H0 Z ${rr(x, y, w, h, Math.min(r, w / 2, h / 2))}`).attr('opacity', .86 * glide(span(t, .1, .25)) * (1 - b * .9));
    edge.attr('d', rr(x, y, w, h, Math.min(r, w / 2, h / 2))).attr('opacity', .5 * Math.min(1, q * 1.5));
    const ua = glide(span(t, .8, .4)) * (1 - glide(span(t, out - .1, .3))); ui.attr('opacity', ua);
    top.set(span(t, .8, .5));
    icons.forEach((ic, i) => ic.gi.attr('transform', `scale(${Math.max(0, spring(span(t, 1.0 + i * .12, .5))).toFixed(3)})`));
    icons[0].gi.attr('transform', `scale(${(Math.max(0, spring(span(t, 1.0, .5))) * (1 + .25 * Math.sin(Math.PI * span(t, 1.9, .4)))).toFixed(3)})`);
  }};
}
