// S6 macro glass (edge-on): pressure does nothing, electricity does.
// S7 the bolt shatters into the electrode grid; camera tilts into an exploded view; field loops.
// S8 a finger (salt + water = conductor) pulls the field and charge at one crossing -> X/Y.
// Also defines K.view(t): the stack camera path for S6-S10 (big moves: smoothInOut, no overshoot).
(function () {
  const { clamp, lerp, ease, bump, wiggle, hash, rand, track, mix, SAFE, FPS } = M;
  const ST = K.STACK;
  const SIO = ease.smoothInOut;
  K.view = (t) => ({
    elev: track(t, [[11.4, 0], [15.6, 0], [16.65, 38, SIO], [24.88, 38], [25.5, 90, SIO], [29.8, 90], [30.32, 14, SIO]]),
    yaw: track(t, [[11.4, 0], [15.6, 0], [16.65, -24, SIO], [24.88, -24], [25.5, 0, SIO], [29.8, 0], [30.32, -14, SIO]]),
    scale: track(t, [[11.4, 2.4], [15.6, 2.4], [16.65, 0.95, SIO], [18.85, 0.95], [19.6, 1.16, SIO], [24.4, 1.21, ease.gentle], [24.88, 1.21], [25.5, 1.0, SIO], [29.8, 1.0], [30.32, 1.75, SIO]]),
    // yaw pulls the projection left: shift so the focal crossing / finger sits on x 540
    cx: track(t, [[15.6, 540], [16.65, 576, SIO], [18.85, 576], [19.6, 578, SIO], [24.88, 578], [25.5, 540, SIO], [29.8, 540], [30.32, 619, SIO]]),
    cy: track(t, [[11.4, 1180], [15.6, 1180], [16.65, 1170, SIO], [18.85, 1170], [19.6, 1120, SIO], [24.88, 1120], [25.5, 900, SIO], [29.8, 900], [30.32, 1250, SIO]]),
    explode: track(t, [[11.4, 0], [15.85, 0], [16.75, 1, SIO], [18.85, 1], [19.55, 0.3, SIO], [24.88, 0.3], [25.5, 0, SIO]]),
  });
  K.T6 = { land: 11.4, settle: 11.8 };
  // camera for the macro beats: lands from the snap zoom (S5 ends at zoom 9), then breathing only
  K.macroCam = (t) => ({ zoom: lerp(2.4, 1, K.EASE_OUT(clamp((t - K.T6.land) / 0.42))) });

  const S = {};
  // bolt polygon (local), the darker facet, and its perimeter (for the shatter)
  const BOLT = [[-34, -230], [96, -230], [34, -46], [122, -46], [-64, 232], [-12, 34], [-108, 34]];
  const FACET = [[34, -46], [122, -46], [-64, 232]];
  const perim = (() => {
    const L = [0];
    for (let k = 1; k <= BOLT.length; k++) {
      const a = BOLT[k - 1], b = BOLT[k % BOLT.length];
      L.push(L[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    return (s) => {
      const d = (s % 1) * L[L.length - 1];
      let k = 1;
      while (L[k] < d) k++;
      const a = BOLT[k - 1], b = BOLT[k % BOLT.length], u = (d - L[k - 1]) / (L[k] - L[k - 1]);
      return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    };
  })();
  const poly = (pts, x, y, s) => 'M' + pts.map(([a, b]) => `${(x + a * s).toFixed(1)} ${(y + b * s).toFixed(1)}`).join(' L') + ' Z';

  K.scene({
    id: 'S6',
    pre: 0, post: 0.4,
    setup() {
      const ws = K.$('ws');
      ST.build(ws);
      // weight (kettlebell-ish block) — pressure
      S.wt = K.reg(K.el('g', {}, ws));
      K.el('path', { d: 'M-66 -170 Q-70 -270 0 -270 Q70 -270 66 -170', fill: 'none', stroke: '#F5F7FA', 'stroke-width': 44, 'stroke-linecap': 'round' }, S.wt);
      K.el('path', { d: 'M-66 -170 Q-70 -270 0 -270 Q70 -270 66 -170', fill: 'none', stroke: '#2A3A63', 'stroke-width': 14, 'stroke-linecap': 'round' }, S.wt);
      K.el('path', { d: 'M-92 0 Q-140 -60 -128 -118 Q-108 -200 0 -200 Q108 -200 128 -118 Q140 -60 92 0 Z', fill: '#2A3A63', stroke: '#F5F7FA', 'stroke-width': 16, 'stroke-linejoin': 'round' }, S.wt);
      K.el('path', { d: 'M-84 -130 Q-80 -160 -52 -172', fill: 'none', stroke: 'rgba(255,255,255,.4)', 'stroke-width': 14, 'stroke-linecap': 'round' }, S.wt);
      K.el('text', { x: 0, y: -62, 'text-anchor': 'middle', 'font-size': 64, 'font-weight': 700, fill: '#F5F7FA' }, S.wt, 'KG');
      S.wtStrike = K.el('path', { d: 'M-160 40 L160 -290', fill: 'none', stroke: '#FF4D4D', 'stroke-width': 22, 'stroke-linecap': 'round' }, S.wt);
      S.wtStrike.style.strokeDasharray = '420';
      // bolt (electric: glow allowed)
      S.boltG = K.reg(K.el('g', {}, ws));
      S.boltGlow = K.glowGroup(S.boltG, 12);
      S.boltHalo = K.el('path', { fill: '#FFD60A', opacity: 0.6 }, S.boltGlow);
      S.boltFill = K.el('path', { fill: '#FFD60A', stroke: '#F5F7FA', 'stroke-width': 14, 'stroke-linejoin': 'round' }, S.boltG);
      S.boltFacet = K.el('path', { fill: '#C9A20C' }, S.boltG);
      S.arcs = K.glowGroup(K.reg(K.el('g', {}, ws)), 5);
      S.arcEls = Array.from({ length: 3 }, () => K.el('path', { fill: 'none', stroke: '#3DDCFF', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, S.arcs));
      S.T = { press: K.snap(K.w('S6a', 'pressure')), strike: 13.15, feels: K.w('S6b', 'feels'), elec: K.w('S6b', 'electricity') };
      K.keyword('PRESSURE', S.T.press, 13.68, { strike: S.T.strike });
      K.keyword('ELECTRICITY', S.T.elec, 15.42);
      [
        { name: 'whoosh_in', at: 11.78, gain: -15, pitch: -6 },
        { name: 'hum', at: 11.5, gain: -17, pitch: -5, dur: 2.2, fade: 0.5 },
        { name: 'whoosh_slam', end: S.T.press, gain: -13, pitch: -5 },
        { name: 'thud', at: S.T.press, gain: -6, pitch: -3 },
        { name: 'strike', at: S.T.strike, gain: -9 },
        { name: 'whoosh_out', at: 13.66, gain: -15 },
        { name: 'zap', at: S.T.feels, gain: -7 },
        { name: 'hum', at: S.T.feels + 0.05, gain: -18, dur: 1.2, fade: 0.4 },
        { name: 'zap_small', at: S.T.elec, gain: -11 },
      ].map((c) => ({ ...c, gain: c.gain + 2.5 })).forEach(K.cue);   // S6: measured 14 dB under VO -> ~11.5
    },
    state(t) { return { cam: K.macroCam(t), bg: { flow: 0.35 * K.inP(t, S.T.feels, 0.4) } }; },   // flow stays on into S7 (continuous)
    draw(t, ft, env) {
      const T = S.T;
      const vw = K.view(t);
      const own = env.own === 'S6';
      const { glassTop } = own ? ST.draw(t, vw, { gridO: 0.75 * (1 - K.EASE_IN(clamp((t - 15.2) / 0.3))), loopOn: () => 0 }) : { glassTop: [ST.proj(vw, 0, 0, ST.glassTop(vw.explode))] };
      const top = glassTop.reduce((a, q) => Math.min(a, q[1]), 1e9);       // glass top edge (screen y)
      // weight: enters, hovers, anticipates up, slams onto the glass on "pressure", nothing happens
      if (t < 14.0) {
        const hover = top - 260;
        let y = lerp(-300, hover, K.EASE_OUT(clamp((t - 11.5) / 0.55)));   // enters while the macro lands
        y -= 12 * SIO(clamp((t - (T.press - 0.32)) / 0.17)) * (t < T.press ? 1 : 0);
        if (t >= T.press - 0.15) y = lerp(hover - 12, top - 4, ease.accel(clamp((t - (T.press - 0.15)) / 0.15)));
        y += 0;
        const sq = t >= T.press ? bump(t - T.press, { stiffness: 520, damping: 18 }) : 0;
        y += wiggle(t, { freq: 0.6, amp: 3, seed: 2 }) * (t < T.press - 0.3 ? 1 : 0);
        y -= 1200 * K.EASE_IN(clamp((t - 13.66) / 0.34));
        K.tf(S.wt, { x: SAFE.cx, y, sx: 1 + 0.06 * sq, sy: 1 - 0.08 * sq });
        S.wtStrike.style.strokeDashoffset = (420 * (1 - K.EASE_OUT(clamp((t - T.strike) / 0.25)))).toFixed(1);
      }
      // bolt: SPRINGs in on "feels", crackles; S7 shatters it (fill shrinks while the outline flies)
      if (t >= T.feels && t < 15.9) {
        const q = K.spring(t - T.feels);
        const gone = K.EASE_IN(clamp((t - 15.58) / 0.2));
        const s = 0.85 * lerp(0.4, 1, q) * (1 + 0.025 * Math.sin(t * 9)) * (1 - 0.4 * gone);
        const x = SAFE.cx, y = top - 250 + wiggle(t, { freq: 0.5, amp: 4, seed: 6 });
        S.boltG.style.opacity = (clamp((t - T.feels) / 0.06) * (1 - gone)).toFixed(3);
        S.boltFill.setAttribute('d', poly(BOLT, x, y, s));
        S.boltHalo.setAttribute('d', poly(BOLT, x, y, s * 1.04));
        S.boltFacet.setAttribute('d', poly(FACET, x, y, s));
        K.show(S.boltG);
        // electric arcs around the bolt, re-crackling every 2 frames
        const fr = Math.floor(Math.round(t * FPS) / 2);
        S.arcEls.forEach((el, k) => {
          const a0 = hash(fr * 7 + k, 81) * Math.PI * 2;
          let d = '';
          let px = x + Math.cos(a0) * 170 * s, py = y + Math.sin(a0) * 250 * s;
          d += `M${px.toFixed(1)} ${py.toFixed(1)}`;
          for (let m = 0; m < 4; m++) {
            px += Math.cos(a0) * 26 + (hash(fr * 13 + k * 5 + m, 82) - 0.5) * 40;
            py += Math.sin(a0) * 26 + (hash(fr * 17 + k * 3 + m, 83) - 0.5) * 40;
            d += ` L${px.toFixed(1)} ${py.toFixed(1)}`;
          }
          el.setAttribute('d', hash(fr + k * 31, 84) < 0.7 ? d : '');
        });
        K.show(S.arcs.parentNode);
        S.arcs.style.opacity = (q * (1 - gone)).toFixed(3);
        S.boltPose = { x, y, s: 0.85 };
      }
    },
  });

  // ------------------------------------------------------------------ S7 exploded view
  const S7 = {};
  K.scene({
    id: 'S7',
    pre: 0.1, post: 0.2,
    setup() {
      const ws = K.$('ws');
      S7.segG = K.glowGroup(K.reg(K.el('g', {}, ws)), 5);
      S7.lines = [...ST.COLS.map((_, i) => ['col', i]), ...ST.ROWS.map((_, j) => ['row', j])];
      S7.segs = S7.lines.map(() => K.el('path', { fill: 'none', 'stroke-linecap': 'round' }, S7.segG));
      S7.starts = M.stagger(S7.lines.length, { start: 15.6, each: 0.045, jitter: 0.3, seed: 12 });
      S7.T = { glass: K.w('S7', 'glass'), grid: K.w('S7', 'grid'), elec: K.w('S7', 'electric') };
      const lb = (txt, at, layer, dy) => {
        const L = K.label(txt, at, 18.7, { anchor: 'left', size: 54, color: layer === 'grid' ? '#3DDCFF' : '#F5F7FA', pill: true });
        L.follow = (ft) => {
          const vw = K.view(ft), h = ST.heights(vw.explode);
          const z = layer === 'glass' ? h.glass + 40 : layer === 'grid' ? h.grid : h.disp;
          const q = ST.proj(vw, -ST.U, -ST.V, z);
          return [Math.max(146, q[0] - 20), q[1] + dy];
        };
      };
      lb('GLASS', S7.T.glass, 'glass', -10);
      lb('ELECTRODES', S7.T.grid, 'grid', -10);
      lb('DISPLAY', 17.1, 'disp', 40);
      K.keyword('ELECTRIC FIELDS', S7.T.elec, 18.72, { size: 112 });
      [
        { name: 'whoosh_in', at: 15.55, gain: -12, pitch: 2 },
        ...S7.starts.map((s, i) => ({ name: 'zap_small', at: s + 0.4, gain: -19, vary: 0.8, pitch: i * 0.3, pan: (i % 5 - 2) / 6 })),
        { name: 'pop', at: S7.T.glass, gain: -14, vary: 0.4 },
        { name: 'pop', at: S7.T.grid, gain: -13, vary: 0.4, pitch: 2 },
        { name: 'pop', at: 17.1, gain: -14, vary: 0.4, pitch: -2 },
        { name: 'electric_rise', at: S7.T.elec - 0.1, gain: -16 },
        { name: 'hum', at: S7.T.elec, gain: -17, dur: 1.4, fade: 0.5 },
      ].forEach(K.cue);
    },
    state(t) { return { cam: {}, bg: { flow: 0.35 } }; },
    draw(t, ft, env) {
      const vw = K.view(t);
      const grown = (kind, idx) => {
        const k = S7.lines.findIndex(([a, b]) => a === kind && b === idx);
        return clamp((t - S7.starts[k] - 0.42) / 0.01);           // line exists once its segment landed
      };
      const loopOn = (i, j) => K.EASE_OUT(clamp((t - S7.T.elec - (Math.abs(i - 2) + Math.abs(j - 4.5)) * 0.045) / 0.4));
      if (env.own === 'S7') ST.draw(t, vw, { gridP: grown, loopOn, loopH: 60 });
      // the bolt outline flies apart into the 15 electrode lines
      const bp = S.boltPose || { x: SAFE.cx, y: 700, s: 1.15 };
      const h = ST.heights(vw.explode);
      S7.lines.forEach(([kind, idx], k) => {
        const p = clamp((t - S7.starts[k]) / 0.42);
        const el = S7.segs[k];
        if (p <= 0 || p >= 1) { el.setAttribute('d', ''); return; }
        const e = K.EASE_OUT(p);
        const a0 = perim(k / S7.lines.length), a1 = perim((k + 1) / S7.lines.length);
        const A = [bp.x + a0[0] * bp.s, bp.y + a0[1] * bp.s], B = [bp.x + a1[0] * bp.s, bp.y + a1[1] * bp.s];
        const T0 = kind === 'col' ? ST.proj(vw, ST.COLS[idx], -ST.V + 14, h.grid) : ST.proj(vw, -ST.U + 14, ST.ROWS[idx], h.grid);
        const T1 = kind === 'col' ? ST.proj(vw, ST.COLS[idx], ST.V - 14, h.grid) : ST.proj(vw, ST.U - 14, ST.ROWS[idx], h.grid);
        const P0 = [lerp(A[0], T0[0], e), lerp(A[1], T0[1], e)], P1 = [lerp(B[0], T1[0], e), lerp(B[1], T1[1], e)];
        el.setAttribute('d', `M${P0[0].toFixed(1)} ${P0[1].toFixed(1)} L${P1[0].toFixed(1)} ${P1[1].toFixed(1)}`);
        el.setAttribute('stroke', mix('#FFD60A', '#3DDCFF', e));
        el.setAttribute('stroke-width', lerp(12, 7 * T0[3], e).toFixed(2));
      });
      K.show(S7.segG.parentNode);
    },
  });

  // ------------------------------------------------------------------ S8 finger pulls the charge
  const S8 = {};
  const TI = 2, TJ = 4;                                         // the crossing under the finger
  K.TARGET = [TI, TJ];
  K.scene({
    id: 'S8',
    pre: 0, post: 0.4,
    setup() {
      const ws = K.$('ws');
      S8.hand = K.makeHand(ws, 'hand8');
      S8.cross = K.makeCross(ws);
      K.CROSS_HAND = S8.hand;
      S8.T = {
        salt: K.w('S8', 'salty'), water: K.w('S8', 'water'), cond: K.snap(K.w('S8', 'conducts')),
        charge: 22.6, tap: K.snap(K.w('S8', 'tap')),
      };
      const tag = (txt, at, dy, color) => {
        const L = K.label(txt, at, 21.5, { anchor: 'right', size: 56, color, pill: true });
        L.follow = (ft) => { const f = S8.tip(ft); return [f[0] - 92, f[1] + dy]; };
      };
      tag('SALT', S8.T.salt, -300, '#F5F7FA');
      tag('WATER', S8.T.water, -190, '#3DDCFF');
      K.keyword('CONDUCTS', S8.T.cond, 24.1);
      const coord = K.label('X 312 · Y 845', S8.T.tap, 24.86, { size: 54, color: '#F5F7FA', pill: true });
      coord.follow = (ft) => { const q = ST.crossing(K.view(ft), TI, TJ); return [q[0], q[1] + 118]; };
      [
        { name: 'whoosh_in', end: 19.9, gain: -13, pitch: -2 },
        { name: 'pop', at: S8.T.salt, gain: -11, vary: 0.5 },
        { name: 'pop', at: S8.T.water, gain: -11, vary: 0.5, pitch: 3 },
        { name: 'tap', at: S8.T.cond, gain: -6 },
        { name: 'zap_small', at: S8.T.cond + 0.02, gain: -9 },
        { name: 'electric_rise', at: S8.T.charge - 0.1, gain: -15 },
        ...Array.from({ length: 9 }, (_, i) => ({ name: 'blip', at: 22.7 + i * 0.2, gain: -20, vary: 0.8, pitch: 6 + i * 0.4 })),
        { name: 'lock', at: S8.T.tap, gain: -6 },
      ].forEach(K.cue);
    },
    state(t) { return { cam: {}, bg: { flow: 0.35 } }; },
    draw(t, ft, env) {
      const T = S8.T;
      const vw = K.view(t);
      const fz = S8.tipZ(t);
      const F = [ST.COLS[TI], ST.ROWS[TJ], fz];
      const near = (L) => (L.i === TI && L.j === TJ ? 1 : Math.abs(L.i - TI) + Math.abs(L.j - TJ) === 1 ? 0.5 : 0);
      const bendW = K.EASE_OUT(clamp((t - T.cond) / 0.4));
      const bend = (L) => ({ w: near(L) * bendW, F });
      const chP = K.win(t, T.charge, 24.7, 0.3, 0.3);
      const bent = ST.loops.filter((L) => near(L) > 0);
      if (env.own === 'S8') ST.draw(t, vw, {
        loopOn: () => 1, loopH: 56, bend,
        dimNode: { i: TI, j: TJ, a: 0.85 * K.EASE_OUT(clamp((t - T.charge) / 1.2)) },
        charges: chP > 0.001 ? { t: t - T.charge, p: chP, loops: bent } : null,
        o: 1,
      });
      // the hand (pointing down), fingertip at F
      const tip = ST.proj(vw, F[0], F[1], F[2]);
      const ex = K.EASE_IN(clamp((t - 24.72) / 0.36));
      K.drawHand(S8.hand, { x: tip[0], y: tip[1] - 1300 * ex, s: 0.74, flip: true });
      K.drawCross(S8.cross, t, T.tap, { x: ST.crossing(vw, TI, TJ)[0], y: ST.crossing(vw, TI, TJ)[1], out: 24.86, s: 0.9 });
    },
  });
  // fingertip height above the plane: descends, hovers, anticipation up, touches on "conducts"
  S8.tipZ = (t) => {
    const vw = K.view(t), top = ST.glassTop(vw.explode);
    const T = S8.T || { cond: 21.7 };
    let z = lerp(top + 1100, top + 120, K.EASE_OUT(clamp((t - 19.05) / 0.85)));
    z += wiggle(t, { freq: 0.5, amp: 6, seed: 8 });
    if (t > T.cond - 0.3) z = lerp(top + 120, top + 132, SIO(clamp((t - (T.cond - 0.3)) / 0.15)));
    if (t > T.cond - 0.15) z = lerp(top + 132, top + 3, ease.accel(clamp((t - (T.cond - 0.15)) / 0.15)));
    return z;
  };
  S8.tip = (ft) => ST.proj(K.view(ft), ST.COLS[TI], ST.ROWS[TJ], S8.tipZ(ft));
})();
