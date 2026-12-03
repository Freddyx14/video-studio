import {stage} from '../../kit.js';
import {C, sheet, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, hash, tapeStrip} from './_fx.js';
import {grain} from './_collage.js';

// PHONE, collage CUTAWAY (full frame, hides the speaker): a cut-paper phone, cream body, rounded black paper screen with a notch, four tape
// corners and a dark media placeholder with a tomato play scrap (swap the placeholder for real media). It springs up from below with an
// elastic overshoot and tilt wobble, the ransom-note label slams on above it. Shaken off at `life`.
// Props: label, life, seed.
export const meta = {duration: 3.4, live: true};
export const defaults = {label: 'WATCH THIS'};

const grow = a => Math.max(0, 1 - 1.25 * a.e);
export function mount(el, props = defaults) {
  const st = stage(el, {field: 'paper'}), W = st.W, H = st.H, label = String(props.label ?? defaults.label), seed = props.seed ?? seedOf(label); grain(st);
  const ph = st.root.append('g'), body = ph.append('g');
  sheet(st, body, 660, 1180, {fill: C.card, torn: '', r: 84, lift: 2});
  body.append('rect').attr('x', -290).attr('y', -540).attr('width', 580).attr('height', 1080).attr('rx', 56).attr('fill', '#1B1714');
  body.append('rect').attr('x', -75).attr('y', -522).attr('width', 150).attr('height', 34).attr('rx', 17).attr('fill', C.night);
  body.append('rect').attr('x', -250).attr('y', -430).attr('width', 500).attr('height', 640).attr('rx', 30).attr('fill', '#3A322B');
  body.append('circle').attr('cx', -110).attr('cy', -300).attr('r', 50).attr('fill', C.sun);
  body.append('path').attr('d', 'M-250 210L-250 -40L-120 -140L-10 -30L90 -110L250 20L250 210Z').attr('fill', C.clay).attr('opacity', .85);
  body.append('circle').attr('cy', -110).attr('r', 100).attr('fill', C.crimson).attr('stroke', C.card2).attr('stroke-width', 9);
  body.append('path').attr('d', 'M-30 -164L62 -110L-30 -56Z').attr('fill', '#FFFFFF');
  [[330, 420, C.card2], [330, 330, C.clay], [330, 250, C.pink]].forEach(([w, y, c], i) => body.append('rect').attr('x', -250).attr('y', 260 + i * 62).attr('width', w + 60 - i * 60).attr('height', 26).attr('rx', 13).attr('fill', c).attr('opacity', .9));
  body.append('rect').attr('x', -250).attr('y', 470).attr('width', 500).attr('height', 10).attr('rx', 5).attr('fill', C.card2).attr('opacity', .35);
  body.append('rect').attr('x', -250).attr('y', 470).attr('width', 190).attr('height', 10).attr('rx', 5).attr('fill', C.crimson);
  const tapes = [[-310, -560, -35, C.blush], [310, -560, 35, C.sun], [-310, 560, 35, C.sun], [310, 560, -35, C.blush]].map(([x, y, r, fill]) => tapeStrip(st, ph, x, y, r, {w: 130, h: 36, fill}));
  const plan = planWord(label, {seed}), size = Math.min(130, 900 / plan.w100 * 100), word = makeWord(st, st.root, plan, size, {x: W / 2, y: 300, rot: -2, len: 5});
  const py = H / 2 + 90, outF = props.life ? Math.round((props.life - .8) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), ex = outF != null && fr > outF ? (fr - outF) / FPS : 0, f = ex ? fall(ex, hash(3, seed)) : {dx: 0, dy: 0, r: 0, op: 1}, a = spring(fr, 1, 7);
    if (!a) ph.attr('display', 'none');
    else put(ph, W / 2 + f.dx, py + f.dy + a.e * 1050, 3 + a.e * 7 + f.r, 1, f.op);
    tapes.forEach((k, i) => k.seek(fr, 9 + i * 2));
    word.seek(fr, 8, {step: 1, outF});
  }};
}
