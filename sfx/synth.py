#!/usr/bin/env python3
"""Synthesise the SFX library into sfx/*.wav (numpy only, fully deterministic).

    python3 sfx/synth.py            # regenerate everything

Design rules (see CLAUDE.md, "Sound design"):
  * impacts are built from layers: transient (impact_click) + body (impact_body)
    + tail (impact_tail, short reverb) + sub (sub_drop). Cue them together.
  * whooshes are swept band-passed noise; *_in sweeps up (arriving), *_out sweeps down.
  * UI sounds (tick, pop, blip) are tiny; the mixer varies their pitch per cue.
  * every file is peak-normalised to -6 dBFS; final levels are set per cue and the
    SFX bus is normalised to -12 dBFS in mix.py.
"""
import os
import wave
import zlib

import numpy as np

SR = 48000
OUT = os.path.dirname(os.path.abspath(__file__))
PEAK_DB = -6.0


# ----------------------------------------------------------------------------- helpers
def t_axis(dur):
    return np.arange(int(dur * SR)) / SR


def rng(seed):
    return np.random.default_rng(seed)


def env_exp(t, tau, attack=0.002):
    a = np.clip(t / attack, 0, 1) if attack > 0 else 1.0
    return a * np.exp(-t / tau)


def fade(x, fin=0.002, fout=0.01):
    n_in, n_out = int(fin * SR), int(fout * SR)
    y = x.copy()
    if n_in:
        y[:n_in] *= np.linspace(0, 1, n_in) ** 2
    if n_out:
        y[-n_out:] *= np.linspace(1, 0, n_out) ** 2
    return y


def sweep_phase(f):
    """Phase for an instantaneous-frequency array (Hz)."""
    return 2 * np.pi * np.cumsum(f) / SR


def fft_filter(x, lo=None, hi=None, slope=1.5):
    """Zero-phase band filter with soft (Butterworth-like) edges."""
    n = len(x)
    X = np.fft.rfft(x, n * 2)
    f = np.fft.rfftfreq(n * 2, 1 / SR)
    m = np.ones_like(f)
    if hi:
        m *= 1 / np.sqrt(1 + (f / hi) ** (2 * slope))
    if lo:
        m *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * slope))
    return np.fft.irfft(X * m)[:n]


def svf_bandpass(x, fc, q=1.0):
    """Time-varying state-variable band-pass; fc may be an array (Hz)."""
    fc = np.broadcast_to(np.asarray(fc, dtype=float), x.shape)
    g = np.tan(np.pi * np.clip(fc, 20, SR * 0.45) / SR)
    k = 1.0 / q
    a1 = 1 / (1 + g * (g + k))
    a2 = g * a1
    a3 = g * a2
    y = np.empty_like(x)
    ic1 = ic2 = 0.0
    for n in range(len(x)):
        v3 = x[n] - ic2
        v1 = a1[n] * ic1 + a2[n] * v3
        v2 = ic2 + a2[n] * ic1 + a3[n] * v3
        ic1 = 2 * v1 - ic1
        ic2 = 2 * v2 - ic2
        y[n] = v1
    return y


def reverb(x, dur=1.0, decay=0.35, predelay=0.012, lp=5000, hp=150, seed=1):
    """Short algorithmic room: early reflections + exponentially decaying noise IR (FFT convolve)."""
    t = t_axis(dur)
    ir = rng(seed).standard_normal(len(t)) * np.exp(-t / decay)
    ir = fft_filter(ir, lo=hp, hi=lp)
    for d, g in [(0.007, 0.5), (0.013, 0.35), (0.021, 0.28), (0.029, 0.2)]:
        ir[int(d * SR)] += g * np.max(np.abs(ir))
    ir = np.concatenate([np.zeros(int(predelay * SR)), ir])
    n = len(x) + len(ir) - 1
    y = np.fft.irfft(np.fft.rfft(x, n * 1) * np.fft.rfft(ir, n * 1), n)
    return y / (np.max(np.abs(y)) + 1e-9)


def soft(x, drive=1.5):
    return np.tanh(drive * x) / np.tanh(drive)


def normalize(x, peak_db=PEAK_DB):
    p = np.max(np.abs(x))
    return x if p == 0 else x * (10 ** (peak_db / 20) / p)


def write(name, x):
    x = normalize(fade(np.asarray(x, dtype=float), 0.0005, 0.006))
    d = rng(zlib.crc32(name.encode())).uniform(-0.5, 0.5, len(x)) + rng(7).uniform(-0.5, 0.5, len(x))  # TPDF dither
    pcm = np.clip(np.round(x * 32767 + d), -32768, 32767).astype('<i2')
    with wave.open(os.path.join(OUT, f'{name}.wav'), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f'  {name:16s} {len(x) / SR:5.2f}s')


# ----------------------------------------------------------------------------- UI
def tick():
    t = t_axis(0.06)
    click = fft_filter(rng(1).standard_normal(len(t)), lo=2500) * env_exp(t, 0.0018, 0.0002)
    ping = np.sin(2 * np.pi * 3150 * t) * env_exp(t, 0.007, 0.0003)
    ping += 0.4 * np.sin(2 * np.pi * 6300 * t) * env_exp(t, 0.003, 0.0003)
    return 0.6 * click + ping


def pop():
    t = t_axis(0.16)
    f = 430 + 300 * np.exp(-t / 0.018)
    body = np.sin(sweep_phase(f)) * env_exp(t, 0.04, 0.0015)
    body += 0.18 * np.sin(2 * sweep_phase(f)) * env_exp(t, 0.02, 0.0015)
    click = fft_filter(rng(2).standard_normal(len(t)), lo=3000) * env_exp(t, 0.0015, 0.0002)
    return soft(body, 1.2) + 0.15 * click


def pop_big():
    t = t_axis(0.35)
    f = 150 + 260 * np.exp(-t / 0.03)
    body = np.sin(sweep_phase(f)) * env_exp(t, 0.09, 0.002)
    puff = fft_filter(rng(3).standard_normal(len(t)), lo=200, hi=2500) * env_exp(t, 0.03, 0.002)
    click = fft_filter(rng(4).standard_normal(len(t)), lo=2500) * env_exp(t, 0.002, 0.0002)
    return soft(body + 0.35 * puff, 1.6) + 0.2 * click


def blip():
    t = t_axis(0.13)
    e = env_exp(t, 0.045, 0.003)
    return (np.sin(2 * np.pi * 1320 * t) + 0.5 * np.sin(2 * np.pi * 1980 * t) + 0.15 * np.sin(2 * np.pi * 2640 * t)) * e


# ----------------------------------------------------------------------------- whooshes
def whoosh(dur, f0, f1, peak_at, q, seed, low=0.0):
    t = t_axis(dur)
    p = t / dur
    fc = f0 * (f1 / f0) ** p
    n = rng(seed).standard_normal(len(t))
    y = svf_bandpass(n, fc, q) + 0.5 * svf_bandpass(n, fc * 1.9, q * 1.4)
    rise = np.clip(p / peak_at, 0, 1) ** 2.2
    fall = np.clip((1 - p) / (1 - peak_at), 0, 1) ** 1.3 if peak_at < 1 else np.ones_like(p)
    y *= np.minimum(rise, fall)
    if low:
        y += low * np.sin(sweep_phase(fc * 0.12)) * np.minimum(rise, fall)
    return y


def whoosh_in():
    return whoosh(0.42, 380, 2800, 0.82, 1.3, 11)


def whoosh_out():
    return whoosh(0.42, 2600, 320, 0.22, 1.3, 12)


def whoosh_tiny():
    return whoosh(0.16, 1300, 4600, 0.75, 1.6, 13)


def whoosh_slam():
    # heavy pass that peaks at the very end: end-align it to the impact
    return whoosh(0.34, 180, 1900, 1.0, 0.9, 14, low=0.6)


# ----------------------------------------------------------------------------- impact layers
def impact_click():
    t = t_axis(0.05)
    n = fft_filter(rng(21).standard_normal(len(t)), lo=1500, hi=12000) * env_exp(t, 0.004, 0.0002)
    s = np.sin(2 * np.pi * 1750 * t) * env_exp(t, 0.008, 0.0002)
    return n + 0.6 * s


def impact_body():
    t = t_axis(0.75)
    f = 44 + 120 * np.exp(-t / 0.04)
    body = np.sin(sweep_phase(f)) * env_exp(t, 0.19, 0.0015)
    knock = fft_filter(rng(22).standard_normal(len(t)), hi=420) * env_exp(t, 0.03, 0.001)
    return soft(body + 0.8 * knock, 2.2)


def impact_tail():
    # reverb input = noise transient + body only (a tonal ping would ring metallic in the tail)
    tc = t_axis(0.05)
    click = fft_filter(rng(24).standard_normal(len(tc)), lo=1200, hi=9000) * env_exp(tc, 0.006, 0.0002)
    dry = np.concatenate([click * 0.6, np.zeros(int(0.02 * SR))])
    body = impact_body()
    dry = np.pad(dry, (0, len(body) - len(dry))) + 0.5 * body
    wet = reverb(fft_filter(dry, lo=180), dur=1.0, decay=0.28, lp=4500, hp=200, seed=23)
    return wet[: int(1.1 * SR)]


def sub_drop():
    t = t_axis(1.3)
    f = 31 + 34 * np.exp(-t / 0.35)
    return soft(np.sin(sweep_phase(f)) * env_exp(t, 0.42, 0.004), 1.3)


def beat():
    t = t_axis(0.38)
    f = 52 + 50 * np.exp(-t / 0.03)
    body = np.sin(sweep_phase(f)) * env_exp(t, 0.085, 0.002)
    knock = fft_filter(rng(31).standard_normal(len(t)), hi=900) * env_exp(t, 0.012, 0.0008)
    return soft(body + 0.4 * knock, 1.8)


# ----------------------------------------------------------------------------- tonal / thematic
def riser():
    dur = 1.4
    t = t_axis(dur)
    p = t / dur
    f = 170 * (4.2 ** (p ** 1.4))
    ph = sweep_phase(f)
    tone = sum(np.sin(k * ph) / k for k in range(1, 7))
    trem = 0.75 + 0.25 * np.sin(sweep_phase(4 + 16 * p ** 2))
    air = svf_bandpass(rng(41).standard_normal(len(t)), 300 * (16 ** p), 0.9)
    y = (0.55 * fft_filter(tone, hi=5000) * trem + 0.8 * air) * (p ** 2.3)
    return fade(y, 0.05, 0.008)


def charge_up():
    dur = 1.12
    t = t_axis(dur)
    p = t / dur
    f = 105 * (4.4 ** (p ** 1.15)) * (1 + 0.006 * np.sin(2 * np.pi * 6.5 * t))
    ph = sweep_phase(f)
    saw = sum(np.sin(k * ph) / k for k in range(1, 10))
    sweep = np.zeros_like(saw)
    # band-pass the saw with a cutoff that opens as the battery fills
    sweep = svf_bandpass(saw, 400 + 3200 * p ** 1.3, 0.8) + 0.3 * saw
    buzz = 0.08 * fft_filter(rng(42).standard_normal(len(t)), lo=3000) * (0.5 + 0.5 * np.sin(2 * np.pi * 37 * t))
    amp = np.clip(t / 0.06, 0, 1) * (0.55 + 0.45 * p)
    return fade((sweep + buzz) * amp, 0.01, 0.04)


def zap(dur=0.5, seed=51, chirp=True):
    t = t_axis(dur)
    r = rng(seed)
    ph = 2 * np.pi * 96 * t
    square = sum(np.sin(k * ph) / k for k in range(1, 16, 2))
    gate = np.zeros_like(t)
    pos = 0
    while pos < len(t):  # random crackle bursts
        ln = int(r.uniform(0.004, 0.022) * SR)
        gate[pos:pos + ln] = r.uniform(0.3, 1.0) if r.random() < 0.7 else 0.05
        pos += ln + int(r.uniform(0.0, 0.012) * SR)
    gate = fft_filter(gate, hi=400)
    sizzle = fft_filter(r.standard_normal(len(t)), lo=2500, hi=11000)
    y = (0.7 * square + 0.6 * sizzle) * gate * env_exp(t, dur * 0.3, 0.001)
    if chirp:
        tc = t[: int(0.07 * SR)]
        c = np.sin(sweep_phase(2600 * (0.12 ** (tc / 0.07)))) * env_exp(tc, 0.03, 0.0005)
        y[: len(c)] += 0.9 * c
    return y


def hum():
    t = t_axis(2.6)
    ph = 2 * np.pi * 100 * t
    flutter = 1 + 0.25 * np.sin(2 * np.pi * 0.5 * t) + 0.15 * np.sin(2 * np.pi * 3.1 * t)
    tone = (np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.35 * np.sin(3 * ph) + 0.15 * np.sin(5 * ph)) * flutter
    crackle = fft_filter(rng(61).standard_normal(len(t)), lo=4000) * (rng(62).random(len(t)) < 0.002)
    return fade(tone + 3 * crackle, 0.15, 0.3)


def electric_rise():
    """Electrical buzz that climbs for ~1.2 s: mains-like harmonics gliding up, crackle density
    and a band-pass opening with the charge. Pairs with charge_up + riser on charging moments."""
    dur = 1.25
    t = t_axis(dur)
    p = t / dur
    f = 55 * (3.2 ** (p ** 1.3))
    ph = sweep_phase(f)
    buzz = sum(np.sin(k * ph) * (1 / k if k % 2 else 0.5 / k) for k in range(1, 14))
    trem = 0.7 + 0.3 * np.sin(sweep_phase(10 + 26 * p ** 2))
    body = svf_bandpass(buzz, 250 + 2600 * p ** 1.5, 0.7) + 0.35 * fft_filter(buzz, hi=900)
    r = rng(71)
    crackle = fft_filter(r.standard_normal(len(t)), lo=2500, hi=10000) * (r.random(len(t)) < 0.002 + 0.02 * p ** 2)
    crackle = fft_filter(crackle, hi=9000) * 6
    amp = np.clip(t / 0.08, 0, 1) * (0.35 + 0.65 * p ** 1.2)
    return fade((body * trem + crackle) * amp, 0.01, 0.03)


# ----------------------------------------------------------------------------- touch video
def tap():
    """Fingertip / sausage on glass: soft knock + tiny glassy click (no ring)."""
    t = t_axis(0.12)
    knock = np.sin(sweep_phase(260 * np.exp(-t / 0.02) + 140)) * env_exp(t, 0.022, 0.0008)
    click = fft_filter(rng(61).standard_normal(len(t)), lo=1800, hi=7000) * env_exp(t, 0.004, 0.0002)
    return soft(knock + 0.35 * click, 1.4)


def ripple():
    """Capacitive 'hit' shimmer: two detuned sines gliding up, short."""
    t = t_axis(0.38)
    f = 900 + 700 * (1 - np.exp(-t / 0.08))
    y = np.sin(sweep_phase(f)) + 0.6 * np.sin(sweep_phase(f * 1.503))
    return y * env_exp(t, 0.11, 0.004) * (1 + 0.25 * np.sin(2 * np.pi * 23 * t))


def thud():
    """Muffled glove tap: low, padded, no high end."""
    t = t_axis(0.25)
    body = np.sin(sweep_phase(120 * np.exp(-t / 0.05) + 60)) * env_exp(t, 0.06, 0.002)
    pad = fft_filter(rng(62).standard_normal(len(t)), hi=700) * env_exp(t, 0.03, 0.002)
    return soft(body + 0.5 * pad, 1.8)


def nope():
    """Two short descending low blips (denied)."""
    t = t_axis(0.3)
    y = np.zeros_like(t)
    for k, (f, t0) in enumerate([(420, 0.0), (300, 0.12)]):
        tt = np.clip(t - t0, 0, None)
        y += (t >= t0) * (np.sign(np.sin(2 * np.pi * f * tt)) * 0.35 + np.sin(2 * np.pi * f * tt)) * env_exp(tt, 0.05, 0.002)
    return fft_filter(y, hi=3000)


def wind():
    """Night ambience: slow band-passed noise swells (seamless enough to trim with fades)."""
    t = t_axis(7.0)
    n = rng(63).standard_normal(len(t))
    fc = 500 + 260 * np.sin(2 * np.pi * 0.17 * t) + 140 * np.sin(2 * np.pi * 0.41 * t + 1)
    y = svf_bandpass(n, fc, 0.8)
    return fade(y * (0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * t + 0.5)), 0.6, 0.6)


def rain():
    """Rain bed: pink-ish hiss + dense tiny droplets."""
    t = t_axis(5.2)
    r = rng(64)
    hiss = fft_filter(r.standard_normal(len(t)), lo=1200, hi=9000) * 0.25
    drops = np.zeros_like(t)
    for _ in range(420):
        i = r.integers(0, len(t) - 2000)
        f = r.uniform(1800, 4200)
        tt = t[: 1200]
        drops[i:i + 1200] += r.uniform(0.2, 1) * np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.004)
    return fade(hiss + 0.5 * drops, 0.4, 0.4)


def drip():
    """One drop landing on glass: pitched 'plip' (rising), tiny."""
    t = t_axis(0.12)
    f = 1100 + 1500 * (1 - np.exp(-t / 0.012))
    return np.sin(sweep_phase(f)) * env_exp(t, 0.025, 0.0006)


def glitch():
    """Stuttery digital buzz: gated square bursts + bit-crushed noise, 0.4 s."""
    t = t_axis(0.42)
    r = rng(65)
    gate = (np.floor(t * 38) % 2 == 0) * (r.uniform(0.3, 1, int(0.42 * 38) + 2)[np.floor(t * 38).astype(int)])
    sq = np.sign(np.sin(2 * np.pi * 180 * t * (1 + 0.5 * np.floor(t * 12) % 3)))
    crush = np.round(fft_filter(r.standard_normal(len(t)), lo=800) * 4) / 4
    return fade((0.6 * sq + 0.5 * crush) * gate, 0.002, 0.03)


def lock():
    """Crosshair lock-on: quick two-note up blip."""
    t = t_axis(0.16)
    f = np.where(t < 0.05, 1500, 2250)
    return (np.sin(sweep_phase(f)) + 0.3 * np.sin(sweep_phase(2 * f))) * env_exp(t, 0.05, 0.001)


def strike():
    """Marker strike-through: short bright scratch sweep."""
    t = t_axis(0.22)
    n = rng(66).standard_normal(len(t))
    y = svf_bandpass(n, 1800 + 4000 * t / 0.22, 2.0)
    return y * env_exp(t, 0.09, 0.01)


def radar():
    """CRT radar ping: soft sine with a short echo tail."""
    t = t_axis(0.9)
    y = np.sin(2 * np.pi * 1180 * t) * env_exp(t, 0.09, 0.003)
    y += 0.35 * np.roll(y, int(0.16 * SR)) + 0.15 * np.roll(y, int(0.32 * SR))
    return fft_filter(y, hi=4000)


def crt_on():
    """CRT power-on: thump + 15 kHz-ish whine settling down + static fizz."""
    t = t_axis(0.8)
    thump = np.sin(sweep_phase(90 * np.exp(-t / 0.08) + 40)) * env_exp(t, 0.12, 0.003)
    whine = np.sin(sweep_phase(9000 - 3000 * (1 - np.exp(-t / 0.2)))) * env_exp(t, 0.25, 0.02) * 0.12
    fizz = fft_filter(rng(67).standard_normal(len(t)), lo=2000) * env_exp(t, 0.18, 0.005) * 0.4
    return soft(thump + whine + fizz, 1.5)


def crt_off():
    """CRT power-off: falling zip + fizz."""
    t = t_axis(0.45)
    zipf = np.sin(sweep_phase(2400 * np.exp(-t / 0.08) + 80)) * env_exp(t, 0.12, 0.002)
    fizz = fft_filter(rng(68).standard_normal(len(t)), lo=1500) * env_exp(t, 0.08, 0.002) * 0.4
    return zipf + fizz


# ----------------------------------------------------------------------------- maker-desk foley (physical, not digital)
def _scribble(strokes, seed):
    """Ballpoint on paper/glass: band-passed noise, amplitude follows pen speed per stroke."""
    dur = sum(d for d, _ in strokes) + 0.12
    t = t_axis(dur)
    n = fft_filter(rng(seed).standard_normal(len(t)), lo=1800, hi=7000)
    grit = fft_filter(rng(seed + 1).standard_normal(len(t)), lo=4000) * (rng(seed + 2).random(len(t)) > 0.985)
    env = np.zeros_like(t)
    t0 = 0.0
    for d, gap in strokes:
        u = np.clip((t - t0) / d, 0, 1)
        env += ((t >= t0) & (t < t0 + d)) * np.sin(np.pi * u) ** 0.6 * (0.8 + 0.2 * np.sin(2 * np.pi * 23 * t))
        t0 += d + gap
    return fade((n + 2.5 * grit) * env, 0.004, 0.03)


def pen_check():  return _scribble([(0.07, 0.03), (0.16, 0)], 71)
def pen_cross():  return _scribble([(0.15, 0.06), (0.15, 0)], 72)
def pen_strike(): return _scribble([(0.2, 0)], 73)
def pen_arrow():  return _scribble([(0.14, 0.05), (0.12, 0)], 74)
def pen_equal():  return _scribble([(0.12, 0.05), (0.12, 0)], 75)
def pen_bolt():   return _scribble([(0.06, 0.01), (0.04, 0.01), (0.08, 0)], 76)


def paper_slide():
    """Polaroid / sticky note pushed across the mat: soft friction swish that slows down."""
    t = t_axis(0.62)
    n = fft_filter(rng(81).standard_normal(len(t)), lo=300, hi=3500)
    rough = 0.75 + 0.25 * fft_filter(rng(82).standard_normal(len(t)), hi=40) * 4
    env = np.clip(t / 0.03, 0, 1) * np.exp(-t / 0.22)
    return fade(n * rough * env, 0.003, 0.08)


def slide_soft():
    """An object moved over the mat (sausage, hand): short low swish."""
    t = t_axis(0.42)
    n = fft_filter(rng(83).standard_normal(len(t)), lo=150, hi=1800)
    env = np.sin(np.pi * np.clip(t / 0.42, 0, 1)) ** 1.5
    return fade(n * env, 0.01, 0.05)


def tape_pull():
    """Paper tape peeled and pressed: sticky crackle bursts + a soft rip."""
    t = t_axis(0.38)
    r = rng(84)
    clicks = np.zeros_like(t)
    for i in r.integers(0, int(0.28 * SR), 70):
        clicks[i:i + 30] += r.uniform(0.3, 1) * np.exp(-np.arange(30) / 6)
    rip = fft_filter(r.standard_normal(len(t)), lo=1500, hi=8000) * np.exp(-t / 0.12) * 0.4
    return fade(fft_filter(clicks, lo=800) + rip, 0.002, 0.04)


def glass_tap():
    """Fingertip / sausage on glass: soft knock + short glassy click (no long ring)."""
    t = t_axis(0.16)
    knock = np.sin(sweep_phase(240 * np.exp(-t / 0.02) + 130)) * env_exp(t, 0.025, 0.0008)
    ring = (np.sin(2 * np.pi * 2900 * t) + 0.6 * np.sin(2 * np.pi * 4370 * t)) * env_exp(t, 0.012, 0.0003)
    click = fft_filter(rng(85).standard_normal(len(t)), lo=2000) * env_exp(t, 0.003, 0.0002)
    return soft(knock + 0.25 * ring + 0.3 * click, 1.3)


def key_tap():
    t = t_axis(0.08)
    return (np.sin(2 * np.pi * 3300 * t) * env_exp(t, 0.008, 0.0002) + fft_filter(rng(86).standard_normal(len(t)), lo=2500) * env_exp(t, 0.004, 0.0002) * 0.6
            + np.sin(2 * np.pi * 300 * t) * env_exp(t, 0.012, 0.001) * 0.5)


def glove_tap():
    """Knit glove on glass: padded, muffled, no click."""
    t = t_axis(0.22)
    body = np.sin(sweep_phase(130 * np.exp(-t / 0.05) + 60)) * env_exp(t, 0.05, 0.003)
    fuzz = fft_filter(rng(87).standard_normal(len(t)), lo=200, hi=900) * env_exp(t, 0.03, 0.003)
    return soft(body + 0.6 * fuzz, 1.6)


def cloth():
    """Knit sleeve moving: soft fabric rustle."""
    t = t_axis(0.4)
    n = fft_filter(rng(88).standard_normal(len(t)), lo=700, hi=3200)
    mod = np.clip(fft_filter(rng(89).standard_normal(len(t)), hi=30) * 6, 0, None)
    return fade(n * mod * np.sin(np.pi * np.clip(t / 0.4, 0, 1)), 0.01, 0.05)


def msg_in():
    """Soft message arrival: a tiny felt 'pop' (quiet, rounded)."""
    t = t_axis(0.14)
    return np.sin(sweep_phase(520 + 380 * (1 - np.exp(-t / 0.02)))) * env_exp(t, 0.04, 0.003)


def sausage_drop():
    """A sausage landing on the mat: soft squishy thud."""
    t = t_axis(0.2)
    body = np.sin(sweep_phase(150 * np.exp(-t / 0.04) + 70)) * env_exp(t, 0.05, 0.002)
    squish = fft_filter(rng(90).standard_normal(len(t)), lo=300, hi=1500) * env_exp(t, 0.02, 0.002)
    return soft(body + 0.45 * squish, 1.5)


def metal_set():
    """Small iron weight set on glass: heavy clunk + short inharmonic ring."""
    t = t_axis(0.5)
    thump = np.sin(sweep_phase(110 * np.exp(-t / 0.05) + 55)) * env_exp(t, 0.07, 0.001)
    ring = sum(a * np.sin(2 * np.pi * f * t) * env_exp(t, d, 0.0005) for f, a, d in [(910, 0.5, 0.12), (1440, 0.35, 0.08), (2230, 0.25, 0.05), (3100, 0.15, 0.03)])
    click = fft_filter(rng(91).standard_normal(len(t)), lo=1500) * env_exp(t, 0.004, 0.0002)
    return soft(thump + 0.5 * ring + 0.4 * click, 1.4)


def glass_lift():
    """Glass sheet lifting off: airy glassy shimmer, rising."""
    t = t_axis(0.7)
    n = svf_bandpass(rng(92).standard_normal(len(t)), 1200 + 2600 * t / 0.7, 3.0)
    sh = sum(np.sin(2 * np.pi * f * t) for f in (1870, 2810, 3960)) * 0.08
    return fade((n + sh) * np.sin(np.pi * np.clip(t / 0.7, 0, 1)), 0.02, 0.1)


def salt_set():
    """Glass salt shaker set down: clink + grains."""
    t = t_axis(0.3)
    clink = (np.sin(2 * np.pi * 2400 * t) + 0.5 * np.sin(2 * np.pi * 3650 * t)) * env_exp(t, 0.03, 0.0003)
    r = rng(93)
    grains = np.zeros_like(t)
    for i in r.integers(int(0.01 * SR), int(0.22 * SR), 60):
        grains[i:i + 12] += r.uniform(0.2, 0.6) * np.exp(-np.arange(12) / 3)
    return 0.6 * clink + fft_filter(grains, lo=3000) + 0.4 * glass_tap()[: len(t)] if len(glass_tap()) >= len(t) else 0.6 * clink + fft_filter(grains, lo=3000)


def blip_fake():
    """A drop landing on glass: wet tick."""
    t = t_axis(0.09)
    f = 1800 + 1400 * (1 - np.exp(-t / 0.008))
    return np.sin(sweep_phase(f)) * env_exp(t, 0.018, 0.0004)


def pen_click():
    t = t_axis(0.2)
    y = np.zeros_like(t)
    for t0 in (0.0, 0.09):
        tt = np.clip(t - t0, 0, None)
        y += (t >= t0) * fft_filter(rng(94).standard_normal(len(t)), lo=2500, hi=9000) * np.exp(-tt / 0.004)
    return y


def pen_tap():
    """Plastic pen tip on glass: hard, short, plasticky."""
    t = t_axis(0.1)
    return (np.sin(2 * np.pi * 1850 * t) * env_exp(t, 0.012, 0.0003) + fft_filter(rng(95).standard_normal(len(t)), lo=2000) * env_exp(t, 0.003, 0.0002) * 0.7)


def crt_hum():
    """Vintage CRT: 60 Hz hum + flyback whine + faint static."""
    t = t_axis(4.2)
    hum = 0.6 * np.sin(2 * np.pi * 60 * t) + 0.3 * np.sin(2 * np.pi * 120 * t) + 0.12 * np.sin(2 * np.pi * 180 * t)
    whine = 0.05 * np.sin(2 * np.pi * 15734 * t)
    stat = fft_filter(rng(96).standard_normal(len(t)), lo=3000) * 0.05
    return fade(soft(hum, 1.2) + whine + stat, 0.3, 0.4)


def crt_beep():
    """Vintage console beep: soft square-ish 1 kHz, short."""
    t = t_axis(0.22)
    sq = np.tanh(3 * np.sin(2 * np.pi * 1000 * t))
    return fft_filter(sq, hi=3500) * np.clip(t / 0.004, 0, 1) * (t < 0.15) * np.exp(-np.clip(t - 0.15, 0, None) / 0.01)


LIBRARY = {
    'tick': tick, 'pop': pop, 'pop_big': pop_big, 'blip': blip,
    'whoosh_in': whoosh_in, 'whoosh_out': whoosh_out, 'whoosh_tiny': whoosh_tiny, 'whoosh_slam': whoosh_slam,
    'impact_click': impact_click, 'impact_body': impact_body, 'impact_tail': impact_tail, 'sub_drop': sub_drop,
    'beat': beat, 'riser': riser, 'charge_up': charge_up,
    'zap': lambda: zap(0.5, 51, True), 'zap_small': lambda: zap(0.22, 52, True), 'hum': hum,
    'electric_rise': electric_rise,
    'tap': tap, 'ripple': ripple, 'thud': thud, 'nope': nope, 'wind': wind, 'rain': rain, 'drip': drip,
    'glitch': glitch, 'lock': lock, 'strike': strike, 'radar': radar, 'crt_on': crt_on, 'crt_off': crt_off,
    'pen_check': pen_check, 'pen_cross': pen_cross, 'pen_strike': pen_strike, 'pen_arrow': pen_arrow, 'pen_equal': pen_equal, 'pen_bolt': pen_bolt,
    'paper_slide': paper_slide, 'slide_soft': slide_soft, 'tape_pull': tape_pull, 'glass_tap': glass_tap, 'key_tap': key_tap,
    'glove_tap': glove_tap, 'cloth': cloth, 'msg_in': msg_in, 'sausage_drop': sausage_drop, 'metal_set': metal_set,
    'glass_lift': glass_lift, 'salt_set': salt_set, 'blip_fake': blip_fake, 'pen_click': pen_click, 'pen_tap': pen_tap,
    'crt_hum': crt_hum, 'crt_beep': crt_beep,
}

if __name__ == '__main__':
    print(f'synthesising {len(LIBRARY)} sounds -> {OUT}')
    for name, fn in LIBRARY.items():
        write(name, fn())
