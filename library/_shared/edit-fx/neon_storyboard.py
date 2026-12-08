"""neon_storyboard: the room powers down and lines of warm light draw a storyboard around her. Original work.

Six little shots (a face, a lamp, a pointing hand, a chart, a city, a play button) hang around her in a 3D fan, each
drawn as a line of light with a white-hot core, linked by arrows; long strands pass behind her shoulders and in front of
her body; the headline is traced in light and then fills at the payoff. She stays in front, darkened, with a gold rim on
the left and a cool one on the right.

Options: lines (["STORYBOARD", "FIRST"]: the headline, a long row and a short row), label.
Timing: dark by 0.3 s, shots drawing from 0.15 s, payoff (headline fills, the fan opens) at 1.2 s, a light pulse
through the shots at 1.7 s, then the lights keep sweeping, breathing and drifting for as long as the effect runs.
"""
import math, re
from functools import lru_cache
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from element_fx import W, H, xx, yy, hx, over, blur, clamp, chip
import lighting as _L

OPTS = ('lines',)
FONT = str(Path(__file__).resolve().parents[2] / 'themes' / 'fashion' / 'fonts' / 'files' / 'BigShouldersDisplay-Variable.ttf')
K = 0.7                                   # choreography runs at 1/0.7 speed: the payoff lands at 1.7 * 0.7 = 1.19 s
HIT, HIT2 = 1.7, 2.4                      # in choreography time
GOLD, ICE, NIGHT = np.array([255, 154, 46.]), np.array([169, 205, 255.]), hx('#07080D')   # GOLD / ICE are RGB
CORE = np.array([255, 246, 228.])


def sm(a, b, x): x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x)
def eout(x): return 1 - 2 ** (-10 * clamp(x))
def io(x):
    x = clamp(x); return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def gs(t, m, s): return math.exp(-(((t - m) / s) ** 2))
def hsh(a, b=0):
    x = math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - math.floor(x)


# ---------------------------------------------------------------- the six drawings, in a 160 x 120 box
ART = [
    ['M 52 46 C 50 72 62 100 80 100 C 98 100 110 72 108 46', 'M 40 112 C 34 92 46 78 45 54 C 44 26 60 10 82 10 C 104 10 117 28 115 54 C 114 78 126 92 120 112', 'M 52 46 C 68 46 82 38 88 24 C 93 38 100 44 108 46', 'M 62 58 C 66 54 72 54 75 58 M 85 58 C 88 54 94 54 98 58', 'M 69.5 60 L 69.5 62 M 91.5 60 L 91.5 62', 'M 80 64 L 78 74 L 82 74', 'M 70 83 C 76 89 84 89 90 83'],
    ['M 80 4 L 80 34', 'M 54 60 C 54 42 66 34 80 34 C 94 34 106 42 106 60 Z', 'M 72 60 q 8 12 16 0', 'M 48 70 L 38 86 M 64 74 L 60 92 M 96 74 L 100 92 M 112 70 L 122 86', 'M 12 102 L 148 102 M 30 102 L 30 116 M 130 102 L 130 116'],
    ['M 18 44 L 96 44 C 104 44 104 58 96 58 L 66 58', 'M 66 58 L 84 58 C 92 58 92 71 84 71 L 64 71 M 80 71 C 87 71 87 83 79 83 L 62 83 M 76 83 C 82 83 81 94 74 94 L 46 94 C 32 94 24 88 18 82', 'M 52 44 C 56 34 50 24 43 27 C 42 34 34 38 18 40', 'M 116 51 L 142 51 M 132 42 L 142 51 L 132 60'],
    ['M 22 12 L 22 102 L 146 102', 'M 32 88 L 56 70 L 74 78 L 98 46 L 112 54 L 138 20', 'M 124 20 L 138 20 L 138 34', 'M 56 102 L 56 96 M 98 102 L 98 96'],
    ['M 8 106 L 8 70 L 30 70 L 30 46 L 52 46 L 52 106', 'M 52 60 L 60 60 L 60 22 L 70 12 L 80 22 L 80 106', 'M 80 54 L 104 54 L 104 106 M 104 72 L 118 72 L 118 36 L 138 36 L 138 106 L 152 106', 'M 38 58 L 44 58 M 38 72 L 44 72 M 67 36 L 73 36 M 67 52 L 73 52 M 67 68 L 73 68 M 88 68 L 96 68 M 88 84 L 96 84 M 125 50 L 131 50 M 125 66 L 131 66 M 125 82 L 131 82 M 16 84 L 22 84'],
    ['M 80 14 C 104 14 118 30 118 50 C 118 70 104 86 80 86 C 56 86 42 70 42 50 C 42 30 56 14 80 14', 'M 70 33 L 98 50 L 70 67 Z', 'M 20 104 L 140 104 M 84 98 L 84 110']]
FR = 'M 10 0 L 150 0 C 156 0 160 4 160 10 L 160 110 C 160 116 156 120 150 120 L 10 120 C 4 120 0 116 0 110 L 0 10 C 0 4 4 0 10 0'
NOTE = ['M 4 133 L 118 133', 'M 4 144 L 82 144']


def _resample(pts, step=3.):
    p = np.array(pts, np.float64)
    if len(p) < 2: return np.vstack([p, p])
    seg = np.hypot(*np.diff(p, axis=0).T); cum = np.concatenate([[0], np.cumsum(seg)]); L = cum[-1]
    n = max(2, int(math.ceil(L / step))); s = np.linspace(0, L, n + 1)
    return np.stack([np.interp(s, cum, p[:, 0]), np.interp(s, cum, p[:, 1])], 1)


def parse(d):
    """A small SVG path reader (M L C Q q Z), one evenly sampled polyline per sub-path."""
    tok = re.findall(r'[MLCQqZz]|-?\d*\.?\d+', d); out, cur, i, cmd = [], [], 0, 'M'; pos = start = (0., 0.)
    num = lambda k: [float(v) for v in tok[i:i + k]]
    while i < len(tok):
        if tok[i].isalpha():
            cmd = tok[i]; i += 1
            if cmd in 'Zz': cur.append(start); pos = start; continue
        if cmd == 'M':
            x, y = num(2); i += 2
            if len(cur) > 1: out.append(cur)
            cur = [(x, y)]; pos = start = (x, y); cmd = 'L'
        elif cmd == 'L':
            x, y = num(2); i += 2; cur.append((x, y)); pos = (x, y)
        elif cmd == 'C':
            a = num(6); i += 6; p0 = pos
            for k in range(1, 25):
                u = k / 24; v = 1 - u
                cur.append((v ** 3 * p0[0] + 3 * v * v * u * a[0] + 3 * v * u * u * a[2] + u ** 3 * a[4], v ** 3 * p0[1] + 3 * v * v * u * a[1] + 3 * v * u * u * a[3] + u ** 3 * a[5]))
            pos = (a[4], a[5])
        elif cmd in 'Qq':
            a = num(4); i += 4; p0 = pos
            if cmd == 'q': a = [p0[0] + a[0], p0[1] + a[1], p0[0] + a[2], p0[1] + a[3]]
            for k in range(1, 17):
                u = k / 16; v = 1 - u; cur.append((v * v * p0[0] + 2 * v * u * a[0] + u * u * a[2], v * v * p0[1] + 2 * v * u * a[1] + u * u * a[3]))
            pos = (a[2], a[3])
        else: i += 1
    if len(cur) > 1: out.append(cur)
    return [_resample(c) for c in out]


@lru_cache(maxsize=1)
def shapes():
    art = [[pl for d in a for pl in parse(d)] for a in ART]
    return art, parse(FR)[0], [parse(n)[0] for n in NOTE]


# where each shot hangs: [screen x, y, depth, screen width, yaw, pitch, roll] before the payoff (A) and after (B, a wider fan)
A = np.array([[252, 1300, -260, 262, 30, -10, -5], [206, 815, 180, 214, 34, -4, -5], [190, 548, 460, 186, 24, 10, -4], [872, 548, 460, 186, -24, 10, 4], [890, 815, 180, 214, -34, -4, 5], [836, 1300, -260, 262, -30, -10, 5]], np.float64)
B = np.array([[234, 1300, -340, 306, 27, -9, -6], [166, 812, 140, 250, 32, -3, -7], [176, 530, 420, 226, 24, 9, -5], [888, 530, 420, 226, -24, 9, 5], [926, 812, 140, 250, -32, -3, 7], [850, 1300, -340, 306, -27, -9, 6]], np.float64)
FOC, CX, CY = 1500., 540., 900.
FRONT = (0, 5)


class Cam:
    def __init__(self, x, y, z): self.x, self.y, self.z = x, y, z
    def proj(self, X, Y, Z):
        s = FOC / (FOC + Z - self.z); return np.stack([CX + (X - self.x) * s, CY + (Y - self.y) * s, s * np.ones_like(X)], -1)


def unproj(sx, sy, Z): s = FOC / (FOC + Z); return np.array([(sx - CX) / s, (sy - CY) / s, Z])


def placer(cam, q):
    sx, sy, Z, w, ry, rx, rz = q; o = unproj(sx, sy, Z); k = w / 160 / (FOC / (FOC + Z)); r = math.pi / 180
    cy_, sy_, cx_, sx_, cz, sz = math.cos(ry * r), math.sin(ry * r), math.cos(rx * r), math.sin(rx * r), math.cos(rz * r), math.sin(rz * r)
    def f(uv, lift=0.):
        x = (uv[:, 0] - 80) * k; y = (uv[:, 1] - 60) * k; z = np.full_like(x, lift)
        X = x * cz - y * sz; Y = x * sz + y * cz
        Y2 = Y * cx_ - z * sx_; Z2 = Y * sx_ + z * cx_
        X2 = X * cy_ + Z2 * sy_; Z3 = -X * sy_ + Z2 * cy_
        return cam.proj(o[0] + X2, o[1] + Y2, o[2] + Z3)
    return f


def curve3(cam, a, b, c, d, n=90):
    u = np.linspace(0, 1, n + 1)[:, None]; v = 1 - u
    P = v ** 3 * a + 3 * v * v * u * b + 3 * v * u * u * c + u ** 3 * d
    return cam.proj(P[:, 0], P[:, 1], P[:, 2])


def _rgb(c, g): c = np.minimum(255, np.asarray(c, np.float64) * g); return tuple(int(v) for v in c)


def beam(d, p, f, w, col, gain, sweep=None, tip=0):
    """One line of light (coloured line + white-hot core) drawn up to fraction f, with a travelling highlight and a bright tip."""
    if f <= 0 or gain <= 0 or len(p) < 2: return
    n = len(p) - 1; e = f * n; m = int(e)
    pts = [(float(a[0]), float(a[1])) for a in p[:m + 1]]
    if m < n: pts.append((float(p[m][0] + (p[m + 1][0] - p[m][0]) * (e - m)), float(p[m][1] + (p[m + 1][1] - p[m][1]) * (e - m))))
    if len(pts) < 2: return
    d.line(pts, fill=_rgb(col, min(1.2, .98 * gain)), width=max(1, int(round(w * 1.9))), joint='curve')
    d.line(pts, fill=_rgb(CORE, min(1, .96 * gain)), width=max(1, int(round(w * .8))), joint='curve')
    if sweep is not None:
        c = sweep * n * 1.3 - n * .15; hw = max(5, n * .09); i0, i1 = max(0, int(c - hw)), min(len(pts) - 1, int(c + hw))
        if i1 - i0 >= 1: d.line(pts[i0:i1 + 1], fill=(255, 255, 255), width=max(1, int(round(w * 1.3))), joint='curve')
    if tip and f < 1:
        x, y = pts[-1]; R = w * (1.6 if tip == 2 else 2.6)
        d.ellipse((x - R, y - R, x + R, y + R), fill=(255, 255, 255))


# ---------------------------------------------------------------- static maps
def _radial(cx, cy, rx, ry):
    return np.clip(1 - np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2), 0, 1)

SPILL_WARM = np.clip(_radial(540, 1720, 620, 360) * .75 + _radial(90, 1290, 420, 420) * .95 + _radial(990, 1290, 420, 420) * .85 + _radial(540, 560, 520, 330) * .9, 0, 1.4)
SPILL_ICE = _radial(1010, 800, 360, 560) * .8
_g = np.clip((xx / W - .30) / .36, 0, 1)[..., None]                 # rim colour across the frame: gold, cream, ice (BGR)
RIMCOL = np.where(_g < .55, hx('#FF9A2E') * (1 - _g / .55) + hx('#FFE9C8') * (_g / .55), hx('#FFE9C8') * (1 - (_g - .55) / .45) + hx('#A9CDFF') * ((_g - .55) / .45))
SIDE = (np.clip(xx / 97, 0, 1) * np.clip((W - xx) / 97, 0, 1))[..., None]          # her edges fade into the dark at the sides
VIG = 1 - .55 * np.clip((np.sqrt(((xx - 540) / 540) ** 2 + ((yy - 920) / 960) ** 2) - .6) / .4, 0, 1)[..., None]
_s = np.exp(-((yy - 382) / 9.) ** 2) * np.clip(1 - np.abs(xx - 530) / 760, 0, 1) ** 1.5
STREAK = _s[..., None] * (hx('#FFF0D6') * .7 + hx('#FF9A2E') * .3)


def _bloom(L, k1, k2):
    """Two soft blooms of a light layer, added like light."""
    s = cv2.resize(L, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    b1 = cv2.GaussianBlur(s, (0, 0), 2.2); b2 = cv2.GaussianBlur(cv2.resize(s, (W // 12, H // 12), interpolation=cv2.INTER_AREA), (0, 0), 2.2)
    return L + cv2.resize(b1, (W, H), interpolation=cv2.INTER_LINEAR) * k1 + cv2.resize(b2, (W, H), interpolation=cv2.INTER_LINEAR) * k2


def screen(base, light): l = np.clip(light, 0, 255); return 255 - (255 - base) * (255 - l) / 255


class Effect:
    def __init__(self, label='', lines=('STORYBOARD', 'FIRST')):
        self.label = label
        ln = [str(x) for x in (list(lines) + ['', ''])[:2]]
        self.rows = [self._row(ln[0], 900, 150), self._row(ln[1], 400, 146)] if ln[1] else [self._row(ln[0], 900, 150)]
        self.rowy = [300, 478]
        self.dust = [dict(x=hsh(i, 1) * 1500 - 210, y=hsh(i, 2) * 1900, z=-700 + hsh(i, 3) * 1500, r=1 + hsh(i, 4) * 2.2, p=hsh(i, 5) * 6.28, v=14 + hsh(i, 6) * 40) for i in range(90)]

    @staticmethod
    def _row(txt, maxw, cap):
        """Masks for one headline row (fill, outline, thin core), letter-spaced, cap height `cap`, at most `maxw` wide."""
        fnt = ImageFont.truetype(FONT, 400); fnt.set_variation_by_axes([800])
        hb = fnt.getbbox('H'); hcap = hb[3] - hb[1]
        widths = [fnt.getlength(ch) for ch in txt]; sp = 7 * 400 / 200
        tw = int(sum(widths) + sp * max(0, len(txt) - 1)) + 40; th = int(hcap * 1.5) + 40
        im = Image.new('L', (tw, th), 0); d = ImageDraw.Draw(im); x = 20
        for ch, w in zip(txt, widths): d.text((x, 20 - hb[1] + int(hcap * .25)), ch, font=fnt, fill=255); x += w + sp
        a = np.asarray(im).astype(np.float32) / 255
        ys, xs = np.nonzero(a > .02); a = a[max(0, ys.min() - 6):ys.max() + 7, max(0, xs.min() - 6):xs.max() + 7]
        sy = cap / hcap; sx = min(sy * 1.14, maxw / max(1, a.shape[1])); sy = min(sy, sx * 1.5)
        a = cv2.resize(a, (max(4, int(a.shape[1] * sx)), max(4, int(a.shape[0] * sy))), interpolation=cv2.INTER_AREA)
        pad = 24; a = cv2.copyMakeBorder(a, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=0)
        k5, k2 = np.ones((5, 5), np.uint8), np.ones((3, 3), np.uint8)
        stroke = np.clip(cv2.dilate(a, k5) - cv2.erode(a, k5), 0, 1); core = np.clip(cv2.dilate(a, k2) - cv2.erode(a, k2), 0, 1) * .9
        return a, stroke, core

    # ------------------------------------------------ headline layer (colour, alpha) for this moment
    def headline(self, T):
        col = np.zeros((H, W, 3), np.float32); al = np.zeros((H, W, 1), np.float32); glow = np.zeros((H, W), np.float32)
        fill = sm(HIT - .07, HIT + .035, T)
        for k, (a, stroke, core) in enumerate(self.rows):
            t0 = (.45, .75)[k]; f = io((T - t0) / 1.02)
            if f <= 0: continue
            push = 1 + .03 * eout((T - HIT) / .5) + .012 * clamp((T - 2.1) / 1.6) - .03 + .012 * math.sin(T * .9)
            push *= 1 + .07 * gs(T, HIT, .06)
            h0, w0 = a.shape; nw, nh = max(4, int(w0 * push)), max(4, int(h0 * push))
            A_, S_, C_ = (cv2.resize(m, (nw, nh), interpolation=cv2.INTER_LINEAR) for m in (a, stroke, core))
            x0, y0 = int(530 - nw / 2), int(self.rowy[k] - nh / 2)
            xs, ys = max(0, x0), max(0, y0); xe, ye = min(W, x0 + nw), min(H, y0 + nh)
            if xe <= xs or ye <= ys: continue
            sl = (slice(ys, ye), slice(xs, xe)); cut = (slice(ys - y0, ye - y0), slice(xs - x0, xe - x0))
            A_, S_, C_ = A_[cut], S_[cut], C_[cut]
            lx = np.arange(xs, xe, dtype=np.float32)[None, :] - x0
            front = f * (nw + 60) - 30; reveal = np.clip((front - lx) / 30 + .5, 0, 1)               # the trace runs left to right
            tipband = np.exp(-((lx - front) / 26) ** 2) * (1 if f < 1 else 0)
            yy_ = np.arange(ys, ye, dtype=np.float32)[:, None] - y0
            grad = np.clip(yy_ / max(1, nh), 0, 1)[..., None]
            fillcol = (hx('#FFFFFF') * np.clip(1 - grad / .45, 0, 1) + hx('#FFEFD2') * (1 - np.abs(grad - .45) / .55).clip(0, 1) + hx('#FFBE68') * np.clip((grad - .45) / .55, 0, 1))
            if fill > 0: c = np.broadcast_to(fillcol, A_.shape + (3,)).astype(np.float32); a_ = A_ * fill
            else: c = np.broadcast_to(hx('#FF9A2E'), A_.shape + (3,)).astype(np.float32); a_ = A_ * .10 * f
            if fill < 1:
                st = S_ * reveal * (1 - fill); cr = C_ * reveal * (1 - fill)
                c = c * (1 - st[..., None]) + hx('#FF9A2E') * st[..., None]; a_ = np.maximum(a_, st)
                c = c * (1 - cr[..., None]) + hx('#FFF8EA') * cr[..., None]
                c = c + 255 * (S_ * tipband)[..., None]; a_ = np.maximum(a_, S_ * tipband)
            if f > .5:                                                                              # light running round the letters
                per = nw + 500; ph = (T * 760) % per - 250
                band = np.exp(-((lx + yy_ * .5 - ph) / 60) ** 2) * S_ * (.85 if fill > .5 else .6)
                c = c * (1 - band[..., None]) + 255 * band[..., None]; a_ = np.maximum(a_, band)
            col[sl] = c; al[sl] = a_[..., None]; glow[sl] = np.maximum(A_ * max(fill, .35 * f), S_ * reveal)
        return col, al, glow, fill

    # ------------------------------------------------ the frame
    def __call__(self, f, m, M2, t, dur):
        T = t / K
        art, frame, notes = shapes()
        back_ = io((T - .02) / .95); hit = eout((T - HIT + .05) / .5); hit2 = gs(T, HIT2 + .04, .1)
        flare = gs(T, HIT + .03, .10); pulse2 = gs(T, HIT2 + .1, .16); on = sm(.35, 1.5, T); dark = sm(0, .36, T)
        rep = (T - 3.12) % 1.9 if T > 2.9 else -9                                                   # a slow light pulse that keeps coming back
        # her and the room move together: a pull-back, a punch at the payoff, then a slow push
        S = 1 - .14 * back_ + .010 * clamp((T - .95) / .75) + .055 * hit + .016 * clamp((T - 2.1) / 1.6) + .014 * hit2 + .006 * math.sin(T * .8)
        # her head top: where the matte starts above the face; she is lowered so it sits near y 606, under the headline
        fx_, fy_, fw_, fh_ = _L._face(np.clip(f, 0, 255).astype(np.uint8), -7)
        cxp, half = int(fx_ * W), max(20, int(fw_ * W * .35))
        rows = np.nonzero(M2[:, max(0, cxp - half):min(W, cxp + half)].mean(1) > .5)[0]
        ht = float(rows[0]) if len(rows) else (fy_ - fh_ * .9) * H
        ty = max(ht + (606 - ht) * back_ + 6 * hit - ht * S, H * (1 - S))
        Mx = np.float32([[S, 0, 540 - 540 * S + 14 * back_], [0, S, ty]])
        fr = cv2.warpAffine(f, Mx, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
        mk = cv2.warpAffine(M2, Mx, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[..., None]
        # her face: the lights that pass in front of her never cross it
        prot = np.zeros((H // 4, W // 4), np.float32)
        cv2.ellipse(prot, (int((S * fx_ * W + Mx[0, 2]) / 4), int((S * (fy_ + fh_ * .06) * H + Mx[1, 2]) / 4)), (max(2, int(S * fw_ * W * .78 / 4)), max(2, int(S * fh_ * H * .95 / 4))), 0, 0, 360, 1, -1)
        prot = cv2.resize(cv2.GaussianBlur(prot, (0, 0), 6), (W, H))[..., None]
        # the room powers down
        dimk = clamp(.955 * dark - .05 * flare - .02 * hit)
        bg = fr * (1 - dimk) + NIGHT * dimk
        # virtual camera and the fan of shots
        cam = Cam(34 * math.sin(T * 1.15 - .9) + 10 * hit, -14 * math.sin(T * .9), -40 + 40 * sm(0, 1.7, T) + 70 * hit + 46 * clamp((T - 2.1) / 1.6))
        fan = eout((T - HIT + .05) / .62) + .05 * gs(T, HIT + .1, .09)
        q = A + (B - A) * fan
        for i in range(6): q[i, 4] += 2.2 * math.sin(T * 1.7 + i * 1.3); q[i, 1] += 5 * math.sin(T * 1.5 + i)
        P = [placer(cam, q[i]) for i in range(6)]
        gain = .74 + .10 * on + .30 * hit + .5 * flare
        Lb = Image.new('RGB', (W, H)); Lf = Image.new('RGB', (W, H)); db, df = ImageDraw.Draw(Lb), ImageDraw.Draw(Lf)
        shade = Image.new('L', (W, H)); ds = ImageDraw.Draw(shade)
        # dust in the air
        for dd in self.dust:
            dl = df if dd['z'] < -80 else db
            a = cam.proj(np.array([dd['x'] - CX + 18 * math.sin(T * .8 + dd['p'])]), np.array([((dd['y'] - CY - dd['v'] * T) + 1100) % 2200 - 1100]), np.array([dd['z']]))[0]
            al = (.10 + .16 * math.sin(T * 2 + dd['p']) ** 2) * on * (1 + 1.6 * flare + .8 * pulse2) * (.45 if dd['z'] < -400 else 1)
            r = dd['r'] * a[2] * (3.2 if dd['z'] < -400 else 1)
            dl.ellipse((a[0] - r, a[1] - r, a[0] + r, a[1] + r), fill=_rgb(GOLD if dd['p'] > 3.4 else ICE, min(1, al * 2.2)))
        # long strands behind her head
        for k in range(3):
            o = k * 26; wob = 16 * math.sin(T * 1.3 + k)
            r = curve3(cam, unproj(1240, 1080 - o, 120), unproj(900, 600 + o * 2 + wob, 420), unproj(330, 640 + o * 2 - wob, 420), unproj(-160, 1000 - o, 120), 110)
            beam(db, r, io((T - .8 - k * .12) / .9), 1.6 if k == 1 else .9, GOLD if k == 1 else ICE, gain * .5, (T * .38 + k * .4) % 1, 1)
        # the six shots
        for i in (2, 3, 1, 4, 0, 5):
            d = df if i in FRONT else db; p = P[i]; t0 = .18 + .15 * i
            pl = gs(T, HIT2 + .02 + .085 * i, .075) + .55 * gs(T, 3.12 + .085 * i, .09) + (.5 * gs(rep, .085 * i + .4, .09) if rep > -9 else 0)
            s = p(np.array([[80., 60.]]))[0, 2]; Wd = 1.75 * s * (1 + .22 * hit + .2 * flare + .25 * pl)
            G = gain * (1.02 if i in FRONT else (.92 if s > .85 else .8)) + .5 * pl
            c = p(frame); fi = io((T - t0) / .5)
            if fi > 0:
                poly = [(float(a[0]), float(a[1])) for a in c]
                ds.polygon(poly, fill=int(255 * (.76 if i in FRONT else .6) * fi))
                d.polygon(poly, fill=_rgb(GOLD, (.03 + .03 * hit + .09 * pl + .04 * flare) * fi))
            beam(d, c, fi, Wd, GOLD, G, (T * .52 + i * .21) % 1, 1)
            beam(d, p(frame, 34.), io((T - t0 - .12) / .5), Wd * .42, GOLD * .3, G * .8)
            a0 = t0 + .26; n = len(art[i])
            artcol = ICE if i % 2 else GOLD * .5 + np.array([255, 226, 178.]) * .5
            for k, a in enumerate(art[i]): beam(d, p(a, -10.), io((T - a0 - k * .34 / n) / .34), Wd * .92, artcol, G * 1.02, (T * .4 + k * .17 + i * .3) % 1, 2)
            for k, a in enumerate(notes): beam(d, p(a), io((T - a0 - .25 - k * .08) / .3), Wd * .6, ICE, G * .7)
        # arrows from shot to shot
        C = [unproj(a[0], a[1], a[2]) for a in q]
        def W3(i, dx, dy): s = FOC / (FOC + q[i][2]); return np.array([C[i][0] + dx / s, C[i][1] + dy / s, C[i][2]])
        hw = lambda i: q[i][3] / 2; hh = lambda i: q[i][3] * .375
        links = [(0, W3(0, -30, -hh(0) - 26), W3(0, -70, -hh(0) - 150), W3(1, -60, hh(1) + 170), W3(1, -34, hh(1) + 62)),
                 (1, W3(1, -6, -hh(1) - 12), W3(1, -16, -hh(1) - 28), W3(2, -22, hh(2) + 66), W3(2, -14, hh(2) + 46)),
                 (2, W3(2, hw(2) + 16, 44), W3(2, hw(2) + 120, 150), W3(3, -hw(3) - 120, 150), W3(3, -hw(3) - 18, 44)),
                 (3, W3(3, 16, hh(3) + 46), W3(3, 22, hh(3) + 66), W3(4, 14, -hh(4) - 28), W3(4, 6, -hh(4) - 12)),
                 (4, W3(4, 34, hh(4) + 62), W3(4, 60, hh(4) + 170), W3(5, 70, -hh(5) - 150), W3(5, 30, -hh(5) - 28))]
        for i, a, b, c, dd in links:
            p = curve3(cam, a, b, c, dd, 70); fl = io((T - (.62 + .15 * i)) / .36)
            pl = gs(T, HIT2 + .06 + .085 * i, .07) + .5 * gs(T, 3.16 + .085 * i, .08)
            s = (p[0, 2] + p[-1, 2]) / 2; Wd = 1.35 * s * (1 + .5 * pl + .2 * flare)
            sw = clamp((T - (HIT2 + .085 * i)) / .13) if HIT2 - .02 < T < HIT2 + .7 else (T * .7 + i * .3) % 1
            beam(db, p, fl, Wd, ICE, gain * .9 + pl, sw, 1)
            if fl >= .98:
                e, kk = p[-1], p[-9]; an = math.atan2(e[1] - kk[1], e[0] - kk[0]); r = 17 * s
                for z in (-1, 1):
                    db.line([(e[0] - math.cos(an + z * .55) * r, e[1] - math.sin(an + z * .55) * r), (e[0], e[1])], fill=_rgb(ICE, min(1, gain + pl)), width=max(1, int(Wd * 1.9)))
                    db.line([(e[0] - math.cos(an + z * .55) * r, e[1] - math.sin(an + z * .55) * r), (e[0], e[1])], fill=_rgb(CORE, min(1, gain + pl)), width=max(1, int(Wd * .8)))
        # long strands low in front of her
        for k in range(3):
            o = k * 26; fl = io((T - .5 - k * .12) / 1.0); wob = 16 * math.sin(T * 1.3 + k)
            p = curve3(cam, unproj(-180, 1500 + o * 1.2, -420), unproj(260, 1720 + o + wob, -520), unproj(760, 1560 + o * 1.5 - wob, -520), unproj(1260, 1410 - o * 1.1, -300), 110)
            beam(df, p, fl, 2.1 if k == 1 else 1.15, GOLD if k == 1 else ICE, gain * (.85 if k == 1 else .55), (T * .45 + k * .33) % 1, 1)
        rgb2bgr = lambda im: np.asarray(im, np.float32)[..., ::-1]
        bl = .58 + .26 * hit + .85 * flare + .28 * pulse2 + .18 * gs(T, 3.3, .16) + (.15 * gs(rep, .5, .2) if rep > -9 else 0)
        LB = _bloom(rgb2bgr(Lb), .9 * bl * 1.6, 1.35 * bl * 1.6); LF = _bloom(rgb2bgr(Lf), .9 * bl * 1.3, 1.35 * bl * 1.3)
        sh = np.asarray(shade, np.float32)[..., None] / 255
        bg = bg * (1 - sh * dark)
        out = screen(bg, LB * clamp(dark * 1.6))
        # her: graded for the dark, warm spill from the lights, a rim light round her edges
        spill = (SPILL_WARM * (.10 + .26 * on + .18 * hit + .46 * flare + .16 * pulse2))[..., None] * hx('#FFAA5A') + (SPILL_ICE * (.10 + .26 * on + .4 * flare))[..., None] * hx('#A9CDFF')
        person = fr * np.array([.34, .41, .50], np.float32) * (1 + spill / 255 * 1.1) + spill * .10
        person = fr * (1 - dark) + person * dark
        mb = (mk[..., 0] > .5).astype(np.uint8)
        edge = mb - cv2.erode(mb, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19)))
        rim = cv2.GaussianBlur(edge.astype(np.float32), (0, 0), 4.5)[..., None]
        rimk = clamp((.14 + .28 * on + .16 * hit + .5 * flare + .22 * pulse2) * dark, 0, 1)
        person = person + rim * RIMCOL * rimk * 1.15 * SIDE
        out = over(out, np.clip(person, 0, 255), mk * SIDE)
        out = screen(out, LF * clamp(dark * 1.6) * (1 - prot))
        # the headline: a gold halo under clean letters, and an anamorphic streak at the payoff
        col, al, glow, fill = self.headline(T)
        streak = clamp(.2 * hit + .8 * flare + .3 * pulse2 + .2 * gs(T, 3.3, .16))
        if glow.any():
            g1 = cv2.resize(cv2.GaussianBlur(cv2.resize(glow, (W // 6, H // 6), interpolation=cv2.INTER_AREA), (0, 0), 6), (W, H))[..., None]
            g2 = cv2.resize(cv2.GaussianBlur(cv2.resize(glow, (W // 3, H // 3), interpolation=cv2.INTER_AREA), (0, 0), 3.5), (W, H))[..., None]
            halo = g1 * hx('#E07E1C') * (.42 + .4 * streak) * 1.3 + g2 * hx('#FF9A2E') * (.55 + .35 * streak) * 1.1
            out = screen(out, halo)
        if streak > .25: out = screen(out, STREAK * clamp((streak - .25) / .75) * 1.2)
        out = over(out, col, al)
        out = out * (1 - (1 - VIG) * dark)
        return chip(out, self.label, 1760, (255, 236, 206, 255))
