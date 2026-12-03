"""The collage theme's own shader transitions. Read by load_theme() in library/_shared/shader_transitions.py; that file
explains the pixel family and the helpers used here (ease, bell, hash, vnoise, getA, getB ...).

The look: a hand-made paper collage being built and torn up on a table. The next shot arrives as paper: a rip, a strip
of tape, scraps slapped down one by one, a page peeled back, letter tiles shuffled, scissors cutting through, a sticker,
a crumpled ball, a smear of glue, a polaroid dropped on the table. Every piece of paper has a thin white fibre rim and a
soft shadow; they move on a STEPPED clock (about 12 steps a second at 0.3 s) with a little jitter, so it feels like
stop-motion, and the entrances overshoot. No flashes, no glow, no halftone, no green. Colours are the theme's
(theme.json): paper, stone, clay (kraft), card (white), ink, crimson (the one loud accent), sun.

All original. Each is a pure function of the two frames and progress (exactly A at 0, exactly B at 1); the only
randomness is the engine's integer hash of cell ids.
"""
import json as _json
import pathlib as _pl

_C = _json.loads((_pl.Path(__file__).resolve().parent.parent / 'theme.json').read_text(encoding='utf8'))['colors']   # one source of truth


def _mix(a, b, t):
    ca, cb = (int(a[i:i + 2], 16) for i in (1, 3, 5)), (int(b[i:i + 2], 16) for i in (1, 3, 5))
    return '#' + ''.join(f'{round(x * (1 - t) + y * t):02X}' for x, y in zip(ca, cb))


PALETTE = {
    'BG': _C['paper'], 'EDGE': _C['card'], 'ACCENT': _C['crimson'], 'HEAT': _C['sun'], 'HOT': _C['card'],
    'PAPER': _C['paper'], 'STONE': _C['stone'], 'KRAFT': _C['clay'], 'CARD': _C['card'], 'INK': _C['ink'], 'CRIMSON': _C['crimson'], 'SUN': _C['sun'],
    'TAPE': _mix(_C['clay'], _C['card'], .38),
}

HELPERS = '''
// The theme's stepped clock: 7 steps over the transition (about 12 steps a second at 0.3 s). `sp` is the progress held
// on that clock; `tk` is the step number, used to re-roll jitter.
float sp() { return min(floor(progress * 7.) / 6., 1.); }
float tk() { return floor(progress * 7.); }
float outBack(float u) { u = clamp(u, 0., 1.); float x = u - 1.; return 1. + 2.70158 * x * x * x + 1.70158 * x * x; }   // 0 -> 1 with an overshoot
float outCubic(float u) { u = clamp(u, 0., 1.); return 1. - pow(1. - u, 3.); }
float sway(float x) { x = clamp(x, 0., 1.); return x < .5 ? 4. * x * x * x : 1. - pow(2. - 2. * x, 3.) * .5; }
float FH() { return 1080. / ratio; }                                        // frame height in px of a 1080-wide frame
vec2 PX(vec2 uv) { return vec2(uv.x * 1080., uv.y * FH()); }
vec2 UV(vec2 px) { return vec2(px.x / 1080., px.y / FH()); }
vec2 rot(vec2 p, float deg) { float a = radians(deg), c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
// A torn line's wander in px along coordinate x: coarse swell plus fine teeth.
float jag(float x, float k) { return (vnoise(vec2(x / 5., k)) - .5) * 9. + (vnoise(vec2(x / 37., k + 7.)) - .5) * 24.; }
float fib(vec2 px) { return vnoise(px / 2.4); }
vec3 grain(vec3 c, vec2 px) { return c * (.955 + .09 * (vnoise(px / 3.) * .6 + vnoise(px / 17.) * .4)); }
// Lay one piece of paper on `under`. d = signed distance in px from the piece's edge (negative inside). A soft shadow
// falls outside it, a white fibre rim hugs its edge, then the paper itself.
vec3 lay(vec3 under, vec3 content, float d, vec2 px, float sh) {
  under *= 1. - .36 * sh * exp(-max(d - 2., 0.) / 11.);
  float rw = 2.2 + 3.4 * fib(px);
  float rim = smoothstep(-.8, .8, d) * (1. - smoothstep(rw - .9, rw, d));
  under = mix(under, CARD, rim * .97);
  return mix(under, content, smoothstep(.8, -.8, d));
}
'''

PIXEL, VERTEX, PARAMS = {}, {}, {}

# A rip: the sheet is torn off from the top of the frame to the bottom along a tilted ragged line. The strip that was
# torn away hangs above the tear, its paper back showing; A below has a white fibre rim; the next shot lies beneath.
PIXEL['tear_rip'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float s = sp(), H = FH(); vec2 px = PX(uv);
  float v = px.y - (px.x - 540.) * .18;
  float front = mix(-210., H + 330., mix(s, sway(s), .55));
  float on = bell(s), g = 80. * on, FW = 240. * pow(on, .7);
  float d = v - front;
  vec3 col = getB(uv);
  float dA = (g * .5 - d) + jag(px.x, 3.);                                  // distance outside A (A lives below the tear)
  float dS = max(-(g * .5 + FW) - d, d + g * .5 + jag(px.x, 11.));          // the torn-off strip hanging above
  float crease = smoothstep(0., FW, -(d + g * .5));                         // 0 at the tear, 1 at the strip's far fold
  vec3 back = grain(mix(CARD, STONE, .25 + .35 * crease), px);
  back *= 1. - .1 * smoothstep(.75, 1., crease) * 2.;
  col = lay(col, back, dS, px, 1. * step(.5, FW));
  vec3 a = getA(uv + UV(vec2(0., 8. * on)) - UV(vec2(0.)));
  col = lay(col, a, dA, px, 1.);
  return col;
}
'''

# Tape strips: the frame is six rows. A strip of masking tape is slapped across each row in turn, left to right and right
# to left alternately; the tape leads, the next shot lies behind it, and the tape carries on out of the frame.
PIXEL['tape_wipe'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float s = sp(), H = FH(); vec2 px = PX(uv);
  const float R = 6.;
  float rowH = H / R, row = min(floor(px.y / rowH), R - 1.), ly = px.y - row * rowH;
  float dir = mod(row, 2.) < .5 ? 1. : -1.;
  float t = clamp((s - row * .08) / .46, 0., 1.), u = mix(t, sway(t), .5);
  float xx = dir > 0. ? px.x : 1080. - px.x;                                // travel coordinate
  float head = mix(-30., 1080. + 400., u);                                   // the tape's leading end
  float tw = 250.;
  float j = (hash(vec2(row, tk())) - .5) * 5. * step(.001, u) * step(u, .999);
  float zig = mod(floor(ly / 17.), 2.) * 11. + (hash(vec2(floor(ly / 17.), row)) - .5) * 8.;
  vec2 q = vec2(px.x, px.y + j);
  vec3 a = getA(UV(q)), b = getB(UV(q));
  float lead = xx - (head - zig), trail = (head - tw + zig) - xx;           // lead > 0: ahead of the tape; trail > 0: behind it
  float live = step(.001, u) * (1. - step(.999, u));
  a *= 1. - .28 * live * exp(-max(lead, 0.) / 9.);                          // the tape's shadow on the shot ahead of it
  float edge = 1. - smoothstep(0., 2.5, min(abs(ly), abs(rowH - ly)));
  vec3 tape = mix(mix(a, b, .5), TAPE, .9) * (.97 + .06 * vnoise(vec2(xx / 6., ly / 4.)));
  tape = mix(tape, INK, edge * .16);
  tape *= 1. - .08 * smoothstep(0., 40., -trail);
  vec3 col = lead > 0. ? a : (trail > 0. ? b : tape);
  float aa = smoothstep(-.8, .8, lead), bb = smoothstep(-.8, .8, trail);
  col = mix(mix(tape, b, bb), a, aa);
  return col;
}
'''

# Scraps slapped down: torn scraps of the next shot are slapped onto the frame one after another, each popping in with an
# overshoot and a little tilt; the last one is big enough to cover everything.
PIXEL['scrap_slap'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float s = sp(), H = FH(); vec2 px = PX(uv);
  vec3 col = getA(uv), b = getB(uv);
  for (int i = 0; i < 6; i++) {
    float fi = float(i), last = step(4.5, fi);
    float t0 = last > .5 ? .62 : .04 + fi * .115, dur = last > .5 ? .38 : .2;
    float k = outBack((s - t0) / dur);
    if (s < t0 || k <= 0.) continue;
    vec2 h2 = hash2(vec2(fi * 3. + 1., 5.));
    vec2 c = last > .5 ? vec2(540., H * .5) : vec2(150. + h2.x * 780., 330. + h2.y * (H - 660.));
    vec2 hs = last > .5 ? vec2(580., H * .5 + 40.) : vec2(280. + 150. * hash(vec2(fi, 9.)), 330. + 250. * hash(vec2(fi, 13.)));
    float tilt = (hash(vec2(fi, 21.)) - .5) * 24. * (last > .5 ? 1. - clamp((s - t0) / dur, 0., 1.) : 1.);
    float u = clamp((s - t0) / dur, 0., 1);
    vec2 jt = (hash2(vec2(fi + 40., tk())) - .5) * 7. * (1. - u) * step(.001, u);
    vec2 lp = rot(px - c - jt, -tilt) / max(k, .001);
    float d = max(abs(lp.x) - hs.x, abs(lp.y) - hs.y) * max(k, .001);
    d += (vnoise(lp / 6. + fi * 13.) - .5) * 10. + (vnoise(lp / 31. + fi * 7.) - .5) * 24.;
    col = lay(col, b, d, px, 1.);
  }
  return col;
}
'''
PIXEL['scrap_slap'] = PIXEL['scrap_slap'].replace('clamp((s - t0) / dur, 0., 1)', 'clamp((s - t0) / dur, 0., 1.)')

# A page peeled back: A is lifted from the right edge and folded over to the left, showing its paper back, a crease
# highlight along the fold and a soft shadow on the next shot beyond the peeled page.
PIXEL['page_peel'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float s = sp(), H = FH(); vec2 px = PX(uv);
  vec2 n = normalize(vec2(1., .36));
  float F0 = dot(vec2(1080., H), n) + 40., F1 = -30.;
  float F = mix(F0, F1, mix(s, sway(s), .5)) + (hash(vec2(tk(), 4.)) - .5) * 5. * step(.001, s) * step(s, .999);
  float d = dot(px, n) - F;
  float on = bell(s);
  vec3 b = getB(uv), a = getA(uv);
  if (d <= 0.) {                                                              // still flat: A, shaded near the fold
    a *= 1. - .30 * on * exp(d / 17.);
    a = mix(a, CARD, .3 * exp(d / 4.) * on);                                  // the lit crease
    return a;
  }
  vec2 q = px - 2. * d * n;                                                   // where this point of the flap comes from
  float dq = min(min(q.x, 1080. - q.x), min(q.y, H - q.y));                   // inside the page when > 0
  vec3 back = mix(grain(mix(CARD, PAPER, .5), px), getA(UV(q)), .13);        // the paper's back, the picture ghosting through
  back *= 1. - .24 * smoothstep(0., 360., d) - .1 * exp(-d / 8.);
  b *= 1. - .22 * on * exp(-max(-dq, 0.) / 60.) * step(-dq, 0.) * 0. ;
  vec3 col = b;
  col *= 1. - .3 * on * exp(min(dq, 0.) / 40.) * (dq < 0. ? 1. : 0.);       // soft shadow on B just beyond the flap's free edge
  return lay(col, back, -dq, px, 1.);
}
'''

# Letter tiles shuffled: the frame is cut into ransom-note tiles; each one in turn lifts, tilts, flips over to the next
# shot and lands, kraft paper showing in the gaps while it happens.
PIXEL['ransom_shuffle'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float s = sp(), H = FH(); vec2 px = PX(uv);
  const float T = 180.;
  vec2 cell = floor(px / T), c = (cell + .5) * T;
  float h0 = hash(cell + 3.), h1 = hash(cell + 17.);
  float t0 = .04 + h0 * .5, u = clamp((s - t0) / .32, 0., 1.);
  float on = bell(u);
  float ang = (h1 - .5) * 34. * on, z = 1. - .14 * on * (.6 + .6 * h0);
  vec2 jt = (hash2(cell + tk() * 7.) - .5) * 6. * on;
  vec2 lp = rot(px - c - jt, -ang) / z;
  float d = (max(abs(lp.x), abs(lp.y)) - T * .5) * z;
  vec3 tile = u < .5 ? getA(UV(c + lp)) : getB(UV(c + lp));
  tile = mix(tile, grain(tile, px), on);
  vec3 col = grain(KRAFT, px) * 1.;
  col *= 1. - .3 * exp(-max(d, 0.) / 9.);
  float rim = (1. - smoothstep(-6. * on, -6. * on + 1.5, d)) * 0. + smoothstep(-5. * on - 1., -5. * on, d) * on;
  tile = mix(tile, CARD, rim * (.95 - .3 * fib(px)));
  return mix(col, tile, smoothstep(.8, -.8, d));
}
'''

# Scissors: the frame is cut along a steep diagonal from corner to corner; behind the blades the two halves slide apart
# (a widening V while the cut is still travelling) and the next shot shows between them. A dashed pencil line marks the
# cut ahead of the scissors.
PIXEL['scissor_cut'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float s = sp(), H = FH(); vec2 px = PX(uv);
  vec2 t = normalize(vec2(.44, .9)), n = vec2(t.y, -t.x);
  vec2 c = vec2(540., H * .5);
  float sa = dot(px - c, t);
  float cp = clamp(s / .62, 0., 1.), fr = mix(-1450., 1450., mix(cp, sway(cp), .5));
  float sep = sway((s - .14) / .86) * 1010.;
  float o = sep * clamp((fr - sa) / 210., 0., 1.);
  float dl = dot(px - c, n) + jag(sa, 2.) * .35 * step(0., fr - sa) ;
  float side = dl >= 0. ? 1. : -1.;
  float dp = mix(-60., o - abs(dl), step(.5, o));                       // distance outside the (moved) half (no seam where the cut has not reached)
  vec2 src = px - side * n * o;
  vec3 col = getB(uv);
  vec3 a = getA(UV(src));
  col = lay(col, a, dp, px, 1.);
  float ahead = step(fr, sa) * (1. - smoothstep(.8, 2.2, abs(dl)));         // pencil guide ahead of the blades
  float dash = step(.5, fract(sa / 26.));
  col = mix(col, INK, ahead * dash * .55 * step(.001, s) * step(s, .999));
  return col;
}
'''

# A sticker slapped down: a round die-cut sticker of the next shot (thick white border) is slapped onto the frame from
# above and settles with an overshoot, then peels out to cover the whole frame.
PIXEL['sticker_slap'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float s = sp(), H = FH(); vec2 px = PX(uv);
  float Rb = 400.;
  float slap = outBack(s / .46);
  float R = mix(Rb * 2.5, Rb, min(slap, 1.4));
  if (s < .46) R = mix(Rb * 2.6, Rb, slap);
  float grow = sway((s - .54) / .46);
  R = mix(R, 1500., grow);
  float alpha = smoothstep(0., .1, s);
  vec2 jt = (hash2(vec2(tk(), 8.)) - .5) * 6. * step(.001, s) * step(s, .999) * (1. - grow);
  vec2 c = vec2(540., H * .5) + jt;
  float ang = -9. * (1. - clamp(s / .46, 0., 1.)) * (1. - grow);
  vec2 lp = rot(px - c, -ang);
  float th = atan(lp.y, lp.x);
  float r = length(lp) - R * (1. + .045 * sin(3. * th + 1.) + .03 * sin(5. * th + 2.));
  vec3 col = getA(uv), b = getB(uv);
  float lift = mix(1.6, 1., min(slap, 1.));                                  // a sticker held above the page: its shadow is wider
  col *= 1. - .34 * alpha * exp(-max(r - 2., 0.) / (11. * lift)) * (1. - grow);
  float bw = 17. * (1. - .5 * grow);                                         // the sticker's white border
  float rim = smoothstep(-.8, .8, r) * (1. - smoothstep(bw - .8, bw, r)) * (.93 + .07 * fib(px));
  vec3 border = mix(col, CARD, rim * alpha);
  float inner = smoothstep(.8, -.8, r) * alpha;
  b *= 1. - .16 * exp(r / 5.);
  return mix(border, b, inner);
}
'''

# A crumpled ball: A is scrunched into a paper ball that shrinks toward the middle of the frame, creased and faceted,
# its ragged edge rimmed in white, the next shot appearing around it. (The ball ends as a pinprick, then is gone.)
PIXEL['crumple_toss'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float s = sp(), H = FH(); vec2 px = PX(uv);
  vec2 c = vec2(540., H * .5);
  float e = sway(s);
  float R0 = 1180.;
  float R = mix(R0, -160., e);
  float cr = smoothstep(.05, .6, e);                                    // how crumpled it is
  float edgeAmp = 26. * cr * clamp(R / 120., 0., 1.);
  vec2 lp = rot(px - c, (hash(vec2(tk(), 2.)) - .5) * 8. * cr);
  float dist = length(lp);
  float d = dist - R + (vnoise(lp / 14. + 4.) - .5) * 2. * edgeAmp + (vnoise(lp / 5.) - .5) * 8. * cr;
  vec3 col = getB(uv);
  float k = (R0 + 40.) / max(R + 40., 40.);                                          // the picture is gathered toward the middle
  vec2 face = floor(lp / 62. + .5);                                          // facets
  vec2 off = (vec2(vnoise(lp / 80. + 3.), vnoise(lp / 80. + 19.)) - .5) * 70. * cr;
  vec2 q = c + lp * min(k, 14.) + off * min(k, 5.);
  vec3 a = getA(UV(q));
  float inA = step(0., q.x) * step(q.x, 1080.) * step(0., q.y) * step(q.y, H);
  a = mix(grain(mix(STONE, CARD, .4), px), a, inA);
  float ridge = abs(vnoise(lp / 58. + 9.) - .5);
  float line = 1. - smoothstep(.0, .035, ridge);
  float shade = 1. + (hash(face + 21.) - .5) * .16 * cr - .38 * line * cr - .26 * pow(clamp(dist / max(R, 1.), 0., 1.), 2.) * cr;
  a = clamp(a * shade, 0., 1.);
  a = mix(a, CARD, .1 * cr * (1. - smoothstep(0., .02, ridge)));
  return lay(col, a, d, px, 1.);
}
'''

# A smear of glue: a pale glossy glue-stick stroke sweeps left to right; the shot is stretched and dragged into streaks
# ahead of the stroke (every row with its own length), the next shot lying behind it under a thin film of glue.
PIXEL['glue_smear'] = HELPERS + '''
vec3 transition(vec2 uv) {
  float s = sp(), H = FH(); vec2 px = PX(uv);
  float e = sway(s);
  float xe = mix(-800., 1080. + 760., e);
  float row = floor(px.y / 9.);
  float rj = hash(vec2(row, 3. + floor(tk() / 2.)));
  float L = 140. + 430. * rj * rj + 90. * bell(s);
  float xr = px.x - (xe + (hash(vec2(row, 91.)) - .5) * 70. + (vnoise(vec2(px.y / 60., 5.)) - .5) * 80.);
  vec3 b = getB(uv), a = getA(uv);
  b = mix(b, CARD, .13 * exp(xr / 90.));                                     // the film of glue left behind
  if (xr >= L) return a;
  if (xr < 0.) return b;
  float f = xr / L;
  float qx = px.x - xr + xr * (.12 + .88 * f * f);                           // pulled from the edge: streaks, normal by f = 1
  vec3 sm = getA(UV(vec2(qx, px.y)));
  sm = mix(sm, mix(CARD, PAPER, .4), .46 * (1. - f) + .1);                   // glue over it, thicker at the stroke
  sm += .06 * (hash(vec2(row, 5.)) - .4) * (1. - f);                         // glossy streaks
  float rim = smoothstep(0., 3., xr) * (1. - smoothstep(0., 10., xr));
  sm = mix(sm, CARD, rim * .5);
  return mix(b, sm, smoothstep(0., 1.6, xr));
}
'''

# A polaroid dropped on the table: a white polaroid frame holding the next shot falls from above, bounces and swings
# to rest (a scribble on its bottom margin), then moves in until the photo fills the frame.
PIXEL['polaroid_drop'] = HELPERS + '''
float bounceOut(float t) {
  t = clamp(t, 0., 1.);
  if (t < 1. / 2.75) return 7.5625 * t * t;
  if (t < 2. / 2.75) { t -= 1.5 / 2.75; return 7.5625 * t * t + .75; }
  if (t < 2.5 / 2.75) { t -= 2.25 / 2.75; return 7.5625 * t * t + .9375; }
  t -= 2.625 / 2.75; return 7.5625 * t * t + .984375;
}
vec3 transition(vec2 uv) {
  float s = sp(), H = FH(); vec2 px = PX(uv);
  float u1 = clamp(s / .5, 0., 1.), u2 = sway((s - .52) / .48);
  float S = mix(1., 1.58, u2);
  float drop = -2300. * (1. - bounceOut(u1)) * (1. - step(.5, s));
  float ang = 8. * (1. - u1) * (1. - u1) * cos(u1 * 9.) * (1. - u2);
  vec2 jt = (hash2(vec2(tk(), 1.)) - .5) * 4. * step(.001, s) * step(s, .999) * (1. - u2);
  const float OFF = 83.;                                                      // the photo sits this far above the card's middle
  vec2 C = vec2(540., 960.) + vec2(0., OFF * S + drop) + jt;
  vec2 lp = rot(px - C, -ang) / S;
  vec2 hs = vec2(378., 672.);                                                 // the photo window: the frame's own proportions
  float dc = (max(abs(lp.x) - 432., abs(lp.y) - 809.)) * S;
  float dp = (max(abs(lp.x) - hs.x, abs(lp.y + OFF) - hs.y)) * S;
  vec3 col = getA(uv);
  col *= 1. - .34 * exp(-max(dc - 3., 0.) / (13. + 12. * clamp(-drop / 800., 0., 1.)));
  vec3 card = grain(mix(CARD, PAPER, .22 + .14 * smoothstep(-809., 809., lp.y)), px);
  // a hand-drawn scribble on the bottom margin
  vec2 sq = lp - vec2(-150., 700.);
  float line = abs(sq.y - 16. * sin(sq.x / 24.) - 10. * sin(sq.x / 9.)) - 3.;
  card = mix(card, INK, (1. - smoothstep(-.6, .6, line)) * step(0., sq.x + 10.) * step(sq.x, 300.) * .8);
  col = lay(col, card, dc, px, 0.);
  vec3 b = getB(uv) * (1. - .22 * exp(dp / 5.));
  return mix(col, b, smoothstep(.8, -.8, dp));
}
'''
