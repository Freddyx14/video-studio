import {C, F, M, stage, veil, text, span, ease, leave, hash} from '../../kit.js';
import {mono, box, typeOn, flick, blink, clean, slug, fitMono} from './_hud.js';

// A system status bar: "> section" typed at the left behind a blinking lamp, a [ status ] flag at the right, and under
// them a live spectrum ticker that keeps moving; optionally a tracked mono title above. Can run a whole clip.
// Props: left, right, title, y, color, ground (true = a dark veil behind it).
export const meta = {duration: 6, live: true};
export const defaults = {left: 'edit session', right: 'live', title: '', y: 320, color: 'paper', ground: true};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), y = props.y ?? 320, x0 = M, x1 = 1080 - M;
  const vg = props.ground === false ? null : veil(st, st.root, {top: (y + 190) / 1920, color: 'paper', strength: .94});
  const grp = st.root.append('g');
  const lamp = box(grp, x0, y - 62, 18, 18, {fill: C.crimson});
  const ls = `> ${slug(props.left)}`, rs = `[ ${clean(props.right).toUpperCase()} ]`;
  const a = mono(grp, x0 + 34, y - 44, '', {size: Math.max(24, fitMono(ls, 560, 30, 700)), weight: 700}), b = mono(grp, x1, y - 44, rs, {size: 28, color: C.crimson, anchor: 'end', weight: 700});
  const N = 72, step = (x1 - x0) / N, bars = Array.from({length: N}, (_, i) => box(grp, x0 + i * step, y, step - 5, 4, {fill: C.rule}));
  const ttl = props.title ? text(st.root, 540, y - 100, clean(props.title).toUpperCase(), {font: F.mono, size: 34, weight: 700, track: .24, anchor: 'middle', color: C.ink}) : null;
  const life = props.life ?? meta.duration;
  return {seek(t) {
    const q = leave(t, life, .3), open = span(t, 0, .5), head = (t * .42) % 1.3;
    vg?.attr('opacity', ease(span(t, 0, .4)) * (1 - ease(q))); grp.attr('opacity', 1 - ease(q));
    lamp.attr('opacity', flick(t, 0) * blink(t, 1)); typeOn(a, ls, span(t, .08, .45)); b.attr('opacity', flick(t, .35)); ttl?.attr('opacity', flick(t, .25) * (1 - ease(q)));
    bars.forEach((r, i) => { const u = i / N, near = Math.max(0, 1 - Math.abs(u - head) * 9), hh = 8 + (hash(i, Math.floor(t * 10)) * 18) + near * 44 * hash(i, 7 + Math.floor(t * 16));
      r.attr('y', y - hh / 2).attr('height', hh.toFixed(1)).attr('fill', near > .25 ? C.crimson : C.umber).attr('opacity', u <= open && u >= q ? 1 : 0); });
  }};
}
