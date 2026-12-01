// Shared core for scenes/touch.html ("maker desk" style).
// Motion system, timing, element registry, light + shadows, headlines, tape labels, pen strokes,
// TOUCH SIGNAL meter, crosshair, ripple. Requires lib/anim.js + lib/camera.js.
(function () {
  const { ease, spring, bump, clamp, lerp, wiggle, hash, rand, mix, set, FPS } = M;
  const K = (window.K = { scenes: [], sfx: [], impacts: [], blur: [], els: [] });
  const NS = 'http://www.w3.org/2000/svg';

  // ================================================================== MOTION SYSTEM
  K.DUR = { micro: 0.2, standard: 0.38, transition: 0.42 };
  K.EASE_OUT = M.bezier(0.16, 1, 0.3, 1);        // entering
  K.EASE_IN = M.bezier(0.7, 0, 0.84, 0);         // leaving
  K.SPRING = { stiffness: 600, damping: 33 };    // ~5.7% overshoot, settles in ~0.245 s (small objects only)
  K.spring = (dt) => (dt <= 0 ? 0 : spring(dt, K.SPRING));
  K.BIG = (p) => ease.smoothInOut(clamp(p));     // big objects: no overshoot, slower
  K.STAGGER = 0.05;
  K.snap = (t) => Math.round(t * FPS) / FPS;
  K.inP = (t, at, dur = K.DUR.standard) => K.EASE_OUT(clamp((t - at) / dur));
  K.outP = (t, at, dur = K.DUR.standard) => K.EASE_IN(clamp((t - at) / dur));
  K.win = (t, a, b, din = K.DUR.standard, dout = K.DUR.micro) => K.inP(t, a, din) * (1 - K.outP(t, b, dout));
  // physical slide: moves with friction (fast start, long decel) then a tiny settle bump
  K.slide = (t, at, dur = 0.5) => {
    const p = clamp((t - at) / dur);
    return ease.snap(p) + (p >= 1 ? 0.012 * bump(t - at - dur, { stiffness: 380, damping: 22 }) : 0);
  };

  // ================================================================== LAYOUT (section 3 of the brief)
  K.TX = 76;                     // text left edge
  K.TY = 242;                    // headline box top (Inter's ascender overflows the 1.02 line box by ~10 px -> ink starts >= 230)
  K.SAFE = { x0: 76, x1: 940, y0: 230, y1: 1450 };
  K.PHONE = { x: 540, y: 1080, w: 400, h: 800, r: 66 };   // narrower than the ref so the 2x meter fits at its left
  K.METER = { x: 70, y: 1296 };   // 256 px wide: x 70-326, clear of the phone even at the hook push-in (x >= 328); label ink starts at x 90  // TOUCH SIGNAL meter (same position everywhere)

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
  const SVGT = new Set(['svg', 'g', 'path', 'rect', 'circle', 'line', 'text', 'clipPath', 'defs', 'polyline', 'polygon', 'ellipse',
    'linearGradient', 'radialGradient', 'stop', 'use', 'mask', 'pattern', 'filter', 'feGaussianBlur', 'feTurbulence', 'feColorMatrix', 'feOffset', 'feMerge', 'feMergeNode', 'feComposite', 'feDropShadow', 'tspan']);
  K.el = (tag, attrs = {}, parent = null, text = null) => {
    const el = SVGT.has(tag) ? document.createElementNS(NS, tag) : document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    if (text != null) el.textContent = text;
    if (parent) parent.append(el);
    return el;
  };
  K.html = (parent, cls, html = '', style = '') => {
    const el = K.el('div', { class: cls, style }, parent);
    el.innerHTML = html;
    return el;
  };
  // display (not visibility): a child with visibility:visible would still show inside a hidden parent
  K.show = (el, on = true) => { el.style.display = on ? '' : 'none'; };
  K.hideAll = () => { for (const el of K.els) el.style.display = 'none'; };
  const f = (v) => (Math.abs(v) < 1e-4 ? 0 : v).toFixed(2);
  K.f = f;
  // SVG group transform
  K.tf = (g, { x = 0, y = 0, s = 1, sx = 1, sy = 1, r = 0, o = 1 } = {}) => {
    g.setAttribute('transform', `translate(${f(x)} ${f(y)}) rotate(${f(r)}) scale(${(s * sx).toFixed(4)} ${(s * sy).toFixed(4)})`);
    g.style.opacity = clamp(o).toFixed(3);
    K.show(g, o > 0.002);
  };
  // HTML element placed by an anchor point (ax, ay = fraction of its box) at world (x, y)
  // layout size without transforms: <svg> from its width/height attributes, HTML from offset* (shown first:
  // a display:none element measures 0)
  K.size = (el) => (el instanceof SVGSVGElement ? [el.width.baseVal.value, el.height.baseVal.value] : [el.offsetWidth, el.offsetHeight]);
  K.place = (el, x, y, { s = 1, sx = 1, sy = 1, r = 0, o = 1, ax = 0.5, ay = 0.5 } = {}) => {
    K.show(el, true);
    if (!el._wh || !el._wh[0]) el._wh = K.size(el);
    const [w, h] = el._wh;
    el.style.transformOrigin = `${(ax * 100).toFixed(2)}% ${(ay * 100).toFixed(2)}%`;
    el.style.transform = `translate(${f(x - ax * w)}px,${f(y - ay * h)}px) rotate(${f(r)}deg) scale(${(s * sx).toFixed(4)},${(s * sy).toFixed(4)})`;
    el.style.opacity = clamp(o).toFixed(3);
    K.show(el, o > 0.002);
  };
  K.attr = (el, o) => { for (const [k, v] of Object.entries(o)) el.setAttribute(k, typeof v === 'number' ? f(v) : v); };
  K.cue = (c) => K.sfx.push(c);
  K.scene = (def) => { K.scenes.push(def); return def; };
  K.camAt = (z, P, S = P, focus = [540, 835]) => ({
    zoom: z, x: S[0] - focus[0] - z * (P[0] - focus[0]), y: S[1] - focus[1] - z * (P[1] - focus[1]),
  });

  // ================================================================== LIGHT + SHADOWS
  // One warm desk lamp, top-left. Every shadow falls bottom-right; a higher object casts a longer,
  // softer shadow. Impacts make the lamp sway a little (shadows wobble), no flash.
  K.lightSway = (t) => {
    let dx = 0, dy = 0;
    for (const im of K.impacts) {
      const dt = t - im.at;
      if (dt < 0 || dt > 1.2) continue;
      const b = bump(dt, { stiffness: 140, damping: 5 });
      dx += 5 * b; dy += 2.5 * b;
    }
    return [dx, dy];
  };
  K.T_NOW = 0;
  // the desk lamp breathes very slightly (+-2 %); shadows follow its intensity
  K.lamp = (t) => 1 + 0.02 * wiggle(t, { freq: 1.3, octaves: 3, seed: 808 });
  // CSS drop-shadow for an object lifted h px above the mat (h = 0: resting on it)
  // CSS drop-shadow offsets live in the element's own (rotated / scaled / mirrored) space: convert the world
  // offset into it, so every shadow falls bottom-right whatever the object's pose (rot deg, scale, mirror)
  K.shadowCSS = (h, a = 0.42, rot = 0, scale = 1, mirror = false) => {
    const [sx, sy] = K.lightSway(K.T_NOW);
    a *= K.lamp(K.T_NOW);
    const wx = 3 + 0.42 * h + sx, wy = 5 + 0.7 * h + sy, b = (3 + 0.55 * h) / scale;
    const ra = (-rot * Math.PI) / 180;
    let dx = (wx * Math.cos(ra) - wy * Math.sin(ra)) / scale, dy = (wx * Math.sin(ra) + wy * Math.cos(ra)) / scale;
    if (mirror) dx = -dx;
    return `drop-shadow(${dx.toFixed(1)}px ${dy.toFixed(1)}px ${b.toFixed(1)}px rgba(12,20,16,${(a * (1 - Math.min(0.45, h / 600))).toFixed(3)}))`;
  };
  K.shadowSoft = (h) => `${K.shadowCSS(h)} drop-shadow(1px 2px 1px rgba(12,20,16,.25))`;

  // ================================================================== HEADLINES (one at a time)
  // Left aligned at x 76, top y 230; Inter ExtraBold cream, keyword spans yellow.
  // In: y +20 -> 0, scale 0.92 -> 1 (SPRING) on the word onset. Out: opacity -> 0 in 0.2 s (+ tiny scale).
  K.heads = [];
  K.headline = (html, at, out, { size = 100, y = K.TY, sub = null, subAt = null, ink = false, plate = false } = {}) => {
    const el = K.reg(K.html(K.$('txt'), `head${ink ? ' ink' : ''}${plate ? ' plate' : ''}`, html));
    el.style.fontSize = `${size}px`;
    let subEl = null;
    if (sub) subEl = K.reg(K.html(K.$('txt'), 'sub mono', sub));
    const h = { el, at, out, y, subEl, subAt: subAt ?? at + 0.12, parts: [] };
    // parts with data-at reveal later (keyword turns on at its own word)
    K.heads.push(h);
    return h;
  };
  K.drawHeads = (ft) => {
    let scrim = 0;
    for (const h of K.heads) {
      if (h.el.classList.contains('plate') && ft >= h.at && ft < h.out + 0.4) scrim = Math.max(scrim, ease.smoothInOut(clamp((ft - h.at) / 0.35)) * (1 - ease.smoothInOut(clamp((ft - h.out + 0.15) / 0.5))));
      const on = ft >= h.at - 1e-6 && ft <= h.out + K.DUR.micro;
      if (!on) { K.show(h.el, false); if (h.subEl) K.show(h.subEl, false); continue; }
      const q = K.spring(ft - h.at);
      const o = clamp((ft - h.at) / 0.16) * (1 - K.outP(ft, h.out, K.DUR.micro));
      const so = 1 - 0.03 * K.outP(ft, h.out, K.DUR.micro);
      K.place(h.el, K.TX, h.y + 20 * (1 - q), { s: lerp(0.92, 1, q) * so, o, ax: 0, ay: 0 });
      // the scrim eases in / out on its own, slower and smoother than the text (no single-frame step)
      if (h.el.classList.contains('plate')) scrim = Math.max(scrim, ease.smoothInOut(clamp((ft - h.at) / 0.35)) * (1 - ease.smoothInOut(clamp((ft - h.out + 0.15) / 0.5))));
      // late parts (keyword on its own onset): pop with SPRING, as one block
      for (const sp of h.el.querySelectorAll('[data-at]')) {
        const a = Number(sp.dataset.at);
        const qq = K.spring(ft - a);
        sp.style.opacity = ft < a ? '0' : '1';                 // full #FFCF4A from its first frame (pop = scale only)
        sp.style.transform = `translateY(${(16 * (1 - qq)).toFixed(1)}px) scale(${lerp(0.92, 1, qq).toFixed(3)})`;   // same spring as the headline (0.92 -> 1)
      }
      if (h.subEl) {
        const p = K.EASE_OUT(clamp((ft - h.subAt) / K.DUR.standard));
        const top = h.y + h.el._wh[1] + 26;
        K.place(h.subEl, K.TX + 2, top, { o: p * (1 - K.outP(ft, h.out, K.DUR.micro)), ax: 0, ay: 0 });
        h.subEl.style.clipPath = `inset(0 ${(100 * (1 - p)).toFixed(1)}% 0 0)`;   // typed-on wipe, one block
      }
    }
    K.$('scrim').style.opacity = scrim.toFixed(3);
  };

  // ================================================================== TAPE LABELS (mono, on paper tape)
  K.tapes = [];
  K.tape = (text, at, out, { x, y, follow = null, size = 32, anchor = 'left', layer = 'txt', w = null } = {}) => {
    const el = K.reg(K.html(K.$(layer), 'tape mono', text));
    el.style.fontSize = `${size}px`;
    if (w) el.style.width = `${w}px`;
    const t = { el, at, out, x, y, follow, anchor };
    K.tapes.push(t);
    return t;
  };
  K.drawTapes = (ft) => {
    for (const t of K.tapes) {
      if (ft < t.at - 1e-6 || ft > t.out + K.DUR.micro) { K.show(t.el, false); continue; }
      // tape pressed on as ONE piece: drops 14 px from slightly above, a little curled (skew + scaleY), settles flat
      const q = K.spring(ft - t.at);
      const o = clamp((ft - t.at) / 0.08) * (1 - K.outP(ft, t.out, K.DUR.micro));
      const [x, y] = t.follow ? t.follow(ft) : [t.x, t.y];
      const ax = t.anchor === 'left' ? 0 : t.anchor === 'right' ? 1 : 0.5;
      K.place(t.el, x, y - 14 * (1 - q) + 6 * K.outP(ft, t.out, K.DUR.micro), { s: lerp(1.06, 1, q), sy: lerp(0.86, 1, q), o, ax, ay: 0.5 });
      t.el.style.transform += ` skewX(${(-5 * (1 - q)).toFixed(2)}deg)`;
    }
  };

  // ================================================================== PEN STROKES (drawn stroke by stroke)
  // Hand-drawn paths: slight wobble baked in, drawn on with stroke-dashoffset; each stroke starts after
  // the previous (overlapping by 30%).
  const wob = (pts, seed, amp = 2.2) => pts.map(([x, y], i) => [x + (hash(i, seed) - 0.5) * amp * 2, y + (hash(i, seed + 1) - 0.5) * amp * 2]);
  const smooth = (pts) => {
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
    const l = pts[pts.length - 1];
    return d + ` L${l[0].toFixed(1)} ${l[1].toFixed(1)}`;
  };
  const seg = (a, b, n = 6) => Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]);
  K.PEN = {
    check: [[...seg([-46, 2], [-14, 38], 4), ...seg([-14, 38], [52, -46], 7).slice(1)]],
    cross: [seg([-40, -40], [42, 42], 7), seg([42, -42], [-40, 42], 7)],
    strike: [seg([-150, 8], [150, -12], 10)],
    arrowUp: [seg([0, 70], [0, -64], 8), [...seg([-34, -28], [0, -66], 3), ...seg([0, -66], [36, -30], 3).slice(1)]],
    equal: [seg([-56, -22], [56, -24], 6), seg([-54, 24], [58, 22], 6)],
    bolt: [[...seg([18, -86], [-26, 6], 4), ...seg([-26, 6], [14, 4], 2).slice(1), ...seg([14, 4], [-20, 92], 4).slice(1)]],
  };
  K.makePen = (parent, kind, color, { width = 9, seed = 3, under = null } = {}) => {
    const g = K.reg(K.el('g', {}, parent));
    const paths = [];
    K.PEN[kind].forEach((pts, i) => {
      const d = smooth(wob(pts, seed + i * 7));
      if (under) paths.push(K.el('path', { d, fill: 'none', stroke: under, 'stroke-width': width * 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: 'translate(1.5 2)' }, g));
      const p = K.el('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      paths.push(p);
    });
    return { g, paths, kind, under: !!under };
  };
  // progress: each stroke ~0.16 s (pen speed), next starts at 70% of the previous
  K.drawPen = (P, t, at, { x, y, s = 1, r = 0, out = Infinity, dur = 0.16 }) => {
    if (t < at || t > out + K.DUR.micro) { K.show(P.g, false); return; }
    K.tf(P.g, { x, y, s, r, o: 1 - K.outP(t, out, K.DUR.micro) });
    let start = at;
    P.paths.forEach((p, k) => {
      if (!p._len) p._len = p.getTotalLength();
      const pr = ease.smoothInOut(clamp((t - start) / dur));
      p.style.strokeDasharray = `${p._len.toFixed(1)}`;
      p.style.strokeDashoffset = (p._len * (1 - pr)).toFixed(1);
      if (!P.under || k % 2 === 1) start += dur * 0.7;     // an under-stroke is drawn together with its stroke
    });
  };

  // ================================================================== TOUCH SIGNAL METER
  // Small bar on a strip of paper tape, label "TOUCH SIGNAL", dashed threshold at 60 %. Same place
  // in every scene that uses it. value 0..1 (above 0.6 -> yellow). rows: one or two bars.
  K.makeMeter = () => {
    const el = K.reg(K.html(K.$('txt'), 'meter', `
      <div class="ml mono">TOUCH SIGNAL</div>
      <div class="mb"><i class="mf"></i><b class="mt"></b></div>
      <div class="mb mb2"><i class="mf"></i><b class="mt"></b></div>`));
    K.meter = { el, fills: [...el.querySelectorAll('.mf')], bars: [...el.querySelectorAll('.mb')] };
  };
  K.drawMeter = (ft, { on, v = 0, v2 = null }) => {
    const M_ = K.meter;
    if (on <= 0.001) { K.show(M_.el, false); return; }
    const p = clamp(on);
    K.place(M_.el, K.METER.x - 12 * (1 - p), K.METER.y, { o: p, ax: 0, ay: 0 });   // short slide: label ink never left of x 76
    [v, v2].forEach((val, i) => {
      const bar = M_.bars[i], fill = M_.fills[i];
      if (val == null) { bar.style.display = 'none'; return; }
      bar.style.display = '';
      const c = clamp(val);
      fill.style.width = `${(c * 100).toFixed(2)}%`;
      fill.style.background = c >= 0.6 ? '#FFCF4A' : mix('#2A3F8F', '#5C79C9', c / 0.6);
    });
  };
  // a touch response: rises with a little overshoot (spring) to `peak`, holds, falls when released
  K.signal = (t, at, peak, release = Infinity) => {
    if (t < at) return 0;
    const up = peak * spring(t - at, { stiffness: 260, damping: 16 });
    const down = t > release ? K.EASE_OUT(clamp((t - release) / 0.35)) : 0;
    return Math.max(0, up * (1 - down)) + 0.012 * wiggle(t, { freq: 6, seed: Math.round(at * 10) }) * (t < release ? 1 : 0);
  };

  // ================================================================== CROSSHAIR (thin, yellow = real, red = fake)
  K.makeCross = (parent, color = '#FFCF4A') => {
    const g = K.reg(K.el('g', {}, parent));
    const d = 'M-46 -20 V-46 H-20 M20 -46 H46 V-20 M46 20 V46 H20 M-20 46 H-46 V20';
    K.el('path', { d, fill: 'none', stroke: 'rgba(12,20,16,.45)', 'stroke-width': 10, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: 'translate(2 3)' }, g);
    K.el('path', { d, fill: 'none', stroke: color, 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    K.el('path', { d: 'M0 -30 V-14 M0 14 V30 M-30 0 H-14 M14 0 H30', fill: 'none', stroke: color, 'stroke-width': 4, 'stroke-linecap': 'round' }, g);
    K.el('circle', { r: 7, fill: 'none', stroke: color, 'stroke-width': 4 }, g);
    return { g };
  };
  K.drawCross = (X, t, at, { x, y, s = 1, pulse = null, out = Infinity }) => {
    if (t < at || t > out + K.DUR.micro) { K.show(X.g, false); return; }
    const q = K.spring(t - at);
    const pk = pulse != null && t >= pulse ? 0.16 * bump(t - pulse, { stiffness: 300, damping: 16 }) : 0;
    K.tf(X.g, { x, y, s: s * (lerp(1.8, 1, q) + pk), o: clamp((t - at) / 0.08) * (1 - K.outP(t, out, K.DUR.micro)) });
  };

  // ================================================================== RIPPLE (thin cream ring, like the reference)
  K.makeRipple = (parent) => {
    const g = K.reg(K.el('g', {}, parent));
    const halo = K.el('circle', { fill: 'none', stroke: 'rgba(255,255,255,.18)' }, g);
    const ring = K.el('circle', { fill: 'none', stroke: 'rgba(255,255,255,.92)' }, g);
    return { g, halo, ring };
  };
  K.drawRipple = (R, t, at, { x, y, r = 120, dur = 0.75 }) => {
    const p = (t - at) / dur;
    if (p <= 0 || p >= 1) { K.show(R.g, false); return; }
    K.show(R.g);
    const rr = Math.max(1, r * K.EASE_OUT(p));
    K.attr(R.ring, { cx: x, cy: y, r: rr, 'stroke-width': 6 * (1 - 0.6 * p) });
    K.attr(R.halo, { cx: x, cy: y, r: rr + 12, 'stroke-width': 22 * (1 - p) });
    R.g.style.opacity = ((1 - p) ** 1.2).toFixed(3);
  };

  // anticipation / tap helpers (distance along the approach axis; + = away from the glass)
  K.tapDist = (t, at, { hover = 46, back = 10, release = 0.45, lift = 24 } = {}) => {
    const a0 = at - 0.42, a1 = at - 0.15;
    if (t < a0) return hover;
    if (t < a1) return hover + back * ease.smoothInOut((t - a0) / (a1 - a0));
    if (t < at) return lerp(hover + back, 0, ease.accel((t - a1) / (at - a1)));
    if (t < at + release) return 0;
    return lift * K.EASE_OUT(clamp((t - at - release) / 0.35));
  };
  // phone dip at contact: 1 -> 0.98 -> 1, rigid (no squash)
  K.dip = (t, at) => {
    const dt = t - at;
    if (dt < 0) return 1;
    if (dt < 2 / FPS) return 1 - 0.02 * ease.smoothInOut(dt / (2 / FPS));
    return 1 - 0.02 * (1 - K.EASE_OUT(clamp((dt - 2 / FPS) / 0.25)));
  };
})();
