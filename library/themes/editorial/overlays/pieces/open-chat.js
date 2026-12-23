import {C, F, text, measure, stage, span, clamp, glide, ease, POP, RISE} from '../../kit.js';
import {lerp, skel} from './_scene.js';

// "Open up chat, Claude or Muse. Doesn't matter which one": a rounded chat window opens in the top slot, three model chips drop into its
// picker row on their names (each lights gold as it is said), then gold equals signs link all three ("any one works") and the window
// glides away. Times are seconds from the overlay start (props.life = when it leaves).
export const meta = {duration: 3.0, live: true};
export const defaults = {windowAt: .12, chips: [.58, 1.12, 1.42], eqAt: 1.9, life: 3.0, labels: ['Chat', 'Claude', 'Muse']};

export function mount(el, props = defaults) {
  const T = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), WX = 130, WY = 236, WW = 820, WH = 252;
  const win = st.root.append('g');
  win.append('rect').attr('x', WX).attr('y', WY).attr('width', WW).attr('height', WH).attr('rx', 38).attr('fill', C.ink).attr('fill-opacity', .96).attr('filter', st.url('lift'));
  win.append('rect').attr('x', WX + .75).attr('y', WY + .75).attr('width', WW - 1.5).attr('height', WH - 1.5).attr('rx', 37).attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .26).attr('stroke-width', 1.5);
  [C.rose, C.accent, C.cream].forEach((c, i) => win.append('circle').attr('cx', WX + 40 + i * 26).attr('cy', WY + 34).attr('r', 8).attr('fill', c).attr('fill-opacity', .85));
  text(win, WX + WW - 36, WY + 42, 'chat nuevo', {font: F.mono, size: 24, color: C.muted, anchor: 'end', weight: 500});
  const o = {font: F.sans, weight: 600}, size = 38, cy = WY + 112, pad = 64, gap = 62;
  const widths = T.labels.map(l => pad + measure(l, size, o)), total = widths.reduce((a, b) => a + b, 0) + gap * 2; let cx = WX + (WW - total) / 2;
  const chips = T.labels.map((l, i) => { const w = widths[i], x = cx; cx += w + gap; const g = win.append('g'), body = g.append('rect').attr('x', -w / 2).attr('y', -33).attr('width', w).attr('height', 66).attr('rx', 33).attr('fill', C.wine).attr('stroke', C.cream).attr('stroke-opacity', .4).attr('stroke-width', 1.5);
    const dot = g.append('circle').attr('cx', -w / 2 + 28).attr('r', 7).attr('fill', C.cream); const tx = text(g, 12, 13, l, {...o, size, color: C.cream, anchor: 'middle'}); return {g, body, dot, tx, x: x + w / 2}; });
  const eqs = [0, 1].map(i => { const g = win.append('g'); [-8, 8].forEach(dy => g.append('rect').attr('x', -16).attr('y', dy - 3.5).attr('width', 32).attr('height', 7).attr('rx', 3.5).attr('fill', C.accent)); return {g, x: (chips[i].x + widths[i] / 2 + chips[i + 1].x - widths[i + 1] / 2) / 2}; });
  const py = WY + 160, pbar = win.append('g');
  pbar.append('rect').attr('x', WX + 30).attr('y', py).attr('width', WW - 60).attr('height', 68).attr('rx', 34).attr('fill', C.deep).attr('fill-opacity', .8);
  skel(pbar, WX + 70, py + 27, 300, 14, C.cream, .38);
  const caret = pbar.append('rect').attr('x', WX + 384).attr('y', py + 20).attr('width', 4).attr('height', 28).attr('rx', 2).attr('fill', C.accent);
  pbar.append('circle').attr('cx', WX + WW - 64).attr('cy', py + 34).attr('r', 24).attr('fill', C.accent); pbar.append('path').attr('d', `M${WX + WW - 64} ${py + 44} L${WX + WW - 64} ${py + 24} M${WX + WW - 73} ${py + 33} L${WX + WW - 64} ${py + 23} L${WX + WW - 55} ${py + 33}`).attr('fill', 'none').attr('stroke', C.deep).attr('stroke-width', 4.5).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  return {seek(t) {
    const q = POP(span(t, T.windowAt, .45)), out = ease(span(t, T.life - .3, .3));
    win.attr('opacity', (t < T.windowAt ? 0 : 1) * (1 - out)).attr('transform', `translate(540 ${WY + WH / 2 + out * -40}) scale(${Math.max(0, lerp(.86, 1, q)) * lerp(1, .94, out)}) translate(-540 ${-(WY + WH / 2)})`);
    const eq = glide(span(t, T.eqAt, .4));
    chips.forEach((c, i) => {
      const at = T.chips[i], cq = POP(span(t, at, .4)), next = T.chips[i + 1] ?? T.eqAt, hot = t >= at && t < next - .02 ? 1 : 0, settle = ease(span(t, next - .02, .3));
      c.g.attr('transform', `translate(${c.x} ${cy + (1 - clamp(cq)) * -34}) scale(${Math.max(0, cq).toFixed(3)})`).attr('opacity', t < at ? 0 : 1);
      const gold = Math.max(hot, 0) * (1 - settle * (i < 2 ? 1 : 0)) + eq * .0;
      c.body.attr('fill', hot ? C.accent : C.wine).attr('stroke', hot ? C.glow : C.cream).attr('stroke-opacity', hot ? 1 : lerp(.4, .8, eq));
      c.tx.attr('fill', hot ? C.deep : C.cream); c.dot.attr('fill', hot ? C.deep : C.cream);
    });
    eqs.forEach(e => e.g.attr('transform', `translate(${e.x} ${cy}) scale(${Math.max(0, POP(span(t, T.eqAt, .4)))})`).attr('opacity', t < T.eqAt ? 0 : 1));
    caret.attr('opacity', Math.floor(t * 3) % 2 ? 0 : 1);
  }};
}
