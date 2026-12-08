"""layers_3d: the finished shot (room, a big title, her, a caption) tips back in 3D and comes apart into its four layers,
each in a lit frame with a label and a leader line. The camera whips to the other side, the layers spread wide and step
forward in turn, then everything slams shut into the flat shot again. Original work.

Options: title (["I DIDN'T", "EDIT THIS"], two lines, the second in the accent colour),
caption (["I didn't edit", "anything"], the plain part and the marked part),
labels (["room", "title", "you", "captions"]). Common: label.
The slam-shut lands 0.4 s before the end when the effect lasts 2.6 s or more; shorter, it ends while spread.
"""
import math
from functools import lru_cache
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from element_fx import W, H, xx, yy, hx, over, clamp, chip, ANTON, SANS

OPTS = ('title', 'caption', 'labels')
INK, CREAM, ACCENT, POOL = '#14100D', '#FFF3DC', '#FFB21A', '#B9793A'
PERSP = 2300.
T_SLIDE = [(-330, -60), (-30, 50), (0, 56), (200, -158)]          # extra slide of each layer at full spread
ANCH = [dict(x=860, y=40, dx=-70, dy=14, side=-1), dict(x=150, y=300, dx=-70, dy=-100, side=-1),
        dict(x=462, y=800, dx=-205, dy=-120, side=-1), dict(x=190, y=1364, dx=-150, dy=-95, side=-1)]
CAP_Y = 1362


# ---------------------------------------------------------------- easing and tweens
def lin(x): return clamp(x)
def p2o(x): x = clamp(x); return 1 - (1 - x) ** 2
def p2io(x): x = clamp(x); return 2 * x * x if x < .5 else 1 - (-2 * x + 2) ** 2 / 2
def p3o(x): x = clamp(x); return 1 - (1 - x) ** 3
def p3i(x): x = clamp(x); return x ** 3
def p3io(x): x = clamp(x); return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def expo(x): x = clamp(x); return 1 - 2 ** (-10 * x) if x < 1 else 1.
def sio(x): x = clamp(x); return -(math.cos(math.pi * x) - 1) / 2
def so(x): return math.sin(clamp(x) * math.pi / 2)


def track(t, v0, tws):
    """GSAP-like: each tween (start, duration, to, ease) runs from whatever the value was when it started."""
    v = v0
    for s, d, to, e in tws:
        if t < s: break
        v = v + (to - v) * e((t - s) / d if d > 0 else 1.)
    return v


def timeline(t, dur):
    tc = max(1.9, dur - .74)                       # slam shut starts here
    c0, c1 = tc + .06, tc + .33                    # closing, landed
    S = {}
    S['s'] = track(t, 1, [(0, .15, 1.035, p2o), (.12, .7, .73, p3io), (.85, .12, .715, p2io), (1.0, .12, .93, p3o), (1.12, .4, .84, p2io),
                          (tc - .02, .08, .82, p2o), (c0, .27, 1.06, p3i), (c1, .08, 1.012, p2o), (c1 + .08, .3, 1.026, so)])
    S['rx'] = track(t, 0, [(.12, .7, -13, p3io), (.82, .18, -15, sio), (1.0, .5, -17, expo), (1.45, .45, -12, sio), (c0, .27, 0, p3i)])
    S['ry'] = track(t, 0, [(.12, .7, 27, p3io), (.82, .18, 30, sio), (1.0, .45, -30, expo), (1.45, .45, -22, sio), (c0, .27, 0, p3i)])
    S['rz'] = track(t, 0, [(.12, .7, 2, p3io), (1.0, .45, -2, expo), (1.45, .45, -1, sio), (c0, .27, 0, p3i)])
    S['px'] = track(t, 0, [(.12, .7, -12, p3io), (1.0, .5, 10, expo), (c0, .27, 0, p3i)])
    S['py'] = track(t, 0, [(.12, .7, -14, p3io), (1.0, .5, -10, expo), (c0, .27, 0, p3i), (c1, .02, -9, lin), (c1 + .02, .03, 5, lin), (c1 + .05, .06, 0, p2o)])
    S['z0'] = track(t, 0, [(.25, .55, -430, expo), (.85, .12, -340, p2io), (1.0, .45, -900, expo), (tc - .02, .07, -980, p2o), (c0, .27, 0, p3i)])
    S['z1'] = track(t, 0, [(.42, .5, -150, expo), (.85, .12, -110, p2io), (1.01, .45, -380, expo), (c0, .27, 0, p3i)])
    S['z2'] = track(t, 0, [(.52, .5, 150, expo), (.85, .12, 110, p2io), (1.02, .45, 170, expo), (c0, .27, 0, p3i)])
    S['z3'] = track(t, 0, [(.33, .55, 430, expo), (.85, .12, 340, p2io), (1.01, .45, 640, expo), (tc - .02, .07, 690, p2o), (c0, .27, 0, p3i)])
    S['wide'] = track(t, 0, [(1.0, .5, 1, expo), (c0, .27, 0, p3i)])
    S['fr'] = track(t, 0, [(.2, .1, 1, p2o), (c1 - .01, .03, 0, lin)])
    S['hole'] = S['fr']
    S['pool'] = track(t, 0, [(.15, .45, 1, p2o), (c1, .06, 0, lin)])
    S['flash'] = track(t, 0, [(.99, .03, .16, lin), (1.02, .2, 0, p2o), (c1 - .01, .02, .3, lin), (c1 + .01, .12, 0, p3o)])
    for i, s in zip((1, 2, 3, 0), (1.1, 1.14, 1.18, 1.22)):
        S['l%d' % i] = track(t, 0, [(s, .25, 1, p3o), (tc - .02, .1, 0, p2io)])
    for j in range(4):
        s = 1.42 + j * .07
        S['p%d' % j] = track(t, 0, [(s, .08, 1, p3o), (s + .09, .25, 0, p2io)])
    S['sheen'] = -1 + 2 * p2io((t - 1.32) / .5) if 1.32 <= t < 1.85 else (-1 + 1.8 * p2io((t - c1) / .3) if t >= c1 else -1)
    # a slow orbit while it hangs open, so a long hold never looks frozen
    hang = clamp((t - 1.85) / .5) * (1 - clamp((t - tc + .3) / .3))
    if hang > 0:
        S['ry'] += 6 * math.sin((t - 1.85) * 1.1) * hang; S['rx'] += 2.2 * math.sin((t - 1.85) * .8) * hang
    S['t'] = t
    return S


def project(S, x, y, z):
    x -= 540; y -= 960; r = math.radians
    a = r(S['rz']); c, s = math.cos(a), math.sin(a); X, Y, Z = x * c - y * s, x * s + y * c, z
    a = r(S['ry']); c, s = math.cos(a), math.sin(a); x, z = X * c + Z * s, -X * s + Z * c
    a = r(S['rx']); c, s = math.cos(a), math.sin(a); y, z = Y * c - z * s, Y * s + z * c
    x, y, z = x * S['s'] + S['px'], y * S['s'] + S['py'], z * S['s']
    f = PERSP / (PERSP - z)
    return 540 + x * f, 960 + y * f


# ---------------------------------------------------------------- drawing helpers
def rgba_np(im):
    a = np.asarray(im).astype(np.float32); al = a[..., 3:] / 255
    return np.ascontiguousarray(a[..., :3][..., ::-1] * al), np.ascontiguousarray(al[..., 0])
@lru_cache(maxsize=16)
def fnt(path, size): return ImageFont.truetype(path, max(4, int(size)))
def rgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def sblur(a, s):
    a2 = a[..., 0] if a.ndim == 3 else a
    h = cv2.resize(a2, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
    return cv2.resize(cv2.GaussianBlur(h, (0, 0), max(.5, s / 2)), (W, H), interpolation=cv2.INTER_LINEAR)
def shift(a, dx, dy):
    return cv2.warpAffine(a, np.float32([[1, 0, dx], [0, 1, dy]]), (a.shape[1], a.shape[0]))


class Effect:
    def __init__(self, label='', title=("I DIDN'T", 'EDIT THIS'), caption=("I didn't edit", 'anything'), labels=('room', 'title', 'you', 'captions')):
        self.label = label
        self.title = [str(x) for x in (list(title) + ['', ''])[:2]]
        self.caption = [str(x) for x in (list(caption) + ['', ''])[:2]]
        self.labels = [str(x) for x in (list(labels) + ['', '', '', ''])[:4]]
        self._title(); self._caption(); self._frames(); self._static()

    def _title(self):
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ex = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d, de = ImageDraw.Draw(im), ImageDraw.Draw(ex); y = 226
        for j, s in enumerate(self.title):
            if not s.strip(): continue
            s = s.upper(); f100 = fnt(ANTON, 100); l, t, r, b = f100.getbbox(s)
            fs = min(850 / max(r - l, 1) * 100, 330); f = fnt(ANTON, fs); l, t, r, b = f.getbbox(s)
            x = (W - (r - l)) / 2 - l; col = rgb(CREAM) if j == 0 else rgb(ACCENT); exc = (140, 106, 68) if j == 0 else (154, 91, 0)
            for k in range(7, 0, -1):
                de.text((x + k * .9, y - t + k * 1.5), s, font=f, fill=tuple(int(c * (1 - k * .05)) for c in exc) + (255,))
            d.text((x, y - t), s, font=f, fill=col + (255,)); y += (b - t) + 26
        self.t_pm, self.t_a = rgba_np(im); self.e_pm, self.e_a = rgba_np(ex)
        self.t_shadow = cv2.GaussianBlur(self.t_a, (0, 0), 16)

    def _caption(self):
        f = fnt(SANS, 76); a, b = self.caption
        wa = f.getlength(a) + 56 if a else 0; wb = f.getlength(b) + 56 if b else 0
        tot = wa + wb; x0 = (W - tot) / 2; h = 76 + 45
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        sh = Image.new('L', (W, H), 0); ds = ImageDraw.Draw(sh)
        if a:
            d.rounded_rectangle((x0, CAP_Y, x0 + wa + (22 if b else 0), CAP_Y + h), 22, fill=rgb(CREAM) + (255,))
            ds.rounded_rectangle((x0, CAP_Y, x0 + wa, CAP_Y + h), 22, fill=255)
        if b:
            d.rounded_rectangle((x0 + wa - (22 if a else 0), CAP_Y, x0 + tot, CAP_Y + h), 22, fill=rgb(ACCENT) + (255,))
            if a: d.rectangle((x0 + wa, CAP_Y, x0 + wa + 22, CAP_Y + h), fill=rgb(ACCENT) + (255,))
            ds.rounded_rectangle((x0 + wa, CAP_Y, x0 + tot, CAP_Y + h), 22, fill=255)
        if a: d.text((x0 + 28, CAP_Y + 20), a, font=f, fill=(23, 17, 12, 255), anchor='lt')
        if b: d.text((x0 + wa + 28, CAP_Y + 20), b, font=f, fill=(23, 17, 12, 255), anchor='lt')
        self.c_pm, self.c_a = rgba_np(im)
        self.c_shadow = cv2.GaussianBlur(np.asarray(sh).astype(np.float32) / 255, (0, 0), 22)
        ex = cv2.dilate(self.c_a, np.ones((3, 3), np.uint8))
        self.c_ext = ex

    def _frames(self):
        """the lit outline of each layer (premultiplied), with a faint glass fill on the floating ones."""
        self.frames = []
        for i in range(4):
            im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
            x0, y0, x1, y1 = (0, 0, W - 1, H - 1) if i < 3 else (40, 1310, W - 41, H - 389)
            if i:
                g = Image.new('RGBA', (W, H), (0, 0, 0, 0)); gd = ImageDraw.Draw(g)
                for k in range(0, int(x1 - x0), 12):
                    u = k / max(1, x1 - x0); al = (.16 * (1 - u / .45) + .03 * (u / .45)) if u < .45 else .03 + (.1 - .03) * (u - .45) / .55
                    if i == 3: al = .2 - .14 * u
                    gd.rectangle((x0 + k, y0, x0 + k + 12, y1), fill=(255, 236, 204, int(al * 255)))
                im.alpha_composite(g)
            d.rounded_rectangle((x0 + 2, y0 + 2, x1 - 2, y1 - 2), 6, outline=(255, 240, 214, 204), width=5)
            c = (255, 243, 220, 255)
            d.line([(x0 - 2, y0 + 50), (x0 - 2, y0 - 2), (x0 + 50, y0 - 2)], fill=c, width=9, joint='curve')
            d.line([(x1 + 2, y1 - 50), (x1 + 2, y1 + 2), (x1 - 50, y1 + 2)], fill=c, width=9, joint='curve')
            self.frames.append(rgba_np(im))

    def _static(self):
        g = np.clip(yy / H, 0, 1)
        stops = [(0, hx('#93705f')), (.34, hx('#b08f7e')), (.62, hx('#dcc6b8')), (1, hx('#dcc6b8'))]
        grade = np.zeros((H, W, 3), np.float32)
        for (a, c0), (b, c1) in zip(stops, stops[1:]):
            m = ((g >= a) & (g <= b)); u = ((g - a) / (b - a))[..., None]
            grade = np.where(m[..., None], c0 * (1 - u) + c1 * u, grade)
        self.grade = grade / 255
        d = np.sqrt(((xx - 540) / 960) ** 2 + ((yy - 900) / 960) ** 2)
        stops = [(0, 1), (.2, .86), (.4, .6), (.6, .36), (.8, .15), (1, 0)]
        pa = np.interp(d, [s for s, _ in stops], [v for _, v in stops]).astype(np.float32)
        self.pool_a = pa[..., None]
        v = np.sqrt(((xx - 540) / (W * .72)) ** 2 + ((yy - 883) / (H * .72)) ** 2)
        self.vig = (np.clip((v - .55) / .45, 0, 1) * .45 * .9)[..., None].astype(np.float32)
        fl = np.sqrt(((xx - 540) / 900) ** 2 + ((yy - 806) / 900) ** 2)
        self.flash = np.clip(1 - fl, 0, 1)[..., None] * .7 + .3

    # ---------------------------------------------------------------- one layer
    def put(self, out, pm, a, S, i, z, sp2):
        tx, ty = T_SLIDE[i][0] * sp2, T_SLIDE[i][1] * sp2
        src = np.float32([[0, 0], [W, 0], [W, H], [0, H]])
        dst = np.float32([project(S, x + tx, y + ty, z) for x, y in src])
        M = cv2.getPerspectiveTransform(src, dst)
        c = cv2.warpPerspective(pm, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
        al = cv2.warpPerspective(a, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
        return out * (1 - al[..., None]) + c

    def __call__(self, f, m, M2, t, dur):
        S = timeline(t, dur)
        z = [S['z0'] + S['p0'] * 60, S['z1'] + S['p1'] * 90, S['z2'] + S['p2'] * 90, S['z3'] + S['p3'] * 90]
        sp = min(1., (S['z3'] - S['z0']) / 900); sp2 = clamp(S['wide'])
        flat = abs(S['s'] - 1) < 1e-3 and all(abs(S[k]) < 1e-3 for k in ('rx', 'ry', 'rz', 'px', 'py')) and max(abs(v) for v in z) < 1e-3
        g1, g2, g3 = z[1] - z[0], z[2] - z[1], z[3] - z[2]
        M1 = M2[..., None]
        # ---- room: graded shot, the hole she was lifted out of, the title's shadow, a light sweep
        room = f * (1 - (1 - self.grade) * (1 - .42 * sp))
        if S['hole'] > 0:
            mk = (M2 > .5).astype(np.uint8)
            d9 = cv2.GaussianBlur(cv2.dilate(mk, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19))).astype(np.float32), (0, 0), 1.6)
            d4 = cv2.GaussianBlur(cv2.dilate(mk, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))).astype(np.float32), (0, 0), 1.2)
            inner = np.clip(d4 - shift(sblur(d4, 42), 34, 46) * .9, 0, 1)
            hole = hx('#54311a') * (1 - inner[..., None] * .55)
            room = over(room, hx('#FFE9C2'), (d9 * S['hole'])[..., None])
            room = over(room, hole, (d4 * S['hole'])[..., None])
        ts = shift(self.t_shadow, 6 + g1 * .07, 12 + g1 * .13)[..., None] * (.5 - .12 * sp)
        room = room * (1 - ts * .95)
        sh = S['sheen']
        if -1 < sh < 1:
            band = ((xx - 540) * math.cos(math.radians(14)) + (yy - 960) * math.sin(math.radians(14))) / 1300 - sh * .85
            room = room + (np.exp(-(band / .06) ** 2) * .5)[..., None] * (hx('#FFECC8') - room) * .6
        if flat:
            out = room
        else:
            out = np.broadcast_to(hx(INK), (H, W, 3)).astype(np.float32)
            if S['pool'] > 0:
                pool = np.roll(np.roll(self.pool_a, int(-S['ry'] * 5), 1), int(-60 + S['rx'] * 4), 0)
                out = over(out, hx(POOL), pool * S['pool'])
            fp, fa = self.frames[0]
            pm = room * (1 - fa[..., None] * S['fr'] * .9) + fp * S['fr'] * .9
            out = self.put(out, pm, np.ones((H, W), np.float32), S, 0, z[0], sp2)
        # ---- title layer
        k1 = (.34 + .66 * S['p1']) * S['fr']
        psh = shift(sblur(M2, 26), g2 * .08, 8 + g2 * .1) * .42 * (1 - sp)
        pm = np.zeros((H, W, 3), np.float32); a = psh.copy()
        if sp > .01:
            ea = self.e_a * sp; pm = pm * (1 - ea[..., None]) + self.e_pm * sp; a = a + ea * (1 - a)
        pm = pm * (1 - self.t_a[..., None]) + self.t_pm; a = a + self.t_a * (1 - a)
        if k1 > 0:
            fp, fa = self.frames[1]; pm = pm * (1 - fa[..., None] * k1) + fp * k1; a = a + fa * k1 * (1 - a)
        out = (out * (1 - a[..., None]) + pm) if flat else self.put(out, pm, a, S, 1, z[1], sp2)
        # ---- her, with her edges pulled towards the darker room
        rim = np.clip(M2 - cv2.erode(M2, np.ones((11, 11), np.uint8)), 0, 1)
        rim = cv2.GaussianBlur(rim, (0, 0), 3.5)[..., None]
        fq = f * (1 - rim * (1 - hx('#5b4231') / 255) * .9)
        csh = shift(self.c_shadow, g3 * .06, 14 + g3 * .11) * .42
        pm = fq * M1; a = M2.copy()
        pm = pm * (1 - csh[..., None]); a = a + csh * (1 - a)
        k2 = (.34 + .66 * S['p2']) * S['fr']
        if k2 > 0:
            fp, fa = self.frames[2]; pm = pm * (1 - fa[..., None] * k2) + fp * k2; a = a + fa * k2 * (1 - a)
        out = (out * (1 - a[..., None]) + pm) if flat else self.put(out, pm, a, S, 2, z[2], sp2)
        # ---- caption layer
        pm = np.zeros((H, W, 3), np.float32); a = np.zeros((H, W), np.float32)
        if sp > .01:
            ex = shift(self.c_a, 2 * sp, 5 * sp) * sp; pm = hx('#6d4a1c') * ex[..., None]; a = ex
        pm = pm * (1 - self.c_a[..., None]) + self.c_pm; a = a + self.c_a * (1 - a)
        k3 = (.34 + .66 * S['p3']) * S['fr']
        if k3 > 0:
            fp, fa = self.frames[3]; pm = pm * (1 - fa[..., None] * k3) + fp * k3; a = a + fa * k3 * (1 - a)
        out = (out * (1 - a[..., None]) + pm) if flat else self.put(out, pm, a, S, 3, z[3], sp2)
        # ---- labels and leader lines
        if max(S['l0'], S['l1'], S['l2'], S['l3']) > 0:
            out = self.labels_on(out, S, z, sp2, self.you_anchor(M2))
        out = out * (1 - self.vig) + hx('#0A0705') * self.vig if not flat else out
        if S['flash'] > 0: out = out + (255 - out) * self.flash * hx('#FFF4DC') / 255 * S['flash']
        return chip(out, self.label, 1760, (255, 255, 255, 255))

    @staticmethod
    def you_anchor(M2):
        """the 'you' leader grabs the outer edge of her hair, 150 px below the top of her head (never her face)."""
        rows = np.where((M2[:, 200:880] > .5).sum(1) > 40)[0]
        top = int(rows[0]) if len(rows) else 600
        y = min(H - 400, top + 150); xs = np.where(M2[y] > .5)[0]
        x = int(xs[0]) + 40 if len(xs) else 300
        return float(np.clip(x, 110, 480)), float(y)

    def labels_on(self, out, S, z, sp2, you):
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); f = fnt(SANS, 60)
        sh = Image.new('L', (W, H), 0); ds = ImageDraw.Draw(sh)
        for i in range(4):
            o = S['l%d' % i]; txt = self.labels[i]
            if o <= .001 or not txt: continue
            A = dict(ANCH[i])
            if i == 2: A['x'], A['y'] = you
            px, py = project(S, A['x'] + T_SLIDE[i][0] * sp2, A['y'] + T_SLIDE[i][1] * sp2, z[i] + i * .4)
            w = f.getlength(txt); tx, ty = px + A['dx'], py + A['dy']
            lx = tx - w if A['side'] < 0 else tx; lx = max(64, min(956 - w, lx)); ty = max(252, min(1480, ty))
            ex0 = lx + w if A['side'] < 0 else lx; e2 = lx if A['side'] < 0 else lx + w; uy = ty + 40
            pts = [(px, py), (ex0, uy), (e2, uy)]
            seg = [math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), w]; L = sum(seg) * min(1, o * 1.15)
            if L > 0:
                if L <= seg[0]:
                    q = L / max(seg[0], 1); line = [pts[0], (px + (ex0 - px) * q, py + (uy - py) * q)]
                else:
                    q = (L - seg[0]) / max(seg[1], 1); line = [pts[0], pts[1], (ex0 + (e2 - ex0) * q, uy)]
                ds.line(line, fill=255, width=12); d.line(line, fill=rgb(CREAM) + (255,), width=4, joint='curve')
            r = (9 + 9 * S['p%d' % i]) * min(1, o * 4)
            if r > .5: d.ellipse((px - r, py - r, px + r, py + r), fill=rgb(ACCENT) + (255,), outline=rgb(CREAM) + (255,), width=3)
            u = max(0, (o - .35) / .65)
            if u > 0:
                yy_ = ty - 34 + 14 * (1 - u) + 34
                col = rgb(ACCENT) if S['p%d' % i] > .3 else rgb(CREAM)
                ds.text((lx, yy_), txt, font=f, fill=int(255 * u), anchor='ls', stroke_width=10)
                d.text((lx, yy_), txt, font=f, fill=col + (int(255 * u),), anchor='ls')
        shd = cv2.GaussianBlur(np.asarray(sh).astype(np.float32) / 255, (0, 0), 9)[..., None] * .75
        out = out * (1 - shd)
        pm, a = rgba_np(im)
        return out * (1 - a[..., None]) + pm
