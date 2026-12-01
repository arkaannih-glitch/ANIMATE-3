# FINAL — `out/touch_final.mp4`

1080×1920 · 30 fps · 42.600 s (1278 frames) · `--sub 6` motion blur · H.264 CRF 18 · AAC 192k · **41.5 MB**.
Loudness **−14.1 LUFS**, true peak **−1.2 dBTP** (`qa/touch/loudness_final.txt`).
check-smooth on the final video: **RESULT: SMOOTH** (`qa/touch/check-smooth_final.txt`; min content 1.78 %,
audio onsets at F46 / F99 / F1078 / F1216). Frame diff 31–35 s: smooth ramp in 32.8–33.5 s (max 9.9, no single-frame
pop), overall max 30.4 at 34.93 s = CRT push-in (`qa/touch/framediff_31_35_final.txt`).
Stills from the final video at 0 / 3 / 14 / 23 / 33 / 41 s: `out/final_stills/` (sheet `final_stills_sheet.png`).

Fixed before this render: frame 0's motion-blur sub-samples lay at t < 0 (screen half-drawn → jump 0→1), now
clamped to t ≥ 0; CRT radar lines/sweep brighter so blurred push-in/pull-out frames keep visible content.
Last small revision: scrim gradient instead of the plate box, keyword spring 0.92→1 everywhere, "It feels
electricity." on 2 lines (rightmost ink x 934), pen upright with eased 3D→top-down return before the pan to the CRT,
meter 256 px wide in every scene (300 px would overlap the phone).

# QA — touch, revision of the "maker desk" preview (`--sub 1`)

Video: `out/touch_preview.mp4` · 1080×1920 · 30 fps · 42.600 s (1278 frames) · H.264 CRF 18 veryfast · AAC 192k ·
**35.2 MB** (limit 80 MB). VO timing unchanged. Evidence in `qa/touch/`.

## QA results

| check | result | evidence |
|---|---|---|
| **P0 hand silhouettes** | every in-scene pose (S2 glove, S8 hover/touch, S10 glove, S11 radar, S12 ×2) reads as pointing: index on the thumb-side edge, thumb beside it, three curled knuckles on the far side — none resembles the middle-finger gesture | `hand_silhouettes.png`, `hand_component.png` |
| **text vs objects** (new) | PASS — no headline / sub / tape / meter overlaps any object, sampled every 0.1 s (labels taped onto the thing they name are allowed; the CRT is the background once we are inside its screen) | `occlusion.txt` |
| check-smooth | **RESULT: SMOOTH** — determinism, timing, no frozen/doubled frames, no unmotivated jumps, no empty frames, audio onsets at all 4 impacts | `check-smooth.txt` |
| transitions per 2 frames | no position jumps without motion blur (snap-zoom declared as a motion-blur window) | `transitions/*.png` |
| stills | 35 (every beat start + middle of every transition) | `stills_sheet.png`, `stills_sheet_25pct_blur.png` |
| sync | 23/23 within ±1 frame; impacts F46 / F99 / F1078 / F1216 | `sync-table.md`, `sync_*.png` |
| safe zone | PASS — all text in x 76–940, y 230–1450 | `safe.txt` |
| meter | same place in every scene (76, 1296), slides in/out (never blinks), 2× size; pass/fail per brief | stills |
| static runs | longest 3 frames (0.10 s) | `frames.txt` |
| loop | frame 0 vs last: 0.49 grey levels (mid frame 31.9) — same layout incl. title | `loop_first_last.png` |
| colours | PASS — saturated cyan ≤ 0.055 %, purple 0 % | `colors.txt` |
| fonts | PASS — TInter 500/700/800 + TMono, no fallback | `fonts.txt` |
| loudness | −14.1 LUFS, true peak −1.4 dBTP | `loudness.txt` |
| SFX vs VO | 12.1 dB under on average (hits ≥ 7.6 dB under) | `sfx-levels.txt` |
| reference | S1 vs `ref/maker_desk_ref.png` side by side | `ref_vs_s1.png` |

## What changed, per point

**P0 — hands.** One new hand component (bare + knit-glove version, `mirror` for left hands) in `props.js`: index finger
straight at the thumb-side edge, thumb along the same side, middle/ring/little fingers curled on the far side as three
knuckle segments. Used in S2, S8, S10, S11, S12.

**P1 — hook.** The whole title "Your phone works with a" + `// test 01` is on screen from frame 0; "sausage." pops in
full yellow on its onset (1.53 s). The sausage is already moving toward the glass at frame 0 (starts closer, 210 px).
On contact the sausage squashes 4 % along its axis for ~100 ms (soft); the phone only dips (rigid).

**P2 — one big desk.** Polaroid, sticky note, props and tape lie in the top-right corner of the desk from the start; the
camera pans there and back (motion blur), the sausages drop in only when the camera has arrived, and nothing slides out
over the phone any more (the pile stays in its corner). CRT on the left of the desk (pan), S12 pulls back to the
frame-0 camera. Objects never pass through each other (S12: the sausage taps "yes", the finger "dinner at 7?").

**P3 — "Not pressure" replaced.** On the desk, phone seen from above: a big iron "5 KG" swings in, sinks with a
shrinking shadow and lands on "pressure"; the phone sinks 2 px; the screen does nothing; the meter stays at 0; red pen
cross on a sticky note. Then the weight is lifted out, a second sticky note gets a yellow pen bolt, "electricity."
Snap-zoom into the glass ends at 3.2× on the screen centre (the glass alone fills the frame — no bezel letterbox),
then the camera pulls back while tilting into the lifted layers.

**P4 — text never covered.** All arms enter from below / bottom-right (S8, S10, S11; S2 and S12 straight from below).
3D shots re-framed (S8, S10) so the stack stays clear of the title area and the meter; dark plate (#2D5A4E 70 %)
behind headlines in the 3D shots. Keywords pop at full #FFCF4A (scale only, never semi-transparent). Coordinate tag
above the crosshair (hand is below-right); SALT / WATER tags left of their objects. Verified by `tools/qa-occlusion.mjs`.

**P5 — S10 pen.** Same 3D view as the glove (no cut). Clear pen held from the bottom-right, its shadow on the glass,
comes down to almost touching; field lines pass straight through it (no bend); meter peaks at 4 % then drops; red pen
cross at a fixed spot beside it. The pan to the CRT starts while the 3D view settles (one continuous move); the meter
slides out.

**P6 — details.** Meter 2× (258 px wide, label 26 px, bars 22 px), same position everywhere. Mono labels ≥ 26 px.
Tape labels are pressed on as one whole piece (slight curl → flat), never clipped. Last frame = frame-0 layout, no
half objects at the edges (hands fully out by 42.4 s).

**P7 — alive.** Hands breathe while hovering / holding (2–3 px, ≤ 1°) and back off before touching; desk lamp
intensity ±2 % with shadows following; sticky notes curl and settle when placed; props layer moves a little faster
than the mat when panning (parallax 0.96 vs 0.90).

Also fixed on the way: CSS drop-shadows now fall bottom-right for rotated / mirrored objects too (offset converted to
the object's local space); the phone is 400×800 (centre 540) so the 2× meter fits at its left.

## 3 strongest stills (`picks/best_top_weak_bottom.png`, top row)
1. **1.55 s — hook contact:** reference-level materials, title + yellow keyword, meter rising, sausage squash.
2. **21.80 s — "Your finger conducts.":** the whole desk tilted in perspective, ITO grid + field lines bending into the new hand, salt shaker, plate behind the title.
3. **37.50 s — radar touch:** full-frame phosphor, the new pointing hand selecting a blip, title + tape crisp.

## 3 weakest stills (bottom row)
1. **12.95 s — "Not pressure.":** reads correctly, but the weight hides most of the chat and the frame is static apart from the weight.
2. **32.30 s — clear pen:** the pen is small in the 3D view and the plate is larger than the visible text (it reserves room for "nothing.").
3. **15.62 s — end of the snap-zoom:** just a big chat screen for a few frames before the pull-back + tilt; correct (no bezel) but plain.

## Commands
```bash
node render.mjs touch --preview --out out/touch_preview.mp4 --lufs -14
node check-smooth.mjs out/touch_preview.mp4 --scene touch
node tools/hand-silhouettes.mjs
node tools/qa-occlusion.mjs 0.1
node tools/qa-sync.mjs
node tools/qa-safe.mjs 0.2
python3 tools/qa-colors.py out/touch_preview.mp4 3
python3 tools/qa-frames.py out/touch_preview.mp4 qa/touch
node tools/font-check.mjs scenes/touch.html
python3 sfx/measure.py out/.work/touch.mix.wav out/.work/touch.vo.wav timing.json
```
