import {stage} from '../../kit.js';
import {C, F, strip, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, measure} from './_fx.js';

// BIG NUMBER, collage OVERLAY (top band, see-through, over footage): a huge number in ransom-note scraps is slammed in, counts up in
// three jumps (each jump re-slams the digits), overshoots past its value and settles on it. A small paper label scrap drops under it.
// Lives in the clear band above the speaker's head (y 232-600); never on the face.
// Props: value (number), prefix, suffix (e.g. '%', 'K'), decimals, label, x, y (centre of the digits), size, life, seed.
export const meta = {duration: 3.2, live: true};
export const defaults = {value: 12400, prefix: '', suffix: '', decimals: 0, label: 'your label here', x: 540, y: 370, size: 200};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 540, y = props.y ?? 370, wMax = 2 * Math.min(x - 70, 1010 - x) - 20;
  const v = props.value ?? defaults.value, dec = props.decimals ?? 0, pre = props.prefix ?? '', suf = props.suffix ?? '';
  const num = Number(String(v).replace(/,/g, '')), numeric = Number.isFinite(num);
  const fmt = n => pre + n.toLocaleString('en-US', {minimumFractionDigits: dec, maximumFractionDigits: dec}) + suf;
  const strs = numeric ? [.35, .72, 1.12, 1].map(k => fmt(+(num * k).toFixed(dec))) : [pre + String(v) + suf];
  const seed = props.seed ?? seedOf(String(v) + (props.label ?? ''));
  const plans = strs.map((s, k) => planWord(s, {seed: seed + k * 13, rotMax: 7})), size = Math.min(props.size ?? 200, ...plans.map(p => wMax / p.w100 * 100));
  const sf = numeric ? [0, 2, 4, 6] : [0], last = strs.length - 1;
  const words = plans.map((p, k) => makeWord(st, st.root, p, size, {x, y, rot: -2 + k * .6, len: k === last ? 6 : 3}));
  const label = String(props.label ?? defaults.label), lsz = Math.min(50, 50 * (wMax - 80) / measure(label, 50, {font: F.grot, weight: 800}));
  const lab = strip(st, st.root, label, {size: lsz, fill: C.sun, seed: seed + 4, padX: 28, padY: 16}), ly = y + size * .62 + 62;
  const outF = Math.round(((props.life ?? meta.duration) - .8) * FPS);
  return {seek(t) {
    const fr = frame(t), ex = fr > outF ? (fr - outF) / FPS : 0, f = ex ? fall(ex, .3) : {dx: 0, dy: 0, r: 0, op: 1};
    words.forEach((w, k) => { const on = fr >= sf[k] && (k === last || fr < sf[k + 1]); w.g.attr('display', on ? null : 'none'); if (on) w.seek(fr, sf[k], k === last ? {step: 1, outF} : {step: 0}); });
    const a = spring(fr, 7, 6);
    a ? put(lab.g, x + f.dx, ly + f.dy - (a.u < 1 ? (1 - a.u) * 140 : 0) - a.e * 26, -2 + a.e * 9 + f.r, 1 + a.e * .14, f.op) : lab.g.attr('display', 'none');
  }};
}
