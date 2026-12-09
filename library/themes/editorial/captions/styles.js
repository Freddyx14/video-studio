// Editorial caption styles. See /library/_shared/captions.js for the engine.
// Each style is a pure function of (phrase, time). The owner's recorded taste (style/profile.json) is the starting
// point: a small sentence-case serif on a tight box, the spoken word in the accent. Colours are the theme's, i.e. the
// footage's: aubergine ink, daylight paper, wine and blush. Words marked in a storyboard's "emphasis" are set in the
// italic; level 2 (a word alone) is larger. Nothing bounces: words clear from a soft fade or rise behind the baseline.
// Where a style sits: the engine centres the caption on its "bottom" line (.cap has translateY(50%)), so "bottom" is
// where the MIDDLE of the caption goes. Each style keeps its lower edge above y 1660 of 1920, where the app safe zone
// ends for captions (rise counts the word still under the baseline), and inside x 135-945, left of the app's buttons,
// so a storyboard with "captionPlacement": "fixed" shows it there. A long word in one-word is set smaller to fit.
// Each also starts below y 1470, as low as a graphic's words may reach (the text safe zone), so a caption does not run
// into a title card: big type stays on one line, two lines only in smaller type, and an entrance or an emphasised word
// grows inside that band (y 1470-1660).
import {esc, bare, clamp, activeIndex} from '/library/_shared/captions.js';

import TOK from '/library/themes/editorial/theme.json' with {type: 'json'};   // the single source of colours and fonts
const K = TOK.colors, PAPER = K.surface, INK = K.ink, WINE = K.wine, BLUSH = K.accent, FOG = K.fog, UMBER = K.umber, MUTED = K.muted;
const fx = x => Math.round(x * 1000) / 1000;
const ease = x => 1 - Math.pow(1 - clamp(x), 3);
const inn = (p, t, len = .14) => ease((t - p.words[0].start) / len);
const serif = '"Instrument Serif"', ital = '"Instrument Serif Italic"';

/** A boxed serif phrase: said words solid, the spoken word in the accent, words to come dimmed; emphasis in italic. */
const boxed = (id, name, description, fg, bg, accent, dim, group = 'Boxed serif') => ({
  id, name, font: 'Instrument Serif', description, group: {maxWords: 3, maxChars: 22},
  css: `.cap-${id}{bottom:18%;font:400 6.6cqw/1.12 ${serif};color:${fg};letter-spacing:-.005em}
        .cap-${id}>span{display:inline-block;background:${bg};padding:.13em .42em .2em;border-radius:.07em}
        .cap-${id} i{font-style:normal;display:inline-block}
        .cap-${id} i.e{font-family:${ital}}
        .cap-${id}>span.solo{font-size:1.5em;padding:.08em .4em .16em}`,
  render: (p, t) => {
    const active = activeIndex(p, t), q = inn(p, t), solo = p.words.length === 1 && p.words[0].solo;
    const words = p.words.map((w, i) => `<i class="${w.emph ? 'e' : ''}" style="color:${i === active ? accent : fg};opacity:${i > active ? dim : 1}">${esc(bare(w.text))}</i>`).join(' ');
    return `<span class="${solo ? 'solo' : ''}" style="opacity:${fx(q)};transform:translateY(${fx((1 - q) * .14)}em)">${words}</span>`;
  },
});

export const styles = [
  boxed('column', 'Column', 'The theme default: a small sentence-case serif in daylight paper on a tight aubergine box. The spoken word turns blush, words to come wait dimmed; emphasised words are italic and a level-2 word stands alone, larger. Reads on bright rooms and dark ones.', PAPER, INK, BLUSH, .5),
  boxed('column-paper', 'Column, paper', 'The same on a paper box with ink type and the spoken word in wine: for ink and wine backdrops and dark footage.', INK, PAPER, WINE, .42),
  boxed('column-wine', 'Column, wine', 'Paper type on a wine box, the spoken word in blush: one accent stretch, or over a paper card.', PAPER, WINE, BLUSH, .55),
  {
    id: 'rise', name: 'Rise', font: 'Instrument Serif', group: {maxWords: 3, maxChars: 20},
    description: 'Each word rises from behind the baseline as it is spoken (a masked reveal, the theme\'s headline move) on an aubergine box that is already the full width of the phrase. Emphasised words are italic blush.',
    css: `.cap-rise{bottom:20.5%;font:400 7cqw/1.1 ${serif};color:${PAPER}}
          .cap-rise>span{display:inline-block;background:${INK};padding:.12em .42em .2em;border-radius:.07em}
          .cap-rise u{text-decoration:none;display:inline-block;overflow:hidden;vertical-align:bottom;padding-bottom:.12em;margin-bottom:-.12em}
          .cap-rise i{font-style:normal;display:inline-block}.cap-rise i.e{font-family:${ital};color:${BLUSH}}`,
    render: (p, t) => `<span style="opacity:${fx(inn(p, t, .1))}">` + p.words.map(w => { const q = ease((t - w.start) / .22); return `<u><i class="${w.emph ? 'e' : ''}" style="transform:translateY(${fx((1 - q) * 105)}%)">${esc(bare(w.text))}</i></u>`; }).join(' ') + '</span>',
  },
  {
    id: 'one-word', name: 'One word', font: 'Instrument Serif Italic', group: {maxWords: 1, maxChars: 14},
    description: 'One large italic word at a time in paper on an aubergine box, clearing from a soft blur as it is spoken. For a short stretch that should be read word by word.',
    css: `.cap-one-word{bottom:18.5%;font:400 11cqw/1.05 ${ital};color:${PAPER}}
          .cap-one-word>span{display:inline-block;background:${INK};padding:.06em .36em .16em;border-radius:.05em}`,
    render: (p, t) => { const w = p.words[0], q = ease((t - w.start) / .16), fit = Math.min(1, 10.5 / Math.max(1, [...bare(w.text)].length)); return `<span style="font-size:${fx(fit)}em;opacity:${fx(q)};filter:blur(${fx((1 - q) * .12)}em)">${esc(bare(w.text))}</span>`; },
  },
  {
    id: 'underline', name: 'Underline', font: 'Instrument Serif', group: {maxWords: 3, maxChars: 22},
    description: 'Ink serif on a soft paper strip; a wine rule draws under the word being spoken. The quietest style, for paper cards and bright walls.',
    css: `.cap-underline{bottom:18%;font:400 6.6cqw/1.16 ${serif};color:${INK}}
          .cap-underline>span{display:inline-block;background:rgba(239,235,223,.94);padding:.12em .42em .22em;border-radius:.07em}
          .cap-underline i{font-style:normal;display:inline-block;background:linear-gradient(${WINE},${WINE}) left 100%/var(--q) .07em no-repeat;padding-bottom:.06em}
          .cap-underline i.e{font-family:${ital};color:${WINE}}`,
    render: (p, t) => { const active = activeIndex(p, t); return `<span style="opacity:${fx(inn(p, t))}">` + p.words.map((w, i) => `<i class="${w.emph ? 'e' : ''}" style="--q:${i === active ? fx(ease((t - w.start) / .18) * 100) : 0}%;opacity:${i > active ? .45 : 1}">${esc(bare(w.text))}</i>`).join(' ') + '</span>'; },
  },
  {
    id: 'small-caps', name: 'Small caps', font: 'Inter Tight', group: {maxWords: 4, maxChars: 18},
    description: 'Small widely tracked grotesque capitals in paper on an aubergine strip, the spoken word in blush: a running caption under a busy graphic.',
    css: `.cap-small-caps{bottom:18%;left:12.5%;right:12.5%;font:600 4.3cqw/1.25 "Inter Tight";color:${PAPER};text-transform:uppercase;letter-spacing:.16em}
          .cap-small-caps>span{display:inline-block;background:${INK};padding:.34em .7em .34em .86em;border-radius:.06em}
          .cap-small-caps i{font-style:normal}`,
    render: (p, t) => { const active = activeIndex(p, t); return `<span style="opacity:${fx(inn(p, t))}">` + p.words.map((w, i) => `<i style="color:${i === active ? BLUSH : PAPER};opacity:${i > active ? .5 : 1}">${esc(bare(w.text))}</i>`).join(' ') + '</span>'; },
  },
  // box: the reel's caption. Cream Instrument Serif on a tight merlot box about 70% down the frame; no motion, the phrase
  // swaps and each spoken word turns from muted rose to cream. `box-big` is the same at 1.5x for a line about the captions.
  ...[['box', 'Box', 1], ['box-big', 'Box, big', 1.5]].map(([id, name, k]) => ({
    id, name, font: 'Instrument Serif', group: {maxWords: 3, maxChars: 22},
    description: k === 1 ? 'The reel caption: cream serif on a tight merlot box at about 70% down the frame. No motion: the phrase swaps, spoken words are cream, upcoming words muted rose.'
                         : 'The same caption at 1.5x for a line that is about the captions themselves; it replaces the normal caption with a hard swap.',
    css: `.cap-${id}{bottom:28%;left:12.5%;right:12.5%;font:400 ${fx(6.2 * k)}cqw/1.12 ${serif};color:${PAPER}}
          .cap-${id}>span{display:inline-block;background:${INK};padding:.14em .44em .2em;border-radius:.08em;min-width:${k === 1 ? '4.6em' : '0'}}
          .cap-${id} i{font-style:normal;display:inline-block}.cap-${id} i.e{font-family:${ital}}`,
    render: (p, t) => { const active = activeIndex(p, t); return '<span>' + p.words.map((w, i) => `<i class="${w.emph ? 'e' : ''}" style="color:${i <= active ? PAPER : MUTED}">${esc(bare(w.text))}</i>`).join(' ') + '</span>'; },
  })),
];
