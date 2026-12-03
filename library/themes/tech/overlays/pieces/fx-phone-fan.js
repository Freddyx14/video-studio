import {C, stage, glass, word, mono, fit, capH, up, span, snap, glide, spring, photo, sampleShots} from '../../kit.js';

// Phones fanned like a hand of cards below the speaker's chin, each a rounded glass handset that rises and swings out with a spring, under a
// two-line headline. Props: line1, line2, count (3-7), images (optional urls), views.
export const meta = {duration: 4, live: true};
export const defaults = {line1: 'One idea.', line2: 'Many short videos.', count: 5, images: [], views: ['10K', '20K', '30K', '40K', '50K', '60K', '70K']};

export async function mount(el, props = defaults) {
  await sampleShots();      // the stills its pictures fall back to
  const st = stage(el, {mode: 'overlay'}), {W} = st, p = {...defaults, ...props}, n = Math.max(3, Math.min(7, p.count)), pw = 190, ph = 290, R = 430, px = W / 2, py = 1730;
  const l1 = up(p.line1), l2 = up(p.line2), size = fit([l1, l2], 880, 66, {track: .02}), cap = capH(size);
  const a = word(st.root, l1, W / 2, 262 + cap, size, {track: .02, lift: st, glow: false, seed: 2});
  const b = word(st.root, l2, W / 2, 262 + cap * 2.5, size, {track: .02, lift: st, glow: false, seed: 6, color: C.accent});
  const phones = [...Array(n).keys()].map(i => {
    const ang = (i / (n - 1) - .5) * 78, g = st.root.append('g'), x = -pw / 2, y = -R - ph;
    glass(st, g, {x, y, w: pw, h: ph, r: 34});
    photo(st, g, {x: x + 10, y: y + 10, w: pw - 20, h: ph - 20, r: 26, image: p.images?.[i] ?? null, wash: .12, sample: i});
    g.append('rect').attr('x', -34).attr('y', y + 18).attr('width', 68).attr('height', 12).attr('rx', 6).attr('fill', C.ink).attr('fill-opacity', .9);
    g.append('path').attr('d', 'M-12 -16 L18 0 L-12 16 Z').attr('transform', `translate(0 ${y + ph * .72})`).attr('fill', C.white).attr('fill-opacity', .85).attr('stroke', C.white).attr('stroke-width', 7).attr('stroke-linejoin', 'round').attr('stroke-opacity', .85);
    g.append('rect').attr('x', -48).attr('y', y + ph - 54).attr('width', 96).attr('height', 34).attr('rx', 17).attr('fill', C.ink).attr('fill-opacity', .72);
    mono(g, 0, y + ph - 30, String(p.views[i % p.views.length]), {size: 22, anchor: 'middle', color: C.white});
    return {g, ang, i};
  });
  const life = p.life ?? meta.duration, out = Math.max(2.4, life - .55);
  return {seek(t) {
    a.seek(t, {at: .1, step: .04, hold: .08, out, outStep: .02}); b.seek(t, {at: .5, step: .04, hold: .08, out, outStep: .02});
    phones.forEach(({g, ang, i}) => {
      const e = spring(span(t, .3 + i * .1, .8)), o = snap(span(t, out + i * .04, .4)), rise = (1 - Math.min(1, e)) * 260 + o * 320;
      g.attr('opacity', glide(span(t, .3 + i * .1, .25)) * (1 - o)).attr('transform', `translate(${px} ${py + rise}) rotate(${(ang * e).toFixed(2)})`);
    });
  }};
}
