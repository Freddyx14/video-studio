#!/usr/bin/env python3
"""Writes example-music.wav: an original, synthesized 100 BPM beat (kick, snare, hats, a bass line) for the example spec.
Nothing sampled or downloaded. Use your own licensed track in a real showcase ("music": {"file": ...}).

  python make_example_music.py [out.wav] [seconds]
"""
import sys, wave
import numpy as np

SR, BPM = 44100, 100


def env(n, decay): return np.exp(-np.arange(n) / (SR * decay))


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else 'example-music.wav'
    secs = float(sys.argv[2]) if len(sys.argv) > 2 else 24
    n = int(SR * secs); mix = np.zeros(n, np.float32); beat = 60 / BPM
    rng = np.random.default_rng(7)

    def add(at, sig):
        i = int(at * SR); j = min(n, i + len(sig))
        if i < n: mix[i:j] += sig[:j - i]

    k = int(.35 * SR); t = np.arange(k) / SR
    kick = np.sin(2 * np.pi * (48 + 90 * np.exp(-t * 28)) * t) * env(k, .12) * .9
    s = int(.22 * SR); snare = (rng.standard_normal(s) * env(s, .05) * .35 + np.sin(2 * np.pi * 190 * np.arange(s) / SR) * env(s, .04) * .25).astype(np.float32)
    h = int(.05 * SR); hat = (np.diff(rng.standard_normal(h + 1)) * env(h, .012) * .12).astype(np.float32)
    notes = [41.2, 41.2, 49.0, 36.7]          # E1, E1, G1, D1: one per bar
    bars = int(secs / (4 * beat)) + 1
    for b in range(bars):
        f = notes[b % len(notes)]
        for q in range(4):
            at = (b * 4 + q) * beat
            add(at, kick if q in (0, 2) else snare)
            if q == 2: add(at + beat * .75, kick * .6)
            for e in range(2): add(at + e * beat / 2, hat * (1 if e else .6))
            L = int(beat * .9 * SR); tt = np.arange(L) / SR
            bass = (np.sign(np.sin(2 * np.pi * f * tt)) * .5 + np.sin(2 * np.pi * f * 2 * tt) * .3) * env(L, .25) * .16
            add(at, bass.astype(np.float32))
    fade = int(SR * 1.2); mix[-fade:] *= np.linspace(1, 0, fade)
    mix /= max(1e-6, np.abs(mix).max()) / .8
    with wave.open(out, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
    print(f'Wrote {out}: {secs:.0f} s at {BPM} BPM')


if __name__ == '__main__':
    main()
