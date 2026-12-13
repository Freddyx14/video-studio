/* woodblock_print: the shot is a carved wooden block (the person's lines left standing, the sky cut in rows, a big moon and two ranges
   of hills). A rubber roller rolls down it and inks the raised lines black; a sheet of paper swings down onto the block and lands on
   the big hit as the print, then the colour blocks go on one after another (sky, moon, hills, the person) and a stone seal stamps
   its red mark. On the second hit the print opens into paper layers and maple leaves blow out of it. Original work. */
Stage3D.define("woodblock_print", {
  duration: 3.7,
  css: "#clip{display:none}",
  fonts: [["Alfa Slab One", "../../../themes/gta6/fonts/files/AlfaSlabOne-Regular.ttf"]],
  defaults: { line1: "FRESH OFF", line2: "THE BLOCK", seal: "EDIT", wordColor: "#E2512A", sealColor: "#C42B22", sky: "#284A72", skyLow: "#A9C3C6",
    moon: "#F1E3B4", hills: "#3F7474", paper: "#EFE6D1", wood: "#D7AE78", leaf1: "#C8321E", leaf2: "#E08A2A" },
  setup(V, M) {
    const T = THREE, { cl, lerp, smooth, ring, spring, hash, prog, outCubic, outBack, inCubic } = M, PI = Math.PI;
    const Z = .3, HIT = 1.70, OPEN = 2.62, MINI = [2.16, 3.07];
    const ROLL = [.06, 1.12], FALL = [1.22, HIT];
    const STAGE = { sky: 1.80, moon: 1.88, hills: 1.96, person: 2.04, seal: MINI[0] };
    const col = (c) => new T.Color(c);
    const U = { ftx: { value: null }, mkx: { value: null }, wdx: { value: null }, slx: { value: null }, uT: { value: 0 }, uInkY: { value: -100 }, uLayer: { value: -1 },
      uHead: { value: new T.Vector4(540, 1000, 500, 650) }, uWord: { value: new T.Vector4(85, 232, 880, 300) }, uSeal: { value: new T.Vector4(850, 1370, 200, 0) },
      uStage: { value: new T.Vector4() }, uBlank: { value: 0 }, uKey: { value: 0 }, uWordOn: { value: 0 }, uPress: { value: 0 },
      uSky1: { value: col(V.sky) }, uSky2: { value: col(V.skyLow) }, uMoon: { value: col(V.moon) }, uHills: { value: col(V.hills) }, uPaper: { value: col(V.paper) }, uWood: { value: col(V.wood) } };

    /* ---------- one picture, three uses: the carved block, the print, the print's layers ---------- */
    const CH = `
uniform sampler2D ftx, mkx, wdx, slx; uniform float uT, uInkY, uLayer, uKey, uWordOn, uPress, uBlank; uniform vec4 uHead, uWord, uSeal, uStage;
uniform vec3 uSky1, uSky2, uMoon, uHills, uPaper, uWood;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
vec2 suv(vec2 p){ return vec2(p.x/1080., 1. - p.y/1920.); }
vec3 ft(vec2 p){ return texture2D(ftx, clamp(suv(p), .001, .999)).rgb; }
float lum(vec3 c){ return dot(pow(max(c, 0.), vec3(1./2.2)), vec3(.299, .587, .114)); }
float lumb(vec2 p){ float s = 1.6; return .25*(lum(ft(p+vec2(s,s))) + lum(ft(p+vec2(-s,s))) + lum(ft(p+vec2(s,-s))) + lum(ft(p+vec2(-s,-s)))); }
float msk(vec2 p){ return texture2D(mkx, clamp(suv(p), .002, .998)).r; }
float edge(vec2 p){ float s = 3.;
  float a = lumb(p+vec2(-s,-s)), b = lumb(p+vec2(0.,-s)), c = lumb(p+vec2(s,-s)), d = lumb(p+vec2(-s,0.)), f = lumb(p+vec2(s,0.)), g = lumb(p+vec2(-s,s)), h = lumb(p+vec2(0.,s)), i = lumb(p+vec2(s,s));
  return length(vec2((c + 2.*f + i) - (a + 2.*d + g), (g + 2.*h + i) - (a + 2.*b + c))); }
const vec3 MOON = vec3(540., 640., 345.);
float hill1(float x){ return 1235. + 80.*sin(x*.0062 + 1.3) + 38.*sin(x*.017 + .4) + 14.*sin(x*.05); }
float hill2(float x){ return 1420. + 70.*sin(x*.0071 + 4.1) + 30.*sin(x*.021 + 2.) + 10.*sin(x*.06 + 1.); }
float pm(vec2 p){ return smoothstep(.35, .65, msk(p)); }
/* the keyblock: 1 where the wood is left standing (it prints black) */
float keyPerson(vec2 p){ float e = smoothstep(.17, .34, edge(p)), l = lumb(p), dark = smoothstep(.16, .07, l);
  float o = abs(msk(p + vec2(3.,0.)) - msk(p - vec2(3.,0.))) + abs(msk(p + vec2(0.,3.)) - msk(p - vec2(0.,3.)));
  return max(max(e, dark) * pm(p), smoothstep(.12, .3, o)); }
float keyBack(vec2 p){ float md = length(p - MOON.xy) - MOON.z, y1 = hill1(p.x), y2 = hill2(p.x);
  float l = max(smoothstep(5., 2., abs(md)), max(smoothstep(4.5, 2., abs(p.y - y1)), smoothstep(4.5, 2., abs(p.y - y2))));
  float rows = (md > 0. && p.y < y1) ? smoothstep(.55, .75, .5 + .5*sin((p.y + 7.*sin(p.x*.009 + p.y*.004))*.25)) * smoothstep(1260., 300., p.y) : 0.;
  float hatch = p.y > y2 ? smoothstep(.6, .8, .5 + .5*sin((p.x*.7 + p.y)*.21)) * .9 : 0.;
  return max(l, max(rows, hatch)); }
float keyAll(vec2 p){ float m = pm(p); return max(keyPerson(p), keyBack(p) * (1. - m)); }
vec3 paperC(vec2 p){ float f = vn(p*vec2(.9, .25))*.5 + vn(p*.13)*.5; return uPaper * (.94 + .08*f); }
/* flat print colours of the person: a few tones of the picture's own colours */
vec3 poster(vec3 c){ vec3 g = pow(max(c, 0.), vec3(1./2.2)); float l = dot(g, vec3(.299,.587,.114)); g = mix(vec3(l), g, .9);
  float q = floor(l*3.2 + .45)/3.2; g = g * (q + .08) / max(l, .05); return pow(clamp(g, 0., 1.), vec3(2.2)); }
/* the print; layer -1 = all of it, 0 sky + moon, 1 hills, 2 person, 3 word + seal. Returns colour and alpha */
vec4 printAt(vec2 p){
  float L = uLayer, m = pm(p), md = length(p - MOON.xy) - MOON.z, y1 = hill1(p.x), y2 = hill2(p.x), g = vn(vec2(p.x*.02, p.y*.0025))*.6 + vn(vec2(p.x*.07, p.y*.01))*.4;
  vec3 c = paperC(p); float a = 0.;
  vec2 r = vec2(2., 1.5);                                   /* the colour blocks sit a little off the key lines, as by hand */
  if (L < -.5 || L < .5) { a = 1.;
    vec3 sky = mix(uSky1, uSky2, smoothstep(260., 1300., p.y + r.y)) * (.93 + .1*g);
    float out_ = L < -.5 ? 1. - m : 1.;
    c = mix(c, sky, uStage.x * out_);
    c = mix(c, uMoon * (.95 + .07*g), uStage.y * smoothstep(1., -1., md + 2.) * out_);
    if (L > -.5) c = mix(c, vec3(.08), smoothstep(5., 2., abs(md)));
  }
  if (L < -.5 || abs(L - 1.) < .5) { float hm = smoothstep(-1., 1., p.y - y1), hm2 = smoothstep(-1., 1., p.y - y2), rim = smoothstep(-9., -7., p.y - y1);
    vec3 hc = mix(mix(uHills * 1.6, uHills, smoothstep(y1, y1 + 160., p.y)), uHills * .55, hm2) * (.94 + .08*g);
    if (L > -.5) { c = mix(paperC(p), hc, hm * uStage.z); a = rim; c = mix(c, vec3(.08), max(smoothstep(4.5, 2., abs(p.y - y1)), smoothstep(4.5, 2., abs(p.y - y2)))); }
    else c = mix(c, hc, hm * uStage.z * (1. - m));
  }
  if (L < -.5 || abs(L - 2.) < .5) { vec3 pc = poster(ft(p + r)); float mm = pm(p + r);
    /* the jacket gets a printed wave pattern where it is not skin */
    vec3 skin = ft(uHead.xy + vec2(-.18*uHead.z, .05*uHead.z)); float sk = smoothstep(.10, .2, length(pow(ft(p), vec3(.45)) - pow(skin, vec3(.45))));
    float body = sk * smoothstep(uHead.y + .45*uHead.w, uHead.y + .65*uHead.w, p.y);
    vec2 q = p/34.; q.x += step(1., mod(floor(q.y), 2.))*.5; vec2 f = fract(q) - vec2(.5, 1.); float ww = length(f*vec2(1., 1.)), arcs = smoothstep(.07, .02, abs(fract(ww*3.) - .5) - .32) * step(ww, 1.);
    pc = mix(pc, pc * .7, arcs * body * .8);
    float lq = lum(ft(p + r)), skinish = 1. - smoothstep(.2, .34, length(pow(ft(p), vec3(.45)) - pow(skin, vec3(.45))));
    vec3 cream = mix(vec3(.80, .55, .40), vec3(.93, .78, .62), step(.5, lq));
    pc = mix(pc, cream, skinish * .85);
    if (L > -.5) { float ma = smoothstep(.15, .3, msk(p)); a = ma; c = mix(paperC(p), pc, mm * uStage.w); }
    else c = mix(c, pc, mm * uStage.w);
    float k = keyPerson(p); c = mix(c, vec3(.07, .06, .06), k * uKey);
  }
  if (L < -.5) { float k = keyBack(p) * (1. - m); float kk = max(smoothstep(5., 2., abs(md)), max(smoothstep(4.5, 2., abs(p.y - y1)), smoothstep(4.5, 2., abs(p.y - y2))));
    c = mix(c, vec3(.07, .06, .06), (kk + (k - kk) * (1. - .85*uStage.x)) * (1. - m) * uKey); }
  if (L < -.5 || abs(L - 3.) < .5) { vec2 wu = (p - uWord.xy) / uWord.zw; vec4 w = (wu.x > 0. && wu.y > 0. && wu.x < 1. && wu.y < 1.) ? texture2D(wdx, vec2(wu.x, 1. - wu.y)) : vec4(0.);
    vec2 su = (p - uSeal.xy) / uSeal.z + .5; vec4 s = (su.x > 0. && su.y > 0. && su.x < 1. && su.y < 1.) ? texture2D(slx, vec2(su.x, 1. - su.y)) : vec4(0.);
    w.a *= uWordOn; s.a *= uSeal.w;
    if (L > -.5) { c = paperC(p); a = max(w.a, s.a); }
    c = mix(c, w.rgb, w.a); c = mix(c, s.rgb * (.9 + .1*g), s.a);
  }
  if (L < -.5) a = 1.;
  return vec4(c, a);
}`;

    /* paper and wood both lit by the stage's light: the shaders only change the colour (and the wood's relief) */
    function litMat(kind) {
      const m = new T.MeshStandardMaterial({ color: "#ffffff", roughness: kind === "block" ? .62 : .92, metalness: 0, side: T.DoubleSide, transparent: kind === "layer", envMapIntensity: .6 });
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, U, { uL: { value: m.userData.layer ?? -1 } }); m.userData.shader = s;
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vQ;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvQ = vec2(uv.x*1080., (1.-uv.y)*1920.);");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vQ; uniform float uL; vec3 gEm; float gRo;\n" + CH)
          .replace("#include <map_fragment>", kind === "block" ? `{
  vec2 p = vQ; float k = keyAll(p); float inked = smoothstep(uInkY + 6., uInkY - 6., p.y);
  float g = vn(vec2(p.x*.045, p.y*.0035))*.55 + vn(vec2(p.x*.16, p.y*.012))*.3 + vn(vec2(p.x*.6, p.y*.05))*.15;
  float rings = .5 + .5*sin(p.x*.06 + g*9.);
  vec3 wood = uWood * (.84 + .22*g) * (.94 + .08*rings);
  /* cut away parts: darker, with gouge marks */
  float gouge = .5 + .5*sin(dot(p, vec2(.36, .93))*.55 + vn(p*.08)*6.);
  vec3 cut = uWood * vec3(.72, .64, .55) * (.8 + .2*gouge) * (.9 + .15*g);
  vec3 cc = mix(cut, wood, k);
  vec3 ink = vec3(.025, .022, .02) * (1. + .5*vn(p*.4));
  cc = mix(cc, ink, k * inked); cc = mix(cc, cc*.82 + ink*.1, (1.-k) * inked * .25);
  diffuseColor.rgb = cc; gRo = mix(.75, .3, k*inked); gEm = vec3(0.);
}` : `{
  vec4 pr = printAt(vQ); if (uBlank > .5) pr.rgb = paperC(vQ) * (1. - .3 * keyAll(vQ)); diffuseColor.rgb = pr.rgb * .55; diffuseColor.a = pr.a; gEm = pr.rgb * .5; gRo = .95;
  ${kind === "layer" ? "if (pr.a < .02) discard;" : ""}
}`).replace("#include <roughnessmap_fragment>", "float roughnessFactor = gRo;")
          .replace("#include <normal_fragment_maps>", kind === "block" ? `#include <normal_fragment_maps>
{ vec2 p = vQ; float e = 2.5; float kx = keyAll(p + vec2(e, 0.)) - keyAll(p - vec2(e, 0.)), ky = keyAll(p + vec2(0., e)) - keyAll(p - vec2(0., e));
  normal = normalize(normal + vec3(-kx, ky, 0.) * .9); }` : "#include <normal_fragment_maps>")
          .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += gEm;");
        if (kind === "layer") s.fragmentShader = s.fragmentShader.replace("uniform float uL;", "uniform float uL;\n#define uLayer uL\n").replace("uniform sampler2D ftx, mkx, wdx, slx; uniform float uT, uInkY, uLayer,", "uniform sampler2D ftx, mkx, wdx, slx; uniform float uT, uInkY, uLayerUnused,");
      };
      m.customProgramCacheKey = () => "wood-" + kind + (m.userData.layer ?? "");
      return m;
    }
    /* layers throw shadows of their own shape */
    function layerDepth(layer) {
      const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
      d.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, { uL: { value: layer } });
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vQ;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvQ = vec2(uv.x*1080., (1.-uv.y)*1920.);");
        s.fragmentShader = "varying vec2 vQ; uniform float uL;\n#define uLayer uL\n" + CH.replace("uniform float uT, uInkY, uLayer,", "uniform float uT, uInkY, uLayerUnused,") + "\n" + s.fragmentShader.replace("void main() {", "void main() { if (printAt(vQ).a < .5) discard;"); };
      d.customProgramCacheKey = () => "wood-depth-" + layer; return d;
    }

    /* ---------- the word (red, a black key line, a paper rim for when the layers open) and the seal ---------- */
    function wordTex() {
      return Stage3D.canvasTex(1100, 345, (x, w, h) => {
        x.clearRect(0, 0, w, h); x.textAlign = "center"; x.textBaseline = "alphabetic"; x.lineJoin = "round";
        const lines = [V.line1, V.line2].map((s) => String(s || "").toUpperCase()).filter(Boolean), gap = 30, cap = (h - 60 - gap * (lines.length - 1)) / lines.length;
        x.font = `100px "Alfa Slab One"`; const capR = .7, widest = Math.max(...lines.map((s) => x.measureText(s).width / 100));
        const px = Math.min(cap / capR, (w - 60) / widest); x.font = `${px}px "Alfa Slab One"`;
        lines.forEach((s, i) => {
          const y = 30 + (cap - px * capR) * lines.length / 2 + i * (cap + gap) + px * capR;
          x.strokeStyle = V.paper; x.lineWidth = 30; x.strokeText(s, w / 2, y);
          x.strokeStyle = "#1a1210"; x.lineWidth = 13; x.strokeText(s, w / 2, y);
          x.fillStyle = V.wordColor; x.fillText(s, w / 2, y);
          x.save(); x.globalCompositeOperation = "source-atop"; for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(255,240,220,${.18 * hash(k, i)})`; x.fillRect(w * hash(k, 3 + i), y - cap * 1.1 + cap * 1.2 * hash(k, 7 + i), 2 + 8 * hash(k, 9), 1.5); } x.restore(); });
      });
    }
    function sealTex() {
      return Stage3D.canvasTex(400, 400, (x, w) => {
        x.clearRect(0, 0, w, w); x.fillStyle = V.sealColor; x.beginPath(); x.roundRect(14, 14, w - 28, w - 28, 26); x.fill();
        x.globalCompositeOperation = "destination-out"; x.strokeStyle = "#000"; x.lineWidth = 12; x.beginPath(); x.roundRect(38, 38, w - 76, w - 76, 14); x.stroke();
        const s = String(V.seal || "").toUpperCase(), half = Math.ceil(s.length / 2), rows = s.length > 2 ? [s.slice(0, half), s.slice(half)] : [s];
        const cap = rows.length > 1 ? 140 : 190, gap = 22, px = cap / .7, top = (w - (rows.length * cap + (rows.length - 1) * gap)) / 2; x.font = `${px}px "Alfa Slab One"`; x.textAlign = "center"; x.textBaseline = "alphabetic";
        rows.forEach((r, i) => { const tw = x.measureText(r).width, sxk = Math.min(1, 300 / tw); x.save(); x.translate(w / 2, top + cap + i * (cap + gap)); x.scale(sxk, 1); x.fillText(r, 0, 0); x.restore(); });
        for (let k = 0; k < 500; k++) { x.fillStyle = "#000"; x.globalAlpha = .5 * hash(k, 1); x.beginPath(); x.arc(w * hash(k, 2), w * hash(k, 3), 1 + 4 * hash(k, 4) ** 3, 0, 7); x.fill(); }
        x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
      });
    }

    /* ---------- a maple leaf ---------- */
    function leafGeo() {
      const sh = new T.Shape(), pts = [];
      const lobes = [[0, 1], [.32, .52], [.86, .62], [.5, .12], [.66, -.26], [.14, -.18], [.04, -.5]];
      for (const [x, y] of lobes) pts.push([x, y]); for (let i = lobes.length - 2; i >= 1; i--) pts.push([-lobes[i][0], lobes[i][1]]);
      sh.moveTo(0, 1); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], mx = (a[0] + b[0]) / 2 * .62, my = (a[1] + b[1]) / 2 * .62; sh.quadraticCurveTo(mx, my, b[0], b[1]); } sh.quadraticCurveTo(0, 0, 0, 1);
      const g = new T.ShapeGeometry(sh, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .3 * Math.abs(p.getX(i)) - .05 * p.getY(i) * p.getY(i));
      g.translate(0, -.2, 0); g.computeVertexNormals(); return g;
    }

    let block, sheet, sheetRows = 48, layers = [], roller, sealStone, leaves = [], placeMode = 0;
    function placeWord(h) {
      const top = cl(h.top, 150, 1500), chin = cl(h.y + .5 * cl(h.h, 200, 1100), 400, 1800);
      const Wd = 900, Hd = Wd * 345 / 1100;                     // the canvas's padding sits outside 60..960 / 220..1500 only by its empty margin
      if (top - 232 >= 110) U.uWord.value.set(510 - Wd / 2, 232 - 24, Wd, Hd);
      else U.uWord.value.set(510 - Wd / 2, cl(chin + 20, 700, 1500 - Hd + 24), Wd, Hd);
    }

    return {
      fov: 40, wallShadow: 0, personCasts: false, light: [-7, 11, 15], lightPower: 2.2, shadowBlur: 4, shadowArea: 12, fill: .3, envIntensity: .8,
      samples: (t) => ((t > FALL[0] + .2 && t < HIT + .1) || (t > OPEN - .02 && t < OPEN + .3) ? 4 : 2), shutter: .5,
      build(S) {
        U.ftx.value = S.footage.tex; U.mkx.value = S.mask; U.wdx.value = wordTex(); U.slx.value = sealTex(); for (const u of [U.wdx, U.slx]) { u.value.generateMipmaps = false; u.value.minFilter = THREE.LinearFilter; }
        const k = S.sizeAt(Z), W = 10.8 * k, H = 19.2 * k;
        block = new T.Mesh(new T.PlaneGeometry(W, H), litMat("block")); block.position.z = Z; block.receiveShadow = true; S.scene.add(block);
        /* the paper: a sheet hinged on the top edge */
        sheet = new T.Mesh(new T.PlaneGeometry(W, H, 1, sheetRows), litMat("sheet")); sheet.castShadow = true; sheet.receiveShadow = true; sheet.frustumCulled = false;
        sheet.userData.W = W; sheet.userData.H = H; S.scene.add(sheet);
        /* the print's layers, for the second moment */
        for (let i = 0; i < 4; i++) { const m = litMat("layer"); m.userData.layer = i; const me = new T.Mesh(new T.PlaneGeometry(W, H), m);
          me.customDepthMaterial = layerDepth(i); me.castShadow = i > 0 && i < 3; me.receiveShadow = true; me.visible = false; me.renderOrder = i; S.scene.add(me); layers.push(me); }
        /* the roller: black rubber on a steel axle in a bent steel frame, with a wooden handle */
        roller = new T.Group(); const L = W * 1.02, rad = .62;
        const rub = new T.Mesh(new T.CylinderGeometry(rad, rad, L, 64, 1), new T.MeshPhysicalMaterial({ color: "#121212", roughness: .32, clearcoat: .8, clearcoatRoughness: .25 }));
        rub.rotation.z = PI / 2; rub.castShadow = true; roller.add(rub); roller.userData.rub = rub;
        const steel = new T.MeshStandardMaterial({ color: "#c9cdd0", metalness: 1, roughness: .28 });
        for (const sx of [-1, 1]) { const cap = new T.Mesh(new T.CylinderGeometry(.2, .2, .2, 24), steel); cap.rotation.z = PI / 2; cap.position.x = sx * (L / 2 + .1); roller.add(cap);
          const arm = new T.Mesh(new T.CylinderGeometry(.07, .07, 2.6, 12), steel); arm.position.set(sx * (L / 2 + .2), 0, 1.3); arm.rotation.x = PI / 2; arm.castShadow = true; roller.add(arm); }
        const bar = new T.Mesh(new T.CylinderGeometry(.07, .07, L + .4, 12), steel); bar.rotation.z = PI / 2; bar.position.z = 2.6; bar.castShadow = true; roller.add(bar);
        const handle = new T.Mesh(new T.CylinderGeometry(.26, .3, 3.2, 32), new T.MeshStandardMaterial({ color: "#8a5a32", roughness: .5 })); handle.rotation.x = PI / 2; handle.position.z = 4.2; handle.castShadow = true; roller.add(handle);
        S.scene.add(roller);
        /* the seal: a polished stone block, red ink on its face */
        sealStone = new T.Group(); const st = new T.Mesh(Stage3D.roundedBox(2.7, 2.7, 2.6, .25, 4), new T.MeshPhysicalMaterial({ color: "#5d7d6a", roughness: .25, clearcoat: .6 }));
        st.position.z = 1.4; st.castShadow = true; sealStone.add(st); const face = new T.Mesh(new T.PlaneGeometry(2.5, 2.5), new T.MeshStandardMaterial({ color: V.sealColor, roughness: .4 })); face.rotation.y = PI; face.position.z = -.005; sealStone.add(face);
        const knob = new T.Mesh(new T.SphereGeometry(.95, 32, 20), st.material); knob.scale.set(1, 1, .8); knob.position.z = 2.9; knob.castShadow = true; sealStone.add(knob);
        S.scene.add(sealStone);
        /* leaves */
        const lg = leafGeo(), R = M.rng(17);
        for (let i = 0; i < 36; i++) { const m = new T.Mesh(lg, new T.MeshStandardMaterial({ color: col(i % 3 ? V.leaf1 : V.leaf2).offsetHSL((R() - .5) * .04, 0, (R() - .5) * .1), roughness: .6, side: T.DoubleSide }));
          m.castShadow = true; m.visible = false; S.scene.add(m);
          const side = i % 2 ? 1 : -1; leaves.push({ m, side, y0: 380 + R() * 1250, x0: 540 + side * (150 + R() * 250), vx: side * (220 + R() * 520), vy: -220 + R() * 260, z0: .9 + R() * 1.6, vz: .8 + R() * 3, d: R() * 1.5, s: .55 + R() * .55, r: R() * 6, sp: (R() - .5) * 9, ax: R() * 6 }); }
      },
      update(t, S) {
        const h = S.head; U.uT.value = t; U.uHead.value.set(cl(h.x, 150, 930), cl(h.y, 300, 1600), cl(h.w, 160, 900), cl(h.h, 200, 1100)); placeWord(h);
        const k = S.sizeAt(Z), W = 10.8 * k, H = 19.2 * k;
        /* roller: comes in over the top edge, rolls down inking the raised wood, lifts off at the bottom */
        const ry = lerp(-140, 2100, .5 * prog(t, ROLL[0], ROLL[1]) + .5 * M.inOut(prog(t, ROLL[0], ROLL[1]))) , rad = .62;
        U.uInkY.value = t < ROLL[0] ? -100 : ry; const lift = t < ROLL[0] ? 0 : smooth(t, ROLL[1] - .05, ROLL[1] + .25) * 3;
        roller.visible = t < ROLL[1] + .3; roller.position.copy(S.at(540, Math.min(ry, 2100), Z + rad)); roller.position.y = (H / 2) * (1 - 2 * Math.min(ry, 2100) / 1920); roller.position.x = 0; roller.position.z = Z + rad + lift;
        roller.userData.rub.rotation.x = -(ry / 100) / rad; roller.rotation.x = -.5 + .08 * Math.sin(t * 7);
        /* the sheet falls from the top edge, its free end lagging, and lands on the hit */
        const f = M.inCubic(prog(t, FALL[0], FALL[1])), land = t - HIT, flutter = land > 0 ? ring(land, 7, 30) * .05 : 0;
        const th0 = (1 - f) * PI * .46, curl = (1 - f) * .5 * Math.sin(PI * Math.min(1, f * 1.1));
        const pos = sheet.geometry.attributes.position; let y = H / 2, z = Z + .02; const ds = H / sheetRows;
        for (let j = 0; j <= sheetRows; j++) { const sN = j / sheetRows; if (j) { const th = Math.min(PI * .49, th0 * (1 + curl * sN)) + flutter * Math.sin(PI * sN * 2) * (1 - sN * .3); y -= ds * Math.cos(th); z += ds * Math.sin(th); }
          for (let i = 0; i < 2; i++) { pos.setXYZ(j * 2 + i, (i ? 1 : -1) * W / 2, y, Math.max(z, Z + .02) + (land > 0 ? .002 : 0)); } }
        pos.needsUpdate = true; sheet.geometry.computeVertexNormals(); sheet.visible = t > FALL[0] && t < OPEN;
        block.visible = t < HIT + .05;
        /* the colour blocks, one after another; the key lines and the word come with the paper */
        const st = (a) => smooth(t, a - .03, a + .05);
        U.uStage.value.set(st(STAGE.sky), st(STAGE.moon), st(STAGE.hills), st(STAGE.person)); U.uKey.value = 1; U.uBlank.value = t < HIT - .015 ? 1 : 0; U.uWordOn.value = t > HIT - .3 ? 1 : 0; U.uSeal.value.w = t > STAGE.seal ? 1 : 0;
        /* seal position: bottom right of the print, under the word box if that is low */
        const sx = 826, sy = 1355; U.uSeal.value.x = sx; U.uSeal.value.y = sy; U.uSeal.value.z = 262;
        { const u = t - STAGE.seal, down = smooth(t, STAGE.seal - .2, STAGE.seal), up = smooth(t, STAGE.seal + .08, STAGE.seal + .38);
          const zz = Z + .03 + (1 - down) * 5 + up * 7; sealStone.visible = t > STAGE.seal - .22 && t < STAGE.seal + .4; sealStone.position.copy(S.at(sx + up * 300, sy - up * 500, zz)); sealStone.rotation.set(-.25 * (1 - down), .3 * (1 - down), .08 * (1 - down) - .3 * up);
          sealStone.scale.setScalar(.95 * (1 + .04 * (u > 0 ? ring(u, 12, 40) : 0))); }
        /* the print opens into layers: they spread in depth and the whole print turns a little, so the depth shows */
        const op = t < OPEN ? 0 : spring(t - OPEN, 7, 11), sway = t < OPEN ? 0 : .2 * Math.sin((t - OPEN) * 3.2) * Math.exp(-(t - OPEN) * .3) + .06 * ring(t - MINI[1], 6, 12);
        layers.forEach((l, i) => { l.visible = t >= OPEN; const dz = [0, .7, 1.7, 2.2][i] * op; l.position.set(0, 0, Z + dz); l.scale.setScalar((1 - dz / S.D * .55) * (1 + (i ? .03 : .14) * op)); });
        if (t >= OPEN) { const piv = new T.Vector3(0, 0, Z); layers.forEach((l, i) => { const off = l.position.clone().sub(piv).applyAxisAngle(new T.Vector3(0, 1, 0), sway).applyAxisAngle(new T.Vector3(1, 0, 0), -.05 * op); l.position.copy(piv).add(off); l.rotation.set(-.05 * op, sway, 0); }); }
        U.uLayer.value = -1;
        /* leaves blow out of the print */
        const fx = cl(h.x, 150, 930), fw = cl(h.w, 160, 900);
        leaves.forEach((L, i) => { const a = t - OPEN - L.d * .5, gust = t > MINI[1] ? (t - MINI[1]) * 1.4 : 0; L.m.visible = a > 0; if (a <= 0) return;
          const px = fx + L.side * (fw * .55 + (Math.abs(L.x0 - 540) - 150)) + L.vx * a * (1 + .15 * gust) + 30 * Math.sin(a * 4 + L.r), py = L.y0 + L.vy * a + 140 * a * a - 260 * gust * a, z = L.z0 + L.vz * a;
          L.m.position.copy(S.at(px, py, z)); L.m.rotation.set(L.ax + a * L.sp * .4, a * L.sp, L.r + a * L.sp * .6); L.m.scale.setScalar(L.s * 1.7 * smooth(a, 0, .12)); });
      },
      after(t) {
        const a = (t >= HIT - .01 ? 16 * Math.exp(-(t - HIT + .01) * 11) : 0) + (t >= OPEN ? 6 * Math.exp(-(t - OPEN) * 9) : 0) + (t >= MINI[0] ? 5 * Math.exp(-(t - MINI[0]) * 16) : 0) + (t >= MINI[1] ? 3 * Math.exp(-(t - MINI[1]) * 14) : 0);
        document.getElementById("shake").style.transform = a < .05 ? "none" : `translate(${(a * Math.sin(t * 97)).toFixed(2)}px,${(a * Math.cos(t * 121)).toFixed(2)}px) scale(${(1.004 + a * .0016).toFixed(5)})`;
      },
    };
  },
});
