import {rig, pose, place, boil, taped, sheet, t, C, F, text, measure, sub, frame, px, personGlyph, scrap} from './_ov2.js';

// COMMENT + REPLY, collage OVERLAY (see-through, top band y 250-570): a white comment card with a pink avatar scrap and a mono handle (neutral default); the comment is TYPED
// letter by letter on the stepped clock with a blinking ink caret (default "edit"), then a tomato torn reply bubble tilts in under it with the keyword (default LINK).
// Props: comment, reply, handle, x (540), y (top 250), w (800), life, seed.
export const meta = {duration: 4.2, live: true};
export const defaults = {comment: 'edit', reply: 'LINK', handle: 'your handle', x: 540, y: 250, w: 800};

export function mount(el, props = defaults) {
  const {st, outF} = rig(el, props), seed = props.seed ?? 30, W = props.w ?? defaults.w, x = props.x ?? defaults.x, cm = String(props.comment ?? defaults.comment), rp = String(props.reply ?? defaults.reply);
  const hc = 130, RW = Math.max(340, measure(rp, 56, {font: F.head, weight: 900}) + 150), hr = 126, gap = 30, H = hc + gap + hr, y0 = (props.y ?? defaults.y);
  const root = st.root.append('g'), cc = root.append('g').attr('transform', `translate(0 ${px(-H / 2 + hc / 2)})`);
  const card = taped(st, cc, W, hc, {fill: C.card, seed, tapeFill: C.sun, tapeAt: W / 2 - 100, tapeRot: 7, tapeW: 110});
  const av = card.body.append('g').attr('transform', `translate(${px(-W / 2 + 74)} 0)`); scrap(st, av, 46, {fill: C.pink, seed: seed + 1, lift: 1, n: 9}); personGlyph(av, 46, C.card);
  text(card.body, -W / 2 + 140, -hc / 2 + 46, String(props.handle ?? defaults.handle), {font: F.mono, weight: 700, size: 26, color: C.umber});
  const cx = -W / 2 + 140, ty = hc / 2 - 24, typed = text(card.body, cx, ty, '', {font: F.sans, weight: 700, size: 46, color: C.ink}), caret = card.body.append('rect').attr('y', ty - 40).attr('width', 5).attr('height', 46).attr('fill', C.ink);
  const rr = root.append('g'); rr.append('path').attr('d', `M${-RW / 2 + 40} ${hr / 2 - 4} L${-RW / 2 + 22} ${hr / 2 + 22} L${-RW / 2 + 90} ${hr / 2 - 4}Z`).attr('fill', C.crimson);
  sheet(st, rr, RW, hr, {fill: C.crimson, torn: 'tblr', seed: seed + 3, lift: 2});
  text(rr, 0, -hr / 2 + 40, String(props.handle ?? defaults.handle), {font: F.mono, weight: 700, size: 24, color: C.card2, anchor: 'middle'});
  t(rr, 0, hr / 2 - 30, rp, {size: 56, color: C.card, anchor: 'middle'});
  const n = cm.length, tf0 = 8, rf = tf0 + n * 2 + 6;
  return {seek(t_) {
    const fr = frame(t_), p = pose(fr, 1, outF, {from: [0, -140], seed, wob: 3}), [bx, by, br] = boil(fr, seed);
    place(root, x + bx, y0 + H / 2 + by, -1 + br, p);
    const k = Math.max(0, Math.min(n, Math.floor((fr - tf0) / 2) + 1)); typed.text(fr < tf0 ? '' : cm.slice(0, k));
    const w = fr < tf0 ? 0 : measure(cm.slice(0, k), 46, {font: F.sans, weight: 700});
    caret.attr('x', cx + w + 6).attr('display', fr >= tf0 - 2 && fr < rf + 6 && Math.floor(fr / 3) % 2 === 0 ? null : 'none');
    sub(rr, fr, rf, W / 2 - RW / 2 - 40, H / 2 - hr / 2, 3, 1, 6);
  }};
}
