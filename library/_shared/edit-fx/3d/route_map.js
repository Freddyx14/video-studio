/* route_map: the room becomes a miniature map. Turf tiles flip up out of the floor in a wave from the person outwards, trees
   and little houses pop up on them, and the person stands waist-deep in the town. A route draws itself from a sign at her
   left, under her, past a sign at her right, behind her and out to a map pin that drops beside her head with the headline.
   Signposts spring up on the small hits, the route pulses, and the pin spins into a green check with its tag.
   Original work. */
Stage3D.define("route_map", {
  duration: 3.7,
  room: "frame",
  fonts: [["Lilita One", "../../../themes/comic/fonts/files/LilitaOne-Regular.ttf"]],
  defaults: { word: "YOU ARE HERE", sign1: "idea", sign2: "edit", tag: "posted", route: "#2B47E0", pin: "#E5322D", done: "#22A447",
    letters: "#2B47E0", sign1Color: "#FFC72C", sign2Color: "#2B47E0", grass: "#8CCB5E" },
  setup(V, M) {
    const T = THREE, { roundedBox, canvasTex, puffGeometry } = Stage3D;
    const { cl, lerp, smooth, ring, spring, prog, outBack, outCubic, hash } = M;
    const HIT = 1.70, H2 = 2.62, C1 = 2.16, C2 = 3.07;
    const PHI = 42 * Math.PI / 180, X0 = -17, X1 = 17, Z0 = -60, Z1 = 8, TS = 2.83;     // ground tilt, extent (map units), tile size

    const who = (S) => { const h = S.head; return { x: 540 + .25 * (cl(h.x, 200, 880) - 540), top: 470 + .25 * (cl(h.top, 240, 1100) - 470), w: cl(h.w, 200, 800) }; };

    let word_k = 1, map, tiles, tileU = { uT: { value: 0 } }, trees, crowns, houses, roofs, treeD = [], houseD = [], routeMesh, routeEdge, routeU, routeKey = "", word, wordBack, pin, pinDisk, pinMat, tagG, tagRope, signs = [], dust, blobs = {};
    const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), m4 = new T.Matrix4(), q1 = new T.Quaternion(), e1 = new T.Euler(), sc = new T.Vector3(), col = new T.Color();

    /* the ground plane, world space: through the point at screen y 1600 on z=0, tipped back by PHI */
    const N = new T.Vector3(0, Math.cos(PHI), Math.sin(PHI));
    const groundAt = (S, px, py) => { const C = v3.set(0, 0, S.D), d = S.at(px, py, 0).sub(C).normalize(), P0 = map.position; const t = P0.clone().sub(C).dot(N) / d.dot(N); return C.clone().addScaledVector(d, t); };
    const toLocal = (w) => map.worldToLocal(w.clone());

    /* turf: fields, lanes, a river; local x -> canvas x, local z (near..far) -> canvas y (top..bottom) */
    const PX = 64, CW = (X1 - X0) * PX, CH = (Z1 - Z0) * PX, cx = (x) => (x - X0) * PX, cz = (z) => (Z1 - z) * PX;
    const groundTex = () => canvasTex(CW, CH, (x, w, h) => {
      const R = M.rng(21); x.fillStyle = V.grass; x.fillRect(0, 0, w, h);
      const greens = ["#7fc35a", "#9ad36a", "#6fb24f", "#a9d977", "#c9dd7a", "#e6d38a", "#86c25c"];
      for (let gz = Z1; gz > Z0; gz -= 4.6) for (let gx = X0; gx < X1; gx += 5.2) { if (R() < .25) continue; const c = greens[Math.floor(R() * greens.length)], a = cx(gx + .5), b = cz(gz - .4), ww = (3.6 + R() * 1.2) * PX, hh = (3.4 + R() * .8) * PX;
        x.fillStyle = c; x.beginPath(); x.roundRect(a, b, ww, hh, 10); x.fill(); if (R() < .6) { x.strokeStyle = "rgba(60,110,40,.18)"; x.lineWidth = 6; for (let s = 10; s < ww; s += 22) { x.beginPath(); x.moveTo(a + s, b + 6); x.lineTo(a + s, b + hh - 6); x.stroke(); } } }
      /* river */ x.strokeStyle = "#5fb7e6"; x.lineWidth = 2.2 * PX; x.lineCap = "round"; x.beginPath(); x.moveTo(cx(X0 - 1), cz(-30)); x.bezierCurveTo(cx(-6), cz(-24), cx(2), cz(-40), cx(X1 + 1), cz(-34)); x.stroke();
      x.strokeStyle = "#8fd0f2"; x.lineWidth = .7 * PX; x.stroke();
      /* lanes: cream with a soft edge */
      const lane = (pts) => { for (const [wd, c] of [[1.25, "#d9cfa8"], [1.0, "#f6f0dc"]]) { x.strokeStyle = c; x.lineWidth = wd * PX; x.lineJoin = x.lineCap = "round"; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(cx(a), cz(b)) : x.moveTo(cx(a), cz(b)))); x.stroke(); } };
      for (let z = 2; z > Z0; z -= 9.5) lane([[X0 - 1, z], [-6, z + .8], [4, z - .6], [X1 + 1, z + .3]]);
      for (const xx of [-12, -3.5, 6.5, 14]) lane([[xx, Z1 + 1], [xx + 1.2, -20], [xx - .8, -40], [xx + .5, Z0 - 1]]);
      /* little dots of flowers */ for (let i = 0; i < 2600; i++) { x.fillStyle = ["#ffffff", "#ffe36b", "#ff9db0", "#4f9a3c"][i % 4]; x.globalAlpha = .55; x.beginPath(); x.arc(R() * w, R() * h, 3 + R() * 3, 0, 7); x.fill(); } x.globalAlpha = 1;
    });

    /* one merged mesh of turf tiles; a vertex shader flips each one up out of the floor at its own time */
    function tileGeo(order) {
      const P = [], Nn = [], UV = [], C = [], D = [], Sd = [], th = .5, quad = (a, b, c, d, n, side, ctr, dl) => { for (const p of [a, b, c, a, c, d]) { P.push(...p); Nn.push(...n); UV.push((p[0] - X0) / (X1 - X0), (p[2] - Z0) / (Z1 - Z0)); C.push(...ctr); D.push(dl); Sd.push(side); } };
      for (let z = Z1; z > Z0 - 1e-6; z -= TS) for (let x = X0; x < X1 - 1e-6; x += TS) { const x2 = x + TS, z2 = z - TS, ctr = [x + TS / 2, 0, z - TS / 2], dl = order(ctr[0], ctr[2]);
        quad([x, 0, z], [x2, 0, z], [x2, 0, z2], [x, 0, z2], [0, 1, 0], 0, ctr, dl);
        quad([x, -th, z], [x2, -th, z], [x2, 0, z], [x, 0, z], [0, 0, 1], 1, ctr, dl); quad([x2, -th, z2], [x, -th, z2], [x, 0, z2], [x2, 0, z2], [0, 0, -1], 1, ctr, dl);
        quad([x2, -th, z], [x2, -th, z2], [x2, 0, z2], [x2, 0, z], [1, 0, 0], 1, ctr, dl); quad([x, -th, z2], [x, -th, z], [x, 0, z], [x, 0, z2], [-1, 0, 0], 1, ctr, dl); }
      const g = new T.BufferGeometry(), at = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s)); at("position", P, 3); at("normal", Nn, 3); at("uv", UV, 2); at("aC", C, 3); at("aD", D, 1); at("aS", Sd, 1); return g;
    }
    const tileMat = (map) => { const m = new T.MeshStandardMaterial({ map, roughness: .9 }); m.onBeforeCompile = (s) => { s.uniforms.uT = tileU.uT;
      s.vertexShader = "uniform float uT; attribute vec3 aC; attribute float aD, aS; varying float vS;\n" + s.vertexShader.replace("#include <beginnormal_vertex>", `vec3 objectNormal = vec3(normal);
  float tu = clamp((uT - aD) / .42, 0., 1.), te = 1. + 2.2 * pow(tu - 1., 3.) + 1.2 * pow(tu - 1., 2.), ta = (1. - te) * -1.7, tc = cos(ta), ts = sin(ta);
  objectNormal = vec3(objectNormal.x, objectNormal.y * tc - objectNormal.z * ts, objectNormal.y * ts + objectNormal.z * tc);`).replace("#include <begin_vertex>", `vec3 transformed = position; vS = aS;
  { vec3 p = position - aC; p = vec3(p.x, p.y * tc - p.z * ts, p.y * ts + p.z * tc) * (.35 + .65 * min(te, 1.2)); transformed = aC + p + vec3(0., -(1. - te) * 2.4, (1. - te) * .8); if (uT < aD) transformed = aC + vec3(0., -9., 0.); }`);
      s.fragmentShader = "varying float vS;\n" + s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb *= mix(1., .5, vS);"); }; return m; };

    /* a word as two puffs: white outline behind, colour in front */
    const wordPuff = (txt, px, stroke) => puffGeometry(Math.ceil(txt.length * px * .62 + 160), Math.ceil(px * 1.5), (c, w, h) => { c.font = `${px}px "Lilita One"`; c.textAlign = "center"; c.textBaseline = "middle"; if (stroke) { c.lineWidth = stroke; c.lineJoin = "round"; c.strokeText(txt, w / 2, h / 2 + px * .06); } c.fillText(txt, w / 2, h / 2 + px * .06); }, { step: 4, depth: stroke ? .14 : .26, round: stroke ? 18 : 26, scale: .01 });
    const signTex = (txt, bg, fg) => canvasTex(720, 300, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = "rgba(255,255,255,.18)"; x.fillRect(0, 0, w, h * .45); x.font = '220px "Lilita One"'; x.textAlign = "center"; x.textBaseline = "middle"; const k = Math.min(1, (w - 60) / x.measureText(txt).width); x.save(); x.translate(w / 2, h / 2 + 12); x.scale(k, k); x.fillStyle = "rgba(0,0,0,.18)"; x.fillText(txt, 4, 8); x.fillStyle = fg; x.fillText(txt, 0, 0); x.restore(); });

    /* the route from screen points: a flat ribbon on the turf, wider far away so it reads the same size */
    function routeGeo(S, pts, width, y) {
      const loc = pts.map(([a, b]) => toLocal(groundAt(S, a, b)).setY(y)), cur = new T.CatmullRomCurve3(loc, false, "centripetal"), n = 260, P = [], UV = [], I = [], sp = cur.getSpacedPoints(n);
      for (let i = 0; i <= n; i++) { const p = sp[i], q = sp[Math.min(n, i + 1)], o = sp[Math.max(0, i - 1)], d = v1.subVectors(q, o).setY(0).normalize(), w = width * (1 + Math.max(0, -p.z) * .028); const nx = -d.z * w, nz = d.x * w;
        P.push(p.x + nx, p.y, p.z + nz, p.x - nx, p.y, p.z - nz); UV.push(i / n, 0, i / n, 1); if (i < n) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
    }
    const routeMat = (color, edge) => { const m = new T.MeshStandardMaterial({ color, roughness: .45, emissive: "#ffffff", emissiveIntensity: 0, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 + edge, polygonOffsetUnits: -3 + edge });
      m.onBeforeCompile = (s) => { Object.assign(s.uniforms, routeU); s.vertexShader = "varying vec2 vR;\n" + s.vertexShader.replace("void main() {", "void main() { vR = uv;");
        s.fragmentShader = "uniform float uDraw, uPulse; varying vec2 vR;\n" + s.fragmentShader.replace("void main() {", "void main() { if (vR.x > uDraw) discard;").replace("#include <emissivemap_fragment>",
          `totalEmissiveRadiance = vec3(${edge ? "1.,1.,1." : ".45,.6,1."}) * (exp(-pow((vR.x - uPulse) * 16., 2.)) * .75 + 1.4 * exp(-pow((vR.x - uDraw) * 40., 2.)) * step(uDraw, .995));`); }; return m; };

    return {
      fov: 40, light: [-8, 14, 12], lightPower: 2.6, lightColor: "#fff1dc", fill: .55, wallShadow: 0, personShadow: .32, shadowArea: 18, shadowBlur: 4, shadowSize: 2048,
      samples: (t) => (t < 1.3 ? 3 : Math.abs(t - HIT) < .15 || Math.abs(t - C2) < .2 ? 5 : 2), shutter: .5,
      build(S) {
        S.scene.fog = new T.Fog("#dcefff", 55, 105);
        map = new T.Group(); map.rotation.x = PHI; map.position.copy(S.at(540, 1600, 0)); S.scene.add(map); map.updateMatrixWorld(true);
        const gt = groundTex(), cxp = 0, czp = -2.2;
        tiles = new T.Mesh(tileGeo((x, z) => { const d = Math.hypot(x - cxp, (z - czp) * .8); return -.14 + .95 * Math.pow(d / 40, .75) + hash(x * 3.1, z * 1.7) * .1; }), tileMat(gt)); tiles.receiveShadow = true; tiles.frustumCulled = false; map.add(tiles);
        const dOf = (x, z) => -.14 + .95 * Math.pow(Math.hypot(x - cxp, (z - czp) * .8) / 40, .75) + .1;

        /* trees and houses on the turf */
        const R = M.rng(7), clearOf = (x, z) => Math.abs(x) < 3.2 && z > -8 && z < 4;
        const trunkG = new T.CylinderGeometry(.07, .1, .5, 8); trunkG.translate(0, .25, 0); const crownG = new T.IcosahedronGeometry(.42, 1); crownG.translate(0, .78, 0);
        trees = new T.InstancedMesh(trunkG, new T.MeshStandardMaterial({ color: "#8a5a35", roughness: .8 }), 340); crowns = new T.InstancedMesh(crownG, new T.MeshStandardMaterial({ color: "#ffffff", roughness: .7, flatShading: true }), 340);
        for (let i = 0; i < 340; i++) { let x, z; do { x = X0 + 1 + R() * (X1 - X0 - 2); z = Z0 + 3 + R() * (Z1 - Z0 - 4); } while (clearOf(x, z)); treeD.push({ x, z, s: .7 + R() * .8, d: dOf(x, z) + .15 + R() * .12, r: R() * 6 }); crowns.setColorAt(i, col.set(["#3f9e45", "#57b84a", "#2f8a3f", "#74c457", "#4aa34a"][i % 5])); }
        const hb = roundedBox(1, .75, .85, .06, 2); hb.translate(0, .375, 0); const rf = new T.CylinderGeometry(.62, .62, 1.06, 3, 1); rf.rotateZ(Math.PI / 2); rf.rotateX(Math.PI / 6); rf.scale(1, .62, .78); rf.translate(0, .95, 0);
        houses = new T.InstancedMesh(hb, new T.MeshStandardMaterial({ color: "#ffffff", roughness: .7 }), 70); roofs = new T.InstancedMesh(rf, new T.MeshStandardMaterial({ color: "#ffffff", roughness: .55, flatShading: true }), 70);
        for (let i = 0; i < 70; i++) { let x, z; do { x = X0 + 1 + R() * (X1 - X0 - 2); z = Z0 + 3 + R() * (Z1 - Z0 - 4); } while (clearOf(x, z)); houseD.push({ x, z, s: .75 + R() * .5, d: dOf(x, z) + .22 + R() * .1, r: (R() - .5) * .8 });
          houses.setColorAt(i, col.set(["#fbf6ea", "#f3e3c6", "#ffffff", "#eae7f2"][i % 4])); roofs.setColorAt(i, col.set(["#e2533f", "#f08a3c", "#3d6fd8", "#d9473f", "#8f5bd6"][i % 5])); }
        for (let i = 0; i < 300; i++) if (i % 10 === 0) { const k = i / 10, x = -7.5 + k * .52 + (R() - .5) * .2, z = .55 + (R() - .5) * .5; treeD[i] = { x, z, s: .55 + R() * .35, d: dOf(x, z) + .1 + R() * .08, r: R() * 6, bush: 1 }; }
        for (const m of [trees, crowns, houses, roofs]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; map.add(m); }

        /* route: white edge under the blue line */
        routeU = { uDraw: { value: 0 }, uPulse: { value: -1 } };
        routeEdge = new T.Mesh(new T.BufferGeometry(), routeMat("#ffffff", 1)); routeMesh = new T.Mesh(new T.BufferGeometry(), routeMat(V.route, 0)); routeEdge.receiveShadow = routeMesh.receiveShadow = true; map.add(routeEdge, routeMesh);

        /* headline: blue sticker letters with a white rim, behind the head */
        const txt = String(V.word).toUpperCase(); { const c = document.createElement("canvas").getContext("2d"); c.font = '220px "Lilita One"'; word_k = Math.min(1, 860 / (c.measureText(txt).width + 46)); } wordBack = new T.Mesh(wordPuff(txt, 220, 46), new T.MeshStandardMaterial({ color: "#ffffff", roughness: .5 })); word = new T.Mesh(wordPuff(txt, 220, 0), new T.MeshPhysicalMaterial({ color: V.letters, roughness: .3, clearcoat: 1, clearcoatRoughness: .1 }));
        for (const m of [wordBack, word]) { m.castShadow = true; S.scene.add(m); }

        /* map pin: a lathe teardrop with a white disc; turns into a green check */
                const pp = [new T.Vector2(.001, 0)]; for (let i = 1; i <= 16; i++) { const u = i / 16; pp.push(new T.Vector2(.36 * Math.pow(u, .9), u * 1.05)); } for (let i = 0; i <= 28; i++) { const a = -.6 + (i / 28) * (Math.PI / 2 + .6); pp.push(new T.Vector2(Math.max(.001, Math.cos(a) * .66), 1.55 + Math.sin(a) * .66)); }
        pinMat = new T.MeshPhysicalMaterial({ color: V.pin, roughness: .22, clearcoat: 1, clearcoatRoughness: .06 });
        pin = new T.Group(); const body = new T.Mesh(new T.LatheGeometry(pp, 48), pinMat); body.castShadow = true; pin.add(body);
        const dk = (draw) => canvasTex(256, 256, draw);
        const dot = dk((x) => { x.fillStyle = "#fff"; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fill(); x.fillStyle = V.route; x.beginPath(); x.arc(128, 128, 52, 0, 7); x.fill(); });
        const chk = dk((x) => { x.fillStyle = "#fff"; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fill(); x.strokeStyle = V.done; x.lineWidth = 34; x.lineCap = x.lineJoin = "round"; x.beginPath(); x.moveTo(68, 132); x.lineTo(112, 176); x.lineTo(190, 86); x.stroke(); });
        pinDisk = new T.Mesh(new T.CircleGeometry(.42, 48), new T.MeshStandardMaterial({ map: dot, roughness: .4 })); pinDisk.position.set(0, 1.58, .67); pin.add(pinDisk);
        pinDisk.dot = dot; pinDisk.chk = chk; S.scene.add(pin);
        /* the tag that swings out of the pin at the end */
        tagG = new T.Group(); const tb = new T.Mesh(roundedBox(3.4, 1.42, .16, .12, 3), new T.MeshStandardMaterial({ color: V.done, roughness: .5 })), tf = new T.Mesh(new T.PlaneGeometry(3.22, 1.26), new T.MeshStandardMaterial({ map: signTex(String(V.tag), V.done, "#ffffff"), roughness: .45 })); tf.position.z = .085; tb.add(tf);
        tb.position.set(1.9, -.25, 0); tb.castShadow = true; tagG.add(tb); tagRope = new T.Mesh(new T.CylinderGeometry(.025, .025, .5, 6), new T.MeshStandardMaterial({ color: "#333" })); tagRope.rotation.z = Math.PI / 2; tagRope.position.set(.05, .1, 0); tagG.add(tagRope); S.scene.add(tagG);

        /* signposts in front of the person */
        const post = new T.CylinderGeometry(.08, .08, 2.6, 12); post.translate(0, 1.3, 0);
        for (const [txt, bg, fg] of [[V.sign1, V.sign1Color, "#1c1c28"], [V.sign2, V.sign2Color, "#ffffff"]]) { const g = new T.Group(), side = new T.MeshStandardMaterial({ color: bg, roughness: .5 });
          const b = new T.Mesh(roundedBox(3.4, 1.42, .18, .12, 3), side), f = new T.Mesh(new T.PlaneGeometry(3.22, 1.26), new T.MeshStandardMaterial({ map: signTex(String(txt), bg, fg), roughness: .45 })); f.position.z = .095; b.add(f); b.position.y = 3.15; b.castShadow = true;
          const p = new T.Mesh(post, new T.MeshStandardMaterial({ color: "#f3efe6", roughness: .6 })); p.castShadow = true; g.add(b, p); S.scene.add(g); signs.push(g); }

        /* soft contact shadows (blobs) and the dust ring of the landing pin */
        const blobT = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(0,0,0,.55)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
        for (const k of ["pin", "s0", "s1"]) { const b = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 })); b.rotation.x = -Math.PI / 2; map.add(b); blobs[k] = b; }
        dust = new T.Mesh(new T.TorusGeometry(1, .08, 8, 64), new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, depthWrite: false })); dust.rotation.x = -Math.PI / 2; map.add(dust);
      },
      update(t, S) {
        const F = who(S); tileU.uT.value = t;
        /* trees and houses pop up after their tile, and hop on the second hit */
        const hop = (d) => .16 * Math.max(0, ring(t - H2 - d * .3, 7, 20));
        treeD.forEach((d, i) => { const u = t - d.d, k = u > 0 ? spring(u, 8, 16) : 0; e1.set(0, d.r, 0); q1.setFromEuler(e1); const by = d.bush ? .62 : 1; sc.set(d.s * k * (d.bush ? 1.5 : 1), d.s * k * (1 + hop(d.d)) * by, d.s * k * (d.bush ? 1.3 : 1)); m4.compose(v1.set(d.x, d.bush ? -.32 : 0, d.z), q1, sc); trees.setMatrixAt(i, m4); crowns.setMatrixAt(i, m4); });
        houseD.forEach((d, i) => { const u = t - d.d, k = u > 0 ? spring(u, 8, 15) : 0; e1.set(0, d.r, 0); q1.setFromEuler(e1); sc.set(d.s * Math.min(k, 1.15), d.s * k * (1 + hop(d.d)), d.s * Math.min(k, 1.15)); m4.compose(v1.set(d.x, 0, d.z), q1, sc); houses.setMatrixAt(i, m4); roofs.setMatrixAt(i, m4); });
        for (const m of [trees, crowns, houses, roofs]) m.instanceMatrix.needsUpdate = true;

        /* the route (rebuilt only when the face moves enough) */
        const pinX = cl(F.x - F.w * .78, 120, 260), tipY = F.top + 150;
        const key = `${Math.round(F.x / 6)}|${Math.round(F.top / 6)}`;
        if (key !== routeKey) { routeKey = key; const pts = [[200, 1700], [330, 1800], [560, 1840], [770, 1800], [880, 1700], [1000, 1480], [1010, 1200], [940, 900], [F.x + 120, F.top + 120], [F.x - 160, F.top + 140], [pinX + 40, tipY + 20], [pinX, tipY]];
          for (const [m, w, y] of [[routeEdge, .42, .14], [routeMesh, .3, .2]]) { m.geometry.dispose(); m.geometry = routeGeo(S, pts, w, y); } }
        routeU.uDraw.value = M.inOut(prog(t, .55, HIT - .02)); routeU.uPulse.value = t > H2 - .1 ? lerp(-.1, 1.15, prog(t, H2 - .1, H2 + .55)) : -1;

        /* pin: drops out of the sky onto the end of the route, squashes, spins into a check on the last hit */
        const tip = groundAt(S, pinX, tipY), ks = S.sizeAt(tip.z), ph = 2.6 * ks, u = t - (HIT - .26), fall = u < 0 ? 1 : 1 - Math.min(1, (u / .26) ** 2), land = t - HIT;
        const sq = land > 0 ? ring(land, 8, 24) * .22 : 0, spin = t > C2 - .05 ? outBack(prog(t, C2 - .05, C2 + .35), 1.4) * Math.PI * 2 : 0;
        pin.visible = u > -.3; pin.position.copy(tip).add(v1.set(0, fall * 9, 0)); pin.scale.set(ph / 2.2 * (1 + sq * .6), ph / 2.2 * (1 - sq), ph / 2.2 * (1 + sq * .6)); pin.rotation.set(0, spin, .04 * Math.sin(t * 2.2) * (land > 0 ? 1 : 0));
        const done = t > C2 + .08; pinMat.color.set(done ? V.done : V.pin); pinDisk.material.map = done ? pinDisk.chk : pinDisk.dot;
        const tl = toLocal(tip); blobs.pin.position.set(tl.x + .25, .07, tl.z - .1); const bs = ph * (.55 + .35 * fall) * (u > -.3 ? 1 : 0); blobs.pin.scale.set(bs, bs * .6, 1); blobs.pin.material.opacity = 1 - fall * .7;
        dust.visible = land > 0 && land < .6; dust.position.set(tl.x, .1, tl.z); dust.scale.setScalar(ph * (.4 + outCubic(land / .6) * 1.4)); dust.material.opacity = .8 * (1 - land / .6);
        /* tag swings out from the pin head */
        const tg = t - (C2 + .1); tagG.visible = tg > 0; if (tg > 0) { pin.updateMatrixWorld(true); const hd = pin.localToWorld(v2.set(.5, 1.55, 0)), k = Math.min(1, spring(tg, 8, 15)); tagG.position.copy(hd); tagG.scale.setScalar(ks * Math.max(.01, k)); tagG.rotation.set(0, -.25, -.45 * ring(tg, 5, 11) - .06); }

        /* headline: lands with the pin */
        const wy = cl(F.top - 150, 250, 420), wz = -1.4, hw = t - (HIT - .04), wk = hw > 0 ? spring(hw, 9, 17) : 0, punch = ring(t - H2, 8, 22) * .05 + ring(t - C1, 9, 24) * .03;
        for (const m of [word, wordBack]) { m.visible = hw > 0; const s0 = word_k * S.sizeAt(wz) * (1 + punch); m.scale.set(s0 * wk, s0 * wk, s0); m.position.copy(S.at(540, wy, wz)); m.rotation.set(0, 0, .03 * Math.sin(t * 1.6)); } wordBack.position.z -= .2;

        /* signposts spring out of the turf */
        [[235, 1730, C1 - .1], [845, 1715, H2 - .1]].forEach(([sx, sy, t0], i) => { const g = signs[i], u = t - t0, k = u > 0 ? spring(u, 8, 16) : 0, w = groundAt(S, sx, sy), kk = S.sizeAt(w.z) * .95;
          g.visible = u > 0; g.position.copy(w); g.scale.set(kk * Math.min(1.1, k), kk * k, kk); g.rotation.set(0, (i ? -1 : 1) * .2, (i ? 1 : -1) * .05 * ring(u, 5, 12));
          const b = blobs["s" + i], l = toLocal(w); b.position.set(l.x + .3, .06, l.z); b.scale.set(2.4 * kk * k, 1.2 * kk * k, 1); });
      },
      after(t) { const a = (t >= HIT ? 11 * Math.exp(-(t - HIT) * 10) : 0) + (t >= H2 ? 6 * Math.exp(-(t - H2) * 11) : 0) + [C1, C2].reduce((s, h) => s + (t >= h ? 3 * Math.exp(-(t - h) * 15) : 0), 0);
        document.getElementById("shake").style.transform = a < .05 ? "none" : `translate(${(a * Math.sin(t * 97)).toFixed(2)}px,${(a * Math.cos(t * 121)).toFixed(2)}px)`; },
    };
  },
});
