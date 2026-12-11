// Simple captions for lean-make: the same caption styles, drawn by ffmpeg instead of the browser.
//
// How it works, in three steps:
//   1. Read the theme's caption style (its font, colours, box, shadow, position) — see readThemeStyle().
//   2. Group the words into phrases, using the library's own grouping (library/_shared/captions.js).
//   3. Write an .ass subtitle file: one line per phrase, or one line per word when a highlight
//      colour moves with the voice. ffmpeg's `subtitles` filter paints it onto the video in one pass.
//
// An .ass file is a plain text subtitle file. Its [V4+ Styles] section says how the captions look
// (once, for the whole video) and each `Dialogue:` line says what text is on screen, and from
// when to when. Colours in .ass are written &HAABBGGRR (alpha, blue, green, red) — assColour()
// does that flip, it is the only odd thing in the format.
//
// What this does NOT copy from the browser styles: their motion. Letters building in, words
// popping and settling, wipes — a subtitle file cannot do those. The look (font, colours, size,
// box, outline, drop shadow, highlight, position) carries over; the phrase sits still.
import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {phrases} from '../library/_shared/captions.js';

/** '#FFE600' (or an rgba() string) -> the .ass colour '&H0000E6FF'. Alpha 0 means solid. */
export function assColour(value, alpha = 0) {
  if (typeof value !== 'string') return '&H00000000';
  const hex = value.trim().match(/^#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/);
  if (hex) {
    const [r, g, b] = [1, 3, 5].map(i => hex[1].slice(i - 1, i + 1).toUpperCase());
    const a = hex[2] ? 255 - parseInt(hex[2], 16) : alpha;
    return `&H${a.toString(16).padStart(2, '0')}${b}${g}${r}`;
  }
  const rgba = value.trim().match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/);
  if (rgba) {
    const [, r, g, b, a] = rgba, alphaByte = Math.round((1 - (a === undefined ? 1 : Number(a))) * 255);
    const byte = n => Number(n).toString(16).padStart(2, '0').toUpperCase();
    return `&H${byte(alphaByte)}${byte(b)}${byte(g)}${byte(r)}`;
  }
  return '&H00000000';
}

const assTime = seconds => {
  const s = Math.max(0, seconds), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), rest = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${rest.toFixed(2).padStart(5, '0')}`;
};

/** Caption text must not carry the format's own control characters. */
const cleanText = text => String(text).replace(/\\/g, '/').replace(/[{}]/g, c => (c === '{' ? '(' : ')')).replace(/\s+/g, ' ').trim();

/**
 * Read one caption style out of a theme, as data: font, size, colours, box, shadow, position, grouping.
 * The styles are written for the browser (a `css` string plus a `render` function), so this reads the
 * parts a subtitle file can use and leaves the rest. Styles built by a helper in their file (a factory
 * call instead of a plain object) come back partly empty — the caller fills those from the storyboard's
 * `simpleCaptions` knobs or the defaults. Nothing here guesses a colour the file does not state.
 */
export function readThemeStyle(root, theme, styleId) {
  const file = join(root, 'library', 'themes', theme, 'captions', 'styles.js');
  if (!styleId || !existsSync(file)) return {};
  const source = readFileSync(file, 'utf8');
  // Values named at the top of the file: const WHITE = '#f5f5f2', lift = '0 .04em .3em rgba(0,0,0,.45)' —
  // the css templates refer to them as ${WHITE} and ${lift}, so they are resolved before parsing.
  const named = {};
  for (const m of source.matchAll(/([A-Za-z_$][\w$]*)\s*=\s*'([^']*)'/g)) named[m[1]] ??= m[2];
  for (const m of source.matchAll(/([A-Za-z_$][\w$]*)\s*=\s*"([^"]*)"/g)) named[m[1]] ??= m[2];
  try {     // a theme's own palette, for styles whose css is built from theme.json tokens
    const palette = JSON.parse(readFileSync(join(root, 'library', 'themes', theme, 'theme.json'), 'utf8')).colors ?? {};
    for (const [key, value] of Object.entries(palette)) if (typeof value === 'string') named[key] ??= value;
  } catch { /* no theme.json, or no colours in it */ }
  const colour = raw => {
    if (!raw) return undefined;
    const value = raw.trim().replace(/;$/, '');
    if (/^#[0-9a-fA-F]{3,8}$/.test(value) || /^rgba?\(/.test(value)) return value;
    const ref = value.match(/^\$\{([A-Za-z_$][\w$.]*)\}$/);
    if (ref) return named[ref[1].split('.').at(-1)];
    return named[value];
  };
  // The style's own chunk of the file: from its id to the next style's id.
  const at = source.search(new RegExp(`id:\\s*['"]${styleId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"]`));
  if (at < 0) return {};
  const rest = source.slice(at), next = rest.slice(10).search(/\n\s*\{?\s*id:\s*['"]/);
  const chunk = next < 0 ? rest : rest.slice(0, next + 10);
  const out = {};
  const font = chunk.match(/font:\s*'([^']+)'/)?.[1]; if (font) out.font = font;
  const group = chunk.match(/group:\s*\{\s*maxWords:\s*(\d+),\s*maxChars:\s*(\d+)/);
  if (group) out.group = {maxWords: Number(group[1]), maxChars: Number(group[2])};
  const rawCss = chunk.match(/css:\s*`([\s\S]*?)`/)?.[1];
  // Resolve ${...} references first: a `}` inside one would otherwise look like the end of a css rule.
  const css = rawCss?.replace(/\$\{([^}]*)\}/g, (_, expr) => named[expr.trim().split('.').at(-1)] ?? '');
  if (css) {
    const main = css.match(new RegExp(`\\.cap-${styleId}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
    const shorthand = main.match(/font:\s*(\d{3,4})\s+([\d.]+)cqw\/[\d.]+\s+([^;]+);/);
    if (shorthand) { out.weight = Number(shorthand[1]); out.sizeCqw = Number(shorthand[2]); out.font ??= shorthand[3].replace(/["']/g, '').trim(); }
    const sizeOnly = main.match(/font-size:\s*([\d.]+)cqw/); if (sizeOnly && !out.sizeCqw) out.sizeCqw = Number(sizeOnly[1]);
    const textColour = colour(main.match(/color:\s*([^;]+);/)?.[1]); if (textColour) out.color = textColour;
    const bottom = main.match(/bottom:\s*([\d.]+)%/); if (bottom) out.bottomPct = Number(bottom[1]);
    if (/text-transform:\s*uppercase/.test(main)) out.uppercase = true;
    const spacing = main.match(/letter-spacing:\s*([\d.]+)em/); if (spacing) out.spacingEm = Number(spacing[1]);
    // The first text-shadow is the drop shadow: `0 .04em .3em rgba(0,0,0,.45)` — a vertical offset and a colour.
    const shadow = main.match(/text-shadow:\s*[^;]*?([\d.]+)em\s+[^;,]*(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))/);
    if (shadow) out.shadow = {depthEm: Number(shadow[1]), color: colour(shadow[2]) ?? shadow[2]};
    // A background on the phrase's own span is the box behind the words.
    const span = css.match(new RegExp(`\\.cap-${styleId}[^{]*>\\s*span\\s*\\{([^}]*)\\}`))?.[1]
      ?? css.match(new RegExp(`\\.cap-${styleId}\\s+span\\s*\\{([^}]*)\\}`))?.[1] ?? '';
    const box = colour(span.match(/background:\s*([^;]+);/)?.[1]); if (box) out.box = box;
  }
  return out;
}

/**
 * The look a render will use, in order: the defaults, then the theme style's own values,
 * then the storyboard's `simpleCaptions` knobs (the agent's choices for this one video win).
 * `highlight: false` in the knobs means plain subtitles, no word coloured as it is spoken.
 * `position` is 'bottom' (the style's own spot, or the user's caption line), 'top' or 'middle'.
 */
export function resolveLook({root, theme, storyboard, settingsBottom, width, height}) {
  const fromStyle = storyboard?.captions ? readThemeStyle(root, theme, storyboard.captions) : {};
  const knobs = storyboard?.simpleCaptions ?? {};
  // The knobs are authored data: a number that is not a number falls back instead of poisoning
  // every figure derived from it with NaN.
  const knobNum = (v, fallback) => (v === undefined || v === null || !Number.isFinite(Number(v)) ? fallback : Number(v));
  const sizeCqw = knobNum(knobs.size, fromStyle.sizeCqw ?? 5.5);
  const look = {
    font: fromStyle.font ?? 'Inter',
    sizeCqw,
    weight: fromStyle.weight ?? 700,
    color: knobs.color ?? fromStyle.color ?? '#FFFFFF',
    highlight: knobs.highlight === undefined ? '#FFE600' : knobs.highlight,
    dim: knobs.dim ?? false,
    box: knobs.box === true ? (fromStyle.box ?? '#000000') : knobs.box ?? fromStyle.box ?? false,
    outline: knobs.outline ?? '#000000',
    shadow: knobNum(knobs.shadow, fromStyle.shadow ? Math.max(1, Math.round(fromStyle.shadow.depthEm * sizeCqw * width / 100)) : 2),
    shadowColor: fromStyle.shadow?.color ?? '#000000',
    uppercase: knobs.uppercase ?? fromStyle.uppercase ?? false,
    spacingEm: fromStyle.spacingEm ?? 0,
    position: knobs.position ?? 'bottom',
    bottomPct: fromStyle.bottomPct,
    bottomPx: settingsBottom ?? 1650,
    maxWords: knobNum(knobs.words, fromStyle.group?.maxWords ?? 4),
    maxChars: fromStyle.group?.maxChars ?? 24,
    width, height,
  };
  return look;
}

/**
 * The stretches when a caption phrase is on screen, as [start, end] pairs in seconds — the page's
 * own test (phraseAt in library/_shared/captions.js): a phrase shows from its first word until the
 * next phrase starts, or a short beat after its last word. lean-make uses this to know which frames
 * the page actually draws captions on.
 */
export function captionWindows(words, group) {
  return phrases(words, group).map(p => [p.start, p.end]);
}

/** Merge overlapping or touching [start, end] windows into the smallest covering list, in order. */
export function mergeWindows(list) {
  const sorted = list.filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  const out = [];
  for (const [a, b] of sorted) {
    const last = out.at(-1);
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}

/** Is time t inside any of the windows? */
export const inWindows = (windows, t) => windows.some(([a, b]) => t >= a && t < b);

/** The folder with the theme's own font files, for ffmpeg's subtitles filter (`fontsdir`), when it has one. */
export function fontsDirFor(root, theme) {
  const dir = join(root, 'library', 'themes', theme, 'fonts', 'files');
  return existsSync(dir) ? dir : null;
}

/**
 * Build the .ass file's text from the word timings.
 * `offset` shifts every time earlier (a partial render that starts mid-video, `--from`), and
 * phrases outside the stretch are dropped — the same shift the sound cues get in lean-make.
 */
export function buildAss(words, look, {offset = 0, until = Infinity} = {}) {
  const {width, height} = look, sizePx = Math.round(look.sizeCqw * width / 100);
  // The font name lands in a comma-separated line of the file, so it may not carry a comma or a
  // line break of its own (a theme's styles are data, and a private theme is user-written).
  const font = String(look.font ?? 'Inter').replace(/[,\r\n]/g, ' ').trim() || 'Inter';
  const alignment = look.position === 'top' ? 8 : look.position === 'middle' ? 5 : 2;
  // .ass margins measure from the alignment's edge to the text. Bottom: the caption line the user
  // picked (a y in frame pixels) becomes a distance up from the bottom edge. Top: clear the apps'
  // top bar, which covers the first 220 px.
  const marginV = look.position === 'top' ? 230 : look.position === 'middle' ? 0
    : Math.max(0, Math.round(height - (look.bottomPct ? height - look.bottomPct * height / 100 + sizePx / 2 : look.bottomPx)));
  const boxed = Boolean(look.box);
  const styleLine = [
    'Cap', font, sizePx,
    assColour(look.color), assColour(look.color),
    boxed ? assColour(look.box) : assColour(look.outline), assColour(look.shadowColor),
    look.weight >= 700 ? -1 : 0, 0, 0, 0, 100, 100,
    Math.round(look.spacingEm * sizePx), 0,
    boxed ? 3 : 1, boxed ? 14 : 3, boxed ? 0 : look.shadow,
    alignment, 60, 60, marginV, 1,
  ].join(',');
  const head = [
    '[Script Info]', 'ScriptType: v4.00+', `PlayResX: ${width}`, `PlayResY: ${height}`, 'WrapStyle: 2', '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: ${styleLine}`, '',
    '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];
  const say = text => cleanText(look.uppercase ? text.toUpperCase() : text);
  const events = [];
  for (const phrase of phrases(words, {maxWords: look.maxWords, maxChars: look.maxChars})) {
    const start = phrase.start - offset, end = Math.min(phrase.end - offset, until);
    if (end <= 0 || start >= until) continue;
    if (!look.highlight) {          // plain subtitles: one line per phrase, nothing coloured as it is spoken
      const text = phrase.words.map(w => w.emph ? `{\\fscx120\\fscy120}${say(w.text)}{\\r}` : say(w.text)).join(' ');
      events.push(`Dialogue: 0,${assTime(start)},${assTime(end)},Cap,,0,0,0,,${text}`);
      continue;
    }
    // Highlight: one line per word, the same phrase each time, with the spoken word in the highlight
    // colour. The phrase never moves; only the colour does.
    phrase.words.forEach((word, i) => {
      const wordStart = word.start - offset, wordEnd = (phrase.words[i + 1]?.start ?? phrase.end) - offset;
      if (wordEnd <= 0 || wordStart >= until) return;
      const text = phrase.words.map((w, j) => {
        if (j === i) return `{\\c${assColour(look.highlight)}}${say(w.text)}{\\r}`;
        if (j > i && look.dim) return `{\\alpha&H59&}${say(w.text)}{\\r}`;
        return say(w.text);
      }).join(' ');
      events.push(`Dialogue: 0,${assTime(wordStart)},${assTime(Math.min(wordEnd, until))},Cap,,0,0,0,,${text}`);
    });
  }
  return head.concat(events).join('\n') + '\n';
}
