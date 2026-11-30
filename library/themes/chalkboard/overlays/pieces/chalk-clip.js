import {C, F, chalkStage as stage, node, write, chalkMeasure as measure, chalkStroke as stroke, loop, wavy, tick, wipe, chalk, clamp, span, glide, easeBack, hash, mushrooms} from '../../kit.js';

// A news clip on the blackboard: a printout (an article, a post, a screenshot) slapped on the board with tape, a
// little crooked, then marked up in chalk as the speaker gets to each point. Fills the frame: use it as a cutaway.
//   src, imgW, imgH   the picture (an address from the server root) and its size in pixels
//   x, y, width       where the sheet sits: x is its centre, y its top, width its width on the 1080x1920 frame
//   tilt, land, from  degrees it hangs at; seconds in when it is slapped on; 'top' | 'left' | 'right' | 'pop' how it arrives
//   push              [from, to] slow zoom over the piece's life, about the sheet's centre (default [1, 1.04])
//   marks             chalk marks in PICTURE pixels: [{type, x, y, w, h, at, dur, color}]
//                       highlight  a see-through chalk swipe over the box (the key sentence)
//                       circle     a hand-drawn loop round the box (a number)
//                       underline  a wavy line under the box
//                       tick       a tick whose corner is the middle of the box
//                       box        a hand-drawn rectangle round the box
//   notes             chalk writing on the board, in FRAME pixels: [{text, x, y, size, color, at, dur, anchor, rotate, font,
//                       count: {from, to, prefix, suffix}, underline}] (count: the number runs up while it is written)
//   arrows            chalk arrows in frame pixels: [{x1, y1, x2, y2, at, dur, color}]
//   heading           a small chalk line above the sheet (the source: "NATURE · 20 NOV 2026")
export const meta = {duration: 3, live: true};
export const defaults = {
  src: '', imgW: 1600, imgH: 900, x: 540, y: 420, width: 940, tilt: -1.5, land: 0, from: 'pop', push: [1, 1.04], seed: 1,
  heading: '', marks: [], notes: [], arrows: [], board: true, tape: true, mushrooms: false,
};

export async function mount(el, props = defaults) {
  const p = {...defaults, ...props}, pic = new Image();
  if (p.src) await new Promise(done => { pic.onload = pic.onerror = done; pic.src = p.src; });
  const iw = pic.naturalWidth || p.imgW, ih = pic.naturalHeight || p.imgH, s = p.width / iw, w = p.width, h = ih * s, x0 = p.x - w / 2, y0 = p.y, cx = p.x, cy = y0 + h / 2;
  const st = stage(el, {board: p.board, seed: p.seed}), world = node(st.root, 'g'), sheet = node(world, 'g');
  if (p.board && p.mushrooms) mushrooms(st.root, st, p.seed);
  // the sheet: paper, the picture, tape
  const paper = node(sheet, 'g', {filter: st.shadow});
  node(paper, 'rect', {x: x0 - 14, y: y0 - 14, width: w + 28, height: h + 28, fill: C.paper});
  if (p.src) node(sheet, 'image', {href: p.src, x: x0, y: y0, width: w, height: h, preserveAspectRatio: 'none'});
  if (p.tape) for (const [tx, rot] of [[x0 + w * .16, -7], [x0 + w * .84, 6]])
    node(sheet, 'rect', {x: tx - 70, y: y0 - 40, width: 140, height: 46, fill: C.tape, opacity: .82, transform: `rotate(${rot} ${tx} ${y0 - 17})`});
  // marks, in picture pixels
  const mk = node(sheet, 'g', {transform: `translate(${x0} ${y0}) scale(${s})`}), k = 1 / s;      // k: one frame pixel in picture pixels
  const marks = p.marks.map((m, i) => {
    const color = m.color ?? 'yellow', at = m.at ?? 0, dur = m.dur ?? (m.type === 'highlight' ? .35 : .4), mx = m.x + m.w / 2, my = m.y + m.h / 2;
    if (m.type === 'highlight') {
      const r = node(mk, 'rect', {x: m.x - 6 * k, y: m.y - 3 * k, width: 0, height: m.h + 6 * k, rx: 6 * k, fill: chalk(color), opacity: .5, style: 'mix-blend-mode:multiply'});
      return t => r.setAttribute('width', (m.w + 12 * k) * glide(span(t, at, dur)));
    }
    const d = m.type === 'circle' ? loop(mx, my, m.w / 2 + 26 * k, m.h / 2 + 20 * k, p.seed + i)
      : m.type === 'underline' ? wavy(m.x, m.y + m.h + 8 * k, m.x + m.w, m.y + m.h + 8 * k, p.seed + i, 4 * k)
      : m.type === 'box' ? `M${m.x - 10 * k} ${m.y - 8 * k}L${m.x + m.w + 12 * k} ${m.y - 12 * k}L${m.x + m.w + 8 * k} ${m.y + m.h + 10 * k}L${m.x - 14 * k} ${m.y + m.h + 6 * k}Z`
      : tick(mx, my, Math.max(m.w, m.h));
    const sk = stroke(mk, st, d, {color: m.type === 'tick' ? (m.color ?? '#1E9E55') : color === 'yellow' ? '#E8A400' : color, width: (m.width ?? 9) * k});
    sk.path.removeAttribute('filter');                                  // on paper a marker, not chalk: a clean stroke
    return t => sk.set(glide(span(t, at, dur)));
  });
  // chalk on the board, in frame pixels
  if (p.heading) write(world, st, p.x, y0 - 86, p.heading, {size: 46, color: C.dust, anchor: 'middle', font: F.text, weight: 700, spacing: 3});
  const notes = p.notes.map((n, i) => {
    const size = n.size ?? 110, opts = {size, color: n.color ?? 'white', anchor: n.anchor ?? 'middle', rotate: n.rotate ?? 0, font: n.font === 'loud' ? F.loud : F.hand};
    const g = node(world, 'g'), tx = write(g, st, n.x, n.y, n.text, opts), wd = measure(n.count ? `${n.count.prefix ?? ''}${Number(n.count.to).toLocaleString('en-US')}${n.count.suffix ?? ''}` : n.text, size, opts);
    const left = opts.anchor === 'middle' ? n.x - wd / 2 : opts.anchor === 'end' ? n.x - wd : n.x, at = n.at ?? 0, dur = n.dur ?? Math.min(.6, .12 + String(n.text).length * .03);
    const wp = wipe(st, left - 20, left + wd + 20, n.y - size, n.y + size); g.setAttribute('clip-path', wp.url);
    if (opts.rotate) { const o = node(world, 'g', {transform: `rotate(${opts.rotate} ${n.x} ${n.y})`}); tx.removeAttribute('transform'); o.appendChild(g); }
    const under = n.underline ? stroke(g.parentNode, st, wavy(left, n.y + size * .48, left + wd, n.y + size * .5, p.seed + 20 + i, 5), {color: n.underline === true ? opts.color : n.underline, width: 8}) : null;
    return t => {
      wp.set(glide(span(t, at, dur)));
      if (n.count) tx.textContent = `${n.count.prefix ?? ''}${Math.round(n.count.from + (n.count.to - n.count.from) * glide(span(t, at, n.count.dur ?? dur + .5))).toLocaleString('en-US')}${n.count.suffix ?? ''}`;
      under?.set(glide(span(t, at + dur, .3)));
    };
  });
  const arrows = p.arrows.map((a, i) => {
    const ang = Math.atan2(a.y2 - a.y1, a.x2 - a.x1), mx = (a.x1 + a.x2) / 2 - Math.sin(ang) * 40, my = (a.y1 + a.y2) / 2 + Math.cos(ang) * 40, hd = 46;
    const shaft = stroke(world, st, `M${a.x1} ${a.y1}Q${mx} ${my} ${a.x2} ${a.y2}`, {color: a.color ?? 'yellow', width: 9}), end = Math.atan2(a.y2 - my, a.x2 - mx);
    const head = stroke(world, st, `M${a.x2 - Math.cos(end - .5) * hd} ${a.y2 - Math.sin(end - .5) * hd}L${a.x2} ${a.y2}L${a.x2 - Math.cos(end + .5) * hd} ${a.y2 - Math.sin(end + .5) * hd}`, {color: a.color ?? 'yellow', width: 9});
    return t => { shaft.set(glide(span(t, a.at ?? 0, a.dur ?? .35))); head.set(glide(span(t, (a.at ?? 0) + (a.dur ?? .35) * .8, .15))); };
  });
  const [z0, z1] = p.push, life = p.life ?? meta.duration;
  return {
    seek(t) {
      const q = clamp((t - p.land) / .22), e = easeBack(q), off = (1 - glide(q)) * 1;
      const dx = p.from === 'left' ? -900 * off : p.from === 'right' ? 900 * off : 0, dy = p.from === 'top' ? -1100 * off : 0, sc = p.from === 'pop' ? .82 + .18 * e : 1;
      sheet.setAttribute('transform', `translate(${dx} ${dy}) rotate(${p.tilt + (1 - e) * (hash(3, p.seed) - .5) * 8} ${cx} ${cy}) translate(${cx} ${cy}) scale(${sc.toFixed(4)}) translate(${-cx} ${-cy})`);
      sheet.setAttribute('opacity', t < p.land ? 0 : Math.min(1, .5 + q));
      const z = z0 + (z1 - z0) * clamp(t / Math.max(.5, life));
      world.setAttribute('transform', `translate(${cx} ${cy}) scale(${z.toFixed(4)}) translate(${-cx} ${-cy})`);
      for (const f of marks) f(t); for (const f of notes) f(t); for (const f of arrows) f(t);
    },
  };
}
