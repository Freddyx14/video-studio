import {F, stage, text, count, fit, span, glide} from '../../kit.js';
import {panel, mono, ring, line, typeOn, flick, clean, fitMono} from './_hud.js';

// A ring gauge: a dial of tick marks lights segment by segment while a huge figure counts up in its centre and a
// pointer rides the sweep. The label types in the header, the note underneath.
// Props: value, prefix, suffix, decimals, label, note, x (centre), y (top), w, size, field, startAt, seconds.
export const meta = {duration: 3, live: true};
export const defaults = {value: 12, prefix: '', suffix: '', decimals: 0, label: 'figure', note: 'illustrative', x: 540, y: 250, w: 440, size: 170, field: 'paper', startAt: .2, seconds: .9};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), w = props.w ?? 440, x = (props.x ?? 540) - w / 2, y = props.y ?? 250, d = props.decimals ?? 0, o = {font: F.grot, weight: 800};
  const full = `${props.prefix ?? ''}${Number(props.value).toFixed(d)}${props.suffix ?? ''}`, R = w / 2 - 44, cx = x + w / 2, cy = y + 104 + R, h = 104 + R * 1.76 + (props.note ? 84 : 36);
  const size = fit(full, R * 1.34, props.size ?? 170, o), p = panel(st, {x, y, w, h, field: props.field, title: props.label}), f = p.f;
  const N = 48, A0 = 135, SW = 270, pt = (a, r) => [cx + Math.cos(a * Math.PI / 180) * r, cy + Math.sin(a * Math.PI / 180) * r];
  const ticks = Array.from({length: N + 1}, (_, i) => { const a = A0 + SW * i / N, major = i % 8 === 0, [x1, y1] = pt(a, R), [x2, y2] = pt(a, R - (major ? 40 : 27)); return line(p.body, x1, y1, x2, y2, f.line, major ? 7 : 4); });
  const inner = ring(p.body, cx, cy, R - 54, {stroke: f.line, sw: 2}).attr('stroke-dasharray', '3 9');
  const ptr = p.body.append('path').attr('fill', f.accent);
  const fig = text(p.body, cx, cy + size * .36, full, {...o, size, anchor: 'middle', color: f.fg});
  const note = props.note ? mono(p.body, cx, y + h - 34, '', {size: Math.max(24, fitMono(`// ${props.note}`, w - 60, 28)), color: f.sub, anchor: 'middle'}) : null;
  const life = props.life ?? meta.duration, s0 = props.startAt ?? .2, len = props.seconds ?? .9;
  return {seek(t) {
    p.seek(t, life);
    const q = glide(span(t, s0, len)), lit = q * N;
    ticks.forEach((l, i) => l.attr('stroke', t > s0 && i <= lit ? f.accent : f.line).attr('opacity', flick(t, .1 + i * .006)));
    inner.attr('transform', `rotate(${(t * 24).toFixed(1)} ${cx} ${cy})`);
    const a = A0 + SW * q, [tx, ty] = pt(a, R + 4), [bx, by] = pt(a - 3.6, R + 28), [dx, dy] = pt(a + 3.6, R + 28);
    ptr.attr('d', `M${tx} ${ty}L${bx} ${by}L${dx} ${dy}Z`).attr('opacity', t > s0 ? 1 : 0);
    fig.text(`${props.prefix ?? ''}${count(Number(props.value).toFixed(d), q)}${props.suffix ?? ''}`).attr('opacity', flick(t, s0 - .05)).attr('fill', q > .995 ? f.accent : f.fg);
    if (note) typeOn(note, `// ${clean(props.note)}`, span(t, s0 + len * .6, .35));
  }};
}
