// Sub-frame accumulation for motion blur, without native dependencies.
// Chromium screenshots are 8-bit RGB/RGBA PNGs: inflate with zlib, undo the
// scanline filters, accumulate in linear light, then encode back to sRGB rgb24.
import zlib from 'node:zlib';

const SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

export function decodePNG(buf) {
  if (!buf.subarray(0, 8).equals(SIG)) throw new Error('not a PNG');
  let off = 8, width = 0, height = 0, colorType = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('latin1', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      const depth = data[8];
      colorType = data[9];
      if (depth !== 8 || data[12] !== 0 || (colorType !== 2 && colorType !== 6)) {
        throw new Error(`unsupported PNG (depth ${depth}, colour ${colorType}, interlace ${data[12]})`);
      }
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const out = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    const dst = y * stride;
    const up = dst - stride;
    for (let x = 0; x < stride; x++) {
      const v = raw[src + x];
      const a = x >= bpp ? out[dst + x - bpp] : 0;
      const b = y > 0 ? out[up + x] : 0;
      let r;
      switch (f) {
        case 0: r = v; break;
        case 1: r = v + a; break;
        case 2: r = v + b; break;
        case 3: r = v + ((a + b) >> 1); break;
        case 4: {
          const c = x >= bpp && y > 0 ? out[up + x - bpp] : 0;
          const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
          r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
          break;
        }
        default: throw new Error(`bad PNG filter ${f}`);
      }
      out[dst + x] = r & 255;
    }
  }
  return { width, height, bpp, data: out };
}

// sRGB <-> linear lookup tables (linear stored as 0..1 floats; inverse via 65536-step LUT).
const TO_LIN = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  TO_LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
const INV_N = 65536;
const TO_SRGB = new Uint8Array(INV_N + 1);
for (let i = 0; i <= INV_N; i++) {
  const l = i / INV_N;
  const c = l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055;
  TO_SRGB[i] = Math.max(0, Math.min(255, Math.round(c * 255)));
}

// Average PNG sub-frames (linear light) into one rgb24 Buffer.
export function averageFrames(pngs) {
  if (pngs.length === 1) return toRGB(decodePNG(pngs[0]));
  let acc = null, w = 0, h = 0;
  for (const png of pngs) {
    const img = decodePNG(png);
    if (!acc) { w = img.width; h = img.height; acc = new Float32Array(w * h * 3); }
    const { data, bpp } = img;
    for (let p = 0, q = 0; q < acc.length; p += bpp, q += 3) {
      acc[q] += TO_LIN[data[p]];
      acc[q + 1] += TO_LIN[data[p + 1]];
      acc[q + 2] += TO_LIN[data[p + 2]];
    }
  }
  const k = INV_N / pngs.length;
  const out = Buffer.allocUnsafe(acc.length);
  for (let i = 0; i < acc.length; i++) out[i] = TO_SRGB[Math.min(INV_N, (acc[i] * k + 0.5) | 0)];
  return out;
}

function toRGB({ data, bpp }) {
  if (bpp === 3) return Buffer.from(data.buffer, data.byteOffset, data.length);
  const out = Buffer.allocUnsafe((data.length / 4) * 3);
  for (let p = 0, q = 0; p < data.length; p += 4, q += 3) {
    out[q] = data[p]; out[q + 1] = data[p + 1]; out[q + 2] = data[p + 2];
  }
  return out;
}

// Pool of worker threads running averageFrames, so decoding never blocks capture.
export async function createAveragePool(size) {
  const { Worker } = await import('node:worker_threads');
  const url = new URL('./frames-worker.mjs', import.meta.url);
  const workers = Array.from({ length: size }, () => new Worker(url));
  const pending = new Map();
  const idle = [...workers];
  const queue = [];
  let seq = 0;
  for (const w of workers) {
    w.on('message', ({ id, out, error }) => {
      const p = pending.get(id);
      pending.delete(id);
      idle.push(w);
      pump();
      if (error) p.reject(new Error(error)); else p.resolve(Buffer.from(out));
    });
  }
  function pump() {
    while (idle.length && queue.length) {
      const w = idle.pop();
      const { id, pngs } = queue.shift();
      w.postMessage({ id, pngs });
    }
  }
  return {
    average(pngs) {
      return new Promise((resolve, reject) => {
        const id = seq++;
        pending.set(id, { resolve, reject });
        queue.push({ id, pngs: pngs.map((b) => new Uint8Array(b)) });
        pump();
      });
    },
    close: () => Promise.all(workers.map((w) => w.terminate())),
  };
}
