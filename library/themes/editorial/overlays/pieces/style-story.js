import {C, F, text, stage, span, clamp, ease, POP, MAIN, RISE, measure} from '../../kit.js';
import {pathD, draw, lerp} from './_dense.js';
import {tool, rrD, circD, put, REG, HAIR} from './_tool.js';
import {sp4} from './_obj.js';

// "Teach it your style once": ONE scene told on the absolute story clock (props.base + t), mounted by every shot at its own start so cuts are invisible.
// Ground = the merlot ground of the theme (gradient, drifting pools, hairline grid, running head, one headline slot with an italic gold accent word, a gold comet
// that leads the eye). Drawing = ONE object that changes shape: a chat bubble that is typed again and again (tally, strike) > the same rounded rect grows into
// an index card of five rules (pencil, number badges, TONE / WORDS / NEVER glyphs) > the card sits in a clipboard > its rules paste into a prompt bar with a
// stopwatch > the bar opens into chat windows that all start with a gold "5 RULES" chip > a reply in your tone (the tone wave signs it) > its first line gets a gold
// underline > the card comes back, an ink stamp checks it once > an infinity loop carries copies of the card forever.
// props: base, fig, head [[storyAt, 'LABEL']], words [[storyAt, [[text, colour, font]]]], comet {to, at}, ev (absolute story seconds, from the narration, see build-beats.mjs)
export const meta = {duration: 4, live: true};
export const defaults = {base: 0, fig: '01 / 12', head: [[0, 'SAY IT ONCE']], words: [[0, [['say it', 'cream', 'head'], ['once.', 'gold', 'italic']]]], comet: {to: [540, 900], at: .02}, ev: {}};
const SLOT_Y = 480, CX = 540, COL = {cream: C.surface, gold: C.accent, rose: C.rose}, FNT = {head: F.head, italic: F.italic}, OY = 1030;

const win = (A, a, b, fi = .25, fo = .25) => clamp(ease(span(A, a, fi)) * (1 - ease(span(A, b, fo))));
const wave = (x0, x1, y, amp, n = 3) => { let d = ''; for (let k = 0; k <= 40; k++) { const u = k / 40, x = x0 + (x1 - x0) * u; d += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + (y - Math.sin(u * Math.PI * 2 * n) * amp * Math.sin(Math.PI * u) ** .6).toFixed(1); } return d; };
const inf = (u, w = 300, h = 120) => { const a = u * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), k = 1 + s * s; return [w * c / k, h * s * c / k * 1.6]; };
const infD = (w, h) => { let d = ''; for (let k = 0; k <= 80; k++) { const [x, y] = inf(k / 80, w, h); d += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); } return d; };
const kf = (A, keys) => { if (A <= keys[0][0]) return keys[0].slice(1); for (let i = 1; i < keys.length; i++) if (A <= keys[i][0]) { const [a, ...p] = keys[i - 1], [b, ...q] = keys[i], e = MAIN(span(A, a, b - a)); return p.map((v, j) => lerp(v, q[j], e)); } return keys.at(-1).slice(1); };

function figure(host, p) {
  const T = tool(host, {dur: 99}), root = T.st.root, E = p.ev, ph = E.ph, W = root.append('g').attr('transform', `translate(540 ${OY}) scale(1.08)`);
  const lay = n => W.append('g').attr('data-l', n), sh = (g, d, o) => T.shape(g, d, o), fd = (n, a, d) => T.fade(n, a, d);
  const bar = (g, x0, x1, y, a, sw = 10, col = C.ink) => sh(g, `M${x0} ${y}H${x1}`, {stroke: col, sw, t0: a, t1: a + .2});
  const mono = (g, x, y, s, o = {}) => text(g, x, y, s, {font: F.mono, size: 28, weight: 500, color: C.ink, opacity: 0, ...o});

  // ---- layers, back to front
  const L = {board: lay(), card: lay(), thread: lay(), tool: lay(), win3: lay(), win2: lay(), win1: lay(), marks: lay(), loop: lay(), stamp: lay()};

  // ============ 1-2: the same message, typed again and again
  const t = E.stop, echoY = [-290, -120, 50, 220], bubbleD = (y) => rrD(-230, y, 460, 130, 40);
  const heroFill = L.card.append('rect').attr('fill', C.stone).attr('opacity', 0), heroLine = L.card.append('rect').attr('fill', 'none').attr('stroke', C.surface).attr('stroke-width', 3).attr('opacity', 0);
  const hbars = L.card.append('g'); [[340, -258], [280, -230], [200, -202]].forEach(([w, y], i) => bar(hbars, -200, -200 + w, y + 0, t + .35 + i * .08, 10));
  const tail = L.card.append('g'); sh(tail, 'M-170 -160L-196 -118L-130 -160Z', {fill: C.stone, reg: REG, t0: t + .2, t1: t + .45, f0: t + .3});
  const echo = echoY.slice(1).map((y, k) => { const g = L.thread.append('g'), a = [E.e1, E.e2, E.e3][k];
    sh(g, bubbleD(y), {fill: C.stone, reg: REG, t0: a, t1: a + .28, f0: a + .1}); [[340, 32], [280, 62], [200, 92]].forEach(([w, dy], i) => bar(g, -200, -200 + w, y + dy, a + .14 + i * .06, 10)); return {g, a, y}; });
  const tally = L.marks.append('g'); [0, 1, 2, 3].forEach(i => sh(tally, `M${300 + i * 34} -90V70`, {stroke: C.surface, sw: 7, t0: E.tl[Math.min(i, 2)] + (i === 3 ? .15 : 0), t1: E.tl[Math.min(i, 2)] + (i === 3 ? .15 : 0) + .18}));
  sh(tally, 'M284 40L414 -62', {stroke: C.alert, sw: 8, t0: E.slash, t1: E.slash + .22});
  const strike = sh(L.marks, 'M-262 -140L262 285', {stroke: C.alert, sw: 9, t0: E.slash + .1, t1: E.slash + .4});

  // ============ 3-5: the same rounded rect becomes an index card of five rules
  const rowY = i => -210 + i * 113, rows = L.card.append('g'), cardTop = rows.append('g');
  mono(cardTop, -210, -268, 'MIS 5 REGLAS', {color: C.ink}); fd(cardTop.select('text'), E.wr + .3, .25);
  const badges = [], rowNodes = [];
  for (let i = 0; i < 5; i++) { const y = rowY(i), a = E.rows[i], g = rows.append('g');
    sh(g, circD(-190, y, 30), {stroke: C.ink, sw: 3, t0: a, t1: a + .2}); const gold = g.append('circle').attr('cx', -190).attr('cy', y).attr('r', 30).attr('fill', C.accent).attr('opacity', 0); badges.push(gold);
    fd(mono(g, -190, y + 10, String(i + 1), {anchor: 'middle'}), a + .1, .15); sh(g, `M-140 ${y + 36}H210`, {stroke: C.ink, sw: HAIR + .5, sop: .6, t0: a + .05, t1: a + .3}); rowNodes.push({g, y}); }
  const lab = (i, s, a) => fd(mono(rowNodes[i].g, -140, rowNodes[i].y + 10, s, {size: 34}), a, .2);
  lab(0, 'TONO', E.tone); lab(1, 'PALABRAS', E.words); lab(2, 'NUNCA', E.never);
  sh(rowNodes[0].g, wave(120, 210, rowY(0) + 2, 20, 2.5), {stroke: C.ink, sw: 4, t0: E.tone + .1, t1: E.tone + .45});
  const q1 = rowNodes[1].g; sh(q1, `M130 ${rowY(1) + 12}q-2 -22 14 -34M168 ${rowY(1) + 12}q-2 -22 14 -34`, {stroke: C.ink, sw: 6, t0: E.words + .1, t1: E.words + .4});
  const q2 = rowNodes[2].g; sh(q2, circD(170, rowY(2) - 2, 30), {stroke: C.alert, sw: 6, t0: E.never + .15, t1: E.never + .42}); sh(q2, `M148 ${rowY(2) + 18}L192 ${rowY(2) - 22}`, {stroke: C.alert, sw: 6, t0: E.never + .38, t1: E.never + .56});
  [3, 4].forEach((i, k) => { const y = rowY(i); [[-140, 120, 0], [-140, 40, 1]].forEach(([x, w], j) => bar(rowNodes[i].g, x, x + 160 + w * (j ? 0 : 1) + (k ? -30 : 20), y + 6 + j * 0, E.say + .05 + k * .12, 10)); });
  // pencil that writes the rules (tip follows the row being written)
  const pencil = L.card.append('g').attr('opacity', 0); pathD(pencil, 'M0 0L-12 -34L-40 -190L-12 -200L16 -44Z', {fill: C.accent, stroke: C.surface, sw: 3}); pathD(pencil, 'M0 0L-12 -34L16 -44Z', {fill: C.ink});

  // ============ 6: clipboard
  const board = L.board.append('g'); sh(board, rrD(-300, -390, 600, 780, 44), {fill: C.umber, reg: REG, t0: E.save, t1: E.save + .4, f0: E.save + .25});
  sh(board, rrD(-84, -430, 168, 84, 24), {fill: C.accent, reg: REG, t0: E.somewhere, t1: E.somewhere + .3, f0: E.somewhere + .2}); sh(board, 'M-44 -392H44', {stroke: C.ink, sw: 5, t0: E.somewhere + .2, t1: E.somewhere + .4});

  // ============ 7: paste in seconds (prompt bar + stopwatch)
  const bar2 = L.win1.append('g'), barLine = bar2.append('rect').attr('fill', C.deep).attr('fill-opacity', .7).attr('stroke', C.surface).attr('stroke-width', 3).attr('opacity', 0);
  const swg = L.tool.append('g'); sh(swg, circD(250, -190, 105), {fill: C.stone, reg: REG, t0: E.you, t1: E.you + .4, f0: E.you + .3});
  sh(swg, rrD(232, -322, 36, 22, 8), {fill: C.accent, reg: [2, 3], t0: E.you + .2, t1: E.you + .4, f0: E.you + .3}); let tk = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r0 = i % 3 ? 82 : 74; tk += `M${(250 + Math.sin(a) * r0).toFixed(1)} ${(-190 - Math.cos(a) * r0).toFixed(1)}L${(250 + Math.sin(a) * 92).toFixed(1)} ${(-190 - Math.cos(a) * 92).toFixed(1)}`; }
  sh(swg, tk, {stroke: C.ink, sw: 3, t0: E.you + .3, t1: E.you + .55});
  const hand = swg.append('path').attr('d', 'M0 6L0 -78').attr('stroke', C.ink).attr('stroke-width', 6).attr('stroke-linecap', 'round').attr('opacity', 0), hub = swg.append('circle').attr('r', 9).attr('fill', C.ink).attr('opacity', 0);
  const flyBars = [0, 1, 2].map(i => L.tool.append('rect').attr('width', 86 - i * 14).attr('height', 14).attr('rx', 7).attr('fill', C.surface).attr('opacity', 0));
  const chip = L.tool.append('g').attr('opacity', 0); chip.append('rect').attr('x', -300).attr('y', 196).attr('width', 190).attr('height', 56).attr('rx', 28).attr('fill', C.accent); text(chip, -205, 234, '5 REGLAS', {font: F.mono, size: 28, weight: 500, anchor: 'middle', color: C.ink});

  // ============ 8-10: chat windows that all begin with the rules
  const winG = (g, rot, x, y) => { g.attr('data-r', rot); return g; };
  const wins = [L.win1, L.win2, L.win3], wdef = [{x: 0, y: -40, r: 0, a: E.start}, {x: -195, y: -90, r: -8, a: E.every2}, {x: 195, y: -70, r: 7, a: E.chat}];
  const front = {rect: wins[0].append('rect').attr('fill', C.ink).attr('stroke', C.surface).attr('stroke-width', 3).attr('opacity', 0)};
  const wcont = wdef.map((w, k) => { const g = wins[k].append('g').attr('opacity', 0);
    if (k) { g.append('rect').attr('x', -190).attr('y', -170).attr('width', 380).attr('height', 340).attr('rx', 34).attr('fill', C.ink).attr('stroke', C.surface).attr('stroke-width', 3); }
    return {g, w}; });
  [1, 2].forEach(k => { const g = wcont[k].g; g.append('rect').attr('x', -150).attr('y', -130).attr('width', 150).attr('height', 44).attr('rx', 22).attr('fill', C.accent); g.append('rect').attr('x', -150).attr('y', -60).attr('width', 220).attr('height', 60).attr('rx', 24).attr('fill', C.stone); g.append('path').attr('d', 'M-130 -36H30M-130 -16H-30').attr('stroke', C.ink).attr('stroke-width', 8).attr('stroke-linecap', 'round'); g.append('path').attr('d', 'M-150 50H80M-150 80H20M-150 110H110').attr('stroke', C.line).attr('stroke-width', 8).attr('stroke-linecap', 'round'); });
  const f1 = wcont[0].g; // front window contents (window rect is the morphing rect)
  const chip1 = f1.append('g'); chip1.append('rect').attr('x', -228).attr('y', -150).attr('width', 190).attr('height', 56).attr('rx', 28).attr('fill', C.accent); text(chip1, -133, -112, '5 REGLAS', {font: F.mono, size: 28, weight: 500, anchor: 'middle', color: C.ink});
  const ub = f1.append('g'); ub.append('rect').attr('x', -10).attr('y', -80).attr('width', 240).attr('height', 82).attr('rx', 30).attr('fill', C.stone); ub.append('path').attr('d', 'M20 -52H200M20 -26H130').attr('stroke', C.ink).attr('stroke-width', 8).attr('stroke-linecap', 'round');
  const rb = f1.append('g').attr('opacity', 0); rb.append('rect').attr('x', -228).attr('y', 30).attr('width', 330).attr('height', 220).attr('rx', 32).attr('fill', C.surface); rb.append('path').attr('d', 'M-180 160H60M-180 192H20M-180 224H70').attr('stroke', C.line).attr('stroke-width', 8).attr('stroke-linecap', 'round');
  const rline = rb.append('path').attr('d', 'M-180 128H70').attr('stroke', C.ink).attr('stroke-width', 8).attr('stroke-linecap', 'round');
  const rwave = pathD(rb, wave(-180, -60, 82, 22, 2.5), {stroke: C.accent, sw: 6});
  const under = pathD(L.marks, 'M-186 146Q-60 154 84 142', {stroke: C.accent, sw: 10}), tag = text(L.marks, 270, 140, 'LÍNEA 1', {font: F.mono, size: 28, weight: 500, color: C.accent, opacity: 0});
  const arrow = pathD(L.marks, 'M262 118Q200 96 100 134M100 134l30 -4M100 134l12 -26', {stroke: C.surface, sw: 4});

  // ============ 11: one ink stamp, once
  const stamp = L.stamp.append('g').attr('opacity', 0); pathD(stamp, rrD(-50, -150, 100, 78, 22), {fill: C.accent, stroke: C.surface, sw: 3}); pathD(stamp, rrD(-26, -80, 52, 64, 8), {fill: C.stone, stroke: C.surface, sw: 3}); pathD(stamp, rrD(-78, -20, 156, 36, 12), {fill: C.umber, stroke: C.surface, sw: 3});
  const check = pathD(L.stamp, 'M-62 -4L-14 52L74 -64', {stroke: C.accent, sw: 24}), onceTxt = text(L.stamp, 0, 372, 'UNA VEZ', {font: F.mono, size: 34, weight: 500, anchor: 'middle', color: C.accent, opacity: 0});

  // ============ 12: infinity, carrying the card for ever
  const lemn = pathD(L.loop, infD(330, 150), {stroke: C.surface, sw: 4}), riders = [0, 1, 2, 3].map(() => L.loop.append('g').attr('opacity', 0)); riders.forEach(g => { g.append('rect').attr('x', -44).attr('y', -58).attr('width', 88).attr('height', 116).attr('rx', 16).attr('fill', C.stone).attr('stroke', C.surface).attr('stroke-width', 3); g.append('path').attr('d', 'M-26 -30H26M-26 -8H26M-26 14H6').attr('stroke', C.ink).attr('stroke-width', 5).attr('stroke-linecap', 'round'); });

  const cardTexts = L.card.selectAll('text');
  const tipOf = (A) => { let j = -1; for (let i = 0; i < 5; i++) if (A >= E.rows[i]) j = i; if (j < 0) return null; const q = span(A, E.rows[j] + .05, .25); return [lerp(-140, 200, q), rowY(j) + 30]; };
  return {seek(tt) {
    const A = p.base + tt; T.apply(A);
    // ---- hero rect keyframes (bubble > card), and the card's own group
    const bubbleIn = RISE(span(A, t + .02, .35)), [hx, hy, hw, hh, hr] = kf(A, [[E.wr - .02, -230, -290, 460, 130, 40], [E.wr + .5, -250, -330, 500, 660, 30]]);
    const heroOp = clamp(bubbleIn * 2);
    [heroFill, heroLine].forEach(n => n.attr('x', hx).attr('y', hy + (1 - bubbleIn) * 24).attr('width', hw).attr('height', hh).attr('rx', hr).attr('opacity', heroOp.toFixed(3)));
    heroFill.attr('transform', `translate(${REG[0]} ${REG[1]})`);
    hbars.attr('opacity', (1 - ease(span(A, E.wr - .1, .15))).toFixed(3)); tail.attr('opacity', (1 - ease(span(A, E.wr - .1, .15))).toFixed(3));
    rows.attr('opacity', 1); cardTop.attr('opacity', 1);
    echo.forEach(({g, a, y}) => { const m = MAIN(span(A, E.wr - .25, .5)); g.attr('transform', `translate(0 ${(lerp(0, echoY[0] - y, m)).toFixed(1)})`).attr('opacity', (1 - clamp(m * 1.3)).toFixed(3)); });
    L.thread.attr('opacity', 1);
    tally.attr('opacity', (1 - ease(span(A, E.wr - .1, .2))).toFixed(3)); strike.g.attr('opacity', (1 - ease(span(A, E.wr - .1, .2))).toFixed(3));
    // active row badge in gold
    badges.forEach((b, i) => { if (i > 2) { b.attr('opacity', 0); return; } const a = [E.rows[0], E.tone, E.words, E.never, E.say][i] ?? E.rows[i]; const nxt = [E.words, E.never, E.say, E.say + .4, E.say + .8][i]; b.attr('opacity', (ease(span(A, a, .15)) * (1 - ease(span(A, nxt, .2)))).toFixed(3)); });
    const tip = tipOf(A), pe = tip ? win(A, E.rows[0] - .1, E.tone - .05, .12, .2) : 0; pencil.attr('opacity', pe.toFixed(3)); if (tip) pencil.attr('transform', `translate(${(tip[0] + 6).toFixed(1)} ${(tip[1] - 14).toFixed(1)}) rotate(38)`);
    // ---- board group: the card + clipboard travel together
    const toSide = MAIN(span(A, E.paste - .15, .5)), toCorner = MAIN(span(A, ph.start + .1, .5)), back = MAIN(span(A, E.do, .55)), toLoop = MAIN(span(A, E.forever - .1, .5));
    let gx = 0, gy = 0, gs = 1;
    gx = lerp(0, -255, toSide); gy = lerp(0, -170, toSide); gs = lerp(1, .5, toSide);
    gx = lerp(gx, -390, toCorner); gy = lerp(gy, -300, toCorner); gs = lerp(gs, .3, toCorner);
    gx = lerp(gx, 0, back); gy = lerp(gy, 0, back); gs = lerp(gs, 1, back);
    gx = lerp(gx, 0, toLoop); gy = lerp(gy, 0, toLoop); gs = lerp(gs, .5, toLoop);
    cardTexts.style('display', gs < .8 ? 'none' : null);
    const bg = `translate(${gx.toFixed(1)} ${gy.toFixed(1)}) scale(${gs.toFixed(4)})`;
    [L.board, L.card].forEach(n => n.attr('transform', bg)); L.board.attr('opacity', win(A, E.save, ph.start + .05, .2, .3).toFixed(3));
    // ---- paste: prompt bar, flying rows, stopwatch
    const barIn = RISE(span(A, E.you, .4)), bx = -330, by = lerp(240, 170, barIn), morph = MAIN(span(A, ph.start, .5));
    const [wx, wy, ww, wh, wr] = [-250, -170, 500, 460, 36], bxs = lerp(bx, wx, morph), bys = lerp(170, wy, morph), bws = lerp(660, ww, morph), bhs = lerp(120, wh, morph), brs = lerp(60, wr, morph);
    barLine.attr('x', bxs).attr('y', bys + (1 - barIn) * 70).attr('width', bws).attr('height', bhs).attr('rx', brs).attr('opacity', (clamp(barIn * 2) * (1 - ease(span(A, E.do - .2, .25)))).toFixed(3)).attr('fill', morph > 0 ? C.ink : C.deep).attr('fill-opacity', lerp(.7, 1, morph));
    flyBars.forEach((n, i) => { const q = span(A, E.paste + i * .07, .32), e = MAIN(q), x = lerp(-250, -230 + i * 14, e), y = lerp(-70 + i * 22, 224, e) - Math.sin(Math.PI * e) * 80; n.attr('x', x).attr('y', y).attr('opacity', (q > 0 && q < 1 ? 1 : 0)); });
    chip.attr('opacity', (ease(span(A, E.paste + .3, .12)) * (1 - morph)).toFixed(3)).attr('transform', `translate(${(1 - RISE(span(A, E.paste + .3, .3))) * 0} 0)`);
    swg.attr('opacity', (win(A, E.you, ph.start + .02, .2, .2)).toFixed(3)).attr('transform', `translate(0 ${(-ease(span(A, ph.start, .3)) * 40).toFixed(1)})`);
    const sw = MAIN(span(A, E.seconds - .05, .5)); hand.attr('opacity', ease(span(A, E.you + .5, .1))).attr('transform', `translate(250 -190) rotate(${(sw * 340).toFixed(1)})`); hub.attr('cx', 250).attr('cy', -190).attr('opacity', ease(span(A, E.you + .5, .1)));
    // ---- windows
    wdef.forEach(({x, y, r, a}, k) => { if (!k) return; const q = POP(span(A, a, .45), 1.1), o = win(A, a, E.do, .2, .3); wcont[k].g.attr('opacity', o.toFixed(3)).attr('transform', `translate(${(x * Math.max(0, q)).toFixed(1)} ${(y * Math.max(0, q)).toFixed(1)}) rotate(${(r * q).toFixed(2)}) scale(${(.6 + .4 * q).toFixed(3)})`); });
    const fo = win(A, ph.start + .1, E.do, .05, .3); f1.attr('opacity', fo.toFixed(3)); chip1.attr('opacity', ease(span(A, E.with, .25)).toFixed(3)); ub.attr('opacity', ease(span(A, ph.start + .3, .3)).toFixed(3));
    rb.attr('opacity', ease(span(A, E.sounds, .35)).toFixed(3)).attr('transform', `translate(0 ${((1 - RISE(span(A, E.sounds, .45))) * 26).toFixed(1)})`);
    draw(rwave, ease(span(A, E.like - .1, .6)), 200); rline.attr('stroke', C.ink);
    // morphing window rect fades out as the card returns
    barLine.attr('stroke-opacity', 1);
    // ---- underline of the first line
    draw(under, MAIN(span(A, E.firstW, .45)), 260).attr('opacity', win(A, E.firstW, E.do, .02, .25).toFixed(3)); tag.attr('opacity', (ease(span(A, E.line, .25)) * (1 - ease(span(A, E.do, .25)))).toFixed(3));
    draw(arrow, MAIN(span(A, E.line - .05, .4)), 220).attr('opacity', win(A, E.line - .05, E.do, .02, .25).toFixed(3));
    // ---- stamp
    const dn = span(A, E.once - .28, .28), up = span(A, E.once + .12, .3), sy = lerp(-300, 0, FALLC(dn)) - 60 * ease(up), sop = win(A, E.once - .5, E.forever + .15, .15, .25);
    stamp.attr('opacity', sop.toFixed(3)).attr('transform', `translate(160 ${(-265 + sy).toFixed(1)}) rotate(-5)`);
    draw(check, MAIN(span(A, E.once + .05, .25)), 200).attr('opacity', (ease(span(A, E.once + .05, .06)) * (1 - ease(span(A, E.forever, .3)))).toFixed(3)); onceTxt.attr('opacity', (ease(span(A, E.once + .3, .25)) * (1 - ease(span(A, E.forever - .1, .3)))).toFixed(3));
    check.attr('transform', 'translate(160 -285) scale(.6)');
    // ---- infinity
    draw(lemn, MAIN(span(A, E.reuse, .8)), 3200).attr('opacity', ease(span(A, E.reuse, .15)).toFixed(3));
    riders.forEach((g, i) => { const [x, y] = inf((A * .17 + i / 4) % 1, 330, 150), o = ease(span(A, E.forever - .05 + i * .1, .25)); g.attr('opacity', o.toFixed(3)).attr('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(.75 + .15 * Math.cos((A * .17 + i / 4) * Math.PI * 4)).toFixed(3)})`); });
  }};
}
const FALLC = x => clamp(x) ** 3;

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, id = st.uid('ss');
  const grad = st.defs.append('linearGradient').attr('id', `${id}-bg`).attr('gradientUnits', 'userSpaceOnUse').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1920);
  [[0, C.deep], [.5, C.wine], [.8, C.ink], [1, C.deep]].forEach(([o, c]) => grad.append('stop').attr('offset', o).attr('stop-color', c));
  const pool = (n, color, op) => { const r = st.defs.append('radialGradient').attr('id', `${id}-${n}`); r.append('stop').attr('offset', 0).attr('stop-color', color).attr('stop-opacity', op); r.append('stop').attr('offset', 1).attr('stop-color', color).attr('stop-opacity', 0); };
  pool('p1', C.umber, .75); pool('p2', C.rose, .22); pool('p3', C.accent, .15);
  const field = st.root.append('g'); field.append('rect').attr('width', 1080).attr('height', 1920).attr('fill', `url(#${id}-bg)`);
  const blobs = [['p1', 900], ['p2', 620], ['p3', 520]].map(([n, r]) => field.append('circle').attr('r', r).attr('fill', `url(#${id}-${n})`));
  let gd = ''; for (let i = -1; i < 14; i++) gd += `M${i * 90} -90V2010`; for (let j = -1; j < 24; j++) gd += `M-90 ${j * 90}H1170`;
  const grid = pathD(field, gd, {stroke: C.surface, sw: 1.2, op: .05}), g = st.root.append('g');
  const headTxt = text(g, 72, 288, '', {font: F.mono, size: 28, weight: 500, track: .06, color: C.rose}), numTxt = text(g, 1008, 288, p.fig, {font: F.mono, size: 28, weight: 500, track: .06, color: C.rose, anchor: 'end'});
  const headRule = pathD(g, 'M72 312H1008', {stroke: C.rose, sw: 2, op: .6});
  const fitW = (s, font, w, max) => Math.min(max, 100 * w / measure(s, 100, {font}));
  const words = p.words.map(([at, parts], i, a) => {
    const joined = parts.map(q => q[0]).join(' '), size = fitW(joined, F.head, 880, 200), gap = size * .16, ws = parts.map(([s, , f]) => measure(s, size, {font: FNT[f]})), tot = ws.reduce((x, y) => x + y, 0) + gap * (parts.length - 1);
    let x = CX - tot / 2; const gg = g.append('g'), nodes = parts.map(([s, col, f], j) => { const n = text(gg, x, SLOT_Y, s, {font: FNT[f], size, color: COL[col]}), cx = x + ws[j] / 2; x += ws[j] + gap; return {n, cx}; });
    return {gg, nodes, size, at, out: i + 1 < a.length ? a[i + 1][0] : 1e9, accentX: nodes.at(-1).cx};
  });
  const comet = g.append('g'), tail = pathD(comet, 'M0 0', {stroke: C.accent, sw: 7, op: .5}), head = comet.append('circle').attr('r', 12).attr('fill', C.glow);
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%'; el.appendChild(host); const fig = figure(host, p);
  return {seek(t) {
    const T = p.base + t; fig.seek(t);
    blobs[0].attr('cx', 540 + Math.sin(T * .31) * 300).attr('cy', 520 + Math.cos(T * .23) * 260); blobs[1].attr('cx', 860 + Math.sin(T * .27 + 2) * 240).attr('cy', 1250 + Math.cos(T * .35) * 300);
    blobs[2].attr('cx', 200 + Math.sin(T * .22 + 4) * 200).attr('cy', 900 + Math.cos(T * .29 + 1) * 380); grid.attr('transform', `translate(${((T * 9) % 90).toFixed(1)} ${((T * 13) % 90).toFixed(1)})`);
    let hd = p.head[0][1]; p.head.forEach(([at, s]) => { if (T >= at - .001) hd = s; }); headTxt.text(hd);
    draw(headRule, ease(span(T, 0, .8)), 936).attr('opacity', .6);
    words.forEach(w => { const q = ease(span(T, w.out, .2)); w.gg.attr('opacity', (1 - clamp(q * 1.4)).toFixed(3)); w.nodes.forEach((o, j) => { const pin = RISE(span(T, w.at + j * .07, .3)), y = (1 - pin) * w.size * .8 - q * w.size * .6; o.n.attr('opacity', clamp(pin * 2.5).toFixed(3)).attr('transform', `translate(0 ${y.toFixed(1)})`); }); });
    const cur = [...words].reverse().find(w => w.at <= p.base + .3) ?? words[0], c = p.comet, q = span(t, c.at, .34), e = MAIN(q), x0 = cur.accentX, y0 = SLOT_Y - 70, x1 = c.to[0], y1 = c.to[1];
    const cx = lerp(x0, x1, e), cy = lerp(y0, y1, e) - Math.sin(Math.PI * e) * 40;
    comet.attr('opacity', q > 0 && q < 1 ? (1 - ease(span(q, .75, .25))).toFixed(3) : 0); head.attr('cx', cx).attr('cy', cy);
    tail.attr('d', `M${lerp(x0, cx, 0).toFixed(1)} ${y0}Q${(lerp(x0, cx, .5) + 24).toFixed(1)} ${(lerp(y0, cy, .5) - 50).toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)}`);
  }};
}
