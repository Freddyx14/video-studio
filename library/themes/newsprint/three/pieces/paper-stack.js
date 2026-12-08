import {stage3, fonts, noteTexture, badgeTexture, slab, plate, shade, inks, hash, span, smooth, mix, POP} from './_scene.js';

// A tower of app notifications: thick rounded cards drop in one after another, bounce, and cascade down the board so
// every title stays readable; the last is the card in the accent ground and a red badge with the number pops onto its
// corner and keeps throbbing. "It keeps coming", "the pile of work", "everything it sent".
// Props: count (cards, 3-14), field (ground), top (ground of the last card), clear.
export const meta = {duration: 8};
export const defaults = {clear: false, field: 'paper', count: 9, top: 'wine'};

export async function mount(el, props = defaults) {
  await fonts();
  const s = stage3(el, props, {fov: 28}), {T, scene, camera} = s, N = Math.max(3, Math.min(14, props.count ?? 9)), grounds = ['paper', 'paper', 'stone', 'paper', 'blush', 'ink'];
  const pile = new T.Group(); scene.add(pile);
  const W = 3.1, H = 1.08, dz = Math.min(.42, 3.3 / (N - 1)), dy = .17, z0 = -dz * (N - 1) / 2;
  const under = shade(4.6, 5.6, .22); under.position.y = -.1; pile.add(under);
  const cards = Array.from({length: N}, (_, i) => {
    const last = i === N - 1, field = last ? props.top ?? 'wine' : grounds[i % grounds.length], f = inks(field);
    const c = slab(W, H, {thick: .14, radius: .26, face: noteTexture(i + 1, {field, title: last ? 'Your reel is live' : null}), color: f.name === 'ink' ? 'ink' : 'card', side: last ? 'ink' : 'rule'});
    c.rotation.x = -Math.PI / 2; const holder = new T.Group(); holder.add(c);
    if (i) { const sh = shade(W * 1.2, H * 1.35, .3); sh.position.y = -.09; holder.add(sh); }
    pile.add(holder);
    return {holder, i, side: i % 2 ? 1 : -1, turn: (hash(i, 2) - .5) * (last ? .08 : .17), x: (hash(i, 5) - .5) * .24, at: .1 + i * Math.min(.2, 2 / N), last};
  });
  const badge = plate(.62, .62, badgeTexture(N), {transparent: true}); badge.rotation.x = -Math.PI / 2; pile.add(badge);
  const done = cards[N - 1].at + .45;
  return {seek(t) {
    s.hold(.9); const push = smooth(span(t, 0, meta.duration));
    camera.position.set(2 - push * .8, 10.4 - push * .9, 7.2 - push * .6); camera.lookAt(0, .55, .25);
    pile.rotation.y = -.2 + push * .22 + Math.sin(t * .8) * .025;
    cards.forEach(p => {
      const q = span(t, p.at, .5), e = POP(q), gap = 1 - e, lift = gap > 0 ? gap * 4 : -gap * 1.3;
      const wave = t > done + .6 ? Math.max(0, Math.sin(t * 3.4 - p.i * .55)) ** 10 * .13 : 0;
      p.holder.visible = q > 0;
      p.holder.position.set(p.x + p.side * gap * .9 + (p.last ? Math.sin(t * 2.1) * .025 : 0), p.i * dy + lift + wave, z0 + p.i * dz);
      p.holder.rotation.set(gap * .35, p.turn + p.side * gap * .6, p.side * gap * .3);
    });
    const b = POP(span(t, done, .5)), beat = 1 + .1 * Math.max(0, Math.sin(t * 6)) ** 4, top = cards[N - 1];
    badge.visible = t > done; badge.scale.setScalar(Math.max(.001, b * beat));
    badge.position.set(top.x + W / 2 - .12, (N - 1) * dy + .36, z0 + (N - 1) * dz - H / 2 + .04); badge.rotation.z = mix(1.2, -.12, b);
    s.render(t);
  }};
}
