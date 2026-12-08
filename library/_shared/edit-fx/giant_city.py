"""giant_city: the room goes dark, a miniature night city grows up around her, and she stands in it like a giant.
One tower per letter; their windows switch on and spell the word in lit dots. Original work.

Option: word ("EDIT"; letters A-Z, 0-9 and "!", 3 to 6 of them).
Timing: the room dims from 0 s, blocks spring up from 0.1 s, every window switches on at about 1.0 s (the payoff), a light
wave runs through the windows and the letters at about 1.45 s, then search lights sweep, cars drive and a plane blinks
across for as long as the effect runs. Drawn for a head in the upper-middle of a 9:16 frame: the letters sit above her
head (y 230-460) and the near roofs cover only the bottom of the frame.
"""
import math, random
import cv2
import numpy as np
from PIL import Image, ImageDraw
from element_fx import W, H, xx, yy, hx, over, blur, clamp, chip

OPTS = ('word',)

F5 = {'A': '01110100011000111111100011000110001', 'B': '11110100011000111110100011000111110', 'C': '01110100011000010000100001000101110',
      'D': '11100100101000110001100011001011100', 'E': '11111100001000011110100001000011111', 'F': '11111100001000011110100001000010000',
      'G': '01110100011000010111100011000101110', 'H': '10001100011000111111100011000110001', 'I': '11111001000010000100001000010011111',
      'J': '00111000100001000010000101001001100', 'K': '10001100101010011000101001001010001', 'L': '10000100001000010000100001000011111',
      'M': '10001110111010110101100011000110001', 'N': '10001110011010110011100011000110001', 'O': '01110100011000110001100011000101110',
      'P': '11110100011000111110100001000010000', 'Q': '01110100011000110001101011001001101', 'R': '11110100011000111110101001001010001',
      'S': '01111100001000001110000010000111110', 'T': '11111001000010000100001000010000100', 'U': '10001100011000110001100011000101110',
      'V': '10001100011000110001100010101000100', 'W': '10001100011000110101101011101110001', 'X': '10001100010101000100010101000110001',
      'Y': '10001100010101000100001000010000100', 'Z': '11111000010001000100010001000011111', '0': '01110100011001110101110011000101110',
      '1': '00100011000010000100001000010001110', '!': '00100001000010000100001000000000100'}

AMBER = np.array([92, 182, 255], np.float32)          # BGR of #FFB65C, the window light
WARM = np.array([178, 230, 255], np.float32)
COOL = np.array([255, 230, 204], np.float32)
GREEN = np.array([138, 224, 143], np.float32)         # #8FE08A, a few accent windows
FOG = np.array([69, 34, 27], np.float32)              # night haze, BGR
WALLS = [(.36, .25, .21), (.44, .40, .36), (.23, .27, .36), (.50, .34, .25), (.27, .31, .33), (.56, .51, .44)]
HOR = 1000                                            # the far ground line


def ss(a, b, x):
    x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x)
def eo(x): x = clamp(x); return 1 - (1 - x) ** 4
def grow(t, d, k=.42):
    """springy rise from the ground, 0 before `d`, overshoots a little and settles on 1"""
    x = max(t - d, 0) / k
    return 0. if x <= 0 else 1 - math.exp(-5.2 * x) * math.cos(6.4 * x)
def lit_face(rgb, moon):
    """a wall colour (RGB 0..1) under the cool moon, as BGR 0..255"""
    r, g, b = rgb
    return np.array([b * .80 * moon + .135, g * .50 * moon + .075, r * .38 * moon + .06], np.float32) * 255


class Sprite:
    """one building: dark and lit versions, alpha, per-pixel time its window switches on (inf = never), spring delay"""
    __slots__ = ('x0', 'y0', 'base', 'dark', 'lit', 'a', 'T', 'delay', 'xc', 'chase', 'letter', 'mast')


class Effect:
    def __init__(self, label='', word='EDIT'):
        self.label = label
        w = ''.join(c for c in str(word).upper() if c in F5)[:6] or 'EDIT'
        self.word = w if len(w) >= 3 else (w + '!!!')[:3]
        self.rng = random.Random(90210)
        self.sky = self._sky()
        self.far, self.towers, self.mid, self.near, self.front = [], [], [], [], []
        self._build()
        self.streets = self._streets()
        self.beam = self._beam()
        k = 1 - .42 * np.clip(np.sqrt(((xx - W / 2) / (W * .74)) ** 2 + ((yy - H * .47) / (H * .66)) ** 2) - .55, 0, 1) / .45
        self.vig = np.clip(k, .5, 1)[..., None]
        # static light maps for her night look
        self.low = (np.clip((yy - 820) / 980, 0, 1) ** 2 * (3 - 2 * np.clip((yy - 820) / 980, 0, 1)))[..., None]
        self.spot = np.exp(-(np.hypot(xx - 360, (yy - 900) * .9) / 430) ** 2)[..., None]
        r = random.Random(7)
        self.cars = [dict(row=r.choice((0, 1)), x=r.uniform(-200, W + 200), v=r.uniform(70, 150) * r.choice((-1, 1))) for _ in range(26)]

    # ------------------------------------------------------------------ static layers
    def _sky(self):
        h = np.clip((HOR - 440 - yy) / (HOR - 440), -1, 1)
        top, mid = hx('#060a1c'), hx('#0e1a44')
        c = mid[None, None] * (1 - np.clip(h, 0, 1)[..., None]) + top * np.clip(h, 0, 1)[..., None]
        c = c + hx('#5a3a22') * np.exp(-np.maximum(yy - 300, 0) * 0)[..., None] * np.exp(-np.abs(yy - (HOR - 380)) / 160)[..., None] * .55
        rs = np.random.default_rng(3)
        n = cv2.resize(rs.random((24, 14)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
        n2 = cv2.resize(rs.random((60, 34)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
        cl = np.clip((n * .65 + n2 * .35 - .5) / .3, 0, 1) * np.clip((yy - 60) / 500, 0, 1) * .35
        c = c * (1 - cl[..., None]) + hx('#2a2c52')[None, None] * cl[..., None]
        self.stars = [(rs.uniform(20, W - 20), rs.uniform(30, 640), rs.uniform(1.2, 2.6), rs.uniform(0, 6.28)) for _ in range(70)]
        return c.astype(np.float32)

    def _windows(self, img, T, x0, y0, x1, y1, cw, chh, ww, wh, seed, early, main_t, fogk):
        """a grid of windows inside the face (x0..x1, y0..y1); paints glass on `img` (dark) and returns the lit colours"""
        r = random.Random(seed); lit = []
        nx = max(1, int((x1 - x0 - 4) // cw)); ny = max(1, int((y1 - y0 - 6) // chh))
        ox = x0 + (x1 - x0 - nx * cw) / 2
        for j in range(ny):
            for i in range(nx):
                wx = int(ox + i * cw + (cw - ww) / 2); wy = int(y0 + 6 + j * chh)
                if wy + wh > y1 - 3: continue
                glass = (np.array([26, 13, 9]) + np.array([43, 23, 15]) * r.random()) * (1 - fogk) + FOG * fogk * .8
                img[wy:wy + wh, wx:wx + ww] = glass
                q = r.random()
                if q < early: tt = -1.
                elif q < .62: tt = main_t + r.random() * .14
                else: continue
                k = r.random(); col = AMBER * (1 - k * .55) + WARM * k * .55
                if k > .9: col = COOL
                if r.random() > .965: col = GREEN
                lit.append((wx, wy, ww, wh, col * (1 - fogk * .45) + FOG * fogk * .45, tt))
        return lit

    def _sprite(self, x0, top, w, h, base, wall, moon, fogk, delay, win, side=0, roof=0, crown=True, seed=0, main_t=1.0):
        """a block: front face, optional side face (side > 0 shows its left side, < 0 its right) and roof slab"""
        pad = 30
        sw = int(abs(side)); rh = int(roof)
        X0 = int(x0 - (sw if side > 0 else 0)) - 4; Y0 = int(top - rh - pad); X1 = int(x0 + w + (sw if side < 0 else 0)) + 4; Y1 = int(base)
        im = Image.new('RGBA', (X1 - X0, Y1 - Y0), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        fr = lit_face(wall, moon) * (1 - fogk) + FOG * fogk
        sd = lit_face(wall, .62 if side > 0 else .14) * (1 - fogk) + FOG * fogk
        rf = lit_face(wall, .95) * (1 - fogk) + FOG * fogk
        to = lambda c: tuple(int(v) for v in c[::-1]) + (255,)
        fx0, fy0 = x0 - X0, top - Y0
        d.rectangle((fx0, fy0, fx0 + w, Y1 - Y0), fill=to(fr))
        if sw:
            sx = fx0 if side > 0 else fx0 + w
            d.polygon([(sx, fy0), (sx - side, fy0 - rh * .6), (sx - side, Y1 - Y0), (sx, Y1 - Y0)], fill=to(sd))
        if rh:
            d.polygon([(fx0, fy0), (fx0 + w, fy0), (fx0 + w - side * .5, fy0 - rh), (fx0 - side * .5, fy0 - rh)], fill=to(rf))
        if crown:   # cornice and a box or two on the roof
            r = random.Random(seed + 5)
            d.rectangle((fx0 - 3, fy0 - 4, fx0 + w + 3, fy0 + 4), fill=to(fr * 1.25))
            for _ in range(r.randint(0, 2)):
                bw = r.uniform(.15, .3) * w; bx = fx0 + r.uniform(.1, .9) * (w - bw); bh = r.uniform(6, 18) * (1 + w / 300)
                d.rectangle((bx, fy0 - rh * .4 - bh, bx + bw, fy0 - rh * .4), fill=to(fr * 1.1))
            if r.random() < .3 and w > 60:     # water tank
                tx = fx0 + r.uniform(.2, .8) * w; tw = max(10, w * .12); tb = fy0 - rh * .3
                d.rectangle((tx - tw / 2, tb - tw * 1.2, tx + tw / 2, tb), fill=to(hx('#2a1f3a') * (1 - fogk) + FOG * fogk))
                d.polygon([(tx - tw * .62, tb - tw * 1.2), (tx + tw * .62, tb - tw * 1.2), (tx, tb - tw * 1.75)], fill=to(hx('#3b2c46') * (1 - fogk) + FOG * fogk))
        a = np.asarray(im).astype(np.float32); dark = a[..., :3][..., ::-1].copy(); al = a[..., 3:] / 255
        # bounce light from the streets on the lower walls, and a catch light on the top edge
        gy = np.arange(Y1 - Y0, dtype=np.float32)[:, None, None]
        dark = dark + (AMBER * .55)[None, None] * np.exp(-(Y1 - Y0 - gy) / 60) * (1 - fogk) * al
        T = np.full((Y1 - Y0, X1 - X0), np.inf, np.float32)
        lit = dark.copy()
        if win:
            cw, chh, ww, wh, early = win
            for (wx, wy, w_, h_, col, tt) in self._windows(dark, T, fx0 + 3, fy0 + 4, fx0 + w - 3, Y1 - Y0 - 2, cw, chh, ww, wh, seed, early, main_t, fogk):
                lit[wy:wy + h_, wx:wx + w_] = col; T[wy:wy + h_, wx:wx + w_] = tt
                lit[wy:wy + int(h_ * .45), wx:wx + w_] = np.minimum(col * 1.18, 255)
            np.copyto(lit, dark, where=np.isinf(T)[..., None])
        s = Sprite(); s.x0, s.y0, s.base = X0, Y0, Y1; s.dark, s.lit, s.a, s.T = dark, lit, al, T
        s.delay = delay; s.xc = x0 + w / 2; s.chase = None; s.letter = -1
        return s

    def _tower(self, i, n, xc, tw, top, base, delay):
        """a word tower: 5 x 7 big cells, each 2 x 2 windows, the letter lit from its pattern"""
        wall = (.17, .20, .29); s = self._sprite(xc - tw / 2, top, tw, base - top, base, wall, .36, 0, delay, None, side=0, roof=10, seed=100 + i)
        fx0 = xc - tw / 2 - s.x0; fy0 = top - s.y0
        p = tw / 6.35; lx0 = fx0 + (tw - 5 * p) / 2; ly0 = fy0 + p * .9
        pat = F5[self.word[i]]; r = random.Random(500 + i)
        C = np.full(s.T.shape, np.inf, np.float32)
        rows = int((base - top - p * .9) / p)
        for gy in range(rows):
            for gx in range(5):
                on = gy < 7 and pat[gy * 5 + gx] == '1'
                for sy in range(2):
                    for sx in range(2):
                        x = int(lx0 + gx * p + sx * p / 2 + p * .06); y = int(ly0 + gy * p + sy * p / 2 + p * .05)
                        wq, hq = int(p / 2 * .78), int(p / 2 * .8)
                        if y + hq > s.dark.shape[0] - 4: continue
                        s.dark[y:y + hq, x:x + wq] = (24, 14, 10) if sy else (34, 20, 14)
                        if on:
                            col = AMBER * .62 + WARM * .38 + r.random() * 14
                            s.lit[y:y + hq, x:x + wq] = np.minimum(col * 1.08, 255)
                            s.lit[y:y + int(hq * .45), x:x + wq] = np.minimum(col * 1.25, 255)
                            s.T[y:y + hq, x:x + wq] = .98 + .018 * i + .003 * gx
                            C[y:y + hq, x:x + wq] = 1.46 + (i * 6 + gx) * .019
                        elif r.random() < (.06 if gy < 7 else .42):
                            q = r.random(); col = AMBER * (.75 + .25 * q)
                            s.lit[y:y + hq, x:x + wq] = col
                            s.T[y:y + hq, x:x + wq] = -1 if q < .25 else 1.12 + .3 * q
                        else:
                            s.lit[y:y + hq, x:x + wq] = s.dark[y:y + hq, x:x + wq]
        s.chase = C; s.letter = i
        # mast with a red light on top
        s.mast = (xc + (tw * .06 if i % 2 else -tw * .06), top - 10 - 28 - 4 * (i % 2), 26 + 12 * (i % 2))
        return s

    def _build(self):
        r = self.rng
        # far skyline: thin towers in the haze, tops 430-820
        x = -30
        while x < W + 30:
            w = r.uniform(36, 92); h = r.uniform(190, 560) * (1.25 if (x < 180 or x > 880) else 1)
            self.far.append(self._sprite(x, HOR - h, w, h, HOR, r.choice(WALLS), .36, .62, .32 + .25 * abs(x + w / 2 - 540) / 540,
                                         (9, 13, 5, 7, .16), side=0, roof=0, crown=r.random() < .5, seed=r.randrange(1 << 20), main_t=1.0 + r.random() * .2))
            x += w + r.uniform(-6, 10)
        # the word towers
        n = len(self.word); TP = min(250, 918 / n); tw = TP - 24; x0 = 51 + (918 - TP * n) / 2
        tops = [222, 212, 236, 218, 230, 214]
        for i in range(n):
            self.towers.append(self._tower(i, n, x0 + TP * (i + .5), tw, tops[i], 1280, .34 + .07 * i))
        # mid blocks around her, bases 1270 and 1420, with roofs and side faces
        for (base, hmin, hmax, wmin, wmax, fogk, d0, roof, win) in ((1280, 170, 420, 90, 150, .32, .18, 14, (17, 24, 9, 13, .2)),
                                                                     (1430, 140, 300, 110, 170, .14, .1, 20, (21, 28, 11, 15, .22))):
            x = -60; row = []
            while x < W + 40:
                w = r.uniform(wmin, wmax); h = r.uniform(hmin, hmax)
                if 330 < x + w / 2 < 750: h *= .7
                side = (540 - (x + w / 2)) * .05
                row.append(self._sprite(x, base - h, w, h, base, r.choice(WALLS), .36, fogk, d0 + .18 * abs(x + w / 2 - 540) / 540, win,
                                        side=side, roof=roof, seed=r.randrange(1 << 20), main_t=.96 + abs(x + w / 2 - 540) / 540 * .12))
                x += w + r.uniform(18, 34)
            (self.mid if base == 1280 else self.near).extend(row)
        # front roofs, in front of her: low in the middle, taller at the edges
        x = -70
        while x < W + 60:
            w = r.uniform(150, 215); e = abs(x + w / 2 - 470) / 540
            top = 1765 + r.uniform(-28, 28) - 190 * min(e, 1) ** 2
            side = (540 - (x + w / 2)) * .09
            s = self._sprite(x, top, w, H + 20 - top, H + 20, r.choice(WALLS), .36, 0, .02 + .08 * e, (34, 46, 20, 26, .3),
                             side=side, roof=r.uniform(85, 115), seed=r.randrange(1 << 20), main_t=.97 + e * .06)
            s.dark = cv2.GaussianBlur(s.dark, (0, 0), 2.2); s.lit = cv2.GaussianBlur(s.lit, (0, 0), 2.2)
            s.a = cv2.GaussianBlur(s.a[..., 0], (0, 0), 1.6)[..., None]
            self.front.append(s); x += w + r.uniform(6, 22)

    def _streets(self):
        """warm street glow along the ground lines, drawn once"""
        g = np.zeros((H, W), np.float32)
        for y, k in ((HOR, .55), (1280, .9), (1430, 1.0)):
            g += np.exp(-np.abs(yy - y + 6) / 26) * k
        side = .35 + .65 * np.clip(np.abs(xx - 540) / 380, 0, 1)
        return (g * side)[..., None] * AMBER[None, None] * .42

    def _beam(self):
        im = np.zeros((900, 240), np.float32); vy, vx = np.mgrid[0:900, 0:240].astype(np.float32)
        wd = 6 + (900 - vy) / 900 * 110
        im = np.exp(-((vx - 120) / wd) ** 2) * (.25 + .75 * (vy / 900))
        return im

    # ------------------------------------------------------------------ per frame
    def _paste(self, out, s, t, on, kick, alpha=None):
        g = grow(t, s.delay)
        if g <= 0: return
        hgt = s.base - s.y0; dy = int(round(hgt * (1 - g)))
        y0 = s.y0 + dy; y1 = min(s.base, H, y0 + s.dark.shape[0])
        if y1 <= y0: return
        ys, ye = max(y0, 0), y1; xs, xe = max(s.x0, 0), min(s.x0 + s.dark.shape[1], W)
        if ye <= ys or xe <= xs: return
        sy0 = ys - y0; sx0 = xs - s.x0; sl = (slice(sy0, sy0 + ye - ys), slice(sx0, sx0 + xe - xs))
        T = s.T[sl]; L = (T <= t).astype(np.float32)
        boost = .55 + .55 * on + .35 * kick
        rip = math.exp(-((t - 1.45 - s.xc / W * .45) / .09) ** 2)
        if s.chase is not None:
            ch = np.exp(-((t - s.chase[sl]) / .06) ** 2); ch[~np.isfinite(ch)] = 0
            lv = L * (boost + 1.25 * ch)
        else:
            lv = L * boost * (1 + 1.1 * rip)
        dark = s.dark[sl]; col = dark + (s.lit[sl] - dark) * lv[..., None]
        a = s.a[sl]
        reg = out[ys:ye, xs:xe]; reg *= (1 - a); reg += col * a
        if alpha is not None:
            ra = alpha[ys:ye, xs:xe]; ra *= (1 - a); ra += a

    def __call__(self, f, m, M2, t, dur):
        on = ss(.97, 1.06, t); kick = 0. if t < 1.0 else math.exp(-(t - 1.0) * 5)
        dusk = ss(0, .45, t); sa = ss(.12, .7, t)
        room = f * (1 - .78 * dusk) * (1 - dusk * np.array([.0, .25, .45], np.float32))
        out = room * (1 - sa) + self.sky * sa
        # stars
        if sa > .05:
            for (sx, sy, r_, ph) in self.stars:
                k = sa * (.55 + .45 * math.sin(t * 3.1 + ph)); x, y = int(sx), int(sy); rr = int(r_ + 1)
                out[y - rr:y + rr + 1, x - rr:x + rr + 1] += 210 * k * np.exp(-((xx[y - rr:y + rr + 1, x - rr:x + rr + 1] - sx) ** 2 + (yy[y - rr:y + rr + 1, x - rr:x + rr + 1] - sy) ** 2) / (r_ * .8) ** 2)[..., None]
        # search lights behind the towers
        bk = ss(1.25, 1.7, t)
        if bk > 0:
            bl = np.zeros((H, W), np.float32)
            for i, (bx, r0) in enumerate(((300, -.30), (790, .34), (560, .05))):
                ang = r0 + math.sin(t * 1.55 + i * 2.1) * .30
                M = cv2.getRotationMatrix2D((120, 900), math.degrees(ang), 1); M[:, 2] += (bx - 120, 760 - 900)
                bl += cv2.warpAffine(self.beam, M, (W, H), flags=cv2.INTER_LINEAR)
            out = out + bl[..., None] * np.array([255, 235, 205], np.float32) * .34 * bk * (1 + .5 * math.exp(-((t - 1.75) / .2) ** 2))
        # a plane blinking across
        if t > 1.2:
            u = (t - 1.2) / 3.2; px, py = -40 + u * (W + 80), 330 - 90 * u
            if math.sin(t * 15) > .2:
                cv2.circle(out, (int(px), int(py)), 6, (60, 70, 255), -1, cv2.LINE_AA)
            cv2.circle(out, (int(px + 10), int(py + 2)), 3, (220, 240, 255), -1, cv2.LINE_AA)
        for s in self.far: self._paste(out, s, t, on, kick)
        for s in self.towers:
            self._paste(out, s, t, on, kick)
            g = grow(t, s.delay)
            if g > .2:
                mx, my, mh = s.mast; top = int(my + (1 - g) * (s.base - s.y0))
                cv2.line(out, (int(mx), top + mh), (int(mx), top), (90, 70, 62), 3, cv2.LINE_AA)
                b = (.5 + .5 * math.sin(t * 7 + mx * .7)) ** 6
                cv2.circle(out, (int(mx), top), 5, (70, 80, 255), -1, cv2.LINE_AA)
                out[max(top - 18, 0):top + 18, int(mx) - 18:int(mx) + 18] += (np.exp(-((xx[:36, :36] - 18) ** 2 + (yy[:36, :36] - 18) ** 2) / 60) * (60 + 160 * b))[:min(36, top + 18 - max(top - 18, 0))][..., None] * np.array([.3, .35, 1], np.float32)
        out = out + self.streets * (dusk * (.45 + .55 * on))
        for s in self.mid: self._paste(out, s, t, on, kick)
        # cars: headlights and tail lights along the two near streets
        ck = ss(.45, .8, t)
        if ck > 0:
            for c in self.cars:
                y = 1272 if c['row'] == 0 else 1422; x = (c['x'] + c['v'] * t) % (W + 400) - 200
                if 330 < x < 750: continue
                head, tail = (x + 6, x - 6) if c['v'] > 0 else (x - 6, x + 6)
                cv2.circle(out, (int(head), y), 4, (205, 235, 255), -1, cv2.LINE_AA); cv2.circle(out, (int(tail), y), 3, (40, 40, 230), -1, cv2.LINE_AA)
        for s in self.near: self._paste(out, s, t, on, kick)
        # bloom on the lights
        sm = cv2.resize(out, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
        br = np.clip(sm - 150, 0, None)
        bl = cv2.GaussianBlur(br, (0, 0), 4) * .9 + cv2.GaussianBlur(br, (0, 0), 14) * .9
        out = out + cv2.resize(bl, (W, H), interpolation=cv2.INTER_LINEAR) * dusk
        # a slow push on the world, a little kick when the lights come on
        z = 1 + .03 * ss(.1, 1.0, t) + .025 * kick + .006 * max(0., t - 1.0)
        if z > 1.0005:
            Mz = cv2.getRotationMatrix2D((540, 900), 0, z); out = cv2.warpAffine(out, Mz, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        out = out * (1 - (1 - self.vig) * dusk)
        out = over(out, self._her(f, M2, t, on, kick), m)
        # the front roofs, in front of her
        fr = np.zeros((H, W, 3), np.float32); fa = np.zeros((H, W, 1), np.float32)
        for s in self.front: self._paste(fr, s, t, on, kick, fa)
        if z > 1.0005:
            fr = cv2.warpAffine(fr, Mz, (W, H), flags=cv2.INTER_LINEAR); fa = cv2.warpAffine(fa[..., 0], Mz, (W, H), flags=cv2.INTER_LINEAR)[..., None]
        fsm = cv2.resize(fr, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
        fbl = cv2.resize(cv2.GaussianBlur(np.clip(fsm - 150, 0, None), (0, 0), 5), (W, H))
        out = over(out, fr / np.maximum(fa, 1e-3), fa) + fbl * .8
        return chip(out, self.label, 1760, (255, 230, 190, 255))

    def _her(self, f, M2, t, on, kick):
        """her cut-out under a night sky: cool moonlight from the upper left, the city's warm light from below and the side"""
        g = .92 * ss(.06, .6, t) + .08 * ss(.95, 1.05, t)
        if g <= 0: return f
        C = f / 255
        L = (C[..., 0] * .114 + C[..., 1] * .587 + C[..., 2] * .299)[..., None]
        base = np.maximum(L + (C - L) * .78, 0) ** 1.28 * np.array([.80, .535, .375], np.float32) * .87
        w = (.10 + .46 * self.low) * (.50 + .55 * on + .45 * kick)
        base = base + C ** 1.15 * np.array([.23, .635, .97], np.float32) * w
        base = base + C * np.array([.07, .18, .25], np.float32) * (.3 + .7 * on + .3 * kick) * self.spot
        # rims from the matte's outline (worked at half size)
        hm = cv2.resize(M2, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
        b = cv2.GaussianBlur(hm, (0, 0), 3.5); gx = cv2.Sobel(b, cv2.CV_32F, 1, 0); gy = cv2.Sobel(b, cv2.CV_32F, 0, 1)
        n = np.sqrt(gx * gx + gy * gy) + 1e-5; nx, ny = -gx / n, -gy / n
        d = cv2.distanceTransform((hm > .5).astype(np.uint8), cv2.DIST_L2, 5).astype(np.float32) * 2
        thin, mid, wide = np.exp(-d / 4.5), np.exp(-d / 17), np.exp(-d / 62)
        moon = np.clip(-nx * .75 - ny * .65, 0, 1); city = np.clip(nx * .75 + .25 - ny * .15, 0, 1)
        top = np.clip(-ny, 0, 1) * np.exp(-np.maximum(yy[::2, ::2] - 560, 0) / 330)
        rim = ((thin + mid * .45) * moon)[..., None] * np.array([1, .66, .50], np.float32) \
            + ((thin * .85 + mid * .42 + wide * .14) * city * (.30 + .62 * on + .6 * kick))[..., None] * np.array([.30, .66, 1], np.float32) \
            + ((thin * .9 + mid * .45) * top * (on * .85 + kick * .8))[..., None] * np.array([.6, .8, 1], np.float32)
        rim = cv2.resize(rim, (W, H), interpolation=cv2.INTER_LINEAR)
        tex = .45 + .75 * np.clip(L * 1.3, 0, 1)
        o = 1 - (1 - np.clip(base, 0, 1)) * np.exp(-rim * tex)
        return (C * (1 - g) + o * g) * 255
