import {WINDOW, stage, group, rr, node, clipRect, loadImages} from '../../ui.js';

// A moving picture in the media window: a short clip played as a run of stills, so the frame under the speaker is alive
// from the first frame of the hook (a static picture there reads as a screenshot; motion holds the eye). The clip loops.
// Deterministic: the still on screen is a function of t, so any frame can be drawn on its own.
// Props: frames (picture addresses from the server root, in order: `ffmpeg -vf fps=12` of the clip; the watchlist
// template makes them), fps (how fast they play, 12), x / y / width / height (the window), radius, loop (false holds
// the last still).
export const meta = {duration: 3, live: true};
export const defaults = {frames: [], fps: 12, loop: true, radius: 0, x: WINDOW.x, y: WINDOW.y, width: WINDOW.width, height: WINDOW.clipHeight};

export async function mount(el, props = defaults) {
  const p = {...defaults, ...props}, svg = stage(el), win = group(svg);
  const W = p.width, H = p.height, pics = (await loadImages(p.frames, Math.round(W), Math.round(H))).filter(Boolean);
  rr(win, 0, 0, W, H, p.radius, '#101014');
  const holder = group(win, {'clip-path': clipRect(svg, 0, 0, W, H, p.radius)});
  const stills = pics.map(href => node(holder, 'image', {href, x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'xMidYMid slice', visibility: 'hidden'}));
  let shown = -1;
  win.setAttribute('transform', `translate(${p.x} ${p.y})`);      // cuts in whole, like the cards it trades places with

  return {
    seek(t) {
      if (stills.length) {
        const n = Math.floor(Math.max(0, t) * p.fps + 1e-6), i = p.loop ? n % stills.length : Math.min(n, stills.length - 1);
        if (i !== shown) { stills[shown]?.setAttribute('visibility', 'hidden'); stills[i].setAttribute('visibility', 'visible'); shown = i; }
      }
    },
  };
}
