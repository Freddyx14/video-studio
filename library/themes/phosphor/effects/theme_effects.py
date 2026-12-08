"""Phosphor theme effects ("night terminal"). Loaded by library/_shared/effects_engine.load_theme().

    EFFECTS = {name: fn(img, progress, amount, frame, seed, props=None) -> img}     BGR uint8 in and out

The style: footage seen on a night console. Near-black shadows, off-white highlights and ONE acid lime (read from
theme.json): scanlines, sensor noise, night vision, reticle locks, torn signal, decoding blocks, datamosh, phosphor
persistence and radar sweeps. Nothing strobes or flashes to white; pictures that move never show a black edge.

The ids are shared with other themes so storyboards keep working; what they do here is Phosphor's own.

Every effect is stateless and deterministic (one frame at a time; randomness only from seed and frame), never
modifies its input and returns the untouched picture as amount goes to 0. Options come through `props` (the
storyboard effect entry's "props"; the pipeline adds `seconds` and `fps`).

How they use the storyboard's "where" (which shapes amount over the effect's time):
  looks    editorial_grade, moody_grade, paper_grain, vignette_soft        "all" (moody_grade may scan itself in)
           moody_cover (scans itself in, and out with fade_out)              "all"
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
_COLORS = json.loads((Path(__file__).resolve().parents[1] / 'theme.json').read_text(encoding='utf-8'))['colors']
NIGHT, STONE, FOG, INK, DIM, MUTE, LIME, LIME2, DEEP, RULE, VOID = (_bgr(_COLORS[k]) for k in ('paper', 'stone', 'fog', 'ink', 'umber', 'mute', 'crimson', 'wine', 'blush', 'rule', 'maroon'))
WHITE_POINT = .955                                        # where pure white lands after the grades: never 255


def _f(img): return img.astype(np.float32) * (1 / 255)
def _u8(a): return np.clip(np.rint(a * 255), 0, 255).astype(np.uint8)
def _c(x, lo=0., hi=1.): return min(max(float(x), lo), hi)
def _ease(x): x = _c(x); return x * x * (3 - 2 * x)                       # in-out
def _glide(x): return 1 - (1 - _c(x)) ** 4                                # quart-out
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
    """Unit-variance sensor noise for this frame: fine (per pixel, slightly softened) or coarse (half size)."""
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


@lru_cache(maxsize=8)
def _scan(h, w):
    """0..1 horizontal scanlines (1 in the dark line), shape (h, 1, 1); the pitch is 6 px of a 1080-wide frame."""
    pitch = max(3, int(round(w / 180)))
    y = np.arange(h, dtype=np.float32)
    return (.5 + .5 * np.cos(2 * math.pi * y / pitch))[:, None, None].astype(np.float32)

def _screen(g, light): return 1 - (1 - np.clip(g, 0, 1)) * (1 - np.clip(light, 0, 1))
def _over(g, color, mask): return g + (color - g) * np.clip(mask, 0, 1)

def _ramp(lum, stops):
    """Maps a luminance plane (h, w) through colour stops [(at, bgr), ...]."""
    at = [s[0] for s in stops]
    return np.dstack([np.interp(lum, at, [s[1][c] for s in stops]) for c in range(3)]).astype(np.float32)

def _edges(gray, w):
    """Line art of a luminance plane: 0..1, about 2 px lines on a 1080-wide frame."""
    g = cv2.GaussianBlur(gray, (0, 0), max(.7, w * .0016))
    mag = cv2.magnitude(cv2.Scharr(g, cv2.CV_32F, 1, 0), cv2.Scharr(g, cv2.CV_32F, 0, 1)) / 16
    t = np.clip((mag * max(1., w / 540) - .045) / .11, 0, 1)
    return (t * t * (3 - 2 * t))[..., None]

def _brackets(mask, cx, cy, hw, hh, length, thick):
    """Four corner brackets of the box cx +- hw, cy +- hh drawn into a float mask."""
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = cx + sx * hw, cy + sy * hh
            for end in ((x - sx * length, y), (x, y - sy * length)):
                cv2.line(mask, (int(round(x * 8)), int(round(y * 8))), (int(round(end[0] * 8)), int(round(end[1] * 8))), 1., thick, cv2.LINE_AA, 3)

def _glow(mask, w, strength=.8):
    return np.clip(_blur(mask, w * .012) * 2.2, 0, 1) * strength


# ---------------------------------------------------------------- looks
def _shoulder(x, knee=.80, top=WHITE_POINT):
    """Leaves everything under the knee alone and rolls the rest off so 1.0 lands on `top`."""
    span, room = 1 - knee, top - knee
    over = np.clip(x, knee, 1) - knee
    return np.minimum(x, knee) + over - over * over * ((span - room) / (span * span))

def editorial_grade(img, p, a, frame, seed, props=None):
    """Terminal grade, the theme look for footage (footage.look, about 0.7): a firm S-curve, the room drained of
    colour while skin and reds stay alive, blue-black shadows with a breath of lime in the low mid-tones, whites
    held under clipping, faint scanlines, fine sensor noise, a light corner falloff. Options: contrast (1),
    grain (1), vignette (1), scan (1)."""
    f = _f(img); h, w = img.shape[:2]
    k = .24 * float(_p(props, 'contrast', 1))
    g = f + (2 * k) * f * (1 - f) * (2 * f - 1)
    lum = _lum(g)
    warm = np.clip((g[..., 2:3] - np.maximum(g[..., 0:1], g[..., 1:2])) * 4, 0, 1)    # reds and skin
    g = lum + (g - lum) * (.66 + .36 * warm)
    dark = 1 - lum; shade = dark * dark * dark
    g = g * (1 - .12 * dark * dark) + shade * np.float32([.020, .006, -.008])          # blue-black shadows
    g = g + (lum * dark * dark * (1 - warm)) * np.float32([-.045, .085, -.015])        # lime breath in the low mids
    g = g + lum * lum * lum * np.float32([.004, .010, -.016])                          # cool off-white highlights
    g = _shoulder(np.clip(g, 0, 1))
    g = _over(g, VOID, .34 * float(_p(props, 'vignette', 1)) * _corners(h, w))
    g = g * (1 - .075 * float(_p(props, 'scan', 1)) * _scan(h, w))
    g = g + _grain(h, w, seed, frame) * (.012 * float(_p(props, 'grain', 1))) * (1 - .55 * lum)
    return _mix(f, g, a)

def _night_vision(f, h, w, frame, seed):
    lum = _lum(f)[..., 0]
    n = np.clip(lum, 0, 1) ** 1.3
    g = _ramp(n, [(0, VOID), (.2, DEEP * .75), (.55, LIME2 * .72), (.85, LIME * .9), (1, LIME * .55 + INK * .42)])
    glow = _blur(np.clip((lum - .7) / .3, 0, 1) ** 2, w * .025)
    g = _screen(g, glow[..., None] * LIME * .3)
    g = g * (1 - .2 * _scan(h, w))
    g = g + _grain(h, w, seed, frame, fine=False) * .035 * (1 - .4 * lum[..., None])
    return _over(g, VOID, .85 * _corners(h, w, .22, 1.05))

def moody_grade(img, p, a, frame, seed, props=None):
    """Night vision: the picture re-lit as a lime phosphor image intensifier, near-black to acid lime, with
    scanlines, gain noise, highlight bloom and a heavy tube falloff. Options: wipe (false). With wipe true a lime
    scan bar travels down over the first `wipe_in` (.35) of the effect switching night vision on behind it, and
    again over the last `wipe_out` (.2) switching it off: use "where": "all"."""
    f = _f(img); h, w = img.shape[:2]
    g = np.clip(_night_vision(f, h, w, frame, seed), 0, 1)
    if not _p(props, 'wipe', False): return _mix(f, g, a)
    t_in, t_out = float(_p(props, 'wipe_in', .35)), float(_p(props, 'wipe_out', .2))
    y = ((np.arange(h, dtype=np.float32) + .5) / h)
    leaving = t_out > 0 and p > 1 - t_out
    e = _ease((p - (1 - t_out)) / t_out) if leaving else _ease(p / max(1e-6, t_in))
    edge = -.03 + 1.06 * e
    above = np.clip((edge - y) * h / 2 + .5, 0, 1)
    mask = (1 - above if leaving else above)[:, None, None]
    on = math.sin(math.pi * e) ** .35 if 0 < e < 1 else 0.
    out = f + (g - f) * mask * a
    trail = (np.exp(-np.clip(edge - y, 0, None) / .07) * (y <= edge))[:, None, None]
    out = _screen(out, LIME * trail * (.45 + .25 * (1 - _scan(h, w))) * on * a)
    bar = (np.exp(-.5 * ((y - edge) * h / max(1., w / 270)) ** 2) + .35 * np.exp(-.5 * ((y - edge) * h / (w * .016)) ** 2))[:, None, None]
    return _u8(_over(out, LIME, bar * on * a))

def paper_grain(img, p, a, frame, seed, props=None):
    """Sensor noise: fine per-pixel noise, row-by-row line noise, faint scanlines and one slow brighter refresh
    bar rolling down the picture. Hold it: "where": "all"."""
    f = _f(img); h, w = img.shape[:2]; lum = _lum(f)
    weight = .35 + .65 * np.sin(math.pi * np.clip(lum, 0, 1))
    n = max(2, h // max(2, w // 270))
    rows = cv2.resize(_rng(seed + 11, frame).standard_normal((n, 1), np.float32), (1, h), interpolation=cv2.INTER_NEAREST).reshape(h, 1, 1)
    y = ((np.arange(h, dtype=np.float32) + .5) / h)[:, None, None]
    bar = np.exp(-((y - (-.2 + 1.4 * p)) / .07) ** 2)
    g = f * (1 - .1 * _scan(h, w))
    g = g + (_grain(h, w, seed, frame) * .03 + rows * .014) * weight
    g = _screen(g, bar * LIME * .09)
    return _mix(f, g, a)

def vignette_soft(img, p, a, frame, seed, props=None):
    """Tube falloff: the picture sits in a rounded-rectangle tube face, its edges sinking to near-black with the
    scanlines showing through and a faint lime lip where the glass turns. Hold it: "where": "all"."""
    f = _f(img); h, w = img.shape[:2]; nx, ny = _grid(h, w)
    d = (np.abs(nx) ** 5 + np.abs(ny) ** 7) ** (1 / 5)
    fall = np.clip((d - .74) / .34, 0, 1); fall = (fall * fall * (3 - 2 * fall))[..., None]
    g = f * (1 - .16 * fall * _scan(h, w))
    g = _over(g, VOID, fall * .93)
    g = _screen(g, np.exp(-((d - .93) / .018) ** 2)[..., None] * LIME * .13)
    return _u8(f + (g - f) * a + _dither(h, w) * a)


# ---------------------------------------------------------------- moves
def soft_push(img, p, a, frame, seed, props=None):
    """Reticle lock: a slow push to about 1 + 0.06 x amount toward the face while four lime corner brackets close
    in around it and lock, a segmented meter under them filling with the push. The brackets stay outside the face.
    "where": "all". Options: face ([.5, .42]), reverse (false: true pulls out), reticle (true)."""
    if a <= 0: return img.copy()
    e = _ease(p) if not _p(props, 'reverse', False) else 1 - _ease(p)
    s = 1 + .06 * a * e
    cx, cy = _face(props)
    out = img.copy() if s - 1 < 1e-5 else _zoom(img, s, cx, cy, flags=cv2.INTER_CUBIC)
    show = _ease(p / .12) * a
    if not _p(props, 'reticle', True) or show < .004: return out
    h, w = img.shape[:2]; x, y = cx * (w - 1), cy * (h - 1)
    lock = _glide(p / .55); grow = 1.32 - .32 * lock
    hw, hh = .39 * w * grow, .24 * h * grow
    mask = np.zeros((h, w), np.float32)
    _brackets(mask, x, y, hw, hh, w * .075, max(1, int(round(w * .007))))
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):                                  # a tick out from each side
        px, py = x + dx * hw, y + dy * hh
        cv2.line(mask, (int(px), int(py)), (int(px + dx * w * .03), int(py + dy * w * .03)), 1., max(1, int(round(w * .004))), cv2.LINE_AA)
    n, bw = 12, .6 * w / 12; lit = int(round(p * n)); top = y + hh + w * .035
    for i in range(n):
        x0 = x - .3 * w + i * bw
        cv2.rectangle(mask, (int(x0), int(top)), (int(x0 + bw * .7), int(top + w * .018)), 1. if i < lit else .24, -1)
    if lock > .985:                                                                    # locked: a small square and a short line
        cv2.rectangle(mask, (int(x - hw), int(y - hh - w * .05)), (int(x - hw + w * .026), int(y - hh - w * .024)), 1., -1)
        cv2.line(mask, (int(x - hw + w * .045), int(y - hh - w * .037)), (int(x - hw + w * .2), int(y - hh - w * .037)), .7, max(1, int(round(w * .004))), cv2.LINE_AA)
    blink = 1. if not .55 < p < .68 else (1. if int((p - .55) / .033) % 2 == 0 else .45)
    g = _screen(_f(out), _glow(mask, w, .55)[..., None] * LIME * show * blink)
    return _u8(_over(g, LIME, mask[..., None] * show * blink))

def _smear(f, length, vertical):
    """A smooth directional blur about `length` px long (two box passes: a triangle, no stepping)."""
    k = int(round(length / 2)) | 1
    if k < 3: return f
    size = (1, k) if vertical else (k, 1)
    return cv2.blur(cv2.blur(f, size, borderType=cv2.BORDER_REPLICATE), size, borderType=cv2.BORDER_REPLICATE)

def glide_blur(img, p, a, frame, seed, props=None):
    """Signal tear: lands a cut as a signal that is still syncing. The picture arrives travelling, sliced into torn
    bands that snap into place, its bright areas dragging a lime phosphor persistence trail behind them; strongest
    on the first frame and clean at the end. "where": "in" (or "out" to leave the same way). Options: dir
    (left|right|up|down, the way the picture travels; left), travel (1)."""
    k = _c(a) ** 1.4
    if k < .004: return img.copy()
    h, w = img.shape[:2]; d = str(_p(props, 'dir', 'left')); vertical = d in ('up', 'down'); sign = -1 if d in ('left', 'up') else 1
    size = h if vertical else w; travel = float(_p(props, 'travel', 1))
    shift = .03 * size * k * travel
    tear = .085 * w * k
    s = 1 + 2.2 * abs(shift) / size + 2.2 * tear / w + .004 * k
    moved = _zoom(img, s, .5, .5, dx=0 if vertical else -sign * shift, dy=-sign * shift if vertical else 0)
    rng = _rng(seed, frame // 2)
    offset = np.zeros(h, np.float32); lines = np.zeros(h, np.float32); y = 0
    while y < h:
        band = int(h * (.008 + .07 * rng.random() ** 2)) + 1
        if rng.random() < .62:
            offset[y:y + band] = (rng.random() * 2 - 1) * tear
            if rng.random() < .35: lines[y:y + max(1, h // 480)] = 1
        y += band
    xs, ys = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    moved = cv2.remap(moved, xs - offset[:, None], ys, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    f = _smear(_f(moved), .03 * size * k, vertical)
    bright = np.clip((_lum(f)[..., 0] - .42) / .4, 0, 1)
    trail = np.zeros_like(bright)
    for i in range(1, 8):                                                              # the persistence: where the picture just was
        back = -sign * i * .022 * size * k * travel
        m = np.float32([[1, 0, 0 if vertical else back], [0, 1, back if vertical else 0]])
        trail = np.maximum(trail, cv2.warpAffine(bright, m, (w, h), borderMode=cv2.BORDER_REPLICATE) * (1 - i / 8.5))
    g = f * (1 - .3 * k * _scan(h, w))
    g = _screen(g, np.clip(trail - bright * .55, 0, 1)[..., None] * LIME * min(1., 1.15 * k))
    g = _over(g, LIME, lines[:, None, None] * k * .9)
    return _u8(np.clip(g, 0, 1))

def focus_pull(img, p, a, frame, seed, props=None):
    """Block decode: the picture is a matrix of cells that decode to sharp one by one. The more amount, the more
    cells are still coarse blocks (some lime-tinted, some outlined), so "where": "in" decodes after a cut and "out"
    breaks down before one. Options: strength (1: block size), face."""
    k = _c(a)
    if k < .004: return img.copy()
    h, w = img.shape[:2]
    f = _f(_zoom(img, 1 + .018 * k, *_face(props)))
    strength = max(.2, float(_p(props, 'strength', 1)))
    cell = max(4, int(round(w * .1 * strength)))
    cols, rows = math.ceil(w / cell), math.ceil(h / cell)
    rng = _rng(seed, 0)
    threshold = rng.random((rows, cols)).astype(np.float32)
    state = np.clip((k * 1.2 - threshold) * 4, 0, 1)                                   # 0 decoded .. 1 raw
    def blocks(size):
        small = cv2.resize(f, (math.ceil(w / size), math.ceil(h / size)), interpolation=cv2.INTER_AREA)
        return cv2.resize(small, (small.shape[1] * size, small.shape[0] * size), interpolation=cv2.INTER_NEAREST)[:h, :w]
    full = lambda grid: np.repeat(np.repeat(grid, cell, 0), cell, 1)[:h, :w][..., None]
    pick = full((rng.random((rows, cols)) > .5).astype(np.float32))
    raw = blocks(max(2, int(round(cell * (.2 + .45 * k))))) * pick + blocks(max(2, int(round(cell * (.08 + .24 * k))))) * (1 - pick)
    tinted = _ramp(_lum(raw)[..., 0], [(0, VOID), (.45, DEEP), (.75, LIME2 * .85), (1, LIME * .9)])
    raw = np.where(full(rng.random((rows, cols)).astype(np.float32)) < .38, raw + (tinted - raw) * .85, raw)
    s = full(state)
    g = f + (raw - f) * s
    yy, xx = np.mgrid[0:h, 0:w]
    line = max(1, w // 540)
    border = (((xx % cell) < line) | ((yy % cell) < line)).astype(np.float32)[..., None]
    marked = full((rng.random((rows, cols)) < .3).astype(np.float32))
    g = _over(g, LIME, border * marked * s * min(1., k * 1.5) * .85)
    return _u8(np.clip(g, 0, 1))

def speed_ramp(img, p, a, frame, seed, props=None):
    """Datamosh pulse: on the stress the picture lurches toward the face, macroblocks dragging their motion vectors
    outward and the highlights leaving lime radial persistence; the face itself stays readable. "where": "pulse"
    (or "in" to land a cut). Options: face ([.5, .42])."""
    k = _c(a)
    if k < .004: return img.copy()
    h, w = img.shape[:2]; cx, cy = _face(props)
    base = _zoom(img, 1 + .06 * k, cx, cy)
    cell = max(6, w // 12); cols, rows = math.ceil(w / cell), math.ceil(h / cell)
    rng = _rng(seed, frame // 3)
    pull = np.where(rng.random((rows, cols)) < .7 * k, (.05 + .24 * rng.random((rows, cols))) * k, 0).astype(np.float32)
    pull = np.repeat(np.repeat(pull, cell, 0), cell, 1)[:h, :w]
    xs, ys = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    fx, fy = cx * (w - 1), cy * (h - 1)
    away = np.clip((np.hypot(xs - fx, (ys - fy) * .75) / w - .25) / .17, 0, 1).astype(np.float32)
    pull = (pull * away).astype(np.float32)
    moved = cv2.remap(base, (xs - (xs - fx) * pull).astype(np.float32), (ys - (ys - fy) * pull).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    f = _f(moved)
    bright = np.clip((_lum(f)[..., 0] - .4) / .45, 0, 1)
    trail = np.zeros_like(bright)
    for i in range(1, 9):
        trail = np.maximum(trail, _zoom(bright, 1 + .022 * i * k, cx, cy) * (1 - i / 9.5))
    g = _screen(f, (np.clip(trail - bright * .6, 0, 1) * away)[..., None] * LIME * min(1., 1.2 * k))
    g = _over(g, LIME, (pull > .2 * k).astype(np.float32)[..., None] * .24 * k)
    return _u8(np.clip(g, 0, 1))


# ---------------------------------------------------------------- light
def light_sweep(img, p, a, frame, seed, props=None):
    """Scanline sweep: one lime scan bar travels down the picture over the effect's time; behind it a phosphor trail
    where the scanlines light up and the picture's outlines are traced in lime, dying away. Starts and ends
    off-frame. "where": "all". Options: angle (tilt of the bar in degrees, 0), width (length of the trail, 1)."""
    f = _f(img); h, w = img.shape[:2]
    ang = math.radians(float(_p(props, 'angle', 0))); width = max(.2, float(_p(props, 'width', 1)))
    nx, ny = _grid(h, w)
    d = (ny * .5 + .5) + nx * .5 * math.tan(ang) * (w / h)                              # frame heights down
    reach = abs(math.tan(ang)) * .5 * (w / h)
    c = -reach - .05 + (1 + 2 * reach + .05 + .55 * width) * (.4 * p + .6 * _ease(p))
    behind = c - d
    trail = np.where(behind >= 0, np.exp(-np.maximum(behind, 0) / (.13 * width)), 0)[..., None].astype(np.float32)
    bar = (np.exp(-.5 * (behind * h / max(1., w * .0036)) ** 2) + .4 * np.exp(-(behind / .012) ** 2))[..., None].astype(np.float32)
    lum = _lum(f)[..., 0]
    g = f * (1 - .55 * trail)
    g = _screen(g, trail * LIME * (.2 + .22 * (1 - _scan(h, w))) * (.35 + .65 * lum[..., None]))
    lines = _edges(lum, w) * trail
    g = _screen(g, _glow(lines[..., 0], w, .45)[..., None] * LIME)
    g = _over(g, LIME, lines * 1.3)
    g = _over(g, LIME, bar)
    return _u8(f + (np.clip(g, 0, 1) - f) * a + _dither(h, w) * a)

def siren_glow(img, p, a, frame, seed, props=None):
    """Alert pulse: segmented level meters climb both edges of the frame in turn while lime light swells from the
    top-left corner and cool grey from the top-right, sinusoidally, about two cycles a second; it fades itself
    in and out. No strobe. "where": "all". Options: rate (cycles per second, 2), reach (1)."""
    f = _f(img); h, w = img.shape[:2]; nx, ny = _grid(h, w)
    secs, fps = float(_p(props, 'seconds', 2.)), float(_p(props, 'fps', 30))
    t = p * max(0., secs - 1 / fps); rate = float(_p(props, 'rate', 2))
    fade = _ease(t / .3) * _ease((secs - t) / .3)
    s = math.sin(2 * math.pi * rate * t)
    left, right = .5 + .5 * s, .5 - .5 * s
    reach = .95 * float(_p(props, 'reach', 1)); asp = h / w
    fall = lambda side: np.exp(-(((nx - side) ** 2 + ((ny + 1) * asp * .55) ** 2) / reach ** 2))[..., None]
    la, lb = fall(-1) * (.2 + .8 * left), fall(1) * (.2 + .8 * right)
    k = fade * a
    g = f * (1 - .18 - .3 * la * (1 - LIME))
    g = _screen(g, la * LIME * .42 + lb * DIM * .38)
    meter = np.zeros((h, w), np.float32); lit = np.zeros((h, w), np.float32)
    n = 26; top, bottom = .16 * h, .74 * h; pitch = (bottom - top) / n
    for level, x0 in ((left, .022 * w), (right, .946 * w)):
        count = .1 * n + .9 * level * n
        for i in range(n):
            y1 = bottom - i * pitch
            cv2.rectangle(lit if i < count else meter, (int(x0), int(y1 - pitch * .66)), (int(x0 + .032 * w), int(y1 - 1)), 1., -1)
    g = _over(g, RULE, meter[..., None] * .85)
    g = _screen(g, _glow(lit, w, .8)[..., None] * LIME)
    g = _over(g, LIME, lit[..., None])
    return _u8(f + (np.clip(g, 0, 1) - f) * k + _dither(h, w) * k)


@lru_cache(maxsize=8)
def _beacon_grid(h, w, k=2):
    """Half-size polar coordinates about the two radar origins, which sit just above the top corners: for each,
    the angle from 'along the top edge toward the middle' (0) round to 'straight down' (pi / 2), and the
    distance in frame widths."""
    hs, ws = max(2, h // k), max(2, w // k)
    v, u = np.mgrid[0:hs, 0:ws].astype(np.float32)
    u = (u + .5) / ws; v = (v + .5) / ws                                              # both in frame widths
    dy = v + .09
    left, right = u + .07, 1.07 - u                                                   # distance in from each beacon
    return (np.arctan2(dy, left), np.hypot(left, dy)), (np.arctan2(dy, right), np.hypot(right, dy))

def siren_beams(img, p, a, frame, seed, props=None):
    """Radar sweep: two radar scopes just above the top corners, each a lime sweep arm with a decaying phosphor
    wedge behind it that lights range rings, spokes and the outlines of the room as it passes, the two in
    counter-phase. The room dims so they read. Motion-blurred and faded in and out over 15% of the time: no
    strobe. "where": "all". Options: rate (turns per second, 1), dim (.3), spread (length of the wedge, 1),
    phase (turns, 0: shifts which side comes first)."""
    f = _f(img); h, w = img.shape[:2]
    secs, fps = float(_p(props, 'seconds', 1.)), float(_p(props, 'fps', 30))
    rate, dim = float(_p(props, 'rate', 1)), _c(_p(props, 'dim', .3), 0, .6)
    tail = .62 * max(.2, float(_p(props, 'spread', 1)))
    t = p * max(0., secs - 1 / fps)
    k = a * _ease(p / .15) * _ease((1 - p) / .15)
    if k < .002: return img.copy()
    wedges, arms, scopes = 0., 0., 0.
    for i, (theta, r) in enumerate(_beacon_grid(h, w)):
        wedge, arm = 0., 0.
        for sub in (-.3, 0., .3):
            turn = rate * (t + sub * .6 / fps) + .2 + float(_p(props, 'phase', 0)) + .5 * i
            angle = math.pi / 4 + 2 * math.pi * (turn - .5)
            behind = np.remainder(angle - theta + .12, 2 * math.pi) - .12
            wedge = wedge + np.where(behind >= 0, np.exp(-np.maximum(behind, 0) / tail), 0) / 3
            arm = arm + np.exp(-((behind * r) / .006) ** 2) / 3
        far = np.exp(-(r / 2.1) ** 2)
        rings = np.exp(-((np.remainder(r, .24) - .12) / .0028) ** 2)
        spokes = np.exp(-(((np.remainder(theta, math.pi / 8) - math.pi / 16) * r) / .0022) ** 2)
        up = lambda m: cv2.resize(m.astype(np.float32), (w, h), interpolation=cv2.INTER_LINEAR)[..., None]
        wedges = np.maximum(wedges, up(wedge * far))
        arms = np.maximum(arms, up(arm * far))
        scopes = np.maximum(scopes, up(np.maximum(rings, spokes) * far * (.07 + wedge)))
    lum = _lum(f)[..., 0]
    g = f * (1 - dim * (1 - .45 * wedges))
    g = g * (1 - .6 * wedges * (1 - LIME))
    g = _screen(g, wedges * LIME * .26)
    outline = _edges(lum, w) * np.clip(wedges * 1.5, 0, 1)
    g = _over(g, LIME, outline * .75)
    g = _over(g, LIME, scopes * .8)
    g = _screen(g, _glow(arms[..., 0], w, .75)[..., None] * LIME)
    g = _over(g, LIME, arms)
    return _u8(f + (np.clip(g, 0, 1) - f) * k + _dither(h, w) * k)


def _hue_band(hue, lo, hi, soft):
    """1 for hues inside lo..hi degrees (may wrap through 0), falling to 0 over `soft` degrees outside."""
    mid, half = (lo + ((hi - lo) % 360) / 2) % 360, ((hi - lo) % 360) / 2
    d = np.abs(np.remainder(hue - mid + 180, 360) - 180)
    m = np.clip((half + soft - d) / soft, 0, 1)
    return m * m * (3 - 2 * m)

_COVER_TONES = {                                                                      # (shadow tint, tint of the dimmed room), B G R
    'cool': (np.float32([.028, .010, -.004]), np.float32([1.12, 1.0, .88])),          # blue-black
    'warm': (np.float32([-.008, .020, .004]), np.float32([.84, 1.05, .93])),          # olive phosphor
    'neutral': (np.float32([0., 0., 0.]), np.float32([1., 1., 1.])),
}

def moody_cover(img, p, a, frame, seed, props=None):
    """Recon grade: a scan line travels down and the room behind the speaker becomes a night-console view: dropped
    to near-black, drained of colour, its outlines traced in glowing lime over a faint dot grid and scanlines,
    while skin keeps its colour and most of its light and no lines are drawn near the face. "where": "all".
    Options: tone ('cool' blue-black | 'warm' olive | 'neutral'; cool), face ([.5, .42]: put it on the speaker's
    face), fade (.3: share of the time the scan takes), fade_out (0), depth (1: how far the room drops),
    grain (1)."""
    f = _f(img); h, w = img.shape[:2]
    fade_in, fade_out = float(_p(props, 'fade', .3)), float(_p(props, 'fade_out', 0))
    arrive = _ease(p / fade_in) if fade_in > 0 else 1.
    k = a * (1 - _ease((p - (1 - fade_out)) / fade_out) if fade_out > 0 else 1.)
    if k < .002 or arrive <= 0: return img.copy()
    shadow_tint, room_tint = _COVER_TONES.get(str(_p(props, 'tone', 'cool')), _COVER_TONES['cool'])
    depth = float(_p(props, 'depth', 1))
    half = cv2.resize(f, (max(2, w // 2), max(2, h // 2)), interpolation=cv2.INTER_AREA)
    hsv = cv2.cvtColor(half, cv2.COLOR_BGR2HSV); hue, sat = hsv[..., 0], hsv[..., 1]
    chroma = np.clip((sat - .10) / .16, 0, 1) * np.clip(hsv[..., 2] / .08, 0, 1)
    masks = np.dstack([chroma * _hue_band(hue, 330, 10, 10), chroma * _hue_band(hue, 5, 35, 7)])
    masks = cv2.resize(cv2.GaussianBlur(masks, (0, 0), max(.6, w * .002)), (w, h), interpolation=cv2.INTER_LINEAR)
    red, skin = masks[..., 0:1], masks[..., 1:2]
    nx, ny = _grid(h, w); fx, fy = _face(props)
    d = np.sqrt((nx * .5 + .5 - fx) ** 2 + ((ny * .5 + .5 - fy) * (h / w) * .78) ** 2)
    fall = np.clip((d - .27) / .3, 0, 1); fall = (fall * fall * (3 - 2 * fall))[..., None]
    keep = np.clip((red + skin) * (1 - .8 * fall), 0, 1)
    room = 1 - depth * (.5 + .27 * fall)
    subject = 1 - depth * (.08 + .3 * fall)
    g = f * (room + (subject - room) * keep)
    l1 = _lum(g)
    g = l1 + (g - l1) * (.28 + .72 * keep)
    g = g * (room_tint + (1 - room_tint) * keep)
    g = g + .2 * g * (1 - g) * (2 * g - 1)
    dark = 1 - _lum(g); g = g + dark * dark * dark * (1 - .85 * keep) * shadow_tint
    g = g * (1 - .16 * _scan(h, w) * (1 - keep))
    pitch = max(6, w // 22)
    yy, xx = np.mgrid[0:h, 0:w]
    r = max(1, w // 360)
    dots = (((xx % pitch) < r) & ((yy % pitch) < r)).astype(np.float32)[..., None]
    g = _over(g, DIM, dots * fall * .55)
    lines = _edges(_lum(f)[..., 0], w) * fall * (1 - .6 * skin)
    g = _screen(g, _glow(lines[..., 0], w, .4)[..., None] * LIME)
    g = _over(g, LIME, lines * .82)
    g = np.clip(g + _grain(h, w, seed, frame) * (.012 * float(_p(props, 'grain', 1))), 0, 1)
    if arrive >= 1: return _u8(f + (g - f) * k)
    y = (ny * .5 + .5)[..., None]
    edge = -.03 + 1.06 * arrive
    out = f + (g - f) * np.clip((edge - y) * h / 3 + .5, 0, 1)
    on = math.sin(math.pi * arrive) ** .35
    out = _screen(out, np.where(y <= edge, np.exp(-np.maximum(edge - y, 0) / .06), 0) * LIME * .4 * on)
    out = _over(out, LIME, np.exp(-.5 * ((y - edge) * h / max(1., w / 270)) ** 2) * on)
    return _u8(f + (np.clip(out, 0, 1) - f) * k)


EFFECTS = {fn.__name__: fn for fn in (editorial_grade, moody_grade, paper_grain, vignette_soft, soft_push, glide_blur, focus_pull, speed_ramp, light_sweep, siren_glow, siren_beams, moody_cover)}
for _fn in EFFECTS.values(): _fn.takes_props = True
