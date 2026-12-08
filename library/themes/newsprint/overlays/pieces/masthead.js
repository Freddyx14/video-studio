import {C, stage, veil, span, ease, leave, clamp} from '../../kit.js';
import {pop, wob, mono, monoW, grot, grotW, grotFit, box, pill, blink, strip} from './_np.js';

// The reel's live bar: a black pill drops in carrying a blinking red dot, a "// feed" name, a signal meter that never
// stops and a red metric chip; an optional title sits on a tilted paper sticker above. Can run a whole clip.
// Props: left, right, title, y (middle of the bar), color (ink = black bar | paper = white bar), ground (soft wash behind).
export const meta = {duration: 6, live: true};
export const defaults = {left: 'signal feed', right: 'LIVE', title: '', y: 300, color: 'ink', ground: false};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), light = props.color === 'paper', bg = light ? C.card : C.night, fg = light ? C.ink : C.paper, y = Math.max(props.title ? 360 : 264, props.y ?? 300), x0 = 60, x1 = 1020, h = 84;
  const vg = props.ground === true ? veil(st, st.root, {top: (y + 180) / 1920, color: light ? 'ink' : 'paper', strength: .75}) : null;
  const bar = st.root.append('g'); box(st, bar, x0, y - h / 2, x1 - x0, h, {fill: bg, r: h / 2});
  const dot = bar.append('circle').attr('cx', x0 + 46).attr('cy', y).attr('r', 12).attr('fill', C.crimson);
  const name = `// ${strip(props.left ?? '').toLowerCase()}`; mono(bar, x0 + 76, y + 10, name, {size: 30, weight: 700, color: fg});
  const chip = props.right ? pill(st, bar, x1 - 14, y - 28, String(props.right).toUpperCase(), {size: 29, anchor: 'end', shadow: false}) : null;
  const a = x0 + 108 + monoW(name, 30, 700), b = x1 - (chip ? chip.w + 40 : 40), n = Math.max(0, Math.floor((b - a) / 16));
  const bars = Array.from({length: n}, (_, i) => bar.append('rect').attr('x', a + i * 16).attr('width', 7).attr('rx', 3.5).attr('fill', fg).attr('fill-opacity', .45));
  let ttl = null; const s = strip(props.title ?? ''); if (s) { const ts = grotFit(s, 800, 54, 900), bw = grotW(s, ts, 900) + 64; ttl = st.root.append('g'); box(st, ttl, 540 - bw / 2, y - 62 - ts * 1.4, bw, ts * 1.4, {r: 16}); grot(ttl, 540, y - 62 - ts * .4, s, {size: ts, weight: 900, anchor: 'middle'}); }
  const life = props.life ?? meta.duration;
  return {seek(t) { const q = leave(t, life, .3);
    vg?.attr('opacity', ease(span(t, 0, .4)) * (1 - ease(q)));
    pop(bar, 540, y, span(t, 0, .45), {out: q, from: .5, rot: 0, dy: -200});
    dot.attr('opacity', blink(t, 1)); if (chip) pop(chip.g, chip.cx, chip.cy, span(t, .25, .4), {from: .2, rot: 14, dy: 0, scale: 1 + Math.max(0, Math.sin(t * 4)) * .04});
    bars.forEach((r, i) => { const k = 6 + Math.pow(Math.abs(Math.sin(i * .55 - t * 5) * Math.sin(i * .21 + t * 1.7)), 1.4) * 38 * clamp(span(t, .2, .5) * 1.5 - i / n * .5); r.attr('y', y - k / 2).attr('height', k); });
    if (ttl) pop(ttl, 540, y - 100, span(t, .18, .45), {out: q, side: 1, rot: 9, tilt: -2 + wob(t, 1, .6)});
  }};
}
