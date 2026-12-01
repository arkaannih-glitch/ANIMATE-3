// Reusable layered background with a mood parameter. Requires lib/anim.js and lib/camera.js.
//
//   const bg = M.createBackground({ impacts: SCENE.impacts, traceTarget: [510, 760] });
//   ... in renderAt: bg.draw(t, cam, { mood, flow, beat, rays, raysAt })
//
// Per-frame state (all optional, all 0..1, computed by the scene from t so it stays pure):
//   mood    0 = safe (navy / cyan / purple)  ->  1 = danger (wine / red / magenta)
//   flow    light pulses running along the PCB traces into traceTarget (charging)
//   beat    heartbeat envelope: red blob + traces brighten in sync
//   rays    light rays behind a headline, centred on raysAt [x, y]
//   night   0 = normal sky -> 1 = night (darker, blobs shift to deep blue, dot grid twinkles as stars)
//
// Layers back to front (parallax depth z):
//   base     z=0     deep vertical gradient, mood-tinted, + soft centre lift + bottom glow
//   blobs    z=0.25  3 large blurred light blobs floating (+ red beat blob in danger mood)
//   traces   z=0.4   PCB circuit traces (straight + 45° bends + solder pads), pulses
//   grid     z=0.5   dot grid drifting diagonally, shockwave on impact
//   rays     z=0.9   light rays behind the headline (additive)
//   sparks   z=0.8   small electric sparks rising, denser in the lower half
//   flash    screen  one radial flash per impact
// Tuned to read on a phone at normal brightness while staying well below text contrast.
(function () {
  const { W, H, FPS, clamp, lerp, hash, rand, perlin, perlin2, wiggle, mix, rgba, ease, applyCameraCtx, SAFE, mulberry32 } = M;

  const DEFAULTS = {
    gridSpacing: 54,
    gridDot: 2.6,
    gridAlpha: 0.2,
    gridDrift: [11, 13],   // px/s diagonal (speed is noise-modulated)
    sparks: 64,
    traces: 18,
    traceTarget: [SAFE.cx, SAFE.cy],
    traceAlpha: 0.16,
    blobs: [
      //  safe colour  -> danger colour, alpha, radius, home position, float amplitude
      { safe: '#3B1F73', danger: '#6B1B5A', alpha: 0.62, r: 720, x: 250, y: 560, amp: 170, freq: 0.05, seed: 11 },
      { safe: '#3DDCFF', danger: '#FF4D4D', alpha: 0.15, r: 640, x: 820, y: 1260, amp: 190, freq: 0.06, seed: 23 },
      { safe: '#1C3C86', danger: '#5A0F1E', alpha: 0.55, r: 780, x: 600, y: 1700, amp: 150, freq: 0.045, seed: 37 },
    ],
  };

  // Octilinear PCB trace from S to E: straight run, then a 45° run.
  function route(S, E, r) {
    const dx = E[0] - S[0], dy = E[1] - S[1];
    const adx = Math.abs(dx), ady = Math.abs(dy);
    const pts = [S];
    if (adx > ady) {
      const run = adx - ady, k = r() * 0.6 + 0.2;           // split the straight run around the bend
      pts.push([S[0] + Math.sign(dx) * run * k, S[1]]);
      pts.push([S[0] + Math.sign(dx) * run * k + Math.sign(dx) * ady, E[1]]);
    } else {
      const run = ady - adx, k = r() * 0.6 + 0.2;
      pts.push([S[0], S[1] + Math.sign(dy) * run * k]);
      pts.push([E[0], S[1] + Math.sign(dy) * run * k + Math.sign(dy) * adx]);
    }
    pts.push(E);
    const segs = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      segs.push(l);
      total += l;
    }
    return { pts, segs, total };
  }
  function pointAt(tr, s) {
    s = clamp(s, 0, tr.total);
    for (let i = 0; i < tr.segs.length; i++) {
      if (s <= tr.segs[i] || i === tr.segs.length - 1) {
        const u = tr.segs[i] ? s / tr.segs[i] : 0;
        const [a, b] = [tr.pts[i], tr.pts[i + 1]];
        return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
      }
      s -= tr.segs[i];
    }
    return tr.pts[tr.pts.length - 1];
  }
  function strokeRange(ctx, tr, s0, s1) {
    s0 = clamp(s0, 0, tr.total); s1 = clamp(s1, 0, tr.total);
    if (s1 <= s0) return;
    ctx.beginPath();
    const p0 = pointAt(tr, s0);
    ctx.moveTo(p0[0], p0[1]);
    let acc = 0;
    for (let i = 0; i < tr.segs.length; i++) {
      const end = acc + tr.segs[i];
      if (end > s0 && acc < s1) ctx.lineTo(...pointAt(tr, Math.min(end, s1)));
      acc = end;
    }
    ctx.stroke();
  }

  function createBackground(userOpts = {}) {
    const o = { ...DEFAULTS, ...userOpts };
    const impacts = o.impacts || [];
    const stage = document.getElementById('stage');
    const canvas = document.createElement('canvas');
    canvas.id = 'bg';
    canvas.width = W; canvas.height = H;
    stage.prepend(canvas);
    if (new URLSearchParams(location.search).has('safe')) {
      const g = document.createElement('div');
      g.className = 'safe-guide';
      stage.append(g);
    }
    // software canvas: an accelerated one becomes a composited layer, which pulls the camera-zoomed
    // content above it into compositing, where Chromium reuses raster scales between frames
    // (history-dependent pixels). willReadFrequently keeps everything in one repainted layer.
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    // PCB traces: from the frame edges into ports around traceTarget (deterministic)
    const traces = [];
    {
      const r = mulberry32(4242);
      const [tx, ty] = o.traceTarget;
      for (let k = 0; k < o.traces; k++) {
        const th = (k / o.traces) * Math.PI * 2 + (r() - 0.5) * 0.25;
        const port = [tx + Math.cos(th) * 250, ty + Math.sin(th) * 370];
        // start: walk outwards along the same direction until outside the frame
        const far = [tx + Math.cos(th) * 1400, ty + Math.sin(th) * 1700];
        const start = [clamp(far[0], -30, W + 30), clamp(far[1], -30, H + 30)];
        const tr = route(start, port, r);
        tr.rate = 0.75 + r() * 0.6;
        tr.phase = r();
        traces.push(tr);
      }
    }

    const impactEnv = (t, decay, minStrength = 0) => {
      let v = 0;
      for (const im of impacts) {
        const dt = t - im.at;
        if (dt >= 0 && (im.strength ?? 1) >= minStrength) v += (im.strength ?? 1) * Math.exp(-dt / decay);
      }
      return v;
    };

    function base(st) {
      const m = st.mood, nt = st.night;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, mix(mix('#111A30', '#22101F', m), '#070B1C', nt));
      g.addColorStop(0.45, mix(mix('#0B0F1A', '#140A15', m), '#060915', nt));
      g.addColorStop(1, mix(mix('#080C16', '#100812', m), '#04060E', nt));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const lift = ctx.createRadialGradient(SAFE.cx, SAFE.cy, 0, SAFE.cx, SAFE.cy, 900);
      lift.addColorStop(0, rgba(m > 0.5 ? '#2A1424' : '#18213E', 0.6));
      lift.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lift;
      ctx.fillRect(0, 0, W, H);
    }

    function blobs(t, cam, st) {
      const boost = 1 + 0.9 * impactEnv(t, 0.45);
      ctx.save();
      applyCameraCtx(ctx, cam, 0.25);
      const draw = (x, y, r, col, a) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rgba(col, a));
        g.addColorStop(0.5, rgba(col, a * 0.45));
        g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g;
        ctx.fillRect(-200, -200, W + 400, H + 400);
      };
      for (const b of o.blobs) {
        const x = b.x + wiggle(t, { freq: b.freq, amp: b.amp, seed: b.seed });
        const y = b.y + wiggle(t, { freq: b.freq * 0.8, amp: b.amp, seed: b.seed + 1 });
        const r = b.r * (1 + 0.08 * Math.sin(t * 0.7 + b.seed));
        const col = mix(mix(b.safe, b.danger, st.mood), '#1A2A6C', st.night * 0.7).match(/\d+/g).map(Number);
        const hex = '#' + col.map((v) => v.toString(16).padStart(2, '0')).join('');
        draw(x, y, r, hex, Math.min(0.9, b.alpha * boost * (1 - 0.35 * st.night)));
      }
      // red heartbeat blob behind the content, only in danger mood
      if (st.mood > 0.01) {
        const a = st.mood * (0.12 + 0.3 * st.beat);
        draw(SAFE.cx + wiggle(t, { freq: 0.1, amp: 40, seed: 91 }), 860, 620 * (1 + 0.08 * st.beat), '#FF4D4D', a);
      }
      // bottom glow keeps the lower half alive (nothing important lives below y 1450)
      const bg = ctx.createRadialGradient(SAFE.cx, 1820, 0, SAFE.cx, 1820, 1000);
      const bc = st.mood > 0.5 ? '#B0245A' : '#1D6FA0';
      bg.addColorStop(0, rgba(bc, 0.26 + 0.08 * st.beat));
      bg.addColorStop(1, rgba(bc, 0));
      ctx.fillStyle = bg;
      ctx.fillRect(-200, 900, W + 400, H);
      ctx.restore();
    }

    function circuits(t, cam, st) {
      ctx.save();
      applyCameraCtx(ctx, cam, 0.4);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const line = mix('#3DDCFF', '#FF4D4D', st.mood);
      const lineRGB = line.match(/\d+/g).join(',');
      const a = o.traceAlpha * (1 + 0.9 * st.beat * st.mood);
      ctx.strokeStyle = `rgba(${lineRGB},${a.toFixed(3)})`;
      ctx.lineWidth = 3;
      for (const tr of traces) {
        ctx.beginPath();
        ctx.moveTo(...tr.pts[0]);
        for (const p of tr.pts.slice(1)) ctx.lineTo(...p);
        ctx.stroke();
      }
      // solder pads: ring at the port + at the bend
      ctx.fillStyle = `rgba(${lineRGB},${(a * 1.6).toFixed(3)})`;
      for (const tr of traces) {
        for (const p of [tr.pts[tr.pts.length - 1], tr.pts[2]]) {
          ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(p[0], p[1], 2.8, 0, Math.PI * 2); ctx.fill();
        }
      }
      // charging pulses: accelerate along the trace into the port (never linear)
      if (st.flow > 0.01) {
        ctx.globalCompositeOperation = 'lighter';
        traces.forEach((tr, k) => {
          for (let j = 0; j < 2; j++) {
            const p = (t * tr.rate * (0.6 + 0.8 * st.flow) + tr.phase + j * 0.5) % 1;
            const s = tr.total * ease.accel(p);
            const fadeIn = clamp(p * 6) * clamp((1 - p) * 10);
            const al = st.flow * fadeIn;
            for (const [w, aa, len] of [[9, 0.12, 170], [4, 0.55, 120], [2.5, 0.95, 40]]) {
              ctx.strokeStyle = `rgba(${lineRGB},${(aa * al).toFixed(3)})`;
              ctx.lineWidth = w;
              strokeRange(ctx, tr, s - len, s);
            }
            const [hx, hy] = pointAt(tr, s);
            ctx.fillStyle = `rgba(245,247,250,${(0.9 * al).toFixed(3)})`;
            ctx.beginPath(); ctx.arc(hx, hy, 4.5, 0, Math.PI * 2); ctx.fill();
          }
        });
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.restore();
    }

    function grid(t, cam, st) {
      const sp = o.gridSpacing;
      const drift = t + wiggle(t, { freq: 0.15, amp: 1.6, seed: 71 });
      const ox = (((drift * o.gridDrift[0]) % sp) + sp) % sp, oy = (((drift * o.gridDrift[1]) % sp) + sp) % sp;
      ctx.save();
      applyCameraCtx(ctx, cam, 0.5);
      for (let gy = -3; gy * sp < H + 3 * sp; gy++) {
        for (let gx = -3; gx * sp < W + 3 * sp; gx++) {
          let x = gx * sp + ox, y = gy * sp + oy;
          const wave = 0.6 + 0.4 * perlin2(x * 0.004 + t * 0.12, y * 0.004 - t * 0.08, 5);
          const ex = Math.min(x, W - x) / 260, ey = Math.min(y, H - y) / 340;
          let a = o.gridAlpha * wave * clamp(Math.min(ex, ey), 0.3, 1);
          let rad = o.gridDot;
          if (st.night > 0.01 && hash(gx * 131 + gy * 7919, 77) < 0.09) {
            // stars: a sparse subset of grid dots twinkles at night
            const tw = 0.5 + 0.5 * Math.sin(t * rand(gx * 31 + gy, 78, 2, 5) + gx * 1.7 + gy);
            a += st.night * (0.25 + 0.5 * tw);
            rad += st.night * 0.8 * tw;
          }
          for (const im of impacts) {
            const dt = t - im.at;
            if (dt < 0 || dt > 1.1) continue;
            const ix = im.x ?? SAFE.cx, iy = im.y ?? SAFE.cy;
            const dx = x - ix, dy = y - iy, d = Math.hypot(dx, dy) || 1;
            const ringR = 1700 * (1 - Math.pow(1 - dt / 1.1, 2.4));
            const k = Math.exp(-Math.pow((d - ringR) / 70, 2)) * (1 - dt / 1.1) * (im.strength ?? 1);
            x += (dx / d) * 10 * k; y += (dy / d) * 10 * k;
            a += 0.4 * k; rad += 1.6 * k;
          }
          ctx.fillStyle = `rgba(245,247,250,${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    function rays(t, cam, st) {
      if (!(st.rays > 0.005)) return;
      const [cx, cy] = st.raysAt || [SAFE.cx, SAFE.cy];
      ctx.save();
      applyCameraCtx(ctx, cam, 0.9);
      ctx.globalCompositeOperation = 'lighter';
      const n = 22;
      const rot = 0.05 * t + wiggle(t, { freq: 0.1, amp: 0.08, seed: 33 });
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + rot + (hash(i, 61) - 0.5) * 0.12;
        const half = rand(i, 62, 0.012, 0.034);
        const len = rand(i, 63, 900, 1400);
        const a = st.rays * rand(i, 64, 0.06, 0.14) * (0.75 + 0.25 * perlin(t * 0.8 + i, 65));
        const g = ctx.createRadialGradient(cx, cy, 90, cx, cy, len);
        g.addColorStop(0, `rgba(255,224,120,${a.toFixed(3)})`);
        g.addColorStop(1, 'rgba(255,224,120,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang - half) * len, cy + Math.sin(ang - half) * len);
        ctx.lineTo(cx + Math.cos(ang + half) * len, cy + Math.sin(ang + half) * len);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    function sparks(t, cam, st) {
      const frame = Math.round(t * FPS);
      const step = Math.floor(frame / 3); // spark shape re-crackles every 3 frames
      ctx.save();
      applyCameraCtx(ctx, cam, 0.8);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const lift = 1 + 1.6 * impactEnv(t, 0.5, 0.5);
      const warm = st.mood * 0.75;
      for (let i = 0; i < o.sparks; i++) {
        const lower = i % 3 === 0;                         // a third live only in the lower half
        const speed = rand(i, 1, 26, 70);
        const span = lower ? H * 0.55 + 160 : H + 160;
        const climb = t * speed * lift + wiggle(t, { freq: 0.35, amp: 34, seed: i + 300 });
        const y = H + 80 - ((((climb + rand(i, 2) * span) % span) + span) % span);
        const x = rand(i, 3, 40, W - 40) + wiggle(t, { freq: 0.3, amp: 28, seed: i + 50 });
        const centre = 1 - 0.5 * Math.exp(-Math.pow((x - SAFE.cx) / 260, 2)) * (y < 1450 ? 1 : 0);
        const flicker = 0.55 + 0.45 * perlin(t * 6 + i * 3.1, 9);
        const a = rand(i, 4, 0.3, 0.7) * flicker * centre;
        const len = rand(i, 5, 6, 13);
        const col = hash(i, 6) < 0.78 ? mix('#3DDCFF', '#FF4D4D', warm) : 'rgb(245,247,250)';
        ctx.strokeStyle = col.replace('rgb(', 'rgba(').replace(')', `,${a.toFixed(3)})`);
        ctx.lineWidth = rand(i, 7, 1.8, 3);
        ctx.beginPath();
        let px = x, py = y;
        ctx.moveTo(px, py);
        for (let s = 0; s < 3; s++) {
          const ang = -Math.PI / 2 + (hash(step * 31 + s, i + 90) - 0.5) * 2.2;
          px += Math.cos(ang) * len; py += Math.sin(ang) * len;
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    function flash(t) {
      for (const im of impacts) {
        const dt = t - im.at;
        if (dt < 0 || dt > 0.6 || !(im.flash ?? true)) continue;
        const k = (im.strength ?? 1) * Math.exp(-dt / 0.11);
        const ix = im.x ?? SAFE.cx, iy = im.y ?? SAFE.cy;
        const g = ctx.createRadialGradient(ix, iy, 0, ix, iy, 1300);
        g.addColorStop(0, `rgba(255,236,170,${(0.32 * k).toFixed(3)})`);
        g.addColorStop(0.4, `rgba(255,90,120,${(0.12 * k).toFixed(3)})`);
        g.addColorStop(1, 'rgba(11,15,26,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
    }

    return {
      canvas,
      traces,
      draw(t, cam, state = {}) {
        const st = { mood: 0, flow: 0, beat: 0, rays: 0, night: 0, ...state };
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = 'source-over';
        base(st);
        blobs(t, cam, st);
        circuits(t, cam, st);
        grid(t, cam, st);
        rays(t, cam, st);
        sparks(t, cam, st);
        flash(t);
      },
    };
  }

  M.createBackground = createBackground;
})();
