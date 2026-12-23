import {C, M, stage, lines, veil, fit, span, ease, glide, leave} from '../../kit.js';
import {mono, typeOn, flick, blink, clean, fitMono, meter, box} from './_hud.js';

// A shell session over footage: a "$ command" prompt types, a numbered gutter opens beside heavy headline lines that
// type behind a block cursor (the *marked* word in glowing lime), then a segmented run bar fills and returns [ OK ].
// A dark veil keeps it readable. Props: kicker (the command), lines, y (top), x, width, size (max), align (left|center),
// ground (paper|ink|none), folio (the run id at the right), color, rule (false hides the run bar), shadow.
export const meta = {duration: 4, live: true};
export const defaults = {kicker: 'run edit --auto', lines: ['One message,', 'a *finished* reel'], y: 250, x: M, width: 936, size: 140, align: 'left', ground: 'paper', folio: ''};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? M, w = props.width ?? 936, y = props.y ?? 250, mid = props.align === 'center', arr = [].concat(props.lines);
  if (props.shadow) st.root.style('filter', `drop-shadow(0 3px 10px ${C.night})`);
  const vg = props.ground === 'none' ? null : veil(st, st.root, {top: Math.min(.62, (y + 520) / 1920), color: 'paper', strength: .94});
  const gut = mid ? 0 : 74, size = fit(arr, w - gut - 30, props.size ?? 140), ax = mid ? x + w / 2 : x + gut, grp = st.root.append('g');
  const cmd = `$ ${clean(props.kicker ?? '')}`, cs = fitMono(cmd, w - 240, 32);
  const kick = props.kicker ? mono(grp, mid ? x + w / 2 : x, y + 28, '', {size: cs, color: C.crimson, weight: 700, anchor: mid ? 'middle' : 'start'}) : null;
  const fo = props.folio ? mono(grp, x + w, y + 28, `[ ${clean(props.folio)} ]`, {size: 26, color: C.umber, anchor: 'end'}) : null;
  const hd = lines(st, grp, arr, ax, y + 74, size, {anchor: mid ? 'middle' : 'start', shadow: 'halo'});
  const nums = mid ? [] : arr.map((_, i) => mono(grp, x, y + 74 + hd.cap + i * hd.pitch, String(i + 1).padStart(2, '0'), {size: 26, color: C.mute}));
  const gl = mid ? null : box(grp, x + 46, y + 70, 4, 0, {fill: C.crimson});
  const by = hd.bottom + 26, bar = props.rule === false ? null : meter(grp, x, by, w - 150, 16, 36), ok = props.rule === false ? null : mono(grp, x + w, by + 18, '', {size: 28, color: C.crimson, weight: 700, anchor: 'end'});
  const life = props.life ?? meta.duration, out = life - .32, typedBy = .3 + arr.length * .2 + .45;
  return {seek(t) {
    const q = leave(t, life, .32); vg?.attr('opacity', ease(span(t, 0, .25)) * (1 - ease(q)));
    if (kick) typeOn(kick, cmd, span(t, 0, .35)).attr('opacity', 1 - q); fo?.attr('opacity', flick(t, .25) * (1 - q));
    hd.seek(t, .25, out, .2);
    nums.forEach((n, i) => n.attr('opacity', flick(t, .22 + i * .2) * (1 - q)));
    gl?.attr('height', Math.max(0, hd.bottom - y - 70) * glide(span(t, .2, arr.length * .2 + .4)) * (1 - ease(q)));
    if (bar) { const p = span(t, .35, typedBy - .1); bar.set(p * (1 - q)); bar.g.attr('opacity', t < .35 ? 0 : 1 - q); ok.text(p >= 1 ? '[ OK ]' : p > 0 ? 'CORRE' + '.'.repeat(1 + Math.floor(t * 8) % 3) : '').attr('opacity', (p >= 1 ? 1 : blink(t, 3)) * (1 - q)); }
  }};
}
