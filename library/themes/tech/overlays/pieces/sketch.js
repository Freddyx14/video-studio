import {C, F, stage, unit, word, label, corners, fit, capH, fx, up, span, snap, glide} from '../../kit.js';

// A drawn concept: a line drawing (funnel, lightbulb, target, rocket, magnifier, stairs, chat) is drawn stroke by stroke inside
// ONE glass card, white lines with the accent on the part that carries the meaning, then it lives (falling dots, pulsing rays,
// flickering flame). The card and drawing enter and leave as one unit. Full-frame cutaway.
// Props: drawing, word (title), kicker, caption, labels, field.
export const meta = {duration: 4, live: true};
export const defaults = {drawing: 'lightbulb', word: 'THE IDEA', kicker: 'IT STARTS HERE', caption: 'ONE IDEA, DRAWN OUT', labels: ['SKETCH', 'BY HAND'], field: 'charcoal'};

// Drawings live in a 400x400 box. s: white strokes, a: accent strokes. live(g, t) adds the motion once drawn.
const D = {
  funnel: {
    s: ['M60 80 H340 L232 220 V316 H168 V220 Z', 'M110 112 H290'],
    a: ['M118 330 H282'],
    live(g, t) { [0, 1, 2, 3].forEach(i => { const q = ((t * .7 + i / 4) % 1), x = 110 + (i * 61 % 180) + (1 - q) * 0, y = 20 + q * 190, fall = q < .85;
      g.selectAll('.dot').filter((_, k) => k === i).attr('cx', 130 + i * 46 - q * (i * 46 - 100) * .5).attr('cy', y).attr('opacity', fall ? Math.min(1, q * 6) : 0); }); },
    dots: 4
  },
  lightbulb: {
    s: ['M200 52 C132 52 98 106 114 160 C124 194 152 206 156 242 H244 C248 206 276 194 286 160 C302 106 268 52 200 52 Z', 'M160 266 H240', 'M174 290 H226', 'M188 314 H212'],
    a: ['M168 150 L190 192 L210 150 L232 192', 'M200 6 V26', 'M60 70 L76 84', 'M340 70 L324 84', 'M30 150 H52', 'M348 150 H370'],
    live(g, t) { g.selectAll('.ray').attr('opacity', .55 + .45 * Math.sin(t * 5)); }, rays: 5
  },
  target: {
    s: ['M200 70 A130 130 0 1 0 200 330 A130 130 0 1 0 200 70 Z', 'M200 115 A85 85 0 1 0 200 285 A85 85 0 1 0 200 115 Z'],
    a: ['M200 160 A40 40 0 1 0 200 240 A40 40 0 1 0 200 160 Z', 'M206 194 L338 62', 'M338 62 L338 100', 'M338 62 L300 62', 'M318 82 L350 114', 'M318 82 L286 50'], live() {}
  },
  rocket: {
    s: ['M200 40 C256 96 262 190 240 258 H160 C138 190 144 96 200 40 Z', 'M160 222 L106 276 L160 262', 'M240 222 L294 276 L240 262', 'M176 258 H224 V282 H176 Z'],
    a: ['M200 112 A26 26 0 1 0 200 164 A26 26 0 1 0 200 112 Z', 'M188 296 Q200 366 212 296'],
    live(g, t) { g.selectAll('.flame').attr('transform', `translate(200 296) scale(${(1 + .18 * Math.sin(t * 22)).toFixed(3)} ${(1 + .35 * Math.sin(t * 17 + 1)).toFixed(3)}) translate(-200 -296)`); }, flame: true
  },
  magnifier: {
    s: ['M170 70 A100 100 0 1 0 170 270 A100 100 0 1 0 170 70 Z', 'M242 242 L334 334', 'M80 330 H150', 'M80 354 H120'],
    a: ['M120 170 L158 208 L222 132'], live() {}
  },
  stairs: {
    s: ['M50 340 H128 V280 H206 V220 H284 V160 H350 V340 H50', 'M128 340 V280', 'M206 340 V220', 'M284 340 V160'],
    a: ['M70 260 L300 80', 'M300 80 L262 84', 'M300 80 L296 118'], live() {}
  },
  stopwatch: {
    s: ['M200 100 A120 120 0 1 0 200 340 A120 120 0 1 0 200 100 Z', 'M168 52 H232', 'M200 52 V100', 'M312 128 L340 100'],
    a: ['M200 220 V146', 'M166 262 L190 286 L238 238'], cls: ['hand'],
    live(g, t) { const q = Math.min(1, t / 2.2); g.selectAll('.hand').attr('transform', `rotate(${(360 * q * (2 - q)).toFixed(1)} 200 220)`); }
  },
  chat: {
    s: ['M80 80 H320 Q350 80 350 110 V230 Q350 260 320 260 H190 L120 322 V260 H80 Q50 260 50 230 V110 Q50 80 80 80 Z'],
    a: ['M110 150 H290', 'M110 192 H240'], live() {}
  }
};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'tall', field: props.field}), {W, H} = st, p = {...defaults, ...props}, S = W / 1080, m = 80 * S, dr = D[p.drawing] ?? D.lightbulb;
  const size = fit(up(p.word), W - m * 2, 190 * S), cap = capH(size), ty = H * .16 + cap;
  const title = word(st.root, up(p.word), m, ty, size, {anchor: 'start', seed: 3, color: st.fg});
  const kick = label(st.root, m, ty - cap - 34 * S, up(p.kicker), {size: 24 * S, track: .32, color: st.fg});
  const cx = W / 2, top = H * .3, ch = Math.min(H * .52, 900 * S), cw = W - 120 * S, u = unit(st, st.root, {x: cx - cw / 2, y: top, w: cw, h: ch, r: 50 * S, from: [0, 36 * S]});
  const k = Math.min(cw * .9, ch * .8) / 400, gx = cx - 200 * k, gy = top + ch * .47 - 200 * k;
  const art = u.g.append('g').attr('transform', `translate(${gx} ${gy}) scale(${k})`).attr('filter', fx('glow')).attr('fill', 'none').attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  const mk = (d, col, w, cls) => art.append('path').attr('d', d).attr('pathLength', 1).attr('stroke', col).attr('stroke-width', w).attr('class', cls ?? null).attr('stroke-dasharray', '1 1').attr('stroke-dashoffset', 1);
  const strokes = [...dr.s.map(d => mk(d, C.white, 7)), ...dr.a.map((d, i) => mk(d, C.accent, 8, dr.cls?.[i] ?? (dr.rays && i >= 1 ? 'ray' : dr.flame && i === 1 ? 'flame' : null)))];
  if (dr.dots) for (let i = 0; i < dr.dots; i++) art.append('circle').attr('class', 'dot').attr('r', 9).attr('fill', C.accent).attr('stroke', 'none').attr('opacity', 0);
  if (p.caption) label(u.g, cx, top + ch - 52 * S, up(p.caption), {size: 28 * S, anchor: 'middle', track: .3, weight: 700, color: C.dim});
  const cl = corners(st, st.root, [null, null, p.labels?.[0], p.labels?.[1]]);
  const life = props.life ?? meta.duration, out = Math.max(1.9, life - .55);
  return {seek(t) {
    st.tick(t); title.seek(t, {at: .1, out}); kick.attr('opacity', glide(span(t, .3, .4)) * (t < out ? 1 : 0));
    u.set(span(t, .25, .7), span(t, out, .4));
    strokes.forEach((s, i) => s.attr('stroke-dashoffset', 1 - snap(span(t, .75 + i * .16, .7))));
    const alive = glide(span(t, 1.6, .4)); if (alive > 0) dr.live(art, t - 1.6); else art.selectAll('.dot').attr('opacity', 0);
  cl(t, .4, out);
  }};
}
