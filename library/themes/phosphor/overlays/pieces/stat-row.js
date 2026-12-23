import {F, stage, text, count, fit, span, glide} from '../../kit.js';
import {panel, mono, meter, line, typeOn, flick, clean, fitMono} from './_hud.js';

// A bank of level meters: two to four channels, each a tall segmented column that charges cell by cell while its
// figure counts up. With "use": "project" an item may name a `key` of the project's own counts (graphics, effects,
// transitions, zooms, layouts, sounds, changes, cuts, pauses, before, after). Props: title, items [{value | key, label,
// suffix, decimals}], x, y (top), w, field, note, use.
export const meta = {duration: 3.5, live: true};
export const defaults = {title: 'run summary', items: [{value: 12, label: 'cuts'}, {value: 3, label: 'rooms'}, {value: 1, label: 'message'}], x: 70, y: 250, w: 940, field: 'paper', note: 'illustrative'};

const lookup = (p, key) => p ? ({cuts: p.edl?.cuts, pauses: p.edl?.pauses?.length, before: p.edl?.before, after: p.edl?.after, segments: p.edl?.segments?.length}[key] ?? p[key]) : null;
export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 70, y = props.y ?? 250, w = props.w ?? 940, pd = 36, proj = props.use === 'project' ? props.project : null;
  const items = (props.items ?? []).map(it => ({...it, value: it.key ? lookup(proj, it.key) ?? it.value ?? 0 : it.value})), n = Math.max(1, items.length), cw = (w - pd * 2) / n, h = 482 + (props.note ? 50 : 0);
  const p = panel(st, {x, y, w, h, field: props.field, title: props.title, tag: 'en vivo'}), f = p.f, max = Math.max(1e-6, ...items.map(it => Math.abs(Number(it.value))));
  const cols = items.map((it, i) => { const cx = x + pd + i * cw, mid = cx + cw / 2, dg = it.decimals ?? 0, full = `${Number(it.value).toFixed(dg)}${it.suffix ?? ''}`, size = fit(full, cw - 40, 112, {font: F.grot, weight: 800});
    if (i) line(p.body, cx, y + 90, cx, y + 456, f.line).attr('stroke-dasharray', '4 8');
    const level = .2 + .8 * Math.abs(Number(it.value)) / max, mt = meter(p.body, mid - 54, y + 100, 108, 190, 12, {vertical: true, gap: 4, color: f.accent, off: f.line});
    const fig = text(p.body, mid, y + 398, full, {font: F.grot, weight: 800, size, anchor: 'middle', color: f.fg});
    const lb = mono(p.body, mid, y + 448, '', {size: Math.max(24, fitMono(it.label, cw - 30, 28)), color: f.sub, anchor: 'middle'});
    return {it, dg, level, mt, fig, lb, i}; });
  const note = props.note ? mono(p.body, x + w - pd, y + h - 26, `// ${clean(props.note)}`, {size: 24, color: f.sub, anchor: 'end'}) : null;
  const life = props.life ?? meta.duration;
  return {seek(t) {
    p.seek(t, life);
    for (const c of cols) { const at = .2 + c.i * .22, q = glide(span(t, at, .7)), flutter = t > at + .7 && Math.floor(t * 7 + c.i * 3) % 3 === 0 ? 1 / 12 : 0; c.mt.set(c.level * q - flutter); c.mt.g.attr('opacity', flick(t, .15 + c.i * .08));
      c.fig.text(`${count(Number(c.it.value).toFixed(c.dg), q)}${c.it.suffix ?? ''}`).attr('opacity', flick(t, at)).attr('fill', q > .995 ? f.fg : f.accent);
      typeOn(c.lb, clean(c.it.label).toLowerCase(), span(t, at + .15, .3)); }
    note?.attr('opacity', flick(t, .8));
  }};
}
