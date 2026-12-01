// S3 "When the iPhone launched in Korea, sausage sales actually went up."
// T2: the S1 ripple ring grows into a circular mask that opens the snowy night.
// S4 "People were using them to text in the cold." close-up typing with a sausage.
// S5 "Here's why." snap zoom into the glass (-> S6 macro).
(function () {
  const { clamp, lerp, ease, bump, wiggle, hash, rand, mix, SAFE, FPS, W, H } = M;
  const S = {};
  // T2 mask: ring from the S1 tap point
  K.T2 = [3.95, 4.4];
  K.maskR = (t) => 1750 * ease.smoothInOut(clamp((t - K.T2[0]) / (K.T2[1] - K.T2[0])));   // wipe: accelerate then settle
  K.nightAmt = (t) => clamp((t - K.T2[0]) / (K.T2[1] - K.T2[0])) * (1 - ease.smoothInOut(clamp((t - 10.9) / 0.5)));

  // ---- snow: deterministic flakes, gently drifting (speed noise-modulated, never linear)
  function makeSnow(parent, n, seed, big) {
    return Array.from({ length: n }, (_, i) => ({
      el: K.el('circle', { fill: '#F5F7FA' }, parent),
      x0: rand(i, seed, -40, W + 40), y0: rand(i, seed + 1, 0, H + 80),
      sp: rand(i, seed + 2, big ? 150 : 70, big ? 260 : 140), r: rand(i, seed + 3, big ? 7 : 3, big ? 12 : 6.5),
      a: rand(i, seed + 4, big ? 0.55 : 0.35, big ? 0.9 : 0.75), seed: seed * 100 + i,
    }));
  }
  function drawSnow(flakes, t, fadeA) {
    for (const f of flakes) {
      const fall = t * f.sp + wiggle(t, { freq: 0.25, amp: 40, seed: f.seed });
      const y = ((f.y0 + fall) % (H + 120)) - 60;
      const x = f.x0 + wiggle(t, { freq: 0.3, amp: 46, seed: f.seed + 7 }) + 18 * Math.sin(t * 1.3 + f.seed);
      K.attr(f.el, { cx: x, cy: y, r: f.r });
      f.el.style.opacity = (f.a * fadeA).toFixed(3);
    }
  }

  K.scene({
    id: 'S3',
    pre: 0.12, post: 2.7,       // snow keeps falling through the S4 close-up
    setup() {
      const ws = K.$('ws'), fs = K.$('fs');
      // circular mask (clip for the new scene, inverse mask for the phone)
      const defs = K.el('defs', {}, ws);
      const cp = K.el('clipPath', { id: 't2clip' }, defs);
      S.clipC = K.el('circle', { cx: K.TAP1[0], cy: K.TAP1[1], r: 0 }, cp);
      // the mask is resolved in the phone group's own (local) space: centre = phone-local tap point
      const mk = K.el('mask', { id: 't2mask', maskUnits: 'userSpaceOnUse', x: -1600, y: -1600, width: 3200, height: 3200 }, defs);
      K.el('rect', { x: -1600, y: -1600, width: 3200, height: 3200, fill: '#fff' }, mk);
      S.maskC = K.el('circle', { cx: K.TAP1_L[0], cy: K.TAP1_L[1], r: 0, fill: '#000' }, mk);
      const fdefs = K.el('defs', {}, fs);
      const fcp = K.el('clipPath', { id: 't2clipF' }, fdefs);
      S.clipF = K.el('circle', { cx: K.TAP1[0], cy: K.TAP1[1], r: 0 }, fcp);

      S.g = K.reg(K.el('g', { 'clip-path': 'url(#t2clip)' }, ws));
      S.snowBack = makeSnow(S.g, 46, 11, false);
      // the launch phone (generic, rises from the snow)
      S.P = K.makePhone(S.g, 'phone2');
      S.P.lit = K.el('rect', { x: -218, y: -468, width: 436, height: 936, rx: 62, fill: '#3DDCFF' }, S.P.g);
      S.P.lit.style.mixBlendMode = 'screen';
      S.arrowG = K.el('g', {}, S.g);
      S.shaft = K.el('rect', { x: -34, y: 0, width: 68, height: 10, rx: 34, fill: '#FFD60A', stroke: '#0B0F1A', 'stroke-width': 0 }, S.arrowG);
      S.head = K.el('path', { d: 'M-96 30 L0 -78 L96 30 Z', fill: '#FFD60A', stroke: '#FFD60A', 'stroke-width': 26, 'stroke-linejoin': 'round' }, S.arrowG);
      // snowy ground (mounds), in front of the rising phone
      S.ground = K.el('g', {}, S.g);
      K.el('path', { d: 'M-60 1395 Q160 1305 380 1360 Q560 1405 720 1345 Q900 1285 1140 1375 L1140 2000 L-60 2000 Z', fill: '#1A2744', stroke: '#F5F7FA', 'stroke-width': 14, 'stroke-linejoin': 'round' }, S.ground);
      K.el('path', { d: 'M90 1352 Q170 1330 250 1338 M770 1330 Q860 1306 950 1322', fill: 'none', stroke: 'rgba(245,247,250,.55)', 'stroke-width': 10, 'stroke-linecap': 'round' }, S.ground);
      // sausage pile: rows [3,3,2,2,1]
      S.pile = [];
      const rows = [[238, 440, 642], [245, 440, 635], [340, 540], [345, 535], [440]];   // x = tip of a sausage lying left->right (body extends +200)
      let k = 0;
      rows.forEach((xs, ri) => xs.forEach((x) => {
        const sa = K.makeSausage(S.g, `pile${k}`);
        S.pile.push({ sa, x: x + rand(k, 41, -10, 10), y: 1306 - ri * 56, k });
        k++;
      }));
      S.top = S.pile[S.pile.length - 1];
      S.snowFrontG = K.reg(K.el('g', { 'clip-path': 'url(#t2clipF)' }, fs));
      S.snowFront = makeSnow(S.snowFrontG, 22, 29, true);
      S.ring = K.makeRipple(ws, 1);

      S.T = {
        launched: K.w('S3', 'iPhone') + 0.37,       // "launched" ~5.15
        sales: K.w('S3', 'sausage'),                // 6.10
        up: K.snap(K.w('S3', 'went up')),           // 7.36
      };
      K.label('SOUTH KOREA · 2009', 4.31, 5.92, { y: K.KEY_Y, size: 60 });
      K.keyword('SAUSAGE SALES', S.T.sales, 7.9, { size: 116 });
      S.drops = M.stagger(S.pile.length, { start: S.T.sales - 0.04, each: 0.055, jitter: 0.3, seed: 5 });
      [
        { name: 'whoosh_in', end: K.T2[1], gain: -11, pitch: -3 },
        { name: 'wind', at: 4.05, gain: -14, dur: 6.6, fade: 0.6 },
        { name: 'pop_big', at: S.T.launched, gain: -10 },
        { name: 'blip', at: S.T.launched + 0.03, gain: -12, pitch: 7 },
        ...S.drops.map((d, i) => ({ name: 'tick', at: d + 0.2, gain: -12, vary: 0.8, pitch: i * 0.6, pan: (S.pile[i].x - 540) / 600 })),
        { name: 'riser', end: S.T.up, gain: -12 },
        { name: 'pop_big', at: S.T.up, gain: -7, pitch: 3 },
        { name: 'whoosh_in', at: S.T.up - 0.02, gain: -14, pitch: 5 },
      ].forEach(K.cue);
    },
    state(t) {
      const z = lerp(1.0, 1.04, ease.smoothInOut(clamp((t - 4.05) / 4)));
      return { cam: { zoom: z }, bg: { night: K.nightAmt(t), rays: 0.6 * K.win(t, S.T.launched, 5.95, 0.15, 0.4) * Math.exp(-Math.max(0, t - S.T.launched) / 1.4), raysAt: [540, 950] } };
    },
    draw(t, ft) {
      const T = S.T;
      const r = K.maskR(t);
      S.clipC.setAttribute('r', r.toFixed(1)); S.maskC.setAttribute('r', r.toFixed(1)); S.clipF.setAttribute('r', r.toFixed(1));
      K.show(S.g, r > 0.5);
      // ring edge of the mask (cyan, glowing) while it opens
      const rp = clamp((t - K.T2[0]) / (K.T2[1] - K.T2[0] + 0.15));
      if (rp > 0 && rp < 1) {
        const c = S.ring.rings[0];
        K.attr(c, { cx: K.TAP1[0], cy: K.TAP1[1], r: Math.max(1, r), 'stroke-width': 18 * (1 - rp) + 4 });
        c.style.opacity = (1 - rp).toFixed(3);
        K.show(S.ring.g);
      }
      // T3 exits
      const exDown = K.EASE_IN(clamp((t - 7.95) / 0.4));
      const night = K.nightAmt(t);
      drawSnow(S.snowBack, t, night);
      drawSnow(S.snowFront, t, night);
      K.show(S.snowFrontG, r > 0.5 && night > 0.01);
      S.ground.setAttribute('transform', `translate(0 ${(900 * exDown).toFixed(1)})`);
      // launch phone: rises, lights on "launched", sinks as the pile starts
      // big object: no overshoot; sinks back into the snow as the pile starts
      const rise = K.EASE_OUT(clamp((t - 3.95) / 0.6)) * (1 - K.EASE_IN(clamp((t - 5.93) / 0.4)));
      const live = wiggle(t, { freq: 0.4, amp: 4, seed: 3 });
      if (rise > 0.001) {
        K.drawPhone(S.P, { x: 540, y: lerp(1720, 900, rise) + live, s: 0.74 * (1 + 0.035 * bump(t - T.launched, { stiffness: 260, damping: 18 })) });
        const L = (0.14 + 0.22 * Math.exp(-Math.max(0, t - T.launched - 0.1) / 0.25)) * K.EASE_OUT(clamp((t - T.launched) / 0.12)) * (1 + 0.08 * Math.sin(t * 5));   // lights up over 4 frames
        S.P.lit.style.opacity = L.toFixed(3);
      } else K.show(S.P.g, false);
      // pile: each sausage falls (gravity) and lands with a small spring; lifts on "went up"
      const lift = -46 * K.EASE_OUT(clamp((t - T.up) / 0.4));
      S.pile.forEach((p, i) => {
        const d = S.drops[i];
        if (t < d) { K.show(p.sa.g, false); return; }
        if (p === S.top && t > 7.95) return;                       // becomes the typing sausage (S4)
        const fall = clamp((t - d) / 0.2);
        const land = t - d - 0.2;
        let y = p.y - 520 * (1 - ease.accel(fall));
        const sq = land > 0 ? bump(land, { stiffness: 520, damping: 18 }) : 0;
        const rot = land > 0 ? 9 * (hash(i, 3) - 0.5) * (1 - K.spring(land)) : 12 * (hash(i, 3) - 0.5);
        y += lift + 1100 * exDown + 6 * sq;
        K.tf(p.sa.g, { x: p.x, y, s: 0.42, sx: 1 + 0.06 * sq, sy: 1 - 0.08 * sq, r: -90 + rot, o: clamp((t - d) / 0.06) });
      });
      // arrow up on "went up": shaft grows from the pile top, head springs
      const ga = K.EASE_OUT(clamp((t - T.up) / 0.32));
      if (ga > 0.001) {
        const off = -1300 * K.EASE_IN(clamp((t - 7.9) / 0.38));          // T3: the whole arrow leaves upward
        const ax = 540, yb = 1000 + lift + off, yt = lerp(1000 + lift, 560, ga) + off;
        K.attr(S.shaft, { x: ax - 34, y: yt, width: 68, height: Math.max(10, yb - yt) });
        const hq = K.spring(t - T.up - 0.12);
        S.head.setAttribute('transform', `translate(${ax} ${(yt + 10).toFixed(1)}) scale(${lerp(0.2, 1, hq).toFixed(3)})`);
        K.show(S.arrowG);
      } else K.show(S.arrowG, false);
    },
  });

  // ------------------------------------------------------------------ S4 typing close-up
  const S4 = {};
  const KB = { x: 540, y: 655, s: 1.5 };                 // close-up phone pose
  K.scene({
    id: 'S4',
    pre: 0.15, post: 0.9,                                // phone stays through the S5 snap zoom
    setup() {
      // "so cold": s o _ c o l d -> key indices, tap times on VO syllables
      S4.keys = [11, 8, 26, 21, 8, 18, 12];
      S4.taps = [8.64, 8.89, 9.12, 9.31, 9.51, 9.74, 10.03];
      S4.text = 'so cold';
      S4.TP = (i) => K.phoneToWorld(KB, K.P.keys[S4.keys[i]].x, K.P.keys[S4.keys[i]].y);
      S4.taps.forEach((tt, i) => K.cue({ name: 'tick', at: tt, gain: -6, vary: 0.7, pitch: [0, 2, -3, 1, 2, -1, 4][i] }));
      K.cue({ name: 'whoosh_in', end: 8.42, gain: -12, pitch: -4 });
      K.cue({ name: 'whoosh_out', at: 10.38, gain: -14, pan: 0.5 });
    },
    state(t) {
      return { cam: { zoom: lerp(1.0, 1.04, ease.smoothInOut(clamp((t - 8.06) / 2.5))) }, bg: { night: K.nightAmt(t) } };
    },
    draw(t) {
      // phone close-up rises in (big object: slower, no overshoot)
      const rise = K.BIG(clamp((t - 7.92) / 0.56));
      let dip = 1;
      S4.taps.forEach((tt) => { dip *= K.dip(t, tt); });   // full 0.98 dip per key tap
      const lit = K.P.keys.map((_, k) => S4.keys.reduce((a, key, i) => (key === k && t >= S4.taps[i] ? Math.max(a, Math.exp(-(t - S4.taps[i]) / 0.22)) : a), 0));
      const n = S4.taps.filter((tt) => t >= tt).length;
      const P = { x: KB.x, y: KB.y + 1500 * (1 - rise), s: KB.s * dip };
      K.P.g.setAttribute('mask', '');
      K.P.g.setAttribute('clip-path', '');
      K.drawPhone(K.P, { ...P, kb: 1, lit, typed: S4.text.slice(0, n), caret: Math.sin(t * 9) > 0 ? 1 : 0.15 });
      // sausage: flies from the pile top (T3), then taps keys; lifts slightly between keys
      const base = 1.2;
      let pose;
      const top = S.top, pileLift = -46;
      const fromPile = { x: top.x, y: top.y + pileLift, s: 0.42, r: -90 };
      const k0 = S4.TP(0);
      const hover0 = { x: k0[0] + 40, y: k0[1] + 70, s: base * 1.08, r: 0 };
      if (t < 8.48) {
        const p = K.EASE_OUT(clamp((t - 7.95) / 0.53));
        const arc = -160 * Math.sin(Math.PI * p);
        pose = { x: lerp(fromPile.x, hover0.x, p), y: lerp(fromPile.y, hover0.y, p) + arc, s: lerp(fromPile.s, hover0.s, p), r: lerp(fromPile.r, 0, p) };
      } else {
        let i = S4.taps.findIndex((tt) => t < tt);
        if (i === -1) i = S4.taps.length;
        const cur = i < S4.taps.length ? S4.TP(i) : S4.TP(S4.taps.length - 1);
        const prev = i > 0 ? S4.TP(i - 1) : [hover0.x, hover0.y];
        const t0 = i > 0 ? S4.taps[i - 1] + 0.035 : 8.48, t1 = i < S4.taps.length ? S4.taps[i] : t0 + 0.01;   // arrive ON the tap: no dead hold
        const u = ease.smoothInOut(clamp((t - t0) / Math.max(0.01, t1 - t0)));
        const away = i < S4.taps.length ? Math.sin(Math.PI * u) : 0;
        pose = { x: lerp(prev[0], cur[0], u) + wiggle(t, { freq: 1.1, amp: 3, seed: 21 }), y: lerp(prev[1], cur[1], u) + wiggle(t, { freq: 0.9, amp: 3, seed: 22 }), s: base * (1 + 0.07 * away + (i === 0 ? 0.08 * (1 - u) : 0)), r: 0 };
        // after the last tap: lift, then leave down-right (before the snap zoom)
        const ex = K.EASE_IN(clamp((t - 10.38) / 0.36));
        pose.x += 620 * ex; pose.y += 900 * ex + -14 * K.EASE_OUT(clamp((t - 10.1) / 0.25));
      }
      K.tf(K.SA.g, pose);
    },
  });

  // ------------------------------------------------------------------ S5 snap zoom
  const S5 = {};
  K.scene({
    id: 'S5',
    pre: 0, post: 0,
    setup() {
      S5.P = K.phoneToWorld(KB, 0, 201);           // input bar
      S5.z0 = 10.92; S5.z1 = 11.4;
      K.blur.push({ from: S5.z0 + 0.1, to: S5.z1 + 0.08, sub: 14, shutter: 0.6 });
      K.cue({ name: 'whoosh_slam', end: S5.z1 - 0.03, gain: -7, pitch: 2 });
      K.cue({ name: 'impact_click', at: S5.z1, gain: -9 });
      K.cue({ name: 'blip', at: S5.z1 + 0.02, gain: -16, pitch: -5 });
    },
    state(t) {
      const p = ease.accel(clamp((t - S5.z0) / (S5.z1 - S5.z0)));
      const z = lerp(1.04, 9, p);
      const S0 = [SAFE.cx + 1.04 * (S5.P[0] - SAFE.cx), SAFE.cy + 1.04 * (S5.P[1] - SAFE.cy)];   // = S4's framing at p 0
      const cam = K.camAt(z, S5.P, [lerp(S0[0], SAFE.cx, p), lerp(S0[1], 900, p)]);
      return { cam, bg: { night: K.nightAmt(t) } };
    },
    draw() {},
  });
})();
