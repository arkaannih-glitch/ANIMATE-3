// S3 "When the iPhone launched in Korea, sausage sales actually went up."
//   Camera pans right along the desk while a polaroid slides in (night, snow, a shop window that lights up
//   on "launched"); tape label SOUTH KOREA · WINTER 2009-10. Sausages drop onto the mat and pile up; a
//   sticky note slides in and gets a pen arrow on "went up". No numbers, no chart.
// S4 "People were using them to text in the cold." Pan back + push-in on the keyboard, snow drifts over the
//   desk, the sausage types "so cold", keys light per tap.
// S5 "Here's why." snap zoom into the glass (-> S6 macro).
(function () {
  const { clamp, lerp, ease, bump, wiggle, hash, rand, FPS } = M;
  const P = K.PROPS;
  const S = {};
  const PX = 1620, PY = 860;                        // polaroid centre (desk)
  // camera that looks at desk point P (shown at screen point Sc) with zoom z
  K.look = (z, Pp, Sc = [540, 835]) => K.camAt(z, Pp, Sc);
  K.lerpCam = (a, b, p) => ({ zoom: lerp(a.zoom, b.zoom, p), x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p) });
  K.CAM_PHONE = (z = 1.045) => K.look(z, [540, 835]);
  K.CAM_POLA = K.look(1.05, [PX, 835]);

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
    pre: 0.15, post: 0.6,
    setup() {
      const W = K.$('world');
      S.pola = K.reg(K.html(W, 'polaroid', `<div class="photo">${photoSVG}</div><div class="ptape"></div>`));
      S.flakes = Array.from({ length: 34 }, (_, i) => ({ el: K.el('circle', { r: rand(i, 3, 2, 4.5) }, S.pola.querySelector('.snow')), x0: rand(i, 4, 0, 500), y0: rand(i, 5, 0, 470), sp: rand(i, 6, 24, 60) }));
      S.glow = S.pola.querySelector('.glow'); S.shopwin = S.pola.querySelector('.shopwin');
      const spots = [[300, 1390, 96], [420, 1410, 74], [540, 1395, 104], [360, 1345, 82], [480, 1350, 99], [600, 1360, 70],
        [420, 1300, 88], [540, 1310, 109], [470, 1262, 92], [340, 1300, 66], [610, 1300, 112]];
      S.pile = spots.map(([x, y, r], k) => ({ el: P.makeSausage(W, `pile${k}`, 70, 280), x: x + 1080, y, r, k }));
      S.note = K.reg(K.html(W, 'sticky', ''));
      S.arrow = K.makePen(K.$('wtop'), 'arrowUp', '#2A3F8F', { width: 9, seed: 21 });
      S.T = { launched: K.w('S3', 'iPhone') + 0.37, sales: K.w('S3', 'sausage'), up: K.snap(K.w('S3', 'went up')) };
      S.drops = M.stagger(S.pile.length, { start: S.T.sales - 0.02, each: 0.055, jitter: 0.3, seed: 5 });
      K.tape('SOUTH KOREA · WINTER 2009–10', 4.31, 5.98, { follow: () => K.toScreen(PX - 252, PY + 250), size: 30 });
      K.headline('Sausage sales<br><span class="y" data-at="7.3667">went up.</span>', S.T.sales, 7.9);
      [
        { name: 'paper_slide', at: 3.9, gain: -5, pan: 0.5 },
        { name: 'tape_pull', at: 4.29, gain: -9 },
        { name: 'pop', at: S.T.launched, gain: -14, vary: 0.4 },
        ...S.drops.map((d, i) => ({ name: 'sausage_drop', at: d + 0.26, gain: -7, vary: 0.8, pan: (S.pile[i].x - 1080 - 540) / 600 })),
        { name: 'paper_slide', at: 6.88, gain: -10, pan: 0.6, pitch: 3 },
        { name: 'pen_arrow', at: S.T.up, gain: -5, pan: 0.5 },
      ].forEach(K.cue);
    },
    state(t) {
      const p = K.BIG(clamp((t - 3.92) / 0.62));
      return { cam: K.lerpCam(K.CAM_PHONE(1.045), K.CAM_POLA, p), dof: 2 };
    },
    draw(t) {
      const T = S.T;
      const sl = K.slide(t, 3.92, 0.62);
      const out = K.EASE_IN(clamp((t - 7.95) / 0.45));
      if (t > 3.9) {
        const x = lerp(2500, PX, sl) - 900 * out, rr = 6 * (1 - K.spring(t - 4.2)) * (t < 4.7 ? 1 : 0);
        K.place(S.pola, x, PY, { r: rr });
        S.pola.style.filter = K.shadowCSS(sl < 1 ? 10 : 5, 0.4);
        S.flakes.forEach((f, i) => {
          const y = (f.y0 + t * f.sp + wiggle(t, { freq: 0.3, amp: 10, seed: i })) % 470;
          f.el.setAttribute('cx', (f.x0 + wiggle(t, { freq: 0.25, amp: 14, seed: 50 + i })).toFixed(1));
          f.el.setAttribute('cy', y.toFixed(1));
        });
        const L = K.EASE_OUT(clamp((t - T.launched) / 0.2));
        S.glow.setAttribute('opacity', (L * (0.85 + 0.15 * Math.sin(t * 4))).toFixed(3));
        S.shopwin.setAttribute('fill', L > 0.01 ? M.mix('#0d1230', '#FFCF4A', L) : '#0d1230');
      }
      // sausages drop onto the mat: from above (bigger, longer shadow), soft bounce, pile
      S.pile.forEach((p, i) => {
        const d = S.drops[i];
        if (t < d) return;
        const fall = clamp((t - d) / 0.26), land = t - d - 0.26;
        let h = 520 * (1 - ease.accel(fall));
        if (land > 0) h = 26 * Math.max(0, bump(land, { stiffness: 260, damping: 14 }));
        const stack = 6 + 4 * Math.floor(i / 3);
        P.drawSausage(p.el, { x: p.x - 900 * out, y: p.y + 60 * out, r: p.r + (land > 0 ? 0 : 14 * (1 - fall)), s: 1 + h / 900, h: h + stack });
      });
      // sticky note slides in, pen arrow drawn on "went up"
      if (t > 6.85) {
        const sl2 = K.slide(t, 6.85, 0.5);
        const nx = lerp(2300, PX + 250, sl2) - 900 * out, ny = 1295;
        K.place(S.note, nx, ny);
        S.note.style.filter = K.shadowCSS(4, 0.38);
        K.drawPen(S.arrow, t, T.up, { x: nx, y: ny + 8, s: 1.15, out: 7.92, dur: 0.14 });
      }
    },
  });

  // ------------------------------------------------------------------ S4 typing close-up, snow
  const S4 = {};
  K.KEYS = { s: [84, 661], o: [344, 595], ' ': [204, 793], c: [164, 727], l: [364, 661], d: [124, 661] };
  K.CAM_KB = K.look(1.55, [540, 1268], [540, 1010]);
  K.scene({
    id: 'S4',
    pre: 0.15, post: 0.9,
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
      const keyW = (i) => P.scrToWorld(K.HOME, ...K.KEYS[S4.text[Math.min(i, S4.text.length - 1)]]);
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
        d += 18 * K.EASE_OUT(clamp((t - 10.12) / 0.25)) + 900 * K.EASE_IN(clamp((t - 10.36) / 0.38));
      }
      const ps = K.sausagePose(tip, d);
      ps.x += wiggle(t, { freq: 1.1, amp: 2, seed: 21 }); ps.y += wiggle(t, { freq: 0.9, amp: 2, seed: 22 });
      if (t > 8.12) P.drawSausage(K.SA, { ...ps, s: ps.s * dip });
      // snow drifting down over the desk (front layer), speed noise-modulated
      const on = K.EASE_OUT(clamp((t - 7.95) / 0.5)) * (1 - K.EASE_IN(clamp((t - 10.9) / 0.4)));
      if (on > 0.002) S4.snow.forEach((f, k) => {
        const y = ((f.y0 + t * f.sp + wiggle(t, { freq: 0.3, amp: 40, seed: k })) % 2100) - 100;
        K.attr(f.el, { cx: f.x0 + wiggle(t, { freq: 0.22, amp: 50, seed: 300 + k }), cy: y - 600 * (1 - on), r: f.r });
        f.el.style.opacity = (f.a * on).toFixed(3);
        K.show(f.el);
      });
    },
  });

  // ------------------------------------------------------------------ S5 snap zoom into the glass
  const S5 = {};
  K.Q = P.scrToWorld(K.HOME, 204, 735);            // empty glass below the chat
  K.MACRO_Z = 9;
  K.CAM_MACRO = (z = K.MACRO_Z) => K.look(z, K.Q, [540, 900]);
  K.scene({
    id: 'S5',
    pre: 0, post: 0,
    setup() {
      S5.z0 = 10.92; S5.z1 = 11.4;
      K.blur.push({ from: S5.z0 + 0.1, to: S5.z1 + 0.08, sub: 14, shutter: 0.6 });
      K.cue({ name: 'whoosh_slam', end: S5.z1 - 0.03, gain: -9, pitch: 2 });
      K.cue({ name: 'glass_tap', at: S5.z1, gain: -9, pitch: 5 });
    },
    state(t) {
      const p = ease.accel(clamp((t - S5.z0) / (S5.z1 - S5.z0)));
      const a = { ...K.CAM_KB, zoom: K.CAM_KB.zoom * 1.03 };
      const z = lerp(a.zoom, K.MACRO_Z, p);
      const s0 = K.toScreen(K.Q[0], K.Q[1], { ...a, focus: [540, 835] });
      return { cam: K.look(z, K.Q, [lerp(s0[0], 540, p), lerp(s0[1], 900, p)]), dof: 4 };
    },
    draw() {},                                     // S4 keeps drawing the phone + sausage through the zoom
  });
})();
