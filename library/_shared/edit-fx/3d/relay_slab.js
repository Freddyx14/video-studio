/* relay_slab: the wall turns to dark green planks like a blind, a cream slab drops in above the head and a thick yellow cable
   loops round the person (behind her shoulders, in front of her chest, through a brass coupling). Pulses of light run along
   the cable into the slab and it flips like a split-flap sign: comment, DM with a link, a post with the live picture and a
   clock, and finally the scheduled line. Original work. */
Stage3D.define("relay_slab", {
  duration: 3.7,
  fonts: [["Poppins", "../../../themes/psychedelic/fonts/files/Poppins-Bold.ttf"]],
  defaults: { step1: "comment", step2: "DM", step3: "post", done: "SCHEDULED", by: "with Blotato", wall: "#1E4A33", slab: "#F4EDDA", cable: "#F2B521", ink: "#2A2622", accent: "#E9A91B" },
  setup(V, M) {
    const T = THREE, { roundedBox, canvasTex } = Stage3D;
    const { cl, lerp, smooth, ring, spring, prog, outBack, outCubic, hash } = M;
    const HIT = 1.70, H2 = 2.62, C1 = 2.16, C2 = 3.07, FL = [HIT, H2, C2];
    const SW = 8.4, SH = 2.8, SD = .46;                                   // slab size (units at its depth)

    const who = (S) => { const h = S.head; return { x: 540 + .25 * (cl(h.x, 200, 880) - 540), top: 470 + .25 * (cl(h.top, 240, 1100) - 470) }; };

    let planks = [], slab, faceF, faceB, tex = {}, screen, clock, hands = [], check, cable, cableU, cableKey = "", coupler, plugs = [], room, ft;
    const v1 = new T.Vector3(), v2 = new T.Vector3(), UP = new T.Vector3(0, 1, 0);

    /* faces of the slab: 1680 x 560 canvas = 8.4 x 2.8 units */
    const W2 = 1680, H2c = 560;
    const face = (draw) => canvasTex(W2, H2c, (x, w, h) => { const g = x.createRadialGradient(w * .4, h * .3, 50, w * .5, h * .5, w * .7); g.addColorStop(0, "#fbf6e8"); g.addColorStop(1, V.slab); x.fillStyle = g; x.fillRect(0, 0, w, h); draw(x, w, h); });
    const fit = (x, txt, px, maxW, weight = 700) => { x.font = `${weight} ${px}px Poppins`; const m = x.measureText(txt).width; if (m > maxW) { px = Math.floor(px * maxW / m); x.font = `${weight} ${px}px Poppins`; } return px; };
    const chip = (x, txt, cx, cy, px, bg, fg) => { x.font = `700 ${px}px Poppins`; const tw = x.measureText(txt).width, pw = tw + px * .9, ph = px * 1.35; x.fillStyle = "rgba(0,0,0,.18)"; x.beginPath(); x.roundRect(cx - pw / 2 + 6, cy - ph / 2 + 10, pw, ph, ph * .32); x.fill();
      x.fillStyle = bg; x.beginPath(); x.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, ph * .32); x.fill(); x.fillStyle = fg; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(txt, cx, cy + px * .06); return pw; };
    const bubble = (x, cx, cy, r) => { x.fillStyle = V.accent; x.beginPath(); x.ellipse(cx, cy, r, r * .82, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx - r * .5, cy + r * .55); x.lineTo(cx - r * .85, cy + r * 1.05); x.lineTo(cx - r * .05, cy + r * .75); x.fill();
      x.fillStyle = V.ink; for (let i = -1; i <= 1; i++) { x.beginPath(); x.arc(cx + i * r * .42, cy, r * .13, 0, 7); x.fill(); } };
    const link = (x, cx, cy, s) => { x.strokeStyle = V.accent; x.lineWidth = s * .18; x.lineCap = "round"; for (const d of [-1, 1]) { x.save(); x.translate(cx + d * s * .28, cy - d * s * .0); x.rotate(-.7); x.beginPath(); x.roundRect(-s * .42, -s * .2, s * .84, s * .4, s * .2); x.stroke(); x.restore(); } };
    const mkTex = () => {
      tex.comment = face((x, w, h) => { bubble(x, 250, 270, 150); x.fillStyle = V.ink; x.textAlign = "left"; x.textBaseline = "middle"; fit(x, V.step1, 250, w - 520); x.fillText(V.step1, 470, 285); });
      tex.dm = face((x, w, h) => { x.fillStyle = V.ink; x.textAlign = "left"; x.textBaseline = "middle"; fit(x, V.step2, 270, 560); x.fillText(V.step2, 130, 290);
        x.fillStyle = "#2f2a26"; x.beginPath(); x.roundRect(760, 170, 800, 230, 115); x.fill(); link(x, 1160, 285, 230); });
      tex.post = face((x, w, h) => { x.fillStyle = V.ink; x.textAlign = "left"; x.textBaseline = "middle"; fit(x, V.step3, 260, 700); x.fillText(V.step3, 110, 290);
        x.fillStyle = "#2b2724"; x.beginPath(); x.roundRect(800, 34, 520, 492, 40); x.fill(); });
      tex.done = face((x, w, h) => { x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = V.ink; fit(x, V.done, 230, w - 380, 700); x.fillText(V.done, (w - 230) / 2 + 20, 165);
        const by = String(V.by), sp = by.indexOf(" "), a = sp > 0 ? by.slice(0, sp + 1) : "", b = sp > 0 ? by.slice(sp + 1) : by; const px = fit(x, by, 210, w - 400, 700); const wa = x.measureText(a).width, wb = x.measureText(b).width, x0 = (w - 230) / 2 + 20 - (wa + wb) / 2;
        x.textAlign = "left"; x.font = `600 ${Math.round(px * .78)}px Poppins`; const wa2 = x.measureText(a).width; x.fillStyle = V.ink; x.fillText(a, x0 + (wa - wa2), 400); x.font = `700 ${px}px Poppins`; x.fillStyle = V.accent; x.fillText(b, x0 + wa, 400); });
    };

    /* cable with light pulses: emissive along its length */
    const cableMat = () => { const m = new T.MeshPhysicalMaterial({ color: V.cable, roughness: .32, clearcoat: .8, clearcoatRoughness: .2 }); m.onBeforeCompile = (s) => { s.uniforms.uP = cableU.uP;
      s.vertexShader = "varying float vL;\n" + s.vertexShader.replace("void main() {", "void main() { vL = uv.x;"); s.fragmentShader = "uniform vec3 uP; varying float vL;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>",
        "float pl = 0.; for (int i = 0; i < 3; i++) { float d = (vL - uP[i]) * 26.; pl += exp(-d * d) + .35 * exp(-max(uP[i] - vL, 0.) * 9.) * step(vL, uP[i]) * step(0., uP[i]); } totalEmissiveRadiance = vec3(1., .78, .32) * pl * 1.6;"); }; return m; };

    return {
      fov: 40, light: [-6, 10, 14], lightPower: 2.4, wallShadow: .38, wallZ: -3.85, personShadow: .34, shadowArea: 13, shadowBlur: 6,
      samples: (t) => (FL.some((h) => t > h - .24 && t < h + .06) || t < .5 ? 6 : 2), shutter: .55,
      build(S) {
        S.personReceiver.material.color.set("#1d1408");
        mkTex();
        /* planks: they turn from edge-on to flat, top to bottom */
        const grain = canvasTex(1024, 128, (x, w, h) => { x.fillStyle = V.wall; x.fillRect(0, 0, w, h); const R = M.rng(4); for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(${R() < .5 ? "0,0,0" : "255,255,255"},${.03 + R() * .05})`; x.lineWidth = 1 + R() * 3; const y = R() * h; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * .3, y + (R() - .5) * 20, w * .6, y + (R() - .5) * 20, w, y + (R() - .5) * 10); x.stroke(); } });
        const pm = new T.MeshStandardMaterial({ map: grain, roughness: .72, color: "#ffffff" }), pz = -4.0, k = S.sizeAt(pz), ph = 1.3;
        const n = Math.ceil(19.6 * k / ph) + 1, pg = roundedBox(12.5 * k, ph - .05, .26, .06, 2);
        for (let i = 0; i < n; i++) { const m = new T.Mesh(pg, pm); m.receiveShadow = true; m.position.set(0, 9.8 * k - i * ph, pz); m.castShadow = false; S.scene.add(m); planks.push(m); }

        /* the slab with two printed faces */
        slab = new T.Group(); S.scene.add(slab);
        const body = new T.Mesh(roundedBox(SW, SH, SD, .26, 4), new T.MeshPhysicalMaterial({ color: V.slab, roughness: .42, clearcoat: .5, clearcoatRoughness: .3 })); body.castShadow = true; body.receiveShadow = true; slab.add(body);
        const fg = new T.PlaneGeometry(SW - .26, SH - .26);
        faceF = new T.Mesh(fg, new T.MeshStandardMaterial({ map: tex.comment, roughness: .5 })); faceF.position.z = SD / 2 + .004; faceF.receiveShadow = true; slab.add(faceF);
        faceB = new T.Mesh(fg, new T.MeshStandardMaterial({ map: tex.dm, roughness: .5 })); faceB.rotation.x = Math.PI; faceB.position.z = -SD / 2 - .004; faceB.receiveShadow = true; slab.add(faceB);
        /* the post's live screen: this frame, cropped round the face */
        ft = S.footage.tex; screen = new T.Mesh(new T.PlaneGeometry(2.36, 2.24), new T.MeshBasicMaterial({ map: ft, toneMapped: false })); screen.position.set((1060 / 1680 - .5) * (SW - .26), 0, SD / 2 + .01); slab.add(screen);
        screen.position.x = -SW / 2 + .13 + (1060 / 1680) * (SW - .26); screen.visible = false;
        /* a clock on the slab's corner, hands racing, a check at the end */
        clock = new T.Group(); const yel = new T.MeshPhysicalMaterial({ color: V.accent, roughness: .3, clearcoat: 1 }), cream = new T.MeshStandardMaterial({ color: "#fbf4e2", roughness: .6 }), dark = new T.MeshStandardMaterial({ color: V.ink, roughness: .5 });
        const rim = new T.Mesh(new T.TorusGeometry(.78, .14, 16, 64), yel), dial = new T.Mesh(new T.CylinderGeometry(.78, .78, .1, 64), cream); dial.rotation.x = Math.PI / 2; rim.castShadow = dial.castShadow = true; clock.add(rim, dial);
        for (let i = 0; i < 12; i++) { const tk = new T.Mesh(new T.BoxGeometry(.05, i % 3 ? .1 : .18, .03), dark), a = i / 12 * Math.PI * 2; tk.position.set(Math.sin(a) * .62, Math.cos(a) * .62, .06); tk.rotation.z = -a; clock.add(tk); }
        for (const [l, w] of [[.42, .07], [.6, .05]]) { const g = new T.BoxGeometry(w, l, .03); g.translate(0, l / 2 - .06, 0); const hnd = new T.Mesh(g, dark); hnd.position.z = .08; clock.add(hnd); hands.push(hnd); }
        const cap = new T.Mesh(new T.CylinderGeometry(.07, .07, .06, 16), yel); cap.rotation.x = Math.PI / 2; cap.position.z = .1; clock.add(cap);
        check = new T.Group(); const cb = new T.Mesh(new T.CylinderGeometry(.34, .34, .12, 40), yel); cb.rotation.x = Math.PI / 2; check.add(cb); const ck = new T.Mesh(new T.PlaneGeometry(.5, .5), new T.MeshBasicMaterial({ transparent: true, map: canvasTex(128, 128, (x) => { x.strokeStyle = V.ink; x.lineWidth = 18; x.lineCap = x.lineJoin = "round"; x.beginPath(); x.moveTo(28, 66); x.lineTo(54, 92); x.lineTo(100, 38); x.stroke(); }) })); ck.position.z = .07; check.add(ck); check.position.set(.62, -.58, .14); clock.add(check);
        S.scene.add(clock);

        /* the cable, its coupling and the plugs into the slab */
        cableU = { uP: { value: new T.Vector3(-1, -1, -1) } };
        cable = new T.Mesh(new T.BufferGeometry(), cableMat()); cable.castShadow = true; cable.receiveShadow = true; S.scene.add(cable);
        coupler = new T.Group(); const brass = new T.MeshStandardMaterial({ color: "#d9b25a", metalness: 1, roughness: .28 }), rub = new T.MeshStandardMaterial({ color: "#1c1a18", roughness: .55 });
        [[-.55, .2, rub, .26], [-.28, .1, brass, .28], [0, .36, rub, .3], [.28, .1, brass, .28], [.55, .2, rub, .26]].forEach(([y, h, m, r]) => { const c = new T.Mesh(new T.CylinderGeometry(r, r, h, 32), m); c.position.y = y; c.castShadow = true; coupler.add(c); });
        S.scene.add(coupler);
        for (let i = 0; i < 2; i++) { const p = new T.Mesh(new T.CylinderGeometry(.2, .22, .5, 24), brass); p.castShadow = true; S.scene.add(p); plugs.push(p); }
      },
      update(t, S) {
        const F = who(S);
        /* planks turn in like a blind; nudge on every flip */
        const bumps = FL.reduce((s, h) => s + ring(t - h, 9, 20) * .03, 0);
        planks.forEach((p, i) => { const u = t + .12 - i * .045, k = u > 0 ? spring(u * 1.1, 6, 11) : 0; p.rotation.x = (1 - Math.min(k, 1.25)) * -1.5 + bumps * Math.sin(i); p.visible = u > 0; });
        S.wall.material.opacity = .38 * smooth(t, .5, 1.1);

        /* slab: drops in, then three flips; which print each face carries depends on the time */
        const zS = 1.0, k = S.sizeAt(zS), cy = cl(F.top - 140, 330, 520), enter = t < .7 ? 1 - spring(t + .08, 7, 12) : 0;
        let rx = 0; FL.forEach((h) => { rx += Math.PI * outBack(prog(t, h - .22, h + .02), 1.3); });
        slab.position.copy(S.at(540, cy - enter * 520, zS)); slab.rotation.set(rx + enter * .6 + .03 * Math.sin(t * 1.7), .06 * Math.sin(t * 1.1), enter * .1 + .012 * Math.sin(t * 2.3));
        const pop = 1 + .045 * ring(t - C1, 9, 26) + FL.reduce((s, h) => s + .03 * ring(t - h, 8, 22), 0); slab.scale.setScalar(k * pop);
        faceF.material.map = t < 2.1 ? tex.comment : tex.post; faceB.material.map = t < 2.75 ? tex.dm : tex.done;
        screen.visible = t > 2.1 && t < 2.95; clock.visible = t > H2 - .12;
        if (clock.visible) { const u = t - (H2 - .12), kc = Math.max(.01, spring(u, 8, 15)); clock.position.copy(S.at(540 + SW * 50 - 70, cy + 120, zS + .9)); clock.scale.setScalar(k * 1.05 * kc); clock.rotation.set(.1, -.25 + .08 * Math.sin(t * 2), -.1 + .5 * (1 - Math.min(kc, 1))); } check.visible = t > C2 - .02; check.scale.setScalar(t > C2 ? Math.max(.01, spring(t - C2 + .02, 9, 20)) : .01);
        const hr = t > 2.1 ? (t - 2.1) * 14 : 0; hands[0].rotation.z = -hr * .3 - .6; hands[1].rotation.z = -hr * 3.2;
        /* the screen shows the frame round the face */
        { const h = S.head, cw = cl(h.w * 1.9, 500, 1080), ch = cw / (2.36 / 2.24), cx = cl(h.x, cw / 2, 1080 - cw / 2), cyy = cl(h.y - h.h * .05, ch / 2, 1920 - ch / 2); ft.repeat.set(cw / 1080, ch / 1920); ft.offset.set((cx - cw / 2) / 1080, 1 - (cyy + ch / 2) / 1920); }

        /* cable: rebuilt when the slab moves; endpoints are the slab's ends */
        const key = `${Math.round(cy / 4)}|${Math.round(F.x / 8)}`;
        if (key !== cableKey) { cableKey = key; const L = S.at(540 - SW * 50 + 70, cy + 40, zS - .34), R = S.at(540 + SW * 50 - 70, cy + 40, zS - .34);
          const pts = [L, v1.copy(L).add(new T.Vector3(-.4, -1.6, -.6)).clone(), S.at(55, 820, -1.4), S.at(70, 1330, -.6), S.at(250, 1690, 1.6), S.at(540, 1790, 2.3), S.at(830, 1690, 1.6), S.at(1015, 1300, -.6), S.at(1030, 820, -1.4), v1.copy(R).add(new T.Vector3(.4, -1.6, -.6)).clone(), R];
          const curve = new T.CatmullRomCurve3(pts, false, "centripetal"); cable.geometry.dispose(); cable.geometry = new T.TubeGeometry(curve, 420, .16, 14, false); cable.curve = curve; }
        /* pulses: each one lands in the slab on a hit */
        const pp = (h) => (t > h - .62 && t < h + .12 ? lerp(.5, 1.02, prog(t, h - .62, h)) : -1); cableU.uP.value.set(pp(HIT), Math.max(pp(H2), pp(C1)), pp(C2));
        /* coupling at the bottom of the loop, plugs at both ends */
        const c = cable.curve, q = .5, P = c.getPointAt(q), Tg = c.getTangentAt(q); coupler.position.copy(P); coupler.quaternion.setFromUnitVectors(UP, Tg); coupler.scale.setScalar(1 + .12 * ring(t - C1, 9, 24));
        [0, 1].forEach((i) => { const u = i ? .995 : .005, p = c.getPointAt(u), tg = c.getTangentAt(u); plugs[i].position.copy(p); plugs[i].quaternion.setFromUnitVectors(UP, tg); plugs[i].visible = true; });
      },
      after(t) { const a = FL.reduce((s, h, i) => s + (t >= h ? [9, 7, 4][i] * Math.exp(-(t - h) * 12) : 0), 0) + (t >= C1 ? 3 * Math.exp(-(t - C1) * 16) : 0);
        document.getElementById("shake").style.transform = a < .05 ? "none" : `translate(${(a * Math.sin(t * 97)).toFixed(2)}px,${(a * Math.cos(t * 121)).toFixed(2)}px)`; },
    };
  },
});
