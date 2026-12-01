# QA — touch, "maker desk" restyle (preview, `--sub 1`)

Video: `out/touch_preview.mp4` · 1080×1920 · 30 fps · 42.600 s (1278 frames) · H.264 CRF 18 veryfast yuv420p BT.709 ·
AAC 192k 48 kHz · **33.0 MB** (limit 80 MB). Reference: `ref/maker_desk_ref.png` / `.html`. Evidence in `qa/touch/`.
Timing, scene order and the motion system are unchanged from the previous pass (see `timing.md`, `storyboard.md`).

## Summary

| check | result | evidence |
|---|---|---|
| 0. fonts (no fallback) | PASS — TInter 500/700/800 + TMono 400/500 loaded from bundled woff2 (`@fontsource`), metrics differ from fallbacks, only these two families in use | `fonts.txt`, `font_check.png` |
| a. stills ≥ 20 | 32 stills (every beat start + mid transition) | `stills_sheet.png` |
| b/d. safe zone (section 3) | PASS — every visible headline / sub / tape / meter inside x 76–940, y 230–1450 (sampled every 0.2 s) | `safe.txt` |
| meter consistency | PASS — TOUCH SIGNAL always at (76, 1318); S1 / S8 / S9 / S12 pass the 60 % threshold (yellow), S2 glove ≤ 17 %, S10 glove ≤ 16 %, pen ≈ 2 % | `safe.txt`, stills |
| c. tilt | text, phone, tapes, meter at 0°; only hand-held things keep the reference's natural angle (sausage −16°, hands ±18°) and the intended 3D tilt in S7–S10 | stills |
| e. sync ±2 frames | 21/21 within ±1 frame; impacts F46 / F99 / F1078 / F1216 each have an audio onset within ±1 frame | `sync-table.md`, `sync_*.png` |
| f. transitions per 2 frames | no pop / jump / empty frame | `transitions/*.png` |
| g. no static run > 0.5 s | longest 9 frames (0.30 s) | `frames.txt` |
| h. loop | frame 0 vs last: 0.57 grey levels (mid frame: 33.3) | `loop_first_last.png` |
| check-smooth | **RESULT: SMOOTH** (determinism, timing, motion, content, audio sync) | `check-smooth.txt` |
| colours | PASS — saturated cyan max 0.090 % of a frame (S4 typing-snow frame, under the 0.1 % bar), purple 0.000 % (426 frames sampled) | `colors.txt` |
| shadow direction | all shadows bottom-right (one lamp, `K.shadowCSS`); longer + softer with height (falling sausages, finger, weight) | stills |
| reference vs S1 | same materials: bevelled phone + diagonal glass glare, sausage gradient + grill lines, mat grid, props with shadows | `ref_vs_s1.png` |
| grain / banding | thin luma grain, no banding in the mat gradient at 2× zoom | `grain_crop.png` |
| loudness | −14.1 LUFS integrated, true peak −1.4 dBTP, LRA 2.3 LU | `loudness.txt` |
| SFX vs VO | 12.1 dB under on average; per scene 11.1–14.1 dB (S5 snap-zoom gap 24.6); hits ≥ 7.6 dB under | `sfx-levels.txt` |

## Sync table (frames @ 30 fps)

| element | VO word | onset (s) | target | actual | diff |
|---|---|---|---|---|---|
| "sausage." + IMPACT | sausage | 1.50 | 45 | 46 | +1 |
| "gloves." + IMPACT | gloves | 3.30 | 99 | 99 | 0 |
| tape SOUTH KOREA · WINTER 2009–10 | (sentence start) | 4.31 | 129 | 129 | 0 |
| "Sausage sales" | sausage | 6.10 | 183 | 183 | 0 |
| "went up." + pen arrow | went up | 7.36 | 221 | 221 | 0 |
| "Not pressure." + weight lands | pressure | 12.89 | 387 | 387 | 0 |
| "electricity." | electricity | 14.47 | 434 | 434 | 0 |
| tape GLASS | glass | 16.10 | 483 | 483 | 0 |
| tape ELECTRODES · ITO | grid | 16.76 | 503 | 503 | 0 |
| "electric fields." + field lines | electric | 17.70 | 531 | 531 | 0 |
| tape SALT / WATER | salty / water | 20.02 / 20.72 | 601 / 622 | 601 / 622 | 0 |
| "conducts." + lines bend | conducts | 21.70 | 651 | 651 | 0 |
| crosshair + X 312 · Y 845 | tap | 24.36 | 731 | 731 | 0 |
| "rain" | rain | 25.82 | 775 | 775 | 0 |
| "Every drop…" | drop | 28.62 | 859 | 859 | 0 |
| "Gloves block it." | gloves | 30.20 | 906 | 906 | 0 |
| "A plastic pen does nothing." | plastic | 31.72 | 952 | 952 | 0 |
| "touchscreen?" | touchscreen | 34.50 | 1035 | 1035 | 0 |
| "1965." + IMPACT | 1965 | 35.92 | 1078 | 1078 | 0 |
| "can't tell." + pen "=" + IMPACT | can't | 40.52 | 1216 | 1216 | 0 |

## Problems found during the restyle and how they were fixed
1. **Objects placed off by their own size** — boxes were measured while `display:none` (0×0); SVG has no `offsetWidth`. `K.place` now shows first and measures `<svg>` from its width/height attributes.
2. **Phone not under the lifted layers** — the homography assumed the phone's layout box sat at its desk position; mapped with the real origin.
3. **Field lines invisible** (cream on the cream display) — the display switches off while the layers are apart (also what you would see).
4. **Macro headlines unreadable** (cream on cream glass) — reference `#n` notebook variant (ink + yellow highlighter) inside the glass only.
5. **Text layer zoomed with the camera** (3 % of 9× zoom) → headlines/tapes slid off; text layer is now depth 0 (screen-fixed).
6. **Keyboard stuck open in S10** — phone inner state was not set in 3D frames (non-pure); `phoneInner` now runs every frame in 2D and 3D.
7. **Non-deterministic CRT** (pixels depended on the previous frame) — an SVG `feGaussianBlur` inside a `display:none`-toggled element rendered stale; no SVG filters on toggled elements any more (glow = wide faint stroke), all defs hoisted to one global `<defs>`, desk planes reset `transform` + `transform-origin` every frame.
8. **Jumps** — S5 forced the keyboard shut; the weight "rose" ~2.7× and vanished; both fixed (keyboard keeps retracting, weight leaves the frame).
9. **Empty frames on the CRT pull-out** (panning across bare mat) — zoom out on the CRT first, then pan; the CRT stays in frame until the phone arrives.
10. **Static runs** (macro hover, S12 set-up) — the weight keeps sinking slowly with a small wobble, glass dust/reflections drift, longer pan settle + slow push-in; S12 entry/tap curves made continuous (the hand jumped ~50 px between them).
11. **1965 impact without a detectable onset** — impact transient added under the CRT beep.
12. **Labels outside the safe zone** — headline ink started at y 220 (Inter ascender); box moved to y 242. Layer tapes clamped to y ≤ 1415.
13. **Sparse audio** in S2 / S6a / S10a / S11a (14–17 dB under VO) — quiet physical beds (sleeve cloth, low glass hum, CRT hum during the pan); now 11.6–14.1 dB.
14. **"The first touchscreen?" over the CRT's beige bezel** during the push-in — leaves at 34.85 s.

## 3 strongest stills (`picks/best_top_weak_bottom.png`, top row)
1. **1.55 s — hook contact.** Closest to the reference: material phone, sausage with grill lines, ripple, the meter going yellow, lamp shadows, props softly out of focus.
2. **22.80 s — finger conducts.** The whole desk tilted in real perspective, glass + ITO sheets lifted, field lines bending into the fingertip with yellow charge, salt + water taped on the mat.
3. **37.50 s — CRT radar.** Full-frame phosphor with scanlines and curvature, the fingertip selecting the blip, cream headline + tape label crisp on top.

## 3 weakest stills (bottom row) and why
1. **12.95 s — macro "Not pressure."** Mostly an empty cream field with a small weight; reads correctly but it is the least rich frame. Could use a stronger glass texture or a closer/larger weight.
2. **32.30 s — clear pen (S10).** The field-line "comb" over the dimmed display is busy and the transparent pen gets a bit lost in it; the glove shot has the same density issue.
3. **7.45 s — sausage pile.** Reads as "a pile", but the logs overlap untidily and the pen arrow on the sticky note is small next to them.

## Simplified / deviations
- CSS 3D is done as one projection: the phone, mat and props are put on 3D planes with `matrix3d` homographies; sheets, field lines and charges are projected SVG. Perspective fades in with the tilt, so the top view stays pixel-identical to the flat desk.
- Chat and keyboard text use 28 / 24 px (reference ×2 would be 25 px); mono labels 30–32 px and the meter label 25 px are below the old CLAUDE.md 34 px letter-height rule — kept small on purpose per the brief ("label teknis monospace kecil"). All headlines are 100 px.
- The S12 chat returns to the 4 frame-0 bubbles (the late "why are you texting with a sausage" only exists in S1–S9) so the loop matches.
- No music bed in the pipeline, so no ducking; SFX levelled against the VO by `sfx/mix.py`.

## Commands
```bash
node tools/font-check.mjs scenes/touch.html
node render.mjs touch --preview --out out/touch_preview.mp4 --lufs -14
node check-smooth.mjs out/touch_preview.mp4 --scene touch
node tools/qa-sync.mjs
node tools/qa-safe.mjs 0.2
python3 tools/qa-colors.py out/touch_preview.mp4 3
python3 tools/qa-frames.py out/touch_preview.mp4 qa/touch
python3 sfx/measure.py out/.work/touch.mix.wav out/.work/touch.vo.wav timing.json
```
