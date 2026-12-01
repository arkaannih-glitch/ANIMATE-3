#!/usr/bin/env python3
"""Syllable-onset candidates in a VO, per sentence window.
   python3 tools/vo_onsets.py vo/touch.mp3 start end [start end ...]
Decodes with ffmpeg, 5 ms hop RMS in the 300-4000 Hz speech band, prints rises (local minimum ->
peak >= 6 dB) as onset times. Used to place keyword onsets; verify with qa-strip.mjs."""
import subprocess, sys
import numpy as np
SR = 16000
f = sys.argv[1]
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
x = np.frombuffer(raw, '<i2').astype(np.float64) / 32768
X = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR)
X[(fr < 300) | (fr > 4000)] = 0
x = np.fft.irfft(X, len(x))
hop = SR // 200
n = len(x) // hop
e = np.sqrt(np.mean(x[:n * hop].reshape(n, hop) ** 2, 1) + 1e-12)
db = 20 * np.log10(e)
db = np.convolve(db, np.ones(4) / 4, 'same')
args = list(map(float, sys.argv[2:]))
for a, b in zip(args[::2], args[1::2]):
    i0, i1 = int(a * 200), int(b * 200)
    seg = db[i0:i1]
    out = []
    i = 1
    lo = i0
    while i < len(seg) - 1:
        # find local min then the next peak
        j = i
        while j < len(seg) - 1 and seg[j + 1] <= seg[j]: j += 1
        mn = j
        while j < len(seg) - 1 and seg[j + 1] >= seg[j]: j += 1
        pk = j
        if seg[pk] - seg[mn] >= 6 and seg[pk] > seg.max() - 22:
            # onset = first point after min within 3 dB of the min rising edge midpoint
            thr = seg[mn] + 0.3 * (seg[pk] - seg[mn])
            k = mn
            while seg[k] < thr: k += 1
            out.append(f'{(i0 + k) / 200:.3f}')
        i = max(j, i + 1)
    print(f'{a:.2f}-{b:.2f}: ' + ' '.join(out))
