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
        <svg class="scrfx" viewBox="0 0 372 772" width="372" height="772"></svg>
        <div class="glare"></div>
      </div>`));
    el.id = id;
    const q = (s) => el.querySelector(s);
    const ph = { el, msgs: q('.msgs'), typing: q('.typing'), late: q('.late'), bubbles: [...el.querySelectorAll('.b:not(.typing):not(.late)')],
      dots: [...el.querySelectorAll('.typing i')], kb: q('.kb'), typed: q('.typed'), caret: q('.caret'), keys: [...el.querySelectorAll('.k')], fx: q('.scrfx'), chat: q('.chat'), off: q('.off') };
    return ph;
  };
  // centres of bubbles / keys in screen-local px, measured from the real layout (fonts loaded, no transforms)
  P.measurePhone = (ph) => {
    const scr = ph.el.querySelector('.scr').getBoundingClientRect();
    const c = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2 - scr.left, r.top + r.height / 2 - scr.top]; };
    ph.bubbleC = ph.bubbles.map(c);
    ph.keyC = ph.keys.map(c);
  };
  // screen-local (0..372 x 0..772) -> world, for a phone drawn at (x, y) with scale s
  P.SCR = { w: 372, h: 772, ox: 14, oy: 14 };
  P.scrToWorld = (st, lx, ly) => [st.x + (lx + P.SCR.ox - K.PHONE.w / 2) * st.s, st.y + (ly + P.SCR.oy - K.PHONE.h / 2) * st.s];
  // st: { x, y, s, o, h (lift), typing 0..1, late 0..1, kb 0..1, typed, caret, lit: {keyIdx: a}, scroll, jitter }
  P.drawPhone = (ph, t, st) => {
    K.place(ph.el, st.x, st.y + (st.dy || 0), { s: st.s ?? 1, o: st.o ?? 1 });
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
  // squash: soft body pressed along its axis (0..1 -> up to 4 % shorter, 2 % wider)
  P.drawSausage = (el, { x, y, r = -16, s = 1, h = 40, o = 1, squash = 0 }) => {
    K.place(el, x, y, { r, s, sx: 1 + 0.02 * squash, sy: 1 - 0.04 * squash, o, ax: 0.5, ay: 0.02 });
    el.style.filter = K.shadowCSS(h + 10, 0.42, r, s);
  };

  // ---------------------------------------------------------------- hand (ONE component, bare or knit glove)
  // A clear "pointing" pose (☝ seen from the back of a right hand): the index finger rises from the THUMB-SIDE
  // EDGE of the fist (left), the thumb lies along that same side below it, and middle / ring / little fingers are
  // curled on the opposite side as three knuckle segments side by side. Fingertip = local (0,0), arm runs +y.
  // mirror: true = left hand (thumb on the right). Never a centred finger with knuckles on both sides.
  const HAND_VB = [-210, -30, 540, 1320];
  const skinDefs = (id, glove) => glove ? `
    <pattern id="${id}knit" width="20" height="16" patternUnits="userSpaceOnUse"><path d="M0 2 L5 13 L10 2 M10 2 L15 13 L20 2" fill="none" stroke="#5f6263" stroke-width="2.6" stroke-linejoin="round" opacity=".75"/><path d="M0 2 L5 13 L10 2" fill="none" stroke="#cfd2d2" stroke-width="1.2" opacity=".5" transform="translate(-1 -2)"/></pattern>
    <linearGradient id="${id}f" x1="0" x2="1"><stop offset="0" stop-color="#6d7071"/><stop offset=".3" stop-color="#9fa2a3"/><stop offset=".55" stop-color="#b6b9b9"/><stop offset="1" stop-color="#6b6e6f"/></linearGradient>
    <linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="#7a7d7e"/><stop offset=".5" stop-color="#a5a8a9"/><stop offset="1" stop-color="#727576"/></linearGradient>
    <linearGradient id="${id}c" x1="0" x2="1"><stop offset="0" stop-color="#55585a"/><stop offset=".45" stop-color="#7e8182"/><stop offset="1" stop-color="#505355"/></linearGradient>` : `
    <linearGradient id="${id}f" x1="0" x2="1"><stop offset="0" stop-color="#ad6d52"/><stop offset=".25" stop-color="#da9c7c"/><stop offset=".5" stop-color="#f1c1a1"/><stop offset=".75" stop-color="#d8987a"/><stop offset="1" stop-color="#a7674d"/></linearGradient>
    <linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="#c4846a"/><stop offset=".45" stop-color="#ecb898"/><stop offset="1" stop-color="#bd7c62"/></linearGradient>
    <linearGradient id="${id}n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9e5da"/><stop offset="1" stop-color="#e8b8a4"/></linearGradient>
    <linearGradient id="${id}c" x1="0" x2="1"><stop offset="0" stop-color="#1e2c66"/><stop offset=".5" stop-color="#2f4596"/><stop offset="1" stop-color="#1c285c"/></linearGradient>`;
  P.makeHand = (parent, id, { glove = false } = {}) => {
    const svg = svgObj(parent, id, HAND_VB.join(' '), HAND_VB[2], HAND_VB[3]);
    const defs = K.el('defs', {}, svg); defs.innerHTML = skinDefs(id, glove);
    const fill = `url(#${id}f)`, fill2 = `url(#${id}g)`, edge = glove ? '#55585a' : '#9a5e45', crease = glove ? '#55585a' : '#b47a5e';
    const sw = { stroke: edge, 'stroke-width': 3, 'stroke-linejoin': 'round' };
    const knit = (d) => { if (glove) K.el('path', { d, fill: `url(#${id}knit)` }, svg); };
    // sleeve (runs off frame): knit cuff for the glove, sweater for the bare hand
    if (glove) {
      K.el('path', { d: 'M-80 640 C -86 860 -92 1060 -96 1290 L 270 1290 C 266 1060 262 860 258 640 Z', fill: '#22305f' }, svg);
      K.el('path', { d: 'M-70 530 L -78 660 Q 90 690 262 660 L 254 530 Z', fill: `url(#${id}c)` }, svg);
      for (let i = 0; i < 12; i++) K.el('path', { d: `M${-58 + i * 27} 544 V 660`, stroke: 'rgba(255,255,255,.17)', 'stroke-width': 7 }, svg);
    } else {
      K.el('path', { d: 'M-66 560 C -72 800 -78 1040 -82 1290 L 262 1290 C 258 1040 252 800 246 560 Z', fill: `url(#${id}c)` }, svg);
      for (let i = 0; i < 11; i++) K.el('path', { d: `M${-50 + i * 28} 600 V 760`, stroke: 'rgba(255,255,255,.12)', 'stroke-width': 6 }, svg);
      K.el('path', { d: 'M-68 588 Q 90 616 248 588', fill: 'none', stroke: 'rgba(0,0,0,.25)', 'stroke-width': 8 }, svg);
    }
    // back of the hand
    const palm = 'M-58 292 Q -64 244 -18 240 L 222 232 Q 258 236 258 290 L 250 470 Q 240 566 150 592 L 36 596 Q -44 584 -58 500 Z';
    K.el('path', { d: palm, fill, ...sw }, svg); knit(palm);
    // middle / ring / little fingers curled on the far side: three knuckle segments side by side
    [[64, 212], [130, 206], [194, 218]].forEach(([cx, top], k) => {
      const w = k === 2 ? 52 : 60;
      const d = `M${cx - w / 2} ${top + 30} Q ${cx - w / 2} ${top} ${cx} ${top} Q ${cx + w / 2} ${top} ${cx + w / 2} ${top + 30} L ${cx + w / 2 - 2} ${top + 112} Q ${cx} ${top + 126} ${cx - w / 2 + 2} ${top + 112} Z`;
      K.el('path', { d, fill: fill2, ...sw }, svg); knit(d);
      K.el('path', { d: `M${cx - w / 2 + 8} ${top + 64} Q ${cx} ${top + 56} ${cx + w / 2 - 8} ${top + 64}`, fill: 'none', stroke: crease, 'stroke-width': glove ? 5 : 4, 'stroke-linecap': 'round', opacity: 0.75 }, svg);
      if (!glove) K.el('path', { d: `M${cx - w / 2 + 10} ${top + 16} Q ${cx} ${top + 6} ${cx + 6} ${top + 10}`, fill: 'none', stroke: 'rgba(255,236,220,.55)', 'stroke-width': 5, 'stroke-linecap': 'round' }, svg);
    });
    // thumb along the near (left) side, tip pointing up-left beside the index base
    const thumb = 'M-36 488 Q -118 470 -124 380 Q -126 316 -82 300 Q -40 296 -34 352 L -28 430 Z';
    K.el('path', { d: thumb, fill: fill2, ...sw }, svg); knit(thumb);
    if (!glove) {
      K.el('path', { d: 'M-118 352 Q -118 318 -96 312 Q -78 312 -80 340 Q -94 352 -118 352 Z', fill: `url(#${id}n)`, stroke: '#c98f78', 'stroke-width': 2 }, svg);
      K.el('path', { d: 'M-70 448 Q -50 440 -38 446', fill: 'none', stroke: crease, 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.7 }, svg);
    }
    // index finger: straight, at the thumb-side edge
    const W = glove ? 108 : 96;
    const idx = `M${-W / 2} 300 L ${-W / 2} ${W / 2} A ${W / 2} ${W / 2} 0 0 1 ${W / 2} ${W / 2} L ${W / 2} 300 Z`;
    K.el('path', { d: idx, fill, ...sw }, svg); knit(idx);
    if (glove) {
      K.el('path', { d: `M${-W / 2 + 10} 150 Q 0 140 ${W / 2 - 10} 150`, fill: 'none', stroke: 'rgba(60,62,63,.45)', 'stroke-width': 5 }, svg);
    } else {
      K.el('rect', { x: -26, y: 14, width: 52, height: 64, rx: 23, fill: `url(#${id}n)`, stroke: '#c98f78', 'stroke-width': 2.5 }, svg);
      K.el('path', { d: 'M-14 28 Q -11 20 -1 20', fill: 'none', stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.85 }, svg);
      K.el('path', { d: 'M-22 160 Q 0 151 22 160 M-20 186 Q 0 178 20 186', fill: 'none', stroke: crease, 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.7 }, svg);
    }
    K.el('path', { d: `M${-W / 2 + 14} 56 Q ${-W / 2 + 8} 160 ${-W / 2 + 16} 268`, fill: 'none', stroke: 'rgba(255,240,228,.35)', 'stroke-width': 8, 'stroke-linecap': 'round' }, svg);
    return svg;
  };
  // h = height of the fingertip above the surface; mirror = left hand; idle = small living motion (px / deg)
  P.drawHand = (el, { x, y, r = 0, s = 1, h = 40, mirror = false, o = 1, t = null, idle = 0 }) => {
    let dx = 0, dy = 0, dr = 0;
    if (t != null && idle > 0) {
      dx = idle * 0.8 * wiggle(t, { freq: 0.6, seed: el.id.length * 7 });
      dy = idle * wiggle(t, { freq: 0.5, seed: el.id.length * 7 + 1 });
      dr = Math.min(1, idle * 0.35) * wiggle(t, { freq: 0.4, seed: el.id.length * 7 + 2 });
    }
    K.place(el, x + dx, y + dy, { r: r + dr, s, sx: mirror ? -1 : 1, o, ax: -HAND_VB[0] / HAND_VB[2], ay: -HAND_VB[1] / HAND_VB[3] });
    el.style.filter = K.shadowCSS(h + 16, 0.4, r + dr, s, mirror);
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
    el.style.filter = K.shadowCSS(h + 12, 0.32, r, s);
  };

  // ---------------------------------------------------------------- small props for S6 / S8
  P.makeWeight = (parent, id) => {
    const svg = svgObj(parent, id, '-120 -230 240 240', 240, 240);
    K.el('defs', {}, svg).innerHTML = `<linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="#26282a"/><stop offset=".35" stop-color="#55595d"/><stop offset=".55" stop-color="#6b7075"/><stop offset="1" stop-color="#202224"/></linearGradient>`;
    K.el('path', { d: 'M-52 -150 Q -56 -222 0 -222 Q 56 -222 52 -150', fill: 'none', stroke: `url(#${id}g)`, 'stroke-width': 30, 'stroke-linecap': 'round' }, svg);
    K.el('path', { d: 'M-80 0 Q -118 -52 -108 -100 Q -92 -170 0 -170 Q 92 -170 108 -100 Q 118 -52 80 0 Z', fill: `url(#${id}g)` }, svg);
    K.el('path', { d: 'M-72 -110 Q -66 -138 -40 -148', fill: 'none', stroke: 'rgba(255,255,255,.35)', 'stroke-width': 8, 'stroke-linecap': 'round' }, svg);
    K.el('text', { x: 0, y: -54, 'text-anchor': 'middle', 'font-family': 'TInter', 'font-weight': 800, 'font-size': 46, fill: '#b5b9bd' }, svg, '5 KG');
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
