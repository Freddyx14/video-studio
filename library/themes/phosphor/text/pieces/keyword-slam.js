import {C, F, stage, g, lines, brackets, fit, measure, up, span, glide, leave} from '../../kit.js';
import {sc, ground, fade, fitWrap, typer, segments} from './_local.js';

// A target lock on one big word over footage: corner brackets fly in from wide and snap onto a dark panel, crosshair
// ticks run in from the sides, the word is typed behind a block cursor, the kicker sits on the top edge as a lime tab
// and a segmented lock bar fills underneath. A phrase too long for one line wraps onto two. Props: word (*mark* part of
// it), kicker, x (centre), y (top), width, maxSize (or size), italic (true = lime mono), ground (paper|ink|none), color.
export const meta = {duration: 3.5, live: true};
export const defaults = {word: 'Effortless', kicker: 'keyword', x: 540, y: 290, width: 860, maxSize: 190, italic: false, ground: 'paper', color: 'ink'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 540, y = props.y ?? 290, W = Math.min(props.width ?? 860, 2 * Math.min(x - 80, 1000 - x)), w = W - 90;
  const raw = sc(props.word), str = props.italic ? `*${raw.replace(/\*/g, '')}*` : raw, max = props.size ?? props.maxSize ?? 190, one = fit(str, w, max), two = one < 110 && /\s/.test(raw) ? fitWrap(str, w, max, 2) : null, size = two ? two.size : one, arr = two ? two.lines : [str];
  const kick = props.kicker ? up(props.kicker) : '', bw = Math.max(420, Math.min(W, Math.max(...arr.map(s => measure(s, size))) + 130)), py = y + (kick ? 28 : 0), ph = 46 + arr.length * size * 1.12 + 62, px = x - bw / 2;
  const gr = ground(st, st.root, {x: px, y: py, w: bw, h: ph, mode: props.ground ?? 'paper', color: props.color});
  const hd = lines(st, gr.body, arr, x, py + 48, size, {anchor: 'middle', color: gr.fg, accent: gr.acc, shadow: gr.shadow});
  const bar = segments(gr.body, px + 30, py + ph - 34, bw - 60, 10, 22, {color: gr.acc, off: gr.dark ? C.rule : C.umber});
  const aim = g(st), ret = brackets(aim, 0, 0, 10, 10, {len: 52, width: 7}), cross = aim.append('path').attr('stroke', C.crimson).attr('stroke-width', 3).attr('fill', 'none');
  const tag = g(st), ko = {font: F.mono, weight: 700, track: .08}, kw = measure(kick, 28, ko) + 64;
  if (kick) tag.append('rect').attr('x', x - kw / 2).attr('y', py - 26).attr('width', kw).attr('height', 52).attr('fill', C.crimson);
  const kt = kick ? typer(tag, x, py + 10, kick, {...ko, size: 28, color: C.night, anchor: 'middle', caret: false}) : null;
  const life = props.life ?? meta.duration, out = life - .32;
  return {seek(t) {
    const q = leave(t, life, .32), k = glide(span(t, 0, .38)), s = (1 - k) * 80 + (t > .5 ? 3 * Math.sin(t * 5) : 0);
    gr.set({a: span(t, .08, .35), b: q}); hd.seek(t, .3, out);
    const L = px - 14 - s, R = px + bw + 14 + s, T = py - 14 - s * .6, B = py + ph + 14 + s * .6, my = py + ph / 2, reach = Math.max(0, Math.min(34, px - 40)) * k;
    ret.set(L, T, R - L, B - T); cross.attr('d', `M${L - reach} ${my}H${L + 4}M${R - 4} ${my}H${R + reach}M${x} ${B - 4}v${30 * k}`);
    aim.attr('opacity', fade(t, 0, out)); tag.attr('opacity', fade(t, .22, out)); kt?.seek(t, .28, null, 40);
    bar.set(t < 1.3 ? glide(span(t, .35, .9)) : 1 - (Math.floor(t * 6) % 4) / 22);
  }};
}
