import {C, F, stage, span, mix, clamp, FR, POP, RISE, MAIN, ease, leave, text, twoToneInk, twoToneGold} from '../../kit.js';
import {sp, place, rr, circ, path, briefcase, GROT, BG} from './_story3.js';

// "quit and go back to their nine to five": a clock face whose hour hand sweeps from 9 round to 5 (the minute hand spins
// with it) on a bell-curve ease, a briefcase slides in, "9 -> 5" lands, and a red strike crosses CREATOR which turns into JOB.
// Props: from (9), to (5), label ('' = draw "from -> to"), words ['CREATOR', 'JOB'], begin (s delay; never `at`), sweep (s), x, y (centre of the band), scale, life.
export const meta = {duration: 3.4, live: true};
export const defaults = {from: 9, to: 5, label: '', words: ['CREATOR', 'JOB'], begin: .2, sweep: 1.25, x: 540, y: 415, scale: 1};

const hourDeg = h => (h % 12) * 30;   // clockwise from 12

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, life = props.life ?? null, b = p.begin;
  const root = st.root.append('g'), R = 124, cx = -250, cy = -45;   // local coordinates: origin = (p.x, p.y)
  // clock: a merlot face with a cream rim, ticks, the two hours that matter marked
  const clock = root.append('g');
  circ(clock, 0, 0, R, BG).attr('stroke', C.cream).attr('stroke-width', 7);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, big = i === p.from % 12 || i === p.to % 12; path(clock, `M${Math.sin(a) * (R - 14)} ${-Math.cos(a) * (R - 14)} L${Math.sin(a) * (R - (big ? 34 : 24))} ${-Math.cos(a) * (R - (big ? 34 : 24))}`, {stroke: C.cream, sw: big ? 8 : 4}).attr('opacity', big ? 1 : .55); }
  for (const h of [p.from, p.to]) { const a = hourDeg(h) * Math.PI / 180; text(clock, Math.sin(a) * (R - 58), -Math.cos(a) * (R - 58) + 15, String(h), {...GROT, size: 44, anchor: 'middle', color: C.cream}); }
  const minute = path(clock, `M0 8 L0 ${-R + 30}`, {stroke: C.cream, sw: 6}), hour = path(clock, `M0 8 L0 ${-R + 62}`, {stroke: C.cream, sw: 12});
  circ(clock, 0, 0, 9, C.cream);
  // right side: briefcase tile, the 9 -> 5 label, the word row
  const tile = root.append('g'); rr(tile, -80, -66, 160, 132, 24, BG, {stroke: C.cream, sw: 5, so: .35}); briefcase(tile, 92, C.cream, BG).attr('transform', 'translate(0 8)');
  const lab = root.append('g'), fs = 130, num = (s, x) => text(lab, x, 0, String(s), {...GROT, size: fs, anchor: 'middle', color: twoToneInk()});
  const lw = (p.label || '').length ? null : true;
  if (lw) { num(p.from, -110); num(p.to, 110); path(lab, 'M-48 -46 H46 M22 -76 L52 -46 L22 -16', {stroke: twoToneInk(), sw: 14}); }
  else text(lab, 0, 0, p.label, {...GROT, size: 100, anchor: 'middle', color: twoToneInk()});
  const wr = root.append('g'), words = p.words, wsize = 80;
  const w0 = text(wr, 0, 0, words[0], {...GROT, size: wsize, anchor: 'middle', color: twoToneInk()});
  const w1 = text(wr, 0, 0, words[1], {...GROT, size: wsize, anchor: 'middle', color: twoToneGold()});
  const strike = path(wr, 'M-200 -26 L200 -26', {stroke: C.red, sw: 12});
  const bx = 250, tx = 255;
  return {seek(t) {
    const u = t - b, out = ease(leave(t, life, .22)), vis = (life ? 1 - out : 1) * clamp(u / FR(2) + 1);
    root.attr('opacity', vis.toFixed(3)).attr('transform', `translate(${p.x} ${p.y}) scale(${p.scale}) translate(0 ${(out * 30).toFixed(1)})`);
    place(clock, cx, cy, mix(.8, 1, POP(sp(u, 0, 6))) * clamp(sp(u, 0, 3) * 4, 0, 1));
    // the sweep: hour hand 9 -> 5 clockwise through 12 (8 hours = 240 deg), minute hand spins 4 turns, both on a bell-curve ease
    const q = MAIN(span(u, .25, p.sweep)), turns = ((p.to - p.from + 12) % 12) || 12;
    hour.attr('transform', `rotate(${hourDeg(p.from) + q * turns * 30})`); minute.attr('transform', `rotate(${q * turns * 360 * .5})`);
    // briefcase slides in from the right with the sweep
    const sq = RISE(span(u, .5, .45));
    place(tile, bx + (1 - sq) * 340, cy - 70 + 0, mix(.9, 1, sq) * clamp(sq * 5, 0, 1), 0); tile.attr('opacity', clamp(sq * 3));
    // label lands as the hands settle
    const lq = POP(span(u, .25 + p.sweep - .1, FR(6)), 1.5);
    place(lab, tx + 0, cy + 118, lq).attr('opacity', lq > 0 ? 1 : 0);
    // word row: CREATOR, struck at 1.4 s, JOB in its place
    const wq = RISE(span(u, .3, FR(8))), sk = MAIN(span(u, 1.45, FR(5))), sw = ease(span(u, 1.95, FR(4)));
    wr.attr('transform', `translate(${tx - 0} ${cy + 232})`).attr('opacity', wq);
    w0.attr('opacity', 1 - sw); w1.attr('opacity', sw).attr('transform', `translate(0 ${((1 - POP(span(u, 1.95, FR(5)), 1.4)) * 24).toFixed(1)})`);
    strike.attr('d', `M-175 -26 L${mix(-175, 175, sk)} -26`).attr('opacity', sk > 0 ? 1 - sw : 0);
  }};
}
