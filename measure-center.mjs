// Horizontal centre of the main elements at given times (screen px, after camera).
//   node measure-center.mjs battery 1.5,7,14.5
// Prints, per time: the hero battery centre, each visible text / UI element centre, and the
// centre of the union bounding box of everything shown (props included).
import { chromium } from 'playwright';
import { createServer } from 'http';
import fs from 'fs';
import path from 'path';

const [scene, times] = process.argv.slice(2);
const ROOT = process.cwd();
const srv = createServer((q, r) => {
  fs.readFile(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])), (e, d) => { if (e) { r.writeHead(404); r.end(); } else r.end(d); });
}).listen(0);
const port = srv.address().port;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.goto(`http://localhost:${port}/scenes/${scene}.html`);
await page.waitForFunction(() => window.sceneReady);
await page.evaluate(() => window.sceneReady);
const rows = [];
for (const t of times.split(',').map(Number)) {
  rows.push(await page.evaluate((t) => {
    window.renderAt(t);
    const vis = (el) => el.style.display !== 'none' && el.style.visibility !== 'hidden' && el.getClientRects().length > 0 && Number(el.style.opacity || 1) > 0.05;
    // text: the glyph extent (Range), not the element box (fixed-width lines, tracking padding)
    const box = (el) => {
      let r = el.getBoundingClientRect();
      let trail = 0;
      if (el instanceof HTMLElement && el.textContent.trim()) {
        const g = document.createRange(); g.selectNodeContents(el); r = g.getBoundingClientRect();
        // the range includes the letter-spacing after the last letter (negative: the ink runs past it)
        const ls = parseFloat(getComputedStyle(el).letterSpacing) || 0;
        trail = ls * (r.width / Math.max(1, el.offsetWidth - parseFloat(getComputedStyle(el).paddingLeft || 0) - parseFloat(getComputedStyle(el).paddingRight || 0)));
      }
      return { x0: r.left, x1: r.right - trail, y0: r.top, y1: r.bottom };
    };
    const items = [];
    const R = window.K || window.B;
    for (const el of R.els) {
      if (!vis(el)) continue;
      const b = box(el);
      if (el.id !== 'batt' && (b.x1 - b.x0 < 2 || b.x1 - b.x0 > 1070)) continue;   // skip empty / full-frame layers (the hero battery is always kept)
      const name = el.id || (el.textContent || '').trim().slice(0, 18) || el.tagName.toLowerCase();
      items.push({ name, cx: (b.x0 + b.x1) / 2, ...b });
    }
    const u = items.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1) }), { x0: 1e9, x1: -1e9 });
    return { t, items, union: (u.x0 + u.x1) / 2, ux0: u.x0, ux1: u.x1 };
  }, t));
}
console.log(JSON.stringify(rows));
await browser.close();
srv.close();
