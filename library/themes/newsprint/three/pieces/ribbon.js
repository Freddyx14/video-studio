import {stage3, fonts, stripTexture, screenTexture, slab, shade, matte, inks, span, smooth, mix, clamp, POP} from './_scene.js';

// A roll of tickets unrolling: the roll drops in, spins, and a perforated strip of numbered tickets pays out of it,
// curling towards the camera and swinging, in front of a white app card. "The queue", "one after another", "take a
// number".
// Props: color (kit colour of the tickets), field (ground), page (ground of the card behind, '' for none), clear.
export const meta = {duration: 8};
export const defaults = {clear: false, field: 'stone', color: 'wine', page: 'paper'};

const SEG = 40, LEN = 5.4, WID = 1.15, TOP = 2.05, R = .36;
export async function mount(el, props = defaults) {
  await fonts();
  const s = stage3(el, props, {fov: 28}), {T, scene, camera} = s, color = props.color ?? 'wine', f = inks(color);
  let page = null;
  if (props.page) {
    page = new T.Group(); const sh = shade(4.8, 6.4, .22); sh.rotation.x = 0; sh.position.set(.2, -.25, -.2);
    page.add(sh, slab(2.9, 5.2, {thick: .12, radius: .36, face: screenTexture(props.page, {w: 580, h: 1040}), color: 'card', side: 'rule'})); page.position.set(-.55, -.25, -.75); scene.add(page);
  }
  const rig = new T.Group(); rig.position.x = .5; scene.add(rig);
  const geo = new T.PlaneGeometry(WID, LEN, 1, SEG), strip = new T.Mesh(geo, new T.MeshLambertMaterial({map: stripTexture(color), side: T.DoubleSide})); rig.add(strip);
  strip.frustumCulled = false;
  const roll = new T.Group(); rig.add(roll); roll.position.set(0, TOP, -R + .02);
  const drum = new T.Mesh(new T.CylinderGeometry(R, R, WID, 40), matte(f.red ? 'wine' : color)); drum.rotation.z = Math.PI / 2; roll.add(drum);
  for (const x of [-1, 1]) {
    const cheek = new T.Group(); cheek.position.x = x * (WID / 2 + .012); cheek.rotation.y = x * Math.PI / 2;
    const disc = new T.Mesh(new T.CircleGeometry(R * .99, 40), matte('card')), hole = new T.Mesh(new T.CircleGeometry(R * .34, 28), matte('ink')), tick = new T.Mesh(new T.PlaneGeometry(R * .12, R * .5), matte('crimson'));
    hole.position.z = .004; tick.position.set(0, R * .65, .005); cheek.add(disc, hole, tick); roll.add(cheek);
  }
  const rod = new T.Mesh(new T.CylinderGeometry(.075, .075, WID + .75, 16), matte('ink')); rod.rotation.z = Math.PI / 2; rod.position.set(0, TOP, -R + .02); rig.add(rod);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  return {seek(t) {
    s.hold(.8); const push = smooth(span(t, 0, meta.duration)), inn = POP(span(t, .02, .5)), out = POP(span(t, .22, 1.1)), L = Math.max(.01, LEN * (.1 + .78 * out + .12 * smooth(span(t, 1.2, meta.duration - 1.2))));
    camera.position.set(4.4 - push * 1.4, .1, 12.4 - push * .8); camera.lookAt(0, -.22, 0);
    rig.position.y = (1 - inn) * 3.5; rig.rotation.z = (1 - inn) * -.35 + Math.sin(t * 1.9) * .018;
    const curl = clamp(out, 0, 1.1) * (1.45 + .22 * Math.sin(t * 2.2)), sway = Math.sin(t * 1.6 + 1) * .05, ds = L / SEG;
    let y = TOP, z = .02, x = 0;
    for (let k = 0; k <= SEG; k++) {
      const u = k / SEG * L / LEN, a = curl * Math.pow(Math.max(0, u - .42) / .58, 1.8);
      if (k) { y -= Math.cos(a) * ds; z += Math.sin(a) * ds; x += sway * u * ds; }
      for (let c = 0; c < 2; c++) { pos.setXYZ(k * 2 + c, x + (c - .5) * WID, y, z + Math.sin(k * .5 + t * 3) * .02 * u); uv.setXY(k * 2 + c, c, mix(L / LEN, 0, k / SEG)); }
    }
    pos.needsUpdate = uv.needsUpdate = true; geo.computeVertexNormals();
    roll.rotation.x = L / R; roll.scale.set(1, mix(1.18, .96, L / LEN), mix(1.18, .96, L / LEN));
    if (page) { const q = POP(span(t, .1, .6)); page.scale.setScalar(Math.max(.001, .6 + .4 * q)); page.rotation.set(-.05, .22 - push * .12, .09 * q + (1 - q) * .5 + Math.sin(t * 1.2) * .012); page.visible = t > .1; }
    s.render(t);
  }};
}
