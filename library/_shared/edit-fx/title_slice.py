"""title_slice: a red title card swings up behind her and the words slam in one by one. A blade cuts the card in half
above her head, the halves slide apart and a yellow card behind shows a new line; a second cut behind her splits it
into quarters. Paper chips fly on both cuts. Original work.

Options: words (["THE", "CRAZY", "PART"]: the first two make line 1, the last one is the big line 2),
reveal ("IS NEXT", the line on the card behind the cut). Common: label.
"""
import math, random
from functools import lru_cache
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from element_fx import W, H, xx, yy, hx, over, clamp, chip

THEMES = Path(__file__).resolve().parents[2] / 'themes'
LEAGUE = str(THEMES / 'fashion' / 'fonts' / 'files' / 'LeagueGothic-Regular.ttf')
OPTS = ('words', 'reveal')

O = 120                                   # the card is drawn on a sheet 120 px larger than the frame on every side
CW, CH = W + 2 * O, H + 2 * O
RED, CREAM, YELLOW, BROWN, PAPER = '#C92A17', '#FFF1D8', '#FFB21A', '#1D110A', '#FFE6C4'
T_IN = .45                                # card has covered the room
LAND = (.30, .46, .66)                    # the three words land
H1, H2 = 1.0, 1.65                        # first cut (halves), second cut (quarters)


# ---------------------------------------------------------------- easing
def u01(t, a, d): return clamp((t - a) / d) if d > 0 else float(t >= a)
def expo_out(x): x = clamp(x); return 1 - 2 ** (-10 * x) if x < 1 else 1.
def expo_in(x): x = clamp(x); return 0. if x <= 0 else 2 ** (10 * x - 10)
def p2io(x): x = clamp(x); return 2 * x * x if x < .5 else 1 - (-2 * x + 2) ** 2 / 2
def sine_io(x): x = clamp(x); return -(math.cos(math.pi * x) - 1) / 2
def sine_out(x): return math.sin(clamp(x) * math.pi / 2)
def back_out(x, k=1.7): x = clamp(x) - 1; return 1 + (k + 1) * x ** 3 + k * x ** 2
def lerp(a, b, u): return a + (b - a) * u


# ---------------------------------------------------------------- geometry
def C1(x): return 770 - .2685 * x                  # first cut: clears the top of the head, in frame pixels
def C2(y): return 700 - .1458 * y                  # second cut: runs behind her
X = (611.7, 605.8)
A1 = math.degrees(math.atan(-.2685))
A2 = math.degrees(math.atan2(1920, -280))
L_, R_, T_, B_ = -O, W + O, -O, H + O
POLY = {'hu': [(L_, T_), (R_, T_), (R_, C1(R_)), (L_, C1(L_))], 'hd': [(L_, C1(L_)), (R_, C1(R_)), (R_, B_), (L_, B_)],
        'ul': [(L_, T_), (C2(T_), T_), X, (L_, C1(L_))], 'ur': [(C2(T_), T_), (R_, T_), (R_, C1(R_)), X],
        'dl': [(L_, C1(L_)), X, (C2(B_), B_), (L_, B_)], 'dr': [X, (R_, C1(R_)), (R_, B_), (C2(B_), B_)]}
ORIGIN = {'u': (540., 500.), 'd': (540., 680.)}    # each piece turns around a point on its own side of the cut


def mat(cx, cy, deg=0., s=1., tx=0., ty=0.):
    """3x3: turn `deg` (clockwise on screen) and scale `s` around (cx, cy), then move by (tx, ty)."""
    a = math.radians(deg); c, n = math.cos(a) * s, math.sin(a) * s
    return np.array([[c, -n, cx - c * cx + n * cy + tx], [n, c, cy - n * cx - c * cy + ty], [0, 0, 1]], np.float64)
SHEET = np.array([[1, 0, -O], [0, 1, -O], [0, 0, 1]], np.float64)   # sheet pixels -> frame pixels


def warp_pm(pm, a, M3, size=(W, H)):
    """premultiplied colour + alpha, warped by a 3x3 affine into a frame-size layer."""
    M = M3[:2].astype(np.float32)
    c = cv2.warpAffine(pm, M, size, flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    al = cv2.warpAffine(a, M, size, flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    return c, al[..., None]
def comp(out, c, a): return out * (1 - a) + c
def sblur(a, s):
    """soft blur of a 0..1 map at half size (cheap shadows)."""
    a2 = a[..., 0] if a.ndim == 3 else a
    h = cv2.resize(a2, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
    return cv2.resize(cv2.GaussianBlur(h, (0, 0), max(.5, s / 2)), (W, H), interpolation=cv2.INTER_LINEAR)[..., None]
def shift(a, dx, dy):
    M = np.float32([[1, 0, dx], [0, 1, dy]]); a2 = a[..., 0] if a.ndim == 3 else a
    return cv2.warpAffine(a2, M, (a2.shape[1], a2.shape[0]))[..., None]


# ---------------------------------------------------------------- type
@lru_cache(maxsize=32)
def lf(size): return ImageFont.truetype(LEAGUE, max(4, int(size)))
def ink_tile(txt, size, rgb, sx=1.):
    """the letters only (cropped to their ink), as premultiplied BGR float + alpha."""
    f = lf(size); l, t, r, b = f.getbbox(txt)
    im = Image.new('RGBA', (r - l + 8, b - t + 8), (0, 0, 0, 0))
    d = ImageDraw.Draw(im); sw = max(1, int(size * .022))
    d.text((4 - l, 4 - t), txt, font=f, fill=rgb + (255,), stroke_width=sw, stroke_fill=rgb + (255,))
    if abs(sx - 1) > .005: im = im.resize((max(2, int(im.width * sx)), im.height), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32)
    al = a[..., 3] / 255
    return np.ascontiguousarray(a[..., :3][..., ::-1] * al[..., None]), np.ascontiguousarray(al)
def rgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


class Effect:
    def __init__(self, label='', words=('THE', 'CRAZY', 'PART'), reveal='IS NEXT'):
        self.label = label
        w = [str(x).upper() for x in (list(words) + ['', '', ''])[:3]]
        if not w[2]: w = ['', w[0], w[1]] if w[1] else ['', '', w[0]]
        self.words = w; self.reveal = str(reveal).upper() or ' '
        self._layout(); self._sheets(); self._chips()

    # ---- the title, laid out like the reel: line 1 = words 1 + 2 (880 px wide), line 2 = word 3 (cap height 392)
    def _layout(self):
        Wd, X0, Y1, GAP = 880, 90, 224, 26
        cream = rgb(CREAM); f100 = lf(100); sp = .22 * 100
        l1 = [x for x in self.words[:2] if x]
        w100 = sum(f100.getlength(x) for x in l1) + sp * (len(l1) - 1) if l1 else 1
        fs1 = min(Wd / w100 * 100, 330) if l1 else 0
        self.tiles = []                                  # (premult, alpha, x, y) at rest, sheet coordinates
        x = X0
        if l1:
            tot = sum(lf(fs1).getlength(s) for s in l1) + sp * fs1 / 100 * (len(l1) - 1)
            x = X0 + (Wd - tot) / 2
        cap1 = 0
        for s in self.words[:2]:
            if not s: self.tiles.append(None); continue
            pm, a = ink_tile(s, fs1, cream); cap1 = max(cap1, a.shape[0] - 8)
            self.tiles.append((pm, a, x + O, Y1 - 4 + O)); x += lf(fs1).getlength(s) + sp * fs1 / 100
        fs3 = 392 / .735; w3 = lf(100).getlength(self.words[2] or ' ') / 100 * fs3
        sx = Wd / max(w3, 1)
        if sx > 1.2: sx = 1.2
        if sx < .8: sx = .8; fs3 = Wd / (lf(100).getlength(self.words[2]) / 100 * .8)
        pm, a = ink_tile(self.words[2] or ' ', fs3, cream, sx)
        y3 = Y1 + (cap1 if cap1 else 0) + GAP
        self.tiles.append((pm, a, X0 + (Wd - a.shape[1] + 8) / 2 + O, y3 - 4 + O))
        fr = min(800 / max(lf(100).getlength(self.reveal) / 100, .01), 400)
        self.rev = ink_tile(self.reveal, fr, rgb(BROWN))

    # ---- red card (with and without the words), yellow card behind
    def _sheets(self):
        sy, sx = np.mgrid[0:CH, 0:CW].astype(np.float32)
        d = (sx * .375 + sy * .927) / (CW * .375 + CH * .927)            # the reel's 158deg light across the card
        def stop(x, pts):
            out = np.zeros(x.shape + (4,), np.float32)
            for (p0, c0), (p1, c1) in zip(pts, pts[1:]):
                m = ((x >= p0) & (x <= p1))[..., None]; u = ((x - p0) / max(p1 - p0, 1e-6))[..., None]
                out = np.where(m, np.array(c0, np.float32) * (1 - u) + np.array(c1, np.float32) * u, out)
            return out
        g = stop(d, [(0, (110, 170, 255, .26)), (.38, (90, 150, 255, .05)), (1, (0, 0, 50, .3))])  # BGR + a
        red = hx(RED) * (1 - g[..., 3:]) + g[..., :3] * g[..., 3:]
        self.card_plain = red.astype(np.float32)
        full = red.copy()
        for tl in self.tiles:
            if tl is None: continue
            pm, a, x, y = tl; x, y = int(round(x)), int(round(y)); h, w = a.shape
            full[y:y + h, x:x + w] = full[y:y + h, x:x + w] * (1 - a[..., None]) + pm
        self.card_full = full
        self.piece = {}
        for k, poly in POLY.items():
            m = np.zeros((CH, CW), np.uint8)
            cv2.fillPoly(m, [np.int32([(px + O, py + O) for px, py in poly])], 255, lineType=cv2.LINE_AA)
            a = m.astype(np.float32) / 255
            self.piece[k] = (np.ascontiguousarray(full * a[..., None]), a)
        e = np.sqrt(((xx - 500) / 720) ** 2 + ((yy - 442) / 900) ** 2)[..., None]
        hl = np.where(e < .6, lerp(.55, .12, e / .6), .12 + (.2 - .12) * np.clip((e - .6) / .4, 0, 1))
        hc = np.where(e < .6, hx('#FFF0BE') * (1 - e / .6) + hx('#FFD678') * (e / .6), hx('#FFD678') * (1 - np.clip((e - .6) / .4, 0, 1)) + hx('#783200') * np.clip((e - .6) / .4, 0, 1))
        self.yellow = (hx(YELLOW) * (1 - hl) + hc * hl).astype(np.float32)
        self.light = (1 - np.clip((np.sqrt(((xx - 562) / 1100) ** 2 + ((yy - 768) / 1100) ** 2) - .55) / .45, 0, 1) * .42)[..., None]
        self.lightc = hx('#320C00')
        self.grain = np.random.default_rng(987654).standard_normal((H // 2, W // 2)).astype(np.float32)

    def _chips(self):
        r = random.Random(77); self.chips = []
        for n, (th, cnt) in enumerate(((H1, 16), (H2, 16))):
            for j in range(cnt):
                s = 14 + r.random() * 30; u = j / cnt
                x = C2(u * 900) + r.random() * 30 if n else u * 1080
                y = u * 900 if n else C1(u * 1080)
                self.chips.append(dict(t=th, x=x, y=y, s=s, h=s * (.5 + r.random() * .6), dx=(r.random() - .5) * 520,
                                       up=(r.random() - .62) * 620, fall=900 + r.random() * 700, r0=r.random() * 180,
                                       vr=r.random() * 700 - 350, col=[RED, PAPER, '#E24A2C', RED][j % 4]))

    # ---------------------------------------------------------------- motion
    def word_xf(self, i, t):
        """scale, rotation, opacity of word i (slams in, expo.in)."""
        land = LAND[i]; s0, r0 = (2.1, -7) if i == 0 else (2.1, 5) if i == 1 else (2.4, -5)
        u = expo_in(u01(t, land - .24, .24))
        return lerp(s0, 1, u), lerp(r0, 0, u), u01(t, land - .2, .08)

    def halves(self, t):
        """(x, y, rot) of the upper and lower half after the first cut."""
        U, D = (62, -318, -2.2), (-70, 206, 2.2)
        if t < H1:
            q = u01(t, H1 - .14, .07); b = u01(t, H1 - .07, .07)
            up = (lerp(7 * q, 3, b), lerp(-3 * q, 2, b), .15 * q * (1 - b)); dn = (lerp(-7 * q, -3, b), lerp(3 * q, -2, b), -.1 * q * (1 - b))
            return up, dn
        a = expo_out(u01(t, H1, .42)); b = u01(t, H1 + .42, .3)
        up = [lerp(0, 42, a), lerp(0, -292, a), lerp(0, -1.6, a)]; dn = [lerp(0, -50, a), lerp(0, 188, a), lerp(0, 1.6, a)]
        up = [lerp(p, q, b) for p, q in zip(up, U)]; dn = [lerp(p, q, b) for p, q in zip(dn, D)]
        z = min(max(0., t - (H1 + .72)), 6.)                      # keeps drifting apart slowly
        up[0] += 7 * z; up[1] -= 12 * z; up[2] -= .25 * z; dn[0] -= 7 * z; dn[1] += 10 * z; dn[2] += .25 * z
        return tuple(up), tuple(dn)

    def quarter(self, k, t, start):
        Q = {'ul': (-170, -430, -9, -200, -452, -11.5), 'ur': (185, -372, 8, 222, -392, 11),
             'dl': (-225, 330, -9, -255, 358, -12), 'dr': (190, 300, 11, 222, 330, 14)}[k]
        a = expo_out(u01(t, H2 + (.015 if k in ('ur', 'dr') else 0), .5)); b = sine_out(u01(t, H2 + .46, .85))
        p = [lerp(s, q, a) for s, q in zip(start, Q[:3])]; p = [lerp(s, q, b) for s, q in zip(p, Q[3:])]
        z = min(max(0., t - (H2 + 1.31)), 6.); sg = 1 if k[1] == 'r' else -1; sv = -1 if k[0] == 'u' else 1
        return p[0] + sg * 9 * z, p[1] + sv * 9 * z, p[2] + sg * sv * -.6 * z

    def cam(self, t):
        """the whole picture's shake and push: scale, y, rotation."""
        base = 1 + .02 * p2io(u01(t, .7, .5)) + .015 * expo_out(u01(t, H1 + .05, .6)) - .005 * u01(t, H2, .05) + .03 * sine_io(u01(t, H2 + .5, .8))
        base += .012 * min(max(0., t - (H2 + 1.3)), 4.) / 4
        y = r = 0.; s = base
        for th, ds, dy, dr, d in ((LAND[0], .012, 7, .25, .22), (LAND[1], .022, 9, -.3, .26), (LAND[2], .045, 16, .45, .4),
                                  (H1, .085, -12, -.7, .5), (H2, .075, 10, .6, .5)):
            if t < th: continue
            u = t - th
            if u < .04: k = u / .04
            else:
                v = (u - .04) / d; k = math.exp(-v * 4.5) * math.cos(v * 9.5) if v < 1.6 else 0.
            y += dy * k; r += dr * k; s += ds * (k if u < .04 else max(0., math.exp(-(u - .04) / d * 3)))
        return s, y, r

    # ---------------------------------------------------------------- draw
    def piece_on(self, out, key, x, y, rot, up):
        pm, a = self.piece[key]; ox, oy = ORIGIN['u' if up else 'd']
        c, al = warp_pm(pm, a, mat(ox, oy, rot, 1, x, y) @ SHEET)
        if up: lip, sh = shift(al, -2, 8), (10, 46, 34, .5)
        else: lip, sh = shift(al, 2, -5), (6, 22, 26, .45)
        out = out * (1 - sblur(shift(al, sh[0], sh[1]), sh[2]) * sh[3])
        out = over(out, hx(PAPER), np.clip(lip - al, 0, 1))
        out = over(out, hx('#B98A5C'), np.clip(shift(al, -1 if up else 1, 3 if up else -2) - al, 0, 1) * .0)
        return comp(out, c, al)

    def blade(self, out, t, cut):
        """the light streak running along a cut just before it opens."""
        t0 = (H1 - .2) if cut == 1 else (H2 - .2)
        u = u01(t, t0, .2)
        if u <= 0 or u >= 1: return out
        if cut == 1: p0, ang = np.array([0., C1(0)]), math.radians(A1)
        else: p0, ang = np.array([C2(-8), -8.]), math.radians(A2)
        dv = np.array([math.cos(ang), math.sin(ang)]); head = -400 + u ** 1.6 * 2600; tail = head - 900
        im = Image.new('L', (W // 2, H // 2), 0); d = ImageDraw.Draw(im)
        a_, b_ = (p0 + dv * tail) / 2, (p0 + dv * head) / 2
        d.line([tuple(a_), tuple(b_)], fill=255, width=4)
        core = np.asarray(im).astype(np.float32) / 255
        glow = cv2.GaussianBlur(core, (0, 0), 18) * 3.5
        core = cv2.resize(cv2.GaussianBlur(core, (0, 0), .8), (W, H))[..., None]
        glow = np.clip(cv2.resize(glow, (W, H)), 0, 1)[..., None]
        out = out + glow * hx('#FFCE78') * .55
        return over(out, hx('#FFF6DF'), np.clip(core * 1.4, 0, 1))

    def hairline(self, out, t):
        u = u01(t, H1 - .1, .1)
        if u <= 0 or t > H1 + .05: return out
        im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
        x1 = -200 + 1700 * u * math.cos(math.radians(A1))
        d.line([(-200, C1(-200)), (x1, C1(x1))], fill=255, width=6)
        a = np.asarray(im).astype(np.float32)[..., None] / 255
        out = out + sblur(a, 26) * hx('#FFDC96') * .5
        return over(out, hx('#FFF3DC'), a)

    def chips_on(self, out, t):
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); any_ = False
        for c in self.chips:
            u = t - c['t']
            if u < 0 or u > 1.4: continue
            any_ = True
            x = c['x'] + c['dx'] * (1 - (1 - min(u / 1.1, 1)) ** 3)
            y = c['y'] + c['up'] * (1 - (1 - min(u / .4, 1)) ** 3) + (c['fall'] * clamp((u - .38) / .95) ** 2 if u > .38 else 0)
            rot = math.radians(c['r0'] + c['vr'] * min(u / 1.1, 1)); flip = abs(math.cos(u * 9 + c['r0']))
            w2, h2 = c['s'] / 2, c['h'] / 2 * max(.15, flip)
            pts = [(-w2, -h2 * .76), (w2 * .56, -h2), (w2, h2 * .4), (-w2 * .56, h2)]
            pts = [(x + px * math.cos(rot) - py * math.sin(rot), y + px * math.sin(rot) + py * math.cos(rot)) for px, py in pts]
            d.polygon(pts, fill=rgb(c['col']) + (255,))
        if not any_: return out
        a = np.asarray(im).astype(np.float32) / 255
        return over(out, a[..., :3][..., ::-1] * 255, a[..., 3:])

    def __call__(self, f, m, M2, t, dur):
        # her, lowered a little to make room for the title
        dyp = 60 * p2io(u01(t, .2, .6)); ps = 1 + .025 * expo_out(u01(t, H1, .5)) - .013 * sine_io(u01(t, H1 + .5, .5)) + .018 * sine_out(u01(t, H1 + 1., 1.))
        Mp = mat(540 * 1.12, 1920, 0, ps, 0, dyp)[:2].astype(np.float32)
        fp = cv2.warpAffine(f, Mp, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        mp = cv2.warpAffine(m[..., 0], Mp, (W, H), flags=cv2.INTER_LINEAR)[..., None]
        out = f.copy()
        if t >= H1:
            out = np.broadcast_to(self.yellow, out.shape).copy()
            # the line behind the cut
            pm, a = self.rev; h_, w_ = a.shape
            sc = lerp(.7, .94, back_out(u01(t, H1 + .02, .5), 1.5)); rot = lerp(A1 - 5, A1, expo_out(u01(t, H1 + .01, .55))); px, py = 510, 562
            if t >= H2:
                b = back_out(u01(t, H2, .5), 1.7); rot = lerp(A1, -5, b); px, py = lerp(510, 518, b), lerp(562, 500, b)
                sc = lerp(.94, 1, back_out(u01(t, H2, .4), 2))
            sc *= 1 + .02 * min(max(0., t - H2 - .6), 4.) / 4
            M = mat(0, 0, rot, sc, px, py) @ np.array([[1, 0, -w_ / 2], [0, 1, -h_ / 2], [0, 0, 1]])
            c, al = warp_pm(pm, a, M); out = comp(out, c, al)
            up, dn = self.halves(t)
            if t < H2:
                out = self.piece_on(out, 'hd', *dn, False); out = self.piece_on(out, 'hu', *up, True)
            else:
                for k in ('dl', 'dr'): out = self.piece_on(out, k, *self.quarter(k, t, dn), False)
                for k in ('ul', 'ur'): out = self.piece_on(out, k, *self.quarter(k, t, up), True)
        else:
            # the card swings up and the words slam onto it
            card = self.card_plain.copy()
            for i, tl in enumerate(self.tiles):
                if tl is None: continue
                s, r, op = self.word_xf(i, t)
                if op <= 0: continue
                pm, a, x, y = tl; h_, w_ = a.shape
                M = mat(x + w_ / 2, y + h_ * .6, r, s, 0, 0) @ np.array([[1, 0, x], [0, 1, y], [0, 0, 1]])
                c, al = warp_pm(pm * op, a * op, M, (CW, CH)); card = comp(card, c, al)
            cy = 2300 * (1 - expo_out(u01(t, 0, T_IN))); cr = 9 * (1 - expo_out(u01(t, 0, T_IN)))
            if t < .5 and cy > 1:
                pmc = card; ac = np.ones((CH, CW), np.float32)
                c, al = warp_pm(pmc, ac, mat(540, 1176, cr, 1, 0, cy) @ SHEET)
                out = comp(out, c, al)
            else:
                out = np.ascontiguousarray(card[O:O + H, O:O + W])
        out = out * (1 - sblur(mp, 30) * .46 * clamp(t / .15))
        out = self.blade(out, t, 1)
        if t >= H1: out = self.chips_on(out, t)
        out = self.hairline(out, t)
        # her, edges pulled towards the warm card
        if t >= .05:
            rim = np.clip(mp - cv2.erode(mp[..., 0], np.ones((11, 11), np.uint8))[..., None], 0, 1)
            rim = sblur(rim, 8) * 1.3
            fq = fp * (1 - np.clip(rim, 0, 1) * (1 - hx('#8E3A22') / 255))
            out = over(out, fq, mp)
        else:
            out = over(out, f, m)
        out = self.blade(out, t, 2)
        # light, flash, grain
        out = out * self.light + self.lightc * (1 - self.light)
        fl = .15 * (u01(t, H1 - .03, .03) - u01(t, H1, .22)) + .1 * (u01(t, H2 - .03, .03) - u01(t, H2, .22))
        if fl > 0: out = out + (255 - out) * hx('#FFE9BF') / 255 * fl
        q = int(round(t * 30)); g = np.roll(self.grain, (q * 53 % 80, q * 37 % 80), (0, 1))
        out = out + cv2.resize(g, (W, H))[..., None] * 4.5
        s, cy, cr = self.cam(t)
        if abs(s - 1) > 1e-4 or abs(cy) > .05 or abs(cr) > .005:
            out = cv2.warpAffine(np.clip(out, 0, 255).astype(np.float32), mat(540, 883, cr, s, 0, cy)[:2].astype(np.float32), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
        return chip(out, self.label, 1760, (255, 255, 255, 255))
