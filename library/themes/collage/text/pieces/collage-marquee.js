import {stage} from '../../kit.js';
import {C, strip, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, paperDefs, tornPath, hash} from './_fx.js';

// MARQUEE, collage (OVERLAY under the speaker's chin, y 1480-1580, see-through elsewhere): a kraft paper ribbon bounces up from below, then a loop
// of ransom-note words separated by little paper stars scrolls left at a steady speed (stepped at 12 fps), clipped to the ribbon.
// The ribbon is shaken off at life.
// Props: words (array, or a string split on | or ,), y (centre, default 1530), speed (px/s, default 170), size (letter size, 76), life, seed.
export const meta = {duration: 4, live: true};
export const defaults = {words: ['Follow', 'for', 'more', 'tips'], y: 1530, speed: 170, size: 76};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), pp = paperDefs(st), y = props.y ?? 1530, size = Math.max(40, props.size ?? 76), speed = props.speed ?? 170, seed = props.seed ?? 11;
  const raw = props.words ?? defaults.words, words = (Array.isArray(raw) ? raw : String(raw).split(/[|,]/)).map(s => String(s).trim()).filter(Boolean);
  const H = 128, outer = st.root.append('g'), sB = strip(st, outer, ' ', {size: 10, minW: 940, fill: C.clay, seed: seed + 1, padY: H - 12.5, lift: 2});
  const cid = st.uid('mq'); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', -462).attr('y', -H / 2 - 4).attr('width', 924).attr('height', H + 8);
  const clipG = outer.append('g').attr('clip-path', `url(#${cid})`), track = clipG.append('g');
  const plans = words.map((wd, i) => planWord(wd, {seed: seedOf(wd, i + seed), avoid: ['kraft', 'sand', 'news', 'teal', 'deep']}));
  const GAP = 150; let cur = 0; const pos = plans.map(p => { const w = p.w100 * size / 100, x = cur + w / 2; cur += w + GAP; return {x, w}; }), L = cur, copies = Math.max(2, Math.ceil(940 / L) + 1), made = [];
  for (let c = 0; c < copies; c++) plans.forEach((p, i) => {
    made.push(makeWord(st, track, p, size, {x: c * L + pos[i].x, y: 0, len: 5}));
    const sx = c * L + pos[i].x + pos[i].w / 2 + GAP / 2, s = track.append('g').attr('transform', `translate(${sx.toFixed(1)} 0)`), pts = [...Array(10)].map((_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, r = (k % 2 ? 12 : 27); return [Math.cos(a) * r, Math.sin(a) * r]; });
    s.append('path').attr('d', 'M' + pts.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z').attr('fill', i % 2 ? C.crimson : C.sun).attr('stroke', C.card).attr('stroke-width', 3);
  });
  const life = props.life ?? meta.duration, outF = Math.round((life - .8) * FPS);
  return {seek(t) {
    const fr = frame(t), a = spring(fr, 1, 6), tt = (fr - outF) / FPS, f = tt > 0 ? fall(tt, .44) : {dx: 0, dy: 0, r: 0, op: 1};
    if (!a || f.op <= .01) { outer.attr('display', 'none'); return; }
    const dy = a.e * 60 + (a.u < 1 ? Math.pow(1 - a.u, 3) * 330 : 0);
    put(outer, 540 + f.dx, y + dy + f.dy, a.e * -3 + f.r, 1, f.op);
    const off = (fr / FPS * speed) % L; track.attr('transform', `translate(${(-460 - off).toFixed(1)} 0)`);
    made.forEach(m => m.seek(fr + 1000, 0, {}));
  }};
}
