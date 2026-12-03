import {C, F, stage, glass, label, mono, fx, pad, up, span, glide} from '../../kit.js';

// A running frame number in Space Mono inside a frosted glass pill, with a softly pulsing glowing dot and a tracked
// format tag under it, in a corner. Can run a whole clip. Props: x, y, align left|right, fps, start (first frame), tag.
export const meta = {duration: 6, live: true};
export const defaults = {x: 1008, y: 1760, align: 'right', fps: 24, start: 1, tag: '9:16 / 24 FPS'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), right = props.align !== 'left', x = props.x ?? 1008, y = props.y ?? 300;
  const w = 290, h = 74, x0 = right ? x - w : x, g = st.root.append('g');
  glass(st, g, {x: x0, y: y - 50, w, h, r: h / 2});
  const dot = g.append('circle').attr('cx', x0 + 38).attr('cy', y - 50 + h / 2).attr('r', 8).attr('fill', C.signal).attr('filter', fx('glow'));
  const num = mono(g, x0 + 66, y - 50 + h / 2 + 11, '', {size: 32});
  const tag = props.tag ? label(g, right ? x : x0, y + 44, up(props.tag), {size: 18, anchor: right ? 'end' : 'start', track: .32, opacity: .85, lift: true}) : null;
  return {seek(t) {
    const life = props.life, a = glide(span(t, .05, .4)) * (life ? 1 - glide(span(t, life - .3, .25)) : 1);
    num.select('tspan').text('FR ' + pad(Math.floor(t * (props.fps ?? 24)) + (props.start ?? 1), 4));
    dot.attr('opacity', .45 + .55 * (.5 + .5 * Math.sin(t * Math.PI * 2 / .8)));
    g.attr('opacity', a);
  }};
}
