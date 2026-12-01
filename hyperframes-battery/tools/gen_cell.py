#!/usr/bin/env python3
"""Writes compositions/cell.html and compositions/stress.html: the pouch cell and its cutaway.

Both scenes share one geometry (pouch box 440 x 680 at 320,270 so it is centred on x 540), so the
cut from "cell" to "stress" is invisible. Static markup with stable ids keeps the scenes editable;
re-run after changing the geometry:  python3 tools/gen_cell.py
"""
from pathlib import Path

PX, PY, PW, PH = 320, 270, 440, 680          # pouch box in the frame
LATTICE = [(48 + c * 34 + (17 if r % 2 else 0), 175 + r * 52) for r in range(9) for c in range(5)]
SHEETS = [140 + k * 60 for k in range(9)]                               # anode graphite sheets (y)
SLOTS = [(x, 170 + k * 60) for k in range(8) for x in (268, 322, 376)]  # ion spots between sheets
ION_START = [LATTICE[i] for i in (1, 3, 5, 8, 11, 13, 16, 18, 22, 25, 27, 31, 34, 38)]
EXTRA_FROM = [(-40, 230), (-40, 330), (-40, 430), (-40, 530), (-40, 280), (-40, 380), (-40, 480), (-40, 580)]

STYLE = f"""
    #root {{ position: absolute; inset: 0; overflow: hidden; }}
    .cut-bg {{ position: absolute; inset: 0; }}
    .pouch {{ position: absolute; left: {PX}px; top: {PY}px; width: {PW}px; height: {PH}px; }}
    .pouch svg {{ position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }}
    .front {{ position: absolute; inset: 0; }}
    .front-l {{ clip-path: inset(0 50% 0 0); }}
    .front-r {{ clip-path: inset(0 0 0 50%); }}
    .part-label {{
      position: absolute; top: 112px; width: 180px; text-align: center;
      font-family: "Oswald", sans-serif; font-weight: 600; font-size: 42px; letter-spacing: 0.04em;
      color: var(--ink); text-transform: uppercase; line-height: 1;
    }}
"""


def pouch_back(sheets=True):
    """Foil pouch with the open interior (cathode lattice, separator, graphite anode)."""
    s = ['<svg viewBox="0 0 440 680">',
         '<rect x="18" y="56" width="428" height="630" rx="22" fill="var(--ink)" />',
         '<rect x="120" y="0" width="50" height="60" fill="#B8BEC5" stroke="var(--ink)" stroke-width="6" />',
         '<rect x="270" y="0" width="50" height="60" fill="#B8BEC5" stroke="var(--ink)" stroke-width="6" />',
         '<rect x="6" y="44" width="428" height="630" rx="22" fill="#D9DCE0" stroke="var(--ink)" stroke-width="8" />',
         '<rect x="10" y="48" width="420" height="44" rx="18" fill="#AEB4BB" />',
         '<rect x="30" y="104" width="180" height="548" rx="10" fill="#E6EBF0" stroke="var(--ink)" stroke-width="4" />',
         '<rect x="230" y="104" width="180" height="548" rx="10" fill="#F1F1EE" stroke="var(--ink)" stroke-width="4" />',
         '<line x1="220" y1="110" x2="220" y2="646" stroke="var(--ink)" stroke-width="5" stroke-dasharray="14 10" />']
    s += [f'<circle cx="{x}" cy="{y}" r="7" fill="#7D8A99" />' for x, y in LATTICE]
    if sheets:
        s += [f'<rect class="sheet" x="242" y="{y}" width="156" height="12" rx="6" fill="#2B2B2B" />' for y in SHEETS]
    s.append('</svg>')
    return '\n        '.join(s)


def ions(prefix, n, positions, extra_from=None):
    out = ['<svg viewBox="0 0 440 680" style="overflow: visible">']
    for i in range(n):
        x, y = positions[i]
        extra = f' {prefix}-extra' if extra_from is not None and i >= extra_from else ''
        out.append(f'<circle id="{prefix}-ion{i}" class="{prefix}-ion{extra}" cx="{x}" cy="{y}" r="15" fill="var(--label-yellow)" stroke="var(--ink)" stroke-width="5" />')
    out.append('</svg>')
    return '\n        '.join(out)


def front_panel():
    """The closed pouch: foil face with the printed cell label (no numbers: none in the source)."""
    return '\n        '.join([
        '<svg viewBox="0 0 440 680">',
        '<rect x="6" y="44" width="428" height="630" rx="22" fill="#D9DCE0" stroke="var(--ink)" stroke-width="8" />',
        '<rect x="10" y="48" width="420" height="44" rx="18" fill="#AEB4BB" />',
        '<rect x="44" y="100" width="22" height="560" fill="#E9ECEF" />',
        '<rect x="76" y="130" width="300" height="470" rx="12" fill="var(--paper)" stroke="var(--ink)" stroke-width="5" />',
        '<rect x="76" y="130" width="300" height="70" fill="var(--label-yellow)" stroke="var(--ink)" stroke-width="5" />',
        '<text x="226" y="290" text-anchor="middle" font-family="Archivo Black" font-size="74" fill="var(--ink)">LI-ION</text>',
        '<text x="226" y="350" text-anchor="middle" font-family="Oswald" font-weight="600" font-size="40" letter-spacing="2" fill="var(--ink)">POLYMER CELL</text>',
        # pictograms: no fire, no bin
        '<g fill="none" stroke="var(--ink)" stroke-width="7">',
        '<circle cx="166" cy="480" r="46" /><path d="M166 508 C140 494 148 468 166 446 C170 466 186 470 178 492 C174 504 168 508 166 508 Z" fill="var(--ink)" stroke="none" /><line x1="134" y1="448" x2="198" y2="512" stroke="var(--alarm-red)" />',
        '<circle cx="286" cy="480" r="46" /><rect x="266" y="458" width="40" height="50" rx="4" /><line x1="260" y1="454" x2="312" y2="454" /><line x1="254" y1="448" x2="318" y2="512" stroke="var(--alarm-red)" />',
        '</g>',
        '<text x="226" y="575" text-anchor="middle" font-family="Oswald" font-weight="600" font-size="30" letter-spacing="2" fill="var(--ink)">RECHARGEABLE</text>',
        '</svg>'])


def cell_html():
    T = dict(box=2.13, ions=2.43, charge=3.77)
    js = [
        'const tl = gsap.timeline({ paused: true });',
        # colour flood from the hook's red fill to cell steel; the pouch settles out of the zoom
        'tl.fromTo("#cell-bg", { backgroundColor: "#E5302A" }, { backgroundColor: "#C9CED4", duration: 0.45, ease: "power2.inOut" }, 0);',
        'tl.fromTo("#cell-pouch", { scale: 1.35, y: 40 }, { scale: 1, y: 0, duration: 0.7, ease: "expo.out" }, 0);',
        # "box": the front splits open like two doors
        f'tl.to("#cell-front-l", {{ x: -560, duration: 0.5, ease: "power3.in" }}, {T["box"] - 0.1});',
        f'tl.to("#cell-front-r", {{ x: 560, duration: 0.5, ease: "power3.in" }}, {T["box"] - 0.04});',
        f'tl.set(["#cell-front-l", "#cell-front-r"], {{ opacity: 0 }}, {T["box"] + 0.47});',
        f'tl.fromTo(".cell-plabel", {{ opacity: 0, y: 12 }}, {{ opacity: 1, y: 0, duration: 0.35, ease: "expo.out", stagger: 0.08 }}, {T["box"] + 0.3});',
        # "lithium ions": ions pop onto the cathode sites
        f'tl.fromTo(".cell-ion", {{ scale: 0, transformOrigin: "50% 50%" }}, {{ scale: 1, duration: 0.32, ease: "back.out(2)", stagger: 0.045 }}, {T["ions"]});',
        # "Charging": the crossing arrow, then every ion crosses the separator into the graphite
        f'tl.fromTo("#cell-arrow", {{ scaleX: 0, transformOrigin: "0% 50%" }}, {{ scaleX: 1, duration: 0.35, ease: "expo.out" }}, {T["charge"]});',
    ]
    for i, ((x0, y0), (x1, y1)) in enumerate(zip(ION_START, SLOTS)):
        js.append(f'tl.to("#cell-ion{i}", {{ attr: {{ cx: {x1}, cy: {y1} }}, duration: 0.75, ease: "power2.inOut" }}, {T["charge"] + 0.15 + i * 0.1:.2f});')
    js.append('window.__timelines["cell"] = tl;')
    return f"""<template>
  <style>{STYLE}
    #cell-arrow {{ position: absolute; left: 470px; top: 1000px; width: 140px; height: 60px; }}
  </style>
  <div id="root" data-composition-id="cell" data-width="1080" data-height="1920">
    <div id="cell-bg" class="cut-bg"></div>
    <div id="cell-pouch" class="pouch">
      <div class="back">
        {pouch_back()}
      </div>
      <div id="cell-lab-cat" class="part-label cell-plabel" style="left: 30px">Cathode +</div>
      <div id="cell-lab-ano" class="part-label cell-plabel" style="left: 230px">Anode &minus;</div>
      <div class="ions">
        {ions('cell', len(ION_START), ION_START)}
      </div>
      <div id="cell-front-l" class="front front-l">
        {front_panel()}
      </div>
      <div id="cell-front-r" class="front front-r">
        {front_panel()}
      </div>
    </div>
    <svg id="cell-arrow" viewBox="0 0 140 60"><path d="M6 30 H118 M92 8 L124 30 L92 52" fill="none" stroke="var(--ink)" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" /></svg>
  </div>
  <script>
    (function () {{
      {chr(10).join('      ' + l for l in js).strip()}
    }})();
  </script>
</template>
"""


def stress_html():
    T = dict(full=0.46, packed=1.80, tight=2.65, stress=4.79, out=5.42)
    n0 = len(ION_START)
    js = [
        'const tl = gsap.timeline({ paused: true });',
        # "100%": FULL lands, the ground floods to alarm red
        f'tl.fromTo("#stress-bg", {{ backgroundColor: "#C9CED4" }}, {{ backgroundColor: "#E5302A", duration: 0.4, ease: "power2.inOut" }}, {T["full"]});',
        f'tl.fromTo("#stress-full", {{ scale: 1.5, opacity: 0, filter: "blur(10px)" }}, {{ scale: 1, opacity: 1, filter: "blur(0px)", duration: 0.3, ease: "expo.out" }}, {T["full"]});',
        # "packed in so tight": more ions squeeze in from the cathode side (hidden until then)
        f'tl.set(".stress-extra", {{ opacity: 0 }}, 0);',
    ]
    for j in range(len(EXTRA_FROM)):
        x1, y1 = SLOTS[n0 + j]
        js.append(f'tl.fromTo("#stress-ion{n0 + j}", {{ attr: {{ cx: {EXTRA_FROM[j][0]}, cy: {EXTRA_FROM[j][1]} }}, opacity: 1 }}, {{ attr: {{ cx: {x1}, cy: {y1} }}, opacity: 1, duration: 0.6, ease: "power3.out", immediateRender: false }}, {T["packed"] + j * 0.08:.2f});')
    js += [
        # graphite sheets bow under the load, pressure arrows push in on "tight"
        f'tl.to("#stress-anode", {{ scaleX: 1.07, transformOrigin: "50% 50%", duration: 0.5, ease: "power2.out" }}, {T["tight"]});',
        f'tl.fromTo(".stress-push", {{ x: (i) => (i < 2 ? -50 : 50), opacity: 0 }}, {{ x: 0, opacity: 1, duration: 0.4, ease: "expo.out", stagger: 0.07 }}, {T["tight"]});',
        # crowded ions tremble (finite, deterministic)
        f'tl.to(".stress-ion", {{ x: (i) => (i % 2 ? 2.5 : -2.5), y: (i) => (i % 3 ? -2 : 2), duration: 0.06, ease: "sine.inOut", repeat: 34, yoyo: true }}, {T["tight"] + 0.3});',
        # "stress": one hit; the pouch swells and keeps a subtle bulge (factual: stress, not drama)
        f'tl.fromTo("#stress-pouch", {{ scaleX: 1 }}, {{ scaleX: 1.045, duration: 0.12, ease: "power2.out" }}, {T["stress"]});',
        f'tl.to("#stress-pouch", {{ scaleX: 1.02, duration: 0.5, ease: "back.out(1.4)" }}, {T["stress"] + 0.12});',
        # hand-off: the cell shrinks toward the phone of the next scene, the ground goes to night
        f'tl.to("#stress-full", {{ y: -160, opacity: 0, filter: "blur(8px)", duration: 0.25, ease: "power3.in" }}, {T["out"]});',
        f'tl.to(".stress-push", {{ opacity: 0, duration: 0.15, ease: "power2.in" }}, {T["out"]});',
        f'tl.to("#stress-pouch", {{ scale: 0.42, y: -30, duration: 0.45, ease: "power3.in" }}, {T["out"]});',
        f'tl.to("#stress-bg", {{ backgroundColor: "#1B1F2A", duration: 0.4, ease: "power2.inOut" }}, {T["out"] + 0.05});',
        'window.__timelines["stress"] = tl;',
    ]
    anode = '\n        '.join(['<svg viewBox="0 0 440 680">'] + [f'<rect x="242" y="{y}" width="156" height="12" rx="6" fill="#2B2B2B" />' for y in SHEETS] + ['</svg>'])
    positions = SLOTS[:n0] + list(EXTRA_FROM)
    push = ''.join(
        f'<svg class="stress-push" style="left:{x}px; top:{y}px" viewBox="0 0 90 70"><path d="{d}" fill="var(--ink)" /></svg>'
        for x, y, d in [(196, 450, 'M0 10 L60 35 L0 60 Z'), (196, 650, 'M0 10 L60 35 L0 60 Z'),
                        (794, 450, 'M90 10 L30 35 L90 60 Z'), (794, 650, 'M90 10 L30 35 L90 60 Z')])
    return f"""<template>
  <style>{STYLE}
    #stress-anode {{ position: absolute; inset: 0; }}
    .stress-push {{ position: absolute; width: 90px; height: 70px; }}
    #stress-full {{
      position: absolute; left: 0; width: 1080px; top: 985px; text-align: center;
      font-family: "Archivo Black", sans-serif; font-size: 120px; line-height: 1; color: var(--ink);
    }}
  </style>
  <div id="root" data-composition-id="stress" data-width="1080" data-height="1920">
    <div id="stress-bg" class="cut-bg"></div>
    <div id="stress-pouch" class="pouch">
      <div class="back">
        {pouch_back(sheets=False)}
      </div>
      <div id="stress-anode">
        {anode}
      </div>
      <div class="part-label" style="left: 30px">Cathode +</div>
      <div class="part-label" style="left: 230px">Anode &minus;</div>
      <div class="ions">
        {ions('stress', len(positions), positions, extra_from=n0)}
      </div>
    </div>
    {push}
    <div id="stress-full">100%</div>
  </div>
  <script>
    (function () {{
      {chr(10).join('      ' + l for l in js).strip()}
    }})();
  </script>
</template>
"""


if __name__ == '__main__':
    root = Path(__file__).resolve().parent.parent / 'compositions'
    (root / 'cell.html').write_text(cell_html())
    (root / 'stress.html').write_text(stress_html())
    print('wrote cell.html, stress.html')
