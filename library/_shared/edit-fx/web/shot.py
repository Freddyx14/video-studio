"""Stills of one web edit effect on the sample clip, for working on it.

  python library/_shared/edit-fx/web/shot.py NAME [t ...] [--start FRAME] [--props JSON] [--full] [--out DIR]

t = seconds of the effect (0..3.4, default: 0.1 0.4 0.8 1.2 1.6 2.0 2.6 3.3). The sample clip frame shown at effect time t is
START + round(t * 30), as in a real video. Writes DIR/shot-NAME.jpg (one sheet, labelled) and with --full each frame at 1080x1920.
DIR defaults to EDIT3D_OUT, or to a new folder of its own in the system temp folder (never a shared, guessable path).
"""
import argparse, json, os, sys, tempfile, time
from pathlib import Path
import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent))
import edit3d  # noqa: E402

a = argparse.ArgumentParser()
a.add_argument('name'); a.add_argument('t', nargs='*', type=float)
a.add_argument('--start', type=int, default=0); a.add_argument('--props', default='{}'); a.add_argument('--full', action='store_true')
a.add_argument('--out', default=os.environ.get('EDIT3D_OUT'))
o = a.parse_args()
times = o.t or [.1, .4, .8, 1.2, 1.6, 2.0, 2.6, 3.3]
props = json.loads(o.props)
fx = edit3d.make(o.name, web=True)
video = cv2.VideoCapture(str(HERE.parent.parent / 'sample' / 'clip.mp4'))
out = Path(o.out or tempfile.mkdtemp(prefix='editweb-shots-')); out.mkdir(parents=True, exist_ok=True)
tiles = []
for t in times:
    f = o.start + round(t * 30)
    video.set(cv2.CAP_PROP_POS_FRAMES, f); ok, img = video.read()
    if not ok: sys.exit(f'the sample clip has no frame {f}')
    img = cv2.resize(img, (1080, 1920), interpolation=cv2.INTER_CUBIC)
    t0 = time.time(); r = fx(img, t / 3.4, 1, f, 1, props); dt = time.time() - t0
    if o.full: cv2.imwrite(str(out / f'{o.name}-{t:.2f}.png'), r)
    s = cv2.resize(r, (360, 640), interpolation=cv2.INTER_AREA)
    cv2.putText(s, f'{t:.2f}s', (10, 30), cv2.FONT_HERSHEY_SIMPLEX, .8, (0, 0, 0), 4); cv2.putText(s, f'{t:.2f}s', (10, 30), cv2.FONT_HERSHEY_SIMPLEX, .8, (255, 255, 255), 2)
    tiles.append(s); print(f'{t:.2f}s  frame {f}  {dt:.1f}s', flush=True)
while len(tiles) % 4: tiles.append(np.zeros_like(tiles[0]))
sheet = np.vstack([np.hstack(tiles[i:i + 4]) for i in range(0, len(tiles), 4)])
cv2.imwrite(str(out / f'shot-{o.name}.jpg'), sheet, [cv2.IMWRITE_JPEG_QUALITY, 90])
print(out / f'shot-{o.name}.jpg')
