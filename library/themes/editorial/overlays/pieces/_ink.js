import {C, F, clamp, ease, hash, text} from '../../kit.js';

// Shared brush for the draw-mark-* pieces: a stroke is an OUTLINE (variable width, ink-like round ends), never a constant-width line.
// Editorial: one flat colour per mark, no glow, shadow or gradient.
export const TAU = Math.PI * 2;
export const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

/** pen pace: eased, with a very small deterministic hesitation, still monotonic and exactly 0 / 1 at the ends */
export const pace = (q, seed = 0) => { q = clamp(q); return clamp(smooth(q) + .018 * Math.sin(q * TAU * (2.5 + seed % 2) + seed) * Math.sin(Math.PI * q)); };

/** smooth deterministic noise in -1..1 along u */
export const noise = (u, seed = 0, f = 1) => (Math.sin(u * 7 * f + hash(1, seed) * TAU) * .6 + Math.sin(u * 17 * f + hash(2, seed) * TAU) * .4);

/** uniform Catmull-Rom through control points */
export function spline(P, per = 16) {
  const out = [], n = P.length;
  for (let i = 0; i < n - 1; i++) {
    const a = P[Math.max(i - 1, 0)], b = P[i], c = P[i + 1], d = P[Math.min(i + 2, n - 1)];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t, f = (p0, p1, p2, p3) => .5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
      out.push({x: f(a.x, b.x, c.x, d.x), y: f(a.y, b.y, c.y, d.y)});
    }
  }
  out.push({...P[n - 1]});
  return out;
}

/** n points evenly spaced by arc length */
export function resample(pts, n = 120) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const tot = L[L.length - 1] || 1, out = []; let j = 1;
  for (let i = 0; i < n; i++) {
    const s = tot * i / (n - 1); while (j < L.length - 1 && L[j] < s) j++;
    const q = (s - L[j - 1]) / ((L[j] - L[j - 1]) || 1), a = pts[j - 1], b = pts[j];
    out.push({x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q});
  }
  out.len = tot; return out;
}

/** shift every point sideways by a slow deterministic wobble (hand drift) */
export function wobble(pts, seed, amp = 4, f = 1) {
  const n = pts.length;
  return pts.map((p, i) => {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, n - 1)], tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1, o = noise(i / (n - 1), seed, f) * amp;
    return {x: p.x - ty / l * o, y: p.y + tx / l * o};
  });
}

/** outline polygon of the stroke from u 0..q. wfn(u) = full width at u. off shifts the centre line sideways as a fraction of the width. */
export function ribbon(pts, wfn, q, off = 0) {
  const n = pts.length; q = clamp(q); if (q <= 0.002) return '';
  const m = Math.min(n - 1, Math.floor(q * (n - 1))), P = pts.slice(0, m + 1), fr = q * (n - 1) - m;
  if (fr > 0 && m < n - 1) P.push({x: pts[m].x + (pts[m + 1].x - pts[m].x) * fr, y: pts[m].y + (pts[m + 1].y - pts[m].y) * fr});
  if (P.length < 2) return '';
  const k = P.length, Lp = [], Rp = [], W = [];
  for (let i = 0; i < k; i++) {
    const a = P[Math.max(i - 1, 0)], b = P[Math.min(i + 1, k - 1)], tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l;
    const u = i === k - 1 ? q : i / (n - 1), w = Math.max(.25, wfn(u)), cx = P[i].x + nx * off * w, cy = P[i].y + ny * off * w;
    Lp.push([cx + nx * w / 2, cy + ny * w / 2]); Rp.push([cx - nx * w / 2, cy - ny * w / 2]); W.push(w);
  }
  const f = v => v.map(c => c.toFixed(1)).join(' '), r0 = (W[0] / 2).toFixed(1), r1 = (W[k - 1] / 2).toFixed(1);
  let d = 'M' + f(Lp[0]); for (let i = 1; i < k; i++) d += 'L' + f(Lp[i]);
  d += `A${r1} ${r1} 0 0 0 ${f(Rp[k - 1])}`; for (let i = k - 2; i >= 0; i--) d += 'L' + f(Rp[i]);
  return d + `A${r0} ${r0} 0 0 0 ${f(Lp[0])}Z`;
}

/** one flat-colour ink stroke (a printed pen mark: no glow, no shadow, no gradient). .set(pts, wfn, q) */
export function pen(parent, st, {color = C.surface, k = .62} = {}) {
  const g = parent.append('g'), body = g.append('path').attr('fill', color);
  return {g, set(pts, wfn, q) { body.attr('d', ribbon(pts, u => wfn(u) * k, q)); return this; }};
}

/** a proof-reader note: hairline leader from (x0, y0) toward the label at (x, y), then a mono label. .set(q 0..1) */
export function note(parent, {x, y, x0, y0, str, color = C.surface, anchor = 'start', size = 26}) {
  const g = parent.append('g'), ln = g.append('line').attr('stroke', color).attr('stroke-width', 1.5).attr('stroke-linecap', 'round').attr('x1', x0).attr('y1', y0);
  const tx = text(g, x, y, str, {font: F.mono, size, weight: 500, track: .06, anchor, color});
  return {g, set(q) { q = clamp(q); const l = ease(clamp(q * 2)); ln.attr('x2', (x0 + (x - x0) * l).toFixed(1)).attr('y2', (y0 + (y - size * .35 - y0) * l).toFixed(1)).attr('opacity', q > 0 ? .85 : 0);
    tx.attr('opacity', clamp(q * 2 - 1).toFixed(3)); }};
}

/** ink-like width profile: blob at the start, pressure swell, tapered tail. */
export const inkW = ({w0 = 3, w1 = 14, peak = .35, tail = 2, blob = 4, seed = 0, wob = .1} = {}) => u => {
  const rise = Math.sin(Math.PI / 2 * clamp(u / peak)), fall = clamp((u - peak) / (1 - peak)), base = w0 + (w1 - w0) * rise - (w1 - tail) * Math.pow(fall, 1.6);
  return Math.max(tail * .8, (base + blob * Math.exp(-Math.pow(u / .03, 2))) * (1 + wob * noise(u, seed, 1.3)));
};

/** shared stage: a group centred at (cx, cy), scaled; returns {st, g, settle(t, t0, t1)} */
export function setup(el, props, stage, defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, root = st.root.append('g');
  return {st, p, root, place(t) {
    const x = clamp((t - p.settleAt) / .4), s = 1 + .02 * Math.sin(Math.PI * x) * (1 - x) * 1.6;
    root.attr('transform', `translate(${p.cx} ${p.cy}) scale(${(p.scale * s).toFixed(4)})`);
    const out = clamp((t - (p.dur - .22)) / .22); root.attr('opacity', (1 - out * out).toFixed(3));
  }};
}
