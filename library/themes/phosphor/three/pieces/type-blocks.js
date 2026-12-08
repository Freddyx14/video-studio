import {stage3, wireBox, grid, scanPlane, beams, rectEdges, cornerEdges, flick, stepped, span, glide, smooth} from './_scene.js';

// A system map as architecture: on a grid floor the blocks of a layout extrude one after another as wireframe
// volumes (header bar, three columns, a tall core block in lime, side modules), each rising in hard steps from its
// footprint; a scan plane then sweeps through them and a reticle holds the core. "How it is built", "the structure",
// "the layout".
// Props: field (ground), accent (kit colour of the core block), clear.
export const meta = {duration: 8};
export const defaults = {clear: false, field: 'paper', accent: 'crimson'};

// x, z (centre, in floor units: the plan is 4 x 5.4), w, d, height, role
const BLOCKS = [[-.55, -2.05, 2.5, .34, .22, 'bright'], [1.5, -2.05, .6, .34, .14, 'lit'], [-1.2, -.55, 1.2, 2.1, .4, 'dim'], [.15, -.9, 1.2, 1.4, .64, 'dim'], [1.5, -.55, .6, 2.1, .3, 'dim'],
  [.48, .55, 1.86, 1.1, 1.3, 'accent'], [-1.2, 1.55, 1.2, 1.7, .52, 'dim'], [.48, 1.85, 1.86, 1.1, .34, 'bright'], [-1.5, 2.64, .6, .14, .1, 'lit'], [1.5, 2.64, .6, .14, .1, 'lit']];

export function mount(el, props = defaults) {
  const s = stage3(el, props, {fov: 28}), {T, scene, camera} = s, plan = new T.Group(); scene.add(plan);
  const accent = !props.accent || props.accent === 'wine' ? 'crimson' : props.accent;
  plan.add(grid(13, 26));
  const edge = beams(rectEdges(4.4, 5.9).map(p => p.map(([x, y]) => [x, .005, y])), 'rule', .018, {halo: 0}), corners = beams(cornerEdges(4.8, 6.3, .45).map(p => p.map(([x, y]) => [x, .01, y])), accent, .036); plan.add(edge, corners);
  const blocks = BLOCKS.map(([x, z, w, d, h, role], i) => {
    const core = role === 'accent', color = core ? accent : role === 'bright' ? 'ink' : role === 'lit' ? 'wine' : 'umber';
    const g = new T.Group(); g.position.set(x, 0, z); plan.add(g);
    const foot = beams(rectEdges(w, d).map(p => p.map(([a, b]) => [a, .012, b])), color, .014, {halo: 0}); g.add(foot);
    // levels: one volume per height step, so the edges keep their thickness while the block rises
    const levels = Array.from({length: 6}, (_, k) => { const m = wireBox(w, h * (k + 1) / 6, d, {color, th: core ? .032 : .017, fill: core ? 'blush' : 'night2', opacity: core ? .8 : .88, halo: core ? 4 : 2.6}); m.position.y = h * (k + 1) / 12; m.visible = false; g.add(m); return m; });
    const slats = core ? beams([.25, .5, .75].flatMap(f => rectEdges(w, d).map(p => p.map(([a, b]) => [a, h * f, b]))), 'wine', .01, {halo: 0}) : null; if (slats) g.add(slats);
    return {g, foot, levels, slats, h, core, at: .22 + i * .11};
  });
  const C5 = BLOCKS[5], lock = beams(cornerEdges(C5[2] + .4, C5[3] + .4, .3).map(p => p.map(([x, y]) => [x, 0, y])), 'ink', .024); lock.position.set(C5[0], C5[4] + .14, C5[1]); plan.add(lock);
  const scan = scanPlane(4.6, 6.1, accent); plan.add(scan);
  return {seek(t) {
    s.hold(.8); const push = smooth(span(t, 0, meta.duration));
    camera.position.set(5.4 - push * 1.8, 8 - push * .6, 9.8 - push * .8); camera.lookAt(0, .2, .3);
    plan.rotation.y = -.14 + push * .12;
    edge.fade(flick(t, 0)); corners.fade(flick(t, .1));
    blocks.forEach(b => {
      b.foot.fade(flick(t, b.at - .18, .18));
      const q = stepped(glide(span(t, b.at, .5)), 6), k = Math.round(q * 6) - 1;
      b.levels.forEach((m, j) => { m.visible = j === k; });
      b.slats?.fade(q >= 1 ? flick(t, b.at + .5) : 0);
    });
    const r = glide(span(t, 1.55, .45)); lock.scale.setScalar(1 + (1 - r) * .7); lock.fade(r > 0 ? flick(t, 1.55) : 0);
    const u = t > 1.8 ? (t - 1.8) * .42 % 1 : 0; scan.position.y = .05 + u * 1.7; scan.fade(t > 1.8 ? Math.min(1, (1 - u) * 4, u * 8) : 0);
    s.render(t);
  }};
}
