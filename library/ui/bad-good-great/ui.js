// Drawing kit for ui/bad-good-great: three ranked tiles above a speaker's head and the question pill on the chest, in
// frame pixels (1080x1920). The SVG basics are shared with the reel kit; this file adds the row's geometry and colours.
export {clamp, easeOut, easeBack, fadeOut, uid, stage, node, group, rr, text, measure, fit, F} from '../reel-kit/ui.js';

/**
 * The row every round shares, so tiles swap in the same place: three columns centred on x 190, 540 and 890, the
 * middle one raised by `lift`. `y` is the centre of the side labels; with the defaults the tiles end at y 650, so the
 * speaker's head has to start below that (the template lowers the footage when it does not).
 */
export const ROW = {y: 330, tile: 280, lift: 56, centres: [190, 540, 890], label: 62};
export const TIERS = [
  {label: 'BAD', color: '#E5372B'},
  {label: 'GOOD', color: '#F2B321'},
  {label: 'GREAT', color: '#2FA650'},
];
/**
 * The two-tile row of a "paid or free" comparison (overlays/price-pair): columns centred on x 285 and 795, no lift.
 * `y` is the centre of the labels; with the defaults the tiles end at y 628.
 */
export const PAIR = {y: 280, tile: 310, centres: [285, 795], label: 62};
export const SIDES = [
  {label: 'PAID', color: '#E5372B'},
  {label: 'FREE', color: '#2FA650'},
];
/** Where the row ends, for a given set of props: the bottom edge of the side tiles. */
export const rowBottom = (p = {}) => (p.y ?? ROW.y) + (p.label ?? ROW.label) * .62 + (p.tile ?? ROW.tile);

/** Pictures from the server root, decoded before mount resolves so seek(t) stays pure. Kept whole (no crop), unlike the reel kit's. */
export const loadPictures = (urls = [], size = 400) => Promise.all(urls.map(url => !url ? null : new Promise(done => {
  const img = new Image(); img.onerror = () => done(null);
  img.onload = () => {
    // A picture served from another origin (a hosted service sends project files to its storage) cannot be copied out
    // of a canvas: it is then shown from its own address, already loaded, so mount still finishes.
    try {
      const canvas = Object.assign(document.createElement('canvas'), {width: size, height: size});
      const k = Math.min(size / img.naturalWidth, size / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
      canvas.getContext('2d').drawImage(img, (size - w) / 2, (size - h) / 2, w, h); done(canvas.toDataURL('image/png'));
    } catch { done(url); }
  };
  img.src = url;
})));
