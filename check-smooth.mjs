#!/usr/bin/env node
// Smoothness checker for rendered videos.
//
//   node check-smooth.mjs out/test.mp4              # check the video
//   node check-smooth.mjs out/test.mp4 --scene test # + scene determinism & expected frame count
//
// Checks:
//   1. Timing   - every frame has a unique pts, spaced exactly 1/FPS (no doubled/dropped frames),
//                 and the frame count matches the scene duration.
//   2. Motion   - per-frame visual change (area-downscaled to damp grain). Flags frames that are
//                 (near) identical to the previous one while the surroundings move (= doubled
//                 frame / stall) and sudden spikes far above the local motion (= broken jump).
//   3. Determinism (with --scene) - renders sample frames twice in a different order and
//                 compares hashes; non-pure renderAt() is the usual cause of stutter.
//   5. Content - no frame may show only background (bright-pixel fraction).
//   4. Audio sync (with --scene, if the video has audio) - per-frame onset detection; every
//                 declared impact must have an audio onset within ±1 frame. Lists all onsets.
// Exit code 1 if any check fails.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import {
  ROOT, FPS, startServer, resolveScene, launchBrowser, openScene, renderFrame, findFfmpeg,
} from './lib/runtime.mjs';
import { decodePNG } from './lib/frames.mjs';

const AW = 135, AH = 240; // analysis resolution

const argv = process.argv.slice(2);
const video = argv.find((a) => !a.startsWith('--') && argv[argv.indexOf(a) - 1] !== '--scene');
const sceneArg = argv.includes('--scene') ? argv[argv.indexOf('--scene') + 1] : null;
const jumpFactor = argv.includes('--jump') ? Number(argv[argv.indexOf('--jump') + 1]) : 6;
if (!video) {
  console.error('usage: node check-smooth.mjs <video.mp4> [--scene <scene>] [--jump 6]');
  process.exit(1);
}

let failed = false;
const ok = (m) => console.log(`  ok    ${m}`);
const bad = (m) => { failed = true; console.log(`  FAIL  ${m}`); };
const warn = (m) => console.log(`  warn  ${m}`);

function decode(file) {
  return new Promise((resolve, reject) => {
    const ff = findFfmpeg();
    const p = spawn(ff, [
      '-hide_banner', '-i', file,
      '-vf', `showinfo,scale=${AW}:${AH}:flags=area,format=gray`,
      '-fps_mode', 'passthrough', '-f', 'rawvideo', '-',
    ]);
    const chunks = [];
    let err = '';
    p.stdout.on('data', (d) => chunks.push(d));
    p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => {
      if (code !== 0) return reject(new Error(err.slice(-2000)));
      const buf = Buffer.concat(chunks);
      const n = AW * AH;
      const frames = [];
      for (let o = 0; o + n <= buf.length; o += n) frames.push(buf.subarray(o, o + n));
      const pts = [...err.matchAll(/pts_time:\s*([\d.]+)/g)].map((m) => Number(m[1]));
      const fpsMatch = err.match(/(\d+(?:\.\d+)?) fps/);
      resolve({ frames, pts, streamFps: fpsMatch ? Number(fpsMatch[1]) : null });
    });
  });
}

const median = (arr) => {
  const s = [...arr].sort((a, b) => a - b);
  return s.length ? s[s.length >> 1] : 0;
};

async function checkVideo(file, expectedFrames, impacts = [], motionBlur = []) {
  console.log(`\n[timing] ${path.relative(ROOT, file)}`);
  const { frames, pts, streamFps } = await decode(file);
  if (streamFps === FPS) ok(`stream fps = ${streamFps}`);
  else bad(`stream fps = ${streamFps}, expected ${FPS}`);
  if (pts.length !== frames.length) bad(`pts count ${pts.length} != decoded frames ${frames.length}`);
  if (expectedFrames != null) {
    if (frames.length === expectedFrames) ok(`frame count = ${frames.length} (scene duration matches)`);
    else bad(`frame count = ${frames.length}, expected ${expectedFrames}`);
  } else ok(`frame count = ${frames.length}`);

  const step = 1 / FPS;
  const badSteps = [];
  for (let i = 1; i < pts.length; i++) {
    const d = pts[i] - pts[i - 1];
    if (Math.abs(d - step) > step * 0.25) badSteps.push(`#${i}: Δ=${d.toFixed(4)}s`);
  }
  if (badSteps.length) bad(`irregular frame spacing (doubled/dropped): ${badSteps.slice(0, 10).join(', ')}`);
  else ok(`all ${pts.length - 1} frame intervals = ${(step * 1000).toFixed(2)}ms`);

  console.log('[motion]');
  const diffs = [0];
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1], b = frames[i];
    let s = 0;
    for (let k = 0; k < a.length; k++) s += Math.abs(a[k] - b[k]);
    diffs.push(s / a.length);
  }
  const stalls = [], jumps = [], impactJumps = [];
  const impactFrames = impacts.map((im) => Math.round(im.at * FPS));
  // declared fast moments (SCENE.motionBlur windows) are deliberate big motion too
  const fastWindows = motionBlur.map((w) => [Math.floor(w.from * FPS), Math.ceil(w.to * FPS)]);
  for (let i = 1; i < diffs.length; i++) {
    const win = [];
    for (let j = Math.max(1, i - 6); j < Math.min(diffs.length, i + 7); j++) if (j !== i) win.push(diffs[j]);
    const local = median(win);
    // Stall: (near) pixel-identical to the previous frame, or a sudden freeze
    // while the surrounding intervals clearly move. Neighbours are taken at i±2 so
    // any 2-frame periodic pattern (grain, stepped crackle) cancels out.
    const around = i > 2 && i < diffs.length - 2 ? Math.min(diffs[i - 2], diffs[i + 2]) : 0;
    if (diffs[i] < 0.015 || (around > 0.3 && diffs[i] < around * 0.2)) stalls.push(i);
    const motivated = impactFrames.some((f) => i >= f - 1 && i <= f + 4)
      || fastWindows.some(([a, b]) => i >= a - 1 && i <= b + 1);
    if (diffs[i] > 1.5 && diffs[i] > local * jumpFactor) (motivated ? impactJumps : jumps).push(i);
  }
  const fmt = (list) => list.slice(0, 12).map((i) => `#${i} (${(i / FPS).toFixed(2)}s, Δ=${diffs[i].toFixed(3)})`).join(', ');
  if (stalls.length) bad(`frozen/doubled frames: ${fmt(stalls)}`);
  else ok('no frozen or doubled frames');
  if (jumps.length) bad(`jerky jumps (> ${jumpFactor}x local motion): ${fmt(jumps)}`);
  else ok('no sudden jumps');
  if (impactJumps.length) ok(`big changes only at declared impacts / fast windows: ${fmt(impactJumps)}`);
  const m = diffs.slice(1);
  console.log(`        motion per frame: min ${Math.min(...m).toFixed(3)}  median ${median(m).toFixed(3)}  max ${Math.max(...m).toFixed(3)}`);
  await checkEmpty(file);
}

// Empty frames: content (type, the character, UI) is bright, the background is dim by design.
// A frame where < 0.5% of pixels are brighter than 110/255 (at 270x480) shows only background.
async function checkEmpty(file) {
  console.log('[content]');
  const EW = 270, EH = 480;
  const buf = await new Promise((resolve, reject) => {
    const p = spawn(findFfmpeg(), ['-hide_banner', '-loglevel', 'error', '-i', file, '-vf', `scale=${EW}:${EH}:flags=area,format=gray`, '-f', 'rawvideo', '-']);
    const chunks = [];
    p.stdout.on('data', (d) => chunks.push(d));
    p.on('close', (code) => (code === 0 ? resolve(Buffer.concat(chunks)) : reject(new Error('decode failed'))));
  });
  const n = EW * EH, empty = [];
  let minFrac = 1;
  for (let o = 0, i = 0; o + n <= buf.length; o += n, i++) {
    let c = 0;
    for (let k = o; k < o + n; k++) if (buf[k] > 110) c++;
    const frac = c / n;
    minFrac = Math.min(minFrac, frac);
    if (frac < 0.005) empty.push(`#${i} (${(i / FPS).toFixed(2)}s, ${(frac * 100).toFixed(2)}%)`);
  }
  if (empty.length) bad(`empty frames (background only): ${empty.slice(0, 15).join(', ')}${empty.length > 15 ? ` … +${empty.length - 15}` : ''}`);
  else ok(`every frame has content (min ${(minFrac * 100).toFixed(2)}% bright pixels)`);
}

async function checkDeterminism(sceneFile) {
  console.log(`\n[determinism] ${path.relative(ROOT, sceneFile)}`);
  const server = await startServer();
  const browser = await launchBrowser();
  try {
    const a = await openScene(browser, server.base, sceneFile);
    const b = await openScene(browser, server.base, sceneFile);
    const total = Math.round(a.duration * FPS);
    const sample = [...new Set([0, 1, 2, ...Array.from({ length: 9 }, (_, k) => Math.round(((k + 1) * total) / 10)), total - 2, total - 1])].filter((i) => i >= 0 && i < total);
    // Compare decoded pixels, not bytes: Skia's glyph cache can shift anti-aliasing on rotated
    // text by a few levels depending on earlier frames. That is invisible and harmless; a real
    // renderAt bug (state leaking between frames) moves whole shapes and fails this test.
    const first = {};
    for (const i of sample) first[i] = decodePNG(await renderFrame(a, i / FPS)).data;
    const broken = [], noisy = [];
    for (const i of [...sample].reverse()) {
      await renderFrame(b, ((i * 7 + 3) % total) / FPS); // detour through another time first
      const d = decodePNG(await renderFrame(b, i / FPS)).data;
      let maxd = 0, over = 0;
      for (let k = 0; k < d.length; k++) {
        const x = Math.abs(d[k] - first[i][k]);
        if (x > maxd) maxd = x;
        if (x > 8) over++;
      }
      if (over > 2000 || maxd > 96) broken.push(`${i} (${over} px, max Δ${maxd})`);
      else if (maxd > 0) noisy.push(`${i} (max Δ${maxd})`);
    }
    if (broken.length) bad(`renderAt(t) is not deterministic at frames ${broken.join(', ')}`);
    else ok(`renderAt(t) deterministic on ${sample.length} sampled frames (order-independent)`);
    if (noisy.length) console.log(`        anti-aliasing noise only (invisible): ${noisy.join(', ')}`);
    return { total, impacts: a.impacts, sfx: a.sfx, motionBlur: a.motionBlur, name: path.basename(sceneFile, '.html') };
  } finally {
    await browser.close();
    server.close();
  }
}

// ---------------------------------------------------------------- audio sync
function decodeAudio(file) {
  return new Promise((resolve) => {
    const p = spawn(findFfmpeg(), ['-hide_banner', '-loglevel', 'error', '-i', file, '-vn', '-ac', '1', '-ar', '48000', '-f', 'f32le', '-']);
    const chunks = [];
    p.stdout.on('data', (d) => chunks.push(d));
    p.on('close', () => {
      const b = Buffer.concat(chunks);
      resolve(new Float32Array(b.buffer, b.byteOffset, Math.floor(b.length / 4)));
    });
  });
}

async function checkAudioSync(file, sc) {
  // With a voice-over the SFX are ducked under it and the VO's own onsets mask impacts, so
  // sync is judged on the SFX stem the mixer wrote next to the mix (when present).
  const stem = path.join(ROOT, 'out', '.work', `${sc.name}.sfx.wav`);
  // the stem is current when it is newer than every scene source (long renders write it long before the mp4)
  const srcs = [path.join(ROOT, 'scenes', `${sc.name}.html`)];
  const dir = path.join(ROOT, 'scenes', sc.name);
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) srcs.push(path.join(dir, f));
  const newestSrc = Math.max(...srcs.filter((f) => fs.existsSync(f)).map((f) => fs.statSync(f).mtimeMs));
  const useStem = fs.existsSync(stem) && fs.statSync(stem).mtimeMs >= newestSrc;
  console.log(`\n[audio sync] ${useStem ? `SFX stem ${path.relative(ROOT, stem)}` : 'final mix'}`);
  const pcm = await decodeAudio(useStem ? stem : file);
  if (!pcm.length) { warn('video has no audio track'); return; }
  // Onset strength per frame: rise in short-window energy (5 ms hops), max within the frame.
  const hop = 240, spf = 48000 / FPS;
  const e = [];
  for (let o = 0; o + hop <= pcm.length; o += hop) {
    let s = 0;
    for (let k = 0; k < hop; k++) s += pcm[o + k] * pcm[o + k];
    e.push(Math.sqrt(s / hop));
  }
  const frames = Math.ceil(pcm.length / spf);
  const onset = new Array(frames).fill(0);
  for (let j = 4; j < e.length; j++) {
    const prev = Math.max(e[j - 4], e[j - 3], e[j - 2], 1e-5);
    const rise = 20 * Math.log10(Math.max(e[j], 1e-5) / prev); // dB jump vs 15-20 ms ago
    const f = Math.floor((j * hop) / spf);
    if (e[j] > 0.004 && rise > onset[f]) onset[f] = rise;
  }
  const hits = [];
  for (let f = 0; f < frames; f++) if (onset[f] > 6 && (f === 0 || onset[f] >= onset[f - 1])) hits.push(f);
  console.log(`        audio onsets (frame): ${hits.join(' ')}`);
  for (const im of sc.impacts) {
    const f = Math.round(im.at * FPS);
    const near = hits.filter((h) => Math.abs(h - f) <= 1);
    if (near.length) ok(`impact @${im.at.toFixed(2)}s (frame ${f}) has an audio onset at frame ${near[0]}`);
    else bad(`impact @${im.at.toFixed(2)}s (frame ${f}) has no audio onset within ±1 frame`);
  }
  const cueFrames = [...new Set(sc.sfx.filter((c) => c.at !== undefined).map((c) => Math.round(c.at * FPS)))];
  const matched = cueFrames.filter((f) => hits.some((h) => Math.abs(h - f) <= 1));
  console.log(`        ${matched.length}/${cueFrames.length} cue frames have a detectable onset within ±1 frame`
    + ' (quiet layers under louder sounds may not register)');
}

let sc = null;
if (sceneArg) sc = await checkDeterminism(resolveScene(sceneArg));
await checkVideo(path.resolve(video), sc ? sc.total : null, sc ? sc.impacts : [], sc ? sc.motionBlur : []);
if (sc) await checkAudioSync(path.resolve(video), sc);
console.log(failed ? '\nRESULT: FAIL' : '\nRESULT: SMOOTH');
process.exit(failed ? 1 : 0);
