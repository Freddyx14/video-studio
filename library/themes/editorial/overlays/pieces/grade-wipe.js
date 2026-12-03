import {C, F, stage, span, mix, FR, MAIN, ease, leave, text, twoToneInk} from '../../kit.js';

// Before / after grade wipe. A thin light line sweeps across in 8-15 frames; behind it a semi-transparent tinted wash
// stands in for the new grade (an overlay cannot regrade footage; the effects layer may do the real grade).
// variant 'diagonal': slanted line sweeping right to left with a round handle and BEFORE / AFTER labels, warm wash.
// variant 'horizontal': line moving top to bottom, moody wash above it.
// Props: variant, at, sweep (frames), tint, strength, labels [before, after], showLabels, labelsFor (s), labelY, handleY, lineColor.
export const meta = {duration: 3, live: true};
export const defaults = {variant: 'diagonal', begin: .4, sweep: 15, tint: null, strength: null, labels: ['BEFORE', 'AFTER'], showLabels: null, labelsFor: 1.3, labelY: 290, handleY: 960, lineColor: C.cream};

const LOOK = {diagonal: {tint: C.accent, strength: .3}, horizontal: {tint: C.deep, strength: .5}};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), W = st.W, H = st.H, p0 = {...defaults, ...props};
  const diag = p0.variant !== 'horizontal', look = LOOK[diag ? 'diagonal' : 'horizontal'];
  const tint = p0.tint ?? look.tint, strength = p0.strength ?? look.strength, at = p0.begin, sweep = p0.sweep, life = props.life ?? null;
  const showLabels = p0.showLabels ?? diag, slant = 165;
  const gid = st.uid('wash'), gr = st.defs.append('linearGradient').attr('id', gid).attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1);
  gr.append('stop').attr('offset', 0).attr('stop-color', tint).attr('stop-opacity', 1);
  gr.append('stop').attr('offset', 1).attr('stop-color', tint).attr('stop-opacity', .72);
  const wash = st.root.append(diag ? 'polygon' : 'rect').attr('fill', `url(#${gid})`);
  const edge = st.root.append('line').attr('stroke', p0.lineColor).attr('stroke-width', diag ? 4 : 5).attr('stroke-linecap', 'round');
  const handle = st.root.append('g'); handle.append('circle').attr('r', 34).attr('fill', p0.lineColor);
  handle.append('path').attr('d', 'M-8,-12 L-19,0 L-8,12 M8,-12 L19,0 L8,12').attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 3.5).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  const labs = [text(st.root, 70, p0.labelY, p0.labels[0], {font: F.mono, size: 30, weight: 500, track: .18, color: twoToneInk()}),
    text(st.root, W - 70, p0.labelY, p0.labels[1], {font: F.mono, size: 30, weight: 500, track: .18, color: twoToneInk(), anchor: 'end'})];
  return {seek(t) {
    const p = MAIN(span(t, at, FR(sweep))), out = leave(t, life, .25), op = (t >= at ? 1 : 0) * (1 - ease(out));
    wash.attr('opacity', (strength * op).toFixed(3));
    const live = t >= at && p < 1 && out < 1;
    if (diag) {
      const X = mix(W + 210, -210, p);
      wash.attr('points', `${X + slant},0 ${W + 400},0 ${W + 400},${H} ${X - slant},${H}`);
      edge.attr('x1', X + slant).attr('y1', 0).attr('x2', X - slant).attr('y2', H);
      const hy = p0.handleY; handle.attr('transform', `translate(${X + slant * (1 - 2 * hy / H)} ${hy})`);
      handle.attr('opacity', live ? 1 : 0);
    } else {
      const Y = mix(-18, H + 18, p);
      wash.attr('x', 0).attr('y', 0).attr('width', W).attr('height', Math.max(0, Y));
      edge.attr('x1', 0).attr('x2', W).attr('y1', Y).attr('y2', Y); handle.attr('opacity', 0);
    }
    edge.attr('opacity', live ? .96 : 0);
    const la = showLabels ? ease(span(t, at, .12)) * (1 - ease(span(t, at + p0.labelsFor, .2))) * (1 - out) : 0;
    labs.forEach(l => l.attr('opacity', la.toFixed(3)));
  }};
}
