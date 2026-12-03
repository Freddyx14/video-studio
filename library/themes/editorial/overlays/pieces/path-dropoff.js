import {C, span, mix, POP, RISE, MAIN, ease, hash, twoToneInk, twoToneGold} from '../../kit.js';
import {band, pill, stroke, setLine, sp, PANEL} from './_story2.js';

// "Most creators burn out before they get there": a road is drawn left to right (smooth) from a CONTENT flag to a
// BUSINESS flag. A stream of small figures (creators) walks it; most slow down and drop out (a red X) on the way,
// `survivors` of them reach the finish and turn gold.
// Props: dots (how many creators), survivors, labels {start, end}, begin (s, delay), walkFor (s per walk), x, y (centre), scale.
export const meta = {duration: 3.8, live: true};
export const defaults = {dots: 8, survivors: 1, labels: {start: 'CONTENT', end: 'BUSINESS'}, begin: .15, walkFor: 1.9, x: 540, y: 420, scale: 1};

const X0 = -380, X1 = 380;
const roadY = x => 70 + 34 * Math.sin((x - X0) / (X1 - X0) * Math.PI * 2);
const personD = 'M0,-44 m-10,0 a10,10 0 1,0 20,0 a10,10 0 1,0 -20,0 M-11,-30 h22 a6,6 0 0 1 6,6 v26 a4,4 0 0 1 -4,4 h-26 a4,4 0 0 1 -4,-4 v-26 a6,6 0 0 1 6,-6 z';

export function mount(el, props = defaults) {
  const p = {...defaults, ...props, labels: {...defaults.labels, ...(props.labels ?? {})}}, life = props.life ?? null, {root, place} = band(el, p, life);
  const ink = twoToneInk(), gold = twoToneGold(), n = Math.max(1, Math.round(p.dots)), ns = Math.min(n, Math.max(0, Math.round(p.survivors)));
  // road geometry (polyline, drawn progressively)
  const pts = []; for (let x = X0; x <= X1; x += 8) pts.push([x, roadY(x)]);
  const d = pts.map((q, i) => `${i ? 'L' : 'M'}${q[0]},${q[1].toFixed(1)}`).join(' ');
  const road = root.append('g');
  const edge = road.append('path').attr('fill', 'none').attr('stroke', ink).attr('stroke-width', 44).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  const bed = road.append('path').attr('fill', 'none').attr('stroke', PANEL).attr('stroke-width', 36).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  const dashes = road.append('g');
  const ds = []; for (let i = 0; i < pts.length - 1; i += 3) { const a = pts[i], b = pts[Math.min(i + 1, pts.length - 1)]; ds.push({x: a[0], l: dashes.append('line').attr('x1', a[0]).attr('y1', a[1]).attr('x2', b[0]).attr('y2', b[1]).attr('stroke', C.cream).attr('stroke-opacity', .8).attr('stroke-width', 4)}); }
  const partial = q => { const k = Math.max(2, Math.round(q * (pts.length - 1)) + 1); return pts.slice(0, k).map((s, i) => `${i ? 'L' : 'M'}${s[0]},${s[1].toFixed(1)}`).join(' '); };
  // flags
  const flagS = root.append('g').attr('transform', `translate(${X0} ${roadY(X0)})`), flagE = root.append('g').attr('transform', `translate(${X1} ${roadY(X1)})`);
  for (const [fg, fin] of [[flagS, false], [flagE, true]]) {
    stroke(fg, 7).attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', -160);
    if (!fin) fg.append('path').attr('d', 'M3,-160 L88,-136 L3,-112 Z').attr('fill', PANEL).attr('stroke', ink).attr('stroke-width', 5).attr('stroke-linejoin', 'round');
    else for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) fg.append('rect').attr('x', 3 + c * 22).attr('y', -160 + r * 22).attr('width', 22).attr('height', 22).attr('fill', (r + c) % 2 ? PANEL : C.cream).attr('stroke', ink).attr('stroke-width', 2);
  }
  const pS = pill(root, String(p.labels.start), {size: 36, pad: 24}), pE = pill(root, String(p.labels.end), {size: 36, pad: 24});
  const labS = pS.g, labE = pE.g, ly = -150;
  // creators: survivors spread evenly across the line-up, the rest drop at a seeded point of the road
  const surv = new Set(); for (let k = 0; k < ns; k++) surv.add(Math.min(n - 1, Math.floor((k + .6) * n / Math.max(1, ns))));
  const dots = Array.from({length: n}, (_, i) => {
    const s = surv.has(i), stop = s ? 1 : .22 + .6 * hash(i, 3), g = root.append('g'), body = g.append('g');
    const fig = body.append('path').attr('d', personD).attr('fill', ink).attr('fill-rule', 'nonzero');
    const xg = root.append('g'); stroke(xg, 9, C.red).attr('x1', -15).attr('y1', -15).attr('x2', 15).attr('y2', 15); stroke(xg, 9, C.red).attr('x1', 15).attr('y1', -15).attr('x2', -15).attr('y2', 15);
    return {g, body, fig, xg, s, stop, start: p.begin + .75 + i * .13};
  });

  return {seek(t) {
    place(t);
    const b = p.begin, rq = MAIN(sp(t, b, 20));
    const dd = partial(rq); edge.attr('d', dd); bed.attr('d', dd);
    ds.forEach(o => o.l.attr('opacity', (o.x - X0) / (X1 - X0) <= rq - .02 ? 1 : 0));
    flagS.attr('opacity', ease(sp(t, b, 6)).toFixed(3)).attr('transform', `translate(${X0} ${roadY(X0)}) scale(${Math.max(0, POP(sp(t, b, 9))).toFixed(3)})`);
    const fe = Math.max(0, POP(sp(t, b + .5, 9)));
    flagE.attr('transform', `translate(${X1} ${roadY(X1)}) scale(${fe.toFixed(3)})`).attr('opacity', fe > .01 ? 1 : 0);
    labS.attr('transform', `translate(${X0 + pS.w / 2 - 36} ${ly + (1 - RISE(sp(t, b + .1, 9))) * 26})`).attr('opacity', RISE(sp(t, b + .1, 6)).toFixed(3));
    labE.attr('transform', `translate(${X1 - pE.w / 2 + 36} ${ly + (1 - RISE(sp(t, b + .55, 9))) * 26})`).attr('opacity', RISE(sp(t, b + .55, 6)).toFixed(3));
    for (const o of dots) {
      const q = span(t, o.start, p.walkFor * o.stop), prog = MAIN(q) * o.stop, x = mix(X0 + 30, X1 - 30, prog), y = roadY(x);
      const born = ease(span(t, o.start - .05, .12)), moving = q > 0 && q < 1;
      const bob = moving ? Math.abs(Math.sin(t * 13 + o.start * 7)) * 5 * Math.sin(Math.PI * q) : 0;
      const dead = !o.s && q >= 1, dq = dead ? span(t, o.start + p.walkFor * o.stop, .22) : 0;
      const win = o.s && q >= 1, wq = win ? Math.max(0, POP(span(t, o.start + p.walkFor, .25))) : 0;
      o.fig.attr('fill', win ? gold : ink);
      o.g.attr('transform', `translate(${x.toFixed(1)} ${(y - 6 - bob).toFixed(1)}) scale(${(1.7 * (win ? 1 + .22 * Math.sin(Math.PI * Math.min(1, wq)) : 1)).toFixed(3)})`)
        .attr('opacity', (born * (1 - ease(dq))).toFixed(3));
      // dead creators slump (shrink) as the X pops
      o.body.attr('transform', `scale(1 ${(1 - .45 * ease(dq)).toFixed(3)}) rotate(${(dq * 14).toFixed(1)})`);
      const xp = Math.max(0, POP(span(t, o.start + p.walkFor * o.stop, .2))), xfade = 1 - ease(span(t, o.start + p.walkFor * o.stop + .8, .3));
      o.xg.attr('transform', `translate(${x.toFixed(1)} ${(y - 50).toFixed(1)}) scale(${(1.5 * xp).toFixed(3)})`).attr('opacity', dead ? xfade.toFixed(3) : 0);
    }
  }};
}
