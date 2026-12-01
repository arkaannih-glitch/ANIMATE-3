# storyboard — touch ("maker desk" restyle)

VO `vo/touch.mp3` · 42.60 s · 1278 frames @ 30 fps · 1080×1920 · timing in `timing.md` / `timing.json` (unchanged).
Reference: `ref/maker_desk_ref.png` + `ref/maker_desk_ref.html` (its CSS/SVG values are used directly, ×2 for 1080×1920).
Code: `scenes/touch.html` + `scenes/touch/` — `core.js` (motion system, headline / tape / pen / meter / crosshair),
`desk.js` (mat, props, lamp), `props.js` (phone, sausage, hands, glove, pen, salt, drops, weight), `stack3d.js`
(CSS-3D stack + desk tilt), `s01…s11*.js` (scenes), `main.js` (driver).

## Revision notes (P0–P7)
One pointing-hand component (index at the thumb-side edge, thumb beside it, three curled knuckles; bare + knit glove),
all arms from below / bottom-right, title complete at frame 0, one big desk (camera pans, nothing slides over the phone),
S6 on the desk with a 5 KG weight, plates behind 3D-shot headlines, 2× meter with slide in/out, idle hands, lamp ±2 %.
See `qa.md`.

## World
One continuous desk (cutting mat `#2D5A4E`, 20 px grid `#4D7B6E`, 100 px grid `#6F9D8F`, 45° guides, arcs, ruler ticks +
numbers on the top edge). The phone lives at x 0–1080; a polaroid corner to the right (x ≈ 1620); a vintage CRT to the
left (x ≈ −560). The camera pans/pushes along the same desk — no cuts.
- Light: one warm lamp top-left (screen-space radial pool + darker edges). Every shadow falls bottom-right; offset and
  blur grow with the object's height above the mat (`K.shadowCSS(h)`); impacts make the lamp sway (shadows wobble).
- Props (reference style): resistors, LEDs, red/blue jumper wires with highlights (sway very slightly), paper tape,
  sticky note with blue pen doodle, coffee rings. On their own layer (parallax 0.96) with depth-of-field blur 2–4 px.
- Grain: thin luma grain in post (5), no bloom, no flash, no chromatic aberration.
- Palette: mat/grids, cream `#F4EFE2`, yellow `#FFCF4A/#FFD95E`, red `#D9442E`, blue `#2F6FD6/#2A3F8F`, ITO `#E9D7A6`,
  chat green `#1F6F5C`, sausage gradient from the reference; skin and knit grey for hands/glove; phosphor green only
  inside the CRT.

## Layout (safe zone of the brief)
Text left-aligned at x 76 (max x 940), headlines from y 242 (ink ≥ 230). Interaction inside x 76–940, y 230–1450.
Phone centred at x 540 (440×880, centre y 1080). TOUCH SIGNAL meter always at (76, 1318) on a strip of tape.

## Motion system (unchanged constants, `K.*`)
DUR micro 0.20 / standard 0.38 / transition 0.42 s · EASE_OUT `(0.16,1,0.3,1)` in · EASE_IN `(0.7,0,0.84,0)` out ·
SPRING 5.7 % / 245 ms (small things only) · big objects smoothInOut, no overshoot · physical slides = fast start, long
friction decel + tiny settle (`K.slide`) · tap = hover → 10 px back-off → strike → contact (phone dip 0.98) ·
impacts (F46, F99, F1078, F1216) = camera bump ≤ 5 px / 4 frames + lamp sway + SFX, no flash.

## Beats
| # | time (s) | VO | picture | text |
|---|---|---|---|---|
| S1 | 0.00–2.35 | Your phone screen works with a sausage. | Reference layout. Frame 0: sausage already moving toward the glass; props blurred (focus = phone + sausage). Contact F46: cream ripple, blue pen ✓ drawn beside the phone, meter passes (yellow). Mom types → "why are you texting with a sausage". | "Your phone works with a **sausage.**" + `// test 01 · capacitive touch` |
| S2 | 2.35–3.92 | But not with gloves. | Sausage slides out along its axis; grey knit glove (jacket sleeve) taps F99: nothing, red pen ✗, meter barely moves. | "But not with **gloves.**" |
| S3 | 3.92–7.95 | When the iPhone launched in Korea, sausage sales actually went up. | Camera pans right along the desk while a polaroid slides in (night city, snow, a shop window lights on "launched"); tape label. Polaroid + sticky note already lie in the top-right corner of the desk (the camera pans there); sausages drop onto the mat when it arrives and pile up; blue pen arrow ↑ on "went up". Nothing slides over the phone. | tape `SOUTH KOREA · WINTER 2009–10`; "Sausage sales **went up.**" |
| S4 | 7.95–10.58 | People were using them to text in the cold. | Pan back + push-in on the keyboard; snow drifts over the desk; the sausage types "so cold", each key lights. | — |
| S5 | 10.58–11.60 | Here's why. | Camera pulls back from the keyboard to the whole phone. | "Here's **why.**" |
| S6 | 11.60–15.30 | Your screen doesn't feel pressure. It feels electricity. | On the desk, phone from above: a big iron "5 KG" swings in, sinks (shadow shrinks), lands on "pressure", phone sinks 2 px, screen does nothing, meter 0; red pen cross on a sticky note. Weight lifted out; second sticky note gets a yellow pen bolt. 15.3: snap-zoom into the glass (3.2×, no bezel bars). | "Not **pressure.**" / "It feels **electricity.**" |
| S7 | 15.30–18.85 | Under the glass is a grid of tiny electric fields. | Zoom out; the camera tilts to 3/4 (whole desk on CSS 3D planes); glass + ITO sheet lift off the phone, display switches off; ITO lines draw on; thin cream field lines. | tapes `GLASS`, `ELECTRODES · ITO (transparent)`, `DISPLAY`; "A grid of tiny **electric fields.**" |
| S8 | 18.85–24.86 | Your finger is salty and full of water, so it conducts, and pulls a little charge right where you tap. | Salt shaker + water drop slide onto the desk (tape labels). Finger from above, touches on "conducts": nearest field lines bend into it, yellow charge flows grid → finger, that crossing dims, crosshair locks, meter passes. | "Your finger **conducts.**"; tape `X 312 · Y 845` |
| S9 | 24.86–29.96 | That's also why rain makes your phone go crazy. Every drop looks like a finger. | Back to the top view. Drops fall onto the glass (refraction), each fires a red fake crosshair; chat glitches; meter jumps. | "That's why **rain** goes crazy." / "Every drop looks like **a finger.**" |
| S10 | 29.96–33.46 | Gloves block it. A plastic pen does nothing. | 3D side view. Knit glove stays a fabric-thickness away: field lines bend only slightly, meter ≤ 20 %. Clear pen touches: lines pass through unchanged, meter flat. Red pen ✗ for both. | "Gloves **block it.**" / "A plastic pen does **nothing.**" |
| S11 | 33.46–38.54 | The first finger touchscreen? Built in 1965, for air traffic control. | Pan left to a small vintage CRT; push-in until its phosphor screen fills the frame (green, scanlines, curved edges); radar sweep; fingertip selects a blip on "air". No human figure. | "The first **touchscreen?**" / "Built in **1965.**" + tape `1965 · Royal Radar Establishment, UK` |
| S12 | 38.54–42.60 | Sixty years later, it still can't tell your finger from a sausage. | Zoom out of the CRT, pan back to the phone (frame-0 position/scale). Finger + sausage tap side by side, two identical crosshairs, two meter bars pass, sticky note slides in and gets a pen "=" on "can't" (impact). Then everything returns to the frame-0 layout. | "It still **can't tell.**" + `// test 02 · finger vs sausage` |

## Accuracy
Mutual capacitance: ITO row/column electrodes under the glass, field between them at each crossing; a conductive finger
(salt water) pulls part of it → that crossing's signal drops → X/Y. Charge flows grid → finger. Pressure does nothing.
Drops conduct → fake touches. Knit glove = too far / insulating (slight bend, below threshold). Plastic pen = insulator.
1965: E. A. Johnson, Royal Radar Establishment (UK), capacitive touch for air-traffic control. No real phone brand.
