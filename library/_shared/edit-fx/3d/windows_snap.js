/* windows_snap: a desktop window is thrown open behind the person and fills the room, then messy app windows pop up all over it
   (in front and behind, each with its own badly named file), jitter and pile up while a chunky 3D cursor hunts around. On the
   big hit the cursor clicks: the camera pulls back, every window whips into a tidy grid (a wall behind the person and a console
   in front), and their contents line up into one poster with the headline. A colour wave flips every window over on the small
   hit, a finished window playing this very shot pops up in front on the second hit, and the cursor taps it on the last small hit.
   Original work. Contract: README.md here. */
Stage3D.define("windows_snap", {
  duration: 3.7,
  fonts: [["Archivo WS", "../../../themes/editorial/fonts/files/Archivo-Variable.ttf", { weight: "100 900", stretch: "62% 125%" }]],
  /* after the pull-back the picture of the person is smaller than the frame: its side edges are feathered */
  css: "#person{-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 110px,#000 970px,transparent 1080px);mask-image:linear-gradient(90deg,transparent 0,#000 110px,#000 970px,transparent 1080px)}",
  defaults: {
    line1: "JUST ONE", line2: "PROMPT.",       // the headline the windows line up into (about 9 letters a line)
    done: "reel_done",                          // name of the finished window
    names: "final_v2|final_final|REAL_final|use_this_one|draft (copy)|captions_old|untitled 7|final_FINAL|old_old|cut_maybe|no_not_this|fixed?|export_new|final_ok",
    cobalt: "#2447D6", butter: "#FFE08A", tomato: "#E5432D", cream: "#FFF6E4", ink: "#14182B", mint: "#8FD3B0",
  },
  setup(V, M) {
    const T = THREE, { canvasTex } = Stage3D, { cl, lerp, ring, hash, outExpo } = M, PI = Math.PI, U = 100;
    const HIT = 1.70, WAVE = 2.16, DONE = 2.62, LAST = 3.07;
    const sm = (t, a, b) => M.smooth(t, a, b), outBack = (x, o = 1.7) => M.outBack(x, o), v3 = (x, y, z) => new T.Vector3(x, y, z);
    let S0; const at = (px, py, z, o) => { const p = S0.at(px, py, z); return o ? o.copy(p) : p; }, depthK = (z) => S0.sizeAt(z);
    const C = V, mix = (a, b, k) => "#" + new T.Color(a).lerp(new T.Color(b), k).getHexString();

    /* ---------- poster art: one picture in screen px, every window shows its own crop of it ---------- */
    const WALL_A = { bg: C.tomato, sun: mix(C.tomato, C.ink, .26), l1: C.cream, l2: C.butter, s: [C.butter, C.cream, C.mint], bar: 0, tx: C.cream };
    const WALL_B = { bg: C.butter, sun: C.cream, l1: C.ink, l2: C.tomato, s: [C.tomato, C.mint, C.cobalt], bar: 0, tx: C.cream };
    const FRONT_A = { bg: C.butter, sun: C.cream, l1: C.ink, l2: C.ink, s: [C.cream, C.tomato, C.ink], bar: C.ink, tx: C.cream };
    const FRONT_B = { bg: C.tomato, sun: C.butter, l1: C.cream, l2: C.cream, s: [mix(C.tomato, C.ink, .22), C.butter, C.cream], bar: C.ink, tx: C.cream };
    const MESS = [
      { bg: C.butter, sun: C.tomato, l1: C.ink, l2: C.tomato, s: [C.tomato, C.cobalt, C.ink], bar: C.ink, tx: C.cream },
      { bg: C.tomato, sun: C.butter, l1: C.cream, l2: C.ink, s: [C.cream, C.butter, C.ink], bar: C.cream, tx: C.ink },
      { bg: C.cream, sun: C.mint, l1: C.cobalt, l2: C.tomato, s: [C.cobalt, C.tomato, C.butter], bar: C.tomato, tx: C.cream },
      { bg: C.mint, sun: C.cream, l1: C.ink, l2: C.cobalt, s: [C.ink, C.tomato, C.cream], bar: C.ink, tx: C.cream },
      { bg: C.ink, sun: C.tomato, l1: C.butter, l2: C.mint, s: [C.butter, C.mint, C.tomato], bar: C.butter, tx: C.ink }];
    const L1 = { y: 463, h: 234, f: "900 condensed" }, L2 = { y: 750, h: 234, f: "900 extra-condensed" }, LX = 72, LW = 880;
    const FONT = '"Archivo WS"';
    function line(c, s, L, col) {
      c.save(); const px = L.h / .686; c.font = `${L.f} ${px}px ${FONT}`; c.letterSpacing = "-4px"; c.wordSpacing = "34px"; c.textBaseline = "alphabetic"; const m = c.measureText(s), w = m.actualBoundingBoxRight + m.actualBoundingBoxLeft;
      c.translate(LX, L.y); c.scale(LW / w, 1); c.fillStyle = col; c.fillText(s, m.actualBoundingBoxLeft, 0); c.restore();
    }
    const meas = document.createElement("canvas").getContext("2d");
    /* x of the gap between two letters nearest to x0: the upright gutters fall there, so no letter is cut lengthwise */
    function gapNear(s, L, x0) {
      const c = meas; c.save(); c.font = `${L.f} ${L.h / .686}px ${FONT}`; c.letterSpacing = "-4px"; c.wordSpacing = "34px"; const m = c.measureText(s), k = LW / (m.actualBoundingBoxRight + m.actualBoundingBoxLeft); let best = x0, d = 1e9;
      for (let i = 1; i < s.length; i++) { if (s[i] === " ") continue; const sp = s[i - 1] === " ", x = LX + k * (c.measureText(s.slice(0, i)).width + m.actualBoundingBoxLeft - 2 - (sp ? c.measureText(" ").width / 2 : 0)); if (Math.abs(x - x0) < d) { d = Math.abs(x - x0); best = x; } }
      c.restore(); return Math.round(best);
    }
    function poster(c, p, front) {
      c.fillStyle = p.bg; c.fillRect(-400, -400, 2000, 2800);
      const disc = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
      if (!front) {
        for (let i = 0; i < 9; i++) { c.fillStyle = p.s[i % 3]; c.beginPath(); c.arc(43 + 126 * i, 176, 50, PI, 0); c.fill(); }          // a row of half suns in the top strip
        c.save(); c.beginPath(); c.rect(-99, 771, 1400, 1200); c.clip(); for (let i = 0; i < 5; i++) disc(540, 1180, 660 - i * 78, i % 2 ? p.bg : i % 4 ? p.s[0] : p.sun); c.restore();   // rings around the head
        line(c, V.line1, L1, p.l1); line(c, V.line2, L2, p.l2);
      } else {
        /* rows of rainbow arches that run on from window to window */
        for (let j = 0; j < 9; j++) for (let i = -1; i < 6; i++) { c.save(); c.beginPath(); c.rect(-400, 1076 + j * 118, 2000, 118); c.clip(); const x = i * 236 + (j % 2) * 118 + 115, y = 1194 + j * 118; disc(x, y, 112, p.s[0]); disc(x, y, 82, p.bg); disc(x, y, 54, j % 2 ? p.s[1] : p.s[2]); disc(x, y, 24, p.bg); c.restore(); }
      }
    }
    const grain = document.createElement("canvas"); grain.width = grain.height = 256;
    { const r = M.rng(4242), g = grain.getContext("2d"), d = g.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const w = r() > .5 ? 255 : 10; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = w; d.data[i * 4 + 3] = Math.pow(r(), 3) * 62; } g.putImageData(d, 0, 0); }
    const BAR = 46, SLIM = 36;
    const rrc = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
    /* the face picture of a window; o.x, y, w, h = its place in the poster */
    function winFace(o, p, name, paint) {
      const Sx = 2; return canvasTex(Math.round(o.w * Sx), Math.round(o.h * Sx), (c, cw, ch) => { c.scale(Sx, Sx);
        c.save(); if (paint) paint(c); else { c.translate(-o.x, -o.y); poster(c, p, o.front); } c.restore();
        const b = o.bar || (p.bar ? BAR : SLIM), g = c.createLinearGradient(0, b, 0, b + 13); g.addColorStop(0, p.bar ? "rgba(10,12,30,.42)" : "rgba(10,12,30,.2)"); g.addColorStop(1, "rgba(10,12,30,0)"); c.fillStyle = g; c.fillRect(0, b, o.w, 13);
        c.globalAlpha = p.bar ? 1 : .13; c.fillStyle = p.bar || C.ink; c.fillRect(0, 0, o.w, b); c.globalAlpha = 1;            // on the poster wall the print runs on through the title bars
        c.fillStyle = "rgba(255,255,255,.2)"; c.fillRect(0, 0, o.w, 2.5); c.fillStyle = "rgba(0,0,0,.25)"; c.fillRect(0, b - 2, o.w, 2);
        /* our own window controls: one pill, one small square */
        const q = b * .40, pad = 18 + (o.x < 0 ? 22 : 0); if (!p.bar) { c.fillStyle = C.ink; rrc(c, o.w - 32 - q * 3, (b - q) / 2 - 5, q * 3 + 21, q + 10, 8); } c.fillStyle = p.tx; rrc(c, o.w - 17 - q, (b - q) / 2, q, q, 4); c.globalAlpha = .55; rrc(c, o.w - 26 - q * 3, (b - q) / 2, q * 2, q, q / 2); c.globalAlpha = 1;
        c.font = `800 ${(b * .54).toFixed(1)}px ${FONT}`; c.textBaseline = "middle"; const room = o.w - 42 - pad - q * 3, tw = c.measureText(name).width; c.fillStyle = p.tx; c.save(); c.translate(pad, b / 2 + 1); if (tw > room) c.scale(room / tw, 1); if (p.bar) c.fillText(name, 0, 0); c.restore();
        c.globalCompositeOperation = "overlay"; c.globalAlpha = .75; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = c.createPattern(grain, "repeat"); c.fillRect(0, 0, cw, ch); });
    }

    /* ---------- windows as bevelled slabs ---------- */
    const rrShape = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, PI / 2, PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, PI, PI * 1.5); return s; };
    const geoC = {}, TH = .15, BV = .035;
    function geos(w, h) {
      const id = w + "x" + h; if (geoC[id]) return geoC[id]; const a = w / U, b = h / U;
      const body = new T.ExtrudeGeometry(rrShape(a - BV * 2, b - BV * 2, .19), { depth: TH, bevelEnabled: true, bevelSize: BV, bevelThickness: BV, bevelSegments: 3, curveSegments: 8 }); body.translate(0, 0, -TH / 2);
      const f = new T.ShapeGeometry(rrShape(a - BV * 2 - .01, b - BV * 2 - .01, .185), 8), p = f.attributes.position, u = f.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / a + .5, p.getY(i) / b + .5);
      return (geoC[id] = { body, f });
    }
    let bodies, bodyM;
    const faceM = (m) => new T.MeshStandardMaterial({ map: m, roughness: .78, metalness: 0, envMapIntensity: .3 });
    function slab(o, mf, mb, body) {
      const g = new T.Group(), k = geos(o.w, o.h), b = new T.Mesh(k.body, body), f = new T.Mesh(k.f, faceM(mf)), r = new T.Mesh(k.f, faceM(mb)); b.castShadow = b.receiveShadow = f.receiveShadow = r.receiveShadow = true;
      f.position.z = TH / 2 + BV + .004; r.position.z = -f.position.z; r.rotation.y = PI; g.add(b, f, r); S0.scene.add(g); g.f = f; g.r = r; return g;
    }
    /* the tidy layout (screen px): a wall behind the person in 3 columns, a console in front at the left and the bottom */
    const ZW = -4.2, ZF = 1.9, cell = (x, y, w, h) => ({ x, y, w, h, front: false }), fcell = (x, y, w, h) => ({ x, y, w, h, front: true });
    /* o: tidy place; m: messy place [x, y, scale, z, rx, ry, rz]; n: pop order */
    const WIN = [
      { o: cell(43, 36, 240, 141), m: [215, 120, 1.9, -5.2, .10, .26, -.10], n: 1 }, { o: cell(293, 36, 494, 141), m: [560, 60, 1.1, -7.6, -.14, -.12, .07], n: 6 }, { o: cell(797, 36, 240, 141), m: [905, 130, 1.9, -4.6, .12, -.28, .12], n: 3 },
      { o: cell(43, 187, 240, 285), m: [122, 560, 1.26, 1.4, .06, .34, .13], n: 10 }, { o: cell(293, 187, 242, 137), m: [330, 300, 1.75, -2.9, -.16, .18, .12], n: 8 }, { o: cell(293, 333, 242, 139), m: [215, 430, 1.6, -8.6, .1, .2, .2], n: 17 }, { o: cell(545, 187, 242, 285), m: [640, 290, 1.3, -2.2, .16, -.16, -.13], n: 13 }, { o: cell(797, 187, 240, 137), m: [960, 370, 1.7, -3.4, -.1, -.2, -.16], n: 16 }, { o: cell(797, 333, 240, 139), m: [960, 620, 1.75, 2.4, -.08, -.34, -.11], n: 12 },
      { o: cell(43, 482, 240, 137), m: [120, 790, 1.7, -3.9, .05, .30, -.14], n: 4 }, { o: cell(43, 628, 240, 139), m: [120, 950, 1.6, -2.4, -.06, .26, .16], n: 15 }, { o: cell(293, 482, 494, 285), m: [840, 470, .92, -6.4, -.1, -.2, -.16], n: 22 }, { o: cell(797, 482, 240, 285), m: [960, 860, 1.25, -5.6, .08, -.24, .1], n: 5 },
      { o: cell(43, 777, 240, 393), m: [430, 480, 1.0, -9.6, -.06, .2, .3], n: 23 }, { o: cell(293, 777, 494, 393), m: [150, 1090, .72, -1.5, .06, .24, .1], n: 19 }, { o: cell(797, 777, 240, 191), m: [985, 1060, 1.5, -1.4, .1, -.3, -.2], n: 14 }, { o: cell(797, 978, 240, 192), m: [760, 180, 1.2, -9.9, 0, .2, .2], n: 20 },
      { o: fcell(-16, 1176, 262, 214), m: [160, 1330, 1.36, 2.9, -.14, .24, -.13], n: 2 }, { o: fcell(-16, 1404, 262, 214), m: [330, 1640, 1.42, 4.3, -.22, .12, .16], n: 9 },
      { o: fcell(-16, 1632, 262, 214), m: [120, 1790, 1.4, 5.2, -.2, .2, -.1], n: 18 }, { o: fcell(260, 1632, 538, 214), m: [640, 1500, .84, 3.3, -.16, -.08, -.07], n: 7 }, { o: fcell(812, 1724, 284, 122), m: [925, 1330, 1.34, 1.9, -.1, -.26, .14], n: 0 },
      { o: fcell(-16, 1860, 400, 200), m: [960, 1620, 1.0, 5.0, -.2, -.2, -.16], n: 11 }, { o: fcell(398, 1860, 262, 200), m: [560, 1790, 1.5, 5.9, -.25, .06, .08], n: 24 }, { o: fcell(674, 1860, 422, 200), m: [830, 1810, 1.0, 6.6, -.2, -.16, .12], n: 21 }];
    const NW = WIN.length, CLICK = [560, 1735], HAND = [930, 1700], names = String(V.names).split("|").filter(Boolean);
    const DW = { x: 742, y: 1300, w: 300, h: 318, bar: 64, front: true };          // the finished window: right of the chin, in front
    const E = new T.Euler(), Q = new T.Quaternion(), QPI = new T.Quaternion().setFromAxisAngle(v3(0, 1, 0), PI), tv = v3(), tw = v3(), tu = v3();
    const done = {}; let cur, shock, spl = [], desk, deskUV, flash;

    function buildWindows() {
      for (const [y0, L, s] of [[187, L1, V.line1], [482, L2, V.line2]]) for (const e of [288, 540, 792]) { const g = gapNear(s, L, e); for (const { o } of WIN) if (!o.front && o.y >= y0 && o.y < y0 + 280 && !o["c" + e]) { if (Math.abs(o.x + o.w + 5 - e) < 14) { o.w = g - 5 - o.x; o["c" + e] = 1; } else if (Math.abs(o.x - 5 - e) < 14) { o.w += o.x - g - 5; o.x = g + 5; o["c" + e] = 1; } } }
      WIN.forEach((w, i) => {
        const o = w.o, f = o.front, A = f ? FRONT_A : WALL_A, B = f ? FRONT_B : WALL_B, nm = names.length ? names[w.n % names.length] : "";
        w.tm = winFace(o, MESS[(w.n * 3 + (w.n > 9)) % 5], nm); w.ta = winFace(o, A, nm); w.tb = winFace(o, B, nm); w.g = slab(o, w.tm, w.ta, bodies[f ? 0 : w.n % 5]);
        w.cx = o.x + o.w / 2; w.cy = o.y + o.h / 2; w.pop = .10 + 1.22 * Math.pow(w.n / (NW - 1), .86);
        /* whip: the headline rows land first, left to right, then the rest */
        w.go = HIT + (f ? .03 + (w.cx / 1080) * .06 + ((w.cy - 1176) / 1000) * .05 : (w.cx / 1080) * .06 + ((w.cy - 100) / 1100) * .07); w.dur = .25 + hash(i, 3) * .03; w.land = w.go + w.dur;
        w.wave = WAVE - .02 + (Math.hypot(w.cx - HAND[0], w.cy - HAND[1]) / 1300) * .17; w.sd = i; w.spin = hash(i, 9) > .5 ? 1 : -1;
      });
    }
    /* where a window is in the mess at time t: [x, y, scale, z, rx, ry, rz] */
    function messAt(w, t, o) {
      const a = t - w.pop, m = w.m, i = w.sd; let x = m[0], y = m[1], rz = m[6], s = m[2] * (a <= 0 ? 0 : outBack(a / .26, 2.1)), rx = m[4], ry = m[5];
      const f = 1 - outExpo(a / .34); y += f * 150; rz += f * (hash(i, 1) - .5) * 1.1; ry += f * .5 * Math.sign(ry || 1); rx -= f * .5;
      for (const q of WIN) { const g = t - q.pop; if (q === w || g <= 0 || q.n < w.n) continue; const dx = m[0] - q.m[0], dy = m[1] - q.m[1], d = Math.hypot(dx, dy) + 1; if (d > 520) continue; const p = 1 - d / 520, sh = ring(g, 9, 26) * 30 * p; x += (dx / d) * sh; y += (dy / d) * sh; rz += ring(g, 8, 24) * .07 * p * (dx > 0 ? -1 : 1); }   // each new one bumps its neighbours
      const j = sm(t, .55, 1.5) * (1 - sm(t, 1.56, 1.64)), fr = Math.floor(t * 30 + .01); x += (hash(i, fr) - .5) * 11 * j; y += (hash(i, fr + 500) - .5) * 11 * j; rz += (hash(i, fr + 900) - .5) * .028 * j;
      x += Math.sin(t * 2.1 + i) * 9; y += Math.cos(t * 1.7 + i * 2) * 9; ry += Math.sin(t * 2.4 + i * 1.3) * .07; rx += Math.sin(t * 2 + i) * .05;
      const an = sm(t, 1.52, 1.69); x += (x - 545) * .07 * an; y += (y - 900) * .05 * an; rz *= 1 + .5 * an; s *= 1 - .05 * an;    // breathe in before the click
      o[0] = x; o[1] = y; o[2] = s; o[3] = m[3]; o[4] = rx; o[5] = ry; o[6] = rz; return o;
    }

    function build(S) {
      S0 = S;
      /* the light of a blue studio, for the reflections; a cool rim light */
      { const e = new T.Scene(), box = (w, h, x, y, z, p, c = "#ffffff") => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(p), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
        e.add(new T.Mesh(new T.SphereGeometry(60, 32, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 p;void main(){float k=smoothstep(-.6,.8,p.y);gl_FragColor=vec4(mix(vec3(.10,.13,.26),vec3(.46,.50,.62),k),1.);}" })));
        box(22, 16, -24, 26, 18, 5.5, "#fff4e2"); box(6, 34, 32, 6, 14, 5, "#eef2ff"); box(34, 5, 0, 34, -16, 5); box(9, 20, -34, 2, -10, 2.2, "#dfe6ff"); box(30, 8, 0, 8, 40, .7, "#fff8ec");
        S.scene.environment = new T.PMREMGenerator(S.R).fromScene(e, .02).texture;
        const rim = new T.DirectionalLight("#cfdcff", .9); rim.position.set(12, 4, -5); S.scene.add(rim); }
      bodyM = (c) => new T.MeshStandardMaterial({ color: c, roughness: .34, metalness: 0, envMapIntensity: .9 }); bodies = [C.cream, C.butter, C.cream, C.mint, C.cream].map(bodyM);
      /* the desktop: a window of its own, thrown open and maximised behind everything (its picture stays put, the frame grows) */
      const dz = -10.5, dk = depthK(dz);
      const dt = canvasTex(620, 1040, (c, w, h) => { c.scale(.5, .5); c.fillStyle = C.cobalt; c.fillRect(0, 0, 1240, 2080);
        c.fillStyle = mix(C.cobalt, C.ink, .12); c.beginPath(); c.moveTo(-40, 1380); c.bezierCurveTo(260, 1180, 420, 1500, 720, 1330); c.bezierCurveTo(1020, 1160, 1120, 1010, 1300, 1100); c.lineTo(1300, 2120); c.lineTo(-40, 2120); c.fill();
        c.fillStyle = mix(C.cobalt, C.ink, .25); c.beginPath(); c.moveTo(-40, 1640); c.bezierCurveTo(200, 1500, 520, 1760, 800, 1600); c.bezierCurveTo(1080, 1440, 1180, 1440, 1300, 1500); c.lineTo(1300, 2120); c.lineTo(-40, 2120); c.fill();
        c.fillStyle = mix(C.cobalt, "#ffffff", .1); c.beginPath(); c.arc(1010, 330, 300, 0, 7); c.fill(); c.fillStyle = mix(C.cobalt, "#ffffff", .16); c.beginPath(); c.arc(1010, 330, 196, 0, 7); c.fill();
        let g = c.createRadialGradient(372, 458, 10, 372, 458, 820); g.addColorStop(0, "rgba(150,180,255,.46)"); g.addColorStop(1, "rgba(150,180,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 1240, 2080);
        g = c.createRadialGradient(520, 790, 690, 520, 790, 1500); g.addColorStop(0, "rgba(8,14,60,0)"); g.addColorStop(1, "rgba(8,14,60,.62)"); c.fillStyle = g; c.fillRect(0, 0, 1240, 2080);
        c.fillStyle = C.ink; c.fillRect(0, 0, 1240, 74); c.fillStyle = C.butter; rrc(c, 1240 - 104 - 66, 22, 66, 30, 15); c.fillStyle = C.tomato; rrc(c, 1240 - 52 - 30, 22, 30, 30, 8); });
      desk = new T.Group(); desk.position.z = dz; S.scene.add(desk); deskUV = { dk };
      desk.face = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ map: dt })); desk.face.renderOrder = -20; desk.add(desk.face);
      desk.rim = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: C.cream })); desk.rim.renderOrder = -21; desk.rim.position.z = -.01; desk.add(desk.rim);
      const ft = canvasTex(256, 256, (c, w, h) => { const g = c.createRadialGradient(128, 128, 4, 128, 128, 128); g.addColorStop(0, "rgba(255,240,200,.9)"); g.addColorStop(.45, "rgba(255,224,138,.35)"); g.addColorStop(1, "rgba(255,224,138,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h); });
      flash = new T.Mesh(new T.PlaneGeometry(15.2 * dk, 15.2 * dk), new T.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); flash.position.copy(at(560, 1280, dz + .1)); flash.renderOrder = -19; S.scene.add(flash);

      buildWindows();
      /* the finished window: plays this very shot */
      const tex = winFace(DW, { bar: C.ink, tx: C.cream }, V.done, (c) => { c.fillStyle = C.mint; c.fillRect(0, 0, DW.w, DW.h); });
      done.g = slab(DW, tex, tex, bodyM(C.mint));
      { const a = DW.w / U - .2, b = (DW.h - DW.bar) / U - .1, g = new T.PlaneGeometry(a, b), u = g.attributes.uv, asp = (a / b) * (1920 / 1080), vh = 1 / asp, v0 = cl(.47 - vh / 2, 0, 1 - vh);
        for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i), v0 + u.getY(i) * vh);
        const sc = new T.Mesh(g, new T.MeshBasicMaterial({ map: S.footage.tex, toneMapped: false })); sc.position.set(0, -DW.bar / U / 2 + .02, TH / 2 + BV + .01); done.g.add(sc); }
      const s = new T.Shape(); s.moveTo(-.24, -.30); s.quadraticCurveTo(-.24, -.40, -.15, -.35); s.lineTo(.36, -.06); s.quadraticCurveTo(.45, 0, .36, .06); s.lineTo(-.15, .35); s.quadraticCurveTo(-.24, .40, -.24, .30); s.closePath();
      done.play = new T.Group(); const ex = (b, d, c, z) => { const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: .04, bevelSegments: 5, curveSegments: 10 }), new T.MeshStandardMaterial({ color: c, roughness: .3 })); m.position.z = z; m.castShadow = true; done.play.add(m); };
      ex(.11, .04, C.ink, 0); ex(.05, .08, C.butter, .09); done.play.position.set(.95, -.95, .2); done.g.add(done.play);
      /* cursor: a thick sculpted arrow */
      cur = new T.Group(); S.scene.add(cur);
      { const P = [[0, 0], [.06, -1.62], [.46, -1.27], [.78, -1.93], [1.16, -1.75], [.86, -1.11], [1.36, -1.04]], sh = new T.Shape(), n = P.length;
        P.forEach((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), r = .12; const s1 = [p[0] + ((a[0] - p[0]) / la) * r, p[1] + ((a[1] - p[1]) / la) * r], e = [p[0] + ((b[0] - p[0]) / lb) * r, p[1] + ((b[1] - p[1]) / lb) * r]; if (i) sh.lineTo(s1[0], s1[1]); else sh.moveTo(s1[0], s1[1]); sh.quadraticCurveTo(p[0], p[1], e[0], e[1]); }); sh.closePath();
        const ex2 = (d, b, c, r) => { const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b * .9, bevelSegments: 6, curveSegments: 8 }), new T.MeshStandardMaterial({ color: c, roughness: r, envMapIntensity: 1 })); m.castShadow = true; return m; };
        const a = ex2(.22, .17, C.ink, .4), b = ex2(.16, .05, C.cream, .28); b.position.z = .36; b.receiveShadow = true; cur.add(a, b); }
      /* shock ring behind the person and click splinters in front */
      shock = new T.Mesh(new T.TorusGeometry(1, .034, 10, 96), new T.MeshStandardMaterial({ color: C.butter, emissive: C.butter, emissiveIntensity: .5, roughness: .4 })); S.scene.add(shock);
      const gm = new T.CapsuleGeometry(.075, .42, 6, 12); for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const m = new T.Mesh(gm, new T.MeshStandardMaterial({ color: [C.butter, C.cream, C.tomato][i % 3], roughness: .4 })); m.castShadow = true; m.userData = { k, i }; S.scene.add(m); spl.push(m); }
    }

    /* the desktop frame this frame: a rounded rect from small to bigger than the shot */
    function deskAt(t) {
      const k = outExpo((t - .02) / .36), dw = lerp(300, 1180, k), dh = lerp(240, 2110, k), cx = lerp(760, 540, k), cy = lerp(420, 960, k), r = lerp(46, 20, k), dk = deskUV.dk;
      desk.visible = t >= .02; if (!desk.visible) return; const key = Math.round(k * 2000); if (deskUV.key === key) return; deskUV.key = key;
      const shape = (w, h, rr) => { const g = new T.ShapeGeometry(rrShape(w / U * dk, h / U * dk, rr / U * dk), 6), p = g.attributes.position, u = g.attributes.uv;
        for (let i = 0; i < p.count; i++) { const sx = cx + p.getX(i) / dk * U, sy = cy - p.getY(i) / dk * U; u.setXY(i, (sx - (540 - 620)) / 1240, 1 - (sy - (960 - 1040)) / 2080); } return g; };
      desk.face.geometry.dispose(); desk.face.geometry = shape(dw, dh, r); desk.rim.geometry.dispose(); desk.rim.geometry = shape(dw + 16, dh + 16, r + 8);
      const c = at(cx, cy, -10.5); desk.position.x = c.x; desk.position.y = c.y;
    }
    /* [time, x, y, size, z, turn] of the cursor tip */
    const CK = [[0, 1150, 1500, .8, 7.6, 0], [.10, 900, 1280, .85, 7.6, .1], [.24, 190, 250, .85, 7.6, -.25], [.40, 880, 250, .85, 7.6, .2], [.56, 190, 1240, .9, 7.6, -.2], [.72, 820, 1480, .9, 7.6, .2], [.86, 250, 1480, .9, 7.6, -.2], [1.00, 905, 560, .9, 7.6, .25], [1.12, 160, 640, .9, 7.6, -.25], [1.24, 870, 1300, .95, 7.6, .2], [1.36, 300, 1700, 1.0, 7.6, -.1],
      [1.56, CLICK[0] + 10, CLICK[1] - 10, 1.55, 9, .05], [1.66, CLICK[0] + 10, CLICK[1] - 26, 1.66, 9.6, .08], [HIT, CLICK[0], CLICK[1], 1.34, 7, 0], [1.86, CLICK[0], CLICK[1] + 6, 1.34, 7.2, 0], [WAVE - .1, 930, 1730, 1.12, 5, .1], [2.4, 950, 1690, 1.1, 5, .12], [DONE - .05, 990, 1640, 1.0, 5, 0], [2.95, 985, 1636, 1.0, 5, 0], [3.8, 992, 1630, 1.05, 5, .03]];
    function cursorAt(t) {
      let i = 0; while (i < CK.length - 2 && t >= CK[i + 1][0]) i++; const a = CK[i], b = CK[i + 1], x = cl((t - a[0]) / (b[0] - a[0])), e = b[0] === HIT ? x * x * x : b[0] - a[0] > .5 ? x : x < .5 ? 8 * x ** 4 : 1 - Math.pow(-2 * x + 2, 4) / 2, L = (k) => lerp(a[k], b[k], e);
      const arc = t < 1.36 ? Math.sin(PI * e) * 70 * (i % 2 ? 1 : -1) : 0, z = L(4), id = sm(t, 2.95, 3.2), tap = (c, w) => Math.exp(-Math.pow((t - c) / w, 2)), press = tap(LAST + .01, .05) + tap(DONE, .05) + tap(WAVE, .045);
      at(L(1) + id * 4 * Math.sin(t * 3.1), L(2) + arc + id * 5 * Math.sin(t * 2.5), z, cur.position); cur.scale.setScalar(L(3) * depthK(z) * (1 - .12 * press) * (1 + ring(t - HIT, 9, 30) * .12));
      cur.rotation.set(-.2 - (t < HIT ? .25 * sm(t, 1.5, 1.66) : 0) - .1 * press, .30, L(5) + .13 + .03 * Math.sin(t * 2.2));
    }
    function bursts(t) {
      const a = t - HIT; shock.visible = a > 0 && a < .4; if (shock.visible) { const r = 15 * outExpo(a / .62); at(CLICK[0], CLICK[1] - 380, -2.4, shock.position); shock.scale.set(r, r, 4 + 18 * Math.pow(1 - a / .4, 1.2)); }
      for (const m of spl) { const { k, i } = m.userData, b = t - (k ? DONE : HIT), big = k ? .62 : 1.25, x = cl(b / (k ? .26 : .32)); m.visible = b > .004 && x < 1; if (!m.visible) continue;
        const an = k ? (i / 9) * PI * 2 + .3 : PI * (1.02 + (i / 8) * .96) + PI, r = (1 - Math.pow(1 - x, 3)) * 2.1 * big + .45 * big, s = big * (1 - x * x); at(k ? DW.x + DW.w / 2 : CLICK[0], k ? DW.y + DW.h / 2 : CLICK[1], k ? 2.5 : 4, m.position); m.position.x += Math.cos(an) * r; m.position.y += Math.sin(an) * r; m.rotation.set(0, 0, an - PI / 2); m.scale.set(s, s * 1.2, s); }
    }
    /* the person: a slow push-in on the face, then the camera pulls back at the click (a big face ends up smaller, under the headline) */
    const pose = (t, h) => {
      const w = h.w, P = w < 360 ? .92 : w < 480 ? lerp(.92, .74, (w - 360) / 120) : .74, fx = cl(h.x, 200, 880), fy = cl(h.y, 400, 1500);
      const a = 1 + .05 * sm(t, .1, 1.45) + .03 * sm(t, 1.5, 1.69), e = outExpo((t - HIT + .012) / .46), r = ring(t - HIT - .08, 7, 22) * .02 - .012 * sm(t, 2.1, 3.7);
      const s = lerp(a, P, e) - r; return [s, lerp(fx * (1 - a), 540 * (1 - P), e) + r * 540, lerp(fy * (1 - a), 1920 * (1 - P), e) + r * 1920];
    };
    const Mm = [];
    function update(t, S) {
      const [ps, ox, oy] = pose(t, S.head); S.movePerson(0, 0, 0, ox, oy, ps);
      deskAt(t); const fa = t - HIT; flash.material.opacity = fa < 0 ? 0 : .9 * Math.exp(-fa * 11); flash.visible = fa > 0 && fa < .6;
      const sway = sm(t, HIT + .2, HIT + .9), wry = sway * .055 * Math.sin((t - HIT) * 1.35 - .6), wrx = sway * .02 * Math.sin(t * 1.5) + ring(t - HIT - .28, 8, 24) * .02, wz = -ring(t - HIT - .3, 8, 26) * .5 - ring(t - DONE, 8, 24) * .28;
      for (const w of WIN) {
        const g = w.g, o = w.o; g.visible = t > w.pop; if (!g.visible) continue;
        const x = cl((t - w.go) / w.dur), zT = o.front ? ZF : ZW, h = t - w.land, m = h > 0 ? w.tb : w.tm; if (g.f.material.map !== m) g.f.material.map = m;
        messAt(w, Math.min(t, HIT), Mm);
        if (x <= 0) { at(Mm[0], Mm[1], Mm[3], g.position); g.scale.setScalar(Math.max(.0001, Mm[2] * depthK(Mm[3]))); g.quaternion.setFromEuler(E.set(Mm[4], Mm[5], Mm[6])); continue; }
        const e = .45 * x * x + .55 * x * x * (3 - 2 * x);
        at(Mm[0], Mm[1], Mm[3], tv); at(w.cx, w.cy, zT, tw); g.position.lerpVectors(tv, tw, e); g.position.z += Math.sin(PI * x) * (o.front ? 1.4 : Mm[3] > 0 ? 0 : .8);
        g.quaternion.setFromEuler(E.set(Mm[4], Mm[5], Mm[6])).slerp(QPI, e);
        let s = lerp(Mm[2] * depthK(Mm[3]), depthK(zT), e);
        if (h > 0) {
          let dz = -ring(h, 10, 34) * .62, ry = ring(h, 9, 30) * .10 * w.spin, rx = ring(h, 9, 27) * .08; s *= 1 + ring(h, 13, 36) * .03;
          dz += sm(t, HIT + .45, HIT + 1.2) * .11 * Math.sin(t * 2.2 + w.cx * .004 + w.cy * .003);
          const far = Math.hypot(w.cx - 580, w.cy - 1460) / 1300, l = t - LAST - far * .2; dz += ring(t - DONE - far * .16, 7, 22) * -.38 + ring(l, 7, 20) * .3; ry += ring(l, 7, 20) * .05;
          /* colour wave: every window flips over to its other side */
          const a = cl((t - w.wave) / .26); dz += Math.sin(PI * cl(a * 1.05)) * (o.front ? .9 : 1.1); ry -= outBack(a, 1.15) * PI; s *= 1 - Math.sin(PI * a) * .05;
          g.position.z += dz; g.quaternion.premultiply(Q.setFromEuler(E.set(rx, ry, 0)));
        }
        if (!o.front) { at(540, 700, ZW, tw); Q.setFromEuler(E.set(wrx, wry, 0)); tu.copy(g.position).sub(tw).applyQuaternion(Q); g.position.copy(tu.add(tw)); g.quaternion.premultiply(Q); g.position.z += wz; }   // the wall sways as one board
        g.scale.setScalar(s);
      }
      const d = t - DONE + .05; done.g.visible = d > 0;
      if (d > 0) {
        const k = outBack(d / .24, 2), z = 3 + .2 * Math.sin(t * 2.3) + ring(t - LAST, 8, 22) * -.3; at(DW.x + DW.w / 2, DW.y + DW.h / 2 + (1 - outExpo(d / .3)) * 90 + 3 * Math.sin(t * 1.9), z, done.g.position); done.g.scale.setScalar(Math.max(.001, k * depthK(z)));
        done.g.quaternion.setFromEuler(E.set(-.05 + .05 * Math.sin(t * 1.7) - (1 - outExpo(d / .4)) * .7, -.10 + .08 * Math.sin(t * 1.5 + 1), .045 + ring(d - .05, 8, 24) * .09));
        const p = 1.15 + ring(t - DONE - .1, 8, 26) * .25 + ring(t - LAST - .02, 8, 26) * .32 + .03 * Math.sin(t * 6); done.play.scale.set(p, p, p); done.play.position.z = .2 + .05 * Math.sin(t * 2.6);
      }
      cursorAt(t); bursts(t);
      S.key.position.set(-9 + 8 * sm(t, 1.9, 3.7), 15, 17);
    }
    function after(t) {
      const q = sm(t, .9, 1.5) * (1 - sm(t, 1.56, 1.62)), fr = Math.floor(t * 30 + .01);
      const sx = ring(t - HIT, 10, 46) * 14 + ring(t - WAVE, 10, 46) * 5 + ring(t - DONE, 10, 46) * 5 + ring(t - LAST, 10, 46) * 3 + (hash(fr, 5) - .5) * 7 * q, sy = ring(t - HIT - .01, 10, 46) * -20 + ring(t - DONE, 10, 46) * 10 + ring(t - LAST, 10, 46) * 5 + (hash(fr, 6) - .5) * 7 * q;
      const sh = document.getElementById("shake"); sh.style.transformOrigin = "545px 900px"; sh.style.transform = `translate(${sx.toFixed(2)}px,${sy.toFixed(2)}px) scale(1.024)`;
    }
    return {
      fov: 34, exposure: 1, light: [-9, 15, 17], lightPower: 2.75, lightColor: "#fff4e2", fill: 1.1, wallZ: -10.4, wallShadow: .46, personShadow: .4, shadowArea: 13, shadowSize: 2048, shadowBlur: 5,
      samples: (t) => ((t > 1.66 && t < 2.1) || (t > 2.1 && t < 2.5) ? 6 : t < 1.66 ? 3 : 3),
      build, update, after,
    };
  },
});
