import {C, stage, chip, fx, faceAt, span, snap, glide} from '../../kit.js';

// The lights go out and only the speaker stays lit: a dark veil falls over the frame with a soft feathered oval cut out round the face; the
// oval starts wide and tightens, a faint accent rim glows along its edge. Props: box (face as fractions of the frame, or `track`/`locate`), tag, dark (0-1).
export const meta = {duration: 4, live: true};
export const defaults = {tag: 'LIGHTS OUT', dark: .82};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W, H} = st, mid = st.uid('spot');
  const m = st.defs.append('mask').attr('id', mid).attr('maskUnits', 'userSpaceOnUse').attr('x', -400).attr('y', -400).attr('width', 1900).attr('height', 2800);
  m.append('rect').attr('x', -400).attr('y', -400).attr('width', 1900).attr('height', 2800).attr('fill', C.white);
  const hole = m.append('ellipse').attr('fill', C.ink).attr('filter', fx('blur'));
  st.root.append('rect').attr('x', 0).attr('y', 0).attr('width', W).attr('height', H).attr('fill', C.ink).attr('mask', `url(#${mid})`).attr('class', 'sp-veil');
  const veil = st.root.select('.sp-veil'), rim = st.root.append('ellipse').attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 5).attr('filter', fx('glowSoft'));
  const tag = chip(st, st.root, p.tag, {x: W / 2, y: 262, size: 22, dot: 'accent', align: 'middle'});
  const life = props.life ?? meta.duration, out = Math.max(1.8, life - .6);
  return {seek(t) {
    const b = faceAt(props.box || props.track || props.locate ? props : {box: {x: .3, y: .3, w: .4, h: .22}}, t), cx = (b.x + b.w / 2) * 1080, cy = (b.y + b.h / 2) * 1920 + 10;
    const on = glide(span(t, .15, .5)) * (1 - glide(span(t, out, .5))), q = snap(span(t, .2, .9)), grow = 1 - snap(span(t, out, .5)), k = (1 + (1 - q) * 1.5) + (1 - grow) * 1.5, rx = 330 * k, ry = 470 * k;
    veil.attr('opacity', p.dark * on);
    hole.attr('cx', cx).attr('cy', cy).attr('rx', rx).attr('ry', ry);
    rim.attr('cx', cx).attr('cy', cy).attr('rx', rx * .96).attr('ry', ry * .96).attr('opacity', .45 * on * q);
    tag.set(span(t, .3, .5) * (1 - snap(span(t, out, .3))));
  }};
}
