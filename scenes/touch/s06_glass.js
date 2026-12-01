// S6 macro on the glass (camera zoomed ~9x into the phone): an iron "KG" weight presses -> nothing;
//   red pen strike. A yellow bolt is drawn with a pen stroke.
// S7 zoom back out; the camera tilts to 3/4 and the glass + ITO electrode sheet lift off the phone
//   (CSS 3D: phone, mat and props on matrix3d planes). Tape labels. Thin cream field lines appear.
// S8 a finger (salt + water on the desk, taped labels) comes down: the nearest field lines bend into it,
//   yellow charge flows grid -> finger, crosshair locks "X 312 · Y 845", meter passes the threshold.
// K.view(t) = the stack camera path S7-S10 (big moves: smoothInOut, no overshoot).
(function () {
  const { clamp, lerp, ease, bump, wiggle, rand, track } = M;
  const P = K.PROPS, ST = K.STACK;
  const SIO = ease.smoothInOut;
  K.view = (t) => ({
    elev: track(t, [[15.62, 90], [16.55, 40, SIO], [24.88, 40], [25.5, 90, SIO], [29.8, 90], [30.32, 26, SIO], [32.75, 26], [33.3, 90, SIO]]),
    yaw: track(t, [[15.62, 0], [16.55, -16, SIO], [24.88, -16], [25.5, 0, SIO], [29.8, 0], [30.32, -10, SIO], [32.75, -10], [33.3, 0, SIO]]),
    // 15.3-15.62 snap-zoom INTO the glass (3.2x on the screen centre: the glass alone fills the frame, no bezel bars)
    scale: track(t, [[15.3, 1], [15.62, 3.2, ease.accel], [16.5, 0.86, SIO], [18.85, 0.86], [19.6, 0.9, SIO], [24.4, 0.94, ease.gentle], [24.88, 0.94], [25.5, 1, SIO], [29.8, 1], [30.32, 1.0, SIO], [32.75, 1.0], [33.3, 1, SIO]]),
    cx: track(t, [[15.62, 540], [16.5, 556, SIO], [18.85, 556], [19.6, 648, SIO], [24.88, 648], [25.5, 540, SIO], [29.8, 540], [30.32, 640, SIO], [32.75, 640], [33.3, 540, SIO]]),   // the projected phone stays clear of the meter (x > 340)
    cy: track(t, [[15.62, 1080], [16.5, 1180, SIO], [18.85, 1180], [19.6, 1140, SIO], [24.88, 1140], [25.5, 1080, SIO], [29.8, 1080], [30.32, 1150, SIO], [32.75, 1150], [33.3, 1080, SIO]]),
    explode: track(t, [[15.75, 0], [16.55, 1, SIO], [18.85, 1], [19.55, 0.3, SIO], [24.88, 0.3], [25.5, 0, SIO], [29.8, 0], [30.32, 0.12, SIO], [32.75, 0.12], [33.3, 0, SIO]]),
  });
  ST.glassTop = (vw) => ST.heights(vw.explode).glass + 9;
  // draw the phone for the scene that owns t: projected (3D) or flat (2D)
  K.drawPhoneAuto = (t, vw, opts, phoneSt = {}) => {
    if (ST.is3D(vw)) return ST.draw(t, vw, opts);
    P.drawPhone(K.PH, t, { x: K.HOME.x, y: K.HOME.y, late: 1, ...phoneSt });
    return null;
  };

  // ------------------------------------------------------------------ S6 pressure vs electricity (on the desk)
  const S = {};
  K.scene({
    id: 'S6',
    pre: 0, post: 0.3,
    setup() {
      ST.build();
      const W = K.$('world'), top = K.$('wtop');
      S.noteA = K.reg(K.html(W, 'sticky', '')); S.noteB = K.reg(K.html(W, 'sticky', ''));
      S.wt = P.makeWeight(W, 'weight');
      S.cross = K.makePen(top, 'cross', '#D9442E', { width: 10, seed: 14 });
      S.bolt = K.makePen(top, 'bolt', '#FFCF4A', { width: 13, seed: 2, under: '#C98F12' });
      S.T = { press: K.snap(K.w('S6a', 'pressure')), strike: 13.15, feels: K.w('S6b', 'feels'), elec: K.w('S6b', 'electricity') };
      S.A = [196, 820]; S.B = [196, 1080];
      K.headline('Not <span class="y" data-at="12.9">pressure.</span>', 12.3, 13.68);
      K.headline('It feels<br><span class="y" data-at="14.4667">electricity.</span>', 14.02, 15.32);   // two lines: never past x 940
      [
        { name: 'paper_slide', at: 11.72, gain: -12, pan: -0.6 },
        { name: 'cloth', at: 11.9, gain: -16, pan: 0.2, pitch: -4 },
        { name: 'metal_set', at: S.T.press, gain: -2 },
        { name: 'pen_cross', at: S.T.strike, gain: -5, pan: -0.6 },
        { name: 'slide_soft', at: 13.95, gain: -13, pitch: -3 },
        { name: 'paper_slide', at: 13.95, gain: -13, pan: -0.6, pitch: 2 },
        { name: 'pen_bolt', at: S.T.feels, gain: -5, pan: -0.6 },
        { name: 'zap_small', at: S.T.elec, gain: -17 },
        { name: 'paper_slide', at: 14.98, gain: -15, pan: -0.7, pitch: 4 },
      ].forEach(K.cue);
    },
    state(t) {
      return { cam: K.CAM_PHONE(lerp(1.0, 1.035, SIO(clamp((t - 11.6) / 3.7)))), dof: 3, meter: { v: 0.004 * Math.max(0, wiggle(t, { freq: 5, seed: 66 })) } };
    },
    draw(t, ft, env) {
      const T = S.T;
      // the weight rests on the phone: it sinks 2 px (rigid), nothing on the screen reacts
      const onPhone = t >= T.press && t < 14.0 ? 1 : 0;
      const sink = 2 * (onPhone ? K.EASE_OUT(clamp((t - T.press) / 0.08)) : 0);
      if (env.own === 'S6') P.drawPhone(K.PH, t, { x: K.HOME.x, y: K.HOME.y, dy: sink, late: 1 });
      // sticky notes: slide in from the left with friction, curl a little, settle flat; leave before the zoom
      const note = (el, P0, at) => {
        const a = K.slide(t, at, 0.42), out = K.EASE_IN(clamp((t - 14.98) / 0.32));
        if (a <= 0) return;
        const curl = 1 - K.spring(t - at - 0.3);
        K.place(el, lerp(-200, P0[0], a) - 520 * out, P0[1], { r: lerp(-10, 0, a), sy: 1 - 0.06 * curl * (a >= 1 ? 1 : 0) });
        el.style.filter = K.shadowCSS(4 + 10 * (1 - a), 0.38);
      };
      note(S.noteA, S.A, 11.72);
      note(S.noteB, S.B, 13.95);
      const out = K.EASE_IN(clamp((t - 14.98) / 0.32));
      K.drawPen(S.cross, t, T.strike, { x: S.A[0] - 520 * out, y: S.A[1] + 10, s: 1.2, dur: 0.16 });
      K.drawPen(S.bolt, t, T.feels, { x: S.B[0] - 520 * out, y: S.B[1] + 12, s: 0.9, dur: 0.22 });
      // "5 KG": lowered from above (big + far soft shadow), anticipation, lands on "pressure", lifted out
      if (t > 11.6 && t < 14.45) {
        const [cx, cy] = [K.HOME.x, K.HOME.y + 40];
        let h = lerp(900, 130, ease.gentle(clamp((t - 11.6) / (T.press - 0.32 - 11.6))));
        if (t > T.press - 0.32) h = lerp(130, 150, SIO(clamp((t - (T.press - 0.32)) / 0.17)));
        if (t > T.press - 0.15) h = lerp(150, 0, ease.accel(clamp((t - (T.press - 0.15)) / 0.15)));
        const up = K.EASE_IN(clamp((t - 14.0) / 0.42));
        h += 700 * up;
        const sq = t >= T.press ? bump(t - T.press, { stiffness: 520, damping: 18 }) : 0;
        const enter = -1400 * (1 - K.EASE_OUT(clamp((t - 11.6) / 0.75)));   // swings in from above the frame, never pops
        K.place(S.wt, cx + 700 * up + 1.5 * wiggle(t, { freq: 0.5, seed: 41 }), cy + sink - 900 * up + enter, { s: 1.45 * (1 + h / 1100), sx: 1 + 0.03 * sq, sy: 1 - 0.04 * sq, ax: 0.5, ay: 0.62 });
        S.wt.style.filter = K.shadowCSS(h * 0.5 + 6, 0.5, 0, 1.45 * (1 + h / 1100));
      }
    },
  });

  // ------------------------------------------------------------------ S7 layers lift
  const S7 = {};
  K.scene({
    id: 'S7',
    pre: 0.1, post: 0.2,
    setup() {
      S7.T = { glass: K.w('S7', 'glass'), grid: K.w('S7', 'grid'), elec: K.w('S7', 'electric') };
      S7.lines = [...ST.COLS.map((_, i) => ['col', i]), ...ST.ROWS.map((_, j) => ['row', j])];
      S7.starts = M.stagger(S7.lines.length, { start: 16.42, each: 0.04, jitter: 0.3, seed: 12 });
      K.blur.push({ from: 15.3, to: 15.75, sub: 12, shutter: 0.6 });
      const lb = (txt, at, z, dy) => K.tape(txt, at, 18.7, { size: 30, follow: (ft) => {
        const vw = K.view(ft), h = ST.heights(vw.explode);
        const zz = z === 'glass' ? h.glass + 9 : z === 'grid' ? h.grid : 0;
        const q = ST.proj(vw, -ST.U, -ST.V, zz);
        const sp = K.toScreen(Math.max(K.SAFE.x0, q[0] - 40), q[1] + dy);
        return [sp[0], Math.min(1415, sp[1])];                 // keep labels above the TikTok UI
      } });
      lb('GLASS', S7.T.glass, 'glass', -12);
      lb('ELECTRODES · ITO (transparent)', S7.T.grid, 'grid', -12);
      lb('DISPLAY', 17.1, 'disp', 40);
      K.headline('A grid of tiny<br><span class="y" data-at="17.7">electric fields.</span>', 16.76, 18.72, { plate: true });
      [
        { name: 'whoosh_slam', end: 15.6, gain: -10, pitch: 3 },
        { name: 'glass_tap', at: 15.62, gain: -10, pitch: 5 },
        { name: 'whoosh_out', at: 15.7, gain: -13, pitch: -2 },
        { name: 'glass_lift', at: 16.35, gain: -6 },
        ...S7.starts.map((s, i) => ({ name: 'tick', at: s + 0.3, gain: -20, vary: 0.8, pitch: i * 0.3 })),
        { name: 'tape_pull', at: S7.T.glass, gain: -11 },
        { name: 'tape_pull', at: S7.T.grid, gain: -12, pitch: 2 },
        { name: 'tape_pull', at: 17.1, gain: -12, pitch: -2 },
        { name: 'hum', at: S7.T.elec, gain: -19, dur: 1.2, fade: 0.5 },
      ].forEach(K.cue);
    },
    state(t) {
      // the stack view does the snap-zoom + tilt; the camera only keeps S6's framing until the zoom starts
      return { cam: K.lerpCam(K.CAM_PHONE(1.035), { zoom: 1, x: 0, y: 0 }, ease.accel(clamp((t - 15.3) / 0.32))), dof: 3 };
    },
    draw(t, ft, env) {
      if (env.own !== 'S7') return;
      const vw = K.view(t);
      const grown = (kind, idx) => {
        const k = S7.lines.findIndex(([a, b]) => a === kind && b === idx);
        return K.EASE_OUT(clamp((t - S7.starts[k]) / 0.32));
      };
      const loopOn = (i, j) => K.EASE_OUT(clamp((t - S7.T.elec - (Math.abs(i - 2) + Math.abs(j - 4.5)) * 0.04) / 0.4));
      K.drawPhoneAuto(t, vw, { gridP: grown, loopOn, loopH: 62 });
    },
  });

  // ------------------------------------------------------------------ S8 finger pulls the charge
  const S8 = {};
  const TI = 3, TJ = 5;
  K.TARGET = [TI, TJ];
  S8.tipZ = (t, vw) => {
    const top = ST.glassTop(vw);
    const T = S8.T || { cond: 21.7 };
    let z = top + 120;
    z += wiggle(t, { freq: 0.5, amp: 6, seed: 8 });
    if (t > T.cond - 0.3) z = lerp(top + 120, top + 132, SIO(clamp((t - (T.cond - 0.3)) / 0.15)));
    if (t > T.cond - 0.15) z = lerp(top + 132, top + 2, ease.accel(clamp((t - (T.cond - 0.15)) / 0.15)));
    return z;
  };
  K.scene({
    id: 'S8',
    pre: 0, post: 0.65,
    setup() {
      const W = K.$('world');
      S8.salt = P.makeSalt(W, 'salt');
      S8.drop = P.makeDrop(W, 'wdrop', 46);
      S8.hand = P.makeHand(W, 'hand8');
      S8.cross = K.makeCross(K.$('wtop'));
      S8.T = { salt: K.w('S8', 'salty'), water: K.w('S8', 'water'), cond: K.snap(K.w('S8', 'conducts')), charge: 22.6, tap: K.snap(K.w('S8', 'tap')) };
      S8.SALT = [230, 930]; S8.DROP = [270, 1110];
      // tags to the LEFT of their object (free desk there), never on top of it
      const deskLabel = (txt, at, D, dx) => K.tape(txt, at, 21.55, { size: 30, anchor: 'right', follow: (ft) => {
        const q = ST.desk(K.view(ft), D[0], D[1], -34);
        return K.toScreen(Math.max(K.SAFE.x0 + 120, q[0] - dx), q[1] - 30);
      } });
      deskLabel('SALT', S8.T.salt, S8.SALT, 80);
      deskLabel('WATER', S8.T.water, S8.DROP, 64);
      K.headline('Your finger<br><span class="y" data-at="21.7">conducts.</span>', 19.1, 24.1, { plate: true });
      K.tape('X 312 · Y 845', S8.T.tap, 24.86, { size: 30, anchor: 'center', follow: (ft) => { const q = ST.crossing(K.view(ft), TI, TJ); return K.toScreen(q[0], q[1] - 92); } });   // right above the crosshair: the hand is below-right, the salt is left
      [
        { name: 'whoosh_in', end: 19.95, gain: -14, pitch: -3 },
        { name: 'salt_set', at: S8.T.salt - 0.05, gain: -8 },
        { name: 'drip', at: S8.T.water - 0.02, gain: -8 },
        { name: 'tape_pull', at: S8.T.salt + 0.03, gain: -14 },
        { name: 'tape_pull', at: S8.T.water + 0.03, gain: -14, pitch: 2 },
        { name: 'glass_tap', at: S8.T.cond, gain: -5 },
        { name: 'zap_small', at: S8.T.cond + 0.02, gain: -15 },
        ...Array.from({ length: 9 }, (_, i) => ({ name: 'tick', at: 22.7 + i * 0.19, gain: -19, vary: 0.8, pitch: 4 + i * 0.4 })),
        { name: 'lock', at: S8.T.tap, gain: -7 },
      ].forEach(K.cue);
    },
    state(t) {
      const T = S8.T;
      const v = K.signal(t, T.charge, 0.35, 99) + 0.48 * SIO(clamp((t - 23.2) / 1.16));
      return { cam: {}, dof: 3, meter: { on: K.inP(t, 19.2, 0.4) * (1 - K.outP(t, 24.8, 0.2)), v } };
    },
    draw(t, ft, env) {
      const T = S8.T;
      const vw = K.view(t);
      const tipZ = S8.tipZ(t, vw);
      const F = [ST.COLS[TI], ST.ROWS[TJ], tipZ];
      const near = (L) => (L.i === TI && L.j === TJ ? 1 : Math.abs(L.i - TI) + Math.abs(L.j - TJ) === 1 ? 0.5 : 0);
      const bendW = K.EASE_OUT(clamp((t - T.cond) / 0.4));
      const chP = K.win(t, T.charge, 24.7, 0.3, 0.3);
      if (env.own === 'S8') {
        K.drawPhoneAuto(t, vw, {
          loopOn: () => 1, loopH: 54, bend: (L) => ({ w: near(L) * bendW, F }),
          dim: { i: TI, j: TJ, a: 0.85 * K.EASE_OUT(clamp((t - T.charge) / 1.2)) },
          charges: chP > 0.001 ? { t: t - T.charge, p: chP, loops: ST.loops.filter((L) => near(L) > 0) } : null,
        });
      }
      const onDesk = (el, D, at, s0) => {
        if (t < at - 0.3 || t > 25.3) return;
        const q = ST.desk(vw, D[0], D[1], -34);
        const a = K.slide(t, at - 0.3, 0.45);
        K.place(el, q[0] - 260 * (1 - a), q[1], { s: s0 * q[3], ax: 0.5, ay: el.id === 'salt' ? 0.95 : 0.5 });
        el.style.filter = K.shadowCSS(el.id === 'salt' ? 10 : 1, 0.35);
      };
      onDesk(S8.salt, S8.SALT, T.salt, 0.95);
      onDesk(S8.drop, S8.DROP, T.water, 1);
      // the hand comes in from the bottom-right (never over the headline), hovers, touches on "conducts", leaves
      const tip = ST.proj(vw, F[0], F[1], F[2]);
      const away = 1300 * (1 - K.EASE_OUT(clamp((t - 19.05) / 0.85))) + 1500 * K.EASE_IN(clamp((t - 24.72) / 0.4));
      const idle = t > 19.9 && t < T.cond - 0.32 ? 2.5 : t > T.cond + 0.4 && t < 24.6 ? 1.2 : 0;
      if (t > 19.0) P.drawHand(S8.hand, { x: tip[0] + 0.45 * away, y: tip[1] + 0.9 * away, r: -24, s: 0.62 * tip[3], h: Math.max(4, tipZ - ST.glassTop(vw)) * 0.6, t, idle });
      const cq = ST.crossing(vw, TI, TJ);
      K.drawCross(S8.cross, t, T.tap, { x: cq[0], y: cq[1], out: 24.86, s: cq[3] });
    },
  });
})();
