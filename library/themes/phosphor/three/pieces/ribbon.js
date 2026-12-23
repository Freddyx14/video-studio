import {stage3, screenTexture, monitor, beam, beams, cornerEdges, glowMat, hash, flick, clamp, span, glide, smooth} from './_scene.js';

// A signal ribbon: a lime wire waveform pours down over a monitor from the top edge, its rungs pulsing with the
// signal, two rails along its sides, and its tail curls out towards the camera, where a reticle locks on the live
// end. Bright pulses keep running down it. "Saved", "the place to come back to", "marked".
// Props: color (kit colour of the signal), field (ground), page (any ground name draws the monitor behind, '' for
// none), clear.
export const meta = {duration: 8};
export const defaults = {clear: false, field: 'stone', color: 'crimson', page: 'paper'};

const SEG = 40, LEN = 4.8, WID = .9;
export function mount(el, props = defaults) {
  const s = stage3(el, props, {fov: 28}), {T, scene, camera} = s, color = !props.color || props.color === 'wine' ? 'crimson' : props.color;
  let back = null;
  if (props.page) { back = monitor(3.7, 5, screenTexture(7, {kind: 'log', title: 'guardados.log', w: 444, h: 600}), {th: .022}); back.position.set(-.35, 0, -.5); back.rotation.set(-.06, .16, 0); back.face.color.setScalar(.62); scene.add(back); }
  const core = glowMat(color, {opacity: .999}), soft = glowMat(color, {opacity: .12}), bright = glowMat('ink', {opacity: .999});
  const rungs = Array.from({length: SEG + 1}, () => { const a = beam(color, .036, {mat: core}), h = beam(color, .11, {mat: soft}); scene.add(a, h); return {a, h}; });
  const rails = Array.from({length: SEG * 2}, () => { const a = beam(color, .018, {mat: core}); scene.add(a); return a; });
  const ret = beams(cornerEdges(WID + .42, .72, .2), 'ink', .022); scene.add(ret);
  return {seek(t) {
    s.hold(.8); const push = smooth(span(t, 0, meta.duration)), drop = glide(span(t, .08, 1)), curlIn = smooth(span(t, .35, 1.4));
    camera.position.set(6.2 - push * 1, .9, 12 - push * .8); camera.lookAt(.15, -.15, .2);
    const curl = curlIn * (1.5 + .16 * Math.sin(t * .9)), ds = LEN / SEG, sway = .05 * Math.sin(t * .7 + 1);
    let y = 2.75, z = .02, x = .8, prev = null, end = null;
    rungs.forEach((r, k) => {
      const u = k / SEG, a = curl * Math.pow(Math.max(0, u - .4) / .6, 1.7);
      if (k) { y -= Math.cos(a) * ds; z += Math.sin(a) * ds; x += sway * u * ds; }
      const wave = Math.abs(Math.sin(k * .52 - t * 5.2)) * .55 + hash(k, Math.floor(t * 9)) * .3 + .15, env = .42 + .58 * Math.abs(Math.sin(k * .17 - t * 1.7)), half = WID / 2 * clamp(wave * env * 1.15, .08, 1);
      const on = u <= drop + 1e-6, pulse = ((u - t * .62) % .5 + .5) % .5 < .03;
      r.a.visible = r.h.visible = on; r.a.material = pulse ? bright : core;
      r.a.setEnds([x - half, y, z], [x + half, y, z]); r.h.setEnds([x - half, y, z], [x + half, y, z]);
      const L = [x - WID / 2 - .07, y, z], R = [x + WID / 2 + .07, y, z];
      if (prev) { for (const [j, p, q] of [[0, prev[0], L], [1, prev[1], R]]) { const m = rails[(k - 1) * 2 + j]; m.visible = on; m.setEnds(p, q); } }
      prev = [L, R]; if (on) end = [x, y, z, a];
    });
    const q = glide(span(t, 1.15, .45));
    if (end) { ret.position.set(end[0], end[1] - .12, end[2] + .04); ret.rotation.x = -end[3] * .8; }
    ret.scale.setScalar(1 + (1 - q) * .8); ret.fade(q > 0 ? flick(t, 1.15) : 0);
    if (back) { const f = flick(t, .02); back.visible = f > 0; back.edges.fade(f); }
    s.render(t);
  }};
}
