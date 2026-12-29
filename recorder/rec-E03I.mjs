// E03I "Why React needs keys": records every code and browser part of the video in real VS Code (code-server) and real
// Chrome + Chrome DevTools, headless (never on the owner's screen), timed to the voice words.
// Usage: node rec-E03I.mjs <repoRoot> <scratchDir> [SEG,SEG,...] [--dry | --fast]
// Writes clips to <scratchDir>/out, then copies them to video/public/lessons/E03I-rec/ and writes
// video/src/lessons/E03I/rec.json (segments, clip sizes, measured boxes for the outlines).
import fs from 'node:fs';
import path from 'node:path';
import {launch, CURSOR_SCRIPT, Screencast, runTimeline, sleep, startProc} from './lib.mjs';
import {loadCues} from './cues.mjs';
import {startCodeServer, freshWorkspace, portUp} from './session.mjs';
import * as V from './vscode.mjs';

const args = process.argv.slice(2);
const DRY = args.includes('--dry'); // only build the timelines (checks every cue word and the order of the steps)
const FAST = args.includes('--fast'); // test the edits: steps in their written order, no waiting, no recording
const [root, dir, only] = args.filter((a) => !a.startsWith('--'));
const ID = 'E03I';
const out = path.join(dir, 'out');
fs.mkdirSync(out, {recursive: true});
const ws = path.join(dir, 'ws', 'shopping-list');
const STEPS = `${root}/lessons/${ID}/steps`;
const PAUSES = ['B2:1', 'C2:1', 'D2:0', 'D4:4'];
const {cue: W, at, end, provisional} = loadCues(root, ID, {pauses: PAUSES});
const FPS = 30;
const t0 = Date.now();
const log = (m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0).padStart(5)}s] ${m}`);
const step = (name) => fs.readFileSync(`${STEPS}/${name}/src/App.tsx`, 'utf8');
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

// ---------------------------------------------------------------- sizes (pixels in the 1920x1080 frame)
const ED_FULL = {w: 1860, h: 966, vw: 1240, vh: 644, dsf: 1.5};
// 800 CSS px wide (zoom 1.3875): the longest JSX lines (34, 45) fit on one line in the split view
const ED_SPLIT = {w: 1110, h: 966, vw: 800, vh: 696, dsf: 1110 / 800};
const APP = {w: 758, h: 512, vw: 532, vh: 359, dsf: 758 / 532};
const DT = {w: 758, h: 340, vw: 541, vh: 243, dsf: 758 / 541};

// ---------------------------------------------------------------- segments (absolute voice frames)
const toSplit = W('T2', 1, 'browser');
const SEGS = {
  T1: {a: at('T1', 0) - 8, b: toSplit + 24, editor: ED_FULL},
  A: {a: toSplit - 24, b: end('A3') + 15, editor: ED_SPLIT, browser: true},
  B1: {a: at('B1', 0) - 15, b: end('B3') + 15, editor: ED_SPLIT, browser: true},
  B5: {a: at('B5', 0) - 15, b: end('B5') + 15, editor: ED_SPLIT, browser: true},
  B7: {a: at('B7', 0) - 15, b: end('B7') + 15, editor: ED_SPLIT, browser: true},
  C: {a: at('C1', 0) - 15, b: end('C5B') + 15, editor: ED_SPLIT, browser: true},
  D: {a: at('D1', 0) - 15, b: end('D4B') + 15, editor: ED_SPLIT, browser: true},
};
for (const s of Object.values(SEGS)) s.dur = s.b - s.a;
const RUN = only ? only.split(',') : Object.keys(SEGS);

const recPath = `${root}/video/src/lessons/${ID}/rec.json`;
const manifest = fs.existsSync(recPath) && only ? JSON.parse(fs.readFileSync(recPath, 'utf8')) : {segs: {}, marks: {}, problems: []};
manifest.fps = FPS;
manifest.sizes = {ED_FULL, ED_SPLIT, APP, DT};
manifest.toSplit = toSplit;
manifest.provisional = provisional;
manifest.problems = (manifest.problems ?? []).filter((p) => !RUN.some((s) => p.startsWith(`${s}:`)));

// ---------------------------------------------------------------- servers + browser
if (!DRY && (!only || only.includes('T1'))) {
  if (await portUp(5173)) throw new Error('port 5173 is busy: the T1 terminal must start Vite itself');
  freshWorkspace({src: `${STEPS}/start`, ws}); // the T1 terminal's npm install fills node_modules
}
const cs = DRY ? null : await startCodeServer({dir, ws, log});
let vite = null;
const {browser, debugPort} = DRY ? {} : await launch();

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

// the browser page + its real DevTools (dark, console)
let ap = null;
let dp = null;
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
  // headless maps "monospace" to Courier; Chrome on a Mac uses Menlo in the console
  await dp.addStyleTag({content: ':root{--monospace-font-family:Menlo,monospace !important;--source-code-font-family:Menlo,monospace !important;--source-code-font-size:12.5px !important}'});
  // Only what the voice talks about: no source links (in a narrow pane they wrap onto a line of their own), no Issues
  // counters (they count the form fields without an id or name, which the video never explains), no "N hidden".
  await dp.addStyleTag({content: '.console-message-anchor{display:none !important}'});
  await dp.evaluate(() => {
    const hide = () => {
      const walk = (root) => {
        for (const e of root.querySelectorAll('devtools-issue-counter, .console-main-toolbar > .toolbar-text.dimmed')) e.style.setProperty('display', 'none', 'important');
        for (const e of root.querySelectorAll('*')) if (e.shadowRoot) walk(e.shadowRoot);
      };
      walk(document);
    };
    hide();
    setInterval(hide, 100);
  });
  await ap.reload();
  await sleep(1500);
}
const scale = (r, k) => r && {x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k};
async function measure(name) {
  const page = await ap.evaluate(() => {
    const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return {x: r.x, y: r.y, w: r.width, h: r.height}; };
    return {
      names: [...document.querySelectorAll('li button')].map((e) => ({...box(e), text: e.textContent})),
      amounts: [...document.querySelectorAll('li input')].map(box),
      rows: [...document.querySelectorAll('li')].map(box),
      add: box(document.querySelector('.add input')),
      addBtn: box(document.querySelector('.add button')),
      panel: box(document.querySelector('section')),
      where: box(document.querySelector('section input')),
      whereValue: document.querySelector('section input')?.value,
      amountValues: [...document.querySelectorAll('li input')].map((e) => e.value),
    };
  });
  const k = APP.dsf;
  const m = {
    names: page.names.map((n) => ({...scale(n, k), text: n.text})), amounts: page.amounts.map((r) => scale(r, k)), rows: page.rows.map((r) => scale(r, k)),
    add: scale(page.add, k), addBtn: scale(page.addBtn, k), panel: scale(page.panel, k), where: scale(page.where, k),
    whereValue: page.whereValue, amountValues: page.amountValues,
  };
  const rows = await dp.evaluate(() => [...document.querySelectorAll('.console-message-wrapper')].map((e) => {
    const r = e.getBoundingClientRect();
    return {x: r.x, y: r.y, w: r.width, h: r.height, text: e.innerText.replace(/\s+/g, ' ').slice(0, 90)};
  }));
  m.console = rows.map((r) => ({...scale(r, DT.dsf), text: r.text}));
  const area = await dp.evaluate(() => { const e = document.querySelector('.console-view') || document.querySelector('#console-messages'); if (!e) return null; const r = e.getBoundingClientRect(); return {x: r.x, y: r.y, w: r.width, h: r.height}; });
  m.consoleArea = scale(area, DT.dsf);
  manifest.marks[name] = m;
  log(`mark ${name}: amounts=${JSON.stringify(m.amountValues)} where=${JSON.stringify(m.whereValue)} console=${m.console.map((c) => c.text.slice(0, 40)).join(' | ')}`);
}

// cursor etiquette: only the surface that acts shows its pointer
let ed = null;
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
const nameBtn = (text) => `li button:text-is("${text}")`;
const AMOUNT = 'li input';
const ADD = '.add input';
const ADDBTN = '.add button';
const WHERE = 'section input';
async function reload() {
  await V.hideCursor(ap);
  await ap.reload();
}
function checkFile(segName, want) {
  const got = fs.readFileSync(`${ws}/src/App.tsx`, 'utf8');
  if (got !== step(want)) {
    const msg = `${segName}: App.tsx after save is not steps/${want}`;
    manifest.problems.push(msg);
    log(`PROBLEM ${msg}`);
  } else log(`saved = steps/${want} ✓`);
}
async function setFile(want) {
  const f = `${ws}/src/App.tsx`;
  if (fs.readFileSync(f, 'utf8') !== step(want)) { fs.writeFileSync(f, step(want)); await sleep(1500); }
}
async function fastType(sel, nth, text) { await ap.locator(sel).nth(nth).fill(text); }

// ---------------------------------------------------------------- record one segment
async function record(name, setup, steps) {
  const s = SEGS[name];
  log(`== ${name}: frames ${s.a}–${s.b} (${(s.dur / FPS).toFixed(1)} s)`);
  for (let i = 1; i < steps.length; i++) if (steps[i][0] < steps[i - 1][0]) log(`ORDER ${name}: "${steps[i][2]}" (${steps[i][0]}) comes before "${steps[i - 1][2]}" (${steps[i - 1][0]})`);
  for (const [frame, , label] of steps) if (frame < s.a || frame > s.b) log(`RANGE ${name}: "${label}" at ${frame} is outside ${s.a}–${s.b}`);
  if (DRY) return;
  await setup();
  if (FAST) {
    for (const [, fn, label] of steps) { try { await fn(); await sleep(400); log(`ok ${label}`); } catch (e) { manifest.problems.push(`${name}: ${label}: ${e.message}`); log(`PROBLEM ${label}: ${e.message}`); } }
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

// ================================================================== T1: the tour in the full editor (terminal, files, code)
if (RUN.includes('T1')) {
  if (!DRY) {
    ed = await editorPage(ED_FULL);
    await palette(ed, 'View: Close All Editors');
    // a taller terminal panel, opened once so its prompt is ready, then hidden
    await ed.keyboard.press('Control+Backquote');
    await sleep(2500);
    const panel = await ed.locator('.part.panel').first().boundingBox();
    if (panel) { await ed.mouse.move(panel.x + 300, panel.y + 1); await ed.mouse.down(); await ed.mouse.move(panel.x + 300, 150, {steps: 10}); await ed.mouse.up(); }
    await sleep(500);
    await ed.keyboard.type('clear\n');
    await sleep(600);
    await ed.keyboard.press('Control+Backquote');
    await sleep(600);
    if (await treeRow(ed, 'App.tsx').count()) await treeRow(ed, 'src').click();
    await ed.mouse.move(700, 330);
  }
  const T1 = step('start');
  const mapLine = lineOf(T1, 'items.map');
  await record('T1', async () => {}, [
    [W('T1', 2, 'terminal') - 6, E(() => ed.keyboard.press('Control+Backquote')), 'open terminal'],
    [W('T1', 2, 'run', 0), E(() => V.type(ed, 'npm install\n')), 'npm install'],
    [W('T1', 2, 'run', 1), E(() => V.type(ed, 'npm run dev\n')), 'npm run dev'],
    [at('T1', 4), E(() => ed.keyboard.press('Control+Backquote')), 'hide terminal'],
    [W('T1', 4, 'React', 0) - 12, E(() => treeClick(ed, 'package.json')), 'open package.json'],
    [W('T1', 4, 'Vite'), E(() => V.selectLines(ed, 23)), 'vite version'],
    [W('T1', 4, 'nineteen', 0), E(() => V.selectLines(ed, 13)), 'react version'],
    [W('T1B', 0, 'App') - 24, E(() => treeClick(ed, 'src')), 'open src'],
    [W('T1B', 0, 'App'), E(() => treeClick(ed, 'App.tsx')), 'open App.tsx'],
    [W('T1B', 1, 'App'), E(() => V.selectLines(ed, 5, 7)), 'App'],
    [W('T1B', 1, 'ShoppingList'), E(() => V.selectLines(ed, 6)), 'shows ShoppingList'],
    [W('T1B', 2, 'ShoppingList'), E(() => V.selectLines(ed, 9)), 'ShoppingList'],
    [W('T1B', 2, 'three'), E(() => V.selectLines(ed, 10, 16)), 'three values'],
    [W('T1B', 2, 'items'), E(() => V.selectLines(ed, 10, 14)), 'items'],
    [W('T1B', 2, 'Rice'), E(() => V.selectLines(ed, 11, 13)), 'Rice Apples Bread'],
    [W('T1B', 3, 'text'), E(() => V.selectLines(ed, 15)), 'text'],
    [W('T1B', 3, 'selected'), E(() => V.selectLines(ed, 16)), 'selectedId'],
    [W('T1B', 4, 'handle'), E(() => V.selectLines(ed, 20, 23)), 'handleAdd'],
    [W('T1B', 4, 'crypto'), E(() => V.selectLines(ed, 21)), 'randomUUID'],
    [W('T1B', 4, 'top'), E(() => V.selectLines(ed, 22)), 'at the top'],
    [W('T1C', 0, 'map'), E(() => V.selectLines(ed, mapLine, mapLine + 5)), 'the map'],
    [W('T1C', 1, 'Item'), E(() => V.selectLines(ed, lineOf(T1, 'function Item'), lineOf(T1, 'function Item') + 12)), 'Item component'],
    [W('T1C', 1, 'prop'), E(() => V.selectLines(ed, lineOf(T1, 'type ItemProps'))), 'props'],
    [W('T1C', 1, 'button'), E(() => V.selectLines(ed, lineOf(T1, '<button onClick={onSelect}>'))), 'name button'],
    [W('T1C', 1, 'click'), E(() => V.selectLines(ed, lineOf(T1, 'onSelect={() =>'))), 'onSelect in the map'],
    [W('T1C', 1, 'amount'), E(() => V.selectLines(ed, lineOf(T1, 'placeholder="Amount"') - 1, lineOf(T1, 'placeholder="Amount"') + 3)), 'amount box'],
    [W('T1C', 1, 'own'), E(() => V.selectLines(ed, lineOf(T1, "useState('')", 1))), 'amount state'],
    [W('T1C', 2, 'ShopPanel'), E(() => V.selectLines(ed, lineOf(T1, 'function ShopPanel'), lineOf(T1, 'function ShopPanel') + 11)), 'ShopPanel'],
    [W('T1C', 2, 'own'), E(() => V.selectLines(ed, lineOf(T1, "useState('')", 2))), 'where state'],
    [at('T2', 0) + 6, E(async () => { await V.deselect(ed); await V.scrollTo(ed, 25); }), 'back to the list'],
  ]);
  if (ed) await ed.context().close();
  ed = null;
}

// ================================================================== split screen: editor left, browser right
const runSplit = RUN.some((n) => n !== 'T1');
if (runSplit && !DRY) {
  if (!(await portUp(5173))) {
    log('starting Vite (no T1 run)');
    vite = startProc('npx', ['vite', '--port', '5173', '--strictPort'], {cwd: ws}, path.join(dir, 'vite.log'));
    for (let i = 0; i < 40 && !(await portUp(5173)); i++) await sleep(500);
  }
  ed = await editorPage(ED_SPLIT);
  await openFile(ed, 'App.tsx');
  await palette(ed, 'View: Close Other Editors in Group');
  const sidebar = await ed.locator('.part.sidebar').first().isVisible().catch(() => false);
  if (sidebar) { await ed.keyboard.press('Meta+B'); await sleep(600); }
  const panelOn = await ed.locator('.part.panel').first().isVisible().catch(() => false);
  if (panelOn) { await ed.keyboard.press('Control+Backquote'); await sleep(600); }
  await openBrowser();
}
const prepEditor = async (top = 25) => { await V.deselect(ed); await V.scrollTo(ed, top); await V.glideTo(ed, 640, 600, 200); await V.hideCursor(ed); };
const stateAfterAdd = async () => {
  await reload();
  await sleep(1200);
  await fastType(AMOUNT, 1, '2 kg');
  await fastType(ADD, 0, 'Milk');
  await ap.locator(ADDBTN).click();
  await sleep(300);
  await ap.mouse.move(500, 340);
  await V.hideCursor(ap);
};

if (RUN.includes('A')) {
  const S0 = step('start');
  const S1 = step('a1-index');
  const mapL = lineOf(S0, 'items.map');
  const keyL = lineOf(S1, 'key={index}');
  const shopL = lineOf(S0, 'function ShoppingList');
  await record('A', async () => {
    await setFile('start');
    await reload();
    await sleep(1500);
    await prepEditor();
  }, [
    [W('T2', 2, 'Add', 0), A(() => appHover(ADD)), 'hover Add box'],
    [W('T2', 2, 'rows'), A(() => appHover(nameBtn('Apples'))), 'hover rows'],
    [W('T2', 2, 'panel'), A(() => appHover(WHERE, 0, -40)), 'hover panel'],
    [W('A1', 1, 'reload') - 30, A(() => V.hideCursor(ap)), 'hide page pointer'],
    [W('A1', 1, 'reload') + 4, () => reload(), 'reload'],
    [W('A1', 1, 'reload') + 60, () => measure('A1'), 'measure A1'],
    // A1:3 is long: the pointer shows what the warning talks about (every row; then the ShoppingList component)
    [W('A1', 3, 'row'), A(() => appHover(nameBtn('Rice'))), 'hover Rice (every row)'],
    [W('A1', 3, 'row') + 24, A(() => appHover(nameBtn('Apples'))), 'hover Apples'],
    [W('A1', 3, 'row') + 48, A(() => appHover(nameBtn('Bread'))), 'hover Bread'],
    [W('A1', 3, 'ShoppingList'), E(async () => { await V.scrollTo(ed, shopL - 3); await V.selectLines(ed, shopL, shopL); }), 'select function ShoppingList'],
    [W('A1', 4, 'three'), A(() => appHover(nameBtn('Apples'), 0, 0, 0)), 'hover the rows'],
    [at('A2', 0) + 8, E(async () => { await V.scrollTo(ed, mapL - 3); await V.selectLines(ed, mapL, mapL + 5); }), 'focus map'],
    // A2B: the pointer follows the voice (what you typed; rows by their place; Rice first, then second)
    [W('A2B', 1, 'typed'), A(() => appHover(AMOUNT, 1)), 'hover Apples amount'],
    [W('A2B', 1, 'place'), A(() => appHover(nameBtn('Rice'))), 'hover first place'],
    [W('A2B', 1, 'place') + 22, A(() => appHover(nameBtn('Apples'))), 'hover second place'],
    [W('A2B', 1, 'first'), A(() => appHover(nameBtn('Rice'))), 'hover Rice (first)'],
    [W('A2B', 1, 'second'), A(() => appHover(nameBtn('Apples'), 0, 0, 0)), 'hover second row'],
    [W('A2B', 1, 'right') + 20, A(() => V.hideCursor(ap)), 'hide page pointer'],
    [W('A3', 1, 'map', 1), E(() => V.clickChar(ed, mapL, colOf(S0, mapL, '(item', true))), 'caret after item'],
    [W('A3', 1, 'parameter'), E(() => V.type(ed, ', index')), 'type index param'],
    [W('A3', 1, 'Item'), E(() => V.clickChar(ed, keyL, colOf(S0, keyL, 'item={item}'))), 'caret on Item props'],
    [W('A3', 1, 'key'), E(() => V.type(ed, 'key={index}\n')), 'type key={index}'],
    [W('A3', 2, 'Save'), E(async () => { await V.save(ed); await sleep(900); checkFile('A', 'a1-index'); }), 'save'],
    [W('A3', 2, 'old'), () => measure('A3'), 'measure A3 old warning'],
    [W('A3', 2, 'reload') - 24, A(() => V.hideCursor(ap)), 'hide page pointer'],
    [W('A3', 2, 'reload') + 4, () => reload(), 'reload'],
    [W('A3', 2, 'reload') + 60, () => measure('A3b'), 'measure A3 clean'],
  ]);
}

if (RUN.includes('B1')) {
  const S1 = step('a1-index');
  const keyL = lineOf(S1, 'key={index}');
  await record('B1', async () => {
    await setFile('a1-index');
    await reload();
    await sleep(1500);
    await prepEditor();
    await ap.mouse.move(480, 330);
    await V.hideCursor(ap);
  }, [
    [W('B1', 1, 'click'), A(() => appClick(AMOUNT, 1)), 'click Apples amount'],
    [W('B1', 1, 'type'), A(() => V.type(ap, '2 kg')), 'type 2 kg'],
    [W('B1', 2, 'type') - 6, A(() => appClick(ADD)), 'click Add box'],
    [W('B1', 2, 'Milk'), A(() => V.type(ap, 'Milk')), 'type Milk'],
    [at('B2', 0) + 8, E(() => V.selectLines(ed, keyL)), 'focus key={index}'],
    [at('B2', 1) + 10, A(() => appHover(ADDBTN, 0, 30, 34)), 'wait near Add to top'],
    [W('B3', 0, 'top') - 14, A(() => appHover(ADDBTN)), 'onto Add to top'],
    [W('B3', 0, 'top'), A(() => appClick(ADDBTN)), 'click Add to top'],
    [W('B3', 0, 'top') + 25, () => measure('B3'), 'measure B3'],
  ]);
}

if (RUN.includes('B5')) {
  const S1 = step('a1-index');
  const mapL = lineOf(S1, 'items.map');
  const keyL = lineOf(S1, 'key={index}');
  await record('B5', async () => {
    await setFile('a1-index');
    await stateAfterAdd();
    await prepEditor();
  }, [
    [W('B5', 1, 'change'), E(() => V.selectChars(ed, keyL, colOf(S1, keyL, 'index'), colOf(S1, keyL, 'index', true))), 'select index'],
    [W('B5', 1, 'to'), E(() => V.type(ed, 'item.id')), 'type item.id'],
    [W('B5', 1, 'remove'), E(async () => { await V.selectChars(ed, mapL, colOf(S1, mapL, ', index'), colOf(S1, mapL, ', index', true)); await sleep(250); await ed.keyboard.press('Backspace'); }), 'remove index param'],
    [W('B5', 1, 'Save'), E(async () => { await V.save(ed); await sleep(900); checkFile('B5', 'b1-id'); }), 'save'],
    [W('B5', 1, 'reload') - 24, A(() => V.hideCursor(ap)), 'hide page pointer'],
    [W('B5', 1, 'reload') + 4, () => reload(), 'reload'],
    [W('B5', 2, 'Type', 0), A(async () => { await appClick(AMOUNT, 1); await V.type(ap, '2 kg'); }), '2 kg in Apples'],
    [W('B5', 2, 'Type', 1), A(async () => { await appClick(ADD); await V.type(ap, 'Milk'); }), 'Milk'],
    [W('B5', 2, 'click'), A(() => appHover(ADDBTN)), 'onto Add to top'],
    [W('B5', 2, 'top'), A(() => appClick(ADDBTN)), 'click Add to top'],
    [W('B5', 2, 'top') + 25, () => measure('B5'), 'measure B5'],
  ]);
}

if (RUN.includes('B7')) {
  const S2 = step('b1-id');
  await record('B7', async () => {
    await setFile('b1-id');
    await stateAfterAdd();
    await prepEditor();
  }, [
    [at('B7', 0) + 8, E(() => V.selectLines(ed, lineOf(S2, 'key={item.id}'))), 'focus key={item.id}'],
  ]);
}

if (RUN.includes('C')) {
  const S2 = step('b1-id');
  const S3 = step('c1-random');
  const S4 = step('c2-name');
  const keyL = lineOf(S2, 'key={item.id}');
  const sel = (text, needle) => V.selectChars(ed, keyL, colOf(text, keyL, needle), colOf(text, keyL, needle, true));
  await record('C', async () => {
    await setFile('b1-id');
    await stateAfterAdd();
    await prepEditor();
  }, [
    [W('C1', 1, 'math'), E(() => V.selectLines(ed, keyL)), 'focus key'],
    [W('C1', 2, 'Change'), E(() => sel(S2, 'item.id')), 'select item.id'],
    [W('C1', 2, 'to'), E(() => V.type(ed, 'Math.random()')), 'type Math.random()'],
    [W('C1', 2, 'save'), E(async () => { await V.save(ed); await sleep(900); checkFile('C', 'c1-random'); }), 'save'],
    [W('C1', 2, 'Reload') - 24, A(() => V.hideCursor(ap)), 'hide page pointer'],
    [W('C1', 2, 'Reload') + 4, () => reload(), 'reload'],
    [W('C1', 3, 'Type'), A(async () => { await appClick(AMOUNT, 1); await V.type(ap, '2 kg'); }), '2 kg in Apples'],
    [at('C2', 0) + 8, E(() => V.selectLines(ed, keyL)), 'focus Math.random()'],
    [W('C2', 0, 'click'), A(() => appHover(ADD)), 'wait on the Add box'],
    [W('C3', 0, 'M') - 10, A(() => appClick(ADD)), 'click Add box'],
    [W('C3', 0, 'M'), A(() => V.type(ap, 'M')), 'type M'],
    [W('C3', 0, 'M') + 20, () => measure('C3'), 'measure C3'],
    [W('C3', 2, 'text'), E(() => V.selectLines(ed, lineOf(S3, "const [text"))), 'text state'],
    [W('C3', 2, 'math'), E(() => V.selectLines(ed, keyL)), 'Math.random() again'],
    [W('C3B', 2, 'own'), E(() => V.selectLines(ed, lineOf(S3, "useState('')", 1))), 'amount state in Item'],
    [W('C4', 0, 'Change'), E(() => sel(S3, 'Math.random()')), 'select Math.random()'],
    [W('C4', 0, 'to', 1), E(() => V.type(ed, 'item.name')), 'type item.name'],
    [W('C4', 0, 'save'), E(async () => { await V.save(ed); await sleep(900); checkFile('C', 'c2-name'); }), 'save'],
    [W('C4', 1, 'delete'), A(async () => { await appClick(ADD, 0, 120); await sleep(200); await ap.keyboard.press('End'); await ap.keyboard.press('Backspace'); }), 'delete M'],
    [W('C4', 1, 'type'), A(() => V.type(ap, 'Rice')), 'type Rice'],
    [W('C4', 1, 'click'), A(() => appHover(ADDBTN)), 'onto Add to top'],
    [W('C4', 1, 'top'), A(() => appClick(ADDBTN)), 'click Add to top'],
    [W('C4', 1, 'top') + 30, () => measure('C4'), 'measure C4'],
    [W('C5', 3, 'Change'), E(() => sel(S4, 'item.name')), 'select item.name'],
    [W('C5', 3, 'item', 1), E(() => V.type(ed, 'item.id')), 'type item.id'],
    [W('C5', 3, 'Save'), E(async () => { await V.save(ed); await sleep(900); checkFile('C', 'c3-id'); }), 'save'],
    [W('C5', 3, 'reload') - 24, A(() => V.hideCursor(ap)), 'hide page pointer'],
    [W('C5', 3, 'reload') + 4, () => reload(), 'reload'],
    [W('C5', 3, 'reload') + 60, () => measure('C5'), 'measure C5'],
    [W('C5B', 0, 'handle'), E(() => V.selectLines(ed, lineOf(S2, 'function handleAdd'), lineOf(S2, 'function handleAdd') + 3)), 'handleAdd'],
    [W('C5B', 0, 'crypto'), E(() => V.selectLines(ed, lineOf(S2, 'crypto.randomUUID'))), 'randomUUID'],
    [W('C5B', 1, 'inside'), E(() => V.selectLines(ed, keyL)), 'the key in the render'],
  ]);
}

if (RUN.includes('D')) {
  const S5 = step('c3-id');
  const panelL = lineOf(S5, '<ShopPanel');
  await record('D', async () => {
    await setFile('c3-id');
    await reload();
    await sleep(1500);
    await prepEditor();
    await measure('D1');
    await ap.mouse.move(480, 200);
    await V.hideCursor(ap);
  }, [
    [W('D1', 1, 'panel'), A(() => appHover(WHERE, 0, -60, 30)), 'point at the panel'],
    [at('D1', 2) + 6, E(() => V.selectLines(ed, panelL)), 'focus <ShopPanel>'],
    [W('D1', 2, 'own'), E(() => V.selectLines(ed, lineOf(S5, "useState('')", 2))), 'where state'],
    [W('D1', 2, 'type'), A(async () => { await appClick(WHERE); await V.type(ap, 'corner shop'); }), 'type corner shop'],
    [at('D2', 0) + 6, E(async () => { await V.deselect(ed); await V.scrollTo(ed, 25); }), 'back to the list'],
    [W('D2', 0, 'click'), A(() => appHover(nameBtn('Apples'))), 'wait on Apples'],
    [W('D3', 0, 'Apples'), A(() => appClick(nameBtn('Apples'))), 'click Apples'],
    [W('D3', 0, 'Apples') + 20, () => measure('D3'), 'measure D3'],
    [W('D3', 2, 'ShopPanel'), E(() => V.selectLines(ed, panelL)), 'focus <ShopPanel>'],
    [W('D4', 0, 'add'), E(() => V.clickChar(ed, panelL, colOf(S5, panelL, '<ShopPanel', true))), 'caret after <ShopPanel'],
    [W('D4', 0, 'equals'), E(() => V.type(ed, ' key={selected.id}')), 'type key'],
    [W('D4', 0, 'Save'), E(async () => { await V.save(ed); await sleep(900); checkFile('D', 'end'); }), 'save'],
    [W('D4', 0, 'Save') + 45, () => measure('D4a'), 'measure D4 after save'],
    [W('D4', 2, 'Rice'), A(() => appClick(nameBtn('Rice'))), 'click Rice'],
    [W('D4', 2, 'type'), A(async () => { await appClick(WHERE); await V.type(ap, 'corner shop'); }), 'type corner shop'],
    [W('D4', 2, 'Apples'), A(() => appClick(nameBtn('Apples'))), 'click Apples'],
    [W('D4', 2, 'Apples') + 20, () => measure('D4b'), 'measure D4 Apples'],
    [W('D4', 4, 'Rice'), A(() => appHover(nameBtn('Rice'))), 'wait on Rice'],
    [W('D4B', 0, 'Rice'), A(() => appClick(nameBtn('Rice'))), 'click Rice'],
    [W('D4B', 0, 'Rice') + 20, () => measure('D4c'), 'measure D4B'],
  ]);
}

// ---------------------------------------------------------------- finish: copy clips, write rec.json, stop what we started
if (DRY) { log('dry run done'); process.exit(0); }
await browser.close();
if (vite) vite.kill();
cs.kill();
const pub = `${root}/video/public/lessons/${ID}-rec`;
fs.mkdirSync(pub, {recursive: true});
for (const f of fs.readdirSync(out)) if (f.endsWith('.mp4') && RUN.some((n) => f.startsWith(`${ID}-${n}-`))) fs.copyFileSync(path.join(out, f), path.join(pub, f));
fs.writeFileSync(recPath, JSON.stringify(manifest, null, 1));
log(`done: ${RUN.join(',')}; problems: ${manifest.problems.length ? manifest.problems.join(' / ') : 'none'}`);
