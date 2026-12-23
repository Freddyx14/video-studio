import {C, F, stage, g, text, fit, measure, span, ease, POP, leave} from '../../kit.js';
import {sc, labelW, surf, box, spring} from './_local.js';

// A phone notification below the face: a banner drops in with a red app icon (the name's initial) and a live badge,
// the name in heavy grotesque, the role in mono (two lines when long) and a timer bar running along the bottom.
// Props: name, role, x, y (top of the banner), field (paper|ink|wine|stone|blush), folio (a small tag at the right).
export const meta = {duration: 4, live: true};
export const defaults = {name: 'Alex Rivera', role: 'Makes things move', x: 70, y: 1230, field: 'paper', folio: ''};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = Math.max(70, props.x ?? 70), y = props.y ?? 1230, isz = 104, padL = 24 + isz + 28, padR = 40, right = y + 200 > 1160 ? 945 : 1010, maxW = right - x, inner = maxW - padL - padR;
  const name = sc(props.name).replace(/\*/g, ''), no = {font: F.grot, weight: 800, track: -.015}, tag = String(props.folio || 'ahora'), tagW = labelW(tag, 24) + 24;
  const ro = {font: F.mono, weight: 500, track: .06}; let role = String(props.role ?? ''); if (role && labelW(role, 26) > inner) { const ws = role.split(/\s+/); let k = 1; while (k < ws.length - 1 && labelW(ws.slice(0, k + 1).join(' '), 26) <= inner) k++; role = `${ws.slice(0, k).join(' ')}\n${ws.slice(k).join(' ')}`; }
  const rl = role ? role.split('\n') : [], ns = Math.min(60, fit(name || ' ', inner - tagW, 60, no)), w = Math.min(maxW, Math.max(measure(name, ns, no) + tagW + 20, ...rl.map(s => labelW(s, 26)), 360) + padL + padR), h = rl.length > 1 ? 206 : 170;
  const f = surf(props.field ?? 'paper'), b = g(st);
  box(b, x, y, w, h, {fill: f.bg, r: 42, shadow: st.url('lift')});
  const iy = y + (h - isz) / 2 - 6; box(b, x + 24, iy, isz, isz, {fill: f.name === 'wine' ? C.night : C.crimson, r: 28});
  text(b, x + 24 + isz / 2, iy + isz * .72, name.slice(0, 1).toUpperCase(), {font: F.grot, weight: 900, size: isz * .62, color: C.card, anchor: 'middle'});
  const badge = b.append('circle').attr('cx', x + 24 + isz - 4).attr('cy', iy + 4).attr('r', 15).attr('fill', f.name === 'ink' ? C.card : C.ink).attr('stroke', f.bg).attr('stroke-width', 5);
  text(b, x + padL, y + 72, name, {...no, size: ns, color: f.fg});
  text(b, x + w - padR, y + 62, tag, {...ro, size: 24, color: f.sub, anchor: 'end'});
  const rn = rl.map((s, i) => text(b, x + padL, y + 118 + i * 36, s.toUpperCase(), {...ro, size: 26, color: f.fg}));
  box(b, x + padL, y + h - 30, w - padL - padR, 10, {fill: f.fg, r: 5, opacity: .14}); const bar = box(b, x + padL, y + h - 30, 0, 10, {fill: f.accent, r: 5});
  const life = props.life ?? meta.duration, inSpring = spring(b, {cx: x + w / 2, cy: y + h / 2, at: 0, dy: -150, from: .65, rot: -7, tilt: -.8, bob: 3});
  return {seek(t) {
    inSpring(t, leave(t, life, .3) > 0 ? life - .3 : null);
    bar.attr('width', (w - padL - padR) * Math.min(1, Math.max(0, t - .4) / Math.max(.5, life - .7)));
    badge.attr('r', 15 * POP(span(t, .45, .4)) * (1 + .18 * Math.max(0, Math.sin(t * 5))));
    rn.forEach((n, i) => { const q = span(t, .3 + i * .1, .4); n.attr('opacity', Math.min(1, q * 4)).attr('transform', `translate(${((1 - POP(q)) * 80).toFixed(1)} 0)`); });
  }};
}
