#!/usr/bin/env node
// Deterministic HTML scene -> MP4 renderer with motion blur, post-processing and SFX.
//
//   node render.mjs <scene>                      final: --sub 6, post, SFX/VO mix -> out/<scene>.mp4
//   node render.mjs <scene> --preview            fast: --sub 1 (declared blur windows kept), veryfast x264
//   node render.mjs <scene> --still [t1,t2,..]   post-processed PNG stills -> out/stills/
//   node render.mjs <scene> --still ... --sheet  + one contact sheet of those stills
//
// Options: --out <file> --sub N --shutter 0.5 --workers N --size WxH --no-post --no-audio --keep-frames
//          --lufs -14 (loudness-normalise the final mix) --crf N (default 18)
//
// A scene sets window.SCENE = { duration, impacts?, sfx?, motionBlur? } and a pure renderAt(t).
// Frame i is exposed over [i/FPS - shutter/2FPS, i/FPS + shutter/2FPS] (shutter 0.5 = 180°);
// with --sub N the renderer samples N evenly spaced times in that window and averages them in
// linear light (lib/frames.mjs). SCENE.motionBlur = [{ from, to, sub, shutter }] raises the
// sample count / shutter for very fast moments (slams) so blur stays smooth instead of strobing.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import {
  ROOT, FPS, WIDTH, HEIGHT,
  startServer, resolveScene, findAudio, launchBrowser, openScene, renderFrame, findFfmpeg,
} from './lib/runtime.mjs';
import { buildFilter } from './lib/post.mjs';
import { createAveragePool } from './lib/frames.mjs';

function parseArgs(argv) {
  const a = {
    scene: null, out: null, still: null, sheet: false, sub: null, shutter: 0.5, preview: false,
    workers: Math.min(4, os.cpus().length), post: true, audio: true, keepFrames: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i];
    if (v === '--out') a.out = argv[++i];
    else if (v === '--sub') a.sub = Math.max(1, parseInt(argv[++i], 10));
    else if (v === '--shutter') a.shutter = Math.min(1, Math.max(0, Number(argv[++i])));
    else if (v === '--workers') a.workers = Math.max(1, parseInt(argv[++i], 10));
    else if (v === '--preview') a.preview = true;
    else if (v === '--sheet') a.sheet = true;
    else if (v === '--no-post') a.post = false;
    else if (v === '--no-audio') a.audio = false;
    else if (v === '--keep-frames') a.keepFrames = true;
    else if (v === '--size') a.size = argv[++i];               // output size, e.g. 540x960 for previews
    else if (v === '--lufs') a.lufs = Number(argv[++i]);       // loudness-normalise the final mix (e.g. -14)
    else if (v === '--crf') a.crf = argv[++i];
    else if (v === '--still') {
      const n = argv[i + 1];
      a.still = n && /^[\d.,]+$/.test(n) ? argv[++i] : '';
    } else if (!a.scene) a.scene = v;
    else throw new Error(`Unknown argument: ${v}`);
  }
  if (!a.scene) {
    console.error('usage: node render.mjs <scene> [--preview] [--sub N] [--still t1,t2 [--sheet]] [--out f.mp4]');
    process.exit(1);
  }
  if (a.sub == null) a.sub = a.preview || a.still !== null ? 1 : 6;
  return a;
}

// Sub-frame count + shutter for the frame at time t (scene windows can only raise them).
// The preview keeps the declared windows too, so whips / slams look as intended.
function exposure(t, scene, args) {
  let n = args.sub, shutter = args.shutter;
  if (n > 1 || args.preview) {
    for (const w of scene.motionBlur) {
      if (t >= w.from - 1e-6 && t <= w.to + 1e-6) {
        n = Math.max(n, w.sub ?? n);
        shutter = w.shutter ?? shutter;
      }
    }
  }
  return { n, shutter };
}

// Sample times for frame i (may be fractional for stills) with n sub-frames.
function subTimes(i, n, shutter) {
  if (n === 1) return [i / FPS];
  return Array.from({ length: n }, (_, k) => (i + ((k + 0.5) / n - 0.5) * shutter) / FPS);
}

function ffmpegProc(bin, args) {
  const p = spawn(bin, args, { stdio: ['pipe', 'inherit', 'pipe'] });
  let err = '';
  p.stderr.on('data', (d) => { err += d; });
  const done = new Promise((resolve, reject) => {
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}\n${err.slice(-3000)}`))));
  });
  p.stdin.on('error', () => {}); // surfaced via `done`
  return { p, done };
}

async function writeAll(stream, bufs) {
  for (const b of bufs) {
    if (stream.destroyed) throw new Error('ffmpeg closed its input early');
    if (!stream.write(b)) {
      await new Promise((resolve) => {
        const done = () => { stream.off('drain', done); stream.off('close', done); resolve(); };
        stream.on('drain', done);
        stream.on('close', done);
      });
    }
  }
}

// ---------------------------------------------------------------- audio
// Two-pass EBU R128 loudness normalisation (ffmpeg loudnorm) to `target` LUFS, true peak <= -1.5 dBTP
// (0.5 dB margin for the AAC encode, so the final file stays <= -1 dBTP).
function normaliseLoudness(wav, target, workDir, name) {
  const ffmpeg = findFfmpeg();
  const base = `loudnorm=I=${target}:TP=-1.5:LRA=20`;
  const r1 = spawnSync(ffmpeg, ['-hide_banner', '-i', wav, '-af', `${base}:print_format=json`, '-f', 'null', '-'], { encoding: 'utf8' });
  const m = JSON.parse(r1.stderr.slice(r1.stderr.lastIndexOf('{')));
  const out = path.join(workDir, `${name}.mix.lufs.wav`);
  const af = `${base}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}`;
  const r2 = spawnSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-i', wav, '-af', af, '-ar', '48000', '-c:a', 'pcm_s16le', out]);
  if (r2.status !== 0) throw new Error('loudnorm failed');
  console.log(`  loudness: ${m.input_i} LUFS / ${m.input_tp} dBTP -> ${target} LUFS, TP <= -1.5 dBTP`);
  return out;
}

function buildAudio(sceneFile, name, info, duration, workDir) {
  const vo = info.vo ? path.resolve(ROOT, info.vo) : findAudio(sceneFile);
  if (vo && !fs.existsSync(vo)) throw new Error(`voice-over not found: ${vo}`);
  if (!info.sfx.length && !vo) return null;
  const cues = path.join(workDir, `${name}.cues.json`);
  const out = path.join(workDir, `${name}.mix.wav`);
  fs.writeFileSync(cues, JSON.stringify({ duration, cues: info.sfx }, null, 2));
  const args = [path.join(ROOT, 'sfx', 'mix.py'), cues, out, '--stem', path.join(workDir, `${name}.sfx.wav`)];
  if (vo) {
    // normalise any VO format (mp3, m4a, ...) to 48 kHz stereo PCM for the mixer
    const voWav = path.join(workDir, `${name}.vo.wav`);
    // mono decode: ffmpeg's mono->stereo upmix would drop the VO by 3 dB (centre pan); mix.py duplicates it
    const r = spawnSync(findFfmpeg(), ['-y', '-loglevel', 'error', '-i', vo, '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s16le', voWav]);
    if (r.status !== 0) throw new Error(`could not decode voice-over ${vo}`);
    args.push('--vo', voWav);
    console.log(`  voice-over: ${path.relative(ROOT, vo)}`);
  }
  const r = spawnSync('python3', args, { encoding: 'utf8' });
  if (r.status !== 0) {
    console.error(`  WARNING: SFX mix failed (python3 + numpy needed):\n${(r.stderr || r.error || '').toString().trim()}`);
    return vo; // fall back to VO only
  }
  process.stdout.write(r.stdout);
  return out;
}

// ---------------------------------------------------------------- stills
async function stills(browser, base, sceneFile, name, args) {
  const scene = await openScene(browser, base, sceneFile);
  const { duration } = scene;
  const times = args.still
    ? args.still.split(',').filter(Boolean).map(Number)
    : [0.1, 0.3, 0.5, 0.7, 0.9].map((f) => Math.round(f * duration * FPS) / FPS);
  const dir = path.join(ROOT, 'out', 'stills');
  fs.mkdirSync(dir, { recursive: true });
  const ffmpeg = findFfmpeg();
  const pool = await createAveragePool(2);
  const files = [];
  for (const t of times) {
    const file = path.join(dir, `${name}_${t.toFixed(2)}s.png`);
    const { graph, out } = buildFilter({ impacts: scene.impacts, tOffset: t, post: args.post, still: true, opts: scene.post });
    const { p, done } = ffmpegProc(ffmpeg, [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${WIDTH}x${HEIGHT}`, '-framerate', String(FPS), '-i', '-',
      '-filter_complex', graph, '-map', out, '-frames:v', '1', '-update', '1', file,
    ]);
    const ex = exposure(t, scene, args);
    const pngs = [];
    for (const st of subTimes(t * FPS, ex.n, ex.shutter)) pngs.push(await renderFrame(scene, st, t));
    await writeAll(p.stdin, [await pool.average(pngs)]);
    p.stdin.end();
    await done;
    files.push(file);
    console.log(`still t=${t.toFixed(2)}s (sub ${ex.n}, shutter ${Math.round(ex.shutter * 360)}°) -> ${path.relative(ROOT, file)}`);
  }
  await pool.close();
  if (args.sheet && files.length) {
    const sheet = path.join(dir, `${name}_sheet.png`);
    const ins = files.flatMap((f) => ['-i', f]);
    // grid, max 8 per row
    const cols = Math.min(8, files.length), rows = Math.ceil(files.length / cols);
    const cw = 372, ch = 652;
    const scaled = files.map((_, i) => `[${i}:v]scale=360:640,pad=${cw}:${ch}:6:6:color=0x05070D[s${i}]`).join(';');
    const layout = files.map((_, i) => `${(i % cols) * cw}_${Math.floor(i / cols) * ch}`).join('|');
    const stack = files.length > 1
      ? `${files.map((_, i) => `[s${i}]`).join('')}xstack=inputs=${files.length}:layout=${layout}:fill=0x05070D[o]`
      : '[s0]null[o]';
    const r = spawnSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', ...ins,
      '-filter_complex', `${scaled};${stack}`, '-map', '[o]', '-frames:v', '1', '-update', '1', sheet]);
    if (r.status !== 0) throw new Error(r.stderr.toString());
    console.log(`sheet -> ${path.relative(ROOT, sheet)}`);
  }
}

// ---------------------------------------------------------------- video
async function video(browser, base, sceneFile, name, args) {
  const probe = await openScene(browser, base, sceneFile);
  const info = { impacts: probe.impacts, sfx: probe.sfx, motionBlur: probe.motionBlur, vo: probe.vo, post: probe.post };
  const { duration } = probe;
  await probe.page.close();
  const total = Math.round(duration * FPS);
  const workDir = path.join(ROOT, 'out', '.work');
  fs.mkdirSync(workDir, { recursive: true });

  let audio = args.audio ? buildAudio(sceneFile, name, info, total / FPS, workDir) : null;
  if (audio && args.lufs != null) audio = normaliseLoudness(audio, args.lufs, workDir, name);
  const out = path.resolve(ROOT, args.out || path.join('out', `${name}.mp4`));
  fs.mkdirSync(path.dirname(out), { recursive: true });

  const { graph, out: vout } = buildFilter({ impacts: info.impacts, post: args.post, opts: info.post });
  const ff = [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${WIDTH}x${HEIGHT}`, '-framerate', String(FPS), '-i', '-',
  ];
  if (audio) ff.push('-i', audio);
  let filter = graph;
  let vmap = vout;
  if (args.size) {
    const [w, h] = args.size.split('x').map(Number);
    filter += `;${vout}scale=${w}:${h}:flags=area[vsz]`;
    vmap = '[vsz]';
  }
  let framesDir = null;
  if (args.keepFrames) {
    framesDir = path.join(ROOT, 'out', '.frames', name);
    fs.rmSync(framesDir, { recursive: true, force: true });
    fs.mkdirSync(framesDir, { recursive: true });
    filter += `;${vmap}split=2[venc][vpng]`;
    vmap = '[venc]';
  }
  ff.push(
    '-filter_complex', filter, '-map', vmap,
    // Exactly one output frame per video frame: CFR, frame count pinned.
    '-fps_mode', 'cfr', '-r', String(FPS), '-frames:v', String(total),
    '-c:v', 'libx264', '-preset', args.preview ? 'veryfast' : 'slow', '-crf', String(args.crf ?? 18),
    '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
  );
  if (audio) {
    ff.push('-map', '1:a:0', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-af', 'apad', '-t', String(total / FPS));
  }
  ff.push('-movflags', '+faststart', out);
  if (framesDir) ff.push('-map', '[vpng]', '-frames:v', String(total), path.join(framesDir, '%06d.png'));

  const ffmpeg = findFfmpeg();
  const enc = ffmpegProc(ffmpeg, ff);
  const boosted = args.sub > 1 && info.motionBlur.length
    ? `, boosted in ${info.motionBlur.map((w) => `${w.from.toFixed(2)}-${w.to.toFixed(2)}s (x${w.sub})`).join(', ')}` : '';
  console.log(`${name}: ${duration}s @ ${FPS}fps = ${total} frames x ${args.sub} sub-frames `
    + `(shutter ${Math.round(args.shutter * 360)}°${boosted}), ${args.workers} workers${args.post ? ', post' : ''}`);
  const pool = await createAveragePool(Math.max(2, os.cpus().length - 1));

  // Workers render whole frames (all sub-frames); a writer feeds ffmpeg strictly in order.
  const started = Date.now();
  const ready = new Map();
  const hashes = new Array(total);
  let next = 0;
  let writing = Promise.resolve();
  let failed = null;
  const flush = async () => {
    while (ready.has(next)) {
      const bufs = ready.get(next);
      ready.delete(next);
      await writeAll(enc.p.stdin, bufs);
      next++;
      if (next % 15 === 0 || next === total) process.stdout.write(`\r  frames ${next}/${total}`);
    }
  };
  const window = args.workers * 3;
  await Promise.all(Array.from({ length: args.workers }, async (_, w) => {
    const scene = await openScene(browser, base, sceneFile);
    for (let i = w; i < total && !failed; i += args.workers) {
      while (i - next > window) await new Promise((r) => setTimeout(r, 5));
      const ex = exposure(i / FPS, info, args);
      const pngs = [];
      for (const t of subTimes(i, ex.n, ex.shutter)) pngs.push(await renderFrame(scene, t, i / FPS));
      const rgb = await pool.average(pngs);
      hashes[i] = crypto.createHash('sha1').update(rgb).digest('hex');
      ready.set(i, [rgb]);
      writing = writing.then(flush).catch((e) => { failed = e; });
    }
    await scene.page.close();
  }));
  await writing;
  await pool.close();
  if (failed) throw failed;
  enc.p.stdin.end();
  await enc.done;
  process.stdout.write(`  (${((Date.now() - started) / 1000).toFixed(1)}s)\n`);

  // Exact doubled-frame check on the lossless source frames (before blur, grain and x264).
  const doubled = [];
  for (let i = 1; i < total; i++) if (hashes[i] === hashes[i - 1]) doubled.push(i);
  if (doubled.length) {
    process.exitCode = 2;
    console.error(`  WARNING: ${doubled.length} frame(s) identical to the previous one (doubled/static): `
      + doubled.slice(0, 20).map((i) => `#${i} (${(i / FPS).toFixed(2)}s)`).join(', '));
  } else console.log(`  source check: all ${total} frames unique`);
  if (audio) console.log(`  audio: ${path.relative(ROOT, audio)} -> AAC`);
  // Contact sheet of the finished video (every 5th frame): always review the real output,
  // stills alone can miss bugs that only show up in the encoded sequence.
  const sheet = path.join(path.dirname(out), `${path.basename(out, '.mp4')}_sheet.png`);
  const cols = 7, rows = Math.ceil(Math.ceil(total / 5) / cols);
  spawnSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', out, '-vf',
    `select='not(mod(n\\,5))',scale=216:384,tile=${cols}x${rows}:padding=4:color=0x05070D`,
    '-frames:v', '1', '-update', '1', sheet]);
  if (fs.existsSync(sheet)) console.log(`  contact sheet: ${path.relative(ROOT, sheet)}`);
  console.log(`-> ${path.relative(ROOT, out)} (${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
}

const args = parseArgs(process.argv.slice(2));
const sceneFile = resolveScene(args.scene);
const name = path.basename(sceneFile, path.extname(sceneFile));
const server = await startServer();
const browser = await launchBrowser();
try {
  if (args.still !== null) await stills(browser, server.base, sceneFile, name, args);
  else await video(browser, server.base, sceneFile, name, args);
} finally {
  await browser.close();
  server.close();
}
