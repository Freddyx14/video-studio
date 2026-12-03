"""Renders the overlay effects' previews (2 s over the sample clip) and a contact sheet.
  .tools/venv-effects/Scripts/python library/_shared/overlay_fx/make_previews.py [name ...]
"""
import math, subprocess, sys
from pathlib import Path
import cv2, numpy as np
here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent))
from effects_engine import effect

video = cv2.VideoCapture(str(here.parent / 'sample/clip.mp4')); video.set(cv2.CAP_PROP_POS_FRAMES, 30)
frames = [cv2.resize(video.read()[1], (540, 960), interpolation=cv2.INTER_AREA) for _ in range(60)]
PROPS = {
  'handheld_drift': {}, 'bokeh_drift': {}, 'anamorphic_streak': {}, 'rolling_jello': {'hits': [.2, 1.1]},
  'camcorder_hud': {'date': 'SEP 14 2026'}}
names = sys.argv[1:] or list(PROPS)
sheet = {}
for name in names:
    props = {**PROPS[name], 'seconds': 2.0, 'fps': 30}
    out = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '540x960', '-r', '30', '-i', 'pipe:0', '-c:v', 'libx264', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(here / 'clips' / f'{name}.mp4')], stdin=subprocess.PIPE)
    shots = []
    for i, image in enumerate(frames):
        p = i / 59; r = effect(name, image, p, 1, i, 1, props=props); out.stdin.write(r.tobytes())
        if i in (6, 30, 54): shots.append(cv2.resize(r, (270, 480)))
    out.stdin.close(); out.wait(); sheet[name] = np.hstack(shots); print(name)
cv2.imwrite(str(here / 'sheet.jpg'), np.vstack(list(sheet.values())))
