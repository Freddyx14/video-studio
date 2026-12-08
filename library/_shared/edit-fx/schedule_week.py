"""schedule_week: her clips land in a Blotato week calendar and nine platform badges get their checks. Original work.

The room turns into Blotato's dark violet (magenta glow left, violet glow right). A calendar window ("my.blotato.com /
calendar") swings up behind her; nine of her clips fly into the week grid, each with a platform badge. At the payoff the
header turns over from "This week" to "Scheduled with Blotato" with the logo, the badges burst off the cards, swing in a
garland under her chin and snap into a "9 platforms" panel, where each gets a green check; a "Post once. Go everywhere."
pill rises. She is scaled down to the lower left and relit violet with a pink rim.

The clip thumbnails are crops of the input frame itself, so it works on any footage. The platform marks are our own simple
drawings, not the official logo files. The calendar is an illustration in Blotato's look, not a screenshot of the app.
Blotato posts to these nine (and more): Instagram, TikTok, YouTube, X, LinkedIn, Facebook, Threads, Pinterest, Bluesky.

Options: title ("This week"), headline ("Scheduled with"), brand ("Blotato"), pill ("Post once. Go everywhere."),
url ("my.blotato.com / calendar"), label.
Timing: the room turns and the board swings up in the first 0.4 s, clips land 0.15-1.1 s, payoff (header turns, badges
burst, panel) at 1.2 s, checks and the pill by 1.7 s, then a wave of checks, the logo and the light keep moving.
"""
import math, re
from functools import lru_cache
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from element_fx import W, H, xx, yy, hx, over, clamp, chip, paste_tile, scaled
import lighting as _L

OPTS = ('title', 'headline', 'brand', 'pill', 'url')
HERE = Path(__file__).resolve().parent
FILES = HERE.parents[1] / 'themes' / 'fashion' / 'fonts' / 'files'
SANS = str(FILES / 'InterTight-Variable.ttf')                 # Blotato uses Geist; Inter Tight is the closest OFL face bundled here
MONO = str(HERE.parents[1] / 'themes' / 'editorial' / 'fonts' / 'files' / 'DMMono-Medium.ttf')
LOGO = HERE / 'blotato-logo.png'
K = 0.7                                                        # choreography at 1/0.7 speed: payoff at 1.69 * 0.7 = 1.18 s
PINK, VIOLET, ORANGE, CHECK = (255, 45, 146), (177, 59, 255), (255, 122, 61), (23, 178, 106)


# ---------------------------------------------------------------- eases
def p2o(x): x = clamp(x); return 1 - (1 - x) ** 2
def p3o(x): x = clamp(x); return 1 - (1 - x) ** 3
def p2i(x): x = clamp(x); return x * x
def p3i(x): x = clamp(x); return x ** 3
def p2io(x): x = clamp(x); return 2 * x * x if x < .5 else 1 - (-2 * x + 2) ** 2 / 2
def sio(x): x = clamp(x); return -(math.cos(math.pi * x) - 1) / 2
def eout(x): x = clamp(x); return 1 if x >= 1 else 1 - 2 ** (-10 * x)
def bout(x, k=1.70158):
    x = clamp(x); return 1 + (k + 1) * (x - 1) ** 3 + k * (x - 1) ** 2
def elastic(x, p=.5):
    x = clamp(x)
    if x <= 0: return 0.
    if x >= 1: return 1.
    return 2 ** (-10 * x) * math.sin((x - p / 4) * 2 * math.pi / p) + 1
def seg(T, t0, d, ease, a, b): return a + (b - a) * ease((T - t0) / d)


@lru_cache(maxsize=64)
def vfont(path, size, wght):
    f = ImageFont.truetype(path, max(4, int(size)))
    try: f.set_variation_by_axes([wght])
    except Exception: pass
    return f


def spaced(d, xy, txt, fnt, fill, track=0., anchor_center=False):
    """Text with letter spacing (negative = tighter), as CSS letter-spacing."""
    ws = [fnt.getlength(c) for c in txt]; total = sum(ws) + track * max(0, len(txt) - 1)
    x, y = xy
    if anchor_center: x -= total / 2
    for c, w in zip(txt, ws): d.text((x, y), c, font=fnt, fill=fill); x += w + track
    return total


def rgba(c, a=1.): return (int(c[0]), int(c[1]), int(c[2]), int(255 * clamp(a)))


# ---------------------------------------------------------------- platform marks: our own simple drawings in a -50..50 box
def path_pts(d, n=18):
    """M L H V C Z (absolute) -> list of point lists."""
    tok = re.findall(r'[MLHVCZ]|-?\d*\.?\d+', d); out, cur, i, cmd, pos, start = [], [], 0, 'M', (0., 0.), (0., 0.)
    num = lambda k: [float(v) for v in tok[i:i + k]]
    while i < len(tok):
        if tok[i].isalpha():
            cmd = tok[i]; i += 1
            if cmd == 'Z': cur.append(start); pos = start
            continue
        if cmd == 'M':
            x, y = num(2); i += 2
            if len(cur) > 1: out.append(cur)
            cur = [(x, y)]; pos = start = (x, y); cmd = 'L'
        elif cmd == 'L': x, y = num(2); i += 2; cur.append((x, y)); pos = (x, y)
        elif cmd == 'H': x = num(1)[0]; i += 1; pos = (x, pos[1]); cur.append(pos)
        elif cmd == 'V': y = num(1)[0]; i += 1; pos = (pos[0], y); cur.append(pos)
        elif cmd == 'C':
            a = num(6); i += 6; p0 = pos
            for k in range(1, n + 1):
                u = k / n; v = 1 - u
                cur.append((v ** 3 * p0[0] + 3 * v * v * u * a[0] + 3 * v * u * u * a[2] + u ** 3 * a[4], v ** 3 * p0[1] + 3 * v * v * u * a[1] + 3 * v * u * u * a[3] + u ** 3 * a[5]))
            pos = (a[4], a[5])
        else: i += 1
    if len(cur) > 1: out.append(cur)
    return out


S2 = 4                                         # badges are drawn at 4 px per unit (a 400 px tile for the 100 unit box)
def U(p, o=(0, 0)): return [((x + o[0]) * S2 + 50 * S2, (y + o[1]) * S2 + 50 * S2) for x, y in p]


def _stroke(d, pts, col, w):
    w = int(w * S2); d.line(pts, fill=col, width=w, joint='curve')
    for q in (pts[0], pts[-1]): d.ellipse((q[0] - w / 2, q[1] - w / 2, q[0] + w / 2, q[1] + w / 2), fill=col)


def mark(d, name):
    wh = (255, 255, 255, 255)
    if name == 'instagram':
        d.rounded_rectangle(U([(-25, -25), (25, 25)])[0] + U([(25, 25)])[0], radius=15 * S2, outline=wh, width=int(5.6 * S2))
        c = U([(0, 0)])[0]; r = 11.6 * S2; d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), outline=wh, width=int(5.6 * S2))
        c = U([(14.6, -14.6)])[0]; r = 3.5 * S2; d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=wh)
    elif name == 'tiktok':
        for col, o in (((95, 211, 207, 255), (-2.4, -2)), ((238, 74, 99, 255), (2.4, 2)), (wh, (0, 0))):
            c = U([(-8 + o[0], 12 + o[1])])[0]; r = 12 * S2; w = int(8 * S2)
            d.arc((c[0] - r - w / 2, c[1] - r - w / 2, c[0] + r + w / 2, c[1] + r + w / 2), 0, 270, fill=col, width=w)
            for p in path_pts('M4 -27V12M4 -27C5 -16 12 -10 22 -9'): _stroke(d, U(p, o), col, 8)
    elif name == 'youtube':
        d.rounded_rectangle(U([(-30, -21)])[0] + U([(30, 21)])[0], radius=12 * S2, fill=wh)
        d.polygon(U([(-7, -11.5), (13, 0), (-7, 11.5)]), fill=(255, 0, 51, 255))
    elif name == 'x':
        d.line(U([(-25, -25), (-11.5, -25), (25, 25), (11.5, 25), (-25, -25)]), fill=wh, width=int(5 * S2), joint='curve')
        _stroke(d, U([(22, -26), (3.4, -5)]), wh, 5.4); _stroke(d, U([(-4, 5), (-23, 26)]), wh, 5.4)
    elif name == 'linkedin':
        c = U([(-18.5, -20)])[0]; r = 6.2 * S2; d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=wh)
        d.rectangle(U([(-23.6, -9)])[0] + U([(-13.4, 24)])[0], fill=wh)
        for p in path_pts('M-6.5 -9H3.2V-4.4C5 -7.6 9 -10 14 -10C23.5 -10 26.5 -4 26.5 5V24H16.4V7C16.4 2 15.2 -1 11 -1C6 -1 3.6 2 3.6 8V24H-6.5Z'): d.polygon(U(p), fill=wh)
    elif name == 'facebook':
        for p in path_pts('M-5.5 50V9H-17V-6.5H-5.5V-16C-5.5 -28.5 2 -35 13.5 -35C18 -35 21.5 -34.6 23 -34.3V-20.5H15.5C9.5 -20.5 8.5 -17.5 8.5 -13.5V-6.5H22L20 9H8.5V50Z'): d.polygon(U(p), fill=wh)
    elif name == 'threads':
        for p in path_pts('M21 -10C18 -22 10 -27.5 0 -27.5C-15 -27.5 -22 -17 -22 0C-22 17 -15 27.5 0 27.5C12 27.5 21 21 21 12C21 2 11 -3.5 1 -3.5C-6.5 -3.5 -11 0.5 -11 5.5C-11 10.5 -6.5 13.5 -1 13.5C7 13.5 11.5 8 11.5 -1C11.5 -10 7.5 -14.5 0 -14.5C-4.5 -14.5 -8 -13 -10 -10'): _stroke(d, U(p), wh, 5.6)
    elif name == 'pinterest':
        for p in path_pts('M-13.5 6C-20 -3 -19 -25 2 -26C20 -26.5 24 -9 17 3C11 13 0 12 -3 5'): _stroke(d, U(p), wh, 7.6)
        _stroke(d, U([(1.5, -10), (-9, 31)]), wh, 8)
    elif name == 'bluesky':
        for p in path_pts('M0 -5C-4 -13 -15 -25 -24 -28C-30 -30 -31 -25 -30 -18C-29 -9 -28 -2 -18 -1C-13 -0.5 -11 -1 -9 -1.5C-20 0 -27 5 -18 15C-9 25 -3 16 0 7C3 16 9 25 18 15C27 5 20 0 9 -1.5C11 -1 13 -0.5 18 -1C28 -2 29 -9 30 -18C31 -25 30 -30 24 -28C15 -25 4 -13 0 -5Z', 10): d.polygon(U(p), fill=wh)


# name, badge fill, trail colour; in panel order
PLAT = [('instagram', 'ig', (217, 86, 138)), ('tiktok', (17, 17, 17), (233, 220, 255)), ('youtube', (255, 0, 51), (255, 0, 51)),
        ('x', (11, 11, 11), (233, 220, 255)), ('linkedin', (10, 102, 194), (10, 102, 194)), ('facebook', (24, 119, 242), (24, 119, 242)),
        ('threads', (16, 16, 16), (233, 220, 255)), ('pinterest', (230, 0, 35), (230, 0, 35)), ('bluesky', (17, 133, 254), (17, 133, 254))]


@lru_cache(maxsize=16)
def badge(i):
    """A 126 px badge (at 4x: 504 px tile incl. its drop shadow): coloured disc, gloss, the mark, a white ring."""
    n = 126 * S2 // 2 * 2; T_ = Image.new('RGBA', (100 * S2 + 40, 100 * S2 + 40), (0, 0, 0, 0)); c0 = T_.width / 2
    sh = Image.new('L', T_.size, 0); ImageDraw.Draw(sh).ellipse((c0 - 47 * S2, c0 - 47 * S2 + 5 * S2, c0 + 47 * S2, c0 + 47 * S2 + 5 * S2), fill=128)
    T_.paste((2, 0, 14, 255), (0, 0), sh)
    disc = Image.new('L', T_.size, 0); ImageDraw.Draw(disc).ellipse((c0 - 47 * S2, c0 - 47 * S2, c0 + 47 * S2, c0 + 47 * S2), fill=255)
    name, fill, _ = PLAT[i]
    if fill == 'ig':
        g = np.zeros((T_.height, T_.width, 4), np.uint8); u = np.clip(((np.arange(T_.width)[None, :] - (T_.height - np.arange(T_.height)[:, None])) / (2 * T_.width) + .5), 0, 1)
        stops = [(0, (254, 218, 117)), (.33, (250, 126, 30)), (.66, (214, 41, 118)), (1, (150, 47, 191))]
        for ch in range(3): g[..., ch] = np.interp(u, [s for s, _ in stops], [c[ch] for _, c in stops])
        g[..., 3] = 255; T_.paste(Image.fromarray(g, 'RGBA'), (0, 0), disc)
    else: T_.paste(fill + (255,), (0, 0), disc)
    gl = Image.new('RGBA', T_.size, (0, 0, 0, 0)); gd = np.zeros((T_.height, T_.width), np.float32)
    yy_ = (np.arange(T_.height)[:, None] - (c0 - 47 * S2)) / (94 * S2); gd[:] = np.clip(.26 * (1 - yy_ / .5), 0, .26)
    ga = (gd * np.asarray(disc, np.float32)).astype(np.uint8); gl.putalpha(Image.fromarray(ga)); gl2 = Image.new('RGBA', T_.size, (255, 255, 255, 0)); gl2.putalpha(Image.fromarray(ga))
    T_ = Image.alpha_composite(T_, gl2)
    mk = Image.new('RGBA', T_.size, (0, 0, 0, 0)); md = ImageDraw.Draw(mk)
    off = (T_.width - 100 * S2) / 2
    mk2 = Image.new('RGBA', (100 * S2, 100 * S2), (0, 0, 0, 0)); mark(ImageDraw.Draw(mk2), name)
    mk.alpha_composite(mk2, (int(off), int(off)))
    if name == 'facebook':                                         # the f runs off the bottom: keep it inside the disc
        clip_ = Image.new('L', T_.size, 0); ImageDraw.Draw(clip_).ellipse((c0 - 45 * S2, c0 - 45 * S2, c0 + 45 * S2, c0 + 45 * S2), fill=255)
        a = np.minimum(np.asarray(mk.getchannel('A')), np.asarray(clip_)); mk.putalpha(Image.fromarray(a))
    T_ = Image.alpha_composite(T_, mk)
    ImageDraw.Draw(T_).ellipse((c0 - 46.5 * S2 - 2.5 * S2, c0 - 46.5 * S2 - 2.5 * S2, c0 + 46.5 * S2 + 2.5 * S2, c0 + 46.5 * S2 + 2.5 * S2), outline=(255, 255, 255, 255), width=int(5 * S2))
    return T_.resize((round(T_.width * 126 / (100 * S2)), round(T_.height * 126 / (100 * S2))), Image.LANCZOS)


@lru_cache(maxsize=4)
def tick(size=126):
    """The green check (a disc with a white ring and a white tick)."""
    s = 4; n = 100 * s + 8; T_ = Image.new('RGBA', (n, n), (0, 0, 0, 0)); d = ImageDraw.Draw(T_); c = n / 2
    d.ellipse((c - 50 * s, c - 50 * s, c + 50 * s, c + 50 * s), fill=(255, 255, 255, 255))
    d.ellipse((c - 42 * s, c - 42 * s, c + 42 * s, c + 42 * s), fill=CHECK + (255,))
    pts = [(c + x * s, c + y * s) for x, y in ((-20, 1), (-6, 16), (21, -15))]; w = 12 * s
    d.line(pts, fill=(255, 255, 255, 255), width=w, joint='curve')
    for q in (pts[0], pts[-1]): d.ellipse((q[0] - w / 2, q[1] - w / 2, q[0] + w / 2, q[1] + w / 2), fill=(255, 255, 255, 255))
    return T_.resize((size, size), Image.LANCZOS)


# ---------------------------------------------------------------- the board (static parts), in layer coordinates
COLS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
def cx_(c): return 120 + c * 140
def cy_(r): return 706 + r * 216
TIMES = ['9:00 AM', '12:30 PM', '6:00 PM']
CARDS = [(3, 0, .62, 0, 0, 0), (1, 0, .74, 6, 1, 0), (6, 1, .86, 5, 2, 1), (0, 0, .97, 7, 3, 0), (4, 0, 1.08, 1, 0, 0), (5, 2, 1.19, 4, 1, 1), (0, 1, 1.30, 8, 2, 0), (6, 0, 1.41, 2, 3, 1), (4, 1, 1.53, 3, 1, 0)]
HUE = [PINK, VIOLET, ORANGE]; HUEI = [0, 1, 2, 2, 0, 1, 1, 2, 0]


def _vgrad(w, h, stops, angle=None):
    """RGBA gradient image; angle in CSS degrees (180 = top to bottom)."""
    a = math.radians(180 if angle is None else angle); dx, dy = math.sin(a), -math.cos(a)
    X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    L = abs(w * dx) + abs(h * dy); u = np.clip(((X - w / 2) * dx + (Y - h / 2) * dy) / L + .5, 0, 1)
    g = np.zeros((h, w, 4), np.uint8)
    for ch in range(4): g[..., ch] = np.interp(u, [s for s, _ in stops], [(c + (255,))[ch] if len(c) == 3 else c[ch] for _, c in stops])
    return Image.fromarray(g, 'RGBA')


def _rr(w, h, r):
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), radius=r, fill=255); return m


@lru_cache(maxsize=4)
def board_static(url):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    # cast shadow under the window
    sh = Image.new('L', (W, H), 0); ImageDraw.Draw(sh).rounded_rectangle((10, 150, 1080, 1340), radius=80, fill=int(255 * .78))
    sh = Image.fromarray(cv2.GaussianBlur(np.asarray(sh), (0, 0), 50)); im.paste((4, 1, 14, 255), (0, 0), sh)
    # thickness: a darker slab just below
    th = _rr(1016, 1158, 44); im.paste((40, 18, 64, 255), (32, 104 + 14), th); im.paste((6, 2, 15, 255), (32, 104 + 20), th)
    # the window face
    face = _vgrad(1016, 1158, [(0, (29, 18, 56)), (.45, (21, 12, 44)), (1, (14, 7, 34))], 168)
    tint = np.asarray(face).astype(np.float32); X, Y = np.meshgrid(np.arange(1016, dtype=np.float32), np.arange(1158, dtype=np.float32))
    tint[..., :3] += (np.clip(1 - np.sqrt((X / 700) ** 2 + (Y / 520) ** 2), 0, 1) * .16)[..., None] * np.array(PINK, np.float32)
    tint[..., :3] += (np.clip(1 - np.sqrt(((X - 1016) / 760) ** 2 + ((Y - 463) / 620) ** 2), 0, 1) * .18)[..., None] * np.array(VIOLET, np.float32)
    face = Image.fromarray(np.clip(tint, 0, 255).astype(np.uint8), 'RGBA'); face.putalpha(_rr(1016, 1158, 44))
    im.alpha_composite(face, (32, 104))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((32, 104, 1047, 1261), radius=44, outline=(236, 72, 153, 107), width=3)
    d.line((76, 107, 1003, 107), fill=(255, 190, 232, 87), width=3)
    d.line((60, 192, 1020, 192), fill=(236, 72, 153, 66), width=2)
    for x, c in ((85, (255, 95, 87)), (125, (254, 188, 46)), (165, (40, 200, 64))): d.ellipse((x - 13, 136, x + 13, 162), fill=c + (255,))
    d.rounded_rectangle((208, 120, 872, 176), radius=16, fill=(9, 4, 22, 255))
    f = vfont(MONO, 31, 500); w = d.textlength(url, font=f); d.text((540 - w / 2, 131), url, font=f, fill=(192, 180, 220, 255))
    # the recess the header sits in
    d.rounded_rectangle((54, 204, 1025, 531), radius=30, fill=(8, 3, 20, 255))
    # days and slots
    fd = vfont(MONO, 38, 600); ft = vfont(MONO, 21, 500)
    for c, day in enumerate(COLS):
        w = d.textlength(day, font=fd); d.text((cx_(c) - w / 2, 548), day, font=fd, fill=(220, 207, 245, 255))
    for r in range(3):
        for c in range(7):
            x0, y0 = cx_(c) - 63, cy_(r) - 102
            d.rounded_rectangle((x0, y0, x0 + 125, y0 + 203), radius=22, fill=(52, 38, 96, 158), outline=(236, 72, 153, 51), width=2)
            tt = TIMES[(r + c) % 3]; w = d.textlength(tt, font=ft); d.text((cx_(c) - w / 2, y0 + 204 - 12 - 24), tt, font=ft, fill=(141, 128, 182, 255))
    return im


@lru_cache(maxsize=2)
def halo_img():
    g = _vgrad(1044, 1186, [(0, PINK), (.6, VIOLET), (1, (106, 53, 255))], 115); g.putalpha(_rr(1044, 1186, 60))
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); im.alpha_composite(g, (18, 90))
    a = np.asarray(im).astype(np.float32); a = cv2.GaussianBlur(a, (0, 0), 34)
    return a                                                       # float RGBA, straight colour blurred with its alpha


@lru_cache(maxsize=8)
def header_sides(title, headline, brand):
    A_ = _vgrad(972, 328, [(0, (51, 33, 95)), (1, (33, 20, 63))], 172); A_.putalpha(_rr(972, 328, 30))
    d = ImageDraw.Draw(A_); d.rounded_rectangle((0, 0, 971, 327), radius=30, outline=(177, 59, 255, 107), width=3)
    f = vfont(SANS, 200, 700); tw = sum(f.getlength(c) for c in title) - 11 * max(0, len(title) - 1)
    if tw > 880: f = vfont(SANS, 200 * 880 / tw, 700)
    bb = f.getbbox('Th'); spaced(d, (44, 164 - (bb[1] + bb[3]) / 2), title, f, (251, 247, 255, 255), -.055 * f.size)
    B_ = _vgrad(972, 328, [(0, PINK), (.34, (240, 47, 166)), (1, VIOLET)], 118); B_.putalpha(_rr(972, 328, 30))
    d = ImageDraw.Draw(B_); d.line((30, 2, 942, 2), fill=(255, 225, 245, 140), width=4)
    f1 = vfont(SANS, 78, 700); f2 = vfont(SANS, 173, 800)
    w2 = f2.getlength(brand) - .055 * 173 * max(0, len(brand) - 1)
    if w2 > 590: f2 = vfont(SANS, 173 * 590 / w2, 800)
    w1 = f1.getlength(headline)
    if w1 > 590: f1 = vfont(SANS, 78 * 590 / w1, 700)
    sh = Image.new('RGBA', B_.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
    spaced(sd, (353, 108 + 5), brand, f2, (96, 4, 104, 92), -.055 * f2.size)
    sh = Image.fromarray(cv2.GaussianBlur(np.asarray(sh), (0, 0), 3)); B_.alpha_composite(sh)
    spaced(d, (362, 40), headline, f1, (255, 255, 255, 255), -.035 * f1.size)
    spaced(d, (353, 108), brand, f2, (255, 255, 255, 255), -.055 * f2.size)
    return A_, B_


@lru_cache(maxsize=2)
def logo_img(w=322):
    im = Image.open(LOGO).convert('RGBA'); h = round(im.height * w / im.width); return im.resize((w, h), Image.LANCZOS)


@lru_cache(maxsize=4)
def panel_img():
    P_ = _vgrad(452, 566, [(0, (53, 35, 95)), (.5, (35, 22, 74)), (1, (25, 15, 54))], 165); P_.putalpha(_rr(452, 566, 40))
    d = ImageDraw.Draw(P_)
    d.rounded_rectangle((1, 1, 450, 564), radius=40, outline=(255, 86, 168, 158), width=4)
    d.line((40, 4, 412, 4), fill=(255, 214, 240, 77), width=5)
    for i in range(9):
        x, y = 226 + (i % 3 - 1) * 142, 188 + (i // 3) * 142
        d.ellipse((x - 62, y - 62, x + 62, y + 62), fill=(9, 4, 24, 184), outline=(177, 59, 255, 92), width=2)
    pad = 80; G_ = Image.new('RGBA', (452 + 2 * pad, 566 + 2 * pad), (0, 0, 0, 0))
    gl = Image.new('L', G_.size, 0); ImageDraw.Draw(gl).rounded_rectangle((pad, pad, pad + 451, pad + 565), radius=40, fill=int(255 * .42))
    gl = Image.fromarray(cv2.GaussianBlur(np.asarray(gl), (0, 0), 30)); G_.paste((224, 44, 190, 255), (0, 0), gl)
    sh = Image.new('L', G_.size, 0); ImageDraw.Draw(sh).rounded_rectangle((pad, pad + 40, pad + 451, pad + 565 + 40), radius=40, fill=int(255 * .7))
    sh = Image.fromarray(cv2.GaussianBlur(np.asarray(sh), (0, 0), 30)); G_.paste((2, 0, 12, 255), (0, 0), sh)
    G_.alpha_composite(P_, (pad, pad)); return G_


def count_img(count, label, s=1.):
    fb = vfont(SANS, 100 * s, 800); fl = vfont(SANS, 69 * s, 700)
    wb, wl = fb.getlength(count), fl.getlength(label) - .05 * 69 * s * max(0, len(label) - 1)
    im = Image.new('RGBA', (int(wb + wl + 14 * s + 40), int(130 * s)), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    gl = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(gl).text((20, 0), count, font=fb, fill=(255, 45, 146, 200))
    gl = Image.fromarray(cv2.GaussianBlur(np.asarray(gl), (0, 0), 10 * s)); im.alpha_composite(gl)
    d.text((20, 0), count, font=fb, fill=(255, 90, 169, 255))
    bl, bc = fl.getbbox('p'), fb.getbbox('9')
    spaced(d, (20 + wb + 14 * s, bc[3] - (fl.getbbox('l')[3]) + 2 * s), label, fl, (251, 247, 255, 255), -.05 * fl.size)
    return im


@lru_cache(maxsize=4)
def pill_img(text):
    P_ = _vgrad(924, 118, [(0, PINK), (.46, (214, 52, 200)), (1, VIOLET)], 118); P_.putalpha(_rr(924, 118, 34))
    d = ImageDraw.Draw(P_); d.line((30, 2, 894, 2), fill=(255, 228, 246, 150), width=4)
    f = vfont(SANS, 61, 700); w = f.getlength(text) - .045 * 61 * max(0, len(text) - 1)
    if w > 770: f = vfont(SANS, 61 * 770 / w, 700)
    bb = f.getbbox('Pg'); spaced(d, (118, 59 - (bb[1] + bb[3]) / 2), text, f, (255, 255, 255, 255), -.045 * f.size)
    pad = 70; G_ = Image.new('RGBA', (924 + 2 * pad, 118 + 2 * pad), (0, 0, 0, 0))
    gl = Image.new('L', G_.size, 0); ImageDraw.Draw(gl).rounded_rectangle((pad, pad, pad + 923, pad + 117), radius=34, fill=int(255 * .55))
    gl = Image.fromarray(cv2.GaussianBlur(np.asarray(gl), (0, 0), 26)); G_.paste((255, 45, 146, 255), (0, 0), gl)
    sh = Image.new('L', G_.size, 0); ImageDraw.Draw(sh).rounded_rectangle((pad, pad + 26, pad + 923, pad + 117 + 26), radius=34, fill=int(255 * .65))
    sh = Image.fromarray(cv2.GaussianBlur(np.asarray(sh), (0, 0), 22)); G_.paste((2, 0, 12, 255), (0, 0), sh)
    G_.alpha_composite(P_, (pad, pad)); return G_


def _rad(cx, cy, rx, ry, k=1.): return np.clip(1 - np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2) / k, 0, 1)[..., None]
# Blotato's page: near-black violet, a magenta glow on the left and a violet one on the right
ROOM = (hx('#0e0620') * .93 + _rad(-43, 499, 900, 1050) * hx('#d61c70') * .62 + _rad(1145, 883, 950, 1150) * hx('#7e2ce2') * .62).astype(np.float32)
GLOW = ((_rad(259, 346, 560, 520, .72) * hx('#ff2d92') * .8 + _rad(886, 461, 600, 560, .72) * hx('#b13bff') * .85) * .55).astype(np.float32)
TINT = ((hx('#ff2d92') * (1 - xx / W)[..., None] * .20 + hx('#9646ff') * (xx / W)[..., None] * .22 - 25) * .35).astype(np.float32)
FLASH = (hx('#ffe2f6') * _rad(540, 461, 900, 800, .78) ** 2 * .9).astype(np.float32)
EDGE = (np.clip(xx / 70, 0, 1) * np.clip((W - xx) / 70, 0, 1) * np.clip((H - yy) / 260, 0, 1)).astype(np.float32)


# ---------------------------------------------------------------- the badges' garland (pure function of time)
OX, OY, RX, RY = 540, 905, 408, 640
ARC = [40, 51, 62, 84, 95, 73, 128, 117, 106]            # a garland that hangs below her chin
def DEST(i): return (762 + (i % 3 - 1) * 142, 994 + (i // 3) * 142)
STAMP = {}
for _c, _r, _t, _p, _k, _f in CARDS: STAMP[_p] = (cx_(_c) - 61 + 101, cy_(_r) - 100 + 181)
def _pol(pt, near):
    X, Y = (pt[0] - OX) / RX, (pt[1] - OY) / RY; a = math.degrees(math.atan2(Y, X))
    if near > 120 and a < 0: a += 360
    return a, math.hypot(X, Y)
G = [dict(s=_pol(STAMP[i], ARC[i]), d=_pol(DEST(i), 0), t=1.69 + [0, .01, .02, .03, .02, .03, 0, .01, .02][i], b=1.91 + [0, .02, .04, .06, .10, .08, .16, .14, .12][i]) for i in range(9)]
FLY, SNAP = .22, .26
def bpos(i, T, drop=0.):
    g = G[i]; u = p3o((T - g['t']) / FLY); drift = 4 * clamp((T - g['t']) / .4)
    a = g['s'][0] + (ARC[i] - g['s'][0]) * u + drift * u; r = g['s'][1] + (1 - g['s'][1]) * u + .10 * math.sin(math.pi * u)
    v = clamp((T - g['b']) / SNAP)
    w = p2io(v) if v > 0 else 0.
    if v > 0: a += (g['d'][0] - a) * w; r += (g['d'][1] - r) * w ** 3
    return OX + RX * r * math.cos(math.radians(a)), OY + RY * r * math.sin(math.radians(a)) + drop * u * (1 - w)


# ---------------------------------------------------------------- camera: the board swings up on a hinge, a slow yaw, a kick at the payoff
def _rotx(p, o, a):
    c, s = math.cos(a), math.sin(a); y, z = p[1] - o[1], p[2] - o[2]
    return np.array([p[0], o[1] + y * c - z * s, o[2] + y * s + z * c])
def _roty(p, o, a):
    c, s = math.cos(a), math.sin(a); x, z = p[0] - o[0], p[2] - o[2]
    return np.array([o[0] + x * c + z * s, p[1], o[2] - x * s + z * c])


def homography(T, extra_z=0.):
    hp = clamp((T - .06) / .52); hb = bout(hp, 1.25)
    ang, ty, tz = math.radians(84 * (1 - hb)), 760 * (1 - hb), -500 * (1 - hb)
    kz = 0.
    if T >= 1.68: kz = -70 * p2o((T - 1.68) / .10) if T < 1.78 else -70 * (1 - elastic((T - 1.78) / .55, .55))
    kr = math.radians(-3.5) * (kz / -70)
    sw = math.sin(T * .55 - .9)                                       # slow camera swing, keeps going
    ry, rx, cxs = math.radians(-3 + 8 * sw), math.radians(2.5 - 1 * sw), 2 + 8 * sw
    src = np.float32([[0, 0], [W, 0], [W, H], [0, H]]); dst = []
    for x, y in src:
        p = np.array([x, y, 0.])
        p = _rotx(p, (540, 720, 0), kr); p[2] += kz + extra_z
        p = _rotx(p, (540, 1262, 0), ang); p += [0, ty, tz]
        p = _roty(p, (540, 800, 0), ry); p = _rotx(p, (540, 800, 0), rx); p[0] += cxs
        s = 2300 / (2300 - p[2]); dst.append([540 + (p[0] - 540) * s, 820 + (p[1] - 820) * s])
    return cv2.getPerspectiveTransform(src, np.float32(dst))


def warp_layer(im, Hm):
    a = np.asarray(im).astype(np.float32); al = a[..., 3:] / 255; pm = np.concatenate([a[..., :3][..., ::-1] * al, al], -1)
    wv = cv2.warpPerspective(pm, Hm, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    return wv[..., :3], wv[..., 3:]


def put(canvas, tile, cx, cy, s=1., rot=0., sx=1., sy=1., alpha=1.):
    """Paste a PIL RGBA tile centred at (cx, cy), scaled (s, sx, sy), rotated (degrees, clockwise) and faded."""
    if alpha <= 0.003 or s * min(sx, sy) <= .01: return
    w, h = max(2, int(tile.width * s * sx)), max(2, int(tile.height * s * sy))
    t = tile.resize((w, h), Image.BICUBIC) if (w, h) != tile.size else tile
    if abs(rot) > .05: t = t.rotate(-rot, expand=True, resample=Image.BICUBIC)
    if alpha < .997: t = t.copy(); t.putalpha(t.getchannel('A').point(lambda v: int(v * alpha)))
    canvas.alpha_composite(t, (int(cx - t.width / 2), int(cy - t.height / 2))) if (0 <= int(cx - t.width / 2) and 0 <= int(cy - t.height / 2) and int(cx - t.width / 2) + t.width <= canvas.width and int(cy - t.height / 2) + t.height <= canvas.height) else _paste_clip(canvas, t, int(cx - t.width / 2), int(cy - t.height / 2))


def _paste_clip(canvas, t, x, y):
    x0, y0 = max(0, x), max(0, y); x1, y1 = min(canvas.width, x + t.width), min(canvas.height, y + t.height)
    if x1 <= x0 or y1 <= y0: return
    canvas.alpha_composite(t.crop((x0 - x, y0 - y, x1 - x, y1 - y)), (x0, y0))


class Effect:
    def __init__(self, label='', title='This week', headline='Scheduled with', brand='Blotato', pill='Post once. Go everywhere.', url='my.blotato.com / calendar'):
        self.label, self.title, self.headline, self.brand, self.pill, self.url = label, str(title), str(headline), str(brand), str(pill), str(url)

    # ------------------------------------------------ her clips: four crops of this frame
    @staticmethod
    def stills(f, face):
        fx, fy, fw, fh = face; X, Y, FW, FH = fx * W, fy * H, fw * W, fh * H; out = []
        for zoom, dx, dy in ((2.4, 0, .1), (3.6, -.25, .55), (1.9, .1, -.05), (3.0, .3, .35)):
            h = min(H, FH * zoom); w = h * 108 / 186
            if w > W: w = W; h = w * 186 / 108
            x0 = clamp(X + dx * FW - w / 2, 0, W - w); y0 = clamp(Y + dy * FH - h / 2, 0, H - h)
            crop = f[int(y0):int(y0 + h), int(x0):int(x0 + w)]
            out.append(cv2.resize(crop, (108, 186), interpolation=cv2.INTER_AREA))
        return out

    @staticmethod
    def card(still, col, stamp=None, ok=None):
        """A clip card: photo in a coloured frame with a glow; the platform stamp and the check at its foot."""
        pad = 46; T_ = Image.new('RGBA', (122 + 2 * pad, 200 + 2 * pad), (0, 0, 0, 0))
        gl = Image.new('L', T_.size, 0); ImageDraw.Draw(gl).rounded_rectangle((pad, pad, pad + 121, pad + 199), radius=20, fill=int(255 * .62))
        gl = Image.fromarray(cv2.GaussianBlur(np.asarray(gl), (0, 0), 13)); T_.paste(col + (255,), (0, 0), gl)
        sh = Image.new('L', T_.size, 0); ImageDraw.Draw(sh).rounded_rectangle((pad, pad + 12, pad + 121, pad + 211), radius=20, fill=int(255 * .55))
        sh = Image.fromarray(cv2.GaussianBlur(np.asarray(sh), (0, 0), 10)); T_.paste((3, 0, 14, 255), (0, 0), sh)
        ph = np.asarray(still)[..., ::-1].astype(np.float32)
        g = np.clip((np.arange(186, dtype=np.float32)[:, None] / 186 - .48) / .52, 0, 1)[..., None] * .82
        ph = ph * (1 - g) + np.array(col, np.float32) * g
        card = Image.new('RGBA', (122, 200), col + (255,)); card.paste(Image.fromarray(np.clip(ph, 0, 255).astype(np.uint8), 'RGB'), (7, 7))
        card.putalpha(_rr(122, 200, 20)); T_.alpha_composite(card, (pad, pad))
        if stamp is not None and stamp[1] > .01: put(T_, badge(stamp[0]), pad + 101, pad + 181, stamp[1] * 62 / 126, stamp[2])
        if ok is not None and ok > .01: put(T_, tick(), pad + 101, pad + 181, ok * 62 / 126 * 1.0)
        return T_

    def __call__(self, f, m, M2, t, dur):
        T = t / K
        face = _L._face(np.clip(f, 0, 255).astype(np.uint8), -11)
        fl = math.exp(-(T - 1.68) * 3.6) if T > 1.68 else 0.
        # ------------------------------------------------ the room turns into Blotato's
        # the room without her (a soft clean plate)
        small = cv2.resize(f * (1 - M2)[..., None], (W // 8, H // 8), interpolation=cv2.INTER_AREA); sw_ = cv2.resize(1 - M2, (W // 8, H // 8), interpolation=cv2.INTER_AREA)
        plate = cv2.GaussianBlur(small, (0, 0), 6) / (cv2.GaussianBlur(sw_, (0, 0), 6)[..., None] + 1e-3)
        plate = cv2.resize(plate, (W, H), interpolation=cv2.INTER_LINEAR)
        ps = 1 + .06 * sio(clamp((T - .12) / 3.58))
        plate = cv2.warpAffine(plate, np.float32([[ps, 0, 540 - 540 * ps - 20], [0, ps, 900 - 900 * ps + 20]]), (W, H), borderMode=cv2.BORDER_REFLECT_101)
        pin = clamp((T) / .14); bg = f * (1 - pin) + plate * pin
        dim = p2o((T - .08) / .5)
        bg = bg * (1 - dim) + (bg * .08 + ROOM) * dim
        glow_k = clamp(seg(T, .3, .4, p2o, 0, .30)) if T < 1.68 else (.30 + (.95 - .30) * p2o((T - 1.68) / .12) if T < 1.82 else .95 + (.5 - .95) * p2o((T - 1.82) / 1.2))
        glow_k += .06 * math.sin(T * 1.3) * (T > 3)
        bg = bg + GLOW * glow_k
        # ------------------------------------------------ the board
        Hb = homography(T)
        layer = board_static(self.url).copy()
        stl = self.stills(np.clip(f, 0, 255).astype(np.uint8), face)
        # header: turns over at the payoff (lift, flip, settle)
        Aside, Bside = header_sides(self.title, self.headline, self.brand)
        ang = 0. if T < 1.48 else (seg(T, 1.48, .34, p2io, 0, -194) if T < 1.82 else seg(T, 1.82, .30, lambda x: bout(x, 3), -194, -180))
        lz = 16 if T < 1.50 else (seg(T, 1.50, .17, p2o, 16, 150) if T < 1.72 else seg(T, 1.72, .16, p3i, 150, 26))
        ls = 2300 / (2300 - lz); cs = math.cos(math.radians(ang))
        if cs >= 0: put(layer, Aside, 540, 368, ls, 0, 1, max(.02, cs))
        else:
            side = Bside.copy()
            if T > 1.68:                                                   # the logo pops in, then nods now and then
                lp = bout((T - 1.68) / .5, 2.2); nod = math.sin(max(0, T - 2.34) * math.pi / .22) * -4 if T < 3.22 else -2 * math.sin(T * 2.2)
                put(side, logo_img(), 14 + 161, 22 + 6 + logo_img().height / 2, .5 + .5 * lp, (-16 * (1 - lp)) + nod)
            sp = ((T - 2.72) % 2.6) / .85 if T > 2.72 else -1
            if 0 <= sp <= 1:                                               # a sheen across the brand side
                sh = np.zeros((328, 972), np.float32); x0 = -420 + 1700 * p2io(sp)
                X = np.arange(972, dtype=np.float32)[None, :] + 0 * np.arange(328)[:, None]; X = X - (np.arange(328, dtype=np.float32)[:, None] - 164) * math.tan(math.radians(18))
                sh = np.clip(1 - np.abs(X - (x0 + 150)) / 150, 0, 1) * .5
                a = np.asarray(side).astype(np.float32); a[..., :3] = a[..., :3] + (255 - a[..., :3]) * sh[..., None] * (a[..., 3:] / 255)
                side = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
            put(layer, side, 540, 368, ls, 0, 1, max(.02, -cs))
        # cards fly in and land; a ring flashes on each slot
        front = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dl = ImageDraw.Draw(layer)
        for i, (col, row, tt, p, k, fr_) in enumerate(CARDS):
            X, Y = cx_(col), cy_(row); hue = HUE[HUEI[i]]; T0 = tt - .42
            if T < T0: continue
            rq = clamp((T - tt - .03) / .34)
            if tt <= T < tt + .37:
                rs = 1 + .32 * p3o(rq); a_ = 1 - rq
                dl.rounded_rectangle((X - 63 * rs, Y - 102 * rs, X + 63 * rs, Y + 102 * rs), radius=22, outline=hue + (int(255 * a_),), width=8)
            stamp = None if T >= 1.69 else (p, bout((T - tt - .03) / .24, 2.4), -40 * (1 - clamp((T - tt - .03) / .24)))
            okv = None if (row and col > 3) else .86 * bout((T - 1.92 - i * .03) / .26, 2)
            if T > 2.46 and okv: okv *= 1 + .14 * math.sin(math.pi * clamp(((T - 2.46 - (col + row) * .055) % 1.9) / .34))
            tile = self.card(stl[k], hue, stamp, okv)
            if T < tt:                                                     # in flight
                side = 1 if col > 3 else -1; u = (T - T0) / .42
                hxo, hyo = (590 if fr_ else 400) - X, (1620 if fr_ else 1380) - Y
                x = X + hxo * (1 - (p2o(u) if fr_ else sio(u)))
                ub = (T - T0) / .32
                y = Y + (hyo + (-46 - hyo) * p2o(ub) if T < tt - .10 else -46 * (1 - p2i((T - tt + .10) / .10)))
                if T < tt - .10: z, s, rot, ry = seg(T, T0, .32, p2o, 60, 330), seg(T, T0, .32, p2o, .35, 1.25), seg(T, T0, .32, p2o, side * -34, side * 7), seg(T, T0, .32, p2o, side * 50, side * -14)
                else: q_ = (T - tt + .10) / .10; z, s, rot, ry = seg(T, tt - .10, .10, p3i, 330, 8), seg(T, tt - .10, .10, p3i, 1.25, 1), seg(T, tt - .10, .10, p3i, side * 7, 0), seg(T, tt - .10, .10, p3i, side * -14, 0)
                s *= 2300 / (2300 - z)
                put(front if fr_ else layer, tile, x, y, s, rot, max(.1, math.cos(math.radians(ry))), 1, clamp((T - T0) / .05))
            else:
                q_ = clamp((T - tt) / .3); sx = 1.07 + (1 - 1.07) * elastic(q_, .5); sy = .94 + (1 - .94) * elastic(q_, .5)
                if i % 2 == 0 and T < tt + .11: sx *= 1 - .006 * (1 - p2o((T - tt) / .11)); sy = sy
                put(layer, tile, X, Y, 1, 0, sx, sy)
        # halo behind the window
        hk = seg(T, .3, .6, p2o, .10, .42) if T < 1.68 else (seg(T, 1.68, .1, p2o, .42, .95) if T < 1.8 else seg(T, 1.8, 1.1, p2o, .95, .55))
        hk += .05 * math.sin(T * 1.7) * (T > 3)
        ha = halo_img(); hal = Image.fromarray(np.clip(np.concatenate([ha[..., :3], ha[..., 3:] * hk], -1), 0, 255).astype(np.uint8), 'RGBA')
        board = Image.alpha_composite(hal, layer)
        bc, ba = warp_layer(board, Hb)
        out = bg * (1 - ba) + bc
        # ------------------------------------------------ her: smaller, lower left, relit violet with a pink rim
        fx, fy, fw, fh = face
        PS = clamp(300 / max(1, fw * W), .5, .8); mv = p2io((T - .1) / .62)
        PS2 = PS * (1 + .035 * sio(clamp((T - .72) / 2.98)) + .01 * math.sin(T * .9) * (T > 3.7))
        fyt = min(1160, max(1105, 1640 - (H - fy * H) * PS))              # close-ups sit a little lower so less of the body ends in view
        tx, ty = 320 - fx * W * PS2, fyt - fy * H * PS2 + 14 * sio(clamp((T - .72) / 2.98))
        S_, TX, TY = 1 + (PS2 - 1) * mv, tx * mv, ty * mv
        Mx = np.float32([[S_, 0, TX], [0, S_, TY]])
        pf = cv2.warpAffine(f, Mx, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
        praw = cv2.warpAffine(M2, Mx, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        fade = cv2.warpAffine(EDGE, Mx, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)   # fade at the clip's own edges
        pm = praw * fade
        # soft shadow of her head and shoulders on the board
        shd = cv2.resize(cv2.GaussianBlur(cv2.resize(pm, (W // 4, H // 4), interpolation=cv2.INTER_AREA), (0, 0), 12), (W, H))
        shd = np.roll(np.roll(shd, 26, 0), 14, 1)[..., None] * .62 * clamp((T - .35) / .3)
        out = out * (1 - shd * np.clip(ba * 1.2, 0, 1))
        q = p2io((T - .08) / .5)
        r_, g_, b_ = pf[..., 2], pf[..., 1], pf[..., 0]
        R = r_ * 1.03 + g_ * .03 + b_ * .02 - .030 * 255; Gc = r_ * .04 + g_ * .82 + b_ * .03 - .030 * 255; Bc = r_ * .06 + g_ * .05 + b_ * .95 - .014 * 255
        graded = pf * (1 - q) + np.stack([Bc, Gc, R], -1) * q
        mb = np.clip(cv2.GaussianBlur(praw, (0, 0), 6) * 3.2 - 2.15, 0, 1)
        def rimband(dx, dy):
            o = cv2.GaussianBlur(np.roll(np.roll(mb, dy, 0), dx, 1), (0, 0), 11); return np.clip(mb - o, 0, 1)[..., None]
        e1, e2 = rimband(20, 9) * fade[..., None], rimband(-20, 9) * fade[..., None]
        k1, k3 = .95 * q * (1 + fl * .8), .34 * q * (1 + fl)
        pinkc, vioc = hx('#ff3f9f'), hx('#a35bff')
        graded = graded + graded * (pinkc / 255) * e1 * k1 + pinkc * e1 * k3
        graded = graded + graded * (vioc / 255) * e2 * (.85 * q * (1 + fl * .8)) + vioc * e2 * (.30 * q * (1 + fl))
        out = over(out, np.clip(graded, 0, 255), pm[..., None])
        # ------------------------------------------------ the panel, the badges and the front cards
        if T >= 1.74:
            pq = clamp((T - 1.74) / .38); ps_ = .35 + .65 * bout(pq, 1.3); ry = -30 * (1 - bout(pq, 1.3)); rot = 6 * (1 - bout(pq, 1.3))
            put(front, panel_img(), 536 + 226, 806 + 283, ps_ * 2300 / 2240, rot, max(.1, math.cos(math.radians(ry))))
            cq = bout((T - 1.82) / .4, 2); cimg = count_img('9', 'platforms', 1)
            put(front, cimg, 762, 806 + 20 + 46 + 6, (.8 + .2 * cq) * ps_, rot, max(.1, math.cos(math.radians(ry))))
        if T >= 1.69:
            drop = max(0., fyt + fh * H * PS / 2 + 50 - 1316)          # the garland hangs below her chin, whatever the framing
            fd = ImageDraw.Draw(front)
            for i in range(9):
                g = G[i]; qx, qy = bpos(i, T, drop); u = clamp((T - g['t']) / FLY); v = clamp((T - g['b']) / SNAP)
                s = (.5 + .5 * p3o(u)) * (1 + .26 * p3o(u) * (1 - v ** 3)); land = g['b'] + SNAP
                if v >= 1: w_ = T - land; s = 1 - .17 * math.exp(-w_ * 13) * math.cos(w_ * 34)
                c, r = i % 3, i // 3; rt = 2.46 + (c + r) * .055
                wv = clamp((T - rt) / .34) if T < rt + .4 else clamp((((T - rt) % 1.9)) / .34)
                s *= 1 + .14 * math.sin(math.pi * wv)
                rot = math.sin(math.pi * p3o(u)) * (30 if i > 5 else -30)
                if v < 1:                                                  # comet trail
                    pts = [bpos(i, T - .105 * (1 - n / 8), drop) for n in range(9)]
                    L_ = sum(math.hypot(pts[n][0] - pts[n - 1][0], pts[n][1] - pts[n - 1][1]) for n in range(1, 9))
                    if L_ > 26:
                        tc = PLAT[i][2]; al = clamp((L_ - 26) / 90)
                        for n in range(1, 9):
                            wdt = 47 * s * (n / 8) ** .9
                            fd.line([pts[n - 1], pts[n]], fill=tc + (int(150 * al * (n / 8) ** 1.5),), width=max(1, int(wdt)))
                if 0 < wv < 1:
                    rr = 62 + 30 * p2o(wv)
                    fd.ellipse((qx - rr, qy - rr, qx + rr, qy + rr), outline=CHECK + (int(230 * (1 - wv)),), width=max(1, int(10 * (1 - wv) + 1)))
                put(front, badge(i), qx, qy, s, rot)
                kq = clamp((T - land - .05) / .24)
                if kq > 0: put(front, tick(), qx + 47 * s, qy + 45 * s, (bout(kq, 1.70158) * (1 + .3 * math.sin(math.pi * wv))) * 56 / 126)
        fc, fa = warp_layer(front, homography(T, 0.))
        # badges that cross her face on their way pass behind her head
        prot = np.zeros((H // 4, W // 4), np.float32)
        cv2.ellipse(prot, (int((fx * W * S_ + TX) / 4), int((fy * H * S_ + TY) / 4)), (max(2, int(fw * W * S_ * .66 / 4)), max(2, int(fh * H * S_ * .62 / 4))), 0, 0, 360, 1, -1)
        prot = cv2.resize(cv2.GaussianBlur(prot, (0, 0), 4), (W, H))[..., None]
        fc, fa = fc * (1 - prot), fa * (1 - prot)
        out = out * (1 - fa) + fc
        # ------------------------------------------------ the pill
        if T >= 2.28:
            pq = bout((T - 2.28) / .42, 1.5); y = 1467 + 800 * (1 - pq); px = 510 + 10 * sio(clamp((T - 2.5) / 1.2)) + (6 * math.sin(T * 1.6) if T > 3.7 else 0)
            pl = pill_img(self.pill).copy()
            cq = bout((T - 2.50) / .34, 2.2)
            if cq > 0: put(pl, tick(), 70 + 62, 70 + 59, cq * 76 / 126, -90 * (1 - clamp((T - 2.5) / .34)))
            pc = np.zeros((H, W, 4), np.float32); canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            put(canvas, pl, px, y, .82 + .18 * pq, -7 * (1 - pq))
            a = np.asarray(canvas).astype(np.float32); al = a[..., 3:] / 255
            out = out * (1 - al) + a[..., :3][..., ::-1] * al
        # ------------------------------------------------ the payoff punch, grade and flash
        sc = 1. if T < 1.46 else (seg(T, 1.46, .22, p2i, 1, 1.012) if T < 1.70 else seg(T, 1.70, .6, eout, 1.075, 1))
        if abs(sc - 1) > 1e-4: out = cv2.warpAffine(out, np.float32([[sc, 0, 540 - 540 * sc], [0, sc, 900 - 900 * sc]]), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
        out = out + TINT * q
        fk = (seg(T, 1.67, .06, lambda x: clamp(x), 0, .55) if T < 1.73 else seg(T, 1.73, .34, p2o, .55, 0)) if T >= 1.67 else 0
        if fk > 0:
            out = out + FLASH * fk
        return chip(np.clip(out, 0, 255), self.label, 1760, (251, 247, 255, 255))
