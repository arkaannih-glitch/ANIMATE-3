// S2 — Inside the battery. "Your battery is basically a box full of lithium ions.
// Charging pushes them from one side to the other."
// The battery body (zoomed in from S1) is the box. Separator splits it: CATHODE (+) left,
// ANODE (−, graphite layers) right. Ions pop in the cathode on "lithium ions" and flow
// cathode -> anode on "Charging pushes them" (correct direction for charging).
// The cell model lives in battery-local coords so S3 can zoom/pull out continuously.
(function () {
  const { ease, spring, bump, springs, clamp, lerp, prog, track, wiggle, hash, rand, stagger, mix, SAFE, FPS } = M;
  const C = (B.cell = {});
  const HOST = { cx: SAFE.cx, cy: 800, s: 2.17 };          // battery placement while we are inside
  C.HOST = HOST;
  const px = (v) => v / HOST.s;                             // screen px -> local units

  // ---------------------------------------------------------------- cell geometry (local)
  function buildCell() {
    const g = B.bat.interior;
    C.g = g;
    // material panels so the two electrodes read as different stuff, not wireframe
    C.panCat = B.el('rect', { x: 50, y: 100, width: 148, height: 492, fill: 'rgba(61,220,255,.07)' }, g);
    C.panAno = B.el('rect', { x: 202, y: 100, width: 148, height: 492, fill: 'rgba(245,247,250,.045)' }, g);
    // cathode: pointy-top hex lattice, x 58..190, y 150..570
    C.hex = [];
    const r = 18, hw = Math.sqrt(3) * r;
    for (let row = 0; row < 15; row++) {
      for (let col = 0; col < 4; col++) {
        const cx = 76 + col * hw + (row % 2 ? hw / 2 : 0), cy = 165 + row * 27;
        if (cx > 186) continue;
        const d = Array.from({ length: 6 }, (_, k) => {
          const a = Math.PI / 6 + (k * Math.PI) / 3;
          return `${(cx + Math.cos(a) * r * 0.92).toFixed(1)} ${(cy + Math.sin(a) * r * 0.92).toFixed(1)}`;
        });
        C.hex.push({ cx, cy, el: B.el('path', { d: `M${d.join(' L')} Z`, fill: 'none', stroke: 'rgba(61,220,255,.42)', 'stroke-width': px(4), 'stroke-linejoin': 'round' }, g) });
      }
    }
    // anode: graphite sheets (rounded bars), x 216..334
    C.bars = Array.from({ length: 15 }, (_, i) => {
      const y = 160 + i * 29;
      return { y, el: B.el('path', { fill: 'none', stroke: 'rgba(245,247,250,.5)', 'stroke-width': px(10), 'stroke-linecap': 'round' }, g) };
    });
    C.slots = [];
    for (let i = 0; i < 14; i++) for (const x of [234, 259, 284, 309]) C.slots.push([x, 160 + i * 29 + 14.5]);
    // separator (dashed) + knife tip
    C.sep = B.el('line', { x1: 200, x2: 200, y1: 108, y2: 108, stroke: 'rgba(245,247,250,.6)', 'stroke-width': px(5), 'stroke-dasharray': `${px(16)} ${px(12)}`, 'stroke-linecap': 'round' }, g);
    C.tip = B.el('circle', { r: px(9), fill: '#F5F7FA' }, g);
    // labels (block wipe via clip)
    const mkLabel = (text, x, color) => {
      const id = `clip-${text.replace(/\W/g, '')}`;
      const cp = B.el('clipPath', { id }, g);
      const rect = B.el('rect', { x: x - 72, y: 110, width: 0, height: 40 }, cp);
      // 48 px on screen (cap height ~34 px): readable on a phone
      const el = B.el('text', { x, y: 142, 'text-anchor': 'middle', 'font-size': px(48), 'font-weight': 500, 'letter-spacing': px(3), fill: color, 'clip-path': `url(#${id})` }, g, text);
      return { el, rect, x };
    };
    C.lblCat = mkLabel('CATHODE +', 124, '#3DDCFF');
    C.lblAno = mkLabel('ANODE −', 276, '#F5F7FA');
    C.lblIons = (() => {
      const cp = B.el('clipPath', { id: 'clip-ions' }, g);
      const rect = B.el('rect', { x: 54, y: 556, width: 0, height: 30 }, cp);
      const el = B.el('text', { x: 124, y: 578, 'text-anchor': 'middle', 'font-size': px(28), 'font-weight': 500, 'letter-spacing': px(6), fill: '#3DDCFF', 'clip-path': 'url(#clip-ions)' }, g, 'LITHIUM IONS');
      return { el, rect };
    })();
    // charging chevrons over the separator gate
    C.chev = Array.from({ length: 3 }, () => B.el('path', { fill: 'none', stroke: '#FFD60A', 'stroke-width': px(9), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g));
    // light trails for moving ions + spark rings when they pop
    C.trails = Array.from({ length: 56 }, () => B.el('path', { fill: 'none', stroke: 'rgba(61,220,255,.55)', 'stroke-width': 9, 'stroke-linecap': 'round' }, g));
    C.rings = Array.from({ length: 56 }, () => B.el('circle', { fill: 'none', stroke: '#3DDCFF', 'stroke-width': 2 }, g));
    // ions (56): glowing cyan dots with a light core
    C.ions = Array.from({ length: 56 }, () => {
      const el = B.el('g', {}, g);
      B.el('circle', { r: 10, fill: 'rgba(61,220,255,.25)' }, el);
      B.el('circle', { r: 6.5, fill: '#3DDCFF' }, el);
      B.el('circle', { r: 2.6, fill: '#F5F7FA' }, el);
      return el;
    });
    // pick 56 cathode sites (hex centres), deterministic shuffle
    const order = C.hex.map((h, i) => [hash(i, 404), h]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    C.sites = order.slice(0, 56).map((h) => [h.cx, h.cy]);
    const slotOrder = C.slots.map((s, i) => [hash(i, 505), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    C.dest = slotOrder;
    // box runner (yellow light running around the body on "box")
    C.runner = B.reg(B.el('path', { fill: 'none', stroke: '#FFD60A', 'stroke-linecap': 'round' }, B.bat.overlay));
  }

  // ---------------------------------------------------------------- ion motion (shared with S3)
  C.T = {};
  C.ionState = (i, t) => {
    const T = C.T;
    const wave2 = i >= 40;
    const pop = T.pop[i];
    const dep = wave2 ? T.dep2[i - 40] : T.dep[i];
    const dur = 0.55;
    const site = C.sites[i], dst = C.dest[i];
    const jit = T.jitter ? T.jitter(t) : 0;
    const s = spring(t - pop, springs.pop);
    let x = site[0], y = site[1];
    const p = clamp((t - dep) / dur);
    if (p > 0) {
      const e = ease.smoothInOut(p);
      const cy = lerp(site[1], dst[1], 0.5) + (hash(i, 606) - 0.5) * 60;
      const ctl = [200, cy];
      x = (1 - e) ** 2 * site[0] + 2 * (1 - e) * e * ctl[0] + e * e * dst[0];
      y = (1 - e) ** 2 * site[1] + 2 * (1 - e) * e * ctl[1] + e * e * dst[1];
    }
    // idle life + packed jitter
    x += wiggle(t, { freq: 0.9, amp: 1.6, seed: i * 3 + 1 }) + jit * wiggle(t, { freq: 9, amp: 3.2, seed: i * 3 + 2 });
    y += wiggle(t, { freq: 0.8, amp: 1.6, seed: i * 3 + 3 }) + jit * wiggle(t, { freq: 9, amp: 3.2, seed: i * 3 + 4 });
    const arrive = bump(t - dep - dur, { stiffness: 420, damping: 15 });
    return { x, y, s: s * (1 + 0.25 * arrive), moving: p > 0 && p < 1 };
  };

  C.drawCell = (t, opts = {}) => {
    const T = C.T;
    // lattice draws itself in from the centre
    C.hex.forEach((h, i) => {
      const d = Math.hypot(h.cx - 124, h.cy - 360) / 260;
      const k = spring(t - (T.build + 0.05 + d * 0.35), springs.snappy);
      h.el.setAttribute('transform', `translate(${h.cx} ${h.cy}) scale(${clamp(k, 0, 1.2).toFixed(3)}) translate(${-h.cx} ${-h.cy})`);
    });
    // graphite sheets: grow from the left, bow outward when packed
    const bow = opts.bow || 0;
    C.bars.forEach((b, i) => {
      const k = ease.snappyOut(prog(t, T.build + 0.1 + i * 0.022, 0.35));
      const x0 = 216, x1 = lerp(216, 334, k);
      const off = (i - 7) * (opts.expand || 0);
      const y = b.y + off;
      const mid = (x0 + x1) / 2;
      b.el.setAttribute('d', `M${x0} ${y.toFixed(1)} Q${mid} ${(y + bow * ((i - 7) / 7) * 9).toFixed(1)} ${x1.toFixed(1)} ${y.toFixed(1)}`);
    });
    // separator knife (top -> bottom on "Your battery")
    const kn = ease.snappyOut(prog(t, T.knife, 0.5));
    const y2 = lerp(108, 584, kn);
    C.sep.setAttribute('y2', y2.toFixed(1));
    C.tip.setAttribute('cx', 200); C.tip.setAttribute('cy', y2.toFixed(1));
    C.tip.style.opacity = kn > 0.001 && kn < 0.995 ? 1 : 0;
    // labels
    const wl = (L, at) => { const k = spring(t - at, springs.snappy); L.rect.setAttribute('width', (144 * clamp(k)).toFixed(1)); };
    wl(C.lblCat, T.labels); wl(C.lblAno, T.labels + 0.08);
    if (opts.labelsOut) {
      const w = (144 * (1 - clamp(opts.labelsOut))).toFixed(1);
      C.lblCat.rect.setAttribute('width', w); C.lblAno.rect.setAttribute('width', w);
    }
    C.lblIons.rect.setAttribute('width', (140 * clamp(spring(t - T.ionsLabel, springs.snappy))).toFixed(1));
    C.lblIons.el.style.opacity = 0;   // removed: too small to read; the VO + the ions carry it
    // chevrons marching through the gate while charging
    const ch = clamp(prog(t, T.charge - 0.05, 0.15)) * (1 - prog(t, T.chargeEnd, 0.3));
    C.chev.forEach((el, k) => {
      const ph = ((t - T.charge) * 1.6 + k / 3) % 1;
      const x = 186 + ease.smoothInOut(ph) * 28;
      el.setAttribute('d', `M${x.toFixed(1)} 334 L${(x + 9).toFixed(1)} 346 L${x.toFixed(1)} 358`);
      el.style.opacity = (ch * Math.sin(Math.PI * ph)).toFixed(3);
    });
    const panel = clamp(prog(t, T.build, 0.4));
    C.panCat.style.opacity = panel; C.panAno.style.opacity = panel;
    // ions + trails + pop rings
    C.ions.forEach((el, i) => {
      const st = C.ionState(i, t);
      el.setAttribute('transform', `translate(${st.x.toFixed(2)} ${st.y.toFixed(2)}) scale(${clamp(st.s, 0, 1.4).toFixed(3)})`);
      const tr = C.trails[i];
      if (st.moving) {
        const pv = C.ionState(i, t - 0.07);
        tr.setAttribute('d', `M${pv.x.toFixed(1)} ${pv.y.toFixed(1)} L${st.x.toFixed(1)} ${st.y.toFixed(1)}`);
        tr.style.opacity = 1;
      } else tr.style.opacity = 0;
      const rp = prog(t, T.pop[i], 0.3);
      const ring = C.rings[i];
      if (rp > 0 && rp < 1) {
        const site = C.sites[i];
        ring.setAttribute('cx', site[0]); ring.setAttribute('cy', site[1]);
        ring.setAttribute('r', (8 + 11 * ease.snappyOut(rp)).toFixed(2));
        ring.style.opacity = (1 - rp).toFixed(3);
      } else ring.style.opacity = 0;
    });
  };

  // ---------------------------------------------------------------- scene
  const S = {};
  B.scene({
    id: 'S2',
    pre: 0, post: 0,
    setup() {
      buildCell();
      const s3 = B.win('S3');
      Object.assign(C.T, {
        build: this.from + 0.02,
        knife: B.seg.S2.start,
        labels: B.w('S2', 'basically'),
        box: B.w('S2', 'box'),
        pop: [],
        ionsLabel: B.w('S2', 'lithium ions') + 0.1,
        charge: B.sub('S2', 0),                  // "Charging pushes them"
        chargeEnd: B.w('S2', 'other'),
        dep: [], dep2: [],
      });
      const T = C.T;
      T.pop = stagger(56, { start: B.w('S2', 'lithium ions'), each: 0.009, jitter: 0.6, seed: 12 });
      T.dep = stagger(40, { start: T.charge + 0.08, each: 0.032, jitter: 0.5, seed: 13 });
      T.dep2 = stagger(16, { start: B.seg.S3.start + 0.05, each: 0.03, jitter: 0.5, seed: 14 });
      S.T = T;
      [
        { name: 'whoosh_out', at: this.from, gain: -10 },
        { name: 'whoosh_tiny', at: T.knife, gain: -11, pitch: -5 },
        { name: 'tick', at: T.knife + 0.45, gain: -14 },
        { name: 'blip', at: T.labels, gain: -12, vary: 0.4 },
        { name: 'blip', at: T.labels + 0.08, gain: -13, vary: 0.4, pitch: 3 },
        { name: 'pop', at: T.box, gain: -8 },
        ...T.pop.filter((_, i) => i % 4 === 0).map((t, k) => ({ name: 'blip', at: t, gain: -15, vary: 0.8, pitch: 5, pan: (k % 2 ? 0.2 : -0.3) })),
        { name: 'electric_rise', at: T.charge, gain: -7, dur: 1.4, fade: 0.3 },
        { name: 'whoosh_in', end: T.charge + 0.35, gain: -10 },
        ...T.dep.filter((_, i) => i % 4 === 0).map((t) => ({ name: 'tick', at: t + 0.55, gain: -17, vary: 0.8, pan: 0.25 })),
      ].forEach(B.cue);
    },
    state(t) {
      const T = S.T;
      const anode = [HOST.cx + (275 - 200) * HOST.s, HOST.cy];
      const push = ease.smoothInOut(prog(t, T.chargeEnd - 0.2, this.to - T.chargeEnd + 0.2));
      // never a static slide: slow dolly + roll while explaining, then push into the anode
      const z = lerp(track(t, [[this.from, 1], [T.charge, 1.05, ease.gentle]]), 1.3, push);
      const F = [SAFE.cx, SAFE.cy];
      const pan = track(t, [[T.charge, 0], [T.chargeEnd, -28, ease.smoothInOut]]);
      const want = [lerp(anode[0], 600, push), anode[1]];
      const cam = { zoom: z, x: lerp(pan, want[0] - F[0] - z * (anode[0] - F[0]), push), y: want[1] - F[1] - z * (anode[1] - F[1]) };
      const boxGlow = bump(t - T.box, { stiffness: 200, damping: 12 });
      const bat = {
        cx: HOST.cx, cy: HOST.cy, s: HOST.s,
        level: 0, interior: 1, capOut: 1, ticks: 0,
        strokePx: lerp(40, 14, spring(t - this.from, { stiffness: 140, damping: 18 })),
        line: mix('#F5F7FA', '#FFD60A', clamp(boxGlow * 0.8)),
      };
      const bg = { mood: track(t, [[this.from, 0.85], [this.from + 0.5, 0, ease.smoothInOut]]), flow: 0 };
      cam.rot = track(t, [[this.from, -1.2], [T.charge, 1.0, ease.gentle], [this.to, 0, ease.smoothInOut]]);
      return { cam, bat, bg };
    },
    draw(t) {
      const T = S.T;
      C.drawCell(t);
      // runner light around the box on "box"
      const len = 2 * (360 + 548) - 8 * 72 + 2 * Math.PI * 72;
      const k = prog(t, T.box - 0.05, 0.7);
      if (k > 0 && k < 1) {
        C.runner.setAttribute('d', B.bat.body.getAttribute('d'));
        C.runner.setAttribute('stroke-width', (16 / HOST.s).toFixed(2));
        C.runner.setAttribute('stroke-dasharray', `${len * 0.18} ${len}`);
        C.runner.setAttribute('stroke-dashoffset', (-len * ease.smoothInOut(k)).toFixed(1));
        C.runner.style.opacity = Math.sin(Math.PI * k).toFixed(3);
        B.show(C.runner);
      }
    },
  });
})();
