"""Renders this theme's transition previews: the sample clip (under the press grade) handing over to a notification card.
  .tools/venv-effects/bin/python library/themes/newsprint/transitions/make_previews.py [name ...]
Each loop is 1.4 seconds at 270x480: a hold on the clip, the transition at 0.4 s (12 frames; in a video they
usually run 7-12), a hold on the card.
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
_theme = json.loads((here.parent / 'theme.json').read_text(encoding='utf8'))['colors']
def rgb(role): return tuple(int(_theme[role][i:i + 2], 16) for i in (1, 3, 5))

def face(file, size, weight=None):
    font = ImageFont.truetype(str(here.parent / 'fonts/files' / file), size)
    if weight: font.set_variation_by_axes([weight])
    return font

def graphic():
    """A stand-in for the next shot in the theme's look (BGR): warm paper with a dot field, a heavy grotesk line with
    one word in red italic, a tilted notification card and a red stamp. Drawn at 4x and reduced. Text is generic."""
    s = 4; image = Image.new('RGB', (W * s, H * s), rgb('paper')); d = ImageDraw.Draw(image)
    for row in range(34):
        for col in range(26):
            x, y, r = (col * 11 + (row % 2) * 5.5) * s, (330 + row * 5) * s, (.3 + row * .07) * s
            d.ellipse([x - r, y - r, x + r, y + r], fill=rgb('fog'))
    d.text((22 * s, 62 * s), 'SIGNAL  02/05', font=face('DMMono-Medium.ttf', 11 * s), fill=rgb('umber'))
    d.text((20 * s, 84 * s), 'The next', font=face('HankenGrotesk-Variable.ttf', 52 * s, 900), fill=rgb('ink'))
    d.text((22 * s, 136 * s), 'thing', font=face('InstrumentSerif-Italic.ttf', 74 * s), fill=rgb('crimson'))
    card = Image.new('RGBA', (232 * s, 84 * s), (0, 0, 0, 0)); c = ImageDraw.Draw(card)
    c.rounded_rectangle([0, 0, 232 * s - 1, 84 * s - 1], 16 * s, fill=rgb('card') + (255,))
    c.rounded_rectangle([14 * s, 20 * s, 58 * s, 64 * s], 11 * s, fill=rgb('crimson') + (255,))
    c.text((70 * s, 20 * s), 'New message', font=face('HankenGrotesk-Variable.ttf', 18 * s, 800), fill=rgb('ink'))
    c.text((70 * s, 47 * s), 'illustrative \u00b7 now', font=face('DMMono-Regular.ttf', 12 * s), fill=rgb('mute'))
    card = card.rotate(3, Image.BICUBIC, expand=True)
    shadow = Image.new('RGBA', card.size, rgb('ink') + (0,)); shadow.putalpha(card.getchannel('A').point(lambda v: v // 5))
    image.paste(shadow, (17 * s, 247 * s), shadow); image.paste(card, (16 * s, 238 * s), card)
    stamp = Image.new('RGBA', (150 * s, 60 * s), (0, 0, 0, 0)); t = ImageDraw.Draw(stamp)
    t.rounded_rectangle([0, 0, 150 * s - 1, 60 * s - 1], 8 * s, outline=rgb('crimson') + (255,), width=4 * s)
    t.text((75 * s, 31 * s), 'APPROVED', font=face('HankenGrotesk-Variable.ttf', 23 * s, 900), fill=rgb('crimson') + (255,), anchor='mm')
    stamp = stamp.rotate(6, Image.BICUBIC, expand=True); image.paste(stamp, (94 * s, 346 * s), stamp)
    return cv2.cvtColor(np.array(image.resize((W, H), Image.LANCZOS)), cv2.COLOR_RGB2BGR)

if __name__ == '__main__':
    video = cv2.VideoCapture(str(here.parents[2] / '_shared/sample/clip.mp4'))
    video.set(cv2.CAP_PROP_POS_FRAMES, 30)
    frames = [effect('editorial_grade', cv2.resize(video.read()[1], (W, H), interpolation=cv2.INTER_AREA), 0, .7, i, 1) for i in range(HOLD + MOVE)]
    target = graphic()
    wanted = set(sys.argv[1:])
    (here / 'clips').mkdir(exist_ok=True)
    for item in json.loads((here / 'catalog.json').read_text(encoding='utf8'))['items']:
        name = item['id']
        if wanted and name not in wanted: continue
        out = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', 'pipe:0', '-c:v', 'libx264', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(here / 'clips' / f'{name}.mp4')], stdin=subprocess.PIPE)
        for i in range(HOLD + MOVE + HOLD):
            progress = (i - HOLD + 1) / (MOVE + 1)             # never quite 0 or 1 while moving
            out.stdin.write(render(name, frames[min(i, len(frames) - 1)], target, progress, item.get('params')).tobytes())
        out.stdin.close(); out.wait(); print(name)
