// High-bitrate render for screen recordings (use with: npx remotion render ... --config=render-hq.config.ts --video-bitrate=8M).
// Mostly static screens make x264's one-pass ABR undershoot a lot (a 10M target gave ~0.6 Mb/s). Constant bitrate (nal-hrd=cbr)
// makes x264 spend the bits on low quantizers first, so the upload keeps fine text detail for YouTube's re-encode.
import {Config} from '@remotion/cli/config';

Config.overrideFfmpegCommand(({type, args}) => {
  if (type !== 'pre-stitcher') return args;
  const out = [...args];
  out.splice(out.length - 1, 0, '-minrate', '8M', '-maxrate', '8M', '-bufsize', '16M', '-x264-params', 'nal-hrd=cbr');
  return out;
});
