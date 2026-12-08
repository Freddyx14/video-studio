// Sample pictures: what a picture frame shows when no image is given, drawn here in code as newspaper halftone.
// Colours come from the caller (the theme's tint, ink and light). Deterministic: same seed and size, same picture.
const STYLE = 'dots';
const cache = new Map();
const lum = hex => { const n = parseInt(hex.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };

// Each scene is a list of [role, path]. W, H = frame, u = the short side. Roles: 'far' (background shape), 'main', 'pale'.
const circle = (x, y, r) => p => p.arc(x, y, r, 0, Math.PI * 2);
const rect = (x, y, w, h, r = 0) => p => p.roundRect(x, y, w, h, r);
const poly = (...pts) => p => { pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); };
const arch = (x, y, w, h) => p => { p.moveTo(x, y + h); p.lineTo(x, y + w / 2); p.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); p.lineTo(x + w, y + h); p.closePath(); };
const SCENES = [
  // a person in an arched doorway
  (W, H, u) => { const cx = W / 2, y = H * .46; return [['far', arch(cx - u * .36, H * .14, u * .72, H)], ['main', circle(cx, y, u * .15)], ['main', p => { p.ellipse(cx, y + u * .5, u * .31, u * .32, 0, Math.PI, 0); p.lineTo(cx + u * .31, H); p.lineTo(cx - u * .31, H); p.closePath(); }]]; },
  // a vase with stems on a table
  (W, H, u) => { const cx = W * .52, t = H * .74; return [['far', rect(0, t, W, H - t)], ['main', p => { p.moveTo(cx - u * .09, t - u * .38); p.bezierCurveTo(cx - u * .3, t - u * .22, cx - u * .2, t, cx - u * .12, t); p.lineTo(cx + u * .12, t); p.bezierCurveTo(cx + u * .2, t, cx + u * .3, t - u * .22, cx + u * .09, t - u * .38); p.closePath(); }], ['main', poly([cx - u * .012, t - u * .36], [cx - u * .2, t - u * .74], [cx - u * .18, t - u * .75], [cx + u * .012, t - u * .38])], ['main', poly([cx, t - u * .36], [cx + u * .14, t - u * .68], [cx + u * .16, t - u * .67], [cx + u * .025, t - u * .36])], ['pale', circle(cx - u * .2, t - u * .76, u * .085)], ['pale', circle(cx + u * .16, t - u * .69, u * .065)]]; },
  // hills under a low sun
  (W, H, u) => [['pale', circle(W * .68, H * .3, u * .15)], ['far', p => { p.moveTo(0, H * .62); p.bezierCurveTo(W * .25, H * .4, W * .45, H * .5, W * .62, H * .6); p.bezierCurveTo(W * .8, H * .7, W * .9, H * .52, W, H * .5); p.lineTo(W, H); p.lineTo(0, H); p.closePath(); }], ['main', p => { p.moveTo(0, H * .8); p.bezierCurveTo(W * .3, H * .62, W * .6, H * .9, W, H * .74); p.lineTo(W, H); p.lineTo(0, H); p.closePath(); }]],
  // a desk from above: open notebook and a cup
  (W, H, u) => { const cx = W / 2, cy = H / 2; return [['far', rect(cx - u * .4, cy - u * .3, u * .56, u * .62, u * .02)], ['pale', rect(cx - u * .35, cy - u * .24, u * .46, u * .5, u * .01)], ...[0, 1, 2, 3, 4].map(i => ['main', rect(cx - u * .3, cy - u * .16 + i * u * .08, u * (.36 - (i % 3) * .06), u * .018, u * .009)]), ['main', circle(cx + u * .27, cy + u * .24, u * .15)], ['pale', circle(cx + u * .27, cy + u * .24, u * .105)], ['far', circle(cx + u * .27, cy + u * .24, u * .07)]]; },
  // a magazine page: headline, picture block, columns
  (W, H, u) => { const m = W * .12, w = W - m * 2; return [['main', rect(m, H * .1, w, H * .055)], ['main', rect(m, H * .175, w * .66, H * .055)], ['far', rect(m, H * .28, w, H * .3)], ['pale', circle(m + w * .7, H * .38, u * .09)], ['main', poly([m, H * .58], [m + w * .34, H * .38], [m + w * .62, H * .58])], ...[0, 1, 2, 3, 4, 5, 6].flatMap(i => [0, 1].map(c => ['far', rect(m + c * w * .53, H * .64 + i * H * .038, w * (.47 - ((i + c) % 4) * .03), H * .013)]))]; },
  // a window with its light on the wall
  (W, H, u) => { const x = W * .16, y = H * .16, w = u * .46, h = u * .62; return [['pale', rect(x, y, w, h)], ['main', rect(x + w / 2 - u * .008, y, u * .016, h)], ['main', rect(x, y + h * .46, w, u * .016)], ['far', poly([x + w * .5, y + h + H * .06], [W, H * .7], [W, H * .95], [x + w * .2, y + h + H * .18])], ['main', rect(0, H * .9, W, H * .1)]]; },
];

function paint(x, W, H, role, path, c, i) {
  const fill = role === 'far' ? c.far : role === 'pale' ? c.pale : c.main, u = Math.min(W, H), trace = () => { x.beginPath(); path(x); };
  x.save();
  if (STYLE === 'line' || STYLE === 'pencil') {
    x.lineWidth = u * (STYLE === 'line' ? .007 : .009); x.strokeStyle = c.main; x.lineCap = x.lineJoin = 'round';
    if (role !== 'far') { trace(); x.fillStyle = c.bg; x.fill(); }
    if (STYLE === 'line') { if (role === 'far') x.setLineDash([u * .03, u * .018]); trace(); x.stroke(); }
    else for (let k = 0; k < 2; k++) { x.setTransform(1, 0, 0, 1, ((i * 7 + k * 5) % 5 - 2) * u * .004, ((i * 3 + k * 7) % 5 - 2) * u * .004); x.globalAlpha = k ? .45 : .9; trace(); x.stroke(); }
  } else {
    if (STYLE === 'cut') { x.shadowColor = 'rgba(0,0,0,.28)'; x.shadowBlur = u * .035; x.shadowOffsetY = u * .018; }
    if (STYLE === 'sticker') { x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowOffsetX = x.shadowOffsetY = u * .014; x.lineWidth = u * .045; x.lineJoin = 'round'; x.strokeStyle = c.pale; trace(); x.stroke(); x.shadowColor = 'transparent'; }
    x.fillStyle = fill; trace(); x.fill();
  }
  x.restore();
}

/** A canvas holding sample picture number `seed`, w x h, on the tint pair [light, shade]. */
export function sampleCanvas([a, b], {w = 400, h = 600, seed = 0, ink = 'black', light = 'white'} = {}) {
  const k = Math.min(1, 520 / Math.max(w, h)) * Math.max(1, 220 / Math.max(w, h)), W = Math.max(8, Math.round(w * k)), H = Math.max(8, Math.round(h * k)), u = Math.min(W, H), n = Math.abs(Math.round(seed));
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), dark = lum(a) < .45;
  const col = dark ? {bg: b, far: a, main: light, pale: a === light ? b : light} : {bg: a, far: b, main: ink, pale: light};
  const g = x.createRadialGradient(W * .3, H * .2, 0, W * .3, H * .2, Math.hypot(W, H)); g.addColorStop(0, dark ? a : light); g.addColorStop(.35, col.bg); g.addColorStop(1, dark ? b : col.far);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // the doorway turns pale when it would swallow the person standing in it
  const swallowed = n % SCENES.length === 0 && /^#/.test(col.far) && /^#/.test(col.main) && Math.abs(lum(col.far) - lum(col.main)) < .3;
  SCENES[n % SCENES.length](W, H, u).map(([role, path]) => [swallowed && role === 'far' ? 'pale' : role, path]).forEach(([role, path], i) => paint(x, W, H, role, path, col, i));
  if (STYLE === 'dots') {
    const d = x.getImageData(0, 0, W, H).data, step = Math.max(4, Math.round(u / 56)), paper = dark ? b : a, dotColour = dark ? light : ink;
    x.fillStyle = paper; x.fillRect(0, 0, W, H); x.fillStyle = dotColour;
    for (let py = step / 2; py < H; py += step) for (let px = step / 2; px < W; px += step) { const j = ((py | 0) * W + (px | 0)) * 4, v = (.299 * d[j] + .587 * d[j + 1] + .114 * d[j + 2]) / 255, amount = dark ? v : 1 - v; if (amount > .06) { x.beginPath(); x.arc(px, py, step * .66 * Math.sqrt(amount), 0, Math.PI * 2); x.fill(); } }
  }
  return c;
}

/** The same picture as a data URL, for an SVG <image>. */
export function sampleArt(tint, opts = {}) {
  const key = JSON.stringify([tint, opts]);
  if (!cache.has(key)) cache.set(key, sampleCanvas(tint, opts).toDataURL('image/png'));
  return cache.get(key);
}
