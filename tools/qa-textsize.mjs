#!/usr/bin/env node
// Text size consistency + plate check: every headline line and keyword uses the same font size, keywords settle at
// scale 1 (pop 0.92 -> 1), no headline draws a background box, rightmost ink <= x 940; meter is the same size everywhere.
import { startServer, launchBrowser } from '../lib/runtime.mjs';
const srv = await startServer(); const b = await launchBrowser();
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto(`${srv.base}/scenes/touch.html`); await p.evaluate(() => window.sceneReady);
const r = await p.evaluate(() => {
  const out = { sizes: new Set(), bad: [], boxes: [], right: 0, meter: new Set() };
  for (let t = 0; t < SCENE.duration; t += 0.1) {
    renderAt(t);
    for (const h of K.heads) {
      if (h.el.style.display === 'none') continue;
      const fs = parseFloat(getComputedStyle(h.el).fontSize);
      out.sizes.add(fs);
      const bg = getComputedStyle(h.el).backgroundColor;
      if (bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') out.boxes.push(`${t.toFixed(1)} ${h.el.textContent.slice(0, 20)} ${bg}`);
      for (const sp of h.el.querySelectorAll('[data-at]')) {
        const a = Number(sp.dataset.at);
        if (parseFloat(getComputedStyle(sp).fontSize) !== fs) out.bad.push(`${t.toFixed(1)} "${sp.textContent}" font-size differs`);
        if (t > a + 0.5 && t < h.out) { const m = sp.style.transform.match(/scale\(([\d.]+)\)/); if (m && Math.abs(Number(m[1]) - 1) > 0.002) out.bad.push(`${t.toFixed(1)} "${sp.textContent}" scale ${m[1]}`); }
      }
      const rg = document.createRange(); rg.selectNodeContents(h.el); out.right = Math.max(out.right, rg.getBoundingClientRect().right);
    }
    const m = K.meter.el;
    if (m.style.display !== 'none' && Number(m.style.opacity) > 0.99) { const q = m.getBoundingClientRect(); out.meter.add(`${Math.round(q.width)} px wide @ ${Math.round(q.left)},${Math.round(q.top)}`); }   // height grows only with the second bar in S12
  }
  return { sizes: [...out.sizes], bad: out.bad.slice(0, 10), boxes: out.boxes.slice(0, 5), right: Math.round(out.right), meter: [...out.meter] };
});
console.log('headline font sizes in use:', r.sizes.join(', '), 'px');
console.log('keyword size/scale problems:', r.bad.length ? r.bad.join(' | ') : 'none');
console.log('headline background boxes:', r.boxes.length ? r.boxes.join(' | ') : 'none');
console.log('rightmost headline ink x:', r.right, r.right <= 940 ? '(<= 940 OK)' : '(> 940!)');
console.log('meter box (fully shown):', r.meter.join(' | '));
const ok = r.sizes.length === 1 && !r.bad.length && !r.boxes.length && r.right <= 940 && r.meter.length === 1;
console.log(ok ? 'TEXT SIZE / PLATE / METER: PASS' : 'TEXT SIZE / PLATE / METER: FAIL');
await b.close(); srv.close();
