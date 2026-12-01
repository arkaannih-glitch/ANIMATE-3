# touch

Video aktif: **touch** — lihat `storyboard.md`, `timing.md`, `qa.md`. Video lama ada di `archive/battery/`.

Pipeline motion graphic untuk video edukasi TikTok (bahasa Inggris), 1080×1920 @ 30 fps.
Scene = HTML + JS deterministik → dirender frame-per-frame dengan Playwright (Chromium) → motion blur
(sub-frame di linear light) → post-processing ffmpeg → H.264 + SFX/VO mix.

- Standar produksi, prinsip gerak, desain, sound design, dan QA: [`CLAUDE.md`](CLAUDE.md)
- Hasil QA scene test: [`QA.md`](QA.md)

## Setup

Butuh Node.js ≥ 18, Python 3 + numpy (SFX), ffmpeg.

```bash
npm install                        # playwright + @fontsource/space-grotesk
npx playwright install chromium    # sekali, kalau Chromium Playwright belum ada
pip install numpy                  # untuk sfx/synth.py dan sfx/mix.py
```

ffmpeg diambil dari `$FFMPEG` atau `PATH`; kalau tidak ada, otomatis `pip install --user imageio-ffmpeg`
dan memakai binary-nya.

## Pemakaian

```bash
# QA: 5 still (default 10/30/50/70/90% durasi) + contact sheet -> out/stills/
node render.mjs test --still --sheet
node render.mjs test --still 0.5,1.2,1.5,2.2,3.3 --sub 6 --sheet   # waktu spesifik, dengan motion blur

# Preview cepat (tanpa motion blur, x264 veryfast)
node render.mjs test --preview

# Final: motion blur --sub 6, post-processing, SFX/VO -> out/test.mp4 + out/test_sheet.png
node render.mjs test

# Cek: determinisme, timing, frame beku/lompat, onset audio di tiap impact
node check-smooth.mjs out/test.mp4 --scene test

# Cek level audio per segmen (mis. detik pertama)
ffmpeg -i out/test.mp4 -t 1.2 -vn -af volumedetect -f null -

# Strip sinkronisasi frame + waveform (mis. sekitar impact frame 43)
node qa-strip.mjs out/test.mp4 33-46 qa/sync_slam.png

# Regenerasi library SFX
python3 sfx/synth.py
```

Opsi `render.mjs`: `--out f.mp4`, `--sub N`, `--shutter 0.5` (180°), `--workers N`, `--size 540x960` (preview kecil),
`--no-post`, `--no-audio`, `--keep-frames` (PNG hasil akhir ke `out/.frames/<scene>/`),
`--lufs -14` (normalisasi loudness EBU R128 dua-pass, true peak ≤ −1.5 dBTP sebelum AAC), `--crf N` (default 18).

### Video "touch" (VO 42.6 detik)
```bash
node render.mjs touch --preview --out out/touch_preview.mp4 --lufs -14   # preview (sub 1), VO + SFX, ±5 menit
node render.mjs touch --out out/touch_final.mp4 --lufs -14               # final (sub 6) — hanya setelah preview di-approve
node check-smooth.mjs out/touch_preview.mp4 --scene touch
node tools/qa-sync.mjs                                                     # tabel sinkron keyword/impact vs onset kata
python3 tools/qa-frames.py out/touch_preview.mp4 qa/touch                  # loop (frame 0 vs akhir) + frame diam
python3 sfx/measure.py out/.work/touch.mix.wav out/.work/touch.vo.wav timing.json
node tools/remix.mjs out/touch_preview.mp4                                 # re-mix audio saja + re-mux (tanpa render ulang video)
node tools/font-check.mjs scenes/touch.html                                # font bundel termuat, tidak ada fallback
python3 tools/qa-colors.py out/touch_preview.mp4 3                         # tidak ada cyan / ungu saturasi tinggi
node tools/qa-safe.mjs 0.2                                                 # semua teks di x 76-940, y 230-1450 + posisi meter
```
- Satu timeline kontinu di satu meja: `scenes/touch.html` + `scenes/touch/` (`core.js` = sistem gerak + headline/tape/pena/meter,
  `desk.js` = cutting mat + props + lampu, `props.js` = HP/sosis/tangan/sarung tangan/pulpen, `stack3d.js` = tumpukan layar CSS 3D +
  meja miring via matrix3d, `s01…s11*.js` = scene, `main.js` = driver). Gaya: `ref/maker_desk_ref.*`.
- Timing dari `timing.json` (diukur ulang, lihat `timing.md`); storyboard `storyboard.md`; QA `qa.md`.
- Alat timing VO: `tools/vo_onsets.py` (kandidat onset energi), `tools/vo_spec.py` (spektrogram + grid 0.1 s untuk membaca onset kata).
- Video lama (battery) ada di `archive/battery/`.

Preview interaktif: server statis di root repo (mis. `npx serve .`), buka `/scenes/test.html?safe`,
panggil `renderAt(1.4)` di console. `?safe` menampilkan safe zone. (Bloom/vignette/grain hanya ada di render.)

## Arsitektur

| File | Fungsi |
|---|---|
| `render.mjs` | CLI: still/sheet, video; worker paralel; urutan frame dijaga; cek frame dobel; mix audio; contact sheet |
| `lib/runtime.mjs` | server statis, Chromium, `openScene`, `renderFrame` (relayout penuh + capture CDP), cari ffmpeg |
| `lib/frames.mjs` | decoder PNG tanpa dependensi, rata-rata sub-frame di linear light, worker-thread pool |
| `lib/post.mjs` | graph ffmpeg: bloom, chromatic aberration (impact), vignette, grain luma per frame, BT.709 |
| `lib/anim.js` | `M`: easing bezier custom, spring analitik, bump, stagger, Perlin/wiggle, track, warna, teks |
| `lib/camera.js` | kamera virtual: breathing, punch-in, shake, parallax per layer (`data-z`) |
| `lib/background.js` | background berlapis reusable dengan mood aman/bahaya: gradasi, blob, jalur PCB + pulsa, dot grid, partikel, light rays, glow bawah, reaksi impact |
| `lib/brand.css` | token warna, Space Grotesk, safe zone, skala tipografi |
| `sfx/synth.py` | sintesis library SFX (numpy, deterministik) → `sfx/*.wav` |
| `sfx/mix.py` | mix cue scene + VO: pitch/vary/pan/trim, tanpa VO bus −12 dBFS; dengan VO SFX di-level 10–14 dB di bawah VO (hit ~8 dB), limiter −1 dBFS |
| `check-smooth.mjs` | QA otomatis (lihat di bawah) |
| `sfx/measure.py` | ukur level SFX (residu mix − VO) vs VO per scene |
| `measure-center.mjs` | pusat (x) & batas tiap elemen yang terlihat di waktu tertentu, dari DOM setelah kamera (cek komposisi 540 / x 140–940) |
| `splice.py` | ganti rentang frame (antar keyframe) di video final dengan render baru tanpa re-encode; audio PCM disambung crossfade 10 ms |
| `qa-strip.mjs` | gambar strip frame + waveform untuk cek sinkronisasi per frame |

### Kontrak scene

```js
window.SCENE = {
  duration: 3.5,
  impacts:    [{ at, strength, x, y, shake, shakeFrames, punch }],  // kamera, background, CA, cek audio
  sfx:        [{ name, at | end, gain, pitch, vary, pan, dur }],     // sfx/<name>.wav
  motionBlur: [{ from, to, sub, shutter }],                          // sampel ekstra untuk momen super cepat
};
window.renderAt = (t) => {
  const ft = M.frameT(t);   // waktu tengah frame: untuk elemen yang harus tajam (angka)
  /* murni: hanya bergantung t (dan ft) */
};
```
Background per frame: `bg.draw(t, cam, { mood, flow, beat, rays, raysAt })` — lihat `lib/background.js`.
Voice-over: taruh `scenes/<nama>.wav|mp3|m4a|…` → dimix dengan SFX di-level relatif ke VO (lihat CLAUDE.md D).

### Motion blur
Frame `i` dieksposur selama `[i − s/2, i + s/2] / 30` detik (s = shutter, 0.5 = 180°). N sampel dirender,
di-decode, dan dirata-rata di linear light (blur terang tetap terang, elemen diam tetap tajam persis).
Jendela `SCENE.motionBlur` menaikkan N/shutter hanya di momen ekstrem, jadi biaya render tetap wajar
(test: 105 frame × 6, slam × 24 → ±75 detik di 4 core).

**Elemen tanpa motion blur (angka):** renderer memberi tahu scene waktu tengah frame (`M.frameT(t)`).
Elemen yang dihitung dari waktu itu — termasuk kamera layernya — identik di semua sub-frame, sehingga
hasil rata-ratanya tetap tajam, sementara urutan tumpuk dengan elemen lain tetap benar.

### check-smooth
1. **Determinism** (`--scene`): 14 frame dirender dua kali dengan urutan berbeda, dibandingkan per piksel.
   Kebocoran state antar frame → FAIL; noise anti-aliasing glyph (tak terlihat) dilaporkan terpisah.
2. **Timing**: 30 fps, jumlah frame = durasi × 30, semua interval 33.33 ms.
3. **Motion**: frame (hampir) identik / beku mendadak → FAIL; lompatan besar → FAIL kecuali di impact yang dideklarasikan.
4. **Audio sync**: tiap impact harus punya onset audio dalam ±1 frame; daftar onset per frame dicetak.
5. **Empty frames**: tiap frame harus punya konten terang selain background (≥ 0.5% piksel > 110); frame kosong → FAIL.

Plus `render.mjs` mengecek hash frame sumber (setelah blur, sebelum grain/x264): frame identik berurutan →
warning + exit code 2.
