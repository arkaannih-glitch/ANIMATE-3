// S11 "The first finger touchscreen? Built in 1965, for air traffic control."
//   Colour grade -> phosphor green monochrome + scanlines + curved-edge vignette (a scan beam sweeps
//   down; no shape morph). Big "?", then a CRT radar scope; a fingertip selects a blip.
// S12 "Sixty years later, it still can't tell your finger from a sausage."
//   Grade back (beam sweeps up), the scope opens into the phone screen, finger + sausage tap side by side
//   with identical crosshairs, "=" slams between them, then everything returns to the frame-0 pose (loop).
(function () {
  const { clamp, lerp, ease, bump, wiggle, hash, rand, mix, SAFE, FPS } = M;
  const SIO = ease.smoothInOut;
  const S = {};
  const CRT = { x: SAFE.cx, y: 930, w: 700, h: 620, r: 64, scope: { x: SAFE.cx, y: 905, r: 228 } };
  const G0 = 33.45, G1 = 33.85, B0 = 38.48, B1 = 38.9;          // grade in / out windows
  const norm = (x, y) => { const l = Math.hypot(x, y); return [x / l, y / l]; };
  // rounded-rect path (centre, size, radius) for the CRT -> phone morph
  const rr = (cx, cy, w, h, r) => {
    const x0 = cx - w / 2, y0 = cy - h / 2, x1 = cx + w / 2, y1 = cy + h / 2;
    return `M${x0 + r} ${y0} H${x1 - r} Q${x1} ${y0} ${x1} ${y0 + r} V${y1 - r} Q${x1} ${y1} ${x1 - r} ${y1} H${x0 + r} Q${x0} ${y1} ${x0} ${y1 - r} V${y0 + r} Q${x0} ${y0} ${x0 + r} ${y0} Z`;
  };
  const BLIPS = [[-120, -96], [96, -150], [150, 70], [-70, 120], [40, -20]];
  const SEL = 2;                                                // the blip the finger selects

  K.scene({
    id: 'S11',
    pre: 0, post: 0.7,
    setup() {
      const ws = K.$('ws');
      S.q = K.reg(K.el('g', {}, ws));
      K.el('text', { x: 0, y: 0, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 560, 'font-weight': 700, fill: 'rgba(4,6,12,.55)', transform: 'translate(0 22)' }, S.q, '?');
      K.el('text', { x: 0, y: 0, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 560, 'font-weight': 700, fill: '#FFD60A' }, S.q, '?');
      // CRT monitor
      S.crt = K.reg(K.el('g', {}, ws));
      const c = CRT, sc = c.scope;
      K.el('path', { d: `M${c.x - 150} ${c.y + c.h / 2 - 10} L${c.x - 200} ${c.y + c.h / 2 + 110} H${c.x + 200} L${c.x + 150} ${c.y + c.h / 2 - 10} Z`, fill: '#1A2440', stroke: '#F5F7FA', 'stroke-width': K.STROKE, 'stroke-linejoin': 'round' }, S.crt);
      S.crtBody = K.el('path', { d: rr(c.x, c.y, c.w, c.h, c.r), fill: '#1A2440', stroke: '#F5F7FA', 'stroke-width': K.STROKE, 'stroke-linejoin': 'round' }, S.crt);
      K.el('circle', { cx: sc.x, cy: sc.y, r: sc.r + 26, fill: '#0C1326', stroke: 'rgba(245,247,250,.6)', 'stroke-width': 8 }, S.crt);
      K.el('circle', { cx: c.x + 280, cy: c.y + 240, r: 18, fill: '#2A3A63', stroke: '#F5F7FA', 'stroke-width': 6 }, S.crt);
      K.el('circle', { cx: c.x - 280, cy: c.y + 240, r: 18, fill: '#2A3A63', stroke: '#F5F7FA', 'stroke-width': 6 }, S.crt);
      S.scopeG = K.el('g', {}, S.crt);
      for (const f of [0.33, 0.66, 1]) K.el('circle', { cx: sc.x, cy: sc.y, r: sc.r * f, fill: 'none', stroke: 'rgba(61,220,255,.45)', 'stroke-width': 4 }, S.scopeG);
      K.el('path', { d: `M${sc.x - sc.r} ${sc.y} H${sc.x + sc.r} M${sc.x} ${sc.y - sc.r} V${sc.y + sc.r}`, stroke: 'rgba(61,220,255,.35)', 'stroke-width': 3 }, S.scopeG);
      const glow = K.glowGroup(S.scopeG, 7);
      S.sweep = K.el('path', { fill: 'rgba(61,220,255,.35)' }, glow);
      S.sweepLine = K.el('path', { stroke: '#BDF3FF', 'stroke-width': 6, 'stroke-linecap': 'round' }, glow);
      S.blips = BLIPS.map(() => K.el('circle', { fill: '#F5F7FA' }, glow));
      S.selRing = K.el('circle', { fill: 'none', stroke: '#FFD60A', 'stroke-width': 8 }, S.scopeG);
      S.hand = K.makeHand(ws, 'hand11');
      // '?' starts 2 frames early so it overlaps the stack exit
      S.T = { first: K.w('S11a', 'first') - 2 / FPS, y1965: 1078 / FPS, air: K.snap(K.w('S11b', 'air')) };
      K.keyword('1965', S.T.y1965, 38.4, { size: 190 });
      K.label('', 36.2, 38.4, { y: 512, size: 56, color: '#F5F7FA', lines: ['ROYAL RADAR', 'ESTABLISHMENT · UK'] });
      K.impacts.push({ at: S.T.y1965, strength: 0.9, x: SAFE.cx, y: 360, shake: 6, shakeFrames: 4, punch: 0.03, rot: 0.15 });
      [
        { name: 'crt_on', at: G0 - 0.02, gain: -6 },
        { name: 'whoosh_out', at: 33.38, gain: -14 },
        { name: 'pop_big', at: S.T.first, gain: -9, pitch: -3 },
        { name: 'whoosh_in', end: 35.9, gain: -14, pitch: -3 },
        { name: 'whoosh_slam', end: S.T.y1965, gain: -8 },
        { name: 'impact_click', at: S.T.y1965, gain: -3 },
        { name: 'impact_body', at: S.T.y1965, gain: -4 },
        { name: 'impact_tail', at: S.T.y1965, gain: -10 },
        { name: 'sub_drop', at: S.T.y1965, gain: -6 },
        ...[36.35, 37.05, 37.75].map((tt, i) => ({ name: 'radar', at: tt, gain: -12, pitch: i === 1 ? 2 : 0 })),
        { name: 'whoosh_in', end: S.T.air - 0.12, gain: -15, pan: 0.2 },
        { name: 'tap', at: S.T.air, gain: -7 },
        { name: 'lock', at: S.T.air + 0.03, gain: -9 },
      ].forEach(K.cue);
    },
    state(t) {
      const z = lerp(1.0, 1.04, SIO(clamp((t - 35.4) / 3.2)));   // ends where S12's pull-out starts (38.6)
      return { cam: { zoom: z }, bg: {}, grade: SIO(clamp((t - G0) / (G1 - G0))), beam: (t - G0) / (G1 - G0) };
    },
    draw(t) {
      const T = S.T;
      // "?" (big glyph: eases in without overshoot, bobs gently, leaves as the CRT rises)
      const qi = K.EASE_OUT(clamp((t - T.first) / 0.38)), qo = K.EASE_IN(clamp((t - 35.25) / 0.3));
      if (qi > 0.001 && qo < 1) {
        K.tf(S.q, { x: SAFE.cx, y: 840 + 40 * (1 - qi) - 700 * qo + wiggle(t, { freq: 0.5, amp: 6, seed: 4 }), s: lerp(0.85, 1, qi) * (1 - 0.3 * qo), o: clamp(qi * 3) });
      }
      // CRT: rises in (big, slow, no overshoot); radar sweep + blips refreshed by the sweep
      const ci = K.EASE_OUT(clamp((t - 35.28) / 0.6));
      if (ci <= 0.001 || t > B1 + 0.3) return;
      const sc = CRT.scope;
      const morph = SIO(clamp((t - B0) / (B1 - B0 + 0.2)));
      K.tf(S.crt, { x: 0, y: 1100 * (1 - ci), o: 1 });
      // in S12 the CRT body morphs into the phone body; the stand and bezel shrink away
      S.crtBody.setAttribute('d', rr(lerp(CRT.x, K.HOME.x, morph), lerp(CRT.y, K.HOME.y, morph), lerp(CRT.w, 480, morph), lerp(CRT.h, 980, morph), lerp(CRT.r, 84, morph)));
      S.crtBody.style.fillOpacity = (1 - morph).toFixed(3);
      for (const el of S.crt.children) if (el !== S.crtBody && el !== S.scopeG) el.style.opacity = (1 - morph).toFixed(3);
      S.scopeG.style.opacity = (1 - K.EASE_IN(clamp((t - B0 - 0.12) / 0.3))).toFixed(3);
      const ang = t * 2.4 + wiggle(t, { freq: 0.3, amp: 0.15, seed: 9 });
      const ax = sc.x + Math.cos(ang) * sc.r, ay = sc.y + Math.sin(ang) * sc.r;
      const a2 = ang - 0.55;
      S.sweep.setAttribute('d', `M${sc.x} ${sc.y} L${(sc.x + Math.cos(a2) * sc.r).toFixed(1)} ${(sc.y + Math.sin(a2) * sc.r).toFixed(1)} A${sc.r} ${sc.r} 0 0 1 ${ax.toFixed(1)} ${ay.toFixed(1)} Z`);
      S.sweepLine.setAttribute('d', `M${sc.x} ${sc.y} L${ax.toFixed(1)} ${ay.toFixed(1)}`);
      BLIPS.forEach(([bx, by], k) => {
        const ba = Math.atan2(by, bx);
        const since = (((ang - ba) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);   // radians since the sweep passed
        const sel = k === SEL && t >= T.air;
        const a = sel ? 1 : 0.25 + 0.75 * Math.exp(-since / 1.4);
        K.attr(S.blips[k], { cx: sc.x + bx, cy: sc.y + by, r: sel ? 15 + 4 * Math.sin(t * 8) : 10 });
        S.blips[k].style.opacity = a.toFixed(3);
      });
      const [sx, sy] = [sc.x + BLIPS[SEL][0], sc.y + BLIPS[SEL][1]];
      if (t >= T.air) {
        const q = K.spring(t - T.air);
        K.attr(S.selRing, { cx: sx, cy: sy, r: lerp(90, 36, q) });
        S.selRing.style.opacity = clamp((t - T.air) / 0.06).toFixed(3);
      } else S.selRing.style.opacity = 0;
      // fingertip from below selects the blip on "air"
      if (t > 36.6 && t < 38.6) {
        const dir = norm(0.3, 1);
        let d = t < T.air - 0.42 ? lerp(900, 46, K.EASE_OUT(clamp((t - 36.62) / 0.45))) : -K.tapOffset(t, T.air, { release: 0.55, lift: 20 });
        d += 1100 * K.EASE_IN(clamp((t - 38.16) / 0.4));   // exit overlaps the grade beam (no dead hold)
        K.drawHand(S.hand, { x: sx + dir[0] * d, y: sy + 1100 * (1 - ci) + dir[1] * d, s: 0.8 * (1 + 0.12 * clamp(d / 300, 0, 1.4)) });
      }
    },
  });

  // ------------------------------------------------------------------ S12 finger = sausage, loop
  const S12 = {};
  K.scene({
    id: 'S12',
    pre: 0.1, post: 0,
    setup() {
      const ws = K.$('ws');
      const defs = K.el('defs', {}, ws);
      const cp = K.el('clipPath', { id: 's12clip' }, defs);
      S12.clipC = K.el('circle', { cx: CRT.scope.x - K.HOME.x, cy: CRT.scope.y - K.HOME.y, r: 0 }, cp);   // phone-local space
      S12.hand = K.makeHand(ws, 'hand12');
      S12.crossF = K.makeCross(ws);
      S12.crossS = K.makeCross(ws);
      S12.ripF = K.makeRipple(K.P.fxg);
      S12.ripS = K.makeRipple(K.P.fxg);
      S12.eq = K.reg(K.el('g', {}, ws));
      for (const [col, sw, dy] of [['rgba(4,6,12,.7)', 40, 10], ['#FFD60A', 26, 0]]) {
        K.el('path', { d: `M-62 ${-26 + dy} H62 M-62 ${26 + dy} H62`, stroke: col, 'stroke-width': sw, 'stroke-linecap': 'round' }, S12.eq);
      }
      S12.TPF_L = [-96, 150];
      S12.TPF = [K.HOME.x + S12.TPF_L[0], K.HOME.y + S12.TPF_L[1]];
      S12.FDIR = norm(-0.42, 0.91);
      S12.T = {
        tapF: 39.62, tapS: 39.88, eq: 1216 / FPS, finger: K.w('S12', 'finger'), sausage: K.w('S12', 'sausage'),
        out: 42.0, end: K.timing.duration - 1 / FPS,
      };
      K.keyword('SAME TOUCH', S12.T.eq, 41.95);
      K.impacts.push({ at: S12.T.eq, strength: 0.85, x: SAFE.cx, y: 820, shake: 6, shakeFrames: 4, punch: 0.03, rot: 0.15 });
      K.blur.push({ from: S12.T.eq - 0.12, to: S12.T.eq + 0.04, sub: 16, shutter: 0.6 });
      [
        { name: 'crt_off', at: B0 - 0.02, gain: -8 },
        { name: 'whoosh_in', end: S12.T.tapF - 0.1, gain: -14, pan: -0.4 },
        { name: 'tap', at: S12.T.tapF, gain: -6, pan: -0.2 },
        { name: 'ripple', at: S12.T.tapF + 0.01, gain: -12 },
        { name: 'tap', at: S12.T.tapS, gain: -6, pan: 0.2, pitch: -2 },
        { name: 'ripple', at: S12.T.tapS + 0.01, gain: -12, pitch: -1 },
        { name: 'whoosh_slam', end: S12.T.eq, gain: -8, pitch: 2 },
        { name: 'impact_click', at: S12.T.eq, gain: -3 },
        { name: 'impact_body', at: S12.T.eq, gain: -4 },
        { name: 'impact_tail', at: S12.T.eq, gain: -9 },
        { name: 'sub_drop', at: S12.T.eq, gain: -6 },
        { name: 'blip', at: S12.T.finger, gain: -13, pitch: 3 },
        { name: 'blip', at: S12.T.sausage, gain: -13, pitch: 5 },
        { name: 'whoosh_out', at: S12.T.out, gain: -13, pan: -0.4 },
      ].forEach(K.cue);
    },
    state(t) {
      // loop: in the last 0.6 s the camera eases to exactly the frame-0 view (breathing/drift cancelled)
      const k = SIO(clamp((t - 41.95) / 0.62));
      const z = lerp(1.04, 1, SIO(clamp((t - 38.6) / 1.2)));
      const c0 = K.cam.at(0, {}), ct = K.cam.at(t, {});
      const cam = { zoom: lerp(z, c0.zoom / (ct.zoom / 1), k), x: lerp(0, c0.x - ct.x, k), y: lerp(0, c0.y - ct.y, k) };
      return { cam, bg: {}, grade: 1 - SIO(clamp((t - B0) / (B1 - B0))), beam: 1 - (t - B0) / (B1 - B0) };
    },
    draw(t) {
      const T = S12.T;
      // the scope opens into the phone screen (circle clip grows), phone = the morphed CRT body
      const open = K.EASE_OUT(clamp((t - (B0 + 0.12)) / 0.5));
      S12.clipC.setAttribute('r', (lerp(CRT.scope.r, 760, open)).toFixed(1));
      K.P.g.setAttribute('mask', '');
      K.P.g.setAttribute('clip-path', open < 0.999 ? 'url(#s12clip)' : '');
      let dip = K.dip(t, T.tapF) * K.dip(t, T.tapS) * K.dip(t, T.eq);
      const lit = t < T.tapS ? 0 : lerp(1, 0.35, K.EASE_OUT(clamp((t - T.tapS - 0.15) / 0.6))) * (1 - SIO(clamp((t - 41.9) / 0.6)));
      if (open > 0.001) K.drawPhone(K.P, { x: K.HOME.x, y: K.HOME.y, s: dip, bubbleLit: lit, bodyStroke: t < B1 + 0.2 ? 0 : 1 });   // the morphing CRT body is the outline until it lands
      // finger (left) and sausage (right)
      let dF = t < T.tapF - 0.42 ? lerp(900, 46, K.EASE_OUT(clamp((t - 38.95) / 0.5))) : -K.tapOffset(t, T.tapF, { release: 9 });
      dF += 1100 * K.EASE_IN(clamp((t - T.out) / 0.38));
      const pF = K.sausagePose(S12.TPF, dF, S12.FDIR, 0.8);
      if (t > 38.9) K.drawHand(S12.hand, { x: pF.x, y: pF.y, s: pF.s * dip });
      let dS;
      if (t < T.tapS - 0.42) dS = lerp(900, 46, K.EASE_OUT(clamp((t - 39.05) / 0.5)));
      else if (t < T.out + 0.02) dS = -K.tapOffset(t, T.tapS, { release: 9 });
      else dS = lerp(0, K.SSTART, K.EASE_OUT(clamp((t - T.out - 0.02) / (T.end - T.out - 0.02))));   // back to the frame-0 pose
      const pS = K.sausagePose(K.TAP1, dS);
      if (t > 39.0) K.drawSausage(K.SA, { x: pS.x, y: pS.y, s: pS.s * dip });
      K.drawRipple(S12.ripF, t, T.tapF, { x: S12.TPF_L[0], y: S12.TPF_L[1], r: 200 });
      K.drawRipple(S12.ripS, t, T.tapS, { x: K.TAP1_L[0], y: K.TAP1_L[1], r: 200 });
      K.drawCross(S12.crossF, t, T.tapF + 1 / FPS, { x: S12.TPF[0], y: S12.TPF[1], pulse: T.finger, out: T.out - 0.02, s: 0.9 });
      K.drawCross(S12.crossS, t, T.tapS + 1 / FPS, { x: K.TAP1[0], y: K.TAP1[1], pulse: T.sausage, out: T.out - 0.02, s: 0.9 });
      // "=" slams in between them on "can't"
      if (t >= T.eq - 0.12 && t < T.out + K.DUR.micro) {
        const pin = clamp((t - (T.eq - 0.12)) / 0.12);
        const land = t - T.eq;
        let s = land < 0 ? lerp(2.6, 1, ease.slam(pin)) : 1 + 0.1 * bump(land, { stiffness: 420, damping: 18 }) * -1;
        s *= 1 - 0.04 * K.outP(t, T.out, K.DUR.micro);
        const o = clamp(pin * 4) * (1 - K.outP(t, T.out, K.DUR.micro));
        K.tf(S12.eq, { x: 530, y: 800 + wiggle(t, { freq: 0.6, amp: 3, seed: 12 }) * clamp(land * 3), s, o });
      }
    },
  });
})();
