import {C, F, stage, measure, wrap, text, label, span, clamp, FR, MAIN, ease} from '../../kit.js';
import {lerp, plain} from './_text.js';

// A message to an AI being typed, the same animation every time: a grey pill grows into a cream bar (~3 frames), a small mono label
// ("PARA LA IA"), the text types about 1 character per frame with a caret, the send arrow turns into a check, the text swaps to `doneText`,
// then the bar shrinks to a small circle with a spinner and fades.
// Props: text, label, doneText, at (bar appears), typeAt (typing starts), sendAt (arrow turns to a check; default right after the typing),
// x (centre), y (top of the bar), w, size (type size, shrinks for long text; text wraps to at most 3 lines and the bar grows).
export const meta = {duration: 3.9, live: true};
export const defaults = {text: 'make it more aesthetic', label: 'TO AI', doneText: 'edited', begin: .2, typeAt: .45, x: 540, y: 300, w: 900, size: 40};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), W = props.w ?? 900, X = props.x ?? 540, Y = props.y ?? 300, full = plain(props.text ?? ''), avail = W - 56 - 130;
  let size = props.size ?? 40, lns = wrap(full, size, avail, {font: F.sans}); while (lns.length > 3 && size > 22) { size -= 2; lns = wrap(full, size, avail, {font: F.sans}); }
  const H = 112 + (lns.length - 1) * size * 1.3, H0 = 84, W0 = 420, R = 45;
  const at = props.begin ?? .2, grow = FR(3), typeAt = props.typeAt ?? at + .25, n = full.length, typeEnd = typeAt + n / 30;
  const sendAt = props.sendAt ?? typeEnd + .3, doneAt = sendAt + .2, shrinkAt = doneAt + .5, fadeAt = shrinkAt + .17, shrinkFor = FR(4);
  const root = st.root.append('g').attr('opacity', 0), pill = root.append('rect').attr('fill', C.umber).attr('fill-opacity', .7), bar = root.append('rect').attr('fill', C.cream).attr('filter', st.url('lift'));
  const inner = root.append('g'), clipId = st.uid('pb'), cr = st.defs.append('clipPath').attr('id', clipId).append('rect'); inner.attr('clip-path', `url(#${clipId})`);
  const lab = label(inner, 0, 0, props.label ?? 'PARA LA IA', {size: 24, color: C.muted, font: F.mono, weight: 500, track: .12});
  const rowsT = lns.map(() => text(inner, 0, 0, '', {font: F.sans, size, weight: 500, color: C.ink}).style('white-space', 'pre'));
  const done = text(inner, 0, 0, plain(props.doneText ?? 'edited'), {font: F.italic, size: size * 1.2, color: C.ink});
  const caret = inner.append('rect').attr('width', 3).attr('height', size * 1.05).attr('fill', C.ink);
  const btn = root.append('g'), disc = btn.append('circle').attr('r', 31).attr('fill', C.ink), arrow = btn.append('path').attr('fill', 'none').attr('stroke', C.cream).attr('stroke-width', 5.5).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  const spin = root.append('circle').attr('r', 24).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 6).attr('stroke-dasharray', '70 90').attr('stroke-linecap', 'round');
  const life = props.life ?? meta.duration;
  return {seek(t) {
    const g = MAIN(span(t, at, grow)), sh = MAIN(span(t, shrinkAt, shrinkFor)), fade = 1 - ease(span(t, fadeAt, FR(2))) * 1, out = 1 - ease(span(t, life - FR(3), FR(3)));
    const w = lerp(lerp(W0, W, g), R * 2, sh), h = lerp(lerp(H0, H, g), R * 2, sh), x = X - w / 2, y = Y, rad = Math.min(h / 2, lerp(34, 34, g));
    root.attr('opacity', t < at ? 0 : fade * out);
    pill.attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', Math.min(h / 2, 34)).attr('opacity', 1 - g);
    bar.attr('x', x).attr('y', y).attr('width', w).attr('height', h).attr('rx', rad).attr('opacity', g);
    cr.attr('x', x).attr('y', y).attr('width', w).attr('height', h);
    const show = g >= 1 && sh < .25, tx = x + 36, isDone = t >= doneAt;
    inner.attr('opacity', show ? 1 : 0); lab.attr('x', tx).attr('y', y + 38).selectAll('tspan').attr('x', tx); lab.text(null); lab.append('tspan').attr('x', tx).text(isDone ? 'ENVIADO' : String(props.label ?? 'PARA LA IA').toUpperCase());
    // typed text
    let left = clamp(Math.floor((t - typeAt) * 30), 0, n), lastX = tx, lastY = y + 86;
    lns.forEach((ln, i) => { const take = Math.min(ln.length + 1, left), s = isDone ? '' : ln.slice(0, take); left = Math.max(0, left - ln.length - 1); const by = y + 86 + i * size * 1.3;
      rowsT[i].attr('x', tx).attr('y', by).text(s); if (s) { lastX = tx + measure(s, size, {font: F.sans, weight: 500}); lastY = by; } });
    done.attr('x', tx).attr('y', y + 90).attr('opacity', isDone ? 1 : 0);
    caret.attr('x', lastX + 5).attr('y', lastY - size * .82).attr('opacity', !isDone && show && t >= typeAt && (Math.floor(t * 4) % 2 === 0 || t < typeEnd + .05) ? 1 : 0);
    // send button: arrow, then a check
    const bx = x + w - 62, by = y + h / 2; btn.attr('opacity', show ? 1 : 0); btn.attr('transform', `translate(${bx} ${by})`);
    arrow.attr('d', t >= sendAt ? 'M-12 1 L-3 10 L13 -9' : 'M0 11 L0 -11 M-10 -1 L0 -11 L10 -1');
    spin.attr('cx', X).attr('cy', y + h / 2).attr('opacity', sh > .6 ? 1 : 0).attr('transform', `rotate(${(t * 720).toFixed(1)} ${X} ${y + h / 2})`);
  }};
}
