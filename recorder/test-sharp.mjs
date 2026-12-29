// Sharpness probe (not a recording): the split-view editor at lines 25..45 of the start App.tsx, captured several ways.
// Usage: node test-sharp.mjs <repoRoot> <scratchDir>   (ports 18499 / 9399; never the recording ports)
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {launch, Screencast, sleep} from './lib.mjs';
import {startCodeServer, freshWorkspace} from './session.mjs';
import * as V from './vscode.mjs';

const [root, dir] = process.argv.slice(2);
const ws = path.join(dir, 'ws', 'shopping-list');
const out = path.join(dir, 'sharp');
fs.rmSync(out, {recursive: true, force: true});
fs.mkdirSync(out, {recursive: true});
freshWorkspace({src: `${root}/lessons/E03I/steps/start`, ws});
const cs = await startCodeServer({dir, ws, port: 18499});

async function variant(name, {flag, ctxDsf, w, h, format = 'jpeg', encodes}) {
  const {browser} = await launch({debugPort: 9399, dsf: flag});
  try {
    const ctx = await browser.newContext({viewport: {width: 800, height: 696}, deviceScaleFactor: ctxDsf});
    const p = await ctx.newPage();
    await p.goto(`http://127.0.0.1:18499/?folder=${encodeURIComponent(ws)}`, {waitUntil: 'domcontentloaded'});
    await p.waitForSelector('.explorer-folders-view', {timeout: 40000});
    await sleep(3500);
    await p.keyboard.press('Meta+B');
    await sleep(400);
    await p.keyboard.press('Meta+P'); await sleep(500); await p.keyboard.type('App.tsx'); await sleep(700); await p.keyboard.press('Enter');
    await sleep(1500);
    await V.scrollTo(p, 25);
    await p.mouse.move(-10, -10);
    await sleep(800);
    const sc = new Screencast(p, name, out, {w, h, format});
    await sc.start();
    for (let i = 0; i < 8; i++) { await sc.poke(); await sleep(150); }
    await sc.stop();
    const f = sc.frames.at(-1).file;
    const size = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', f]).toString().trim();
    console.log(name, 'frame', size, 'frames', sc.frames.length);
    for (const [suffix, ew, eh, pix] of encodes) {
      sc.w = ew; sc.h = eh;
      sc.encode(path.join(out, `${name}${suffix}.mp4`), {from: 0.3});
      if (pix) { // re-encode the same frames as yuv444
        const lst = path.join(out, `${name}.txt`);
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-vf', `fps=30,scale=${ew}:${eh}:flags=lanczos,format=${pix}`,
          '-t', '1', '-c:v', 'libx264', '-preset', 'slow', '-crf', '12', '-tune', 'stillimage', path.join(out, `${name}${suffix}-444.mp4`)]);
      }
    }
  } finally { await browser.close(); }
}
try {
  await variant('old', {flag: null, ctxDsf: 1110 / 800, w: 1110, h: 966, encodes: [['', 1110, 966]]});
  await variant('n1', {flag: 1110 / 800, ctxDsf: 1110 / 800, w: 1110, h: 966, encodes: [['', 1110, 966, 'yuv444p']]});
  await variant('n1png', {flag: 1110 / 800, ctxDsf: 1110 / 800, w: 1110, h: 966, format: 'png', encodes: [['', 1110, 966]]});
  await variant('n2', {flag: 2220 / 800, ctxDsf: 2220 / 800, w: 2220, h: 1932, encodes: [['-down', 1110, 966], ['-4k', 2220, 1932]]});
  console.log('done');
} finally { cs.kill(); }
