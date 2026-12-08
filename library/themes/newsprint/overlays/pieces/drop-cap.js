import {C, stage, line, wrap, fieldOf, span, leave, clamp, POP} from '../../kit.js';
import {pop, wob, mono, grot, box, barcode, blink} from './_np.js';

// A story printed as a receipt: a black printer slot, the slip feeds out of it in jerks, its first letter stamps down
// in a red block and the sentence prints line by line (*marked* words in red italic serif), barcode and torn edge below.
// Props: kicker, text, x, y (top), w, size, field.
export const meta = {duration: 4.5, live: true};
export const defaults = {kicker: 'what happened', text: 'One recording went in. A *finished* reel came out, and nobody opened an editor.', x: 110, y: 260, w: 860, size: 58, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 110, y = props.y ?? 260, w = props.w ?? 860, pd = 48, size = props.size ?? 58, str = String(props.text ?? ''), lead = str.startsWith('*') ? str.slice(1) : str;
  const cap = lead[0] ?? 'A', rest = lead.slice(1), pitch = size * 1.24, tile = pitch * 2 - 16, indent = tile + 26;
  const narrow = wrap(rest, size, w - pd * 2 - indent), first = narrow.slice(0, 2), tail = wrap(narrow.slice(2).join(' '), size, w - pd * 2), top = y + 128;
  const rows = [...first.map((s, i) => ({s, x: x + pd + indent, i})), ...tail.map((s, i) => ({s, x: x + pd, i: i + 2}))];
  const n = Math.max(2, rows.length), h = 128 + n * pitch + 134, f = fieldOf(props.field), paper = f.name === 'paper' ? C.card : f.bg;
  const cid = st.uid('feed'), cr = st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', 0).attr('y', y + 14).attr('width', 1080);
  const all = st.root.append('g'), slip = all.append('g').attr('clip-path', `url(#${cid})`).append('g');
  let d = `M${x} ${y}H${x + w}V${y + h}`; const teeth = 24; for (let i = teeth; i >= 0; i--) d += `L${(x + w * i / teeth).toFixed(1)} ${y + h + (i % 2 ? 22 : 0)}`; d += 'Z';
  slip.append('path').attr('d', d).attr('fill', paper).attr('filter', st.url('lift'));
  mono(slip, x + pd, y + 76, `// ${String(props.kicker ?? '').toLowerCase()}`, {size: 28, weight: 700, color: f.sub});
  const live = slip.append('circle').attr('cx', x + w - pd - 10).attr('cy', y + 66).attr('r', 11).attr('fill', C.crimson);
  slip.append('line').attr('x1', x + pd).attr('x2', x + w - pd).attr('y1', y + 104).attr('y2', y + 104).attr('stroke', f.fg).attr('stroke-width', 3).attr('stroke-dasharray', '10 10');
  const tg = slip.append('g'); box(st, tg, x + pd, top + 8, tile, tile, {fill: C.crimson, r: 18}); grot(tg, x + pd + tile / 2, top + 8 + tile * .76, cap.toUpperCase(), {size: tile * .8, weight: 900, color: C.card, anchor: 'middle'});
  const ls = rows.map(r => line(st, slip, r.s, r.x, top + r.i * pitch + size * .94, size, {color: f.fg, accent: f.accent}));
  barcode(slip, x + pd, top + n * pitch + 34, w - pd * 2, 64, {color: f.fg});
  const slot = all.append('g'); box(st, slot, x - 24, y - 14, w + 48, 38, {fill: C.night, r: 19}); const led = slot.append('circle').attr('cx', x + w - 4).attr('cy', y + 5).attr('r', 7).attr('fill', C.crimson);
  const life = props.life ?? meta.duration;
  return {seek(t) {
    const feed = clamp(span(t, .08, .8)), step = feed >= 1 ? 1 : Math.min(1, (Math.floor(feed * 7) + POP(clamp((feed * 7 % 1) * 1.6))) / 7), vis = (h + 60) * step;
    pop(all, x + w / 2, y + h / 2, span(t, 0, .35), {out: leave(t, life, .28), from: .7, rot: -3, dy: -40, tilt: wob(t, 0, .35)});
    cr.attr('height', Math.max(0, vis));
    pop(tg, x + pd + tile / 2, top + tile / 2, span(t, .5, .4), {from: 1.9, rot: -22, dy: 0, tilt: -4});
    ls.forEach((l, i) => l.set(span(t, .42 + i * .18, .45)));
    live.attr('opacity', blink(t)); led.attr('opacity', feed < 1 ? blink(t, 6) : 1);
  }};
}
