import {C, F, stage, letters, fit, tone, span, leave} from '../../kit.js';
import {pill, pop, underline, burst, wob} from './_np.js';

// One giant heavy word across the frame: its letters drop in one after another and bounce, a red marker scribbles
// under it, spark strokes fly off its end and the word keeps rocking. Works with "behind": "person".
// Props: word, y (baseline), size (max), width, italic (red italic serif), font, color (ink|paper|wine|blush|crimson),
// kicker (a tilted red sticker above), step, dur, outFor (how long before its end it starts to leave), x.
export const meta = {duration: 3, live: true};
export const defaults = {word: 'Shipped', y: 560, size: 290, width: 880, italic: false, color: 'ink', kicker: 'status', step: .045, dur: .42, outFor: .34, x: 540};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), serif = props.italic, font = props.font ?? (serif ? F.italic : F.grot), weight = serif || props.font ? 400 : 900, w = props.width ?? 880, x = props.x ?? 540, y = props.y ?? 560;
  const size = fit(props.word, w, props.size ?? 290, {font, weight, track: 0}), light = /paper|blush|white|card/.test(props.color), col = serif && (props.color ?? 'ink') === 'ink' ? C.crimson : tone(props.color ?? 'ink');
  const all = st.root.append('g'), grp = all.append('g').attr('filter', st.url(light ? 'shade' : 'halo'));
  const wd = letters(grp, props.word, x, y, size, {font, weight, color: col, rise: .9});
  const sw = underline(all, wd.x0, wd.x0 + wd.w, y + size * .24, {width: Math.max(10, size * .055), color: col === C.crimson ? C.ink : C.crimson});
  const sp = burst(all, Math.min(990, wd.x0 + wd.w), y - size * .72, {n: 7, r: 26, len: 40, width: 9});
  const kick = props.kicker ? pill(st, all, wd.x0, y - size * .76 - 84, String(props.kicker).toLowerCase(), {size: 30, dot: true}) : null;
  const life = props.life ?? meta.duration, out = life - (props.outFor ?? .34), step = props.step ?? .045, landed = .1 + [...String(props.word)].length * step;
  return {seek(t) {
    wd.seek(t, {at: .03, step, dur: props.dur ?? .42});
    pop(all, x, y - size * .35, 1, {out: span(t, out + .06, .26), tilt: -2 + wob(t, 0, .7, 2.4)});
    sw.draw(span(t, landed, .35)); sp.set(span(t, landed + .15, .45));
    if (kick) pop(kick.g, kick.cx, kick.cy, span(t, .18, .45), {tilt: -6 + wob(t, 1, 1.5), rot: -25});
  }};
}
