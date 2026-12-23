import {stage, line, fit, mix, span, smooth} from '../../kit.js';
import {panel, mono, meter, box, flick, blink, clean} from './_hud.js';

// A build pipeline: the job's name types as a headline, a long segmented meter loads cell by cell and STOPS at
// `holdAt` (no percentage is printed), and the stages check off as a log underneath; the stage it halts on blinks
// [ HOLD ]. Props: label, stages [{label, at (0..1)}], startAt, seconds, holdAt, x, y (top), w, field, note.
export const meta = {duration: 3, live: true};
export const defaults = {label: 'Before it *renders*', stages: [{label: 'cut', at: .2}, {label: 'graphics', at: .45}, {label: 'storyboard', at: .7}, {label: 'render', at: 1}], startAt: .2, seconds: 1.1, holdAt: .7, x: 90, y: 250, w: 900, field: 'paper', note: ''};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 90, y = props.y ?? 250, w = props.w ?? 900, pd = 40, stages = props.stages ?? [], x0 = x + pd, inner = w - pd * 2;
  const rowH = 52, h = 296 + stages.length * rowH + 10;
  const p = panel(st, {x, y, w, h, field: props.field, title: 'proceso --ver', tag: props.note || 'tarea 01'}), f = p.f;
  const ttl = line(st, p.body, props.label, x0, y + 160, fit(props.label, inner - 40, 70), {color: f.fg, accent: f.accent});
  const bar = meter(p.body, x0, y + 196, inner, 54, 34, {color: f.accent, off: f.line, gap: 6});
  const marks = stages.map(s => box(p.body, mix(x0, x0 + inner - 4, s.at), y + 258, 4, 16, {fill: f.line}));
  const rows = stages.map((s, i) => { const ry = y + 322 + i * rowH; return {s, st: mono(p.body, x0, ry, '', {size: 30, color: f.sub, weight: 700}), lb: mono(p.body, x0 + 90, ry, clean(s.label).toLowerCase(), {size: 32, color: f.sub}), res: mono(p.body, x0 + inner, ry, '', {size: 28, color: f.sub, anchor: 'end', weight: 700})}; });
  const life = props.life ?? meta.duration, hold = props.holdAt ?? .7;
  return {seek(t) {
    p.seek(t, life); ttl.set(span(t, .1, .45));
    const v = smooth(span(t, props.startAt ?? .2, props.seconds ?? 1.1)) * hold; bar.set(v); bar.g.attr('opacity', flick(t, .15));
    let prev = 0;
    rows.forEach((r, i) => { const on = v >= r.s.at - .005, stop = on && Math.abs(r.s.at - hold) < .01, run = !on && v > prev + .001, o = flick(t, .25 + i * .07);
      r.st.text(stop ? '[>]' : on ? '[✓]' : run ? `[${'|/-\\'[Math.floor(t * 12) % 4]}]` : '[ ]').attr('fill', on || run ? f.accent : f.sub).attr('opacity', o);
      r.lb.attr('fill', on || run ? f.fg : f.sub).attr('opacity', o * (on || run ? 1 : .65));
      r.res.text(stop ? '[ PAUSA ]' : on ? 'listo' : run ? 'activo' : 'en cola').attr('fill', stop ? f.accent : f.sub).attr('opacity', o * (stop ? blink(t, 1.5) : on || run ? 1 : .65));
      marks[i].attr('fill', on ? f.accent : f.line); prev = r.s.at; });
  }};
}
