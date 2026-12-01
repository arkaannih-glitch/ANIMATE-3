// Shared Node-side helpers for render.mjs and check-smooth.mjs.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const AUDIO_EXTS = ['.wav', '.mp3', '.m4a', '.aac', '.ogg', '.flac'];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

// Static file server rooted at the repo, so scenes can load ../lib and
// ../node_modules/@fontsource/... over http (no file:// font quirks).
export function startServer() {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(ROOT, urlPath);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ base: `http://127.0.0.1:${port}`, close: () => server.close() });
    });
  });
}

// Accepts "test", "scenes/test.html" or an absolute path.
export function resolveScene(arg) {
  const candidates = [arg, `${arg}.html`, path.join('scenes', arg), path.join('scenes', `${arg}.html`)];
  for (const c of candidates) {
    const abs = path.resolve(ROOT, c);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) return abs;
  }
  throw new Error(`Scene not found: ${arg}`);
}

export function findAudio(sceneFile) {
  const stem = sceneFile.slice(0, -path.extname(sceneFile).length);
  for (const ext of AUDIO_EXTS) if (fs.existsSync(stem + ext)) return stem + ext;
  return null;
}

export async function launchBrowser() {
  const { chromium } = await import('playwright');
  const opts = {};
  if (process.env.CHROMIUM_PATH) opts.executablePath = process.env.CHROMIUM_PATH;
  return chromium.launch(opts);
}

// Opens a scene page, waits for fonts and for the scene to declare itself ready.
export async function openScene(browser, base, sceneFile) {
  const page = await browser.newPage({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 1,
  });
  page.on('pageerror', (e) => console.error(`[scene error] ${e.message}`));
  const rel = path.relative(ROOT, sceneFile).split(path.sep).join('/');
  await page.goto(`${base}/${rel}`, { waitUntil: 'load' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    if (window.sceneReady) await window.sceneReady;
  });
  const info = await page.evaluate(() => ({
    hasRender: typeof window.renderAt === 'function',
    scene: JSON.parse(JSON.stringify(window.SCENE || {})),
  }));
  if (!info.hasRender) throw new Error(`${rel} does not define window.renderAt(t)`);
  const { scene } = info;
  if (!(scene.duration > 0)) throw new Error(`${rel} must set window.SCENE = { duration: <seconds> }`);
  const cdp = await page.context().newCDPSession(page);
  return {
    page, cdp,
    duration: scene.duration,
    impacts: scene.impacts || [],
    sfx: scene.sfx || [],
    vo: scene.vo || null,             // repo-relative voice-over path (else scenes/<name>.<audio ext>)
    motionBlur: scene.motionBlur || [],
    post: scene.post || {},           // per-scene overrides of lib/post.mjs POST_DEFAULTS
  };
}

// scene = the object returned by openScene. Returns a PNG buffer.
// t = sample time (a sub-frame inside the shutter), frameT = centre time of the video frame.
// Scenes read frameT via M.frameT() for elements that must stay sharp (numbers): they are
// identical in every sub-frame, so averaging leaves them crisp.
export async function renderFrame(scene, t, frameT = t) {
  const { page, cdp } = scene;
  await page.evaluate(([tt, ft]) => {
    window.__frameT = ft;
    // Chromium only re-rasters invalidated rects, and the ink overflow of
    // transformed glyphs is not always included, so pixels could depend on the
    // previously rendered frame. Rebuilding the stage's layout forces a full
    // repaint, making every frame a pure function of t.
    const stage = document.getElementById('stage') || document.body;
    stage.style.display = 'none';
    void stage.offsetHeight;
    stage.style.display = '';
    window.renderAt(tt);
  }, [t, frameT]);
  // CDP capture with fast PNG compression: lossless, ~2x quicker than page.screenshot.
  const { data } = await cdp.send('Page.captureScreenshot', {
    format: 'png', optimizeForSpeed: true, captureBeyondViewport: false,
  });
  return Buffer.from(data, 'base64');
}

function works(bin) {
  const r = spawnSync(bin, ['-version'], { stdio: 'ignore' });
  return r.status === 0;
}

function imageioFfmpeg() {
  const r = spawnSync('python3', ['-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'], {
    encoding: 'utf8',
  });
  const exe = r.status === 0 ? r.stdout.trim() : '';
  return exe && works(exe) ? exe : null;
}

// ffmpeg from $FFMPEG or PATH; otherwise fall back to the binary shipped by
// the imageio-ffmpeg pip package (installed on demand).
export function findFfmpeg() {
  if (process.env.FFMPEG && works(process.env.FFMPEG)) return process.env.FFMPEG;
  if (works('ffmpeg')) return 'ffmpeg';
  let exe = imageioFfmpeg();
  if (exe) return exe;
  console.log('ffmpeg not found; installing imageio-ffmpeg via pip...');
  for (const args of [
    ['-m', 'pip', 'install', '--user', 'imageio-ffmpeg'],
    ['-m', 'pip', 'install', '--user', '--break-system-packages', 'imageio-ffmpeg'],
  ]) {
    spawnSync('python3', args, { stdio: 'inherit' });
    exe = imageioFfmpeg();
    if (exe) return exe;
  }
  throw new Error('No ffmpeg available. Install ffmpeg or `pip install imageio-ffmpeg`.');
}
