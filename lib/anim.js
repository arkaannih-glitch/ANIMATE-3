// Animation library. Exposes a global `M`.
// Every function is pure: output depends only on its arguments. No Date,
// Math.random, requestAnimationFrame or CSS animation anywhere in a scene.
(function () {
  const FPS = 30;
  const W = 1080, H = 1920;
  // TikTok safe zone: content centred on the frame (x 540), important content in x 140..940 (symmetric,
  // clear of the right-hand icons), y 220..1450. fit = headline width incl. ±20 px camera margin.
  const SAFE = { left: 140, right: 940, top: 220, bottom: 1450, cx: 540, cy: 835, w: 800, h: 1230, fit: 760 };
  const COLORS = {
    bg: '#0B0F1A', text: '#F5F7FA', yellow: '#FFD60A', cyan: '#3DDCFF', red: '#FF4D4D', green: '#3DDC84',
  };

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const invLerp = (a, b, x) => clamp((x - a) / (b - a));
  // Progress of t through [start, start + dur], clamped 0..1.
  const prog = (t, start, dur) => clamp((t - start) / dur);

  // ---------------------------------------------------------------------------
  // Cubic-bezier easing (same maths as CSS cubic-bezier). Newton + bisection.
  // ---------------------------------------------------------------------------
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (u) => ((ax * u + bx) * u + cx) * u;
    const sy = (u) => ((ay * u + by) * u + cy) * u;
    const dx = (u) => (3 * ax * u + 2 * bx) * u + cx;
    return function (p) {
      if (p <= 0) return 0;
      if (p >= 1) return 1;
      let u = p;
      for (let i = 0; i < 8; i++) {
        const err = sx(u) - p;
        if (Math.abs(err) < 1e-7) return sy(u);
        const d = dx(u);
        if (Math.abs(d) < 1e-6) break;
        u -= err / d;
      }
      let lo = 0, hi = 1;
      u = p;
      for (let i = 0; i < 40; i++) {
        const x = sx(u);
        if (Math.abs(x - p) < 1e-7) break;
        if (x < p) lo = u; else hi = u;
        u = (lo + hi) / 2;
      }
      return sy(u);
    };
  }

  // The house curves. Pick from these; never use linear for visible motion.
  const ease = {
    snap: bezier(0.2, 0.9, 0.1, 1),            // very fast start, long soft landing (UI pops, arrivals)
    snappyOut: bezier(0.16, 1, 0.3, 1),        // fast out, gentle settle (most entrances)
    smoothInOut: bezier(0.65, 0, 0.35, 1),     // camera moves, morphs, travel between two rests
    gentle: bezier(0.45, 0.05, 0.55, 0.95),    // slow ambient drifts
    accel: bezier(0.55, 0, 0.9, 0.35),         // builds up speed (fills, risers)
    slam: bezier(0.75, 0, 0.95, 0.4),          // accelerates INTO an impact; pair with a spring settle
    exit: bezier(0.7, 0, 0.84, 0),             // leaves the frame, accelerating
    anticipate: bezier(0.6, -0.45, 0.4, 1),    // dips backwards first, then commits
    overshoot: bezier(0.34, 1.45, 0.64, 1),    // small overshoot past 1 then back
  };

  // ---------------------------------------------------------------------------
  // Spring physics (analytic damped harmonic oscillator, so it is exact and
  // deterministic at any t). Returns progress from `from` to `to`.
  //   stiffness k, damping c, mass m, initial velocity v (in units of (to-from)/s)
  // ---------------------------------------------------------------------------
  function spring(t, opts = {}) {
    const { stiffness = 180, damping = 14, mass = 1, velocity = 0, from = 0, to = 1 } = opts;
    if (t <= 0) return from;
    const w0 = Math.sqrt(stiffness / mass);
    const zeta = damping / (2 * Math.sqrt(stiffness * mass));
    const y0 = 1, v0 = -velocity; // displacement form: y = remaining distance (1 -> 0)
    let y;
    if (zeta < 1) {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      y = Math.exp(-zeta * w0 * t) * (y0 * Math.cos(wd * t) + ((v0 + zeta * w0 * y0) / wd) * Math.sin(wd * t));
    } else if (zeta === 1) {
      y = Math.exp(-w0 * t) * (y0 + (v0 + w0 * y0) * t);
    } else {
      const s = Math.sqrt(zeta * zeta - 1);
      const r1 = -w0 * (zeta - s), r2 = -w0 * (zeta + s);
      const B = (v0 - r1 * y0) / (r2 - r1);
      const A = y0 - B;
      y = A * Math.exp(r1 * t) + B * Math.exp(r2 * t);
    }
    return from + (to - from) * (1 - y);
  }
  // Impulse that starts at 0, kicks to ~1 and rings back to 0 (squash, punch-in, recoil).
  function bump(t, opts = {}) {
    if (t <= 0) return 0;
    const { stiffness = 300, damping = 14 } = opts;
    // spring from 0 to 0 with initial velocity, normalised so the first peak is ~1
    const w0 = Math.sqrt(stiffness), zeta = damping / (2 * w0);
    const wd = w0 * Math.sqrt(Math.max(1e-6, 1 - zeta * zeta));
    const tPeak = Math.atan2(wd, zeta * w0) / wd;
    const f = (x) => Math.exp(-zeta * w0 * x) * Math.sin(wd * x);
    return f(t) / f(tPeak);
  }
  const springs = {
    snappy: { stiffness: 420, damping: 28 },   // quick, ~4% overshoot
    pop: { stiffness: 320, damping: 17 },      // UI pop, visible overshoot
    bouncy: { stiffness: 220, damping: 11 },   // playful, 2-3 wobbles
    gentle: { stiffness: 110, damping: 17 },   // heavy objects, camera
    slam: { stiffness: 900, damping: 34 },     // stiff settle after impacts
  };

  // ---------------------------------------------------------------------------
  // Deterministic randomness + Perlin noise
  // ---------------------------------------------------------------------------
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hash = (n, seed = 0) => mulberry32((Math.imul(n | 0, 374761393) + Math.imul(seed | 0, 668265263)) | 0)();
  const rand = (n, seed, a = 0, b = 1) => lerp(a, b, hash(n, seed));

  const fade = (f) => f * f * f * (f * (f * 6 - 15) + 10);
  // 1D Perlin gradient noise, roughly -1..1
  function perlin(x, seed = 0) {
    const i = Math.floor(x), f = x - i;
    const g0 = hash(i, seed) * 2 - 1, g1 = hash(i + 1, seed) * 2 - 1;
    return 2 * lerp(g0 * f, g1 * (f - 1), fade(f));
  }
  // 2D Perlin noise, roughly -1..1
  function perlin2(x, y, seed = 0) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const g = (ix, iy, dx, dy) => {
      const a = hash(ix * 73856093 ^ iy * 19349663, seed) * Math.PI * 2;
      return Math.cos(a) * dx + Math.sin(a) * dy;
    };
    const u = fade(xf), v = fade(yf);
    return 1.4 * lerp(
      lerp(g(xi, yi, xf, yf), g(xi + 1, yi, xf - 1, yf), u),
      lerp(g(xi, yi + 1, xf, yf - 1), g(xi + 1, yi + 1, xf - 1, yf - 1), u), v);
  }
  // Organic wiggle: fractal Perlin. freq in Hz, amp in output units.
  function wiggle(t, { freq = 0.5, amp = 1, octaves = 2, seed = 0 } = {}) {
    let v = 0, a = 1, f = freq, norm = 0;
    for (let o = 0; o < octaves; o++) {
      v += perlin(t * f + o * 17.31, seed + o * 101) * a;
      norm += a; a *= 0.5; f *= 2.03;
    }
    return (v / norm) * amp;
  }

  // ---------------------------------------------------------------------------
  // Timing helpers
  // ---------------------------------------------------------------------------
  // Start times for n items. `each` = gap, `from` = 'start'|'end'|'center'|'edges',
  // `jitter` = fraction of `each` randomised so the rhythm is never mechanical.
  function stagger(n, { start = 0, each = 0.04, from = 'start', jitter = 0.25, seed = 7 } = {}) {
    const out = [];
    const mid = (n - 1) / 2;
    for (let i = 0; i < n; i++) {
      let order;
      if (from === 'end') order = n - 1 - i;
      else if (from === 'center') order = Math.abs(i - mid);
      else if (from === 'edges') order = mid - Math.abs(i - mid);
      else order = i;
      out.push(start + order * each + (hash(i, seed) - 0.5) * jitter * each);
    }
    return out;
  }

  // Keyframe track. keys: [[time, value, easeIntoThisKey?], ...]; values may be numbers or arrays.
  function track(t, keys) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let k = 1; k < keys.length; k++) {
      const [t1, v1, e = ease.smoothInOut] = keys[k];
      const [t0, v0] = keys[k - 1];
      if (t <= t1) {
        const p = e((t - t0) / (t1 - t0));
        return Array.isArray(v0) ? v0.map((a, j) => lerp(a, v1[j], p)) : lerp(v0, v1, p);
      }
    }
    return keys[keys.length - 1][1];
  }

  // ---------------------------------------------------------------------------
  // Colour + DOM helpers
  // ---------------------------------------------------------------------------
  // '#rrggbb' or 'rgb(r,g,b)' -> [r, g, b]
  const hex = (h) => (h.startsWith('rgb')
    ? h.match(/[\d.]+/g).slice(0, 3).map(Number)
    : h.replace('#', '').match(/\w\w/g).map((x) => parseInt(x, 16)));
  function mix(a, b, p) {
    const A = hex(a), B = hex(b);
    return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], clamp(p)))).join(',')})`;
  }
  // Multi-stop colour ramp: stops [[pos, '#hex'], ...]
  function ramp(p, stops) {
    for (let i = 1; i < stops.length; i++) {
      if (p <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], invLerp(stops[i - 1][0], stops[i][0], p));
    }
    return stops[stops.length - 1][1];
  }
  const rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };

  const f2 = (x) => (Math.abs(x) < 1e-4 ? 0 : x).toFixed(3);
  // set(el, {x, y, s, sx, sy, r, o}) — writes transform + opacity in one go.
  function set(el, { x = 0, y = 0, s = 1, sx = 1, sy = 1, r = 0, o } = {}) {
    el.style.transform = `translate(${f2(x)}px,${f2(y)}px) rotate(${f2(r)}deg) scale(${f2(s * sx)},${f2(s * sy)})`;
    if (o !== undefined) el.style.opacity = clamp(o).toFixed(3);
  }

  // Shrink an element's font-size until its TEXT fits maxWidth. Call once at setup.
  // Measures the ink extent with a Range, so it works for fixed-width boxes too
  // (scrollWidth never drops below the box width).
  function textWidth(el) {
    const r = document.createRange();
    r.selectNodeContents(el);
    return r.getBoundingClientRect().width;
  }
  function fitText(el, maxWidth, maxSize) {
    let size = maxSize || parseFloat(getComputedStyle(el).fontSize);
    el.style.fontSize = size + 'px';
    el.style.whiteSpace = 'nowrap';
    while (textWidth(el) > maxWidth && size > 10) {
      size -= 2;
      el.style.fontSize = size + 'px';
    }
    return size;
  }

  // Split text into per-character inline-block spans (spaces kept as gaps).
  function splitChars(el) {
    const text = el.textContent;
    el.textContent = '';
    const chars = [];
    for (const ch of text) {
      const s = document.createElement('span');
      s.textContent = ch === ' ' ? ' ' : ch;
      s.style.display = 'inline-block';
      el.append(s);
      if (ch !== ' ') chars.push(s);
    }
    return chars;
  }

  // Centre time of the video frame being rendered (set by the renderer before every
  // sub-frame). Use it for anything that must NOT get motion blur, e.g. numbers:
  // const ft = M.frameT(t). Falls back to t in the browser preview.
  const frameT = (t) => (typeof window.__frameT === 'number' ? window.__frameT : t);

  window.M = {
    frameT,
    FPS, W, H, SAFE, COLORS,
    clamp, lerp, invLerp, prog, bezier, ease, spring, bump, springs,
    mulberry32, hash, rand, perlin, perlin2, wiggle, stagger, track,
    mix, ramp, rgba, set, textWidth, fitText, splitChars,
  };
})();
