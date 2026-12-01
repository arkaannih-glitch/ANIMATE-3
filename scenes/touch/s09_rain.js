// S9 "That's also why rain makes your phone go crazy. Every drop looks like a finger."
//   Camera returns to the front view: the stack becomes the phone screen, the body outline draws on.
//   Drops land, the UI glitches (ghost taps, jerky scroll); on "drop" every drop gets the S8 crosshair.
// S10 "Gloves block it. A plastic pen does nothing." Side view: field loops bounce off the glove,
//   pass straight through the pen.
(function () {
  const { clamp, lerp, ease, bump, wiggle, hash, rand, SAFE, FPS } = M;
  const ST = K.STACK;
  const S = {};
  const HX = K.HOME.x, HY = K.HOME.y;

  K.scene({
    id: 'S9',
    pre: 0, post: 0.45,
    setup() {
      const ws = K.$('ws');
      // phone body behind the stack (inserted under it), outline + camera dot in front
      S.body = K.reg(K.el('rect', { x: HX - 240, y: HY - 490, width: 480, height: 980, rx: 84, fill: '#182238' }, null));
      ws.insertBefore(S.body, ST.g);
      S.outline = K.reg(K.el('rect', { x: HX - 240, y: HY - 490, width: 480, height: 980, rx: 84, fill: 'none', stroke: '#F5F7FA', 'stroke-width': K.STROKE }, ws));
      S.outLen = 2 * (480 + 980) - (8 - 2 * Math.PI) * 84;
      S.outline.style.strokeDasharray = `${S.outLen.toFixed(1)}`;
      S.camDot = K.reg(K.el('circle', { cx: HX, cy: HY - 432, r: 9, fill: '#05080F', stroke: 'rgba(245,247,250,.25)', 'stroke-width': 3 }, ws));
      S.T = { rain: K.w('S9a', 'rain'), crazy: K.w('S9a', 'crazy'), drop: K.snap(K.w('S9b', 'drop')) };
      // drops: landing time + landing point on the glass (world coords, front view)
      const lands = [25.62, 25.95, 26.22, 26.6, 26.9, 27.18, 27.3, 27.42, 27.7, 28.05, 28.35];
      S.drops = lands.map((L, k) => ({
        L, x: HX + rand(k, 91, -170, 170), y: HY + rand(k, 92, -330, 380), r: rand(k, 93, 22, 34),
        el: K.reg(K.el('g', {}, ws)),
      }));
      S.drops.forEach((d) => {
        d.streak = K.el('path', { fill: 'none', stroke: 'rgba(200,240,255,.85)', 'stroke-width': 7, 'stroke-linecap': 'round' }, d.el);
        d.blob = K.el('g', {}, d.el);
        K.el('ellipse', { rx: d.r, ry: d.r, fill: 'rgba(61,220,255,.28)', stroke: '#F5F7FA', 'stroke-width': 5 }, d.blob);
        K.el('ellipse', { cx: -d.r * 0.32, cy: -d.r * 0.34, rx: d.r * 0.26, ry: d.r * 0.18, fill: 'rgba(255,255,255,.85)' }, d.blob);
      });
      S.ghosts = K.makeRipple(ws, 1);
      S.ghostRings = S.drops.map(() => K.makeRipple(ws, 2));
      S.crosses = S.drops.map(() => K.makeCross(ws));
      // crosshair on every drop that is on the glass at "drop" (stagger 50 ms), later drops on landing
      S.drops.forEach((d, k) => { d.cx = Math.max(S.T.drop + k * 0.05, d.L + 0.05); });
      K.keyword('RAIN', S.T.rain, 28.36);
      K.keyword('FAKE TOUCH', S.T.drop, 29.8);
      [
        { name: 'whoosh_out', at: 24.74, gain: -14 },
        { name: 'rain', at: 25.2, gain: -9, dur: 4.75, fade: 0.5 },
        ...S.drops.map((d, k) => ({ name: 'drip', at: d.L, gain: -11, vary: 0.8, pitch: (k % 4) - 1, pan: (d.x - HX) / 300 })),
        ...S.drops.map((d, k) => ({ name: 'tap', at: d.L + 0.02, gain: -17, vary: 0.6 })),
        { name: 'glitch', at: S.T.crazy, gain: -9 },
        { name: 'glitch', at: S.T.crazy + 0.34, gain: -13, pitch: 3 },
        ...S.drops.map((d, k) => ({ name: 'lock', at: d.cx, gain: -15, vary: 0.6, pitch: k * 0.5 })),
      ].forEach(K.cue);
    },
    state(t) { return { cam: {}, bg: { flow: 0.35 * (1 - ease.smoothInOut(clamp((t - 24.86) / 0.6))) } }; },
    draw(t, ft, env) {
      const T = S.T;
      const vw = K.view(t);
      // UI glitch: each landing kicks the scroll (spring), "go crazy" = stepped jitter
      let scroll = 0;
      S.drops.forEach((d, k) => { if (t >= d.L) scroll += (hash(k, 7) < 0.5 ? -1 : 1) * 70 * K.spring(t - d.L); });
      const fr = Math.round(t * FPS);
      const crazy = t >= T.crazy && t < T.crazy + 0.62;
      const jitter = crazy ? (r) => (hash(Math.floor(fr / 2) * 13 + r.lx | 0, 55) - 0.5) * 40 : null;
      if (crazy) scroll += (hash(Math.floor(fr / 2), 56) - 0.5) * 120;
      const loopsOff = 1 - K.EASE_IN(clamp((t - 24.9) / 0.4));
      const front = clamp((t - 25.2) / 0.3);
      if (env.own === 'S9') {
        ST.draw(t, vw, {
          loopOn: () => loopsOff, loopH: 56,
          gridO: lerp(1, 0.14, K.EASE_OUT(clamp((t - 24.95) / 0.5))),
          uiScroll: scroll, uiJitter: jitter,
        });
      }
      // phone body: outline draws on as the camera arrives at the front (T7), draws off in T8
      const on = K.EASE_OUT(clamp((t - 25.4) / 0.42)) * (1 - K.EASE_IN(clamp((t - 29.8) / 0.26)));   // starts once the camera is ~front-on
      if (on > 0.001) {
        S.body.style.opacity = on.toFixed(3); K.show(S.body);
        S.outline.style.strokeDashoffset = (S.outLen * (1 - on)).toFixed(1); K.show(S.outline);
        S.camDot.style.opacity = on.toFixed(3); K.show(S.camDot);
      }
      // drops: fall (streak), land (squash), sit on the glass; T8: slide off down
      const slide = K.EASE_IN(clamp((t - 29.78) / 0.42));
      S.drops.forEach((d, k) => {
        const f0 = d.L - 0.2;
        if (t < f0 || slide >= 1) return;
        K.show(d.el);
        if (t < d.L) {
          const p = ease.accel((t - f0) / 0.2);
          const y = lerp(-80, d.y, p);
          d.streak.setAttribute('d', `M${d.x.toFixed(1)} ${(y - 30 - 90 * p).toFixed(1)} L${d.x.toFixed(1)} ${y.toFixed(1)}`);
          d.blob.style.display = 'none';
          return;
        }
        d.streak.setAttribute('d', '');
        d.blob.style.display = '';
        const sq = bump(t - d.L, { stiffness: 420, damping: 16 });
        const y = d.y + 1000 * slide + 4 * wiggle(t, { freq: 0.3, amp: 1, seed: k });
        d.blob.setAttribute('transform', `translate(${d.x.toFixed(1)} ${y.toFixed(1)}) scale(${(1 + 0.25 * sq).toFixed(3)} ${(1 - 0.3 * sq).toFixed(3)})`);
        K.drawRipple(S.ghostRings[k], t, d.L, { x: d.x, y: d.y, r: 120, dur: 0.5, w: 7 });
        K.drawCross(S.crosses[k], t, d.cx, { x: d.x, y: y, s: 0.8, out: 29.8 });
      });
    },
  });

  // ------------------------------------------------------------------ S10 gloves / pen
  const S10 = {};
  const GI = 2, GJ = 3;                         // crossing under the glove / pen
  K.scene({
    id: 'S10',
    pre: 0.1, post: 0.65,
    setup() {
      const ws = K.$('ws');
      S10.glove = K.makeHand(ws, 'glove10', { glove: true });
      S10.pen = K.makePen(ws, 'pen10');
      S10.xg = K.makeX(ws);
      S10.xp = K.makeX(ws);
      S10.T = { glove: K.w('S10a', 'gloves'), block: K.snap(K.w('S10a', 'block')), plastic: K.w('S10b', 'plastic'), pen: K.snap(K.w('S10b', 'pen')), nothing: K.snap(K.w('S10b', 'nothing')) };
      K.keyword('GLOVES', S10.T.glove, 31.4, { icon: 'x' });
      K.keyword('PLASTIC PEN', S10.T.plastic, 33.3, { icon: 'x', size: 112 });
      [
        { name: 'whoosh_in', at: 29.85, gain: -12, pitch: -2 },
        { name: 'whoosh_in', end: 30.42, gain: -14, pan: -0.2 },
        { name: 'thud', at: 30.42, gain: -10, pitch: 2 },
        { name: 'zap_small', at: 30.45, gain: -14, pitch: -4 },
        { name: 'nope', at: S10.T.block, gain: -9 },
        { name: 'whoosh_out', at: 31.22, gain: -14 },
        { name: 'whoosh_in', end: S10.T.pen - 0.05, gain: -14, pan: 0.2 },
        { name: 'tick', at: S10.T.pen, gain: -9, pitch: 5 },
        { name: 'nope', at: S10.T.nothing, gain: -9, pitch: -2 },
        { name: 'hum', at: 30.0, gain: -20, dur: 3.3, fade: 0.6 },
      ].forEach(K.cue);
    },
    state(t) { return { cam: {}, bg: {} }; },
    draw(t, ft, env) {
      const T = S10.T;
      const vw = K.view(t);
      vw.cy += 1500 * K.EASE_IN(clamp((t - 33.62) / 0.4));       // T9: the stack drops out as the grade shifts
      const top = ST.glassTop(vw.explode);
      const loopIn = K.EASE_OUT(clamp((t - 29.98) / 0.45));
      // glove: lowers, hovers just above the glass, lifts out
      const gz = lerp(top + 1100, top + 26, K.EASE_OUT(clamp((t - 29.98) / 0.44))) + 1300 * K.EASE_IN(clamp((t - 31.22) / 0.34));
      // pen: lowers, anticipation, touches the glass on "pen", stays, leaves with the S11 change
      let pz = lerp(top + 1300, top + 60, K.EASE_OUT(clamp((t - 31.5) / 0.42)));
      if (t > T.pen - 0.3) pz = top - K.tapOffset(t, T.pen, { hoverGap: 60, back: 10, release: 9 });
      pz += 1400 * K.EASE_IN(clamp((t - 33.5) / 0.36));
      const gArr = 30.42;
      const near = (L) => Math.hypot(ST.COLS[L.i] - ST.COLS[GI], ST.ROWS[L.j] - ST.ROWS[GJ]);
      const loopScale = (L) => {
        if (gz > top + 600 || near(L) > 150) return 1.75;
        const H = 1.75 * 56, grid = ST.heights(vw.explode).grid;
        const cap = clamp((gz - 18 - grid) / H, 0.25, 1);
        const kick = t >= gArr ? 0.35 * bump(t - gArr, { stiffness: 260, damping: 13 }) : 0;   // bounces off, never enters
        return 1.75 * clamp(cap - kick * cap, 0.12, 1);
      };
      if (env.own === 'S10' || (env.own === 'S11' && t < 34.05)) {
        ST.draw(t, vw, { loopOn: () => loopIn, loopH: 56, loopScale, loopsOver: true, gridO: lerp(0.14, 1, loopIn) });
      }
      const gp = ST.proj(vw, ST.COLS[GI], ST.ROWS[GJ], gz);
      if (t < 31.6) K.drawHand(S10.glove, { x: gp[0], y: gp[1], s: 0.72, flip: true });
      const pp = ST.proj(vw, ST.COLS[GI], ST.ROWS[GJ], pz);
      if (t > 31.45) { K.tf(S10.pen.g, { x: pp[0], y: pp[1], s: 0.95, o: 0.82 }); }
      const gs = ST.proj(vw, ST.COLS[GI], ST.ROWS[GJ], top + 26);
      K.drawX(S10.xg, t, T.block, { x: gs[0] + 150, y: gs[1] - 150, s: 0.8, out: 31.3 });
      K.drawX(S10.xp, t, T.nothing, { x: gs[0] + 130, y: gs[1] - 170, s: 0.8, out: 33.3 });
    },
  });
})();
