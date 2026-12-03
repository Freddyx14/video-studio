import {stage3, canvasTex, shade, matte, clock, fallOf, pop, span, hash, C, clamp} from './_scene.js';

// A CUT-PAPER GLOBE: a ball papered with torn kraft, sand and card continents (stylised, not a map to read from) over a cream ocean with
// a dashed marker graticule, on a paper meridian stand. It turns in stop-motion steps, and a crimson pin drops onto the chosen spot with
// an elastic bounce and a marker ring. "Worldwide", "everywhere", "right here".
// Props: lat, lon (the pin, degrees), accent (pin colour role), field (table), clear, life.
export const meta = {duration: 7};
export const defaults = {clear: false, field: 'paper', lat: 25, lon: 20, accent: 'crimson'};

const LAND = [[-100, 45, 34, 20, 1], [-105, 25, 16, 10, 2], [-62, -12, 15, 24, 3], [-45, 72, 13, 7, 4], [15, 50, 17, 9, 5], [20, 5, 20, 28, 6], [85, 48, 48, 20, 7], [80, 22, 9, 12, 8], [105, 8, 14, 9, 9], [135, -25, 17, 11, 10], [-170, -80, 190, 7, 11], [150, 62, 28, 8, 12]];
const earth = () => canvasTex('globe-map', 1024, 512, (x, W, H) => {
  x.fillStyle = C.card2; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) { x.fillStyle = hash(i, 2) > .5 ? 'rgba(255,255,255,.4)' : 'rgba(70,45,20,.1)'; x.fillRect(hash(i, 3) * W, hash(i, 4) * H, 2, 2); }
  x.strokeStyle = C.ink; x.globalAlpha = .45; x.lineWidth = 3; x.setLineDash([16, 12]);
  for (let lon = -180; lon <= 180; lon += 30) { const px = (lon + 180) / 360 * W; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, H); x.stroke(); }
  for (let lat = -60; lat <= 60; lat += 30) { const py = (90 - lat) / 180 * H; x.beginPath(); x.moveTo(0, py); x.lineTo(W, py); x.stroke(); }
  x.setLineDash([]); x.globalAlpha = 1;
  const papers = [C.clay, C.fog, C.stone, C.mute, C.tile];
  LAND.forEach(([lon, lat, rx, ry, seed], k) => {
    const n = 22, pts = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283, r = .7 + hash(i, seed * 7) * .55; pts.push([Math.cos(a) * rx * r, Math.sin(a) * ry * r]); }
    [-W, 0, W].forEach(off => {
      x.beginPath(); pts.forEach((p, i) => { const px = (lon + p[0] + 180) / 360 * W + off, py = (90 - lat - p[1]) / 180 * H; i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.closePath();
      x.lineJoin = 'round'; x.lineWidth = 9; x.strokeStyle = C.card; x.stroke(); x.fillStyle = papers[k % papers.length]; x.fill();
    });
  });
});
export function mount(el, props = defaults) {
  const s3 = stage3(el, props, {fov: 28}), {T, scene, camera} = s3, R = 1.5, lat = (props.lat ?? defaults.lat) * Math.PI / 180, lon = (props.lon ?? defaults.lon) * Math.PI / 180;
  const group = new T.Group(); scene.add(group);
  const under = shade(4.4, 4.4, .3); under.position.y = .01; group.add(under);
  const stand = new T.Group(); group.add(stand); stand.position.y = 2.15;
  const ball = new T.Group(), tilt = new T.Group(); tilt.rotation.z = .41; tilt.add(ball); stand.add(tilt);
  ball.add(new T.Mesh(new T.SphereGeometry(R, 56, 36), matte(null, earth())));
  const n = new T.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon)), pin = new T.Group(), post = new T.Mesh(new T.CylinderGeometry(.025, .025, .6, 8), matte('ink')), head = new T.Mesh(new T.SphereGeometry(.15, 20, 14), matte(props.accent ?? 'crimson'));
  post.position.y = .3; head.position.y = .64; pin.add(post, head); const pinHold = new T.Group(); pinHold.add(pin); pinHold.position.copy(n.clone().multiplyScalar(R)); pinHold.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), n); ball.add(pinHold);
  const ring = new T.Mesh(new T.RingGeometry(.2, .26, 28), new T.MeshBasicMaterial({color: matte(props.accent ?? 'crimson').color, transparent: true, side: T.DoubleSide})); ring.rotation.x = -Math.PI / 2; ring.position.y = .02; pinHold.add(ring);
  const arc = new T.Mesh(new T.TorusGeometry(R + .22, .045, 8, 64, Math.PI), matte('clay')); arc.rotation.z = Math.PI * .5 + .41 * 0 ; arc.position.y = 0; stand.add(arc);
  const col = new T.Mesh(new T.CylinderGeometry(.14, .2, 1.0, 12), matte('clay')); col.position.y = -R - .55; stand.add(col);
  const disc = new T.Mesh(new T.CylinderGeometry(1.05, 1.15, .1, 28), matte('mute')); disc.position.y = .05; group.add(disc);
  return {seek(t) {
    s3.hold(.8); const c = clock(t, props, meta.duration), q = c.q, f = fallOf(c.ex), enter = pop(span(q, 0, .5));
    group.visible = f.vis; group.position.y = f.y; group.rotation.z = f.rz * .3; group.scale.setScalar(Math.max(.001, .4 + .6 * enter));
    const th = Math.atan2(-n.x, n.z), k = clamp(q / 2.4); ball.rotation.y = th + (q < 2.4 ? 2.6 * Math.pow(1 - k, 2) : (q - 2.4) * .25) + c.boil(4) * .015;
    const drop = span(q, 1.6, .55), e = pop(drop), lift = (1 - e) * 2.2; pin.visible = drop > 0; pin.position.y = lift; pin.scale.setScalar(.6 + .4 * clamp(drop * 2));
    const rr = span(q, 2.1, .6); ring.visible = rr > 0 && rr < 1; ring.scale.setScalar(.4 + rr * 3.2); ring.material.opacity = (1 - rr) * .9;
    camera.position.set(0, 3.1, 9.4); camera.lookAt(0, 2.15, 0);
    s3.render();
  }};
}
