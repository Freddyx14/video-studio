"""Papercut theme effects: hand-made magazine COLLAGE and stop-motion. Loaded by library/_shared/effects_engine.load_theme().

    EFFECTS = {name: fn(img, progress, amount, frame, seed, props=None) -> img}     BGR uint8 in and out

The picture is rebuilt out of paper: torn pieces with thin white cut borders and soft paper shadows, halftone
newsprint dots, mis-registered ink, scraps and tape. Palette: cream #F3EADA, sand #E8DCC4, kraft #C8A878,
white #FFFDF8, ink #2B2118 and ONE accent, tomato #F2452D.

Everything moves on a STEPPED 12 fps clock: step = frame // 2.5, so every jitter, flutter and tear holds for
2 or 3 frames at 30 fps and feels like stop-motion. Progress is stepped the same way (props.seconds, which the
pipeline adds, tells how long the effect runs; 2 s when absent).

Stateless and deterministic: randomness only from (seed, step, piece) hashes; shapes that must not change are
cached per (size, seed). The input is never modified and the untouched picture comes back as amount goes to 0.

  collage_cutout       the picture cut into 5-6 torn paper pieces, each nudged, with white borders and shadows
  collage_stopmotion   the picture as a torn photo print on a collage table; scraps, tape and an arrow pop in
  collage_halftone     newsprint halftone dots in ink and tomato, slightly mis-registered, mixing in
  collage_scraps       the picture untouched in the middle; scraps, tape and paper shapes flutter round the edges
  collage_rip_reveal   paper layers ripped away in strips (white fibre rims) to reveal the picture
  collage_torn_person  the person cut out with a torn white rim, standing on a collage table (needs the matte)
  collage_tape_frame   the picture as a white-bordered print taped by its four corners to a sand table
  collage_paper_grade  grade: faded warm paper print, grain and fibres, worn edges
  collage_offset_shadow  a flat tomato cut-paper silhouette pasted behind the person, torn white rim (needs the matte)
  collage_cutpaper_zoom  a zoom built from stacked, ever tighter torn prints slapped down one after another
  collage_jitter_strips  glitch as collage: torn horizontal strips slide and settle, kraft showing at the ends
  collage_split_cut    the picture scissor-cut along a slant, halves slide apart, tape across the seam
  collage_torn_bands   torn paper bands over the top and bottom edges, room for a headline and a caption
  collage_creased      folded-and-opened print: white stress lines, light and shade along the creases
Storyboard "where": "all" for all of them (they time themselves over the effect's seconds).
"""
import math
from functools import lru_cache
import cv2
import numpy as np

F32 = np.float32


def _bgr(hex_color): return tuple(int(hex_color[i:i + 2], 16) / 255 for i in (5, 3, 1))
import json as _json, pathlib as _pl
_T = _json.loads((_pl.Path(__file__).resolve().parent.parent / 'theme.json').read_text(encoding='utf8'))['colors']      # the theme's single source of truth
CREAM, SAND, KRAFT, WHITE, INK, TOMATO = (_bgr(_T[r]) for r in ('paper', 'stone', 'clay', 'card', 'ink', 'crimson'))
TAPE = tuple(a * .62 + b * .38 for a, b in zip(KRAFT, WHITE))
KRAFT_DK = tuple(c * .9 for c in KRAFT)


def _c(x, lo=0., hi=1.): return min(max(float(x), lo), hi)
def _ease(x): x = _c(x); return x * x * (3 - 2 * x)
def _step(frame): return int(frame // 2.5)                               # the 12 fps clock
def _rng(seed, *keys): return np.random.default_rng(np.random.SeedSequence([abs(int(seed)) & 0x7fffffff] + [abs(int(k)) for k in keys]))
def _p(props, key, default):
    v = (props or {}).get(key, default)
    return default if v is None else v
def _sp(p, props):
    """Progress held on the 12 fps clock."""
    n = max(1., float(_p(props, 'seconds', 2)) * 12)
    return min(1., math.floor(p * n + 1e-6) / n)
def _pop(t):
    """Back-out overshoot 0 -> 1 -> 0 (scale of a scrap that is slapped down)."""
    if t <= 0: return 0.
    if t >= 1: return 1.
    x = t - 1; return 1 + 2.7 * x ** 3 + 1.7 * x * x
def _f(img): return img.astype(F32) * (1 / 255)
def _u8(a): return np.clip(np.rint(a * 255), 0, 255).astype(np.uint8)


# ------------------------------------------------------------------ paper
@lru_cache(maxsize=10)
def _paper(h, w, col, seed):
    """A sheet of paper: soft mottling, grain and a few fibres. uint8 so the cache stays small."""
    r = np.random.default_rng(seed)
    lo = cv2.resize(r.standard_normal((h // 28 + 3, w // 28 + 3)).astype(F32), (w, h), interpolation=cv2.INTER_CUBIC)
    mid = cv2.resize(r.standard_normal((h // 5 + 3, w // 5 + 3)).astype(F32), (w, h), interpolation=cv2.INTER_LINEAR)
    t = lo * .022 + mid * .013
    fib = np.zeros((h, w), F32)
    for _ in range(int(h * w / 14000)):
        x, y = r.uniform(0, w), r.uniform(0, h); L = r.uniform(.01, .03) * w; a = r.uniform(0, math.pi)
        cv2.line(fib, (int(x), int(y)), (int(x + L * math.cos(a)), int(y + L * math.sin(a))), float(r.choice([-1, 1]) * r.uniform(.02, .05)), 1)
    t += cv2.GaussianBlur(fib, (0, 0), .6)
    return _u8(np.array(col, F32) * (1 + t[..., None]))


def _tex(h, w, col, seed=3): return _paper(h, w, tuple(round(float(c), 4) for c in col), seed)


# ------------------------------------------------------------------ torn shapes
def _jag(pts, rng, amp, seg):
    """Tear the straight edges of a closed polygon: a wandering offset plus the odd bite."""
    pts = np.asarray(pts, F32); out = []
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]; d = b - a; L = float(np.hypot(*d))
        if L < 1e-3: continue
        nrm = np.array([-d[1], d[0]], F32) / L; off = 0.
        for j in range(max(2, int(L / seg))):
            off = .45 * off + rng.uniform(-1, 1) * amp * (2.3 if rng.random() < .1 else 1.)
            out.append(a + d * (j / max(2, int(L / seg))) + nrm * off)
    return np.array(out, F32)


def _blob(rng, cx, cy, rx, ry, n, amp, ang=0.):
    """A ragged paper scrap: n corners round an ellipse, then torn."""
    t = np.sort(rng.uniform(0, 2 * math.pi, n)) if n > 3 else np.linspace(0, 2 * math.pi, n, endpoint=False)
    t = np.linspace(0, 2 * math.pi, n, endpoint=False) + rng.uniform(-.25, .25, n)
    r = rng.uniform(.75, 1.05, n)
    pts = np.stack([np.cos(t) * rx * r, np.sin(t) * ry * r], 1)
    ca, sa = math.cos(ang), math.sin(ang)
    pts = pts @ np.array([[ca, sa], [-sa, ca]], F32) + [cx, cy]
    return _jag(pts, rng, amp, max(4., amp * 3))


def _rot(pts, ang_deg, cx, cy, scale=1., dx=0., dy=0.):
    a = math.radians(ang_deg); ca, sa = math.cos(a) * scale, math.sin(a) * scale
    q = np.asarray(pts, F32) - [cx, cy]
    return np.stack([q[:, 0] * ca - q[:, 1] * sa + cx + dx, q[:, 0] * sa + q[:, 1] * ca + cy + dy], 1)


# ------------------------------------------------------------------ compositing a piece of paper
def _comp(canvas, x0, y0, m, content, border=2., shadow=(3., 5.), blur=5., k=.34, seed=0, alpha=1., rim=WHITE):
    """Lay one piece on the canvas (float32 BGR 0..1): soft shadow, white fibre rim, then the paper itself.
    `m` (float32 mask) and `content` (float32 colours) are the piece's region at (x0, y0) on the canvas."""
    rh, rw = m.shape
    reg = canvas[y0:y0 + rh, x0:x0 + rw]
    if k > 0:
        sm = cv2.warpAffine(m, np.float32([[1, 0, shadow[0]], [0, 1, shadow[1]]]), (rw, rh))
        sm = cv2.GaussianBlur(sm, (0, 0), max(.6, blur))
        reg *= (1 - k * sm * alpha)[..., None]
    if border >= .6:
        r = max(1, int(round(border)))
        dil = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
        fib = cv2.resize(np.random.default_rng(seed).random((rh // 2 + 2, rw // 2 + 2)).astype(F32), (rw, rh), interpolation=cv2.INTER_LINEAR)
        ra = np.clip(dil * (fib > .16) * (.88 + .12 * fib) * alpha, 0, 1)[..., None]
        reg[:] = reg * (1 - ra) + np.array(rim, F32) * ra
    a = (m * alpha)[..., None]
    reg[:] = reg * (1 - a) + content * a


def _poly_piece(canvas, pts, paper, seed=0, **kw):
    """Lay a polygon (canvas coordinates) cut from a sheet `paper` (uint8 HxWx3 of canvas size, or a colour)."""
    H, W = canvas.shape[:2]
    pts = np.asarray(pts, F32)
    pad = int(kw.get('border', 2) + kw.get('blur', 5) * 2.5 + max(abs(v) for v in kw.get('shadow', (3, 5))) + 3)
    x0, y0 = max(0, int(pts[:, 0].min()) - pad), max(0, int(pts[:, 1].min()) - pad)
    x1, y1 = min(W, int(pts[:, 0].max()) + pad + 1), min(H, int(pts[:, 1].max()) + pad + 1)
    if x1 <= x0 or y1 <= y0: return
    m = np.zeros((y1 - y0, x1 - x0), np.uint8)
    cv2.fillPoly(m, [np.rint((pts - [x0, y0]) * 16).astype(np.int32)], 255, cv2.LINE_AA, shift=4)
    if isinstance(paper, np.ndarray): content = paper[y0:y1, x0:x1].astype(F32) * (1 / 255)
    else: content = np.broadcast_to(np.array(paper, F32), (y1 - y0, x1 - x0, 3))
    _comp(canvas, x0, y0, m.astype(F32) * (1 / 255), content, seed=seed, **kw)


def _warp_piece(canvas, src, mask, box, M, seed=0, **kw):
    """Lay a piece whose pixels live in `src`/`mask` (piece space) through the 2x3 affine M. box = (x, y, w, h) of the
    piece in piece space."""
    H, W = canvas.shape[:2]
    bx, by, bw, bh = box
    cs = cv2.transform(np.float32([[[bx, by], [bx + bw, by], [bx + bw, by + bh], [bx, by + bh]]]), M)[0]
    pad = int(kw.get('border', 2) + kw.get('blur', 5) * 2.5 + max(abs(v) for v in kw.get('shadow', (3, 5))) + 3)
    x0, y0 = max(0, int(cs[:, 0].min()) - pad), max(0, int(cs[:, 1].min()) - pad)
    x1, y1 = min(W, int(cs[:, 0].max()) + pad + 1), min(H, int(cs[:, 1].max()) + pad + 1)
    if x1 <= x0 or y1 <= y0: return
    M2 = M.copy(); M2[:, 2] -= [x0, y0]
    m = cv2.warpAffine(mask, M2, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR)
    content = cv2.warpAffine(src, M2, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    _comp(canvas, x0, y0, m, content, seed=seed, **kw)


def _print(f, rng, s, grain=.012, shift=1.3):
    """Printed-ink look for the photo: ink mis-registered (blue and red planes slip apart by a pixel or two),
    a warm paper lift and fine grain."""
    h, w = f.shape[:2]
    dx, dy = rng.uniform(-1, 1) * shift * s, rng.uniform(-1, 1) * shift * s
    out = f.copy()
    out[..., 0] = cv2.warpAffine(f[..., 0], np.float32([[1, 0, dx], [0, 1, dy]]), (w, h), borderMode=cv2.BORDER_REPLICATE)
    out[..., 2] = cv2.warpAffine(f[..., 2], np.float32([[1, 0, -dx], [0, 1, -dy]]), (w, h), borderMode=cv2.BORDER_REPLICATE)
    out = out * .95 + np.array(CREAM, F32) * .04
    g = cv2.resize(rng.standard_normal((h // 2 + 1, w // 2 + 1)).astype(F32), (w, h)) * grain
    return np.clip(out + g[..., None], 0, 1)


def _finish(f, canvas, k):
    return _u8(f + (np.clip(canvas, 0, 1) - f) * k)


# ================================================================== 1. collage_cutout
@lru_cache(maxsize=6)
def _cut_labels(h, w, seed):
    """Irregular torn regions: a weighted Voronoi whose borders are wobbled, so cuts run jagged and the big centre
    piece (where the subject is) is cut round, never through."""
    r = np.random.default_rng(seed * 7919 + 13)
    cands = [(.5, .47, .27), (.14, .12, 0), (.86, .14, 0), (.2, .88, 0), (.82, .9, 0), (.06, .52, 0), (.95, .56, 0)]
    n = 5 + int(seed) % 2
    cands = cands[:5] + ([cands[5]] if n == 6 else [])
    yy, xx = np.mgrid[0:h, 0:w].astype(F32)
    X, Y = xx / w, yy / w
    def field(cells, amp):
        small = r.standard_normal((int(cells * h / w) + 3, cells + 3)).astype(F32)
        return cv2.resize(small, (w, h), interpolation=cv2.INTER_LINEAR) * amp
    X = X + field(4, .03) + field(18, .009) + field(80, .0025)
    Y = Y + field(4, .03) + field(18, .009) + field(80, .0025)
    best = np.full((h, w), 9., F32); lab = np.zeros((h, w), np.uint8); seeds = []
    for i, (fx, fy, bonus) in enumerate(cands):
        sx, sy = fx + (r.uniform(-.05, .05) if i else 0), (fy + (r.uniform(-.05, .05) if i else 0)) * h / w
        seeds.append((sx, sy))
        d = np.hypot(X - sx, Y - sy) - bonus
        better = d < best; best = np.where(better, d, best); lab[better] = i
    pieces = []
    for i in range(len(cands)):
        m = (lab == i).astype(F32)
        m = cv2.GaussianBlur(m, (0, 0), .8)
        ys, xs = np.nonzero(m > .5)
        if len(xs) == 0: continue
        pieces.append(dict(mask=m, c=(float(xs.mean()), float(ys.mean())), box=(int(xs.min()) - 2, int(ys.min()) - 2, int(xs.max() - xs.min()) + 5, int(ys.max() - ys.min()) + 5),
                           ang=float(r.uniform(-1, 1)), off=r.uniform(-1, 1, 2).astype(F32), center=(i == 0)))
    order = [i for i in r.permutation(len(pieces)) if not pieces[i]['center']] + [i for i in range(len(pieces)) if pieces[i]['center']]
    return pieces, order


def collage_cutout(img, progress, amount, frame, seed, props=None):
    """The picture as 5-6 torn paper layers, each slightly offset and rotated, with a white cut border and a soft
    paper shadow; they re-jitter every 1/12 s. The big middle piece keeps the subject whole and stays on top."""
    h, w = img.shape[:2]; s = w / 1080; step = _step(frame); sp = _sp(progress, props)
    f = _f(img); k = _ease(sp / .16); look = _ease(sp / .34)
    if k < .002: return img.copy()
    pieces, order = _cut_labels(h, w, int(seed))
    canvas = _tex(h, w, KRAFT, 5).astype(F32) * (1 / 255)
    rb = _rng(seed, 99)
    _poly_piece(canvas, _jag([(-.1 * w, .84 * h), (1.1 * w, .78 * h), (1.1 * w, .88 * h), (-.1 * w, .94 * h)], rb, 3 * s, 8 * s), _tex(h, w, TOMATO, 11), border=1, k=.2)   # the tomato scrap that shows in the gaps
    src = _print(f, _rng(seed, step, 1), s)
    for i in order:
        pc = pieces[i]; rj = _rng(seed, step, i + 7)
        calm = .35 if pc['center'] else 1.
        ang = (pc['ang'] * 4 + rj.uniform(-1.2, 1.2)) * look * calm
        off = (pc['off'] * .05 * w + rj.uniform(-1, 1, 2) * .006 * w) * look * calm
        M = cv2.getRotationMatrix2D(pc['c'], ang, 1 + (.012 if pc['center'] else .03) * look)
        M[:, 2] += off
        _warp_piece(canvas, src, pc['mask'], pc['box'], M, seed=i + step, border=max(1.6, 6 * s * look), shadow=(5 * s, 9 * s), blur=max(1.5, 8 * s), k=.5 * look)
    return _finish(f, canvas, k * float(amount))


# ================================================================== 2. collage_stopmotion
def _arrow(canvas, p0, p1, p2, s, rng, step):
    """A dashed hand-drawn arrow along a quadratic curve, in tomato pen."""
    h, w = canvas.shape[:2]
    t = np.linspace(0, 1, 60, dtype=F32)[:, None]
    pts = (1 - t) ** 2 * np.array(p0, F32) + 2 * (1 - t) * t * np.array(p1, F32) + t ** 2 * np.array(p2, F32)
    pts += rng.uniform(-1, 1, pts.shape).astype(F32) * 1.2 * s
    seg = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
    m = np.zeros((h, w), np.uint8); th = max(1, int(round(6 * s)))
    dash = 34 * s
    for a in range(len(pts) - 1):
        if int(seg[a] / dash) % 2 == 0: cv2.line(m, tuple(np.rint(pts[a] * 8).astype(int)), tuple(np.rint(pts[a + 1] * 8).astype(int)), 255, th, cv2.LINE_AA, shift=3)
    d = pts[-1] - pts[-4]; d /= max(1e-3, float(np.hypot(*d)))
    for sg in (1, -1):
        v = np.array([d[0] * math.cos(.5) - sg * d[1] * math.sin(.5), sg * d[0] * math.sin(.5) + d[1] * math.cos(.5)], F32)
        tip = pts[-1] - v * 46 * s + rng.uniform(-1, 1, 2) * 1.5 * s
        cv2.line(m, tuple(np.rint(pts[-1] * 8).astype(int)), tuple(np.rint(tip * 8).astype(int)), 255, th, cv2.LINE_AA, shift=3)
    a = cv2.GaussianBlur(m.astype(F32) * (1 / 255), (0, 0), .6)[..., None] * .95
    canvas[:] = canvas * (1 - a) + np.array(TOMATO, F32) * a


def _tape(canvas, cx, cy, ang, s, rng, length=.17, width=.048, k=.18):
    """A strip of translucent masking tape with torn zig-zag ends."""
    w = canvas.shape[1]; L, Wd = length * w / 2, width * w / 2
    n = 6
    left = [(-L + (j % 2) * 5 * s * rng.uniform(.5, 1.4), -Wd + 2 * Wd * j / (n - 1)) for j in range(n)]
    right = [(L - ((j + 1) % 2) * 5 * s * rng.uniform(.5, 1.4), Wd - 2 * Wd * j / (n - 1)) for j in range(n)]
    pts = _rot(np.array(left + right, F32), ang, 0, 0, 1, cx, cy)
    H, W = canvas.shape[:2]
    _poly_piece(canvas, pts, TAPE, border=0, k=k, blur=max(1., 2.5 * s), shadow=(1.5 * s, 2.5 * s), alpha=.8)


@lru_cache(maxsize=6)
def _table_scraps(h, w, seed):
    r = np.random.default_rng(seed * 31 + 5); s = w / 1080
    spots = [(.05, .035, KRAFT, 0), (.96, .1, SAND, 1), (.03, .93, KRAFT, 2), (.93, .945, WHITE, 3), (.5, .965, KRAFT_DK, 4), (.1, .5, WHITE, 5), (.95, .52, KRAFT, 6), (.88, .02, TOMATO, 7)]
    out = []
    for i, (fx, fy, col, _) in enumerate(spots):
        size = r.uniform(.11, .17) * w
        poly = _blob(r, 0, 0, size * r.uniform(.8, 1.1), size * r.uniform(.5, .8), 5 + i % 3, 3.5 * s, r.uniform(-.8, .8))
        out.append(dict(poly=poly, c=(fx * w + r.uniform(-.02, .02) * w, fy * h + r.uniform(-.015, .015) * h), col=col, t0=.05 + i * .045, ang=float(r.uniform(-16, 16))))
    return out


def collage_stopmotion(img, progress, amount, frame, seed, props=None):
    """The picture as a torn photo print on a collage table (sand with kraft scraps, tape and a dashed arrow). The
    print boils at 12 fps (+-1 deg, +-3 px, torn edges re-cut); the scraps pop onto the table over the first part."""
    h, w = img.shape[:2]; s = w / 1080; step = _step(frame); sp = _sp(progress, props)
    f = _f(img); k = _ease(sp / .12)
    if k < .002: return img.copy()
    rj = _rng(seed, step, 3)
    canvas = _tex(h, w, SAND, 7).astype(F32) * (1 / 255)
    for i, sc in enumerate(_table_scraps(h, w, int(seed))):                               # scraps: they pop in, then boil
        sz = _pop((sp - sc['t0']) / .1)
        if sz <= 0: continue
        r2 = _rng(seed, step, 40 + i)
        poly = _rot(sc['poly'], sc['ang'] + r2.uniform(-2.5, 2.5), 0, 0, sz, sc['c'][0] + r2.uniform(-3, 3) * s, sc['c'][1] + r2.uniform(-3, 3) * s)
        _poly_piece(canvas, poly, _tex(h, w, sc['col'], 20 + i), seed=i, border=max(1.2, 2.4 * s), shadow=(3 * s, 5 * s), blur=max(1.2, 5 * s), k=.34)
    # the photo print
    shrink = 1 - .15 * _ease(sp / .22)
    ang = rj.uniform(-1, 1); jx, jy = rj.uniform(-3, 3) * s, rj.uniform(-3, 3) * s
    cx, cy = w / 2 + jx, h * (.5 - .035 * _ease(sp / .22)) + jy
    rt = _rng(seed, 5)
    inset = .008 * w
    rect = [(inset, inset), (w - inset, inset), (w - inset, h - inset), (inset, h - inset)]
    poly = _jag(rect, rt, 2.6 * s * (w / 1080 > 0 and 1), 9 * s)
    poly = poly + _rng(seed, step, 8).uniform(-1.2, 1.2, poly.shape).astype(F32) * s      # the torn edge boils
    m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.rint(poly * 16).astype(np.int32)], 255, cv2.LINE_AA, shift=4)
    M = cv2.getRotationMatrix2D((w / 2, h / 2), ang, shrink); M[:, 2] += [cx - w / 2, cy - h / 2]
    src = _print(f, _rng(seed, step, 1), s)
    _warp_piece(canvas, src, m.astype(F32) * (1 / 255), (0, 0, w, h), M, seed=step, border=max(1.5, 6 * s), shadow=(5 * s, 8 * s), blur=max(1.5, 8 * s), k=.42)
    if sp > .2:                                                                        # tape on two corners, then the arrow
        t = _ease((sp - .2) / .1)
        tl = cv2.transform(np.float32([[[.07 * w, .05 * h], [.93 * w, .95 * h]]]), M)[0]
        for (px, py), a0 in ((tl[0], -38), (tl[1], -38)):
            _tape(canvas, px + rj.uniform(-1.5, 1.5) * s, py + rj.uniform(-1.5, 1.5) * s, a0 + rj.uniform(-3, 3), s, _rng(seed, 77), k=.2 * t)
    if sp > .32:
        _arrow(canvas, (.12 * w, .965 * h), (.3 * w, .985 * h), (.5 * w, .95 * h), s, _rng(seed, step, 61), step)
    return _finish(f, canvas, k * float(amount))


# ================================================================== 3. collage_halftone
def collage_halftone(img, progress, amount, frame, seed, props=None):
    """Newsprint halftone: coarse dots at 45 deg in ink for the darks, a second screen in tomato at 15 deg for the
    mid-tones, slightly mis-registered (it slips a pixel or two each 1/12 s), on cream paper. Mixes in with progress."""
    h, w = img.shape[:2]; s = w / 1080; step = _step(frame); sp = _sp(progress, props)
    f = _f(img); k = _ease(sp * 1.5)
    if k < .002: return img.copy()
    cell = max(3.2, w / 62 * float(_p(props, 'size', 1)))
    lum = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
    L = cv2.GaussianBlur(lum, (0, 0), cell * .4)
    L = np.clip((L - .04) / .9, 0, 1) ** .65
    r = _rng(seed, step, 2)
    mis = r.uniform(-1, 1, 2) * (2.2 * s + cell * .12)
    yy, xx = np.mgrid[0:h, 0:w].astype(F32)
    def screen(dark, deg, ox, oy, grow):
        a = math.radians(deg); u = (xx + ox) * math.cos(a) + (yy + oy) * math.sin(a); v = -(xx + ox) * math.sin(a) + (yy + oy) * math.cos(a)
        fu, fv = u / cell, v / cell
        dist = np.hypot(fu - np.rint(fu), fv - np.rint(fv))
        rad = np.sqrt(np.clip(dark, 0, 1)) * .72 * grow
        return np.clip((rad - dist) * cell + .5, 0, 1)
    grow = .5 + .5 * _ease(sp * 1.6)
    ink = screen(np.clip((1 - L) * 1.25 - .22, 0, 1), 45, 0, 0, grow)
    tomato = screen(np.clip(1 - np.abs(L - .62) / .42, 0, 1) * .7, 15, mis[0], mis[1], grow)
    paper = _tex(h, w, CREAM, 9).astype(F32) * (1 / 255)
    out = paper * (1 - tomato[..., None] * .96) + np.array(TOMATO, F32) * (tomato[..., None] * .96)
    out = out * (1 - ink[..., None] * .97) + np.array(INK, F32) * (ink[..., None] * .97)
    return _finish(f, out, k * float(amount))


# ================================================================== 4. collage_scraps
@lru_cache(maxsize=6)
def _edge_scraps(h, w, seed):
    """Scraps on the frame's edges only: centre 60% x 60% stays clear."""
    r = np.random.default_rng(seed * 101 + 17); s = w / 1080
    clear = (.2 * w, .2 * h, .8 * w, .8 * h)
    out = []; palette = [SAND, KRAFT, WHITE, CREAM, KRAFT_DK, TOMATO, SAND, WHITE]
    kinds = ['paper', 'paper', 'tape', 'paper', 'shape', 'tape', 'paper', 'shape', 'paper', 'tape', 'shape', 'paper', 'paper', 'tape']
    for i, kind in enumerate(kinds):
        for _ in range(60):
            side = r.integers(0, 4); u = r.random()
            if side == 0: c = (u * w, r.uniform(-.01, .12) * h)
            elif side == 1: c = (u * w, r.uniform(.88, 1.01) * h)
            elif side == 2: c = (r.uniform(-.02, .12) * w, u * h)
            else: c = (r.uniform(.88, 1.02) * w, u * h)
            size = r.uniform(.08, .14) * w * (1.35 if kind == 'tape' else 1)
            R = size * 1.12 + 12 * s
            dx = max(clear[0] - c[0], 0, c[0] - clear[2]); dy = max(clear[1] - c[1], 0, c[1] - clear[3])
            if math.hypot(dx, dy) > R: break
        else: continue
        col = palette[i % len(palette)]
        if kind == 'shape' and i % 3 == 0: col = TOMATO
        out.append(dict(kind=kind, c=c, size=float(size), ang=float(r.uniform(-35, 35)), col=col, t0=.04 + .7 * r.random() * (i / len(kinds)) + .02 * i * 0, shape=int(r.integers(0, 3)),
                        poly=_blob(r, 0, 0, size, size * r.uniform(.55, .9), int(r.integers(4, 7)), 3.2 * s, r.uniform(-1, 1)),
                        seed=int(r.integers(0, 10000))))
    return out


def _shape_pts(kind, size, rng):
    """Cut-out paper shapes: a circle, a lopsided star, a chunky arrow."""
    if kind == 0:
        t = np.linspace(0, 2 * math.pi, 22, endpoint=False); return np.stack([np.cos(t), np.sin(t)], 1).astype(F32) * size * .62
    if kind == 1:
        t = np.linspace(0, 2 * math.pi, 10, endpoint=False) - math.pi / 2; r = np.where(np.arange(10) % 2 == 0, 1., .45) * size * .75
        return np.stack([np.cos(t) * r, np.sin(t) * r], 1).astype(F32)
    return (np.array([(-1, -.28), (.25, -.28), (.25, -.7), (1, 0), (.25, .7), (.25, .28), (-1, .28)], F32) * size * .7)


def collage_scraps(img, progress, amount, frame, seed, props=None):
    """The picture is left as it is in the middle; torn paper, tape strips and cut-out shapes (circle, star, arrow)
    pile up around the edges and flutter at 12 fps. The middle 60% of the frame is never touched."""
    h, w = img.shape[:2]; s = w / 1080; step = _step(frame); sp = _sp(progress, props)
    f = _f(img)
    canvas = f.copy()
    for i, sc in enumerate(_edge_scraps(h, w, int(seed))):
        sz = _pop((sp - sc['t0']) / .12)
        if sz <= 0: continue
        r = _rng(seed, step, i + 11)
        cx, cy = sc['c'][0] + r.uniform(-1, 1) * 5 * s, sc['c'][1] + r.uniform(-1, 1) * 5 * s
        ang = sc['ang'] + r.uniform(-4, 4)
        if sc['kind'] == 'tape':
            _tape(canvas, cx, cy, ang, s, _rng(seed, sc['seed']), length=sc['size'] * 2 / w, width=.045, k=.2)
        elif sc['kind'] == 'shape':
            pts = _shape_pts(sc['shape'], sc['size'], r)
            _poly_piece(canvas, _rot(pts, ang, 0, 0, sz, cx, cy), sc['col'], border=max(1.2, 3 * s), shadow=(3 * s, 5 * s), blur=max(1.2, 5 * s), k=.34, seed=sc['seed'])
        else:
            _poly_piece(canvas, _rot(sc['poly'], ang, 0, 0, sz, cx, cy), _tex(h, w, sc['col'], 30 + i), border=max(1.2, 2.6 * s), shadow=(3 * s, 5 * s), blur=max(1.2, 5 * s), k=.34, seed=sc['seed'])
    return _finish(f, canvas, float(amount))


# ================================================================== 5. collage_rip_reveal
@lru_cache(maxsize=6)
def _rip_layers(h, w, seed):
    """Two paper layers (kraft over sand), each in torn horizontal strips with jagged edges; layer art is baked
    into the sheet (tomato ink stripe on the kraft, a dot screen on the sand)."""
    r = np.random.default_rng(seed * 59 + 3); s = w / 1080
    x = np.arange(w, dtype=F32)
    def tear(y):
        slow = np.interp(x, np.linspace(0, w, 7), r.uniform(-1, 1, 7)) * .012 * h
        jag = np.interp(x, np.arange(0, w + 8 * s, max(4, 7 * s)), r.uniform(-1, 1, len(np.arange(0, w + 8 * s, max(4, 7 * s)))))
        return y * h + slow + jag * 3.4 * s
    layers = []
    for name, col, n, t_lo, t_hi, dur in (('B', SAND, 4, .36, .56, .38), ('A', KRAFT, 5, .02, .30, .36)):
        tex = _tex(h, w, col, 40 + len(layers)).copy()
        if name == 'A':
            stripe = _jag([(-10, .47 * h), (w + 10, .465 * h), (w + 10, .50 * h), (-10, .505 * h)], r, 2.5 * s, 8 * s)
            fl = tex.astype(F32) * (1 / 255); _poly_piece(fl, stripe, _tex(h, w, TOMATO, 41), border=0, k=0)
            tex = _u8(fl)
        else:
            yy, xx = np.mgrid[0:h, 0:w].astype(F32); cell = 22 * s + 4
            d = np.hypot((xx / cell) % 1 - .5, (yy / cell) % 1 - .5)
            dots = np.clip((.16 - d) * cell + .5, 0, 1)[..., None] * .07
            tex = _u8(tex.astype(F32) * (1 / 255) * (1 - dots) + np.array(INK, F32) * dots)
        yb = np.sort(np.r_[0, r.uniform(.12, .88, n - 1), 1.]) if False else np.linspace(0, 1, n + 1) + np.r_[0, r.uniform(-.045, .045, n - 1), 0]
        bounds = [tear(y) if 0 < y < 1 else (np.full(w, -50., F32) if y <= 0 else np.full(w, h + 50., F32)) for y in yb]
        strips = []
        for i in range(n):
            lo, hi = bounds[i], bounds[i + 1]
            yy = np.arange(h, dtype=F32)[:, None]
            m = ((yy >= lo[None]) & (yy < hi[None])).astype(F32)
            m = cv2.GaussianBlur(m, (0, 0), .8)
            y0, y1 = max(0, int(lo.min()) - 3), min(h, int(hi.max()) + 4)
            strips.append(dict(mask=m, box=(0, y0, w, max(2, y1 - y0)), t0=float(r.uniform(t_lo, t_hi)), dur=dur, dir=1 if r.random() < .5 else -1, ang=float(r.uniform(2, 5)), c=(w / 2, (y0 + y1) / 2)))
        layers.append(dict(tex=tex, strips=strips, name=name))
    return layers


def collage_rip_reveal(img, progress, amount, frame, seed, props=None):
    """The picture hides under two paper layers (kraft over sand, torn into strips). The strips are ripped away one
    by one, jerking sideways on a 12 fps clock with a white fibre rim on every torn edge, until the picture is clear.
    progress 0 = covered, 1 = revealed."""
    h, w = img.shape[:2]; s = w / 1080; step = _step(frame); sp = _sp(progress, props)
    f = _f(img)
    if sp >= .999: return img.copy()
    canvas = _print(f, _rng(seed, step, 1), s, grain=.006, shift=.8)
    for L in _rip_layers(h, w, int(seed)):
        src = L['tex'].astype(F32) * (1 / 255)
        for i, st in enumerate(L['strips']):
            u = _ease((sp - st['t0']) / st['dur'])
            if u >= .999: continue
            rj = _rng(seed, step, hash(L['name']) % 97 + i * 13)
            move = u * 1.3 * w * st['dir'] + (rj.uniform(-1, 1) * 6 * s if u > 0 else 0)
            lift = -u * .03 * h
            ang = (st['ang'] * st['dir'] * u + rj.uniform(-.5, .5)) * (1 if u > 0 else .4)
            M = cv2.getRotationMatrix2D(st['c'], -ang, 1.0); M[:, 2] += [move + rj.uniform(-1.5, 1.5) * s, lift + rj.uniform(-1.5, 1.5) * s]
            _warp_piece(canvas, src, st['mask'], st['box'], M, seed=i + step + (7 if L['name'] == 'A' else 0), border=max(1.6, 4.2 * s), shadow=(3 * s, 6 * s), blur=max(1.5, 7 * s), k=.4)
    return _finish(f, canvas, float(amount))


# ------------------------------------------------------------------ text behind the head, collage
_BT_PAPERS = ((_T['card'], _T['ink']), (_T['crimson'], _T['card']), (_T['sun'], _T['ink']), (_T['sky'], _T['card']), (_T['pink'], _T['ink']), (_T['ink'], _T['paper']), (_T['clay'], _T['ink']), (_T['paper'], _T['crimson']))
_BT_FONTS = ('Anton-Regular.ttf', 'Montserrat-ExtraBold.ttf', 'InstrumentSerif-Italic.ttf', 'Inter-ExtraBold.ttf', 'BarlowCondensed-ExtraBold.ttf')


@lru_cache(maxsize=512)
def _bt_font(name, size):
    from PIL import ImageFont
    import signature
    return ImageFont.truetype(str(signature.FONTS / name), int(size))


@lru_cache(maxsize=512)
def _bt_tile(ch, fname, size, pi, seed):
    """One ransom-note letter: a torn paper tile with the letter on it. Returns (src BGR 0..1, mask 0..1, (w, h))."""
    from PIL import Image, ImageDraw
    font = _bt_font(fname, size); bb = font.getbbox(ch, anchor='ls'); lw = max(bb[2] - bb[0], 4); lh = size
    pad = size * .2; tw, th = int(lw + pad * 2), int(lh * 1.0 + pad * 1.2)
    rng = _rng(seed, pi, ord(ch[0]))
    rect = np.array([[3, 3], [tw - 3, 3], [tw - 3, th - 3], [3, th - 3]], F32)
    pts = _jag(rect, rng, max(1.2, size * .035), 7)
    m = np.zeros((th, tw), np.uint8); cv2.fillPoly(m, [np.rint(pts * 16).astype(np.int32)], 255, cv2.LINE_AA, shift=4)
    pcol, icol = _BT_PAPERS[pi % len(_BT_PAPERS)]
    src = np.empty((th, tw, 3), F32); src[:] = _bgr(pcol)
    src *= (1 + (rng.standard_normal((th, tw)).astype(F32) * .018))[..., None]
    img = Image.new('L', (tw, th), 0); ImageDraw.Draw(img).text((tw / 2 - (bb[0] + bb[2]) / 2, th / 2 + lh * .34), ch, font=font, fill=255, anchor='ls')
    a = (np.asarray(img, F32) / 255)[..., None]; src = src * (1 - a) + np.array(_bgr(icol), F32) * a
    return np.clip(src, 0, 1), m.astype(F32) / 255, (tw, th)


def _bt_back(h, w, seed):
    """The collage table the words sit on: cream sheet, a torn kraft band, coloured scraps, tape."""
    key = (h, w, seed)
    if key in _bt_back.cache: return _bt_back.cache[key]
    rng = _rng(seed, 77); cv = _f(_tex(h, w, CREAM, seed + 3)).copy()
    band = np.array([[-20, h * .12], [w + 20, h * .09], [w + 20, h * .31], [-20, h * .35]], F32)
    _poly_piece(cv, _jag(band, rng, 5, 14), _tex(h, w, KRAFT, seed + 5), border=2, k=.3, blur=4, shadow=(2, 4))
    for i, (cx, cy, rx, ry, col) in enumerate(((.12, .06, .2, .05, _T['crimson']), (.9, .4, .16, .045, _T['sun']), (.08, .38, .14, .04, _T['sky']), (.86, .07, .18, .045, _T['pink']))):
        _poly_piece(cv, _blob(rng, w * cx, h * cy, w * rx, h * ry, 7, 3), _bgr(col), border=2, k=.3, blur=3, shadow=(2, 3), seed=i)
    for i, (cx, cy, an) in enumerate(((.14, .09, -18), (.88, .1, 14), (.1, .36, 12), (.9, .38, -10))):
        _tape(cv, w * cx, h * cy, an, w / 1080, _rng(seed, 90 + i), length=.15, width=.04)
    _bt_back.cache[key] = cv; return cv
_bt_back.cache = {}


def collage_text_behind(img, progress, amount, frame, seed, props=None):
    """Ransom-note title BEHIND the person on a collage table. props: text 'POST|DAILY' (| splits lines), y (bottom of the title,
    0..1 of the height, .37), times (seconds each word lands, else .28 s apart), scale (1), seconds (set by the pipeline).
    The person stays in front (matte from signature.person); the card drops in with overshoot and rolls off at the end."""
    import signature
    h, w = img.shape[:2]; step = _step(frame); d = float(_p(props, 'seconds', 3)); lt = _sp(progress, props) * d
    lines = [ln for ln in str(_p(props, 'text', 'POST|DAILY')).upper().split('|') if ln]
    times = _p(props, 'times', None); k = w / 1080; sc = float(_p(props, 'scale', 1)); ybot = float(_p(props, 'y', .37)) * h
    base = _f(img); m, _ = signature.person(img, frame)
    ent = _ease(lt / .22); ext = _ease((lt - (d - .26)) / .22)
    if ent <= 0 or ext >= 1: return img.copy()
    card = _bt_back(h, w, int(seed) % 7).copy()
    # layout: each line is a row of tiles; the widest line fits 0.88 of the width
    size0 = 150 * k * sc
    def row_w(txt, size): return sum((_bt_font('Montserrat-ExtraBold.ttf', size).getlength(c) + size * .4) * .93 for c in txt)
    size = size0
    wid = max(row_w(ln.replace(' ', ''), size) for ln in lines)
    if wid > w * .88: size *= w * .88 / wid
    lh = size * 1.42; y0 = ybot - lh * (len(lines) - .5); wg = 0
    for li, ln in enumerate(lines):
        chars = []
        for wd in ln.split(' '):
            chars += [(c, wg) for c in wd]; wg += 1
        tot = 0; cell = []
        for gi, (c, wj) in enumerate(chars):
            fname = _BT_FONTS[(gi * 7 + li * 3 + int(seed)) % len(_BT_FONTS)]; fs = size * (.84 if fname.startswith('Instrument') else 1)
            src, mk, (tw, th) = _bt_tile(c, fname, int(fs), (gi * 5 + li * 2 + int(seed)) % len(_BT_PAPERS), int(seed)); cell.append((src, mk, tw, th, wj)); tot += tw * .93
        x = (w - tot) / 2
        for gi, (src, mk, tw, th, wj) in enumerate(cell):
            t_land = float(times[min(wj, len(times) - 1)]) if times else wj * .28
            u = (lt - t_land - gi * .035) / .28
            cx = x + tw / 2; x += tw * .93
            if u <= 0: continue
            r = _rng(seed, step, li * 50 + gi)
            e = min(u, 1.); s_ = 1 + 2.70158 * (e - 1) ** 3 + 1.70158 * (e - 1) ** 2
            scl = 2.3 - 1.3 * s_ if u < 1 else 1.0
            ang = ((li * 7 + gi * 5) % 9 - 4) * 1.6 + (r.uniform(-1.2, 1.2) if u >= 1 else (1 - e) * 25)
            M = cv2.getRotationMatrix2D((tw / 2, th / 2), -ang, scl); M[:, 2] += [cx - tw / 2 + r.uniform(-1.3, 1.3) * k, y0 + li * lh - th / 2 + r.uniform(-1.3, 1.3) * k + ((li + gi) % 3 - 1) * 7 * k]
            _warp_piece(card, src, mk, (0, 0, tw, th), M, seed=gi + li * 31, border=max(1.2, 3 * k), shadow=(2 * k, 4 * k), blur=max(1.2, 4 * k), k=.38, alpha=min(1, u * 4))
    dy = (-(1 - (1 + 2.70158 * (ent - 1) ** 3 + 1.70158 * (ent - 1) ** 2)) * h * 1.0 if ent < 1 else 0) - ext * h
    Mc = np.float32([[1, 0, 0], [0, 1, dy]]); cardw = cv2.warpAffine(card, Mc, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    cover = cv2.warpAffine(np.ones((h, w), F32), Mc, (w, h), flags=cv2.INTER_LINEAR, borderValue=0)
    a = (cover * (1 - m))[..., None]
    out = base * (1 - a) + cardw * a
    return _u8(np.clip(out * amount + base * (1 - amount), 0, 1))
collage_text_behind.takes_props = True


# ------------------------------------------------------------------ more collage looks (7-15)
def _torn_rim(m, rng, width):
    """A torn white fibre rim round a matte: the distance outside the subject, cut off at a wandering, ragged width.
    Returns the rim region (it includes the subject), 0..1."""
    h, w = m.shape
    hard = (m > .5).astype(np.uint8)
    dist = cv2.distanceTransform(1 - hard, cv2.DIST_L2, 3)
    lo = cv2.resize(rng.random((h // 40 + 3, w // 40 + 3)).astype(F32), (w, h), interpolation=cv2.INTER_CUBIC)
    hi = cv2.resize(rng.random((h // 6 + 3, w // 6 + 3)).astype(F32), (w, h), interpolation=cv2.INTER_LINEAR)
    reach = width * (.55 + .7 * lo + .5 * hi)
    return cv2.GaussianBlur(np.clip(reach - dist + .5, 0, 1), (0, 0), .7)


def _shift(a, dx, dy, border=cv2.BORDER_REPLICATE):
    return cv2.warpAffine(a, np.float32([[1, 0, dx], [0, 1, dy]]), (a.shape[1], a.shape[0]), flags=cv2.INTER_LINEAR, borderMode=border)


def _mask_poly(h, w, poly):
    m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.rint(np.asarray(poly, F32) * 16).astype(np.int32)], 255, cv2.LINE_AA, shift=4)
    return m.astype(F32) * (1 / 255)


# ================================================================== 7. collage_torn_person
def collage_torn_person(img, progress, amount, frame, seed, props=None):
    """The person cut out of the footage with scissors-and-fingers: a torn white fibre rim and a soft paper shadow round
    the speaker, standing on a collage table (cream sheet, kraft band, scraps, tape) instead of the room. The rim re-tears and
    the speaker jitters 1-2 px at 12 fps. Needs the person matte, so it renders in make."""
    import signature
    h, w = img.shape[:2]; s = w / 1080; step = _step(frame); sp = _sp(progress, props)
    f = _f(img); k = _ease(sp / .18)
    if k < .002: return img.copy()
    m, _ = signature.person(img, frame)
    dx, dy = _rng(seed, step, 31).uniform(-1.6, 1.6, 2) * s
    src = _print(f, _rng(seed, step, 1), s, grain=.006, shift=.8)
    src, mm = _shift(src, dx, dy), _shift(m, dx, dy)
    canvas = _bt_back(h, w, int(seed) % 7).copy()
    rim = _torn_rim(mm, _rng(seed, step, 5), 15 * s)
    sh = cv2.GaussianBlur(_shift(rim, 6 * s, 10 * s, cv2.BORDER_CONSTANT), (0, 0), 9 * s)
    canvas *= (1 - .42 * sh)[..., None]
    ra = rim[..., None]
    canvas = canvas * (1 - ra) + np.array(WHITE, F32) * ra
    a = mm[..., None]; canvas = canvas * (1 - a) + src * a
    return _finish(f, canvas, k * float(amount))


# ================================================================== 8. collage_tape_frame
def collage_tape_frame(img, progress, amount, frame, seed, props=None):
    """The picture as a photo print with a thick white border, taped by all four corners to a sand collage table. The
    print slaps down with an overshoot, then boils at 12 fps (1 deg, 2 px); each tape strip lands in turn."""
    h, w = img.shape[:2]; s = w / 1080; step = _step(frame); sp = _sp(progress, props)
    f = _f(img); k = _ease(sp / .1)
    if k < .002: return img.copy()
    canvas = _tex(h, w, SAND, 7).astype(F32) * (1 / 255)
    for i, (fx, fy, col) in enumerate(((.08, .06, KRAFT), (.93, .04, TOMATO), (.05, .94, KRAFT_DK), (.94, .92, KRAFT))):   # table scraps under the print
        r = _rng(seed, 8 + i); sz = r.uniform(.12, .17) * w
        _poly_piece(canvas, _rot(_blob(r, 0, 0, sz, sz * .6, 6, 3 * s), r.uniform(-20, 20), 0, 0, 1, fx * w, fy * h), _tex(h, w, col, 20 + i), border=max(1.2, 2.4 * s), shadow=(3 * s, 5 * s), blur=max(1.2, 5 * s), k=.3)
    rj = _rng(seed, step, 3)
    land = _pop((sp - .02) / .12); settle = min(land, 1.)
    scale = .87 * (1 + .5 * (1 - settle) + .05 * max(land - 1, 0))
    ang = rj.uniform(-1, 1) * 1.1 - 3 * (1 - settle)
    cx, cy = w / 2 + rj.uniform(-2, 2) * s, h * .5 + rj.uniform(-2, 2) * s
    inset = .006 * w
    m = _mask_poly(h, w, _jag([(inset, inset), (w - inset, inset), (w - inset, h - inset), (inset, h - inset)], _rng(seed, 5), 1.2 * s, 12 * s))
    M = cv2.getRotationMatrix2D((w / 2, h / 2), ang, scale); M[:, 2] += [cx - w / 2, cy - h / 2]
    src = _print(f, _rng(seed, step, 1), s)
    _warp_piece(canvas, src, m, (0, 0, w, h), M, seed=7, border=max(1.5, 16 * s), shadow=(6 * s, 10 * s), blur=max(1.5, 9 * s), k=.45)
    corners = cv2.transform(np.float32([[[.02 * w, .02 * h], [.98 * w, .02 * h], [.02 * w, .98 * h], [.98 * w, .98 * h]]]), M)[0]
    for i, ((px, py), a0) in enumerate(zip(corners, (-42, 42, 42, -42))):
        t = _pop((sp - .14 - i * .06) / .08)
        if t > 0: _tape(canvas, px + rj.uniform(-1, 1) * s, py + rj.uniform(-1, 1) * s, a0 + rj.uniform(-3, 3), s, _rng(seed, 77 + i), length=.17 * min(t, 1.15), k=.2)
    return _finish(f, canvas, k * float(amount))


# ================================================================== 9. collage_paper_grade
def collage_paper_grade(img, progress, amount, frame, seed, props=None):
    """A grade: the footage printed on cheap warm paper. Blacks lifted to a faded ink, colours 30% quieter and warmed,
    fine paper grain and the odd fibre (the grain re-rolls at 12 fps), the edges a little darker like a worn print.
    progress mixes it in (full by 25%). props: strength (1)."""
    h, w = img.shape[:2]; s = w / 1080; step = _step(frame); sp = _sp(progress, props)
    f = _f(img); k = _ease(sp * 4) * float(_p(props, 'strength', 1))
    if k < .002: return img.copy()
    lum = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)[..., None]
    out = f * .7 + lum * .3
    out = out * .84 + np.array(CREAM, F32) * .16
    out = out * (np.array(CREAM, F32) / max(CREAM) * .3 + .7)
    g = cv2.resize(_rng(seed, step, 2).standard_normal((h // 2 + 1, w // 2 + 1)).astype(F32), (w, h), interpolation=cv2.INTER_LINEAR) * .018
    tex = _tex(h, w, (1., 1., 1.), 13).astype(F32) * (1 / 255)
    out = out * (.55 + .45 * tex) + g[..., None]
    yy, xx = np.mgrid[0:h, 0:w].astype(F32)
    v = np.clip(np.hypot((xx / w - .5) * 1.6, (yy / h - .5) * 1.1), 0, 1) ** 2.4
    out = out * (1 - .22 * v[..., None]) + np.array(KRAFT_DK, F32) * (.1 * v[..., None])
    return _finish(f, np.clip(out, 0, 1), k * float(amount))


# ================================================================== 10. collage_offset_shadow
def collage_offset_shadow(img, progress, amount, frame, seed, props=None):
    """A cut-paper offset: a flat tomato silhouette of the person is cut out and pasted slightly behind and to the
    right of the speaker, a torn white rim round the speaker, the room washed paler so the speaker stands out. The silhouette jumps 1-3 px at
    12 fps. Needs the person matte, so it renders in make. props: dx, dy (px at 1080 wide: 40, 32)."""
    import signature
    h, w = img.shape[:2]; s = w / 1080; step = _step(frame); sp = _sp(progress, props)
    f = _f(img); k = _ease(sp / .15)
    if k < .002: return img.copy()
    m, _ = signature.person(img, frame)
    rj = _rng(seed, step, 31)
    ox = float(_p(props, 'dx', 40)) * s * k + rj.uniform(-1.5, 1.5) * s
    oy = float(_p(props, 'dy', 32)) * s * k + rj.uniform(-1.5, 1.5) * s
    canvas = f * .78 + np.array(CREAM, F32) * .22
    sil = _torn_rim(_shift(m, ox, oy, cv2.BORDER_CONSTANT), _rng(seed, step, 9), 5 * s)
    tm = _tex(h, w, TOMATO, 17).astype(F32) * (1 / 255)
    shd = cv2.GaussianBlur(_shift(sil, 4 * s, 7 * s, cv2.BORDER_CONSTANT), (0, 0), 6 * s)
    canvas *= (1 - .3 * shd)[..., None]
    canvas = canvas * (1 - sil[..., None]) + tm * sil[..., None]
    rim = _torn_rim(m, _rng(seed, step, 5), 9 * s)
    canvas = canvas * (1 - rim[..., None]) + np.array(WHITE, F32) * rim[..., None]
    src = _print(f, _rng(seed, step, 1), s, grain=.006, shift=.8)
    canvas = canvas * (1 - m[..., None]) + src * m[..., None]
    return _finish(f, canvas, k * float(amount))


# ================================================================== 11. collage_cutpaper_zoom
def collage_cutpaper_zoom(img, progress, amount, frame, seed, props=None):
    """A zoom made of paper: three ever tighter prints of the same picture are cut out and slapped down one on top of
    the other (zoomed 1.3x, 1.75x, 2.3x toward the face), each with a torn white rim and shadow, popping in with an
    overshoot and then boiling at 12 fps; a kraft table shows round the edges. props: face_x, face_y (0..1; .5, .38)."""
    h, w = img.shape[:2]; s = w / 1080; step = _step(frame); sp = _sp(progress, props)
    f = _f(img); k = _ease(sp / .1)
    if k < .002: return img.copy()
    fx, fy = float(_p(props, 'face_x', .5)) * w, float(_p(props, 'face_y', .38)) * h
    canvas = _tex(h, w, KRAFT, 5).astype(F32) * (1 / 255)
    _poly_piece(canvas, _jag([(-.1 * w, .9 * h), (1.1 * w, .85 * h), (1.1 * w, .97 * h), (-.1 * w, 1.02 * h)], _rng(seed, 99), 3 * s, 8 * s), _tex(h, w, TOMATO, 11), border=1, k=.2)
    src0 = _print(f, _rng(seed, step, 1), s)
    for i, (zoom, size, t0) in enumerate(((1.0, .95, 0.), (1.3, .88, .2), (1.75, .81, .42), (2.3, .74, .64))):
        land = _pop((sp - t0) / .14)
        if land <= 0: continue
        rj = _rng(seed, step, 40 + i)
        src = cv2.warpAffine(src0, np.float32([[zoom, 0, fx - fx * zoom], [0, zoom, fy - fy * zoom]]), (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        poly = _jag([(0, 0), (w, 0), (w, h), (0, h)], _rng(seed, 20 + i), 2.6 * s, 9 * s)
        poly = poly + rj.uniform(-1, 1, poly.shape).astype(F32) * .8 * s
        settle = min(land, 1.)
        sc = size * (1 + .35 * (1 - settle) + .03 * max(land - 1, 0)); ang = (-3 + i * 2) * (1 - settle) + rj.uniform(-1, 1) * .9
        M = cv2.getRotationMatrix2D((w / 2, h / 2), ang, sc); M[:, 2] += rj.uniform(-1.5, 1.5, 2) * s
        _warp_piece(canvas, src, _mask_poly(h, w, poly), (0, 0, w, h), M, seed=i + step, border=max(1.5, 7 * s), shadow=(5 * s, 9 * s), blur=max(1.5, 8 * s), k=.45)
    return _finish(f, canvas, k * float(amount))


# ================================================================== 12. collage_jitter_strips
@lru_cache(maxsize=6)
def _strip_masks(h, w, seed, n):
    r = np.random.default_rng(seed * 17 + 3); s = w / 1080
    ys = np.linspace(0, h, n + 1); bounds = []
    x = np.arange(w, dtype=F32)
    for i, y in enumerate(ys):
        if i in (0, n): bounds.append(np.full(w, -40. if i == 0 else h + 40., F32)); continue
        slow = np.interp(x, np.linspace(0, w, 6), r.uniform(-1, 1, 6)) * .006 * h
        grid = np.arange(0, w + 8 * s, max(4, 7 * s))
        bounds.append(y + slow + np.interp(x, grid, r.uniform(-1, 1, len(grid))) * 2.2 * s)
    out = []; yy = np.arange(h, dtype=F32)[:, None]
    for i in range(n):
        lo, hi = bounds[i], bounds[i + 1]
        m = cv2.GaussianBlur(((yy >= lo[None]) & (yy < hi[None])).astype(F32), (0, 0), .8)
        y0, y1 = max(0, int(lo.min()) - 3), min(h, int(hi.max()) + 4)
        out.append((m, (0, y0, w, max(2, y1 - y0))))
    return out


def collage_jitter_strips(img, progress, amount, frame, seed, props=None):
    """Glitch as collage: the picture is cut into 9 torn horizontal strips that slide sideways and settle back, each on
    its own 1/12 s beat, a white fibre rim and shadow on every strip and kraft paper showing at the ends. Bell-shaped:
    clean at both ends, wildest in the middle. props: strips (9), shake (1)."""
    h, w = img.shape[:2]; s = w / 1080; step = _step(frame); sp = _sp(progress, props)
    f = _f(img); on = math.sin(math.pi * sp) ** .8 * float(amount)
    if on < .03: return img.copy()
    n = int(_p(props, 'strips', 9)); shake = float(_p(props, 'shake', 1))
    canvas = _tex(h, w, KRAFT, 5).astype(F32) * (1 / 255)
    src = _print(f, _rng(seed, step, 1), s, grain=.006, shift=1.4 * on)
    for i, (m, box) in enumerate(_strip_masks(h, w, int(seed), n)):
        r = _rng(seed, step, 50 + i)
        mv = 0. if r.random() < .3 else r.uniform(-1, 1) * .09 * w * on * shake
        M = np.float32([[1, 0, mv], [0, 1, r.uniform(-1, 1) * 3 * s * on]])
        _warp_piece(canvas, src, m, box, M, seed=i + step, border=max(1.4, 3.6 * s * on), shadow=(2.5 * s, 5 * s), blur=max(1.2, 5 * s), k=.4 * min(1, on * 2))
    return _finish(f, canvas, min(1., on * 4))


# ================================================================== 13. collage_split_cut
def collage_split_cut(img, progress, amount, frame, seed, props=None):
    """The picture cut in two along a slanted line with scissors: the halves slide apart a little and tilt (each a
    different way, boiling at 12 fps) over a kraft table, white cut rims, and a strip of tape slaps across the seam.
    props: gap (px at 1080 wide, 60)."""
    h, w = img.shape[:2]; s = w / 1080; step = _step(frame); sp = _sp(progress, props)
    f = _f(img); k = _ease(sp / .12)
    if k < .002: return img.copy()
    gap = float(_p(props, 'gap', 60)) * s * _pop((sp - .05) / .14)
    canvas = _tex(h, w, KRAFT, 5).astype(F32) * (1 / 255)
    yl, yr = .43 * h, .56 * h
    top = _jag([(-.2 * w, -.2 * h), (1.2 * w, -.2 * h), (1.2 * w, yr), (-.2 * w, yl)], _rng(seed, 3), 1.2 * s, 10 * s)
    bot = _jag([(-.2 * w, yl), (1.2 * w, yr), (1.2 * w, 1.2 * h), (-.2 * w, 1.2 * h)], _rng(seed, 4), 1.2 * s, 10 * s)
    src = _print(f, _rng(seed, step, 1), s)
    rj = _rng(seed, step, 8)
    for i, (poly, sign) in enumerate(((top, -1), (bot, 1))):
        ang = sign * 1.6 * k + rj.uniform(-.7, .7); mv = np.array([sign * gap * .6, sign * gap * .35]) + rj.uniform(-1.5, 1.5, 2) * s
        M = cv2.getRotationMatrix2D((w / 2, h / 2), ang, 1.0); M[:, 2] += mv
        _warp_piece(canvas, src, _mask_poly(h, w, poly), (0, 0, w, h), M, seed=i + step, border=max(1.5, 5 * s), shadow=(4 * s, 7 * s), blur=max(1.5, 7 * s), k=.45)
    t = _pop((sp - .2) / .1)
    if t > 0:
        _tape(canvas, w * .5 + rj.uniform(-1, 1) * s, (yl + yr) / 2 + rj.uniform(-1, 1) * s, math.degrees(math.atan2(yr - yl, w)) + 90 + rj.uniform(-2, 2), s, _rng(seed, 77), length=.2 * min(t, 1.1), width=.06, k=.22)
    return _finish(f, canvas, k * float(amount))


# ================================================================== 14. collage_torn_bands
def collage_torn_bands(img, progress, amount, frame, seed, props=None):
    """Two torn paper bands slap in over the top and the bottom of the picture (kraft under-layer, cream sheet on top,
    white fibre rim on the torn edges, tape at the corners), leaving the middle clear: room for a headline above and a
    caption below. They overshoot, boil at 12 fps and slide out again over the last `out` seconds.
    props: top (.13), bottom (.12) as fractions of the height, out (.25 s)."""
    h, w = img.shape[:2]; s = w / 1080; step = _step(frame); sp = _sp(progress, props)
    d = float(_p(props, 'seconds', 2)); lt = sp * d; out_s = float(_p(props, 'out', .25))
    enter = _pop(lt / .26); leave = _ease((lt - (d - out_s)) / out_s)
    if enter <= 0 or leave >= 1: return img.copy()
    f = _f(img); canvas = f.copy(); rr = _rng(seed, step, 70)
    top, bottom = float(_p(props, 'top', .13)) * h, float(_p(props, 'bottom', .12)) * h
    pos = (1 - enter) + leave                                                           # 0 = in place, 1 = fully out
    r = _rng(seed, 60)
    for edge, up in ((top, True), (bottom, False)):
        for layer, (grow, col, sd) in enumerate(((1.2, KRAFT, 11), (1., CREAM, 12))):
            e = edge * grow * (1 - pos)
            y = e if up else h - e
            j0, j1 = r.uniform(-1, 1, 2) * 8 * s
            poly = [(-.1 * w, -.2 * h), (1.1 * w, -.2 * h), (1.1 * w, y + j1), (-.1 * w, y + j0)] if up else [(-.1 * w, y + j0), (1.1 * w, y + j1), (1.1 * w, 1.2 * h), (-.1 * w, 1.2 * h)]
            poly = _jag(poly, r, 4.5 * s, 12 * s)
            poly = poly + rr.uniform(-1, 1, poly.shape).astype(F32) * .9 * s
            _poly_piece(canvas, poly, _tex(h, w, col, sd), border=max(1.4, 4 * s), shadow=(3 * s, 6 * s if up else -6 * s), blur=max(1.5, 7 * s), k=.4, seed=layer + step)
    if pos < .2:
        for i, (fx, fy, a0) in enumerate(((.08, top * .95 / h, -25), (.92, top * .95 / h, 22), (.1, 1 - bottom * .9 / h, 20), (.9, 1 - bottom * .9 / h, -18))):
            _tape(canvas, w * fx, h * fy, a0 + rr.uniform(-2, 2), s, _rng(seed, 80 + i), length=.14, k=.18)
    return _finish(f, canvas, float(amount))


# ================================================================== 15. collage_creased
def collage_creased(img, progress, amount, frame, seed, props=None):
    """The picture as a print that was folded in four and opened out again: white stress lines and a soft light and shade
    along the two creases (a slightly off-centre cross), plus a few small wrinkles, over a paper grain that re-rolls at
    12 fps. The creases come in over the first 40% of the effect. props: wrinkles (5)."""
    h, w = img.shape[:2]; s = w / 1080; step = _step(frame); sp = _sp(progress, props)
    f = _f(img); k = _ease(sp * 2.5)
    if k < .002: return img.copy()
    r = np.random.default_rng(int(seed) * 29 + 7)
    yy, xx = np.mgrid[0:h, 0:w].astype(F32)
    shade = np.zeros((h, w), F32); light = np.zeros((h, w), F32)
    lines = [(1., 0., w * (.5 + r.uniform(-.03, .03)), 1.), (0., 1., h * (.5 + r.uniform(-.03, .03)), 1.)]
    for _ in range(int(_p(props, 'wrinkles', 5))):
        a = r.uniform(0, math.pi); nx, ny = math.cos(a), math.sin(a)
        lines.append((nx, ny, nx * r.uniform(.1, .9) * w + ny * r.uniform(.1, .9) * h, r.uniform(.25, .45)))
    for i, (nx, ny, c, st) in enumerate(lines):
        d = xx * nx + yy * ny - c + np.sin(xx / (90 * s) + i * 2.1) * 2.4 * s
        shade += st * .20 * np.exp(-np.clip(d, 0, None) / (34 * s)) * (d >= 0)
        light += st * .12 * np.exp(np.clip(d, None, 0) / (22 * s)) * (d < 0) + st * .5 * np.exp(-np.abs(d) / (1.6 * s))
    g = cv2.resize(_rng(seed, step, 2).standard_normal((h // 2 + 1, w // 2 + 1)).astype(F32), (w, h)) * .01
    out = f * (1 - np.clip(shade, 0, .5))[..., None] + np.clip(light, 0, .8)[..., None] * np.array(WHITE, F32) * .55 + g[..., None]
    out = out * (.7 + .3 * _tex(h, w, (1., 1., 1.), 21).astype(F32) * (1 / 255))
    return _finish(f, np.clip(out, 0, 1), k * float(amount))


NEW = (collage_torn_person, collage_tape_frame, collage_paper_grade, collage_offset_shadow, collage_cutpaper_zoom, collage_jitter_strips, collage_split_cut, collage_torn_bands, collage_creased)
EFFECTS = {fn.__name__: fn for fn in (collage_cutout, collage_stopmotion, collage_halftone, collage_scraps, collage_rip_reveal, collage_text_behind) + NEW}
for _fn in EFFECTS.values(): _fn.takes_props = True
