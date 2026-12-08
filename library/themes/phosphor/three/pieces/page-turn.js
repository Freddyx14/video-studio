import {stage3, screenTexture, monitor, grid, beam, flick, stepped, span, glide, smooth, easeIn} from './_scene.js';

// A queue of screens in depth: wireframe monitors stand one behind another. Every `every` seconds the front one
// CRT-collapses to a bright line, then to a point, and the queue steps forward so the next screen takes its place,
// its frame going lime. "Next", "another one", "window after window".
// Props: turns (screens that close, 1-5), every (seconds between them), field (ground), clear.
export const meta = {duration: 8};
export const defaults = {clear: false, field: 'stone', turns: 4, every: 1.5};

const W = 2.2, H = 2.94, DX = .46, DY = .34, DZ = .95;
const ORDER = ['feed', 'wave', 'meter', 'radar', 'log', 'matrix'];
export function mount(el, props = defaults) {
  const s = stage3(el, props, {fov: 28}), {T, scene, camera} = s, n = Math.max(1, Math.min(5, props.turns ?? 4)), every = props.every ?? 1.5, N = n + 4, rack = new T.Group(); scene.add(rack);
  const floor = grid(14, 28); floor.position.y = -H / 2 - .35; scene.add(floor);
  const screens = Array.from({length: N}, (_, i) => {
    const make = hot => monitor(W, H, screenTexture(i + 1, {kind: ORDER[i % ORDER.length], title: `win_${String(i + 1).padStart(2, '0')}`, hot, w: 360, h: 480}), {color: hot ? 'crimson' : 'rule', th: hot ? .028 : .018});
    const g = new T.Group(), cold = make(false), hot = make(true); g.add(cold, hot); rack.add(g); return {g, cold, hot};
  });
  const line = beam('ink', .03), halo = beam('crimson', .14, {opacity: .3, add: true}); line.position.z = .02; rack.add(line, halo);
  return {seek(t) {
    s.hold(.95); const push = smooth(span(t, 0, meta.duration));
    camera.position.set(-2.4 + push * .7, 1.4 - push * .2, 9.4 - push * .7); camera.lookAt(.38, .16, -.8);
    let advance = 0, closing = -1, cq = 0;
    for (let i = 0; i < n; i++) { const at = .7 + i * every; advance += stepped(glide(span(t, at + .3, .45)), 9); const q = span(t, at, .42); if (q > 0 && q < 1) { closing = i; cq = q; } }
    screens.forEach((p, i) => {
      const d = i - advance, q = i < n ? span(t, .7 + i * every, .34) : 0, arrive = flick(t, .06 + (N - 1 - i) * .08);
      const sy = Math.max(.008, 1 - easeIn(Math.min(1, q / .6))), sx = Math.max(.001, 1 - easeIn(Math.max(0, (q - .6) / .4)));
      const front = i === Math.min(N - 1, Math.floor(advance + .55)) || (q > 0 && q < 1), slot = q > 0 ? 0 : Math.max(0, d);
      p.g.position.set(slot * DX, slot * DY, -slot * DZ); p.g.scale.set(sx, sy, 1);
      p.g.visible = arrive > 0 && q < 1 && slot < 5.4;
      const dim = Math.max(.12, 1 - slot * .2) * arrive;
      p.hot.visible = front; p.cold.visible = !front;
      const m = front ? p.hot : p.cold; m.face.color.setScalar(front ? 1 : Math.max(.3, 1 - slot * .17)); m.edges.fade(front ? arrive : dim);
    });
    const on = closing >= 0 && cq > .35, w = W * (cq < .5 ? 1 : Math.max(0, 1 - (cq - .5) / .4));
    line.visible = halo.visible = on && w > .01;
    if (line.visible) { line.setEnds([-w / 2, 0, .05], [w / 2, 0, .05]); halo.setEnds([-w / 2, 0, .05], [w / 2, 0, .05]); }
    s.render(t);
  }};
}
