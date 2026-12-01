#!/usr/bin/env node
// Frame-by-frame sync strip: consecutive video frames side by side with the audio
// waveform of exactly those frames underneath (one column = 1/FPS second).
//
//   node qa-strip.mjs out/test.mp4 33-46 qa/sync_slam.png
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { FPS, findFfmpeg } from './lib/runtime.mjs';

const [video, range, out] = process.argv.slice(2);
if (!video || !/^\d+-\d+$/.test(range || '') || !out) {
  console.error('usage: node qa-strip.mjs <video.mp4> <firstFrame-lastFrame> <out.png>');
  process.exit(1);
}
const [a, b] = range.split('-').map(Number);
const n = b - a + 1;
const colW = 140;
const graph = `[0:v]select='between(n\\,${a}\\,${b})',scale=${colW}:249,tile=${n}x1[f];`
  + `[0:a]atrim=start=${(a / FPS).toFixed(6)}:end=${((b + 1) / FPS).toFixed(6)},asetpts=N/SR/TB,`
  + `showwavespic=s=${n * colW}x160:colors=0x3DDCFF:scale=sqrt[w];[f][w]vstack[o]`;
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
const r = spawnSync(findFfmpeg(), ['-y', '-loglevel', 'error', '-i', video, '-filter_complex', graph,
  '-map', '[o]', '-frames:v', '1', '-update', '1', out]);
if (r.status !== 0) { console.error(r.stderr.toString()); process.exit(1); }
console.log(`frames ${a}-${b} (${(a / FPS).toFixed(3)}s-${((b + 1) / FPS).toFixed(3)}s) -> ${out}`);
