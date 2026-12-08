import {stage3, fonts, ticketTexture, slab, shade, inks, span, smooth, glide, POP} from './_scene.js';

// A ring of tickets: thick notched tickets with a huge grotesque number, a tear line and a barcode bounce up into a
// circle one after another and spin past the camera, each rocking on its own. "Take a number", "all of them", "pick
// one".
// Props: count (4-10), fields (grounds of the tickets in order), marks (big text per ticket; "01"... by default),
// speed (turns of the ring per second), field (ground), clear.
export const meta = {duration: 8};
export const defaults = {clear: false, field: 'paper', count: 8, speed: .035, fields: ['stone', 'wine', 'blush', 'ink', 'paper', 'blush', 'wine', 'ink'], marks: null};

export async function mount(el, props = defaults) {
  await fonts();
  const s = stage3(el, props, {fov: 26}), {T, scene, camera} = s, N = Math.max(4, Math.min(10, props.count ?? 8)), R = 2.8, ring = new T.Group(); scene.add(ring);
  const fields = props.fields?.length ? props.fields : defaults.fields, floor = shade(9.5, 9.5, .17); floor.position.y = -1.62; scene.add(floor);
  const W = 1.74, H = 2.44, ny = -H * .2;
  const tickets = Array.from({length: N}, (_, i) => {
    const a = i / N * Math.PI * 2, f = fields[i % fields.length], k = inks(f), color = k.name === 'wine' ? 'crimson' : k.name === 'paper' ? 'card' : k.name;
    const m = slab(W, H, {thick: .1, radius: .14, notch: .13, ny, face: ticketTexture(i + 1, {field: f, mark: props.marks?.[i] ?? null}), color, side: k.red ? 'wine' : 'rule'});
    const holder = new T.Group(); holder.add(m); holder.position.set(Math.sin(a) * R, 0, Math.cos(a) * R); holder.rotation.y = a; ring.add(holder);
    return {holder, m, a, i};
  });
  return {seek(t) {
    s.hold(1); const push = smooth(span(t, 0, meta.duration));
    camera.position.set(0, 4.3 - push * .6, 15.6 - push * 1.5); camera.lookAt(0, -.1, 0);
    ring.rotation.y = -.35 - t * (props.speed ?? .035) * Math.PI * 2 - (1 - glide(span(t, 0, 1.3))) * 1.6;
    tickets.forEach(c => {
      const at = .02 + c.i * .07, q = span(t, at, .6), e = POP(q), facing = Math.max(0, Math.cos(c.a + ring.rotation.y)) ** 6;
      c.holder.visible = q > 0;
      c.holder.position.y = -(1 - e) * 4.4 + Math.sin(t * 2.3 + c.i * 1.7) * .07 + facing * .22;
      c.m.rotation.z = (1 - e) * (c.i % 2 ? .6 : -.6) + Math.sin(t * 1.8 + c.i * 2.1) * .055;
      c.m.position.z = facing * .35; c.m.scale.setScalar(1 + facing * .08);
    });
    floor.material.opacity = .17 * glide(span(t, .2, .8));
    s.render(t);
  }};
}
