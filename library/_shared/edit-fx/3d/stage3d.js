/* stage3d: puts three.js objects into a shot so that the person really stands between them. Original work.
   One WebGL scene, drawn twice: everything behind the plane z=0 goes to the back canvas, everything in front to the
   front canvas, with the person cut-out between them. A frame depends only on t and on that frame's pictures.
   The page (page.html) is driven by server.mjs, which edit3d.py starts; how to write an effect: README.md here. */
(function () {
  const T = window.THREE, W = 1080, H = 1920, U = 100;
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
  const M = {
    cl, lerp, prog: (t, a, b) => cl((t - a) / (b - a)),
    smooth: (t, a, b) => { const x = cl((t - a) / (b - a)); return x * x * (3 - 2 * x); },
    outExpo: (x) => (x >= 1 ? 1 : x <= 0 ? 0 : 1 - Math.pow(2, -10 * x)), outCubic: (x) => 1 - Math.pow(1 - cl(x), 3), inCubic: (x) => Math.pow(cl(x), 3),
    inOut: (x) => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    outBack: (x, s = 1.7) => { x = cl(x); return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); },
    spring: (x, k = 9, w = 18) => (x <= 0 ? 0 : 1 - Math.exp(-k * x) * Math.cos(w * x)),       // x in seconds, settles at 1
    ring: (x, k = 8, w = 24) => (x <= 0 ? 0 : Math.exp(-k * x) * Math.sin(w * x)),              // x in seconds, settles at 0
    hash: (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); },
    rng: (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; },
  };
  const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("cannot load " + src)); i.src = src; });
  const $ = (id) => document.getElementById(id);

  /* the per-frame inputs, set by window.edit3d.frame() before every draw */
  const IN = { frame: null, person: null, plate: null, mask: null, head: { x: 540, y: 600, top: 420, w: 300, h: 380 }, n: 0 };

  function create(o) {
    o = Object.assign({ fps: 30, duration: 3.7, fov: 40, exposure: .95, tone: T.LinearToneMapping, room: "frame",
      envIntensity: 1, softboxes: 1, wallZ: -9, wallShadow: .3, personShadow: .34, personCasts: true, light: [-7, 15, 13], lightPower: 2.1, lightColor: "#fff4e6",
      fill: .25, shadowSize: 2048, shadowArea: 15, shadowBlur: 5, samples: () => 1, shutter: .5, update() {} }, o);
    const R = new T.WebGLRenderer({ alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    R.setPixelRatio(1); R.setSize(W, H, false); R.setClearColor(0, 0); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = o.tone; R.toneMappingExposure = o.exposure;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
    const scene = new T.Scene(), D = H / 2 / U / Math.tan((o.fov * Math.PI) / 360), cam = new T.PerspectiveCamera(o.fov, W / H, .1, 300);
    cam.position.set(0, 0, D);
    const key = new T.DirectionalLight(o.lightColor, o.lightPower); key.position.set(...o.light); key.castShadow = true;
    key.shadow.mapSize.set(o.shadowSize, o.shadowSize); key.shadow.radius = o.shadowBlur; key.shadow.bias = -.0006; key.shadow.normalBias = .04;
    Object.assign(key.shadow.camera, { left: -o.shadowArea, right: o.shadowArea, top: o.shadowArea, bottom: -o.shadowArea, near: 1, far: 70 });
    scene.add(key, key.target, new T.HemisphereLight("#ffffff", "#b9a899", o.fill));
    const bx = $("back").getContext("2d"), fx = $("front").getContext("2d"), pw = $("personWrap");
    const S = { THREE: T, M, R, scene, cam, key, D, opts: o, t: 0, IN, W, H,
      /* the person this frame: x, y = centre of the face, top = top of the head, w, h = face size (px, 1080x1920) */
      get head() { return IN.head; },
      /* world point that shows up at screen pixel (px, py) when it is at depth z (z<0 behind the person, z>0 in front) */
      at: (px, py, z = 0) => { const k = (D - z) / D; return new T.Vector3(((px - W / 2) / U) * k, ((H / 2 - py) / U) * k, z); },
      /* how much bigger than "100 px per unit" something must be at depth z to look the same size as at z=0 */
      sizeAt: (z) => (D - z) / D,
      /* screen pixel of a world point */
      px: (v) => { const k = D / (D - v.z); return [W / 2 + v.x * U * k, H / 2 - v.y * U * k, k]; } };

    /* person: an invisible card at z=0, masked with this frame's cut-out. It receives shadows from things in front and casts onto things behind. */
    const pg = new T.Group(); scene.add(pg); S.person = pg;
    const mk = new T.Texture(); mk.generateMipmaps = false; mk.minFilter = mk.magFilter = T.LinearFilter;
    const maskU = { mk: { value: mk } }; S.mask = mk;
    const maskFn = "uniform sampler2D mk; float pm(vec2 u){ return texture2D(mk, clamp(u, .002, .998)).r; }\n";
    {
      const g = new T.PlaneGeometry(W / U, H / U);
      const sm = new T.ShadowMaterial({ opacity: o.personShadow, depthWrite: false });
      sm.onBeforeCompile = (s) => { Object.assign(s.uniforms, maskU); s.vertexShader = s.vertexShader.replace("void main() {", "varying vec2 vU2;\nvoid main() { vU2 = uv;");
        s.fragmentShader = maskFn + "varying vec2 vU2;\n" + s.fragmentShader.replace(/\}\s*$/, " gl_FragColor.a *= smoothstep(.35,.9,pm(vU2)); }"); };
      const rec = new T.Mesh(g, sm); rec.receiveShadow = true; rec.position.z = .02; rec.renderOrder = -5; S.personReceiver = rec; pg.add(rec);
      if (o.personCasts) {
        const cm = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide }), cast = new T.Mesh(g, cm);
        const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
        dm.onBeforeCompile = (s) => { Object.assign(s.uniforms, maskU); s.vertexShader = s.vertexShader.replace("void main() {", "varying vec2 vU2;\nvoid main() { vU2 = uv;");
          s.fragmentShader = maskFn + "varying vec2 vU2;\n" + s.fragmentShader.replace("void main() {", "void main() { if (pm(vU2) < .5) discard;"); };
        cast.customDepthMaterial = dm; cast.castShadow = true; cast.position.z = -.35; pg.add(cast); S.personCaster = cast;
      }
    }
    /* walls/floors that only show shadows. Use as many as the room needs. */
    S.catcher = (w, h, opacity) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShadowMaterial({ opacity, depthWrite: false })); m.receiveShadow = true; m.renderOrder = -10; scene.add(m); return m; };
    if (o.wallShadow > 0) { S.wall = S.catcher(90, 90, o.wallShadow); S.wall.position.z = o.wallZ; }

    /* the shot inside WebGL (shards, screens): S.footage.tex shows this frame */
    const ft = new T.Texture(); ft.colorSpace = T.SRGBColorSpace; ft.generateMipmaps = false; ft.minFilter = ft.magFilter = T.LinearFilter; S.footage = { tex: ft };

    /* reflections: this frame's room (blurred plate) plus white soft boxes, so glossy things look lit by the room */
    const envC = document.createElement("canvas"); envC.width = 512; envC.height = 256; const envX = envC.getContext("2d");
    const envTex = new T.CanvasTexture(envC); envTex.colorSpace = T.SRGBColorSpace;
    const es = new T.Scene(); es.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), new T.MeshBasicMaterial({ map: envTex, side: T.BackSide, color: new T.Color(.5, .5, .5) })));
    const box = (w, h, px, py, pz, p) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(p, p, p * .97), side: T.DoubleSide })); m.position.set(px, py, pz); m.lookAt(0, 0, 0); es.add(m); };
    if (o.softboxes) { const s = o.softboxes; box(16, 22, -26, 18, 24, 7 * s); box(7, 26, 30, 4, 16, 4 * s); box(26, 6, 4, 34, -8, 5 * s); box(10, 10, -22, -14, -24, 2 * s); }
    const pmrem = new T.PMREMGenerator(R); pmrem.compileEquirectangularShader(); let envRT = null;
    const env = (pl) => {
      envX.filter = "blur(5px)"; envX.fillStyle = "#c9c4bd"; envX.fillRect(0, 0, 512, 256);
      if (pl) for (const k of [0, 1]) { envX.save(); envX.translate(k * 512, 0); envX.scale(k ? -1 : 1, 1); envX.drawImage(pl, 0, 0, pl.width, pl.height * .72, 0, -8, 258, 272); envX.restore(); }
      if (scene.environment && scene.environment !== S.env) return;      // the effect set its own reflections: keep them (and skip the work)
      envTex.needsUpdate = true; const rt = pmrem.fromScene(es, .015); if (envRT) envRT.dispose(); envRT = rt; scene.environment = rt.texture; S.env = rt.texture;
    };
    const scaleEnv = () => { if (o.envIntensity !== 1) scene.traverse((m) => { if (m.material && m.material.envMapIntensity !== undefined && !m.material.userData.keepEnv) m.material.envMapIntensity *= o.envIntensity; }); };

    const pass = (ctx, n, f, a) => { cam.near = n; cam.far = f; cam.updateProjectionMatrix(); R.clear(); R.render(scene, cam); ctx.globalAlpha = a; ctx.drawImage(R.domElement, 0, 0); };
    /* draw the frame at time t (seconds of the effect, 0..duration) */
    S.draw = (t) => {
      t = cl(t, 0, o.duration); S.t = t;
      const n = Math.max(1, Math.round(o.samples(t)));
      for (const c of [bx, fx]) { c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, W, H); c.globalCompositeOperation = "lighter"; }
      for (let i = 0; i < n; i++) {
        const tt = n === 1 ? t : cl(t + ((i + .5) / n - .5) * (o.shutter / o.fps), 0, o.duration);
        cam.position.set(0, 0, D); cam.rotation.set(0, 0, 0); pg.position.set(0, 0, 0); pg.rotation.set(0, 0, 0); pg.scale.set(1, 1, 1);
        o.update(tt, S); R.shadowMap.needsUpdate = true;
        pass(bx, D, 300, 1 / n); pass(fx, .5, D, 1 / n);
      }
      if (n > 1) { pg.position.set(0, 0, 0); pg.rotation.set(0, 0, 0); pg.scale.set(1, 1, 1); o.update(t, S); }
      /* the person layer follows S.person: move/turn the group in update() and the cut-out moves with it (origin = screen centre) */
      pw.style.transform = `translate(${(pg.position.x * U).toFixed(2)}px,${(-pg.position.y * U).toFixed(2)}px) rotate(${(-pg.rotation.z).toFixed(5)}rad) scale(${pg.scale.x.toFixed(4)})`;
      if (o.after) o.after(t, S);
    };
    /* turn the person around a screen pixel (for swinging, bouncing): angle in radians, then move by dx, dy pixels */
    S.movePerson = (px, py, ang, dx = 0, dy = 0, sc = 1) => { const x = (px - W / 2) / U, y = (H / 2 - py) / U, c = Math.cos(ang) * sc, s = Math.sin(ang) * sc;
      pg.rotation.z = ang; pg.scale.set(sc, sc, 1); pg.position.set(x - (x * c - y * s) + dx / U, y - (x * s + y * c) - dy / U, 0); };
    /* this frame's pictures: room layer, cut-out, mask (shadows), footage texture and reflections */
    S.setFrame = () => {
      const room = $("room").getContext("2d"), src = o.room === "plate" ? IN.plate : IN.frame;
      room.clearRect(0, 0, W, H); if (src) room.drawImage(src, 0, 0, W, H);
      const pc = $("person").getContext("2d"); pc.clearRect(0, 0, W, H); if (IN.person) pc.drawImage(IN.person, 0, 0, W, H);
      if (IN.mask) { mk.image = IN.mask; mk.needsUpdate = true; }
      if (IN.frame) { ft.image = IN.frame; ft.needsUpdate = true; }
      env(IN.plate || IN.frame);
    };
    S.ready = (async () => {
      if (o.build) await o.build(S); scaleEnv(); S.built = true;
    })().catch((e) => { console.error("stage3d: " + (e && e.stack || e)); throw e; });
    return S;
  }

  /* ---- geometry and texture helpers ---- */
  /* box with rounded edges, centred (keeps BoxGeometry UVs) */
  function roundedBox(w, h, d, r = .12, s = 4) {
    r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3); const g = new T.BoxGeometry(1, 1, 1, s * 2 + 1, s * 2 + 1, s * 2 + 1), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), c = new T.Vector3();
    const half = [w / 2, h / 2, d / 2], N = s * 2 + 1, map = (x, H2) => { const i = Math.round((x + .5) * N); return i <= s ? -H2 + (i / s) * r : H2 - r + ((i - s - 1) / s) * r; };
    for (let i = 0; i < p.count; i++) {
      const q = [p.getX(i), p.getY(i), p.getZ(i)].map((x, k) => map(x, half[k])); c.set(...q.map((x, k) => cl(x, -half[k] + r, half[k] - r))); v.set(...q).sub(c);
      const a = [v.x, v.y, v.z].map((x) => Math.sign(x) * Math.tan((Math.abs(x) / r) * Math.PI / 4)); v.set(...a); if (v.lengthSq() < 1e-9) v.set(n.getX(i), n.getY(i), n.getZ(i)); v.normalize();
      n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
    }
    return g;
  }
  /* canvas texture: draw(ctx, w, h). colour maps need srgb=true */
  function canvasTex(w, h, draw, srgb = true) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
  /* pillow/foil shape: fills the shape drawn by draw(ctx,w,h) (white on black) with a puffed mesh. Attribute aH (0 flat .. 1 fully puffed)
     lets a shader inflate it: z = side * depth * puff. step = grid size in canvas px */
  function puffGeometry(w, h, draw, { step = 5, scale = .01, depth = 1, round = 70 } = {}) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.fillStyle = "#000"; x.fillRect(0, 0, w, h); x.fillStyle = x.strokeStyle = "#fff"; draw(x, w, h);
    const d = x.getImageData(0, 0, w, h).data, N = w * h, f = new Float32Array(N), INF = 1e9; for (let i = 0; i < N; i++) f[i] = d[i * 4] > 127 ? INF : 0;
    const ed = (get, set, n) => { const v = new Int32Array(n), z = new Float32Array(n + 1), a = new Float32Array(n); for (let q = 0; q < n; q++) a[q] = get(q); let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
      for (let q = 1; q < n; q++) { let s; do { s = (a[q] + q * q - (a[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
      k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; set(q, (q - v[k]) ** 2 + a[v[k]]); } };
    for (let i = 0; i < w; i++) ed((q) => f[q * w + i], (q, v) => (f[q * w + i] = v), h); for (let j = 0; j < h; j++) ed((q) => f[j * w + q], (q, v) => (f[j * w + q] = v), w);
    const dist = (px, py) => { px = cl(Math.round(px), 0, w - 1); py = cl(Math.round(py), 0, h - 1); return Math.sqrt(f[py * w + px]); };
    const gw = Math.floor(w / step), gh = Math.floor(h / step), id = new Int32Array((gw + 1) * (gh + 1)).fill(-1), P = [], Hh = [], UV = [], I = [];
    const dd = new Float32Array((gw + 1) * (gh + 1)); for (let j = 0; j <= gh; j++) for (let i = 0; i <= gw; i++) dd[j * (gw + 1) + i] = dist(i * step, j * step);
    const V = (i, j) => { const k = j * (gw + 1) + i; if (id[k] < 0) { id[k] = Hh.length; let X = i * step, Y = j * step, e = dd[k];
        if (e === 0) { let bx = 0, by = 0, n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii > gw || jj > gh) continue; const q = dd[jj * (gw + 1) + ii]; if (q > 0) { bx += a; by += b; n++; } }
          if (n) { const l = Math.hypot(bx, by) || 1; let s = 0; while (s < step * 1.6 && dist(X + (bx / l) * s, Y + (by / l) * s) < 1) s += .5; X += (bx / l) * s; Y += (by / l) * s; } }
        const u = cl(e / round); P.push((X - w / 2) * scale, (h / 2 - Y) * scale, 0); UV.push(X / w, 1 - Y / h); Hh.push(Math.sqrt(Math.max(0, 1 - (1 - u) * (1 - u)))); } return id[k]; };
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; if (!q.some(([a, b]) => dd[b * (gw + 1) + a] > 0)) continue; const [a, b, c2, e] = q.map((z) => V(...z)); I.push(a, e, b, b, e, c2); }
    for (let it = 0; it < 3; it++) { const sum = new Float32Array(Hh.length), cnt = new Float32Array(Hh.length); for (let k = 0; k < I.length; k += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = I[k + a], q = I[k + b]; sum[p] += Hh[q]; cnt[p]++; sum[q] += Hh[p]; cnt[q]++; } for (let k = 0; k < Hh.length; k++) if (Hh[k] > 0) Hh[k] = .5 * Hh[k] + .5 * sum[k] / cnt[k]; }
    const n = Hh.length, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), ah = new Float32Array(n * 2), idx = []; for (let k = 0; k < n; k++) for (const s of [0, 1]) { const m = k + s * n; pos[m * 3] = P[k * 3]; pos[m * 3 + 1] = P[k * 3 + 1]; pos[m * 3 + 2] = (s ? -1 : 1) * Hh[k] * depth; uv[m * 2] = UV[k * 2]; uv[m * 2 + 1] = UV[k * 2 + 1]; ah[m] = (s ? -1 : 1) * Hh[k]; }
    for (let k = 0; k < I.length; k += 3) { idx.push(I[k], I[k + 1], I[k + 2]); idx.push(I[k] + n, I[k + 2] + n, I[k + 1] + n); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2)); g.setAttribute("aH", new T.BufferAttribute(ah, 1)); g.setIndex(idx); g.computeVertexNormals();
    /* weld the rim normals so the seam is smooth */ const nn = g.attributes.normal; for (let k = 0; k < n; k++) if (Hh[k] === 0) { const x1 = nn.getX(k) + nn.getX(k + n), y1 = nn.getY(k) + nn.getY(k + n), l = Math.hypot(x1, y1) || 1; nn.setXYZ(k, x1 / l, y1 / l, 0); nn.setXYZ(k + n, x1 / l, y1 / l, 0); }
    return g;
  }

  /* ---- the effect registry and the page API that server.mjs calls ---- */
  const defs = {};
  /* an effect file calls Stage3D.define(name, {duration, room, fonts: [[family, url, weight or descriptors?]], css, defaults: {...}, setup(V) -> create() options}) */
  const define = (name, def) => { defs[name] = def; };
  let S = null, current = null;
  const load = async (name, props) => {
    if (!defs[name]) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = `${name}.js`; s.onload = ok; s.onerror = () => no(new Error(`no 3D effect "${name}"`)); document.head.appendChild(s); });
    const def = defs[name], V = Object.assign({}, def.defaults || {}, props || {});
    /* fonts: [family, url, weight range or a FontFace descriptors object, e.g. {weight: "100 900", stretch: "62% 125%"}] */
    for (const [family, url, d] of def.fonts || []) { const f = new FontFace(family, `url("${url}")`, typeof d === "string" ? { weight: d } : d || {}); document.fonts.add(await f.load()); }
    $("fxcss").textContent = def.css || "";
    S = create(Object.assign({ duration: def.duration || 3.7, room: def.room || "frame" }, def.setup(V, M)));
    await S.ready; current = { name, def, V }; return { duration: S.opts.duration };
  };
  /* one frame: load the pictures python wrote (n busts the cache), then draw */
  const frame = async ({ t, n, head }) => {
    const q = `?n=${n}`, [fr, pe, pl, mk] = await Promise.all(["frame.jpg", "person.png", "plate.jpg", "mask.png"].map((f) => img(`/__in/${f}${q}`)));
    Object.assign(IN, { frame: fr, person: pe, plate: pl, mask: mk, head: head || IN.head, n });
    S.setFrame(); S.draw(t);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return true;
  };
  window.Stage3D = { define, M, roundedBox, canvasTex, puffGeometry, img, W, H };
  window.edit3d = { load, frame, get S() { return S; } };
})();
