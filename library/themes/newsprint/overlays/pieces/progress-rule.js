import {C, stage, line, fit, mix, span, ease, smooth, leave, clamp} from '../../kit.js';
import {pop, wob, mono, monoW, box, pill, marker, tickPath, strip} from './_np.js';

// A job in progress as a live activity on a phone: a black card with the job's name, a fat segmented pill that fills
// through the stages and STOPS at `holdAt` (no percentage), ticks popping on finished stages and the waiting one circling.
// Props: label, stages [{label, at (0..1)}], startAt, seconds, holdAt, x, y (top), w, field, note.
export const meta = {duration: 3, live: true};
export const defaults = {label: 'Before it *renders*', stages: [{label: 'cut', at: .25}, {label: 'graphics', at: .5}, {label: 'approve', at: .75}, {label: 'render', at: 1}], startAt: .2, seconds: 1.1, holdAt: .75, x: 70, y: 260, w: 940, field: 'ink', note: ''};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 70, y = props.y ?? 260, w = props.w ?? 940, light = ['stone', 'blush'].includes(props.field), bg = light ? C.card : C.night, fg = light ? C.ink : C.paper, pd = 44, h = 392;
  const x0 = x + pd, x1 = x + w - pd, ry = y + 176, bh = 56, all = st.root.append('g'); box(st, all, x, y, w, h, {fill: bg, r: 58});
  const spin = all.append('path').attr('d', `M${x0 + 26} ${y + 50}a30 30 0 1 1 -30 30`).attr('fill', 'none').attr('stroke', C.crimson).attr('stroke-width', 10).attr('stroke-linecap', 'round');
  const note = props.note ? pill(st, all, x1, y + 52, strip(props.note), {size: 26, anchor: 'end', shadow: false}) : null;
  const ts = fit(props.label, w - pd * 2 - 90 - (note ? note.w + 20 : 0), 68), ttl = line(st, all, props.label, x0 + 84, y + 104, ts, {color: fg, accent: light ? C.crimson : C.blush});
  const stages = props.stages ?? [], hold = props.holdAt ?? .7;
  const segs = stages.map((s, i) => { const from = i ? stages[i - 1].at : 0, a = mix(x0, x1, from), b = mix(x0, x1, s.at), sx = a + (i ? 5 : 0), sw = Math.max(4, b - a - (i ? 5 : 0));
    all.append('rect').attr('x', sx).attr('y', ry).attr('width', sw).attr('height', bh).attr('rx', 18).attr('fill', fg).attr('fill-opacity', .14);
    const fill = all.append('rect').attr('x', sx).attr('y', ry).attr('height', bh).attr('rx', 18).attr('fill', C.crimson);
    const mid = sx + sw / 2, my = ry + bh + 60, mk = all.append('g'), ring = mk.append('circle').attr('cx', mid).attr('cy', my).attr('r', 28);
    const tk = marker(mk, tickPath(mid, my - 2, 28), {color: C.card, width: 7, smooth: false});
    const lb = strip(s.label).toLowerCase(), ls = Math.max(24, Math.min(28, 28 * (sw + 24) / monoW(lb, 28, 700)));
    const tx = mono(all, Math.min(x1 - monoW(lb, ls, 700) / 2, Math.max(x0 + monoW(lb, ls, 700) / 2, mid)), y + h - 28, lb, {size: ls, weight: 700, anchor: 'middle', color: fg});
    return {s, fill, sw, mk, ring, tk, tx, mid, my, i, from}; });
  const life = props.life ?? meta.duration;
  return {seek(t) {
    pop(all, x + w / 2, y + h / 2, span(t, 0, .45), {out: leave(t, life, .28), from: .5, rot: 0, dy: -140, tilt: wob(t, 0, .35)});
    ttl.set(span(t, .1, .45)); spin.attr('transform', `rotate(${(t * 320 % 360).toFixed(1)} ${x0 + 26} ${y + 80})`);
    const p = smooth(span(t, props.startAt ?? .2, props.seconds ?? 1.1)) * hold;
    for (const k of segs) { const u = clamp((p - k.from) / Math.max(.001, k.s.at - k.from)); k.fill.attr('width', Math.max(0, k.sw * u)).attr('opacity', u > .02 ? 1 : 0);
      const done = p >= k.s.at - .004, wait = !done && p >= k.from - .004 && t > .5, stop = Math.abs(k.s.at - hold) < .01 && done;
      pop(k.mk, k.mid, k.my, span(t, .2 + k.i * .08, .4), {from: .1, dy: 0, scale: stop || wait ? 1 + Math.max(0, Math.sin(t * 6)) * .18 : 1});
      k.ring.attr('fill', done ? C.crimson : 'none').attr('stroke', done || wait ? C.crimson : C.mute).attr('stroke-width', 6).attr('stroke-dasharray', wait ? '14 10' : null).attr('stroke-dashoffset', wait ? -t * 60 : 0);
      k.tk.draw(done ? ease(clamp((p - k.s.at + .03) / .03)) : 0); k.tx.attr('fill', done || wait ? fg : C.mute).attr('opacity', clamp(span(t, .25 + k.i * .08, .3) * 2)); }
  }};
}
