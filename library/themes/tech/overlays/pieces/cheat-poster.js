import {C, F, unit, label, mono, up, span, snap, glide} from '../../kit.js';
import {cutaway} from './_cut.js';

// A one-page cheat sheet laid out like the real thing: header strip, three key terms, a small bar chart with its axis, a formula box and a
// "remember" callout with ticked lines. The page is ONE unit; a sticky "KEY FACT" note is its own unit that lands on the page's corner
// last. Props: word, kicker, topic, terms, formula, remember, sticky, labels, field. (Content is illustrative, not data.)
export const meta = {duration: 6, live: true};
export const defaults = {word: 'ONE PAGE', kicker: 'EVERYTHING YOU NEED', topic: 'ANY SUBJECT', terms: ['TERM', 'RULE', 'EXAMPLE'], formula: 'a + b = c', remember: ['Start with the big idea', 'Keep one example', 'Skip the rest'], sticky: 'KEY FACT', labels: ['VISUAL CHEAT SHEET', 'ONE PAGER'], field: 'charcoal'};

export function mount(el, props = defaults) {
  const k = cutaway(el, props, defaults, meta), {st, W, S, p} = k;
  const x = 90 * S, y = k.titleBottom + 30 * S, w = W - 180 * S, h = Math.min(1440 * S - y, 1150 * S), pd = 36 * S;
  const page = unit(st, st.root, {x, y, w, h, r: 40 * S, from: [0, 60 * S]});
  const g = page.g, rr = (X, Y, Wd, Ht, f, o = 1, R = 10 * S) => g.append('rect').attr('x', X).attr('y', Y).attr('width', Wd).attr('height', Ht).attr('rx', R).attr('fill', f).attr('fill-opacity', o);
  label(g, x + pd, y + pd + 18 * S, up(p.topic), {size: 36 * S, weight: 800, font: F.head, track: .08});
  mono(g, x + w - pd, y + pd + 16 * S, 'A4 · 1/1', {size: 20 * S, anchor: 'end', color: C.dim});
  rr(x + pd, y + pd + 46 * S, w - pd * 2, 4 * S, C.accent, .9, 2 * S);
  const terms = [];
  const tw = (w - pd * 2 - 2 * 16 * S) / 3, ty = y + pd + 80 * S;
  p.terms.slice(0, 3).forEach((t, i) => { const X = x + pd + i * (tw + 16 * S); terms.push(rr(X, ty, tw, 70 * S, C.accent, i === 0 ? .22 : .08, 20 * S)); label(g, X + tw / 2, ty + 45 * S, up(t), {size: 24 * S, anchor: 'middle', weight: 800, font: F.head, track: .1, color: i === 0 ? C.accent : C.white}); });
  const cy = ty + 70 * S + 34 * S, ch = 260 * S, cw = (w - pd * 2 - 20 * S) * .52;
  rr(x + pd, cy, cw, ch, C.coal, .8, 24 * S);
  const bars = [.5, .75, .35, .9].map((f, i) => { const bw = cw / 6, bx = x + pd + 28 * S + i * (bw + 14 * S), bh = (ch - 70 * S) * f; return {f, bh, bw, bx, r: rr(bx, cy + ch - 34 * S - bh, bw, bh, i === 3 ? C.accent : C.dim, i === 3 ? .95 : .4, 10 * S)}; });
  const scan = g.append('rect').attr('y', cy + 8 * S).attr('width', 4 * S).attr('height', ch - 16 * S).attr('rx', 2 * S).attr('fill', C.accent).attr('opacity', .6);
  rr(x + pd + 20 * S, cy + ch - 30 * S, cw - 40 * S, 3 * S, C.mute, 1, 2 * S);
  const fx = x + pd + cw + 20 * S, fw = w - pd * 2 - cw - 20 * S;
  rr(fx, cy, fw, ch, C.coal, .8, 24 * S);
  mono(g, fx + fw / 2, cy + 56 * S, 'FORMULA', {size: 18 * S, anchor: 'middle', color: C.dim});
  const fml = label(g, fx + fw / 2, cy + ch / 2 + 22 * S, p.formula, {size: 40 * S, anchor: 'middle', weight: 700, font: F.mono, track: .02, color: C.accent});
  const ry = cy + ch + 34 * S, rh = y + h - pd - ry;
  rr(x + pd, ry, w - pd * 2, rh, C.accent, .1, 26 * S); rr(x + pd, ry, 8 * S, rh, C.accent, .9, 4 * S);
  label(g, x + pd + 36 * S, ry + 46 * S, 'REMEMBER', {size: 22 * S, weight: 800, font: F.head, track: .2, color: C.accent});
  p.remember.slice(0, 3).forEach((t, i) => { const ly = ry + 96 * S + i * Math.min(54 * S, (rh - 110 * S) / 3);
    g.append('path').attr('d', `M${x + pd + 36 * S} ${ly - 8 * S} l9 9 l17 -19`).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 4 * S).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
    label(g, x + pd + 80 * S, ly + 4 * S, t, {size: 28 * S, weight: 600, track: .01}); });
  const sw = 270 * S, sh = 120 * S, sx = x + w - sw - 10 * S, sy = y + 30 * S - 60 * S;
  const note = unit(st, st.root, {x: sx, y: sy, w: sw, h: sh, r: 24 * S, from: [0, -70 * S], tint: C.accent});
  note.g.append('rect').attr('x', sx).attr('y', sy).attr('width', sw).attr('height', sh).attr('rx', 24 * S).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 3 * S);
  label(note.g, sx + sw / 2, sy + sh / 2 + 10 * S, up(p.sticky), {size: 30 * S, anchor: 'middle', weight: 800, font: F.head, track: .12, color: C.accent});
  return {seek(t) {
    k.head(t); page.set(span(t, .25, .8), span(t, k.out, .4)); note.set(span(t, 1.6, .6), span(t, k.out + .06, .4));
    const T = t - 1.0;
    bars.forEach((b, i) => { const h2 = Math.max(2, b.bh * (.55 + .45 * Math.abs(Math.sin(T * 1.3 + i * 1.1))) * snap(span(T, i * .12, .6))); b.r.attr('y', cy + ch - 34 * S - h2).attr('height', h2); });
    scan.attr('x', x + pd + 20 * S + ((T * .45) % 1) * (cw - 40 * S)).attr('opacity', T > 0 ? .55 : 0);
    terms.forEach((r, i) => r.attr('fill-opacity', (i === Math.floor((T * .9) % 3) ? .3 : .08) + (i === 0 ? .1 : 0)));
    const fs = p.formula, n = Math.min(fs.length, Math.floor(Math.max(0, T - .4) * 9)); fml.selectAll('tspan').text(fs.slice(0, n) + (n < fs.length || (t % .8 < .4) ? '|' : ''));
  }};
}
