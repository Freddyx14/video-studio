import {C, stage, word, capH, fit, up, span, snap, settle, glide, mixHex, fx} from '../../kit.js';

// Hook frames that sit behind the speaker ("behind": "person"). Three designs, one idea: ONE SLASH, ANY EFFECT.
//   slash  - a clay wall with an enormous slash glyph that cuts across it, the person standing in front of the cut
//   term   - a near-black terminal wall: outlined glowing command text, a cursor, a faint grid
//   burst  - a cobalt wall with rays fanning out from the head, big white words above
// `lines` are the two title rows; `cmd` the small command chip.
export const meta = {duration: 2.2, live: true};
export const defaults = {variant: 'slash', lines: ['ONE SLASH', 'ANY EFFECT'], cmd: '/effects', top: 236, font: 'Anton', weight: 400, size: 300, gap: 18};

const CLAY = '#d97757', CREAM = '#f4ece1', INK = '#14110f';

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W, H} = st, o = {font: p.font, weight: p.weight, track: .02};
  const wallCol = p.variant === 'slash' ? CLAY : p.variant === 'term' ? '#0c0e13' : mixHex(C.accent, '#1b3fd1', .78);
  const back = st.root.append('g'), deco = st.root.append('g'), type = st.root.append('g');
  const wall = back.append('rect').attr('x', -40).attr('width', W + 80).attr('fill', wallCol);
  const bloom = back.append('ellipse').attr('cx', W / 2).attr('cy', 760).attr('rx', 620).attr('ry', 700).attr('filter', fx('blurBig'))
    .attr('fill', p.variant === 'slash' ? '#ffb48f' : p.variant === 'term' ? C.accent : '#cfe0ff').attr('opacity', p.variant === 'term' ? .22 : .3);
  const seam = back.append('rect').attr('x', -40).attr('width', W + 80).attr('height', 7).attr('fill', '#fff').attr('filter', fx('glow'));

  let anim = () => {};
  if (p.variant === 'slash') {
    // the slash: a tall parallelogram, cream, with a dark shadow copy offset behind it
    const sl = (dx, dy, fill, op) => deco.append('polygon').attr('fill', fill).attr('opacity', op)
      .attr('points', `${690 + dx},${150 + dy} ${900 + dx},${150 + dy} ${470 + dx},${1650 + dy} ${260 + dx},${1650 + dy}`);
    const shadow = sl(34, 30, INK, .28), glyph = sl(0, 0, CREAM, 1);
    anim = t => { const a = snap(span(t, .12, .5)); const x = (1 - a) * 320; [shadow, glyph].forEach(n => n.attr('transform', `translate(${x} ${-x * 1.2})`)); [shadow, glyph].forEach(n => n.attr('opacity', a > 0 ? (n === shadow ? .28 : 1) : 0)); };
  } else if (p.variant === 'term') {
    for (let x = 0; x <= W; x += 90) deco.append('rect').attr('x', x).attr('y', 0).attr('width', 2).attr('height', H).attr('fill', '#fff').attr('opacity', .05);
    for (let y = 0; y <= H; y += 90) deco.append('rect').attr('x', 0).attr('y', y).attr('width', W).attr('height', 2).attr('fill', '#fff').attr('opacity', .05);
    const ring = deco.append('ellipse').attr('cx', W / 2).attr('cy', 820).attr('rx', 400).attr('ry', 470).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 3).attr('filter', fx('glow'));
    anim = t => ring.attr('opacity', .85 * glide(span(t, .2, .5)));
  } else {
    const rays = [], N = 28, cx = W / 2, cy = 820, R = 2400;
    for (let i = 0; i < N; i += 2) {
      const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2;
      rays.push(deco.append('polygon').attr('fill', '#cfe0ff').attr('opacity', 0)
        .attr('points', `${cx},${cy} ${cx + R * Math.cos(a0)},${cy + R * Math.sin(a0)} ${cx + R * Math.cos(a1)},${cy + R * Math.sin(a1)}`));
    }
    anim = t => { const a = snap(span(t, .1, .6)); rays.forEach((r, i) => r.attr('opacity', .2 * a)); deco.attr('transform', `rotate(${(t * 3.2).toFixed(2)} ${cx} ${cy})`); };
  }

  // title rows
  const col = p.variant === 'slash' ? INK : C.white, col2 = p.variant === 'slash' ? '#fff' : p.variant === 'term' ? C.accent2 ?? C.accent : '#bcd3ff';
  let cur = p.top;
  const rows = p.lines.map((l, i) => {
    const s = up(l), size = fit(s, W * .92, p.size, o), cap = capH(size, o), base = cur + cap; cur = base + p.gap;
    const isTerm = p.variant === 'term';
    const w = word(type, s, W / 2, base, size, {...o, color: i ? col2 : col, order: 'scatter', seed: 5 + i * 9, glow: isTerm, lift: isTerm ? false : st});
    if (isTerm && i === 0) w.nodes.forEach(n => n.attr('stroke', C.white).attr('stroke-width', 2));
    return {w, at: .3 + i * .22, cy: base - cap / 2};
  });
  // command chip under the title
  const chipY = cur + 40, chip = type.append('g');
  chip.append('rect').attr('x', W / 2 - 190).attr('y', chipY).attr('width', 380).attr('height', 84).attr('rx', 42)
    .attr('fill', p.variant === 'slash' ? INK : '#ffffff').attr('opacity', p.variant === 'term' ? .1 : 1);
  chip.append('text').attr('x', W / 2).attr('y', chipY + 57).attr('text-anchor', 'middle').attr('font-family', 'Space Mono').attr('font-weight', 700).attr('font-size', 44)
    .attr('fill', p.variant === 'slash' ? CREAM : p.variant === 'term' ? C.white : '#1b3fd1').text(p.cmd + (p.variant === 'term' ? ' ▌' : ''));
  if (p.variant === 'term') chip.append('rect').attr('x', W / 2 - 190).attr('y', chipY).attr('width', 380).attr('height', 84).attr('rx', 42).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 3);

  return {seek(t) {
    const q = snap(span(t, 0, .3));
    wall.attr('y', H * (1 - q)).attr('height', H * q + 2);
    bloom.attr('opacity', (p.variant === 'term' ? .22 : .3) * q);
    seam.attr('y', H * (1 - q) - 3).attr('opacity', q > 0 && q < 1 ? 1 : 0);
    anim(t);
    rows.forEach(r => {
      r.w.seek(t, {at: r.at, step: .016, hold: .06});
      const s = 1 + .22 * (1 - settle(span(t, r.at, .3)));
      r.w.root.attr('transform', `translate(${W / 2} ${r.cy}) scale(${s.toFixed(4)}) translate(${-W / 2} ${-r.cy})`);
    });
    chip.attr('opacity', glide(span(t, .7, .25)));
  }};
}
