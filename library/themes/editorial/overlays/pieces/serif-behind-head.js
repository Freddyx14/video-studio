import {C, F, stage, measure, fit, text, label, twoToneInk, span, FR, RISE} from '../../kit.js';
import {plain, blurTo} from './_text.js';

// A big serif power word, letter by letter (about 1 letter every 1-2 frames; each letter fades and unblurs over ~7 frames), that holds
// until the piece ends with no exit move. Prop flat (true on a flat merlot field such as the hook) = plain cream. Otherwise filled with twoToneInk(): cream over dark footage, merlot over bright (the compositor does it).
// Meant for "behind": "person". masthead: true sets a cover masthead in the Didone (Bodoni Moda) with a small mono kicker above it.
// Props: word, y (baseline), size (max; the word is fitted to width), width, x, align (middle|start|end), stagger (frames per letter),
// dur (frames of each letter's fade), masthead, kicker (masthead only), at (s). With props.life only: a 3-frame fade at the very end.
export const meta = {duration: 3, live: true};
export const defaults = {word: 'EDIT', y: 560, size: 380, width: 936, x: 540, align: 'middle', stagger: 1.5, dur: 7, masthead: false, kicker: 'NO. 01 · THE EDIT ISSUE', begin: .1};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), mast = !!props.masthead, word = plain(props.word ?? 'EDITA'), width = props.width ?? 936;
  const font = mast ? F.serif : F.head, weight = mast ? 700 : 400, track = mast ? .02 : 0, o = {font, weight, track};
  const size = fit(word, width, props.size ?? (mast ? 300 : 380), o), chars = [...word], ink = props.flat ? C.cream : twoToneInk();
  const total = measure(word, size, o), al = props.align ?? 'middle', X = props.x ?? 540, x0 = al === 'middle' ? X - total / 2 : al === 'end' ? X - total : X, y = props.y ?? 560;
  const grp = st.root.append('g'), nodes = chars.map((ch, i) => {
    const pre = measure(chars.slice(0, i).join(''), size, o);
    return text(grp, x0 + pre, y, ch, {font, weight, size, color: ink, track}).attr('opacity', 0);
  });
  const kick = mast && props.kicker ? label(st.root, x0 + total / 2, y - size * .88 - 14, props.kicker, {size: 28, color: ink, anchor: 'middle', font: F.mono, weight: 500, track: .12}).attr('opacity', 0) : null;
  const at = props.begin ?? .1, step = FR(props.stagger ?? 1.5), dur = FR(props.dur ?? 7);
  return {seek(t) {
    nodes.forEach((n, i) => { const p = RISE(span(t, at + i * step, dur)); n.attr('opacity', p.toFixed(3)); blurTo(n, (1 - p) * 20); });
    kick?.attr('opacity', RISE(span(t, at, FR(6))));
    grp.attr('opacity', props.life ? 1 - span(t, props.life - FR(3), FR(3)) : 1);
  }};
}
