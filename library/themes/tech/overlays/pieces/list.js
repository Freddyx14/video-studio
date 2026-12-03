import {C, F, STEP, stage, word, mono, rule, glass, fx, grad, fit, capH, up, pad, span, snap, glide, spring} from '../../kit.js';

// A list in heavy capitals, one item per beat (`step` s apart): a glowing number chip, the item rising letter by letter
// and a soft gradient line growing under it. Lower part of the frame by default. Props: items, x, y (top), step, size, numbered.
export const meta = {duration: 5, live: true};
export const defaults = {items: ['LIGHT', 'FRAME', 'MOTION', 'CUT'], x: 72, y: 1340, step: .5, size: 92, numbered: true};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), items = [].concat(props.items).map(up), x = props.x ?? 72, y = props.y ?? 1340;
  const size = fit(items, 820, props.size ?? 92), cap = capH(size), pitch = cap * 1.75, nx = props.numbered === false ? x : x + 96;
  const rows = items.map((it, i) => {
    const by = y + cap + i * pitch, g = st.root.append('g');
    if (props.numbered !== false) { glass(st, g, {x, y: by - cap * .78, w: 74, h: 54, r: 27, shadow: false}); mono(g, x + 37, by - cap * .78 + 36, pad(i + 1), {size: 24, anchor: 'middle', color: C.white}); }
    const wd = word(st.root, it, nx, by, size, {anchor: 'start', order: 'left', seed: i, lift: true});
    const x1 = nx + Math.min(820, 300), r = rule(st.root, nx, by + 24, x1, by + 24, {width: 4, color: grad(st, 'li' + i, [C.accent, [1, C.violet, 0]], {x1: nx, x2: x1, user: true})});
    return {g, w: wd, r, at: .05 + i * (props.step ?? .5)};
  });
  const life = props.life ?? meta.duration, out = Math.max(rows.at(-1).at + .6, life - .45);
  return {seek(t) {
    rows.forEach((r, i) => {
      const o = out + i * .04, a = glide(span(t, r.at, .4)) * (1 - glide(span(t, o, .3)));
      r.g.attr('opacity', a).attr('transform', `translate(0 ${((1 - spring(span(t, r.at, .5))) * 24).toFixed(1)})`);
      r.w.seek(t, {at: r.at, step: .03, hold: .06, out: o, outStep: .02});
      r.r.range(snap(span(t, o, .3)), snap(span(t, r.at + .12, .5)));
    });
  }};
}
