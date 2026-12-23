import {C, F, text, span, clamp, glide, ease, POP, RISE} from '../../kit.js';
import {shell, promptBar, skel, lerp} from './_scene.js';

// Step 2, "línea de tiempo": the keyword is typed, then a vertical timeline draws itself: a spine, five event nodes with cards that glide in
// on the words "events that happen", and a gold playhead sweeps the whole line ("memorize exactly what happened"), lighting every node.
// Times are seconds from the overlay's start; node i lands at nodeAt + i * nodeStep.
export const meta = {duration: 7, live: true};
export const defaults = {num: '02', title: 'Timeline view', expandAt: .9, collapseAt: 6.5, rollOut: 6.95, drift: 0,
  barAt: 1.3, typeAt: 1.5, sendAt: 2.6, spineAt: 2.0, nodeAt: 2.2, nodeStep: .5, sweepAt: 5.0, sweepLen: 1.2, labels: ['Cause', 'Spark', 'Shift', 'Peak', 'Result']};

export function mount(el, props = defaults) {
  const T = {...defaults, ...props};
  return shell(el, T, (st, cg) => {
    const bar = promptBar(st, cg, {y: 478, barAt: T.barAt, sendAt: T.sendAt, parts: [{text: 'línea de tiempo', at: T.typeAt, dur: .8, color: C.accent}]});
    const X = 190, ys = T.labels.map((_, i) => 700 + i * 168), y0 = ys[0], y1 = ys.at(-1);
    cg.append('rect').attr('x', X - 4).attr('y', y0).attr('width', 8).attr('height', y1 - y0).attr('rx', 4).attr('fill', C.cream).attr('fill-opacity', .08);
    const spine = cg.append('rect').attr('x', X - 4).attr('width', 8).attr('rx', 4).attr('fill', C.cream).attr('fill-opacity', .55);
    const lit = cg.append('rect').attr('x', X - 4).attr('width', 8).attr('rx', 4).attr('fill', C.accent);
    const glowId = `${st.id}-tlg`, gl = st.defs.append('radialGradient').attr('id', glowId); gl.append('stop').attr('offset', 0).attr('stop-color', C.glow).attr('stop-opacity', .85); gl.append('stop').attr('offset', 1).attr('stop-color', C.glow).attr('stop-opacity', 0);
    const head = cg.append('circle').attr('r', 70).attr('fill', `url(#${glowId})`);
    const nodes = T.labels.map((lab, i) => {
      const y = ys[i], g = cg.append('g'), card = g.append('g');
      const body = card.append('rect').attr('x', 290).attr('y', y - 62).attr('width', 640).attr('height', 124).attr('rx', 30).attr('fill', C.ink).attr('fill-opacity', .9).attr('filter', st.url('lift'));
      const rim = card.append('rect').attr('x', 290.75).attr('y', y - 61.25).attr('width', 638.5).attr('height', 122.5).attr('rx', 29).attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .22).attr('stroke-width', 1.5);
      const tag = text(card, 330, y - 6, lab, {font: F.head, size: 58, color: C.cream});
      skel(card, 332, y + 22, 280 - i * 14, 12); skel(card, 332, y + 42, 190 + (i % 2) * 40, 10, C.cream, .2);
      const mono = text(card, 900, y - 14, String(i + 1).padStart(2, '0'), {font: F.mono, size: 26, color: C.muted, anchor: 'end', weight: 500});
      const link = g.append('rect').attr('x', X).attr('y', y - 3).attr('height', 6).attr('rx', 3).attr('fill', C.cream).attr('fill-opacity', .4);
      const ring = g.append('circle').attr('cx', X).attr('cy', y).attr('r', 30).attr('fill', C.deep).attr('stroke', C.cream).attr('stroke-width', 5);
      const dot = g.append('circle').attr('cx', X).attr('cy', y).attr('r', 11).attr('fill', C.cream);
      const chk = g.append('path').attr('d', `M${X - 12} ${y + 1} L${X - 3} ${y + 11} L${X + 14} ${y - 10}`).attr('fill', 'none').attr('stroke', C.deep).attr('stroke-width', 7).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
      return {g, card, body, rim, tag, link, ring, dot, chk, y};
    });
    return {seek(t) {
      bar.seek(t);
      const sp = clamp((t - T.spineAt) / ((T.nodeAt + (nodes.length - 1) * T.nodeStep) - T.spineAt + .1));
      spine.attr('y', y0).attr('height', Math.max(0, (y1 - y0) * ease(sp)));
      const swQ = clamp((t - T.sweepAt) / T.sweepLen), sy = lerp(y0, y1, ease(swQ));
      lit.attr('y', y0).attr('height', Math.max(0, sy - y0)).attr('opacity', swQ > 0 ? 1 : 0);
      head.attr('cx', X).attr('cy', sy).attr('opacity', swQ > 0 && swQ < 1 ? 1 : swQ >= 1 ? Math.max(0, 1 - (t - T.sweepAt - T.sweepLen) * 2.4) : 0);
      nodes.forEach((n, i) => {
        const at = T.nodeAt + i * T.nodeStep, q = POP(span(t, at, .4)), c = glide(span(t, at + .05, .5)), litQ = ease(clamp((sy - n.y + 30) / 60)) * (swQ > 0 ? 1 : 0);
        n.g.attr('opacity', t < at ? 0 : 1);
        n.card.attr('transform', `translate(${lerp(120, 0, c)} 0)`).attr('opacity', c);
        n.link.attr('width', 100 * c);
        n.ring.attr('transform', `translate(${X} ${n.y}) scale(${Math.max(0, q).toFixed(3)}) translate(${-X} ${-n.y})`).attr('fill', litQ > .5 ? C.accent : C.deep).attr('stroke', litQ > .5 ? C.glow : C.cream);
        n.dot.attr('opacity', litQ > .5 ? 0 : q); n.chk.attr('opacity', litQ);
        n.rim.attr('stroke', litQ > .5 ? C.accent : C.cream).attr('stroke-opacity', lerp(.22, .9, litQ));
        n.tag.attr('fill', litQ > .5 ? C.glow : C.cream);
      });
    }};
  });
}
