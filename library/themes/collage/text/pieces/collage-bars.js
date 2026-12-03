import {stage, comma} from '../../kit.js';
import {C, F, sheet, tornPath, paperDefs, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, hash, text} from './_fx.js';
import {grain} from './_collage.js';

// EXPLAINER BARS, collage CUTAWAY: a compare chart cut from paper. A torn cream chart sheet slaps down, then torn paper bars shoot up
// from the baseline, overshoot their height and settle; values count in jumps on white tags, labels are ransom-note words.
// Props: title (ransom words), items [{label, value}] (2-4), life, seed.
export const meta = {duration: 3.6, live: true};
export const defaults = {title: 'VIEWS', items: [{label: 'before', value: 800}, {label: 'after', value: 24000}]};

export function mount(el, props = defaults) {
  const st = stage(el, {field: 'paper'}), W = st.W, H = st.H, items = (props.items ?? defaults.items).slice(0, 4), n = items.length, seed = props.seed ?? seedOf(props.title ?? 'b'), pp = paperDefs(st); grain(st);
  const base = H / 2 + 520, MAXH = 820, bw = Math.min(300, 780 / n - 50), max = Math.max(...items.map(i => i.value)), cols = [C.stone, C.crimson, C.sun, C.sky], plate = st.root.append('g');
  sheet(st, plate, 940, 1500, {fill: C.card, torn: 'tblr', seed: seed + 3, lift: 2});
  const tp = planWord(props.title ?? defaults.title, {seed}), ts = Math.min(110, 700 / tp.w100 * 100), title = makeWord(st, st.root, tp, ts, {x: W / 2, y: H / 2 - 600, rot: -2, len: 5});
  const bars = items.map((it, i) => {
    const g = st.root.append('g'), h = Math.max(50, it.value / max * MAXH), d = tornPath(-bw / 2, -h, bw, h, {seed: seed + i * 7, amp: 3.5, step: 12, sides: 'tlr'});
    g.append('path').attr('d', d).attr('fill', C.card2).attr('stroke', C.card2).attr('stroke-width', 8).attr('filter', pp.lift1); g.append('path').attr('d', d).attr('fill', cols[i % 4]); g.append('path').attr('d', d).attr('fill', pp.fibre).attr('opacity', .4);
    const tag = g.append('g'); tag.append('rect').attr('x', -110).attr('y', -62).attr('width', 220).attr('height', 96).attr('rx', 8).attr('fill', C.card).attr('filter', pp.lift1).attr('transform', 'rotate(-3)');
    const v = tag.append('text').attr('text-anchor', 'middle').attr('y', 12).attr('font-family', F.grot).attr('font-weight', 900).attr('font-size', 64).attr('fill', C.ink);
    const lp = planWord(it.label, {seed: seed + i * 3, rotMax: 6}), ls = Math.min(76, bw * 1.1 / lp.w100 * 100), lw = makeWord(st, st.root, lp, ls, {x: W / 2 + (i - (n - 1) / 2) * (bw + 70), y: base + 90, len: 5});
    return {g, tag, v, h, it, lw, x: W / 2 + (i - (n - 1) / 2) * (bw + 70)};
  });
  const outF = props.life ? Math.round((props.life - .8) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), ex = outF != null && fr > outF ? (fr - outF) / FPS : 0, f = ex ? fall(ex, .5) : {dx: 0, dy: 0, r: 0, op: 1}, a = spring(fr, 0, 6);
    a ? put(plate, W / 2 + f.dx, H / 2 + f.dy, -1.5 + a.e * 4 + f.r, (a.u < 1 ? .5 + .5 * a.u : 1) + a.e * .15, f.op) : plate.attr('display', 'none');
    title.seek(fr, 3, {step: 1, outF});
    bars.forEach((b, i) => { const f0 = 5 + i * 3, c = spring(fr, f0, 6); if (!c) { b.g.attr('display', 'none'); return; }
      const k = c.u < 1 ? c.u : 1, sy = Math.max(.01, k + c.e * .25), q = Math.min(1, Math.max(0, (fr - f0) / 9));
      b.g.attr('display', null).attr('opacity', f.op >= .999 ? null : f.op.toFixed(2)).attr('transform', `translate(${(b.x + f.dx).toFixed(1)} ${(base + f.dy).toFixed(1)}) scale(1 ${sy.toFixed(3)})`);
      b.v.text(comma(Math.round(b.it.value * q))); b.tag.attr('transform', `translate(0 ${-b.h - 40}) scale(1 ${(1 / sy).toFixed(3)})`); b.lw.seek(fr, f0 + 2, {step: 1, outF}); });
  }};
}
