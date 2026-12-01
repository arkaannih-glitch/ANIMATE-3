// ffmpeg post-processing graph. Input: rgb24 frames at FPS, already motion-blurred
// (sub-frames are averaged in linear light by lib/frames.mjs before they reach ffmpeg).
//   1. bloom        bright pixels -> downscaled gaussian -> screen-blended back (subtle glow)
//   2. aberration   R/B channel split for a few frames after strong impacts only
//   3. vignette     soft edge darkening
//   4. grain        luma-only noise, new pattern every frame (after colour conversion)
import { WIDTH, HEIGHT, FPS } from './runtime.mjs';

export const POST_DEFAULTS = {
  bloom: 0.26,          // screen-blend opacity of the glow layer (0 = off)
  bloomThreshold: 0.62, // 0..1, only pixels brighter than this glow
  vignette: 0.42,       // ffmpeg vignette angle (radians); larger = stronger
  grain: 7,             // luma noise strength (0 = off)
  aberration: 4,        // max channel offset in px at an impact of strength 1
  aberrationFrames: 5,
};

// impacts: [{ at, strength }], tOffset: time of the first output frame (stills)
export function buildFilter({ impacts = [], tOffset = 0, post = true, still = false, opts = {} } = {}) {
  const o = { ...POST_DEFAULTS, ...opts };
  const parts = [];
  let cur = '[0:v]';
  let n = 0;
  const next = () => `[p${n++}]`;
  const chain = (filters) => {
    const out = next();
    parts.push(`${cur}${filters}${out}`);
    cur = out;
  };

  // timestamps: frame n at n/FPS (+ offset for stills so impact windows line up)
  chain(`format=rgb24,setpts=N/(${FPS}*TB)${tOffset ? `+${tOffset.toFixed(6)}/TB` : ''}`);

  if (post) {
    // 1. bloom
    if (o.bloom > 0) {
      const a = next(), b = next(), g = next(), out = next();
      const th = o.bloomThreshold.toFixed(3);
      parts.push(`${cur}split=2${a}${b}`);
      parts.push(`${b}scale=${WIDTH / 4}:${HEIGHT / 4}:flags=area,curves=all='0/0 ${th}/0 1/1',`
        + `gblur=sigma=9:steps=3,scale=${WIDTH}:${HEIGHT}:flags=bicubic${g}`);
      parts.push(`${a}${g}blend=all_mode=screen:all_opacity=${o.bloom}${out}`);
      cur = out;
    }
    // 2. chromatic aberration only around strong impacts
    const ca = [];
    for (const im of impacts) {
      const s = im.strength ?? 1;
      if (s < 0.5 || im.aberration === false) continue;
      const f0 = Math.round(im.at * FPS);
      for (let k = 0; k < o.aberrationFrames; k++) {
        const px = Math.round(o.aberration * s * Math.pow(1 - k / o.aberrationFrames, 1.4));
        if (px < 1) continue;
        const t0 = (f0 + k - 0.5) / FPS, t1 = (f0 + k + 0.5) / FPS;
        ca.push(`rgbashift=rh=${-px}:bh=${px}:rv=${Math.round(px / 2)}:bv=${-Math.round(px / 2)}`
          + `:enable='between(t\\,${t0.toFixed(4)}\\,${t1.toFixed(4)})'`);
      }
    }
    if (ca.length) chain(ca.join(','));
    // 3. vignette
    if (o.vignette > 0) chain(`vignette=angle=${o.vignette}:eval=init`);
  }

  // 4. grain on luma only (chroma noise just eats bitrate), then the delivery format:
  //    video -> BT.709 limited-range yuv420p; still -> back to RGB via full-range yuv444p.
  const grain = post && o.grain > 0 ? `,noise=c0s=${o.grain}:c0f=t+u` : '';
  if (still) {
    chain(`scale=out_color_matrix=bt709:out_range=pc,format=yuv444p${grain},`
      + 'scale=in_color_matrix=bt709:in_range=pc,format=rgb24');
  } else {
    chain(`scale=${WIDTH}:${HEIGHT}:out_color_matrix=bt709:out_range=tv,format=yuv420p${grain}`);
  }
  return { graph: parts.join(';'), out: cur };
}
