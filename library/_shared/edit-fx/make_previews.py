"""Renders the edit effects' previews (over the sample clip: 3 s each, the 3D ones their full 3.7 s, the web ones 3.4 s) and contact sheets.
  .tools/venv-effects/Scripts/python library/_shared/edit-fx/make_previews.py [name ...]
"""
import json, subprocess, sys
from pathlib import Path
import cv2, numpy as np
here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent))
from effects_engine import effect

LABELS = {'layers_3d': '/edit layers', 'sunset_rise': '/edit sunset', 'scrapbook_cutout': '/edit scrapbook', 'neon_storyboard': '/edit neon',
          'title_slice': '/edit slice', 'giant_city': '/edit city', 'schedule_week': '/edit schedule'}
START = {'layers_3d': 0, 'sunset_rise': 100, 'scrapbook_cutout': 200, 'neon_storyboard': 30, 'title_slice': 130, 'giant_city': 60, 'schedule_week': 160}
LABELS3D = {'claw_machine': '/edit claw', 'foil_inflate': '/edit inflate', 'gift_unbox': '/edit unbox', 'glass_shatter': '/edit shatter',
            'block_castle': '/edit castle', 'origami_flock': '/edit origami', 'domino_platforms': '/edit domino'}
START.update({'claw_machine': 175, 'foil_inflate': 195, 'gift_unbox': 160, 'glass_shatter': 180, 'block_castle': 175, 'origami_flock': 175, 'domino_platforms': 175})
NEW3D = {'inbox_bury': '/edit inbox', 'voice_wall': '/edit voice', 'keys_spell': '/edit keys', 'windows_snap': '/edit windows', 'focus_lens': '/edit focus', 'route_map': '/edit route', 'relay_slab': '/edit relay', 'marble_statue': '/edit marble', 'popart_print': '/edit popart', 'mosaic_flood': '/edit mosaic', 'woodblock_print': '/edit woodblock', 'oil_portrait': '/edit oilpaint', 'stained_glass': '/edit stainedglass'}
START.update({'inbox_bury': 170, 'voice_wall': 170, 'keys_spell': 170, 'windows_snap': 170, 'focus_lens': 170, 'route_map': 170, 'relay_slab': 170, 'marble_statue': 170, 'popart_print': 170, 'mosaic_flood': 170, 'woodblock_print': 170, 'oil_portrait': 170, 'stained_glass': 170})
LABELS3D.update(NEW3D)
LABELS.update(LABELS3D)
# the web looks (edit-fx/web/): 3.4 s each, from a stretch of the clip where her head is still
import edit_fx
LABELSWEB = {n: '/edit ' + n.replace('_', '-') for n in edit_fx.NAMESWEB}
START.update({n: 190 + 6 * (i % 3) for i, n in enumerate(LABELSWEB)})
LABELS.update(LABELSWEB)
names = sys.argv[1:] or list(LABELS)
ES = json.loads((here.parents[1] / 'i18n/effects.es.json').read_text(encoding='utf-8'))['edit-fx']     # the Spanish example text
(here / 'clips').mkdir(exist_ok=True)
sheet = {}
for name in names:
    video = cv2.VideoCapture(str(here.parent / 'sample/clip.mp4')); video.set(cv2.CAP_PROP_POS_FRAMES, START[name])
    N = 111 if name in LABELS3D else 102 if name in LABELSWEB else 90     # 3.7 s / 3.4 s / 3 s at 30 fps
    frames = [video.read()[1] for _ in range(N)]
    props = {'label': LABELS[name], **ES.get(name, {}), 'seconds': N / 30, 'fps': 30}
    out = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '540x960', '-r', '30', '-i', 'pipe:0', '-c:v', 'libx264', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(here / 'clips' / f'{name}.mp4')], stdin=subprocess.PIPE)
    shots = []
    for i, image in enumerate(frames):
        r = effect(name, image, i / (N - 1), 1, START[name] + i, 1, props=props); r = cv2.resize(r, (540, 960), interpolation=cv2.INTER_AREA); out.stdin.write(r.tobytes())
        if i in ((9, 51, 90) if name in LABELS3D else (12, 36, 70) if name in LABELSWEB else (9, 36, 80)): shots.append(cv2.resize(r, (270, 480)))
    out.stdin.close(); out.wait(); sheet[name] = np.hstack(shots); print(name, flush=True)
for file, group in (('sheet.jpg', [n for n in LABELS if n not in LABELS3D and n not in LABELSWEB]), ('web/sheet.jpg', list(LABELSWEB)), ('sheet-3d.jpg', [n for n in LABELS3D if n not in NEW3D]),
                    ('sheet-screens.jpg', ['inbox_bury', 'voice_wall', 'keys_spell', 'windows_snap', 'focus_lens', 'route_map', 'relay_slab']), ('sheet-art.jpg', ['marble_statue', 'popart_print', 'mosaic_flood', 'woodblock_print', 'oil_portrait', 'stained_glass'])):
    if all(n in sheet for n in group): cv2.imwrite(str(here / file), np.vstack([sheet[n] for n in group]))
