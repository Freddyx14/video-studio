import {C, F, M, stage, g, lines, card, chip, fit, measure, up, span, glide} from '../../kit.js';
import {page, scAll, fade, outOf, typer, blink, dim, off} from './_local.js';

// The end of the session: the closing lines are typed huge (one *marked* word in lime mono), the action follows as a
// comment, a command prompt opens and types "follow @handle", an [ ENTER ] key fires with a pulse, and a signal meter
// keeps ticking beside the sign-off. Props: lines, action, handle, strip, labels (4), field.
export const meta = {duration: 5, live: true};
export const defaults = {lines: ['Follow', 'for *more*'], action: 'new video every week', handle: '@yourname', strip: 'connection kept open', labels: ['session', 'exit 0', 'logout', 'saved'], field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, w = W - 2 * M, pg = page(st, props.labels), out = outOf(props), arr = scAll(props.lines), cx = W / 2;
  const ah = props.action ? (sq ? 70 : 110) : 0, hh = props.handle ? (sq ? 150 : 220) : 0, eh = props.handle ? (sq ? 100 : 160) : 0, sh = props.strip ? (sq ? 60 : 120) : 0, lead = 1.14;
  const size = Math.min(fit(arr, w, sq ? 156 : 220), (pg.h - 120 - ah - hh - eh - sh) / (arr.length * lead)), bh = arr.length * size * lead, top = pg.mid - (bh + ah + hh + eh + sh) / 2;
  const hd = lines(st, st.root, arr, cx, top, size, {anchor: 'middle', leading: lead});
  const end = .35 + arr.length * .35 + .15, mo = {font: F.mono, weight: 500, track: .02};
  const act = props.action ? typer(st.root, cx, top + bh + ah * .64, `// ${props.action}`, {size: Math.min(32, fit(`// ${props.action}`, w, 32, mo)), color: dim(st), anchor: 'middle'}) : null;
  const hy = top + bh + ah + 20, boxH = hh - 60;
  const cmd = `$ follow ${props.handle}`, cs = props.handle ? Math.min(sq ? 36 : 46, fit(cmd, w - 120, 46, mo)) : 0;
  const box = props.handle ? card(st, st.root, {field: st.field.name, x: M, y: hy, w, h: boxH, chrome: false}) : null;
  const ty = box ? typer(box.body, M + 44, hy + boxH / 2 + cs * .35, cmd, {size: cs, color: st.fg, caret: false}) : null;
  const cur = box ? box.body.append('rect').attr('y', hy + boxH / 2 - cs * .52).attr('width', cs * .52).attr('height', cs * 1.05).attr('fill', st.accent) : null;
  const typeAt = end + .55, cps = 26, fire = typeAt + cmd.length / cps + .2, es = sq ? 32 : 40;
  const ey = hy + boxH + eh * .56, pulse = g(st).append('rect').attr('fill', 'none').attr('stroke', st.accent).attr('stroke-width', 3).attr('opacity', 0);
  const idle = box ? chip(st, st.root, cx, ey, 'enter ↵', {size: es}) : null, hit = box ? chip(st, st.root, cx, ey, 'enter ↵', {size: es, filled: true}) : null;
  const sy = top + bh + ah + hh + eh + sh * .6, strip = g(st), words = up(props.strip ?? ''), sw = Math.min(w - 90, measure(words, 28, mo)), x0 = cx - (sw + 86) / 2;
  const bars = words ? [0, 1, 2, 3, 4].map(i => strip.append('rect').attr('x', x0 + i * 13).attr('y', sy - 8 - i * 6).attr('width', 8).attr('height', 10 + i * 6)) : [];
  const stx = words ? typer(strip, x0 + 86, sy, words, {size: Math.min(28, fit(words, w - 90, 28, mo)), color: dim(st)}) : null;
  return {seek(t) {
    const q = out == null ? 0 : span(t, out, .3); pg.seek(t, 0, out); hd.seek(t, .35, out, .35, .4); act?.seek(t, end, out);
    if (box) {
      box.set({a: span(t, end + .25, .35), b: q}); ty.seek(t, typeAt, null, cps);
      const k = Math.max(0, Math.min(cmd.length, Math.floor((t - typeAt) * cps)));
      cur.attr('x', M + 44 + ty.w * k / cmd.length + 8).attr('opacity', k > 0 && k < cmd.length ? 1 : blink(t));
      const pressed = t >= fire && Math.floor((t - fire) * 1.6) % 2 === 0, p = t >= fire ? ((t - fire) * 1.25) % 1 : 0, gr = glide(p) * 46;
      idle.set(span(t, end + .45, .3)); hit.set(span(t, end + .45, .3));
      if (pressed) idle.g.attr('opacity', 0); else hit.g.attr('opacity', 0);
      if (q > 0) { idle.g.attr('opacity', fade(t, -1, out)); hit.g.attr('opacity', 0); }
      pulse.attr('x', cx - idle.w / 2 - gr).attr('y', ey - idle.h / 2 - gr).attr('width', idle.w + 2 * gr).attr('height', idle.h + 2 * gr).attr('opacity', t >= fire ? (1 - p) * (1 - q) : 0);
    }
    strip.attr('opacity', fade(t, end + .8, out)); stx?.seek(t, end + .85); bars.forEach((b, i) => b.attr('fill', i <= Math.floor(t * 7) % 6 ? st.accent : off(st)));
  }};
}
