import {C, stage, hash, span, FR, POP, MAIN, ease} from '../../kit.js';
import {tintPair, gradient, lerpRect, holePath, focalFor} from './_frames.js';

// A wall of tiles on merlot: the frame shrinks (4 f) into the centre tile (a see-through window, the footage shows there), the other
// tiles pop in around it 1 f apart (back-out overshoot, seeded order and tints), hold, then the camera zooms back into the centre tile
// to full frame (3 f). Placeholder tiles are generic tinted pictures, not real content.
// Props: cols, rows, gap, seed, at (shrink start, s), zoomAt (zoom-back start, s), margin.
export const meta = {duration: 2.2, live: true};
export const defaults = {cols: 3, rows: 3, gap: 30, seed: 4, margin: 60, begin: .2, zoomAt: 1.9};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), W = 1080, H = 1920, life = props.life ?? meta.duration;
  const {cols, rows, gap} = p, tw = Math.min((W - 2 * p.margin - (cols - 1) * gap) / cols, (H - 2 * p.margin - (rows - 1) * gap) * 9 / 16 / rows), th = tw * 16 / 9;
  const ci = Math.floor(cols / 2), cj = Math.floor(rows / 2), ox = W / 2 - tw / 2 - ci * (tw + gap), oy = H / 2 - th / 2 - cj * (th + gap);
  const tile = {x: ox + ci * (tw + gap), y: oy + cj * (th + gap), w: tw, h: th}, FULL = {x: 0, y: 0, w: W, h: H}, {k, fx, fy} = focalFor(tile, W);
  const scene = st.root.append('g'), sheet = scene.append('path').attr('fill', C.ink).attr('fill-rule', 'evenodd');
  // pop order: every other tile, ranked by a seeded hash
  const others = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (i !== ci || j !== cj) others.push({i, j, key: hash(j * cols + i, p.seed)});
  others.sort((a, b) => a.key - b.key);
  const tiles = others.map((o, n) => {
    const cx = ox + o.i * (tw + gap) + tw / 2, cy = oy + o.j * (th + gap) + th / 2, id = o.j * cols + o.i, pair = tintPair('seed', id, p.seed);
    const g = scene.append('g'), tilt = (hash(id, p.seed + 3) - .5) * 6;
    const body = g.append('g');
    const cid = st.uid('tile');
    st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', -tw / 2).attr('y', -th / 2).attr('width', tw).attr('height', th).attr('rx', 14);
    const cl = body.append('g').attr('clip-path', `url(#${cid})`);
    cl.append('rect').attr('x', -tw / 2).attr('y', -th / 2).attr('width', tw).attr('height', th).attr('fill', gradient(st, pair));
    const px = (hash(id, p.seed + 5) - .5) * tw * .3;
    cl.append('circle').attr('cx', px).attr('cy', -th * .06).attr('r', tw * .2).attr('fill', C.surface).attr('opacity', .6);
    cl.append('path').attr('d', `M${px - tw * .34} ${th * .3} Q${px} ${th * .02} ${px + tw * .34} ${th * .3}Z`).attr('fill', C.surface).attr('opacity', .45);
    cl.append('rect').attr('x', -tw / 2).attr('y', th / 2 - th * .16).attr('width', tw).attr('height', th * .16).attr('fill', C.ink).attr('opacity', .35);
    cl.append('rect').attr('x', -tw / 2 + 22).attr('y', th / 2 - th * .1).attr('width', tw * (.35 + hash(id, p.seed + 9) * .3)).attr('height', 10).attr('rx', 5).attr('fill', C.surface).attr('opacity', .85);
    body.append('rect').attr('x', -tw / 2).attr('y', -th / 2).attr('width', tw).attr('height', th).attr('rx', 14).attr('fill', 'none').attr('stroke', C.surface).attr('stroke-opacity', .35).attr('stroke-width', 2);
    return {g, cx, cy, tilt, n};
  });
  const outline = scene.append('rect').attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .5).attr('stroke-width', 3).attr('rx', 6);
  const zoomAt = Math.min(p.zoomAt, life - FR(3) - FR(1)), t0 = p.begin + FR(4) + FR(1);
  return {seek(t) {
    const sp = MAIN(span(t, p.begin, FR(4))), ze = MAIN(span(t, zoomAt, FR(3))), s = Math.pow(k, ze);
    const hole = lerpRect(FULL, tile, sp);
    scene.attr('opacity', t < p.begin ? 0 : 1).attr('transform', `translate(${fx} ${fy}) scale(${s.toFixed(5)}) translate(${-fx} ${-fy})`);
    sheet.attr('d', holePath(hole));
    outline.attr('x', hole.x).attr('y', hole.y).attr('width', hole.w).attr('height', hole.h).attr('opacity', sp < 1 ? 0 : 1);
    for (const o of tiles) {
      const a = t0 + o.n * FR(1), q = span(t, a, FR(5)), sc = Math.max(0, POP(q, 1.7));
      o.g.attr('opacity', ease(span(t, a, FR(2))).toFixed(3)).attr('transform', `translate(${o.cx.toFixed(1)} ${o.cy.toFixed(1)}) rotate(${(o.tilt * (1 - q)).toFixed(2)}) scale(${sc.toFixed(3)})`);
    }
  }};
}
