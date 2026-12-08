import {stage3, screenTexture, monitor, grid, beam, beams, cornerEdges, rectEdges, glowMat, hash, flick, span, glide, smooth, mix} from './_scene.js';

// A matrix of monitor feeds: a flat bank of screens flickers on one by one; two scan lines sweep it like a search,
// close in on one feed, a reticle locks round it, it lifts out of the bank in lime and the camera pushes in on it.
// "Every take", "choosing the shot", "found it".
// Props: cols, rows, pick (index of the chosen feed, -1 for none), color (kit colour of the lock), field (ground), clear.
export const meta = {duration: 8};
export const defaults = {clear: false, field: 'stone', cols: 4, rows: 3, pick: 5, color: 'crimson'};

export function mount(el, props = defaults) {
  const s = stage3(el, props, {fov: 28}), {T, scene, camera} = s, cols = Math.max(2, Math.min(6, props.cols ?? 4)), rows = Math.max(1, Math.min(5, props.rows ?? 3)), table = new T.Group(); scene.add(table);
  const pw = 1.2, ph = 1.5, gx = 1.48, gz = 1.8, pick = props.pick ?? -1, color = props.color ?? 'crimson', BW = cols * gx, BD = rows * gz;
  const floor = grid(18, 36); floor.position.y = -.08; table.add(floor);
  const flat = p => p.map(e => e.map(([x, y]) => [x, 0, y]));
  const bank = beams(flat(cornerEdges(BW + .45, BD + .45, .42)), 'wine', .03); table.add(bank);
  const feeds = Array.from({length: cols * rows}, (_, i) => {
    const c = i % cols, r = Math.floor(i / cols), holder = new T.Group(), kind = i === pick ? 'feed' : ['feed', 'wave', 'feed', 'meter', 'feed', 'log', 'radar'][i % 7];
    const make = hot => monitor(pw, ph, screenTexture(i + 3, {kind, title: `cam_${String(i + 1).padStart(2, '0')}`, hot, w: 288, h: 360}), {color: hot ? color : 'rule', th: hot ? .026 : .015, back: false});
    const cold = make(false), hot = make(true); cold.rotation.x = hot.rotation.x = -Math.PI / 2; hot.visible = false; holder.add(cold, hot);
    holder.position.set((c - (cols - 1) / 2) * gx, 0, (r - (rows - 1) / 2) * gz); table.add(holder);
    return {holder, cold, hot, x: holder.position.x, z: holder.position.z, at: .08 + hash(i, 4) * .55};
  });
  const P = feeds[pick];
  const sx = beam('crimson', .02), sz = beam('crimson', .02), hx = beam('crimson', .11, {opacity: .22, add: true}), hz = beam('crimson', .11, {opacity: .22, add: true}); table.add(sx, sz, hx, hz);
  const lock = P ? beams(flat(cornerEdges(pw + .26, ph + .26, .3)), 'ink', .032) : null, drop = P ? beams([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [[a * pw / 2, 0, b * ph / 2], [a * pw / 2, 1, b * ph / 2]]), color, .012, {halo: 0}) : null, slot = P ? beams(flat(rectEdges(pw, ph)), color, .016, {halo: 0}) : null;
  if (P) table.add(lock, drop, slot);
  return {seek(t) {
    s.hold(1); const push = smooth(span(t, 1.2, meta.duration - 1.2)), near = smooth(span(t, 1.25, 1.2)), tx = P ? P.x * .6 : 0, tz = P ? P.z * .6 : 0, k = near * .75 + push * .25;
    camera.position.set(.5 + tx * k, 12.8 - k * 3.4, 6.4 - k * 1.3 + tz * k); camera.lookAt(tx * k, 0, tz * k + .1);
    table.rotation.y = .07 - smooth(span(t, 0, meta.duration)) * .08;
    bank.fade(flick(t, 0));
    const found = P ? flick(t, 1.32) : 0, lift = P ? glide(span(t, 1.45, .6)) : 0;
    feeds.forEach((f, i) => {
      const q = flick(t, f.at), sel = f === P && found > .5;
      f.holder.visible = q > 0; f.hot.visible = sel; f.cold.visible = !sel;
      f.cold.face.color.setScalar(found > 0 ? mix(.95, .42, found) : .95); f.cold.edges.fade(q);
      f.holder.position.y = f === P ? lift * .85 : 0; f.holder.scale.setScalar(f === P ? 1 + lift * .12 : 1);
    });
    // search lines: wander, then close on the pick
    const hunt = span(t, .35, .55), close = glide(span(t, .85, .45)), X = mix(Math.sin(hunt * 5.2) * BW * .42, P ? P.x : 0, close), Z = mix(Math.cos(hunt * 4.1) * BD * .42, P ? P.z : 0, close);
    const idle = !P ? ((t * .35) % 1 - .5) * BD : null, vis = P ? t > .35 && t < 2.1 : t > .35;
    sx.visible = hx.visible = vis && Boolean(P); sz.visible = hz.visible = vis;
    for (const m of [sx, hx]) m.setEnds([X, .06, -BD / 2 - .2], [X, .06, BD / 2 + .2]);
    for (const m of [sz, hz]) m.setEnds([-BW / 2 - .2, .06, idle ?? Z], [BW / 2 + .2, .06, idle ?? Z]);
    if (P) {
      const r = glide(span(t, 1.15, .4)); lock.position.set(P.x, lift * .85 + .04, P.z); lock.scale.setScalar((1 + (1 - r) * .8) * (1 + lift * .12)); lock.fade(r > 0 ? flick(t, 1.15) : 0);
      drop.position.set(P.x, 0, P.z); drop.scale.y = Math.max(.001, lift * .85); drop.fade(lift > .05 ? .7 : 0); slot.position.set(P.x, .02, P.z); slot.fade(lift);
    }
    s.render(t);
  }};
}
