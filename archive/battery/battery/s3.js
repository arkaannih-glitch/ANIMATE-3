// S3 — Stress & heat. "But at 100%, they're packed in so tight that the battery is under
// constant stress. Add heat, like charging overnight under your pillow, and it wears out even faster."
// A (macro): more ions squeeze into the anode, "100%" stamp, sheets bow, jitter.
// B (wide): fast pull-out; the battery is red, *slightly* swollen (stress metaphor, kept subtle),
//           EKG + heartbeat.
// C: thermometer + heat, night (moon, stars), pillow drops on it; then it dims and a capacity
//    bar shrinks (no cracks: claims stay factual). Whip pan out.
(function () {
  const { ease, spring, bump, springs, clamp, lerp, prog, track, wiggle, hash, rand, mix, SAFE, FPS } = M;
  const C = B.cell;
  const S = {};
  const POS = { x: SAFE.cx, y: 860, s: 0.98 };
  const LEFT = SAFE.cx - 100;                                   // battery x while the heat props are on the right

  B.scene({
    id: 'S3',
    pre: 0, post: 0.25,
    setup() {
      const T = (S.T = {
        start: B.seg.S3.start,
        stamp: B.w('S3', '100%'),
        packed: B.w('S3', 'packed'),
        tight: Math.round(B.w('S3', 'tight') * FPS) / FPS,
        pull: 12.62,
        stress: Math.round(B.w('S3', 'stress') * FPS) / FPS,
        heat: B.sub('S3', 0),
        night: B.w('S3', 'overnight'),
        pillow: Math.round(B.w('S3', 'pillow') * FPS) / FPS,
        off: B.sub('S3', 1),
        wears: B.w('S3', 'wears'),
        out: B.w('S3', 'out'),
        faster: B.w('S3', 'faster'),
        whip: B.seg.S3.end,
      });
      T.beats = [13.12, 13.36, 13.72, 13.96, T.stress, T.stress + 0.22, 14.98, 15.2];
      C.T.jitter = (t) => track(t, [[T.start + 0.3, 0], [T.packed, 1, ease.smoothInOut], [T.tight, 1.5, ease.accel], [T.pull + 0.3, 0, ease.smoothInOut]]);

      const fx = B.$('fxsvg');
      const front = B.$('front');
      // the stamp sits on busy ions: give it a dark plate so it reads instantly
      Object.assign(B.hud('s3stamp').style, { background: 'rgba(11,15,26,.82)', padding: '6px 34px 14px', borderRadius: '28px', border: '6px solid #FF4D4D' });
      // pressure lines around the anode (world coords, drawn in macro view)
      S.press = Array.from({ length: 12 }, () => B.reg(B.el('path', { fill: 'none', stroke: '#FF4D4D', 'stroke-linecap': 'round' }, fx)));
      // EKG
      S.ekgSvg = B.reg(B.el('svg', { class: 'fxsvg', viewBox: '0 0 1080 1920' }, front));
      // faint full-width baseline (drawn on first) so the monitor reads as a full strip under the battery
      S.ekgBase = B.el('path', { fill: 'none', stroke: 'rgba(255,77,77,.28)', 'stroke-width': 12, 'stroke-linecap': 'round' }, S.ekgSvg);
      S.ekg = B.el('path', { fill: 'none', stroke: '#FF4D4D', 'stroke-width': 40, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, S.ekgSvg);
      S.ekgHead = B.el('circle', { r: 30, fill: '#FF4D4D' }, S.ekgSvg);
      S.ekgCore = B.el('circle', { r: 12, fill: '#F5F7FA' }, S.ekgSvg);
      // EKG trace: x follows time (eased), one complex per beat, big one on "stress".
      // Starts once the pull-out has settled and stays inside the safe zone (x 130..890).
      const x0 = SAFE.left, x1 = SAFE.right, base = 1345, t0 = (S.ekgT0 = T.pull + 0.5), t1 = (S.ekgT1 = 15.35);
      S.ekgBase.setAttribute('d', `M${x0} ${base} H${x1}`);
      S.ekgX = (t) => lerp(x0, x1, M.ease.gentle(clamp((t - t0) / (t1 - t0))));
      const pts = [];
      for (let k = 0; k <= 700; k++) {
        const t = t0 + ((t1 - t0) * k) / 700;
        let y = base;
        T.beats.forEach((b, i) => {
          const d = (t - b) / 0.045;
          const big = Math.abs(b - T.stress) < 1e-3 ? 1.2 : i % 2 ? 0.6 : 1;
          y += big * (-128 * Math.exp(-d * d) + 44 * Math.exp(-Math.pow(d - 1.6, 2)) - 18 * Math.exp(-Math.pow((t - b + 0.12) / 0.05, 2)));
        });
        pts.push(`${S.ekgX(t).toFixed(1)} ${y.toFixed(1)}`);
      }
      S.ekg.setAttribute('d', `M${pts.join(' L')}`);
      S.ekgLen = S.ekg.getTotalLength();
      S.ekgLUT = Array.from({ length: 401 }, (_, i) => { const L = (S.ekgLen * i) / 400; return [S.ekg.getPointAtLength(L).x, L]; });
      // thermometer (line-art, two-tone)
      S.thermo = B.reg(B.el('svg', { class: 'item', viewBox: '0 0 160 520', style: 'width:160px;height:520px;overflow:visible' }, front));
      B.el('rect', { x: 45, y: 20, width: 70, height: 380, rx: 35, fill: '#121A2E', stroke: '#F5F7FA', 'stroke-width': 14 }, S.thermo);
      S.merc = B.el('rect', { x: 63, y: 380, width: 34, height: 40, rx: 17, fill: '#FF4D4D' }, S.thermo);
      B.el('circle', { cx: 80, cy: 440, r: 56, fill: '#FF4D4D', stroke: '#F5F7FA', 'stroke-width': 14 }, S.thermo);
      for (let i = 0; i < 5; i++) B.el('path', { d: `M125 ${90 + i * 60} H150`, stroke: '#F5F7FA', 'stroke-width': 8, 'stroke-linecap': 'round' }, S.thermo);
      B.el('path', { d: 'M62 360 V70', stroke: 'rgba(255,255,255,.22)', 'stroke-width': 8, 'stroke-linecap': 'round' }, S.thermo);
      // heat shimmer
      S.heat = Array.from({ length: 3 }, () => B.reg(B.el('path', { fill: 'none', stroke: '#FF4D4D', 'stroke-width': 9, 'stroke-linecap': 'round' }, fx)));
      // moon (crescent line-art)
      const grp = B.group('S3').front;                // rides out with the whip pan
      S.moon = B.reg(B.el('svg', { class: 'item', viewBox: '0 0 200 200', style: 'width:200px;height:200px;overflow:visible' }, grp));
      B.el('path', { d: 'M128 34 A72 72 0 1 0 166 142 A58 58 0 1 1 128 34 Z', fill: '#1B2547', stroke: '#F5F7FA', 'stroke-width': 12, 'stroke-linejoin': 'round' }, S.moon);
      // pillow: puffy body, four "ear" corners, edges pulled in between them, a seam just
      // inside the edge, creases running in from the corners, light bluish-white cloth
      S.pillow = B.reg(B.el('svg', { class: 'item', viewBox: '0 0 540 320', style: 'width:540px;height:320px;overflow:visible' }, front));
      const PIL = 'M44 44 C150 6 390 6 496 44 C534 120 534 200 496 276 C390 314 150 314 44 276 C6 200 6 120 44 44 Z';
      B.el('path', { d: PIL, fill: '#0B0F1A', opacity: 0.55, transform: 'translate(0 14)' }, S.pillow);        // hard drop shadow
      B.el('path', { d: PIL, fill: '#DCE7F7', stroke: '#F5F7FA', 'stroke-width': 16, 'stroke-linejoin': 'round' }, S.pillow);
      // inner shadow along the lower half (gives it volume)
      B.el('path', { d: 'M80 262 C170 290 370 290 460 262 C486 214 492 180 490 160 C420 236 120 236 50 160 C48 180 54 214 80 262 Z', fill: '#A9BEDD' }, S.pillow);
      // highlight on the upper puff
      B.el('path', { d: 'M130 72 C210 50 330 50 410 72', fill: 'none', stroke: '#FFFFFF', 'stroke-width': 14, 'stroke-linecap': 'round', opacity: 0.9 }, S.pillow);
      // seam (dashed, inset)
      B.el('path', { d: 'M70 66 C160 36 380 36 470 66 C500 128 500 192 470 254 C380 284 160 284 70 254 C40 192 40 128 70 66 Z', fill: 'none', stroke: '#6F86AE', 'stroke-width': 6, 'stroke-dasharray': '14 12', 'stroke-linecap': 'round' }, S.pillow);
      // creases from the corners + a dimple in the middle
      for (const d of ['M62 60 C96 84 116 96 146 106', 'M478 60 C444 84 424 96 394 106', 'M62 260 C96 236 116 224 146 214', 'M478 260 C444 236 424 224 394 214', 'M244 164 C260 154 280 154 296 166'])
        B.el('path', { d, fill: 'none', stroke: '#7E95BC', 'stroke-width': 7, 'stroke-linecap': 'round' }, S.pillow);
      // keyword type for act B + heartbeat pulse rings
      S.kwConst = B.reg(B.el('div', { class: 'item t-label label', style: 'font-size:54px;color:#F5F7FA' }, front, 'CONSTANT'));
      S.kwStress = B.reg(B.el('div', { class: 'item t-hero', style: 'font-size:190px;color:var(--yellow);text-shadow:0 10px 0 rgba(4,6,12,.55)' }, front, 'STRESS'));
      S.rings = Array.from({ length: 8 }, () => B.reg(B.el('rect', { fill: 'none', stroke: '#FF4D4D' }, fx)));
      // capacity bar
      S.capLbl = B.reg(B.el('div', { class: 'item t-label label', style: 'font-size:52px;color:#F5F7FA' }, grp, 'CAPACITY'));
      S.capBar = B.reg(B.el('svg', { class: 'item', viewBox: '0 0 760 60', style: 'width:760px;height:60px;overflow:visible' }, grp));
      B.el('rect', { x: 4, y: 8, width: 752, height: 44, rx: 22, fill: 'none', stroke: 'rgba(245,247,250,.35)', 'stroke-width': 6 }, S.capBar);
      S.capFill = B.el('rect', { x: 14, y: 18, width: 732, height: 24, rx: 12, fill: '#F5F7FA' }, S.capBar);

      B.impacts.push(
        { at: T.tight, strength: 0.25, x: C.HOST.cx + 75 * C.HOST.s, y: 800, shake: 5, shakeFrames: 2, punch: 0.01, flash: false, aberration: false },
        { at: T.stress, strength: 0.3, x: POS.x, y: POS.y, shake: 6, shakeFrames: 3, punch: 0.015, aberration: false },
        { at: T.pillow, strength: 0.3, x: LEFT, y: 520, shake: 9, shakeFrames: 3, punch: 0.015, flash: false, aberration: false },
      );
      B.blur.push(
        { from: T.pull - 0.02, to: T.pull + 0.5, sub: 12, shutter: 0.5 },
        { from: T.pillow - 0.3, to: T.pillow + 0.05, sub: 12, shutter: 0.5 },
        { from: B.whipSpan()[0] - 0.04, to: B.whipSpan()[1] + 0.04, sub: 24, shutter: 0.75 },
      );
      [
        ...C.T.dep2.filter((_, i) => i % 3 === 0).map((t) => ({ name: 'tick', at: t + 0.55, gain: -16, vary: 0.8, pan: 0.25 })),
        { name: 'impact_click', at: T.stamp, gain: -8 },
        { name: 'pop_big', at: T.stamp, gain: -8 },
        { name: 'electric_rise', at: T.packed - 0.2, gain: -11, dur: 1.4, fade: 0.3 },
        { name: 'zap_small', at: T.packed + 0.2, gain: -16, pitch: -3 },
        { name: 'impact_body', at: T.tight, gain: -12 },
        { name: 'tick', at: T.tight, gain: -12 },
        { name: 'whoosh_out', at: T.pull, gain: -7 },
        ...T.beats.map((b, i) => ({ name: 'beat', at: b, gain: Math.abs(b - T.stress) < 1e-3 ? -2 : i % 2 ? -11 : -7 })),
        { name: 'zap_small', at: T.stress, gain: -10 },
        { name: 'whoosh_in', end: T.heat + 0.25, gain: -10 },
        { name: 'electric_rise', at: T.heat, gain: -11, dur: 1.6, fade: 0.4, pitch: -4 },
        { name: 'hum', at: T.night - 0.1, gain: -15, dur: 1.5, fade: 0.5, pitch: -5 },
        ...[0, 0.18, 0.41].map((d, i) => ({ name: 'blip', at: T.night + 0.2 + d, gain: -19, pitch: 12 + i * 2, vary: 0.4 })),
        { name: 'whoosh_in', end: T.pillow, gain: -8, pitch: -4 },
        { name: 'impact_body', at: T.pillow, gain: -6, pitch: -3 },
        { name: 'pop', at: T.pillow, gain: -10, pitch: -7 },
        { name: 'whoosh_out', at: T.off, gain: -10 },
        { name: 'zap_small', at: T.wears, gain: -12, pitch: -6 },
        ...[0, 0.25, 0.48].map((d, i) => ({ name: 'blip', at: T.out + d, gain: -12, pitch: -2 - 3 * i })),
        { name: 'whoosh_in', at: B.whipSpan()[0] - 0.02, gain: -6, pitch: 2, pan: -0.3 },
        { name: 'whoosh_slam', end: B.whipSpan()[1] - 0.04, gain: -5 },
      ].forEach(B.cue);
    },

    state(t) {
      const T = S.T;
      const H = C.HOST;
      const F = [SAFE.cx, SAFE.cy];
      // camera: continue S2's push, macro on "packed", fast pull-out, whip at the end
      const anode = [H.cx + (275 - 200) * H.s, H.cy];
      const macro = ease.smoothInOut(prog(t, T.packed - 0.35, 0.7));
      const pull = ease.smoothInOut(prog(t, T.pull, 0.5));
      const zA = lerp(1.3, 2.3, macro);
      const wantA = [lerp(600, 540, macro), lerp(800, 860, macro)];
      const camA = { zoom: zA, x: wantA[0] - F[0] - zA * (anode[0] - F[0]), y: wantA[1] - F[1] - zA * (anode[1] - F[1]) };
      const cam = {
        zoom: lerp(zA, 1, pull),
        x: lerp(camA.x, 0, pull),
        y: lerp(camA.y, 0, pull),
      };
      // battery: inside-view -> whole character
      const beat = B.beat(t, T.beats);
      const swell = 0.022 * clamp(prog(t, T.pull + 0.2, 0.6)) + 0.012 * bump(t - T.stress, { stiffness: 260, damping: 12 });
      const toLeft = spring(t - T.heat, springs.gentle) * (1 - spring(t - T.off - 0.1, springs.gentle));
      const pil = bump(t - T.pillow, { stiffness: 380, damping: 13 });
      const dim = ease.smoothInOut(prog(t, T.wears, 0.6));
      const ws = B.whipSpeed(t);
      const bat = {
        cx: lerp(H.cx, lerp(POS.x, LEFT, toLeft), pull) - 70 * ws,
        cy: lerp(H.cy, POS.y, pull),
        s: lerp(H.s, POS.s, pull) * (1 + 0.03 * beat * clamp(prog(t, T.pull, 0.4))),
        sy: (1 - 0.06 * pil) * (1 - 0.04 * ws), sx: (1 + 0.04 * pil) * (1 + 0.1 * ws),
        level: lerp(0, 1, ease.smoothInOut(prog(t, T.pull + 0.08, 0.35))) - 0.3 * dim,
        fill: '#FF4D4D', line: mix('#F5F7FA', '#FF4D4D', clamp(prog(t, T.pull, 0.3))),
        interior: 1 - clamp(prog(t, T.pull + 0.05, 0.3)),
        capOut: 1 - spring(t - T.pull - 0.15, springs.snappy),
        strokePx: 14 - pull,
        bulge: swell, dim: 0.85 * dim, wave: 4 + 6 * pil, ticks: 0,
      };
      const bg = {
        mood: lerp(track(t, [[T.start, 0], [T.packed, 0.5, ease.smoothInOut], [T.pull + 0.3, 1, ease.smoothInOut], [T.wears, 0.85, ease.gentle]]), 0.8, B.whip(t)),
        night: track(t, [[T.night - 0.2, 0], [T.night + 0.4, 1, ease.smoothInOut]]) * (1 - B.whip(t)),   // S4 continues 1 - whip
        beat: beat * clamp(prog(t, T.pull, 0.4)),
      };
      return { cam, bat, bg };
    },

    draw(t, ft, env) {
      const T = S.T;
      B.shiftGroup('S3', -B.WHIP_W * B.whip(t));
      const inside = t < T.pull + 0.4;
      if (inside) {
        const bow = track(t, [[T.packed - 0.2, 0], [T.tight, 1.2, ease.smoothInOut]]);
        C.drawCell(t, { bow, expand: track(t, [[T.start, 0], [T.packed, 0.9, ease.smoothInOut]]), hideIonsLabel: true,
          labelsOut: ease.exit(prog(t, T.stamp - 0.12, 0.15)) });
      }
      // "100%" stamp (screen-anchored, sharp)
      if (ft >= T.stamp && ft < T.pull + 0.25) {
        const [wx, wy] = B.screenToWorld(env.cf, SAFE.cx, 300);
        const k = spring(ft - T.stamp, springs.pop);
        const out = ease.exit(prog(ft, T.pull - 0.05, 0.25));
        B.hudSet('s3stamp', { text: '100%', x: wx, y: wy - 120 * out, size: 150, color: '#FF4D4D', s: lerp(1.7, 1, k) / env.cf.zoom * (1 - out), r: lerp(-14, 0, k), o: clamp((ft - T.stamp) * 20) });
      }
      // pressure lines around the anode while packed
      const pk = clamp(prog(t, T.packed, 0.3)) * (1 - clamp(prog(t, T.pull, 0.2)));
      if (pk > 0.01) {
        const ax = C.HOST.cx + 75 * C.HOST.s, ay = 800;   // anode
        S.press.forEach((el, i) => {
          const a = (i / 12) * Math.PI * 2 + 0.2;
          const ph = ((t - T.packed) * 1.8 + hash(i, 7)) % 1;
          const r0 = 160 + 60 * ease.snappyOut(ph);
          const ex = Math.cos(a), ey = Math.sin(a) * 2.4;
          const n = Math.hypot(ex, ey);
          const x0 = ax + (ex / n) * r0, y0 = ay + (ey / n) * r0 * 2.2;
          el.setAttribute('d', `M${x0.toFixed(1)} ${y0.toFixed(1)} L${(x0 + (ex / n) * 60).toFixed(1)} ${(y0 + (ey / n) * 60).toFixed(1)}`);
          el.setAttribute('stroke-width', '12');
          el.style.opacity = (pk * Math.sin(Math.PI * ph)).toFixed(3);
          B.show(el);
        });
      }
      // EKG (B)
      if (t >= S.ekgT0 && t < T.heat + 0.3) {
        const head = S.ekgX(Math.min(t, S.ekgT1));
        let L = S.ekgLen;
        for (let i = 1; i < S.ekgLUT.length; i++) if (S.ekgLUT[i][0] >= head) { L = S.ekgLUT[i][1]; break; }
        // the trace stays drawn from the left edge up to the head (no short tail)
        S.ekg.setAttribute('stroke-dasharray', `${L.toFixed(1)} ${S.ekgLen * 2}`);
        S.ekg.setAttribute('stroke-dashoffset', '0');
        const bl = ease.snappyOut(prog(t, S.ekgT0, 0.3));
        S.ekgBase.setAttribute('stroke-dasharray', `${(840 * bl).toFixed(1)} 2000`);
        const pt = S.ekg.getPointAtLength(L);
        const hb = B.beat(t, T.beats);
        for (const [el, r] of [[S.ekgHead, 30 + 12 * hb], [S.ekgCore, 12]]) { el.setAttribute('cx', pt.x.toFixed(1)); el.setAttribute('cy', pt.y.toFixed(1)); el.setAttribute('r', r.toFixed(1)); }
        const exit = ease.exit(prog(t, T.heat - 0.1, 0.35));
        B.place(S.ekgSvg, 540, 960, { y: 260 * exit, o: 1 - exit });
      }
      // CONSTANT / STRESS keywords (block moves, no per-letter wobble)
      const kwOut = ease.exit(prog(t, T.heat - 0.15, 0.3));
      const tConst = B.w('S3', 'constant stress');
      if (t >= tConst - 0.05 && kwOut < 1) {
        const k = spring(t - tConst, springs.snappy);
        B.wipe(S.kwConst, k, 'center');
        B.place(S.kwConst, SAFE.cx, 305 - 60 * kwOut, { y: (1 - k) * 20, o: 1 - kwOut });
      }
      if (t >= T.stress - 0.12 && kwOut < 1) {
        const p = clamp((t - (T.stress - 0.12)) / 0.12);
        const sq = bump(t - T.stress, { stiffness: 520, damping: 15 });
        B.place(S.kwStress, SAFE.cx, 432 - 60 * kwOut, { s: lerp(2.2, 1, ease.slam(p)), sx: 1 + 0.07 * sq, sy: 1 - 0.12 * sq, o: clamp(p * 4) * (1 - kwOut) });
      }
      // heartbeat rings radiating from the battery
      if (t >= T.pull + 0.3 && t < T.heat + 0.6) {
        const b = env.bat;
        let k = 0;
        for (const bt of T.beats) {
          const p = (t - bt) / 0.7;
          if (p <= 0 || p >= 1 || k >= S.rings.length) continue;
          const el = S.rings[k++];
          const w = 360 * b.s * (1 + 0.45 * ease.snappyOut(p)), h = 548 * b.s * (1 + 0.3 * ease.snappyOut(p));
          const cy = b.cy + 26 * b.s;
          el.setAttribute('x', (b.cx - w / 2).toFixed(1)); el.setAttribute('y', (cy - h / 2).toFixed(1));
          el.setAttribute('width', w.toFixed(1)); el.setAttribute('height', h.toFixed(1));
          el.setAttribute('rx', (72 * b.s * (1 + 0.3 * p)).toFixed(1));
          el.setAttribute('stroke-width', (10 * (1 - p) + 1).toFixed(1));
          el.style.opacity = (0.8 * (1 - p)).toFixed(3);
          B.show(el);
        }
      }
      // thermometer
      if (t >= T.heat - 0.05 && t < T.wears + 0.5) {
        const inn = spring(t - T.heat, { stiffness: 200, damping: 16 });
        const out = ease.exit(prog(t, T.wears - 0.15, 0.4));
        const lvl = track(t, [[T.heat, 0.15], [T.heat + 0.7, 0.55, ease.snappyOut], [T.pillow, 0.62, ease.gentle], [T.pillow + 0.35, 0.97, ease.snappyOut]]);
        const h = 40 + 320 * lvl;
        S.merc.setAttribute('y', (420 - h).toFixed(1));
        S.merc.setAttribute('height', h.toFixed(1));
        B.place(S.thermo, lerp(1200, SAFE.cx + 305, inn) + 500 * out, 860, { r: (1 - inn) * 12, y: wiggle(t, { freq: 0.5, amp: 5, seed: 3 }), s: 0.9 });
      }
      // heat shimmer above the battery (smothered while the pillow lies on it)
      S.pilOn = (tt) => clamp(prog(tt, T.pillow - 0.1, 0.1)) * (1 - clamp(prog(tt, T.off + 0.1, 0.25)));
      const heat = track(t, [[T.heat, 0], [T.heat + 0.5, 0.6, ease.smoothInOut], [T.pillow, 1, ease.snappyOut], [T.off + 0.2, 0, ease.smoothInOut]]);
      if (heat > 0.01) {
        const b = env.bat;
        S.heat.forEach((el, i) => {
          const x = b.cx + (i - 1) * 70;
          const ph = ((t * 0.9 + i * 0.33) % 1);
          const yb = b.cy - 300 * b.s - 20 - 80 * ph;
          let d = `M${x.toFixed(1)} ${yb.toFixed(1)}`;
          for (let k = 1; k <= 8; k++) d += ` L${(x + Math.sin(k * 1.1 + t * 7 + i) * 12).toFixed(1)} ${(yb - k * 16).toFixed(1)}`;
          el.setAttribute('d', d);
          el.style.opacity = (heat * Math.sin(Math.PI * ph) * 0.8 * (1 - S.pilOn(t))).toFixed(3);
          B.show(el);
        });
      }
      // moon
      if (t >= T.night - 0.2) {
        const k = spring(t - T.night, springs.gentle);
        B.place(S.moon, SAFE.cx + 290, lerp(540, 380, k) + wiggle(t, { freq: 0.3, amp: 6, seed: 5 }), { r: lerp(-30, 0, k), o: clamp(k * 1.5), s: lerp(0.6, 1, k) });
      }
      // pillow drops on the battery, squashes, then slides off
      // (stretched while falling, squashed on landing, its bottom stays on the battery cap;
      //  leaves up-left, away from the thermometer)
      if (t >= T.pillow - 0.35 && t < T.off + 0.45) {
        const p = clamp((t - (T.pillow - 0.3)) / 0.3);
        const b = env.bat;
        const landBottom = b.cy - 282 * b.s * b.sy;
        const fall = ease.slam(p);
        const stretch = p < 1 ? 0.2 * Math.sin(Math.PI * 0.5 * p) ** 2 : 0;
        const sq = bump(t - T.pillow, { stiffness: 380, damping: 13 });
        const sy = (1 + stretch) * (1 - 0.2 * sq), sx = (1 - 0.55 * stretch) * (1 + 0.16 * sq);
        const off = ease.exit(prog(t, T.off, 0.35));
        const bottom = lerp(-120, landBottom, fall);
        B.place(S.pillow, LEFT - 760 * off, bottom - 140 * sy - 260 * off, { sx, sy, r: lerp(-10, 0, p) - 22 * off });
      }
      // capacity bar shrinks (factual: capacity fades with wear)
      if (t >= T.wears && t < B.whipSpan()[1]) {
        const inn = spring(t - T.wears - 0.05, springs.snappy);
        B.wipe(S.capLbl, inn, 'left');
        B.place(S.capLbl, SAFE.cx - 180, 1252, { y: 24 * (1 - inn) });
        B.wipe(S.capBar, inn, 'left');
        B.place(S.capBar, SAFE.cx, 1336, { y: 24 * (1 - inn) });
        const cap = track(t, [[T.out, 1], [T.faster + 0.25, 0.85, ease.accel], [T.faster + 0.5, 0.85]]);
        S.capFill.setAttribute('width', (732 * cap).toFixed(1));
        S.capFill.setAttribute('fill', mix('#F5F7FA', '#FF4D4D', clamp((1 - cap) / 0.15)));
      }
      if (ft >= T.wears + 0.1 && ft < B.whipSpan()[1]) {
        const cap = track(ft, [[T.out, 1], [T.faster + 0.25, 0.85, ease.accel], [T.faster + 0.5, 0.85]]);
        const k = spring(ft - T.wears - 0.1, springs.pop);
        B.hudSet('s3cap', { text: `${Math.round(cap * 100)}%`, x: SAFE.cx + 260 - B.WHIP_W * B.whip(ft), y: 1244, size: 92, color: mix('#F5F7FA', '#FF4D4D', clamp((1 - cap) / 0.15)), s: lerp(0.5, 1, k), o: clamp(k * 2) });
      }
    },
  });
})();
