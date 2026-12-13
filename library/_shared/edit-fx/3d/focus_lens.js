/* focus_lens: a camera lens hunts for focus on the person. A real focus ring with a distance scale turns at the foot of the
   frame while the picture pumps in and out of focus and the yellow viewfinder brackets search. The iris blades snap shut
   and fire open: the room is now a yellow wall, the brackets lock white on the face, black-and-white copies of the person
   fan out behind her and a heavy black word drops in above the head. Two more shutter clicks, a second fan of copies.
   Original work. */
Stage3D.define("focus_lens", {
  duration: 3.7,
  fonts: [["Anton", "../../../themes/comic/fonts/files/Anton-Regular.ttf"], ["DM Mono", "../../../themes/editorial/fonts/files/DMMono-Medium.ttf"]],
  defaults: { word: "IN FOCUS", wall: "#F6BD16", ink: "#121212", hunt: "#FFC21A", lock: "#FFFFFF" },
  setup(V, M) {
    const T = THREE, { roundedBox, canvasTex, puffGeometry } = Stage3D;
    const { cl, lerp, smooth, ring, spring, prog, outBack, outCubic, hash } = M;
    const HIT = 1.70, H2 = 2.62, C1 = 2.16, C2 = 3.07;

    /* the person, this frame, as a texture (full-size cut-out with its alpha) */
    let pt, ptN = -1;
    /* where the face is (loosely: the detector jitters) */
    const who = (S) => { const h = S.head, w = cl(h.w, 180, 800), x = cl(h.x, 200, 880), y = cl(h.y, 420, 1400), top = cl(h.top, 240, 1200); return { x, y, w, top, hh: cl(h.h, 220, 1000) }; };

    /* focus over time: 0 = sharp, 1 = very soft. It hunts past the point twice, then locks on the hit. */
    const blurAt = (t) => { if (t >= HIT) return 0; const k = [[0, .75], [.42, .12], [.78, 1], [1.12, .05], [1.36, .55], [1.58, .3], [HIT, 0]]; for (let i = 0; i < k.length - 1; i++) if (t <= k[i + 1][0]) { const u = M.inOut((t - k[i][0]) / (k[i + 1][0] - k[i][0])); return lerp(k[i][1], k[i + 1][1], u); } return 0; };
    /* the ring follows the focus: +1 = towards infinity, -1 = close */
    const ringAt = (t) => { const s = t < HIT ? Math.sin(t * 4.3 + .4) * .5 + (blurAt(t) - .3) * .9 : 0; return t < HIT ? s : .06 * ring(t - HIT, 6, 18) + .02 * Math.sin(t * 1.7); };

    /* ---------- shaders ---------- */
    const COPY_V = `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
    const COPY_F = `uniform sampler2D pt; uniform float op, flash, tone; varying vec2 vU;
void main(){ vec4 p=texture2D(pt,vU); float a=smoothstep(.55,.85,p.a)*op; if(a<.004) discard;
  float l=dot(p.rgb,vec3(.299,.587,.114)); float lb=dot(textureLod(pt,vU,4.).rgb,vec3(.299,.587,.114)); l=clamp(l+(l-lb)*.55,0.,1.);
  l=smoothstep(.04,.96,l); l=mix(l,pow(l,.8),.4)*tone; vec3 c=vec3(l)*vec3(1.,.99,.97)+flash; gl_FragColor=vec4(c*a,a); }`;
    const copyDepth = () => { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.pt = { get value() { return pt; } };
      s.vertexShader = "varying vec2 vU2;\n" + s.vertexShader.replace("void main() {", "void main() { vU2 = uv;"); s.fragmentShader = "uniform sampler2D pt; varying vec2 vU2;\n" + s.fragmentShader.replace("void main() {", "void main() { if (texture2D(pt, vU2).a < .5) discard;"); }; return m; };

    let wall, word, wordMat, copies = [], brackets = [], barrel, band, grip, index, blades = [], bladeG;
    const v1 = new T.Vector3(), v2 = new T.Vector3(), m4 = new T.Matrix4(), q1 = new T.Quaternion(), e1 = new T.Euler();

    /* the distance scale printed round the focus ring: numbers on the inner band, knurled rubber below */
    const ringTex = () => canvasTex(8192, 512, (x, w, h) => {
      x.translate(w, h); x.rotate(Math.PI); x.fillStyle = "#1b1b1c"; x.fillRect(0, 0, w, h);
      /* grip: rubber ribs */ for (let i = 0; i < w; i += 22) { const g = x.createLinearGradient(i, 0, i + 22, 0); g.addColorStop(0, "#0c0c0d"); g.addColorStop(.45, "#3a3a3c"); g.addColorStop(.55, "#2a2a2b"); g.addColorStop(1, "#080809"); x.fillStyle = g; x.fillRect(i, 250, 22, 262); }
      x.fillStyle = "#4a4a4c"; x.fillRect(0, 236, w, 12); x.fillStyle = "#0a0a0a"; x.fillRect(0, 248, w, 4);
      /* scale: one number every 3 degrees of the ring, round the top of it */
      const marks = ["∞", "10", "5", "3", "2", "1.5", "1.2", "1", ".8", ".7", ".6", ".5"], step = w / 34, c0 = w * .5 - step * 7;
      x.textAlign = "center"; x.textBaseline = "alphabetic";
      for (let k = -40; k < 160; k++) { const px = c0 + k * step / 2; if (px < 0 || px > w) continue; x.fillStyle = "#d9d9d6"; x.fillRect(px - 2, 18, 4, k % 2 ? 26 : 44); }
      marks.forEach((s, i) => { const px = c0 + i * step; x.font = `500 92px "DM Mono"`; x.fillStyle = i === 7 ? "#FFC21A" : "#f2f2ee"; x.fillText(s, px, 196); });
    });

    return {
      fov: 40, light: [-7, 11, 15], lightPower: 2.3, wallShadow: .3, wallZ: -5.95, personShadow: .3, shadowArea: 16, shadowBlur: 6,
      samples: (t) => (t > 1.52 && t < 1.95 ? 12 : t > 1.5 && t < 2.1 ? 5 : 2), shutter: .55,
      build(S) {
        pt = new T.Texture(); pt.generateMipmaps = true; pt.minFilter = T.LinearMipmapLinearFilter; pt.magFilter = T.LinearFilter;
        S.personReceiver.material.color.set("#3a2c06");
        const add = (g, m, sh = true) => { const o = new T.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; S.scene.add(o); return o; };

        /* the yellow wall that replaces the room at the hit: painted plaster */
        const wt = canvasTex(1024, 1024, (x, w, h) => { x.fillStyle = V.wall; x.fillRect(0, 0, w, h); const R = M.rng(3); for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${R() < .5 ? "255,255,255" : "120,70,0"},${.025 + R() * .03})`; const s = 1 + R() * 3; x.fillRect(R() * w, R() * h, s, s); } });
        wt.wrapS = wt.wrapT = T.RepeatWrapping; wt.repeat.set(2, 3);
        wall = add(new T.PlaneGeometry(40, 60), new T.MeshStandardMaterial({ map: wt, roughness: .92, color: "#ffffff" }), false); wall.position.z = -6;

        /* the word: heavy black letters standing behind the head */
        const txt = String(V.word).toUpperCase();
        word = add(puffGeometry(1700, 360, (c, w, h) => { c.font = '300px "Anton"'; c.textAlign = "center"; c.textBaseline = "alphabetic"; const tw = c.measureText(txt).width, k = Math.min(1, (w - 40) / tw); c.save(); c.translate(w / 2, h - 30); c.scale(k, 1); c.fillText(txt, 0, 0); c.restore(); }, { step: 4, depth: .22, round: 9, scale: .01 }),
          wordMat = new T.MeshPhysicalMaterial({ color: V.ink, roughness: .38, metalness: 0, clearcoat: .6, clearcoatRoughness: .25 }));

        /* black-and-white copies of the person: 6 cut-out prints (this frame), fanned out behind her */
        const pg = new T.PlaneGeometry(S.W / 100, S.H / 100);
        const spots = [[-1, -.44, 40, -1.6, .96, .17, 0], [1, .44, 60, -1.7, .96, -.17, 0], [-1, -.30, -250, -3.4, .82, .3, 1], [1, .32, -230, -3.5, .82, -.28, 1], [-1, -.5, 330, -2.6, .9, .07, 1], [1, .5, 360, -2.7, .9, -.09, 1]];
        copies = spots.map(([side, dx, dy, z, s, rot, wave], i) => { const mat = new T.ShaderMaterial({ vertexShader: COPY_V, fragmentShader: COPY_F, uniforms: { pt: { get value() { return pt; } }, op: { value: 0 }, flash: { value: 0 }, tone: { value: 1 } }, transparent: true, premultipliedAlpha: true, side: T.DoubleSide, toneMapped: false, depthWrite: true });
          const m = add(pg, mat); m.receiveShadow = false; m.customDepthMaterial = copyDepth(); m.renderOrder = -1; return { m, side, dx, dy, z, s, rot, wave, i }; });

        /* viewfinder brackets: four corners, each two bevelled bars */
        const bm = new T.MeshStandardMaterial({ color: V.hunt, roughness: .4, emissive: V.hunt, emissiveIntensity: .35 });
        for (let i = 0; i < 4; i++) { const g = new T.Group(), a = add(roundedBox(1, .16, .1, .05), bm), b = add(roundedBox(.16, 1, .1, .05), bm); a.position.set(.42, 0, 0); b.position.set(0, -.42, 0); g.add(a, b); S.scene.add(g); brackets.push(g); }
        brackets.mat = bm;

        /* the focus ring at the foot of the frame: a big barrel whose axis points into the picture */
        const RR = 13, L = 4.6, tex = ringTex(); tex.wrapS = T.RepeatWrapping;
        const bumpT = canvasTex(2048, 64, (x, w, h) => { for (let i = 0; i < w; i += 6) { const g = x.createLinearGradient(i, 0, i + 6, 0); g.addColorStop(0, "#000"); g.addColorStop(.5, "#fff"); g.addColorStop(1, "#000"); x.fillStyle = g; x.fillRect(i, 32, 6, 32); } x.fillStyle = "#888"; x.fillRect(0, 0, w, 32); }, false);
        const cg = new T.CylinderGeometry(RR, RR, L, 720, 1, true); cg.rotateX(Math.PI / 2);
        barrel = new T.Group(); S.scene.add(barrel);
        band = new T.Mesh(cg, new T.MeshStandardMaterial({ map: tex, roughness: .55, metalness: .25, bumpMap: bumpT, bumpScale: 2 })); band.receiveShadow = true; barrel.add(band);
        const lip = new T.Mesh(new T.TorusGeometry(RR + .02, .09, 12, 720), new T.MeshStandardMaterial({ color: "#8a8a8c", metalness: 1, roughness: .28 })); lip.position.z = -L / 2; barrel.add(lip);
        const lip2 = lip.clone(); lip2.position.z = L / 2; barrel.add(lip2);
        const body = new T.Mesh(new T.CylinderGeometry(RR - .25, RR - .25, 6, 360, 1, true), new T.MeshStandardMaterial({ color: "#111113", roughness: .4, metalness: .5 })); body.rotation.x = Math.PI / 2; body.position.z = -L / 2 - 3; barrel.add(body);
        barrel.RR = RR; barrel.L = L;
        index = add(new T.ConeGeometry(.16, .3, 3), new T.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: .4 }), false); index.rotation.z = Math.PI;

        /* the iris: eight thin blades on a ring, near the lens */
        const bs = new T.Shape(); bs.moveTo(-30, 0); bs.lineTo(0, 0); bs.lineTo(.6, 30); bs.lineTo(-30, 30); bs.closePath();      /* inner edge along x, the blade reaches outwards (y) */
        bladeG = new T.ExtrudeGeometry(bs, { depth: .03, bevelEnabled: true, bevelThickness: .015, bevelSize: .035, bevelSegments: 2 });
        const blM = new T.MeshStandardMaterial({ color: "#3a3a40", roughness: .3, metalness: .85, envMapIntensity: 1.6 });
        for (let i = 0; i < 8; i++) { const m = new T.Mesh(bladeG, blM); S.scene.add(m); blades.push(m); }

      },
      update(t, S) {
        if (S.IN.person && ptN !== S.IN.n) { ptN = S.IN.n; pt.image = S.IN.person; pt.needsUpdate = true; }
        const F = who(S), after = t >= HIT, hu = t - HIT;
        const bump = (a) => (t >= a ? Math.exp(-(t - a) * 9) : 0), click = bump(C1) + bump(C2), big = bump(HIT) + bump(H2);

        /* the wall comes with the hit (the iris hides the change) */
        wall.visible = after; S.wall.material.opacity = after ? .32 : 0; S.personReceiver.material.opacity = after ? .3 : .12;

        /* word: drops in from above on the hit, lands with a squash, punches on the second hit */
        const wz = -1.1, wy0 = cl(470 + .25 * (F.top - 470) - 25, 330, 520), hpx = Math.min(210, wy0 - 225), wy = wy0 - hpx / 2;
        word.visible = after;
        if (after) { const d = Math.max(0, hu - .02), fall = 1 - outBack(d / .3, 1.2), sq = ring(d - .26, 10, 26) * .18, pu = ring(t - H2, 7, 22) * .07 + ring(t - C2, 9, 26) * .03;
          const sc = (hpx / 300) * S.sizeAt(wz) * 1.04; word.scale.set(sc * (1 + sq * .6 + pu), sc * (1 - sq + pu), sc); word.position.copy(S.at(540, wy - fall * 700, wz)); word.rotation.set(-.1 * fall, 0, .03 * Math.sin(t * 1.3) * (1 - smooth(t, 2, 3)) - .08 * fall); }

        /* copies: they swing out from behind her, first two on the hit, the rest on the second hit, a jolt on each click */
        for (const c of copies) { const t0 = c.wave ? H2 - .02 : HIT + .02 + c.i * .03, u = t - t0, on = u > 0;
          c.m.visible = on; if (!on) continue;
          const k = spring(u * .95, 7, 13), k1 = Math.min(1, k), jolt = ring(t - C1, 8, 20) * .05 + ring(t - C2, 8, 20) * .05 * c.side;
          const tx = F.x + c.dx * S.W * k1 + c.side * 30 * Math.sin(t * 1.1 + c.i), ty = F.y + c.dy * k1 + 14 * Math.sin(t * 1.4 + c.i * 2);
          const g = c.s * S.sizeAt(c.z) * (1 + .02 * Math.sin(t * 2 + c.i)), rot = (c.rot + jolt) * k + c.side * .02 * Math.sin(t * 1.7);
          c.m.scale.set(g, g, 1); c.m.rotation.set(0, c.side * -.25 * k, rot);
          v1.set((F.x - 540) / 100 * g, (960 - F.y) / 100 * g, 0).applyEuler(c.m.rotation); c.m.position.copy(S.at(tx, ty, c.z)).sub(v1);
          c.m.material.uniforms.op.value = cl(u / .08); c.m.material.uniforms.flash.value = .5 * Math.exp(-u * 12) + .12 * (bump(C1) + bump(C2)); c.m.material.uniforms.tone.value = c.wave ? .9 : 1; }

        /* brackets: big and wobbly while hunting, tight and white once locked */
        const lockK = after ? spring(hu, 10, 22) : 0, bl = blurAt(t), wob = after ? 0 : 1;
        const rx = lerp(F.w * .78 + bl * 120 + 26 * Math.sin(t * 7.3), F.w * .6, lockK) * (1 + .05 * click), ry = lerp(F.hh * .62 + bl * 140 + 24 * Math.cos(t * 6.1), F.hh * .5, lockK) * (1 + .05 * click);
        const cx = F.x + wob * 20 * Math.sin(t * 3.7), cy = F.y - F.hh * .06 + wob * 16 * Math.cos(t * 4.1);
        brackets.mat.color.set(after ? V.lock : V.hunt); brackets.mat.emissive.set(after ? V.lock : V.hunt); brackets.mat.emissiveIntensity = after ? .25 + .8 * (big + click) : .35;
        brackets.forEach((g, i) => { const sx = i % 2 ? 1 : -1, sy = i < 2 ? -1 : 1, z = 1.2, k = S.sizeAt(z) * (F.w / 520) * .95 * (1 + .25 * bump(HIT)); g.position.copy(S.at(cx + sx * rx, cy + sy * ry, z)); g.scale.set(-sx * k, sy * k, k); });

        /* focus ring: the numbers slide past the index as the lens hunts */
        const RR = barrel.RR, Lz = barrel.L, zf = 4.4, topY = 1745, yTop = -(topY - 960) / 100 * (S.D - zf) / S.D;
        barrel.position.set(0, yTop - RR, zf); band.rotation.z = ringAt(t) * .2 + .015 * Math.sin(t * .9) + (after ? -.004 * hu : 0);
        barrel.rotation.set(0, 0, 0); index.position.set(0, yTop + .28, zf - Lz / 2 - .1);

        /* iris: closes to a small hole just before the hit, fires open on it */
        const ir = t < 1.54 || t > 1.86 ? -1 : t < 1.68 ? lerp(1500, 230, M.inCubic(prog(t, 1.54, 1.68)) * .3 + .7 * M.outCubic(prog(t, 1.54, 1.68))) : t < HIT ? 230 - 10 * prog(t, 1.68, HIT) : lerp(220, 1700, M.inCubic(prog(t, HIT, 1.85)) * .4 + .6 * outCubic(prog(t, HIT, 1.85)));   /* hole radius, px */
        const bz = 9, ksz = S.sizeAt(bz), cen = S.at(F.x, F.y - F.hh * .08, bz);
        blades.forEach((b, i) => { b.visible = ir > 0; if (ir <= 0) return; const a = i / 8 * Math.PI * 2 + (1 - ir / 1500) * .6, r = ir / 100 * ksz, tn = .42 * r;
          b.position.set(cen.x + Math.cos(a) * r - Math.sin(a) * tn, cen.y + Math.sin(a) * r + Math.cos(a) * tn, bz + i * .03); b.rotation.set(.05 * Math.sin(i * 2.1), .05 * Math.cos(i * 1.3), a - Math.PI / 2); b.scale.setScalar(ksz); });

      },
      after(t, S) {
        const bl = blurAt(t), px = bl * 22, room = document.getElementById("room"), clip = document.getElementById("clip");
        room.style.filter = px > .2 ? `blur(${(px * 1.15).toFixed(1)}px)` : "none"; clip.style.filter = px > .2 ? `blur(${px.toFixed(1)}px)` : "none";
        const sh = (t >= HIT ? 10 * Math.exp(-(t - HIT) * 10) : 0) + (t >= H2 ? 7 * Math.exp(-(t - H2) * 11) : 0) + [C1, C2].reduce((s, h) => s + (t >= h ? 3 * Math.exp(-(t - h) * 16) : 0), 0);
        const breathe = t < HIT ? 1.018 + .014 * Math.sin(t * 3.1) : 1 + .012 * Math.exp(-(t - HIT) * 6) + .004 * (t - HIT);
        document.getElementById("shake").style.transform = `translate(${(sh * Math.sin(t * 97)).toFixed(2)}px,${(sh * Math.cos(t * 121)).toFixed(2)}px) scale(${(breathe + sh * .002).toFixed(5)})`;
      },
    };
  },
});
