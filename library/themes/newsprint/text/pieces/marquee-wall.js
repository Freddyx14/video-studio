import {C, F, stage, g, text, measure, capH, clamp, span, easeIn, POP, hash} from '../../kit.js';
import {sc, outOf, box, ZONE, tall} from './_local.js';

// A wall of passing tags: rows of ticket-shaped pills slide in opposite directions on a slight slant; one row at a
// time flips signal red and pops forward. Props: rows, speed, field.
export const meta = {duration: 5, live: true};
export const defaults = {rows: ['Keep moving', 'No pause', 'Loop it', 'Stay close', 'One more time'], speed: 1, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, H, sq} = st, src = [].concat(props.rows ?? []).map(r => sc(r).replace(/\*/g, '')), out = outOf(props);
  // In a tall frame the rows stay in the app's safe band: m leaves room for the slant and a row's own height, so the
  // words of the first and last row, wherever they scroll, stay inside it.
  const band = tall(st), N = sq ? 6 : band ? 6 : 9, m = 160;
  const pitch = band ? (ZONE.bottom - ZONE.top - 2 * m) / (N - 1) : H / (N - .4), h = pitch * .74, size = h * .46, y0 = band ? ZONE.top + m - pitch * .3 : 0;
  const wall = g(st).append('g').attr('transform', `rotate(-5 ${W / 2} ${H / 2})`);
  const rows = Array.from({length: N}, (_, i) => {
    const alt = i % 2 === 1, o = alt ? {font: F.italic, weight: 400} : {font: F.grot, weight: 800}, fz = alt ? size * 1.16 : size, str = src[i % src.length] ?? '', pw = measure(str, fz, o) + h * 1.35, uw = pw + 26;
    const grp = wall.append('g'), run = grp.append('g'), reps = Math.ceil((W + 440) / uw) + 2, cy = y0 + i * pitch + pitch * .3;
    const chips = Array.from({length: reps}, (_, k) => {
      const x = -220 + k * uw, r = box(run, x, cy - h / 2, pw, h, {fill: alt ? C.night : C.card, r: h * .26});
      for (const nx of [x, x + pw]) run.append('circle').attr('cx', nx).attr('cy', cy).attr('r', h * .13).attr('fill', st.field.bg);
      const dot = run.append('circle').attr('cx', x + h * .43).attr('cy', cy).attr('r', h * .09).attr('fill', C.crimson);
      const tx = text(run, x + h * .75, cy + capH(fz, o) / 2, str, {...o, size: fz, color: alt ? C.paper : C.ink});
      return {r, dot, tx, a: x + h * .75, b: x + pw - h * .6};
    });
    return {grp, run, chips, uw, cy, alt, dir: alt ? 1 : -1, v: 70 * (props.speed ?? 1) * (1 + hash(i, 4) * .6), off: hash(i, 9) * uw};
  });
  const beat = .9, order = k => (k * 4 + 2) % N;
  return {seek(t) {
    const on = t < .55 ? -1 : order(Math.floor((t - .55) / beat)), since = t < .55 ? 0 : (t - .55) % beat;
    rows.forEach((r, i) => {
      const s = (r.off + t * r.v) % r.uw, q = span(t, i * .045, .5), e = POP(q), b = out == null ? 0 : easeIn(span(t, out + i * .015, .28)), hot = i === on, k = hot ? 1 + .09 * POP(span(since, 0, .4)) : 1;
      const roll = r.dir < 0 ? -s : s - r.uw, slide = (1 - e) * r.dir * -900 - b * 1700, at = x => W / 2 + (x + roll + slide - W / 2) * k;
      r.run.attr('transform', `translate(${roll.toFixed(1)} 0)`);
      r.grp.attr('transform', `translate(${slide.toFixed(1)} 0) translate(${W / 2} ${r.cy}) scale(${k.toFixed(3)}) translate(${-W / 2} ${-r.cy})`).attr('opacity', (clamp(q * 5) * (1 - b * b)).toFixed(3));
      // A chip's words wholly off the frame are hidden: nothing changes on screen, and the quality check does not
      // count words outside the picture.
      r.chips.forEach(c => { c.r.attr('fill', hot ? C.crimson : r.alt ? C.night : C.card); c.tx.attr('fill', hot ? C.card : r.alt ? C.paper : C.ink).attr('visibility', at(c.b) < -60 || at(c.a) > W + 60 ? 'hidden' : null); c.dot.attr('fill', hot ? C.card : C.crimson); });
    });
  }};
}
