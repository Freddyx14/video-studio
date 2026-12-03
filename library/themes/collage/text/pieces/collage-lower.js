import {stage} from '../../kit.js';
import {C, F, strip, put, spring, frame, FPS, fall, planWord, makeWord, seedOf} from './_fx.js';

// LOWER THIRD, collage: a kraft strip shoots in from the left and overshoots past its mark, the name slams on in ransom-note scraps,
// a coloured role scrap drops under it. Sits BELOW the speaker's chin (default y 1430, bar height ~190), never on the face. See-through.
// Props: name, role, y, life, seed.
export const meta = {duration: 3, live: true};
export const defaults = {name: 'Your Name', role: 'creator', y: 1490};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), name = String(props.name ?? defaults.name), role = String(props.role ?? defaults.role), seed = props.seed ?? seedOf(name), y = props.y ?? 1490;
  const plan = planWord(name, {seed, rotMax: 6}), size = Math.min(84, 800 / plan.w100 * 100), W = plan.w100 * size / 100 + 90;
  const base = st.root.append('g'), sB = strip(st, base, ' ', {size: 10, minW: W, fill: C.clay, seed: seed + 1, padY: size * 1.25, lift: 2}), word = makeWord(st, st.root, plan, size, {x: 0, y: 0, len: 5});
  const lab = strip(st, st.root, role, {size: 36, fill: C.crimson, color: C.card, font: F.italic, weight: 600, seed: seed + 4, padX: 24, padY: 12});
  const x0 = 50 + W / 2, outF = props.life ? Math.round((props.life - .6) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), a = spring(fr, 1, 6), exit = outF != null && fr > outF ? (fr - outF) / FPS : 0, f = exit ? fall(exit, .3) : {dx: 0, dy: 0, r: 0, op: 1};
    if (!a) { base.attr('display', 'none'); word.g.attr('display', 'none'); lab.g.attr('display', 'none'); return; }
    const sx = x0 + f.dx - a.e * 420 - (a.u < 1 ? (1 - a.u) * 700 : 0), rot = -2 + a.e * 6 + f.r;
    put(base, sx, y + f.dy, rot, 1, f.op);
    word.g.attr('display', null).attr('opacity', f.op >= .999 ? null : f.op.toFixed(2)).attr('transform', `translate(${sx.toFixed(1)} ${(y - 4 + f.dy).toFixed(1)}) rotate(${rot})`);
    word.seek(fr, 4, {step: 1});
    const b = spring(fr, 9, 5); b ? put(lab.g, sx + W / 2 - lab.w / 2 - 10, y + sB.h / 2 + 12 + f.dy - (b.u < 1 ? (1 - b.u) * 120 : 0) + b.e * 24, 3 + b.e * 8 + f.r, 1 + b.e * .12, f.op) : lab.g.attr('display', 'none');
  }};
}
