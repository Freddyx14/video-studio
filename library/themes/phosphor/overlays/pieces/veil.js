import {C, stage, veil, scanlines, tone, span, ease, leave} from '../../kit.js';

// A night shade for type on footage: a dark gradient from the top and/or bottom of the frame with fine scanlines in it
// and a faint lime scan line drifting through. Nothing else. Props: top, bottom (shares of the frame height, 0 = none),
// color (paper = night | ink | wine), strength.
export const meta = {duration: 4, live: true};
export const defaults = {top: .32, bottom: 0, color: 'paper', strength: .92};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), top = props.top ?? .32, bottom = props.bottom ?? 0, color = props.color === 'ink' ? C.maroon : tone(props.color ?? 'paper');
  const root = st.root.append('g'); veil(st, root, {top, bottom, color, strength: props.strength ?? .92});
  const zones = [top ? [0, 1920 * top, 1] : null, bottom ? [1920 * (1 - bottom), 1920 * bottom, -1] : null].filter(Boolean).map(([y, h, dir]) => {
    scanlines(root, {y: dir > 0 ? y : y + h * .25, w: 1080, h: h * .75, step: 8, color: C.ink, opacity: .05});
    return {y, h, dir, scan: root.append('rect').attr('width', 1080).attr('height', 3).attr('fill', C.crimson)};
  });
  const life = props.life ?? meta.duration;
  return {seek(t) {
    root.attr('opacity', ease(span(t, 0, .25)) * (1 - ease(leave(t, life, .35))));
    for (const z of zones) { const u = (t * .45) % 1, k = z.dir > 0 ? u * .8 : 1 - u * .8; z.scan.attr('y', z.y + z.h * k).attr('opacity', .45 * Math.sin(Math.PI * u)); }
  }};
}
