import {C, F, M, stage, g, text, lines, scribble, fit, capH, count, measure, span, ease, glide, POP, hash} from '../../kit.js';
import {page, fitWrap, outOf, box, spring, zig} from './_local.js';

// A receipt printing: a printer slot pops in and feeds out a receipt: the kicker, one huge figure ticking up and then
// circled in red marker, the line under it (*key* word), the note in mono (say "illustrative" for samples) and a barcode.
// Props: value, kicker, label, note, labels (4), field.
export const meta = {duration: 4.5, live: true};
export const defaults = {value: '30', kicker: 'Total so far', label: 'days, one *habit*', note: 'Illustrative', labels: ['receipt', 'printing', '', ''], field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, u = sq ? .62 : 1, pg = page(st, props.labels), out = outOf(props), lift = st.url('lift'), no = {font: F.grot, weight: 900, track: -.04}, value = String(props.value ?? '');
  const rx = M + 42, rw = W - 2 * rx, inner = rw - 110, lab = props.label ? fitWrap(props.label, inner, 84 * u, 2) : {size: 0, lines: []};
  const kh = props.kicker ? 130 * u : 50 * u, lh = lab.lines.length * lab.size * 1.14 + (lab.lines.length ? 40 : 0), nh = props.note ? 70 : 20, bc = 150 * u, avail = pg.h - 130 * u - 70;
  const ns = Math.min(fit(value, inner - 70, 430, no), (avail - kh - lh - nh - bc - 120 * u) / .8), ncap = capH(ns, no);
  const rh = kh + ncap + 120 * u + lh + nh + bc, slotY = pg.top + 60 + Math.max(0, (avail - rh) / 2), y0 = slotY + 22;
  const cid = st.uid('feed'); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', 0).attr('y', y0).attr('width', W).attr('height', st.H - y0);
  const feed = g(st).attr('clip-path', `url(#${cid})`).append('g'), paper = feed.append('g');
  paper.append('path').attr('d', `M${rx} ${y0}H${rx + rw}V${y0 + rh}${zig(rx + rw, rx, y0 + rh, 18, 34)}Z`).attr('fill', C.card).attr('filter', lift);
  if (props.kicker) { const s = String(props.kicker).toUpperCase(), o = {font: F.mono, weight: 700, track: .08}; text(paper, W / 2, y0 + Math.max(74, 82 * u), s, {...o, size: Math.min(34, fit(s, inner, 34, o)), color: C.ink, anchor: 'middle'}); }
  const dash = y => paper.append('line').attr('x1', rx + 44).attr('x2', rx + rw - 44).attr('y1', y).attr('y2', y).attr('stroke', C.ink).attr('stroke-width', 3).attr('stroke-dasharray', '12 12').attr('opacity', .5);
  dash(y0 + kh - 12); const base = y0 + kh + 44 * u + ncap, ng = paper.append('g'), num = text(ng, W / 2, base, value, {...no, size: ns, color: C.ink, anchor: 'middle'});
  const nw = measure(value, ns, no), circ = scribble(paper, W / 2, base - ncap / 2, Math.min(rw / 2 - 12, nw / 2 + 64), ncap * .72, {width: 10});
  const dy = base + 76 * u; dash(dy);
  const hd = lab.lines.length ? lines(st, paper, lab.lines, W / 2, dy + 40 * u, lab.size, {anchor: 'middle', color: C.ink, accent: C.crimson}) : null;
  const note = props.note ? text(paper, W / 2, dy + 40 * u + lh + 34, String(props.note).toUpperCase(), {font: F.mono, weight: 500, size: 28, track: .08, color: C.mute, anchor: 'middle'}) : null;
  let bx = rx + 80, d = ''; for (let i = 0; bx < rx + rw - 90; i++) { const bw = 3 + Math.floor(hash(i, 3) * 4) * 3; if (i % 2 === 0) d += `M${bx} ${y0 + rh - bc + 26}h${bw}v${bc * .5}h${-bw}z`; bx += bw + 2; }
  paper.append('path').attr('d', d).attr('fill', C.ink);
  const scan = box(paper, rx + 64, y0 + rh - bc + 18, 8, bc * .5 + 16, {fill: C.crimson, r: 4});
  const slot = g(st); box(slot, M - 6, slotY - 40, W - 2 * M + 12, 78, {fill: C.night, r: 30, shadow: lift}); box(slot, rx - 12, slotY + 12, rw + 24, 12, {fill: C.night2, r: 6});
  const led = slot.append('circle').attr('cx', W - M - 38).attr('cy', slotY - 8).attr('r', 10).attr('fill', C.crimson);
  const slotIn = spring(slot, {cx: W / 2, cy: slotY, at: 0, dy: -100, rot: 3, bob: 0});
  return {seek(t) {
    const q = span(t, .1, .85), e = POP(q), jit = q < 1 ? (Math.floor(t * 30) % 2) * 3 : 0, b = out == null ? 0 : Math.pow(span(t, out, .28), 3);
    pg.seek(t, 0, out); slotIn(t, out == null ? null : out + .04);
    feed.attr('transform', `translate(${(jit - b * 1500).toFixed(1)} ${((e - 1) * rh).toFixed(1)}) rotate(${(Math.sin(t * 1.9) * .45 * span(t, 1, .6) - b * 8).toFixed(2)} ${W / 2} ${y0})`).attr('opacity', q > 0 ? (1 - b).toFixed(3) : 0);
    num.text(count(value, glide(span(t, .3, 1.3)))); const k = 1 + .09 * Math.sin(Math.PI * span(t, 1.5, .3)); ng.attr('transform', `translate(${W / 2} ${base - ncap / 2}) scale(${k.toFixed(3)}) translate(${-W / 2} ${-(base - ncap / 2)})`);
    circ.draw(ease(span(t, 1.55, .45))); hd?.seek(t, .65, null, .1); note?.attr('opacity', t > 1.2 ? 1 : 0);
    led.attr('opacity', Math.floor(t * 5) % 2 ? 1 : .25); scan.attr('x', rx + 70 + (rw - 160) * (.5 - .5 * Math.cos(t * 2.4)));
  }};
}
