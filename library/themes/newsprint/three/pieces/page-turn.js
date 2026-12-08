import {stage3, fonts, leafTexture, slab, shade, matte, marker, span, smooth, clamp, easeIn, POP} from './_scene.js';

// A tear-off calendar hanging in front of the lens: the block swings in on its rings, its corner lifts, and one leaf
// after another rips off and flutters away, a new big date under each; the red marker circles the day it stops on.
// "Day after day", "next", "the week went by".
// Props: turns (leaves that tear off, 1-5), every (seconds between tears), field (ground), clear.
export const meta = {duration: 8};
export const defaults = {clear: false, field: 'stone', turns: 4, every: 1.5};

const W = 2.8, H = 2.7, SEG = 14;
const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export async function mount(el, props = defaults) {
  await fonts();
  const s = stage3(el, props, {fov: 28}), {T, scene, camera} = s, n = Math.max(1, Math.min(5, props.turns ?? 4)), every = props.every ?? 1.5, book = new T.Group(); scene.add(book);
  const back = shade(5, 5.4, .24); back.rotation.x = 0; back.position.set(.3, -.45, -.75); book.add(back);
  for (let k = 3; k >= 1; k--) { const b = slab(W, H + .72, {thick: .07, radius: .16, color: k % 2 ? 'fog' : 'stone', side: 'rule'}); b.position.set(k * .035, .3 - k * .06, -.07 - k * .085); book.add(b); }
  const head = slab(W, .78, {thick: .22, radius: .14, color: 'crimson', side: 'wine'}); head.position.set(0, H / 2 + .31, 0); book.add(head);
  for (const x of [-.75, .75]) {
    const ring = new T.Mesh(new T.TorusGeometry(.2, .055, 10, 32), matte('ink')); ring.position.set(x, H / 2 + .72, .02); ring.rotation.y = Math.PI / 2; book.add(ring);
    const hole = new T.Mesh(new T.CircleGeometry(.085, 24), matte('ink')); hole.position.set(x, H / 2 + .5, .12); book.add(hole);
  }
  const top = -.08 + H / 2;
  // leaves from the bottom of the pile to the top; leaf 0 stays, the others tear off, the highest first
  const leaves = Array.from({length: n + 1}, (_, i) => {
    const order = n - i, day = 12 + order, geo = new T.PlaneGeometry(W - .06, H, 1, SEG);
    const m = new T.Mesh(geo, new T.MeshLambertMaterial({map: leafTexture(day, {week: DAYS[order % 6], word: i === 0 ? 'post it' : 'not yet'}), side: T.DoubleSide}));
    const holder = new T.Group(); holder.add(m); book.add(holder);
    return {holder, geo, i, at: i ? .85 + order * every : Infinity, dir: order % 2 ? 1 : -1, z: .03 + i * .012};
  });
  const ring = marker(.98, .72, {width: .05}); ring.position.set(0, top - H * .53, .15); book.add(ring);
  const shape = (l, curl) => {
    const pos = l.geo.attributes.position;
    for (let r = 0; r <= SEG; r++) { const u = r / SEG, a = u * u * curl; for (let c = 0; c < 2; c++) pos.setXYZ(r * 2 + c, (c - .5) * (W - .06), -u * H + (1 - Math.cos(a)) * .9 * u, Math.sin(a) * .9 * u); }
    pos.needsUpdate = true; l.geo.computeVertexNormals();
  };
  const stop = .85 + (n - 1) * every + .7;
  return {seek(t) {
    s.hold(.9); const push = smooth(span(t, 0, meta.duration)), inn = POP(span(t, .02, .6));
    camera.position.set(1.7 - push * 1.1, .75 - push * .25, 11.1 - push * .8); camera.lookAt(0, .16, 0);
    book.position.y = (1 - inn) * 4.2; book.rotation.set(-.05, -.16 + push * .2, (1 - inn) * .3 + Math.sin(t * 1.7) * .022);
    leaves.forEach(l => {
      const ready = l.i ? smooth(span(t, l.at - .38, .38)) : 0, d = l.i ? span(t, l.at, .85) : 0, a = easeIn(d);
      const idle = (l.i === 0 ? .12 : .04) * (1 + Math.sin(t * 3.1 + l.i));
      shape(l, d > 0 ? .9 * (1 - d) + Math.sin(d * 11) * .5 : idle + ready * .9);
      l.holder.visible = d < 1;
      l.holder.position.set(l.dir * a * 3.8 + l.dir * Math.sin(d * Math.PI) * .5, top - a * 4.6 + Math.sin(d * Math.PI) * .55, l.z + Math.sin(d * Math.PI * .5) * 1.1);
      l.holder.rotation.set(-a * .9, l.dir * a * .7, -l.dir * (ready * .035 + a * 1.25));
    });
    ring.draw(smooth(span(t, stop, .5)));
    s.render(t);
  }};
}
