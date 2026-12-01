#!/usr/bin/env python3
"""Frame-level QA on a rendered video.
   python3 tools/qa-frames.py out/touch_preview.mp4 [qa/touch]
 - loop: mean abs difference frame 0 vs last frame (and vs a mid frame for scale), side-by-side PNG
 - static: longest run of consecutive frames whose difference is below the threshold (must be < 0.5 s)
"""
import subprocess, sys, os
import numpy as np
v = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else 'qa/touch'
os.makedirs(out, exist_ok=True)
W, H = 135, 240
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-vf', f'scale={W}:{H}:flags=area,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
F = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
n = len(F)
d = np.abs(np.diff(F, axis=0)).mean(axis=(1, 2))
print(f'frames {n}')
# static runs
TH = 0.12
run = best = 0; best_end = 0
for i, x in enumerate(d):
    run = run + 1 if x < TH else 0
    if run > best: best, best_end = run, i + 1
print(f'static: longest run of near-identical frames = {best} frames ({best / 30:.2f} s) ending at frame {best_end}  [threshold {TH} grey levels]  -> {"PASS" if best < 15 else "FAIL"}')
print(f'per-frame motion: min {d.min():.3f}  median {np.median(d):.3f}  max {d.max():.2f} (frame {int(d.argmax()) + 1})')
# loop
l = np.abs(F[0] - F[-1]).mean(); m = np.abs(F[0] - F[n // 2]).mean()
print(f'loop: |frame0 - last| = {l:.2f} grey levels (vs |frame0 - mid| = {m:.2f})')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', v, '-vf', f"select='eq(n\\,0)+eq(n\\,{n - 1})',scale=432:768,tile=2x1:padding=8:color=0x05070D", '-frames:v', '1', '-update', '1', f'{out}/loop_first_last.png'])
print(f'-> {out}/loop_first_last.png')
