import {C, stage, g, lines, rule, tape, measure, capH, span, ease, leave} from '../../kit.js';
import {sc, fitWrap, slab, box, spring} from './_local.js';

// A taped note with a red marker: a card springs in taped to the footage, the sentence lands word by word, then a
// highlighter block and a thick red stroke run under the words of `mark` (also across a line break) with the marker's
// tip leading. Props: text, mark, x (centre), y (top), width, maxSize, align (center|left), ground (paper|ink|none), color.
export const meta = {duration: 4, live: true};
export const defaults = {text: 'This is the part that matters', mark: 'the part', x: 540, y: 290, width: 880, maxSize: 100, align: 'center', ground: 'paper', color: 'ink'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 540, y = props.y ?? 290, w = Math.min(props.width ?? 880, 2 * Math.min(x - 70, 1010 - x)), left = props.align === 'left', inner = w - 96;
  const clean = s => String(s).toLowerCase().replace(/[^a-z0-9']/g, ''), raw = sc(props.text).replace(/\*/g, ''), words = raw.split(/\s+/).filter(Boolean), mk = String(props.mark ?? '').split(/\s+/).map(clean).filter(Boolean);
  let ms = -1; for (let i = 0; mk.length && i + mk.length <= words.length && ms < 0; i++) if (mk.every((m, j) => clean(words[i + j]) === m)) ms = i;
  const {size, lines: ls} = fitWrap(raw, inner, props.maxSize ?? 100, 3), cap = capH(size), ch = 44 + cap + (ls.length - 1) * size * 1.12 + size * .26 + 54;
  const s = slab(props.ground ?? 'paper', props.color), note = g(st), top = y + 22;
  if (s.fill) { box(note, x - w / 2, top, w, ch, {fill: s.fill, r: 30, shadow: st.url('lift')}); tape(note, x - w / 2 + 96, top + 4, {rot: -9, color: C.blush, opacity: .92}); tape(note, x + w / 2 - 96, top + 4, {rot: 7, color: C.blush, opacity: .92}); }
  const marks = g(st); note.append(() => marks.node()); const ax = left ? x - w / 2 + 48 : x;
  const hd = lines(st, note, ls, ax, top + 44, size, {anchor: left ? 'start' : 'middle', color: s.fg, accent: s.acc, shadow: s.glow}), swipes = []; let n = 0;
  ls.forEach((ln, li) => { const ws = ln.split(' '), a = n, b = n + ws.length, from = Math.max(a, ms), to = Math.min(b, ms + mk.length); n = b; if (ms < 0 || from >= to) return;
    const row = hd.rows[li], x0 = row.x0 + measure(ws.slice(0, from - a).join(' ') + (from > a ? ' ' : ''), size) - size * .1, x1 = row.x0 + measure(ws.slice(0, to - a).join(' '), size) + size * .1, by = top + 44 + hd.cap + li * hd.pitch;
    swipes.push({x0, x1, by, w: x1 - x0, block: marks.append('rect').attr('x', x0).attr('y', by - cap - size * .12).attr('height', cap + size * .32).attr('rx', 10).attr('fill', s.dark ? C.wine : C.blush),
      line: rule(marks, x0 + 6, by + size * .24, x1 - 6, by + size * .19, {width: Math.max(7, size * .07), color: C.crimson})}); });
  const pen = g(st), tip = pen.append('g').attr('transform', 'rotate(35)'); box(tip, -17, -140, 34, 104, {fill: C.night, r: 12}); box(tip, -17, -66, 34, 20, {fill: C.crimson, r: 3}); tip.append('path').attr('d', 'M-14-36H14L5-4H-5Z').attr('fill', C.crimson);
  const noteIn = spring(note, {cx: x, cy: top + ch / 2, at: 0, dy: -130, from: .7, rot: -8, tilt: -1.4, bob: 3});
  const life = props.life ?? meta.duration, out = life - .32, at = .55 + ls.length * .09;
  return {seek(t) {
    noteIn(t, leave(t, life, .32) > 0 ? out : null); hd.seek(t, .08, null);
    let tipAt = null;
    swipes.forEach((m, i) => { const t0 = at + i * .38, a = ease(span(t, t0, .4)); m.block.attr('width', m.w * a).attr('opacity', a > 0 ? 1 : 0); const l = ease(span(t, t0 + .08, .4)); m.line.draw(l); if (t >= t0 && t < t0 + .5) tipAt = [m.x0 + m.w * l, m.by + size * .22 + 14 * Math.sin(l * 20)]; });
    pen.attr('opacity', tipAt && t < out ? 1 : 0); if (tipAt) pen.attr('transform', `translate(${tipAt[0].toFixed(1)} ${tipAt[1].toFixed(1)})`);
  }};
}
