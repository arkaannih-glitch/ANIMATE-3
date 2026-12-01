// S3 "When the iPhone launched in Korea, sausage sales actually went up."
//   The polaroid (night, snow, a shop window that lights up on "launched"), its tape label and a sticky note
//   already lie in the top-right corner of the desk: the camera pans there. Sausages drop onto the mat
//   when the camera has arrived and pile up; blue pen arrow on the sticky note on "went up". No chart.
// S4 "People were using them to text in the cold." Camera pans back + pushes in on the keyboard (the pile
//   stays in its corner), snow drifts over the desk, the sausage types "so cold", keys light per tap.
// S5 "Here's why." Camera pulls back to the whole phone (S6 happens on the phone, on the desk).
(function () {
  const { clamp, lerp, ease, bump, wiggle, hash, rand, FPS } = M;
  const P = K.PROPS;
  const S = {};
  const PX = 1660, PY = 330;                        // polaroid centre (desk, top-right area)
  K.look = (z, Pp, Sc = [540, 835]) => K.camAt(z, Pp, Sc);
  K.lerpCam = (a, b, p) => ({ zoom: lerp(a.zoom, b.zoom, p), x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p) });
  K.CAM_PHONE = (z = 1.045) => K.look(z, [540, 835]);
  K.CAM_POLA = K.look(1.05, [PX, 300]);
  // desk point for a screen point while the camera looks at the polaroid corner
  const dk = (sx, sy) => [PX + (sx - 540) / 1.05, 300 + (sy - 835) / 1.05];

  const photoSVG = `
    <svg viewBox="0 0 500 470" width="500" height="470">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141c44"/><stop offset="1" stop-color="#2A3F8F"/></linearGradient>
        <radialGradient id="win" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#FFE7A0"/><stop offset="1" stop-color="#FFCF4A"/></radialGradient>
        <radialGradient id="shopglow" cx="50%" cy="60%" r="55%"><stop offset="0" stop-color="rgba(255,207,74,.55)"/><stop offset="1" stop-color="rgba(255,207,74,0)"/></radialGradient>
      </defs>
      <rect width="500" height="470" fill="url(#sky)"/>
      <circle cx="400" cy="80" r="34" fill="#F4EFE2" opacity=".9"/>
      <g fill="#10173a">
        <rect x="0" y="170" width="110" height="230"/><rect x="100" y="120" width="90" height="280"/>
        <rect x="300" y="150" width="96" height="250"/><rect x="390" y="200" width="110" height="200"/>
      </g>
      <g fill="url(#win)" opacity=".85">
        <rect x="20" y="200" width="18" height="24"/><rect x="60" y="250" width="18" height="24"/><rect x="120" y="150" width="16" height="22"/>
        <rect x="150" y="210" width="16" height="22"/><rect x="320" y="180" width="18" height="22"/><rect x="356" y="240" width="18" height="22"/><rect x="420" y="230" width="18" height="22"/>
      </g>
      <g>
        <rect x="190" y="230" width="112" height="170" fill="#1b2556"/>
        <rect x="204" y="270" width="84" height="80" fill="#0d1230" class="shopwin"/>
        <rect x="216" y="282" width="26" height="46" rx="5" fill="#2a2a2e" stroke="#555" stroke-width="2"/><rect x="250" y="282" width="26" height="46" rx="5" fill="#2a2a2e" stroke="#555" stroke-width="2"/>
        <ellipse class="glow" cx="246" cy="330" rx="120" ry="70" fill="url(#shopglow)" opacity="0"/>
        <rect x="186" y="222" width="120" height="14" fill="#2A3F8F"/>
      </g>
      <path d="M0 400 Q 120 380 250 396 Q 380 410 500 392 V470 H0 Z" fill="#F4EFE2"/>
      <path d="M0 420 Q 140 404 260 418 Q 390 430 500 414" fill="none" stroke="#d9d3c3" stroke-width="3"/>
      <g class="snow" fill="#F4EFE2"></g>
    </svg>`;

  K.scene({
    id: 'S3',
    pre: 0.15, post: 0.7,
    setup() {
      const W = K.$('world');
      S.pola = K.reg(K.html(W, 'polaroid', `<div class="photo">${photoSVG}</div><div class="ptape"></div>`));
      S.flakes = Array.from({ length: 34 }, (_, i) => ({ el: K.el('circle', { r: rand(i, 3, 2, 4.5) }, S.pola.querySelector('.snow')), x0: rand(i, 4, 0, 500), y0: rand(i, 5, 0, 470), sp: rand(i, 6, 24, 60) }));
      S.glow = S.pola.querySelector('.glow'); S.shopwin = S.pola.querySelector('.shopwin');
      // pile in front of the polaroid (screen x 250-650, y 1240-1420 while the camera is there)
      const spots = [[300, 1395, 96], [420, 1412, 74], [540, 1398, 104], [360, 1350, 82], [480, 1354, 99], [600, 1362, 70],
        [420, 1306, 88], [540, 1312, 109], [470, 1266, 92], [340, 1306, 66], [610, 1302, 112]];
      S.pile = spots.map(([x, y, r], k) => ({ el: P.makeSausage(W, `pile${k}`, 70, 280), p: dk(x - 40, y), r, k }));
      S.note = K.reg(K.html(W, 'sticky', ''));
      S.NOTE = dk(812, 1300);
      S.arrow = K.makePen(K.$('wtop'), 'arrowUp', '#2A3F8F', { width: 9, seed: 21 });
      S.T = { launched: K.w('S3', 'iPhone') + 0.37, sales: K.w('S3', 'sausage'), up: K.snap(K.w('S3', 'went up')) };
      S.drops = M.stagger(S.pile.length, { start: S.T.sales - 0.02, each: 0.055, jitter: 0.3, seed: 5 });
      K.tape('SOUTH KOREA · WINTER 2009–10', 4.31, 5.98, { follow: () => K.toScreen(PX - 252, PY + 252), size: 28 });
      K.headline('Sausage sales<br><span class="y" data-at="7.3667">went up.</span>', S.T.sales, 7.9);
      [
        { name: 'paper_slide', at: 3.92, gain: -12, pan: 0.5, pitch: -4 },
        { name: 'tape_pull', at: 4.29, gain: -9 },
        { name: 'pop', at: S.T.launched, gain: -14, vary: 0.4 },
        ...S.drops.map((d, i) => ({ name: 'sausage_drop', at: d + 0.26, gain: -7, vary: 0.8, pan: (spots[i][0] - 540) / 600 })),
        { name: 'pen_arrow', at: S.T.up, gain: -5, pan: 0.5 },
      ].forEach(K.cue);
    },
    state(t) {
      const p = K.BIG(clamp((t - 3.92) / 0.62));
      return { cam: K.lerpCam(K.CAM_PHONE(1.045), K.CAM_POLA, p), dof: 2 };
    },
    draw(t) {
      const T = S.T;
      // the polaroid lies in its corner of the desk (no sliding over other objects)
      K.place(S.pola, PX, PY);
      S.pola.style.filter = K.shadowCSS(4, 0.4);
      S.flakes.forEach((f, i) => {
        const y = (f.y0 + t * f.sp + wiggle(t, { freq: 0.3, amp: 10, seed: i })) % 470;
        f.el.setAttribute('cx', (f.x0 + wiggle(t, { freq: 0.25, amp: 14, seed: 50 + i })).toFixed(1));
        f.el.setAttribute('cy', y.toFixed(1));
      });
      const L = K.EASE_OUT(clamp((t - T.launched) / 0.2));
      S.glow.setAttribute('opacity', (L * (0.85 + 0.15 * Math.sin(t * 4))).toFixed(3));
      S.shopwin.setAttribute('fill', L > 0.01 ? M.mix('#0d1230', '#FFCF4A', L) : '#0d1230');
      // sausages drop onto the mat when the camera is there: from above (bigger, longer shadow), soft bounce
      S.pile.forEach((p, i) => {
        const d = S.drops[i];
        if (t < d) return;
        const fall = clamp((t - d) / 0.26), land = t - d - 0.26;
        let h = 520 * (1 - ease.accel(fall));
        if (land > 0) h = 26 * Math.max(0, bump(land, { stiffness: 260, damping: 14 }));
        const stack = 6 + 5 * Math.floor(i / 3);
        P.drawSausage(p.el, { x: p.p[0], y: p.p[1], r: p.r + (land > 0 ? 0 : 14 * (1 - fall)), s: 1 + h / 900, h: h + stack, squash: land > 0 ? K.squash(t, d + 0.26) : 0 });
        p.el.style.zIndex = String(10 + i);
      });
      // sticky note already on the desk; pen arrow on "went up"; it settles flat after a tiny lift when drawn on
      const lift = t >= T.up - 0.1 ? 0.015 * bump(t - T.up + 0.1, { stiffness: 300, damping: 14 }) : 0;
      K.place(S.note, S.NOTE[0], S.NOTE[1], { s: 1 + lift });
      S.note.style.filter = K.shadowCSS(4, 0.38);
      K.drawPen(S.arrow, t, T.up, { x: S.NOTE[0], y: S.NOTE[1] + 8, s: 1.15, dur: 0.14 });
    },
  });

  // ------------------------------------------------------------------ S4 typing close-up, snow
  const S4 = {};
  K.CAM_KB = K.look(1.55, [540, 1292], [540, 1030]);
  K.scene({
    id: 'S4',
    pre: 0.15, post: 1.0,
    setup() {
      S4.text = 'so cold';
      S4.taps = [8.64, 8.89, 9.12, 9.31, 9.51, 9.74, 10.03];
      S4.keyIdx = (ch) => {
        const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
        if (ch === ' ') return 26;
        let base = 0;
        for (const r of rows) { const k = r.indexOf(ch); if (k >= 0) return base + k; base += r.length; }
        return -1;
      };
      S4.snow = Array.from({ length: 46 }, (_, i) => ({
        el: K.reg(K.el('circle', { fill: '#F4EFE2' }, K.$('fs'))), x0: rand(i, 81, -60, 1140), y0: rand(i, 82, -200, 1900),
        sp: rand(i, 83, 40, 95), r: rand(i, 84, 3, 8), a: rand(i, 85, 0.45, 0.9),
      }));
      S4.taps.forEach((tt, i) => K.cue({ name: 'key_tap', at: tt, gain: -4, vary: 0.6, pitch: [0, 2, -3, 1, 2, -1, 3][i] }));
      K.cue({ name: 'paper_slide', at: 7.95, gain: -12, pan: -0.4, pitch: -3 });
      K.cue({ name: 'wind', at: 8.0, gain: -16, dur: 2.7, fade: 0.6 });
      K.cue({ name: 'slide_soft', at: 10.36, gain: -14, pan: 0.4 });
    },
    state(t) {
      const p = K.BIG(clamp((t - 7.95) / 0.62));
      const push = lerp(1, 1.03, ease.smoothInOut(clamp((t - 8.6) / 2)));
      const cam = K.lerpCam(K.CAM_POLA, K.CAM_KB, p);
      cam.zoom *= push;
      return { cam, dof: lerp(2, 4, p) };
    },
    draw(t) {
      const kb = K.EASE_OUT(clamp((t - 8.12) / 0.36)) * (1 - K.EASE_IN(clamp((t - 10.48) / 0.32)));
      let dip = 1;
      S4.taps.forEach((tt) => { dip *= K.dip(t, tt); });
      const lit = {};
      S4.taps.forEach((tt, i) => {
        const k = S4.keyIdx(S4.text[i]);
        if (t >= tt) lit[k] = Math.max(lit[k] || 0, Math.exp(-(t - tt) / 0.24));
      });
      const n = S4.taps.filter((tt) => t >= tt).length;
      P.drawPhone(K.PH, t, { x: K.HOME.x, y: K.HOME.y, s: dip, kb, lit, typed: S4.text.slice(0, n), caret: Math.sin(t * 8) > 0 ? 1 : 0.1, late: 1 });
      const keyW = (i) => P.scrToWorld(K.HOME, ...K.PH.keyC[S4.keyIdx(S4.text[Math.min(i, S4.text.length - 1)])]);
      let i = S4.taps.findIndex((tt) => t < tt);
      if (i === -1) i = S4.taps.length;
      let tip, d;
      if (i === 0) {
        tip = keyW(0);
        d = t <= 8.5 ? lerp(700, 40, K.EASE_OUT(clamp((t - 8.15) / 0.35))) : lerp(40, 0, ease.accel(clamp((t - 8.5) / (S4.taps[0] - 8.5))));
      } else {
        const prev = keyW(i - 1), cur = i < S4.taps.length ? keyW(i) : prev;
        const t0 = S4.taps[i - 1] + 0.035, t1 = i < S4.taps.length ? S4.taps[i] : t0 + 1;
        const u = ease.smoothInOut(clamp((t - t0) / Math.max(0.01, t1 - t0)));
        tip = [lerp(prev[0], cur[0], u), lerp(prev[1], cur[1], u)];
        d = i < S4.taps.length ? 34 * Math.sin(Math.PI * u) : 0;
        d += 18 * K.EASE_OUT(clamp((t - 10.12) / 0.25)) + 1100 * K.EASE_IN(clamp((t - 10.36) / 0.38));
      }
      const ps = K.sausagePose(tip, d);
      ps.x += wiggle(t, { freq: 1.1, amp: 2, seed: 21 }); ps.y += wiggle(t, { freq: 0.9, amp: 2, seed: 22 });
      const sq = S4.taps.reduce((a, tt) => Math.max(a, K.squash(t, tt)), 0);
      if (t > 8.12) P.drawSausage(K.SA, { ...ps, s: ps.s * dip, squash: sq });
      const on = K.EASE_OUT(clamp((t - 7.95) / 0.5)) * (1 - K.EASE_IN(clamp((t - 10.9) / 0.4)));
      if (on > 0.002) S4.snow.forEach((f, k) => {
        const y = ((f.y0 + t * f.sp + wiggle(t, { freq: 0.3, amp: 40, seed: k })) % 2100) - 100;
        K.attr(f.el, { cx: f.x0 + wiggle(t, { freq: 0.22, amp: 50, seed: 300 + k }), cy: y - 600 * (1 - on), r: f.r });
        f.el.style.opacity = (f.a * on).toFixed(3);
        K.show(f.el);
      });
    },
  });

  // ------------------------------------------------------------------ S5 pull back to the whole phone
  K.scene({
    id: 'S5',
    pre: 0, post: 0,
    setup() {
      K.headline('Here’s <span class="y" data-at="11.0667">why.</span>', 11.0, 11.42);   // after the pull-back clears the title area, gone before the weight swings in
      K.cue({ name: 'whoosh_out', at: 10.62, gain: -13, pitch: -2 });
    },
    state(t) {
      const a = { ...K.CAM_KB, zoom: K.CAM_KB.zoom * 1.03 };
      return { cam: K.lerpCam(a, K.CAM_PHONE(1.0), K.BIG(clamp((t - 10.58) / 0.8))), dof: 3 };
    },
    draw() {},                                     // S4 keeps drawing the phone + sausage through the pull-back
  });
})();
