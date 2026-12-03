import {C, F, M, stage, measure, text, twoToneInk, span, pad, FR, RISE, FALL} from '../../kit.js';
import {blurTo} from './_text.js';

// A heavy grotesk stack (Archivo 900) loudly reading a claim word group by word group. Lines rise under a mask (one line height in 3 frames,
// expo-out); when a step changes, a line ROLLS: the old one goes up and out while the new one comes up from below (3 frames, with blur),
// each line 2 frames behind the one above. An optional mono timecode counts underneath.
// Props: steps [{at, lines: ['A SINGLE', 'SECOND']}] (lines of one step replace the previous step's; an unchanged line stays still),
//   box (true: every line on a merlot box like BIGGER, cream type; false: two-tone type straight on the footage),
//   timecode {from, to, at, dur} (seconds counted as 00:mm:ss:ff; at = when it appears), x, y (top of the stack), size (max), width, lag (frames between lines).
export const meta = {duration: 2.6, live: true};
export const defaults = {x: M, y: 300, size: 130, width: 936, box: false, lag: 2,
  steps: [{at: .15, lines: ['A SINGLE', 'SECOND']}, {at: 1.25, lines: ['OF THIS', 'VIDEO.']}],
  timecode: {from: 0, to: 2, at: .5, dur: 2}};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), og = {font: F.grot, weight: 900}, box = !!props.box, X = props.x ?? M, W = props.width ?? 936;
  const steps = (props.steps ?? defaults.steps).slice().sort((a, b) => a.at - b.at), nRows = Math.max(1, ...steps.map(s => s.lines.length));
  const widest = Math.max(1, ...steps.flatMap(s => s.lines.map(l => measure(String(l), 100, og))));
  const size = Math.min(props.size ?? 130, 100 * (W - (box ? 0 : 0)) / (widest + (box ? 40 : 0)));
  const pitch = size * (box ? 1.14 : 1.02), slotH = size * 1.08, Y = props.y ?? 300, ink = (box || props.flat) ? C.cream : twoToneInk(), lag = FR(props.lag ?? 2), first = FR(3), roll = FR(3);
  // one group per (row, step): the text of that row after that step; rows whose text did not change simply keep their group
  const rows = Array.from({length: nRows}, (_, i) => {
    const top = Y + i * pitch, cid = st.uid('gs'); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', 0).attr('y', top - 2).attr('width', 1080).attr('height', slotH + 4);
    const clip = st.root.append('g').attr('clip-path', `url(#${cid})`), ev = [];
    steps.forEach(s => {
      const str = s.lines[i] == null ? null : String(s.lines[i]), last = ev[ev.length - 1];
      if (last && last.str === str) return;                         // unchanged: no new event
      const grp = clip.append('g').attr('opacity', 0);
      if (str != null) {
        const w = measure(str, size, og), px = size * .2;
        if (box) grp.append('rect').attr('x', X).attr('y', top).attr('width', w + px * 2).attr('height', size * 1.04).attr('fill', C.ink);
        text(grp, X + (box ? px : 0), top + size * .8, str, {...og, size, color: ink});
      }
      ev.push({at: s.at + i * lag, str, grp});
    });
    return {ev, top};
  });
  const tcSpec = props.timecode, tcY = Y + nRows * pitch + Math.max(44, size * .3), tcSize = Math.max(40, size * .3);
  let tc = null;
  if (tcSpec) {
    const g = st.root.append('g').attr('opacity', 0), a = text(g, X + 4, tcY, '', {font: F.mono, weight: 500, size: tcSize, color: ink}).attr('fill-opacity', .55);
    const b = text(g, X + 4, tcY, '', {font: F.mono, weight: 500, size: tcSize, color: ink}); tc = {g, a, b, w: measure('00:00:00:', tcSize, {font: F.mono, weight: 500})};
  }
  const life = props.life ?? meta.duration;
  return {seek(t) {
    const out = span(t, life - FR(3), FR(3));
    for (const {ev, top} of rows) {
      let k = -1; ev.forEach((e, j) => { if (t >= e.at) k = j; });
      ev.forEach((e, j) => {
        let dy = 0, op = 0, bl = 0;
        if (j === k) { const p = RISE(span(t, e.at, j === 0 ? first : roll)); op = e.str == null ? 0 : 1; dy = (1 - p) * slotH; bl = j === 0 ? 0 : Math.sin(p * Math.PI) * 12; if (p >= 1) bl = 0; }
        else if (j === k - 1) { const p = RISE(span(t, ev[k].at, roll)); if (p < 1 && e.str != null) { op = 1; dy = -p * slotH; bl = Math.sin(p * Math.PI) * 12; } }
        e.grp.attr('opacity', op).attr('transform', `translate(0 ${(dy - FALL(out) * slotH).toFixed(1)})`); blurTo(e.grp, bl);
      });
    }
    if (tc) {
      const q = span(t, tcSpec.at ?? .5, tcSpec.dur ?? (life - (tcSpec.at ?? .5))), v = (tcSpec.from ?? 0) + ((tcSpec.to ?? 2) - (tcSpec.from ?? 0)) * q, ff = Math.floor((v % 1) * 30);
      tc.a.text(`00:${pad(v / 60)}:${pad(v % 60)}:`); tc.b.text(String(ff).padStart(2, '0')).attr('x', X + 4 + tc.w);
      tc.g.attr('opacity', RISE(span(t, tcSpec.at ?? .5, FR(3))) * (1 - out)).attr('transform', `translate(0 ${(-FALL(out) * 20).toFixed(1)})`);
    }
  }};
}
