/* mosaic_flood: the shot breaks into thousands of real tiles laid in rings around the head. Wave after wave they flip over and
   land as stone, glass and gold (the person in coloured stone and glass, the room in a gold halo); at the big hit the words
   slam down in raised blue glass tiles and a press wave runs through the floor. At the second hit clear water floods up
   over the mosaic: the tiles waver under it, caustics play on the gold, and petals ride in on the surface, one landing
   with a ripple. The tiles keep their colours from the live picture, so the person keeps talking in stone. Original work. */
Stage3D.define("mosaic_flood", {
  duration: 3.7,
  css: "#clip{display:none}",
  fonts: [["Archivo Black", "../../../themes/modern/fonts/files/ArchivoBlack-Regular.ttf"]],
  defaults: { word: "BIT BY BIT", gold: "#D9A938", wordColor: "#1B86AA", outline: "#14202B", grout: "#3B342D", water: "#7FD3C8", petal: "#E58C95" },
  setup(V, M) {
    const T = THREE, { cl, lerp, smooth, ring, hash, prog, outCubic, outBack } = M, PI = Math.PI;
    const Z0 = .4, TH = .075, HIT = 1.70, WET = 2.62, MINI = [2.16, 3.07];
    let tiles = [], mesh, mortar, water, petals = [], wordC, wordData, wordBox = { x: 90, y: 1150, w: 900, h: 300 }, aWord, aShow, tmp = {};
    const U = { ftx: { value: null }, mkx: { value: null }, uGold: { value: new T.Color(V.gold) }, uWordC: { value: new T.Color(V.wordColor) },
      uLevel: { value: 3000 }, uT: { value: 0 }, uWater: { value: new T.Color(V.water) }, uGlint: { value: 0 }, uDrop: { value: new T.Vector3(0, 0, -9) } };

    /* ---------- the tile layout: rings around a fixed point near where faces sit, small tiles inside, larger outside ---------- */
    function layout() {
      const C = [540, 720], R = M.rng(7), out = [];
      let r = 0;
      while (r < 1560) {
        const s = r < 10 ? 16 : lerp(15, 23, smooth(r, 380, 1050)), rc = r + s / 2, n = Math.max(3, Math.round(2 * PI * rc / s)), off = R();
        for (let j = 0; j < n; j++) {
          const th = (j + off + (R() - .5) * .18) / n * 2 * PI, x = C[0] + rc * Math.cos(th), y = C[1] + rc * Math.sin(th);
          if (x < -25 || x > 1105 || y < -25 || y > 1945) { R(); R(); R(); continue; }
          const phi = Math.atan2(-Math.cos(th), -Math.sin(th)) + (R() - .5) * .16;          // world angle of the tile's long side (tangent of the ring)
          out.push({ x, y, phi, w: 2 * PI * rc / n * (.9 + R() * .12), h: s * (.92 + R() * .1), hs: R(), ax: R() * PI, L: .25 + 1.7 * Math.pow(R(), 5), jt: R(), tx: (R() - .5) * .09, ty: (R() - .5) * .09 });
        }
        r += s;
      }
      return out;
    }

    /* ---------- the word, drawn once: white on black; tiles whose centre falls on it turn into raised blue glass ---------- */
    function drawWord(two) {
      const W = 900, H = two ? 340 : 170, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d", { willReadFrequently: true });
      x.fillStyle = "#000"; x.fillRect(0, 0, W, H); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "alphabetic";
      const word = String(V.word).toUpperCase().trim(), parts = word.split(/\s+/);
      let lines = [word];
      x.font = '200px "Archivo Black"';
      if (two && parts.length > 1) {                                           // two lines, as even as possible
        let best = null; for (let k = 1; k < parts.length; k++) { const a = parts.slice(0, k).join(" "), b = parts.slice(k).join(" "), m = Math.max(x.measureText(a).width, x.measureText(b).width); if (!best || m < best.m) best = { a, b, m }; }
        lines = [best.a, best.b];
      }
      const gap = 26, cap = (H - 12 - gap * (lines.length - 1)) / lines.length;
      lines.forEach((s, i) => { let px = cap / .72; x.font = `${px}px "Archivo Black"`; const w = x.measureText(s).width; if (w > W * .98) { px *= W * .98 / w; x.font = `${px}px "Archivo Black"`; }
        const capH = px * .72, y0 = 6 + i * (cap + gap) + cap / 2 + capH / 2;
        x.fillText(s, W / 2, y0); x.lineJoin = "round"; x.lineWidth = px * .022; x.strokeStyle = "#fff"; x.strokeText(s, W / 2, y0); });
      return { W, H, data: x.getImageData(0, 0, W, H).data };
    }
    let W1, W2;
    const wordAt = (px, py) => { const w = wordC, u = (px - wordBox.x) / wordBox.w * w.W, v = (py - wordBox.y) / wordBox.h * w.H; if (u < 0 || v < 0 || u >= w.W || v >= w.H) return 0; return w.data[(Math.floor(v) * w.W + Math.floor(u)) * 4] / 255; };
    /* where the words go: one line on top when there is room above the hair, else two lines on the chest under the chin.
       Fixed rows, so the face detector's jitter does not move them. */
    function placeWord(h) {
      const top = cl(h.top, 150, 1500), chin = cl(h.y + .5 * cl(h.h, 200, 1100), 400, 1800);
      if (top - 232 >= 110) { wordC = W1; wordBox = { x: 75, y: 232, w: 870, h: 870 * W1.H / W1.W }; }
      else { wordC = W2; const H = 870 * W2.H / W2.W, y = cl(chin + 40, 700, 1495 - H); wordBox = { x: 75, y, w: 870, h: H }; }
    }

    /* ---------- tile shader: front = the shot, back = stone / glass / gold from the live picture ---------- */
    function tileMat() {
      const m = new T.MeshStandardMaterial({ color: "#ffffff", roughness: .5, metalness: 0, envMapIntensity: 1.25 });
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, U);
        s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
attribute vec2 aHome; attribute vec4 aInfo; attribute float aWord, aShow;
uniform sampler2D ftx, mkx; uniform vec3 uGold, uWordC;
varying vec3 vArt, vWordC; varying float vMetal, vGlass, vSide, vHash, vWord; varying vec2 vPh;
vec3 srgb2lin(vec3 c){ return pow(c, vec3(2.2)); }
vec3 lin2srgb(vec3 c){ return pow(max(c,0.), vec3(1./2.2)); }`).replace("#include <begin_vertex>", `#include <begin_vertex>
  vSide = normal.z; vHash = aInfo.w; vWord = aWord;
  float ca = cos(aInfo.x), sa = sin(aInfo.x); vec2 lp = position.xy * aInfo.yz * aShow;
  vec2 ow = vec2(ca*lp.x - sa*lp.y, sa*lp.x + ca*lp.y);
  vec2 px = aHome + vec2(ow.x, -ow.y);
  vPh = vec2(px.x/1080., 1. - px.y/1920.);
  vec2 hu = vec2(aHome.x/1080., 1. - aHome.y/1920.), d = vec2(3.5/1080., 3.5/1920.);
  vec3 c = (texture2D(ftx, hu).rgb*2. + texture2D(ftx, hu+vec2(d.x,0.)).rgb + texture2D(ftx, hu-vec2(d.x,0.)).rgb + texture2D(ftx, hu+vec2(0.,d.y)).rgb + texture2D(ftx, hu-vec2(0.,d.y)).rgb) / 6.;
  float m = smoothstep(.3, .7, texture2D(mkx, clamp(hu, .002, .998)).r);
  /* stone: a little more contrast and colour, a few steps of tone, every tile its own shade */
  vec3 g = lin2srgb(c); float l = dot(g, vec3(.299,.587,.114)); g = mix(vec3(l), g, 1.28); g = (g - .5) * 1.12 + .5;
  g = floor(g * 9. + .35 + .3*(aInfo.w-.5)) / 9.; g *= .9 + .2*fract(aInfo.w*13.7);
  vec3 stone = srgb2lin(clamp(g, 0., 1.));
  vec3 gold = uGold * (.72 + .5*fract(aInfo.w*7.3)); gold.g *= .93 + .1*fract(aInfo.w*3.1); gold.b *= .8 + .4*fract(aInfo.w*5.9);
  vGlass = step(fract(aInfo.w*29.3), .3) * m;
  vArt = mix(gold, stone, m); vMetal = 1. - m;
  vWordC = uWordC * (.75 + .5*fract(aInfo.w*17.1));`);
        s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
uniform sampler2D ftx; uniform float uLevel, uT, uGlint; uniform vec3 uWater, uDrop;
varying vec3 vArt, vWordC; varying float vMetal, vGlass, vSide, vHash, vWord; varying vec2 vPh;
vec3 gEm; float gR, gM;
vec2 hh2(vec2 p){ p = vec2(dot(p, vec2(127.1,311.7)), dot(p, vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float a = hh2(i).x, b = hh2(i+vec2(1,0)).x, c = hh2(i+vec2(0,1)).x, d = hh2(i+vec2(1,1)).x; return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
/* caustics: ridges of two warped noise fields, bright where both are */
float caus(vec2 p, float t){ vec2 w = .45*vec2(vn(p*.9 + t*.5), vn(p*.9 + 7. - t*.45));
  float a = 1. - abs(vn(p*1.6 + w*2.2 + vec2(t*.35, t*.22))*2. - 1.), b = 1. - abs(vn(p*2.1 - w*2. + vec2(-t*.3, t*.33) + 5.)*2. - 1.);
  return pow(a, 10.) + pow(b, 10.) + 2.*pow(a*b, 6.); }`).replace("#include <map_fragment>", `{
  vec3 photo = texture2D(ftx, vPh).rgb;
  float front = smoothstep(.25, .6, vSide), back = smoothstep(-.25, -.6, vSide);
  vec3 art = vArt * mix(.72, 1., back);
  /* a word tile flips twice: to gold with its neighbours, then over again to blue glass at the hit */
  float wf = vWord * step(1.3, uT) * front;
  diffuseColor.rgb = mix(mix(art, photo*.18, front), vWordC, wf);
  gEm = photo * .86 * front * (1. - wf) + vArt * vGlass * .1 * back + vWordC * .12 * wf;
  gR = mix(mix(.6 + .2*vHash, .2, vMetal), .07, vGlass); gR = mix(gR, .5, front); gR = mix(gR, .06, wf); gM = vMetal * .97 * (1. - front);
  /* under the water: a cool tint and moving caustics */
  float py = 1920. - gl_FragCoord.y, wet = smoothstep(uLevel - 8., uLevel + 30., py);
  if (wet > 0.) { float t = uT; vec2 q = gl_FragCoord.xy / 110.; float c = caus(q, t);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.88, 1.06, 1.04) * 1.08, wet);
    gEm += (diffuseColor.rgb * 1.3 + .03) * vec3(1., .98, .9) * c * wet + uWater * .03 * wet; }
  gEm += vec3(1., .85, .5) * uGlint * vMetal * back * pow(fract(vHash*41.3), 6.) * 2.5;
}`).replace("#include <roughnessmap_fragment>", "float roughnessFactor = gR;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = gM;")
          .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += gEm;");
      };
      m.customProgramCacheKey = () => "mosaic-tile"; return m;
    }

    /* ---------- the water surface: tinted, glinting, a foam line where it climbs, a ring where a petal lands ---------- */
    const WV = `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
    const WF = `uniform float uLevel, uT; uniform vec3 uWater, uDrop; varying vec2 vU;
float n2(vec2 p){ return sin(p.x*.031 + uT*2.3 + sin(p.y*.023 - uT*1.4)*2.) * .5 + sin(p.y*.027 + uT*1.7 + sin(p.x*.029 + uT)*1.6) * .5 + sin((p.x+p.y)*.06 - uT*3.1) * .2; }
vec4 done(vec3 c, float a){ c = clamp(c, 0., 1.); return vec4(pow(c, vec3(1./2.2)) * a, a); }
void main(){ vec2 p = vec2(vU.x*1080., (1.-vU.y)*1920.);
  float L = uLevel + 9.*sin(p.x*.017 + uT*7.) + 6.*sin(p.x*.041 - uT*5.);
  if (p.y < L - 14.) { gl_FragColor = vec4(0.); return; }
  float e = 2.; vec2 g = vec2(n2(p+vec2(e,0.)) - n2(p-vec2(e,0.)), n2(p+vec2(0.,e)) - n2(p-vec2(0.,e))) / (2.*e);
  float r = length(p - uDrop.xy), age = uT - uDrop.z, R = age * 420., band = age > 0. ? exp(-pow((r - R)/16., 2.)) * exp(-age*1.6) : 0.;
  g += normalize(p - uDrop.xy + .001) * band * .05 * sin((r - R) * .3);
  vec3 n = normalize(vec3(-g * 14., 1.)), l = normalize(vec3(-.45, .55, .7)), h = normalize(l + vec3(0., 0., 1.));
  float sp = pow(max(dot(n, h), 0.), 900.) * 1.4 + pow(max(dot(n, h), 0.), 30.) * .06;
  float foam = smoothstep(26., 3., abs(p.y - L)) * (.6 + .4*sin(p.x*.13 + uT*9.)*sin(p.x*.051 - uT*4.)) + smoothstep(60., 0., p.y - L) * step(L, p.y) * .25, under = smoothstep(L - 4., L + 40., p.y);
  vec3 c = uWater; float a = .08 * under;
  c = mix(c, vec3(1.), clamp(sp + foam + band*.4, 0., 1.)); a = clamp(a + sp*.8*under + foam*.85 + band*.25, 0., 1.);
  gl_FragColor = done(c, a); }`;

    /* ---------- a rose petal: cupped, a paler heart ---------- */
    function petalGeo() {
      const sh = new T.Shape(); sh.moveTo(0, -.55); sh.bezierCurveTo(.2, -.42, .36, .1, .22, .44); sh.quadraticCurveTo(.1, .56, 0, .45); sh.quadraticCurveTo(-.1, .56, -.22, .44); sh.bezierCurveTo(-.36, .1, -.2, -.42, 0, -.55);
      const g = new T.ShapeGeometry(sh, 18), p = g.attributes.position, col = [];
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 1.1 * x * x + .15 * (y + .5) * (y + .5)); const k = cl((y + .55) / 1.1), e = cl(Math.abs(x) / .3); col.push(lerp(1.15, .95, k) * (1 - .12 * e), lerp(1.1, .9, k) * (1 - .15 * e), lerp(1.05, .92, k) * (1 - .1 * e)); }
      g.setAttribute("color", new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
    }

    return {
      fov: 40, wallShadow: 0, personCasts: false, light: [-6, 9, 16], lightPower: 2.3, shadowBlur: 3, shadowSize: 2048, shadowArea: 11, envIntensity: 1, fill: .35,
      samples: (t) => (t < 1.95 ? 3 : t > 2.55 && t < 3.15 ? 3 : 2), shutter: .5,
      build(S) {
        W1 = drawWord(false); W2 = drawWord(true); wordC = W1;
        /* the words: small square tiles of blue glass on a straight grid, laid on top of the mosaic */
        const lg = Stage3D.roundedBox(1, 1, 1, .22, 1), R2 = M.rng(33), wc = new T.Color(V.wordColor), cc = new T.Color();
        for (const Wv of [W1, W2]) {
          const cell = 12, k = Wv.W / 870, cells = [];
          for (let y = cell / 2; y < 870 * Wv.H / Wv.W; y += cell) for (let x = cell / 2; x < 870; x += cell) {
            const cov = (ox, oy) => { let n = 0; for (const [a, b] of [[0, 0], [-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) { const u = Math.floor((x + (a + ox) * cell) * k), v = Math.floor((y + (b + oy) * cell) * k); if (u >= 0 && v >= 0 && u < Wv.W && v < Wv.H && Wv.data[(v * Wv.W + u) * 4] > 127) n++; } return n; };
            const n = cov(0, 0); let edge = false; if (n < 3) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (cov(a, b) >= 3) edge = true;
            if (n >= 3 || edge) cells.push({ x: x + (R2() - .5) * 1.6, y: y + (R2() - .5) * 1.6, r: (R2() - .5) * .14, h: R2(), ax: R2() * 6.28, edge });
          }
          const lm = new T.InstancedMesh(lg, new T.MeshStandardMaterial({ color: "#ffffff", roughness: .07, metalness: .05, envMapIntensity: 1.8, emissive: wc, emissiveIntensity: .12 }), Math.max(1, cells.length));
          cells.forEach((c, i) => { if (c.edge) cc.set(V.outline).offsetHSL(0, 0, (R2() - .5) * .04); else cc.copy(wc).offsetHSL((R2() - .5) * .03, (R2() - .5) * .1, (R2() - .5) * .1); lm.setColorAt(i, cc); });
          lm.castShadow = lm.receiveShadow = true; lm.frustumCulled = false; S.scene.add(lm); Wv.mesh = lm; Wv.cells = cells;
        }
        U.ftx.value = S.footage.tex; U.mkx.value = S.mask;
        tiles = layout(); const N = tiles.length;
        const geo = Stage3D.roundedBox(1, 1, 1, .2, 1), home = new Float32Array(N * 2), info = new Float32Array(N * 4);
        tiles.forEach((d, i) => { home[i * 2] = d.x; home[i * 2 + 1] = d.y; info.set([d.phi, d.w * .86 / 1, d.h * .86, d.hs], i * 4); });
        const ig = geo;
        ig.setAttribute("aHome", new T.InstancedBufferAttribute(home, 2)); ig.setAttribute("aInfo", new T.InstancedBufferAttribute(info, 4));
        aWord = new T.InstancedBufferAttribute(new Float32Array(N), 1); aShow = new T.InstancedBufferAttribute(new Float32Array(N).fill(1), 1); ig.setAttribute("aWord", aWord); ig.setAttribute("aShow", aShow);
        mesh = new T.InstancedMesh(ig, tileMat(), N);
        mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; S.scene.add(mesh);
        /* the mortar bed */
        const mt = Stage3D.canvasTex(512, 512, (x, w, h) => { x.fillStyle = V.grout; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = hash(i, 3); x.fillStyle = v < .5 ? `rgba(0,0,0,${.18 * hash(i, 4)})` : `rgba(255,240,220,${.12 * hash(i, 5)})`; x.fillRect(w * hash(i, 1), h * hash(i, 2), 1 + 2 * hash(i, 6), 1 + 2 * hash(i, 7)); } });
        mt.wrapS = mt.wrapT = T.RepeatWrapping; mt.repeat.set(6, 10);
        const k = S.sizeAt(Z0 - TH * .6);
        mortar = new T.Mesh(new T.PlaneGeometry(10.8 * k * 1.06, 19.2 * k * 1.06), new T.MeshStandardMaterial({ map: mt, roughness: .95, metalness: 0 }));
        mortar.position.z = Z0 - TH * .6; mortar.receiveShadow = true; S.scene.add(mortar);
        /* water */
        const kw = S.sizeAt(1.1); water = new T.Mesh(new T.PlaneGeometry(10.8 * kw * 1.04, 19.2 * kw * 1.04), new T.ShaderMaterial({ vertexShader: WV, fragmentShader: WF, uniforms: U, transparent: true, depthWrite: false, toneMapped: false }));
        water.position.z = 1.1; water.renderOrder = 5; S.scene.add(water);
        /* petals: where they ride in from, where they drift (px), away from the face */
        const pg = petalGeo(), R = M.rng(21);
        const spots = [[150, 1560, -1], [930, 1420, 1], [110, 1080, -1], [980, 900, 1], [260, 1800, -1], [820, 1760, 1], [70, 600, -1], [1010, 520, 1], [560, 1850, 1]];
        spots.forEach((p, i) => { const m = new T.Mesh(pg, new T.MeshStandardMaterial({ color: new T.Color(V.petal).offsetHSL((R() - .5) * .03, 0, (R() - .5) * .08), vertexColors: true, roughness: .55, side: T.DoubleSide }));
          m.castShadow = true; S.scene.add(m); petals.push({ m, x: p[0], y: p[1], side: p[2], s: .75 + R() * .5, d: .05 * i + R() * .1, r: R() * 6.28, sp: (R() - .5) * 1.6, ph: R() * 6.28 }); });
      },
      update(t, S) {
        const h = S.head, k0 = S.sizeAt(Z0), hx = cl(h.x, 150, 930), hy = cl(h.y, 300, 1500), hw = cl(h.w, 160, 900);
        placeWord(h); U.uT.value = t;
        /* water level (px from the top): floods up from the bottom at the second hit */
        const lev = t < WET ? 3000 : lerp(1990, -60, outCubic(prog(t, WET, 3.02))); U.uLevel.value = lev;
        U.uGlint.value = Math.exp(-Math.abs(t - MINI[0]) * 9) + .8 * Math.exp(-Math.abs(t - HIT - .05) * 10);
        const drop = [hx + 330 > 960 ? hx - 330 : hx + 330, cl(hy + .9 * hw, 1150, 1600)]; U.uDrop.value.set(drop[0], drop[1], MINI[1]);
        const gap = lerp(.97, .86, outCubic(prog(t, 0, .4)));
        const m4 = tmp.m || (tmp.m = new T.Matrix4()), q = tmp.q || (tmp.q = new T.Quaternion()), qa = tmp.qa || (tmp.qa = new T.Quaternion()), qz = tmp.qz || (tmp.qz = new T.Quaternion()),
          ax = tmp.ax || (tmp.ax = new T.Vector3()), Zv = tmp.z || (tmp.z = new T.Vector3(0, 0, 1)), sc = tmp.sc || (tmp.sc = new T.Vector3()), p = tmp.p || (tmp.p = new T.Vector3()), qt = tmp.qt || (tmp.qt = new T.Quaternion()), E = tmp.E || (tmp.E = new T.Euler());
        const wave = (x, y) => t < WET ? [0, 0] : [4.5 * Math.sin(y * .021 + t * 4.1) + 2.5 * Math.sin((x + y) * .013 - t * 3.3), 4 * Math.sin(x * .019 - t * 3.7) + 2 * Math.cos((x - y) * .017 + t * 2.9)];
        let changed = false;
        for (let i = 0; i < tiles.length; i++) {
          const d = tiles[i], w = 0;
          /* when it flips: the far room first, the face last, the words on the hit */
          const ex = (d.x - hx) / (hw * .9), ey = (d.y - hy) / (hw * 1.25), dist = Math.sqrt(ex * ex + ey * ey);
          let tf = cl(1.36 - .5 * Math.min(dist, 2.9) + (d.jt - .5) * .24, -.12, 1.38), dur = .3, L = d.L;
          const t2 = 1.44 + (d.x / 1080) * .1 + d.jt * .03; if (w) tf = Math.min(tf, 1.0);
          const u = cl((t - tf) / dur); let ang = PI * (u < 1 ? outBack(u, 1.25) : 1) + (u >= 1 ? ring(t - tf - dur, 9, 26) * .22 : 0);
          let z = Z0 + L * Math.sin(PI * Math.min(u, 1));
          if (w) { const u2 = cl((t - t2) / .24); ang += PI * (u2 < 1 ? outBack(u2, 1.3) : 1) + (u2 >= 1 ? ring(t - t2 - .24, 10, 30) * .25 : 0); z += (1.5 + d.L * .4) * Math.sin(PI * u2) + .07 * smooth(t, t2 + .17, t2 + .24); }
          /* press wave from the face at the hit, and a softer one at the small hits */
          const rr = Math.hypot(d.x - hx, (d.y - hy) * .8);
          z += .16 * Math.exp(-Math.pow((rr - (t - HIT) * 1500) / 90, 2)) * (t > HIT ? Math.exp(-(t - HIT) * 2) : 0) + .06 * Math.exp(-Math.pow((rr - (t - MINI[0]) * 1300) / 80, 2)) * (t > MINI[0] ? 1 : 0);
          const r2 = Math.hypot(d.x - drop[0], d.y - drop[1]); if (t > MINI[1]) z += .05 * Math.exp(-Math.pow((r2 - (t - MINI[1]) * 420) / 30, 2)) * Math.exp(-(t - MINI[1]) * 1.6);
          let [dx, dy] = wave(d.x, d.y); const under = smooth(d.y, lev - 10, lev + 40); dx *= under; dy *= under;
          if (t > MINI[1]) { const b = Math.exp(-Math.pow((r2 - (t - MINI[1]) * 420) / 22, 2)) * Math.exp(-(t - MINI[1]) * 1.6) * 7; dx += (d.x - drop[0]) / (r2 + 1) * b; dy += (d.y - drop[1]) / (r2 + 1) * b; }
          p.copy(S.at(d.x + dx, d.y + dy, z));
          qz.setFromAxisAngle(Zv, d.phi); ax.set(Math.cos(d.ax), Math.sin(d.ax), 0); qa.setFromAxisAngle(ax, ang); E.set(d.tx * smooth(u, .6, 1), d.ty * smooth(u, .6, 1), 0); qt.setFromEuler(E);
          q.copy(qz).multiply(qa).multiply(qt);
          const k = S.sizeAt(z) / 100, g = u > 0 && u < 1 ? gap * (1 - .06 * Math.sin(PI * u)) : gap;
          sc.set(d.w * k * g, d.h * k * g, TH); m4.compose(p, q, sc); mesh.setMatrixAt(i, m4);
        }
        mesh.instanceMatrix.needsUpdate = true;
        /* the word tiles fly in and slam down on the hit, left to right */
        for (const Wv of [W1, W2]) { const on = Wv === wordC; Wv.mesh.visible = on; if (!on) continue;
          Wv.cells.forEach((c, i) => { const t0 = 1.44 + (c.x / 870) * .06 + c.h * .02, u = cl((t - t0) / .26), e = u * u;
            const z = u <= 0 ? 9 : lerp(4 + 5 * c.h, Z0 + TH * 1.05, e) + (u >= 1 ? .05 * ring(t - t0 - .26, 9, 30) : 0), ang = (1 - e) * 5;
            p.copy(S.at(wordBox.x + c.x + (c.x - 435) * (1 - e) * .5, wordBox.y + c.y + (c.y - 90 + (c.h - .5) * 300) * (1 - e) * .8, z)); ax.set(Math.cos(c.ax), Math.sin(c.ax), .3).normalize(); qa.setFromAxisAngle(ax, ang); qz.setFromAxisAngle(Zv, c.r); q.copy(qz).multiply(qa);
            const kk = S.sizeAt(Z0) / 100 * (u <= 0 ? 0 : 1); sc.set(10.4 * kk, 10.4 * kk, TH * 1.05); m4.compose(p, q, sc); Wv.mesh.setMatrixAt(i, m4); });
          Wv.mesh.instanceMatrix.needsUpdate = true; }
        const sh = aShow.array; if (sh[0] !== gap / .86) { sh.fill(gap / .86); aShow.needsUpdate = true; }   // the photo pieces stay the size of the tiles
        water.visible = t > WET - .02;
        /* petals ride in on the flood and drift, bobbing; one lands at the small hit */
        petals.forEach((pt, i) => {
          const a = t - WET - pt.d, on = a > 0; pt.m.visible = on; if (!on) return;
          const e = outCubic(cl(a / .7)), sx = pt.x + pt.side * (1 - e) * 420 + 18 * Math.sin(t * 1.3 + pt.ph), sy = pt.y + (1 - e) * 260 + 10 * Math.sin(t * 1.7 + pt.ph);
          let z = 1.16 + .05 * Math.sin(t * 3 + pt.ph);
          if (i === 0) { const f = cl((t - (MINI[1] - .45)) / .45); z = lerp(5.5, 1.16, f * f); pt.m.visible = t > MINI[1] - .45; p.copy(S.at(drop[0] + (1 - f) * 90, drop[1] - (1 - f) * 260, z)); }
          else p.copy(S.at(sx, Math.max(sy, lev + 30), z));
          pt.m.position.copy(p); pt.m.rotation.set(.35 * Math.sin(t * 2 + pt.ph), .3 * Math.cos(t * 1.7 + pt.ph), pt.r + pt.sp * a); pt.m.scale.setScalar(pt.s * 1.3 * S.sizeAt(z));
        });
      },
      after(t) {
        const a = (t >= HIT - .02 ? 13 * Math.exp(-(t - HIT + .02) * 10) : 0) + (t >= WET ? 7 * Math.exp(-(t - WET) * 8) : 0) + (t >= MINI[0] ? 3 * Math.exp(-(t - MINI[0]) * 14) : 0) + (t >= MINI[1] ? 3 * Math.exp(-(t - MINI[1]) * 14) : 0);
        document.getElementById("shake").style.transform = a < .05 ? "none" : `translate(${(a * Math.sin(t * 97)).toFixed(2)}px,${(a * Math.cos(t * 121)).toFixed(2)}px) scale(${(1.004 + a * .0016).toFixed(5)})`;
      },
    };
  },
});
