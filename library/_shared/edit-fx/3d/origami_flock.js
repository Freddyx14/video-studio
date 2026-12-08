/* origami_flock: a washi sheet in front of the person folds itself, step by step, into a crane that takes off over the head; at the big
   hit a flock of paper cranes bursts out and circles the person (behind the head, then low in front), two cranes carry a cord with two
   rows of self-folding paper letters, at the second hit a wave of rolls flashes the foil side through the flock, and one crane lands on
   the shoulder. Original work. */
Stage3D.define("origami_flock", {
  duration: 3.7,
  defaults: { word1: "NO APPS.", word2: "JUST FOLD.", color1: "#D8321C", color2: "#26385F", color3: "#E5A11A", color4: "#2A9466", foil: "#E2A93B" },
  setup(V, M) {
    const { cl, lerp, smooth, ring, spring, hash, outExpo, outBack, outCubic, inCubic, inOut } = M;
    const { canvasTex } = Stage3D, T = THREE, PI = Math.PI; let S = null;
    const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), AX = v3(1), AY = v3(0, 1), AZ = v3(0, 0, 1);

    /* ------------------------------------------------------------------ timing (source seconds) */
    const PEAK = 1.70, HIT = 2.62, LAND = 3.0, MINI = [2.16, 3.07];
    const F1 = [.10, .30], F2 = [.38, .58], F3 = [.64, .79], F4 = [.84, 1.0], SW = 1.0, F5 = [1.04, 1.22], F6 = [1.24, 1.44];      // the folds
    const HERO = 5.6, REP = 1.35;                                                                         // side of the sheet (units), pattern repeats per side
    let SHOULDER = [936, 1300];                                                                          // where the last bird lands (px), from the head every frame
    /* the layout around this frame's head (px): everything that sat beside, under or on the person follows it, clamped to the frame */
    const L = { hx: 540, hy: 800, dy: 0, sy: 1370, sx: 575, fs: 1 };
    function layout(h) {
      const hx = cl(h.x, 260, 820), hy = cl(h.y, 520, 1250); L.hx = hx; L.hy = hy; L.dy = hy - 800;
      HEAD = [hx - 90, hy]; SHOULDER = [cl(hx + 400, 700, 960), cl(hy + 520, 1150, 1650)];
      L.sx = cl(hx + 35, 380, 700); L.sy = cl(1370 + .95 * L.dy, 1250, 1650); L.fs = cl(1 - (L.sy - 1370) / 900, .76, 1);       // the sheet: in front of the chest, smaller when the face is large and low
    }

    /* ------------------------------------------------------------------ washi papers: colour + a map with r = foil */
    const PT = 512, hex = (c, l = 0) => { const q = new T.Color(c), h = {}; q.getHSL(h); q.setHSL(h.h, h.s, cl(h.l + l)); return "#" + q.getHexString(); };
    const PAT = {
      waves: (c, w) => { const r = w / 8; for (let j = -1; j <= 17; j++) for (let i = -1; i <= 4; i++) { const x = (i + (j & 1 ? .5 : 0)) * 2 * r, y = j * r / 2 + r; c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore(); for (const k of [.96, .62, .28]) { c.beginPath(); c.arc(x, y, r * k, 0, 7); c.stroke(); } } },
      stars: (c, w) => { const a = w / 4; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const L = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo((i + x1) * a, (j + y1) * a); c.lineTo((i + x2) * a, (j + y2) * a); c.stroke(); };
          L(0, 0, 1, 1); L(1, 0, 0, 1); L(0, 0, 1, 0); L(0, 0, 0, 1); L(0, 0, .5, .21); L(.5, .21, 1, 0); L(.5, .21, .5, .79); L(0, 1, .5, .79); L(.5, .79, 1, 1); L(0, 0, .21, .5); L(.21, .5, 0, 1); L(.21, .5, .79, .5); L(1, 0, .79, .5); L(.79, .5, 1, 1); } },
      stripes: (c, w) => { for (let i = 0; i < 8; i++) { c.fillRect(i * w / 8, 0, w / 22, w); c.fillRect(i * w / 8 + w / 15, 0, w / 130, w); } },
      dots: (c, w) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { c.beginPath(); c.arc((i + (j % 2 ? .75 : .25)) * w / 4, (j + .5) * w / 8, w / 34, 0, 7); c.fill(); } },
      flakes: (c, w) => { for (let i = 0; i < 150; i++) { const x = w * hash(i, 1), y = w * hash(i, 2), r = w * (.004 + .016 * hash(i, 3) ** 2); for (const [a, b] of [[0, 0], [w, 0], [0, w], [-w, 0], [0, -w]]) { c.beginPath(); for (let k = 0; k < 5; k++) { const q = k * 1.257 + i; c.lineTo(x + a + Math.cos(q) * r * (.6 + hash(i, k + 5)), y + b + Math.sin(q) * r * (.6 + hash(i, k + 9))); } c.fill(); } } },
      plain: () => {} };
    function paper(base, pat, ink, foil, lw = 5) {
      const layer = document.createElement("canvas"); layer.width = layer.height = PT; const x = layer.getContext("2d"); x.fillStyle = x.strokeStyle = ink; x.lineWidth = lw; x.lineJoin = "round"; PAT[pat](x, PT);
      const col = canvasTex(PT, PT, (c, w) => { c.fillStyle = base; c.fillRect(0, 0, w, w); c.drawImage(layer, 0, 0); const d = c.getImageData(0, 0, w, w); for (let i = 0; i < w * w; i++) { const n = 1 + .07 * (hash(i % w, (i / w) | 0) - .5) + .05 * (hash((i % w) >> 2, (i / w) >> 2) - .5); for (let k = 0; k < 3; k++) d.data[i * 4 + k] *= n; } c.putImageData(d, 0, 0);
        for (let i = 0; i < 260; i++) { const X = PT * hash(i, 21), Y = PT * hash(i, 22), q = hash(i, 23) * 6.3, l = 8 + 34 * hash(i, 24); c.strokeStyle = (i % 3 ? "rgba(255,255,255," : "rgba(0,0,0,") + .22 * hash(i, 25) + ")"; c.lineWidth = .7 + .8 * hash(i, 26); c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + l * Math.cos(q) + 6, Y + l * Math.sin(q), X + 1.8 * l * Math.cos(q + .5), Y + 1.8 * l * Math.sin(q + .5)); c.stroke(); } });
      const map = canvasTex(PT, PT, (c, w) => { c.fillStyle = "#000"; c.fillRect(0, 0, w, w); if (foil) { const f = document.createElement("canvas"); f.width = f.height = w; const g = f.getContext("2d"); g.drawImage(layer, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#f00"; g.fillRect(0, 0, w, w); c.drawImage(f, 0, 0); } }, false);
      for (const t of [col, map]) t.wrapS = t.wrapT = T.RepeatWrapping; return { col, map };
    }
    /* paper material: front/back picture, creases and raw white edges drawn from exact distances, light through the sheet, foil.
       aS: 0 = front on this side (back when seen from behind), 1 = back, 2 = white cut edge */
    const PB = "varying vec3 vD; varying vec3 vT; varying float vS; varying vec2 vP;\n";
    function paperMat(front, back, o = {}) {
      o = Object.assign({ rep: 1, backFoil: 0, edge: .006, crease: .006, tr: .5, rough: .85 }, o);
      const u = { tF: { value: front.col }, tFm: { value: front.map }, tB: { value: back.col }, tBm: { value: back.map }, uRep: { value: o.rep }, uBF: { value: o.backFoil }, uE: { value: o.edge }, uC: { value: o.crease }, uTr: { value: o.tr }, uGlow: { value: 0 }, uRev: { value: 0 } };
      const m = new T.MeshStandardMaterial({ color: "#ffffff", roughness: o.rough, metalness: 0, side: T.DoubleSide, shadowSide: T.DoubleSide, map: front.col });
      m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aD; attribute vec3 aT; attribute float aS; attribute vec2 aP;\n" + PB).replace("#include <begin_vertex>", "#include <begin_vertex>\nvD=aD; vT=aT; vS=aS; vP=aP;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D tF,tFm,tB,tBm; uniform float uRep,uBF,uE,uC,uTr,uGlow,uRev; float gFoil; float gLine;\n" + PB)
          .replace("#include <map_fragment>", `{ vec2 q = vP*uRep; bool und = vS>.5 && vS<1.5; bool bk = und || (!gl_FrontFacing && vS<.5);
     vec4 f1 = texture2D(tF,q), f2 = texture2D(tB,q); float m1 = texture2D(tFm,q).r, m2 = texture2D(tBm,q).r; gFoil = bk ? max(uBF,m2) : m1; vec3 col = bk ? f2.rgb : f1.rgb; if (vS>1.5) { col = vec3(.93,.89,.80); gFoil=0.; }
     vec3 aa = fwidth(vD)+1e-5; vec3 raw = step(1.5,vT), cr = step(.5,vT)*(1.-raw);
     vec3 e = (1.-smoothstep(vec3(uE)-aa*.5, vec3(uE)+aa, vD))*raw; float ed = max(e.x,max(e.y,e.z));
     vec3 c1 = (1.-smoothstep(vec3(0.), vec3(uC)+aa, vD))*cr; float ln = max(c1.x,max(c1.y,c1.z));
     vec3 c2 = exp(-vD/(uC*9.))*cr; float sh = max(c2.x,max(c2.y,c2.z));
     vec3 c3 = exp(-vD/(uC*6.))*cr; gLine = ln + .35*max(c3.x,max(c3.y,c3.z));
     col *= 1.-.16*sh; col = mix(col, mix(col,vec3(1.,.97,.9),.4), ln*.75); gFoil *= 1.-ln; col = mix(col, vec3(.96,.93,.86), ed); gFoil *= 1.-ed; diffuseColor.rgb *= col; }`)
          .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(roughness, .27, gFoil);")
          .replace("#include <metalnessmap_fragment>", "float metalnessFactor = gFoil*.76;")
          .replace("#include <emissivemap_fragment>", `{ totalEmissiveRadiance += diffuseColor.rgb*gFoil*.16; float r = length(vP-.5); float w = exp(-pow((r-uRev)/.11,2.)); totalEmissiveRadiance += vec3(1.,.62,.2)*gLine*uGlow*(step(r,uRev)*.55 + 1.5*w); }`)
          .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
     #if NUM_DIR_LIGHTS > 0
     { float b = max(0., dot(-normal, directionalLights[0].direction)); reflectedLight.directDiffuse += diffuseColor.rgb*directionalLights[0].color*b*uTr*.318; }
     #endif`); };
      m.customProgramCacheKey = () => "washi"; return { m, u };
    }

    /* ------------------------------------------------------------------ faceted meshes: positions change per frame, normals stay flat */
    class Facets {
      constructor(tris, rest, uv) {                                                                      // tris: [a,b,c,[eAB,eBC,eCA],side]; rest: points in rest pose; uv(point index, tri, rest) -> paper coordinates
        this.tris = tris; const n = tris.length * 3, D = new Float32Array(n * 3), E = new Float32Array(n * 3), S = new Float32Array(n), P = new Float32Array(n * 2);
        tris.forEach((t, k) => { const [a, b, c] = [0, 1, 2].map((i) => rest[t[i]]), h = (p, q, r) => v3().subVectors(q, r).cross(v3().subVectors(p, r)).length() / Math.max(1e-6, q.distanceTo(r)), e = t[3] || [0, 0, 0];
          const ab = h(c, a, b), bc = h(a, b, c), ca = h(b, c, a); D.set([0, bc, 0, 0, 0, ca, ab, 0, 0], k * 9);      // distance to the edges AB, BC, CA
          for (let i = 0; i < 3; i++) { E.set(e, k * 9 + i * 3); S[k * 3 + i] = t[4] || 0; const q = uv(t[i], t, rest); P[(k * 3 + i) * 2] = q[0]; P[(k * 3 + i) * 2 + 1] = q[1]; } });
        this.shared = { aD: new T.BufferAttribute(D, 3), aT: new T.BufferAttribute(E, 3), aS: new T.BufferAttribute(S, 1), aP: new T.BufferAttribute(P, 2) }; this.n = n;
      }
      geo() { const g = new T.BufferGeometry(); for (const k in this.shared) g.setAttribute(k, this.shared[k]); g.setAttribute("uv", this.shared.aP); g.setAttribute("position", new T.BufferAttribute(new Float32Array(this.n * 3), 3)); g.setAttribute("normal", new T.BufferAttribute(new Float32Array(this.n * 3), 3)); return g; }
      write(g, p) {
        const P = g.attributes.position.array, N = g.attributes.normal.array; let k = 0;
        for (const t of this.tris) { const a = p[t[0]], b = p[t[1]], c = p[t[2]], ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
          P[k] = a.x; P[k + 1] = a.y; P[k + 2] = a.z; P[k + 3] = b.x; P[k + 4] = b.y; P[k + 5] = b.z; P[k + 6] = c.x; P[k + 7] = c.y; P[k + 8] = c.z; for (let i = 0; i < 9; i += 3) { N[k + i] = x; N[k + i + 1] = y; N[k + i + 2] = z; } k += 9; }
        g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
      }
    }

    /* ------------------------------------------------------------------ the crane (side of the sheet = 1; x beak, y up, z wings). pose: w1 wing root, w2 wing tip bend, neck, tail, head angles, puff */
    const CR = { E: .207, L: .56, NL: .50, HL: .165, TL: .60 };
    const ci = {}; ["O", "Ef", "Er", "K", "RU", "RL", "BU", "BL", "BK", "TU", "TL", "TT"].forEach((k, i) => (ci[k] = i));
    ["P", "N"].forEach((s, q) => ["S", "We", "Wr", "Wc", "Af", "Ac", "Ar", "Tp", "bWe", "bWr", "bWc", "bAf", "bAc", "bAr", "RM", "BM", "TM"].forEach((k, i) => (ci[k + s] = 12 + q * 17 + i)));
    function cranePose(o) {
      const { w1 = .2, w2 = -.15, neck = .95, tail = .82, head = 1.5, puff = 1, twist = 0 } = o, p = [], E = CR.E, hh = lerp(E, .165, puff), b = .075 * puff + .004, kY = -.105;
      const set = (k, x, y, z) => (p[ci[k]] = v3(x, y, z));
      set("O", 0, hh, 0); set("Ef", E, 0, 0); set("Er", -E, 0, 0); set("K", 0, kY, 0);
      /* neck and tail: long narrow folded flaps swinging around the lower body */
      const flap = (hx, hy, a, sx) => { const c = Math.cos(a) * sx, s = Math.sin(a), nx = -s * sx, ny = Math.cos(a); return (l, w, z) => v3(hx + c * l + nx * w, hy + s * l + ny * w, z); };
      const N = flap(.07, -.045, neck, 1), Q = flap(-.07, -.045, tail, -1), thick = lerp(.35, 1, puff);
      const op = smooth(neck, -.6, .4); p[ci.RU] = N(-.02, .075, 0); p[ci.RL] = N(-.05, -.07, 0).lerp(v3(-.01, kY, 0), op); p[ci.BU] = N(CR.NL + .035, .02, 0); p[ci.BL] = N(CR.NL - .03, -.026, 0);
      const ha = neck - head, hc = N(CR.NL, 0, 0); p[ci.BK] = v3(hc.x + Math.cos(ha) * CR.HL, hc.y + Math.sin(ha) * CR.HL, 0);
      p[ci.TU] = Q(-.02, .075, 0); p[ci.TL] = Q(-.05, -.07, 0).lerp(v3(.01, kY, 0), op); p[ci.TT] = Q(CR.TL, 0, 0);
      for (const [s, g] of [["P", 1], ["N", -1]]) {
        p[ci["RM" + s]] = N(0, 0, g * .034 * thick); p[ci["BM" + s]] = N(CR.NL + .005, 0, g * .013 * thick); p[ci["TM" + s]] = Q(0, 0, g * .034 * thick);
        set("S" + s, 0, .004, g * b);
        const a1 = g * twist + w1, a2 = a1 + w2, c1 = Math.cos(a1), s1 = Math.sin(a1), c2 = Math.cos(a2), s2 = Math.sin(a2), L = CR.L, k = .5, rd = .036 * puff, th = .0048;
        const at = (x, r, up) => { const r1 = Math.min(r, L * k), r2 = Math.max(0, r - L * k), q = r > L * k * .99 ? a1 + w2 / 2 : a1; return v3(x, .004 + r1 * s1 + r2 * s2 + up * Math.cos(q), g * (r1 * c1 + r2 * c2 - up * Math.sin(q))); };
        for (const [t, d] of [["", th], ["b", -th]]) { const A = (n, x, r, up) => (p[ci[t + n + s]] = at(x, r, up + d));
          A("We", E, 0, 0); A("Wr", -E, 0, 0); A("Wc", 0, 0, 0); p[ci[t + "Wc" + s]].z += g * b; A("Af", E * (1 - k) - .012, L * k, 0); A("Ac", -.018, L * k, rd); A("Ar", -E * (1 - k) - .024, L * k, 0); }
        p[ci["Tp" + s]] = at(-.035, L, 0);
      }
      return p;
    }
    const craneTris = (() => {
      const rest = cranePose({}), R = [], add = (a, b, c, e, side, hint) => { const A = ci[a], B = ci[b], C = ci[c], n = v3().subVectors(rest[B], rest[A]).cross(v3().subVectors(rest[C], rest[A])); R.push(n.dot(hint) < 0 ? [A, C, B, [e[2], e[1], e[0]], side] : [A, B, C, e, side]); };
      for (const [s, g] of [["P", 1], ["N", -1]]) { const z = v3(0, 0, g), up = v3(0, 1, 0), dn = v3(0, -1, 0), f = (k) => k + s;
        add("O", "Ef", f("S"), [1, 1, 1], 0, v3(0, .6, g)); add("O", f("S"), "Er", [1, 1, 1], 0, v3(0, .6, g)); add("K", "Ef", f("S"), [1, 0, 1], 0, v3(0, -.4, g)); add("K", f("S"), "Er", [1, 0, 1], 0, v3(0, -.4, g));
        /* wing: upper and lower layer, white paper between */
        for (const [t, h, sd] of [["", up, 0], ["b", dn, 1]]) { const w = (k) => t + k + s, tip = f("Tp");
          add(w("We"), w("Wc"), w("Ac"), [0, 1, 0], sd, h); add(w("We"), w("Ac"), w("Af"), [0, 1, 2], sd, h); add(w("Wc"), w("Wr"), w("Ar"), [0, 2, 0], sd, h); add(w("Wc"), w("Ar"), w("Ac"), [0, 1, 1], sd, h); add(w("Af"), w("Ac"), tip, [1, 1, 2], sd, h); add(w("Ac"), w("Ar"), tip, [1, 2, 1], sd, h); }
        add(f("We"), f("Af"), f("bAf"), [0, 0, 0], 2, v3(1, 0, 0)); add(f("We"), f("bAf"), f("bWe"), [0, 0, 0], 2, v3(1, 0, 0)); add(f("Af"), f("Tp"), f("bAf"), [0, 0, 0], 2, v3(1, 0, 0));
        add(f("Wr"), f("Ar"), f("bAr"), [0, 0, 0], 2, v3(-1, 0, 0)); add(f("Wr"), f("bAr"), f("bWr"), [0, 0, 0], 2, v3(-1, 0, 0)); add(f("Ar"), f("Tp"), f("bAr"), [0, 0, 0], 2, v3(-1, 0, 0));
        /* neck, head, tail */
        add("RU", f("RM"), f("BM"), [0, 1, 0], 0, z); add("RU", f("BM"), "BU", [0, 0, 2], 0, z); add("RL", f("RM"), f("BM"), [0, 1, 0], 0, z); add("RL", f("BM"), "BL", [0, 1, 2], 0, z); add("BU", f("BM"), "BK", [1, 1, 2], 0, z); add("BL", f("BM"), "BK", [1, 1, 2], 0, z);
        add("TU", f("TM"), "TT", [0, 1, 2], 0, z); add("TL", f("TM"), "TT", [0, 1, 2], 0, z); }
      return R;
    })();
    const nm = Object.keys(ci).reduce((r, k) => ((r[ci[k]] = k), r), []);
    const craneF = new Facets(craneTris, cranePose({}), (i, t, rest) => { const k = nm[i], p = rest[i], all = t.slice(0, 3).map((q) => nm[q]).join(" ");
      if (/W|A[fcr]|Tp/.test(all)) { const r = /Tp/.test(k) ? CR.L : /A[fcr]/.test(k) ? CR.L / 2 : 0; return [.5 + (p.x + r) * .7071, .5 + (r - p.x) * .7071]; }
      if (/R[ULM]|B[ULMK]|T[ULMT]/.test(all)) { const l = /^R/.test(k) ? 0 : /^BK/.test(k) ? .66 : /^B/.test(k) ? .5 : /TT/.test(k) ? .6 : 0, w = /U/.test(k) ? .07 : /L/.test(k) ? -.07 : 0; return [.5 + (l + w) * .7071, .5 + (l - w) * .7071]; }
      return [.5 + (p.x + p.y) * .7071, .5 + (p.y - p.x) * .7071 + p.z]; });

    /* ------------------------------------------------------------------ the sheet folding: centre O, corners C0 (top) C1 (right) C2 (bottom) C3 (left), edge middles M, points E and Q on the creases.
       Only the corner directions are animated, the edge middles follow exactly (nothing stretches), up to the kite fold */
    const sheetF = (() => {
      const O = 0, C = (i) => 1 + (i & 3), Mi = (i) => 5 + (i & 3), E = (i) => 9 + (i & 3), Q = (i) => 13 + (i & 3), tr = [], h2 = Math.SQRT1_2, rest = []; rest[0] = v3(); const dir = [[0, 1], [1, 0], [0, -1], [-1, 0]];
      for (let i = 0; i < 4; i++) { const [x, y] = dir[i], [a, b] = dir[(i + 1) & 3]; rest[C(i)] = v3(x * h2, y * h2); rest[Mi(i)] = v3((x + a) * h2 / 2, (y + b) * h2 / 2); rest[E(i)] = rest[Mi(i)].clone().multiplyScalar(.5858); rest[Q(i)] = v3(x * .207, y * .207); }
      const add = (a, b, c, e) => { const n = v3().subVectors(rest[b], rest[a]).cross(v3().subVectors(rest[c], rest[a])); tr.push(n.z < 0 ? [a, c, b, [e[2], e[1], e[0]], 0] : [a, b, c, e, 0]); };
      for (let i = 0; i < 4; i++) for (const m of [i, i + 3]) { add(O, Q(i), E(m), [1, 1, 1]); add(Q(i), C(i), E(m), [1, 1, 1]); add(C(i), Mi(m), E(m), [2, 1, 1]); }
      const f = new Facets(tr, rest, (i) => { const p = rest[i]; return [.5 + (p.x + p.y) * h2, .5 + (p.y - p.x) * h2]; }); f.idx = { C, Mi, E, Q }; return f;
    })();
    const rotAbout = (p, a, d, ang) => p.clone().sub(a).applyAxisAngle(d, ang).add(a);
    function sheetPose(t) {
      const { C, Mi, E, Q } = sheetF.idx, h2 = Math.SQRT1_2, p = []; p[0] = v3();
      const f1 = inOut(M.prog(t, ...F1)) + .02 * ring(t - F1[1], 12, 40), f2 = inOut(M.prog(t, ...F2)), f3 = inOut(M.prog(t, ...F3)), f4 = inOut(M.prog(t, ...F4));
      const bend = (1 - smooth(t, F1[0], F1[1])) * (.24 + .04 * Math.sin(t * 9)), gm = lerp(.10, .075, f2) + .55 * Math.sin(PI * f2);        // how far front and back stand apart
      const psi = lerp(bend, PI - gm, f1), g2 = lerp(bend, gm, f1), al = lerp(PI / 2, .03, f2), yb = bend * .9;
      const D = [v3(0, Math.cos(psi), -Math.sin(psi)), v3(Math.sin(al) * Math.cos(yb), -Math.cos(al), -Math.sin(yb)), v3(0, -Math.cos(g2), lerp(-Math.sin(bend), Math.sin(gm), f1)), v3(-Math.sin(al) * Math.cos(yb), -Math.cos(al), -Math.sin(yb))];
      const mids = [];
      for (let i = 0; i < 4; i++) { const u = D[i], v = D[(i + 1) & 3], dt = cl(u.dot(v), -1, 1), c = Math.cos(PI / 4) / (1 + dt), s = v3().addVectors(u, v), x = v3().crossVectors(u, v), d = Math.sqrt(Math.max(0, 1 - c * c * s.lengthSq())) / Math.max(1e-5, x.length()), sg = (i < 2 ? 1 : -1), m = s.multiplyScalar(c), y = x.multiplyScalar(d); if (y.x * sg < 0) y.multiplyScalar(-1); mids[i] = m.add(y); }
      for (let i = 0; i < 4; i++) { p[C(i)] = D[i].clone().multiplyScalar(h2); p[Mi(i)] = mids[i].clone().multiplyScalar(.5); p[E(i)] = mids[i].clone().multiplyScalar(.5 * .5858); p[Q(i)] = D[i].clone().multiplyScalar(.207); }
      /* kite fold: the four side points turn over the line from corner to E, front ones to the front, back ones to the back */
      if (f3 > 0) for (let i = 0; i < 4; i++) { const a = p[C(i)].clone().add(p[C(i + 1)]).multiplyScalar(.5), d = p[E(i)].clone().sub(a).normalize(), fr = i === 1 || i === 2; p[Mi(i)] = rotAbout(p[Mi(i)], a, d, (i < 2 ? -1 : 1) * (fr ? -1 : 1) * -(PI - .1) * f3); }
      /* petal fold: front and back point swing up into the long diamond */
      if (f4 > 0) for (const i of [0, 2]) { const e1 = p[E(i)], e2 = p[E(i + 3)], a = e1.clone().add(e2).multiplyScalar(.5), d = e1.clone().sub(e2).normalize(); if (d.x < 0) d.multiplyScalar(-1); p[C(i)] = rotAbout(p[C(i)], a, d, (i === 2 ? -1 : 1) * (PI - .12) * f4); }
      return p;
    }

    /* ------------------------------------------------------------------ letters: strips of paper that fold themselves (every crease turns around its own line, nothing stretches).
       Each letter = centre lines of its strips in a 0..1 box, only turns of 90 degrees or sharper */
    const GL = { A: [[0, 0, .5, 1, 1, 0], [.2, .36, .8, .36]], B: [[0, 1, 0, 0], [0, 1, .88, 1, .88, .52, 0, .52], [.1, .48, 1, .48, 1, 0, 0, 0]], C: [[1, 1, 0, 1, 0, 0, 1, 0]], D: [[0, 1, 0, 0], [0, 1, 1, 1, 1, 0, 0, 0]], E: [[1, 1, 0, 1, 0, 0, 1, 0], [0, .5, .86, .5]], F: [[0, 0, 0, 1, 1, 1], [0, .47, .84, .47]], G: [[1, 1, 0, 1, 0, 0, 1, 0, 1, .48, .5, .48]], H: [[0, 1, 0, 0], [1, 1, 1, 0], [0, .5, 1, .5]], I: [[.5, 1, .5, 0]], J: [[1, 1, 1, 0, 0, 0, 0, .3]], K: [[0, 1, 0, 0], [1, 1, .1, .46, 1, 0]], L: [[0, 1, 0, 0, 1, 0]], M: [[0, 0, 0, 1, .5, .3, 1, 1, 1, 0]], N: [[0, 0, 0, 1, 1, 0, 1, 1]], O: [[.4, 0, 0, 0, 0, 1, 1, 1, 1, 0, .4, 0]], P: [[0, 0, 0, 1, 1, 1, 1, .42, 0, .42]], Q: [[.4, 0, 0, 0, 0, 1, 1, 1, 1, 0, .4, 0], [.55, .35, 1.05, -.08]], R: [[0, 0, 0, 1, 1, 1, 1, .46, 0, .46], [.42, .46, 1, 0]], S: [[1, 1, 0, 1, 0, .5, 1, .5, 1, 0, 0, 0]], T: [[.5, 0, .5, 1], [0, 1, 1, 1]], U: [[0, 1, 0, 0, 1, 0, 1, 1]], V: [[0, 1, .5, 0, 1, 1]], W: [[0, 1, 0, 0, .5, .7, 1, 0, 1, 1]], X: [[0, 1, 1, 0], [1, 1, 0, 0]], Y: [[0, 1, .5, .45, 1, 1], [.5, .5, .5, 0]], Z: [[0, 1, 1, 1, 0, 0, 1, 0]],
      0: [[.4, 0, 0, 0, 0, 1, 1, 1, 1, 0, .4, 0]], 1: [[.1, .75, .6, 1, .6, 0]], 2: [[0, 1, 1, 1, 1, .5, 0, .5, 0, 0, 1, 0]], 3: [[0, 1, 1, 1, 1, 0, 0, 0], [.25, .5, 1, .5]], 4: [[0, 1, 0, .4, 1, .4], [.85, 1, .85, 0]], 5: [[1, 1, 0, 1, 0, .52, 1, .52, 1, 0, 0, 0]], 6: [[1, 1, 0, 1, 0, 0, 1, 0, 1, .5, 0, .5]], 7: [[0, 1, 1, 1, .35, 0]], 8: [[0, .5, 0, 1, 1, 1, 1, .5, 0, .5, 0, 0, 1, 0, 1, .5]], 9: [[1, .5, 0, .5, 0, 1, 1, 1, 1, 0, 0, 0]],
      ".": [[.5, 0, .5, .02]], "!": [[.5, 1, .5, .42], [.5, 0, .5, .02]], "?": [[0, 1, 1, 1, 1, .5, .45, .5], [.45, 0, .45, .02]], "-": [[.1, .5, .9, .5]], "+": [[.5, .85, .5, .15], [.1, .5, .9, .5]] };
    const WID = { I: .3, ".": .3, "!": .3, " ": .34, M: 1.2, W: 1.2, J: .92, L: .92, "-": .7 };
    /* one letter, w x h units, strip width s: rest shape */
    function letter(ch, w, h, s) {
      const g = GL[ch] || GL["-"], strips = [], th = .06, hw = s / 2, X = (x) => (x - .5) * Math.max(0, w - s), Y = (y) => (y - .5) * (h - s); let lay = 0;
      for (const st of g) {
        const P = []; for (let i = 0; i < st.length; i += 2) P.push([X(st[i]), Y(st[i + 1])]); const n = P.length - 1, d = [...Array(n)].map((_, i) => { const a = P[i + 1][0] - P[i][0], b = P[i + 1][1] - P[i][1], l = Math.hypot(a, b) || 1; return [a / l, b / l]; });
        const end = (p, q, sg) => [[p[0] - q[1] * hw + q[0] * hw * sg, p[1] + q[0] * hw + q[1] * hw * sg], [p[0] + q[1] * hw + q[0] * hw * sg, p[1] - q[0] * hw + q[1] * hw * sg]], K = [end(P[0], d[0], -1)];
        for (let i = 1; i < n; i++) { const u = d[i - 1], v = d[i]; let c = [u[0] + v[0], u[1] + v[1]], l = Math.hypot(...c); if (l < 1e-3) { c = [-v[1], v[0]]; l = 1; } c = [c[0] / l, c[1] / l]; const e = hw / Math.max(.3, Math.abs(u[0] * c[1] - u[1] * c[0])); K.push([[P[i][0] + c[0] * e, P[i][1] + c[1] * e], [P[i][0] - c[0] * e, P[i][1] - c[1] * e]]); }
        K.push(end(P[n], d[n - 1], 1));
        const S = []; for (let i = 0; i < n; i++) { const side = (q) => (q[0] - P[i][0]) * -d[i][1] + (q[1] - P[i][1]) * d[i][0], o = (k) => (side(k[0]) >= side(k[1]) ? [k[0], k[1]] : [k[1], k[0]]), [l0, r0] = o(K[i]), [l1, r1] = o(K[i + 1]); S.push({ q: [r0, r1, l1, l0], lay: lay++, d: d[i] }); }
        strips.push({ S, K, n, base: n >> 1 });
      }
      return { strips, w, h, s, th, lay };
    }
    function letterFacets(L) {                                                                           // per strip part: front, back and white rim
      const tr = [], rest = [], uv = []; let v = 0;
      L.strips.forEach((st) => st.S.forEach((g, i) => { const b = v, [dx, dy] = g.d; v += 8; for (const z of [1, -1]) g.q.forEach((q) => { rest.push(v3(q[0], q[1], z * L.th / 2)); uv.push([(q[0] * dx + q[1] * dy) * .4 + g.lay * .37, (q[0] * -dy + q[1] * dx) * .4 + g.lay * .21]); });
        const sd = i % 2, e0 = i ? 1 : 2, e1 = i < st.n - 1 ? 1 : 2; tr.push([b, b + 1, b + 2, [2, e1, 0], sd], [b, b + 2, b + 3, [0, 2, e0], sd], [b + 4, b + 6, b + 5, [0, e1, 2], 1 - sd], [b + 4, b + 7, b + 6, [e0, 2, 0], 1 - sd]);
        for (let k = 0; k < 4; k++) { const a = b + k, c = b + ((k + 1) & 3); tr.push([a, a + 4, c + 4, [0, 0, 0], 2], [a, c + 4, c, [0, 0, 0], 2]); } }));
      return new Facets(tr, rest, (i) => uv[i]);
    }
    function letterPose(L, f, seed) {                                                                    // f: 0 open strip .. 1 folded
      const out = [];
      L.strips.forEach((st, q) => { const n = st.n, Mx = [], fk = (k) => Math.min(1.04, f * 1.5 - .5 * hash(seed + q, k)), z = st.S.map((g) => (g.lay - (L.lay - 1) / 2) * .05);
        const turn = (k, sg) => { const K = st.K[k], a = v3(K[0][0], K[0][1], 0), d = v3(K[1][0], K[1][1], 0).sub(a).normalize(), ang = (1 - fk(k)) * PI * .8 * sg * (k % 2 ? 1 : -1); return new T.Matrix4().makeTranslation(a.x, a.y, 0).multiply(new T.Matrix4().makeRotationAxis(d, ang)).multiply(new T.Matrix4().makeTranslation(-a.x, -a.y, 0)); };
        Mx[st.base] = new T.Matrix4(); for (let i = st.base + 1; i < n; i++) Mx[i] = Mx[i - 1].clone().multiply(turn(i, 1)); for (let i = st.base - 1; i >= 0; i--) Mx[i] = Mx[i + 1].clone().multiply(turn(i + 1, -1));
        st.S.forEach((g, i) => { const tl = (i % 2 ? 1 : -1) * .055; for (const s of [1, -1]) g.q.forEach((c, k) => out.push(v3(c[0], c[1], z[i] + s * L.th / 2 + (k < 2 ? tl : -tl)).applyMatrix4(Mx[i]))); }); });
      return out;
    }

    /* ------------------------------------------------------------------ scene */
    const G = { B: [], L: [] }, sub = { t: -1, n: 0 };


    function build(s) {
      S = s; if (S.personReceiver) S.personReceiver.material.color.set("#2a1a16"); S.R.shadowMap.type = T.PCFShadowMap; roomEnv(S);
      const upm = S.cam.updateProjectionMatrix.bind(S.cam); S.cam.updateProjectionMatrix = () => { if (S.cam.near === S.D) S.cam.near = S.D - .018; upm(); };
      const gold = V.foil, cream = "#F6ECD8", mesh = (g, m, cast = true) => { if (!m.envMap) m.envMap = G.env; const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; S.scene.add(o); return o; };
      const P = { red: paper(V.color1, "waves", hex(gold, .16), 1, 3.6), blue: paper(V.color2, "stars", V.color1, 0, 4), must: paper(V.color3, "stripes", cream, 0), green: paper(V.color4, "dots", gold, 1), cream: paper(cream, "waves", V.color1, 0, 7), rplain: paper(V.color1, "plain", cream, 0), bflake: paper(V.color2, "flakes", gold, 1), rflake: paper(V.color1, "flakes", gold, 1), sky: paper(cream, "waves", hex(gold, -.08), 1, 5), mdot: paper(V.color3, "dots", cream, 0), gstar: paper(V.color4, "stars", hex(V.color4, .25), 0, 4), gold: paper(gold, "flakes", hex(gold, .12), 0), white: paper("#FBF5E9", "plain", cream, 0),
        redB: paper(hex(V.color1, -.11), "stars", hex(V.color1, -.02), 0, 5), blueB: paper(hex(gold, .05), "flakes", hex(gold, .2), 0) };
      G.P = P;
      /* the sheet and the hero crane share one paper */
      G.hm = paperMat(P.red, P.white, { rep: REP, edge: .0055, crease: .0035, tr: .55 }); G.hc = paperMat(P.red, P.red, { rep: REP, edge: .0055, crease: .0035, tr: .55 });
      G.sheet = mesh(sheetF.geo(), G.hm.m); G.hero = mesh(craneF.geo(), G.hc.m);
      buildFlock(S, mesh); buildWords(S, mesh);
    }
    /* own reflections: pale ceiling, bright window, dark floor and a warm strip, so the foil looks like metal */
    function roomEnv(S) {
      const e = new T.Scene(), c = document.createElement("canvas"); c.width = 64; c.height = 256; const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 256); [[0, "#eceae6"], [.3, "#8e8982"], [.5, "#4a4540"], [.6, "#2c2825"], [1, "#12100e"]].forEach(([p, q]) => g.addColorStop(p, q)); x.fillStyle = g; x.fillRect(0, 0, 64, 256); const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
      e.add(new T.Mesh(new T.SphereGeometry(60, 32, 24), new T.MeshBasicMaterial({ map: tx, side: T.BackSide })));
      const b = (w, h, p, v) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v * .97, v * .92), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); e.add(m); };
      b(22, 24, [-26, 14, 24], 5); b(10, 28, [34, 8, 14], 2.6); b(44, 7, [0, 38, 14], 3); b(22, 12, [14, 4, 42], .05); b(40, 4, [0, -14, 38], .9); b(14, 40, [-42, -6, -4], .05);
      const cr = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType }), cc = new T.CubeCamera(.5, 100, cr), tm = S.R.toneMapping; S.R.toneMapping = T.NoToneMapping; cc.update(S.R, e); S.R.toneMapping = tm;
      G.env = new T.PMREMGenerator(S.R).fromCubemap(cr.texture).texture;   // set on every material: the stage puts this frame's room into scene.environment
    }
    /* ------------------------------------------------------------------ the flock. Paths are laid out on the screen (px) and in depth: far part beside and behind the head, near part low in front of the jacket */
    let HEAD = [430, 800]; const WZ = -1.5;                                                                  // where they burst from, depth of the words
    function buildFlock(S, mesh) {
      const P = G.P, g = (f, rep, o) => paperMat(f, P.gold, Object.assign({ rep, backFoil: .85, edge: .008, crease: .005, tr: .5 }, o)), R = 1.0;
      const MT = [g(P.rflake, R), g(P.blue, R), g(P.must, R), g(P.green, R), g(P.sky, R), g(P.rplain, R), g(P.bflake, R), g(P.mdot, R), g(P.gstar, R), paperMat(P.rflake, P.redB, { rep: R, edge: .008, crease: .005, tr: .5 })], r = M.rng(41);
      const add = (o) => { const i = G.B.length, m = mesh(craneF.geo(), MT[o.mat % MT.length].m, o.cast !== false); G.B.push(Object.assign({ i, m, d: r(), ph: r() * 6.3, fl: lerp(11, 15, r()), n: [r(), r(), r(), r()], tilt: lerp(.28, .62, r()) }, o)); };
      for (let i = 0; i < 19; i++) { const q = r(); add({ kind: "orbit", mat: i, s: lerp(1.6, 3.2, q * q), a0: (i / 19) * 2 * PI + (r() - .5) * .35, w: lerp(.95, 1.4, r()), rx: lerp(400, 590, r()), zb: lerp(-6.5, -1.8, r()), zf: lerp(1.8, 5.5, r()), yb: lerp(690, 960, r()), yf: lerp(1340, 1780, r()) }); }
      [[720, 690], [880, 730], [1010, 660], [950, 850], [1040, 960], [120, 700], [55, 860]].forEach(([x, y], i) => add({ kind: "far", mat: i + 2, s: lerp(1.05, 1.5, r()), x, y, z: lerp(-7.2, -5.5, r()), r: lerp(28, 55, r()) }));
      [[70, 1730, 13, 2.7, 1], [1080, 1700, 12, 2.6, 8], [1000, 1890, 10, 2.5, 4]].forEach(([x, y, z, s, mat]) => add({ kind: "lens", mat, s, x, y, z, cast: false }));
      for (const sg of [-1, 1]) add({ kind: "carry", mat: sg < 0 ? 0 : 1, s: 2.9, sg, x: sg < 0 ? 88 : 988, y: 108, fl: 14, tilt: 1.15 });
      add({ kind: "land", mat: 9, s: 2.3 });
    }
    const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a)), sweep = (t) => .7 * outCubic((t - HIT) / .7);
    function place(b, t, S) {                                                                            // world position of a bird
      const t0 = 1.60 + .07 * b.d, e = outBack((t - t0) / .26, 1.5), w = (k, f, a) => a * Math.sin(t * f + b.n[k] * 6.28), mix = (x, y, z, k = e, up = 260) => { const h = up * Math.sin(PI * cl((t - t0) / .25)); return S.at(lerp(HEAD[0], x, k), lerp(HEAD[1], y, k) - h, lerp(-2.8, z, smooth(t, t0 + .05, t0 + .4))); };
      if (b.kind === "orbit") { const a1 = wrapA(b.a0 + b.w * (t - 1.9)) + 0, base = b.a0 + b.w * (t - 1.9) + sweep(t), af = wrapA(b.a0), ab = af > -.25 && af < PI - .25 ? (Math.cos(af) > 0 ? -.3 : PI + .3) : af, k = inOut((t - t0 - .04) / .44), a = base + (ab - af) * (1 - k) , s = Math.sin(a), q = (s + 1) / 2;
        let X = L.hx - 70 + b.rx * Math.cos(a) + w(0, 1.9, 24), Y = lerp(b.yb + L.dy, Math.min(b.yf + L.dy, 1560 + (b.yf - 1340) * .7), q) + w(1, 2.3, 34); const dx = X - SHOULDER[0] - 5, dy = Y - SHOULDER[1] + 90, dd = Math.hypot(dx, dy) + 1, ps = 230 * Math.exp(-((dd / 190) ** 2)) * smooth(t, 2.4, 2.9); X += dx / dd * ps; Y += dy / dd * ps;      // they make room for the one that lands
        return mix(X, Y, s < 0 ? lerp(-.3, b.zb, -s) : lerp(-.3, b.zf, s), e, 240 + 200 * b.n[2]); }
      if (b.kind === "far") { const a = t * 1.7 + b.n[0] * 6.28 + 2 * sweep(t); return mix(b.x + b.r * 1.5 * Math.cos(a), b.y + .6 * L.dy + b.r * Math.sin(a) * .8, b.z + .6 * Math.sin(a)); }
      if (b.kind === "lens") { const k = outBack((t - 1.68 - .05 * b.d) / .5, 1.1), x0 = b.x < 540 ? -500 : 1600; return S.at(lerp(x0, b.x, k) + (b.x < 540 ? -1 : 1) * -18 * (t - 2.2) * 2 + w(0, 1.5, 16) + 30 * ring(t - HIT, 3, 9), lerp(b.y + 300, b.y, k) + w(1, 1.9, 22), b.z); }
      if (b.kind === "carry") { const k = outBack((t - 1.63) / .24, 2.2), j = ring(t - HIT, 5, 17); return S.at(lerp(430, b.x, k) + b.sg * 34 * j + w(0, 2.1, 5), lerp(720, b.y, k) - 26 * j + w(1, 2.7, 7) - 5 * Math.sin(t * b.fl + b.ph), WZ); }
      const k = (t - 2.36) / (LAND - 2.36), q = cl(k), e2 = 1 - Math.pow(1 - q, 1.7), st = t > LAND ? 1 : 0; return S.at(lerp(1180, SHOULDER[0], e2), lerp(640, SHOULDER[1], Math.pow(q, 1.15)) - 90 * Math.sin(PI * Math.pow(q, .8)) * (1 - q * .5) - 100 * (.105 * b.s) * .97 - 14 * st * Math.abs(ring(t - LAND, 9, 18)), .45);
    }
    const _f = v3(), _u = v3(), _rt = v3(), _mx = new T.Matrix4(), CAMZ = v3(0, 0, 1);
    function bird(b, t, S) {
      const t0 = b.kind === "carry" ? 1.63 : b.kind === "land" ? 2.36 : 1.60 + .07 * b.d; b.m.visible = t > t0; if (!b.m.visible) return;
      const h = .012, p = place(b, t, S), p1 = place(b, t + h, S), p0 = place(b, Math.max(t0, t - h), S); _f.subVectors(p1, p0); const sp = _f.length() / (2 * h); _f.normalize();
      const x = t - t0, fl = b.fl * (1 + .5 * Math.exp(-x * 3)), ph = t * fl + b.ph, gl = b.kind === "orbit" || b.kind === "far" ? .55 + .45 * Math.sin(t * 1.6 + b.n[3] * 6.28) : 1; let A = .6 * gl, w1 = .24 + A * Math.sin(ph), w2 = -.18 - .42 * gl * Math.cos(ph), bob = -.07 * A * Math.sin(ph - .4) + .16 * MINI.reduce((q, m) => q + ring(t - m - .05 * b.d, 7, 16), 0) * (b.kind === "land" ? 0 : 1), o = { neck: .95 + .05 * Math.sin(ph), tail: .82 - .05 * Math.sin(ph) };
      if (x < .16) w1 = lerp(1.35, w1, smooth(x, 0, .16));
      _u.set(0, 1, 0).addScaledVector(CAMZ, b.tilt);
      if (b.kind === "carry") { const j = ring(t - HIT, 5, 17); _f.set(b.sg * .9, .26 + .2 * j, .12); }
      if (b.kind === "lens") _f.set(b.x < 540 ? .9 : -.9, .25 + .1 * Math.sin(t * 2), -.25);
      if (b.kind === "land") { const k = smooth(t, 2.62, LAND); _f.lerp(v3(-.93, .02, .36), k).normalize(); const f = smooth(t, LAND + .06, LAND + .34) ; w1 = lerp(w1 + .25 * k, 1.28 + .03 * Math.sin(t * 5), f); w2 = lerp(w2, -.05, f); bob *= 1 - k; o.neck = .95 + .16 * ring(t - LAND, 5, 16) + .05 * Math.sin(t * 4); o.head = 1.5 + .12 * Math.sin(t * 3.1); _u.set(0, 1, 0).addScaledVector(CAMZ, lerp(b.tilt, .16, k)); }
      else if (b.kind !== "carry") { /* second hit: one wave of rolls runs through the flock and shows the gold side */ const px = S.px(p)[0], d = .06 * cl(px / 1080), tr = t - HIT - d + .05, u = .5 * inOut(tr / .17) + .5 * inOut((tr - .23) / .18); if (u > 0 && u < 1) _u.applyAxisAngle(_f, (b.n[2] > .5 || b.kind === "lens" ? 1 : 1) * 2 * PI * u); }
      _rt.crossVectors(_f, _u).normalize(); _u.crossVectors(_rt, _f); _mx.makeBasis(_f, _u, _rt); b.m.quaternion.setFromRotationMatrix(_mx);
      const sc = b.s * (b.kind === "land" ? 1 : lerp(.3, 1, outBack(x / .24, 1.4))); b.m.position.copy(p).addScaledVector(_u, bob * sc); b.m.scale.setScalar(sc); o.w1 = w1; o.w2 = w2; craneF.write(b.m.geometry, cranePose(o));
      if (b.kind === "orbit") b.m.castShadow = p.z < 6 && !(p.z > 0 && S.px(p)[1] < 1120);
    }

    /* ------------------------------------------------------------------ two rows of folded letters on threads, carried by two cranes */
    function buildWords(S, mesh) {
      const P = G.P, o = { rep: 1, edge: .028, crease: .012, tr: .25, rough: .62 }, w1 = paper(hex(V.color1, .06), "plain", "#F6ECD8", 0), w1b = paper(hex(V.color1, -.03), "plain", "#F6ECD8", 0), w2b = paper(hex(V.color2, -.07), "flakes", V.foil, 1), mats = [paperMat(w1, w1b, o), paperMat(P.bflake, w2b, o)], K = S.sizeAt(WZ);
      [[V.word1, 222, 118, 60, 960, WZ], [V.word2, 360, 112, 64, 956, .7]].forEach(([word, top, H, x0, x1, z], row) => { const W = [...word.toUpperCase()], gap = 12, s = .31, sum = W.reduce((a, c) => a + (WID[c] || 1), 0), u = Math.min(H * .95, (x1 - x0 - gap * (W.length - 1)) / sum); let x = (x0 + x1) / 2 - (u * sum + gap * (W.length - 1)) / 2;
        W.forEach((c, i) => { const w = u * (WID[c] || 1); if (c !== " ") { const L = letter(c, Math.max(w / 100, s * .98), H / 100, Math.min(s, w / 100 * .42 + (w < 60 ? 1 : 0))), F = letterFacets(L), m = mesh(F.geo(), mats[row].m); G.L.push({ L, F, m, row, i, x: x + w / 2, top, H, w, c, t0: 1.71 + .016 * i + .05 * row, seed: row * 20 + i, z }); } x += w + gap; }); });
      const cyl = new T.CylinderGeometry(1, 1, 1, 8, 1, true), th = new T.MeshStandardMaterial({ color: "#E9C77E", roughness: .4, metalness: .3, envMap: G.env }); G.th = new T.InstancedMesh(cyl, th, 120); G.th.frustumCulled = false; G.th.castShadow = true; G.th.count = 0; S.scene.add(G.th);
    }
    const _o3 = new T.Object3D(), _d = v3();
    function line(a, b, r) { _d.subVectors(b, a); const l = _d.length(); if (l < 1e-4) return; _o3.position.copy(a).add(b).multiplyScalar(.5); _o3.quaternion.setFromUnitVectors(AY, _d.multiplyScalar(1 / l)); _o3.scale.set(r, l, r); _o3.updateMatrix(); G.th.setMatrixAt(G.th.count++, _o3.matrix); }
    function words(t, S) {
      G.th.count = 0; const on = t > 1.64; G.th.visible = on; for (const l of G.L) l.m.visible = t > l.t0; if (!on) return;
      const [c1, c2] = G.B.filter((b) => b.kind === "carry").map((b) => { const p = b.m.position.clone(); p.y -= .07 * b.s; return p; }), k = smooth(t, 1.72, 1.86), q1 = S.px(c1), q2 = S.px(c2), wave = (x, d = 0) => ring(t - HIT - .16 * Math.abs(x - 520) / 520 * -1 - .16 - d + .08, 6, 19) * smooth(t, HIT, HIT + .06);
      const cord = (x) => { const u = cl((x - q1[0]) / Math.max(1, q2[0] - q1[0])), y = lerp(q1[1], q2[1], u) + 4 * u * (1 - u) * (34 * (1 - .8 * Math.max(0, ring(t - HIT, 5, 17))) + 40 * ring(t - 1.86, 6, 17)) + 20 * wave(x) + 3 * Math.sin(t * 3 + x * .008); return S.at(x, y, WZ - .05); };
      let a = c1; for (let i = 1; i <= 30; i++) { const x = lerp(q1[0], q2[0], i / 30), b = i === 30 ? c2 : cord(x); line(a, b, .024 * smooth(t, 1.7, 1.76)); a = b; }
      const sc = S.sizeAt(WZ);
      for (const l of G.L) { if (!l.m.visible) continue; const x = t - l.t0, f = outBack(x / .28, 1.1), hg = cord(l.x), rest = cord0(l.x), dy = hg.y - rest, sg = l.i % 2 ? 1 : -1, mi = MINI.reduce((q, m) => q + ring(t - m - .012 * l.i, 8, 20), 0), wv = wave(l.x, .05 * l.row);
        const ry = (.07 * Math.sin(t * 1.9 + l.i * 1.3 + l.row) + .5 * ring(x - .2, 5, 14) * sg + .22 * mi * sg + .55 * wv), rx = -.05 + .12 * ring(x - .2, 5, 17) + .5 * wv, rz = .02 * Math.sin(t * 2.2 + l.i) + .05 * ring(x - .22, 5, 15) * sg + .10 * wv;
        const y = dy * (l.row ? 1.15 : 1) + .16 * ring(x - .16, 7, 20) + .10 * mi, p = S.at(l.x, l.top + l.H / 2, l.z); p.y += y; l.m.position.copy(p); l.m.rotation.set(rx, ry, rz); l.m.scale.setScalar(S.sizeAt(l.z) * outBack(x / .2, 1.6)); l.F.write(l.m.geometry, letterPose(l.L, f, l.seed));
        const tp = v3(0, l.c === "." ? -l.H / 200 + l.L.s : l.H / 200 - .03, -.1).applyEuler(l.m.rotation).multiplyScalar(S.sizeAt(l.z)).add(p), up = cord(l.x); if (x > .06) line(up, tp, .012); }
      G.th.instanceMatrix.needsUpdate = true;
    }
    const cord0 = (x) => { const u = cl((x - 78) / 922), y = 130 + 4 * u * (1 - u) * 34; return S.at(x, y, WZ - .05).y; };

    function update(t, S) {
      layout(S.head);
      const n = Math.max(1, Math.round(S.opts.samples(S.t))), k = (sub.n = sub.t === S.t ? sub.n + 1 : 0, sub.t = S.t, sub.n % n), ja = n > 1 ? (k * 2.4) % 6.2832 : 0, jr = n > 1 ? Math.sqrt((k + .5) / n) : 0;
      S.key.position.set(S.opts.light[0] + Math.cos(ja) * jr * 1.2, S.opts.light[1] + Math.sin(ja) * jr * 1.2, S.opts.light[2]);
      const tb = t > 1.58 && t < 2.1 ? S.t + (t - S.t) * .62 : t; for (const b of G.B) bird(b, tb, S); words(tb, S); hero(t, S);
      /* a little lens blur for what flies close to the camera */
      if (n > 1) for (const b of G.B) if (b.m.position.z > 5) { const q = .006 * (b.m.position.z - 4) * S.sizeAt(b.m.position.z); b.m.position.x += Math.cos(ja) * q * jr; b.m.position.y += Math.sin(ja) * q * jr; }
    }
    function hero(t, S) {
      const on = t < 1.9, sh = t < SW; G.sheet.visible = on && sh; G.hero.visible = on && !sh; if (!on) return; t = S.t + (t - S.t) * (t > 1.56 ? .32 : .6);
      const o = sh ? G.sheet : G.hero, beat = [F1, F2, F3, F4, F5, F6].reduce((q, f) => q + ring(t - f[1] + .04, 11, 26), 0), cr = smooth(t, 1.46, 1.57), go = cl((t - 1.56) / .27), k6 = outBack(M.prog(t, ...F6), 1.5), k5 = smooth(t, F5[0], F5[1]);
      G.hm.u.uRev.value = t * 3.2 + .12; G.hm.u.uGlow.value = 1 - smooth(t, .3, .5);
      /* where, how big, which way: one curve for sheet and crane */
      const z = lerp(2.2, 20, Math.pow(go, .85)), p = S.at(lerp(L.sx, 560, go) + 10 * Math.sin(t * 2.6) * (1 - go), L.sy + 8 * Math.sin(t * 5) + 12 * beat + 60 * cr * (1 - go) - 900 * go - 3600 * Math.pow(Math.max(0, go - .5), 1.5), z), s = lerp(HERO, 6.5, smooth(t, .5, 1.3)) * L.fs * (1 + .03 * beat);
      o.position.copy(p); o.scale.setScalar(s);
      o.rotation.set(lerp(-.1, .52, k5) + .05 * Math.sin(t * 2.1) - .5 * go, lerp(lerp(.12, -.2, smooth(t, .05, .5)), -.55, k5) + .12 * Math.sin(t * 2.4) * (1 - k5) + .10 * beat, lerp(PI / 4, 0, smooth(t, .04, .34)) + .03 * Math.sin(t * 2) + .02 * beat - .12 * cr + .75 * smooth(go, 0, .5));
      if (sh) { sheetF.write(o.geometry, sheetPose(t)); const c = .20 * smooth(t, ...F1) + .14 * smooth(t, ...F2) - .133 * smooth(t, ...F4); o.position.add(v3(0, c, 0).applyEuler(o.rotation).multiplyScalar(s)); return; }
      const f5 = outBack(M.prog(t, ...F5), 1.5), dn = -PI / 2 + .12, fl = smooth(t, 1.44, 1.5), w = t < 1.57 ? lerp(.25, 1.15, cr) : lerp(1.15, -.75, outCubic((t - 1.57) / .07)) + 1.3 * smooth(t, 1.66, 1.76);
      craneF.write(o.geometry, cranePose({ neck: lerp(dn, .95, f5) - .25 * cr * (1 - go), tail: lerp(dn, .82, f5), w1: t < 1.46 ? lerp(PI / 2 - .03, .25, k6) : w, w2: t < 1.46 ? lerp(0, -.2, k6) : -.2 - .35 * cr * (1 - go) + .5 * (t > 1.57 ? 1 - smooth(t, 1.6, 1.7) : 0), head: 1.5 * cl(k6, 0, 1.2), puff: cl(k6) }));
      o.castShadow = t < 1.6;
    }

    /* the picture takes the two hits: a quick punch-in and a vertical jolt that settles */
    const ease = { p3: (x) => 1 - Math.pow(1 - cl(x), 3), p2o: (x) => 1 - Math.pow(1 - cl(x), 2), p1: (x) => 1 - Math.pow(1 - cl(x), 2), p2io: (x) => { x = cl(x); return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; } };
    function shake(t) {
      let sc = 1, y = 0;
      for (const [t0, a] of [[PEAK, 1], [HIT, .5]]) {
        const top = 1 + .032 * a; if (t >= t0) sc = t < t0 + .08 ? lerp(1, top, ease.p3((t - t0) / .05)) : lerp(top, 1, ease.p2io((t - t0 - .08) / .24));
        if (t >= t0 + .005) { const k = [[t0 + .005, .04, 0, 12 * a, ease.p2o], [t0 + .05, .06, 12 * a, -7 * a, ease.p1], [t0 + .11, .06, -7 * a, 3 * a, ease.p1], [t0 + .17, .07, 3 * a, 0, ease.p1]];
          for (const [s0, d, f, to, e] of k) if (t >= s0) y = lerp(f, to, e((t - s0) / d)); }
      }
      return { sc, y };
    }
    return {
      exposure: 1, light: [-7, 13, 13], lightPower: 2.1, lightColor: "#fbf8f4", fill: .3, shutter: .5,
      wallZ: -5, wallShadow: .14, personShadow: .42, shadowBlur: 4, shadowArea: 13, shadowSize: 2048, envIntensity: .5, softboxes: .7,
      samples: (t) => (t < 1.46 ? 4 : t < 2.1 ? 8 : t > 2.58 && t < 3.1 ? 7 : 5),
      build, update,
      after(t) { const k = shake(t); document.getElementById("shake").style.transform = `translate(0px,${k.y.toFixed(2)}px) scale(${k.sc.toFixed(5)})`; },
    };
  },
});
