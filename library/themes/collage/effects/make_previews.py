"""Renders this theme's effect previews: each effect over 2 seconds of the sample clip (stepped 12 fps inside).
  .tools/venv-effects/Scripts/python.exe library/themes/collage/effects/make_previews.py [name ...]
Every effect runs once over the 2 s ("where": "all"), driven the way a storyboard drives it.
"""
import json, subprocess, sys
from pathlib import Path
import cv2
here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parents[2] / '_shared'))
from effects_engine import effect, load_theme
load_theme(here.parent)

W, H, N = 270, 480, 60
video = cv2.VideoCapture(str(here.parents[2] / '_shared/sample/clip.mp4'))
video.set(cv2.CAP_PROP_POS_FRAMES, 30)
frames = [cv2.resize(video.read()[1], (W, H), interpolation=cv2.INTER_AREA) for _ in range(N)]
props = {'seconds': N / 30, 'fps': 30}
wanted = set(sys.argv[1:])
ES = json.loads((here.parents[2] / 'i18n/effects.es.json').read_text(encoding='utf-8'))['filters']     # the Spanish example text
(here / 'clips').mkdir(exist_ok=True)
for item in json.loads((here / 'catalog.json').read_text())['items']:
    name = item['id']
    if wanted and name not in wanted: continue
    out = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', 'pipe:0', '-c:v', 'libx264', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(here / 'clips' / f'{name}.mp4')], stdin=subprocess.PIPE)
    for i, image in enumerate(frames):
        out.stdin.write(effect(name, image, i / (N - 1), 1, i, 1, props={**props, **ES.get(name, {})}).tobytes())
    out.stdin.close(); out.wait(); print(name)
