// S1 HOOK "Your phone screen works with a sausage." + S2 "But not with gloves."
// Frame 0 already has the phone + a sausage travelling to the screen. Sausage contact on F46
// ("sausage"): ripple + crosshair + SAUSAGE ✓ + impact. Glove contact on F99 ("gloves"): nothing
// happens on the glass, small red ✗, GLOVES ✗ + impact.
// Also owns the shared hero props (main phone K.P, sausage K.SA) used again in S4 and S12.
(function () {
  const { clamp, lerp, ease, bump, wiggle, SAFE, FPS } = M;
  const S = {};
  const norm = (x, y) => { const l = Math.hypot(x, y); return [x / l, y / l]; };

  // ---- hero poses (shared with S12 for the loop)
  K.TAP1_L = [70, 86];                                   // phone-local tap point (the lit bubble)
  K.TAP1 = [K.HOME.x + K.TAP1_L[0], K.HOME.y + K.TAP1_L[1]];
  K.SDIR = norm(0.42, 0.91);                             // sausage approach: from lower right
  K.SSTART = 300;                                        // start distance (frame 0 / last frame)
  // sausage pose at distance d from its contact point P (closer to the camera = slightly bigger)
  K.sausagePose = (P, d, dir = K.SDIR, base = 1) => ({
    x: P[0] + dir[0] * d, y: P[1] + dir[1] * d, s: base * (1 + 0.12 * clamp(d / 300, -0.2, 1.4)),
  });

  K.scene({
    id: 'S1',
    pre: 0, post: 2.2,          // also draws the phone through S2 and the T2 mask
    setup() {
      const ws = K.$('ws');
      K.P = K.makePhone(ws, 'phone');
      S.ripple = K.makeRipple(K.P.fxg);
      S.cross = K.makeCross(ws);
      K.SA = K.makeSausage(ws, 'sausage');
      S.t1 = 46 / FPS;                                     // "sausage" (onset 1.50, vowel 1.585)
      K.keyword('SAUSAGE', S.t1, 2.28, { icon: 'check' });
      K.impacts.push({ at: S.t1, strength: 0.9, x: K.TAP1[0], y: K.TAP1[1], shake: 6, shakeFrames: 4, punch: 0.03, rot: 0.15 });
      [
        { name: 'whoosh_in', at: 0, gain: -12, pan: 0.35, pitch: -2 },
        { name: 'electric_rise', at: 0, gain: -15 },                    // the hook is never silent under the VO
        { name: 'hum', at: 0.05, gain: -15, dur: 2.3, fade: 0.3 },
        { name: 'whoosh_tiny', at: S.t1 - 0.4, gain: -16, pan: 0.2 },
        { name: 'tap', at: S.t1, gain: -2 },
        { name: 'ripple', at: S.t1 + 0.01, gain: -6 },
        { name: 'impact_click', at: S.t1, gain: -3 },
        { name: 'impact_body', at: S.t1, gain: -4 },
        { name: 'impact_tail', at: S.t1, gain: -10 },
        { name: 'sub_drop', at: S.t1, gain: -6 },
        { name: 'pop', at: S.t1 + 0.06, gain: -10, vary: 0.5, pitch: 4 },
        { name: 'whoosh_out', at: 2.28, gain: -12, pan: 0.6 },
      ].map((c) => ({ ...c, gain: c.gain + 2 })).forEach(K.cue);   // hook: +2 dB (measured 13.7 dB under VO -> ~11.5)
    },
    state(t) {
      return { cam: { zoom: lerp(1, 1.03, ease.smoothInOut(clamp(t / 2.35))) }, bg: {} };
    },
    draw(t) {
      const t1 = S.t1;
      // phone (shared draw for S1/S2: S2 does not redraw it)
      if (t < K.WIN.S3[0] + 0.5) {
        const dip = K.dip(t, t1) * K.dip(t, K.t2 ?? 99);
        const lit = t < t1 ? 0 : lerp(1, 0.35, K.EASE_OUT(clamp((t - t1 - 0.15) / 0.6)));
        K.P.g.setAttribute('mask', t >= K.T2[0] ? 'url(#t2mask)' : '');
        K.P.g.setAttribute('clip-path', '');   // T2: the night opens through the phone
        K.drawPhone(K.P, { x: K.HOME.x, y: K.HOME.y, s: dip, bubbleLit: lit });
      }
      // sausage: moving at frame 0, hover, back off 10 px, strike, contact, lift, exit right
      let d;
      const a = t1 - 0.42;
      if (t < a) d = lerp(K.SSTART, 46, K.EASE_OUT(t / a));
      else d = -K.tapOffset(t, t1, { back: 10, release: 0.5, lift: 22 });
      const pose = K.sausagePose(K.TAP1, d);
      const ex = K.EASE_IN(clamp((t - 2.28) / K.DUR.standard));
      if (ex < 1) K.drawSausage(K.SA, { x: pose.x + 760 * ex, y: pose.y + 60 * ex, s: pose.s * K.dip(t, t1) });
      // ripple (clipped to the glass, phone-local) + crosshair
      K.drawRipple(S.ripple, t, t1, { x: K.TAP1_L[0], y: K.TAP1_L[1], r: 240 });
      K.drawCross(S.cross, t, t1 + 1 / FPS, { x: K.TAP1[0], y: K.TAP1[1], out: 2.22 });
    },
  });

  // ------------------------------------------------------------------ S2 gloves
  const S2 = {};
  K.scene({
    id: 'S2',
    pre: 0.1, post: 0.45,
    setup() {
      const ws = K.$('ws');
      S2.glove = K.makeHand(ws, 'glove', { glove: true });
      S2.x = K.makeX(ws);
      K.t2 = 99 / FPS;                                    // "gloves" (3.30)
      S2.TP_L = [-70, 196];
      S2.TP = [K.HOME.x + S2.TP_L[0], K.HOME.y + S2.TP_L[1]];
      S2.dir = norm(-0.3, 0.95);
      K.keyword('GLOVES', K.t2, 3.92, { icon: 'x' });
      K.impacts.push({ at: K.t2, strength: 0.75, x: S2.TP[0], y: S2.TP[1], shake: 5, shakeFrames: 4, punch: 0.025, rot: 0.15 });
      [
        { name: 'whoosh_in', end: 2.84, gain: -13, pan: -0.5 },
        { name: 'hum', at: 2.3, gain: -16, pitch: -3, dur: 1.7, fade: 0.4 },
        { name: 'whoosh_tiny', at: K.t2 - 0.4, gain: -16, pan: -0.2 },
        { name: 'thud', at: K.t2, gain: -1 },
        { name: 'impact_click', at: K.t2, gain: -7 },
        { name: 'impact_body', at: K.t2, gain: -5 },
        { name: 'sub_drop', at: K.t2, gain: -8 },
        { name: 'nope', at: K.t2 + 0.05, gain: -8 },
        { name: 'whoosh_out', at: 3.78, gain: -14, pan: -0.5 },
      ].map((c) => ({ ...c, gain: c.gain + 2 })).forEach(K.cue);
    },
    state(t) {
      return { cam: { zoom: lerp(1.03, 1.05, ease.smoothInOut(clamp((t - 2.35) / 1.7))) }, bg: {} };
    },
    draw(t) {
      const t2 = K.t2;
      let d;
      if (t < 2.86) d = lerp(1000, 46, K.EASE_OUT(clamp((t - 2.3) / 0.56)));
      else d = -K.tapOffset(t, t2, { back: 10, release: 0.35, lift: 26 });
      d += 1000 * K.EASE_IN(clamp((t - 3.8) / 0.4));
      const p = K.sausagePose(S2.TP, d, S2.dir, 0.85);
      K.drawHand(S2.glove, { x: p.x, y: p.y, s: p.s * K.dip(t, t2) });
      K.drawX(S2.x, t, t2 + 1 / FPS, { x: S2.TP[0] - 92, y: S2.TP[1] - 70, s: 0.62, out: 3.86 });
    },
  });
})();
