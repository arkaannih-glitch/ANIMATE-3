#!/usr/bin/env python3
"""Writes compositions/captions.html (from assets/transcript.json) and index.html (scene hosts,
voiceover, sound effects). Re-run after changing scene windows, words or cues:
    python3 tools/gen_root.py
"""
import json
import wave
from pathlib import Path


def wav_len(p):
    with wave.open(str(p)) as w:
        return w.getnframes() / w.getframerate()

ROOT = Path(__file__).resolve().parent.parent
DUR = 41.326
FPS = 30

# scene windows (s): voiceover sentence gaps from ../timing.json; S3 is split on "Add heat"
SCENES = [("hook", 0.0, 3.12), ("cell", 3.12, 9.54), ("stress", 9.54, 15.41), ("heat", 15.41, 20.28),
          ("lunch", 20.28, 23.34), ("sweet", 23.34, 27.32), ("settings", 27.32, 34.16),
          ("aging", 34.16, 38.39), ("follow", 38.39, DUR)]

# sound effects: (id, file, picture time in s, peak offset in the file in s, volume)
# each starts so that its peak lands one frame after the picture (sound.md §4)
F = 1 / FPS
CUES = [
    ("sfx-100", "pop_big", 1.98, 0.002, 0.45),         # icon hits 100%
    ("sfx-zoom", "whoosh_in", 3.12, 0.345, 0.4),        # zoom through the icon
    ("sfx-open", "whoosh_out", 5.30, 0.09, 0.32),       # the pouch opens
    ("sfx-ions", "pop", 5.55, 0.002, 0.4),              # ions land on the cathode
    ("sfx-full", "pop_big", 10.0, 0.002, 0.42),         # FULL / 100%
    ("sfx-stress", "impact", 14.33, 0.011, 0.38),       # the cell swells
    ("sfx-shrink", "whoosh_slam", 15.41, 0.321, 0.32),  # cell -> phone
    ("sfx-pillow", "whoosh_in", 17.75, 0.345, 0.38),    # pillow lands
    ("sfx-cap", "tick", 18.59, 0.001, 0.45),            # capacity starts dropping
    ("sfx-whip", "whoosh_out", 20.1, 0.09, 0.4),        # whip to the next day
    ("sfx-dead", "pop", 22.29, 0.002, 0.45),            # 1%
    ("sfx-lunch", "tick", 22.7, 0.001, 0.45),           # 12:30
    ("sfx-twenty", "pop", 25.83, 0.002, 0.4),           # marker 20
    ("sfx-riser", "riser", 26.39, 1.351, 0.3),          # into the payoff
    ("sfx-eighty", "impact", 26.39, 0.011, 0.4),        # marker 80, band fills
    ("sfx-carry", "whoosh_slam", 27.62, 0.321, 0.3),    # icon into the status bar
    ("sfx-toggle1", "tick", 30.46, 0.001, 0.5),         # charge limit on
    ("sfx-toggle2", "tick", 31.66, 0.001, 0.5),         # optimized charging on
    ("sfx-exit", "whoosh_in", 34.16, 0.345, 0.32),      # settings leave
    ("sfx-strike", "whoosh_out", 36.08, 0.09, 0.32),    # KILLING struck and falls
    ("sfx-step1", "tick", 36.93, 0.001, 0.4),           # capacity steps down
    ("sfx-step2", "tick", 37.21, 0.001, 0.36),
    ("sfx-lock", "pop", 39.29, 0.002, 0.42),            # stops at 80%
]


CAPTION_TEXT = {'two-year-old': '2-year-old'}   # same words, fits the band at >= 48 px


def caption_groups(words):
    """1-3 words a group; break at sentence ends, pauses >= 150 ms, or past 9 letters."""
    groups, cur = [], []
    for i, w in enumerate(words):
        cur.append(w)
        nxt = words[i + 1] if i + 1 < len(words) else None
        text = ' '.join(x['text'] for x in cur)
        end_sentence = nxt is None or nxt['segment'] != w['segment'] or w['text'][-1:] in '.?!'
        pause = nxt is not None and nxt['start'] - w['end'] >= 0.15
        too_long = nxt is not None and len((text + nxt['text']).replace(' ', '')) > 9   # keeps the font >= 48 px in the 480 px band
        if end_sentence or pause or too_long or len(cur) == 3:
            groups.append(cur)
            cur = []
    return groups


def captions_html():
    words = json.load(open(ROOT / 'assets' / 'transcript.json'))
    for w in words:
        w['text'] = CAPTION_TEXT.get(w['text'], w['text'])
    groups = caption_groups(words)
    html, js = [], ['const tl = gsap.timeline({ paused: true });']
    for gi, g in enumerate(groups):
        start = max(0.15, g[0]['start'])
        nxt = groups[gi + 1][0]['start'] if gi + 1 < len(groups) else DUR
        end = min(g[-1]['end'] + 0.45, nxt - 0.03, DUR - 0.02)
        text = ' '.join(w['text'] for w in g).upper()
        size = min(54, int((440 - 30 * len(g)) / (len(text.replace(' ', '')) * 0.8)))   # Archivo Black caps ~0.8 em; never wraps
        spans = ''.join(f'<span id="cap-w{w["id"][1:]}" class="cap-word">{w["text"]}</span>' for w in g)
        html.append(f'<div id="cap-g{gi}" class="cap-group" style="font-size:{size}px">{spans}</div>')
        js.append(f'tl.set("#cap-g{gi}", {{ opacity: 1, visibility: "visible" }}, {start:.3f});')
        for w in g:
            js.append(f'tl.fromTo("#cap-w{w["id"][1:]}", {{ opacity: 0, scale: 1.22 }}, {{ opacity: 1, scale: 1, duration: 0.16, ease: "expo.out" }}, {max(start, w["start"]):.3f});')
        fade = round(min(0.1, (end - start) * 0.4), 3)
        js.append(f'tl.to("#cap-g{gi}", {{ opacity: 0, duration: {fade}, ease: "power2.in" }}, {end - fade:.3f});')
        js.append(f'tl.set("#cap-g{gi}", {{ opacity: 0, visibility: "hidden" }}, {end:.3f});')
    js.append('window.__timelines["captions"] = tl;')
    body = '\n    '.join(html)
    script = '\n      '.join(js)
    return f"""<template>
  <style>
    #root {{ position: absolute; inset: 0; pointer-events: none; }}
    .cap-group {{
      position: absolute; left: 300px; width: 480px; bottom: 684px; text-align: center;
      visibility: hidden; opacity: 0; line-height: 1.12; white-space: nowrap;
      font-family: "Archivo Black", sans-serif; text-transform: uppercase; color: var(--paper);
    }}
    .cap-word {{
      display: inline-block; background: var(--ink); padding: 6px 12px 8px; margin: 0 3px; opacity: 0;
    }}
  </style>
  <div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
    {body}
  </div>
  <script>
    (function () {{
      {script}
    }})();
  </script>
</template>
"""


def index_html():
    hosts = '\n'.join(
        f'      <div id="{sid}" data-composition-id="{sid}" data-composition-src="compositions/{sid}.html" '
        f'data-start="{a}" data-duration="{round(b - a, 3)}" data-track-index="1" data-track-kind="graphics" '
        f'data-width="1080" data-height="1920" style="z-index: 1"></div>'
        for sid, a, b in SCENES)
    lanes, rows = [], []
    for cid, f, t, peak, vol in sorted(CUES, key=lambda c: c[2] - c[3]):
        st = max(0.0, t + F - peak)
        d = round(wav_len(ROOT / 'assets' / 'sfx' / f'{f}.wav'), 3)
        lane = next((i for i, e in enumerate(lanes) if e <= st), None)
        if lane is None:
            lanes.append(0.0); lane = len(lanes) - 1
        lanes[lane] = st + d
        rows.append(f'      <audio id="{cid}" class="clip" src="assets/sfx/{f}.wav" data-start="{st:.3f}" '
                    f'data-duration="{d}" data-track-index="{5 + lane}" data-volume="{vol}"></audio>')
    sfx = '\n'.join(rows)
    variables = json.dumps([
        {"id": "label-yellow", "type": "color", "label": "Label yellow", "default": "#FFD60A"},
        {"id": "ink", "type": "color", "label": "Ink", "default": "#111111"},
        {"id": "paper", "type": "color", "label": "Paper", "default": "#F4F4F2"},
        {"id": "alarm-red", "type": "color", "label": "Alarm red", "default": "#E5302A"},
        {"id": "safe-green", "type": "color", "label": "Safe green", "default": "#1E9E5A"},
        {"id": "night", "type": "color", "label": "Night", "default": "#1B1F2A"},
    ])
    return f"""<!doctype html>
<html lang="en" data-composition-variables='{variables}'>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      :root {{
        --label-yellow: #FFD60A; --ink: #111111; --paper: #F4F4F2;
        --alarm-red: #E5302A; --safe-green: #1E9E5A; --night: #1B1F2A;
      }}
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: var(--ink); }}
      #root {{ position: relative; width: 1080px; height: 1920px; overflow: hidden; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{DUR}" data-width="1080" data-height="1920" data-motion-blur="on">
{hosts}
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="{DUR}" data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920" style="z-index: 5"></div>
      <audio id="vo" class="clip" src="assets/audio/vo.mp3" data-start="0" data-duration="{DUR}" data-track-index="4" data-volume="1"></audio>
{sfx}
    </div>
    <script>
      window.__timelines = window.__timelines || {{}};
      window.__timelines["main"] = gsap.timeline({{ paused: true }});
    </script>
  </body>
</html>
"""


if __name__ == '__main__':
    (ROOT / 'compositions' / 'captions.html').write_text(captions_html())
    (ROOT / 'index.html').write_text(index_html())
    print('wrote captions.html, index.html')
