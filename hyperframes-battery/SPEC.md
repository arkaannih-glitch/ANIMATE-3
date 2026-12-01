# SPEC: storyline A, "The label tells the truth"

GOAL:    the viewer stops charging to 100% at night and turns on the phone's charge limit.
OUTPUT:  HyperFrames, 1080 x 1920 (9:16, TikTok), 30 fps.
TIME:    41.326 s x 30 = 1240 frames. No music: the voiceover is the clock (word times in
         `assets/transcript.json`, forced-aligned; keywords verified frame by frame in `../timing.json`).
SAFE:    composition centre x = 540 (project rule). Readable content inside the TikTok clear zone:
         y 240-840 at x 140-940; y 840-1260 at x 300-780 (narrowed symmetric to 540, the action rail
         reaches 780). Captions sit at the bottom of the band, box bottom at y 1236.
LOOK:    printed Li-ion cell label.
         inks: label yellow #FFD60A, ink #111111, paper #F4F4F2, cell steel #C9CED4,
               alarm red #E5302A (danger only), safe green #1E9E5A (the fix only);
               night ground #1B1F2A with large lit objects (never small things floating).
         keyline 8 px ink on every drawn object; shadow = hard offset 12 px 12 px 0, ink, no blur.
         display: Archivo Black, uppercase, tracking -1%, 140-300 px; labels: Oswald 600, uppercase,
         tracking +4%, 34-48 px; numbers on objects: Archivo Black.
         no gradients except the foil highlight on the pouch (2 flat bands), grain 0, vignette 0.
OBJECTS: phone battery icon: rounded body (r 56), separate nub, fill that drains and recolours;
         pouch cell: silver foil (#D9DCE0) with darker seal flap (#AEB4BB), two metal tabs, a white
         printed label "LI-ION POLYMER" with warning pictograms; cutaway: cathode lattice (hex sites),
         dashed separator, graphite anode (horizontal sheets), ions = yellow dots with ink keyline;
         bed + pillow (white cloth, seam, creases) + phone; thermometer; phone lock screen; clock face;
         settings screen with two rows and real toggles.
MOTION:  enter expo.out 0.45-0.6 s; moves power2.inOut; exits power3.in, 40-50% of the entrance;
         pops back.out(1.6) on scale only; number count-ups are steps (no roll); words land dead still.
         stagger: ions 40-80 ms, words 60-120 ms. Motion blur on (render-time) for the fast moves.
SHOTS (absolute s, anchor word in quotes):
  1 hook     0.00-3.12  yellow. STOP + icon 96% at frame 0; counts to 100 on "100%" (1.98), turns red,
                        bump; 2.62 zoom through the icon (power3.in 0.5 s) -> its red fill is the frame.
  2 cell     3.12-9.54  red floods to steel 0.4 s; pouch cell settles from 1.25x. "box" 5.25: the
                        front panel splits open (cutaway). "lithium ions" 5.55: ions pop onto the
                        cathode. "Charging" 6.89 -> 9.0: ions cross the separator into the graphite.
  3 stress   9.54-15.41 same cutaway. "100%" 10.0: FULL chip lands, ground floods red. "packed" 11.34 ->
                        "tight" 12.19: extra ions squeeze in, sheets bow, pressure arrows push.
                        "stress" 14.33: one impact, the pouch swells 4% then holds a 2% bulge (subtle).
  4 heat     15.41-20.28 cell shrinks into a phone on a bed at night. "heat" 15.56: thermometer in.
                        "overnight" 16.72: lock screen 02:14, 100%. "pillow" 17.75: pillow drops
                        (stretch, squash). "wears out" 18.55 -> "faster" 19.43: MAX CAPACITY 100 -> 85%
                        (marked illustrative).
  5 lunch    20.28-23.34 whip to day (paper). "two-year-old" 21.12: 2 YEARS LATER lands. "dead" 22.29:
                        icon drains to 1% red. "lunch" 22.61: 12:30 lands under the phone.
  6 sweet    23.34-27.32 the icon flies to centre on green-white; "20" 25.83 and "80" 26.39 markers drop,
                        the band between fills green; payoff "20-80%" lands (riser into impact on 80).
  7 settings 27.32-34.16 the icon shrinks into a phone's status bar; Settings > Battery screen.
                        "charge limit" 30.31 toggle on; "optimized charging" 31.41 toggle on;
                        "Check" 32.78 punch-in on the rows.
  8 aging    34.16-38.39 paper. "killing" 34.81 KILLING lands; "just" 36.04 red strike, KILLING falls;
                        "aging" 36.52 AGING prints in its place; "faster" 36.93 the icon's capacity
                        outline steps down.
  9 follow   38.39-41.33 yellow. the icon charges and stops at 80% (green lock line); STOP AT 80% lands
                        and holds >= 2 s to the end.
SOUND:   VO 1.0. SFX (project library, one lane): whoosh on scene moves (3 takes rotated), pop on
         numbers and ions landing, tick on toggles, one impact (click + body + sub) on "stress",
         riser into impact on "80". Every hit lands 1 frame after its picture.
BANNED:  dark navy void with small floating things; glow, bloom, neon, particles as decoration; purple
         or blue gradients, glass cards; cream paper + serif + mono caps labels + pills; everything
         centred-and-fading-up; titles that drift after landing; breathing/pulsing loops on titles and
         UI; corner labels, HUD readouts, frame borders; three cards in a row; idle tilt on anything
         at rest (project rule); cross-fades between worlds.
QA:      frames 0.0 (thumbnail), 2.0 (100% red), 5.6 (cutaway + ions), 12.3 (packed), 17.9 (pillow),
         22.8 (1% + 12:30), 26.6 (payoff 20-80), 31.6 (toggles on), 36.7 (AGING), 40.5 (end card).
         Each must read in one second at phone size, with everything readable inside the safe zone.
