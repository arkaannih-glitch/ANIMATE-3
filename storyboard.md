# storyboard — touch

VO `vo/touch.mp3` · 42.60 s · 1278 frames @ 30 fps · 1080×1920 · timing in `timing.md` / `timing.json`.
Code: `scenes/touch.html` + `scenes/touch/*.js` (one continuous timeline, one camera).

## Global system (constants in `scenes/touch/core.js` → `K`)

| | value |
|---|---|
| DUR micro / standard / transition | 0.20 s / 0.38 s / 0.42 s (range 150–250 / 300–450 / 350–500 ms) |
| EASE_OUT (enter) | `cubic-bezier(0.16, 1, 0.3, 1)` |
| EASE_IN (exit) | `cubic-bezier(0.7, 0, 0.84, 0)` |
| SPRING (small objects only) | stiffness 600, damping 33 → ≈5% overshoot, settles (±2%) in ≈0.24 s |
| Big objects (phone, screen stack, CRT) | EASE_OUT / smoothInOut, ≥0.5 s, never overshoot |
| Stagger | 40–60 ms per item (+jitter) |
| Keyword | Space Grotesk 700, yellow, ≤3 words, centre x 540, y ≈ 340 (top third). In: y +20→0, scale 0.92→1 (SPRING) on the word onset. Out: opacity→0 in 0.20 s (EASE_IN, + scale 1→0.97). One keyword at a time. Sharp layer (no motion blur). |
| Labels | 500 uppercase tracking, white/cyan, ≥ 48 px |
| Tap | anticipation: tip backs off 10 px (0.15 s) → strike (EASE_IN 0.12 s) → contact frame; phone dips scale 0.98 → 1.0 (no squash). |
| Camera | one camera for everything; breathing ±1.2 %; push-in 3–5 % during explanation beats; shake ONLY on the camera at the 4 impacts (≤ 6 px, 4 frames = 133 ms), flash ≤ 40 %. |
| Depth | bg (base 0 / blobs 0.25 / PCB 0.4 / grid 0.5 / sparks 0.8) · objects z 1 · front particles z 1.15 |
| Glow | only electric things (ripples, field lines, electrodes, charge particles, bolt): blurred copy behind + additive. Text never glows. |
| Colour | navy + white; yellow = keyword/emphasis; cyan = electric/info; green ✓; red ✗ only. Phosphor green in S11 only. |

Props (all flat 2D, 16 px white stroke, rounded): **generic phone** (no logo, no notch shape of any brand, a centred dot camera, no buttons), **sausage** (capsule with tied ends + shine), **pointing hand** (index finger + cuff), **gloved hand** (knit cuff, mitten-like index), **plastic pen**, **crosshair** (4 corner brackets + centre dot — the SAME symbol in S1, S8, S9, S12).

## Beats

| # | time (s) | VO | picture | text | SFX |
|---|---|---|---|---|---|
| S1 HOOK | 0.00–2.35 | *Your phone screen works with a sausage.* | Frame 0: phone at home (centre 540, 900), sausage already travelling up-left toward the screen. Anticipation (backs off 10 px) 1.30–1.42, contact **F46 (1.533, "sausage")**: phone dip 0.98, cyan ripple rings (glow), crosshair SPRINGs in, the tapped bubble lights up. **IMPACT**. | `SAUSAGE ✓` (✓ green) on F46 | tap + ripple blip, impact stack, whoosh_in at start |
| S2 | 2.35–4.05 | *But not with gloves.* | Sausage exits right (EASE_IN), gloved hand enters bottom-left at the same frames. Tap at **F99 (3.30, "gloves")**: phone dips, screen does NOTHING (no ripple), small red ✗ SPRINGs at the contact. **IMPACT** (dull). | `GLOVES ✗` (✗ red) on F99 | whoosh_out/in, dull thud + impact stack |
| T2 | 3.95–4.40 | — | Ring from the S1 tap point expands (EASE_OUT 0.45 s) = circular mask; inside it the night scene. Ring edge cyan. | | whoosh_in |
| S3a | 4.05–5.95 | *When the iPhone launched in Korea,* | Night (background night mode), falling snow (2 parallax depths), snowy ground. Generic phone (no brand) rises from the snow and lights up on "launched" (5.15). | label `SOUTH KOREA · 2009` (cyan, label style) at 4.50 | wind bed, pop on launch |
| S3b | 5.95–8.06 | *sausage sales actually went up.* | Phone sinks; sausage icons drop and stack into a pile (stagger 55 ms, SPRING). On "went up" (7.36) a yellow arrow shoots up beside the pile and the pile lifts. No numbers / axes / chart. | `SAUSAGE SALES` on 6.10 | ticks per sausage, riser → pop_big |
| T3 | 7.95–8.40 | — | Match cut: top sausage of the pile flies + scales into the close-up typing sausage; pile exits down; phone close-up rises (big, slower). | | whoosh |
| S4 | 8.06–10.58 | *People were using them to text in the cold.* | Close-up: lower half of the phone (keyboard + input), sausage taps keys on syllables (8.38 … 10.03), each key lights cyan, typed text grows "so cold". Snow in front (z 1.15). | — (typing text is the focus) | tick per key (vary) |
| S5 / T4 | 10.58–11.70 | *Here's why.* | Snap-zoom into the glass at the tap point (camera ×9, accel, motion blur ×18); at 11.40 the macro glass appears zoomed and settles. | — | whoosh_slam end 11.40, click arrive |
| S6a | 11.59–13.75 | *Your screen doesn't feel pressure.* | 3D stack edge-on (elevation 0°): glass slab, thin electrode layer, display. Weight icon descends and presses on "pressure" (12.89): nothing reacts. Red strike draws across the weight. | `PRESSURE` on 12.89, red strike line 13.15 | thump (muted), scratch strike |
| S6b | 13.75–15.53 | *It feels electricity.* | Weight lifts out; lightning bolt (two-tone yellow, glow) SPRINGs in on "feels" (14.23), crackles. | `ELECTRICITY` on 14.47 | zap |
| S7 / T5 | 15.53–18.85 | *Under the glass is a grid of tiny electric fields.* | Bolt shatters into 12 segments that fly into the electrode grid (complete on "grid" 16.76) while the camera tilts to 35° and the layers separate (exploded view). Labels `GLASS` (16.10), `ELECTRODES` (16.76), `DISPLAY` (17.10). Field-line loops at every crossing switch on from "electric" (17.70) and pulse softly. | `ELECTRIC FIELDS` on 17.70 | whoosh, tiny ticks, hum |
| S8 | 18.85–24.86 | *Your finger is salty and full of water, so it conducts, and pulls a little charge right where you tap.* | Layers close up, push-in 4 %. Hand descends from above (19.1–20.0). Tags `SALT` (20.02) + `WATER` (20.72) at the fingertip. "conducts" (21.70): the field loops at the nearest crossing bend up into the fingertip. 22.6–24.6: charge particles with short trails flow from the grid into the finger, that crossing dims; crosshair locks, `X 312 · Y 845` (sharp) on "tap" (24.36). | `CONDUCTS` on 21.70 | zap_small, particle ticks, lock blip |
| S9 / T7 | 24.86–29.96 | *That's also why rain makes your phone go crazy. Every drop looks like a finger.* | Camera to front view (90°), the plane becomes the phone screen, phone outline draws on. Raindrops fall and land on the glass; UI glitches (jerky scroll, ghost ripples). "drop" (28.62): every drop gets the exact S8 crosshair (stagger 50 ms). | `RAIN` on 25.82 → `FAKE TOUCH` on 28.62 | rain patter, glitch, blips |
| S10 / T8 | 29.96–33.46 | *Gloves block it. A plastic pen does nothing.* | Drops slide off, camera back to side view (12°). Glove lowers: field loops squash and bounce away, never enter it; red ✗ on "block" (30.75). Glove out, pen in: loops pass straight through unchanged, red ✗ on "nothing" (32.71). | `GLOVES ✗` on 30.20 → `PLASTIC PEN ✗` on 31.72 | thud, whoosh, ✗ pops |
| S11 / T9 | 33.46–38.54 | *The first finger touchscreen? Built in 1965, for air traffic control.* | Colour grade shifts to monochrome phosphor green + scanlines + curved-edge vignette (scan beam sweeps down 33.45–33.85; not a shape morph). Big `?` SPRINGs in on "first" (33.80). CRT monitor with radar sweep; **IMPACT F1078 (35.933, "1965")**. Fingertip (hand from below) touches a blip on "air" (37.39): blip lights + ring. No human figure. | `1965` + label `ROYAL RADAR ESTABLISHMENT · UK` | glitch-on, radar beeps, impact stack, ping on touch |
| S12 / T10 | 38.54–42.60 | *Sixty years later, it still can't tell your finger from a sausage.* | Grade back to brand (beam sweeps up), CRT box morphs into the phone. Hand (left) and sausage (right) tap side by side, identical crosshairs. **IMPACT F1216 (40.533, "can't")**: yellow `=` slams between them. Crosshair pulses on "finger" (41.20) and "sausage" (41.70). 42.05–42.60: hand and `=` leave, sausage pulls back to its frame-0 pose → last frame = first frame. | `SAME TOUCH` on 40.53 (out 41.95) | taps, impact stack, settle whoosh |

## Loop
Frame 1277 must match frame 0: phone at (540, 900) scale 1, sausage at its start pose, no keyword. Checked in qa.md (h).

## Accuracy notes
- Mutual capacitance: rows + columns of electrodes under the glass; fields arch between them at each crossing; a conductive finger pulls part of that field/charge away → that crossing's signal drops → the controller reads X/Y. Charge flows grid → finger, never finger → screen.
- No mechanical buttons are drawn; pressure does nothing.
- Water drops = conductive → read as touches; gloves (insulator) and plastic pen (insulator) don't couple.
- 1965: E. A. Johnson, Royal Radar Establishment (Malvern, UK), capacitive touch display for air traffic control.
