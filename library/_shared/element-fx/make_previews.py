"""Renders the element effects' previews (2 s over the sample clip) and a contact sheet.
  .tools/venv-effects/Scripts/python library/_shared/element-fx/make_previews.py [name ...]
"""
import json, subprocess, sys
from pathlib import Path
import cv2, numpy as np
here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent))
from effects_engine import effect

video = cv2.VideoCapture(str(here.parent / 'sample/clip.mp4')); video.set(cv2.CAP_PROP_POS_FRAMES, 30)
frames = [video.read()[1] for _ in range(60)]
LABELS = {'coin_rain': '/coin-rain', 'chat_bubbles': '', 'gold_type': '/gold-type', 'idea_bulb': '/idea', 'heart_burst': '/hearts', 'scribble_notes': '/scribble'}
names = sys.argv[1:] or list(LABELS)
ES = json.loads((here.parents[1] / 'i18n/effects.es.json').read_text(encoding='utf-8'))['element-fx']     # the Spanish example text
(here / 'clips').mkdir(exist_ok=True)
sheet = {}
for name in names:
    props = {'label': LABELS[name], **ES.get(name, {}), 'seconds': 2.0, 'fps': 30}
    out = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '540x960', '-r', '30', '-i', 'pipe:0', '-c:v', 'libx264', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(here / 'clips' / f'{name}.mp4')], stdin=subprocess.PIPE)
    shots = []
    for i, image in enumerate(frames):
        r = effect(name, image, i / 59, 1, i, 1, props=props); r = cv2.resize(r, (540, 960), interpolation=cv2.INTER_AREA); out.stdin.write(r.tobytes())
        if i in (6, 30, 54): shots.append(cv2.resize(r, (270, 480)))
    out.stdin.close(); out.wait(); sheet[name] = np.hstack(shots); print(name, flush=True)
cv2.imwrite(str(here / 'sheet.jpg'), np.vstack(list(sheet.values())))
