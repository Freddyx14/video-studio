/* domino_platforms: a walnut domino track floats in the room, climbing behind the person and coming back round in front. The first
   domino plays this very shot on its face; it tips, the wave runs round the track and speeds up, and at the big hit nine platform
   tiles jump off the end and slam into a wall in front of the person, each one getting a green check at the second hit. A shelf with
   the word in domino tiles drops in behind the head, and a big double domino with the number lands on it last. Original work. */
Stage3D.define("domino_platforms", {
  duration: 3.7,
  room: "plate",
  fonts: [["Anton Tile", "../../../themes/comic/fonts/files/Anton-Regular.ttf"]],
  defaults: { number: "9", word: "PLATFORMS", clip: "1 CLIP", bone: "#F3E4C4", ebony: "#17110E", wood: "#6B3A1E", check: "#17A34A" },
  setup(V, M) {
    const { roundedBox, canvasTex } = Stage3D, T = THREE, PI = Math.PI;
    const { cl, lerp, smooth, ring, hash } = M;

    /* ------------------------------------------------------------------ timing (source seconds) */
    const PEAK = 1.70, HIT = 2.62, MINI = [2.16, 3.07], STEP = .043, FLY = .25, TIP = .2, TOUCH = .52, REACH = 1.5;
    const LAND = [...Array(9)].map((_, i) => PEAK + i * STEP), NINE = 1.99, PIN = (i) => HIT + i * .036;

    /* ------------------------------------------------------------------ the set: a track in a plane that is tilted towards the lens. Local x, z on the plane, y up from it */
    const TILT = 28 * PI / 180, Y0 = -2.72;
    /* fitting it to the shot: the set is scaled and lifted so the tile wall ends above y 1500; the person is shown smaller, face up
       towards FACE (only part of the way: the face finder is noisy from frame to frame), so the wall sits under the chin */
    const FIT = .8, LIFT = 1.3, SC = .76, FACE = [540, 870];
    const placeFor = (h) => { const hx = 540 + .4 * (cl(h.x, 200, 880) - 540), hy = 960 + .45 * (cl(h.y, 500, 1500) - 960);
      return { ox: cl(FACE[0] - SC * hx, 540 - SC * 540 - 110, 540 - SC * 540 + 110), oy: cl(FACE[1] - SC * hy, -200, 300) }; };
    /* x, z, and how high the ramp is there: it climbs behind the person and comes down on the right */
    const TRACK = [[-2.95, 5.0, 0], [-3.4, 3.1, 0], [-4.3, .6, .1], [-4.75, -2.4, .25], [-3.9, -5.9, .5], [0, -7.7, .8], [4.0, -5.9, 1.05], [5.2, -2.6, 1.2], [5.45, .6, 1.0], [4.95, 3.9, .4], [3.2, 6.25, 0], [0, 6.75, 0], [-5.4, 6.6, 0]];
    const path = new T.CatmullRomCurve3(TRACK.map(([x, z, y]) => new T.Vector3(x, y, z)), false, "centripetal"); path.arcLengthDivisions = 900;
    const LEN = path.getLength(), at = (s) => path.getPointAt(cl(s / LEN)), dir = (s) => path.getTangentAt(cl(s / LEN));
    const TW = 1.95, TH = .34;                                             // track width, thickness
    /* where the line of the path meets an x on the front stretch */
    const sAtFront = (x) => { let a = LEN * .72, b = LEN; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (at(m).x > x) a = m; else b = m; } return a; };

    const sP0 = () => sAtFront(3.45) - 1.35, PG = .61;                             // the nine start here, this far apart

    /* ------------------------------------------------------------------ the chain */
    const CL = { h: 3.75, w: 2.2, t: .5 }, SM = { h: 1.95, w: 1.16, t: .42 }, PF = { h: 1.58, w: 1.215, t: .46 };
    const D = [], TB = []; let N = 0;
    const chain = () => {
      const s0 = .62, sP = sP0() - .1, gap = .80, first = 1.75, n = Math.round((sP - s0 - first) / gap), g = (sP - s0 - first) / n;
      D.push({ ...CL, s: s0 }); for (let i = 0; i < n; i++) D.push({ ...SM, s: s0 + first + i * g }); N = D.length;
      /* when each one gets pushed: the wave speeds up */
      const x = (u) => { let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (.5 * m + .5 * m * m < u) a = m; else b = m; } return a; };
      D.forEach((d, i) => (d.T = i ? lerp(TOUCH, REACH, x((i - 1) / (N - 1))) : TIP)); D.push({ T: REACH });
      /* side view, every domino turns about its front lower edge; the one behind leans on the one in front, never through it */
      const rot = (a, b, q) => [a * Math.cos(q) + b * Math.sin(q), -a * Math.sin(q) + b * Math.cos(q)];
      const ok = (i, q, j, f) => { const a = D[i], b = D[j], dx = b.s + b.t / 2 - a.s - a.t / 2, c = rot(-b.t, b.h, f), C = [c[0] + dx, c[1]], al = C[0] * Math.sin(q) + C[1] * Math.cos(q); if (al > 0 && al < a.h && C[0] * Math.cos(q) - C[1] * Math.sin(q) < 0) return false;
        const bb = rot(-b.t, 0, f), F = [a.h * Math.sin(q) - bb[0] - dx, a.h * Math.cos(q) - bb[1]], av = F[0] * Math.sin(f) + F[1] * Math.cos(f), ac = F[0] * Math.cos(f) - F[1] * Math.sin(f); return !(av > 0 && av < b.h && ac > 0 && ac < b.t); };
      const touch = D.slice(0, N).map((d, i) => { if (i === N - 1) return PI / 2; let q = 0; while (q < PI / 2 && ok(i, q, i + 1, 0)) q += .004; return q; });
      const H = 1 / 240, K = Math.ceil(3.8 / H), cur = new Float32Array(N);
      for (let k = 0; k <= K; k++) { const t = k * H; for (let i = N - 1; i >= 0; i--) { const d = D[i], T1 = D[i + 1].T; if (t < d.T) { cur[i] = 0; continue; }
          if (i === N - 1) { const u = (t - d.T) / .17; cur[i] = u < 1 ? PI / 2 * (.35 * u + .65 * u * u) : PI / 2 - .16 * Math.abs(Math.sin((u - 1) * 2.6)) * Math.exp(-(u - 1) * 1.1); continue; }
          if (t < T1) { const u = (t - d.T) / (T1 - d.T); cur[i] = touch[i] * (i ? .55 * u + .45 * u * u : Math.pow(u, 2.1)); continue; }
          let q = Math.max(cur[i], touch[i] * .98); const lim = Math.min(N - 1, i ? i + 1 : 8), good = (a) => { for (let j = i + 1; j <= lim; j++) if (!ok(i, a, j, cur[j])) return false; return true; }, cap = Math.min(cur[i] + .085, PI / 2); while (q < cap && good(q + .003)) q += .003; while (q > .02 && !good(q)) q -= .003; cur[i] = q; }
        TB.push(Float32Array.from(cur)); }
    };
    const lean = (i, t) => { const f = cl(t * 240, 0, TB.length - 1.01), a = f | 0; return lerp(TB[a][i], TB[a + 1][i], f - a); };

    /* ------------------------------------------------------------------ platforms: our own simple drawings, centre 0,0, about 60 wide */
    const p2 = (c, d) => c.fill(new Path2D(d)), ln = (c, d, w, cap = "butt") => { c.lineWidth = w; c.lineCap = cap; c.lineJoin = cap === "round" ? "round" : "miter"; c.stroke(new Path2D(d)); };
    const TT = "M4 -27V12A12 12 0 1 1 -8 0M4 -27C5 -16 12 -10 22 -9";
    const ICON = {
      instagram: (c) => { c.lineWidth = 6.4; c.beginPath(); c.roundRect(-25, -25, 50, 50, 15); c.stroke(); c.beginPath(); c.arc(0, 0, 11.6, 0, 7); c.stroke(); c.beginPath(); c.arc(14.6, -14.6, 4, 0, 7); c.fill(); },
      tiktok: (c) => ln(c, TT, 8.4), youtube: (c) => { const p = new Path2D(); p.roundRect(-32, -22.5, 64, 45, 13); p.addPath(new Path2D("M-7.5 -12.5L14 0L-7.5 12.5Z")); c.fill(p, "evenodd"); },
      x: (c) => { ln(c, "M-25 -25H-11.5L25 25H11.5Z", 5.6, "round"); ln(c, "M22 -26L3.4 -5M-4 5L-23 26", 6); },
      linkedin: (c) => { c.save(); c.translate(-1, -1); c.beginPath(); c.arc(-18.5, -20, 6.6, 0, 7); c.fill(); p2(c, "M-23.6 -9H-13.4V24H-23.6ZM-6.5 -9H3.2V-4.4C5 -7.6 9 -10 14 -10C23.5 -10 26.5 -4 26.5 5V24H16.4V7C16.4 2 15.2 -1 11 -1C6 -1 3.6 2 3.6 8V24H-6.5Z"); c.restore(); },
      facebook: (c) => p2(c, "M-5.5 33V7H-17V-6.5H-5.5V-14C-5.5 -27 2 -33 13.5 -33C18 -33 21.5 -32.6 23 -32.3V-20H15.5C9.5 -20 8.5 -17 8.5 -13V-6.5H22L20 7H8.5V33Z"),
      threads: (c) => ln(c, "M21 -10C18 -22 10 -27.5 0 -27.5C-15 -27.5 -22 -17 -22 0C-22 17 -15 27.5 0 27.5C12 27.5 21 21 21 12C21 2 11 -3.5 1 -3.5C-6.5 -3.5 -11 0.5 -11 5.5C-11 10.5 -6.5 13.5 -1 13.5C7 13.5 11.5 8 11.5 -1C11.5 -10 7.5 -14.5 0 -14.5C-4.5 -14.5 -8 -13 -10 -10", 6.2, "round"),
      pinterest: (c) => { c.save(); c.translate(0, -2); ln(c, "M-13.5 6C-20 -3 -19 -25 2 -26C20 -26.5 24 -9 17 3C11 13 0 12 -3 5", 7.8, "round"); ln(c, "M1.5 -10L-9 31", 8.4, "round"); c.restore(); },
      bluesky: (c) => { c.save(); c.translate(0, 4); c.scale(1.05, 1.05); p2(c, "M0 -5C-4 -13 -15 -25 -24 -28C-30 -30 -31 -25 -30 -18C-29 -9 -28 -2 -18 -1C-13 -0.5 -11 -1 -9 -1.5C-20 0 -27 5 -18 15C-9 25 -3 16 0 7C3 16 9 25 18 15C27 5 20 0 9 -1.5C11 -1 13 -0.5 18 -1C28 -2 29 -9 30 -18C31 -25 30 -30 24 -28C15 -25 4 -13 0 -5Z"); c.restore(); } };
    /* in the order in which the wave meets them; slot = place in the wall (0-4 bottom row from the left, 5-8 upper row from the left) */
    const PLAT = [["bluesky", "#1185FE", 4], ["pinterest", "#E60023", 3], ["threads", "#141212", 2], ["facebook", "#1877F2", 1], ["linkedin", "#0A66C2", 0], ["x", "#141212", 8], ["youtube", "#FF0033", 7], ["tiktok", "#141212", 6], ["instagram", "#D6336C", 5]];

    const G = { P: [], L: [] }, sub = { t: -1, n: 0 };
    let S = null;

    /* cut a drawn shape out of a thick plate: outline of the drawing at sub-pixel accuracy, then extruded with a rounded bevel (crisp at any size) */
    function carve(w, h, draw, { scale = .01, depth = .1, bevel = .03, side = bevel, eps = .12 } = {}) {
      const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.fillStyle = "#000"; x.fillRect(0, 0, w, h); x.fillStyle = x.strokeStyle = "#fff"; draw(x, w, h);
      const d = x.getImageData(0, 0, w, h).data, v = (i, j) => d[(j * w + i) * 4] / 255 - .5, next = new Map(), pt = new Map(), X = (i, j) => { const k = (j * w + i) * 2; if (!pt.has(k)) { const a = v(i, j), b = v(i + 1, j); pt.set(k, [i + a / (a - b), j]); } return k; }, Y = (i, j) => { const k = (j * w + i) * 2 + 1; if (!pt.has(k)) { const a = v(i, j), b = v(i, j + 1); pt.set(k, [i, j + a / (a - b)]); } return k; };
      const CASE = { 1: ["LB"], 2: ["BR"], 3: ["LR"], 4: ["RT"], 5: ["LB", "RT"], 6: ["BT"], 7: ["LT"], 8: ["TL"], 9: ["TB"], 10: ["TL", "BR"], 11: ["TR"], 12: ["RL"], 13: ["RB"], 14: ["BL"] };
      for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const q = (v(i, j) > 0) * 8 + (v(i + 1, j) > 0) * 4 + (v(i + 1, j + 1) > 0) * 2 + (v(i, j + 1) > 0) * 1; if (!q || q === 15) continue; const E = { T: () => X(i, j), B: () => X(i, j + 1), L: () => Y(i, j), R: () => Y(i + 1, j) }; for (const z of CASE[q]) next.set(E[z[0]](), E[z[1]]()); }
      const dp = (P) => { const keep = new Uint8Array(P.length), st = [[0, P.length - 1]]; keep[0] = keep[P.length - 1] = 1; while (st.length) { const [a, b] = st.pop(), [ax, ay] = P[a], dx = P[b][0] - ax, dy = P[b][1] - ay, l = Math.hypot(dx, dy) || 1e-6; let m = 0, k = -1; for (let i = a + 1; i < b; i++) { const e = Math.abs((P[i][0] - ax) * dy - (P[i][1] - ay) * dx) / l; if (e > m) { m = e; k = i; } } if (m > eps) { keep[k] = 1; st.push([a, k], [k, b]); } } return P.filter((_, i) => keep[i]); };
      const outer = [], holes = []; while (next.size) { const s0 = next.keys().next().value, L = []; let k = s0; do { L.push(pt.get(k)); const n = next.get(k); next.delete(k); k = n; } while (k !== s0 && k !== undefined); if (L.length < 8) continue; const m = L.length >> 1, S2 = dp(L.slice(0, m + 1)).slice(0, -1).concat(dp(L.slice(m).concat([L[0]])).slice(0, -1)).map(([a, b]) => new T.Vector2((a + .5 - w / 2) * scale, (h / 2 - b - .5) * scale)); (T.ShapeUtils.area(S2) < 0 ? outer : holes).push(S2); }
      const inside = (p, P) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i].y > p.y !== P[j].y > p.y && p.x < ((P[j].x - P[i].x) * (p.y - P[i].y)) / (P[j].y - P[i].y) + P[i].x) r = !r; return r; }, shapes = outer.map((P) => new T.Shape(P.slice().reverse()));
      for (const H of holes) { let b = -1, ba = 1e9; outer.forEach((P, i) => { const a = -T.ShapeUtils.area(P); if (a < ba && inside(H[0], P)) { b = i; ba = a; } }); if (b >= 0) shapes[b].holes.push(new T.Path(H.slice().reverse())); }
      const g = new T.ExtrudeGeometry(shapes, { depth: Math.max(.001, depth - bevel), bevelThickness: bevel, bevelSize: side, bevelOffset: -side, bevelSegments: 5, curveSegments: 1 });
      /* smooth normals, but keep real corners */
      const p = g.attributes.position, n = g.attributes.normal, n0 = n.array.slice(), M2 = new Map(), key = (i) => `${Math.round(p.getX(i) * 4000)},${Math.round(p.getY(i) * 4000)},${Math.round(p.getZ(i) * 4000)}`; for (let i = 0; i < p.count; i++) { const k = key(i); M2.has(k) ? M2.get(k).push(i) : M2.set(k, [i]); }
      for (const l of M2.values()) for (const i of l) { if (Math.abs(n0[i * 3 + 2]) > .999) continue; let a = 0, b = 0, e = 0; for (const j of l) if (Math.abs(n0[j * 3 + 2]) < .999 && n0[i * 3] * n0[j * 3] + n0[i * 3 + 1] * n0[j * 3 + 1] + n0[i * 3 + 2] * n0[j * 3 + 2] > .72) { a += n0[j * 3]; b += n0[j * 3 + 1]; e += n0[j * 3 + 2]; } const q = Math.hypot(a, b, e) || 1; n.setXYZ(i, a / q, b / q, e / q); } return g;
    }
    /* thick letters: returns the geometry (1 unit = 100 canvas px) and the size of the ink */
    function word3(txt, w, h, sp, depth, bevel, side) {
      const x = document.createElement("canvas").getContext("2d"), F = (q) => `${q}px "Anton Tile"`; x.font = F(200); x.letterSpacing = sp + "px"; const a = x.measureText(txt), iw = a.actualBoundingBoxRight + a.actualBoundingBoxLeft, ih = a.actualBoundingBoxAscent + a.actualBoundingBoxDescent, k = Math.min((w - 16) / iw, (h - 16) / ih);
      const geo = carve(w, h, (c) => { c.font = F(200 * k); c.letterSpacing = sp * k + "px"; c.fillText(txt, w / 2 - (a.actualBoundingBoxRight - a.actualBoundingBoxLeft) / 2 * k, h / 2 + (a.actualBoundingBoxAscent - a.actualBoundingBoxDescent) / 2 * k); }, { depth, bevel, side });
      return { geo, w: iw * k / 100, h: ih * k / 100 };
    }

    function build(s) {
      S = s; if (S.personReceiver) S.personReceiver.material.color.set("#2a1a16"); S.R.shadowMap.type = T.PCFShadowMap; roomEnv(S); chain();
      /* the back picture overlaps the front one by 2 px at the z=0 cut, otherwise a hairline of the room shows through things that cross it */
      const upm = S.cam.updateProjectionMatrix.bind(S.cam); S.cam.updateProjectionMatrix = () => { if (S.cam.near === S.D) S.cam.near = S.D - .018; upm(); };
      const mesh = (g, m, p, cast = true) => { if (m.isMeshStandardMaterial && !m.envMap) m.envMap = G.env; const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o; };
      const set = (G.set = new T.Group()); set.scale.setScalar(FIT); S.scene.add(set); const front = new T.DirectionalLight("#f4f1ff", .8); front.position.set(-5, 9, 18); S.scene.add(front);
      /* soft dark contact patch under everything that stands on the wood */
      const aoT = canvasTex(128, 128, (c) => { c.filter = "blur(11px)"; c.fillStyle = "#000"; c.fillRect(30, 30, 68, 68); }), aoG = new T.PlaneGeometry(1, 1).rotateX(-PI / 2), patch = (w, d, p, o = .75) => { const m = new T.Mesh(aoG, new T.MeshBasicMaterial({ map: aoT, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false })); m.scale.set(w * 1.88, 1, d * 1.88); m.position.y = .008; p.add(m); return m; };
      /* surface detail: fine scratches and fingerprints in the gloss */
      const scuff = canvasTex(512, 512, (c, w, h) => { const d = c.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = lerp(120, 150, hash(i % w, (i / w) | 0)); d.data.set([v, v, v, 255], i * 4); } c.putImageData(d, 0, 0); c.lineWidth = 1;
        for (let i = 0; i < 130; i++) { c.strokeStyle = `rgba(255,255,255,${.02 + .05 * hash(i, 3)})`; c.beginPath(); const x = w * hash(i, 1), y = h * hash(i, 2), a = 6.28 * hash(i, 7), l = 20 + 70 * hash(i, 5); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
        for (let k = 0; k < 4; k++) { c.save(); c.translate(90 + 330 * hash(k, 8), 90 + 330 * hash(k, 9)); c.rotate(hash(k, 4) * 3); c.strokeStyle = "rgba(255,255,255,.2)"; c.lineWidth = 2; for (let r = 4; r < 40; r += 5) { c.beginPath(); c.ellipse(0, 0, r * .7, r, 0, 0, 7); c.stroke(); } c.restore(); } }, false); scuff.wrapS = scuff.wrapT = T.RepeatWrapping;
      const gloss = (o) => new T.MeshPhysicalMaterial(Object.assign({ roughness: .62, roughnessMap: scuff, clearcoat: .7, clearcoatRoughness: .12 }, o));
      const bone = gloss({ color: V.bone }), ebony = gloss({ color: V.ebony, roughness: .42, specularIntensity: .45, clearcoat: .55, clearcoatRoughness: .06 }), ink = new T.MeshPhysicalMaterial({ color: "#0c0908", roughness: .3, specularIntensity: .5, clearcoat: .4, clearcoatRoughness: .1 }), ivory = new T.MeshPhysicalMaterial({ color: "#FFF6E2", roughness: .38, clearcoat: .6, clearcoatRoughness: .15 });
      const brass = new T.MeshStandardMaterial({ color: "#D9A441", metalness: 1, roughness: .24 }), white = new T.MeshPhysicalMaterial({ color: "#fff", roughness: .35, clearcoat: .5, emissive: "#fff", emissiveIntensity: .13 });
      /* rounded box with a flat picture projection (front and back show the whole picture) */
      const slab = (w, h, d, r, s = 4) => { const g = roundedBox(w, h, d, r, s), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g; };
      const rr = (w, h, r) => { const s = new T.Shape(), a = w / 2, e = h / 2; s.moveTo(-a + r, -e); s.lineTo(a - r, -e); s.quadraticCurveTo(a, -e, a, -e + r); s.lineTo(a, e - r); s.quadraticCurveTo(a, e, a - r, e); s.lineTo(-a + r, e); s.quadraticCurveTo(-a, e, -a, e - r); s.lineTo(-a, -e + r); s.quadraticCurveTo(-a, -e, -a + r, -e); return s; };

      /* ---------- walnut ---------- */
      const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
      const wc = [1, 3, 5].map((i) => parseInt(V.wood.slice(i, i + 2), 16));
      const wood = canvasTex(1536, 384, (c, w, h) => { const d = c.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const px = i / w, per = (f, y, o) => lerp(vn(px * f + o, y), vn((px - 1) * f + o, y), smooth(px, .85, 1)), y = j / h * 12 + 2.6 * per(3, j / 110, 0) + .3 * per(12, j / 60, 50), g1 = Math.abs(((y * 2.1) % 1) - .5) * 2, fine = per(26, j / 1.6, 9), pore = per(90, j / 1.1, 90) > .86 ? .8 : 1;
          const k = (.62 + .38 * Math.pow(g1, .7) + .3 * (fine - .5)) * pore, q = (j * w + i) * 4; d.data[q] = cl(wc[0] * k * 1.05, 0, 255); d.data[q + 1] = cl(wc[1] * Math.pow(k, 1.12), 0, 255); d.data[q + 2] = cl(wc[2] * Math.pow(k, 1.2), 0, 255); d.data[q + 3] = 255; } c.putImageData(d, 0, 0); });
      wood.wrapS = wood.wrapT = T.RepeatWrapping; const walnut = new T.MeshPhysicalMaterial({ map: wood, roughness: .5, clearcoat: .85, clearcoatRoughness: .1 });
      /* sweep a rounded-rectangle profile along the path */
      const sweep = (w, h, r, off, yTop, n, mat, cast = true) => { const pr = [], q = 5; [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, k]) => { for (let i = 0; i <= q; i++) { const a = (k + i / q) * PI / 2; pr.push([sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); } }); pr.push(pr[0]);
        let per = 0; const pv = pr.map((p, i) => (i ? (per += Math.hypot(p[0] - pr[i - 1][0], p[1] - pr[i - 1][1])) : 0)), P = [], Nn = [], U = [], I = [], m = pr.length;
        for (let i = 0; i <= n; i++) { const s = i / n * LEN, p = at(s), t = dir(s), hl = Math.hypot(t.x, t.z), sx = -t.z / hl, sz = t.x / hl; pr.forEach((a, k) => { P.push(p.x + sx * (a[0] + off), p.y + yTop - h / 2 + a[1], p.z + sz * (a[0] + off)); Nn.push(sx * a[2], a[3], sz * a[2]); U.push(s / 6.5, pv[k] / per); }); if (i < n) for (let k = 0; k < m - 1; k++) { const a = i * m + k, b = a + 1, c = a + m, e = c + 1; I.push(a, c, b, b, c, e); } }
        for (const [i, f] of [[0, -1], [n, 1]]) { const b = P.length / 3, p = at(i / n * LEN), t = dir(i / n * LEN); P.push(p.x - t.z * off, p.y + yTop - h / 2, p.z + t.x * off); Nn.push(t.x * f, 0, t.z * f); U.push(0, .5); for (let k = 0; k < m; k++) { const a = (i * m + k) * 3; P.push(P[a], P[a + 1], P[a + 2]); Nn.push(t.x * f, 0, t.z * f); U.push(pr[k][0] / 6.5, pr[k][1] / per); if (k) f < 0 ? I.push(b, b + k, b + k + 1) : I.push(b, b + k + 1, b + k); } }
        const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(Nn, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return mesh(g, mat, set, cast); };
      sweep(TW, TH, .1, 0, 0, 420, walnut); for (const o of [-1, 1]) sweep(.05, .03, .012, o * (TW / 2 - .16), .012, 420, brass, false);
      /* the front of the board the set stands on: it runs out towards the lens and hides where the smaller shot ends */
      { const g = roundedBox(14.4, .3, 10.5, .14, 4), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 7.5 + .13, (p.getZ(i) + p.getY(i)) / 2.9);
        const m = new T.MeshPhysicalMaterial({ map: wood, color: "#f2e2d2", roughness: .55, clearcoat: .6, clearcoatRoughness: .16 }); mesh(g, m, set).position.set(0, -TH - .17, 8.9); }

      /* ---------- ordinary dominoes: bone with pips on one side, ebony on the other, brass pin ---------- */
      const PIP = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]]];
      const R = M.rng(12), pats = [[6, 4], [3, 5], [2, 1], [5, 5], [4, 2], [1, 6], [3, 3], [6, 2], [5, 1], [2, 4]], W = 256, Hh = Math.round(W * SM.h / SM.w);
      const face = (a, b) => (c, bump) => { c.fillStyle = bump ? "#fff" : "#fff"; c.fillRect(0, 0, W, Hh); if (!bump) { for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(120,80,30,${.008 * hash(i, a * 7 + b)})`; c.fillRect(W * hash(i, 2 + a), 0, 1 + 5 * hash(i, b), Hh); } const g = c.createRadialGradient(W / 2, Hh / 2, W * .4, W / 2, Hh / 2, Hh * .62); g.addColorStop(0, "rgba(130,80,25,0)"); g.addColorStop(1, "rgba(130,80,25,.26)"); c.fillStyle = g; c.fillRect(0, 0, W, Hh); }
        c.fillStyle = bump ? "#000" : "#1b1310"; c.fillRect(W * .12, Hh / 2 - 4, W * .76, 8); [[a, Hh * .27], [b, Hh * .73]].forEach(([n, y]) => PIP[n].forEach(([x, z]) => { const X = W / 2 + x * W * .25, Y = y + z * W * .23; if (bump) { const g = c.createRadialGradient(X, Y, 5, X, Y, 24); g.addColorStop(0, "#000"); g.addColorStop(.75, "#333"); g.addColorStop(1, "#fff"); c.fillStyle = g; } c.beginPath(); c.arc(X, Y, 23, 0, 7); c.fill(); })); };
      const pm = pats.map(([a, b]) => gloss({ color: V.bone, map: canvasTex(W, Hh, (c) => face(a, b)(c, 0)), bumpMap: canvasTex(W, Hh, (c) => face(a, b)(c, 1), false), bumpScale: 2.2 }));
      const tA = SM.t * .58, tB = SM.t * .46, gA = slab(SM.w, SM.h, tA, .075, 3), gB = slab(SM.w, SM.h, tB, .075, 3), pin = new T.SphereGeometry(.05, 14, 10);
      /* a domino group: origin on the track under the front lower edge, +z = direction of the fall */
      const stand = (d) => { const p = at(d.s), t = dir(d.s), y = new T.Group(), q = new T.Group(); y.position.copy(p).addScaledVector(t, d.t / 2); y.rotation.set(-Math.asin(t.y), Math.atan2(t.x, t.z), 0, "YXZ"); y.add(q); set.add(y); d.q = q; d.ao = patch(d.w * 1.12, d.t * 1.5, y); d.ao.position.z = -d.t / 2; return q; };
      for (let i = 1; i < N; i++) { const d = D[i], q = stand(d), b = new T.Group(); q.add(b); b.position.set(0, d.h / 2, -d.t / 2); b.rotation.y = (R() - .5) * .05; const f = mesh(gA, pm[(i * 3 + ((R() * 3) | 0)) % pm.length], b); f.position.z = -d.t / 2 + tA / 2; f.rotation.y = PI; mesh(gB, ebony, b).position.z = d.t / 2 - tB / 2; const p = mesh(pin, brass, b, false); p.position.z = -d.t / 2; p.scale.z = .5; }

      /* ---------- the clip domino ---------- */
      { const d = D[0], q = stand(d), b = new T.Group(); q.add(b); b.position.set(0, d.h / 2, -d.t / 2); b.rotation.y = PI; G.clip = q;          // b: +z looks back to the lens
        mesh(slab(d.w, d.h, d.t * .62, .12, 5), ebony, b).position.z = d.t * .19; mesh(slab(d.w, d.h, d.t * .42, .12, 5), bone, b).position.z = -d.t * .29;
        const sw = d.w - .3, sh = d.h - 1.12, z = d.t / 2, sy = -d.h / 2 + .16 + sh / 2;
        const fr = rr(sw + .1, sh + .1, .2); fr.holes.push(rr(sw, sh, .16)); mesh(new T.ExtrudeGeometry(fr, { depth: .04, bevelSize: .02, bevelThickness: .02, bevelSegments: 3, curveSegments: 10 }), ivory, b).position.set(0, sy, z);
        const g = new T.ShapeGeometry(rr(sw, sh, .16), 12), p = g.attributes.position, u = g.attributes.uv, A = sw / sh, kx = Math.min(1, A / .5625), ky = Math.min(1, .5625 / A); for (let i = 0; i < p.count; i++) u.setXY(i, .5 + (p.getX(i) / sw) * kx, cl(.5 - (1 - ky) * .12 + (p.getY(i) / sh) * ky, 0, 1));
        const sc = new T.MeshPhysicalMaterial({ color: "#000", emissive: "#fff", emissiveMap: S.footage.tex, emissiveIntensity: .95, roughness: .12, clearcoat: .6, clearcoatRoughness: .05 }); sc.envMapIntensity = .35; mesh(g, sc, b).position.set(0, sy, z + .012);
        const tri = carve(300, 300, (c) => { c.lineJoin = "round"; c.lineWidth = 50; c.beginPath(); c.moveTo(95, 70); c.lineTo(235, 150); c.lineTo(95, 230); c.closePath(); c.fill(); c.stroke(); }, { scale: .0021, depth: .1, bevel: .03 }); mesh(tri, ivory, b).position.set(.03, sy, z + .06);
        const cap = word3(V.clip, 640, 240, 6, .10, .05, .10), k = Math.min((sw - .02) / cap.w, .66 / cap.h), m = mesh(cap.geo, ivory, b); m.scale.set(k, k, 1); m.position.set(0, d.h / 2 - .47, z); }

      /* ---------- nine platform tiles ---------- */
      { const pf = slab(PF.w, PF.h, PF.t * .64, .13, 6), pb = slab(PF.w, PF.h, PF.t * .42, .13, 6), px = 460, IX = 22, IY = 26, IS = 4.95, sideG = rr(PF.w - .16, PF.h - .16, .12); sideG.holes.push(rr(PF.w - .21, PF.h - .21, .1));
        const rim = new T.ExtrudeGeometry(sideG, { depth: .012, bevelSize: .006, bevelThickness: .006, bevelSegments: 2, curveSegments: 8 });
        const lathe = (a) => new T.LatheGeometry(a.map((q) => new T.Vector2(...q)), 48).rotateX(PI / 2), cGeo = lathe([[.305, 0], [.305, .07], [.29, .1], [.26, .11], [0, .11]]), rGeo = lathe([[.36, 0], [.36, .11], [.34, .135], [.31, .135], [.29, .115], [.29, 0]]);
        const tick = carve(300, 300, (c) => { c.lineWidth = 52; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(72, 158); c.lineTo(126, 212); c.lineTo(230, 98); c.stroke(); }, { scale: .0017, depth: .05, bevel: .016 }), green = new T.MeshPhysicalMaterial({ color: V.check, roughness: .3, clearcoat: 1, clearcoatRoughness: .05 });
        PLAT.forEach(([name, col, slot], i) => {
          const o = new T.Group(), e = new T.Group(); set.add(o); o.add(e); const dark = new T.Color(col).getHSL({}).l < .12;
          const tex = canvasTex(px, Math.round(px * PF.h / PF.w), (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h);
            if (name === "instagram") { const g = c.createRadialGradient(w * .28, h * 1.04, 10, w * .28, h * 1.04, h * 1.12); g.addColorStop(0, "#FFD35C"); g.addColorStop(.25, "#FB8B2D"); g.addColorStop(.5, "#E53761"); g.addColorStop(.75, "#B52BB0"); g.addColorStop(1, "#5B4BD6"); c.fillStyle = g; c.fillRect(0, 0, w, h); }
            if (name === "tiktok") { c.translate(w / 2 - IX, h / 2 - IY); c.scale(IS, IS); for (const [q, x] of [["#25F4EE", -2.6], ["#FE2C55", 2.6]]) { c.save(); c.translate(x, x * .8); c.strokeStyle = q; ln(c, TT, 9.4); c.restore(); } } });
          mesh(pf, gloss({ color: "#fff", map: tex, roughness: .5, clearcoat: 1, clearcoatRoughness: .07 }), e).position.z = PF.t * .18; mesh(pb, bone, e).position.z = -PF.t * .29;
          mesh(rim, dark ? brass : ivory, e, false).position.z = PF.t / 2 - .004;
          const ic = carve(px * 2, px * 2, (c, w, h) => { c.translate(w / 2 - 2 * IX, h / 2 - 2 * IY); c.scale(2 * IS, 2 * IS); ICON[name](c); }, { scale: PF.w / px / 2, depth: .085, bevel: .028, eps: .2 }); mesh(ic, white, e).position.z = PF.t / 2 - .005;
          const pn = new T.Group(); e.add(pn); mesh(cGeo, green, pn); mesh(rGeo, brass, pn); mesh(tick, white, pn).position.z = .11;
          G.P.push({ o, e, pn, i, slot, ao: patch(PF.w * 1.15, PF.t * 1.6, set) });
        }); }

      /* ---------- the hanging shelf with the word ---------- */
      const sh2 = (G.shelf = new T.Group()); S.scene.add(sh2); const zW = -1.7, u2 = S.sizeAt(zW) / 100, n = [...V.word].length, pit = Math.min(130, 870 / (n + 1.8)), hT = Math.min(172, pit * 2.15), th = .5, full = (n + 1.8) * pit, x0 = -full / 2 * u2, NW = 1.45 * pit;
      sh2.position.copy(S.at(508, 440, zW)); G.shelfY = sh2.position.y; const brd = roundedBox((full + 40) * u2, .3, 1.15, .1, 4); { const p = brd.attributes.position, u = brd.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 7, (p.getZ(i) + p.getY(i)) / 3); } mesh(brd, walnut, sh2).position.y = -.15;
      for (const x of [-1, 1]) { mesh(new T.CylinderGeometry(.045, .045, 14, 16), brass, sh2).position.set(x * (full / 2 + 6) * u2, 7 - .4, 0); mesh(new T.SphereGeometry(.12, 20, 14), brass, sh2).position.set(x * (full / 2 + 6) * u2, -.36, 0); }
      const tg = [slab(pit * u2 * .955, hT * u2, th * .62, .09, 5), slab(pit * u2 * .955, hT * u2, th * .42, .09, 5)];
      [...V.word].forEach((ch, i) => { const o = new T.Group(); sh2.add(o); const x = x0 + (1.8 + i + .5) * pit * u2; mesh(tg[0], ebony, o).position.set(0, hT * u2 / 2, th * .19); mesh(tg[1], bone, o).position.set(0, hT * u2 / 2, -th * .29);
        const w = word3(ch, 520, 840, 0, .17, .075, .16), gw = pit * u2 * .80, gh = hT * u2 * .80, m = mesh(w.geo, ivory, o); m.scale.set(Math.min(gw / w.w, (gh / w.h) * 1.25), gh / w.h, 1); m.position.set(0, hT * u2 / 2, th / 2); G.L.push({ o, x, i }); });
      /* double domino: the number on one half, the same number in pips on the other */
      { const o = (G.nine = new T.Group()), w = NW * .96 * u2, h = hT * u2, t = .62, c = new T.Group(); sh2.add(o); G.nineY = 0; G.nineX = x0 + NW / 2 * u2; o.add(c); c.position.y = h / 2; mesh(slab(w, h, t * .62, .13, 6), bone, c).position.z = t * .19; mesh(slab(w, h, t * .42, .13, 6), ebony, c).position.z = -t * .29;
        const q = word3(V.number, 700, 700, 0, .20, .085, .17), m = mesh(q.geo, ink, c), k = h * .80 / q.h; m.scale.set(Math.min(k * 1.15, w * .78 / q.w), k, 1); m.position.set(0, 0, t / 2);
        for (const y of [-1, 1]) { const d = mesh(new T.SphereGeometry(.07, 20, 14), brass, c); d.scale.z = .4; d.position.set(0, y * h * .45, t / 2); } }
    }

    /* reflections: bright window with bars, pale ceiling, dark floor and a dark doorway, so lacquer and brass have something to show */
    function roomEnv(S) {
      const e = new T.Scene(), tx = canvasTex(16, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); [[0, "#c9d3e6"], [.32, "#3d5683"], [.47, "#1d335c"], [.54, "#14203a"], [.7, "#0f1626"], [1, "#0a0e18"]].forEach((s) => g.addColorStop(...s)); x.fillStyle = g; x.fillRect(0, 0, w, h); });
      e.add(new T.Mesh(new T.SphereGeometry(60, 48, 32), new T.MeshBasicMaterial({ map: tx, side: T.BackSide })));
      const b = (w, h, p, v) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v * .985, v * .95), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); e.add(m); return m; };
      const win = (w, h, p, v, nx, ny) => { b(w + 3, h + 3, p.map((q) => q * 1.01), .05); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const m = b(w / nx - .9, h / ny - .9, p, v); m.translateX(((i + .5) / nx - .5) * w); m.translateY(((j + .5) / ny - .5) * h); m.translateZ(.3); } };
      win(19, 22, [-26, 22, 22], 5.5, 2, 2); win(8, 26, [34, 10, 14], 3.4, 1, 3); b(24, 30, [16, 8, 40], .05); b(8, 40, [-41, -3, 6], .04); b(50, 5, [0, 40, 12], 3); b(40, 3, [0, -20, 36], 1.1); b(60, 26, [0, 6, -46], .12); { const g = new T.Mesh(new T.PlaneGeometry(6, 40), new T.MeshBasicMaterial({ color: new T.Color(1.6, 1.1, .45), side: T.DoubleSide })); g.position.set(-6, 4, -44); g.lookAt(0, 0, 0); e.add(g); }
      const cr = new T.WebGLCubeRenderTarget(512, { type: T.HalfFloatType }), cc = new T.CubeCamera(.5, 100, cr), tm = S.R.toneMapping; S.R.toneMapping = T.NoToneMapping; cc.update(S.R, e); S.R.toneMapping = tm;
      G.env = new T.PMREMGenerator(S.R).fromCubemap(cr.texture).texture;   // set on every lit material: the stage puts this frame's room into scene.environment
    }

    /* ------------------------------------------------------------------ the nine: standing in the row, jump, slam into a wall of tiles */
    const _q0 = new T.Quaternion(), _q1 = new T.Quaternion(), _q2 = new T.Quaternion(), _e = new T.Euler(), AX = new T.Vector3(1, 0, 0), AY = new T.Vector3(0, 1, 0);
    const BACK = -TILT + .07, PITCH = 1.27, ZW = 6.95;                                     // tiles stand almost upright in the room
    const SLOT = [-2, -1, 0, 1, 2].map((x) => [x * PITCH, 0]).concat([-2.48, -1.49, 1.49, 2.48].map((x) => [x * PITCH, 1]));
    const bob = (x) => (x <= 0 ? 0 : Math.abs(Math.sin(x * 15)) * Math.exp(-x * 9));       // little hops after a landing
    function tile(p, t) {
      const L = LAND[p.i], s = sP0() + p.i * PG, a = at(s), d = dir(s), [sx, row] = SLOT[p.slot], x = t - L, u = cl((t - (L - FLY)) / FLY), up = PF.h * (row + .5) + row * .012;
      const c = Math.cos(BACK), n = Math.sin(BACK), hits = LAND.reduce((q, l, j) => q + (j > p.i ? ring(t - l, 11, 30) * (Math.abs(SLOT[PLAT[j][2]][0] - sx) < 1.6 ? 1 : .35) : 0), 0), sg = p.i % 2 ? 1 : -1;
      const w2 = ring(t - PIN(p.i), 10, 26), mi = MINI.reduce((q, m) => q + bob(t - m - .02 * (sx / PITCH + 2)), 0), hop = .24 * bob(x) + .06 * Math.max(0, hits) + .10 * mi;
      const sq = x > 0 ? .20 * Math.exp(-x * 16) * Math.cos(x * 34) + .03 * Math.max(0, hits) : 0, y1 = up + hop * (row ? 1.2 : 1), P1 = new T.Vector3(sx, y1 * c, ZW + y1 * n);
      if (x > 0) _e.set(BACK + .10 * ring(x, 7, 22) + .012 * Math.sin(t * 2.2 + p.i) - .09 * w2, .10 * ring(x, 6, 19) * sg + .035 * Math.sin(t * 1.7 + p.i * 1.4), .05 * ring(x, 7, 24) * sg + .025 * hits * sg); else _e.set(BACK, .035 * Math.sin(t * 1.7 + p.i * 1.4), 0);
      _q1.setFromEuler(_e); if (u >= 1) return { p: P1, q: _q1.clone(), sq, yaw: 0, up: 1, h: row ? 9 : hop };
      _q0.setFromAxisAngle(AY, Math.atan2(d.x, d.z)); if (u <= 0) return { p: new T.Vector3(a.x, PF.h / 2, a.z), q: _q0.clone(), sq: 0, yaw: Math.atan2(d.x, d.z), h: 0 };
      const k = u * u * (3 - 2 * u), arc = 4 * u * (1 - u), q = _q0.clone().slerp(_q1, smooth(u, .0, .5)); q.premultiply(_q2.setFromAxisAngle(AX, .5 * Math.sin(PI * Math.pow(u, .8)) * (1 - .25 * u)));
      return { p: new T.Vector3(lerp(a.x, P1.x, k), lerp(PF.h / 2, P1.y, k) + arc * (row ? .9 : 1.25), lerp(a.z, P1.z, k) + arc * 2.3), q, sq: -.12 * arc, yaw: (1 - k) * Math.atan2(d.x, d.z), h: arc * 1.5 };
    }

    function update(t, S) {
      { const q = placeFor(S.head); S.movePerson(540, 960, 0, q.ox + 1080 * SC / 2 - 540, q.oy + 1920 * SC / 2 - 960, SC); }
      const n = Math.max(1, Math.round(S.opts.samples(S.t))), k = (sub.n = sub.t === S.t ? sub.n + 1 : 0, sub.t = S.t, sub.n % n), ja = n > 1 ? (k * 2.4) % 6.2832 : 0, jr = n > 1 ? Math.sqrt((k + .5) / n) : 0;
      S.key.position.set(S.opts.light[0] + Math.cos(ja) * jr * 1.1, S.opts.light[1] + Math.sin(ja) * jr * 1.1, S.opts.light[2]);        // every time sample also moves the lamp a little: soft shadows
      /* the track floats, and takes every blow */
      const blow = ring(t - PEAK, 8, 24) + LAND.reduce((a, l, i) => a + (i ? .3 * ring(t - l, 9, 26) : 0), 0) + .5 * ring(t - HIT, 7, 22) + .25 * ring(t - 3.07, 8, 22);
      G.set.position.set(.03 * Math.sin(t * 1.3), Y0 + LIFT + .04 * Math.sin(t * 1.7 + 1) - .10 * blow, 0); G.set.rotation.set(TILT + .006 * Math.sin(t * 1.5) + .008 * blow, .01 * Math.sin(t * 1.1), .008 * Math.sin(t * 1.2) + .004 * blow);
      /* chain */
      for (let i = 1; i < N; i++) { const a = lean(i, t); D[i].ao.scale.z = D[i].t * 2.8 * (1 + 1.6 * a); D[i].ao.position.z = -D[i].t / 2 + .55 * a; D[i].q.rotation.x = a * .985 - .03 * Math.max(0, ring(t - PEAK - .006 * (N - i), 6, 24)) - .02 * Math.max(0, ring(t - HIT - .004 * (N - i), 6, 24)); }
      G.clip.rotation.x = lean(0, t) + .055 * Math.sin(t * 24 + .6) * (1 - smooth(t, .1, .22)) - .05 * Math.max(0, ring(t - PEAK, 6, 20)) - .03 * Math.max(0, ring(t - HIT, 6, 20));
      /* nine tiles and their pins */
      for (const p of G.P) { const c = tile(p, t), s = c.sq; p.o.position.copy(c.p); p.o.quaternion.copy(c.q); p.ao.position.set(c.p.x, .009, c.up ? ZW : c.p.z); p.ao.rotation.y = c.yaw; p.ao.material.opacity = .75 * Math.exp(-Math.max(0, c.h) * 2.2); p.e.scale.set(1 + s * .55, 1 - s, 1 + s * .5); p.e.position.y = -s * PF.h / 2;
        const x = t - PIN(p.i), u = cl((x + .1) / .1); p.pn.visible = u > 0; const hit = x > 0 ? 1 + .22 * ring(x, 11, 30) : lerp(1.35, 1, u); p.pn.position.set(PF.w / 2 - .19, -PF.h / 2 + .24, PF.t / 2 - .02 + 3.6 * Math.pow(1 - u, 1.4)); p.pn.scale.set(hit, hit, x > 0 ? 1 - .4 * ring(x, 12, 30) : 1); p.pn.rotation.z = -.16 + .9 * (1 - u) + .18 * ring(x, 8, 24); }
      /* shelf: drops on its rods, jerks, the letters hop, the big double domino comes down last */
      const u = cl((t - (PEAK - .275)) / .26), sw = .9 * ring(t - PEAK - .02, 2.4, 10) + .5 * ring(t - NINE, 3, 12) + .3 * ring(t - HIT, 3, 12); G.shelf.visible = t > PEAK - .275;
      G.shelf.position.y = G.shelfY + 7.4 * (1 - Math.pow(u, 1.4)) - .34 * ring(t - PEAK, 6.5, 20) - .12 * ring(t - NINE, 8, 24) - .05 * ring(t - HIT, 8, 24); G.shelf.rotation.set(.05 * sw + .012 * Math.sin(t * 1.9), .02 * Math.sin(t * 1.3), .012 * sw + .005 * Math.sin(t * 1.4));
      for (const l of G.L) { const a = t - PEAK - .02 - l.i * .02, h = .95 * bob(a * .62) + .28 * bob((t - NINE - .02 * Math.abs(l.i - 4)) * .9) + MINI.reduce((q, m) => q + .16 * bob(t - m - l.i * .022), 0) + .2 * bob(t - HIT - l.i * .025), sg = l.i % 2 ? 1 : -1;
        l.o.position.set(l.x, h, .05 * ((l.i % 3) - 1)); l.o.rotation.set(.03 * ring(a, 4, 18), .05 * Math.sin(t * 1.8 + l.i * 1.1) + .16 * ring(a, 4, 15) * sg, .07 * ring(a, 5, 17) * sg); }
      { const x = t - NINE, v = (t - PEAK) / (NINE - PEAK), s = x > 0 ? .13 * Math.exp(-x * 14) * Math.cos(x * 32) : 0, fly = v > 0 && v < 1;
        G.nine.position.set(G.nineX, G.nineY + (fly ? 6.8 * v * (1 - v) : .22 * bob(x)) + .1 * MINI.reduce((q, m) => q + bob(t - m), 0) + .16 * bob(t - HIT - .04), .05); G.nine.rotation.set(0, .05 * Math.sin(t * 1.6) + .12 * ring(x, 5, 16), (fly ? .16 * Math.sin(v * PI * 2) : 0) + .06 * ring(x, 5, 20)); G.nine.scale.set(1 + s * .5, 1 - s, 1 + s * .5); }
    }

    /* the picture takes the first and the last blow (and a small one at the second hit): a quick punch-in and a vertical jolt */
    const e3 = (x) => 1 - Math.pow(1 - cl(x), 3), e2 = (x) => 1 - Math.pow(1 - cl(x), 2), e2io = (x) => { x = cl(x); return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
    function shake(t) {
      let sc = 1, y = 0;
      for (const [t0, a] of [[PEAK, 1], [LAND[8], .8], [HIT, .45]]) {
        const top = 1 + .032 * a; if (t >= t0) sc = t < t0 + .08 ? lerp(1, top, e3((t - t0) / .05)) : lerp(top, 1, e2io((t - t0 - .08) / .22));
        for (const [s0, d, f, to] of [[t0 + .005, .04, 0, 13 * a], [t0 + .05, .06, 13 * a, -8 * a], [t0 + .11, .06, -8 * a, 4 * a], [t0 + .17, .07, 4 * a, 0]]) if (t >= s0) y = lerp(f, to, e2((t - s0) / d));
      }
      return { sc, y };
    }
    /* the room around the smaller shot: this frame's room, mirrored outward and softened, under the sharp shot */
    let ext = null, sharp = null;
    function drawRoom(S, ox, oy) {
      const pl = S.IN.plate; if (!pl) return;
      const c = document.getElementById("room").getContext("2d"), w = 1080 * SC, h = 1920 * SC;
      if (!ext) { ext = document.createElement("canvas"); sharp = document.createElement("canvas"); for (const e of [ext, sharp]) { e.width = 1080; e.height = 1920; } }
      const x = ext.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.filter = "none"; x.fillStyle = "#cfcac2"; x.fillRect(0, 0, 1080, 1920); x.filter = "blur(9px) brightness(.95)";
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { x.setTransform(i ? -1 : 1, 0, 0, j ? -1 : 1, ox + i * w + (i ? w : 0), oy + j * h + (j ? h : 0)); x.drawImage(pl, 0, 0, w, h); }
      x.setTransform(1, 0, 0, 1, 0, 0); x.filter = "none";
      const s = sharp.getContext("2d"), F = 46; s.globalCompositeOperation = "source-over"; s.clearRect(0, 0, 1080, 1920); s.drawImage(pl, ox, oy, w, h); s.globalCompositeOperation = "destination-in";
      const gx = s.createLinearGradient(ox, 0, ox + w, 0); gx.addColorStop(0, "#0000"); gx.addColorStop(F / w, "#000"); gx.addColorStop(1 - F / w, "#000"); gx.addColorStop(1, "#0000"); s.fillStyle = gx; s.fillRect(0, 0, 1080, 1920);
      const gy = s.createLinearGradient(0, oy, 0, oy + h); gy.addColorStop(0, "#0000"); gy.addColorStop(F / h, "#000"); gy.addColorStop(1 - F / h, "#000"); gy.addColorStop(1, "#0000"); s.fillStyle = gy; s.fillRect(0, 0, 1080, 1920);
      s.globalCompositeOperation = "source-over"; c.clearRect(0, 0, 1080, 1920); c.drawImage(ext, 0, 0); c.drawImage(sharp, 0, 0);
    }
    return {
      fov: 45, exposure: 1, light: [-9, 17, 4], lightPower: 2.3, fill: .26, shutter: .3,
      wallZ: -8.6, wallShadow: .3, personShadow: .42, shadowBlur: 4, shadowArea: 13, shadowSize: 3072,
      samples: (t) => (t < .3 ? 4 : t < 1.4 ? 6 : t < 2.2 ? 8 : t > 2.58 && t < 3.0 ? 6 : 4),
      build, update,
      after(t, S) { const q = placeFor(S.head); drawRoom(S, q.ox, q.oy); const k = shake(t); document.getElementById("shake").style.transform = `translate(0px,${k.y.toFixed(2)}px) scale(${k.sc.toFixed(5)})`; },
    };
  },
});
