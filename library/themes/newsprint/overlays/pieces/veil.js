import {stage, veil, tone, span, ease, leave, clamp} from '../../kit.js';

// A printed ground for objects on footage: halftone dots swarm in from the top and/or bottom edge over a light wash,
// big at the edge and shrinking away, and keep drifting. Props: top, bottom (shares of the frame height, 0 = none),
// color (paper|ink|wine), strength.
export const meta = {duration: 4, live: true};
export const defaults = {top: .32, bottom: 0, color: 'paper', strength: .85};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), color = props.color ?? 'paper', strength = props.strength ?? .85, life = props.life ?? meta.duration, cell = 40;
  const wash = veil(st, st.root, {top: props.top ?? .32, bottom: props.bottom ?? 0, color, strength: strength * .6});
  const bands = [[props.top ?? .32, 0], [props.bottom ?? 0, 1]].filter(b => b[0] > 0).map(([share, bot]) => {
    const n = Math.ceil(1920 * share / cell), g = st.root.append('g').attr('fill', tone(color)).attr('opacity', strength);
    return {bot, rows: Array.from({length: n}, (_, j) => { const r = cell * .66 * Math.pow(1 - j / n, 1.4), y = bot ? 1920 - (j + .3) * cell : (j + .3) * cell;
      let d = ''; for (let i = -2; i <= 1080 / cell + 2; i++) { const x = i * cell + (j % 2) * cell / 2; d += `M${(x - r).toFixed(1)} ${y}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0z`; }
      return {p: g.append('path').attr('d', d), j}; })};
  });
  return {seek(t) {
    const o = leave(t, life, .35);
    wash.attr('opacity', ease(span(t, 0, .3)) * (1 - ease(o)));
    for (const b of bands) for (const r of b.rows) { const a = ease(span(t, r.j * .016, .3)), x = (t * 14) % cell * (r.j % 2 ? 1 : -1) - (1 - a) * 200 - o * o * 1300;
      r.p.attr('transform', `translate(${x.toFixed(1)} ${((1 - a) * (b.bot ? 60 : -60)).toFixed(1)})`).attr('opacity', clamp(a * (1 - o * .6))); }
  }};
}
