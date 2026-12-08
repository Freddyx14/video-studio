import {C, F, M, stage, g, text, lines, brackets, fit, capH, measure, span, glide} from '../../kit.js';
import {page, sc, fitWrap, fade, outOf, typer, segments, crt, slug, dim, lit} from './_local.js';

// A level load: a cd command types, a huge wireframe numeral flickers on inside a reticle and fills with lime from the
// bottom as a scan line climbs it, a row of sector cells counts up to the chapter, the title is typed and the note
// follows as code comments. Props: number, kicker, title, note, labels (4), field.
export const meta = {duration: 4.5, live: true};
export const defaults = {number: '02', kicker: 'chapter', title: 'The *build*', note: 'where the idea\nbecomes a thing', labels: ['module', 'loading', 'sector', 'mounted'], field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, w = W - 2 * M, pg = page(st, props.labels), out = outOf(props), number = String(props.number ?? ''), no = {font: F.grot, weight: 900, track: -.02};
  const tt = fitWrap(sc(props.title), w, sq ? 104 : 150, 3), tH = tt.lines.length * tt.size * 1.14, notes = props.note ? String(props.note).split('\n') : [], nh = notes.length ? 30 + notes.length * 46 : 0, kh = 70, cellH = sq ? 70 : 120;
  const ns = Math.min(fit(number, w * .72, sq ? 330 : 540, no), (pg.h - 120 - kh - 80 - cellH - tH - nh) / .76), ncap = capH(ns, no), numH = ncap + 80, total = kh + numH + cellH + tH + nh, top = pg.mid - total / 2, base = top + kh + 40 + ncap;
  const cmd = typer(st.root, M, top + 32, `$ cd ./${slug(props.kicker) || 'part'}_${slug(number)}`, {size: 32, color: st.accent, weight: 700});
  const block = g(st), bw = Math.min(w, measure(number, ns, no) + 130);
  text(block, W / 2, base, number, {...no, size: ns, anchor: 'middle', color: st.field.bg}).attr('stroke', st.accent).attr('stroke-width', 3);
  const cid = st.uid('fill'), cr = st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', 0).attr('width', W);
  text(block.append('g').attr('clip-path', `url(#${cid})`), W / 2, base, number, {...no, size: ns, anchor: 'middle', color: st.accent});
  const scan = block.append('rect').attr('x', W / 2 - bw / 2).attr('width', bw).attr('height', 5).attr('fill', st.fg);
  const ret = brackets(block, 0, 0, 10, 10, {len: 44, color: st.accent});
  const n = Math.max(1, Math.min(10, parseInt(number, 10) || 1)), cy = top + kh + numH + (cellH - 40) / 2;
  const seg = segments(st.root, M, cy, w - 150, 26, 10, lit(st)), pct = text(st.root, W - M, cy + 24, `${number}/10`, {font: F.mono, weight: 700, size: 30, anchor: 'end', color: st.fg});
  const ty = top + kh + numH + cellH, hd = lines(st, st.root, tt.lines, M, ty, tt.size, {leading: 1.14});
  const nt = notes.map((s, i) => typer(st.root, M, ty + tH + 56 + i * 46, `# ${s}`, {size: 30, color: dim(st)}));
  return {seek(t) {
    const q = out == null ? 0 : span(t, out, .3), f = glide(span(t, .5, .9)); pg.seek(t, 0, out); cmd.seek(t, .1, out, 40);
    crt(block, W / 2, base - ncap / 2, q); if (q <= 0) block.attr('opacity', fade(t, .25));
    const y = base + 8 - (ncap + 16) * f; cr.attr('y', y).attr('height', base + 40 - y); scan.attr('y', y - 3).attr('opacity', f > 0 && f < .995 ? 1 : 0);
    const k = glide(span(t, .25, .45)), spread = (1 - k) * 70; ret.set(W / 2 - bw / 2 - spread, base - ncap - 32 - spread / 2, bw + 2 * spread, ncap + 64 + spread);
    seg.set(n / 10 * glide(span(t, .6, .8)), false); seg.g.attr('opacity', fade(t, .55, out)); pct.attr('opacity', fade(t, .55, out));
    hd.seek(t, 1.05, out, .35); nt.forEach((x, i) => x.seek(t, 1.5 + tt.lines.length * .2 + i * .3, out, 40));
  }};
}
