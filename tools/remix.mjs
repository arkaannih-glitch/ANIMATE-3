#!/usr/bin/env node
// Audio-only re-mix: rebuild the SFX + VO mix from the current scene cues, loudness-normalise to -14 LUFS
// (two-pass, TP <= -1.5 before AAC) and re-mux into an existing render without touching the video stream.
//   node tools/remix.mjs out/touch_preview.mp4
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { ROOT, startServer, launchBrowser, openScene, resolveScene, findFfmpeg } from '../lib/runtime.mjs';
const video = path.resolve(process.argv[2]);
const srv = await startServer(); const b = await launchBrowser();
const sc = await openScene(b, srv.base, resolveScene('touch'));
await b.close(); srv.close();
const W = path.join(ROOT, 'out', '.work'); const ff = findFfmpeg();
fs.writeFileSync(path.join(W, 'touch.cues.json'), JSON.stringify({ duration: Math.round(sc.duration * 30) / 30, cues: sc.sfx }, null, 2));
let r = spawnSync('python3', [path.join(ROOT, 'sfx', 'mix.py'), path.join(W, 'touch.cues.json'), path.join(W, 'touch.mix.wav'), '--stem', path.join(W, 'touch.sfx.wav'), '--vo', path.join(W, 'touch.vo.wav')], { encoding: 'utf8' });
process.stdout.write(r.stdout + r.stderr);
const base = 'loudnorm=I=-14:TP=-1.5:LRA=20';
r = spawnSync(ff, ['-hide_banner', '-i', path.join(W, 'touch.mix.wav'), '-af', `${base}:print_format=json`, '-f', 'null', '-'], { encoding: 'utf8' });
const m = JSON.parse(r.stderr.slice(r.stderr.lastIndexOf('{')));
const af = `${base}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}`;
spawnSync(ff, ['-y', '-v', 'error', '-i', path.join(W, 'touch.mix.wav'), '-af', af, '-ar', '48000', '-c:a', 'pcm_s16le', path.join(W, 'touch.mix.lufs.wav')]);
const tmp = video.replace(/\.mp4$/, '.remux.mp4');
r = spawnSync(ff, ['-y', '-v', 'error', '-i', video, '-i', path.join(W, 'touch.mix.lufs.wav'), '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-af', 'apad', '-t', String(Math.round(sc.duration * 30) / 30), '-movflags', '+faststart', tmp]);
if (r.status !== 0) { console.error(r.stderr.toString()); process.exit(1); }
fs.renameSync(tmp, video);
console.log(`re-muxed -> ${path.relative(ROOT, video)}`);
