"""The Phosphor theme's own shader transitions, and its colours for the shared ones.
Read by load_theme() in library/_shared/shader_transitions.py; that file explains the two shader families
and the helpers used here (ease, bell, luma, hash, getA, getB ...).

The look: a night terminal changing screens. A reticle locks on, the signal tears, the feed scrolls, cells decode,
rows are typed out, a scanline sweeps, a meter fills, a radar arm turns, blocks datamosh, the tube collapses and
powers back on, the phosphor keeps an afterimage. One acid lime on near-black; nothing strobes or flashes white.
They are written to read in 6-10 frames (0.2-0.33 s at 30 fps). The ids are shared with other themes so
storyboards keep working; what they look like here is Phosphor's own.

All original. Every transition is a pure function of the two frames, progress and the seed (exactly A at 0,
exactly B at 1). Colours are read from theme.json.
"""
import json
from pathlib import Path

_C = json.loads((Path(__file__).resolve().parents[1] / 'theme.json').read_text(encoding='utf-8'))['colors']
# Colours for the shared transitions (first rows) and this theme's own names.
PALETTE = {
    'BG': _C['maroon'], 'EDGE': _C['crimson'], 'ACCENT': _C['wine'], 'HEAT': _C['blush'], 'HOT': _C['ink'],
    'BACK': _C['stone'], 'GRID': _C['wine'], 'EDGE_MIX': 0., 'BACK_SHADE': 0., 'VIGNETTE': .35,      # mesh tiles: lime rims, a dim lime grid behind
    'NIGHT': _C['paper'], 'VOID': _C['maroon'], 'INK': _C['ink'], 'LIME': _C['crimson'], 'LIME2': _C['wine'], 'DEEP': _C['blush'], 'RULE': _C['rule'],
}

HELPERS = '''
float glide(float x) { x = clamp(x, 0., 1.); return 1. - pow(1. - x, 4.); }
float sway(float x) { x = clamp(x, 0., 1.); return x < .5 ? 4. * x * x * x : 1. - pow(2. - 2. * x, 3.) * .5; }
float fadeEnds(float x, float w) { return smoothstep(0., w, x) * (1. - smoothstep(1. - w, 1., x)); }   // 1 in the middle, 0 at both ends
vec2 zoomAt(vec2 uv, float z, vec2 c) { return c + (uv - c) / z; }
vec3 screen(vec3 c, vec3 light) { return 1. - (1. - c) * (1. - clamp(light, 0., 1.)); }
const vec2 FACE = vec2(.5, .44);                      // where a face usually is: reticle and radar centre here
float px1080() { return 1080. / resolution.x; }       // one output pixel, in px of a 1080-wide frame
float scan(vec2 uv) { return .5 + .5 * cos(6.2831853 * uv.y / ratio * 1080. / max(6., 3. * px1080())); }   // horizontal scanlines, 1 in the dark line
// A lime beam: `d` is the distance in px of a 1080-wide frame; a solid core and a soft glow.
vec3 beam(vec3 col, float d, float alpha) {
  float aa = .5 * px1080();
  col = screen(col, LIME * exp(-abs(d) / 26.) * .75 * alpha);
  return mix(col, LIME, (1. - smoothstep(3.5 - aa, 3.5 + aa, abs(d))) * alpha);
}
// The picture as it would look burnt into a lime phosphor.
vec3 phosphor(vec3 c) { float l = luma(c); return mix(VOID, mix(LIME2, LIME, smoothstep(.6, 1., l)), smoothstep(.08, .92, l)); }
'''

PIXEL, VERTEX, PARAMS = {}, {}, {}

# Reticle lock: four corner brackets rush in from the frame edges and lock on the face while the shot pushes in;
# on the lock the next shot decodes inside the reticle, which then blows out to the full frame.
PIXEL['soft_zoom'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float p = progress, on = fadeEnds(p, .07);
  float shut = glide(p / .42), open = ease((p - .55) / .45);
  vec2 lockHalf = vec2(.32, .32 * ratio + .045);
  vec2 centre = mix(mix(vec2(.5), FACE, shut), vec2(.5), open);
  vec2 hs = mix(mix(vec2(.52), lockHalf, shut), vec2(.57), open);
  vec2 d = abs(uv - centre) - hs;
  float sd = max(d.x, d.y / ratio) * 1080.;                             // < 0 inside the reticle
  float inbox = 1. - smoothstep(-px1080(), px1080(), sd);
  vec3 a = getA(zoomAt(uv, 1. + .22 * ease(p / .6), FACE));
  vec3 b = getB(zoomAt(uv, 1. + .14 * (1. - ease((p - .35) / .65)), FACE));
  vec3 outside_ = mix(a, b, smoothstep(.82, 1., p));
  outside_ = mix(outside_, outside_ * .36 + VOID * .3, on * (1. - smoothstep(.85, 1., p)));   // outside the lock goes dark
  outside_ *= 1. - .18 * on * scan(uv);
  vec2 cell = floor(uv * vec2(14., 14. / ratio));
  float got = max(step(hash(cell), clamp((p - .38) / .18, 0., 1.)) * step(.38, p), step(.56, p));
  vec3 in_ = mix(a, b, got);
  in_ = screen(in_, LIME * .4 * bell((p - .36) / .26) * step(.5, hash(cell + 9.)) * step(.36, p) * step(p, .62));
  vec3 col = mix(outside_, in_, inbox);
  vec2 q = abs(d) * vec2(1080., 1080. / ratio);                         // px to the nearest side line
  vec2 along = -d * vec2(1080., 1080. / ratio);
  float corner = max((1. - step(14., q.x)) * step(-14., along.y) * (1. - step(130., along.y)),
                     (1. - step(14., q.y)) * step(-14., along.x) * (1. - step(130., along.x)));
  col = screen(col, LIME * exp(-abs(sd) / 30.) * .22 * on);
  col = mix(col, RULE, (1. - smoothstep(1.5, 1.5 + px1080(), abs(sd))) * on);
  col = mix(col, LIME, corner * on);
  vec2 c = (uv - centre) * vec2(1080., 1080. / ratio);
  float cross_ = max((1. - step(4., abs(c.y))) * step(30., abs(c.x)) * (1. - step(84., abs(c.x))),
                     (1. - step(4., abs(c.x))) * step(30., abs(c.y)) * (1. - step(84., abs(c.y))));
  return mix(col, LIME, cross_ * step(.14, p) * step(p, .56));
}
'''

# Signal tear: the frame breaks into uneven bands that shove across to the next shot one after another, each seam
# dragging lime persistence behind it.
PIXEL['glide_left'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float p = progress, on = fadeEnds(p, .08);
  float v = uv.y * 11. + 2.4 * vnoise(vec2(uv.y * 17., 3.));
  float band = floor(v);
  float delay = .3 * hash(vec2(band, 5.)), t = sway((p - delay) / .7), speed = bell((p - delay) / .7);
  float x = uv.x + t, seam = (x - 1.) * 1080.;
  vec3 col = vec3(0.); float total = 0.;
  for (int i = 0; i < 12; i++) {
    float s = float(i) / 12., w = 1. - s;
    vec2 q = vec2(x - s * .09 * speed, uv.y);
    col += (q.x < 1. ? getA(q) : getB(q - vec2(1., 0.))) * w; total += w;
  }
  col /= total;
  vec2 g = vec2(x - .13 * speed, uv.y);
  vec3 ghost = g.x < 1. ? getA(g) : getB(g - vec2(1., 0.));
  col = screen(col, LIME * smoothstep(.4, .9, luma(ghost)) * min(1., speed * 1.3) * .85);
  col = beam(col, seam, min(1., speed * 2.) * step(.001, speed));
  col *= 1. - .3 * speed * scan(uv);
  return mix(col, LIME, step(.44, abs(fract(v) - .5)) * step(.68, hash(vec2(band, 21.))) * min(1., speed * 1.5) * on);
}
'''

# Feed scroll: the screen scrolls up in terminal line jumps, the lines just left burning on as a lime afterimage,
# a prompt bar with a block cursor riding the seam.
PIXEL['glide_up'] = HELPERS + '''
float feed(float x) { x = clamp(x, 0., 1.) * 5.; return (floor(x) + glide(fract(x) * 1.35)) / 5.; }
vec3 strip(float x, float y) { return y < 1. ? getA(vec2(x, y)) : getB(vec2(x, y - 1.)); }
vec3 transition(vec2 uv) {
  float p = progress, on = fadeEnds(p, .08), s = feed(p), y = uv.y + s;
  vec3 col = strip(uv.x, y);
  float burn = 0.;
  for (int i = 1; i <= 8; i++) {
    float was = feed(p - float(i) * .028);
    float l = luma(strip(uv.x, uv.y + was));
    burn = max(burn, smoothstep(.42, .9, l) * (1. - float(i) / 9.) * step(.002, s - was));
  }
  col = screen(col * (1. - .22 * on * scan(uv)), LIME * burn * .75 * on);
  float d = (y - 1.) / ratio * 1080.;
  float bar = (1. - step(46., abs(d))) * on;
  col = mix(col, VOID, bar * .94);
  col = mix(col, LIME, (1. - step(3., abs(abs(d) - 46.))) * on);
  float xpx = uv.x * 1080., typed = 100. + 560. * clamp(p * 1.6, 0., 1.);
  float chars = step(100., xpx) * step(xpx, typed) * (1. - step(10., abs(d))) * step(.2, hash(vec2(floor(xpx / 28.), 4.))) * step(6., mod(xpx, 28.));
  float cur = step(typed + 12., xpx) * step(xpx, typed + 42.) * (1. - step(26., abs(d)));
  float chev = step(36., xpx) * step(xpx, 62.) * (1. - step(6., abs(abs(d) - (62. - xpx) * .85)));
  col = mix(col, INK, chars * on);
  return mix(col, LIME, max(cur, chev) * on);
}
'''

# Matrix cell dissolve: the shot breaks into a character grid, columns raining down; each cell goes dark, shows a
# lime dot-matrix glyph, then prints the next shot.
PIXEL['focus_dissolve'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float p = progress;
  vec2 n = vec2(13., floor(13. / ratio / 1.3));
  vec2 g = uv * n, id = floor(g), f = fract(g);
  float start = .06 + .55 * (id.y / n.y * .55 + hash(vec2(id.x, 7.)) * .45) + hash(id) * .12;
  float k = (p - start) / .24;
  if (k <= 0.) {
    float soon = smoothstep(-.5, 0., k) * fadeEnds(p, .06);
    return mix(getA(uv), phosphor(getA(uv)), soon * .45 * step(.5, hash(id + 3.)));
  }
  if (k >= 1.) return getB(uv);
  vec2 m = (f - vec2(.16, .1)) / vec2(.68, .8) * vec2(3., 5.);
  vec2 cellDot = floor(m), df = fract(m) - .5;
  float inGlyph = step(0., m.x) * step(m.x, 3.) * step(0., m.y) * step(m.y, 5.);
  float lit = step(.5, hash(cellDot + id * 13. + floor(k * 4.) * 71.)) * inGlyph * step(max(abs(df.x), abs(df.y)), .4);
  float head = 1. - smoothstep(.1, .45, k);
  vec3 dark = mix(VOID, DEEP, .45 * head);
  vec3 cell = mix(dark, mix(LIME2 * .8, LIME, head), lit);
  cell = mix(cell, LIME, head * (1. - step(.1, f.y)));
  vec3 col = mix(getA(uv), cell, smoothstep(0., .2, k));
  return mix(col, screen(getB(uv), LIME * lit * .8), smoothstep(.62, 1., k));
}
'''

# Terminal wipe: the next shot is typed over the old one row by row, left to right in character steps, a lime
# block cursor at the head of every row and the fresh characters still glowing.
PIXEL['rule_wipe'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float p = progress, rows = 15., row = floor(uv.y * rows), f = fract(uv.y * rows);
  float t = clamp((p - row / (rows - 1.) * .45) / .55, 0., 1.);
  const float N = 18.;
  float head = floor(sway(t) * N + .001) / N;
  float live = step(.001, t) * step(t, .999);
  vec3 a = getA(uv), b = getB(uv);
  a = mix(a, a * .5, live);
  vec3 fresh = mix(b, phosphor(b), exp(-max(head - uv.x, 0.) * 6.) * live * .9);
  fresh *= 1. - .25 * live * scan(uv);
  vec3 col = mix(a, fresh, step(uv.x, head - 1e-5));
  float cur = step(head, uv.x) * step(uv.x, head + .85 / N) * step(.14, f) * step(f, .86) * live;
  col = screen(col, LIME * exp(-abs(uv.x - head - .4 / N) * 34.) * .35 * live);
  col = mix(col, LIME, cur);
  return mix(col, VOID, (1. - step(.04, f)) * live * .85);
}
'''

# Scanline sweep: a lime beam travels from the top; behind it the next shot is drawn out of a decaying phosphor
# with scanlines, ahead of it the old one jitters line by line.
PIXEL['rule_wipe_down'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float p = progress, on = fadeEnds(p, .08), edge = mix(-.03, 1.03, sway(p) * .7 + p * .3);
  float d = (uv.y - edge) / ratio * 1080.;
  if (d > 0.) {
    float near = exp(-d / 130.) * on;
    float jit = (hash(vec2(floor(uv.y / ratio * 90.), floor(p * 24.))) - .5) * .09 * near;
    vec3 a = getA(uv + vec2(jit, 0.)) * (1. - .35 * on * exp(-d / 420.));
    return beam(a, d, on);
  }
  float tail = exp(d / 420.) * on;
  vec3 b = getB(uv);
  vec3 col = mix(b, phosphor(b), clamp(tail * 1.3, 0., 1.));
  col *= 1. - .45 * tail * scan(uv);
  col = screen(col, LIME * exp(d / 90.) * .3 * on);
  return beam(col, d, on);
}
'''

# Segmented meter: the frame is a bank of level meters; each column fills from the bottom in hard segments, lime
# at the leading level, the next shot standing in below it. `cols` columns (4).
PARAMS['column_wipe'] = {'cols': 4.}
PIXEL['column_wipe'] = 'uniform float cols;\n' + HELPERS + '''
vec3 transition(vec2 uv) {
  float p = progress, n = max(1., floor(cols + .5)), i = min(floor(uv.x * n), n - 1.);
  float step_ = n > 1. ? .4 / (n - 1.) : 0.;
  float t = clamp((p - i * step_) / .6, 0., 1.);
  const float M = 24.;
  float level = floor(sway(t) * (M + 4.) + .001);
  float j = floor((1. - uv.y) * M), f = fract((1. - uv.y) * M);
  float live = step(.001, t) * step(t, .999);
  float gx = fract(uv.x * n), side = min(gx, 1. - gx) / n * 1080.;
  float body = step(11., side) * step(.14, f) * step(f, .86);
  float inner = step(15., side) * step(.21, f) * step(f, .79);
  vec3 a = getA(uv), b = getB(uv), col;
  float age = level - 1. - j;                                            // 0 = the segment just lit
  if (age >= 4.) col = b;
  else if (age >= 0.) {
    vec3 seg = age < 1. ? LIME : mix(screen(b, DEEP), phosphor(b), 1. - age / 4.);
    col = mix(VOID, seg, body);
  } else col = mix(mix(a, a * .4, live), RULE, body * (1. - inner) * live * .8);    // the empty segments, outlined
  return mix(col, VOID, (1. - step(5., side)) * step(.5 / n, uv.x) * step(uv.x, 1. - .5 / n) * fadeEnds(p, .1));
}
'''

# Radar sweep: an arm pivoting on the face turns once round the frame, laying down the next shot behind it with a
# phosphor wedge, range rings and ticks while it travels.
PIXEL['iris_soft'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float p = progress, on = fadeEnds(p, .09);
  vec2 v = vec2(uv.x - FACE.x, (uv.y - FACE.y) / ratio);
  float r = length(v), phi = fract(atan(v.x, -v.y) / 6.2831853 + 1.);
  float s = mix(-.002, 1.002, sway(p) * .6 + p * .4);
  float behind = s - phi;
  vec3 col;
  if (behind > 0.) {
    vec3 b = getB(zoomAt(uv, 1. + .05 * (1. - ease(p)), FACE));
    float tail = exp(-behind * 6.) * on;
    col = mix(b, phosphor(b), clamp(tail * 1.2, 0., 1.));
    col = screen(col, LIME * tail * .22);
  } else col = mix(getA(uv), getA(uv) * .45 + VOID * .3, on);
  float ring = 1. - smoothstep(1.5, 1.5 + px1080(), abs(fract(r / .22 + .5) - .5) * .22 * 1080.);
  float ticks = step(abs(r - .44) * 1080., 18.) * step(abs(fract(phi * 72.) - .5), .12);
  col = mix(col, LIME, max(ring * .5, ticks) * on);
  float arm = abs(fract(behind + .5) - .5) * 6.2831853 * r * 1080.;
  col = beam(col, arm, on);
  return mix(col, LIME, (1. - step(14., r * 1080.)) * on);
}
'''

# Datamosh: macroblocks go stale and drag left along their motion vectors, then get overwritten by the next shot
# from right to left, lime keyframe blocks marking the front.
PIXEL['paper_slide'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float p = progress;
  vec2 g = vec2(9., floor(9. / ratio)), id = floor(uv * g);
  if (hash(id + 31.) > .6) { g *= 2.; id = floor(uv * g) + 200.; }
  vec2 c = (floor(uv * g) + .5) / g;
  float th = .16 + .6 * mix(hash(id), 1. - c.x, .55);
  float k = p - th;
  vec2 v = vec2(.12 + .35 * hash(id + 3.), (hash(id + 8.) - .5) * .06);
  if (k < 0.) {
    float s = smoothstep(-.15, 0., k);
    vec3 col = getA(mix(uv, c, s * .6) + v * s * s);
    return mix(col, phosphor(col), s * .6 * step(.5, hash(id + 5.)));
  }
  float b = 1. - smoothstep(0., .2, k);
  vec3 col = getB(mix(uv, c, b * b * .5) + v * b * .7);
  col = mix(col, phosphor(col), b * .8 * step(.35, hash(id + 12.)));
  float key = (1. - smoothstep(.02, .09, k)) * step(.72, hash(id + 17.));
  col = mix(col, LIME, key);
  vec2 f = fract(uv * g);
  float line = max(step(f.x, .04), step(f.y, .04));
  return mix(col, LIME, line * b * step(.5, hash(id + 23.)));
}
'''

# CRT power cycle: the tube collapses the shot to a lime line, the line pulls short, then powers back on and opens
# into the next shot. Dark around the line: no flash.
PIXEL['page_turn'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float p = progress;
  bool second = p >= .5;
  float q = second ? (1. - p) * 2. : p * 2.;                             // 0 full picture .. 1 gone
  float vy = clamp(q / .76, 0., 1.), hx = clamp((q - .72) / .28, 0., 1.);
  float sy = mix(1., .005, glide(vy * .8) / glide(.8));
  float sx = mix(1., .08, ease(hx));
  vec2 s = vec2((uv.x - .5) / sx + .5, (uv.y - .5) / sy + .5);
  float on = smoothstep(0., .12, q);
  vec2 d = vec2((abs(uv.x - .5) - .5 * sx) * 1080., (abs(uv.y - .5) - .5 * sy) / ratio * 1080.);
  float outside = length(max(d, 0.));
  vec3 col = VOID * (1. - .3 * scan(uv));
  if (inside(s) > .5) {
    vec3 img = second ? getB(s) : getA(s);
    img = mix(img, phosphor(img), smoothstep(.05, .65, vy) * .88);
    img *= 1. - .35 * on * scan(uv);
    col = mix(img, LIME, pow(vy, 5.));
  } else col = screen(col, LIME * exp(-outside / 34.) * .8 * smoothstep(.2, .8, vy) * (1. - .5 * hx));
  float rim = (1. - smoothstep(2.5, 2.5 + px1080(), abs(max(d.x, d.y)))) * on;
  return mix(col, LIME, rim);
}
'''

# Phosphor persistence: the old shot burns into the lime phosphor, its highlights dragging down, and the afterimage
# is still glowing while the next shot comes up underneath.
PIXEL['light_sweep'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float p = progress, on = fadeEnds(p, .06);
  float burn = smoothstep(0., .3, p), come = ease((p - .34) / .46), die = 1. - smoothstep(.55, 1., p);
  vec3 a = getA(uv);
  vec3 base = mix(a, phosphor(a) * mix(1., .4, smoothstep(.2, .5, p)), burn);
  base = mix(base, getB(uv), come);
  float ghost = 0.;
  float len = .2 * ease(p / .8);
  for (int i = 0; i < 28; i++) {
    float t = float(i) / 28.;
    float l = luma(getA(uv - vec2(0., t * len * ratio * 1.4)));
    ghost = max(ghost, smoothstep(.5, .92, l) * (1. - t));
  }
  base = screen(base, mix(LIME2, LIME, ghost) * ghost * burn * die * .78);
  return base * (1. - .3 * on * scan(uv));
}
'''
