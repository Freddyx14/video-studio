import {C, F, stage, letters, line, text, wrap, fit, capH, hash, span, ease, leave, twoToneInk, FR, RISE, POP} from '../../kit.js';

// A magazine cover over the footage: a thin gold frame fades in, the masthead (Bodoni Moda, two-tone ink) types in
// letter by letter (put it "behind": "person" so the head overlaps it), then the dateline and the cover lines pop in
// one by one by a masked slide-up (4 f apart, a headline's 2nd line 2 f behind its first), then a generic barcode and a gold seal.
// Props: masthead, lines ["Kicker|Headline text", ...] (alternating left / right column), seal ("100% original": with two or
// more words the first sits small on top), dateline, x (centre), y (masthead baseline), size (max), width, frame (gold frame, true).
export const meta = {duration: 3.4, live: true};
export const defaults = {masthead: 'FOLIO', lines: ['One sentence|The whole video, edited.', 'Zero apps|No timeline. No plugins.', 'Inside|Six moves worth stealing', 'Plus|A reader’s guide to hooks'],
  seal: '100% original', dateline: 'NO. 01 · AUTUMN ISSUE · ILLUSTRATIVE', x: 540, y: 960, size: 280, width: 936, frame: true};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), life = props.life ?? meta.duration;
  const root = st.root.append('g'), shade = st.url('shade');
  const mo = {font: F.serif, weight: 700, track: .02}, x = p.x, y = p.y, ms = String(p.masthead ?? '').toUpperCase();
  const size = fit(ms, p.width, p.size, mo), cap = capH(size, mo);
  const frame = p.frame ? root.append('rect').attr('x', 87).attr('y', 153).attr('width', 906).attr('height', 1614).attr('fill', 'none').attr('stroke', C.gold).attr('stroke-width', 3) : null;
  // masthead: two-tone ink, one letter every 2 f, each fading up over 4 f
  const mast = letters(root.append('g'), ms, x, y, size, {font: F.serif, weight: 700, color: twoToneInk(), track: .02, rise: .08});
  const T0 = FR(3), step = FR(2), dur = FR(4), T1 = T0 + (ms.length - 1) * step + dur + FR(3), pitch = FR(4);
  // dateline above the masthead
  const dy = y - cap - 40, date = line(st, root.append('g').attr('filter', shade), String(p.dateline ?? '').toUpperCase(), x, dy, 24, {font: F.mono, weight: 500, track: .12, anchor: 'middle', color: C.cream});
  // cover lines: "kicker|headline", alternating left and right columns, stacked upwards from the dateline
  const items = (p.lines ?? []).map(s => { const [k, ...r] = String(s).split('|'); return r.length ? {k: k.trim(), h: r.join('|').trim()} : {k: '', h: k.trim()}; });
  const HS = 46, colW = 400, rows = Math.ceil(items.length / 2), rowPitch = 200, top0 = Math.max(262, dy - 80 - rows * rowPitch + 36);
  const blocks = items.map((it, i) => {
    const right = i % 2 === 1, bx = right ? 1080 - 110 : 110, by = top0 + Math.floor(i / 2) * rowPitch, anchor = right ? 'end' : 'start';
    const gr = root.append('g').attr('filter', shade), at = T1 + (i + 1) * pitch;
    const kk = it.k ? line(st, gr, it.k.toUpperCase(), bx, by + 22, fit(it.k.toUpperCase(), colW, 24, {font: F.mono, weight: 500, track: .1}), {font: F.mono, weight: 500, track: .1, anchor, color: C.gold}) : null;
    const hl = wrap(it.h, HS, colW, {font: F.sans, weight: 600}).slice(0, 3).map((s, j) => ({at: at + j * FR(2), ln: line(st, gr, s, bx, by + 78 + j * 54, HS, {font: F.sans, weight: 600, anchor, color: C.cream})}));
    return {kk, hl, at};
  });
  const tEnd = T1 + (items.length + 1) * pitch;
  // generic barcode (cream label, merlot bars), bottom left under the masthead
  const bw = 156, bh = 84, bx0 = 110, by0 = y + 56, bc = root.append('g').attr('opacity', 0);
  bc.append('rect').attr('x', bx0).attr('y', by0).attr('width', bw).attr('height', bh).attr('fill', C.cream).attr('rx', 3);
  let bxp = bx0 + 12, n = 0;
  while (bxp < bx0 + bw - 14) { const w = 2 + Math.floor(hash(n++, 5) * 4); bc.append('rect').attr('x', bxp).attr('y', by0 + 10).attr('width', w).attr('height', bh - 20).attr('fill', C.ink); bxp += w + 2 + Math.floor(hash(n, 9) * 3); }
  // gold seal, bottom right
  const sx = 1080 - 110 - 72, sy = y + 56 + 78, seal = root.append('g'), sg = seal.append('g');
  sg.append('circle').attr('r', 72).attr('fill', C.gold);
  sg.append('circle').attr('r', 63).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 2).attr('stroke-dasharray', '3 5');
  const words = String(p.seal ?? '').trim().split(/\s+/), top = words.length > 1 ? words[0] : '', rest = words.length > 1 ? words.slice(1).join(' ') : words[0] ?? '';
  if (top) text(sg, 0, -10, top.toUpperCase(), {font: F.mono, size: 22, weight: 500, track: .06, anchor: 'middle', color: C.ink});
  text(sg, 0, top ? 26 : 12, rest, {font: F.italic, size: fit(rest, 104, 40, {font: F.italic}), anchor: 'middle', color: C.ink});
  return {seek(t) {
    root.attr('opacity', 1 - ease(leave(t, life, .25)));
    frame?.attr('opacity', ease(span(t, FR(3), FR(4))));
    mast.seek(t, {at: T0, step, dur, out: life - .26, outStep: 0});
    date.set(RISE(span(t, T1 - FR(2), FR(4))), 0);
    for (const b of blocks) { b.kk?.set(RISE(span(t, b.at, FR(4))), 0); b.hl.forEach(h => h.ln.set(RISE(span(t, h.at, FR(4))), 0)); }
    bc.attr('opacity', ease(span(t, tEnd, FR(4))));
    const sp = POP(span(t, tEnd + FR(2), FR(5)), 1.7); sg.attr('transform', `translate(${sx} ${sy}) scale(${Math.max(0, sp).toFixed(3)})`); seal.attr('opacity', ease(span(t, tEnd + FR(2), FR(2))));
  }};
}
