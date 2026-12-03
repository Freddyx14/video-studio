import {C, F, stage, text, measure, fit, span, clamp, glide, ease, POP, RISE, MAIN} from '../../kit.js';

// Shared shell of the numbered "step scenes" (overlays/step-*): ONE object runs the whole moment.
//   a rounded chip ("01  Anime explainer") rolls up into the top slot above the speaker's head, then GROWS into a full-screen merlot
//   gradient scene (its corners straighten, its numeral and title slide up into the header), the scene's content plays on the
//   words, then the field shrinks back into the chip and the chip rolls away as the next step's chip rolls in.
// Rule 8 (continuous motion): the gradient pools drift on the ABSOLUTE clock (props.drift = the overlay's start in the clip), so two
// neighbouring scenes share one background and the cut between them is invisible.
// Props (all seconds are RELATIVE to the overlay start): num, title, expandAt, collapseAt, rollOut, drift.
export const lerp = (a, b, q) => a + (b - a) * q;
export const CHIP = {x: 170, y: 250, w: 740, h: 150, r: 44};
export const AREA = {x: 70, y: 470, w: 940, h: 970};   // the scene's working area under the header (captions live below y 1480)

export function shell(el, props, build) {
  const st = stage(el, {mode: 'overlay'}), id = st.uid('sh'), p = {num: '01', title: 'Step', expandAt: 1, collapseAt: 6, rollOut: 6.45, drift: 0, ...props};
  const gr = st.defs.append('linearGradient').attr('id', `${id}-bg`).attr('gradientUnits', 'userSpaceOnUse').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1920);
  [[0, C.deep], [.58, C.wine], [1, C.ink]].forEach(([o, c]) => gr.append('stop').attr('offset', o).attr('stop-color', c));
  const pool = (name, color, op) => { const r = st.defs.append('radialGradient').attr('id', `${id}-${name}`); r.append('stop').attr('offset', 0).attr('stop-color', color).attr('stop-opacity', op); r.append('stop').attr('offset', 1).attr('stop-color', color).attr('stop-opacity', 0); };
  pool('p1', C.umber, .62); pool('p2', C.rose, .2); pool('p3', C.accent, .12);
  const clip = st.defs.append('clipPath').attr('id', `${id}-clip`).append('rect');
  const shadow = st.root.append('rect').attr('fill', C.deep).attr('filter', st.url('lift'));
  const field = st.root.append('g').attr('clip-path', `url(#${id}-clip)`);
  const bg = field.append('rect').attr('width', 1080).attr('height', 1920).attr('fill', `url(#${id}-bg)`);
  const blobs = [['p1', 900], ['p2', 640], ['p3', 520]].map(([n, r]) => field.append('circle').attr('r', r).attr('fill', `url(#${id}-${n})`));
  const cg = field.append('g');
  const edge = st.root.append('rect').attr('fill', 'none').attr('stroke', C.cream).attr('stroke-width', 1.5);
  const titleSize = Math.min(70, fit([p.title], 470, 70, {font: F.head}));
  const num = text(st.root, 0, 0, p.num, {font: F.grot, weight: 900, size: 116, color: C.accent});
  const ttl = text(st.root, 0, 0, p.title, {font: F.head, size: titleSize, color: C.cream});
  const under = st.root.append('rect').attr('rx', 3).attr('height', 6).attr('fill', C.accent);
  const content = build(st, cg, p) ?? {seek() {}};
  return {seek(t) {
    const T = (p.drift ?? 0) + t;
    const eIn = MAIN(span(t, p.expandAt, .55)), eOut = MAIN(span(t, p.collapseAt, .5)), e = eIn * (1 - eOut);
    const rollIn = RISE(span(t, 0, .38)), rollOut = ease(span(t, p.rollOut, .3));
    const dy = ((1 - rollIn) * 120 - rollOut * 120) * (1 - e), op = e > .001 ? 1 : rollIn * (1 - rollOut);
    const x = lerp(CHIP.x, 0, e), y = lerp(CHIP.y + dy, 0, e), w = lerp(CHIP.w, 1080, e), h = lerp(CHIP.h, 1920, e), r = lerp(CHIP.r, 0, e);
    clip.attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', r);
    shadow.attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', r).attr('opacity', (1 - e) * op * .9);
    edge.attr('x', x + .75).attr('y', y + .75).attr('width', w - 1.5).attr('height', h - 1.5).attr('rx', r).attr('stroke-opacity', (1 - e) * .26 * op);
    field.attr('opacity', op);
    blobs[0].attr('cx', 540 + 330 * Math.sin(T * .31)).attr('cy', 760 + 300 * Math.cos(T * .23));
    blobs[1].attr('cx', 300 + 420 * Math.cos(T * .27 + 1)).attr('cy', 1380 + 260 * Math.sin(T * .35));
    blobs[2].attr('cx', 860 + 160 * Math.sin(T * .4 + 2)).attr('cy', 520 + 220 * Math.cos(T * .3));
    // numeral and title: chip place -> header place
    const nx = lerp(216, 84, e), ny = lerp(362, 392, e) + dy, ns = lerp(116, 124, e);
    num.attr('x', nx).attr('y', ny).style('font-size', `${ns}px`).attr('opacity', op);
    const tx = lerp(392, 272, e), ty = lerp(346, 376, e) + dy, ts = lerp(titleSize, titleSize * 1.1, e);
    ttl.attr('x', tx).attr('y', ty).style('font-size', `${ts}px`).attr('opacity', op);
    under.attr('x', 88).attr('y', 428).attr('width', 150 * glide(span(t, p.expandAt + .35, .5)) * (1 - ease(span(t, p.collapseAt, .2)))).attr('opacity', e > .5 ? 1 : 0);
    cg.attr('opacity', span(t, p.expandAt + .3, .25) * (1 - span(t, p.collapseAt, .22)));
    content.seek(t);
  }};
}

/** A skeleton line (the idea of a line of text) with rounded ends. */
export const skel = (parent, x, y, w, h = 14, color = C.cream, op = .32) => parent.append('rect').attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', h / 2).attr('fill', color).attr('fill-opacity', op);

/** The prompt bar the keyword is typed into. A pill grows from a dot into the bar, parts type one after another (a part may be gold),
 *  a send button pulses at sendAt. parts: [{text, at, dur, color}]. */
export function promptBar(st, parent, {x = 90, y = 470, w = 900, h = 104, barAt = 0, parts = [], sendAt = null, size = 46} = {}) {
  const g = parent.append('g'), body = g.append('rect').attr('fill', C.ink).attr('fill-opacity', .92).attr('filter', st.url('lift'));
  const edge = g.append('rect').attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .28).attr('stroke-width', 1.5);
  const chevron = g.append('path').attr('d', 'M0 -9 L12 0 L0 9').attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 5).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  const o = {font: F.sans, weight: 500}, x0 = x + 84; let acc = 0;
  const nodes = parts.map(pt => { const n = text(g, x0 + acc, y + h / 2 + size * .35, '', {...o, size, color: pt.color ?? C.cream}).style('white-space', 'pre').attr('xml:space', 'preserve'); acc += measure(pt.text, size, o); return n; });
  const caret = g.append('rect').attr('width', 4).attr('height', size * 1.1).attr('rx', 2).attr('fill', C.accent);
  const send = g.append('g'), disc = send.append('circle').attr('r', 30).attr('fill', C.accent), arrow = send.append('path').attr('d', 'M0 10 L0 -10 M-10 -1 L0 -11 L10 -1').attr('fill', 'none').attr('stroke', C.deep).attr('stroke-width', 5).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  return {seek(t) {
    const q = RISE(span(t, barAt, .4)), bw = lerp(h, w, q), bx = x + (w - bw) / 2;
    g.attr('opacity', t < barAt ? 0 : 1);
    body.attr('x', bx).attr('y', y).attr('width', bw).attr('height', h).attr('rx', h / 2); edge.attr('x', bx + .75).attr('y', y + .75).attr('width', bw - 1.5).attr('height', h - 1.5).attr('rx', h / 2 - .75);
    const inner = clamp((q - .55) / .45); chevron.attr('transform', `translate(${x + 44} ${y + h / 2})`).attr('opacity', inner); send.attr('opacity', inner).attr('transform', `translate(${x + w - 52} ${y + h / 2}) scale(${(1 + (sendAt != null ? .28 * Math.sin(Math.PI * clamp((t - sendAt) / .35)) : 0)).toFixed(3)})`);
    let lastX = x0, typing = false;
    parts.forEach((pt, i) => { const k = clamp((t - pt.at) / (pt.dur ?? .6)), n = Math.round(pt.text.length * k); nodes[i].text(pt.text.slice(0, n)); if (n > 0) lastX = +nodes[i].attr('x') + measure(pt.text.slice(0, n), size, o); if (k > 0 && k < 1) typing = true; });
    caret.attr('x', lastX + 6).attr('y', y + h / 2 - size * .55).attr('opacity', inner > .9 && t < (sendAt ?? 1e9) + .05 && (typing || Math.floor(t * 3) % 2 === 0) ? 1 : 0);
  }};
}
