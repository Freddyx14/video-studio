import {C, F, stage, span, mix, clamp, POP, RISE, FALL, ease, hash, text} from '../../kit.js';
import {shell, coin, sp, glyphPlay, glyphHeart, glyphCamera, PANEL} from './_story1.js';

// "They hope to get paid by the platforms ... the platforms pay nothing": three generic platform tiles (play / heart /
// camera, no brands), a coin drops toward each, taps it, hops off and fades; the payout counter under the tile rolls
// through digits and settles at a red $0.00. Props: amounts (['$0.00','$0.00','$0.00']), label, begin, coinAt (s when the
// first coin starts to fall), gap (s between coins), x, y, scale.
export const meta = {duration: 3.4, live: true};
export const defaults = {amounts: ['$0.00', '$0.00', '$0.00'], label: 'PAID BY PLATFORMS', begin: .2, coinAt: .85, gap: .25, x: 540, y: 415, scale: 1};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, life = props.life ?? null;
  const amounts = (p.amounts?.length ? p.amounts : defaults.amounts).slice(0, 4), n = amounts.length;
  const sh = shell(st, {x: p.x, y: p.y, w: 900, h: 370, scale: p.scale, begin: p.begin, life}), c = sh.content;
  const pitch = n > 1 ? Math.min(290, 760 / (n - 1)) : 0, S = 124, tileY = -38, top = tileY - S / 2, fall0 = -170 + 26;
  text(c, 0, 158, String(p.label ?? ''), {font: F.grot, weight: 900, size: 36, track: .1, anchor: 'middle', color: C.cream});
  const items = amounts.map((amt, i) => {
    const x = (i - (n - 1) / 2) * pitch, g = c.append('g').attr('opacity', 0), tile = g.append('g');
    tile.append('rect').attr('x', -S / 2).attr('y', tileY - S / 2).attr('width', S).attr('height', S).attr('rx', 30).attr('fill', C.surface);
    const gl = tile.append('g').attr('transform', `translate(0 ${tileY})`), k = i % 3;
    if (k === 0) glyphPlay(gl.append('g').attr('transform', 'translate(4 0)'), S * .46, PANEL);
    else if (k === 1) glyphHeart(gl, S * .5, PANEL);
    else glyphCamera(gl, S * .5, PANEL, C.surface);
    const num = text(g, 0, 98, amt, {font: F.grot, weight: 900, size: 54, anchor: 'middle', color: C.cream});
    const cg = c.append('g').attr('opacity', 0); coin(cg, 24);
    return {x, g, tile, num, cg, amt: String(amt), s: p.coinAt + i * p.gap, d: .34, i};
  });
  return {seek(t) {
    sh.set(t);
    for (const it of items) {
      const a = ease(sp(t, p.begin + .12 + it.i * .08, 5)), pp = POP(sp(t, p.begin + .12 + it.i * .08, 6), 1.5);
      const land = it.s + it.d, tap = t >= land ? 1 - POP(sp(t, land, 6), 2.4) : 0;      // tile squashes a hair when the coin lands
      it.g.attr('opacity', a.toFixed(3)).attr('transform', `translate(${it.x} 0)`);
      it.tile.attr('transform', `translate(0 ${tileY}) scale(${(Math.max(0, pp) * (1 - tap * .12)).toFixed(3)}) translate(0 ${-tileY})`);
      // coin: falls under gravity (FALL), taps the tile, hops off and fades
      const fq = FALL(span(t, it.s, it.d)), hop = RISE(span(t, land, .3));
      const cy = t < land ? mix(fall0, top - 24, fq) : mix(top - 24, top - 80, hop), co = t < it.s ? 0 : t < land ? 1 : 1 - ease(span(t, land + .05, .25));
      it.cg.attr('opacity', co.toFixed(3)).attr('transform', `translate(${it.x} ${cy.toFixed(1)}) rotate(${(t < land ? fq * 160 : 160 + hop * 40).toFixed(1)})`);
      // counter: waits, rolls digits for 0.45 s after the coin lands, settles at the amount in red with a small hit
      const roll = t >= land && t < land + .45, done = t >= land + .45;
      let s = it.amt;
      if (roll) { const f = Math.floor((t - land) * 30); let k = 0; s = it.amt.replace(/\d/g, () => String(Math.floor(hash(f * 7 + (k++) * 3 + it.i, 11) * 10))); }
      it.num.text(s).attr('fill', done ? C.red : C.cream).attr('opacity', t < land ? .55 : 1);
      const hit = done ? POP(sp(t, land + .45, 5), 2.6) : 1, sc = done ? mix(1.25, 1, clamp(hit)) : 1;
      it.num.attr('transform', `translate(0 94) scale(${sc.toFixed(3)}) translate(0 -94)`);
    }
  }};
}
