// Live-typing test (not a recording). Usage: node test-type.mjs <repoRoot> <scratchDir> [--fast]
// --fast: no delays, checks the bytes. Without it: natural speed, reports the time. Ports 18499 / 9399 only.
import fs from 'node:fs';
import path from 'node:path';
import {launch, sleep} from './lib.mjs';
import {startCodeServer, freshWorkspace} from './session.mjs';
import * as V from './vscode.mjs';

const args = process.argv.slice(2);
const FAST = args.includes('--fast');
const [root, dir] = args.filter((a) => !a.startsWith('--'));
const ws = path.join(dir, 'ws', 'shopping-list');
freshWorkspace({src: `${root}/lessons/E03I/steps/start`, ws});
const app = fs.readFileSync(`${ws}/src/App.tsx`, 'utf8');
const panel = "import { useState } from 'react'\n\ntype Food = { id: string; name: string }\n" + app.split('\n').slice(48).join('\n');
fs.writeFileSync(`${ws}/src/Panel.tsx`, '');
const cs = await startCodeServer({dir, ws, port: 18499});
const {browser} = await launch({debugPort: 9399, dsf: 1110 / 800});
try {
  const ctx = await browser.newContext({viewport: {width: 800, height: 696}, deviceScaleFactor: 1110 / 800});
  const p = await ctx.newPage();
  await p.goto(`http://127.0.0.1:18499/?folder=${encodeURIComponent(ws)}`, {waitUntil: 'domcontentloaded'});
  await p.waitForSelector('.explorer-folders-view', {timeout: 40000});
  await sleep(3500);
  const open = async (name) => { await p.keyboard.press('Meta+P'); await sleep(500); await p.keyboard.type(name); await sleep(700); await p.keyboard.press('Enter'); await sleep(1200); };
  await open('Panel.tsx');
  const r1 = await V.typeFile(p, panel, {fast: FAST, file: `${ws}/src/Panel.tsx`});
  console.log(`Panel.tsx: ${r1.lines} lines, ${r1.chars} chars, ${(r1.ms / 1000).toFixed(1)} s (${(r1.chars / (r1.ms / 1000)).toFixed(1)} chars/s overall) - bytes equal`);
  if (FAST) {
    await open('App.tsx');
    await V.clearEditor(p);
    const r2 = await V.typeFile(p, app, {fast: true, file: `${ws}/src/App.tsx`});
    console.log(`App.tsx retyped: ${r2.lines} lines, ${r2.chars} chars, ${(r2.ms / 1000).toFixed(1)} s - bytes equal`);
  }
  await p.screenshot({path: path.join(dir, 'type-end.png')});
} finally { await browser.close(); cs.kill(); }
