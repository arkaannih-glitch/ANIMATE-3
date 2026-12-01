// S1 — Hook. "Stop charging your phone to 100%."
// Battery charges (62% -> 100%) with its percentage inside; STOP slams on "Stop",
// CHARGING TO on "charging", 100% on "one hundred", then the number launches out and lands
// big. In the gap the camera dives into the battery body (wow 1) -> S2 interior.
(function () {
  const { ease, spring, bump, springs, clamp, lerp, prog, track, wiggle, hash, rand, stagger, mix, set, SAFE, FPS } = M;
  const S = {};
  const HOME = { x: SAFE.cx, y: 540, s: 0.8 };       // loop: S8 ends exactly here
  const LAY = { stopY: 965, ctY: 1150, pctY: 1325 };   // content centre ~y 850 (CLAUDE.md)

  B.scene({
    id: 'S1',
    pre: 0, post: 0,                // everything of S1 ends at the dive cut
    setup() {
      S.T = {
        impact: 5 / FPS,                                  // STOP lands on "Stop" (~0.10 s + attack)
        ct: B.w('S1', 'charging'),
        full: Math.round(B.w('S1', '100%') * FPS) / FPS,  // "one hundred"
        launch: 2.05,
        land: 72 / FPS,                                    // "-cent"
        dive: 2.92,
        cut: this.to,                                      // gap midpoint = S2 start
      };
      const T = S.T;
      S.level = (t) => track(t, [[0, 0.62], [T.full, 1, M.bezier(0.42, 0, 0.88, 0.62)]]);
      S.ctTimes = stagger(10, { start: T.ct, each: 0.034, jitter: 0.35, seed: 4 });

      const front = B.$('front');
      S.stop = B.reg(B.el('div', { class: 'item line t-hero', style: 'font-size:330px;color:var(--yellow);text-shadow:0 12px 0 rgba(4,6,12,.55)' }, front, 'STOP'));
      S.ct = B.reg(B.el('div', { class: 'item line t-head', style: 'font-size:112px;color:var(--text);text-shadow:0 7px 0 rgba(4,6,12,.5)' }, front, 'CHARGING TO'));
      M.fitText(S.stop, 820, 308);   // 308: the slam-settled STOP stays inside x 140..940
      M.fitText(S.ct, 820, 112);
      S.stopChars = M.splitChars(S.stop);
      S.ctChars = M.splitChars(S.ct);
      // sparks + arcs (fx layer, world coords)
      const fx = B.$('fxsvg');
      S.sparks = Array.from({ length: 26 }, () => B.reg(B.el('path', { fill: 'none', 'stroke-linecap': 'round' }, fx)));
      S.arcs = Array.from({ length: 3 }, () => B.reg(B.el('path', { fill: 'none', stroke: '#3DDCFF', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, fx)));

      B.impacts.push(
        { at: T.impact, strength: 1, x: SAFE.cx, y: LAY.stopY, shake: 22, shakeFrames: 4, punch: 0.05, rot: 0.7 },
        { at: T.full, strength: 0.4, x: HOME.x, y: HOME.y, shake: 6, shakeFrames: 3, punch: 0.012, aberration: false },
        { at: T.land, strength: 0.35, x: SAFE.cx, y: LAY.pctY, shake: 8, shakeFrames: 3, punch: 0.02, aberration: false },
        { at: Math.round(T.cut * FPS) / FPS, strength: 0.45, x: SAFE.cx, y: 800, punch: 0, aberration: false },
      );
      B.blur.push(
        { from: 0, to: T.impact + 0.1, sub: 24, shutter: 0.75 },
        { from: T.dive - 0.02, to: T.cut + 0.12, sub: 18, shutter: 0.6 },
      );
      // SFX: the first second already grabs (charge layers), slam layered, letters, zap, landing, dive
      [
        { name: 'electric_rise', at: 0, gain: 0 },
        { name: 'charge_up', at: 0, gain: 1 },
        { name: 'whoosh_slam', end: T.impact, gain: -2 },
        { name: 'impact_click', at: T.impact, gain: 0 },
        { name: 'impact_body', at: T.impact, gain: 0 },
        { name: 'impact_tail', at: T.impact, gain: -6 },
        { name: 'sub_drop', at: T.impact, gain: -2 },
        ...S.ctTimes.map((t, i) => ({ name: 'whoosh_tiny', at: t, gain: -15, vary: 0.8, pitch: i * 0.25, pan: (i - 4.5) / 12 })),
        { name: 'riser', end: T.full, gain: -3 },
        { name: 'zap', at: T.full, gain: -1 },
        { name: 'blip', at: T.full, gain: -9, pitch: 12 },
        { name: 'whoosh_in', end: T.land, gain: -9 },
        { name: 'impact_click', at: T.land, gain: -7 },
        { name: 'impact_body', at: T.land, gain: -11 },
        { name: 'pop_big', at: T.land, gain: -6 },
        { name: 'whoosh_slam', end: T.cut - 0.04, gain: -5, pitch: 3 },   // stops just before the cut...
        { name: 'impact_click', at: T.cut, gain: -2 },        // ...then a clear arrival inside the battery
        { name: 'impact_body', at: T.cut, gain: -10, pitch: 3 },
        { name: 'pop', at: T.cut, gain: -9, pitch: -5 },
      ].forEach(B.cue);
    },

    // camera / background / battery for the time this scene owns
    state(t) {
      const T = S.T;
      // dive: zoom into the battery body; its outline becomes S2's container (centre 510,800)
      const k = ease.accel(prog(t, T.dive, T.cut - T.dive));
      const zPre = track(t, [[0, 1.04], [T.full, 1.08, ease.smoothInOut], [T.dive, 1.06, ease.gentle]]);
      const zEnd = B.cell.HOST.s / HOME.s;                 // battery body becomes S2's box exactly
      const z = lerp(zPre, zEnd, k);
      const F = [SAFE.cx, SAFE.cy], P = [HOME.x, HOME.y];
      const preScr = [F[0] + zPre * (P[0] - F[0]), F[1] + zPre * (P[1] - F[1])];
      const tgt = [lerp(preScr[0], SAFE.cx, k), lerp(preScr[1], 800, k)];
      const cam = { zoom: z, x: tgt[0] - F[0] - z * (P[0] - F[0]), y: tgt[1] - F[1] - z * (P[1] - F[1]) };

      const L = S.level(t);
      const heat = ease.snappyOut(prog(t, T.full, 0.12));
      const tension = clamp((t - 1.6) / 0.3) * (1 - prog(t, T.full + 0.05, 0.1));
      const beat = (t > T.land ? 0.05 * Math.sin((t - T.land) * 2 * Math.PI * 1.6) : 0);
      const bat = {
        cx: HOME.x + tension * 3 * Math.sin(t * 2 * Math.PI * 23),
        cy: HOME.y,
        s: HOME.s * (1 + 0.04 * bump(t - T.impact, { stiffness: 300, damping: 12 }) - 0.05 * bump(t - T.launch, { stiffness: 300, damping: 14 }) + 0.02 * beat),
        r: tension * 0.8 * Math.sin(t * 2 * Math.PI * 17),
        level: lerp(L, 0, ease.smoothInOut(k)),                 // drains while we dive in
        fill: B.ramp(L), line: mix('#F5F7FA', '#FF4D4D', heat),
        wave: 5 + 8 * clamp((L - 0.85) * 6) + 6 * bump(t - T.full, { stiffness: 160, damping: 7 }),
        ticks: 1 - k, strokePx: 13, capOut: 0,
      };
      const rays = t < T.impact ? 0 : (1 - Math.exp(-(t - T.impact) / 0.03)) * Math.exp(-(t - T.impact) / 1.1);
      const bg = {
        mood: track(t, [[0, 0.15], [T.impact, 0.6, ease.snappyOut], [T.full, 1, ease.smoothInOut]]),
        flow: track(t, [[0, 1], [T.full, 1], [T.full + 0.15, 0, ease.snappyOut]]),
        beat: 0, rays, raysAt: [SAFE.cx, LAY.stopY],
      };
      return { cam, bat, bg };
    },

    draw(t, ft, env) {
      const T = S.T;
      // --- STOP: slams from the camera, letters land half a frame apart
      const lastLand = T.impact + 1.5 / FPS;
      S.stopChars.forEach((el, i) => {
        const land = T.impact + i * 0.5 / FPS;
        const start = land - 0.13 - rand(i, 31, 0, 0.02);
        const p = clamp((t - start) / (land - start));
        if (t < land) {
          const e = ease.slam(p);
          set(el, { s: lerp(3.4, 1, e), y: lerp(90 + i * 14, 0, e), x: lerp((i - 1.5) * 70, 0, e), r: lerp((i - 1.5) * 7, 0, e), o: clamp(p * 5) });
          return;
        }
        const dt = t - land;
        const sq = bump(dt, { stiffness: 520, damping: 15 });
        const live = clamp((t - lastLand - 0.3) / 0.4);
        set(el, {
          sx: 1 + 0.08 * sq, sy: 1 - 0.13 * sq,
          y: 16 * sq + live * wiggle(t, { freq: 0.6, amp: 3, seed: 40 + i }),
          r: -0.8 * (i - 1.5) * bump(dt, { stiffness: 260, damping: 12 }),   // straight while held (no idle tilt)
          o: 1,
        });
      });
      B.place(S.stop, SAFE.cx, LAY.stopY);

      // --- CHARGING TO on "charging"
      S.ctChars.forEach((el, i) => {
        const st = S.ctTimes[i];
        if (t < st) { set(el, { o: 0 }); return; }
        const q = spring(t - st, { stiffness: 300, damping: 17, velocity: 2 });
        const dir = hash(i, 61) < 0.5 ? -1 : 1;
        set(el, { y: (1 - q) * 90, r: (1 - spring(t - st, { stiffness: 240, damping: 14 })) * 14 * dir, s: lerp(0.6, 1, q), o: clamp((t - st) * 14) });
      });
      B.place(S.ct, SAFE.cx, LAY.ctY, { y: wiggle(t, { freq: 0.35, amp: 2.5, seed: 9 }) });

      // --- the percentage: battery display -> launches -> lands as the headline (sharp, ft only)
      if (ft < T.cut) {
        const b = env.batF;
        const n = Math.round(S.level(ft) * 100);
        const [ix, iy] = B.batToWorld(b, 200, 362);
        const sIn = (0.78 * 300 * b.s) / (2.19 * 250);
        let x, y, s, sx = 1, sy = 1, r = 0, col;
        if (ft < T.launch) {
          const ant = track(ft, [[T.launch - 0.1, 0], [T.launch, 1, ease.smoothInOut]]);
          x = ix; y = iy + 10 * ant; s = sIn; sy = 1 - 0.12 * ant; sx = 1 + 0.06 * ant;
          col = '#FFFFFF';
        } else {
          const p = clamp((ft - T.launch) / (T.land - T.launch));
          const e = ease.slam(p);
          x = lerp(ix, SAFE.cx, e);
          y = lerp(iy, LAY.pctY, e) - 90 * Math.sin(Math.PI * clamp(p * 1.7));
          s = lerp(sIn, 1, ease.accel(p));
          r = Math.sin(Math.PI * p) * -5;
          // solid white until it has left the red battery, turns red only as it lands as the headline
          col = mix('#FFFFFF', '#FF4D4D', ease.smoothInOut(clamp((p - 0.6) / 0.4)));
          const dt = ft - T.land;
          if (dt >= 0) {
            const sq = bump(dt, { stiffness: 520, damping: 15 });
            sx = 1 + 0.07 * sq; sy = 1 - 0.11 * sq; y += 12 * sq;
            s *= 1 + 0.05 * Math.max(0, Math.sin(dt * 2 * Math.PI * 1.6)) * clamp(dt * 4);
          }
        }
        B.hudSet('s1pct', { text: `${n}%`, x, y, size: 250, color: col, s, sx, sy, r, shadow: 'strong' });
      }

      // --- sparks + electric arcs at full
      const b = env.bat;
      S.sparks.forEach((el, i) => {
        const life = rand(i, 11, 0.32, 0.6);
        const p = (t - T.full - rand(i, 13, 0, 0.05)) / life;
        if (p <= 0 || p >= 1) return;
        const a = -Math.PI / 2 + (rand(i, 17) - 0.5) * Math.PI * 1.7;
        const ox = b.cx + Math.cos(a) * 190 * b.s, oy = b.cy + Math.sin(a) * 300 * b.s;
        const dist = 1.2 * rand(i, 19, 70, 230) * ease.snappyOut(p);
        const hx = ox + Math.cos(a) * dist, hy = oy + Math.sin(a) * dist + 160 * p * p;
        const len = 1.2 * rand(i, 23, 26, 52) * (1 - p) ** 0.7;
        el.setAttribute('d', `M${hx.toFixed(1)} ${hy.toFixed(1)} L${(hx - Math.cos(a) * len).toFixed(1)} ${(hy - Math.sin(a) * len + 8 * p).toFixed(1)}`);
        el.setAttribute('stroke', hash(i, 1) < 0.7 ? '#FFD60A' : '#F5F7FA');
        el.setAttribute('stroke-width', (1.2 * (11 * (1 - p) + 2)).toFixed(2));
        B.show(el);
      });
      const f = Math.round(t * FPS);
      S.arcs.forEach((el, j) => {
        const dt = t - T.full;
        if (dt < 0 || dt > 0.3) return;
        const on = 1 - dt / 0.3;
        const a0 = -Math.PI / 2 + (hash(f * 3 + j, 71) - 0.5) * 2.6, a1 = a0 + (hash(f * 3 + j, 72) - 0.5) * 1.6;
        const R = (a) => [b.cx + Math.cos(a) * 205 * b.s, b.cy + Math.sin(a) * 315 * b.s];
        const [x0, y0] = R(a0), [x1, y1] = R(a1);
        let d = `M${x0.toFixed(1)} ${y0.toFixed(1)}`;
        for (let s = 1; s <= 5; s++) {
          const u = s / 6;
          d += ` L${(lerp(x0, x1, u) + (hash(f * 7 + s, 80 + j) - 0.5) * 46 * b.s).toFixed(1)} ${(lerp(y0, y1, u) + (hash(f * 7 + s, 90 + j) - 0.5) * 46 * b.s).toFixed(1)}`;
        }
        el.setAttribute('d', `${d} L${x1.toFixed(1)} ${y1.toFixed(1)}`);
        el.setAttribute('stroke-width', (3 + 5 * on).toFixed(1));
        B.show(el);
      });
    },
  });
})();
