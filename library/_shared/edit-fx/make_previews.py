"""Renders the edit effects' previews (3 s over the sample clip, Sabrina) and a contact sheet.
  .tools/venv-effects/Scripts/python library/_shared/edit-fx/make_previews.py [name ...]
"""
import subprocess, sys
from pathlib import Path
import cv2, numpy as np
here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent))
from effects_engine import effect

LABELS = {'layers_3d': '/edit layers', 'sunset_rise': '/edit sunset', 'scrapbook_cutout': '/edit scrapbook', 'neon_storyboard': '/edit neon',
          'title_slice': '/edit slice', 'giant_city': '/edit city', 'schedule_week': '/edit schedule'}
START = {'layers_3d': 0, 'sunset_rise': 100, 'scrapbook_cutout': 200, 'neon_storyboard': 30, 'title_slice': 130, 'giant_city': 60, 'schedule_week': 160}
N = 90                                                      # 3 s at 30 fps
names = sys.argv[1:] or list(LABELS)
(here / 'clips').mkdir(exist_ok=True)
sheet = {}
for name in names:
    video = cv2.VideoCapture(str(here.parent / 'sample/clip.mp4')); video.set(cv2.CAP_PROP_POS_FRAMES, START[name])
    frames = [video.read()[1] for _ in range(N)]
    props = {'label': LABELS[name], 'seconds': N / 30, 'fps': 30}
    out = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '540x960', '-r', '30', '-i', 'pipe:0', '-c:v', 'libx264', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(here / 'clips' / f'{name}.mp4')], stdin=subprocess.PIPE)
    shots = []
    for i, image in enumerate(frames):
        r = effect(name, image, i / (N - 1), 1, START[name] + i, 1, props=props); r = cv2.resize(r, (540, 960), interpolation=cv2.INTER_AREA); out.stdin.write(r.tobytes())
        if i in (9, 36, 80): shots.append(cv2.resize(r, (270, 480)))
    out.stdin.close(); out.wait(); sheet[name] = np.hstack(shots); print(name, flush=True)
if len(names) == len(LABELS): cv2.imwrite(str(here / 'sheet.jpg'), np.vstack([sheet[n] for n in LABELS]))
