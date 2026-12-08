import {C, stage, gridLines, scanlines, brackets, tone} from '../../kit.js';
import {mono, ring} from './_hud.js';

// A coordinate ground: a night screen with a measured grid, cross marks at the major intersections, range rings,
// axis read-offs and scanlines. Put it "behind": true so it sits under the clip's windows (plates, split panes).
// Holds still. Props: color, cell (px), line (grid colour), opacity.
export const meta = {duration: 5, live: false};
export const defaults = {color: C.night, cell: 90, line: C.crimson, opacity: .1};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), cell = props.cell ?? 90, col = tone(props.line ?? defaults.line), op = props.opacity ?? .1;
  st.root.append('rect').attr('width', 1080).attr('height', 1920).attr('fill', tone(props.color ?? defaults.color));
  gridLines(st.root, {cell, color: col, opacity: op});
  const x0 = 540 % cell, y0 = 960 % cell; let d = '';
  for (let x = x0; x <= 1080; x += cell * 4) for (let y = y0; y <= 1920; y += cell * 4) d += `M${x - 16} ${y}h32M${x} ${y - 16}v32`;
  st.root.append('path').attr('d', d).attr('stroke', col).attr('stroke-width', 3).attr('opacity', Math.min(1, op * 4));
  for (const r of [360, 540, 760]) ring(st.root, 540, 960, r, {stroke: col, sw: 2}).attr('stroke-dasharray', '4 14').attr('opacity', Math.min(1, op * 2.6));
  for (let y = y0 + cell, i = 1; y <= 1860; y += cell * 2, i++) mono(st.root, 42, y - 8, String(i * 2).padStart(2, '0'), {size: 24, color: col, opacity: Math.min(1, op * 3.5)});
  brackets(st.root, 28, 28, 1024, 1864, {len: 70, color: col}).g.attr('opacity', Math.min(1, op * 5));
  scanlines(st.root, {color: C.ink, opacity: .025});
  return {seek() {}};
}
