import {C} from '../../kit.js';
import {draw} from './_dense.js';
import {makeObject, circ, rrp, W} from './_obj.js';

// Fig. 4: a smartphone as a printed illustration. Cream outline drawn on, flat cream frame with wine hairline shading on its shaded edge, an ink screen with cream
// hairline glare, ONE gold spot (the heart), two notification cards that slide in and a typing bubble; then figure label, caption and two leaders.
const BODY = rrp(-150, -310, 300, 620, 56), SCREEN = rrp(-130, -290, 260, 580, 42);
const HEART = 'M0 26C-56 -14-46 -62-22 -62C-9 -62 0 -53 0 -44C0 -53 9 -62 22 -62C46 -62 56 -14 0 26Z';
const o = makeObject({
  dur: 4.2, cy: 880, tilt: -7, lift: {x: 0, y: -10},
  notes: {fig: 'FIG. 4', caption: 'A small, glowing alert.', leaders: [{p: [0, -120], to: [-300, -200], side: 'l', text: 'HEART'}, {p: [100, 60], to: [300, 60], side: 'r', text: 'ALERT'}]},
  clips: {body: [BODY], screen: [SCREEN]},
  items: () => [
    {k: 'f', d: rrp(-160, -170, 12, 64, 5), c: C.stone, a: 1.2, b: 1.7}, {k: 'f', d: rrp(-160, -90, 12, 64, 5), c: C.stone, a: 1.25, b: 1.75}, {k: 'f', d: rrp(148, -140, 12, 100, 5), c: C.stone, a: 1.3, b: 1.8},
    {k: 'f', d: BODY, c: C.surface, a: 1.2, b: 1.8},
    {k: 'f', d: rrp(96, -310, 54, 620, 56), c: C.stone, a: 1.5, b: 2.0, clip: 'body'},
    {k: 'f', d: SCREEN, c: C.ink, a: 1.4, b: 1.9},
    {k: 'f', d: rrp(-44, -272, 88, 26, 13), c: C.deep, a: 1.6, b: 2.0},
    {k: 'f', d: rrp(-48, 268, 96, 7, 3.5), c: C.surface, a: 2.5, b: 2.9, nr: true},
    {k: 'h', d: rrp(96, -310, 54, 620, 56), c: C.wine, a: 1.9, b: 2.5, gap: 7, clip: 'body'},
    {k: 'h', d: 'M-130 -290H40L-130 40Z', c: C.surface, a: 2.1, b: 2.7, gap: 10, op: .28, clip: 'screen'},
    // outline
    {k: 'l', d: rrp(-160, -170, 12, 64, 5), a: .1, b: .6}, {k: 'l', d: rrp(148, -140, 12, 100, 5), a: .2, b: .7},
    {k: 'l', d: BODY, a: .15, b: 1.2},
    {k: 'l', d: SCREEN, c: C.ink, a: .55, b: 1.4},
    {k: 'l', d: rrp(-44, -272, 88, 26, 13), a: .9, b: 1.4, op: .7},
    {k: 'l', d: circ(0, -120, 74), a: 1.9, b: 2.3, op: .45},
    {k: 'x', init: g => {
      const arc = g.append('path').attr('d', 'M0 -194A74 74 0 1 1 -.01 -194').attr('fill', 'none').attr('stroke', C.surface).attr('stroke-width', W).attr('stroke-linecap', 'round');
      const hh = g.append('path').attr('d', HEART).attr('fill', C.accent);
      return t => { const q = Math.max(0, Math.min(1, (t - 2.0) / .8)), qq = q * q * (3 - 2 * q); draw(arc, qq * .78, 470); arc.attr('opacity', q > 0 ? 1 : 0);
        const pop = t > 2.2 ? 1 + .06 * Math.sin((t - 2.2) * 5) * Math.min(1, t - 2.2) : 0, s = .82 * Math.max(0, Math.min(1, (t - 2.15) / .35)) * (t > 2.2 ? pop : 1); hh.attr('transform', `translate(0 -122) scale(${s.toFixed(3)})`); };
    }},
    ...[[8, 2.3], [96, 2.55]].flatMap(([y, a], i) => [
      {k: 'f', d: rrp(-108, y, 216, 74, 24), c: C.surface, a, b: a + .45},
      {k: 'f', d: circ(-70, y + 37, 20), c: i ? C.wine : C.stone, a: a + .1, b: a + .55},
      {k: 'f', d: rrp(-38, y + 20, 100, 11, 5.5), c: C.wine, a: a + .15, b: a + .6, nr: true},
      {k: 'f', d: rrp(-38, y + 42, 66, 10, 5), c: C.muted, a: a + .2, b: a + .65, nr: true},
    ]),
    {k: 'f', d: rrp(-30, 196, 140, 52, 26), c: C.stone, a: 2.8, b: 3.1},
    {k: 'x', init: g => { const dots = [0, 1, 2].map(i => g.append('circle').attr('cx', 18 + i * 22).attr('cy', 222).attr('fill', C.wine));
      return t => dots.forEach((d, i) => d.attr('r', (t > 2.9 ? 6 + 2.5 * Math.max(0, Math.sin((t - 2.9) * 7 - i * .9)) : 0).toFixed(2))); }},
    {k: 'x', init: g => {
      const hs = [0, 1].map(i => ({n: g.append('path').attr('d', HEART).attr('fill', 'none').attr('stroke', C.surface).attr('stroke-width', 8), i}));
      return t => hs.forEach(({n, i}) => { const q = ((Math.max(0, t - 2.6 - i * .4) * .55) % 1), on = t > 2.6 + i * .4 ? Math.sin(q * Math.PI) ** .7 : 0;
        n.attr('transform', `translate(${(190 + i * 22 + Math.sin(q * 5 + i) * 12).toFixed(1)} ${(-150 - q * 190 - i * 30).toFixed(1)}) scale(${(.34 * on).toFixed(3)})`).attr('opacity', on.toFixed(3)); });
    }},
  ],
});
export const {meta, defaults, mount} = o;
