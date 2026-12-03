import {C, F, stage, text, span, clamp, ease, RISE, MAIN, measure} from '../../kit.js';
import {pathD, draw, lerp} from './_dense.js';
import {mount as mountFig} from './fig-draft.js';

// The ONE ground of the "ugly first draft" shot video, used as every shot's background: merlot gradient, drifting pools and a hairline grid on the ABSOLUTE
// story clock (props.base + t), so the ground is identical across every cut; a mono running head with a hairline drawn once; and the headline slot, set like a
// magazine cover line: a cream serif line at the left margin, the one italic gold word on the line below it, stepped to the right. Words rise out from behind
// a mask line (nothing pops). The previous shot's last words (props.prev) stay up and leave as the new ones rise, so the slot rolls. A gold comet leads the eye
// from the accent word down to where the shot's drawing starts (props.comet.to). The drawing is mounted inside this piece (props.figure).
// props: base (story s at the shot start), words [[at1, 'cream line', at2, 'accent line'], ...] (story seconds), prev (same shape, shown from before the shot),
//        head [[storyAt, 'LABEL'], ...], fig ('03 / 11'), comet {to:[x,y], at: seconds into the shot}, figure (props of fig-draft)
export const meta = {duration: 4, live: true};
export const defaults = {base: 0, words: [[0, 'a rough', .12, 'draft.']], head: [[0, 'THE FIRST DRAFT']], fig: '01 / 11', comet: {to: [540, 800], at: .02}};
const L1_Y = 474, L2_Y = 678, LEFT = 72, STEP = 150;

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, id = st.uid('dg');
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

  // headline slot: every entry is two lines under a mask line; entries of the previous shot come first (already risen)
  const entries = [...(p.prev ? [[p.base - 5, p.prev[1], p.base - 5, p.prev[3]]] : []), ...p.words.map(w => [...w])];
  const lines = entries.map(([a1, s1, a2, s2], i, arr) => {
    const out = i + 1 < arr.length ? arr[i + 1][0] : 1e9, mk = (s, y, size, font, color, x0, at) => {
      const w = measure(s, size, {font}), x = x0 ?? LEFT, clipId = st.uid('hm'), cp = st.defs.append('clipPath').attr('id', clipId);
      cp.append('rect').attr('x', 0).attr('y', y - size * 1.0).attr('width', 1080).attr('height', size * 1.38);
      const gg = g.append('g').attr('clip-path', `url(#${clipId})`), n = text(gg, x, y, s, {font, size, color, opacity: 0}); return {gg, n, size, at, cx: x + w / 2, w};
    };
    const s1sz = Math.min(150, 100 * 936 / measure(s1, 100, {font: F.head})), l1 = mk(s1, L1_Y, s1sz, F.head, C.surface, LEFT, a1);
    const s2sz = Math.min(200, 100 * (936 - STEP) / measure(s2, 100, {font: F.italic})), l2 = mk(s2, L2_Y, s2sz, F.italic, C.accent, LEFT + STEP, a2);
    return {l1, l2, out};
  });
  const comet = g.append('g'), tail = pathD(comet, 'M0 0', {stroke: C.accent, sw: 7, op: .5}), head = comet.append('circle').attr('r', 12).attr('fill', C.glow);

  let fig = null; if (p.figure) { if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%'; el.appendChild(host); fig = mountFig(host, p.figure); }

  return {seek(t) {
    const T = p.base + t; fig?.seek(t);
    blobs[0].attr('cx', 540 + Math.sin(T * .31) * 300).attr('cy', 520 + Math.cos(T * .23) * 260); blobs[1].attr('cx', 860 + Math.sin(T * .27 + 2) * 240).attr('cy', 1250 + Math.cos(T * .35) * 300);
    blobs[2].attr('cx', 200 + Math.sin(T * .22 + 4) * 200).attr('cy', 900 + Math.cos(T * .29 + 1) * 380); grid.attr('transform', `translate(${((T * 9) % 90).toFixed(1)} ${((T * 13) % 90).toFixed(1)})`);
    let hd = p.head[0][1]; p.head.forEach(([at, s]) => { if (T >= at - .001) hd = s; }); headTxt.text(hd);
    draw(headRule, ease(span(T, 0, .8)), 936).attr('opacity', .6);
    lines.forEach(w => [w.l1, w.l2].forEach((l, j) => {
      const q = ease(span(T, w.out + j * .06, .22)), pin = RISE(span(T, l.at, .34));
      l.n.attr('opacity', (clamp(pin * 3) * (1 - clamp(q * 1.3))).toFixed(3)).attr('transform', `translate(0 ${((1 - pin) * l.size * .95 - q * l.size * .55).toFixed(1)})`);
    }));
    // the comet: the accent word on screen > the start of this shot's drawing
    const cur = [...lines].reverse().find(w => w.l1.at <= p.base + .3) ?? lines.at(-1), c = p.comet, q = span(t, c.at, .34), e = MAIN(q), x0 = cur.l2.cx, y0 = L2_Y + 34, x1 = c.to[0], y1 = c.to[1];
    const cx = lerp(x0, x1, e), cy = lerp(y0, y1, e) - Math.sin(Math.PI * e) * 30;
    comet.attr('opacity', q > 0 && q < 1 ? (1 - ease(span(q, .75, .25))).toFixed(3) : 0); head.attr('cx', cx).attr('cy', cy);
    tail.attr('d', `M${x0.toFixed(1)} ${y0}Q${(lerp(x0, cx, .5) + 24).toFixed(1)} ${(lerp(y0, cy, .5) - 40).toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)}`);
  }};
}
