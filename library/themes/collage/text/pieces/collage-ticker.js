import {stage} from '../../kit.js';
import {C, F, strip, put, spring, frame, FPS, fall, planWord, makeWord, seedOf} from './_fx.js';

// TICKER, collage (OVERLAY top band, see-through): a torn paper news-ticker strip slides in from the right and overshoots its mark, the
// headline slams on in ransom-note scraps (two lines if long), and a small tomato BREAKING scrap label drops onto its corner. Shaken off at life.
// Props: text (headline), label (default BREAKING), y (centre, 232-600), life (s), seed.
export const meta = {duration: 3.4, live: true};
export const defaults = {text: 'Big news just landed', label: 'BREAKING', y: 360};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), text = String(props.text ?? defaults.text), label = String(props.label ?? defaults.label), seed = props.seed ?? seedOf(text), y = props.y ?? 360;
  const ws = text.split(/\s+/).filter(Boolean), one = planWord(text, {seed, avoid: ['kraft', 'sand', 'news']});
  let rows = [text]; if (one.w100 * 56 / 100 > 800 && ws.length > 1) { const k = Math.ceil(ws.length / 2); rows = [ws.slice(0, k).join(' '), ws.slice(k).join(' ')]; }
  const plans = rows.map((r, i) => planWord(r, {seed: seed + i * 61, avoid: ['kraft', 'sand', 'news']})), size = Math.max(40, Math.min(76, ...plans.map(p => 790 / p.w100 * 100))), pitch = size * 1.28, H = rows.length * pitch + 56;
  const base = st.root.append('g'), sB = strip(st, base, ' ', {size: 10, minW: 900, fill: C.card, seed: seed + 2, padY: H - 12.5, lift: 2});
  const words = plans.map((p, i) => makeWord(st, base, p, size, {x: 0, y: (i - (rows.length - 1) / 2) * pitch + 12, len: 5, rot: (i % 2 ? .8 : -.8)}));
  const lab = strip(st, st.root, label, {size: 40, fill: C.crimson, color: C.card, font: F.grot, weight: 800, seed: seed + 4, padX: 22, padY: 14});
  const life = props.life ?? meta.duration, outF = Math.round((life - .8) * FPS);
  return {seek(t) {
    const fr = frame(t), a = spring(fr, 1, 6), tt = (fr - outF) / FPS, f = tt > 0 ? fall(tt, .6) : {dx: 0, dy: 0, r: 0, op: 1};
    if (!a || f.op <= .01) { base.attr('display', 'none'); lab.g.attr('display', 'none'); return; }
    const dx = a.e * 300 + (a.u < 1 ? Math.pow(1 - a.u, 3) * 1250 : 0);
    put(base, 540 + dx + f.dx, y + f.dy, 1 + a.e * 3 + f.r, 1, f.op);
    let f0 = 4; words.forEach(w => { w.seek(fr, f0, {step: 1}); f0 += w.arrive(1) - 4; });
    const b = spring(fr, 9, 5);
    b ? put(lab.g, 540 - 450 + lab.w / 2 - 10 + f.dx, y - H / 2 - 4 + f.dy - (b.u < 1 ? (1 - b.u) * 140 : 0) + b.e * 30, -5 + b.e * 9 + f.r, 1 + b.e * .15, f.op) : lab.g.attr('display', 'none');
  }};
}
