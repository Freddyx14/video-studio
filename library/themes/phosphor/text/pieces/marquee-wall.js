import {C, F, M, stage, g, text, card, letters, brackets, fit, up, pad, span, glide, hash} from '../../kit.js';
import {page, sc, fade, outOf, blink, ZONE, tall} from './_local.js';

// A memory dump: a wall of hex cells flickers behind a scanning row; in the middle a lock window decodes one phrase at
// a time out of block glyphs while a process list below marks which one is running. Props: rows, speed, field.
export const meta = {duration: 5, live: true};
export const defaults = {rows: ['Keep moving', 'No pause', 'Loop it', 'Stay close', 'One more time'], speed: 1, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, H, sq} = st, w = W - 2 * M, out = outOf(props), src = [].concat(props.rows ?? []).map(r => up(sc(r).replace(/\*/g, ''))).slice(0, sq ? 5 : 8), n = Math.max(1, src.length), speed = props.speed ?? 1;
  const wall = g(st), cols = 12, cw = (W - 40) / cols, rh = 62, y0 = tall(st) ? ZONE.top + 34 : 0, nr = Math.floor(((tall(st) ? ZONE.bottom : H) - y0) / rh), hex = '0123456789ABCDEF';
  const cells = []; for (let j = 0; j < nr; j++) for (let i = 0; i < cols; i++) cells.push({j, k: j * cols + i, node: text(wall, 20 + cw * (i + .5), y0 + 44 + j * rh, '', {font: F.mono, size: 28, color: C.rule, anchor: 'middle'})});
  const ph = sq ? 300 : 440, ih = sq ? 62 : 76, lh = n * ih + 50, top = H / 2 - (ph + 40 + lh) / 2, ly = top + ph + 40;
  const lock = card(st, st.root, {field: st.field.name, x: M, y: top, w, h: ph}), mo = {font: F.grot, weight: 900, track: -.01};
  const words = src.map(s => letters(lock.body, s, W / 2, top + ph / 2 + 70, fit(s, w - 130, sq ? 130 : 170, mo), {...mo, color: st.fg}));
  const ret = brackets(lock.body, 0, 0, 10, 10, {len: 30, width: 4, color: st.accent});
  const addr = text(lock.body, M + 32, top + 50, '', {font: F.mono, size: 28, color: st.accent});
  const list = card(st, st.root, {field: st.field.name, x: M, y: ly, w, h: lh, chrome: false});
  const rows = src.map((s, i) => { const y = ly + 25 + i * ih, grp = list.body.append('g'), by = y + ih / 2 + 11;
    return {grp, bar: grp.append('rect').attr('x', M + 14).attr('y', y + 6).attr('height', ih - 12).attr('fill', st.accent),
      id: text(grp, M + 36, by, `0x${pad(i * 16 + 10, 3)}`, {font: F.mono, size: 28, color: C.mute}),
      tx: text(grp, M + 180, by, s, {font: F.mono, weight: 500, size: Math.min(32, fit(s, w - 360, 32, {font: F.mono, weight: 500})), color: st.fg}),
      st: text(grp, W - M - 36, by, '', {font: F.mono, weight: 700, size: 28, anchor: 'end', color: C.mute})}; });
  const beat = .95 / speed, start = .45;
  return {seek(t) {
    const q = out == null ? 0 : span(t, out, .3), scan = Math.floor((t * 14 * speed) % (nr + 6)), tick = Math.floor(t * 8 * speed);
    cells.forEach(c => { const seed = hash(c.k, 3) > .86 ? tick : 0, v = Math.floor(hash(c.k + seed * 13, 7) * 256);
      c.node.text(hex[v >> 4] + hex[v & 15]).attr('fill', c.j === scan ? st.accent : hash(c.k, tick) > .975 ? C.umber : C.rule); });
    wall.attr('opacity', .85 * glide(span(t, 0, .5)) * (1 - q));
    lock.set({a: span(t, .1, .4), b: q}); list.set({a: span(t, .22, .4), b: q});
    const step = Math.max(0, Math.floor((t - start) / beat)), k = step % n, t0 = start + step * beat;
    words.forEach((wd, i) => { if (i === k) { wd.seek(t, {at: t0, step: .025, dur: .22}); wd.root.attr('opacity', 1); } else wd.root.attr('opacity', 0); });
    const a = glide(span(t, t0, .3)), bw = Math.min(words[k].w + 60 + (1 - a) * 90, w - 36), bh = (sq ? 150 : 220) + (1 - a) * 50;
    ret.set(W / 2 - bw / 2, top + ph / 2 + 35 - bh / 2, bw, bh); ret.g.attr('opacity', t < start ? 0 : 1);
    addr.text(t < start ? '> buscando' + '.'.repeat(1 + Math.floor(t * 8) % 3) : `> leer 0x${pad(k * 16 + 10, 3)}  ${pad(k + 1)}/${pad(n)}${blink(t) ? ' █' : ''}`);
    rows.forEach((r, i) => { const on = t >= start && i === k, p = glide(span(t, t0, .22)), full = on && p > .9; r.grp.attr('opacity', fade(t, .35 + i * .06, out)); r.bar.attr('opacity', on ? 1 : 0).attr('width', (w - 28) * p);
      r.id.attr('fill', full ? st.field.bg : C.mute); r.tx.attr('fill', full ? st.field.bg : st.fg); r.st.attr('fill', full ? st.field.bg : C.mute).text(on ? 'CORRE' : step >= n || i < k ? 'OK' : 'ESPERA'); });
  }};
}
