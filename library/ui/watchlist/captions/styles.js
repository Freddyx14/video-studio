// Caption styles for ui/watchlist. See /library/_shared/captions.js for the engine.
// Each style is a pure function of (phrase, time).
import {esc} from '/library/_shared/captions.js';

export const styles = [
  {
    id: 'window', name: 'In the window', font: 'Inter',
    description: 'Two or three words at a time, sentence case, semi-bold white with a thin black outline (the look of a phone app\'s own captions), centred on the media window (over the thumbnail or the hook clip) instead of along the bottom: the eye stays on one spot, between the face and the picture. Use with "captionPlacement": "fixed".',
    group: {maxWords: 3, maxChars: 20},
    // centre at y 1281 of 1920: the middle of the kit's default window (y 930, a 703 px card or clip)
    css: `.cap-window{bottom:33.28%;left:8%;right:8%;font:600 5.7cqw/1.18 "Inter";letter-spacing:.01em;color:#fff}
          .cap-window span{-webkit-text-stroke:.62cqw #000;paint-order:stroke fill;stroke-linejoin:round}`,
    // the phrase appears whole on its first frame: no fade, no per-word highlight
    render: p => `<span>${esc(p.words.map(w => w.text).join(' '))}</span>`,
  },
];
