// The phone as a 3D stack (S7-S10): display (= the real HTML phone), ITO electrode sheet, glass sheet.
// The whole desk can tilt: the mat + props layers and the phone are mapped onto 3D planes with CSS
// matrix3d homographies; sheets, field lines and charges are projected into SVG. Perspective fades in
// with the tilt (orthographic when looking straight down), so 3D mode at elevation 90° is pixel-identical
// to the normal 2D desk: entering / leaving it never jumps.
// Plane coords: u right, v up-screen (desk y = 1080 - v), z toward the viewer. Phone top = z 0.
(function () {
  const { clamp, lerp, ease, wiggle, hash, mix } = M;
  const ST = (K.STACK = {});
  const PW = 400, PH = 800, CX = 540, CY = 1080;            // phone footprint (= K.PHONE)
  const U = 186, V = 386;                                    // screen half size (372 x 772)
  ST.COLS = [-136, -68, 0, 68, 136];
  ST.ROWS = Array.from({ length: 10 }, (_, j) => -346 + j * 76.9);
  ST.U = U; ST.V = V;
  const BODY_T = 34;

  ST.heights = (e) => ({ grid: lerp(0.5, 175, e), glass: lerp(1, 340, e) });
  // view: { elev, yaw, scale, cx, cy, explode }. Projection of desk/plane point.
  ST.proj = (vw, u, v, z) => {
    const yr = (vw.yaw * Math.PI) / 180, e = (vw.elev * Math.PI) / 180;
    const x1 = u * Math.cos(yr) - v * Math.sin(yr);
    const y1 = u * Math.sin(yr) + v * Math.cos(yr);
    const toward = -y1 * Math.cos(e) + z * Math.sin(e);
    const up = y1 * Math.sin(e) + z * Math.cos(e);
    const F = 2600 / Math.max(1e-4, clamp((90 - vw.elev) / 52, 0, 1));   // orthographic at 90°
    const p = F / (F - toward * vw.scale);
    return [vw.cx + x1 * vw.scale * p, vw.cy - up * vw.scale * p, toward, vw.scale * p];
  };
  ST.desk = (vw, X, Y, z = 0) => ST.proj(vw, X - CX, CY - Y, z);
  ST.is3D = (vw) => vw.elev < 89.999 || vw.explode > 1e-4 || Math.abs(vw.scale - 1) > 1e-6 || Math.abs(vw.cx - CX) > 1e-6 || Math.abs(vw.cy - CY) > 1e-6;

  // CSS matrix3d mapping an element's box (w x h, origin top-left) onto 4 screen points (TL, TR, BR, BL)
  ST.homography = (w, h, q) => {
    const [x0, y0] = q[0], [x1, y1] = q[1], [x2, y2] = q[2], [x3, y3] = q[3];
    const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    const den = dx1 * dy2 - dx2 * dy1;
    const g = (dx3 * dy2 - dx2 * dy3) / den, hh = (dx1 * dy3 - dx3 * dy1) / den;
    const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, c = x0, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3, f = y0;
    // unit square -> quad; pre-scale by 1/w, 1/h
    const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, hh / h, 0, 0, 1, 0, c, f, 0, 1];
    return `matrix3d(${m.map((v) => v.toFixed(8)).join(',')})`;
  };
  // put an absolutely positioned element (layer-local box at left X0 / top Y0, size w x h) on the plane z
  // (ox, oy) = where the element's untransformed box sits in its layer
  ST.mapElement = (el, vw, X0, Y0, w, h, z = 0, ox = X0, oy = Y0) => {
    const q = [[X0, Y0], [X0 + w, Y0], [X0 + w, Y0 + h], [X0, Y0 + h]].map(([X, Y]) => {
      const r = ST.desk(vw, X, Y, z);
      return [r[0] - ox, r[1] - oy];
    });
    el.style.transformOrigin = '0 0';
    el.style.transform = ST.homography(w, h, q);
  };

  ST.build = () => {
    const ws = K.$('ws');
    // phone body thickness (dark sides), behind the HTML phone top
    ST.bodyG = K.reg(K.el('g', {}, ws));
    ST.bodyFaces = Array.from({ length: 8 }, () => K.el('path', { fill: '#141416', stroke: '#3b3b3e', 'stroke-width': 2, 'stroke-linejoin': 'round' }, ST.bodyG));
    // sheets above the phone
    const sv = K.el('svg', { id: 'wsheets', class: 'world-svg', viewBox: '0 0 1080 1920', width: 1080, height: 1920, style: 'left:0;top:0' }, K.$('world'));
    K.el('defs', {}, sv).innerHTML = `
      <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <linearGradient id="glassfill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="rgba(255,255,255,.20)"/><stop offset=".45" stop-color="rgba(255,255,255,.05)"/><stop offset="1" stop-color="rgba(255,255,255,.12)"/></linearGradient>`;
    ST.sheetsSvg = K.reg(sv);
    ST.itoG = K.el('g', {}, sv);
    ST.itoFill = K.el('path', { fill: 'rgba(233,215,166,.07)', stroke: 'rgba(233,215,166,.55)', 'stroke-width': 2 }, ST.itoG);
    ST.rowEls = ST.ROWS.map(() => K.el('path', { fill: 'none', stroke: '#E9D7A6', 'stroke-linecap': 'round' }, ST.itoG));
    ST.colEls = ST.COLS.map(() => K.el('path', { fill: 'none', stroke: '#E9D7A6', 'stroke-linecap': 'round' }, ST.itoG));
    ST.nodes = [];
    for (let i = 0; i < ST.COLS.length; i++) for (let j = 0; j < ST.ROWS.length; j++) ST.nodes.push({ i, j, el: K.el('circle', { fill: '#E9D7A6' }, ST.itoG) });
    ST.loopG = K.el('g', {}, sv);
    ST.loops = [];
    for (let i = 0; i < ST.COLS.length; i++) for (let j = 0; j < ST.ROWS.length; j++) for (const side of [-1, 1]) {
      ST.loops.push({ i, j, side, el: K.el('path', { fill: 'none', stroke: '#F4EFE2', 'stroke-linecap': 'round' }, ST.loopG) });
    }
    ST.glassG = K.el('g', {}, sv);
    ST.glassFaces = Array.from({ length: 9 }, () => K.el('path', { 'stroke-linejoin': 'round' }, ST.glassG));
    ST.glint = K.el('path', { fill: 'none', stroke: 'rgba(255,255,255,.85)', 'stroke-width': 3, 'stroke-linecap': 'round' }, ST.glassG);
    ST.chargeG = K.el('g', {}, sv);
    ST.charges = Array.from({ length: 30 }, () => K.el('circle', { fill: '#FFD95E' }, ST.chargeG));
  };

  const pd = (pts) => 'M' + pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' L') + ' Z';
  // a flat box (rounded-ish octagon footprint) between z0 and z1: returns faces sorted back to front
  function boxFaces(vw, hu, hv, ch, z0, z1) {
    const o = [[-hu + ch, -hv], [hu - ch, -hv], [hu, -hv + ch], [hu, hv - ch], [hu - ch, hv], [-hu + ch, hv], [-hu, hv - ch], [-hu, -hv + ch]];
    const top = o.map(([u, v]) => ST.proj(vw, u, v, z1)), bot = o.map(([u, v]) => ST.proj(vw, u, v, z0));
    const faces = [{ pts: top, top: true, d: 1e6 }];
    for (let k = 0; k < o.length; k++) {
      const k2 = (k + 1) % o.length;
      const pts = [bot[k], bot[k2], top[k2], top[k]];
      faces.push({ pts, d: pts.reduce((a, q) => a + q[2], 0) / 4 });
    }
    return { faces: faces.sort((a, b) => a.d - b.d), top };
  }

  // opts: { gridP, loopOn(i,j), loopH, loopScale(L), bend(L) -> {w, F:[u,v,z]}, dim {i,j,a}, charges {t,p,loops}, sheetsO }
  ST.draw = (t, vw, o = {}) => {
    const h = ST.heights(vw.explode);
    // --- desk layers + phone on the 3D planes
    const matSvg = K.$('mat').firstElementChild, propSvg = K.$('props').firstElementChild;
    const X0 = -1800, Y0 = -900, MW = 4800, MH = 3800;
    ST.mapElement(matSvg, vw, X0, Y0, MW, MH, -BODY_T);
    ST.mapElement(propSvg, vw, X0, Y0, MW, MH, -BODY_T + 2);
    K.show(K.PH.el);
    K.PH.el.style.opacity = '1';
    K.PROPS.phoneInner(K.PH, t, o.phone || { late: 1 });
    ST.mapElement(K.PH.el, vw, CX - PW / 2, CY - PH / 2, PW, PH, 0, 0, 0);
    K.PH.off.style.opacity = (0.92 * clamp(vw.explode * 3) * (o.screenOff ?? 1)).toFixed(3);   // display switches off while the layers are apart
    K.PH.el.style.filter = vw.elev > 80 ? K.shadowCSS(14, 0.5) : 'drop-shadow(10px 18px 14px rgba(12,20,16,.35))';
    // phone body sides
    K.show(ST.bodyG);
    const body = boxFaces(vw, PW / 2 - 6, PH / 2 - 6, 70, -BODY_T, -0.5);
    ST.bodyFaces.forEach((el, k) => {
      const fc = body.faces.filter((x) => !x.top)[k];
      el.setAttribute('d', fc && vw.elev < 89 ? pd(fc.pts) : '');
    });
    // --- sheets
    K.show(ST.sheetsSvg);
    const sO = (o.sheetsO ?? 1) * clamp(vw.explode * 6 + (o.sheetsMin ?? 0));
    ST.sheetsSvg.style.opacity = sO.toFixed(3);
    const corners = (z) => [[-U, V], [U, V], [U, -V], [-U, -V]].map(([u, v]) => ST.proj(vw, u, v, z));
    ST.itoFill.setAttribute('d', pd(corners(h.grid)));
    const gp = o.gridP || (() => 1);
    ST.ROWS.forEach((v, j) => {
      const p = gp('row', j);
      const a = ST.proj(vw, -U + 10, v, h.grid), b = ST.proj(vw, lerp(-U + 10, U - 10, p), v, h.grid);
      ST.rowEls[j].setAttribute('d', p > 0.002 ? `M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}` : '');
      ST.rowEls[j].setAttribute('stroke-width', (5 * a[3]).toFixed(2));
      ST.rowEls[j].setAttribute('stroke-opacity', '0.62');
    });
    ST.COLS.forEach((u, i) => {
      const p = gp('col', i);
      const a = ST.proj(vw, u, -V + 10, h.grid), b = ST.proj(vw, u, lerp(-V + 10, V - 10, p), h.grid);
      ST.colEls[i].setAttribute('d', p > 0.002 ? `M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}` : '');
      ST.colEls[i].setAttribute('stroke-width', (5 * a[3]).toFixed(2));
      ST.colEls[i].setAttribute('stroke-opacity', '0.52');
    });
    const loopOn = o.loopOn || (() => 0);
    ST.nodes.forEach((n) => {
      const on = loopOn(n.i, n.j), dim = o.dim && o.dim.i === n.i && o.dim.j === n.j ? o.dim.a : 0;
      const q = ST.proj(vw, ST.COLS[n.i], ST.ROWS[n.j], h.grid);
      K.attr(n.el, { cx: q[0], cy: q[1], r: Math.max(0.1, 6 * q[3] * (0.5 + 0.5 * on)) });
      n.el.style.opacity = ((0.35 + 0.5 * on) * (1 - 0.8 * dim)).toFixed(3);
    });
    // field lines: thin cream arcs between row and column at each crossing; active ones (bent) brighter
    const H0 = o.loopH ?? 58;
    ST.loops.forEach((L) => {
      const on = loopOn(L.i, L.j);
      if (on < 0.002) { L.el.setAttribute('d', ''); L.C = null; return; }
      const cu = ST.COLS[L.i], cv = ST.ROWS[L.j], d = 26;
      const A = [cu - d * L.side, cv - d, h.grid], B = [cu + d * L.side, cv + d, h.grid];
      const pulse = 1 + 0.1 * Math.sin(t * 2.6 + L.i * 1.3 + L.j * 0.7) + 0.05 * wiggle(t, { freq: 0.7, seed: L.i * 10 + L.j });
      const hh = H0 * pulse * (o.loopScale ? o.loopScale(L) : 1);
      const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, h.grid + 2 * hh];
      let C = mid;
      const bw = o.bend ? o.bend(L) : null;
      const active = bw && bw.w > 0.05;
      if (active) {
        const F = bw.F;
        const Cf = [2 * F[0] - (A[0] + B[0]) / 2, 2 * F[1] - (A[1] + B[1]) / 2, 2 * F[2] - h.grid];
        C = [0, 1, 2].map((k) => lerp(mid[k], Cf[k], bw.w));
      }
      L.A = A; L.B = B; L.C = C;
      const pts = [];
      for (let k = 0; k <= 12; k++) {
        const s = (k / 12) * clamp(on);
        const q = [0, 1, 2].map((ax) => (1 - s) * (1 - s) * A[ax] + 2 * s * (1 - s) * C[ax] + s * s * B[ax]);
        pts.push(ST.proj(vw, q[0], q[1], q[2]));
      }
      L.el.setAttribute('d', 'M' + pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' L'));
      L.el.setAttribute('stroke-width', ((active ? 4.2 : 2.4) * pts[0][3]).toFixed(2));
      const dim = o.dim && o.dim.i === L.i && o.dim.j === L.j && !active ? o.dim.a : 0;
      L.el.style.opacity = ((active ? 0.95 : 0.5) * (0.8 + 0.2 * Math.sin(t * 2.1 + L.j)) * (1 - 0.75 * dim)).toFixed(3);
    });
    // glass sheet (clear, bright edges), drawn over the loops unless they pass through it
    const gl = boxFaces(vw, U, V, 52, h.glass, h.glass + 9);
    ST.glassFaces.forEach((el, k) => {
      const fc = gl.faces[k];
      el.setAttribute('d', pd(fc.pts));
      el.setAttribute('fill', fc.top ? 'url(#glassfill)' : 'rgba(220,235,230,.22)');
      el.setAttribute('stroke', fc.top ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.35)');
      el.setAttribute('stroke-width', fc.top ? 2.5 : 1.5);
    });
    const g0 = ST.proj(vw, -U + 60, V - 8, h.glass + 9), g1 = ST.proj(vw, U - 52, V - 8, h.glass + 9), g2 = ST.proj(vw, U - 8, V - 60, h.glass + 9);
    ST.glint.setAttribute('d', `M${g0[0].toFixed(1)} ${g0[1].toFixed(1)} L${g1[0].toFixed(1)} ${g1[1].toFixed(1)} L${g2[0].toFixed(1)} ${g2[1].toFixed(1)}`);
    ST.glint.style.opacity = (0.5 + 0.5 * Math.sin(t * 0.9)).toFixed(3);
    if (o.loopsOver) ST.sheetsSvg.insertBefore(ST.loopG, ST.chargeG); else ST.sheetsSvg.insertBefore(ST.loopG, ST.glassG);
    // charge particles: grid -> fingertip along the bent loops (never finger -> screen)
    ST.charges.forEach((c, k) => {
      const ch = o.charges;
      const L = ch && ch.loops[k % ch.loops.length];
      if (!ch || !L || !L.C) { c.style.opacity = 0; return; }
      const ph = (((ch.t * 0.85 + hash(k, 5)) % 1) + 1) % 1;
      const s0 = ease.accel(ph) * 0.5, s = k % 2 ? 1 - s0 : s0;
      const q = [0, 1, 2].map((ax) => (1 - s) * (1 - s) * L.A[ax] + 2 * s * (1 - s) * L.C[ax] + s * s * L.B[ax]);
      const P = ST.proj(vw, q[0], q[1], q[2]);
      K.attr(c, { cx: P[0], cy: P[1], r: (k % 3 === 0 ? 7 : 5) * P[3], stroke: 'rgba(255,217,94,.35)', 'stroke-width': 6 * P[3] });   // soft halo without an SVG filter
      c.style.opacity = (ch.p * clamp(ph * 6) * clamp((1 - ph) * 5)).toFixed(3);
    });
    return { h };
  };
  // back to plain 2D (identity planes)
  ST.reset = () => {
    for (const el of [K.$('mat').firstElementChild, K.$('props').firstElementChild]) { el.style.transform = ''; el.style.transformOrigin = ''; }   // both: a leftover origin keeps the layer composited (history-dependent pixels)
  };
  ST.crossing = (vw, i, j) => ST.proj(vw, ST.COLS[i], ST.ROWS[j], ST.heights(vw.explode).grid);
})();
