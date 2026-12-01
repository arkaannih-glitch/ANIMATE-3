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
    elev: track(t, [[16.2, 90], [17.0, 40, SIO], [24.88, 40], [25.5, 90, SIO], [29.8, 90], [30.32, 26, SIO], [32.95, 26], [33.45, 90, SIO]]),
    yaw: track(t, [[16.2, 0], [17.0, -16, SIO], [24.88, -16], [25.5, 0, SIO], [29.8, 0], [30.32, -10, SIO], [32.95, -10], [33.45, 0, SIO]]),
    scale: track(t, [[16.2, 1], [17.0, 0.86, SIO], [18.85, 0.86], [19.6, 1.0, SIO], [24.4, 1.04, ease.gentle], [24.88, 1.04], [25.5, 1, SIO], [29.8, 1], [30.32, 1.45, SIO], [32.95, 1.45], [33.45, 1, SIO]]),
    cx: track(t, [[16.2, 540], [17.0, 556, SIO], [18.85, 556], [19.6, 500, SIO], [24.88, 500], [25.5, 540, SIO], [29.8, 540], [30.32, 520, SIO], [32.95, 520], [33.45, 540, SIO]]),
    cy: track(t, [[16.2, 1080], [17.0, 1150, SIO], [18.85, 1150], [19.6, 1190, SIO], [24.88, 1190], [25.5, 1080, SIO], [29.8, 1080], [30.32, 1230, SIO], [32.95, 1230], [33.45, 1080, SIO]]),
    explode: track(t, [[16.3, 0], [17.0, 1, SIO], [18.85, 1], [19.55, 0.3, SIO], [24.88, 0.3], [25.5, 0, SIO], [29.8, 0], [30.32, 0.12, SIO], [32.95, 0.12], [33.45, 0, SIO]]),
  });
  ST.glassTop = (vw) => ST.heights(vw.explode).glass + 9;
  // draw the phone for the scene that owns t: projected (3D) or flat (2D)
  K.drawPhoneAuto = (t, vw, opts, phoneSt = {}) => {
    if (ST.is3D(vw)) return ST.draw(t, vw, opts);
    P.drawPhone(K.PH, t, { x: K.HOME.x, y: K.HOME.y, late: 1, ...phoneSt });
    return null;
  };

  // ------------------------------------------------------------------ S6 macro
  const S = {};
  K.scene({
    id: 'S6',
    pre: 0, post: 0.3,
    setup() {
      ST.build();
      const W = K.$('world'), top = K.$('wtop');
      S.refl = K.reg(K.el('g', {}, top));                 // reflections + dust on the glass (only visible up close)
      const [qx, qy] = K.Q;
      K.el('path', { d: `M${qx - 80} ${qy + 40} L${qx - 40} ${qy - 70} L${qx - 26} ${qy - 70} L${qx - 66} ${qy + 40} Z`, fill: 'rgba(255,255,255,.35)' }, S.refl);
      K.el('path', { d: `M${qx - 50} ${qy + 60} L${qx} ${qy - 76} L${qx + 6} ${qy - 76} L${qx - 44} ${qy + 60} Z`, fill: 'rgba(255,255,255,.22)' }, S.refl);
      K.el('path', { d: `M${qx + 30} ${qy + 70} L${qx + 76} ${qy - 60} L${qx + 90} ${qy - 60} L${qx + 44} ${qy + 70} Z`, fill: 'rgba(255,255,255,.16)' }, S.refl);
      for (let i = 0; i < 14; i++) K.el('circle', { cx: qx + rand(i, 61, -60, 60), cy: qy + rand(i, 62, -110, 110), r: rand(i, 63, 0.3, 0.9), fill: 'rgba(120,110,90,.35)' }, S.refl);
      S.wt = P.makeWeight(W, 'weight');
      S.strike = K.makePen(top, 'strike', '#D9442E', { width: 9, seed: 14 });
      S.bolt = K.makePen(top, 'bolt', '#FFCF4A', { width: 18, seed: 2, under: '#C98F12' });   // thick two-tone pen bolt
      S.T = { press: K.snap(K.w('S6a', 'pressure')), strike: 13.15, feels: K.w('S6b', 'feels'), elec: K.w('S6b', 'electricity') };
      K.headline('Not <span class="y">pressure.</span>', S.T.press, 13.68, { ink: true });
      K.headline('It feels <span class="y" data-at="14.4667">electricity.</span>', 14.02, 15.42, { ink: true });
      [
        { name: 'whoosh_out', at: 11.42, gain: -16, pitch: -4 },
        { name: 'hum', at: 11.45, gain: -16, pitch: -7, dur: 1.5, fade: 0.4 },          // low glass resonance under the macro
        { name: 'metal_set', at: S.T.press, gain: -2 },
        { name: 'pen_strike', at: S.T.strike, gain: -5 },
        { name: 'slide_soft', at: 13.66, gain: -14, pitch: 3 },
        { name: 'pen_bolt', at: S.T.feels, gain: -5 },
        { name: 'zap_small', at: S.T.elec, gain: -16 },
      ].forEach(K.cue);
    },
    state(t) {
      const z = K.MACRO_Z * lerp(1, 1.04, SIO(clamp((t - 11.4) / 4)));
      return { cam: K.CAM_MACRO(z), dof: 4 };
    },
    draw(t, ft, env) {
      const T = S.T;
      if (env.own === 'S6' || (env.own === 'S7' && t < 16.2)) P.drawPhone(K.PH, t, { x: K.HOME.x, y: K.HOME.y, late: 1 });
      K.show(S.refl, t < 16.4);
      S.refl.setAttribute('transform', `translate(${wiggle(t, { freq: 0.12, amp: 2.2, seed: 61 }).toFixed(2)} ${wiggle(t, { freq: 0.1, amp: 1.6, seed: 62 }).toFixed(2)})`);   // reflections drift
      // dust on the glass drifts a little (secondary motion in the macro)
      [...S.refl.querySelectorAll('circle')].forEach((c, i) => c.setAttribute('transform', `translate(${wiggle(t, { freq: 0.25, amp: 3, seed: 70 + i }).toFixed(2)} ${wiggle(t, { freq: 0.2, amp: 4, seed: 90 + i }).toFixed(2)})`));
      if (t > 11.36 && t < 14.1) {
        const [qx, qy] = K.Q;
        let h = lerp(900, 120, ease.gentle(clamp((t - 11.38) / (T.press - 0.32 - 11.38)))) + 10 * wiggle(t, { freq: 0.7, seed: 4 }) * (t < T.press - 0.35 ? 1 : 0);   // keeps sinking slowly until the anticipation
        if (t > T.press - 0.32) h = lerp(120, 140, SIO(clamp((t - (T.press - 0.32)) / 0.17)));
        if (t > T.press - 0.15) h = lerp(140, 0, ease.accel(clamp((t - (T.press - 0.15)) / 0.15)));
        const exitY = -260 * K.EASE_IN(clamp((t - 13.66) / 0.4));   // leaves the frame upward (world px at 9x)
        h += 300 * K.EASE_IN(clamp((t - 13.66) / 0.4));
        const sq = t >= T.press ? bump(t - T.press, { stiffness: 520, damping: 18 }) : 0;
        K.place(S.wt, qx + 0.5 * wiggle(t, { freq: 0.5, seed: 41 }), qy + 10 + exitY + 0.5 * wiggle(t, { freq: 0.45, seed: 42 }), { s: 0.12 * (1 + h / 900), sx: 1 + 0.05 * sq, sy: 1 - 0.06 * sq, ax: 0.5, ay: 0.96 });
        S.wt.style.filter = K.shadowCSS(h, 0.45);
        K.drawPen(S.strike, t, T.strike, { x: qx, y: qy - 2, s: 0.15, out: 13.62, dur: 0.18 });
      }
      K.drawPen(S.bolt, t, T.feels, { x: K.Q[0], y: K.Q[1] - 2 + wiggle(t, { freq: 0.6, amp: 0.4, seed: 3 }), s: 0.26, out: 15.62, dur: 0.22 });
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
      K.headline('A grid of tiny<br><span class="y" data-at="17.7">electric fields.</span>', 16.76, 18.72);
      [
        { name: 'whoosh_out', at: 15.55, gain: -12, pitch: -2 },
        { name: 'glass_lift', at: 16.35, gain: -6 },
        ...S7.starts.map((s, i) => ({ name: 'tick', at: s + 0.3, gain: -20, vary: 0.8, pitch: i * 0.3 })),
        { name: 'tape_pull', at: S7.T.glass, gain: -11 },
        { name: 'tape_pull', at: S7.T.grid, gain: -12, pitch: 2 },
        { name: 'tape_pull', at: 17.1, gain: -12, pitch: -2 },
        { name: 'hum', at: S7.T.elec, gain: -19, dur: 1.2, fade: 0.5 },
      ].forEach(K.cue);
    },
    state(t) {
      // zoom out of the macro (2D), then the stack camera takes over at identity
      const p = SIO(clamp((t - 15.53) / 0.67));
      const z = lerp(K.MACRO_Z * 1.04, 1, p);
      const s0 = K.toScreen(K.Q[0], K.Q[1], { ...K.CAM_MACRO(K.MACRO_Z * 1.04), focus: [540, 835] });
      const sq = K.toScreen(K.Q[0], K.Q[1], { ...K.look(1, [540, 835]), focus: [540, 835] });
      const cam = t < 16.2 ? K.look(z, K.Q, [lerp(s0[0], sq[0], p), lerp(s0[1], sq[1], p)]) : {};
      return { cam, dof: lerp(4, 3, clamp(t - 15.53)) };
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
    let z = lerp(top + 1300, top + 120, K.EASE_OUT(clamp((t - 19.05) / 0.85)));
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
      S8.SALT = [150, 960]; S8.DROP = [200, 1110];
      const deskLabel = (txt, at, D, dy) => K.tape(txt, at, 21.55, { size: 30, follow: (ft) => {
        const q = ST.desk(K.view(ft), D[0], D[1], -34);
        return K.toScreen(q[0] - 60, q[1] + dy);
      } });
      deskLabel('SALT', S8.T.salt, S8.SALT, 70);
      deskLabel('WATER', S8.T.water, S8.DROP, 64);
      K.headline('Your finger<br><span class="y" data-at="21.7">conducts.</span>', 19.1, 24.1);
      K.tape('X 312 · Y 845', S8.T.tap, 24.86, { size: 32, follow: (ft) => { const q = ST.crossing(K.view(ft), TI, TJ); return K.toScreen(q[0] - 120, q[1] + 96); } });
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
      const tip = ST.proj(vw, F[0], F[1], F[2]);
      const ex = K.EASE_IN(clamp((t - 24.72) / 0.36));
      if (t > 19.0) P.drawHand(S8.hand, { x: tip[0], y: tip[1] - 1400 * ex, s: 0.7 * tip[3], flip: true, h: Math.max(4, tipZ - ST.glassTop(vw)) * 0.6 });
      const cq = ST.crossing(vw, TI, TJ);
      K.drawCross(S8.cross, t, T.tap, { x: cq[0], y: cq[1], out: 24.86, s: cq[3] });
    },
  });
})();
