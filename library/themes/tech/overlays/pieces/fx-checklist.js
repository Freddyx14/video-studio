import {C, F, stage, unit, label, mono, fx, up, span, snap, glide, spring, settle} from '../../kit.js';

// A task card builds under the speaker's chin: each step slides in, its ring spins while it works, then fills with the brand colour and a tick
// draws. The whole card is one unit. Props: title, steps (array of strings, up to 5), note.
export const meta = {duration: 4, live: true};
export const defaults = {title: 'CLAUDE IS EDITING YOUR CLIP', steps: ['Found your face', 'Cut the dead air', 'Put the text behind you', 'Graded the colour', 'Rendered in 4K'], note: 'STEP BY STEP'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, steps = p.steps.slice(0, 5), n = steps.length, rh = 56, x = 80, w = 920, h = 100 + n * rh + 30, y = 1440 - h;
  const u = unit(st, st.root, {x, y, w, h, from: [0, 60]});
  label(u.g, x + 44, y + 58, up(p.title), {size: 24, weight: 800, font: F.head, track: .12, color: C.white});
  const rows = steps.map((s, i) => {
    const ry = y + 100 + i * rh, cx = x + 60, cy = ry + rh / 2 - 4, g = u.g.append('g').attr('opacity', 0);
    g.append('circle').attr('cx', cx).attr('cy', cy).attr('r', 17).attr('fill', 'none').attr('stroke', '#fff').attr('stroke-opacity', .2).attr('stroke-width', 3);
    const fill = g.append('circle').attr('cx', cx).attr('cy', cy).attr('r', 17).attr('fill', C.accent).attr('filter', fx('glow')).attr('opacity', 0);
    const spin = g.append('circle').attr('cx', cx).attr('cy', cy).attr('r', 17).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 4).attr('stroke-linecap', 'round').attr('stroke-dasharray', `${2 * Math.PI * 17 * .28} ${2 * Math.PI * 17}`);
    const tick = g.append('path').attr('d', `M${cx - 7} ${cy} L${cx - 2} ${cy + 6} L${cx + 8} ${cy - 6}`).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 4).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('stroke-dasharray', 24).attr('stroke-dashoffset', 24);
    const tx = label(g, x + 104, cy + 10, s, {size: 30, weight: 600, track: 0, color: C.white});
    return {g, fill, spin, tick, tx, cx, cy, at: .7 + i * .55};
  });
  const life = p.life ?? meta.duration, out = Math.max(2.8, life - .5);
  return {seek(t) {
    u.set(span(t, .05, .8), span(t, out, .45));
    rows.forEach(r => {
      const a = snap(span(t, r.at, .45)), done = span(t, r.at + .6, .3), busy = t >= r.at && done < 1;
      r.g.attr('opacity', a).attr('transform', `translate(${((1 - a) * 40).toFixed(1)} 0)`);
      r.spin.attr('opacity', busy ? 1 : 0).attr('transform', `rotate(${(t * 420) % 360} ${r.cx} ${r.cy})`);
      r.fill.attr('opacity', glide(done)).attr('r', 17 * (.6 + .4 * spring(done)));
      r.tick.attr('stroke-dashoffset', 24 * (1 - snap(span(t, r.at + .7, .25))));
      r.tx.attr('fill-opacity', .55 + .45 * glide(done));
    });
  }};
}
