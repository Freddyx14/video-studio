import {C, F, stage, span, mix, clamp, FR, MAIN, RISE, POP, ease, leave, text, measure, fit, hash} from '../../kit.js';
import {sp, blurTo, setRect, panelBox, filmGlyph, playGlyph} from './_panels.js';

// "Born from a line" panels: a dark merlot panel (thin cream border at 15%) grows from a horizontal line, opens
// vertically, shows its contents, then folds back to a line that becomes the next panel. One overlay can chain several.
// variant: 'timeline' | 'counter' | 'dropzone' | 'clip'.
// Props: variant, x, y (centre), at, end, w, h, chain: [{variant, at, end, x, y, w, h, ...variant props}] (times in seconds from the start).
//   timeline: title, tracks [5 labels].   counter: from, to, labels [a, b], rollAt (s after the panel starts).
//   dropzone: file, hint, doneText, flyAt.   clip: label, value, sub.
export const meta = {duration: 5.8, live: true};
export const defaults = {variant: 'timeline', x: 540, y: 520, begin: .1, end: 4, w: null, h: null, chain: null,
  title: 'Timeline', tracks: ['V3', 'V2', 'V1', 'A1', 'A2'], from: '1:16', to: '0:54', labels: ['RAW TAKE', 'THIS EDIT'], rollAt: .7,
  file: 'raw-take.mp4', hint: 'Drop footage here', doneText: 'Footage added', flyAt: .35, label: 'RAW CLIP', value: '1:16', sub: 'of raw footage'};

const SIZES = {timeline: [900, 460], dropzone: [900, 440], clip: [900, 440], counter: [640, 320]};
const sans = (size, weight = 600) => ({font: F.sans, weight, size});

// ---- contents: each builder draws into `c` around (cx, cy) in a w x h panel and returns lt => void (lt = seconds since the panel began)
const BUILD = {
  timeline(c, cx, cy, w, h, p) {
    const L = cx - w / 2, T = cy - h / 2, rows = 5, x0 = L + 118, x1 = L + w - 40, top = T + 112, rh = (h - 112 - 34) / rows;
    text(c, L + 40, T + 70, p.title, {font: F.sans, weight: 600, size: 36, color: C.cream});
    const tc = text(c, L + w - 40, T + 68, '', {font: F.mono, weight: 500, size: 32, color: C.cream, anchor: 'end'}).attr('opacity', .7);
    const blocks = [];
    for (let r = 0; r < rows; r++) {
      text(c, L + 40, top + r * rh + rh * .66, p.tracks[r] ?? '', {font: F.mono, weight: 500, size: 24, color: C.cream, opacity: .45});
      c.append('rect').attr('x', x0).attr('y', top + r * rh + 4).attr('width', x1 - x0).attr('height', rh - 8).attr('rx', 4).attr('fill', C.cream).attr('fill-opacity', .06);
      let x = 0, k = 0;
      while (true) {
        const bw = .06 + hash(r * 31 + k, 7) * .13; if (x + bw > 1) break;
        const bx = x0 + x * (x1 - x0), bwp = bw * (x1 - x0), y = top + r * rh + 8, hh = rh - 16, node = c.append('g').attr('opacity', 0);
        if (r < 3) node.append('rect').attr('x', bx).attr('y', y).attr('width', bwp).attr('height', hh).attr('rx', 4).attr('fill', C.cream).attr('fill-opacity', r === 1 ? .85 : .5);
        else { let d = ''; for (let i = 3; i < bwp - 3; i += 7) { const bh = (4 + hash(i + k * 13 + r * 5, 3) * (hh - 6)) / 2; d += `M${bx + i},${y + hh / 2 - bh} v${bh * 2}`; }
          node.append('path').attr('d', d).attr('stroke', r === 3 ? C.cream : C.muted).attr('stroke-opacity', .8).attr('stroke-width', 3.5).attr('stroke-linecap', 'round'); }
        blocks.push({node, at: .32 + blocks.length * FR(1)}); x += bw + .012 + hash(r * 17 + k, 9) * .03; k++;
      }
    }
    const ph = c.append('rect').attr('width', 4).attr('fill', C.cream);
    return lt => {
      blocks.forEach(b => b.node.attr('opacity', span(lt, b.at, FR(2)).toFixed(2)));
      const q = clamp((lt - .45) / 1.2); setRect(ph, x0 + q * (x1 - x0) * .8, top - 14, 4, h - 112 - 6);
      tc.text(`00:00:${String(Math.floor(clamp(lt - .4) * 10)).padStart(2, '0')}:${String(Math.floor(lt * 30) % 30).padStart(2, '0')}`);
    };
  },

  counter(c, cx, cy, w, h, p) {
    const a = String(p.from), b = String(p.to), n = Math.max(a.length, b.length), A = a.padStart(n, ' '), B = b.padStart(n, ' ');
    const size = Math.min(160, h * .52, fit([a, b], w - 130, 160, {font: F.serif, weight: 500})), o = {font: F.serif, weight: 500};
    const cw = [...A].map((ch, i) => Math.max(measure(ch === ' ' ? '0' : ch, size, o), measure(B[i] === ' ' ? '0' : B[i], size, o)) + (/[:.,]/.test(ch) || /[:.,]/.test(B[i]) ? 0 : size * .03));
    const tot = cw.reduce((s, v) => s + v, 0), base = cy + size * .36, top = cy - size * .62, slot = size * 1.05;
    const lab = text(c, cx, cy - h / 2 + 58, '', {font: F.mono, weight: 500, size: 28, track: .2, anchor: 'middle', color: C.cream}).attr('opacity', .62);
    const cols = []; let x = cx - tot / 2;
    [...A].forEach((ch, i) => {
      const id = c.append('g'), cid = st_clip(c, x - 6, top, cw[i] + 12, slot * 1.12), rolls = A[i] !== B[i];
      id.attr('clip-path', `url(#${cid})`);
      const old = text(id, x + cw[i] / 2, base, ch, {...o, size, anchor: 'middle', color: C.cream}), nw = text(id, x + cw[i] / 2, base, B[i], {...o, size, anchor: 'middle', color: C.cream});
      cols.push({old, nw, rolls, i}); x += cw[i];
    });
    return lt => {
      const r0 = p.rollAt; lab.text((lt < r0 + .1 ? p.labels[0] : p.labels[1]).toUpperCase());
      cols.forEach(col => {
        const s = r0 + col.i * 3 / 30, q = col.rolls ? MAIN(span(lt, s, FR(6))) : 0, bl = Math.sin(q * Math.PI) * 5, dist = slot * .95;
        col.old.attr('transform', `translate(0 ${q * dist})`).attr('opacity', col.rolls ? 1 - clamp(q * 1.4 - .2) : 1);
        col.nw.attr('transform', `translate(0 ${-(1 - q) * dist})`).attr('opacity', col.rolls ? clamp(q * 1.4) : 0); blurTo(col.old, bl); blurTo(col.nw, bl);
      });
    };
  },

  dropzone(c, cx, cy, w, h, p) {
    const L = cx - w / 2, T = cy - h / 2, inset = 34, zx = L + inset, zy = T + inset, zw = w - inset * 2, zh = h - inset * 2;
    const fill = c.append('rect').attr('rx', 26).attr('fill', C.cream); setRect(fill, zx, zy, zw, zh);
    const dash = c.append('rect').attr('rx', 26).attr('fill', 'none').attr('stroke', C.cream).attr('stroke-width', 4).attr('stroke-dasharray', '16 14').attr('stroke-linecap', 'round'); setRect(dash, zx, zy, zw, zh);
    const ic = c.append('g').attr('transform', `translate(${cx} ${cy - 46})`);
    ic.append('path').attr('d', 'M0,28 V-34 M-26,-8 L0,-36 L26,-8').attr('fill', 'none').attr('stroke', C.cream).attr('stroke-width', 8).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
    ic.append('path').attr('d', 'M-46,12 V44 H46 V12').attr('fill', 'none').attr('stroke', C.cream).attr('stroke-width', 8).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
    const hint = text(c, cx, cy + h * .31, '', {font: F.sans, weight: 600, size: 38, anchor: 'middle', color: C.cream});
    // the file chip
    const cs = Math.min(42, 42 * (zw - 80) / Math.max(zw - 80, measure(p.file, 42, sans(42, 600)) + 150));
    const chipW = Math.min(zw - 60, measure(p.file, cs, sans(cs, 600)) + 150), chipH = 92, chip = c.append('g'), cfy = cy - 12;
    chip.append('rect').attr('x', -chipW / 2).attr('y', -chipH / 2).attr('width', chipW).attr('height', chipH).attr('rx', chipH / 2).attr('fill', C.cream);
    chip.append('circle').attr('cx', -chipW / 2 + 46).attr('r', 30).attr('fill', C.ink);
    filmGlyph(chip.append('g').attr('transform', `translate(${-chipW / 2 + 46} 0)`), 40, {color: C.cream});
    text(chip, -chipW / 2 + 92, cs * .35, p.file, {font: F.sans, weight: 600, size: cs, color: C.ink});
    return lt => {
      const f = p.flyAt, q = RISE(span(lt, f, FR(8))), land = POP(span(lt, f + FR(6), FR(5))), done = lt > f + FR(7);
      const dx = (1 - q) * 330, dy = (1 - q) * -190, rot = (1 - q) * 16, sc = lt < f + FR(6) ? mix(1.18, 1.0, q) : mix(1.06, 1, land);
      chip.attr('transform', `translate(${cx + dx} ${cfy + dy}) rotate(${rot}) scale(${sc})`).attr('opacity', span(lt, f, FR(2)));
      const hot = ease(span(lt, f + FR(6), FR(4)));
      dash.attr('stroke-opacity', mix(.32, .85, hot)); fill.attr('fill-opacity', mix(.04, .1, hot));
      hint.text(done ? p.doneText : p.hint).attr('opacity', mix(.8, .0, 0) * (done ? .9 : 1)).attr('transform', `translate(0 ${done ? 0 : 0})`);
      ic.attr('opacity', (1 - ease(span(lt, f - .05, .2))) * .75);
    };
  },

  clip(c, cx, cy, w, h, p) {
    const L = cx - w / 2, T = cy - h / 2, pad = 40, th = h - pad * 2, tw = th * 9 / 16, tx = L + pad, ty = T + pad;
    const gid = st_id(c), gr = c.append('defs').append('linearGradient').attr('id', gid).attr('x1', 0).attr('y1', 0).attr('x2', 1).attr('y2', 1);
    gr.append('stop').attr('offset', 0).attr('stop-color', C.wine); gr.append('stop').attr('offset', 1).attr('stop-color', C.deep);
    const th_g = c.append('g'); th_g.append('rect').attr('x', tx).attr('y', ty).attr('width', tw).attr('height', th).attr('rx', 18).attr('fill', `url(#${gid})`);
    th_g.append('rect').attr('x', tx + .75).attr('y', ty + .75).attr('width', tw - 1.5).attr('height', th - 1.5).attr('rx', 18).attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .4).attr('stroke-width', 2);
    th_g.append('circle').attr('cx', tx + tw / 2).attr('cy', ty + th * .46).attr('r', 44).attr('fill', C.cream).attr('fill-opacity', .88);
    playGlyph(th_g.append('g').attr('transform', `translate(${tx + tw / 2 + 4} ${ty + th * .46})`), 40, C.ink);
    th_g.append('rect').attr('x', tx + 22).attr('y', ty + th - 34).attr('width', tw - 44).attr('height', 6).attr('rx', 3).attr('fill', C.cream).attr('fill-opacity', .25);
    const prog = th_g.append('rect').attr('x', tx + 22).attr('y', ty + th - 34).attr('height', 6).attr('rx', 3).attr('fill', C.cream);
    const rx = tx + tw + 56, avail = L + w - rx - 40, vs = Math.min(190, fit(p.value, avail, 190, {font: F.serif, weight: 500})), ss = Math.min(60, fit(p.sub, avail, 60, {font: F.italic}));
    const lab = text(c, rx, cy - th * .4, String(p.label).toUpperCase(), {font: F.mono, weight: 500, size: 28, track: .2, color: C.cream, opacity: .62});
    const val = text(c, rx, cy + vs * .3, p.value, {font: F.serif, weight: 500, size: vs, color: C.cream});
    const sub = text(c, rx, cy + vs * .3 + ss * 1.3, p.sub, {font: F.italic, size: ss, color: C.cream});
    return lt => {
      th_g.attr('transform', `translate(0 ${(1 - RISE(span(lt, .3, FR(5)))) * 24})`).attr('opacity', span(lt, .3, FR(3)));
      setRect(prog, tx + 22, ty + th - 34, (tw - 44) * clamp((lt - .5) / 1.6), 6);
      [lab, val, sub].forEach((n, i) => { const q = RISE(span(lt, .4 + i * FR(2), FR(4))); n.attr('opacity', q.toFixed(3)).attr('transform', `translate(0 ${(1 - q) * 22})`); });
    };
  },
};
// tiny local helpers for ids and clips inside contents (contents have no stage handle, so they get one set by mount)
let CUR = null;
const st_id = () => CUR.uid('lg');
function st_clip(c, x, y, w, h) { const id = CUR.uid('cl'); setRect(CUR.defs.append('clipPath').attr('id', id).append('rect'), x, y, w, h); return id; }

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}); CUR = st;
  const p0 = {...defaults, ...props}, life = props.life ?? null;
  let items = (p0.chain?.length ? p0.chain : [{variant: p0.variant, at: p0.begin, end: p0.end}]).map(x => ({...x}));
  items.forEach((it, i) => { it.at = it.at ?? (i ? items[i - 1].end + FR(2) : p0.begin); it.end = it.end ?? it.at + 1.5; });
  if (life) { const last = items[items.length - 1]; last.end = Math.min(last.end, life - FR(6.5)); }
  const segs = items.map(it => {
    const v = SIZES[it.variant] ? it.variant : 'timeline', [dw, dh] = SIZES[v], q = {...defaults, ...p0, ...it, variant: v};
    const W = q.w ?? dw, H = q.h ?? dh, cx = q.x ?? 540, cy = q.y ?? 520, pb = panelBox(st, st.root);
    CUR = st; const draw = BUILD[v](pb.content, cx, cy, W, H, q);
    return {it, W, H, cx, cy, pb, draw};
  });
  return {seek(t) {
    for (const s of segs) {
      const {at, end} = s.it, a1 = MAIN(span(t, at, FR(4))), a2 = MAIN(span(t, at + FR(4.5), FR(5))), a3 = MAIN(span(t, end, FR(3))), a4 = MAIN(span(t, end + FR(3.5), FR(3)));
      const show = t >= at && t < end + FR(7.2), w = s.W * a1 * (1 - a4), h = mix(4, s.H, a2 * (1 - a3));
      const open = s.pb.set(s.cx, s.cy, w, h, show);
      if (open) s.draw(Math.max(0, t - at));
    }
  }};
}
