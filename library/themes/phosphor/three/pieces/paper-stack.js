import {stage3, screenTexture, wireBox, grid, scanPlane, beams, cornerEdges, glowMat, flick, stepped, span, glide, smooth} from './_scene.js';

// Data slabs stacking: wireframe slabs flicker into being above a grid floor and drop in hard steps onto the pile,
// one after another; the last is the live one, lime, with its screen on top. When the stack is whole a scan plane
// runs up and down it, lighting each slab it crosses. "The drafts", "everything it wrote", "the pile of work".
// Props: count (slabs, 3-14), field (ground), top (kit colour of the last slab's edges), clear.
export const meta = {duration: 8};
export const defaults = {clear: false, field: 'paper', count: 9, top: 'crimson'};

const W = 2.5, D = 2.5, H = .14, GAP = .26;
export function mount(el, props = defaults) {
  const s = stage3(el, props, {fov: 28}), {T, scene, camera} = s, N = Math.max(3, Math.min(14, props.count ?? 9)), pile = new T.Group(); scene.add(pile);
  const top = !props.top || props.top === 'wine' ? 'crimson' : props.top, total = (N - 1) * GAP + H;
  const floor = grid(11, 22); floor.position.y = -.05; pile.add(floor);
  const slabs = Array.from({length: N}, (_, i) => {
    const last = i === N - 1, g = wireBox(W, H, D, {color: last ? top : 'umber', th: last ? .032 : .016, fill: last ? 'blush' : 'night2', opacity: .9, halo: last ? 4 : 3});
    if (last) { const scr = new T.Mesh(new T.PlaneGeometry(W * .92, D * .92), glowMat('night', {map: screenTexture(N, {kind: 'meter', title: 'reciente', hot: true, w: 420, h: 420})})); scr.rotation.x = -Math.PI / 2; scr.position.y = H / 2 + .004; g.add(scr); g.screen = scr; }
    const tags = beams([[[-W / 2 + .14, 0, D / 2 + .006], [-W / 2 + .14 + .22 + (i % 3) * .2, 0, D / 2 + .006]], [[W / 2 - .3, 0, D / 2 + .006], [W / 2 - .14, 0, D / 2 + .006]]], last ? top : 'wine', .036, {halo: 2});
    g.add(tags); pile.add(g); return {g, tags, last, y: i * GAP + H / 2, at: .12 + i * .17};
  });
  const ret = beams(cornerEdges(W + .5, D + .5, .4).map(p => p.map(([x, y]) => [x, 0, y])), top, .026); pile.add(ret);
  const scan = scanPlane(W + .8, D + .8); pile.add(scan);
  const done = .12 + N * .17 + .45;
  return {seek(t) {
    s.hold(1); const push = smooth(span(t, 0, meta.duration)), mid = total / 2 + .12;
    camera.position.set(5.2 - push * .9, 4.6 - push * .5 + mid, 7.6 - push * .9); camera.lookAt(0, mid, 0);
    pile.rotation.y = -.18 + push * .3;
    const sweep = t > done ? (Math.sin((t - done) * 2.1 - Math.PI / 2) + 1) / 2 : 0, sy = -.05 + sweep * (total + .5);
    scan.position.y = sy; scan.fade(flick(t, done - .1));
    slabs.forEach(p => {
      const on = flick(t, p.at, .2), q = stepped(glide(span(t, p.at + .1, .36)), 7), settled = q >= 1;
      p.g.visible = on > 0; p.g.position.y = p.y + (1 - q) * 2.1;
      const near = t > done && Math.abs(sy - p.y) < GAP * .6;
      p.g.edges.tint(p.last ? top : near || (!settled) ? 'ink' : 'umber').fade(on);
      p.g.solid.visible = settled; p.tags.fade(settled ? (near ? 1 : .8) : 0);
      if (p.g.screen) p.g.screen.visible = settled && flick(t, p.at + .46) > .5;
    });
    const r = glide(span(t, done - .25, .45)); ret.position.y = total + .02; ret.scale.setScalar(1 + (1 - r) * .5); ret.fade(r > 0 ? flick(t, done - .25) : 0);
    s.render(t);
  }};
}
