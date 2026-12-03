import {stage, measure, text} from '../../kit.js';
import {C, F, sheet, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, hash, handArrow} from './_fx.js';
import {grain} from './_collage.js';

// TIMELINE, collage CUTAWAY (full frame, hides the speaker): a hand-drawn dashed line runs down the table and 3-5 torn paper milestone cards pop onto it
// from a tomato dot, alternating left and right with an elastic overshoot; each card has a ransom-note year/word and a short label.
// Props: items [{year, label}] (3-5), life, seed.
export const meta = {duration: 4.4, live: true};
export const defaults = {items: [{year: 'Day 1', label: 'The idea'}, {year: 'Day 30', label: 'First version'}, {year: 'Day 90', label: 'Real growth'}, {year: 'Today', label: 'Where we are'}]};

export function mount(el, props = defaults) {
  const st = stage(el, {field: 'paper'}), W = st.W, H = st.H, items = (props.items ?? defaults.items).slice(0, 5), n = items.length, seed = props.seed ?? seedOf(items.map(i => i.year).join()); grain(st);
  const pitch = Math.min(300, 1200 / n), y0 = H / 2 - (n - 1) * pitch / 2, papers = [C.card, C.sun, C.stone, C.pink, C.card];
  const line = handArrow(st, st.root, [W / 2, y0 - 150], [W / 2 + 70, H / 2], [W / 2, y0 + (n - 1) * pitch + 150], {color: C.ink, seed});
  const cards = items.map((it, i) => {
    const dir = i % 2 ? 1 : -1, g = st.root.append('g'), y = y0 + i * pitch;
    g.append('rect').attr('x', dir > 0 ? 0 : -60).attr('y', -3).attr('width', 60).attr('height', 6).attr('fill', C.ink);
    const card = g.append('g').attr('transform', `translate(${dir * 270} 0)`); sheet(st, card, 440, 262, {fill: papers[i], torn: 'tblr', seed: seed + i * 7, lift: 2});
    const plan = planWord(String(it.year), {seed: seed + i * 5, rotMax: 6}), size = Math.min(100, 370 / plan.w100 * 100), w = makeWord(st, card, plan, size, {x: 0, y: -52, len: 5});
    const lb = String(it.label ?? ''), ws = lb.split(' '), one = measure(lb, 44, {font: F.grot, weight: 800}) <= 400 || ws.length < 2, k = Math.ceil(ws.length / 2), ls = one ? [lb] : [ws.slice(0, k).join(' '), ws.slice(k).join(' ')];
    const sz = Math.min(44, ...ls.map(l => 44 * 400 / Math.max(1, measure(l, 44, {font: F.grot, weight: 800}))));
    ls.forEach((l, j) => text(card, 0, one ? 82 : 62 + j * 50, l, {font: F.grot, weight: 800, size: sz, anchor: 'middle', color: C.ink}));
    const dot = st.root.append('circle').attr('r', 28).attr('fill', C.crimson).attr('stroke', C.card).attr('stroke-width', 8).attr('cx', W / 2).attr('cy', y);
    return {g, dot, w, y, dir, tilt: (hash(i, seed) - .5) * 5, f0: 8 + i * 5};
  });
  const outF = props.life ? Math.round((props.life - .8) * FPS) : null;
  return {seek(t) {
    const fr = frame(t); line.seek(fr, 0, 14, outF);
    cards.forEach((c, i) => {
      const a = spring(fr, c.f0, 7), ex = outF != null && fr > outF + i ? (fr - outF - i) / FPS : 0, f = ex ? fall(ex, hash(i, seed + 9)) : {dx: 0, dy: 0, r: 0, op: 1};
      if (!a) { c.g.attr('display', 'none'); c.dot.attr('display', 'none'); return; }
      put(c.g, W / 2 + f.dx, c.y + f.dy, c.tilt + a.e * 10 * c.dir + f.r, (a.u < 1 ? .15 + .85 * a.u : 1) + a.e * .3, f.op);
      c.dot.attr('display', f.op > .01 ? null : 'none').attr('opacity', f.op >= .999 ? null : f.op.toFixed(2)).attr('transform', `translate(${f.dx.toFixed(1)} ${f.dy.toFixed(1)}) translate(${W / 2} ${c.y}) scale(${(1 + Math.abs(a.e) * .5).toFixed(3)}) translate(${-W / 2} ${-c.y})`);
      c.w.seek(fr, c.f0 + 3, {step: 1});
    });
  }};
}
