import {C, stage, word, capH, fit, up, span, snap, settle, mixHex, fx} from '../../kit.js';

// A cobalt wall that rises behind the speaker (use it with "behind": "person") and fills with huge condensed
// words, one slammed down on each spoken word (`words: [{text, at}]`, `at` in seconds from the start of the
// overlay). Every slam kicks the wall; the earlier rows dim so the newest word is always the loudest. The wall
// wipes up from the bottom edge with a bright seam. One brand colour: cobalt wall, white and ice-blue type.
export const meta = {duration: 2.4, live: true};
export const defaults = {
  words: [{text: '5 WAYS', at: .1}, {text: 'MONEY', at: 1.0}],
  top: 262, gap: 40, size: 360, font: 'Anton', weight: 400, width: .92, hue: 'cobalt',
};

const WALLS = {cobalt: '#1b3fd1', ink: '#10121c'};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W, H} = st;
  const wall = mixHex(C.accent, WALLS[p.hue] ?? WALLS.cobalt, .78), seam = '#ffffff';
  const o = {font: p.font, weight: p.weight, track: .02};
  const back = st.root.append('g');
  back.append('rect').attr('width', W).attr('height', H).attr('fill', wall).attr('opacity', 0).attr('class', 'ww-fill');
  const card = back.append('rect').attr('x', -40).attr('width', W + 80).attr('fill', wall);
  // one very soft light from the upper middle, so the wall is not a flat sheet (feathered, no gradient fill)
  const glow = back.append('ellipse').attr('cx', W * .5).attr('cy', 420).attr('rx', W * .62).attr('ry', 520)
    .attr('fill', mixHex(C.accent2 ?? C.accent, '#ffffff', .15)).attr('opacity', .34).attr('filter', fx('blurBig'));
  const edge = back.append('rect').attr('x', -40).attr('width', W + 80).attr('height', 7).attr('fill', seam).attr('filter', fx('glow'));
  const type = st.root.append('g');

  let cursor = p.top;
  const rows = p.words.map((w, i) => {
    const str = up(w.text), size = fit(str, W * p.width, p.size, o), cap = capH(size, o), base = cursor + cap, cy = base - cap / 2;
    cursor = base + p.gap;
    const col = w.color ?? (i % 2 === 1 ? '#bcd3ff' : C.white);
    const row = word(type, str, W / 2, base, size, {...o, color: col, order: 'scatter', seed: 3 + i * 7, glow: false, lift: st});
    return {row, at: w.at, cy};
  });

  return {seek(t) {
    const q = snap(span(t, 0, .34));
    card.attr('y', H * (1 - q)).attr('height', H * q + 2);
    glow.attr('opacity', .34 * q);
    edge.attr('y', H * (1 - q) - 3).attr('opacity', q > 0 && q < 1 ? 1 : 0);
    let kx = 0, ky = 0;
    for (const r of rows) {
      const dt = t - r.at;
      if (dt > 0) { const a = Math.exp(-dt * 13) * 11; kx += Math.sin(dt * 95) * a; ky += Math.cos(dt * 80) * a * .7; }
    }
    type.attr('transform', `translate(${kx.toFixed(2)} ${ky.toFixed(2)})`);
    back.attr('transform', `translate(${(kx * .5).toFixed(2)} ${(ky * .5).toFixed(2)})`);
    rows.forEach((r, i) => {
      r.row.seek(t, {at: r.at, step: .016, hold: .06});
      const s = 1 + .26 * (1 - settle(span(t, r.at, .3)));
      r.row.root.attr('transform', `translate(${W / 2} ${r.cy}) scale(${s.toFixed(4)}) translate(${-W / 2} ${-r.cy})`);
      const next = rows[i + 1], dim = next ? span(t, next.at, .25) : 0;
      r.row.root.attr('opacity', (1 - .4 * dim).toFixed(3));
    });
  }};
}
