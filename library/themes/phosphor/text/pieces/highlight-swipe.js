import {C, F, stage, g, text, lines, measure, span, leave} from '../../kit.js';
import {sc, fitWrap, ground, fade, typer, blink} from './_local.js';

// A sentence typed into a terminal panel over footage; then a text cursor drag-selects the words of `mark`: a lime
// block jumps along them character by character, the letters under it turning dark (inverse video), also across a line
// break. Props: text, mark, x (centre), y (top), width, maxSize, align (center|left), ground (paper|ink|none), color.
export const meta = {duration: 4, live: true};
export const defaults = {text: 'This is the part that matters', mark: 'the part', x: 540, y: 290, width: 880, maxSize: 96, align: 'center', ground: 'paper', color: 'ink'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 540, y = props.y ?? 290, W = Math.min(props.width ?? 880, 2 * Math.min(x - 70, 1010 - x)), w = W - 80, left = props.align === 'left';
  const clean = s => String(s).toLowerCase().replace(/[^a-z0-9']/g, ''), raw = sc(props.text).replace(/\*/g, ''), words = raw.split(/\s+/).filter(Boolean), mk = String(props.mark ?? '').split(/\s+/).map(clean).filter(Boolean);
  let ms = -1; for (let i = 0; mk.length && i + mk.length <= words.length && ms < 0; i++) if (mk.every((m, j) => clean(words[i + j]) === m)) ms = i;
  const {size, lines: ls} = fitWrap(raw, w, props.maxSize ?? 96, 3), lead = 1.24, bh = 76 + ls.length * size * lead + 26;
  const gr = ground(st, st.root, {x: x - W / 2, y, w: W, h: bh, mode: props.ground ?? 'paper', color: props.color});
  const head = typer(gr.body, x - W / 2 + 28, y + 44, '> reading', {size: 26, color: gr.sub});
  const marks = g(gr.body), ax = left ? x - W / 2 + 40 : x, ty = y + 76;
  const hd = lines(st, gr.body, ls, ax, ty, size, {anchor: left ? 'start' : 'middle', color: gr.fg, shadow: gr.shadow, leading: lead}), sel = [], over = g(gr.body), fill = gr.dark ? C.crimson : C.blush, ink = gr.dark ? C.night : C.ink; let n = 0;
  ls.forEach((ln, li) => { const ws = ln.split(' '), a = n, b = n + ws.length, s = Math.max(a, ms), e = Math.min(b, ms + mk.length); n = b; if (ms < 0 || s >= e) return;
    const row = hd.rows[li], pre = ws.slice(0, s - a).join(' ') + (s > a ? ' ' : ''), str = ws.slice(s - a, e - a).join(' '), x0 = row.x0 + measure(pre, size), by = ty + hd.cap + li * hd.pitch;
    const cid = st.uid('sel'), cr = st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', x0 - size * .1).attr('y', by - size * .92).attr('height', size * 1.18);
    const block = marks.append('rect').attr('x', x0 - size * .1).attr('y', by - size * .92).attr('height', size * 1.18).attr('fill', fill);
    text(over.append('g').attr('clip-path', `url(#${cid})`), x0, by, str, {font: F.grot, weight: 800, track: -.015, size, color: ink}).attr('xml:space', 'preserve');
    sel.push({x0, by, widths: [...str].map((_, i) => measure(str.slice(0, i + 1), size)), cr, block}); });
  const caret = gr.body.append('rect').attr('width', 7).attr('height', size * 1.3).attr('fill', gr.acc);
  const life = props.life ?? meta.duration, out = life - .32, at = .45 + ls.length * .2, cps = 24;
  return {seek(t) {
    const q = leave(t, life, .32); gr.set({a: span(t, 0, .35), b: q}); head.seek(t, .2); hd.seek(t, .25, out, .2, .35);
    let start = at, last = null;
    sel.forEach(s => { const count = s.widths.length, k = Math.max(0, Math.min(count, Math.floor((t - start) * cps))), ww = k ? s.widths[k - 1] + size * (k === count ? .2 : .1) : 0; start += count / cps + .06;
      s.cr.attr('width', ww); s.block.attr('width', ww).attr('opacity', fade(t, -1, out)); if (k) last = {x: s.x0 - size * .1 + ww, y: s.by - size * .98}; });
    over.attr('opacity', fade(t, -1, out));
    caret.attr('x', last?.x ?? 0).attr('y', last?.y ?? 0).attr('opacity', last && t < out ? (t < start ? 1 : blink(t)) : 0);
  }};
}
