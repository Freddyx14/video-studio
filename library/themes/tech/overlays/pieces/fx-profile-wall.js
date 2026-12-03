import {C, F, stage, unit, photo, label, mono, chip, fx, up, span, snap, glide, spring, hash, count, sampleShots} from '../../kit.js';

// A profile grid fills the wall above and below the speaker's head: rounded glass tiles with a play glyph and a view count spring in one by one
// while a counter card ticks up between the two rows. Props: value, label, views (array of tile view counts), images (optional urls), seed.
export const meta = {duration: 4, live: true};
export const defaults = {value: '100,000', label: 'FOLLOWERS', views: ['10K', '20K', '30K', '40K', '50K', '60K', '70K', '80K'], images: [], seed: 4};

export async function mount(el, props = defaults) {
  await sampleShots();      // the stills its pictures fall back to
  const st = stage(el, {mode: 'overlay'}), {W} = st, p = {...defaults, ...props}, s = 210, gap = 16, x0 = (W - (4 * s + 3 * gap)) / 2;
  const tiles = [];
  for (let k = 0; k < 8; k++) {
    const col = k % 4, top = k < 4, x = x0 + col * (s + gap), y = top ? 262 : 1230;
    const u = unit(st, st.root, {x, y, w: s, h: s, r: 30, from: [0, top ? -50 : 50], shadow: false});
    photo(st, u.g, {x, y, w: s, h: s, r: 30, image: p.images?.[k] ?? null, wash: .3, sample: k + p.seed});
    u.g.append('path').attr('d', 'M-14 -18 L20 0 L-14 18 Z').attr('transform', `translate(${x + s / 2} ${y + s / 2 - 12})`).attr('fill', C.white).attr('fill-opacity', .85).attr('stroke', C.white).attr('stroke-width', 8).attr('stroke-linejoin', 'round').attr('stroke-opacity', .85);
    u.g.append('rect').attr('x', x + s / 2 - 52).attr('y', y + s - 60).attr('width', 104).attr('height', 38).attr('rx', 19).attr('fill', C.ink).attr('fill-opacity', .72);
    mono(u.g, x + s / 2, y + s - 33, String(p.views[k % p.views.length]), {size: 26, anchor: 'middle', color: C.white});
    tiles.push({u, at: .15 + hash(k, p.seed) * .7});
  }
  const cw = 560, ch = 150, cx = (W - cw) / 2, cy = 1066, cu = unit(st, st.root, {x: cx, y: cy, w: cw, h: ch, r: 44, from: [0, 30]});
  const num = label(cu.g, W / 2, cy + 82, '0', {size: 76, anchor: 'middle', weight: 900, font: F.head, track: -.01, color: C.white, glow: true});
  num.style('font-variant-numeric', 'tabular-nums');
  label(cu.g, W / 2, cy + 126, up(p.label), {size: 20, anchor: 'middle', track: .34, color: C.accent});
  const life = p.life ?? meta.duration, out = Math.max(2.2, life - .55);
  return {seek(t) {
    tiles.forEach((k, i) => k.u.set(span(t, k.at, .6), span(t, out + i * .03, .4)));
    cu.set(span(t, 1.1, .7), span(t, out, .4));
    num.text(count(p.value, snap(span(t, 1.2, 1.4))));
  }};
}
