"""Renders this theme's transition previews: the sample clip handing over to a collage title card.
  .tools/venv-effects/Scripts/python.exe library/themes/collage/transitions/make_previews.py [name ...] [--out DIR]
Each loop is 1.4 seconds at 270x480: a hold on the clip, the transition (12 frames; in a video they usually run
8-11), a hold on the card.
"""
import json, subprocess, sys
from pathlib import Path
import cv2
import numpy as np
here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parents[2] / '_shared'))
import shader_transitions
from shader_transitions import render
shader_transitions.load_theme(here.parent)                 # this theme's own transitions (theme_transitions.py) and its colours

W, H, HOLD, MOVE = 270, 480, 15, 12          # frames: hold, transition, hold = 42 at 30 fps
colors = json.loads((here.parent / 'theme.json').read_text(encoding='utf8'))['colors']
def bgr(role): h = colors[role]; return tuple(int(h[i:i + 2], 16) for i in (5, 3, 1))
PAPER, STONE, KRAFT, INK, CRIMSON, SUN, CARD = (bgr(r) for r in ('paper', 'stone', 'clay', 'ink', 'crimson', 'sun', 'card'))

def graphic():
    """A stand-in for a title card in the theme's look (BGR): a cream table, a kraft band, ransom tiles, a tomato scrap
    and tape. Text is generic."""
    s = 4; w, h = W * s, H * s
    image = np.zeros((h, w, 3), np.uint8); image[:] = PAPER
    rng = np.random.default_rng(4)
    image = (image.astype(np.float32) * (1 + cv2.resize(rng.standard_normal((h // 40, w // 40)).astype(np.float32), (w, h)) * .015)[..., None]).clip(0, 255).astype(np.uint8)
    cv2.fillPoly(image, [np.array([(0, 110 * s), (W * s, 96 * s), (W * s, 250 * s), (0, 262 * s)])], KRAFT, cv2.LINE_AA)
    def tile(x, y, tw, th, col, ink, ch, ang):
        t = np.zeros((th * s, tw * s, 3), np.uint8); t[:] = col
        cv2.putText(t, ch, (int(tw * s * .16), int(th * s * .78)), cv2.FONT_HERSHEY_TRIPLEX, th * s / 38, ink, 3 * s, cv2.LINE_AA)
        t = cv2.copyMakeBorder(t, 3 * s, 3 * s, 3 * s, 3 * s, cv2.BORDER_CONSTANT, value=CARD)
        M = cv2.getRotationMatrix2D((t.shape[1] / 2, t.shape[0] / 2), ang, 1); M[:, 2] += [x * s - t.shape[1] / 2, y * s - t.shape[0] / 2]
        warped = cv2.warpAffine(t, M, (w, h), flags=cv2.INTER_LINEAR, borderValue=(0, 0, 0))
        mask = cv2.warpAffine(np.full(t.shape[:2], 255, np.uint8), M, (w, h))
        sh = cv2.GaussianBlur(cv2.warpAffine(mask, np.float32([[1, 0, 3 * s], [0, 1, 4 * s]]), (w, h)), (0, 0), 3 * s).astype(np.float32) / 255
        image[:] = (image * (1 - .35 * sh[..., None])).astype(np.uint8)
        image[:] = np.where(mask[..., None] > 127, warped, image)
    x = 36
    for i, (ch, col, ink) in enumerate((('N', CARD, INK), ('E', CRIMSON, CARD), ('X', SUN, INK), ('T', INK, CARD))):
        tile(x + 16, 168 + (i % 2) * 5 - 20, 28, 38, col, ink, ch, (-5, 4, -3, 6)[i]); x += 56
    tile(135, 330, 150, 44, CARD, INK, 'COLLAGE', -2)
    cv2.rectangle(image, (30 * s, 400 * s), (30 * s + 110 * s, 404 * s), CRIMSON, -1)
    return cv2.resize(image, (W, H), interpolation=cv2.INTER_AREA)

if __name__ == '__main__':
    args = sys.argv[1:]
    out_dir = here / 'clips'
    if '--out' in args:
        i = args.index('--out'); out_dir = Path(args[i + 1]); del args[i:i + 2]
    video = cv2.VideoCapture(str(here.parents[2] / '_shared/sample/clip.mp4'))
    video.set(cv2.CAP_PROP_POS_FRAMES, 30)
    frames = [cv2.resize(video.read()[1], (W, H), interpolation=cv2.INTER_AREA) for _ in range(HOLD + MOVE)]
    target = graphic()
    wanted = set(args)
    out_dir.mkdir(parents=True, exist_ok=True)
    for item in json.loads((here / 'catalog.json').read_text())['items']:
        name = item['id']
        if wanted and name not in wanted: continue
        out = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', 'pipe:0', '-c:v', 'libx264', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out_dir / f'{name}.mp4')], stdin=subprocess.PIPE)
        for i in range(HOLD + MOVE + HOLD):
            progress = (i - HOLD + 1) / (MOVE + 1)             # never quite 0 or 1 while moving
            out.stdin.write(render(name, frames[min(i, len(frames) - 1)], target, progress, item.get('params')).tobytes())
        out.stdin.close(); out.wait(); print(name)
