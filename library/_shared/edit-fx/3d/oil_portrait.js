/* oil_portrait: the shot is painted in front of you: a brown sketch on a toned canvas, then big loose strokes, then smaller ones,
   then fine strokes and a glaze on the face. On the big hit the camera pulls back and the canvas sits in a carved gilded frame on a
   damask wall, under a brass picture light, with a velvet rope in front; a brass plate rises under it. On the second hit the
   painted person grows and leans out of the frame, throwing a shadow on the canvas. Brush strokes keep the live picture's colours,
   so the portrait keeps talking. Original work. */
Stage3D.define("oil_portrait", {
  duration: 3.7,
  css: "#clip{display:none}",
  fonts: [["Playfair Display", "../../../themes/historical/fonts/files/PlayfairDisplay-Variable.ttf", "400 900"]],
  defaults: { title: "UNTITLED", subtitle: "OIL ON PROMPT", gold: "#C9973A", wall: "#24513A", rope: "#9B1B22", backdrop: "#7A6A3C" },
  setup(V, M) {
    const T = THREE, { cl, lerp, smooth, ring, spring, hash, prog, outCubic, outBack, inOut } = M, PI = Math.PI;
    const Z = 1.0, HIT = 1.70, GROW = 2.62, MINI = [2.16, 3.07];
    const SF = .5, CY = 745;                                     // the painting at the end: half size, centred at y 745 px
    const col = (c) => new T.Color(c);
    const U = { ftx: { value: null }, mkx: { value: null }, uT: { value: 0 }, uHead: { value: new T.Vector4(540, 1000, 500, 650) }, uDetail: { value: 0 },
      uBack: { value: col(V.backdrop) }, uOnly: { value: 0 }, uSheen: { value: 0 } };

    const CH = `
uniform sampler2D ftx, mkx; uniform float uT, uDetail, uOnly, uSheen; uniform vec4 uHead; uniform vec3 uBack;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
vec2 h22(vec2 p){ return vec2(h21(p), h21(p + 17.17)); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
vec2 suv(vec2 p){ return clamp(vec2(p.x/1080., 1. - p.y/1920.), .001, .999); }
vec3 ft(vec2 p){ return texture2D(ftx, suv(p)).rgb; }
float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
float msk(vec2 p){ return texture2D(mkx, clamp(suv(p), .002, .998)).r; }
float faceW(vec2 p){ vec2 d = (p - uHead.xy) / vec2(uHead.z*.62, uHead.w*.62); return 1. - smoothstep(.75, 1.05, length(d)); }
/* the backdrop the painter puts behind a sitter: warm and light behind the head, dark at the edges */
vec3 backdrop(vec2 p){ float n = vn(p*.004) + .5*vn(p*.011); float d = length((p - vec2(uHead.x, uHead.y - .25*uHead.w)) / vec2(620., 820.)) + .3*(n - .7);
  return mix(uBack * 1.5, uBack * .22, smoothstep(.15, 1.25, d)); }
vec3 srcAt(vec2 p, float r){ vec3 c = (ft(p)*2. + ft(p + vec2(r, 0.)) + ft(p - vec2(r, 0.)) + ft(p + vec2(0., r)) + ft(p - vec2(0., r))) / 6.;
  float m = smoothstep(.3, .7, msk(p)); return mix(backdrop(p), c, m); }
/* one pass of strokes: cell size cs, they appear between t0 and t1 */
void strokes(vec2 p, float cs, float t0, float t1, float seed, float faceOnly, inout vec3 col, inout float hgt, inout float cov){
  vec2 g = p / cs + seed; vec2 ci = floor(g); float best = -1.; vec3 bc = vec3(0.); float bh = 0.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = ci + vec2(float(i), float(j)), r = h22(c + seed*3.1);
    vec2 cp = (c + .15 + .7*r - seed) * cs;
    float fw = faceW(cp); if (faceOnly > .5 && fw < .2) continue;
    float m = smoothstep(.3, .7, msk(cp));
    /* order: the room first, the person later, the face last */
    float k = fract(r.x*7.31 + r.y*3.17), ta = mix(t0, t1, clamp(.55*k + .3*m + .15*fw, 0., 1.));
    float age = uT - ta; if (age < 0.) continue;
    float e = cs*.55, gx = lum(ft(cp + vec2(e, 0.))) - lum(ft(cp - vec2(e, 0.))), gy = lum(ft(cp + vec2(0., e))) - lum(ft(cp - vec2(0., e)));
    float a0 = 6.2832*vn(cp*.0026 + seed) + 1.2*vn(cp*.009);
    vec2 dir = vec2(cos(a0), sin(a0)); float gl = length(vec2(gx, gy));
    if (m > .5 && gl > .012) dir = normalize(mix(dir, normalize(vec2(-gy, gx)), smoothstep(.012, .05, gl)));
    vec2 d = p - cp; float u = dot(d, dir), v = dot(d, vec2(-dir.y, dir.x));
    float L = cs*(2.1 + .8*r.y), Wd = cs*(.85 + .3*r.x), drag = clamp(age/.11, 0., 1.);
    float taper = sqrt(max(0., 1. - pow(min(abs(u)/(L*.5), 1.), 4.))) * (1. - .45*smoothstep(0., L*.5, u)), en = (vn(vec2(u*.05, v*.05) + r*40.) - .5) * .12 * Wd;
    float inside = step(abs(u), L*.5) * step(u, -L*.5 + L*drag) * step(abs(v), Wd*.5*taper + en);
    if (inside > 0. && ta > best) { best = ta;
      float br = vn(vec2(v*.42 + r.x*30., u*.015));
      vec3 sc = srcAt(cp + dir*u*.35, cs*.28) * (.95 + .1*r.y) * (.93 + .14*br) * (1.04 - .08*smoothstep(-.5, .5, u/L));
      bc = sc; bh = sqrt(max(0., 1. - pow(2.*v/Wd, 2.))) * (.55 + .45*br) * (.6 + .4*taper) + .25*smoothstep(.4, .5, abs(u)/L); }
  }
  if (best >= 0.) { col = bc; hgt = bh; cov = 1.; }
}
vec4 paint(vec2 p, out float hgt){
  /* canvas: toned ground with a weave */
  float wv = (.5 + .5*sin(p.x*1.7)) * (.5 + .5*sin(p.y*1.7)); hgt = wv*.12;
  vec3 c = vec3(.46, .33, .19) * (.9 + .15*vn(p*.02)) * (.95 + .08*wv);
  /* the sketch: brown lines from the picture's edges, drawn in over the first half second */
  float e = length(vec2(lum(ft(p + vec2(2.5, 0.))) - lum(ft(p - vec2(2.5, 0.))), lum(ft(p + vec2(0., 2.5))) - lum(ft(p - vec2(0., 2.5)))));
  float sk = smoothstep(.04, .12, e) * step(vn(p*.03) * .5 + .1, uT * 1.6);
  c = mix(c, vec3(.14, .08, .04), sk * .75);
  float cov = 0., h = 0.;
  strokes(p, 72., -.25, .95, 0., 0., c, h, cov);
  strokes(p, 34., .55, 1.35, 7.3, 0., c, h, cov);
  strokes(p, 15., 1.0, 1.62, 3.7, 1., c, h, cov);
  hgt = mix(hgt, h, cov);
  /* the last glaze on the face: the painter's likeness */
  float fw = faceW(p) * smoothstep(.3, .7, msk(p));
  c = mix(c, srcAt(p, 1.5) * (.97 + .06*vn(p*.08)), uDetail * fw);
  float a = 1.;
  if (uOnly > .5) { float chin = uHead.y + .5*uHead.w; a = smoothstep(.35, .6, msk(p)) * smoothstep(chin + 330., chin + 90., p.y) * smoothstep(0., 40., p.x) * smoothstep(1080., 1040., p.x); }
  return vec4(c, a);
}`;
    function paintMat(only) {
      const m = new T.MeshStandardMaterial({ color: "#ffffff", roughness: .42, metalness: 0, transparent: !!only, side: T.FrontSide, envMapIntensity: .55 });
      m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, { uOnlyL: { value: only ? 1 : 0 } });
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vQ;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvQ = vec2(uv.x*1080., (1.-uv.y)*1920.);");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vQ; uniform float uOnlyL; float gH; vec3 gEm;\n" + CH.replace("uniform float uT, uDetail, uOnly,", "uniform float uT, uDetail, uOnlyUnused,").replace(/uOnly > \.5/g, "uOnlyL > .5"))
          .replace("#include <map_fragment>", `{ float hh; vec4 pc = paint(vQ, hh); if (pc.a < .01) discard; diffuseColor.rgb = pc.rgb * .62; diffuseColor.a = pc.a; gH = hh; gEm = pc.rgb * .42; }`)
          .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n normal = normalize(normal + vec3(-dFdx(gH), -dFdy(gH), 0.) * 1.6);")
          .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += gEm;"); };
      m.customProgramCacheKey = () => "oil-" + (only ? 1 : 0); return m;
    }
    function onlyDepth() {
      const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
      d.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vQ;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvQ = vec2(uv.x*1080., (1.-uv.y)*1920.);");
        s.fragmentShader = "uniform sampler2D mkx; varying vec2 vQ;\n" + s.fragmentShader.replace("void main() {", "void main() { if (texture2D(mkx, clamp(vec2(vQ.x/1080., 1.-vQ.y/1920.), .002, .998)).r < .5) discard;"); };
      d.customProgramCacheKey = () => "oil-depth"; return d;
    }

    /* ---------- frame, wall, light, plate, rope ---------- */
    const rectShape = (w, h) => { const s = new T.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.lineTo(-w / 2, -h / 2); return s; };
    function frameGeo(W, H, b, depth, bev) {
      const s = rectShape(W + 2 * b, H + 2 * b), hole = new T.Path(); hole.moveTo(-W / 2, -H / 2); hole.lineTo(-W / 2, H / 2); hole.lineTo(W / 2, H / 2); hole.lineTo(W / 2, -H / 2); hole.lineTo(-W / 2, -H / 2); s.holes.push(hole);
      return new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 6, curveSegments: 1 });
    }
    function ornament() {   /* bump map for the gilding: beads and leaves */
      const t = Stage3D.canvasTex(512, 512, (x, w) => { x.fillStyle = "#7f7f7f"; x.fillRect(0, 0, w, w);
        for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const cx = (i + .5) * w / 8, cy = (j + .5) * w / 8, g = x.createRadialGradient(cx, cy, 2, cx, cy, w / 18); g.addColorStop(0, "#fff"); g.addColorStop(1, "#7f7f7f"); x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, w / 20, w / 15, (i + j) % 2 ? .6 : -.6, 0, 7); x.fill(); }
      }, false);
      t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(.16, .16); return t;
    }
    function damask() {
      const t = Stage3D.canvasTex(512, 512, (x, w) => { x.fillStyle = V.wall; x.fillRect(0, 0, w, w); const c2 = new T.Color(V.wall).offsetHSL(0, -.08, .025).getStyle();
        x.fillStyle = c2; for (const [cx, cy] of [[w / 2, w / 2], [0, 0], [w, 0], [0, w], [w, w]]) { x.save(); x.translate(cx, cy);
          for (let k = 0; k < 8; k++) { x.rotate(PI / 4); x.beginPath(); x.ellipse(0, -w * .12, w * .035, w * .1, 0, 0, 7); x.fill(); }
          x.beginPath(); x.arc(0, 0, w * .04, 0, 7); x.fill(); for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * w * .2, 0, w * .05, w * .02, s * .5, 0, 7); x.fill(); } x.restore(); }
        for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(0,0,0,${.06 * hash(i, 1)})`; x.fillRect(w * hash(i, 2), w * hash(i, 3), 2, 2); } });
      t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(9, 9); return t;
    }
    function plateTex() {
      return Stage3D.canvasTex(1560, 380, (x, w, h) => {
        const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#e9c873"); g.addColorStop(.45, "#c69a3e"); g.addColorStop(1, "#8e6a26"); x.fillStyle = g; x.fillRect(0, 0, w, h);
        for (let i = 0; i < 700; i++) { x.strokeStyle = `rgba(255,240,200,${.12 * hash(i, 1)})`; x.beginPath(); const y = h * hash(i, 2); x.moveTo(0, y); x.lineTo(w, y + 4 * (hash(i, 3) - .5)); x.stroke(); }
        x.strokeStyle = "rgba(60,40,10,.7)"; x.lineWidth = 6; x.strokeRect(22, 22, w - 44, h - 44);
        x.textAlign = "center"; x.textBaseline = "alphabetic"; const t1 = String(V.title || "").toUpperCase(), t2 = String(V.subtitle || "").toUpperCase();
        const fit = (s, cap, wt, maxW) => { let px = cap / .708; x.font = `${wt} ${px}px "Playfair Display"`; const tw = x.measureText(s).width; if (tw > maxW) px *= maxW / tw; x.font = `${wt} ${px}px "Playfair Display"`; return px * .708; };
        const c1 = fit(t1, 150, 800, w - 160), c2 = t2 ? fit(t2, 118, 600, w - 140) : 0, gap = 46, top = (h - c1 - (t2 ? gap + c2 : 0)) / 2;
        const eng = (s, y, cap, wt) => { fit(s, cap, wt, w - 140); x.fillStyle = "rgba(255,236,180,.55)"; x.fillText(s, w / 2 + 2, y + 3); x.fillStyle = "#2b1c08"; x.fillText(s, w / 2, y); };
        eng(t1, top + c1, 150, 800); if (t2) eng(t2, top + c1 + gap + c2, 118, 600);
      });
    }

    let art, painting, person, frame, lip, wall, lamp, plate, rope, posts = [], rosettes = [];
    return {
      fov: 40, wallShadow: 0, personCasts: false, light: [-5, 12, 15], lightPower: 2.4, shadowBlur: 6, shadowArea: 13, fill: .3, envIntensity: .9,
      samples: (t) => (t > HIT - .02 && t < HIT + .45) || (t > GROW - .02 && t < GROW + .35) ? 4 : 2, shutter: .5,
      build(S) {
        U.ftx.value = S.footage.tex; U.mkx.value = S.mask;
        const k = S.sizeAt(Z), W = 10.8 * k, H = 19.2 * k; art = new T.Group(); S.scene.add(art);
        painting = new T.Mesh(new T.PlaneGeometry(W, H), paintMat(false)); painting.receiveShadow = true; art.add(painting);
        person = new T.Mesh(new T.PlaneGeometry(W, H), paintMat(true)); person.customDepthMaterial = onlyDepth(); person.castShadow = true; person.visible = false; art.add(person);
        const gold = new T.MeshPhysicalMaterial({ color: V.gold, metalness: 1, roughness: .32, bumpMap: ornament(), bumpScale: 1.4, clearcoat: .3, envMapIntensity: 1.6 });
        frame = new T.Mesh(frameGeo(W, H, 1.45, .55, .42), gold); frame.position.z = -.25; frame.castShadow = frame.receiveShadow = true; art.add(frame);
        lip = new T.Mesh(frameGeo(W - .06, H - .06, .26, .3, .1), new T.MeshPhysicalMaterial({ color: new T.Color(V.gold).multiplyScalar(.7), metalness: 1, roughness: .38, envMapIntensity: 1.4 })); lip.position.z = -.1; lip.castShadow = true; art.add(lip);
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const r = new T.Group(); const c = new T.Mesh(new T.SphereGeometry(.42, 32, 16), gold); c.scale.z = .55; r.add(c);
          for (let i = 0; i < 8; i++) { const p = new T.Mesh(new T.SphereGeometry(.2, 16, 10), gold); p.scale.set(1, .5, .4); const a = i * PI / 4; p.position.set(Math.cos(a) * .52, Math.sin(a) * .52, -.05); p.rotation.z = a; r.add(p); }
          r.position.set(sx * (W / 2 + .72), sy * (H / 2 + .72), .75); r.traverse((o) => { o.castShadow = true; }); art.add(r); rosettes.push(r); }
        const wm = new T.MeshStandardMaterial({ map: damask(), roughness: .85 }); wall = new T.Mesh(new T.PlaneGeometry(70, 70), wm); wall.position.z = -.6; wall.receiveShadow = true; art.add(wall);
        /* picture light: a brass hood on an arm */
        lamp = new T.Group(); const brass = new T.MeshStandardMaterial({ color: "#c8a050", metalness: 1, roughness: .25 });
        const hood = new T.Mesh(new T.CylinderGeometry(.42, .42, 4.6, 32, 1, true, PI * .1, PI * 1.1), brass); hood.rotation.z = PI / 2; hood.rotation.x = -.5; hood.material.side = T.DoubleSide; lamp.add(hood);
        const glow = new T.Mesh(new T.PlaneGeometry(4.3, .35), new T.MeshBasicMaterial({ color: "#fff3cf" })); glow.position.set(0, -.25, .1); glow.rotation.x = -1.2; lamp.add(glow);
        for (const sx of [-1, 1]) { const arm = new T.Mesh(new T.CylinderGeometry(.07, .07, 1.5, 12), brass); arm.position.set(sx * 1.4, .35, -.55); arm.rotation.x = 1.0; lamp.add(arm); }
        lamp.position.set(0, H / 2 + 1.45 + .5, 1.0); lamp.traverse((o) => { o.castShadow = true; }); art.add(lamp);
        /* the brass plate (sized on screen, so its words stay readable) */
        plate = new T.Mesh(Stage3D.roundedBox(7.8, 1.9, .14, .06, 3), brass); plate.castShadow = true; S.scene.add(plate);
        const pf = new T.Mesh(new T.PlaneGeometry(7.72, 1.82), new T.MeshStandardMaterial({ map: plateTex(), metalness: .6, roughness: .32, envMapIntensity: 1.2, emissive: "#ffffff", emissiveIntensity: .18, emissiveMap: null }));
        pf.material.emissiveMap = pf.material.map; pf.position.z = .072; plate.add(pf);
        /* velvet rope between two brass posts, in front */
        const R = new T.MeshStandardMaterial({ color: V.rope, roughness: .75 }), pts = [];
        for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push(new T.Vector3(lerp(-5.6, 5.6, u), -Math.cosh((u - .5) * 3) * 1.1 + Math.cosh(1.5) * 1.1, 0)); }
        rope = new T.Group(); const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 80, .2, 16), R); tube.castShadow = true; rope.add(tube);
        for (const sx of [-1, 1]) { const post = new T.Mesh(new T.LatheGeometry([[0, -6], [.3, -6], [.22, -5.6], [.16, 0], [.3, .1], [.36, .35], [.22, .6], [0, .7]].map((p) => new T.Vector2(...p)), 32), brass); post.position.set(sx * 5.75, 0, 0); post.castShadow = true; rope.add(post); posts.push(post); }
        S.scene.add(rope);
      },
      update(t, S) {
        const h = S.head; U.uT.value = t; U.uHead.value.set(cl(h.x, 150, 930), cl(h.y, 300, 1600), cl(h.w, 160, 900), cl(h.h, 200, 1100));
        U.uDetail.value = .55 * smooth(t, 1.35, 1.75);
        /* the pull-back: from the canvas filling the screen to the framed painting on the wall */
        const pb = t < HIT ? 0 : cl(spring(t - HIT, 6.5, 9), 0, 1.15), s = lerp(1, SF, pb) * (1 + .006 * Math.sin(t * 1.3)), cy = lerp(960, CY, pb);
        const k = S.sizeAt(Z), tilt = (1 - pb) * 0 + .05 * Math.exp(-Math.max(0, t - HIT) * 3) * (t > HIT ? 1 : 0);
        art.scale.setScalar(s); art.position.set(0, (960 - cy) / 100 * k, Z * (1 - s) + Z * s); art.rotation.set(0, tilt, 0);
        painting.position.z = 0; frame.visible = lip.visible = wall.visible = lamp.visible = t > HIT - .05; rosettes.forEach((r) => { r.visible = frame.visible; });
        /* the person leans out: from the bottom of the canvas, forward and a little up, with a shadow on the canvas */
        const g = t < GROW ? 0 : spring(t - GROW, 7, 10), lean = g * (1 + .05 * ring(t - MINI[1], 6, 12));
        person.visible = t >= GROW - .01; const sc = 1 + .32 * lean;
        const pvx = (cl(h.x, 150, 930) - 540) / 100 * k, pvy = (960 - cl(h.y + .5 * cl(h.w, 160, 900), 400, 1800)) / 100 * k;     // grows from the chin
        person.scale.setScalar(sc); person.position.set(pvx * (1 - sc), pvy * (1 - sc) + .2 * lean, .05 + 2.2 * lean); person.rotation.set(-.14 * lean, .05 * Math.sin(t * 2) * lean, 0);
        U.uSheen.value = Math.exp(-Math.abs(t - MINI[1]) * 8);
        /* the plate rises into place and lands on the small hit */
        const pu = cl((t - 1.86) / .3), py = lerp(2150, 1407, outBack(pu, 1.6)) + (t > MINI[0] ? 6 * ring(t - MINI[0], 8, 30) : 0);
        plate.visible = t > 1.8; const zp = Z + .9, kp = S.sizeAt(zp); plate.position.copy(S.at(540, py, zp)); plate.scale.setScalar(kp); plate.rotation.set(-.08 * (1 - pu), 0, .015 * Math.sin(t * 2));
        /* the rope comes up with the pull-back */
        const ru = cl((t - 1.78) / .45), zr = Z + 3.2, kr = S.sizeAt(zr); rope.visible = t > 1.75; rope.position.copy(S.at(540, lerp(2400, 1700, outCubic(ru)), zr)); rope.scale.setScalar(kr * .98);
        rope.children[0].rotation.x = .04 * Math.sin(t * 3) * (1 - ru * .5);
      },
      after(t) {
        const a = (t >= HIT ? 9 * Math.exp(-(t - HIT) * 10) : 0) + (t >= GROW ? 6 * Math.exp(-(t - GROW) * 9) : 0) + (t >= MINI[0] ? 3 * Math.exp(-(t - MINI[0]) * 14) : 0) + (t >= MINI[1] ? 3 * Math.exp(-(t - MINI[1]) * 14) : 0);
        document.getElementById("shake").style.transform = a < .05 ? "none" : `translate(${(a * Math.sin(t * 97)).toFixed(2)}px,${(a * Math.cos(t * 121)).toFixed(2)}px) scale(${(1.004 + a * .0016).toFixed(5)})`;
      },
    };
  },
});
