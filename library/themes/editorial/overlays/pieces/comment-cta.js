import {C, F, stage, span, mix, clamp, FR, POP, MAIN, RISE, ease, leave, text, measure, wrap} from '../../kit.js';
import {sp, heartD} from './_panels.js';

// The end sequence. A white pill grows (the comment card), a keyword types in, a reply row drops in below ("Sending it over"),
// a heart turns red; the comment rows fade out partway and the CTA chip (black on white, the ONE black-on-white element) stays to the end.
// Props: keyword (default EDIT), chipText (default 'Comment “<keyword>” and I’ll send you the walkthrough'), replyText, replyName, youName,
//   x (centre), y (centre of the chip), chipW, pillW, at (pill), chipAt, typeAt, replyAt, heartAt, fadeAt (s), cps (typing chars/s).
export const meta = {duration: 4.4, live: true};
export const defaults = {keyword: 'EDIT', chipText: null, replyText: 'Sending it over.', replyName: 'yourhandle', youName: 'you · now', x: 540, y: 330, chipW: 860, pillW: 900,
  begin: .2, chipAt: .4, typeAt: .75, replyAt: 1.6, heartAt: 2.1, fadeAt: 3, cps: 12};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, life = props.life ?? null, X = p.x, W0 = p.pillW;
  const chipText = p.chipText ?? `Comment “${p.keyword}” and I’ll send you the walkthrough`, cf = {font: F.sans, weight: 700};
  let cs = 50, lines = wrap(chipText, cs, p.chipW - 90, cf); while (lines.length > 3 && cs > 34) { cs -= 4; lines = wrap(chipText, cs, p.chipW - 90, cf); }
  const lh = cs * 1.22, chipH = lines.length * lh + 56, chipY = p.y, pillY = chipY + chipH / 2 + 44, pillH = 132, replyY = pillY + pillH + 22, replyH = 108, replyW = W0 - 80;
  // chip
  const chip = st.root.append('g').attr('opacity', 0);
  chip.append('rect').attr('x', -p.chipW / 2).attr('y', -chipH / 2).attr('width', p.chipW).attr('height', chipH).attr('rx', 26).attr('fill', C.white);
  lines.forEach((l, i) => text(chip, 0, -chipH / 2 + 28 + cs * .86 + i * lh, l, {...cf, size: cs, anchor: 'middle', color: C.black}));
  // pill
  const rows = st.root.append('g'), pill = rows.append('g'), pr = pill.append('rect').attr('fill', C.white).attr('rx', pillH / 2).attr('y', pillY).attr('height', pillH);
  const pc = pill.append('g').attr('opacity', 0), px = X - W0 / 2;
  pc.append('circle').attr('cx', px + 70).attr('cy', pillY + pillH / 2).attr('r', 34).attr('fill', C.muted);
  text(pc, px + 126, pillY + 48, p.youName, {font: F.mono, weight: 500, size: 25, color: C.muted});
  const kw = text(pc, px + 126, pillY + 106, '', {font: F.sans, weight: 700, size: 58, color: C.ink}), caret = pc.append('rect').attr('width', 5).attr('height', 52).attr('y', pillY + 58).attr('fill', C.ink);
  const heart = pc.append('g').attr('transform', `translate(${px + W0 - 76} ${pillY + pillH / 2})`), hp = heart.append('path').attr('d', heartD(66)).attr('stroke-width', 5).attr('stroke-linejoin', 'round');
  // reply
  const rep = rows.append('g').attr('opacity', 0), rx = X - replyW / 2;
  rep.append('rect').attr('x', rx).attr('y', replyY).attr('width', replyW).attr('height', replyH).attr('rx', replyH / 2).attr('fill', C.white);
  rep.append('circle').attr('cx', rx + 56).attr('cy', replyY + replyH / 2).attr('r', 30).attr('fill', C.ink);
  text(rep, rx + 56, replyY + replyH / 2 + 12, String(p.replyName).replace(/^@/, '').slice(0, 1) || 'y', {font: F.italic, size: 40, anchor: 'middle', color: C.cream});
  text(rep, rx + 106, replyY + 42, `${p.replyName} · now`, {font: F.mono, weight: 500, size: 23, color: C.muted});
  const rsz = Math.min(44, 44 * (replyW - 150) / Math.max(replyW - 150, measure(p.replyText, 44, cf)));
  text(rep, rx + 106, replyY + 90, p.replyText, {...cf, size: rsz, color: C.ink});
  const kwStr = String(p.keyword);
  return {seek(t) {
    const out = ease(leave(t, life, .25)), fade = 1 - ease(span(t, p.fadeAt, FR(3))), g = MAIN(span(t, p.begin, FR(6)));
    // chip pops
    const cp = POP(span(t, p.chipAt, FR(4)), 1.6);
    chip.attr('transform', `translate(${X} ${chipY + out * -30}) scale(${Math.max(0, cp).toFixed(3)})`).attr('opacity', (span(t, p.chipAt, FR(2)) * (1 - out)).toFixed(3));
    // pill grows, then holds its contents
    const w = mix(70, W0, g); pr.attr('x', X - w / 2).attr('width', w);
    pc.attr('opacity', clamp((g - .8) / .2).toFixed(2));
    rows.attr('opacity', (t >= p.begin ? fade * (1 - out) : 0).toFixed(3));
    const n = Math.floor(clamp((t - p.typeAt) * p.cps, 0, kwStr.length)), s = kwStr.slice(0, n); kw.text(s);
    caret.attr('x', px + 126 + measure(s, 58, cf) + 6).attr('opacity', n < kwStr.length && (n > 0 || Math.floor(t * 4) % 2 === 0) ? 1 : 0);
    const on = t >= p.heartAt, hs = on ? POP(span(t, p.heartAt, FR(4)), 2.4) : 1;
    hp.attr('fill', on ? C.red : 'none').attr('stroke', on ? C.red : C.muted); heart.attr('transform', `translate(${px + W0 - 76} ${pillY + pillH / 2}) scale(${Math.max(0, hs).toFixed(3)})`);
    const q = RISE(span(t, p.replyAt, FR(4)));
    rep.attr('opacity', (q * fade * (1 - out)).toFixed(3)).attr('transform', `translate(0 ${((1 - q) * -26).toFixed(1)})`);
  }};
}
