import {card, heavy, figure, fillFor, colorFor, C, STEP, label, fx, up, span, snap, settle, glide} from './_card.js';

// Percentages as rows of fifty thin rounded strips: the filled share lights up in a glowing ripple (left to right, row
// after row), the rest stay faint glass. Each row's percentage counts up in heavy tabular type on the right.
export const meta = {duration: 6};
export const defaults = {title: 'Who finishes the video', unit: 'Share of viewers', clear: false,
  items: [{label: 'Under 1 minute', value: 72}, {label: '1 to 5 minutes', value: 48}, {label: 'Over 10 minutes', value: 23}]};

export function mount(el, props = defaults) {
  const c = card(el, props), {root, T, st} = c, items = (props.items ?? []).slice(0, 4), n = Math.max(1, items.length);
  const N = props.strips ?? 50, x0 = 80, x1 = 920, gap = 5, sw = (x1 - x0 - gap * (N - 1)) / N, y0 = 270, pitch = 620 / n, sh = Math.min(150, pitch - 96);
  const rows = items.map((d, i) => {
    const y = y0 + pitch * i, top = y + 66, k = Math.round(N * Math.max(0, Math.min(100, d.value)) / 100), col = colorFor(d, i, props.tones);
    const lab = label(root, x0, y + 46, up(d.label), {size: 21, track: .26});
    const val = heavy(root, x1 - 52, y + 52, '', 58, {anchor: 'end'}), unit = label(root, x1 - 44, y + 52, '%', {size: 28, weight: 600, color: C.dim, track: 0});
    const base = root.append('g'), on = root.append('g').attr('filter', fx('glow'));
    const cellsX = Array.from({length: N}, (_, j) => {
      const x = x0 + j * (sw + gap);
      base.append('rect').attr('x', x).attr('y', top).attr('width', sw).attr('height', sh).attr('rx', sw / 2).attr('fill', '#fff').attr('fill-opacity', .07);
      return on.append('rect').attr('x', x).attr('width', sw).attr('rx', sw / 2).attr('fill', col).attr('y', top + sh).attr('height', 0);
    });
    return {d, k, lab, val, unit, cellsX, top, sh, at: T + .1 + i * STEP * 2.5};
  });
  return {seek(t) {
    c.seek(t);
    for (const r of rows) {
      const q = snap(span(t, r.at, STEP * 6)), a = glide(span(t, r.at - STEP, .5));
      r.lab.attr('opacity', a); r.val.attr('opacity', a); r.unit.attr('opacity', a);
      r.cellsX.forEach((cl, j) => { if (j >= r.k) return; const p = settle(Math.max(0, Math.min(1, (q * (r.k + 6) - j) / 6))); cl.attr('y', r.top + r.sh * (1 - p)).attr('height', r.sh * p); });
      r.val.selectAll('tspan').text(figure(r.d.value, q));
    }
  }};
}
