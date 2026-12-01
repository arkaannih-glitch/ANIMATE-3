// S8 — CTA + loop. "Follow for more stuff nobody explained to you."
// The hourglass flips upright and un-pinches back into the (healthy, green) battery. FOLLOW /
// FOR MORE + the tagline "stuff nobody explained to you" (two lines). Then the CTA clears and everything eases into
// the exact state of frame 0 of S1 (position, size, 61->62% yellow fill, number inside,
// PCB pulses, camera) so the video loops seamlessly.
(function () {
  const { ease, spring, bump, springs, clamp, lerp, prog, track, wiggle, mix, SAFE, FPS } = M;
  const S = {};
  const CTA = { x: SAFE.cx, y: 590, s: 0.8 };
  const HOME = { x: SAFE.cx, y: 540, s: 0.8 };     // must equal S1 frame 0

  B.scene({
    id: 'S8',
    pre: 0, post: 0,
    setup() {
      const T = (S.T = {
        unpinch: this.from,
        follow: B.w('S8', 'Follow'),
        more: B.w('S8', 'more'),
        sub: 39.15,                                     // tagline early: readable for >= 1.5 s
        clear: 40.6,
        loop: 40.75,
        end: this.to,
      });
      const front = B.$('front');
      S.follow = B.reg(B.el('div', { class: 'item t-hero', style: 'font-size:210px;color:#F5F7FA;text-shadow:0 12px 0 rgba(4,6,12,.55)' }, front, 'FOLLOW'));
      S.more = B.reg(B.el('div', { class: 'item t-hero', style: 'font-size:180px;color:#F5F7FA;white-space:nowrap;text-shadow:0 11px 0 rgba(4,6,12,.55)' }, front));
      S.more.innerHTML = 'FOR <span style="display:inline-block;color:var(--yellow);transform-origin:50% 80%">MORE</span>';
      S.moreW = S.more.querySelector('span');
      S.sub = B.reg(B.el('div', { class: 'item t-label label', style: 'font-size:60px;font-weight:600;letter-spacing:0.1em;line-height:1.25;text-align:center;color:#F5F7FA' }, front));
      S.sub.innerHTML = 'STUFF NOBODY<br>EXPLAINED TO <span style="color:var(--cyan)">YOU</span>';
      for (const el of [S.follow, S.more]) M.fitText(el, 820);
      B.blur.push({ from: T.unpinch, to: T.unpinch + 0.4, sub: 12, shutter: 0.5 });
      B.impacts.push({ at: Math.round(T.follow * FPS) / FPS, strength: 0.25, x: SAFE.cx, y: 960, punch: 0.015, flash: false, aberration: false });
      [
        { name: 'whoosh_in', end: T.unpinch + 0.3, gain: -10 },
        { name: 'pop', at: T.unpinch + 0.32, gain: -9, vary: 0.4 },
        { name: 'whoosh_tiny', at: T.follow - 0.06, gain: -11 },
        { name: 'pop_big', at: T.follow, gain: -4 },
        { name: 'pop', at: T.more, gain: -5, pitch: 3 },
        { name: 'whoosh_tiny', at: T.sub, gain: -10 },
        { name: 'blip', at: T.sub + 0.08, gain: -10, pitch: 5, vary: 0.4 },
        { name: 'hum', at: T.more + 0.1, gain: -14, dur: 1.3, fade: 0.4, pitch: 3 },   // bed under the tagline (no silent gaps)
        { name: 'tick', at: B.w('S8', 'explained'), gain: -10, pitch: 4, vary: 0.4 },
        { name: 'whoosh_out', at: T.clear, gain: -11 },
        // the loop: charge layers start under the end so the wrap into 0.00 has no hole
        { name: 'electric_rise', at: T.loop, gain: -5 },
        { name: 'charge_up', at: T.loop + 0.15, gain: -4 },
      ].forEach(B.cue);
    },

    state(t) {
      const T = S.T;
      const up = spring(t - T.unpinch, { stiffness: 230, damping: 16 });
      const toCta = spring(t - T.unpinch - 0.1, { stiffness: 200, damping: 19 });
      const loop = ease.smoothInOut(prog(t, T.loop, T.end - T.loop - 0.12));
      const pos = {
        x: CTA.x, y: lerp(lerp(1085, CTA.y, toCta), HOME.y, loop), s: lerp(lerp(0.9, CTA.s, toCta), HOME.s, loop),
      };
      const level = lerp(0.45, 0.618, ease.smoothInOut(prog(t, T.loop, T.end - T.loop)));
      // the character reacts to the CTA: hops on "Follow" and on "more"
      const hop = bump(t - T.unpinch - 0.32, { stiffness: 300, damping: 12 })
        + 0.8 * bump(t - T.follow, { stiffness: 320, damping: 12 }) + 0.6 * bump(t - T.more, { stiffness: 320, damping: 12 });
      const bat = {
        cx: pos.x, cy: pos.y - 30 * hop, s: pos.s * (1 + 0.012 * Math.sin(t * 2 * Math.PI * 0.9) * (1 - loop)),
        r: 180 + 180 * up, pinch: 0.78 * (1 - up), capOut: clamp(1 - up * 1.4),
        sy: 1 + 0.05 * hop, sx: 1 - 0.03 * hop,
        level: up > 0.5 ? level : 0.45, sand: up > 0.5 ? null : { top: 1, bot: 0, flipped: true },   // continues S7's last state
        fill: mix('#3DDC84', B.ramp(0.618), loop), line: '#F5F7FA', strokePx: lerp(11, 13, up), ticks: loop, wave: 5, dim: 0,
      };
      // camera eases to S1's opening framing (zoom 1.04, no offset)
      const cam = { zoom: track(t, [[this.from, 1], [T.follow, 1.03, ease.gentle], [T.loop, 1.0, ease.gentle], [T.end, 1.04, ease.smoothInOut]]) };
      const bg = { mood: lerp(0, 0.15, loop), flow: loop };
      return { cam, bat, bg };
    },

    draw(t, ft, env) {
      const T = S.T;
      const out = (i) => ease.exit(prog(t, T.clear + i * 0.06, 0.25));
      if (t >= T.follow - 0.1) {
        const k = spring(t - T.follow + 0.08, { stiffness: 260, damping: 15 });
        const sq = bump(t - T.follow, { stiffness: 480, damping: 15 });
        B.wipe(S.follow, k, 'up');
        B.place(S.follow, SAFE.cx, 975 - 80 * out(0), { y: (1 - k) * 60, sx: 1 + 0.05 * sq, sy: 1 - 0.08 * sq, o: 1 - out(0) });
      }
      if (t >= T.follow + 0.12) {
        const k = spring(t - T.follow - 0.18, { stiffness: 260, damping: 15 });
        const pm = bump(t - T.more, { stiffness: 420, damping: 13 });
        M.set(S.moreW, { s: 1 + 0.14 * pm, r: -4 * pm });
        B.wipe(S.more, k, 'up');
        B.place(S.more, SAFE.cx, 1165 - 80 * out(1), { y: (1 - k) * 60, o: 1 - out(1) });
      }
      if (t >= T.sub) {
        const k = spring(t - T.sub, springs.snappy);
        B.wipe(S.sub, k, 'center');
        B.place(S.sub, SAFE.cx, 1340 - 80 * out(3), { y: 30 * (1 - k), o: 1 - out(3) });
      }
      // percentage reappears inside the battery for the loop (same placement as S1)
      if (ft >= T.loop + 0.1) {
        const b = env.batF;
        const [x, y] = B.batToWorld(b, 200, 362);
        const sIn = (0.78 * 300 * b.s) / (2.19 * 250);
        const k = spring(ft - T.loop - 0.1, springs.pop);
        B.hudSet('s8pct', { text: `${Math.round(b.level * 100)}%`, x, y, size: 250, color: '#FFFFFF', shadow: 'strong', s: sIn * lerp(0.5, 1, k), o: clamp(k * 3) });   // = S1 frame 0
      }
    },
  });
})();
