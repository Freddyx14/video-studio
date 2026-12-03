import {C, F, M, stage, measure, fit, text, span, FR, RISE, POP, MAIN, FALL, clamp} from '../../kit.js';
import {payoff, lerp, blurTo, plain} from './_text.js';

// A caption-sized word in the caption spot flies up and grows into the title stack in ~6 frames with motion blur (grotesk, cream on a merlot
// box); then word chips (grotesk on merlot) pop in one per spoken word, and a slam label (the payoff-word "slam" look) lands at the end.
// An optional `sub` (italic gold, wipes in from the left on merlot) can sit under the title word.
// Props: word, size (title size, fitted), x (title centre), y (title centre), capY (the caption spot), flyAt, sub {text, at}, chips [{text, at}],
// chipsY (top of the chip rows), chipSize, slam {text, at}, slamY (baseline), slamSize, width.
export const meta = {duration: 3.8, live: true};
export const defaults = {word: 'BIGGER', size: 170, x: 540, y: 400, capY: 1330, flyAt: .2, width: 936,
  sub: {text: 'captions.', at: .6}, chips: [{text: "THAT'S", at: 1.25}, {text: 'JUST', at: 1.4}, {text: 'ONE', at: 1.55}, {text: 'MORE', at: 1.7}], chipsY: 900, chipSize: 46,
  slam: {text: 'sentence.', at: 2}, slamY: 1190, slamSize: 120};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), og = {font: F.grot, weight: 900}, word = String(props.word ?? 'BIGGER'), W = props.width ?? 936;
  const size = fit(word, W - 80, props.size ?? 170, og), X = props.x ?? 540, Y = props.y ?? 400, capY = props.capY ?? 1330, capSize = Math.max(34, size * .3), flyAt = props.flyAt ?? .2;
  const wordG = st.root.append('g'), rect = wordG.append('rect').attr('fill', C.ink), tx = text(wordG, 0, 0, word, {...og, size: capSize, color: C.cream, anchor: 'middle'});
  // sub: gold italic wipe on a merlot box
  const sub = props.sub?.text ? props.sub : null; let subP = null;
  if (sub) { const ss = Math.min(Math.max(size * .8, 110), fit(plain(sub.text), W - 100, 1000, {font: F.italic})); subP = payoff(st, st.root, {variant: 'wipe', text: sub.text, x: X, y: Y + size * .52 + ss * .95, size: ss, at: sub.at ?? .6}); }
  // chips: wrapped rows, centred, popping one per word
  const cs = props.chipSize ?? 46, cpx = cs * .45, gap = 14, rowsC = [], chips = (props.chips ?? []).map(c => ({...c, w: measure(c.text, cs, og) + cpx * 2}));
  let cur = [], cw = 0; for (const c of chips) { if (cur.length && cw + c.w + gap > W) { rowsC.push(cur); cur = []; cw = 0; } cur.push(c); cw += c.w + gap; } if (cur.length) rowsC.push(cur);
  const cy0 = props.chipsY ?? 900, chipNodes = [];
  rowsC.forEach((row, r) => { const rw = row.reduce((s, c) => s + c.w + gap, -gap); let x = X - rw / 2; row.forEach(c => {
    const g = st.root.append('g').attr('opacity', 0), cy = cy0 + r * (cs * 1.9) + cs;
    g.append('rect').attr('x', x).attr('y', cy - cs * .8).attr('width', c.w).attr('height', cs * 1.6).attr('rx', 6).attr('fill', C.ink);
    text(g, x + c.w / 2, cy + cs * .33, c.text, {...og, size: cs, color: C.cream, anchor: 'middle'}); chipNodes.push({g, cx: x + c.w / 2, cy, at: c.at ?? 0}); x += c.w + gap; }); });
  const slam = props.slam?.text ? props.slam : null, ss = props.slamSize ?? 120;
  const slamP = slam ? payoff(st, st.root, {variant: 'slam', text: slam.text, x: X, y: Math.max(props.slamY ?? 1190, cy0 + Math.max(0, rowsC.length - 1) * cs * 1.9 + cs * 1.8 + 50 + ss * .95), size: Math.min(ss, fit(plain(slam.text) + '  ', W - 60, 1000, {font: F.italic})), at: slam.at ?? 2}) : null;
  const life = props.life ?? meta.duration;
  return {seek(t) {
    const out = span(t, life - FR(4), FR(4)), p = MAIN(span(t, flyAt, FR(6))), s = lerp(capSize, size, p), cx = lerp(540, X, p), cy = lerp(capY, Y, p);
    const w = measure(word, s, og), px = s * .2;
    rect.attr('x', cx - w / 2 - px).attr('y', cy - s * .52).attr('width', w + px * 2).attr('height', s * 1.04);
    tx.attr('x', cx).attr('y', cy + s * .3).style('font-size', `${s}px`);
    blurTo(wordG, Math.sin(p * Math.PI) * 8); wordG.attr('opacity', 1 - FALL(out)).attr('transform', `translate(0 ${(-FALL(out) * 60).toFixed(1)})`);
    subP?.seek(t, out); slamP?.seek(t, out);
    for (const c of chipNodes) { const q = span(t, c.at, FR(5)), a = clamp(q * 3), sc = lerp(.6, 1, POP(q)); c.g.attr('opacity', a * (1 - FALL(out))).attr('transform', `translate(${c.cx} ${c.cy}) scale(${sc.toFixed(3)}) translate(${-c.cx} ${-c.cy})`); }
  }};
}
