#!/usr/bin/env node
// Text + meter safe zone (section 3): every visible headline / sub / tape / meter must sit inside
// x 76..940, y 230..1450 (screen px), and the meter must be in the same place in every scene.
//   node tools/qa-safe.mjs [step=0.25]
import { startServer, launchBrowser } from '../lib/runtime.mjs';
const step = Number(process.argv[2] || 0.25);
const srv = await startServer(); const b = await launchBrowser();
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto(`${srv.base}/scenes/touch.html`); await p.evaluate(() => window.sceneReady);
const res = await p.evaluate((step) => {
  const out = { bad: [], meter: [] };
  for (let t = 0; t < SCENE.duration; t += step) {
    renderAt(t);
    for (const el of document.querySelectorAll('#txt > *')) {
      if (el.style.display === 'none' || Number(el.style.opacity || 1) < 0.5 || !el.textContent.trim()) continue;   // skip the (empty) scrim
      const r = el.getBoundingClientRect();
      const kind = el.className;
      if (kind.includes('meter')) out.meter.push([+t.toFixed(2), Math.round(r.left), Math.round(r.top)]);
      // text extent (Range), not the box: tape padding may hang a few px over
      const rg = document.createRange(); rg.selectNodeContents(el); const q = rg.getBoundingClientRect();
      if (q.left < 76 - 2 || q.right > 940 + 2 || q.top < 230 - 2 || q.bottom > 1450 + 2) out.bad.push(`${t.toFixed(2)}s ${kind} "${el.textContent.trim().slice(0, 30)}" x ${Math.round(q.left)}-${Math.round(q.right)} y ${Math.round(q.top)}-${Math.round(q.bottom)}`);
    }
  }
  return out;
}, step);
console.log(res.bad.length ? res.bad.slice(0, 40).join('\n') : 'all visible text inside x 76-940, y 230-1450');
const pos = [...new Set(res.meter.filter(([t]) => true).map(([, x, y]) => `${x},${y}`))];
console.log(`meter visible in ${res.meter.length} samples; settled positions: ${pos.slice(0, 8).join(' | ')}`);
console.log(res.bad.length ? 'SAFE ZONE: FAIL' : 'SAFE ZONE: PASS');
await b.close(); srv.close();
