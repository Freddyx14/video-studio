// Shared plumbing for the phosphor 3D scenes (the underscore keeps it out of piece ids).
// The night terminal in WebGL: a near-black ground (the screen is always dark; `clear: true` leaves the canvas
// transparent for footage), objects drawn as emissive wireframe (thick lime or grey edge beams with a soft halo,
// dim translucent faces), monitor screens printed as small canvas textures (headers, traces, meters, log lines,
// wireframe feeds), grid floors and scan planes. No lights, no shadows, no paper. Motion is flicker-on, stepped
// moves, CRT collapses, scan sweeps and slow camera glides. Three.js r160 core only. Everything is set from seek(t).
import {C, F, fieldOf, tone, hash, clamp, span, mix, glide, smooth, ease, easeIn} from '../../kit.js';
export {C, F, fieldOf, tone, hash, clamp, span, mix, glide, smooth, ease, easeIn};

/** Flicker-on: 0 before `at`, a few hard blinks, then 1. */
export const flick = (t, at, dur = .26) => { const q = span(t, at, dur); return q <= 0 ? 0 : q >= 1 ? 1 : q < .3 ? .9 : q < .5 ? .15 : q < .68 ? 1 : q < .82 ? .4 : 1; };
/** A value stepped into `n` hard positions. */
export const stepped = (q, n = 8) => Math.round(clamp(q) * n) / n;

const cache = new Map();
const canvasTex = (key, w, h, draw) => {
  if (cache.has(key)) return cache.get(key);
  const T = window.THREE, c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; cache.set(key, tex); return tex;
};
export const KINDS = ['wave', 'meter', 'log', 'radar', 'feed', 'matrix'];

/** A terminal screen as a texture: "[ title ]" header, a rule and one instrument. `hot` draws it in lime. */
export function screenTexture(seed = 1, {kind = null, title = null, hot = false, w = 360, h = 480} = {}) {
  const k = kind ?? KINDS[seed % KINDS.length], name = title ?? `feed_${String(seed % 100).padStart(2, '0')}`;
  return canvasTex(`screen:${seed}:${k}:${name}:${hot}:${w}x${h}`, w, h, x => {
    const m = w * .08, cw = w - 2 * m, main = hot ? C.crimson : C.ink, dim = hot ? C.wine : C.umber;
    x.fillStyle = C.night; x.fillRect(0, 0, w, h);
    if (hot) { x.fillStyle = C.blush; x.globalAlpha = .55; x.fillRect(0, 0, w, h); x.globalAlpha = 1; }
    x.strokeStyle = C.fog; x.lineWidth = 1; x.beginPath(); for (let g = m; g < w - m + 1; g += cw / 6) { x.moveTo(g, m + 44); x.lineTo(g, h - m); } for (let g = m + 44; g < h - m; g += cw / 6) { x.moveTo(m, g); x.lineTo(w - m, g); } x.stroke();
    x.fillStyle = main; x.font = `700 ${Math.round(w * .085)}px ${F.mono}`; x.textBaseline = 'alphabetic'; x.fillText(`> ${name}`, m, m + 22, cw - 24); x.fillStyle = C.crimson; x.fillRect(w - m - 14, m + 6, 14, 14);
    x.fillStyle = dim; x.fillRect(m, m + 36, cw, 2);
    const y0 = m + 60, H = h - y0 - m - 34; x.strokeStyle = main; x.fillStyle = main; x.lineWidth = 4;
    if (k === 'wave') { const mid = y0 + H / 2; for (let i = 0; i < 38; i++) { const a = 6 + H * .46 * hash(seed * 41 + i, 3) * Math.sin(Math.PI * (i + 1) / 39); x.fillRect(m + i * cw / 38, mid - a, cw / 38 - 3, a * 2); } }
    else if (k === 'meter') { for (let i = 0; i < 5; i++) { const v = .25 + .75 * hash(seed * 7 + i, 5), n = 16, by = y0 + 6 + i * H / 5; for (let j = 0; j < n; j++) { x.fillStyle = j < v * n ? (i === seed % 5 ? C.crimson : dim) : C.fog; x.fillRect(m + j * cw / n, by, cw / n - 4, H / 5 - 18); } } }
    else if (k === 'log') { for (let i = 0; i < 11; i++) { const by = y0 + 4 + i * H / 11; x.fillStyle = C.crimson; x.fillRect(m, by, 22, 9); x.fillStyle = i === 10 ? main : dim; x.fillRect(m + 34, by, (cw - 40) * (.25 + .7 * hash(seed * 13 + i, 6)), 9); } x.fillStyle = main; x.fillRect(m + 34, y0 + H - 2, 14, 22); }
    else if (k === 'radar') { const cx = w / 2, cy = y0 + H / 2, R = Math.min(cw, H) * .47; x.strokeStyle = dim; x.lineWidth = 3; for (let r = 1; r <= 3; r++) { x.beginPath(); x.arc(cx, cy, R * r / 3, 0, 7); x.stroke(); } x.beginPath(); x.moveTo(cx - R, cy); x.lineTo(cx + R, cy); x.moveTo(cx, cy - R); x.lineTo(cx, cy + R); x.stroke(); x.fillStyle = C.crimson; x.globalAlpha = .3; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R, -1.9, -1.1); x.fill(); x.globalAlpha = 1; for (let i = 0; i < 5; i++) { const a = hash(seed + i, 2) * 6.28, r = R * (.2 + .7 * hash(seed + i, 4)); x.fillRect(cx + Math.cos(a) * r - 6, cy + Math.sin(a) * r - 6, 12, 12); } }
    else if (k === 'matrix') { for (let i = 0; i < 8; i++) for (let j = 0; j < 9; j++) { const v = hash(seed * 97 + i * 11 + j, 7); x.fillStyle = v > .84 ? C.crimson : v > .55 ? dim : C.fog; x.fillRect(m + i * cw / 8, y0 + j * H / 9, cw / 8 - 5, H / 9 - 5); } }
    else { x.lineWidth = 3; for (let j = 0; j < 7; j++) { const base = y0 + H * (.34 + j * .1); x.strokeStyle = j % 3 ? dim : main; x.beginPath(); for (let i = 0; i <= 14; i++) { const py = base - hash(i * 5 + j, seed) * H * .24 * Math.sin(Math.PI * i / 14); if (i) x.lineTo(m + cw * i / 14, py); else x.moveTo(m, py); } x.stroke(); } const cx = w / 2, cy = y0 + H * .18, r = w * .09; x.strokeStyle = C.crimson; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.moveTo(cx - r * 1.7, cy); x.lineTo(cx + r * 1.7, cy); x.moveTo(cx, cy - r * 1.7); x.lineTo(cx, cy + r * 1.7); x.stroke(); }
    x.fillStyle = dim; x.fillRect(m, h - m - 8, cw * (.3 + .3 * hash(seed, 9)), 8); x.fillStyle = main; x.fillRect(w - m - cw * .18, h - m - 8, cw * .18, 8);
    x.fillStyle = C.night; x.globalAlpha = .28; for (let sy = 0; sy < h; sy += 5) x.fillRect(0, sy, w, 2); x.globalAlpha = 1;
  });
}

/** An unlit material in a kit colour (or showing a texture). */
export function glowMat(color = 'crimson', {opacity = 1, map = null, add = false, depthWrite = null} = {}) {
  const T = window.THREE;
  return new T.MeshBasicMaterial({color: map ? 0xffffff : new T.Color(tone(color)), map, transparent: opacity < 1 || add, opacity, blending: add ? T.AdditiveBlending : T.NormalBlending, depthWrite: depthWrite ?? !(opacity < 1 || add), side: T.DoubleSide, toneMapped: false});
}
/** A beam of thickness `th` between two points; set(a, b) moves it. */
export function beam(color, th = .02, {opacity = 1, add = false, mat = null} = {}) {
  const T = window.THREE, m = new T.Mesh(new T.BoxGeometry(1, 1, 1), mat ?? glowMat(color, {opacity, add})), A = new T.Vector3(), B = new T.Vector3(), X = new T.Vector3(1, 0, 0);
  m.setEnds = (a, b, k = th) => { A.set(...a); B.set(...b); const d = B.clone().sub(A), len = d.length(); m.position.copy(A).add(B).multiplyScalar(.5); m.scale.set(Math.max(.0001, len + k), k, k); if (len > 1e-6) m.quaternion.setFromUnitVectors(X, d.normalize()); return m; };
  return m;
}
/** Beams along a list of [a, b] point pairs, with a soft halo. Returns a group with .fade(q) and .tint(name). */
export function beams(pairs, color = 'crimson', th = .025, {halo = 3.4, strength = .16} = {}) {
  const T = window.THREE, g = new T.Group(), core = glowMat(color, {opacity: .999}), soft = glowMat(color, {opacity: strength});
  for (const [a, b] of pairs) { g.add(beam(color, th, {mat: core}).setEnds(a, b)); if (halo) g.add(beam(color, th * halo, {mat: soft}).setEnds(a, b)); }
  g.fade = q => { core.opacity = Math.min(.999, q); soft.opacity = strength * q; g.visible = q > 0; return g; };
  g.tint = name => { core.color.set(tone(name)); soft.color.set(tone(name)); return g; };
  return g;
}
export const boxEdges = (w, h, d) => {
  const x = w / 2, y = h / 2, z = d / 2, out = [];
  for (const a of [-y, y]) for (const b of [-z, z]) out.push([[-x, a, b], [x, a, b]]);
  for (const a of [-x, x]) for (const b of [-z, z]) out.push([[a, -y, b], [a, y, b]]);
  for (const a of [-x, x]) for (const b of [-y, y]) out.push([[a, b, -z], [a, b, z]]);
  return out;
};
export const rectEdges = (w, h, z = 0) => { const x = w / 2, y = h / 2; return [[[-x, y, z], [x, y, z]], [[x, y, z], [x, -y, z]], [[x, -y, z], [-x, -y, z]], [[-x, -y, z], [-x, y, z]]]; };
/** Corner brackets of a w x h rectangle (a reticle). */
export const cornerEdges = (w, h, len = .22, z = 0) => { const out = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = sx * w / 2, y = sy * h / 2; out.push([[x, y, z], [x - sx * len, y, z]], [[x, y, z], [x, y - sy * len, z]]); } return out; };
/** A wireframe box: dim faces plus emissive edges. Returns a group with .edges, .face (material). */
export function wireBox(w, h, d, {color = 'crimson', th = .022, fill = 'night2', opacity = .86, halo = 3.4} = {}) {
  const T = window.THREE, g = new T.Group(), face = glowMat(fill, {opacity}), solid = new T.Mesh(new T.BoxGeometry(w * .995, h * .995, d * .995), face), edges = beams(boxEdges(w, h, d), color, th, {halo});
  g.add(solid, edges); g.edges = edges; g.face = face; g.solid = solid; return g;
}
/** A monitor: a screen plane facing +z inside an emissive frame. */
export function monitor(w, h, map, {color = 'rule', th = .018, back = true} = {}) {
  const T = window.THREE, g = new T.Group(), face = glowMat('night', {map, opacity: .999});
  face.side = T.FrontSide;
  const screen = new T.Mesh(new T.PlaneGeometry(w, h), face), edges = beams(rectEdges(w + th, h + th), color, th, {halo: 3});
  g.add(screen, edges);
  if (back) { const b = new T.Mesh(new T.PlaneGeometry(w, h), glowMat('night2')); b.material.side = T.BackSide; b.position.z = -.004; g.add(b); }
  g.edges = edges; g.face = face; return g;
}
/** A flat grid on the floor (y = 0). */
export function grid(size = 12, n = 24, color = 'fog', opacity = .9) {
  const T = window.THREE, pts = [];
  for (let i = 0; i <= n; i++) { const v = -size / 2 + size * i / n; pts.push(v, 0, -size / 2, v, 0, size / 2, -size / 2, 0, v, size / 2, 0, v); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  return new T.LineSegments(geo, new T.LineBasicMaterial({color: new T.Color(tone(color)), transparent: true, opacity, depthWrite: false}));
}
/** A horizontal scan plane: a faint additive sheet with a bright rim. .fade(q). */
export function scanPlane(w, d, color = 'crimson') {
  const T = window.THREE, g = new T.Group(), mat = glowMat(color, {opacity: .1, add: true}), sheet = new T.Mesh(new T.PlaneGeometry(w, d), mat); sheet.rotation.x = -Math.PI / 2;
  const rim = beams(rectEdges(w, d).map(p => p.map(([x, y]) => [x, 0, y])), color, .014); g.add(sheet, rim);
  g.fade = q => { mat.opacity = .1 * q; rim.fade(q * .9); g.visible = q > 0; return g; };
  return g;
}

/**
 * A 3D stage in the theme's look. Returns {T, scene, camera, renderer, field, render(t), hold(minAspect), clear}.
 * Call render(t) at the end of seek.
 */
export function stage3(el, props = {}, {fov = 30, near = .1, far = 120} = {}) {
  const T = window.THREE, clear = Boolean(props.clear), field = fieldOf(['stone', 'blush'].includes(props.field) ? props.field : 'paper');
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.style.background = clear ? 'transparent' : field.bg;
  const renderer = new T.WebGLRenderer({antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true});
  renderer.setClearColor(0x000000, 0);
  const cv = renderer.domElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; el.append(cv);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(fov, 1, near, far);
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
