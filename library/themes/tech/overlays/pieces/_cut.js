import {C, F, stage, word, label, corners, fit, capH, up, span, glide, fx} from '../../kit.js';

// Shared frame for the full-frame concept cutaways: the huge title builds top-left over a small kicker, corner labels, and the
// `out` time at which everything leaves. Returns {st, W, H, S, m, p, out, life, head(t)}.
export function cutaway(el, props, defaults, meta) {
  const st = stage(el, {mode: 'overlay'}), {W, H} = st, p = {...defaults, ...props}, S = W / 1080, m = 80 * S;
  // Always the full 1080x1920 frame (an 'overlay' stage), with the theme ground drawn here so the piece covers the clip as a cutaway.
  st.back.append('rect').attr('width', W).attr('height', H).attr('fill', C.bg);
  st.back.append('ellipse').attr('cx', W * 1.05).attr('cy', H * 1.04).attr('rx', W * .85).attr('ry', H * .26).attr('fill', C.accent).attr('opacity', .2).attr('filter', fx('blurBig'));
  // Ambient life behind everything (one brand colour): a slowly drifting plus-grid, two wandering feathered lights, a turning dashed ring
  // and sparks rising on loops. It runs from t, so a still frame always looks alive.
  const amb = st.back.append('g'), plus = [], sparks = [];
  for (let r = 0; r < 14; r++) for (let c = 0; c < 8; c++) plus.push(amb.append('path').attr('d', 'M-9 0 H9 M0 -9 V9').attr('stroke', C.white).attr('stroke-width', 2.5 * S).attr('stroke-linecap', 'round').attr('opacity', .09).datum({x: c * 150 * S + 40 * S, y: r * 150 * S}));
  const b1 = amb.append('ellipse').attr('rx', 420 * S).attr('ry', 300 * S).attr('fill', C.accent).attr('opacity', .1).attr('filter', fx('blurBig'));
  const b2 = amb.append('ellipse').attr('rx', 360 * S).attr('ry', 260 * S).attr('fill', C.accent).attr('opacity', .08).attr('filter', fx('blurBig'));
  const ring = amb.append('circle').attr('r', 470 * S).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 3 * S).attr('stroke-dasharray', `${26 * S} ${34 * S}`).attr('opacity', .16);
  const ring2 = amb.append('circle').attr('r', 330 * S).attr('fill', 'none').attr('stroke', C.white).attr('stroke-width', 2 * S).attr('stroke-dasharray', `${6 * S} ${22 * S}`).attr('opacity', .12);
  for (let n = 0; n < 22; n++) sparks.push(amb.append('circle').attr('r', (3 + (n * 7) % 4) * S).attr('fill', C.accent).datum({x: ((n * 389) % 1000 + 40) * S, ph: (n * 0.137) % 1, sp: .05 + (n % 5) * .018}));
  const ambient = t => {
    plus.forEach(q => { const d = q.datum(); q.attr('transform', `translate(${d.x} ${((d.y + t * 22 * S) % (14 * 150 * S)) - 60 * S})`); });
    b1.attr('cx', W * (.25 + .15 * Math.sin(t * .5))).attr('cy', H * (.3 + .1 * Math.cos(t * .4)));
    b2.attr('cx', W * (.8 + .1 * Math.cos(t * .45))).attr('cy', H * (.7 + .12 * Math.sin(t * .6)));
    ring.attr('cx', W * .9).attr('cy', H * .26).attr('transform', `rotate(${(t * 12) % 360} ${W * .9} ${H * .26})`);
    ring2.attr('cx', W * .08).attr('cy', H * .72).attr('transform', `rotate(${(-t * 18) % 360} ${W * .08} ${H * .72})`);
    sparks.forEach(q => { const d = q.datum(), u = (d.ph + t * d.sp) % 1; q.attr('cx', d.x + Math.sin(u * 9 + d.x) * 18 * S).attr('cy', H * (1 - u)).attr('opacity', Math.sin(u * Math.PI) * .55); });
  };
  const size = fit(up(p.word), W - m * 2, 170 * S), cap = capH(size), ty = H * .15 + cap;
  const title = word(st.root, up(p.word), m, ty, size, {anchor: 'start', seed: 3, color: st.fg});
  const kick = label(st.root, m, ty - cap - 30 * S, up(p.kicker), {size: 30 * S, track: .3, color: st.fg});
  const life = props.life ?? meta.duration, out = Math.max(2.2, life - .55);
  const cl = corners(st, st.root, [null, null, p.labels?.[0], p.labels?.[1]]);
  return {st, W, H, S, m, p, out, life, titleBottom: ty + 20 * S,
    head(t) { st.tick(t); ambient(t); title.seek(t, {at: .1, out}); kick.attr('opacity', glide(span(t, .3, .4)) * (t < out ? 1 : 0)); cl(t, .4, out); }};
}
