// 30-45 s sample: live typing in the split view (sharp capture), then the browser updates. No voice.
// Usage: node test-sample.mjs <repoRoot> <scratchDir> <out.mp4>   (ports 18499 / 9399 / 5199 only)
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {launch, Screencast, CURSOR_SCRIPT, sleep, startProc} from './lib.mjs';
import {startCodeServer, freshWorkspace} from './session.mjs';
import * as V from './vscode.mjs';

const [root, dir, outFile] = process.argv.slice(2);
const ws = path.join(dir, 'ws', 'shopping-list');
const out = path.join(dir, 'sample');
fs.rmSync(out, {recursive: true, force: true});
fs.mkdirSync(out, {recursive: true});
freshWorkspace({src: `${root}/lessons/E03I/steps/start`, ws});
fs.writeFileSync(`${ws}/src/App.tsx`, 'export default function App() {\n  return <h1>Shopping list</h1>\n}\n');
execFileSync('npm', ['install', '--offline', '--no-audit', '--no-fund', '--loglevel=error'], {cwd: ws, stdio: 'ignore'});
const CODE = `import { useState } from 'react'

export default function App() {
  const [items, setItems] = useState(['Rice', 'Apples'])
  const [text, setText] = useState('')

  return (
    <main>
      <h1>Shopping list</h1>
      <input value={text} onChange={(e) => setText(e.target.value)} />
      <button onClick={() => setItems([...items, text])}>Add</button>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </main>
  )
}
`;
const DSF = 1110 / 800; // one real scale for every surface of the split view
const cs = await startCodeServer({dir, ws, port: 18499});
const vite = startProc('npx', ['vite', '--port', '5199', '--strictPort'], {cwd: ws}, path.join(dir, 'vite.log'));
const {browser} = await launch({debugPort: 9399, dsf: DSF});
try {
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://localhost:5199/')).ok) break; } catch {} await sleep(300); }
  const ectx = await browser.newContext({viewport: {width: 800, height: 696}, deviceScaleFactor: DSF});
  const ed = await ectx.newPage();
  await ed.goto(`http://127.0.0.1:18499/?folder=${encodeURIComponent(ws)}`, {waitUntil: 'domcontentloaded'});
  await ed.waitForSelector('.explorer-folders-view', {timeout: 40000});
  await sleep(3500);
  await ed.keyboard.press('Meta+B'); await sleep(300);
  await ed.keyboard.press('Meta+P'); await sleep(500); await ed.keyboard.type('App.tsx'); await sleep(700); await ed.keyboard.press('Enter'); await sleep(1200);
  await ed.keyboard.press('Meta+End');
  const actx = await browser.newContext({viewport: {width: 546, height: 369}, deviceScaleFactor: DSF});
  await actx.addInitScript(CURSOR_SCRIPT);
  const ap = await actx.newPage();
  await ap.goto('http://localhost:5199/'); await sleep(1500);
  const se = new Screencast(ed, 'editor', out, {w: 1110, h: 966});
  const sa = new Screencast(ap, 'app', out, {w: 758, h: 512});
  await se.start(); await sa.start();
  const t0 = Date.now();
  await sleep(1500);
  await V.clearEditor(ed);
  await sleep(500);
  const r = await V.typeFile(ed, CODE, {cps: 16, linePause: [150, 320], file: `${ws}/src/App.tsx`});
  console.log(`typed ${r.lines} lines / ${r.chars} chars in ${(r.ms / 1000).toFixed(1)} s, bytes equal`);
  await sleep(1800); await sa.poke();
  await V.hideCursor(ed);
  const box = async (sel) => { const b = await ap.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  let [x, y] = await box('input'); await V.click(ap, x, y); await sleep(250);
  await V.type(ap, 'Bread', 9);
  await sleep(300);
  [x, y] = await box('button'); await V.click(ap, x, y);
  await sleep(1800); await sa.poke(); await se.poke();
  const dur = (Date.now() - t0) / 1000;
  await se.stop(); await sa.stop();
  const fe = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', se.frames.at(-1).file]).toString().trim();
  const fa = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', sa.frames.at(-1).file]).toString().trim();
  console.log(`frames: editor ${se.frames.length} at ${fe}, app ${sa.frames.length} at ${fa}; ${dur.toFixed(1)} s`);
  se.encode(path.join(out, 'editor.mp4'), {from: 0});
  sa.encode(path.join(out, 'app.mp4'), {from: 0});
  // the split layout of the episodes: editor at (20,24) 1110x966, browser column at x 1142 (bar + page + console area)
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(out, 'editor.mp4'), '-i', path.join(out, 'app.mp4'),
    '-filter_complex', `color=c=0x0A0E16:s=1920x1080:r=30:d=${dur.toFixed(2)}[bg];color=c=0x35363A:s=758x96:r=30:d=${dur.toFixed(2)}[bar];color=c=0x282828:s=758x358:r=30:d=${dur.toFixed(2)}[low];` +
      '[bg][0:v]overlay=20:24:shortest=1[a];[a][bar]overlay=1142:24[b];[b][1:v]overlay=1142:120:shortest=1[c];[c][low]overlay=1142:632,format=yuv420p[v]',
    '-map', '[v]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-tune', 'stillimage', '-movflags', '+faststart', outFile]);
  console.log('wrote', outFile);
} finally { await browser.close(); cs.kill(); vite.kill(); }
