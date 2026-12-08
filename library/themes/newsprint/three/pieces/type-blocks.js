import {stage3, fonts, noteTexture, stickyTexture, screenTexture, badgeTexture, slab, plate, shade, matte, span, smooth, POP} from './_scene.js';

// A phone lying on the table whose interface pops off the screen: the island, an avatar row, a notification, a toggle
// that flips, a big card in the accent, two small tiles and the tab bar spring up one after another and hover at
// their own heights while the camera drifts round. "How it is built", "inside the app", "the parts".
// Props: field (ground), accent (kit colour of the big card), clear.
export const meta = {duration: 8};
export const defaults = {clear: false, field: 'paper', accent: 'wine'};

export async function mount(el, props = defaults) {
  await fonts();
  const s = stage3(el, props, {fov: 28}), {T, scene, camera} = s, accent = props.accent ?? 'wine', root = new T.Group(); scene.add(root);
  const under = shade(6.2, 8.4, .26); under.position.y = -.2; root.add(under);
  const phone = new T.Group(); phone.rotation.x = -Math.PI / 2; root.add(phone);
  phone.add(slab(3.5, 6.2, {thick: .28, radius: .55, color: 'night', side: 'ink'}));
  const screen = slab(3.24, 5.94, {thick: .02, radius: .44, face: screenTexture('ink', {w: 600, h: 1100}), color: 'night', side: 'night'}); screen.position.z = .15; phone.add(screen);
  const parts = [], add = (obj, x, y, h, at, {w = 1, d = 1, tilt = .3} = {}) => {
    const g = new T.Group(); g.add(obj); const sh = shade(w * 1.25, d * 1.4, .45); sh.rotation.x = 0; sh.position.z = .17; phone.add(sh, g);
    parts.push({g, sh, x, y, h, at, tilt, i: parts.length}); sh.position.set(x, y, .168); return g;
  };
  add(slab(1.05, .3, {thick: .12, radius: .145, color: 'ink', side: 'night'}), 0, 2.62, .34, .12, {w: 1.05, d: .3});
  const avatar = new T.Group(); const face = new T.Mesh(new T.CylinderGeometry(.31, .31, .14, 40), matte('blush')); face.rotation.x = Math.PI / 2; avatar.add(face);
  const badge = plate(.28, .28, badgeTexture('1'), {transparent: true}); badge.position.set(.24, .24, .1); avatar.add(badge);
  add(avatar, -1.13, 1.95, .7, .2, {w: .6, d: .6});
  const bar = slab(1.85, .46, {thick: .1, radius: .22, color: 'card', side: 'rule'}); for (const [y, w, c] of [[.07, 1.3, 'ink'], [-.09, .85, 'rule']]) { const line = slab(w, .07, {thick: .03, radius: .034, color: c, side: c}); line.position.set(-(1.85 - w) / 2 + .18, y, .07); bar.add(line); }
  add(bar, .42, 1.95, .46, .28, {w: 1.85, d: .46});
  add(slab(2.86, .99, {thick: .13, radius: .24, face: noteTexture(1, {title: 'Your reel is live'}), side: 'rule'}), 0, 1.02, .95, .38, {w: 2.86, d: .99, tilt: -.25});
  const toggle = new T.Group(), off = slab(1.1, .56, {thick: .14, radius: .275, color: 'fog', side: 'rule'}), on = slab(1.1, .56, {thick: .15, radius: .275, color: 'crimson', side: 'wine'});
  const knob = new T.Mesh(new T.CylinderGeometry(.22, .22, .16, 36), matte('card')); knob.rotation.x = Math.PI / 2; knob.position.z = .14; toggle.add(off, on, knob);
  add(toggle, .78, .12, .6, .48, {w: 1.1, d: .56});
  add(slab(1.45, .56, {thick: .1, radius: .26, color: 'card', side: 'rule'}), -.7, .12, .32, .52, {w: 1.45, d: .56});
  const big = add(slab(1.7, 1.7, {thick: .2, radius: .26, face: stickyTexture(4, {field: accent, word: 'ship'}), color: accent, side: 'ink'}), -.55, -1.12, 1.35, .62, {w: 1.7, d: 1.7, tilt: .4});
  add(slab(.86, .8, {thick: .13, radius: .22, face: stickyTexture(2, {field: 'blush'}), color: 'blush', side: 'rule'}), .95, -.67, .62, .72, {w: .86, d: .8});
  add(slab(.86, .8, {thick: .13, radius: .22, face: stickyTexture(7, {field: 'paper'}), side: 'rule'}), .95, -1.56, .42, .8, {w: .86, d: .8, tilt: -.3});
  const tabs = new T.Group(); tabs.add(slab(2.86, .55, {thick: .1, radius: .27, color: 'card', side: 'rule'}));
  [-1, -.34, .34, 1].forEach((x, i) => { const dot = new T.Mesh(new T.CylinderGeometry(.11, .11, .08, 28), matte(i === 1 ? 'crimson' : 'ink')); dot.rotation.x = Math.PI / 2; dot.position.set(x, 0, .08); tabs.add(dot); });
  add(tabs, 0, -2.45, .36, .9, {w: 2.86, d: .55});
  return {seek(t) {
    s.hold(.85); const push = smooth(span(t, 0, meta.duration)), land = POP(span(t, .01, .55));
    camera.position.set(5.2 - push * 2.4, 10.4 - push * .8, 8.6 - push * .5); camera.lookAt(0, .35, .15);
    root.rotation.y = -.34 + push * .26 + (1 - land) * -.7; root.scale.setScalar(Math.max(.001, .7 + .3 * land));
    parts.forEach(p => {
      const q = span(t, p.at, .55), e = POP(q), bob = Math.sin(t * 2.1 + p.i * 1.3) * .055;
      p.g.visible = p.sh.visible = q > 0;
      p.g.position.set(p.x, p.y, .2 + (p.h + bob) * e); p.g.scale.setScalar(Math.max(.001, .4 + .6 * e));
      p.g.rotation.set((1 - e) * p.tilt * 2, (1 - e) * -p.tilt, (1 - e) * p.tilt + Math.sin(t * 1.5 + p.i) * .012);
      p.sh.material.opacity = .45 * Math.min(1, q * 2);
    });
    const flip = POP(span(t, 1.55, .4)); knob.position.x = -.27 + .54 * flip; on.visible = t > 1.58;
    off.visible = !on.visible; badge.scale.setScalar(1 + .22 * Math.max(0, Math.sin(t * 5)) ** 4);
    big.rotation.z += Math.sin(t * 1.1) * .03;
    s.render(t);
  }};
}
