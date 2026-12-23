import {C, F, stage, unit, label, fx, span, snap, spring, up, typed, measure} from '../../kit.js';

// A comments sheet: the speaker's word types into the input, posts as a comment (it rises from the box), earns a heart that pops,
// and a reply lands under it. Card and contents are one unit. Props: word (typed), reply, name, y (card top).
export const meta = {duration: 4.6, live: true};
export const defaults = {word: 'CLAUDE', reply: 'sent you the pack', name: 'you', y: 1010};

export function mount(el, props = defaults) {
  const p = {...defaults, ...props}, st = stage(el, {mode: 'overlay'}), {W} = st, x = 90, w = W - 180, y = p.y, h = 440;
  const u = unit(st, st.root, {x, y, w, h, from: [0, 36]}), g = u.g, word = String(p.word);
  label(g, x + 44, y + 56, 'COMENTARIOS', {size: 24, track: .34, color: 'dim'});
  const cnt = label(g, x + w - 44, y + 56, '0', {size: 26, anchor: 'end', font: F.mono, weight: 700, track: .04, color: 'dim'});
  const cm = g.append('g'), cy = y + 150;
  cm.append('circle').attr('cx', x + 76).attr('cy', cy).attr('r', 32).attr('fill', C.graphite);
  cm.append('circle').attr('cx', x + 76).attr('cy', cy).attr('r', 32).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 3);
  label(cm, x + 134, cy - 12, up(p.name), {size: 20, track: .22, color: 'dim'});
  label(cm, x + 134, cy + 30, word, {size: 38, weight: 800, font: F.head, track: .02});
  const heart = cm.append('path').attr('d', 'M0 15 C-28 -4 -17 -28 0 -11 C17 -28 28 -4 0 15 Z').attr('fill', C.accent).attr('filter', fx('glow'));
  const rp = g.append('g'), ry = y + 270;
  rp.append('rect').attr('x', x + 134).attr('y', ry - 40).attr('width', 5).attr('height', 80).attr('rx', 2.5).attr('fill', C.accent);
  rp.append('circle').attr('cx', x + 190).attr('cy', ry).attr('r', 26).attr('fill', C.accent);
  label(rp, x + 236, ry - 8, 'RESPUESTA', {size: 18, track: .26, color: 'accent'});
  label(rp, x + 236, ry + 30, p.reply, {size: 32, weight: 700, font: F.head, track: .01});
  const iy = y + h - 106, ih = 76;
  g.append('rect').attr('x', x + 36).attr('y', iy).attr('width', w - 72).attr('height', ih).attr('rx', ih / 2).attr('fill', C.white).attr('fill-opacity', .08);
  const inTxt = label(g, x + 76, iy + 50, '', {size: 34, weight: 700, font: F.head, track: .02});
  const cur = g.append('rect').attr('width', 4).attr('height', 38).attr('y', iy + 19).attr('rx', 2).attr('fill', C.accent);
  const send = g.append('circle').attr('cx', x + w - 76).attr('cy', iy + ih / 2).attr('r', 26).attr('fill', C.accent);
  g.append('path').attr('d', `M${x + w - 88} ${iy + ih / 2} H${x + w - 64} M${x + w - 74} ${iy + ih / 2 - 10} L${x + w - 63} ${iy + ih / 2} L${x + w - 74} ${iy + ih / 2 + 10}`).attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 5).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  const life = props.life ?? meta.duration, out = Math.max(3.6, life - .5), TYPE = .8, POST = 2.1, HEART = 2.6, REPLY = 3.1;
  return {seek(t) {
    u.set(span(t, .1, .7), span(t, out, .4));
    const posted = t >= POST, q = span(t, TYPE, 1.0), shown = typed(word, q);
    inTxt.text(posted ? '' : shown);
    const tw = posted ? 0 : measure(shown, 34, {font: F.head, weight: 700, track: .02});
    cur.attr('x', x + 78 + tw).attr('opacity', !posted && t > .6 ? (Math.floor(t * 2.6) % 2 ? .25 : 1) : 0);
    send.attr('r', 26 * (1 + .12 * Math.sin(Math.PI * span(t, POST - .12, .24))));
    const a = snap(span(t, POST, .55));
    cm.attr('opacity', a > 0 ? Math.min(1, a * 3) : 0).attr('transform', `translate(0 ${((1 - a) * 220).toFixed(1)})`);
    const hs = spring(span(t, HEART, .5)); heart.attr('transform', `translate(${x + w - 80} ${cy}) scale(${Math.max(0, hs).toFixed(3)})`);
    const ra = snap(span(t, REPLY, .5)); rp.attr('opacity', Math.min(1, ra * 3)).attr('transform', `translate(0 ${((1 - ra) * 26).toFixed(1)})`);
    cnt.text(t >= REPLY ? '2' : posted ? '1' : '0');
  }};
}
