import {stage, comma} from '../../kit.js';
import {grain} from './_collage.js';
import {C, F, text, strip, put, spring, frame, FPS, fall, sheet, seedOf, hash, tapeStrip} from './_fx.js';

// COUNTER (cutaway, fills the frame, nothing on the speaker's face): a torn white sheet over a kraft one slaps down (overshoot + tilt wobble), the number counts up in jumps at 12 fps
// and slams to its final value with a big overshoot, a teal caption strip bounces under it. Props: value, prefix, suffix, label, y, life.
export const meta = {duration: 3.4, live: true};
export const defaults = {value: 40000, prefix: '', suffix: '', label: 'followers', y: 820};

export function mount(el, props = defaults) {
  const st = stage(el, {field: 'paper'}), v = +(props.value ?? defaults.value), y = props.y ?? 900, seed = seedOf(props.label ?? 'x'); grain(st); const pre = props.prefix ?? '', suf = props.suffix ?? '';
  const kraft = st.root.append('g'), card = st.root.append('g'), num = card.append('g'), lab = strip(st, st.root, props.label ?? defaults.label, {size: 54, fill: C.crimson, color: C.card, font: F.italic, weight: 600, seed, padX: 34, padY: 18});
  sheet(st, kraft, 860, 560, {fill: C.clay, torn: 'tblr', seed: seed + 2, lift: 1}); sheet(st, card, 830, 530, {fill: C.card, torn: 'tblr', seed: seed + 6, lift: 2});
  num.append('text').attr('y', 70).attr('text-anchor', 'middle').attr('font-family', F.grot).attr('font-weight', 900).attr('font-size', 250).attr('fill', C.ink); const out = props.life ? Math.round((props.life - .7) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), ex = out != null && fr > out ? (fr - out) / FPS : 0, f = ex ? fall(ex, .4) : {dx: 0, dy: 0, r: 0, op: 1};
    const a = spring(fr, 1, 6); if (!a) { kraft.attr('display', 'none'); card.attr('display', 'none'); lab.g.attr('display', 'none'); return; }
    put(kraft, 540 + f.dx, y + f.dy, 3 + a.e * 10, (a.u < 1 ? .5 + .5 * a.u : 1) + a.e * .35, f.op); put(card, 540 + f.dx, y + f.dy, -2 + a.e * -9 + f.r, (a.u < 1 ? .5 + .5 * a.u : 1) + a.e * .5, f.op);
    const q = Math.min(1, Math.max(0, (fr - 3) / 12)), cur = q >= 1 ? v : Math.floor(v * q * q * (3 - 2 * q) * (.9 + hash(fr, seed) * .1));
    const pop = spring(fr, 15, 5), s = q >= 1 && pop ? 1 + pop.e * .4 : 1, label = pre + (v >= 1000 ? comma(cur) : String(cur)) + suf, fit = Math.min(1, 740 / (label.length * 150));
    num.select('text').text(label); num.attr('transform', `scale(${(s * fit).toFixed(3)})`);
    const b = spring(fr, 13, 5); b ? put(lab.g, 540 + f.dx - 140, y + 330 + f.dy - (b.u < 1 ? (1 - b.u) * 220 : 0) + b.e * 40, 4 + b.e * 12 + f.r, 1 + b.e * .2, f.op) : lab.g.attr('display', 'none');
  }};
}
