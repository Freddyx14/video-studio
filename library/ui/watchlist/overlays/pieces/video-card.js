import {WINDOW, YT, stage, group, rr, circle, text, measure, image, loadImages, wrap} from '../../ui.js';

// One recommended video, as a YouTube-style card in the media window under the speaker: the 16:9 thumbnail with its
// length badge, then a strip with the channel picture, the video's title (two lines at most) and "channel · views · age".
// It cuts in hard (one frame, no animation) just before the item's number word and stays until the next item's card
// replaces it: the window is never empty.
// Props: thumbnail (picture address from the server root), title, channel, views ("7.7M"), age ("3 years ago"),
// duration ("18:19"), avatar (channel picture; a coloured disc with the channel's initial without one), dark (the dark
// app look), x / y / width (the window; defaults are the kit's WINDOW).
export const meta = {duration: 5, live: true};
export const defaults = {thumbnail: '', title: 'Video title', channel: 'Channel', views: '', age: '', duration: '', avatar: '', dark: false,
  x: WINDOW.x, y: WINDOW.y, width: WINDOW.width};

/** The card's height for a width: the thumbnail plus the text strip. Templates use it to place what sits around the card. */
export const cardHeight = (width = WINDOW.width) => Math.round(width * 9 / 16) + Math.round(width * .185);

export async function mount(el, props = defaults) {
  const p = {...defaults, ...props}, svg = stage(el), card = group(svg);
  const W = p.width, k = W / 940, TH = Math.round(W * 9 / 16), SH = cardHeight(W) - TH;
  const ink = p.dark ? YT.darkText : YT.text, dim = p.dark ? YT.darkMuted : YT.muted;
  const [thumb, face] = await Promise.all([loadImages([p.thumbnail], 1280, 720), loadImages([p.avatar], 160, 160)]).then(r => r.map(x => x[0]));

  rr(card, 0, 0, W, TH + SH, 0, p.dark ? YT.dark : YT.card);
  image(svg, card, thumb, 0, 0, W, TH, 0, '#1D1D1F');
  if (p.duration) {
    const s = 24 * k, tw = measure(svg, p.duration, s, 600), bw = tw + 18 * k, bh = 34 * k;
    rr(card, W - bw - 12 * k, TH - bh - 12 * k, bw, bh, 6 * k, YT.badge, {'fill-opacity': .8});
    text(card, W - 12 * k - bw / 2, TH - 12 * k - bh / 2 + 1, p.duration, s, 600, '#FFFFFF', 'middle');
  }
  // the strip: channel picture, title, channel line, the three dots
  const d = 76 * k, ax = 26 * k + d / 2, ay = TH + 24 * k + d / 2;
  if (face) image(svg, card, face, ax - d / 2, ay - d / 2, d, d, d / 2);
  else { circle(card, ax, ay, d / 2, '#C4302B'); text(card, ax, ay + 1, String(p.channel || 'V').slice(0, 1).toUpperCase(), d * .46, 700, '#FFFFFF', 'middle'); }
  const tx = ax + d / 2 + 20 * k, tw = W - tx - 70 * k, size = 32 * k, lines = wrap(svg, p.title, tw, size, 700, 2);
  lines.forEach((line, i) => text(card, tx, TH + 42 * k + i * size * 1.22, line, size, 700, ink));
  const metaLine = [p.channel, p.views && `${p.views} views`, p.age].filter(Boolean).join(' · ');
  text(card, tx, TH + 42 * k + lines.length * size * 1.22 + 6 * k, metaLine, 25 * k, 500, dim);
  [0, 1, 2].forEach(i => circle(card, W - 34 * k, TH + 34 * k + i * 11 * k, 3.4 * k, ink));

  card.setAttribute('transform', `translate(${p.x} ${p.y})`);
  return {seek() {}};      // a still: it appears whole on its first frame and is replaced whole
}
