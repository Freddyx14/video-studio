/* gift_unbox: a wrapped gift box on a table hops and shivers, light leaks out of the lid, the bow unties, the lid blows off past
   the lens and the person springs up out of the box between crumpled tissue paper, while a big word rises behind them on
   folded paper springs and confetti, streamers and paper balls fly. Original work. */
Stage3D.define("gift_unbox", {
  duration: 3.7,
  room: "plate",
  fonts: [["Lilita One", "../../../themes/comic/fonts/files/LilitaOne-Regular.ttf"]],
  /* the table is cut where it crosses the person: a strip of wood colour under that line, so no light seam shows.
     The person's picture ends at the frame edges: those edges fade out, the tissue paper hides the rest. */
  css: "#room{filter:blur(7px)}#back{background:linear-gradient(180deg,transparent 0,transparent 1758px,#6a4a32 1758px)}" +
    "#personWrap{-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 120px,#000 960px,transparent 1080px);mask-image:linear-gradient(90deg,transparent 0,#000 120px,#000 960px,transparent 1080px)}",
  defaults: { tag: "OPEN ME", word: "TA-DA!", paper: "#F3E4C8", print: "#1F3E9E", ribbon: "#F47A16", tissue: "#FFD470" },
  setup(V, M) {
    const T = THREE, { roundedBox, canvasTex } = Stage3D, { cl, lerp, smooth, ring, hash } = M, PI = Math.PI;

    /* ---------------------------------------------------------------- where the person stands in the box (from this frame's face) */
    /* scale: the face ends up about 320 px wide; the face's centre lands so that the top of the hair is near y 470 (just under the
       word). Half of the face detector's jitter is taken out by pulling towards the middle of the picture. */
    const place = (S) => {
      const h = S.head, w = cl(h.w, 160, 900), sc = cl(.62 * Math.pow(520 / w, .65), .42, .95), fy = cl(470 + 1.08 * w * sc, 740, 900);
      return { sc, px: lerp(540, cl(h.x, 200, 880), .5), py: lerp(1000, cl(h.y, 300, 1500), .5), fy };
    };
    const FACE = [540, 815, 255, 295];                                // keep slow paper out of here (ellipse, px, where the face lands)
    /* ---------------------------------------------------------------- timing (seconds) */
    const POP = 1.70, HIT = 2.62, SMALL = [2.16, 3.07], HOPS = [[.35, .30, .24], [.80, .52, .29], [1.20, .86, .34]];   // start, height, time in the air
    const crane = (t) => M.inOut(M.prog(t, 1.64, 2.0)), E2 = (x) => Math.exp(-x * x);
    /* box: height above the table, squash (about the bottom), lean */
    const hopY = (t) => { let y = 0; for (const [a, h, d] of HOPS) { const x = (t - a) / d; if (x > 0 && x < 1) y = 4 * h * x * (1 - x); } const x = (t - HIT - .02) / .2; if (x > 0 && x < 1) y = 2.5 * x * (1 - x); return y; };
    const squash = (t) => { let s = 0; for (const [a, h, d] of HOPS) { const r = ring(t - a - d, 11, 26); s -= .11 * h * E2((t - a + .045) / .038); s += .07 * h * E2((t - a - .05) / .05); s -= (r > 0 ? .15 : .08) * h * r; }
      return s - .075 * E2((t - 1.655) / .035) + .06 * ring(t - POP, 9, 27) - .05 * ring(t - HIT - .2, 9, 26) - .018 * ring(t - SMALL[0], 9, 26) - .018 * ring(t - SMALL[1], 9, 26); };
    const shiver = (t) => Math.sin(t * 2 * PI * 15.5) * (.35 * smooth(t, .12, .2) * (1 - smooth(t, .28, .34)) + .6 * smooth(t, .6, .66) * (1 - smooth(t, .74, .8)) + .8 * smooth(t, 1.0, 1.08) * (1 - smooth(t, 1.14, 1.2)) + 1.25 * smooth(t, 1.5, 1.58) * (1 - smooth(t, 1.69, 1.74)));
    const tilt = (t) => HOPS.reduce((s, [a, h, d], i) => s + (i % 2 ? 1 : -1) * (.05 * h * Math.sin(PI * cl((t - a) / d)) + .03 * h * ring(t - a - d, 9, 24)), 0);
    /* how far the lid is open, 0..1, while the thing inside pushes */
    const crack = (t) => { let c = 0; for (const [a, h, d] of HOPS) c += .85 * h * E2((t - a - d - .05) / .05); return c + smooth(t, 1.46, 1.6) * (.72 + .22 * Math.sin(t * 2 * PI * 11)) * (1 - .5 * smooth(t, 1.635, 1.675) * (t < 1.682)) + .03 * (1 + shiver(t) * .7); };
    /* the lip of the lid is tall: it has to come up that far before light shows */
    const gap = (k) => 2.02 * smooth(k, .04, .5) + .62 * k;
    const untie = (t) => smooth(t, 1.26, 1.56);
    /* the person: shoots up from deep in the box, overshoots, settles; hops on the second hit */
    const riseY = (t) => { const x = t - POP; let y = x < 0 ? 660 : 660 * Math.exp(-9 * x) * Math.cos(12.5 * x); const h = (t - HIT) / .24; if (h > 0 && h < 1) y -= 4 * 58 * h * (1 - h); return y + 15 * ring(t - HIT - .24, 9, 25) + 6 * ring(t - SMALL[0], 9, 26) + 6 * ring(t - SMALL[1], 9, 26); };

    const BW = 8.1, BH = 7.6, BD = 5.0, WT = .13, LH = 2.0;            // box width, height, depth, wall, lid height
    const G = {};

    /* ---------------------------------------------------------------- small tools */
    const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
    const ridge = (x, y) => Math.pow(1 - Math.abs(2 * vn(x, y) - 1), 2), tri = (q) => Math.abs(2 * (q - Math.floor(q)) - 1);
    /* crumpled paper = flat facets with sharp creases both ways. Difference of two squared nearest-point distances is exactly that. per: tile size (0 = endless) */
    const near2 = (x, y, z, s, per) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let b = 9; for (let k = z ? -1 : 0; k <= (z ? 1 : 0); k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = X + i, c = Y + j, e = Z + k, h1 = per ? ((a % per) + per) % per : a, h2 = per ? ((c % per) + per) % per : c, q = h1 + 57 * e, d = (a + hash(q, h2 + s) - x) ** 2 + (c + hash(q + 9.3, h2 + s + 4.1) - y) ** 2 + (z ? (e + hash(q + 3.7, h2 + s + 8.9) - z) ** 2 : 0); if (d < b) b = d; } return b; };
    const crease = (x, y, s = 0, per = 0, z = 0) => near2(x, y, z, s + .5, per) - near2(x, y, z, s + 31.5, per);
    const tint = (c, k) => new T.Color(c).multiplyScalar(k), mixc = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k), hex = (c) => "#" + new T.Color(c).getHexString();
    /* uv = real size on the surface (print), uv1 = 0..1 per side (folds) */
    function boxUV(g, w, h, d, unit, ox = 0, oy = 0) {
      const p = g.attributes.position, n = p.count / 6, a = new Float32Array(p.count * 2), b = new Float32Array(p.count * 2), s = [w, h, d];
      for (let i = 0; i < p.count; i++) { const f = (i / n) | 0, q = [p.getX(i), p.getY(i), p.getZ(i)], A = f < 2 ? 2 : 0, B = f === 2 || f === 3 ? 2 : 1, sg = f === 0 || f === 5 ? -1 : 1; a[i * 2] = (q[A] * sg + ox) / unit; a[i * 2 + 1] = (q[B] + oy) / unit; b[i * 2] = q[A] * sg / s[A] + .5; b[i * 2 + 1] = q[B] / s[B] + .5; }
      g.setAttribute("uv", new T.BufferAttribute(a, 2)); g.setAttribute("uv1", new T.BufferAttribute(b, 2)); return g;
    }
    /* outline of a glyph -> three.js shapes, so any font works for real extruded letters */
    function glyphShapes(ch, font, hPx, stretch) {
      const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }); x.font = font; const m = x.measureText(ch), gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, pad = 10; c.width = Math.ceil(gw + pad * 2); c.height = Math.ceil(gh + pad * 2);
      x.font = font; x.filter = "blur(2.5px)"; x.fillStyle = "#fff"; x.fillText(ch, pad + m.actualBoundingBoxLeft, pad + m.actualBoundingBoxAscent); const w = c.width, h = c.height, d = x.getImageData(0, 0, w, h).data, f = (i, j) => d[(j * w + i) * 4 + 3] / 255 - .5003, seg = new Map(), key = (p) => Math.round(p[0] * 256) + "_" + Math.round(p[1] * 256);
      for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
        const a = f(i, j), b = f(i + 1, j), e = f(i + 1, j + 1), g = f(i, j + 1), k = (a > 0) | ((b > 0) << 1) | ((e > 0) << 2) | ((g > 0) << 3); if (!k || k === 15) continue;
        const L = () => [i, j + a / (a - g)], R = () => [i + 1, j + b / (b - e)], U = () => [i + a / (a - b), j], D = () => [i + g / (g - e), j + 1];
        const tb = { 1: [[U, L]], 2: [[R, U]], 3: [[R, L]], 4: [[D, R]], 5: [[U, L], [D, R]], 6: [[D, U]], 7: [[D, L]], 8: [[L, D]], 9: [[U, D]], 10: [[R, U], [L, D]], 11: [[R, D]], 12: [[L, R]], 13: [[U, R]], 14: [[L, U]] }[k];
        for (const [p, q] of tb) { const P = p(), Q = q(); seg.set(key(P), [P, Q]); }
      }
      const loops = []; while (seg.size) { let k = seg.keys().next().value; const pts = []; while (seg.has(k)) { const [P, Q] = seg.get(k); seg.delete(k); pts.push(P); k = key(Q); } if (pts.length > 12) loops.push(pts); }
      const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
      /* drop points on straight parts, keep corners and curves */
      const rdp = (p, e) => { const keep = new Uint8Array(p.length), st = [[0, p.length - 1]]; keep[0] = keep[p.length - 1] = 1; while (st.length) { const [a, b] = st.pop(), A = p[a], B = p[b], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy); let m = 0, mi = 0; for (let i = a + 1; i < b; i++) { const q = l < 3 ? Math.hypot(p[i][0] - A[0], p[i][1] - A[1]) : Math.abs((p[i][0] - A[0]) * dy - (p[i][1] - A[1]) * dx) / l; if (q > m) { m = q; mi = i; } } if (m > e) { keep[mi] = 1; st.push([a, mi], [mi, b]); } } return p.filter((_, i) => keep[i]); };
      const sc = hPx / gh, V2 = (p) => new T.Vector2((p[0] - w / 2) * sc * stretch, (h / 2 - p[1]) * sc), o = loops.map((p) => ({ a: area(p), p: rdp(p, .22) })), big = Math.sign(o.reduce((s, q) => (Math.abs(q.a) > Math.abs(s.a) ? q : s)).a);
      const sh = o.filter((q) => Math.sign(q.a) === big).map((q) => new T.Shape(q.p.map(V2))); for (const q of o) if (Math.sign(q.a) !== big) sh[0].holes.push(new T.Path(q.p.map(V2)));
      return sh;
    }
    /* flat strip with a cross curve: fn(s) -> [x,y,z, width direction, bulge direction, width] */
    function stripGeo(n, c = 5) {
      const g = new T.BufferGeometry(), N = (n + 1) * c, uv = new Float32Array(N * 2), ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j < c; j++) { uv[(i * c + j) * 2] = j / (c - 1); uv[(i * c + j) * 2 + 1] = i / n * 6; if (i < n && j < c - 1) { const a = i * c + j; ix.push(a, a + 1, a + c, a + c, a + 1, a + c + 1); } }
      g.setAttribute("position", new T.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2)); g.setIndex(ix);
      g.userData.set = (fn, bulge = .12) => { const p = g.attributes.position; for (let i = 0; i <= n; i++) { const q = fn(i / n); for (let j = 0; j < c; j++) { const k = (j / (c - 1)) * 2 - 1, b = bulge * q[9] * (1 - k * k), w = k * q[9] / 2; p.setXYZ(i * c + j, q[0] + q[3] * w + q[6] * b, q[1] + q[4] * w + q[7] * b, q[2] + q[5] * w + q[8] * b); } } p.needsUpdate = true; g.computeVertexNormals(); }; return g;
    }

    /* thrown paper with air drag, then slow flutter: closed form, so every frame stands alone */
    const fly = (c, t, v) => { const x = t - c.t0, e = (1 - Math.exp(-c.kd * x)) / c.kd; return v.set(c.x + c.vx * e + c.fl * Math.sin(x * 4.4 + c.f) * Math.min(1, x * 2), c.y + (c.vy + c.vt) * e - c.vt * x, c.z + c.vz * e + c.fl * Math.cos(x * 3.7 + c.f) * .6); };
    const _c = new T.Vector3();
    /* would this piece hang in front of the face? */
    const blocks = (c, S) => { if (c.z < 0) return false; for (let t = Math.max(1.95, c.t0 + .22); t < 3.75; t += .12) { const p = S.px(fly(c, t, _c)); if (((p[0] - FACE[0]) / FACE[2]) ** 2 + ((p[1] - FACE[1]) / FACE[3]) ** 2 < 1) return true; } return false; };
    /* big pieces (streamers, balls) may not park on the word */
    const overWord = (c, S) => { for (let t = c.t0 + .3; t < 3.75; t += .1) { const p = S.px(fly(c, t, _c)); if (p[0] > 30 && p[0] < 1000 && p[1] > 190 && p[1] < 560 && _c.z > -2.6) return true; } return false; };

    /* reflections: a bright room (big window left, strip right), a warm table below, a few dark corners so satin and gloss have something to show */
    function roomEnv(S) {
      const e = new T.Scene(), g0 = canvasTex(16, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); [[0, "#eef0f2"], [.4, "#b4b7bc"], [.52, "#7c7f86"], [.66, "#5a5856"], [1, "#5a4636"]].forEach((q) => g.addColorStop(...q)); c.fillStyle = g; c.fillRect(0, 0, 16, 256); }); e.add(new T.Mesh(new T.SphereGeometry(60, 32, 24), new T.MeshBasicMaterial({ map: g0, side: T.BackSide })));
      const b = (w, h, p, v) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v * .985, v * .95), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); e.add(m); };
      b(18, 24, [-27, 16, 22], 5.5); b(7, 26, [32, 8, 20], 3.6); b(30, 5, [2, 38, 8], 3.4); b(20, 34, [14, 8, 44], .12); b(12, 40, [-44, -2, -4], .1); b(9, 40, [42, -2, -10], .1); b(40, 10, [0, -30, 30], .28);
      const cr = new T.WebGLCubeRenderTarget(512, { type: T.HalfFloatType }), cc = new T.CubeCamera(.5, 100, cr), tm = S.R.toneMapping; S.R.toneMapping = T.NoToneMapping; cc.update(S.R, e); S.R.toneMapping = tm;
      G.env = new T.PMREMGenerator(S.R).fromCubemap(cr.texture).texture; S.scene.environment = G.env;
    }

    function build(S) {
      S.personReceiver.material.color.set("#2c221c");                                  // shadows in this bright room are warm, soft dark
      S.R.shadowMap.type = T.PCFShadowMap; roomEnv(S);
      const mesh = (g, m, p = S.scene, cast = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o; };
      const rep = (t, x = 1, y = 1) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); return t; };
      const grain = rep(canvasTex(256, 256, (c, w, h) => { const d = c.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = 200 + 55 * hash(i % w, (i / w) | 0); d.data.set([v, v, v, 255], i * 4); } c.putImageData(d, 0, 0); }, false), 3, 3);

      /* ---------- printed paper: cut-out tulips on a half-drop grid, dots between, repeats in both directions ---------- */
      const tile = (bg, fg, ac, seed) => rep(canvasTex(1024, 1024, (c, w) => {
        c.fillStyle = bg; c.fillRect(0, 0, w, w); c.lineCap = "round"; c.lineJoin = "round"; const nx = 4, ny = 4, sx = w / nx, sy = w / ny;
        const tulip = (k) => { c.strokeStyle = c.fillStyle = fg; c.lineWidth = 11; c.beginPath(); c.moveTo(0, 4); c.quadraticCurveTo(7 * k, 48, 0, 92); c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 90); c.quadraticCurveTo(s * 50, 74, s * 48, 22 + 12 * (s * k > 0)); c.quadraticCurveTo(s * 10, 46, 0, 90); c.fill(); } };
        const cup = (col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 12); c.bezierCurveTo(-58, 10, -54, -48, -44, -88); c.quadraticCurveTo(-28, -70, -19, -56); c.quadraticCurveTo(-10, -84, 0, -98); c.quadraticCurveTo(10, -84, 19, -56); c.quadraticCurveTo(28, -70, 44, -88); c.bezierCurveTo(54, -48, 58, 10, 0, 12); c.fill(); c.strokeStyle = bg; c.lineWidth = 6; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 19, -54); c.quadraticCurveTo(s * 20, -24, s * 7, -6); c.stroke(); } };
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) {
          const x = (i + .5) * sx, y = (j + .5 + (i % 2 ? .5 : 0)) * sy, k = hash(i * 5 + j, seed) < .5 ? -1 : 1; c.save(); c.translate(x + ox, y + oy); c.save(); c.rotate(.16 * k); c.scale(.98, .98); tulip(k); cup((i + j * 2) % 4 === seed % 4 ? ac : fg); c.restore();
          c.fillStyle = (i + j) % 3 ? fg : ac; c.beginPath(); c.arc(sx * .5, -sy * .12, 10, 0, 7); c.arc(sx * .5, sy * .16, 6, 0, 7); c.fill(); c.restore();
        }
        for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${i % 2 ? "255,255,255" : "0,0,20"},${.07 * hash(i, 9)})`; c.fillRect(w * hash(i, 1), w * hash(i, 2), 3, 3); }
      }));
      const T1 = tile(V.paper, V.print, V.ribbon, 3), T2 = tile(V.ribbon, V.print, V.paper, 11);
      /* wrinkles of wrapped paper: crushed along the edges, long soft pulls, sharp folds near the corners */
      const folds = (seed, asp) => { const t = canvasTex(768, 768, (c, w, h) => { const d = c.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
          const x = i / w, y = (j / h) * asp, ex = Math.min(x, 1 - x), ey = Math.min(y, asp - y), e = Math.min(ex, ey);
          let v = .5 + .10 * (vn(x * 4 + seed, y * 3) - .5); v += .5 * Math.exp(-e / .03) * (ridge(x * 26 + seed, y * 26) - .4); v += .26 * Math.exp(-ey / .10) * (ridge(x * 22 + seed * 3, y * 4) - .3) + .26 * Math.exp(-ex / .10) * (ridge(x * 4, y * 22 + seed) - .3);
          v += .22 * Math.exp(-(ex + ey) / .16) * (tri((x * (x < .5 ? 1 : -1) + y * (y < asp / 2 ? -1 : 1)) * 5.5 + seed * .37) - .5); v += .05 * ridge(x * 7 + 3 * y + seed, y * 6 - 2 * x); v += .015 * hash(i, j); const q = cl(v) * 255; d.data.set([q, q, q, 255], (j * w + i) * 4); } c.putImageData(d, 0, 0); }, false); t.channel = 1; return t; };
      const F1 = folds(2, BH / BW), F2 = folds(7, LH / BW), paper = (map, bump) => new T.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 9, roughness: .55, clearcoat: .28, clearcoatRoughness: .3, envMapIntensity: .62 });
      const outer = paper(T1, F1), outerL = paper(T1, F2), card = new T.MeshStandardMaterial({ color: "#efe3cd", roughness: .85 });
      const lining = G.lining = new T.MeshStandardMaterial({ map: rep(canvasTex(512, 64, (c, w, h) => { c.fillStyle = V.print; c.fillRect(0, 0, w, h); c.fillStyle = V.tissue; for (let i = 0; i < 8; i++) c.fillRect(i * 64, 0, 30, h); c.fillStyle = V.ribbon; for (let i = 0; i < 8; i++) c.fillRect(i * 64 + 45, 0, 4, h); })), color: "#e2d8cc", roughness: .8, envMapIntensity: .5, emissive: V.tissue, emissiveIntensity: .12, side: T.DoubleSide });
      /* satin: long soft highlights across the threads */
      const threads = rep(canvasTex(512, 64, (c, w, h) => { for (let i = 0; i < w; i++) { const v = 120 + 60 * hash(i, 4) + 40 * vn(i / 30, 2); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(i, 0, 1, h); } }, false));
      const weave = (pull) => canvasTex(256, 1024, (c, w, h) => { const d = c.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = i / w, y = j / h, e = Math.min(x, 1 - x); let q = .93 + .05 * vn(x * 9, y * 3) + .03 * hash(i, 7); if (pull) q += .10 * (vn(x * 2.2 + 3 + .6 * vn(y * 5, 2), y * 9) - .5) + .06 * (ridge(x * 3 + 2 * vn(y * 3, 5), y * 4.2) - .4) - .12 * Math.exp(-e / .06); if (e < .035) q *= .86 + .12 * ((j >> 2) & 1); else if (e < .06) q *= 1.06; q = cl(q, 0, 1) * 255; d.data.set([q, q, q, 255], (j * w + i) * 4); } c.putImageData(d, 0, 0); });
      const pulls = canvasTex(128, 512, (c, w, h) => { const d = c.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = i / w, y = j / h, q = 255 * cl(.2 + .5 * vn(x * 2.2 + 3 + .6 * vn(y * 5, 2), y * 9) + .35 * ridge(x * 3 + 2 * vn(y * 3, 5), y * 4.2) + .25 * Math.sqrt(cl(Math.min(x, 1 - x) * 5))); d.data.set([q, q, q, 255], (j * w + i) * 4); } c.putImageData(d, 0, 0); }, false);
      const satin = new T.MeshPhysicalMaterial({ color: V.ribbon, map: rep(weave(0)), roughness: .36, metalness: .12, anisotropy: .75, bumpMap: threads, bumpScale: .5, sheen: .5, sheenColor: mixc(V.ribbon, "#fff", .5), sheenRoughness: .4, side: T.DoubleSide, envMapIntensity: 1.1 });
      const satinB = new T.MeshPhysicalMaterial({ color: V.ribbon, map: weave(1), roughness: .4, metalness: .15, bumpMap: pulls, bumpScale: 5, sheen: .4, sheenColor: mixc(V.ribbon, "#fff", .5), sheenRoughness: .4, envMapIntensity: .95 });

      /* ---------- stage: turns around the middle of the box opening (camera crane) ---------- */
      const st = G.stage = new T.Group(); S.scene.add(st); const fl = new T.Group(); fl.position.y = -BH; st.add(fl);
      const wood = rep(canvasTex(2048, 1024, (c, w, h) => { const d = c.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const y = j / h, x = (i / w) * 7, pl = Math.floor(y * 4), yy = y * 4 - pl, g = vn(x * 3 + pl * 9, y * 70 + 3 * vn(x * 3 + pl * 5, y * 9)) * .55 + vn(x * 12, y * 260 + pl) * .45, q = (.62 + .55 * g + .16 * (hash(pl, 3) - .5)) * (yy < .012 ? .45 : 1); d.data.set([168 * q, 118 * q, 78 * q, 255], (j * w + i) * 4); } c.putImageData(d, 0, 0); }));
      const desk = mesh(boxUV(roundedBox(44, .5, 13, .12), 44, .5, 13, 13), new T.MeshPhysicalMaterial({ map: wood, roughness: .5, clearcoat: .5, clearcoatRoughness: .22, envMapIntensity: .8 }), fl, false); wood.repeat.set(13 / 46, 1); wood.offset.x = .5; desk.position.set(0, -.25, 2.1);
      const ao = canvasTex(256, 256, (c) => { c.filter = "blur(16px)"; c.fillStyle = "#0c0806"; c.fillRect(44, 44, 168, 168); }); G.ao = mesh(new T.PlaneGeometry(BW * 1.52, BD * 1.52), new T.MeshBasicMaterial({ map: ao, transparent: true, depthWrite: false, opacity: .7 }), fl, false); G.ao.rotation.x = -PI / 2; G.ao.position.y = .012;

      /* ---------- box ---------- */
      const box = G.box = new T.Group(); fl.add(box);
      const wall = (w, h, d, x, y, z, side, p, o, oy = 0) => { const q = mesh(boxUV(roundedBox(w, h, d, .05, 3), w, h, d, 4.6, x + z, y + oy), [0, 1, 2, 3, 4, 5].map((f) => (f === side ? o : f === (side ^ 1) ? lining : f === 2 || f === 3 ? card : o)), p); q.position.set(x, y, z); return q; };
      wall(BW, BH, WT, 0, BH / 2, BD / 2 - WT / 2, 4, box, outer); wall(BW, BH, WT, 0, BH / 2, -BD / 2 + WT / 2, 5, box, outer);
      for (const s of [-1, 1]) wall(WT, BH, BD - .02, s * (BW / 2 - WT / 2), BH / 2, 0, s > 0 ? 0 : 1, box, outer);
      const bandG = (w, h, d) => { const g = boxUV(roundedBox(w, h, d, .035, 3), w, h, d, 1); g.setAttribute("uv", g.attributes.uv1.clone()); return g; }, RW = 1.42;
      mesh(bandG(RW, BH, .07), satinB, box).position.set(0, BH / 2, BD / 2 + .03); for (const s of [-1, 1]) mesh(bandG(.07, BH, RW), satinB, box).position.set(s * (BW / 2 + .03), BH / 2, 0);
      mesh(new T.PlaneGeometry(BW - .2, BD - .2).rotateX(-PI / 2), new T.MeshStandardMaterial({ color: tint(V.tissue, .4), roughness: 1 }), box, false).position.y = .1;

      /* ---------- lid, with bow and tag ---------- */
      const lid = G.lid = new T.Group(); box.add(lid); const LW = BW + .26, LD = BD + .26;
      wall(LW, LH, WT, 0, LH / 2, LD / 2 - WT / 2, 4, lid, outerL, 1.3); wall(LW, LH, WT, 0, LH / 2, -LD / 2 + WT / 2, 5, lid, outerL, 1.3); for (const s of [-1, 1]) wall(WT, LH, LD - .02, s * (LW / 2 - WT / 2), LH / 2, 0, s > 0 ? 0 : 1, lid, outerL, 1.3);
      wall(LW, WT, LD, 0, LH - .07, 0, 2, lid, outerL);
      mesh(bandG(RW, LH + .02, .07), satinB, lid).position.set(0, LH / 2, LD / 2 + .03); for (const s of [-1, 1]) mesh(bandG(.07, LH + .02, RW), satinB, lid).position.set(s * (LW / 2 + .03), LH / 2, 0);
      mesh(bandG(RW, .07, LD + .1), satinB, lid).position.set(0, LH + .02, 0); mesh(bandG(LW + .1, .07, RW), satinB, lid).position.set(0, LH + .025, 0);
      /* bow: three tiers of satin loops around an axis that leans to the viewer */
      const bow = G.bow = new T.Group(); bow.position.set(0, LH + .42, .95); lid.add(bow); G.loops = []; const ax = new T.Vector3(0, .80, .60), e1 = new T.Vector3(1, 0, 0), e2 = new T.Vector3().crossVectors(ax, e1), R = M.rng(5);
      for (const [n, th, L, B, w, ph] of [[6, 1.42, 2.75, .62, 1.22, PI / 6], [5, .98, 2.15, .58, 1.12, .3], [3, .5, 1.5, .5, 1.0, .9]]) for (let i = 0; i < n; i++) {
        const f = ph + (i / n) * 2 * PI + (R() - .5) * .18, q = th + (R() - .5) * .12, out = e1.clone().multiplyScalar(Math.cos(f)).addScaledVector(e2, Math.sin(f)), d = out.clone().multiplyScalar(Math.sin(q)).addScaledVector(ax, Math.cos(q)), up = ax.clone().multiplyScalar(Math.sin(q)).addScaledVector(out, -Math.cos(q)), wd = new T.Vector3().crossVectors(d, up), g = stripGeo(64, 7), l = L * (.93 + .14 * R());
        const c = (s, v) => { const a = Math.sin(PI * cl(s)); return v.set(0, 0, 0).addScaledVector(d, l * Math.pow(a, .85)).addScaledVector(up, B * 1.5 * Math.sin(2 * PI * s) * Math.pow(a, .4)); }, A = new T.Vector3(), Bq = new T.Vector3(), nn = new T.Vector3();
        g.userData.set((s) => { c(Math.max(0, s - .01), A); c(Math.min(1, s + .01), Bq); nn.crossVectors(wd, Bq.sub(A)).normalize(); c(s, A); return [A.x, A.y, A.z, wd.x, wd.y, wd.z, nn.x, nn.y, nn.z, w * (.3 + .7 * Math.pow(Math.max(0, Math.sin(PI * s)), .55))]; }, -.16);
        G.loops.push({ m: mesh(g, satin, bow), k: G.loops.length, s: R() - .5, d });
      }
      G.knot = mesh(boxUV(roundedBox(.95, .62, .5, .24, 6), 1, 1, 1, 1), satin, bow); G.knot.position.copy(ax).multiplyScalar(.55); G.knot.lookAt(ax.clone().multiplyScalar(9));
      G.tails = [-1, 1].map((s) => { const g = stripGeo(70, 7), m = mesh(g, satin, lid); m.frustumCulled = false; return { g, m, s }; });
      /* tag */
      const tg = G.tag = new T.Group(); lid.add(tg); tg.position.set(.95, LH - .35, LD / 2 + 1.0); const tw = 2.75, th = 3.0, sh = new T.Shape([[-tw / 2 + .7, 0], [tw / 2 - .7, 0], [tw / 2, -.62], [tw / 2, -th], [-tw / 2, -th], [-tw / 2, -.62]].map((p) => new T.Vector2(...p))), ho = new T.Path(); ho.absarc(0, -.42, .15, 0, 2 * PI, true); sh.holes.push(ho);
      const tagT = canvasTex(900, 982, (c, w, h) => {
        c.fillStyle = "#fbeed3"; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${i % 3 ? "140,100,50" : "255,255,255"},${.13 * hash(i, 5)})`; c.fillRect(w * hash(i, 1), h * hash(i, 2), 2 + 9 * hash(i, 3), 1.5); }
        c.strokeStyle = V.ribbon; c.lineWidth = 11; c.beginPath(); [[.275, .04], [.725, .04], [.955, .225], [.955, .96], [.045, .96], [.045, .225]].forEach((p, i) => (i ? c.lineTo(p[0] * w, p[1] * h) : c.moveTo(p[0] * w, p[1] * h))); c.closePath(); c.stroke(); c.lineWidth = 22; c.strokeStyle = V.print; c.beginPath(); c.arc(w / 2, h * .14, 66, 0, 7); c.stroke();
        c.fillStyle = V.print; c.textAlign = "center"; const L = String(V.tag).split(" "), rows = L.length > 2 ? [L.slice(0, -1).join(" "), L[L.length - 1]] : L, rh = (h * .66) / rows.length;
        rows.forEach((r, i) => { c.font = '400px "Lilita One"'; const m = c.measureText(r), k = Math.min((w * .78) / m.width, (rh * .84) / m.actualBoundingBoxAscent); c.save(); c.translate(w / 2, h * .275 + rh * i + rh * .5 + m.actualBoundingBoxAscent * k / 2); c.scale(k, k); c.fillText(r, 0, 0); c.restore(); });
      });
      const tgG = new T.ExtrudeGeometry(sh, { depth: .05, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 24 }); { const u = tgG.attributes.uv, p = tgG.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / tw + .5, 1 + p.getY(i) / th); }
      const tb = G.tagB = new T.Group(); tg.add(tb); mesh(tgG, [new T.MeshStandardMaterial({ map: tagT, roughness: .75, bumpMap: grain, bumpScale: .4 }), card], tb).position.y = -.75;
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-.7, 1.25, -1.3], [-.52, .98, -.45], [-.36, .5, .02], [-.06, -.95, .13], [0, -1.2, .02], [.06, -.95, .13], [-.12, .5, .04], [-.3, 1.0, -.45], [-.6, 1.25, -1.3]].map((p) => new T.Vector3(...p))), 60, .035, 8), new T.MeshStandardMaterial({ color: V.print, roughness: .8 }), tb);

      /* light inside */
      G.lamp = new T.PointLight("#ffc46b", 0, 18, 1.4); G.lamp.position.set(0, BH - 1.2, 0); box.add(G.lamp);
      G.glow = mesh(new T.BoxGeometry(BW - .04, 1, 2.6), new T.MeshBasicMaterial({ map: canvasTex(8, 128, (c) => { const g = c.createLinearGradient(0, 128, 0, 0); g.addColorStop(0, "#ffffff"); g.addColorStop(.5, "#fff3c8"); g.addColorStop(1, "#ffd873"); c.fillStyle = g; c.fillRect(0, 0, 8, 128); }), color: new T.Color(1.25, 1.2, 1.05) }), box, false); G.glow.position.z = -.6;
      const halo = canvasTex(512, 256, (c, w, h) => { c.filter = "blur(14px)"; const g = c.createLinearGradient(0, 0, 0, h); [[0, "rgba(255,176,60,0)"], [.36, "rgba(255,170,50,.30)"], [.5, "rgba(255,214,130,.8)"], [.64, "rgba(255,170,50,.30)"], [1, "rgba(255,176,60,0)"]].forEach((q) => g.addColorStop(...q)); c.fillStyle = g; c.fillRect(34, 20, w - 68, h - 40); });
      const add = (map) => new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide });
      G.halo = new T.Mesh(new T.PlaneGeometry(BW * 1.25, 2.2), Object.assign(add(halo), { blending: T.AdditiveBlending })); G.halo.position.set(0, 0, LD / 2 + .12); G.halo.renderOrder = 8; box.add(G.halo);
      const rayT = canvasTex(64, 256, (c) => { c.filter = "blur(5px)"; const g = c.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, "rgba(255,226,140,.95)"); g.addColorStop(.35, "rgba(255,200,90,.4)"); g.addColorStop(1, "rgba(255,190,90,0)"); c.fillStyle = g; c.fillRect(14, 0, 36, 256); });
      G.rays = [...Array(11)].map((_, i) => { const g = new T.PlaneGeometry(1, 1); g.translate(0, .5, 0); const m = new T.Mesh(g, add(rayT)); m.position.set((i % 2 ? 1 : -1) * BW * .47, 0, -1.2); m.renderOrder = 9; box.add(m); return m; });

      /* ---------- tissue paper: crumpled sheets that stand up out of the box ---------- */
      const crumple = rep(canvasTex(512, 512, (c, w, h) => { const d = c.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = i / w, y = j / h, q = 255 * cl(.5 + .34 * crease(x * 6, y * 6, 1, 6) + .16 * crease(x * 13, y * 13, 2, 13) + .06 * crease(x * 30, y * 30, 3, 30)); d.data.set([q, q, q, 255], (j * w + i) * 4); } c.putImageData(d, 0, 0); }, false));
      G.tis = []; const tm = [V.tissue, hex(mixc(V.tissue, "#fff", .75)), hex(mixc(V.tissue, V.ribbon, .5))].map((c, i) => new T.MeshStandardMaterial({ color: c, vertexColors: true, roughness: .8, envMapIntensity: .6, side: T.DoubleSide, emissive: c, emissiveIntensity: i === 1 ? .04 : .16, bumpMap: crumple, bumpScale: 5 })), top0 = BH - 1.5;
      /* a sheet is gathered at the bottom and fans out; sharp creases = a sum of folded waves. hang: the upper part flops over the front edge of the box */
      const sheet = (seed, w, h, curl, peak, x, y, z, ry, rz, mat, d, hang) => {
        const nx = 72, ny = 60, g = new T.PlaneGeometry(1, 1, nx, ny), a = g.attributes.position, co = new Float32Array(a.count * 3), r = M.rng(seed * 91 + 3), o = r() * 90, f1 = 2.2 + r() * 1.5, f2 = 5 + r() * 3, p1 = r(), p2 = r(), pk2 = peak > 0 ? peak - .95 : peak + .95, cz = Math.cos(rz), sz = Math.sin(rz);
        for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
          const k = j * (nx + 1) + i, u = (i / nx) * 2 - 1, v = 1 - j / ny, sp = lerp(.42, 1, Math.pow(v, .8)), tall0 = h * (1 - .42 * Math.min(1, Math.min(Math.abs(u - peak), .16 + 1.1 * Math.abs(u - pk2))) - .05 * vn(u * 4 + o, 2)); let tall = tall0; if (hang) tall = h * (.98 - .42 * Math.abs(u - peak * .6)); let X = u * w / 2 * sp, Y = v * tall, Z = .55 * crease(X * .85 + o, Y * .85, seed % 7) + .22 * crease(X * 1.9 + o, Y * 1.9 + 9, 5);
          Z = Z * (.45 + .55 * v) + (.24 * tri(u * f1 + p1 + .12 * Math.sin(v * 4 + o)) + .05 * tri(u * f2 + p2 + .1 * v)) * (.35 + .65 * v) * w * .17;
          if (hang) { const up = 1.5 + .25 * tri(u * 1.7 + o), L = Y, R0 = .34, arc = PI * R0; if (L > up) { const q = L - up; if (q < arc) { const t2 = q / R0; Y = up + Math.sin(t2) * R0; Z = Z * .5 + (1 - Math.cos(t2)) * R0 + .05; } else { Y = up - (q - arc); Z = Z * .45 + 2 * R0 + .1 + .10 * (q - arc); } } else Z *= .5; } else { Y -= curl * curl * .22 * Math.pow(v, 3) * h * .4; Z += curl * Math.pow(v, 2.2) * h * .45; }
          /* below the edge the paper stays inside the walls */
          const by = y + X * sz + Y * cz, bx = x + X * cz - Y * sz, lx = BW / 2 - .22 + Math.max(0, by - BH) * 1.1, ab = Math.abs(bx); if (ab > lx) X -= (bx - Math.sign(bx) * lx) / cz; if (!hang && by < BH + .05) Z = Math.min(Z, BD / 2 - .2 - z);
          a.setXYZ(k, X, Y, Z); g.attributes.uv.setXY(k, X / 3 + o, v * tall / 3); const sh = (hang ? 1 : lerp(.55, 1, smooth(by, BH - .8, BH + 1.1))) + .06 * v; co.set([sh, sh * lerp(.93, 1, v), sh * lerp(.8, 1, v)], k * 3);
        }
        g.setAttribute("color", new T.BufferAttribute(co, 3)); g.computeVertexNormals(); const pv = new T.Group(); mesh(g, tm[mat], pv); pv.position.set(x, y, z); pv.rotation.set(0, ry, rz); box.add(pv); G.tis.push({ pv, rz, d, seed, q: r() * 6, hang });
      };
      /* behind: a ruff along the back wall. front: up to the shoulders at both sides, low at the middle, three sheets over the edge.  [x, width, height, lean, colour, z, peak, curl] */
      [[-2.9, 4.0, 4.6, .10, 0], [-1.5, 3.4, 3.7, 0, 1], [.2, 3.6, 3.4, -.05, 2], [1.8, 3.5, 3.8, -.02, 1], [3.0, 4.0, 4.4, -.12, 0], [-3.4, 3.0, 3.9, .26, 2], [3.4, 3.0, 3.8, -.26, 2]].forEach(([x, w, h, rz, m], i) => sheet(i + 1, w, h, -.35 - .1 * (i % 3), i % 2 ? .4 : -.35, x, top0, -1.55 - .25 * (i % 2), .1 * (i % 3 - 1), rz, m, .02 * i));
      [[-3.05, 2.9, 4.55, .10, 0, .75, -.2, .10], [3.1, 2.9, 4.4, -.10, 0, .75, .15, .08], [-3.35, 2.4, 3.9, .24, 1, 1.15, .3, .22], [3.35, 2.4, 3.7, -.24, 1, 1.15, -.3, .22], [-2.5, 2.8, 3.2, .10, 2, 1.4, .3, .3], [2.45, 2.8, 3.05, -.12, 2, 1.4, -.3, .3], [-1.2, 3.0, 2.5, .04, 1, 1.5, -.3, .3], [.35, 3.0, 2.3, -.03, 0, 1.45, .25, .3], [1.35, 2.6, 2.5, -.06, 1, 1.6, .4, .35],
       [-2.75, 3.0, 4.0, .03, 0, 1.98, .25, 0, 1], [2.85, 2.7, 3.9, -.03, 1, 1.98, -.2, 0, 1], [1.5, 2.2, 3.5, .02, 2, 1.9, .2, 0, 1]].forEach(([x, w, h, rz, m, z, pk, cu, hg], i) => sheet(i + 20, w, h, cu, pk, x, top0, z, hg ? 0 : .12 * (i % 3 - 1), rz, m, .015 * (i % 5), hg));

      /* ---------- big word: thick card letters on folded paper springs ---------- */
      const FS = '400px "Lilita One"', cx = document.createElement("canvas").getContext("2d"); cx.font = FS; const capH = cx.measureText("D").actualBoundingBoxAscent, ZL = -2.5, kz = S.sizeAt(ZL), word = String(V.word), GAP = 15, X0 = 74, X1 = 950;
      const me = [...word].filter((ch) => ch.trim()).map((ch) => { const q = cx.measureText(ch); return { ch, w: (q.actualBoundingBoxLeft + q.actualBoundingBoxRight) / capH, h: (q.actualBoundingBoxAscent + q.actualBoundingBoxDescent) / capH, mid: (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2 / capH }; }), sum = me.reduce((a, b) => a + b.w, 0), room = X1 - X0 - GAP * (me.length - 1), CAP = Math.min(292, room / sum / .74), str = Math.min(1.12, room / sum / CAP);
      const sides = new T.MeshPhysicalMaterial({ color: V.paper, roughness: .6, envMapIntensity: .6 }), faces = [T1, T2].map((t) => { const q = t.clone(); q.repeat.set(.40, .40); q.needsUpdate = true; return new T.MeshPhysicalMaterial({ map: q, roughness: .6, clearcoat: .15, clearcoatRoughness: .4, envMapIntensity: .5, color: "#e9e9e9" }); }); G.L = []; let xx = (X0 + X1) / 2 - (sum * CAP * str + GAP * (me.length - 1)) / 2;
      const spG = (() => { const n = 18, p = [], ix = [], g = new T.BufferGeometry(); for (let i = 0; i < n; i++) { const y0 = i / n, y1 = (i + 1) / n, z0 = i % 2 ? .5 : -.5, b = p.length / 3; p.push(-.5, y0, z0, .5, y0, z0, .5, y1, -z0, -.5, y1, -z0); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
      const spM = [V.ribbon, V.paper].map((c) => new T.MeshStandardMaterial({ color: c, roughness: .6, side: T.DoubleSide }));
      me.forEach((q, i) => { const w = q.w * CAP * str, far = Math.abs((xx + w / 2 - 540) / 450), g = new T.ExtrudeGeometry(glyphShapes(q.ch, FS, (q.h * CAP / 100) * kz, str), { depth: .95, bevelSize: .07, bevelThickness: .07, bevelSegments: 4, curveSegments: 4 }); g.translate(0, 0, -.475);
        G.L.push({ m: mesh(g, [faces[i % 2], sides]), sp: mesh(spG, spM[(i + 1) % 2]), p: S.at(xx + w / 2, 248 + CAP * (1 - q.mid) + 26 * far * far, ZL), i, h: (q.h * CAP / 100) * kz }); xx += w + GAP; });

      /* ---------- paper in the air: confetti, strips, dots, curled streamers, balls of tissue ---------- */
      const cols = [V.paper, V.ribbon, V.print, V.tissue, hex(mixc(V.paper, "#7fb0ff", .45)), V.ribbon], rr = M.rng(41), C = new T.Color();
      const bent = (w, h) => { const g = new T.PlaneGeometry(w, h, 6, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .7 * p.getX(i) * p.getX(i) / w); g.computeVertexNormals(); return g; };
      const helix = stripGeo(60, 3); helix.userData.set((s) => { const a = s * 15; return [Math.cos(a) * .23, (s - .5) * 2.1, Math.sin(a) * .23, 0, 1, 0, Math.cos(a), 0, Math.sin(a), .15]; }, 0);
      const ball = new T.IcosahedronGeometry(.3, 12); { const p = ball.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const k = .27 * (1 + .36 * crease(v.x * 1.5 + 7, v.y * 1.5 + 7, 2, 0, v.z * 1.5 + 7.01) + .06 * crease(v.x * 3.4 + 9, v.y * 3.4 + 9, 4, 0, v.z * 3.4 + 9.01)); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } ball.computeVertexNormals(); }
      G.conf = []; [[bent(.34, .22), 190], [bent(.5, .13), 90], [new T.CircleGeometry(.15, 20), 90], [helix, 24], [ball, 9]].forEach(([g, n], k) => {
        const im = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: .6, side: T.DoubleSide }), n), L = []; im.frustumCulled = false; im.castShadow = false; S.scene.add(im);
        for (let i = 0; i < n; i++) {
          const b = i % 10 < 6 ? 0 : i % 10 < 9 ? 1 : 2, t0 = [POP, HIT, SMALL[1]][b] + rr() * .05; let c, tries = 0;
          do { const front = rr() < .42, side = rr() < .5 ? -1 : 1, z = front ? lerp(.4, 1.8, rr()) : lerp(-1.9, -.5, rr());
            c = b === 0 ? { x: lerp(-3.2, 3.2, rr()), y: -2.6, z, vx: (rr() - .5) * 34, vy: lerp(16, 50, rr()), vz: front ? lerp(2, 20, rr()) : lerp(-14, -1, rr()) } : { x: side * lerp(3.2, 4.1, rr()), y: -2.2, z, vx: -side * lerp(-9, b === 1 ? 17 : 9, rr()), vy: lerp(b === 1 ? 22 : 16, b === 1 ? 52 : 34, rr()), vz: front ? lerp(1, 13, rr()) : lerp(-12, -1, rr()) };
            Object.assign(c, { t0, kd: lerp(3.4, 5, rr()), vt: k === 4 ? 4.5 : lerp(1.5, 3.2, rr()), f: rr() * 6.3, fl: k < 3 ? lerp(.15, .5, rr()) : .05, w: [rr() * 12 - 6, rr() * 10 - 5, rr() * 12 - 6], s: lerp(.75, 1.25, rr()) }); } while (tries++ < 80 && (blocks(c, S) || (k > 2 && overWord(c, S))));
          L.push(c); im.setColorAt(i, C.set(k === 4 ? [V.ribbon, V.paper, V.tissue][i % 3] : cols[(rr() * cols.length) | 0]));
        }
        G.conf.push({ im, L });
      });
    }

    const O = new T.Object3D(), _a = new T.Vector3(), _b = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
    function update(tr, S) {
      S.scene.environment = G.env;                                                          // this effect's own reflections, not the room's
      /* soft area light: every motion-blur sample sees the key light from another spot */
      const n = Math.max(1, Math.round(S.opts.samples(S.t))), q = n === 1 ? 0 : cl(Math.round(((tr - S.t) * S.opts.fps / S.opts.shutter + .5) * n - .5), 0, n - 1), ja = (q * 2.4) % 6.2832, jr = Math.sqrt((q + .5) / n);
      S.key.position.set(S.opts.light[0] + Math.cos(ja) * jr * 1.3, S.opts.light[1] + Math.sin(ja) * jr * 1.3, S.opts.light[2]);
      const t = S.t < 2.05 ? S.t + (tr - S.t) * .6 : tr;                                     // shorter shutter for the very fast part
      const P = place(S); S.movePerson(P.px, P.py, 0, 540 - P.px, P.fy - P.py + riseY(t), P.sc); S.person.visible = t >= POP - .012;
      /* camera crane up and in: the box sinks, grows and shows its inside */
      const c = crane(t); G.stage.position.y = .24 - 3.02 * c - .05 * ring(t - 1.98, 7, 14); G.stage.scale.setScalar(1 + .07 * c); G.stage.rotation.x = lerp(.055, .19, c);
      const sq = squash(t), y = hopY(t), sv = shiver(t); G.box.position.set(.03 * sv, y, 0); G.box.scale.set(1 - sq * .55, 1 + sq, 1 - sq * .55); G.box.rotation.set(0, lerp(-.19, -.05, smooth(t, 1.5, 2.0)) + .018 * sv + .03 * Math.sin(t * 1.3) * (1 - c) + .02 * ring(t - HIT, 5, 18), tilt(t) + .009 * sv);
      G.ao.material.opacity = .72 / (1 + 2.2 * y); G.ao.scale.setScalar(1 + .12 * y);
      /* lid */
      const x = Math.max(0, t - 1.682), k = crack(t), L = G.lid, la = smooth(x, 0, .02), cast = t < 1.79; L.visible = t < 1.96; if (G.cast !== cast) { G.cast = cast; L.traverse((m) => (m.castShadow = cast)); }
      L.position.set(-7 * x * la, BH - LH + .12 + gap(k) + 31 * x + 95 * x * x, 40 * x * la + 3.1 * smooth(x, 0, .03)); /* wholly in front of the person from the first moment */ L.rotation.set(-.055 * k - 8.5 * x, 2.5 * x, .035 * k * Math.sin(t * 23) + 4.2 * x);
      /* light through the gap */
      const li = smooth(t, .3, .6) * smooth(L.position.y - BH, -.15, .45) * 1.2 * (t < 1.69 ? 1 : 0), fl = t > 1.66 ? Math.exp(-Math.max(0, t - POP) / .05) : 0; G.lamp.intensity = 60 * li + 20 * fl + (t > POP ? 10 : 0); G.lining.emissiveIntensity = .03 + .4 * li + .12 * fl;
      G.halo.material.opacity = cl(li * .9); const gp = Math.max(0, L.position.y - BH); G.glow.scale.y = Math.max(.01, gp + .3); G.glow.position.y = BH + .16 + gp / 2; G.glow.visible = t < POP && gp > .02; G.halo.scale.y = .15 + gp * 1.15; G.halo.position.y = BH + gp / 2; G.halo.visible = t < 1.7;
      G.rays.forEach((r, i) => { r.visible = G.halo.visible; r.position.y = G.halo.position.y; r.rotation.z = (i % 2 ? -1 : 1) * (.55 + i * .13 + .10 * Math.sin(t * 5 + i * 2)); r.scale.set(.5 + .5 * hash(i, 2), (2.2 + 3.2 * hash(i, 5)) * (.4 + .8 * k), 1); r.material.opacity = cl(li * .9 * (.6 + .4 * Math.sin(t * 13 + i * 1.7))); });
      /* bow: jiggles with every hop, then the loops are pulled out of the knot */
      const u = untie(t), v = -((hopY(t + .02) - hopY(t - .02)) / .04) * .012, jig = HOPS.reduce((s, [a, h, d]) => s + h * ring(t - a - d, 7, 22), 0);
      G.loops.forEach((l) => { const e = 1 - Math.pow(cl(u * 1.3 - (l.k % 5) * .05), 1.5); l.m.visible = e > .03; l.m.scale.set(e, e * (1 + v * .6 - .12 * jig), e); l.m.rotation.set((-.10 * jig - v * .5) * l.d.y, l.s * .25 * jig, l.d.x * (.14 * jig + v * .4) + l.s * .06 * sv); });
      G.knot.scale.setScalar(Math.max(.01, 1 - smooth(u, .5, .8)));
      for (const s of G.tails) {
        const w = smooth(t, 1.36, 1.52), go = Math.max(0, t - 1.5), off = 95 * go * go + 6 * w, D = s.s; s.m.visible = t < 1.72;
        const base = (a) => { const r = cl(a / .42), dn = Math.max(0, a - .42) / .58; return [D * (.15 + 1.55 * r + .55 * dn + .10 * Math.sin(dn * 7)), LH + .45 - .25 * r - 2.35 * dn, .78 + 2.12 * r + .16 * Math.sin(dn * 8 + D) + .12]; };
        const wh = (a) => [D * (.3 + a * (5.0 + 3 * w) + off), LH + 1.2 + 1.3 * Math.sin(a * 9 - (t - 1.3) * 30) * (.25 + a) - a, 1.2 + 1.4 * a];
        const at = (a) => { const p = base(a), q2 = wh(a), k2 = smooth(w, 0, .25 + .75 * (1 - a)), j = jig * .25 * a; return [lerp(p[0], q2[0], k2) + D * j, lerp(p[1], q2[1], k2) + v * a, lerp(p[2], q2[2], k2) + Math.abs(j)]; };
        if (s.m.visible) s.g.userData.set((a) => { const p = at(a), A = at(Math.max(0, a - .015)), B = at(Math.min(1, a + .015)), tw = .35 * Math.sin(a * 5 + D) + w * 1.1 * Math.sin(a * 6 - t * 18); _a.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(); _b.set(D * .75, .3, -.35 + tw * .5); _b.addScaledVector(_a, -_b.dot(_a)).normalize(); _c.crossVectors(_b, _a); if (_c.z < 0) _c.multiplyScalar(-1); return [...p, _b.x, _b.y, _b.z, _c.x, _c.y, _c.z, 1.15 * (a < .06 ? .45 + a * 9 : 1)]; }, .13);
      }
      G.tag.rotation.z = -.10 + .05 * Math.sin(t * 3.1) + .5 * HOPS.reduce((s, [a, h, d], i) => s + (i % 2 ? -1 : 1) * h * ring(t - a - .04, 3.2, 12), 0) + .03 * sv; G.tagB.rotation.x = -.05 - .5 * Math.max(0, Math.sin(PI * cl(y))) - .12 * Math.abs(jig); G.tagB.rotation.y = .10 * Math.sin(t * 2.3) + .25 * jig;
      { const f = Math.max(0, t - 1.37); G.tag.visible = f < .34; G.tag.position.set(.95 - 14 * f - 60 * f * f, LH - .35 + 13 * f - 30 * f * f, 3.63 + 9 * f); G.tag.rotation.z += 7 * f; G.tag.rotation.y = -3.2 * f; }
      /* tissue */
      for (const s of G.tis) { const a = t - POP - s.d, pk = (s.hang || s.seed < 20 ? 0 : .56) * smooth(gp, .1, .5) * (t < POP + .1 ? 1 : 0) * (1 + .12 * sv), g = Math.max(pk, a <= 0 ? 0 : M.spring(a, 8, 17)), al = s.seed % 2 ? 1 : -1; s.pv.visible = s.hang ? g > .85 || a > .2 : g > 0; s.pv.scale.set(.6 + .4 * g, Math.max(.01, g) * (1 + .10 * ring(t - HIT - s.d, 6, 20)), .6 + .4 * g); const hk = s.hang ? .25 : 1; s.pv.rotation.z = s.rz + hk * (.03 * Math.sin(t * 2.2 + s.q) + .10 * ring(a, 4, 15) * al + .07 * ring(t - HIT - s.d, 5, 17) * al); s.pv.rotation.x = s.hang ? 0 : .05 * Math.sin(t * 1.9 + s.q * 2) + .06 * ring(t - SMALL[0] - s.d, 6, 18); }
      /* letters on their springs */
      for (const l of G.L) {
        const a = t - 1.735 - l.i * .03, g = M.spring(a, 11, 16), h = t - HIT - l.i * .018, j = h > 0 && h < .28 ? 4 * (h / .28) * (1 - h / .28) : 0, al = l.i % 2 ? 1 : -1; l.m.visible = l.sp.visible = a > 0; if (a <= 0) continue;
        const turn = M.inOut(cl(h / .3)), wb = ring(a, 2.4, 13), w2 = ring(h - .28, 5, 17), sm = ring(t - SMALL[0] - l.i * .025, 5, 17) + ring(t - SMALL[1] - l.i * .025, 5, 17), st = 1 + .16 * ring(a - .05, 7, 20) + .10 * w2 + .05 * sm;
        l.m.position.set(l.p.x + .10 * wb * al + .035 * Math.sin(t * 2.4 + l.i), lerp(-3.4, l.p.y, g) + j - .16 * w2 + .12 * sm + .05 * Math.sin(t * 3 + l.i * 1.1), l.p.z + .25 * wb); l.m.scale.set(1 - (st - 1) * .6, st, 1);
        l.m.rotation.set(-.10 + .12 * wb + .05 * Math.sin(t * 2.1 + l.i), -al * .16 + .10 * Math.sin(t * 1.7 + l.i * 1.4) + .35 * wb * al + turn * 2 * PI, al * .05 + .10 * wb * al + .03 * Math.sin(t * 2.7 + l.i * .8) + .10 * w2 * al + .05 * sm * al);
        _a.set(l.p.x * .84, -4.2, -2.42); _b.set(0, -l.h / 2 + .1, 0).applyEuler(l.m.rotation).add(l.m.position); const d = _b.clone().sub(_a), len = d.length(), th = cl(3.1 / Math.sqrt(Math.max(len, 1)), .4, 1.1); l.sp.position.copy(_a); l.sp.quaternion.setFromUnitVectors(UP, d.normalize()); l.sp.rotateY(.55 * al + .3 * wb); l.sp.scale.set(.62, len, .55 * th);
      }
      for (const { im, L } of G.conf) { L.forEach((p, i) => { const a = t - p.t0; if (a <= 0) { O.position.set(0, -99, 0); O.scale.setScalar(0); } else { fly(p, t, O.position); const e = 1 - Math.exp(-2.2 * a) + a * .35; O.rotation.set(p.f + p.w[0] * e, p.f * 2 + p.w[1] * e, p.w[2] * e * .6); O.scale.setScalar(p.s * smooth(a, 0, .04)); } O.updateMatrix(); im.setMatrixAt(i, O.matrix); }); im.instanceMatrix.needsUpdate = true; }
    }

    /* the picture layers: person hidden until the lid is off, blurred while shooting up, room moves a little with the crane, everything shakes on the hits */
    const $ = (id) => document.getElementById(id);
    function after(t) {
      const b = Math.abs(riseY(t + .008) - riseY(t - .008)), f = b > 6 ? Math.min(9, b * .2) : 0, c = crane(t), on = t >= POP - .012;
      $("personWrap").style.visibility = on ? "visible" : "hidden";
      $("vb").setAttribute("stdDeviation", `0 ${f.toFixed(1)}`); $("clip").style.filter = f && on ? "url(#vblur)" : "none";
      $("room").style.transform = `translateY(${(24 * c).toFixed(2)}px) scale(${(1.035 + .03 * c).toFixed(4)})`;
      const land = HOPS.reduce((s, [a, h, d]) => s + h * ring(t - a - d, 12, 44), 0), q = ring(t - POP, 8, 44), r = ring(t - HIT - .2, 10, 46), z = 1.007 + .02 * E2((t - POP - .07) / .1) + .014 * E2((t - HIT - .07) / .09) + .006 * Math.abs(land);
      $("shake").style.transform = `translate(${(6 * q - 3 * r).toFixed(2)}px,${(5 * land + 12 * q + 7 * r).toFixed(2)}px) scale(${z.toFixed(4)})`;
    }

    return {
      fov: 45, exposure: 1, light: [-6, 10, 15], lightPower: 1.95, fill: .62, wallZ: -9, wallShadow: .2, personShadow: .42, shadowBlur: 5, shadowArea: 14, shadowSize: 2560,
      samples: (t) => (t > 1.67 && t < 1.88 ? 13 : t > .3 && t < 2.1 ? 8 : t > 2.6 && t < 3.0 ? 8 : 5), build, update, after,
    };
  },
});
