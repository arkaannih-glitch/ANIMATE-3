#!/usr/bin/env python3
"""Forbidden-hue scan: saturated cyan (hue 175-200, S>60%) and purple (hue 260-290, S>60%) pixels.
   python3 tools/qa-colors.py out/touch_preview.mp4 [every_n_frames=5]
Prints the worst frames and the overall max fraction. Pixels must also be reasonably bright (V>25%)
to count (dark noise has unstable hue). PASS if every sampled frame has < 0.1 % of such pixels."""
import subprocess, sys
import numpy as np
v = sys.argv[1]; step = int(sys.argv[2]) if len(sys.argv) > 2 else 5
W, H = 270, 480
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-vf', f"select='not(mod(n\\,{step}))',scale={W}:{H}:flags=area,format=rgb24", '-fps_mode', 'passthrough', '-f', 'rawvideo', '-'], capture_output=True).stdout
F = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32) / 255
mx, mn = F.max(-1), F.min(-1)
d = mx - mn + 1e-9
r, g, b = F[..., 0], F[..., 1], F[..., 2]
h = np.where(mx == r, (g - b) / d % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
s = d / (mx + 1e-9)
ok = (s > 0.6) & (mx > 0.25)
cyan = (ok & (h >= 175) & (h <= 200)).mean(axis=(1, 2))
purple = (ok & (h >= 260) & (h <= 290)).mean(axis=(1, 2))
worst = np.argsort(-(cyan + purple))[:5]
for i in worst:
    print(f'frame {i * step:5d} ({i * step / 30:5.2f}s)  cyan {cyan[i] * 100:.3f}%  purple {purple[i] * 100:.3f}%')
mxp = max(cyan.max(), purple.max())
print(f'max over {len(F)} sampled frames: cyan {cyan.max() * 100:.3f}%  purple {purple.max() * 100:.3f}%  -> {"PASS" if mxp < 0.001 else "FAIL"}')
