// The maker desk: one continuous cutting mat (values from ref/maker_desk_ref.html, x2 for 1080x1920),
// props on it, a warm lamp from the top-left. World coordinates = screen px at camera identity.
// Areas: phone at x 0..1080 · polaroid corner to the right (x 1150..2250) · CRT corner to the left (x -1250..-150).
(function () {
  const { clamp, lerp, wiggle, hash, rand } = M;
  const D = (K.DESK = {});
  const X0 = -1800, X1 = 3000, Y0 = -900, Y1 = 2900;

  D.build = () => {
    const mat = K.el('svg', { class: 'world-svg', viewBox: `${X0} ${Y0} ${X1 - X0} ${Y1 - Y0}`, width: X1 - X0, height: Y1 - Y0, style: `left:${X0}px;top:${Y0}px` }, K.$('mat'));
    const defs = K.el('defs', {}, mat);
    defs.innerHTML = `
      <pattern id="g1" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#4d7b6e" stroke-width="1.4"/></pattern>
      <pattern id="g2" width="200" height="200" patternUnits="userSpaceOnUse" x="-60" y="-20"><path d="M200 0H0V200" fill="none" stroke="#6f9d8f" stroke-width="2.6"/></pattern>
      <radialGradient id="matwear" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#376a5d" stop-opacity=".55"/><stop offset="1" stop-color="#2d5a4e" stop-opacity="0"/></radialGradient>`;
    K.el('rect', { x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0, fill: '#2D5A4E' }, mat);
    // subtle uneven wear so the mat is not a flat fill
    for (let i = 0; i < 9; i++) K.el('ellipse', { cx: rand(i, 31, X0, X1), cy: rand(i, 32, Y0, Y1), rx: rand(i, 33, 300, 700), ry: rand(i, 34, 250, 600), fill: 'url(#matwear)' }, mat);
    K.el('rect', { x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0, fill: 'url(#g1)' }, mat);
    K.el('rect', { x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0, fill: 'url(#g2)' }, mat);
    // 45° guides + arcs (mat printing)
    const guides = K.el('g', { stroke: '#6f9d8f', 'stroke-width': 2, opacity: 0.55, fill: 'none' }, mat);
    for (const ox of [-1080, 0, 1080, 2160]) {
      K.el('line', { x1: ox, y1: 1920, x2: ox + 1080, y2: 840 }, guides);
      K.el('line', { x1: ox + 1080, y1: 1920, x2: ox, y2: 840 }, guides);
    }
    K.el('circle', { cx: 840, cy: 1720, r: 240 }, guides);
    K.el('circle', { cx: -700, cy: 1500, r: 320 }, guides);
    K.el('circle', { cx: 1900, cy: 600, r: 280 }, guides);
    // ruler along the top edge (ticks + numbers every 200 px)
    const ruler = K.el('g', { stroke: '#cfe2da', 'stroke-width': 2.4, opacity: 0.75 }, mat);
    const nums = K.el('g', { 'font-family': 'TMono', 'font-size': 20, fill: '#cfe2da', opacity: 0.75 }, mat);
    for (let x = -160; x < 1120; x += 100) {   // ruler printed along the phone area's top edge only
      const major = Math.round((x - 140) / 100) % 2 === 0;
      K.el('line', { x1: x, y1: 0, x2: x, y2: major ? 32 : 18 }, ruler);
      if (major) K.el('text', { x: x + 8, y: 56 }, nums, String(Math.round((x - 140) / 200) + 1));
    }
    D.mat = mat;

    // ------------------------------------------------------------ props (own layer: parallax + depth of field)
    const pr = K.el('svg', { class: 'world-svg', viewBox: `${X0} ${Y0} ${X1 - X0} ${Y1 - Y0}`, width: X1 - X0, height: Y1 - Y0, style: `left:${X0}px;top:${Y0}px` }, K.$('props'));
    K.el('defs', {}, pr).innerHTML = `
      <filter id="psh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="12" dy="20" stdDeviation="12" flood-color="#0c1410" flood-opacity=".4"/></filter>
      <filter id="psh2" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="5" dy="8" stdDeviation="4" flood-color="#0c1410" flood-opacity=".35"/></filter>`;
    // coffee ring (stain, no shadow)
    const cof = (cx, cy) => {
      K.el('circle', { cx, cy, r: 104, fill: 'none', stroke: '#3b2a1a', 'stroke-width': 14, opacity: 0.18 }, pr);
      K.el('circle', { cx: cx + 6, cy: cy + 6, r: 98, fill: 'none', stroke: '#3b2a1a', 'stroke-width': 4, opacity: 0.2 }, pr);
    };
    cof(910, 600); cof(-420, 420); cof(2020, 60);
    const resistor = (x, y, r, bands) => {
      const g = K.el('g', { filter: 'url(#psh2)', transform: `translate(${x} ${y}) rotate(${r}) scale(2)` }, pr);
      K.el('line', { x1: -46, y1: 0, x2: 46, y2: 0, stroke: '#c9ccd1', 'stroke-width': 2.5 }, g);
      K.el('rect', { x: -20, y: -8, width: 40, height: 16, rx: 8, fill: '#e3cf9f' }, g);
      K.el('rect', { x: -18, y: -6, width: 36, height: 4, rx: 2, fill: 'rgba(255,255,255,.35)' }, g);
      [[-12, 4], [-4, 4], [4, 4], [13, 3]].forEach(([bx, bw], i) => K.el('rect', { x: bx, y: -8, width: bw, height: 16, fill: bands[i] }, g));
    };
    resistor(140, 600, 28, ['#8b4513', '#111', '#d22', '#c9a227']);
    resistor(970, 1040, -62, ['#e07b00', '#e07b00', '#8b4513', '#c9a227']);
    resistor(1250, 880, -30, ['#d22', '#d22', '#8b4513', '#c9a227']);
    resistor(-1080, 640, -35, ['#8b4513', '#111', '#e07b00', '#c9a227']);
    const led = (x, y, r) => {
      const g = K.el('g', { filter: 'url(#psh2)', transform: `translate(${x} ${y}) rotate(${r}) scale(2)` }, pr);
      K.el('line', { x1: -5, y1: 10, x2: -5, y2: 48, stroke: '#c9ccd1', 'stroke-width': 2.5 }, g);
      K.el('line', { x1: 5, y1: 10, x2: 5, y2: 40, stroke: '#c9ccd1', 'stroke-width': 2.5 }, g);
      K.el('path', { d: 'M-12 12 V-6 A12 12 0 0 1 12 -6 V12 Z', fill: '#ffcf4a', opacity: 0.92 }, g);
      K.el('path', { d: 'M-6 -4 A6 6 0 0 1 2 -10', stroke: '#fff', 'stroke-width': 2, fill: 'none', opacity: 0.8 }, g);
    };
    led(170, 1720, -20); led(1960, 980, 24); led(-260, 1700, 8);
    // sticky note (top right of the phone area, as in the reference)
    const sticky = K.el('g', { filter: 'url(#psh)', transform: 'translate(800 500) rotate(7) scale(2)' }, pr);
    K.el('rect', { width: 118, height: 112, fill: '#ffd95e' }, sticky);
    K.el('rect', { width: 118, height: 18, fill: '#f2c94c' }, sticky);
    K.el('g', { stroke: '#2a3f8f', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round', opacity: 0.85 }, sticky).innerHTML =
      '<line x1="22" y1="46" x2="22" y2="80"/><line x1="32" y1="46" x2="32" y2="80"/><line x1="8" y1="63" x2="22" y2="63"/><line x1="32" y1="63" x2="50" y2="63"/><path d="M60 52 q 12 -14 24 0 M60 62 q 12 -14 24 0 M60 72 q12 -14 24 0"/><path d="M92 92 l 10 0 m -4 -4 l 4 4 l -4 4"/>';
    // paper tape scraps
    K.el('rect', { x: 20, y: 840, width: 192, height: 60, fill: '#efe6c9', opacity: 0.8, transform: 'rotate(-12 116 870)' }, pr);
    K.el('rect', { x: 1110, y: 250, width: 150, height: 50, fill: '#efe6c9', opacity: 0.75, transform: 'rotate(9 1185 275)' }, pr);
    K.el('rect', { x: -900, y: 1880, width: 200, height: 58, fill: '#efe6c9', opacity: 0.75, transform: 'rotate(-6 -800 1909)' }, pr);
    // jumper wires (paths re-shaped each frame: a very slight sway)
    D.wires = [
      { base: [[-20, 1280], [120, 1200], [180, 1440], [80, 1580], [40, 1800], [240, 1960]], col: '#d9442e', hi: '#ff8a6e', seed: 1 },
      { base: [[1120, 1120], [940, 1180], [1040, 1400], [900, 1520], [940, 1760], [840, 1980]], col: '#2f6fd6', hi: '#8fb6ff', seed: 2 },
      { base: [[1180, 960], [1400, 820], [1560, 1040], [1800, 860], [2000, 960], [2300, 840]], col: '#d9442e', hi: '#ff8a6e', seed: 3 },
      { base: [[-1500, 400], [-1300, 520], [-1420, 760], [-1200, 900], [-1260, 1150], [-1100, 1300]], col: '#2f6fd6', hi: '#8fb6ff', seed: 4 },
    ];
    for (const w of D.wires) {
      const g = K.el('g', { filter: 'url(#psh)', fill: 'none', 'stroke-linecap': 'round' }, pr);
      w.a = K.el('path', { stroke: w.col, 'stroke-width': 14 }, g);
      w.b = K.el('path', { stroke: w.hi, 'stroke-width': 4, opacity: 0.6, transform: 'translate(-3 -3)' }, g);
    }
    D.props = pr;
  };

  const wirePath = (pts) => {
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)} C ${pts[1][0].toFixed(1)} ${pts[1][1].toFixed(1)}, ${pts[2][0].toFixed(1)} ${pts[2][1].toFixed(1)}, ${pts[3][0].toFixed(1)} ${pts[3][1].toFixed(1)}`;
    d += ` S ${pts[4][0].toFixed(1)} ${pts[4][1].toFixed(1)}, ${pts[5][0].toFixed(1)} ${pts[5][1].toFixed(1)}`;
    return d;
  };
  // per frame: wire sway (very subtle), depth of field blur on the props layer
  D.draw = (t, { dof = 0 } = {}) => {
    for (const w of D.wires) {
      const pts = w.base.map(([x, y], i) => [x + (i ? wiggle(t, { freq: 0.35, amp: 5, seed: w.seed * 10 + i }) : 0), y + (i ? wiggle(t, { freq: 0.3, amp: 4, seed: w.seed * 20 + i }) : 0)]);
      const d = wirePath(pts);
      w.a.setAttribute('d', d); w.b.setAttribute('d', d);
    }
    const p = K.$('props');
    p.style.filter = dof > 0.05 ? `blur(${dof.toFixed(2)}px)` : '';
  };
})();
