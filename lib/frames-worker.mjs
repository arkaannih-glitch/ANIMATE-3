// Worker thread: averages PNG sub-frames into rgb24 (see frames.mjs).
import { parentPort } from 'node:worker_threads';
import { averageFrames } from './frames.mjs';

parentPort.on('message', ({ id, pngs }) => {
  try {
    const out = averageFrames(pngs.map((p) => Buffer.from(p)));
    const ab = out.buffer.slice(out.byteOffset, out.byteOffset + out.length);
    parentPort.postMessage({ id, out: ab }, [ab]);
  } catch (e) {
    parentPort.postMessage({ id, error: e.message });
  }
});
