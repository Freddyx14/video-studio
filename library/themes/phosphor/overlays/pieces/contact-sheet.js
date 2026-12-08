import {stage, picture, brackets, loadImages, mix, span, glide, smooth, hash} from '../../kit.js';
import {panel, mono, box, crt, flick, blink, clean} from './_hud.js';

// A camera matrix: a monitoring panel whose wireframe feeds power on one after another (CRT line open), each with a
// camera number, while a selector reticle hops feed to feed and locks on `pick` at pickAt; an online counter runs.
// Props: title, note, count, cols, images, step, startAt, x, y (top), w, field, ratio (frame h/w), pick, pickAt,
// counter and numbers (false = print no figures), glyph ('play' = a play mark on each feed).
export const meta = {duration: 4, live: true};
export const defaults = {title: 'every reel', note: 'online', count: 12, cols: 6, images: [], step: .09, startAt: .25, x: 70, y: 880, w: 875, field: 'paper', ratio: 1.34, pick: 8, pickAt: 1.9, counter: true, numbers: true, glyph: ''};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 70, y = props.y ?? 880, w = props.w ?? 875, pd = 30, n = props.count ?? 12, cols = props.cols ?? 6, rows = Math.ceil(n / cols), gap = 16;
  const fw = (w - pd * 2 - gap * (cols - 1)) / cols, fh = fw * (props.ratio ?? 1.34), top = 94, nh = props.numbers === false ? 16 : 44, h = top + rows * (fh + nh) + 76, imgs = await loadImages((props.images ?? []).slice(0, n), 240, Math.round(240 * (props.ratio ?? 1.34)));
  const p = panel(st, {x, y, w, h, field: props.field, title: `monitor ${clean(props.title)}`, tag: 'cam'}), f = p.f;
  const cells = Array.from({length: n}, (_, i) => { const cx = x + pd + (i % cols) * (fw + gap), cy = y + top + Math.floor(i / cols) * (fh + nh), g = p.body.append('g');
    picture(st, g, {x: cx, y: cy, w: fw, h: fh, image: imgs[i] ?? null, tint: ['wall', 'ink', 'shade', 'plaid'][(i * 3 + Math.floor(i / cols)) % 4], border: false, seed: i + 3});
    box(g, cx, cy, fw, fh, {stroke: f.line});
    const scan = box(g, cx, cy, fw, 3, {fill: f.accent, op: .7});
    if (props.glyph === 'play') g.append('path').attr('d', `M${cx + fw / 2 - 11} ${cy + fh / 2 - 15}l26 15l-26 15z`).attr('fill', f.fg);
    const no = props.numbers === false ? null : mono(p.body, cx, cy + fh + 30, `C${String(i + 1).padStart(2, '0')}`, {size: 24, color: f.sub});
    return {cx, cy, g, scan, no, i}; });
  const sel = brackets(p.body, 0, 0, fw, fh, {len: 26, width: 6, color: f.accent});
  const nt = mono(p.body, x + pd, y + h - 28, '', {size: 28, color: f.fg}), ctr = mono(p.body, x + w - pd, y + h - 28, '', {size: 28, color: f.accent, anchor: 'end', weight: 700});
  const life = props.life ?? meta.duration, s0 = props.startAt ?? .25, step = props.step ?? .09, pickAt = props.pickAt ?? 1.9, pk = props.pick == null ? null : cells[props.pick];
  return {seek(t) {
    p.seek(t, life);
    let shown = 0;
    for (const c of cells) { const at = s0 + c.i * step, a = span(t, at, .26); if (a > .5) shown++; crt(c.g, c.cx + fw / 2, c.cy + fh / 2, a); c.scan.attr('y', c.cy + ((t * .55 + hash(c.i, 2)) % 1) * (fh - 3)); c.no?.attr('opacity', flick(t, at + .1)).attr('fill', pk === c && t > pickAt ? f.accent : f.sub); }
    const hop = i => cells[Math.floor(hash(i, 9) * n)] ?? cells[0], k = Math.floor(t / .22), locked = pk && t >= pickAt;
    const q = locked ? glide(span(t, pickAt, .24)) : smooth(span(t - k * .22, 0, .12)), a0 = locked ? hop(Math.floor(pickAt / .22)) : hop(k - 1), a1 = locked ? pk : hop(k), grow = locked ? 6 + (1 - q) * 40 + Math.sin(t * 6) * 3 : 4;
    sel.set(mix(a0.cx, a1.cx, q) - grow, mix(a0.cy, a1.cy, q) - grow, fw + grow * 2, fh + grow * 2); sel.g.attr('opacity', t > s0 + .3 ? (locked ? 1 : .75) : 0);
    nt.text(locked ? `> lock C${String(props.pick + 1).padStart(2, '0')}` : `> ${clean(props.note)}`).attr('opacity', flick(t, locked ? pickAt : .3));
    ctr.text(props.counter === false ? '' : `[ ${String(shown).padStart(2, '0')}/${String(n).padStart(2, '0')} ]`).attr('opacity', flick(t, .3));
  }};
}
