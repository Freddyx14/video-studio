import {C, F, M, stage, fieldOf, tone, halftone, runs, clamp, span, POP, gridLines} from '../../kit.js';
import {mono, monoW, underline, blink, burst, pop, wob} from './_np.js';

// The words ARE the picture. A sequence of `steps`, each replacing the one before on its `at`: one to three giant lines
// on a flat field (or straight on the footage) that can flip with every step, halftone blots and a mono feed header.
// Each step lands with its own springy move:
//   slam  the block stamps down from far too big, tilted
//   roll  the words pop up one after another
//   track the lines are thrown in from alternate sides
//   letters  letter by letter, each dropping and bouncing
//   cut   it is simply there, with a jolt
// A line may carry `swipe: true` (a red marker scribbles under it) and *marks* for the italic accent.
// Made for "behind": "person". A header (left / right) follows the field's ink.
// Props: steps [{at, field (wine|ink|paper|stone|blush|crimson|none), y (top), gap, enter, lines [{text, face
// (serif = heavy|italic = italic serif|didone = black|sans = black), color, max (px), width (measure, px), swipe, caps}]}], left, right, headY, x, width.
export const meta = {duration: 2, live: true};
export const defaults = {left: 'signal feed', right: 'LIVE', headY: 262, x: M, width: 936,
  steps: [{at: 0, field: 'crimson', y: 320, enter: 'slam', lines: [{text: 'Nobody', face: 'serif', max: 330}]},
          {at: .55, field: 'paper', y: 320, enter: 'letters', lines: [{text: 'EDITED', face: 'sans', max: 310}]},
          {at: 1.1, field: 'ink', y: 320, enter: 'roll', lines: [{text: 'Nobody edited', face: 'serif', max: 150}, {text: '*this one.*', face: 'serif', max: 210, swipe: true}]}]};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), X = props.x ?? M, W = props.width ?? 936, steps = (props.steps ?? []).slice().sort((a, b) => a.at - b.at), hy = props.headY ?? 262;
  const FACES = {serif: [F.grot, 800, -.035], italic: [F.italic, 400, 0], didone: [F.grot, 900, -.02], sans: [F.grot, 900, -.04]};
  const GROUNDS = {crimson: {bg: C.crimson, fg: C.card, accent: C.ink, dot: C.wine, dark: true}, none: {bg: null, fg: C.ink, accent: C.crimson}};
  const groups = steps.map((s, k) => {
    const f = GROUNDS[s.field] ?? fieldOf(s.field), g = st.root.append('g').attr('opacity', 0), mk = s.field === 'crimson' ? C.ink : C.crimson;
    if (f.bg) g.append('rect').attr('width', 1080).attr('height', 1920).attr('fill', f.bg);
    if (f.bg && props.grid) gridLines(g, {color: f.fg, ...(props.grid === true ? {} : props.grid)});
    let blot = null; if (f.bg) { blot = g.append('g'); halftone(st, blot, {x: 600, y: 1450, w: 520, h: 500, color: f.dot ?? (f.dark ? C.night : C.crimson), cell: 30, opacity: .85, seed: k}); }
    const head = g.append('g'); if (!f.bg) head.attr('filter', st.url('halo'));
    if (props.left) mono(head, X, hy, `// ${String(props.left).toLowerCase()}`, {size: 30, weight: 700, color: f.fg});
    let dot = null; if (props.right) { const r = String(props.right).toUpperCase(); mono(head, X + W, hy, r, {size: 30, weight: 700, color: f.fg, anchor: 'end'}); dot = head.append('circle').attr('cx', X + W - monoW(r, 30, 700) - 26).attr('cy', hy - 10).attr('r', 9).attr('fill', f.dark ? f.fg : C.crimson); }
    const block = g.append('g'); if (!f.bg) block.attr('filter', st.url('halo'));
    let y = s.y ?? hy + 58; const rows = [];
    (s.lines ?? []).forEach((ln, i) => {
      const [font, weight, track] = FACES[ln.face] ?? FACES.serif, str = ln.caps ? String(ln.text).toUpperCase() : String(ln.text), col = ln.color ? tone(ln.color) : f.fg;
      const outer = block.append('g');
      // words (or letters) set one by one so they can spring in on their own; measured in the page at 100 px, then scaled to the width
      const tokens = []; for (const r of runs(str)) for (const part of r.text.split(s.enter === 'letters' ? /(?=.)/ : /(\s+)/)) if (part) tokens.push({text: part, italic: r.italic});
      const set = (tk, size) => { const it = tk.italic || ln.face === 'italic'; return outer.append('text').style('font', `${it ? 400 : weight} ${tk.italic ? size * 1.12 : size}px ${it ? F.italic : font}`).style('letter-spacing', `${it ? 0 : track}em`).style('white-space', 'pre').text(tk.text); };
      const w100 = tokens.map(tk => { const n = set(tk, 100), v = n.node().getComputedTextLength(); n.remove(); return v; }), total = w100.reduce((a, b) => a + b, 0) || 100;
      const size = Math.min(ln.max ?? 400, 100 * (ln.width ?? W) / total), w = total * size / 100, base = y + size * .8;
      let cx = X; const words = []; tokens.forEach((tk, j) => { const ww = w100[j] * size / 100; if (tk.text.trim()) { const wg = outer.append('g'), n = set(tk, size).attr('x', cx).attr('y', base).attr('fill', tk.italic ? (f.bg ? f.accent : C.crimson) : col); wg.node().appendChild(n.node()); words.push({g: wg, cx: cx + ww / 2, cy: base - size * .35, j: words.length}); } cx += ww; });
      const sw = ln.swipe ? underline(outer, X, X + w, base + size * .3, {width: Math.max(10, size * .07), color: mk}) : null;
      rows.push({outer, words, w, base, size, sw, i, cx: X + w / 2, cy: base - size * .35}); y = base + size * (.14 + (s.gap ?? .2)) + (ln.swipe ? size * .2 : 0);
    });
    const last = rows.at(-1), sp = last ? burst(g, Math.min(990, X + last.w), last.base - last.size * .7, {r: 24, len: 46, width: 11, color: mk}) : null;
    const cy = last ? (rows[0].cy + last.cy) / 2 : 400;
    return {s, g, block, rows, blot, dot, sp, end: steps[k + 1]?.at ?? Infinity, cy};
  });
  return {seek(t) {
    for (const G of groups) {
      const on = t >= G.s.at && t < G.end, u = t - G.s.at, enter = G.s.enter ?? 'slam';
      G.g.attr('opacity', on ? 1 : 0); if (!on) continue;
      G.dot?.attr('opacity', blink(t)); G.blot?.attr('transform', `translate(${((1 - POP(span(u, 0, .4))) * 300 + wob(t, 0, 10)).toFixed(1)} 0)`);
      const jolt = enter === 'cut' ? Math.sin(u * 80) * 10 * (1 - span(u, 0, .2)) : 0;
      if (enter === 'slam') pop(G.block, 540, G.cy, clamp(.12 + span(u, 0, .34)), {from: 2.1, rot: -16, dy: 0, tilt: -2.5 + wob(t, 1, .5)});
      else G.block.attr('transform', `translate(${jolt.toFixed(1)} 0) rotate(${(-1.8 + wob(t, 1, .5)).toFixed(2)} 540 ${G.cy})`);
      for (const r of G.rows) {
        if (enter === 'track') pop(r.outer, r.cx, r.cy, span(u, r.i * .08, .4), {from: .8, rot: r.i % 2 ? 14 : -14, dx: r.i % 2 ? 900 : -900, dy: 0});
        for (const w of r.words) {
          if (enter === 'roll') pop(w.g, w.cx, w.cy, span(u, r.i * .1 + w.j * .08, .4), {from: .2, rot: w.j % 2 ? 18 : -18, dy: r.size * .6});
          if (enter === 'letters') pop(w.g, w.cx, w.cy, span(u, r.i * .08 + w.j * .035, .36), {from: .5, rot: w.j % 2 ? 24 : -24, dy: -r.size * .9});
        }
        r.sw?.draw(span(u, .18 + r.i * .08, .24));
      }
      G.sp?.set(span(u, .14, .4));
    }
  }};
}
