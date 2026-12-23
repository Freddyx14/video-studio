import {C, F, span, mix, POP, RISE, MAIN, ease, capH, twoToneInk} from '../../kit.js';
import {band, pill, coin, stroke, setLine, sp, GROT, GW, PANEL, PANEL2, PANEL3} from './_story2.js';

// "Content is the ad for a business": a phone shows a video (thumbnail with a play glyph). On `flipAt` the phone flips
// and the same post becomes an advert (SHOP button + price tag); an arrow runs to a small storefront (awning, door,
// "BUSINESS" sign) and a coin travels along it into the shop. A merlot "CONTENT = AD" caption lands with the flip.
// Props: begin (s, delay), flipAt (s), price (illustrative, "$29"), labels {business, caption}, x, y (centre), scale.
export const meta = {duration: 3.4, live: true};
export const defaults = {begin: .15, flipAt: 1.15, price: '$29', labels: {business: 'BUSINESS', caption: 'CONTENT = AD'}, x: 540, y: 410, scale: 1};

const txt = (parent, x, y, str, size, color, anchor = 'middle') => parent.append('text').attr('x', x).attr('y', y + capH(size, GROT) / 2).attr('text-anchor', anchor).attr('fill', color).style('font', `${GW} ${size}px ${F.grot}`).text(str);

export function mount(el, props = defaults) {
  const p = {...defaults, ...props, labels: {...defaults.labels, ...(props.labels ?? {})}}, life = props.life ?? null, {root, place} = band(el, p, life);
  const ink = twoToneInk(), px = -300, py = -12, pw = 176, ph = 296, sx = 235, sy = 0;

  // ---- phone (flips)
  const phoneOuter = root.append('g'), phone = phoneOuter.append('g');
  phone.append('rect').attr('x', -pw / 2).attr('y', -ph / 2).attr('width', pw).attr('height', ph).attr('rx', 30).attr('fill', PANEL);
  phone.append('rect').attr('x', -pw / 2 + 1.5).attr('y', -ph / 2 + 1.5).attr('width', pw - 3).attr('height', ph - 3).attr('rx', 29).attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .8).attr('stroke-width', 4);
  const sw = pw - 26, sh = ph - 40;
  phone.append('rect').attr('x', -sw / 2).attr('y', -sh / 2 + 4).attr('width', sw).attr('height', sh).attr('rx', 18).attr('fill', PANEL2);
  const vid = phone.append('g'), ad = phone.append('g');
  // video state: thumbnail, play, progress bar
  vid.append('rect').attr('x', -sw / 2).attr('y', -sh / 2 + 4).attr('width', sw).attr('height', sh).attr('rx', 18).attr('fill', PANEL3);
  vid.append('circle').attr('cy', -12).attr('r', 42).attr('fill', C.cream).attr('fill-opacity', .16);
  vid.append('path').attr('d', 'M-14,-38 L28,-12 L-14,14 Z').attr('fill', C.cream).attr('stroke', C.cream).attr('stroke-width', 8).attr('stroke-linejoin', 'round');
  vid.append('rect').attr('x', -sw / 2 + 18).attr('y', sh / 2 - 34).attr('width', sw - 36).attr('height', 8).attr('rx', 4).attr('fill', C.cream).attr('fill-opacity', .3);
  const prog = vid.append('rect').attr('x', -sw / 2 + 18).attr('y', sh / 2 - 34).attr('height', 8).attr('rx', 4).attr('fill', C.cream);
  // advert state: small thumbnail on top, price tag, SHOP button
  ad.append('rect').attr('x', -sw / 2 + 10).attr('y', -sh / 2 + 14).attr('width', sw - 20).attr('height', 96).attr('rx', 12).attr('fill', PANEL3);
  ad.append('path').attr('d', 'M-9,-22 L17,-7 L-9,8 Z').attr('transform', 'translate(0 -40) scale(1)').attr('fill', C.cream).attr('stroke', C.cream).attr('stroke-width', 5).attr('stroke-linejoin', 'round').attr('transform', 'translate(0 -26)');
  const tg = ad.append('g').attr('transform', 'translate(0 36)');
  tg.append('path').attr('d', 'M-52,-24 H34 L58,0 L34,24 H-52 Q-60,24 -60,16 V-16 Q-60,-24 -52,-24 Z').attr('fill', C.cream);
  tg.append('circle').attr('cx', 38).attr('r', 5).attr('fill', PANEL2);
  txt(tg, -12, 1, String(p.price), 36, C.ink);
  const sb = ad.append('g').attr('transform', 'translate(0 96)');
  sb.append('rect').attr('x', -62).attr('y', -26).attr('width', 124).attr('height', 52).attr('rx', 26).attr('fill', C.cream);
  txt(sb, 0, 1, 'TIENDA', 34, C.ink);

  // ---- arrow
  const ax0 = -190, ax1 = 52, ay = -12;
  const arrow = stroke(root, 14, ink), head = root.append('path').attr('d', 'M0,-22 L34,0 L0,22 Z').attr('fill', ink).attr('stroke', ink).attr('stroke-width', 6).attr('stroke-linejoin', 'round');
  // ---- storefront (anchored at its bottom centre)
  const shop = root.append('g'), W = 270, bodyTop = -44, bottom = 112;
  const sg = shop.append('g');
  sg.append('rect').attr('x', -W / 2).attr('y', bodyTop).attr('width', W).attr('height', bottom - bodyTop).attr('rx', 8).attr('fill', PANEL);
  sg.append('rect').attr('x', -W / 2 + 1.5).attr('y', bodyTop + 1.5).attr('width', W - 3).attr('height', bottom - bodyTop - 3).attr('rx', 7).attr('fill', 'none').attr('stroke', C.cream).attr('stroke-opacity', .7).attr('stroke-width', 3);
  sg.append('rect').attr('x', -W / 2 + 22).attr('y', bodyTop + 24).attr('width', 98).attr('height', 62).attr('rx', 6).attr('fill', PANEL3).attr('stroke', C.cream).attr('stroke-width', 3);
  sg.append('rect').attr('x', 34).attr('y', bodyTop + 22).attr('width', 74).attr('height', bottom - bodyTop - 22).attr('rx', 6).attr('fill', PANEL2).attr('stroke', C.cream).attr('stroke-width', 3);
  sg.append('circle').attr('cx', 46).attr('cy', 52).attr('r', 5).attr('fill', C.cream);
  const door = sg.append('rect').attr('x', 36).attr('y', bodyTop + 24).attr('width', 70).attr('height', bottom - bodyTop - 24).attr('fill', C.deep).attr('opacity', 0);
  // awning: 6 stripes with scalloped edge
  const n = 6, aw = W + 24, ay0 = -92, ah = 46;
  for (let i = 0; i < n; i++) {
    const x0 = -aw / 2 + i * aw / n, x1 = x0 + aw / n, xm = (x0 + x1) / 2;
    sg.append('path').attr('d', `M${x0},${ay0} H${x1} V${ay0 + ah} Q${xm},${ay0 + ah + 22} ${x0},${ay0 + ah} Z`).attr('fill', i % 2 ? PANEL3 : C.cream).attr('stroke', C.ink).attr('stroke-width', 2);
  }
  // sign board
  const sign = pill(sg, String(p.labels.business), {size: 34, pad: 22}); sign.g.attr('transform', `translate(0 ${ay0 - 36})`);

  // ---- coin travelling along the arrow into the shop
  const flyer = root.append('g'); coin(flyer, 22);
  // ---- caption
  const cap = pill(root, String(p.labels.caption), {size: 38, pad: 28}).g;

  return {seek(t) {
    place(t);
    const b = p.begin, F0 = p.flipAt;
    // phone pops in, progress bar plays, flips at flipAt
    const pin = Math.max(0, POP(sp(t, b, 9)));
    const fq = MAIN(sp(t, F0, 11)), flipX = Math.abs(Math.cos(Math.PI * fq)), showAd = fq > .5;
    const bump = 1 + .05 * Math.sin(Math.PI * sp(t, F0 + .3, 8));
    phoneOuter.attr('transform', `translate(${px} ${py})`);
    phone.attr('transform', `scale(${(Math.max(.001, flipX) * pin * bump).toFixed(3)} ${(pin * bump).toFixed(3)})`);
    vid.attr('opacity', showAd ? 0 : 1); ad.attr('opacity', showAd ? 1 : 0);
    prog.attr('width', Math.max(0, (sw - 36) * (.12 + .5 * span(t, b + .2, F0 - b - .1))).toFixed(1));
    // arrow draws
    const aq = MAIN(sp(t, F0 + .4, 10)), xe = mix(ax0, ax1, aq);
    setLine(arrow, ax0, ay, xe, ay).attr('opacity', aq > .01 ? 1 : 0);
    head.attr('transform', `translate(${(xe - 2).toFixed(1)} ${ay})`).attr('opacity', aq > .01 ? 1 : 0);
    // shop pops
    const sq = Math.max(0, POP(sp(t, F0 + .5, 9))), hit = 1 + .05 * Math.sin(Math.PI * sp(t, F0 + 1.05, 7));
    shop.attr('transform', `translate(${sx} ${bottom}) scale(${(sq * hit).toFixed(3)}) translate(0 ${-bottom})`).attr('opacity', sq > .01 ? 1 : 0);
    // coin flies from the phone to the door
    const fl = MAIN(sp(t, F0 + .7, 14)), fx = mix(px + 50, sx + 70, fl), fy = mix(py + 90, 60, fl) - 50 * Math.sin(Math.PI * fl);
    flyer.attr('transform', `translate(${fx.toFixed(1)} ${fy.toFixed(1)}) scale(${(fl > 0 && fl < 1 ? 1 - .3 * fl : 0).toFixed(3)})`).attr('opacity', fl > 0 && fl < 1 ? 1 : 0);
    // caption
    const cq = Math.max(0, POP(sp(t, F0 + .15, 8)));
    cap.attr('transform', `translate(${0} ${172}) scale(${cq.toFixed(3)})`).attr('opacity', cq > .01 ? 1 : 0);
  }};
}
