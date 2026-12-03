import {stage3, shade, matte, clock, fallOf, pop, span, hash, C, clamp, tone} from './_scene.js';

// PAPER PLANES: a flock of folded paper planes (cream, kraft, white and sand, with one in the accent leading the way) launches from
// the lower left one after another and sails across the frame on lazy curves, banking into each turn, a trail of marker dashes
// left behind each one. Everything jumps on the 12 fps clock like stop-motion. "Sent out", "launching", "ideas taking off".
// Props: count (3-9), accent (the leader's colour role), field (table), clear, life.
export const meta = {duration: 6};
export const defaults = {clear: false, field: 'paper', count: 6, accent: 'crimson'};

function planeMesh(T, color, seed) {
  const g = new T.BufferGeometry(), v = [0, 0, 1.3, -.7, .12, -.9, 0, -.32, -.9, 0, 0, 1.3, 0, -.32, -.9, .7, .12, -.9, 0, 0, 1.3, .7, .12, -.9, -.7, .12, -.9];
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshLambertMaterial({color: tone(color), side: T.DoubleSide, flatShading: true}));
  const rim = new T.LineSegments(new T.EdgesGeometry(g), new T.LineBasicMaterial({color: tone('card'), transparent: true, opacity: .9})); m.add(rim); return m;
}
export function mount(el, props = defaults) {
  const s3 = stage3(el, props, {fov: 32}), {T, scene, camera} = s3, N = Math.max(3, Math.min(9, props.count ?? 6)), cols = [C.paper, C.clay, C.card, C.stone, C.fog, C.tile];
  const flock = new T.Group(); scene.add(flock);
  const planes = Array.from({length: N}, (_, i) => {
    const lead = i === 0, m = planeMesh(T, lead ? (props.accent ?? 'crimson') : cols[i % cols.length], i), sh = shade(1.6, 1.6, .22), dashes = Array.from({length: 11}, () => { const d = new T.Mesh(new T.PlaneGeometry(.22, .06), new T.MeshBasicMaterial({color: tone('ink'), transparent: true, opacity: .8})); d.rotation.x = -Math.PI / 2; flock.add(d); return d; });
    flock.add(m, sh); return {m, sh, dashes, lead, t0: .25 + (lead ? 0 : .5 + (i - 1) * .42), lane: lead ? 0 : (i % 2 ? 1 : -1) * (.8 + hash(i, 4) * 1.6), amp: .6 + hash(i, 5) * .8, ph: hash(i, 6) * 6.28, alt: 1.2 + hash(i, 7) * 1.6, spd: lead ? 1 : .85 + hash(i, 8) * .2};
  });
  const where = (p, u) => { const x = -3.1 + u * 6.2, z = 2.4 - u * 5.4 + p.lane * .7 + Math.sin(u * 6.28 + p.ph) * p.amp, y = .6 + Math.sin(u * 3.14) * p.alt + u * .6; return [x, y, z]; };
  return {seek(t) {
    s3.hold(.9); const c = clock(t, props, meta.duration), q = c.q, f = fallOf(c.ex);
    flock.visible = f.vis; flock.position.y = f.y; flock.rotation.z = f.rz * .2;
    planes.forEach((p, i) => {
      const u = span(q - p.t0, 0, 4.2 / p.spd), appear = pop(span(q - p.t0, 0, .35)), vis = u > 0 && u < 1.0001;
      p.m.visible = vis; p.sh.visible = vis;
      if (vis) {
        const [x, y, z] = where(p, u), [x2, y2, z2] = where(p, Math.min(1, u + .03)), dx = x2 - x, dz = z2 - z, yaw = Math.atan2(dx, dz), bank = clamp(-(Math.atan2(where(p, Math.min(1, u + .06))[0] - x2, where(p, Math.min(1, u + .06))[2] - z2) - yaw) * 5, -.8, .8);
        p.m.position.set(x, y + c.boil(i + 3) * .04, z); p.m.rotation.set((y2 - y) * -1.2 + c.boil(i + 9) * .05, yaw, bank, 'YXZ'); p.m.scale.setScalar(Math.max(.01, .5 + .5 * appear) * (p.lead ? 1.3 : 1) * .62);
        p.sh.position.set(x, .02, z); p.sh.scale.setScalar(.7 + y * .15); p.sh.material.opacity = .22 / (1 + y * .5);
      }
      p.dashes.forEach((d, k) => { const ud = u - (k + 1) * .045; d.visible = vis && ud > 0 && k % 1 === 0; if (!d.visible) return; const [x, y, z] = where(p, ud), [x2, , z2] = where(p, ud + .01); d.position.set(x, y, z); d.rotation.z = -Math.atan2(x2 - x, z2 - z) + Math.PI / 2; d.material.opacity = .8 * (1 - k / 12); });
    });
    camera.position.set(0, 9.6 - Math.min(1, q / 5) * .8, 7.4); camera.lookAt(0, .2, -.4);
    s3.render();
  }};
}
