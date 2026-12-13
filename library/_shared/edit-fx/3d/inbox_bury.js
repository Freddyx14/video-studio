/* inbox_bury: chat bubbles rain down with real rigid-body physics (rounded slabs that stack, slide, tilt and squash), pile up in
   front of and behind the person up to the chin, a huge "can you edit this?" thuds onto the head, then a gust bursts out from
   the person on the big hit and blows every bubble out of the shot. A straggler skids through, one calm "Done." bubble lands on
   the head with a check badge, a last little bubble bonks off it. Original work. Contract: README.md here.
   The whole pile is simulated once in build() (2D rigid bodies, fixed step, seeded); update() only reads the stored result. */
Stage3D.define("inbox_bury", {
  duration: 3.7,
  fonts: [["Lilita One", "../../../themes/comic/fonts/files/LilitaOne-Regular.ttf"]],
  css: "#room{transform:scale(1.03)}",
  defaults: {
    ask: "can you/edit this?",              // the huge bubble that lands on the head ( / = new line)
    pile: "one more/change...",             // the big bubble on top of the pile
    chatter: "is it done??|ASAP pls|new version?|quick question|final_v2 final?|hey!!|any update?|hello??|you there?|tiny tweak",
    done: "Done.",                          // the calm bubble at the end
    ink: "#1F2A44", cream: "#FFF4DF", marigold: "#F6B02C", tomato: "#E5432D", sage: "#7FA58A",
  },
  setup(V, M) {
    const T = THREE, { canvasTex } = Stage3D, { cl, lerp, smooth, ring } = M, PI = Math.PI;
    const FONT = "Lilita One", HZ = 480, T0 = -.5, DUR = 3.75, G = 6200;
    /* timing: the ask lands, the gust (big hit), straggler (small hit), Done (second hit), bonk (small hit) */
    const ASK = 1.16, GUST = 1.70, SKID = 2.16, DONE = 2.62, BONK = 3.07;
    /* the design: a big selfie face, centre (540, 1050), 520 px wide, chin at 1430, top of the hair near 500.
       Each frame the piles are scaled about the bottom of the picture so their top meets this frame's chin (half of the way:
       the face finder jitters), and moved sideways with the face (half of the way). */
    const CHIN = 1430, HTOP = 500;
    const fit = (h) => { const chin = h.y + .73 * h.w, kr = cl((1920 - chin) / (1920 - CHIN), .8, 1.7), k = lerp(1, kr, .5), dx = .5 * (cl(h.x, 260, 820) - 540);
      const top = lerp(HTOP, h.y - .98 * h.w, .7); return { k, dx, top: cl(top, 260, 1000) }; };

    const chat = V.chatter.split("|").filter((s) => s.trim()), C_ = (i) => chat.length ? chat[i % chat.length] : "";
    /* [plane, words ("" = typing dots), font px, colour, x, release time, spin, options]. F: in front, B: behind, N: at the lens */
    const LIST = [
      ["F", C_(6), 74, "tomato", 230, -.46, .4], ["F", C_(3), 72, "cream", 800, -.40, -.4], ["F", "", 60, "marigold", 520, -.30, 1],
      ["F", C_(4), 70, "ink", 780, -.12, .4], ["F", "", 62, "sage", 190, -.04, -1], ["F", C_(7), 72, "marigold", 560, .06, .5],
      ["F", C_(0), 96, "ink", 790, .24, .3], ["F", "", 60, "tomato", 300, .30, 1], ["F", C_(2), 70, "sage", 840, .40, -.6],
      ["F", V.pile, 112, "marigold", 250, .50, -.3, { big: 1 }], ["F", C_(1), 98, "cream", 820, .64, -.15],
      ["F", "", 60, "ink", 470, .78, .8], ["F", C_(5), 86, "tomato", 160, .86, .6], ["F", "", 58, "marigold", 940, .90, -.7],
      ["F", C_(8), 66, "sage", 190, 1.00, -.7],
      ["B", C_(3), 76, "ink", 300, -.48, .6], ["B", C_(6), 76, "marigold", 860, -.40, -.5], ["B", C_(7), 84, "sage", 160, -.22, .9], ["B", C_(9), 80, "tomato", 900, -.10, -.9],
      ["B", C_(4), 72, "cream", 520, -.02, .5], ["B", C_(8), 80, "marigold", 170, .12, -1], ["B", C_(1), 76, "ink", 900, .22, .8], ["B", "", 66, "tomato", 240, .32, 2],
      ["B", C_(5), 92, "sage", 920, .42, -1.1], ["B", C_(2), 78, "tomato", 220, .54, .7], ["B", C_(3), 78, "cream", 850, .68, -.6], ["B", C_(0), 84, "marigold", 210, .82, .8],
      ["B", "", 70, "ink", 960, .92, -2], ["B", C_(7), 84, "ink", 180, 1.04, -.9], ["B", "", 70, "marigold", 900, 1.10, 2], ["B", C_(8), 82, "tomato", 190, 1.20, .6], ["B", C_(6), 82, "sage", 880, 1.26, -.5],
      ["N", "", 150, "marigold", 1000, -.12, 1.6, { through: 1 }], ["N", C_(5), 210, "ink", 80, .34, -1.2, { through: 1 }], ["N", "", 130, "sage", 10, .86, .6, { through: 1 }],
      ["S", C_(5), 84, "tomato", 1240, SKID - .2, -9, { y: 1560, vx: -2100, vy: 300, mu: .14, e: .5 }], ["S", "", 58, "marigold", 700, BONK - .3, 2.2, { bonk: 1 }],
    ];

    /* ---------- 2D rigid bodies: rounded boxes with friction, rotation, stacking and a soft squash ---------- */
    function simulate(bodies, statics, opt) {
      const dt = 1 / HZ, steps = Math.round((DUR - T0) * HZ) + 1, n = bodies.length, all = bodies.concat(statics);
      for (const s of statics) Object.assign(s, { im: 0, ii: 0, vx: 0, vy: 0, w: 0, on: !s.when, a: s.a || 0, R: Math.hypot(s.hx, s.hy) + s.r });
      for (const b of bodies) { const m = b.W * b.H; Object.assign(b, { im: 1 / m, ii: 12 / (m * (b.W * b.W + b.H * b.H)), on: false, fly: 0, sx: 0, sy: 0, svx: 0, svy: 0, z: 0, rx: 0, R: Math.hypot(b.hx, b.hy) + b.r, rec: new Float32Array(steps * 8) }); }
      const contacts = [];
      const corner = (A, B) => {
        const ca = Math.cos(A.a), sa = Math.sin(A.a), cb = Math.cos(B.a), sb = Math.sin(B.a);
        for (let i = 0; i < 4; i++) {
          const lx = (i & 1 ? 1 : -1) * A.hx, ly = (i & 2 ? 1 : -1) * A.hy, px = A.x + ca * lx - sa * ly, py = A.y + sa * lx + ca * ly;
          const dx = px - B.x, dy = py - B.y, ux = cb * dx + sb * dy, uy = -sb * dx + cb * dy;
          let qx = cl(ux, -B.hx, B.hx), qy = cl(uy, -B.hy, B.hy), nx = ux - qx, ny = uy - qy, d = Math.hypot(nx, ny);
          if (d > 1e-6) { nx /= d; ny /= d; } else { const ex = B.hx - Math.abs(ux), ey = B.hy - Math.abs(uy); if (ex < ey) { nx = Math.sign(ux) || 1; ny = 0; d = -ex; } else { nx = 0; ny = Math.sign(uy) || -1; d = -ey; } }
          const sep = d - A.r - B.r; if (sep > 2) continue;
          const wx = cb * nx - sb * ny, wy = sb * nx + cb * ny, cx = px - wx * A.r, cy = py - wy * A.r;
          contacts.push({ A, B, nx: wx, ny: wy, rax: cx - A.x, ray: cy - A.y, rbx: cx - B.x, rby: cy - B.y, sep, jn: 0, jt: 0 });
        }
      };
      for (let s = 0; s < steps; s++) {
        const t = T0 + s * dt;
        for (const b of bodies) {
          if (!b.on && t >= b.t0) { Object.assign(b, { on: true, x: b.x0, y: b.y0, a: b.a0, vx: b.vx0 || 0, vy: b.vy0 || 0, w: b.w0 }); }
          if (b.on) { b.vy += G * dt * (b.fly ? .45 : 1); if (!b.fly && opt.right) b.w -= (opt.right * Math.sin(b.a) + 2.2 * b.w) * dt; }   // weighted like a roly-poly toy: the words stay readable
          if (b.on && !b.fly && opt.kick) opt.kick(b, t, dt);
        }
        for (const q of statics) if (q.when) q.on = t >= q.when;
        contacts.length = 0;
        for (let i = 0; i < n; i++) { const A = bodies[i]; if (!A.on || A.fly || A.through) continue;
          for (let j = i + 1; j < all.length; j++) { const B = all[j]; if (!B.on || B.fly || B.through) continue; if (Math.hypot(A.x - B.x, A.y - B.y) > A.R + B.R + 4) continue; corner(A, B); corner(B, A); } }
        for (const c of contacts) {
          const { A, B, nx, ny } = c, rna = c.rax * ny - c.ray * nx, rnb = c.rbx * ny - c.rby * nx, rta = c.rax * nx + c.ray * ny, rtb = c.rbx * nx + c.rby * ny;
          c.kn = 1 / (A.im + B.im + A.ii * rna * rna + B.ii * rnb * rnb); c.kt = 1 / (A.im + B.im + A.ii * rta * rta + B.ii * rtb * rtb);
          const vn = (A.vx - A.w * c.ray - B.vx + B.w * c.rby) * nx + (A.vy + A.w * c.rax - B.vy - B.w * c.rbx) * ny;
          c.bias = c.sep > 0 ? c.sep / dt : Math.max(-420, .12 * Math.min(0, c.sep + 1) / dt);
          if (vn < -380) c.bias = Math.min(c.bias, vn * Math.min(A.e ?? .22, B.e ?? .22));
        }
        for (let it = 0; it < 14; it++) for (const c of contacts) {
          const { A, B, nx, ny } = c; let dvx = A.vx - A.w * c.ray - B.vx + B.w * c.rby, dvy = A.vy + A.w * c.rax - B.vy - B.w * c.rbx;
          let j = -c.kn * (dvx * nx + dvy * ny + c.bias), o = c.jn; c.jn = Math.max(0, o + j); j = c.jn - o;
          let ix = nx * j, iy = ny * j;
          A.vx += ix * A.im; A.vy += iy * A.im; A.w += A.ii * (c.rax * iy - c.ray * ix); B.vx -= ix * B.im; B.vy -= iy * B.im; B.w -= B.ii * (c.rbx * iy - c.rby * ix);
          dvx = A.vx - A.w * c.ray - B.vx + B.w * c.rby; dvy = A.vy + A.w * c.rax - B.vy - B.w * c.rbx;
          const mu = A.mu ?? B.mu ?? .42; let k = -c.kt * (-dvx * ny + dvy * nx); o = c.jt; c.jt = cl(o + k, -mu * c.jn, mu * c.jn); k = c.jt - o;
          ix = -ny * k; iy = nx * k;
          A.vx += ix * A.im; A.vy += iy * A.im; A.w += A.ii * (c.rax * iy - c.ray * ix); B.vx -= ix * B.im; B.vy -= iy * B.im; B.w -= B.ii * (c.rbx * iy - c.rby * ix);
        }
        for (const c of contacts) for (const b of [c.A, c.B]) if (b.im) {        // every impact squashes the soft slab a little
          const dv = c.jn * b.im * .0034, ca = Math.cos(b.a), sa = Math.sin(b.a), lx = ca * c.nx + sa * c.ny, ly = -sa * c.nx + ca * c.ny; b.svx += dv * lx * lx; b.svy += dv * ly * ly; }
        for (let i = 0; i < n; i++) {
          const b = bodies[i], o = s * 8;
          if (b.on) {
            b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
            if (!b.fly) { b.w *= 1 - .9 * dt; b.vx *= 1 - .25 * dt; } else { b.z += b.vz * dt; b.rx += b.wx * dt; }
            b.svx += (-2300 * b.sx - 26 * b.svx) * dt; b.svy += (-2300 * b.sy - 26 * b.svy) * dt; b.sx = cl(b.sx + b.svx * dt, -.12, .2); b.sy = cl(b.sy + b.svy * dt, -.14, .24);
          }
          b.rec.set([b.on ? 1 : 0, b.x || 0, b.y || 0, b.a || 0, b.sx, b.sy, b.z, b.rx], o);
        }
      }
    }
    const launch = (b, vx, vy, vz, r) => { b.fly = 1; b.vx = vx; b.vy = vy; b.vz = vz; b.wx = (r() - .5) * 9; b.w = (r() - .5) * 11; };

    /* ---------- toy bubble: one soft inflated slab with a thumb-shaped tail (px units) ---------- */
    function slab(W, H, R, depth, tail) {
      const N = 168, b = Math.min(R * .8, H * .2), hw = W / 2, hh = H / 2, th = Math.min(H, 165), tr = th * .12;
      const ax = tail * (hw - R * .9), ay = -hh + R * .85, bx = tail * (hw + th * .02), by = -hh - th * .07;
      const sdf = (x, y) => {
        const qx = Math.abs(x) - hw + R, qy = Math.abs(y) - hh + R, d1 = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - R;
        if (!tail) return d1;
        const ex = bx - ax, ey = by - ay, k = cl(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)), d2 = Math.hypot(x - ax - ex * k, y - ay - ey * k) - lerp(tr * 2.4, tr, k), s = th * .09, h = cl(.5 + .5 * (d2 - d1) / s);
        return lerp(d2, d1, h) - s * h * (1 - h);
      };
      const dirs = [], per = 2 * (W + H);
      const cast = (x, y) => { let lo = 0, hi = 1.35; for (let k = 1.35; k > 0; k -= .05) if (sdf(x * k, y * k) <= 0) { lo = k; hi = k + .05; break; } for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (sdf(x * m, y * m) <= 0) lo = m; else hi = m; } return [x * lo, y * lo]; };
      { const Mn = 1400, q = []; for (let i = 0; i < Mn; i++) { const u = i / Mn * per; let x, y; if (u < W) { x = -hw + u; y = -hh; } else if (u < W + H) { x = hw; y = -hh + u - W; } else if (u < 2 * W + H) { x = hw - (u - W - H); y = hh; } else { x = -hw; y = hh - (u - 2 * W - H); } q.push(cast(x, y)); }
        const cost = q.map((p, i) => { const a = q[(i + Mn - 8) % Mn], c = q[(i + 8) % Mn], l = Math.hypot(c[0] - p[0], c[1] - p[1]) / 8, t1 = Math.atan2(p[1] - a[1], p[0] - a[0]), t2 = Math.atan2(c[1] - p[1], c[0] - p[0]); return l / per + Math.abs(Math.atan2(Math.sin(t2 - t1), Math.cos(t2 - t1))) / 8 * .22; }), sum = cost.reduce((a, c) => a + c, 0);
        let acc = 0, k = 0; for (let i = 0; i < Mn; i++) { if (acc >= k * sum / N && k < N) { dirs.push(q[i]); k++; } acc += cost[i]; } while (dirs.length < N) dirs.push(q[Mn - 1 - (N - dirs.length)]); }
      /* every outline point slides to its nearest point on the inner face: a crease-free bevel, and the tail melts into the body */
      const inner = dirs.map(([x, y]) => { const qx = cl(x, R - hw, hw - R), qy = cl(y, R - hh, hh - R), l = Math.hypot(x - qx, y - qy) || 1; return [qx + (x - qx) / l * (R - b), qy + (y - qy) / l * (R - b)]; }), Q = 10;
      const inset = []; for (let i = 0; i <= Q; i++) { const u = 1 - Math.cos(i / Q * PI / 2); inset.push(dirs.map(([x, y], j) => [lerp(x, inner[j][0], u), lerp(y, inner[j][1], u)])); }
      const rings = [], hz = depth / 2;
      for (let i = Q; i >= 0; i--) rings.push([inset[i], -hz + b * .8 - b * .8 * Math.sin(i / Q * PI / 2)]);
      for (let i = 0; i <= Q; i++) rings.push([inset[i], hz - b * .8 + b * .8 * Math.sin(i / Q * PI / 2)]);
      const pos = [], uv = [], idx = [], first = rings.length - 1, last = rings[rings.length - 1][0];
      for (const s of [.95, .85, .7, .5, .25, 0]) rings.push([last.map(([x, y]) => [x * s, y * s]), hz]);
      rings.forEach(([p, z]) => p.forEach(([x, y]) => { pos.push(x, y, z); uv.push(x / 300, y / 300); }));
      for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = r * N + i, c = r * N + j; idx.push(a, c, a + N, c, c + N, a + N); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      /* the face is flat but shaded like a soft cushion */
      for (let i = first * N, a = g.attributes.normal, v = new T.Vector3(); i < a.count; i++) { const x = pos[i * 3] / hw, y = pos[i * 3 + 1] / hh; v.set(.16 * x * x * x, .30 * y * y * y + .05 * y, 1).normalize(); a.setXYZ(i, v.x, v.y, v.z); }
      return { g, top: hz };
    }

    const Z = { F: .9, B: -3.4, N: 9, S: .9, A: .55, D: .55 };   // depth of each plane (units)
    let bodies = [], ask, done, badge, gust, streaks = [];
    function build(S) {
      const r = M.rng(20417), mc = document.createElement("canvas").getContext("2d");
      const inkOn = { ink: "cream", cream: "ink", marigold: "ink", tomato: "cream", sage: "ink" };
      const measure = (words, fs) => { if (!words) return { W: fs * 3.5, H: fs * 2.05, lines: [] }; const lines = words.split("/"); mc.font = `${fs}px "${FONT}"`; const w = Math.max(...lines.map((l) => mc.measureText(l).width)); return { W: w + fs * 1.0, H: lines.length * fs * .98 + fs * .72, lines }; };
      const mk = (plane, words, fs, col, x, t0, spin, o = {}) => {
        const m = measure(words, fs), R = Math.min(m.H * .36, fs * .62);
        const b = { plane, words, fs, col, ...m, r: R, hx: m.W / 2 - R, hy: m.H / 2 - R, x0: cl(x, m.W / 2 - 40, 1120 - m.W / 2), t0, w0: spin, a0: (r() - .5) * .3 - spin * .1, y0: -m.H * .5 - 60 - Math.abs(Math.sin(spin)) * 60, vy0: 900,
          zj: (r() - .5) * .16, yaw: (r() - .5) * .09, pit: (r() - .5) * .07, tail: r() < .5 ? -1 : 1, ...o };
        if (o.y) b.y0 = o.y; if (o.vx) b.vx0 = o.vx; if (o.vy) b.vy0 = o.vy; return b;
      };
      bodies = LIST.map((l) => mk(...l));
      const box = (x, y, hx, hy, rr = 10, o = {}) => ({ x, y, hx, hy, r: rr, ...o });
      const walls = (y) => [box(540, y + 300, 1600, 290), box(-320, 0, 300, 4000), box(1400, 0, 300, 4000)];
      /* the face is a solid post for the bubbles in front: they wedge in beside it and stop at the chin */
      const face = box(540, (HTOP + CHIN) / 2 + 20, 200, (CHIN - HTOP) / 2 - 20, 50);
      const rng2 = M.rng(77);
      /* the ask lands on the head at ASK: every bubble near it jumps a little (the thud runs through the pile) */
      const thud = (b, t, dt) => { const d0 = Math.hypot(b.x - 540, b.y - HTOP), tr = ASK + .015 + d0 / 6500; if (t >= tr && t < tr + dt) { b.vy -= 520 * Math.exp(-d0 / 1500) + 130 * rng2(); b.w += (rng2() - .5) * 1.6; } };
      /* the gust: a burst out of the person on the big hit. Everything flies away from the face, so nothing crosses it */
      const kick = (plane) => (b, t, dt) => {
        thud(b, t, dt);
        const ox = 540, oy = 1180, dx = b.x - ox, dy = b.y - oy, d = Math.hypot(dx, dy) || 1, tw = GUST + d / 9000;
        if (t < tw || b.plane === "S") return;
        const k = rng2(), ux = dx / d, uy = dy / d, sp = (plane === "B" ? 2600 : 3300) + 1800 * k;
        if (plane === "B") launch(b, ux * sp, uy * sp * .7 - 700, -300, rng2);
        else if (b.y > 1480) launch(b, ux * sp * .7 + Math.sign(dx || 1) * 600, uy * sp * .4 - 300, 1600 + 2600 * k, rng2);   // the low ones come at the lens
        else launch(b, ux * sp + Math.sign(dx || 1) * 900, uy * sp - 900, 500 * k, rng2);
      };
      const P = (p) => bodies.filter((b) => b.plane === p);
      simulate(P("F"), walls(1940), { kick: kick("F"), right: 95 });
      simulate(P("B"), walls(1500), { kick: kick("B"), right: 70 });
      simulate(P("N"), [], { right: 20 });
      /* the calm bubble and the two stragglers: one skids along the bottom, one bonks off the Done bubble */
      done = mk("D", V.done, 178 * Math.min(1, 860 / measure(V.done, 178).W), "ink", 540, 0, 0, {});   // a long line is drawn smaller, inside the frame
      const BW = 150; done.txtW = done.W; done.W += BW - 10; done.tail = -1; done.yaw = done.pit = 0;
      done.rest = HTOP + 90 - done.H / 2;
      { const b = P("S").find((q) => q.bonk), top = done.rest - done.H / 2 - b.H / 2 - 4, Tf = .30; b.x0 = 540 + done.W * .3; b.y0 = -b.H; b.t0 = BONK - Tf; b.vy0 = (top - b.y0 - G * Tf * Tf / 2) / Tf; b.vx0 = 380; b.e = .45; }
      { const b = P("S").find((q) => !q.bonk), Tf = .2; b.t0 = SKID - Tf; b.y0 = 1840 - b.H / 2 - (b.vy0 * Tf + G * Tf * Tf / 2); }
      simulate(P("S"), [box(540, 1840 + 290, 1600, 290, 10), box(540, done.rest, done.W / 2 - done.r, done.hy, done.r, { when: DONE + .05, e: .45 })], {});
      ask = mk("A", V.ask, 132, "tomato", 540, 0, 0, { tail: -1, yaw: .03, pit: -.02 });

      /* ---------- materials and meshes ---------- */
      const noise = canvasTex(256, 256, (c) => { const im = c.createImageData(256, 256), q = M.rng(5); for (let i = 0; i < 65536; i++) { const v = 118 + q() * 20; im.data.set([v, v, v, 255], i * 4); } c.putImageData(im, 0, 0); }, false);
      noise.wrapS = noise.wrapT = T.RepeatWrapping;
      const mat = {}, mats = (c) => mat[c] || (mat[c] = new T.MeshPhysicalMaterial({ color: V[c], roughness: .5, clearcoat: .35, clearcoatRoughness: .3, envMapIntensity: c === "cream" ? .55 : .75,
        bumpMap: noise, bumpScale: 1.2, sheen: .35, sheenRoughness: .6, sheenColor: new T.Color(V[c]).lerp(new T.Color("#fff"), .4) }));
      const decal = (W, H, paint) => { const t = canvasTex(Math.ceil(W * 1.5), Math.ceil(H * 1.5), (x) => { x.scale(1.5, 1.5); x.translate(W / 2, H / 2); paint(x); });
        const m = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.receiveShadow = true; return m; };
      const word = (b, W, cx) => decal(W, b.H, (x) => { x.font = `${b.fs}px "${FONT}"`; x.textAlign = "center"; x.textBaseline = "alphabetic"; const lh = b.fs * .98, y0 = -(b.lines.length - 1) * lh / 2 + b.fs * .345;
        b.lines.forEach((l, i) => { const y = y0 + i * lh, light = inkOn[b.col] === "cream"; x.fillStyle = light ? "rgba(0,0,0,.38)" : "rgba(255,255,255,.42)"; x.fillText(l, cx, y + (light ? -1 : 1) * Math.max(2, b.fs * .022)); x.fillStyle = V[inkOn[b.col]]; x.fillText(l, cx, y); }); });
      const dotG = new T.SphereGeometry(1, 28, 18);
      const meshOf = (b) => {
        const g = new T.Group(), depth = cl(b.H * .42, 48, 130), s = slab(b.W, b.H, b.r, depth, b.tail), m = new T.Mesh(s.g, mats(b.col)); m.castShadow = m.receiveShadow = true; g.add(m);
        if (b.words) { const d = word(b, b.W, b.txtW ? -(b.W - b.txtW) / 2 - 10 : 0); d.position.z = s.top + 1.5; g.add(d); }
        else b.dots = [-1, 0, 1].map((i) => { const q = new T.Mesh(dotG, mats(inkOn[b.col])); q.scale.set(b.fs * .25, b.fs * .25, b.fs * .16); q.position.set(i * b.fs * .78, 0, s.top); q.castShadow = q.receiveShadow = true; q.userData.i = i; g.add(q); return q; });
        g.visible = false; S.scene.add(g); b.mesh = g; b.top = s.top; return g;
      };
      bodies.forEach(meshOf); meshOf(done); meshOf(ask);
      { /* sage badge with a chunky check, sunk into the Done slab */
        const q = new T.Group(), disc = new T.Mesh(slab(BW, BW, BW / 2 - .1, 44, 0).g, mats("sage")); disc.castShadow = disc.receiveShadow = true; q.add(disc);
        const ck = decal(BW, BW, (x) => { x.lineCap = x.lineJoin = "round"; x.lineWidth = 23; const p = () => { x.beginPath(); x.moveTo(-32, 3); x.lineTo(-9, 26); x.lineTo(34, -24); x.stroke(); }; x.strokeStyle = "rgba(0,0,0,.3)"; x.translate(0, -3); p(); x.translate(0, 3); x.strokeStyle = V.cream; p(); });
        ck.position.z = 23; q.add(ck); q.position.set(done.W / 2 - BW / 2 - 40, 2, done.top + 4); done.mesh.add(q); badge = q;
      }
      /* the gust: bright curved wind streaks that shoot out of the person, and a soft shock ring */
      const streakT = canvasTex(512, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(.7, "rgba(255,255,255,.75)"); g.addColorStop(1, "rgba(255,255,255,1)");
        c.fillStyle = g; c.beginPath(); c.moveTo(0, h / 2); c.quadraticCurveTo(w * .6, 6, w, h * .3); c.lineTo(w, h * .7); c.quadraticCurveTo(w * .6, h - 6, 0, h / 2); c.fill(); });
      for (let i = 0; i < 16; i++) { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: streakT, transparent: true, depthWrite: false, opacity: 0, blending: T.AdditiveBlending, color: "#fff7ea" }));
        m.renderOrder = 9; m.userData = { a: (i / 16) * 2 * PI + .3 * (M.hash(i, 1) - .5), d: M.hash(i, 2), z: i % 3 ? 1.2 : -2 }; S.scene.add(m); streaks.push(m); }
      gust = new T.Mesh(new T.RingGeometry(.86, 1, 96), new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); gust.renderOrder = 9; S.scene.add(gust);
    }

    /* ---------- reading the simulation ---------- */
    let F = { k: 1, dx: 0, top: HTOP };
    const place = (S, b, x, y, a, sx, sy, z, rx, zz, k, dx, oy = 0) => {
      /* x, y in design px; the plane is scaled about the bottom of the picture by k */
      const X = 540 + (x - 540) * k + dx, Y = 1920 - (1920 - y) * k + oy, p = S.at(X, Y, zz), q = .01 * S.sizeAt(zz) * k, m = b.mesh;
      m.position.set(p.x, p.y - sy * b.H / 2 * Math.abs(Math.cos(a)) * q, p.z + z / 100);
      m.rotation.set(b.pit + rx, b.yaw + rx * .7, -a); m.scale.set(q * (1 - sx + sy * .55), q * (1 - sy + sx * .55), q * (1 + (sx + sy) * .3));
    };
    const put = (S, b, t, k, dx, oy) => {
      const f = cl((t - T0) * HZ, 0, b.rec.length / 8 - 1.001), i = Math.floor(f) * 8, u = f - Math.floor(f), R = b.rec, L = (o) => lerp(R[i + o], R[i + 8 + o], u);
      if (!R[i] || !R[i + 8]) return false; const x = L(1), y = L(2), z = L(6);
      if (y > 3400 || y < -1500 || x < -900 || x > 1980 || z > 1900) return false;
      place(S, b, x, y, L(3), L(4), L(5), z, L(7), Z[b.plane] + b.zj, k, dx, oy);
      if (b.dots) for (const d of b.dots) d.position.y = Math.max(0, Math.sin(t * 13 - d.userData.i * 1.1)) * b.fs * .22;
      return true;
    };
    /* the ask: falls fast, thuds onto the head, squashes, sits; the gust throws it up and away */
    const askAt = (S, t) => {
      const m = ask.mesh, Tf = .2, u = t - ASK, rest = F.top + 70 - ask.H / 2; if (u < -Tf) return false;
      let x = 540 + F.dx * .6, y, a = -.035, sq = 0, z = 0, rx = 0;
      if (u < 0) { const k = (u + Tf) / Tf; y = lerp(-ask.H, rest, k * k); sq = -.08 * k * k; }
      else { y = rest; sq = .2 * Math.exp(-10 * u) * Math.cos(26 * u) - .02 * ring(u, 6, 9); a += .05 * ring(u, 5, 12); }
      const g = t - GUST; if (g > 0) { x -= 1900 * g + 1500 * g * g; y += -2600 * g + 3000 * g * g; a -= 5.5 * g; z = 1800 * g; rx = 2 * g; sq = 0; if (y < -900) return false; }
      place(S, ask, x, y, a, -sq * .5, sq, z, rx, Z.A, 1, 0); return true;
    };
    /* Done: drops in, lands on the head on the second hit, hops twice, the badge pops in; a little bubble bonks it on the small hit */
    const doneAt = (S, t) => {
      const u = t - DONE, rest = F.top + 90 - done.H / 2, dy = rest - done.rest; if (u < -.3) return false;
      const hop = (s, d, h) => { const k = (u - s) / d; return k > 0 && k < 1 ? 4 * h * k * (1 - k) : 0; };
      let y = u < 0 ? lerp(-done.H / 2 - 60, rest, Math.pow((u + .3) / .3, 1.7)) : rest - hop(.02, .24, 48) - hop(.26, .13, 10);
      const spr = (s, A, w, c) => (u > s ? A * Math.exp(-c * (u - s)) * Math.sin(w * (u - s)) : 0), v = t - BONK;
      let sq = spr(0, .17, 30, 10) + spr(.26, .08, 32, 10) + spr(.39, .03, 34, 10); const b2 = v > 0 ? Math.exp(-7 * v) * Math.sin(24 * v) : 0; sq += b2 * .06;
      const al = smooth(t, DONE + .3, DONE + .9), tilt = spr(0, -.07, 11, 3.2) + al * .018 * Math.sin(u * 3.1) + b2 * .04; y -= al * 4.5 * (1 + Math.sin(u * 3.6));
      place(S, done, 540 + F.dx * .6, y, tilt, -Math.max(0, sq) * .5, Math.max(0, sq), 0, 0, Z.D, 1, 0);
      done.mesh.rotation.x = -.02 + .035 * Math.sin(u * 2.6); done.mesh.rotation.y = .03 + .12 * al * Math.sin(u * 2.4 - .4);
      const p = cl((u - .05) / .17), bk = p <= 0 ? .001 : 1 + 2.4 * Math.pow(p - 1, 3) + 1.4 * Math.pow(p - 1, 2); badge.scale.setScalar(bk * (1 + .09 * Math.max(0, b2))); badge.rotation.z = (1 - p) * -.35;
      done.dy = dy; return true;
    };

    function update(t, S) {
      F = fit(S.head);
      for (const b of bodies) { const S2 = b.plane === "S"; const on = put(S, b, t, S2 ? 1 : F.k, S2 ? F.dx * .6 : F.dx, b.bonk ? (done.dy || 0) : 0); b.mesh.visible = on; }
      ask.mesh.visible = askAt(S, t); done.mesh.visible = doneAt(S, t);
      /* gust streaks: shoot out from behind the chin, curve away, fade */
      const g = t - GUST + .04, c = [540 + F.dx, 1180];
      streaks.forEach((m) => { const d = m.userData, life = g - d.d * .06; m.visible = life > 0 && life < .42; if (!m.visible) return; const k = life / .42, r0 = 120 + 1700 * M.outCubic(k), len = 260 + 380 * (1 - k);
        const p = S.at(c[0] + Math.cos(d.a) * r0, c[1] + Math.sin(d.a) * r0 * 1.1, d.z), q = S.sizeAt(d.z); m.position.copy(p); m.rotation.set(0, 0, -d.a); m.scale.set(len / 100 * q, (40 + 46 * d.d) / 100 * q, 1);
        m.material.opacity = .9 * Math.sin(PI * k) * (d.z < 0 ? .6 : 1); });
      const gk = cl(g / .32); gust.visible = g > 0 && gk < 1; if (gust.visible) { const p = S.at(c[0], c[1], .4), s = (80 + 1300 * M.outCubic(gk)) / 100; gust.position.copy(p); gust.scale.set(s, s * 1.08, 1); gust.material.opacity = .45 * (1 - gk); }
    }
    /* camera: lean-in while the pile grows, a thud on the ask, a kick on the gust, a small nod on Done; the room dims under the pile */
    function after(t, S) {
      const u = t - ASK, w = t - GUST, d = t - DONE, e = t - BONK, k = t - SKID;
      const hit = u > 0 ? Math.exp(-9 * u) : 0, hw = w > 0 ? Math.exp(-7 * w) : 0, hd = d > 0 ? Math.exp(-10 * d) : 0, he = e > 0 ? Math.exp(-12 * e) : 0, hk = k > 0 ? Math.exp(-12 * k) : 0;
      const sc = 1 + .025 * smooth(t, 0, 1.6) + .02 * hit + .012 * smooth(t, 1.45, 1.66) * (w < 0 ? 1 : 0) - .03 * smooth(t, GUST, 2.2) + .014 * hw + .01 * hd;
      const x = Math.sin(u * 71) * 5 * hit + Math.sin(w * 60) * 11 * hw + Math.sin(k * 80) * 3 * hk, y = Math.cos(u * 58) * 14 * hit + Math.sin(w * 47) * 6 * hw + Math.cos(d * 55) * 8 * hd + Math.cos(e * 60) * 4 * he;
      const sh = document.getElementById("shake"); sh.style.transformOrigin = "540px 1100px"; sh.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${sc.toFixed(5)})`;
      const heavy = smooth(t, .1, 1.6) * (1 - smooth(t, GUST, GUST + .3));
      document.getElementById("room").style.filter = `brightness(${(1 - .22 * heavy).toFixed(3)}) saturate(${(1 - .15 * heavy).toFixed(3)})`;
    }
    return {
      fov: 40, exposure: 1, light: [-4, 15, 15], lightPower: 2.1, fill: .5, wallZ: -6, wallShadow: .22, personShadow: .3, shadowBlur: 5, shadowArea: 13, envIntensity: .9,
      samples: (t) => (t > GUST - .05 && t < 2.25 ? 10 : t < 1.4 ? 7 : 4),
      build, update, after,
    };
  },
});
