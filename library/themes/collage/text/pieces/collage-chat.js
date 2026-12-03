import {stage} from '../../kit.js';
import {C, sheet, put, spring, frame, FPS, fall, planWord, makeWord, seedOf, hash, tapeStrip} from './_fx.js';
import {grain} from './_collage.js';

// CHAT THREAD, collage CUTAWAY (full frame, hides the speaker): 3-4 torn paper speech bubbles down a kraft-grain table, alternating left (them,
// white paper) and right (me, tomato paper). Each pops in from its side with an elastic overshoot, 0.4 s apart, the text lands in
// ransom-note scraps, a tape strip holds the corner. Shaken off at `life`.
// Props: messages [{from: 'me'|'them', text}], life, seed.
export const meta = {duration: 4.2, live: true};
export const defaults = {messages: [{from: 'them', text: 'Did you see this?'}, {from: 'me', text: 'Not yet'}, {from: 'them', text: 'Look at it now'}, {from: 'me', text: 'Wow'}]};

const grow = a => Math.max(0, 1 - 1.25 * a.e);
function fitRows(str, seed, maxW, size0, minS, avoid) {
  const ws = String(str).split(/\s+/).filter(Boolean); let rows = [ws.join(' ')], plans = [planWord(rows[0], {seed, avoid})], size = Math.min(size0, maxW / plans[0].w100 * 100);
  if (size < minS && ws.length > 1) { const k = Math.ceil(ws.length / 2); rows = [ws.slice(0, k).join(' '), ws.slice(k).join(' ')]; plans = rows.map((r, i) => planWord(r, {seed: seed + i * 61, avoid})); size = Math.min(size0, ...plans.map(p => maxW / p.w100 * 100)); }
  return {rows, plans, size: Math.max(44, size)};
}
export function mount(el, props = defaults) {
  const st = stage(el, {field: 'paper'}), W = st.W, H = st.H, msgs = [].concat(props.messages ?? defaults.messages).slice(0, 4), seed = props.seed ?? seedOf(msgs.map(m => m.text).join()); grain(st);
  const items = msgs.map((m, i) => {
    const me = m.from === 'me', cm = fitRows(m.text, seed + i * 11, 650, 84, 58, me ? ['teal', 'deep'] : ['white']), n = cm.rows.length, h = 70 + n * 130, w = Math.min(860, Math.max(...cm.plans.map(p => p.w100 * cm.size / 100)) + 120);
    const g = st.root.append('g'), fill = me ? C.crimson : C.card;
    sheet(st, g, w, h, {fill, torn: 'tblr', seed: seed + i * 5, lift: 2});
    g.insert('path', ':first-child').attr('d', me ? `M${w / 2 - 90} ${h / 2 - 6}L${w / 2 + 6} ${h / 2 + 52}L${w / 2 - 20} ${h / 2 - 6}Z` : `M${-w / 2 + 90} ${h / 2 - 6}L${-w / 2 - 6} ${h / 2 + 52}L${-w / 2 + 20} ${h / 2 - 6}Z`).attr('fill', fill);
    const words = cm.plans.map((p, j) => makeWord(st, g, p, cm.size, {x: 0, y: (j - (n - 1) / 2) * 120, rot: (hash(j, seed + i) - .5) * 2, len: 5}));
    const tp = tapeStrip(st, g, me ? w / 2 - 40 : -w / 2 + 40, -h / 2 + 4, me ? 35 : -35, {w: 110, h: 32, fill: i % 2 ? C.sun : C.blush});
    return {g, words, tp, w, h, me, tilt: (hash(i, seed) - .5) * 5};
  });
  const gap = 56, total = items.reduce((s, b) => s + b.h, 0) + gap * (items.length - 1); let cy = H / 2 - total / 2; items.forEach(b => { b.cy = cy + b.h / 2; cy += b.h + gap; b.cx = b.me ? 1010 - 10 - b.w / 2 : 70 + 10 + b.w / 2; });
  const outF = props.life ? Math.round((props.life - .8) * FPS) : null;
  return {seek(t) {
    const fr = frame(t);
    items.forEach((b, i) => {
      const f0 = 1 + i * 5, a = spring(fr, f0, 6), ex = outF != null && fr > outF + i * 2 ? (fr - outF - i * 2) / FPS : 0, f = ex ? fall(ex, hash(i, seed + 9)) : {dx: 0, dy: 0, r: 0, op: 1}, dir = b.me ? 1 : -1;
      if (!a) { b.g.attr('display', 'none'); return; }
      put(b.g, b.cx + f.dx + dir * a.e * 380, b.cy + f.dy, b.tilt + dir * a.e * 6 + f.r, Math.max(.2, grow(a) * .9 + .1), f.op);
      b.words.forEach(w => w.seek(fr, f0 + 3, {step: 0, jit: 5})); b.tp.seek(fr, f0 + 4);
    });
  }};
}
