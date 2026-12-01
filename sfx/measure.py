#!/usr/bin/env python3
"""Measure SFX vs VO levels per scene, from the real mix.

    python3 sfx/measure.py out/.work/<name>.mix.wav out/.work/<name>.vo.wav timing.json

The SFX residual is mix - VO (the mixer adds the VO unchanged and sample-aligned; any
limiter gain reduction shows up as a tiny residual too). Levels are RMS in dBFS over
400 ms windows ("short-term"), gated to windows where that component is actually present
(> -55 dBFS), so silence does not drag the numbers down. "hit" = loudest 100 ms window of
the SFX residual relative to the VO's active level in the same scene.
"""
import json
import sys
import wave

import numpy as np

SR = 48000


def load(path):
    with wave.open(path, 'rb') as w:
        x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float64) / 32768
        return x.reshape(-1, w.getnchannels()).mean(1)


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x * x)) + 1e-9)


def windows(x, win):
    n = len(x) // win
    return np.array([rms_db(x[i * win:(i + 1) * win]) for i in range(n)])


def active(db, gate=-55):
    a = db[db > gate]
    return 10 * np.log10(np.mean(10 ** (a / 10))) if len(a) else float('-inf')


def main():
    mix, vo, timing = load(sys.argv[1]), load(sys.argv[2]), json.load(open(sys.argv[3]))
    n = min(len(mix), len(vo))
    mix, vo = mix[:n], vo[:n]
    sfx = mix - vo
    rows = []
    for seg in timing['segments']:
        win = seg.get('scene', seg)   # battery timing had scene windows; touch uses the sentence span
        a, b = int(win['start'] * SR), int(win['end'] * SR)
        v, s = vo[a:b], sfx[a:b]
        vdb = active(windows(v, int(0.4 * SR)))
        sdb = active(windows(s, int(0.4 * SR)))
        hit = windows(s, int(0.1 * SR)).max()
        rows.append((seg['id'], vdb, sdb, vdb - sdb, vdb - hit))
    print(f"{'scene':6} {'VO dB':>7} {'SFX dB':>7} {'VO-SFX':>7} {'VO-hit':>7}")
    for r in rows:
        print(f'{r[0]:6} {r[1]:7.1f} {r[2]:7.1f} {r[3]:7.1f} {r[4]:7.1f}')
    vdb = active(windows(vo, int(0.4 * SR)))
    sdb = active(windows(sfx, int(0.4 * SR)))
    print(f"{'all':6} {vdb:7.1f} {sdb:7.1f} {vdb - sdb:7.1f} {vdb - windows(sfx, int(0.1 * SR)).max():7.1f}")
    print(f'peak: mix {20 * np.log10(np.abs(mix).max()):.1f} dBFS, VO {20 * np.log10(np.abs(vo).max()):.1f} dBFS')


if __name__ == '__main__':
    main()
