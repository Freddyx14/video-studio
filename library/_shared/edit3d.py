"""3D edit effects: real three.js objects that share the room with the person (in front of the body, behind the hair,
throwing shadows on both). Original work. Each effect is one file, edit-fx/3d/<name>.js; how to write one: edit-fx/3d/README.md.

The scene is drawn by the headless browser (edit-fx/3d/page.html, driven by server.mjs, which this module starts once
per process and keeps open). Per frame this module writes the frame's pictures for the page:
  frame.jpg   the shot (1080x1920)
  person.png  the person cut out (lighting.py's person segmenter), alpha = the matte
  mask.png    the matte, small (shadows on and from the person)
  plate.jpg   the room with the person filled in (for effects that move or shrink the person, and for reflections)
plus where the face is (lighting.py's face detector), and gets the finished frame back.
Same contract as edit_fx.py: fn(img, progress, amount, frame, seed, props=None) -> img, deterministic, no state carried
between frames. The effect's own clock is its "duration" (3.7 s): progress 0..1 is mapped onto all of it, so a shorter or
longer "seconds" plays the same animation faster or slower.
"""
import atexit, hashlib, json, os, shutil, subprocess, tempfile, threading
from pathlib import Path
import cv2
import numpy as np
import lighting as _L
from element_fx import chip as _chip

HERE = Path(__file__).resolve().parent / 'edit-fx' / '3d'
WEB = HERE.parent / 'web'                    # the web edit effects (HTML, SVG and GSAP): same bridge, their own page
W, H = 1080, 1920


def stamp(name, web=False):
    """A fingerprint of every file the browser runs for `name` (the cache re-makes its chunks when one changes)."""
    h = hashlib.sha1()
    files = ([WEB / 'stage.js', WEB / 'page.html', WEB / 'base.css', WEB / f'{name}.js', HERE.parent.parent / 'vendor' / 'gsap-3.12.5.min.js'] if web else
             [HERE / 'stage3d.js', HERE / 'page.html', HERE / f'{name}.js', HERE.parent.parent / 'vendor' / 'three-0.160.1.min.js']) + [HERE / 'server.mjs']
    for p in files:
        h.update(p.name.encode()); h.update(p.read_bytes() if p.exists() else b'missing')
    return h.hexdigest()


class _Browser:
    """One headless page for this process, opened on first use and closed at exit."""
    def __init__(self, page='_shared/edit-fx/3d/page.html'):
        self.page, self.proc, self.dir, self.n, self.loaded, self.lock = page, None, None, 0, None, threading.Lock()

    def _start(self):
        node = shutil.which('node') or 'node'
        self.dir = tempfile.mkdtemp(prefix='edit3d-')
        self.proc = subprocess.Popen([node, str(HERE / 'server.mjs'), self.dir, self.page], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                     stderr=subprocess.DEVNULL, text=True, encoding='utf-8', bufsize=1)
        self._read()
        atexit.register(self.close)

    def _read(self):
        line = self.proc.stdout.readline()
        if not line: raise RuntimeError('the 3D page stopped (is node installed, and the browser? npm run setup)')
        r = json.loads(line)
        if not r.get('ok'): raise RuntimeError('3D effect: ' + r.get('error', '?'))
        return r

    def ask(self, q):
        if self.proc is None or self.proc.poll() is not None: self._start(); self.loaded = None
        self.proc.stdin.write(json.dumps(q) + '\n'); self.proc.stdin.flush()
        return self._read()

    def close(self):
        if self.proc and self.proc.poll() is None:
            try: self.proc.stdin.close(); self.proc.wait(5)
            except Exception: self.proc.kill()
        if self.dir: shutil.rmtree(self.dir, ignore_errors=True)
        self.proc = None


_B3, _BW = _Browser(), _Browser('_shared/edit-fx/web/page.html')


def _plate(img, M2):
    """The room with the person filled in: inpainted small, so it is smooth and cheap, and only used where the person was."""
    sw, sh = W // 4, H // 4
    small = cv2.resize(img, (sw, sh), interpolation=cv2.INTER_AREA)
    m = cv2.resize(M2, (sw, sh), interpolation=cv2.INTER_AREA)
    hole = cv2.dilate((m > .08).astype(np.uint8), np.ones((9, 9), np.uint8))
    fill = cv2.inpaint(small, hole, 9, cv2.INPAINT_TELEA)
    fill = cv2.GaussianBlur(fill, (0, 0), 6)
    fill = cv2.resize(fill, (W, H), interpolation=cv2.INTER_CUBIC)
    k = cv2.resize(cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 2), (W, H), interpolation=cv2.INTER_LINEAR)[..., None]
    return np.clip(img * (1 - k) + fill * k, 0, 255).astype(np.uint8)


def _head(img, frame):
    cx, cy, fw, fh = (float(v) for v in _L._face(img, frame))
    return {'x': cx * W, 'y': cy * H, 'w': fw * W, 'h': fh * H, 'top': (cy - fh * .85) * H}


SKIP = ('seconds', 'fps', 'label')          # added by the pipeline, or drawn here (label: the chip at the foot, as the other edit effects)
TEXT, MOST = 80, 40                          # the longest option the page is given, and the most options


def _options(o):
    """The props the page gets. Every option of a 3D effect is one short line (a word, a colour), and the page builds its
    letters one by one: 20,000 characters kept gift_unbox on a single frame for 37 s. So a line is cut at TEXT characters, a
    number becomes its text, a list its lines joined, and null, an empty line or an object is left out, so the effect draws
    its default. A storyboard is written by people and agents: nothing in it is passed on as it came."""
    V = {}
    for k, v in o.items():
        if k in SKIP or len(V) >= MOST: continue
        if isinstance(v, (list, tuple)): v = ' '.join(str(x) for x in v[:8] if isinstance(x, (str, int, float)) and not isinstance(x, bool))
        if isinstance(v, bool) or not isinstance(v, (str, int, float)): continue
        v = str(v)[:TEXT].strip()
        if v: V[str(k)[:40]] = v
    return V


def make(name, web=False):
    """The effect function for edit-fx/3d/<name>.js (web: edit-fx/web/<name>.js). Every prop except SKIP goes to the page
    (unknown ones are ignored there)."""
    code = stamp(name, web)
    _B = _BW if web else _B3
    kind = 'web' if web else '3D'

    def ask(V, q):
        """One request to the page. When the page itself answers with an error, say which effect and which options: its own
        words are a browser's ("Failed to execute 'drawImage' ..."), and the usual cause is a word too long for the scene."""
        try: return _B.ask(q)
        except RuntimeError as err:
            if not str(err).startswith('3D effect: '): raise          # the page is gone: that message says what to install
            said = str(err)[len('3D effect: '):].splitlines()[0][:200]
            raise RuntimeError(f'{kind} edit effect {name}: these options could not be drawn: {json.dumps(V)} ({said}). Its options are short lines of text '
                               f'(a word or two each) and colours such as "#D8321C"; library/_shared/edit-fx/catalog.json has an example.') from None

    def fx(img, progress, amount, frame, seed, props=None):
        o = dict(props or {})
        V = _options(o)
        h0, w0 = img.shape[:2]
        src = img if (w0, h0) == (W, H) else cv2.resize(img, (W, H), interpolation=cv2.INTER_AREA if w0 > W else cv2.INTER_CUBIC)
        M2 = _L.person_mask(img, frame)
        if M2.shape[:2] != (H, W): M2 = cv2.resize(M2, (W, H), interpolation=cv2.INTER_LINEAR)
        M2 = np.clip(M2.astype(np.float32), 0, 1)
        with _B.lock:
            key = (name, json.dumps(V, sort_keys=True), code)
            if _B.loaded != key or _B.proc is None or _B.proc.poll() is not None:
                info = ask(V, {'op': 'load', 'name': name, 'props': V}); _B.loaded = key; _B.duration = float(info['duration'])
            d = Path(_B.dir)
            cv2.imwrite(str(d / 'frame.jpg'), src, [cv2.IMWRITE_JPEG_QUALITY, 96])
            cv2.imwrite(str(d / 'person.png'), np.dstack([src, np.rint(M2 * 255).astype(np.uint8)]), [cv2.IMWRITE_PNG_COMPRESSION, 1])
            cv2.imwrite(str(d / 'mask.png'), np.rint(cv2.resize(M2, (W // 2, H // 2), interpolation=cv2.INTER_AREA) * 255).astype(np.uint8))
            cv2.imwrite(str(d / 'plate.jpg'), _plate(src, M2), [cv2.IMWRITE_JPEG_QUALITY, 92])
            _B.n += 1; out = d / 'out.jpg'
            ask(V, {'op': 'frame', 't': float(progress) * _B.duration, 'n': _B.n, 'head': _head(src, frame), 'out': str(out)})
            res = cv2.imread(str(out)).astype(np.float32)
        label = o.get('label')
        if isinstance(label, (str, int, float)) and not isinstance(label, bool) and str(label): res = _chip(res, str(label)[:TEXT], 1760, (255, 255, 255, 255))
        if (w0, h0) != (W, H): res = cv2.resize(res, (w0, h0), interpolation=cv2.INTER_AREA if w0 < W else cv2.INTER_CUBIC)
        base = img.astype(np.float32)
        return np.clip(np.rint(base + (res - base) * amount), 0, 255).astype(np.uint8)

    fx.__name__ = name; fx.takes_props = True
    return fx
