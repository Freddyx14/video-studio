"""Renders this theme's transition previews: the sample clip (under the terminal grade, editorial_grade) handing over to a title card.
  .tools/venv-effects/bin/python library/themes/phosphor/transitions/make_previews.py [name ...]
Each loop is 1.4 seconds at 270x480: a hold on the clip, the transition at 0.4 s (12 frames; in a video they
usually run 6-8), a hold on the card.
"""
import json, subprocess, sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parents[2] / '_shared'))
import shader_transitions
from shader_transitions import render
shader_transitions.load_theme(here.parent)                 # this theme's own transitions (theme_transitions.py) and its colours
from effects_engine import effect, load_theme
load_theme(here.parent)

W, H, HOLD, MOVE = 270, 480, 15, 12          # frames: hold, transition, hold = 42 at 30 fps
C = json.loads((here.parent / 'theme.json').read_text(encoding='utf-8'))['colors']

def graphic():
    """A stand-in for a title card in the theme's look (BGR): a near-black terminal screen with a dot grid, a status
    line, a headline in Archivo with the key word in lime mono, a segmented meter and corner brackets. Drawn at 4x
    and reduced. Colours from theme.json. Text is generic."""
    s = 4; w, h = W * s, H * s; m = 22 * s
    page = Image.new('RGB', (w, h), C['paper']); d = ImageDraw.Draw(page)
    for y in range(6 * s, h, 12 * s):
        for x in range(6 * s, w, 12 * s): d.rectangle((x, y, x + s - 1, y + s - 1), fill=C['rule'])
    def face(file, size): return ImageFont.truetype(str(here.parent / 'fonts/files' / file), size * s)
    mono, small, head = face('DMMono-Medium.ttf', 34), face('DMMono-Regular.ttf', 10), face('Archivo-Variable.ttf', 42)
    try: head.set_variation_by_name('ExtraBold')
    except (OSError, ValueError): pass
    d.text((m, 40 * s), '> next_screen', font=small, fill=C['umber'])
    d.rectangle((w - m - 8 * s, 42 * s, w - m, 50 * s), fill=C['crimson'])
    d.line((m, 62 * s, w - m, 62 * s), fill=C['rule'], width=s)
    d.rectangle((m, 150 * s, w - m, 326 * s), fill=C['stone'], outline=C['rule'], width=s)
    for cx, sx in ((m - 5 * s, 1), (w - m + 5 * s, -1)):
        for cy, sy in ((145 * s, 1), (331 * s, -1)):
            d.line((cx, cy, cx + sx * 24 * s, cy), fill=C['crimson'], width=3 * s)
            d.line((cx, cy, cx, cy + sy * 24 * s), fill=C['crimson'], width=3 * s)
    d.text((m + 14 * s, 170 * s), 'Next', font=head, fill=C['ink'])
    d.text((m + 14 * s, 222 * s), 'SIGNAL', font=mono, fill=C['crimson'])
    d.rectangle((m + 144 * s, 228 * s, m + 160 * s, 258 * s), fill=C['crimson'])
    for i in range(16):
        x = m + 14 * s + i * 12 * s
        d.rectangle((x, 284 * s, x + 8 * s, 300 * s), fill=C['crimson'] if i < 11 else C['fog'])
    for i, line in enumerate(('[ OK ] channel open', '[ OK ] feed synced', '[ .. ] decoding')):
        d.text((m, (356 + i * 18) * s), line, font=small, fill=C['umber'] if i < 2 else C['crimson'])
    d.text((m, 440 * s), 'ILLUSTRATIVE', font=small, fill=C['mute'])
    return cv2.resize(cv2.cvtColor(np.array(page), cv2.COLOR_RGB2BGR), (W, H), interpolation=cv2.INTER_AREA)

if __name__ == '__main__':
    video = cv2.VideoCapture(str(here.parents[2] / '_shared/sample/clip.mp4'))
    video.set(cv2.CAP_PROP_POS_FRAMES, 30)
    frames = [effect('editorial_grade', cv2.resize(video.read()[1], (W, H), interpolation=cv2.INTER_AREA), 0, .7, i, 1) for i in range(HOLD + MOVE)]
    target = graphic()
    wanted = set(sys.argv[1:])
    (here / 'clips').mkdir(exist_ok=True)
    for item in json.loads((here / 'catalog.json').read_text(encoding='utf-8'))['items']:
        name = item['id']
        if wanted and name not in wanted: continue
        out = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', 'pipe:0', '-c:v', 'libx264', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(here / 'clips' / f'{name}.mp4')], stdin=subprocess.PIPE)
        for i in range(HOLD + MOVE + HOLD):
            progress = (i - HOLD + 1) / (MOVE + 1)             # never quite 0 or 1 while moving
            out.stdin.write(render(name, frames[min(i, len(frames) - 1)], target, progress, item.get('params')).tobytes())
        out.stdin.close(); out.wait(); print(name)
