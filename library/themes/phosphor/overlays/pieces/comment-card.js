import {F, stage, text, fit, measure, span, glide} from '../../kit.js';
import {panel, mono, box, typeOn, flick, blink, clean, fitMono} from './_hud.js';

// A comment hitting the server: a stdin field where the word types in huge letters behind a block cursor; on post the
// field flashes and a log line answers "200 posted"; a reply can arrive as the next log line.
// Props: label, text, name, typeAt, typeFor, postAt, reply {name, text, at}, x, y (top), w, size, field.
export const meta = {duration: 3.2, live: true};
export const defaults = {label: 'comments', text: 'EDIT', name: 'you', typeAt: .3, typeFor: .45, postAt: 1.05, reply: null, x: 90, y: 1090, w: 855, size: 140, field: 'paper'};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 90, y = props.y ?? 1090, w = Math.min(props.w ?? 855, y > 960 ? 945 - x : 1080 - x), pd = 36, rep = props.reply, o = {font: F.grot, weight: 900}, word = clean(props.text);
  const size = fit(word, w - pd * 2 - 90, Math.min(props.size ?? 140, 150), o), fh = size * 1.12, h = 92 + fh + 78 + (rep ? 72 : 0);
  const p = panel(st, {x, y, w, h, field: props.field, title: props.label, tag: `@${clean(props.name)}`}), f = p.f, fy = y + 90, by = fy + fh * .5 + size * .36;
  const field = box(p.body, x + pd, fy, w - pd * 2, fh, {fill: f.accent, op: 0, stroke: f.line});
  const tx = text(p.body, x + pd + 28, by, '', {...o, size, color: f.fg}), cursor = box(p.body, 0, by - size * .74, size * .36, size * .76, {fill: f.accent});
  const ly = fy + fh + 48, log = mono(p.body, x + pd, ly, '', {size: 28, color: f.accent, weight: 700});
  const rs = rep ? `< ${clean(rep.name)}: ${clean(rep.text)}` : '', rt = rep ? mono(p.body, x + pd, ly + 68, '', {size: Math.max(24, fitMono(rs, w - pd * 2, 36)), color: f.fg}) : null;
  const rl = rep ? box(p.body, x + pd, ly + 20, 0, 2, {fill: f.line}) : null;
  const life = props.life ?? meta.duration, ta = props.typeAt ?? .3, tf = props.typeFor ?? .45, pa = props.postAt ?? ta + tf + .25;
  return {seek(t) {
    p.seek(t, life);
    const q = span(t, ta, tf), s = word.slice(0, Math.round(word.length * q)), posted = t >= pa, flash = posted && t < pa + .22;
    tx.text(s).attr('fill', flash ? f.bg : posted ? f.accent : f.fg);
    field.attr('fill-opacity', flash ? 1 : 0).attr('stroke', posted ? f.accent : f.line).attr('opacity', flick(t, .15));
    cursor.attr('x', x + pd + 28 + (s ? measure(s, size, o) : 0) + 10).attr('opacity', posted || t < .2 ? 0 : q > 0 && q < 1 ? 1 : blink(t, 1.6));
    typeOn(log, posted ? '> POST /comentarios ... 200 enviado ✓' : '> esperando texto', posted ? span(t, pa + .05, .35) : span(t, .2, .25)).attr('fill', posted ? f.accent : f.sub);
    if (rep) { const a = rep.at ?? pa + .5; rl.attr('width', (w - pd * 2) * glide(span(t, a - .15, .3))); typeOn(rt, rs, span(t, a, .4)); }
  }};
}
