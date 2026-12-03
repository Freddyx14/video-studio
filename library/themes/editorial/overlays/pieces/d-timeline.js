import {C, F, text, label, span, clamp, ease, RISE, POP, MAIN, hash, measure} from '../../kit.js';
import {scene, glass, rr, pathD, draw, ring, burst, twinkle, xf, sparkD, lerp, TAU} from './_dense.js';

// Item 2 for th4-merlot-dense: "timeline view". A prompt strip types the request, a spine draws down the frame and five events land on it
// (node pop + ring, connector line draws, card slides in with its icon); a gold playhead then rides the spine lighting every node
// ("memorize what happened") and a "now you can recall it" check lands at the foot. Times: seconds from the overlay start.
export const meta = {duration: 8.05, live: true};
export const defaults = {num: 2, title: 'Timeline view', sub: 'VISUAL POWER WORD', dur: 8.05, expandAt: 1.85, collapseAt: 7.55,
  t: {type: 2.2, ev: [3.45, 3.95, 4.5, 5.05, 5.6], run: 6.0, runEnd: 7.4, done: 7.0}};
const EV = [['The spark', 'where it all starts', 'M0 -22 L8 -4 L26 -4 L12 8 L17 26 L0 15 L-17 26 L-12 8 L-26 -4 L-8 -4Z'], ['The build-up', 'pressure keeps growing', 'M-24 14 L-8 -4 L6 6 L24 -16 M10 -16 H24 V-2'],
  ['The turning point', 'everything shifts', 'M-22 -14 L0 0 L22 -14 M-22 6 L0 20 L22 6'], ['The fallout', 'effects spread out', 'M0 -4 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M0 -4 m-20 0 a20 20 0 1 0 40 0 a20 20 0 1 0 -40 0'], ['Where we are now', 'the result today', 'M-22 4 L-6 20 L24 -18']];

export function mount(el, props = defaults) {
  return scene(el, {...defaults, ...props}, (st, cg, p) => {
    const T = {...defaults.t, ...(props.t ?? {})}, SX = 250, Y0 = 720, DY = 140;
    const bar = glass(st, cg, 880, 100, {r: 50}); label(bar.g, -400, -28, 'PROMPT', {size: 20, color: C.rose, font: F.mono, weight: 500, track: .16});
    const ptxt = text(bar.g, -392, 22, '', {font: F.sans, weight: 600, size: 46, color: C.cream}); const caret = rr(bar.g, 0, -24, 4, 48, 2, C.cream);
    const PROMPT = 'Timeline view of your topic';
    const spineBack = rr(cg, SX - 4, Y0, 8, DY * 4, 4, C.cream).attr('opacity', .12), spine = rr(cg, SX - 4, Y0, 8, 1, 4, C.accent), head = cg.append('g');
    head.append('circle').attr('r', 34).attr('fill', C.accent).attr('opacity', .25); head.append('circle').attr('r', 18).attr('fill', C.glow); head.append('circle').attr('r', 8).attr('fill', C.cream);
    const sp = [0, 1, 2].map(() => twinkle(cg, C.glow));
    const evs = EV.map(([ttl, sub, icon], i) => {
      const y = Y0 + i * DY, g = cg.append('g'), node = g.append('g'); const halo = ring(g, C.accent, 4); const bu = burst(g, 8, C.glow, 4);
      node.append('circle').attr('r', 30).attr('fill', C.ink).attr('stroke', C.cream).attr('stroke-width', 3); const core = node.append('circle').attr('r', 15).attr('fill', C.rose);
      const conn = pathD(g, `M${SX + 34} ${y} H${SX + 96}`, {stroke: C.rose, sw: 4});
      const card = glass(st, g, 640, 118, {r: 36, fill: i % 2 ? C.wine : C.ink, light: i % 2 ? C.umber : C.wine}); const ic = card.g.append('g'); xf(ic, -255, 0);
      ic.append('circle').attr('r', 38).attr('fill', C.cream); pathD(ic, icon, {stroke: C.deep, sw: 6, fill: i === 0 ? C.deep : 'none'}); if (i === 3) ic.select('path').attr('fill', 'none');
      text(card.g, -196, -6, ttl, {font: F.head, size: 50, color: C.cream}); text(card.g, -196, 36, sub, {font: F.sans, weight: 500, size: 25, color: C.rose});
      const num = text(card.g, 270, 14, String(i + 1), {font: F.grot, weight: 900, size: 46, anchor: 'middle', color: C.accent}); num.attr('opacity', .85);
      return {y, g, node, core, halo, bu, conn, card, i};
    });
    const done = glass(st, cg, 640, 84, {r: 42, fill: C.accent, light: C.glow, op: 1}); const dk = pathD(done.g, 'M-226 2 L-210 20 L-180 -16', {stroke: C.deep, sw: 9}); text(done.g, 20, 14, 'now you can recall it', {font: F.italic, size: 46, anchor: 'middle', color: C.deep});
    const doneR = ring(cg, C.accent, 5);
    return {seek(t, e, A) {
      const pop = (a, d = .42, s = 1.7) => POP(span(t, a, d), s);
      const bq = RISE(span(t, T.type - .45, .45)) * e; bar.g.attr('opacity', clamp(bq * 2)); xf(bar.g, 540, 570 - (1 - bq) * 40, .94 + .06 * bq);
      const tq = span(t, T.type, 1.05); const shown = PROMPT.slice(0, Math.round(PROMPT.length * tq)); ptxt.text(shown); caret.attr('x', -392 + measure(shown, 46, {font: F.sans, weight: 600}) + 4).attr('opacity', Math.floor(A * 2.4) % 2 ? .2 : 1);
      // spine
      const sq = MAIN(span(t, T.ev[0] - .35, T.ev[4] - T.ev[0] + .7)); spineBack.attr('opacity', .12 * RISE(span(t, T.type, .6))); spine.attr('height', Math.max(1, DY * 4 * sq));
      evs.forEach((v, i) => { const at = T.ev[i], k = pop(at, .45, 2); v.g.attr('opacity', clamp(span(t, at, .1)).toFixed(3)); xf(v.node, SX, v.y, .2 + .8 * k); v.halo.set(span(t, at, .7), SX, v.y, 30, 120); v.bu.set(span(t, at + .02, .5), SX, v.y, 36, 90);
        draw(v.conn, span(t, at + .1, .25), 70); const ck = RISE(span(t, at + .15, .5)); v.card.g.attr('opacity', clamp(ck * 1.6)); xf(v.card.g, 650 + (1 - ck) * 230 + (1 - ck) * 0, v.y, .92 + .08 * ck);
        const lit = span(t, T.run + (T.runEnd - T.run) * (i / 4) - .05, .25); v.core.attr('fill', lit > .5 ? C.accent : C.rose).attr('r', 15 + 5 * lit); if (lit > 0 && lit < 1) v.halo.set(lit, SX, v.y, 30, 90); });
      const hq = MAIN(span(t, T.run, T.runEnd - T.run)); head.attr('opacity', clamp(span(t, T.run - .1, .15)) * (1 - span(t, T.runEnd + .1, .3))); xf(head, SX, Y0 + DY * 4 * hq, 1 + .12 * Math.sin(A * 9));
      sp.forEach((s, i) => s.set(((A * .8 + i * .33) % 1), SX + 50 + i * 20, Y0 + DY * 4 * hq - 30 + i * 30, .8, i * 40));
      const dk2 = RISE(span(t, T.done, .45)); done.g.attr('opacity', clamp(dk2 * 1.6)); xf(done.g, 540, 1418, .9 + .1 * dk2); draw(dk, span(t, T.done + .3, .3), 70); doneR.set(span(t, T.done, .7), 540, 1418, 100, 380);
    }};
  });
}
