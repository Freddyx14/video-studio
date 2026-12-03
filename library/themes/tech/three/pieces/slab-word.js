import {stage3, word3, roundedShape, C, STEP, span, snap, spring, settle, glide, io, hash} from './_scene.js';

// A big word floating in front of a rounded glass slab: heavy white capitals rise and fade in one at a time in a scattered
// order with a soft spring, the camera holds three-quarter on and eases a notch round on each bar, and at the end the
// letters sink out again in a new order. "Built to last", "the launch", any one-word title.
export const meta = {duration: 7};
export const defaults = {clear: false, word: 'BUILD'};

export function mount(el, props = defaults) {
  const s = stage3(el, props, {fov: 30}), {T, scene, camera} = s, str = String(props.word ?? 'BUILD').toUpperCase().slice(0, 9);
  const w3 = word3(str, 1, {seed: 4}), W = Math.min(5.6, w3.width + .9);
  scene.add(w3.group);
  const slab = new T.Mesh(new T.ShapeGeometry(roundedShape(W, 2.1, .5), 12), new T.MeshBasicMaterial({color: 0x1d1f27, transparent: true, opacity: 0, side: T.DoubleSide}));
  slab.position.z = -.35; scene.add(slab);
  const glow = new T.Mesh(new T.ShapeGeometry(roundedShape(W + .12, 2.22, .56), 12), new T.MeshBasicMaterial({color: C.accent, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false}));
  glow.position.z = -.37; scene.add(glow);
  const OUT = meta.duration - 1.4;
  return {seek(t) {
    s.hold(1);
    const bar = Math.floor(t / (STEP * 8)), turn = bar + settle(span(t % (STEP * 8), 0, STEP * 3)), a = -.42 + Math.min(turn, 3) * .1, r = 9;
    camera.position.set(Math.sin(a) * r, 1.4, Math.cos(a) * r); camera.lookAt(0, 0, 0);
    const k = glide(span(t, 0, .6)) * (1 - glide(span(t, OUT + .4, .5)));
    slab.material.opacity = .85 * k; glow.material.opacity = .22 * k; slab.scale.setScalar(.92 + .08 * spring(span(t, 0, .7))); glow.scale.copy(slab.scale);
    w3.seek(t, {at: .3, step: STEP * .8, hold: .1, out: OUT, outStep: STEP * .5});
    s.render(t);
  }};
}
