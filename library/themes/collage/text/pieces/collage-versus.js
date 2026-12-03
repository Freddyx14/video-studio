import {stage} from '../../kit.js';
import {C, sheet, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, hash, tornPath, paperDefs} from './_fx.js';
import {grain} from './_collage.js';

// VERSUS, collage CUTAWAY (full frame, hides the speaker): two torn paper cards fly in from the left and right and slam together (hard overshoot, a little
// table shake), then a jagged tomato burst with VS in ransom-note scraps pops in the middle. Each card carries one ransom-note word or phrase.
// Props: left, right (words, max two lines each), life, seed.
export const meta = {duration: 3.6, live: true};
export const defaults = {left: 'Before', right: 'After'};

function rows(str, seed, wMax, sMax) {
  const ws = String(str).split(/\s+/).filter(Boolean); let plans = [planWord(ws.join(' '), {seed, rotMax: 6})];
  if (ws.length > 1 && wMax / plans[0].w100 * 100 < sMax * .75) { const k = Math.ceil(ws.length / 2); plans = [ws.slice(0, k).join(' '), ws.slice(k).join(' ')].map((r, i) => planWord(r, {seed: seed + i * 61, rotMax: 6})); }
  return {plans, size: Math.min(sMax, ...plans.map(p => wMax / p.w100 * 100))};
}

export function mount(el, props = defaults) {
  const st = stage(el, {field: 'paper'}), W = st.W, H = st.H, pp = paperDefs(st); grain(st);
  const L = String(props.left ?? defaults.left), R = String(props.right ?? defaults.right), seed = props.seed ?? seedOf(L + R), cy = 930;
  const mk = (str, fill, tx, tilt, sd) => {
    const g = st.root.append('g'); sheet(st, g, 500, 800, {fill, torn: 'tblr', seed: sd, lift: 2});
    const {plans, size} = rows(str, sd, 400, 130), pitch = size * 1.35, ws = plans.map((p, i) => makeWord(st, g, p, size, {x: 0, y: -255 + (i - (plans.length - 1) / 2) * pitch, rot: (i ? 2 : -2), len: 5}));
    return {g, ws, tx, tilt};
  };
  const left = mk(L, C.sun, 290, -4, seed + 1), right = mk(R, C.pink, 790, 4, seed + 2);
  const burst = st.root.append('g'), pts = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = i % 2 ? 130 : 205 + (hash(i, seed) - .5) * 30; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const bd = 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z', bb = burst.append('g').attr('filter', pp.lift2);
  bb.append('path').attr('d', bd).attr('fill', C.card2).attr('stroke', C.card2).attr('stroke-width', 20).attr('stroke-linejoin', 'round'); bb.append('path').attr('d', bd).attr('fill', C.crimson); burst.append('path').attr('d', bd).attr('fill', pp.fibre).attr('opacity', .35);
  const vp = planWord('VS', {seed: seed + 5, rotMax: 8, avoid: ['teal', 'deep']}), vs = makeWord(st, burst, vp, 150, {x: 0, y: 0, rot: -4, len: 6});
  const outF = props.life ? Math.round((props.life - .8) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), a = spring(fr, 1, 6), ex = outF != null && fr > outF ? (fr - outF) / FPS : 0, f = ex ? fall(ex, .4) : {dx: 0, dy: 0, r: 0, op: 1};
    const sk = fr >= 6 && fr < 13 ? (13 - fr) / 7 : 0, sx = (hash(fr, seed) - .5) * 22 * sk, sy = (hash(fr, seed + 1) - .5) * 22 * sk;
    [[left, -1], [right, 1]].forEach(([c, dir]) => {
      if (!a) { c.g.attr('display', 'none'); return; }
      put(c.g, c.tx + dir * ((a.u < 1 ? (1 - a.u) * 900 : 0) + a.e * 120) + f.dx * dir * 1.5 + sx, cy + f.dy + sy, c.tilt + a.e * 6 * dir + f.r * dir, 1, f.op);
      c.ws.forEach(w => w.seek(fr, 4, {step: 1}));
    });
    const b = spring(fr, 6, 6);
    b ? put(burst, W / 2 + f.dx * .5 + sx, cy + f.dy + sy, -6 + b.e * 25 + f.r, (b.u < 1 ? .2 + .8 * b.u : 1) + b.e * .55, f.op) : burst.attr('display', 'none');
    vs.seek(fr, 8, {step: 1});
  }};
}
