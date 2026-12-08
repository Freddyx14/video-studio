import {C, stage, typed, hash, span, leave} from '../../kit.js';
import {pop, wob, mono, grot, grotW, grotFit, box, blink, burst, tickPath, marker, strip} from './_np.js';

// One message, typed and sent from a phone: a black compose surface springs up, the words type into the field while
// little keys light under them, the red send button is thumbed and the message flies up as a red bubble.
// Props: label, done, text, typeAt, typeFor, sendAt, x, y (top), w, size, field, folio.
export const meta = {duration: 3.4, live: true};
export const defaults = {label: 'to the editor', done: 'sent', text: 'Turn this into a reel', typeAt: .3, typeFor: 1.0, sendAt: 1.6, x: 70, y: 1100, w: 875, size: 66, field: 'ink', folio: ''};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 70, y = props.y ?? 1100, w = props.w ?? 875, pd = 32, msg = strip(props.text);
  const light = ['stone', 'blush'].includes(props.field), bg = light ? C.stone : C.night, fg = light ? C.ink : C.paper, key = light ? C.card : C.night2;
  const size = grotFit(msg, w - pd * 2 - 190, props.size ?? 66, 800), ih = 132, h = 350, all = st.root.append('g'); box(st, all, x, y, w, h, {fill: bg, r: 48});
  const lb = mono(all, x + pd + 8, y + 58, '', {size: 28, weight: 700, color: light ? C.wine : C.blush});
  if (props.folio) mono(all, x + w - pd - 8, y + 58, props.folio, {size: 28, color: fg, anchor: 'end'});
  const iy = y + 82; box(st, all, x + pd, iy, w - pd * 2, ih, {r: ih / 2, shadow: false});
  const by = iy + ih / 2 + size * .35, tx = grot(all, x + pd + 38, by, '', {size}), caret = all.append('rect').attr('y', iy + 30).attr('width', 6).attr('height', ih - 60).attr('rx', 3).attr('fill', C.crimson);
  const keys = [], cols = 10, kw = (w - pd * 2 - (cols - 1) * 10) / cols;
  for (let r = 0; r < 2; r++) for (let c = 0; c < cols - r; c++) keys.push(all.append('rect').attr('x', x + pd + r * (kw + 10) / 2 + c * (kw + 10)).attr('y', iy + ih + 18 + r * 56).attr('width', kw).attr('height', 46).attr('rx', 10).attr('fill', key));
  const bx = x + w - pd - 66, bcy = iy + ih / 2, btn = all.append('g'); btn.append('circle').attr('cx', bx).attr('cy', bcy).attr('r', 52).attr('fill', C.crimson);
  const arr = btn.append('path').attr('d', `M${bx} ${bcy + 20}V${bcy - 20}M${bx - 17} ${bcy - 4}L${bx} ${bcy - 21}L${bx + 17} ${bcy - 4}`).attr('fill', 'none').attr('stroke', C.card).attr('stroke-width', 7).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  const tk = marker(btn, tickPath(bx, bcy, 40), {color: C.card, width: 8, smooth: false}), sp = burst(all, bx, bcy, {r: 62, len: 30});
  const bubW = grotW(msg, size) + 80, bubX = x + w - bubW, bubH = ih, bub = st.root.append('g');
  box(st, bub, bubX, y - bubH - 40, bubW, bubH, {fill: C.crimson, r: 52}); bub.append('path').attr('d', `M${bubX + bubW - 70} ${y - 46}q10 34 56 34q-22 -18 -14 -60z`).attr('fill', C.crimson); grot(bub, bubX + 40, y - 40 - bubH / 2 + size * .35, msg, {size, color: C.card});
  const life = props.life ?? meta.duration, ta = props.typeAt ?? .3, tf = props.typeFor ?? 1, sa = props.sendAt ?? ta + tf + .3;
  return {seek(t) {
    const o = leave(t, life, .28), sent = t >= sa + .08, s = typed(msg, span(t, ta, tf)), typing = t > ta && s.length < msg.length;
    pop(all, x + w / 2, y + h / 2, span(t, 0, .45), {out: o, from: .7, rot: 4, dy: 220, tilt: wob(t, 0, .3)});
    tx.text(sent ? '' : s); caret.attr('x', x + pd + 38 + (sent || !s ? 0 : grotW(s, size) + 8)).attr('opacity', typing || blink(t) === 1 ? 1 : 0);
    const hot = typing ? Math.floor(hash(s.length, 3) * keys.length) : -1; keys.forEach((k, i) => k.attr('fill', i === hot ? C.crimson : key));
    const press = Math.sin(Math.PI * span(t, sa - .1, .24)); pop(btn, bx, bcy, span(t, .2, .45), {from: .1, rot: -60, dy: 0, scale: 1 - press * .22});
    arr.attr('opacity', sent ? 0 : 1); tk.draw(span(t, sa + .15, .25)); sp.set(span(t, sa + .05, .4));
    lb.text(`// ${strip((sent ? props.done ?? 'sent' : props.label) ?? '').toLowerCase()}`);
    pop(bub, bubX + bubW - 40, y - 40, span(t, sa + .08, .5), {out: o, from: .6, rot: 6, dy: bubH + 80, tilt: -1.5 + wob(t, 2, .7), side: 1});
  }};
}
