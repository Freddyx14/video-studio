import {C, stage, span, mix, clamp, FR, POP, ease, leave, text, fit, measure} from '../../kit.js';
import {BG, GROT, SCENES, DEFAULTS, circ, rr, place} from './_story3.js';

// One of the five ways to make money as a mini-scene on a merlot panel with a number badge and a label.
// variant: coaching (two chat bubbles trading messages, "1:1") | product (document + download arrow + price tag) |
//   consulting (calendar slot + phone call) | community (ring of members, counter, lock/key "PAID") | app (phone, list rows, tap).
// Props: variant, number, label (default per variant), begin (s delay; never `at`), x, y (panel centre), w, h, price (product), count (community members), life.
export const meta = {duration: 3.4, live: true};
export const defaults = {variant: 'coaching', number: null, label: null, begin: .15, x: 540, y: 415, w: 900, h: 364, price: '$29', count: 240};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, life = props.life ?? null;
  const variant = SCENES[p.variant] ? p.variant : 'coaching', d = DEFAULTS[variant], W = p.w, H = p.h;
  const number = p.number ?? d.number, label = String(p.label ?? d.label).toUpperCase();
  const root = st.root.append('g'), panel = root.append('g');
  rr(panel, -W / 2, -H / 2, W, H, 14, BG, {}); rr(panel, -W / 2 + .75, -H / 2 + .75, W - 1.5, H - 1.5, 14, null, {stroke: C.cream, sw: 1.5, so: .15});
  const badge = panel.append('g').attr('transform', `translate(${-W / 2 + 62} ${-H / 2 + 62})`);
  circ(badge, 0, 0, 40, C.cream); text(badge, 0, 17, String(number), {...GROT, size: 52, anchor: 'middle', color: BG});
  const size = Math.min(60, fit(label, W - 190, 60, GROT));
  const lab = text(panel, -W / 2 + 122, -H / 2 + 62 + size * .36, label, {...GROT, size, color: C.cream});
  const sceneH = H - 112, sceneW = (W - 60) / .9, scene = panel.append('g').attr('transform', `translate(0 ${(H / 2 - 134).toFixed(1)}) scale(.9)`);
  const s = SCENES[variant](scene, sceneW, sceneH, p);
  return {seek(t) {
    const u = t - p.begin, out = ease(leave(t, life, .2)), pq = POP(span(u, 0, FR(7)), 1.3), a = clamp(u / FR(2));
    root.attr('opacity', (a * (1 - out)).toFixed(3));
    place(root, p.x, p.y + out * 24, Math.max(0.001, pq) * mix(1, .94, out));
    const su = u - .12; s.seek(su);
  }};
}
