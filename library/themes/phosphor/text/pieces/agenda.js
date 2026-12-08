import {C, F, M, stage, g, text, line, fit, capH, mix, span, glide} from '../../kit.js';
import {page, sc, fade, outOf, typer, segments, slug, lit, off} from './_local.js';

// A task runner: the command types, the title is typed huge, then a file tree grows downward. Each item is a process:
// its branch draws, the name types, a spinner runs while it is the newest and it flips to a lime OK box when the next
// starts. A segmented bar at the foot counts them. Props: title, kicker, items (up to 7; *key* marks allowed), step
// (seconds between items) or times [seconds], labels (4), field.
export const meta = {duration: 5, live: true};
export const defaults = {title: 'The plan', kicker: 'four moves', items: ['Find the hook', 'Write it short', 'Cut the fluff', 'Post it today'], labels: ['runner', 'queue', 'task list', 'auto'], step: .45, times: null, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, w = W - 2 * M, pg = page(st, props.labels), out = outOf(props), items = [].concat(props.items ?? []).slice(0, 7).map(s => sc(s)), n = items.length;
  const kh = props.kicker ? 66 : 0, ts = fit(sc(props.title), w, sq ? 112 : 156), th = ts * 1.1 + 40, foot = sq ? 80 : 120;
  const rh = Math.min(sq ? 100 : 150, (pg.h - 120 - kh - th - foot) / Math.max(1, n)), total = kh + th + n * rh + foot, top = pg.mid - total / 2, ry = top + kh + th;
  const kick = props.kicker ? typer(st.root, M, top + 32, `$ run ${slug(props.kicker)}`, {size: 32, color: st.accent, weight: 700}) : null;
  const title = line(st, st.root, sc(props.title), M, top + kh + capH(ts) + 16, ts);
  const tree = g(st), trunk = tree.append('path').attr('stroke', C.mute).attr('stroke-width', 3).attr('fill', 'none');
  const tx = M + 20, bx = M + 76, bs = Math.min(54, rh * .5), nx = bx + bs + 30, is = Math.min(rh * .46, fit(items, W - M - nx - 28, 80)), at = i => props.times?.[i] ?? .8 + i * (props.step ?? .45);
  const rows = items.map((s, i) => { const cy = ry + i * rh + rh / 2, grp = g(st), c = bx + bs / 2;
    const hl = grp.append('rect').attr('x', bx - 18).attr('y', cy - rh / 2 + 8).attr('height', rh - 16).attr('fill', st.accent).attr('fill-opacity', .14);
    const br = grp.append('path').attr('stroke', C.mute).attr('stroke-width', 3).attr('fill', 'none');
    const box = grp.append('rect').attr('x', bx).attr('y', cy - bs / 2).attr('width', bs).attr('height', bs).attr('stroke-width', 3);
    const tick = grp.append('path').attr('d', `M${bx + bs * .24} ${cy}l${bs * .2} ${bs * .2}l${bs * .34} ${-bs * .38}`).attr('fill', 'none').attr('stroke', st.field.bg).attr('stroke-width', 6);
    const spin = grp.append('g'), dots = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => spin.append('rect').attr('x', c - 5 + dx * bs * .24).attr('y', cy - 5 + dy * bs * .24).attr('width', 10).attr('height', 10));
    return {cy, grp, hl, br, box, tick, spin, dots, tx: line(st, grp, s, nx, cy + capH(is) / 2, is)}; });
  const by = ry + n * rh + (sq ? 30 : 56), bar = segments(st.root, M, by, w - 130, 30, Math.max(1, n), {gap: 10, ...lit(st)}), cnt = text(st.root, W - M, by + 27, '', {font: F.mono, weight: 700, size: 34, color: st.fg, anchor: 'end'});
  return {seek(t) {
    pg.seek(t, 0, out); kick?.seek(t, .12, out, 40); title.set(span(t, .3, .45), out == null ? 0 : span(t, out, .25));
    let done = 0, reach = ry;
    rows.forEach((r, i) => { const a = at(i), next = i < n - 1 ? at(i + 1) : a + .8, now = t >= a && t < next, ok = t >= next; if (ok) done++;
      if (t >= a - .15) reach = Math.max(reach, mix(i ? rows[i - 1].cy : ry, r.cy, glide(span(t, a - .15, .2))));
      r.grp.attr('opacity', t < a ? 0 : fade(t, -1, out == null ? null : out + i * .03));
      r.br.attr('d', `M${tx} ${r.cy}H${tx + (bx - tx - 8) * glide(span(t, a, .15))}`);
      r.hl.attr('width', (W - M - bx + 18) * glide(span(t, a, .25))).attr('opacity', now ? 1 : 0);
      r.box.attr('fill', ok ? st.accent : st.field.bg).attr('stroke', ok || now ? st.accent : off(st)); r.tick.attr('opacity', ok ? 1 : 0); r.spin.attr('opacity', now ? 1 : 0);
      r.dots.forEach((d, k) => d.attr('fill', k === Math.floor(t * 12) % 4 ? st.accent : off(st)));
      r.tx.set(span(t, a + .08, .35)); });
    trunk.attr('d', `M${tx} ${ry - 6}V${reach}`).attr('opacity', fade(t, .6, out));
    bar.set(done / Math.max(1, n), false); bar.g.attr('opacity', fade(t, .6, out)); cnt.text(`${done}/${n}`).attr('opacity', fade(t, .6, out));
  }};
}
