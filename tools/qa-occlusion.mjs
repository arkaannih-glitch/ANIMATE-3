#!/usr/bin/env node
// P4 QA: no text may touch an object. For every visible headline / sub / tape / meter (text layer) and every
// visible object on the desk (hands, sausages, pen, phone, polaroid, sticky notes, CRT, weight, salt, drops),
// report box overlaps. Boxes of rotated objects are their screen bounding boxes (conservative).
//   node tools/qa-occlusion.mjs [step=0.2]
import { startServer, launchBrowser } from '../lib/runtime.mjs';
const step = Number(process.argv[2] || 0.2);
const srv = await startServer(); const b = await launchBrowser();
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto(`${srv.base}/scenes/touch.html`); await p.evaluate(() => window.sceneReady);
const res = await p.evaluate((step) => {
  const out = [];
  const vis = (el) => el.style.display !== 'none' && el.getClientRects().length && Number(getComputedStyle(el).opacity) > 0.3;
  for (let t = 0; t < SCENE.duration; t += step) {
    renderAt(t);
    const texts = [...document.querySelectorAll('#txt > *')].filter(vis).map((el) => {
      const r = document.createRange(); r.selectNodeContents(el);
      const q = el.classList.contains('meter') || el.classList.contains('tape') ? el.getBoundingClientRect() : r.getBoundingClientRect();
      return { name: el.textContent.trim().slice(0, 24), q };
    });
    const objs = [...document.querySelectorAll('#world > .obj, #world > .sau, #world > .phone, #world > .polaroid, #world > .sticky, #world > .crt')].filter(vis)
      .map((el) => {
        // an object <svg> box includes its transparent viewBox: use the union of its painted shapes instead
        let q = el.getBoundingClientRect();
        if (el instanceof SVGSVGElement) {
          const rs = [...el.querySelectorAll('path,rect,circle,ellipse,text')].map((c) => c.getBoundingClientRect()).filter((r) => r.width > 0);
          if (rs.length) q = { left: Math.min(...rs.map((r) => r.left)), right: Math.max(...rs.map((r) => r.right)), top: Math.min(...rs.map((r) => r.top)), bottom: Math.max(...rs.map((r) => r.bottom)) };
        }
        return { name: el.id || el.className, q };
      })
      .filter(({ q }) => q.right > 0 && q.left < 1080 && q.bottom > 0 && q.top < 1920);
    // labels that are taped ONTO the object they name are intended; the CRT is the background once we are inside it
    const OK = [['SOUTH KOREA', 'polaroid'], ['GLASS', 'phone'], ['ELECTRODES', 'phone'], ['DISPLAY', 'phone'], ['X 312', 'phone']];
    const insideCrt = t > 35.3 && t < 38.6;
    for (const tx of texts) for (const ob of objs) {
      if (OK.some(([a, o]) => tx.name.startsWith(a) && ob.name === o) || (insideCrt && ob.name === 'crt')) continue;
      const w = Math.min(tx.q.right, ob.q.right) - Math.max(tx.q.left, ob.q.left), h = Math.min(tx.q.bottom, ob.q.bottom) - Math.max(tx.q.top, ob.q.top);
      if (w > 4 && h > 4) out.push(`${t.toFixed(1)}s  "${tx.name}"  x  ${ob.name}  (${Math.round(w)}x${Math.round(h)} px)`);
    }
  }
  return out;
}, step);
console.log(res.length ? res.join('\n') : 'no text overlaps any object');
console.log(res.length ? `OCCLUSION: ${res.length} overlaps` : 'OCCLUSION: PASS');
await b.close(); srv.close();
