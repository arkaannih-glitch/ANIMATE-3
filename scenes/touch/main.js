// Timeline driver: one continuous shot, one camera. The scene that owns time t provides the
// camera move, background state and colour grade; every scene draws its own elements inside
// [from - pre, to + post] so exits overlap the next entrance (no empty frames, no cuts).
(function () {
  const { SAFE, clamp, lerp } = M;
  // owner windows (s): boundaries sit in the VO gaps (timing.md)
  const WIN = {
    S1: [0, 2.35], S2: [2.35, 4.05], S3: [4.05, 8.06], S4: [8.06, 10.58], S5: [10.58, 11.4],
    S6: [11.4, 15.53], S7: [15.53, 18.85], S8: [18.85, 24.86], S9: [24.86, 29.96], S10: [29.96, 33.46],
    S11: [33.46, 38.54], S12: [38.54, 42.6],
  };
  K.WIN = WIN;
  const owner = (t) => {
    for (let i = K.scenes.length - 1; i >= 0; i--) if (t >= K.scenes[i].from) return K.scenes[i];
    return K.scenes[0];
  };

  // phosphor grade: identity -> green monochrome (S11)
  const ID = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];
  const L = [0.2126, 0.7152, 0.0722];
  const PH = [...L.map((v) => v * 0.28), 0, 0.0, ...L.map((v) => v * 1.12), 0, 0.02, ...L.map((v) => v * 0.5), 0, 0.0, 0, 0, 0, 1, 0];
  let gradeOn = null;
  function applyGrade(g, beam) {
    const stage = K.$('stage');
    if (g > 0.001) {
      K.$('phosM').setAttribute('values', ID.map((v, i) => lerp(v, PH[i], g).toFixed(4)).join(' '));
      if (gradeOn !== true) { stage.style.filter = 'url(#phos)'; gradeOn = true; }
    } else if (gradeOn !== false) { stage.style.filter = ''; gradeOn = false; }
    K.$('crt').style.opacity = (0.85 * g).toFixed(3);
    const b = K.$('beam');
    if (beam != null && beam > -0.1 && beam < 1.1) {
      b.style.opacity = '1';
      b.style.transform = `translateY(${(beam * 2060 - 140).toFixed(1)}px)`;
    } else b.style.opacity = '0';
  }

  window.sceneReady = (async () => {
    await K.load();
    await Promise.all(['400', '500', '700'].map((w) => document.fonts.load(`${w} 100px "Space Grotesk"`)));
    await document.fonts.ready;
    for (const s of K.scenes) { [s.from, s.to] = WIN[s.id]; s.pre = s.pre ?? 0.5; s.post = s.post ?? 0.5; }
    for (const s of K.scenes) s.setup();
    K.impacts.sort((a, b) => a.at - b.at);
    window.SCENE = {
      duration: K.timing.duration,
      vo: K.timing.audio,
      impacts: K.impacts,
      sfx: K.sfx,
      motionBlur: K.blur,
      post: { bloom: 0.1, bloomThreshold: 0.8, grain: 3.5, vignette: 0.36 },   // text must never glow
    };
    K.cam = new M.Camera({ impacts: K.impacts, breathe: 0.012, tilt: 0, drift: 5 });
    K.bg = M.createBackground({ impacts: K.impacts, traceTarget: [SAFE.cx, 900] });
    // front depth layer (z 1.15): a few soft motes drifting up, always present (secondary motion)
    K.motes = Array.from({ length: 16 }, (_, i) => ({
      el: K.el('circle', { fill: i % 3 ? '#3DDCFF' : '#F5F7FA', filter: 'url(#glow5)' }, K.$('fs')),
      x0: M.rand(i, 201, 60, 1020), y0: M.rand(i, 202, 0, 2000), sp: M.rand(i, 203, 22, 55), r: M.rand(i, 204, 3, 7.5), a: M.rand(i, 205, 0.18, 0.42),
    }));
    K.measureText();
  })();

  window.renderAt = function (t) {
    const ft = M.frameT(t);
    K.hideAll();
    const own = owner(t), ownF = owner(ft);
    const S = own.state(t), SF = ownF.state(ft);
    const c = K.cam.at(t, S.cam || {});
    const cf = K.cam.at(ft, SF.cam || {});
    K.bg.draw(t, c, S.bg || {});
    M.applyCamera(c, [K.$('world'), K.$('front')]);
    M.applyCamera(cf, [K.$('txt')]);
    applyGrade(S.grade || 0, S.beam);
    const env = { c, cf, own: own.id, S };
    for (const s of K.scenes) if (t >= s.from - s.pre && t < s.to + s.post) s.draw(t, ft, env);
    for (const [i, m] of K.motes.entries()) {
      const y = ((m.y0 - t * m.sp + M.wiggle(t, { freq: 0.2, amp: 30, seed: 300 + i })) % 2040 + 2040) % 2040 - 60;
      m.el.setAttribute('cx', (m.x0 + M.wiggle(t, { freq: 0.25, amp: 40, seed: 400 + i })).toFixed(1));
      m.el.setAttribute('cy', y.toFixed(1));
      m.el.setAttribute('r', m.r.toFixed(1));
      m.el.style.opacity = (m.a * (0.7 + 0.3 * Math.sin(t * 1.7 + i))).toFixed(3);
    }
    K.drawText(ft);
  };
})();
