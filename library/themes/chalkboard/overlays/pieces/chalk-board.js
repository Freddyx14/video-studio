import {C, F, chalkStage as stage, slate, node, write, chalkMeasure as measure, chalkStroke as stroke, wavy, tick, wipe, chalk, clamp, span, glide, fade, leave, hash, smooth, mushrooms} from '../../kit.js';

// The blackboard itself: chalk writing that goes on as it is said, numbers that count while they are written, a word
// struck out, ticks, and two maths drawings. Without `box` it fills the frame (a cutaway); with `box` it is a small
// framed slate over the footage (keep it off the face) and everything is laid out inside the box.
//   box        {x, y, w, h}: a framed slate there instead of the whole frame
//   lines      [{text, x, y, size, color, at, dur, anchor, rotate, font ('loud'), underline, strikeAt, strikeColor,
//                count: {from, to, prefix, suffix, dur}}]   x, y in frame pixels; y is the middle of the line
//   ticks      [{x, y, size, at, color}]
//   mushrooms  true: faint chalk mushrooms doodled in the corners of a full board
//   scribbles  true: faint formulae in the corners, as if left from an earlier lesson
//   zeta       {x, y, w, h, at}: the critical strip: axes, the line Re(s) = 1/2 and the zeros landing on it
//   drawings   [{type: 'primes' | 'spiral', x, y, w, h, at, dur, color, label}]: the prime staircase with x / ln x; zeta on the
//                critical line traced in the complex plane (it passes through 0 at every zero)
//   chart      {x, y, w, h, at, dur, points: [{label, value, note}], color}: a chalk line chart through the points
export const meta = {duration: 3, live: true};
export const defaults = {
  box: null, seed: 2, scribbles: false, mushrooms: false, zeta: null, chart: null, ticks: [], drawings: [],
  lines: [{text: 'Q.E.D.', x: 540, y: 800, size: 220, color: 'white', at: 0}],
};

const SCRIBBLES = ['∑ 1/n² = π²/6', 'e^{iπ} + 1 = 0', 'π(x) ~ x / ln x', '∫ e^{-x²} dx = √π', 'p ≡ 1 (mod 4)', 'ζ(2) = π²/6', 'a² + b² = c²', 'lim n→∞'];

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {board: !p.box, seed: p.seed}), root = st.root;
  if (p.box) slate(root, st, p.box.x, p.box.y, p.box.w, p.box.h, {seed: p.seed, frame: 14, r: 6});
  const area = p.box ?? {x: 0, y: 0, w: 1080, h: 1920};
  if (!p.box && p.mushrooms) mushrooms(root, st, p.seed);
  if (p.scribbles) SCRIBBLES.forEach((s, i) => {
    const x = area.x + 60 + hash(i, p.seed) * (area.w - 420), y = area.y + (i % 2 ? 250 : area.h - 620) + hash(i, p.seed + 2) * 300 + Math.floor(i / 2) * 20;
    node(root, 'g', {opacity: .13}).appendChild(write(root, st, x, y, s, {size: 54, weight: 500, rotate: (hash(i, p.seed + 4) - .5) * 10}));
  });
  const seekers = [];

  if (p.zeta) {                                            // the critical strip
    const z = p.zeta, at = z.at ?? 0, ox = z.x + z.w * .3, oy = z.y + z.h * .86, half = z.x + z.w * .58;
    const ax = stroke(root, st, `M${z.x} ${oy}L${z.x + z.w / 2} ${oy + 3}L${z.x + z.w} ${oy - 2}`, {width: 6}), ay = stroke(root, st, `M${ox} ${z.y + z.h}L${ox + 3} ${z.y + z.h / 2}L${ox - 2} ${z.y}`, {width: 6});
    const crit = stroke(root, st, `M${half} ${z.y + z.h}L${half + 2} ${z.y + z.h / 2}L${half} ${z.y}`, {color: 'yellow', width: 8});
    crit.path.setAttribute('stroke-dasharray', '26 20'); const label = write(root, st, half + 30, z.y + 40, 'Re(s) = ½', {size: z.label ?? 76, color: 'yellow', anchor: 'start'});
    const im = [14.13, 21.02, 25.01, 30.42, 32.94, 37.59, 40.92, 43.33, 48.01, 49.77].map(v => oy - (v / 52) * (oy - z.y));   // the first zeros (their imaginary parts)
    const dots = im.map(y => node(root, 'circle', {cx: half, cy: y, r: 13, fill: C.chalk, filter: st.rough}));
    seekers.push(t => {
      ax.set(glide(span(t, at, .3))); ay.set(glide(span(t, at + .1, .3)));
      crit.path.setAttribute('opacity', fade(t, at + .35, .25)); label.setAttribute('opacity', fade(t, at + .5, .2));
      dots.forEach((d, i) => { const q = clamp((t - at - .6 - i * .09) / .14); d.setAttribute('r', 13 * (q < 1 ? 1.6 * q : 1)); d.setAttribute('opacity', q > 0 ? 1 : 0); });
    });
  }

  if (p.chart) {                                           // a line climbing through the points
    const c = p.chart, at = c.at ?? 0, dur = c.dur ?? 1.2, max = Math.max(...c.points.map(d => d.value)) * 1.12, n = c.points.length;
    const px = i => c.x + 40 + (c.w - 80) * i / Math.max(1, n - 1), py = v => c.y + c.h - (v / max) * c.h;
    const ax = stroke(root, st, `M${c.x} ${c.y}L${c.x} ${c.y + c.h}L${c.x + c.w} ${c.y + c.h}`, {width: 6});
    const pts = c.points.map((d, i) => [px(i), py(d.value)]), line = stroke(root, st, smooth(pts), {color: c.color ?? 'yellow', width: 11});
    const marks = c.points.map((d, i) => {
      const g = node(root, 'g'), [x, y] = pts[i], right = i === n - 1;
      node(g, 'circle', {cx: x, cy: y, r: 16, fill: chalk(c.color ?? 'yellow'), filter: st.rough});
      if (d.note) write(g, st, right ? x - 10 : x + 26, y - (c.note ?? 92) * .7, d.note, {size: c.note ?? 92, color: right ? 'yellow' : 'white', anchor: right ? 'end' : 'start'});
      write(g, st, x, c.y + c.h + (c.label ?? 54), d.label, {size: c.label ?? 54, color: C.dust, anchor: i === 0 ? 'start' : right ? 'end' : 'middle', weight: 500});
      return g;
    });
    seekers.push(t => {
      ax.set(glide(span(t, at, .3))); const q = span(t, at + .25, dur); line.set(q * q * (3 - 2 * q));
      marks.forEach((g, i) => g.setAttribute('opacity', fade(t, at + .25 + dur * (i / Math.max(1, n - 1)) * .92, .15)));
    });
  }

  for (const [i, d] of (p.drawings ?? []).entries()) {     // maths drawn for real, not decoration
    const at = d.at ?? 0, dur = d.dur ?? 1.2, parts = [];
    if (d.type === 'primes') {                             // the prime staircase pi(x) and the curve x / ln x it follows
      const N = d.to ?? 60, top = 18.5, X = v => d.x + 30 + (d.w - 40) * v / N, Y = v => d.y + d.h - 20 - (d.h - 30) * v / top;
      const prime = n => { if (n < 2) return false; for (let k = 2; k * k <= n; k++) if (n % k === 0) return false; return true; };
      let count = 0, stair = `M${X(0)} ${Y(0)}`; for (let n = 1; n <= N; n++) { if (prime(n)) { stair += `H${X(n)}V${Y(++count)}`; } } stair += `H${X(N)}`;
      const curve = []; for (let v = 2.2; v <= N; v += 1.4) curve.push([X(v), Y(v / Math.log(v))]);
      parts.push([stroke(root, st, `M${d.x + 30} ${d.y}L${d.x + 27} ${d.y + d.h - 20}L${d.x + d.w} ${d.y + d.h - 17}`, {width: 5}), 0, .25]);
      parts.push([stroke(root, st, stair, {width: 7}), .15, .75], [stroke(root, st, smooth(curve), {color: d.color ?? 'yellow', width: 8}), .45, .55]);
      const a = write(root, st, d.x + d.w * .42, d.y + d.h * .2, 'π(x)', {size: d.label ?? 62, anchor: 'end'}), b = write(root, st, d.x + d.w - 6, d.y + d.h * .56, 'x / ln x', {size: (d.label ?? 62) * .9, color: d.color ?? 'yellow', anchor: 'end'});
      seekers.push(t => { a.setAttribute('opacity', fade(t, at + dur * .5, .15)); b.setAttribute('opacity', fade(t, at + dur * .8, .15)); });
    } else if (d.type === 'spiral') {                      // zeta along the critical line, in the complex plane: every pass through 0 is a zero
      const T = d.to ?? 34, pts = [], N = 500, k = d.w / 5.4, ox = d.x + d.w * .3, oy = d.y + d.h * .5;
      for (let tt = 0; tt <= T; tt += .1) {
        let re = 0, im = 0, pr = 0, pi = 0;
        for (let n = 1; n <= N + 1; n++) { const m = (n % 2 ? 1 : -1) / Math.sqrt(n), ph = -tt * Math.log(n); if (n === N + 1) { pr = re; pi = im; } re += m * Math.cos(ph); im += m * Math.sin(ph); }
        re = (re + pr) / 2; im = (im + pi) / 2;                                              // average two partial sums of the eta series
        const dr = 1 - Math.SQRT2 * Math.cos(-tt * Math.LN2), di = -Math.SQRT2 * Math.sin(-tt * Math.LN2), q = dr * dr + di * di;
        pts.push([ox + k * (re * dr + im * di) / q, oy - k * (im * dr - re * di) / q]);
      }
      parts.push([stroke(root, st, `M${d.x} ${oy}L${d.x + d.w / 2} ${oy + 2}L${d.x + d.w} ${oy - 1}`, {width: 5, opacity: .8}), 0, .15], [stroke(root, st, `M${ox} ${d.y + d.h}L${ox + 2} ${oy}L${ox - 1} ${d.y}`, {width: 5, opacity: .8}), .05, .15]);
      parts.push([stroke(root, st, `M${pts.map(q => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L')}`, {color: d.color ?? 'yellow', width: 7}), .15, .85]);
      const dot = node(root, 'circle', {cx: ox, cy: oy, r: 15, fill: C.chalk, filter: st.rough}), lab = write(root, st, d.x + d.w, d.y + (d.label ?? 58) * .5, 'ζ(½ + it)', {size: d.label ?? 58, color: d.color ?? 'yellow', anchor: 'end'});
      seekers.push(t => { dot.setAttribute('opacity', fade(t, at + .1, .1)); lab.setAttribute('opacity', fade(t, at + dur * .35, .15)); });
    }
    seekers.push(t => { for (const [sk, from, share] of parts) sk.set(glide(span(t, at + dur * from, Math.max(.1, dur * share)))); });
  }

  for (const [i, n] of p.lines.entries()) {
    const size = n.size ?? 120, opts = {size, color: n.color ?? 'white', anchor: n.anchor ?? 'middle', font: n.font === 'loud' ? F.loud : F.hand, weight: n.weight ?? 700};
    const final = n.count ? `${n.count.prefix ?? ''}${Number(n.count.to).toLocaleString('en-US')}${n.count.suffix ?? ''}` : n.text, wd = measure(final, size, opts);
    const left = opts.anchor === 'middle' ? n.x - wd / 2 : opts.anchor === 'end' ? n.x - wd : n.x, at = n.at ?? 0, dur = n.dur ?? Math.min(.55, .12 + String(final).length * .028);
    const outer = node(root, 'g', n.rotate ? {transform: `rotate(${n.rotate} ${n.x} ${n.y})`} : {}), g = node(outer, 'g'), tx = write(g, st, n.x, n.y, final, opts);
    const wp = wipe(st, left - 20, left + wd + 20, n.y - size, n.y + size); g.setAttribute('clip-path', wp.url);
    const under = n.underline ? stroke(outer, st, wavy(left, n.y + size * .46, left + wd, n.y + size * .48, p.seed + 20 + i, 5), {color: n.underline === true ? opts.color : n.underline, width: Math.max(7, size * .07)}) : null;
    const strike = n.strikeAt != null ? stroke(outer, st, wavy(left - 20, n.y + size * .06, left + wd + 20, n.y - size * .04, p.seed + 40 + i, 6), {color: n.strikeColor ?? 'pink', width: Math.max(10, size * .1)}) : null;
    seekers.push(t => {
      wp.set(glide(span(t, at, dur)));
      if (n.count) tx.textContent = `${n.count.prefix ?? ''}${Math.round(n.count.from + (n.count.to - n.count.from) * glide(span(t, at, n.count.dur ?? dur + .5))).toLocaleString('en-US')}${n.count.suffix ?? ''}`;
      under?.set(glide(span(t, at + dur * .8, .28)));
      if (strike) { strike.set(glide(span(t, n.strikeAt, .22))); g.setAttribute('opacity', 1 - .45 * fade(t, n.strikeAt, .25)); }
    });
  }
  for (const [i, k] of p.ticks.entries()) {
    const sk = stroke(root, st, tick(k.x, k.y, k.size ?? 90), {color: k.color ?? 'yellow', width: Math.max(9, (k.size ?? 90) * .13)});
    seekers.push(t => sk.set(glide(span(t, k.at ?? i * .15, .22))));
  }
  return {
    seek(t) {
      for (const f of seekers) f(t);
      if (p.box) root.setAttribute('opacity', fade(t, 0, .12) * (1 - leave(t, p.life, .15)));
    },
  };
}
