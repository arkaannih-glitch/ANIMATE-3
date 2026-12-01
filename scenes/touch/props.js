// Objects on the desk. Each is its own positioned element (HTML or an <svg>), so its shadow can follow
// the lamp: K.shadowCSS(h) with h = height above the mat. Anchor = the "business end" (tip / centre).
(function () {
  const { clamp, lerp, wiggle, hash, mix } = M;
  const P = (K.PROPS = {});
  const svgObj = (parent, id, vb, w, h) => K.reg(K.el('svg', { id, class: 'obj', viewBox: vb, width: w, height: h }, parent));

  // ---------------------------------------------------------------- phone (from the reference CSS)
  P.CHAT = [['them', 'dinner at 7?'], ['me', 'yes'], ['them', 'bring snacks pls'], ['me', 'on it']];
  P.makePhone = (parent, id) => {
    const el = K.reg(K.html(parent, 'phone', `
      <div class="scr">
        <div class="chat">
          <div class="top"><div class="av"></div>Mom</div>
          <div class="msgs">
            ${P.CHAT.map(([who, txt]) => `<div class="b ${who === 'me' ? 'me' : ''}">${txt}</div>`).join('')}
            <div class="b typing"><i></i><i></i><i></i></div>
            <div class="b late">why are you texting with a sausage</div>
          </div>
        </div>
        <div class="kb">
          <div class="inp"><span class="typed"></span><span class="caret"></span></div>
          ${['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((r) => `<div class="row">${[...r].map((c) => `<div class="k">${c}</div>`).join('')}</div>`).join('')}
          <div class="row"><div class="k space"></div></div>
        </div>
        <div class="off"></div>
        <svg class="scrfx" viewBox="0 0 408 848" width="408" height="848"></svg>
        <div class="glare"></div>
      </div>`));
    el.id = id;
    const q = (s) => el.querySelector(s);
    const ph = { el, msgs: q('.msgs'), typing: q('.typing'), late: q('.late'), bubbles: [...el.querySelectorAll('.b:not(.typing):not(.late)')],
      dots: [...el.querySelectorAll('.typing i')], kb: q('.kb'), typed: q('.typed'), caret: q('.caret'), keys: [...el.querySelectorAll('.k')], fx: q('.scrfx'), chat: q('.chat'), off: q('.off') };
    return ph;
  };
  // screen-local (0..408 x 0..848) -> world, for a phone drawn at (x, y) with scale s
  P.SCR = { w: 408, h: 848, ox: 16, oy: 16 };
  P.scrToWorld = (st, lx, ly) => [st.x + (lx + P.SCR.ox - K.PHONE.w / 2) * st.s, st.y + (ly + P.SCR.oy - K.PHONE.h / 2) * st.s];
  // st: { x, y, s, o, h (lift), typing 0..1, late 0..1, kb 0..1, typed, caret, lit: {keyIdx: a}, scroll, jitter }
  P.drawPhone = (ph, t, st) => {
    K.place(ph.el, st.x, st.y, { s: st.s ?? 1, o: st.o ?? 1 });
    ph.off.style.opacity = '0';
    ph.el.style.filter = K.shadowCSS(st.h ?? 14, 0.5);
    P.phoneInner(ph, t, st);
  };
  // everything inside the phone (also used when the phone is mapped onto a 3D plane): set every frame
  P.phoneInner = (ph, t, st) => {    // typing indicator -> the late message
    const ty = st.typing || 0, la = st.late || 0;
    ph.typing.style.display = ty > 0.001 && la < 0.5 ? '' : 'none';
    ph.typing.style.opacity = ty.toFixed(3);
    ph.typing.style.transform = `translateY(${(14 * (1 - ty)).toFixed(1)}px)`;
    ph.dots.forEach((d, i) => { d.style.transform = `translateY(${(-6 * Math.max(0, Math.sin(t * 9 - i * 0.9))).toFixed(1)}px)`; });
    ph.late.style.display = la > 0.001 ? '' : 'none';
    ph.late.style.opacity = clamp(la * 2).toFixed(3);
    ph.late.style.transform = `translateY(${(18 * (1 - la)).toFixed(1)}px) scale(${lerp(0.94, 1, la).toFixed(3)})`;
    ph.msgs.style.transform = `translateY(${(-(st.scroll || 0)).toFixed(1)}px)`;
    ph.bubbles.forEach((b, i) => { b.style.transform = st.jitter ? `translateX(${st.jitter(i).toFixed(1)}px)` : ''; });
    // keyboard
    const kb = st.kb || 0;
    ph.kb.style.transform = `translateY(${(380 * (1 - kb)).toFixed(1)}px)`;
    ph.kb.style.display = kb > 0.001 ? '' : 'none';
    ph.typed.textContent = st.typed || '';
    ph.caret.style.opacity = st.caret ?? 0;
    ph.keys.forEach((k, i) => {
      const a = (st.lit && st.lit[i]) || 0;
      k.style.background = a > 0.01 ? mix('#FFFFFF', '#FFD95E', a) : '';
      k.style.transform = a > 0.01 ? `translateY(${(2 * a).toFixed(2)}px)` : '';
    });
  };

  // ---------------------------------------------------------------- sausage (reference gradients)
  // anchor = the tip (top centre); held at the reference angle (-16°) while it taps
  P.makeSausage = (parent, id, w = 128, h = 512) => {
    const el = K.reg(K.html(parent, 'sau', '<div class="body"></div><div class="tie"></div>', `width:${w}px;height:${h}px`));
    el.id = id;
    return el;
  };
  P.drawSausage = (el, { x, y, r = -16, s = 1, h = 40, o = 1 }) => {
    K.place(el, x, y, { r, s, o, ax: 0.5, ay: 0.02 });
    el.style.filter = K.shadowCSS(h + 10, 0.42);
  };

  // ---------------------------------------------------------------- hand (pointing; tip at 0,0, arm goes +y)
  const skinDefs = (id, glove) => glove ? `
    <pattern id="${id}knit" width="22" height="18" patternUnits="userSpaceOnUse"><path d="M0 2 L5.5 14 L11 2 M11 2 L16.5 14 L22 2" fill="none" stroke="#6f7273" stroke-width="3" stroke-linejoin="round" opacity=".7"/><path d="M0 2 L5.5 14 L11 2" fill="none" stroke="#c2c5c5" stroke-width="1.4" opacity=".55" transform="translate(-1 -2)"/></pattern>
    <linearGradient id="${id}f" x1="0" x2="1"><stop offset="0" stop-color="#6c6f70"/><stop offset=".32" stop-color="#9da0a1"/><stop offset=".55" stop-color="#b3b6b6"/><stop offset="1" stop-color="#6a6d6e"/></linearGradient>
    <linearGradient id="${id}c" x1="0" x2="1"><stop offset="0" stop-color="#555859"/><stop offset=".45" stop-color="#7d8081"/><stop offset="1" stop-color="#505354"/></linearGradient>` : `
    <linearGradient id="${id}f" x1="0" x2="1"><stop offset="0" stop-color="#a9694f"/><stop offset=".25" stop-color="#d99b7b"/><stop offset=".48" stop-color="#f2c2a2"/><stop offset=".72" stop-color="#d9997a"/><stop offset="1" stop-color="#a5654b"/></linearGradient>
    <linearGradient id="${id}n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8e3d8"/><stop offset="1" stop-color="#e6b5a1"/></linearGradient>
    <linearGradient id="${id}c" x1="0" x2="1"><stop offset="0" stop-color="#1e2c66"/><stop offset=".5" stop-color="#2f4596"/><stop offset="1" stop-color="#1c285c"/></linearGradient>`;
  P.makeHand = (parent, id, { glove = false } = {}) => {
    const W = glove ? 128 : 100;
    const svg = svgObj(parent, id, '-260 -30 520 1300', 520, 1300);
    const defs = K.el('defs', {}, svg); defs.innerHTML = skinDefs(id, glove);
    const fill = `url(#${id}f)`, edge = glove ? '#5b5e5f' : '#9a5e45';
    const sw = { stroke: edge, 'stroke-width': 3, 'stroke-linejoin': 'round' };
    // arm / sleeve (runs off frame)
    if (!glove) {
      K.el('path', { d: 'M-120 520 C -126 700 -132 900 -140 1270 L 150 1270 C 140 900 132 700 126 520 Z', fill: `url(#${id}c)` }, svg);
      for (let i = 0; i < 9; i++) K.el('path', { d: `M${-110 + i * 28} 560 V 720`, stroke: 'rgba(255,255,255,.12)', 'stroke-width': 6 }, svg);
      K.el('path', { d: 'M-122 548 Q 2 576 126 548', fill: 'none', stroke: 'rgba(0,0,0,.25)', 'stroke-width': 8 }, svg);
    } else {
      K.el('path', { d: 'M-170 600 C -176 800 -180 1000 -184 1270 L 190 1270 C 186 1000 180 800 174 600 Z', fill: '#22305f' }, svg);   // jacket sleeve
      K.el('path', { d: 'M-172 610 Q 0 650 176 610', fill: 'none', stroke: 'rgba(0,0,0,.3)', 'stroke-width': 10 }, svg);
      K.el('path', { d: 'M-150 470 L -156 640 Q 0 668 160 640 L 154 470 Z', fill: `url(#${id}c)` }, svg);                                // knit cuff
      for (let i = 0; i < 12; i++) K.el('path', { d: `M${-140 + i * 26} 486 V 640`, stroke: 'rgba(255,255,255,.16)', 'stroke-width': 7 }, svg);
    }
    // fist (palm + three curled fingers) and thumb
    K.el('path', { d: 'M-150 300 Q -160 230 -96 214 L 70 214 Q 140 222 140 300 L 136 470 Q 120 560 0 566 Q -130 562 -146 470 Z', fill, ...sw }, svg);
    if (glove) K.el('path', { d: 'M-150 300 Q -160 230 -96 214 L 70 214 Q 140 222 140 300 L 136 470 Q 120 560 0 566 Q -130 562 -146 470 Z', fill: `url(#${id}knit)` }, svg);
    for (let i = 0; i < 3; i++) {
      const y = 262 + i * 76;
      K.el('path', { d: `M-150 ${y} Q -100 ${y - 18} -52 ${y + 2}`, fill: 'none', stroke: glove ? '#5b5e5f' : '#b97c60', 'stroke-width': glove ? 6 : 5, 'stroke-linecap': 'round', opacity: 0.8 }, svg);
      if (!glove) K.el('path', { d: `M-140 ${y + 14} Q -100 ${y + 2} -60 ${y + 16}`, fill: 'none', stroke: 'rgba(255,230,210,.45)', 'stroke-width': 4, 'stroke-linecap': 'round' }, svg);
    }
    K.el('path', { d: 'M96 286 Q 178 290 166 384 Q 152 452 70 440 Q 52 400 72 330 Z', fill, ...sw }, svg);
    if (glove) K.el('path', { d: 'M96 286 Q 178 290 166 384 Q 152 452 70 440 Q 52 400 72 330 Z', fill: `url(#${id}knit)` }, svg);
    // index finger
    K.el('rect', { x: -W / 2, y: 0, width: W, height: 330, rx: W / 2, fill, ...sw }, svg);
    if (glove) {
      K.el('rect', { x: -W / 2, y: 0, width: W, height: 330, rx: W / 2, fill: `url(#${id}knit)` }, svg);
      K.el('path', { d: `M${-W / 2 + 10} 120 Q 0 108 ${W / 2 - 10} 120`, fill: 'none', stroke: 'rgba(60,62,63,.4)', 'stroke-width': 5 }, svg);
    } else {
      K.el('rect', { x: -27, y: 16, width: 54, height: 66, rx: 24, fill: `url(#${id}n)`, stroke: '#c98f78', 'stroke-width': 2.5 }, svg);
      K.el('path', { d: 'M-15 30 Q -12 22 -2 22', fill: 'none', stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.85 }, svg);
      K.el('path', { d: 'M-24 168 Q 0 158 24 168 M-22 196 Q 0 188 22 196', fill: 'none', stroke: '#b97c60', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.7 }, svg);
    }
    K.el('path', { d: `M${-W / 2 + 14} 50 Q ${-W / 2 + 8} 160 ${-W / 2 + 16} 260`, fill: 'none', stroke: 'rgba(255,240,228,.35)', 'stroke-width': 8, 'stroke-linecap': 'round' }, svg);
    return svg;
  };
  // flip: pointing down (comes from above). h = height of the fingertip above the surface
  P.drawHand = (el, { x, y, r = 0, s = 1, h = 40, flip = false, o = 1 }) => {
    K.place(el, x, y, { r, s, sy: flip ? -1 : 1, o, ax: 260 / 520, ay: 30 / 1300 });
    el.style.filter = K.shadowCSS(h + 16, 0.4);
  };

  // ---------------------------------------------------------------- clear plastic pen (tip at 0,0 pointing down in local -y? no: tip at bottom)
  P.makePen = (parent, id) => {
    const svg = svgObj(parent, id, '-60 -620 120 640', 120, 640);
    K.el('defs', {}, svg).innerHTML = `<linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="rgba(255,255,255,.55)"/><stop offset=".18" stop-color="rgba(244,239,226,.12)"/><stop offset=".7" stop-color="rgba(244,239,226,.08)"/><stop offset=".86" stop-color="rgba(255,255,255,.5)"/><stop offset="1" stop-color="rgba(200,200,200,.2)"/></linearGradient>`;
    K.el('path', { d: 'M-8 -60 L0 0 L8 -60 Z', fill: '#c9ccd1' }, svg);
    K.el('path', { d: 'M-30 -150 L-10 -56 L10 -56 L30 -150 Z', fill: 'rgba(244,239,226,.25)', stroke: 'rgba(255,255,255,.7)', 'stroke-width': 2.5 }, svg);
    K.el('rect', { x: -9, y: -560, width: 18, height: 470, rx: 9, fill: '#2F6FD6', opacity: 0.9 }, svg);             // ink tube
    K.el('rect', { x: -9, y: -560, width: 6, height: 470, rx: 3, fill: '#8fb6ff', opacity: 0.6 }, svg);
    K.el('rect', { x: -30, y: -560, width: 60, height: 412, rx: 14, fill: `url(#${id}g)`, stroke: 'rgba(255,255,255,.75)', 'stroke-width': 2.5 }, svg); // clear barrel
    K.el('path', { d: 'M-30 -470 h-4 M-30 -380 h-4', stroke: 'rgba(255,255,255,.5)', 'stroke-width': 2 }, svg);
    K.el('rect', { x: -32, y: -612, width: 64, height: 64, rx: 14, fill: '#2A3F8F' }, svg);                        // cap
    K.el('path', { d: 'M24 -600 h12 v170 h-10', fill: 'none', stroke: '#2A3F8F', 'stroke-width': 9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    return svg;
  };
  P.drawPen = (el, { x, y, r = 0, s = 1, h = 40, o = 1 }) => {
    K.place(el, x, y, { r, s, o, ax: 0.5, ay: 620 / 640 });
    el.style.filter = K.shadowCSS(h + 12, 0.3);
  };

  // ---------------------------------------------------------------- small props for S6 / S8
  P.makeWeight = (parent, id) => {
    const svg = svgObj(parent, id, '-120 -230 240 240', 240, 240);
    K.el('defs', {}, svg).innerHTML = `<linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="#26282a"/><stop offset=".35" stop-color="#55595d"/><stop offset=".55" stop-color="#6b7075"/><stop offset="1" stop-color="#202224"/></linearGradient>`;
    K.el('path', { d: 'M-52 -150 Q -56 -222 0 -222 Q 56 -222 52 -150', fill: 'none', stroke: `url(#${id}g)`, 'stroke-width': 30, 'stroke-linecap': 'round' }, svg);
    K.el('path', { d: 'M-80 0 Q -118 -52 -108 -100 Q -92 -170 0 -170 Q 92 -170 108 -100 Q 118 -52 80 0 Z', fill: `url(#${id}g)` }, svg);
    K.el('path', { d: 'M-72 -110 Q -66 -138 -40 -148', fill: 'none', stroke: 'rgba(255,255,255,.35)', 'stroke-width': 8, 'stroke-linecap': 'round' }, svg);
    K.el('text', { x: 0, y: -52, 'text-anchor': 'middle', 'font-family': 'TInter', 'font-weight': 800, 'font-size': 52, fill: '#a9adb1' }, svg, 'KG');
    return svg;
  };
  P.makeSalt = (parent, id) => {
    const svg = svgObj(parent, id, '-70 -200 140 210', 140, 210);
    K.el('defs', {}, svg).innerHTML = `<linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="rgba(255,255,255,.55)"/><stop offset=".25" stop-color="rgba(244,239,226,.2)"/><stop offset=".8" stop-color="rgba(244,239,226,.15)"/><stop offset="1" stop-color="rgba(255,255,255,.45)"/></linearGradient>
      <linearGradient id="${id}m" x1="0" x2="1"><stop offset="0" stop-color="#8d9196"/><stop offset=".45" stop-color="#e4e6e8"/><stop offset="1" stop-color="#7d8186"/></linearGradient>`;
    K.el('rect', { x: -52, y: -120, width: 104, height: 118, rx: 18, fill: '#f6f3ea' }, svg);                       // salt inside
    for (let i = 0; i < 26; i++) K.el('rect', { x: -44 + hash(i, 5) * 84, y: -112 + hash(i, 6) * 100, width: 4, height: 4, fill: '#d8d3c6' }, svg);
    K.el('rect', { x: -56, y: -150, width: 112, height: 150, rx: 22, fill: `url(#${id}g)`, stroke: 'rgba(255,255,255,.8)', 'stroke-width': 3 }, svg);
    K.el('rect', { x: -50, y: -196, width: 100, height: 52, rx: 14, fill: `url(#${id}m)` }, svg);
    for (const hx of [-22, 0, 22]) K.el('circle', { cx: hx, cy: -186, r: 4, fill: '#55595d' }, svg);
    return svg;
  };
  // a water drop seen from above: clear body, dark refracted rim bottom-right, bright highlight top-left
  P.dropDefs = (svg, id) => {
    K.el('defs', {}, svg).innerHTML = `
      <radialGradient id="${id}b" cx="42%" cy="40%" r="62%"><stop offset="0" stop-color="rgba(255,255,255,.10)"/><stop offset=".62" stop-color="rgba(170,200,210,.18)"/><stop offset=".86" stop-color="rgba(20,40,45,.42)"/><stop offset="1" stop-color="rgba(20,40,45,.05)"/></radialGradient>`;
  };
  P.makeDrop = (parent, id, r = 44) => {
    const svg = svgObj(parent, id, `${-r * 1.4} ${-r * 1.4} ${r * 2.8} ${r * 2.8}`, r * 2.8, r * 2.8);
    P.dropDefs(svg, id);
    K.el('ellipse', { cx: 0, cy: 0, rx: r, ry: r * 0.92, fill: `url(#${id}b)` }, svg);
    K.el('path', { d: `M${r * 0.15} ${r * 0.88} A ${r} ${r * 0.92} 0 0 0 ${r * 0.95} ${r * 0.1}`, fill: 'none', stroke: 'rgba(15,30,32,.55)', 'stroke-width': r * 0.1, 'stroke-linecap': 'round' }, svg);
    K.el('ellipse', { cx: -r * 0.36, cy: -r * 0.38, rx: r * 0.26, ry: r * 0.16, fill: 'rgba(255,255,255,.9)', transform: `rotate(-30 ${-r * 0.36} ${-r * 0.38})` }, svg);
    K.el('circle', { cx: r * 0.42, cy: r * 0.3, r: r * 0.07, fill: 'rgba(255,255,255,.6)' }, svg);
    return svg;
  };
  P.drawDrop = (el, { x, y, s = 1, sx = 1, sy = 1, o = 1 }) => {
    K.place(el, x, y, { s, sx, sy, o });
    el.style.filter = 'drop-shadow(3px 5px 3px rgba(12,20,16,.25))';
  };
})();
