import {C, F, stage, unit, label, mono, measure, up, span, snap, glide, hash, count} from '../../kit.js';

// A wall of the speaker's reel headlines piles up above and below the speaker's head, glass chips dropping in row by row; then the total pops in front
// as one big number card. Props: headlines (array of strings), value, label, seed.
export const meta = {duration: 4, live: true};
export const defaults = {headlines: ['ONE IDEA, ONE VIDEO', 'HOOK FIRST', 'CUT THE DEAD AIR', "SHOW, DON'T TELL", 'KEEP IT SHORT', 'ONE POINT PER BEAT', 'END WITH A NEXT STEP', 'MAKE IT READABLE', 'SMALL STEPS', 'POST AND LEARN'], value: '100K', label: 'TOTAL VIEWS', seed: 3};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), {W} = st, p = {...defaults, ...props}, H = p.headlines, size = 24, o = {font: F.sans, weight: 700, track: .04}, ch = 62, gap = 12, maxW = 960;
  const chips = []; let k = 0;
  const rows = [[262, -1], [262 + ch + gap, -1], [262 + (ch + gap) * 2, -1], [1440 - ch * 3 - gap * 2, 1], [1440 - ch * 2 - gap, 1], [1440 - ch, 1]];
  rows.forEach(([ry, dir], r) => {
    const items = []; let tot = -gap;
    while (true) { const s = up(H[k++ % H.length]), w = measure(s, size, o) + 56; if (tot + gap + w > maxW && items.length >= 2) break; items.push({s, w}); tot += gap + w; if (items.length > 5) break; }
    let x = (W - tot) / 2 + (r % 3 - 1) * 14;
    items.forEach((it, i) => {
      const u = unit(st, st.root, {x, y: ry, w: it.w, h: ch, r: ch / 2, from: [0, dir * -46], shadow: false});
      label(u.g, x + it.w / 2, ry + ch / 2 + size * .36, it.s, {size, anchor: 'middle', weight: 700, track: .04, color: C.white});
      chips.push({u, at: .1 + (dir < 0 ? r : r - 3) * .14 + hash(i + r * 7, p.seed) * .22});
      x += it.w + gap;
    });
  });
  const cw = 600, chh = 170, cx = (W - cw) / 2, cy = 1048, cu = unit(st, st.root, {x: cx, y: cy, w: cw, h: chh, r: 52, from: [0, 36]});
  const num = label(cu.g, W / 2, cy + 104, '0', {size: 100, anchor: 'middle', weight: 900, font: F.head, track: -.01, color: C.white, glow: true});
  num.style('font-variant-numeric', 'tabular-nums');
  label(cu.g, W / 2, cy + 146, up(p.label), {size: 22, anchor: 'middle', track: .34, color: C.accent});
  const life = p.life ?? meta.duration, out = Math.max(2.6, life - .55);
  return {seek(t) {
    chips.forEach((c, i) => c.u.set(span(t, c.at, .6), span(t, out + (i % 5) * .03, .4)));
    cu.set(span(t, 1.5, .7), span(t, out, .4));
    num.text(count(p.value, snap(span(t, 1.6, 1.2))));
  }};
}
