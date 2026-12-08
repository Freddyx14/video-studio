/* foil_inflate: two words of foil party balloons. They hang limp and wrinkled on gold cords, puff up in four breaths, burst to full
   size on the big hit (extra star and round balloons float in), and bounce on the second hit while foil confetti falls. The top word
   hangs behind the head, the lower word in front of the chest. Each letter is a pressurised membrane: crumpled flat, then smooth.
   Original work. Contract: README.md here. */
Stage3D.define("foil_inflate", {
  duration: 3.7,
  fonts: [["Outfit Foil", "../../../themes/fashion/fonts/files/Outfit-Variable.ttf", "100 900"]],
  defaults: { word1: "BIG", word2: "FONT", color1: "#FFC24A", color2: "#F0162A", color3: "#FFF3E2" },
  setup(V, M) {
    const T = THREE, U = 100;
    const { cl, lerp, smooth, ring, spring, hash } = M;

    /* ------------------------------------------------------------------ timing (seconds of the effect) */
    const PUFFS = [.24, .57, .90, 1.23], LV = [.2, .2, .16, .13], POP = 1.605, HIT = 2.62, MINI = [2.16, 3.07];
    const bump = (x) => (x <= 0 ? 0 : smooth(x, 0, .1) * Math.exp(-4.6 * Math.max(0, x - .1)) * Math.cos(13.5 * Math.max(0, x - .1)));
    const air = (t) => { let p = .05; PUFFS.forEach((a, k) => { p += LV[k] * spring(t - a, 8, 17) - .022 * smooth(t, a + .18, a + .33); });
      return p - .05 * smooth(t, 1.46, POP) + .398 * smooth(t, POP, POP + .09) + .12 * bump(t - POP) + .05 * ring(t - HIT, 6, 22); };

    /* ------------------------------------------------------------------ layout: where the two rows hang, from this frame's head */
    /* row 1 (behind): its letters' tops never above y 305 (room for the pop, the bounce and the shake under the 220 safe line), the bottom tucks a little behind
       the top of the hair. Row 2 (in front): just under the chin, letters never below y 1500 (also at the pop). The clamps make both rows stand still for
       the usual framings, so the face detector's noise does not move the words. */
    const ROW = [{ cy: 420, cap: 290 }, { cy: 1420, cap: 114 }];
    const rowY = (S) => { const h = S.head, chin = h.y + h.h * .62;
      return [cl(h.top - 140, 305 + ROW[0].cap / 2, 900), cl(chin + 40, 1100, 1500 - ROW[1].cap / 2 - 36)]; };
    let RY = [ROW[0].cy, ROW[1].cy];

    /* ------------------------------------------------------------------ foil: shape -> height fields -> mesh + gradient textures */
    const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
    function edt(f, w, h) {
      const INF = 1e9, n = Math.max(w, h), v = new Int32Array(n), z = new Float32Array(n + 1), a = new Float32Array(n);
      const run = (o, st, m) => { for (let q = 0; q < m; q++) a[q] = f[o + q * st]; let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
        for (let q = 1; q < m; q++) { let s; do { s = (a[q] + q * q - (a[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
        k = 0; for (let q = 0; q < m; q++) { while (z[k + 1] < q) k++; f[o + q * st] = (q - v[k]) ** 2 + a[v[k]]; } };
      for (let i = 0; i < w; i++) run(i, w, h); for (let j = 0; j < h; j++) run(j * w, 1, w); return f;
    }
    function blur(s, w, h, r, times = 2) {
      let a = s; const b = new Float32Array(w * h); r = Math.max(1, Math.round(r));
      const pass = (src, dst, st, m, o) => { let sum = 0; const g = (q) => src[o + cl(q, 0, m - 1) * st]; for (let q = -r; q <= r; q++) sum += g(q); for (let q = 0; q < m; q++) { dst[o + q * st] = sum / (2 * r + 1); sum += g(q + r + 1) - g(q - r); } };
      for (let k = 0; k < times; k++) { const c = new Float32Array(w * h); for (let j = 0; j < h; j++) pass(a, b, 1, w, j * w); for (let i = 0; i < w; i++) pass(b, c, w, h, i); a = c; } return a;
    }
    /* a membrane under pressure (Poisson): fat where the shape is wide, smooth where strokes meet */
    function membrane(mask, w, h) {
      const lv = [[mask, w, h]];
      while (lv.length < 5) { const [m, a, b] = lv[lv.length - 1], a2 = a >> 1, b2 = b >> 1, n = new Uint8Array(a2 * b2); for (let j = 0; j < b2; j++) for (let i = 0; i < a2; i++) { const k = 2 * j * a + 2 * i; n[j * a2 + i] = m[k] + m[k + 1] + m[k + a] + m[k + a + 1] > 1 ? 1 : 0; } lv.push([n, a2, b2]); }
      let u = null, pw = 0, ph = 0;
      for (let l = lv.length - 1; l >= 0; l--) { const [m, a, b] = lv[l], s = 1 << l, n = new Float32Array(a * b); if (u) for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) if (m[j * a + i]) n[j * a + i] = u[Math.min(ph - 1, j >> 1) * pw + Math.min(pw - 1, i >> 1)];
        const it = l > 2 ? 160 : 70, om = 1.75; for (let q = 0; q < it; q++) for (let j = 1; j < b - 1; j++) for (let i = 1; i < a - 1; i++) { const k = j * a + i; if (m[k]) n[k] += om * ((n[k - 1] + n[k + 1] + n[k - a] + n[k + a] + s * s) / 4 - n[k]); } u = n; pw = a; ph = b; }
      return u;
    }

    function foilShape(w, h, draw, { res = 1, rim = 8, seed = 1, round = 7, step = 4 } = {}) {
      w = Math.ceil(w); h = Math.ceil(h); const N = w * h, c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true });
      x.fillStyle = "#000"; x.fillRect(0, 0, w, h); x.fillStyle = x.strokeStyle = "#fff"; x.lineJoin = x.lineCap = "round"; draw(x, w, h);
      const id = x.getImageData(0, 0, w, h).data; let g = new Float32Array(N); for (let i = 0; i < N; i++) g[i] = id[i * 4] / 255; g = blur(g, w, h, round / 2.4, 3);       // rounds every corner
      const IN = new Uint8Array(N), fi = new Float32Array(N), fo = new Float32Array(N); for (let i = 0; i < N; i++) { IN[i] = g[i] > .5 ? 1 : 0; fi[i] = IN[i] ? 1e9 : 0; fo[i] = IN[i] ? 0 : 1e9; } edt(fi, w, h); edt(fo, w, h);
      let sd = new Float32Array(N); for (let i = 0; i < N; i++) sd[i] = IN[i] ? Math.sqrt(fi[i]) - .5 : .5 - Math.sqrt(fo[i]); sd = blur(sd, w, h, 1, 2);
      const at = (f, X, Y) => { X = cl(X, 0, w - 1.001); Y = cl(Y, 0, h - 1.001); const i = X | 0, j = Y | 0, u = X - i, v = Y - j, k = j * w + i; return lerp(lerp(f[k], f[k + 1], u), lerp(f[k + w], f[k + w + 1], u), v); };
      const phi = membrane(IN, w, h), ratio = new Float32Array(N), wt = new Float32Array(N); for (let i = 0; i < N; i++) if (sd[i] > 2.5) { ratio[i] = phi[i] / sd[i]; wt[i] = 1; }
      const rb = blur(ratio, w, h, 3, 2), wb = blur(wt, w, h, 3, 2), sdS = blur(sd, w, h, 3, 2), sdB = blur(sd, w, h, 6, 2);
      const H = new Float32Array(N), Wr = new Float32Array(N), C = new Float32Array(N), Rm = new Float32Array(N), r = M.rng(seed * 977 + 5), ox = r() * 500, oy = r() * 500;
      const tri = (q) => Math.abs(2 * (q - Math.floor(q)) - 1), F = [...Array(6)].map((_, k) => { const a = r() * Math.PI, f = 1 / lerp(42, 120, r()); return [Math.cos(a) * f, Math.sin(a) * f, r(), lerp(3.2, 8, r()) * (k < 2 ? 1.3 : .8)]; });
      for (let j = 6; j < h - 6; j++) for (let i = 6; i < w - 6; i++) {
        const k = j * w + i, d = sd[k]; if (d < -rim - 14) continue;
        const ph = d > 5 ? phi[k] : d > 0 ? (rb[k] / Math.max(wb[k], 1e-3)) * d : 0; H[k] = Math.sqrt(Math.max(0, 2 * ph));
        let gx = sdS[k + 1] - sdS[k - 1], gy = sdS[k + w] - sdS[k - w]; const l = Math.hypot(gx, gy) || 1; gx /= l; gy /= l;
        const sx = i - gx * (d + 15) + ox, sy = j - gy * (d + 15) + oy;                                    // the same point for a whole line running in from the seam = radial folds
        const kap = Math.min(1, Math.abs(sdB[k - 6] + sdB[k + 6] + sdB[k - 6 * w] + sdB[k + 6 * w] - 4 * sdB[k]) * .28), boost = .55 + 1.15 * kap;
        if (d > -2) {
          const e = Math.max(0, d), n1 = vn(sx / 8, sy / 8), n2 = vn(sx / 17 + 9, sy / 17), len = vn(sx / 12 + 40, sy / 12), r1 = Math.pow(1 - Math.abs(2 * n1 - 1), 1.6), r2 = Math.pow(1 - Math.abs(2 * n2 - 1), 2.2);
          const mid = smooth(Math.hypot(sdB[k + 1] - sdB[k - 1], sdB[k + w] - sdB[k - w]) / 2, .3, .85), L1 = 4 + 7 * len, L2 = 8 + 18 * len * len; Wr[k] = mid * boost * (2.1 * r1 * (e / L1) * Math.exp(1 - e / L1) + 5.2 * r2 * (e / L2) * Math.exp(1 - e / L2));
          const wx = 22 * vn(i / 60 + ox, j / 60), wy = 22 * vn(i / 60, j / 60 + oy); let q = 0; for (const [a, b, o, am] of F) q += am * tri((i + wx) * a + (j + wy) * b + o);
          for (const yy of [.34, .67]) q -= 7 * Math.exp(-Math.abs(j - h * yy + wx * .15) / 5); q -= 6 * Math.exp(-Math.abs(i - w * .52 + wy * .15) / 5); C[k] = (q - 14) * cl(e / 12);
        }
        Rm[k] = (vn(sx / 13 + 70, sy / 13) - .5 + .3 * (vn(sx / 6, sy / 6 + 30) - .5)) * 5 * (1 - smooth(d, -4, 14));
      }
      const Hb = blur(H, w, h, 9, 2), k1 = 1 / (U * res), half = T.DataUtils.toHalfFloat;
      const tex = (fn) => { const a = new Uint16Array(N * 4), o = [0, 0, 0, 0]; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; o.fill(0); if (i && j && i < w - 1 && j < h - 1) fn(k, o); for (let q = 0; q < 4; q++) a[k * 4 + q] = half(o[q]); }
        const t = new T.DataTexture(a, w, h, T.RGBAFormat, T.HalfFloatType); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
      const D2 = (f, k, o, q) => { o[q] = (f[k + 1] - f[k - 1]) / 2; o[q + 1] = -(f[k + w] - f[k - w]) / 2; };
      const tA = tex((k, o) => { D2(H, k, o, 0); D2(Wr, k, o, 2); }), tB = tex((k, o) => { D2(C, k, o, 0); D2(Rm, k, o, 2); }), tC = tex((k, o) => { o[0] = sd[k] / res; o[1] = cl(1 - (Hb[k] - H[k]) / 16, .25, 1); o[2] = H[k] * k1; o[3] = 1; });
      /* mesh: grid over the shape, border vertices slid onto the outline (seam + rim) */
      const gw = Math.floor((w - 1) / step), gh = Math.floor((h - 1) / step), ids = new Int32Array((gw + 1) * (gh + 1)).fill(-1), P = [], A = [], I = [];
      const vtx = (i, j) => { const q = j * (gw + 1) + i; if (ids[q] < 0) { ids[q] = P.length; let X = i * step, Y = j * step;
          for (let n = 0; n < 4; n++) { const e = at(sd, X, Y) + rim; if (e >= 0 && !n) break; const gx = at(sd, X + 1, Y) - at(sd, X - 1, Y), gy = at(sd, X, Y + 1) - at(sd, X, Y - 1), l = Math.max(.4, Math.hypot(gx, gy)); X -= (gx / l) * e; Y -= (gy / l) * e; }
          P.push([X, Y]); A.push([at(H, X, Y) * k1, at(Wr, X, Y) * k1, at(C, X, Y) * k1, at(Rm, X, Y) * k1]); } return ids[q]; };
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; if (!q.some(([a, b]) => sd[b * step * w + a * step] > -rim)) continue; const [a, b, e, f] = q.map((z) => vtx(...z)); I.push(a, f, b, b, f, e); }
      const n = P.length, pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), uv = new Float32Array(n * 4), fa = new Float32Array(n * 8), si = new Float32Array(n * 2), ix = [];
      for (let s = 0; s < 2; s++) for (let k = 0; k < n; k++) { const m = k + s * n; pos.set([(P[k][0] - w / 2) * k1, (h / 2 - P[k][1]) * k1, 0], m * 3); nor.set([0, 0, s ? -1 : 1], m * 3); uv.set([(P[k][0] + .5) / w, (P[k][1] + .5) / h], m * 2); fa.set(A[k], m * 4); si[m] = s ? -1 : 1; }
      for (let k = 0; k < I.length; k += 3) ix.push(I[k], I[k + 1], I[k + 2], I[k] + n, I[k + 2] + n, I[k + 1] + n);
      const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("normal", new T.BufferAttribute(nor, 3)); geo.setAttribute("uv", new T.BufferAttribute(uv, 2)); geo.setAttribute("aF", new T.BufferAttribute(fa, 4)); geo.setAttribute("aS", new T.BufferAttribute(si, 1)); geo.setIndex(ix);
      return { geo, tA, tB, tC };
    }

    /* ------------------------------------------------------------------ foil material: exact normals per pixel, sharp room reflections, shadows that also dim the reflections */
    const envTurn = { value: 0 };
    const VHEAD = `attribute vec4 aF; attribute float aS; uniform float uP,uW,uC,uR,uL,uPh; varying vec3 vLoc; varying float vS; varying vec2 vU9;
float bendZ(vec2 p){ return uL*(.30*sin(1.05*p.y+uPh)+.26*sin(.9*p.x+1.25*p.y+uPh*2.3)+.13*sin(2.1*p.x-1.7*p.y+uPh*1.7)); }\n`;
    const VMAIN = `vec3 transformed = position; vLoc = position; vS = aS; vU9 = uv;
transformed.z = aS*(uP*aF.x + uW*aF.y + uC*aF.z + .006) + uR*aF.w + bendZ(position.xy);
transformed.x += uL*.16*sin(1.5*position.y+uPh*1.3); transformed.y += uL*(.10*sin(1.8*position.x+uPh)-.05*position.y);\n`;
    function foilMat(col, sh, seed) {
      const u = { uP: { value: 1 }, uW: { value: 1 }, uC: { value: 1 }, uR: { value: 1 }, uL: { value: 0 }, uPh: { value: seed * 1.7 }, tA: { value: sh.tA }, tB: { value: sh.tB }, tC: { value: sh.tC }, uT: envTurn };
      const patchV = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + VHEAD).replace("#include <begin_vertex>", VMAIN); };
      const m = new T.MeshStandardMaterial({ color: col, metalness: 1, roughness: .1, side: T.FrontSide, shadowSide: T.DoubleSide });
      m.onBeforeCompile = (s) => { patchV(s);
        const env = T.ShaderChunk.envmap_physical_pars_fragment.replace("vec4 envMapColor = textureCubeUV( envMap, reflectVec,", "reflectVec.xz = mat2(cos(uT),sin(uT),-sin(uT),cos(uT))*reflectVec.xz; vec4 envMapColor = textureCubeUV( envMap, reflectVec,");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
uniform sampler2D tA,tB,tC; uniform float uP,uW,uC,uR,uL,uPh,uT; uniform mat3 normalMatrix; varying vec3 vLoc; varying float vS; varying vec2 vU9; vec4 fC;`)
          .replace("#include <envmap_physical_pars_fragment>", env)
          .replace("#include <roughnessmap_fragment>", `fC = texture2D(tC, vU9); float roughnessFactor = roughness; roughnessFactor += .2*(1.-smoothstep(-1.5,1.5,fC.r));`)
          .replace("#include <normal_fragment_maps>", `{ vec4 a = texture2D(tA,vU9), b = texture2D(tB,vU9); vec2 p = vLoc.xy; vec2 g = vS*(uP*a.xy + uW*a.zw + uC*b.xy) + uR*b.zw;
 float c1=cos(1.05*p.y+uPh), c2=cos(.9*p.x+1.25*p.y+uPh*2.3), c3=cos(2.1*p.x-1.7*p.y+uPh*1.7); g += uL*vec2(.234*c2+.273*c3, .315*c1+.325*c2-.221*c3);
 g *= min(1., 5./max(length(g),1e-4)); normal = normalize(normalMatrix * (vS*vec3(-g,1.))); }`)
          .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
 { float sh = receiveShadow ? getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]) : 1.; reflectedLight.indirectSpecular *= mix(.46,1.,sh); }
 #endif
 { float ao = mix(1., fC.g, .75*clamp(uP*1.4,0.,1.)); float seam = 1.-.5*exp(-fC.r*fC.r/5.); reflectedLight.indirectSpecular *= ao*seam; }`); };
      m.customProgramCacheKey = () => "foil";
      const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); d.onBeforeCompile = patchV; d.customProgramCacheKey = () => "foilD";
      return { m, d, u };
    }

    /* own reflections: a bright window with bars, pale ceiling, dark doorway, dark floor. Metal needs dark things to look like metal */
    let ENV = null;
    function roomEnv(S) {
      const e = new T.Scene(), c = document.createElement("canvas"); c.width = 64; c.height = 256; const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 256);
      [[0, "#ffffff"], [.3, "#e3e6ec"], [.46, "#b9c0cf"], [.52, "#5b6a8c"], [.62, "#33405f"], [.8, "#1f2841"], [1, "#141a2c"]].forEach(([p, q]) => g.addColorStop(p, q)); x.fillStyle = g; x.fillRect(0, 0, 64, 256); const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
      e.add(new T.Mesh(new T.SphereGeometry(60, 48, 32), new T.MeshBasicMaterial({ map: tx, side: T.BackSide })));
      const b = (w, h, p, v) => { const col = typeof v === "number" ? new T.Color(v, v * .985, v * .95) : new T.Color(...v), m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); e.add(m); return m; };
      const win = (w, h, p, v, nx, ny) => { b(w + 3, h + 3, p.map((q) => q * 1.01), .04); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const m = b(w / nx - .9, h / ny - .9, p, v * (j ? .8 : 1.1)); m.translateX(((i + .5) / nx - .5) * w); m.translateY(((j + .5) / ny - .5) * h); m.translateZ(.3); } };
      win(21, 25, [-25, 17, 25], 5.2, 2, 2); win(9, 26, [33, 8, 17], 3.2, 1, 3);
      b(26, 36, [17, 17, 38], .03); b(8, 40, [-41, -3, 6], .03); b(7, 44, [38, -4, -8], .03); b(50, 5, [0, 40, 12], 2.6); b(40, 4, [-2, -12, 38], [1.5, 1.32, 1.08]); b(40, 3, [10, -32, 22], [1.1, .95, .8]); b(20, 12, [-18, -24, 26], .05); b(22, 4, [20, -22, 30], [1.2, 1.05, .9]); b(60, 26, [0, 6, -46], .3); b(26, 5, [10, 30, -30], 1.6); b(5, 20, [-36, 6, -22], .9);
      const cr = new T.WebGLCubeRenderTarget(512, { type: T.HalfFloatType, generateMipmaps: false }), cc = new T.CubeCamera(.5, 100, cr), tm = S.R.toneMapping; S.R.toneMapping = T.NoToneMapping; cc.update(S.R, e); S.R.toneMapping = tm;
      const pm = new T.PMREMGenerator(S.R), rt = pm.fromCubemap(cr.texture); ENV = rt.texture; S.scene.environment = ENV;
    }

    /* ------------------------------------------------------------------ ribbons: a flat strip through a list of points */
    function strip(S, n, width, mat) {
      const g = new T.BufferGeometry(), p = new Float32Array((n + 1) * 6), ix = []; for (let i = 0; i < n; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
      g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setIndex(ix); const m = new T.Mesh(g, mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; S.scene.add(m);
      return { m, set(fn) { for (let i = 0; i <= n; i++) { const [a, b, c, wx, wy, wz] = fn(i / n), w = width / 2; p.set([a - wx * w, b - wy * w, c - wz * w, a + wx * w, b + wy * w, c + wz * w], i * 6); } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); } };
    }

    /* ------------------------------------------------------------------ how a letter hangs, swells, pops and gets bumped: pure functions of t */
    function pose(l, t) {
      const d = l.i * .022 + l.row * .03, a = air(t - d * .6), limp = Math.pow(cl(1 - a / .78), 1.15), alt = l.i % 2 ? 1 : -1, p = l.p;
      let pu = 0, jr = 0; PUFFS.forEach((q, k) => { const x = t - q - d; pu += ring(x, 7, 21) * (.6 + .15 * k); jr += ring(x - .04, 6, 19) * (k % 2 ? 1 : -1); });
      const bp = bump(t - POP - d * .35), w = t - HIT - l.i * .035 - l.row * .045, wv = ring(w, 5.6, 15), wb = bump(w), mi = MINI.reduce((s, q) => s + ring(t - q - l.i * .03, 6, 17), 0), full = smooth(t, POP, POP + .1);
      const s = lerp(.76, .93, cl(a / .68)) + .07 * full - .03 * smooth(t, 1.46, POP) * (1 - full) + .03 * pu + .25 * bp + .11 * wb, sq = .07 * bump(t - POP - .055 - d * .35) * alt + .045 * pu + .085 * wb;
      const sp = 1 + .3 * (s - 1), settle = 1 - limp;
      return { s, sx: s * (1 + sq), sy: s * (1 - sq), a, limp,
        x: l.cxw + (l.base.x - l.cxw) * sp + (.07 * jr * alt + .1 * wv * alt + .02 * Math.sin(t * 1.6 + p[0] * 3)) * l.k,
        y: l.base.y + (-l.drop * limp * (1 + .35 * p[1]) + .06 * pu + .42 * wv * l.lift + .14 * bp + .05 * mi + .035 * Math.sin(t * 1.9 + l.i * 1.1 + l.row)) * l.k,
        z: l.z + (l.i % 2 ? .75 : .1) * Math.abs(bp) + .2 * wb,
        rz: l.lim * limp + alt * .045 * settle + .07 * jr * (1 - full * .6) + .1 * wv * alt + .05 * bp * alt + .022 * Math.sin(t * 1.5 + p[2] * 3) + .03 * mi * alt,
        rx: .28 * limp * p[3] - .2 * wv + .07 * Math.sin(t * 1.35 + p[4] * 3), ry: .55 * limp * p[5] + .22 * wv * alt + .12 * mi * alt + .12 * bp * alt + .13 * Math.sin(t * 1.7 + l.i * 1.3 + l.row * 2) };
    }
    const _e = new T.Euler(), _v = new T.Vector3();
    /* letters turn around the spot where they hang on the cord */
    function place(l, c, X0, Y0, Z0 = 0) { _v.set(X0 * c.sx * l.k, (Y0 - l.top) * c.sy * l.k, Z0).applyEuler(_e.set(c.rx, c.ry, c.rz)); return new T.Vector3(c.x + _v.x, c.y + l.top * l.k * (1 + (c.s - 1) * .55) + _v.y, c.z + _v.z); }
    const hang = (l, t) => place(l, pose(l, t), 0, l.top - .02, -.12), foot = (l, t) => place(l, pose(l, t), l.p[6] * .05 + (l.W / U) * (l.row ? -.12 : -.3), -l.top - .03, 0);
    function apply(l, c) {
      l.m.position.copy(place(l, c, 0, 0)); l.m.rotation.set(c.rx, c.ry, c.rz); l.m.scale.set(c.sx * l.k, c.sy * l.k, c.s * l.k);
      const u = l.u, a = cl(c.a, 0, 1.3); u.uP.value = l.dep * Math.pow(Math.max(.02, a), .8); u.uW.value = lerp(l.row ? .85 : 1.1, .62, smooth(a, .3, 1)); u.uC.value = .92 * Math.pow(cl(1 - a * 1.02), 1.1) + .03; u.uR.value = lerp(1.25, .75, cl(a)); u.uL.value = c.limp * Math.min(1, l.top / 1.75);
    }
    function poseX(b, t, S) { const x = t - b.t0, k = S.sizeAt(b.z), e = b.through ? cl(x / .75) : M.outBack(cl(x / .62), 1.1), w = t - HIT - .08 * b.i;
      return { p: S.at(b.px + 8 * Math.sin(t * 1.3 + b.i), lerp(2350, b.py, e) + 9 * Math.sin(t * 1.7 + b.i * 2) - 46 * ring(w, 4, 14), b.z), k: k * b.sc * (1 + .12 * bump(x - .3)), rz: b.rz * .6 + .35 * (1 - cl(x / .9)) + .12 * Math.sin(t * 1.4 + b.i) + .16 * ring(w, 4, 13), ry: .35 * Math.sin(t * 1.5 + b.i * 2.1) + .4 * ring(w, 4, 11), rx: .12 * Math.sin(t * 1.2 + b.i) }; }
    const footX = (b, t, S) => { const c = poseX(b, t, S); c.p.y -= 1.15 * c.k; return c.p; };
    function applyX(b, t, S) { b.m.visible = t > b.t0 && t < b.t0 + (b.through ? .8 : 99); const c = poseX(b, t, S); b.m.position.copy(c.p); b.m.rotation.set(c.rx, c.ry, c.rz); b.m.scale.setScalar(c.k); b.u.uP.value = .62; b.u.uW.value = .6; b.u.uC.value = .03; b.u.uR.value = .8; }

    /* the camera gets hit too (always zoomed in a little more than it moves, so no edge shows) */
    const e3 = (x) => 1 - Math.pow(1 - cl(x), 3), e4 = (x) => 1 - Math.pow(1 - cl(x), 4), e2 = (x) => 1 - Math.pow(1 - cl(x), 2), io3 = (x) => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
    const shake = (t) => { let sc = 1, y = 0;
      for (const [t0, a] of [[1.66, 1], [HIT, .6]]) { const pk = .035 * a, u = t - t0;
        if (u >= 0) sc += u < .1 ? pk * e4(u / .06) : pk * (1 - io3((u - .1) / .45));
        const v = u - .02; if (v >= 0) y += v < .05 ? -12 * a * e3(v / .05) : v < .12 ? lerp(-12 * a, 7 * a, e2((v - .05) / .07)) : v < .22 ? lerp(7 * a, 0, e2((v - .12) / .1)) : 0; }
      return { sc, y }; };

    const sub = { t: -1, n: 0 }, L = [], X = [], tails = [], CF = []; let cord1, cord2, conf;
    return {
      exposure: 1, light: [-6, 7.5, 17], lightPower: 1.6, wallZ: -5.2, wallShadow: .2, personShadow: .42, shadowBlur: 5, shadowArea: 13,
      samples: (t) => ((t > 1.58 && t < 2.2) || (t > 2.6 && t < 3.08) ? 8 : 5),
      build(S) {
        S.personReceiver.material.color.set("#30170f");                                                  // warm shadows on the person, for a daylight room
        roomEnv(S); S.R.shadowMap.type = T.PCFShadowMap;                                                  // this type has a blur radius
        const cx = document.createElement("canvas").getContext("2d"), FS = '800 400px "Outfit Foil"'; cx.font = FS;
        /* one row of letters: caps = letter heights in screen px, fitted into a width.
           A character with nothing to draw (the space in "NEW YORK") is a gap as wide as an I, not a balloon: a balloon of no size cannot be made */
        const row = (word, o) => {
          const me = [...String(word).trim()].map((ch) => { let q = cx.measureText(ch); const blank = !(q.actualBoundingBoxRight + q.actualBoundingBoxLeft > 0 && q.actualBoundingBoxAscent + q.actualBoundingBoxDescent > 0); if (blank) q = cx.measureText("I"); return { ch, blank, l: q.actualBoundingBoxLeft, w: q.actualBoundingBoxRight + q.actualBoundingBoxLeft, a: q.actualBoundingBoxAscent, h: q.actualBoundingBoxAscent + q.actualBoundingBoxDescent }; }), n = me.length;
          const far = (i) => (n > 1 ? Math.abs((2 * i) / (n - 1) - 1) : 0), cap = (i) => lerp(o.capMid, o.capEnd, far(i) ** 2), raw = me.map((q, i) => (q.w / q.h) * Math.pow(cap(i) / o.capMid, .35) * o.capMid), sum = raw.reduce((a, b) => a + b, 0), k = Math.min(o.maxStretch, (o.width - o.gap * (n - 1)) / sum); let xx = o.cx - (sum * k + o.gap * (n - 1)) / 2;
          me.forEach((q, i) => {
            const W = raw[i] * k, Hh = cap(i), r = o.res, pad = (o.rim + 8) * r, seed = L.length + o.seed;
            if (q.blank) { xx += W + o.gap; return; }
            const sh = foilShape(W * r + pad * 2, Hh * r + pad * 2, (c, w, h) => {
              const st = o.fat * r; c.save(); c.translate(pad + st / 2, pad + st / 2); c.scale((W * r - st) / q.w, (Hh * r - st) / q.h); c.font = FS; c.translate(q.l, q.a); c.fillText(q.ch, 0, 0); c.restore();
              /* fatten evenly: print the glyph again along a small circle */
              const im = document.createElement("canvas"); im.width = w; im.height = h; im.getContext("2d").drawImage(c.canvas, 0, 0); c.globalCompositeOperation = "lighten"; for (let a = 0; a < 28; a++) c.drawImage(im, Math.cos((a / 28) * 6.2832) * st / 2, Math.sin((a / 28) * 6.2832) * st / 2); c.globalCompositeOperation = "source-over";
            }, { res: r, rim: o.rim * r, seed, round: o.round });
            const fm = foilMat(o.col, sh, seed), m = new T.Mesh(sh.geo, fm.m); m.customDepthMaterial = fm.d; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; S.scene.add(m);
            const z = o.z + (i % 2 ? o.zAlt : 0), px = xx + W / 2, py = o.cy - o.arc * Math.pow(far(i), 1.6), rr = M.rng(seed * 31 + 7);
            /* dy: where the letter sits relative to its row's line (the row itself moves with the head, see rowY) */
            L.push({ i, row: o.row, m, u: fm.u, W, z, top: Hh / 2 / U, k: S.sizeAt(z), px, dy: py - o.cy, cx: o.cx, base: S.at(px, py, z), cxw: S.at(o.cx, py, z).x, dep: o.dep, lim: o.limp[i % o.limp.length], drop: o.drop, lift: o.lift, p: [...Array(8)].map(() => rr() * 2 - 1) }); xx += W + o.gap;
          });
        };
        row(V.word1, { row: 0, cx: 508, cy: ROW[0].cy, width: 720, capMid: ROW[0].cap, capEnd: ROW[0].cap + 10, gap: 14, maxStretch: 1.25, arc: -8, res: 1.25, rim: 8, fat: 9, round: 12, seed: 1, col: V.color1, z: -2.3, zAlt: .5, dep: .78, limp: [-.2, .17, .24, -.15], drop: .5, lift: 1 });
        row(V.word2, { row: 1, cx: 508, cy: ROW[1].cy, width: 760, capMid: ROW[1].cap - 8, capEnd: ROW[1].cap, gap: 10, maxStretch: 1.55, arc: 6, res: 2.6, rim: 7, fat: 4, round: 10, seed: 11, col: V.color2, z: 1.7, zAlt: .35, dep: .85, limp: [.16, -.15, .13, -.2], drop: .12, lift: 1 });
        /* extra balloons: shape, colour, screen x, y, depth, size, start, turn. Behind ones fill the room beside the head */
        const star = (c, w, h) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = (i % 2 ? .25 : .46) * w; c.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } c.closePath(); c.fill(); }, disc = (c, w, h) => { c.beginPath(); c.arc(w / 2, h / 2, w * .43, 0, 7); c.fill(); };
        const SH = { star: foilShape(380, 380, star, { res: 1.4, rim: 12, seed: 31, round: 20 }), disc: foilShape(360, 360, disc, { res: 1.4, rim: 11, seed: 41, round: 6 }) }, cols = [V.color1, V.color2, V.color3];
        [["disc", 1, 120, 790, -3.2, .95, 1.60, .5], ["star", 0, 960, 720, -3.4, 1.1, 1.66, -.3], ["disc", 2, 1000, 960, -2.2, .7, 1.74, .2], ["star", 2, 75, 1040, -4.2, .8, 1.78, .4],
         ["star", 0, 25, 1765, 6.2, 1.25, 1.63, .35], ["disc", 1, 1062, 1800, 5.4, 1.3, 1.70, -.2], ["disc", 0, 1085, -600, 8.5, 1.2, 1.64, .6]].forEach(([s, c, px, py, z, sc, t0, rz], i) => {
          const fm = foilMat(cols[c], SH[s], 60 + i), m = new T.Mesh(SH[s].geo, fm.m); m.customDepthMaterial = fm.d; m.receiveShadow = true; m.frustumCulled = false; m.castShadow = z < 3; S.scene.add(m); X.push({ m, u: fm.u, px, py, z, sc, t0, rz, i, through: py < 0 }); });
        /* ribbons */
        const sat = (c, r = .32, me = .55) => new T.MeshStandardMaterial({ color: c, metalness: me, roughness: r, side: T.DoubleSide }), m1 = sat(V.color1, .28, .8), m2 = sat(V.color1, .28, .7);
        cord1 = strip(S, 260, .085, sat(V.color1, .25, .85)); cord2 = strip(S, 260, .07, sat(V.color1, .25, .85));
        for (const l of L) tails.push({ l, s: strip(S, 110, l.row ? .09 : .13, l.row ? m2 : m1), len: l.row ? 2.4 + l.p[0] * .5 : 6.5, r: l.row ? .14 : .22, w: 30 + l.p[1] * 5, ph: l.p[2] * 3 });
        for (const b of X) if (!b.through) tails.push({ b, s: strip(S, 110, .1, m1), len: 7, r: .16, w: 34, ph: b.i });
        /* foil confetti, ballistic with air drag: closed form */
        const rr = M.rng(77), N = 230; conf = new T.InstancedMesh(new T.PlaneGeometry(.2, .13), new T.MeshStandardMaterial({ metalness: 1, roughness: .18, side: T.DoubleSide }), N); conf.frustumCulled = false; S.scene.add(conf);
        for (let i = 0; i < N; i++) { const fr = i % 3 === 0, z = fr ? lerp(1, 7, rr()) : lerp(-4.2, -1.2, rr()), a = S.at(lerp(60, 1000, rr()), lerp(160, 520, rr()), z); if (fr) a.x = S.at(rr() < .5 ? lerp(-20, 260, rr()) : lerp(800, 1100, rr()), 0, z).x;
          CF.push({ a, vx: (rr() - .5) * 9, vy: lerp(-1, 9, rr()), d: rr() * .06, w: [rr() * 14 - 7, rr() * 14 - 7, rr() * 14 - 7], f: rr() * 6, s: lerp(.6, 1.25, rr()) }); conf.setColorAt(i, new T.Color(cols[(rr() * 2.6) | 0])); }
      },
      update(t, S) {
        S.scene.environment = ENV;                                                                        // the stage sets the room's own reflections every frame: this foil wants its studio
        const n = Math.max(1, Math.round(S.opts.samples(S.t))), q = (sub.n = sub.t === S.t ? sub.n + 1 : 0, sub.t = S.t, sub.n % n), ja = n > 1 ? ((q * 2.4) % 6.2832) : 0, jr = n > 1 ? Math.sqrt((q + .5) / n) : 0;
        S.key.position.set(S.opts.light[0] + Math.cos(ja) * jr * 1.5, S.opts.light[1] + Math.sin(ja) * jr * 1.5, S.opts.light[2]);      // every time sample also moves the lamp: soft area shadows
        envTurn.value = .10 * Math.sin(t * 1.1) + .10 * t + .22 * ring(t - HIT, 4, 9);
        RY = rowY(S); for (const l of L) { l.base = S.at(l.px, RY[l.row] + l.dy, l.z); l.cxw = S.at(l.cx, 0, l.z).x; }
        for (const l of L) apply(l, pose(l, t)); for (const b of X) applyX(b, t, S);
        /* cords run through the tops of the letters and off the picture */
        const run = (row, cord) => { const ls = L.filter((l) => l.row === row), z = ls[0].z - .4, yo = RY[row] - 310, pts = [S.at(-70, yo, z)]; for (const l of ls) { const q = hang(l, t), w = (.25 * l.W / U) * l.k; pts.push(new T.Vector3(q.x - w, q.y, q.z), new T.Vector3(q.x + w, q.y, q.z)); } pts.push(S.at(1150, yo, z)); const cv = new T.CatmullRomCurve3(pts, false, "centripetal"); cord.set((s) => { const p = cv.getPoint(s); const a = s * 46 + row; return [p.x, p.y, p.z, 0, Math.cos(a), Math.sin(a)]; }); };
        run(0, cord1); run(1, cord2);
        for (const q of tails) { const l = q.l, at = (tt) => (l ? foot(l, tt) : footX(q.b, tt, S)), on = l || t > q.b.t0; q.s.m.visible = !!on; if (!on) continue;
          q.s.set((s) => { const b = at(Math.max(0, t - .16 * s)), y = s * q.len, r = q.r * Math.min(1, s * 5), a = q.w * s + q.ph + .5 * Math.sin(t * 1.4 + q.ph), wh = s * (.45 * ring(t - HIT - s * .12, 4, 17) + .3 * ring(t - POP - .05 - s * .12, 4, 16) + .06 * Math.sin(t * 2.1 + s * 5 + q.ph));
            return [b.x + r * Math.cos(a) + wh, b.y - y * (1 - .06 * Math.sin(t * 3 + q.ph)), b.z + r * .8 * Math.sin(a), .25 * Math.sin(a), .95, .15]; }); }
        const o = new T.Object3D(); conf.visible = t > HIT; if (conf.visible) { CF.forEach((c, i) => { const x = Math.max(0, t - HIT - c.d), k = 3.2, e = (1 - Math.exp(-k * x)) / k, vt = 6.2; o.position.set(c.a.x + c.vx * e + .25 * Math.sin(x * 5 + c.f), c.a.y + (c.vy + vt) * e - vt * x, c.a.z); o.rotation.set(c.f + c.w[0] * x, c.w[1] * x, c.w[2] * x); o.scale.setScalar(c.s * smooth(x, 0, .05)); o.updateMatrix(); conf.setMatrixAt(i, o.matrix); }); conf.instanceMatrix.needsUpdate = true; }
        /* a little lens blur for what hangs close to the camera: each time sample looks from a slightly different spot */
        if (n > 1) for (const b of X) if (b.z > 3) { const r = .012 * (b.z - 2) * S.sizeAt(b.z); b.m.position.x += Math.cos(ja) * r * jr; b.m.position.y += Math.sin(ja) * r * jr; }
      },
      after(t) { const k = shake(t); document.getElementById("shake").style.transform = `translate(0px,${k.y.toFixed(2)}px) scale(${k.sc.toFixed(4)})`; },
    };
  },
});
