// Shared plumbing for the tech 3D scenes (the underscore keeps it out of piece ids).
// The theme's look in WebGL: a near-black charcoal ground (the element's CSS background, with the
// kit's grain over it; `clear: true` leaves it transparent for footage), flat picture panels painted
// with the kit's studio-light TONES as canvas textures (no lights needed: the light is in the
// picture), white or charcoal everything else, and the kit's beat (snap = expo-out arrivals).
// Three.js r160 core only (no addons). Everything is set from seek(t): no clocks, no Math.random.
import {C, F, TONES, STEP, toneOf, hash, clamp, span, mix, snap, punch, spring, settle, glide, io, easeIn, grainURL, tone, SERIES, SHOTS, sampleShots} from '../../kit.js';
export {C, F, TONES, STEP, toneOf, hash, clamp, span, mix, snap, punch, spring, settle, glide, io, easeIn, tone, SERIES, sampleShots};

const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const texCache = new Map();

/** A studio-light picture (a kit TONE) as a canvas texture, w x h px, with fine grain. Cached. */
export function toneTexture(name, w = 256, h = 512, seed = 1) {
  const T = window.THREE, key = `${toneOf(name)}:${w}:${h}:${seed}`;
  if (texCache.has(key)) return texCache.get(key);
  const tone = TONES[toneOf(name)], c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), cx = tone.at[0] * w, cy = tone.at[1] * h, r = Math.hypot(w, h) * .95;
  const gr = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  tone.stops.forEach((s, i) => gr.addColorStop([0, .28, .7, 1][i], s));
  x.fillStyle = gr; x.fillRect(0, 0, w, h);
  const d = x.getImageData(0, 0, w, h), rnd = mulberry(977 + seed);
  for (let i = 0; i < d.data.length; i += 4) { const n = (rnd() - .5) * 18; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
  x.putImageData(d, 0, 0);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  texCache.set(key, tex); return tex;
}

/** Text drawn to a canvas texture: {tex, aspect}. Heavy Montserrat capitals by default. */
export function textTexture(str, {size = 160, font = F.head, weight = 800, color = C.white, track = .04, pad = .2} = {}) {
  const T = window.THREE, c = document.createElement('canvas'), x = c.getContext('2d'), f = `${weight} ${size}px ${font}`;
  x.font = f; const chars = [...String(str)], ws = chars.map(ch => x.measureText(ch).width), w = ws.reduce((a, b) => a + b, 0) + track * size * Math.max(0, chars.length - 1);
  c.width = Math.ceil(w + size * pad * 2); c.height = Math.ceil(size * (1 + pad * 2));
  x.font = f; x.fillStyle = color; x.textBaseline = 'middle';
  let px = size * pad; chars.forEach((ch, i) => { x.fillText(ch, px, c.height / 2 + size * .04); px += ws[i] + track * size; });
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  return {tex, aspect: c.width / c.height, canvas: c};
}

/** A rounded-rectangle Shape (w x h world units, corner radius r) centred on the origin. */
export function roundedShape(w, h, r) {
  const T = window.THREE, x = -w / 2, y = -h / 2, sh = new T.Shape(); r = Math.min(r, w / 2, h / 2);
  sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r); sh.lineTo(x + w, y + h - r); sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r); sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y); return sh;
}
/** A sample still as a texture (cut to the panel, face kept in view), for a panel with no image. The piece awaits sampleShots() in its mount first. */
export function sampleTexture(w, h, seed) {
  const T = window.THREE, pic = SHOTS[Math.abs(Math.round(seed)) % SHOTS.length], c = document.createElement('canvas'), cw = c.width = 384, ch = c.height = Math.round(384 * h / w);
  const nw = pic?.naturalWidth || cw, nh = pic?.naturalHeight || ch, s = Math.max(cw / nw, ch / nh), x = c.getContext('2d');
  x.fillStyle = C.ink; x.fillRect(0, 0, cw, ch);
  if (pic?.naturalWidth) x.drawImage(pic, (cw - nw * s) / 2, Math.min(0, Math.max(ch - nh * s, ch / 2 - .46 * nh * s)), nw * s, nh * s);
  x.globalAlpha = .18; x.fillStyle = C.ink; x.fillRect(0, 0, cw, ch);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; return tex;
}

/** A flat ROUNDED picture panel (w x h world units) showing a sample still (await sampleShots() first) or an image URL, with a faint glowing edge, centred on its origin. */
export function picture(w, h, {tone = 'ember', image = null, seed = 1, side = 'double', radius = .14} = {}) {
  const T = window.THREE, mat = new T.MeshBasicMaterial({map: image ? null : sampleTexture(w, h, seed), side: side === 'double' ? T.DoubleSide : T.FrontSide, transparent: true});
  if (image) new T.TextureLoader().load(image, tex => { tex.colorSpace = T.SRGBColorSpace; const a = tex.image.width / tex.image.height, b = w / h;
    if (a > b) { tex.repeat.set(b / a, 1); tex.offset.set((1 - b / a) / 2, 0); } else { tex.repeat.set(1, a / b); tex.offset.set(0, (1 - a / b) / 2); } mat.map = tex; mat.needsUpdate = true; });
  const r = Math.min(w, h) * radius, shape = roundedShape(w, h, r), geo = new T.ShapeGeometry(shape, 10), pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + .5, pos.getY(i) / h + .5);
  const mesh = new T.Mesh(geo, mat);
  const edge = new T.LineLoop(new T.BufferGeometry().setFromPoints(shape.getPoints(10).map(p => new T.Vector3(p.x, p.y, .002))), new T.LineBasicMaterial({color: C.white, transparent: true, opacity: .28}));
  mesh.add(edge); return mesh;
}

/** A thin glowing rounded outline (w x h) as a ring mesh, `t` thick. `.material` is its material (animate opacity on it). */
export function frame(w, h, t = .02, color = C.accent) {
  const T = window.THREE, r = Math.min(w, h) * .12, outer = roundedShape(w + t, h + t, r + t / 2), inner = roundedShape(w - t, h - t, Math.max(.001, r - t / 2));
  outer.holes.push(new T.Path(inner.getPoints(10)));
  const m = new T.MeshBasicMaterial({color, transparent: true, side: T.DoubleSide}), mesh = new T.Mesh(new T.ShapeGeometry(outer, 10), m);
  const halo = new T.Mesh(new T.ShapeGeometry((() => { const o = roundedShape(w + t * 5, h + t * 5, r + t * 2.5); o.holes.push(new T.Path(roundedShape(w - t * 4, h - t * 4, Math.max(.001, r - t * 2)).getPoints(10))); return o; })(), 10), new T.MeshBasicMaterial({color, transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false}));
  halo.position.z = -.001; const g = new T.Group(); g.add(halo, mesh); g.material = m; return g;
}

/**
 * A 3D stage in the theme's look. Returns {T, scene, camera, renderer, render(t), hold(minAspect), clear}.
 * Call render(t) at the end of seek.
 */
export function stage3(el, props = {}, {fov = 35, near = .1, far = 200} = {}) {
  const T = window.THREE, clear = Boolean(props.clear);
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.style.background = clear ? 'transparent' : `radial-gradient(120% 80% at 50% 42%, ${C.graphite} 0%, ${C.bg} 55%, ${C.ink} 100%)`;
  const renderer = new T.WebGLRenderer({antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true});
  renderer.setClearColor(0x000000, 0);
  const cv = renderer.domElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; el.append(cv);
  const grain = clear ? null : (() => { const d = document.createElement('div'); d.style.cssText = `position:absolute;inset:0;pointer-events:none;background-image:url(${grainURL()});background-size:256px 256px;opacity:.55;mix-blend-mode:overlay`; el.append(d); return d; })();
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(fov, 1, near, far);
  const fit = () => { const cw = el.clientWidth || 600, ch = el.clientHeight || 600; renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(cw, ch, false); camera.aspect = cw / ch; camera.updateProjectionMatrix(); };
  fit();
  let last = 0;
  const draw = () => renderer.render(scene, camera);
  const render = t => { last = t; if (grain) { const s = Math.floor(t * 12); grain.style.backgroundPosition = `${Math.round(hash(s, 1) * 256)}px ${Math.round(hash(s, 2) * 256)}px`; } draw(); };
  const observer = new ResizeObserver(() => { fit(); hold(minA); draw(); }); observer.observe(el);
  el.__dispose = () => { observer.disconnect(); renderer.dispose(); renderer.forceContextLoss(); };
  /** On frames narrower than `minAspect`, widen the vertical field of view so the subject keeps its width. */
  let minA = .85; const fov0 = fov;
  const hold = (minAspect = minA) => { minA = minAspect; const a = camera.aspect, f = a >= minAspect ? fov0 : 2 * Math.atan(Math.tan(fov0 * Math.PI / 360) * minAspect / a) * 180 / Math.PI; if (Math.abs(camera.fov - f) > 1e-3) { camera.fov = f; camera.updateProjectionMatrix(); } };
  return {T, scene, camera, renderer, render, hold, clear};
}

/** Beat-snapped progress: the value steps on the beat grid with an expo-out landing inside each step. */
export const stepped = (t, step = STEP * 4, land = STEP * 1.5) => { const k = Math.floor(t / step); return k + snap((t - k * step) / land); };

/**
 * THE BIG WORD in 3D: one plane per letter (heavy white capitals), centred on the group's origin,
 * `height` world units for the cap height. seek(t, {at, step, hold, out, outStep}) builds letters in a
 * scattered order through a ghost (translucent) state to solid, and drops them out the same way.
 */
export function word3(str, height = 1, {seed = 3, color = C.white, track = .06, ghost = .26} = {}) {
  const T = window.THREE, chars = [...String(str)], g = new T.Group(), px = 200, ctx = document.createElement('canvas').getContext('2d');
  ctx.font = `800 ${px}px ${F.head}`;
  const cap = ctx.measureText('H').actualBoundingBoxAscent || px * .7, k = height / cap;
  const ws = chars.map(ch => ctx.measureText(ch).width), total = ws.reduce((a, b) => a + b, 0) + track * px * Math.max(0, chars.length - 1);
  let x = -total / 2;
  const letters = chars.map((ch, i) => {
    const tt = textTexture(ch, {size: px, color, track: 0, pad: .2}), m = new T.MeshBasicMaterial({map: tt.tex, transparent: true, depthWrite: false});
    const h = tt.canvas.height * k, w = tt.canvas.width * k, mesh = new T.Mesh(new T.PlaneGeometry(w, h), m);
    mesh.position.set((x + ws[i] / 2) * k, -px * .04 * k + (px * .5 - cap / 2) * k * 0, 0); x += ws[i] + track * px;
    g.add(mesh); return {mesh, m, y0: mesh.position.y};
  });
  const n = letters.length, rank = (s) => [...Array(n).keys()].sort((a, b) => hash(a + 1, s) - hash(b + 1, s)).reduce((r, idx, j) => (r[idx] = j, r), []);
  const rIn = rank(seed), rOut = rank(seed + 17);
  return {group: g, letters, width: total * k,
    seek(t, {at = 0, step = .055, hold = .09, out = null, outStep = null} = {}) {
      letters.forEach((l, i) => {
        const tin = at + rIn[i] * step, tout = out == null ? Infinity : out + rOut[i] * (outStep ?? step);
        const a = span(t, tin, hold * 2.6), b = t >= tout ? span(t, tout, hold * 2) : 0, op = glide(a * 1.6) * (1 - glide(b));
        l.mesh.visible = op > .001; l.m.opacity = op * (ghost + (1 - ghost) * glide(a * 1.25)); l.mesh.position.y = l.y0 - (1 - settle(a)) * height * -.26 - easeIn(b) * height * .2;
      });
    }};
}
