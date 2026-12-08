import {C, F, stage, letters, brackets, fit, span, glide, mix, leave} from '../../kit.js';
import {mono, typeOn, flick, blink, clean, line} from './_hud.js';

// One huge word decoded cell by cell while a reticle closes in from wide and locks onto it: lime corner brackets,
// crosshair ticks, a typed target label, a [ LOCK ] flag and live coordinates. Works with "behind": "person".
// Props: word, y (baseline), size (max), width, italic (set it in mono), font, color, kicker (target label), step, dur, outFor, x.
export const meta = {duration: 3, live: true};
export const defaults = {word: 'EDITED', y: 540, size: 270, width: 840, italic: false, color: 'ink', kicker: 'target acquired', step: .06, dur: .32, outFor: .34, x: 540};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), font = props.font ?? (props.italic ? F.mono : F.grot), weight = props.italic ? 700 : 900, o = {font, weight}, w = props.width ?? 840, x = props.x ?? 540, y = props.y ?? 540;
  const word = clean(props.word), size = fit(word, w, props.size ?? 270, o), col = C[props.color] ?? props.color ?? C.ink;
  const wg = st.root.append('g').attr('filter', st.url('halo'));
  const wd = letters(wg, word, x, y, size, {font, weight, color: col});
  const bx = x - wd.w / 2 - 34, bw = wd.w + 68, by = y - size * .86, bh = size * 1.08, grp = st.root.append('g').style('filter', `drop-shadow(0 0 8px ${C.night})`);
  const ret = brackets(grp, bx, by, bw, bh, {len: 58, width: 7});
  const ticks = [line(grp, x, by - 40, x, by - 8, C.crimson, 4), line(grp, x, by + bh + 8, x, by + bh + 40, C.crimson, 4)];
  const label = props.kicker ? mono(grp, bx, by - 52, '', {size: 28, color: C.ink}) : null;
  const lock = mono(grp, bx + bw, by - 52, '[ LOCK ]', {size: 28, color: C.crimson, anchor: 'end', weight: 700});
  const read = mono(grp, bx + bw, by + bh + 48, '', {size: 24, color: C.ink, anchor: 'end'});
  const life = props.life ?? meta.duration, out = life - (props.outFor ?? .34), step = props.step ?? .06, dur = props.dur ?? .32, locked = .05 + Math.max(0, word.length - 1) * step + dur * .75;
  return {seek(t) {
    wd.seek(t, {at: .05, step, dur, out});
    const a = glide(span(t, 0, locked)), q = leave(t, life, props.outFor ?? .34), spread = (1 - a) * 110 + q * 80, pulse = t > locked ? 3 + Math.sin((t - locked) * 5) * 3 : 0;
    ret.set(bx - spread - pulse, by - spread * .6 - pulse, bw + (spread + pulse) * 2, bh + spread * 1.2 + pulse * 2); ret.g.attr('opacity', flick(t, 0) * (1 - q));
    ticks.forEach(l => l.attr('opacity', (t > locked ? blink(t, 1.5) : .4) * (1 - q)));
    if (label) typeOn(label, `> ${clean(props.kicker)}`, span(t, .1, .45)).attr('opacity', 1 - q);
    lock.attr('opacity', flick(t, locked) * (1 - q));
    read.text(`X:${String(Math.round(mix(980, x, a))).padStart(4, '0')} Y:${String(Math.round(mix(40, y, a))).padStart(4, '0')}`).attr('opacity', flick(t, .15) * (1 - q));
  }};
}
