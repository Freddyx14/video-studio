import {ROW, TIERS, clamp, easeOut, fadeOut, uid, stage, node, group, rr, text, fit, loadPictures} from '../../ui.js';

// Three ranked tiles above the speaker's head: BAD (red), GOOD (amber, raised) and GREAT (green). Every tile starts
// blurred, so the viewer sees that three answers are coming and waits for each. A tile comes into focus, with its name,
// at its `reveal` time: the moment the speaker points at it and says it. Nothing else moves.
// Props: items (three of {name, picture}; a picture address from the server root, or none for the name's first letter),
// reveal (seconds after the piece starts, one per tile; null keeps that tile blurred), labels / colors (to rename or
// recolour the three ranks), y (centre of the side labels; 330 keeps the raised middle label under the app's top bar), tile (its
// side), lift (how far the middle column is raised), blur (how soft a hidden tile is).
export const meta = {duration: 5, live: true};
export const defaults = {
  items: [{name: 'Meta'}, {name: 'DeepSeek'}, {name: 'Claude'}], reveal: [.8, 1.9, 2.7],
  labels: TIERS.map(t => t.label), colors: TIERS.map(t => t.color), y: ROW.y, tile: ROW.tile, lift: ROW.lift, label: ROW.label, blur: 22,
};
const ENTER = .25, FOCUS = .2;

// A logo file often has empty space around the mark (clear, or one flat colour): shown as it is, the mark is small in
// its tile. This cuts the picture down to the mark, so every logo fills its tile the same way. A picture with no
// border to cut (a photo, an app icon that fills its square) comes back as it was.
const trimmed = href => !href?.startsWith('data:') ? Promise.resolve(href) : new Promise(done => {
  const img = new Image(); img.onerror = () => done(href);
  img.onload = () => {
    try {
      const w = img.naturalWidth, h = img.naturalHeight, canvas = Object.assign(document.createElement('canvas'), {width: w, height: h}), ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, w, h).data, at = (x, y) => (y * w + x) * 4;
      // the border colour: the first corner that is not clear; a pixel is border when it is clear or close to that colour
      const corner = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]].map(([x, y]) => at(x, y)).find(i => d[i + 3] > 16), flat = corner !== undefined && [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]].every(([x, y]) => { const i = at(x, y); return d[i + 3] <= 16 || Math.abs(d[i] - d[corner]) + Math.abs(d[i + 1] - d[corner + 1]) + Math.abs(d[i + 2] - d[corner + 2]) < 30; });
      const border = i => d[i + 3] <= 16 || (flat && Math.abs(d[i] - d[corner]) + Math.abs(d[i + 1] - d[corner + 1]) + Math.abs(d[i + 2] - d[corner + 2]) < 30);
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!border(at(x, y))) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0 || ((x1 - x0 + 1) > w * .94 && (y1 - y0 + 1) > h * .94)) return done(href);
      const cw = x1 - x0 + 1, ch = y1 - y0 + 1, out = Object.assign(document.createElement('canvas'), {width: cw, height: ch});
      out.getContext('2d').drawImage(canvas, x0, y0, cw, ch, 0, 0, cw, ch); done(out.toDataURL('image/png'));
    } catch { done(href); }
  };
  img.src = href;
});

export async function mount(el, props = defaults) {
  const p = {...defaults, ...props}, svg = stage(el), row = group(svg), items = [0, 1, 2].map(i => p.items?.[i] ?? {});
  const pictures = await Promise.all((await loadPictures(items.map(item => item.picture), 400)).map(trimmed));
  const S = p.tile, pad = S * .085, nameSize = S * .13;

  const tiles = items.map((item, i) => {
    const cx = ROW.centres[i], top = p.y - (i === 1 ? p.lift : 0), y = top + p.label * .62, color = p.colors[i] ?? TIERS[i].color;
    const col = group(row);
    // the rank: heavy capitals in its colour with a dark edge, readable on any footage
    node(col, 'text', {x: cx, y: top, 'font-family': '"Inter Tight", Inter, system-ui, sans-serif', 'font-size': p.label, 'font-weight': 800, fill: color,
      'text-anchor': 'middle', 'dominant-baseline': 'central', 'letter-spacing': p.label * .04, stroke: 'rgba(0,0,0,.55)', 'stroke-width': p.label * .1,
      'stroke-linejoin': 'round', 'paint-order': 'stroke fill', style: `filter:drop-shadow(0 ${p.label * .05}px ${p.label * .1}px rgba(0,0,0,.45))`}, p.labels[i] ?? TIERS[i].label);
    const card = group(col);
    rr(card, cx - S / 2, y, S, S, S * .12, '#FFFFFF', {filter: svg.softShadow});
    // what the tile holds: blurred until its moment
    const blurId = uid('blur'), filter = node(svg.defs, 'filter', {id: blurId, x: '-30%', y: '-30%', width: '160%', height: '160%'});
    const blur = node(filter, 'feGaussianBlur', {stdDeviation: p.blur});
    const inner = group(card, {filter: `url(#${blurId})`});
    // a tile without a name (its picture carries the words) gives the whole tile to the picture
    const name = String(item.name ?? '').toUpperCase(), head = name ? nameSize * 1.3 : 0, box = S - pad * (name ? 2 : 1) - head, px = cx - box / 2, py = y + pad * (name ? 1 : .5) + head;
    if (pictures[i]) node(inner, 'image', {href: pictures[i], x: px, y: py, width: box, height: box, preserveAspectRatio: 'xMidYMid meet'});
    else {
      node(inner, 'circle', {cx, cy: py + box / 2, r: box * .44, fill: color});
      text(inner, cx, py + box / 2 + 2, name.slice(0, 1), box * .5, 800, '#FFFFFF', 'middle', {'dominant-baseline': 'central'});
    }
    // a long name ("CONTENTSKILLS") is set smaller instead of being cut short
    const titleSize = nameSize * Math.min(1, 9.5 / Math.max(1, name.length));
    const title = text(card, cx, y + pad + nameSize * .45, fit(svg, name, S - pad * 1.2, titleSize, 800), titleSize, 800, '#0F0F0F', 'middle', {'dominant-baseline': 'central', 'letter-spacing': titleSize * .04});
    return {card, blur, title, at: p.reveal?.[i], cx, cy: y + S / 2};
  });

  return {
    seek(t) {
      row.setAttribute('opacity', easeOut(t / ENTER) * fadeOut(t, p.life, .1));
      for (const tile of tiles) {
        const k = typeof tile.at === 'number' ? clamp((t - tile.at) / FOCUS) : 0;
        tile.blur.setAttribute('stdDeviation', (p.blur * (1 - easeOut(k))).toFixed(2));
        tile.title.setAttribute('opacity', k);
        tile.card.setAttribute('opacity', .82 + .18 * k);
        // a small swell while it sharpens, back to its size once sharp
        tile.card.setAttribute('transform', `translate(${tile.cx} ${tile.cy}) scale(${(1 + .05 * Math.sin(Math.PI * k)).toFixed(4)}) translate(${-tile.cx} ${-tile.cy})`);
      }
    },
  };
}
