import {C, F, M, stage, runs, brackets, clamp, span, glide, ease, gridLines, scanlines, tone} from '../../kit.js';
import {mono, box, flick, blink, clean, slug} from './_hud.js';

// The terminal at full volume: the words ARE the picture. A sequence of `steps`, each replacing the one before on its
// `at` (a hard screen switch): one to three giant lines in heavy grotesque or mono, *marked* words in lime mono
// capitals, on a night screen that can flip colour with every step (or no field: straight on the footage). Each step
// lands with its own move:
//   slam  the screen tears open from a bright line (CRT on)
//   roll  a scan line sweeps down and writes the lines
//   track horizontal slices of each line slide in from opposite sides and lock
//   letters  typed character by character behind a block cursor
//   cut   it is simply there, after one flicker
// A line may carry `swipe: true` (a segmented bar charges under it). Made for "behind": "person".
// Props: steps [{at, field (wine|ink|paper|stone|blush|crimson|none), y (top), gap, enter, lines [{text, face
// (serif|italic|didone|sans: heavy, mono, mono bold, heaviest), color, max (px), width, swipe, caps}]}], left, right, headY, x, width.
export const meta = {duration: 2, live: true};
export const defaults = {left: 'override', right: 'run 01', headY: 290, x: M, width: 936,
  steps: [{at: 0, field: 'paper', y: 330, enter: 'slam', lines: [{text: 'NOBODY', face: 'sans', max: 330}]},
          {at: .45, field: 'crimson', y: 330, enter: 'track', lines: [{text: 'EDITED', face: 'sans', max: 330}]},
          {at: .9, field: 'wine', y: 330, enter: 'letters', lines: [{text: 'Nobody edited', face: 'serif', max: 160}, {text: '*this one.*', face: 'serif', max: 180, swipe: true}]}]};

const FACES = {serif: [F.grot, 800], italic: [F.mono, 500], didone: [F.mono, 700], sans: [F.grot, 900]};
const lit = {bg: C.crimson, fg: C.night, accent: C.night};
const GROUNDS = {paper: {bg: C.night, fg: C.ink, accent: C.crimson}, stone: {bg: C.card, fg: C.ink, accent: C.crimson}, ink: {bg: C.maroon, fg: C.ink, accent: C.crimson}, maroon: {bg: C.maroon, fg: C.ink, accent: C.crimson},
  wine: {bg: C.blush, fg: C.ink, accent: C.crimson}, blush: lit, crimson: lit, none: {bg: null, fg: C.ink, accent: C.crimson}};
export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), X = props.x ?? M, W = props.width ?? 936, steps = (props.steps ?? []).slice().sort((a, b) => a.at - b.at), hy = props.headY ?? 290;
  const groups = steps.map((s, n) => {
    const f = GROUNDS[s.field] ?? GROUNDS.paper, g = st.root.append('g').attr('opacity', 0), screen = g.append('g');
    if (f.bg) { box(screen, 0, 0, 1080, 1920, {fill: f.bg}); gridLines(screen, {cell: props.grid?.cell ?? 90, color: f.accent, opacity: .07}); scanlines(screen, {color: f.fg, opacity: .04, step: 8}); }
    const head = screen.append('g'); box(head, X, hy, W, 3, {fill: f.accent});
    if (props.left) mono(head, X, hy - 22, `> ${slug(props.left)}`, {size: 30, color: f.fg, weight: 700});
    if (props.right) mono(head, X + W, hy - 22, `[ ${clean(props.right).toUpperCase()} ]`, {size: 28, color: f.accent, anchor: 'end', weight: 700});
    const block = screen.append('g'); if (!f.bg) { block.attr('filter', st.url('halo')); head.style('filter', `drop-shadow(0 0 8px ${C.night})`); }
    const top = s.y ?? hy + 40; let y = top; const rows = [];
    (s.lines ?? []).forEach((ln, i) => {
      const [font, weight] = FACES[ln.face] ?? FACES.serif, str = ln.caps ? String(ln.text).toUpperCase() : String(ln.text), col = ln.color && f.bg !== C.crimson ? tone(ln.color) : f.fg;
      const style = node => node.attr('x', 540).attr('text-anchor', 'middle').style('font', `${weight} 100px ${font}`).style('letter-spacing', '-.02em').style('white-space', 'pre');
      const spans = node => runs(str).map(r => ({r, full: r.italic ? r.text.toUpperCase() : r.text, n: node.append('tspan').text(r.italic ? r.text.toUpperCase() : r.text).style('font-family', r.italic ? F.mono : null).style('font-weight', r.italic ? 700 : null).attr('fill', r.italic ? f.accent : col)}));
      const probe = style(block.append('text')); spans(probe);
      const w100 = probe.node().getComputedTextLength() || 100, size = Math.min(ln.max ?? 400, 100 * ((ln.width ?? W) - 40) / w100), w = w100 * size / 100, base = y + size * .9; probe.remove();
      const slices = s.enter === 'track' ? 3 : 1, parts = Array.from({length: slices}, (_, k) => {
        const cid = st.uid('tk'); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', -600).attr('width', 2300).attr('y', base - size + k * size * 1.28 / slices).attr('height', size * 1.28 / slices + .6);
        const inner = block.append('g').attr('clip-path', `url(#${cid})`).append('g'), tx = style(inner.append('text')).attr('y', base).style('font', `${weight} ${size}px ${font}`);
        return {inner, tx, spans: spans(tx)}; });
      const cur = box(block, 0, base - size * .76, size * .34, size * .86, {fill: f.accent});
      const sw = ln.swipe ? Array.from({length: 18}, (_, k) => box(block, 540 - w / 2 + k * w / 18, base + size * .24, w / 18 - 7, Math.max(12, size * .09), {fill: f.accent})) : null;
      rows.push({parts, cur, sw, i, size, base, w, str}); y = base + size * (.28 + (s.gap ?? .1)) + (ln.swipe ? size * .2 : 0);
    });
    const cy = rows.length ? (rows[0].base - rows[0].size * .5 + rows.at(-1).base) / 2 : 500;
    const frame = brackets(screen, X - 10, top - 10, W + 20, y - top + 20, {len: 50, color: f.accent, width: 6});
    const beam = box(g, 0, 0, 1080, 8, {fill: f.bg === C.crimson ? C.night : C.crimson});
    return {s, g, screen, beam, frame, rows, cy, bottom: y, end: steps[n + 1]?.at ?? Infinity};
  });
  return {seek(t) {
    for (const G of groups) {
      const on = t >= G.s.at && t < G.end, u = t - G.s.at, enter = G.s.enter ?? 'slam';
      G.g.attr('opacity', on ? 1 : 0); if (!on) continue;
      const q = glide(span(u, 0, .16)), sy = enter === 'slam' ? Math.max(.006, q) : 1;
      G.screen.attr('transform', `translate(0 ${G.cy}) scale(1 ${sy.toFixed(4)}) translate(0 ${-G.cy})`).attr('opacity', enter === 'cut' ? flick(u, 0, .12) : 1);
      const sweep = enter === 'roll' ? span(u, 0, .34) : 1, sweepY = 220 + (G.bottom - 200) * sweep;
      G.beam.attr('y', enter === 'slam' ? G.cy - 4 : sweepY).attr('opacity', enter === 'slam' ? 1 - ease(span(u, .04, .14)) : enter === 'roll' && u > 0 && sweep < 1 ? 1 : 0);
      G.frame.g.attr('opacity', flick(u, .14));
      for (const r of G.rows) {
        const total = r.str.replace(/\*/g, '').length, typing = enter === 'letters', k = typing ? Math.round(clamp((u - r.i * .22) / Math.max(.12, total * .022)) * total) : total;
        r.parts.forEach((p, j) => {
          const a = enter === 'track' ? glide(span(u, r.i * .05 + j * .03, .2)) : 1;
          p.inner.attr('transform', `translate(${((j % 2 ? 1 : -1) * (1 - a) * 420).toFixed(1)} 0)`);
          if (typing) { let left = k; for (const sp of p.spans) { const c = Math.max(0, Math.min(sp.full.length, left)); left -= c; sp.n.text(sp.full.slice(0, c)); } p.tx.attr('text-anchor', 'start').attr('x', 540 - r.w / 2); }
          p.tx.attr('opacity', enter === 'roll' ? (r.base - r.size * .4 < sweepY ? 1 : 0) : 1);
        });
        if (typing) { const end = 540 - r.w / 2 + (k > 0 ? r.parts[0].tx.node().getComputedTextLength() : 0); r.cur.attr('x', end + 8).attr('opacity', u > r.i * .22 && k < total ? 1 : 0); } else r.cur.attr('opacity', 0);
        if (r.sw) { const c = Math.floor(span(u, .18 + r.i * .06, .34) * r.sw.length); r.sw.forEach((b, j) => b.attr('opacity', j < c ? (j === c - 1 && c < r.sw.length ? blink(t, 8) : 1) : 0)); }
      }
    }
  }};
}
