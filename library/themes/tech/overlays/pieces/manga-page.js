import {C, F, unit, label, mono, up, span, snap, glide} from '../../kit.js';
import {cutaway} from './_cut.js';

// A manga page being drawn: the prompt (topic + keyword) types into a glass bar, then five panels slam onto the page one by one, and once
// landed every panel keeps moving (the heart beats and its blood runs, the face blinks and a sweat drop runs, the loop arrows chase round,
// the teacher's pointer taps the board, the shout bubble shakes). Every panel is ONE unit with its drawing; the prompt bar is one unit.
// Props: word, kicker, topic, keyword, labels, field.
export const meta = {duration: 5, live: true};
export const defaults = {word: 'AS A MANGA', kicker: 'YOUR TOPIC, DRAWN', topic: 'HOW A HEART WORKS', keyword: 'ANIME EXPLAINER', labels: ['PANEL 1-5', 'READ RIGHT TO LEFT'], field: 'charcoal'};

export function mount(el, props = defaults) {
  const k = cutaway(el, props, defaults, meta), {st, W, S, p, m} = k;
  const bw = W - m * 2, by = k.titleBottom + 20 * S, bh = 92 * S;
  const bar = unit(st, st.root, {x: m, y: by, w: bw, h: bh, r: bh / 2, from: [0, 30 * S]});
  const txt = label(bar.g, m + 40 * S, by + bh / 2 + 10 * S, '', {size: 29 * S, weight: 700, font: F.mono, track: .04});
  const txtAcc = label(bar.g, m + 40 * S, by + bh / 2 + 10 * S, '', {size: 29 * S, weight: 700, font: F.mono, track: .04, color: C.accent});
  const px = m - 20 * S, pw = W - px * 2, py = by + bh + 26 * S, g = 14 * S, ph = 1440 * S - py, rh = [.36, .36, .28].map(f => (ph - g * 2) * f);
  const cols = [[.62, .38], [.4, .6], [1]];
  const boxes = [];
  rh.forEach((h, r) => { let x = px, y = py + rh.slice(0, r).reduce((a, b) => a + b, 0) + g * r; cols[r].forEach(f => { const w = (pw - g * (cols[r].length - 1)) * f; boxes.push({x, y, w, h}); x += w + g; }); });
  const panels = boxes.map((b, i) => {
    const u = unit(st, st.root, {...b, r: 26 * S, from: [0, 0], tint: null}), cx = b.x + b.w / 2, cy = b.y + b.h / 2, a = Math.min(b.w, b.h);
    const cid = st.uid('mp'); st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', b.x + 3).attr('y', b.y + 3).attr('width', b.w - 6).attr('height', b.h - 6).attr('rx', 24 * S);
    const art = u.g.append('g').attr('clip-path', `url(#${cid})`).append('g').attr('transform', `translate(${cx} ${cy}) scale(${a / 300})`);
    let cur = art; const live = [];
    const P = (d, col = C.white, w = 5, fill = 'none', op = 1) => cur.append('path').attr('d', d).attr('fill', fill).attr('fill-opacity', op).attr('stroke', col).attr('stroke-width', w).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
    const grp = () => { const g2 = art.append('g'); cur = g2; return g2; }, done = () => { cur = art; };
    const tone = (x0, y0, dx, dy) => { for (let ia = 0; ia < 7; ia++) for (let ib = 0; ib < 7; ib++) { const r = 1.2 + (7 - ia - ib * .6) * .45; if (r > 1.3) art.append('circle').attr('cx', x0 + dx * ia * 11).attr('cy', y0 + dy * ib * 11).attr('r', r).attr('fill', C.dim).attr('fill-opacity', .45); } };
    const HEART = 'M0 80 C-120 10 -96 -84 -38 -66 C-14 -58 -4 -42 0 -28 C4 -42 14 -58 38 -66 C96 -84 120 10 0 80Z';
    if (i === 0) {
      const rays = []; for (let n = 0; n < 30; n++) { const t = n / 30 * Math.PI * 2 + (n % 3) * .04, r0 = 120 + (n % 4) * 14, r1 = 190 + (n % 5) * 18; rays.push(P(`M${Math.cos(t) * r0 * 1.5} ${Math.sin(t) * r0} L${Math.cos(t) * r1 * 1.5} ${Math.sin(t) * r1}`, C.dim, 2 + (n % 3))); }
      const hg = grp(); P(HEART, C.white, 6, C.accent, .18); P('M0 -26 V54 M-40 6 Q-6 14 -8 44 M40 6 Q6 14 8 44', C.white, 4); done();
      const f1 = P('M-12 -52 C-14 -104 40 -112 56 -84', C.accent, 7).attr('stroke-dasharray', '16 10'); P('M56 -84 l-4 -22 M56 -84 l-22 -6', C.accent, 7);
      const f2 = P('M60 34 C100 34 104 -4 92 -22', C.accent, 6).attr('stroke-dasharray', '14 10'); P('M92 -22 l-2 22 M92 -22 l20 8', C.accent, 6);
      const star = art.append('path').attr('d', 'M0 -34 L10 -10 L34 -4 L12 8 L14 34 L0 18 L-14 34 L-12 8 L-34 -4 L-10 -10Z').attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 4).attr('stroke-linejoin', 'round');
      tone(-200, 90, 1, -1);
      live.push(t => { const bt = Math.pow(Math.max(0, Math.sin(t * 7)), 4); hg.attr('transform', `scale(${(1 + .08 * bt).toFixed(3)})`); f1.attr('stroke-dashoffset', -t * 40); f2.attr('stroke-dashoffset', -t * 40); rays.forEach((r, n) => r.attr('opacity', .35 + .65 * Math.abs(Math.sin(t * 9 + n * 1.7)))); star.attr('transform', `translate(-170 -78) rotate(${(t * 90) % 360}) scale(${(.8 + .2 * Math.sin(t * 6)).toFixed(3)})`); });
    }
    if (i === 1) {
      P('M-80 -8 C-84 -90 84 -90 80 -8 C80 56 40 100 0 100 C-40 100 -80 56 -80 -8Z', C.white, 6);
      P('M-82 -14 L-56 -78 L-40 -34 L-14 -86 L2 -36 L30 -84 L46 -34 L82 -16', C.white, 6, C.ink, .6);
      const eyes = [-34, 34].map(x => { const g2 = art.append('g'); cur = g2; P(`M${x - 22} 16 C${x - 22} -14 ${x + 22} -14 ${x + 22} 16 C${x + 22} 50 ${x - 22} 50 ${x - 22} 16Z`, C.white, 5, C.coal, 1); g2.append('ellipse').attr('cx', x).attr('cy', 22).attr('rx', 13).attr('ry', 22).attr('fill', C.accent); const hl = g2.append('circle').attr('cx', x - 6).attr('cy', 10).attr('r', 7).attr('fill', '#fff'); g2.append('circle').attr('cx', x + 7).attr('cy', 32).attr('r', 3.5).attr('fill', '#fff'); cur = art; P(`M${x - 28} -22 Q${x} -34 ${x + 26} -22`, C.white, 5); return {g: g2, x, hl}; });
      P('M-12 66 Q0 86 12 66Z', C.white, 4, C.accent, .5); const bl = P('M-64 50 l10 -6 M-58 58 l10 -6 M64 50 l-10 -6 M58 58 l-10 -6', C.accent, 3.5);
      const drop = P('M96 -36 q16 26 0 38 q-16 -12 0 -38Z', C.accent, 4, C.accent, .35); tone(-150, -110, 1, 1);
      live.push(t => { const ph2 = t % 2.4, blink = ph2 > 2.25 ? 1 - Math.abs((ph2 - 2.325) / .075) : 0, sy = 1 - .9 * Math.max(0, blink); eyes.forEach(e => { e.g.attr('transform', `translate(0 22) scale(1 ${sy.toFixed(3)}) translate(0 -22)`); e.hl.attr('cx', e.x - 6 + 3 * Math.sin(t * 2.2)); }); const q = (t * .7) % 1; drop.attr('transform', `translate(0 ${(q * 40).toFixed(1)})`).attr('opacity', 1 - q); bl.attr('opacity', .5 + .5 * Math.sin(t * 5)); });
    }
    if (i === 2) {
      P('M-110 0 A110 70 0 1 1 110 0 A110 70 0 1 1 -110 0Z', C.dim, 4);
      const a1 = P('M-110 0 A110 70 0 0 1 0 -70', C.accent, 8).attr('stroke-dasharray', '18 12'); P('M0 -70 l-24 -10 M0 -70 l-24 10', C.accent, 7); const a2 = P('M110 0 A110 70 0 0 1 0 70', C.accent, 8).attr('stroke-dasharray', '18 12'); P('M0 70 l24 -10 M0 70 l24 10', C.accent, 7);
      const ch = [[-70, 0, 'ENTRA'], [70, 0, 'SALE']].map(([x, y, tx]) => { const g2 = art.append('g'); g2.append('circle').attr('cx', x).attr('cy', y).attr('r', 42).attr('fill', C.ink).attr('stroke', C.white).attr('stroke-width', 5); mono(g2, x, y + 9, tx, {size: 26, anchor: 'middle', color: C.white}); return {g: g2, x, y}; });
      const q = P('M-14 -128 C-14 -156 14 -156 14 -128 C14 -112 0 -108 0 -96', C.white, 5); tone(120, 110, -1, -1);
      live.push(t => { a1.attr('stroke-dashoffset', -t * 50); a2.attr('stroke-dashoffset', -t * 50); ch.forEach((c, n) => c.g.attr('transform', `translate(${c.x} ${c.y}) scale(${(1 + .07 * Math.sin(t * 5 + n * 3)).toFixed(3)}) translate(${-c.x} ${-c.y})`)); q.attr('transform', `translate(0 ${(Math.sin(t * 4) * 5).toFixed(1)})`); });
    }
    if (i === 3) {
      P('M10 -122 H170 V46 H10Z', C.white, 5, C.coal, .9); P('M30 -90 H110 M30 -64 H90', C.dim, 4);
      const hb = art.append('g'); hb.append('path').attr('d', HEART).attr('fill', C.accent).attr('fill-opacity', .25).attr('stroke', C.accent).attr('stroke-width', 8).attr('stroke-linejoin', 'round');
      const head = art.append('g'); cur = head; head.append('circle').attr('cx', -96).attr('cy', -64).attr('r', 32).attr('fill', 'none').attr('stroke', C.white).attr('stroke-width', 5);
      P('M-128 -72 C-120 -112 -76 -112 -66 -76', C.white, 5); [-108, -84].forEach(x => head.append('circle').attr('cx', x).attr('cy', -62).attr('r', 11).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 4)); P('M-104 -40 q8 8 16 0', C.white, 4); cur = art;
      P('M-96 -32 V60 M-96 60 L-120 120 M-96 60 L-72 120', C.white, 5);
      const arm = art.append('g'); cur = arm; P('M-96 -4 L-30 -40', C.white, 5); P('M-30 -40 L26 -86', C.accent, 7); cur = art; tone(-200, 100, 1, -1);
      live.push(t => { arm.attr('transform', `rotate(${(Math.sin(t * 5) * 7).toFixed(2)} -96 -4)`); head.attr('transform', `translate(0 ${(Math.sin(t * 3) * 3).toFixed(1)})`); hb.attr('transform', `translate(112 -26) scale(${(.55 * (1 + .06 * Math.pow(Math.max(0, Math.sin(t * 7)), 4))).toFixed(3)})`); });
    }
    if (i === 4) {
      const pts = []; for (let n = 0; n < 24; n++) { const t = n / 24 * Math.PI * 2, r = n % 2 ? 128 : 96; pts.push(`${(Math.cos(t) * r * 1.6).toFixed(0)},${(Math.sin(t) * r * .62).toFixed(0)}`); }
      const sg = art.append('g'); sg.append('polygon').attr('points', pts.join(' ')).attr('fill', C.accent).attr('fill-opacity', .16).attr('stroke', C.white).attr('stroke-width', 6).attr('stroke-linejoin', 'round');
      label(sg, 0, 22, '¡LISTO!', {size: 84, anchor: 'middle', weight: 800, font: F.head, track: .04, color: C.accent});
      const s1 = P('M-190 -70 l8 -22 l8 22 l22 8 l-22 8 l-8 22 l-8 -22 l-22 -8Z', C.white, 3), s2 = P('M170 52 l6 -16 l6 16 l16 6 l-16 6 l-6 16 l-6 -16 l-16 -6Z', C.accent, 3);
      live.push(t => { sg.attr('transform', `rotate(${(Math.sin(t * 17) * 1.4).toFixed(2)}) scale(${(1 + .035 * Math.sin(t * 11)).toFixed(3)})`); s1.attr('transform', `rotate(${(t * 120) % 360} -190 -62)`); s2.attr('transform', `rotate(${(-t * 140) % 360} 176 52)`); });
    }
    return {u, at: .85 + i * .42, live: t => live.forEach(fn => fn(t))};
  });
  return {seek(t) {
    k.head(t); bar.set(span(t, .25, .6), span(t, k.out, .4));
    const n1 = Math.round(p.topic.length * snap(span(t, .5, .8))), n2 = Math.round(p.keyword.length * snap(span(t, 1.15, .6)));
    const a = up(p.topic).slice(0, n1), blink = (t % .6 < .3 && n2 < p.keyword.length) ? '|' : '';
    txt.selectAll('tspan').text(a); txtAcc.selectAll('tspan').attr('x', m + 40 * S + (a.length + 1) * 29 * S * .63).text(n1 >= p.topic.length ? '+ ' + up(p.keyword).slice(0, n2) + blink : '');
    panels.forEach((q, i) => { q.u.set(span(t, q.at, .55), span(t, k.out + i * .04, .4)); if (t > q.at + .4) q.live(t - q.at); });
  }};
}
