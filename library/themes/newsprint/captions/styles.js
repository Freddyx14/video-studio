// Newsprint ("signal press") caption styles. See /library/_shared/captions.js for the engine.
// Each style is a pure function of (phrase, time). Captions are physical objects: app chips, tags, stamps and tickers in
// a heavy grotesque, ONE signal red, and the emphasised word in a red italic serif. Everything arrives with an elastic
// overshoot and a tilt that wobbles out. Words marked in a storyboard's "emphasis" take the italic; level 2 (a word
// alone) is larger.
import {esc, bare, clamp, activeIndex} from '/library/_shared/captions.js';

const PAPER = '#EFEDE8', CARD = '#FFFFFF', INK = '#16110F', NIGHT = '#0E0E10', RED = '#E3262E', WINE = '#B01A22', BLUSH = '#F4B9B4';
const fx = x => Math.round(x * 1000) / 1000;
const ease = x => 1 - Math.pow(1 - clamp(x), 3);
/** Damped spring: past 1 by about 18%, then two small rebounds. */
const pop = x => { x = clamp(x); return x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-5.5 * x) * Math.cos(x * Math.PI * 3.3); };
const grot = '"Hanken Grotesk"', ital = '"Instrument Serif Italic"', mono = '"DM Mono"';
const shadow = '0 .18em .55em rgba(22,17,15,.3)';
/** Which way a phrase tilts: steady for the phrase, alternating between phrases. */
const side = p => Math.round(p.words[0].start * 10) % 2 ? 1 : -1;
/** The whole object springing in: scale, tilt and a small drop. */
const spring = (p, t, {len = .38, from = .6, tilt = 7, rest = .8} = {}) => {
  const q = (t - p.words[0].start) / len, e = pop(q), d = side(p);
  return `opacity:${fx(clamp(q * 6))};transform:translateY(${fx((1 - e) * .45)}em) rotate(${fx(d * (rest + (1 - e) * tilt))}deg) scale(${fx(from + (1 - from) * e)})`;
};
/** A word's own little jump when it is spoken. */
const kick = (w, t, size = .13) => `translateY(${fx(-size * Math.sin(Math.PI * clamp((t - w.start) / .22)))}em)`;

/** A phrase on a rounded app card: the spoken word sits on a bright block that jumps, words to come wait dimmed. */
const chip = (id, name, description, {fg, bg, block, blockFg, key, dim}) => ({
  id, name, font: 'Hanken Grotesk', description, group: {maxWords: 3, maxChars: 17},
  css: `.cap-${id}{bottom:18%;font:800 5.8cqw/1.32 ${grot};color:${fg};letter-spacing:-.015em}
        .cap-${id}>span{display:inline-block;background:${bg};padding:.18em .34em .22em;border-radius:.55em;box-shadow:${shadow}}
        .cap-${id} i{font-style:normal;display:inline-block;padding:0 .14em;border-radius:.3em}
        .cap-${id} i.e{font:400 1.14em/1.05 ${ital};letter-spacing:0}
        .cap-${id}>span.solo{font-size:1.45em}`,
  render: (p, t) => {
    const active = activeIndex(p, t), solo = p.words.length === 1 && p.words[0].solo;
    const words = p.words.map((w, i) => { const on = i === active; return `<i class="${w.emph ? 'e' : ''}" style="color:${on ? blockFg : w.emph ? key : fg};background:${on ? block : 'transparent'};opacity:${i > active ? dim : 1};transform:${on ? `${kick(w, t)} rotate(${fx((1 - pop((t - w.start) / .3)) * -7)}deg)` : 'none'}">${esc(bare(w.text))}</i>`; }).join(' ');
    return `<span class="${solo ? 'solo' : ''}" style="${spring(p, t)}">${words}</span>`;
  },
});

export const styles = [
  chip('column', 'App chip', 'The theme default: a heavy grotesque on a dark rounded phone chip that springs in with a tilt. The spoken word jumps onto a signal-red block, words to come wait dimmed; emphasised words are red italic and a level-2 word stands alone, larger. Reads on any footage.', {fg: PAPER, bg: NIGHT, block: RED, blockFg: CARD, key: BLUSH, dim: .45}),
  chip('column-paper', 'App chip, white', 'The same on a white card with ink type, the spoken word on the red block: for dark backdrops and night footage.', {fg: INK, bg: CARD, block: RED, blockFg: CARD, key: RED, dim: .35}),
  chip('column-wine', 'App chip, signal', 'White type on a signal-red chip, the spoken word on a white block: one loud stretch, or over a white card.', {fg: CARD, bg: RED, block: CARD, blockFg: INK, key: CARD, dim: .55}),
  {
    id: 'rise', name: 'Tag pop', font: 'Hanken Grotesk', group: {maxWords: 3, maxChars: 15},
    description: 'Each word is its own white tag that pops into place as it is spoken, tilted one way then the other and wobbling out; the newest tag is dark, emphasised words are red tags in italic.',
    css: `.cap-rise{bottom:18%;font:800 6cqw/1.55 ${grot};letter-spacing:-.015em}
          .cap-rise i{font-style:normal;display:inline-block;padding:0 .3em .04em;margin:0 .04em;border-radius:.32em;box-shadow:${shadow}}
          .cap-rise i.e{font:400 1.16em/1.28 ${ital};letter-spacing:0}`,
    render: (p, t) => { const active = activeIndex(p, t); return p.words.map((w, i) => { const q = (t - w.start) / .38, e = pop(q), d = i % 2 ? 1 : -1; return `<i class="${w.emph ? 'e' : ''}" style="background:${w.emph ? RED : i === active ? NIGHT : CARD};color:${w.emph ? CARD : i === active ? PAPER : INK};opacity:${fx(clamp(q * 6))};transform:rotate(${fx(d * (1.6 + (1 - e) * 14))}deg) scale(${fx(.4 + .6 * e)})">${esc(bare(w.text))}</i>`; }).join(' '); },
  },
  {
    id: 'one-word', name: 'Stamp', font: 'Hanken Grotesk', group: {maxWords: 1, maxChars: 14},
    description: 'One huge word at a time, slammed down like a rubber stamp on a white slab; an emphasised word hits as a red stamp in italic. For a short stretch that should be read word by word.',
    css: `.cap-one-word{bottom:21%;font:900 9.5cqw/1.1 ${grot};text-transform:uppercase;letter-spacing:-.01em}
          .cap-one-word>span{display:inline-block;background:${CARD};color:${INK};padding:.04em .3em .08em;border-radius:.16em;border:.055em solid ${INK};box-shadow:${shadow}}
          .cap-one-word>span.e{font:400 1.18em/1.05 ${ital};text-transform:none;letter-spacing:0;background:${RED};color:${CARD};border-color:${CARD}}`,
    // A long word is set smaller, and the slam (a few degrees of tilt, 15% larger) stays inside the app's safe zone.
    render: (p, t) => { const w = p.words[0], q = (t - w.start) / .2, e = ease(q), wob = (1 - pop((t - w.start - .12) / .35)) * (t - w.start > .12 ? 1 : 0), fit = Math.min(1, 7 / Math.max(1, [...bare(w.text)].length)); return `<span class="${w.emph ? 'e' : ''}" style="font-size:${fx(fit)}em;opacity:${fx(clamp(q * 4))};transform:rotate(${fx(side(p) * (2 + (1 - e) * 4))}deg) scale(${fx(1 + (1 - e) * .15 - wob * .1)})">${esc(bare(w.text))}</span>`; },
  },
  {
    id: 'underline', name: 'Marker', font: 'Hanken Grotesk', group: {maxWords: 3, maxChars: 17},
    description: 'Ink grotesque on a warm paper note; a thick red marker stroke scrawls under the word being spoken. For white cards and bright walls.',
    css: `.cap-underline{bottom:18%;font:800 5.8cqw/1.34 ${grot};color:${INK};letter-spacing:-.015em}
          .cap-underline>span{display:inline-block;background:${PAPER};padding:.16em .46em .24em;border-radius:.2em;box-shadow:${shadow}}
          .cap-underline i{font-style:normal;display:inline-block;position:relative;padding:0 .04em}
          .cap-underline i.e{font:400 1.14em/1.05 ${ital};color:${RED};letter-spacing:0}
          .cap-underline b{position:absolute;left:-.04em;bottom:-.02em;height:.13em;border-radius:.1em;background:${RED};transform:rotate(-2.5deg);transform-origin:left}`,
    render: (p, t) => { const active = activeIndex(p, t); return `<span style="${spring(p, t, {tilt: -5, rest: -1})}">` + p.words.map((w, i) => { const on = i === active; return `<i class="${w.emph ? 'e' : ''}" style="opacity:${i > active ? .4 : 1};transform:${on ? kick(w, t, .09) : 'none'}">${esc(bare(w.text))}${on ? `<b style="width:${fx(108 * pop((t - w.start) / .4))}%"></b>` : ''}</i>`; }).join(' ') + '</span>'; },
  },
  {
    id: 'small-caps', name: 'Ticker', font: 'DM Mono', group: {maxWords: 4, maxChars: 20},
    description: 'A small mono ticker pill with a blinking red dot, the spoken word flipping onto a red block: a running caption under a busy graphic.',
    css: `.cap-small-caps{bottom:17%;font:500 4.1cqw/1.7 ${mono};color:${PAPER};text-transform:uppercase;letter-spacing:.04em}
          .cap-small-caps>span{display:inline-block;background:${NIGHT};padding:.22em .8em;border-radius:1.1em;box-shadow:${shadow}}
          .cap-small-caps u{display:inline-block;width:.55em;height:.55em;border-radius:50%;background:${RED};margin-right:.5em;text-decoration:none}
          .cap-small-caps i{font-style:normal;display:inline-block;padding:0 .16em;border-radius:.24em;line-height:1.35}`,
    render: (p, t) => { const active = activeIndex(p, t); return `<span style="${spring(p, t, {len: .32, from: .75, tilt: 3, rest: 0})}"><u style="opacity:${Math.floor(t * 3) % 2 ? 1 : .3}"></u>` + p.words.map((w, i) => { const on = i === active; return `<i style="background:${on ? RED : 'transparent'};color:${on ? CARD : w.emph ? BLUSH : PAPER};opacity:${i > active ? .45 : 1};transform:${on ? kick(w, t, .16) : 'none'}">${esc(bare(w.text))}</i>`; }).join(' ') + '</span>'; },
  },
];
