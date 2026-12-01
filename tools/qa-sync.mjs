#!/usr/bin/env node
// Sync table: every keyword / label / impact vs the onset of the VO word it belongs to (timing.json).
//   node tools/qa-sync.mjs            -> markdown table (frames @ 30 fps), PASS if |diff| <= 2 frames
import { startServer, launchBrowser, FPS } from '../lib/runtime.mjs';
const MAP = [   // [what, scene text matcher, timing segment, word]
  ['keyword SAUSAGE ✓ + IMPACT', 'kw:SAUSAGE', 'S1', 'sausage'],
  ['keyword GLOVES ✗ + IMPACT', 'kw:GLOVES#0', 'S2', 'gloves'],
  ['label SOUTH KOREA · 2009', 'lb:SOUTH KOREA · 2009', 'S3', null, 4.31],
  ['keyword SAUSAGE SALES', 'kw:SAUSAGE SALES', 'S3', 'sausage'],
  ['keyword PRESSURE', 'kw:PRESSURE', 'S6a', 'pressure'],
  ['keyword ELECTRICITY', 'kw:ELECTRICITY', 'S6b', 'electricity'],
  ['label GLASS', 'lb:GLASS', 'S7', 'glass'],
  ['label ELECTRODES', 'lb:ELECTRODES', 'S7', 'grid'],
  ['keyword ELECTRIC FIELDS', 'kw:ELECTRIC FIELDS', 'S7', 'electric'],
  ['tag SALT', 'lb:SALT', 'S8', 'salty'],
  ['tag WATER', 'lb:WATER', 'S8', 'water'],
  ['keyword CONDUCTS', 'kw:CONDUCTS', 'S8', 'conducts'],
  ['crosshair X 312 · Y 845', 'lb:X 312 · Y 845', 'S8', 'tap'],
  ['keyword RAIN', 'kw:RAIN', 'S9a', 'rain'],
  ['keyword FAKE TOUCH', 'kw:FAKE TOUCH', 'S9b', 'drop'],
  ['keyword GLOVES ✗', 'kw:GLOVES#1', 'S10a', 'gloves'],
  ['keyword PLASTIC PEN ✗', 'kw:PLASTIC PEN', 'S10b', 'plastic'],
  ['keyword 1965 + IMPACT', 'kw:1965', 'S11b', '1965'],
  ['keyword SAME TOUCH + "=" IMPACT', 'kw:SAME TOUCH', 'S12', "can't"],
];
const srv = await startServer(); const b = await launchBrowser();
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto(`${srv.base}/scenes/touch.html`); await p.evaluate(() => window.sceneReady);
const data = await p.evaluate(() => ({
  kws: K.kws.map((k) => ({ text: k.span.textContent, at: k.at })),
  lbs: K.labels.map((l) => ({ text: l.el.textContent, at: l.at })),
  impacts: SCENE.impacts.map((i) => i.at),
  timing: K.timing,
}));
const seg = Object.fromEntries(data.timing.segments.map((s) => [s.id, s]));
const seen = {};
const rows = ['| element | VO word | onset (s) | target frame | actual frame | diff | ok |', '|---|---|---|---|---|---|---|'];
let fails = 0;
for (const [what, key, sg, word, fixed] of MAP) {
  const [kind, rest] = key.split(':');
  const [text, nth] = rest.split('#');
  const list = (kind === 'kw' ? data.kws : data.lbs).filter((x) => x.text === text);
  const el = list[Number(nth || 0)];
  if (!el) { rows.push(`| ${what} | missing | | | | | ✗ |`); fails++; continue; }
  const onset = word ? seg[sg].words.find((w) => w.w === word).t : fixed;
  const tf = Math.round(onset * FPS), af = Math.round(el.at * FPS), d = af - tf;
  const ok = Math.abs(d) <= 2;
  if (!ok) fails++;
  rows.push(`| ${what} | ${word ? `"${word}" (${sg})` : '(beat start)'} | ${onset.toFixed(2)} | ${tf} | ${af} | ${d >= 0 ? '+' : ''}${d} | ${ok ? '✓' : '✗'} |`);
}
rows.push('', `Impacts (frame): ${data.impacts.map((a) => Math.round(a * FPS) + (Math.abs(a * FPS - Math.round(a * FPS)) > 1e-6 ? ' (OFF-GRID)' : '')).join(', ')}`);
console.log(rows.join('\n'));
console.log(fails ? `\n${fails} FAIL` : '\nALL WITHIN ±2 FRAMES');
await b.close(); srv.close();
