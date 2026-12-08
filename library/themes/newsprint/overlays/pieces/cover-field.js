import {C, M, stage, fieldOf, line, measure, fit, halftone, tape, span, leave, ease, easeIn} from '../../kit.js';
import {pop, wob, mono, pill, box, underline, blink, burst, strip} from './_np.js';

// A poster wall that fills the frame: a flat field with halftone blots in the corners, a mono feed header, and the
// headline slapping on as giant taped paper slabs from alternate sides, a red marker under the last. Made to be used
// with "behind": "person": the speaker is then cut out in front of it. Without it, it is a full-frame title card.
// Props: field (wine|ink|paper|stone|blush), lines, left, right (header), y (header line), size (max),
// step (s between lines), at ([s per line], overrides step), slide (px), outAt (the field whips off then; null = stays).
export const meta = {duration: 2.4, live: true};
export const defaults = {field: 'paper', lines: ['Nobody', '*edited* this'], left: 'signal feed', right: 'LIVE', y: 272, size: 210, step: .22, at: null, slide: 440, outAt: null};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), f = fieldOf(props.field), y = props.y ?? 272, arr = [].concat(props.lines), x0 = M, x1 = 1080 - M;
  const all = st.root.append('g'); all.append('rect').attr('x', -40).attr('y', -40).attr('width', 1160).attr('height', 2000).attr('fill', f.bg);
  const dots = all.append('g'); halftone(st, dots, {x: 600, y: 1440, w: 520, h: 520, color: f.dark ? C.night : C.crimson, cell: 30, opacity: .8});
  const dots2 = all.append('g'); halftone(st, dots2.append('g').attr('transform', 'translate(420 1180) rotate(180)'), {x: 0, y: 0, w: 480, h: 420, color: f.dark ? C.night : C.fog, cell: 30, opacity: .9, seed: 2});
  const lt = props.left ? mono(all, x0, y, `// ${strip(props.left).toLowerCase()}`, {size: 30, weight: 700, color: f.fg}) : null;
  const rt = props.right ? pill(st, all, x1, y - 38, String(props.right).toUpperCase(), {size: 28, anchor: 'end', dot: true, bg: f.dark ? C.night : C.crimson}) : null;
  const size = fit(arr, x1 - x0 - 90, props.size ?? 210), sh = size * 1.2, pitch = sh + 22;
  const rows = arr.map((s, i) => { const bw = measure(s, size) + 72, bx = i % 2 ? Math.max(x0, x1 - bw) : x0, by = y + 68 + i * pitch, g = all.append('g'), dark = !f.dark && i % 2 === 0;
    box(st, g, bx, by, bw, sh, {fill: dark ? C.night : C.card, r: 24});
    const ln = line(st, g, s, bx + 36, by + sh * .75, size, {color: dark ? C.paper : C.ink, accent: dark ? C.blush : C.crimson});
    if (i === 0) tape(g, bx + bw - 30, by + 8, {w: 150, h: 46, rot: 38, opacity: .92});
    return {g, ln, cx: bx + bw / 2, cy: by + sh / 2, bx, bw, by, at: props.at?.[i] ?? .04 + i * (props.step ?? .22), dir: i % 2 ? 1 : -1, i}; });
  const last = rows.at(-1), sw = last ? underline(all, last.bx + 30, last.bx + last.bw - 30, last.by + sh + 18, {width: 14, color: f.dark ? C.paper : C.crimson}) : null;
  const sp = last ? burst(all, Math.min(1000, last.bx + last.bw), last.by, {r: 30, len: 50, width: 11, color: f.dark ? C.paper : C.crimson}) : null;
  const slide = props.slide ?? 440;
  return {seek(t) {
    const q = props.outAt == null ? 0 : span(t, props.outAt, .26), k = easeIn(q);
    all.attr('transform', `translate(${(-k * 1500).toFixed(1)} 0) rotate(${(-k * 12).toFixed(2)} 540 960)`).attr('opacity', q >= 1 ? 0 : 1);
    dots.attr('transform', `translate(${wob(t, 0, 14)} ${(1 - ease(span(t, 0, .35))) * 400})`); dots2.attr('transform', `translate(${wob(t, 2, 10) - (1 - ease(span(t, .05, .35))) * 400} 0)`);
    lt?.attr('opacity', ease(span(t, .05, .2))); if (rt) { pop(rt.g, rt.cx, rt.cy, span(t, .1, .4), {from: .2, rot: 20, tilt: 2}); rt.dot.attr('opacity', blink(t)); }
    for (const r of rows) { pop(r.g, r.cx, r.cy, span(t, r.at, .45), {from: .85, rot: r.dir * 14, dx: r.dir * slide, dy: 0, tilt: r.dir * 1.3 + wob(t, r.i, .4)}); r.ln.set(span(t, r.at + .07, .42)); }
    if (last) { sw.draw(span(t, last.at + .3, .3)); sp.set(span(t, last.at + .32, .45)); }
  }};
}
