import {stage3, screenTexture, monitor, grid, beams, cornerEdges, glowMat, flick, span, glide, smooth, easeIn} from './_scene.js';

// A ring of holographic terminals: screens (wireframe feeds, traces, meters, radar, logs) stand in a circle facing
// outwards over a ringed floor and turn past the camera; each opens from a bright line, and whichever faces front
// is caught in a reticle and lights up. "Every channel", "the back catalogue", "pick one".
// Props: count (4-10), fields (look of the screens in order: 'wine' and 'ink' are lime screens), marks (screen
// names; "feed_01"... by default), speed (turns of the ring per second), field (ground), clear.
export const meta = {duration: 8};
export const defaults = {clear: false, field: 'paper', count: 8, speed: .035, fields: ['stone', 'wine', 'blush', 'ink', 'stone', 'blush', 'wine', 'ink'], marks: null};

const ORDER = ['feed', 'wave', 'meter', 'radar', 'log', 'matrix'];
export function mount(el, props = defaults) {
  const s = stage3(el, props, {fov: 26}), {T, scene, camera} = s, N = Math.max(4, Math.min(10, props.count ?? 8)), R = 2.8, ring = new T.Group(); scene.add(ring);
  const fields = props.fields?.length ? props.fields : defaults.fields;
  const floor = grid(14, 28); floor.position.y = -1.7; scene.add(floor);
  for (const [r, c, th] of [[R, 'wine', .018], [R + .7, 'rule', .012], [R - 1.1, 'rule', .012]]) { const m = new T.Mesh(new T.TorusGeometry(r, th, 6, 96), glowMat(c)); m.rotation.x = Math.PI / 2; m.position.y = -1.66; scene.add(m); }
  const covers = Array.from({length: N}, (_, i) => {
    const a = i / N * Math.PI * 2, f = fields[i % fields.length], hot = f === 'wine' || f === 'crimson';
    const m = monitor(1.72, 2.4, screenTexture(i + 1, {kind: ORDER[i % ORDER.length], title: props.marks?.[i] ?? `feed_${String(i + 1).padStart(2, '0')}`, hot, w: 344, h: 480}), {color: hot ? 'wine' : 'umber', th: .02, back: true});
    m.position.set(Math.sin(a) * R, 0, Math.cos(a) * R); m.rotation.y = a; ring.add(m);
    const stem = beams([[[0, -1.22, 0], [0, -1.66, 0]]], 'rule', .012, {halo: 0}); m.add(stem);
    return {m, a, hot};
  });
  const lock = beams(cornerEdges(2.06, 2.76, .34), 'crimson', .036); lock.position.set(0, 0, R + .06); scene.add(lock);
  return {seek(t) {
    s.hold(1); const push = smooth(span(t, 0, meta.duration));
    camera.position.set(0, 4.3 - push * .5, 15.6 - push * 1.4); camera.lookAt(0, -.15, 0);
    const turn = -.4 - t * (props.speed ?? .035) * Math.PI * 2 - glide(span(t, 0, 1.2)) * .5; ring.rotation.y = turn;
    let best = 1e9;
    covers.forEach((c, i) => {
      const q = span(t, .08 + i * .09, .34), face = Math.atan2(Math.sin(c.a + turn), Math.cos(c.a + turn)), near = Math.abs(face);
      best = Math.min(best, near);
      c.m.visible = q > 0; c.m.scale.set(Math.min(1, .05 + glide(q * 2)), Math.max(.008, glide((q - .35) / .65)), 1);
      const lit = near < Math.PI / N, front = Math.max(0, Math.cos(face));
      c.m.face.color.setScalar(lit ? 1 : .34 + .5 * front);
      c.m.edges.tint(lit ? 'crimson' : c.hot ? 'wine' : 'umber').fade((lit ? 1 : .35 + .5 * front) * flick(t, .08 + i * .09));
    });
    // the reticle snaps shut as a screen reaches the front
    const snug = 1 - easeIn(Math.min(1, best / (Math.PI / N)));
    lock.scale.setScalar(1 + (1 - snug) * .16); lock.fade(t > 1 ? flick(t, 1) * (.25 + .75 * snug) : 0);
    s.render(t);
  }};
}
