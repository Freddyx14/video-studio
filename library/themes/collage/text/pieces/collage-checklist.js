import {stage} from '../../kit.js';
import {C, F, sheet, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, hash, tapeStrip} from './_fx.js';
import {grain} from './_collage.js';

// CHECKLIST, collage CUTAWAY (full frame, hides the speaker): a torn lined notepad sheet with a tomato header slaps down, then 3-5 items are written on in
// ransom-note scraps one after another and each gets a hand-drawn tomato tick that pops with an elastic overshoot.
// Props: items [..] (3-5), title (ransom word on the header, default 'TO DO'), life, seed.
export const meta = {duration: 4.6, live: true};
export const defaults = {title: 'TO DO', items: ['First thing', 'Second thing', 'Third thing']};

export function mount(el, props = defaults) {
  const st = stage(el, {field: 'paper'}), W = st.W, H = st.H; grain(st);
  const items = [].concat(props.items ?? defaults.items).slice(0, 5), n = items.length, seed = props.seed ?? seedOf(items.join()), cy = 940, SW = 860, SH = 1300, y0 = -190, pitch = Math.min(230, 880 / n);
  const pad = st.root.append('g'); sheet(st, pad, SW, SH, {fill: C.card, torn: 'tblr', seed: seed + 3, lift: 2});
  for (let k = 0; k < 8; k++) pad.append('line').attr('x1', -SW / 2 + 40).attr('x2', SW / 2 - 40).attr('y1', -230 + k * 110).attr('y2', -230 + k * 110).attr('stroke', C.sky).attr('stroke-opacity', .28).attr('stroke-width', 3);
  pad.append('line').attr('x1', -SW / 2 + 130).attr('x2', -SW / 2 + 130).attr('y1', -SH / 2 + 20).attr('y2', SH / 2 - 20).attr('stroke', C.crimson).attr('stroke-opacity', .5).attr('stroke-width', 4);
  const head = pad.append('g'); sheet(st, head, SW - 80, 170, {fill: C.crimson, torn: 'tb', seed: seed + 8, lift: 1}).attr('transform', `translate(0 ${-SH / 2 + 130})`);
  const tp = planWord(String(props.title ?? defaults.title), {seed: seed + 9, rotMax: 5, avoid: ['teal', 'deep']}), title = makeWord(st, pad, tp, Math.min(120, 600 / tp.w100 * 100), {x: 0, y: -SH / 2 + 130, rot: -2, len: 5});
  const rows = items.map((s, i) => {
    const y = y0 + i * pitch + 40, p = planWord(String(s), {seed: seed + i * 7, rotMax: 6}), size = Math.min(100, 500 / p.w100 * 100, pitch * .5), w = makeWord(st, pad, p, size, {x: 120, y, len: 5});
    const box = pad.append('rect').attr('x', -SW / 2 + 190).attr('y', y - 50).attr('width', 100).attr('height', 100).attr('rx', 10).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 7).attr('transform', `rotate(${((hash(i, seed) - .5) * 6).toFixed(1)} ${-SW / 2 + 240} ${y})`);
    const tick = pad.append('path').attr('d', 'M-34 4L-8 34L44 -44').attr('fill', 'none').attr('stroke', C.crimson).attr('stroke-width', 20).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
    return {w, box, tick, y, f0: 6 + i * 8};
  });
  const tape = tapeStrip(st, pad, 0, -SH / 2 + 4, 0, {w: 190, h: 46, fill: C.sun});
  const outF = props.life ? Math.round((props.life - .8) * FPS) : null;
  return {seek(t) {
    const fr = frame(t), a = spring(fr, 0, 7), ex = outF != null && fr > outF ? (fr - outF) / FPS : 0, f = ex ? fall(ex, .55) : {dx: 0, dy: 0, r: 0, op: 1};
    if (!a) { pad.attr('display', 'none'); return; }
    put(pad, W / 2 + f.dx, cy + f.dy + (a.u < 1 ? (1 - a.u) * 1300 : 0) + a.e * 90, -1.5 + a.e * 4 + f.r, 1, f.op);
    title.seek(fr, 3, {step: 1}); tape.seek(fr, 3);
    rows.forEach(r => {
      const bs = spring(fr, r.f0 - 1, 5); r.box.attr('display', bs ? null : 'none');
      r.w.seek(fr, r.f0, {step: 1});
      const k = spring(fr, r.f0 + 6, 5);
      if (!k) { r.tick.attr('display', 'none'); return; }
      const sc = (k.u < 1 ? .1 + .9 * k.u : 1) + k.e * .6;
      r.tick.attr('display', null).attr('transform', `translate(${-SW / 2 + 240} ${r.y}) rotate(${(k.e * 18).toFixed(1)}) scale(${sc.toFixed(3)})`);
    });
  }};
}
