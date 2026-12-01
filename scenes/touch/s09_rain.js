// S9 "That's also why rain makes your phone go crazy. Every drop looks like a finger."
//   Camera returns to the top view: the phone on the desk. Drops fall onto the glass (refraction look);
//   each one fires a red fake crosshair, the chat glitches lightly, the meter jumps over the threshold.
// S10 "Gloves block it. A plastic pen does nothing." 3D side view: the knit glove keeps the finger too
//   far away (field lines bend only a little, meter stays low); the clear pen changes nothing (meter
//   flat). Red pen cross for both.
(function () {
  const { clamp, lerp, ease, bump, wiggle, hash, rand, FPS } = M;
  const P = K.PROPS, ST = K.STACK;
  const SIO = ease.smoothInOut;

  const S = {};
  K.scene({
    id: 'S9',
    pre: 0, post: 0.45,
    setup() {
      const W = K.$('world');
      S.T = { rain: K.w('S9a', 'rain'), crazy: K.w('S9a', 'crazy'), drop: K.snap(K.w('S9b', 'drop')) };
      const lands = [25.62, 25.95, 26.24, 26.6, 26.92, 27.2, 27.34, 27.62, 28.0, 28.36, 28.62, 28.98];
      S.drops = lands.map((L, k) => {
        const lx = rand(k, 91, 70, 340), ly = rand(k, 92, 140, 780);
        return { L, lx, ly, r: rand(k, 93, 22, 36), el: P.makeDrop(W, `rd${k}`, 30), cross: K.makeCross(K.$('wtop'), '#D9442E') };
      });
      K.headline('That’s why <span class="y" data-at="25.8333">rain</span><br>goes crazy.', 25.2, 28.4);
      K.headline('Every drop looks<br>like <span class="y" data-at="29.4">a finger.</span>', S.T.drop, 29.8);
      [
        { name: 'rain', at: 25.3, gain: -10, dur: 4.6, fade: 0.5 },
        ...S.drops.map((d, k) => ({ name: 'drip', at: d.L, gain: -7, vary: 0.8, pitch: (k % 4) - 1, pan: (d.lx - 204) / 300 })),
        ...S.drops.map((d, k) => ({ name: 'blip_fake', at: d.L + 0.03, gain: -14, vary: 0.5, pitch: k * 0.3 })),
        { name: 'glitch', at: S.T.crazy, gain: -11 },
      ].forEach(K.cue);
    },
    state(t) {
      const v = S.drops.reduce((a, d) => Math.max(a, K.signal(t, d.L, 0.82, d.L + 0.45)), 0);
      return { cam: { zoom: lerp(1, 1.03, SIO(clamp((t - 25.5) / 4))) }, dof: 2, meter: { on: K.inP(t, 25.4, 0.4) * (1 - K.outP(t, 29.75, 0.2)), v } };
    },
    draw(t, ft, env) {
      const vw = K.view(t);
      if (env.own === 'S9') {
        // glitch: each landing kicks the chat scroll (spring); "go crazy" = stepped jitter
        let scroll = 0;
        S.drops.forEach((d, k) => { if (t >= d.L) scroll += (hash(k, 7) < 0.5 ? -1 : 1) * 26 * K.spring(t - d.L) * Math.exp(-(t - d.L) / 0.6); });
        const fr = Math.round(t * FPS);
        const crazy = t >= S.T.crazy && t < S.T.crazy + 0.5;
        const jitter = crazy ? (i) => (hash(Math.floor(fr / 2) * 13 + i, 55) - 0.5) * 24 : null;
        K.drawPhoneAuto(t, vw, { loopOn: () => 1 - K.EASE_IN(clamp((t - 24.9) / 0.4)), loopH: 54 }, { scroll, jitter, late: 1 });
      }
      // drops: fall toward the glass (bigger + far shadow while high), squash on landing, sit; T8: slide off
      const slide = K.EASE_IN(clamp((t - 29.78) / 0.42));
      S.drops.forEach((d, k) => {
        const f0 = d.L - 0.24;
        if (t < f0 || slide >= 1) return;
        const [x, y] = P.scrToWorld(K.HOME, d.lx, d.ly);
        const fall = clamp((t - f0) / 0.24);
        const h = 600 * (1 - ease.accel(fall));
        const sq = t >= d.L ? bump(t - d.L, { stiffness: 420, damping: 16 }) : 0;
        P.drawDrop(d.el, { x, y: y + 900 * slide, s: (d.r / 30) * (1 + h / 500), sx: 1 + 0.25 * sq, sy: 1 - 0.25 * sq, o: clamp(fall * 3) });
        d.el.style.filter = K.shadowCSS(h * 0.6, 0.25);
        K.drawCross(d.cross, t, d.L + 1 / FPS, { x, y: y + 900 * slide, s: 0.8, out: 29.78 });
      });
    },
  });

  // ------------------------------------------------------------------ S10 glove / pen
  const S10 = {};
  const GI = 2, GJ = 4;
  K.scene({
    id: 'S10',
    pre: 0.1, post: 0.3,
    setup() {
      const W = K.$('world');
      S10.glove = P.makeHand(W, 'glove10', { glove: true });
      S10.pen = P.makePen(W, 'pen10');
      S10.xg = K.makePen(K.$('wtop'), 'cross', '#D9442E', { width: 10, seed: 31 });
      S10.xp = K.makePen(K.$('wtop'), 'cross', '#D9442E', { width: 10, seed: 41 });
      S10.T = { glove: K.w('S10a', 'gloves'), block: K.snap(K.w('S10a', 'block')), plastic: K.w('S10b', 'plastic'), pen: K.snap(K.w('S10b', 'pen')), nothing: K.snap(K.w('S10b', 'nothing')) };
      K.headline('Gloves <span class="y" data-at="30.7667">block it.</span>', S10.T.glove, 31.4, { plate: true });
      K.headline('A plastic pen<br>does <span class="y" data-at="32.7">nothing.</span>', S10.T.plastic, 33.15, { plate: true });
      [
        { name: 'cloth', end: 30.45, gain: -11 },
        { name: 'hum', at: 29.95, gain: -16, pitch: -5, dur: 1.3, fade: 0.4 },
        { name: 'cloth', at: 30.62, gain: -15, pitch: 1 },
        { name: 'pen_cross', at: S10.T.block, gain: -6 },
        { name: 'cloth', at: 31.22, gain: -14, pitch: 2 },
        { name: 'pen_click', end: S10.T.pen - 0.02, gain: -10 },
        { name: 'pen_tap', at: S10.T.pen, gain: -4 },
        { name: 'pen_cross', at: S10.T.nothing, gain: -6, pitch: -2 },
      ].forEach(K.cue);
    },
    state(t) {
      const T = S10.T;
      const v = K.signal(t, 30.42, 0.16, 30.95) + K.signal(t, T.pen, 0.04, T.pen + 0.35);   // glove <= 17 %, pen <= 5 % then back down
      return { cam: {}, dof: 3, meter: { v } };
    },
    draw(t, ft, env) {
      const T = S10.T;
      const vw = K.view(t);
      const top = ST.glassTop(vw);
      const loopIn = K.EASE_OUT(clamp((t - 29.98) / 0.45)) * (1 - K.EASE_IN(clamp((t - 32.75) / 0.35)));
      // both come in from the bottom-right (never over the headline). glove: a fabric-thickness above the glass
      const gz = top + 70;
      const gAway = 1400 * (1 - K.EASE_OUT(clamp((t - 29.98) / 0.46))) + 1600 * K.EASE_IN(clamp((t - 31.22) / 0.36));
      // pen: stands almost upright on the screen (-12°), slides in from the right, lowers its tip to ~3 mm above
      // the glass (anticipation first), stays, then lifts + slides out while the camera returns to top-down
      const pz = top + 5 + 0.9 * K.tapDist(t, T.pen, { hover: 60, back: 10, release: 9 }) + 260 * (1 - K.EASE_OUT(clamp((t - 31.45) / 0.45))) + 700 * K.EASE_IN(clamp((t - 32.72) / 0.42));
      const pSide = 700 * (1 - K.EASE_OUT(clamp((t - 31.45) / 0.45))) + 760 * K.EASE_IN(clamp((t - 32.72) / 0.42));
      const near = (L) => (L.i === GI && L.j === GJ ? 1 : Math.abs(L.i - GI) + Math.abs(L.j - GJ) === 1 ? 0.5 : 0);
      const glovePull = gz < top + 400 ? 0.18 * K.EASE_OUT(clamp((t - 30.42) / 0.4)) : 0;   // only a slight bend: too far
      if (env.own === 'S10' || (env.own === 'S11' && ST.is3D(vw))) {
        K.drawPhoneAuto(t, vw, {
          loopOn: () => loopIn, loopH: 66, loopsOver: t > 31.3,
          bend: (L) => ({ w: near(L) * glovePull * (t < 31.3 ? 1 : 0), F: [ST.COLS[GI], ST.ROWS[GJ], gz] }),
        });
      }
      const gp = ST.proj(vw, ST.COLS[GI], ST.ROWS[GJ], gz);
      const gIdle = t > 30.5 && t < 31.2 ? 2.2 : 0;
      if (t > 29.9 && t < 31.7) P.drawHand(S10.glove, { x: gp[0] + 0.45 * gAway, y: gp[1] + 0.9 * gAway, r: -24, s: 0.5 * gp[3], h: (gz - top) * 0.5, t, idle: gIdle });
      const pp = ST.proj(vw, ST.COLS[GI], ST.ROWS[GJ], pz);
      // upright, tip down, a small shadow on the glass; the clear barrel lets the field lines show through
      if (t > 31.45 && t < 33.2) P.drawPen(S10.pen, { x: pp[0] + pSide, y: pp[1], r: -12, s: 0.8 * pp[3], h: Math.max(2, pz - top) * 0.5 });
      // red crosses drawn on the glass right beside each tip
      const xg = ST.proj(vw, ST.COLS[GI] + 92, ST.ROWS[GJ], top), xp = ST.proj(vw, ST.COLS[GI] + 70, ST.ROWS[GJ], top);
      K.drawPen(S10.xg, t, T.block, { x: xg[0], y: xg[1] - 24, s: 0.85, out: 31.3 });
      K.drawPen(S10.xp, t, T.nothing, { x: xp[0] + 0.5 * pSide, y: xp[1] - 24, s: 0.85, out: 32.72 });
    },
  });
})();
