// E04I "Why does my component render twice?": records every code and browser part of the video in real VS Code
// (code-server) and real Chrome + Chrome DevTools, headless (never on the owner's screen), timed to the voice words.
// Usage: node rec-E04I.mjs <repoRoot> <scratchDir> [SEG,SEG,...] [--dry]
//   --dry: only builds every segment's timeline from the word cues (checks every cue word), records nothing.
// Writes clips to <scratchDir>/out, then copies them to video/public/lessons/E04I-rec/ and writes
// video/src/lessons/E04I/rec.json (segments, clip files, measured boxes for the outlines, address-bar changes).
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {launch, CURSOR_SCRIPT, Screencast, runTimeline, sleep} from './lib.mjs';
import {loadCues} from './cues.mjs';
import {SETTINGS, startCodeServer, freshWorkspace, portUp} from './session.mjs';
import * as V from './vscode.mjs';

const args = process.argv.slice(2);
const DRY = args.includes('--dry');
const FAST = args.includes('--fast'); // test the edits only: steps in order, no waiting, no recording
const [root, dir, only] = args.filter((a) => !a.startsWith('--'));
const ID = 'E04I';
const out = path.join(dir, 'out');
const ws = path.join(dir, 'ws', 'guest-list');
const STEPS = `${root}/lessons/${ID}/steps`;
// installed packages of the template app, next to the scratch folder (or REC_NODE_MODULES)
const NODE_MODULES = process.env.REC_NODE_MODULES ?? path.join(dir, '..', 'tasklane-nm', 'node_modules');
const PAUSES = ['A2:1', 'B2:1', 'B6:1', 'D3:0'];
const {cue: W, at, end, provisional} = loadCues(root, ID, {pauses: PAUSES});
const FPS = 30;
const t0 = Date.now();
const log = (m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0).padStart(5)}s] ${m}`);
const step = (name, file = 'App.tsx') => fs.readFileSync(`${STEPS}/${name}/src/${file}`, 'utf8');
const lineOf = (text, needle, nth = 0) => {
  const ls = text.split('\n');
  let k = -1;
  for (let i = 0; i < ls.length; i++) if (ls[i].includes(needle) && ++k === nth) return i + 1;
  throw new Error(`no line with ${needle}`);
};
const colOf = (text, line, needle, after = false) => {
  const l = text.split('\n')[line - 1];
  const i = l.indexOf(needle);
  if (i < 0) throw new Error(`no "${needle}" in line ${line}: ${l}`);
  return after ? i + needle.length : i;
};
const indentOf = (text, line) => text.split('\n')[line - 1].match(/^ */)[0].length;

// ---------------------------------------------------------------- sizes (pixels in the 1920x1080 frame)
const ED_FULL = {w: 1860, h: 966, vw: 1240, vh: 644, dsf: 1.5};
const ED_SPLIT = {w: 1110, h: 966, vw: 740, vh: 644, dsf: 1.5};
const APP = {w: 758, h: 512, vw: 532, vh: 359, dsf: 758 / 532};
const DT = {w: 758, h: 340, vw: 541, vh: 243, dsf: 758 / 541};

// ---------------------------------------------------------------- segments (absolute voice frames)
const toSplit = W('T2', 1, 'browser');
const SEGS = {
  T1: {a: at('T1', 0) - 8, b: toSplit + 24, editor: ED_FULL},
  A: {a: toSplit - 24, b: end('A4') + 15, editor: ED_SPLIT, browser: true},
  A5: {a: at('A5', 0) - 15, b: end('A5B') + 15, editor: ED_SPLIT, browser: true},
  B: {a: at('B1', 0) - 15, b: end('B3') + 15, editor: ED_SPLIT, browser: true},
  B5: {a: at('B5', 0) - 15, b: end('B7') + 15, editor: ED_SPLIT, browser: true},
  C: {a: at('C1', 0) - 15, b: end('C3') + 15, editor: ED_SPLIT, browser: true},
  D: {a: at('D1', 0) - 15, b: end('D5') + 15, editor: ED_SPLIT, browser: true},
};
for (const s of Object.values(SEGS)) s.dur = s.b - s.a;
const RUN = only ? only.split(',') : Object.keys(SEGS);

const recPath = `${root}/video/src/lessons/${ID}/rec.json`;
const manifest = fs.existsSync(recPath) && only ? JSON.parse(fs.readFileSync(recPath, 'utf8')) : {segs: {}, marks: {}, problems: [], url: []};
manifest.fps = FPS;
manifest.sizes = {ED_FULL, ED_SPLIT, APP, DT};
manifest.toSplit = toSplit;
manifest.provisional = provisional;
manifest.problems = (manifest.problems ?? []).filter((p) => !RUN.some((s) => p.startsWith(`${s}:`)));
manifest.url = (manifest.url ?? []).filter((u) => !RUN.includes(u.seg));

// ---------------------------------------------------------------- live state (filled when not --dry)
let browser = null, debugPort = 0, cs = null;
let ed = null, ap = null, dp = null;
const ADD = '.add input';
const ADDBTN = '.add button';

// VS Code types like a person: Enter keeps the indent of the line ("keep"), so each new line is moved to its own indent
// with spaces or Backspace (useTabStops off: one Backspace = one space).
async function typeLines(p, lines, cur, cps = 14) {
  for (let i = 0; i < lines.length; i++) {
    const L = lines[i];
    if (i > 0) {
      await p.keyboard.press('Enter');
      await sleep(60);
      if (L === '') continue; // the blank line keeps its auto indent, which VS Code trims; `cur` stays
    }
    const want = L.match(/^ */)[0].length;
    if (i > 0) {
      if (want > cur) await V.type(p, ' '.repeat(want - cur), 40);
      for (let k = 0; k < cur - want; k++) { await p.keyboard.press('Backspace'); await sleep(15); }
      cur = want;
      await V.type(p, L.slice(want), cps);
    } else {
      await V.type(p, L.trimStart(), cps);
    }
  }
  return cur;
}
// New lines before line `n` (caret on its first character): every line, then Enter, so line n moves down with its indent.
// The editor may still be scrolling (smooth scroll after a deletion near the end of the file): wait until the
// line stops moving, then click, so the caret lands on the right line.
async function settleClick(p, n, col) {
  await V.ensureVisible(p, n, n);
  let prev = null;
  for (let i = 0; i < 12; i++) {
    const c = await V.charPoint(p, n, col);
    if (c && prev && Math.abs(c.y - prev.y) < 0.5) break;
    prev = c;
    await sleep(120);
  }
  await V.clickChar(p, n, col);
  await sleep(150);
}
async function typeBefore(p, text, n, lines, cps) {
  const ind = indentOf(text, n);
  await settleClick(p, n, ind);
  let cur = ind;
  for (const L of lines) {
    if (L === '') {
      // no trailing spaces on the blank line: take the kept indent away first, then Enter (the next line starts at 0)
      for (let k = 0; k < cur; k++) { await p.keyboard.press('Backspace'); await sleep(15); }
      cur = 0;
      await p.keyboard.press('Enter');
      await sleep(60);
      continue;
    }
    const want = L.match(/^ */)[0].length;
    if (want > cur) await V.type(p, ' '.repeat(want - cur), 40);
    for (let k = 0; k < cur - want; k++) { await p.keyboard.press('Backspace'); await sleep(15); }
    cur = want;
    await V.type(p, L.slice(want), cps);
    await p.keyboard.press('Enter');
    await sleep(60);
  }
  // line n is now under the caret, with the kept indent `cur`: give it back its own indent
  if (ind > cur) await V.type(p, ' '.repeat(ind - cur), 40);
  for (let k = 0; k < cur - ind; k++) await p.keyboard.press('Backspace');
}
async function selectRange(p, l1, c1, l2, c2) {
  await V.ensureVisible(p, l1, l2);
  await settleClick(p, l1, c1);
  const c = await V.charPoint(p, l2, c2);
  await V.click(p, c.x + (c2 === 'end' ? 0 : 1), c.y, {shift: true});
}
async function deleteLines(p, a, b = a) {
  await V.selectLines(p, a, b);
  await sleep(250);
  await p.keyboard.press('Backspace');
}

async function editorPage(size) {
  const ctx = await browser.newContext({viewport: {width: size.vw, height: size.vh}, deviceScaleFactor: size.dsf});
  await ctx.addInitScript(CURSOR_SCRIPT);
  const p = await ctx.newPage();
  await p.goto(`http://127.0.0.1:18443/?folder=${encodeURIComponent(ws)}`, {waitUntil: 'domcontentloaded'});
  await p.waitForSelector('.explorer-folders-view', {timeout: 40000});
  await sleep(3500);
  return p;
}
async function palette(p, cmd) {
  await p.keyboard.press('Escape');
  await p.keyboard.press('Meta+Shift+P');
  await sleep(500);
  await p.keyboard.type(cmd);
  await sleep(700);
  await p.keyboard.press('Enter');
  await sleep(700);
}
const treeRow = (p, name) => p.locator('.explorer-folders-view .monaco-list-row', {hasText: new RegExp(`^\\s*${name.replace('.', '\\.')}\\s*$`)}).first();
async function treeClick(p, name) {
  const b = await treeRow(p, name).boundingBox();
  await V.click(p, b.x + 60, b.y + b.height / 2);
}
async function openFile(p, name) {
  await p.keyboard.press('Meta+P');
  await sleep(500);
  await p.keyboard.type(name);
  await sleep(700);
  await p.keyboard.press('Enter');
  await sleep(900);
}
const term = async (p, keys) => { await p.keyboard.press(keys); await sleep(300); };

async function openBrowser() {
  if (ap) return;
  const actx = await browser.newContext({viewport: {width: APP.vw, height: APP.vh}, deviceScaleFactor: APP.dsf});
  await actx.addInitScript(CURSOR_SCRIPT);
  ap = await actx.newPage();
  await ap.goto('http://localhost:5173/');
  await sleep(1200);
  const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
  const t = list.find((x) => x.url.startsWith('http://localhost:5173'));
  const dctx = await browser.newContext({viewport: {width: DT.vw, height: DT.vh}, deviceScaleFactor: DT.dsf});
  await dctx.addInitScript(() => {
    for (const [k, v] of [['uiTheme', '"dark"'], ['ui-theme', '"dark"'], ['screencastEnabled', 'false'], ['screencast-enabled', 'false'],
      ['panel-selected-tab', '"console"'], ['panel-selectedTab', '"console"']]) localStorage.setItem(k, v);
  });
  dp = await dctx.newPage();
  await dp.goto(`http://127.0.0.1:${debugPort}/devtools/inspector.html?ws=127.0.0.1:${debugPort}/devtools/page/${t.id}&panel=console`);
  await sleep(3000);
  await dp.addStyleTag({content: ':root{--monospace-font-family:Menlo,monospace !important;--source-code-font-family:Menlo,monospace !important;--source-code-font-size:12.5px !important}'});
  await ap.reload();
  await sleep(1500);
}
async function clearConsole() {
  const btn = dp.locator('[aria-label="Clear console"]').first();
  if (await btn.count()) await btn.click();
  else { await dp.keyboard.press('Meta+K'); }
}
const scale = (r, k) => r && {x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k};
async function measure(seg, name) {
  const page = await ap.evaluate(() => {
    const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return {x: r.x, y: r.y, w: r.width, h: r.height}; };
    return {
      rows: [...document.querySelectorAll('li')].map((e) => ({...box(e), text: e.textContent})),
      add: box(document.querySelector('.add input')),
      addBtn: box(document.querySelector('.add button')),
      addValue: document.querySelector('.add input')?.value,
    };
  });
  const k = APP.dsf;
  const m = {rows: page.rows.map((r) => ({...scale(r, k), text: r.text})), add: scale(page.add, k), addBtn: scale(page.addBtn, k), addValue: page.addValue};
  const rows = await dp.evaluate(() => [...document.querySelectorAll('.console-message-wrapper')].map((e) => {
    const r = e.getBoundingClientRect();
    return {x: r.x, y: r.y, w: r.width, h: r.height, text: e.innerText.replace(/\s+/g, ' ').slice(0, 120), cls: e.className};
  }));
  m.console = rows.map((r) => ({...scale(r, DT.dsf), text: r.text, error: /console-error-level/.test(r.cls)}));
  manifest.marks[name] = m;
  log(`mark ${name}: rows=${JSON.stringify(m.rows.map((r) => r.text))} console=${m.console.map((c) => c.text.slice(0, 50)).join(' | ')}`);
  return m;
}

// cursor etiquette: only the surface that acts shows its pointer
const E = (fn) => async () => { if (ap) await V.hideCursor(ap); await fn(); };
const A = (fn) => async () => { if (ed) await V.hideCursor(ed); await fn(); };
const centre = (r) => [r.x + r.w / 2, r.y + r.h / 2];
async function appBox(sel, nth = 0) {
  const b = await ap.locator(sel).nth(nth).boundingBox();
  if (!b) throw new Error(`no ${sel} #${nth}`);
  return {x: b.x, y: b.y, w: b.width, h: b.height};
}
const appClick = async (sel, nth = 0, dx = 0) => { const [x, y] = centre(await appBox(sel, nth)); await V.click(ap, x + dx, y); };
const appHover = async (sel, nth = 0, dx = 0, dy = 0) => { const [x, y] = centre(await appBox(sel, nth)); await V.glideTo(ap, x + dx, y + dy, 450); };
async function reload() {
  await V.hideCursor(ap);
  await ap.reload();
}
function check(seg, want, file = 'App.tsx') {
  const got = fs.readFileSync(`${ws}/src/${file}`, 'utf8');
  if (got !== step(want, file)) {
    const msg = `${seg}: ${file} after save is not steps/${want}`;
    manifest.problems.push(msg);
    log(`PROBLEM ${msg}`);
    fs.writeFileSync(path.join(dir, `got-${seg}-${want}-${file}`), got);
  } else log(`saved ${file} = steps/${want} ✓`);
}
async function setFiles(want) {
  for (const file of ['App.tsx', 'main.tsx']) {
    const f = `${ws}/src/${file}`;
    if (fs.readFileSync(f, 'utf8') !== step(want, file)) { fs.writeFileSync(f, step(want, file)); await sleep(1500); }
  }
}
const saveCheck = (seg, want, file) => async () => { await V.save(ed); await sleep(900); check(seg, want, file); };
const prepEditor = async (file = 'App.tsx', top = 1) => {
  // a terminal left open by an earlier segment (A5) is closed first
  if (await ed.locator('.part.panel').first().isVisible().catch(() => false)) { await term(ed, 'Control+Backquote'); await sleep(600); }
  await openFile(ed, file);
  await palette(ed, 'View: Close Other Editors in Group');
  await V.deselect(ed);
  await V.scrollTo(ed, top);
  await V.glideTo(ed, 640, 600, 200);
  await V.hideCursor(ed);
};
const fresh = async (want, file = 'App.tsx') => {
  await setFiles(want);
  await reload();
  await sleep(1500);
  await prepEditor(file);
  await ap.mouse.move(480, 330);
  await V.hideCursor(ap);
};

// ================================================================== the segments: [setup, steps]
const S0 = step('start'), S1 = step('a1-log'), SB = step('b1-badge'), SC = step('c1-local'), SD = step('d1-push');
const M_ON = step('start', 'main.tsx'), M_OFF = step('b2-no-strict', 'main.tsx');
const PLAN = {
  T1: () => [async () => {}, [
    [W('T1', 2, 'terminal') - 6, E(() => term(ed, 'Control+Backquote')), 'open terminal'],
    [W('T1', 2, 'run', 0), E(() => V.type(ed, 'npm install\n')), 'npm install'],
    [W('T1', 2, 'run', 1), E(() => V.type(ed, 'npm run dev\n')), 'npm run dev'],
    [at('T1', 4), E(() => term(ed, 'Control+Backquote')), 'hide terminal'],
    [W('T1', 4, 'React', 0) - 12, E(() => treeClick(ed, 'package.json')), 'open package.json'],
    [W('T1', 4, 'vite'), E(() => V.selectLines(ed, lineOf(fs.readFileSync(`${STEPS}/start/package.json`, 'utf8'), '"vite"'))), 'vite version'],
    [W('T1', 4, 'nineteen', 0), E(() => V.selectLines(ed, lineOf(fs.readFileSync(`${STEPS}/start/package.json`, 'utf8'), '"react"'))), 'react version'],
    [at('T1B', 0) + 10, E(() => treeClick(ed, 'src')), 'open src'],
    [W('T1B', 0, 'dot'), E(() => treeClick(ed, 'App.tsx')), 'open App.tsx'],
    [W('T1B', 1, 'App', 0), E(() => V.selectLines(ed, lineOf(S0, 'export default function App'), lineOf(S0, 'export default function App') + 2)), 'App'],
    [W('T1B', 1, 'GuestList'), E(() => V.selectLines(ed, lineOf(S0, '<GuestList />'))), 'shows GuestList'],
    [W('T1B', 2, 'GuestList', 0), E(() => V.selectLines(ed, lineOf(S0, 'function GuestList'))), 'GuestList'],
    [W('T1B', 2, 'two'), E(() => V.selectLines(ed, lineOf(S0, 'const [guests'), lineOf(S0, 'const [text'))), 'two values'],
    [W('T1B', 2, 'guests'), E(() => V.selectLines(ed, lineOf(S0, 'const [guests'), lineOf(S0, 'const [guests') + 4)), 'guests'],
    [W('T1B', 2, 'Asha'), E(() => V.selectLines(ed, lineOf(S0, "'asha'"), lineOf(S0, "'meera'"))), 'Asha Ravi Meera'],
    [W('T1B', 2, 'text', 0), E(() => V.selectLines(ed, lineOf(S0, 'const [text'))), 'text'],
    [W('T1C', 0, 'handle'), E(() => V.selectLines(ed, lineOf(S0, 'function handleAdd'), lineOf(S0, "setText('')") + 1)), 'handleAdd'],
    [W('T1C', 0, 'crypto'), E(() => V.selectLines(ed, lineOf(S0, 'crypto.randomUUID'))), 'randomUUID'],
    [W('T1C', 1, 'set'), E(() => V.selectLines(ed, lineOf(S0, 'setGuests((g)'))), 'setGuests updater'],
    [W('T1C', 1, 'clears'), E(() => V.selectLines(ed, lineOf(S0, "setText('')"))), 'clears the box'],
    [W('T1C', 2, 'short'), E(() => V.selectLines(ed, lineOf(S0, 'function handleAdd'), lineOf(S0, "setText('')") + 1)), 'handleAdd again'],
    [W('T1C', 3, 'map'), E(() => V.selectLines(ed, lineOf(S0, 'guests.map'), lineOf(S0, 'guests.map') + 2)), 'the map'],
    [W('T1C', 3, 'key', 0), E(() => V.selectLines(ed, lineOf(S0, 'key={guest.id}'))), 'the key'],
    [W('T1C', 4, 'GuestCard'), E(() => V.selectLines(ed, lineOf(S0, 'function GuestCard'), lineOf(S0, 'function GuestCard') + 2)), 'GuestCard'],
    [W('T1C', 4, 'name'), E(() => V.selectLines(ed, lineOf(S0, 'function GuestCard'))), 'name prop'],
    [at('T2', 0) + 6, E(async () => { await V.deselect(ed); await V.scrollTo(ed, 1); }), 'back to the top'],
  ]],

  A: () => {
    const ret = lineOf(S0, '  return (');
    const logL = lineOf(S1, 'console.log');
    return [async () => fresh('start'), [
      [W('T2', 2, 'Add', 0), A(() => appHover(ADD)), 'hover Add box'],
      [W('T2', 2, 'rows'), A(() => appHover('li', 0, -60)), 'hover rows'],
      [W('A1', 1, 'before') - 6, E(() => V.clickChar(ed, ret, 2)), 'caret before return'],
      [W('A1', 1, 'console'), E(() => typeBefore(ed, S0, ret, ["  console.log('GuestList rendered')", ''])), 'type the log'],
      [W('A1', 3, 'Save'), E(saveCheck('A', 'a1-log')), 'save'],
      // the hot update after the save already printed the log: the console opens empty, only the reload fills it
      [W('A1', 3, 'console') - 12, () => clearConsole(), 'clear console'],
      [at('A2', 0) + 8, E(() => V.selectLines(ed, logL)), 'focus log'],
      [W('A3', 0, 'reload') - 24, A(() => V.hideCursor(ap)), 'hide page pointer'],
      [W('A3', 0, 'reload') + 4, () => reload(), 'reload'],
      [W('A3', 0, 'reload') + 60, () => measure('A', 'A3'), 'measure A3'],
      [W('A3', 3, 'main') - 10, E(() => openFile(ed, 'main.tsx')), 'open main.tsx'],
      [W('A3', 3, 'StrictMode'), E(() => V.selectLines(ed, lineOf(M_ON, '<StrictMode>'), lineOf(M_ON, '</StrictMode>'))), 'StrictMode'],
      [at('A4', 1) - 20, E(async () => { await openFile(ed, 'App.tsx'); await V.deselect(ed); }), 'back to App.tsx'],
      [W('A4', 1, 'N') - 10, A(() => appClick(ADD)), 'click Add box'],
      [W('A4', 1, 'N'), A(() => V.type(ap, 'N')), 'type N'],
      [W('A4', 1, 'N') + 30, () => measure('A', 'A4'), 'measure A4'],
    ]];
  },

  A5: () => [async () => {
    await fresh('a1-log');
    // the dev server must run in the terminal the viewer sees, so Ctrl+C stops it there (and the port is free later)
    try { execFileSync('pkill', ['-f', `${ws}/node_modules/.bin/vite`]); } catch {}
    await sleep(1500);
    await term(ed, 'Control+Backquote');
    await sleep(800);
    await ed.keyboard.type('clear\n');
    await sleep(500);
    await ed.keyboard.type('npm run dev\n');
    for (let i = 0; i < 40 && !(await portUp(5173)); i++) await sleep(500);
    await sleep(1500);
    await term(ed, 'Control+Backquote');
    await reload();
    await sleep(1500);
  }, [
    [W('A5', 1, 'Press') - 10, E(() => term(ed, 'Control+Backquote')), 'open terminal'],
    [W('A5', 1, 'stop', 0), E(() => term(ed, 'Control+C')), 'Ctrl+C'],
    [W('A5', 1, 'Next'), E(() => V.type(ed, 'npm run build\n')), 'npm run build'],
    [W('A5', 1, 'After'), E(() => V.type(ed, 'npm run preview\n')), 'npm run preview'],
    [W('A5B', 0, 'Open'), async () => { await V.hideCursor(ap); await ap.goto('http://localhost:4173/'); manifest.url.push({seg: 'A5', at: W('A5B', 0, 'Open'), url: 'localhost:4173'}); }, 'open 4173'],
    [W('A5B', 0, 'Open') + 60, () => measure('A5', 'A5a'), 'measure preview'],
    [W('A5B', 0, 'Type') - 10, A(() => appClick(ADD)), 'click Add box'],
    [W('A5B', 0, 'Type'), A(() => V.type(ap, 'N')), 'type N'],
    [W('A5B', 0, 'Type') + 30, () => measure('A5', 'A5b'), 'measure preview N'],
    [W('A5B', 2, 'Stop'), E(() => term(ed, 'Control+C')), 'stop preview'],
    [W('A5B', 2, 'run'), E(() => V.type(ed, 'npm run dev\n')), 'npm run dev'],
    [W('A5B', 2, 'run') + 75, async () => { await V.hideCursor(ap); await ap.goto('http://localhost:5173/'); manifest.url.push({seg: 'A5', at: W('A5B', 2, 'run') + 75, url: 'localhost:5173'}); }, 'back to 5173'],
  ]],

  B: () => {
    const logL = lineOf(S1, 'console.log');
    const fnL = lineOf(S0, 'function GuestCard');
    const retL = fnL + 1;
    const T2 = S0.split('\n'); T2.splice(fnL - 1, 0, 'let badgeCount = 0', ''); const afterVar = T2.join('\n');
    const T3 = afterVar.split('\n'); T3.splice(retL + 1, 0, '  badgeCount = badgeCount + 1'); const afterAdd = T3.join('\n');
    const liL = lineOf(afterAdd, '<li>{name}</li>');
    const incL = lineOf(SB, 'badgeCount = badgeCount + 1');
    return [async () => fresh('a1-log'), [
      [W('B1', 2, 'delete'), E(() => deleteLines(ed, logL, logL + 1)), 'delete the log'],
      [W('B1', 2, 'above'), E(() => typeBefore(ed, S0, fnL, ['let badgeCount = 0', ''])), 'let badgeCount'],
      [W('B1', 2, 'Inside'), E(() => typeBefore(ed, afterVar, retL + 2, ['  badgeCount = badgeCount + 1'])), 'badgeCount + 1'],
      [W('B1', 2, 'show'), E(async () => {
        await selectRange(ed, liL, colOf(afterAdd, liL, '<li>'), liL, 'end');
        await typeLines(ed, ['(', '    <li>', '      Badge {badgeCount} · {name}', '    </li>', '  )'], 2);
      }), 'the badge row'],
      [W('B1', 4, 'Save'), E(saveCheck('B', 'b1-badge')), 'save'],
      [at('B2', 0) + 8, E(() => V.selectLines(ed, incL)), 'focus badgeCount + 1'],
      [W('B3', 0, 'reload') - 24, A(() => V.hideCursor(ap)), 'hide page pointer'],
      [W('B3', 0, 'reload') + 4, () => reload(), 'reload'],
      [W('B3', 0, 'reload') + 50, () => measure('B', 'B3'), 'measure B3'],
      [W('B3', 2, 'follow'), E(() => V.selectLines(ed, incL)), 'focus again'],
    ]];
  },

  B5: () => {
    const s = lineOf(M_ON, '<StrictMode>'), z = lineOf(M_ON, '</StrictMode>');
    const appL = lineOf(M_OFF, '<App />');
    return [async () => fresh('b1-badge'), [
      [W('B5', 1, 'Open'), E(() => openFile(ed, 'main.tsx')), 'open main.tsx'],
      [W('B5', 1, 'Delete'), E(async () => { await selectRange(ed, s, 2, z, 'end'); await sleep(300); await V.type(ed, '<App />,'); }), 'remove StrictMode'],
      [W('B5', 1, 'Save'), E(saveCheck('B5', 'b2-no-strict', 'main.tsx')), 'save'],
      [W('B5', 1, 'reload') - 24, A(() => V.hideCursor(ap)), 'hide page pointer'],
      [W('B5', 1, 'reload') + 4, () => reload(), 'reload'],
      [W('B5', 1, 'reload') + 50, () => measure('B5', 'B5'), 'measure B5'],
      [W('B6', 0, 'type'), A(() => appHover(ADD)), 'wait on the Add box'],
      [W('B7', 0, 'N') - 10, A(() => appClick(ADD)), 'click Add box'],
      [W('B7', 0, 'N'), A(() => V.type(ap, 'N')), 'type N'],
      [W('B7', 0, 'N') + 30, () => measure('B5', 'B7'), 'measure B7'],
      [W('B7', 4, 'put'), E(async () => {
        await selectRange(ed, appL, 2, appL, 'end');
        await sleep(200);
        await typeLines(ed, ['<StrictMode>', '    <App />', '  </StrictMode>,'], 2);
      }), 'StrictMode back'],
      [W('B7', 4, 'save'), E(saveCheck('B5', 'b3-strict', 'main.tsx')), 'save'],
      [W('B7', 4, 'save') + 70, () => measure('B5', 'B7b'), 'measure B7 after'],
    ]];
  },

  C: () => {
    // stage texts, to find the lines while the file changes
    const varL = lineOf(SB, 'let badgeCount = 0');
    const c1 = SB.split('\n'); c1.splice(varL - 1, 2); const t1 = c1.join('\n');
    const fnL = lineOf(t1, 'function GuestCard');
    const t2 = (() => { const x = t1.split('\n'); x.splice(fnL - 1, 0, 'type CardProps = { name: string; badge: number }', ''); return x.join('\n'); })();
    const fnL2 = lineOf(t2, 'function GuestCard');
    const t3 = t2.replace('({ name }: { name: string })', '({ name, badge }: CardProps)');
    const incL = lineOf(t3, 'badgeCount = badgeCount + 1');
    const t4 = (() => { const x = t3.split('\n'); x.splice(incL - 1, 1); return x.join('\n'); })();
    const rowL = lineOf(t4, 'Badge {badgeCount}');
    const t5 = t4.replace('Badge {badgeCount}', 'Badge {badge}');
    const retL = lineOf(t5, '  return (');
    const t6 = (() => { const x = t5.split('\n'); x.splice(retL - 1, 0, '  let badge = 0', ''); return x.join('\n'); })();
    const mapL = lineOf(t6, 'guests.map');
    return [async () => fresh('b3-strict'), [
      [W('C1', 2, 'delete'), E(() => deleteLines(ed, varL, varL + 1)), 'delete badgeCount'],
      [W('C1', 2, 'GuestCard'), E(async () => {
        await typeBefore(ed, t1, fnL, ['type CardProps = { name: string; badge: number }', ''], 18);
        const a = colOf(t2, fnL2, '({ name }');
        await selectRange(ed, fnL2, a, fnL2, colOf(t2, fnL2, ': { name: string })', true));
        await V.type(ed, '({ name, badge }: CardProps)', 18);
      }), 'badge prop'],
      [W('C1', 2, 'row'), E(async () => {
        await deleteLines(ed, incL);
        await sleep(200);
        await selectRange(ed, rowL, colOf(t4, rowL, 'badgeCount'), rowL, colOf(t4, rowL, 'badgeCount', true));
        await V.type(ed, 'badge');
      }), 'show badge'],
      [W('C1', 3, 'Before'), E(() => typeBefore(ed, t5, retL, ['  let badge = 0', ''])), 'let badge'],
      [W('C1', 3, 'inside'), E(async () => {
        await selectRange(ed, mapL, colOf(t6, mapL, '=> (', true) - 1, mapL + 2, 'end');
        await typeLines(ed, ['{', '          badge = badge + 1', '          return (', '            <GuestCard', '              key={guest.id}',
          '              name={guest.name}', '              badge={badge}', '            />', '          )', '        })}'], 8, 16);
      }), 'the map'],
      [W('C2', 0, 'Save'), E(saveCheck('C', 'c1-local')), 'save'],
      [W('C2', 0, 'reload') - 24, A(() => V.hideCursor(ap)), 'hide page pointer'],
      [W('C2', 0, 'reload') + 4, () => reload(), 'reload'],
      [W('C2', 0, 'reload') + 50, () => measure('C', 'C2'), 'measure C2'],
      [W('C2', 2, 'Type') - 10, A(() => appClick(ADD)), 'click Add box'],
      [W('C2', 2, 'Type'), A(() => V.type(ap, 'N')), 'type N'],
      [W('C2', 2, 'Type') + 30, () => measure('C', 'C2b'), 'measure C2 N'],
      [at('C3', 0) + 8, E(() => V.selectLines(ed, lineOf(SC, 'let badge = 0'))), 'focus let badge'],
      [W('C3', 0, 'Inside'), E(() => V.selectLines(ed, lineOf(SC, 'badge = badge + 1'))), 'focus badge + 1'],
    ]];
  },

  D: () => {
    const hL = lineOf(SC, 'function handleAdd');
    const ngL = lineOf(SC, 'const newGuest');
    const t1 = (() => { const x = SC.split('\n'); x.splice(ngL - 1, 0, "    console.log('handleAdd ran')"); return x.join('\n'); })();
    const setL = lineOf(t1, 'setGuests((g)');
    const updL = lineOf(SD, 'setGuests((g)');
    const logL = lineOf(SD, "console.log('handleAdd ran')");
    return [async () => fresh('c1-local'), [
      [W('D1', 2, 'Handle'), E(() => V.selectLines(ed, hL, lineOf(SC, "setText('')") + 1)), 'handleAdd'],
      [W('D1', 2, 'click', 1), E(() => V.selectLines(ed, lineOf(SC, 'onClick={handleAdd}'))), 'onClick'],
      [W('D1B', 0, 'updater'), E(() => V.selectLines(ed, lineOf(SC, 'setGuests((g)'))), 'the updater'],
      [W('D2', 1, 'top'), E(() => typeBefore(ed, SC, ngL, ["    console.log('handleAdd ran')"])), 'type the log'],
      [W('D2', 1, 'Then'), E(async () => {
        await selectRange(ed, setL, colOf(t1, setL, '[...g'), setL, 'end');
        await typeLines(ed, ['{', '      g.push(newGuest)', '      return [...g]', '    })'], 4);
      }), 'push updater'],
      [W('D2', 2, 'push'), E(() => V.selectLines(ed, lineOf(SD, 'g.push'))), 'focus push'],
      [W('D2', 3, 'Save'), E(saveCheck('D', 'd1-push')), 'save'],
      [W('D2', 3, 'reload') - 24, A(() => V.hideCursor(ap)), 'hide page pointer'],
      [W('D2', 3, 'reload') + 4, () => reload(), 'reload'],
      [W('D2', 3, 'clear'), () => clearConsole(), 'clear console'],
      [W('D2', 3, 'Neha') - 10, A(() => appClick(ADD)), 'click Add box'],
      [W('D2', 3, 'Neha'), A(() => V.type(ap, 'Neha')), 'type Neha'],
      [at('D3', 0) + 8, E(() => V.selectLines(ed, lineOf(SD, 'g.push'))), 'focus push'],
      [W('D3', 0, 'click') - 6, A(() => appHover(ADDBTN)), 'wait on Add guest'],
      [W('D4', 0, 'click'), A(() => appClick(ADDBTN)), 'click Add guest'],
      [W('D4', 0, 'click') + 30, () => measure('D', 'D4'), 'measure D4'],
      [W('D5', 0, 'Change'), E(async () => {
        await selectRange(ed, updL, colOf(SD, updL, '{'), updL + 3, 'end');
        await sleep(200);
        await V.type(ed, '[...g, newGuest])');
      }), 'updater back'],
      [W('D5', 0, 'Delete'), E(() => deleteLines(ed, logL)), 'delete the log'],
      [W('D5', 1, 'Save'), E(saveCheck('D', 'end')), 'save'],
      [W('D5', 1, 'reload') - 24, A(() => V.hideCursor(ap)), 'hide page pointer'],
      [W('D5', 1, 'reload') + 4, () => reload(), 'reload'],
      [W('D5', 1, 'clearing'), () => clearConsole(), 'clear console'],
      [W('D5', 1, 'Type') - 10, A(() => appClick(ADD)), 'click Add box'],
      [W('D5', 1, 'Type'), A(() => V.type(ap, 'Neha')), 'type Neha'],
      [W('D5', 1, 'click') - 6, A(() => appHover(ADDBTN)), 'onto Add guest'],
      [W('D5', 1, 'click'), A(() => appClick(ADDBTN)), 'click Add guest'],
      [W('D5', 1, 'click') + 30, () => measure('D', 'D5'), 'measure D5'],
    ]];
  },
};

// ---------------------------------------------------------------- dry run: every cue word must resolve
const built = {};
for (const name of RUN) {
  built[name] = PLAN[name]();
  const s = SEGS[name];
  const bad = built[name][1].filter(([fr]) => fr < s.a || fr > s.b).map(([fr, , l]) => `${l}@${fr}`);
  log(`${name}: ${built[name][1].length} steps, frames ${s.a}–${s.b} (${(s.dur / FPS).toFixed(1)} s)${bad.length ? `  OUTSIDE: ${bad.join(', ')}` : ''}`);
}
if (DRY) process.exit(0);

// ---------------------------------------------------------------- record one segment
async function record(name) {
  const s = SEGS[name];
  const [setup, steps] = built[name];
  log(`== ${name}: frames ${s.a}–${s.b} (${(s.dur / FPS).toFixed(1)} s)`);
  await setup();
  if (FAST) {
    for (const [, fn, label] of steps.slice().sort((x, y) => x[0] - y[0])) {
      try { await fn(); log(`ok ${label}`); } catch (e) { manifest.problems.push(`${name}: ${label}: ${e.message}`); log(`PROBLEM ${label}: ${e.message}`); }
      await sleep(400);
    }
    return;
  }
  const casts = [new Screencast(ed, `${name}-editor`, out, {w: s.editor.w, h: s.editor.h})];
  if (s.browser) casts.push(new Screencast(ap, `${name}-app`, out, {w: APP.w, h: APP.h}), new Screencast(dp, `${name}-devtools`, out, {w: DT.w, h: DT.h}));
  for (const c of casts) await c.start();
  for (const c of casts) await c.poke().catch(() => {});
  const T0 = Date.now();
  const rel = (frame) => (frame - s.a) / FPS;
  const list = steps.map(([frame, fn, label]) => [rel(frame), async () => {
    try { await fn(); } catch (e) { manifest.problems.push(`${name}: ${label}: ${e.message}`); log(`PROBLEM ${label}: ${e.message}`); }
  }, label]).sort((x, y) => x[0] - y[0]);
  list.push([s.dur / FPS + 0.4, async () => {}, 'end']);
  const late = [];
  await runTimeline(T0, list, (m) => { if (m.includes('late')) late.push(m); log(m); });
  for (const c of casts) await c.stop();
  const T = T0 / 1000;
  const clips = {};
  for (const c of casts) {
    const kind = c.name.split('-')[1];
    const file = `${ID}-${name}-${kind}.mp4`;
    const r = c.encode(path.join(out, file), {from: T - c.t0, to: T - c.t0 + s.dur / FPS});
    clips[kind] = file;
    log(`${file}: ${r.dur.toFixed(1)} s, ${r.frames} source frames`);
    fs.rmSync(c.dir, {recursive: true, force: true});
  }
  manifest.segs[name] = {a: s.a, b: s.b, dur: s.dur, clips, late};
}

// ---------------------------------------------------------------- servers + browser
fs.mkdirSync(out, {recursive: true});
SETTINGS['editor.useTabStops'] = false;
SETTINGS['terminal.integrated.profiles.osx'].clean.env.PS1 = 'guest-list $ ';
if (RUN.includes('T1') || !fs.existsSync(ws)) {
  if (await portUp(5173)) throw new Error('port 5173 is busy: the terminal must start Vite itself');
  freshWorkspace({src: `${STEPS}/start`, ws, nodeModules: NODE_MODULES});
}
cs = await startCodeServer({dir, ws, log});
({browser, debugPort} = await launch());

if (RUN.includes('T1')) {
  ed = await editorPage(ED_FULL);
  await palette(ed, 'View: Close All Editors');
  await term(ed, 'Control+Backquote');
  await sleep(2500);
  const panel = await ed.locator('.part.panel').first().boundingBox();
  if (panel) { await ed.mouse.move(panel.x + 300, panel.y + 1); await ed.mouse.down(); await ed.mouse.move(panel.x + 300, 150, {steps: 10}); await ed.mouse.up(); }
  await sleep(500);
  await ed.keyboard.type('clear\n');
  await sleep(600);
  await term(ed, 'Control+Backquote');
  await ed.mouse.move(700, 330);
  await record('T1');
  await ed.context().close();
  ed = null;
}

if (RUN.some((n) => n !== 'T1')) {
  ed = await editorPage(ED_SPLIT);
  await openFile(ed, 'App.tsx');
  await palette(ed, 'View: Close Other Editors in Group');
  if (await ed.locator('.part.sidebar').first().isVisible().catch(() => false)) { await ed.keyboard.press('Meta+B'); await sleep(600); }
  if (!(await portUp(5173))) {
    // Vite runs in the editor's own terminal (A5 stops and restarts it there, like the viewer does)
    log('starting Vite in the editor terminal');
    await term(ed, 'Control+Backquote');
    await sleep(2000);
    await ed.keyboard.type('npm run dev\n');
    for (let i = 0; i < 40 && !(await portUp(5173)); i++) await sleep(500);
    await ed.keyboard.type('clear\n');
  }
  if (await ed.locator('.part.panel').first().isVisible().catch(() => false)) { await term(ed, 'Control+Backquote'); await sleep(600); }
  await openBrowser();
  for (const name of RUN.filter((n) => n !== 'T1')) await record(name);
}

// ---------------------------------------------------------------- finish: copy clips, write rec.json, stop what we started
await browser.close();
if (ed) { /* closed with the browser */ }
cs.kill();
// code-server's own child and the Vite it runs in its terminal: only the ones of this scratch folder
for (const pat of [`${dir}/cs-config.yaml`, `${dir}/udd`, `${ws}/node_modules`]) { try { execFileSync('pkill', ['-f', pat]); } catch {} }
if (FAST) { log(`fast test done; problems: ${manifest.problems.length ? manifest.problems.join(' / ') : 'none'}`); process.exit(0); }
const pub = `${root}/video/public/lessons/${ID}-rec`;
fs.mkdirSync(pub, {recursive: true});
for (const f of fs.readdirSync(out)) if (f.endsWith('.mp4') && RUN.some((n) => f.startsWith(`${ID}-${n}-`))) fs.copyFileSync(path.join(out, f), path.join(pub, f));
fs.writeFileSync(recPath, JSON.stringify(manifest, null, 1));
log(`done: ${RUN.join(',')}; problems: ${manifest.problems.length ? manifest.problems.join(' / ') : 'none'}`);
