// Shared plumbing for the newsprint 3D scenes (the underscore keeps it out of piece ids).
// "Signal press" in WebGL: the kit's paper as the ground (prop `field`: paper, stone, blush, ink, wine; `clear: true`
// leaves the canvas transparent for footage) and thick, literal objects: app notification cards, calendar leaves,
// tickets, sticky notes, taped halftone prints, a phone. Their faces are printed as canvas textures in the heavy
// grotesque, the red italic and the mono; one signal red. A soft ink contact shade lies under things. Everything
// lands with the elastic POP and keeps moving. Three.js r160 core only. Everything is set from seek(t).
import {C, F, TINTS, fieldOf, tone, hash, clamp, span, mix, glide, smooth, ease, easeIn, POP} from '../../kit.js';
export {C, F, TINTS, fieldOf, tone, hash, clamp, span, mix, glide, smooth, ease, easeIn, POP};

const grot = (px, w = 900) => `${w} ${Math.round(px)}px ${F.grot}`;
const mono = (px, w = 700) => `${w} ${Math.round(px)}px ${F.mono}`;
const ital = px => `400 ${Math.round(px)}px ${F.italic}`;
/** Wait for the theme's faces before printing textures: `await fonts()` at the top of mount. */
export const fonts = () => Promise.all([grot(40), grot(40, 800), mono(24), mono(24, 500), ital(40)].map(f => document.fonts?.load(f).catch(() => null)));

const cache = new Map();
const canvasTex = (key, w, h, draw) => {
  if (cache.has(key)) return cache.get(key);
  const T = window.THREE, c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; cache.set(key, tex); return tex;
};
const rgba = (hex, a) => `rgba(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`;
const box = (x, color, x0, y0, w, h, r = 0) => { x.fillStyle = color; x.beginPath(); x.roundRect(x0, y0, w, h, r); x.fill(); };
const disc = (x, color, cx, cy, r) => { x.fillStyle = color; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); };
const say = (x, str, px, py, font, color, {align = 'left', max} = {}) => { x.font = font; x.fillStyle = color; x.textAlign = align; x.textBaseline = 'alphabetic'; x.fillText(str, px, py, max); };
const dashes = (x, color, x0, y0, x1, y1, width = 3, dash = [4, 12]) => { x.save(); x.strokeStyle = color; x.lineWidth = width; x.lineCap = 'round'; x.setLineDash(dash); x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); x.restore(); };
const dots = (x, color, x0, y0, w, h, cell, seed) => { x.fillStyle = color; for (let j = 0; j * cell * .87 < h + cell; j++) for (let i = 0; i * cell < w + cell; i++) { const px = x0 + i * cell + (j % 2) * cell / 2, py = y0 + j * cell * .87, u = (px - x0) / w, v = (py - y0) / h, d = Math.hypot(u - .35 - hash(seed, 1) * .3, v - .4 - hash(seed, 2) * .2), r = cell * .56 * clamp(1.1 - d * 1.25, .12, 1); x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill(); } };
const bars = (x, color, x0, y0, w, h, seed) => { x.fillStyle = color; for (let bx = x0, i = 0; bx < x0 + w - 6; i++) { const bw = 3 + Math.floor(hash(seed, i + 20) * 3) * 2.5; x.fillRect(bx, y0, bw, h); bx += bw + 5; } };

/** The inks of a printed object on a ground name. */
export function inks(name = 'paper') {
  const map = {paper: [C.card, C.ink, C.crimson, C.mute], card: [C.card, C.ink, C.crimson, C.mute], stone: [C.stone, C.ink, C.crimson, C.umber], fog: [C.fog, C.ink, C.crimson, C.umber], blush: [C.blush, C.ink, C.wine, C.umber],
    ink: [C.ink, C.card, C.crimson, C.rule], night: [C.night, C.card, C.crimson, C.rule], wine: [C.crimson, C.card, C.ink, C.card], crimson: [C.crimson, C.card, C.ink, C.card], maroon: [C.wine, C.card, C.blush, C.blush]};
  const [bg, fg, accent, sub] = map[name] ?? map.paper; return {name, bg, fg, accent, sub, red: bg === C.crimson || bg === C.wine};
}

const TITLES = ['Nuevo seguidor', 'Tu reel ya salió', 'Lo guardaron', 'Edición lista', 'Comentario nuevo', 'Publicado', 'Compartido', 'Borrador listo'];
/** An app notification: icon square, title, time and two text bars. */
export function noteTexture(seed = 1, {field = 'paper', title = null} = {}) {
  const f = inks(field), word = title ?? TITLES[seed % TITLES.length];
  return canvasTex(`note:${seed}:${field}:${word}`, 720, 250, x => {
    box(x, f.bg, 0, 0, 720, 250);
    box(x, f.red ? C.card : seed % 3 ? C.ink : C.crimson, 30, 34, 90, 90, 24);
    x.save(); x.strokeStyle = f.red ? C.crimson : C.card; x.lineWidth = 11; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(50, 96); x.lineTo(68, 70); x.lineTo(82, 84); x.lineTo(102, 58); x.stroke(); x.restore();
    say(x, word, 150, 82, grot(50), f.fg, {max: 420}); say(x, 'ahora', 690, 76, mono(28), f.sub, {align: 'right'});
    box(x, rgba(f.fg, .45), 152, 108, 300 + hash(seed, 4) * 190, 18, 9); box(x, rgba(f.fg, .2), 32, 160, 420 + hash(seed, 5) * 230, 18, 9); box(x, rgba(f.fg, .2), 32, 198, 220 + hash(seed, 6) * 240, 18, 9);
  });
}
/** A calendar leaf: a big day number, the weekday in mono and a red italic word. */
export function leafTexture(day = 12, {week = 'LUN', word = 'hoy'} = {}) {
  return canvasTex(`leaf:${day}:${week}:${word}`, 560, 540, (x, w, h) => {
    box(x, C.card, 0, 0, w, h); dashes(x, C.rule, 18, 30, w - 18, 30, 8, [2, 22]);
    say(x, week, w / 2, 106, mono(48), C.umber, {align: 'center'});
    say(x, String(day), w / 2, 390, grot(300), C.ink, {align: 'center', max: w - 70});
    say(x, word, w / 2, 490, ital(86), C.crimson, {align: 'center'});
  });
}
/** A ticket face (300 x 420): small mono line, a huge grotesque mark, the tear line and a barcode stub. */
export function ticketTexture(seed = 1, {field = 'paper', mark = null} = {}) {
  const f = inks(field), word = mark ?? String(seed).padStart(2, '0');
  return canvasTex(`ticket:${seed}:${field}:${word}`, 450, 630, (x, w, h) => {
    box(x, f.bg, 0, 0, w, h);
    say(x, '// entrada', 44, 76, mono(32), f.sub); disc(x, f.accent, w - 62, 64, 17);
    say(x, word, w / 2, 292, grot(word.length > 3 ? 130 : 220), f.fg, {align: 'center', max: w - 70});
    say(x, 'reel', w / 2, 390, ital(94), f.red ? f.fg : f.accent, {align: 'center'});
    dashes(x, f.fg, 40, h * .7, w - 40, h * .7, 6, [3, 18]); bars(x, f.fg, 56, h * .76, w - 112, 82, seed);
    say(x, `no. ${String(seed * 137 % 1000).padStart(4, '0')}`, w / 2, h - 28, mono(26, 500), f.sub, {align: 'center'});
  });
}
/** A taped photo print: a halftone picture in a white border with a mono caption. */
export function printTexture(seed = 1, {tint = null} = {}) {
  const names = ['wine', 'wall', 'skin', 'plaid', 'shade', 'hair'], tn = tint ?? names[seed % names.length], [a, b] = TINTS[tn] ?? TINTS.wall;
  return canvasTex(`print:${seed}:${tn}`, 400, 480, (x, w, h) => {
    box(x, C.card, 0, 0, w, h); x.save(); x.beginPath(); x.rect(24, 24, w - 48, h - 116); x.clip(); box(x, a, 24, 24, w - 48, h - 116); dots(x, b, 24, 24, w - 48, h - 116, 17, seed); x.restore();
    say(x, `toma ${String(seed).padStart(2, '0')}`, 28, h - 34, mono(34), C.ink); disc(x, C.crimson, w - 40, h - 45, 10);
  });
}
const WORDS = ['gancho', 'corta', 'publica', 'idea', 'envía', 'edita', 'prueba', 'guarda'];
/** A sticky note with one heavy word and a marker underline. */
export function stickyTexture(seed = 1, {field = 'blush', word = null} = {}) {
  const f = inks(field), s = word ?? WORDS[seed % WORDS.length];
  return canvasTex(`sticky:${seed}:${field}:${s}`, 400, 400, (x, w) => {
    box(x, f.bg, 0, 0, w, w); say(x, `// ${String(seed).padStart(2, '0')}`, 34, 70, mono(32), f.fg);
    say(x, s, w / 2, 238, grot(126), f.fg, {align: 'center', max: w - 60});
    x.save(); x.strokeStyle = f.red ? C.card : C.crimson; x.lineWidth = 14; x.lineCap = 'round'; x.beginPath(); x.moveTo(80, 300); x.quadraticCurveTo(200, 276, 322, 292); x.stroke(); x.restore();
  });
}
/** A rubber stamp on transparent paper. */
export function stampTexture(word = 'SÍ') {
  return canvasTex(`stamp:${word}`, 420, 200, x => {
    box(x, C.card, 8, 8, 404, 184, 30);
    x.strokeStyle = C.crimson; x.lineWidth = 14; x.beginPath(); x.roundRect(20, 20, 380, 160, 22); x.stroke(); x.lineWidth = 4; x.beginPath(); x.roundRect(40, 40, 340, 120, 12); x.stroke();
    say(x, word, 210, 136, grot(104), C.crimson, {align: 'center', max: 310});
  });
}
/** A round red badge with a figure in it. */
export function badgeTexture(str = '1') {
  return canvasTex(`badge:${str}`, 192, 192, x => { disc(x, C.card, 96, 96, 96); disc(x, C.crimson, 96, 96, 84); say(x, String(str), 96, 130, grot(96), C.card, {align: 'center', max: 130}); });
}
/** A strip of tickets for the roll (one canvas, five tickets from top to bottom). */
export function stripTexture(color = 'crimson') {
  const f = inks(color);
  return canvasTex(`strip:${color}`, 256, 2560, (x, w, h) => {
    box(x, f.bg, 0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      const y = i * 512; dashes(x, f.fg, 8, y + 4, w - 8, y + 4, 8, [2, 20]); x.strokeStyle = f.fg; x.lineWidth = 6; x.beginPath(); x.roundRect(22, y + 34, w - 44, 444, 18); x.stroke();
      say(x, '// vale por uno', w / 2, y + 90, mono(25), f.fg, {align: 'center'}); say(x, String(i + 1).padStart(2, '0'), w / 2, y + 280, grot(150), f.fg, {align: 'center'});
      say(x, 'sigue', w / 2, y + 355, ital(76), f.fg, {align: 'center'}); bars(x, f.fg, 48, y + 390, w - 96, 56, i + 3);
    }
  });
}
/** A flat app screen: status line, a title with one red italic word and a few UI rows. */
export function screenTexture(field = 'paper', {w = 600, h = 1100} = {}) {
  const f = inks(field);
  return canvasTex(`screen:${field}:${w}x${h}`, w, h, x => {
    box(x, field === 'paper' ? C.paper : f.bg, 0, 0, w, h);
    say(x, '9:41', 48, 66, mono(32), f.fg); box(x, f.fg, w - 108, 44, 60, 26, 8);
    say(x, 'Tu', 48, 190, grot(70), f.fg); say(x, 'feed', 236, 192, ital(88), f.accent);
    for (let i = 0; i < 5; i++) { const y = 250 + i * 160; if (y + 130 > h) break; box(x, rgba(f.fg, .09), 36, y, w - 72, 134, 30); box(x, rgba(f.fg, .22), 62, y + 30, 74, 74, 20); box(x, rgba(f.fg, .35), 164, y + 40, w * .44, 18, 9); box(x, rgba(f.fg, .18), 164, y + 78, w * .3, 18, 9); }
  });
}

/** A soft ink contact shade (a flat plane to lay under an object; never a cast shadow). */
export function shade(w, h, strength = .22) {
  const T = window.THREE, tex = canvasTex('shade', 128, 128, (x, s) => { const gr = x.createRadialGradient(s / 2, s / 2, s * .12, s / 2, s / 2, s / 2); gr.addColorStop(0, rgba(C.ink, 1)); gr.addColorStop(.55, rgba(C.ink, .45)); gr.addColorStop(1, rgba(C.ink, 0)); x.fillStyle = gr; x.fillRect(0, 0, s, s); });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: tex, transparent: true, opacity: strength, depthWrite: false})); m.rotation.x = -Math.PI / 2; return m;
}
/** Matte material in a kit colour (or with a texture). */
export const matte = (color, map = null) => new window.THREE.MeshLambertMaterial({color: map ? 0xffffff : tone(color), map, side: window.THREE.DoubleSide});

/** A rounded rectangle outline centred on the origin; `notch` cuts a half circle into both sides at height ny. */
export function outline(w, h, r = .12, {notch = 0, ny = 0} = {}) {
  const T = window.THREE, s = new T.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r);
  if (notch) { s.lineTo(x, ny - notch); s.absarc(x, ny, notch, -Math.PI / 2, Math.PI / 2, true); }
  s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r);
  if (notch) { s.lineTo(-x, ny + notch); s.absarc(-x, ny, notch, Math.PI / 2, -Math.PI / 2, true); }
  s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s;
}
/** A thick rounded object facing +z: `face` is a texture (or null), `color` the body. Returns a group. */
export function slab(w, h, {thick = .1, radius = .14, face = null, color = 'card', side = 'fog', notch = 0, ny = 0} = {}) {
  const T = window.THREE, shape = outline(w, h, radius, {notch, ny}), g = new T.Group();
  const body = new T.ExtrudeGeometry(shape, {depth: thick, bevelEnabled: false, curveSegments: 10}); body.translate(0, 0, -thick / 2);
  g.add(new T.Mesh(body, [matte(color), matte(side)]));
  if (face) { const f = new T.ShapeGeometry(shape, 10), pos = f.attributes.position, uv = f.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / w + .5, pos.getY(i) / h + .5); const m = new T.Mesh(f, matte(null, face)); m.position.z = thick / 2 + .003; g.add(m); }
  return g;
}
/** A flat printed plane facing +z. */
export function plate(w, h, map, {transparent = false, opacity = 1} = {}) {
  const T = window.THREE; return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({map, transparent: transparent || opacity < 1, opacity, side: T.DoubleSide}));
}
/** A strip of tape. */
export function tape(w = .5, h = .16, color = 'blush') {
  const T = window.THREE; return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({color: tone(color), transparent: true, opacity: .82, side: T.DoubleSide}));
}
/** A hand-drawn red marker ring in the xy plane; draw(q 0..1). */
export function marker(rx, ry, {color = 'crimson', width = .04} = {}) {
  const T = window.THREE, pts = Array.from({length: 61}, (_, i) => { const u = i / 60, a = 2.4 - u * (Math.PI * 2 + .55), k = .96 + u * .1 + Math.sin(a * 3) * .015; return new T.Vector3(Math.cos(a) * rx * k, Math.sin(a) * ry * k, u * .02); });
  const geo = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 140, width, 8), mesh = new T.Mesh(geo, new T.MeshBasicMaterial({color: tone(color)})), n = geo.index.count;
  mesh.draw = q => { mesh.visible = q > .001; geo.setDrawRange(0, Math.floor(n / 48 * clamp(q)) * 48); };
  return mesh;
}

/**
 * A 3D stage in the theme's look. Returns {T, scene, camera, renderer, field, render(t), hold(minAspect), clear}.
 * Call render(t) at the end of seek.
 */
export function stage3(el, props = {}, {fov = 30, near = .1, far = 120} = {}) {
  const T = window.THREE, clear = Boolean(props.clear), field = fieldOf(props.field);
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.style.background = clear ? 'transparent' : field.bg;
  const renderer = new T.WebGLRenderer({antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true});
  renderer.setClearColor(0x000000, 0);
  const cv = renderer.domElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; el.append(cv);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(fov, 1, near, far);
  scene.add(new T.HemisphereLight(0xffffff, new T.Color(C.fog), 2.5));
  const key = new T.DirectionalLight(0xffffff, .85); key.position.set(-3, 6, 5); scene.add(key);
  const fit = () => { const cw = el.clientWidth || 600, ch = el.clientHeight || 600; renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(cw, ch, false); camera.aspect = cw / ch; camera.updateProjectionMatrix(); };
  fit();
  const draw = () => renderer.render(scene, camera), render = () => draw();
  let minA = .85; const fov0 = fov;
  /** On frames narrower than `minAspect`, widen the vertical field of view so the subject keeps its width. */
  const hold = (minAspect = minA) => { minA = minAspect; const a = camera.aspect, f = a >= minAspect ? fov0 : 2 * Math.atan(Math.tan(fov0 * Math.PI / 360) * minAspect / a) * 180 / Math.PI; if (Math.abs(camera.fov - f) > 1e-3) { camera.fov = f; camera.updateProjectionMatrix(); } };
  const observer = new ResizeObserver(() => { fit(); hold(minA); draw(); }); observer.observe(el);
  el.__dispose = () => { observer.disconnect(); renderer.dispose(); renderer.forceContextLoss(); };
  return {T, scene, camera, renderer, field, render, hold, clear};
}
