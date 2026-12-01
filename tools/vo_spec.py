#!/usr/bin/env python3
"""Spectrogram strip of a VO window with a time grid (thin = 0.1 s, bright = 0.5 s, red = candidate times).
   python3 tools/vo_spec.py vo/touch.mp3 start end out.png [t1,t2,...]"""
import subprocess, sys
import numpy as np
SR = 16000
f, a, b, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
marks = [float(v) for v in sys.argv[5].split(',')] if len(sys.argv) > 5 else []
raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a), '-t', str(b - a), '-i', f, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
x = np.frombuffer(raw, '<i2').astype(np.float64) / 32768
PX = 500  # px per second
hop = SR // PX; win = 512
cols = (len(x) - win) // hop
w = np.hanning(win)
S = np.array([np.abs(np.fft.rfft(x[i * hop:i * hop + win] * w)) for i in range(cols)]).T  # (257, cols)
S = 20 * np.log10(S + 1e-6); S = np.clip((S - S.max() + 70) / 70, 0, 1)
S = S[::-1]  # low freq at bottom
H = S.shape[0] * 2
img = np.repeat(S, 2, 0)
# waveform envelope band (120 px) below
env = np.array([np.abs(x[i * hop:i * hop + hop]).max() for i in range(cols)])
wave = np.zeros((120, cols))
for i, v in enumerate(env):
    h = int(min(1, v / (env.max() + 1e-9)) * 60)
    wave[60 - h:60 + h, i] = 1
rgb = np.stack([img, img * 0.8, img * 0.5], -1)
wv = np.stack([wave * 0.24, wave * 0.86, wave], -1)
rgb = np.concatenate([rgb, wv], 0)
for k in range(int(np.ceil(a * 10)), int(b * 10) + 1):
    c = int((k / 10 - a) * PX)
    if 0 <= c < cols:
        rgb[:, c] = [0.35, 0.35, 0.35] if k % 5 else [1, 1, 1]
for m in marks:
    c = int((m - a) * PX)
    if 0 <= c < cols - 2: rgb[:, c:c + 3] = [1, 0.1, 0.1]
data = (rgb * 255).astype(np.uint8)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{cols}x{data.shape[0]}', '-i', '-', out], input=data.tobytes())
print(out, cols, 'px', f'{a}-{b}s')
