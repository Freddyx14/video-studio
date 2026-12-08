// Phosphor ("night terminal") caption styles. See /library/_shared/captions.js for the engine.
// Each style is a pure function of (phrase, time). Captions are terminal output: dark panels with lime corner brackets that
// open from a bright line, a prompt, words that type or decode, the spoken word as a lime inverse-video block. Words marked
// in a storyboard's "emphasis" are set in glowing lime mono capitals; a level-2 word stands alone, larger. Colours repeat
// theme.json. No serif, no italics, no bounce.
import {esc, bare, clamp, activeIndex} from '/library/_shared/captions.js';

const NIGHT = '#0B0D10', CARD = '#12161B', WHITE = '#F2F5EE', DIM = '#9AA7B2', LINE = '#3A4652', LIME = '#C6FF3D', DEEP = '#26330F';
const fx = x => Math.round(x * 1000) / 1000;
const ease = x => 1 - Math.pow(1 - clamp(x), 4);
const head = '"Archivo"', mono = '"DM Mono"';
const hash = (n, k) => { const x = Math.sin(n * 127.1 + k * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
const GLYPHS = '#%/<>=+*01';

/** CRT on: the box opens from a bright line in a tenth of a second and flickers once. */
const crt = (p, t) => { const a = (t - p.words[0].start) / .12, q = ease(a); return `transform:scaleY(${fx(Math.max(.06, q))});opacity:${a < 0 ? 0 : a > .55 && a < .8 ? .45 : 1}`; };
const solo = p => p.words.length === 1 && p.words[0].solo;
/** Four corner brackets drawn as backgrounds, so they follow the box whatever its size. */
const corners = c => [['left top', '.5em .09em'], ['left top', '.09em .5em'], ['right top', '.5em .09em'], ['right top', '.09em .5em'], ['left bottom', '.5em .09em'], ['left bottom', '.09em .5em'], ['right bottom', '.5em .09em'], ['right bottom', '.09em .5em']]
  .map(([pos, size]) => `linear-gradient(${c},${c}) ${pos}/${size} no-repeat`).join(',');

/** A command panel: said words solid, the spoken word in an inverse block, words to come dimmed. */
const panel = (id, name, description, {fg, bg, edge, onBg, onFg, emph, glow, prompt}) => ({
  id, name, font: 'Archivo', description, group: {maxWords: 3, maxChars: 16},
  css: `.cap-${id}{bottom:18%;font:800 5.5cqw/1.34 ${head};color:${fg};letter-spacing:-.012em}
        .cap-${id}>span{display:inline-block;background:${corners(edge)},${bg};padding:.2em .5em .24em;box-shadow:0 0 0 1px ${LINE}}
        .cap-${id} b{font:500 .8em ${mono};color:${prompt};margin-right:.3em}
        .cap-${id} i{font-style:normal;display:inline-block;padding:0 .13em}
        .cap-${id} i.e{font:500 .94em ${mono};text-transform:uppercase;color:${emph};text-shadow:${glow}}
        .cap-${id} i.on{background:${onBg};color:${onFg};text-shadow:none}
        .cap-${id}>span.solo{font-size:1.45em}`,
  render: (p, t) => {
    const active = activeIndex(p, t);
    const words = p.words.map((w, i) => `<i class="${w.emph ? 'e' : ''}${i === active ? ' on' : ''}" style="opacity:${i > active ? .34 : 1}">${esc(bare(w.text))}</i>`).join(' ');
    return `<span class="${solo(p) ? 'solo' : ''}" style="${crt(p, t)}"><b>&gt;</b>${words}</span>`;
  },
});

export const styles = [
  panel('column', 'Command', 'The theme default: a dark terminal panel with lime corner brackets that opens from a bright line, a > prompt, heavy Archivo. The spoken word sits in a lime inverse block, words to come wait dimmed; emphasised words are glowing lime mono capitals and a level-2 word stands alone, larger.',
    {fg: WHITE, bg: 'rgba(11,13,16,.95)', edge: LIME, onBg: LIME, onFg: NIGHT, emph: LIME, glow: `0 0 .4em ${LIME}`, prompt: LIME}),
  panel('column-paper', 'Command, light', 'The same panel inverted: off-white with night type, the spoken word in a night block with lime type. For long stretches over dark graphics.',
    {fg: NIGHT, bg: WHITE, edge: NIGHT, onBg: NIGHT, onFg: LIME, emph: DEEP, glow: 'none', prompt: NIGHT}),
  panel('column-wine', 'Command, lime', 'A solid lime panel with night type, the spoken word in a night block: one hot stretch, or the call to action.',
    {fg: NIGHT, bg: LIME, edge: NIGHT, onBg: NIGHT, onFg: WHITE, emph: DEEP, glow: 'none', prompt: NIGHT}),
  {
    id: 'rise', name: 'Type-on', font: 'DM Mono', group: {maxWords: 3, maxChars: 18},
    description: 'Each word is typed character by character as it is spoken, behind a lime block cursor, in mono on a dark bar already as wide as the phrase. Emphasised words are glowing lime capitals.',
    css: `.cap-rise{bottom:18%;font:500 5.6cqw/1.4 ${mono};color:${WHITE}}
          .cap-rise>span{display:inline-block;background:rgba(11,13,16,.95);border-left:.18em solid ${LIME};padding:.16em .55em .18em .45em}
          .cap-rise i{font-style:normal;display:inline-block}.cap-rise i.e{text-transform:uppercase;color:${LIME};text-shadow:0 0 .4em ${LIME}}
          .cap-rise s{text-decoration:none;visibility:hidden}
          .cap-rise u{text-decoration:none;display:inline-block;width:0;height:1em;vertical-align:-.14em;box-shadow:.32em 0 0 .26em ${LIME};clip-path:inset(0 -.6em 0 0)}`,
    render: (p, t) => {
      const active = activeIndex(p, t);
      const words = p.words.map((w, i) => {
        const chars = [...bare(w.text)], k = i > active ? 0 : Math.max(1, Math.ceil(chars.length * clamp((t - w.start) / Math.min(.28, Math.max(.08, w.end - w.start)))));
        return `<i class="${w.emph ? 'e' : ''}">${esc(chars.slice(0, k).join(''))}${i === active ? '<u></u>' : ''}<s>${esc(chars.slice(k).join(''))}</s></i>`;
      }).join(' ');
      return `<span style="${crt(p, t)}">${words}</span>`;
    },
  },
  {
    id: 'one-word', name: 'Decode', font: 'DM Mono', group: {maxWords: 1, maxChars: 14},
    description: 'One large mono word at a time between lime brackets: it flickers through block glyphs and locks letter by letter as it is spoken. For a short stretch that should be read word by word.',
    css: `.cap-one-word{bottom:19%;font:500 10cqw/1.3 ${mono};color:${WHITE};text-transform:uppercase}
          .cap-one-word>span{display:inline-block;background:${corners(LIME)},rgba(11,13,16,.95);padding:.1em .45em .12em}
          .cap-one-word i{font-style:normal}.cap-one-word i.x{color:${LIME}}
          .cap-one-word span.e{color:${LIME};text-shadow:0 0 .35em ${LIME}}`,
    render: (p, t) => {
      // The word locks within three frames, so the caption already says it by the time it is heard.
      const w = p.words[0], chars = [...bare(w.text)], q = clamp((t - w.start) / .09), size = Math.min(1, 10 / Math.max(1, chars.length));
      const out = chars.map((c, i) => q >= (i + 1) / chars.length ? esc(c) : `<i class="x">${esc(GLYPHS[Math.floor(hash(i, Math.floor(t * 24)) * GLYPHS.length)])}</i>`).join('');
      return `<span class="${w.emph ? 'e' : ''}" style="font-size:${fx(size)}em;${crt(p, t)}">${out}</span>`;
    },
  },
  {
    id: 'underline', name: 'Meter', font: 'Archivo', group: {maxWords: 3, maxChars: 17},
    description: 'Off-white Archivo on a dark strip with a hairline edge; a segmented lime meter fills in steps under the word being spoken. The quietest style.',
    css: `.cap-underline{bottom:18%;font:700 5.8cqw/1.45 ${head};color:${WHITE}}
          .cap-underline>span{display:inline-block;background:rgba(18,22,27,.94);box-shadow:0 0 0 1px ${LINE};padding:.14em .5em .2em}
          .cap-underline i{font-style:normal;display:inline-block;position:relative;padding-bottom:.08em}
          .cap-underline i.e{font:500 .94em ${mono};text-transform:uppercase;color:${LIME}}
          .cap-underline u{position:absolute;left:0;bottom:0;height:.13em;background:repeating-linear-gradient(90deg,${LIME} 0 .2em,transparent .2em .27em)}`,
    render: (p, t) => {
      const active = activeIndex(p, t);
      const words = p.words.map((w, i) => `<i class="${w.emph ? 'e' : ''}" style="opacity:${i > active ? .42 : 1}">${esc(bare(w.text))}${i === active ? `<u style="width:${fx(Math.ceil(clamp((t - w.start) / .22) * 5) * 20)}%"></u>` : ''}</i>`).join(' ');
      return `<span style="${crt(p, t)}">${words}</span>`;
    },
  },
  {
    id: 'small-caps', name: 'Status line', font: 'DM Mono', group: {maxWords: 4, maxChars: 22},
    description: 'A small mono status line in capitals behind a blinking lime square, the spoken word in lime: a running caption under a busy graphic.',
    css: `.cap-small-caps{bottom:17%;font:500 3.9cqw/1.5 ${mono};color:${WHITE};text-transform:uppercase;letter-spacing:.06em}
          .cap-small-caps>span{display:inline-block;background:${CARD};box-shadow:0 0 0 1px ${LINE};padding:.3em .8em}
          .cap-small-caps b{display:inline-block;width:.55em;height:.9em;margin-right:.6em;vertical-align:-.08em;background:${LIME}}
          .cap-small-caps i{font-style:normal}`,
    render: (p, t) => {
      const active = activeIndex(p, t);
      const words = p.words.map((w, i) => `<i style="color:${i === active ? LIME : w.emph ? LIME : i > active ? DIM : WHITE};opacity:${i > active ? .6 : 1}">${esc(bare(w.text))}</i>`).join(' ');
      return `<span style="${crt(p, t)}"><b style="opacity:${Math.floor(t * 3) % 2 ? .25 : 1}"></b>${words}</span>`;
    },
  },
];
