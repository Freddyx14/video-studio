#!/usr/bin/env python3
"""Beat times of a music file, for snapping the showcase's zoom moments to the music.

  python beats.py music.wav [start_seconds] [max_seconds]   ->  prints JSON {"period": s, "bpm": n, "beats": [s, ...]}

Times are relative to `start` (where the music begins in the video). Onset envelope from short-time energy,
tempo from its autocorrelation (60-180 BPM), phase from the strongest offset. Plain numpy, no extra packages.
"""
import json, subprocess, sys
import numpy as np

RATE, HOP = 16000, 160


def main():
    path, start = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 0.0
    span = float(sys.argv[3]) if len(sys.argv) > 3 else 600.0
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(start), '-t', str(span), '-i', path, '-ac', '1', '-ar', str(RATE),
                          '-f', 's16le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    n = len(x) // HOP
    if n < 200: print(json.dumps({'period': None, 'bpm': None, 'beats': []})); return
    e = (x[:n * HOP].reshape(n, HOP) ** 2).sum(axis=1)
    lo = np.log1p(1000 * e); on = np.maximum(0, np.diff(lo, prepend=lo[0])); on -= on.mean()
    fps = RATE / HOP
    ac = np.correlate(on, on, 'full')[n - 1:]
    lags = np.arange(len(ac)) / fps
    ok = (lags >= 60 / 180) & (lags <= 60 / 60)
    period = float(lags[ok][np.argmax(ac[ok])])
    per = max(1, int(round(period * fps)))
    phase = int(np.argmax([on[o::per].sum() for o in range(per)])) / fps
    beats = [round(b, 3) for b in np.arange(phase, n / fps, period)]
    print(json.dumps({'period': round(period, 4), 'bpm': round(60 / period, 1), 'beats': beats}))


if __name__ == '__main__':
    main()
