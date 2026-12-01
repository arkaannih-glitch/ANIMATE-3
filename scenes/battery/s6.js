// S6 — Let the phone handle it. "And you don't have to babysit it. Most phones now have a
// charge limit or optimized charging. Check your battery settings."
// The gauge bends back into the battery (reverse of wow 2). Time-lapse night / day / night:
// each night it charges and STOPS at 80% by itself (the 80 line lights up), by day it drains;
// the number only ever counts continuously. Then a generic
// settings card slides up; rows highlight on their words; punch-in; toggle ON on "settings".
// Exit: the camera zooms out into the toggle knob.
(function () {
  const { ease, spring, bump, springs, clamp, lerp, prog, track, wiggle, mix, SAFE, FPS } = M;
  const S = {};
  const G = B.gauge;
  const TL = { x: SAFE.cx, y: 800, s: 0.9 };       // time-lapse battery
  const HDR = { x: SAFE.cx, y: 560, s: 0.65 };     // battery as the card's header
  const CARD = { x: SAFE.cx, y: 1130, w: 712, h: 470 };   // 712: stays inside x 140..940 through the 1.12x punch-in

  B.scene({
    id: 'S6',
    pre: 0, post: 0,
    setup() {
      const T = (S.T = {
        unbend: this.from,
        tl: B.seg.S6.start + 0.05,
        card: B.sub('S6', 0),
        limit: B.w('S6', 'charge limit'),
        opt: B.w('S6', 'optimized charging'),
        check: B.sub('S6', 1),
        on1: Math.round(B.w('S6', 'settings') * FPS) / FPS,
        out: B.seg.S6.end,
      });
      T.on2 = T.on1 + 0.2;
      // night 1 (0.35 -> 0.80, hold) / day (0.80 -> 0.40) / night 2 (0.40 -> 0.80, hold)
      const D = T.card - 0.15 - T.tl;
      S.segs = [
        { a: T.tl, b: T.tl + 0.38 * D, night: true, from: 0.35, to: 0.8 },
        { a: T.tl + 0.38 * D, b: T.tl + 0.62 * D, night: false, from: 0.8, to: 0.4 },
        { a: T.tl + 0.62 * D, b: T.card - 0.15, night: true, from: 0.4, to: 0.8 },
      ];
      S.CHARGE = 0.62;                        // share of a night spent charging; the rest is the hold at 80
      S.hits = S.segs.filter((g) => g.night).map((g) => g.a + S.CHARGE * (g.b - g.a));
      const front = B.$('front');
      // sun & moon icons for the time-lapse
      S.moon = B.reg(B.el('svg', { class: 'item', viewBox: '0 0 200 200', style: 'width:150px;height:150px;overflow:visible' }, front));
      B.el('path', { d: 'M128 34 A72 72 0 1 0 166 142 A58 58 0 1 1 128 34 Z', fill: '#1B2547', stroke: '#F5F7FA', 'stroke-width': 14, 'stroke-linejoin': 'round' }, S.moon);
      S.sun = B.reg(B.el('svg', { class: 'item', viewBox: '0 0 200 200', style: 'width:150px;height:150px;overflow:visible' }, front));
      B.el('circle', { cx: 100, cy: 100, r: 42, fill: '#FFD60A', stroke: '#F5F7FA', 'stroke-width': 12 }, S.sun);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        B.el('path', { d: `M${100 + Math.cos(a) * 64} ${100 + Math.sin(a) * 64} L${100 + Math.cos(a) * 84} ${100 + Math.sin(a) * 84}`, stroke: '#F5F7FA', 'stroke-width': 12, 'stroke-linecap': 'round' }, S.sun);
      }
      // 80% limit line inside the battery (battery-local overlay)
      S.limitGlow = B.reg(B.el('path', { d: `M40 ${590 - 488 * 0.8} H360`, stroke: '#FFD60A', 'stroke-linecap': 'round', opacity: 0 }, B.bat.overlay));
      S.limit = B.reg(B.el('path', { d: `M56 ${590 - 488 * 0.8} H344`, stroke: '#FFD60A', 'stroke-width': 10, 'stroke-dasharray': '22 16', 'stroke-linecap': 'round' }, B.bat.overlay));
      // settings card (generic UI, no OS look-alike)
      S.card = B.reg(B.el('div', { class: 'item', style: `width:${CARD.w}px;height:${CARD.h}px;border-radius:48px;background:#111829;border:4px solid rgba(245,247,250,.14);box-shadow:0 24px 0 rgba(4,6,12,.45);padding:44px 40px;font-family:'Space Grotesk',sans-serif` }, front));
      S.card.innerHTML = `
        ${[['Charge limit', '80%'], ['Optimized charging', '']].map(([a, b], i) => `
          <div class="row" style="position:relative;height:${i ? 170 : 190}px;display:flex;align-items:center;justify-content:space-between;${i ? '' : 'border-bottom:3px solid rgba(245,247,250,.1)'}">
            <div class="hl" style="position:absolute;left:-24px;top:22px;bottom:22px;width:0;border-radius:22px;background:rgba(61,220,255,.22)"></div>
            <div style="position:relative">
              <div class="ttl" style="font-size:50px;font-weight:500;color:#F5F7FA;letter-spacing:-0.01em">${a}</div>
              ${b ? `<div class="val" style="display:inline-block;font-size:58px;font-weight:700;color:var(--yellow);margin-top:4px;transform-origin:0 60%">${b}</div>` : ''}
            </div>
            <div class="tg" style="position:relative;width:136px;height:78px;border-radius:39px;background:#2A3350;flex:none">
              <div class="kn" style="position:absolute;left:9px;top:9px;width:60px;height:60px;border-radius:30px;background:#F5F7FA;box-shadow:0 5px 0 rgba(4,6,12,.35)"></div>
            </div>
          </div>`).join('')}`;
      S.hl = [...S.card.querySelectorAll('.hl')];
      S.rows = [...S.card.querySelectorAll('.row')];
      S.ttl = [...S.card.querySelectorAll('.ttl')];
      S.val = S.card.querySelector('.val');
      S.auto = B.reg(B.el('div', { class: 'item t-label label', style: 'font-size:52px' }, front));
      S.auto.innerHTML = 'AUTO-LIMIT <span style="color:var(--yellow)">· 80%</span>';
      S.tg = [...S.card.querySelectorAll('.tg')];
      S.kn = [...S.card.querySelectorAll('.kn')];
      // knob 1 centre in world coords (card is placed with its centre at CARD.x, CARD.y)
      S.knob1 = [CARD.x + CARD.w / 2 - 40 - 4 - 136 + 9 + 30 + 58, CARD.y - CARD.h / 2 + 44 + 4 + 95];

      const F = [SAFE.cx, SAFE.cy];
      const ROW = [CARD.x, S.knob1[1]];
      S.cam = (t) => {
        const zN = track(t, [[this.from, 1], [T.card, 1.03, ease.gentle], [T.card + 0.4, 1.0, ease.gentle], [T.check, 1.07, ease.gentle]]);
        const pin = ease.smoothInOut(prog(t, T.check, 0.45));
        const scr = [lerp(F[0] + zN * (ROW[0] - F[0]), SAFE.cx, pin), lerp(F[1] + zN * (ROW[1] - F[1]), 960, pin)];
        const z1 = lerp(zN, 1.12, pin);
        const c1 = { x: scr[0] - F[0] - z1 * (ROW[0] - F[0]), y: scr[1] - F[1] - z1 * (ROW[1] - F[1]) };
        const K = S.knob1;
        const ks = [F[0] + z1 * (K[0] - F[0]) + c1.x, F[1] + z1 * (K[1] - F[1]) + c1.y];
        const dive = ease.accel(prog(t, T.out - 0.18, this.to - T.out + 0.18));
        const z = lerp(z1, 0.08, dive);
        return { zoom: z, x: ks[0] - F[0] - z * (K[0] - F[0]), y: ks[1] - F[1] - z * (K[1] - F[1]), knob: ks };
      };
      B.knobScreen = S.cam(this.to - 0.2).knob;     // S7's ring burst starts here
      B.impacts.push({ at: T.on1, strength: 0.25, x: S.knob1[0], y: S.knob1[1], punch: 0.012, flash: false, aberration: false });
      B.blur.push({ from: T.out - 0.2, to: this.to, sub: 18, shutter: 0.6 });
      [
        { name: 'whoosh_out', at: this.from, gain: -10, pitch: -2 },
        ...S.segs.map((g, i) => ({ name: 'whoosh_tiny', at: g.a, gain: -15, pitch: g.night ? 3 : -3 })),
        ...S.hits.map((h, i) => ({ name: 'tick', at: h, gain: -11, pitch: i * 2 })),
        ...S.hits.map((h) => ({ name: 'blip', at: h + 0.03, gain: -15, pitch: 5, vary: 0.3 })),
        { name: 'whoosh_in', end: T.card + 0.25, gain: -9 },
        { name: 'whoosh_tiny', at: T.limit - 0.05, gain: -15 },
        { name: 'blip', at: T.limit, gain: -12, vary: 0.3 },
        { name: 'whoosh_tiny', at: T.opt - 0.05, gain: -15, pitch: 2 },
        { name: 'blip', at: T.opt, gain: -12, pitch: 3, vary: 0.3 },
        { name: 'whoosh_tiny', at: T.check, gain: -12, pitch: -2 },
        { name: 'tick', at: T.on1, gain: -8 },
        { name: 'pop', at: T.on1, gain: -8, pitch: 2 },
        { name: 'tick', at: T.on2, gain: -11, pitch: 2 },
        { name: 'whoosh_slam', end: this.to - 0.04, gain: -6, pitch: 4 },   // gap before S7's burst
      ].forEach(B.cue);
    },

    // which time-lapse segment owns t, and how far into it we are
    seg(t) {
      const g = S.segs.find((x) => t < x.b) || S.segs[S.segs.length - 1];
      return { g, u: clamp((t - g.a) / (g.b - g.a)) };
    },
    level(t) {
      const { g, u } = this.seg(t);
      return g.night ? lerp(g.from, g.to, ease.smoothInOut(clamp(u / S.CHARGE))) : lerp(g.from, g.to, ease.smoothInOut(u));
    },
    // 1 while a night is holding at the limit (the line is lit), with a pop when it is reached
    held(t) {
      if (t < S.T.tl) return 0;
      const { g, u } = this.seg(t);
      return g.night ? clamp((u - S.CHARGE) / 0.04) : 0;
    },

    state(t) {
      const T = S.T;
      // 1) un-bend the gauge back into the battery
      const m = 1 - ease.smoothInOut(prog(t, T.unbend, 0.45));
      const mid1 = [TL.x, TL.y + 26 * TL.s];
      const u = 1 - m;
      const mid = [lerp(G.mid1[0], mid1[0], u), lerp(G.mid1[1], mid1[1], u)];
      let bat = { ...G.bat(m, mid, lerp(G.GAUGE.s, TL.s, u)), line: '#F5F7FA', strokePx: 12, ticks: 0, dim: 0, fill: '#3DDC84', level: 0.35 * clamp((0.3 - m) / 0.3) };   // fill returns only once it is a battery again
      // 2) time-lapse: charge at night, stop at 80% by itself, drain in the day
      if (t >= T.tl) {
        bat.level = this.level(Math.min(t, T.card - 0.15));
        bat.wave = 4 + 6 * S.hits.reduce((a, h) => a + bump(t - h, { stiffness: 300, damping: 12 }), 0);
      }
      // 3) card: battery becomes the header (still >= 60% of its S1 size... 0.6 / 0.7)
      const toHdr = spring(t - T.card, { stiffness: 200, damping: 20 });
      if (t >= T.card - 0.15) {
        bat.cx = lerp(TL.x, HDR.x, toHdr); bat.cy = lerp(TL.y, HDR.y, toHdr); bat.s = lerp(TL.s, HDR.s, toHdr);
        const pulse = bump(t - T.on1, { stiffness: 300, damping: 12 });
        const hop = bump(t - T.limit, { stiffness: 320, damping: 12 }) + bump(t - T.opt, { stiffness: 320, damping: 12 });
        bat.s *= 1 + 0.06 * pulse;
        bat.cy -= 22 * hop; bat.sy = 1 + 0.04 * hop; bat.sx = 1 - 0.025 * hop;
      }
      let night = 0, nightS = 0;
      if (t >= T.tl && t < T.card) {
        const { g, u } = this.seg(t);
        night = g.night ? 1 : 0;
        nightS = g.night ? clamp(Math.sin(Math.PI * u) * 1.6) : 0;
      }
      // camera: punch-in on "Check" keeps the whole row readable (row centre pinned), then the
      // exit zooms OUT into the toggle knob, pinned where it currently is on screen.
      const cam = S.cam(t);
      const bg = { mood: 0, night: nightS, flow: night * 0.8 };
      return { cam, bat, bg };
    },

    draw(t, ft, env) {
      const T = S.T;
      // sun / moon orbit over the battery during the time-lapse
      if (t >= T.tl - 0.1 && t < T.card + 0.1) {
        const { g, u: local } = this.seg(Math.max(t, T.tl));
        const isNight = g.night;
        const ang = Math.PI * (1.08 - 1.16 * ease.smoothInOut(local));
        const x = TL.x + Math.cos(ang) * 300, y = TL.y - 40 - Math.sin(ang) * 380;   // orbit stays inside x 140..940
        const vis = Math.sin(Math.PI * local);
        B.place(isNight ? S.moon : S.sun, x, y, { s: lerp(0.6, 1, vis), r: local * 60 - 30, o: clamp(vis * 3) });
      }
      // AUTO-LIMIT label under the time-lapse battery (block wipe), pushed out by the card
      if (t >= T.tl + 0.25 && t < T.card + 0.35) {
        const k = spring(t - T.tl - 0.25, springs.snappy);
        const out = ease.exit(prog(t, T.card - 0.05, 0.3));
        B.wipe(S.auto, k, 'center');
        B.place(S.auto, SAFE.cx, 1235 + 160 * out, { o: 1 - out });
      }
      // 80% limit line (time-lapse + card header)
      if (t >= T.tl + 0.1) {
        B.show(S.limit);
        // dim while charging toward it, lit (thicker, glowing, popped) while the night holds at 80
        const lit = Math.max(this.held(t), clamp(prog(t, T.card, 0.3)));
        const pop = S.hits.reduce((a, h) => a + bump(t - h, { stiffness: 420, damping: 13 }), 0);
        const w = (10 / Math.max(0.5, env.bat.s)) * 0.8 * (1 + 0.6 * lit + 0.5 * pop);
        S.limit.setAttribute('stroke-width', w.toFixed(2));
        S.limit.setAttribute('stroke', mix('#8C7A2A', '#FFD60A', lit));
        S.limit.style.opacity = clamp(prog(t, T.tl + 0.1, 0.2)).toFixed(3);
        B.show(S.limitGlow);
        S.limitGlow.setAttribute('stroke-width', (w * 3.2).toFixed(2));
        S.limitGlow.style.opacity = (0.22 * lit * (0.85 + 0.15 * Math.sin(t * 9))).toFixed(3);
      }
      // number inside the battery (sharp)
      if (ft >= T.tl) {
        const b = env.batF;
        const [x, y] = B.batToWorld(b, 200, 400);
        B.hudSet('s6pct', { text: `${Math.round(b.level * 100)}%`, x, y, size: 250, s: 0.32 * b.s, color: '#FFFFFF', shadow: 'strong', o: 1 - ease.exit(prog(ft, T.out - 0.15, 0.15)) });
      }
      // settings card
      if (t >= T.card - 0.1) {
        const k = spring(t - T.card, { stiffness: 230, damping: 21 });
        B.place(S.card, CARD.x, lerp(1900, CARD.y, k), { r: (1 - k) * 4 });
        const hl = (i, at) => {
          const p = ease.snappyOut(prog(t, at - 0.05, 0.3));
          const off = ease.exit(prog(t, at + 0.9, 0.3));
          S.hl[i].style.width = `${((CARD.w - 32) * p).toFixed(1)}px`;   // row highlight spans the card's inner width
          S.hl[i].style.opacity = (1 - off).toFixed(3);
          S.ttl[i].style.color = mix('#F5F7FA', '#3DDCFF', p * (1 - off));
        };
        const vp = bump(t - T.limit - 0.05, { stiffness: 380, damping: 12 });
        S.val.style.transform = `scale(${(1 + 0.3 * vp).toFixed(3)}) rotate(${(-6 * vp).toFixed(2)}deg)`;
        hl(0, T.limit); hl(1, T.opt);
        // rows settle in one after another (overlapping action), not as one dead slab
        S.rows.forEach((row, i) => {
          const q = spring(t - T.card - 0.12 - i * 0.09, { stiffness: 260, damping: 18 });
          row.style.transform = `translateY(${((1 - q) * 70).toFixed(1)}px)`;
          row.style.opacity = clamp(q * 2).toFixed(3);
        });
        [[0, T.on1], [1, T.on2]].forEach(([i, at]) => {
          const p = spring(t - at, { stiffness: 380, damping: 18 });
          const sq = bump(t - at, { stiffness: 420, damping: 14 });
          S.kn[i].style.transform = `translateX(${(58 * p).toFixed(2)}px) scale(${(1 + 0.12 * sq).toFixed(3)}, ${(1 - 0.1 * sq).toFixed(3)})`;
          S.tg[i].style.background = mix('#2A3350', '#3DDC84', clamp(p));
        });
      }
    },
  });
})();
