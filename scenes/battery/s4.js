// S4 — Two years later. "That's why your two-year-old phone is dead by lunch."
// The whip pan carries S3 out and brings "2 YEARS LATER" in, past the same (now older) battery:
// dim and slumped. One number at a time: BATTERY HEALTH counts 100 -> 71% on "two-year-old"
// and clears; then the battery itself drains to 1% (its last red sliver blinks) on "dead", and a
// 12:30 clock takes the health block's place on "lunch". The battery stays upright and alive
// (breathing, pulsing red glow, trembling sliver). Exit: every S4 element leaves fast (slide /
// scale, motion-blurred) while the battery turns into S5's white outline (match cut).
(function () {
  const { ease, spring, bump, springs, clamp, lerp, prog, track, wiggle, mix, SAFE, FPS } = M;
  const S = {};
  const POS = { x: SAFE.cx, y: 860, s: 0.98 };          // same spot as S3: the whip passes the battery
  const ROW = { lbl: 1206, bar: 1274, num: 1374 };      // health block, then the clock in its place

  B.scene({
    id: 'S4',
    pre: 0.25, post: 0.3,
    setup() {
      const T = (S.T = {
        land: B.whipSpan()[1],
        two: B.w('S4', 'two-year-old'),
        dead: Math.round(B.w('S4', 'dead') * FPS) / FPS,
        lunch: Math.round(B.w('S4', 'lunch') * FPS) / FPS,
        exit: this.to - 0.16,                            // S4 elements leave fast in the last 0.16 s
      });
      T.out = this.to - 0.2;                             // battery -> S5's white outline (match cut)
      T.hOut = T.dead - 0.32;                            // health block clears before the battery % shows
      T.blinks = [T.dead + 0.3, T.dead + 0.58, T.dead + 0.84];
      const grp = B.group('S4').front;                   // rides in with the whip pan
      S.title = B.reg(B.el('div', { class: 'item t-head', style: 'font-size:100px;letter-spacing:0.02em;color:#F5F7FA;text-shadow:0 8px 0 rgba(4,6,12,.5)' }, grp));
      S.title.innerHTML = '<span style="color:var(--yellow)">2 YEARS</span> LATER';
      M.fitText(S.title, 820, 100);
      const front = B.$('front');
      S.hLbl = B.reg(B.el('div', { class: 'item t-label label', style: 'font-size:52px;color:#F5F7FA' }, front, 'BATTERY HEALTH'));
      S.hBar = B.reg(B.el('svg', { class: 'item', viewBox: '0 0 760 60', style: 'width:760px;height:60px;overflow:visible' }, front));
      B.el('rect', { x: 4, y: 8, width: 752, height: 44, rx: 22, fill: 'none', stroke: 'rgba(245,247,250,.35)', 'stroke-width': 6 }, S.hBar);
      S.hFill = B.el('rect', { x: 14, y: 18, width: 732, height: 24, rx: 12 }, S.hBar);
      S.clock = B.reg(B.el('svg', { class: 'item', viewBox: '0 0 120 120', style: 'width:150px;height:150px;overflow:visible' }, front));
      B.el('circle', { cx: 60, cy: 60, r: 48, fill: '#121A2E', stroke: '#F5F7FA', 'stroke-width': 10 }, S.clock);
      S.hHand = B.el('path', { d: 'M60 60 V34', stroke: '#F5F7FA', 'stroke-width': 9, 'stroke-linecap': 'round' }, S.clock);
      S.mHand = B.el('path', { d: 'M60 60 V22', stroke: '#FFD60A', 'stroke-width': 7, 'stroke-linecap': 'round' }, S.clock);
      S.health = (t) => track(t, [[T.two, 1], [T.two + 0.45, 0.71, ease.accel]]);

      B.blur.push({ from: T.exit - 0.02, to: this.to + 0.02, sub: 18, shutter: 0.6 });
      B.impacts.push(
        { at: T.dead, strength: 0.3, x: POS.x, y: POS.y, shake: 6, shakeFrames: 3, punch: 0.015, flash: false, aberration: false },
      );
      [
        { name: 'impact_click', at: T.land - 0.03, gain: -11 },
        { name: 'impact_body', at: T.land - 0.03, gain: -16, pitch: 3 },
        { name: 'blip', at: T.land + 0.1, gain: -13 },
        ...[0, 0.12, 0.24, 0.36].map((d, i) => ({ name: 'blip', at: T.two + d, gain: -13, pitch: -i * 2, vary: 0.3 })),
        { name: 'whoosh_tiny', at: T.hOut, gain: -13, pitch: -3 },
        { name: 'zap_small', at: T.dead, gain: -9, pitch: -8 },
        { name: 'impact_body', at: T.dead, gain: -12, pitch: -2 },
        ...T.blinks.map((b) => ({ name: 'blip', at: b, gain: -12, pitch: -12, dur: 0.09 })),
        { name: 'pop', at: T.lunch, gain: -8 },
        { name: 'tick', at: T.lunch + 0.12, gain: -14 },
        { name: 'whoosh_out', at: T.exit - 0.04, gain: -12 },
      ].forEach(B.cue);
    },

    state(t) {
      const T = S.T;
      const out = ease.smoothInOut(prog(t, T.out, this.to - T.out));
      const cam = { zoom: lerp(1, 1.04, ease.gentle(prog(t, this.from, T.out - this.from))) };   // S5 starts at 1.04
      const drain = ease.accel(prog(t, T.hOut, 0.2));   // drains while the health block leaves: 71% -> 1% with nothing in between
      const blink = T.blinks.reduce((a, b) => a + bump(t - b, { stiffness: 500, damping: 20 }), 0);
      // tired but upright: dim, slightly slumped (squash, no tilt); sags more as health drops and on "dead";
      // alive: breathes (+-1.5%), red glow pulses on the outline, the last red sliver trembles and blinks.
      // straightens in the exit, landing exactly on S5's first state
      const age = ease.smoothInOut(prog(t, this.from - 0.1, 0.5));
      const sag = 0.5 * ease.smoothInOut(prog(t, T.two, 0.6)) + 0.5 * spring(t - T.dead, springs.gentle);
      const ws = B.whipSpeed(t);
      const bat = {
        cx: POS.x - 70 * ws, cy: lerp(POS.y, 850, out), s: lerp(POS.s, 0.85, out) * (1 + 0.015 * Math.sin((t - this.from) * 2 * Math.PI * 0.7) * ease.smoothInOut(prog(t, T.land, 0.4)) * (1 - out)),   // breathing starts after the whip
        sy: lerp(1 - 0.03 * age - 0.045 * sag, 1, out) * (1 - 0.04 * ws),
        sx: (1 + 0.02 * sag * (1 - out)) * (1 + 0.1 * ws),
        r: 0,
        level: lerp(lerp(0.52, 0.05, drain), 0, out),
        // the red sliver pulses slowly and flashes on the blinks; the 1% number stays white
        fill: mix(mix('#FFD60A', '#FF4D4D', drain), '#FFB0B0', drain * clamp(0.25 + 0.25 * Math.sin(t * 2 * Math.PI * 0.9) + clamp(blink))),
        line: mix(mix('#F5F7FA', '#FF4D4D', 0.4 * drain), '#F5F7FA', out),
        dim: lerp(0.55 - 0.35 * drain, 0, out),
        glow: drain * (0.55 + 0.35 * Math.sin((t - T.dead) * 2 * Math.PI * 0.8)) * (1 - out),
        capOut: 0, ticks: 0, strokePx: lerp(13, 12, out), wave: lerp(3, 7, drain) * (1 - out),
      };
      const bg = { mood: lerp(lerp(0.8, 0.75, B.whip(t)), 0.4, out), night: 1 - B.whip(t), beat: 0.4 * blink };
      return { cam, bat, bg };
    },

    draw(t, ft, env) {
      const T = S.T;
      // the title rides in with the whip pan on a spring: overshoots a little and settles,
      // so the motion never stops dead after the pan
      const arrive = spring(t - B.whipSpan()[0] - 0.02, { stiffness: 120, damping: 15 });
      B.shiftGroup('S4', B.WHIP_W * (1 - arrive));
      // fast exit (motion-blurred): title flies up, clock spins away, 1% shrinks into the battery,
      // 12:30 drops out of frame; nothing fades over the next scene
      const out = ease.accel(prog(t, T.exit, 0.16));
      B.place(S.title, SAFE.cx, 330 - 520 * out, { o: out < 1 ? 1 : 0 });
      // 1) battery health block on "two-year-old", clears before the battery shows its own %
      const hOut = ease.exit(prog(t, T.hOut, 0.2));
      if (t >= T.two - 0.1 && hOut < 1) {
        const k2 = spring(t - T.two + 0.1, springs.snappy);
        B.wipe(S.hLbl, k2, 'center'); B.wipe(S.hBar, k2, 'left');
        B.place(S.hLbl, SAFE.cx, ROW.lbl, { y: 24 * (1 - k2) - 40 * hOut, o: 1 - hOut });
        B.place(S.hBar, SAFE.cx, ROW.bar, { y: 24 * (1 - k2) - 40 * hOut, sx: 1 - 0.3 * hOut, o: 1 - hOut });
        const h = S.health(t);
        S.hFill.setAttribute('width', (732 * h).toFixed(1));
        S.hFill.setAttribute('fill', mix('#3DDC84', '#FF4D4D', clamp((1 - h) / 0.29)));
      }
      const hOutF = ease.exit(prog(ft, T.hOut, 0.2));
      if (ft >= T.two - 0.05 && hOutF < 1) {
        const h = S.health(ft);
        const k3 = spring(ft - T.two + 0.05, springs.pop);
        B.hudSet('s4health', { text: `${Math.round(h * 100)}%`, x: SAFE.cx, y: ROW.num - 40 * hOutF, size: 110,
          color: mix('#F5F7FA', '#FF4D4D', clamp((1 - h) / 0.29)), s: lerp(0.5, 1, k3) * (1 - 0.3 * hOutF), o: clamp(k3 * 2) * (1 - hOutF) });
      }
      // 2) the battery's own % inside it: already 1% (drained while the health block left), steady white (sharp)
      const pIn = T.hOut + 0.2;                          // right after the health number is gone
      if (ft >= pIn && ft < this.to) {
        const b = env.batF;
        const [x, y] = B.batToWorld(b, 200, 362);
        const k = spring(ft - pIn, springs.pop);
        const o1 = ease.accel(prog(ft, T.exit, 0.12));
        B.hudSet('s4one', { text: '1%', x, y, size: 250, color: '#FFFFFF', shadow: 'strong',
          s: 0.42 * b.s * lerp(0.6, 1, k) * (1 - o1), o: clamp(k * 3) * (o1 < 1 ? 1 : 0) });
      }
      // 3) 12:30 on "lunch", in the health block's place: hands spin like a time-lapse, then lock
      if (t >= T.lunch - 0.35) {
        const spin = ease.snappyOut(prog(t, T.lunch - 0.35, 0.4));
        S.hHand.setAttribute('transform', `rotate(${(lerp(-200, 15, spin)).toFixed(1)} 60 60)`);
        S.mHand.setAttribute('transform', `rotate(${(lerp(-2400, 180, spin)).toFixed(1)} 60 60)`);
        const kc = spring(t - T.lunch + 0.35, springs.pop);
        B.place(S.clock, SAFE.cx + 290 + 380 * out, 620 - 200 * out, { s: lerp(0.4, 1, kc) * (1 - 0.6 * out), r: (1 - kc) * -20 + 160 * out, o: clamp(kc * 3) * (out < 1 ? 1 : 0) });
      }
      if (ft >= T.lunch && ft < this.to) {
        const kn = spring(ft - T.lunch, springs.pop);
        const o2 = ease.accel(prog(ft, T.exit, 0.16));
        // the punchline: big, bright white with a thin glow, a small pop exactly on "lunch",
        // full until the exit starts, then drops out of the frame
        B.hudSet('s4clock', { text: '12:30', x: SAFE.cx, y: 1300 + 760 * o2, size: 275, color: '#F5F7FA', shadow: 'glow',
          s: lerp(0.7, 1, kn), o: (ft >= T.lunch ? 1 : 0) * (o2 < 1 ? 1 : 0) });
      }
    },
  });
})();
