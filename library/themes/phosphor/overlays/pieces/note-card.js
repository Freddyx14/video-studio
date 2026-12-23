import {stage, span} from '../../kit.js';
import {panel, mono, box, meter, flick, blink, clean, mw} from './_hud.js';

// A command being sent: a prompt line where the message types behind a block cursor, an ENTER key that flashes when
// pressed, then a transfer bar of packets fills and the status flips to `done` with a tick.
// Props: label, done, text, typeAt, typeFor, sendAt, x, y (top), w, size, field, folio.
export const meta = {duration: 3.4, live: true};
export const defaults = {label: 'send to editor', done: 'sent', text: 'Turn this into a reel', typeAt: .35, typeFor: 1.0, sendAt: 1.65, x: 70, y: 1180, w: 875, size: 56, field: 'paper', folio: ''};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 70, y = props.y ?? 1180, w = Math.min(props.w ?? 875, y > 960 ? 945 - x : 1080 - x), pd = 36, msg = clean(props.text);
  const size = Math.max(28, Math.min(props.size ?? 56, 100 * (w - pd * 2 - 60) / mw(msg + '_', 100))), h = 242;
  const p = panel(st, {x, y, w, h, field: props.field, title: props.label, tag: props.folio}), f = p.f, by = y + 136;
  mono(p.body, x + pd, by, '❯', {size, color: f.accent, weight: 700});
  const tx = mono(p.body, x + pd + 56, by, '', {size, color: f.fg});
  const cursor = box(p.body, 0, by - size * .76, size * .5, size * .92, {fill: f.accent});
  const kx = x + w - pd - 180, ky = y + h - 74, key = box(p.body, kx, ky, 180, 52, {fill: f.accent, op: 0, stroke: f.accent}), kl = mono(p.body, kx + 90, ky + 36, '↵ ENTER', {size: 26, color: f.accent, anchor: 'middle', weight: 700});
  const bar = meter(p.body, x + pd, ky + 18, kx - x - pd - 220, 18, 20, {color: f.accent, off: f.line});
  const status = mono(p.body, kx - 22, ky + 36, '', {size: 26, color: f.sub, anchor: 'end', weight: 700});
  const life = props.life ?? meta.duration, ta = props.typeAt ?? .35, tf = props.typeFor ?? 1, sa = props.sendAt ?? ta + tf + .3;
  return {seek(t) {
    p.seek(t, life);
    const q = span(t, ta, tf), s = msg.slice(0, Math.round(msg.length * q)); tx.text(s);
    cursor.attr('x', x + pd + 56 + (s ? mw(s, size) : 0) + 4).attr('opacity', t < .2 || t >= sa ? 0 : q > 0 && q < 1 ? 1 : blink(t, 1.6));
    const hit = t >= sa && t < sa + .18, sent = span(t, sa + .08, .55), done = sent >= 1;
    key.attr('fill-opacity', hit ? 1 : 0).attr('opacity', flick(t, .25)).attr('transform', hit ? 'translate(0 5)' : null); kl.attr('fill', hit ? f.bg : f.accent).attr('opacity', flick(t, .25)).attr('transform', hit ? 'translate(0 5)' : null);
    bar.set(sent); bar.g.attr('opacity', flick(t, .3));
    status.text(done ? `✓ ${clean(props.done ?? 'enviado').toUpperCase()}` : t >= sa ? 'ENVIANDO...' : 'en espera').attr('fill', done || t >= sa ? f.accent : f.sub).attr('opacity', done ? flick(t, sa + .63) : 1);
    tx.attr('fill', done ? f.sub : f.fg);
  }};
}
