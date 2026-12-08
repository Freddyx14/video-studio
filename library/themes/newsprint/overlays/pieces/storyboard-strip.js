import {C, F, stage, line, measure, fit, wrap, picture, rubber, tape, typed, pad, loadImages, span, leave, clamp, POP} from '../../kit.js';
import {pop, wob, mono, grot, grotFit, box, pill, blink, strip} from './_np.js';

// The storyboard, shot by shot: a row of numbered progress tabs, and for each step a new taped print is thrown onto the
// pile with its giant red number and title; a pink sticky note slaps on, types its fix and gets an APPLIED stamp.
// Props: title, kicker, shots [{title}], images, steps [{shot, at}], note {text, at, seconds, done}, x, y (top), w, big (width of the print), field.
export const meta = {duration: 5, live: true};
export const defaults = {title: 'The *storyboard*', kicker: 'for approval', shots: [{title: 'Hook'}, {title: 'Proof'}, {title: 'Demo'}, {title: 'Turn'}, {title: 'Payoff'}, {title: 'Ask'}], images: [],
  steps: [{shot: 0, at: .4}, {shot: 1, at: 1.2}, {shot: 2, at: 1.8}, {shot: 3, at: 2.3}], note: {text: 'Tighter here', at: 2.7, seconds: .6, done: 'Applied'}, x: 70, y: 460, w: 875, big: 360, field: 'paper'};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 70, y = props.y ?? 460, w = props.w ?? 875, shots = props.shots ?? [], n = Math.max(1, shots.length), dark = ['ink', 'wine', 'maroon'].includes(props.field);
  const bw = props.big ?? 360, bh = bw * 1.42, by0 = y + 214;
  const imgs = await loadImages((props.images ?? []).slice(0, n), 440, Math.round(440 * 1.42));
  const ts = fit(props.title ?? '', w - 340, 68), tw = measure(props.title ?? '', ts) + 60, head = st.root.append('g');
  box(st, head, x, y, tw, ts * 1.45, {fill: dark ? C.night : C.card, r: 22}); const ttl = line(st, head, props.title ?? '', x + 30, y + ts * 1.02, ts, {color: dark ? C.paper : C.ink, accent: dark ? C.blush : C.crimson});
  const kk = props.kicker ? pill(st, st.root, x + w, y + 22, strip(props.kicker).toLowerCase(), {size: 28, anchor: 'end', dot: true}) : null;
  const gap = 10, cw = (w - gap * (n - 1)) / n, tabs = shots.map((s, i) => { const g = st.root.append('g'), cx = x + i * (cw + gap), cy = y + 122; const r = box(st, g, cx, cy, cw, 56, {r: 28}); const tx = mono(g, cx + cw / 2, cy + 38, pad(i + 1), {size: 28, weight: 700, anchor: 'middle'}); return {g, r, tx, cx: cx + cw / 2, cy: cy + 28}; });
  const prints = shots.map((s, i) => { const g = st.root.append('g'), px = x + 20, py = by0 + 26; box(st, g, px - 16, py - 16, bw + 32, bh + 32, {r: 10});
    picture(st, g, {x: px, y: py, w: bw, h: bh, image: imgs[i] ?? null, tint: ['wall', 'plaid', 'skin', 'shade', 'wine', 'hair'][i % 6], border: false}); tape(g, px + bw / 2, py - 14, {w: 170, h: 42, rot: i % 2 ? 5 : -5, opacity: .92}); return {g, cx: px + bw / 2, cy: py + bh / 2}; });
  const ix = x + bw + 80, iw = x + w - ix;
  const info = shots.map((s, i) => { const g = st.root.append('g'), nm = strip(s.title ?? ''); box(st, g, ix, by0 + 20, iw, 290, {fill: C.night, r: 40});
    grot(g, ix + 34, by0 + 186, pad(i + 1), {size: 170, weight: 900, color: C.crimson}); grot(g, ix + 36, by0 + 270, nm, {size: grotFit(nm, iw - 70, 68, 900), weight: 900, color: C.paper}); return {g, cx: ix + iw / 2, cy: by0 + 165}; });
  const note = props.note, ny = by0 + 346, nh = 220; let ng = null, nl = [], stamp = null, rowsTxt = [];
  if (note) { ng = st.root.append('g'); box(st, ng, ix + 6, ny, iw - 12, nh, {fill: C.blush, r: 8}); tape(ng, ix + iw / 2, ny, {w: 130, h: 36, rot: -4, color: C.fog, opacity: .9}); mono(ng, ix + 36, ny + 58, '// note', {size: 26, weight: 700, color: C.wine});
    const ns = 52; rowsTxt = wrap(strip(note.text), ns, iw - 80, {font: F.grot, weight: 800}).slice(0, 2); nl = rowsTxt.map((r, k) => grot(ng, ix + 36, ny + 118 + k * ns * 1.1, '', {size: Math.min(ns, grotFit(r, iw - 72, ns))})); stamp = rubber(st.root, ix + iw / 2, ny + nh + 14, note.done ?? 'applied', {size: 48}); }
  const steps = (props.steps ?? []).slice().sort((a, b) => a.at - b.at), life = props.life ?? meta.duration;
  return {seek(t) {
    const o = leave(t, life, .28); pop(head, x + tw / 2, y + 50, span(t, 0, .45), {out: o, dx: -300, rot: -8, tilt: -1.4}); ttl.set(span(t, .1, .45));
    if (kk) { pop(kk.g, kk.cx, kk.cy, span(t, .2, .45), {out: o, side: 1, rot: 14, tilt: 2.5}); kk.dot.attr('opacity', blink(t)); }
    let k = -1; steps.forEach((s, i) => { if (t >= s.at) k = i; });
    const cur = k < 0 ? null : steps[k];
    tabs.forEach((c, i) => { const on = cur && i === cur.shot, seen = steps.slice(0, k + 1).some(s => s.shot === i);
      pop(c.g, c.cx, c.cy, span(t, .12 + i * .05, .4), {out: o, from: .2, dy: 40, scale: on ? 1 + .16 * POP(span(t, cur.at, .4)) : 1}); c.r.attr('fill', on ? C.crimson : seen ? C.night : C.card); c.tx.attr('fill', on || seen ? C.card : C.ink); });
    prints.forEach(p => p.g.attr('opacity', 0)); info.forEach(p => p.g.attr('opacity', 0));
    steps.slice(0, k + 1).forEach((s, i) => { const p = prints[s.shot]; if (!p) return; p.g.raise(); pop(p.g, p.cx, p.cy, span(t, s.at, .45), {out: o, from: 1.15, rot: 24, dx: 520, dy: -40, tilt: (i % 2 ? 3.5 : -3.5) + (i === k ? wob(t, i, .5) : 0)}); });
    if (cur && info[cur.shot]) pop(info[cur.shot].g, info[cur.shot].cx, info[cur.shot].cy, span(t, cur.at + .08, .42), {out: o, side: 1, from: .6, rot: -10, dy: 50, tilt: 1 + wob(t, 2, .5)});
    if (note) { const a = note.at ?? 2.7, len = note.seconds ?? .6; ng.raise(); stamp.g.raise();
      pop(ng, ix + iw / 2, ny + nh / 2, span(t, a - .2, .45), {out: o, side: 1, from: 1.6, rot: 18, dy: -40, tilt: -3 + wob(t, 4, .7)});
      const s = typed(rowsTxt.join('\n'), span(t, a, len)).split('\n'); nl.forEach((l, i) => l.text(s[i] ?? ''));
      stamp.set(span(t, a + len + .22, .22)); if (o > 0) stamp.g.attr('opacity', .96 * (1 - clamp(o * 2))); }
  }};
}
