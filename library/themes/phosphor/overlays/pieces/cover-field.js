import {C, M, stage, lines, fit, span, glide, hash, gridLines} from '../../kit.js';
import {hud, mono, box, line, ring, typeOn, flick, clean, slug} from './_hud.js';

// A boot screen: a night field with a coordinate grid and a radar sweep fills the frame, a status bar types across and
// the headline types on line by line out of a glitch offset. Made to be used with "behind": "person": the speaker is
// cut out in front of the screen, the headline above the head. Without it, it is a full-frame cover card.
// Props: field (wine|ink|paper|stone|blush), lines, left, right (status bar), y (its line), size (max),
// step (s between lines), at ([s per line]), slide (glitch offset px), outAt (the screen collapses from then; null = stays).
export const meta = {duration: 2.4, live: true};
export const defaults = {field: 'wine', lines: ['Nobody', '*edited* this'], left: 'boot sequence', right: 'run 01', y: 280, size: 180, step: .24, at: null, slide: 140, outAt: null};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), f = hud(props.field), y = props.y ?? 280, arr = [].concat(props.lines), x0 = M, x1 = 1080 - M;
  const cid = st.uid('field'), cr = st.defs.append('clipPath').attr('id', cid).append('rect').attr('x', 0).attr('width', 1080), all = st.root.append('g').attr('clip-path', `url(#${cid})`);
  box(all, 0, 0, 1080, 1920, {fill: f.bg === C.card ? C.night : f.bg}); gridLines(all, {cell: 90, color: C.crimson, opacity: .08});
  const radar = all.append('g'), rx = 540, ry = 1220;
  for (const r of [170, 340, 510]) ring(radar, rx, ry, r, {stroke: C.crimson, sw: 2}).attr('opacity', .28);
  line(radar, rx - 540, ry, rx + 540, ry, C.crimson, 1.5).attr('opacity', .25); line(radar, rx, ry - 540, rx, ry + 540, C.crimson, 1.5).attr('opacity', .25);
  const sweep = radar.append('g'); for (let i = 0; i < 14; i++) { const a = -i * 3.2 * Math.PI / 180; line(sweep, rx, ry, rx + Math.cos(a) * 510, ry + Math.sin(a) * 510, C.crimson, i ? 14 : 4).attr('opacity', i ? .16 * (1 - i / 14) : .9); }
  const bar = box(all, x0, y, 0, 4, {fill: C.crimson});
  const la = mono(all, x0, y - 22, '', {size: 30, color: C.ink, weight: 700}), ra = props.right ? mono(all, x1, y - 22, `[ ${clean(props.right).toUpperCase()} ]`, {size: 28, color: C.crimson, anchor: 'end', weight: 700}) : null;
  const size = fit(arr, x1 - x0 - 30, props.size ?? 180), hd = lines(st, all, arr, x0, y + 52, size, {color: C.ink, accent: C.crimson});
  const LOG = ['mount /footage ... ok', 'load kit ........ ok', 'sync captions ... ok', 'grade ........... ok', '> ready'];
  const log = LOG.map((_, i) => mono(all, x0, 1268 + i * 40, '', {size: 24, color: C.umber}));
  const slide = props.slide ?? 140, ats = arr.map((_, i) => props.at?.[i] ?? .08 + i * (props.step ?? .24));
  return {seek(t) {
    bar.attr('width', (x1 - x0) * glide(span(t, 0, .25))); typeOn(la, props.left ? `> ${slug(props.left)}` : '', span(t, .05, .35)); ra?.attr('opacity', flick(t, .15));
    hd.rows.forEach((r, i) => { r.set(span(t, ats[i], .36)); const g = span(t, ats[i], .24), jx = g > 0 && g < 1 ? (hash(Math.floor(t * 30), i) - .5) * slide * (1 - g) : 0; r.g.attr('transform', `translate(${jx.toFixed(1)} 0)`); });
    sweep.attr('transform', `rotate(${(t * 140 - 90).toFixed(1)} ${rx} ${ry})`); radar.attr('opacity', flick(t, 0));
    log.forEach((n, i) => typeOn(n, LOG[i], span(t, .15 + i * .18, .2)));
    const out = props.outAt == null ? 0 : glide(span(t, props.outAt, .24)), hh = 1920 * (1 - out);
    cr.attr('y', (1920 - hh) / 2).attr('height', hh);
  }};
}
