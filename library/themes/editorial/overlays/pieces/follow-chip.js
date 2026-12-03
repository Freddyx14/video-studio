import {C, F, stage, span, mix, clamp, FR, POP, MAIN, RISE, ease, leave, text, measure, fit} from '../../kit.js';
import {checkD} from './_panels.js';

// Follow chip: slides up into the lower third (avatar circle placeholder, a generic handle), then the button flips
// Follow -> Following about 0.3 s after it has arrived. Dark merlot chip, cream type (black-on-white is the CTA only).
// Props: handle (default '@yourname'), sub, x, y (centre), w, at, flipAfter (s after arrival), followText, followingText.
export const meta = {duration: 3.2, live: true};
export const defaults = {handle: '@yourname', sub: 'Short tips, every week', x: 540, y: 1150, w: 780, begin: .2, flipAfter: .3, followText: 'Follow', followingText: 'Following'};

const ellipsize = (str, size, max) => { let s = String(str); while (s.length > 3 && measure(s, size, {font: F.sans, weight: 700}) > max) s = s.slice(0, -2).replace(/\s+$/, '') + '…'; return s; };
export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, life = props.life ?? null, W = p.w, H = 140, L = -W / 2, bw = 270, bh = 78;
  const root = st.root.append('g').attr('opacity', 0);
  root.append('rect').attr('x', L).attr('y', -H / 2).attr('width', W).attr('height', H).attr('rx', H / 2).attr('fill', C.ink).attr('fill-opacity', .97);
  root.append('rect').attr('x', L + 1.5).attr('y', -H / 2 + 1.5).attr('width', W - 3).attr('height', H - 3).attr('rx', H / 2).attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .15).attr('stroke-width', 3);
  const ax = L + 70;
  root.append('circle').attr('cx', ax).attr('r', 48).attr('fill', C.umber).attr('stroke', C.cream).attr('stroke-opacity', .3).attr('stroke-width', 3);
  text(root, ax, 15, (p.handle.replace(/^@/, '')[0] ?? 'y'), {font: F.italic, size: 52, anchor: 'middle', color: C.cream});
  const tx = L + 140, avail = W - 140 - bw - 56, hs = Math.max(30, Math.min(40, fit(p.handle, avail, 40, {font: F.sans, weight: 700}))), hn = ellipsize(p.handle, hs, avail), ss = Math.min(26, fit(p.sub, avail, 26, {font: F.sans, weight: 500}));
  text(root, tx, -4, hn, {font: F.sans, weight: 700, size: hs, color: C.cream});
  text(root, tx, 34, p.sub, {font: F.sans, weight: 500, size: ss, color: C.muted});
  const btn = root.append('g').attr('transform', `translate(${W / 2 - bw / 2 - 30} 0)`), bi = btn.append('g');
  const bgR = bi.append('rect').attr('x', -bw / 2).attr('y', -bh / 2).attr('width', bw).attr('height', bh).attr('rx', bh / 2);
  const t1 = text(bi, 0, 12, p.followText, {font: F.sans, weight: 700, size: 34, anchor: 'middle', color: C.ink});
  const ck = bi.append('path').attr('d', checkD(26)).attr('fill', 'none').attr('stroke-width', 5).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
  const fs = Math.min(32, 32 * (bw - 100) / Math.max(bw - 100, measure(p.followingText, 32, {font: F.sans, weight: 700})));
  const t2 = text(bi, 22, 11, p.followingText, {font: F.sans, weight: 700, size: fs, anchor: 'middle', color: C.cream});
  const flipAt = p.begin + FR(5) + p.flipAfter;
  return {seek(t) {
    const q = RISE(span(t, p.begin, FR(5))), out = ease(leave(t, life, .25));
    root.attr('opacity', (span(t, p.begin, FR(3)) * (1 - out)).toFixed(3)).attr('transform', `translate(${p.x} ${(p.y + (1 - q) * 110 + out * 50).toFixed(1)})`);
    const f = span(t, flipAt - FR(2), FR(4)), on = f >= .5, sx = Math.max(.02, Math.abs(1 - 2 * f));
    bi.attr('transform', `scale(${sx.toFixed(3)} 1)`);
    bgR.attr('fill', on ? 'none' : C.cream).attr('stroke', C.cream).attr('stroke-opacity', on ? .7 : 0).attr('stroke-width', 3);
    t1.attr('opacity', on ? 0 : 1); t2.attr('opacity', on ? 1 : 0);
    ck.attr('opacity', on ? 1 : 0).attr('stroke', C.cream).attr('transform', `translate(${-bw / 2 + 62} 2)`);
  }};
}
