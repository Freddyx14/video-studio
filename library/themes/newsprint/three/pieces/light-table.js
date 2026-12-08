import {stage3, fonts, printTexture, stickyTexture, stampTexture, plate, tape, marker, shade, hash, span, smooth, easeIn, mix, POP} from './_scene.js';

// A pinboard: sticky notes and taped halftone prints slap down onto it one after another, each rocking to rest; then
// the chosen one is lifted, circled in red marker and stamped while the camera pushes in. "Choosing the shot", "all
// the ideas", "this one".
// Props: cols, rows, pick (index of the chosen one, -1 for none), color (marker), field (ground), clear.
export const meta = {duration: 8};
export const defaults = {clear: false, field: 'stone', cols: 4, rows: 3, pick: 5, color: 'crimson'};

export async function mount(el, props = defaults) {
  await fonts();
  const s = stage3(el, props, {fov: 28}), {T, scene, camera} = s, cols = Math.max(2, Math.min(6, props.cols ?? 4)), rows = Math.max(1, Math.min(5, props.rows ?? 3)), board = new T.Group(); scene.add(board);
  const gx = 1.56, gz = 1.78, pick = props.pick ?? -1, fields = ['blush', 'paper', 'wine', 'stone'];
  const items = Array.from({length: cols * rows}, (_, i) => {
    const c = i % cols, r = Math.floor(i / cols), print = (c + r) % 2 === 0, w = print ? 1.2 : 1.28, h = print ? 1.44 : 1.28;
    const holder = new T.Group(), flat = new T.Group(); flat.rotation.x = -Math.PI / 2;
    const face = plate(w, h, print ? printTexture(i + 1) : stickyTexture(i + 1, {field: fields[(i >> 1) % fields.length]}));
    const strip = tape(.56, .19, print ? 'blush' : 'fog'); strip.position.set(0, h / 2 - .02, .012); strip.rotation.z = (hash(i, 8) - .5) * .4;
    flat.add(face, strip);
    const sh = shade(w * 1.45, h * 1.4, .3); sh.position.set(.05, -.008, .07);
    holder.add(sh, flat); board.add(holder);
    const x = (c - (cols - 1) / 2) * gx + (hash(i, 1) - .5) * .13, z = (r - (rows - 1) / 2) * gz + (hash(i, 2) - .5) * .13;
    return {holder, sh, x, z, w, h, i, y: .02 + i * .002, turn: (hash(i, 3) - .5) * .28, at: .06 + hash(i, 4) * .75};
  });
  const P = items[pick] ?? null;
  const ring = P ? marker(P.w * .66, P.h * .62, {color: props.color ?? 'crimson', width: .05}) : null;
  const stamp = P ? plate(.98, .47, stampTexture('YES'), {transparent: true}) : null;
  if (P) { ring.rotation.x = -Math.PI / 2; board.add(ring, stamp); }
  return {seek(t) {
    s.hold(1); const push = smooth(span(t, .8, meta.duration - 1.6)), tx = P ? P.x * .35 : 0, tz = P ? P.z * .35 : 0;
    camera.position.set(mix(.5, tx + .2, push), mix(13.6, 11, push), mix(5.8, 4.8 + tz, push)); camera.lookAt(tx * push, 0, tz * push + .08);
    board.rotation.y = .07 - push * .08 + Math.sin(t * .9) * .012;
    const lift = P ? POP(span(t, 1.35, .5)) : 0;
    items.forEach(p => {
      const q = span(t, p.at, .5), e = POP(q), gap = 1 - e, up = p === P ? lift : 0;
      p.holder.visible = q > 0;
      p.holder.position.set(p.x, p.y + Math.abs(gap) * (gap > 0 ? 3.2 : 1) + up * .42, p.z + Math.max(0, gap) * 1.6);
      p.holder.rotation.set(gap * .5, p.turn * (1 - up * .8) + gap * (p.i % 2 ? .9 : -.9) + Math.sin(t * 2 + p.i * 1.9) * .016, gap * .2);
      p.holder.scale.setScalar(1 + up * .13); p.sh.position.y = -.008 - up * .38;
    });
    if (P) {
      const top = P.y + .5;
      ring.position.set(P.x, top, P.z); ring.draw(smooth(span(t, 1.65, .5)));
      const q = span(t, 2.25, .22), hit = easeIn(q), settle = POP(span(t, 2.47, .35));
      stamp.visible = q > 0; stamp.position.set(P.x + P.w * .3, top + .08 + (1 - hit) * 1.6, P.z + P.h * .4);
      stamp.scale.setScalar(q < 1 ? mix(2.2, .88, hit) : .88 + .12 * settle); stamp.rotation.set(-Math.PI / 2, 0, mix(.7, .105, hit));
    }
    s.render(t);
  }};
}
