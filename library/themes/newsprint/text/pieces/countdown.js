import {C, F, M, stage, g, text, line, scribble, fit, capH, span, ease, easeIn, POP} from '../../kit.js';
import {page, sc, outOf, box, spring, pill, zig} from './_local.js';

// A tear-off calendar: each count is a page of the pad that rips away and tumbles off as the next shows; progress
// pills keep the place; the `go` word is the last page, red italic, circled in marker.
// Props: from, go, label, note, labels (4), field. The beats divide the piece's time evenly.
export const meta = {duration: 4};
export const defaults = {from: 3, go: 'Go', label: 'Starting in', note: 'Do not scroll', labels: ['calendar', 'soon', '', ''], field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, u = sq ? .66 : 1, pg = page(st, props.labels), n = Math.max(1, Math.min(9, Math.round(props.from ?? 3))), life = props.life ?? meta.duration, beat = life / (n + 1), out = outOf(props), lift = st.url('lift');
  const cw = sq ? 640 : 820, cx = (W - cw) / 2, hh = 160 * u, dh = 110 * u, nh = props.note ? 90 * u : 0, ph = Math.min(700, pg.h - 150 * u - hh - dh - nh - 40), top = pg.mid - (hh + ph + dh + nh) / 2 + 24 * u, py = top + hh;
  const pd = g(st); box(pd, cx + 26, py + 40, cw - 52, ph, {fill: C.fog, r: 28}); box(pd, cx + 12, py + 20, cw - 24, ph, {fill: C.rule, r: 28, shadow: lift});
  const sheet = (str, isGo) => {
    const p = pd.append('g'); box(p, cx, py, cw, ph, {r: 20});
    p.append('path').attr('d', `M${cx} ${py}${zig(cx, cx + cw, py + 8, 12, 30)}L${cx + cw} ${py - 2}Z`).attr('fill', C.fog);
    const o = isGo ? {} : {font: F.grot, weight: 900, track: -.03}, size = isGo ? fit(str, cw - 220, ph * .45) : Math.min(fit(str, cw - 160, 900, o), ph * .9);
    const holder = p.append('g'), ln = line(st, holder, str, W / 2, py + ph / 2 + capH(size, o) / 2, size, {...o, anchor: 'middle', color: C.ink, accent: C.crimson}); ln.set(1, 0);
    return {p, holder, ln, size};
  };
  const goW = `*${sc(props.go ?? '').replace(/\*/g, '')}*`, last = sheet(goW, true), circ = scribble(last.p, W / 2, py + ph / 2 - last.size * .02, Math.min(cw / 2 - 30, last.ln.w / 2 + 70), last.size * .68, {width: 11});
  const sheets = []; for (let i = n - 1; i >= 0; i--) sheets[i] = sheet(String(n - i), false);
  box(pd, cx, top, cw, hh, {fill: C.crimson, r: 34}); pd.append('rect').attr('x', cx).attr('y', top + hh - 40).attr('width', cw).attr('height', 44).attr('fill', C.crimson);
  for (const x of [cx + 130, cx + cw - 130]) { pd.append('circle').attr('cx', x).attr('cy', top + 40 * u).attr('r', 17).attr('fill', C.wine); box(pd, x - 13, top - 46 * u, 26, 92 * u, {fill: C.night, r: 13}); }
  const lab = String(props.label ?? '').toUpperCase(), lo = {font: F.grot, weight: 900, track: .05}; if (lab) text(pd, W / 2, top + hh * .78, lab, {...lo, size: Math.min(58 * u + 4, fit(lab, cw - 80, 70, lo)), color: C.card, anchor: 'middle'});
  const padIn = spring(pd, {cx: W / 2, cy: top, at: 0, len: .4, dy: -90, from: .7, rot: -7, bob: 0});
  const dots = g(st), dw = Math.min(76, (cw - 40) / (n + 1) - 18), dy = py + ph + 40 * u + dh / 2 + 6, ticks = Array.from({length: n + 1}, (_, i) => box(dots, W / 2 + (i - n / 2) * (dw + 18) - dw / 2, dy - 13, dw, 26, {fill: C.rule, r: 13}));
  let ntIn = null; if (props.note) { const ng = g(st), y = dy + dh / 2 + 30 * u; pill(ng, W / 2, y, props.note, {size: 28, h: 66, fill: C.night, dot: C.crimson}); ntIn = spring(ng, {cx: W / 2, cy: y, at: .3, bob: 4}); }
  return {seek(t) {
    pg.seek(t, 0, out); padIn(t, out);
    const k = Math.min(n, Math.floor((t + .18) / beat)), since = t % beat, swing = Math.sin(since * 14) * Math.exp(-since * 6) * 2.4; if (t > .45 && (out == null || t < out)) pd.attr('transform', `rotate(${swing.toFixed(2)} ${W / 2} ${top})`);
    sheets.forEach((s, i) => {
      const r = easeIn(span(t, (i + 1) * beat - .22, .45)), dir = i % 2 ? 1 : -1, e = POP(span(t, i * beat + (i ? -.05 : .1), .42)), by = py + ph / 2;
      s.p.attr('transform', `translate(${(r * 900 * dir).toFixed(1)} ${(r * 760).toFixed(1)}) rotate(${(r * 40 * dir).toFixed(2)} ${W / 2} ${py})`).attr('opacity', r >= .95 ? 0 : 1);
      s.holder.attr('display', i <= k ? null : 'none').attr('transform', `translate(${W / 2} ${by}) scale(${(.55 + .45 * e).toFixed(3)}) translate(${-W / 2} ${-by})`);
    });
    last.holder.attr('display', k >= n ? null : 'none'); last.ln.set(span(t, n * beat - .08, .45), 0); circ.draw(ease(span(t, n * beat + .3, .4)));
    ticks.forEach((d, i) => d.attr('fill', i <= k ? (i === k ? C.crimson : C.ink) : C.rule)); dots.attr('opacity', Math.min(1, t * 4) * (out == null ? 1 : 1 - span(t, out, .25))); ntIn?.(t, out);
  }};
}
