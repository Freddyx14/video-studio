import {C, stage, tone, halftone, tape} from '../../kit.js';

// A flat desk to lay objects on: one colour with a field of printed dots, halftone blots burning in at two corners and
// strips of tape left on it. Put it "behind": true so it sits under the clip's windows. Holds still.
// Props: color, cell (px), line (dot colour), opacity.
export const meta = {duration: 5, live: false};
export const defaults = {color: 'night', cell: 54, line: 'paper', opacity: .22};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), cell = props.cell ?? 54;
  st.root.append('rect').attr('width', 1080).attr('height', 1920).attr('fill', tone(props.color ?? defaults.color));
  let d = ''; for (let y = cell / 2; y < 1920; y += cell) for (let x = (1080 / 2) % cell; x < 1080; x += cell) d += `M${x} ${y}h.1`;
  st.root.append('path').attr('d', d).attr('stroke', tone(props.line ?? defaults.line)).attr('stroke-width', 6).attr('stroke-linecap', 'round').attr('opacity', props.opacity ?? .22);
  halftone(st, st.root, {x: 560, y: 1480, w: 520, h: 440, color: C.crimson, cell: 28, opacity: .75});
  halftone(st, st.root.append('g').attr('transform', 'translate(520 440) rotate(180)'), {x: 0, y: 0, w: 520, h: 440, color: C.crimson, cell: 28, opacity: .75, seed: 4});
  tape(st.root, 930, 150, {w: 320, h: 74, rot: 32, opacity: .75}); tape(st.root, 120, 1760, {w: 340, h: 74, rot: 28, opacity: .75});
  return {seek() {}};
}
