import {C, F, stage, unit, word, label, chip, span, glide, snap, up, fit, capH, fx} from '../../kit.js';

// A soft light-tinted wash over the frame, one giant ghosted word across the top and a profile card at the foot whose Follow button
// presses and turns to Following. Props: word, name, handle, tint (0..0.4).
export const meta = {duration: 3.8, live: true};
export const defaults = {word: 'REELS', name: 'Your name', handle: '@yourhandle', tint: .18};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W, H} = st;
  const wash = st.back.append('rect').attr('width', W).attr('height', H).attr('fill', C.mint);
  const w = up(p.word), size = fit(w, 960, 300), cap = capH(size);
  const big = word(st.root, w, W / 2, 250 + cap, size, {color: C.mint, ghost: .45, lift: st});
  const x = 70, y = 1170, cw = 860, ch = 150, u = unit(st, st.root, {x, y, w: cw, h: ch, r: 48, from: [0, 50]});
  u.g.append('circle').attr('cx', x + 80).attr('cy', y + ch / 2).attr('r', 42).attr('fill', C.accent);
  label(u.g, x + 80, y + ch / 2 + 14, up(p.name)[0], {size: 40, weight: 900, font: F.head, anchor: 'middle', track: 0, color: C.ink});
  label(u.g, x + 148, y + 70, p.name, {size: 36, weight: 800, font: F.head, track: 0});
  label(u.g, x + 148, y + 110, p.handle, {size: 24, weight: 600, track: .04, color: C.dim});
  const bw = 210, bx = x + cw - bw - 36, by = y + 40, btn = u.g.append('g');
  const bg = btn.append('rect').attr('x', bx).attr('y', by).attr('width', bw).attr('height', 70).attr('rx', 35).attr('fill', C.accent);
  const t1 = label(btn, bx + bw / 2, by + 45, 'FOLLOW', {size: 24, weight: 800, anchor: 'middle', track: .16, color: C.ink});
  const life = props.life ?? meta.duration, out = life - .6;
  return {seek(t) {
    const o = 1 - glide(span(t, out, .45)), tap = Math.sin(Math.PI * span(t, 1.9, .22)), done = t > 2.0;
    wash.attr('opacity', p.tint * glide(span(t, 0, .5)) * o);
    big.seek(t, {at: .2, step: .1, out, outStep: .05});
    u.set(span(t, .6, .8), span(t, out, .45));
    btn.attr('transform', `translate(${bx + bw / 2} ${by + 35}) scale(${(1 - .1 * tap).toFixed(3)}) translate(${-(bx + bw / 2)} ${-(by + 35)})`);
    bg.attr('fill', done ? C.white : C.accent).attr('fill-opacity', done ? .16 : 1);
    t1.text(done ? 'FOLLOWING' : 'FOLLOW').attr('fill', done ? C.white : C.ink);
  }};
}
