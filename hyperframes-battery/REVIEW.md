# REVIEW: battery explainer remake (HyperFrames)

Output: `../output/battery-hyperframes.mp4`, 1080 x 1920, 30 fps, 41.33 s, the original voiceover.

## Creative calls
- Storyline **A, "The label tells the truth"** (`STORYLINES.md`). The person asked for the file, so the recommendation was built without a stop. **B** (one night on the nightstand, one continuous take) and **C** (numbers as type, cut on the beat) are written up there to switch to.
- **Look:** a printed Li-ion cell label replaces the old dark-navy/glow/particle look, which `spec.md` bans by default. Flat label inks (yellow, ink, paper, steel, alarm red only for danger, safe green only for the fix), 8 px keylines, hard 12 px offset shadows with no blur, Archivo Black + Oswald.
- **Carrier:** the phone's battery icon. It is the hook's charger, which zooms open into the pouch cell. It comes back as the lunch-time 1% icon, the 20–80% gauge, the status-bar icon of the settings phone, and the end card.
- **Transitions with a cause:**
  - zoom through the icon;
  - colour flood: red → steel, steel → red, → night;
  - the cell shrinking into the phone;
  - a whip to the next day;
  - a carry across into the status bar;
  - a strike and fall;
  - a flood to the end card.
  There are no cross-fades.
- **Safe zone:** composition centred on x 540 (project rule), checked against TikTok's own clear zone (`check --safe-zone tiktok`).
  - All readable text is in y 240–840 at x 140–940, or in y 840–1260 at x 300–780 (the right-hand action rail).
  - Captions are 1–2 words, at least 48 px, at the bottom of the band.
- **Sound:** the original voiceover plus 23 effects from the project's own library, one per visible action. Effects rotate between three whoosh takes, each placed so its peak lands one frame after its picture.
  - **No music bed:** there is no licensed music source here (not signed in to HeyGen). Add one with `/media-use` if wanted.
- **Captions:** forced alignment of the known script with pocketsphinx's bundled model (`tools/align.py`), because whisper's model host is unreachable from this machine. They agree with the frame-verified keywords in `../timing.json` within ~0.1 s, except "box" (0.5 s early).

## Measured
- `check --safe-zone tiktok`: ok, no errors.
- `snapshot --review`: beat, seam and phone-width sheets read; the fixes below were made from them.
- Rendered file (`hyperframes render -q delivery`): 1240 frames, 41.33 s, 4.9 MB.
- `hyperframes audio` on it:
  - sound present, no clipping;
  - the loudest moment is at 26.44 s, on the payoff "80" (26.39 s).
- The mix came out at −20.6 LUFS. It was then loudness-normalised (two-pass `loudnorm`, video stream-copied) to **−14.0 LUFS, true peak −1.2 dBTP**, the project's upload target.
- `output/battery-hyperframes_sheet.png`: 10 frames taken from the MP4 at the SPEC's QA times.

What I only looked at: colour harmony and readability at phone width.

Nobody listened to the sound: it was measured, not heard.

## Fixed during review
| Problem | Fix |
|---|---|
| Settings UI text 30–38 px (below the 34 px letter-height rule) | The settings phone is now 760 px wide with all text above y 840 |
| CATHODE/ANODE labels and the "illustrative" note under 34 px letter height | Enlarged |
| A 2.5 s stretch of an empty icon before the markers | A "?" on "sweet spot" |
| Lock-screen clock showing above the pillow | Pillow lands higher |
| 117 clip-path elements in the captions (the warning says this can render black frames) | Captions reveal with opacity + scale instead |
| Caption groups that wrapped or fell to 36 px | 1–2 word groups, never below 48 px |
| A grey "2 YEARS LATER" visible before it was said | Hidden until the word |
| STOP wider than 800 px | Smaller |
| Effects stacked on one lane without durations | Durations and lanes per overlap |

## Weakest shot, and what I would change with more time
- **Weakest:** the lower half of every frame (below the captions, y > 1260). It is plain ground, because the TikTok UI covers it. With more time I'd carry a quiet texture of the label medium there (a printed barcode or spec strip).
- **Cell cutaway, 5.3–9.5 s:** reads well but is small, at 40% of the frame width (the narrow lower band limits it). A second, closer framing on the separator while the ions cross would help.
- **Music:** a bed with one change at the payoff (26.4 s) would lift the film.

## Warnings kept on purpose
- `composition_file_too_large` on `compositions/captions.html`. It is generated from the transcript by `tools/gen_root.py`, one group per line.
- Info `container_overflow` on the pillow before it drops: it waits above the frame.
- Info `content_overlap` on `#lunch-pct` at 23.32 s: the 1% passes 12:30 while both leave the frame.
