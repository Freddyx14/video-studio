import {C, F, stage, g, text, line, card, brackets, scanlines, fit, measure, up, span, glide, leave} from '../../kit.js';
import {sc, typer, fade} from './_local.js';

// An ID readout: a reticle locks onto a wireframe head while a scan line passes over it, then a leader opens the record
// panel: the name is typed, a segmented trace draws and the role types in mono (a long role takes two lines); an
// optional folio shows as an id tag. Props: name, role, x, y (top), field (paper|ink|wine|stone|blush), folio.
export const meta = {duration: 4, live: true};
export const defaults = {name: 'Alex Rivera', role: 'makes things move', x: 70, y: 1262, field: 'paper', folio: ''};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = Math.max(70, props.x ?? 70), y = props.y ?? 1262, name = sc(props.name), limit = y > 940 ? 945 : 1010, av = 150, gap = 22, padL = 34;
  const inner = limit - x - av - gap - 2 * padL, ro = {font: F.mono, weight: 500, track: .04}, rs = 28;
  let role = [up(props.role ?? '')].filter(Boolean);
  if (role.length && measure(role[0], rs, ro) > inner) { const ws = role[0].split(/\s+/); let k = 1; while (k < ws.length - 1 && measure(ws.slice(0, k + 1).join(' '), rs, ro) <= inner) k++; role = [ws.slice(0, k).join(' '), ws.slice(k).join(' ')]; }
  const ns = fit(name, inner, 70), tag = props.folio ? up(props.folio) : '';
  const w = Math.min(limit - x - av - gap, Math.max(measure(name, ns), ...role.map(r => measure(r, rs, ro)), 320) + 2 * padL + 10), h = Math.max(av, 130 + role.length * 38), px = x + av + gap;
  const id = card(st, st.root, {x, y, w: av, h, chrome: false}), cx = x + av / 2, cy = y + h / 2;
  const art = id.body.append('g').attr('fill', 'none').attr('stroke', C.umber).attr('stroke-width', 3);
  art.append('circle').attr('cx', cx).attr('cy', cy - 20).attr('r', 27); art.append('path').attr('d', `M${cx - 48} ${cy + 50}q4 -38 48 -38t48 38`);
  scanlines(id.body, {x, y, w: av, h, opacity: .09});
  const scan = id.body.append('rect').attr('x', x + 6).attr('width', av - 12).attr('height', 4).attr('fill', C.crimson), ret = brackets(id.body, 0, 0, 10, 10, {len: 20, width: 4});
  const leader = g(st).append('rect').attr('x', x + av).attr('y', cy - 3).attr('height', 6).attr('fill', C.crimson);
  const cd = card(st, st.root, {x: px, y, w, h, field: props.field ?? 'paper', chrome: false}), f = cd.f;
  const nm = line(st, cd.body, name, px + padL, y + 74, ns, {color: f.fg, accent: f.accent});
  const dash = cd.body.append('path').attr('stroke', f.accent).attr('stroke-width', 7).attr('stroke-dasharray', '16 6').attr('fill', 'none');
  const rl = role.map((r, i) => typer(cd.body, px + padL, y + 130 + i * 38, r, {size: rs, color: f.fg, track: .04}));
  const tg = tag ? g(st) : null, tw = measure(tag, 26, ro) + 36;
  if (tg) { tg.append('rect').attr('x', px + w - tw).attr('y', y - 52).attr('width', tw).attr('height', 40).attr('fill', C.night).attr('stroke', C.crimson).attr('stroke-width', 2); text(tg, px + w - tw / 2, y - 23, tag, {...ro, size: 26, color: C.crimson, anchor: 'middle'}); }
  const life = props.life ?? meta.duration, out = life - .3;
  return {seek(t) {
    const b = leave(t, life, .3), k = glide(span(t, .15, .4)), s = (1 - k) * 36;
    id.set({a: span(t, 0, .3), b}); ret.set(cx - 56 - s, cy - 62 - s, 112 + 2 * s, 124 + 2 * s);
    scan.attr('y', y + 10 + (h - 24) * Math.abs(((t * .8) % 2) - 1)).attr('opacity', .8);
    leader.attr('width', gap * glide(span(t, .25, .15))).attr('opacity', b > 0 ? 0 : 1);
    cd.set({a: span(t, .3, .35), b}); nm.set(span(t, .48, .45), 0);
    dash.attr('d', `M${px + padL} ${y + 94}h${((w - 2 * padL) * glide(span(t, .6, .5))).toFixed(1)}`);
    rl.forEach((r, i) => r.seek(t, .8 + i * .25, null, 40)); tg?.attr('opacity', fade(t, 1.1, out));
  }};
}
