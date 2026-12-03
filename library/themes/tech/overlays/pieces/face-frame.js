import {C, STEP, stage, chip, faceAt, up, span, snap, glide, spring, mix} from '../../kit.js';

// Soft round-cornered crop marks that lock round the speaker's face and follow it (props.locate / track / box): four
// glowing corner brackets ease in from wider with a small settle, with a glass tag on the top-left bracket. The face itself
// is never covered. Props: tag, pad (extra room round the face, share of its size).
export const meta = {duration: 3, live: true};
export const defaults = {tag: 'SUBJECT 01', pad: .22};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), {W, H} = st, g = st.root.append('g').attr('stroke', C.white).attr('stroke-width', 6).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('fill', 'none').attr('filter', st.url('glow'));
  const corners = [0, 1, 2, 3].map(() => g.append('path'));
  const tg = props.tag ? st.root.append('g') : null, tc = props.tag ? chip(st, tg, up(props.tag), {x: 0, y: -62, size: 17, dot: 'accent', padX: 20}) : null;
  const life = props.life ?? meta.duration, out = Math.max(.6, life - .3);
  return {seek(t) {
    const f = faceAt(props, t), p = props.pad ?? .22, a = spring(span(t, 0, .6)), grow = mix(1.6, 1, Math.min(1.08, a)), fade = glide(span(t, 0, .25)) * (1 - glide(span(t, out, .3)));
    const cx = (f.x + f.w / 2) * W, cy = (f.y + f.h / 2) * H, hw = f.w * W * (.5 + p) * grow, hh = f.h * H * (.5 + p) * grow, L = Math.min(hw, hh) * .4, r = L * .5;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy], i) => { const x = cx + sx * hw, y = cy + sy * hh; corners[i].attr('d', `M${x - sx * L} ${y}H${x - sx * r}Q${x} ${y} ${x} ${y - sy * r}V${y - sy * L}`); });
    g.attr('opacity', fade);
    tg?.attr('transform', `translate(${cx - hw} ${cy - hh})`).attr('opacity', fade * glide(span(t, .25, .35)));
  }};
}
