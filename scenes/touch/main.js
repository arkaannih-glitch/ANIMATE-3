// Timeline driver: one continuous shot over one desk, one camera. The scene that owns time t
// provides camera, depth of field and meter state; every scene draws its own elements inside
// [from - pre, to + post] so exits overlap the next entrance (no empty frames, no cuts).
(function () {
  const { clamp, lerp } = M;
  const WIN = {
    S1: [0, 2.35], S2: [2.35, 3.92], S3: [3.92, 7.95], S4: [7.95, 10.58], S5: [10.58, 11.6],   // windows start with their camera moves
    S6: [11.6, 15.3], S7: [15.3, 18.85], S8: [18.85, 24.86], S9: [24.86, 29.96], S10: [29.96, 33.2],
    S11: [33.2, 38.54], S12: [38.54, 42.6],
  };
  K.WIN = WIN;
  const owner = (t) => {
    for (let i = K.scenes.length - 1; i >= 0; i--) if (t >= K.scenes[i].from) return K.scenes[i];
    return K.scenes[0];
  };
  // TOUCH SIGNAL meter visibility: one continuous function of t (slides in / out, never blinks at a scene change)
  const METER_WIN = [[0.45, 3.68], [11.9, 13.75], [19.2, 33.0], [39.5, 42.0]];   // out before the camera pans away
  K.meterOn = (t) => METER_WIN.reduce((a, [i, o]) => Math.max(a, K.EASE_OUT(clamp((t - i) / 0.4)) * (1 - K.EASE_IN(clamp((t - o) / 0.32)))), 0);
  // world -> screen for the text layer (camera of the frame, depth 1)
  K.toScreen = (x, y, c = K.CF) => [c.focus[0] + c.x + c.zoom * (x - c.focus[0]), c.focus[1] + c.y + c.zoom * (y - c.focus[1])];

  window.sceneReady = (async () => {
    await K.load();
    await Promise.all([['TInter', 500], ['TInter', 700], ['TInter', 800], ['TMono', 400], ['TMono', 500]].map(([f, w]) => document.fonts.load(`${w} 60px ${f}`, 'Aa·–1965')));
    await document.fonts.ready;
    K.DESK.build();
    for (const s of K.scenes) { [s.from, s.to] = WIN[s.id]; s.pre = s.pre ?? 0.5; s.post = s.post ?? 0.5; }
    K.makeMeter();
    for (const s of K.scenes) s.setup();
    K.$('world').append(K.$('wtop'));
    // every gradient / pattern / filter lives in one always-rendered <defs>: resources inside elements
    // that get display:none can come back stale in Chromium (history-dependent pixels)
    const gd = K.$('gdefs-d');
    for (const d of [...document.querySelectorAll('#stage defs')]) if (d !== gd) while (d.firstChild) gd.append(d.firstChild);                 // overlays (crosshairs, pen marks on objects) above every object
    K.impacts.sort((a, b) => a.at - b.at);
    window.SCENE = {
      duration: K.timing.duration, vo: K.timing.audio, impacts: K.impacts, sfx: K.sfx, motionBlur: K.blur,
      post: { bloom: 0, grain: 5, vignette: 0.22, aberration: 0 },   // no flash, no CA, thin luma grain
    };
    K.cam = new M.Camera({ impacts: K.impacts, breathe: 0.012, tilt: 0, drift: 5 });
    // measure text boxes with the real fonts (no transform yet)
    for (const h of K.heads) h.el._wh = [h.el.offsetWidth, h.el.offsetHeight];
  })();

  window.renderAt = function (t) {
    t = Math.max(0, t);                               // frame 0's blur sub-samples start before 0: hold the first moment
    const ft = Math.max(0, M.frameT(t));
    K.T_NOW = t;
    K.hideAll();
    const own = owner(t), ownF = owner(ft);
    const S = own.state(t), SF = ownF.state(ft);
    const c = K.cam.at(t, S.cam || {});
    const cf = K.cam.at(ft, SF.cam || {});
    K.C = c; K.CF = cf;
    M.applyCamera(c, [K.$('mat'), K.$('props'), K.$('world'), K.$('front')]);
    M.applyCamera(cf, [K.$('txt')]);
    K.STACK.reset();                                  // desk planes back to 2D unless a 3D scene maps them
    K.DESK.draw(t, { dof: S.dof ?? 0 });
    K.$('lamp').style.opacity = clamp(K.lamp(t)).toFixed(3);
    const cr = K.$('crtfx');
    cr.style.opacity = (S.crt || 0).toFixed(3);
    const env = { c, cf, own: own.id, S };
    for (const s of K.scenes) if (t >= s.from - s.pre && t < s.to + s.post) s.draw(t, ft, env);
    K.drawHeads(ft);
    K.drawTapes(ft);
    const mv = SF.meter || {};
    K.drawMeter(ft, { on: K.meterOn(ft), v: mv.v ?? 0, v2: mv.v2 ?? null });
  };
})();
