"""Newsprint theme effects ("signal press"). Loaded by library/_shared/effects_engine.load_theme().

    EFFECTS = {name: fn(img, progress, amount, frame, seed, props=None) -> img}     BGR uint8 in and out

The style: a picture that has been through a press and pinned to a desk. Warm paper whites, warm ink blacks, one
signal red, real halftone dot screens, red marker and riso plates slightly off register, and moves that land with an
elastic overshoot and a tilt that wobbles out. No effect ever shows a black edge (pictures that move are scaled up
a little first) and nothing strobes. Colours are read from ../theme.json.

Every effect is stateless and deterministic (one frame at a time; randomness only from seed and frame), never
modifies its input and returns the untouched picture as amount goes to 0. Options come through `props` (the
storyboard effect entry's "props"; the pipeline adds `seconds` and `fps`). Ids are shared with older storyboards.

How they use the storyboard's "where" (which shapes amount over the effect's time):
  looks    editorial_grade, moody_grade, paper_grain, vignette_soft        "all" (moody_grade may wipe itself in)
           moody_cover (eases itself in, and out with fade_out)              "all"
  moves    soft_push (times itself over the seconds)                         "all"
           glide_blur, focus_pull                                            "in" after a cut, "out" before one
           speed_ramp                                                        "pulse"
  light    light_sweep, siren_glow, siren_beams (time and fade themselves)   "all"
"""
import json
import math
from functools import lru_cache
from pathlib import Path
import cv2
import numpy as np


def _bgr(hex_color): return np.array([int(hex_color[i:i + 2], 16) / 255 for i in (5, 3, 1)], np.float32)
_T = json.loads((Path(__file__).resolve().parent.parent / 'theme.json').read_text(encoding='utf8'))['colors']   # the theme's single source of truth
PAPER, STONE, FOG, INK, UMBER, WINE, RED, BLUSH, CARD = (_bgr(_T[r]) for r in ('paper', 'stone', 'fog', 'ink', 'umber', 'wine', 'crimson', 'blush', 'card'))
WHITE_POINT = .965                                        # where pure white lands after the grades: never 255


def _f(img): return img.astype(np.float32) * (1 / 255)
def _u8(a): return np.clip(np.rint(a * 255), 0, 255).astype(np.uint8)
def _c(x, lo=0., hi=1.): return min(max(float(x), lo), hi)
def _ease(x): x = _c(x); return x * x * (3 - 2 * x)                       # in-out
def _glide(x): return 1 - (1 - _c(x)) ** 4                                # quart-out: a calm arrival
def _lum(f): return cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)[..., None]
def _p(props, key, default):
    value = (props or {}).get(key, default)
    return default if value is None else value
def _mix(f, g, a): return _u8(f + (np.clip(g, 0, 1) - f) * a)
def _rng(seed, frame): return np.random.default_rng(np.random.SeedSequence([int(seed), int(frame)]))

@lru_cache(maxsize=8)
def _grid(h, w):
    """x, y in -1..1 across the frame."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    return (x / max(1, w - 1) - .5) * 2, (y / max(1, h - 1) - .5) * 2

@lru_cache(maxsize=8)
def _dither(h, w):
    """Half a level of ordered noise, so wide soft gradients of light do not band."""
    bayer = np.float32([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47
    return np.tile(bayer, (h // 4 + 1, w // 4 + 1))[:h, :w, None] / 255

@lru_cache(maxsize=8)
def _corners(h, w, start=.3, reach=1.3):
    """0 in the middle of the frame rising smoothly to 1 at the corners."""
    nx, ny = _grid(h, w)
    d = np.clip((nx * nx * .9 + ny * ny * .8 - start) / reach, 0, 1)
    return (d * d * (3 - 2 * d))[..., None]

def _grain(h, w, seed, frame, fine=True):
    """Unit-variance film grain for this frame: fine (per pixel, slightly softened) or coarse (half size)."""
    if fine: return cv2.GaussianBlur(_rng(seed, frame).standard_normal((h, w), np.float32), (0, 0), .6)[..., None] * 1.9
    return cv2.resize(_rng(seed, frame).standard_normal((h // 2 + 1, w // 2 + 1), np.float32), (w, h), interpolation=cv2.INTER_LINEAR)[..., None]

def _blur(f, sigma):
    """Gaussian blur; wide ones are done at reduced size (sigma in px of the full picture)."""
    if sigma < .3: return f
    if sigma <= 5: return cv2.GaussianBlur(f, (0, 0), sigma, borderType=cv2.BORDER_REFLECT_101)
    h, w = f.shape[:2]; k = 2 if sigma <= 12 else 4
    small = cv2.resize(f, (max(2, w // k), max(2, h // k)), interpolation=cv2.INTER_AREA)
    small = cv2.GaussianBlur(small, (0, 0), math.sqrt(max(.25, (sigma / k) ** 2 - .35)), borderType=cv2.BORDER_REFLECT_101)
    return cv2.resize(small, (w, h), interpolation=cv2.INTER_CUBIC)

def _zoom(img, s, cx=.5, cy=.5, dx=0., dy=0., flags=cv2.INTER_LINEAR):
    """Scale by s (>= 1) about (cx, cy) (shares of the frame), then shift by dx, dy px. Edges repeat: never black."""
    h, w = img.shape[:2]
    m = np.float32([[s, 0, cx * (w - 1) * (1 - s) + dx], [0, s, cy * (h - 1) * (1 - s) + dy]])
    return cv2.warpAffine(img, m, (w, h), flags=flags, borderMode=cv2.BORDER_REPLICATE)

def _face(props): u, v = _p(props, 'face', (.5, .42)); return float(u), float(v)


# ---------------------------------------------------------------- print helpers
@lru_cache(maxsize=48)
def _screen_grid(h, w, cell, angle):
    """Distance (in cells) of every pixel from the centre of its dot, on a screen turned `angle` degrees."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    c, s = math.cos(math.radians(angle)), math.sin(math.radians(angle))
    u, v = (x * c + y * s) / cell, (y * c - x * s) / cell
    return np.hypot(u - np.floor(u) - .5, v - np.floor(v) - .5)

def _dots(cover, cell, angle=15):
    """A halftone screen: `cover` (h, w) 0..1 is the share of ink wanted; returns the dot mask (h, w, 1)."""
    h, w = cover.shape[:2]
    cell = max(3., round(float(cell) * 4) / 4)
    r = np.sqrt(np.clip(cover, 0, 1)) * .74
    aa = .75 / cell
    m = np.clip((r - _screen_grid(h, w, cell, angle)) / (2 * aa) + .5, 0, 1) * np.clip(cover * 25, 0, 1)
    return m[..., None]

def _cell(w): return max(3.6, w / 78)                      # about 14 px on a 1080-wide frame

def _away(h, w, fx, fy):
    """0 on the speaker (an oval on the face that widens into the shoulders below it), 1 in the room around."""
    nx, ny = _grid(h, w)
    dx, dy = nx * .5 + .5 - fx, (ny * .5 + .5 - fy) * (h / w)                          # in frame widths
    wide = 1 + .75 * np.clip((dy - .12) / .35, 0, 1)
    d = np.hypot(dx / wide, dy * np.where(dy > 0, .55, .8))
    a = np.clip((d - .29) / .16, 0, 1)
    return a * a * (3 - 2 * a)

def _redness(f): return np.clip((f[..., 2:3] - np.maximum(f[..., 0:1], f[..., 1:2])) * 3.5, 0, 1)

def _spring(t, damp=7., freq=13.):
    """0 at t = 0, past 1 and back: the theme's elastic arrival (t in seconds)."""
    return 1 - math.exp(-damp * t) * math.cos(freq * t) if t > 0 else 0.

def _turn(img, s, deg, cx=.5, cy=.5, dx=0., dy=0., flags=cv2.INTER_LINEAR):
    """Scale and tilt about (cx, cy), then shift; the scale is raised to cover the tilt. Never black."""
    h, w = img.shape[:2]
    s = max(s, 1 + abs(math.sin(math.radians(deg))) * h / w)
    m = cv2.getRotationMatrix2D((cx * (w - 1), cy * (h - 1)), deg, s)
    m[0, 2] += dx; m[1, 2] += dy
    return cv2.warpAffine(img, m, (w, h), flags=flags, borderMode=cv2.BORDER_REPLICATE)


# ---------------------------------------------------------------- looks
def _shoulder(x, knee=.80, top=WHITE_POINT):
    """Leaves everything under the knee alone and rolls the rest off so 1.0 lands on `top`."""
    span, room = 1 - knee, top - knee
    over = np.clip(x, knee, 1) - knee                                                 # a parabola: slope 1 at the knee, still rising at the top
    return np.minimum(x, knee) + over - over * over * ((span - room) / (span * span))

def _press(f, contrast=1.):
    """The press: a firm S-curve, reds pushed toward the signal red, other colours a little quieter, warm paper
    highlights and warm ink blacks."""
    k = .2 * contrast
    g = f + (2 * k) * f * (1 - f) * (2 * f - 1)
    lum = _lum(g)
    warm = _redness(g)
    g = np.clip(lum + (g - lum) * (.9 + .18 * warm), 0, 1)
    dark = 1 - lum
    g = g + dark * dark * dark * (INK * .95 - .006)                                   # blacks are ink, never dead
    top = np.clip((lum - .55) / .45, 0, 1)
    g = g * (1 - top * top * (1 - PAPER / PAPER.max()) * 1.5)                         # highlights print on warm paper
    return _shoulder(g)

def editorial_grade(img, p, a, frame, seed, props=None):
    """Press grade, the theme look (footage.look, about 0.7): a firm S-curve, warm paper highlights, warm ink
    blacks, reds punched toward the signal red, a faint dot screen in the shadows, pulp grain.
    Options: contrast (1), grain (1), vignette (1), screen (1)."""
    f = _f(img); h, w = img.shape[:2]
    g = _press(f, float(_p(props, 'contrast', 1)))
    lum = _lum(g)
    shade = np.clip((.5 - lum[..., 0]) / .5, 0, 1)
    d = _dots(shade * .55, _cell(w) * .72, 45)
    g = g + (INK - g) * d * (.34 * float(_p(props, 'screen', 1))) * shade[..., None] ** .5
    g = g * (1 - .06 * float(_p(props, 'vignette', 1)) * _corners(h, w))
    g = g + _grain(h, w, seed, frame) * (.013 * float(_p(props, 'grain', 1))) * (1 - .5 * lum)
    return _mix(f, g, a)

def _inked(f, h, w, frame, seed):
    """Two-colour print: ink and paper, only the reds keep their colour, a dot screen through the mid-tones."""
    lum = _lum(f)
    warm = _redness(f)
    tone = np.clip((lum - .5) * 1.28 + .43, 0, 1)
    mono = INK + (PAPER * .8 - INK) * tone
    keep = np.clip(warm * 1.25, 0, 1)
    own = np.clip(f * .88 + (RED - f) * warm * .1, 0, 1)
    g = mono + (own - mono) * (.16 + .6 * keep)
    cover = np.clip((.8 - lum[..., 0]) / .7, 0, 1)
    d = _dots(cover * .8, _cell(w), 15)
    g = g + (INK - g) * d * .5 * (1 - keep * .75) + (PAPER * .82 - g) * (1 - d) * .1 * (1 - keep)
    g = g * (1 - .34 * _corners(h, w, .2, 1.25))
    return g + _grain(h, w, seed, frame) * .014 * (1 - .4 * lum)

def moody_grade(img, p, a, frame, seed, props=None):
    """Ink grade: the shot goes to a two-colour print (warm ink and dim paper, a dot screen), only the reds and
    warm skin keep colour. Options: wipe (false). With wipe true a fat red marker edge swipes it on left to right
    over the first `wipe_in` (.35) of the effect and off again over the last `wipe_out` (.2)."""
    f = _f(img); h, w = img.shape[:2]
    g = np.clip(_inked(f, h, w, frame, seed), 0, 1)
    if not _p(props, 'wipe', False): return _mix(f, g, a)
    t_in, t_out = float(_p(props, 'wipe_in', .35)), float(_p(props, 'wipe_out', .2))
    nx, ny = _grid(h, w)
    rough = cv2.resize(_rng(seed, 7).standard_normal((90, 3), np.float32), (w, h), interpolation=cv2.INTER_LINEAR)
    x = nx * .5 + .5 + ny * .035 + rough * .008                                       # a hand-drawn, slightly leaning edge
    pen, out_phase = .07, t_out > 0 and p > 1 - t_out
    u = _c((p - (1 - t_out)) / t_out) if out_phase else _c(p / max(1e-6, t_in))
    edge = -.16 + 1.32 * _ease(u)
    aa = 1.2 / w
    behind = np.clip((edge - x) / aa + .5, 0, 1)
    mask = (1 - behind if out_phase else behind)[..., None]
    res = f + (g - f) * mask * a
    band = np.clip((pen / 2 - np.abs(x - edge)) / aa + .5, 0, 1)[..., None]
    streak = .9 + .1 * cv2.resize(_rng(seed, 8).random((220, 2), np.float32), (w, h))[..., None]
    k = band * a * (1. if 0 < u < 1 else 0.)
    return _u8(res + (RED * streak - res) * k * .96)

def paper_grain(img, p, a, frame, seed, props=None):
    """Newsprint pulp: live grain in the mid-tones, still paper fibres, a scatter of ink specks. Hold it: "where": "all"."""
    f = _f(img); h, w = img.shape[:2]; lum = _lum(f)
    fibre = cv2.resize(_rng(seed, 3).standard_normal((h // 2 + 1, w // 9 + 1), np.float32), (w, h), interpolation=cv2.INTER_CUBIC)[..., None]
    tooth = _grain(h, w, seed, 0, fine=False)
    g = f * (1 - (1 - PAPER / PAPER.max()) * .6 * lum)
    g = g + _grain(h, w, seed, frame) * .024 * (.35 + .65 * np.sin(math.pi * np.clip(lum, 0, 1)))
    g = g + (fibre * .016 + tooth * .014) * (.3 + .7 * lum)
    speck = cv2.GaussianBlur((_rng(seed, 100 + frame // 4).random((h, w), np.float32) > .9997).astype(np.float32), (0, 0), max(.6, w / 900))
    g = g + (INK - g) * np.clip(speck * 4, 0, 1)[..., None] * .6 * np.clip((lum - .62) / .2, 0, 1)      # specks show on the paper, not on skin
    return _mix(f, g, a)

def vignette_soft(img, p, a, frame, seed, props=None):
    """A dot vignette: ink halftone dots grow out of the corners, the middle stays clean. Hold it: "where": "all"."""
    f = _f(img); h, w = img.shape[:2]
    c = _corners(h, w, .42, 1.05)
    d = _dots(c[..., 0] * .95, _cell(w) * 1.35, 45)
    g = f * (1 - .12 * c)
    g = g + (INK - g) * d * .92
    return _mix(f, g, a)


# ---------------------------------------------------------------- moves
def soft_push(img, p, a, frame, seed, props=None):
    """Spring punch: the picture punches in toward the face with an elastic overshoot and a tilt that wobbles out,
    then keeps creeping closer. "where": "all". Options: face ([.5, .42]), reverse (false: true starts tight and
    springs out)."""
    secs, fps = float(_p(props, 'seconds', 2.)), float(_p(props, 'fps', 30))
    t = p * max(0., secs - 1 / fps)
    sp = _spring(t, 8., 15.)
    if _p(props, 'reverse', False): z = 1 + a * max(0., .105 - .085 * sp - .02 * p)
    else: z = 1 + a * (.082 * sp + .028 * p)
    deg = a * 1.5 * math.exp(-7 * t) * math.sin(15 * t)
    if z - 1 < 1e-5 and abs(deg) < 1e-3: return img.copy()
    cx, cy = _face(props)
    return _turn(img, z, deg, cx, cy, flags=cv2.INTER_CUBIC)

def _smear(f, length, vertical):
    """A smooth directional blur about `length` px long (two box passes: a triangle, no stepping)."""
    k = int(round(length / 2)) | 1
    if k < 3: return f
    size = (1, k) if vertical else (k, 1)
    return cv2.blur(cv2.blur(f, size, borderType=cv2.BORDER_REPLICATE), size, borderType=cv2.BORDER_REPLICATE)

def glide_blur(img, p, a, frame, seed, props=None):
    """Card whip: the picture whips in tilted and blurred, overshoots its spot and snaps back. "where": "in"
    (or "out" to whip away). Options: dir (left|right|up|down, the way the picture travels; left), travel (1)."""
    k = _c(a)
    if k < .004: return img.copy()
    h, w = img.shape[:2]; d = str(_p(props, 'dir', 'left')); vertical = d in ('up', 'down'); sign = -1 if d in ('left', 'up') else 1
    size = h if vertical else w
    swing = k ** 1.5 - .3 * math.sin(math.pi * _c(k / .42))                           # past the mark and back
    shift = .11 * size * swing * float(_p(props, 'travel', 1))
    deg = -sign * 3.2 * swing
    s = 1 + 2.1 * abs(shift) / size + .006 * k
    moved = _turn(img, s, deg, .5, .5, dx=0 if vertical else -sign * shift, dy=-sign * shift if vertical else 0)
    return _u8(_smear(_f(moved), .1 * size * k ** 2.2, vertical))

def focus_pull(img, p, a, frame, seed, props=None):
    """Dot focus: the picture is a coarse colour halftone print that resolves into the photograph ("where": "in"),
    or breaks down into one ("out"). Options: strength (1: dot size), face."""
    k = _c(a)
    if k < .004: return img.copy()
    w = img.shape[1]; strength = float(_p(props, 'strength', 1))
    f = _f(_zoom(img, 1 + .05 * k, *_face(props)))
    cell = max(3., w * (.007 + .027 * k) * strength)
    soft = _blur(f, cell * .42)
    lum = _lum(soft)
    d = _dots(np.clip(1.08 - lum[..., 0], .08, 1), cell, 15)
    ink = np.clip(lum + (soft - lum) * 1.5, 0, 1) * (.55 + .35 * lum)
    printed = PAPER + (ink - PAPER) * d
    return _u8(f + (printed - f) * _ease(k * 1.9))

def speed_ramp(img, p, a, frame, seed, props=None):
    """Riso punch: a hard punch toward the face while the red plate and the ink plate slide off register, then
    both snap back. "where": "pulse" (or "in" to land a cut). Options: face ([.5, .42])."""
    k = _c(a)
    if k < .004: return img.copy()
    w = img.shape[1]; cx, cy = _face(props)
    base = _f(_turn(img, 1 + .085 * k ** .7, 2.2 * k * (1 - k), cx, cy))
    off = w * .032 * k
    dark = 1 - _lum(base)[..., 0]
    plate = _u8(np.dstack([np.clip((dark - .3) * 1.6, 0, 1)] * 3))
    red = _zoom(plate, 1.02, cx, cy, dx=off, dy=off * .35)[..., 0:1].astype(np.float32) / 255
    ink = _zoom(plate, 1.02, cx, cy, dx=-off, dy=-off * .35)[..., 0:1].astype(np.float32) / 255
    dk = dark[..., None]
    g = base + (PAPER - base) * .18 * k * (1 - dk)
    g = 1 - (1 - g) * (1 - RED * red * .6 * k)                                        # the red plate printed over the darks
    g = g * (1 - red * (1 - dk) * (1 - RED) * k)                                      # and over the lights
    g = g * (1 - ink * (1 - dk) * (1 - INK) * .65 * k)
    return _mix(_f(img), g, min(1., k * 5))


# ---------------------------------------------------------------- light
def light_sweep(img, p, a, frame, seed, props=None):
    """Red ink pass: one slanted band, like a press roller, crosses the picture; inside it the picture is printed
    as a red-on-paper halftone, with a white edge and a shadow. Starts and ends off-frame. "where": "all".
    Options: angle (degrees, 20), width (1)."""
    f = _f(img); h, w = img.shape[:2]; nx, ny = _grid(h, w)
    ang = math.radians(float(_p(props, 'angle', 20))); half = .27 * float(_p(props, 'width', 1))
    d = nx * math.cos(ang) + ny * math.sin(ang) * (h / w)
    reach = abs(math.cos(ang)) + abs(math.sin(ang)) * (h / w) + half + .2
    x = d - (-reach + 2 * reach * (.35 * p + .65 * _ease(p))); aa = 2.4 / w
    lum = _lum(f)
    dots = _dots(np.clip(1.0 - lum[..., 0] * 1.04, .05, 1), _cell(w) * 1.15, 15)
    duo = PAPER + (RED - PAPER) * dots
    duo = duo + (WINE * .45 - duo) * np.clip((.3 - lum) / .3, 0, 1) * .8
    inside = np.clip((half - np.abs(x)) / aa + .5, 0, 1)[..., None]
    lip = np.clip((.022 - np.abs(np.abs(x) - half - .022)) / aa + .5, 0, 1)[..., None]
    shadow = (np.exp(-np.maximum(np.abs(x) - half - .044, 0) / .07) * (np.abs(x) > half))[..., None]
    g = f * (1 - .26 * shadow)
    g = g + (duo - g) * inside
    g = g + (CARD * .97 - g) * lip
    return _mix(f, g, a)

def siren_glow(img, p, a, frame, seed, props=None):
    """Dot alert: red halftone dots swell out of the top-left corner and ink dots out of the top-right, in turn,
    like a warning being printed over the shot; about two beats a second, fading itself in and out. No strobe.
    The face is kept nearly clear.
    "where": "all". Options: rate (cycles per second, 2), reach (1), face ([.5, .42])."""
    f = _f(img); h, w = img.shape[:2]; nx, ny = _grid(h, w)
    secs, fps = float(_p(props, 'seconds', 2.)), float(_p(props, 'fps', 30))
    t = p * max(0., secs - 1 / fps); rate = float(_p(props, 'rate', 2))
    k = a * _ease(t / .3) * _ease((secs - t) / .3)
    if k < .002: return img.copy()
    s = math.sin(2 * math.pi * rate * t)
    reach = float(_p(props, 'reach', 1)); asp = h / w
    clear = .12 + .88 * _away(h, w, *_face(props))                                    # the face stays readable
    g = f
    for side, beat, color, angle, strength in ((-1, .5 + .5 * s, RED, 15, .93), (1, .5 - .5 * s, INK, 45, .85)):
        r = np.hypot(nx - side, (ny + 1) * asp * .8)
        size = reach * (.95 + .85 * beat)
        cover = np.clip(1 - r / size, 0, 1) ** .8 * (.6 + .55 * beat) * clear
        wash = (np.clip(1 - r / (size * 1.15), 0, 1) ** 1.5 * clear)[..., None]
        g = g * (1 - wash * (.25 + .35 * beat) * (1 - color / color.max()) * (.9 if side < 0 else .3))
        g = g + (color - g) * _dots(cover, _cell(w) * 1.5, angle) * strength
    return _mix(f, g, k)

@lru_cache(maxsize=8)
def _beacon_grid(h, w, k=4):
    """Quarter-size polar coordinates about the two beacons, which sit just above the top corners: for each,
    the angle from 'along the top edge toward the middle' (0) round to 'straight down' (pi / 2), and the
    distance in frame widths. Light is smooth, so it is worked out small and scaled up."""
    hs, ws = max(2, h // k), max(2, w // k)
    v, u = np.mgrid[0:hs, 0:ws].astype(np.float32)
    u = (u + .5) / ws; v = (v + .5) / ws                                              # both in frame widths
    dy = v + .09
    left, right = u + .07, 1.07 - u                                                   # distance in from each beacon
    return (np.arctan2(dy, left), np.hypot(left, dy)), (np.arctan2(dy, right), np.hypot(right, dy))

def siren_beams(img, p, a, frame, seed, props=None):
    """Print beams: two rotating beacons just above the top corners throw wedges of halftone dots across the shot,
    signal red from the left and ink from the right, in counter-phase, the room dimmed a little. Motion-blurred and
    faded in and out over 15% of the time: sweeping, no strobe. "where": "all". Options: rate (turns per second, 2),
    dim (.15), spread (beam width, 1), phase (turns, 0: shifts which colour comes first), face ([.5, .42]: kept nearly clear)."""
    f = _f(img); h, w = img.shape[:2]
    secs, fps = float(_p(props, 'seconds', 1.)), float(_p(props, 'fps', 30))
    rate, dim = float(_p(props, 'rate', 2)), _c(_p(props, 'dim', .15), 0, .5)
    sigma = .32 * max(.2, float(_p(props, 'spread', 1)))
    t = p * max(0., secs - 1 / fps)
    k = a * _ease(p / .15) * _ease((1 - p) / .15)
    if k < .002: return img.copy()
    lights = []
    for i, (theta, r) in enumerate(_beacon_grid(h, w)):
        beam = 0.
        for sub in (-.22, 0., .22):
            turn = rate * (t + sub * .6 / fps) - .3 + float(_p(props, 'phase', 0)) + .5 * i
            d = np.remainder(theta - (math.pi / 4 + 2 * math.pi * turn) + math.pi, 2 * math.pi) - math.pi
            beam = beam + np.exp(-(d / sigma) ** 4) / 3
        light = np.clip(beam * np.exp(-(r / 2.5) ** 2) + np.exp(-(r / .3) ** 2), 0, 1)
        lights.append(np.clip(cv2.resize(light, (w, h), interpolation=cv2.INTER_CUBIC), 0, 1))
    clear = .2 + .8 * _away(h, w, *_face(props))                                      # the face stays readable
    g = f * (1 - dim)
    for light, color, angle, tint, strength in ((lights[0], RED, 15, .62, .9), (lights[1], INK, 45, .22, .72)):
        g = g * (1 - tint * (light * (.45 + .55 * clear))[..., None] * (1 - color / color.max()))
        g = g + (color - g) * _dots(light * .72 * clear, _cell(w) * 1.45, angle) * strength
    return _mix(f, g, k)


def _hue_band(hue, lo, hi, soft):
    """1 for hues inside lo..hi degrees (may wrap through 0), falling to 0 over `soft` degrees outside."""
    mid, half = (lo + ((hi - lo) % 360) / 2) % 360, ((hi - lo) % 360) / 2
    d = np.abs(np.remainder(hue - mid + 180, 360) - 180)
    m = np.clip((half + soft - d) / soft, 0, 1)
    return m * m * (3 - 2 * m)

_COVER_TONES = {                                          # (the paper the room is printed on, its ink)
    'cool': (FOG * np.float32([1.03, 1.0, .96]), INK * .8 + UMBER * .2),
    'warm': (STONE * .55 + BLUSH * .45, INK * .55 + WINE * .45),
    'neutral': (STONE, INK),
}

def moody_cover(img, p, a, frame, seed, props=None):
    """Cut-out print: the surroundings turn into a halftone print (one ink on dim paper) while the face stays a
    photograph in the press grade; reds stay signal red. It eases itself in, the dots swelling past size and
    settling. "where": "all". Options: tone ('cool' grey paper | 'warm' blush paper and wine ink | 'neutral';
    cool), face ([.5, .42]), fade (.3: share of the time it takes to arrive), fade_out (0), depth (1: how far the
    room drops), grain (1)."""
    f = _f(img); h, w = img.shape[:2]
    fade_in, fade_out = float(_p(props, 'fade', .3)), float(_p(props, 'fade_out', 0))
    k = a * (_ease(p / fade_in) if fade_in > 0 else 1.) * (1 - _ease((p - (1 - fade_out)) / fade_out) if fade_out > 0 else 1.)
    if k < .002: return img.copy()
    paper, ink = _COVER_TONES.get(str(_p(props, 'tone', 'cool')), _COVER_TONES['cool'])
    depth = float(_p(props, 'depth', 1))
    nx, ny = _grid(h, w); fx, fy = _face(props)
    away = _away(h, w, fx, fy)
    half = cv2.resize(f, (max(2, w // 2), max(2, h // 2)), interpolation=cv2.INTER_AREA)
    hsv = cv2.cvtColor(half, cv2.COLOR_BGR2HSV); hue, sat = hsv[..., 0], hsv[..., 1]
    chroma = np.clip((sat - .62) / .18, 0, 1) * np.clip(hsv[..., 2] / .1, 0, 1)
    red = cv2.resize(cv2.GaussianBlur(chroma * _hue_band(hue, 340, 4, 6), (0, 0), max(.6, w * .003)), (w, h))
    lum = _lum(f)[..., 0]
    tone = np.clip((lum - .5) * 1.35 + .52, 0, 1)
    grow = _spring(p / max(1e-3, fade_in) * .45, 7., 12.)                              # the dots swell past size and settle
    dots = _dots(np.clip((1 - tone) * .95 + .04, 0, 1) * min(1.15, .35 + .65 * grow), _cell(w) * 1.12, 15)
    base = paper * (1 - .16 * depth)
    room = base + (ink - base) * dots
    room = room + (ink - room) * (np.clip((.28 - tone) / .28, 0, 1) * .6)[..., None]
    room = room + (RED * (.55 + .45 * tone[..., None]) - room) * (red * .85)[..., None]      # only a true, saturated red
    room = room * (1 - .2 * depth * _corners(h, w, .5, 1.1))
    subject = _press(f, .75)
    g = subject + (room - subject) * (away * min(1., .35 + .65 * depth))[..., None]
    g = g + _grain(h, w, seed, frame) * (.011 * float(_p(props, 'grain', 1))) * (1 - .4 * lum[..., None])
    return _mix(f, g, k)


EFFECTS = {fn.__name__: fn for fn in (editorial_grade, moody_grade, paper_grain, vignette_soft, soft_push, glide_blur, focus_pull, speed_ramp, light_sweep, siren_glow, siren_beams, moody_cover)}
for _fn in EFFECTS.values(): _fn.takes_props = True
