// Shared core for scenes/battery.html: timing, element registry, HUD numbers and the
// battery "character". Requires lib/anim.js, lib/camera.js, lib/background.js.
(function () {
  const { ease, spring, bump, clamp, lerp, mix, ramp, set, SAFE, FPS } = M;

  const B = (window.B = {
    scenes: [], sfx: [], impacts: [], blur: [], els: [],
  });
  const NS = 'http://www.w3.org/2000/svg';
  B.$ = (id) => document.getElementById(id);

  // ------------------------------------------------------------------ timing
  B.load = async () => {
    B.timing = await (await fetch('../timing.json')).json();
    B.seg = Object.fromEntries(B.timing.segments.map((s) => [s.id, s]));
  };
  // word time (estimated, see timing.json) and sub-sentence start (verified)
  B.w = (seg, word) => {
    const hit = B.seg[seg].words.find((x) => x.w === word);
    if (!hit) throw new Error(`no word "${word}" in ${seg}`);
    return hit.t;
  };
  B.sub = (seg, i) => B.seg[seg].sub[i].start;
  B.win = (id) => B.seg[id].scene;

  // ------------------------------------------------------------------ elements
  // Every scene element is registered; renderAt hides all of them first and scenes show
  // what they need, so nothing can leak from one scene into another.
  B.reg = (el) => { B.els.push(el); return el; };
  B.el = (tag, attrs = {}, parent = null, text = null) => {
    const svgTag = ['svg', 'g', 'path', 'rect', 'circle', 'line', 'text', 'clipPath', 'defs', 'polyline', 'ellipse'].includes(tag);
    const el = svgTag ? document.createElementNS(NS, tag) : document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') el.setAttribute('class', v);
      else if (k === 'style') el.setAttribute('style', v);
      else el.setAttribute(k, v);
    }
    if (text != null) el.textContent = text;
    if (parent) parent.append(el);
    return el;
  };
  B.show = (el, on = true) => { el.style.visibility = on ? 'visible' : 'hidden'; };
  B.hideAll = () => { for (const el of B.els) el.style.visibility = 'hidden'; };

  // layout size, unaffected by any transform (camera layers included): offsetWidth for HTML,
  // clientWidth for an outer <svg> (SVG elements have no offsetWidth)
  const layoutSize = (el) => (el instanceof SVGSVGElement ? [el.clientWidth, el.clientHeight] : [el.offsetWidth, el.offsetHeight]);
  // place an element by its centre
  B.place = (el, cx, cy, o = {}) => {
    if (!el._wh) el._wh = layoutSize(el);
    const [w, h] = el._wh;
    set(el, { ...o, x: cx - w / 2 + (o.x || 0), y: cy - h / 2 + (o.y || 0) });
    B.show(el, (o.o ?? 1) > 0.001);
  };
  B.measure = (el) => { el._wh = layoutSize(el); return el._wh; };
  // letter-spacing is added after the last letter too, which moves the visible text off the box
  // centre by half the tracking; pad the opposite side so box centre = ink centre
  B.fixTracking = (el) => {
    if (!(el instanceof HTMLElement)) return;
    const ls = parseFloat(getComputedStyle(el).letterSpacing) || 0;
    el.style.paddingLeft = ls > 0 ? `${ls.toFixed(2)}px` : '';
    el.style.paddingRight = ls < 0 ? `${(-ls).toFixed(2)}px` : '';
  };

  // block-reveal label (wipe), never per-letter
  B.wipe = (el, p, dir = 'center') => {
    const q = clamp(p);
    if (dir === 'center') el.style.clipPath = `inset(0 ${(50 * (1 - q)).toFixed(2)}% 0 ${(50 * (1 - q)).toFixed(2)}%)`;
    else if (dir === 'left') el.style.clipPath = `inset(0 ${(100 * (1 - q)).toFixed(2)}% 0 0)`;
    else if (dir === 'up') el.style.clipPath = `inset(${(100 * (1 - q)).toFixed(2)}% 0 0 0)`;
    else if (dir === 'out-up') el.style.clipPath = `inset(0 0 ${(100 * q).toFixed(2)}% 0)`;
  };

  // ------------------------------------------------------------------ HUD numbers
  // Numbers live in #hud, which uses the camera evaluated at the frame-centre time, and are
  // computed from ft only: identical in every motion-blur sub-frame => always sharp.
  B.hudEls = {};
  B.hud = (name, cls = '') => {
    if (!B.hudEls[name]) {
      B.hudEls[name] = B.reg(B.el('div', { class: `hudnum t-head t-num ${cls}` }, B.$('hud')));
    }
    return B.hudEls[name];
  };
  // text, world position, font size, colour, extra transform
  B.hudSet = (name, { text, x, y, size, color = '#F5F7FA', o = 1, s = 1, sx = 1, sy = 1, r = 0, shadow = true }) => {
    const el = B.hud(name);
    if (el._text !== text || el._size !== size) {
      el.textContent = text;
      el.style.fontSize = `${size}px`;
      el._text = text; el._size = size; B.fixTracking(el); el._wh = null;
    }
    el.style.color = color;
    // 'strong': thin dark outline + hard drop, for numbers sitting on a bright fill
    el.style.textShadow = shadow === 'strong'
      ? `0 ${Math.round(size * 0.05)}px 0 rgba(4,6,12,.85), 0 0 ${Math.round(size * 0.03)}px rgba(4,6,12,.75)`
      : shadow === 'glow'                          // bright punchline: hard drop + thin light glow
        ? `0 ${Math.round(size * 0.035)}px 0 rgba(4,6,12,.6), 0 0 ${Math.round(size * 0.06)}px rgba(245,247,250,.5)`
      : shadow ? `0 ${Math.round(size * 0.035)}px 0 rgba(4,6,12,.55)` : 'none';
    B.place(el, x, y, { s, sx, sy, r, o });
  };
  // screen point -> world point for a camera state (ignores the tiny breathing rotation)
  B.screenToWorld = (c, x, y) => {
    const [fx, fy] = c.focus;
    return [fx + (x - fx - c.x) / c.zoom, fy + (y - fy - c.y) / c.zoom];
  };

  // ------------------------------------------------------------------ battery character
  // Local SVG coords: viewBox -30 0 460 640, element centre = (200, 320).
  // Body is a deformable path (bulge / pinch / bend), so the same object becomes the
  // gauge (bend) and the hourglass (pinch): the character never disappears.
  const CX = 200, CY = 346;
  const BODY = { hw: 180, hh: 274, r: 72 };
  const INNER = { hw: 150, hh: 244, r: 44 };
  B.GEO = { CX, CY, BODY, INNER, SWEEP: 3.5 };
  const N = 180;

  function rrPoints(hw, hh, r, n = N) {
    const segs = [];
    const arc = (cx, cy, a0) => { for (let i = 0; i <= 12; i++) { const a = a0 + (i / 12) * Math.PI / 2; segs.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
    segs.push([0, -hh]);
    segs.push([hw - r, -hh]); arc(hw - r, -hh + r, -Math.PI / 2);
    segs.push([hw, hh - r]); arc(hw - r, hh - r, 0);
    segs.push([-hw + r, hh]); arc(-hw + r, hh - r, Math.PI / 2);
    segs.push([-hw, -hh + r]); arc(-hw + r, -hh + r, Math.PI);
    segs.push([0, -hh]);
    // resample evenly by length
    const L = [0];
    for (let i = 1; i < segs.length; i++) L.push(L[i - 1] + Math.hypot(segs[i][0] - segs[i - 1][0], segs[i][1] - segs[i - 1][1]));
    const out = [];
    let j = 1;
    for (let k = 0; k < n; k++) {
      const d = (k / n) * L[L.length - 1];
      while (L[j] < d) j++;
      const u = (d - L[j - 1]) / (L[j] - L[j - 1] || 1);
      out.push([lerp(segs[j - 1][0], segs[j][0], u), lerp(segs[j - 1][1], segs[j][1], u)]);
    }
    return out;
  }
  const BODY_PTS = rrPoints(BODY.hw, BODY.hh, BODY.r);
  const INNER_PTS = rrPoints(INNER.hw, INNER.hh, INNER.r);

  // deformation in centred coords (dx, dy) -> local coords
  B.bendInfo = (m) => {
    const sx = 1 - 0.8 * m, sy = 1 + 1.4 * m;
    const k = (m * B.GEO.SWEEP) / (2 * BODY.hh * sy);
    return { sx, sy, k, R: k > 1e-6 ? 1 / k : Infinity, acx: k > 1e-6 ? CX - 1 / k : -Infinity, acy: CY };
  };
  B.deform = (dx, dy, st) => {
    const yn = dy / BODY.hh;
    let x = dx;
    if (st.bulge) x *= 1 + st.bulge * Math.max(0, 1 - yn * yn);
    if (st.pinch) x *= 1 - st.pinch * Math.exp(-Math.pow(yn / 0.32, 2));
    let y = dy;
    if (st.bend > 1e-4) {
      const bi = B.bendInfo(st.bend);
      const ex = x * bi.sx, ey = y * bi.sy;
      const rho = bi.R + ex, phi = bi.k * ey;
      return [bi.acx + rho * Math.cos(phi), CY + rho * Math.sin(phi)];
    }
    return [CX + x, CY + y];
  };
  const pathOf = (pts, st) => 'M' + pts.map(([x, y]) => B.deform(x, y, st).map((v) => v.toFixed(1)).join(' ')).join(' L') + ' Z';
  B.polyPath = (localPts, st) => 'M' + localPts.map(([x, y]) => B.deform(x - CX, y - CY, st).map((v) => v.toFixed(1)).join(' ')).join(' L') + ' Z';

  B.buildBattery = () => {
    const svg = B.reg(B.el('svg', { id: 'batt', class: 'item', viewBox: '-30 0 460 640' }, B.$('back')));
    svg.style.overflow = 'visible';
    const defs = B.el('defs', {}, svg);
    const clip = B.el('clipPath', { id: 'b-inner' }, defs);
    B.bat = {
      svg,
      clipPath: B.el('path', {}, clip),
      fill: B.el('path', { 'clip-path': 'url(#b-inner)' }, svg),
      shade: B.el('path', { 'clip-path': 'url(#b-inner)', fill: 'none', stroke: 'rgba(4,6,12,.22)', 'stroke-width': 12 }, svg),
      hi: B.el('path', { 'clip-path': 'url(#b-inner)', fill: 'rgba(255,255,255,.22)' }, svg),
      interior: B.el('g', { 'clip-path': 'url(#b-inner)' }, svg),   // S2/S3 cell interior
      innerLine: B.el('path', { fill: 'none', stroke: 'rgba(255,255,255,.07)', 'stroke-width': 4 }, svg),
      body: B.el('path', { fill: 'none', 'stroke-linejoin': 'round' }, svg),
      overlay: B.el('g', {}, svg),                                       // gauge ticks / zone / needle
      cap: B.el('rect', { x: 132, y: 14, width: 136, height: 46, rx: 18 }, svg),
      ticks: B.el('g', { 'stroke-linecap': 'round', fill: 'none' }, svg),
    };
    B.bat.tickEls = [];
    for (const v of [0.25, 0.5, 0.75]) {
      const y = 590 - 488 * v;
      for (const side of [-1, 1]) {
        B.bat.tickEls.push({ el: B.el('path', { d: side < 0 ? `M-2 ${y} H-20` : `M402 ${y} H420` }, B.bat.ticks), v });
      }
    }
  };

  // default character state
  B.batDefaults = () => ({
    cx: SAFE.cx, cy: 470, s: 0.7, r: 0, sx: 1, sy: 1, o: 1,
    level: 0.6, fill: '#FFD60A', line: '#F5F7FA', dim: 0, wave: 6,
    bulge: 0, pinch: 0, bend: 0, capOut: 0, strokePx: 13, ticks: 0, interior: 0, sand: null, glow: 0,
  });

  // world position of a local battery point (for HUD numbers attached to the battery)
  B.batToWorld = (b, lx, ly) => {
    const dx = (lx - 200) * b.s * b.sx, dy = (ly - 320) * b.s * b.sy;
    const a = (b.r * Math.PI) / 180;
    return [b.cx + dx * Math.cos(a) - dy * Math.sin(a), b.cy + dx * Math.sin(a) + dy * Math.cos(a)];
  };

  B.drawBattery = (t, b) => {
    const E = B.bat;
    B.place(E.svg, b.cx, b.cy, { s: b.s, sx: b.sx, sy: b.sy, r: b.r, o: b.o });
    // optional red glow around the outline (S4: weak battery); '' when off so other scenes are untouched
    E.svg.style.filter = b.glow > 0.001 ? `drop-shadow(0 0 ${(22 * b.glow).toFixed(1)}px rgba(255,77,77,${(0.75 * b.glow).toFixed(3)}))` : '';
    const st = { bulge: b.bulge, pinch: b.pinch, bend: b.bend };
    const sw = b.strokePx / b.s;                    // constant on-screen stroke
    const line = mix(b.line, '#4E5466', b.dim * 0.8);
    E.body.setAttribute('d', pathOf(BODY_PTS, st));
    E.body.setAttribute('stroke', line);
    E.body.setAttribute('stroke-width', sw.toFixed(2));
    const innerD = pathOf(INNER_PTS, st);
    E.clipPath.setAttribute('d', innerD);
    E.innerLine.setAttribute('d', pathOf(rrPoints(164, 258, 58, 120), st));
    E.innerLine.setAttribute('stroke-width', (4 / Math.max(0.5, b.s)).toFixed(2));
    // liquid fill (deformed with the body)
    const top = 590 - 488 * clamp(b.level);
    const pts = [];
    for (let i = 0; i <= 18; i++) {
      const x = 40 + (320 * i) / 18;
      pts.push([x, top + b.wave * (0.7 * Math.sin(x * 0.03 + t * 7.5) + 0.4 * Math.sin(x * 0.065 - t * 11.3))]);
    }
    const fillPts = [[40, 600], ...pts, [360, 600]];
    const show = b.level > 0.002 && !b.sand;
    const fillCol = mix(b.fill, '#3A2A34', b.dim * 0.75);
    E.fill.setAttribute('d', show ? B.polyPath(fillPts, st) : '');
    E.fill.setAttribute('fill', fillCol);
    E.shade.setAttribute('d', show ? 'M' + pts.map(([x, y]) => B.deform(x - CX, y - CY, st).map((v) => v.toFixed(1)).join(' ')).join(' L') : '');
    E.hi.setAttribute('d', show && 560 - top > 40 ? B.polyPath([[70, top + 22], [88, top + 22], [88, 560], [70, 560]], st) : '');
    if (b.sand) {
      // hourglass sand: two heaps in local coords, deformed with the body
      // upright: sand rests on the neck (top chamber) and on the bottom end.
      // flipped (rotated 180°): it rests on the top end and on the neck instead.
      const { top: st0, bot, flipped } = b.sand;
      const sandPts = [];
      const heap = (y0, y1) => sandPts.push(B.polyPath([[40, y0], [360, y0], [360, y1], [40, y1]], st));
      if (!flipped) {
        if (st0 > 0.01) heap(346 - 230 * st0, 346);
        if (bot > 0.01) heap(590 - 230 * bot, 600);
      } else {
        if (st0 > 0.01) heap(92, 102 + 230 * st0);
        if (bot > 0.01) heap(346, 346 + 230 * bot);
      }
      E.fill.setAttribute('d', sandPts.join(' '));
      E.fill.setAttribute('fill', fillCol);
    }
    // cap: lifts off and shrinks when the body morphs
    const cs = 1 - clamp(b.capOut);
    E.cap.setAttribute('transform', `translate(200 37) translate(0 ${(-60 * b.capOut).toFixed(1)}) scale(${cs.toFixed(3)}) translate(-200 -37)`);
    E.cap.setAttribute('fill', line);
    E.cap.style.opacity = cs > 0.01 ? 1 : 0;
    // level ticks
    E.ticks.style.opacity = b.ticks.toFixed(3);
    E.tickEls.forEach(({ el, v }) => {
      const on = b.level >= v;
      el.setAttribute('stroke', on ? mix(b.fill, '#F5F7FA', 0.15) : 'rgba(245,247,250,.25)');
      el.setAttribute('stroke-width', (12 / Math.max(0.5, b.s) * 0.85).toFixed(2));
    });
    E.interior.style.opacity = b.interior.toFixed(3);
  };

  // ------------------------------------------------------------------ whip pan S3 -> S4
  // The world whips past while the battery stays in frame: S3's elements leave to the left
  // and S4's arrive from the right at the same time, so no frame is ever empty.
  B.WHIP_W = 1150;
  B.whipSpan = () => { const mid = B.win('S3').end; return [mid - 0.22, mid + 0.22]; };
  B.whip = (t) => { const [a, b] = B.whipSpan(); return ease.smoothInOut(clamp((t - a) / (b - a))); };
  // speed of the whip, 0..1 (peak at the middle): smear / lag of the battery
  B.whipSpeed = (t) => { const [a, b] = B.whipSpan(); const u = clamp((t - a) / (b - a)); return Math.sin(Math.PI * u) ** 2; };
  // the background pans a little with the whip, then drifts back during S4 (continuous)
  B.bgWhip = (t) => -260 * B.whip(t) * (1 - ease.smoothInOut(clamp((t - B.whipSpan()[1]) / 2.2)));
  // per-scene element groups (front layer div + fx svg group) that can be shifted together
  B.groups = {};
  B.group = (id) => {
    if (!B.groups[id]) {
      const front = B.el('div', { class: 'layer', style: 'left:0;top:0' }, B.$('front'));
      const fx = B.el('g', {}, B.$('fxsvg'));
      B.groups[id] = { front, fx };
    }
    return B.groups[id];
  };
  B.shiftGroup = (id, dx) => {
    const g = B.group(id);
    g.front.style.transform = dx ? `translateX(${dx.toFixed(2)}px)` : '';
    g.fx.setAttribute('transform', dx ? `translate(${dx.toFixed(2)} 0)` : '');
  };

  // ------------------------------------------------------------------ misc helpers
  B.beat = (t, times, k = 1) => times.reduce((a, b, i) => a + (i % 2 ? 0.6 : 1) * k * bump(t - b, { stiffness: 420, damping: 16 }), 0);
  B.ramp = (L) => ramp(L, [[0, '#3DDC84'], [0.42, '#3DDC84'], [0.6, '#FFD60A'], [0.84, '#FFD60A'], [0.96, '#FF4D4D'], [1, '#FF4D4D']]);
  B.scene = (def) => { B.scenes.push(def); return def; };
  B.cue = (c) => B.sfx.push(c);
})();
