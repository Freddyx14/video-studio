import {stage} from '../../kit.js';
import {C, F, sheet, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, hash, handArrow} from './_fx.js';
import {grain} from './_collage.js';

// EXPLAINER STEPS, collage CUTAWAY: 2-4 torn paper cards stacked down the table, each with a big coloured number scrap and the step
// as ransom-note words. Cards fly in alternately from left and right with overshoot (0.25 s apart); hand-drawn dashed arrows link them.
// Props: steps [..], life, seed.
export const meta = {duration: 3.8, live: true};
export const defaults = {steps: ['Record', 'Cut', 'Post']};

export function mount(el, props = defaults) {
  const st = stage(el, {field: 'paper'}), W = st.W, H = st.H, steps = [].concat(props.steps ?? defaults.steps).slice(0, 4), seed = props.seed ?? seedOf(steps.join()); grain(st);
  const n = steps.length, pitch = Math.min(330, 1200 / n), y0 = H / 2 - (n - 1) * pitch / 2, papers = [C.card, C.sun, C.stone, C.pink], discs = [C.crimson, C.sky, C.ink, C.crimson];
  const cards = steps.map((s, i) => {
    const g = st.root.append('g'); sheet(st, g, 860, 250, {fill: papers[i % 4], torn: 'tblr', seed: seed + i * 9, lift: 2});
    const d = g.append('g').attr('transform', 'translate(-340 0)'); d.append('circle').attr('r', 78).attr('fill', discs[i % 4]).attr('stroke', C.card).attr('stroke-width', 8);
    d.append('text').attr('y', 34).attr('text-anchor', 'middle').attr('font-family', F.grot).attr('font-weight', 900).attr('font-size', 100).attr('fill', '#FFFFFF').text(i + 1);
    const plan = planWord(s, {seed: seed + i * 5, rotMax: 6}), size = Math.min(120, 520 / plan.w100 * 100), w = makeWord(st, g, plan, size, {x: 90, y: 0, len: 5});
    const y = y0 + i * pitch, ar = i < n - 1 ? handArrow(st, st.root, [W / 2 + (i % 2 ? 330 : -330), y + 135], [W / 2 + (i % 2 ? 420 : -420), y + pitch / 2], [W / 2 + (i % 2 ? 320 : -320), y + pitch - 130], {color: C.ink, seed: seed + i}) : null;
    return {g, w, ar, y, dir: i % 2 ? 1 : -1, tilt: (hash(i, seed) - .5) * 5};
  });
  const outF = props.life ? Math.round((props.life - .8) * FPS) : null;
  return {seek(t) {
    const fr = frame(t);
    cards.forEach((c, i) => {
      const f0 = 1 + i * 3, a = spring(fr, f0, 6), ex = outF != null && fr > outF + i ? (fr - outF - i) / FPS : 0, f = ex ? fall(ex, hash(i, seed + 9)) : {dx: 0, dy: 0, r: 0, op: 1};
      if (!a) { c.g.attr('display', 'none'); return; }
      put(c.g, W / 2 + f.dx + (a.u < 1 ? (1 - a.u) * 1100 * c.dir : 0) + a.e * 160 * c.dir, c.y + f.dy, c.tilt + a.e * 8 * c.dir + f.r, 1, f.op);
      c.w.seek(fr, f0 + 3, {step: 1}); c.ar?.seek(fr, f0 + 5, 5, outF);
    });
  }};
}
