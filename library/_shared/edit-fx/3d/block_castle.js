/* block_castle: a toy castle of painted wooden blocks builds itself around the person. Blocks rain down and stack into two towers,
   a front wall and a bridge behind the head; the keystone with the middle letter slams in at the big hit, flags shoot up, and at the
   second hit a ball rolls along the wall and flips its blocks over to show the second word. The camera starts on the normal shot and
   pulls back while the person shrinks into the middle of the castle (the room around the shot is grown from this frame's room).
   Original work. */
Stage3D.define("block_castle", {
  duration: 3.7,
  room: "plate",
  fonts: [["Alfa Slab One", "../../../themes/gta6/fonts/files/AlfaSlabOne-Regular.ttf"]],
  css: "#shake{transform-origin:0 0}",
  defaults: { word1: "BUILT", word2: "BY CLAUDE", navy: "#1E3F6B", mustard: "#E3A321", red: "#B93424", sage: "#86A883", cream: "#FBF0D8" },
  setup(V, M) {
    const T = THREE, { roundedBox, canvasTex, puffGeometry } = Stage3D, { cl, lerp, smooth, ring, hash } = M, PI = Math.PI;

    /* ---------- numbers ---------- */
    const SC = .64;                                        // the person's size inside the castle
    const FACE = [540, 880];                               // where the face centre goes once the castle stands (px)
    const FIT = .92, LIFT = .75;                           // the whole castle: scale and lift (units), keeps both words inside the safe area
    const PEAK = 1.70, FLAG = 2.16, HIT = 2.62, G = 44;    // hits and gravity (units / s2)
    const FLOOR = -7.2, WALLTOP = -4.2, AZ = -1.55, AY = 1.58, RI = 2.5, RO = 3.35, DECK = AY + RO, DT = .3; // table, wall, bridge
    const P = { n: V.navy, m: V.mustard, r: V.red, s: V.sage, c: V.cream, w: "#ffffff" }; // w = bare maple
    const B = [], byKey = {}, X = {};                      // blocks, geometries, other moving things
    let root = null, place = { ox: 0, oy: 0 };

    /* where the person sits this frame: the face is pulled part of the way towards FACE (only part: the face finder is noisy from
       frame to frame and the whole body moves with it), clamped so the cut-out's lower edge stays hidden behind the wall */
    const placeFor = (h) => {
      const hx = 540 + .4 * (cl(h.x, 200, 880) - 540), hy = 960 + .45 * (cl(h.y, 500, 1500) - 960);
      const ox = cl(FACE[0] - SC * hx, 540 - SC * 540 - 110, 540 - SC * 540 + 110), oy = cl(FACE[1] - SC * hy, 1420 - SC * 1920, 300);
      return { ox, oy };
    };

    /* ---------- painted wood: rings and fibres are computed in 3D inside every block, worn edges show the maple ---------- */
    function woodMaterial() {
      const m = new T.MeshStandardMaterial({ color: "#fff", roughness: .6 });
      m.onBeforeCompile = (h) => {
        h.vertexShader = h.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aG; attribute float aE; attribute vec4 iS; varying vec3 vG; varying float vE; varying vec4 vS;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\n vG = aG; vE = aE; vS = iS;");
        h.fragmentShader = h.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vG; varying float vE; varying vec4 vS;
float h3(vec3 p){ p = fract(p*.3183099+vec3(.1,.2,.3)); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float wWear, wH;`)
          .replace("#include <color_fragment>", `
 { vec3 g = vG + vS.xyz*vec3(31.,57.,23.)+40.; vec2 c = vG.xz + (vS.xy-.5)*2.6;
   float pa = min(vS.w, 1.), cln = vS.w > 1.5 ? 1. : 0.;
   float rr = length(c)*5.5 + 1.5*n3(g*vec3(.9,.35,.9)) + .35*n3(g*vec3(3.,.8,3.)); float f = fract(rr); float late = smoothstep(.1,.82,f)*(1.-smoothstep(.86,1.,f));
   float fib = n3(g*vec3(34.,1.6,34.))*.6 + n3(g*vec3(70.,4.,70.))*.4, blot = n3(g*1.7);
   vec3 wood = mix(vec3(.80,.56,.32), vec3(.52,.28,.115), late*.62) * (.82+.3*fib) * (.9+.2*blot) * (.92+.16*vS.z) * mix(vColor, vec3(1.), pa);
   vec3 paint = vColor * (.9+.13*fib) * (.93+.14*blot) * (1.-.1*late);
   wood = min(wood, vec3(1.)); float w = vE*.78 + .42*n3(g*4.2) + .3*n3(g*13.);
   wWear = smoothstep(.88,1.08,w + .3*(n3(g*.9+3.)-.6)) * step(.02,vE) * (1.-.8*cln);
   wWear = max(wWear, smoothstep(.76,.8,n3(g*vec3(6.,2.2,6.))*.72+.28*n3(g*vec3(19.,9.,19.)))*smoothstep(.5,.62,n3(g*1.1+9.))*.85*(1.-cln));
   diffuseColor.rgb = mix(paint, wood, max(wWear, 1.-pa)); wH = -(late*.35+fib*.28)*mix(.004,.008,1.-pa) - wWear*.005*pa; }`)
          .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(.45,.68,max(wWear,1.-min(vS.w,1.))) + .12*(n3(vG*9.+vS.xyz*9.)-.5);")
          .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
 { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy,normal), r2 = cross(normal,sx); float det = dot(sx,r1)*faceDirection; vec2 dh = vec2(dFdx(wH),dFdy(wH)); vec3 gr = sign(det)*(dh.x*r1+dh.y*r2); float gl = length(gr), gm = .6*abs(det); if (gl > gm) gr *= gm/gl; normal = normalize(abs(det)*normal - gr); }`)
          .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
 { float sh = receiveShadow ? getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]) : 1.; float ao = mix(.72,1.,sh)*(1.-.2*smoothstep(.5,1.,vE)); reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao; }
 #endif`);
      };
      m.customProgramCacheKey = () => "castle-wood"; return m;
    }

    /* ---------- geometries. Every one gets aG (position with the grain along y) and aE (0 on faces, 1 on the edge) ---------- */
    function finish(g, axis, edge) {
      const p = g.attributes.position, n = g.attributes.normal, c = p.count, a = new Float32Array(c * 3), e = new Float32Array(c);
      for (let i = 0; i < c; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)]; a.set(axis === "x" ? [q[1], q[0], q[2]] : axis === "z" ? [q[0], q[2], q[1]] : q, i * 3); e[i] = cl(edge(n.getX(i), n.getY(i), n.getZ(i), q)); }
      g.setAttribute("aG", new T.BufferAttribute(a, 3)); g.setAttribute("aE", new T.BufferAttribute(e, 1)); return g;
    }
    const boxG = (w, h, d, r = .085) => finish(roundedBox(w, h, d, r, 4), w >= h && w >= d ? "x" : h >= d ? "y" : "z", (x, y, z) => (1 - Math.max(Math.abs(x), Math.abs(y), Math.abs(z))) / .293);
    /* smooth normals where the angle is small (extrude makes flat facets) */
    function soften(g, c0 = .8) {
      const p = g.attributes.position, n = g.attributes.normal, map = new Map(), k = (i) => `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`, o = new Float32Array(n.array);
      for (let i = 0; i < p.count; i++) { const s = k(i); map.has(s) ? map.get(s).push(i) : map.set(s, [i]); }
      for (const L of map.values()) for (const i of L) { let x = 0, y = 0, z = 0; for (const j of L) { const a = j * 3, b = i * 3, d = o[a] * o[b] + o[a + 1] * o[b + 1] + o[a + 2] * o[b + 2]; if (d > c0) { x += o[a]; y += o[a + 1]; z += o[a + 2]; } } const l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); }
      return g;
    }
    const extG = (pts, d, axis = "x") => { const s = pts instanceof T.Shape ? pts : new T.Shape(pts.map((a) => new T.Vector2(...a))), b = .06, g = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 4, curveSegments: 22 }); g.translate(0, 0, -(d - 2 * b) / 2); soften(g);
      return finish(g, axis, (x, y, z) => { z = Math.abs(z); return z > .08 && z < .97 ? 1.6 * Math.min(z, Math.sqrt(1 - z * z)) : 0; }); };
    /* points [radius, height, is edge] */
    const lathe = (pts) => { const g = new T.LatheGeometry(pts.map((a) => new T.Vector2(a[0], a[1])), 44), E = pts.filter((a) => a[2]); return finish(g, "y", (x, y, z, q) => Math.max(0, ...E.map((a) => 1 - Math.hypot(Math.hypot(q[0], q[2]) - a[0], q[1] - a[1]) / .06))); };
    const cylG = (r, h) => { const b = Math.min(.07, r * .6), t = h / 2, Q = [[0, -t]]; for (let i = 0; i <= 5; i++) { const a = (i / 5) * PI / 2; Q.push([r - b + b * Math.sin(a), -t + b - b * Math.cos(a), i > 0 && i < 5]); } Q.push([r, -t + b + .07], [r, t - b - .07]); for (let i = 0; i <= 5; i++) { const a = (i / 5) * PI / 2; Q.push([r - b + b * Math.cos(a), t - b + b * Math.sin(a), i > 0 && i < 5]); } Q.push([0, t]); return lathe(Q); };
    const coneG = (r, h) => lathe([[0, -h / 2], [r - .07, -h / 2], [r - .02, -h / 2 + .015, 1], [r, -h / 2 + .06, 1], [r - .035, -h / 2 + .13], [r - .06, -h / 2 + .18], [r * .5, 0], [.145, h / 2 - .2], [.12, h / 2 - .14], [.085, h / 2 - .05, 1], [.04, h / 2 - .008, 1], [0, h / 2]]);
    const ballG = (r) => finish(new T.SphereGeometry(r, 40, 28), "y", () => 0);
    const archG = (w, h, d, r) => { const s = new T.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(-w / 2, h / 2); s.lineTo(w / 2, h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(r, -h / 2); s.absarc(0, -h / 2, r, 0, PI, false); return extG(s, d); };
    const halfG = (r, d) => { const s = new T.Shape(); s.absarc(0, 0, r, 0, PI, false); s.closePath(); return extG(s, d); };
    const sectorG = (a0, a1, r0, r1, d) => { const am = (a0 + a1) / 2, rm = (r0 + r1) / 2, cx = Math.cos(am) * rm, cy = Math.sin(am) * rm, L = []; for (let i = 0; i <= 10; i++) { const a = lerp(a0, a1, i / 10); L.push([Math.cos(a) * r1 - cx, Math.sin(a) * r1 - cy]); } for (let i = 10; i >= 0; i--) { const a = lerp(a0, a1, i / 10); L.push([Math.cos(a) * r0 - cx, Math.sin(a) * r0 - cy]); } const g = extG(L, d, "x"); g.userData = { cx, cy }; return g; };
    /* raised letters and shapes, flat on top with a soft edge */
    const raise = (w, h, draw, depth) => { const k = 300, g = puffGeometry(Math.round(w * k) + 24, Math.round(h * k) + 24, draw, { step: 4, scale: 1 / k, depth, round: 15 }); return finish(g, "y", (x, y, z, q) => .45 * (1 - Math.abs(q[2]) / depth)); };
    const letterG = (ch, w, h) => raise(w, h, (c, W, H) => { c.font = "400px 'Alfa Slab One'"; const m = c.measureText(ch), gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, sy = (H - 24) / gh, sx = Math.min((W - 24) / gw, sy * 1.25); c.translate(W / 2 - (gw * sx) / 2, 12); c.scale(sx, sy); c.fillText(ch, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent); }, .075);
    const starPath = (c, x, y, r, q = .5) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + (i * PI) / 5, k = i % 2 ? r * q : r; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.closePath(); };
    const SHAPES = {
      star: (c, W, H) => { c.lineJoin = "round"; c.lineWidth = 14; starPath(c, W / 2, H / 2 + 6, W / 2 - 20); c.fill(); c.stroke(); },
      dot: (c, W, H) => { c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 14, 0, 7); c.fill(); },
      heart: (c, W, H) => { c.translate(W / 2, H / 2); c.scale((W - 26) / 400, (W - 26) / 400); c.beginPath(); c.moveTo(0, 185); c.bezierCurveTo(-110, 95, -195, 30, -190, -70); c.bezierCurveTo(-180, -185, -40, -190, 0, -85); c.bezierCurveTo(40, -190, 180, -185, 190, -70); c.bezierCurveTo(195, 30, 110, 95, 0, 185); c.fill(); },
      dia: (c, W, H) => { c.lineJoin = "round"; c.lineWidth = 20; c.beginPath(); c.moveTo(W / 2, 26); c.lineTo(W - 34, H / 2); c.lineTo(W / 2, H - 26); c.lineTo(34, H / 2); c.closePath(); c.fill(); c.stroke(); },
    };

    /* ---------- the plan of the castle ---------- */
    /* add(key, geometry maker, centre x, y, z, colour, options). tl = landing time (-1: already there) */
    let N = 0;
    function add(key, mk, x, y, z, col, o = {}) {
      if (!byKey[key]) byKey[key] = { g: mk(), list: [] };
      const i = N++, R = M.rng(i * 77 + 5), bare = col === "w" || !!o.bare, b = Object.assign({ i, p: [x, y, z], r: [0, (R() - .5) * .05, 0], col: new T.Color(P[col] || col), paint: bare ? 0 : 1, tl: -1, v0: 5 + 4 * R(), ox: 0, oz: 0, spin: [(R() - .5) * 9, (R() - .5) * 9, (R() - .5) * 9], rnd: [R() - .5, R() - .5, R() - .5], half: 0, kn: [] }, o);
      if (!bare && !(o.clean && col === "c")) { const h = {}; b.col.getHSL(h); b.col.setHSL(h.h + (R() - .5) * .012, cl(h.s * (1 + (R() - .5) * .12)), cl(h.l * (1 + (R() - .5) * .3))); }
      b.seed = [R(), R(), R(), o.clean ? 2 : b.paint];
      if (b.tl >= 0 && !o.straight) { if (R() < .42) { b.oz = 14 + 12 * R(); b.ox = Math.sign(x || R() - .5) * (1 + 5 * R()); } else { b.oz = (R() - .35) * 5; b.ox = Math.sign(x || 1) * (R() - .25) * 6; } }
      b.m = new T.Matrix4(); byKey[key].list.push(b); B.push(b); return b;
    }
    /* something glued to a block */
    const glue = (par, key, mk, m4, col, o = { clean: 1 }) => { const b = add(key, mk, 0, 0, 0, col, o); b.par = par; b.loc = m4; return b; };
    const box = (w, h, d, x, y, z, col, o) => add(`b${w.toFixed(2)},${h.toFixed(2)},${d.toFixed(2)}`, () => boxG(w, h, d), x, y, z, col, o);
    const cyl = (r, h, x, y, z, col, o) => add(`c${r},${h.toFixed(2)}`, () => cylG(r, h), x, y, z, col, o);
    const deco = (b, name, size, z, col) => glue(b, name + size, () => raise(size, size, SHAPES[name], .06), new T.Matrix4().makeTranslation(0, 0, z), col);

    function plan(S) {
      /* ---- towers ---- */
      const tw = (yb, s) => { const k = cl((yb + 6.2) / 11); return .34 + .98 * Math.pow(k, .88) + (s > 0 ? .035 : 0); };
      for (const s of [-1, 1]) {
        const cx = 3.95 * s, J = (i, y) => tw(y, s) + .045 * hash(i, s * 3 + y); let y = FLOOR;
        const cubes = (h, cols, dec) => { const y0 = y; [[-.48, 1.47], [.48, 1.47], [-.48 * s, .5]].forEach(([dx, z], i) => { const b = box(.935, h - .012, .935, cx + dx + .024 * (hash(i, y0 * s) - .5), y0 + h / 2, z + .13 * (hash(i + 3, y0 * s) - .5), cols[(i + (s > 0 ? 1 : 0)) % cols.length], { tl: y0 < -6.5 ? -1 : J(i, y0) }); b.r[1] *= 1.7; if (dec && dec[i]) deco(b, dec[i][0], .6, .467, dec[i][1]); }); y += h; };
        const plank = (w, d, col, h = .28) => { box(w, h - .012, d, cx, y + h / 2, 1.13, col, { tl: J(9, y) }); y += h; };
        const arch = (h, col, c2) => { const t = J(4, y); box(1.9, h - .012, .9, cx, y + h / 2, .47, "w", { tl: t - .01 }); add(`a1.9,${h}`, () => archG(1.9, h - .012, .93, .56), cx, y + h / 2, 1.47, col, { tl: t }); add("h.53", () => halfG(.535, .8), cx, y, 1.46, c2, { tl: J(5, y) + .02, r: [0, 0, 0] }); y += h; };
        cubes(.99, ["s", "m", "r"]); cubes(.99, ["r", "n", "w"]); cubes(.99, ["w", "s", "m"]);
        plank(2.12, 2.26, "w");
        cubes(1.0, s < 0 ? ["m", "n", "r"] : ["r", "s", "w"], s < 0 ? [["star", "c"], null, null] : [null, ["star", "c"], null]);
        arch(1.28, s < 0 ? "r" : "n", "m");
        plank(2.18, 2.34, s < 0 ? "s" : "m"); if (s < 0) X.ledge = y;
        cubes(.98, s < 0 ? ["w", "s", "n"] : ["w", "r", "m"], s < 0 ? [null, ["heart", "c"], null] : [["dot", "c"], null, null]);
        { const h = 1.18, c = s < 0 ? ["n", "m", "r", "w"] : ["s", "w", "m", "r"]; [[-.6, 1.6], [.6, 1.6], [-.6, .4], [.6, .4]].forEach(([dx, z], i) => cyl(.29, h - .012, cx + dx, y + h / 2, z, c[i], { tl: J(i, y) })); y += h; }
        plank(2.16, 2.28, "w");
        cubes(.98, s < 0 ? ["r", "w", "s"] : ["n", "m", "w"], s < 0 ? [null, ["dia", "r"], null] : [null, ["star", "c"], null]);
        cubes(.98, s < 0 ? ["m", "n", "r"] : ["w", "s", "r"]);
        plank(2.32, 2.4, s < 0 ? "n" : "r", .3);
        for (let i = 0; i < 7; i++) { const a = [[-.92, 1.88], [0, 1.88], [.92, 1.88], [-.92, 1.0], [.92, 1.0], [-.92, .12], [.92, .12]][i]; box(.4, .44, .4, cx + a[0], y + .22, a[1], i % 2 ? "w" : s < 0 ? "r" : "m", { tl: J(i, y) + .02 }); }
        cyl(.7, .72, cx, y + .36, 1.0, s < 0 ? "c" : "w", { tl: J(3, y) + .03 }); y += .72;
        add("cone", () => coneG(.98, 1.85), cx, y + .925, 1.0, s < 0 ? "r" : "n", { tl: J(2, y) + .06, spin: [1, 5, 1] }); y += 1.85;
        (X.tips = X.tips || []).push([cx, y, 1.0, s]);
        /* back half of the tower and the pier that carries the bridge, both behind the person */
        for (let i = 0; i < 6; i++) { const h = 1.36, y0 = -4.2 + i * h; box(1.4, h - .012, 1.6, 4.22 * s, y0 + h / 2, -1.0, ["w", "s", "r", "w", "n", "m"][(i + (s > 0 ? 2 : 0)) % 6], { tl: J(i, y0) }); }
        const ph = [1.5, 1.2, 1.06, .3, 1.1, .3].map((h) => h * (AY - FLOOR) / 5.46), w0 = [1.0, 1.0, .95, 1.2, .95, 1.14], cc = s < 0 ? ["w", "r", "n", "w", "m", "r"] : ["w", "n", "r", "w", "s", "n"]; let yy = FLOOR;
        ph.forEach((h, i) => { box(w0[i], h - .012, .95, 2.925 * s, yy + h / 2, AZ, cc[i], { tl: J(i, yy) - .06 }); yy += h; });
      }
      /* ---- bridge ---- nine arch stones without the middle one, posts, two planks, letters */
      const n1 = [...String(V.word1).toUpperCase()], odd = n1.length % 2, L = odd ? (n1.length - 1) / 2 : n1.length / 2, stone = PI / 9, lw = Math.min(1.27, 2.7 / Math.max(1, L)), LH = 2.2;
      for (const s of [-1, 1]) {
        for (let k = 0; k < 4; k++) { const a0 = k * stone + .003, a1 = (k + 1) * stone - .003, key = `s${k}`, g = byKey[key] || (byKey[key] = { g: sectorG(a0, a1, RI, RO, .92), list: [] });
          add(key, null, g.g.userData.cx * s, AY + g.g.userData.cy, AZ, (s < 0 ? ["n", "m", "r", "s"] : ["r", "s", "n", "m"])[k], { tl: .98 + k * .1 + (s > 0 ? .04 : 0), half: s, r: [0, s > 0 ? 0 : PI, 0] }); }
        for (const [x, r] of [[3.02, .27], [2.25, .22]]) { const y0 = AY + Math.sqrt(RO * RO - x * x) - .06, h = DECK - y0; cyl(r, h, x * s, y0 + h / 2, AZ, x > 2.5 ? "w" : s < 0 ? "r" : "n", { tl: 1.36 + (x < 2.5 ? .03 : 0), half: s }); }
        box(2.86, DT - .012, 1.2, 2.06 * s, DECK + DT / 2, AZ, "w", { tl: 1.42 + (s > 0 ? .03 : 0), half: s, spin: [.6, .4, .8], straight: 1 });
        for (let k = 0; k < L; k++) { const ch = s < 0 ? n1[L - 1 - k] : n1[n1.length - L + k], x = s * (.66 + lw * (k + .5)), col = (s < 0 ? ["m", "n"] : ["s", "n"])[k % 2];
          const b = box(lw - .03, LH, .85, x, DECK + DT + LH / 2, AZ, col, { tl: 1.47 + .035 * k + (s > 0 ? .02 : 0), half: s, spin: [1.5, 1, 1.2], straight: 1 }); b.r[1] = (hash(k, s) - .5) * .05;
          glue(b, "L" + ch + lw.toFixed(2), () => letterG(ch, lw - .25, LH - .4), new T.Matrix4().makeTranslation(0, 0, .425), col === "m" ? "n" : "c"); }
      }
      /* the giant keystone: wedge, then the middle letter, then a little gable */
      { const y0 = AY + RI * .985, a = stone / 2 - .01, top = DECK + DT + LH + .06, pts = [[-Math.sin(a) * RI, y0], [-Math.sin(a) * RO, DECK], [-.62, DECK + .2], [-.62, top], [-.74, top], [-.74, top + .14], [0, top + .66], [.74, top + .14], [.74, top], [.62, top], [.62, DECK + .2], [Math.sin(a) * RO, DECK], [Math.sin(a) * RI, y0]], cy = (y0 + top) / 2;
        const b = X.key = add("key", () => extG(pts.map(([x, y]) => [x, y - cy]).reverse(), 1.15, "y"), 0, cy, AZ, "r", { tl: PEAK, v0: 2, oz: 9, spin: [.5, 0, .6], straight: 1, r: [0, 0, 0], key: 1 });
        const ly = DECK + DT + LH / 2 - cy; odd ? glue(b, "K" + n1[L], () => letterG(n1[L], .98, LH - .4), new T.Matrix4().makeTranslation(0, ly, .575), "c") : deco(b, "star", .95, .575, "c").loc.setPosition(0, ly, .575);
        deco(b, "dot", .26, .575, "m").loc.setPosition(0, top + .28 - cy, .575); }

      /* ---- front wall ---- */
      const FZ = 2.56, FD = .88, H1 = 1.1, H2 = .3, yl = FLOOR + H1 + H2, LH2 = WALLTOP - yl, row = [["b", .94, "m"], ["a", 2.1, "n"], ["b", .92, "r"], ["a", 1.9, "s"], ["b", .92, "m"], ["a", 2.1, "r"], ["b", .94, "n"]]; let x = -row.reduce((a, r) => a + r[1], 0) / 2;
      row.forEach(([k, w, c], i) => { const cx = x + w / 2; if (k === "b") { const b = box(w - .02, H1 - .012, FD, cx, FLOOR + H1 / 2, FZ, c, {}); deco(b, ["star", "heart", "star", "dot"][i / 2], .62, FD / 2, "c"); } else { add(`a${w}`, () => archG(w - .02, H1 - .012, FD, .66), cx, FLOOR + H1 / 2, FZ, c, {}); add("h.63", () => halfG(.635, .76), cx, FLOOR, FZ - .02, ["w", "m", "w"][(i - 1) / 2], { r: [0, 0, 0] }); } x += w; });
      for (let i = 0; i < 3; i++) box(3.25, H2 - .012, 1.0, (i - 1) * 3.27, FLOOR + H1 + H2 / 2, FZ, ["w", "s", "w"][i], { tl: [.26, .38, .31][i], spin: [1, 1, 1], v0: 15 });
      const n2 = [...String(V.word2).toUpperCase()], pw = Math.min(1.1, 7.8 / n2.length), fx = -.13; X.flip = [];
      n2.forEach((ch, i) => { const lx = fx + (i - (n2.length - 1) / 2) * pw, c = ["r", "n", "m", "s"][(i * 3) % 4], b = box(pw - .022, LH2 - .015, FD, lx, yl + LH2 / 2, FZ, c, { tl: .46 + .28 * hash(i, 8), flip: i, v0: 14 }); b.r[1] *= .4;
        deco(b, ["star", "dia", "dot", "heart"][i % 4], .5, FD / 2, c === "m" ? "r" : "c");
        glue(b, "slab" + pw.toFixed(2), () => boxG(pw - .05, LH2 - .05, .16, .07), new T.Matrix4().makeTranslation(0, 0, -FD / 2 + .035), "c");
        if (ch !== " ") glue(b, "W" + ch + pw.toFixed(2), () => letterG(ch, pw - .17, LH2 - .32), new T.Matrix4().makeRotationX(PI).setPosition(0, 0, -FD / 2 - .045), i % 2 ? "r" : "n");
        X.flip.push(b); });
      const ex = [fx - n2.length * pw / 2, fx + n2.length * pw / 2]; for (const s of [0, 1]) { const px = ex[s] + (s ? 1 : -1) * .42; cyl(.37, LH2, px, yl + LH2 / 2, FZ, s ? "s" : "r", { tl: .66 + s * .08 }); add("post", () => coneG(.46, .8), px, WALLTOP + .4, FZ, s ? "m" : "n", { tl: .86 + s * .07 }); }
      for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) box(.95, 1.49, .95, (i - 2.5) * .965, FLOOR + 1.5 * (j + .5), 1.55, ["w", "r", "s", "m", "n"][(i * 2 + j) % 5], { tl: j ? .34 + .25 * hash(i, 4) : -1, v0: 15 });
      for (let i = 0; i < 5; i++) box(.56, .58, .7, (i - 2) * 1.02, WALLTOP + .29, 1.55, ["m", "w", "n", "w", "r"][i], { tl: .8 + .16 * hash(i, 2) });
      for (const s of [-1, 1]) { cyl(.4, 1.16, 2.62 * s, WALLTOP + .58, 1.5, s < 0 ? "s" : "r", { tl: .9 + .05 * s }); add("tur", () => coneG(.52, .92), 2.62 * s, WALLTOP + 1.16 + .46, 1.5, s < 0 ? "m" : "n", { tl: 1.06 + .05 * s }); }

      /* ---- loose blocks near the lens (px across the screen, in the castle's own units) ---- */
      const loose = (b, d) => Object.assign(b, { tl: -1, lens: d }), fl = (px, z, h) => [((px - 540) / 100) * S.sizeAt(z * FIT) / FIT, FLOOR + h / 2, z];
      let q = fl(120, 5.0, 1), b = loose(box(1, 1, 1, ...q, "n", { r: [0, .5, 0] }), 1); deco(b, "star", .64, .5, "m");
      q = fl(330, 5.6, .8); loose(cyl(.4, 1.3, ...q, "m", { r: [PI / 2, 0, .9] }), 2);
      q = fl(560, 5.2, .7); loose(add("tri", () => extG([[-.75, -.35], [.75, -.35], [0, .4]], .8), ...q, "r", { r: [0, -.25, 0] }), 3);
      q = fl(770, 5.7, .7); loose(add("h.63", null, q[0], FLOOR, q[2], "s", { r: [0, .4, 0] }), 4);
      q = fl(975, 4.9, 1.05); b = loose(box(1.05, 1.05, 1.05, ...q, "r", { r: [0, -.42, 0] }), 5); deco(b, "heart", .66, .525, "c");

      /* ---- the ball, the table, the flag poles ---- */
      X.ball = add("ball", () => ballG(.34), 0, 0, 0, "r", { ball: 1 }); glue(X.ball, "band", () => { const g = new T.TorusGeometry(.316, .05, 14, 48); g.scale(1, 1, 1.6); return finish(g, "y", () => 0); }, new T.Matrix4().makeRotationY(.5), "c");
      add("table", () => boxG(16, .6, 24, .1), 0, FLOOR - .3, 2, "#b98d68", { still: 1, bare: 1, r: [0, 0, 0] });
      for (const tip of X.tips) { add("pole", () => cylG(.05, 2.9), tip[0], tip[1], tip[2], "c", { still: 1, pole: tip }); add("knob", () => ballG(.12), tip[0], tip[1], tip[2], "m", { still: 1, pole: tip, knob: 1 }); }
    }

    /* ---------- motion ---------- */
    const _p = new T.Vector3(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new T.Vector3(), _m = new T.Matrix4();
    /* bounces after an impact: first height a, then less and less (x = seconds since the impact) */
    const hop = (x, a, k = .32) => { if (x <= 0 || a <= 0) return 0; for (let i = 0; i < 4; i++) { const d = Math.sqrt(8 * a / G); if (x < d) return 4 * a * (x / d) * (1 - x / d); x -= d; a *= k; } return 0; };
    const IMP = [0, DECK, AZ];
    function ballAt(t) { // sits on the ledge of the left tower, falls on the wall, hops, rolls along it, drops
      const r = .34, y1 = WALLTOP + r, y0 = X.ledge + r, x0 = -4.35, pts = X.flip, xa = pts[0].p[0] + .1, z = 2.4, fall = Math.sqrt(2 * (y0 - y1) / G), t0 = HIT - fall, xe = pts[pts.length - 1].p[0] + .2;
      if (t < 1.02) { const d = 1.02 - t; return [x0 - 3 * d, y0 + 6 * d + .5 * G * d * d, 1.83 + 8 * d, d * 5]; }
      if (t < t0) { const k = smooth(t, FLAG - .02, t0); return [x0, y0 + hop(t - 1.02, .12) + hop(t - PEAK - .05, .4), 1.83 + .57 * k * k, -k * 1.2]; }
      if (t < HIT) { const d = t - t0; return [lerp(x0, xa, d / fall), y0 - .5 * G * d * d, 2.4, -1.2 - d * 3]; }
      const u = t - HIT, t1 = 3.5, xr = M.prog(t, HIT, t1), xx = lerp(xa, xe, .86 * xr + .14 * xr * xr); if (t < t1) return [xx, y1 + hop(u, .95, .2), z + .25 * smooth(t, 3.25, t1), 1.2 + (xx - xa) / r];
      const d = t - t1, yy = y1 - .5 * G * d * d; return [xe + 4.2 * d, Math.max(yy, FLOOR + r), z + .25 + 4.5 * d, 1.2 + (xe - xa) / r + d * 14];
    }
    const FD2 = .17, flipT = (i) => HIT + .015 + i * .02 * (9 / Math.max(9, X.flip.length));
    function pose(b, t) {
      let [x, y, z] = b.p, [rx, ry, rz] = b.r, sq = 0; const d = b.tl - t;
      if (b.ball) { const q = ballAt(t); _p.set(q[0], q[1], q[2]); _q.setFromEuler(_e.set(.5, .3, -q[3])); _s.set(1, 1, 1); return; }
      if (b.pole) { const k = M.outBack(M.prog(t, FLAG - .03, FLAG + .13), 2.4); y += -1.6 + 2.1 * k + (b.knob ? 1.48 : 0) + (b.pole.hopY || 0); if (t < b.pole.vis) y = -60; }
      else if (!b.still) {
        if (d > 0) { const c = Math.min(d, .9); y += b.v0 * d + .5 * G * d * d; x += b.ox * c; z += Math.min(b.oz * c, 11); rx += b.spin[0] * c; ry += b.spin[1] * c; rz += b.spin[2] * c; }
        else if (b.tl >= 0) { const u = -d; y += hop(u, b.key ? .1 : .07, .3); sq = (b.key ? .1 : .05) * Math.exp(-u * 26) * Math.cos(u * 60); rz += .1 * b.rnd[0] * ring(u, 11, 34); ry += .2 * b.rnd[1] * ring(u, 9, 26); }
        /* knocks of the neighbours */
        for (const [tk, a] of b.kn) { const u = t - tk; if (u > 0 && u < .5) { const w = ring(u, 13, 40); x += a * b.rnd[0] * w; ry += a * 1.6 * b.rnd[1] * w; rz += a * .7 * b.rnd[2] * w; } }
        /* the two halves of the bridge lean apart until the keystone squeezes them together */
        if (b.half && t < PEAK + .6) { const u = t - PEAK, a = -b.half * (u < 0 ? .034 + .004 * Math.sin(t * 40) * smooth(t, 1.5, 1.7) : .034 * Math.exp(-u * 60) - .012 * ring(u, 12, 38)), px = 2.95 * b.half, c = Math.cos(a), s = Math.sin(a), dx = x - px, dy = y - AY; x = px + dx * c - dy * s; y = AY + dx * s + dy * c; rz += b.r[1] > 3 ? -a : a; }
        /* the whole castle jumps, the wave runs out from the impact */
        const ds = Math.hypot(b.p[0] - IMP[0], b.p[1] - IMP[1], b.p[2] - IMP[2]), hh = b.p[1] - FLOOR;
        if (t > PEAK && !b.lens) { const u = t - PEAK - .011 * ds, h = hop(u, b.key ? .2 : .03 + .034 * hh, .28); y += h; rz += b.rnd[0] * h * .34; rx += b.rnd[2] * h * .2; ry += b.rnd[1] * h * .3; x += Math.sign(b.p[0]) * .12 * h * Math.min(1, Math.abs(b.p[0]) / 3); y -= (b.half || b.key ? .07 : .02) * Math.exp(-Math.pow((u - .012) / .014, 2)); }
        if (b.lens) { const u = t - PEAK - .11 - .012 * b.lens, h = hop(u, .95 - .1 * (b.lens % 3), .22) + hop(t - HIT - .06 - .01 * b.lens, .16, .2); y += h; rz += h * b.rnd[0] * .8; rx += h * b.rnd[2] * .7; ry += .5 * b.rnd[1] * (1 - Math.exp(-4 * Math.max(0, u))); }
        /* second hit and a small one later */
        if (t > HIT && !b.lens && b.flip === undefined) y += hop(t - HIT - .012 * Math.hypot(b.p[0] + 3.5, b.p[1] - WALLTOP), .012 + .006 * hh, .25) + hop(t - 3.07 - .01 * ds, .006 * hh, .2);
        if (b.flip !== undefined) { const u = t - flipT(b.flip), k = M.prog(u, 0, FD2), e = k * k * (3 - 2 * k); rx += PI * e; z += .62 * Math.sin(PI * k); y += 4 * .42 * k * (1 - k) + hop(u - FD2, .1, .25); if (u > FD2) { rz += .05 * b.rnd[0] * ring(u - FD2, 11, 36); sq += .05 * Math.exp(-(u - FD2) * 24) * Math.cos((u - FD2) * 60); } y += hop(t - 3.07 - .012 * b.flip, .035, .2); if (b.flip === 0) y -= .05 * Math.exp(-Math.pow((t - HIT) / .012, 2)); }
      }
      _p.set(x, y, z); _q.setFromEuler(_e.set(rx, ry, rz)); _s.set(1 + sq * .5, 1 - sq, 1 + sq * .5);
    }

    /* ---------- the room around the shot: this frame's room, mirrored outward and softened, under the sharp shot ---------- */
    let ext = null, sharp = null;
    function drawRoom(S, ox, oy) {
      const pl = S.IN.plate; if (!pl) return;
      const c = document.getElementById("room").getContext("2d"), w = 1080 * SC, h = 1920 * SC;
      if (!ext) { for (const k of ["ext", "sharp"]) { const e = document.createElement("canvas"); e.width = 1080; e.height = 1920; k === "ext" ? (ext = e) : (sharp = e); } }
      /* mirrored tiles around the shot, blurred like a wider, softer lens */
      const x = ext.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.filter = "none"; x.clearRect(0, 0, 1080, 1920); x.fillStyle = "#cfcac2"; x.fillRect(0, 0, 1080, 1920);
      x.filter = "blur(9px) brightness(.95)";
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { x.setTransform(i ? -1 : 1, 0, 0, j ? -1 : 1, ox + i * w + (i ? w : 0), oy + j * h + (j ? h : 0)); x.drawImage(pl, 0, 0, w, h); }
      x.setTransform(1, 0, 0, 1, 0, 0); x.filter = "none";
      /* the shot itself, its edges feathered into the mirrored room */
      const s = sharp.getContext("2d"), F = 46; s.globalCompositeOperation = "source-over"; s.clearRect(0, 0, 1080, 1920); s.drawImage(pl, ox, oy, w, h); s.globalCompositeOperation = "destination-in";
      const gx = s.createLinearGradient(ox, 0, ox + w, 0); gx.addColorStop(0, "#0000"); gx.addColorStop(F / w, "#000"); gx.addColorStop(1 - F / w, "#000"); gx.addColorStop(1, "#0000"); s.fillStyle = gx; s.fillRect(0, 0, 1080, 1920);
      const gy = s.createLinearGradient(0, oy, 0, oy + h); gy.addColorStop(0, "#0000"); gy.addColorStop(1.6 * F / h, "#000"); gy.addColorStop(1, "#000"); s.fillStyle = gy; s.fillRect(0, 0, 1080, 1920);
      s.globalCompositeOperation = "source-over";
      c.clearRect(0, 0, 1080, 1920); c.drawImage(ext, 0, 0); c.drawImage(sharp, 0, 0);
      /* a soft darkening at the far edges, so the grown room does not compete with the castle */
      const v = c.createRadialGradient(540, 860, 520, 540, 860, 1250); v.addColorStop(0, "rgba(20,14,8,0)"); v.addColorStop(1, "rgba(20,14,8,.32)"); c.fillStyle = v; c.fillRect(0, 0, 1080, 1920);
    }

    return {
      exposure: .98, light: [6.5, 12, 13.5], lightPower: 2.75, lightColor: "#fff3e2", fill: .3, wallZ: -7, wallShadow: .2, personShadow: .5, shadowBlur: 3.2, shadowArea: 12.5, shadowSize: 3072, envIntensity: .56,
      samples: (t) => (t < 1.05 ? 7 : t < 1.5 ? 6 : t < 2.05 ? 6 : t > 2.6 ? 5 : 3),
      build(S) {
        S.R.shadowMap.type = T.PCFShadowMap; S.personReceiver.material.color.set("#3b1a10"); S.key.shadow.bias = -.0004; S.key.shadow.normalBias = .025;
        root = new T.Group(); root.scale.setScalar(FIT); root.position.y = LIFT; S.scene.add(root);
        plan(S);
        const mat = woodMaterial();
        for (const k in byKey) { const { g, list } = byKey[k], n = list.length; if (!n) continue; const m = new T.InstancedMesh(g, mat, n), a = new Float32Array(n * 4); list.forEach((b, i) => { b.mesh = m; b.idx = i; m.setColorAt(i, b.col); a.set(b.seed, i * 4); }); g.setAttribute("iS", new T.InstancedBufferAttribute(a, 4)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); byKey[k].m = m; }
        /* who gets a knock from whom */
        const real = B.filter((b) => !b.par && !b.still && !b.ball); X.count = real.length;
        for (const a of real) if (!a.lens) for (const b of real) if (a !== b && b.tl > a.tl + .05 && !b.key) { const d = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]); if (d < 1.7 && a.kn.length < 6) a.kn.push([b.tl, .035 * (1.9 - d)]); }
        /* flags */
        X.flags = X.tips.map((tip, i) => { const nx = 26, ny = 12, g = new T.PlaneGeometry(1, 1, nx, ny), tx = canvasTex(512, 320, (c, w, h) => { c.fillStyle = i ? V.red : V.navy; c.fillRect(0, 0, w, h); c.fillStyle = V.cream; for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) { c.beginPath(); c.arc(x * 76 + (y % 2 ? 38 : 0), 10 + y * 75, 20, 0, 7); c.fill(); } c.fillStyle = V.mustard; c.fillRect(0, 0, 26, h);
            for (let y = 0; y < h; y += 3) { c.fillStyle = `rgba(0,0,0,${.05 + .05 * hash(y, 1)})`; c.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 3) { c.fillStyle = `rgba(255,255,255,${.05 + .05 * hash(x, 2)})`; c.fillRect(x, 0, 1, h); } });
          const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: tx, roughness: .85, side: T.DoubleSide })); m.receiveShadow = true; m.frustumCulled = false; root.add(m); return { m, g, nx, ny, tip }; });
        /* dust */
        const dt = canvasTex(256, 256, (c) => { for (let i = 0; i < 46; i++) { const a = hash(i, 1) * 7, r = 70 * Math.sqrt(hash(i, 2)), x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, q = 22 + 34 * hash(i, 3), g = c.createRadialGradient(x, y, 0, x, y, q), v = 185 + 45 * hash(i, 4) | 0; g.addColorStop(0, `rgba(${v},${v * .93 | 0},${v * .82 | 0},.24)`); g.addColorStop(1, "rgba(220,205,180,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); } });
        X.dust = []; const puff = (x, y, z, vx, vy, t0, sz, al = .8, life = .75) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: dt, transparent: true, depthWrite: false, opacity: 0 })); m.renderOrder = 6; root.add(m); X.dust.push({ m, x, y, z, vx, vy, t0, sz, al, life, a: hash(X.dust.length, 7) * 7 }); };
        for (const s of [-1, 1]) {
          for (let i = 0; i < 5; i++) puff(s * .65, DECK - 1 + i * .26, AZ + .8, s * (3.5 + 6 * hash(i, s)), .4 + .9 * hash(i, 5), PEAK, 1.7 + hash(i, 4), 1, .52);
          for (let i = 0; i < 3; i++) puff(s * (2.9 + .4 * i), AY + .2 + i * 1.2, AZ + .9, s * -1.2, .7, PEAK + .06, 1.4, .6);
          for (const y of [4.1, 1.3, -1.4, -3.9]) for (const d of [-1, 1]) puff(s * 3.95 + d * 1.05, y, 2.0, d * 2.2, .6, PEAK + .09 + (4.1 - y) * .012, 1.3, .6); }
        for (let i = 0; i < 7; i++) puff((i - 3) * 1.4, FLOOR + .2, 3.4, (i - 3) * .8, .9, PEAK + .16, 1.6, .55);
        for (let i = 0; i < 9; i++) puff(X.flip[0].p[0] + i * .86, WALLTOP - 1.62, 3.2, (hash(i, 1) - .5) * 2, .5, HIT + .17 + i * .02, .8, .5, .3);
        /* splinters and paint chips from the slam */
        { const n = 34, g = new T.BoxGeometry(.11, .04, .07); X.chips = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: .7 }), n); X.chips.frustumCulled = false; root.add(X.chips); const C = new T.Color(); for (let i = 0; i < n; i++) X.chips.setColorAt(i, C.set([V.red, "#E2BB84", V.mustard, "#E2BB84", V.navy][i % 5])); }
        /* a soft glint that travels over the paint */
        X.glint = new T.PointLight("#fff2d8", 0, 30, 1.2); root.add(X.glint);
      },
      update(t, S) {
        S.personReceiver.material.opacity = lerp(.16, .5, smooth(t, .9, 1.45)); // blocks in the air hardly shade the face
        place = placeFor(S.head);
        S.movePerson(540, 960, 0, place.ox + 1080 * SC / 2 - 540, place.oy + 1920 * SC / 2 - 960, SC);
        for (const tip of X.tips) { const c = byKey.cone.list[tip[3] < 0 ? 0 : 1]; tip.vis = c.tl + .02; pose(c, t); tip.hopY = t > c.tl ? _p.y - c.p[1] : 0; }
        for (const b of B) { if (b.par) b.m.multiplyMatrices(b.par.m, b.loc); else { pose(b, t); b.m.compose(_p, _q, _s); } b.mesh.setMatrixAt(b.idx, b.m); }
        for (const k in byKey) if (byKey[k].m) byKey[k].m.instanceMatrix.needsUpdate = true;
        /* flags: pinned to the pole, they shoot out rolled up and then wave */
        for (const f of X.flags) { const [tx, ty, tz, s] = f.tip, o = M.prog(t, FLAG, FLAG + .26), k = M.outBack(o, 1.6), p = f.g.attributes.position; f.m.visible = t > FLAG - .01; const top = ty - 1.6 + 2.1 * M.outBack(M.prog(t, FLAG - .03, FLAG + .13), 2.4) + 1.38 + f.tip.hopY, L = 1.38 * Math.max(.02, k), Hh = .86 * Math.min(1, .25 + o * 1.5), dir = -s; let i = 0;
          for (let a = 0; a <= f.ny; a++) for (let b = 0; b <= f.nx; b++) { const u = b / f.nx, v = a / f.ny, w = u * (1 - .26 * (1 - Math.abs(2 * v - 1))), amp = (.2 + .5 * Math.exp(-5 * Math.max(0, t - FLAG))) * Math.pow(u, .8), ph = u * 6.2 - t * 10.5 + v * .7 + s; p.setXYZ(i++, tx + dir * (.05 + w * L * (.97 - .03 * Math.cos(ph))), top - v * Hh - .2 * u * u + .07 * u * Math.sin(ph * .8 + 1), tz + amp * Math.sin(ph)); }
          p.needsUpdate = true; f.g.computeVertexNormals(); }
        for (const q of X.dust) { const u = (t - q.t0) / q.life; q.m.visible = u > 0 && u < 1; if (!q.m.visible) continue; const e = 1 - Math.exp(-4 * u); q.m.position.set(q.x + q.vx * e * .32, q.y + q.vy * e * .4 + .2 * u, q.z); q.m.scale.setScalar(q.sz * (.35 + 1.25 * e)); q.m.rotation.z = q.a + u * .7; q.m.material.opacity = q.al * Math.min(1, u * 14) * Math.pow(1 - u, 1.4); }
        for (let i = 0; i < X.chips.count; i++) { const u = t - PEAK, s = i % 2 ? 1 : -1, r = (k) => hash(i, k); if (u <= 0 || u > 1.1) { X.chips.setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; } _p.set(s * (.7 + (3.5 + 8 * r(1)) * u), DECK + r(2) * 1.2 + (2 + 10 * r(3)) * u - .5 * 30 * u * u, AZ + .6 + (r(4) * 9 - 1.5) * u); _q.setFromEuler(_e.set(r(5) * 20 * u, r(6) * 20 * u, r(7) * 26 * u)); X.chips.setMatrixAt(i, _m.compose(_p, _q, _s.setScalar(.7 + r(8)))); }
        X.chips.instanceMatrix.needsUpdate = true;
        const g = (t0, w) => Math.exp(-Math.pow((t - t0) / w, 2)); X.glint.intensity = 26 * g(2.05, .22) + 24 * g(3.25, .34); X.glint.position.set(t < 2.6 ? lerp(-6, 6, M.prog(t, 1.75, 2.4)) : lerp(-6, 6, M.prog(t, 2.8, 3.7)), t < 2.6 ? 6 : 0, 6);
        /* soften the shadow edge: the light moves a little from sample to sample */
        const j = (t * 997) % 1, jj = (t * 613) % 1; S.key.position.set(6.5 + (j - .5) * .5, 12 + (jj - .5) * .5, 13.5);
      },
      /* the camera move: starts on the normal shot and pulls back while the castle grows; shake on the hits; slow push in at the end */
      after(t, S) {
        const { ox, oy } = placeFor(S.head); drawRoom(S, ox, oy);
        const k = M.inOut(M.prog(t, .42, 1.6)), q = 1 - k, s = lerp(1 / SC, 1, k), a = ring(t - PEAK, 9, 46), b = ring(t - HIT, 11, 46), z = 1 + .02 * smooth(t, 1.95, 3.7) + .02 * Math.exp(-Math.pow((t - PEAK - .05) / .1, 2)) + .006 * Math.exp(-Math.pow((t - HIT - .05) / .08, 2));
        document.getElementById("shake").style.transform = `translate(${(-ox * s * q + 540 * (1 - z) + 5 * a + 2 * b).toFixed(2)}px,${(-oy * s * q + 900 * (1 - z) + 15 * a + 6 * b).toFixed(2)}px) scale(${(s * z).toFixed(5)})`;
      },
    };
  },
});
