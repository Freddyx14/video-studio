import {C, STEP, stage, word, label, chip, fx, fit, capH, count, up, span, snap, glide, spring} from '../../kit.js';

// A statistic in huge heavy tabular type that counts up to its value with a soft spring pop and a faint glow; a tracked
// label rises under it and a small glass chip sits above. Pass the value as a string ('87%', '$4.2M', '10,000').
// Props: value, label, note, y (the figure's centre), size.
export const meta = {duration: 3.5, live: true};
export const defaults = {value: '87%', label: 'OF VIEWERS STAY', note: 'ILLUSTRATIVE', y: 1540, size: 300};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), {W} = st, v = String(props.value), y = props.y ?? 1540;
  const m = v.match(/-?[\d,]*\.?\d+/), unitS = m ? (v.slice(m.index + m[0].length)).trim() : '', pre = m ? v.slice(0, m.index) : '';
  const size = fit(v, W * .8, props.size ?? 300, {weight: 900, track: -.02}), cap = capH(size, {weight: 900});
  const num = st.root.append('text').attr('x', W / 2).attr('y', y + cap / 2).attr('text-anchor', 'middle').attr('fill', C.white).attr('filter', fx('lift')).style('font', `900 ${size}px Montserrat`).style('letter-spacing', '-0.02em').style('font-variant-numeric', 'tabular-nums');
  const lab = props.label ? word(st.root, up(props.label), W / 2, y + cap / 2 + 76, Math.min(48, fit(up(props.label), W * .8, 48)), {seed: 2, lift: true, glow: false}) : null;
  const tab = props.note ? chip(st, st.root, up(props.note), {x: W / 2, y: y - cap / 2 - 100, size: 18, dot: 'accent', align: 'middle'}) : null;
  const life = props.life ?? meta.duration, out = Math.max(1.2, life - .4);
  return {seek(t) {
    const q = snap(span(t, .05, 1)), a = glide(span(t, .02, .3)), b = glide(span(t, out, .35)), sc = .9 + .1 * spring(span(t, .02, .7));
    num.text(count(v, q)).attr('opacity', a * (1 - b)).attr('transform', `translate(${W / 2} ${y}) scale(${sc.toFixed(3)}) translate(${-W / 2} ${-y})`);
    lab?.seek(t, {at: .5, step: .025, hold: .06, out, outStep: .02});
    tab?.set(span(t, .25, .5) * (1 - snap(span(t, out, .3))));
  }};
}
