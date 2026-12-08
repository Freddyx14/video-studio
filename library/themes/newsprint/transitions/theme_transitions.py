"""Newsprint theme ("signal press") shader transitions, and its colours for the shared ones.
Read by load_theme() in library/_shared/shader_transitions.py; that file explains the two shader families
and the helpers used here (ease, bell, hash, vnoise, getA, getB ...).

The look: paper and press on a desk. Pictures are cards, tickets and sheets: they are whipped, dropped, torn,
stamped on, swiped over with red marker or broken into halftone dots, and they land with an elastic overshoot and
a tilt that wobbles out. One signal red. Written to read in 7-12 frames (0.23-0.4 s at 30 fps).
Colours are read from ../theme.json.

All original. Every transition is a pure function of the two frames and progress (exactly A at 0, exactly B
at 1); the only randomness is the engine's integer hash. Ids are shared with older storyboards.
"""
import json
from pathlib import Path

_T = json.loads((Path(__file__).resolve().parent.parent / 'theme.json').read_text(encoding='utf8'))['colors']      # the theme's single source of truth

# Colours for the shared transitions (first two rows) and this theme's own names.
PALETTE = {
    'BG': _T['paper'], 'EDGE': _T['card'], 'ACCENT': _T['crimson'], 'HEAT': _T['blush'], 'HOT': _T['card'],
    'BACK': _T['crimson'], 'GRID': _T['ink'], 'EDGE_MIX': 1., 'BACK_SHADE': 1., 'VIGNETTE': .0,       # mesh tiles: white card edges, red printed backs
    'PAPER': _T['paper'], 'STONE': _T['stone'], 'INK': _T['ink'], 'RED': _T['crimson'], 'WINE': _T['wine'], 'CARD': _T['card'],
}

# Behind the shared 3D transitions: a sheet of newsprint with a halftone dot field growing toward the bottom.
BACKDROP = '''
vec3 transition(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y / ratio) * 34.;
  q = mat2(.7071, -.7071, .7071, .7071) * q;
  float r = .08 + .3 * smoothstep(.2, 1.05, uv.y);
  float dot_ = 1. - smoothstep(r - .07, r + .07, length(fract(q) - .5));
  return mix(BG, GRID, dot_ * .3);
}
'''

HELPERS = '''
// The theme's curves. spring: an arrival that overshoots and settles, exactly 0 at 0 and 1 at 1.
float spring(float x) { x = clamp(x, 0., 1.); return 1. - exp(-6.5 * x) * cos(9.5 * x) * (1. - x); }
float sway(float x) { x = clamp(x, 0., 1.); return x < .5 ? 4. * x * x * x : 1. - pow(2. - 2. * x, 3.) * .5; }
float ends(float x, float w) { return smoothstep(0., w, x) * (1. - smoothstep(1. - w, 1., x)); }       // 1 in the middle, 0 at both ends
vec2 zoomAt(vec2 uv, float z, vec2 c) { return c + (uv - c) / z; }
vec2 W() { return vec2(1080., 1080. / ratio); }                          // the frame in px of a 1080-wide picture
vec2 turn(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
float box(vec2 p, vec2 half_, float r) { vec2 d = abs(p) - half_ + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
float fill(float d) { float aa = 540. / resolution.x; return 1. - smoothstep(-aa, aa, d); }             // d in px: 1 inside
vec3 pulp(vec2 uv) { return PAPER * (1. - .035 * vnoise(uv * W() / 5.) - .02 * vnoise(uv * W() / 60.)); }
// Distance (px) from the centre of the dot of a screen with `cell` px pitch, turned by `a`.
float screenDist(vec2 px, float cell, float a) { vec2 q = turn(px, a) / cell; return length(fract(q) - .5) * cell; }
vec2 screenCentre(vec2 px, float cell, float a) { vec2 q = turn(px, a) / cell; return turn((floor(q) + .5) * cell, -a); }
const vec2 FACE = vec2(.5, .44);
'''

PIXEL, VERTEX, PARAMS = {}, {}, {}

# Spring punch: A punches in with a twist and a radial smear; B arrives oversized and springs onto the desk,
# dipping past full size (its white card edge and the paper show for a beat) and wobbling level.
PIXEL['soft_zoom'] = HELPERS + '''
vec3 shotA(vec2 uv, float p) {
  float u = clamp(p / .36, 0., 1.), k = u * u;
  vec2 d = turn((uv - FACE) * W(), -.07 * k) / W();
  vec3 c = vec3(0.);
  for (int i = 0; i < 20; i++) c += getA(FACE + d / (1. + .42 * k + .16 * k * float(i) / 20.));
  return c / 20.;
}
vec3 shotB(vec2 uv, float p) {
  float u = clamp((p - .32) / .68, 0., 1.), left = 1. - spring(u);
  float s = 1. + .4 * left, a = .085 * left, soft = .13 * max(left - .25, 0.);
  vec2 px = turn((uv - .5) * W(), -a) / s;
  vec3 c = vec3(0.);
  for (int i = 0; i < 20; i++) c += getB(.5 + px / W() / (1. + soft * float(i) / 20.));
  c /= 20.;
  float d = box(px, W() * .5, 0.) * s, on = ends(u, .06);
  vec3 ground = pulp(uv) * (1. - .28 * on * exp(-max(d - 26., 0.) / 40.));
  vec3 edged = mix(ground, CARD, fill(d - 26. * on));
  return mix(edged, c, fill(d));
}
vec3 transition(vec2 uv) {
  float m = smoothstep(.31, .37, progress);
  return m <= 0. ? shotA(uv, progress) : m >= 1. ? shotB(uv, progress) : mix(shotA(uv, progress), shotB(uv, progress), m);
}
'''

# Card whip: B is a white-edged print flung onto the desk over A; it overshoots, swings level and fills the frame.
# A is knocked back and aside. `from_` is the side B comes from.
WHIP = HELPERS + '''
vec3 scene(vec2 uv, float p, vec2 from_, float tilt) {
  float e = spring(p * .5 + p * p * .5), left = 1. - e, k = ease(p);
  // A: shrinks onto the paper and is shoved along
  float sa = 1. - .16 * k;
  vec2 pa = turn((uv - .5 + from_ * .22 * k) * W(), tilt * .45 * k) / sa;
  float da = box(pa, W() * .5, 0.);
  vec3 col = pulp(uv);
  col = mix(col, col * .72, fill(box(pa - vec2(14., 24.), W() * .5, 20.) - 10.) * .7);
  col = mix(col, getA(.5 + pa / W()) * (1. - .22 * k), fill(da));
  // B: the print that lands on top, larger than the frame while it swings so the overshoot shows no gap
  float s = 1. + 2.4 * max(-left, 0.) + .1 * max(-left, 0.);
  vec2 pb = turn((uv - .5 - from_ * 1.18 * left) * W(), -tilt * left) / s;
  float border = 30. * ends(p, .05), db = box(pb, W() * .5, 0.) * s;
  col *= 1. - .34 * ends(p, .08) * exp(-max(db - border, 0.) / 55.);
  col = mix(col, CARD, fill(db - border));
  return mix(col, getB(.5 + pb / W()), fill(db));
}
vec3 whip(vec2 uv, vec2 from_, float tilt) {
  float p = progress, blur = .07 * ends(p, .1) * (1. - smoothstep(.25, .6, p));
  vec3 c = vec3(0.);
  for (int i = 0; i < 14; i++) c += scene(uv, clamp(p + blur * (float(i) / 14. - .5), 0., 1.), from_, tilt);
  return c / 14.;
}
'''
PIXEL['glide_left'] = WHIP + 'vec3 transition(vec2 uv) { return whip(uv, vec2(1., 0.), .17); }\n'
PIXEL['glide_up'] = WHIP + 'vec3 transition(vec2 uv) { return whip(uv, vec2(0., 1.), -.13); }\n'

# Halftone dissolve: A breaks into a print of big dots on newsprint, the dots re-ink to B in a diagonal run,
# and B sharpens out of them. A red plate flashes through the dots as they change.
PIXEL['focus_dissolve'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float p = progress, env = bell(p);
  float cell = mix(8., 54., pow(env, .8)), a = .26;
  vec2 px = uv * W(), c = screenCentre(px, cell, a), cuv = clamp(c / W(), 0., 1.);
  float turnAt = .34 + .32 * (cuv.x * .45 + cuv.y * .55);                 // when this dot is re-inked
  float swap = step(turnAt, p), near = exp(-pow((p - turnAt) / .045, 2.));
  vec3 ink = swap > .5 ? getB(cuv) : getA(cuv);
  float dark = clamp(1.12 - luma(ink), .16, 1.);
  float r = cell * (.17 + .32 * sqrt(dark)) * (1. + .12 * near);
  float aa = 540. / resolution.x;
  float m = 1. - smoothstep(r - aa, r + aa, screenDist(px, cell, a));
  vec3 dotInk = mix(clamp(luma(ink) + (ink - luma(ink)) * 1.35, 0., 1.) * .88, RED, near * .92);
  vec3 printed = mix(pulp(uv), dotInk, m);
  vec3 plain = swap > .5 ? getB(uv) : getA(uv);
  return mix(plain, printed, smoothstep(.04, .42, env));
}
'''

# Red marker swipe: fat marker strokes scrawl across the frame one after another; each stroke's tail follows and
# leaves B behind it. Rough edges, round nibs, streaks along the stroke.
MARKER = HELPERS + '''
vec3 marker(vec2 uv, bool down, float rows) {
  float p = progress;
  float x = down ? uv.y : uv.x, y = down ? uv.x : uv.y;
  float long_ = down ? 1920. : 1080., across = down ? 1080. : 1920.;
  float wob = (vnoise(vec2(x * 5., floor(y * rows) * 3.)) - .5) * .22 + (x - .5) * .3;
  float yr = clamp(y * rows + wob * (1. - step(.999, y)), 0., rows - .001);
  float i = floor(yr), fy = fract(yr);
  float lag = rows > 1. ? i / (rows - 1.) * .2 : 0.;
  float h = sway((p - lag) / .46), t = sway((p - lag - .34) / .46);
  float nib = .1 * pow(abs(2. * fy - 1.), 2.6);
  float rough = (vnoise(vec2(y * across / 14., i * 9.)) - .5) * .035 + (vnoise(vec2(y * across / 55., i * 4.)) - .5) * .05;
  float head = mix(-.24, 1.3, h) - nib + rough, tail = mix(-.26, 1.3, t) - nib * .7 + rough * 1.7;
  vec2 shift = down ? vec2(0., 1.) : vec2(1., 0.);
  float aa = 1.3 / long_;
  vec3 a = getA(uv), b = getB(zoomAt(uv, 1. + .09 * (1. - spring((p - .3) / .7)) * step(.3, p) + .09 * (1. - step(.3, p)), vec2(.5)));
  float streak = vnoise(vec2(y * across / 7., i * 17.)) * .6 + vnoise(vec2(y * across / 22. + 40., x * 3.)) * .4;
  vec3 red = mix(RED, WINE, smoothstep(.55, .85, streak) * .75);
  red = mix(red, PAPER, smoothstep(.76, .9, vnoise(vec2(y * across / 5., x * 9. + i))) * smoothstep(.1, 0., head - x) * .55);   // dry nib
  vec3 col = mix(a * (1. - .3 * ends(p, .06) * exp(-max(x - head, 0.) * 22.)), red, smoothstep(aa, -aa, x - head));
  return mix(col, b, smoothstep(aa, -aa, x - tail));
}
'''
PIXEL['rule_wipe'] = MARKER + 'vec3 transition(vec2 uv) { return marker(uv, false, 5.); }\n'
PIXEL['rule_wipe_down'] = MARKER + 'vec3 transition(vec2 uv) { return marker(uv, true, 4.); }\n'

# Ticket drop: B is cut into `cols` tickets (4) that fall into place one after another, each bouncing past its
# spot and swinging straight, white card edge and a perforated stub above.
PARAMS['column_wipe'] = {'cols': 4.}
PIXEL['column_wipe'] = 'uniform float cols;\n' + HELPERS + '''
vec3 transition(vec2 uv) {
  float p = progress, n = max(1., floor(cols + .5)), wide = 1080. / n, tall = 1080. / ratio;
  vec2 px = uv * W();
  vec3 col = getA(zoomAt(uv, 1. + .06 * ease(p), vec2(.5))) * (1. - .3 * ease(p));
  float step_ = n > 1. ? .38 / (n - 1.) : 0.;
  for (int k = 0; k < 24; k++) {
    if (float(k) >= n) break;
    float i = float(k), t = clamp((p - i * step_) / .62, 0., 1.);
    if (t <= 0.) continue;
    float e = spring(t * .35 + t * t * .65), left = 1. - e, on = ends(t, .06);
    float sign_ = mod(i, 2.) < .5 ? 1. : -1.;
    vec2 centre = vec2((i + .5) * wide, tall * .5 - left * (tall + 160.));
    vec2 q = turn(px - centre, -sign_ * .13 * left);
    float stub = 330. * on;
    float d = box(q + vec2(0., stub * .5), vec2(wide * .5 + 4. + 8. * on, (tall + stub) * .5 + 4. + 8. * on), 22. * on);
    if (q.y < -tall * .5 - stub * .5) d = max(d, 15. - length(vec2(mod(q.x, 44.) - 22., q.y + tall * .5 + stub)));
    col *= 1. - .34 * on * exp(-max(d, 0.) / 26.) * (1. - fill(d));
    float perf = fill(length(vec2(mod(q.x, 30.) - 15., q.y + tall * .5 + 6.)) - 6.) * on;
    float band = fill(box(q + vec2(0., tall * .5 + stub * .55), vec2(wide * .5 - 26., 30.), 8.)) * on;
    vec3 card = mix(CARD, RED, band);
    card = mix(card, STONE * .8, perf);
    float inner = fill(max(abs(q.x) - wide * .5, abs(q.y) - tall * .5) - 4. - 5. * (1. - on));
    vec3 face = mix(card, getB((q + vec2((i + .5) * wide, tall * .5)) / W()), inner);
    col = mix(col, face, fill(d));
  }
  return col;
}
'''

# Dot iris: halftone dots swell out from where the face is, each one a window onto B with a red rim, until they
# merge and fill the frame.
PIXEL['iris_soft'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float p = progress, cell = 84., a = .785398;
  vec2 px = uv * W(), c = screenCentre(px, cell, a);
  float far = length(vec2(.5, (1. - FACE.y) / ratio));
  float dist = length(vec2(c.x / 1080. - FACE.x, c.y / 1080. - FACE.y / ratio)) / far;
  float t = clamp((p * 1.62 - min(dist, 1.1) * .58) / .94, 0., 1.);
  float r = cell * .76 * (t + .28 * sin(PI * t) * t);                     // past full and back
  if (p >= 1.) r = cell;
  float d = screenDist(px, cell, a) - r, grown = step(.001, t);
  float rim = 13. * (1. - smoothstep(.72, 1., t)) * smoothstep(0., .08, t);
  vec3 A = getA(zoomAt(uv, 1. + .05 * ease(p), FACE)), B = getB(zoomAt(uv, 1. + .1 * (1. - spring(p)), FACE));
  vec3 col = mix(A, RED, fill(d - rim) * grown);
  return mix(col, B, fill(d) * grown);
}
'''

# Paper tear: A splits down a ragged line from the top, the two halves swing away on their lower corners and
# fly off, white torn fibres along both edges; B springs up underneath.
PIXEL['paper_slide'] = HELPERS + '''
float seam(float y) { return .5 + (y - .5) * .13 + (vnoise(vec2(y * 9., 2.)) - .5) * .1 + (vnoise(vec2(y * 55., 5.)) - .5) * .024 + (vnoise(vec2(y * 240., 8.)) - .5) * .008; }
// One half of A in its own coordinates: side -1 is the left piece, 1 the right. Returns the distance (px) inside it.
vec2 place(vec2 uv, float side, float p) {
  float open = sway(p / .5), fly = pow(clamp((p - .22) / .74, 0., 1.), 2.1);
  vec2 pivot = vec2(.5 + side * .5, 1.) * W();
  vec2 px = uv * W() - vec2(side * (30. * open + 1150. * fly), 260. * fly);
  return (pivot + turn(px - pivot, -side * (.13 * open + .42 * fly))) / W();
}
float inHalf(vec2 q, float side) {
  float edge = (q.x - seam(q.y)) * side * 1080.;
  float frame = min(min(q.x, 1. - q.x) * 1080., min(q.y, 1. - q.y) * 1080. / ratio);
  return min(edge, frame + .75);
}
vec3 transition(vec2 uv) {
  float p = progress;
  if (p <= 0.) return getA(uv);
  float on = smoothstep(0., .1, p);
  vec3 col = getB(zoomAt(uv, 1. + .13 * (1. - spring((p - .1) / .9)), FACE));
  for (int k = 0; k < 2; k++) {
    float side = k == 0 ? -1. : 1.;
    vec2 sh = place(uv - vec2(.014, .018) * on, side, p);
    col *= 1. - .3 * on * smoothstep(-34., 20., inHalf(sh, side));
  }
  for (int k = 0; k < 2; k++) {
    float side = k == 0 ? -1. : 1.;
    vec2 q = place(uv, side, p);
    float d = inHalf(q, side), edge = (q.x - seam(q.y)) * side * 1080.;
    float fibre = (16. + 30. * vnoise(vec2(q.y * 70., side * 7. + 11.)) + 12. * vnoise(vec2(q.y * 320., side))) * on;
    vec3 sheet = mix(getA(q), mix(CARD, STONE, .5 * vnoise(q * W() / 3.)), (1. - smoothstep(fibre - 2., fibre + 2., edge)) * on);
    col = mix(col, sheet, smoothstep(-.8, .8, d));
  }
  return col;
}
'''

# Calendar tear-off: A is today's sheet. It tugs, rips from its binding along a ragged top edge, swings and
# drops off the desk; B is the sheet underneath, springing up under the red binding bar.
PIXEL['page_turn'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float p = progress;
  if (p <= 0.) return getA(uv);
  float tug = sway(p / .34), fall = pow(clamp((p - .26) / .74, 0., 1.), 2.);
  float on = smoothstep(0., .12, p), tall = 1080. / ratio;
  vec2 pivot = vec2(930., 90.), px = uv * W();
  vec2 move = vec2(-130. * fall, 34. * tug + (tall + 520.) * fall);
  float ang = -(.11 * tug + .5 * fall);
  vec2 q = pivot + turn(px - move - pivot, -ang);
  vec2 qs = pivot + turn(px - move - vec2(22., 40.) * on - pivot, -ang);
  float teeth = (22. * abs(fract(q.x / 46.) - .5) * 2. + 26. * vnoise(vec2(q.x / 38., 3.))) * on;
  float top = 118. * on + teeth;
  float d = max(box(q - W() * .5, W() * .5 + .75, 0.), top - q.y);
  float ds = max(box(qs - W() * .5, W() * .5, 0.), top - qs.y);
  vec3 col = getB(zoomAt(uv, 1. + .1 * (1. - spring((p - .2) / .8)), FACE));
  col *= 1. - .32 * on * (1. - smoothstep(-30., 44., ds));
  vec3 sheet = getA(q / W());
  sheet = mix(sheet, CARD, (1. - smoothstep(top + 9., top + 12., q.y)) * on);
  col = mix(col, sheet, fill(d));
  // the binding bar the sheets hang from, with two rings; it leaves upward at the end
  float h = 118. * smoothstep(0., .12, p) * (1. - sway((p - .72) / .28));
  float bar = fill(px.y - h);
  col *= 1. - .26 * exp(-max(px.y - h, 0.) / 24.) * step(1., h) * (1. - bar);
  vec3 binding = mix(RED, WINE, step(h - 12., px.y));
  vec2 ring = vec2(abs(px.x - 540.) - 300., px.y - h + 62.);
  binding = mix(binding, INK, fill(length(ring) - 23.));
  binding = mix(binding, CARD, fill(box(ring + vec2(0., 34.), vec2(8., 42.), 8.)));
  return mix(col, binding, bar * step(1., h));
}
'''

# Stamp slam: a red rubber stamp (double border, -6 degrees) slams down on A; where it prints, B is there. The
# desk jolts, ink spatters, and the stamp's window springs open until it is the whole frame.
PIXEL['light_sweep'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float p = progress;
  if (p <= 0.) return getA(uv);
  float down = clamp(p / .34, 0., 1.), hit = clamp((p - .34) / .66, 0., 1.), grow = pow(clamp((p - .52) / .48, 0., 1.), 2.2);
  float jolt = step(.34, p) * exp(-hit * 11.) * (1. - hit);
  vec2 shake = vec2(sin(hit * 71.), cos(hit * 53.)) * 24. * jolt;
  float s = mix(2.7, 1., down * down * down) - .1 * jolt + 5.4 * grow;
  float alpha = smoothstep(0., .6, down);
  vec2 px = uv * W() + shake - W() * vec2(.5, .46);
  vec2 q = turn(px, .105 + (1. - down) * .3);
  vec2 half_ = vec2(405., 285.) * s;
  float thick = s * (1. - .55 * grow);
  float d = box(q, half_, 54. * s);
  float outer = fill(abs(d + 19. * thick) - 19. * thick);
  float inner = fill(abs(d + 66. * thick) - 7. * thick);
  float window_ = fill(d + 86. * thick);
  vec2 base = .5 + (uv - .5) / (1. + .035 * jolt) + shake / W();
  vec3 A = getA(clamp(base, 0., 1.)) * (1. - .22 * alpha);
  float lift = (1. - down) * 90. + 10.;
  A *= 1. - .26 * alpha * (1. - smoothstep(-20., 60., box(turn(px - vec2(lift * .5, lift), .105), half_, 54. * s))) * (1. - hit);
  vec3 B = getB(zoomAt(clamp(base, 0., 1.), 1. + .12 * (1. - spring(hit)), FACE));
  float printed = step(.34, p);
  float worn = 1. - .55 * smoothstep(.66, .86, vnoise(uv * W() / 9.)) * vnoise(uv * W() / 140.) * (1. - grow);
  vec3 col = mix(A, B, window_ * printed);
  col = mix(col, RED, window_ * (1. - printed) * .2 * alpha);
  // two ink bars inside the stamp while it is coming down: a stamp, not a frame
  float bars = fill(box(q - vec2(0., -30. * s), vec2(280., 46.) * s, 10. * s)) + fill(box(q - vec2(0., 78. * s), vec2(190., 24.) * s, 8. * s));
  col = mix(col, RED, min(bars, 1.) * alpha * worn * (1. - smoothstep(0., .2, hit)));
  col = mix(col, RED, min(outer + inner, 1.) * alpha * worn * .98);
  // spatter thrown off at the hit
  vec2 cell = floor(q / 62.);
  vec2 at = (cell + .5 + (hash2(cell) - .5) * .6) * 62.;
  float out_ = box(at, half_, 54. * s);
  float size = 15. * pow(hash(cell + 31.), 3.) * step(.55, hash(cell + 7.)) * step(20., out_) * exp(-out_ / 110.);
  float fly = printed * (1. - smoothstep(.25, .6, hit));
  col = mix(col, RED, fill(length(q - at) - size * 1.4) * step(.5, size) * fly);
  return col;
}
'''
