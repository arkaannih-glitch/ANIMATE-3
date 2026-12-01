#!/usr/bin/env node
// P0 QA: black silhouette of every hand pose as it appears in the scene (camera, rotation, mirror included).
//   node tools/hand-silhouettes.mjs  -> qa/touch/hand_silhouettes.png
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { startServer, launchBrowser, findFfmpeg } from '../lib/runtime.mjs';
const SHOTS = [['glove', 3.18, 'S2 glove (left hand)'], ['hand8', 20.6, 'S8 finger hover'], ['hand8', 22.2, 'S8 finger touch'],
  ['glove10', 30.7, 'S10 glove'], ['hand11', 37.2, 'S11 radar finger'], ['hand12', 40.0, 'S12 finger (left hand)'], ['hand12', 41.6, 'S12 finger hold']];
const srv = await startServer(); const b = await launchBrowser();
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto(`${srv.base}/scenes/touch.html`); await p.evaluate(() => window.sceneReady);
const files = [];
for (const [id, t, label] of SHOTS) {
  await p.evaluate(([id, t]) => {
    renderAt(t);
    const hand = document.getElementById(id);
    // hide everything except the hand (and its ancestors), paint the hand solid black on white
    document.body.style.background = '#fff';
    for (const el of document.querySelectorAll('#stage *')) if (!el.contains(hand) && !hand.contains(el) && el !== hand) el.style.setProperty('visibility', 'hidden', 'important');
    hand.style.setProperty('visibility', 'visible', 'important');
    hand.style.filter = 'brightness(0)';
  }, [id, t]);
  const f = `/tmp/hs_${files.length}.png`;
  await p.screenshot({ path: f });
  files.push([f, label]);
  await p.reload(); await p.evaluate(() => window.sceneReady);
}
const ff = findFfmpeg();
const ins = files.flatMap(([f]) => ['-i', f]);
const lab = files.map(([, l], i) => `[${i}:v]scale=360:640,drawbox=x=0:y=0:w=360:h=640:color=0x999999:t=2,drawtext=text='${l}':x=10:y=12:fontsize=20:fontcolor=0x2A3F8F[s${i}]`).join(';');
const lay = files.map((_, i) => `${(i % 4) * 366}_${Math.floor(i / 4) * 646}`).join('|');
spawnSync(ff, ['-y', '-v', 'error', ...ins, '-filter_complex', `${lab};${files.map((_, i) => `[s${i}]`).join('')}xstack=inputs=${files.length}:layout=${lay}:fill=white[o]`, '-map', '[o]', '-frames:v', '1', 'qa/touch/hand_silhouettes.png']);
console.log('-> qa/touch/hand_silhouettes.png');
await b.close(); srv.close();
