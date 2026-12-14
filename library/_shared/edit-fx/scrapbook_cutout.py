"""scrapbook_cutout: stop-motion paper collage. She becomes a paper cut-out with a white edge; torn sheets, a polka-dot
disc, a print page and tape slam in around her on a 10 fps grid, ransom-note letters spell the first line, a marker
draws an arrow, an underline and stars. On the hit a sunburst sheet swaps in, a new line lands, a paper crown drops
on her head; a second hit swaps the colours. Everything keeps boiling (redrawn every 0.1 s), so it never freezes.
Original work.

Options: first (["one", "prompt."], two rows of cut-out letters), second (["that's", "it."], the rows after the hit;
the second row short). Common: label.
"""
import math, random
from functools import lru_cache
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from element_fx import W, H, xx, yy, hx, over, clamp, chip, paste_tile, scaled

OPTS = ('first', 'second')
THEMES = Path(__file__).resolve().parents[2] / 'themes'
SHARED_FONTS = Path(__file__).resolve().parents[1] / 'fonts'
FONTS = [str(SHARED_FONTS / 'AlfaSlabOne-Regular.ttf'), str(THEMES / 'comic/fonts/files/Anton-Regular.ttf'),
         str(THEMES / 'lifestyle/fonts/files/DMSerifDisplay-Italic.ttf'), str(SHARED_FONTS / 'BowlbyOne-Regular.ttf'),
         str(THEMES / 'grunge/fonts/files/SpecialElite-Regular.ttf')]
CREAM, RED, MUS, BLUE, SAGE, INKC, WHITE = '#F4E8CF', '#D53E26', '#E9AE2C', '#1F3E73', '#94AC86', '#17151A', '#FCF7EA'
COL = dict(cream=CREAM, red=RED, mus=MUS, blue=BLUE, sage=SAGE, ink=INKC, white=WHITE)
HIT1, HIT2 = 1.1, 1.8
HX, HY = 640, 1010                         # centre of the sunburst, behind her
BAKED = .92                                # her cut-out is shown at 92 %, anchored at the bottom centre


def rgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def h2(a, b=0.):
    x = math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - math.floor(x)
@lru_cache(maxsize=64)
def fnt(path, size): return ImageFont.truetype(path, max(4, int(size)))


# ---------------------------------------------------------------- paper
_TEX = None
def tex():
    """a paper grain field (0.86..1.0), shared by every sheet."""
    global _TEX
    if _TEX is None:
        r = np.random.default_rng(11); n = r.random((512, 512)).astype(np.float32)
        b = cv2.GaussianBlur(n, (0, 0), 1.2); q = cv2.resize(r.random((128, 128)).astype(np.float32), (512, 512))
        v = 1 - ((n - .5) * .1 + (b - .5) * .2 + (q - .5) * .05 + .07)
        _TEX = np.clip(v, .82, 1.0)
    return _TEX
def tex_tile(w, h, ox=0, oy=0):
    t = tex(); w, h, ox, oy = int(w), int(h), int(ox), int(oy); reps = (h // 512 + 2, w // 512 + 2)
    return np.tile(t, reps)[oy % 512: oy % 512 + h, ox % 512: ox % 512 + w]


def rough(pts, amp, seed, bias=0., step=5.):
    """subdivide a closed polygon and push every point along its normal by smooth noise (torn or cut paper)."""
    out = []; s = 0.
    def N(x, k):
        i = math.floor(x); u = x - i; u = u * u * (3 - 2 * u)
        return h2(i, seed + k) * (1 - u) + h2(i + 1, seed + k) * u - .5
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]; L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 1e-6: continue
        n = max(2, int(round(L / step))); nx, ny = (b[1] - a[1]) / L, -(b[0] - a[0]) / L
        for j in range(n):
            s += L / n; t = j / n; fade = min(1, min(t, 1 - t) * n / 5)
            o = (N(s * .012, 1) * 2.4 + N(s * .05, 2) * 1.1 + N(s * .17, 3) * .6 + N(s * .45, 4) * .35) * amp * (.35 + .65 * fade)
            o += bias * (.5 + 1.1 * (N(s * .03, 9) + .5) + .5 * N(s * .2, 8))
            out.append((a[0] + (b[0] - a[0]) * t + nx * o, a[1] + (b[1] - a[1]) * t + ny * o))
    return out


def rect(w, h, j=0., s=1):
    return [(j * (h2(s, 1) - .5), j * (h2(s, 2) - .5)), (w + j * (h2(s, 3) - .5), j * (h2(s, 4) - .5)),
            (w + j * (h2(s, 5) - .5), h + j * (h2(s, 6) - .5)), (j * (h2(s, 7) - .5), h + j * (h2(s, 8) - .5))]


def pattern(d, kind, w, h, ink):
    if kind == 'grid':
        for x in range(18, w, 44): d.line([(x, -20), (x + 3, h + 20)], fill=(60, 110, 160, 87), width=2)
        for y in range(20, h, 44): d.line([(-20, y), (w + 20, y + 2)], fill=(60, 110, 160, 87), width=2)
    elif kind == 'lines':
        for y in range(70, h, 50): d.line([(-20, y), (w + 20, y)], fill=(40, 80, 130, 92), width=2)
        d.line([(92, -20), (92, h + 20)], fill=rgb(RED) + (153,), width=2)
    elif kind == 'dots':
        s = 27; r = 0; y = 0.
        while y < h + s:
            x = (r % 2) * s / 2
            while x < w + s:
                q = max(0., 1 - (y / h) * 1.02); R = s * .62 * math.sqrt(q)
                if R > 1.2: d.ellipse((x - R, y - R, x + R, y + R), fill=rgb(ink) + (255,))
                x += s
            y += s * .866; r += 1
    elif kind == 'print':
        d.rectangle((40, 44, 40 + w * .62, 78), fill=rgb(ink) + (255,)); d.rectangle((40, 92, 40 + w * .4, 126), fill=rgb(ink) + (255,))
        r = random.Random(5)
        for c in range(3):
            for y in range(160, h - 20, 17):
                if r.random() > .06:
                    ww = (w / 3 - 44) * (.4 + r.random() * .4 if r.random() < .16 else .94 + r.random() * .06)
                    d.rectangle((40 + c * (w - 60) / 3, y, 40 + c * (w - 60) / 3 + ww, y + 7), fill=rgb(ink) + (158,))
    elif kind == 'halftone':                       # a printed photo: a soft sun over hills, as halftone dots
        s = 12
        for j, y in enumerate(range(0, h + s, s)):
            for x in range(-s, w + s, s):
                xx_ = x + (j % 2) * s / 2
                l = .55 + .45 * math.exp(-((xx_ - w * .62) ** 2 + (y - h * .34) ** 2) / (2 * (w * .2) ** 2))
                if y > h * .62 + 40 * math.sin(xx_ / w * 5): l = .25
                R = s * .74 * math.sqrt(max(0., 1 - l * 1.04))
                if R > .8: d.ellipse((xx_ - R, y - R, xx_ + R, y + R), fill=rgb(ink) + (255,))
    elif kind == 'polka':
        for y in range(24, h, 58):
            for x in range(((y // 58) % 2) * 29 + 18, w, 58): d.ellipse((x - 9, y - 9, x + 9, y + 9), fill=rgb(CREAM) + (255,))


def paper(w, h, color, torn=0., kind=None, ink=INKC, seed=3, variant=1, pts=None, skew=0., cut=1.2, lift=1., glyph=None):
    """one piece of paper as an RGBA PIL tile (its drop shadow baked in): torn sheets get a white fibre lip."""
    P = 70; W2, H2 = int(w + 2 * P), int(h + 2 * P)
    base = pts or rect(w, h, skew, seed)
    if torn:
        inn = rough(base, torn, seed, -torn * .5); outp = rough(base, torn * .9, seed + .37 + variant * .11, torn * .9)
    else:
        inn = outp = rough(base, cut, seed + variant * .13, 0)
    off = lambda p: [(x + P, y + P) for x, y in p]
    mo = Image.new('L', (W2, H2), 0); ImageDraw.Draw(mo).polygon(off(outp), fill=255)
    mi = Image.new('L', (W2, H2), 0); ImageDraw.Draw(mi).polygon(off(inn), fill=255)
    face = Image.new('RGBA', (W2, H2), rgb(color) + (255,)); d = ImageDraw.Draw(face)
    if kind or glyph:
        sub = Image.new('RGBA', (W2, H2), (0, 0, 0, 0)); sd = ImageDraw.Draw(sub)
        if kind:
            g = Image.new('RGBA', (int(w), int(h)), (0, 0, 0, 0)); pattern(ImageDraw.Draw(g), kind, int(w), int(h), ink); sub.alpha_composite(g, (P, P))
        if glyph: glyph(sd, P, P, w, h)
        face.alpha_composite(sub)
    a = np.asarray(face).astype(np.float32)
    lin = np.clip((np.mgrid[0:H2, 0:W2][1] * .5 + np.mgrid[0:H2, 0:W2][0]) / (w * .25 + h + 2 * P), 0, 1)[..., None]
    light = np.where(lin < .5, (1 - lin / .5) * .2, 0)[..., 0][..., None]; dark = np.where(lin > .5, (lin - .5) / .5 * .13, 0)[..., 0][..., None]
    c = a[..., :3]; c = c + (np.array([255, 246, 220]) - c) * light; c = c * (1 - dark)
    c = c * tex_tile(W2, H2, seed * 37, seed * 53)[..., None]
    ai = np.asarray(mi).astype(np.float32) / 255; ao = np.asarray(mo).astype(np.float32) / 255
    if torn:
        lip = np.array(rgb('#FBF4E4'), np.float32) * tex_tile(W2, H2, seed * 11, seed * 7)[..., None] * .98
        col = lip * (1 - ai[..., None]) + c * ai[..., None]
        edge = np.clip(cv2.GaussianBlur(ai, (0, 0), 1.0) - ai, 0, 1) * 0 + np.clip(ai - cv2.erode(ai, np.ones((3, 3), np.uint8)), 0, 1)
        col = col * (1 - edge[..., None] * .28)
        A = ao
    else:
        col = c; A = ai
    sh = cv2.GaussianBlur(A, (0, 0), 15 * lift); sh = np.roll(np.roll(sh, int(18 * lift), 0), int(12 * lift), 1) * .40
    sh2 = cv2.GaussianBlur(A, (0, 0), 3); sh2 = np.roll(np.roll(sh2, 4, 0), 3, 1) * .42
    shadow = 1 - (1 - sh) * (1 - sh2)
    outA = A + shadow * (1 - A)
    outC = (col * A[..., None] + np.array([8, 20, 38], np.float32)[::-1] * 0 + np.array((38, 20, 8), np.float32) * (shadow * (1 - A))[..., None]) / np.maximum(outA[..., None], 1e-4)
    rgba = np.dstack([np.clip(outC, 0, 255), np.clip(outA * 255, 0, 255)]).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA')


def cubic(p0, p1, p2, p3, n=40):
    return [tuple((1 - t) ** 3 * np.array(p0) + 3 * (1 - t) ** 2 * t * np.array(p1) + 3 * (1 - t) * t * t * np.array(p2) + t ** 3 * np.array(p3)) for t in np.linspace(0, 1, n)]
ARROW = cubic((400, 742), (330, 690), (215, 700), (196, 850))
UNDER = cubic((90, 686), (320, 662), (620, 664), (930, 676), 40) + cubic((930, 676), (700, 684), (430, 690), (250, 706), 30)[1:]
UL2 = cubic((62, 764), (170, 750), (320, 748), (432, 756), 24) + cubic((432, 756), (340, 764), (240, 770), (150, 784), 20)[1:]
def star(x, y, r, a=0.):
    p = [(x + math.cos(a - 1.5708 + i * 2.5133) * r, y + math.sin(a - 1.5708 + i * 2.5133) * r) for i in range(6)]
    return [(p[i][0] + (p[i + 1][0] - p[i][0]) * k / 8, p[i][1] + (p[i + 1][1] - p[i][1]) * k / 8) for i in range(5) for k in range(9)]
def at(t, a, d): return clamp((t - a + .1) / d)


class Effect:
    def __init__(self, label='', first=('one', 'prompt.'), second=("that's", 'it.')):
        self.label = label
        self.first = [str(x) for x in (list(first) + ['', ''])[:2]]
        self.second = [str(x) for x in (list(second) + ['', ''])[:2]]
        self.P = []; self.cache = {}
        self._build()
        self.grain = cv2.resize(tex(), (W, H))
        v = np.sqrt(((xx - 540) / (W * .78)) ** 2 + ((yy - 922) / (H * .66)) ** 2)
        self.vig = (1 - np.clip((v - .62) / .38, 0, 1) * .2)[..., None]

    # ---------------------------------------------------------------- pieces
    def add(self, layer, tiles, t=None, A=None, B=None, C=None, frm=(0, -700, 14), hop=False, seed=0):
        self.P.append(dict(layer=layer, tiles=tiles, t=t or {}, A=A, B=B, C=C, frm=frm, hop=hop, seed=seed, id=len(self.P)))

    def two(self, **o): return [paper(variant=1, **o), paper(variant=2, **o)]

    def letter(self, ch, w, h, ci, fi, seed):
        CHIP = [('white', 'ink'), ('red', 'white'), ('blue', 'cream'), ('mus', 'ink'), ('cream', 'red'), ('ink', 'cream'), ('sage', 'ink'), ('white', 'blue')]
        bg, fg = CHIP[ci % len(CHIP)]; path = FONTS[fi % len(FONTS)]; small = ch in ".,'’!-"
        def glyph(d, ox, oy, W_, H_):
            if ci % 4 == 0 and W_ > 80:
                for r, y in enumerate(range(0, int(H_), 11)):
                    for x in range((r % 2) * 6, int(W_), 12): d.ellipse((ox + x - 2.6, oy + y - 2.6, ox + x + 2.6, oy + y + 2.6), fill=(31, 62, 115, 36))
            f0 = fnt(path, 200); l, t, r, b = f0.getbbox('H' if small else ch); gh = max(b - t, 1)
            l2, t2, r2, b2 = f0.getbbox(ch); gw = max(r2 - l2, 1)
            s = min(H_ * (.72 if small else .80) / gh, 9 if small else W_ * .84 / gw)
            f = fnt(path, 200 * s); l2, t2, r2, b2 = f.getbbox(ch)
            cx, cy = ox + W_ / 2, oy + H_ / 2
            if small: cy = oy + H_ * .5
            d.text((cx - (l2 + r2) / 2, cy - (t2 + b2) / 2), ch, font=f, fill=rgb(COL[fg]) + (255,))
        return paper(w, h, COL[bg], skew=h * .11, seed=seed + 2, cut=.9, lift=.62, glyph=glyph)

    def word(self, txt, x0, x1, cy, hh, t0, per, seg, seed, ci=0, fi=0, Cf=None):
        cw = lambda c: 1.36 if c in 'mwMW' else .46 if c in ".,'’!|" else .72 if c in 'iljI1t' else .86 if c in 'fr' else 1.
        cs = list(txt); n = len(cs)
        if not n: return
        tot = sum(cw(c) for c in cs); gap = 8
        unit = min((x1 - x0 - gap * (n - 1)) / tot, hh * .92); x = x0
        for i, c in enumerate(cs):
            w = unit * cw(c); s = seed + i * 3.3; Hh = hh * (.93 + .13 * h2(s, 1)); r = (h2(s, 2) - .5) * 11
            y = cy + (h2(s, 3) - .5) * hh * .13; cx = x + w / 2; x += w + gap
            if c == ' ': continue
            tiles = [self.letter(c, w, Hh, ci + i * 3 + (i >> 2), fi + i, s), ]
            tiles.append(tiles[0])
            frm = ((h2(s, 4) - .5) * 120, -70, (h2(s, 5) - .5) * 44) if seg else ((h2(s, 4) - .5) * 240, -560, (h2(s, 5) - .5) * 60)
            P = (cx, y, r, 1.)
            tk = t0 + math.floor(i / per + .001) / 10
            if seg == 0: self.add('front', tiles, t={0: tk}, A=P, frm=frm, hop=True, seed=s)
            else:
                q = Cf(cx, y) if Cf else (cx, y, 0, 1)
                self.add('front', tiles, t={1: tk}, B=P, C=(q[0], q[1], -r * .9 + (4 if i % 2 else -4), q[3]), frm=frm, hop=True, seed=s)

    def tape(self, w, seed):
        hh, P = 58, 20; r = random.Random(seed)
        im = Image.new('RGBA', (w + 2 * P, hh + 2 * P), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        pts = [(P, P), (P + w, P)] + [(P + w + r.uniform(-5, 5), P + y) for y in range(0, hh + 1, 7)] + [(P, P + hh)] + [(P + r.uniform(-5, 5), P + y) for y in range(hh, -1, -7)]
        sh = Image.new('L', im.size, 0); ImageDraw.Draw(sh).polygon([(x + 3, y + 5) for x, y in pts], fill=87)
        sh = np.asarray(sh).astype(np.float32); sh = cv2.GaussianBlur(sh, (0, 0), 3.5)
        m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon(pts, fill=224)
        body = np.zeros((im.size[1], im.size[0], 3), np.float32) + np.array((238, 214, 160), np.float32)
        for x in range(0, im.size[0], 3):
            k = r.random() * .13; c = (255, 250, 225) if r.random() < .5 else (120, 84, 30)
            body[:, x:x + 2] = body[:, x:x + 2] * (1 - k) + np.array(c) * k
        body *= tex_tile(im.size[0], im.size[1], seed * 3, seed * 5)[..., None] * .2 + .8
        A = np.asarray(m).astype(np.float32) / 255; S = sh / 255 * (1 - A)
        outA = A + S
        outC = (body * A[..., None] + np.array((40, 20, 0), np.float32) * S[..., None]) / np.maximum(outA[..., None], 1e-4)
        return Image.fromarray(np.dstack([np.clip(outC, 0, 255), np.clip(outA * 255, 0, 255)]).astype(np.uint8), 'RGBA')

    def _build(self):
        self.add('back', self.two(w=1240, h=1120, color=CREAM, torn=16, kind='grid', seed=4), t={0: .1}, A=(560, 470, -2.2, 1), frm=(-200, -1500, 9))
        self.add('back', self.two(w=1240, h=1080, color=MUS, torn=17, seed=9), t={0: .2}, A=(520, 1560, 2.6, 1), frm=(300, 1500, -10))
        self.add('back', self.two(w=560, h=1060, color=BLUE, torn=15, seed=14), t={0: .2}, A=(40, 1030, 4, 1), frm=(-900, 200, 16))
        self.add('burst', None)
        def disc(r, col, ink, seed):
            pts = [(r + math.cos(-i * .1366) * -r, r + math.sin(-i * .1366) * r) for i in range(46)][::-1]
            return paper(2 * r, 2 * r, col, pts=pts, cut=2.4, seed=seed, kind='dots', ink=ink)
        d1 = disc(430, RED, MUS, 5); d2 = disc(430, CREAM, RED, 6)
        self.add('back', [d1, d1], t={0: .4}, A=(650, 1000, -12, 1), B=(650, 1010, 60, 1.06), frm=(900, -300, 60))
        self.add('back', [d2, d2], C=(650, 1010, 24, 1.1), frm=(900, -300, 60))
        self.add('back', self.two(w=430, h=600, color=WHITE, torn=10, seed=23, kind='print', ink=INKC), t={0: .3}, A=(930, 1290, 9, 1), B=(90, 1180, -9, 1.05), C=(960, 1180, 10, 1.05), frm=(900, 300, 40))
        self.add('back', self.two(w=430, h=520, color=WHITE, torn=11, seed=31, kind='halftone', ink=BLUE), t={0: .4}, A=(905, 690, 7, 1), B=(1000, 830, 12, 1), C=(70, 800, -9, 1.02), frm=(700, -900, -36))
        self.add('back', self.two(w=360, h=420, color=SAGE, torn=11, seed=37, kind='polka'), t={0: .5}, A=(70, 690, -8, 1), B=(40, 760, -14, 1.1), C=(1010, 730, -8, 1), frm=(-700, -600, -40))
        self.add('back', self.two(w=330, h=420, color=CREAM, torn=9, seed=43, kind='lines'), B=(985, 1250, -8, 1.1), C=(70, 1290, 9, 1.1), frm=(800, 200, 40))
        # word backing strips
        self.add('front', self.two(w=470, h=104, color=SAGE, torn=9, seed=51), t={0: .5}, A=(285, 322, -3.5, 1), frm=(-900, -200, -20))
        self.add('front', self.two(w=980, h=120, color=RED, torn=10, seed=52), t={0: .5}, A=(520, 556, 1.6, 1), frm=(900, -200, 10))
        self.add('front', self.two(w=1000, h=130, color=BLUE, torn=10, seed=53), t={1: HIT1}, B=(515, 352, -2.4, 1), frm=(-900, 0, -9))
        self.add('front', self.two(w=1000, h=130, color=RED, torn=10, seed=54), C=(515, 352, 2, 1), frm=(-900, 0, -9))
        a1, a2 = self.first; b1, b2 = self.second
        self.word(a1, 66, 560, 330, 212, .5, 1, 0, 3, ci=1, fi=0)
        self.word(a2, 60, 962, 556, 204, .6, 2, 0, 40, ci=2, fi=1)
        self.word(b1, 56, 966, 340, 246, HIT1, 9, 1, 80, ci=0, fi=1, Cf=lambda x, y: (x, y + 4, 0, 1))
        self.word(b2, 60, 452, 606, 262, HIT1 + .1, 3, 1, 130, ci=1, fi=0, Cf=lambda x, y: (248 + (x - 248) * 1.04, y + 6, 0, 1.05))
        self.add('front', [self.tape(190, 3)] * 2, t={0: .7}, A=(1000, 700, -38, 1), B=(985, 600, 34, 1), C=(1012, 560, -34, 1), frm=(300, -300, 50))
        self.add('front', [self.tape(210, 4)] * 2, t={0: .7}, A=(84, 884, -52, 1), B=(80, 900, -24, 1), C=(985, 950, 38, 1), frm=(-300, -300, 50))
        self.add('front', [self.tape(200, 5)] * 2, t={0: .8}, A=(1000, 1560, 44, 1), B=(975, 1500, -40, 1), C=(90, 1530, 40, 1), frm=(300, 300, 50))
        cr = [(0, 190), (18, 36), (86, 112), (150, 0), (214, 112), (282, 36), (300, 190)]
        def crown_ink(d, ox, oy, w, h):
            q = [(ox + 150 + (x - 150) * .86, oy + 104 + (y - 104) * .82) for x, y in cr]
            d.line(q + [q[0]], fill=rgb(INKC) + (255,), width=9, joint='curve'); d.line([(ox + 34, oy + 150), (ox + 266, oy + 150)], fill=rgb(INKC) + (255,), width=7)
            for x in (84, 150, 216): d.ellipse((ox + x - 11, oy + 117, ox + x + 11, oy + 139), fill=rgb(RED) + (255,))
        self.crown = [paper(300, 190, MUS, pts=[(300 - x, y) for x, y in cr[::-1]], cut=2, seed=61, lift=.8, glyph=crown_ink, variant=v) for v in (1, 2)]
        R = random.Random(77); self.scraps = []
        for i in range(26):
            s = 26 + R.random() * 46; col = [RED, MUS, BLUE, SAGE, WHITE][i % 5]; n = 3 + (i % 3)
            pts = [(s / 2 + math.cos(-k * 6.283 / n + R.random() * .5) * s * .6, s / 2 + math.sin(-k * 6.283 / n + R.random() * .5) * s * .6) for k in range(n)][::-1]
            a = -math.pi * (.02 + .96 * R.random()) + (math.pi * .9 * R.random() if i % 4 == 0 else 0)
            self.scraps.append(dict(a=a, v=1500 + R.random() * 1500, r=R.random() * 360, w=(R.random() - .5) * 900, tile=paper(s, s, col, pts=pts, cut=1, seed=i, lift=.5)))

    # ---------------------------------------------------------------- stop-motion poses
    def pose(self, p, t):
        seg = 2 if t >= HIT2 - 1e-4 else 1 if t >= HIT1 - 1e-4 else 0
        T0 = (0, HIT1, HIT2)[seg]; Ps = (p['A'], p['B'], p['C']); cur = Ps[seg]
        if cur is None: return None
        prev = Ps[seg - 1] if seg else None
        start = max(T0, p['t'].get(seg, T0))
        k = round((t - start) * 10 + .0001)
        if k < 0: return None
        if prev:
            d = 1.16 if k == 0 else .96 if k == 1 else 1.015 if k == 2 else 1
            q = [a + (b - a) * d for a, b in zip(prev, cur)]; q[3] *= 1.07 if k == 0 else .985 if k == 1 else 1
            return q
        f = p['frm']
        if seg == 0 and p['t'].get(0, None) is None: return list(cur)
        if k == 0: return [cur[0] + f[0] * .34, cur[1] + f[1] * .34, cur[2] + f[2], cur[3] * (1.05 if seg and p['hop'] else 1.2)]
        if k == 1: return [cur[0] - f[0] * .015, cur[1] - f[1] * .015, cur[2] - f[2] * .16, cur[3] * .972]
        if k == 2: return [cur[0], cur[1], cur[2] + f[2] * .05, cur[3] * 1.012]
        return list(cur)

    def burst(self, k, seg):
        """the sunburst sheet: rough rays from behind her, turning a few degrees every other step."""
        c1, c2, n, seed, spin = (RED, CREAM, 13, 21, 1) if seg == 1 else (MUS, BLUE, 11, 33, -1)
        rot = spin * (k >> 1) * 3.2 * math.pi / 180 + (8 * math.pi / 180 if seg == 2 else 0)
        S = 2; w, h = W // S, H // S; cx, cy = HX / S, HY / S; R = 2400 / S
        img = np.empty((h, w, 3), np.float32); img[:] = hx(c1)
        mask = np.zeros((h, w), np.uint8); r = random.Random(seed)
        for i in range(n):
            a = (i + (r.random() - .5) * .2) * 6.2832 / n + rot; b = a + 6.2832 / n * (.5 + (r.random() - .5) * .14)
            pts = rough([(cx + math.cos((a + b) / 2) * 10, cy + math.sin((a + b) / 2) * 10), (cx + math.cos(a) * R, cy + math.sin(a) * R), (cx + math.cos(b) * R, cy + math.sin(b) * R)], .8, seed + i, 0, step=6)
            cv2.fillPoly(mask, [np.int32(pts)], 255, lineType=cv2.LINE_AA)
        m = mask.astype(np.float32) / 255
        sh = cv2.GaussianBlur(np.roll(np.roll(m, 4, 0), 3, 1), (0, 0), 5) * .42
        img = img * (1 - (sh * (1 - m))[..., None]) + 0
        img = img * (1 - m[..., None]) + hx(c2) * m[..., None]
        return cv2.resize(img, (W, H), interpolation=cv2.INTER_LINEAR)

    def collage(self, k):
        """both paper layers at one 10 fps step (they depend only on the step)."""
        if k in self.cache: return self.cache[k]
        t = k / 10; seg = 2 if t >= HIT2 - 1e-4 else 1 if t >= HIT1 - 1e-4 else 0
        lay = {}
        for name in ('back', 'front'):
            lay[name] = [np.zeros((H, W, 3), np.float32), np.zeros((H, W, 1), np.float32)]
        if seg:
            lay['back'][0] = self.burst(k, seg); lay['back'][1][:] = 1
        for p in self.P:
            if p['layer'] == 'burst' or p['tiles'] is None: continue
            q = self.pose(p, t)
            if not q: continue
            X, Y, Rr, S = q; n = p['id']
            X += (h2(k, n) - .5) * 3.4; Y += (h2(k, n + .5) - .5) * 3.4; Rr += (h2(k, n + .7) - .5) * (1.6 if p['hop'] else .45)
            if p['hop'] and t > HIT1 + .2 and (k + int(h2(p['seed'], 8) * 9)) % 9 == 0: Rr += (5 if h2(k, n) > .5 else -5); Y -= 12
            tile = p['tiles'][k % 2]
            paste_tile(*lay[p['layer']], scaled(tile, S, -Rr), X, Y)
        if seg:
            t0 = HIT2 if seg == 2 else HIT1; u = t - t0 + .05
            if u <= 1.1:
                m = -1 if seg == 2 else 1
                for c in self.scraps:
                    d = c['v'] * (1 - math.exp(-u * 3.4)) / 3.4 * 1.5
                    paste_tile(*lay['back'], scaled(c['tile'], 1, -(c['r'] + c['w'] * u)), HX + m * math.cos(c['a']) * (d + 330), 900 + math.sin(c['a']) * (d + 330) + 900 * u * u)
        if len(self.cache) > 4: self.cache.clear()
        self.cache[k] = lay
        return lay

    def her(self, k, t):
        """her cut-out's pose on the 10 fps grid: scale (x BAKED), x, y, rotation."""
        J = lambda a, m: (h2(k, a) - .5) * m
        if k < 3: return 1 / BAKED, 0, 0, 0
        if t < HIT1 - 1e-4:
            s, x, y, r = (1.10, 30, 14, -3.2) if k == 3 else (.985, 0, 34, 1) if k == 4 else (1, 0, 24, -1.1)
            if k >= 7: r, x = 1.0, -6
            if k >= 9: r, x = -.8, 4
        elif t < HIT2 - 1e-4:
            kk = k - round(HIT1 * 10)
            s, x, y, r = (1.15, -8, 20, -4.4) if kk == 0 else (1.0, -4, 46, 2.6) if kk == 1 else (1.05, 0, 34, 1.8) if kk == 2 else (1.04, 0, 36, 2.1)
            if kk >= 5: r = 1.1
        else:
            kk = k - round(HIT2 * 10)
            s, x, y, r = (1.13, 10, 26, 4) if kk == 0 else (1.01, 0, 48, -2.6) if kk == 1 else (1.05, 0, 38, -2)
            if kk >= 6: r = -.9
            if kk >= 10: r = -2.2 + .9 * math.sin(kk * .7)
        return s, x + J(71, 3), y + J(72, 3), r + J(73, .35)

    def marker(self, d, pts, f, w, col, seed, outline=WHITE):
        if f <= 0 or len(pts) < 2: return
        n = max(2, int(math.ceil(len(pts) * min(1, f))))
        q = [(x + (h2(i // 3, seed + 1) - .5) * 3.6, y + (h2(i // 3, seed + 2) - .5) * 3.6) for i, (x, y) in enumerate(pts[:n])]
        if outline: d.line(q, fill=rgb(outline) + (255,), width=int(w + 15), joint='curve')
        d.line(q, fill=rgb(col) + (255,), width=int(w), joint='curve')

    def __call__(self, f, m, M2, t, dur):
        k = int(math.floor(t * 10 + .01)); tq = k / 10
        lay = self.collage(k)
        # her as a paper cut-out
        s, x, y, r = self.her(k, tq); sc = s * BAKED
        a = math.radians(r); c, sn = math.cos(a) * sc, math.sin(a) * sc
        M = np.float32([[c, -sn, 540 - c * 540 + sn * 1920 + x], [sn, c, 1920 - sn * 540 - c * 1920 + y]])
        fp = cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        mp = cv2.warpAffine(M2, M, (W, H), flags=cv2.INTER_LINEAR)
        if k < 3:
            out = f.copy()
            out = over(out, *lay['back']); out = over(out, f, m)
        else:
            out = np.empty((H, W, 3), np.float32); out[:] = hx(CREAM)
            if k < 7: out = f * 1.0
            out = over(out, *lay['back'])
            mk = (mp > .5).astype(np.uint8)
            bd = cv2.dilate(mk, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
            bd = cv2.GaussianBlur(bd.astype(np.float32), (0, 0), 1.4)
            bd = np.maximum(bd, mp)
            sh = cv2.GaussianBlur(np.roll(np.roll(bd, 18, 0), 12, 1), (0, 0), 15) * .40
            out = out * (1 - sh[..., None])
            paperc = hx(WHITE) * self.grain[..., None] ** .5
            out = over(out, paperc, bd[..., None])
            lum = fp.mean(2, keepdims=True); pr = np.clip((fp - 128) * 1.08 + 128 + (fp - lum) * .12, 0, 255) * hx('#FFF6E8') / 255
            out = over(out, pr, mp[..., None])
        out = over(out, *lay['front'])
        # crown on her head, marker doodles
        rows = np.where((mp[:, 150:930] > .5).sum(1) > 40)[0]
        if len(rows):
            ht = int(rows[0]); cols = np.where(mp[ht:ht + 60, 150:930].max(0) > .5)[0]
            hxp = 150 + float(cols.mean()) if len(cols) else 540.
        else: ht, hxp = 600, 540.
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); sd = (k % 5) * 13 + 1
        if tq >= HIT1 + .1 - 1e-4:
            seg2 = tq >= HIT2 - 1e-4; kk = round((tq - (HIT1 + .1)) * 10)
            cs, crr = (1.08, -5) if seg2 else (1.0, 5)
            if kk == 0: cs *= 1.15; crr += 22
            elif kk == 1: crr -= 8
            cx, cy = hxp + 6 + (h2(k, 91) - .5) * 3.4, ht - 16 + (h2(k, 92) - .5) * 3.4 - (217 if kk == 0 else 0)
            ct = scaled(self.crown[k % 2], cs, -(crr + r))
            im.alpha_composite(ct, (int(cx - ct.width / 2), int(cy - ct.height / 2)))
            d = ImageDraw.Draw(im)
        if tq < HIT1 - 1e-4:
            fa = at(tq, .7, .2)
            if tq > .65:
                self.marker(d, ARROW, fa, 15, INKC, sd)
                if fa >= 1:
                    E = ARROW[-1]
                    self.marker(d, [(E[0] - 46, E[1] - 44), (E[0] - 22, E[1] - 20), E], 1, 15, INKC, sd + 1)
                    self.marker(d, [(E[0] + 36, E[1] - 52), (E[0] + 20, E[1] - 24), E], 1, 15, INKC, sd + 2)
                    self.marker(d, ARROW, 1, 15, INKC, sd, None)
            self.marker(d, UNDER, at(tq, .9, .2) if tq > .85 else 0, 15, INKC, sd + 3)
            self.marker(d, star(672, 318, 56, .2 + .2 * (k >> 1)), at(tq, .9, .15) if tq > .85 else 0, 12, BLUE, sd + 4)
            self.marker(d, star(800, 262, 36, -.3 * (k >> 1)), at(tq, 1.0, .15) if tq > .95 else 0, 10, RED, sd + 5)
            self.marker(d, star(900, 352, 46, .3 * (k >> 1)), at(tq, 1.0, .15) if tq > .95 else 0, 11, INKC, sd + 6)
        else:
            c2 = tq >= HIT2 - 1e-4; t0 = HIT2 + .1 if c2 else HIT1 + .2
            if tq >= t0 - .05:
                self.marker(d, UL2, at(tq, t0, .2), 17, INKC, sd + 3)
                fq = at(tq, t0 - .1, .2)
                for i in range(3, 7):
                    a_ = -2.86 + i * .43; R0 = 452 if i % 2 else 440; L_ = 64 if i % 2 else 92
                    c0 = (hxp - 10, ht + 300)
                    self.marker(d, [(c0[0] + math.cos(a_) * (R0 + L_ * j / 6), c0[1] + math.sin(a_) * (R0 + L_ * j / 6)) for j in range(7)], fq, 14, INKC, sd + 20 + i)
        pa = np.asarray(im).astype(np.float32); al = pa[..., 3:] / 255
        out = out * (1 - al) + pa[..., :3][..., ::-1] * al
        # paper grain over everything, vignette, camera
        g = np.roll(self.grain, (int(h2(k, 1) * 420), int(h2(k, 2) * 420)), (0, 1))
        out = out * (1 - .36 * (1 - g[..., None])) * self.vig
        z = 1 + .028 * clamp(t / HIT1)
        if t >= HIT1:
            u = clamp((t - HIT1) / .42); z = 1.07 + (1.02 - 1.07) * (1 - 2 ** (-10 * u)); rot = -.8 * (1 - (1 - 2 ** (-10 * u)))
            if t >= HIT1 + .42: z = 1.02 + .015 * clamp((t - HIT1 - .42) / .28)
        else: rot = 0.
        if t >= HIT2:
            u = clamp((t - HIT2) / .4); e = 1 - 2 ** (-10 * u); z = 1.085 + (1.02 - 1.085) * e; rot = .8 * (1 - e)
            if t >= HIT2 + .4: z = 1.02 + .035 * min(1., (t - HIT2 - .4) / .9) + .02 * min(1., max(0., t - HIT2 - 1.3) / 3)
        a = math.radians(rot); c, sn = math.cos(a) * z, math.sin(a) * z; cx, cy = 583, 998
        Mc = np.float32([[c, -sn, cx - c * cx + sn * cy], [sn, c, cy - sn * cx - c * cy]])
        out = cv2.warpAffine(np.clip(out, 0, 255).astype(np.float32), Mc, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
        return chip(out, self.label, 1760, (23, 21, 26, 255))
