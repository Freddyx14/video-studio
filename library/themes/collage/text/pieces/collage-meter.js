import {stage, clamp} from '../../kit.js';
import {C, F, sheet, tornPath, paperDefs, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, text} from './_fx.js';

// PROGRESS METER, collage OVERLAY (top band, see-through): a kraft paper strip drops in with overshoot, a ransom-note label slams on it, and a torn
// tomato bar fills a cream track, overshooting its value and settling, while a white tag at the bar tip counts up. Sits in the band above the speaker's head.
// Props: label, value (0..max), max (100), suffix ('%'), x, y (centre of the strip), life, seed.
export const meta = {duration: 3.4, live: true};
export const defaults = {label: 'Progress', value: 72, max: 100, suffix: '%', x: 540, y: 410};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 540, y = props.y ?? 410, pp = paperDefs(st), label = String(props.label ?? defaults.label), seed = props.seed ?? seedOf(label);
  const max = props.max ?? 100, val = Number(props.value ?? defaults.value), frac = clamp(val / max), suf = props.suffix ?? '%', TW = 800, TX = -TW / 2, TY = 40, TH = 64;
  const grp = st.root.append('g'); sheet(st, grp, 900, 280, {fill: C.clay, torn: 'tblr', seed: seed + 2, lift: 2});
  const plan = planWord(label, {seed, rotMax: 6}), size = Math.min(86, 760 / plan.w100 * 100), word = makeWord(st, grp, plan, size, {x: 0, y: -58, rot: -1.5, len: 5});
  const track = grp.append('g').attr('filter', pp.lift1);
  track.append('path').attr('d', tornPath(TX - 4, TY - 4, TW + 8, TH + 8, {seed: seed + 5, amp: 2, step: 11})).attr('fill', C.card2);
  track.append('path').attr('d', tornPath(TX, TY, TW, TH, {seed: seed + 6, amp: 2.2, step: 11})).attr('fill', C.card);
  const fill = grp.append('g'), fp = fill.append('path').attr('fill', C.crimson), fb = fill.append('path').attr('fill', pp.fibre).attr('opacity', .4);
  const tag = grp.append('g'); tag.append('rect').attr('x', -85).attr('y', -42).attr('width', 170).attr('height', 84).attr('rx', 8).attr('fill', C.card).attr('filter', pp.lift1).attr('transform', 'rotate(-4)');
  const tv = tag.append('text').attr('text-anchor', 'middle').attr('y', 20).attr('font-family', F.grot).attr('font-weight', 900).attr('font-size', 56).attr('fill', C.ink);
  const outF = Math.round(((props.life ?? meta.duration) - .8) * FPS);
  return {seek(t) {
    const fr = frame(t), a = spring(fr, 0, 6), ex = fr > outF ? (fr - outF) / FPS : 0, f = ex ? fall(ex, .6) : {dx: 0, dy: 0, r: 0, op: 1};
    if (!a) { grp.attr('display', 'none'); return; }
    put(grp, x + f.dx, y + f.dy - (a.u < 1 ? (1 - a.u) * 420 : 0) - a.e * 60, -1.5 + a.e * 6 + f.r, 1, f.op);
    word.seek(fr, 3, {step: 1});
    const b = spring(fr, 5, 9), k = b ? clamp((1 - b.e) * frac, 0, Math.min(1, frac * 1.25)) : 0, w = Math.max(14, TW * k);
    const d = tornPath(TX + 3, TY + 3, w - 6 + 3, TH - 6, {seed: seed + 9, amp: 2, step: 10});
    fp.attr('d', d); fb.attr('d', d);
    const tx = clamp(TX + w, TX + 90, TX + TW - 90), tb = spring(fr, 5, 9);
    tv.text(Math.round(val * (b ? Math.min(1, b.u * 1.05) : 0)) + suf);
    tag.attr('transform', `translate(${tx.toFixed(1)} ${TY + TH / 2}) rotate(${(-3 + (tb ? tb.e * 6 : 0)).toFixed(1)}) scale(${(1 + (tb ? Math.abs(tb.e) * .1 : 0)).toFixed(3)})`);
  }};
}
