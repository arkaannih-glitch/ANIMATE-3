// S7 — Not killing, aging. "You're not killing your phone. You're just aging it faster than you need to."
// Locked camera, the type does the work (rhythm contrast). KILLING slams in, gets struck through on
// "just" and falls away; AGING rises into its slot on "aging". The battery comes out of the
// toggle's ring burst and settles big under the type; on "aging" it pinches into an hourglass
// (same character, its fill becomes the sand), flips on "faster" and the sand rushes down.
(function () {
  const { ease, spring, bump, springs, clamp, lerp, prog, track, wiggle, mix, set, SAFE, FPS } = M;
  const S = {};
  const HG = { x: SAFE.cx, y: 1085, s: 0.9 };
  const Y = { l1: 300, l2: 470, l3: 652 };

  B.scene({
    id: 'S7',
    pre: 0, post: 0.3,
    setup() {
      const T = (S.T = {
        burst: Math.round(this.from * FPS) / FPS,
        youre: B.seg.S7.start + 0.05,
        not: B.w('S7', 'not'),
        killing: Math.round(B.w('S7', 'killing') * FPS) / FPS,
        phone: B.w('S7', 'phone'),
        just: B.sub('S7', 0),
        aging: Math.round(B.w('S7', 'aging') * FPS) / FPS,
        faster: Math.round(B.w('S7', 'faster') * FPS) / FPS,
        out: B.seg.S7.end,
      });
      const front = B.$('front');
      const head = (txt, size, color, extra = '') => B.reg(B.el('div', { class: 'item t-head', style: `font-size:${size}px;color:${color};white-space:nowrap;text-shadow:0 ${Math.round(size * 0.05)}px 0 rgba(4,6,12,.55);${extra}` }, front, txt));
      S.l1a = head('', 96, '#F5F7FA');
      S.l1a.innerHTML = '<span style="display:inline-block">YOU’RE</span> <span style="display:inline-block">NOT</span>';
      S.l1aW = [...S.l1a.querySelectorAll('span')];
      S.l1b = head('YOU’RE JUST', 96, '#F5F7FA');
      S.kill = head('KILLING', 210, 'var(--red)', 'letter-spacing:-0.03em');
      S.aging = head('AGING', 210, 'var(--yellow)', 'letter-spacing:-0.03em');
      S.l3a = head('YOUR PHONE', 96, '#F5F7FA');
      S.l3b = head('', 96, '#F5F7FA');
      S.l3b.innerHTML = 'IT <span style="display:inline-block;color:var(--yellow);transform-origin:0 80%">FASTER</span>';
      S.faster = S.l3b.querySelector('span');
      for (const el of [S.kill, S.aging]) M.fitText(el, 820, 210);
      const fx = B.$('fxsvg');
      S.strike = B.reg(B.el('path', { d: `M${SAFE.cx - 390} 0 L${SAFE.cx + 390} 0`, fill: 'none', stroke: '#FFD60A', 'stroke-width': 26, 'stroke-linecap': 'round' }, fx));
      S.ring = B.reg(B.el('circle', { fill: 'none', stroke: '#3DDCFF' }, fx));
      S.stream = B.reg(B.el('path', { fill: 'none', stroke: '#FFD60A', 'stroke-linecap': 'round' }, B.bat.overlay));

      B.impacts.push(
        { at: T.burst, strength: 0.35, x: B.knobScreen[0], y: B.knobScreen[1], punch: 0, aberration: false },
        { at: T.killing, strength: 0.3, x: SAFE.cx, y: Y.l2, shake: 6, shakeFrames: 3, punch: 0.015, flash: false, aberration: false },
        { at: T.aging, strength: 0.25, x: SAFE.cx, y: Y.l2, punch: 0.012, flash: false, aberration: false },
      );
      B.blur.push({ from: T.just - 0.05, to: T.just + 0.6, sub: 12, shutter: 0.5 }, { from: T.faster, to: T.faster + 0.35, sub: 12, shutter: 0.5 });
      [
        { name: 'impact_click', at: T.burst, gain: -2 },       // ring burst needs a clear transient
        { name: 'impact_body', at: T.burst, gain: -11, pitch: 4 },
        { name: 'pop_big', at: T.burst, gain: -9, pitch: 4 },
        { name: 'whoosh_out', at: T.burst, gain: -12 },
        { name: 'whoosh_tiny', at: T.youre, gain: -14 },
        { name: 'blip', at: T.not, gain: -13, vary: 0.4 },
        { name: 'whoosh_slam', end: T.killing, gain: -7 },
        { name: 'impact_click', at: T.killing, gain: -3 },
        { name: 'impact_body', at: T.killing, gain: -7 },
        { name: 'whoosh_tiny', at: T.phone, gain: -14, pitch: 2 },
        { name: 'whoosh_slam', end: T.just + 0.1, gain: -7, pitch: 5 },
        { name: 'zap_small', at: T.just + 0.1, gain: -11 },
        { name: 'whoosh_out', at: T.just + 0.18, gain: -10, pitch: -3 },
        { name: 'whoosh_in', end: T.aging, gain: -10 },
        { name: 'pop_big', at: T.aging, gain: -5 },
        { name: 'tick', at: T.faster, gain: -10 },
        { name: 'whoosh_in', end: T.faster + 0.25, gain: -11, pitch: 4 },
        ...[0.3, 0.38, 0.46, 0.54, 0.62].map((d, i) => ({ name: 'tick', at: T.faster + d, gain: -18, pitch: 6 + i, vary: 0.4 })),
        { name: 'whoosh_out', at: T.out, gain: -12 },
      ].forEach(B.cue);
    },

    state(t) {
      const T = S.T;
      // emerges from the ring burst at the knob and grows into place
      const rise = spring(t - T.burst, { stiffness: 150, damping: 17 });
      const K = B.knobScreen;
      const pinch = spring(t - T.aging, { stiffness: 220, damping: 15 });
      const flip = spring(t - T.faster, { stiffness: 230, damping: 15 });
      // the fill (level 0.47) becomes the sand heap resting in the lower chamber when it pinches;
      // after the flip that chamber is on top and the sand rushes down ("faster")
      const f2 = ease.snappyOut(prog(t, T.faster + 0.25, 0.7));
      const sand = t < T.aging + 0.06 ? null
        : t < T.faster + 0.15 ? { top: 0, bot: 1, flipped: false }
        : { top: f2, bot: 1 - f2, flipped: true };
      const breath = 0.012 * Math.sin((t - T.burst) * 2 * Math.PI * 0.8) * clamp(rise);
      const bat = {
        cx: lerp(K[0], HG.x, rise), cy: lerp(K[1], HG.y, rise), s: lerp(0.4, HG.s, rise) * (1 + breath),
        r: 180 * flip + lerp(-25, 0, clamp(rise)), pinch: 0.78 * pinch, capOut: clamp(pinch * 1.5),
        level: 0.47, fill: '#FFD60A', sand, line: '#F5F7FA', strokePx: 13, ticks: 0, wave: 4,
        sx: 1 + 0.08 * bump(t - T.aging, { stiffness: 380, damping: 14 }),
      };
      const cam = { zoom: 1, rot: track(t, [[T.just, 0], [T.just + 0.15, 1, ease.snappyOut], [T.just + 0.6, 0, ease.smoothInOut]]) };   // roll only during the strike
      const bg = { mood: 0.2 };
      return { cam, bat, bg };
    },

    draw(t, ft, env) {
      const T = S.T;
      const out = (i) => ease.exit(prog(t, T.out - 0.05 + i * 0.05, 0.25));
      // ring burst where the toggle knob vanished
      const rp = prog(t, T.burst, 0.45);
      if (rp > 0 && rp < 1) {
        S.ring.setAttribute('cx', B.knobScreen[0].toFixed(1)); S.ring.setAttribute('cy', B.knobScreen[1].toFixed(1));
        S.ring.setAttribute('r', (90 + 650 * ease.snappyOut(rp)).toFixed(1));
        S.ring.setAttribute('stroke-width', (24 * (1 - rp) + 1).toFixed(1));
        S.ring.style.opacity = (1 - rp).toFixed(3);
        B.show(S.ring);
      }
      // line 1: YOU'RE NOT -> (flip) YOU'RE JUST
      const flip1 = ease.smoothInOut(prog(t, T.just - 0.04, 0.18));
      if (t >= T.youre - 0.05 && flip1 < 0.5) {
        S.l1aW.forEach((el, i) => {
          const at = i ? T.not : T.youre;
          const q = spring(t - at, { stiffness: 300, damping: 17 });
          set(el, { y: (1 - q) * 60, o: clamp((t - at) * 12) });
        });
        B.place(S.l1a, SAFE.cx, Y.l1, { sy: 1 - 2 * flip1 });
      }
      if (flip1 >= 0.5) B.place(S.l1b, SAFE.cx, Y.l1 - 60 * out(0), { sy: 2 * flip1 - 1, o: 1 - out(0) });
      // KILLING: slam, strike-through on "just", falls away
      if (t >= T.killing - 0.12 && t < T.just + 0.9) {
        const p = clamp((t - (T.killing - 0.12)) / 0.12);
        const sq = bump(t - T.killing, { stiffness: 520, damping: 15 });
        const fall = Math.max(0, t - (T.just + 0.1));   // overlaps the strike: no stall
        B.place(S.kill, SAFE.cx, Y.l2 + 0.5 * 4200 * fall * fall, {
          s: lerp(1.8, 1, ease.slam(p)), sx: 1 + 0.07 * sq, sy: 1 - 0.12 * sq, r: 32 * ease.accel(clamp(fall / 0.5)), o: clamp(p * 4),
        });
        const sp = ease.snappyOut(prog(t, T.just - 0.02, 0.14));
        if (sp > 0) {
          const L = 780 * sp;
          S.strike.setAttribute('d', `M${SAFE.cx - 390} 0 L${(SAFE.cx - 390 + L).toFixed(1)} -26`);
          S.strike.setAttribute('transform', `translate(0 ${(Y.l2 + 10 + 0.5 * 4200 * fall * fall).toFixed(1)}) rotate(${(32 * ease.accel(clamp(fall / 0.5))).toFixed(2)} ${SAFE.cx} 0)`);
          B.show(S.strike);
        }
      }
      // AGING rises into the empty slot
      if (t >= T.aging - 0.2) {
        const q = spring(t - (T.aging - 0.2), { stiffness: 240, damping: 14 });
        B.place(S.aging, SAFE.cx, lerp(Y.l2 + 160, Y.l2, q) - 60 * out(1), { s: lerp(0.7, 1, q), o: clamp(q * 2) * (1 - out(1)) });
      }
      // line 3: YOUR PHONE -> (flip on "faster") IT FASTER
      const flip3 = ease.smoothInOut(prog(t, T.faster - 0.08, 0.16));
      if (t >= T.phone - 0.1 && flip3 < 0.5) {
        const q = spring(t - T.phone, { stiffness: 300, damping: 17 });
        B.place(S.l3a, SAFE.cx, Y.l3, { y: (1 - q) * 60, sy: 1 - 2 * flip3, o: clamp((t - T.phone) * 12) });
      }
      if (flip3 >= 0.5) {
        const st = bump(t - T.faster - 0.08, { stiffness: 380, damping: 12 });
        set(S.faster, { sx: 1 + 0.16 * st, sy: 1 - 0.1 * st });
        B.place(S.l3b, SAFE.cx, Y.l3 - 60 * out(2), { sy: 2 * flip3 - 1, o: 1 - out(2) });
      }
      // sand stream through the neck while flowing
      const b = env.bat;
      const flowing = t > T.faster + 0.25 && t < T.faster + 0.9;
      if (flowing && b.sand) {
        const end = 102 + 230 * b.sand.top;
        S.stream.setAttribute('d', `M200 346 L200 ${end.toFixed(1)}`);
        S.stream.setAttribute('stroke-width', ((14 / b.s) * 0.9).toFixed(2));
        B.show(S.stream);
      }
    },
  });
})();
