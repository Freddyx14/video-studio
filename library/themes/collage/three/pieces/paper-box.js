import {stage3, paperTexture, shade, matte, clock, fallOf, pop, span, hash, C} from './_scene.js';

// A FOLDED PAPER BOX: a cut cross-shaped net lies flat on the table, its four walls fold up one after another (each swinging a little
// past square and settling), the lid flaps over the top, a strip of tape slaps across it and the finished cube hops and turns, in
// stop-motion steps. Every face is a different paper with one ransom-note letter on it; the lid is the accent. "Packed", "boxed up", "delivered".
// Props: letters (six characters: base, front, back, right, left, lid), accent (lid colour role), field (table), clear, life.
export const meta = {duration: 6};
export const defaults = {clear: false, field: 'paper', letters: 'PACKED', accent: 'crimson'};

export function mount(el, props = defaults) {
  const s3 = stage3(el, props, {fov: 30}), {T, scene, camera} = s3, S = 2, TH = .05, L = [...String(props.letters ?? defaults.letters).padEnd(6, ' ')];
  const fills = [C.clay, C.paper, C.stone, C.card, C.clay, C[props.accent] ?? C.crimson], glyphs = [C.ink, C.ink, C.ink, C.ink, C.ink, C.card];
  const mats = fills.map((f, i) => { const edge = matte(f), face = matte(null, paperTexture(f, {seed: i * 5 + 2, letter: L[i].trim() || null, glyph: glyphs[i], hatch: i === 3 ? C.umber : null})); return [edge, edge, face, face, edge, edge]; });
  const slab = i => new T.Mesh(new T.BoxGeometry(S, TH, S), mats[i]);
  const root = new T.Group(), turn = new T.Group(); root.add(turn); scene.add(root);
  const under = shade(5.2, 5.2, .3); under.position.y = .01; scene.add(under);
  const base = slab(0); base.position.y = TH / 2; turn.add(base);
  const hinge = (i, px, pz, mx, mz) => { const p = new T.Group(); p.position.set(px, 0, pz); const m = slab(i); m.position.set(mx, TH / 2, mz); p.add(m); turn.add(p); return {p, m}; };
  const front = hinge(1, 0, S / 2, 0, S / 2), back = hinge(2, 0, -S / 2, 0, -S / 2), right = hinge(3, S / 2, 0, S / 2, 0), left = hinge(4, -S / 2, 0, -S / 2, 0);
  const lid = new T.Group(); lid.position.set(0, 0, -S); const lm = slab(5); lm.position.set(0, TH / 2, -S / 2); lid.add(lm); back.p.add(lid);
  const tape = new T.Mesh(new T.BoxGeometry(.5, .02, S * 1.06), matte('blush')); tape.position.set(0, TH + .015, -S / 2); lid.add(tape);
  return {seek(t) {
    s3.hold(.9); const c = clock(t, props, meta.duration), q = c.q, f = fallOf(c.ex);
    const ang = (t0, len = .5) => Math.PI / 2 * pop(span(q, t0, len)) * 1;
    front.p.rotation.x = -ang(.8); back.p.rotation.x = ang(.95); right.p.rotation.z = ang(1.1); left.p.rotation.z = -ang(1.25);
    lid.rotation.x = ang(1.9, .55);
    const tp = pop(span(q, 2.7, .3)); tape.visible = tp > 0; tape.scale.set(Math.max(.01, tp), 1, 1);
    const hop = pop(span(q, 2.4, .5)), hopY = q > 2.4 ? Math.sin(Math.PI * Math.min(1, (q - 2.4) / .6)) * .55 * (1 - hop * .0) : 0;
    const enter = pop(span(q, 0, .45)), sc = Math.max(.001, .35 + .65 * enter);
    root.visible = f.vis; root.scale.setScalar(sc * f.s); root.position.set(0, f.y + hopY, 0); root.rotation.z = f.rz;
    turn.rotation.y = -.5 + (q > 2.4 ? (q - 2.4) * .9 : 0) + c.boil(2) * .04; turn.position.set(0, 0, 0);
    under.position.y = .01 - f.y * 0; under.visible = f.vis; under.material.opacity = .3 * (1 - Math.min(1, hopY * 1.2)) * enter;
    const k = Math.min(1, q / 2.6); camera.position.set(0, 9 - k * 3.2, 10.4 - k * 2); camera.lookAt(0, .2 + k * .9, 0);
    s3.render();
  }};
}
