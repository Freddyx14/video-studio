#!/usr/bin/env python3
"""Assemble the effects-showcase footage: one picture track for the whole video, 1080x1920, 30 fps.

Per item: [composer time: black, hidden under the composer piece] [result, sped up to fit the card time, with the
psychedelic dot matrix -> picture dots -> video reveal baked into its first 0.75 s] [the result's last seconds at real speed].
After the last item the picture is black (the ending is drawn by the app pieces over it).
The layout (card -> full) and the app UI are added by the storyboard, not here.
With "music" the track is the video's audio: from `start` s into the file, loudness-normalised to -14 LUFS, faded out.
"tiles" writes one still per item for the end card.

  python assemble.py plan.json out.mp4 thumb.jpg
plan: {"items": [{"video", "t0", "tc", "tg", "tf", "t1", "full"}], "total", "thumb_from": [video, seconds],
       "music": {"file", "start", "gain"} | null, "tiles": [{"video", "at", "out"}]}
"""
import json, math, os, random, re, subprocess, sys
import numpy as np, cv2

FPS = 30
W, H = 1080, 1920
CARD_W, CARD_H = 632, 1125          # the card window in the chat; the reveal is drawn at that size
REVEAL = (0.3, 0.3, 0.15)            # psychedelic dot matrix, dots take the picture's colours, dots resolve to video
# The "working" look: a regular grid of pixel-dots, each popping
# on its own random beat (no waves), in a blacklight palette (indigo, electric blue, violet, magenta), with little pixel mushrooms (glowing
# magenta / coral / neon-green caps) made of the same dots. Dimmed so the card does not out-shout the chat.
SWIRL = np.array([(26, 8, 12), (96, 22, 34), (190, 40, 58), (184, 34, 120), (150, 40, 176)], np.float32)   # BGR, dark to light
DARK = (22, 6, 10)                   # deep indigo
CAPS = [(150, 50, 230), (61, 106, 255), (120, 240, 70), (240, 90, 190)]    # BGR: magenta, hot coral #FF6A3D, neon green, violet
STEM = (230, 220, 120)               # pale blacklight cyan
MUSHROOM = ['.CCC.', 'CWCCC', 'CCCCC', '..S..', '.SSS.']   # one mushroom, one dot per character (C cap, W spot, S stem)
GLOW = .72                           # mushrooms' brightness (kept below full neon)

def ease_inout(x): x = min(1, max(0, x)); return 3 * x * x - 2 * x * x * x


def fit_cover(picture, width, height):
    """Scale a picture to cover width x height, then crop the middle."""
    src_h, src_w = picture.shape[:2]; k = max(width / src_w, height / src_h)
    big = cv2.resize(picture, (max(width, round(src_w * k)), max(height, round(src_h * k))), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_LINEAR)
    left, top = (big.shape[1] - width) // 2, (big.shape[0] - height) // 2
    return big[top:top + height, left:left + width]


class Reveal:
    """The card while Claude works: a dot matrix (one dot per 14 px cell) whose dots each pop (flash and swell)
    on their own random beat, with little pixel mushrooms (5x5 dots each) glowing among them; then each dot takes the picture's
    colour under it and grows to fill its cell, and the dots resolve into the video.
    Vectorised: the per-cell size and colour are scaled up and cut by a distance-to-centre mask."""
    C = 14

    def __init__(self, seed):
        R = random.Random(seed); self.ph = [R.uniform(0, 6.3) for _ in range(6)]
        c = self.C; self.gw, self.gh = CARD_W // c + 1, CARD_H // c + 1
        self.y, self.x = np.mgrid[0:self.gh, 0:self.gw].astype(np.float32) / self.gw
        yy, xx = np.mgrid[0:CARD_H, 0:CARD_W].astype(np.float32)
        self.dist = np.hypot(xx % c - c / 2 + .5, yy % c - c / 2 + .5)            # each pixel's distance from its cell centre
        rng = np.random.default_rng(seed); self.jit = rng.random((self.gh, self.gw)).astype(np.float32) * .15
        self.rate = rng.uniform(1.2, 3.2, (self.gh, self.gw)).astype(np.float32); self.phase = rng.random((self.gh, self.gw)).astype(np.float32)
        self.hue = SWIRL[rng.integers(1, len(SWIRL), (self.gh, self.gw))]          # each pixel keeps its own blacklight colour
        # mushrooms on a loose staggered lattice; each pops up at its own moment and breathes on its own beat
        self.mush = np.zeros((self.gh, self.gw), np.float32); self.mcol = np.zeros((self.gh, self.gw, 3), np.float32)
        self.mat = np.zeros((self.gh, self.gw), np.float32); self.mbeat = np.zeros((self.gh, self.gw), np.float32)
        for row, gy in enumerate(range(3, self.gh - 6, 13)):
            for gx in range(2 + (row % 2) * 5, self.gw - 5, 10):
                ox, oy = gx + R.randint(-1, 1), gy + R.randint(-2, 2); cap = np.array(CAPS[R.randrange(len(CAPS))], np.float32)
                at, beat = R.uniform(0, .12), R.uniform(0, 6.3)
                for j, line in enumerate(MUSHROOM):
                    for i, ch in enumerate(line):
                        if ch == '.' or not (0 <= oy + j < self.gh and 0 <= ox + i < self.gw): continue
                        self.mush[oy + j, ox + i] = 1; self.mat[oy + j, ox + i] = at + .025 * (4 - j)   # grows up from the stem
                        self.mbeat[oy + j, ox + i] = beat
                        self.mcol[oy + j, ox + i] = cap if ch == 'C' else (255, 240, 250) if ch == 'W' else STEM

    def field(self, t):
        """0..1 per cell: no waves, every pixel pops on its own random beat (a sharp flash, then it fades back to dim)."""
        f = (t * self.rate + self.phase) % 1
        return (np.clip(1 - f * 2, 0, 1) ** 2 * .85 + self.jit).clip(0, 1)

    def up(self, a): return cv2.resize(a, (CARD_W, CARD_H), interpolation=cv2.INTER_NEAREST)

    def dots(self, colour, radius):
        """colour: (gh, gw, 3) per cell; radius: (gh, gw) in px. Soft-edged round dots on the dark card."""
        m = (self.up(radius) + .5 - self.dist).clip(0, 1)[..., None]
        return np.array(DARK, np.float32) * (1 - m) + self.up(colour) * m

    def matrix(self, tau, v, k):
        """The working look at time tau: popping pixels (k: 0..1 wake-up) plus the mushrooms popping up stem first."""
        col = self.hue * (.2 + .8 * v)[..., None] * (.5 + .5 * k)
        rad = self.C * (.12 + .3 * v * (.4 + .6 * k))
        pop = np.clip((tau - self.mat) / .08, 0, 1) * self.mush                       # each dot of a mushroom pops in, stem to cap
        glow = GLOW * (.85 + .15 * np.sin(tau * 9 + self.mbeat))
        col = col * (1 - pop[..., None]) + self.mcol * (glow * pop)[..., None]
        return col, rad * (1 - pop) + self.C * .5 * pop

    def frame(self, card, tau):
        a, b, g = REVEAL
        if tau >= a + b + g: return None
        v = self.field(tau * 1.8)
        if tau < a:                                                    # the matrix wakes up, pixels popping, mushrooms pop
            return self.dots(*self.matrix(tau, v, ease_inout(tau / a))).astype(np.uint8)
        look, rad = self.matrix(tau, v, 1.0)
        cells = cv2.resize(card, (self.gw, self.gh), interpolation=cv2.INTER_AREA).astype(np.float32)
        if tau < a + b:                                                # dots take the picture's colour and grow, the popping ones first
            k = ease_inout((tau - a) / b); w = (k * 1.6 - .6 + v * .6).clip(0, 1)
            return self.dots(look * (1 - w[..., None]) + cells * w[..., None], rad * (1 - w) + self.C * .56 * w).astype(np.uint8)
        k = ease_inout((tau - a - b) / g)                              # the dots resolve into the video
        return (self.dots(cells, np.full((self.gh, self.gw), self.C * .58, np.float32)) * (1 - k) + card.astype(np.float32) * k).astype(np.uint8)


class Reader:
    """Decode a video once into memory at 30 fps, 1080x1920 (results are a few seconds long)."""
    def __init__(self, video):
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-vf', f'fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}',
                              '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True, check=True).stdout
        self.frames = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)
        self.dur = len(self.frames) / FPS
    def at(self, t): return self.frames[min(len(self.frames) - 1, max(0, int(t * FPS)))]


def main():
    plan, out, thumb = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
    n = int(round(plan['total'] * FPS))
    enc = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                            '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-shortest', '-c:v', 'libx264', '-crf', '14', '-preset', 'medium',
                            '-pix_fmt', 'yuv420p', '-c:a', 'aac', out], stdin=subprocess.PIPE)
    black = np.zeros((H, W, 3), np.uint8)
    readers, reveals = {}, {}
    for f in range(n):
        t = f / FPS
        i, s = next(((k, s) for k, s in enumerate(plan['items']) if t < s['t1']), (None, None))
        if s is None or t < s['tc']: enc.stdin.write(black.tobytes()); continue
        if readers.get(i) is None:
            readers.clear(); readers[i] = Reader(s['video']); reveals[i] = Reveal(11 + i)
        rd = readers[i]; L = rd.dur
        speed = max(1.0, (L - s['full']) / (s['tf'] - s['tc']))
        v = (t - s['tc']) * speed if t < s['tf'] else (L - s['full']) + (t - s['tf'])
        if L < s['t1'] - s['tc']: v = max(0.0, L - (s['t1'] - t))   # a short result plays once at real speed, ending on its last frame (its start waits under the dots)
        img = rd.at(min(v, L - 1e-3))
        card = reveals[i].frame(fit_cover(img, CARD_W, CARD_H), t - s['tc'])
        if card is not None:
            img = cv2.resize(card, (W, H), interpolation=cv2.INTER_LINEAR)   # the card window scales it back down exactly
        enc.stdin.write(np.ascontiguousarray(img).tobytes())
    enc.communicate()                                                       # closes the encoder's input and waits for it
    music = plan.get('music')
    if music:
        tmp = out + '.picture.mp4'; os.replace(out, tmp); total = plan['total']
        # Two passes: measure the stretch we use, then a fixed gain to -14 LUFS (+ "gain") with a limiter catching the peaks.
        # (A one-pass loudnorm cannot lift a punchy track that far under the peak ceiling: it came out near -19.)
        squash = 'acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=1'
        log = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-ss', str(music.get('start', 0)), '-t', f'{total:.3f}', '-i', music['file'],
                              '-af', squash + ',ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
        found = [float(x) for x in re.findall(r'I:\s+(-?[\d.]+) LUFS', log)]
        lift = (-14 + float(music.get('gain', 0))) - (found[-1] if found else -14)
        af = (f"{squash},volume={lift:.2f}dB,alimiter=limit=0.84:attack=2:release=60:level=disabled,aresample=48000,apad,"
              f"afade=t=out:st={max(0, total - 1.2):.3f}:d=1.2")
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', tmp, '-ss', str(music.get('start', 0)), '-i', music['file'], '-map', '0:v', '-map', '1:a',
                        '-af', af, '-t', f'{total:.3f}', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ac', '2', out], check=True)
        os.remove(tmp)
    for tile in plan.get('tiles', []):
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', f"{tile['at']:.3f}", '-i', tile['video'], '-frames:v', '1',
                        '-vf', 'scale=360:640:force_original_aspect_ratio=increase,crop=360:640', '-q:v', '3', tile['out']], check=True)
    src, at = plan['thumb_from']
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', str(at), '-i', src, '-frames:v', '1', '-vf', 'scale=360:-2', '-q:v', '3', thumb], check=True)


if __name__ == '__main__':
    main()
