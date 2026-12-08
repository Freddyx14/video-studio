import {F, stage, picture, text, brackets, fit, loadImages, mix, span, glide, smooth, typed} from '../../kit.js';
import {panel, mono, box, shape, flick, blink, clean, fitMono} from './_hud.js';

// A sequencer: the shots sit as clips on a track with a running playhead; the current shot opens on a monitor below
// with a REC lamp, its number and title, switching at each `steps` time behind a bright scan line; a code comment note
// types beside it and flips to [ APPLIED ]. Props: title, kicker, shots [{title}], images, steps [{shot, at}],
// note {text, at, seconds, done}, x, y (top), w, big (monitor width), field.
export const meta = {duration: 5, live: true};
export const defaults = {title: 'storyboard.seq', kicker: 'review', shots: [{title: 'Hook'}, {title: 'Proof'}, {title: 'Demo'}, {title: 'Turn'}, {title: 'Payoff'}, {title: 'Ask'}], images: [],
  steps: [{shot: 0, at: .5}, {shot: 1, at: 1.3}, {shot: 2, at: 1.8}, {shot: 3, at: 2.3}], note: {text: 'tighter here', at: 2.7, seconds: .6, done: 'applied'}, x: 70, y: 470, w: 940, big: 340, field: 'paper'};

export async function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), x = props.x ?? 70, y = props.y ?? 470, w = props.w ?? 940, pd = 32, shots = props.shots ?? [], n = Math.max(1, shots.length), gap = 8;
  const tw = (w - pd * 2 - gap * (n - 1)) / n, th = tw * .9, bw = props.big ?? 340, bh = Math.min(bw * 1.4, 1470 - y - 132 - tw * .9 - 110), top = 132, by0 = y + top + th + 76, h = by0 - y + bh + 34;
  const [small, large] = await Promise.all([loadImages((props.images ?? []).slice(0, n), 220, 200), loadImages((props.images ?? []).slice(0, n), 440, 616)]);
  const p = panel(st, {x, y, w, h, field: props.field, title: clean(props.title), tag: props.kicker}), f = p.f, tints = ['wall', 'ink', 'shade', 'plaid'];
  for (let i = 0; i <= 40; i++) box(p.body, x + pd + i * (w - pd * 2 - 2) / 40, y + 88, 2, i % 5 ? 10 : 22, {fill: f.line});
  const cells = shots.map((s, i) => { const cx = x + pd + i * (tw + gap), cy = y + top, g = p.body.append('g'); picture(st, g, {x: cx, y: cy, w: tw, h: th, image: small[i] ?? null, tint: tints[i % 4], border: false, seed: i}); const edge = box(g, cx, cy, tw, th, {stroke: f.line});
    return {cx, cy, g, edge, no: mono(p.body, cx + tw / 2, cy + th + 34, String(i + 1).padStart(2, '0'), {size: 24, color: f.sub, anchor: 'middle'})}; });
  const head = p.body.append('g'); box(head, -2, y + 88, 4, th + top - 76, {fill: f.accent}); shape(head, `M-12 ${y + 76}H12L0 ${y + 92}Z`, {fill: f.accent});
  const mx = x + pd, bigs = shots.map((s, i) => picture(st, p.body, {x: mx, y: by0, w: bw, h: bh, image: large[i] ?? null, tint: tints[i % 4], border: false, seed: i + 2}).set({opacity: 0}));
  box(p.body, mx, by0, bw, bh, {stroke: f.line}); brackets(p.body, mx, by0, bw, bh, {gap: 8, color: f.accent});
  const sweep = box(p.body, mx, by0, bw, 6, {fill: f.accent});
  const rec = mono(p.body, mx + 18, by0 + 38, '● REC', {size: 24, color: f.accent, weight: 700}), tc = mono(p.body, mx + bw - 16, by0 + bh - 20, '', {size: 24, color: f.fg, anchor: 'end'});
  const ix = mx + bw + 42, room = x + w - pd - ix, num = mono(p.body, ix, by0 + 34, '', {size: 28, color: f.sub}), nm = text(p.body, ix, by0 + 122, '', {font: F.grot, weight: 800, size: 72, color: f.fg});
  const rule = box(p.body, ix, by0 + 152, 0, 4, {fill: f.accent});
  const note = props.note, ny = by0 + bh - 168, nbox = note ? box(p.body, ix, ny, room, 168, {stroke: f.line}) : null;
  const nl = note ? mono(p.body, ix + 22, ny + 52, '', {size: 26, color: f.sub, weight: 700}) : null, ns = note ? Math.max(24, fitMono(`// ${note.text}`, room - 56, 38)) : 0, ntx = note ? mono(p.body, ix + 22, ny + 118, '', {size: ns, color: f.fg}) : null;
  const steps = (props.steps ?? []).slice().sort((a, b) => a.at - b.at), life = props.life ?? meta.duration;
  return {seek(t) {
    p.seek(t, life);
    cells.forEach((c, i) => { const a = flick(t, .2 + i * .06); c.g.attr('opacity', a); c.no.attr('opacity', a); });
    let k = -1; steps.forEach((s, i) => { if (t >= s.at) k = i; });
    const cur = k < 0 ? null : steps[k], prev = k > 0 ? steps[k - 1] : null, q = cur ? span(t, cur.at, .28) : 0, open = glide(q);
    bigs.forEach((b, i) => { const isCur = cur && i === cur.shot, isPrev = prev && i === prev.shot && !isCur && q < 1; b.set({opacity: isCur ? 1 : isPrev ? 1 : 0, y: isPrev ? by0 + bh * open : by0, h: isCur && !(prev?.shot === i) ? Math.max(1, bh * open) : isPrev ? Math.max(1, bh * (1 - open)) : bh}); });
    sweep.attr('y', by0 + (bh - 6) * open).attr('opacity', cur && q < 1 ? 1 : 0); rec.attr('opacity', cur ? blink(t, 1.2) : 0); tc.text(cur ? `00:${String(Math.floor(t)).padStart(2, '0')}:${String(Math.floor(t * 30) % 30).padStart(2, '0')}` : '');
    cells.forEach((c, i) => { const on = cur?.shot === i; c.edge.attr('stroke', on ? f.accent : f.line).attr('stroke-width', on ? 5 : 2); c.no.attr('fill', on ? f.accent : f.sub); });
    let hx = x + pd; if (cur) { const next = steps[k + 1]?.at ?? cur.at + 1.4, inside = Math.min(1, Math.max(0, (t - cur.at) / Math.max(.1, next - cur.at))); hx = mix(prev ? cells[prev.shot].cx + tw : x + pd, cells[cur.shot].cx, smooth(span(t, cur.at, .24))) + tw * inside; }
    head.attr('transform', `translate(${hx.toFixed(1)} 0)`).attr('opacity', flick(t, .3));
    num.text(cur ? `shot ${String(cur.shot + 1).padStart(2, '0')}` : '> standby').attr('opacity', flick(t, .35));
    const title = cur ? clean(shots[cur.shot]?.title) : ''; nm.style('font', `800 ${fit(title || 'A', room, 72, {font: F.grot, weight: 800})}px ${F.grot}`).text(typed(title, q * 1.4)); rule.attr('width', room * open);
    if (note) { const a = note.at ?? 2.7, sec = note.seconds ?? .6, d = t >= a + sec + .25; nbox.attr('opacity', flick(t, a - .1)).attr('stroke', d ? f.accent : f.line); nl.text(d ? `[ ${clean(note.done ?? 'applied').toUpperCase()} ]` : '[ NOTE ]').attr('fill', d ? f.accent : f.sub).attr('opacity', flick(t, d ? a + sec + .25 : a - .05)); const nq = span(t, a, sec); ntx.text(nq > 0 ? `// ${typed(note.text, nq)}${nq < 1 ? '█' : ''}` : ''); }
  }};
}
