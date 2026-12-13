/* marble_statue: stone climbs up the person from the bottom with a burning edge, and the room behind turns into a sunny
   colonnade at the same line: fluted columns, a chequered floor, the sea at the end and a carved frieze with the words.
   The person is now a living marble statue (shaded from this frame: brightness, carving detail and a puffed normal from
   the matte). At the second hit cracks run through the stone and fill with molten gold, the letters gild. Original work. */
Stage3D.define("marble_statue", {
  duration: 3.7,
  fonts: [["Cinzel", "../../../themes/historical/fonts/files/Cinzel-Variable.ttf", "400 900"]],
  defaults: { word: "SET IN STONE", stone: "#DAD4C8", gold: "#E8921C", sky: "#7FB6E8", sea: "#2E7FA6", wall: "#B5533A", floor: "#D9CBB4" },
  setup(V, M) {
    const T = THREE, { canvasTex } = Stage3D;
    const { cl, lerp, smooth, ring, spring, prog, outBack, outCubic, hash } = M;
    const HIT = 1.70, H2 = 2.62, C1 = 2.16, C2 = 3.07;
    const frontY = (t) => lerp(1990, -120, M.inOut(prog(t, -.18, 1.64)) * .55 + .45 * prog(t, -.18, 1.64));   /* the stone line, screen px */

    let pt, pl, ptN = -1, statue, cover, SU, columns = [], fronts = [], frieze, gildU, chips, chipD = [], motes, moteD = [];
    const v1 = new T.Vector3(), m4 = new T.Matrix4(), q1 = new T.Quaternion(), e1 = new T.Euler(), sc = new T.Vector3();
    const col3 = (c) => new T.Color(c);
    const disp = (h) => { const n = parseInt(String(h).replace('#', ''), 16); return new T.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };   /* shader colours are display values */

    const NOISE = `float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*ns(p); p=p*2.03+vec2(17.1,9.7); a*=.5; } return s; }
float lum(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
float frontAt(vec2 p, float y){ return y + 34.*sin(p.x*.011+1.3) + 70.*(fbm(p*.005)-.5) + 18.*(ns(p*.045)-.5); }
`;
    const VS = `void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
    /* the statue, drawn in front of the cut-out: stone below the line, the real person above it */
    const STATUE = `uniform sampler2D pt; uniform vec4 hd; uniform float uY, uRad, uGlint, uFlash, uSun; uniform vec3 uStone, uGold;
${NOISE}
vec2 U(vec2 p){ return vec2(p.x/1080., 1.-p.y/1920.); }
float HH(vec2 q){ return lum(textureLod(pt,q,2.6).rgb)*.55 + textureLod(pt,q,5.2).a*1.1 + textureLod(pt,q,3.4).a*.35; }
vec3 cell(vec2 x){ vec2 n=floor(x), f=fract(x), i1=vec2(0.), i2=vec2(0.); float d1=8., d2=8.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j), o=vec2(h2(n+g),h2(n+g+19.7)); vec2 r=g+o-f; float d=dot(r,r); if(d<d1){ d2=d1; i2=i1; d1=d; i1=n+g; } else if(d<d2){ d2=d; i2=n+g; } } return vec3(sqrt(d1),sqrt(d2),h2(i1+i2*1.37+.5)); }
void main(){
  vec2 p=vec2(gl_FragCoord.x, 1920.-gl_FragCoord.y), uv=U(p); vec4 c0=texture2D(pt,uv); float a=smoothstep(.3,.75,c0.a); if(a<.004) discard;
  float fr=p.y-frontAt(p,uY), st=smoothstep(-3.,5.,fr), glow=exp(-abs(fr)/13.)*step(-100.,uY)*step(uY,1985.);
  if(st<.004 && glow<.01) discard;
  /* carving: fine and coarse detail from the picture, a puffed normal from the matte */
  float L=lum(c0.rgb), L2=lum(textureLod(pt,uv,1.6).rgb), L4=lum(textureLod(pt,uv,4.).rgb);
  vec2 dx=vec2(4./1080.,0.), dy=vec2(0.,4./1920.); float hx=HH(uv+dx)-HH(uv-dx), hy=HH(uv+dy)-HH(uv-dy);
  vec3 n=normalize(vec3(-hx*7., -hy*7., 1.));
  vec2 q=(p-hd.xy)/hd.z*2.4; float w1=fbm(q*1.1+1.6*fbm(q*1.9+3.)), vein=smoothstep(.028,.0,abs(w1-.5))*smoothstep(.3,.62,fbm(q*.9+11.));
  float w2=fbm(q*3.3+9.), vein2=smoothstep(.02,.0,abs(w2-.5))*.4;
  vec3 alb=uStone*mix(1.02,.9,fbm(q*.7+5.)); alb=mix(alb, vec3(.55,.56,.6), (vein*.32+vein2*.15));
  float det=clamp((L-L2)*4.,-1.,1.), cav=clamp((L-L4)*2.2,-1.,1.), dark=smoothstep(.5,.12,L);
  alb*=.9+.12*det+.42*cav-.16*dark;
  vec3 S=normalize(vec3(.66,.5,.56)); float dif=max(dot(n,S),0.), wr=(dot(n,S)+.35)/1.35;
  vec3 c=alb*(vec3(1.08,1.02,.94)*(.18+.9*max(wr,0.))*uSun + vec3(.27,.30,.37)*(.55+.45*n.y));
  c+=vec3(1.,.93,.8)*pow(max(dot(reflect(-S,n),vec3(0,0,1)),0.),20.)*.12;
  float ed=textureLod(pt,uv,3.).a; c+=vec3(1.,.82,.55)*smoothstep(.95,.45,ed)*max(n.x,0.)*.55;      /* sun on the right edge */
  c*=.96+.08*ns(p*.9);
  /* cracks with gold, growing out from the shoulder; they keep off the face */
  vec2 src=hd.xy+vec2(hd.z*.62,hd.w*.55); float R=length((p-src)/hd.z)+.18*(fbm(p*.01)-.5);
  vec2 fp=(p-hd.xy-vec2(0.,-hd.w*.1))/vec2(hd.z*.5,hd.w*.6); float ok=smoothstep(.92,1.25,length(fp)+.08*sin(atan(fp.y,fp.x)*5.));
  vec2 cq=q*1.15+.25*vec2(fbm(q*2.+1.),fbm(q*2.+7.)); vec3 v=cell(cq), v2=cell(cq*2.6+4.);
  float wd=mix(.05,.022,clamp(R/2.2,0.,1.))*(.7+.6*ns(p*.03)), on=step(R,uRad)*ok, ck=max(smoothstep(wd,wd*.35,v.y-v.x)*step(v.z,.42), smoothstep(wd*.8,wd*.3,v2.y-v2.x)*step(v2.z,.18)*step(R,uRad*.6))*on;
  float heat=exp(-max(uRad-R,0.)*4.5)*on;
  vec3 gold=uGold*(.55+.8*dif)+vec3(1.,.95,.7)*pow(dif,10.)*.9+vec3(1.6,.8,.25)*heat+vec3(1.6,1.2,.6)*uGlint*exp(-pow((p.x+p.y*.4-uGlint*3600.+1200.)*.004,2.));
  c=mix(c*(1.-.35*smoothstep(wd*2.6,wd*.5,v.y-v.x)*step(v.z,.42)*on), gold, ck);
  c=mix(c0.rgb, c, st)+vec3(1.7,.75,.22)*glow*1.1+uFlash;
  float A=a*max(st,glow*.95); gl_FragColor=vec4(clamp(c,0.,1.)*A,A);
}`;
    /* the room before the stone line reaches it: a sheet right behind the person that burns away from the bottom */
    const COVER = `uniform sampler2D pl; uniform float uY; ${NOISE}
void main(){ vec2 p=vec2(gl_FragCoord.x, 1920.-gl_FragCoord.y); float fr=p.y-frontAt(p,uY+30.); float keep=1.-smoothstep(-3.,4.,fr); float glow=exp(-abs(fr)/16.)*step(-100.,uY)*step(uY,1985.);
  vec3 c=texture2D(pl,vec2(p.x/1080.,1.-p.y/1920.)).rgb*(1.-.35*exp(-max(-fr,0.)/40.))+vec3(1.8,.8,.25)*glow; float A=max(keep,glow*.95); if(A<.004) discard; gl_FragColor=vec4(clamp(c,0.,1.)*A,A); }`;

    /* a fluted column: shaft with 20 flutes, torus base, capital, plinth */
    function columnGeo(r, h) {
      const g = new T.CylinderGeometry(r * .9, r, h, 160, 6, true), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 - .045 * Math.pow(Math.abs(Math.cos(a * 10)), .6); p.setX(i, x * k); p.setZ(i, z * k); }
      g.computeVertexNormals(); g.translate(0, h / 2, 0);
      const base = new T.LatheGeometry([[r * 1.45, 0], [r * 1.45, .22], [r * 1.25, .26], [r * 1.3, .38], [r * 1.12, .5], [r * 1.02, .56], [r, .6]].map(([a, b]) => new T.Vector2(a, b)), 48);
      const cap = new T.LatheGeometry([[r * .9, 0], [r * .98, .08], [r * 1.25, .28], [r * 1.4, .42], [r * 1.4, .46]].map(([a, b]) => new T.Vector2(a, b)), 48); cap.translate(0, h, 0);
      const ab = new T.BoxGeometry(r * 3, .28, r * 3); ab.translate(0, h + .6, 0); const pb = new T.BoxGeometry(r * 3.1, .3, r * 3.1); pb.translate(0, -.15, 0);
      return [g, base, cap, ab, pb];
    }

    return {
      fov: 40, light: [9, 10, 7], lightPower: 3.6, lightColor: "#fff0dc", fill: .3, wallShadow: 0, personShadow: .3, shadowArea: 26, shadowBlur: 4, shadowSize: 2048, exposure: 1,
      samples: (t) => (Math.abs(t - HIT) < .15 || Math.abs(t - H2) < .12 ? 4 : 2), shutter: .5,
      build(S) {
        const mk = () => { const x = new T.Texture(); x.generateMipmaps = true; x.minFilter = T.LinearMipmapLinearFilter; x.magFilter = T.LinearFilter; return x; };
        pt = mk(); pl = new T.Texture(); pl.minFilter = pl.magFilter = T.LinearFilter; pl.generateMipmaps = false;
        S.personReceiver.material.color.set("#2a1c10");
        /* sunny sky for the reflections */
        const envT = canvasTex(512, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#5f95d4"); g.addColorStop(.48, "#d8e6f0"); g.addColorStop(.52, "#c8b69a"); g.addColorStop(1, "#6d5a45"); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = "#fff8e0"; x.beginPath(); x.arc(w * .62, h * .28, 18, 0, 7); x.fill(); });
        envT.mapping = T.EquirectangularReflectionMapping; const pm = new T.PMREMGenerator(S.R); S.scene.environment = pm.fromEquirectangular(envT).texture;

        /* ---- the colonnade ---- */
        const marbleT = canvasTex(512, 1024, (x, w, h) => { x.fillStyle = "#f1ede6"; x.fillRect(0, 0, w, h); const R = M.rng(5); for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(120,105,90,${.05 + R() * .12})`; x.lineWidth = .6 + R() * 2; x.beginPath(); let px = R() * w, py = R() * h; x.moveTo(px, py); for (let k = 0; k < 9; k++) { px += (R() - .5) * 90; py += R() * 120; x.lineTo(px, py); } x.stroke(); } });
        const stoneM = new T.MeshStandardMaterial({ map: marbleT, color: "#f6f2ec", roughness: .5 }), add = (g, m, p, sh = true) => { const o = new T.Mesh(g, m); o.position.copy(p); o.castShadow = sh; o.receiveShadow = true; S.scene.add(o); return o; };
        const FY = -10.2, CY = 8.9, CR = .62, CH = CY - FY - 1.4;
        const parts = columnGeo(CR, CH);
        for (const side of [-1, 1]) for (let i = 0; i < 8; i++) { const z = -3.5 - i * 4.6, g = new T.Group(); parts.forEach((pg) => { const m = new T.Mesh(pg, stoneM); m.castShadow = m.receiveShadow = true; g.add(m); }); g.position.set(side * 5.4, FY + .3, z); S.scene.add(g); columns.push(g); }
        /* architrave over each row, the ceiling and its beams */
        for (const side of [-1, 1]) add(new T.BoxGeometry(1.9, 1.3, 40), stoneM, v1.set(side * 5.4, CY - .15, -21));
        add(new T.PlaneGeometry(14, 60), new T.MeshStandardMaterial({ color: "#e3d2b4", roughness: .8, side: T.DoubleSide }), v1.set(0, CY + .5, -30), false).rotation.x = Math.PI / 2;
        for (let i = 0; i < 12; i++) add(new T.BoxGeometry(11.5, .5, .6), stoneM, v1.set(0, CY + .2, -5 - i * 4.6), false);
        /* chequered floor */
        const fl = canvasTex(1024, 1024, (x, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? "#3b3a36" : V.floor; x.fillRect(i * 128, j * 128, 128, 128); } x.strokeStyle = "rgba(0,0,0,.25)"; x.lineWidth = 3; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, h); x.moveTo(0, i * 128); x.lineTo(w, i * 128); x.stroke(); } });
        fl.wrapS = fl.wrapT = T.RepeatWrapping; fl.repeat.set(4, 9); add(new T.PlaneGeometry(36, 80), new T.MeshStandardMaterial({ map: fl, roughness: .28, metalness: .05 }), v1.set(0, FY, -30), false).rotation.x = -Math.PI / 2;
        /* left: a terracotta wall; right: a low balustrade, then the sea and sky */
        add(new T.PlaneGeometry(70, 22), new T.MeshStandardMaterial({ color: V.wall, roughness: .9 }), v1.set(-8.5, 0, -30), false).rotation.y = Math.PI / 2;
        add(new T.BoxGeometry(.5, 1.6, 60), stoneM, v1.set(8.2, FY + .8, -32));
        const sky = canvasTex(1024, 2048, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#2f6fc0"); g.addColorStop(.45, V.sky); g.addColorStop(.6, "#e9f1f4"); g.addColorStop(.6, V.sea); g.addColorStop(1, "#14506d"); x.fillStyle = g; x.fillRect(0, 0, w, h);
          x.fillStyle = "rgba(255,255,255,.5)"; const R = M.rng(8); for (let i = 0; i < 40; i++) { x.beginPath(); x.ellipse(R() * w, 300 + R() * 700, 40 + R() * 140, 8 + R() * 18, 0, 0, 7); x.fill(); } for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(255,255,255,${.1 + R() * .3})`; x.fillRect(R() * w, h * .6 + R() * h * .4, 6 + R() * 30, 2); } });
        add(new T.PlaneGeometry(130, 120), new T.MeshBasicMaterial({ map: sky, toneMapped: false, fog: false }), v1.set(0, (960 - 1180) / 100 * (S.D + 64) / S.D, -64), false);

        /* the frieze with the carved words, in front of the colonnade */
        const word = String(V.word).toUpperCase(), FW = 13.2, FH = 2.35;
        const ftex = (mode) => canvasTex(2640, 470, (x, w, h) => { if (mode === "map") { x.fillStyle = "#e8dcc6"; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(255,255,255,.25)"); g.addColorStop(.12, "rgba(0,0,0,0)"); g.addColorStop(.88, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.3)"); x.fillStyle = g; x.fillRect(0, 0, w, h); }
            else { x.fillStyle = mode === "bump" ? "#fff" : "#000"; x.fillRect(0, 0, w, h); }
            x.font = '700 230px Cinzel'; x.textAlign = "center"; x.textBaseline = "middle"; const k = Math.min(1, (w - 220) / x.measureText(word).width); x.save(); x.translate(w / 2, h / 2 + 10); x.scale(k, 1);
            if (mode === "map") { x.fillStyle = "rgba(60,45,30,.55)"; x.fillText(word, 3, 6); x.fillStyle = "#9c8a70"; x.fillText(word, 0, 0); } else if (mode === "bump") { x.filter = "blur(3px)"; x.fillStyle = "#000"; x.fillText(word, 0, 0); } else { x.fillStyle = "#fff"; x.fillText(word, 0, 0); } x.restore();
            if (mode === "map") { x.fillStyle = "rgba(90,70,50,.35)"; for (const y of [26, h - 32]) x.fillRect(0, y, w, 7); } }, mode === "map");
        const fm = new T.MeshStandardMaterial({ map: ftex("map"), bumpMap: ftex("bump"), bumpScale: 6, roughness: .62 }), sideM = new T.MeshStandardMaterial({ color: "#e2d5bd", roughness: .7 });
        frieze = new T.Group(); const fb = new T.Mesh(new T.BoxGeometry(FW, FH, 1.1), [sideM, sideM, sideM, sideM, fm, sideM]); fb.castShadow = fb.receiveShadow = true; frieze.add(fb);
        const cornice = new T.Mesh(new T.BoxGeometry(FW + .6, .32, 1.5), sideM); cornice.position.y = FH / 2 + .14; cornice.castShadow = true; frieze.add(cornice);
        gildU = { gm: { value: ftex("mask") }, uG: { value: -1 }, uGl: { value: -1 } };
        const gild = new T.Mesh(new T.PlaneGeometry(FW, FH), new T.ShaderMaterial({ uniforms: gildU, transparent: true, depthWrite: false, toneMapped: false, vertexShader: "varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
          fragmentShader: "uniform sampler2D gm; uniform float uG, uGl; varying vec2 vU; void main(){ float m=texture2D(gm,vU).r, on=smoothstep(0.,.08,uG-vU.x); float sh=.6+.4*smoothstep(.3,.7,vU.y); vec3 g=vec3(.96,.66,.2)*sh+vec3(1.,.92,.6)*exp(-pow((vU.x-uGl)*9.,2.))*.9+vec3(1.,.6,.15)*exp(-pow((vU.x-uG)*30.,2.)); float a=m*on; gl_FragColor=vec4(g*a,a); }" }));
        gild.position.z = .556; frieze.add(gild); S.scene.add(frieze); frieze.FH = FH;

        /* two near columns that slide in at the edges on the hit */
        for (const side of [-1, 1]) { const g = new T.Group(); parts.forEach((pg) => { const m = new T.Mesh(pg, stoneM); m.castShadow = true; m.receiveShadow = true; g.add(m); }); g.position.set(side * 7, FY + .3, 2.6); S.scene.add(g); fronts.push(g); }

        /* the person's room, burnt away by the line, and the statue */
        SU = { pt: { value: pt }, pl: { value: pl }, hd: { value: new T.Vector4(540, 1000, 500, 700) }, uY: { value: 2000 }, uRad: { value: -1 }, uGlint: { value: -1 }, uFlash: { value: 0 }, uSun: { value: 1 }, uStone: { value: disp(V.stone) }, uGold: { value: disp(V.gold) } };
        cover = new T.Mesh(new T.PlaneGeometry(S.W / 100, S.H / 100), new T.ShaderMaterial({ uniforms: SU, vertexShader: VS, fragmentShader: COVER, transparent: true, premultipliedAlpha: true, toneMapped: false, depthWrite: true }));
        cover.position.z = -.06; cover.scale.setScalar(S.sizeAt(-.06) * 1.02); cover.renderOrder = 5; S.scene.add(cover);
        statue = new T.Mesh(new T.PlaneGeometry(S.W / 100, S.H / 100), new T.ShaderMaterial({ uniforms: SU, vertexShader: VS, fragmentShader: STATUE, transparent: true, premultipliedAlpha: true, toneMapped: false, depthWrite: false }));
        statue.position.z = .03; statue.scale.setScalar(S.sizeAt(.03) * 1.02); statue.renderOrder = 6; S.scene.add(statue);

        /* chips of stone and gold, dust in the sun */
        chips = new T.InstancedMesh(new T.TetrahedronGeometry(.08), new T.MeshStandardMaterial({ color: "#ffffff", roughness: .5, metalness: .2, flatShading: true }), 90); chips.frustumCulled = false; S.scene.add(chips);
        const R = M.rng(12); for (let i = 0; i < 90; i++) { const gold = i >= 55; chipD.push({ gold, a: R() * 6.283, sp: 3 + R() * 7, vy: 2 + R() * 6, vz: 2 + R() * 9, s: .5 + R() * 1.6, r: R() * 20, x: (R() - .5) * 6, y: (R() - .2) * 9, d: R() * .1 }); chips.setColorAt(i, col3(gold ? "#f4b63c" : ["#efe7da", "#d9cfbf", "#c9bfae"][i % 3])); }
        motes = new T.InstancedMesh(new T.IcosahedronGeometry(.03, 1), new T.MeshBasicMaterial({ color: "#fff1cf", transparent: true, opacity: .8 }), 70); motes.frustumCulled = false; S.scene.add(motes);
        for (let i = 0; i < 70; i++) moteD.push({ x: (R() - .5) * 12, y: (R() - .5) * 18, z: -6 + R() * 12, s: .6 + R() * 2, p: R() * 6.28 });
      },
      update(t, S) {
        if (S.IN.person && ptN !== S.IN.n) { ptN = S.IN.n; pt.image = S.IN.person; pt.needsUpdate = true; if (S.IN.plate) { pl.image = S.IN.plate; pl.needsUpdate = true; } }
        const h = S.head; SU.hd.value.set(cl(h.x, 150, 930), cl(h.y, 300, 1600), cl(h.w, 200, 800), cl(h.h, 260, 1000));
        const y = frontY(t); SU.uY.value = y; cover.visible = y > -110;
        SU.uRad.value = t > H2 - .02 ? 3.2 * (1 - Math.exp(-(t - H2 + .02) * 3.2)) : -1; SU.uGlint.value = t > C2 ? prog(t, C2, C2 + .55) : -1;
        SU.uFlash.value = (t >= HIT ? .22 * Math.exp(-(t - HIT) * 9) : 0) + (t >= H2 ? .12 * Math.exp(-(t - H2) * 10) : 0); SU.uSun.value = 1 + .18 * Math.exp(-Math.abs(t - C1) * 7) + .1 * smooth(t, 1.5, 2.2);

        /* frieze: just behind the head, the words gild from the left on the second hit */
        const FT = cl(470 + .25 * (cl(h.top, 240, 1100) - 470), 380, 640), fz = -2.4, fk = S.sizeAt(fz), fy = cl(FT - 40 - frieze.FH * 50, 240 + frieze.FH * 50, 600);
        frieze.position.copy(S.at(540, fy, fz)); frieze.scale.setScalar(fk * (1 + .01 * ring(t - H2, 8, 20))); frieze.rotation.set(0, 0, 0);
        gildU.uG.value = t > H2 ? lerp(-.05, 1.15, M.inOut(prog(t, H2, H2 + .7))) : -1; gildU.uGl.value = t > C2 ? lerp(-.2, 1.3, prog(t, C2, C2 + .5)) : -1;

        /* near columns slide in from the sides with the hit */
        fronts.forEach((g, i) => { const s = i ? 1 : -1, u = t - (HIT - .12), k = u > 0 ? spring(u, 8, 13) : 0; g.position.x = s * lerp(8.5, 4.75, Math.min(1.05, k)); g.visible = u > 0; });

        /* chips burst off the statue on the hit, gold ones on the second */
        const R0 = S.at(cl(h.x, 150, 930), cl(h.y, 300, 1600), 0);
        chipD.forEach((d, i) => { const t0 = d.gold ? H2 + d.d : HIT - .02 + d.d, u = t - t0; if (u < 0 || u > 1.4) { m4.makeScale(0, 0, 0); chips.setMatrixAt(i, m4); return; }
          v1.set(R0.x + d.x + Math.cos(d.a) * d.sp * u, R0.y + d.y + d.vy * u - 9 * u * u, d.vz * u); e1.set(d.r * u, d.r * u * 1.3, d.a); q1.setFromEuler(e1); sc.setScalar(d.s * (1 - u / 1.4)); m4.compose(v1, q1, sc); chips.setMatrixAt(i, m4); });
        chips.instanceMatrix.needsUpdate = true;
        moteD.forEach((d, i) => { v1.set(d.x + .3 * Math.sin(t * .7 + d.p), d.y + ((t * .35 + d.p) % 4) - 2, d.z); m4.compose(v1, q1.identity(), sc.setScalar(d.s * smooth(t, .2, 1.2))); motes.setMatrixAt(i, m4); }); motes.instanceMatrix.needsUpdate = true;
      },
      after(t) { const a = (t >= HIT ? 9 * Math.exp(-(t - HIT) * 10) : 0) + (t >= H2 ? 8 * Math.exp(-(t - H2) * 10) : 0) + [C1, C2].reduce((s, h) => s + (t >= h ? 2.5 * Math.exp(-(t - h) * 15) : 0), 0), z = 1 + .03 * smooth(t, 1.6, 3.7) + .012 * Math.exp(-Math.max(0, t - HIT) * 7) * (t > HIT ? 1 : 0);
        document.getElementById("shake").style.transform = `translate(${(a * Math.sin(t * 97)).toFixed(2)}px,${(a * Math.cos(t * 121)).toFixed(2)}px) scale(${z.toFixed(5)})`; },
    };
  },
});
