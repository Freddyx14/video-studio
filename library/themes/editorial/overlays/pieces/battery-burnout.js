import {C, F, stage, span, mix, clamp, POP, RISE, MAIN, text, measure} from '../../kit.js';
import {shell, sp, glyphPerson} from './_story1.js';

// "Most creators burn out": a creator avatar beside a battery that drains in segments (smooth bell-curve timing) from full
// full charge to ONE red segment, which blinks, then goes dark; a red strike crosses the battery and a red BURNOUT stamp slams in.
// The avatar droops as the charge goes. Props: segments (5), label, begin (s), drainFor (s of draining), y, x, scale.
export const meta = {duration: 3.6, live: true};
export const defaults = {segments: 5, label: 'BURNOUT', begin: .2, drainFor: 1.3, x: 540, y: 415, scale: 1};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, life = props.life ?? null, N = clamp(Math.round(+p.segments || 5), 2, 10);
  const sh = shell(st, {x: p.x, y: p.y, w: 900, h: 340, scale: p.scale, begin: p.begin, life}), c = sh.content;
  // avatar
  const av = c.append('g').attr('transform', 'translate(-340 -30)');
  const body = av.append('g');
  glyphPerson(body, 150, C.cream);
  // battery
  const bx = -190, bw = 500, bh = 150, by = -105, pad = 14, gap = 10, segW = (bw - 2 * pad - (N - 1) * gap) / N;
  const bat = c.append('g');
  bat.append('rect').attr('x', bx).attr('y', by).attr('width', bw).attr('height', bh).attr('rx', 22).attr('fill', 'none').attr('stroke', C.cream).attr('stroke-width', 8);
  bat.append('rect').attr('x', bx + bw + 6).attr('y', by + bh / 2 - 30).attr('width', 20).attr('height', 60).attr('rx', 8).attr('fill', C.cream);
  const segs = Array.from({length: N}, (_, i) => bat.append('rect').attr('x', bx + pad + i * (segW + gap)).attr('y', by + pad).attr('width', segW).attr('height', bh - 2 * pad).attr('rx', 8));
  const strike = c.append('line').attr('x1', bx - 20).attr('y1', by + bh + 22).attr('x2', bx + bw + 30).attr('y2', by - 22).attr('stroke', C.red).attr('stroke-width', 14).attr('stroke-linecap', 'round').attr('opacity', 0);
  // stamp
  const lab = String(p.label ?? '').toUpperCase(), size = 54, tw = measure(lab, size, {font: F.grot, weight: 900}) + lab.length * size * .06, sy = 128;
  const stamp = c.append('g').attr('opacity', 0);
  stamp.append('rect').attr('x', -tw / 2 - 26).attr('y', sy - size * .85).attr('width', tw + 52).attr('height', size * 1.2).attr('rx', 8).attr('fill', 'none').attr('stroke', C.red).attr('stroke-width', 6);
  text(stamp, 0, sy, lab, {font: F.grot, weight: 900, size, track: .06, anchor: 'middle', color: C.red});

  const d0 = p.begin + .55, d1 = d0 + p.drainFor, bl = d1 + .5, tEmpty = bl, tStrike = bl + .05, tStamp = bl + .2;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), full = rgb(C.accent), red = rgb(C.alert), hex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  return {seek(t) {
    sh.set(t);
    const q = MAIN(span(t, d0, p.drainFor)), f = mix(1, 1 / N, q);          // charge 1 .. one segment
    const warn = clamp((.5 - f) / (.5 - 1 / N));                           // 0 full (accent) .. 1 red
    const col = hex(full.map((v, i) => mix(v, red[i], warn)));
    const empty = RISE(sp(t, tEmpty, 3));
    const blink = t >= d1 && t < bl ? (Math.floor((t - d1) / .1667) % 2 === 0 ? 1 : .15) : 1;
    segs.forEach((s, i) => {
      const lit = clamp(f * N - i);
      const o = i === 0 ? lit * blink * (1 - empty) : lit;
      s.attr('fill', i === 0 && t >= d1 ? C.red : col).attr('opacity', o.toFixed(3));
    });
    // avatar droops with the charge
    const dr = 1 - f, dre = t >= tEmpty ? 1 : mix(0, .9, clamp(dr / (1 - 1 / N)));
    body.attr('transform', `rotate(${(dre * 12).toFixed(2)} 0 70) translate(0 ${(dre * 14).toFixed(1)})`).attr('opacity', mix(1, .55, dre));
    const sq = RISE(sp(t, tStrike, 4));
    strike.attr('opacity', sq > 0 ? 1 : 0).attr('x2', mix(bx - 20, bx + bw + 30, sq)).attr('y2', mix(by + bh + 22, by - 22, sq));
    const ps = POP(sp(t, tStamp, 5), 2);
    stamp.attr('opacity', t >= tStamp ? 1 : 0).attr('transform', `rotate(-4 0 ${sy}) translate(0 ${sy - size * .25}) scale(${mix(1.6, 1, clamp(ps)).toFixed(3)}) translate(0 ${-(sy - size * .25)})`);
  }};
}
