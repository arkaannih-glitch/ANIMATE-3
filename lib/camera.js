// Virtual camera with per-layer parallax. Requires lib/anim.js.
//
//   const cam = new M.Camera({ impacts: SCENE.impacts });
//   const c = cam.at(t, { zoom, x, y, rot });     // base move from the scene (keyframes)
//   M.applyCamera(c, [worldLayer, fxLayer]);      // DOM layers carry data-z (depth)
//   bg.draw(t, c);                                 // canvas layers use their own depths
//
// Depth z: 0 = infinitely far (never moves), 1 = the focal plane (content),
// >1 = in front of the camera focus (foreground FX). A layer at depth z gets
// zoom 1 + (zoom - 1) * z, and pan / rotation / shake scaled by z.
(function () {
  const { wiggle, bump, FPS, SAFE } = M;

  class Camera {
    constructor({
      focus = [SAFE.cx, SAFE.cy],
      breathe = 0.012,        // idle zoom breathing (fraction), keeps the frame alive
      drift = 6,              // idle pan wander (px)
      tilt = 0.25,            // idle rotation wander (deg)
      impacts = [],           // [{ at, shake: px, shakeFrames, punch: zoom fraction, rot: deg }]
      seed = 3,
    } = {}) {
      Object.assign(this, { focus, breathe, drift, tilt, impacts, seed });
    }

    // Returns { zoom, x, y, rot } for time t, base = scene-authored move.
    at(t, base = {}) {
      let zoom = base.zoom ?? 1, x = base.x ?? 0, y = base.y ?? 0, rot = base.rot ?? 0;
      const s = this.seed;
      // breathing: slow sine + Perlin, never fully periodic
      zoom *= 1 + this.breathe * (0.6 * Math.sin(t * 2 * Math.PI / 5.3) + 0.4 * wiggle(t, { freq: 0.23, seed: s }));
      x += wiggle(t, { freq: 0.18, amp: this.drift, seed: s + 1 });
      y += wiggle(t, { freq: 0.15, amp: this.drift, seed: s + 2 });
      rot += wiggle(t, { freq: 0.12, amp: this.tilt, seed: s + 3 });

      for (const im of this.impacts) {
        const dt = t - im.at;
        if (dt < 0) continue;
        // punch-in: instant kick, spring settle
        if (im.punch) zoom *= 1 + im.punch * bump(dt, { stiffness: 260, damping: 16 });
        // shake: alternating offsets for `shakeFrames` frames, decaying
        const frames = im.shakeFrames ?? 4;
        const win = frames / FPS;
        if (im.shake && dt < win) {
          const env = Math.pow(1 - dt / win, 1.6);
          const ph = dt * FPS * Math.PI; // half a cycle per frame -> direction flips every frame
          x += im.shake * env * Math.cos(ph + 0.4);
          y += im.shake * 0.8 * env * Math.sin(ph * 1.3 + 1.1);
          rot += (im.rot ?? 0.6) * env * Math.sin(ph * 0.9);
        }
      }
      return { zoom, x, y, rot, focus: this.focus };
    }
  }

  // Camera transform as seen by a layer at depth z.
  function layerView(cam, z) {
    return {
      zoom: 1 + (cam.zoom - 1) * z,
      x: cam.x * z,
      y: cam.y * z,
      rot: cam.rot * Math.min(z, 1.2),
      focus: cam.focus,
    };
  }

  function cssFor(cam, z) {
    const v = layerView(cam, z);
    const [fx, fy] = v.focus;
    return `translate(${(fx + v.x).toFixed(3)}px,${(fy + v.y).toFixed(3)}px) rotate(${v.rot.toFixed(4)}deg) `
      + `scale(${v.zoom.toFixed(5)}) translate(${-fx}px,${-fy}px)`;
  }

  // Apply to DOM layers; each reads its depth from data-z (default 1).
  function applyCamera(cam, layers) {
    for (const el of layers) {
      el.style.transformOrigin = '0 0';
      el.style.transform = cssFor(cam, parseFloat(el.dataset.z ?? '1'));
    }
  }

  // Apply the same view to a 2D canvas context (call inside save/restore).
  function applyCameraCtx(ctx, cam, z) {
    const v = layerView(cam, z);
    const [fx, fy] = v.focus;
    ctx.translate(fx + v.x, fy + v.y);
    ctx.rotate((v.rot * Math.PI) / 180);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-fx, -fy);
  }

  Object.assign(M, { Camera, layerView, applyCamera, applyCameraCtx });
})();
