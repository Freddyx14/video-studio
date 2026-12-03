// Shared diagram card for the tech d3 pieces (the underscore keeps it out of piece ids).
// A 1000x1000 frosted-glass card (large radius, soft sheen, hairline edge, deep shadow) on the dark ground, or nothing
// when `clear` (with the kit's soft lift under everything so white reads on footage): a glowing chip kicker and a
// Space Mono index at the top, the title as THE BIG WORD (letters rising and settling), a glowing gradient rule
// drawing under it, and a footer with "Illustrative data" and a running timecode. Pieces start their body at `card.T` (s).
// Data colours are the kit's accent series as soft gradients (accentGrad), never flat fills.
// All motion is set from seek(t).
import {C, F, STEP, RADIUS, stage, glass, grad, accentGrad, serie, word, label, mono, rule, fx, tone, fit, up, span, snap, glide, spring, pad} from '../../kit.js';
export * from '../../kit.js';

export const BODY = {x0: 80, x1: 920, y0: 250, y1: 880};

/** Heavy figure text (Montserrat 800), for values and numbers. */
export const heavy = (parent, x, y, str, size, o = {}) => label(parent, x, y, str, {size, font: F.head, weight: 800, track: .01, ...o});
/** Short number formatting: 12400 -> 12.4K. */
export const short = v => { const a = Math.abs(v); return a >= 1e9 ? +(v / 1e9).toFixed(1) + 'B' : a >= 1e6 ? +(v / 1e6).toFixed(1) + 'M' : a >= 1e4 ? +(v / 1e3).toFixed(1) + 'K' : String(Math.round(v * 10) / 10); };
/** A value counting up (q 0..1), keeping the decimals the value has; large values shortened. */
export const figure = (v, q = 1) => { const d = (String(v).split('.')[1] ?? '').length, x = v * q; return Math.abs(v) >= 1e4 ? short(x) : x.toFixed(d); };
/** Series colour names (kept for storyboards that pass `tones`): the kit's accent order. */
export const SERIESN = ['accent', 'violet', 'mint', 'amber', 'signal', 'rose'];
/** The fill for data item i: its own `tone` (a theme colour name or CSS colour) as a flat colour, else the series gradient. */
export const fillFor = (st, d, i, tones = null) => { const t = d?.tone ?? tones?.[i]; return t && (/^(#|rgb)/.test(t) || SERIESN.includes(t) || ['white', 'bone', 'dim', 'mute', 'mint', 'rose', 'amber', 'accent', 'violet', 'signal'].includes(t)) ? tone(t) : accentGrad(st, i); };
/** The base colour of item i (for dots and glows). */
export const colorFor = (d, i, tones = null) => { const t = d?.tone ?? tones?.[i]; return t && (/^(#|rgb)/.test(t) || SERIESN.includes(t) || ['white', 'bone', 'dim', 'mute', 'mint', 'rose', 'amber', 'accent', 'violet', 'signal'].includes(t)) ? tone(t) : serie(i); };

export function card(el, props = {}, {note = true} = {}) {
  const clear = Boolean(props.clear), st = stage(el, {mode: 'card', clear}), {root} = st;
  if (clear) root.attr('filter', fx('lift'));
  const shell = clear ? null : glass(st, root, {x: 26, y: 26, w: 948, h: 948, r: 52, shadow: true});
  const head = up(props.title ?? ''), size = fit(head, 840, 74);
  const kicker = props.unit ? label(root, 80, 88, up(props.unit), {size: 19, track: .3, color: C.dim, opacity: 0}) : null;
  const index = mono(root, 920, 88, props.index ?? '01', {size: 19, anchor: 'end', color: C.dim, opacity: 0});
  const title = word(root, head, 80, 172, size, {anchor: 'start', seed: 5});
  const line = rule(root, 84, 208, 916, 208, {width: 4, color: grad(st, 'cardrule', [[0, C.accent], [.6, C.violet], [1, C.violet, 0]], {x1: 84, x2: 916, user: true})});
  const foot = note && props.note !== false ? label(root, 80, 950, up(props.note ?? 'Illustrative data'), {size: 15, track: .3, color: C.dim, opacity: 0}) : null;
  const clock = note ? mono(root, 920, 950, '', {size: 16, anchor: 'end', color: C.mute, opacity: 0}) : null;
  const T = .75;
  return {st, root, T, clear, heavy,
    seek(t) {
      st.tick(t);
      shell?.set({opacity: glide(span(t, 0, .5)), scale: .96 + .04 * spring(span(t, 0, .6))});
      const k = glide(span(t, .05, .5)); kicker?.attr('opacity', .9 * k).attr('transform', `translate(0 ${((1 - k) * 10).toFixed(1)})`);
      index.attr('opacity', .9 * glide(span(t, .15, .5)));
      title.seek(t, {at: .1, step: Math.min(.04, .5 / Math.max(1, head.length)), hold: .08});
      line.draw(snap(span(t, .25, STEP * 4)));
      const f = glide(span(t, 1.2, .6)); foot?.attr('opacity', .8 * f); clock?.attr('opacity', .8 * f).text(`${pad(t / 60)}:${pad(t % 60)}:${pad((t * 24) % 24)}`);
    }};
}
