// Shared core for scenes/touch.html: motion system, timing, element registry, keyword system
// and the props (phone, sausage, hands, glove, pen, crosshair, ripple).
// Requires lib/anim.js, lib/camera.js, lib/background.js.
(function () {
  const { ease, spring, bump, clamp, lerp, prog, wiggle, hash, rand, mix, set, SAFE, FPS } = M;
  const K = (window.K = { scenes: [], sfx: [], impacts: [], blur: [], els: [] });
  const NS = 'http://www.w3.org/2000/svg';

  // ================================================================== MOTION SYSTEM
  // Durations (s). micro: icons, particles, text exit · standard: objects / text in-out · transition: scene changes
  K.DUR = { micro: 0.2, standard: 0.38, transition: 0.42 };
  K.EASE_OUT = M.bezier(0.16, 1, 0.3, 1);        // entering
  K.EASE_IN = M.bezier(0.7, 0, 0.84, 0);         // leaving
  // SPRING: ~5% overshoot, settles (within 2%) in ~0.24 s. Small objects only (icons, keywords, crosshair).
  K.SPRING = { stiffness: 600, damping: 33 };
  K.spring = (dt) => (dt <= 0 ? 0 : spring(dt, K.SPRING));
  // Big objects (phone, screen stack, CRT): no overshoot, slower.
  K.BIG = (p) => ease.smoothInOut(clamp(p));
  K.STAGGER = 0.05;                              // 40-60 ms per group item
  K.KEY_Y = 340;                                 // keyword line, top third
  K.HOME = { x: SAFE.cx, y: 900, s: 1 };         // phone home pose (frame 0 = last frame)
  K.snap = (t) => Math.round(t * FPS) / FPS;     // snap a time to a frame boundary (impacts)
  // enter / exit progress helpers
  K.inP = (t, at, dur = K.DUR.standard) => K.EASE_OUT(clamp((t - at) / dur));
  K.outP = (t, at, dur = K.DUR.standard) => K.EASE_IN(clamp((t - at) / dur));
  // visible window helper: 0 before `a`, 1 inside, fades with ease at both ends
  K.win = (t, a, b, din = K.DUR.standard, dout = K.DUR.micro) => K.inP(t, a, din) * (1 - K.outP(t, b, dout));

  // ================================================================== TIMING
  K.load = async () => {
    K.timing = await (await fetch('../timing.json')).json();
    K.seg = Object.fromEntries(K.timing.segments.map((s) => [s.id, s]));
  };
  K.w = (seg, word, nth = 0) => {
    const hits = K.seg[seg].words.filter((x) => x.w === word);
    if (!hits[nth]) throw new Error(`no word "${word}" in ${seg}`);
    return hits[nth].t;
  };

  // ================================================================== ELEMENTS
  K.$ = (id) => document.getElementById(id);
  K.reg = (el) => { K.els.push(el); return el; };
  K.el = (tag, attrs = {}, parent = null, text = null) => {
    const svgTags = ['svg', 'g', 'path', 'rect', 'circle', 'line', 'text', 'clipPath', 'defs', 'polyline', 'polygon', 'ellipse', 'linearGradient', 'radialGradient', 'stop', 'use', 'mask'];
    const el = svgTags.includes(tag) ? document.createElementNS(NS, tag) : document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    if (text != null) el.textContent = text;
    if (parent) parent.append(el);
    return el;
  };
  // display (not visibility): a child with visibility:visible would still show inside a hidden parent
  K.show = (el, on = true) => { el.style.display = on ? '' : 'none'; };
  K.hideAll = () => { for (const el of K.els) el.style.display = 'none'; };
  const f = (v) => (Math.abs(v) < 1e-4 ? 0 : v).toFixed(2);
  // SVG group transform: translate to (x, y), rotate r, scale s (sx/sy), optional opacity
  K.tf = (g, { x = 0, y = 0, s = 1, sx = 1, sy = 1, r = 0, o = 1 } = {}) => {
    g.setAttribute('transform', `translate(${f(x)} ${f(y)}) rotate(${f(r)}) scale(${(s * sx).toFixed(4)} ${(s * sy).toFixed(4)})`);
    g.style.opacity = clamp(o).toFixed(3);
    K.show(g, o > 0.002);
  };
  K.attr = (el, o) => { for (const [k, v] of Object.entries(o)) el.setAttribute(k, typeof v === 'number' ? f(v) : v); };
  K.cue = (c) => K.sfx.push(c);
  K.scene = (def) => { K.scenes.push(def); return def; };

  // camera base that puts world point P at screen point S with zoom z (focus = camera focus)
  K.camAt = (z, P, S = P, focus = [SAFE.cx, SAFE.cy]) => ({
    zoom: z, x: S[0] - focus[0] - z * (P[0] - focus[0]), y: S[1] - focus[1] - z * (P[1] - focus[1]),
  });

  // tap envelope: anticipation back-off, strike, contact at `at`. Returns offset along the approach
  // direction (px, + = toward the screen) relative to the contact pose.
  //   back: px backed off before the strike (8-12), lift: px off the glass after release
  K.tapOffset = (t, at, { back = 10, hoverGap = 46, release = 0.45, lift = 22 } = {}) => {
    const a0 = at - 0.42, a1 = at - 0.15;          // hover (gap) -> anticipation back-off -> strike
    if (t < a0) return -hoverGap;
    if (t < a1) return -hoverGap - back * ease.smoothInOut((t - a0) / (a1 - a0));
    if (t < at) return lerp(-hoverGap - back, 0, ease.accel((t - a1) / (at - a1)));
    if (t < at + release) return 0;
    return -lift * K.EASE_OUT(clamp((t - at - release) / 0.35));
  };
  // phone dip at contact: 1 -> 0.98 (2 frames) -> 1 (0.25 s), never below / above (rigid object)
  K.dip = (t, at) => {
    const dt = t - at;
    if (dt < 0) return 1;
    if (dt < 2 / FPS) return 1 - 0.02 * ease.smoothInOut(dt / (2 / FPS));
    return 1 - 0.02 * (1 - K.EASE_OUT(clamp((dt - 2 / FPS) / 0.25)));
  };

  // ================================================================== GLOW
  // Electric elements only: a blurred copy behind, additive. Text never uses this.
  K.glowGroup = (parent, std = 7) => {
    const g = K.el('g', { filter: `url(#glow${std})` }, parent);
    g.style.mixBlendMode = 'screen';
    return g;
  };

  // ================================================================== KEYWORDS + LABELS
  // One keyword at a time, top third, centre 540. Lives in #txt (camera evaluated at frame time,
  // computed from ft only) -> sharp in every frame. Icons (✓ / ✗) are drawn SVG, not glyphs.
  K.kws = [];
  K.keyword = (text, at, out, { icon = null, size = 124, color = '#FFD60A', y = K.KEY_Y, strike = null } = {}) => {
    const el = K.reg(K.el('div', { class: 'kw t-head' }, K.$('txt')));
    el.style.fontSize = `${size}px`;
    el.style.color = color;
    const span = K.el('span', {}, el, text);
    let ic = null, st = null;
    if (icon) {
      ic = K.el('svg', { viewBox: '-50 -50 100 100', class: 'kwicon' }, el);
      ic.style.width = ic.style.height = `${Math.round(size * 0.78)}px`;
      const col = icon === 'check' ? '#3DDC84' : '#FF4D4D';
      K.el('circle', { r: 44, fill: col }, ic);
      const p = K.el('path', {
        d: icon === 'check' ? 'M-22 2 L-6 18 L24 -16' : 'M-17 -17 L17 17 M17 -17 L-17 17',
        fill: 'none', stroke: '#0B0F1A', 'stroke-width': 13, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      }, ic);
      ic._mark = p;
    }
    if (strike) {
      st = K.el('div', { class: 'strike' }, el);
    }
    const kw = { el, span, ic, st, at, out, y, strike, size };
    K.kws.push(kw);
    return kw;
  };
  K.labels = [];
  K.label = (text, at, out, { x = SAFE.cx, y = K.KEY_Y, size = 50, color = '#3DDCFF', anchor = 'center', lines = null, pill = false } = {}) => {
    const el = K.reg(K.el('div', { class: `lbl t-label${pill ? ' pill' : ''}` }, K.$('txt')));
    el.style.fontSize = `${size}px`;
    el.style.color = color;
    if (lines) lines.forEach((l) => K.el('div', {}, el, l)); else el.textContent = text;
    const lb = { el, at, out, x, y, anchor, follow: null };
    K.labels.push(lb);
    return lb;
  };
  K.measureText = () => {
    for (const kw of K.kws) {
      M.fitText(kw.span, kw.ic ? 640 : 760, kw.size);
      kw.wh = [kw.el.offsetWidth, kw.el.offsetHeight];
    }
    for (const lb of K.labels) {
      const ls = parseFloat(getComputedStyle(lb.el).letterSpacing) || 0;
      lb.el.style.paddingLeft = `${ls.toFixed(2)}px`;   // tracking after the last letter: keep ink centred
      lb.wh = [lb.el.offsetWidth, lb.el.offsetHeight];
    }
  };
  // draw keywords + labels at frame time ft (camera of #txt is applied by main.js)
  K.drawText = (ft) => {
    for (const kw of K.kws) {
      if (ft < kw.at - 1e-6 || ft > kw.out + K.DUR.micro) { K.show(kw.el, false); continue; }
      const q = K.spring(ft - kw.at);                     // SPRING in: y +20 -> 0, scale 0.92 -> 1
      const o = clamp((ft - kw.at) / 0.1) * (1 - K.outP(ft, kw.out, K.DUR.micro));
      const sOut = 1 - 0.03 * K.outP(ft, kw.out, K.DUR.micro);
      const [w, h] = kw.wh;
      set(kw.el, { x: SAFE.cx - w / 2, y: kw.y - h / 2 + 20 * (1 - q), s: lerp(0.92, 1, q) * sOut, o });
      K.show(kw.el, o > 0.002);
      if (kw.ic) {   // icon pops a hair after the word (overlapping action)
        const qi = K.spring(ft - kw.at - 0.06);
        kw.ic.style.transform = `scale(${lerp(0.4, 1, qi).toFixed(3)})`;
        kw.ic._mark.style.strokeDasharray = '80';
        kw.ic._mark.style.strokeDashoffset = (80 * (1 - K.EASE_OUT(clamp((ft - kw.at - 0.08) / 0.22)))).toFixed(1);
      }
      if (kw.st) {   // red strike drawn across the word
        const p = K.EASE_OUT(clamp((ft - kw.strike) / 0.25));
        kw.st.style.transform = `scaleX(${p.toFixed(3)})`;
        kw.st.style.opacity = p > 0.001 ? '1' : '0';
      }
    }
    for (const lb of K.labels) {
      if (ft < lb.at - 1e-6 || ft > lb.out + K.DUR.micro) { K.show(lb.el, false); continue; }
      const p = K.EASE_OUT(clamp((ft - lb.at) / K.DUR.standard));
      const o = (1 - K.outP(ft, lb.out, K.DUR.micro));
      const [w, h] = lb.wh;
      const [x, y] = lb.follow ? lb.follow(ft) : [lb.x, lb.y];
      const ax = lb.anchor === 'left' ? x : lb.anchor === 'right' ? x - w : x - w / 2;
      // label = one calm block: slides up 14 px while a centre wipe opens it
      set(lb.el, { x: ax, y: y - h / 2 + 14 * (1 - p), o: o * clamp(p * 3) });
      lb.el.style.clipPath = `inset(0 ${(50 * (1 - p)).toFixed(2)}% 0 ${(50 * (1 - p)).toFixed(2)}%)`;
      K.show(lb.el, o > 0.002);
    }
  };

  // ================================================================== PROPS
  const WHITE = '#F5F7FA', NAVY = '#0B0F1A', CYAN = '#3DDCFF', YEL = '#FFD60A';
  K.C = { WHITE, NAVY, CYAN, YEL, RED: '#FF4D4D', GREEN: '#3DDC84',
    SAUS: '#C2474E', SAUS_D: '#8C2E3C', SKIN: '#EEF1F6', SKIN_D: '#C3CBDA', GLOVE: '#2C4373', GLOVE_D: '#1C2C4F' };
  const STROKE = 16;
  K.STROKE = STROKE;

  // ---------------------------------------------------------------- phone
  // Generic phone, local centre (0,0): body 480x980, screen 436x936. No logo, no brand notch, no buttons.
  K.PH = { bw: 480, bh: 980, sw: 436, sh: 936 };
  K.makePhone = (parent, id) => {
    const g = K.reg(K.el('g', { id }, parent));
    const P = { g };
    P.shadow = K.el('rect', { x: -240, y: -490 + 26, width: 480, height: 980, rx: 84, fill: 'rgba(3,5,10,.45)' }, g);
    P.body = K.el('rect', { x: -240, y: -490, width: 480, height: 980, rx: 84, fill: '#182238', stroke: WHITE, 'stroke-width': STROKE }, g);
    const cid = `${id}-clip`;
    const defs = K.el('defs', {}, g);
    const cp = K.el('clipPath', { id: cid }, defs);
    K.el('rect', { x: -218, y: -468, width: 436, height: 936, rx: 62 }, cp);
    P.screen = K.el('rect', { x: -218, y: -468, width: 436, height: 936, rx: 62, fill: '#0F1B36' }, g);
    P.ui = K.el('g', { 'clip-path': `url(#${cid})` }, g);
    P.fxg = K.el('g', { 'clip-path': `url(#${cid})` }, g);        // ripples, drops, glitch (clipped to the glass)
    P.glare = K.el('path', { d: 'M-218 -150 L-60 -468 L40 -468 L-218 60 Z', fill: 'rgba(255,255,255,.045)', 'clip-path': `url(#${cid})` }, g);
    P.cam = K.el('circle', { cx: 0, cy: -432, r: 9, fill: '#05080F', stroke: 'rgba(245,247,250,.25)', 'stroke-width': 3 }, g);
    // --- UI: a generic chat app
    const ui = K.el('g', {}, P.ui);
    P.scroll = ui;
    K.el('rect', { x: -218, y: -468, width: 436, height: 118, fill: 'rgba(61,220,255,.07)' }, ui);
    K.el('circle', { cx: -150, cy: -398, r: 26, fill: 'rgba(61,220,255,.55)' }, ui);
    K.el('rect', { x: -110, y: -414, width: 150, height: 14, rx: 7, fill: 'rgba(245,247,250,.55)' }, ui);
    K.el('rect', { x: -110, y: -390, width: 92, height: 12, rx: 6, fill: 'rgba(245,247,250,.25)' }, ui);
    P.bubbles = [];
    const bub = (x, y, w, h, mine) => {
      const b = K.el('g', {}, ui);
      const r = K.el('rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 30, fill: mine ? 'rgba(61,220,255,.32)' : 'rgba(245,247,250,.13)' }, b);
      const lines = [];
      for (let i = 0; i < Math.max(1, Math.floor(h / 44)); i++) {
        lines.push(K.el('rect', { x: x - w / 2 + 26, y: y - h / 2 + 24 + i * 30, width: (w - 52) * (i % 2 ? 0.62 : 0.9), height: 12, rx: 6, fill: 'rgba(245,247,250,.55)' }, b));
      }
      P.bubbles.push({ g: b, r, x, y, w, h, mine });
    };
    bub(-62, -282, 270, 84, false);
    bub(66, -168, 238, 84, true);
    bub(-52, -40, 290, 116, false);
    bub(70, 86, 226, 84, true);          // tap target (S1)
    bub(-70, 196, 250, 84, false);
    P.extra = [];                         // scroll content for the glitch (below the fold)
    for (let i = 0; i < 4; i++) {
      const mine = i % 2 === 0;
      const x = mine ? 64 : -58, y = 330 + i * 120;
      const b = K.el('rect', { x: x - 120, y: y - 40, width: 240, height: 80, rx: 30, fill: mine ? 'rgba(61,220,255,.32)' : 'rgba(245,247,250,.13)' }, ui);
      P.extra.push(b);
    }
    // keyboard (hidden unless typing)
    P.kb = K.el('g', {}, P.ui);
    K.el('rect', { x: -218, y: 150, width: 436, height: 320, fill: '#0A1328' }, P.kb);
    P.input = K.el('rect', { x: -196, y: 166, width: 392, height: 70, rx: 35, fill: 'rgba(245,247,250,.1)', stroke: 'rgba(61,220,255,.5)', 'stroke-width': 3 }, P.kb);
    P.typed = K.el('text', { x: -170, y: 214, fill: WHITE, 'font-size': 38, 'font-weight': 700, 'font-family': 'Space Grotesk' }, P.kb);
    P.caret = K.el('rect', { x: 0, y: 182, width: 4, height: 40, fill: CYAN }, P.kb);
    P.keys = [];
    const rows = [10, 9, 7];
    rows.forEach((n, ri) => {
      const kw = 36, gap = 6, w = n * kw + (n - 1) * gap;
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + i * (kw + gap) + kw / 2, y = 272 + ri * 54;
        P.keys.push({ x, y, el: K.el('rect', { x: x - kw / 2, y: y - 22, width: kw, height: 44, rx: 9, fill: 'rgba(245,247,250,.16)' }, P.kb) });
      }
    });
    P.keys.push({ x: 0, y: 434, el: K.el('rect', { x: -110, y: 412, width: 220, height: 44, rx: 10, fill: 'rgba(245,247,250,.16)' }, P.kb) });
    return P;
  };
  // st: { x, y, s, o, scroll, lit: [{i, a}], bubbleLit, kb, typed, caret }
  K.drawPhone = (P, st) => {
    K.tf(P.g, { x: st.x, y: st.y, s: st.s, o: st.o ?? 1 });
    P.body.style.strokeOpacity = st.bodyStroke ?? 1;
    P.scroll.setAttribute('transform', `translate(0 ${f(-(st.scroll || 0))})`);
    P.bubbles.forEach((b, i) => {
      const a = i === 3 ? (st.bubbleLit || 0) : 0;
      b.r.setAttribute('fill', b.mine ? `rgba(61,220,255,${(0.32 + 0.5 * a).toFixed(3)})` : 'rgba(245,247,250,.13)');
      b.g.setAttribute('transform', a > 0.001 ? `translate(${b.x} ${b.y}) scale(${(1 + 0.04 * a).toFixed(4)}) translate(${-b.x} ${-b.y})` : '');
    });
    const kb = st.kb || 0;
    P.kb.style.opacity = kb.toFixed(3);
    P.kb.setAttribute('transform', `translate(0 ${f(320 * (1 - kb))})`);
    P.keys.forEach((k, i) => {
      const a = (st.lit && st.lit[i]) || 0;
      k.el.setAttribute('fill', a > 0.01 ? mix('#2A3550', CYAN, a) : 'rgba(245,247,250,.16)');
    });
    P.typed.textContent = st.typed || '';
    const tw = st.typed ? P.typed.getComputedTextLength() : 0;
    P.caret.setAttribute('x', f(-170 + tw + 6));
    P.caret.style.opacity = st.caret ?? 0;
  };
  K.phoneToWorld = (st, lx, ly) => [st.x + lx * st.s, st.y + ly * st.s];

  // ---------------------------------------------------------------- sausage (tip at 0,0 pointing up)
  K.makeSausage = (parent, id) => {
    const g = K.reg(K.el('g', { id }, parent));
    const S = { g };
    K.el('rect', { x: -60, y: 26, width: 120, height: 470, rx: 60, fill: 'rgba(3,5,10,.4)' }, g);   // hard drop shadow
    // tie at the far end
    K.el('path', { d: 'M-16 470 Q0 492 16 470 L22 512 Q0 524 -22 512 Z', fill: K.C.SAUS_D, stroke: WHITE, 'stroke-width': 10, 'stroke-linejoin': 'round' }, g);
    S.body = K.el('rect', { x: -60, y: 0, width: 120, height: 476, rx: 60, fill: K.C.SAUS, stroke: WHITE, 'stroke-width': STROKE }, g);
    // inner shade (right) + highlight (left) + grill marks: reads as a sausage, not a capsule
    K.el('path', { d: 'M30 40 Q44 238 30 436', fill: 'none', stroke: K.C.SAUS_D, 'stroke-width': 18, 'stroke-linecap': 'round', opacity: 0.8 }, g);
    K.el('path', { d: 'M-30 52 Q-40 170 -32 270', fill: 'none', stroke: 'rgba(255,255,255,.55)', 'stroke-width': 12, 'stroke-linecap': 'round' }, g);
    for (const y of [150, 236, 322]) {
      K.el('path', { d: `M-34 ${y + 16} L26 ${y - 16}`, fill: 'none', stroke: K.C.SAUS_D, 'stroke-width': 10, 'stroke-linecap': 'round' }, g);
    }
    return S;
  };
  K.drawSausage = (S, st) => K.tf(S.g, st);

  // ---------------------------------------------------------------- pointing hand (tip at 0,0 pointing up)
  // glove: same pose, fatter knit mitten fingers + ribbed cuff
  K.makeHand = (parent, id, { glove = false } = {}) => {
    const g = K.reg(K.el('g', { id }, parent));
    const H = { g };
    const fill = glove ? K.C.GLOVE : K.C.SKIN, dark = glove ? K.C.GLOVE_D : K.C.SKIN_D;
    const fw = glove ? 124 : 100;
    const sw = { stroke: WHITE, 'stroke-width': STROKE, 'stroke-linejoin': 'round' };
    K.el('path', { d: `M${-fw / 2} 26 h${fw} v300 h${-fw} Z`, fill: 'rgba(3,5,10,.35)', transform: 'translate(0 18)' }, g);
    // sleeve / cuff
    if (glove) {
      K.el('rect', { x: -160, y: 470, width: 270, height: 200, rx: 34, fill: K.C.GLOVE_D, ...sw }, g);
      for (let i = 0; i < 6; i++) K.el('path', { d: `M${-118 + i * 38} 498 V642`, stroke: 'rgba(245,247,250,.28)', 'stroke-width': 9, 'stroke-linecap': 'round' }, g);
    } else {
      K.el('rect', { x: -168, y: 486, width: 286, height: 220, rx: 30, fill: '#2A3A63', ...sw }, g);
      K.el('path', { d: 'M-150 540 H100', stroke: 'rgba(61,220,255,.6)', 'stroke-width': 10, 'stroke-linecap': 'round' }, g);
    }
    // fist (three curled fingers) + thumb
    K.el('rect', { x: -170, y: 236, width: 260, height: 270, rx: 86, fill, ...sw }, g);
    for (let i = 0; i < 3; i++) {
      K.el('path', { d: `M-150 ${300 + i * 62} Q-108 ${282 + i * 62} -64 ${300 + i * 62}`, fill: 'none', stroke: dark, 'stroke-width': 11, 'stroke-linecap': 'round' }, g);
    }
    K.el('path', { d: 'M86 300 Q150 306 132 386 Q112 440 52 420', fill, ...sw }, g);
    // index finger
    H.finger = K.el('rect', { x: -fw / 2, y: 0, width: fw, height: 330, rx: fw / 2, fill, ...sw }, g);
    if (glove) {
      for (let i = 0; i < 5; i++) K.el('path', { d: `M${-fw / 2 + 18} ${70 + i * 46} H${fw / 2 - 18}`, stroke: 'rgba(245,247,250,.2)', 'stroke-width': 8, 'stroke-linecap': 'round' }, g);
    } else {
      K.el('rect', { x: -27, y: 20, width: 54, height: 64, rx: 24, fill: 'rgba(255,255,255,.75)', stroke: dark, 'stroke-width': 6 }, g);   // nail
      K.el('path', { d: 'M-30 160 Q0 150 30 160 M-30 196 Q0 186 30 196', fill: 'none', stroke: dark, 'stroke-width': 8, 'stroke-linecap': 'round' }, g);   // knuckle creases
    }
    K.el('path', { d: `M${-fw / 2 + 16} 46 Q${-fw / 2 + 10} 150 ${-fw / 2 + 18} 240`, fill: 'none', stroke: 'rgba(255,255,255,.5)', 'stroke-width': 9, 'stroke-linecap': 'round' }, g);
    return H;
  };
  // flip: true = pointing down (hand comes from above)
  K.drawHand = (H, st) => K.tf(H.g, { ...st, sy: st.flip ? -1 : 1 });

  // ---------------------------------------------------------------- plastic pen (tip at 0,0 pointing down)
  K.makePen = (parent, id) => {
    const g = K.reg(K.el('g', { id }, parent));
    const sw = { stroke: WHITE, 'stroke-width': STROKE, 'stroke-linejoin': 'round' };
    K.el('path', { d: 'M0 0 L-30 -86 L30 -86 Z', fill: '#DDE3EC', ...sw }, g);
    K.el('rect', { x: -38, y: -470, width: 76, height: 392, rx: 22, fill: 'rgba(61,220,255,.55)', ...sw }, g);
    K.el('rect', { x: -14, y: -440, width: 28, height: 330, rx: 14, fill: 'rgba(245,247,250,.35)' }, g);   // ink tube seen through the plastic
    K.el('path', { d: 'M24 -440 h24 v170 h-12', fill: 'none', stroke: WHITE, 'stroke-width': 12, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);   // clip
    K.el('rect', { x: -38, y: -510, width: 76, height: 56, rx: 22, fill: '#2A3A63', ...sw }, g);
    return { g };
  };

  // ---------------------------------------------------------------- crosshair (same symbol everywhere)
  K.makeCross = (parent, color = YEL) => {
    const g = K.reg(K.el('g', {}, parent));
    const d = 'M-62 -30 V-62 H-30 M30 -62 H62 V-30 M62 30 V62 H30 M-30 62 H-62 V30';
    const ticks = 'M0 -26 V-12 M0 12 V26 M-26 0 H-12 M12 0 H26';
    // dark under-stroke: reads on the glass, on the cyan grid and on a drop
    K.el('path', { d, fill: 'none', stroke: 'rgba(4,6,12,.7)', 'stroke-width': 22, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    K.el('path', { d: ticks, fill: 'none', stroke: 'rgba(4,6,12,.7)', 'stroke-width': 15, 'stroke-linecap': 'round' }, g);
    K.el('circle', { r: 14, fill: 'rgba(4,6,12,.7)' }, g);
    K.el('path', { d, fill: 'none', stroke: color, 'stroke-width': 12, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    K.el('path', { d: ticks, fill: 'none', stroke: color, 'stroke-width': 7, 'stroke-linecap': 'round' }, g);
    const dot = K.el('circle', { r: 9, fill: color }, g);
    return { g, dot };
  };
  // lock-on: contracts from 1.7x with SPRING, `pulse` adds a short emphasis bump
  K.drawCross = (X, t, at, { x, y, o = 1, s = 1, pulse = null, out = Infinity }) => {
    if (t < at || t > out + K.DUR.micro) { K.show(X.g, false); return; }
    const q = K.spring(t - at);
    const pk = pulse != null && t >= pulse ? 0.18 * bump(t - pulse, { stiffness: 300, damping: 16 }) : 0;
    const oo = o * clamp((t - at) / 0.08) * (1 - K.outP(t, out, K.DUR.micro));
    K.tf(X.g, { x, y, s: s * (lerp(1.7, 1, q) + pk), o: oo });
  };

  // ---------------------------------------------------------------- ripple (cyan rings from a tap point)
  K.makeRipple = (parent, n = 3) => {
    const g = K.reg(K.el('g', {}, parent));
    const glow = K.glowGroup(g, 7);
    const rings = Array.from({ length: n }, () => K.el('circle', { fill: 'none', stroke: CYAN }, glow));
    return { g, rings };
  };
  K.drawRipple = (R, t, at, { x, y, r = 230, dur = 0.7, w = 10, s = 1 }) => {
    let any = false;
    R.rings.forEach((c, i) => {
      const p = (t - at - i * 0.09) / dur;
      if (p <= 0 || p >= 1) { c.style.opacity = 0; return; }
      any = true;
      K.attr(c, { cx: x, cy: y, r: Math.max(0.1, r * s * K.EASE_OUT(p)), 'stroke-width': w * (1 - 0.7 * p) });
      c.style.opacity = ((1 - p) ** 1.3).toFixed(3);
    });
    K.show(R.g, any);
  };

  // ---------------------------------------------------------------- red ✗ marker (SVG, SPRING)
  K.makeX = (parent) => {
    const g = K.reg(K.el('g', {}, parent));
    K.el('circle', { r: 50, fill: K.C.RED, stroke: NAVY, 'stroke-width': 6 }, g);
    const p = K.el('path', { d: 'M-19 -19 L19 19 M19 -19 L-19 19', fill: 'none', stroke: NAVY, 'stroke-width': 14, 'stroke-linecap': 'round' }, g);
    p.style.strokeDasharray = '60';
    return { g, p };
  };
  K.drawX = (X, t, at, { x, y, s = 1, out = Infinity }) => {
    if (t < at || t > out + K.DUR.micro) { K.show(X.g, false); return; }
    const q = K.spring(t - at);
    K.tf(X.g, { x, y, s: s * lerp(0.3, 1, q), o: clamp((t - at) / 0.06) * (1 - K.outP(t, out, K.DUR.micro)) });
    X.p.style.strokeDashoffset = (60 * (1 - K.EASE_OUT(clamp((t - at - 0.05) / 0.2)))).toFixed(1);
  };
})();
