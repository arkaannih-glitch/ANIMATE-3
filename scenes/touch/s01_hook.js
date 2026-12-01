// S1 HOOK "Your phone screen works with a sausage." + S2 "But not with gloves."
// Frame 0: the whole title is already there (only "sausage." pops in yellow on its onset), the sausage is
// already moving toward the glass. F46: contact (the soft sausage squashes, the phone stays rigid), cream
// ripple, blue pen check, meter passes, impact (camera bump + lamp sway). Mom types the late message.
// F99 "gloves": knit glove (left hand, from bottom-left) taps, nothing happens, red pen cross.
(function () {
  const { clamp, lerp, ease, bump, FPS } = M;
  const P = K.PROPS;
  const norm = (x, y) => { const l = Math.hypot(x, y); return [x / l, y / l]; };
  const S = {};
  K.HOME = { x: K.PHONE.x, y: K.PHONE.y, s: 1 };
  K.SAU_R = -16;                                           // held at the reference angle
  K.SDIR = [Math.sin(16 * Math.PI / 180), Math.cos(16 * Math.PI / 180)];   // along the sausage axis
  K.SSTART = 210;                                          // frame 0 / last frame: already close, moving in
  K.sausagePose = (tip, d, dir = K.SDIR, r = K.SAU_R) => ({
    x: tip[0] + dir[0] * d, y: tip[1] + dir[1] * d, r, s: 1 + 0.08 * clamp(d / 300, -0.2, 1.5), h: 4 + 0.55 * d,
  });
  K.squash = (t, at) => (t >= at ? Math.max(0, bump(t - at, { stiffness: 900, damping: 30 })) : 0);   // ~100 ms
  K.PEN_SPOT = [196, 980];                                 // pen marks next to the phone (left)
  K.HOOK_TITLE = 'Your phone works<br>with a <span class="y" data-at="%AT%">sausage.</span>';

  K.scene({
    id: 'S1',
    pre: 0, post: 2.25,
    setup() {
      const W = K.$('world');
      K.PH = P.makePhone(W, 'phone');
      P.measurePhone(K.PH);
      K.TAP1_L = K.PH.bubbleC[3];                           // "on it"
      K.TAP1 = P.scrToWorld(K.HOME, ...K.TAP1_L);
      S.ripple = K.makeRipple(K.PH.fx);
      K.SA = P.makeSausage(W, 'sausage');
      S.check = K.makePen(K.$('ws'), 'check', '#2F6FD6', { width: 10, seed: 4 });
      S.t1 = 46 / FPS;
      // the whole title is on screen from frame 0; only the keyword pops on its onset
      K.headline(K.HOOK_TITLE.replace('%AT%', '1.5333'), -1, 2.24, { sub: '// test 01 · capacitive touch', subAt: -1 });
      K.impacts.push({ at: S.t1, strength: 0.6, x: K.TAP1[0], y: K.TAP1[1], shake: 5, shakeFrames: 4, punch: 0.012, rot: 0, aberration: false });
      [
        { name: 'slide_soft', at: 0, gain: -10, pan: 0.3 },
        { name: 'electric_rise', at: 0, gain: -16 },
        { name: 'hum', at: 0.05, gain: -16, dur: 2.3, fade: 0.3 },
        { name: 'glass_tap', at: S.t1, gain: 0 },
        { name: 'sausage_drop', at: S.t1 + 0.01, gain: -10, pitch: 4 },
        { name: 'impact_body', at: S.t1, gain: -8 },
        { name: 'sub_drop', at: S.t1, gain: -10 },
        { name: 'pen_check', at: S.t1 + 0.08, gain: -6, pan: -0.4 },
        { name: 'msg_in', at: 2.15, gain: -9 },
        { name: 'slide_soft', at: 2.26, gain: -12, pan: 0.5, pitch: 2 },
      ].forEach(K.cue);
    },
    state(t) {
      return { cam: { zoom: lerp(1, 1.03, ease.smoothInOut(clamp(t / 2.35))) }, dof: 3, meter: { v: K.signal(t, S.t1, 0.86, 2.0) } };
    },
    draw(t) {
      const t1 = S.t1;
      const dip = K.dip(t, t1) * K.dip(t, K.t2 ?? 99);
      if (t < 4.6) P.drawPhone(K.PH, t, { x: K.HOME.x, y: K.HOME.y, s: dip,
        typing: K.win(t, 1.72, 2.14, 0.18, 0.05), late: K.EASE_OUT(clamp((t - 2.14) / 0.32)) });
      // sausage: moving in at frame 0 -> hover -> back off 10 px -> strike -> contact (squash) -> leaves along its axis
      const a = t1 - 0.42;
      let d = t < a ? lerp(K.SSTART, 46, K.EASE_OUT(t / a)) : K.tapDist(t, t1, { release: 0.5, lift: 24 });
      d += 1100 * K.EASE_IN(clamp((t - 2.26) / K.DUR.standard));
      const ps = K.sausagePose(K.TAP1, d);
      if (d < 1400) P.drawSausage(K.SA, { ...ps, s: ps.s * dip, squash: K.squash(t, t1) });
      K.drawRipple(S.ripple, t, t1, { x: K.TAP1_L[0], y: K.TAP1_L[1], r: 110 });
      K.drawPen(S.check, t, t1 + 0.06, { x: K.PEN_SPOT[0], y: K.PEN_SPOT[1], s: 1.35, out: 2.24 });
    },
  });

  // ------------------------------------------------------------------ S2 gloves
  const S2 = {};
  K.scene({
    id: 'S2',
    pre: 0.1, post: 0.5,
    setup() {
      S2.glove = P.makeHand(K.$('world'), 'glove', { glove: true });
      S2.cross = K.makePen(K.$('ws'), 'cross', '#D9442E', { width: 10, seed: 9 });
      K.t2 = 99 / FPS;
      S2.TP = P.scrToWorld(K.HOME, ...K.PH.bubbleC[2]);    // "bring snacks pls"
      S2.dir = norm(0.1, 1);                               // from below (its arm stays clear of the meter)
      K.headline('But not with <span class="y" data-at="3.3">gloves.</span>', 2.56, 3.9);
      K.impacts.push({ at: K.t2, strength: 0.55, x: S2.TP[0], y: S2.TP[1], shake: 5, shakeFrames: 4, punch: 0.01, rot: 0, aberration: false });
      [
        { name: 'cloth', end: 2.86, gain: -11, pan: -0.4 },
        { name: 'hum', at: 2.4, gain: -17, pitch: -4, dur: 1.5, fade: 0.4 },
        { name: 'cloth', at: 2.95, gain: -15, pan: -0.4, pitch: -2 },
        { name: 'glove_tap', at: K.t2, gain: -2 },
        { name: 'impact_body', at: K.t2, gain: -10, pitch: -3 },
        { name: 'sub_drop', at: K.t2, gain: -12 },
        { name: 'pen_cross', at: K.t2 + 0.08, gain: -6, pan: -0.4 },
        { name: 'cloth', at: 3.78, gain: -13, pan: -0.5 },
      ].forEach(K.cue);
    },
    state(t) {
      return { cam: { zoom: lerp(1.03, 1.045, ease.smoothInOut(clamp((t - 2.35) / 1.6))) }, dof: lerp(3, 2, clamp(t - 2.35)), meter: { v: K.signal(t, K.t2, 0.17, K.t2 + 0.3) } };
    },
    draw(t) {
      const t2 = K.t2;
      let d = t < 2.86 ? lerp(1100, 46, K.EASE_OUT(clamp((t - 2.3) / 0.56))) : K.tapDist(t, t2, { release: 0.35, lift: 26 });
      d += 1300 * K.EASE_IN(clamp((t - 3.78) / 0.42));
      const p = { x: S2.TP[0] + S2.dir[0] * d, y: S2.TP[1] + S2.dir[1] * d };
      const idle = t > 2.86 && t < t2 - 0.42 ? 2.5 : 0;
      P.drawHand(S2.glove, { ...p, r: -6, s: 0.78 * (1 + 0.08 * clamp(d / 300, 0, 1.5)) * K.dip(t, t2), h: 4 + 0.55 * d, t, idle });
      K.drawPen(S2.cross, t, t2 + 0.06, { x: K.PEN_SPOT[0], y: K.PEN_SPOT[1], s: 1.3, out: 3.88 });
    },
  });
})();
