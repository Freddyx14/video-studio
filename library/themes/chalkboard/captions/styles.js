// Chalkboard theme caption styles. See /library/_shared/captions.js for the engine.
// Captions are written in chalk on a small slate: white chalk for the phrase, yellow chalk for the word being said.
// Where a style sits: the engine centres the caption on its "bottom" line (.cap has translateY(50%)), so "bottom" is
// where the MIDDLE of the caption goes, not its lower edge. Each value below puts the style's lower edge at or just
// above y 1650 of 1920 (the default caption line), and above y 1660, where the app safe zone ends for captions, while a
// word lands a size too large. A storyboard with "captionPlacement": "fixed" shows the style exactly there.
// Sideways, chalk-loud wraps in a lane narrower than the frame by what a word landing a size too large adds, so it
// keeps inside x 35-945, left of the app's buttons.
// Each also starts below y 1470, as low as a graphic's words may reach (the text safe zone), so a caption does not run
// into a title card: big type stays on one line, two lines only in smaller type, and an entrance or an emphasised word
// grows inside that band (y 1470-1660).
import {esc, bare, clamp, eachWord} from '/library/_shared/captions.js';

const chalk = '#F5F2E6', yellow = '#F7D95B', slate = '#1F3A30', wood = '#8A6642', ink = '#172C24', paper = '#F4EEDC', tape = '#E9DFB4', marker = '#C77A12';
const edge = '0 0 .5cqw #06100B,0 0 1.2cqw #06100B,0 .3cqw 1.6cqw rgba(6,16,11,.8)';
const fx = n => n.toFixed(3);
const up = (w, t, len = .14) => 1 - Math.pow(1 - clamp((t - w.start) / len), 3);
const board = `background:${slate};border:.5cqw solid ${wood};border-radius:.9cqw;box-shadow:0 1cqw 2.6cqw rgba(4,12,8,.55),inset 0 0 3cqw rgba(0,0,0,.35)`;

export const styles = [
  {
    id: 'chalk-slate', name: 'Chalk slate', font: 'Caveat',
    description: 'The theme default: a short phrase in white chalk handwriting on a small wood-framed slate; the spoken word turns yellow and a size larger, words still to come wait dimmed.',
    group: {maxWords: 3, maxChars: 18},
    css: `.cap-chalk-slate{bottom:17.5%;font:700 8.4cqw/1 "Caveat";color:${chalk}}
          .cap-chalk-slate>span{display:inline-block;${board};padding:.14em .42em .2em}
          .cap-chalk-slate i,.cap-chalk-slate b{font-style:normal;display:inline-block;margin:0 .06em}
          .cap-chalk-slate i{opacity:.5}
          .cap-chalk-slate b{font-weight:700;color:${yellow}}`,
    render: (p, t) => `<span>${eachWord(p, t, (w, i, on, spoken) => { const q = t >= w.start ? up(w, t) : 0;
      return on ? `<b style="transform:scale(${fx(1.16 - .1 * q)})">${esc(bare(w.text))}</b>` : `<i${spoken ? ' style="opacity:1"' : ''}>${esc(bare(w.text))}</i>`; })}</span>`,
  },
  {
    id: 'chalk-word', name: 'Chalk word', font: 'Caveat',
    description: 'One chalk word at a time on the slate, landing a size too large as it is spoken. For the fastest stretches.',
    group: {maxWords: 1, maxChars: 14},
    css: `.cap-chalk-word{bottom:18%;font:700 10cqw/1 "Caveat";color:${chalk}}
          .cap-chalk-word>span{display:inline-block;${board};padding:.1em .44em .18em}`,
    render: (p, t) => { const w = p.words[0], q = up(w, t, .16); return `<span style="transform:scale(${fx(1.14 - .14 * q)})">${esc(bare(w.text))}</span>`; },
  },
  {
    id: 'chalk-line', name: 'Chalk line', font: 'Caveat',
    description: 'Chalk handwriting straight on the picture, no slate: a short phrase in white with a dark edge so it reads on footage; the spoken word is yellow with a chalk line under it. Lighter than the slate, for shots where the board would cover too much.',
    group: {maxWords: 3, maxChars: 18},
    css: `.cap-chalk-line{bottom:17.5%;font:700 9cqw/1.05 "Caveat";color:${chalk};text-shadow:${edge}}
          .cap-chalk-line i,.cap-chalk-line b{font-style:normal;display:inline-block;margin:0 .07em}
          .cap-chalk-line i{opacity:.62}
          .cap-chalk-line b{font-weight:700;color:${yellow};background:linear-gradient(${yellow},${yellow}) 0 96%/var(--w,100%) .07em no-repeat}`,
    render: (p, t) => eachWord(p, t, (w, i, on, spoken) => on ? `<b style="--w:${fx(100 * up(w, t, .18))}%">${esc(bare(w.text))}</b>` : `<i${spoken ? ' style="opacity:1"' : ''}>${esc(bare(w.text))}</i>`),
  },
  {
    id: 'chalk-loud', name: 'Chalk loud', font: 'Permanent Marker',
    description: 'One or two words in fat chalk-marker capitals straight on the picture, each landing a size too large; words marked in the storyboard’s "emphasis" are yellow. For hooks and punchlines.',
    group: {maxWords: 2, maxChars: 10},
    css: `.cap-chalk-loud{bottom:18%;left:15%;right:15%;font:400 8.2cqw/1.08 "Permanent Marker";color:${chalk};text-transform:uppercase;text-shadow:${edge}}
          .cap-chalk-loud span{display:inline-block;margin:0 .1em;transform-origin:50% 80%}
          .cap-chalk-loud span.e{color:${yellow}}`,
    render: (p, t) => eachWord(p, t, (w, i, on, spoken) => { const q = t >= w.start ? up(w, t, .16) : 0;
      return `<span class="${w.emph ? 'e' : ''}" style="opacity:${t >= w.start ? 1 : 0};transform:scale(${fx(1.22 - .22 * q)}) rotate(${fx((i % 2 ? 1 : -1) * 1.5)}deg)">${esc(bare(w.text))}</span>`; }),
  },
  {
    id: 'chalk-note', name: 'Paper note', font: 'Caveat',
    description: 'A strip of cream paper taped up, written on in dark green ink; the spoken word is underlined in marker. For light pictures and paper cards, where chalk would disappear.',
    group: {maxWords: 3, maxChars: 18},
    css: `.cap-chalk-note{bottom:17.5%;font:700 8cqw/1 "Caveat";color:${ink}}
          .cap-chalk-note>span{display:inline-block;background:${paper};padding:.16em .5em .22em;transform:rotate(-1.2deg);box-shadow:0 .8cqw 2.2cqw rgba(4,12,8,.5);position:relative}
          .cap-chalk-note>span::before{content:"";position:absolute;left:50%;top:-.2em;width:1.7em;height:.42em;margin-left:-.85em;background:${tape};opacity:.85;transform:rotate(2deg)}
          .cap-chalk-note i,.cap-chalk-note b{font-style:normal;display:inline-block;margin:0 .06em}
          .cap-chalk-note i{opacity:.45}
          .cap-chalk-note b{font-weight:700;background:linear-gradient(${marker},${marker}) 0 94%/var(--w,100%) .09em no-repeat}`,
    render: (p, t) => `<span>${eachWord(p, t, (w, i, on, spoken) => on ? `<b style="--w:${fx(100 * up(w, t, .18))}%">${esc(bare(w.text))}</b>` : `<i${spoken ? ' style="opacity:1"' : ''}>${esc(bare(w.text))}</i>`)}</span>`,
  },
];
