import {C, F, stage, unit, chip, label, mono, fx, hash, pad, up, span, snap, glide, clamp, settle} from '../../kit.js';

// A glass editing timeline sits under the speaker's chin: three tracks of rounded clips draw in, a glowing playhead sweeps them while a REC chip
// and a running timecode tick at the top. One unit (card, clips, playhead) springs in and eases out. Props: title, rec, tracks (1-4), seed.
export const meta = {duration: 4, live: true};
export const defaults = {title: 'AUTO-EDIT', rec: 'REC', tracks: 3, seed: 5};

export function mount(el, props = defaults) {
  const st = stage(el, {mode: 'overlay'}), p = {...defaults, ...props}, n = clamp(p.tracks, 1, 4);
  const x = 70, w = 940, h = 70 + n * 62 + 30, y = 1420 - h, ix = x + 40, iw = w - 80;
  const u = unit(st, st.root, {x, y, w, h, from: [0, 60]});
  label(u.g, ix, y + 52, up(p.title), {size: 28, weight: 800, font: F.head, track: .14, color: C.white});
  const tc = mono(u.g, x + w - 40, y + 52, '00:00:00', {size: 26, anchor: 'end', color: C.accent});
  const clips = [];
  for (let j = 0; j < n; j++) {
    const ry = y + 80 + j * 62; let cx = 0, i = 0;
    u.g.append('rect').attr('x', ix).attr('y', ry).attr('width', iw).attr('height', 48).attr('rx', 14).attr('fill', '#fff').attr('fill-opacity', .05);
    while (cx < .97) {
      const len = .1 + hash(i + j * 9, p.seed) * .2, gap = .018, l = Math.min(len, .985 - cx);
      if (l > .05) clips.push({r: u.g.append('rect').attr('y', ry + 4).attr('height', 40).attr('rx', 11).attr('fill', C.accent).attr('x', ix + cx * iw), x: ix + cx * iw, wd: l * iw, at: .5 + (cx + j * .15) * .9, o: .35 + hash(i, j + p.seed) * .55});
      cx += len + gap; i++;
    }
  }
  const head = u.g.append('g').attr('filter', fx('glow'));
  head.append('rect').attr('width', 6).attr('rx', 3).attr('y', y + 70).attr('height', h - 90).attr('x', -3).attr('fill', C.white);
  head.append('path').attr('d', 'M-11 0 H11 L0 15 Z').attr('transform', `translate(0 ${y + 62})`).attr('fill', C.white);
  const recChip = chip(st, st.root, p.rec, {x: 70, y: 276, size: 22, dot: 'signal', tone: 'white'});
  const recT = mono(st.root, 100 + 0, 0, '', {size: 1});
  recT.remove();
  const life = p.life ?? meta.duration, out = Math.max(2.4, life - .55);
  return {seek(t) {
    u.set(span(t, .05, .8), span(t, out, .45));
    clips.forEach(c => { const a = snap(span(t, c.at, .45)); c.r.attr('width', Math.max(0, c.wd * a)).attr('opacity', c.o * a); });
    const q = span(t, .9, out - .9), px = ix + iw * glide(q), s = Math.floor(t * 8);
    head.attr('transform', `translate(${px.toFixed(1)} 0)`).attr('opacity', glide(span(t, .8, .3)));
    tc.text(`00:${pad(Math.floor(t))}:${pad(s % 8 * 3)}`);
    recChip.set(span(t, .15, .5) * (1 - snap(span(t, out, .35))));
    recChip.g.attr('opacity', (t < out ? clamp(span(t, .15, .3)) * (.75 + .25 * Math.sin(t * 6)) : 0));
  }};
}
