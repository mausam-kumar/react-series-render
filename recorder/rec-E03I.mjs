// E03I "Why React needs keys", LIVE-CODING version (owner 2026-12-29): the code is typed on screen in real VS Code
// (code-server), in step with the voice, and the app runs in real Chrome with real Chrome DevTools. Headless, never on the
// owner's screen. Sharp: one real device scale (launch({dsf})) for every surface of the split view.
//
// Usage: node rec-E03I.mjs <repoRoot> <scratchDir> [SEG,SEG,...] [--dry | --fast | --calibrate] [--timing DIR] [--test]
//   --dry        no browser: builds every step, checks every cue word, checks that the code at each save equals its
//                steps-live file byte for byte, plans the silent gaps (sync.mjs) and writes DIR/gaps.json.
//   --fast       real editor + browser, no waiting, no recording: every save is compared with its steps-live file on disk.
//   --calibrate  real typing speed, no recording: writes <scratchDir>/typing-cal.json (real time of each typing step), which
//                the gap plan then uses instead of the model.
//   --timing DIR timing.json / words.json / wordtimes.json from DIR (default video/src/lessons/E03I).
//   --test       the test ports (18499 / 9399 / 5199), so a real recording elsewhere is never touched.
// Frames: cues are VOICE frames; the recording runs in VIDEO frames = shift(voice frame) (the voice + the silent gaps).
// Writes clips to <scratchDir>/out → video/public/lessons/E03I-rec/, and video/src/lessons/E03I/rec.json.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync, spawnSync} from 'node:child_process';
import {launch, CURSOR_SCRIPT, Screencast, runTimeline, sleep, startProc} from './lib.mjs';
import {loadCues} from './cues.mjs';
import {startCodeServer, freshWorkspace, portUp} from './session.mjs';
import {planGaps, makeShift, quietPoints} from './sync.mjs';
import * as V from './vscode.mjs';

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const DRY = flag('--dry');
const FAST = flag('--fast');
const CAL = flag('--calibrate');
const TEST = flag('--test');
const ti = args.indexOf('--timing');
const pos = args.filter((a, i) => !a.startsWith('--') && !(ti >= 0 && i === ti + 1));
const [root, dir, only] = pos;
const ID = 'E03I';
const FPS = 30;
const TDIR = ti >= 0 ? args[ti + 1] : `${root}/video/src/lessons/${ID}`;
const PORTS = TEST ? {cs: 18499, chrome: 9399, vite: 5199} : {cs: 18443, chrome: 9333, vite: 5173};
const out = path.join(dir, 'out');
fs.mkdirSync(out, {recursive: true});
const ws = path.join(dir, 'ws', 'shopping-list');
const LIVE = `${root}/lessons/${ID}/steps-live`;
const PAUSE_BEATS = [['A5', 1, 'A6'], ['C2', 1, 'C3'], ['D3', 1, 'D4'], ['D5', 4, 'D6']];
const T = loadCues(root, ID, {dir: TDIR, pauses: PAUSE_BEATS.map(([s, b]) => `${s}:${b}`)});
const {at, end} = T;
const W = (id, b, word, nth = 0, endOf = false) => T.cue(id, b, word, nth, endOf);
const t0 = Date.now();
const log = (m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0).padStart(5)}s] ${m}`);
const step = (name) => fs.readFileSync(`${LIVE}/${name}/App.tsx`, 'utf8');

// ---------------------------------------------------------------- sizes: ONE device scale for the whole split view
const DSF = 1110 / 800;
const ED = {w: 1110, h: 966, vw: 800, vh: 696}; // 800 CSS px: about 60 characters at font 20 before a line wraps
const APP = {w: 758, h: 512, vw: 546, vh: 369};
const DT = {w: 758, h: 340, vw: 546, vh: 245};
const WRAP_COLS = 58;

// ---------------------------------------------------------------- the editor model: every edit, planned on the text
let cur = step('L01-start');
const lines = () => cur.split('\n');
const ind = (l) => l.match(/^ */)[0].length;
const findLine = (needle, nth = 0) => {
  if (needle === 'LAST') { const ls = lines(); let n = ls.length; while (n > 1 && !ls[n - 1].trim()) n--; return n; }
  const ls = lines();
  let k = -1;
  for (let i = 0; i < ls.length; i++) if (ls[i].includes(needle) && ++k === nth) return i + 1;
  throw new Error(`no line with ${JSON.stringify(needle)} #${nth}`);
};
const lineText = (n) => lines()[n - 1];
function setLines(ls) { cur = ls.join('\n'); }
// chars and lines a typing step has, for the time model
const typedSize = (ls) => ({chars: ls.reduce((a, l) => a + l.trim().length, 0), lines: ls.length, spaces: ls.reduce((a, l) => a + (l.trim().match(/ /g) || []).length, 0)});

// Edits. Each returns {size, run(p, cps, rng)} and changes `cur` now (so the next edit sees the new text).
function opInsertAfter(needle, block, nth = 0) {
  const n = findLine(needle, nth);
  const inh = ind(lineText(n));
  const col = lineText(n).length;
  const ls = lines();
  ls.splice(n, 0, ...block);
  setLines(ls);
  return {what: `insert ${block.length} lines after line ${n}`, line: n, size: typedSize(block),
    run: async (p, cps, rng) => { await V.clickChar(p, n, col); setTimeout(() => V.hideCursor(p), 450); await sleep(150); await typeLines(p, ['', ...block], inh, cps, rng); }};
}
function opInsertTop(block) {
  const ls = lines();
  ls.splice(0, 0, ...block);
  setLines(ls);
  return {what: `insert ${block.length} lines at the top`, line: 1, size: typedSize(block),
    run: async (p, cps, rng) => {
      // make the empty lines first, then type in them: the old first line never sits next to the typing
      await V.clickChar(p, 1, 0); setTimeout(() => V.hideCursor(p), 450); await sleep(150);
      for (let i = 0; i < block.length; i++) await p.keyboard.press('Enter');
      for (let i = 0; i < block.length; i++) await p.keyboard.press('ArrowUp');
      await sleep(120);
      for (let i = 0; i < block.length; i++) {
        if (block[i]) await typeLines(p, [block[i]], 0, cps, rng);
        if (i < block.length - 1) { await p.keyboard.press('ArrowDown'); await p.keyboard.press('Home'); }
      }
    }};
}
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
      await V.selectChars(p, n, c0, c1);
      await sleep(350);
      if (!newText) { await p.keyboard.press('Backspace'); return; }
      await typeLines(p, parts, inh, cps, rng);
    }};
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
    run: async (p, cps, rng) => { await V.clickChar(p, n, c); setTimeout(() => V.hideCursor(p), 450); await sleep(200); await typeLines(p, [text], ind(l), cps, rng); }};
}

function opBoth(a, b) {
  return {what: `${a.what}; ${b.what}`, line: a.line, size: {chars: a.size.chars + b.size.chars, lines: a.size.lines + b.size.lines + 1, spaces: a.size.spaces + b.size.spaces},
    run: async (p, cps, rng) => { await a.run(p, cps, rng); await sleep(250); await b.run(p, cps, rng); }};
}

// Live typing (same rules as V.typeFile, tested byte-equal): lines[0] is typed at the caret; every next line: Enter (VS
// Code keeps the indent of the line before: autoIndent 'keep'), then only the indent difference, then the text. A seeded
// random rhythm, so a step takes the same time in the calibration and in the recording.
const rngOf = (label) => { let a = 0; for (const ch of label) a = (Math.imul(a ^ ch.charCodeAt(0), 2654435761) >>> 0); return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
async function typeLines(p, ls, inherited, cps, rng) {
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
    }
    if (quick) { if (text) await p.keyboard.type(text); continue; }
    for (const ch of text) { await p.keyboard.type(ch); await sleep((1000 / cps) * (0.6 + rng() * 0.8) + (ch === ' ' ? 20 : 0)); }
  }
}
// The time model of a typing step, in seconds (the calibration file replaces it per step).
const typeSec = (size, cps) => 0.8 + size.chars * (1 / cps + 0.006) + size.spaces * 0.02 + size.lines * 0.34;
const CALFILE = path.join(dir, 'typing-cal.json');
const CALDATA = fs.existsSync(CALFILE) ? JSON.parse(fs.readFileSync(CALFILE, 'utf8')) : {};

// ---------------------------------------------------------------- steps
// A step: {seg, cue (voice frame), lead (frames before the cue it starts: a click lands ON the cue word), est (frames),
// label, run, kind}. Typing steps choose their speed: 'talk' (the voice explains it: 11–17 chars/s) or 'silent'
// (20–25 chars/s, with a short label on screen), fitted to the time until `until` (default: the next step's cue).
const STEPS = [];
const problems = [];
const notes = [];
let SEG = null;
const add = (s) => { STEPS.push({seg: SEG, lead: 0, ...s}); return s; };
const SPEED = {talk: [11, 17], fast: [16, 24], silent: [22, 30], quick: [18, 32]};
function type(cue, label, op, {mode = 'talk', until = null, show = null} = {}) {
  return add({cue, label, kind: 'type', op, mode, until, show, est: 0});
}
const ed = {p: null};
const app = {p: null, dp: null};
const E = (fn) => async () => { if (app.p) await V.hideCursor(app.p); await fn(); if (ed.p) await V.hideCursor(ed.p); }; // the pointer never rests on the code
const A = (fn) => async () => { if (ed.p) await V.hideCursor(ed.p); await fn(); };
const focus = (cue, label, needle, extra = 0, nth = 0, tol = 12) => {
  const a = findLine(needle, nth);
  return add({cue, tol, label, kind: 'focus', est: 24, run: E(() => V.selectLines(ed.p, a, a + extra))});
};
const unfocus = (cue, label = 'unfocus') => add({cue, tol: 30, label, kind: 'focus', est: 4, run: E(() => V.deselect(ed.p))});
const saveStep = (cue, want, label = 'save') => (cur === step(want) ? log(`plan: the code at ${label} ${cue} = steps-live/${want} ✓`) : problems.push(`the code at the save ${cue} is not steps-live/${want}`), add({cue, label, kind: 'save', want, est: 30, run: E(async () => { await V.save(ed.p); await sleep(700); checkFile(want); })}));
const RELOADS = [];
const reload = (cue, label = 'reload', tol = 6) => { RELOADS.push(cue); return add({cue, label, kind: 'reload', tol, est: 36, run: async () => { await V.hideCursor(app.p); await app.p.reload(); }}); };
const measureAt = (cue, name) => add({cue, label: `measure ${name}`, kind: 'measure', est: 3, run: () => measure(name)});
// browser: the click lands on the cue (the pointer glides ~0.5 s first)
const nameBtn = (text) => `li button:text-is("${text}")`;
const AMOUNT = 'li input';
const ADD = '.add input';
const ADDBTN = '.add button';
const WHERE = 'section input';
const clickAt = (cue, label, sel, nth = 0, dx = 0) => add({cue, lead: 15, tol: 15, label, kind: 'click', est: 22, run: A(() => appClick(sel, nth, dx))});
const hoverAt = (cue, label, sel, nth = 0) => add({cue, lead: 12, tol: 15, label, kind: 'hover', est: 16, run: A(() => appHover(sel, nth))});
const typeApp = (cue, label, text, cps = 8) => add({cue, tol: 18, label, kind: 'appType', est: Math.round((text.length / cps + 0.3) * FPS), run: A(() => V.type(app.p, text, cps))});

// ======================================================================= the video, scene by scene (voice cues)
const SEGS = {};
const seg = (name, a, b, fn) => { SEG = name; SEGS[name] = {a, b}; fn(); SEG = null; };
const LIST = (a, b, c) => [`    { id: 'rice', name: 'Rice' },`, `    { id: 'apples', name: 'Apples' },`, `    { id: 'bread', name: 'Bread' },`].slice(a, b ?? c);

seg('SA', at('L1', 0) - 15, end('A6B') + 15, () => {
  // L1: the starter (L01-start); point at the heading
  focus(W('L1', 0, 'heading'), 'the heading', '<h1>');
  unfocus(W('L1', 0, 'build'));
  // L2: data
  // L2 (sync audit 2026-12-30): nothing is typed while the voice explains the data; a small note shows it instead
  add({cue: W('L2', 0, 'Each'), label: 'label: Food = id + name', kind: 'label', est: 0, show: 'Food: id + name', showUntil: W('L2', 0, 'define'), run: async () => {}});
  type(W('L2', 0, 'define'), 'type Food', opInsertTop(['type Food = { id: string; name: string }', '']), {until: at('L2', 1)});
  type(at('L2', 1) - 10, 'import useState', opInsertTop([`import { useState } from 'react'`, '']), {mode: 'quick', show: 'import useState', until: W('L2', 1, 'keep')});
  type(W('L2', 1, 'state'), 'items state', opInsertAfter('function ShoppingList() {', [
    '  const [items] = useState<Food[]>([', ...LIST(0, 3), '  ])']), {mode: 'quick', until: end('L2')});
  // L3: the list
  type(at('L3', 0) + 4, 'the ul + map', opInsertAfter('<h1>Shopping list</h1>', [
    '      <ul>', '        {items.map((item) => (', '          <li>{item.name}</li>', '        ))}', '      </ul>']), {until: W('L3', 1, 'save')});
  saveStep(W('L3', 1, 'save', 0, true), 'L02-list');
  measureAt(W('L3', 1, 'showing'), 'L3');
  focus(W('L3', 1, 'ShoppingList'), 'ShoppingList renders', 'function ShoppingList() {');
  unfocus(W('L3', 1, 'commit'));
  // A1: the console (the composition slides DevTools in on "console")
  measureAt(W('A1', 0, 'console') + 20, 'A1');
  // A3: the Item component
  type(W('A3', 1, 'Item'), 'Item component', opInsertAfter('LAST', [
    '', 'type ItemProps = { item: Food }', '', 'function Item({ item }: ItemProps) {', '  return (', '    <li>', '      <span>{item.name}</span>', '    </li>', '  )', '}']), {mode: 'fast', until: at('A3', 2)});
  type(at('A3', 2) + 3, 'amount state', opInsertAfter('function Item({ item }: ItemProps) {', [`  const [amount, setAmount] = useState('')`]), {until: W('A3', 2, 'input')});
  type(W('A3', 2, 'input'), 'Amount input', opInsertAfter('<span>{item.name}</span>', [
    '      <input', '        placeholder="Amount"', '        value={amount}', '        onChange={(e) => setAmount(e.target.value)}', '      />']), {mode: 'silent', until: W('A3', 2, 'inside', 1), show: 'an Amount box'});
  focus(W('A3', 2, 'inside', 1), 'focus amount state', 'const [amount, setAmount]');
  add({cue: W('A3', 2, 'inside', 1), label: 'label: each row\'s own state', kind: 'label', est: 0, show: "each row's own state", showUntil: W('A3', 2, 'map'), run: async () => {}});
  type(W('A3', 2, 'map'), 'map returns Item', opReplace('          <li>{item.name}</li>', '<li>{item.name}</li>', '<Item item={item} />'), {until: end('A3')});
  // A4: the Add box (typed fast, short labels), handleAdd, setItems; save + reload
  type(W('A4', 0, 'add', 1), 'Add box + button', opInsertAfter('<h1>Shopping list</h1>', [
    '      <div className="add">', '        <input', '          placeholder="Add an item"', '          value={text}', '          onChange={(e) => setText(e.target.value)}', '        />',
    '        <button onClick={handleAdd}>Add to top</button>', '      </div>']), {mode: 'silent', until: W('A4', 0, 'text'), show: 'Add box + "Add to top" button'});
  type(W('A4', 0, 'text'), 'text state', opInsertAfter('  ])', [`  const [text, setText] = useState('')`]), {mode: 'silent', show: 'Add box text = state', until: at('A4', 1)});
  type(W('A4', 1, 'handle'), 'handleAdd', opInsertAfter(`const [text, setText]`, ['', '  function handleAdd() {', '    const item = { id: crypto.randomUUID(), name: text }', '    setItems([item, ...items])', '  }']),
    {mode: 'silent', show: 'new item first', until: W('A4', 1, 'generates')});
  focus(W('A4', 1, 'generates'), 'focus randomUUID', 'crypto.randomUUID()');
  type(W('A4', 1, 'set'), 'setItems', opInsertAt('const [items] = useState', 'const [items', ', setItems'), {mode: 'silent', show: 'to change the list', until: end('A4')});
  saveStep(W('A4', 2, 'save', 0, true), 'L04-add');
  reload(W('A4', 2, 'reload', 0, true));
  measureAt(W('A4', 2, 'reload', 0, true) + 45, 'A4');
  // A5: the test; ⏸
  clickAt(W('A5', 0, 'type', 0), 'click Apples amount', AMOUNT, 1);
  typeApp(W('A5', 0, 'two'), 'type 2 kg', '2 kg');
  clickAt(W('A5', 0, 'type', 1), 'click Add box', ADD);
  typeApp(W('A5', 0, 'Milk'), 'type Milk', 'Milk');
  hoverAt(W('A5', 0, 'click'), 'wait on Add to top', ADDBTN);
  // A6: the click
  clickAt(W('A6', 0, 'top'), 'click Add to top', ADDBTN);
  measureAt(W('A6', 0, 'top') + 20, 'A6');
  // A6B: focus on the map (the diagram is drawn beside it)
  focus(at('A6B', 0) + 6, 'focus the map', 'items.map', 2);
  unfocus(end('A6B') - 6);
});

seg('SB1', at('B1', 0) - 15, end('B1') + 15, () => {
  type(at('B1', 2) + 6, 'index + key={index}', opBoth(opInsertAt('items.map', '(item', ', index'),
    opReplace('<Item item={item} />', ' item={item} />', '\n            key={index}\n            item={item}\n          />')), {mode: 'fast', until: W('B1', 2, 'Notice')});
  focus(W('B1', 2, 'Notice'), 'focus <Item key>', '          <Item', 3, 0, 50);
  saveStep(W('B1', 3, 'save') - 6, 'L05-index');
  reload(W('B1', 3, 'reload', 0, true));
  measureAt(W('B1', 3, 'reload', 0, true) + 45, 'B1a');
  clickAt(W('B1', 3, 'type'), 'click Apples amount', AMOUNT, 1);
  typeApp(W('B1', 3, 'two') + 6, 'type 2 kg', '2 kg');
  clickAt(W('B1', 3, 'Milk'), 'click Add box', ADD);
  typeApp(W('B1', 3, 'Milk') + 4, 'type Milk', 'Milk');
  clickAt(W('B1', 3, 'top'), 'click Add to top', ADDBTN);
  measureAt(W('B1', 3, 'top') + 20, 'B1b');
});

seg('SB3', at('B3', 0) - 15, end('B3') + 15, () => {
  type(W('B3', 2, 'replace'), 'key={item.id} + remove index', opBoth(opReplace('key={index}', 'index', 'item.id'), opReplace('items.map', ', index', '')), {until: W('B3', 2, 'save')});
  saveStep(W('B3', 2, 'save', 0, true), 'L06-id');
  reload(W('B3', 2, 'reload', 0, true));
  clickAt(W('B3', 2, 'type'), 'click Apples amount', AMOUNT, 1);
  typeApp(W('B3', 2, 'two') + 6, 'type 2 kg', '2 kg');
  clickAt(W('B3', 2, 'Milk'), 'click Add box', ADD);
  typeApp(W('B3', 2, 'Milk') + 4, 'type Milk', 'Milk');
  clickAt(W('B3', 2, 'top'), 'click Add to top', ADDBTN);
  measureAt(W('B3', 2, 'top') + 20, 'B3');
});

seg('SB5', at('B5', 0) - 15, end('B5') + 15, () => {
  focus(at('B5', 0) + 6, 'focus key={item.id}', 'key={item.id}');
  unfocus(end('B5') - 6);
});

seg('SC', at('C1', 0) - 15, end('C5') + 15, () => {
  type(at('C1', 2) - 4, 'key={Math.random()}', opReplace('key={item.id}', 'item.id', 'Math.random()'), {until: W('C1', 2, 'and')});
  saveStep(W('C1', 2, 'reload') - 16, 'L07-random', 'save (silent)'); // right after "…math dot random,"
  reload(W('C1', 2, 'reload', 0, true), 'reload', 18);
  clickAt(W('C1', 2, 'type'), 'click Apples amount', AMOUNT, 1);
  typeApp(W('C1', 2, 'two') + 6, 'type 2 kg', '2 kg');
  measureAt(W('C1', 2, 'fine'), 'C1');
  focus(end('C1') - 24, 'focus Math.random()', 'key={Math.random()}');
  clickAt(W('C2', 0, 'click'), 'click Add box', ADD);
  typeApp(W('C3', 0, 'M'), 'type M', 'M');
  measureAt(W('C3', 0, 'M') + 15, 'C3');
  focus(W('C3', 2, 'text'), 'focus text state', 'const [text, setText]');
  focus(W('C3', 2, 'math'), 'focus Math.random()', 'key={Math.random()}');
  focus(W('C3', 5, 'amount'), 'focus amount state', 'const [amount, setAmount]');
  type(W('C4', 0, 'change'), 'key={item.name}', opReplace('key={Math.random()}', 'Math.random()', 'item.name'), {until: W('C4', 0, 'save')});
  saveStep(W('C4', 0, 'save', 0, true), 'L08-name');
  measureAt(W('C4', 0, 'save', 0, true) + 30, 'C4a');
  add({cue: W('C4', 1, 'delete'), lead: 15, label: 'delete M', kind: 'click', est: 30, run: A(async () => { await appClick(ADD, 0, 120); await sleep(150); await app.p.keyboard.press('End'); await sleep(200); await app.p.keyboard.press('Backspace'); })});
  typeApp(W('C4', 2, 'type'), 'type Rice', 'Rice');
  clickAt(W('C4', 2, 'top'), 'click Add to top', ADDBTN);
  measureAt(W('C4', 2, 'top') + 30, 'C4b');
  type(W('C5', 3, 'use'), 'key={item.id}', opReplace('key={item.name}', 'item.name', 'item.id'), {until: W('C5', 3, 'save')});
  saveStep(W('C5', 3, 'save', 0, true), 'L09-id');
  reload(W('C5', 3, 'reload', 0, true));
  measureAt(W('C5', 3, 'reload', 0, true) + 45, 'C5');
  focus(W('C5', 4, 'handle'), 'focus handleAdd', 'function handleAdd()', 3);
  focus(W('C5', 4, 'crypto'), 'focus randomUUID', 'crypto.randomUUID()');
  unfocus(end('C5') - 6);
});

seg('SD', at('D1', 0) - 15, end('D6') + 15, () => {
  type(W('D1', 3, 'state'), 'selectedId state', opInsertAfter(`const [text, setText]`, [`  const [selectedId, setSelectedId] = useState('rice')`]), {until: W('D1', 3, 'find')});
  type(W('D1', 3, 'find'), 'selected = find', opInsertAfter('const [selectedId', ['  const selected =', '    items.find((i) => i.id === selectedId) ?? items[0]']), {until: at('D1', 4)});
  // the gap for this typing goes at the sentence end ("…called on select."), never inside the sentence
  type(W('D1', 4, "that's"), 'onSelect in the map', opInsertAfter('            item={item}', ['            onSelect={() => setSelectedId(item.id)}']), {mode: 'fast', until: W('D1', 4, 'then')});
  type(W('D1', 4, 'then'), 'name button', opReplace('<span>{item.name}</span>', '<span>{item.name}</span>', '<button onClick={onSelect}>{item.name}</button>'), {mode: 'fast', until: W('D1', 4, 'stores')});
  type(W('D1', 4, 'stores'), 'onSelect prop + param', opBoth(opInsertAt('type ItemProps', 'item: Food', '; onSelect: () => void'), opInsertAt('function Item({ item', '{ item', ', onSelect')), {mode: 'silent', until: end('D1'), show: 'onSelect in the props'});
  type(W('D2', 0, 'ShopPanel'), 'ShopPanel', opInsertAfter('LAST', ['', 'function ShopPanel({ item }: { item: Food }) {', '  return (', '    <section>', '      <span>Where to buy {item.name}?</span>']), {mode: 'fast', until: W('D2', 0, 'input')});
  type(W('D2', 0, 'input'), 'ShopPanel input', opInsertAfter('Where to buy {item.name}?', ['      <input', '        value={where}', '        onChange={(e) => setWhere(e.target.value)}', '      />', '    </section>', '  )', '}']), {mode: 'silent', until: at('D2', 1)});
  type(W('D2', 1, 'own'), 'where state', opInsertAfter('function ShopPanel', [`  const [where, setWhere] = useState('')`]), {until: W('D2', 1, 'add')});
  type(W('D2', 1, 'add'), '<ShopPanel /> under the list', opInsertAfter('      </ul>', ['      <ShopPanel item={selected} />']), {until: W('D2', 2, 'save')});
  saveStep(W('D2', 2, 'save', 0, true), 'L10-panel');
  measureAt(W('D2', 2, 'showing'), 'D2');
  clickAt(W('D3', 0, 'type'), 'click the panel box', WHERE);
  typeApp(W('D3', 0, 'city'), 'type city market', 'city market');
  hoverAt(W('D3', 1, 'click'), 'wait on Apples', nameBtn('Apples'));
  clickAt(W('D4', 0, 'Apples'), 'click Apples', nameBtn('Apples'));
  measureAt(W('D4', 0, 'Apples') + 20, 'D4');
  focus(W('D4', 2, 'ShopPanel'), 'focus <ShopPanel>', '<ShopPanel item={selected} />');
  type(W('D5', 0, 'key', 0), 'key={selected.id}', opInsertAt('<ShopPanel item={selected} />', '<ShopPanel', ' key={selected.id}'), {until: at('D5', 1)});
  saveStep(W('D5', 1, 'save', 0, true), 'L11-end');
  measureAt(W('D5', 1, 'empty'), 'D5a');
  clickAt(W('D5', 3, 'Rice'), 'click Rice', nameBtn('Rice'));
  clickAt(W('D5', 3, 'type'), 'click the panel box', WHERE);
  typeApp(W('D5', 3, 'city'), 'type city market', 'city market');
  clickAt(W('D5', 3, 'Apples'), 'click Apples', nameBtn('Apples'));
  measureAt(W('D5', 3, 'Apples') + 20, 'D5b');
  hoverAt(W('D5', 4, 'click'), 'wait on Rice', nameBtn('Rice'));
  clickAt(W('D6', 0, 'Rice'), 'click Rice', nameBtn('Rice'));
  measureAt(W('D6', 0, 'Rice') + 20, 'D6');
  unfocus(end('D6') - 6);
});

// ---------------------------------------------------------------- checks on the plan (no browser)
if (cur !== step('L11-end')) problems.push('the edits do not end at L11-end');
for (const n of fs.readdirSync(LIVE).filter((f) => /^L\d/.test(f))) for (const [i, l] of step(n).split('\n').entries()) if (l.length > WRAP_COLS) problems.push(`${n} line ${i + 1} is ${l.length} chars: wraps in the split editor`);
for (let i = 1; i < STEPS.length; i++) if (STEPS[i].seg === STEPS[i - 1].seg && STEPS[i].cue < STEPS[i - 1].cue) problems.push(`ORDER ${STEPS[i].label} (${STEPS[i].cue}) before ${STEPS[i - 1].label} (${STEPS[i - 1].cue})`);
for (const s of STEPS) { const g = SEGS[s.seg]; if (s.cue < g.a || s.cue > g.b) problems.push(`RANGE ${s.label} at ${s.cue} outside ${s.seg} ${g.a}–${g.b}`); }

// typing speeds and times
STEPS.forEach((s, i) => {
  if (s.kind !== 'type') return;
  const next = STEPS.slice(i + 1).find((x) => x.kind !== 'label' && x.kind !== 'measure');
  const until = s.until ?? (next && next.seg === s.seg ? next.cue - (next.lead ?? 0) : s.cue + 90);
  const [lo, hi] = SPEED[s.mode];
  const avail = (until - s.cue) / FPS - 0.8 - s.op.size.lines * 0.34 - 0.4;
  s.cps = Math.max(lo, Math.min(hi, avail > 0 ? s.op.size.chars / avail : hi));
  const cal = CALDATA[s.label]; // used only when it was measured at this speed
  const calSec = cal && typeof cal === 'object' && Math.abs(cal.cps - s.cps) < 0.06 ? cal.sec : null;
  if (cal && calSec == null) notes.push(`typing-cal: ${s.label} was measured at another speed; using the model`);
  s.est = Math.round((calSec ?? typeSec(s.op.size, s.cps)) * FPS);
  s.run = E(() => s.op.run(ed.p, s.cps, rngOf(s.label)));
});

// with the estimated timing (no word times yet): sentence ends inside a beat are quiet points too (from the script text)
const sentencePts = [];
if (!Object.keys(T.wt).length) {
  const sj = [path.join(TDIR, 'script.json'), `${root}/lessons/${ID}/script.json`].find((f) => fs.existsSync(f));
  for (const sc of JSON.parse(fs.readFileSync(sj, 'utf8')).scenes) sc.beats.forEach((txt, b) => {
    const re = /[A-Za-z0-9']+/g; const toks = []; let m;
    while ((m = re.exec(txt))) toks.push({w: m[0], i: m.index + m[0].length});
    toks.forEach((t, k) => {
      if (k + 1 < toks.length && /^["”]?[.?!]/.test(txt.slice(t.i).trimStart())) {
        const nw = toks[k + 1].w; const nth = toks.slice(0, k + 1).filter((x) => x.w.toLowerCase() === nw.toLowerCase()).length;
        try { sentencePts.push(W(sc.id, b, nw, nth) - 5); } catch {}
      }
    });
  });
}
// with the real voice: every silence of 0.15 s+ in voice.wav is a quiet point (cached per voice file)
const silencePts = [];
const SIL = [];
const wordEnds = Object.values(T.wt).flat().map((w) => w[1]);
if (!T.provisional) {
  const wav = `${root}/video/public/lessons/${ID}/voice.wav`;
  const st = fs.statSync(wav);
  const cache = path.join(dir, `silences-${st.size}-${Math.round(st.mtimeMs)}.json`);
  let sil;
  if (fs.existsSync(cache)) sil = JSON.parse(fs.readFileSync(cache, 'utf8'));
  else {
    const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', wav, '-af', 'silencedetect=n=-40dB:d=0.15', '-f', 'null', '-'], {encoding: 'utf8', maxBuffer: 1 << 26}).stderr;
    sil = [];
    const re = /silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g;
    let m;
    const txt = r;
    while ((m = re.exec(txt))) sil.push([Number(m[1]), Number(m[2])]);
    fs.writeFileSync(cache, JSON.stringify(sil));
  }
  for (const [a, b] of sil) { silencePts.push(Math.round(((a + b) / 2) * FPS)); SIL.push([a, b]); }
  log(`${sil.length} silences in the voice`);
}
// ---------------------------------------------------------------- the silent gaps
// natural silence (frames) of the voice around a point; a typing gap + that silence stays <= MAX_SIL (2.5 s)
const MAX_SIL = 75;
const natural = (p) => { const t = p / FPS; const x = SIL.find(([a, b]) => a <= t && t <= b); return x ? Math.round((x[1] - x[0]) * FPS) : 0; };
const FIXED = [
  ...PAUSE_BEATS.map(([sid, , next]) => ({at: at(next, 0) - 1, dur: 60, why: `pause beat ${sid}`})),
  // thinking time after each question: about 2.5 s of silence in all
  ...[1, 2, 3, 4, 5, 6, 7].map((n) => ({at: at(`Q${n}`, 1) - 6, dur: Math.max(45, MAX_SIL - natural(at(`Q${n}`, 1) - 6)), why: `Q${n}: time to answer`})),
];
const plan = planGaps(STEPS.filter((s) => s.kind !== 'label' && s.kind !== 'measure'), {fixed: FIXED, quiet: T.provisional ? [...quietPoints(T.timing, T.wt), ...sentencePts] : [...silencePts, ...quietPoints(T.timing, {}).filter((p) => !natural(p))], wordEnds, maxGap: MAX_SIL, margin: 12, cap: (p) => Math.max(0, MAX_SIL - natural(p))});
const GAPS = plan.gaps;
const shift = makeShift(GAPS);
const VSEGS = Object.fromEntries(Object.entries(SEGS).map(([n, s]) => [n, {a: shift(s.a), b: shift(s.b), dur: shift(s.b) - shift(s.a), voiceA: s.a, voiceB: s.b}]));
const typingGaps = GAPS.filter((g) => !/pause beat|time to answer/.test(g.why));
log(`${STEPS.length} steps; gaps: ${GAPS.length} (${typingGaps.length} for typing, ${(typingGaps.reduce((a, g) => a + g.dur, 0) / FPS).toFixed(1)} s), all ${(GAPS.reduce((a, g) => a + g.dur, 0) / FPS).toFixed(1)} s; voice ${(T.total / FPS / 60).toFixed(2)} min → video ${(shift(T.total) / FPS / 60).toFixed(2)} min${T.provisional ? ' (ESTIMATED timing)' : ''}`);
for (const g of typingGaps) log(`  gap ${(g.dur / FPS).toFixed(2)} s at voice ${g.at} (${(g.at / FPS).toFixed(1)} s): ${g.why}`);
for (const w of plan.warn) (w.need > 60 ? problems : notes).push(`GAP ${w.text}`);
for (const g of typingGaps) { const tot = g.dur + natural(g.at); if (tot > MAX_SIL + 6) (tot > 90 ? problems : notes).push(`SILENCE ${(tot / FPS).toFixed(2)} s at ${g.at} (${(shift(g.at) / FPS).toFixed(1)} s video): ${g.why}`); }
fs.writeFileSync(path.join(TDIR, 'gaps.json'), JSON.stringify({note: 'silent gaps put into the voice (voice frames); written by video/recorder/rec-E03I.mjs', provisional: T.provisional, voiceTotal: T.total, gaps: GAPS}, null, 1));

// on-screen labels for the silent typing (video frames), the reloads, the devtools
const LABELS = STEPS.filter((s) => s.show).map((s) => ({from: shift(s.cue), to: s.showUntil ? shift(s.showUntil) : shift(s.cue) + s.est + 24, text: s.show}));
const manifestBase = {fps: FPS, dsf: DSF, sizes: {ED, APP, DT}, provisional: T.provisional, segs: {}, marks: {}, problems: [], labels: LABELS,
  reloads: RELOADS.map((r) => shift(r)), devtoolsOpen: shift(W('A1', 0, 'console')), gapsTotal: GAPS.reduce((a, g) => a + g.dur, 0)};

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

// ======================================================================= the real editor and browser
const RUN = only ? only.split(',') : Object.keys(SEGS);
const recPath = `${root}/video/src/lessons/${ID}/rec.json`;
const manifest = {...manifestBase};
if (only && fs.existsSync(recPath)) { const old = JSON.parse(fs.readFileSync(recPath, 'utf8')); manifest.segs = old.segs ?? {}; manifest.marks = old.marks ?? {}; }
const firstStep = {SA: 'L01-start', SB1: 'L04-add', SB3: 'L05-index', SB5: 'L06-id', SC: 'L06-id', SD: 'L09-id'};
for (const n of RUN) if (!SEGS[n]) throw new Error(`no segment ${n}`);
if (await portUp(PORTS.vite)) throw new Error(`port ${PORTS.vite} is busy`);
freshWorkspace({src: `${root}/lessons/${ID}/steps/start`, ws});
fs.writeFileSync(`${ws}/src/App.tsx`, step(firstStep[RUN[0]]));
execFileSync('npm', ['install', '--offline', '--no-audit', '--no-fund', '--loglevel=error'], {cwd: ws, stdio: 'ignore'});
const cs = await startCodeServer({dir, ws, port: PORTS.cs, log});
const vite = startProc('npx', ['vite', '--port', String(PORTS.vite), '--strictPort'], {cwd: ws}, path.join(dir, 'vite.log'));
for (let i = 0; i < 60 && !(await portUp(PORTS.vite)); i++) await sleep(500);
const {browser, debugPort} = await launch({debugPort: PORTS.chrome, dsf: DSF});

function checkFile(want) {
  const got = fs.readFileSync(`${ws}/src/App.tsx`, 'utf8');
  if (got !== step(want)) {
    const a = got.split('\n'), b = step(want).split('\n');
    const k = b.findIndex((l, j) => a[j] !== l);
    const msg = `save: App.tsx is not steps-live/${want} (line ${k + 1}: got ${JSON.stringify(a[k])}, want ${JSON.stringify(b[k])})`;
    manifest.problems.push(msg);
    log(`PROBLEM ${msg}`);
  } else log(`saved = steps-live/${want} ✓`);
}
async function setFile(want) {
  const f = `${ws}/src/App.tsx`;
  if (fs.readFileSync(f, 'utf8') !== step(want)) { fs.writeFileSync(f, step(want)); await sleep(1500); }
}
{
  const ctx = await browser.newContext({viewport: {width: ED.vw, height: ED.vh}, deviceScaleFactor: DSF});
  await ctx.addInitScript(CURSOR_SCRIPT);
  ed.p = await ctx.newPage();
  await ed.p.goto(`http://127.0.0.1:${PORTS.cs}/?folder=${encodeURIComponent(ws)}`, {waitUntil: 'domcontentloaded'});
  await ed.p.waitForSelector('.explorer-folders-view', {timeout: 40000});
  await sleep(3500);
  await ed.p.keyboard.press('Meta+P'); await sleep(500); await ed.p.keyboard.type('App.tsx'); await sleep(700); await ed.p.keyboard.press('Enter'); await sleep(1200);
  if (await ed.p.locator('.part.sidebar').first().isVisible().catch(() => false)) { await ed.p.keyboard.press('Meta+B'); await sleep(600); }
  if (await ed.p.locator('.part.panel').first().isVisible().catch(() => false)) { await ed.p.keyboard.press('Control+Backquote'); await sleep(600); }
  await V.glideTo(ed.p, 640, 600, 100);
  await V.hideCursor(ed.p);
}
{
  const actx = await browser.newContext({viewport: {width: APP.vw, height: APP.vh}, deviceScaleFactor: DSF});
  await actx.addInitScript(CURSOR_SCRIPT);
  app.p = await actx.newPage();
  await app.p.goto(`http://localhost:${PORTS.vite}/`);
  await sleep(1200);
  const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
  const t = list.find((x) => x.url.startsWith(`http://localhost:${PORTS.vite}`));
  const dctx = await browser.newContext({viewport: {width: DT.vw, height: DT.vh}, deviceScaleFactor: DSF});
  await dctx.addInitScript(() => {
    for (const [k, v] of [['uiTheme', '"dark"'], ['ui-theme', '"dark"'], ['screencastEnabled', 'false'], ['screencast-enabled', 'false'],
      ['panel-selected-tab', '"console"'], ['panel-selectedTab', '"console"']]) localStorage.setItem(k, v);
  });
  app.dp = await dctx.newPage();
  await app.dp.goto(`http://127.0.0.1:${debugPort}/devtools/inspector.html?ws=127.0.0.1:${debugPort}/devtools/page/${t.id}&panel=console`);
  await sleep(3000);
  await app.dp.addStyleTag({content: ':root{--monospace-font-family:Menlo,monospace !important;--source-code-font-family:Menlo,monospace !important;--source-code-font-size:15px !important;--monospace-font-size:15px !important}'});
  // only what the voice talks about: no source links, no Issues counters, no "N hidden"
  await app.dp.addStyleTag({content: '.console-message-anchor{display:none !important}'});
  // headless DevTools paints its toolbar and the Filter field in the "focused window" blue: grey, as on a Mac
  await app.dp.addStyleTag({content: ':root{--app-color-toolbar-background:rgb(41 42 45) !important;--sys-color-omnibox-container:rgb(53 54 58) !important} .toolbar-input::before{background-color:rgb(53 54 58) !important}'});
  await app.dp.evaluate(() => document.activeElement?.blur());
  await app.dp.evaluate(() => {
    const hide = () => {
      const walk = (r) => {
        for (const e of r.querySelectorAll('devtools-issue-counter, .console-main-toolbar > .toolbar-text.dimmed')) e.style.setProperty('display', 'none', 'important');
        // the React DevTools tip is not part of the lesson (and the bigger console font needs its room)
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
  await app.p.mouse.move(470, 330);
  await V.hideCursor(app.p);
}
const scale = (r) => r && {x: r.x * DSF, y: r.y * DSF, w: r.w * DSF, h: r.h * DSF};
async function measure(name) {
  const pg = await app.p.evaluate(() => {
    const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return {x: r.x, y: r.y, w: r.width, h: r.height}; };
    return {
      names: [...document.querySelectorAll('li button, li span')].map((e) => ({...box(e), text: e.textContent})),
      amounts: [...document.querySelectorAll('li input')].map(box),
      rows: [...document.querySelectorAll('li')].map(box),
      add: box(document.querySelector('.add input')), addBtn: box(document.querySelector('.add button')),
      panel: box(document.querySelector('section')), where: box(document.querySelector('section input')),
      whereValue: document.querySelector('section input')?.value, amountValues: [...document.querySelectorAll('li input')].map((e) => e.value),
      addValue: document.querySelector('.add input')?.value,
    };
  });
  const m = {names: pg.names.map((n) => ({...scale(n), text: n.text})), amounts: pg.amounts.map(scale), rows: pg.rows.map(scale), add: scale(pg.add), addBtn: scale(pg.addBtn),
    panel: scale(pg.panel), where: scale(pg.where), whereValue: pg.whereValue, amountValues: pg.amountValues, addValue: pg.addValue};
  const rows = await app.dp.evaluate(() => [...document.querySelectorAll('.console-message-wrapper')].map((e) => {
    const r = e.getBoundingClientRect();
    return {x: r.x, y: r.y, w: r.width, h: r.height, text: e.innerText.replace(/\s+/g, ' ').slice(0, 120)};
  }));
  m.console = rows.map((r) => ({...scale(r), text: r.text}));
  manifest.marks[name] = m;
  log(`mark ${name}: names=${m.names.map((n) => n.text).join(',')} amounts=${JSON.stringify(m.amountValues)} add=${JSON.stringify(m.addValue)} where=${JSON.stringify(m.whereValue)} console=${m.console.map((c) => c.text.slice(0, 50)).join(' | ')}`);
}
async function appBox(sel, nth = 0) {
  const b = await app.p.locator(sel).nth(nth).boundingBox();
  if (!b) throw new Error(`no ${sel} #${nth}`);
  return b;
}
async function appClick(sel, nth = 0, dx = 0) { const b = await appBox(sel, nth); await V.click(app.p, b.x + b.width / 2 + dx, b.y + b.height / 2); }
async function appHover(sel, nth = 0) { const b = await appBox(sel, nth); await V.glideTo(app.p, b.x + b.width / 2, b.y + b.height / 2, 450); }
async function prepare(name) {
  // only for a segment recorded on its own: the code and the page as they are at its start
  log(`prepare ${name}`);
  await setFile(firstStep[name]);
  await app.p.reload();
  await sleep(1500);
  if (['SB1', 'SB3', 'SB5', 'SC'].includes(name)) {
    await appClick(AMOUNT, 1); await V.type(app.p, '2 kg', 30);
    await appClick(ADD); await V.type(app.p, 'Milk', 30);
    await appClick(ADDBTN); await sleep(300);
  }
  await app.p.mouse.move(470, 330);
  await V.hideCursor(app.p);
  await V.deselect(ed.p);
}

// ---------------------------------------------------------------- record one segment
const calOut = {};
async function record(name) {
  const s = VSEGS[name];
  const steps = STEPS.filter((x) => x.seg === name && x.kind !== 'label');
  log(`== ${name}: video ${s.a}–${s.b} (${(s.dur / FPS).toFixed(1)} s)`);
  if (FAST || CAL) {
    for (const st of steps) {
      const a = Date.now();
      try { await st.run(); } catch (e) { manifest.problems.push(`${name}: ${st.label}: ${e.message}`); log(`PROBLEM ${st.label}: ${e.message}`); }
      if (st.kind === 'type') { calOut[st.label] = {sec: (Date.now() - a) / 1000, cps: +st.cps.toFixed(2)}; log(`${st.label}: ${calOut[st.label].sec.toFixed(2)} s (plan ${(st.est / FPS).toFixed(2)} s)`); }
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
    // a step that hangs (a stuck browser call) must not stop the whole take: give up on it after 20 s and say so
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
    if (prev === null || order.indexOf(n) !== order.indexOf(prev) + 1) await prepare(n);
    await record(n);
    prev = n;
  }
} finally {
  await browser.close().catch(() => {});
  vite.kill();
  cs.kill();
}
if (CAL) { fs.writeFileSync(CALFILE, JSON.stringify({...CALDATA, ...calOut}, null, 1)); log(`wrote ${CALFILE}`); }
if (FAST || CAL) { log(`done (${FAST ? 'fast' : 'calibrate'}); problems: ${manifest.problems.length ? manifest.problems.join(' / ') : 'none'}`); process.exit(manifest.problems.length ? 1 : 0); }
const pub = `${root}/video/public/lessons/${ID}-rec`;
fs.mkdirSync(pub, {recursive: true});
for (const f of fs.readdirSync(out)) if (f.endsWith('.mp4') && RUN.some((n) => f.startsWith(`${ID}-${n}-`))) fs.copyFileSync(path.join(out, f), path.join(pub, f));
fs.writeFileSync(recPath, JSON.stringify(manifest, null, 1));
log(`done: ${RUN.join(',')}; problems: ${manifest.problems.length ? manifest.problems.join(' / ') : 'none'}`);
