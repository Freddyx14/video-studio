import {C, F, stage, text, span, clamp, ease, RISE, POP, MAIN} from '../../kit.js';
import {rr, xf, burst, ring, twinkle} from './_dense.js';

// "but most creators don't know this": a sheet of cream paper tilted a hair, its three lines of text covered one after another by ink redaction bars that
// slide across (on "most", "creators", "don't"), then a gold "THIS" tag stamps down beside the last bar on "this" (ring + rays): the part they don't know.
// One thing at a time, 0.22 s apart. Times are seconds from the overlay start.
export const meta = {duration: 1.4, live: true};
export const defaults = {dur: 1.4, t: {sheet: 0, bar1: .12, bar2: .36, bar3: .6, tag: 1.0}};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, T = {...defaults.t, ...(props.t ?? {})};
  const root = st.root.append('g').attr('filter', st.url('lift')), sheet = root.append('g'), W = 700, H = 262;
  rr(sheet, -W / 2, -H / 2, W, H, 38, C.surface); rr(sheet, -W / 2 + 10, -H / 2 + 10, W - 20, H - 20, 30, 'none', {stroke: C.line, sw: 2, so: .5});
  const rows = [[-62, 540], [0, 590], [62, 430]].map(([y, w], i) => { const g = sheet.append('g'); rr(g, -W / 2 + 60, y - 12, w, 24, 12, C.muted, {op: .55}); rr(g, -W / 2 + 60 + w * .12, y - 12, 6, 24, 3, C.surface);
    const bar = rr(g, -W / 2 + 54, y - 22, 1, 44, 12, C.ink); return {bar, w: w + 12}; });
  const tag = root.append('g'); rr(tag, -92, -40, 184, 80, 26, C.accent); rr(tag, -85, -33, 170, 66, 20, 'none', {stroke: C.clay, sw: 2, so: .8}); text(tag, 0, 14, 'THIS', {font: F.grot, weight: 900, size: 44, color: C.ink, anchor: 'middle'});
  const rg = ring(root, C.accent, 5), bu = burst(root, 12, C.glow, 5), sp = twinkle(root, C.glow);
  return {seek(t) {
    const out = ease(span(t, p.dur - .3, .3)), sq = RISE(span(t, T.sheet, .4));
    sheet.attr('opacity', (clamp(sq * 2) * (1 - out)).toFixed(3)); xf(sheet, 540, 392 + (1 - sq) * -90 - out * 70, .94 + .06 * sq, -2);
    rows.forEach((r, i) => r.bar.attr('width', (r.w * MAIN(span(t, [T.bar1, T.bar2, T.bar3][i], .38))).toFixed(1)));
    const k = POP(span(t, T.tag, .36), 1.9); tag.attr('opacity', (clamp(k * 3) * (1 - out)).toFixed(3)); xf(tag, 790, 440 + (1 - k) * -70, .6 + .4 * k, 6);
    rg.set(span(t, T.tag + .1, .6), 790, 440, 40, 150); bu.set(span(t, T.tag + .12, .5), 790, 440, 90, 170); sp.set((t * .8) % 1, 250, 310, 1.1, 10);
  }};
}
