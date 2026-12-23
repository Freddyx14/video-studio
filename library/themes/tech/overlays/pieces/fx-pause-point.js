import {C, F, stage, chip, glass, label, fx, span, glide, snap, spring, up} from '../../kit.js';

// Freeze and point: the frame dims a touch, corner brackets lock on, a PAUSED chip drops in, and a hand-drawn arrow from a glass
// note circles in on the thing the speaker is pointing at (a ring pulses there). Props: text (the note), tx, ty (the target), ny (note height).
export const meta = {duration: 3.6, live: true};
export const defaults = {text: 'LOOK HERE', tx: 800, ty: 1090, ny: 1300};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W, H} = st;
  const veil = st.root.append('rect').attr('width', W).attr('height', H).attr('fill', C.ink);
  const flash = st.root.append('rect').attr('width', W).attr('height', H).attr('fill', C.white);
  const L = 70, T = 250, R = 1010, B = 1440, k = 90;
  const br = st.root.append('path').attr('d', `M${L} ${T + k} V${T + 30} Q${L} ${T} ${L + 30} ${T} H${L + k} M${R - k} ${T} H${R - 30} Q${R} ${T} ${R} ${T + 30} V${T + k} M${R} ${B - k} V${B - 30} Q${R} ${B} ${R - 30} ${B} H${R - k} M${L + k} ${B} H${L + 30} Q${L} ${B} ${L} ${B - 30} V${B - k}`).attr('fill', 'none').attr('stroke', C.white).attr('stroke-opacity', .8).attr('stroke-width', 6).attr('stroke-linecap', 'round').attr('filter', fx('glow'));
  const ch = chip(st, st.root, 'EN PAUSA', {x: W / 2, y: 262, size: 24, dot: 'accent', align: 'middle'});
  const nw = 440, nh = 118, nx = 110, ny = p.ny, note = st.root.append('g');
  glass(st, note, {x: nx, y: ny - nh / 2, w: nw, h: nh, r: 40});
  label(note, nx + nw / 2, ny + 13, up(p.text), {size: 38, anchor: 'middle', weight: 900, font: F.head, track: .06});
  const S = [nx + nw, ny], Tg = [p.tx, p.ty], d = Math.hypot(Tg[0] - S[0], Tg[1] - S[1]);
  const E = [Tg[0] + (S[0] - Tg[0]) / d * 100, Tg[1] + (S[1] - Tg[1]) / d * 100];
  const c1 = [S[0] + (E[0] - S[0]) * .4, S[1] + 70], c2 = [E[0] - (E[0] - S[0]) * .12, E[1] + (S[1] - E[1]) * .5 + 40];
  const arrow = st.root.append('path').attr('d', `M${S[0] + 14} ${S[1]} C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${E[0]} ${E[1]}`).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 8).attr('stroke-linecap', 'round').attr('filter', fx('glow'));
  const len = arrow.node().getTotalLength() || 600; arrow.attr('stroke-dasharray', len);
  const ang = Math.atan2(E[1] - c2[1], E[0] - c2[0]);
  const hd = st.root.append('path').attr('d', [0.5, -0.5].map(s => `M${E[0]} ${E[1]} l${(-Math.cos(ang + s) * 46).toFixed(1)} ${(-Math.sin(ang + s) * 46).toFixed(1)}`).join(' ')).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 8).attr('stroke-linecap', 'round').attr('filter', fx('glow'));
  const ring = st.root.append('circle').attr('cx', Tg[0]).attr('cy', Tg[1]).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 5).attr('filter', fx('glow'));
  const life = props.life ?? meta.duration, out = Math.max(2.8, life - .45);
  return {seek(t) {
    const a = 1 - glide(span(t, out, .4));
    veil.attr('opacity', .34 * glide(span(t, .02, .2)) * a); flash.attr('opacity', t > 0 ? .3 * (1 - snap(span(t, 0, .18))) : 0);
    const bs = 1.04 - .04 * snap(span(t, .1, .5));
    br.attr('opacity', glide(span(t, .1, .3)) * a).attr('transform', `translate(${W / 2} ${(T + B) / 2}) scale(${bs.toFixed(4)}) translate(${-W / 2} ${-(T + B) / 2})`);
    ch.set(span(t, .25, .5) * a);
    const na = spring(span(t, .6, .5)); note.attr('opacity', Math.min(1, na * 3) * a).attr('transform', `translate(${nx + nw / 2} ${ny}) scale(${Math.max(.001, na).toFixed(3)}) translate(${-(nx + nw / 2)} ${-ny})`);
    const ad = snap(span(t, 1.0, .7)); arrow.attr('stroke-dashoffset', len * (1 - ad)).attr('opacity', ad > 0 ? a : 0);
    hd.attr('opacity', span(t, 1.62, .15) * a);
    const rp = span(t, 1.5, .5), pulse = ((t - 1.9) * 1.3) % 1;
    ring.attr('r', 56 * Math.max(0, spring(rp)) + (t > 1.9 ? 10 * Math.sin(pulse * Math.PI) : 0)).attr('opacity', rp > 0 ? a * .95 : 0);
  }};
}
