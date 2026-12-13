/* stained_glass: a stone arch closes around the shot and it turns into a leaded window: the lead lines grow across it, pane by pane
   the picture turns into coloured glass (the person in glass cut along her own shapes, the face painted in fine lines, the room a
   sunburst of rainbow panes in a border of roundels). On the big hit the sun rises behind the window: the glass blazes, light shafts
   fall into the room and coloured light lands on the wall below. A glass banner carries the words. On the second hit glass
   butterflies come loose and fly out. Original work. */
Stage3D.define("stained_glass", {
  duration: 3.7,
  css: "#clip{display:none}",
  fonts: [["Playfair Display", "../../../themes/historical/fonts/files/PlayfairDisplay-Variable.ttf", "400 900"]],
  defaults: { word: "LIGHT IT UP", lead: "#26231F", stone: "#8C8276", banner: "#F1E6C8", sun: "#FFD27A", butterfly1: "#F2B632", butterfly2: "#3FA9D8", butterfly3: "#E2562D" },
  setup(V, M) {
    const T = THREE, { cl, lerp, smooth, ring, spring, hash, prog, outCubic, outBack, inOut } = M, PI = Math.PI;
    const ZG = .5, HIT = 1.70, FLY = 2.62, MINI = [2.16, 3.07];
    const AR = { cx: 540, ys: 590, r: 470, yb: 1650 };        // the window: round arch, springing at ys, bottom at yb (px)
    const col = (c) => new T.Color(c);
    const U = { ftx: { value: null }, mkx: { value: null }, uT: { value: 0 }, uHead: { value: new T.Vector4(540, 1000, 500, 650) }, uSun: { value: new T.Vector3(540, 1800, 0) },
      uLead: { value: col(V.lead) }, uSunC: { value: col(V.sun) }, uFlare: { value: 0 } };

    const CH = `
uniform sampler2D ftx, mkx; uniform float uT, uFlare; uniform vec4 uHead; uniform vec3 uSun, uLead, uSunC;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
vec2 h22(vec2 p){ return vec2(h21(p), h21(p + 19.19)); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
vec2 suv(vec2 p){ return clamp(vec2(p.x/1080., 1. - p.y/1920.), .001, .999); }
vec3 ft(vec2 p){ return texture2D(ftx, suv(p)).rgb; }
float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
float msk(vec2 p){ return texture2D(mkx, clamp(suv(p), .002, .998)).r; }
vec3 hue(float h){ return clamp(abs(mod(h*6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.); }
const vec4 AR = vec4(${AR.cx.toFixed(1)}, ${AR.ys.toFixed(1)}, ${AR.r.toFixed(1)}, ${AR.yb.toFixed(1)});
float archD(vec2 p){ return p.y > AR.y ? max(abs(p.x - AR.x) - AR.z, p.y - AR.w) : max(length(p - AR.xy) - AR.z, p.y - AR.w); }
float faceW(vec2 p){ vec2 d = (p - uHead.xy) / vec2(uHead.z*.56, uHead.w*.6); return 1. - step(.9, length(d)); }
/* glass: colour, lead (0..1), how far the lead line has grown, when the pane turned to glass */
struct G { vec3 c; float lead; float tg; float id; };
G glassAt(vec2 p){
  G g; g.lead = 0.; float d = archD(p), m = smoothstep(.4, .6, msk(p)), t = uT;
  /* border of roundels */
  if (d > -48.) { float s = p.y > AR.y ? (p.x < AR.x ? 4000. - p.y : 4000. + p.y + 2000.) : 2000. + atan(p.x - AR.x, AR.y - p.y) * AR.z;
    float cell = floor(s / 46.), f = fract(s / 46.) - .5, rr = length(vec2(f*46., -d - 24.));
    g.id = 900. + cell; g.c = mod(cell, 2.) < .5 ? vec3(.95, .72, .18) : vec3(.12, .32, .75); if (rr > 15.) g.c = vec3(.75, .12, .14);
    float l = max(smoothstep(4., 1.5, abs(rr - 15.)), max(smoothstep(4., 1.5, abs(-d - 2.)), smoothstep(4., 1.5, abs(-d - 46.))));
    g.lead = l * step(.0, t - .15 - h21(vec2(cell, 3.))*.3); g.tg = .3 + .4*h21(vec2(cell, 7.)); return g; }
  /* the person: panes cut along her own shapes; big panes on the face, painted lines on it */
  if (m > .5) { float fw = faceW(p), cs = mix(54., 200., step(.5, fw)); vec2 q = p / cs, i0 = floor(q); float d1 = 9., d2 = 9.; vec2 b1 = vec2(0.), b2 = vec2(0.);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 c = i0 + vec2(float(i), float(j)), o = c + .15 + .7*h22(c + cs); float dd = length(q - o); if (dd < d1) { d2 = d1; b2 = b1; d1 = dd; b1 = o; } else if (dd < d2) { d2 = dd; b2 = o; } }
    vec2 cp = b1 * cs; vec3 cc = (ft(cp)*2. + ft(cp + vec2(9., 0.)) + ft(cp - vec2(9., 0.)) + ft(cp + vec2(0., 9.)) + ft(cp - vec2(0., 9.))) / 6.;
    vec3 g0 = pow(cc, vec3(1./2.2)); float l = dot(g0, vec3(.299,.587,.114)); g0 = mix(vec3(l), g0, 1.6); g0 = pow(clamp(g0 * 1.08, 0., 1.), vec3(2.2));
    if (fw > .5) { vec3 px = (ft(p)*2. + ft(p + vec2(2., 0.)) + ft(p - vec2(2., 0.)) + ft(p + vec2(0., 2.)) + ft(p - vec2(0., 2.))) / 6.;
      g0 = mix(g0, mix(px, vec3(lum(px)), .25) * 1.08, .75);
      float e = length(vec2(lum(ft(p + vec2(2.5, 0.))) - lum(ft(p - vec2(2.5, 0.))), lum(ft(p + vec2(0., 2.5))) - lum(ft(p - vec2(0., 2.5)))));
      g0 *= 1. - .78 * smoothstep(.035, .1, e) * smoothstep(.5, 1., fw); }
    g.c = g0; g.id = h21(b1 + 3.);
    float ew = (d2 - d1) * cs, grow = clamp((t - .3 - .9*h21(b1 + b2)) * 3., 0., 1.);
    vec2 mid = (b1 + b2) * .5 * cs, ed = normalize(vec2(-(b2 - b1).y, (b2 - b1).x)); float along = abs(dot(p - mid, ed)) / cs;
    g.lead = smoothstep(5., 2.5, ew) * step(along, grow * 1.2);
    float mo = abs(msk(p + vec2(3., 0.)) - msk(p - vec2(3., 0.))) + abs(msk(p + vec2(0., 3.)) - msk(p - vec2(0., 3.)));
    g.lead = max(g.lead, smoothstep(.15, .35, mo) * step(.0, t - .35));
    { vec2 fd = (p - uHead.xy) / vec2(uHead.z*.56, uHead.w*.6); float fl = abs(length(fd) - .9) * uHead.z * .56; g.lead = max(g.lead, smoothstep(5., 2.5, fl) * step(.0, t - .45)); }
    g.tg = .75 + .7*h21(b1) + .25*fw; return g; }
  /* the room: a sunburst of rainbow panes around the head */
  vec2 C = vec2(540., 700.); vec2 v = p - C; float r = length(v), th = atan(v.x, -v.y) / 6.2832 + .5;
  float ri = floor(r / 118.), n = ri < .5 ? 1. : 6. + 6.*ri, ai = floor(th * n + ri*.37), fr = fract(th * n + ri*.37);
  g.id = ri * 37. + ai;
  float hh = fract(ai / n + ri * .13); g.c = ri < .5 ? vec3(1., .86, .45) : hue(hh) * vec3(.9, .85, 1.) * (.75 + .25*h21(vec2(ri, ai)));
  if (mod(ri, 3.) > 1.5) g.c = mix(g.c, vec3(.15, .4, .9), .55);
  float lr = min(fract(r/118.), 1. - fract(r/118.)) * 118., la = min(fr, 1. - fr) / n * 6.2832 * r;
  float sweep = clamp((t - .25) * 1.4 - th*.0 - ri*.06, 0., 1.);
  g.lead = max(smoothstep(4.5, 2., lr) * step(th, sweep * 1.05), ri > .5 ? smoothstep(4.5, 2., la) * step(r - ri*118., sweep*1.3 * 118.) : 0.);
  g.tg = .55 + .6*h21(vec2(ri, ai)) + .02*ri; return g;
}
/* the glass as seen: lit from behind, with seeds and streaks; lead raised and shiny */
vec3 window(vec2 p, out float leadOut){
  G g = glassAt(p); float t = uT, k = smoothstep(g.tg - .08, g.tg + .08, t);
  vec3 photo = ft(p);
  float n = vn(p*.012 + g.id*3.)*.6 + vn(p*.05)*.25 + vn(vec2(p.x*.4, p.y*.02))*.15;
  float sg = exp(-pow(length(p - uSun.xy)/520., 2.)) * uSun.z, back = mix(.5, 1.12, smoothstep(HITD - .1, HITD + .3, t)) + 1.5*sg + .35*uFlare;
  vec3 gl = g.c * (.82 + .3*n) * back; gl += uSunC * .45 * uSun.z * exp(-pow(length(p - uSun.xy)/300., 2.));
  vec3 c = mix(photo, gl, k);
  float L = g.lead; leadOut = L;
  vec3 lc = uLead * (.7 + .6*vn(p*.2)) + vec3(.25) * pow(vn(p*.06 + 4.), 3.);
  lc += uSunC * .4 * sg * (.5 + .5*n);              /* the light bleeds over the lead near the sun */
  return mix(c, lc, L);
}`.replace("HITD", HIT.toFixed(2)).replace("HITD", HIT.toFixed(2));

    const GV = `varying vec2 vQ; void main(){ vQ = vec2(uv.x*1080., (1.-uv.y)*1920.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
    const GF = CH + `
varying vec2 vQ;
vec4 done(vec3 c, float a){ c = max(c, 0.); c = c / (1. + .12*c); c = mix(c*12.92, 1.055*pow(c, vec3(1./2.4)) - .055, step(.0031308, c)); return vec4(c*a, a); }
void main(){ float L; vec3 c = window(vQ, L); gl_FragColor = done(c, 1.); }`;
    /* light shafts: additive, coloured by the glass they came through */
    const RF = CH + `
varying vec2 vQ;
void main(){ vec2 p = vQ, s = uSun.xy; float a = 0.; vec3 acc = vec3(0.);
  for (int i = 0; i < 10; i++) { float k = float(i) / 10.; vec2 q = mix(p, s, k * .55); if (archD(q) < -50.) { float L; vec3 c = window(q, L); acc += c * (1. - L); a += 1.; } }
  acc /= 10.; float ang = atan(p.x - s.x, p.y - s.y), rays = .5 + .5*sin(ang*17. + sin(ang*5.)*2.); rays = .25 + pow(rays, 2.);
  float fall = smoothstep(80., 500., length(p - s)) * smoothstep(2400., 700., length(p - s));
  vec3 c = acc * rays * fall * .9 * uSun.z * smoothstep(${AR.yb.toFixed(1)} + 260., ${AR.yb.toFixed(1)} - 400., p.y);
  c = c / (1. + c); c = pow(c, vec3(1./2.2)); gl_FragColor = vec4(c, 0.); }`;

    /* ---------- stone: ashlar blocks with an arched opening, a moulding round it, a sill ---------- */
    function stoneTex(bump) {
      return Stage3D.canvasTex(1024, 1024, (x, w) => { x.fillStyle = bump ? "#808080" : V.stone; x.fillRect(0, 0, w, w); const rows = 8;
        for (let j = 0; j < rows; j++) { const off = (j % 2) * .5, nb = 3; for (let i = -1; i <= nb; i++) { const x0 = (i + off) * w / nb, y0 = j * w / rows, bw = w / nb, bh = w / rows, v = hash(i + 9, j);
            x.fillStyle = bump ? `rgb(${150 + 40 * v | 0},${150 + 40 * v | 0},${150 + 40 * v | 0})` : new T.Color(V.stone).offsetHSL(0, (v - .5) * .04, (v - .5) * .12).getStyle(); x.fillRect(x0 + 5, y0 + 5, bw - 10, bh - 10);
            for (let k = 0; k < 120; k++) { x.fillStyle = `rgba(${hash(k, i + j) > .5 ? "255,255,255" : "0,0,0"},${.08 * hash(k, j + 2)})`; x.beginPath(); x.arc(x0 + bw * hash(k, i * 3 + j), y0 + bh * hash(k + 7, i + j * 5), 1 + 6 * hash(k, 9) ** 2, 0, 7); x.fill(); } } }
        x.fillStyle = bump ? "#2a2a2a" : "rgba(40,34,28,.85)"; for (let j = 0; j <= rows; j++) x.fillRect(0, j * w / rows - 5, w, 10); }, !bump);
    }
    const archPath = (P, cx, ys, r, yb, sx = 1) => { P.moveTo(cx - r, yb); P.lineTo(cx - r, ys); P.absarc(cx, ys, r, PI, 0, true); P.lineTo(cx + r, yb); P.lineTo(cx - r, yb); };
    const toW = (k) => (px, py) => [(px - 540) / 100 * k, (960 - py) / 100 * k];

    /* ---------- butterflies with glass wings ---------- */
    function wingTex(c1) {
      const t = Stage3D.canvasTex(256, 256, (x, w) => { x.clearRect(0, 0, w, w); const shape = () => { x.beginPath(); x.moveTo(8, 128); x.bezierCurveTo(40, 10, 220, -10, 240, 60); x.bezierCurveTo(250, 110, 150, 128, 120, 128); x.bezierCurveTo(200, 140, 230, 230, 170, 246); x.bezierCurveTo(110, 256, 40, 200, 8, 128); x.closePath(); };
        shape(); x.fillStyle = c1; x.fill(); x.save(); shape(); x.clip();
        for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(255,255,255,${.12 + .25 * hash(i, 4)})`; x.beginPath(); x.arc(40 + 190 * hash(i, 1), 30 + 200 * hash(i, 2), 18 + 30 * hash(i, 3), 0, 7); x.fill(); }
        x.strokeStyle = V.lead; x.lineWidth = 7; for (const [a, b] of [[[8, 128], [230, 50]], [[8, 128], [200, 110]], [[8, 128], [175, 235]], [[8, 128], [110, 240]], [[120, 70], [150, 125]], [[90, 175], [150, 200]]]) { x.beginPath(); x.moveTo(...a); x.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 12, ...b); x.stroke(); }
        x.restore(); shape(); x.lineWidth = 9; x.strokeStyle = V.lead; x.stroke(); });
      return t;
    }

    let glass, rays, stone, sill, banner, bars = [], flies = [], bannerMode = 0;
    function bannerTex() {
      return Stage3D.canvasTex(1800, 300, (x, w, h) => { x.fillStyle = V.banner; x.fillRect(0, 0, w, h);
        for (let i = 0; i < 2500; i++) { x.fillStyle = `rgba(${hash(i, 1) > .5 ? "255,250,235" : "150,120,80"},${.08 * hash(i, 2)})`; x.beginPath(); x.arc(w * hash(i, 3), h * hash(i, 4), 2 + 10 * hash(i, 5), 0, 7); x.fill(); }
        x.strokeStyle = V.lead; x.lineWidth = 22; x.strokeRect(11, 11, w - 22, h - 22);
        const s = String(V.word).toUpperCase(); x.font = `800 100px "Playfair Display"`; const tw = x.measureText(s).width / 100, cap = Math.min(200, (w - 120) / tw * .708);
        x.font = `800 ${cap / .708}px "Playfair Display"`; x.fillStyle = "#1d1813"; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillText(s, w / 2, h / 2 + cap / 2); });
    }

    return {
      fov: 40, wallShadow: 0, personCasts: false, light: [-6, 10, 15], lightPower: 2.0, shadowBlur: 5, shadowArea: 12, fill: .3, envIntensity: .7,
      samples: (t) => ((t > HIT - .05 && t < HIT + .25) || t > FLY - .02 ? 3 : 2), shutter: .5,
      build(S) {
        U.ftx.value = S.footage.tex; U.mkx.value = S.mask;
        const k = S.sizeAt(ZG), W = 10.8 * k, H = 19.2 * k;
        glass = new T.Mesh(new T.PlaneGeometry(W * 1.02, H * 1.02), new T.ShaderMaterial({ vertexShader: GV, fragmentShader: GF, uniforms: U, toneMapped: false }));
        glass.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = (v - .5) * 1.02 + .5; }); glass.position.z = ZG; S.scene.add(glass);
        const kr = S.sizeAt(ZG + 3); rays = new T.Mesh(new T.PlaneGeometry(10.8 * kr, 19.2 * kr), new T.ShaderMaterial({ vertexShader: GV, fragmentShader: RF, uniforms: U, transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false }));
        rays.position.z = ZG + 3; rays.renderOrder = 20; S.scene.add(rays);
        /* the stone wall with its arch, built in px around the glass plane */
        const ks = S.sizeAt(ZG + .9), w = toW(ks), sh = new T.Shape(), [x0, y0] = w(-700, -900), [x1, y1] = w(1780, 2900);
        sh.moveTo(x0, y1); sh.lineTo(x1, y1); sh.lineTo(x1, y0); sh.lineTo(x0, y0); sh.lineTo(x0, y1);
        const hole = new T.Path(); const [cx, ys] = w(AR.cx, AR.ys), [, yb] = w(0, AR.yb), r = AR.r / 100 * ks; hole.moveTo(cx - r, yb); hole.lineTo(cx + r, yb); hole.lineTo(cx + r, ys); hole.absarc(cx, ys, r, 0, PI, false); hole.lineTo(cx - r, yb); sh.holes.push(hole);
        const st = stoneTex(false), sb = stoneTex(true); for (const tx of [st, sb]) { tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(.17, .17); }
        const sm = new T.MeshStandardMaterial({ map: st, bumpMap: sb, bumpScale: 3, roughness: .9 });
        /* coloured light from the window lands on the wall under it */
        sm.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec4 vClip;").replace("#include <project_vertex>", "#include <project_vertex>\nvClip = gl_Position;");
          s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vClip;\n" + CH).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
{ vec2 p = (vClip.xy / vClip.w * .5 + .5) * vec2(1080., 1920.); p.y = 1920. - p.y;
  if (p.y > AR.w - 10. && uSun.z > .01) { float L; vec2 q = vec2(AR.x + (p.x - AR.x) * .9, AR.w - 60. - (p.y - AR.w) * 2.2); q.x = clamp(q.x, AR.x - AR.z + 60., AR.x + AR.z - 60.);
    vec3 c = vec3(0.); for (int i = 0; i < 6; i++) { vec2 o = vec2(float(i) - 2.5, mod(float(i), 2.) - .5) * vec2(55., 90.); c += window(clamp(q + o, vec2(AR.x - AR.z + 60., 300.), vec2(AR.x + AR.z - 60., AR.w - 60.)), L) * (1. - L); } c /= 6.; float f = smoothstep(AR.w + 320., AR.w, p.y) * smoothstep(AR.z + 120., AR.z - 80., abs(p.x - AR.x));
    totalEmissiveRadiance += c * f * 1.2 * uSun.z * diffuseColor.rgb * 2.; }
  float glow = exp(-pow(archD(p) / 60., 2.)) * step(0., archD(p)); totalEmissiveRadiance += uSunC * glow * .25 * uSun.z * diffuseColor.rgb; }`); };
        stone = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .55, bevelEnabled: true, bevelThickness: .18, bevelSize: .18, bevelSegments: 4, curveSegments: 48 }), sm);
        stone.position.z = ZG + .2; stone.castShadow = stone.receiveShadow = true; S.scene.add(stone);
        /* moulding round the arch */
        const mo = new T.Shape(); const ro = r + .38 * ks; mo.moveTo(cx - ro, yb); mo.lineTo(cx - ro, ys); mo.absarc(cx, ys, ro, PI, 0, true); mo.lineTo(cx + ro, yb); mo.lineTo(cx + r, yb); mo.lineTo(cx + r, ys); mo.absarc(cx, ys, r, 0, PI, false); mo.lineTo(cx - r, yb); mo.lineTo(cx - ro, yb);
        const mould = new T.Mesh(new T.ExtrudeGeometry(mo, { depth: .25, bevelEnabled: true, bevelThickness: .14, bevelSize: .1, bevelSegments: 5, curveSegments: 64 }), new T.MeshStandardMaterial({ map: st, color: "#d8d0c4", roughness: .8 }));
        mould.position.z = ZG + .2 + .55 + .1; mould.castShadow = true; S.scene.add(mould); stone.userData.mould = mould;
        /* the sill */
        sill = new T.Mesh(Stage3D.roundedBox(2 * r + 1.4 * ks, .55 * ks, 1.6, .08, 3), new T.MeshStandardMaterial({ map: st, color: "#cfc6b8", roughness: .85 })); sill.position.set(cx, yb - .3 * ks, ZG + .9); sill.castShadow = sill.receiveShadow = true; S.scene.add(sill); stone.userData.sill = sill;
        /* iron saddle bars across the glass */
        const iron = new T.MeshStandardMaterial({ color: "#2b2a28", metalness: .6, roughness: .5 });
        for (const py of [1470, 1575]) { const b = new T.Mesh(new T.CylinderGeometry(.045, .045, 2 * r + .2, 10), iron); b.rotation.z = PI / 2; const [bx, by] = toW(S.sizeAt(ZG + .12))(540, py); b.position.set(bx, by, ZG + .12); b.castShadow = true; S.scene.add(b); bars.push(b); }
        /* the banner: a thick glass pane with a lead edge, in front of the top of the window */
        banner = new T.Group(); const bm = new T.MeshStandardMaterial({ map: bannerTex(), roughness: .35, emissive: "#ffffff", emissiveIntensity: .35 }); bm.emissiveMap = bm.map;
        const bp = new T.Mesh(Stage3D.roundedBox(9.1, 1.6, .12, .05, 2), new T.MeshStandardMaterial({ color: V.lead, metalness: .5, roughness: .4 })); bp.castShadow = true; banner.add(bp);
        const bf = new T.Mesh(new T.PlaneGeometry(9, 1.5), bm); bf.position.z = .065; banner.add(bf); S.scene.add(banner);
        /* butterflies */
        const R = M.rng(23), cols = [V.butterfly1, V.butterfly2, V.butterfly3], wt = cols.map(wingTex);
        const wg = new T.PlaneGeometry(1, 1); wg.translate(.5, 0, 0);
        for (let i = 0; i < 18; i++) { const g = new T.Group(), c = i % 3, mat = new T.MeshStandardMaterial({ map: wt[c], emissive: "#ffffff", emissiveMap: wt[c], emissiveIntensity: .45, transparent: true, alphaTest: .4, side: T.DoubleSide, roughness: .2, metalness: .1 });
          const L = new T.Mesh(wg, mat), Rw = new T.Mesh(wg, mat); L.scale.x = -1; L.castShadow = Rw.castShadow = true; g.add(L, Rw);
          const body = new T.Mesh(new T.CapsuleGeometry(.05, .55, 4, 8), new T.MeshStandardMaterial({ color: "#1c1a18", roughness: .5 })); g.add(body); g.visible = false; S.scene.add(g);
          const left = i % 2 === 0, sx = left ? 110 + R() * 190 : 780 + R() * 190, sy = 640 + R() * 900;
          flies.push({ g, L, R: Rw, sx, sy, vx: (left ? -1 : 1) * (60 + R() * 220), vy: -60 + R() * 120, vz: 1.5 + R() * 4, d: R() * .55, s: 1.1 + R() * .9, ph: R() * 6.28, f: 13 + R() * 6 }); }
      },
      update(t, S) {
        const h = S.head; U.uT.value = t; U.uHead.value.set(cl(h.x, 150, 930), cl(h.y, 300, 1600), cl(h.w, 160, 900), cl(h.h, 200, 1100));
        /* the sun rises behind the window: below it until the hit, then up behind the head */
        const su = smooth(t, HIT - .15, 2.3), sy = lerp(1900, 640, outCubic(prog(t, HIT - .25, 2.4)));
        U.uSun.value.set(540, sy, su * (1 + .5 * Math.exp(-Math.max(0, t - HIT) * 6) * (t > HIT ? 1 : 0)));
        U.uFlare.value = Math.exp(-Math.abs(t - MINI[0]) * 10) + Math.exp(-Math.abs(t - MINI[1]) * 10) * .8;
        rays.visible = t > HIT - .2;
        /* the stone closes in from a wider view at the start */
        const sc = lerp(1.55, 1, outCubic(prog(t, 0, .7))) + .004 * Math.sin(t * 1.3), cyw = 0;
        for (const o of [stone, stone.userData.mould, stone.userData.sill]) { o.scale.set(sc, sc, 1); }
        stone.userData.sill.position.x = 0; const [, yb] = toW(S.sizeAt(ZG + .9))(0, AR.yb); stone.userData.sill.position.y = (yb - .3 * S.sizeAt(ZG + .9)) * sc;
        bars.forEach((b, i) => { b.visible = t > .9 + i * .1; b.scale.y = smooth(t, .9 + i * .1, 1.2 + i * .1); });
        /* the banner: above the head when there is room, else under the chin; it swings in on the hit */
        const top = cl(h.top, 150, 1500), chin = cl(h.y + .5 * cl(h.h, 200, 1100), 400, 1800), bw = 900, bh = 150;
        const by = top - 232 >= 110 ? 232 + bh / 2 : cl(chin + 10 + bh / 2, 700, 1500 - bh / 2 + 10);
        const bu = prog(t, HIT - .28, HIT), zb = ZG + 2.2, kb = S.sizeAt(zb), sw = t < HIT ? (1 - bu) * 1.6 : ring(t - HIT, 6, 14) * .18 + ring(t - MINI[0], 8, 20) * .05;
        banner.visible = t > HIT - .3; banner.position.copy(S.at(515, by, zb)); banner.scale.setScalar(kb * bw / 900); banner.rotation.set(sw, 0, .01 * Math.sin(t * 2));
        /* butterflies come loose from the glass and fly out, flapping */
        const hx = cl(h.x, 150, 930), hw = cl(h.w, 160, 900);
        flies.forEach((F, i) => { const a = t - FLY - F.d; F.g.visible = a > 0; if (a <= 0) return;
          const sx0 = F.vx < 0 ? Math.min(F.sx, hx - .62 * hw - 40) : Math.max(F.sx, hx + .62 * hw + 40);
          const px = sx0 + F.vx * a + 40 * Math.sin(a * 3 + F.ph), py = F.sy + F.vy * a + 60 * Math.sin(a * 2.3 + F.ph), z = ZG + .3 + F.vz * a + .3 * Math.sin(a * 5 + F.ph);
          F.g.position.copy(S.at(px, py, z)); F.g.scale.setScalar(F.s * S.sizeAt(z) * .9 * smooth(a, 0, .15));
          const fl = Math.sin(a * F.f + F.ph) * 1.0 + .25; F.R.rotation.y = -fl; F.L.rotation.y = fl; F.g.rotation.set(-.4 + .2 * Math.sin(a * 2 + F.ph), .4 * Math.sin(a + F.ph), (F.vx > 0 ? -1 : 1) * .5 + .15 * Math.sin(a * 3)); });
      },
      after(t) {
        const a = (t >= HIT - .02 ? 11 * Math.exp(-(t - HIT + .02) * 10) : 0) + (t >= FLY ? 5 * Math.exp(-(t - FLY) * 9) : 0) + (t >= MINI[0] ? 3 * Math.exp(-(t - MINI[0]) * 14) : 0) + (t >= MINI[1] ? 3 * Math.exp(-(t - MINI[1]) * 14) : 0);
        document.getElementById("shake").style.transform = a < .05 ? "none" : `translate(${(a * Math.sin(t * 97)).toFixed(2)}px,${(a * Math.cos(t * 121)).toFixed(2)}px) scale(${(1.004 + a * .0016).toFixed(5)})`;
      },
    };
  },
});
