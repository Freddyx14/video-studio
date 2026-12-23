import {C, F, text, span, clamp, glide, ease, POP, RISE, MAIN} from '../../kit.js';
import {shell, lerp} from './_scene.js';

// Step 3, "exploded view": a stack of five rounded isometric slabs pops in closed, EXPLODES apart along a dashed axis ("schematic"), labels
// call out each part, a gold pulse climbs the axis through every layer ("how it works"), then the layers drop back together one by one
// ("how it's built"). Times are seconds from the overlay start.
export const meta = {duration: 7, live: true};
export const defaults = {num: '03', title: 'Exploded view', expandAt: .9, collapseAt: 6.6, rollOut: 7.05, drift: 0,
  stackAt: 1.6, explodeAt: 2.3, explodeLen: .9, labelAt: 3.3, labelStep: .15, pulseAt: 4.3, pulseLen: 1.5, buildAt: 5.6, buildStep: .3,
  parts: ['cover', 'chips', 'core', 'wiring', 'base']};

const SW = 330, TH = 26, SKY = .52;   // slab edge, thickness, iso squash

export function mount(el, props = defaults) {
  const T = {...defaults, ...props};
  return shell(el, T, (st, cg) => {
    const CX = 470, n = T.parts.length, openGap = 150, closedGap = 34, baseY = 1230;
    const gid = st.id + '-slab', mk = (name, a, b) => { const gr = st.defs.append('linearGradient').attr('id', `${gid}${name}`).attr('x1', 0).attr('y1', 0).attr('x2', 1).attr('y2', 1); gr.append('stop').attr('offset', 0).attr('stop-color', a); gr.append('stop').attr('offset', 1).attr('stop-color', b); };
    mk('0', C.muted, C.umber); mk('1', C.rose, C.wine); mk('2', C.glow, C.accent); mk('3', C.umber, C.ink); mk('4', C.cream, C.rose);
    const axis = cg.append('line').attr('x1', CX).attr('x2', CX).attr('stroke', C.cream).attr('stroke-opacity', .5).attr('stroke-width', 3).attr('stroke-dasharray', '4 14').attr('stroke-linecap', 'round');
    const pulse = cg.append('circle').attr('cx', CX).attr('r', 18).attr('fill', C.glow).attr('filter', st.url('halo'));
    // layer i: 0 = top (cover) ... n-1 = bottom (base). Drawn bottom first.
    const ES = {cover: 'tapa', chips: 'chips', core: 'núcleo', wiring: 'cables', base: 'base'};     // the names pick each layer's drawing; these are what shows
    const layers = T.parts.map((name, i) => {
      const g = cg.append('g'), slab = g.append('g').attr('transform', `translate(${CX} 0) scale(1 ${SKY}) rotate(45)`);
      const s = SW / 1.414;
      const side = slab.append('rect').attr('x', -s / 2).attr('y', -s / 2 + TH / SKY * .7).attr('width', s).attr('height', s).attr('rx', 38).attr('fill', C.deep).attr('fill-opacity', .9);
      const top = slab.append('rect').attr('x', -s / 2).attr('y', -s / 2).attr('width', s).attr('height', s).attr('rx', 38).attr('fill', `url(#${gid}${4 - i})`).attr('fill-opacity', i === 0 ? .55 : 1);
      slab.append('rect').attr('x', -s / 2 + 1.5).attr('y', -s / 2 + 1.5).attr('width', s - 3).attr('height', s - 3).attr('rx', 37).attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .5).attr('stroke-width', 3);
      const det = slab.append('g');
      if (name === 'chips') [[-.22, -.22], [.14, -.2], [-.2, .16], [.16, .14]].forEach(([a, b]) => det.append('rect').attr('x', a * s - 30).attr('y', b * s - 30).attr('width', 60).attr('height', 60).attr('rx', 14).attr('fill', C.deep).attr('fill-opacity', .75));
      else if (name === 'core') { det.append('rect').attr('x', -s * .27).attr('y', -s * .27).attr('width', s * .54).attr('height', s * .54).attr('rx', 28).attr('fill', C.deep).attr('fill-opacity', .85); det.append('rect').attr('x', -s * .16).attr('y', -s * .16).attr('width', s * .32).attr('height', s * .32).attr('rx', 18).attr('fill', C.glow); }
      else if (name === 'wiring') for (let k = -2; k <= 2; k++) { det.append('rect').attr('x', -s * .38).attr('y', k * 40 - 6).attr('width', s * .76).attr('height', 12).attr('rx', 6).attr('fill', C.accent).attr('fill-opacity', .8); det.append('circle').attr('cx', -s * .38 + 26 + (k + 2) * 40).attr('cy', k * 40).attr('r', 12).attr('fill', C.cream); }
      else if (name === 'base') for (let k = 1; k <= 3; k++) det.append('rect').attr('x', -s / 2 + k * 26).attr('y', -s / 2 + k * 26).attr('width', s - k * 52).attr('height', s - k * 52).attr('rx', 26 - k * 4).attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .35).attr('stroke-width', 5);
      else { det.append('rect').attr('x', -s * .35).attr('y', -s * .35).attr('width', s * .7).attr('height', s * .7).attr('rx', 26).attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .8).attr('stroke-width', 6); det.append('path').attr('d', `M${-s * .3} ${-s * .08} L${s * .08} ${-s * .3}`).attr('stroke', C.cream).attr('stroke-opacity', .9).attr('stroke-width', 10).attr('stroke-linecap', 'round'); }
      // callout label
      const lab = g.append('g'), w = 40 + name.length * 22;
      const leader = lab.append('line').attr('stroke', C.cream).attr('stroke-opacity', .55).attr('stroke-width', 2.5);
      const pill = lab.append('rect').attr('rx', 28).attr('height', 56).attr('width', w).attr('fill', C.ink).attr('fill-opacity', .92).attr('stroke', C.cream).attr('stroke-opacity', .3).attr('stroke-width', 1.5);
      const lt = text(lab, 0, 0, ES[name] ?? name, {font: F.sans, size: 30, weight: 600, color: C.cream, anchor: 'middle'});
      const ld = lab.append('circle').attr('r', 7).attr('fill', C.accent);
      return {g, slab, side, top, lab, leader, pill, lt, ld, w, i, name};
    });
    for (const l of layers.slice().reverse()) l.g.raise();    // the base (last) goes to the back, the cover (first) ends on top
    return {seek(t) {
      const open = MAIN(span(t, T.explodeAt, T.explodeLen)), pop = POP(span(t, T.stackAt, .5));
      const pulseQ = clamp((t - T.pulseAt) / T.pulseLen);
      axis.attr('y1', baseY - (n - 1) * openGap - 150).attr('y2', baseY + 40).attr('opacity', open * (1 - ease(span(t, T.buildAt + n * T.buildStep, .2))));
      const yOf = i => {
        const bq = ease(span(t, T.buildAt + (n - 1 - i) * T.buildStep, .5));   // bottom drops first? no: the layer above drops onto the one below, so base is fixed, then chips... top last
        const gap = lerp(closedGap, openGap, open) , ghost = i === n - 1 ? 0 : 1;
        const gapNow = lerp(gap, closedGap, bq * ghost);
        return baseY - (n - 1 - i) * gapNow;
      };
      const ys = layers.map(l => yOf(l.i));
      layers.forEach(l => {
        const y = ys[l.i], q = Math.max(0, pop);
        l.g.attr('opacity', t < T.stackAt ? 0 : 1);
        l.slab.attr('transform', `translate(${CX} ${y + (1 - q) * 80}) scale(${lerp(.7, 1, q)} ${lerp(.7, 1, q) * SKY}) rotate(45)`);
        const lq = POP(span(t, T.labelAt + (n - 1 - l.i) * T.labelStep, .4)) * (1 - ease(span(t, T.buildAt + (n - 1 - l.i) * T.buildStep - .1, .3))), side = l.i % 2 ? 1 : 1;
        const lx = CX + SW / 2 + 70, ly = y;
        l.lab.attr('opacity', Math.min(1, Math.max(0, lq)));
        l.leader.attr('x1', CX + SW * .36).attr('y1', y).attr('x2', lx - 14 + (1 - lq) * 30).attr('y2', ly).attr('opacity', lq);
        l.pill.attr('x', lx).attr('y', ly - 28); l.lt.attr('x', lx + l.w / 2 + 12).attr('y', ly + 10); l.ld.attr('cx', lx + 24).attr('cy', ly);
        // pulse lights the slab it passes
        const py = lerp(baseY + 20, ys[0] - 60, ease(pulseQ)), near = clamp(1 - Math.abs(py - y) / 90) * (pulseQ > 0 && pulseQ < 1 ? 1 : 0);
        l.top.attr('stroke', C.glow).attr('stroke-width', near * 9).attr('stroke-opacity', near);
      });
      const py = lerp(baseY + 20, ys[0] - 60, ease(pulseQ));
      pulse.attr('cy', py).attr('opacity', pulseQ > 0 && pulseQ < 1 ? 1 : 0).attr('r', 18 + 6 * Math.sin(t * 14));
    }};
  });
}
