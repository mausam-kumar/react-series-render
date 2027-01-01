// E04I "Why does my React component render twice? Strict Mode and pure components", LIVE-CODING version (owner 2026-12-30).
// The code is typed on screen in real VS Code (code-server) in step with the voice; the app runs in real Chrome with real
// Chrome DevTools; the dev server runs in VS Code's own terminal (A6 stops it, builds, previews, starts it again). Headless,
// never on the owner's screen. Sharp: one real device scale (launch({dsf})) for every surface of the split view.
//
// Usage: node rec-E04I.mjs <repoRoot> <scratchDir> [SEG,SEG,...] [--dry | --fast | --calibrate] [--timing DIR] [--test]
//   --dry        no browser: builds every step, checks every cue word, checks that the code at each save equals its
//                steps-live file byte for byte (App.tsx and main.tsx), plans the silent gaps (sync.mjs), writes DIR/gaps.json.
//   --fast       real editor + browser + terminal, no waiting, no recording: every save is compared with its steps-live
//                files on disk, and every app result (logs, badges, rows, the duplicate-key error) is checked.
//   --calibrate  real typing speed, no recording: writes <scratchDir>/typing-cal.json (real time of each typing step).
//   --timing DIR timing.json / words.json / wordtimes.json from DIR (default video/src/lessons/E04I).
//   --test       the test ports (code-server 18499, Chrome 9399, Vite 5199, preview 4199): a real recording is never touched.
// Frames: cues are VOICE frames; the recording runs in VIDEO frames = shift(voice frame) (the voice + the silent gaps).
// Writes clips to <scratchDir>/out → video/public/lessons/E04I-rec/, and video/src/lessons/E04I/rec.json.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync, spawnSync} from 'node:child_process';
import {launch, CURSOR_SCRIPT, Screencast, runTimeline, sleep} from './lib.mjs';
import {loadCues} from './cues.mjs';
import {SETTINGS, startCodeServer, freshWorkspace, portUp} from './session.mjs';
import {planGaps, makeShift, quietPoints} from './sync.mjs';
import * as V from './vscode.mjs';

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const DRY = flag('--dry');
const FAST = flag('--fast');
const CAL = flag('--calibrate');
const TEST = flag('--test');
const SHOTS = flag('--shots'); // with --fast: screenshots of the editor, page and DevTools at every measure / editor mark
const ti = args.indexOf('--timing');
const pos = args.filter((a, i) => !a.startsWith('--') && !(ti >= 0 && i === ti + 1));
const [root, dir, only] = pos;
const ID = 'E04I';
const FPS = 30;
const TDIR = ti >= 0 ? args[ti + 1] : `${root}/video/src/lessons/${ID}`;
const PORTS = TEST ? {cs: 18499, chrome: 9399, vite: 5199, preview: 4199} : {cs: 18443, chrome: 9333, vite: 5173, preview: 4173};
const out = path.join(dir, 'out');
fs.mkdirSync(out, {recursive: true});
const ws = path.join(dir, 'ws', 'guest-list');
const LIVE = `${root}/lessons/${ID}/steps-live`;
const PAUSE_BEATS = [['A2', 1, 'A3'], ['B2', 1, 'B3'], ['B6', 1, 'B7'], ['D3', 1, 'D4']];
const T = loadCues(root, ID, {dir: TDIR, pauses: PAUSE_BEATS.map(([s, b]) => `${s}:${b}`)});
const {at, end} = T;
const W = (id, b, word, nth = 0, endOf = false) => T.cue(id, b, word, nth, endOf);
const t0 = Date.now();
const log = (m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0).padStart(5)}s] ${m}`);
const step = (name, file = 'App.tsx') => fs.readFileSync(`${LIVE}/${name}/${file}`, 'utf8');

// ---------------------------------------------------------------- sizes: ONE device scale for the whole split view
const DSF = 1110 / 800;
const ED = {w: 1110, h: 966, vw: 800, vh: 696}; // 800 CSS px: about 58 characters at font 20 before a line wraps
const APP = {w: 758, h: 430, vw: 546, vh: 310};
const DT = {w: 758, h: 422, vw: 546, vh: 304};
const WRAP_COLS = 56;

// ---------------------------------------------------------------- the editor model: two files, every edit planned on the text
const files = {'App.tsx': step('L01-start'), 'main.tsx': step('L01-start', 'main.tsx')};
let active = 'App.tsx';
const lines = () => files[active].split('\n');
const ind = (l) => l.match(/^ */)[0].length;
const findLine = (needle, nth = 0) => {
  if (needle === 'LAST') { const ls = lines(); let n = ls.length; while (n > 1 && !ls[n - 1].trim()) n--; return n; }
  const ls = lines();
  let k = -1;
  for (let i = 0; i < ls.length; i++) if (ls[i].includes(needle) && ++k === nth) return i + 1;
  throw new Error(`${active}: no line with ${JSON.stringify(needle)} #${nth}`);
};
const lineText = (n) => lines()[n - 1];
function setLines(ls) { files[active] = ls.join('\n'); }
const typedSize = (ls) => ({chars: ls.reduce((a, l) => a + l.trim().length, 0), lines: ls.length, spaces: ls.reduce((a, l) => a + (l.trim().match(/ /g) || []).length, 0)});

// Edits. Each returns {size, run(p, cps, rng)} and changes the model now (so the next edit sees the new text).
function opInsertAfter(needle, block, nth = 0, offset = 0) {
  const n = findLine(needle, nth) + offset;
  const inh = ind(lineText(n));
  const col = lineText(n).length;
  const ls = lines();
  ls.splice(n, 0, ...block);
  setLines(ls);
  return {what: `insert ${block.length} lines after line ${n}`, line: n, size: typedSize(block),
    run: async (p, cps, rng) => { await settleClick(p, n, col); await typeLines(p, ['', ...block], inh, cps, rng); }};
}
function opInsertTop(block) {
  const ls = lines();
  ls.splice(0, 0, ...block);
  setLines(ls);
  return {what: `insert ${block.length} lines at the top`, line: 1, size: typedSize(block),
    run: async (p, cps, rng) => {
      await settleClick(p, 1, 0);
      for (let i = 0; i < block.length; i++) await p.keyboard.press('Enter');
      for (let i = 0; i < block.length; i++) await p.keyboard.press('ArrowUp');
      await sleep(120);
      for (let i = 0; i < block.length; i++) {
        if (block[i]) await typeLines(p, [block[i]], 0, cps, rng);
        if (i < block.length - 1) { await p.keyboard.press('ArrowDown'); await p.keyboard.press('Home'); }
      }
    }};
}
// replace `oldSub` in one line with `newText` (may hold \n: the first part goes at the caret, the next lines get their indent)
function opReplace(needle, oldSub, newText, nth = 0) {
  const n = findLine(needle, nth);
  const l = lineText(n);
  const c0 = l.indexOf(oldSub);
  if (c0 < 0) throw new Error(`no ${JSON.stringify(oldSub)} in line ${n}: ${l}`);
  const c1 = c0 + oldSub.length;
  const inh = ind(l);
  const ls = lines();
  const nl = (l.slice(0, c0) + newText + l.slice(c1)).split('\n');
  ls.splice(n - 1, 1, ...nl);
  setLines(ls);
  const parts = newText ? newText.split('\n') : [];
  return {what: `line ${n}: ${JSON.stringify(oldSub)} → ${JSON.stringify(newText)}`, line: n, size: typedSize(parts.length ? parts : ['']),
    run: async (p, cps, rng) => {
      await selectRange(p, n, c0, n, c1);
      await sleep(350);
      if (!newText) { await p.keyboard.press('Backspace'); return; }
      await typeLines(p, parts, inh, cps, rng);
    }};
}
// select from (line of needleA, column of subA) to the end of the line `lineCount - 1` lines below, then type `newText`
function opReplaceRange(needleA, subA, lineCount, newText, nth = 0) {
  const n = findLine(needleA, nth);
  const l = lineText(n);
  const c0 = l.indexOf(subA);
  if (c0 < 0) throw new Error(`no ${JSON.stringify(subA)} in line ${n}: ${l}`);
  const z = n + lineCount - 1;
  const inh = ind(l);
  const ls = lines();
  const nl = (l.slice(0, c0) + newText).split('\n');
  ls.splice(n - 1, lineCount, ...nl);
  setLines(ls);
  const parts = newText.split('\n');
  return {what: `lines ${n}–${z}: from ${JSON.stringify(subA)} → ${JSON.stringify(newText)}`, line: n, size: typedSize(parts),
    run: async (p, cps, rng) => {
      await selectRange(p, n, c0, z, 'end');
      await sleep(400);
      await typeLines(p, parts, inh, cps, rng);
    }};
}
// replace whole lines (count lines from the line of `needle`) by `newLines` (each with its full indent)
function opReplaceLines(needle, count, newLines, nth = 0) {
  const n = findLine(needle, nth);
  const z = n + count - 1;
  const ls = lines();
  ls.splice(n - 1, count, ...newLines);
  setLines(ls);
  return {what: `lines ${n}–${z} → ${newLines.length} lines`, line: n, size: typedSize(newLines),
    run: async (p, cps, rng) => {
      await selectRange(p, n, 0, z, 'end');
      await sleep(400);
      await p.keyboard.press('Backspace');
      await sleep(150);
      await typeLines(p, newLines, 0, cps, rng, true);
    }};
}
function opDeleteLines(needle, count, nth = 0) {
  const n = findLine(needle, nth);
  const ls = lines();
  ls.splice(n - 1, count);
  setLines(ls);
  return {what: `delete lines ${n}–${n + count - 1}`, line: n, size: {chars: 0, lines: 1, spaces: 0},
    run: async (p) => { await V.selectLines(p, n, n + count - 1); await sleep(450); await p.keyboard.press('Backspace'); }};
}
function opInsertAt(needle, afterSub, text, nth = 0) {
  const n = findLine(needle, nth);
  const l = lineText(n);
  const i = l.indexOf(afterSub);
  if (i < 0) throw new Error(`no ${JSON.stringify(afterSub)} in line ${n}: ${l}`);
  const c = i + afterSub.length;
  const ls = lines();
  ls[n - 1] = l.slice(0, c) + text + l.slice(c);
  setLines(ls);
  return {what: `line ${n}: insert ${JSON.stringify(text)}`, line: n, size: typedSize([text]),
    run: async (p, cps, rng) => { await settleClick(p, n, c); await sleep(150); await typeLines(p, [text], ind(l), cps, rng); }};
}
// Keyboard edits: the model changes like the plain ops, but the editor is driven with a few keys (no slow re-selection).
const keys = async (p, list, gap = 28) => { for (const k of list) { await p.keyboard.press(k); await sleep(gap); } };
// StrictMode back around <App />: type the open tag before it, indent App, close the tag after it
function opWrapStrict() {
  const n = findLine('<App />,');
  const c = lineText(n).indexOf('<App');
  const m = opReplaceRange('<App />,', '<App />,', 1, '<StrictMode>\n    <App />\n  </StrictMode>,');
  return {...m, run: async (p, cps, rng) => {
    await settleClick(p, n, c);
    await typeLines(p, ['<StrictMode>'], c, cps, rng);
    await keys(p, ['Enter']); await p.keyboard.type('  ');
    await keys(p, ['End', 'Backspace', 'Enter', 'Backspace']);
    await typeLines(p, ['</StrictMode>,'], c, cps, rng);
  }};
}
// one GuestCard line → one prop per line, then badge={badge} typed as the new prop
function opSplitCard() {
  const n = findLine('<GuestCard key=');
  const l = lineText(n);
  const c = ind(l);
  if (l.trim() !== '<GuestCard key={guest.id} name={guest.name} />') throw new Error('opSplitCard: unexpected line ' + l);
  const m = opReplaceLines('<GuestCard key=', 1, [' '.repeat(c + 2) + '<GuestCard', ' '.repeat(c + 4) + 'key={guest.id}', ' '.repeat(c + 4) + 'name={guest.name}', ' '.repeat(c + 4) + 'badge={badge}', ' '.repeat(c + 2) + '/>']);
  return {...m, size: typedSize(['badge={badge}', '', '', '', '']), run: async (p, cps, rng) => {
    await settleClick(p, n, c);
    await p.keyboard.type('  ');
    const R = (k) => Array(k).fill('ArrowRight');
    await keys(p, [...R(10), 'Delete', 'Enter']); await p.keyboard.type('  ');
    await keys(p, [...R(14), 'Delete', 'Enter', ...R(17), 'Delete', 'Enter']);
    await typeLines(p, ['badge={badge}'], c + 4, cps, rng);
    await keys(p, ['Enter', 'Backspace']);
  }};
}
// the map callback gets curly braces and a return: ( → {, "return (" after the badge line, ))} → ) and })}
function opMapBraces() {
  const n = findLine('{guests.map');
  const col = lineText(n).length;
  if (!lineText(n).endsWith('=> (')) throw new Error('opMapBraces: map line');
  const close = findLine('))}');
  const down = close - (n + 1); // from the badge line (n + 1) to the ))} line, after "return (" is added
  const m = opBoth(opBoth(opReplace('{guests.map', '=> (', '=> {'), opInsertAfter('badge = badge + 1', ['          return ('])), opReplaceLines('))}', 1, ['          )', '        })}']));
  return {...m, run: async (p, cps, rng) => {
    await settleClick(p, n, col);
    await keys(p, ['Backspace']); await typeLines(p, ['{'], 0, cps, rng);
    await sleep(200);
    await keys(p, ['ArrowDown', 'End', 'Enter']); await typeLines(p, ['return ('], 0, cps, rng);
    await sleep(200);
    await keys(p, [...Array(down).fill('ArrowDown'), 'End', 'Shift+Home']);
    await typeLines(p, ['  )', '        })}'], 10, cps, rng);
  }};
}
function opBoth(a, b, gap = 250) {
  return {what: `${a.what}; ${b.what}`, line: a.line, size: {chars: a.size.chars + b.size.chars, lines: a.size.lines + b.size.lines + 1, spaces: a.size.spaces + b.size.spaces},
    run: async (p, cps, rng) => { await a.run(p, cps, rng); await sleep(gap); await b.run(p, cps, rng); }};
}

// The editor may still be scrolling after an edit: wait until the line stops moving, then click.
async function settleClick(p, n, col) {
  await V.ensureVisible(p, n, n);
  let prev = null;
  for (let i = 0; i < 12; i++) {
    const c = await V.charPoint(p, n, col);
    if (c && prev && Math.abs(c.y - prev.y) < 0.5) break;
    prev = c;
    await sleep(FAST ? 40 : 100);
  }
  await V.clickChar(p, n, col);
  setTimeout(() => V.hideCursor(p), 450); // the click is seen, then the pointer leaves the code (it comes back on the next move)
  await sleep(150);
}
async function selectRange(p, l1, c1, l2, c2) {
  await V.ensureVisible(p, l1, l2);
  await settleClick(p, l1, c1);
  await sleep(120);
  const c = await V.charPoint(p, l2, c2);
  await V.click(p, c.x + (c2 === 'end' ? 0 : 1), c.y, {shift: true});
}

// Live typing (the rules of V.typeFile, tested byte-equal): lines[0] is typed at the caret; every next line: Enter (VS Code
// keeps the indent of the line before: autoIndent 'keep'), then only the indent difference, then the text. firstIndent: the
// caret is at column 0 of an empty line, so line 0's own indent becomes the inherited one. A seeded random rhythm, so a step
// takes the same time in the calibration and in the recording.
const rngOf = (label) => { let a = 0; for (const ch of label) a = (Math.imul(a ^ ch.charCodeAt(0), 2654435761) >>> 0); return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
async function typeLines(p, ls, inherited, cps, rng, firstIndent = false) {
  const quick = FAST;
  for (let i = 0; i < ls.length; i++) {
    const line = ls[i];
    if (i > 0) {
      if (!quick) await sleep(170 + rng() * 120);
      await p.keyboard.press('Enter');
      if (!quick) await sleep(60);
    }
    let text = line;
    if (i > 0) {
      if (!line.trim()) { if (line.length) throw new Error('a line with only spaces'); continue; }
      const want = ind(line);
      if (want > inherited) for (let k = inherited; k < want; k++) { await p.keyboard.type(' '); if (!quick) await sleep(16); }
      else if (want < inherited) {
        if ((inherited - want) % 2) throw new Error(`odd dedent in ${JSON.stringify(line)}`);
        for (let k = want; k < inherited; k += 2) { await p.keyboard.press('Backspace'); if (!quick) await sleep(16); }
      }
      inherited = want;
      text = line.slice(want);
    } else if (firstIndent) {
      const want = ind(line);
      for (let k = 0; k < want; k++) { await p.keyboard.type(' '); if (!quick) await sleep(16); }
      inherited = want;
      text = line.slice(want);
    }
    if (quick) { if (text) await p.keyboard.type(text); continue; }
    for (const ch of text) { await p.keyboard.type(ch); await sleep((1000 / cps) * (0.6 + rng() * 0.8) + (ch === ' ' ? 20 : 0)); }
  }
}
const typeSec = (size, cps) => 0.8 + size.chars * (1 / cps + 0.006) + size.spaces * 0.02 + size.lines * 0.34;
const CALFILE = path.join(dir, 'typing-cal.json');
const CALDATA = fs.existsSync(CALFILE) ? JSON.parse(fs.readFileSync(CALFILE, 'utf8')) : {};

// ---------------------------------------------------------------- steps
// A step: {seg, cue (voice frame), lead (frames before the cue it starts: a click lands ON the cue word), est (frames),
// label, run, kind}. Typing steps choose their speed: 'talk' (the voice explains it: 11–17 chars/s), 'fast' (16–24) or
// 'silent' (22–30, with a short label on screen), fitted to the time until `until` (default: the next step's cue).
const STEPS = [];
const problems = [];
const notes = [];
let SEG = null;
const add = (s) => { STEPS.push({seg: SEG, lead: 0, ...s}); return s; };
const SPEED = {talk: [11, 17], fast: [16, 24], quick: [18, 32], snap: [40, 60], silent: [22, 30]}; // quick: long data blocks the voice only names
function type(cue, label, op, {mode = 'talk', until = null, show = null} = {}) {
  return add({cue, label, kind: 'type', op, mode, until, show, est: 0, file: active});
}
const ed = {p: null};
const app = {p: null, dp: null};
const hideAll = async (except) => { for (const p of [ed.p, app.p, app.dp]) if (p && p !== except) await V.hideCursor(p); };
const E = (fn) => async () => { await hideAll(ed.p); await fn(); await V.hideCursor(ed.p); }; // the pointer never rests on the code being discussed
const A = (fn) => async () => { await hideAll(app.p); await fn(); };
const D = (fn) => async () => { await hideAll(app.dp); await fn(); };
const focus = (cue, label, needle, extra = 0, nth = 0, tol = 12) => {
  const a = findLine(needle, nth);
  return add({cue, tol, label, kind: 'focus', est: 24, run: E(() => V.selectLines(ed.p, a, a + extra))});
};
const unfocus = (cue, label = 'unfocus') => add({cue, tol: 30, label, kind: 'focus', est: 4, run: E(() => V.deselect(ed.p))});
const WANT = {}; // the expected App/main at each save
const saveStep = (cue, want, label = 'save') => {
  const okA = files['App.tsx'] === step(want), okM = files['main.tsx'] === step(want, 'main.tsx');
  if (okA && okM) log(`plan: the code at ${label} ${cue} = steps-live/${want} ✓`); else problems.push(`the code at the save ${cue} is not steps-live/${want} (${okA ? '' : 'App.tsx '}${okM ? '' : 'main.tsx'})`);
  return add({cue, label, kind: 'save', want, est: 30, run: E(async () => { await V.save(ed.p); await sleep(FAST ? 900 : 700); checkFiles(want); })});
};
// switch the editor to another open file (click its tab; Cmd+P the first time)
const OPENED = new Set(['App.tsx']);
const openFileStep = (cue, name, label = `open ${name}`) => {
  const first = !OPENED.has(name);
  OPENED.add(name);
  active = name;
  return add({cue, label, kind: 'file', est: first ? 60 : 24, tol: 20, run: E(() => (first ? quickOpen(ed.p, name) : clickTab(ed.p, name)))});
};
const RELOADS = [];
const reload = (cue, label = 'reload', tol = 6) => { RELOADS.push(cue); return add({cue, label, kind: 'reload', tol, est: 36, run: async () => { await hideAll(null); await app.p.reload(); await sleep(FAST ? 1200 : 0); }}); };
const measureAt = (cue, name, check = null) => add({cue, label: `measure ${name}`, kind: 'measure', est: 3, run: () => measure(name, check)});
const edMarkAt = (cue, name, needle) => { const n = findLine(needle); return add({cue, label: `editor mark ${name}`, kind: 'measure', est: 3, run: () => edMark(name, n)}); };
const ADD = '.add input';
const ADDBTN = '.add button';
const clickAt = (cue, label, sel, nth = 0, dx = 0, tol = 15) => add({cue, lead: 15, tol, label, kind: 'click', est: 22, run: A(() => appClick(sel, nth, dx))});
const hoverAt = (cue, label, sel, nth = 0) => add({cue, lead: 12, tol: 15, label, kind: 'hover', est: 16, run: A(() => appHover(sel, nth))});
const typeApp = (cue, label, text, cps = 8) => add({cue, tol: 18, label, kind: 'appType', est: Math.round((text.length / cps + 0.3) * FPS), run: A(() => V.type(app.p, text, FAST ? 60 : cps))});
const clearConsole = (cue, label = 'clear console') => add({cue, lead: 14, tol: 15, label, kind: 'click', est: 22, run: D(() => consoleClear())});
// the terminal (VS Code's own panel under the editor)
const termStep = (cue, label, fn, est = 20) => add({cue, label, kind: 'term', est, tol: 20, run: E(fn)});
const termType = (cue, label, cmd, est = null) => add({cue, label, kind: 'term', est: est ?? Math.round((cmd.length / 12 + 0.6) * FPS), tol: 20,
  run: E(async () => { await V.type(ed.p, cmd, FAST ? 60 : 12); await sleep(150); await ed.p.keyboard.press('Enter'); })});
const URLS = [];
const goto = (cue, label, port, waitPort = port) => { URLS.push({cue, port}); return add({cue, label, kind: 'goto', est: 30, tol: 30, run: async () => {
  await hideAll(null);
  for (let i = 0; i < 60 && !(await portUp(waitPort)); i++) await sleep(250);
  await app.p.goto(`http://localhost:${port}/`);
  await sleep(FAST ? 1200 : 0);
}}); };
// TypeScript checks run all the time (the server is warm), but their marks are hidden while code is typed half-way; B5 shows them
const diag = (cue, label, on) => add({cue, label, kind: 'setting', est: 3, tol: 60, run: async () => showDiagnostics(on)});

// ======================================================================= the video, scene by scene (voice cues)
const SEGS = {};
const seg = (name, a, b, fn) => { SEG = name; SEGS[name] = {a, b}; fn(); SEG = null; };
const DATA = [`    { id: 'asha', name: 'Asha' },`, `    { id: 'rohan', name: 'Rohan' },`, `    { id: 'meera', name: 'Meera' },`];
const P = PORTS;

seg('SA', at('L1', 0) - 15, end('A6') + 45, () => {
  // L1: the starter (L01-start): App shows GuestList, GuestList shows a heading
  focus(W('L1', 0, 'shows'), 'App', 'export default function App', 2);
  focus(W('L1', 0, 'heading'), 'the heading', '<h1>');
  unfocus(W('L1', 0, 'build'));
  // L2: the Guest type, then the state (and its import)
  type(W('L2', 0, 'define'), 'type Guest', opInsertTop(['type Guest = { id: string; name: string }', '']), {until: at('L2', 1)});
  type(W('L2', 1, 'so'), 'import useState', opInsertTop([`import { useState } from 'react'`, '']), {mode: 'quick', show: 'import useState', until: W('L2', 1, 'keep')});
  type(W('L2', 1, 'starts'), 'guests state', opInsertAfter('function GuestList() {', ['  const [guests] = useState<Guest[]>([', ...DATA, '  ])', '']), {mode: 'snap', until: W('L3', 0, 'GuestCard') - 12}); // the voice names the three guests while the block is typed (Rohan rename, 2026-12-31: snap so it ends before "GuestCard")
  // L3: GuestCard, the map, save
  type(W('L3', 0, 'GuestCard'), 'GuestCard', opInsertAfter('LAST', ['', 'function GuestCard({ name }: { name: string }) {', '  return <li>{name}</li>', '}']), {until: at('L3', 1)});
  type(W('L3', 1, 'map'), 'the ul + map', opInsertAfter('<h1>Guest list</h1>', ['      <ul>', '        {guests.map((guest) => (', '          <GuestCard key={guest.id} name={guest.name} />', '        ))}', '      </ul>']), {mode: 'fast', until: W('L3', 2, 'save')});
  saveStep(W('L3', 2, 'save', 0, true), 'L02-list');
  measureAt(W('L3', 2, 'showing'), 'L3', (m) => rowsAre(m, ['Asha', 'Rohan', 'Meera']));
  // A1: the log, save, the console, clear
  type(W('A1', 0, 'console'), 'console.log', opInsertAfter('  ])', ['', "  console.log('GuestList rendered')"]), {until: at('A1', 1)});
  focus(at('A1', 1) + 4, 'focus the log', "console.log('GuestList rendered')");
  saveStep(W('A1', 2, 'save', 0, true), 'L03-log');
  clearConsole(W('A1', 2, 'clear'));
  // A2: ⏸ (the composition's pointer waits on Reload)
  focus(at('A2', 0) + 6, 'focus the log', "console.log('GuestList rendered')");
  // A3: reload → two logs
  reload(W('A3', 0, 'reload', 0, true));
  measureAt(W('A3', 0, 'reload', 0, true) + 45, 'A3', (m) => logsAre(m, 'GuestList rendered', 2));
  unfocus(at('A3', 1) + 10);
  // A4: main.tsx, StrictMode
  openFileStep(W('A4', 0, 'another'), 'main.tsx');
  focus(W('A4', 0, 'StrictMode'), 'focus StrictMode', '<StrictMode>', 2);
  if (SHOTS) add({cue: W('A4', 0, 'StrictMode') + 2, label: 'shot main', kind: 'measure', est: 3, run: () => shots('A4-main')});
  unfocus(at('A4', 2));
  // A5: the text state and the Add box; save, reload, type N
  openFileStep(at('A5', 0) + 4, 'App.tsx');
  type(W('A5', 0, 'state', 1), 'text state', opInsertAfter('  ])', ["  const [text, setText] = useState('')"]), {until: W('A5', 0, 'then')});
  type(W('A5', 0, 'input', 1), 'the Add box', opInsertAfter('<h1>Guest list</h1>', ['      <div className="add">', '        <input', '          placeholder="Add a guest"', '          value={text}',
    '          onChange={(e) => setText(e.target.value)}', '        />', '      </div>']), {mode: 'fast', until: at('A5', 1)});
  saveStep(W('A5', 1, 'save', 0, true), 'L04-input');
  reload(W('A5', 1, 'reload', 0, true));
  measureAt(W('A5', 1, 'reload', 0, true) + 40, 'A5a', (m) => logsAre(m, 'GuestList rendered', 2));
  clickAt(W('A5', 1, 'type'), 'click the Add box', ADD);
  typeApp(W('A5', 1, 'N'), 'type N', 'N');
  measureAt(W('A5', 1, 'N') + 20, 'A5b', (m) => logsAre(m, 'GuestList rendered', 4));
  // A6: production build in the terminal (first the log that counts the calls)
  focus(W('A6', 0, 'extra'), 'focus the log', "console.log('GuestList rendered')");
  unfocus(W('A6', 1, 'First'));
  termStep(W('A6', 1, 'stop') - 14, 'open the terminal', () => termToggle(), 24);
  termStep(W('A6', 1, 'stop', 0, true), 'Ctrl+C', () => ed.p.keyboard.press('Control+C'), 10);
  termType(W('A6', 1, 'run', 0), 'npm run build', 'npm run build', 150); // + the build itself (about 3 s)
  termType(W('A6', 1, 'run', 2), 'npm run preview', 'npm run preview', 75);
  goto(W('A6', 1, 'browser'), 'open the preview', P.preview);
  if (SHOTS) add({cue: W('A6', 1, 'browser') + 2, label: 'shot terminal', kind: 'measure', est: 3, run: () => shots('A6-term')});
  measureAt(W('A6', 2, 'console'), 'A6a', (m) => logsAre(m, 'GuestList rendered', 1));
  clickAt(W('A6', 2, 'type'), 'click the Add box', ADD);
  typeApp(W('A6', 2, 'N'), 'type N', 'N');
  measureAt(W('A6', 2, 'N') + 20, 'A6b', (m) => logsAre(m, 'GuestList rendered', 2));
  termStep(W('A6', 3, 'stop', 0, true), 'Ctrl+C', () => ed.p.keyboard.press('Control+C'), 10);
  termType(W('A6', 3, 'run'), 'npm run dev', 'npm run dev');
  goto(W('A6', 3, 'again', 0, true) + 6, 'back to the dev server', P.vite);
  measureAt(W('A6', 3, 'again', 0, true) + 40, 'A6c', (m) => logsAre(m, 'GuestList rendered', 2));
});

seg('SB1', at('B1', 0) - 45, end('B3') + 15, () => {
  termStep(at('B1', 0) + 10, 'hide the terminal', () => termToggle(), 20); // was under the A7 card, cut 2027-01-01
  // B1: the component we will change (GuestCard), then delete the log, the outside counter, the badge row
  focus(W('B1', 1, 'write'), 'focus GuestCard', 'function GuestCard', 2);
  unfocus(at('B1', 2) - 16);
  type(W('B1', 2, 'delete'), 'delete the log', opDeleteLines("console.log('GuestList rendered')", 2), {until: W('B1', 2, 'variable')});
  type(W('B1', 2, 'outside'), 'let badgeCount', opInsertAfter('function GuestCard', ['let badgeCount = 0', ''], 0, -1), {mode: 'quick', until: W('B1', 2, 'Inside')});
  type(W('B1', 2, 'Inside'), 'badgeCount + 1', opInsertAfter('function GuestCard', ['  badgeCount = badgeCount + 1']), {mode: 'fast', until: W('B1', 2, 'shows') - 15});
  type(W('B1', 2, 'shows'), 'the badge row', opReplace('  return <li>{name}</li>', '<li>{name}</li>', '(\n    <li>\n      Badge {badgeCount} · {name}\n    </li>\n  )'), {until: at('B1', 3)});
  saveStep(W('B1', 4, 'save', 0, true), 'L05-badge');
  // B2: ⏸
  focus(at('B2', 0) + 6, 'focus badgeCount + 1', 'badgeCount = badgeCount + 1');
  // B3: reload → 2, 4, 6
  reload(W('B3', 0, 'reload', 0, true));
  measureAt(W('B3', 0, 'reload', 0, true) + 45, 'B3', (m) => badgesAre(m, [2, 4, 6]));
  focus(at('B3', 2) + 4, 'focus badgeCount + 1', 'badgeCount = badgeCount + 1');
  unfocus(end('B3') - 6);
});

seg('SB5', at('B5', 0) - 15, end('B8') + 15, () => {
  // B5: remove StrictMode (TS checks on for main.tsx, so the unused import shows), save, reload → 1, 2, 3
  diag(at('B5', 0) + 4, 'show TS marks', true);
  openFileStep(at('B5', 1) - 64, 'main.tsx');
  type(W('B5', 1, 'delete'), 'remove StrictMode', opReplaceRange('<StrictMode>', '<StrictMode>', 3, '<App />,'), {until: W('B5', 1, 'editor')});
  edMarkAt(W('B5', 1, 'unused'), 'B5', 'import { StrictMode }');
  saveStep(W('B5', 1, 'save', 0, true), 'L06-no-strict');
  reload(W('B5', 1, 'reload', 0, true));
  measureAt(W('B5', 1, 'reload', 0, true) + 45, 'B5', (m) => badgesAre(m, [1, 2, 3]));
  // B6: ⏸ on the Add box; B7: type N → 4, 5, 6
  hoverAt(W('B6', 0, 'type'), 'wait on the Add box', ADD);
  clickAt(W('B7', 0, 'type'), 'click the Add box', ADD);
  typeApp(W('B7', 0, 'N'), 'type N', 'N');
  measureAt(W('B7', 0, 'N') + 20, 'B7', (m) => badgesAre(m, [4, 5, 6]));
  focus(W('B7', 3, 'Without'), 'focus App without StrictMode', '<App />,');
  type(at('B7', 4), 'StrictMode back', opWrapStrict(), {mode: 'fast', until: W('B7', 4, 'save')});
  saveStep(W('B7', 4, 'save', 0, true) + 2, 'L07-strict', 'save (on "save")');
  diag(W('B7', 4, 'file', 0, true) + 40, 'hide TS marks', false);
  // B8: the rules (side panel); the ❌ line in GuestCard
  openFileStep(at('B8', 0) + 4, 'App.tsx');
  focus(W('B8', 1, 'broke'), 'focus badgeCount + 1', 'badgeCount = badgeCount + 1');
  edMarkAt(W('B8', 1, 'broke') + 30, 'B8', 'badgeCount = badgeCount + 1');
  unfocus(end('B8') - 6);
});

seg('SC', at('C1', 0) - 15, at('C3', 1) + 15, () => {
  // C1: the card only shows its prop; the parent counts with a local variable
  focus(W('C1', 1, 'count', 0), 'focus badgeCount + 1', 'badgeCount = badgeCount + 1');
  focus(W('C1', 1, 'pass'), 'focus the GuestCard line', '<GuestCard key=');
  unfocus(at('C1', 2) - 20);
  type(at('C1', 2), 'delete badgeCount', opBoth(opDeleteLines('let badgeCount = 0', 2), opDeleteLines('badgeCount = badgeCount + 1', 1), 150), {until: W('C1', 2, 'In')});
  type(W('C1', 2, 'In'), 'badge prop', opBoth(opInsertAfter('function GuestCard', ['type CardProps = { name: string; badge: number }', ''], 0, -1),
    opReplace('function GuestCard', '{ name }: { name: string }', '{ name, badge }: CardProps')), {mode: 'quick', until: W('C1', 2, 'The', 1)});
  type(W('C1', 2, 'it', 1), '{badge} in the row', opReplace('Badge {badgeCount}', '{badgeCount}', '{badge}'), {until: at('C1', 3)});
  type(W('C1', 3, 'local'), 'let badge = 0', opInsertAfter('const [text, setText]', ['', '  let badge = 0']), {until: W('C1', 3, 'Inside')});
  type(W('C1', 3, 'Inside'), 'badge + 1 in the map', opInsertAfter('{guests.map', ['          badge = badge + 1']), {until: W('C1', 3, 'pass')});
  type(W('C1', 3, 'pass'), 'badge={badge}', opSplitCard(), {mode: 'fast', until: W('C1', 3, 'so')});
  type(W('C1', 3, 'so'), 'braces + return', opMapBraces(), {mode: 'fast', until: end('C1')});
  // C2: save, reload → 1, 2, 3; type N → still 1, 2, 3
  saveStep(W('C2', 0, 'save', 0, true), 'L08-local');
  reload(W('C2', 0, 'reload', 0, true));
  measureAt(W('C2', 0, 'reload', 0, true) + 45, 'C2a', (m) => badgesAre(m, [1, 2, 3]));
  clickAt(W('C2', 1, 'type'), 'click the Add box', ADD);
  typeApp(W('C2', 1, 'N'), 'type N', 'N');
  measureAt(W('C2', 1, 'N') + 20, 'C2b', (m) => badgesAre(m, [1, 2, 3]));
  // C3 (first beat; the diagram follows): local mutation
  focus(at('C3', 0) + 4, 'focus let badge', 'let badge = 0');
  focus(W('C3', 0, 'adds'), 'focus badge + 1', 'badge = badge + 1');
});

seg('SC4', at('C4', 0) - 15, end('C4') + 15, () => {
  focus(at('C4', 0) + 6, 'focus GuestCard', 'function GuestCard', 6);
  unfocus(end('C4') - 6);
});

seg('SD', at('D1', 0) - 15, end('D7') + 15, () => {
  focus(at('D1', 0) + 6, 'focus GuestList', 'function GuestList()');
  unfocus(at('D2', 0));
  // D2: the button, handleAdd with the push updater, setGuests
  type(W('D2', 0, 'button'), 'Add guest button', opInsertAfter('        />', ['        <button onClick={handleAdd}>Add guest</button>']), {until: at('D2', 1)});
  type(W('D2', 1, 'top'), 'handleAdd + log', opInsertAfter('const [text, setText]', ['', '  function handleAdd() {', "    console.log('handleAdd ran')"]), {until: W('D2', 1, 'creates')});
  type(W('D2', 1, 'creates'), 'newGuest + name', opInsertAfter("console.log('handleAdd ran')", ['    const newGuest = {', '      name: text,', '    }']), {until: W('D2', 1, 'I', 1)});
  type(W('D2', 1, 'I', 1), 'id', opInsertAfter('const newGuest = {', ['      id: crypto.randomUUID(),']), {until: W('D2', 1, 'generates')});
  focus(W('D2', 1, 'generates'), 'focus randomUUID', 'crypto.randomUUID()');
  type(W('D2', 2, 'call'), 'setGuests((g) => {', opInsertAfter('      name: text,', ['    setGuests((g) => {'], 0, 1), {until: W('D2', 2, 'pushes')});
  type(W('D2', 2, 'pushes'), 'push + return copy', opInsertAfter('setGuests((g) => {', ['      g.push(newGuest)', '      return [...g]', '    })']), {until: W('D2', 2, 'copy', 1)});
  focus(W('D2', 2, 'copy', 1), 'focus push', 'g.push(newGuest)', 1);
  type(W('D2', 2, 'clears'), 'setText', opInsertAfter('    })', ["    setText('')", '  }']), {until: at('D2', 3)});
  type(W('D2', 3, 'add'), ', setGuests', opInsertAt('const [guests] = useState', 'const [guests', ', setGuests'), {until: end('D2')});
  // D3: save, reload, clear, type Neha; ⏸ on Add guest
  saveStep(W('D3', 0, 'save', 0, true), 'L09-push');
  reload(W('D3', 0, 'reload', 0, true));
  clearConsole(W('D3', 0, 'clear'));
  clickAt(W('D3', 0, 'type'), 'click the Add box', ADD);
  typeApp(W('D3', 0, 'Neha'), 'type Neha', 'Neha');
  focus(at('D3', 1) + 4, 'focus push', 'g.push(newGuest)');
  hoverAt(W('D3', 1, 'click'), 'wait on Add guest', ADDBTN);
  // D4: click → two Nehas (4, 5), one handleAdd log, the duplicate-key error
  clickAt(W('D4', 0, 'Add'), 'click Add guest', ADDBTN);
  measureAt(W('D4', 0, 'Add') + 24, 'D4', (m) => checkAll([badgesAre(m, [1, 2, 3, 4, 5]), rowsAre(m, ['Asha', 'Rohan', 'Meera', 'Neha', 'Neha']), logsAre(m, 'handleAdd ran', 1, /two children with the same key/i), hasError(m, /two children with the same key/i)]));
  // D5: event handler vs updater
  focus(W('D5', 1, 'event'), 'focus handleAdd', 'function handleAdd()');
  focus(W('D5', 1, 'clicks'), 'focus onClick', '<button onClick={handleAdd}>');
  focus(W('D5', 2, 'updater'), 'focus the updater', 'setGuests((g) => {', 3);
  focus(at('D5', 3) + 4, 'focus push', 'g.push(newGuest)');
  unfocus(at('D5', 4) + 4);
  // D6: the pure updater; delete the log; save, reload, Neha, click → one Neha (4), no error
  type(W('D6', 0, 'create'), '[...g, newGuest]', opReplaceRange('setGuests((g) => {', '{', 4, '[...g, newGuest])'), {until: W('D6', 0, 'delete')});
  type(W('D6', 0, 'delete'), 'delete the log', opDeleteLines("console.log('handleAdd ran')", 1), {until: at('D6', 1)});
  saveStep(W('D6', 1, 'save', 0, true), 'L10-end');
  reload(W('D6', 1, 'reload', 0, true));
  clickAt(W('D6', 1, 'reload', 0, true) + 40, 'click the Add box', ADD, 0, 0, 30);
  typeApp(W('D6', 1, 'type'), 'type Neha', 'Neha', 12);
  clickAt(W('D6', 1, 'click'), 'click Add guest', ADDBTN, 0, 0, 30);
  measureAt(W('D6', 1, 'click') + 24, 'D6', (m) => checkAll([badgesAre(m, [1, 2, 3, 4]), rowsAre(m, ['Asha', 'Rohan', 'Meera', 'Neha']), noError(m)]));
  focus(at('D6', 2) + 4, 'focus the updater', 'setGuests((g) => [...g, newGuest])');
  unfocus(at('D7', 0) + 4);
});

// ---------------------------------------------------------------- checks on the plan (no browser)
if (files['App.tsx'] !== step('L10-end') || files['main.tsx'] !== step('L10-end', 'main.tsx')) problems.push('the edits do not end at L10-end');
for (const n of fs.readdirSync(LIVE).filter((f) => /^L\d/.test(f))) for (const f of ['App.tsx', 'main.tsx']) for (const [i, l] of step(n, f).split('\n').entries()) if (l.length > WRAP_COLS) problems.push(`${n}/${f} line ${i + 1} is ${l.length} chars: wraps in the split editor`);
for (let i = 1; i < STEPS.length; i++) if (STEPS[i].seg === STEPS[i - 1].seg && STEPS[i].cue < STEPS[i - 1].cue) problems.push(`ORDER ${STEPS[i].label} (${STEPS[i].cue}) before ${STEPS[i - 1].label} (${STEPS[i - 1].cue})`);
for (const s of STEPS) { const g = SEGS[s.seg]; if (s.cue - (s.lead ?? 0) < g.a || s.cue > g.b) problems.push(`RANGE ${s.label} at ${s.cue} outside ${s.seg} ${g.a}–${g.b}`); }

// typing speeds and times
STEPS.forEach((s, i) => {
  if (s.kind !== 'type') return;
  const next = STEPS.slice(i + 1).find((x) => x.kind !== 'label' && x.kind !== 'measure' && x.kind !== 'setting');
  const until = s.until ?? (next && next.seg === s.seg ? next.cue - (next.lead ?? 0) : s.cue + 90);
  const [lo, hi] = SPEED[s.mode];
  const avail = (until - s.cue) / FPS - 0.8 - s.op.size.lines * 0.34 - 0.4;
  s.cps = Math.max(lo, Math.min(hi, avail > 0 ? s.op.size.chars / avail : hi));
  const cal = CALDATA[s.label];
  const calSec = cal && typeof cal === 'object' && Math.abs(cal.cps - s.cps) < 0.06 ? cal.sec : null;
  if (cal && calSec == null) notes.push(`typing-cal: ${s.label} was measured at another speed; using the model`);
  s.est = Math.round((calSec ?? typeSec(s.op.size, s.cps)) * FPS);
  s.run = E(() => s.op.run(ed.p, s.cps, rngOf(s.label)));
});

// ---------------------------------------------------------------- quiet points: ONLY sentence ends and beat ends
// (a gap never splits a sentence). With the real voice each point moves to the middle of the real silence there.
const SIL = [];
if (!T.provisional) {
  const wav = `${root}/video/public/lessons/${ID}/voice.wav`;
  const st = fs.statSync(wav);
  const cache = path.join(dir, `silences-${st.size}-${Math.round(st.mtimeMs)}.json`);
  let sil;
  if (fs.existsSync(cache)) sil = JSON.parse(fs.readFileSync(cache, 'utf8'));
  else {
    const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', wav, '-af', 'silencedetect=n=-40dB:d=0.12', '-f', 'null', '-'], {encoding: 'utf8', maxBuffer: 1 << 26}).stderr;
    sil = [];
    const re = /silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g;
    let m;
    while ((m = re.exec(r))) sil.push([Number(m[1]), Number(m[2])]);
    fs.writeFileSync(cache, JSON.stringify(sil));
  }
  for (const x of sil) SIL.push(x);
  log(`${sil.length} silences in the voice`);
}
const MAX_SIL = 75; // a typing gap + the natural silence there stays <= 2.5 s
const silAt = (a, b) => SIL.find(([x, y]) => x * FPS <= b + 2 && y * FPS >= a - 2);
const natural = (p) => { const t = p / FPS; const x = SIL.find(([a, b]) => a <= t && t <= b); return x ? Math.round((x[1] - x[0]) * FPS) : 0; };
const sentencePts = [];
const badPts = [];
{
  const sj = [path.join(TDIR, 'script.json'), `${root}/lessons/${ID}/script.json`].find((f) => fs.existsSync(f));
  for (const sc of JSON.parse(fs.readFileSync(sj, 'utf8')).scenes) sc.beats.forEach((txt, b) => {
    const re = /[A-Za-z0-9']+/g; const toks = []; let m;
    while ((m = re.exec(txt))) toks.push({w: m[0], i: m.index + m[0].length});
    const key = `${sc.id}:${b}`;
    const wt = T.wt[key];
    toks.forEach((t, k) => {
      if (k + 1 >= toks.length || !/^["”]?[.?!]/.test(txt.slice(t.i).trimStart())) return;
      if (wt) {
        const a = wt[k][1], z = wt[k + 1][0];
        const s = silAt(a, z);
        if (s) sentencePts.push(Math.round(((s[0] + s[1]) / 2) * FPS)); else badPts.push(`${key} after "${t.w}"`);
      } else {
        const nw = toks[k + 1].w; const nth = toks.slice(0, k + 1).filter((x) => x.w.toLowerCase() === nw.toLowerCase()).length;
        try { sentencePts.push(W(sc.id, b, nw, nth) - 5); } catch {}
      }
    });
  });
}
const beatPts = quietPoints(T.timing, {}).map((p) => {
  if (T.provisional) return p;
  const s = silAt(p - 10, p + 3);
  return s ? Math.round(((s[0] + s[1]) / 2) * FPS) : p;
});
if (badPts.length) notes.push(`${badPts.length} sentence ends with no silence found (not used for gaps): ${badPts.slice(0, 8).join(', ')}`);
const wordEnds = Object.values(T.wt).flat().map((w) => w[1]);
// ---------------------------------------------------------------- the silent gaps
// the interview questions (Q0–Q7) were cut on 2027-01-01 (owner: teach the concept only); their gaps apply only if the scenes exist
const HAS = (id) => T.timing.scenes.some((s) => s.id === id);
const FIXED = [
  // the pause beats: about 2 s more thinking time
  ...PAUSE_BEATS.map(([sid, , next]) => ({at: at(next, 0) - 1, dur: 60, why: `pause beat ${sid}`})),
  // thinking time after each question: about 2.5 s of silence in all
  ...[1, 2, 3, 4, 5, 6, 7].filter((n) => HAS(`Q${n}`)).map((n) => { const p0 = at(`Q${n}`, 1) - 6; const s = T.provisional ? null : silAt(p0 - 12, p0 + 4); const p = s ? Math.round(((s[0] + s[1]) / 2) * FPS) : p0;
    return {at: p, dur: Math.max(45, MAX_SIL - natural(p)), why: `Q${n}: time to answer`}; }),
  // a long natural silence between one answer and the next question: cut it down to about 1.5 s (a negative gap = a cut
  // from the middle of that silence; no word is ever inside it)
  ...[2, 3, 4, 5, 6, 7].filter((n) => HAS(`Q${n}`)).flatMap((n) => {
    if (T.provisional) return [];
    const a = at(`Q${n}`, 0);
    const s = silAt(a - 20, a - 3);
    if (!s) return [];
    const len = Math.round((s[1] - s[0]) * FPS);
    if (len <= 60) return [];
    const cut = len - 45;
    return [{at: Math.round(s[0] * FPS + (len - cut) / 2), dur: -cut, why: `Q${n - 1} → Q${n}: trim a ${(len / FPS).toFixed(1)} s silence`}];
  }),
];
const plan = planGaps(STEPS.filter((s) => !['label', 'measure', 'setting'].includes(s.kind)), {fixed: FIXED, quiet: [...sentencePts, ...beatPts], wordEnds, maxGap: MAX_SIL, margin: 12,
  cap: (p) => Math.max(0, MAX_SIL - natural(p))});
const GAPS = plan.gaps;
const shift = makeShift(GAPS);
const VSEGS = Object.fromEntries(Object.entries(SEGS).map(([n, s]) => [n, {a: shift(s.a), b: shift(s.b), dur: shift(s.b) - shift(s.a), voiceA: s.a, voiceB: s.b}]));
const typingGaps = GAPS.filter((g) => !/pause beat|time to answer/.test(g.why));
log(`${STEPS.length} steps; gaps: ${GAPS.length} (${typingGaps.length} for the screen, ${(typingGaps.reduce((a, g) => a + g.dur, 0) / FPS).toFixed(1)} s), all ${(GAPS.reduce((a, g) => a + g.dur, 0) / FPS).toFixed(1)} s; voice ${(T.total / FPS / 60).toFixed(2)} min → video ${(shift(T.total) / FPS / 60).toFixed(2)} min${T.provisional ? ' (ESTIMATED timing)' : ''}`);
for (const g of typingGaps) log(`  gap ${(g.dur / FPS).toFixed(2)} s at voice ${g.at} (${(g.at / FPS).toFixed(1)} s, natural ${(natural(g.at) / FPS).toFixed(2)} s): ${g.why}`);
for (const w of plan.warn) problems.push(`GAP ${w.text}`);
for (const g of typingGaps) { const tot = g.dur + natural(g.at); if (tot > MAX_SIL + 3) problems.push(`SILENCE ${(tot / FPS).toFixed(2)} s at ${g.at} (${(shift(g.at) / FPS).toFixed(1)} s video): ${g.why}`); }
fs.writeFileSync(path.join(TDIR, 'gaps.json'), JSON.stringify({note: 'silent gaps put into the voice (voice frames); written by video/recorder/rec-E04I.mjs', provisional: T.provisional, voiceTotal: T.total, gaps: GAPS}, null, 1));

// on-screen labels for the silent typing (video frames), the reloads, the devtools, the address bar
const LABELS = STEPS.filter((s) => s.show).map((s) => ({from: shift(s.cue), to: shift(s.cue) + s.est + 24, text: s.show}));
const manifestBase = {fps: FPS, dsf: DSF, sizes: {ED, APP, DT}, provisional: T.provisional, segs: {}, marks: {}, edMarks: {}, problems: [], labels: LABELS,
  reloads: RELOADS.map((r) => shift(r)), devtoolsOpen: shift(W('A1', 2, 'console')), gapsTotal: GAPS.reduce((a, g) => a + g.dur, 0),
  urls: URLS.map((u) => ({from: shift(u.cue) + 4, text: u.port === P.preview ? 'localhost:4173' : 'localhost:5173'})),
  clicks: STEPS.filter((s) => s.kind === 'click' || s.kind === 'appType' || s.kind === 'hover').map((s) => ({at: shift(s.cue), label: s.label}))};

for (const n of notes) log(`NOTE ${n}`);
if (problems.length) { for (const p of problems) log(`PROBLEM ${p}`); }
if (DRY) {
  const byseg = {};
  for (const s of STEPS) (byseg[s.seg] ??= []).push(s);
  for (const [n, ss] of Object.entries(byseg)) {
    log(`== ${n}: video ${VSEGS[n].a}–${VSEGS[n].b} (${(VSEGS[n].dur / FPS).toFixed(1)} s)`);
    for (const s of ss) log(`   ${String(shift(s.cue) - s.lead).padStart(6)} +${String(s.est).padStart(4)}  ${s.label}${s.kind === 'type' ? `  [${s.mode} ${s.cps.toFixed(1)} cps, ${s.op.size.chars} ch]` : ''}`);
  }
  const m = {...manifestBase, segs: Object.fromEntries(Object.entries(VSEGS).map(([n, s]) => [n, {...s, clips: {}}]))};
  if (flag('--write-rec')) fs.writeFileSync(`${root}/video/src/lessons/${ID}/rec.json`, JSON.stringify(m, null, 1));
  log(`dry run done; problems: ${problems.length}`);
  process.exit(problems.length ? 1 : 0);
}

// ======================================================================= the real editor, browser and terminal
const RUN = only ? only.split(',') : Object.keys(SEGS);
const recPath = `${root}/video/src/lessons/${ID}/rec.json`;
const manifest = {...manifestBase};
if (only && fs.existsSync(recPath)) { const old = JSON.parse(fs.readFileSync(recPath, 'utf8')); manifest.segs = old.segs ?? {}; manifest.marks = old.marks ?? {}; manifest.edMarks = old.edMarks ?? {}; }
const firstStep = {SA: 'L01-start', SB1: 'L04-input', SB5: 'L05-badge', SC: 'L07-strict', SC4: 'L08-local', SD: 'L08-local'};
for (const n of RUN) if (!SEGS[n]) throw new Error(`no segment ${n}`);
for (const p of [P.vite, P.preview, P.cs, P.chrome]) if (await portUp(p)) throw new Error(`port ${p} is busy`);
freshWorkspace({src: `${root}/lessons/${ID}/steps/start`, ws});
fs.writeFileSync(`${ws}/src/App.tsx`, step(firstStep[RUN[0]]));
fs.writeFileSync(`${ws}/src/main.tsx`, step('L01-start', 'main.tsx'));
// the ports (never on screen): strict, so "npm run dev" / "npm run preview" always use them
fs.writeFileSync(`${ws}/vite.config.ts`, fs.readFileSync(`${ws}/vite.config.ts`, 'utf8').replace(/plugins: \[react\(\)\],?/, (m) => `${m.endsWith(',') ? m : m + ','}\n  server: { port: ${P.vite}, strictPort: true },\n  preview: { port: ${P.preview}, strictPort: true },`));
if (!fs.readFileSync(`${ws}/vite.config.ts`, 'utf8').includes(`port: ${P.vite}`)) throw new Error('vite.config.ts: could not set the ports');
execFileSync('npm', ['install', '--offline', '--no-audit', '--no-fund', '--loglevel=error'], {cwd: ws, stdio: 'ignore'});
SETTINGS['terminal.integrated.profiles.osx'].clean.env.PS1 = 'guest-list $ ';
SETTINGS['files.trimTrailingWhitespace'] = true; // a blank line typed with Enter keeps no indent spaces in the saved file
SETTINGS['terminal.integrated.fontSize'] = 17;
SETTINGS['typescript.validate.enable'] = true;
const HIDE_DIAG = '.monaco-editor .squiggly-error, .monaco-editor .squiggly-warning, .monaco-editor .squiggly-info, .monaco-editor .squiggly-hint{display:none !important} .monaco-editor .squiggly-inline-unnecessary{opacity:1 !important} .statusbar-item[id="status.problems"]{visibility:hidden !important}';
async function showDiagnostics(on) {
  await ed.p.evaluate(({on, css}) => {
    let st = document.getElementById('__hide_diag');
    if (!st) { st = document.createElement('style'); st.id = '__hide_diag'; document.head.appendChild(st); }
    st.textContent = on ? '' : css;
  }, {on, css: HIDE_DIAG});
  log(`TS marks ${on ? 'shown' : 'hidden'}`);
}
const cs = await startCodeServer({dir, ws, port: P.cs, log});
const {browser, debugPort} = await launch({debugPort: P.chrome, dsf: DSF});

function checkFiles(want) {
  for (const f of ['App.tsx', 'main.tsx']) {
    const got = fs.readFileSync(`${ws}/src/${f}`, 'utf8');
    const exp = step(want, f);
    if (got !== exp) {
      const a = got.split('\n'), b = exp.split('\n');
      const k = Math.max(0, b.findIndex((l, j) => a[j] !== l));
      const msg = `save: ${f} is not steps-live/${want} (line ${k + 1}: got ${JSON.stringify(a[k])}, want ${JSON.stringify(b[k])})`;
      manifest.problems.push(msg);
      log(`PROBLEM ${msg}`);
      fs.writeFileSync(path.join(dir, `got-${want}-${f}`), got);
    }
  }
  log(`saved: checked against steps-live/${want}`);
}
async function setFiles(want) {
  let changed = false;
  for (const f of ['App.tsx', 'main.tsx']) {
    const p = `${ws}/src/${f}`;
    const w = f === 'main.tsx' ? step('L01-start', 'main.tsx') : step(want);
    if (fs.readFileSync(p, 'utf8') !== w) { fs.writeFileSync(p, w); changed = true; }
  }
  if (changed) await sleep(1500);
}
async function quickOpen(p, name) {
  await p.keyboard.press('Meta+P'); await sleep(FAST ? 400 : 500);
  await p.keyboard.type(name, {delay: FAST ? 0 : 60}); await sleep(FAST ? 500 : 650);
  await p.keyboard.press('Enter'); await sleep(FAST ? 600 : 500);
}
async function clickTab(p, name) {
  const tab = p.locator('.tabs-container .tab', {hasText: name}).first();
  const b = await tab.boundingBox();
  if (!b) { await quickOpen(p, name); return; }
  await V.click(p, b.x + b.width / 2, b.y + b.height / 2);
  await sleep(300);
}
async function termToggle() { await ed.p.keyboard.press('Control+Backquote'); await sleep(FAST ? 700 : 400); }
const panelVisible = () => ed.p.locator('.part.panel').first().isVisible().catch(() => false);

{
  const ctx = await browser.newContext({viewport: {width: ED.vw, height: ED.vh}, deviceScaleFactor: DSF});
  await ctx.addInitScript(CURSOR_SCRIPT);
  ed.p = await ctx.newPage();
  await ed.p.goto(`http://127.0.0.1:${P.cs}/?folder=${encodeURIComponent(ws)}`, {waitUntil: 'domcontentloaded'});
  await ed.p.waitForSelector('.explorer-folders-view', {timeout: 40000});
  await sleep(3500);
  await showDiagnostics(false);
  await quickOpen(ed.p, 'App.tsx');
  await sleep(700);
  if (await ed.p.locator('.part.sidebar').first().isVisible().catch(() => false)) { await ed.p.keyboard.press('Meta+B'); await sleep(600); }
  // the dev server runs in VS Code's own terminal, so A6 can stop it there like the viewer does
  if (!(await panelVisible())) await termToggle();
  await sleep(2500);
  await ed.p.keyboard.type('clear'); await ed.p.keyboard.press('Enter'); await sleep(400);
  await ed.p.keyboard.type('npm run dev'); await ed.p.keyboard.press('Enter');
  for (let i = 0; i < 80 && !(await portUp(P.vite)); i++) await sleep(250);
  if (!(await portUp(P.vite))) throw new Error('the dev server did not start in the terminal');
  await sleep(1500);
  // the panel height: about 40% of the editor, so the build output fits under the code
  const panel = await ed.p.locator('.part.panel').first().boundingBox();
  if (panel) { await ed.p.mouse.move(panel.x + 300, panel.y + 1); await ed.p.mouse.down(); await ed.p.mouse.move(panel.x + 300, ED.vh * 0.5, {steps: 8}); await ed.p.mouse.up(); await sleep(400); }
  await termToggle();
  if (await panelVisible()) await termToggle();
  await V.glideTo(ed.p, 640, 600, 100);
  await V.hideCursor(ed.p);
}
{
  const actx = await browser.newContext({viewport: {width: APP.vw, height: APP.vh}, deviceScaleFactor: DSF});
  await actx.addInitScript(CURSOR_SCRIPT);
  app.p = await actx.newPage();
  await app.p.goto(`http://localhost:${P.vite}/`);
  await sleep(1200);
  const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
  const t = list.find((x) => x.url.startsWith(`http://localhost:${P.vite}`));
  const dctx = await browser.newContext({viewport: {width: DT.vw, height: DT.vh}, deviceScaleFactor: DSF});
  await dctx.addInitScript(() => {
    for (const [k, v] of [['uiTheme', '"dark"'], ['ui-theme', '"dark"'], ['screencastEnabled', 'false'], ['screencast-enabled', 'false'],
      ['panel-selected-tab', '"console"'], ['panel-selectedTab', '"console"']]) localStorage.setItem(k, v);
  });
  await dctx.addInitScript(CURSOR_SCRIPT);
  app.dp = await dctx.newPage();
  await app.dp.goto(`http://127.0.0.1:${debugPort}/devtools/inspector.html?ws=127.0.0.1:${debugPort}/devtools/page/${t.id}&panel=console`);
  await sleep(3000);
  // a console font a phone can read
  await app.dp.addStyleTag({content: ':root{--monospace-font-family:Menlo,monospace !important;--source-code-font-family:Menlo,monospace !important;--source-code-font-size:17px !important;--monospace-font-size:17px !important}'});
  await app.dp.addStyleTag({content: '.console-message-anchor{display:none !important}'});
  // headless DevTools paints its toolbar and the Filter field in the "focused window" blue: grey, as on a Mac
  await app.dp.addStyleTag({content: ':root{--app-color-toolbar-background:rgb(41 42 45) !important;--sys-color-omnibox-container:rgb(53 54 58) !important} .toolbar-input::before{background-color:rgb(53 54 58) !important}'});
  await app.dp.evaluate(() => document.activeElement?.blur());
  await app.dp.evaluate(() => {
    const hide = () => {
      const walk = (r) => {
        for (const e of r.querySelectorAll('devtools-issue-counter, .console-main-toolbar > .toolbar-text.dimmed')) e.style.setProperty('display', 'none', 'important');
        // the React DevTools download tip is not part of the lesson (the voice says the extension is not installed)
        for (const e of r.querySelectorAll('.console-message-wrapper')) if (e.textContent.includes('React DevTools')) e.style.setProperty('display', 'none', 'important');
        for (const e of r.querySelectorAll('*')) if (e.shadowRoot) walk(e.shadowRoot);
      };
      walk(document);
    };
    hide();
    setInterval(hide, 100);
  });
  await app.p.reload();
  await sleep(1500);
  await app.p.mouse.move(470, 260);
  await hideAll(null);
}
const scale = (r) => r && {x: r.x * DSF, y: r.y * DSF, w: r.w * DSF, h: r.h * DSF};
async function consoleRows() {
  return app.dp.evaluate(() => [...document.querySelectorAll('.console-message-wrapper')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => {
    const r = e.getBoundingClientRect();
    return {x: r.x, y: r.y, w: r.width, h: r.height, text: e.innerText.replace(/\s+/g, ' ').slice(0, 160), error: /console-error-level/.test(e.className), repeat: Number(e.querySelector('.console-message-repeat-count, dt-small-bubble')?.textContent || 1)};
  }));
}
async function measure(name, check) {
  const pg = await app.p.evaluate(() => {
    const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return {x: r.x, y: r.y, w: r.width, h: r.height}; };
    return {
      rows: [...document.querySelectorAll('li')].map((e) => ({...box(e), text: e.textContent.trim()})),
      add: box(document.querySelector('.add input')), addBtn: box(document.querySelector('.add button')),
      addValue: document.querySelector('.add input')?.value, url: location.host,
    };
  });
  const m = {rows: pg.rows.map((r) => ({...scale(r), text: r.text})), add: scale(pg.add), addBtn: scale(pg.addBtn), addValue: pg.addValue, url: pg.url};
  m.console = (await consoleRows()).map((r) => ({...scale(r), text: r.text, error: r.error, repeat: r.repeat}));
  manifest.marks[name] = m;
  log(`mark ${name}: ${m.url} rows=${JSON.stringify(m.rows.map((r) => r.text))} add=${JSON.stringify(m.addValue)} console=${m.console.map((c) => `${c.error ? 'ERR ' : ''}${c.text.slice(0, 44)}${c.repeat > 1 ? ` x${c.repeat}` : ''}`).join(' | ')}`);
  if (SHOTS) await shots(name);
  if (check) { const err = check(m); if (err) { manifest.problems.push(`${name}: ${err}`); log(`PROBLEM ${name}: ${err}`); } else log(`check ${name} ✓`); }
}
// app-behaviour checks: return null when right, else what is wrong
function rowsAre(m, names) { const got = m.rows.map((r) => r.text.replace(/^Badge \d+ · /, '')); return JSON.stringify(got) === JSON.stringify(names) ? null : `rows ${JSON.stringify(got)}, want ${JSON.stringify(names)}`; }
function badgesAre(m, nums) { const got = m.rows.map((r) => Number((r.text.match(/^Badge (\d+)/) || [])[1])); return JSON.stringify(got) === JSON.stringify(nums) ? null : `badges ${JSON.stringify(got)}, want ${JSON.stringify(nums)}`; }
function logsAre(m, text, n, allow = null) { const got = m.console.filter((c) => c.text.includes(text)).reduce((a, c) => a + c.repeat, 0); const other = m.console.filter((c) => !c.text.includes(text) && !(allow && allow.test(c.text))); return got === n && !other.length ? null : `${got} "${text}" logs (want ${n})${other.length ? `, other lines: ${other.map((c) => c.text.slice(0, 40)).join(' | ')}` : ''}`; }
function hasError(m, re) { return m.console.some((c) => c.error && re.test(c.text)) ? null : `no error ${re}`; }
function noError(m) { return m.console.length ? `console not empty: ${m.console.map((c) => c.text.slice(0, 40)).join(' | ')}` : null; }
function checkAll(list) { const e = list.filter(Boolean); return e.length ? e.join('; ') : null; }
async function shots(name) {
  const d = path.join(dir, 'shots');
  fs.mkdirSync(d, {recursive: true});
  for (const [k, p] of [['editor', ed.p], ['app', app.p], ['devtools', app.dp]]) await p.screenshot({path: path.join(d, `${name}-${k}.png`)}).catch(() => {});
}
async function edMark(name, n) {
  if (SHOTS) await shots(`ed-${name}`);
  const v = await V.visibleLines(ed.p);
  const e = await V.charPoint(ed.p, n, 'end');
  if (!v[n] || !e) { manifest.problems.push(`editor mark ${name}: line ${n} not visible`); return; }
  manifest.edMarks[name] = {line: n, top: v[n].top * DSF, bottom: v[n].bottom * DSF, endX: e.x * DSF};
  log(`editor mark ${name}: line ${n} at y ${(v[n].top * DSF).toFixed(0)}, end x ${(e.x * DSF).toFixed(0)}`);
}
async function appBox(sel, nth = 0) {
  const b = await app.p.locator(sel).nth(nth).boundingBox();
  if (!b) throw new Error(`no ${sel} #${nth}`);
  return b;
}
async function appClick(sel, nth = 0, dx = 0) { const b = await appBox(sel, nth); await V.click(app.p, b.x + b.width / 2 + dx, b.y + b.height / 2); }
async function appHover(sel, nth = 0) { const b = await appBox(sel, nth); await V.glideTo(app.p, b.x + b.width / 2, b.y + b.height / 2, 450); }
async function consoleClear() {
  const b = await app.dp.locator('[aria-label="Clear console"]').first().boundingBox();
  if (!b) { await app.dp.keyboard.press('Meta+K'); return; }
  await V.click(app.dp, b.x + b.width / 2, b.y + b.height / 2);
  await sleep(300);
  await app.dp.mouse.move(DT.vw * 0.7, DT.vh * 0.75);
  await V.hideCursor(app.dp);
}
async function prepare(name) {
  // only for a segment recorded on its own: the code and the page as they are at its start
  log(`prepare ${name}`);
  if (await panelVisible()) await termToggle();
  await setFiles(firstStep[name]);
  await quickOpen(ed.p, 'main.tsx');
  await quickOpen(ed.p, 'App.tsx');
  OPENED.add('main.tsx');
  if (!(await portUp(P.vite))) throw new Error('the dev server is not running');
  if (!app.p.url().includes(`:${P.vite}`)) await app.p.goto(`http://localhost:${P.vite}/`);
  await app.p.reload();
  await sleep(1500);
  if (name === 'SC4') { await appClick(ADD); await V.type(app.p, 'N', 30); }
  await app.p.mouse.move(470, 260);
  await hideAll(null);
  await V.deselect(ed.p);
  await V.scrollTo(ed.p, 1);
}

// ---------------------------------------------------------------- record one segment
const calOut = {};
async function record(name) {
  const s = VSEGS[name];
  const steps = STEPS.filter((x) => x.seg === name && x.kind !== 'label');
  log(`== ${name}: video ${s.a}–${s.b} (${(s.dur / FPS).toFixed(1)} s)`);
  if (FAST || CAL) {
    for (const st of steps) {
      if (CAL && st.kind === 'setting') { await st.run(); continue; }
      const a = Date.now();
      try { await st.run(); } catch (e) { manifest.problems.push(`${name}: ${st.label}: ${e.message}`); log(`PROBLEM ${st.label}: ${e.message}`); }
      if (st.kind === 'type') { calOut[st.label] = {sec: (Date.now() - a) / 1000, cps: +st.cps.toFixed(2)}; log(`${st.label}: ${calOut[st.label].sec.toFixed(2)} s (plan ${(st.est / FPS).toFixed(2)} s)`); }
      if (CAL && st.kind === 'term') await sleep(2500);
      await sleep(FAST ? 250 : 500);
    }
    return;
  }
  const casts = [new Screencast(ed.p, `${name}-editor`, out, {w: ED.w, h: ED.h}), new Screencast(app.p, `${name}-app`, out, {w: APP.w, h: APP.h}), new Screencast(app.dp, `${name}-devtools`, out, {w: DT.w, h: DT.h})];
  for (const c of casts) await c.start();
  for (const c of casts) await c.poke().catch(() => {});
  const T0 = Date.now() + 300;
  const typed = {};
  const list = steps.map((st) => [(shift(st.cue) - st.lead - s.a) / FPS, async () => {
    const a = Date.now();
    try { await Promise.race([st.run(), new Promise((_, rej) => setTimeout(() => rej(new Error('timed out after 20 s')), 20000))]); } catch (e) { manifest.problems.push(`${name}: ${st.label}: ${e.message}`); log(`PROBLEM ${st.label}: ${e.message}`); }
    if (st.kind === 'type') typed[st.label] = {plan: st.est / FPS, real: (Date.now() - a) / 1000};
  }, st.label]).sort((x, y) => x[0] - y[0]);
  list.push([s.dur / FPS + 0.4, async () => {}, 'end']);
  const late = [];
  await runTimeline(T0, list, (m) => { if (m.includes('late')) late.push(m); log(m); });
  for (const c of casts) await c.poke().catch(() => {});
  await sleep(300);
  for (const c of casts) await c.stop();
  const clips = {};
  for (const c of casts) {
    const kind = c.name.split('-')[1];
    const file = `${ID}-${name}-${kind}.mp4`;
    const r = c.encode(path.join(out, file), {from: T0 / 1000 - c.t0, to: T0 / 1000 - c.t0 + s.dur / FPS});
    clips[kind] = file;
    log(`${file}: ${r.dur.toFixed(1)} s, ${r.frames} source frames`);
    fs.rmSync(c.dir, {recursive: true, force: true});
  }
  manifest.segs[name] = {...s, clips, late, typed};
}

let prev = null;
const order = Object.keys(SEGS);
try {
  for (const n of RUN) {
    if (prev === null ? n !== 'SA' : order.indexOf(n) !== order.indexOf(prev) + 1) await prepare(n);
    await record(n);
    prev = n;
  }
} finally {
  // stop what this run started: the dev/preview server in the terminal (Ctrl+C), the browser, code-server
  try { if (!(await panelVisible())) await termToggle(); await ed.p.keyboard.press('Control+C'); await sleep(600); } catch {}
  await browser.close().catch(() => {});
  cs.kill();
  for (const pat of [`${dir}/udd`, `${ws}/node_modules`]) { try { execFileSync('pkill', ['-f', pat]); } catch {} }
}
if (CAL) { fs.writeFileSync(CALFILE, JSON.stringify({...CALDATA, ...calOut}, null, 1)); log(`wrote ${CALFILE}`); }
if (FAST || CAL) { log(`done (${FAST ? 'fast' : 'calibrate'}); problems: ${manifest.problems.length ? manifest.problems.join(' / ') : 'none'}`); process.exit(manifest.problems.length ? 1 : 0); }
const pub = `${root}/video/public/lessons/${ID}-rec`;
fs.mkdirSync(pub, {recursive: true});
for (const f of fs.readdirSync(out)) if (f.endsWith('.mp4') && RUN.some((n) => f.startsWith(`${ID}-${n}-`))) fs.copyFileSync(path.join(out, f), path.join(pub, f));
fs.writeFileSync(recPath, JSON.stringify(manifest, null, 1));
log(`done: ${RUN.join(',')}; problems: ${manifest.problems.length ? manifest.problems.join(' / ') : 'none'}`);
