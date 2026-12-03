import {C, F, stage, span, mix, clamp, FR, POP, RISE, ease, leave, text, measure} from '../../kit.js';
import {shell, coin, sp, lerp} from './_story1.js';

// "At least five ways to make money": five gold coins pop in one after another (POP, 0.2 s apart, each rising a little
// higher than the last, each with a $), and a big gold count ticks 1 .. count in step with them. Label underneath.
// Props: count (5), label, begin (s, start delay), gap (s between coins), y (panel centre), x, scale, w.
export const meta = {duration: 3.0, live: true};
export const defaults = {count: 5, label: 'WAYS TO MAKE MONEY', begin: .2, gap: .2, x: 540, y: 415, scale: 1, w: 900};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, life = props.life ?? null, n = Math.max(1, Math.round(+p.count || 5));
  const sh = shell(st, {x: p.x, y: p.y, w: p.w, h: 340, scale: p.scale, begin: p.begin, life}), c = sh.content;
  const R = 48, areaL = -120, areaR = p.w / 2 - 70, pitch = n > 1 ? Math.min(114, (areaR - areaL - 2 * R) / (n - 1)) : 0;
  const x0 = (areaL + areaR) / 2 - pitch * (n - 1) / 2;
  const dx = -p.w / 2 + 180;                                 // centre of the count
  const dig = text(c, dx, 56, '1', {font: F.grot, weight: 900, size: 250, anchor: 'middle', color: C.gold});
  text(c, 0, 138, String(p.label ?? ''), {font: F.grot, weight: 900, size: 42, track: .08, anchor: 'middle', color: C.cream});
  const t0 = p.begin + .3;
  const coins = Array.from({length: n}, (_, i) => ({g: c.append('g').attr('opacity', 0), s: t0 + i * p.gap, x: x0 + i * pitch, y: -18 - i * (36 / Math.max(1, n - 1))}));
  coins.forEach(k => coin(k.g, R));
  return {seek(t) {
    sh.set(t);
    let shown = 0, last = -9;
    coins.forEach((k, i) => {
      const pop = POP(sp(t, k.s, 6)), rise = 1 - RISE(sp(t, k.s, 9)), a = sp(t, k.s, 2);
      if (t >= k.s) { shown = i + 1; last = k.s; }
      k.g.attr('opacity', a.toFixed(3)).attr('transform', `translate(${k.x.toFixed(1)} ${(k.y + rise * 46).toFixed(1)}) scale(${Math.max(0, pop).toFixed(3)})`);
    });
    // the count ticks with every coin and bumps as it changes
    dig.text(String(Math.max(1, shown))).attr('opacity', shown ? 1 : 0);
    const bump = last > -9 ? POP(sp(t, last, 5), 2.2) : 1, s = mix(.7, 1, clamp(bump));
    dig.attr('transform', `translate(${dx} 0) scale(${(shown ? s : 0).toFixed(3)}) translate(${-dx} 0)`);
  }};
}
