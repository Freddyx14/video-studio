import {C, F, stage, word, label, chip, span, glide, snap, up, fit, capH, fx} from '../../kit.js';

// The shot becomes a magazine cover: a huge masthead builds across the top, a thin rounded frame draws round the picture, cover lines
// sit at the left edge and a glass barcode tab at the foot. Props: word (masthead), issue, lines (two cover lines), price.
export const meta = {duration: 3.8, live: true};
export const defaults = {word: 'ICON', issue: 'ISSUE 07', lines: ['THE NEW ISSUE', 'ONE IDEA · FULL STORY'], price: '$0.00'};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W} = st, w = up(p.word), size = fit(w, 900, 230), cap = capH(size), my = 300 + cap;
  const per = 2 * (W - 76 + 1208 - 112) + 2 * Math.PI * 56;
  const frame = st.root.append('rect').attr('x', 38).attr('y', 232).attr('width', W - 76).attr('height', 1208).attr('rx', 56).attr('fill', 'none').attr('stroke', C.white).attr('stroke-width', 3).attr('filter', fx('glow')).attr('stroke-dasharray', per);
  const mast = word(st.root, w, W / 2, my, size, {color: C.white, lift: st});
  const issue = chip(st, st.root, p.issue, {x: 70, y: my + 26, size: 20, dot: 'accent'});
  const price = label(st.root, W - 70, my + 66, up(p.price), {size: 24, anchor: 'end', font: F.mono, weight: 700, track: .04, color: C.dim});
  const lines = p.lines.map((l, i) => label(st.root, 74, 1130 + i * 60, up(l), {size: i ? 32 : 46, weight: i ? 600 : 800, font: i ? F.sans : F.head, track: i ? .2 : .06, color: i ? C.white : C.accent, lift: true}));
  const bc = st.root.append('g'), bx = 70, by = 1340;
  bc.append('rect').attr('x', bx).attr('y', by).attr('width', 190).attr('height', 84).attr('rx', 20).attr('fill', C.ink).attr('fill-opacity', .72).attr('stroke', '#fff').attr('stroke-opacity', .14).attr('stroke-width', 2);
  let cx = bx + 20; for (let i = 0; cx < bx + 168; i++) { const bw = 2 + ((i * 7) % 4); bc.append('rect').attr('x', cx).attr('y', by + 14).attr('width', bw).attr('height', 56).attr('rx', 1).attr('fill', C.white); cx += bw + 2 + ((i * 5) % 3); }
  const life = props.life ?? meta.duration, out = life - .6;
  return {seek(t) {
    const o = 1 - glide(span(t, out, .45));
    frame.attr('stroke-dashoffset', per * (1 - snap(span(t, .05, 1.1)))).attr('opacity', .85 * o);
    mast.seek(t, {at: .25, step: .08, out, outStep: .04});
    issue.set(span(t, 1, .5) * o); price.attr('opacity', glide(span(t, 1.1, .4)) * o);
    lines.forEach((l, i) => { const a = glide(span(t, 1.3 + i * .22, .5)); l.attr('opacity', a * o).attr('transform', `translate(${(1 - a) * -24} 0)`); });
    const b = snap(span(t, 1.9, .6)); bc.attr('opacity', b * o).attr('transform', `translate(0 ${(1 - b) * 24})`);
  }};
}
