#!/usr/bin/env python3
"""Replace a time range of a finished video with the same range from a new render, without
re-encoding the rest.

    python3 splice.py BASE.mp4 NEW.mp4 OUT.mp4 --video A,B --audio A,B \
        --base-wav base.mix.lufs.wav --new-wav new.mix.lufs.wav

Video: frames [A, B) come from NEW, everything else is BASE's bitstream, copied untouched.
A and B must be keyframes (IDR) in BOTH files (x264 here uses closed GOPs), so the cut is
exact and lossless; the script refuses otherwise. Frames outside [A, B) decode bit-identical
to BASE.
Audio: the final (pre-AAC) PCM of BASE outside [A, B] seconds, NEW's inside, joined with
10 ms equal-power crossfades, then encoded once to AAC 192k / 48 kHz like render.mjs.
"""
import json
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np

FPS = 30
SR = 48000


def run(*cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def keyframes(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'frame=key_frame',
                          '-of', 'csv=p=0', path], check=True, capture_output=True, text=True).stdout.split()
    return {i for i, k in enumerate(out) if k.strip() == '1'}, len(out)


def load_wav(path):
    with wave.open(path, 'rb') as w:
        ch = w.getnchannels()
        x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float64) / 32768
    return x.reshape(-1, ch)


def save_wav(path, x):
    with wave.open(path, 'wb') as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(np.clip(np.round(x * 32768), -32768, 32767).astype('<i2').tobytes())


def splice_audio(base, new, a, b, fade=0.010):
    n = min(len(base), len(new))
    base, new = base[:n], new[:n]
    t = np.arange(n) / SR
    f = int(fade * SR)
    w = np.zeros(n)                                 # weight of NEW
    ia, ib = int(a * SR), int(b * SR)
    w[ia:ib] = 1
    ramp = np.sin(0.5 * np.pi * np.arange(f) / f)  # equal-power
    w[ia - f:ia] = ramp
    w[ib:ib + f] = ramp[::-1]
    wb = np.sqrt(1 - w * w)
    return base * wb[:, None] + new * w[:, None]


def main():
    args = sys.argv[1:]
    base, new, out = args[:3]
    opt = {args[i]: args[i + 1] for i in range(3, len(args), 2)}
    va, vb = map(int, opt['--video'].split(','))
    aa, ab = map(float, opt['--audio'].split(','))
    kb, nb = keyframes(base)
    kn, nn = keyframes(new)
    if nb != nn:
        sys.exit(f'frame counts differ: {nb} vs {nn}')
    for k in (va, vb):
        if k not in kb or k not in kn:
            sys.exit(f'frame {k} is not a keyframe in both files (base {sorted(kb)}, new {sorted(kn)})')
    tmp = tempfile.mkdtemp()
    # video: three stream-copied pieces, cut exactly on the shared keyframes
    pieces = [(base, 0, va), (new, va, vb), (base, vb, nb)]
    names = []
    for i, (src, f0, f1) in enumerate(pieces):
        # the segment muxer splits a stream copy exactly at the given keyframes: s{i}_0 = [0, A),
        # s{i}_1 = [A, B), s{i}_2 = [B, end); piece i keeps its own part
        run('ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-map', '0:v', '-c', 'copy', '-f', 'segment',
            '-segment_frames', f'{va},{vb}', '-reset_timestamps', '1', os.path.join(tmp, f's{i}_%d.mp4'))
        names.append(os.path.join(tmp, f's{i}_{i}.mp4'))
    lst = os.path.join(tmp, 'list.txt')
    with open(lst, 'w') as fh:
        for n in names:
            fh.write(f"file '{n}'\n")
    vid = os.path.join(tmp, 'video.mp4')
    run('ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', vid)
    # audio: PCM splice, one AAC encode
    wav = os.path.join(tmp, 'mix.wav')
    save_wav(wav, splice_audio(load_wav(opt['--base-wav']), load_wav(opt['--new-wav']), aa, ab))
    dur = nb / FPS
    run('ffmpeg', '-y', '-loglevel', 'error', '-i', vid, '-i', wav, '-map', '0:v', '-map', '1:a',
        '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-af', 'apad', '-t', str(dur),
        '-movflags', '+faststart', out)
    print(json.dumps({'out': out, 'video_from_new': [va, vb], 'audio_from_new_s': [aa, ab], 'frames': nb}))


if __name__ == '__main__':
    main()
