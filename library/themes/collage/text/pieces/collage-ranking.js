import {stage} from '../../kit.js';
import {C, F, sheet, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, hash} from './_fx.js';
import {grain} from './_collage.js';

// RANKING, collage CUTAWAY (full frame, hides the speaker): 3-5 torn paper strips stacked like a podium list, each with a numbered paper disc and the item
// as ransom-note words. Counts down: the last place flies in first from alternating sides and #1 lands last, biggest, with the hardest overshoot.
// Props: items [..] (best first, 3-5 words), life, seed.
export const meta = {duration: 4, live: true};
export const defaults = {items: ['First item', 'Second item', 'Third item']};

export function mount(el, props = defaults) {
  const st = stage(el, {field: 'paper'}), W = st.W, H = st.H, items = [].concat(props.items ?? defaults.items).map(x => typeof x === 'object' ? x.label : x).slice(0, 5), n = items.length, seed = props.seed ?? seedOf(items.join()); grain(st);
  const pitch = Math.min(300, 1250 / n), h = Math.min(236, pitch - 22), y0 = H / 2 - (n - 1) * pitch / 2, papers = [C.sun, C.card, C.stone, C.pink, C.card], discs = [C.crimson, C.sky, C.ink, C.crimson, C.sky];
  const cards = items.map((s, i) => {
    const g = st.root.append('g'), big = i === 0 ? 1.06 : 1; sheet(st, g, 880, h, {fill: papers[i], torn: 'tblr', seed: seed + i * 9, lift: 2});
    const d = g.append('g').attr('transform', 'translate(-350 0)'); d.append('circle').attr('r', h * .36).attr('fill', discs[i]).attr('stroke', C.card).attr('stroke-width', 8);
    d.append('text').attr('y', h * .13).attr('text-anchor', 'middle').attr('font-family', F.grot).attr('font-weight', 900).attr('font-size', h * .42).attr('fill', '#FFFFFF').text(i + 1);
    const plan = planWord(String(s), {seed: seed + i * 5, rotMax: 6}), size = Math.min(h * .52, 520 / plan.w100 * 100), w = makeWord(st, g, plan, size, {x: 70, y: 0, len: 5});
    return {g, w, y: y0 + i * pitch, dir: i % 2 ? 1 : -1, tilt: (hash(i, seed) - .5) * 5, big, f0: 1 + (n - 1 - i) * 4};
  });
  const outF = props.life ? Math.round((props.life - .8) * FPS) : null;
  return {seek(t) {
    const fr = frame(t);
    cards.forEach((c, i) => {
      const a = spring(fr, c.f0, i === 0 ? 8 : 6), ex = outF != null && fr > outF + i ? (fr - outF - i) / FPS : 0, f = ex ? fall(ex, hash(i, seed + 9)) : {dx: 0, dy: 0, r: 0, op: 1};
      if (!a) { c.g.attr('display', 'none'); return; }
      const k = i === 0 ? 1.4 : 1;
      put(c.g, W / 2 + f.dx + (a.u < 1 ? (1 - a.u) * 1100 * c.dir : 0) + a.e * 170 * k * c.dir, c.y + f.dy, c.tilt + a.e * 8 * c.dir + f.r, c.big * (1 + (i === 0 ? Math.abs(a.e) * .08 : 0)), f.op);
      c.w.seek(fr, c.f0 + 3, {step: 1});
    });
  }};
}
