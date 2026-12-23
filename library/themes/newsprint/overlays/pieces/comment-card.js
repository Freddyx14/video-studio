import {C, stage, card, picture, typed, rubber, span, leave, clamp} from '../../kit.js';
import {pop, wob, mono, monoW, grot, grotW, grotFit, box, heart, burst, blink, strip} from './_np.js';

// A comment being left under a post: a halftone avatar and a speech bubble spring in, the keyword types in giant heavy
// capitals with a caret, a POSTED stamp slams on, hearts jump out and optionally a reply bubble pops underneath.
// Props: label, text, name, typeAt, typeFor, postAt, reply {name, text, at}, x, y (top), w, size, field.
export const meta = {duration: 3.2, live: true};
export const defaults = {label: 'comments', text: 'EDIT', name: 'you', typeAt: .25, typeFor: .45, postAt: .95, reply: null, x: 80, y: 1120, w: 865, size: 140, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 80, y = props.y ?? 1120, w = props.w ?? 865, rep = props.reply, bx = x + 128, bw = w - 128, word = strip(props.text);
  const size = grotFit(word, bw - 90, props.size ?? 140, 900), h = 104 + size * .96;
  const top = rep ? Math.min(y, 1460 - h - 130) : y, all = st.root.append('g');
  const av = all.append('g'), ax = x + 54, ay = top + 60; av.append('circle').attr('cx', ax).attr('cy', ay).attr('r', 58).attr('fill', C.crimson); const cid = st.uid('av'); st.defs.append('clipPath').attr('id', cid).append('circle').attr('cx', ax).attr('cy', ay).attr('r', 50);
  picture(st, av.append('g').attr('clip-path', `url(#${cid})`), {x: ax - 50, y: ay - 50, w: 100, h: 100, tint: 'skin', border: false, taped: false});
  const cd = card(st, all, {x: bx, y: top, w: bw, h, field: props.field, radius: 48}), f = cd.f;
  cd.body.append('path').attr('d', `M${bx + 8} ${top + 36}q-18 18 -38 20q24 20 46 18z`).attr('fill', f.bg);
  mono(cd.body, bx + 40, top + 58, `@${strip(props.name ?? '').toLowerCase()}`, {size: 28, weight: 700, color: f.fg}); mono(cd.body, bx + bw - 36, top + 58, `// ${strip(props.label ?? '').toLowerCase()}`, {size: 26, color: f.sub, anchor: 'end'});
  const by = top + 74 + size * .82, tx = grot(cd.body, bx + 38, by, '', {size, weight: 900, color: f.fg}), caret = cd.body.append('rect').attr('y', by - size * .76).attr('width', 8).attr('height', size * .84).attr('rx', 4).attr('fill', C.crimson);
  const stamp = rubber(all, bx + bw - 170, top + h - 40, 'publicado', {size: 46});
  const hearts = [0, 1, 2].map(i => ({g: all.append('g'), i})); hearts.forEach(k => heart(k.g, 0, 0, 56 - k.i * 10)); const sp = burst(all, bx + bw - 60, top, {r: 20, len: 30});
  let rg = null, rcx = 0, rcy = 0; if (rep) { rg = all.append('g'); const ry = top + h + 22, nm = `@${strip(rep.name ?? '').toLowerCase()}`, msg = strip(rep.text ?? ''), nw = monoW(nm, 28, 700) + 18, ms = grotFit(msg, w - 190 - nw - 84, 46), rw = nw + grotW(msg, ms) + 84, rx = x + 190;
    box(st, rg, rx, ry, rw, 104, {fill: C.night, r: 52}); mono(rg, rx + 34, ry + 63, nm, {size: 28, weight: 700, color: C.blush}); grot(rg, rx + 40 + nw, ry + 68, msg, {size: ms, color: C.paper}); rcx = rx + rw / 2; rcy = ry + 52; }
  const life = props.life ?? meta.duration, ta = props.typeAt ?? .25, tf = props.typeFor ?? .45, pa = props.postAt ?? ta + tf + .25;
  return {seek(t) {
    const o = leave(t, life, .28), s = typed(word, span(t, ta, tf)), posted = t >= pa;
    pop(all, x + w / 2, top + h / 2, 1, {out: o, tilt: wob(t, 0, .45)});
    pop(av, ax, ay, span(t, .05, .45), {from: .1, rot: -45, dy: 0, tilt: wob(t, 1, 3)}); cd.set({a: span(t, 0, .45)});
    tx.text(s).attr('fill', posted ? C.crimson : f.fg);
    caret.attr('x', bx + 38 + grotW(s, size, 900) + 10).attr('opacity', !posted && (blink(t) === 1 || (t > ta && t < ta + tf)) ? 1 : 0);
    stamp.set(span(t, pa, .22)); sp.set(span(t, pa + .1, .45));
    hearts.forEach(k => { const a = span(t, pa + .12 + k.i * .16, .9); k.g.attr('transform', `translate(${bx + bw - 90 - k.i * 70 + Math.sin(a * 7 + k.i) * 18} ${top - a * 120 - 6}) scale(${Math.min(1, a * 4).toFixed(3)}) rotate(${(k.i - 1) * 14})`).attr('opacity', a <= 0 ? 0 : 1 - clamp((a - .7) / .3)); });
    if (rg) pop(rg, rcx, rcy, span(t, rep.at ?? pa + .5, .45), {dx: 120, rot: 8, tilt: 1});
  }};
}
