import {stage, line, fit, mix, span, glide, smooth} from '../../kit.js';
import {panel, mono, box, flick, blink, slug} from './_hud.js';

// A file tree: a root folder, then branches that draw down to numbered entries typed one per `step`; a lit selection
// bar jumps to the newest (or `active`) entry. Props: title (root folder), items, step, startAt, x, y (top), w, size,
// field, active.
export const meta = {duration: 5, live: true};
export const defaults = {title: 'this video', items: ['The raw take', 'The cut', 'The *finished* reel'], step: .5, startAt: .3, x: 110, y: 250, w: 860, size: 68, field: 'paper', active: null};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 110, y = props.y ?? 250, w = props.w ?? 860, pd = 40, items = [].concat(props.items ?? []);
  const size = fit(items, w - pd * 2 - 230, props.size ?? 68), pitch = size + 62, top = 162, h = top + items.length * pitch + 18;
  const p = panel(st, {x, y, w, h, field: props.field, title: 'índice', tag: `${items.length} archivos`}), f = p.f, tx = x + pd + 12;
  const root = mono(p.body, x + pd, y + 124, `▼ ${slug(props.title)}/`, {size: 32, color: f.accent, weight: 700});
  const sel = box(p.body, x + pd + 84, 0, w - pd * 2 - 76, pitch - 20, {fill: f.accent, op: .14, stroke: f.accent});
  const trunk = box(p.body, tx - 2, y + 140, 4, 0, {fill: f.line});
  const rows = items.map((it, i) => { const mid = y + top + i * pitch + (pitch - 20) / 2;
    return {mid, br: box(p.body, tx, mid - 2, 0, 4, {fill: f.line}), no: mono(p.body, x + pd + 104, mid + 11, String(i + 1).padStart(2, '0'), {size: 30, color: f.sub}),
      ln: line(st, p.body, it, x + pd + 168, mid + size * .35, size, {color: f.fg, accent: f.accent}), at: (props.startAt ?? .3) + i * (props.step ?? .5)}; });
  const arrow = mono(p.body, x + w - pd - 8, 0, '◀', {size: 28, color: f.accent, anchor: 'end'});
  const life = props.life ?? meta.duration;
  return {seek(t) {
    p.seek(t, life); root.attr('opacity', flick(t, .18));
    let newest = -1; rows.forEach((r, i) => { if (t >= r.at) newest = i; });
    const cur = props.active ?? newest, prev = props.active ?? Math.max(0, cur - 1);
    let reach = y + 140; for (const r of rows) reach = mix(reach, r.mid, glide(span(t, r.at - .12, .25))); trunk.attr('height', Math.max(0, reach - y - 140));
    rows.forEach((r, i) => { r.br.attr('width', 62 * glide(span(t, r.at, .2))); r.ln.set(span(t, r.at + .08, .4)); r.no.attr('opacity', flick(t, r.at)); r.ln.g.attr('opacity', t < r.at ? 0 : i === cur ? 1 : .5); });
    if (cur >= 0 && rows[cur]) { const m = mix(rows[prev].mid, rows[cur].mid, smooth(span(t, rows[cur].at, .22))); sel.attr('y', m - (pitch - 20) / 2).attr('opacity', flick(t, rows[0].at)); arrow.attr('y', m + 10).attr('opacity', blink(t, 1.6)); }
    else { sel.attr('opacity', 0); arrow.attr('opacity', 0); }
  }};
}
