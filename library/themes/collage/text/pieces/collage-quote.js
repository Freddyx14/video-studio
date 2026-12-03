import {stage, measure} from '../../kit.js';
import {C, F, sheet, strip, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, hash, tapeStrip, paperDefs} from './_fx.js';
import {grain} from './_collage.js';

// QUOTE CARD, collage CUTAWAY (full frame, hides the speaker): a big torn paper card drops in over a kraft backing sheet, giant hand-cut tomato quote marks
// pop at its corners, the quote lands line by line in ransom-note scraps and the author sticks on at the bottom on a yellow paper strip.
// Props: quote, by, life, seed.
export const meta = {duration: 4.4, live: true};
export const defaults = {quote: 'Your quote goes right here on the card', by: 'Someone wise'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: 'paper'}), W = st.W, pp = paperDefs(st); grain(st);
  const quote = String(props.quote ?? defaults.quote), by = String(props.by ?? defaults.by), seed = props.seed ?? seedOf(quote), cy = 940;
  // greedy wrap by measured ransom width at the largest size that fits
  const words = quote.split(/\s+/).filter(Boolean); let size = 96, lines = [];
  for (size = 100; size >= 60; size -= 6) {
    lines = []; let cur = '';
    words.forEach(w => { const t = cur ? cur + ' ' + w : w; if (cur && planWord(t, {seed}).w100 * size / 100 > 700) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur); if (lines.length * size * 1.5 <= 640) break;
  }
  const pitch = size * 1.5, y0 = -30 - (lines.length - 1) * pitch / 2;
  const back = st.root.append('g'); sheet(st, back, 880, 1180, {fill: C.clay, torn: 'tblr', seed: seed + 3, lift: 2});
  const card = st.root.append('g'); sheet(st, card, 880, 1180, {fill: C.card, torn: 'tblr', seed: seed + 4, lift: 2});
  const mark = (ch, x, y) => { const g = card.append('g'), t = g.append('text').attr('text-anchor', 'middle').attr('x', 0).attr('y', 0).attr('font-family', F.head).attr('font-weight', 900).attr('font-size', 520).attr('fill', C.crimson).attr('stroke', C.card2).attr('stroke-width', 16).attr('paint-order', 'stroke').attr('stroke-linejoin', 'round').attr('filter', pp.lift1).text(ch); return {g, x, y}; };
  const q1 = mark('“', -300, -200), q2 = mark('”', 310, 710);
  const ws = lines.map((l, i) => { const p = planWord(l, {seed: seed + i * 11, rotMax: 5}); return makeWord(st, card, p, Math.min(size, 760 / p.w100 * 100), {x: 0, y: y0 + i * pitch, rot: (hash(i, seed) - .5) * 3, len: 5}); });
  const au = '— ' + by, asz = Math.min(50, 50 * 640 / measure(au, 50, {font: F.grot, weight: 800})), tag = strip(st, card, au, {size: asz, fill: C.sun, seed: seed + 6, padX: 30, padY: 18});
  const t1 = tapeStrip(st, card, -400, -560, -35, {w: 150, h: 40}), t2 = tapeStrip(st, card, 400, -560, 35, {w: 150, h: 40, fill: C.pink});
  const outF = props.life ? Math.round((props.life - .8) * FPS) : null, lastF = 7 + lines.length * 5;
  return {seek(t) {
    const fr = frame(t), a = spring(fr, 0, 7), ex = outF != null && fr > outF ? (fr - outF) / FPS : 0, f = ex ? fall(ex, .45) : {dx: 0, dy: 0, r: 0, op: 1};
    if (!a) { back.attr('display', 'none'); card.attr('display', 'none'); return; }
    const dy = a.u < 1 ? -(1 - a.u) * 1400 : 0;
    put(back, W / 2 + f.dx * .8, cy + f.dy + dy * .9 - a.e * 40, 3 - a.e * 3 + f.r, 1, f.op); put(card, W / 2 + f.dx, cy + f.dy + dy - a.e * 80, -1.5 + a.e * 5 + f.r, 1, f.op);
    [[q1, 2], [q2, lastF - 1]].forEach(([q, f0]) => { const p = spring(fr, f0, 6); p ? put(q.g, q.x, q.y, -6 + p.e * 14, (p.u < 1 ? .2 + .8 * p.u : 1) + p.e * .45) : q.g.attr('display', 'none'); });
    ws.forEach((w, i) => w.seek(fr, 5 + i * 5, {step: 1}));
    const b = spring(fr, lastF + 2, 6); b ? put(tag.g, 0, 505 - (b.u < 1 ? (1 - b.u) * 140 : 0) - b.e * 24, -2 + b.e * 8, 1 + Math.abs(b.e) * .12) : tag.g.attr('display', 'none');
    t1.seek(fr, 3); t2.seek(fr, 4);
  }};
}
