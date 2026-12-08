"""sunset_rise: the walls of the room swing away like a doll's house, a huge sun rises behind her over the sea and
mountains, birds cross it and warm light wraps her hair. Two lines in a big italic serif. Original work.

Options: lines (["golden hour,", "on command."]).
Timing: the room warms and its nine wall panels swing open from 0.05 s, the sun climbs from 0.25 s and pops up with a
flash at about 1.0 s (the payoff), the first line rises in at 0.85 s, the second at 1.4 s, the flock crosses from 1.15 s
and a flare sweeps at 1.5-2.6 s; clouds, sea glitter, dust and far birds keep moving for as long as the effect runs.
Drawn for a head in the upper-middle of a 9:16 frame: the sun sits behind her head, the words above it (y 236-600).
"""
import math, random
from functools import lru_cache
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from element_fx import W, H, xx, yy, hx, over, blur, clamp, chip, fit
X, Y = xx[::2, ::2].copy(), yy[::2, ::2].copy()   # the world is drawn at half size, in full-frame pixel units
HW, HH = W // 2, H // 2

OPTS = ('lines',)
SERIF = str(Path(__file__).resolve().parents[2] / 'themes' / 'editorial' / 'fonts' / 'files' / 'InstrumentSerif-Italic.ttf')
HZ = 1015                   # horizon
SX, SY, SR = 560, 935, 390  # where the sun ends up, and its radius


def ss(a, b, x):
    x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def sc(a, b, x): return float(ss(a, b, x))
def eo(x): x = clamp(x); return 1 - (1 - x) ** 4
def eio(x): x = clamp(x); return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def bgr(r, g, b): return np.array([b, g, r], np.float32)


def fbm(shape, cells, seed, octaves=5, wrap_x=False):
    """smooth value noise 0..1 of `shape` (h, w), `cells` = (rows, cols) of the coarsest grid"""
    h, w = shape; rng = np.random.default_rng(seed); out = np.zeros(shape, np.float32); amp, tot = 1., 0.
    cy, cx = cells
    for o in range(octaves):
        g = rng.random((cy + 3, cx + 3)).astype(np.float32)
        if wrap_x: g[:, -3:] = g[:, :3]
        big = cv2.resize(g, (int(w * (cx + 3) / cx), int(h * (cy + 3) / cy)), interpolation=cv2.INTER_CUBIC)
        oy, ox = (big.shape[0] - h) // 2, (big.shape[1] - w) // 2
        out += big[oy:oy + h, ox:ox + w] * amp; tot += amp; amp *= .52; cy, cx = cy * 2, cx * 2
    return np.clip(out / tot, 0, 1)


def grad(h):
    """dusk sky, 0 at the horizon .. 1 at the top: gold, terracotta, mauve, ink blue (BGR 0..1)"""
    h = h[..., None]
    a, b, c, d, e, f = bgr(1, .83, .47), bgr(.985, .62, .235), bgr(.80, .395, .215), bgr(.49, .235, .27), bgr(.215, .145, .29), bgr(.085, .09, .21)
    k = a + (b - a) * ss(0, .17, h); k = k + (c - k) * ss(.13, .42, h); k = k + (d - k) * ss(.36, .66, h)
    k = k + (e - k) * ss(.58, .90, h); return k + (f - k) * ss(.84, 1.2, h)


class Effect:
    def __init__(self, label='', lines=None):
        self.label = label
        ln = list(lines) if isinstance(lines, (list, tuple)) and lines else ['golden hour,', 'on command.']
        self.lines = [str(x) for x in (ln + [''])[:2]]
        self._world()
        self._words()
        r = random.Random(7)
        self.flock = []
        for i in range(23):
            row = math.ceil(i / 2); s = 1 if i % 2 else -1
            self.flock.append((-row * 58 + (r.random() - .5) * 46, s * row * 12 + (r.random() - .5) * 30, .72 + r.random() * .5, r.random() * 6.28, 8.5 + r.random() * 2.5, r.random() * 6))
        self.far = [(r.random() * 260, r.random() * 110, .32 + r.random() * .16, r.random() * 6.28, 9 + r.random() * 3, r.random() * 6) for _ in range(9)]
        r3 = random.Random(21)
        self.dust = [(r3.random() * W, r3.random() * H, 2 + r3.random() ** 3 * 22, 14 + r3.random() * 46, r3.random() * 6.28, .12 + .5 * r3.random()) for _ in range(40)]
        self.cool = ss(1050, 1900, yy)[..., None] * .34
        self.air = (np.exp(-np.hypot(xx - SX, yy - (SY - 35)) / 560)[..., None] * bgr(.20, .10, .03)).astype(np.float32)   # warm air in front of the sun
        self.lut = (np.linspace(0, 1, 256) ** 1.10).astype(np.float32)

    # ------------------------------------------------------------------ the world, drawn once
    def _world(self):
        sky_h = np.clip((HZ - Y) / HZ, 0, 1.2)
        r = np.hypot(X - SX, (Y - SY) * 1.04)
        self.sky = grad(np.clip(sky_h + .03 * np.sin(X * .004 + 1), 0, 1.2)).astype(np.float32)
        # high cloud deck on a plane going to the horizon (remapped noise), a towering bank low at the sides
        tex = fbm((512, 1024), (4, 8), 11, 6, wrap_x=True)
        h = np.clip((HZ - Y) / HZ, .002, 2); z = 1 / (h + .20)
        self.cu = ((X - 540) / 620 * z * 150 + 512).astype(np.float32); self.cv = (z * 1.9 * 60 % 512).astype(np.float32)
        self.ctex = tex
        side = np.clip(np.abs(X - SX) / 560, 0, 1)
        bank_n = fbm((HH, HW), (6, 4), 23, 5)
        hgt = (HZ - Y) / (250 + 300 * ss(.25, 1, side))
        self.bank = (ss(0, .20, bank_n - .30 - .36 * hgt - .34 * (1 - ss(.15, .85, side))) * ss(-.02, .10, hgt) * (Y < HZ)).astype(np.float32)
        self.r_final = r
        # mountains: three ranges, hazier with distance, closing in from the sides
        side2 = ss(60, 640, np.abs(np.arange(HW, dtype=np.float32) * 2 - SX))
        def ridge(seed, cells):
            rng = np.random.default_rng(seed); out = np.zeros(HW, np.float32); a = 1.; tot = 0
            for o in range(6):
                pts = rng.random(cells + 2); out += np.interp(np.arange(HW) / HW * cells, np.arange(cells + 2) - .5, pts) * a; tot += a; a *= .5; cells *= 2
            return out / tot
        m1 = HZ - 18 - (40 + 170 * side2) * ridge(2, 5); m2 = HZ - 4 - (8 + 215 * side2 ** 2) * (ridge(8, 6) * 1.15 - .08)
        m3 = HZ + 2 - 260 * side2 ** 3.2 * (ridge(14, 8) * 1.1 - .05)
        gl = np.exp(-r / 360)[..., None]; tx = fbm((HH, HW), (40, 30), 5, 3)[..., None]
        k1 = bgr(.74, .36, .25) + (bgr(1, .68, .32) - bgr(.74, .36, .25)) * np.clip(gl * 1.25, 0, 1)
        k2 = bgr(.47, .20, .22) + (bgr(.90, .47, .21) - bgr(.47, .20, .22)) * np.clip(gl * 1.1, 0, 1)
        k3 = bgr(.22, .09, .15) + (bgr(.55, .24, .16) - bgr(.22, .09, .15)) * gl
        a1 = ss(-1.3, 1.3, Y - m1[None])[..., None]; a2 = ss(-1.3, 1.3, Y - m2[None])[..., None]; a3 = ss(-1.3, 1.3, Y - m3[None])[..., None]
        mc = k1 + .10 * (tx - .5) + .10 * ss(0, 120, Y - m1[None])[..., None]
        mc = mc * (1 - a2) + (k2 + .12 * (tx - .5) + bgr(.22, .10, .04) * ss(0, 130, Y - m2[None])[..., None]) * a2
        mc = mc * (1 - a3) + (k3 + .08 * (tx - .5)) * a3
        up = (Y < HZ)[..., None]
        self.mtn_a = (np.maximum(np.maximum(a1, a2), a3) * up).astype(np.float32); self.mtn = mc.astype(np.float32)
        # the sea, below the horizon: the mirrored sky, darker at the sides and with depth
        d = np.maximum(Y - HZ, 0); self.sea_d = d
        rh = np.clip((d * .95) / HZ * 1.25 + .10, 0, 1.1)
        sea = grad(rh) * (bgr(.80, .68, .70) + (bgr(.45, .38, .52) - bgr(.80, .68, .70)) * ss(0, 700, d)[..., None])
        m = (ss(0, 1, ss(60, 640, np.abs(X - SX))) * np.exp(-d / 90))[..., None]
        self.sea = (sea * (1 - m * .65) + bgr(.34, .15, .18) * m * .65).astype(np.float32)
        self.is_sea = (Y >= HZ)[..., None].astype(np.float32)
        # glitter textures in (across, log depth) space, remapped per frame
        z = 1 / (d + 7); self.gX = ((X - SX) * z).astype(np.float32); self.gL = np.log(d + 7).astype(np.float32)
        self.g1 = fbm((256, 512), (8, 16), 31, 3); self.g2 = fbm((256, 512), (16, 32), 37, 3)
        self.path_w = 150 + d * .62
        # god rays: angle noise
        self.ang_n = [np.interp(np.linspace(0, 1, 2048), np.linspace(0, 1, 64), np.random.default_rng(s).random(64)) for s in (3, 8)]

    def _clouds(self, t):
        """the high deck (drifting) and the bank, lit from the sun's final place"""
        u = (self.cu + t * 6.5) % 1024; v = (self.cv + t * 3) % 512
        n = cv2.remap(self.ctex, u, v, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
        h = np.clip((HZ - Y) / HZ, 0, 1)
        a = ss(.47, .80, n) * ss(.03, .22, h)
        r = self.r_final
        lit = np.clip(.25 + 1.0 * np.exp(-r / 620) + .35 * ss(.45, .62, n) * (1 - ss(.62, .8, n)), 0, 1.15)[..., None]
        shade = bgr(.34, .17, .27) + (bgr(.17, .11, .22) - bgr(.34, .17, .27)) * ss(.25, 1, h)[..., None]
        glow = bgr(.93, .40, .23) + (bgr(1, .77, .42) - bgr(.93, .40, .23)) * np.exp(-r / 620)[..., None]
        cc = shade + (glow - shade) * np.clip(lit, 0, 1)
        ca = a * (.90 - .35 * np.exp(-r / 330))
        bc = bgr(.42, .17, .21) + (bgr(1, .69, .34) - bgr(.42, .17, .21)) * np.clip(np.exp(-r / 500) * 1.3, 0, 1)[..., None]
        return cc, ca[..., None], bc

    def _words(self):
        """each letter as its own tile (for the rise-in), the line centred and fitted to x 60-1020"""
        self.glyphs = []
        for li, txt in enumerate(self.lines):
            fnt = fit(SERIF, txt, 172, 960); d = ImageDraw.Draw(Image.new('L', (4, 4)))
            total = d.textlength(txt, font=fnt); x = (W - total) / 2; y = 196 + 150 * li
            row = []
            for ch in txt:
                adv = d.textlength(ch, font=fnt)
                if ch.strip():
                    pad = 40; bb = d.textbbox((0, 0), ch, font=fnt)
                    tile = Image.new('RGBA', (int(bb[2] - bb[0]) + pad * 2 + 30, int(fnt.size * 1.5) + pad * 2), (0, 0, 0, 0))
                    ImageDraw.Draw(tile).text((pad - bb[0], pad), ch, font=fnt, fill=(255, 244, 220, 255))
                    row.append((tile, x - pad + bb[0] * 0, y - pad, len(row)))
                x += adv
            self.glyphs.append(row)

    def _text(self, t):
        im = Image.new('RGBA', (W, 720), (0, 0, 0, 0))
        for li, (t0, stag, du) in enumerate(((.85, .012, .5), (1.4, .018, .55))):
            for (tile, x, y, k) in self.glyphs[li]:
                p = clamp((t - t0 - k * stag) / du)
                if p <= 0: continue
                e = 1 - (1 - p) ** 5
                tl = tile
                if p < 1:
                    tl = tile.rotate(5 * (1 - e), resample=Image.BICUBIC, center=(tile.width / 2, tile.height * .7))
                    br = 16 * (1 - e)
                    if br > .4: tl = tl.filter(ImageFilter.GaussianBlur(br))
                    tl.putalpha(tl.getchannel('A').point(lambda v, a=min(1, p * 2.2): int(v * a)))
                im.alpha_composite(tl, (int(x), int(y + 90 * (1 - e))))
        a = np.asarray(im).astype(np.float32); c = a[..., :3][..., ::-1].copy(); al = a[..., 3:] / 255
        cc = np.zeros((H, W, 3), np.float32); aa = np.zeros((H, W, 1), np.float32); cc[:720] = c; aa[:720] = al
        return cc, aa

    # ------------------------------------------------------------------ the room panels
    def _room(self, f, t):
        """nine thick wall panels hinge open and swing away into the scene"""
        XS, YS = [0, 322, 742, 1080], [0, 578, 1180, 1920]
        heat = sc(.0, .4, t)
        room = f * (1 - heat * .32) * (1 - heat * (1 - bgr(1, .78, .6))) + bgr(70, 40, 10) * heat * .3
        out = np.zeros((H, W, 3), np.float32); al = np.zeros((H, W, 1), np.float32); CZ = 1900.
        order = []
        for i in range(3):
            for j in range(3):
                at = (.10 if j == 0 else .2) if i == 1 else .16 + .06 * j + (.05 if i == 2 else 0)
                order.append((at, i, j))
        for at, i, j in sorted(order, reverse=True):
            k = clamp((t - at) / .62)
            crack = .07 * sc(0, .16, k); e = crack + (1 - crack) * clamp((k - .08) / .92) ** 2.1
            if k <= 0:
                x0, y0, x1, y1 = XS[i], YS[j], XS[i + 1], YS[j + 1]
                out[y0:y1, x0:x1] = room[y0:y1, x0:x1]; al[y0:y1, x0:x1] = 1; continue
            if k >= .995: continue
            x0, y0, x1, y1 = XS[i], YS[j], XS[i + 1], YS[j + 1]
            hxx = -1 if i == 0 else 1 if i == 2 else 0; hyy = (1 if j == 0 else -1) if i == 1 else 0
            ang = e * 1.95
            # hinge line and rotation (into the screen, away from the camera)
            P = np.array([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], np.float32)
            if hxx:
                hx_ = x0 if hxx < 0 else x1; dx = P[:, 0] - hx_
                P[:, 0] = hx_ + dx * math.cos(ang); P[:, 2] = np.abs(dx) * math.sin(ang)
                P[:, 0] += hxx * e * 250 * 0 - hxx * 0
            else:
                hy_ = y0 if hyy > 0 else y1; dy = P[:, 1] - hy_
                P[:, 1] = hy_ + dy * math.cos(ang); P[:, 2] = np.abs(dy) * math.sin(ang)
            P[:, 2] += e * 260
            if ang > 1.45: continue      # edge-on and past: gone
            sxp = 540 + (P[:, 0] - 540) * CZ / (CZ + P[:, 2]); syp = 960 + (P[:, 1] - 960) * CZ / (CZ + P[:, 2])
            dst = np.stack([sxp, syp], 1).astype(np.float32)
            src = np.array([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], np.float32)
            Mp = cv2.getPerspectiveTransform(src, dst)
            turn = clamp(math.sin(min(ang, 1.57)))
            tile = room * (1 - .62 * turn)
            mask = np.zeros((H, W), np.float32); mask[y0:y1, x0:x1] = 1
            wa = cv2.warpPerspective(mask, Mp, (W, H), flags=cv2.INTER_LINEAR)[..., None]
            wc = cv2.warpPerspective(tile, Mp, (W, H), flags=cv2.INTER_LINEAR)
            # the panel edges catch the sun
            edge = wa[..., 0] - cv2.erode(wa[..., 0], np.ones((7, 7), np.uint8))
            wc = wc + edge[..., None] * bgr(255, 190, 92) * .9 * heat * turn
            out = out * (1 - wa) + wc * wa; al = al * (1 - wa) + wa
        return out, al

    # ------------------------------------------------------------------ birds
    @staticmethod
    def _bird(pts, x, y, s, ph, rot):
        fl = math.sin(ph); gl = .35 + .65 * max(0, fl); up = fl * 20 * s + 2 * s; c, sn = math.cos(rot), math.sin(rot)
        for dd in (-1, 1):
            q = []
            for u in np.linspace(0, 1, 7):
                bx = (1 - u) ** 2 * 0 + 2 * (1 - u) * u * dd * 13 * s + u * u * dd * 36 * s * (.82 + .18 * gl)
                by = (1 - u) ** 2 * (-2.6 * s) + 2 * (1 - u) * u * (-up * 1.25 - 5 * s) + u * u * (-up * .42)
                q.append((bx, by))
            for u in np.linspace(0, 1, 7):
                bx = (1 - u) ** 2 * dd * 36 * s * (.82 + .18 * gl) + 2 * (1 - u) * u * dd * 15 * s
                by = (1 - u) ** 2 * (-up * .42) + 2 * (1 - u) * u * (-up * .75 + 3.5 * s) + u * u * 4.2 * s
                q.append((bx, by))
            pts.append(np.array([(x + a * c - b * sn, y + a * sn + b * c) for a, b in q], np.float32))

    # ------------------------------------------------------------------ per frame
    def __call__(self, f, m, M2, t, dur):
        rise = 1 - .50 * eo((t - .25) / .6) - .50 * eo((t - .92) / .32)
        sx, sy = SX, SY + rise * 520 - max(0., t - 1.2) * 9
        fl = 0. if t < 1.0 else math.exp(-(t - 1.0) * 3.4)
        bloom = sc(.5, 1.0, t) * .34 + fl * .95 + (.10 * math.exp(-((t - 1.75) / .35) ** 2) if t > 1.4 else 0)
        day = .30 + sc(.15, .85, t) * .5 + .2 * sc(.88, 1.02, t)
        push = 1 + .012 * max(0., t - 1.0)
        # sky, sun glow, sun disc (glow worked at half size)
        hxs, hys = X, Y
        r2 = np.hypot(hxs - sx, (hys - sy) * 1.04)
        gw = bgr(1, .50, .17) * np.exp(-r2 / 430)[..., None] * (.30 + .42 * bloom) + bgr(1, .42, .14) * np.exp(-r2 / 980)[..., None] * .13
        disc_r = np.clip(r2 - SR, 0, None)
        gw = gw + bgr(1, .66, .28) * np.exp(-disc_r / 58)[..., None] * (r2 > SR)[..., None] * (.55 + .7 * bloom)
        # rays from the sun
        an = np.arctan2(hys - sy, hxs - sx); ai = ((an / (2 * math.pi) + .5) * 2047).astype(np.int32)
        a1 = self.ang_n[0][(ai + int(t * 10)) % 2048]; a2 = self.ang_n[1][(ai * 2 - int(t * 16)) % 2048]
        ang = ss(.34, .86, .55 * a1 + .45 * a2)
        ray = (.28 + 1.05 * ang) * np.exp(-r2 / 760) * ss(SR * .75, SR * 1.25, r2)
        gw = gw + (ray * (.34 + .7 * bloom))[..., None] * bgr(1, .64, .30) * .6
        r = r2
        disc = (1 - ss(SR - 2.2, SR + 2.2, r))[..., None]
        Yd = np.clip((Y - sy + SR) / (2 * SR), 0, 1)[..., None]
        scol = bgr(1, .955, .76) + (bgr(1, .70, .27) - bgr(1, .955, .76)) * ss(.1, .95, Yd)
        scol = (scol + (bgr(1, .80, .42) - scol) * .55 * ss(SR * .72, SR, r)[..., None]) * (1 + .14 * bloom)
        c = self.sky + gw
        c = c * (1 - disc) + scol * disc
        cc, ca, bc = self._clouds(t)
        c = c * (1 - ca * (1 - .72 * disc)) + cc * ca * (1 - .72 * disc)
        bk = self.bank[..., None]; c = c * (1 - bk * .93 * (1 - .35 * disc)) + bc * bk * .93 * (1 - .35 * disc)
        c = c * (1 - self.mtn_a) + self.mtn * self.mtn_a
        c = c + bgr(1, .66, .30) * .35 * np.exp(-np.abs(Y - HZ) / 34)[..., None] * (.35 + .65 * np.exp(-np.abs(X - sx) / 520))[..., None]
        # the sea with the sun's glittering path
        d = self.sea_d
        g1 = cv2.remap(self.g1, ((self.gX * 30 + math.sin(t * 2) * .4) * 8 % 512).astype(np.float32), ((self.gL * 64 - t * 5) * 1.2 % 256).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
        g2 = cv2.remap(self.g2, ((self.gX * 64 + 31) * 8 % 512).astype(np.float32), ((self.gL * 128 + t * 6) * 1.2 % 256).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
        path = np.exp(-((X - sx) / self.path_w) ** 2 * 1.1)
        spark = ss(.60 - .22 * path, .92, g1 * .62 + g2 * .46)
        sea = self.sea * (.85 + .3 * (g1[..., None] - .5)) + bgr(1, .66, .28) * (path * (.30 + .32 * bloom) * np.exp(-d / 900))[..., None] \
            + bgr(1, .86, .55) * (spark * (path * 1.55 + .10 * np.exp(-d / 500)) * (1 + .8 * bloom) * (1 - rise * .8))[..., None] \
            + bgr(1, .70, .34) * .45 * np.exp(-d / 20)[..., None]
        c = c * (1 - self.is_sea) + sea * self.is_sea
        c = c * (bgr(.52, .50, .66) + (1 - bgr(.52, .50, .66)) * day)
        mx = c.max(axis=2, keepdims=True); c = np.where(mx > 1, c / np.maximum(mx, 1e-3) + bgr(.6, .5, .5) * np.clip(mx - 1, 0, 1) * .22, c)
        c = c + (c * c * (3 - 2 * c) - c) * .30
        c = c * (1 - .30 * ss(.45, 1.15, np.hypot((X / W - .5) * .95, (Y / H - .52) * 1.1)))[..., None]
        out = cv2.resize(np.clip(c, 0, 1.2) * 255, (W, H), interpolation=cv2.INTER_LINEAR)
        if push > 1.0005:
            out = cv2.warpAffine(out, cv2.getRotationMatrix2D((sx, sy), 0, push), (W, H), borderMode=cv2.BORDER_REPLICATE)
        # birds behind the words
        pts_far, pts_fl = [], []
        if t > .7:
            u = t - .7
            for (bx, by, s, p, fq, w) in self.far:
                self._bird(pts_far, 150 + bx + u * 46 + math.sin(u * 2 + w) * 6, 700 + by - u * 20, s, p + u * fq, -.1)
        if t > 1.15:
            u = t - 1.15; ax, ay = -150 + u * 620 - 18 * u * u, 890 - u * 112
            for (bx, by, s, p, fq, w) in self.flock:
                self._bird(pts_fl, ax + bx * (1 + .1 * u) + math.sin(u * 3 + w) * 9, ay + by + (-bx) * .26 + math.cos(u * 2.6 + w) * 8, s * 1.18, p + u * fq, -.30 + math.sin(u * 2 + w) * .08)
        if pts_far or pts_fl:
            bm = np.zeros((H, W), np.uint8); cv2.fillPoly(bm, [p.astype(np.int32) for p in pts_far], 217, cv2.LINE_AA)
            bm2 = np.zeros((H, W), np.uint8); cv2.fillPoly(bm2, [p.astype(np.int32) for p in pts_fl], 245, cv2.LINE_AA)
            out = over(out, bgr(92, 36, 44), (bm.astype(np.float32) / 255)[..., None])
            out = over(out, bgr(50, 18, 30), (bm2.astype(np.float32) / 255)[..., None])
        # the words
        tc, ta = self._text(t)
        sh = blur(ta[..., 0], 14)
        out = out * (1 - sh * .55) + bgr(92, 22, 24) * sh * .3
        out = out + blur(ta[..., 0], 4) * bgr(255, 240, 205) * .25
        out = over(out, tc, ta)
        # the room swinging away, in front of the world
        if t < 1.0:
            rc, ra = self._room(f, t); out = out * (1 - ra) + rc * ra
        # flash on the payoff
        fk = (sc(.93, 1.0, t) if t < 1.0 else math.exp(-((t - 1.0) / .35) ** 2)) * .95
        if fk > .01:
            rr = np.hypot(xx - sx, yy - 900) / 1100
            fcol = np.clip(1 - rr / .82, 0, 1)[..., None] * bgr(255, 205, 120) + np.exp(-rr * 6)[..., None] * bgr(255, 244, 214)
            out = 255 - (255 - out) * (1 - np.clip(fcol / 255 * fk, 0, 1))
        # her, relit by the sun behind her
        out = over(out, self._her(f, M2, t, sx, sy, fl), m)
        # light wrapping over her outline, dust in the air, a flare sweep
        A = sc(.45, 1.05, t)
        if A > 0:
            rr = np.hypot(xx[::4, ::4] - sx, yy[::4, ::4] - sy + 10)
            k = A * (.15 + .30 * bloom)
            wrap = (np.clip((rr - 80) / 540, 0, 1) * np.exp(-((rr - 380) / 260) ** 2) * k * .9)
            wrap = wrap * (1 - ss(980, 1330, yy[::4, ::4]))
            out = out + cv2.resize(wrap, (W, H))[..., None] * bgr(255, 180, 84)
            dl = np.zeros((H // 2, W // 2), np.float32)
            for (dx, dy, rd, v, p, a) in self.dust:
                y = ((dy - v * t * 1.2) % H); x = dx + math.sin(t * 1.1 + p) * 24
                near = math.exp(-math.hypot(x - sx, y - sy) / 620); al = clamp(A * a * (.35 + .65 * math.sin(t * 2.3 + p) ** 2) * (.25 + near))
                cv2.circle(dl, (int(x / 2), int(y / 2)), max(1, int(rd / 2)), al, -1, cv2.LINE_AA)
            dl = cv2.GaussianBlur(dl, (0, 0), 2.5)
            out = out + cv2.resize(dl, (W, H))[..., None] * (1 - .75 * m) * bgr(255, 225, 160) * .9
        s_ = clamp((t - 1.5) / 1.1)
        if 0 < s_ < 1:
            e = eio(s_); I = math.sin(math.pi * s_); px, py = sx - 430 + 860 * e, sy - 330
            fl_ = np.exp(-((xx[::4, ::4] - px) / 600) ** 2 - ((yy[::4, ::4] - py) / 14) ** 2) * .75 * I
            fl_ = fl_ + np.exp(-(((xx[::4, ::4] - px) ** 2 + (yy[::4, ::4] - py) ** 2) / 90 ** 2)) * .6 * I
            out = out + cv2.resize(fl_.astype(np.float32), (W, H))[..., None] * bgr(255, 228, 180)
        return chip(out, self.label, 1760, (255, 240, 205, 255))

    def _her(self, f, M2, t, sx, sy, fl):
        """warm rim light from the sun behind her, warm air in front, cooler at the bottom of the frame"""
        g = .88 * sc(.06, .8, t) + .12 * sc(.9, 1.02, t)
        if g <= 0: return f
        C = f / 255
        base = self.lut[np.clip(f, 0, 255).astype(np.uint8)] * bgr(1, .82, .64) * .93 + C * self.air
        base = base * (1 - self.cool * (1 - bgr(.66, .60, .74)))
        hm = cv2.resize(M2, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
        b = cv2.GaussianBlur(hm, (0, 0), 3.5); gy = cv2.Sobel(b, cv2.CV_32F, 0, 1); gx = cv2.Sobel(b, cv2.CV_32F, 1, 0)
        ny = -gy / (np.sqrt(gx * gx + gy * gy) + 1e-5)
        d = cv2.distanceTransform((hm > .5).astype(np.uint8), cv2.DIST_L2, 5).astype(np.float32) * 2
        thin, mid, wide = np.exp(-d / 4.5), np.exp(-d / 17), np.exp(-d / 62)
        face = .42 + .58 * np.clip(-ny * .9 + .25, 0, 1)
        rh = np.hypot(X - sx, Y - (sy - 35)); fall = np.exp(-(np.maximum(rh - 330, 0) / 470) ** 1.25)
        rim = (thin * 1.25)[..., None] * bgr(1, .88, .56) + (mid * .78)[..., None] * bgr(1, .62, .24) + (wide * .30)[..., None] * bgr(1, .46, .14)
        rim = rim * (fall * face * (1 + .75 * fl))[..., None]
        rim = cv2.resize(rim, (W, H), interpolation=cv2.INTER_LINEAR)
        L = (C[..., 0] * .114 + C[..., 1] * .587 + C[..., 2] * .299)[..., None]
        tex = .45 + .75 * np.clip(L * 1.3, 0, 1)
        o = 1 - (1 - np.clip(base, 0, 1)) * np.exp(-rim * tex * 1.5)
        return (C * (1 - g) + o * g) * 255
