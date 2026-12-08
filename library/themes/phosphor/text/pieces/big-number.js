import {C, F, M, stage, g, text, lines, chip, fit, count, span, glide} from '../../kit.js';
import {page, fitWrap, fade, outOf, typer, ticks, arc, blink, crt, dim, lit} from './_local.js';

// A ring gauge: a wireframe dial with tick marks fills in steps while a radar sweep turns inside it and the figure
// counts up at its centre; the kicker locks on as a chip above, the label types under it, then a mono note (say
// "illustrative" when the figure is a sample). Props: value, kicker, label, note, labels (4), field.
export const meta = {duration: 4.5, live: true};
export const defaults = {value: '30', kicker: 'streak', label: 'days, one *habit*', note: 'illustrative', labels: ['telemetry', 'ch 01', 'sampling', 'locked'], field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {field: props.field}), {W, sq} = st, w = W - 2 * M, pg = page(st, props.labels), out = outOf(props), value = String(props.value ?? '');
  const lab = props.label ? fitWrap(props.label, w, sq ? 64 : 88, 2) : {size: 0, lines: []}, lh = lab.lines.length * lab.size * 1.14, kh = props.kicker ? (sq ? 100 : 140) : 0, nh = props.note ? 76 : 0, gap = sq ? 40 : 76;
  const R = Math.min(w / 2 - 40, (pg.h - 110 - kh - gap - lh - nh) / 2), total = kh + 2 * R + gap + lh + nh, top = pg.mid - total / 2, cx = W / 2, cy = top + kh + R;
  const kick = props.kicker ? chip(st, st.root, cx, top + 40, props.kicker, {size: sq ? 32 : 40}) : null;
  const dial = g(st), tk = ticks(dial, cx, cy, R * .88, R, 72, {width: 7, ...lit(st)});
  dial.append('circle').attr('cx', cx).attr('cy', cy).attr('r', R * .76).attr('fill', 'none').attr('stroke', C.rule).attr('stroke-width', 2);
  const outer = dial.append('circle').attr('cx', cx).attr('cy', cy).attr('r', R + 20).attr('fill', 'none').attr('stroke', C.mute).attr('stroke-width', 2).attr('stroke-dasharray', '3 15');
  dial.append('path').attr('d', `M${cx - R * .76} ${cy}H${cx - R * .64}M${cx + R * .64} ${cy}H${cx + R * .76}M${cx} ${cy - R * .76}V${cy - R * .64}M${cx} ${cy + R * .64}V${cy + R * .76}`).attr('stroke', st.accent).attr('stroke-width', 3);
  const sweep = dial.append('g'); for (let i = 0; i < 12; i++) sweep.append('path').attr('d', `M${cx} ${cy}L${arc(cx, cy, R * .74, -(i + 1) * 5, -i * 5).slice(1)}Z`).attr('fill', st.accent).attr('opacity', .16 * (1 - i / 12));
  sweep.append('line').attr('x1', cx).attr('y1', cy).attr('x2', cx).attr('y2', cy - R * .74).attr('stroke', st.accent).attr('stroke-width', 2).attr('opacity', .8);
  const mo = {font: F.grot, weight: 900, track: -.02}, ns = Math.min(R * .86, fit(value, R * 1.24, 600, mo));
  const num = text(dial, cx, cy + ns * .36, value, {...mo, size: ns, color: st.fg, anchor: 'middle'}).attr('stroke', st.field.bg).attr('stroke-width', 12).style('paint-order', 'stroke');
  const status = text(dial, cx, cy + R * .58, '', {font: F.mono, size: Math.max(24, R * .075), color: st.accent, anchor: 'middle'});
  const ly = cy + R + gap, hd = lab.lines.length ? lines(st, st.root, lab.lines, cx, ly, lab.size, {anchor: 'middle'}) : null;
  const note = props.note ? typer(st.root, cx, ly + lh + 52, `// ${props.note}`, {size: 28, color: dim(st), anchor: 'middle'}) : null;
  return {seek(t) {
    const q = out == null ? 0 : span(t, out, .3), p = glide(span(t, .3, 1.5)); pg.seek(t, 0, out);
    kick?.set(span(t, .15, .3)); if (q > 0) kick?.g.attr('opacity', fade(t, -1, out));
    crt(dial, cx, cy, q); if (q <= 0) dial.attr('opacity', fade(t, .12));
    tk.set(Math.floor(p * 72) / 72); outer.attr('transform', `rotate(${(t * 9).toFixed(2)} ${cx} ${cy})`); sweep.attr('transform', `rotate(${((t * 140) % 360).toFixed(1)} ${cx} ${cy})`);
    num.text(count(value, p)); status.text(p < .999 ? `counting ${Math.round(p * 100)}%` : `locked ${blink(t) ? '█' : ' '}`);
    hd?.seek(t, 1.2, out, .22); note?.seek(t, 1.9, out);
  }};
}
