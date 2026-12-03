import {stage, clamp} from '../../kit.js';
import {C, F, paperDefs, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, hash, tapeStrip} from './_fx.js';
import {grain} from './_collage.js';

// PERCENT DONUT, collage CUTAWAY (full frame, hides the speaker): a kraft paper disc spins in, a torn tomato wedge made of a second paper piece
// fills round it up to the percent (overshooting, then settling), a cream paper hole in the middle carries the big ransom-note number.
// Props: value (0-100), label (ransom words under the disc), life, seed.
export const meta = {duration: 3.6, live: true};
export const defaults = {value: 72, label: 'of people', life: null};

const f1 = n => (+n).toFixed(1);
/** ragged pie outline of radius R from -90 deg to ang (deg); jitter by fixed 6-degree steps so frames stay stable */
function pie(R, seed, ang, center = true) {
  const pts = [], n = Math.max(1, Math.ceil(ang / 6));
  for (let k = 0; k <= n; k++) { const a = (-90 + Math.min(ang, k * 6)) * Math.PI / 180, r = R + (hash(k, seed) - .5) * 9; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return (center && ang < 359.9 ? 'M0 0L' : 'M') + pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
}

export function mount(el, props = defaults) {
  const st = stage(el, {field: 'paper'}), W = st.W, pp = paperDefs(st); grain(st);
  const val = clamp(Number(props.value ?? defaults.value), 0, 100), label = String(props.label ?? defaults.label), seed = props.seed ?? seedOf(label + val), cx = W / 2, cy = 830, R = 360;
  const disc = st.root.append('g'), body = disc.append('g').attr('filter', pp.lift2);
  body.append('path').attr('d', pie(R + 12, seed + 5, 360)).attr('fill', C.card2); body.append('path').attr('d', pie(R, seed, 360)).attr('fill', C.clay);
  disc.append('path').attr('d', pie(R, seed, 360)).attr('fill', pp.fibre).attr('opacity', .4);
  const wedge = disc.append('g'), wb = wedge.append('path').attr('fill', C.card2).attr('filter', pp.lift1), wf = wedge.append('path').attr('fill', C.crimson), wp = wedge.append('path').attr('fill', pp.fibre).attr('opacity', .4);
  const hole = disc.append('g').attr('filter', pp.lift2); hole.append('path').attr('d', pie(215 + 8, seed + 3, 360)).attr('fill', C.card2); hole.append('path').attr('d', pie(215, seed + 4, 360)).attr('fill', C.card);
  const plan = planWord(Math.round(val) + '%', {seed, rotMax: 6}), size = Math.min(200, 360 / plan.w100 * 100), num = makeWord(st, st.root, plan, size, {x: cx, y: cy, rot: -3, len: 6});
  const lp = planWord(label, {seed: seed + 8, rotMax: 6}), ls = Math.min(100, 800 / lp.w100 * 100), lab = makeWord(st, st.root, lp, ls, {x: cx, y: cy + R + 170, rot: 1.5, len: 5});
  const tp = tapeStrip(st, st.root, cx + R * .72, cy - R * .78, 38, {fill: C.sun, w: 150, h: 40});
  const outF = props.life ? Math.round((props.life - .8) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), a = spring(fr, 0, 8), ex = outF != null && fr > outF ? (fr - outF) / FPS : 0, f = ex ? fall(ex, .35) : {dx: 0, dy: 0, r: 0, op: 1};
    if (!a) { disc.attr('display', 'none'); return; }
    put(disc, cx + f.dx, cy + f.dy, -(a.u < 1 ? (1 - a.u) * 300 : 0) + a.e * 22 + f.r, (a.u < 1 ? .3 + .7 * a.u : 1) + a.e * .12, f.op);
    const b = spring(fr, 4, 10), ang = b ? clamp(val * 3.6 * (1 - b.e), 3, 360) : 0;
    wedge.attr('display', b ? null : 'none');
    if (b) { const d = pie(R, seed + 1, ang); wf.attr('d', d); wp.attr('d', d); wb.attr('d', pie(R + 9, seed + 2, ang)); }
    num.seek(fr, 9, {step: 1, outF}); lab.seek(fr, 13, {step: 1, outF}); tp.seek(fr, 8, outF);
  }};
}
