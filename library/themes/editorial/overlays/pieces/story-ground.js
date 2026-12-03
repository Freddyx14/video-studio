import {C, F, stage, text, span, clamp, ease, RISE, MAIN, measure} from '../../kit.js';
import {pathD, draw, lerp} from './_dense.js';
import {mount as mountFigBeats} from './fig-beats.js';
import {mount as mountFigAsk} from './fig-ask.js';
import {mount as mountFigAutomate} from './fig-automate.js';
import {mount as mountFigBrief} from './fig-brief.js';
const FIGS = {beats: mountFigBeats, ask: mountFigAsk, automate: mountFigAutomate, brief: mountFigBrief};

// The ONE ground of a shot video told in beats (used as each shot's background): merlot gradient, drifting pools and a hairline grid on the ABSOLUTE
// story clock (props.base + t) so every shot shows the same ground, a mono running head with a hairline that is drawn once, and the headline slot:
// giant serif words that rise into one place, one italic accent word each. A small gold comet leads the eye from the accent word down to where the
// shot's drawing starts (props.comet.to). Nothing here shakes, kicks or pulses; the drawings carry the motion.
// props: base (story seconds at the shot start), words [[storyAt, [[text, 'cream'|'gold'|'rose', 'head'|'italic'], ...]], ...], head [[storyAt, 'LABEL'], ...], fig ('03 / 14'), comet {to:[x,y], at: seconds into the shot}
export const meta = {duration: 4, live: true};
export const defaults = {base: 0, words: [[0, [['one', 'cream', 'head'], ['task.', 'gold', 'italic']]]], head: [[0, 'THE ONE TASK']], fig: '01 / 14', comet: {to: [540, 800], at: .02}};
const SLOT_Y = 480, CX = 540, COL = {cream: C.surface, gold: C.accent, rose: C.rose}, FNT = {head: F.head, italic: F.italic};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, id = st.uid('sg');
  const grad = st.defs.append('linearGradient').attr('id', `${id}-bg`).attr('gradientUnits', 'userSpaceOnUse').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1920);
  [[0, C.deep], [.5, C.wine], [.8, C.ink], [1, C.deep]].forEach(([o, c]) => grad.append('stop').attr('offset', o).attr('stop-color', c));
  const pool = (n, color, op) => { const r = st.defs.append('radialGradient').attr('id', `${id}-${n}`); r.append('stop').attr('offset', 0).attr('stop-color', color).attr('stop-opacity', op); r.append('stop').attr('offset', 1).attr('stop-color', color).attr('stop-opacity', 0); };
  pool('p1', C.umber, .75); pool('p2', C.rose, .22); pool('p3', C.accent, .15);
  const field = st.root.append('g'); field.append('rect').attr('width', 1080).attr('height', 1920).attr('fill', `url(#${id}-bg)`);
  const blobs = [['p1', 900], ['p2', 620], ['p3', 520]].map(([n, r]) => field.append('circle').attr('r', r).attr('fill', `url(#${id}-${n})`));
  let gd = ''; for (let i = -1; i < 14; i++) gd += `M${i * 90} -90V2010`; for (let j = -1; j < 24; j++) gd += `M-90 ${j * 90}H1170`;
  const grid = pathD(field, gd, {stroke: C.surface, sw: 1.2, op: .05}), g = st.root.append('g');

  const headTxt = text(g, 72, 288, '', {font: F.mono, size: 28, weight: 500, track: .06, color: C.rose}), numTxt = text(g, 1008, 288, p.fig, {font: F.mono, size: 28, weight: 500, track: .06, color: C.rose, anchor: 'end'});
  const headRule = pathD(g, 'M72 312H1008', {stroke: C.rose, sw: 2, op: .6});

  const fitW = (s, font, w, max) => Math.min(max, 100 * w / measure(s, 100, {font}));
  const words = p.words.map(([at, parts], i, a) => {
    const joined = parts.map(q => q[0]).join(' '), size = fitW(joined, F.head, 880, 200), gap = size * .16, ws = parts.map(([s, , f]) => measure(s, size, {font: FNT[f]})), tot = ws.reduce((x, y) => x + y, 0) + gap * (parts.length - 1);
    let x = CX - tot / 2; const gg = g.append('g'), nodes = parts.map(([s, col, f], j) => { const n = text(gg, x, SLOT_Y, s, {font: FNT[f], size, color: COL[col]}), cx = x + ws[j] / 2; x += ws[j] + gap; return {n, cx}; });
    return {gg, nodes, size, at, out: i + 1 < a.length ? a[i + 1][0] : 1e9, accentX: nodes.at(-1).cx};
  });
  const comet = g.append('g'), tail = pathD(comet, 'M0 0', {stroke: C.accent, sw: 7, op: .5}), head = comet.append('circle').attr('r', 12).attr('fill', C.glow);

  // the shot's drawing is mounted inside this piece so it uses the whole frame (a separate `visual` is drawn in a smaller area)
  let fig = null; if (p.figure) { if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%'; el.appendChild(host); fig = (FIGS[p.figure.set] ?? mountFigBeats)(host, p.figure); }

  return {seek(t) {
    const T = p.base + t; fig?.seek(t);
    blobs[0].attr('cx', 540 + Math.sin(T * .31) * 300).attr('cy', 520 + Math.cos(T * .23) * 260); blobs[1].attr('cx', 860 + Math.sin(T * .27 + 2) * 240).attr('cy', 1250 + Math.cos(T * .35) * 300);
    blobs[2].attr('cx', 200 + Math.sin(T * .22 + 4) * 200).attr('cy', 900 + Math.cos(T * .29 + 1) * 380); grid.attr('transform', `translate(${((T * 9) % 90).toFixed(1)} ${((T * 13) % 90).toFixed(1)})`);
    let hd = p.head[0][1]; p.head.forEach(([at, s]) => { if (T >= at - .001) hd = s; }); headTxt.text(hd);
    draw(headRule, ease(span(T, 0, .8)), 936).attr('opacity', .6);
    words.forEach(w => { const q = ease(span(T, w.out, .2)); w.gg.attr('opacity', (1 - clamp(q * 1.4)).toFixed(3)); w.nodes.forEach((o, j) => { const pin = RISE(span(T, w.at + j * .07, .3)), y = (1 - pin) * w.size * .8 - q * w.size * .6; o.n.attr('opacity', clamp(pin * 2.5).toFixed(3)).attr('transform', `translate(0 ${y.toFixed(1)})`); }); });
    // the comet: accent word of the word on screen > the start of this shot's drawing
    const cur = [...words].reverse().find(w => w.at <= p.base + .3) ?? words[0], c = p.comet, q = span(t, c.at, .34), e = MAIN(q), x0 = cur.accentX, y0 = SLOT_Y - 70, x1 = c.to[0], y1 = c.to[1];
    const cx = lerp(x0, x1, e), cy = lerp(y0, y1, e) - Math.sin(Math.PI * e) * 40;
    comet.attr('opacity', q > 0 && q < 1 ? (1 - ease(span(q, .75, .25))).toFixed(3) : 0); head.attr('cx', cx).attr('cy', cy);
    tail.attr('d', `M${lerp(x0, cx, 0).toFixed(1)} ${y0}Q${(lerp(x0, cx, .5) + 24).toFixed(1)} ${(lerp(y0, cy, .5) - 50).toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)}`);
  }};
}
