#!/usr/bin/env node
// Verifies the bundled fonts really render (no fallback): every @font-face must reach status "loaded",
// and text measured in TInter / TMono must differ from the same text in the generic fallbacks.
//   node tools/font-check.mjs [scenePath]   (default tools/font-check.html) -> also writes qa/touch/font_check.png
import { startServer, launchBrowser } from '../lib/runtime.mjs';
const page0 = process.argv[2] || 'tools/font-check.html';
const srv = await startServer(); const b = await launchBrowser();
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto(`${srv.base}/${page0}`);
const r = await p.evaluate(async () => {
  const want = [['TInter', 500], ['TInter', 700], ['TInter', 800], ['TMono', 400], ['TMono', 500]];
  await Promise.all(want.map(([f, w]) => document.fonts.load(`${w} 50px ${f}`, 'Aa·–1965')));
  if (window.sceneReady) await window.sceneReady;
  const faces = [...document.fonts].map((f) => `${f.family} ${f.weight} ${f.status}`);
  const c = document.createElement('canvas').getContext('2d');
  const w = (font) => { c.font = font; return c.measureText('Your phone works with a sausage · 1965').width; };
  const cmp = want.map(([f, wt]) => ({ face: `${f} ${wt}`, real: +w(`${wt} 50px ${f}`).toFixed(1), fallback: +w(`${wt} 50px ${f === 'TMono' ? 'monospace' : 'sans-serif'}`).toFixed(1) }));
  const used = [...document.querySelectorAll('*')].map((e) => getComputedStyle(e).fontFamily).filter((v, i, a) => a.indexOf(v) === i);
  return { faces, cmp, used };
});
await p.screenshot({ path: 'qa/touch/font_check.png' });
console.log(r.faces.join('\n'));
for (const c of r.cmp) console.log(`${c.face.padEnd(12)} real ${c.real}  fallback ${c.fallback}  ${c.real !== c.fallback ? 'OK (distinct glyph metrics)' : 'SAME AS FALLBACK!'}`);
console.log('font-family values in use:', r.used.join(' | '));
const bad = r.faces.some((f) => !f.endsWith('loaded')) || r.cmp.some((c) => c.real === c.fallback);
console.log(bad ? 'FONT CHECK: FAIL' : 'FONT CHECK: PASS (all bundled faces loaded, none falls back)');
await b.close(); srv.close(); process.exit(bad ? 1 : 0);
