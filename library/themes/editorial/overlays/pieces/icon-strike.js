import {C, F, stage, span, mix, clamp, FR, POP, MAIN, FALL, ease, leave, text, fit, twoToneInk} from '../../kit.js';
import {sp, playGlyph, filmGlyph, fitLabel} from './_panels.js';

// Generic icons (simple shapes, no brand art) pop in, a red line draws across each, the next icon joins and the row
// re-centres. On `fallAt` all icons tumble with rotation under gravity (FALL ease) and are gone in about 6 frames.
// Props: icons [{kind: 'play' | 'blades' | 'film', label, struck}], struck (default for all), fallAt (s, null = no fall), at, gap (s between icons),
//   strikeDelay (s after an icon lands), x, y (centre), size, pitch, spin (deg).
export const meta = {duration: 3.2, live: true};
export const defaults = {icons: [{kind: 'play', label: 'Editor A'}, {kind: 'film', label: 'Editor B'}], struck: true, fallAt: 2.05, begin: .25, gap: .75, strikeDelay: .35, x: 540, y: 420, size: 130, pitch: 200, spin: 50};

function drawIcon(g, kind, S) {
  const r = S * .24, half = S / 2;
  if (kind === 'play') {
    g.append('rect').attr('x', -half).attr('y', -half).attr('width', S).attr('height', S).attr('rx', r).attr('fill', C.surface);
    playGlyph(g.append('g').attr('transform', `translate(${S * .03} 0)`), S * .36, C.ink);
  } else if (kind === 'blades') {
    g.append('rect').attr('x', -half).attr('y', -half).attr('width', S).attr('height', S).attr('rx', r).attr('fill', C.deep).attr('stroke', C.cream).attr('stroke-opacity', .3).attr('stroke-width', 3);
    const k = S / 130, a = g.append('g').attr('transform', `scale(${k})`);
    a.append('path').attr('d', 'M-26,-40 L24,18 M26,-40 L-24,18').attr('stroke', C.cream).attr('stroke-width', 8).attr('stroke-linecap', 'round');
    a.append('circle').attr('cx', -26).attr('cy', 30).attr('r', 13).attr('fill', 'none').attr('stroke', C.muted).attr('stroke-width', 6);
    a.append('circle').attr('cx', 26).attr('cy', 30).attr('r', 13).attr('fill', 'none').attr('stroke', C.muted).attr('stroke-width', 6);
  } else {
    g.append('rect').attr('x', -half).attr('y', -half).attr('width', S).attr('height', S).attr('rx', r).attr('fill', C.wine).attr('stroke', C.cream).attr('stroke-opacity', .3).attr('stroke-width', 3);
    filmGlyph(g, S * .86, {color: C.cream});
  }
}

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, life = props.life ?? null, S = p.size, icons = p.icons?.length ? p.icons : defaults.icons, n = icons.length;
  const items = icons.map((ic, i) => {
    const g = st.root.append('g').attr('opacity', 0), art = g.append('g');
    drawIcon(art, ic.kind ?? 'play', S);
    const fl = fitLabel(String(ic.label ?? ''), p.pitch - 16, 30, {font: F.sans, weight: 600}, 2, 22);
    fl.lines.forEach((ln, k) => text(g, 0, S / 2 + 44 + k * fl.size * 1.2, ln, {font: F.sans, weight: 600, size: fl.size, anchor: 'middle', color: twoToneInk()}));
    const strike = (ic.struck ?? p.struck) ? g.append('line').attr('stroke', C.red).attr('stroke-width', 11).attr('stroke-linecap', 'round') : null;
    return {g, strike, s: p.begin + i * p.gap, dir: i % 2 ? 1 : -1};
  });
  return {seek(t) {
    // c = how many icons are in the row right now (continuous), so the row re-centres as each one joins
    let c = 1; items.forEach((it, i) => { if (i) c += MAIN(span(t, it.s, FR(6))); });
    const fall = p.fallAt == null ? 0 : FALL(span(t, p.fallAt, FR(11))), out = p.fallAt == null ? ease(leave(t, life, .25)) : 0;
    items.forEach((it, i) => {
      const pp = POP(span(t, it.s, FR(5))), a = span(t, it.s, FR(2)), x = p.x + (i - (c - 1) / 2) * p.pitch;
      const k = fall > 0 ? 1 : 0, dy = fall * 1700, dx = it.dir * 70 * fall, rot = it.dir * p.spin * fall;
      const lv = p.fallAt == null ? 1 - out : (leave(t, life, .2) ? 1 - ease(leave(t, life, .2)) : 1);
      it.g.attr('opacity', (a * (fall >= 1 ? 0 : 1) * lv).toFixed(3)).attr('transform', `translate(${(x + dx).toFixed(1)} ${(p.y + dy).toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${Math.max(0, pp).toFixed(3)})`);
      if (it.strike) { const q = MAIN(span(t, it.s + p.strikeDelay, FR(4))), a0 = -S * .56, b0 = S * .56; it.strike.attr('x1', a0).attr('y1', a0 * .78).attr('x2', mix(a0, b0, q)).attr('y2', mix(a0, b0, q) * .78).attr('opacity', q > 0 ? 1 : 0); }
    });
  }};
}
