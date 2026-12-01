// S5 — The sweet spot (wow 2). "The sweet spot? Keep it somewhere between 20 and 80 percent."
// "SWEET SPOT?" on the words; on "Keep it" the battery lies down and its body BENDS into a
// 0-100 gauge (same path, deformed). "20" and "80" pop exactly when spoken, the 20-80 zone
// sweeps green, the needle settles inside it. Mood returns to safe.
(function () {
  const { ease, spring, bump, springs, clamp, lerp, prog, track, wiggle, mix, SAFE, FPS } = M;
  const S = {};
  const GAUGE = { x: SAFE.cx, y: 1210, s: 0.76 };     // 0.76: 20/80 sit off the arc and still inside x 140..940      // world position of the gauge centre (hub)
  const START = { x: SAFE.cx, y: 850, s: 0.85 };

  // battery state for a bend amount m in [0,1]; mid = world point of the body middle
  const G = (B.gauge = {});
  G.GAUGE = GAUGE;
  G.R1 = B.bendInfo(1).R;                               // arc radius (local) when fully bent
  G.mid1 = [GAUGE.x, GAUGE.y - G.R1 * GAUGE.s];         // body middle when fully bent
  G.phi = (v) => -1.55 + (3.1 * v) / 100;               // gauge value -> local arc angle
  // horizontal centroid (local x) of the deformed outline, rotated by r: lets the bend stay
  // centred on screen instead of swinging to one side mid-morph
  const SAMPLE = Array.from({ length: 48 }, (_, i) => -B.GEO.BODY.hh + (2 * B.GEO.BODY.hh * i) / 47);
  const centroidX = (m, r) => {
    const a = (r * Math.PI) / 180;
    let sx = 0;
    for (const dy of SAMPLE) {
      const [x, y] = B.deform(0, dy, { bend: m });
      sx += (x - 200) * Math.cos(a) - (y - 320) * Math.sin(a);
    }
    return sx / SAMPLE.length;
  };
  G.bat = (m, mid, s) => {
    const r = -90 * m;
    const a = (r * Math.PI) / 180;
    // element centre = mid - R(r) * (0, 26 s)   (body middle is 26 local units below the centre)
    const cx = mid[0] + 26 * s * Math.sin(a), cy = mid[1] - 26 * s * Math.cos(a);
    // keep the shape's centroid on mid.x during the bend (zero correction at m = 0 and m = 1)
    const corr = (centroidX(m, r) - centroidX(1, -90) * m) * s;
    return { cx: cx - corr, cy, s, r, bend: m, capOut: clamp(m * 2.2) };
  };
  G.local = (rho, v) => {                               // local coords of a point on the bent gauge
    const bi = B.bendInfo(1);
    const f = G.phi(v);
    return [bi.acx + rho * Math.cos(f), B.GEO.CY + rho * Math.sin(f)];
  };

  B.scene({
    id: 'S5',
    pre: 0.3, post: 0,
    setup() {
      const T = (S.T = {
        the: B.seg.S5.start + 0.04,
        sweet: B.w('S5', 'sweet'),
        q: B.w('S5', 'spot') + 0.12,
        keep: B.w('S5', 'Keep'),
        between: B.w('S5', 'between'),
        v20: Math.round(B.w('S5', '20') * FPS) / FPS,
        v80: Math.round(B.w('S5', '80') * FPS) / FPS,
        out: B.seg.S5.end,
      });
      T.morph = T.keep;
      const front = B.$('front');
      S.the = B.reg(B.el('div', { class: 'item t-label label', style: 'font-size:54px;color:#F5F7FA' }, front, 'THE'));
      S.ss = B.reg(B.el('div', { class: 'item t-hero', style: 'font-size:150px;color:var(--yellow);text-shadow:0 10px 0 rgba(4,6,12,.55);white-space:nowrap' }, front));
      S.ss.innerHTML = 'SWEET SPOT<span style="display:inline-block;color:#F5F7FA;transform-origin:50% 80%">?</span>';
      M.fitText(S.ss, 820, 150);
      S.qm = S.ss.querySelector('span');
      // gauge overlay in battery-local coords (rotates with the battery)
      const ov = B.bat.overlay;
      S.ov = B.reg(B.el('g', {}, ov));
      S.zone = B.el('path', { fill: 'none', stroke: '#3DDC84', 'stroke-width': 46 }, S.ov);
      S.ticks = Array.from({ length: 11 }, (_, i) => {
        const [x0, y0] = G.local(430, i * 10), [x1, y1] = G.local(i % 5 === 0 ? 470 : 455, i * 10);
        return B.el('path', { d: `M${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)}`, stroke: '#F5F7FA', 'stroke-width': 9, 'stroke-linecap': 'round' }, S.ov);
      });
      S.needle = B.el('path', { stroke: '#F5F7FA', 'stroke-width': 16, 'stroke-linecap': 'round' }, S.ov);
      const [hx, hy] = G.local(0, 0);
      S.hub = B.el('circle', { cx: hx, cy: hy, r: 30, fill: '#121A2E', stroke: '#F5F7FA', 'stroke-width': 12 }, S.ov);
      const bi = B.bendInfo(1);
      S.zoneLen = bi.R * (G.phi(80) - G.phi(20));
      const [zx0, zy0] = G.local(bi.R, 20), [zx1, zy1] = G.local(bi.R, 80);
      S.zone.setAttribute('d', `M${zx0.toFixed(1)} ${zy0.toFixed(1)} A${bi.R.toFixed(1)} ${bi.R.toFixed(1)} 0 0 1 ${zx1.toFixed(1)} ${zy1.toFixed(1)}`);
      S.needleV = (t) => {
        const a = track(t, [[T.between, 0], [T.v20 - 0.05, 24, ease.snappyOut], [T.v80 - 0.05, 33, ease.gentle]]);
        return lerp(a, 50, spring(t - T.v80, { stiffness: 170, damping: 11 }));
      };

      B.impacts.push(
        { at: T.v20, strength: 0.2, x: GAUGE.x, y: GAUGE.y - 300, punch: 0.012, flash: false, aberration: false },
        { at: T.v80, strength: 0.3, x: GAUGE.x, y: GAUGE.y - 300, punch: 0.015, flash: true, aberration: false },
      );
      B.blur.push({ from: T.morph - 0.05, to: T.morph + 0.55, sub: 12, shutter: 0.5 });
      [
        { name: 'blip', at: T.the, gain: -14, vary: 0.4 },
        { name: 'whoosh_tiny', at: T.sweet - 0.05, gain: -12, pitch: 2 },
        { name: 'pop', at: T.q, gain: -9, pitch: 4, vary: 0.4 },
        { name: 'whoosh_in', end: T.morph + 0.3, gain: -8 },
        { name: 'riser', end: T.v80, gain: -14 },
        ...Array.from({ length: 6 }, (_, i) => ({ name: 'tick', at: T.morph + 0.35 + i * 0.05, gain: -17, vary: 0.6, pan: -0.5 + i * 0.2 })),
        { name: 'pop_big', at: T.v20, gain: -7 },
        { name: 'blip', at: T.v20, gain: -12, pitch: 3 },
        { name: 'pop_big', at: T.v80, gain: -6, pitch: 3 },
        { name: 'charge_up', at: T.v80, gain: -11, dur: 0.8, fade: 0.3, pitch: 5 },
        { name: 'tick', at: T.v80 + 0.3, gain: -13 },
      ].forEach(B.cue);
    },

    state(t) {
      const T = S.T;
      const ant = bump(t - (T.morph - 0.18), { stiffness: 300, damping: 14 }) * (t < T.morph + 0.05 ? 1 : 0);
      const m = ease.smoothInOut(prog(t, T.morph, 0.55));
      const mid0 = [START.x, START.y + 26 * START.s];
      const mid = [lerp(mid0[0], G.mid1[0], m), lerp(mid0[1], G.mid1[1], m)];
      const bat = {
        ...G.bat(m, mid, lerp(START.s, GAUGE.s, m)),
        sy: 1 - 0.06 * ant, sx: 1 + 0.04 * ant,
        level: 0, line: '#F5F7FA', strokePx: 12, ticks: 0, dim: 0,
      };
      const cam = {
        zoom: track(t, [[this.from, 1.04], [T.morph, 1.0, ease.gentle], [T.morph + 0.5, 0.97, ease.snappyOut], [this.to, 1.0, ease.gentle]]),
        rot: track(t, [[T.morph, 0], [T.morph + 0.25, 2.2, ease.smoothInOut], [T.morph + 0.8, 0, ease.snappyOut]]),
      };
      const bg = { mood: track(t, [[this.from, 0.4], [T.v20, 0.25, ease.smoothInOut], [T.v80 + 0.3, 0, ease.smoothInOut]]) };
      return { cam, bat, bg };
    },

    draw(t, ft, env) {
      const T = S.T;
      const out = ease.exit(prog(t, T.out - 0.05, 0.25));
      // THE / SWEET SPOT? (block reveals; only the "?" has its own bounce)
      if (t >= T.the - 0.05) {
        const k = spring(t - T.the, springs.snappy);
        B.wipe(S.the, k, 'center');
        B.place(S.the, SAFE.cx, 290 - 40 * out, { o: 1 - out });
      }
      if (t >= T.sweet - 0.1) {
        const k = spring(t - T.sweet + 0.05, { stiffness: 260, damping: 18 });
        B.wipe(S.ss, k, 'up');
        const kq = spring(t - T.q, springs.bouncy);
        M.set(S.qm, { y: (1 - kq) * -60 + 6 * Math.sin((t - T.q) * 5) * clamp(t - T.q), r: (1 - kq) * 40, s: kq, o: clamp((t - T.q) * 10) });
        B.place(S.ss, SAFE.cx, 420 - 40 * out, { y: (1 - k) * 40, o: 1 - out });
      }
      // gauge overlay once the body is bent
      const g = clamp((t - T.morph - 0.4) / 0.25);
      if (g > 0 && t < this.to) {
        B.show(S.ov);
        const collapse = ease.exit(prog(t, T.out - 0.1, 0.25));
        S.ov.style.opacity = (1 - collapse).toFixed(3);
        S.ticks.forEach((el, i) => {
          const k = spring(t - (T.morph + 0.35 + i * 0.025), springs.snappy);
          el.style.opacity = clamp(k * 2) * (1 - collapse);
          el.setAttribute('stroke-width', (9 * clamp(k)).toFixed(2));
        });
        // zone sweeps 20 -> 80 on "80"
        const z = ease.smoothInOut(prog(t, T.v80 - 0.02, 0.4));
        S.zone.setAttribute('stroke-dasharray', `${(S.zoneLen * z).toFixed(1)} ${S.zoneLen * 2}`);
        S.zone.style.opacity = z > 0 ? 0.9 + 0.1 * Math.sin(t * 6) : 0;
        const v = S.needleV(t);
        const [hx, hy] = G.local(0, v), [nx, ny] = G.local(310, v);
        S.needle.setAttribute('d', `M${hx.toFixed(1)} ${hy.toFixed(1)} L${nx.toFixed(1)} ${ny.toFixed(1)}`);
        S.needle.style.opacity = clamp(prog(t, T.between - 0.1, 0.15));
        S.needle.setAttribute('stroke', mix('#F5F7FA', '#3DDC84', z));
      }
      // numbers (sharp): 0 / 100 ends, 20 and 80 pop on the words
      if (ft >= T.morph + 0.5 && ft < T.out + 0.05) {
        const b = env.batF;
        const fade = 1 - ease.exit(prog(ft, T.out - 0.1, 0.2));
        const num = (name, v, text, at, size, color, under = false) => {
          if (ft < at) return;
          // 20/80 sit outside the arc; 0/100 tuck under the band ends (stay inside the safe zone)
          const [lx, ly] = G.local(under ? B.bendInfo(1).R : 556, v);   // 20/80 sit clear of the arc and the ticks
          const [x, y0] = B.batToWorld(b, lx, ly);
          const y = y0 + (under ? 108 : 0);
          const k = spring(ft - at, springs.pop);
          B.hudSet(name, { text, x, y, size, color, s: lerp(0.3, 1, k) * fade, o: clamp(k * 3) * fade });
        };
        num('s5n0', 0, '0', T.morph + 0.5, 72, '#F5F7FA', true);
        num('s5n100', 100, '100', T.morph + 0.55, 72, '#F5F7FA', true);
        num('s5n20', 20, '20', T.v20, 96, '#F5F7FA');
        num('s5n80', 80, '80', T.v80, 96, '#F5F7FA');
      }
    },
  });
})();
