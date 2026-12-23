import {C, F, stage, text, span, clamp, ease, RISE, POP, MAIN, measure} from '../../kit.js';
import {rr, xf, twinkle, ring} from './_dense.js';

// "five ways to make money": a hand of five cream cards is dealt one by one from a pivot above the speaker's head and fans out (numerals 1 to 5; the fifth is gold and
// lifts highest), then an ink pill under them reads "ways to make money" with "dinero" in gold. Cards are opaque, so the numerals read on any wall.
// Slow on purpose: one card every 0.24 s, the pill 0.35 s after the last card. Times are seconds from the overlay start.
export const meta = {duration: 2.35, live: true};
export const defaults = {dur: 2.35, t: {deal: .54, ways: 1.55, money: 1.9}};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, T = {...defaults.t, ...(props.t ?? {})};
  const PV = {x: 540, y: 462}, root = st.root.append('g').attr('filter', st.url('lift'));
  const cards = Array.from({length: 5}, (_, i) => { const n = root.append('g'), gold = i === 4;
    rr(n, -62, -178, 124, 178, 28, gold ? C.accent : C.surface); rr(n, -56, -172, 112, 166, 23, 'none', {stroke: gold ? C.clay : C.line, sw: 2, so: .6});
    text(n, 0, -62, String(i + 1), {font: F.grot, weight: 900, size: gold ? 104 : 88, color: C.ink, anchor: 'middle'});
    text(n, -42, -142, String(i + 1), {font: F.mono, size: 28, weight: 500, color: C.ink, anchor: 'middle'}); return n; });
  const pillW = 640, pill = root.append('g'), pr = rr(pill, -pillW / 2, -32, pillW, 64, 32, C.ink); rr(pill, -pillW / 2 + .75, -31.25, pillW - 1.5, 62.5, 31, 'none', {stroke: C.surface, sw: 1.5, so: .25});
  const wA = measure('formas de ganar ', 44, {font: F.head}), wB = measure('dinero', 44, {font: F.italic}), x0 = -(wA + wB) / 2;
  const t1 = text(pill, x0, 15, 'formas de ganar ', {font: F.head, size: 44, color: C.surface}), t2 = text(pill, x0 + wA, 15, 'dinero', {font: F.italic, size: 44, color: C.accent});
  const rg = ring(root, C.accent, 4), sp = twinkle(root, C.glow);
  return {seek(t) {
    const out = ease(span(t, p.dur - .35, .35)), fade = (1 - out).toFixed(3);
    cards.forEach((n, i) => { const at = T.deal + i * .24, k = MAIN(span(t, at, .5)), ang = (i - 2) * 11, lift = i === 4 ? 14 : 0;
      xf(n, PV.x + (i - 2) * 100 * k, PV.y - 22 * k * (1 - out) + Math.abs(i - 2) * 16 * k + out * 80 - lift * k, .6 + .55 * k, ang * k * (1 - out)); n.attr('opacity', (clamp(span(t, at, .12)) * (1 - out)).toFixed(3)); });
    const pq = RISE(span(t, T.ways, .45)); pill.attr('opacity', (clamp(pq * 2) * (1 - out)).toFixed(3)); xf(pill, 540, 502 + (1 - pq) * 30, .9 + .1 * pq);
    t2.attr('opacity', clamp(span(t, T.money, .3)));
    rg.set(span(t, T.deal + 4 * .24 + .25, .8), 540, 372, 80, 260); sp.set((t * .7) % 1, 760, 330, 1.2, 20);
  }};
}
