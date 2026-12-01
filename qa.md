# QA — touch (preview, `--sub 1`)

Video: `out/touch_preview.mp4` · 1080×1920 · 30 fps · 42.600 s (1278 frames) · H.264 CRF 18 (veryfast, preview) yuv420p BT.709 · AAC 192k 48 kHz · 25.4 MB.
Evidence files in `qa/touch/`. Re-run everything with the commands at the bottom.

## Result summary

| check | result | evidence |
|---|---|---|
| a. stills ≥ 20 (every beat start + mid-transition) | 32 stills + contact sheet | `qa/touch/stills_sheet.png` (tiles 360×640 = 1/3 scale) |
| b. centre x = 540 ±8 (focus element) | pass (see table) | `measure-center.mjs` |
| c. tilt 0° at rest | pass — only the intended 3D exploded view is oblique | code review + stills |
| d. safe zone + readability at 1/3 | pass — all text in x 146–935, y 220–1450; keywords read at 1/3 and at 25 % + blur | `stills_sheet.png`, `stills_sheet_25pct_blur.png` |
| e. sync ±2 frames | 19/19 within ±1 frame; 4/4 impacts have an audio onset within ±1 frame | table below, `sync_*.png` |
| f. motion around transitions (per 2 frames) | pass after fixes (list below) | `qa/touch/transitions/T1…T10, LOOP.png` |
| g. no static run > 0.5 s | longest near-identical run = 2 frames (0.07 s) | `frames.txt` |
| h. loop | frame 0 vs last: 1.30 grey levels mean diff (a mid frame differs by 34.8) | `loop_first_last.png` |
| i. glow / flash | text never filtered; bloom 0.10 above 80 % luma only; flash peak 0.32 × strength ≤ 0.29 (< 40 %) | `lib/background.js`, `SCENE.post` |
| check-smooth | **RESULT: SMOOTH** (determinism, timing, motion, content, audio sync) | `check-smooth.txt` |
| loudness | −14.1 LUFS integrated, true peak −1.2 dBTP, LRA 2.3 LU | `loudness.txt` |
| SFX vs VO | 11.9 dB under on average (per scene 10.1–14.3, snap-zoom gap 24); hits ≥ 7.6 dB under | `sfx-levels.txt` |

## e. Sync table (frames @ 30 fps; onset = first phoneme, from `timing.md`)

| element | VO word | onset (s) | target frame | actual frame | diff |
|---|---|---|---|---|---|
| keyword SAUSAGE ✓ + IMPACT | "sausage" (S1) | 1.50 | 45 | 46 | +1 |
| keyword GLOVES ✗ + IMPACT | "gloves" (S2) | 3.30 | 99 | 99 | 0 |
| label SOUTH KOREA · 2009 | (sentence start) | 4.31 | 129 | 129 | 0 |
| keyword SAUSAGE SALES | "sausage" (S3) | 6.10 | 183 | 183 | 0 |
| arrow up | "went up" | 7.36 | 221 | 221 | 0 |
| keyword PRESSURE | "pressure" | 12.89 | 387 | 387 | 0 |
| keyword ELECTRICITY | "electricity" | 14.47 | 434 | 434 | 0 |
| label GLASS | "glass" | 16.10 | 483 | 483 | 0 |
| label ELECTRODES | "grid" | 16.76 | 503 | 503 | 0 |
| keyword ELECTRIC FIELDS | "electric" | 17.70 | 531 | 531 | 0 |
| tag SALT | "salty" | 20.02 | 601 | 601 | 0 |
| tag WATER | "water" | 20.72 | 622 | 622 | 0 |
| keyword CONDUCTS (+ field bends) | "conducts" | 21.70 | 651 | 651 | 0 |
| crosshair lock X 312 · Y 845 | "tap" | 24.36 | 731 | 731 | 0 |
| keyword RAIN | "rain" | 25.82 | 775 | 775 | 0 |
| keyword FAKE TOUCH (+ crosshairs) | "drop" | 28.62 | 859 | 859 | 0 |
| keyword GLOVES ✗ | "gloves" (S10) | 30.20 | 906 | 906 | 0 |
| keyword PLASTIC PEN ✗ | "plastic" | 31.72 | 952 | 952 | 0 |
| keyword 1965 + IMPACT | "1965" | 35.92 | 1078 | 1078 | 0 |
| "=" + SAME TOUCH + IMPACT | "can't" | 40.52 | 1216 | 1216 | 0 |

Audio onsets found by check-smooth at the impacts (SFX stem): 45 (46), 99 (99), 1077 (1078), 1215 (1216).
Strips with waveform: `qa/touch/sync_{sausage,gloves,pressure,conducts,y1965,cant}.png` — the impact frame sits on the word's first burst
(e.g. "sausage": /s/ from frame 45, stressed vowel 47.5, flash on 46; "can't": /k/ burst 1215.6, "=" lands on 1216).
Caveat: word onsets were read manually from spectrograms (no ASR could be installed), so the *target* column itself is ±1–2 frames.

## b. Horizontal centre (DOM after camera, `node measure-center.mjs touch <t>`)

| t | focus element(s) | centre x | union of all content |
|---|---|---|---|
| 0.50 | phone / sausage | 539 / 634 | 298–781 (539) |
| 1.70 | SAUSAGE ✓, phone | 540, 552 (dip+ripple) | 208–871 (540) |
| 3.40 | GLOVES ✗, phone | 531*, 540 | 255–806 (531) |
| 5.30 | label, launch phone | 540, 540 | 125–956 → snow particles only past the edges |
| 7.00 | SAUSAGE SALES, pile | 541 | 153–928 (541) |
| 12.40 | kettlebell | 540 | 379–701 |
| 14.80 | ELECTRICITY | 541 | 190–893 |
| 17.90 | exploded stack / ELECTRIC FIELDS | 540 / 541 | 150–930 |
| 20.50 / 23.50 | hand (focus) / CONDUCTS | 542 / 540 | stack runs past the frame edge by design (close-up) |
| 26.50 / 28.90 | phone (front view) / FAKE TOUCH | 540 / 541 | 196–887 |
| 30.60 / 32.40 | glove / pen | 539 / 558 (pen clip on its right side) | 169–914 |
| 34.30 | ? | 539 | |
| 36.60 | 1965 / label | 541 / 539 | 153–926 |
| 41.30 | phone / SAME TOUCH | 542 / 542 | 175–908 |

\* GLOVES ✗: word + icon block is centred; the visual ink centre shifts with the icon. Frames during shake ignored as asked.

## f. Problems found and fixed (in order)

1. **Elements leaking between scenes** — a child set to `visibility: visible` shows inside a hidden parent (yellow arrow visible through S4/S5). Registry now hides with `display: none`.
2. **Arrow exit stretched instead of moving** — whole arrow now translates up on T3.
3. **Empty frame at the start of T2** — night opened before anything was inside; launch phone now rises from 3.95 s; wipe changed from a front-loaded curve (phone gone in 2 frames) to `smoothInOut`.
4. **T2 mask / S12 clip misplaced** — SVG resolves `userSpaceOnUse` in the *transformed* phone group; circles moved to phone-local coordinates.
5. **Weight read as a shopping bag** → kettlebell with "KG".
6. **Bolt overlapped the keyword; exploded view ran off the right edge** → bolt lower/smaller; stack scale 0.95 and a yaw-compensating centre offset (focus crossing on x 540).
7. **Crosshair invisible on the cyan grid** → crosshair is yellow with a dark under-stroke everywhere (still the identical symbol in S1, S8, S9, S12).
8. **Two scenes drawing the 3D stack in the overlap** → only the scene owning time t draws it.
9. **Launch phone never left S3** (and an `?`/`1965` timing line was disabled) — two inline comments had swallowed code; found with `node --check` + a grep; fixed.
10. **check-smooth jumps** at 5.17 s (launch screen light popped on → 4-frame ramp) and 15.53 s (PCB flow + electrode lines changed at the S6→S7 hand-off → continuous).
11. **Empty frame at 33.80 s** (stack gone before `?`) → stack exit delayed, `?` starts 2 frames early, they overlap.
12. **Micro-holds flagged as frozen** (typing 8.63/9.33 s, 38.50 s) → sausage arrives on the tap and leaves sooner, full 0.98 dip per key, CRT hand exit overlaps the grade beam, continuous camera S11→S12.
13. **T7: phone outline drew on while the stack was still tilted** → outline starts once the camera is ~front-on.
14. **CRT→phone morph showed two outlines / CRT fill hid the phone** → CRT fill clears with the morph; phone body stroke hidden until the morph lands on it.
15. **Bottom 40 % empty in S6** → macro scale 2.4, slab reaches y ≈ 1450.
16. **Small labels at 1/3 scale** → layer pills 54 px, SALT/WATER 56 px, ROYAL RADAR label 56 px.
17. **SFX 13.7–14.4 dB under VO in the hook / S6** (sparse hits) → soft electric bed under S1–S2 and S6a; overall 11.9 dB.

## Self-critique (CLAUDE.md checklist)

- Static elements > 0.5 s: none (motes in front, PCB pulses, breathing camera, snow/drops, radar sweep, loop pulse).
- Linear / plain fades: none — all motion uses the house curves; keyword exit is the requested 200 ms opacity + 3 % scale. Background washes (night, grade) ride on motion.
- Tilt at rest: none. Rotation only while falling (pile), flying (T3 sausage) and in the shake (≤0.15°).
- "Template look" risks: the chat-app UI is generic by design (no brand); the field-loop mesh in S8/S10 is busy — it reads as "field", but it is the densest image in the video.
- Colour: navy/white base, yellow = keyword/arrow/crosshair/=, cyan = electric, green ✓, red ✗. Phosphor green only in S11. **Exception:** the sausage is a muted red-brown (`#C2474E`, red mixed toward navy) — yellow read as a banana; red is otherwise reserved for ✗.

## Simplified vs the brief
- 3D exploded view uses our own perspective projection into SVG instead of CSS `perspective` + `rotateX/Y` (same look; lets field lines, finger and crosshair sit exactly in 3D).
- CRT "curvature" = rounded inner bezel shadow + vignette, not a barrel-distortion warp. The grade shifts the whole frame (colour matrix) while a scan beam sweeps — not a region-by-region reveal.
- Grain kept but thin (3.5), bloom reduced to 0.10 above 80 % luma so text never blooms.
- No music bed (pipeline has none); ducking therefore not needed. SFX levelled against the VO by `sfx/mix.py`.

## Commands
```bash
node render.mjs touch --preview --out out/touch_preview.mp4 --lufs -14
node check-smooth.mjs out/touch_preview.mp4 --scene touch
python3 tools/qa-frames.py out/touch_preview.mp4 qa/touch
node tools/qa-sync.mjs
python3 sfx/measure.py out/.work/touch.mix.wav out/.work/touch.vo.wav timing.json
node measure-center.mjs touch 0.5,1.7,17.9,41.3
node qa-strip.mjs out/touch_preview.mp4 40-52 qa/touch/sync_sausage.png
node tools/remix.mjs out/touch_preview.mp4      # audio-only re-mix + re-mux (no video re-render)
```
