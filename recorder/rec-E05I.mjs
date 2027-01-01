// E05I "Why does my useEffect run in a loop? Dependencies, stale closures and cleanup", LIVE-CODING version (owner
// 2027-01-01, script locked). Built on rec-E04I.mjs: the code is typed on screen in real VS Code (code-server) in step with
// the voice; the app runs in real Chrome with real Chrome DevTools (console). The dev server runs hidden (never on screen);
// VS Code's own terminal is used only in B5 (npm run lint). Headless, never on the owner's screen. One real device scale
// (launch({dsf})) for every surface of the split view.
//
// Usage: node rec-E05I.mjs <repoRoot> <scratchDir> [SEG,SEG,...] [--dry | --fast | --calibrate] [--timing DIR] [--test]
//   --dry        no browser: builds every step, checks every cue word, checks that the code at each save equals its
//                steps-live file byte for byte (App.tsx and main.tsx), plans the silent gaps (sync.mjs), writes DIR/gaps.json.
//                --write-rec also writes an empty rec.json (segments, labels, no clips) so the composition can be previewed.
//   --fast       real editor + browser + terminal, no waiting, no recording: every save is compared with its steps-live
//                files on disk, and every app result (request logs, rows, timer lines, commits, the lint line) is checked.
//   --calibrate  real typing speed, no recording: writes <scratchDir>/typing-cal.json (real time of each typing step).
//   --timing DIR timing.json / words.json / wordtimes.json from DIR (default video/src/lessons/E05I).
//   --test       the test ports (code-server 18499, Chrome 9399, Vite 5199): a real recording is never touched.
// Frames: cues are VOICE frames; the recording runs in VIDEO frames = shift(voice frame) (the voice + the silent gaps).
// Writes clips to <scratchDir>/out → video/public/lessons/E05I-rec/, and video/src/lessons/E05I/rec.json (with the
// time of every console line and every list change, in video frames: the A4 request counter, the S1 hook clip and the
// C3 freeze use them).
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync, spawn, spawnSync} from 'node:child_process';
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
const ID = 'E05I';
const FPS = 30;
const TDIR = ti >= 0 ? args[ti + 1] : `${root}/video/src/lessons/${ID}`;
const PORTS = TEST ? {cs: 18499, chrome: 9399, vite: 5199} : {cs: 18443, chrome: 9333, vite: 5173};
const out = path.join(dir, 'out');
fs.mkdirSync(out, {recursive: true});
const ws = path.join(dir, 'ws', 'product-search');
const LIVE = `${root}/lessons/${ID}/steps-live`;
const PAUSE_BEATS = [['A3', 1, 'A4'], ['B2', 1, 'B3'], ['C2', 1, 'C3'], ['D3', 1, 'D4']];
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
// needle: a substring of the line; '=text' = the whole line is exactly `text` (indent included); 'LAST' = the last line
const findLine = (needle, nth = 0) => {
  if (needle === 'LAST') { const ls = lines(); let n = ls.length; while (n > 1 && !ls[n - 1].trim()) n--; return n; }
  const ls = lines();
  const hit = needle.startsWith('=') ? (l) => l === needle.slice(1) : (l) => l.includes(needle);
  let k = -1;
  for (let i = 0; i < ls.length; i++) if (hit(ls[i]) && ++k === nth) return i + 1;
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
      // the block is typed line by line into the empty lines (Enter would carry the indent; here each line gets its own)
      for (let i = 0; i < block.length; i++) {
        if (block[i]) await typeLines(p, [block[i]], 0, cps, rng, true);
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
function opDeleteLines(needle, count, nth = 0, offset = 0) {
  const n = findLine(needle, nth) + offset;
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
      if (!quick) await sleep(cps >= 1000 ? 60 : 170 + rng() * 120);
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
    if (quick || cps >= 1000) { if (text) await p.keyboard.type(text); if (!quick) await sleep(90); continue; }
    for (const ch of text) { await p.keyboard.type(ch); await sleep((1000 / cps) * (0.6 + rng() * 0.8) + (ch === ' ' ? 20 : 0)); }
  }
}
const typeSec = (size, cps) => (cps >= 1000 ? 0.8 + size.chars * 0.006 + size.lines * 0.3 : 0.8 + size.chars * (1 / cps + 0.006) + size.spaces * 0.02 + size.lines * 0.34);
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
const SPEED = {talk: [11, 17], fast: [16, 24], quick: [18, 32], snap: [40, 60], silent: [22, 30], burst: [1000, 1000]};
// quick: long data blocks the voice only names; burst: each line appears at once (key events with no delay), 0.15 s per line
// (only the eight PRODUCTS rows: the script says the voice does not read them)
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
const termMarkAt = (cue, name) => add({cue, label: `terminal mark ${name}`, kind: 'measure', est: 3, run: () => termMark(name)});
const SEARCH = 'input[placeholder="Search products"]';
const CHECK = 'input[type="checkbox"]';
const clickAt = (cue, label, sel, nth = 0, dx = 0, tol = 15) => add({cue, lead: 15, tol, label, kind: 'click', est: 22, run: A(() => appClick(sel, nth, dx))});
const hoverAt = (cue, label, sel, nth = 0) => add({cue, lead: 12, tol: 15, label, kind: 'hover', est: 16, run: A(() => appHover(sel, nth))});
// typing in the app: `gapMs` = a fixed time between the keys (C3/C6: "la" about 150 ms apart), else a human rhythm at cps
const typeApp = (cue, label, text, cps = 8, gapMs = null, tol = 18) => add({cue, tol, label, kind: 'appType', est: Math.round(((gapMs ? (text.length * gapMs) / 1000 : text.length / cps) + 0.3) * FPS),
  run: A(async () => {
    if (gapMs) { for (const ch of text) { await app.p.keyboard.type(ch); await sleep(gapMs); } return; }
    await V.type(app.p, text, FAST ? 60 : cps);
  })});
const clearConsole = (cue, label = 'clear console') => add({cue, lead: 14, tol: 15, label, kind: 'click', est: 22, run: D(() => consoleClear())});
// the terminal (VS Code's own panel under the editor): only B5 uses it
const termStep = (cue, label, fn, est = 20) => add({cue, label, kind: 'term', est, tol: 20, run: E(fn)});
const termType = (cue, label, cmd, est = null) => add({cue, label, kind: 'term', est: est ?? Math.round((cmd.length / 12 + 0.6) * FPS), tol: 20,
  run: E(async () => { await V.type(ed.p, cmd, FAST ? 60 : 12); await sleep(150); await ed.p.keyboard.press('Enter'); })});

// ======================================================================= the video, scene by scene (voice cues)
const SEGS = {};
const seg = (name, a, b, fn) => { SEG = name; SEGS[name] = {a, b}; fn(); SEG = null; };
const PRODUCTS = [
  "  { id: 'p1', name: 'USB cable', inStock: true },",
  "  { id: 'p2', name: 'Laptop', inStock: true },",
  "  { id: 'p3', name: 'Laptop stand', inStock: false },",
  "  { id: 'p4', name: 'Desk lamp', inStock: true },",
  "  { id: 'p5', name: 'Keyboard', inStock: true },",
  "  { id: 'p6', name: 'Lamp', inStock: false },",
  "  { id: 'p7', name: 'Mouse', inStock: true },",
  "  { id: 'p8', name: 'Wall charger', inStock: false },",
];
const FIRST5 = ['USB cable', 'Laptop', 'Laptop stand', 'Desk lamp', 'Keyboard'];
const LAMP = ['Desk lamp', 'Lamp'];
const LA = ['Laptop', 'Laptop stand', 'Desk lamp', 'Lamp'];
const L_ONLY = ['USB cable', 'Laptop', 'Laptop stand', 'Desk lamp', 'Lamp'];
const IN_STOCK5 = ['USB cable', 'Laptop', 'Desk lamp', 'Keyboard'];
const req = (n, q = '') => `Request ${n}: "${q}"`;
const cln = (q = '') => `Cleanup: "${q}"`;

seg('SA', at('L1', 0) - 15, end('A7') + 15, () => {
  // L1: the starter (L01-start): App shows ProductSearch, ProductSearch shows a heading
  focus(W('L1', 0, 'shows'), 'App', 'export default function App', 2);
  focus(W('L1', 0, 'heading'), 'the heading', '<h1>');
  unfocus(W('L1', 0, 'build'));
  // L2: the Product type; the two states (and the useState import); the input and the list; save
  type(W('L2', 0, 'define'), 'type Product', opInsertTop(['type Product = {', '  id: string', '  name: string', '  inStock: boolean', '}', '']), {until: at('L2', 1)});
  type(W('L2', 1, 'Inside'), 'import useState', opInsertTop([`import { useState } from 'react'`, '']), {mode: 'snap', show: 'import useState', until: W('L2', 1, 'query')});
  type(W('L2', 1, 'for'), 'query state', opInsertAfter('function ProductSearch() {', ["  const [query, setQuery] = useState('')"]), {mode: 'fast', until: W('L2', 1, 'Then')});
  type(W('L2', 1, 'results'), 'results state', opInsertAfter('const [query, setQuery]', ['  const [results] = useState<Product[]>([])', '']), {until: at('L2', 2)});
  type(W('L2', 2, 'input'), 'the search box', opInsertAfter('<h1>Product search</h1>', ['      <div className="search">', '        <input', '          placeholder="Search products"', '          value={query}',
    '          onChange={(e) => setQuery(e.target.value)}', '        />', '      </div>']), {mode: 'fast', until: W('L2', 2, 'Under')});
  type(W('L2', 2, 'map'), 'the ul + map', opInsertAfter('=      </div>', ['      <ul>', '        {results.map((p) => (', '          <li key={p.id}>{p.name}</li>', '        ))}', '      </ul>']), {until: at('L2', 3)});
  saveStep(W('L2', 3, 'save', 0, true), 'L02-ui');
  measureAt(W('L2', 3, 'list'), 'L2', (m) => checkAll([rowsAre(m, []), reqsAre(m, [])]));
  // A1: the fake server at the top of the file (no save)
  type(W('A1', 1, 'First'), 'PRODUCTS', opInsertAfter('  inStock: boolean', ['', 'const PRODUCTS: Product[] = [', ...PRODUCTS, ']'], 0, 1), {mode: 'burst', until: W('A1', 1, 'Then')});
  type(W('A1', 1, 'fetch'), 'function fetchProducts', opInsertAfter('=]', ['', 'function fetchProducts(options: Options) {', '}']), {mode: 'fast', until: W('A1', 1, 'options')});
  type(W('A1', 1, 'object'), 'type Options', opInsertAfter('=]', ['', 'type Options = { query: string; limit: number }']), {until: W('A1', 1, 'limit', 1)});
  type(W('A1', 2, 'Inside'), 'requestCount', opBoth(opInsertAfter('=type Options = { query: string; limit: number }', ['', 'let requestCount = 0']),
    opInsertAfter('function fetchProducts', ['  requestCount = requestCount + 1'])), {mode: 'snap', until: W('A1', 2, 'Then')});
  type(W('A1', 2, 'print'), 'console.log', opInsertAfter('requestCount = requestCount + 1', ['  const q = options.query.toLowerCase()', '  console.log(`Request ${requestCount}: "${q}"`)']), {mode: 'quick', until: W('A1', 2, "That's")});
  focus(W('A1', 2, 'count', 1), 'focus console.log', 'console.log(`Request');
  type(W('A1', 2, 'Next'), 'filter + slice', opInsertAfter('console.log(`Request', ['  const found = PRODUCTS.filter((p) =>', '    p.name.toLowerCase().includes(q),', '  )', '  const result = found.slice(0, options.limit)']), {mode: 'snap', until: W('A1', 2, 'Last')});
  type(W('A1', 2, 'Last'), 'the promise', opInsertAfter('found.slice(0, options.limit)', ['  return new Promise<Product[]>((resolve) => {', '    setTimeout(() => resolve(result), 300)', '  })']), {mode: 'fast', until: W('A1', 2, 'like')});
  focus(W('A1', 2, 'like'), 'focus setTimeout', 'setTimeout(() => resolve(result), 300)', 0, 0, 30);
  unfocus(end('A1') - 4);
  // A2: the effect, with no dependency array (no save)
  type(W('A2', 0, 'inside'), 'import useEffect', opInsertAt("import { useState } from 'react'", '{ ', 'useEffect, '), {mode: 'quick', until: at('A2', 1)});
  type(W('A2', 1, 'function', 0), 'useEffect(() => {', opInsertAfter('const [results] = useState', ['  useEffect(() => {', '  })', ''], 0, 1), {until: W('A2', 1, 'When')});
  type(W('A2', 1, 'Inside'), 'fetchProducts call', opInsertAfter('=  useEffect(() => {', ['    fetchProducts({ query, limit: 5 })']), {until: W('A2', 1, 'When', 1)});
  type(W('A2', 1, 'data'), '.then + setResults', opBoth(opInsertAt('fetchProducts({ query, limit: 5 })', 'limit: 5 })', '.then((data) => {'),
    opInsertAfter('fetchProducts({ query, limit: 5 })', ['      setResults(data)', '    })'])), {until: W('A2', 1, 'We', 0)});
  type(W('A2', 1, 'add'), ', setResults', opInsertAt('const [results] = useState', 'const [results', ', setResults'), {until: at('A2', 2)});
  focus(W('A2', 2, 'give'), 'focus the closing })', '=  })', 0, 1);
  // A3: DevTools opens (composition), ⏸ on the effect
  unfocus(at('A3', 0) + 4);
  focus(at('A3', 1) + 6, 'focus the effect', '=  useEffect(() => {', 4);
  // A4: save (hot update, no reload) → the requests never stop
  saveStep(W('A4', 0, 'save', 0, true), 'L03-loop');
  unfocus(W('A4', 0, 'save', 0, true) + 20);
  measureAt(W('A4', 1, 'request', 2), 'A4a', (m) => checkAll([reqsAtLeast(m, 3), rowsAre(m, FIRST5)]));
  measureAt(W('A4', 1, 'thirty'), 'A4b', (m) => checkAll([reqsAtLeast(m, 30), rowsAre(m, FIRST5), noErrorLines(m)]));
  // A5: the LOOP diagram (the console keeps growing in a corner): nothing to do
  // A6: , [query]; save + reload → Request 1, Request 2, then nothing; the channel line (composition)
  type(W('A6', 0, 'add'), ', [query]', opInsertAt('=  })', '}', ', [query]', 1), {until: at('A6', 1)});
  focus(at('A6', 1) + 4, 'focus [query]', '}, [query])');
  unfocus(at('A6', 2) + 4);
  saveStep(W('A6', 3, 'save', 0, true), 'L04-deps');
  reload(W('A6', 3, 'reload', 0, true));
  measureAt(W('A6', 3, 'gone'), 'A6', (m) => reqsAre(m, [req(1), req(2)]));
  // A7: main.tsx, StrictMode; back to App.tsx; type lamp → Requests 3–6, Desk lamp + Lamp
  openFileStep(W('A7', 0, 'main'), 'main.tsx');
  focus(W('A7', 0, 'StrictMode'), 'focus StrictMode', '<StrictMode>', 2);
  unfocus(W('A7', 0, 'production'));
  openFileStep(at('A7', 1) - 20, 'App.tsx');
  clickAt(W('A7', 1, 'type'), 'click the search box', SEARCH);
  typeApp(W('A7', 1, 'lamp'), 'type lamp', 'lamp');
  measureAt(W('A7', 1, 'Desk'), 'A7', (m) => checkAll([reqsAre(m, [req(1), req(2), req(3, 'l'), req(4, 'la'), req(5, 'lam'), req(6, 'lamp')]), rowsAre(m, LAMP)]));
});

seg('SA8', at('A8', 0) - 15, end('A11') + 15, () => {
  // A8: options in the component body, [options]; save + reload
  type(W('A8', 1, 'create'), 'const options', opInsertAfter('const [results, setResults]', ['', '  const options = { query, limit: 5 }']), {until: W('A8', 1, 'Then')});
  type(W('A8', 1, 'passes'), 'fetchProducts(options)', opReplace('fetchProducts({ query, limit: 5 })', '{ query, limit: 5 }', 'options'), {until: at('A8', 2)});
  type(W('A8', 2, 'change'), '[options]', opReplace('}, [query])', 'query', 'options'), {until: W('A8', 2, 'We')});
  saveStep(W('A8', 3, 'save', 0, true), 'L05-options');
  reload(W('A8', 3, 'reload', 0, true));
  // A9: the loop is back
  measureAt(W('A9', 0, 'stop'), 'A9', (m) => reqsAtLeast(m, 5));
  focus(W('A9', 0, 'changed'), 'focus [options]', '}, [options])');
  // A10: the OBJECT-IS diagram
  unfocus(at('A10', 0) + 10);
  // A11: options moves into the effect, [query]; save + reload → two requests
  type(W('A11', 0, 'move'), 'move options inside', opBoth(opDeleteLines('  const options = { query', 2), opInsertAfter('=  useEffect(() => {', ['    const options = { query, limit: 5 }'])), {until: W('A11', 0, 'Now')});
  type(W('A11', 0, 'change'), '[query]', opReplace('}, [options])', 'options', 'query'), {until: W('A11', 0, 'Query')});
  saveStep(W('A11', 1, 'save', 0, true), 'L06-inside');
  reload(W('A11', 1, 'reload', 0, true));
  measureAt(W('A11', 1, 'loop'), 'A11', (m) => reqsAre(m, [req(1), req(2)]));
});

seg('SB1', at('B1', 0) - 15, end('B3') + 15, () => {
  // B1: an empty array; save + reload → two requests
  focus(at('B1', 0) + 6, 'focus [query]', '}, [query])');
  type(W('B1', 1, 'delete'), 'delete query', opReplace('}, [query])', 'query', ''), {until: W('B1', 1, 'An')});
  saveStep(W('B1', 2, 'save', 0, true), 'L07-empty');
  reload(W('B1', 2, 'reload', 0, true));
  measureAt(W('B1', 2, 'loop'), 'B1', (m) => reqsAre(m, [req(1), req(2)]));
  // B2: ⏸ the pointer waits in the search box
  hoverAt(W('B2', 0, 'type'), 'wait in the search box', SEARCH);
  focus(at('B2', 1) + 4, 'focus []', '}, [])');
  // B3: type lamp → no new request, the list stays
  clickAt(W('B3', 0, 'type'), 'click the search box', SEARCH);
  typeApp(W('B3', 0, 'lamp'), 'type lamp', 'lamp');
  measureAt(W('B3', 1, 'requests'), 'B3', (m) => checkAll([reqsAre(m, [req(1), req(2)]), rowsAre(m, FIRST5), valueIs(m, 'lamp'), noErrorLines(m)]));
  unfocus(end('B3') - 6);
});

seg('SB5', at('B5', 0) - 15, end('B7') + 15, () => {
  // B5: the terminal, npm run lint → the exhaustive-deps warning
  termStep(W('B5', 0, 'open') - 10, 'open the terminal', () => termToggle(), 24);
  termType(W('B5', 0, 'run'), 'npm run lint', 'npm run lint', 75);
  termMarkAt(W('B5', 1, 'warning'), 'B5');
  // B6: [query] again; save, reload, lamp → Requests 3–6
  termStep(at('B6', 0) - 10, 'hide the terminal', () => termToggle(), 20);
  type(W('B6', 0, 'add'), 'query back', opInsertAt('}, [])', '[', 'query'), {until: W('B6', 0, 'save')});
  saveStep(W('B6', 0, 'save', 0, true), 'L08-query');
  reload(W('B6', 0, 'reload', 0, true));
  clickAt(W('B6', 0, 'type'), 'click the search box', SEARCH);
  typeApp(W('B6', 0, 'lamp'), 'type lamp', 'lamp');
  measureAt(W('B6', 0, 'Desk'), 'B6', (m) => checkAll([reqsAre(m, [req(1), req(2), req(3, 'l'), req(4, 'la'), req(5, 'lam'), req(6, 'lamp')]), rowsAre(m, LAMP)]));
  // B7: the timer effect with [] (stale closure), then [query], then deleted
  type(W('B7', 0, 'add'), 'second useEffect', opInsertAfter('}, [query])', ['', '  useEffect(() => {', '  })']), {until: W('B7', 0, 'Inside')});
  type(W('B7', 0, 'start', 1), 'setInterval', opInsertAfter('=  useEffect(() => {', ['    const id = setInterval(() => {', '    }, 1000)'], 1), {until: W('B7', 0, 'Every')});
  type(W('B7', 0, 'prints'), 'console.log Timer', opInsertAfter('const id = setInterval', ['      console.log(`Timer: "${query}"`)']), {until: W('B7', 0, 'The', 0)});
  type(W('B7', 0, 'returns'), 'clearInterval', opInsertAfter('=    }, 1000)', ['    return () => clearInterval(id)']), {until: W('B7', 0, 'We')});
  type(W('B7', 0, 'give'), ', []', opInsertAt('=  })', '}', ', []', 1), {until: at('B7', 1)});
  saveStep(W('B7', 1, 'save', 0, true), 'L08b-timer');
  reload(W('B7', 1, 'reload', 0, true));
  clickAt(W('B7', 1, 'type'), 'click the search box', SEARCH);
  typeApp(W('B7', 1, 'lamp'), 'type lamp', 'lamp');
  measureAt(W('B7', 1, 'empty'), 'B7a', (m) => checkAll([rowsAre(m, LAMP), timerIs(m, '', 2), timerIs(m, 'lamp', 0)]));
  // B7 beat 2: the STALE-TIMER diagram (the timer keeps printing underneath)
  type(W('B7', 3, 'put'), 'timer [query]', opInsertAt('}, [])', '[', 'query'), {until: W('B7', 3, 'save')});
  saveStep(W('B7', 3, 'save'), 'L08c-timer-query');
  reload(W('B7', 3, 'reload', 0, true));
  clickAt(W('B7', 3, 'lamp'), 'click the search box', SEARCH, 0, 0, 30);
  typeApp(W('B7', 3, 'again'), 'type lamp', 'lamp', 8, null, 30);
  measureAt(W('B7', 3, 'When'), 'B7b', (m) => checkAll([rowsAre(m, LAMP), timerIs(m, 'lamp', 1)]));
  type(W('B7', 4, 'delete'), 'delete the timer', opDeleteLines('=  useEffect(() => {', 7, 1), {until: W('B7', 4, 'save')});
  saveStep(W('B7', 4, 'file', 0, true), 'L08-query');
});

seg('SC', at('C1', 0) - 15, end('C3') + 15, () => {
  // C1: the slower server for one-letter queries
  type(W('C1', 1, 'add'), 'const delay', opInsertAfter('found.slice(0, options.limit)', ['  const delay = q.length === 1 ? 1000 : 300']), {until: W('C1', 1, 'And')});
  type(W('C1', 1, 'waits'), 'setTimeout delay', opReplace('setTimeout(() => resolve(result), 300)', '300', 'delay'), {until: end('C1')});
  // C2: save, reload → two requests; ⏸ in the search box
  saveStep(W('C2', 0, 'save', 0, true), 'L09-race');
  reload(W('C2', 0, 'reload', 0, true));
  measureAt(W('C2', 0, 'type'), 'C2', (m) => reqsAre(m, [req(1), req(2)]));
  hoverAt(W('C2', 0, 'L', 1), 'wait in the search box', SEARCH);
  focus(at('C2', 1) + 4, 'focus delay', 'const delay');
  // C3: type "la" fast (150 ms apart) → LA results, then the slow "l" answer wins
  clickAt(W('C3', 0, 'type'), 'click the search box', SEARCH);
  typeApp(W('C3', 0, 'L'), 'type la fast', 'la', 8, 150);
  measureAt(W('C3', 1, 'changed'), 'C3', (m) => checkAll([reqsAre(m, [req(1), req(2), req(3, 'l'), req(4, 'la')]), rowsAre(m, L_ONLY), valueIs(m, 'la'), listWent(LA, L_ONLY)]));
  unfocus(end('C3') - 6);
});

seg('SC5', at('C5', 0) - 15, end('C6') + 15, () => {
  // C5: ignore + the cleanup function (+ its console.log)
  focus(at('C5', 1) + 4, 'focus the effect', '=  useEffect(() => {', 7);
  unfocus(at('C5', 2) - 10);
  type(W('C5', 2, 'create'), 'let ignore', opInsertAfter('=  useEffect(() => {', ['    let ignore = false']), {until: W('C5', 2, 'When')});
  type(W('C5', 2, 'call'), 'if (!ignore)', opReplaceLines('=      setResults(data)', 1, ['      if (!ignore) {', '        setResults(data)', '      }']), {mode: 'fast', until: W('C5', 2, 'Then')});
  type(W('C5', 2, 'returns'), 'return cleanup', opInsertAfter('=    })', ['    return () => {', '      ignore = true', '    }']), {until: W('C5', 2, 'Every')});
  focus(W('C5', 2, 'Every'), 'focus return () => {', 'return () => {');
  type(W('C5', 2, 'also'), 'console.log Cleanup', opInsertAfter('return () => {', ['      console.log(`Cleanup: "${query}"`)']), {until: end('C5')});
  // C6: save, reload → Request 1, Cleanup, Request 2; type "la" → cleanup lines, the LA list stays
  saveStep(W('C6', 0, 'save'), 'L10-cleanup');
  reload(W('C6', 0, 'reload', 0, true));
  measureAt(W('C6', 0, 'three'), 'C6a', (m) => reqsAre(m, [req(1), cln(), req(2)]));
  clickAt(W('C6', 1, 'type'), 'click the search box', SEARCH);
  typeApp(W('C6', 1, 'L'), 'type la fast', 'la', 8, 150);
  measureAt(W('C6', 1, 'Every'), 'C6b', (m) => reqsAre(m, [req(1), cln(), req(2), cln(), req(3, 'l'), cln('l'), req(4, 'la')]));
  measureAt(W('C6', 2, 'stay'), 'C6c', (m) => checkAll([rowsAre(m, LA), listNever(L_ONLY)]));
});

seg('SD', at('D1', 0) - 15, at('Z1', 0) + 15, () => {  // to the summary voice: the silent D6 demo plays in the pause + gap before it
  // D1: the inStock state and the checkbox
  type(W('D1', 1, 'add'), 'inStock state', opInsertAfter('const [results, setResults]', ['  const [inStock, setInStock] = useState(false)']), {until: W('D1', 1, 'Then')});
  type(W('D1', 1, 'checkbox', 2), 'the checkbox', opInsertAfter('onChange={(e) => setQuery(e.target.value)}', ['        <label>', '          <input', '            type="checkbox"', '            checked={inStock}',
    '            onChange={(e) =>', '              setInStock(e.target.checked)', '            }', '          />', '          In stock only', '        </label>'], 0, 1), {mode: 'fast', until: end('D1')});
  // D2: the visible state + the filter effect; map over visible; the Update committed effect
  type(W('D2', 0, 'state'), 'visible state', opInsertAfter('}, [query])', ['', '  const [visible, setVisible] = useState<Product[]>([])']), {until: W('D2', 0, 'Then')});
  type(W('D2', 0, 'effect'), 'filter effect', opInsertAfter('const [visible, setVisible]', ['', '  useEffect(() => {', '  }, [results, inStock])']), {until: W('D2', 0, 'When')});
  type(W('D2', 0, 'filters'), 'if / else setVisible', opInsertAfter('=  useEffect(() => {', ['    if (inStock) {', '      setVisible(results.filter((p) => p.inStock))', '    } else {', '      setVisible(results)', '    }'], 1), {mode: 'snap', until: W('D2', 0, 'And', 1)});
  type(W('D2', 0, 'map'), 'visible.map', opReplace('{results.map', 'results', 'visible'), {until: at('D2', 1)});
  type(W('D2', 1, 'add'), 'Update committed effect', opInsertAfter('}, [results, inStock])', ['', '  useEffect(() => {', "    console.log('Update committed')", '  })']), {until: W('D2', 1, 'An')});
  // D3: save, reload, wait for the requests, clear the console; ⏸ on the checkbox
  saveStep(W('D3', 0, 'save', 0, true), 'L11-visible-effect');
  reload(W('D3', 0, 'reload', 0, true));
  clearConsole(W('D3', 0, 'clear'));
  focus(W('D3', 0, 'That'), 'focus the filter effect', '=  useEffect(() => {', 6, 1);
  hoverAt(W('D3', 1, 'click'), 'wait on the checkbox', CHECK);
  // D4: one click → two Update committed
  clickAt(W('D4', 0, 'click'), 'click In stock only', CHECK);
  measureAt(W('D4', 1, 'Laptop'), 'D4', (m) => checkAll([rowsAre(m, IN_STOCK5), commitsAre(m, 2), checkedIs(m, true)]));
  unfocus(at('D4', 2) + 4);
  // D5: the derived value; save, reload, clear, click → one Update committed
  type(W('D5', 1, 'delete'), 'delete visible state + effect', opDeleteLines('const [visible, setVisible]', 10), {until: W('D5', 1, 'Instead')});
  type(W('D5', 1, 'create'), 'const visible', opInsertAfter('}, [query])', ['  const visible = inStock', '    ? results.filter((p) => p.inStock)', '    : results', ''], 0, 1), {until: at('D5', 2)});
  saveStep(W('D5', 2, 'save', 0, true), 'L12-derived');
  reload(W('D5', 2, 'reload', 0, true));
  clearConsole(W('D5', 2, 'clear'));
  clickAt(W('D5', 2, 'click'), 'click In stock only', CHECK);
  measureAt(W('D5', 2, 'same'), 'D5', (m) => checkAll([rowsAre(m, IN_STOCK5), commitsAre(m, 1), checkedIs(m, true)]));
  // D6: delete the two test logs; save; silent: "la" + In stock only → Laptop, Desk lamp
  type(W('D6', 0, 'delete'), 'delete the test logs', opBoth(opDeleteLines('console.log(`Cleanup', 1), opDeleteLines("console.log('Update committed')", 4, 0, -1)), {until: end('D6') - 2});
  // save + the silent check in one step: it plays in the silent gap before the summary (FIXED 'silent demo D6')
  add({cue: end('D6') - 2, label: 'save + silent la + In stock only', kind: 'save', want: (() => { saveStep(0, 'L13-end', 'plan check'); STEPS.pop(); return 'L13-end'; })(), est: 105, tol: 15, show: 'la  +  In stock only',
    run: E(async () => {
      await V.save(ed.p); await sleep(FAST ? 900 : 700); checkFiles('L13-end');
      await D(() => consoleClear())();  // the deleted logs' last lines must not stay on screen (final review)
      await A(async () => { await appClick(SEARCH); await sleep(200); await V.type(app.p, 'la', FAST ? 60 : 8); await sleep(1300); await appClick(CHECK); })();
    })});
  measureAt(at('Z1', 0) - 8, 'D6', (m) => checkAll([rowsAre(m, ['Laptop', 'Desk lamp']), valueIs(m, 'la'), checkedIs(m, true)]));
});

// ---------------------------------------------------------------- checks on the plan (no browser)
if (files['App.tsx'] !== step('L13-end') || files['main.tsx'] !== step('L13-end', 'main.tsx')) problems.push('the edits do not end at L13-end');
for (const n of fs.readdirSync(LIVE).filter((f) => /^L\d/.test(f))) for (const f of ['App.tsx', 'main.tsx']) for (const [i, l] of step(n, f).split('\n').entries()) if (l.length > WRAP_COLS) problems.push(`${n}/${f} line ${i + 1} is ${l.length} chars: wraps in the split editor`);
for (let i = 1; i < STEPS.length; i++) if (STEPS[i].seg === STEPS[i - 1].seg && STEPS[i].cue < STEPS[i - 1].cue) problems.push(`ORDER ${STEPS[i].label} (${STEPS[i].cue}) before ${STEPS[i - 1].label} (${STEPS[i - 1].cue})`);
for (const s of STEPS) { const g = SEGS[s.seg]; if (s.cue - (s.lead ?? 0) < g.a || s.cue > g.b) problems.push(`RANGE ${s.label} at ${s.cue} outside ${s.seg} ${g.a}–${g.b}`); }
// every steps-live save is used, in the order of the lesson
{
  const want = ['L02-ui', 'L03-loop', 'L04-deps', 'L05-options', 'L06-inside', 'L07-empty', 'L08-query', 'L08b-timer', 'L08c-timer-query', 'L08-query', 'L09-race', 'L10-cleanup', 'L11-visible-effect', 'L12-derived', 'L13-end'];
  const got = STEPS.filter((s) => s.kind === 'save').map((s) => s.want);
  if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`saves ${got.join(',')} ≠ ${want.join(',')}`);
}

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
const FIXED = [
  // the pause beats: about 2 s more thinking time
  ...PAUSE_BEATS.map(([sid, , next]) => ({at: at(next, 0) - 1, dur: 60, why: `pause beat ${sid}`})),
  // D6: the silent last check ("la" + In stock only → Laptop, Desk lamp) before the summary diagram covers the screen
  {at: at('Z1', 0) - 1, dur: 195, why: 'silent demo D6'},
];
const plan = planGaps(STEPS.filter((s) => !['label', 'measure', 'setting'].includes(s.kind)), {fixed: FIXED, quiet: [...sentencePts, ...beatPts], wordEnds, maxGap: MAX_SIL, margin: 12,
  cap: (p) => Math.max(0, MAX_SIL - natural(p))});
const GAPS = plan.gaps;
const shift = makeShift(GAPS);
const VSEGS = Object.fromEntries(Object.entries(SEGS).map(([n, s]) => [n, {a: shift(s.a), b: shift(s.b), dur: shift(s.b) - shift(s.a), voiceA: s.a, voiceB: s.b}]));
const isFixed = (g) => /pause beat|silent demo/.test(g.why) && !/→/.test(g.why);
const typingGaps = GAPS.filter((g) => !isFixed(g));
log(`${STEPS.length} steps; gaps: ${GAPS.length} (${typingGaps.length} for the screen, ${(typingGaps.reduce((a, g) => a + g.dur, 0) / FPS).toFixed(1)} s), all ${(GAPS.reduce((a, g) => a + g.dur, 0) / FPS).toFixed(1)} s; voice ${(T.total / FPS / 60).toFixed(2)} min → video ${(shift(T.total) / FPS / 60).toFixed(2)} min${T.provisional ? ' (ESTIMATED timing)' : ''}`);
for (const g of typingGaps) log(`  gap ${(g.dur / FPS).toFixed(2)} s at voice ${g.at} (${(g.at / FPS).toFixed(1)} s, natural ${(natural(g.at) / FPS).toFixed(2)} s): ${g.why}`);
for (const w of plan.warn) problems.push(`GAP ${w.text}`);
for (const g of typingGaps) { const tot = g.dur + natural(g.at); if (tot > MAX_SIL + 3) problems.push(`SILENCE ${(tot / FPS).toFixed(2)} s at ${g.at} (${(shift(g.at) / FPS).toFixed(1)} s video): ${g.why}`); }
fs.writeFileSync(path.join(TDIR, 'gaps.json'), JSON.stringify({note: 'silent gaps put into the voice (voice frames); written by video/recorder/rec-E05I.mjs', provisional: T.provisional, voiceTotal: T.total, gaps: GAPS}, null, 1));

// on-screen labels for the silent typing (video frames), the reloads, the devtools, the terminal
const LABELS = STEPS.filter((s) => s.show).map((s) => ({from: shift(s.cue), to: shift(s.cue) + s.est + 24, text: s.show}));
const saveAt = (want) => shift(STEPS.find((s) => s.kind === 'save' && s.want === want).cue);
const manifestBase = {fps: FPS, dsf: DSF, sizes: {ED, APP, DT}, provisional: T.provisional, segs: {}, marks: {}, edMarks: {}, termMarks: {}, problems: [], labels: LABELS,
  reloads: RELOADS.map((r) => shift(r)), devtoolsOpen: shift(W('A3', 0, 'console')), gapsTotal: GAPS.reduce((a, g) => a + g.dur, 0),
  loopSave: saveAt('L03-loop'), silentDemo: shift(end('D6') - 2),
  clicks: STEPS.filter((s) => s.kind === 'click' || s.kind === 'appType' || s.kind === 'hover').map((s) => ({at: shift(s.cue), label: s.label})),
  events: {logs: [], list: []}};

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
const manifest = {...manifestBase, events: {logs: [], list: []}};
if (only && fs.existsSync(recPath)) {
  const old = JSON.parse(fs.readFileSync(recPath, 'utf8'));
  manifest.segs = old.segs ?? {}; manifest.marks = old.marks ?? {}; manifest.edMarks = old.edMarks ?? {}; manifest.termMarks = old.termMarks ?? {};
  // keep the events of the segments that are not recorded again
  const keep = (e) => !RUN.some((n) => manifest.segs[n] && e.f >= manifest.segs[n].a && e.f < manifest.segs[n].b);
  manifest.events = {logs: (old.events?.logs ?? []).filter(keep), list: (old.events?.list ?? []).filter(keep)};
}
// the code and the page at the start of a segment recorded on its own: [steps-live file, what is typed in the app after a reload]
const firstStep = {SA: ['L01-start', ''], SA8: ['L04-deps', 'lamp'], SB1: ['L06-inside', ''], SB5: ['L07-empty', 'lamp'], SC: ['L08-query', 'lamp'], SC5: ['L09-race', 'la'], SD: ['L10-cleanup', 'la']};
for (const n of RUN) if (!SEGS[n]) throw new Error(`no segment ${n}`);
for (const p of [PORTS.vite, PORTS.cs, PORTS.chrome]) if (await portUp(p)) throw new Error(`port ${p} is busy`);
// the starter: the create-vite react-ts project of E04I (same versions), renamed "product-search", with this lesson's CSS
freshWorkspace({src: `${root}/lessons/E04I/steps/start`, ws});
for (const f of ['package.json', 'package-lock.json', 'index.html']) {
  const p = `${ws}/${f}`;
  if (fs.existsSync(p)) fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replaceAll('guest-list', 'product-search'));
}
fs.copyFileSync(`${LIVE}/index.css`, `${ws}/src/index.css`);
fs.writeFileSync(`${ws}/src/App.tsx`, step(firstStep[RUN[0]][0]));
fs.writeFileSync(`${ws}/src/main.tsx`, step('L01-start', 'main.tsx'));
execFileSync('npm', ['install', '--offline', '--no-audit', '--no-fund', '--loglevel=error'], {cwd: ws, stdio: 'ignore'});
// B5 prints exactly one warning (App.tsx, exhaustive-deps) with the L07 code: check it now, before anything is recorded
{
  fs.writeFileSync(`${ws}/src/App.tsx`, step('L07-empty'));
  const r = spawnSync('npm', ['run', 'lint'], {cwd: ws, encoding: 'utf8'});
  const warn = (r.stdout + r.stderr).split('\n').filter((l) => /warning|error/.test(l));
  if (warn.length !== 1 || !/src\/App\.tsx.*react-hooks\(exhaustive-deps\).*missing dependency: 'query'/.test(warn[0])) throw new Error(`npm run lint on L07 prints: ${warn.join(' | ') || '(nothing)'}`);
  log(`lint on L07: ${warn[0]}`);
  fs.writeFileSync(`${ws}/src/App.tsx`, step(firstStep[RUN[0]][0]));
}
SETTINGS['terminal.integrated.profiles.osx'].clean.env.PS1 = 'product-search $ ';
SETTINGS['files.trimTrailingWhitespace'] = true; // a blank line typed with Enter keeps no indent spaces in the saved file
SETTINGS['terminal.integrated.fontSize'] = 17;
const P = PORTS;
// the dev server: hidden (never on screen), its ports fixed on the command line
const vite = spawn(`${ws}/node_modules/.bin/vite`, ['--port', String(P.vite), '--strictPort'], {cwd: ws, stdio: ['ignore', fs.openSync(path.join(dir, 'vite.log'), 'w'), fs.openSync(path.join(dir, 'vite.log'), 'a')]});
for (let i = 0; i < 80 && !(await portUp(P.vite)); i++) await sleep(250);
if (!(await portUp(P.vite))) throw new Error('the dev server did not start');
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

// events: every console line and every change of the list, with the wall-clock time (turned into video frames per segment)
const rawEvents = {logs: [], list: []};
{
  const ctx = await browser.newContext({viewport: {width: ED.vw, height: ED.vh}, deviceScaleFactor: DSF});
  await ctx.addInitScript(CURSOR_SCRIPT);
  ed.p = await ctx.newPage();
  await ed.p.goto(`http://127.0.0.1:${P.cs}/?folder=${encodeURIComponent(ws)}`, {waitUntil: 'domcontentloaded'});
  await ed.p.waitForSelector('.explorer-folders-view', {timeout: 40000});
  await sleep(3500);
  await quickOpen(ed.p, 'App.tsx');
  await sleep(700);
  if (await ed.p.locator('.part.sidebar').first().isVisible().catch(() => false)) { await ed.p.keyboard.press('Meta+B'); await sleep(600); }
  // the terminal once: an empty prompt, and the panel height (about 40% of the editor) for B5's lint output
  if (!(await panelVisible())) await termToggle();
  await sleep(2500);
  await ed.p.keyboard.type('clear'); await ed.p.keyboard.press('Enter'); await sleep(400);
  const panel = await ed.p.locator('.part.panel').first().boundingBox();
  if (panel) { await ed.p.mouse.move(panel.x + 300, panel.y + 1); await ed.p.mouse.down(); await ed.p.mouse.move(panel.x + 300, ED.vh * 0.55, {steps: 8}); await ed.p.mouse.up(); await sleep(400); }
  await termToggle();
  if (await panelVisible()) await termToggle();
  await V.glideTo(ed.p, 640, 600, 100);
  await V.hideCursor(ed.p);
}
{
  const actx = await browser.newContext({viewport: {width: APP.vw, height: APP.vh}, deviceScaleFactor: DSF});
  await actx.addInitScript(CURSOR_SCRIPT);
  await actx.exposeBinding('__recList', (_src, rows) => rawEvents.list.push({t: Date.now(), rows}));
  await actx.addInitScript(() => {
    let last = null;
    const send = () => { const rows = [...document.querySelectorAll('li')].map((e) => e.textContent.trim()); const k = JSON.stringify(rows); if (k !== last) { last = k; window.__recList?.(rows); } };
    const go = () => { new MutationObserver(send).observe(document.body, {childList: true, subtree: true, characterData: true}); send(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  });
  app.p = await actx.newPage();
  app.p.on('console', (msg) => rawEvents.logs.push({t: Date.now(), text: msg.text(), type: msg.type()}));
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
        // the React DevTools download tip is not part of the lesson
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
    // DevTools folds the same line printed again (same text + same stack, e.g. the B7 Timer lines) into one row with a
    // count bubble; the count is part of innerText ("4  Timer: \"\""), so it is taken out of the text and kept in repeat
    const repeat = Number(e.querySelector('.console-message-repeat-count, dt-small-bubble')?.textContent || 1);
    const text = e.innerText.replace(/\s+/g, ' ').trim().replace(repeat > 1 ? new RegExp(`^${repeat} `) : /^$/, '').slice(0, 160);
    return {x: r.x, y: r.y, w: r.width, h: r.height, text, error: /console-error-level|console-warning-level/.test(e.className), repeat};
  }));
}
async function measure(name, check) {
  const pg = await app.p.evaluate(({SEARCH, CHECK}) => {
    const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return {x: r.x, y: r.y, w: r.width, h: r.height}; };
    return {
      rows: [...document.querySelectorAll('li')].map((e) => ({...box(e), text: e.textContent.trim()})),
      search: box(document.querySelector(SEARCH)), check: box(document.querySelector(CHECK)),
      value: document.querySelector(SEARCH)?.value, checked: document.querySelector(CHECK)?.checked ?? null,
    };
  }, {SEARCH, CHECK});
  const m = {rows: pg.rows.map((r) => ({...scale(r), text: r.text})), search: scale(pg.search), check: scale(pg.check), value: pg.value, checked: pg.checked};
  m.console = (await consoleRows()).map((r) => ({...scale(r), text: r.text, error: r.error, repeat: r.repeat}));
  manifest.marks[name] = m;
  log(`mark ${name}: rows=${JSON.stringify(m.rows.map((r) => r.text))} value=${JSON.stringify(m.value)} console(${m.console.length})=${m.console.slice(-8).map((c) => `${c.error ? 'ERR ' : ''}${c.text.slice(0, 30)}${c.repeat > 1 ? ` x${c.repeat}` : ''}`).join(' | ')}`);
  if (SHOTS) await shots(name);
  if (check) { const err = check(m); if (err) { manifest.problems.push(`${name}: ${err}`); log(`PROBLEM ${name}: ${err}`); } else log(`check ${name} ✓`); }
}
// app-behaviour checks: return null when right, else what is wrong
const lineTexts = (m) => m.console.flatMap((c) => Array(c.repeat).fill(c.text));
function rowsAre(m, names) { const got = m.rows.map((r) => r.text); return JSON.stringify(got) === JSON.stringify(names) ? null : `rows ${JSON.stringify(got)}, want ${JSON.stringify(names)}`; }
function reqsAre(m, want) { const got = lineTexts(m).filter((t) => /^(Request|Cleanup)/.test(t)); return JSON.stringify(got) === JSON.stringify(want) ? null : `console ${JSON.stringify(got.slice(0, 12))}, want ${JSON.stringify(want)}`; }
function reqsAtLeast(m, n) { const got = lineTexts(m).filter((t) => /^Request/.test(t)).length; return got >= n ? null : `${got} request lines (want at least ${n})`; }
function timerIs(m, q, n) { const got = lineTexts(m).filter((t) => t === `Timer: "${q}"`).length; return (n === 0 ? got === 0 : got >= n) ? null : `${got} lines Timer: "${q}" (want ${n === 0 ? 'none' : `at least ${n}`})`; }
function commitsAre(m, n) { const got = lineTexts(m).filter((t) => t === 'Update committed').length; const other = lineTexts(m).filter((t) => t !== 'Update committed'); return got === n && !other.length ? null : `${got} Update committed (want ${n})${other.length ? `, other: ${other.slice(0, 4).join(' | ')}` : ''}`; }
function valueIs(m, v) { return m.value === v ? null : `search box ${JSON.stringify(m.value)}, want ${JSON.stringify(v)}`; }
function checkedIs(m, v) { return m.checked === v ? null : `checkbox ${m.checked}, want ${v}`; }
function noErrorLines(m) { const e = m.console.filter((c) => c.error); return e.length ? `errors/warnings: ${e.map((c) => c.text.slice(0, 40)).join(' | ')}` : null; }
// list changes since the last reload (from the events)
const sinceReload = () => { const r = rawEvents.list.map((e, i) => (e.rows.length === 0 ? i : -1)).filter((i) => i >= 0).pop() ?? 0; return rawEvents.list.slice(r).map((e) => JSON.stringify(e.rows)); };
const listWent = (a, b) => () => { const s = sinceReload(); const i = s.indexOf(JSON.stringify(a)); return i >= 0 && s.indexOf(JSON.stringify(b), i + 1) > i ? null : `the list did not go ${a.join(',')} → ${b.join(',')}`; };
const listNever = (a) => () => (sinceReload().includes(JSON.stringify(a)) ? `the list showed ${a.join(',')}` : null);
function checkAll(list) { const e = list.map((x) => (typeof x === 'function' ? x() : x)).filter(Boolean); return e.length ? e.join('; ') : null; }
async function shots(name) {
  const d = path.join(dir, 'shots');
  fs.mkdirSync(d, {recursive: true});
  for (const [k, p] of [['editor', ed.p], ['app', app.p], ['devtools', app.dp]]) await p.screenshot({path: path.join(d, `${name}-${k}.png`)}).catch(() => {});
}
// B5: where the lint warning and the plugin name are in the terminal (device px inside the editor clip)
async function termMark(name) {
  if (SHOTS) await shots(`term-${name}`);
  const r = await ed.p.evaluate(() => {
    const rows = [...document.querySelectorAll('.part.panel .xterm-rows > div')];
    const box = (e) => { const b = e.getBoundingClientRect(); return {x: b.x, y: b.y, w: b.width, h: b.height}; };
    const i = rows.findIndex((e) => e.textContent.includes('warning'));
    if (i < 0) return null;
    let j = i;
    while (j + 1 < rows.length && rows[j + 1].textContent.trim() && !rows[j].textContent.includes("'query'")) j++;
    const a = box(rows[i]), z = box(rows[j]);
    let plugin = null;
    const walker = document.createTreeWalker(rows[i], NodeFilter.SHOW_TEXT);
    let t;
    while ((t = walker.nextNode())) {
      const k = t.data.indexOf('react-hooks');
      if (k >= 0) { const rg = document.createRange(); rg.setStart(t, k); rg.setEnd(t, k + 'react-hooks'.length); const b = rg.getBoundingClientRect(); plugin = {x: b.x, y: b.y, w: b.width, h: b.height}; break; }
    }
    return {line: {x: a.x, y: a.y, w: Math.max(a.w, z.w), h: z.y + z.h - a.y}, plugin, text: rows.slice(i, j + 1).map((e) => e.textContent).join('')};
  });
  if (!r) { manifest.problems.push(`terminal mark ${name}: no warning line`); log(`PROBLEM terminal mark ${name}: no warning line`); return; }
  manifest.termMarks[name] = {line: scale(r.line), plugin: scale(r.plugin)};
  log(`terminal mark ${name}: ${r.text.slice(0, 120)}`);
  if (!/react-hooks\(exhaustive-deps\).*missing dependency: 'query'/.test(r.text.replace(/\s+/g, ' '))) { manifest.problems.push(`terminal mark ${name}: ${r.text.slice(0, 80)}`); }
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
  const [want, typed] = firstStep[name];
  await setFiles(want);
  await quickOpen(ed.p, 'main.tsx');
  await quickOpen(ed.p, 'App.tsx');
  OPENED.add('main.tsx');
  await app.p.reload();
  await sleep(1500);
  if (typed) { await appClick(SEARCH); for (const ch of typed) { await app.p.keyboard.type(ch); await sleep(150); } await sleep(1500); }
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
      // the results need real time (the 300 ms / 1 s server, the 1 s timer, ten seconds of the loop)
      if (st.kind === 'measure') continue;
      const nx = steps[steps.indexOf(st) + 1];
      await sleep(nx?.kind === 'measure' ? Math.min(12000, Math.max(300, ((nx.cue - st.cue) / FPS) * 1000)) : FAST ? 250 : 500);
    }
    return;
  }
  const casts = [new Screencast(ed.p, `${name}-editor`, out, {w: ED.w, h: ED.h}), new Screencast(app.p, `${name}-app`, out, {w: APP.w, h: APP.h}), new Screencast(app.dp, `${name}-devtools`, out, {w: DT.w, h: DT.h})];
  for (const c of casts) await c.start();
  for (const c of casts) await c.poke().catch(() => {});
  const T0 = Date.now() + 300;
  const typed = {};
  const ev0 = {logs: rawEvents.logs.length, list: rawEvents.list.length};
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
  // the events of this segment, in video frames
  const vf = (t) => Math.round(s.a + ((t - T0) / 1000) * FPS);
  for (const e of rawEvents.logs.slice(ev0.logs)) if (vf(e.t) >= s.a && vf(e.t) < s.b) manifest.events.logs.push({f: vf(e.t), text: e.text, type: e.type});
  for (const e of rawEvents.list.slice(ev0.list)) if (vf(e.t) >= s.a && vf(e.t) < s.b) manifest.events.list.push({f: vf(e.t), rows: e.rows});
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
  // stop what this run started: the browser, code-server, the dev server
  await browser.close().catch(() => {});
  cs.kill();
  vite.kill();
  for (const pat of [`${dir}/udd`, `${ws}/node_modules`]) { try { execFileSync('pkill', ['-f', pat]); } catch {} }
}
manifest.events.logs.sort((a, b) => a.f - b.f);
manifest.events.list.sort((a, b) => a.f - b.f);
if (CAL) { fs.writeFileSync(CALFILE, JSON.stringify({...CALDATA, ...calOut}, null, 1)); log(`wrote ${CALFILE}`); }
if (FAST || CAL) { log(`done (${FAST ? 'fast' : 'calibrate'}); problems: ${manifest.problems.length ? manifest.problems.join(' / ') : 'none'}`); process.exit(manifest.problems.length ? 1 : 0); }
const pub = `${root}/video/public/lessons/${ID}-rec`;
fs.mkdirSync(pub, {recursive: true});
for (const f of fs.readdirSync(out)) if (f.endsWith('.mp4') && RUN.some((n) => f.startsWith(`${ID}-${n}-`))) fs.copyFileSync(path.join(out, f), path.join(pub, f));
fs.writeFileSync(recPath, JSON.stringify(manifest, null, 1));
log(`done: ${RUN.join(',')}; problems: ${manifest.problems.length ? manifest.problems.join(' / ') : 'none'}`);
