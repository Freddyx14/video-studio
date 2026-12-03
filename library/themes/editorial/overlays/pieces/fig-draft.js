import {C, F, text, label, span, clamp, ease, POP, MAIN, FALL, RISE} from '../../kit.js';
import {tool, rrD, circD, put, hatchD, REG, HAIR} from './_tool.js';
import {sp4} from './_obj.js';
import {spline} from './_ink.js';
import {typedStr, lerp} from './_dense.js';

// One printed illustration per phrase of "your first draft should be ugly", in the editorial hand (cream outline drawn stroke by stroke, flat fills offset
// against it, 45 degree hatching, one gold spot on the focal part), over the shared ground (draft-ground). props.beat picks the drawing; props.ev = seconds
// into the shot at which the spoken words land; props.n = figure number. Beats: finish, bad, ask, polish, cut, keep, edit, blank, ugly, good, done
// (the last three are ONE vase that is lumpy, then straightened, then glazed: each shot starts where the previous ended). Pure in t.
export const meta = {duration: 2, live: true};
export const defaults = {beat: 'finish', ev: {}, n: 1, of: 11, dur: 2, sc: 1.4};
const CY = 985;
const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}Z`;
const poly = pts => 'M' + pts.map(q => q[0] + ' ' + q[1]).join('L') + 'Z';
const loopD = (rx, ry, seed = 0) => { let d = ''; const N = 60; for (let k = 0; k <= N; k++) { const a = -2.2 + k / N * 7.2, w = 1 + .05 * Math.sin(a * 2 + seed) + .03 * Math.sin(a * 5 + seed * 2), r = 1 + (k / N) * .06; d += (k ? 'L' : 'M') + (Math.cos(a) * rx * w * r).toFixed(1) + ' ' + (Math.sin(a) * ry * w * r).toFixed(1); } return d; };
const wob = (x0, x1, y, amp, ph = 0) => { let d = ''; for (let k = 0; k <= 16; k++) { const x = lerp(x0, x1, k / 16); d += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + (y + amp * Math.sin(k * 1.3 + ph)).toFixed(1); } return d; };
const spark = (g, x, y, col = C.surface) => g.append('path').attr('d', sp4(26)).attr('fill', col).attr('opacity', 0).datum({x, y});

const BEATS = {
  // the finish line: a runner dot breaks the tape between two posts
  finish(T, g, ev) {
    T.shape(g, 'M-230 134H230', {stroke: C.line, sw: HAIR + 1, t0: .02, t1: .35});
    [-150, 150].forEach((x, i) => T.shape(g, rrD(x - 16, -118, 32, 252, 10), {fill: C.stone, reg: REG, t0: .05 + i * .06, t1: .4 + i * .06, f0: .3 + i * .06}));
    T.hatch(g, rrD(134, -118, 32, 252, 10), [130, -120, 170, 140], {gap: 8, t0: .45, t1: .7, op: .6});
    T.shape(g, rrD(-134, -150, 268, 62, 14), {fill: C.surface, reg: REG, t0: .2, t1: .55, f0: .4});
    T.fade(text(g, 0, -108, 'FINISH', {font: F.mono, size: 32, weight: 500, track: .22, color: C.ink, anchor: 'middle', opacity: 0}), .5, .2);
    const lt = g.append('g'), rt = g.append('g');
    T.shape(lt, 'M-134 30H0', {stroke: C.accent, sw: 9, t0: .3, t1: .6}); T.shape(rt, 'M0 30H134', {stroke: C.accent, sw: 9, t0: .35, t1: .65});
    const run = g.append('circle').attr('r', 20).attr('fill', C.surface).attr('stroke', C.ink).attr('stroke-width', 3).attr('opacity', 0);
    return {sc: 1.4, anchor: [540, 820], tick: t => {
      const u = MAIN(span(t, .15, ev.fin - .15)), y = 134 - 20 - Math.abs(Math.sin(u * 14)) * 16 * (1 - u * .3), x = lerp(-300, 0, u);
      run.attr('cx', x.toFixed(1)).attr('cy', y.toFixed(1)).attr('opacity', clamp(u * 8) * (1 - ease(span(t, ev.fin + .35, .25))));
      const f = FALL(span(t, ev.fin, .38)); lt.attr('transform', `rotate(${(80 * f).toFixed(1)} -134 30)`); rt.attr('transform', `rotate(${(-80 * f).toFixed(1)} 134 30)`);
    }};
  },
  // something bad on purpose: a deliberately crooked house, stamped
  bad(T, g, ev) {
    const h = g.append('g').attr('transform', 'rotate(-4 0 40)');
    T.shape(h, poly([[-118, 112], [-130, -22], [-6, -20], [4, 112]]), {fill: C.stone, reg: REG, t0: .05, t1: .4, f0: .3});
    T.shape(h, poly([[-6, -20], [110, -34], [118, 108], [4, 112]]), {fill: C.wine, reg: REG, t0: .12, t1: .45, f0: .35});
    T.shape(h, 'M-152 -14L-52 -126L128 -30L-6 -26', {stroke: C.surface, sw: 4, t0: .22, t1: .55});
    T.shape(h, poly([[-92, 0], [-40, -8], [-34, 44], [-88, 52]]), {fill: C.surface, reg: REG, t0: .35, t1: .6, f0: .5});
    T.shape(h, poly([[32, 112], [30, 36], [84, 42], [90, 108]]), {fill: C.ink, t0: .4, t1: .65, f0: .55});
    T.hatch(h, poly([[-118, 112], [-130, -22], [-6, -20], [4, 112]]), [-140, -30, 10, 120], {gap: 9, t0: .6, t1: .9, op: .5});
    const st = g.append('g'); T.shape(st, rrD(-126, -30, 252, 60, 14), {fill: C.accent, reg: REG, t0: ev.stamp, t1: ev.stamp + .2, f0: ev.stamp + .08, fd: .1});
    T.fade(text(st, 0, 10, 'ON PURPOSE', {font: F.mono, size: 32, weight: 500, track: .12, color: C.ink, anchor: 'middle', opacity: 0}), ev.stamp + .12, .12);
    return {sc: 1.4, anchor: [540, 850], tick: t => { const k = POP(span(t, ev.stamp, .3), 1.4); put(st, 40, 92, lerp(1.7, 1, clamp(k)), -9); st.attr('opacity', clamp(span(t, ev.stamp, .1) * 3)); }};
  },
  // ask AI for a rough version: a prompt is typed, a crude sketch comes back
  ask(T, g, ev) {
    T.shape(g, rrD(-175, -170, 350, 96, 24), {fill: C.ink, reg: REG, t0: .03, t1: .35, f0: .2});
    const bd = g.append('g').attr('opacity', 0); bd.append('path').attr('d', sp4(20)).attr('fill', C.accent).attr('transform', 'translate(-138 -122)');
    T.fade(bd, .25, .2);
    const ty = text(g, -102, -112, '', {font: F.mono, size: 32, weight: 500, color: C.surface}), cur = g.append('rect').attr('width', 4).attr('height', 34).attr('y', -140).attr('fill', C.accent);
    T.shape(g, 'M0 -66Q30 -34 6 -2M-12 -14L6 -2L18 -18', {stroke: C.accent, sw: 5, t0: ev.page - .25, t1: ev.page + .15});
    T.shape(g, rrD(-120, 10, 240, 196, 16), {fill: C.surface, reg: REG, t0: ev.page, t1: ev.page + .3, f0: ev.page + .15});
    T.shape(g, poly([[-80, 44], [-8, 36], [-12, 100], [-84, 108]]), {stroke: C.ink, sw: 4, t0: ev.page + .15, t1: ev.page + .4});
    T.shape(g, ell(46, 76, 26, 28), {stroke: C.ink, sw: 4, t0: ev.page + .25, t1: ev.page + .5});
    T.shape(g, 'M-84 142Q-40 130 0 146T84 140M-84 176Q-30 166 40 178', {stroke: C.ink, sw: 4, t0: ev.page + .35, t1: ev.page + .6});
    return {sc: 1.4, anchor: [300, 830], tick: t => { const q = span(t, ev.type, ev.page - ev.type - .05), s = typedStr('rough draft', q); ty.text(s);
      cur.attr('x', (-102 + s.length * 19.3).toFixed(1)).attr('opacity', span(t, .2, .1) * (Math.floor(t * 5) % 2 ? .3 : 1)); }};
  },
  // do not polish it: a gem being buffed, then a red no-sign
  polish(T, g, ev) {
    const gem = poly([[-80, -34], [-46, -92], [46, -92], [80, -34], [0, 92]]);
    T.shape(g, gem, {fill: C.accent, reg: REG, t0: .05, t1: .4, f0: .3});
    T.shape(g, 'M-80 -34H80M-46 -92L-24 -34L0 92L24 -34L46 -92', {stroke: C.ink, sw: 3, t0: .25, t1: .55});
    T.hatch(g, poly([[24, -34], [80, -34], [0, 92]]), [0, -40, 90, 95], {gap: 8, t0: .5, t1: .75, op: .6});
    const cloth = g.append('g'); T.shape(cloth, rrD(-56, -26, 112, 52, 24), {fill: C.surface, reg: [3, 4], t0: .2, t1: .45, f0: .3, sw: 3});
    T.shape(cloth, 'M-32 -4Q0 -14 32 -4', {stroke: C.ink, sw: 2.5, t0: .4, t1: .55});
    const sps = [[-96, -70], [100, -60], [-30, 118], [70, 70]].map(([x, y]) => spark(g, x, y));
    const no = T.shape(g, circD(0, 10, 150), {stroke: C.alert, sw: 14, t0: ev.no, t1: ev.no + .22}).g; T.shape(g, 'M-104 -96L104 116', {stroke: C.alert, sw: 14, t0: ev.no + .12, t1: ev.no + .34});
    return {sc: 1.4, anchor: [540, 870], tick: t => {
      const rub = span(t, .25, ev.no - .25), x = Math.sin(t * 17) * 48 * (1 - FALL(span(t, ev.no - .05, .2))), fall = FALL(span(t, ev.no + .05, .35));
      put(cloth, x, -10 + 190 * fall + 24, 1, Math.sin(t * 17) * 8); cloth.attr('opacity', clamp(rub * 6) * (1 - clamp(fall * 1.6)));
      sps.forEach((n, i) => { const k = Math.max(0, POP(span(t, .35 + i * .09, .25), 1.6)), a = (1 - ease(span(t, ev.no - .05, .15))); put(n, n.datum().x, n.datum().y, k, 0); n.attr('opacity', clamp(k * 2) * a); }); }};
  },
  // cut what is wrong: scissors snip the marked-up end off a strip
  cut(T, g, ev) {
    T.shape(g, rrD(-190, -48, 240, 96, 14), {fill: C.surface, reg: REG, t0: .05, t1: .4, f0: .3});
    T.shape(g, 'M-158 -16H18M-158 18H-20', {stroke: C.ink, sw: 4, t0: .3, t1: .55});
    const bad = g.append('g'); T.shape(bad, rrD(50, -48, 140, 96, 14), {fill: C.stone, reg: REG, t0: .1, t1: .45, f0: .35});
    T.shape(bad, wob(66, 176, -4, 9), {stroke: C.alert, sw: 5, t0: .4, t1: .65}); T.hatch(bad, rrD(50, -48, 140, 96, 14), [46, -52, 194, 52], {gap: 9, t0: .55, t1: .8, color: C.alert, op: .7});
    T.shape(g, 'M50 -96V96', {stroke: C.accent, sw: 3.5, t0: .5, t1: .75, sop: .9});
    const sc = g.append('g'), mk = (a) => { const b = sc.append('g').datum(a); T.shape(b, 'M-6 0L6 0L0 86Z', {fill: C.surface, sw: 3, t0: .1, t1: .35, f0: .2}); T.shape(b, circD(0, -34, 20), {stroke: C.accent, sw: 7, t0: .15, t1: .4}); T.shape(b, 'M0 -14V0', {stroke: C.surface, sw: 4, t0: .2, t1: .4}); return b; };
    const ba = mk(1), bb = mk(-1);
    return {sc: 1.4, anchor: [540, 840], tick: t => {
      const dn = MAIN(span(t, ev.cut - .45, .4)), y = lerp(-215, -6, dn), snip = Math.sin(clamp(span(t, ev.cut - .2, .25)) * Math.PI * 2) * .5, open = 16 * (1 - span(t, ev.cut - .45, .4) * .6) + 12 * Math.max(0, snip) - 16 * clamp(span(t, ev.cut, .12));
      sc.attr('opacity', clamp(span(t, .2, .1) * 3)); sc.attr('transform', `translate(50 ${y.toFixed(1)}) scale(1.5)`);
      ba.attr('transform', `rotate(${open.toFixed(1)})`); bb.attr('transform', `rotate(${(-open).toFixed(1)})`);
      const f = FALL(span(t, ev.cut + .03, .45)); put(bad, 190 * f * .25, 260 * f, 1, 38 * f); bad.attr('opacity', 1 - clamp(f * 1.2));
    }};
  },
  // keep what is close: three attempts at a target; the closest one is circled and lifted
  keep(T, g, ev) {
    const cs = [[-124, -30, -38, .1], [0, 6, 8, .17], [124, 36, 40, .24]], cards = cs.map(([x, dx, dy, t0]) => { const c = g.append('g');
      T.shape(c, rrD(x - 52, -82, 104, 164, 16), {fill: C.surface, reg: REG, t0, t1: t0 + .3, f0: t0 + .15});
      T.shape(c, circD(x, 0, 30), {stroke: C.line, sw: 2.5, t0: t0 + .2, t1: t0 + .4}); T.shape(c, `M${x - 40} 0H${x + 40}M${x} -40V40`, {stroke: C.line, sw: 2.5, t0: t0 + .22, t1: t0 + .42});
      T.shape(c, circD(x + dx * .5, dy * .6, 11), {fill: C.ink, stroke: null, t0: t0 + .4, f0: t0 + .4, fd: .12}); return c; });
    const ring = T.shape(g, loopD(86, 114, 3), {stroke: C.accent, sw: 6, t0: ev.keep, t1: ev.keep + .3}).g;
    return {sc: 1.4, anchor: [540, 860], tick: t => { const e = MAIN(span(t, ev.keep, .35));
      cards[0].attr('opacity', 1 - .65 * e); cards[2].attr('opacity', 1 - .65 * e); cards[1].attr('transform', `translate(0 ${(-22 * POP(span(t, ev.keep, .35), 1.4)).toFixed(1)})`); ring.attr('transform', `translate(0 ${(-22 * POP(span(t, ev.keep, .35), 1.4)).toFixed(1)})`); }};
  },
  // editing a bad draft is easier: a pencil straightens wobbly lines
  edit(T, g, ev) {
    T.shape(g, rrD(-130, -160, 260, 320, 18), {fill: C.surface, reg: REG, t0: .05, t1: .4, f0: .25});
    const ys = [-100, -54, -8, 38, 84], lines = ys.map((y, i) => g.append('path').attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 5).attr('stroke-linecap', 'round').datum({y, i, w: i === 4 ? 70 : 90}));
    const pen = g.append('g'); pen.append('path').attr('d', 'M0 0L-11 -26L-11 -150L11 -150L11 -26Z').attr('fill', C.accent).attr('stroke', C.ink).attr('stroke-width', 3).attr('stroke-linejoin', 'round');
    pen.append('path').attr('d', 'M0 0L-11 -26L11 -26Z').attr('fill', C.stone).attr('stroke', C.ink).attr('stroke-width', 3).attr('stroke-linejoin', 'round');
    const ok = g.append('g'); T.shape(ok, circD(0, 0, 40), {fill: C.surface, stroke: C.ink, sw: 3, t0: ev.easy, t1: ev.easy + .2, f0: ev.easy + .1, fd: .1}); T.shape(ok, 'M-18 2L-5 16L19 -14', {stroke: C.ink, sw: 8, t0: ev.easy + .12, t1: ev.easy + .3});
    return {sc: 1.4, anchor: [540, 850], tick: t => {
      const u = span(t, ev.fix, ev.easy - ev.fix), tipY = lerp(-110, 96, MAIN(u)), tipX = Math.sin(MAIN(u) * Math.PI * 6) * 62;
      lines.forEach(n => { const {y, i, w} = n.datum(), a = 15 * (1 - ease(clamp((tipY - (y - 16)) / 32))); n.attr('d', wob(-w, w, y, a, i * 2)).attr('opacity', ease(span(t, .15 + i * .06, .2))); });
      put(pen, tipX, tipY, 1, 32); pen.attr('opacity', ease(span(t, ev.fix - .15, .15)) * (1 - ease(span(t, ev.easy, .2))));
      const k = Math.max(0, POP(span(t, ev.easy, .3), 1.6)); put(ok, 112, -148, k); ok.attr('opacity', clamp(k * 2)); }};
  },
  // than staring at a blank page: an eye over an empty page and one blinking cursor
  blank(T, g, ev) {
    T.shape(g, rrD(-136, 20, 272, 196, 18), {fill: C.surface, reg: REG, t0: .05, t1: .4, f0: .25});
    const eye = g.append('g'); T.shape(eye, 'M-128 -96Q0 -204 128 -96Q0 12 -128 -96Z', {fill: C.surface, reg: REG, t0: .1, t1: .5, f0: .35});
    T.shape(eye, circD(0, -96, 48), {fill: C.wine, sw: 3, t0: .35, t1: .6, f0: .5}); T.shape(eye, circD(0, -96, 20), {fill: C.ink, stroke: null, t0: .5, f0: .5, fd: .12}); T.shape(eye, circD(-12, -108, 7), {fill: C.surface, stroke: null, t0: .6, f0: .6, fd: .12});
    T.shape(eye, 'M-150 -150L-110 -126M0 -222V-190M150 -150L110 -126', {stroke: C.surface, sw: 3, t0: .6, t1: .85});
    [-70, 0, 70].forEach((x, i) => T.shape(g, `M${x} -34V6`, {stroke: C.rose, sw: 3, t0: ev.stare + i * .08, t1: ev.stare + i * .08 + .2}));
    const cur = g.append('rect').attr('x', -106).attr('y', 54).attr('width', 8).attr('height', 46).attr('rx', 3).attr('fill', C.accent).attr('opacity', 0);
    return {sc: 1.4, anchor: [540, 860], tick: t => { const bl = Math.max(0, 1 - Math.abs(t - ev.blink) / .09); eye.attr('transform', `translate(0 -96) scale(1 ${(1 - .88 * bl).toFixed(3)}) translate(0 96)`);
      cur.attr('opacity', span(t, ev.stare, .1) * (Math.floor((t - ev.stare) * 2.6) % 2 ? .15 : 1)); }};
  },
};

// the vase: lumpy > straightened > glazed. lump is 0 (clean) to 1 (ugly); a stage animates from the previous stage's end value so a cut shows no jump.
const VASE = {ys: [-150, -112, -60, 0, 60, 112, 150], hw: [42, 34, 70, 104, 98, 66, 60], dr: [12, -14, 24, -28, 26, -16, 8], dl: [-14, 18, -26, 30, -20, 14, -8], sk: [14, 20, 12, -8, -16, -6, 0]};
const vaseD = lump => { const v = VASE, R = v.ys.map((y, i) => ({x: v.hw[i] + v.dr[i] * lump + v.sk[i] * lump, y})), L = v.ys.map((y, i) => ({x: -(v.hw[i] + v.dl[i] * lump) + v.sk[i] * lump, y})).reverse();
  const f = pts => pts.map(q => q.x.toFixed(1) + ' ' + q.y.toFixed(1)); return 'M' + [...spline(R, 7).map(q => ({x: q.x, y: q.y})), ...spline(L, 7)].map(q => q.x.toFixed(1) + ' ' + q.y.toFixed(1)).join('L') + 'Z'; };
function vase(stage) {
  const LUMP = {1: [1, 1], 2: [1, .3], 3: [.3, 0]}[stage];
  return function (T, g, ev) {
    const body = g.append('g'), fill = body.append('path').attr('fill', C.stone).attr('transform', `translate(${REG[0]} ${REG[1]})`), lc = T.liveClip(), out = body.append('path').attr('fill', 'none').attr('stroke', C.surface).attr('stroke-width', 3).attr('stroke-linejoin', 'round');
    const hg = body.append('g').attr('clip-path', lc.url).append('g').attr('clip-path', T.clip('M26 -170H200V170H26Z')); hg.append('path').attr('d', hatchD(-160, -170, 160, 170, 9)).attr('stroke', C.ink).attr('stroke-width', HAIR).attr('fill', 'none').attr('opacity', .6);
    const band = body.append('g').attr('clip-path', lc.url).append('rect').attr('x', -140).attr('y', -26).attr('width', 280).attr('height', 52).attr('fill', C.accent).attr('opacity', stage === 3 ? 0 : 0);
    const bl = body.append('g').attr('clip-path', lc.url); bl.append('path').attr('d', 'M-140 -26H140M-140 26H140').attr('stroke', C.ink).attr('stroke-width', 2.5).attr('opacity', stage === 3 ? 1 : 0);
    T.shape(g, 'M-150 152H150', {stroke: C.line, sw: HAIR + 1, t0: 0, t1: stage === 1 ? .3 : .01});
    const tag = g.append('g'); tag.append('circle').attr('r', 34).attr('cx', 0).attr('cy', 0).attr('fill', C.ink).attr('stroke', C.surface).attr('stroke-width', 3);
    text(tag, 0, 15, String(stage), {font: F.head, size: 48, color: C.surface, anchor: 'middle'});
    const sps = [[-120, -60], [116, -88], [120, 70]].map(([x, y]) => spark(g, x, y, C.accent));
    return {sc: 1.4, anchor: [540, 880], cont: stage > 1, noExit: true, tick: t => {
      const q = stage === 1 ? 1 : 1, m = MAIN(span(t, .02, stage === 1 ? .01 : .5)), lump = stage === 1 ? 1 : lerp(LUMP[0], LUMP[1], m), d = vaseD(lump);
      fill.attr('d', d); out.attr('d', d); lc.path.attr('d', d);
      const dr = stage === 1 ? MAIN(span(t, .05, .5)) : 1; out.attr('pathLength', 1).attr('stroke-dasharray', dr < 1 ? '1 3' : null).attr('stroke-dashoffset', (1 - dr).toFixed(3)).attr('opacity', dr > .002 ? 1 : 0);
      fill.attr('opacity', stage === 1 ? ease(span(t, .35, .3)) : 1); hg.attr('opacity', stage === 1 ? ease(span(t, .55, .3)) : 1);
      body.attr('transform', `rotate(${(5 * lump).toFixed(2)} 0 150)`);
      if (stage === 3) { band.attr('opacity', ease(span(t, ev.glaze, .25))); bl.attr('opacity', 1); }
      put(tag, -138, -132, stage === 1 ? Math.max(0, POP(span(t, .3, .3), 1.5)) : 1);
      sps.forEach((n, i) => { const k = stage === 3 ? Math.max(0, POP(span(t, ev.glaze + .1 + i * .08, .3), 1.6)) : 0; put(n, n.datum().x, n.datum().y, k); n.attr('opacity', clamp(k * 2)); });
    }};
  };
}
BEATS.ugly = vase(1); BEATS.good = vase(2); BEATS.done = vase(3);

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, T = tool(el, {dur: p.dur}), g = T.obj, notes = T.st.root.append('g');
  const ev = {fin: 1, stamp: 1, type: .3, page: .9, no: .5, cut: .6, keep: .6, fix: .3, easy: 1.4, stare: .6, blink: 1.2, glaze: .3, ...p.ev}, B = (BEATS[p.beat] ?? BEATS.finish)(T, g, ev);
  const fl = `FIG. ${String(p.n).padStart(2, '0')}`;
  if (B.cont) { T.shape(notes, 'M436 1292H644', {stroke: C.line, sw: HAIR, t0: 0, t1: .01}); T.fade(label(notes, 540, 1334, fl, {font: F.mono, size: 28, weight: 500, track: .22, caps: false, anchor: 'middle', color: C.rose, opacity: 0}), 0, .01); }
  else { T.shape(notes, 'M436 1292H644', {stroke: C.line, sw: HAIR, t0: .3, t1: .6}); T.fade(label(notes, 540, 1334, fl, {font: F.mono, size: 28, weight: 500, track: .22, caps: false, anchor: 'middle', color: C.rose, opacity: 0}), .45, .25); }
  return {seek(t) {
    T.apply(t);
    const enter = B.cont ? 1 : ease(span(t, 0, .3)), out = B.noExit ? 0 : ease(span(t, p.dur - .1, .1)), sc = B.sc ?? p.sc;
    put(g, 540, CY + (1 - enter) * 14, sc * (.96 + .04 * enter)); g.attr('opacity', (clamp(enter * 2.5) * (1 - out)).toFixed(3)); notes.attr('opacity', (1 - out).toFixed(3));
    B.tick?.(t);
  }};
}
