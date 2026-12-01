#!/usr/bin/env python3
"""Mix a scene's SFX cues (and optional voice-over) into one 48 kHz stereo WAV.

    python3 sfx/mix.py cues.json out.wav [--vo voiceover.wav] [--stem sfx_only.wav]

cues.json = {"duration": 3.5, "cues": [ {cue}, ... ]}, written by render.mjs from
window.SCENE.sfx. A cue:
    name    library file sfx/<name>.wav                       (required)
    at      start time in seconds  -- or --
    end     time the sound should END (risers, slam whooshes)
    gain    dB (default 0)
    pitch   semitones (default 0)
    vary    random pitch spread in semitones, deterministic per cue (UI sounds: 0.3-0.8)
    pan     -1 (left) .. 1 (right)
    dur     trim to this length with a fade-out (`fade`, default 0.08 s)

Levels: without a voice-over the SFX bus peak is normalised to -12 dBFS. With a voice-over
the bus is levelled relative to the voice: a slow (400 ms) leveller moves it toward
SFX_UNDER_VO dB under the voice's active level (partially, so hits stay louder than
ambience), hits are capped at HIT_UNDER_VO dB under the voice, and a lookahead peak
limiter keeps the final mix under -1 dBFS without turning the voice down.
"""
import json
import os
import sys
import wave

import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
SFX_PEAK_DB = -12.0          # without a VO: SFX bus peak
SFX_UNDER_VO = 8.0           # with a VO: SFX short-term level this many dB under the voice (touch: lands ~11 dB under on average)
HIT_UNDER_VO = 8.5           # ...and no 100 ms hit louder than this under the voice
LEVEL_AMOUNT = 0.95          # how much of the level difference the leveller corrects (keeps dynamics)
CEILING_DB = -1.0


def read_wav(path):
    with wave.open(path, 'rb') as w:
        ch, width, sr, n = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
        raw = w.readframes(n)
    if width == 2:
        x = np.frombuffer(raw, '<i2').astype(np.float64) / 32768
    elif width == 3:
        b = np.frombuffer(raw, np.uint8).reshape(-1, 3)
        x = ((b[:, 0].astype(np.int32) | (b[:, 1].astype(np.int32) << 8) | (b[:, 2].astype(np.int32) << 16)) << 8 >> 8) / 8388608
    elif width == 4:
        x = np.frombuffer(raw, '<i4').astype(np.float64) / 2147483648
    else:
        raise ValueError(f'{path}: unsupported sample width {width}')
    x = x.reshape(-1, ch)
    if sr != SR:
        idx = np.arange(0, len(x), sr / SR)
        x = np.stack([np.interp(idx, np.arange(len(x)), x[:, c]) for c in range(ch)], 1)
    if ch == 1:
        x = np.repeat(x, 2, 1)
    return x[:, :2]


def write_wav(path, x):
    d = np.random.default_rng(0).uniform(-0.5, 0.5, x.shape) + np.random.default_rng(1).uniform(-0.5, 0.5, x.shape)
    pcm = np.clip(np.round(x * 32767 + d), -32768, 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def repitch(x, semis):
    if abs(semis) < 1e-6:
        return x
    r = 2 ** (semis / 12)
    idx = np.arange(0, len(x) - 1, r)
    return np.stack([np.interp(idx, np.arange(len(x)), x[:, c]) for c in range(2)], 1)


def envelope(x, attack=0.01, release=0.25):
    """Peak-ish envelope follower on a mono signal, vectorised per 1 ms block."""
    blk = SR // 1000
    m = np.abs(x).reshape(-1)
    n = len(m) // blk
    pk = m[: n * blk].reshape(n, blk).max(1)
    env = np.zeros(n)
    a, r = np.exp(-1 / (attack * 1000)), np.exp(-1 / (release * 1000))
    e = 0.0
    for i, v in enumerate(pk):
        e = a * e + (1 - a) * v if v > e else r * e + (1 - r) * v
        env[i] = e
    full = np.repeat(env, blk)
    return np.pad(full, (0, len(x) - len(full)), mode='edge')


def mix(spec, vo_path=None):
    dur = float(spec['duration'])
    n = int(round(dur * SR))
    bus = np.zeros((n, 2))
    cache = {}
    for i, c in enumerate(spec['cues']):
        name = c['name']
        if name not in cache:
            cache[name] = read_wav(os.path.join(HERE, f'{name}.wav'))
        x = cache[name]
        semis = c.get('pitch', 0.0)
        if c.get('vary'):
            semis += np.random.default_rng(1000 + i).uniform(-1, 1) * c['vary']
        x = repitch(x, semis) * 10 ** (c.get('gain', 0.0) / 20)
        if 'dur' in c:
            ln = min(len(x), int(c['dur'] * SR))
            x = x[:ln].copy()
            f = min(ln, int(c.get('fade', 0.08) * SR))
            x[ln - f:] *= np.linspace(1, 0, f)[:, None] ** 2
        pan = float(c.get('pan', 0.0))
        th = (pan + 1) * np.pi / 4
        x = x * np.array([np.cos(th), np.sin(th)]) * np.sqrt(2)
        start = c['end'] - len(x) / SR if 'end' in c else c['at']
        s = int(round(start * SR))
        a, b = max(0, s), min(n, s + len(x))
        if b > a:
            bus[a:b] += x[a - s: b - s]
    peak = np.max(np.abs(bus))
    if not vo_path:
        # no voice: classic bus normalisation, peak at SFX_PEAK_DB
        if peak > 0:
            bus *= 10 ** (SFX_PEAK_DB / 20) / peak
        return limit(bus), peak
    vo = read_wav(vo_path)[:n]
    vo = np.pad(vo, ((0, n - len(vo)), (0, 0)))
    bus = level_under_vo(bus, vo)
    return limit(vo + bus), peak


# ---------------------------------------------------------------- levelling under a voice-over
HOP = SR // 100                      # 10 ms analysis hop


def short_db(x, win_s):
    """Sliding RMS (dB) of a mono signal, one value per 10 ms hop, centred windows."""
    e = x * x
    c = np.concatenate([[0.0], np.cumsum(e)])
    half = int(win_s * SR / 2)
    idx = np.arange(0, len(x), HOP)
    a, b = np.clip(idx - half, 0, len(x)), np.clip(idx + half, 0, len(x))
    return 10 * np.log10((c[b] - c[a]) / np.maximum(b - a, 1) + 1e-12)


def active_db(db, gate):
    a = db[db > gate]
    return 10 * np.log10(np.mean(10 ** (a / 10))) if len(a) else -120.0


def smooth_gain(g_db, attack=0.04, release=0.25):
    """One-pole smoothing of a per-hop gain curve (fast down, slow up)."""
    out = np.empty_like(g_db)
    a, r = np.exp(-0.01 / attack), np.exp(-0.01 / release)
    v = g_db[0]
    for i, g in enumerate(g_db):
        k = a if g < v else r
        v = k * v + (1 - k) * g
        out[i] = v
    return out


def level_under_vo(bus, vo):
    """Bring the SFX to sit SFX_UNDER_VO dB under the voice (short-term, 400 ms), keeping part of
    their own dynamics (hits stay louder than ambience), then cap hits at HIT_UNDER_VO."""
    m = bus.mean(1)
    v_act = active_db(short_db(vo.mean(1), 0.4), -50)
    st = short_db(m, 0.4)
    present = st > st.max() - 48                       # never pump up silence / tails
    target = v_act - SFX_UNDER_VO
    corr = np.where(present, np.clip(LEVEL_AMOUNT * (target - st), -14, 22), 0.0)
    g = smooth_gain(corr, attack=0.08, release=0.35)
    gain = 10 ** (np.interp(np.arange(len(m)), np.arange(len(g)) * HOP, g) / 20)
    bus = bus * gain[:, None]
    # hit ceiling: no 100 ms window louder than HIT_UNDER_VO below the voice level
    hit = short_db(bus.mean(1), 0.1)
    over = np.minimum(0.0, (v_act - HIT_UNDER_VO) - hit)
    g2 = smooth_gain(over, attack=0.005, release=0.12)
    gain2 = 10 ** (np.interp(np.arange(len(m)), np.arange(len(g2)) * HOP, g2) / 20)
    return bus * gain2[:, None]


def limit(x):
    """Peak limiter at CEILING_DB (5 ms lookahead, 80 ms release): no clipping, no global
    gain change that would turn the voice down."""
    ceiling = 10 ** (CEILING_DB / 20)
    a = np.abs(x).max(1)
    need = np.minimum(1.0, ceiling / np.maximum(a, 1e-9))
    la = int(0.005 * SR)
    # lookahead: minimum over the next la samples (block-wise for speed)
    padded = np.concatenate([need, np.ones(la)])
    look = np.minimum.reduce([padded[k:k + len(need)] for k in range(0, la, 16)])
    rel = np.exp(-1 / (0.08 * SR))
    g = np.empty_like(look)
    v = 1.0
    for i in range(0, len(look), 64):                  # release in 64-sample steps (fast enough)
        blk = look[i:i + 64].min()
        v = blk if blk < v else 1 - (1 - v) * rel ** 64   # instant attack, exponential release
        g[i:i + 64] = np.minimum(v, look[i:i + 64])
    return x * g[:, None]


def main():
    args = sys.argv[1:]
    vo = None
    stem = None
    if '--vo' in args:
        k = args.index('--vo')
        vo = args[k + 1]
        del args[k:k + 2]
    if '--stem' in args:              # also write the SFX bus alone (for sync checks under a VO)
        k = args.index('--stem')
        stem = args[k + 1]
        del args[k:k + 2]
    if len(args) != 2:
        print(__doc__)
        sys.exit(1)
    with open(args[0]) as f:
        spec = json.load(f)
    out, raw_peak = mix(spec, vo)
    write_wav(args[1], out)
    if stem:
        bus, _ = mix(spec, None)
        write_wav(stem, bus)
    final = 20 * np.log10(max(np.max(np.abs(out)), 1e-9))
    lvl = f'levelled {SFX_UNDER_VO:.0f} dB under VO (hits >= {HIT_UNDER_VO:.0f} dB under)' if vo else f'bus peak -> {SFX_PEAK_DB:.0f} dBFS'
    print(f'  sfx: {len(spec["cues"])} cues, {lvl}, final peak {final:.1f} dBFS')


if __name__ == '__main__':
    main()
