// Shared plumbing for the collage 3D scenes (the underscore keeps it out of piece ids).
// The theme's look in WebGL: paper-craft objects (folded kraft and cream card, torn-rim textures with fibre speckle, ransom-note
// letters printed on the faces, tape) on the cream table, under soft light with a painted contact shade instead of cast shadows.
// Time runs on the 12 fps stepped clock like every collage piece: things move in jumps (stop-motion), overshoot elastically when
// they land (POP) and boil a little (3 poses). Exits are a fall (props.life). Three.js r160 core only; everything is set from seek(t).
import {C, F, fieldOf, tone, hash, clamp} from '../../kit.js';
export {C, F, tone, hash, clamp};

export const FPS = 12;
export const frame = t => Math.floor(Math.max(0, t) * FPS + 1e-4);
/** elastic landing: 0 -> 1 with about 20% overshoot and two small rebounds (u in 0..1) */
export const pop = u => (u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.exp(-5.5 * u) * Math.cos(3.3 * Math.PI * u));
export const span = (t, start, len) => clamp((t - start) / len);
export const ease = x => 1 - Math.pow(1 - clamp(x), 3);

const cache = new Map();
export const canvasTex = (key, w, h, draw) => {
  if (cache.has(key)) return cache.get(key);
  const T = window.THREE, c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; cache.set(key, tex); return tex;
};
const LETTER_FONTS = ['900 {s}px "Fraunces"', '900 {s}px "Archivo"', '800 {s}px "Bodoni Moda"', '700 {s}px "Fraunces Italic"', '900 {s}px "DM Sans"', '900 {s}px "Playfair Display"'];
/** A sheet of paper as a texture: fill, fibre speckle, a ragged white rim and (optionally) one big ransom-note letter or a hatch. */
export function paperTexture(fill, {seed = 1, w = 256, h = 256, letter = null, glyph = C.ink, hatch = null, rim = 9} = {}) {
  return canvasTex(`paper:${fill}:${seed}:${w}x${h}:${letter}:${glyph}:${hatch}:${rim}`, w, h, (x, W, H) => {
    x.fillStyle = C.card2; x.fillRect(0, 0, W, H);
    const pts = []; const n = 28;
    for (let i = 0; i < n; i++) { const p = i / n * 4, side = Math.floor(p), q = p - side, j = rim * .55 * (hash(i, seed) - .5) * 2, e = rim; pts.push(side === 0 ? [q * W, e + j] : side === 1 ? [W - e + j, q * H] : side === 2 ? [W - q * W, H - e + j] : [e + j, H - q * H]); }
    x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fillStyle = fill; x.fill();
    x.save(); x.clip();
    for (let i = 0; i < 520; i++) { const lite = hash(i, seed + 4) > .45; x.fillStyle = lite ? 'rgba(255,255,255,.38)' : 'rgba(70,45,20,.13)'; const s = 1 + hash(i, seed + 5) * 2; x.fillRect(hash(i, seed + 6) * W, hash(i, seed + 7) * H, s, s); }
    x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1;
    for (let i = 0; i < 46; i++) { const px = hash(i, seed + 8) * W, py = hash(i, seed + 9) * H, a = hash(i, seed + 10) * 6.28; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 12, py + Math.sin(a) * 12); x.stroke(); }
    if (hatch) { x.strokeStyle = hatch; x.globalAlpha = .55; x.lineWidth = 5; for (let k = -H; k < W + H; k += 26) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + H, H); x.stroke(); } x.globalAlpha = 1; }
    x.restore();
    if (letter) { const s = Math.round(H * .66); x.font = LETTER_FONTS[Math.floor(hash(seed, 3) * LETTER_FONTS.length)].replace('{s}', s); x.fillStyle = glyph; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const m = x.measureText(letter), a = m.actualBoundingBoxAscent || s * .7, d = m.actualBoundingBoxDescent || 0; x.fillText(letter, W / 2, H / 2 + (a - d) / 2); }
  });
}
/** A soft contact shade (a flat plane to lay under an object; never a cast shadow). */
export function shade(w, h, strength = .3) {
  const T = window.THREE, tex = canvasTex('shade', 128, 128, (x, s) => { const gr = x.createRadialGradient(s / 2, s / 2, s * .1, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(43,33,24,1)'); gr.addColorStop(.55, 'rgba(43,33,24,.4)'); gr.addColorStop(1, 'rgba(43,33,24,0)'); x.fillStyle = gr; x.fillRect(0, 0, s, s); });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: tex, transparent: true, opacity: strength, depthWrite: false})); m.rotation.x = -Math.PI / 2; return m;
}
/** Matte material in a kit colour, or with a texture */
export const matte = (color, map = null) => new window.THREE.MeshLambertMaterial({color: map ? 0xffffff : tone(color), map, side: window.THREE.DoubleSide});

/** The stepped clock for a scene: q = frame-quantised seconds, fr = frame, ex = seconds since the fall began (0 before). */
export function clock(t, props, duration) {
  const fr = frame(t), outF = props.life ? Math.round((props.life - .8) * FPS) : null, ex = outF != null && fr > outF ? (fr - outF) / FPS : 0;
  return {fr, q: fr / FPS, ex, pose: fr % 3, boil: k => (hash(fr % 3, k) - .5)};
}
/** the fall of an exit: offsets for a scene group after ex seconds */
export const fallOf = ex => ({y: -(ex * ex) * 14, rz: ex * .5, s: 1 - clamp(ex * 1.3) * .2, vis: ex < .75});

/**
 * A 3D stage in the theme's look. Returns {T, scene, camera, renderer, field, render(), hold(minAspect), clear}.
 * props.field: the table colour (paper by default), props.clear: transparent canvas.
 */
export function stage3(el, props = {}, {fov = 30, near = .1, far = 120} = {}) {
  const T = window.THREE, clear = Boolean(props.clear), field = fieldOf(props.field);
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.style.background = clear ? 'transparent' : field.bg;
  const renderer = new T.WebGLRenderer({antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true});
  renderer.setClearColor(0x000000, 0);
  const cv = renderer.domElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; el.append(cv);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(fov, 1, near, far);
  scene.add(new T.HemisphereLight(0xffffff, new T.Color(C.fog), 2.6));
  const key = new T.DirectionalLight(0xffffff, .8); key.position.set(-3, 6, 5); scene.add(key);
  const fit = () => { const cw = el.clientWidth || 600, ch = el.clientHeight || 600; renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(cw, ch, false); camera.aspect = cw / ch; camera.updateProjectionMatrix(); };
  fit();
  const render = () => renderer.render(scene, camera);
  let minA = .85; const fov0 = fov;
  /** on frames narrower than `minAspect`, widen the vertical field of view so the subject keeps its width */
  const hold = (minAspect = minA) => { minA = minAspect; const a = camera.aspect, f = a >= minAspect ? fov0 : 2 * Math.atan(Math.tan(fov0 * Math.PI / 360) * minAspect / a) * 180 / Math.PI; if (Math.abs(camera.fov - f) > 1e-3) { camera.fov = f; camera.updateProjectionMatrix(); } };
  const observer = new ResizeObserver(() => { fit(); hold(minA); render(); }); observer.observe(el);
  el.__dispose = () => { observer.disconnect(); renderer.dispose(); renderer.forceContextLoss(); };
  return {T, scene, camera, renderer, field, render, hold, clear};
}
