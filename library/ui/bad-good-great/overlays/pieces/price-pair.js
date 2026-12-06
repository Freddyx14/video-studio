import {PAIR, SIDES, clamp, easeOut, fadeOut, uid, stage, node, group, rr, text, measure, fit, loadPictures} from '../../ui.js';

// Paid or free: two tiles above the speaker's head, each holding a logo with the tool's name under it. The left one sits under a red PAID, the
// right one under a green FREE. Both start blurred, so the viewer sees that an answer is coming. A tile comes into
// focus at its `reveal` time: the moment the speaker points at it ("this costs 20", "but this is free"). The paid logo
// is then crossed out and its price pops up on a red tag under the tile, while the price is being said;
// the free one gets a green "$0" tag.
// Props: items (two of {name, price, picture | pictures}; a picture address from the server root, `pictures` for two
// logos side by side with a plus between them; the name is written under the logo, or alone when there is no picture), reveal (seconds after
// the piece starts, one per tile; null keeps that tile blurred), strike (false: no cross on the paid logo), labels /
// colors (to rename or recolour the two sides), y (centre of the labels; 280 keeps them under the app's top bar), tile
// (its side), label (the label's size), blur (how soft a hidden tile is).
export const meta = {duration: 5, live: true};
export const defaults = {
  items: [{name: 'Claude Code Pro', price: '$20/mo'}, {name: 'OpenCode', price: '$0'}], reveal: [.8, 2.2], strike: true,
  labels: SIDES.map(s => s.label), colors: SIDES.map(s => s.color), y: PAIR.y, tile: PAIR.tile, label: PAIR.label, blur: 22,
};
// seconds: the row's entrance, a tile coming into focus, then (after the focus) the cross and the price tag
const ENTER = .25, FOCUS = .2, CROSS = [.32, .44], STROKE = .14, TAG = [.6, .3], POP = .3;
const back = x => { const k = clamp(x) - 1; return 1 + 2.70158 * k * k * k + 1.70158 * k * k; };

export async function mount(el, props = defaults) {
  const p = {...defaults, ...props}, svg = stage(el), row = group(svg), items = [0, 1].map(i => p.items?.[i] ?? {});
  const wanted = items.map(item => (item.pictures?.length ? item.pictures : [item.picture]).filter(Boolean).slice(0, 2));
  const loaded = await loadPictures(wanted.flat(), 400);
  const S = p.tile, pad = S * .1, box = S - pad * 2, central = {'dominant-baseline': 'central'};

  const tiles = items.map((item, i) => {
    const cx = PAIR.centres[i], top = p.y, y = top + p.label * .62, cy = y + S / 2, color = p.colors[i] ?? SIDES[i].color;
    const col = group(row);
    // the side: heavy capitals in its colour with a dark edge, readable on any footage
    node(col, 'text', {x: cx, y: top, 'font-family': '"Inter Tight", Inter, system-ui, sans-serif', 'font-size': p.label, 'font-weight': 800, fill: color,
      'text-anchor': 'middle', 'dominant-baseline': 'central', 'letter-spacing': p.label * .04, stroke: 'rgba(0,0,0,.55)', 'stroke-width': p.label * .1,
      'stroke-linejoin': 'round', 'paint-order': 'stroke fill', style: `filter:drop-shadow(0 ${p.label * .05}px ${p.label * .1}px rgba(0,0,0,.45))`}, p.labels[i] ?? SIDES[i].label);
    const card = group(col);
    rr(card, cx - S / 2, y, S, S, S * .12, '#FFFFFF', {filter: svg.softShadow});
    // the logo, alone in the tile: blurred until its moment
    const blurId = uid('blur'), filter = node(svg.defs, 'filter', {id: blurId, x: '-30%', y: '-30%', width: '160%', height: '160%'});
    const blur = node(filter, 'feGaussianBlur', {stdDeviation: p.blur});
    const inner = group(card, {filter: `url(#${blurId})`});
    const name = String(item.name ?? '').toUpperCase(), price = String(item.price ?? '');
    const pictures = loaded.splice(0, wanted[i].length).filter(Boolean);
    // under a logo, what it is: the tool's name on one line, or on two when it is long ("Blotato ContentSkills")
    const wide = (line, size) => measure(svg, line, size, 800), room = S * .88, oneLine = S * .1, twoLine = S * .088;
    const breaks = [...name].flatMap((c, k) => k && k < name.length - 1 && (c === ' ' || c === '/') ? [[name.slice(0, c === '/' ? k + 1 : k), name.slice(k + 1)]] : []);
    const lines = !pictures.length || !name ? [] : wide(name, oneLine) <= room || !breaks.length ? [name]
      : breaks.map(pair => ({pair, width: Math.max(...pair.map(line => wide(line, twoLine)))})).sort((a, b) => a.width - b.width)[0].pair;
    const lineSize = lines.length > 1 ? twoLine : oneLine, band = lines.length ? lines.length * lineSize * 1.14 + S * .05 : 0;
    const logoTop = y + (lines.length ? S * .07 : pad), logoH = lines.length ? S - S * .07 - band - S * .03 : box, logoCy = logoTop + logoH / 2;
    lines.forEach((line, k) => text(inner, cx, y + S - band + lineSize * (.62 + k * 1.14), fit(svg, line, S * .92, lineSize, 800), lineSize, 800, '#0F0F0F', 'middle', {...central, 'letter-spacing': lineSize * .03}));
    if (pictures.length === 2) {
      // two tools that are used together: both logos, a plus between them
      const plus = S * .13, side = Math.min(logoH, (box - plus) / 2);
      pictures.forEach((href, k) => node(inner, 'image', {href, x: k ? cx + plus / 2 : cx - plus / 2 - side, y: logoCy - side / 2, width: side, height: side, preserveAspectRatio: 'xMidYMid meet'}));
      text(inner, cx, logoCy + 1, '+', plus, 800, '#0F0F0F', 'middle', central);
    } else if (pictures.length) node(inner, 'image', {href: pictures[0], x: cx - logoH / 2, y: logoTop, width: logoH, height: logoH, preserveAspectRatio: 'xMidYMid meet'});
    else {
      // no logo yet: the tool's name, on up to three lines
      const size = S * .13, words = name.split(/\s+|(?<=\/)/).filter(Boolean), lines = [];
      for (const w of words) {
        const last = lines[lines.length - 1];
        if (last && measure(svg, `${last} ${w}`, size, 800) <= box) lines[lines.length - 1] = `${last} ${w}`; else lines.push(w);
      }
      const shown = lines.slice(0, 3);
      shown.forEach((line, k) => text(inner, cx, cy + (k - (shown.length - 1) / 2) * size * 1.15, fit(svg, line, box, size, 800), size, 800, '#0F0F0F', 'middle', {...central, 'letter-spacing': size * .03}));
    }
    // the cross over the paid logo: two strokes, each drawn from its top corner
    const strokes = [];
    if (i === 0 && p.strike !== false) {
      const a = logoH * .46, length = 2 * a * Math.SQRT2, cross = group(card);
      for (const dir of [1, -1]) {
        const ends = {x1: cx - a * dir, y1: logoCy - a, x2: cx + a * dir, y2: logoCy + a, 'stroke-linecap': 'round', 'stroke-dasharray': length, 'stroke-dashoffset': length, opacity: 0};
        strokes.push({length, lines: [node(cross, 'line', {...ends, stroke: '#FFFFFF', 'stroke-width': S * .115}), node(cross, 'line', {...ends, stroke: color, 'stroke-width': S * .075})]});
      }
    }
    // the price, on a tag hanging under the tile (the name keeps the tile's lower edge): it pops up once the logo is in focus
    let tag = null, tagY = y + S;
    if (price) {
      const size = S * .2, shown = fit(svg, price, S * 1.02 - size * .9, size, 800), w = Math.max(S * .5, measure(svg, shown, size, 800) + size * .9), h = size * 1.45;
      tag = group(col, {opacity: 0});
      tagY = y + S + h * .4;
      rr(tag, -w / 2, -h / 2, w, h, h / 2, color, {stroke: '#FFFFFF', 'stroke-width': size * .09, filter: svg.softShadow});
      text(tag, 0, size * .03, shown, size, 800, '#FFFFFF', 'middle', central);
    }
    return {card, blur, strokes, tag, tagDelay: TAG[i], at: p.reveal?.[i], cx, cy, tagY};
  });

  return {
    seek(t) {
      row.setAttribute('opacity', easeOut(t / ENTER) * fadeOut(t, p.life, .1));
      for (const tile of tiles) {
        const on = typeof tile.at === 'number', since = on ? t - tile.at : -1, k = on ? clamp(since / FOCUS) : 0;
        tile.blur.setAttribute('stdDeviation', (p.blur * (1 - easeOut(k))).toFixed(2));
        tile.card.setAttribute('opacity', .82 + .18 * k);
        // a small swell while it sharpens, back to its size once sharp
        tile.card.setAttribute('transform', `translate(${tile.cx} ${tile.cy}) scale(${(1 + .05 * Math.sin(Math.PI * k)).toFixed(4)}) translate(${-tile.cx} ${-tile.cy})`);
        tile.strokes.forEach((stroke, n) => {
          const d = clamp((since - CROSS[n]) / STROKE);
          for (const line of stroke.lines) { line.setAttribute('stroke-dashoffset', (stroke.length * (1 - easeOut(d))).toFixed(2)); line.setAttribute('opacity', d > 0 ? 1 : 0); }
        });
        if (tile.tag) {
          const d = clamp((since - tile.tagDelay) / POP);
          tile.tag.setAttribute('opacity', clamp(d * 4));
          tile.tag.setAttribute('transform', `translate(${tile.cx} ${tile.tagY}) rotate(-5) scale(${Math.max(.01, back(d)).toFixed(4)})`);
        }
      }
    },
  };
}
