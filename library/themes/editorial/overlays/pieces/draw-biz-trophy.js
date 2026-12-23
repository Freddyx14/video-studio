import {rig, C, FINE, ell, rrect, poly} from './_biz.js';

// Editorial plate "Fig. 5": an ink plinth with a cream name plate, stone stem and handles, and the one gold spot: the cup, hatched on its shade
// side, with an ink star and engraved laurel. Draws base-up; leader from the star to its label; italic caption.
export const meta = {duration: 4.0, live: true};
export const defaults = {dur: 4.0};

export function mount(el, props = defaults) {
  const R = rig(el, props, defaults, {cy: 952, scale: 1.1}), {g, P, H} = R;
  const BODY = 'M-165 -255C-165 -120 -110 -30 -44 -8L44 -8C110 -30 165 -120 165 -255Z', STEM = 'M-28 -10C-28 40-56 76-76 110L76 110C56 76 28 40 28 -10Z';

  P(g, rrect(-190, 152, 380, 92, 26), {fill: C.ink, a: 0, b: .6, fa: .55, fb: .95});
  H(g, rrect(-190, 152, 380, 92, 26), [90, 152, 190, 244], {a: .9, b: 1.4, gap: 9, sop: .3});
  P(g, 'M-170 200Q-130 172-80 194T30 192', {stroke: C.surface, sw: FINE, a: .6, b: 1.2, sop: .35, off: null});
  P(g, rrect(-90, 178, 180, 46, 14), {fill: C.surface, a: .5, b: 1.0, fa: .95, fb: 1.3});
  P(g, 'M-62 193H62M-42 208H42', {stroke: C.ink, sw: FINE, a: 1.1, b: 1.6, off: null});
  P(g, rrect(-150, 108, 300, 46, 18), {fill: C.stone, a: .4, b: .95, fa: .9, fb: 1.3});
  let beads = ''; for (let i = 0; i < 11; i++) beads += `M${-120 + i * 24} 132h.1`;
  P(g, beads, {stroke: C.ink, sw: 5, a: 1.0, b: 1.5, sop: .6, off: null});
  const HD = 'M-160 -222C-290 -235 -300 -85 -104 -52L-112 -86C-226 -108 -222 -186 -156 -184Z';
  P(g, HD, {fill: C.stone, a: .9, b: 1.45, fa: 1.4, fb: 1.8});
  const hm = g.append('g').attr('transform', 'scale(-1 1)'); P(hm, HD, {fill: C.stone, a: .95, b: 1.5, fa: 1.45, fb: 1.85});
  P(g, STEM, {fill: C.stone, a: .75, b: 1.3, fa: 1.25, fb: 1.6});
  H(g, STEM, [0, -10, 76, 110], {a: 1.4, b: 1.9, gap: 8, col: C.ink, sop: .5});
  P(g, ell(0, 50, 56, 22), {fill: C.stone, a: 1.0, b: 1.5, fa: 1.5, fb: 1.85});
  P(g, BODY, {fill: C.accent, a: 1.0, b: 1.7, fa: 1.6, fb: 2.1});
  H(g, BODY, [40, -255, 168, 0], {a: 1.9, b: 2.5, gap: 8, col: C.ink, sop: .55});
  P(g, ell(0, -255, 165, 36), {fill: C.ink, a: 1.4, b: 1.9, fa: 1.85, fb: 2.2});
  P(g, ell(0, -255, 146, 28), {stroke: C.surface, sw: FINE, a: 1.7, b: 2.1, sop: .6, off: null});
  P(g, 'M-158 -196Q0 -158 158 -196M-136 -102Q0 -68 136 -102', {stroke: C.ink, sw: FINE, a: 1.9, b: 2.5, sop: .8, off: null});
  const sprig = (s, a0) => { let stem = `M${s * 62} -108Q${s * 98} -150 ${s * 66} -200`, lv = ''; for (let i = 0; i < 5; i++) { const q = .18 + i * .18, x = (1 - q) ** 2 * s * 62 + 2 * q * (1 - q) * s * 98 + q * q * s * 66, y = (1 - q) ** 2 * -108 + 2 * q * (1 - q) * -150 + q * q * -200;
      lv += `M${x.toFixed(1)} ${y.toFixed(1)}q${s * 18} -3 ${s * 22} -15q${-s * 16} 2 ${-s * 22} 15`; } P(g, stem + lv, {stroke: C.ink, sw: FINE, a: a0, b: a0 + .55, off: null}); };
  sprig(-1, 2.0); sprig(1, 2.05);
  const star = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 19 : 46, a = -Math.PI / 2 + i * Math.PI / 5; star.push([r * Math.cos(a), -150 + r * Math.sin(a)]); }
  P(g, poly(star), {fill: C.ink, a: 1.85, b: 2.25, fa: 2.2, fb: 2.5});
  R.annotate({fig: 'Fig. 5 — El logro', cap: 'para esto era el trabajo', dot: [22, -170], via: [[70, -332], [150, -332]], lab: 'Estrella fundida', bottom: 244});

  return {seek(t) { R.frame(t); }};
}
