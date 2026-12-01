#!/usr/bin/env node
// Sync table: every keyword / label / impact vs the onset of the VO word it belongs to (timing.json).
//   node tools/qa-sync.mjs            -> markdown table (frames @ 30 fps), PASS if |diff| <= 2 frames
import { startServer, launchBrowser, FPS } from '../lib/runtime.mjs';
const MAP = [   // [what, matcher, timing segment, word, fixed onset]; hd: = headline (time of its yellow keyword), tp: = tape label
  ['"sausage." + IMPACT', 'hd:sausage.', 'S1', 'sausage'],
  ['"gloves." + IMPACT', 'hd:gloves.', 'S2', 'gloves'],
  ['tape SOUTH KOREA · WINTER 2009–10', 'tp:SOUTH KOREA · WINTER 2009–10', 'S3', null, 4.31],
  ['"Sausage sales" headline', 'hdstart:Sausage saleswent up.', 'S3', 'sausage'],
  ['"went up." + pen arrow', 'hd:went up.', 'S3', 'went up'],
  ['"why."', 'hd:why.', 'S5', 'why'],
  ['"pressure." + 5 KG lands', 'hd:pressure.', 'S6a', 'pressure'],
  ['"electricity."', 'hd:electricity.', 'S6b', 'electricity'],
  ['tape GLASS', 'tp:GLASS', 'S7', 'glass'],
  ['tape ELECTRODES · ITO', 'tp:ELECTRODES · ITO (transparent)', 'S7', 'grid'],
  ['"electric fields."', 'hd:electric fields.', 'S7', 'electric'],
  ['tape SALT', 'tp:SALT', 'S8', 'salty'],
  ['tape WATER', 'tp:WATER', 'S8', 'water'],
  ['"conducts." (+ field bends)', 'hd:conducts.', 'S8', 'conducts'],
  ['crosshair + tape X 312 · Y 845', 'tp:X 312 · Y 845', 'S8', 'tap'],
  ['"rain"', 'hd:rain', 'S9a', 'rain'],
  ['"Every drop…" headline', 'hdstart:Every drop lookslike a finger.', 'S9b', 'drop'],
  ['"Gloves block it."', 'hdstart:Gloves block it.', 'S10a', 'gloves'],
  ['"A plastic pen…" headline', 'hdstart:A plastic pen doesnothing.', 'S10b', 'plastic'],
  ['"touchscreen?"', 'hd:touchscreen?', 'S11a', 'touchscreen'],
  ['"1965." + IMPACT', 'hd:1965.', 'S11b', '1965'],
  ['"can’t tell." + pen "=" + IMPACT', 'hd:can’t tell.', 'S12', "can't"],
];
const srv = await startServer(); const b = await launchBrowser();
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto(`${srv.base}/scenes/touch.html`); await p.evaluate(() => window.sceneReady);
const data = await p.evaluate(() => ({
  hd: K.heads.flatMap((h) => [...h.el.querySelectorAll('[data-at]')].map((sp) => ({ text: sp.textContent, at: Number(sp.dataset.at) }))),
  hdstart: K.heads.map((h) => ({ text: h.el.textContent, at: h.at })),
  tp: K.tapes.map((l) => ({ text: l.el.textContent, at: l.at })),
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
  const list = data[kind].filter((x) => x.text === text);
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
