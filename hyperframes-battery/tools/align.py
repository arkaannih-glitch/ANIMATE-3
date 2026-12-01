#!/usr/bin/env python3
"""Word timings for the voiceover by forced alignment (offline; whisper's model host is blocked).

    python3 tools/align.py ../timing.json assets/audio/vo.mp3 assets/transcript.json

Each sentence of timing.json (exact text, measured start/end) is aligned against its slice of
the VO with pocketsphinx's bundled en-us model. Numbers are spoken words for the aligner and
are mapped back to their on-screen form ("100%", "20", "two-year-old").
Output: [{ "id": "w0", "text": "Stop", "start": 0.12, "end": 0.41 }, ...] (HyperFrames captions).
"""
import json
import re
import subprocess
import sys

from pocketsphinx import Decoder, get_model_path
import os

SR = 16000
# display token -> spoken words in the dictionary
SPOKEN = {"100%": ["one", "hundred", "percent"], "20": ["twenty"], "80": ["eighty"],
          "two-year-old": ["two", "year", "old"]}


def tokens(text):
    out = []
    for raw in text.split():
        disp = raw.strip('.,?!')
        key = disp.lower()
        words = SPOKEN.get(disp) or SPOKEN.get(key) or [re.sub(r"[^a-z']", '', key)]
        out.append((disp, words))
    return out


def main():
    timing, audio, out = sys.argv[1:4]
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', audio, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'],
                         check=True, capture_output=True).stdout
    model = os.path.join(get_model_path(), 'en-us')
    words_out = []
    for seg in json.load(open(timing))['segments']:
        a = max(0.0, seg['measured']['start'] - 0.15)
        b = seg['measured']['end'] + 0.15
        chunk = pcm[int(a * SR) * 2:int(b * SR) * 2]
        toks = tokens(seg['text'])
        spoken = [w for _, ws in toks for w in ws]
        dec = Decoder(hmm=os.path.join(model, 'en-us'), dict=os.path.join(model, 'cmudict-en-us.dict'),
                      loglevel='FATAL', samprate=SR)
        dec.set_align_text(' '.join(spoken))
        dec.start_utt()
        dec.process_raw(chunk, full_utt=True)
        dec.end_utt()
        segs = [s for s in dec.seg() if s.word not in ('<s>', '</s>', '<sil>', '[NOISE]') and not s.word.startswith('+')]
        times = [(a + s.start_frame / 100, a + (s.end_frame + 1) / 100) for s in segs]
        if len(times) != len(spoken):
            sys.exit(f"{seg['id']}: aligned {len(times)} of {len(spoken)} words: {[s.word for s in segs]}")
        i = 0
        for disp, ws in toks:
            st, en = times[i][0], times[i + len(ws) - 1][1]
            i += len(ws)
            words_out.append({'id': f'w{len(words_out)}', 'text': disp, 'start': round(st, 3), 'end': round(en, 3), 'segment': seg['id']})
    json.dump(words_out, open(out, 'w'), indent=1)
    print(f'{len(words_out)} words -> {out}')


if __name__ == '__main__':
    main()
