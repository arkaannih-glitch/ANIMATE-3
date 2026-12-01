// The touchscreen as a 3D stack (S6-S10): glass, electrode grid (rows + columns), display.
// One projection with a camera elevation: 0° = edge-on (S6 macro), ~38° = exploded view (S7/S8),
// 90° = straight at the screen = the phone front (S9). Projection is our own maths (perspective,
// yaw, elevation) drawn into SVG, so field lines, finger and crosshair sit exactly in 3D.
// Plane coords: u right, v "up the screen" (phone-local y = -v), z out of the glass toward the user.
(function () {
  const { clamp, lerp, ease, wiggle, hash, mix, SAFE } = M;
  const U = 218, V = 468;                       // half size = the phone screen (436 x 936)
  const COLS = [-174, -87, 0, 87, 174];
  const ROWS = Array.from({ length: 10 }, (_, j) => -423 + j * 94);
  const CH = 46;                                 // corner chamfer (reads as the rounded screen)
  const GLASS_T = 40, DISP_T = 34;
  const ST = (K.STACK = { U, V, COLS, ROWS });

  // heights for an explode amount e (0 = assembled, 1 = exploded)
  ST.heights = (e) => ({ disp: 0, grid: lerp(10, 170, e), glass: lerp(16, 330, e) });
  ST.glassTop = (e) => ST.heights(e).glass + GLASS_T;

  // view: { yaw, elev (deg), cx, cy, scale, explode }
  ST.proj = (vw, u, v, z) => {
    const yr = (vw.yaw * Math.PI) / 180, e = (vw.elev * Math.PI) / 180;
    const x1 = u * Math.cos(yr) - v * Math.sin(yr);
    const y1 = u * Math.sin(yr) + v * Math.cos(yr);
    const toward = -y1 * Math.cos(e) + z * Math.sin(e);
    const up = y1 * Math.sin(e) + z * Math.cos(e);
    const p = 2600 / (2600 - toward * vw.scale);
    return [vw.cx + x1 * vw.scale * p, vw.cy - up * vw.scale * p, toward, vw.scale * p];
  };
  const pts2d = (arr) => arr.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' L');
  // chamfered rectangle outline in plane coords
  const outline = (() => {
    const c = CH;
    return [[-U + c, -V], [U - c, -V], [U, -V + c], [U, V - c], [U - c, V], [-U + c, V], [-U, V - c], [-U, -V + c]];
  })();

  ST.build = (parent) => {
    const g = K.reg(K.el('g', { id: 'stack' }, parent));
    const box = (fillTop, fillSide, stroke, sw) => {
      const bg = K.el('g', {}, g);
      const faces = [];
      for (let i = 0; i < outline.length + 2; i++) faces.push(K.el('path', { 'stroke-linejoin': 'round' }, bg));
      return { g: bg, faces, fillTop, fillSide, stroke, sw };
    };
    ST.disp = box('#0F1B36', '#0A1224', '#F5F7FA', 6);
    ST.ui = K.el('g', {}, g);                   // display content (projected chat bubbles)
    ST.uiRects = [];
    const R = (lx, ly, w, h, mine) => ST.uiRects.push({ lx, ly, w, h, mine, el: K.el('path', { fill: mine ? 'rgba(61,220,255,.32)' : 'rgba(245,247,250,.13)' }, ST.ui) });
    R(-62, -282, 270, 84, false); R(66, -168, 238, 84, true); R(-52, -40, 290, 116, false); R(70, 86, 226, 84, true); R(-70, 196, 250, 84, false);
    R(64, 330, 240, 80, true); R(-58, 450, 240, 80, false); R(64, 570, 240, 80, true); R(-58, 690, 240, 80, false);
    ST.header = K.el('path', { fill: 'rgba(61,220,255,.07)' }, ST.ui);
    ST.gridG = K.glowGroup(g, 5);
    ST.rowEls = ROWS.map(() => K.el('path', { fill: 'none', stroke: '#3DDCFF', 'stroke-width': 7, 'stroke-linecap': 'round' }, ST.gridG));
    ST.colEls = COLS.map(() => K.el('path', { fill: 'none', stroke: '#BDF3FF', 'stroke-width': 7, 'stroke-linecap': 'round' }, ST.gridG));
    ST.nodeEls = [];
    for (let i = 0; i < COLS.length; i++) for (let j = 0; j < ROWS.length; j++) ST.nodeEls.push({ i, j, el: K.el('circle', { fill: '#F5F7FA' }, ST.gridG) });
    ST.loopG = K.glowGroup(g, 5);
    ST.loops = [];
    for (let i = 0; i < COLS.length; i++) {
      for (let j = 0; j < ROWS.length; j++) {
        for (const side of [-1, 1]) ST.loops.push({ i, j, side, el: K.el('path', { fill: 'none', stroke: '#3DDCFF', 'stroke-linecap': 'round' }, ST.loopG) });
      }
    }
    ST.glass = box('rgba(61,220,255,.10)', 'rgba(61,220,255,.22)', 'rgba(245,247,250,.85)', 5);
    ST.shine = K.el('path', { fill: 'rgba(255,255,255,.08)' }, g);
    ST.chargeG = K.glowGroup(g, 5);
    ST.charges = Array.from({ length: 36 }, () => K.el('circle', { fill: '#F5F7FA' }, ST.chargeG));
    ST.g = g;
    return g;
  };

  function drawBox(b, vw, z0, z1) {
    const top = outline.map(([u, v]) => ST.proj(vw, u, v, z1));
    const bot = outline.map(([u, v]) => ST.proj(vw, u, v, z0));
    const faces = [];
    faces.push({ pts: top, fill: b.fillTop, d: top.reduce((a, q) => a + q[2], 0) / top.length + 0.01 });
    faces.push({ pts: bot, fill: b.fillSide, d: bot.reduce((a, q) => a + q[2], 0) / bot.length - 1e3 });
    for (let k = 0; k < outline.length; k++) {
      const k2 = (k + 1) % outline.length;
      const pts = [bot[k], bot[k2], top[k2], top[k]];
      faces.push({ pts, fill: b.fillSide, d: pts.reduce((a, q) => a + q[2], 0) / 4 });
    }
    faces.sort((a, c) => a.d - c.d);
    faces.forEach((f, idx) => {
      const el = b.faces[idx];
      el.setAttribute('d', `M${pts2d(f.pts)} Z`);
      el.setAttribute('fill', f.fill);
      el.setAttribute('stroke', b.stroke);
      el.setAttribute('stroke-width', b.sw);
    });
    return top;
  }

  // opts: { o, gridP(kind, idx) -> 0..1 draw-on (default 1), gridO, loopOn(i,j) -> 0..1, loopH, bend: {i, j, F:[u,v,z], w},
  //         dimNode {i,j,a}, charges: {t0, p}, uiScroll, uiJitter, glassO, loopsOver }
  ST.draw = (t, vw, o = {}) => {
    K.show(ST.g, true);
    ST.g.style.opacity = (o.o ?? 1).toFixed(3);
    const h = ST.heights(vw.explode);
    drawBox(ST.disp, vw, h.disp - DISP_T, h.disp);
    // display UI (projected rects, clipped to the screen in v)
    const scroll = o.uiScroll || 0;
    ST.uiRects.forEach((r) => {
      let y0 = r.ly - r.h / 2 - scroll, y1 = r.ly + r.h / 2 - scroll;
      y0 = Math.max(y0, -V + 120); y1 = Math.min(y1, V - 20);
      if (y1 - y0 < 2) { r.el.setAttribute('d', ''); return; }
      const jx = o.uiJitter ? o.uiJitter(r) : 0;
      const q = [[r.lx - r.w / 2 + jx, y0], [r.lx + r.w / 2 + jx, y0], [r.lx + r.w / 2 + jx, y1], [r.lx - r.w / 2 + jx, y1]].map(([x, y]) => ST.proj(vw, x, -y, h.disp + 0.5));
      r.el.setAttribute('d', `M${pts2d(q)} Z`);
    });
    ST.header.setAttribute('d', `M${pts2d([[-U + CH, V], [U - CH, V], [U, V - CH], [U, V - 118], [-U, V - 118], [-U, V - CH]].map(([u, v]) => ST.proj(vw, u, v, h.disp + 0.5)))} Z`);
    ST.ui.style.opacity = (o.uiO ?? 1).toFixed(3);
    // electrodes
    const gp = o.gridP || (() => 1);
    ST.gridG.style.opacity = (o.gridO ?? 1).toFixed(3);
    ROWS.forEach((v, j) => {
      const p = gp('row', j);
      const a = ST.proj(vw, -U + 14, v, h.grid), b = ST.proj(vw, lerp(-U + 14, U - 14, p), v, h.grid);
      ST.rowEls[j].setAttribute('d', p > 0.002 ? `M${pts2d([a, b])}` : '');
      ST.rowEls[j].setAttribute('stroke-width', (7 * a[3]).toFixed(2));
    });
    COLS.forEach((u, i) => {
      const p = gp('col', i);
      const a = ST.proj(vw, u, -V + 14, h.grid), b = ST.proj(vw, u, lerp(-V + 14, V - 14, p), h.grid);
      ST.colEls[i].setAttribute('d', p > 0.002 ? `M${pts2d([a, b])}` : '');
      ST.colEls[i].setAttribute('stroke-width', (7 * a[3]).toFixed(2));
    });
    const loopOn = o.loopOn || (() => 0);
    ST.nodeEls.forEach((n) => {
      const on = loopOn(n.i, n.j);
      const dim = o.dimNode && o.dimNode.i === n.i && o.dimNode.j === n.j ? o.dimNode.a : 0;
      const q = ST.proj(vw, COLS[n.i], ROWS[n.j], h.grid);
      K.attr(n.el, { cx: q[0], cy: q[1], r: Math.max(0.1, 7 * q[3] * (0.6 + 0.6 * on) * (1 - 0.6 * dim)) });
      n.el.style.opacity = (on * (0.9 - 0.7 * dim)).toFixed(3);
    });
    // field loops: arcs between row and column electrode at each crossing, gently pulsing.
    // bend: loops near the finger reach up into the fingertip instead (conductor pulls the field).
    const H0 = o.loopH ?? 62;
    ST.loops.forEach((L) => {
      const on = loopOn(L.i, L.j);
      if (on < 0.002) { L.el.setAttribute('d', ''); return; }
      const cu = COLS[L.i], cv = ROWS[L.j], d = 30;
      const A = [cu - d * L.side, cv - d, h.grid], Bp = [cu + d * L.side, cv + d, h.grid];
      const pulse = 1 + 0.12 * Math.sin(t * 3.1 + L.i * 1.3 + L.j * 0.7) + 0.05 * wiggle(t, { freq: 0.8, seed: L.i * 10 + L.j });
      let hh = H0 * pulse * (o.loopScale ? o.loopScale(L) : 1);
      const mid = [(A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2, h.grid + 2 * hh];
      let C = mid;
      const bw = o.bend ? o.bend(L) : null;
      if (bw && bw.w > 0.001) {
        const F = bw.F;   // control so the curve passes through the fingertip
        const Cf = [2 * F[0] - (A[0] + Bp[0]) / 2, 2 * F[1] - (A[1] + Bp[1]) / 2, 2 * F[2] - h.grid];
        C = [lerp(mid[0], Cf[0], bw.w), lerp(mid[1], Cf[1], bw.w), lerp(mid[2], Cf[2], bw.w)];
      }
      L.C = C; L.A = A; L.B = Bp;
      const N = 12, P = [];
      const draw = clamp(on);
      for (let k = 0; k <= N; k++) {
        const s = (k / N) * draw;
        const q = [0, 1, 2].map((ax) => (1 - s) * (1 - s) * A[ax] + 2 * s * (1 - s) * C[ax] + s * s * Bp[ax]);
        P.push(ST.proj(vw, q[0], q[1], q[2]));
      }
      L.el.setAttribute('d', `M${pts2d(P)}`);
      L.el.setAttribute('stroke-width', (4.2 * P[0][3]).toFixed(2));
      const dim = o.dimNode && o.dimNode.i === L.i && o.dimNode.j === L.j && !(bw && bw.w > 0.5) ? o.dimNode.a : 0;
      L.el.style.opacity = ((o.loopA ?? 0.85) * (0.75 + 0.25 * Math.sin(t * 2.3 + L.j)) * (1 - 0.7 * dim)).toFixed(3);
    });
    // loops drawn over or under the glass (pen: they pass straight through; glove: they stay under)
    const glassTop = drawBox(ST.glass, vw, h.glass, h.glass + GLASS_T);
    ST.glass.g.style.opacity = (o.glassO ?? 1).toFixed(3);
    if (o.loopsOver) ST.g.insertBefore(ST.loopG, ST.chargeG); else ST.g.insertBefore(ST.loopG, ST.glass.g);
    // a soft diagonal shine across the glass top
    const sh = [[-U + 40, -V + 300], [-U + 40, -V + 560], [U - 40, V - 120], [U - 40, V - 380]].map(([u, v]) => ST.proj(vw, u, v, h.glass + GLASS_T + 0.5));
    ST.shine.setAttribute('d', `M${pts2d(sh)} Z`);
    ST.shine.style.opacity = (o.glassO ?? 1).toFixed(3);
    // charge particles flowing along the bent loops into the fingertip (grid -> finger)
    ST.charges.forEach((c, k) => {
      const ch = o.charges;
      const L = ch && ch.loops[k % ch.loops.length];
      if (!ch || !L || !L.C) { c.style.opacity = 0; return; }
      const ph = ((ch.t * 0.9 + hash(k, 5)) % 1 + 1) % 1;            // 0..1 along a half loop
      const fromB = k % 2;
      const s0 = ease.accel(ph) * 0.5;
      const s = fromB ? 1 - s0 : s0;
      const q = [0, 1, 2].map((ax) => (1 - s) * (1 - s) * L.A[ax] + 2 * s * (1 - s) * L.C[ax] + s * s * L.B[ax]);
      const P = ST.proj(vw, q[0], q[1], q[2]);
      K.attr(c, { cx: P[0], cy: P[1], r: (k % 3 === 0 ? 7 : 5) * P[3] });
      c.style.opacity = (ch.p * clamp(ph * 6) * clamp((1 - ph) * 5)).toFixed(3);
    });
    K.show(ST.chargeG, !!o.charges);
    return { h, glassTop };
  };
  ST.crossing = (vw, i, j) => ST.proj(vw, COLS[i], ROWS[j], ST.heights(vw.explode).grid);
})();
