import {stage3, paperTexture, shade, matte, clock, fallOf, pop, span, hash, C, clamp} from './_scene.js';

// A DECK OF CARDS FLIPPING: a pile of kraft card backs sits on the left of the table; one after another the top card is flicked over
// the gap, flips in the air (it swings past flat and settles, in stop-motion steps) and lands face up on a second pile on the right.
// Every face is a different paper with a big ransom-note character; the last card to land is the accent. "Next", "the options", "turn it over".
// Props: labels (characters or short words, 3-8), accent (last card's colour role), field (table), clear, life.
export const meta = {duration: 6};
export const defaults = {clear: false, field: 'paper', labels: ['1', '2', '3', '4', '5'], accent: 'crimson'};

export function mount(el, props = defaults) {
  const s3 = stage3(el, props, {fov: 30}), {T, scene, camera} = s3, labels = (props.labels?.length ? props.labels : defaults.labels).slice(0, 8), N = labels.length, W = 1.5, H = 2.1, TH = .035;
  const faces = [C.paper, C.card, C.stone, C.sun, C.pink, C.clay, C.fog, C.tile];
  const group = new T.Group(); scene.add(group);
  const shL = shade(2.4, 3.2, .26), shR = shade(2.4, 3.2, .26); shL.position.set(-1.45, .01, 0); shR.position.set(1.45, .01, 0); group.add(shL, shR);
  const cards = labels.map((lab, i) => {
    const last = i === N - 1, edge = matte(C.card2), ft = paperTexture(last ? C[props.accent] ?? C.crimson : faces[i % faces.length], {seed: i * 7 + 3, w: 256, h: 360, letter: String(lab), glyph: last ? C.card : C.ink}).clone(), back = matte(null, paperTexture(C.clay, {seed: 41, w: 256, h: 360, hatch: C.umber}));
    ft.needsUpdate = true; ft.wrapS = ft.wrapT = T.RepeatWrapping; ft.repeat.set(-1, -1); ft.offset.set(1, 1); const front = matte(null, ft);
    const m = new T.Mesh(new T.BoxGeometry(W, TH, H), [edge, edge, back, front, edge, edge]); group.add(m);
    return {m, i, t0: .9 + i * .55, jx: (hash(i, 3) - .5) * .12, jz: (hash(i, 4) - .5) * .12, jr: (hash(i, 5) - .5) * .12, tilt: (hash(i, 6) - .5) * .5};
  });
  return {seek(t) {
    s3.hold(.9); const c = clock(t, props, meta.duration), q = c.q, f = fallOf(c.ex), enter = pop(span(q, 0, .5));
    group.visible = f.vis; group.position.y = f.y; group.rotation.z = f.rz * .3; group.scale.setScalar(Math.max(.001, .45 + .55 * enter));
    cards.forEach(k => {
      const u = span(q, k.t0, .62), e = pop(u), lift = Math.sin(Math.PI * clamp(u)) * 1.7, left = -1.45, right = 1.45;
      const x = left + (right - left) * e + (u < 1 ? 0 : 0), restL = (N - 1 - k.i) * TH, restR = k.i * TH;
      const y = u <= 0 ? restL + TH / 2 : u >= 1 ? restR + TH / 2 : restL * (1 - e) + restR * e + TH / 2 + lift;
      k.m.position.set(u <= 0 ? left + k.jx : x + (u >= 1 ? k.jx : 0), y, k.jz + (u > 0 && u < 1 ? k.tilt * Math.sin(Math.PI * u) : 0));
      k.m.rotation.set(0, k.jr + c.boil(k.i + 11) * .02, Math.PI * e);
    });
    camera.position.set(0, 9.4, 6.2); camera.lookAt(0, 0, .15);
    s3.render();
  }};
}
