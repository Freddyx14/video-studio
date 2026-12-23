// Drawing kit for ui/chatgpt: the ChatGPT mobile app (light) in frame pixels (1080x1920), so pieces draw the same
// screen: colours, Inter (the closest free stand-in for the app's system font), the phone screen, the top bar with the
// Chat | Work toggle, the composer, the iOS keyboard with key pop-ups, and the icons. All drawn in code: no logos, no
// app assets, and nothing from anyone's account (no names, greetings with a name, or suggestions).
const NS = 'http://www.w3.org/2000/svg';
export const F = 'Inter, "Inter Tight", system-ui, sans-serif';
/** The phone screen in its own units: 820 wide. A piece draws it at x / y scaled by width / 820 (1080 wide fills the frame's width). */
export const SCREEN = {x: 130, y: 130, width: 820, height: 1647};
export const KB_Y = 1000;
export const C = {screen: '#FFFFFF', ground: '#FCFCFC', panel: '#F9F9F9', text: '#0D0D0D', sub: '#5D5D5D', muted: '#8F8F8F', faint: '#B4B4B4', line: '#ECECEC',
  blue: '#0285FF', message: '#F4F4F4', keyboard: '#D3D6DC', key: '#FFFFFF', keyDark: '#ABB0BA', keyInk: '#3C3C43'};

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
/**
 * The colours that follow the app's accent setting. Blue (the default here) gives the blue send button and the tinted
 * blue message; "#000000" is the app's own default: a black send button and a grey message.
 */
export function accentOf(accent = C.blue) {
  const plain = /^#0{3,6}$|^#0d0d0d$/i.test(accent);
  return {send: plain ? '#000000' : accent, bubble: plain ? C.message : mix(accent, '#FFFFFF', .88), bubbleText: plain ? C.text : mix(accent, '#000000', .38), dots: plain ? '#8F8F8F' : mix(accent, '#FFFFFF', .12)};
}

let ids = 0;
export function node(parent, tag, attrs = {}, text) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, v);
  if (text !== undefined) n.textContent = text;
  parent.appendChild(n); return n;
}
/** A see-through 1080x1920 stage with the kit's two shadows (svg.shadow under the screen, svg.soft under its panels). */
export function stage(el) {
  const svg = node(el, 'svg', {viewBox: '0 0 1080 1920', preserveAspectRatio: 'xMidYMid meet'});
  svg.style.width = '100%'; svg.style.height = '100%'; svg.style.display = 'block'; el.style.background = 'transparent';
  const defs = node(svg, 'defs'), shadow = `gpt-shadow-${++ids}`, soft = `gpt-soft-${ids}`;
  node(node(defs, 'filter', {id: shadow, x: '-20%', y: '-20%', width: '140%', height: '150%'}), 'feDropShadow', {dx: 0, dy: 10, stdDeviation: 18, 'flood-color': '#000', 'flood-opacity': .3});
  const f = node(defs, 'filter', {id: soft, x: '-20%', y: '-30%', width: '140%', height: '170%'});      // the app's panel shadow: a hairline and a wide soft fall
  node(f, 'feDropShadow', {dx: 0, dy: 3, stdDeviation: 7, 'flood-color': '#000', 'flood-opacity': .07});
  svg.defs = defs; svg.shadow = `url(#${shadow})`; svg.soft = `url(#${soft})`;
  return svg;
}
export const group = (parent, attrs) => node(parent, 'g', attrs);
export const show = (n, on) => n.setAttribute('display', on ? 'inline' : 'none');
export const rr = (p, x, y, w, h, r, fill, extra = {}) => node(p, 'rect', {x, y, width: Math.max(0, w), height: Math.max(0, h), rx: Math.min(r, w / 2, h / 2), fill, ...extra});
export const circle = (p, cx, cy, r, fill, extra = {}) => node(p, 'circle', {cx, cy, r, fill, ...extra});
const pen = (col, w) => ({fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'});
export const path = (p, d, col = C.text, w = 3.4, extra = {}) => node(p, 'path', {d, ...pen(col, w), ...extra});
export const text = (p, x, y, s, size, weight = 400, fill = C.text, anchor = 'start', extra = {}) =>
  node(p, 'text', {x, y, 'font-family': F, 'font-size': size, 'font-weight': weight, fill, 'text-anchor': anchor, 'dominant-baseline': 'central', style: 'white-space:pre', ...extra}, s);
/** Width of a string in the kit's font (fonts are loaded before mount). */
export function measure(svg, s, size, weight = 400) {
  const n = node(svg, 'text', {x: -9999, y: -9999, 'font-family': F, 'font-size': size, 'font-weight': weight, style: 'white-space:pre'}, s);
  const w = n.getComputedTextLength ? n.getComputedTextLength() : String(s).length * size * .55; n.remove(); return w;
}
export function clipRect(svg, x, y, w, h, r) { const id = `gpt-clip-${++ids}`; rr(node(svg.defs, 'clipPath', {id}), x, y, w, h, r, '#000'); return `url(#${id})`; }
/** A picture decoded before mount resolves (so seek stays pure): {href, width, height}, or null when it is missing. */
export const loadPicture = url => !url ? Promise.resolve(null) : new Promise(done => {
  const img = new Image(); img.onerror = () => done(null);
  img.onload = () => done({href: url, width: img.naturalWidth || 1, height: img.naturalHeight || 1});
  img.src = url;
});

/** The phone screen: a white sheet at p.x / p.y, p.width wide, with the kit's shadow. Returns the group to draw in (820 x 1647 units, clipped). */
export function phone(svg, p) {
  const k = (p.width ?? SCREEN.width) / SCREEN.width, outer = group(svg, {transform: `translate(${p.x ?? SCREEN.x} ${p.y ?? SCREEN.y}) scale(${k})`, filter: svg.shadow});
  const inner = group(outer, {'clip-path': clipRect(svg, 0, 0, SCREEN.width, SCREEN.height, p.radius ?? 8)});
  rr(inner, 0, 0, SCREEN.width, SCREEN.height, 0, C.screen);
  return inner;
}

// ---- icons ----
export const iconPlus = (p, x, y, s = 16, col = C.text) => { path(p, `M${x - s} ${y} h${2 * s} M${x} ${y - s} v${2 * s}`, col, 3.6); };
export function iconMic(p, x, y, col = C.text, k = 1) { rr(p, x - 8 * k, y - 20 * k, 16 * k, 28 * k, 8 * k, col); path(p, `M${x - 15 * k} ${y - 2 * k} a${15 * k} ${15 * k} 0 0 0 ${30 * k} 0 M${x} ${y + 13 * k} v${9 * k}`, col, 3.4 * k); }
export const iconArrowUp = (p, x, y, col = '#fff', s = 13) => path(p, `M${x} ${y + s} V${y - s} M${x - s * .85} ${y - s * .2} L${x} ${y - s} L${x + s * .85} ${y - s * .2}`, col, 4.4);
/** The two-line menu mark with its unread dot. */
export function iconMenu(p, x, y) { path(p, `M${x - 15} ${y - 7} h17 M${x - 15} ${y + 7} h26`, C.text, 3.6); circle(p, x + 13, y - 9, 6, C.blue); }
/** New chat: a speech-bubble ring. */
export const iconNewChat = (p, x, y) => path(p, `M${x + 17} ${y - 8} a18 18 0 1 0 -6 20 l10 4 l-3 -10`, C.text, 3.6);
/** Edit (pencil on a square) and more (three dots). */
export const iconEdit = (p, x, y) => path(p, `M${x + 2} ${y - 15} h-12 a6 6 0 0 0 -6 6 v20 a6 6 0 0 0 6 6 h20 a6 6 0 0 0 6 -6 v-12 M${x - 2} ${y + 5} l3 -11 l15 -15 l8 8 l-15 15 z`, C.text, 3.4);
export function iconDots(p, x, y) { for (const dx of [-14, 0, 14]) circle(p, x + dx, y, 3.6, C.text); }
/** The thinking-effort dial beside the microphone. */
export function iconDial(p, x, y) { path(p, `M${x - 15} ${y + 9} a18 18 0 1 1 30 0`, '#5B8DEF', 3.6); path(p, `M${x} ${y + 4} l2 -14`, C.text, 3.4); circle(p, x, y + 5, 4.5, C.text); }

// ---- the screen's parts ----
const round = (g, svg, x, y) => circle(g, x, y, 44, C.screen, {filter: svg.soft});
/**
 * The top bar. mode "home": menu, the Chat | Work toggle (`tabs`, the first is on), new chat. mode "chat": menu, then
 * the edit and more buttons in one pill.
 */
export function topBar(g, svg, {mode = 'home', tabs = ['Chat', 'Work']} = {}) {
  round(g, svg, 80, 75); iconMenu(g, 80, 75);
  if (mode === 'chat') { rr(g, 612, 30, 178, 90, 45, C.screen, {filter: svg.soft}); iconEdit(g, 660, 76); iconDots(g, 740, 76); return; }
  rr(g, 245, 30, 330, 90, 45, C.screen, {filter: svg.soft}); rr(g, 252, 37, 152, 76, 38, C.line);
  text(g, 328, 76, tabs[0] ?? '', 31, 500, C.text, 'middle'); text(g, 494, 76, tabs[1] ?? '', 31, 500, C.sub, 'middle');
  round(g, svg, 740, 75); iconNewChat(g, 740, 75);
}
/** The reply bar under a chat: plus, the placeholder, the microphone and the stop button (the answer is still being made) or the send button. */
export function replyBar(g, svg, {placeholder = 'Ask ChatGPT', busy = true, send = C.blue} = {}) {
  rr(g, 70, 1535, 670, 92, 46, C.screen, {filter: svg.soft});
  iconPlus(g, 122, 1581, 15); text(g, 176, 1582, placeholder, 33, 400, C.muted); iconMic(g, 598, 1581);
  circle(g, 696, 1581, 31, send); if (busy) rr(g, 685, 1570, 22, 22, 5, '#fff'); else iconArrowUp(g, 696, 1581, '#fff', 11);
}

const ROWS = {lower: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], upper: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'], digits: ['1234567890', '-/:;()$&@"', '.,?!\'']};
const ROW_Y = [1150, 1262, 1378], KEY = {w: 66, h: 86};
const keyX = (row, n, i) => (row === 2 ? (n === 7 ? 168 : 250) : row === 1 && n === 9 ? 88 : 48) + i * 80.4;
/** Which keyboard page shows a character: letters on "lower", everything else on "digits". */
export const pageOf = ch => !ch ? 'upper' : /[a-z]/i.test(ch) ? 'lower' : 'digits';
/**
 * The iOS keyboard (light) with its suggestion bar, three pages (capitals before anything is typed, letters, digits and
 * signs) and the key pop-up. Returns {seek(typed, pressed)}: `typed` is the text so far (the page follows its last
 * character, the suggestion bar quotes its last word), `pressed` the letter whose key pops, or null.
 */
export function keyboard(g, svg, {suggestions = ['Yo', 'El', 'Hola']} = {}) {
  rr(g, 5, KB_Y, SCREEN.width - 10, SCREEN.height, 46, C.keyboard);
  const idle = group(g), busy = group(g);
  suggestions.slice(0, 3).forEach((s, i) => text(idle, 137 + i * 273, 1052, s, 32, 400, C.text, 'middle'));
  for (const x of [273, 547]) { rr(idle, x, 1034, 2, 38, 1, '#BFC3CB'); rr(busy, x, 1034, 2, 38, 1, '#BFC3CB'); }
  const guess = text(busy, 137, 1052, '', 32, 400, C.text, 'middle'), pages = {}, at = {};
  for (const page of ['upper', 'digits', 'lower']) {
    const k = pages[page] = group(g);
    ROWS[page].forEach((keys, row) => [...keys].forEach((ch, i) => {
      const x = keyX(row, keys.length, i), y = ROW_Y[row];
      rr(k, x - KEY.w / 2, y - KEY.h / 2, KEY.w, KEY.h, 11, C.key); text(k, x, y + 1, ch, page === 'lower' ? 44 : 40, 400, C.text, 'middle');
      if (page === 'lower') at[ch] = [x, y];
    }));
    rr(k, 18, ROW_Y[2] - KEY.h / 2, 88, KEY.h, 11, page === 'upper' ? C.key : C.keyDark);                                     // shift, or the page switch
    if (page === 'digits') text(k, 62, ROW_Y[2] + 1, '#+=', 28, 500, C.text, 'middle');
    else node(k, 'path', {d: `M62 ${ROW_Y[2] - 20} l22 22 h-12 v16 h-20 v-16 h-12 z`, fill: page === 'upper' ? C.text : 'none', stroke: C.text, 'stroke-width': 3.2, 'stroke-linejoin': 'round'});
    rr(k, 714, ROW_Y[2] - KEY.h / 2, 88, KEY.h, 11, C.keyDark);                                                             // delete
    path(k, `M742 ${ROW_Y[2]} l14 -15 h26 v30 h-26 z M761 ${ROW_Y[2] - 7} l12 14 m0 -14 l-12 14`, C.text, 3);
    rr(k, 15, 1447, 188, 86, 11, C.keyDark); text(k, 109, 1491, page === 'digits' ? 'ABC' : '123', 31, 500, C.text, 'middle');
    rr(k, 215, 1447, 392, 86, 11, C.key); rr(k, 619, 1447, 186, 86, 11, C.keyDark);
    path(k, 'M734 1476 v16 h-40 m12 -11 l-12 11 l12 11', C.text, 3.4);
  }
  circle(g, 88, 1608, 24, 'none', {stroke: C.keyInk, 'stroke-width': 3.4}); circle(g, 80, 1602, 3.2, C.keyInk); circle(g, 96, 1602, 3.2, C.keyInk);
  path(g, 'M76 1614 a13 10 0 0 0 24 0', C.keyInk, 3.2); iconMic(g, 730, 1606, C.keyInk, 1.25);
  const pop = group(g, {filter: svg.soft});
  node(pop, 'path', {d: 'M-52 -150 h104 a14 14 0 0 1 14 14 v62 q0 18 -22 30 q-11 7 -11 22 v80 a11 11 0 0 1 -11 11 h-44 a11 11 0 0 1 -11 -11 v-80 q0 -15 -11 -22 q-22 -12 -22 -30 v-62 a14 14 0 0 1 14 -14 z', fill: C.key, stroke: '#C4C8D0', 'stroke-width': 1.5});
  const popChar = text(pop, 0, -96, '', 70, 400, C.text, 'middle');
  let state = null;
  return {
    seek(typed = '', pressed = null) {
      const key = pressed ? at[pressed.toLowerCase()] : null, now = typed + '|' + (key ? pressed : '');
      if (now === state) return; state = now;
      const page = pageOf(typed.at(-1)), word = typed.split(/[\s/]/).pop(), quoting = typed.length > 1 && word;
      for (const [name, k] of Object.entries(pages)) show(k, name === page);
      show(idle, !quoting); show(busy, Boolean(quoting)); guess.textContent = quoting ? `“${word}”` : '';
      show(pop, Boolean(key));
      if (key) { popChar.textContent = pressed.toLowerCase(); pop.setAttribute('transform', `translate(${key[0]} ${key[1] + KEY.h / 2 - 55})`); }
    },
  };
}
