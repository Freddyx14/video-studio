import {C, F, text, clamp, span, mix, FR, POP, RISE, ease, leave} from '../../kit.js';

// Shared helpers of the "story1" group (money-five, battery-burnout, platform-payout): one merlot panel that pops in, holds
// a scene drawn in local coordinates centred on (0,0), and leaves fast by `life`.
export const PANEL = C.ink;
export const GOLD_DARK = C.clay;
export const LIVE = C.accent;          // the "full charge" colour (the accent, so it reads on the panel)
export const lerp = mix;
export const sp = (t, start, frames) => span(t, start, FR(frames));
/** 0..1..0 bell: rises over `up` seconds from `start`, falls over `down` after `hold`. */
export const bell = (t, a, b) => { const q = clamp((t - a) / (b - a)); return Math.sin(Math.PI * q); };

/** The panel shell. Returns {content, set(t)}: set places the whole group (pop in at `begin`, quick exit by `life`).
 *  Local coordinates: content is centred on (0,0); the panel is w x h. */
export function shell(st, {x = 540, y = 415, w = 900, h = 340, scale = 1, begin = .2, life = null, radius = 14} = {}) {
  const g = st.root.append('g').attr('opacity', 0), cid = st.uid('sh');
  g.append('rect').attr('x', -w / 2).attr('y', -h / 2).attr('width', w).attr('height', h).attr('rx', radius).attr('fill', PANEL);
  const content = g.append('g');
  g.append('rect').attr('x', -w / 2).attr('y', -h / 2).attr('width', w).attr('height', h).attr('rx', radius).attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .15).attr('stroke-width', 3);
  return {g, content, w, h, set(t) {
    const inn = POP(sp(t, begin, 5), 1.15), a = ease(sp(t, begin, 3)), out = ease(leave(t, life, .25));
    const s = scale * Math.max(0, inn) * (1 - .1 * out);
    g.attr('opacity', (a * (1 - out)).toFixed(3)).attr('transform', `translate(${x} ${y}) scale(${s.toFixed(4)})`);
    return a * (1 - out) > .001;
  }};
}

/** A gold coin of radius r with a merlot $ on it, centred on 0,0. */
export function coin(parent, r, {glyph = '$', face = C.gold, rim = GOLD_DARK, ink = PANEL} = {}) {
  const gr = parent.append('g');
  gr.append('circle').attr('r', r).attr('fill', face).attr('stroke', rim).attr('stroke-width', r * .1);
  gr.append('circle').attr('r', r * .74).attr('fill', 'none').attr('stroke', rim).attr('stroke-width', r * .05).attr('stroke-opacity', .6);
  text(gr, 0, r * .4, glyph, {font: F.grot, weight: 900, size: r * 1.15, anchor: 'middle', color: ink});
  return gr;
}

/** Generic placeholder glyphs for platform tiles, centred on 0,0 in a box of s. */
export function glyphPlay(parent, s, color) { return parent.append('path').attr('d', `M${-s * .3},${-s * .42} L${s * .5},0 L${-s * .3},${s * .42} Z`).attr('fill', color).attr('stroke', color).attr('stroke-width', s * .1).attr('stroke-linejoin', 'round'); }
export function glyphHeart(parent, s, color) { const k = s / 14; return parent.append('path').attr('d', `M0,${5 * k} C${-8 * k},${-1 * k} ${-5 * k},${-8 * k} 0,${-3.5 * k} C${5 * k},${-8 * k} ${8 * k},${-1 * k} 0,${5 * k} Z`).attr('fill', color).attr('stroke', color).attr('stroke-width', s * .08).attr('stroke-linejoin', 'round'); }
export function glyphCamera(parent, s, color, ground) {
  const g = parent.append('g');
  g.append('rect').attr('x', -s * .5).attr('y', -s * .32).attr('width', s).attr('height', s * .7).attr('rx', s * .12).attr('fill', color);
  g.append('rect').attr('x', -s * .22).attr('y', -s * .46).attr('width', s * .44).attr('height', s * .2).attr('rx', s * .06).attr('fill', color);
  g.append('circle').attr('cx', 0).attr('cy', s * .03).attr('r', s * .22).attr('fill', ground);
  g.append('circle').attr('cx', 0).attr('cy', s * .03).attr('r', s * .11).attr('fill', color);
  return g;
}
export function glyphPerson(parent, s, color) {
  const g = parent.append('g');
  g.append('circle').attr('cx', 0).attr('cy', -s * .22).attr('r', s * .2).attr('fill', color);
  g.append('path').attr('d', `M${-s * .38},${s * .45} C${-s * .38},${s * .05} ${-s * .2},${s * .02} 0,${s * .02} C${s * .2},${s * .02} ${s * .38},${s * .05} ${s * .38},${s * .45} Z`).attr('fill', color);
  return g;
}
