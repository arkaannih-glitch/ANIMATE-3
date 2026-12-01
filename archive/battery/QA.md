# QA — `scenes/battery.html` (preview, before the final render)

Video: "Stop charging your phone to 100%" · 41.33 s · VO `vo/battery.mp3` · timing [`timing.json`](timing.json) ·
storyboard [`storyboard.md`](storyboard.md).
Status: **final** `out/battery_final.mp4` (1080×1920, 30 fps, sub 6, VO + SFX, −14 LUFS). Preview `out/preview.mp4` is from round 2.

Evidence:
- [`qa/battery/stills_sheet.png`](qa/battery/stills_sheet.png): 16 stills, 2 per scene, rendered at **sub 6**
- [`qa/battery/flow_sheet.png`](qa/battery/flow_sheet.png): the whole preview, one cell every 0.5 s
- sync strips (14 consecutive frames + final-mix waveform):
  [`sync_whip`](qa/battery/sync_whip.png) (S3→S4, 20.13–20.60 s), [`sync_pillow`](qa/battery/sync_pillow.png),
  [`sync_dead`](qa/battery/sync_dead.png) (health → 1%), [`sync_burst`](qa/battery/sync_burst.png) (S6→S7);
  earlier keyword strips [`sync_a`](qa/battery/sync_a.png), [`sync_b`](qa/battery/sync_b.png) (timing unchanged)

## Automatic checks (`node check-smooth.mjs out/preview.mp4 --scene battery`) → **RESULT: SMOOTH**
| Check | Result |
|---|---|
| Determinism (14 frames, order-independent) | ok |
| 1240 frames, all intervals 33.33 ms, 1240/1240 source frames unique | ok |
| Frozen / doubled frames | none (caught and fixed this round: a dead stop after the whip, #618, and a gap between the health number and the battery %, #667) |
| Sudden jumps | none outside declared moments (caught and fixed: S4→S5 hand-off snapped the battery from 0.98× to 0.85×, #701) |
| **Empty frames (new check)** | none; minimum 0.92% bright content pixels per frame (threshold 0.5%). The old preview failed at 20.00–20.30 s and 34.17 s |
| Audio onset at every declared impact | 15/15 within ±1 frame |

## Audio levels (`python3 sfx/measure.py out/.work/battery.mix.wav out/.work/battery.vo.wav timing.json`)
SFX = residual (mix − VO), RMS over 400 ms windows gated at −55 dBFS; "hit" = loudest 100 ms SFX window.

| Scene | VO dB | SFX dB | VO − SFX | VO − loudest hit |
|---|---|---|---|---|
| S1 | −23.7 | −35.1 | 11.3 | 8.2 |
| S2 | −23.7 | −37.0 | 13.3 | 8.1 |
| S3 | −24.3 | −36.9 | 12.6 | 8.0 |
| S4 | −23.6 | −36.0 | 12.3 | 8.7 |
| S5 | −24.2 | −37.9 | 13.7 | 8.4 |
| S6 | −24.4 | −37.9 | 13.6 | 7.8 |
| S7 | −24.2 | −37.9 | 13.6 | 7.8 |
| S8 | −23.4 | −37.0 | 13.6 | 9.1 |
| **all** | −24.2 | −36.9 | **12.8** | **7.7** |

Before: SFX ~25 dB under the VO. Now every scene is in the 10–14 dB target, and hits sit at ~8 dB under.
Peaks: mix −4.3 dBFS, VO −4.4 dBFS. No clipping: a lookahead limiter holds the output at −1 dBFS.
How: `sfx/mix.py` levels the SFX bus relative to the VO (400 ms leveller, never boosts silence), caps hits at
8.5 dB under the VO, and replaces the old global normalisation + ducking. S8 had silent SFX gaps under the tagline,
which left it at 14.4 dB; it now has a quiet bed (`hum`) and a tick on "explained".

## Your 9 points → what changed
1. **SFX audible:** see the table above.
2. **No empty frames:** the S3→S4 whip no longer pans the camera into nothing.
   - S3's elements (moon, CAPACITY bar + number) slide out left while "2 YEARS LATER" slides in from the right, in the same frames, with the battery staying in shot.
   - The battery smears horizontally and lags slightly at peak speed.
   - Motion blur window: 24 samples, 270° shutter.
   - The background pans along and drifts back during S4.
   - S6→S7 also left an empty frame: the battery now comes out of the ring burst at 0.4× instead of 0.08×.
   - check-smooth now fails on any background-only frame.
3. **Pillow redrawn:**
   - Shape: puffy body with four "ear" corners.
   - Detail: dashed seam inset from the edge, creases running in from the corners, a dimple in the middle.
   - Colour: bluish-white cloth (#DCE7F7), inner shadow along the bottom, highlight on the top puff, hard drop shadow.
   - Motion: stretches while falling and squashes on landing, with its bottom kept on the battery cap.
   - It leaves **up-left**, away from the thermometer. The heat shimmer is smothered while it lies there.
4. **Composition lower and bigger:**
   - Battery: S1 0.7→0.8× at y 540; S3 0.98× at y 860; S4 0.98× at y 860; S6 time-lapse 0.9× at y 800; S7 hourglass 0.9× (2×) at y 1085; S8 0.8×.
   - Gauge: centre at y 1210, 0.9×.
   - Lower rows: capacity / health / clock now sit at 1200–1380. The EKG baseline is at 1330.
   - Everything stays inside y 220–1450.
5. **Letter height ≥ 34 px:**
   - CATHODE/ANODE 48 px, CONSTANT 54, CAPACITY 52 (number 92), BATTERY HEALTH 52 (number 110), 12:30 150 px.
   - Gauge 0/100 62 px (20/80 112), AUTO-LIMIT 52, settings card titles 54 and "80%" 58, THE 54, S8 tagline 50.
   - LITHIUM IONS removed. The card's small "Battery" label removed.
6. **S4 one number at a time, and the S6 time-lapse:**
   - S4: BATTERY HEALTH 100→71% (21.2–21.65 s, hold), then it clears (21.97–22.17 s).
   - Only after that does the battery's own % appear and drain 52→1%, then 12:30 takes the health block's place.
   - S6 time-lapse runs night → day → night. Each night it charges and **stops at 80%**: the 80 line goes from dim to lit, thicker and glowing, with a pop + tick.
   - By day it drains 80→40%. The number counts continuously (35→80, hold, 80→40, 40→80, hold) with no jumps.
7. **S7:** the composition is centred.
   - Text lines at 300 / 470 / 652.
   - The hourglass is twice as big (0.9×) at y 1085 and is the focus. The battery is visible from the first frame of S7.
   - Its fill becomes the sand when it pinches, flips on "faster", and the sand rushes down.
8. **EKG:**
   - Starts after the pull-out has settled.
   - Runs x 130–890, inside the frame.
   - Amplitude 1.5×, stroke 22 px, longer tail, bigger head.
9. **S8:**
   - The pill and the `B.HANDLE` variable are gone.
   - FOLLOW 210 px, FOR MORE 180 px, a two-line tagline "STUFF NOBODY / EXPLAINED TO YOU" at 50 px.
   - Battery at 0.8× (was 0.62×).
   - The loop still ends exactly on frame 0.

New rules in `CLAUDE.md`:
- composition centre at y≈850–900 with big elements;
- no empty frames;
- minimum letter height of 34 px;
- SFX levels relative to the VO, plus `measure.py`.

`render.mjs --preview` now keeps the declared motion-blur windows, so whips and slams in the preview look like the final render.

## Final render — `out/battery_final.mp4`
`node render.mjs battery --out out/battery_final.mp4 --lufs -14` (sub 6, 24 samples on the whip / slams, ±795 s render). Re-rendered in full after the "upright" fixes below.

| Check | Result |
|---|---|
| Format | H.264 1080×1920, 30 fps, 1240 frames, CRF 18, BT.709; AAC 48 kHz 192k; **98.9 MB** (< 100 MB, CRF unchanged), duration 41.333 s |
| Loudness (ffmpeg `ebur128=peak=true` on the mp4) | **−14.1 LUFS** integrated, **true peak −1.2 dBTP**, LRA 1.5 LU. Mix before normalisation: −20.7 LUFS / −4.2 dBTP. Two-pass `loudnorm` (TP target −1.5 for AAC headroom); audio offset vs the unnormalised mix: 0 samples |
| `check-smooth out/battery_final.mp4 --scene battery` | **RESULT: SMOOTH**: deterministic, 1240 frames at 33.33 ms, no frozen / doubled / jerky / empty frames (min 0.91% content), 15/15 impacts with an audio onset within ±1 frame |
| Source frames | 1240/1240 unique |
| Contact sheet of the real video | `out/battery_final_sheet.png`, checked |

Fixed in check-smooth on the way: on a long final render (13 min) the SFX stem was judged stale (10-minute window), so audio sync was checked
on the full mix, where the VO masks five impacts. The stem now counts as current when it is newer than every scene source.

### Tweaks from preview 2 → verified in frames taken from the final video ([`qa/battery/final_tweaks.png`](qa/battery/final_tweaks.png): 2.1, 2.3, 13.6, 14.4, 22.3, 22.9, 26.9, 39.4, 40.4 s)
1. **EKG (S3):**
   - Sits under the battery, x 120–960, stroke 40 px (was 22), head r 30.
   - A faint full-width baseline draws on first.
   - The trace now stays drawn from the left edge up to the head instead of being a short tail.
   - Peaks stay below the battery; everything inside the frame.
2. **"100%" in the red battery (S1):**
   - Solid white, bold, with a thin dark outline + hard drop (`hudSet shadow: 'strong'`).
   - Stays white through the flight and only turns red as it lands as the headline.
   - The same style is used for the battery numbers in S4/S6/S8, so the loop's last frame still equals frame 0.
3. **12:30 (S4):** 290 px (was 150), bright white, centred under the battery. The clock icon moved next to the battery.
4. **S4:** the battery drains while the health block leaves. 71% → **1%** directly; the 52% count-down is gone.
5. **Gauge (S5):**
   - 0 / 100 at 72 px, solid white.
   - 20 / 80 moved out to radius 565 (clear of the arc and ticks).
   - Gauge set to 0.82× so that 20 / 80 still end inside x ≤ 940.
6. **Tagline (S8):** 60 px semibold (letter height ≈ 42 px), two lines, appears at **39.15 s** and stays until 40.8 s (≈ 1.6 s readable).

### Round 4: upright elements + 12:30 → full re-render
Verified in frames taken from the final video: [`qa/battery/final_upright.png`](qa/battery/final_upright.png) (21.0, 22.0, 22.6, 23.0, 23.3, 1.2, 10.8, 16.9, 18.0, 24.2 s).
1. **S4 battery upright (0°).**
   - The slow tilt to −6° and the rotation wiggle are gone. "Weak" is now shown by dimming, blinking, the drained fill and a slight slump.
   - On "dead" there is a small stretch up first, released into the slump.
2. **Whole video checked for held tilt**, each one now settles at 0°:
   - S3: the "100%" stamp (was parked at −5°), the pillow (−2°), the moon (−8°), and the thermometer (±1.5° sway, now a vertical bob).
   - S3: no held camera roll during the night (it was −1.2° → 0.6° for ~3 s).
   - S1: the idle rotation wiggle on the STOP letters is removed.
   - S5: the "?" no longer rocks ±5°.
   - S7: the camera roll only happens during the strike (0.6 s).
   - The camera's idle tilt is off for this video.
   - Tilt now only appears briefly during motion: entrances, falls, squash, the flip and impacts.
   - New rule in `CLAUDE.md` (section B + checklist).
3. **12:30:**
   - Colour #F5F7FA with a hard drop shadow plus a thin light glow (`hudSet shadow: 'glow'`).
   - It looked grey for two reasons:
     - Its exit started at 22.83 s, because `B.seg.S4.end` is the end of the speech, not of the scene. So the punchline was fully visible for only ~0.13 s.
     - Post-grading (vignette/bloom over the red mood) also pulled it to ~230/255.
   - It now holds from 22.7 to 23.14 s, then leaves over 0.32 s into S5.
4. **Why a full render instead of splicing 20.0–23.6 s:**
   - The engine has no lossless range render.
   - Splicing H.264 cleanly means re-encoding the neighbouring frames, which loses quality.
   - Fix 2 also touched S1/S3/S5/S7.
   - So the whole video was rendered again with identical settings. The audio is **bit-identical** to the previous final (decoded PCM compared, 0 difference), so sync cannot have shifted.
5. Caught by check-smooth on the way:
   - **Jump #702 (23.40 s):** the big 12:30 dropped out on an accelerating fade. The exit is now spread over 0.32 s (smoothInOut, slide + scale + fade).
   - **Near-freeze #667 (22.23 s):** in the preview, once the tilt wobble was gone. Fixed by the stretch before "dead".
   - Final result: **RESULT: SMOOTH**, 15/15 impacts in sync, −14.1 LUFS, true peak −1.2 dBTP.

### Round 5: S4 restored + upright and alive, spliced into the final
Your feedback on round 4: S4 cross-faded into S5, "1%" blinked red/white, 12:30 was too short, and the battery had gone rigid.
S4 was restored to the pre-round-4 version (`462d82c`), then only these changes were made:
1. **Battery upright (0°), alive:** breathing ±1.5% (it starts after the whip pan), a red glow pulsing slowly on the outline (new optional `bat.glow`, off everywhere else), and the last red sliver at the bottom trembling and pulsing / flashing slowly.
2. **"1%" always white.** No colour blink and no scale blink; only the red sliver blinks.
3. **12:30** is #F5F7FA with a thin glow and a small pop exactly on "lunch" (22.70 s from `timing.json`). It is fully visible until the exit starts at 23.18 s.
4. **Exit S4→S5** happens in the last 0.16 s. The title flies up, the clock spins off, the 1% shrinks into the battery and 12:30 drops out of frame, inside a motion-blur window (18 samples, 216° shutter). The battery turns into S5's white outline (match cut). No element fades over S5: from 23.37 s only the outline is left ([`sync_s4_exit.png`](qa/battery/sync_s4_exit.png), frames 690–707). The `whoosh_out` moved with the exit (23.14 s).
5. Nothing else was changed.

**Verification**, frames taken from the final video: [`qa/battery/final_s4.png`](qa/battery/final_s4.png) (21.0, 22.0, 22.8, 23.0, 23.2, 23.4 s). Battery upright, "1%" white, 12:30 bright and whole up to 23.2 s, outline only at 23.4 s.

**Splice instead of a full replacement:**
- A full render (`out/battery_final_new.mp4`) was made with identical settings.
- `splice.py` then stream-copied only the frames between the shared IDR keyframes 614 and 831 (20.47–27.70 s) into the previous final. No re-encode.
- **Video:** frames 0–613 and 831–1239 are **bit-identical** to the previous final (decoded PSNR comparison: mse 0).
- Frames 614–708 are the real change.
- Frames 709–830 (23.63–27.67 s) come from the new encode. They differ from the old file only by x264 encoding (min PSNR 42.9 dB). The raw rendered frames are byte-identical between the two code versions (checked at 20.2, 23.7, 25.0, 27.0 s by rendering both commits).
- **Audio:** the final pre-AAC PCM of the previous version is used outside 22.6–23.7 s and the new one inside, joined with 10 ms equal-power crossfades.
  - At the joins both versions differ by ≤14 LSB, so there is no click. There is no time offset (cross-correlation lag 0).
  - Before 22.55 s the decoded audio is bit-identical.
  - After 23.75 s the AAC encoder state differs slightly: about −48 dB RMS of codec noise, inaudible.
- **Result:** 1240 frames, 41.333 s, 98.8 MB, **−14.1 LUFS**, true peak **−1.1 dBTP**, `check-smooth` **RESULT: SMOOTH** (15/15 impacts in sync).

### Round 6: horizontal centre 540, important content in x 140–940
**Cause (two of them):**
1. `M.SAFE.cx` was 510 (the centre of the old safe zone x 80–940), and every centred element used it.
2. Text widths were measured during setup before the Space Grotesk weights had loaded. Fallback-font widths are 3–13% wider, so `B.place` put text up to 44 px left of its anchor. Tracked labels lost another half of their letter-spacing (the space after the last letter).

**Fix:**
- `M.SAFE = { cx: 540, left: 140, right: 940, w: 800 }` (`lib/anim.js`, `lib/brand.css`).
- Hard-coded x positions became `SAFE.cx`-relative: thermometer, moon, capacity row, clock icon, KILLING strike, S1 dive target, S3 anode impact.
- Measurement now happens after `document.fonts.load(...)`, with padding that compensates the tracking (`B.fixTracking`, also on HUD numbers).

To keep important content inside x 140–940 while holding, including camera zoom and punch-in, a few sizes were tightened (timing, animation and audio unchanged):

| Element | Before | Now | Why |
|---|---|---|---|
| EKG (S3) | x 120–960 | x 140–940 | within the safe zone |
| STOP max size | 330 px | 308 px | the settled slam reached x 130 |
| 12:30 | 290 px | 275 px | was x 125–947 |
| Gauge (S5) | 0.82× | 0.76× | needed to fit "20 / 80" inside x 140–940 around centre 540 |
| Gauge 20 / 80 labels | 100 px at radius 565 | 96 px at radius 556 | same |
| Settings card | 800 px wide, row titles 54 px | 712 px wide, row titles 50 px (letter height ≥ 34 px) | the card stays inside x 140–940 through the 1.12× punch-in |
| S6 sun / moon orbit | radius 380 | radius 300 | was touching x 948 |

`fitText` stays at 820 so headline sizes are unchanged. Real widths reach at most ~760 px.

**Measurement** (`node measure-center.mjs battery 1.5,7,14.5,21.6,26.5,31,37.6,40.4`):
- Element centres are measured from the DOM after the camera; text uses the visible letter extent.
- Stills: [`qa/battery/center_stills.png`](qa/battery/center_stills.png) (sub 6).

| t (s) | element centre x (px) | extent of all elements | max deviation from 540 |
|---|---|---|---|
| 1.5 | battery **539**, STOP **538**, CHARGING TO **539**, 83% **539** | 143–933 | 2 |
| 7 | battery **540** | -2–1081 | 0 |
| 14.5 | battery **540**, CONSTANT **540**, STRESS **540** | 212–867 | 0 |
| 21.6 | battery **541**, 2 YEARS LATER **541**, BATTERY HEALTH **541**, health bar **541**, 83% **541** | 153–929 | 1 |
| 26.5 | THE **540**, SWEET SPOT? **540**, gauge **540**, 0 **253**, 100 **828**, 20 **200**, 80 **881** | 141–931 | 0 |
| 31 | battery **539**, settings card **539**, 80% **539** | 180–898 | 1 |
| 37.6 | battery **539**, YOU’RE JUST **539**, AGING **539**, IT FASTER **538** | 247–830 | 2 |
| 40.4 | battery **542**, FOLLOW **542**, FOR MORE **542**, STUFF NOBODYEX **541** | 175–908 | 2 |

Notes on the table:
- 7.0 s: S2 macro view; the battery is bigger than the frame by design.
- 26.5 s: the battery is the gauge (`gauge` = its overlay). The 0/100 and 20/80 labels sit symmetrically at 540 ± 287 and 540 ± 341.

Bright-pixel check on the same stills (independent of the DOM; pixels ≥ 170, y 220–1450):
- Bounding-box centres are 536–544 except at 1.5 s (light rays and sparks reach the frame edges) and 31 s (bright content inside the card is left-aligned text, while the card itself is centred at 539).

**Final render after round 6:**
- `out/battery_final.mp4` was rendered in full with the same settings (sub 6, `--lufs -14`): 1240 frames, 41.333 s, 98.8 MB, −14.1 LUFS, true peak −1.3 dBTP.
- `check-smooth` **RESULT: SMOOTH**: no frozen, jerky or empty frames, and 15/15 impacts in sync.
- Frames from the video at the 8 measurement times, with the line x = 540 drawn in: [`qa/battery/final_center.png`](qa/battery/final_center.png).

Scan of the whole video, every 0.25 s: no content element is outside x 138–942 while holding. The exceptions are all transient:
- the S1 slam and its sparks;
- the S2 / S3 macro views (zoomed inside the battery);
- props entering and exiting (thermometer, pillow, clock);
- the whip pan and the S4 exit.

## Checklist (per CLAUDE.md E)
| Check | Result | Notes |
|---|---|---|
| Any element completely still > 0.5 s? | Pass | Camera breathes; the battery always has a state; no stalls in check-smooth. |
| Horizontal centre 540, content in x 140–940? | Pass | Main elements at 538–542 px (round 6 table). |
| Elements tilted while holding? | Pass | Everything settles at 0° (round 4); tilt only during motion. |
| Linear motion or plain fade? | Pass | Bezier / spring / bump only. The whip carries elements out and in; no cross-fades. |
| Text readable on a phone? | Pass | All text ≥ 34 px letter height (see point 5); numbers are sharp in every frame (HUD at frame time). |
| Composition balanced? | Pass, one note | Content now sits around y 800–1100 in every scene. **Note:** the first ~0.5 s of S1 (only the battery + STOP) still leaves y 1150–1450 empty until "CHARGING TO 100%" arrives; this follows the approved test.html opening, which I left unchanged. |
| Looks like template / generic AI? | Pass | The pillow now reads as a pillow (seam, creases, ears); one deformable character throughout. |
| SFX in sync (per frame)? | Pass | 15/15 impacts; strips for the whip, pillow, dead and burst checked frame by frame. |
| check-smooth passes, no doubled/empty frames? | Pass | RESULT: SMOOTH. |
| Numbers sharp & readable in every frame? | Pass | Never two percentages on screen at once in S4. |
| Background visible, text wins at 25% + blur? | Pass | Unchanged background; text and the battery remain the brightest elements. |

## Note
- I can't hear audio. Levels, loudness and sync were measured; whether the balance *feels* right is your call (`SFX_UNDER_VO` / `HIT_UNDER_VO` in `sfx/mix.py`).
