/* popart_print: a silk-screen print of the person, pulled colour by colour. A real squeegee (wooden handle, rubber blade,
   a bead of wet ink) sweeps down the frame four times: flat colours, skin dots and lips, the hair colour and jacket dots,
   then the black key. On the hit a pillowy comic burst with the words pops behind the head and glossy dots fly at the lens.
   The palette swaps on the small hit; on the second hit the print multiplies into framed panels on a wall, 2x2, then 3x3.
   The print is computed from this frame (brightness, colour, matte and the face box). Styles only. Original work. */
Stage3D.define("popart_print", {
  duration: 3.7,
  css: "#clip{visibility:hidden}",
  fonts: [["Luckiest Guy", "../../../themes/comic/fonts/files/LuckiestGuy-Regular.ttf"]],
  defaults: { word: "ONE PROMPT!", bg: "#FFC90F", dots: "#E62B1E", hair: "#1747CC", ink: "#0B0C21", wordColor: "#E62B1E", burst: "#FBF7EC", paper: "#F4F0E6" },
  setup(V, M) {
    const T = THREE, { roundedBox, canvasTex, puffGeometry } = Stage3D;
    const { cl, lerp, smooth, ring, spring, prog, outBack, outCubic, hash } = M;
    const HIT = 1.70, H2 = 2.62, C1 = 2.16, C2 = 3.07;
    const PS = [-.14, .24, .62, 1.0], PD = .40;                         // the four pulls: start, length (s)
    const pullY = (i, t) => lerp(-170, 2120, M.inOut(prog(t, PS[i], PS[i] + PD)));

    const c3 = (h) => { const n = parseInt(String(h).replace('#', ''), 16); return `vec3(${((n >> 16 & 255) / 255).toFixed(3)},${((n >> 8 & 255) / 255).toFixed(3)},${((n & 255) / 255).toFixed(3)})`; };   /* display values, no colour management */
    const PRINT = `uniform sampler2D pt, pl; uniform vec4 hd, st, crop; uniform float uK, uWord, uMode, uPulse, uT; varying vec2 vU;
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float lum(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
float PXW=.8; float aa(float d){ return smoothstep(-PXW,PXW,d); }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float dots(vec2 p,float ang,float pitch,float cov){ vec2 q=rot(ang)*p/pitch; cov=clamp(cov,0.,1.); if(cov>.62){ float r=sqrt((1.-cov)/3.1416); return 1.-aa((r-length(fract(q+.5)-.5))*pitch); } float r=sqrt(cov/3.1416); return cov<.02?0.:aa((r-length(fract(q)-.5))*pitch); }
float inkT(vec2 p,float s){ return .93+.07*ns(p*.02+s)-.25*smoothstep(.72,.86,ns(p*.11+s*3.))*smoothstep(.5,.7,ns(p*.01+s)); }
struct Pal{ vec3 bg,ray,skin,sdot,hair,hi,jac,jdot,lip; };
Pal pal(int k){
  if(k==0) return Pal(${c3(V.bg)},mix(${c3(V.bg)},vec3(1.),.45),vec3(1.,.93,.80),${c3(V.dots)},${c3(V.ink)},${c3(V.hair)},vec3(.985,.97,.92),${c3(V.hair)},vec3(.86,.11,.10));
  if(k==1) return Pal(vec3(.88,.15,.11),vec3(.97,.32,.18),vec3(1.,.86,.30),vec3(.93,.36,.08),vec3(.03,.10,.09),vec3(.05,.50,.36),vec3(.99,.96,.88),vec3(.06,.10,.28),vec3(.70,.06,.07));
  if(k==2) return Pal(vec3(.07,.24,.74),vec3(.15,.38,.90),vec3(.74,.91,.80),vec3(.02,.42,.38),vec3(.22,.03,.06),vec3(.93,.38,.08),vec3(1.,.83,.16),vec3(.90,.32,.07),vec3(.83,.12,.10));
  return Pal(vec3(.05,.53,.36),vec3(.14,.66,.46),vec3(1.,.94,.82),vec3(.08,.26,.74),vec3(.15,.04,.16),vec3(1.,.79,.08),vec3(.96,.40,.10),vec3(.50,.06,.06),vec3(.86,.11,.10)); }
vec2 UV(vec2 P){ return vec2(P.x/1080., 1.-P.y/1920.); }
vec3 bgCol(vec2 P,vec2 p,Pal L,float word){ vec2 d=P-vec2(540.,380.); float an=atan(d.y,d.x)+uT*.12, ray=step(.5,fract(an/6.2832*16.))*word; vec3 b=mix(L.bg,L.ray,ray);
  float dd=dots(p,.26,40.,(.06+.55*smoothstep(500.,1900.,P.y+.3*abs(P.x-540.)))*(1.+.3*uPulse)); return mix(b,mix(L.ray,L.bg*.82,ray),dd*inkT(p,1.)); }
/* the person, printed: k = palette, y = the four pulls (printed above them), alpha out */
vec3 person(vec2 P,vec2 p,int k,vec4 y,out float A){
  Pal L=pal(k); vec2 u=UV(P); vec4 c=texture2D(pt,u); A=smoothstep(.42,.62,c.a); vec3 cb=textureLod(pt,u,4.).rgb; float Lm=lum(textureLod(pt,u,1.).rgb), Lb=lum(cb), Lc=lum(textureLod(pt,u,6.).rgb), Lf=lum(textureLod(pt,u,.5).rgb), L3=lum(textureLod(pt,u,3.2).rgb);
  float hue=(c.r-c.b)/(c.r+.03); vec2 fe=(P-hd.xy-vec2(0.,hd.w*.1))/vec2(hd.z*.58,hd.w*.74); float reg=1.-smoothstep(.95,1.2,length(fe));
  float sk=smoothstep(.06,.16,hue)*smoothstep(.2,.36,Lm)*reg, hr=(1.-sk)*smoothstep(.48,.3,Lm)*(1.-smoothstep(1.4,1.9,length(fe*vec2(.8,1.)))), jk=clamp(1.-sk-hr,0.,1.);
  float y1=aa(y.x-p.y), y2=aa(y.y-p.y), y3=aa(y.z-p.y), y4=aa(y.w-p.y);
  vec3 o=c.rgb;                                                                          /* not printed yet: the real picture */
  o=mix(o,${c3(V.paper)},y1*hr); o=mix(o,L.skin,y1*sk); o=mix(o,L.jac,y1*jk);             /* pull 1: flat colours */
  float cov=.06+.62*pow(smoothstep(.85,.15,Lm/max(Lc,.1)*.7),2.); o=mix(o,L.sdot,dots(p+vec2(4.,-3.),.26,13.5,cov)*sk*y2*inkT(p,2.));
  vec2 mf=(P-hd.xy-vec2(0.,hd.w*.22))/vec2(hd.z*.3,hd.w*.13); float sat=(c.r-min(c.g,c.b))/(c.r+.02), satb=(cb.r-min(cb.g,cb.b))/(cb.r+.02); float lip=smoothstep(.03,.09,sat-satb)*(1.-smoothstep(.8,1.1,length(mf))); o=mix(o,L.lip,lip*y2);
  o=mix(o,L.hi,hr*y3*inkT(p,3.)); o=mix(o,L.jdot,dots(p+vec2(-3.,4.),1.05,16.,.05+.66*pow(smoothstep(.9,.1,Lm),2.))*jk*y3*inkT(p,3.));
  float key=max(smoothstep(.05,.12,L3-Lf)*(1.-smoothstep(1.,1.3,length(fe))), smoothstep(.24,.15,Lm)*hr); key=max(key, dots(p,.78,12.,smoothstep(.42,.2,Lm)*.8)*hr);
  key=max(key, smoothstep(.3,.18,Lm)*jk); float ed=textureLod(pt,u,2.).a; key=max(key, smoothstep(.15,.4,ed)*smoothstep(.85,.6,ed));
  o=mix(o,L.hair,key*y4*inkT(p,5.)); return o; }
`;
    const VS = `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
    /* full frame: mode 0 = background sheet, 1 = the person sheet */
    const FULL = PRINT + `void main(){ vec2 p=vec2(gl_FragCoord.x,1920.-gl_FragCoord.y); int k=int(uK+.5);
  if(uMode<.5){ vec3 room=texture2D(pl,UV(p)).rgb; float y1=aa(st.x-p.y); vec3 c=mix(room,mix(${c3(V.paper)},bgCol(p,p,pal(k),uWord),1.),y1); c*=.97+.04*ns(p*.7); gl_FragColor=vec4(c,1.); return; }
  float A; vec3 c=person(p,p,k,st,A); if(A<.004) discard; c*=.97+.04*ns(p*.7); gl_FragColor=vec4(c*A,A); }`;
    /* a framed panel: background and person in one, cropped round the face */
    const PANEL = PRINT + `void main(){ int k=int(uK+.5); vec2 P=crop.xy+(vU-.5)*vec2(1080.,-1920.)/crop.z; vec2 p=P; PXW=.8*crop.z/crop.w;
  float m=step(.035,vU.x)*step(vU.x,.965)*step(.02,vU.y)*step(vU.y,.98); if(m<.5){ gl_FragColor=vec4(vec3(.985,.978,.96),1.); return; }
  float A; vec3 c=person(P,p,k,vec4(9e3),A); c=mix(bgCol(P,p,pal(k),0.),c,A); c*=.97+.05*ns(p*.7); c*=1.+.14*uPulse; gl_FragColor=vec4(c,1.); }`;

    let pt, pl, ptN = -1, U, bgSheet, personSheet, squeegee, bead, beadMat, burst, wordM = [], balls, ballD = [], wall, panels2 = [], panels3 = [];
    const v1 = new T.Vector3(), m4 = new T.Matrix4(), q1 = new T.Quaternion(), sc = new T.Vector3();
    const INKS = [V.bg, V.dots, V.hair, V.ink];

    return {
      fov: 40, light: [-6, 10, 14], lightPower: 2.3, wallShadow: .35, wallZ: -.75, personShadow: 0, personCasts: false, shadowArea: 12, shadowBlur: 5,
      samples: (t) => (t < 1.45 ? 4 : Math.abs(t - HIT) < .15 || Math.abs(t - H2) < .12 || Math.abs(t - C2) < .12 ? 5 : 2), shutter: .5,
      build(S) {
        const mk = (mip) => { const x = new T.Texture(); x.generateMipmaps = mip; x.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; x.magFilter = T.LinearFilter; return x; };
        pt = mk(true); pl = mk(false);
        const H = S.head, base = () => ({ pt: { value: pt }, pl: { value: pl }, hd: { value: new T.Vector4(540, 1000, 500, 700) }, st: { value: new T.Vector4(-200, -200, -200, -200) }, crop: { value: new T.Vector4(540, 960, 1, 1) }, uK: { value: 0 }, uWord: { value: 0 }, uMode: { value: 0 }, uPulse: { value: 0 }, uT: { value: 0 } });
        U = base();
        const sheet = (z, mode) => { const u = Object.assign({}, U, { uMode: { value: mode } }); const m = new T.Mesh(new T.PlaneGeometry(S.W / 100, S.H / 100), new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FULL, transparent: mode > 0, premultipliedAlpha: true, toneMapped: false, depthWrite: mode === 0 }));
          m.position.z = z; m.scale.setScalar(S.sizeAt(z) * 1.02); S.scene.add(m); return m; };
        bgSheet = sheet(-3, 0); personSheet = sheet(-.02, 1); personSheet.renderOrder = 3;

        /* squeegee: wooden handle, black rubber blade, a bead of ink */
        const wood = canvasTex(1024, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#c58a52"); g.addColorStop(.5, "#a8703f"); g.addColorStop(1, "#7d4f2a"); x.fillStyle = g; x.fillRect(0, 0, w, h); const R = M.rng(2); for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(70,35,10,${.08 + R() * .15})`; x.lineWidth = 1 + R() * 2.5; const y = R() * h; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * .3, y + (R() - .5) * 30, w * .7, y + (R() - .5) * 30, w, y); x.stroke(); } });
        squeegee = new T.Group(); const hd = new T.Mesh(roundedBox(11.6, 1.1, .8, .3, 4), new T.MeshStandardMaterial({ map: wood, roughness: .55 })); hd.position.y = .75; hd.castShadow = true;
        const bl = new T.Mesh(roundedBox(11.4, .55, .2, .06, 2), new T.MeshStandardMaterial({ color: "#191a1c", roughness: .4 })); bl.position.y = .1; bl.castShadow = true;
        const fer = new T.Mesh(new T.BoxGeometry(11.5, .22, .34), new T.MeshStandardMaterial({ color: "#9aa0a6", metalness: 1, roughness: .3 })); fer.position.y = .32;
        beadMat = new T.MeshPhysicalMaterial({ color: V.bg, roughness: .15, clearcoat: 1 }); bead = new T.Mesh(new T.CapsuleGeometry(.13, 11, 6, 16), beadMat); bead.rotation.z = Math.PI / 2; bead.position.set(0, -.12, .18);
        squeegee.add(hd, bl, fer, bead); S.scene.add(squeegee);

        /* the comic burst and the words */
        const star = (c, w, h, k) => { c.beginPath(); for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2 - Math.PI / 2, r = (i % 2 ? .78 : 1) * (1 + .06 * Math.sin(i * 2.7)) * k; c.lineTo(w / 2 + Math.cos(a) * r * w / 2, h / 2 + Math.sin(a) * r * h / 2); } c.closePath(); c.fill(); };
        const BW = 1000, BH = 620, dotsT = canvasTex(BW, BH, (x, w, h) => { x.fillStyle = V.burst; x.fillRect(0, 0, w, h); x.fillStyle = V.dots; for (let yy = 0; yy < h; yy += 22) for (let xx = (yy / 22) % 2 ? 11 : 0; xx < w; xx += 22) { const d = Math.hypot((xx - w / 2) / w, (yy - h / 2) / h) * 2, r = 9 * cl((d - .35) / .65); if (r > .5) { x.beginPath(); x.arc(xx, yy, r, 0, 7); x.fill(); } } });
        burst = new T.Group(); const bk = new T.Mesh(puffGeometry(BW, BH, (c, w, h) => star(c, w, h, .99), { step: 6, depth: .25, round: 40, scale: .01 }), new T.MeshStandardMaterial({ color: V.ink, roughness: .5 })); bk.position.z = -.12;
        const bf = new T.Mesh(puffGeometry(BW, BH, (c, w, h) => star(c, w, h, .93), { step: 6, depth: .35, round: 50, scale: .01 }), new T.MeshStandardMaterial({ map: dotsT, roughness: .45 })); bk.castShadow = bf.castShadow = true;
        burst.add(bk, bf);
        const words = String(V.word).toUpperCase().split(" "), l2 = words.length > 1 ? words.pop() : "", l1 = words.join(" ") || l2, lines = l2 && l1 !== l2 ? [l1, l2] : [l1];
        const wtex = (c, w, h, stroke) => { c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round"; const px = lines.length > 1 ? 210 : 260; lines.forEach((s, i) => { c.font = `${px}px "Luckiest Guy"`; const k = Math.min(1, (w - 80) / c.measureText(s).width); c.save(); c.translate(w / 2, h / 2 + (lines.length > 1 ? (i ? px * .95 : -px * .02) : px * .4)); c.scale(k, k); if (stroke) { c.lineWidth = stroke; c.strokeText(s, 0, 0); } c.fillText(s, 0, 0); c.restore(); }); };
        const wb = new T.Mesh(puffGeometry(980, 560, (c, w, h) => wtex(c, w, h, 44), { step: 4, depth: .18, round: 20, scale: .01 }), new T.MeshStandardMaterial({ color: V.ink, roughness: .5 })); wb.position.set(0, .3, .35);
        const wf = new T.Mesh(puffGeometry(980, 560, (c, w, h) => wtex(c, w, h, 0), { step: 4, depth: .26, round: 22, scale: .01 }), new T.MeshPhysicalMaterial({ color: V.wordColor, roughness: .25, clearcoat: 1 })); wf.position.set(0, .3, .48);
        wb.castShadow = wf.castShadow = true; burst.add(wb, wf); S.scene.add(burst); wordM = [wb, wf];

        /* glossy dots that fly at the lens */
        balls = new T.InstancedMesh(new T.SphereGeometry(.3, 32, 16), new T.MeshPhysicalMaterial({ color: "#ffffff", roughness: .15, clearcoat: 1 }), 22); balls.frustumCulled = false; balls.castShadow = true; S.scene.add(balls);
        const R = M.rng(31); for (let i = 0; i < 22; i++) { ballD.push({ a: i / 22 * 6.283 + R() * .3, r: 4 + R() * 4.5, z: 1 + R() * 9, s: .5 + R() * 1.4, d: R() * .08 }); balls.setColorAt(i, new T.Color([V.dots, V.hair, V.burst, V.bg][i % 4])); }

        /* the wall and the framed panels of the grid */
        wall = new T.Mesh(new T.PlaneGeometry(30, 40), new T.MeshStandardMaterial({ color: "#efe9dc", roughness: .9 })); wall.position.z = -.8; wall.receiveShadow = true; S.scene.add(wall);
        const panel = (w, h) => { const u = Object.assign({}, base(), { pt: U.pt, pl: U.pl, hd: U.hd, uT: U.uT }), g = new T.Group(), b = new T.Mesh(new T.BoxGeometry(w, h, .14), new T.MeshStandardMaterial({ color: "#f7f3ea", roughness: .6 })), f = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: PANEL, toneMapped: false }));
          b.castShadow = true; f.position.z = .072; g.add(b, f); g.u = u; S.scene.add(g); return g; };
        for (let i = 0; i < 4; i++) panels2.push(panel(5.16, 9.36)); for (let i = 0; i < 9; i++) panels3.push(panel(3.42, 6.22));
      },
      update(tr, S) {
        const t = tr < 1.5 ? S.t + (tr - S.t) * .2 : tr;     /* the squeegee keeps a short shutter: it stays a crisp object */
        if (S.IN.person && ptN !== S.IN.n) { ptN = S.IN.n; pt.image = S.IN.person; pt.needsUpdate = true; if (S.IN.plate) { pl.image = S.IN.plate; pl.needsUpdate = true; } }
        const h = S.head; U.hd.value.set(cl(h.x, 150, 930), cl(h.y, 300, 1600), cl(h.w, 200, 800), cl(h.h, 260, 1000)); U.uT.value = t;
        const grid = t >= H2 - .04, bump = (a, k = 9) => (t >= a ? Math.exp(-(t - a) * k) : 0);
        U.st.value.set(...[0, 1, 2, 3].map((i) => (t > 1.5 ? 9e3 : pullY(i, t)))); U.uK.value = t < C1 ? 0 : 1; U.uWord.value = smooth(t, HIT - .05, HIT); U.uPulse.value = bump(HIT) + .6 * bump(C1);
        bgSheet.visible = personSheet.visible = !grid; wall.visible = grid; S.wall.material.opacity = grid ? .35 : 0;

        /* squeegee: one pull after the other, it lifts off after the last */
        let act = -1; for (let i = 0; i < 4; i++) if (t >= PS[i] - .02 && t <= PS[i] + PD + .03) act = i;
        const last = t > PS[3] + PD + .03, z = 1.6, k = S.sizeAt(z);
        squeegee.visible = t < 1.62;
        if (squeegee.visible) { const i = act < 0 ? (last ? 3 : Math.max(0, PS.findIndex((s) => s > t) - 1)) : act, y = act < 0 && !last ? -200 : last ? 2120 + (t - PS[3] - PD) * 900 : pullY(i, t);
          squeegee.position.copy(S.at(540, y + 8, z)); squeegee.scale.setScalar(k); squeegee.rotation.set(-.55, 0, .012 * Math.sin(t * 9)); beadMat.color.set(INKS[Math.max(0, i)]); bead.scale.set(1, 1 + .3 * Math.sin(t * 40), 1); }

        /* burst and words: pop on the hit, punch on the small hit, fly at the lens when the grid comes */
        const top = cl(470 + .25 * (cl(h.top, 240, 1100) - 470), 380, 640), bz = -1.5, bu = t - (HIT - .03), bk = bu > 0 ? spring(bu, 8, 16) : 0, out = smooth(t, H2 - .16, H2 + .06);
        burst.visible = bu > 0 && out < 1; if (burst.visible) { const s = S.sizeAt(bz) * .98 * bk * (1 + .06 * ring(t - C1, 9, 24)) * (1 + out * 1.6); burst.position.copy(S.at(540, cl(top - 120, 330, 560) - out * 300, bz + out * 9)); burst.scale.setScalar(s); burst.rotation.set(0, 0, -.06 + .25 * (1 - Math.min(bk, 1)) + .02 * Math.sin(t * 2)); }
        ballD.forEach((d, i) => { const u = t - HIT - d.d; if (u < 0 || u > .95) { m4.makeScale(0, 0, 0); balls.setMatrixAt(i, m4); return; } const e = 1 - Math.exp(-u * 4), C = S.at(540, cl(top - 120, 330, 560), bz); v1.set(C.x + Math.cos(d.a) * d.r * e * 1.1, C.y + Math.sin(d.a) * d.r * e * .8, bz + d.z * e); m4.compose(v1, q1.identity(), sc.setScalar(d.s * Math.min(1, u * 8) * (1 - smooth(u, .6, .95)))); balls.setMatrixAt(i, m4); });
        balls.instanceMatrix.needsUpdate = true;

        /* grid: 2x2 framed prints, then 3x3, each with its own palette */
        const lay = (list, n, t0, gap, zoom) => list.forEach((g, j) => { const ix = j % n, iy = Math.floor(j / n), u = t - t0 - .035 * (ix + iy), on = grid && u > 0 && (n === 2 ? t < C2 - .02 + .03 * (ix + iy) : true); g.visible = on; if (!on) return;
          const k = spring(u, 9, 17), cw = 1080 / n, ch = 1920 / n, px = cw * (ix + .5), py = ch * (iy + .5); g.position.copy(S.at(px, py, 0)); g.scale.setScalar(Math.max(.01, .55 + .45 * Math.min(k, 1.08))); g.rotation.set(0, (1 - Math.min(k, 1)) * (ix ? -.6 : .6), (1 - Math.min(k, 1)) * (iy ? .2 : -.2) + .01 * Math.sin(t * 2 + j));
          g.u.uK.value = (ix + iy * (n === 2 ? 3 : 1) + (n === 3 ? iy : 1)) % 4; g.u.crop.value.set(cl(h.x, 300, 780), cl(h.y - h.h * .12, 700, 1300), zoom, n); g.u.uPulse.value = n === 2 ? bump(H2, 10) : bump(C2, 10); });
        lay(panels2, 2, H2 - .04, 24, 1.3); lay(panels3, 3, C2 - .02, 18, 1.55);
      },
      after(t) { const a = (t >= HIT ? 10 * Math.exp(-(t - HIT) * 10) : 0) + (t >= H2 ? 7 * Math.exp(-(t - H2) * 11) : 0) + [C1, C2].reduce((s, h) => s + (t >= h ? 4 * Math.exp(-(t - h) * 14) : 0), 0) + PS.reduce((s, h) => s + (t >= h + PD - .03 && t < 1.5 ? 1.5 * Math.exp(-(t - h - PD + .03) * 18) : 0), 0);
        document.getElementById("shake").style.transform = a < .05 ? "none" : `translate(${(a * Math.sin(t * 97)).toFixed(2)}px,${(a * Math.cos(t * 121)).toFixed(2)}px)`; },
    };
  },
});
