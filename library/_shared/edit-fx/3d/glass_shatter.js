/* glass_shatter: a thick glass sign with an enamel word hangs on steel cables in front of the person. It cracks three times,
   bursts into hundreds of real shards that hang in a ring around the face, then time runs backwards and the pieces fly home
   into the sign, now whole again behind the person, above the head. The glass shows the shot through it (refraction).
   Original work. */
Stage3D.define("glass_shatter", {
  duration: 3.7,
  fonts: [["Archivo", "../../../themes/editorial/fonts/files/Archivo-Variable.ttf", "100 900"]],
  defaults: { line1: "NO", line2: "LIMITS", color: "#C20E1A" },
  setup(V, M) {
    const T = THREE, { canvasTex } = Stage3D, v3 = (x, y, z) => new T.Vector3(x, y, z);
    const { smooth, ring, hash, lerp, cl, prog, outExpo } = M;

    /* ---------- timing (seconds) and sizes ---------- */
    const TAPS = [.77, 1.15, 1.5];                              // three cracks before the burst
    const T0 = 1.682, T1 = 2.62, T2 = 2.88;                     // burst, time reverses, plate whole again
    const PW = 10.2, PH = 5.7, TH = .23, RAD = .42;             // plate size (units)
    const IMP = { x: 2.9, y: 1.75 };                            // where the glass breaks: upper right of the plate (plate units)

    /* ---------- the person, from this frame's face ---------- */
    /* face keep-out (px). The signs only follow the face loosely (25 %), so the detector's jitter does not shake them. */
    const who = (S) => {
      const h = S.head, w = cl(h.w, 160, 900), fx = cl(h.x, 150, 930), fy = cl(h.y, 300, 1500);
      const hair = 490 + .25 * (fy - 1.08 * w - 490), chin = 1400 + .25 * (fy + .69 * w - 1400);
      return { x: fx, y: fy, rx: .52 * w, ry: .69 * w, fs: cl(w / 524, .6, 1.3), hair, chin };
    };
    /* where the sign stands before (in front, its words end above y 1500) and after (behind, above the hair) */
    const frontAt = (P) => { const k = 1.13, Hs = PH * .78 * 100 * k; return [530, Math.min(P.chin + .38 * Hs, 1500 - .3 * Hs)]; };
    const backAt = (P, S) => { const Hb = cl(315 + Math.max(0, P.hair - 560) * .7, 315, 446), kb = S.D / (S.D + 2.3), cy = cl(P.hair - 10 - .3 * Hb, 240 + .395 * Hb, 1500 - .3 * Hb); return { y: cy, s: Hb / (PH * 100 * kb) }; };

    /* ---------- shaders ---------- */
    const U = { ft: { value: null }, pl: { value: null }, pr: { value: null }, en: { value: null }, col: { value: new T.Color(V.color) }, rot: { value: 0 }, imp: { value: new T.Vector2(IMP.x, IMP.y) },
      crush: { value: 0 }, grow: { value: 0 }, heal: { value: -9 }, flash: { value: 0 }, refl: { value: 1 }, smp: { value: new T.Vector2(0, 1) }, gl: { value: 0 } };
    const VERT = `attribute float aK, aB; attribute vec2 aP; varying vec3 vN, vW; varying float vK, vB; varying vec2 vP; varying float vZ;
void main(){ vZ=position.z; vK=aK; vP=aP; vB=aB; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
    const COMMON = `uniform sampler2D ft, pl, pr, en; uniform vec3 col; uniform float rot, crush, flash, gl; uniform vec2 imp, smp;
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
vec3 envAt(vec3 d){ vec2 u=vec2(atan(d.x,d.z)/6.28318+.5+rot, asin(clamp(d.y,-1.,1.))/3.14159+.5); vec3 c=textureLod(en,vec2(fract(u.x),u.y),0.).rgb; return c*(1.+5.*pow(c.g,5.)); }
vec3 bg(vec2 u,float z){ u=clamp(u,.002,.998); return z>0. ? textureLod(ft,u,0.).rgb : textureLod(pl,u,0.).rgb; }
vec4 done(vec3 c,float a){ c=clamp(c,0.,1.); c=mix(c*12.92, 1.055*pow(c,vec3(1./2.4))-.055, step(.0031308,c)); float d=(h2(gl_FragCoord.xy*.731+smp.x*17.3)-.5)*smp.y/255.; return a<.004?vec4(0.):vec4(c*a+d,a+d*.5); }   /* dither: the canvas adds the sub-samples in 8 bit */
`;
    const UVP = `vec2(vP.x/${PW.toFixed(2)}+.5, vP.y/${PH.toFixed(2)}+.5)`;
    const FRAG = COMMON + `uniform float uPass, alpha, seed, whole; varying vec3 vN, vW; varying float vK, vB, vZ; varying vec2 vP;
uniform float refl;
const vec3 KEY=vec3(-.36,.72,.6);
vec3 paint(vec3 under,vec3 n,out float cover){ vec3 m=texture2D(pr,${UVP}).rgb; float l=.62+.42*max(0.,dot(n,KEY)), g=.96+.08*ns(vP*9.);
  vec3 c=mix(under,mix(under,vec3(.86,.9,.9)*l*1.1,.62),m.b); c=mix(c,vec3(.93,.94,.93)*l*1.12,m.g); c=mix(c,col*l*g*1.18,m.r); cover=max(m.r,max(m.g,m.b*.6)); return c; }
void main(){
  vec3 N=normalize(vN), E=normalize(cameraPosition-vW); if(dot(N,E)<0.) N=-N; float nv=clamp(dot(N,E),0.,1.), z=vW.z; vec2 uv=gl_FragCoord.xy/vec2(1080.,1920.);
  vec3 tint=vec3(.885,.965,.925), c; float a=1.;
  if(vK<.25){                                                       /* the flat faces */
    if(uPass<.5){                                                   /* far face: what you see through the glass, and the enamel on it */
      vec2 w=(vec2(h2(vec2(seed,1.)),h2(vec2(seed,2.)))-.5)*.03*(1.-whole);
      vec2 q=uv-N.xy*vec2(.034,.019)+w*vec2(1.,.56); float s=.0011;
      c=(bg(q,z)*2.+bg(q+vec2(s,0.),z)+bg(q-vec2(0.,s),z))*.25; c*=tint*mix(1.,.86,pow(1.-nv,2.)); float cv=0.;
      if(vB>.5) c=paint(c,N,cv); a=mix(alpha,1.,cv);
    } else {                                                        /* near face: reflections */
      float cv=0.; c=vec3(0.); float smud=.82+.36*ns(vP*1.7)*ns(vP*vec2(5.,2.3)+7.), F=.085+.9*pow(1.-nv,4.2);
      vec3 R=reflect(-E,N), ref=(envAt(R)*.72+envAt(normalize(R+vec3(.016,-.012,0.)))*tint*.34)*F*smud*refl;
      if(vB>.5) c=paint(vec3(0.),N,cv)*.9;
      float fr=crush*smoothstep(.62,.05,length(vP-imp)+.35*(ns(vP*14.)-.5))*(.55+.45*ns(vP*38.));
      c=c*cv+ref; float la=clamp(max(ref.r,ref.g),0.,1.); a=cv+(1.-cv)*la; c/=max(a,.001); c=mix(c,vec3(.93,.97,.96),fr); a+=(1.-a)*fr;
    }
  } else {                                                          /* bevel, broken wall, polished rim */
    float pol=step(1.5,vK), bev=1.-step(.75,vK); vec3 n=N;
    float ed=abs(vZ)/${(TH / 2).toFixed(3)};                                          /* 0 in the middle of the wall, 1 at its edge */
    if(bev<.5){ float q=dot(vP,vec2(1.,.83)), w=ns(vec2(q*5.+vZ*9.,q*2.-vZ*6.+seed)), w2=ns(vec2(q*16.+vZ*22.,seed)); n=normalize(N+mix(.75,.12,pol)*vec3(w-.5,.7*(w2-.5),(vZ*3.+w-.5)*.6)); }
    vec3 R=reflect(-E,n), r=envAt(R), th=bg(uv+n.xy*vec2(.13,.073),z), g=mix(vec3(.36,.66,.55),vec3(.22,.52,.41),pol);
    float F=.06+.9*pow(1.-clamp(dot(n,E),0.,1.),3.), sp=pow(max(0.,dot(n,normalize(KEY+E))),60.);
    c=th*g*mix(.48,1.,ed*ed)+g*.07+r*F*1.25+sp*(1.4+gl); a=mix(.8,.93,pol);
    if(bev>.5){ c=th*mix(tint,g,.5)+g*.05+r*(.16+F)*1.1+sp*(2.6+3.*gl); a=.93; }
    if(uPass<.5) c=mix(c,c*vec3(.82,1.,.92),.6);
  }
  c+=flash*vec3(.5,.52,.5); gl_FragColor=done(c,a);
}`;
    /* crack lines inside the whole plate */
    const CV = `attribute float aR, aH, aS; varying float vR, vH, vS; varying vec3 vN, vW; varying vec2 vP;
void main(){ vR=aR; vH=aH; vS=aS; vP=position.xy; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
    const CF = COMMON + `uniform float grow, heal; varying float vR, vH, vS; varying vec3 vN, vW; varying vec2 vP;
void main(){ if(vR>grow) discard; float hd=vR-heal, on=step(-5.,heal); if(on>.5 && hd<-.9) discard; vec3 N=normalize(vN), E=normalize(cameraPosition-vW); if(dot(N,E)<0.) N=-N;
  float n=ns(vP*vec2(31.,27.)), n2=ns(vP*6.+vH*9.); float e=envAt(reflect(-E,normalize(N+.5*vec3(n-.5,n2-.5,0.)))).g;
  float tip=exp(-(grow-vR)*2.2)*step(grow,11.), wv=on*exp(-hd*hd*5.), fade=mix(1.,smoothstep(-.9,-.1,hd),on);
  float a=vS>.5 ? (.42+.58*n)*(.35+.65*n2) : (.05+.30*n2*n+.45*smoothstep(.5,1.6,e)); a*=fade*(vH>1.?.55:1.); vec3 c=mix(vec3(.80,.90,.87),vec3(1.),clamp(e*.6+n*.5,0.,1.));
  a=clamp(a+tip*.5+wv*1.1,0.,1.); c=mix(c,vec3(1.,.985,.93),clamp(wv+tip,0.,1.)); gl_FragColor=done(c,a); }`;
    const glass = (pass, seed, whole) => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, uPass: { value: pass }, alpha: { value: .88 }, seed: { value: seed }, whole: { value: whole } },
      side: pass ? T.FrontSide : T.BackSide, transparent: true, premultipliedAlpha: true, depthWrite: true, toneMapped: false });
    /* like real glass: the clear parts let the light through, edges and enamel throw a shadow */
    const depthMat = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
    depthMat.onBeforeCompile = (s) => { s.uniforms.pr = U.pr; s.vertexShader = "attribute vec2 aP; attribute float aK; varying vec2 vP; varying float vK2;\n" + s.vertexShader.replace("void main() {", "void main() { vP=aP; vK2=aK;");
      s.fragmentShader = "uniform sampler2D pr; varying vec2 vP; varying float vK2;\n" + s.fragmentShader.replace("void main() {", `void main() { vec3 m=texture2D(pr,${UVP}).rgb; if(vK2<.25 && max(m.r,m.g)<.5) discard;`); };

    /* ---------- geometry: a flat piece with thickness and small bevels ---------- */
    function piece(poly, kinds, cx, cy, bev) {
      const n = poly.length, P = [], N = [], K = [], Q = [], B = [], h = TH / 2; let area = 0, per = 0; for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; area += (a[0] * b[1] - b[0] * a[1]) / 2; }
      const en = poly.map((a, i) => { const b = poly[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; per += l; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
      const bv = Math.min(bev, area / per * .5), ins = poly.map((p, i) => { const u = en[(i + n - 1) % n], v = en[i], d = Math.max(.35, 1 + u[0] * v[0] + u[1] * v[1]); return [p[0] - (u[0] + v[0]) / d * bv, p[1] - (u[1] + v[1]) / d * bv]; });
      const put = (p, z, nx, ny, nz, k) => { P.push(p[0] - cx, p[1] - cy, z); N.push(nx, ny, nz); K.push(k); Q.push(p[0], p[1]); B.push(z < 0 ? 1 : 0); };
      for (const [a, b, c] of T.ShapeUtils.triangulateShape(ins.map((p) => new T.Vector2(p[0], p[1])), [])) { for (const i of [a, b, c]) put(ins[i], h, 0, 0, 1, 0); for (const i of [a, c, b]) put(ins[i], -h, 0, 0, -1, 0); }
      const r2 = Math.SQRT1_2, quad = (a, za, b, zb, c, zc, d, zd, m, k) => { for (const [p, z] of [[a, za], [b, zb], [c, zc], [a, za], [c, zc], [d, zd]]) put(p, z, m[0], m[1], m[2], k); };
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, e = en[i], z = h - bv;
        quad(poly[i], -z, poly[j], -z, poly[j], z, poly[i], z, [e[0], e[1], 0], kinds[i] < 0 ? 2 : 1);
        quad(poly[i], z, poly[j], z, ins[j], h, ins[i], h, [e[0] * r2, e[1] * r2, r2], .5); quad(ins[i], -h, ins[j], -h, poly[j], -z, poly[i], -z, [e[0] * r2, e[1] * r2, -r2], .5); }
      const g = new T.BufferGeometry(), at = (nm, a, s) => g.setAttribute(nm, new T.Float32BufferAttribute(a, s)); at("position", P, 3); at("normal", N, 3); at("aK", K, 1); at("aP", Q, 2); at("aB", B, 1);
      g.addGroup(0, P.length / 3, 0); g.addGroup(0, P.length / 3, 1); g.computeBoundingSphere(); return { g, area };
    }
    const outline = (w, h, r, s) => { const o = []; for (const [x, y, a] of [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]]) for (let i = 0; i <= s; i++) { const q = (a + (90 * i) / s) * Math.PI / 180; o.push([x * (w / 2 - r) + Math.cos(q) * r, y * (h / 2 - r) + Math.sin(q) * r]); } return o; };
    /* cells around the impact point: long daggers outside, small ones inside */
    function cells(ix, iy) {
      const R = M.rng(11), seeds = [[ix + .04, iy - .03]], rays = [...Array(27)].map((_, i) => ((i + (R() - .5) * .5) / 27) * 6.2832), zig = rays.map((_, i) => (i % 2 ? 1.1 : .9) * (1 + (R() - .5) * .16));
      const add = (a, q) => { const x = ix + Math.cos(a) * q, y = iy + Math.sin(a) * q; if (Math.abs(x) < PW / 2 + .5 && Math.abs(y) < PH / 2 + .5) seeds.push([x, y]); };
      for (let i = 0; i < 10; i++) add((i + R() * .5) * .62832, .19 + R() * .07);
      [.46, 1.0, 2.15].forEach((r, k) => rays.forEach((a, i) => add(a + (R() - .5) * .05, r * (k % 2 ? zig[i] : 2 - zig[i]) * (1 + (R() - .5) * .14))));
      [4.3, 7.0].forEach((r, k) => rays.forEach((a, i) => { const n = (rays[(i + 1) % 27] - a + 6.2832) % 6.2832; for (const u of [.02, .5]) add(a + n * (u + (R() - .5) * .12), r * (u > .3 ? 1.12 : .9) * (1 + (R() - .5) * .14)); }));
      const out = [], edges = [], rim = outline(PW, PH, RAD, 6);
      seeds.forEach((s, i) => { let p = rim.map((q) => ({ x: q[0], y: q[1], k: -1 }));
        seeds.forEach((o, j) => { if (j === i || !p.length) return; const nx = o[0] - s[0], ny = o[1] - s[1], c = (o[0] ** 2 + o[1] ** 2 - s[0] ** 2 - s[1] ** 2) / 2, d = p.map((q) => q.x * nx + q.y * ny - c); if (d.every((v) => v <= 0)) return; const r = [];
          for (let a = 0; a < p.length; a++) { const b = (a + 1) % p.length, A = p[a], B = p[b], X = () => { const u = d[a] / (d[a] - d[b]); return [A.x + (B.x - A.x) * u, A.y + (B.y - A.y) * u]; };
            if (d[a] <= 0) { r.push(A); if (d[b] > 0) { const q = X(); r.push({ x: q[0], y: q[1], k: j }); } } else if (d[b] <= 0) { const q = X(); r.push({ x: q[0], y: q[1], k: A.k }); } } p = r; });
        if (p.length < 3) return; let ar = 0; p.forEach((A, a) => { const B = p[(a + 1) % p.length]; ar += (A.x * B.y - B.x * A.y) / 2; }); const PS = [p];
        /* big cells split from the corner nearest the impact to the far one: long pointed shards */
        if (ar > .28 && M.hash(i, 77) < .85) { const ds = p.map((q) => Math.hypot(q.x - ix, q.y - iy)), a = ds.indexOf(Math.min(...ds)), n = p.length; let best = -1, bs = 0; for (let g = 2; g <= n - 2; g++) { const b = (a + g) % n, l = Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y) * (1 - .25 * Math.abs(g - n / 2) / n); if (l > bs) { bs = l; best = b; } }
          if (best >= 0) { const cut = (u, v) => { const o = []; for (let q = u; q !== v; q = (q + 1) % n) o.push(p[q]); o.push({ ...p[v], k: 1e4 + i }); return o; }; PS.length = 0; PS.push(cut(a, best), cut(best, a)); edges.push([0, .33, .66, 1].map((u) => [p[a].x + (p[best].x - p[a].x) * u, p[a].y + (p[best].y - p[a].y) * u])); } }
        for (const p of PS) { const poly = [], kinds = [];
          p.forEach((A, a) => { const B = p[(a + 1) % p.length], l = Math.hypot(B.x - A.x, B.y - A.y); if (l < 1e-4) return; if (A.k < 0 || A.k >= 1e4) { poly.push([A.x, A.y]); kinds.push(A.k < 0 ? -1 : 1); return; }
            /* a gentle wobble, the same for both neighbours */
            const lo = Math.min(i, A.k), hi = Math.max(i, A.k), fw = i === lo, nx = seeds[hi][0] - seeds[lo][0], ny = seeds[hi][1] - seeds[lo][1], L = Math.hypot(nx, ny), m = Math.max(1, Math.min(7, Math.round(l / .3))), am = Math.min(.09, l * .05) * (M.hash(lo, hi) - .5) * 2, pts = [];
            for (let q = 0; q < m; q++) { const u = q / m, w = q ? am * Math.sin(Math.PI * u) + (M.hash(lo + (fw ? q : m - q) * 7.3, hi) - .5) * Math.min(.035, l * .03) : 0; pts.push([A.x + (B.x - A.x) * u + nx / L * w, A.y + (B.y - A.y) * u + ny / L * w]); }
            pts.forEach((q) => { poly.push(q); kinds.push(1); }); if (fw) edges.push([...pts, [B.x, B.y]]); });
          if (poly.length < 3) continue; let cx = 0, cy = 0; poly.forEach((q) => { cx += q[0] / poly.length; cy += q[1] / poly.length; }); const pc = piece(poly, kinds, cx, cy, .035); if (pc.area < .003) continue; out.push({ geo: pc.g, area: pc.area, cx, cy, r: pc.g.boundingSphere.radius }); } });
      return { out, edges };
    }
    function crackGeo(edges, ix, iy) {
      const P = [], N = [], R = [], Hh = [], Sx = [], D = (p) => Math.hypot(p[0] - ix, p[1] - iy), tri = (a, n, r, h, s) => a.forEach((p, i) => { P.push(...p); N.push(...n); R.push(r[i]); Hh.push(h); Sx.push(s); });
      edges.forEach((e, k) => { const A = e[0], B = e[e.length - 1], rad = Math.abs(D(B) - D(A)) / (Math.hypot(B[0] - A[0], B[1] - A[1]) + 1e-6), h0 = M.hash(k, 3), h = h0 + (rad > .6 ? 0 : 1.01), late = rad > .6 ? h0 * .5 : .5 + h0 * 2.2, wd = .005 + .010 * M.hash(k, 5) ** 2 + (rad > .6 ? .005 : -.001);
        for (let i = 0; i + 1 < e.length; i++) { const a = e[i], b = e[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, r = [D(a) + late, D(b) + late], z = TH / 2 + .004, q = (p, s, w, zz) => [p[0] + nx * s * w, p[1] + ny * s * w, zz];
          tri([[a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z]], [nx, ny, 0], [r[0], r[1], r[1]], h, 0); tri([[a[0], a[1], -z], [b[0], b[1], z], [a[0], a[1], z]], [nx, ny, 0], [r[0], r[1], r[0]], h, 0);
          for (const zz of [z, -z * .9]) { const w = wd * (zz > 0 ? 1 : .55), m = [nx * .6, ny * .6, .6]; tri([q(a, -1, w, zz), q(b, -1, w, zz), q(b, 1, w, zz)], m, [r[0], r[1], r[1]], h, 1); tri([q(a, -1, w, zz), q(b, 1, w, zz), q(a, 1, w, zz)], m, [r[0], r[1], r[0]], h, 1); } } });
      const g = new T.BufferGeometry(), at = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s)); at("position", P, 3); at("normal", N, 3); at("aR", R, 1); at("aH", Hh, 1); at("aS", Sx, 1); return g;
    }
    /* red = enamel, green = white enamel rim, blue = frosted line */
    const printTex = () => { const k = 210, w = Math.round(PW * k), h = Math.round(PH * k), t = canvasTex(w, h, (x) => {
      x.fillStyle = "#000"; x.fillRect(0, 0, w, h); x.globalCompositeOperation = "lighter"; x.lineJoin = "round"; x.strokeStyle = "#00f"; x.lineWidth = 7; x.beginPath(); x.roundRect(.27 * k, .27 * k, w - .54 * k, h - .54 * k, .24 * k); x.stroke();
      const BW = (PW - 1.3) * k, rows = [String(V.line1).toUpperCase(), String(V.line2).toUpperCase()].filter(Boolean), gap = .2 * k, top = .6 * k, rh = (3.95 * k - gap * (rows.length - 1)) / rows.length, px = rh / .686; x.textAlign = "center"; x.textBaseline = "alphabetic";
      rows.forEach((s, i) => { let best = "extra-condensed"; const m = () => x.measureText(s), tw = () => m().actualBoundingBoxLeft + m().actualBoundingBoxRight;
        for (const st of ["condensed", "semi-condensed", "normal", "semi-expanded", "expanded"]) { x.font = `900 ${st} ${px}px Archivo`; if (tw() <= BW) best = st; }
        x.font = `900 ${best} ${px}px Archivo`; const sx = Math.min(BW / tw(), 1.12); x.save(); x.translate(w / 2 - ((m().actualBoundingBoxRight - m().actualBoundingBoxLeft) / 2) * sx, top + rh * (i + 1) + gap * i); x.scale(sx, 1);
        x.strokeStyle = "#0f0"; x.lineWidth = 22; x.strokeText(s, 0, 0); x.fillStyle = "#f00"; x.fillText(s, 0, 0); x.restore(); });
    }, false); t.anisotropy = 16; return t; };
    /* what the glass mirrors: bright kitchen windows, ceiling spots, a dark doorway */
    const envTex = () => { const t = canvasTex(2048, 1024, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#5d6577"); g.addColorStop(.35, "#3a4356"); g.addColorStop(.52, "#262d3d"); g.addColorStop(1, "#12151d"); x.fillStyle = g; x.fillRect(0, 0, w, h); x.filter = "blur(2px)";
      const win = (cx, cy, ww, hh, nx, ny) => { x.fillStyle = "#1c2230"; x.fillRect(cx - ww / 2 - 14, cy - hh / 2 - 14, ww + 28, hh + 28); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = cx - ww / 2 + (i * ww) / nx + 5, b = cy - hh / 2 + (j * hh) / ny + 5, q = x.createLinearGradient(0, cy - hh / 2, 0, cy + hh / 2); q.addColorStop(0, "#ffffff"); q.addColorStop(.6, "#f3f6fa"); q.addColorStop(.85, "#d6dce8"); q.addColorStop(1, "#b9c2d4"); x.fillStyle = q; x.fillRect(a, b, ww / nx - 10, hh / ny - 10); } };
      x.fillStyle = "#0b0d12"; x.fillRect(1230, 330, 110, 420); x.fillRect(925, 330, 50, 360);
      x.save(); x.transform(1, 0, -.16, 1, 95, 0); win(792, 600, 92, 420, 2, 3); x.fillStyle = "#e8eeee"; x.fillRect(880, 380, 13, 420); x.restore(); x.save(); x.transform(1, 0, -.16, 1, 72, 0); win(1030, 450, 62, 420, 1, 4); x.fillStyle = "#dfe6e6"; x.fillRect(1078, 250, 10, 420); x.restore(); win(1480, 450, 260, 320, 2, 3); win(480, 440, 300, 340, 3, 3); win(120, 450, 220, 300, 2, 3);
      x.fillStyle = "#fff"; for (let i = 0; i < 12; i++) for (const y of [150, 250]) { x.beginPath(); x.ellipse(60 + i * 172 + (y > 200 ? 80 : 0), y, 24, 13, 0, 0, 7); x.fill(); } }); t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t; };

    let wholeA, cracks, parts = [], plate, bolts = [], cables = [], dust, chips, dustD, chipD, catcher, plateTex, plateN = -1;
    const A0 = { p: v3(), q: new T.Quaternion(), s: 1 }, A = { p: v3(), q: new T.Quaternion(), s: 1 }, B = { p: v3(), q: new T.Quaternion(), s: 1 }, E1 = new T.Euler(), q1 = new T.Quaternion(), a1 = v3(), a2 = v3(), a3 = v3(), m1 = new T.Matrix4(), UP = v3(0, 1, 0);
    function poseFront(t, S, P, o) { t = Math.min(t, T0); const k = smooth(t, 0, 1.7), hit = TAPS.reduce((s, h, i) => s + ring(t - h, 9, 34) * [.035, .05, .075][i], 0), tr = smooth(t, 1.5, 1.7) * .012 * Math.sin(t * 190), F = frontAt(P);
      o.p.copy(S.at(F[0] + lerp(-10, 8, k), F[1] + lerp(10, -4, k), lerp(2.2, 2.75, k))); o.p.z += hit * 3; E1.set(-.07 + .02 * Math.sin(t * 2.1) + hit * .5 + tr, lerp(-.50, -.2, k) + .03 * Math.sin(t * 2.7) + hit, -.028 + tr); o.q.setFromEuler(E1); o.s = .78; }
    function poseBack(t, S, P, o) { const u = t - T2, r = ring(u, 7, 46), b = backAt(P, S); o.p.copy(S.at(520, b.y, -2.3 + ring(u, 8, 30) * .8 - .25 * smooth(t, 2.62, 2.88)));
      E1.set(.035 + r * .025, lerp(.17, -.12, smooth(t, T2, 3.9)) + r * .04 + .012 * Math.sin(t * 5), .012 * Math.sin(t * 3) + r * .008); o.q.setFromEuler(E1); o.s = b.s; }

    return {
      fov: 50, personShadow: .3, wallShadow: .26, wallZ: -6.5, light: [-6, 13, 15], shadowBlur: 7,
      samples: (t) => (t > T0 - .03 && t < T2 + .06 ? (t < 1.92 || t > T1 - .01 ? 20 : 12) : t < 1.7 && t > .74 ? 5 : 2), shutter: .6,
      async build(S) {
        /* the stretch axis of the variable font (condensed .. expanded) needs its own face */
        const ff = new FontFace("Archivo", 'url("../../../themes/editorial/fonts/files/Archivo-Variable.ttf")', { weight: "100 900", stretch: "62% 125%" }); document.fonts.add(await ff.load());
        S.personReceiver.material.color.set("#2c221c");
        U.ft.value = S.footage.tex; plateTex = new T.Texture(); plateTex.colorSpace = T.SRGBColorSpace; plateTex.generateMipmaps = false; plateTex.minFilter = plateTex.magFilter = T.LinearFilter; U.pl.value = plateTex; U.pr.value = printTex(); U.en.value = envTex();
        const { out, edges } = cells(IMP.x, IMP.y);
        plate = new T.Group(); S.scene.add(plate); const rim = outline(PW, PH, RAD, 12), pg = piece(rim, rim.map(() => -1), 0, 0, .06).g;
        wholeA = new T.Group(); plate.add(wholeA); [0, 1].forEach((p) => { const g = pg.clone(); g.clearGroups(); const m = new T.Mesh(g, glass(p, 1, 1)); m.renderOrder = 1 + p * 2; if (!p) { m.castShadow = true; m.customDepthMaterial = depthMat; } wholeA.add(m); });
        cracks = new T.Mesh(crackGeo(edges, IMP.x, IMP.y), new T.ShaderMaterial({ vertexShader: CV, fragmentShader: CF, uniforms: U, side: T.DoubleSide, transparent: true, premultipliedAlpha: true, depthWrite: false, depthTest: false, toneMapped: false })); cracks.renderOrder = 4; wholeA.add(cracks);
        /* the person's soft shadow on the rebuilt plate */
        catcher = new T.Mesh(new T.ShapeGeometry(new T.Shape(outline(PW, PH, RAD, 8).map((p) => new T.Vector2(...p)))), new T.ShadowMaterial({ opacity: .2, depthWrite: false })); catcher.receiveShadow = true; catcher.position.z = TH / 2 + .02; catcher.renderOrder = 5; plate.add(catcher);
        /* chrome stand-off bolts and the steel cables that hold the plate */
        const steel = new T.MeshStandardMaterial({ color: "#f4f5f5", metalness: 1, roughness: .2, envMapIntensity: 1.5 }), rope = new T.MeshStandardMaterial({ color: "#8d9092", metalness: 1, roughness: .38 }), dark = new T.MeshStandardMaterial({ color: "#3b3d3e", metalness: 1, roughness: .5 });
        for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const g = new T.Group(), cap = new T.Mesh(new T.LatheGeometry([[0, .16], [.2, .16], [.245, .14], [.262, .105], [.262, .02], [.25, 0], [0, 0]].reverse().map((p) => new T.Vector2(...p)), 40), steel), hex = new T.Mesh(new T.CylinderGeometry(.085, .085, .03, 6), dark), bar = new T.Mesh(new T.CylinderGeometry(.17, .17, .42, 32), steel), rod = new T.Mesh(new T.CylinderGeometry(.07, .07, TH, 16), dark);
          for (const [m, z] of [[cap, TH / 2], [hex, TH / 2 + .153], [bar, -TH / 2 - .21], [rod, 0]]) { m.rotation.x = Math.PI / 2; m.position.z = z; m.castShadow = true; g.add(m); } S.scene.add(g); bolts.push({ m: g, cx: sx * (PW / 2 - .62), cy: sy * (PH / 2 - .6), r: .3, area: .5, bolt: 1 });
          const c = new T.Mesh(new T.CylinderGeometry(.032, .032, 1, 10), rope); S.scene.add(c); cables.push({ m: c, sy, sx }); }
        const shards = out.map((o, i) => { const m = new T.Mesh(o.geo, [glass(0, i + 2, 0), glass(1, i + 2, 0)]); m.castShadow = o.r > .42; m.customDepthMaterial = depthMat; m.visible = false; S.scene.add(m); return { m, ...o }; });
        /* where every piece hangs: a loose ring around the face (dx, dy = px from the face at face width 524), some behind the person, a few huge ones near the lens */
        const FR = { rx: 262, ry: 362 };
        parts = [...shards, ...bolts]; const R = M.rng(5), order = parts.map((p, i) => [p.area, i]).sort((a, b) => b[0] - a[0]); let near = 0;
        order.forEach(([, i], rank) => { const p = parts[i], phi = 1.9 + rank * 2.39996 + (R() - .5) * .25, big = p.r > .75; let z = R() < .36 ? -1.2 - R() * 3.6 : 1.2 + R() * 4.6;
          if (!p.bolt && near < 5 && rank > 5 && rank % 6 === 3) { z = 9.5 + R() * 2.6; near++; p.near = 1; }
          let q = p.near ? 1.5 : 1.02 + R() * .62; const rp = (p.r * .93 * 100 * S.D) / (S.D - z), fx = (k) => Math.cos(phi) * 345 * k, fy = (k) => -Math.sin(phi) * 500 * k;
          if (z > 0) for (let n = 0; n < 60; n++) { const X = fx(q) / (FR.rx + rp * .85), Y = fy(q) / (FR.ry + rp * .85); if (X * X + Y * Y > 1) break; q += .04; }
          Object.assign(p, { dx: fx(q), dy: fy(q), hz: z, phi, ax: v3(R() - .5, R() - .5, (R() - .5) * .5).normalize(), an: (big ? .45 + R() * .75 : .5 + R() * 2.2 + (R() < .5 ? 6.28 : 0)) * (R() < .5 ? -1 : 1), sp: (.45 + R() * .9) * (big ? .7 : 1.4), de: Math.hypot(p.cx - IMP.x, p.cy - IMP.y) * .004, zc: p.near ? 13 : z > 0 ? 5 + R() * 9 : 1 + R() * 5, ux: p.cx * 1.15 + (R() - .5) * 2, uy: p.cy * 1.0 + 1.6 + (R() - .5) * 2, dl: R() * .05, sd: R() }); if (z > 4.4) p.m.traverse((m) => { m.castShadow = false; }); });
        /* chips that fall at each crack, and splinters of the burst */
        const tet = new T.TetrahedronGeometry(.05), gm = new T.MeshStandardMaterial({ color: "#dff0e8", roughness: .08, metalness: .25, envMapIntensity: 1.6, flatShading: true }); chips = new T.InstancedMesh(tet, gm, 66); dust = new T.InstancedMesh(tet, gm, 420); for (const m of [chips, dust]) { m.frustumCulled = false; S.scene.add(m); }
        dustD = [...Array(420)].map(() => { const a = R() * 6.2832, b = .25 + Math.pow(R(), 1.6) * 1.2; return { x: Math.cos(a) * b * (3 + R() * 7), y: Math.sin(a) * b * (4 + R() * 9) + 1.5, z: -3 + R() * 13, s: .18 + Math.pow(R(), 4) * 1.4, r: R() * 9, ox: (R() - .5) * 2.4, oy: (R() - .5) * 2 }; });
        chipD = [...Array(66)].map((_, i) => ({ h: i < 14 ? 0 : i < 34 ? 1 : 2, vx: (R() - .5) * 5, vy: R() * 4.5 - .5, vz: 1 + R() * 5, s: .35 + R() * 1.1, r: 4 + R() * 14, o: R() * 6 }));
      },
      update(tr, S) {
        const t = tr > T0 && tr < T2 + .06 ? Math.max(T0, S.t) + (tr - Math.max(T0, S.t)) * .5 : tr;   /* shorter shutter while the pieces fly: they stay readable */
        if (S.IN.plate && plateN !== S.IN.n) { plateN = S.IN.n; plateTex.image = S.IN.plate; plateTex.needsUpdate = true; }
        const F = who(S), tt = t - T0, flying = t >= T0 && t < T2; poseFront(t, S, F, A); poseBack(t, S, F, B); const P = t < T2 ? A : B;
        plate.position.copy(P.p); plate.quaternion.copy(P.q); plate.scale.setScalar(P.s); plate.visible = !flying; catcher.visible = t >= T2;
        const g = outExpo(prog(t, .77, .86)) * 1.9 + outExpo(prog(t, 1.15, 1.25)) * 2.6 + outExpo(prog(t, 1.5, 1.6)) * 8; U.grow.value = t < TAPS[0] ? -1 : t < T2 ? g : 20; U.heal.value = t < T2 ? -9 : lerp(-.6, 12.5, Math.pow(prog(t, T2 + .02, 3.3), 1.1)); cracks.visible = t > TAPS[0] && t < 3.4;
        U.crush.value = t < T2 ? smooth(t, .765, .8) * (.55 + .45 * smooth(t, 1.15, 1.6)) : 1 - smooth(t, T2 + .02, T2 + .22); U.rot.value = t < T2 ? lerp(.02, -.01, t / 1.7) : lerp(-.05, .05, M.inOut(prog(t, T2, 3.85))); U.refl.value = t < T2 ? (flying ? 1.6 : .85) : .8 + .5 * Math.exp(-Math.abs(t - 3.12) * 9); S.personReceiver.material.opacity = flying ? .09 : .28; S.wall.material.opacity = flying ? .15 : .24;
        U.flash.value = t < T2 ? (tt >= 0 ? .3 * Math.exp(-tt * 30) : 0) : .3 * Math.exp(-(t - T2) * 34); U.gl.value = 1.6 * Math.exp(-Math.abs(t - 2.16) * 12) + (flying ? .6 : 0);
        const NS = S.opts.samples(S.t); U.smp.value.set(Math.round(((tr - S.t) * 30 / .6 + .5) * NS - .5), NS);
        /* lens blur: every sub-sample looks through another spot of the lens */
        const k = cl(Math.round(((tr - S.t) * 30 / .6 + .5) * NS - .5), 0, NS - 1), lr = flying && tr !== S.t ? Math.sqrt((k + .5) / NS) : 0, la = ((k * 7) % NS) * 2.39996, lx = Math.cos(la) * lr, ly = Math.sin(la) * lr;
        for (const p of parts) { if (!p.bolt) { p.m.visible = flying; if (!flying) continue; }
          a2.set(p.cx, p.cy, 0).multiplyScalar(P.s).applyQuaternion(P.q).add(P.p); p.m.scale.setScalar(P.s); if (!flying) { p.m.position.copy(a2); p.m.quaternion.copy(P.q); continue; }
          const u = Math.max(0, tt - p.de), e = 1 - Math.exp(-u * 11.5), w = cl((t - T1 + .012 - p.dl * .7) / .22), f = w * w * (3 - 2 * w), drift = Math.min(u, .95), sw = drift * .15, dx = p.dx * F.fs, dy = p.dy * F.fs, c = Math.cos(sw), s = Math.sin(sw), gr = 1 + .035 * drift + .035 * smooth(t, 2.46, T1) + .012 * Math.sin(t * 3 + p.sd * 6) + .045 * ring(t - 2.16, 8, 16);
          a1.copy(S.at(F.x + (dx * c - dy * s) * gr, F.y + (dx * s + dy * c) * gr, p.hz)); a1.z += .25 * Math.sin(t * 2 + p.sd * 9);
          /* out of the plate towards the lens first, then into the ring */
          { const D = S.D, k0 = D / (D - a2.z), kh = D / (D - a1.z), x0 = a2.x * k0, y0 = a2.y * k0, n = 1 - e, zz = Math.min(n * n * a2.z + 2 * n * e * p.zc + e * e * a1.z, D - 5), kz = (D - zz) / D; a2.set((n * n * x0 + 2 * n * e * (x0 + p.ux) + e * e * a1.x * kh) * kz, (n * n * y0 + 2 * n * e * (y0 + p.uy) + e * e * a1.y * kh) * kz, zz); }
          q1.setFromAxisAngle(p.ax, p.an * e + p.sp * drift * (p.sd < .5 ? -1 : 1)); p.m.quaternion.copy(A.q).multiply(q1); let sc = A.s;
          if (f > 0) { a3.set(p.cx, p.cy, 0).multiplyScalar(B.s).applyQuaternion(B.q).add(B.p);
            /* on the way back the pieces go around the face, not across it */
            const D = S.D, k1 = D / (D - a2.z), k2 = D / (D - a3.z), x0 = a2.x * k1, y0 = a2.y * k1, x2 = a3.x * k2, y2 = a3.y * k2, low = smooth(-y0, -3.5, 0), x1 = lerp((x0 + x2) / 2, (x0 > -.4 ? 5.6 : -5.6) * 1.25, low), y1 = lerp((y0 + y2) / 2, .5, low), n = 1 - f, zz = lerp(a2.z, a3.z, Math.min(1, f * 1.25)), kz = (D - zz) / D;
            a2.set((n * n * x0 + 2 * n * f * x1 + f * f * x2) * kz, (n * n * y0 + 2 * n * f * y1 + f * f * y2) * kz, zz); p.m.quaternion.slerp(B.q, f); sc = lerp(A.s, B.s, f); }
          const coc = 10.5 * Math.abs(S.D / (S.D - a2.z) - 1.06) / 100 * (S.D - a2.z) / S.D; a2.x += lx * coc; a2.y += ly * coc; p.m.position.copy(a2); p.m.scale.setScalar(sc); }
        /* cables: taut, snap away at the burst, shoot back for the rebuild */
        cables.forEach((c, i) => { const b = bolts[i], away = t < T2 ? M.outCubic(prog(t, T0, T0 + .16)) * (1 - prog(t, T1 + .02, T2)) : 0, Q = t < T1 ? A : B; a1.set(b.cx, b.cy, -TH / 2 - .34).multiplyScalar(Q.s).applyQuaternion(Q.q).add(Q.p); a2.set(a1.x + c.sx * .25, a1.y + c.sy * 18, a1.z + (c.sy > 0 ? (Q === A ? -7.5 : -.6) : -.2)); a3.copy(a2).sub(a1); a1.addScaledVector(a3, away); a2.addScaledVector(a3, away);
          c.m.position.copy(a1).add(a2).multiplyScalar(.5); c.m.scale.set(1, a3.length(), 1); c.m.quaternion.setFromUnitVectors(UP, a3.normalize()); });
        const e = 1 - Math.exp(-Math.max(0, tt) * 8.5), back = smooth(t, T1, T2 - .02); dust.visible = flying;
        if (flying) { poseFront(T0, S, F, A0);
          dustD.forEach((d, i) => { const f = e + .02 * tt; a1.set(IMP.x + d.ox, IMP.y + d.oy, 0).applyQuaternion(A.q).add(A.p);
            /* splinters that would end up in front of the face are left out */
            a3.set(IMP.x + d.ox, IMP.y + d.oy, 0).applyQuaternion(A0.q).add(A0.p); a3.x += d.x; a3.y += d.y; a3.z += d.z; a3.z = Math.min(a3.z, 13); const pq = S.px(a3), X = (pq[0] - F.x) / (F.rx * 1.09), Y = (pq[1] - F.y) / (F.ry * 1.1), hide = a3.z > 0 && X * X + Y * Y < 1;
            a1.x += d.x * f; a1.y += d.y * f - .35 * tt * tt; a1.z = Math.min(a1.z + d.z * f, 13); if (back) { a3.set(IMP.x + d.ox, IMP.y + d.oy, 0).applyQuaternion(B.q).add(B.p); a1.lerp(a3, back); } E1.set(d.r + e * d.r * 2 + t, d.r * 2 + t * 2, e * 5); q1.setFromEuler(E1); m1.compose(a1, q1, a2.set(d.s * .55, d.s * (1 + (i % 5) * .45), d.s * .7).multiplyScalar((1 - back * .6) * (hide ? 0 : 1))); dust.setMatrixAt(i, m1); }); dust.instanceMatrix.needsUpdate = true; }
        chips.visible = t > TAPS[0] && t < 2.6; chipD.forEach((d, i) => { const u = t - TAPS[d.h]; a1.set(IMP.x + Math.cos(d.o) * .2, IMP.y + Math.sin(d.o) * .2, TH / 2).applyQuaternion(A.q).add(A.p); a1.x += d.vx * u; a1.y += d.vy * u - 16 * u * u; a1.z += d.vz * u; E1.set(d.r * u, d.r * u * 1.3, d.o); q1.setFromEuler(E1); m1.compose(a1, q1, a2.setScalar(u > 0 && a1.y > -14 ? d.s : 1e-4)); chips.setMatrixAt(i, m1); }); chips.instanceMatrix.needsUpdate = true;
      },
      after(t) { const a = (t >= T0 && t < T1 ? 15 * Math.exp(-(t - T0) * 9) : 0) + (t >= T2 ? 9 * Math.exp(-(t - T2) * 11) : 0) + TAPS.reduce((s, h) => s + (t >= h ? 4 * Math.exp(-(t - h) * 16) : 0), 0);
        document.getElementById("shake").style.transform = a < .05 ? "none" : `translate(${(a * Math.sin(t * 97)).toFixed(2)}px,${(a * Math.cos(t * 121)).toFixed(2)}px) scale(${(1 + a * .0021).toFixed(5)})`; },
    };
  },
});
