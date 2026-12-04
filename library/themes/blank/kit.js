// The Blank theme's kit: the least a theme's pieces need, and the place a from-scratch theme starts writing its own.
//
// A piece imports from here (`import {C, F, stage, span, ease} from '../../kit.js'`) so that every piece of a theme
// draws with the same colours, type and motion. Nothing in this file is a look: the colours and fonts are whatever
// theme.json says, so a theme started from Blank changes its palette in one place. Replace or extend this file with
// the helpers your look needs (cards, chips, grids, textures); keep the names your own pieces import.
//
// Pieces are HTML: a 1080x1920 root scaled to fit its host. seek(t) only sets styles from t: no timers, and no
// randomness except hash(), which is seeded.
import THEME from './theme.json' with {type: 'json'};

export const W = 1080, H = 1920;
/** Keep words and faces inside this box: the apps cover the rest with their own buttons and captions. */
export const SAFE = {left: 70, top: 250, right: 1010, bottom: 1440};

/** The theme's colours by name (theme.json "colors"), plus the roles every theme has (theme.json "look"). */
export const C = {...THEME.colors, surface: THEME.look.surface, ink: THEME.look.ink, dim: THEME.look.dim, line: THEME.look.line, accent: THEME.look.accent, accent2: THEME.look.accent2};
/** The theme's fonts as CSS font-family values (theme.json "fonts"). */
export const F = Object.fromEntries(Object.entries(THEME.fonts).map(([role, family]) => [role, `"${family}"`]));
export const RADIUS = THEME.look.radius ?? 24;

// ---------------------------------------------------------------- motion: pure functions of time
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a, b, q) => a + (b - a) * q;
/** 0 before `at`, 1 after `at + d`, a straight line between. */
export const span = (t, at, d) => (d > 0 ? clamp((t - at) / d) : t >= at ? 1 : 0);
export const ease = x => 1 - Math.pow(1 - clamp(x), 3);
export const io = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
/** Overshoots a little, then settles. */
export const back = (x, c = 1.5) => { x = clamp(x); const y = x - 1; return 1 + (c + 1) * y * y * y + c * y * y; };
/** The same "random" number for the same n and seed, every frame and every render. */
export const hash = (n, seed = 0) => { const x = Math.sin(n * 127.1 + seed * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- building
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
/** A positioned element inside `parent`. Numbers in `css` are pixels. */
export function h(parent, css = {}, html = null) {
  const node = document.createElement('div');
  node.style.position = 'absolute';
  set(node, css);
  if (html != null) node.innerHTML = html;
  parent.appendChild(node);
  return node;
}
const UNITLESS = new Set(['opacity', 'zIndex', 'fontWeight', 'lineHeight', 'flex', 'scale']);
export function set(node, css) {
  for (const [key, value] of Object.entries(css)) node.style[key] = typeof value === 'number' && !UNITLESS.has(key) ? `${value}px` : value;
  return node;
}

/**
 * The piece's root: a 1080x1920 stage scaled to fit `el`, on the theme's surface (or see-through with `clear`, for
 * a piece drawn over footage). Draw into what it returns, in frame pixels.
 */
export function stage(el, {clear = false, background = C.surface} = {}) {
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.style.overflow = 'hidden';
  el.style.background = clear ? 'transparent' : background;
  const root = document.createElement('div');
  set(root, {position: 'absolute', left: '50%', top: '50%', width: W, height: H, transformOrigin: '50% 50%', boxSizing: 'border-box', color: C.ink, fontFamily: F.body ?? F.head});
  el.appendChild(root);
  // A host that has no size yet (a page still laying out) is taken to be the frame itself.
  const fit = () => { const scale = Math.min((el.clientWidth || W) / W, (el.clientHeight || H) / H); root.style.transform = `translate(-50%,-50%) scale(${scale})`; };
  fit();
  const observer = new ResizeObserver(fit);
  observer.observe(el);
  el.__dispose = () => observer.disconnect();
  return root;
}
