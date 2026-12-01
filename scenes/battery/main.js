// Timeline driver: one continuous shot. The scene that owns time t (timing.json windows)
// provides camera, background state and the battery character; every scene draws its own
// elements inside [from - pre, to + post] so exits can overlap the next scene's entrance.
(function () {
  const { SAFE } = M;
  const owner = (t) => {
    for (let i = B.scenes.length - 1; i >= 0; i--) if (t >= B.scenes[i].from) return B.scenes[i];
    return B.scenes[0];
  };

  window.sceneReady = (async () => {
    await document.fonts.ready;
    await B.load();
    B.buildBattery();
    for (const s of B.scenes) {
      const w = B.win(s.id);
      s.from = w.start; s.to = w.end;
      s.pre = s.pre ?? 0.4; s.post = s.post ?? 0.5;
    }
    for (const s of B.scenes) s.setup();
    B.impacts.sort((a, b) => a.at - b.at);
    window.SCENE = {
      duration: B.timing.duration,
      vo: B.timing.audio,
      impacts: B.impacts,
      sfx: B.sfx,
      motionBlur: B.blur,
    };
    B.cam = new M.Camera({ impacts: B.impacts, breathe: 0.012, tilt: 0 });   // no idle roll: nothing sits tilted
    B.bg = M.createBackground({ impacts: B.impacts, traceTarget: [SAFE.cx, 540] });
    // measure every registered element while no layer has a transform yet, with the real webfont:
    // the weights only start loading once text uses them, so wait for them before measuring
    // (otherwise widths come from the fallback font and B.place centres text off-centre)
    await Promise.all(['400', '500', '700'].map((w) => document.fonts.load(`${w} 100px "Space Grotesk"`)));
    await document.fonts.ready;
    for (const el of B.els) B.fixTracking(el);
    for (const el of B.els) if (el instanceof HTMLElement || el instanceof SVGSVGElement) B.measure(el);
  })();

  window.renderAt = function (t) {
    const ft = M.frameT(t);
    B.hideAll();
    const own = owner(t), ownF = owner(ft);
    const S = own.state(t), SF = ownF.state(ft);
    const c = B.cam.at(t, S.cam || {});
    const cf = B.cam.at(ft, SF.cam || {});
    if (S.focus) c.focus = S.focus;
    if (SF.focus) cf.focus = SF.focus;
    B.bg.draw(t, { ...c, x: c.x + B.bgWhip(t) }, S.bg || {});
    M.applyCamera(c, [B.$('back'), B.$('front'), B.$('fx')]);
    M.applyCamera(cf, [B.$('hud')]);
    const bat = { ...B.batDefaults(), ...(S.bat || {}) };
    const batF = { ...B.batDefaults(), ...(SF.bat || {}) };
    B.drawBattery(t, bat);
    const env = { c, cf, bat, batF, own: own.id, ownF: ownF.id };
    for (const s of B.scenes) if (t >= s.from - s.pre && t < s.to + s.post) s.draw(t, ft, env);
  };
})();
