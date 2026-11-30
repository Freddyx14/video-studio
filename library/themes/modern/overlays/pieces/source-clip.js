import {C, F, STEP, clamp, span, snap, io, up} from '../../kit.js';

// A clip of a source: a real screenshot of an article, a post or a page on a hard-edged white sheet, with the key
// sentence marked while it is said. The sheet arrives on the beat, the view can push in on the passage, and each mark
// draws itself across its words: a highlighter wipe, an underline or a pen box. A white tab names the source.
// Screenshots only: the words on the sheet are the source's own, never retyped.
// Props: src, imgWidth / imgHeight (the screenshot's pixel size), x / y / width / height (the sheet in the frame; the
// height follows the crop when left out), crop {x, y, width, height} (the part of the screenshot shown, in its pixels;
// the whole picture by default), focus (a second crop the view pushes in to) with pushAt / push (seconds), marks
// [{x, y, width, height, at, style}] (boxes in screenshot pixels, one per line of text; style marker | underline | box),
// sweep (seconds a mark takes to draw), color (the marker), tilt (degrees), enter (rise | drop | left | right | pop |
// cut), label (the source tab), labelAt (top | bottom), backdrop (a colour behind the sheet, for a full-screen cutaway).
export const meta = {duration: 3.5, live: true};
export const defaults = {src: '', imgWidth: 1170, imgHeight: 900, x: 60, y: 230, width: 960, height: null, crop: null, focus: null, pushAt: .5, push: 1.6,
  marks: [], sweep: .32, color: '#FFE04A', tilt: 0, enter: 'rise', label: '', labelAt: 'top', backdrop: ''};

const NS = 'http://www.w3.org/2000/svg';
let ids = 0;
const node = (parent, tag, attrs = {}) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); parent.appendChild(n); return n; };

export async function mount(el, props = defaults) {
  const p = {...defaults, ...props}, pic = new Image();
  if (p.src) { pic.src = p.src; await pic.decode().catch(() => {}); }                 // decoded before the first seek
  const iw = pic.naturalWidth || p.imgWidth, ih = pic.naturalHeight || p.imgHeight;
  const crop = {x: 0, y: 0, width: iw, height: ih, ...p.crop}, w = p.width, h = p.height ?? Math.round(w * crop.height / crop.width);
  // The view keeps the sheet's shape: a crop of another shape is widened or heightened around its centre.
  const shaped = c => { const r = w / h, cx = c.x + c.width / 2, cy = c.y + c.height / 2, width = Math.max(c.width, c.height * r), height = width / r;
    return {x: clamp(cx - width / 2, 0, Math.max(0, iw - width)), y: clamp(cy - height / 2, 0, Math.max(0, ih - height)), width, height}; };
  const from = shaped(crop), to = p.focus ? shaped({...crop, ...p.focus}) : from;
  el.style.background = 'transparent';
  const svg = node(el, 'svg', {viewBox: '0 0 1080 1920', preserveAspectRatio: 'xMidYMid meet'}), id = `source-clip-${++ids}`, defs = node(svg, 'defs');
  Object.assign(svg.style, {width: '100%', height: '100%', display: 'block'});
  const back = p.backdrop ? node(svg, 'rect', {x: -200, y: -200, width: 1480, height: 2320, fill: p.backdrop}) : null;
  node(node(defs, 'filter', {id, x: '-15%', y: '-15%', width: '130%', height: '140%'}), 'feDropShadow', {dx: 0, dy: 16, stdDeviation: 22, 'flood-color': '#000', 'flood-opacity': .5});
  const cx = p.x + w / 2, cy = p.y + h / 2, sheet = node(svg, 'g'), card = node(sheet, 'g', {filter: `url(#${id})`});
  node(card, 'rect', {x: p.x, y: p.y, width: w, height: h, fill: '#FFFFFF'});
  const view = node(card, 'svg', {x: p.x, y: p.y, width: w, height: h, preserveAspectRatio: 'none'});
  view.style.isolation = 'isolate';
  if (pic.naturalWidth) node(view, 'image', {href: p.src, x: 0, y: 0, width: iw, height: ih, preserveAspectRatio: 'none'});
  const marks = [].concat(p.marks ?? []).map(m => {
    const style = m.style ?? 'marker', padX = m.height * .12, padY = m.height * .06, box = {x: m.x - padX, y: m.y - padY, width: m.width + 2 * padX, height: m.height + 2 * padY};
    if (style === 'box') {
      const length = 2 * (box.width + box.height), n = node(view, 'rect', {...box, fill: 'none', stroke: m.color ?? '#E5322D', 'stroke-width': Math.max(6, m.height * .11), 'stroke-linejoin': 'round', 'stroke-dasharray': length, 'stroke-dashoffset': length});
      return {m, draw: k => n.setAttribute('stroke-dashoffset', (length * (1 - k)).toFixed(1))};
    }
    const bar = style === 'underline' ? {x: box.x, y: m.y + m.height * .96, width: box.width, height: Math.max(8, m.height * .13)} : box;
    const n = node(view, 'rect', {...bar, width: 0, fill: m.color ?? (style === 'underline' ? '#E5322D' : p.color)});
    if (style === 'marker') n.style.mixBlendMode = 'multiply';                          // the type stays black under the ink
    return {m, draw: k => n.setAttribute('width', (bar.width * k).toFixed(1))};
  });
  node(sheet, 'rect', {x: p.x, y: p.y, width: w, height: h, fill: 'none', stroke: C.ink, 'stroke-opacity': .18, 'stroke-width': 2});
  let tab = null;
  if (p.label) {
    const text = up(p.label), th = 62, tw = text.length * 21.6 + 48, ty = p.labelAt === 'bottom' ? p.y + h : p.y - th;
    tab = node(sheet, 'g');
    node(tab, 'rect', {x: p.x, y: ty, width: tw, height: th, fill: C.ink});
    const t = node(tab, 'text', {x: p.x + 24, y: ty + 42, fill: C.white, 'font-size': 30, 'font-weight': 800, 'font-family': `${F.sans}, Helvetica, Arial, sans-serif`, 'letter-spacing': '.14em'});
    t.textContent = text;
  }
  const life = p.life ?? meta.duration, arrive = p.enter === 'cut' ? 0 : STEP * 1.4, leave = STEP;
  const off = {rise: [0, 260], drop: [0, -260], left: [-420, 0], right: [420, 0], pop: [0, 0], cut: [0, 0]}[p.enter] ?? [0, 260];
  return {
    seek(t) {
      const a = arrive ? snap(span(t, 0, arrive)) : 1, b = span(t, life - leave, leave), k = a * (1 - b * b);
      const scale = p.enter === 'pop' ? .78 + .22 * a : 1, tilt = p.tilt + (1 - a) * (p.tilt >= 0 ? 4 : -4) * (arrive ? 1 : 0);
      sheet.setAttribute('opacity', clamp(k * 1.6).toFixed(3));
      sheet.setAttribute('transform', `translate(${(off[0] * (1 - a)).toFixed(1)} ${(off[1] * (1 - a) + 40 * b * b).toFixed(1)}) translate(${cx} ${cy}) rotate(${tilt.toFixed(2)}) scale(${scale.toFixed(4)}) translate(${-cx} ${-cy})`);
      if (back) back.setAttribute('opacity', clamp(a * (1 - b)).toFixed(3));
      const e = io(span(t, p.pushAt, p.push)), v = {x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, width: from.width + (to.width - from.width) * e, height: from.height + (to.height - from.height) * e};
      view.setAttribute('viewBox', `${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.width.toFixed(1)} ${v.height.toFixed(1)}`);
      for (const mk of marks) mk.draw(snap(span(t, mk.m.at ?? .6, mk.m.sweep ?? p.sweep)));
      if (tab) tab.setAttribute('opacity', clamp(span(t, STEP, STEP)).toFixed(3));
    },
  };
}
