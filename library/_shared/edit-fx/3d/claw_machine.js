/* claw_machine: the person is the prize in a fairground claw machine. The cabinet drops into place around them (posts, marquee sign
   with chasing bulbs, sunburst back panel, a pile of toy capsules), the claw slides in on its rail, hunts the head, opens, grabs it on
   the big hit and yanks the person up out of the capsules (which burst up with them), then slips a little on the second hit.
   Original work. Contract: README.md here. */
Stage3D.define("claw_machine", {
  duration: 3.7,
  room: "plate",
  fonts: [["Titan One", "../../../themes/comic/fonts/files/TitanOne-Regular.ttf"]],
  /* the plate gets a spare edge for the shake; the person may only show between the two corner posts */
  css: "#room{transform:scale(1.014)} #clip{clip-path:inset(0 98px 0 102px)}",
  defaults: { word: "PICK ME", cabinet: "#D8321C", trim: "#FFF0D2", panel: "#1D7F7A", accent: "#EFA81C" },
  setup(V, M) {
    const T = THREE, { roundedBox, canvasTex, puffGeometry } = Stage3D;
    const { cl, lerp, smooth, ring } = M, PI = Math.PI, DEG = PI / 180;

    /* ---------- where the person goes ---------- */
    /* the head top sits at TOP (px) before the grab, the claw lifts it 200 px. A big face (selfie framing) is shown smaller so the whole
       prize fits in the cabinet: the scale has a flat middle so the face detector's noise in the face width never makes the person breathe */
    const TOP = 860, CS = 1.45, RAIL = 490, GRAB = 1.70, SLIP = 2.62;
    const scaleFor = (w) => (w <= 330 ? 1 : w < 400 ? lerp(1, .78, (w - 330) / 70) : w <= 620 ? .78 : Math.max(.62, (.78 * 620) / w));
    /* this frame's head, measured on the matte (much steadier than the face box): top of the hair above the face and the middle of the head */
    const meas = { n: -1 }, mc = document.createElement("canvas"), mx = mc.getContext("2d", { willReadFrequently: true });
    const measure = (S) => {
      const IN = S.IN, h = S.head; if (meas.n === IN.n && meas.n >= 0) return meas;
      let top = h.top, x = h.x;
      if (IN.mask) {
        const mw = IN.mask.width, mh = IN.mask.height, k = mw / 1080; mc.width = mw; mc.height = mh; mx.drawImage(IN.mask, 0, 0); const d = mx.getImageData(0, 0, mw, mh).data, q = (i, j) => d[(j * mw + i) * 4] / 255;
        const half = Math.max(8, (h.w * .15) * k), x0 = Math.round(cl(h.x * k - half, 0, mw - 1)), x1 = Math.round(cl(h.x * k + half, 0, mw - 1)), stop = Math.round(cl(h.y * k, 0, mh - 1));
        for (let j = 0; j < stop; j++) { let s = 0; for (let i = x0; i <= x1; i++) s += q(i, j); if (s / (x1 - x0 + 1) > .5) { top = j / k; break; } }
        /* the middle of the head: the run of matte through the face, a little below the top */
        const j = Math.round(cl((top + .2 * h.w) * k, 0, mh - 1)), c = Math.round(cl(h.x * k, 0, mw - 1));
        if (q(c, j) > .5) { let l = c, r = c; while (l > 0 && q(l - 1, j) > .5) l--; while (r < mw - 1 && q(r + 1, j) > .5) r++; if ((r - l) / k < h.w * 1.6) x = (l + r) / 2 / k; }
      }
      const SC = scaleFor(h.w);
      Object.assign(meas, { n: IN.n, top, x, SC, OX: 540 - 540 * SC, OY: TOP - top * SC }); return meas;
    };
    let HM = { top: 480, x: 540, SC: 1, OX: 0, OY: TOP - 480 };
    const headPx = () => [HM.x * HM.SC + HM.OX, HM.top * HM.SC + HM.OY];

    /* ---------- timing ---------- */
    /* how far the person hangs above the old place, px */
    const lift = (t) => { let y = 0; const a = t - GRAB;
      y -= 14 * Math.exp(-Math.pow((t - 1.725) / .022, 2));
      y += 200 * (a < .04 ? 0 : M.spring(a - .04, 10, 12.5));
      const b = t - SLIP; if (b > 0) { const d = .085; y -= b < d ? 64 * (b / d) * (b / d) : 64 + 26 * ring(b - d, 9, 27); }
      y += 7 * ring(t - 2.16, 9, 26) - 9 * ring(t - 3.07, 8, 26);
      return y; };
    const sway = (t) => { const a = t - GRAB - .06; if (a <= 0) return 0; let s = 5.2 * Math.exp(-.35 * a) * Math.sin(2 * PI * a / .98) * smooth(a, 0, .22);
      s += 1.6 * ring(t - SLIP - .08, .8, 2 * PI / .98); return s * DEG; };
    const stretch = (t) => { const a = t - GRAB - .04, b = t - SLIP; return .055 * ring(a, 8, 21) + .035 * ring(b - .085, 9, 27) - .03 * Math.exp(-Math.pow((t - 1.715) / .025, 2)); };
    const SLIDE = [.12, .74], X0 = 250, IDLE = 712;
    /* the claw hunts the head: it slides in from the left, overshoots and corrects (a lag animated in t) until it locks on before the grab */
    const trolleyX = (t) => { const hx = headPx()[0], hunt = (1 - smooth(t, 1.3, 1.6)) * (46 * ring(t - .62, 3.2, 6.4) - 18 * ring(t - 1.05, 4, 9));
      return lerp(X0, hx, M.inOut(M.prog(t, ...SLIDE))) + hunt * smooth(t, .3, .7); };
    /* the free claw: where its crown (the point that touches the head) is */
    const clawTip = (t) => { const h = headPx()[1], k = M.prog(t, 1.02, 1.5), e = k < 1 ? k * k * (1.9 - .9 * k) : 1; return lerp(IDLE, h - 4, e) - 16 * ring(t - 1.5, 9, 26) + 6 * ring(t - .74, 5, 22); };
    const clawSway = (t) => { const v = (trolleyX(t + .03) - trolleyX(t - .03)) / .06; return (-v * .00017 * smooth(t, .1, .2) - .16 * ring(t - .74, 2.6, 8.2)) * (1 - smooth(t, 1.42, 1.62)); };
    const openK = (t) => { let o = .12 + .9 * M.outBack(M.prog(t, .74, 1.0), 1.4) + .12 * smooth(t, 1.5, 1.6); const c = M.prog(t, 1.62, GRAB); o = lerp(o, 0, c * c); return o + .1 * ring(t - GRAB, 9, 34) + .13 * ring(t - SLIP, 10, 24); };

    const G = {};   // everything that moves
    function build(S) {
      const W = (px, z = 0) => (px / 100) * S.sizeAt(z);
      const mesh = (g, m, p = S.scene, cast = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o; };
      const scuff = canvasTex(512, 512, (c, w, h) => { const d = c.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = lerp(60, 78, M.hash(i % w, (i / w) | 0)); d.data.set([v, v, v, 255], i * 4); } c.putImageData(d, 0, 0);
        c.lineWidth = 1; for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(255,255,255,${.12 + .3 * M.hash(i, 3)})`; c.beginPath(); const x = w * M.hash(i, 1), y = h * M.hash(i, 2), n = 60 * (M.hash(i, 5) - .5); c.moveTo(x, y); c.quadraticCurveTo(x + n, y + 8, x + n * 1.6, y + 50 * (M.hash(i, 6) - .5)); c.stroke(); } }, false);
      scuff.wrapS = scuff.wrapT = T.RepeatWrapping;

      /* chrome needs something dark and something coloured to reflect */
      const ce = new T.Scene(), ct = canvasTex(1024, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); [[0, "#f4f7fb"], [.3, "#cdd6e2"], [.44, "#aeb9c9"], [.53, "#7d8aa0"], [.56, "#141a26"], [.63, "#2a3247"], [.74, "#8d97ad"], [1, "#3a2a2e"]].forEach((s) => g.addColorStop(...s)); c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.filter = "blur(6px)"; c.fillStyle = "#b92c18"; c.fillRect(50, 200, 22, 200); c.fillRect(570, 200, 22, 200); c.fillStyle = "#39474a"; c.fillRect(330, 190, 130, 200); c.fillRect(820, 190, 120, 200); c.fillStyle = "#fff"; c.fillRect(170, 70, 90, 230); c.fillRect(680, 60, 60, 260); });
      ce.add(new T.Mesh(new T.SphereGeometry(20, 48, 24), new T.MeshBasicMaterial({ map: ct, side: T.BackSide, color: new T.Color(1.5, 1.5, 1.5) })));
      const cEnv = new T.PMREMGenerator(S.R).fromScene(ce, .005).texture;
      const chrome = new T.MeshStandardMaterial({ color: "#f3f4f4", metalness: 1, roughness: .13, envMap: cEnv }); chrome.userData.keepEnv = 1;
      const steel = chrome.clone(); steel.roughness = .2; steel.userData.keepEnv = 1; const chromeB = chrome.clone(); chromeB.roughness = .3; chromeB.userData.keepEnv = 1;
      const tint = (col, k) => "#" + new T.Color(col).multiplyScalar(k).getHexString();
      const enamel = (col, o = {}) => new T.MeshPhysicalMaterial(Object.assign({ color: col, roughness: .42, roughnessMap: scuff, clearcoat: 1, clearcoatRoughness: .09 }, o));
      const red = enamel(V.cabinet), cream = enamel(V.trim), mustard = enamel(V.accent, { emissive: V.accent, emissiveIntensity: .12 }), dark = enamel(tint(V.cabinet, .2));
      const rubber = new T.MeshStandardMaterial({ color: tint(V.cabinet, .7), roughness: .55 });

      /* ---------- cabinet ---------- */
      /* a five-pointed star with ridges, pressed out of one piece */
      const starG = (() => { const P = [], R = .98, q = .5, e = .13, z = .46, v = (i, k) => { const a = PI / 2 + (i * PI) / 5, r = i % 2 ? R * q : R; return [Math.cos(a) * r, Math.sin(a) * r, k]; };
        for (let i = 0; i < 10; i++) { const a = v(i, e), b = v(i + 1, e), c = v(i, -e), d = v(i + 1, -e); P.push(...a, ...b, 0, 0, z, ...d, ...c, 0, 0, -z, ...a, ...c, ...b, ...b, ...c, ...d); }
        const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(P.flatMap((x, i) => (i % 3 ? [] : [P[i] * .4, P[i + 1] * .4])), 2)); g.computeVertexNormals(); return g; })();
      const cab = new T.Group(); S.scene.add(cab);
      const HWD = 3.86, ZB = -6.5, ZP = 2.6, CEIL = 5.3, PH = CEIL + 10.5; G.panelY = CEIL - PH / 2;
      const starPath = (c, x, y, r, q = .45, rot = -PI / 2) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + (i * PI) / 5, k = i % 2 ? r * q : r; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.closePath(); };
      /* back panel: printed sheet metal with a sunburst */
      const pt = canvasTex(1024, 2140, (c, w, h) => { c.fillStyle = tint(V.panel, .78); c.fillRect(0, 0, w, h); const cx = w * .33, cy = h * .23;
        c.fillStyle = tint(V.panel, 1.22); for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI + .06; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, 2600, a, a + PI / 20); c.closePath(); c.fill(); }
        const g = c.createRadialGradient(cx, cy, 60, cx, cy, 1300); g.addColorStop(0, "rgba(255,236,190,.42)"); g.addColorStop(.35, "rgba(255,236,190,.1)"); g.addColorStop(1, "rgba(0,20,25,.3)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
        for (let j = 0; j < 12; j++) for (let i = 0; i < 6; i++) { const x = (i + (j % 2 ? .9 : .4)) * 180, y = 80 + j * 178; c.fillStyle = (i + j) % 3 ? V.trim : V.accent; starPath(c, x, y, (i + j) % 3 ? 22 : 34, .5, -PI / 2 + .2 * (M.hash(i, j) - .5)); c.fill(); }
        for (const y of [.36, .72]) { c.fillStyle = "rgba(0,0,0,.3)"; c.fillRect(0, h * y, w, 4); c.fillStyle = "rgba(255,255,255,.22)"; c.fillRect(0, h * y + 4, w, 3); }
        for (let i = 0; i < 26000; i++) { c.fillStyle = `rgba(${i % 2 ? "255,255,255" : "0,0,0"},${.05 * M.hash(i, 9)})`; c.fillRect(w * M.hash(i, 1), h * M.hash(i, 2), 2, 2); } });
      const sheet = (m) => new T.MeshPhysicalMaterial({ map: m, roughness: .6, clearcoat: .25, clearcoatRoughness: .4 });
      G.panel = mesh(new T.PlaneGeometry(HWD * 2, PH), sheet(pt), cab, false); G.panel.position.set(0, G.panelY, ZB);
      mesh(roundedBox(HWD * 2, .28, .3, .1), cream, G.panel, false).position.set(0, PH / 2, .1);
      const st = canvasTex(512, 1400, (c, w, h) => { c.fillStyle = tint(V.panel, .62); c.fillRect(0, 0, w, h); c.fillStyle = V.trim; c.fillRect(w * .12, 0, w * .16, h); c.fillRect(w * .72, 0, w * .16, h); c.fillStyle = V.cabinet; c.fillRect(w * .4, 0, w * .2, h); for (let j = 0; j < 22; j++) { c.fillStyle = V.accent; c.beginPath(); c.arc(w * .5, 32 + j * 64, 20, 0, 7); c.fill(); } });
      for (const s of [-1, 1]) { const w = mesh(new T.PlaneGeometry(-ZB, PH), sheet(st), cab, false); w.rotation.y = -s * PI / 2; w.position.set(s * HWD, G.panelY, ZB / 2);
        mesh(new T.CylinderGeometry(.17, .17, PH, 20), chromeB, cab, false).position.set(s * (HWD - .12), G.panelY, ZB + .15); }
      const ceil = mesh(new T.PlaneGeometry(HWD * 2, -ZB), new T.MeshStandardMaterial({ color: V.trim, roughness: .5, emissive: "#ffe2a8", emissiveIntensity: .12 }), cab, false); ceil.rotation.x = PI / 2; ceil.position.set(0, CEIL, ZB / 2);
      G.spots = []; for (const x of [-2.4, 0, 2.4]) { const m = new T.MeshStandardMaterial({ color: "#fff", emissive: "#fff0c8", emissiveIntensity: .8 }), d = mesh(new T.CylinderGeometry(.55, .55, .06, 32), m, cab, false); d.position.set(x, CEIL - .03, -4.2); const r = mesh(new T.TorusGeometry(.57, .07, 12, 40), chrome, cab, false); r.rotation.x = PI / 2; r.position.copy(d.position); G.spots.push(m); }
      G.lamp = new T.PointLight("#ffe6b0", 20, 16, 1.6); G.lamp.position.set(0, CEIL - 1, -2.6); S.scene.add(G.lamp);

      /* front frame */
      const frame = new T.Group(), PW = W(128, ZP); cab.add(frame); G.postX = W(540 - 106, ZP); G.posts = [];
      for (const s of [-1, 1]) {
        const g = new T.Group(); g.position.set(s * G.postX, 0, ZP); g.userData.s = s; frame.add(g); G.posts.push(g);
        mesh(roundedBox(PW, 18, 1.15, .4, 8), red, g, false).position.y = -3;
        mesh(new T.CylinderGeometry(.085, .085, 18, 16), chrome, g, false).position.set(-s * (PW / 2 - .03), -3, .42);
        mesh(roundedBox(.2, 18, .1, .045, 3), cream, g, false).position.set(s * PW * .31, -3, .565);
      }

      /* sign */
      const ZS = 3.5, sg = G.sign = new T.Group(), SW = W(1010, ZS), SH = W(246, ZS); frame.add(sg); sg.position.copy(S.at(540, 313, ZS)); G.signY = sg.position.y;
      mesh(roundedBox(SW, SH, 1.1, .42, 8), red, sg, false);
      { const t = mesh(starG, enamel(V.accent, { emissive: V.accent, emissiveIntensity: .28 }), sg, false); t.position.set(0, SH / 2 + .42, -.1); t.scale.setScalar(1.12); for (const x of [-1, 1]) { const d = mesh(new T.SphereGeometry(.42, 40, 20, 0, 2 * PI, 0, PI / 2), G.dome = G.dome || enamel(V.accent, { emissive: "#ff9d2e", emissiveIntensity: .2 }), sg, false); d.position.set(x * 1.7, SH / 2 - .02, 0); const q = mesh(new T.TorusGeometry(.42, .07, 12, 40), chrome, sg, false); q.rotation.x = PI / 2; q.position.copy(d.position); } }
      mesh(roundedBox(SW - .72, SH - .72, .2, .09, 4), enamel(tint(V.cabinet, .36)), sg).position.z = .5;
      const rr = (x, a, b, q) => { x.moveTo(-a + q, -b); x.lineTo(a - q, -b); x.quadraticCurveTo(a, -b, a, -b + q); x.lineTo(a, b - q); x.quadraticCurveTo(a, b, a - q, b); x.lineTo(-a + q, b); x.quadraticCurveTo(-a, b, -a, b - q); x.lineTo(-a, -b + q); x.quadraticCurveTo(-a, -b, -a + q, -b); return x; };
      { const a = SW / 2 - .35, b = SH / 2 - .35, s = rr(new T.Shape(), a + .05, b + .05, .3); s.holes.push(rr(new T.Path(), a - .06, b - .06, .25)); mesh(new T.ExtrudeGeometry(s, { depth: .08, bevelSize: .03, bevelThickness: .03, bevelSegments: 4, curveSegments: 10 }), chrome, sg).position.z = .55; }
      /* letters: puffed enamel on a dark wider base */
      { const cw = 3000, ch = 840, mc2 = document.createElement("canvas").getContext("2d"); mc2.font = '600px "Titan One"'; mc2.letterSpacing = "20px"; const fs = Math.min(600, (600 * 2580) / mc2.measureText(V.word).width);
        const dr = (lw) => (c, w, h) => { c.font = `${fs}px "Titan One"`; c.letterSpacing = "20px"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round"; const m = c.measureText(V.word), y = h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; if (lw) { c.lineWidth = lw; c.strokeText(V.word, w / 2, y); } c.fillText(V.word, w / 2, y); };
        const k = (SW - 1.15) / 2800; G.word = new T.Group(); G.word.position.z = .62; sg.add(G.word);
        mesh(puffGeometry(cw, ch, dr(46), { step: 4, scale: k, depth: .16, round: 18 }), dark, G.word);
        mesh(puffGeometry(cw, ch, dr(0), { step: 4, scale: k, depth: .3, round: 46 }), enamel(V.trim, { roughness: .35, emissive: V.trim, emissiveIntensity: .24 }), G.word).position.z = .12; }
      sg.traverse((o) => (o.castShadow = false));
      /* bulbs: a ring on the sign and a row on each post */
      const halo = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, "rgba(255,226,150,.95)"); g.addColorStop(.3, "rgba(255,200,90,.4)"); g.addColorStop(1, "rgba(255,180,60,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
      G.bulbs = []; const bulb = (p, x, y, z, r) => { const m = new T.MeshPhysicalMaterial({ color: "#fff3d6", emissive: "#ffc55a", emissiveIntensity: 0, roughness: .15, clearcoat: 1 }); mesh(new T.SphereGeometry(r, 24, 16), m, p, false).position.set(x, y, z); mesh(new T.TorusGeometry(r * 1.08, r * .24, 10, 28), chromeB, p, false).position.set(x, y, z - r * .25);
        const h = new T.Mesh(new T.PlaneGeometry(r * 5.4, r * 5.4), new T.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); h.position.set(x, y, z + r * .7); h.renderOrder = 5; p.add(h); G.bulbs.push({ m, h }); };
      { const a = SW / 2 - .19, b = SH / 2 - .19, nx = 14, ny = 2; for (let i = 0; i < nx; i++) bulb(sg, lerp(-a, a, i / (nx - 1)), b, .58, .125); for (let i = 1; i <= ny; i++) bulb(sg, a, lerp(b, -b, i / (ny + 1)), .58, .125); for (let i = nx - 1; i >= 0; i--) bulb(sg, lerp(-a, a, i / (nx - 1)), -b, .58, .125); for (let i = ny; i >= 1; i--) bulb(sg, -a, lerp(b, -b, i / (ny + 1)), .58, .125); G.nRing = G.bulbs.length; }
      for (const g of G.posts) for (let i = 0; i < 9; i++) bulb(g, -g.userData.s * .08, 4.35 - i * 1.12, .6, .11);

      /* glass pane: soft diagonal reflections that drift */
      const gt = G.glassT = canvasTex(1024, 1024, (c, w, h) => { c.filter = "blur(5px)"; c.translate(w / 2, h / 2); c.rotate(.42); for (const [x, ww, a] of [[-330, 120, .8], [-175, 34, .6], [240, 190, .55], [390, 26, .7]]) { const g = c.createLinearGradient(x, 0, x + ww, 0); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, `rgba(255,255,255,${a * .35})`); c.fillStyle = g; c.fillRect(x, -900, ww, 1800); } });
      gt.wrapS = T.RepeatWrapping; const gl = new T.Mesh(new T.PlaneGeometry(W(760, ZP), 17), new T.MeshBasicMaterial({ map: gt, transparent: true, opacity: .13, depthWrite: false })); gl.position.set(0, -2, ZP - .1); gl.renderOrder = 8; frame.add(gl);

      /* ---------- rail and trolley ---------- */
      const ry = G.ry = (960 - RAIL) / 100; for (const z of [-.95, .55]) { const r = mesh(new T.CylinderGeometry(.1, .1, HWD * 2, 20), chrome, cab, false); r.rotation.z = PI / 2; r.position.set(0, ry + .12, z); }
      const tro = G.tro = new T.Group(); S.scene.add(tro); mesh(roundedBox(1.7, .36, 2.0, .13, 5), red, tro, false).position.set(0, .16, -.2); mesh(roundedBox(1.0, .22, 1.1, .08, 4), cream, tro, false).position.set(0, -.1, -.1);
      G.wheels = []; for (const x of [-.55, .55]) for (const z of [-1.02, .74]) { const w = mesh(new T.CylinderGeometry(.2, .2, .12, 24), chrome, tro, false); w.rotation.x = PI / 2; w.position.set(x, .2, z); mesh(new T.CylinderGeometry(.07, .07, .16, 12), mustard, w); G.wheels.push(w); }

      /* ---------- claw ---------- the origin is the crown that sits on the head */
      const cw = G.claw = new T.Group(); S.scene.add(cw); cw.scale.setScalar(CS);
      const body = G.hub = new T.Group(); cw.add(body); const lathe = (pts, m) => mesh(new T.LatheGeometry(pts.map((a) => new T.Vector2(...a)), 64), m, body);
      lathe([[.8, .42], [.78, .52], [.66, .68], [.42, .8], [.2, .84], [.2, .95], [.16, .98], [0, .98]], red);
      lathe([[.5, .2], [.8, .21], [.88, .22], [.9, .26], [.9, .38], [.88, .42], [.8, .43]], chrome);
      lathe([[0, -.07], [.3, -.06], [.56, -.02], [.62, .05], [.62, .22]], cream);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; mesh(new T.SphereGeometry(.045, 10, 8), chromeB, body).position.set(Math.cos(a) * .9, .32, Math.sin(a) * .9); }
      /* one finger: a straight upper arm to a big elbow, then a wide blade that hooks in to a rubber point; a push rod from the hub */
      const ol = (pts, wa, wb, u0 = 0, u1 = 1) => { const sp = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], 0))), L = [], Rr = [], n = 40; for (let i = 0; i <= n; i++) { const u = lerp(u0, u1, i / n), p = sp.getPoint(u), q = sp.getTangent(u), w = lerp(wa, wb, u); L.push(new T.Vector2(p.x - q.y * w, p.y + q.x * w)); Rr.unshift(new T.Vector2(p.x + q.y * w, p.y - q.x * w)); } return new T.Shape(L.concat(Rr)); };
      const ext = (s, d) => { const g = new T.ExtrudeGeometry(s, { depth: d, bevelSize: .15, bevelThickness: .17, bevelSegments: 12, curveSegments: 6 }); g.translate(0, 0, -d / 2); return g; };
      const EL = [1.2, .02], blade = [EL, [1.48, -.55], [1.5, -1.12], [1.26, -1.6], [.92, -1.86]], upG = ext(ol([[0, 0], [.6, .08], EL], .035, .035), .02), blG = ext(ol(blade, .11, .03, 0, .8), .06), tipG = ext(ol(blade, .16, .02, .77, 1), .14); G.fingers = [];
      for (const az of [22, 158, 268]) { const f = new T.Group(), q = new T.Group(); f.rotation.y = -az * DEG; cw.add(f); f.add(q); q.position.set(.74, .2, 0); mesh(upG, steel, q); mesh(blG, steel, q); mesh(tipG, rubber, q);
        for (const [r, d, x, y, m] of [[.2, .46, 0, 0, mustard], [.08, .54, 0, 0, chromeB], [.3, .5, EL[0], EL[1], mustard], [.13, .6, EL[0], EL[1], chromeB]]) { const k = mesh(new T.CylinderGeometry(r, r, d, 32), m, q); k.rotation.x = PI / 2; k.position.set(x, y, 0); }
        const rod = mesh(new T.CylinderGeometry(.06, .06, 1, 12).translate(0, .5, 0), chromeB, f); q.userData.rod = rod; G.fingers.push(q); }
      /* cable: steel core with a coiled hose, one unit long, scaled */
      const cabl = G.cable = new T.Group(); S.scene.add(cabl); mesh(new T.CylinderGeometry(.075, .075, 1, 14).translate(0, -.5, 0), new T.MeshStandardMaterial({ color: "#222", roughness: .5 }), cabl);
      class Coil extends T.Curve { getPoint(u, v = new T.Vector3()) { const a = u * 2 * PI * 9; return v.set(Math.cos(a) * .15, -u, Math.sin(a) * .15); } } mesh(new T.TubeGeometry(new Coil(), 260, .028, 7), chromeB, cabl);

      /* ---------- capsules ---------- */
      simulate(S); const { n, kind } = G.sim;
      const shell = () => new T.MeshPhysicalMaterial({ color: "#fff", roughness: .3, roughnessMap: scuff, clearcoat: 1, clearcoatRoughness: .05 }), hemi = (r) => new T.SphereGeometry(r, 40, 14, 0, 2 * PI, 0, PI / 2 - .02);
      const inst = (g, m) => { const i = new T.InstancedMesh(g, m, n); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; S.scene.add(i); return i; };
      const bot = hemi(1); bot.rotateX(PI); const seamG = new T.LatheGeometry([[.97, -.07], [1.03, -.065], [1.05, -.04], [1.05, .04], [1.03, .065], [.97, .07]].map((a) => new T.Vector2(...a)), 48);
      G.top = inst(hemi(1.015), shell()); G.bot = inst(bot, shell()); G.seam = inst(seamG, shell()); G.clr = inst(hemi(1.015), new T.MeshPhysicalMaterial({ color: "#eaf4f2", transparent: true, opacity: .16, roughness: .06, clearcoat: 1, clearcoatRoughness: .02, depthWrite: false }));
      /* clear domes: more visible towards the rim */ G.clr.material.onBeforeCompile = (h) => { h.fragmentShader = h.fragmentShader.replace("#include <opaque_fragment>", "#include <opaque_fragment>\n gl_FragColor.a = clamp(gl_FragColor.a + .75 * pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.2) + .6 * smoothstep(.75, 1.4, max(gl_FragColor.r, gl_FragColor.b)), 0., 1.);"); }; G.clr.castShadow = G.seam.castShadow = false; G.clr.renderOrder = 3;
      const c1 = [V.accent, V.cabinet, V.panel, V.accent, V.cabinet, tint(V.panel, 1.5), tint(V.accent, 1.1)], C = new T.Color();
      const heartG = puffGeometry(400, 400, (c) => { c.beginPath(); c.moveTo(200, 370); c.bezierCurveTo(90, 280, 12, 220, 22, 130); c.bezierCurveTo(34, 32, 160, 20, 200, 112); c.bezierCurveTo(240, 20, 366, 32, 378, 130); c.bezierCurveTo(388, 220, 310, 280, 200, 370); c.fill(); }, { step: 7, scale: .0052, depth: .55, round: 120 });
      const cubeG = roundedBox(1.35, 1.35, 1.35, .22, 5); { const p = cubeG.attributes.position, u = cubeG.attributes.uv; for (let i = 0; i < p.count; i++) { const a = [p.getX(i), p.getY(i), p.getZ(i)], k = (i / (p.count / 6)) | 0, x = k < 2 ? a[2] : a[0], y = k === 2 || k === 3 ? a[2] : a[1]; u.setXY(i, x / 1.35 + .5, y / 1.35 + .5); } }
      const toyG = { star: starG, heart: heartG, cube: cubeG }, toyM = { star: enamel(V.accent, { roughness: .3, emissive: V.accent, emissiveIntensity: .15 }), heart: enamel(V.cabinet, { roughness: .3 }), cube: new T.MeshPhysicalMaterial({ roughness: .4, clearcoat: .8, map: canvasTex(256, 256, (c) => { c.fillStyle = V.panel; c.fillRect(0, 0, 256, 256); c.fillStyle = V.trim; starPath(c, 128, 134, 92, .5); c.fill(); }) }) };
      G.toys = []; G.zero = new T.Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < n; i++) { const a = c1[i % 7], b = M.hash(i, 4) < .62 ? V.trim : c1[(i * 3 + 1) % 7]; G.top.setColorAt(i, C.set(b)); G.bot.setColorAt(i, C.set(a)); G.seam.setColorAt(i, C.set(b === V.trim ? b : a));
        if (kind[i]) { const k = kind[i] === "clear" ? (i % 2 ? "star" : "heart") : kind[i]; G.toys.push([i, mesh(toyG[k], toyM[k])]); } }
      /* what you see through the gaps of the pile: the dark inside of the box, it also hides the cut edge of the person */
      { const m = canvasTex(8, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "rgba(44,12,8,0)"); g.addColorStop(.3, "rgba(44,12,8,.95)"); g.addColorStop(1, "rgba(30,8,6,1)"); c.fillStyle = g; c.fillRect(0, 0, 8, 256); }); const o = new T.Mesh(new T.PlaneGeometry(9, 5), new T.MeshBasicMaterial({ map: m, transparent: true, depthWrite: false })); o.position.set(0, -(1570 - 960) / 100 - 2.5, .06); o.renderOrder = -4; S.scene.add(o); }
    }

    /* the whole pile is simulated once (spheres, fixed step, seeded) and stored at 60 positions a second */
    function simulate(S) {
      const R = M.rng(21), P = [], add = (x, y, z, r, g, k) => P.push({ p: [x, y, z], o: [x, y, z], r, g, k: k || 0, q: new T.Quaternion(R() - .5, R() - .5, R() - .5, R() - .5).normalize(), w: new T.Vector3(), c: 0 });
      const kinds = { 4: "star", 11: "clear", 17: "heart", 23: "cube", 29: "clear", 34: "star", 38: "clear", 41: "heart", 47: "cube", 50: "clear", 54: "star", 57: "clear" };
      const NF = 58, NB = 40; for (let i = 0; i < NF; i++) add(((i * 3 + (((i / 7) | 0) % 2) * 1.5) % 7 - 3) * 1.02 + .3 * R() - .15, -9 + ((i / 7) | 0) * 1.1, lerp(.8, 1.7, R()), lerp(.5, .66, R()), 0, kinds[i]);
      for (let i = 0; i < NB; i++) add(lerp(-3, 3, R()), -7 + (i / NB) * 8, lerp(-4.6, -1, R()), lerp(.52, .66, R()), 1, i % 9 === 4 ? "star" : i % 13 === 6 ? "cube" : 0);
      /* late comers: still falling in when the shot starts */
      const late = [[.6, 3.1, 1.2], [2.3, .6, 1.4], [1.2, 5.0, 1.1], [2.9, 6.0, 1.5], [3.1, -2.2, 1.4], [.1, 6.9, 1.3]], L0 = P.length; late.forEach((l, i) => add(l[0], 40 + i * 2, l[2], .58, 0, i === 2 ? "star" : 0));
      /* big ones right at the lens, outside the machine: they only hop on the hits */
      const big = [[70, 1890, 5.2, 1.15], [300, 1985, 6, 1.2], [1030, 1850, 4.6, 1.2], [800, 1990, 5.6, 1.15], [545, 2010, 4.6, .95], [930, 1700, 3.9, .62], [160, 1668, 4, .6]], L1 = P.length; for (const b of big) { const q = S.at(b[0], b[1], b[2]); add(q.x, q.y, q.z, b[3], 2); }
      const n = P.length, H = 1 / 120, g = 46, HW = 3.8, out = [], v = new T.Vector3(), dq = new T.Quaternion();
      const step = (damp) => {
        for (const a of P) { if (a.off) continue; for (let k = 0; k < 3; k++) { const d = (a.p[k] - a.o[k]) * damp; a.o[k] = a.p[k]; a.p[k] += Math.abs(d) < .0004 ? 0 : d; } a.p[1] -= g * H * H; a.c = 0; }
        for (let it = 0; it < 10; it++) for (let i = 0; i < n; i++) { const a = P[i]; if (a.off) continue;
          for (let j = i + 1; j < n; j++) { const b = P[j]; if (b.off || b.g !== a.g) continue; const x = b.p[0] - a.p[0], y = b.p[1] - a.p[1], z = b.p[2] - a.p[2], m = a.r + b.r, d2 = x * x + y * y + z * z; if (d2 < m * m && d2 > 1e-9) { const d = Math.sqrt(d2), e = (.5 * (m - d)) / d; a.p[0] -= x * e; a.p[1] -= y * e; a.p[2] -= z * e; b.p[0] += x * e; b.p[1] += y * e; b.p[2] += z * e; a.c = b.c = 1; } }
          a.p[2] = cl(a.p[2], a.g ? -5.6 + a.r : a.r * 1.06 + .12, a.g ? -a.r * 1.06 - .15 : 2.42 - a.r); a.p[0] = cl(a.p[0], -HW + a.r, HW - a.r);
          const fl = (a.g ? -8.2 + Math.max(0, a.p[0] - .6) * .55 : -10.1) + a.r; if (a.p[1] < fl) { a.p[1] = fl; a.c = 1; } }
        for (const a of P) { if (a.off) continue; if (a.c) { /* friction and rolling */ v.set(a.p[2] - a.o[2], 0, a.o[0] - a.p[0]).divideScalar(a.r * H); a.w.lerp(v, .25); for (let k = 0; k < 3; k++) a.o[k] += (a.p[k] - a.o[k]) * .035; }
          const s = a.w.length(); if (s > .05) { dq.setFromAxisAngle(v.copy(a.w).divideScalar(s), s * H); a.q.premultiply(dq).normalize(); } } };
      for (let i = L0; i < n; i++) P[i].off = 1; const q0 = P.map((a) => a.q.clone());
      for (let i = 0; i < 1100; i++) step(i < 700 ? .995 : .95); for (const a of P) { if (a.g === 0 && !a.off && a.p[1] > -4.5) { a.off = 1; a.p[1] = -40; } a.o = a.p.slice(); }
      late.forEach((l, i) => { const a = P[L0 + i]; a.off = 0; a.p = l.slice(); a.o = [l[0], l[1] + 9 * H, l[2]]; a.w.set(6 * (R() - .5), 4 * (R() - .5), 9 * (R() - .5)); });
      const kick = (f) => { for (const a of P) { if (a.off) continue; const u = f(a); if (u) { for (let k = 0; k < 3; k++) a.o[k] = a.p[k] - u[k] * H; a.w.set((R() - .5) * 16, (R() - .5) * 8, (R() - .5) * 16); } } }, top = -7.2, at = (t) => Math.round(t / H);
      for (let i = 0; i <= at(3.75); i++) { for (let j = L1; j < n; j++) { const a = P[j], d = .012 * (j - L1), h = (u) => Math.max(0, ring(u - d, 7, 17)) + .25 * Math.max(0, ring(u - d, 3, 30)); a.p[1] = a.o[1] + ((t) => .85 * h(t - GRAB - .04) + .4 * h(t - SLIP - .07))(i * H) * (1.2 - .25 * a.r); a.q.setFromAxisAngle(v.set(.4, .2, 1).normalize(), .5 * ring(i * H - GRAB - d, 2.5, 9) * (j % 2 ? 1 : -1)).multiply(q0[j]); }
        if (i % 2 === 0) { const fr = new Float32Array(n * 7); P.forEach((a, j) => fr.set([...a.p, a.q.x, a.q.y, a.q.z, a.q.w], j * 7)); out.push(fr); }
        if (i === at(1.66)) kick((a) => a.p[1] > top ? [(R() - .5) * 1.2, 1.5 + R() * 1.5, 0] : 0);
        /* the body is ripped out: whatever lies against it goes up with it */
        if (i === at(1.77)) kick((a) => { if (a.p[1] < top + (a.g ? 0 : .6)) return 0; const c = Math.exp(-Math.pow((a.p[0] + .3) / 2.6, 2)); return a.g ? [(R() - .5) * 4, 3 + R() * 7, (R() - .5) * 3] : [(a.p[0] + .3) * 1.1 + (R() - .5) * 5, c * (6 + R() * 9) + 1.5, (R() - .4) * 3]; });
        if (i === at(2.72)) kick((a) => a.p[1] > top + .5 ? [(R() - .5) * 2, 2 + R() * 4.5, (R() - .5)] : 0);
        if (i === at(3.06)) kick((a) => a.p[1] > top + .9 && R() < .5 ? [(R() - .5) * 2.5, 2.5 + R() * 3.5, 0] : 0);
        step(.9985); }
      G.sim = { n, out, rad: P.map((a) => a.r), kind: P.map((a) => a.k) };
    }

    const _m = new T.Matrix4(), _p = new T.Vector3(), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _s = new T.Vector3(), _v = new T.Vector3();
    /* where the person is: rotation about the cable point, lift, stretch anchored at the top of the head */
    function personAt(t) {
      const h = headPx(), tx = trolleyX(t), a = sway(t), L = lift(t), e = stretch(t), SC = HM.SC, sx = SC * (1 - e * .7), sy = SC * (1 + e), src = [HM.x, HM.top], c = Math.cos(a), s = Math.sin(a);
      const rot = (x, y) => { const dx = x - tx, dy = y - RAIL - L; return [tx + dx * c + dy * s, RAIL - dx * s + dy * c]; };
      return { head: rot(h[0], h[1]), mid: rot(h[0] + sx * (540 - src[0]), h[1] + sy * (960 - src[1])), a, sx, sy, tx };
    }

    function update(t, S) {
      HM = measure(S);
      const P = personAt(t); S.person.position.set((P.mid[0] - 540) / 100, (960 - P.mid[1]) / 100, 0); S.person.rotation.z = P.a; S.person.scale.set(P.sx, P.sy, 1);
      /* the cabinet falls into place: posts, sign, back panel */
      const inn = M.outBack(M.prog(t, 0, .34), 1.5); for (const g of G.posts) g.position.x = g.userData.s * (G.postX + (1 - inn) * .5);
      G.sign.position.y = G.signY + (1 - M.outBack(M.prog(t, 0, .42), 1.9)) * .5; G.sign.rotation.z = .05 * (1 - M.prog(t, 0, .4)) * Math.cos(t * 16) + .012 * ring(t - GRAB, 5, 26) + .01 * ring(t - SLIP, 6, 24);
      G.panel.position.y = G.panelY - 2.4 * (1 - M.outCubic(M.prog(t, 0, .4)));
      /* trolley, claw, cable */
      const k = smooth(t, 1.5, 1.6), a0 = clawSway(t), len = clawTip(t) - RAIL, hx = lerp(P.tx + Math.sin(a0) * len, P.head[0], k), hy = lerp(RAIL + Math.cos(a0) * len, P.head[1], k) + 5 * ring(t - GRAB, 10, 30), ang = lerp(a0, P.a, k) + .035 * ring(t - GRAB, 7, 30);
      G.tro.position.set((P.tx - 540) / 100, G.ry - .06 * ring(t - 1.8, 8, 26) - .09 * ring(t - SLIP - .08, 9, 26), 0); G.tro.rotation.z = .05 * ring(t - .74, 7, 26) + .05 * ring(t - SLIP - .08, 8, 28); G.wheels.forEach((w) => (w.rotation.y = -P.tx / 20));
      G.claw.position.set((hx - 540) / 100, (960 - hy) / 100, 0); G.claw.rotation.set(0, (1 - k) * (.36 + .16 * Math.sin(t * 5 + .4) * Math.exp(-t)) + k * .1 * Math.sin((t - 1.6) * 3.2), ang, "ZXY");
      const sq = .12 * ring(t - GRAB, 9, 30) - .09 * Math.exp(-Math.pow((t - 1.695) / .03, 2)); G.hub.scale.set(1 - sq * .6, 1 + sq, 1 - sq * .6);
      const o = openK(t); G.fingers.forEach((q, i) => (q.rotation.z = (o * 20 + (i - 1) * 1.6 * Math.sin(t * 9 + i) * smooth(o, 0, .3)) * DEG));
      for (const q of G.fingers) { const c = Math.cos(q.rotation.z), n = Math.sin(q.rotation.z), x1 = .74 + .72 * c - .16 * n, y1 = .2 + .72 * n + .16 * c, x0 = .34, y0 = .8; q.userData.rod.position.set(x0, y0, 0); q.userData.rod.scale.y = Math.hypot(x1 - x0, y1 - y0); q.userData.rod.rotation.z = Math.atan2(-(x1 - x0), y1 - y0); }
      const topX = G.tro.position.x, topY = G.tro.position.y - .15, dx = G.claw.position.x - Math.sin(ang) * .95 * CS - topX, dy = topY - G.claw.position.y - Math.cos(ang) * .95 * CS;
      G.cable.position.set(topX, topY, 0); G.cable.rotation.z = Math.atan2(dx, dy); G.cable.scale.set(1, Math.max(.02, Math.hypot(dx, dy)), 1); G.cable.visible = dy > 0;
      /* bulbs: chase, one step every quarter beat, all on at the hits */
      const fl = (c, w) => (t < c - .02 ? 0 : Math.exp(-Math.pow((t - c) / w, 2))), hit = Math.max(fl(GRAB, .3), fl(SLIP, .24)), ph = ((t - GRAB) / .458) * 4 + 40, blink = t > GRAB && t < GRAB + .4 ? (Math.floor((t - GRAB) / .067) % 2 ? .35 : 1.6) : 0;
      G.bulbs.forEach((b, i) => { const j = i < G.nRing ? i : (i - G.nRing) % 9, d = (((j - ph) % 4) + 4) % 4, v = Math.max(cl(1.25 - Math.min(d, 4 - d)), blink, hit * .9); b.m.emissiveIntensity = .08 + v * 1.15; b.h.material.opacity = cl(v * .8); });
      G.dome.emissiveIntensity = .2 + .9 * hit; G.lamp.intensity = 20 + 24 * hit; G.spots.forEach((m) => (m.emissiveIntensity = .7 + hit)); G.glassT.offset.x = .1 - t * .045;
      G.word.scale.setScalar(1 + .05 * ring(t - GRAB, 7, 24) + .035 * ring(t - SLIP, 8, 24) + .012 * ring(t - 2.16, 9, 24) + .012 * ring(t - 3.07, 9, 24));
      /* capsules */
      const { n, out, rad, kind } = G.sim, f = cl(t * 60, 0, out.length - 1.01), i0 = f | 0, u = f - i0, A = out[i0], B = out[i0 + 1]; let ti = 0;
      for (let i = 0; i < n; i++) { const j = i * 7; _p.set(lerp(A[j], B[j], u), lerp(A[j + 1], B[j + 1], u), lerp(A[j + 2], B[j + 2], u)); _q.set(A[j + 3], A[j + 4], A[j + 5], A[j + 6]); _q2.set(B[j + 3], B[j + 4], B[j + 5], B[j + 6]); _q.slerp(_q2, u); _m.compose(_p, _q, _s.setScalar(rad[i]));
        const clr = kind[i] === "clear", toy = kind[i] && !clr; G.top.setMatrixAt(i, toy || clr ? G.zero : _m); G.clr.setMatrixAt(i, clr ? _m : G.zero); G.bot.setMatrixAt(i, toy ? G.zero : _m); G.seam.setMatrixAt(i, toy ? G.zero : _m);
        if (kind[i]) { const m = G.toys[ti++][1]; m.quaternion.copy(_q); m.scale.setScalar(rad[i] * (clr ? .72 : 1.08)); m.position.copy(_p); if (clr) m.position.add(_v.set(0, .2 * rad[i], 0).applyQuaternion(_q)); } }
      for (const m of [G.top, G.bot, G.seam, G.clr]) m.instanceMatrix.needsUpdate = true;
    }
    /* the person layer: same move as the shadow card plus stretch, blur when fast, and a shake of the whole picture on the hits */
    function after(t, S) {
      HM = measure(S);
      const P = personAt(t), w = document.getElementById("personWrap"), Q = personAt(t + .008), O = personAt(t - .008), v = Math.hypot(Q.mid[0] - O.mid[0], Q.mid[1] - O.mid[1]), b = v > 5 ? Math.min(6, v * .2) : 0;
      w.style.transform = `translate(${(P.mid[0] - 540).toFixed(2)}px,${(P.mid[1] - 960).toFixed(2)}px) rotate(${(-P.a).toFixed(5)}rad) scale(${P.sx.toFixed(4)},${P.sy.toFixed(4)})`;
      document.getElementById("vb").setAttribute("stdDeviation", `0 ${b.toFixed(1)}`); w.style.filter = b > 0 ? "url(#vblur)" : "none";
      const q = ring(t - GRAB, 9, 46), r = ring(t - SLIP - .085, 10, 46), z = 1 + .018 * Math.exp(-Math.pow((t - GRAB - .06) / .12, 2)) + .012 * Math.exp(-Math.pow((t - SLIP - .12) / .1, 2));
      document.getElementById("shake").style.transform = `translate(${(6 * q - 4 * r).toFixed(2)}px,${(13 * q + 9 * r).toFixed(2)}px) scale(${z.toFixed(4)})`;
    }

    return {
      exposure: .95, light: [-6, 9.5, 16], lightPower: 2.4, fill: .6, wallZ: -10, wallShadow: .2, personShadow: .4, shadowBlur: 4, shadowArea: 12, shadowSize: 2560, envIntensity: .85,
      samples: (t) => (t < .8 ? 6 : t > 1.6 && t < 2.1 ? 7 : t > 2.6 && t < 2.8 ? 6 : 3),
      build, update, after,
    };
  },
});
