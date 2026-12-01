// S11 "The first finger touchscreen? Built in 1965, for air traffic control."
//   Camera pans left along the desk to a small vintage CRT, pushes in until its phosphor screen fills the
//   frame (green phosphor, scanlines, curved edges), radar sweep; a fingertip selects a blip on "air".
//   Tape label "1965 · Royal Radar Establishment, UK". No human figure.
// S12 "Sixty years later, it still can't tell your finger from a sausage."
//   Pull out back to the phone (same position + scale as frame 0). Finger and sausage tap side by side,
//   two identical crosshairs, two meter bars pass, "=" drawn on a sticky note (impact). Then everything
//   returns to the frame-0 layout for the loop.
(function () {
  const { clamp, lerp, ease, bump, wiggle, hash, rand, FPS } = M;
  const P = K.PROPS;
  const SIO = ease.smoothInOut;
  const S = {};
  const CRT = { x: -560, y: 1000, w: 620, h: 540 };
  const SCR = { ox: 60, oy: 60, w: 420, h: 330 };
  // screen-local -> desk
  const scr = (lx, ly) => [CRT.x - CRT.w / 2 + SCR.ox + lx, CRT.y - CRT.h / 2 + SCR.oy + ly];
  const SC = scr(SCR.w / 2, SCR.h / 2);
  const ZF = 6.3;                                    // screen fills the frame (height)
  const BL = [[-40, -36], [34, -48], [30, 28], [-46, 30], [6, 4], [-10, -52]];
  const SEL = 2;

  K.scene({
    id: 'S11',
    pre: 0, post: 0.9,
    setup() {
      const W = K.$('world');
      S.crt = K.reg(K.html(W, 'crt', `
        <div class="bez"><svg class="crtscr" viewBox="0 0 ${SCR.w} ${SCR.h}" width="${SCR.w}" height="${SCR.h}">
          <defs>
            <radialGradient id="phos" cx="50%" cy="50%" r="65%"><stop offset="0" stop-color="#0d3a22"/><stop offset=".7" stop-color="#06210f"/><stop offset="1" stop-color="#020b05"/></radialGradient>
            <radialGradient id="curv" cx="50%" cy="50%" r="72%"><stop offset=".62" stop-color="rgba(0,0,0,0)"/><stop offset="1" stop-color="rgba(0,0,0,.75)"/></radialGradient>
          </defs>
          <rect width="${SCR.w}" height="${SCR.h}" fill="url(#phos)"/>
          <g fill="none" stroke="#5BFF8A" stroke-width="4" opacity=".14"><circle cx="210" cy="165" r="68"/><circle cx="210" cy="165" r="45"/><circle cx="210" cy="165" r="22"/></g>   <!-- phosphor bloom: wide faint stroke (no SVG filter: stale when toggled) -->
          <g fill="none" stroke="#5BFF8A" stroke-width="1.1">
            <circle cx="210" cy="165" r="68" opacity=".55"/><circle cx="210" cy="165" r="45" opacity=".35"/><circle cx="210" cy="165" r="22" opacity=".3"/>
            <path d="M142 165 H278 M210 97 V233" opacity=".3"/>
            <path class="sweep" fill="rgba(91,255,138,.22)" stroke="none"/>
            <path class="sline" stroke="#B6FFC9" stroke-width="1.4"/>
            ${BL.map(() => '<circle class="blip" r="2.6" fill="#B6FFC9" stroke="none"/>').join('')}
            <circle class="sel" r="9" stroke="#FFCF4A" stroke-width="1.4"/>
          </g>
          <rect width="${SCR.w}" height="${SCR.h}" fill="url(#curv)"/>
          <path d="M18 40 Q 30 12 90 10" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="5" stroke-linecap="round"/>
        </svg><div class="scanl"></div></div>
        <div class="knob k1"></div><div class="knob k2"></div><div class="vents"></div>`));
      S.sweep = S.crt.querySelector('.sweep'); S.sline = S.crt.querySelector('.sline');
      S.blips = [...S.crt.querySelectorAll('.blip')]; S.sel = S.crt.querySelector('.sel');
      S.hand = P.makeHand(W, 'hand11');
      S.T = { first: K.w('S11a', 'first'), y1965: 1078 / FPS, air: K.snap(K.w('S11b', 'air')) };
      K.headline('The first<br><span class="y" data-at="34.5">touchscreen?</span>', S.T.first, 34.62);   // gone before the CRT bezel passes behind it
      K.headline('Built in <span class="y" data-at="35.9333">1965.</span>', 35.6, 38.35);
      K.tape('1965 · Royal Radar Establishment, UK', 36.2, 38.35, { x: K.TX, y: 400, size: 32 });
      K.impacts.push({ at: S.T.y1965, strength: 0.6, x: 540, y: 330, shake: 5, shakeFrames: 4, punch: 0.012, rot: 0, aberration: false });
      [
        { name: 'paper_slide', at: 33.28, gain: -14, pitch: -5 },
        { name: 'crt_hum', at: 33.75, gain: -17, dur: 0.9, fade: 0.3 },                // the CRT is already humming as we pan to it
        { name: 'crt_on', at: 34.55, gain: -6 },
        { name: 'crt_hum', at: 34.7, gain: -16, dur: 3.8, fade: 0.5 },
        { name: 'whoosh_slam', end: S.T.y1965, gain: -12 },
        { name: 'impact_click', at: S.T.y1965, gain: -6 },
        { name: 'impact_body', at: S.T.y1965, gain: -6 },
        { name: 'sub_drop', at: S.T.y1965, gain: -8 },
        { name: 'crt_beep', at: S.T.y1965 + 0.02, gain: -6 },
        { name: 'tape_pull', at: 36.18, gain: -12 },
        ...[36.6, 37.95].map((tt) => ({ name: 'radar', at: tt, gain: -13 })),
        { name: 'glass_tap', at: S.T.air, gain: -5, pitch: -2 },
        { name: 'crt_beep', at: S.T.air + 0.04, gain: -8, pitch: 5 },
      ].forEach(K.cue);
    },
    state(t) {
      // pan left to the CRT, then push in until its screen fills the frame
      const pan = SIO(clamp((t - 33.25) / 0.8));   // after the 3D view has eased back to top-down: then one smooth pan left
      const push = SIO(clamp((t - 34.45) / 0.95));
      const a = K.CAM_PHONE(1.0), b = K.look(1.05, [CRT.x, 900], [540, 900]);
      let cam = K.lerpCam(a, b, pan);
      if (push > 0) {
        const z = 1.05 * Math.pow(ZF / 1.05, push) * lerp(1, 1.03, SIO(clamp((t - 35.4) / 3)));
        const s0 = K.toScreen(SC[0], SC[1], { ...b, focus: [540, 835] });
        cam = K.look(z, SC, [lerp(s0[0], 540, push), lerp(s0[1], 940, push)]);
      }
      return { cam, dof: lerp(3, 4, push), crt: clamp((push - 0.55) / 0.4) * 0.8 };
    },
    draw(t) {
      const T = S.T;
      if (t < 34.4) P.drawPhone(K.PH, t, { x: K.HOME.x, y: K.HOME.y, late: 1 });
      if (t > 38.54 + 0.9) return;
      K.place(S.crt, CRT.x, CRT.y);
      S.crt.style.filter = K.shadowCSS(26, 0.45);
      // radar: sweep + blips refreshed by the sweep; the selected blip after the touch
      const ang = t * 2.2 + wiggle(t, { freq: 0.3, amp: 0.12, seed: 9 });
      const cx = 210, cy = 165, R = 68;
      const ax = cx + Math.cos(ang) * R, ay = cy + Math.sin(ang) * R, a2 = ang - 0.6;
      S.sweep.setAttribute('d', `M${cx} ${cy} L${(cx + Math.cos(a2) * R).toFixed(2)} ${(cy + Math.sin(a2) * R).toFixed(2)} A${R} ${R} 0 0 1 ${ax.toFixed(2)} ${ay.toFixed(2)} Z`);
      S.sline.setAttribute('d', `M${cx} ${cy} L${ax.toFixed(2)} ${ay.toFixed(2)}`);
      BL.forEach(([bx, by], k) => {
        const since = (((ang - Math.atan2(by, bx)) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        const sel = k === SEL && t >= T.air;
        S.blips[k].setAttribute('cx', cx + bx); S.blips[k].setAttribute('cy', cy + by);
        S.blips[k].setAttribute('r', sel ? (3.6 + 0.6 * Math.sin(t * 8)).toFixed(2) : '2.6');
        S.blips[k].style.opacity = (sel ? 1 : 0.2 + 0.8 * Math.exp(-since / 1.3)).toFixed(3);
      });
      const [sx, sy] = [cx + BL[SEL][0], cy + BL[SEL][1]];
      if (t >= T.air) {
        const q = K.spring(t - T.air);
        S.sel.setAttribute('cx', sx); S.sel.setAttribute('cy', sy); S.sel.setAttribute('r', lerp(22, 9, q).toFixed(2));
        S.sel.style.opacity = clamp((t - T.air) / 0.06).toFixed(3);
      } else S.sel.style.opacity = 0;
      // fingertip from below selects the blip (scaled to the CRT)
      if (t > 36.55 && t < 38.6) {
        const tip = scr(sx, sy);
        const dir = [-Math.sin(14 * Math.PI / 180) * -1, Math.cos(14 * Math.PI / 180)];
        let d = t < T.air - 0.42 ? lerp(300, 10, K.EASE_OUT(clamp((t - 36.58) / 0.45))) : K.tapDist(t, T.air, { hover: 10, back: 2.5, release: 0.55, lift: 6 });
        d += 400 * K.EASE_IN(clamp((t - 38.12) / 0.4));
        P.drawHand(S.hand, { x: tip[0] + dir[0] * d, y: tip[1] + dir[1] * d, r: -14, s: 0.2, h: d * 0.6 + 1, t, idle: t < T.air - 0.42 && t > 37.0 ? 0.5 : 0 });
      }
    },
  });

  // ------------------------------------------------------------------ S12 finger = sausage, loop
  const S12 = {};
  K.scene({
    id: 'S12',
    pre: 0.1, post: 0,
    setup() {
      const W = K.$('world');
      S12.hand = P.makeHand(W, 'hand12');
      S12.note = K.reg(K.html(W, 'sticky', ''));
      S12.eq = K.makePen(K.$('wtop'), 'equal', '#2A3F8F', { width: 11, seed: 51 });
      S12.crossF = K.makeCross(K.$('wtop'));
      S12.crossS = K.makeCross(K.$('wtop'));
      S12.ripF = K.makeRipple(K.PH.fx); S12.ripS = K.makeRipple(K.PH.fx);
      S12.TPF_L = [K.PH.bubbleC[0][0] - 46, K.PH.bubbleC[0][1]];   // left end of "dinner at 7?": the fist stays clear of the sausage
      S12.TPF = P.scrToWorld(K.HOME, ...S12.TPF_L);
      S12.TPS_L = K.PH.bubbleC[1];                  // the sausage taps "yes": side by side with the finger, never touching it
      S12.TPS = P.scrToWorld(K.HOME, ...S12.TPS_L);
      S12.FDIR = [Math.sin(6 * Math.PI / 180), Math.cos(6 * Math.PI / 180)];   // from below, right hand: clear of the meter and the sausage
      S12.NOTE = [190, 905];
      S12.T = { tapF: 39.62, tapS: 39.88, eq: 1216 / FPS, finger: K.w('S12', 'finger'), sausage: K.w('S12', 'sausage'), out: 42.0, end: K.timing.duration - 1 / FPS };
      K.headline('It still <span class="y" data-at="40.5333">can’t tell.</span>', 39.6, 41.95, { sub: '// test 02 · finger vs sausage', subAt: 39.9 });
      // loop: the hook title (without the keyword, which pops at 1.53 s) is back before the last frame
      K.headline(K.HOOK_TITLE.replace('%AT%', '99'), 42.13, 99, { sub: '// test 01 · capacitive touch', subAt: 42.2 });
      K.impacts.push({ at: S12.T.eq, strength: 0.6, x: 190, y: 905, shake: 5, shakeFrames: 4, punch: 0.012, rot: 0, aberration: false });
      K.blur.push({ from: 38.6, to: 39.45, sub: 10, shutter: 0.55 });
      [
        { name: 'crt_off', at: 38.48, gain: -8 },
        { name: 'whoosh_out', at: 38.5, gain: -12 },
        { name: 'slide_soft', end: S12.T.tapF - 0.1, gain: -13, pan: -0.4 },
        { name: 'glass_tap', at: S12.T.tapF, gain: -4, pan: -0.2 },
        { name: 'glass_tap', at: S12.T.tapS, gain: -4, pan: 0.2, pitch: -2 },
        { name: 'paper_slide', at: 40.1, gain: -11, pan: -0.5 },
        { name: 'pen_equal', at: S12.T.eq, gain: -3, pan: -0.5 },
        { name: 'impact_body', at: S12.T.eq, gain: -8 },
        { name: 'sub_drop', at: S12.T.eq, gain: -10 },
        { name: 'lock', at: S12.T.finger, gain: -12 },
        { name: 'lock', at: S12.T.sausage, gain: -12, pitch: 2 },
        { name: 'slide_soft', at: S12.T.out, gain: -12, pan: -0.4 },
        { name: 'paper_slide', at: S12.T.out + 0.05, gain: -14, pan: -0.6, pitch: 4 },
      ].forEach(K.cue);
    },
    state(t) {
      const T = S12.T;
      // pull out of the CRT back to the phone
      const p = SIO(clamp((t - 38.5) / 1.13));   // overall progress (dof / grade)
      const crtCam = K.look(ZF * 1.03, SC, [540, 940]);
      // zoom out on the CRT first, then pan to the phone (the CRT stays in frame until the phone arrives)
      const pz = SIO(clamp((t - 38.5) / 0.6)), pp = SIO(clamp((t - 38.78) / 0.85));   // long settle overlaps the hand + sausage entries
      const z = Math.exp(lerp(Math.log(ZF * 1.03), Math.log(1.0), pz));
      const Pt = [lerp(SC[0], 540, pp), lerp(SC[1], 835, pp)], St = [540, lerp(940, 835, pp)];
      let cam = p < 1 ? K.look(z, Pt, St) : K.look(1, [540, 835]);
      cam.zoom *= lerp(1, 1.04, SIO(clamp((t - 39.0) / 1.8)));   // slow push-in while they line up
      if (t < 38.5) cam = crtCam;
      // loop: in the last 0.6 s the camera eases to exactly the frame-0 view (breathing/drift cancelled)
      const k = SIO(clamp((t - 41.95) / 0.62));
      if (k > 0) {
        const c0 = K.cam.at(0, { zoom: 1 }), ct = K.cam.at(t, {});
        cam = { zoom: lerp(cam.zoom, c0.zoom / ct.zoom, k), x: lerp(cam.x, c0.x - ct.x, k), y: lerp(cam.y, c0.y - ct.y, k) };
      }
      const v1 = K.signal(t, T.tapF, 0.84, T.out), v2 = K.signal(t, T.tapS, 0.86, T.out);
      return { cam, dof: lerp(4, 3, p), crt: 0.8 * (1 - clamp(p / 0.45)), meter: { on: K.inP(t, 39.5, 0.4) * (1 - K.outP(t, T.out, 0.3)), v: v1, v2 } };
    },
    draw(t) {
      const T = S12.T;
      const dip = K.dip(t, T.tapF) * K.dip(t, T.tapS);
      P.drawPhone(K.PH, t, { x: K.HOME.x, y: K.HOME.y, s: dip, late: 0 });
      // finger (left) + sausage (right)
      let dF = t < T.tapF - 0.42 ? lerp(1000, 46, K.EASE_OUT(clamp((t - 38.72) / (T.tapF - 0.42 - 38.72)))) : K.tapDist(t, T.tapF, { release: 9 });   // entry ends where the tap curve starts
      dF += 1800 * K.EASE_IN(clamp((t - T.out) / 0.36));   // fully out of frame well before the last frame
      const fIdle = t > T.tapF + 0.6 && t < T.out ? 1.5 : 0;
      if (t > 38.7 && t < T.out + 0.4) P.drawHand(S12.hand, { x: S12.TPF[0] + S12.FDIR[0] * dF, y: S12.TPF[1] + S12.FDIR[1] * dF, r: -6, s: 0.7 * (1 + 0.08 * clamp(dF / 300, 0, 1.5)) * dip, h: 4 + 0.55 * dF, t, idle: fIdle });
      let dS;
      if (t < T.tapS - 0.42) dS = lerp(1000, 46, K.EASE_OUT(clamp((t - 38.85) / (T.tapS - 0.42 - 38.85))));
      else if (t < T.out + 0.02) dS = K.tapDist(t, T.tapS, { release: 9 });
      else dS = lerp(0, K.SSTART, K.EASE_OUT(clamp((t - T.out - 0.02) / (T.end - T.out - 0.02))));   // back to the frame-0 pose
      // after the tap it travels back to its frame-0 pose (tip target slides from "yes" to "on it")
      const back = K.EASE_OUT(clamp((t - T.out - 0.02) / (T.end - T.out - 0.02)));
      const ps = K.sausagePose([lerp(S12.TPS[0], K.TAP1[0], back), lerp(S12.TPS[1], K.TAP1[1], back)], dS);
      if (t > 38.83) P.drawSausage(K.SA, { ...ps, s: ps.s * dip, squash: K.squash(t, T.tapS) });
      K.drawRipple(S12.ripF, t, T.tapF, { x: S12.TPF_L[0], y: S12.TPF_L[1], r: 110 });
      K.drawRipple(S12.ripS, t, T.tapS, { x: S12.TPS_L[0], y: S12.TPS_L[1], r: 110 });
      K.drawCross(S12.crossF, t, T.tapF + 1 / FPS, { x: S12.TPF[0], y: S12.TPF[1], pulse: T.finger, out: T.out - 0.02 });
      K.drawCross(S12.crossS, t, T.tapS + 1 / FPS, { x: S12.TPS[0], y: S12.TPS[1], pulse: T.sausage, out: T.out - 0.02 });
      // sticky note slides in, "=" drawn on it on "can't"; slides away for the loop
      if (t > 40.05 && t < T.end + 0.1) {
        const a = K.slide(t, 40.05, 0.45), b = K.EASE_IN(clamp((t - T.out - 0.05) / 0.45));
        const nx = lerp(-260, S12.NOTE[0], a) - 600 * b, ny = S12.NOTE[1];
        K.place(S12.note, nx, ny, { r: lerp(-8, 0, a) });
        S12.note.style.filter = K.shadowCSS(4, 0.38);
        K.drawPen(S12.eq, t, T.eq - 0.12, { x: nx + 4, y: ny + 16, s: 1.2, dur: 0.12 });
      }
    },
  });
})();
