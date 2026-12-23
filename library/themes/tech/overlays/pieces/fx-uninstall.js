import {C, F, stage, unit, bar, chip, label, fx, span, glide, snap, io, hash, up} from '../../kit.js';

// An uninstall: a glass card with an app tile, a progress bar and a percentage fills up, then the frame glitches (bands of light slide
// sideways, the card tears and collapses) and a REMOVED chip settles in. Props: app, y (card top).
export const meta = {duration: 3.8, live: true};
export const defaults = {app: 'Editing apps', y: 1090};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W, H} = st, x = 120, w = W - 240, y = p.y, h = 290;
  const wrap = st.root.append('g'), u = unit(st, wrap, {x, y, w, h, from: [0, 36]}), g = u.g;
  g.append('rect').attr('x', x + 44).attr('y', y + 46).attr('width', 112).attr('height', 112).attr('rx', 30).attr('fill', C.accent).attr('filter', fx('glow'));
  g.append('rect').attr('x', x + 74).attr('y', y + 76).attr('width', 52).attr('height', 52).attr('rx', 14).attr('fill', C.ink).attr('fill-opacity', .8);
  label(g, x + 188, y + 82, 'DESINSTALANDO', {size: 22, track: .32, color: 'dim'});
  label(g, x + 188, y + 140, p.app, {size: 46, weight: 800, font: F.head, track: .01});
  const pct = label(g, x + w - 44, y + 130, '0%', {size: 44, anchor: 'end', font: F.mono, weight: 700, track: .02, color: 'accent'});
  const br = bar(st, g, {x: x + 44, y: y + 208, w: w - 88, h: 28});
  const bands = Array.from({length: 9}, () => st.root.append('rect').attr('width', W + 200).attr('fill', C.white));
  const tint = Array.from({length: 4}, () => st.root.append('rect').attr('width', W + 200).attr('fill', C.accent));
  const done = chip(st, st.root, 'QUITADO', {x: W / 2, y: y + 112, size: 36, dot: 'accent', align: 'middle'});
  const life = props.life ?? meta.duration, G0 = 2.5, G1 = 3.0, out = Math.max(G1 + .3, life - .35);
  return {seek(t) {
    const q = t < .5 ? 0 : Math.min(1, io(span(t, .5, 1.9)) * 1.0), pr = q < 1 ? q : 1;
    br.set(pr, 1); pct.text(`${Math.round(pr * 100)}%`);
    const gl = t >= G0 && t < G1, step = Math.floor(t * 24), gp = span(t, G0 + .28, .3);
    const jx = gl ? (hash(step, 3) - .5) * 70 : 0;
    wrap.attr('transform', `translate(${jx.toFixed(1)} ${gl ? ((hash(step, 4) - .5) * 14).toFixed(1) : 0})`);
    u.set(span(t, .1, .7), snap(gp) > 0 ? snap(gp) : 0);
    bands.forEach((b, i) => { const hh = 8 + hash(i, 7) * 44, yy = hash(i + step * 9, 5) * H; b.attr('x', -100 + (hash(i + step, 6) - .5) * 260).attr('y', yy).attr('height', hh).attr('rx', hh / 2).attr('opacity', gl ? .05 + .06 * hash(i, 2) : 0); });
    tint.forEach((b, i) => { const hh = 6 + hash(i, 1) * 26; b.attr('x', -100 + (hash(i + step * 3, 8) - .5) * 300).attr('y', hash(i + step, 9) * H).attr('height', hh).attr('rx', hh / 2).attr('opacity', gl ? .3 : 0); });
    const a = span(t, G1 - .05, .5), o = glide(span(t, out, .35));
    done.set(a * (1 - o)); done.g.attr('opacity', (a > 0 ? Math.min(1, a * 3) : 0) * (1 - o));
  }};
}
