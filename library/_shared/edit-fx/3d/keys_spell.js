/* keys_spell: a sheet of studio paper rolls down behind the person and a chunky mechanical keyboard rises into the bottom of the
   shot. It plays itself (waves of key presses run across it, faster and faster), the whole board tenses and, on the big hit,
   every keycap blasts off its spring. Most rain back into their sockets, a few stay floating, and the letters of the line fly
   round in front of the person and slam into place behind the head, one by one, as two rows of big caps. Enter jumps and
   slams on the second hit and the whole word nods. Original work. Contract: README.md here. */
Stage3D.define("keys_spell", {
  duration: 3.7,
  fonts: [["Outfit KS", "../../../themes/fashion/fonts/files/Outfit-Variable.ttf", "100 900"]],
  defaults: {
    word1: "JUST", word2: "TYPE",                     // the two rows of the line, up to 4 letters each
    cream: "#F3EAD7", ink: "#13261C", dark: "#34393A", accent: "#F6B02C", enter: "#E5432D", shell: "#24493A", paper: "#A3B59A",
  },
  setup(V, M) {
    const T = THREE, { canvasTex } = Stage3D, { cl, lerp, ring, hash } = M, PI = Math.PI;
    const W = 1080, H = 1920, U = 100;
    const HIT = 1.70, LAST = 2.16, ENTER = 2.62, TAIL = 3.07;          // blast-off, last letter lands, enter slams, a last ripple
    const sm = (t, a, b) => M.smooth(t, a, b), outExpo = M.outExpo, v3 = (x, y, z) => new T.Vector3(x, y, z);
    const DROP = 175;                                                   // the "camera tilts up" at the hit: the person moves this far down (px)
    let S0 = null; const at = (px, py, z) => S0.at(px, py, z);

    /* ---------- geometry ---------- */
    function merge(list) {
      const P = [], N = [], UV = [], C = [], put = (a, b) => { for (let i = 0; i < b.length; i++) a.push(b[i]); };
      for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0, n = g.attributes.position.count; put(P, g.attributes.position.array); put(N, g.attributes.normal.array); put(UV, g0.userData.blank ? new Array(n * 2).fill(.02) : g.attributes.uv.array); put(C, g.attributes.color ? g.attributes.color.array : new Array(n * 3).fill(g0.userData.tone || 1)); }
      const o = new T.BufferGeometry(); o.setAttribute("position", new T.Float32BufferAttribute(P, 3)); o.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); o.setAttribute("uv", new T.Float32BufferAttribute(UV, 2)); o.setAttribute("color", new T.Float32BufferAttribute(C, 3)); return o;
    }
    const CAPH = .66;
    /* a sculpted keycap, w x d key units, standing on y=0: hollow inside with a stem, tapered walls, rolled top edge, dished top */
    function capGeo(w, d) {
      const h = CAPH, cs = 9, sd = 7, parts = [];
      const ringPts = (hx, hz, r) => { const o = [], q = [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]; r = Math.min(r, hx, hz);
        q.forEach(([sx, sz, k], c) => { for (let i = 0; i <= cs; i++) { const a = (k + i / cs) * PI / 2; o.push([sx * (hx - r) + Math.cos(a) * r, sz * (hz - r) + Math.sin(a) * r]); }
          const p = o[o.length - 1], n = q[(c + 1) % 4], a = n[2] * PI / 2, e = [n[0] * (hx - r) + Math.cos(a) * r, n[1] * (hz - r) + Math.sin(a) * r]; for (let i = 1; i < sd; i++) o.push([lerp(p[0], e[0], i / sd), lerp(p[1], e[1], i / sd)]); }); return o; };
      const bx = w / 2 - .028, bz = d / 2 - .028, tx = w / 2 - .135, tz = d / 2 - .14, oz = -.022, b = .075;
      const dish = (x, z) => -.062 * Math.max(0, 1 - Math.pow(Math.abs(x) / tx, 2.2)) * Math.max(0, 1 - Math.pow(Math.abs(z - oz) / tz, 2.6) * .85);
      const seg = (list) => { const P = [], uv = [], C = [], I = []; let n = 0; list.forEach(([pts, yf, tone]) => { n = pts.length; pts.forEach(([x, z]) => { P.push(x, typeof yf === "function" ? yf(x, z) : yf, z); uv.push(x / w + .5, .5 - z / d); C.push(tone, tone, tone); }); });
        for (let i = 0; i < list.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, e = i * n + ((j + 1) % n), f = a + n, g = e + n; I.push(a, f, e, e, f, g); }
        const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); parts.push(g); };
      const off = (pts, k) => pts.map(([x, z]) => [x, z + k]), ix = bx - .085, iz = bz - .085;
      seg([0, .5, 1].map((k) => [ringPts(Math.max(.001, (ix - .05) * k), Math.max(.001, (iz - .05) * k), .08 * k + .001), h - .17, .3]));                                   // ceiling
      seg([[ringPts(ix - .05, iz - .05, .1), h - .17, .3], [ringPts(ix - .02, iz - .02, .08), h * .35, .45], [ringPts(ix, iz, .07), .012, .75]]);                          // inner wall
      seg([[ringPts(ix, iz, .07), .012, .85], [ringPts(ix + .02, iz + .02, .08), 0, .9], [ringPts(bx - .012, bz - .012, .085), 0, .9], [ringPts(bx, bz, .09), .014, .9]]);   // rim
      const wall = []; for (let i = 0; i <= 7; i++) { const k = i / 7, e = Math.pow(k, 1.18); wall.push([off(ringPts(lerp(bx, tx + .012, e), lerp(bz, tz + .012, e), lerp(.09, .17, k)), oz * k), .014 + k * (h - b - .014), lerp(.8, 1, Math.min(1, k * 2))]); }
      for (let i = 1; i <= 6; i++) { const a = (i / 6) * PI / 2, ins = b * (1 - Math.cos(a)) * 1.05; wall.push([off(ringPts(tx + .012 - ins, tz + .012 - ins, .17 - ins * .5), oz), (x, z) => h - b + b * Math.sin(a) + dish(x, z) * (i / 6), 1]); }
      const ex = tx + .012 - b * 1.05, ez = tz + .012 - b * 1.05; for (let i = 1; i <= 12; i++) { const k = 1 - i / 12; wall.push([off(ringPts(Math.max(.0005, ex * k), Math.max(.0005, ez * k), Math.max(.0004, (.17 - b * .5) * k)), oz), (x, z) => h + dish(x, z), 1]); }
      seg(wall);
      const blank = (g, y, tone) => { g.translate(0, y, 0); g.userData = { blank: 1, tone }; parts.push(g); };
      blank(new T.BoxGeometry(.16, h - .2, .05), (h - .2) / 2 + .03, .6); blank(new T.BoxGeometry(.05, h - .2, .16), (h - .2) / 2 + .03, .6); blank(new T.CylinderGeometry(.14, .14, h - .26, 24, 1, true), (h - .26) / 2 + .09, .5);
      return merge(parts);
    }
    function rr(w, h, r) { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, PI / 2, PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, PI, PI * 1.5); return s; }

    /* ---------- legends: letters in a heavy rounded sans, plus our own little icon set (100 x 100 box) ---------- */
    const GL = {
      esc: (x) => { x.arc(50, 50, 20, 0, 7); }, back: (x) => { x.moveTo(74, 50); x.lineTo(28, 50); x.moveTo(44, 33); x.lineTo(27, 50); x.lineTo(44, 67); }, shift: (x) => { x.moveTo(50, 74); x.lineTo(50, 28); x.moveTo(32, 46); x.lineTo(50, 27); x.lineTo(68, 46); },
      sq: (x) => { x.roundRect(31, 31, 38, 38, 9); }, tri: (x) => { x.moveTo(50, 30); x.lineTo(71, 67); x.lineTo(29, 67); x.closePath(); }, l: (x) => { x.moveTo(58, 32); x.lineTo(40, 50); x.lineTo(58, 68); }, r: (x) => { x.moveTo(42, 32); x.lineTo(60, 50); x.lineTo(42, 68); }, d: (x) => { x.moveTo(32, 42); x.lineTo(50, 60); x.lineTo(68, 42); },
      enter: (x) => { x.moveTo(72, 28); x.lineTo(72, 56); x.lineTo(28, 56); x.moveTo(43, 40); x.lineTo(27, 56); x.lineTo(43, 72); },
    };
    let grain;
    const capTex = (col, ink, leg, w = 1, d = 1, big = false) => { const s = 512; return canvasTex(s * Math.min(w, 2), s * Math.min(d, 2), (x, a, b) => { x.fillStyle = col; x.fillRect(0, 0, a, b); if (!leg) return; x.fillStyle = x.strokeStyle = ink;
      if (GL[leg]) { const k = (Math.min(a, b) / 100) * (leg === "enter" ? .86 : .92); x.translate(a / 2 - 50 * k, b * .478 - 50 * k); x.scale(k, k); x.lineWidth = leg === "enter" ? 10 : 8; x.lineCap = x.lineJoin = "round"; x.beginPath(); GL[leg](x); x.stroke(); }
      else { x.font = `800 ${big ? 392 : 330}px "Outfit KS"`; x.textAlign = "left"; x.textBaseline = "alphabetic"; const m = x.measureText(leg), gw = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent; const k = Math.min(1, a * .8 / gw); x.translate(a / 2, b * .478); x.scale(k, k); x.fillText(leg, -gw / 2 + m.actualBoundingBoxLeft, gh / 2 - m.actualBoundingBoxDescent); } }); };
    const capMat = (col, ink, leg, w, d, big) => new T.MeshPhysicalMaterial({ map: capTex(col, ink, leg, w, d, big), vertexColors: true, roughness: .52, specularIntensity: .6, clearcoat: .12, clearcoatRoughness: .4, bumpMap: grain, bumpScale: .5, envMapIntensity: .62 });

    /* ---------- keyboard layout: 11 x 4 straight grid ---------- */
    const W1 = String(V.word1).trim().toUpperCase(), W2 = String(V.word2).trim().toUpperCase();
    for (const w of [W1, W2]) if ([...w].length > 4 || /\s/.test(w)) throw new Error(`word1 and word2 are one word of up to 4 letters each, and "${w}" is not`);
    const KU = .79, keys = [], K = (ch, x, z, w = 1, d = 1, kind = "c") => keys.push({ ch, x: x + w / 2 - 5.5, z: z + d / 2 - 2, w, d, kind, id: keys.length });
    const accentSet = new Set(W2.split("").filter((c) => !W1.includes(c)));
    [..."QWERTYUIOP"].forEach((c, i) => K(c, i, 0)); K("back", 10, 0, 1, 1, "m"); [..."ASDFGHJKL"].forEach((c, i) => K(c, i, 1)); K("enter", 9, 1, 2, 2, "e");
    K("shift", 0, 2, 1, 1, "m"); [..."ZXCVBNM"].forEach((c, i) => K(c, i + 1, 2)); K("?", 8, 2); K("esc", 0, 3, 1, 1, "a"); K("sq", 1, 3, 1, 1, "m"); K("tri", 2, 3, 1, 1, "m"); K("", 3, 3, 5, 1, "c"); K("l", 8, 3, 1, 1, "m"); K("d", 9, 3, 1, 1, "m"); K("r", 10, 3, 1, 1, "m");
    const geos = {}, geo = (w, d) => geos[w + "_" + d] || (geos[w + "_" + d] = capGeo(w, d));
    const WORDS = [...(W1 + W2)], caps = []; let wordCaps = [], instSpring, instHouse, instStem, desk, board, deskG, paper, tube, foot;

    function buildBoard(S) {
      const caseM = new T.MeshPhysicalMaterial({ color: V.shell, roughness: .36, metalness: .12, clearcoat: .55, clearcoatRoughness: .28, envMapIntensity: .9 });
      const outer = rr(11.7, 4.72, .42); outer.holes.push(rr(11.1, 4.12, .16));
      const frame = new T.Mesh(new T.ExtrudeGeometry(outer, { depth: .62, bevelEnabled: true, bevelThickness: .09, bevelSize: .09, bevelOffset: -.09, bevelSegments: 6, curveSegments: 14 }), caseM); frame.rotation.x = -PI / 2; frame.position.y = -.5;
      const base = new T.Mesh(new T.ExtrudeGeometry(rr(11.5, 4.5, .36), { depth: .5, bevelEnabled: true, bevelThickness: .08, bevelSize: .08, bevelSegments: 4, curveSegments: 12 }), caseM); base.rotation.x = -PI / 2; base.position.y = -.92;
      const plate = new T.Mesh(new T.BoxGeometry(11.12, .1, 4.14), new T.MeshStandardMaterial({ color: "#1b2823", roughness: .5, metalness: .5 })); plate.position.y = -.2;
      for (const m of [frame, base, plate]) { m.castShadow = m.receiveShadow = true; board.add(m); }
      class Helix extends T.Curve { getPoint(t) { const a = t * PI * 2 * 5; return v3(Math.cos(a) * .165, t, Math.sin(a) * .165); } }
      const n = keys.length, metal = new T.MeshStandardMaterial({ color: "#e9dfc6", metalness: 1, roughness: .22, envMapIntensity: 1.5 });
      instSpring = new T.InstancedMesh(new T.TubeGeometry(new Helix(), 110, .027, 8), metal, n);
      const hs = new T.ExtrudeGeometry(rr(.58, .58, .07), { depth: .16, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelOffset: -.05, bevelSegments: 3 }); hs.rotateX(-PI / 2);
      instHouse = new T.InstancedMesh(hs, new T.MeshStandardMaterial({ color: "#2e3a35", roughness: .35 }), n);
      instStem = new T.InstancedMesh(merge([new T.BoxGeometry(.2, .24, .07), new T.BoxGeometry(.07, .24, .2)]), new T.MeshStandardMaterial({ color: V.accent, roughness: .4 }), n);
      for (const m of [instSpring, instHouse, instStem]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; board.add(m); }
      /* desk: a thick slab with a rounded far edge */
      const s = new T.Shape(); s.moveTo(-14, -3); s.lineTo(0, -3); s.lineTo(0, -.28); s.absarc(-.28, -.28, .28, 0, PI / 2); s.lineTo(-14, 0);
      const g = new T.ExtrudeGeometry(s, { depth: 40, bevelEnabled: false, curveSegments: 16 }); g.translate(0, 0, -20); g.rotateY(PI / 2);
      desk = new T.Mesh(g, new T.MeshStandardMaterial({ color: new T.Color(V.paper).multiplyScalar(.62), roughness: .62, envMapIntensity: .55 })); desk.receiveShadow = true; deskG.add(desk);
    }
    /* ---------- casting: which cap does what ---------- */
    const faceCam = (tx, ty, tz) => new T.Quaternion().setFromEuler(new T.Euler(PI / 2 + tx, 0, 0)).premultiply(new T.Quaternion().setFromEuler(new T.Euler(0, ty, tz)));
    const colOf = (k) => (k.kind === "e" ? [V.enter, "#FFF3E2"] : k.kind === "m" ? [V.dark, "#EDE3CE"] : k.kind === "a" || accentSet.has(k.ch) ? [V.accent, V.ink] : [V.cream, V.ink]);
    function buildCaps(S) {
      const mkCap = (k, mat) => { const m = new T.Mesh(geo(k.w, k.d), mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; S.scene.add(m); return m; };
      for (const k of keys) { const [c, i] = colOf(k), cap = { k, mesh: mkCap(k, capMat(c, i, k.ch, k.w, k.d, WORDS.includes(k.ch))), role: "jump", seed: k.id + 1 }; k.cap = cap; caps.push(cap); }
      const by = (ch) => caps.find((c) => c.k.ch === ch && !c.clone);
      /* the word: two rows of big caps behind the head */
      const rows = [W1, W2], hits = [[1.90, 1.935, 1.97, 2.005], [2.04, 2.075, 2.11, LAST]], used = new Set(); let n = 0;
      rows.forEach((w, r) => [...w].forEach((ch, i) => {
        let c = by(ch); if (!c || used.has(c) || (r === 1 && !accentSet.has(ch))) { const k = c ? c.k : keys[15]; c = { k: Object.assign({}, k, { w: 1, d: 1 }), mesh: mkCap({ w: 1, d: 1 }, capMat(r ? V.accent : V.cream, V.ink, ch, 1, 1, true)), seed: 60 + n, clone: true }; caps.push(c); } used.add(c);
        const px = 540 + (i - (w.length - 1) / 2) * 218, py = r ? 590 : 368, hit = r === 1 && i === w.length - 1 ? LAST : hits[r][i], right = px > 540;
        Object.assign(c, { role: "word", r, i, n, hit, go: HIT + n * .012, target: at(px, py, -3.6), pxT: px, pyT: py, q: faceCam(r ? -.02 : .05, (hash(n, 5) - .5) * .14, (hash(n, 9) - .5) * .09), sc: 2.46,
          spin: v3(1, (hash(n, 2) - .5) * .8, (hash(n, 4) - .5) * .9).normalize(), turns: hash(n, 6) > .5 ? 1 : -1,
          mid: [at(right ? 850 + hash(n, 1) * 150 : 40 + hash(n, 1) * 90, 1180, 3), at(right ? px * .5 + 470 : px * .6 + 10, r ? 640 : 520, 4.2), at(px + (hash(n, 3) - .5) * 60, py - 26, 5.2)] }); n++;
      }));
      /* caps that leave and stay floating: waypoints in screen px + depth, the last one is where they float */
      const fly = (ch, sc, pts, rot, dur) => { const c = by(ch); if (!c || c.role !== "jump") return; Object.assign(c, { role: "fly", sc, pts: pts.map((p) => at(...p)), q: new T.Quaternion().setFromEuler(new T.Euler(...rot)), dur, spin: v3(hash(c.seed, 1) - .5, hash(c.seed, 2) - .5, hash(c.seed, 3) - .5).normalize(), turns: hash(c.seed, 4) > .5 ? 2 : -2 }); };
      fly("Q", 1.15, [[30, 1150, 4], [40, 700, 2.5], [88, 860, -2.4]], [1.2, .5, .5], 1.0);
      fly("G", 1.2, [[960, 1150, 4], [980, 760, 1.5], [700, 800, -2.6], [990, 860, -2.4]], [1.15, -.5, -.35], 1.05);
      fly("M", 1.25, [[900, 1200, 5], [1010, 900, 2], [960, 1010, -2.2]], [1.0, -.3, .5], .9);
      fly("esc", 1.5, [[120, 1300, 6], [-60, 900, 9], [70, 1330, 7]], [1.5, .22, .3], 1.1);
      fly("r", 1.6, [[900, 1400, 7], [880, 1000, 10], [1150, 700, 9], [1010, 1270, 6.5]], [1.5, -.3, -.3], 1.15);
      fly("V", 1.5, [[560, 1330, 9], [760, 1330, 15], [1700, 1150, 17]], [2.2, .6, .9], .62);
      fly("A", 1.4, [[60, 1500, 9], [60, 1150, 14.5], [-260, 500, 17]], [2.2, .6, .9], .7);
      /* the rest hop and rain back into their sockets; the ones under the face stay low */
      for (const c of caps) if (c.role === "jump") { const s = c.seed, px = 540 + c.k.x * 88, face = px > 230 && px < 850, wide = c.k.w > 1; c.go = HIT + hash(s, 1) * .03; c.land = wide ? 2.06 : face ? 1.98 + hash(s, 2) * .1 : 2.22 + hash(s, 2) * .3; c.high = wide ? 1.0 : face ? .8 + hash(s, 3) * .8 : 4 + hash(s, 3) * 4.5; c.toCam = face ? .3 + hash(s, 4) * .8 : .4 + hash(s, 4) * 2.2; c.side = (hash(s, 5) - .5) * 1.2 + (face ? 0 : px > 540 ? .5 : -.4);
        c.spin = v3(hash(s, 6) - .5, (hash(s, 7) - .5) * .5, hash(s, 8) - .5).normalize(); c.turns = wide ? 0 : (hash(s, 9) > .5 ? 1 : -1) * (hash(s, 10) > .6 && !face ? 2 : 1); }
      wordCaps = caps.filter((c) => c.role === "word");
    }

    /* ---------- the studio paper that rolls down over the room, with its tube; a soft dark gradient over the bottom of the person ---------- */
    function buildSet(S) {
      const pz = -8, k = S.sizeAt(pz);
      const pt = canvasTex(540, 1020, (c, w, h) => { c.fillStyle = V.paper; c.fillRect(0, 0, w, h);
        let g = c.createRadialGradient(w * .36, h * .25, 10, w * .36, h * .25, w * .9); g.addColorStop(0, "rgba(246,247,226,.62)"); g.addColorStop(1, "rgba(246,247,226,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
        g = c.createRadialGradient(w * .42, h * .36, w * .6, w * .42, h * .36, w * 1.45); g.addColorStop(0, "rgba(40,66,48,0)"); g.addColorStop(1, "rgba(40,66,48,.5)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
        g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(40,66,48,.10)"); g.addColorStop(.22, "rgba(40,66,48,0)"); g.addColorStop(.55, "rgba(40,66,48,0)"); g.addColorStop(.8, "rgba(40,66,48,.34)"); g.addColorStop(1, "rgba(40,66,48,.34)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${i % 2 ? "255,255,240" : "20,40,25"},${.035 * hash(i, 9)})`; c.fillRect(w * hash(i, 1), h * hash(i, 2), 1.5, 1.5); } });
      paper = new T.Group(); S.scene.add(paper);
      const pm = new T.Mesh(new T.PlaneGeometry(12 * k, 21.2 * k), new T.MeshBasicMaterial({ map: pt })); pm.renderOrder = -20; paper.add(pm); paper.position.z = pz;
      tube = new T.Mesh(new T.CylinderGeometry(.32, .32, 13 * k, 40), new T.MeshStandardMaterial({ color: new T.Color(V.paper).lerp(new T.Color("#fff"), .25), roughness: .7 })); tube.rotation.z = PI / 2; tube.position.set(0, -10.6 * k, .3); tube.castShadow = true; paper.add(tube);
      const ft = canvasTex(8, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(26,46,33,0)"); g.addColorStop(1, "rgba(26,46,33,.42)"); c.fillStyle = g; c.fillRect(0, 0, w, h); });
      foot = new T.Mesh(new T.PlaneGeometry(11, 5.2), new T.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false })); foot.position.copy(S.at(540, 1440, .05)); foot.renderOrder = -3; S.scene.add(foot);
    }
    /* the light of a green photo studio, for the reflections */
    function buildEnv(S) {
      const e = new T.Scene(), box = (w, h, x, y, z, p, c = "#ffffff") => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(p), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
      e.add(new T.Mesh(new T.SphereGeometry(60, 32, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 p;void main(){float k=smoothstep(-.6,.8,p.y);gl_FragColor=vec4(mix(vec3(.10,.16,.11),vec3(.50,.56,.45),k),1.);}" })));
      box(22, 16, -24, 26, 18, 5.5, "#fff4e2"); box(6, 34, 32, 6, 14, 5, "#f4fff0"); box(34, 5, 0, 34, -16, 5); box(9, 20, -34, 2, -10, 2.2, "#dfeeda"); box(30, 8, 0, 8, 40, .9, "#fff8ec");
      S.scene.environment = new T.PMREMGenerator(S.R).fromScene(e, .02).texture;
      const rim = new T.DirectionalLight("#e8f3df", 1.0); rim.position.set(12, 6, -6); S.scene.add(rim);
    }
    function build(S) {
      S0 = S;
      grain = canvasTex(256, 256, (x, w, h) => { const d = x.createImageData(w, h); for (let i = 0; i < w * h; i++) { const n = 118 + hash(i, 1) * 60 + hash(i >> 1, 3) * 30; d.data.set([n, n, n, 255], i * 4); } x.putImageData(d, 0, 0); }, false); grain.wrapS = grain.wrapT = T.RepeatWrapping;
      board = new T.Group(); deskG = new T.Group(); S.scene.add(board, deskG);
      buildEnv(S); buildSet(S); buildBoard(S); buildCaps(S);
    }

    /* ---------- motion ---------- */
    const WAVES = [[.16, .034, .36, .5], [.50, .028, .33, .6], [.78, .022, .30, .68], [1.01, .016, .27, .72], [1.20, .011, .25, .76], [1.36, .006, .24, .8]];   // start, s per column, press length, hop height
    const PRESS = .27, EN = { x: 4.5, z: 0 }, distE = (k) => Math.hypot(k.x - EN.x, k.z - EN.z);
    function keyY(k, t) {
      let y = 0; const calm = 1 - sm(t, 1.54, 1.62);
      if (t < HIT) WAVES.forEach(([s, st, d, h], n) => { const q = (t - s - ((n % 2 ? 5 - k.x : k.x + 5) + (k.z + 1.5) * .7) * st) / d; if (q > 0 && q < 1) y += (q < .32 ? -PRESS * Math.sin(PI * q / .32) : h * (k.w > 2 ? .5 : 1) * Math.sin(PI * (q - .32) / .68)) * calm; });
      if (y > 0) y = .85 * Math.tanh(y / .85);
      y = Math.max(-PRESS, y) - PRESS * sm(t, 1.56, 1.66) * (t < HIT ? 1 : Math.exp(-(t - HIT) * 60));
      if (k.kind !== "e") { const dd = distE(k); y += ring(t - ENTER - dd * .026, 9, 20) * .62 * Math.exp(-dd * .05); }
      { const dd = Math.hypot(k.x + 5, k.z); y += ring(t - TAIL - dd * .02, 8, 22) * .32; }                                   // a last ripple across the board
      if (t > 2.9) y += .16 * Math.pow(Math.max(0, Math.sin((t - 2.9) * 5.5 - k.x * .55 - k.z * .25)), 2) * sm(t, 3.15, 3.5);
      return Math.max(-PRESS, y);
    }
    const curve = (pts, s, out) => { const n = pts.length - 1, f = cl(s) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)]; for (const a of ["x", "y", "z"]) out[a] = .5 * (2 * p1[a] + (p2[a] - p0[a]) * u + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * u * u + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * u * u * u); return out; };
    const tmpQ = new T.Quaternion(), tmpV = v3(0, 0, 0), bq = new T.Quaternion(), M4 = new T.Matrix4(), E = new T.Euler();
    const personDrop = (t) => 18 * sm(t, .4, 1.5) + (DROP - 18) * outExpo((t - HIT + .035) / .42);
    const onKey = (m, k, y) => m.position.set(k.x, y, k.z).applyMatrix4(board.matrixWorld);

    function update(t, S) {
      const pre = t < HIT, rise = 1 - Math.pow(1 - cl(t / .34), 3), tense = pre ? sm(t, .9, 1.6) : 0, sq = pre ? sm(t, 1.5, 1.66) : 0;
      const kick = ring(t - HIT, 9, 26) * -.5 + ring(t - ENTER, 10, 30) * -.34 + ring(t - LAST, 12, 34) * -.06 + ring(t - TAIL, 12, 30) * -.08, base = at(540, 1765, 3.1), tilt = .50;
      board.position.set(base.x + tense * .035 * Math.sin(t * 171), base.y - (1 - rise) * 6.5 + kick + tense * .03 * Math.sin(t * 203) - sq * .12, base.z);
      board.rotation.set(tilt + ring(t - HIT, 8, 22) * .05 + ring(t - ENTER, 9, 26) * .02, tense * .006 * Math.sin(t * 187) + ring(t - ENTER, 8, 24) * -.012, ring(t - ENTER, 8, 24) * -.022 + tense * .006 * Math.sin(t * 157));
      board.scale.setScalar(KU); board.updateMatrixWorld(true); bq.copy(board.quaternion);
      deskG.position.set(0, base.y - (1 - rise) * 6.5, base.z); deskG.rotation.x = tilt; desk.position.set(0, -1.02 * KU, -3.2);
      for (const c of caps) {
        const k = c.k, m = c.mesh, y = keyY(k, t); m.visible = true; c.lift = y;
        onKey(m, k, y); m.quaternion.copy(bq); m.scale.setScalar(KU);
        if (pre && y > 0) m.quaternion.multiply(tmpQ.setFromEuler(E.set(Math.sin(k.id * 2.1) * y * .22, 0, Math.cos(k.id * 1.7) * y * .25)));
        if (k.kind === "e") {                     // ENTER wakes up, jumps and slams on the second hit
          const up = sm(t, ENTER - .42, ENTER - .1), down = cl((t - ENTER + .07) / .07), a = t < ENTER ? up * (1 - down * down * down) : 0, g = ring(t - ENTER, 16, 40);
          const pr = pre ? y : t < ENTER ? -PRESS * .6 * sm(t, ENTER - .49, ENTER - .42) * (1 - sm(t, ENTER - .42, ENTER - .34)) - PRESS * down * down * down : -PRESS * (1 - sm(t, ENTER + .1, ENTER + .22)) + ring(t - ENTER - .12, 9, 24) * .12;
          m.position.set(k.x - a * .35, pr + a * 1.9, k.z - a * .2).applyMatrix4(board.matrixWorld); const s = KU * (1 + a * .34); m.scale.set(s * (1 + g * .1), s * (1 - g * .22), s * (1 + g * .1));
          m.quaternion.multiply(tmpQ.setFromEuler(E.set(-a * .16 + a * .05 * Math.sin(t * 34), 0, a * .16))); c.lift = pr + a * 2; continue;
        }
        if (c.role === "jump" && t > c.go) {
          if (t < c.land) { const x = (t - c.go) / (c.land - c.go), p = 1 - Math.pow(Math.abs(2 * x - 1), 2.2), px = Math.sin(PI * x); m.position.x += c.side * px; m.position.y += c.high * p; m.position.z += c.toCam * px; m.scale.setScalar(KU * (1 + .22 * px)); m.quaternion.multiply(tmpQ.setFromAxisAngle(c.spin, c.turns * PI * 2 * (x - .12 * Math.sin(2 * PI * x)))); c.lift = y + 3 * px; }
          else { const b = Math.max(-PRESS, y - ring(t - c.land, 15, 32) * .62); onKey(m, k, b); c.lift = b; }
        }
        if (c.role === "fly" && !pre) {
          const x = cl((t - HIT) / c.dur), s = 1 - Math.pow(1 - x, 2.6), sd = c.seed, f = sm(t, HIT + .4, HIT + 1.3); curve([m.position.clone(), ...c.pts], s, m.position);
          m.position.x += f * .14 * Math.sin(t * 1.5 + sd); m.position.y += f * .3 * Math.sin(t * 2.1 + sd * 2) + ring(t - ENTER - .1, 5, 15) * .25 + ring(t - LAST - .03, 6, 17) * .14 + ring(t - TAIL, 6, 17) * .12;
          m.quaternion.slerp(c.q, sm(x, 0, 1)).multiply(tmpQ.setFromAxisAngle(c.spin, c.turns * PI * 2 * s + (f * .3 * Math.sin(t * 1.2 + sd) + (t - HIT) * .16))); m.scale.setScalar(KU * lerp(1, c.sc, sm(x, 0, .5))); c.lift = 9;
        }
        if (c.role === "word") {
          if (c.clone && t < c.go) { m.visible = false; continue; } if (t < c.go) continue;
          const x = cl((t - c.go) / (c.hit - c.go)), s = x < .7 ? .78 * Math.pow(Math.sin(x / .7 * PI / 2), 1.25) : .78 + .22 * Math.pow((x - .7) / .3, 2.4); if (x < 1) curve([m.position.clone(), ...c.mid, c.target], s, m.position); else m.position.copy(c.target);
          m.quaternion.slerp(c.q, sm(x, .1, .86)).multiply(tmpQ.setFromAxisAngle(c.spin, c.turns * PI * 2 * sm(x, 0, .86))); let Sc = lerp(KU, c.sc, sm(x, 0, .72)), zsq = 0;
          if (x >= 1) {
            const h = t - c.hit; let dz = -ring(h, 11, 30) * .9, dy = 0, rx = ring(h, 9, 26) * .16, rz = 0; zsq = ring(h, 15, 36) * .3;
            for (const o of wordCaps) if (o !== c) { const g = t - o.hit - .02, d = Math.hypot(o.pxT - c.pxT, o.pyT - c.pyT) / 225; if (g > 0 && d < 1.6) { const f = (ring(g, 12, 32) * .12) / d; dz -= f; rz += f * Math.sign(c.pxT - o.pxT) * .35; rx += f * Math.sign(c.pyT - o.pyT) * .3; } }
            const g = t - LAST - (Math.hypot(c.pxT - 867, c.pyT - 590) / 225) * .022; dy += ring(g, 6.5, 20) * .5; dz += ring(g, 7, 20) * .55; rx += ring(g - .03, 7, 21) * .12; Sc *= 1 + ring(g, 8, 20) * .035;
            const e = t - ENTER - .05 - ((960 - c.pxT) / 225) * .028 - (c.r ? 0 : .03); dy += ring(e, 6, 18) * .36; dz += ring(e, 8, 17) * .4; rz += ring(e, 7, 19) * .06;
            const tl = t - TAIL - c.i * .03; dy += ring(tl, 8, 22) * .16; rx -= ring(tl, 8, 22) * .06;
            const f = sm(t, LAST + .35, LAST + 1.1), n = c.n; dy += f * .075 * Math.sin(t * 2.5 + n * .9); dz += f * .28 * Math.sin(t * 1.9 + n * 1.35); rx += f * .05 * Math.sin(t * 1.7 + n * 1.1); rz += f * .012 * Math.sin(t * 1.5 + n * 2);
            m.position.y += dy; m.position.z += dz; m.quaternion.premultiply(tmpQ.setFromEuler(E.set(rx, f * .05 * Math.sin(t * 1.6 + n * .8), rz)));
          }
          m.scale.set(Sc * (1 + zsq * .25), Sc * (1 - zsq), Sc * (1 + zsq * .25)); c.lift = 9;
        }
      }
      for (const k of keys) { const free = k.cap.lift > .7 && !pre, since = t - HIT, wob = free ? ring(since - .02, 4, 24) * .25 * (hash(k.id, 4) - .5) : 0;
        const len = free ? .56 * (1 + ring(since, 5, 34) * .55 + .05 * Math.sin(t * 30 + k.id) * Math.exp(-since * 2)) + ring(t - ENTER - distE(k) * .026, 5, 26) * .3 : Math.max(.12, .42 + Math.min(k.cap.lift, .5) * .8);
        M4.compose(tmpV.set(k.x, 0, k.z), tmpQ.setFromEuler(E.set(wob, k.id, wob * .7)), v3(1, Math.max(.1, len), 1)); instSpring.setMatrixAt(k.id, M4); M4.makeTranslation(k.x, -.15, k.z); instHouse.setMatrixAt(k.id, M4); M4.makeTranslation(k.x, .02, k.z); instStem.setMatrixAt(k.id, M4); }
      instSpring.instanceMatrix.needsUpdate = instHouse.instanceMatrix.needsUpdate = instStem.instanceMatrix.needsUpdate = true;
      /* the paper rolls down over the room; the person sinks a little as the camera tilts up on the hit */
      const pd = cl((t - .03) / .34), pe = pd * pd * (1.9 - .9 * pd); paper.position.y = 21.2 * S.sizeAt(-8) * (1 - pe); tube.rotation.x = -pe * 9;
      foot.material.opacity = sm(t, .1, .34);
      S.person.position.y = -personDrop(t) / U;
      S.key.position.set(-8 + 7 * sm(t, 2.3, 3.7), 15, 15);
    }
    function after(t) {
      const sx = ring(t - HIT, 10, 46) * 13 + ring(t - LAST, 10, 46) * 6 + ring(t - ENTER, 10, 46) * 7 + ring(t - TAIL, 10, 46) * 3, sy = ring(t - HIT - .01, 10, 46) * -24 + ring(t - LAST, 10, 46) * 12 + ring(t - ENTER, 10, 46) * 14 + ring(t - TAIL, 10, 46) * 6;
      const z = 1.022 + (t < HIT ? .02 * sm(t, 0, 1.6) : .05 * (1 - outExpo((t - HIT) / .5))) + .018 * sm(t, 2.2, 3.7);
      const sh = document.getElementById("shake"); sh.style.transformOrigin = "540px 900px"; sh.style.transform = `translate(${sx.toFixed(2)}px,${sy.toFixed(2)}px) scale(${z.toFixed(4)})`;
    }
    return {
      fov: 42, exposure: 1, light: [-8, 15, 15], lightPower: 2.3, lightColor: "#fff3df", fill: .75, wallZ: -7.9, wallShadow: .22, personShadow: .17, shadowArea: 13, shadowSize: 2048, shadowBlur: 5,
      samples: (t) => (t > 1.66 && t < 2.3 ? 7 : t > ENTER - .1 && t < ENTER + .15 ? 4 : 3),
      build, update, after,
    };
  },
});
