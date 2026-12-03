import {stage} from '../../kit.js';
import {C, sheet, put, spring, frame, FPS, fall, hash, planWord, makeWord, seedOf, tapeStrip, handArrow} from './_fx.js';

// STICKER LABEL, collage OVERLAY (top band, default y 380): a kraft label cut from card is slapped on with elastic overshoot and a tilt wobble,
// the word is set on it as ransom-note scraps, two tape strips stick on its corners and a small dashed hand-drawn arrow whips out to a target.
// Props: label, x, y (label centre; keep y 260-560), size (glyph px), tx, ty (arrow target; default beside the label, omit arrow with arrow:false),
// paper ('kraft' | 'sun' | 'pink' | 'sky' | 'cream'), tilt (deg), life (s, then it is shaken off), seed.
export const meta = {duration: 3, live: true};
export const defaults = {label: 'NEW', x: 330, y: 390, size: 96};

const PAPER = {kraft: C.clay, sun: C.sun, pink: C.pink, sky: '#BFD0FA', cream: C.paper};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), raw = String(props.label ?? defaults.label), seed = props.seed ?? seedOf(raw), tilt = props.tilt ?? -4;
  const plan = planWord(raw, {seed, rotMax: 6, avoid: ['ink']}), size = Math.min(props.size ?? 96, 640 / plan.w100 * 100);
  const bw = plan.w100 * size / 100 + 90, bh = size * 1.25 + 56;
  const x = Math.min(1010 - bw / 2, Math.max(70 + bw / 2, props.x ?? 330)), y = Math.min(560 - bh / 2, Math.max(250 + bh / 2, props.y ?? 390));
  const base = st.root.append('g'); sheet(st, base, bw, bh, {fill: PAPER[props.paper] ?? C.clay, torn: 'tblr', seed: seed + 2, lift: 2});
  const word = makeWord(st, st.root, plan, size, {x, y, rot: tilt, len: 5});
  const rr = a => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return (px, py) => [x + px * c - py * s, y + px * s + py * c]; }, R = rr(tilt);
  const t1 = R(-bw / 2 + 18, -bh / 2 + 6), t2 = R(bw / 2 - 18, bh / 2 - 6);
  const tapes = [tapeStrip(st, st.root, t1[0], t1[1], tilt - 38, {w: 110, h: 34, fill: C.pink}), tapeStrip(st, st.root, t2[0], t2[1], tilt - 38, {w: 110, h: 34, fill: C.sun})];
  let arrow = null;
  if (props.arrow !== false) {
    const tx = props.tx ?? Math.min(1000, x + bw / 2 + 190), ty = props.ty ?? y + 120, p0 = R(bw / 2 - 30, bh / 2 + 8), c = [(p0[0] + tx) / 2 + 20, p0[1] + 90];
    arrow = handArrow(st, st.root, p0, c, [tx, ty], {color: C.ink, seed, width: 7});
  }
  const outF = props.life ? Math.round((props.life - .7) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), a = spring(fr, 1, 6), tt = outF != null ? (fr - outF) / FPS : 0, f = tt > 0 ? fall(tt, .4) : {dx: 0, dy: 0, r: 0, op: 1};
    if (!a) base.attr('display', 'none');
    else { const b = (hash(fr % 3, seed) - .5) * 1.2; put(base, x + f.dx, y + f.dy, tilt + a.e * 9 + b + f.r, 1 + a.e * .35, f.op); }
    word.seek(fr, 3, {step: 1, outF});
    tapes.forEach((tp, i) => tp.seek(fr, 5 + i * 2, outF)); arrow?.seek(fr, 9, 5, outF);
  }};
}
