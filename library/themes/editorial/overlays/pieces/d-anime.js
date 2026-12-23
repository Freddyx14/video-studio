import {C, F, text, label, span, clamp, ease, RISE, POP, MAIN, hash, measure} from '../../kit.js';
import {scene, glass, rr, pathD, draw, ring, burst, twinkle, xf, sparkD, lerp, TAU} from './_dense.js';

// Item 1 for th4-merlot-dense: "anime explainer". A prompt bar types "your topic" then the keyword "manga" lands as a gold chip, a three-step
// strip lights up under it, and a four-panel manga page is drawn: speed lines + AHA, halftone + speech bubble, an animated anime face that
// blinks, and a topic -> story -> memory strip; a MANGA stamp hits the page and a bulb pops for "remember it".
// Times are seconds from the overlay start (props.t = {type, key, send, p1, p2, p3, p4, stamp, bulb}).
export const meta = {duration: 6.2, live: true};
export const defaults = {num: 1, title: 'Anime explainer', sub: 'VISUAL POWER WORD', dur: 6.2, expandAt: 1.35, collapseAt: 5.6,
  t: {type: 1.7, key: 3.05, send: 3.5, p1: 3.65, p2: 3.95, p3: 4.3, p4: 4.6, stamp: 4.45, bulb: 5.05}};

export function mount(el, props = defaults) {
  return scene(el, {...defaults, ...props}, (st, cg, p) => {
    const T = {...defaults.t, ...(props.t ?? {})};
    // prompt bar
    const bar = glass(st, cg, 880, 124, {r: 62, fill: C.ink, light: C.umber}); const barG = bar.g;
    label(barG, -400, -34, 'PEDIDO', {size: 17, color: C.rose, font: F.mono, weight: 500, track: .16});
    const topic = text(barG, -392, 26, '', {font: F.sans, weight: 600, size: 46, color: C.cream});
    const keyW = measure('Tu tema  ', 46, {font: F.sans, weight: 600});
    const chipG = barG.append('g'); const kw = measure('manga', 44, {font: F.italic}); const chipW = kw + 56;
    rr(chipG, 0, -40, chipW, 80, 40, C.accent); text(chipG, chipW / 2, 15, 'manga', {font: F.italic, size: 54, anchor: 'middle', color: C.deep});
    const caret = rr(barG, 0, -30, 4, 60, 2, C.cream);
    const send = barG.append('g'); send.append('circle').attr('r', 44).attr('fill', C.cream); send.append('path').attr('d', 'M-14 6 L0 -12 L14 6 M0 -12 V18').attr('transform', 'rotate(90)').attr('stroke', C.ink).attr('stroke-width', 7).attr('fill', 'none').attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
    xf(send, 396, 0);
    const sendRing = ring(cg, C.accent, 5), keyBurst = burst(cg, 12, C.accent, 5);
    const sparks = [0, 1, 2, 3].map(i => twinkle(cg, i % 2 ? C.glow : C.rose));
    // three-step strip
    const steps = [['1', 'Escribe un tema', T.type], ['2', 'Suma la palabra', T.key], ['3', 'Recibe un manga', T.p1]].map(([n, s, at], i) => {
      const g = cg.append('g'), w = 290; const base = rr(g, -w / 2, -34, w, 68, 34, C.ink, {stroke: C.cream, sw: 1.5, so: .2}); const fill = rr(g, -w / 2, -34, 68, 68, 34, C.accent);
      text(g, -w / 2 + 34, 15, n, {font: F.grot, weight: 900, size: 38, anchor: 'middle', color: C.deep}); text(g, -w / 2 + 88, 12, s, {font: F.sans, weight: 600, size: 25, color: C.cream});
      return {g, at, x: 540 + (i - 1) * 310, base, fill, w};
    });
    const link = [0, 1].map(() => pathD(cg, '', {stroke: C.accent, sw: 5}));
    // manga page
    const PX = 100, PY = 850, PW = 880, PH = 625, gut = 16;
    const page = cg.append('g'); const pg = glass(st, page, PW + 40, PH + 40, {r: 34, fill: C.cream, light: C.stone, op: 1, edge: .5}); xf(pg.g, 540, PY + PH / 2);
    const panels = [[0, 0, 520, 305], [520 + gut, 0, 344, 305], [0, 305 + gut, 344, 304], [344 + gut, 305 + gut, 520, 304]].map(([dx, dy, w, h], i) => {
      const g = cg.append('g'), id = st.uid('pc'); st.defs.append('clipPath').attr('id', id).append('rect').attr('width', w).attr('height', h).attr('rx', 22);
      const inner = g.append('g').attr('clip-path', `url(#${id})`); return {g, inner, w, h, cx: PX + dx + w / 2, cy: PY + dy + h / 2, i};
    });
    // panel 1: speed lines + AHA
    { const pn = panels[0], g = pn.inner; rr(g, 0, 0, pn.w, pn.h, 0, C.wine); const lines = Array.from({length: 34}, (_, k) => g.append('line').attr('stroke', C.cream).attr('stroke-linecap', 'round'));
      const aha = text(g, pn.w / 2, pn.h / 2 + 46, '¡AJÁ!', {font: F.grot, weight: 900, size: 136, anchor: 'middle', color: C.accent}); const sp = g.append('path').attr('d', sparkD(34)).attr('fill', C.cream);
      pn.seek = (q, t) => { lines.forEach((l, k) => { const a = k / 34 * TAU + t * .08, r0 = 120 + hash(k, 3) * 40, r1 = 360; l.attr('x1', pn.w / 2 + Math.cos(a) * r0).attr('y1', pn.h / 2 + Math.sin(a) * r0).attr('x2', pn.w / 2 + Math.cos(a) * r1).attr('y2', pn.h / 2 + Math.sin(a) * r1).attr('stroke-width', 2 + hash(k, 4) * 5).attr('opacity', .35 * RISE(q)); });
        xf(aha, 0, 0, 1); aha.attr('transform', `translate(0 ${((1 - POP(span(q, .15, .5))) * 40).toFixed(1)}) rotate(-5 ${pn.w / 2} ${pn.h / 2})`).attr('opacity', clamp(q * 4)); xf(sp, 420 + Math.sin(t * 3) * 6, 60, .6 + .4 * Math.sin(t * 4) ** 2, t * 40); }; }
    // panel 2: halftone + speech bubble
    { const pn = panels[1], g = pn.inner; rr(g, 0, 0, pn.w, pn.h, 0, C.rose); const dots = []; for (let r = 0; r < 9; r++) for (let c = 0; c < 8; c++) dots.push([c * 46 + (r % 2) * 23, r * 36, c, r]);
      const dg = g.append('g'); const ds = dots.map(([x, y, c, r]) => dg.append('circle').attr('cx', x).attr('cy', y).attr('fill', C.wine));
      const b = g.append('g'); b.append('ellipse').attr('rx', 140).attr('ry', 86).attr('fill', C.cream).attr('stroke', C.deep).attr('stroke-width', 5); b.append('path').attr('d', 'M-30 76 L-62 124 L10 84Z').attr('fill', C.cream).attr('stroke', C.deep).attr('stroke-width', 5).attr('stroke-linejoin', 'round');
      b.append('ellipse').attr('rx', 134).attr('ry', 80).attr('fill', C.cream); text(b, 0, -6, 'Así que ESO', {font: F.grot, weight: 900, size: 38, anchor: 'middle', color: C.deep}); text(b, 0, 44, '¡así funciona!', {font: F.italic, size: 40, anchor: 'middle', color: C.wine});
      pn.seek = (q, t) => { ds.forEach((d, k) => { const [x, y, c, r] = dots[k]; d.attr('r', (3 + 11 * clamp(1 - Math.hypot(x - 190, y - 40) / 330 + .15 * Math.sin(t * 2 + c))).toFixed(1)); }); xf(b, pn.w / 2, pn.h / 2 - 4, .4 + .6 * POP(span(q, .1, .45)), 0); b.attr('opacity', clamp(q * 5)); }; }
    // panel 3: anime face that blinks
    { const pn = panels[2], g = pn.inner; rr(g, 0, 0, pn.w, pn.h, 0, C.deep); const halo = g.append('circle').attr('cx', pn.w / 2).attr('cy', pn.h / 2).attr('fill', C.umber).attr('opacity', .8);
      const f = g.append('g'); f.append('path').attr('d', 'M-104 -26 Q-120 -150 -20 -150 Q-8 -190 28 -150 Q118 -156 108 -22 Q60 -96 -8 -80 Q-66 -76 -104 -26Z').attr('fill', C.umber);
      f.append('ellipse').attr('ry', 118).attr('rx', 100).attr('fill', C.cream).attr('cy', 10); f.append('path').attr('d', 'M-104 -24 Q-62 -118 4 -92 Q56 -104 100 -22 Q60 -62 6 -60 Q-52 -64 -104 -24Z').attr('fill', C.wine);
      const eyes = [-44, 46].map(x => { const e = f.append('g'); e.attr('transform', `translate(${x} 22)`); e.append('ellipse').attr('rx', 22).attr('ry', 34).attr('fill', C.deep); e.append('circle').attr('r', 8).attr('cx', -7).attr('cy', -11).attr('fill', C.cream); e.append('circle').attr('r', 4).attr('cx', 8).attr('cy', 12).attr('fill', C.rose); return e; });
      f.append('path').attr('d', 'M-14 78 Q0 92 14 78').attr('fill', 'none').attr('stroke', C.wine).attr('stroke-width', 5).attr('stroke-linecap', 'round');
      f.append('ellipse').attr('cx', -68).attr('cy', 58).attr('rx', 18).attr('ry', 9).attr('fill', C.rose).attr('opacity', .7); f.append('ellipse').attr('cx', 70).attr('cy', 58).attr('rx', 18).attr('ry', 9).attr('fill', C.rose).attr('opacity', .7);
      const st1 = g.append('path').attr('d', sparkD(26)).attr('fill', C.glow), st2 = g.append('path').attr('d', sparkD(18)).attr('fill', C.rose);
      pn.seek = (q, t) => { halo.attr('r', 130 + 14 * Math.sin(t * 3)); xf(f, pn.w / 2, pn.h / 2 + 22 + (1 - RISE(q)) * 160, .92 + .03 * Math.sin(t * 2)); const bl = (t % 2.1) < .14 ? .1 : 1; eyes.forEach(e => e.select('ellipse').attr('ry', 34 * bl)); xf(st1, 56, 56, .5 + .5 * Math.sin(t * 5) ** 2, t * 60); xf(st2, pn.w - 52, 120, .4 + .6 * Math.sin(t * 4 + 1) ** 2, -t * 50); }; }
    // panel 4: topic -> story -> memory
    { const pn = panels[3], g = pn.inner; rr(g, 0, 0, pn.w, pn.h, 0, C.ink);
      const nodes = [['tema', C.cream, C.deep], ['historia', C.rose, C.deep], ['memoria', C.accent, C.deep]].map(([s, f, k], i) => { const n = g.append('g'); n.append('circle').attr('r', 66).attr('fill', f); text(n, 0, 11, s, {font: F.italic, size: 40, anchor: 'middle', color: k}); return n; });
      const arrows = [0, 1].map(() => pathD(g, '', {stroke: C.cream, sw: 5})); const tick = pathD(g, 'M-22 2 L-6 20 L26 -18', {stroke: C.deep, sw: 9});
      pn.seek = (q, t) => { nodes.forEach((n, i) => { const k = POP(span(q, .1 + i * .22, .4)); xf(n, 92 + i * 168, pn.h / 2 - 6 + Math.sin(t * 2.4 + i) * 5, k); }); arrows.forEach((a, i) => { const x0 = 92 + i * 168 + 74, x1 = x0 + 20; a.attr('d', `M${x0} ${pn.h / 2 - 6} H${x1}M${x1 - 12} ${pn.h / 2 - 18} L${x1} ${pn.h / 2 - 6} L${x1 - 12} ${pn.h / 2 + 6}`); draw(a, span(q, .25 + i * .22, .25), 60); });
        xf(tick, 92 + 2 * 168, pn.h / 2 - 6, 1); draw(tick, span(q, .8, .3), 80); }; }
    const ghost = cg.append('g'); const ghostR = [[0, 0, 520, 305], [536, 0, 344, 305], [0, 321, 344, 304], [360, 321, 520, 304]].map(([dx, dy, w, h]) => pathD(ghost, `M${PX + dx + 22} ${PY + dy}H${PX + dx + w - 22}Q${PX + dx + w} ${PY + dy} ${PX + dx + w} ${PY + dy + 22}V${PY + dy + h - 22}Q${PX + dx + w} ${PY + dy + h} ${PX + dx + w - 22} ${PY + dy + h}H${PX + dx + 22}Q${PX + dx} ${PY + dy + h} ${PX + dx} ${PY + dy + h - 22}V${PY + dy + 22}Q${PX + dx} ${PY + dy} ${PX + dx + 22} ${PY + dy}Z`, {stroke: C.accent, sw: 4}).attr('stroke-dasharray', '14 10'));
    const stamp = cg.append('g'); { const w = 400, h = 120; rr(stamp, -w / 2, -h / 2, w, h, 30, C.accent); rr(stamp, -w / 2 + 8, -h / 2 + 8, w - 16, h - 16, 24, 'none', {stroke: C.deep, sw: 4, so: .5}); text(stamp, 0, 28, 'MANGA', {font: F.grot, weight: 900, size: 84, anchor: 'middle', color: C.deep, track: .06}); }
    const stampBurst = burst(cg, 14, C.glow, 6), stampRing = ring(cg, C.cream, 5);
    // bulb
    const bulb = cg.append('g'); bulb.append('circle').attr('r', 70).attr('fill', C.accent).attr('stroke', C.cream).attr('stroke-width', 4);
    pathD(bulb, 'M0 -38 C-28 -38 -40 -12 -29 9 C-21 22 -17 25 -17 38 H17 C17 25 21 22 29 9 C40 -12 28 -38 0 -38Z', {fill: C.cream}); pathD(bulb, 'M-13 50 H13', {stroke: C.deep, sw: 7}); pathD(bulb, 'M-6 20 L0 4 L6 20', {stroke: C.deep, sw: 5});
    const bulbRing = ring(cg, C.accent, 5), bulbBurst = burst(cg, 12, C.glow, 5), memChip = glass(st, cg, 400, 78, {r: 39, fill: C.ink}); text(memChip.g, 0, 14, 'ahora sí lo recuerdas', {font: F.italic, size: 40, anchor: 'middle', color: C.cream});
    // seek
    return {seek(t, e, A) {
      const pop = (a, d = .42) => POP(span(t, a, d)), tk = (a, b) => span(t, a, b - a);
      // prompt bar
      const bq = RISE(span(t, T.type - .5, .45)) * e; barG.attr('opacity', clamp(bq * 2).toFixed(3)); xf(barG, 540, 585 - (1 - bq) * 50, .94 + .06 * bq);
      const tq = tk(T.type, T.key - .15), shown = 'Tu tema'.slice(0, Math.round(10 * clamp(tq))); topic.text(shown);
      const afterKey = T.key - .1; chipG.attr('opacity', clamp(span(t, T.key - .05, .12))); xf(chipG, -392 + keyW + 6 + (1 - pop(T.key, .35)) * 16, 0, .6 + .4 * pop(T.key, .35));
      const cx = t < afterKey ? -392 + measure(shown, 46, {font: F.sans, weight: 600}) + 6 : -392 + keyW + 6 + chipW + 12; caret.attr('x', cx).attr('opacity', (Math.floor(A * 2.4) % 2 ? .2 : 1) * (t < T.send ? 1 : 0));
      const sq = pop(T.send, .35); xf(send, 396, 0, 1 + .22 * Math.sin(clamp(span(t, T.send - .1, .3)) * Math.PI)); sendRing.set(span(t, T.send, .6), 540 + 396, 585, 40, 160);
      keyBurst.set(span(t, T.key, .5), 540 - 392 + keyW + chipW / 2, 585, 50, 150);
      sparks.forEach((s, i) => s.set(((A * .55 + i * .27) % 1), 130 + i * 270 + Math.sin(A + i) * 40, 500 + (i % 2) * 150, .9, i * 30));
      // steps
      steps.forEach((s, i) => { const k = RISE(span(t, s.at - .2 - (i === 0 ? .2 : 0), .4)) * e; xf(s.g, s.x, 735 - (1 - k) * 20, .85 + .15 * k); s.g.attr('opacity', clamp(k * 1.5).toFixed(3));
        const on = span(t, s.at, .3); s.fill.attr('width', lerp(68, s.w, MAIN(on))); });
      link.forEach((l, i) => { l.attr('d', `M${steps[i].x + 140 + 4} 735 H${steps[i + 1].x - 140 - 4}`); draw(l, span(t, steps[i + 1].at - .25, .22), 40); });
      // page
      const pk = RISE(span(t, T.p1 - .35, .6)) * e, gq = RISE(span(t, T.type + .1, .9)) * e; page.attr('opacity', (Math.max(gq * .16, clamp(pk * 2))).toFixed(3)); ghost.attr('opacity', (gq * (1 - clamp(span(t, T.p1 + .3, .4)))).toFixed(3)); ghostR.forEach((gr, i) => { const L = 1400; gr.attr('stroke-dasharray', `14 10`).attr('stroke-dashoffset', -A * 30); gr.attr('opacity', RISE(span(t, T.type + .15 + i * .18, .5))); }); const fl = Math.sin(A * 1.6) * 6;
      page.attr('transform', `translate(0 ${((1 - Math.max(pk, gq)) * 120 + fl).toFixed(1)}) rotate(${(Math.sin(A * .9) * .8).toFixed(2)} 540 1160)`);
      panels.forEach((pn, i) => { const at = [T.p1, T.p2, T.p3, T.p4][i], q = span(t, at, .9), k = POP(span(t, at, .42)); pn.g.attr('opacity', clamp(q * 6).toFixed(3));
        pn.g.attr('transform', `translate(${pn.cx} ${(pn.cy + fl + (1 - pk) * 120).toFixed(1)}) rotate(${((1 - k) * (i % 2 ? 5 : -5) + Math.sin(A * .9) * .8).toFixed(2)}) scale(${(.55 + .45 * k).toFixed(4)}) translate(${-pn.w / 2} ${-pn.h / 2})`); pn.seek(q, A); });
      const sk = POP(span(t, T.stamp, .4), 2.4); stamp.attr('opacity', clamp(span(t, T.stamp, .08)) * (1 - span(t, T.bulb + .9, .3))); xf(stamp, 540, 1170 + fl, .5 + .5 * sk, -9); stampBurst.set(span(t, T.stamp + .1, .55), 540, 1170, 120, 330); stampRing.set(span(t, T.stamp, .6), 540, 1170, 60, 380);
      const bk = POP(span(t, T.bulb, .45), 2.2); bulb.attr('opacity', clamp(span(t, T.bulb, .08))); xf(bulb, 880, 905 + fl, .75 * bk); bulbRing.set(span(t, T.bulb, .7), 880, 905, 50, 200); bulbBurst.set(span(t, T.bulb + .05, .6), 880, 905, 80, 190);
      const mk = RISE(span(t, T.bulb + .25, .4)); memChip.g.attr('opacity', clamp(mk * 1.4)); xf(memChip.g, 540, 1450 - 14 * mk, .9 + .1 * mk);
    }};
  });
}
