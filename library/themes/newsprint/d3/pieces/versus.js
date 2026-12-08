import {card, fade, grow, sway, enter, count, num, say, rect, dot, path, pill, ticketPath, rule, rubber, fit, span, C, F} from './_card.js';

// Two tickets slammed down side by side, tilted towards each other, each with a huge figure counting up above its
// tear line and a progress pill to scale on the stub. The winner (the larger unless `winner` says) is the red ticket
// and gets a rubber stamp; the other stays white and is struck through with the red marker. A round "vs" sticker
// sits between them. Built to be read as a punchline in under a second (0 against 12).
// Props: title, unit, a {label, value, suffix, prefix}, b {...}, winner ('a' | 'b' | null), badge (the stamp's word,
// '' for none), bars (false hides the pills; they hide themselves when the two suffixes differ), note, index, field, clear.
export const meta = {duration: 3.5};
export const defaults = {title: 'Edits made *by hand*', unit: 'Illustrative · this reel', note: 'Illustrative data', index: '10', field: 'paper', clear: false, winner: null, badge: 'Winner',
  a: {label: 'By hand', value: 0, suffix: ''}, b: {label: 'With the tool', value: 12, suffix: ''}};

export function mount(el, props = defaults) {
  const pg = card(el, props), {ink, body: g, st} = pg, sides = [props.a, props.b], val = d => parseFloat(String(d.value).replace(/,/g, '')) || 0, max = Math.max(val(props.a), val(props.b)) || 1;
  const win = props.winner === 'a' ? 0 : props.winner === 'b' ? 1 : val(props.b) >= val(props.a) ? 1 : 0, bars = props.bars !== false && (props.a.suffix ?? '') === (props.b.suffix ?? '');
  const w = (pg.w - 34) / 2, Y = pg.y0 + 34, H = pg.y1 - Y - 14, ny = H - 196, full = d => `${d.prefix ?? ''}${d.value}${d.suffix ?? ''}`;
  const size = Math.min(240, ...sides.map(d => fit(full(d), w - 60, 240, {font: F.grot, weight: 900, track: -.04})));
  const cols = sides.map((d, i) => {
    const x = pg.x0 + i * (w + 34), hot = i === win, fg = hot ? C.card : C.ink, t = g.append('g'), cx = x + w / 2, base = Y + 100 + (ny - 100) / 2 + size * .34;
    path(t, ticketPath(x, Y, w, H, {r: 30, n: 22, ny}), {fill: hot ? ink.hot : C.card}).attr('filter', st.url('lift'));
    path(t, `M${x + 34} ${Y + ny}H${x + w - 34}`, {stroke: fg, width: 4, dash: '4 14', opacity: .55});
    say(t, cx, Y + 84, d.label, w - 52, {size: 40, anchor: 'middle', color: fg});
    const big = num(t, cx, base, '', {size, anchor: 'middle', color: fg, track: -.04});
    const bar = bars ? pill(t, x + 34, Y + ny + 34, w - 68, 30, {color: hot ? C.card : C.ink, track: hot ? C.wine : C.stone}) : null;
    for (let k = 0, bx = x + 40; bx < x + w - 48; k++) { const bw = 3 + (k * 7 % 4) * 2.5; rect(t, bx, Y + H - 46, bw, 26, fg, 0, .6); bx += bw + 5; }
    const strike = !hot ? rule(t, x + 54, base - size * .18, x + w - 54, base - size * .54, {width: 11, color: ink.hot}) : null;
    return {d, hot, t, big, bar, strike, cx, base};
  });
  const vs = g.append('g'); dot(vs, 500, Y + 6, 46, C.ink).attr('stroke', C.paper).attr('stroke-width', 6); num(vs, 500, Y + 19, 'vs', {size: 38, anchor: 'middle', color: C.paper});
  const sy = Y + ny + (bars ? 108 : 70), sz = Math.min(50, w * .12), holder = g.append('g');
  const stamp = props.badge ? rubber(holder, cols[win].cx, sy, props.badge, {size: sz, color: C.ink, rot: -6}) : null;
  const plate = stamp ? holder.insert('rect', () => stamp.g.node()).attr('x', cols[win].cx - stamp.w / 2 - 9).attr('y', sy - stamp.h / 2 - 9).attr('width', stamp.w + 18).attr('height', stamp.h + 18).attr('rx', 14).attr('fill', C.paper).attr('transform', `rotate(-6 ${cols[win].cx} ${sy})`) : null;
  return {seek(t) {
    pg.seek(t);
    cols.forEach((c, i) => {
      const at = pg.T - .04 + i * .14, q = grow(t, at + .1, .55);
      enter(c.t, t, at, c.cx, Y + H / 2, {tilt: 14, dx: i ? 260 : -260, dy: 60, rest: (i ? 1.8 : -1.8) + sway(t, i, 2) * .6, seed: i});
      c.big.text(`${c.d.prefix ?? ''}${count(c.d.value, q)}${c.d.suffix ?? ''}`);
      c.bar?.set(val(c.d) / max * grow(t, at + .2, .6));
      c.strike?.draw(grow(t, pg.T + .9, .25));
    });
    enter(vs, t, pg.T + .26, 500, Y + 6, {tilt: 90, dy: 0, from: .1, rest: sway(t, 5, 2.8) * 6});
    const s = pg.T + 1.05;
    stamp?.set(span(t, s, .24)); plate?.attr('opacity', fade(t, s + .14, .08));
  }};
}
