/* voice_wall: the room behind the person turns into a kinetic wall of soft-touch blocks on actuators. Rings of motion leave the
   mouth and run through the wall like a voice meter, the wall inhales, and on the big hit the first words punch out in relief
   (block letters with real cut, rounded corner pieces). Pulses from the mouth knock the letters on the small hits, and on the
   second hit every block flips over to the other colour and the answer word stands out of the wall. Original work.

   NOTE: the effect function only receives the picture, not the sound. The "voice" is a made-up, speech-like envelope in t
   (syllables, stresses, breaths, built from M.rng): the wall moves like a voice meter but it does not hear the person. */
Stage3D.define("voice_wall", {
  duration: 3.7,
  room: "plate",
  /* the person is shown smaller once the wall is up: the side edges of the picture are feathered so no straight cut shows */
  css: "#person{-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 120px,#000 960px,transparent 1080px);mask-image:linear-gradient(90deg,transparent 0,#000 120px,#000 960px,transparent 1080px)}",
  fonts: [["Archivo Black", "../../../themes/lifestyle/fonts/files/ArchivoBlack-Regular.ttf"]],
  defaults: { line1: "SAY", line2: "IT", line3: "LOUD", wall: "#F3E6CF", side: "#C8553D", letter: "#0F5C5C", spark: "#F6B02C" },
  setup(V, M) {
    const T = THREE, { roundedBox } = Stage3D, { cl, lerp, smooth, hash } = M, PI = Math.PI;
    const W = 1080, H = 1920, P = 29, DEPTH = 140, GAP = 1.5, ZW = -4.2;       // block pitch (px on screen), letter relief (px), wall depth (units)
    /* timing: the inhale, words out (big hit), a pulse reaches the letters (small hit), the flip to the answer (second hit), a last tick (small hit) */
    const SUCK = 1.47, HIT = 1.70, PULSE = 1.98, SWAP = 2.72, TICK = 2.89;
    const sm = (a, b, x) => smooth(x, a, b);

    /* ---------- a speech-like envelope (not the real voice): syllables with stresses and two breaths, in 5 bands, 30 per second ---------- */
    const FPS = 30, NF = 120, bands = { all: new Float32Array(NF), low: new Float32Array(NF), mid: new Float32Array(NF), high: new Float32Array(NF), air: new Float32Array(NF) };
    { const r = M.rng(31); let t = -.25; const syl = [];
      while (t < 4) { const d = .11 + .15 * r(), stress = r() < .3 ? 1 : .45 + .35 * r(); syl.push([t, d, stress, r()]); t += d + .03 + .05 * r(); if (r() < .12) t += .22 + .2 * r(); }
      for (let k = 0; k < NF; k++) { const x = k / FPS; let a = 0, lo = 0, mi = 0, hi = 0, ai = 0;
        for (const [s, d, st, c] of syl) { const u = (x - s) / d; if (u < -.3 || u > 1.6) continue; const env = u < 0 ? 0 : u < .25 ? u / .25 : Math.exp(-(u - .25) * 2.2), burst = Math.exp(-Math.pow(u / .14, 2));
          a += st * env; lo += st * env * (.6 + .4 * c); mi += st * env * (.3 + .7 * (1 - c)); hi += st * (.4 * env + .8 * burst * c); ai += .8 * burst * (1 - c) + .1 * env; }
        bands.all[k] = cl(a); bands.low[k] = cl(lo); bands.mid[k] = cl(mi); bands.high[k] = cl(hi); bands.air[k] = cl(ai); } }
    /* the envelope as a travelling wave: each syllable starts a damped spring that runs outward from the mouth */
    const RATE = 240, LEN = RATE * 4 + 2;
    const conv = (b, freq, tau, rise) => { const o = new Float32Array(LEN);
      for (let n = 0; n < LEN; n++) { let v = 0; for (let k = 0; k < NF; k++) { if (b[k] < .01) continue; const x = n / RATE - k / FPS; if (x <= 0) break; v += b[k] * Math.exp(-x / tau) * (1 - Math.exp(-x / rise)) * Math.cos(2 * PI * freq * x); } o[n] = v; }
      let m = 0; for (const v of o) m = Math.max(m, Math.abs(v)); if (m) for (let n = 0; n < LEN; n++) o[n] /= m; return o; };
    const S_low = conv(bands.low.map((v, i) => .4 * v + .6 * bands.all[i]), 2.3, .55, .03), S_mid = conv(bands.mid, 4.2, .20, .02), S_high = conv(bands.high.map((v, i) => .6 * v + .4 * bands.air[i]), 6.5, .12, .012);
    const at = (a, t) => { if (t <= 0) return 0; const x = Math.min(LEN - 2, t * RATE), i = x | 0; return a[i] + (a[i + 1] - a[i]) * (x - i); };

    /* ---------- letters designed on the block grid. m: blocks of the letter, r: rounded outer corners [x, y, radius],
       l: straight cuts [x0, y0, x1, y1, columns, rows]; a cut block is a real, smaller casting ---------- */
    const rep = (s, n) => Array(n).fill(s);
    const GL = {
      wide: {
        S: { m: [...rep("########", 2), "###  ###", "###     ", ...rep("########", 3), "     ###", "###  ###", ...rep("########", 2)], r: [[0, 0, 3], [8, 0, 3], [8, 11, 3], [0, 11, 3], [0, 7, 3], [8, 4, 3], [8, 3, 1], [0, 8, 1]] },
        A: { m: [...rep("#########", 3), ...rep("###   ###", 2), ...rep("#########", 3), ...rep("###   ###", 3)], l: [[0, 5, 3, 0, 0, 3, 0, 5], [6, 0, 9, 5, 6, 9, 0, 5]], r: [[0, 11, 1], [3, 11, 1], [6, 11, 1], [9, 11, 1]] },
        Y: { m: [...rep("###   ###", 3), "#### ####", ...rep("#########", 3), ...rep("   ###   ", 4)], l: [[3, 7, 0, 3, 0, 3, 3, 7], [9, 3, 6, 7, 6, 9, 3, 7], [3, 3, 4, 4, 3, 4, 3, 4], [5, 4, 6, 3, 5, 6, 3, 4]], r: [[0, 0, 1], [3, 0, 1], [6, 0, 1], [9, 0, 1], [3, 11, 1], [6, 11, 1]] },
        I: { m: rep("###", 11), r: [[0, 0, 1], [3, 0, 1], [0, 11, 1], [3, 11, 1]] },
        T: { m: [...rep("#######", 3), ...rep("  ###  ", 8)], r: [[0, 0, 1], [7, 0, 1], [0, 3, 1], [7, 3, 1], [2, 11, 1], [5, 11, 1]] } },
      tall: {
        L: { m: [...rep("##    ", 12), ...rep("######", 2)], r: [[0, 0, 1], [2, 0, 1], [0, 14, 1], [6, 12, 1], [6, 14, 1]] },
        U: { m: [...rep("##  ##", 12), ...rep("######", 2)], r: [[0, 0, 1], [2, 0, 1], [4, 0, 1], [6, 0, 1], [6, 14, 3], [0, 14, 3]] },
        D: { m: [...rep("######", 2), ...rep("##  ##", 10), ...rep("######", 2)], r: [[0, 0, 1], [6, 0, 3], [6, 14, 3], [0, 14, 1]] },
        O: { m: [...rep("######", 2), ...rep("##  ##", 10), ...rep("######", 2)], r: [[0, 0, 3], [6, 0, 3], [6, 14, 3], [0, 14, 3]] },
        N: { m: rep("#######", 14), l: [[2, .5, 5, 8.5, 2, 5, 0, 14], [5, 13.5, 2, 5.5, 2, 5, 0, 14]], r: [[0, 0, 1], [7, 0, 1], [0, 14, 1], [2, 14, 1], [5, 0, 1], [7, 14, 1]] },
        E: { m: [...rep("######", 2), ...rep("##    ", 4), ...rep("##### ", 2), ...rep("##    ", 4), ...rep("######", 2)], r: [[0, 0, 1], [6, 0, 1], [6, 2, 1], [5, 6, 1], [5, 8, 1], [6, 12, 1], [6, 14, 1], [0, 14, 1]] } } };
    const clipHalf = (P0, ax, ay, bx2, by2) => { const s = (p) => (bx2 - ax) * (p[1] - ay) - (by2 - ay) * (p[0] - ax), o = [];
      P0.forEach((p, i) => { const q = P0[(i + 1) % P0.length], u = s(p), v = s(q); if (u >= 0) o.push(p); if (u * v < 0) { const k = u / (u - v); o.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } }); return o; };
    const areaOf = (a) => Math.abs(a.reduce((s, p, i) => { const q = a[(i + 1) % a.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
    function cell(g, c, r) {                       // null (empty), true (whole block) or the outline of a cut block
      const row = g.m[r]; if (!row || row[c] !== "#") return null;
      let a = [[c, r], [c + 1, r], [c + 1, r + 1], [c, r + 1]];
      for (const [x, y, R0] of g.r || []) {
        const has = (i, j) => g.m[j] && g.m[j][i] === "#", sx = has(x, y) || has(x, y - 1) ? 1 : -1, sy = has(x, y) || has(x - 1, y) ? 1 : -1;
        const ci = sx > 0 ? c - x : x - 1 - c, cj = sy > 0 ? r - y : y - 1 - r; if (ci < 0 || cj < 0 || ci >= R0 || cj >= R0) continue;
        const ox = x + sx * R0, oy = y + sy * R0, n = R0 * 7;
        for (let k = 0; k < n; k++) { const u = (k / n) * PI / 2, v = ((k + 1) / n) * PI / 2, A1 = [ox - sx * R0 * Math.cos(u), oy - sy * R0 * Math.sin(u)], B1 = [ox - sx * R0 * Math.cos(v), oy - sy * R0 * Math.sin(v)];
          a = sx * sy > 0 ? clipHalf(a, ...A1, ...B1) : clipHalf(a, ...B1, ...A1); if (a.length < 3) return null; } }
      for (const [x0, y0, x1, y1, c0, c1, r0, r1] of g.l || []) if (c >= c0 && c < c1 && r >= r0 && r < r1) { a = clipHalf(a, x0, y0, x1, y1); if (a.length < 3) return null; }
      const s = areaOf(a); if (s < .05) return null; return s > .995 ? true : a.map((p) => [p[0] - c - .5, .5 - (p[1] - r)]);
    }
    /* word box: 28 columns from x 134, first row at y 250 */
    const LEFT = 134, TOP = 250, COL0 = -6, ROW0 = -10, NX = 50, NY = 80, N = NX * NY;
    const w1 = new Float32Array(N), w2 = new Float32Array(N), cuts = [];
    const idx = (c, r) => (r - ROW0) * NX + (c - COL0);
    function put(dst, text, set, col, row, cols, rows, right) {
      text = String(text).toUpperCase().replace(/\s/g, ""); const g = GL[set];
      if (text && [...text].every((c) => g[c])) { const wd = [...text].reduce((s, c) => s + g[c].m[0].length + 1, -1);
        if (wd <= cols) { let x = right ? col + cols - wd : col + ((cols - wd) >> 1);
          for (const c of text) { for (let r = 0; r < g[c].m.length; r++) for (let i = 0; i < g[c].m[0].length; i++) { const q = cell(g[c], i, r), k = idx(x + i, row + r); if (q === true) dst[k] = 1; else if (q) cuts.push({ k, word: dst === w1 ? 1 : 2, outline: q }); } x += g[c].m[0].length + 1; }
          return; } }
      /* any other word: poured from a heavy font into the grid */
      const q = 12, cv = document.createElement("canvas"); cv.width = cols * q; cv.height = rows * q; const x = cv.getContext("2d", { willReadFrequently: true });
      x.font = '100px "Archivo Black"'; const m = x.measureText(text || " "), hh = m.actualBoundingBoxAscent || 72, sx = Math.min(cv.width / (m.width || 1), (cv.height / hh) * 1.15);
      x.setTransform(sx, 0, 0, cv.height / hh, right ? cv.width - m.width * sx : (cv.width - m.width * sx) / 2, cv.height); x.fillText(text, 0, 0);
      const im = x.getImageData(0, 0, cv.width, cv.height).data;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { let s = 0; for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) s += im[((r * q + j) * cv.width + c * q + i) * 4 + 3]; s /= 255 * q * q; dst[idx(col + c, row + r)] = s > .62 ? 1 : 0; }
    }

    /* ---------- block geometry (px): rounded corners, rounded front edge, long shaft into the wall ---------- */
    function blockGeo(s, r, b, depth) {
      const pos = [], nor = [], fac = [], ix = [], cs = 3, pts = [];
      for (let q = 0; q < 4; q++) for (let i = 0; i <= cs; i++) { const a = (q + i / cs) * PI / 2, sx = [1, -1, -1, 1][q], sy = [1, 1, -1, -1][q]; pts.push([sx * (s / 2 - r), sy * (s / 2 - r), Math.cos(a), Math.sin(a)]); }
      const n = pts.length, ring = (inset, z, nz, f) => { const o = pos.length / 3; for (const p of pts) { const rr = r - inset; pos.push(p[0] + p[2] * rr, p[1] + p[3] * rr, z); const c = Math.sqrt(1 - nz * nz); nor.push(p[2] * c, p[3] * c, nz); fac.push(f); } return o; };
      const join = (a, c) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(a + i, c + i, c + j, a + i, c + j, a + j); } };
      const f0 = ring(b, 0, 1, 1), mid = pos.length / 3; pos.push(0, 0, 0); nor.push(0, 0, 1); fac.push(1); for (let i = 0; i < n; i++) ix.push(mid, f0 + i, f0 + ((i + 1) % n));
      let last = f0; for (let k = 1; k <= 3; k++) { const a = (k / 3) * PI / 2, o = ring(b * (1 - Math.sin(a)), -b * (1 - Math.cos(a)), Math.cos(a), k < 3 ? 1 : .6); join(last, o); last = o; }
      const s0 = ring(0, -b, 0, 0); join(last, s0); join(s0, ring(0, -depth, 0, 0));
      const q0 = pos.length / 3, e = P / 2 + 7; for (const [a, c] of [[-e, -e], [e, -e], [e, e], [-e, e]]) { pos.push(a, c, 30 - depth); nor.push(0, 0, 1); fac.push(0); } ix.push(q0, q0 + 1, q0 + 2, q0, q0 + 2, q0 + 3);
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("aFace", new T.Float32BufferAttribute(fac, 1)); g.setIndex(ix); return g;
    }
    function cutGeo(o, b, depth) {                 // the same block, cast to a letter outline
      let a = o.map((p) => [p[0] * (P - GAP), p[1] * (P - GAP)]); const ar = a.reduce((s, p, i) => { const q = a[(i + 1) % a.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); if (ar < 0) a.reverse();
      a = a.filter((p, i) => { const q = a[(i + 1) % a.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .35; });
      const n = a.length, en = a.map((p, i) => { const q = a[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
      const mi = a.map((p, i) => { const u = en[(i + n - 1) % n], v = en[i], x = u[0] + v[0], y = u[1] + v[1], k = 2 / Math.max(.7, x * x + y * y); return [x * k, y * k]; });
      const pos = [], nor = [], fac = [], steps = [[b, 0, 1, 1], [b * .5, -b * .134, .866, 1], [b * .134, -b * .5, .5, 1], [0, -b, 0, .6], [0, -b, 0, 0], [0, -depth, 0, 0]], at3 = (i, s) => [a[i][0] - mi[i][0] * s[0], a[i][1] - mi[i][1] * s[0], s[1]];
      for (let i = 1; i < n - 1; i++) for (const k of [0, i, i + 1]) { pos.push(...at3(k, steps[0])); nor.push(0, 0, 1); fac.push(1); }
      for (let s = 0; s < 5; s++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = steps[s], B = steps[s + 1], nn = (z) => { const c = Math.sqrt(1 - z * z); return [en[i][0] * c, en[i][1] * c, z]; };
        for (const [k, S2] of [[i, A], [i, B], [j, B], [i, A], [j, B], [j, A]]) { pos.push(...at3(k, S2)); nor.push(...nn(S2[2])); fac.push(S2[3]); } }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("aFace", new T.Float32BufferAttribute(fac, 1)); return g;
    }

    const C = { wall: new T.Color(V.wall), side: new T.Color(V.side), letter: new T.Color(V.letter), spark: new T.Color(V.spark) };
    const bx = new Float32Array(N), by = new Float32Array(N), tone = new Float32Array(N), rnd = new Float32Array(N), tq = [];
    const hgt = new Float32Array(N), cutAt = [null, new Map(), new Map()];
    let wall, blocks, hTex, front = [];
    function build(S) {
      w1.fill(0); w2.fill(0); cuts.length = 0;
      put(w1, V.line1, "wide", 0, 0, 28, 11); put(w1, V.line2, "wide", 15, 12, 13, 11, true); put(w2, V.line3, "tall", 0, 0, 28, 14);
      hTex = new T.DataTexture(hgt, NX, NY, T.RedFormat, T.FloatType); hTex.minFilter = hTex.magFilter = T.NearestFilter;
      const mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .8, metalness: 0, envMapIntensity: .5 });
      mat.onBeforeCompile = (s) => {
        s.uniforms.hTex = { value: hTex }; s.uniforms.uSide = { value: C.side }; s.uniforms.uGrid = { value: new T.Vector4(LEFT + COL0 * P - W / 2, H / 2 - (TOP + ROW0 * P), P, 0) };
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aFace; varying float vF; varying vec3 vW; varying vec3 vN2;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvF=aFace; vW=(instanceMatrix*vec4(position,1.)).xyz; vN2=normalize(mat3(instanceMatrix)*normal);");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
          uniform sampler2D hTex; uniform vec3 uSide; uniform vec4 uGrid; varying float vF; varying vec3 vW; varying vec3 vN2;
          float HH(vec2 p){ vec2 g=vec2(p.x-uGrid.x, uGrid.y-p.y)/uGrid.z; return textureLod(hTex,(floor(g)+.5)/vec2(${NX}.,${NY}.),0.).r; }
          float aoOf(vec3 p, vec3 n){ float o=0.; vec2 b=p.xy+n.xy*9.;
            for(int i=0;i<12;i++){ float a=float(i)*.5236+.2; vec2 d=vec2(cos(a),sin(a)); float m=0.;
              m=max(m,(HH(b+d*12.)-p.z)/12.); m=max(m,(HH(b+d*30.)-p.z)/30.); m=max(m,(HH(b+d*62.)-p.z)/62.); m=max(m,(HH(b+d*120.)-p.z)/120.);
              m=max(m,0.); o+=m/sqrt(1.+m*m); }
            return o/12.; }`)
          .replace("#include <color_fragment>", `#include <color_fragment>
            float f=smoothstep(.2,.8,vF); float oc=aoOf(vW,vN2), ao=mix(1.,.2,clamp(oc*1.12,0.,1.));
            float buried=smoothstep(.38,.8,oc)*(1.-f);
            diffuseColor.rgb=mix(mix(uSide,diffuseColor.rgb*vec3(.80,.62,.48),buried),diffuseColor.rgb,f); ao=mix(ao,.42,buried);`)
          .replace("#include <aomap_fragment>", `reflectedLight.indirectDiffuse*=ao; reflectedLight.directDiffuse*=mix(.72,1.,ao)*(1.-buried);
            reflectedLight.indirectDiffuse+=diffuseColor.rgb*uSide*((1.-ao)*.12+(1.-f)*.10);`);
      };
      /* the wall is drawn in px inside a group at depth ZW, scaled so 1 px of it is 1 px on screen */
      wall = new T.Group(); wall.position.set(0, 0, ZW); wall.scale.setScalar(.01 * S.sizeAt(ZW)); S.scene.add(wall);
      blocks = new T.InstancedMesh(blockGeo(P - GAP, 4, 2.8, 420), mat, N); blocks.castShadow = blocks.receiveShadow = true; blocks.frustumCulled = false; blocks.setColorAt(0, new T.Color(1, 1, 1)); wall.add(blocks);
      for (const c of cuts) { c.mesh = new T.InstancedMesh(cutGeo(c.outline, 2.8, 420), mat, 1); c.mesh.castShadow = c.mesh.receiveShadow = true; c.mesh.frustumCulled = false; c.mesh.setColorAt(0, new T.Color(1, 1, 1)); wall.add(c.mesh); cutAt[c.word].set(c.k, c); }
      for (let r = 0; r < NY; r++) for (let c = 0; c < NX; c++) { const i = r * NX + c; bx[i] = LEFT + (c + COL0 + .5) * P; by[i] = TOP + (r + ROW0 + .5) * P; tone[i] = 1 + (hash(i) - .5) * .05; rnd[i] = hash(i + 9000);
        tq.push(new T.Quaternion().setFromEuler(new T.Euler((hash(i + 77) - .5) * .022, (hash(i + 177) - .5) * .022, 0))); }
      /* a few loose blocks fly up past the lens on the big hit (in front of the person, low in the picture) */
      const FR = [[70, 1640, 118, "spark", 1, 140, 4.2], [1010, 1500, 96, "letter", 2, -160, 4], [930, 1775, 150, "side", 3, -120, 5], [235, 1815, 92, "letter", 4, 120, 3.4], [800, 1690, 56, "spark", 5, -60, 2.6], [150, 1450, 50, "side", 6, 160, 2.2], [395, 1742, 44, "wall", 7, 40, 2.4], [-10, 1100, 70, "letter", 8, 120, -1.5], [1080, 1250, 80, "spark", 9, -120, -1.5]];
      const cg = roundedBox(1, 1, 1.5, .13, 4);
      front = FR.map((f) => { const m = new T.Mesh(cg, new T.MeshPhysicalMaterial({ color: V[f[3]], roughness: .5, clearcoat: .3, clearcoatRoughness: .4 })); m.castShadow = true; m.receiveShadow = true; m.userData.f = f; S.scene.add(m); return m; });
    }

    /* ---------- the person: once the wall has replaced the room, a big face is shown a bit smaller and lower-left, under the words ---------- */
    const drop = (t) => { const x = cl((t - .3) / 1.15); return x * x * x * (x * (6 * x - 15) + 10); };
    const target = (h) => { const w = h.w, sc = w < 330 ? 1 : w < 480 ? lerp(1, .82, (w - 330) / 150) : .82; return { sc, dx: -90 * (sc < 1 ? 1 : .5) }; };
    let PM = { sc: 1, dx: 0 };
    const tr = (x, y) => [540 + (x - 540) * PM.sc + PM.dx, 1920 - (1920 - y) * PM.sc];

    const punch = (x) => (x <= 0 ? 0 : 1 - Math.exp(-10 * x) * (Math.cos(22 * x) + .25 * Math.sin(22 * x)));
    const ring = (x, w) => (x <= -w || x >= w * 2.6 ? 0 : x < 0 ? .5 + .5 * Math.cos(PI * x / w) : Math.exp(-x / w * 1.1) * Math.cos(x / w * 2.2));
    const tmp = new T.Color(), Mx = new T.Matrix4(), Vv = new T.Vector3(), SC = new T.Vector3();
    function update(t, S) {
      const h = S.head, tg = target(h), d = drop(t); PM = { sc: lerp(1, tg.sc, d), dx: lerp(0, tg.dx, d) };
      S.movePerson(540, 1920, 0, PM.dx, 0, PM.sc);
      const [mx, my] = tr(cl(h.x, 150, 930), cl(h.y + .3 * h.w, 400, 1700));            // the mouth this frame
      const grow = .55 + .75 * sm(0, 1.45, t), hold = sm(HIT - .02, HIT + .12, t), amp = 125 * grow * (1 - hold) + 46 * hold;
      const suck = t < HIT ? Math.pow(sm(SUCK, HIT - .03, t), 1.5) : Math.exp(-(t - HIT) * 16);
      for (let i = 0; i < N; i++) {
        const x = bx[i], y = by[i], dx = x - mx, dyy = y - my, dd = Math.hypot(dx, dyy), th = Math.atan2(dyy, dx), far = 1 / (1 + dd / 1500);
        let v = at(S_low, t - dd / 1350) * .78 + at(S_mid, t - dd / 1500) * .30 * (1 + .5 * Math.sin(th * 3 + .7)) + at(S_high, t - dd / 1900) * .16 * Math.cos(th * 5 + dd * .004) * far;
        let hh = v * amp * (.55 + .6 * far);
        const rest = 1 + 3.4 * sm(3.35, 3.7, t); hh += rest * 3.2 * Math.sin(x * .0062 + y * .0041 - t * 3.6) + 2 * Math.sin(y * .011 - x * .004 - t * 4.3);    // resting actuators never quite stand still
        hh = hh * (1 - .6 * suck) - suck * (10 + 250 * Math.exp(-Math.pow(dd / 720, 3)));                                                                   // the wall inhales around the head
        hh += 46 * ring(t - HIT - dd / 3100, .085) * (t > HIT ? 1 : 0) * .8;
        const hb = hh, e1 = t - HIT - dd / 24000;
        const tb = SWAP - .105 + dd / 8200 + (w2[i] || cutAt[2].has(i) ? .008 : .03) * rnd[i], inv = t >= tb;
        const a = inv ? w2[i] * punch(t - tb) : w1[i] * punch(e1) * (1 - sm(tb - .13, tb, t));
        const p2 = ring(t - PULSE - dd / 2900, .10) * (t > PULSE - .12 ? 1 : 0), p4 = ring(t - TICK - dd / 2800, .10) * (t > TICK - .12 ? 1 : 0);
        const on = cl(a), word = inv ? w2[i] : w1[i];
        hh = hh * (1 - .45 * on) + a * DEPTH + p2 * (34 + 46 * on) + p4 * (30 + 30 * on);
        const flip = 84 * Math.exp(-Math.pow((t - tb + .045) / .03, 2)) - 96 * Math.exp(-Math.pow((t - tb - .008) / .026, 2)) + 40 * Math.exp(-Math.pow((t - tb - .075) / .035, 2)); hh += flip;   // lift, dip into the wall, return in the other colour
        /* the wall builds over the room in the first third of a second, from the mouth outward */
        const k = cl((t + .08 - Math.hypot(x - mx, y - my) / 4300) / .2), sc = k >= 1 ? 1 : k <= 0 ? .0001 : 1 - Math.pow(1 - k, 3) * Math.cos(k * 4);
        hh += (1 - k) * 60; hgt[i] = k < .5 ? -400 : hh;
        SC.set(sc, sc, .06 + .94 * k); Vv.set(x - W / 2, H / 2 - y, hh); Mx.compose(Vv, tq[i], SC); blocks.setMatrixAt(i, Mx);
        const A = inv ? C.letter : C.wall, B = inv ? C.wall : C.letter;
        tmp.copy(A); if (inv) tmp.multiplyScalar(1.22);
        const cx = 20 + 24 * rnd[(i * 7 + 3) % N], crest = sm(cx, cx + 14, hh - a * DEPTH) * (1 - on), dx0 = 70 + 46 * rnd[(i * 5 + 1) % N], deep = sm(dx0, dx0 + 40, -hb) * sm(.15, .6, suck);
        tmp.lerp(C.side, Math.max(crest * .9, deep * .96)); tmp.multiplyScalar(1 - .34 * deep);
        const pass = Math.exp(-Math.pow((t - tb) / .032, 2)); tmp.lerp(rnd[i] > .72 ? C.spark : C.side, pass * .9);
        if (word > 0) { tmp.lerp(C.side, sm(.04, .26, on)); tmp.lerp(B, sm(.28, .5, on)); }
        if (rnd[i] > .974 && word === 0 && !(hold > .5 && x > LEFT - P && x < LEFT + 29 * P && y > TOP - 5 * P && y < TOP + 26 * P)) tmp.lerp(C.spark, hold > .5 ? 1 : sm(9, 24, hh));   // no accent block in the words (two read as an umlaut)
        tmp.multiplyScalar(tone[i]); blocks.setColorAt(i, tmp);
        const cut = cutAt[inv ? 2 : 1].get(i), old = cutAt[inv ? 1 : 2].get(i); if (old) old.mesh.visible = false;
        if (cut) { const b = inv ? punch(t - tb) : punch(e1) * (1 - sm(tb - .13, tb, t)), q = cl(b); cut.mesh.visible = q > .002;
          Vv.z = hb * (1 - .45 * q) + b * DEPTH + p2 * (34 + 46 * q) + p4 * (30 + 30 * q) + flip - 3 * (1 - q); SC.set(1, 1, 1); Mx.compose(Vv, tq[i], SC); cut.mesh.setMatrixAt(0, Mx); cut.mesh.instanceMatrix.needsUpdate = true;
          tmp.lerp(C.side, sm(.04, .26, q)).lerp(B, sm(.28, .5, q)); cut.mesh.setColorAt(0, tmp); cut.mesh.instanceColor.needsUpdate = true; }
      }
      blocks.instanceMatrix.needsUpdate = blocks.instanceColor.needsUpdate = hTex.needsUpdate = true;
      /* slow parallax: the wall turns a hair, the sun drifts */
      wall.rotation.set(.012 * Math.sin(t * .9), -.03 + .016 * t, 0);
      S.key.position.set(-9 + .6 * t, 9.5 - .25 * t, 10);
      /* loose blocks: burst up from below on the big hit, float, nod on the later hits */
      const u = t - HIT;
      front.forEach((m, i) => { const f = m.userData.f; m.visible = u > 0; if (!m.visible) return;
        const q = 1 - Math.pow(1 - cl((u - i * .012) / .55), 4), z = f[6], px = f[0] + f[5] * (1 - q) + 9 * Math.sin(t * 1.3 + f[4]), py = f[1] + 420 * (1 - q) - 20 * u + 10 * Math.sin(t * 1.7 + f[4] * 2) - 26 * ring(t - SWAP - .03 * i, .1) - 16 * ring(t - TICK - .03 * i, .1);
        m.position.copy(S.at(px, py, z)); m.scale.setScalar(f[2] / 100 * S.sizeAt(z) * (.5 + .5 * q));
        m.rotation.set(.5 + hash(f[4]) + u * (.5 - hash(f[4] + 4)) + (1 - q) * 2, .6 + hash(f[4] + 8) + u * .42, .3 * hash(f[4] + 2) + (1 - q) * 1.4); });
    }
    /* camera: lean in, pull back just before the words, a punch on the big hit, slow drift after */
    function after(t) {
      let s = 1 + .03 * M.inOut(M.prog(t, 0, 1.45));
      if (t > 1.45 && t < HIT) s = lerp(1.03, 1, M.inCubic(M.prog(t, 1.45, HIT - .01)));
      if (t >= HIT) s = 1.004 + .056 * Math.exp(-(t - HIT) * 9) + .02 * M.inOut(M.prog(t, HIT + .5, 3.7));
      s += .006 * Math.exp(-Math.pow((t - SWAP + .06) / .06, 2));
      const sh = document.getElementById("shake"); sh.style.transformOrigin = "46% 52%"; sh.style.transform = `scale(${s.toFixed(5)})`;
    }
    return {
      fov: 40, exposure: 1.05, light: [-9, 9.5, 10], lightPower: 2.6, lightColor: "#fff0d8", fill: .9, wallShadow: 0, personShadow: .42, shadowArea: 14, shadowSize: 3072, shadowBlur: 3, envIntensity: .6,
      samples: (t) => (t > HIT - .04 && t < HIT + .25 ? 3 : t > SWAP - .2 && t < SWAP + .2 ? 3 : t > 1.6 && t < 2.3 ? 2 : 1),
      build, update, after,
    };
  },
});
