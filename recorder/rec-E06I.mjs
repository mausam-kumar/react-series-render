// E06I "useMemo vs useCallback vs React.memo", LIVE-CODING version (owner 2027-01-02, script locked). Built on
// rec-E05I.mjs: the code is typed on screen in real VS Code (code-server) in step with the voice; the app ("task-board")
// runs in real Chrome with real Chrome DevTools (console). The dev server runs hidden (never on screen); VS Code's own
// terminal is used only in C4 (npm run lint). Headless, never on the owner's screen. One real device scale for every
// surface of the split view. main.tsx is edited twice: L1 removes StrictMode (L02-no-strict), F1 puts it back (L13-clean).
//
// Usage: node rec-E06I.mjs <repoRoot> <scratchDir> [SEG,SEG,...] [--dry | --fast | --calibrate] [--timing DIR] [--test]
//   --dry        no browser: builds every step, checks every cue word, checks that the code at each save equals its
//                steps-live file byte for byte (App.tsx and main.tsx), plans the silent gaps (sync.mjs), writes DIR/gaps.json.
//                --write-rec also writes an empty rec.json (segments, labels, no clips) so the composition can be previewed.
//   --fast       real editor + browser + terminal, no waiting, no recording: every save is compared with its steps-live
//                files on disk, and every app result (console lines, rows, the box, the lint line) is checked.
//   --calibrate  real typing speed, no recording: writes <scratchDir>/typing-cal.json (real time of each typing step).
//   --timing DIR timing.json / words.json / wordtimes.json from DIR (default video/src/lessons/E06I).
//   --test       the test ports (code-server 18499, Chrome 9399, Vite 5199): a real recording is never touched.
// Frames: cues are VOICE frames; the recording runs in VIDEO frames = shift(voice frame) (the voice + the silent gaps).
// Writes clips to <scratchDir>/out → video/public/lessons/E06I-rec/, and video/src/lessons/E06I/rec.json (with the
// time of every console line and every list change, in video frames; the S1 opening reuses the B5 and C3 footage).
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
const ID = 'E06I';
const FPS = 30;
const TDIR = ti >= 0 ? args[ti + 1] : `${root}/video/src/lessons/${ID}`;
const PORTS = TEST ? {cs: 18499, chrome: 9399, vite: 5199} : {cs: 18443, chrome: 9333, vite: 5173};
const out = path.join(dir, 'out');
fs.mkdirSync(out, {recursive: true});
const ws = path.join(dir, 'ws', 'task-board');
const LIVE = `${root}/lessons/${ID}/steps-live`;
const PAUSE_BEATS = []; // no pause beats in E06I (owner 2027-01-01)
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
      await sleep(240);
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
      await sleep(260);
      await p.keyboard.press('Backspace');
      await sleep(100);
      await typeLines(p, newLines, 0, cps, rng, true);
    }};
}
function opDeleteLines(needle, count, nth = 0, offset = 0) {
  const n = findLine(needle, nth) + offset;
  const ls = lines();
  ls.splice(n - 1, count);
  setLines(ls);
  return {what: `delete lines ${n}–${n + count - 1}`, line: n, size: {chars: 0, lines: 1, spaces: 0},
    run: async (p) => { await qSelectLines(p, n, n + count - 1); await sleep(260); await p.keyboard.press('Backspace'); }};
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
    run: async (p, cps, rng) => { await settleClick(p, n, c); await sleep(80); await typeLines(p, [text], ind(l), cps, rng); }};
}
function opBoth(a, b, gap = 120) {
  return {what: `${a.what}; ${b.what}`, line: a.line, size: {chars: a.size.chars + b.size.chars, lines: a.size.lines + b.size.lines + 1, spaces: a.size.spaces + b.size.spaces},
    run: async (p, cps, rng) => { await a.run(p, cps, rng); await sleep(gap); await b.run(p, cps, rng); }};
}

// E06I: edits that use the editor itself instead of retyping (shorter, and what a developer really does).
// a column: a number, {after: 'text'} (just after the first 'text' in the line) or {at: 'text'} (just before it)
const colOf = (l, c) => (typeof c === 'number' ? c : c.after != null ? (l.indexOf(c.after) < 0 ? -1 : l.indexOf(c.after) + c.after.length) : l.indexOf(c.at));
// replace the text from (line of needle1, col1) to (line of needle2, col2) by `text` (may hold \n, as opReplace)
function opReplaceRange(needle1, col1, needle2, col2, text, nth1 = 0, nth2 = 0) {
  const n1 = findLine(needle1, nth1), n2 = findLine(needle2, nth2);
  const l1 = lineText(n1), l2 = lineText(n2);
  const c1 = colOf(l1, col1), c2 = colOf(l2, col2);
  if (c1 < 0 || c2 < 0 || n2 < n1) throw new Error(`range ${n1}:${c1}–${n2}:${c2} (${JSON.stringify(col1)} / ${JSON.stringify(col2)})`);
  const inh = ind(l1);
  const ls = lines();
  ls.splice(n1 - 1, n2 - n1 + 1, ...(l1.slice(0, c1) + text + l2.slice(c2)).split('\n'));
  setLines(ls);
  const parts = text ? text.split('\n') : [];
  return {what: `${n1}:${c1}–${n2}:${c2} → ${JSON.stringify(text)}`, line: n1, size: typedSize(parts.length ? parts : ['']),
    run: async (p, cps, rng) => {
      await selectRange(p, n1, c1, n2, c2);
      await sleep(240);
      await p.keyboard.press('Backspace');
      if (text) { await sleep(120); await typeLines(p, parts, inh, cps, rng); }
    }};
}
// indent (+1) or outdent (-1) whole lines with Tab / Shift+Tab on the selected lines (2 spaces each time)
function opShiftLines(needle, count, times, nth = 0) {
  const n = findLine(needle, nth);
  const ls = lines();
  for (let i = n - 1; i < n - 1 + count; i++) {
    if (!ls[i]) continue;
    if (times > 0) ls[i] = ' '.repeat(2 * times) + ls[i];
    else { if (ind(ls[i]) < -2 * times) throw new Error(`cannot outdent line ${i + 1}`); ls[i] = ls[i].slice(-2 * times); }
  }
  setLines(ls);
  return {what: `${times > 0 ? 'indent' : 'outdent'} lines ${n}–${n + count - 1}`, line: n, size: {chars: 0, lines: 1, spaces: 0},
    run: async (p) => {
      await qSelectLines(p, n, n + count - 1);
      await sleep(220);
      for (let k = 0; k < Math.abs(times); k++) { await p.keyboard.press(times > 0 ? 'Tab' : 'Shift+Tab'); await sleep(140); }
      await sleep(120);
      await V.deselect(p);
    }};
}
// move `count` whole lines down (Alt+Down, VS Code's Move Line Down) until they sit just after the line of `target`, then
// outdent them `outdent` times (Shift+Tab). D2: the input and the Add button move from TaskBoard into NewTask.
function opMoveDown(needle, count, target, outdent = 0) {
  const n = findLine(needle);
  const t = findLine(target);
  const steps = t - (n + count - 1);
  if (steps <= 0) throw new Error(`move down: ${target} is not below ${needle}`);
  const ls = lines();
  const block = ls.splice(n - 1, count).map((l) => (l ? l.slice(2 * outdent) : l));
  ls.splice(t - count, 0, ...block);
  setLines(ls);
  return {what: `move lines ${n}–${n + count - 1} down ${steps}`, line: n, size: {chars: 0, lines: Math.ceil(steps / 3), spaces: 0},
    run: async (p) => {
      await qSelectLines(p, n, n + count - 1);
      await sleep(240);
      for (let k = 0; k < steps; k++) { await p.keyboard.press('Alt+ArrowDown'); await sleep(40); }
      await sleep(160);
      for (let k = 0; k < outdent; k++) { await p.keyboard.press('Shift+Tab'); await sleep(140); }
      await sleep(120);
      await V.deselect(p);
    }};
}
// E06I's quicker hand for the edits (the shared vscode.mjs helpers glide 380 ms per click and scroll one line per wheel
// notch with a page query each time; an edit step with 5–7 edits then took 15–20 s, far longer than the voice). Same
// moves, shorter: a 200 ms glide, the wheel moves up to 4 lines a notch while far away, one line a notch near the target.
const Q_GLIDE = 200;
async function qClick(p, x, y, {shift = false} = {}) {
  await V.glideTo(p, x, y, Q_GLIDE);
  await sleep(50);
  if (shift) await p.keyboard.down('Shift');
  await p.mouse.click(x, y);
  if (shift) await p.keyboard.up('Shift');
}
async function qScrollTo(p, line) {
  const vp = p.viewportSize();
  await V.glideTo(p, vp.width * 0.6, vp.height * 0.5, 150);
  let flips = 0, lastSign = 0, stuck = 0, prev = null;
  for (let i = 0; i < 120; i++) {
    const cur = await V.firstVisible(p);
    const d = line - cur;
    if (d === 0 || (flips >= 3 && Math.abs(d) <= 1)) return;
    const sign = Math.sign(d);
    if (lastSign && sign !== lastSign) flips++;
    lastSign = sign;
    if (cur === prev && ++stuck > 6) return; // the end of the file
    prev = cur;
    await p.mouse.wheel(0, sign * 30 * (Math.abs(d) > 8 ? 4 : Math.abs(d) > 3 ? 2 : 1));
    await sleep(24);
  }
}
async function qEnsureVisible(p, a, b) {
  const v = await V.visibleLines(p);
  if (v[a] && v[b]) return false;
  await qScrollTo(p, Math.max(1, a - 2));
  return true;
}
async function qSelectLines(p, a, b = a) {
  await qEnsureVisible(p, a, b);
  let v = await V.visibleLines(p);
  if (!v[a]) { await sleep(150); await qScrollTo(p, Math.max(1, a - 1)); v = await V.visibleLines(p); }
  if (!v[a]) throw new Error(`line ${a} not visible`);
  await qClick(p, v[a].numX, v[a].numY);
  if (b === a) return;
  await sleep(60);
  v = await V.visibleLines(p);
  if (v[b]) { await qClick(p, v[b].numX, v[b].numY, {shift: true}); return; }
  await p.keyboard.down('Shift');
  for (let i = a + 1; i <= b; i++) { await p.keyboard.press('ArrowDown'); await sleep(25); }
  await p.keyboard.up('Shift');
}
// The editor may still be scrolling after an edit: wait until the line stops moving, then click.
async function settleClick(p, n, col) {
  const scrolled = await qEnsureVisible(p, n, n);
  let prev = null;
  for (let i = 0; i < (scrolled ? 12 : 2); i++) {
    const c = await V.charPoint(p, n, col);
    if (c && prev && Math.abs(c.y - prev.y) < 0.5) break;
    prev = c;
    await sleep(40);
  }
  const c = await V.charPoint(p, n, col);
  await qClick(p, c.x + 1, c.y);
  setTimeout(() => V.hideCursor(p), 450); // the click is seen, then the pointer leaves the code (it comes back on the next move)
  await sleep(150);
}
async function selectRange(p, l1, c1, l2, c2) {
  await qEnsureVisible(p, l1, l2);
  await settleClick(p, l1, c1);
  await sleep(60);
  const c = await V.charPoint(p, l2, c2);
  await qClick(p, c.x + (c2 === 'end' ? 0 : 1), c.y, {shift: true});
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
// The editor work around the typing: the pointer glides, the clicks, the scrolling and the short waits of every edit.
// Fitted on the --calibrate runs of 2027-01-02 (the second one with the quicker hand below; 54 steps, error per step
// 1.2 s), in seconds per edit: an insert (one click) 0.2; a selection (replace, delete) 1.3; a block move 2.0; Tab 1.3.
const opExtra = (what) => what.split('; ').reduce((t, w) => t + (w.startsWith('move') ? 2.0 : w.includes('dent lines') ? 1.3
  : w.startsWith('delete') || w.includes('→') ? 1.3 : 0.2), 0);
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
function type(cue, label, op, {mode = 'talk', until = null, show = null, tol = 0} = {}) {
  return add({cue, label, kind: 'type', op, mode, until, show, tol, est: 0, file: active});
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
const saveStep = (cue, want, label = 'save', tol = 0) => {
  const okA = files['App.tsx'] === step(want), okM = files['main.tsx'] === step(want, 'main.tsx');
  if (okA && okM) log(`plan: the code at ${label} ${cue} = steps-live/${want} ✓`); else problems.push(`the code at the save ${cue} is not steps-live/${want} (${okA ? '' : 'App.tsx '}${okM ? '' : 'main.tsx'})`);
  return add({cue, label, kind: 'save', want, est: 24, tol, run: E(async () => { await V.save(ed.p); await sleep(FAST ? 900 : 700); checkFiles(want); })});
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
const reload = (cue, label = 'reload', tol = 10) => { RELOADS.push(cue); return add({cue, label, kind: 'reload', tol, est: 30, run: async () => { await hideAll(null); await app.p.reload(); await sleep(FAST ? 1200 : 0); }}); };
const measureAt = (cue, name, check = null) => add({cue, label: `measure ${name}`, kind: 'measure', est: 3, run: () => measure(name, check)});
const termMarkAt = (cue, name) => add({cue, label: `terminal mark ${name}`, kind: 'measure', est: 3, run: () => termMark(name)});
const INPUT = 'input[placeholder="New task"]';
const ADD = '.add > button';
const DEL = 'li button'; // the Delete buttons (nth = the row)
const clickAt = (cue, label, sel, nth = 0, dx = 0, tol = 15) => add({cue, lead: 15, tol, label, kind: 'click', est: 22, run: A(() => appClick(sel, nth, dx))});
const hoverAt = (cue, label, sel, nth = 0) => add({cue, lead: 12, tol: 15, label, kind: 'hover', est: 16, run: A(() => appHover(sel, nth))});
// typing in the app: `gapMs` = a fixed time between the keys ("Buy bread" typed fast: 30 ms per key, as checked in the
// script), else a human rhythm at cps. `est` (frames): the real time when the slow TaskList makes the letters lag
// (about 1.2 s for "Buy bread" with slowDown(100) running on every letter).
// click: a selector clicked first (the box gets the focus 0.5 s before the first key; the voice never says "click" there)
const typeApp = (cue, label, text, {cps = 8, gapMs = null, tol = 18, est = null, click = null} = {}) => add({cue, tol, label, kind: 'appType', lead: click ? 16 : 0,
  est: (click ? 16 : 0) + (est ?? Math.round(((gapMs ? (text.length * gapMs) / 1000 : text.length / cps) + 0.3) * FPS)),
  run: A(async () => {
    if (click) { await appClick(click); await sleep(FAST ? 100 : 380); }
    if (gapMs) { for (const ch of text) { await app.p.keyboard.type(ch); await sleep(gapMs); } return; }
    await V.type(app.p, text, FAST ? 60 : cps);
  })});
const FAST_KEYS = {gapMs: 30, click: INPUT, tol: 28};
const LAG = {gapMs: 30, est: 48, click: INPUT}; // "Buy bread" while every letter renders the slow TaskList (about 1.2 s + the last paint)
// C7, D4: empty the New task box first (select all + delete, with real keys so React sees the change). The headless test
// could not select with Cmd+A, so the text is selected in the page (the selection is drawn) and Backspace deletes it.
const clearBox = (cue, label = 'clear the box') => add({cue, lead: 15, tol: 15, label, kind: 'click', est: 30,
  run: A(async () => {
    await appClick(INPUT); await sleep(FAST ? 150 : 300);
    await app.p.evaluate((sel) => { const e = document.querySelector(sel); e.focus(); e.select(); }, INPUT);
    await sleep(FAST ? 150 : 450);
    await app.p.keyboard.press('Backspace');
    await sleep(150);
    const v = await app.p.inputValue(INPUT);
    if (v) { manifest.problems.push(`${label}: the box still says ${JSON.stringify(v)}`); log(`PROBLEM ${label}: box ${JSON.stringify(v)}`); await app.p.fill(INPUT, ''); }
  })});
// B5: before the answer, the pointer moves onto a piece of code in the editor (and stays there)
const pointAt = (cue, label, needle, sub) => {
  const n = findLine(needle);
  const col = lineText(n).indexOf(sub) + Math.floor(sub.length / 2);
  return add({cue, lead: 14, tol: 15, label, kind: 'hover', est: 20, run: async () => {
    await hideAll(ed.p);
    await V.ensureVisible(ed.p, n, n);
    const c = await V.charPoint(ed.p, n, col);
    await V.glideTo(ed.p, c.x, c.y + 6, 550);
  }});
};
const clearConsole = (cue, label = 'clear console') => add({cue, lead: 14, tol: 15, label, kind: 'click', est: 22, run: D(() => consoleClear())});
// the terminal (VS Code's own panel under the editor): only C4 uses it
const termStep = (cue, label, fn, est = 20) => add({cue, label, kind: 'term', est, tol: 20, run: E(fn)});
const termType = (cue, label, cmd, est = null) => add({cue, label, kind: 'term', est: est ?? Math.round((cmd.length / 12 + 0.6) * FPS), tol: 20,
  run: E(async () => { await V.type(ed.p, cmd, FAST ? 60 : 12); await sleep(150); await ed.p.keyboard.press('Enter'); })});

// ======================================================================= the video, scene by scene (voice cues)
const SEGS = {};
const seg = (name, a, b, fn) => { SEG = name; SEGS[name] = {a, b}; fn(); SEG = null; };
const FIRST3 = ['Pay rent', 'Buy milk', 'Call mom'];
const SORTED3 = ['Buy milk', 'Call mom', 'Pay rent'];
const EGGS4 = ['Buy eggs', 'Buy milk', 'Call mom', 'Pay rent'];
const TB = 'TaskBoard render', TL = 'TaskList render', NT = 'NewTask render';
const MOUNT = 'List section mount: 100 ms', UP100 = 'List section update: 100 ms', UP0 = 'List section update: 0 ms';
const times = (n, lines) => Array.from({length: n}, () => lines).flat();

// F1: App.tsx (cleaned) and main.tsx (StrictMode back) are both unsaved; the one voiced save ("I save the file") is
// VS Code's Save All (⌥⌘S), so both files are written at once. If the keys do nothing, the command palette does it.
const saveAllStep = (cue, want, label = 'save', tol = 0) => {
  const okA = files['App.tsx'] === step(want), okM = files['main.tsx'] === step(want, 'main.tsx');
  if (okA && okM) log(`plan: the code at ${label} ${cue} = steps-live/${want} ✓`); else problems.push(`the code at the save ${cue} is not steps-live/${want}`);
  return add({cue, label, kind: 'save', want, est: 24, tol, run: E(async () => {
    await ed.p.keyboard.press('Meta+Alt+KeyS');
    await sleep(400);
    if (fs.readFileSync(`${ws}/src/App.tsx`, 'utf8') !== step(want)) {
      log('Save All: the keys did not save App.tsx; using the command palette');
      await ed.p.keyboard.press('Meta+Shift+KeyP'); await sleep(300);
      await ed.p.keyboard.type('File: Save All'); await sleep(300);
      await ed.p.keyboard.press('Enter'); await sleep(300);
    }
    await sleep(FAST ? 900 : 300);
    checkFiles(want);
  })});
};

seg('SL', at('L1', 0) - 15, end('L3') + 15, () => {
  // L1: the starter; main.tsx: StrictMode is removed (L02-no-strict), saved; back to App.tsx
  focus(W('L1', 0, 'shows'), 'App', 'export default function App', 2);
  focus(W('L1', 0, 'heading'), 'the heading', '<h1>');
  unfocus(at('L1', 1) + 4);
  openFileStep(W('L1', 1, 'main'), 'main.tsx');
  focus(W('L1', 1, 'StrictMode'), 'focus StrictMode', '<StrictMode>', 2);
  type(W('L1', 1, 'remove'), 'remove StrictMode', opBoth(opReplaceLines('<StrictMode>', 3, ['  <App />,']), opDeleteLines("import { StrictMode } from 'react'", 1)), {mode: 'fast', until: W('L1', 1, 'we', 1)});
  saveStep(W('L1', 1, 'end'), 'L02-no-strict');
  openFileStep(at('L1', 2) - 10, 'App.tsx');
  // L2: the Task type, FIRST_TASKS, the two states, handleAdd, the input and the Add button (no save)
  type(W('L2', 1, 'define'), 'type Task', opInsertTop(['type Task = {', '  id: string', '  title: string', '}', '']), {until: W('L2', 1, 'Then')});
  type(W('L2', 1, 'create'), 'const FIRST_TASKS', opInsertAfter('=}', ['', 'const FIRST_TASKS: Task[] = [', ']']), {mode: 'snap', until: W('L2', 1, 'three')});
  // the three rows: the voice does not read them (burst: each line appears at once)
  type(W('L2', 1, 'three'), 'the three tasks', opInsertAfter('const FIRST_TASKS: Task[] = [', ["  { id: 't1', title: 'Pay rent' },", "  { id: 't2', title: 'Buy milk' },", "  { id: 't3', title: 'Call mom' },"]), {mode: 'burst', until: at('L2', 2), tol: 20});
  type(W('L2', 2, 'Inside'), 'import useState', opInsertTop([`import { useState } from 'react'`, '']), {mode: 'snap', show: 'import useState', until: W('L2', 2, 'first')});
  type(W('L2', 2, 'tasks'), 'tasks state', opInsertAfter('function TaskBoard() {', ['  const [tasks, setTasks] = useState(FIRST_TASKS)']), {until: W('L2', 2, 'second')});
  type(W('L2', 2, 'text'), 'text state', opInsertAfter('const [tasks, setTasks]', ["  const [text, setText] = useState('')", '']), {until: at('L2', 3)});
  type(W('L2', 3, 'function'), 'function handleAdd', opInsertAfter('const [text, setText]', ['', '  function handleAdd() {', '  }']), {until: W('L2', 3, 'calls')});
  type(W('L2', 3, 'calls'), 'setTasks([...tasks])', opInsertAfter('function handleAdd() {', ['    setTasks([', '      ...tasks,', '    ])']), {until: W('L2', 3, 'Its')});
  type(W('L2', 3, 'Its'), 'the new task', opInsertAfter('      ...tasks,', ['      { id: crypto.randomUUID(), title: text },']), {until: W('L2', 3, 'Then', 1)});
  type(W('L2', 3, 'Then', 1), "setText('')", opInsertAfter('=    ])', ["    setText('')"]), {until: at('L2', 4)});
  type(W('L2', 4, 'input'), 'the New task input', opInsertAfter('<h1>My tasks</h1>', ['      <div className="add">', '        <input', '          placeholder="New task"', '        />', '      </div>']), {mode: 'fast', until: W('L2', 4, 'Its')});
  type(W('L2', 4, 'value'), 'value + onChange', opInsertAfter('placeholder="New task"', ['          value={text}', '          onChange={(e) => setText(e.target.value)}']), {mode: 'fast', until: W('L2', 4, 'Next'), tol: 15});
  type(W('L2', 4, 'add', 1), 'the Add button', opInsertAfter('=        />', ['        <button onClick={handleAdd}>Add</button>']), {until: end('L2')});
  // L3: TaskList, the tasks prop, the map; the two render logs; save + reload
  type(W('L3', 0, 'create'), 'function TaskList', opInsertAfter('LAST', ['', 'function TaskList() {', '  return (', '    <ul>', '    </ul>', '  )', '}']), {until: W('L3', 0, 'TaskBoard')});
  type(W('L3', 0, 'TaskBoard'), '<TaskList tasks={tasks} />', opInsertAfter('=      </div>', ['      <TaskList tasks={tasks} />']), {mode: 'fast', until: W('L3', 0, 'prop')});
  type(W('L3', 0, 'prop'), 'TaskListProps', opBoth(opInsertAfter('function TaskList()', ['', 'type TaskListProps = {', '  tasks: Task[]', '}'], 0, -2),
    opInsertAt('function TaskList() {', 'TaskList(', '{ tasks }: TaskListProps')), {mode: 'fast', until: W('L3', 0, 'Here'), tol: 28});
  type(W('L3', 0, 'map'), 'tasks.map + li', opInsertAfter('=    <ul>', ['      {tasks.map((t) => (', '        <li key={t.id}>{t.title}</li>', '      ))}']), {until: end('L3') - 30});
  type(W('L3', 1, 'add'), "console.log('TaskList render')", opInsertAfter('function TaskList({ tasks }', ["  console.log('TaskList render')"]), {until: W('L3', 1, 'React')});
  focus(W('L3', 1, 'React'), 'focus the TaskList log', "console.log('TaskList render')", 0, 0, 20);
  type(W('L3', 1, 'add', 1), "console.log('TaskBoard render')", opInsertAfter('const [text, setText]', ["  console.log('TaskBoard render')"]), {until: at('L3', 2)});
  saveStep(W('L3', 2, 'save', 0, true), 'L03-ui');
  reload(W('L3', 2, 'reload', 0, true));
  measureAt(W('L3', 2, 'That'), 'L3', (m) => checkAll([rowsAre(m, FIRST3), logsAre(m, [TB, TL])]));
});

seg('SA', at('A1', 0) - 15, end('A6') + 15, () => {
  // A1: focus <TaskList>; the pointer goes into the box. A2: type milk → four pairs
  focus(W('A1', 0, 'TaskList'), 'focus <TaskList>', '<TaskList tasks={tasks} />');
  hoverAt(W('A1', 0, 'milk'), 'move into the box', INPUT);
  clickAt(W('A2', 0, 'type'), 'click the box', INPUT);
  typeApp(W('A2', 0, 'milk'), 'type milk', 'milk');
  measureAt(W('A2', 1, 'four'), 'A2', (m) => checkAll([rowsAre(m, FIRST3), valueIs(m, 'milk'), logsAre(m, times(5, [TB, TL]))]));
  unfocus(end('A2') - 6);
  // A3: the TREE diagram. A4: slowDown + slowDown(100)
  type(W('A4', 1, 'write'), 'function slowDown', opInsertAfter('=]', ['', '// Pretend that this component is slow.', 'function slowDown(ms: number) {', '}']), {until: W('A4', 1, 'Inside')});
  type(W('A4', 1, 'Inside'), 'the empty loop', opInsertAfter('function slowDown(ms: number) {', ['  const start = performance.now()', '  while (performance.now() - start < ms) {', '    // do nothing, only wait', '  }']), {mode: 'fast', until: W('A4', 1, 'Then')});
  type(W('A4', 1, 'call'), 'slowDown(100)', opInsertAfter("console.log('TaskList render')", ['  slowDown(100)']), {until: W('A4', 1, 'So')});
  // A5: save, reload, "Buy bread" fast → the letters lag
  saveStep(W('A5', 0, 'save', 0, true), 'L04-slow');
  reload(W('A5', 0, 'reload', 0, true));
  typeApp(W('A5', 0, 'fast'), 'type Buy bread fast', 'Buy bread', LAG);
  measureAt(W('A5', 1, 'For'), 'A5', (m) => checkAll([valueIs(m, 'Buy bread'), logsAre(m, times(10, [TB, TL]))]));
  // A6: logTime (three parameters, one at a time), Profiler around TaskList; save, reload, milk
  type(W('A6', 2, 'write'), 'function logTime', opInsertAfter('=}', ['', 'function logTime(', ') {', '}'], 1), {until: W('A6', 2, 'React')});
  type(W('A6', 2, 'D'), 'id parameter', opInsertAfter('=function logTime(', ['  id: string,']), {until: W('A6', 2, 'phase')});
  type(W('A6', 2, 'phase'), 'phase parameter', opInsertAfter('=  id: string,', ['  phase: string,']), {until: W('A6', 2, 'actual')});
  type(W('A6', 2, 'actual'), 'actualDuration parameter', opInsertAfter('=  phase: string,', ['  actualDuration: number,']), {until: W('A6', 2, 'round')});
  type(W('A6', 2, 'round'), 'Math.round + console.log', opInsertAfter('=  actualDuration: number,', ['  const ms = Math.round(actualDuration)', '  console.log(`${id} ${phase}: ${ms} ms`)'], 0, 1), {mode: 'fast', until: at('A6', 3)});
  type(W('A6', 3, 'import'), 'import Profiler', opInsertAt("import { useState } from 'react'", '{ ', 'Profiler, '), {mode: 'quick', until: W('A6', 3, 'Then'), tol: 12});
  type(W('A6', 3, 'inside'), '<Profiler> around TaskList', opBoth(opInsertAfter('=      </div>', ['      <Profiler>']), opBoth(opShiftLines('<TaskList tasks={tasks} />', 1, 1), opInsertAfter('<TaskList tasks={tasks} />', ['      </Profiler>']))), {mode: 'fast', until: W('A6', 3, 'give')});
  type(W('A6', 3, 'give'), 'id + onRender', opInsertAt('=      <Profiler>', '<Profiler', ' id="List section" onRender={logTime}'), {mode: 'fast', until: W('A6', 3, 'console'), tol: 28});
  saveStep(W('A6', 4, 'save', 0, true), 'L04b-profiler');
  reload(W('A6', 4, 'reload', 0, true));
  measureAt(W('A6', 4, 'Now'), 'A6a', (m) => logsAre(m, [TB, TL, MOUNT]));
  clickAt(W('A6', 4, 'type'), 'click the box', INPUT);
  typeApp(W('A6', 4, 'milk'), 'type milk', 'milk', {est: 30});
  measureAt(W('A6', 4, 'So'), 'A6b', (m) => logsAre(m, [TB, TL, MOUNT, ...times(4, [TB, TL, UP100])]));
});

seg('SB', at('B1', 0) - 15, end('B5') + 15, () => {
  // B1: memo (import, wrap); the Object.is card (composition)
  type(W('B1', 2, 'import'), 'import memo + wrap TaskList', opBoth(opInsertAt("import { Profiler, useState } from 'react'", 'Profiler, ', 'memo, '),
    opBoth(opInsertAt('function TaskList({ tasks }: TaskListProps) {', '', 'const TaskList = memo('), opBoth(opReplace('const TaskList = memo(function TaskList({ tasks }', '{ tasks }', '{\n  tasks,\n}'), opInsertAt('LAST', '}', ')')))), {mode: 'fast', until: W('B1', 2, 'First')});
  focus(W('B1', 2, 'First'), 'focus memo(', 'const TaskList = memo(', 2, 0, 30);
  unfocus(at('B1', 3) + 4);
  // B2: save, reload, Buy bread → smooth, 0 ms; then Add → one TaskList render
  saveStep(W('B2', 0, 'save', 0, true), 'L05-memo');
  reload(W('B2', 0, 'reload', 0, true));
  typeApp(W('B2', 0, 'fast'), 'type Buy bread fast', 'Buy bread', FAST_KEYS);
  measureAt(W('B2', 1, 'Profiler'), 'B2a', (m) => checkAll([valueIs(m, 'Buy bread'), logsAre(m, [TB, TL, MOUNT, ...times(9, [TB, UP0])])]));
  clickAt(W('B2', 3, 'click'), 'click Add', ADD);
  measureAt(W('B2', 3, "That's"), 'B2b', (m) => checkAll([rowsAre(m, [...FIRST3, 'Buy bread']), valueIs(m, ''), logsEnd(m, [TB, TL, UP100])]));
  // B3: handleDelete, the onDelete prop, the Delete buttons (no save)
  type(W('B3', 1, 'add'), 'function handleDelete', opInsertAfter('=  }', ['', '  function handleDelete(id: string) {', '  }'], 1), {until: W('B3', 1, 'calls')});
  type(W('B3', 1, 'calls'), 'setTasks(filter)', opInsertAfter('function handleDelete(id: string) {', ['    setTasks(tasks.filter((t) => t.id !== id))']), {until: W('B3', 1, 'Then')});
  type(W('B3', 1, 'pass'), 'onDelete={handleDelete}', opReplaceLines('<TaskList tasks={tasks} />', 1, ['        <TaskList', '          tasks={tasks}', '          onDelete={handleDelete}', '        />']), {until: W('B3', 1, 'also')});
  type(W('B3', 1, 'also'), 'onDelete in TaskListProps', opBoth(opInsertAfter('=  tasks: Task[]', ['  onDelete: (id: string) => void']), opInsertAfter('=  tasks,', ['  onDelete,'])), {mode: 'fast', until: at('B3', 2)});
  type(W('B3', 2, 'every'), 'the Delete button', opReplaceLines('<li key={t.id}>{t.title}</li>', 1, ['        <li key={t.id}>', '          {t.title}', '          <button onClick={() => onDelete(t.id)}>', '            Delete', '          </button>', '        </li>']), {mode: 'quick', until: end('B3')});
  // B4: save, reload; focus onDelete; the pointer waits in the box. B5: Buy bread → slow again; the pointer goes to onDelete
  saveStep(W('B4', 0, 'save', 0, true), 'L06-delete');
  reload(W('B4', 0, 'reload', 0, true));
  measureAt(W('B4', 0, 'three'), 'B4', (m) => checkAll([rowsAre(m, FIRST3), logsAre(m, [TB, TL, MOUNT])]));
  focus(W('B4', 0, 'memo'), 'focus onDelete', 'onDelete={handleDelete}');
  hoverAt(W('B4', 0, 'type'), 'move into the box', INPUT);
  typeApp(W('B5', 0, 'fast'), 'type Buy bread fast', 'Buy bread', LAG);
  measureAt(W('B5', 1, 'Profiler'), 'B5', (m) => checkAll([valueIs(m, 'Buy bread'), logsAre(m, [TB, TL, MOUNT, ...times(9, [TB, TL, UP100])])]));
  unfocus(W('B5', 1, 'memo'));
  pointAt(W('B5', 1, 'Which'), 'pointer to onDelete', 'onDelete={handleDelete}', 'onDelete');
});

seg('SC', at('C1', 0) - 15, end('C5') + 15, () => {
  // C1: useCallback with [] (TEMPORARY); save, reload, Buy bread → smooth
  type(W('C1', 1, "Let's"), 'import useCallback', opReplaceLines("import { Profiler, memo, useState } from 'react'", 1, ['import {', '  Profiler,', '  memo,', '  useCallback,', '  useState,', "} from 'react'"]), {mode: 'burst', show: 'import useCallback', until: W('C1', 1, 'first')});
  type(W('C1', 1, 'first'), 'useCallback(', opReplace('function handleDelete(id: string) {', 'function handleDelete(id: string) {', 'const handleDelete = useCallback((id: string) => {'), {until: W('C1', 1, 'second'), tol: 28});
  type(W('C1', 1, 'dependency'), ', [])', opInsertAt('=  }', '}', ', [])', 2), {until: at('C1', 2)});
  focus(W('C1', 2, 'empty'), 'focus []', '}, [])', 0, 0, 20);
  unfocus(at('C1', 3) - 30);
  saveStep(W('C1', 3, 'save', 0, true), 'L07-callback-empty');
  reload(W('C1', 3, 'reload', 0, true));
  typeApp(W('C1', 3, 'fast'), 'type Buy bread fast', 'Buy bread', FAST_KEYS);
  measureAt(W('C1', 3, 'Profiler'), 'C1', (m) => logsAre(m, [TB, TL, MOUNT, ...times(9, [TB, UP0])]));
  // C2: focus []; the pointer goes to Delete on Buy milk. C3: delete Buy milk, then Call mom → Buy milk is back
  focus(W('C2', 0, 'test'), 'focus []', '}, [])');
  hoverAt(W('C2', 0, 'Buy'), 'move to Delete (Buy milk)', DEL, 1);
  clickAt(W('C3', 0, 'click'), 'delete Buy milk', DEL, 1);
  measureAt(W('C3', 1, 'gone'), 'C3a', (m) => rowsAre(m, ['Pay rent', 'Call mom']));
  clickAt(W('C3', 1, 'click'), 'delete Call mom', DEL, 1);
  measureAt(W('C3', 2, 'back'), 'C3b', (m) => checkAll([rowsAre(m, ['Pay rent', 'Buy milk']), logsEnd(m, [TB, TL, UP100, TB, TL, UP100])]));
  // C4: the STALE table (composition); then the terminal: npm run lint → the one exhaustive-deps warning
  unfocus(at('C4', 0) + 10);
  termStep(W('C4', 3, 'open') - 10, 'open the terminal', () => termToggle(), 24);
  termType(W('C4', 3, 'run'), 'npm run lint', 'npm run lint', 75);
  termMarkAt(W('C4', 3, 'says'), 'C4');
  // C5: [tasks]; save, reload, two deletes → Pay rent; reload, Buy bread → smooth
  termStep(at('C5', 0) - 10, 'hide the terminal', () => termToggle(), 20);
  type(W('C5', 0, 'add'), '[tasks]', opInsertAt('}, [])', '[', 'tasks'), {until: W('C5', 0, 'Now')});
  saveStep(W('C5', 1, 'save', 0, true), 'L08-callback-tasks');
  reload(W('C5', 1, 'reload', 0, true));
  clickAt(W('C5', 1, 'Buy'), 'delete Buy milk', DEL, 1);
  clickAt(W('C5', 1, 'Call'), 'delete Call mom', DEL, 1);
  measureAt(W('C5', 1, 'Only'), 'C5a', (m) => checkAll([rowsAre(m, ['Pay rent']), logsAre(m, [TB, TL, MOUNT, ...times(2, [TB, TL, UP100])])]));
  reload(W('C5', 2, 'reload', 0, true));
  typeApp(W('C5', 2, 'fast'), 'type Buy bread fast', 'Buy bread', FAST_KEYS);
  measureAt(W('C5', 2, 'typing', 2), 'C5b', (m) => checkAll([rowsAre(m, FIRST3), logsAre(m, [TB, TL, MOUNT, ...times(9, [TB, UP0])])]));
});

seg('SC6', at('C6', 0) - 15, end('C7') + 15, () => {
  // C6: sorted (TEMPORARY, a new array every render); save, reload, Buy bread → the lag is back
  type(W('C6', 1, 'create'), 'const sorted = [...tasks]', opInsertAfter('}, [tasks])', ['', '  const sorted = [...tasks]']), {until: W('C6', 1, 'Why')});
  type(W('C6', 1, 'then', 0), '.sort + localeCompare', opBoth(opInsertAt('const sorted = [...tasks]', '[...tasks]', '.sort((a, b) =>'),
    opInsertAfter('const sorted = [...tasks]', ['    a.title.localeCompare(b.title),', '  )'])), {mode: 'fast', until: W('C6', 1, 'then', 1)});
  type(W('C6', 1, 'pass'), 'tasks={sorted}', opReplace('tasks={tasks}', '{tasks}', '{sorted}'), {until: at('C6', 2), tol: 28});
  saveStep(W('C6', 2, 'save', 0, true), 'L09-sorted');
  reload(W('C6', 2, 'reload', 0, true));
  measureAt(W('C6', 2, 'title'), 'C6a', (m) => rowsAre(m, SORTED3));
  typeApp(W('C6', 2, 'lag'), 'type Buy bread fast', 'Buy bread', LAG);
  measureAt(W('C6', 2, 'Can'), 'C6', (m) => logsAre(m, [TB, TL, MOUNT, ...times(9, [TB, TL, UP100])]));
  // C7: useMemo; save, reload, Buy bread → smooth; clear the box, Buy eggs, Add → sorted in first
  type(W('C7', 1, 'wrap'), 'import useMemo + wrap the sort', opBoth(opInsertAfter('=  useCallback,', ['  useMemo,']),
    opBoth(opReplace('const sorted = [...tasks].sort', '[...tasks]', 'useMemo(\n    () =>\n      [...tasks]'), opBoth(opShiftLines('a.title.localeCompare(b.title),', 1, 2), opReplaceLines('=  )', 1, ['      ),', '    [tasks],', '  )'])))), {mode: 'fast', show: 'import useMemo', until: W('C7', 1, 'If')});
  saveStep(W('C7', 2, 'save', 0, true), 'L10-use-memo');
  reload(W('C7', 2, 'reload', 0, true));
  typeApp(W('C7', 2, 'fast'), 'type Buy bread fast', 'Buy bread', FAST_KEYS);
  measureAt(W('C7', 2, 'zero'), 'C7a', (m) => checkAll([rowsAre(m, SORTED3), logsAre(m, [TB, TL, MOUNT, ...times(9, [TB, UP0])])]));
  clearBox(W('C7', 4, 'clear'));
  typeApp(W('C7', 4, 'add'), 'type Buy eggs', 'Buy eggs', {cps: 14});
  clickAt(W('C7', 4, 'It'), 'click Add', ADD, 0, 0, 25);
  measureAt(W('C7', 4, 'expected'), 'C7b', (m) => checkAll([rowsAre(m, EGGS4), valueIs(m, ''), logsEnd(m, [TB, UP0, TB, TL, UP100])]));
});

seg('SD', at('D2', 0) - 15, end('D4') + 15, () => {
  // D2: text state moves down into NewTask (with the input and the Add button); handleAdd(title); <NewTask onAdd />
  focus(W('D2', 0, 'text'), 'focus the text state', 'const [text, setText]');
  focus(W('D2', 0, 'input'), 'focus the input + Add', '<div className="add">', 7);
  unfocus(at('D2', 1) + 4);
  // "... a new component called NewTask. I create NewTask and I move the text state into it. I also move the input and
  // the Add button." (one step, in that order; its end runs over the sentence ends, where the gaps go)
  type(W('D2', 1, 'component'), 'NewTask, the text state, the input + Add', opBoth(opBoth(opInsertAfter('type TaskListProps', ['', 'function NewTask() {', '}'], 0, -2),
    opBoth(opDeleteLines('const [text, setText]', 1), opInsertAfter('=function NewTask() {', ["  const [text, setText] = useState('')"]))),
    opBoth(opMoveDown('<div className="add">', 8, "  const [text, setText] = useState('')", 1),
    opBoth(opInsertAfter("  const [text, setText] = useState('')", ['', '  return (']), opInsertAfter('=    </div>', ['  )'])))), {mode: 'fast', until: W('D2', 1, 'When')});
  // "When we click Add, NewTask calls a prop called on add with the text. Then it empties the box. NewTask also gets its
  // own render log." One step, in the order of the voice (its end runs over the sentence ends, where the gaps go)
  type(W('D2', 1, 'When'), 'handleClick, onAdd, empty the box, log', opBoth(opBoth(opInsertAfter("  const [text, setText] = useState('')", ['', '  function handleClick() {', '  }']), opReplace('<button onClick={handleAdd}>Add</button>', 'handleAdd', 'handleClick')),
    opBoth(opBoth(opInsertAfter('=function NewTask() {', ['', 'type NewTaskProps = {', '  onAdd: (title: string) => void', '}'], 0, -2), opReplace('=function NewTask() {', '()', '({ onAdd }: NewTaskProps)')),
      opBoth(opInsertAfter('function handleClick() {', ['    onAdd(text)']), opBoth(opInsertAfter('=    onAdd(text)', ["    setText('')"]),
        opInsertAfter("  const [text, setText] = useState('')", ["  console.log('NewTask render')"]))))), {mode: 'quick', until: W('D2', 2, 'handle'), tol: 28});
  type(W('D2', 2, 'handle'), 'handleAdd(title)', opInsertAt('function handleAdd() {', 'handleAdd(', 'title: string'), {mode: 'fast', until: W('D2', 2, 'adds'), tol: 28});
  type(W('D2', 2, 'adds'), 'title, no setText', opBoth(opReplace('title: text },', 'title: text', 'title'), opDeleteLines("=    setText('')", 1)), {until: W('D2', 2, 'show'), tol: 28});
  type(W('D2', 2, 'show'), '<NewTask onAdd={handleAdd} />', opInsertAfter('<h1>My tasks</h1>', ['      <NewTask onAdd={handleAdd} />']), {until: end('D2'), tol: 28});
  // D3: save, reload; focus <NewTask>; the pointer goes into the box. D4: milk → only NewTask render
  saveStep(W('D3', 0, 'save', 0, true), 'L11-new-task');
  reload(W('D3', 0, 'reload', 0, true));
  measureAt(W('D3', 0, 'This'), 'D3', (m) => checkAll([rowsAre(m, SORTED3), logsAre(m, [TB, NT, TL, MOUNT])]));
  focus(W('D3', 0, 'type'), 'focus <NewTask>', '<NewTask onAdd={handleAdd} />');
  hoverAt(W('D3', 0, 'box'), 'move into the box', INPUT);
  clickAt(W('D4', 0, 'type'), 'click the box', INPUT);
  typeApp(W('D4', 0, 'milk'), 'type milk', 'milk');
  measureAt(W('D4', 1, 'NewTask'), 'D4a', (m) => logsAre(m, [TB, NT, TL, MOUNT, ...times(4, [NT])]));
  unfocus(at('D4', 2));
  // D4: memo removed (slowDown stays); save, reload, Buy bread → still smooth; clear, Buy eggs, Add
  type(W('D4', 2, 'memo'), 'remove memo', opBoth(opBoth(opReplace('const TaskList = memo(function TaskList({', 'const TaskList = memo(', ''),
    opBoth(opReplaceRange('=function TaskList({', {after: '({'}, '}: TaskListProps) {', {at: '}:'}, ' tasks, onDelete '), opReplace('LAST', '})', '}'))), opDeleteLines('=  memo,', 1)), {mode: 'fast', until: W('D4', 2, 'save')});
  saveStep(W('D4', 2, 'save'), 'L12-no-memo', 'save', 30);
  reload(W('D4', 2, 'reload'), 'reload', 28);
  typeApp(W('D4', 2, 'fast', 0, true), 'type Buy bread fast', 'Buy bread', FAST_KEYS);
  measureAt(W('D4', 2, 'we', 2), 'D4b', (m) => checkAll([valueIs(m, 'Buy bread'), logsAre(m, [TB, NT, TL, MOUNT, ...times(9, [NT])])]));
  unfocus(at('D4', 3));
  clearBox(W('D4', 4, 'clear'));
  typeApp(W('D4', 4, 'type'), 'type Buy eggs', 'Buy eggs', {cps: 14});
  clickAt(W('D4', 4, 'click'), 'click Add', ADD, 0, 0, 25);
  measureAt(W('D4', 4, 'This'), 'D4c', (m) => checkAll([rowsAre(m, EGGS4), valueIs(m, ''), logsEnd(m, [NT, TB, NT, TL, UP100])]));
});

seg('SF', at('F1', 0) - 15, end('F1') + 15, () => {
  // F1: the experiment code goes (slowDown, the logs, logTime, the Profiler, useCallback, useMemo, the imports);
  // App.tsx is saved; main.tsx gets StrictMode back and is saved (= L13-clean); reload; Buy eggs + Add; back to App.tsx
  type(W('F1', 0, 'I'), 'delete slowDown', opBoth(opDeleteLines('// Pretend that this component is slow.', 8), opDeleteLines('slowDown(100)', 1)), {until: W('F1', 0, 'delete', 1)});
  // "I delete the render logs, the log time function and the Profiler" (one step, in that order)
  type(W('F1', 0, 'delete', 1), 'delete the logs, logTime, the Profiler', opBoth(opBoth(opDeleteLines("console.log('TaskBoard render')", 1), opBoth(opDeleteLines("console.log('NewTask render')", 1), opDeleteLines("console.log('TaskList render')", 1))),
    opBoth(opDeleteLines('function logTime(', 9), opBoth(opDeleteLines('=      </Profiler>', 1), opBoth(opDeleteLines('<Profiler id="List section"', 1), opShiftLines('=        <TaskList', 4, -1))))), {mode: 'fast', until: W('F1', 0, 'TaskList', 1), tol: 28});
  // "So handle delete becomes a normal function again, and sorted becomes a normal variable again."
  type(W('F1', 0, 'handle'), 'handleDelete + sorted: plain code', opBoth(opBoth(opReplace('const handleDelete = useCallback', 'const handleDelete = useCallback((id: string) => {', 'function handleDelete(id: string) {'), opReplace('}, [tasks])', '}, [tasks])', '}')),
    opBoth(opReplaceRange('const sorted = useMemo(', {after: 'sorted = '}, '=      [...tasks].sort((a, b) =>', {at: '[...tasks]'}, ''), opBoth(opShiftLines('a.title.localeCompare(b.title),', 1, -2), opDeleteLines('=      ),', 2)))), {mode: 'fast', until: W('F1', 0, 'Our'), tol: 30});
  type(W('F1', 0, 'Then'), 'the import', opReplaceRange('=import {', {after: '{'}, "} from 'react'", {at: '}'}, ' useState '), {mode: 'fast', until: W('F1', 0, 'And', 4), tol: 28});
  openFileStep(W('F1', 0, 'And', 4), 'main.tsx');
  type(W('F1', 0, 'in'), 'StrictMode back', opBoth(opInsertTop(["import { StrictMode } from 'react'"]), opReplace('=  <App />,', '<App />,', '<StrictMode>\n    <App />\n  </StrictMode>,')), {mode: 'quick', until: at('F1', 1), tol: 28});
  saveAllStep(W('F1', 1, 'file', 0, true), 'L13-clean', 'save', 30);
  reload(W('F1', 1, 'reload', 0, true), 'reload', 28);
  typeApp(W('F1', 1, 'Buy'), 'type Buy eggs', 'Buy eggs', {cps: 14, click: INPUT});
  clickAt(W('F1', 1, 'appears'), 'click Add', ADD, 0, 0, 25);
  measureAt(W('F1', 1, 'Our'), 'F1', (m) => checkAll([rowsAre(m, EGGS4), logsAre(m, [])]));
  openFileStep(W('F1', 1, 'code'), 'App.tsx');
});

// ---------------------------------------------------------------- checks on the plan (no browser)
if (files['App.tsx'] !== step('L13-clean') || files['main.tsx'] !== step('L13-clean', 'main.tsx')) problems.push('the edits do not end at L13-clean');
for (const n of fs.readdirSync(LIVE).filter((f) => /^L\d/.test(f))) for (const f of ['App.tsx', 'main.tsx']) for (const [i, l] of step(n, f).split('\n').entries()) if (l.length > WRAP_COLS) problems.push(`${n}/${f} line ${i + 1} is ${l.length} chars: wraps in the split editor`);
for (let i = 1; i < STEPS.length; i++) if (STEPS[i].seg === STEPS[i - 1].seg && STEPS[i].cue < STEPS[i - 1].cue) problems.push(`ORDER ${STEPS[i].label} (${STEPS[i].cue}) before ${STEPS[i - 1].label} (${STEPS[i - 1].cue})`);
for (const s of STEPS) { const g = SEGS[s.seg]; if (s.cue - (s.lead ?? 0) < g.a || s.cue > g.b) problems.push(`RANGE ${s.label} at ${s.cue} outside ${s.seg} ${g.a}–${g.b}`); }
// every steps-live save is used, in the order of the lesson
{
  const want = ['L02-no-strict', 'L03-ui', 'L04-slow', 'L04b-profiler', 'L05-memo', 'L06-delete', 'L07-callback-empty', 'L08-callback-tasks', 'L09-sorted', 'L10-use-memo', 'L11-new-task', 'L12-no-memo', 'L13-clean'];
  const got = STEPS.filter((s) => s.kind === 'save').map((s) => s.want);
  if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`saves ${got.join(',')} ≠ ${want.join(',')}`);
}
// StrictMode: L01 has it, L02–L12 do not, L13 has it again (the render counts need one render per update)
for (const n of fs.readdirSync(LIVE).filter((f) => /^L\d/.test(f))) {
  const has = step(n, 'main.tsx').includes('<StrictMode>');
  if (has !== (n === 'L01-start' || n === 'L13-clean')) problems.push(`${n}/main.tsx: StrictMode ${has ? 'on' : 'off'}`);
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
  s.est = Math.round((calSec ?? typeSec(s.op.size, s.cps) + opExtra(s.op.what)) * FPS);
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
        // no silence between the two sentences (the voice ran them together): the gap still goes between the sentences,
        // at the word boundary (never inside a sentence)
        if (s) sentencePts.push(Math.round(((s[0] + s[1]) / 2) * FPS)); else { sentencePts.push(Math.round((a + z) / 2)); badPts.push(`${key} after "${t.w}"`); }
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
if (badPts.length) notes.push(`${badPts.length} sentence ends with no silence found (gaps there go at the word boundary): ${badPts.slice(0, 8).join(', ')}`);
const wordEnds = Object.values(T.wt).flat().map((w) => w[1]);
// ---------------------------------------------------------------- the silent gaps
// E06I has no pause beats and no silent demo: every gap comes from the screen (typing, reloads, clicks)
const FIXED = [];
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
fs.writeFileSync(path.join(TDIR, 'gaps.json'), JSON.stringify({note: 'silent gaps put into the voice (voice frames); written by video/recorder/rec-E06I.mjs', provisional: T.provisional, voiceTotal: T.total, gaps: GAPS}, null, 1));

// on-screen labels for the silent typing (video frames), the reloads, the devtools, the terminal
const LABELS = STEPS.filter((s) => s.show).map((s) => ({from: shift(s.cue), to: shift(s.cue) + s.est + 24, text: s.show}));
const saveAt = (want) => shift(STEPS.find((s) => s.kind === 'save' && s.want === want).cue);
const manifestBase = {fps: FPS, dsf: DSF, sizes: {ED, APP, DT}, provisional: T.provisional, segs: {}, marks: {}, edMarks: {}, termMarks: {}, problems: [], labels: LABELS,
  reloads: RELOADS.map((r) => shift(r)), devtoolsOpen: shift(at('L3', 2)), gapsTotal: GAPS.reduce((a, g) => a + g.dur, 0),
  saves: Object.fromEntries(STEPS.filter((s) => s.kind === 'save').map((s) => [s.want, shift(s.cue)])),
  // the S1 opening reuses these moments of the recording (video frames): the B5 lag, the two C3 deletes
  hook: {b5Type: shift(W('B5', 0, 'fast')), c3Click1: shift(W('C3', 0, 'click')), c3Click2: shift(W('C3', 1, 'click'))},
  lint: shift(W('C4', 3, 'run')),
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
// ('\n' = click Add: the task is in the list, as it is after the segment before)
const firstStep = {SL: ['L01-start', ''], SA: ['L03-ui', ''], SB: ['L04b-profiler', 'milk'], SC: ['L06-delete', 'Buy bread'], SC6: ['L08-callback-tasks', 'Buy bread'],
  SD: ['L10-use-memo', 'Buy eggs\n'], SF: ['L12-no-memo', 'Buy eggs\n']};
for (const n of RUN) if (!SEGS[n]) throw new Error(`no segment ${n}`);
for (const p of [PORTS.vite, PORTS.cs, PORTS.chrome]) if (await portUp(p)) throw new Error(`port ${p} is busy`);
// the starter: the create-vite react-ts project of E04I (same versions), renamed "task-board", with this lesson's CSS
freshWorkspace({src: `${root}/lessons/E04I/steps/start`, ws});
for (const f of ['package.json', 'package-lock.json', 'index.html']) {
  const p = `${ws}/${f}`;
  if (fs.existsSync(p)) fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replaceAll('guest-list', 'task-board'));
}
fs.copyFileSync(`${LIVE}/index.css`, `${ws}/src/index.css`);
fs.writeFileSync(`${ws}/src/App.tsx`, step(firstStep[RUN[0]][0]));
fs.writeFileSync(`${ws}/src/main.tsx`, step(firstStep[RUN[0]][0], 'main.tsx'));
execFileSync('npm', ['install', '--offline', '--no-audit', '--no-fund', '--loglevel=error'], {cwd: ws, stdio: 'ignore'});
// C4 prints exactly one warning (App.tsx, exhaustive-deps, useCallback, 'tasks') with the L07 code: check it now, before
// anything is recorded (checked 2027-01-02 with oxlint on every step: only L07 warns)
{
  fs.writeFileSync(`${ws}/src/App.tsx`, step('L07-callback-empty'));
  const r = spawnSync('npm', ['run', 'lint'], {cwd: ws, encoding: 'utf8'});
  const warn = (r.stdout + r.stderr).split('\n').filter((l) => /warning|error/.test(l));
  if (warn.length !== 1 || !/src\/App\.tsx.*react-hooks\(exhaustive-deps\).*useCallback has a missing dependency: 'tasks'/.test(warn[0])) throw new Error(`npm run lint on L07 prints: ${warn.join(' | ') || '(nothing)'}`);
  log(`lint on L07: ${warn[0]}`);
  fs.writeFileSync(`${ws}/src/App.tsx`, step(firstStep[RUN[0]][0]));
}
SETTINGS['terminal.integrated.profiles.osx'].clean.env.PS1 = 'task-board $ ';
SETTINGS['files.trimTrailingWhitespace'] = true; // a blank line typed with Enter keeps no indent spaces in the saved file
SETTINGS['terminal.integrated.fontSize'] = 17;
const P = PORTS;
// the dev server: hidden (never on screen), its ports fixed on the command line
const vite = spawn(`${ws}/node_modules/.bin/vite`, ['--port', String(P.vite), '--strictPort'], {cwd: ws, stdio: ['ignore', fs.openSync(path.join(dir, 'vite.log'), 'w'), fs.openSync(path.join(dir, 'vite.log'), 'a')]});
for (let i = 0; i < 80 && !(await portUp(P.vite)); i++) await sleep(250);
if (!(await portUp(P.vite))) throw new Error('the dev server did not start');
const cs = await startCodeServer({dir, ws, port: P.cs, log});
const {browser, debugPort} = await launch({debugPort: P.chrome, dsf: DSF});

function checkFiles(want, only = ['App.tsx', 'main.tsx']) {
  for (const f of only) {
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
    const w = step(want, f);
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
  // the terminal once: an empty prompt, and the panel height (about 40% of the editor) for C4's lint output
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
    const title = (e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    const send = () => { const rows = [...document.querySelectorAll('li')].map(title); const k = JSON.stringify(rows); if (k !== last) { last = k; window.__recList?.(rows); } };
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
  const pg = await app.p.evaluate(({INPUT, ADD}) => {
    const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return {x: r.x, y: r.y, w: r.width, h: r.height}; };
    // a row's text = its title (from L06 each row also holds a Delete button)
    const title = (e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    return {
      rows: [...document.querySelectorAll('li')].map((e) => ({...box(e), text: title(e), del: box(e.querySelector('button'))})),
      input: box(document.querySelector(INPUT)), add: box(document.querySelector(ADD)), value: document.querySelector(INPUT)?.value,
    };
  }, {INPUT, ADD});
  const m = {rows: pg.rows.map((r) => ({...scale(r), text: r.text, del: scale(r.del)})), input: scale(pg.input), add: scale(pg.add), value: pg.value};
  m.console = (await consoleRows()).map((r) => ({...scale(r), text: r.text, error: r.error, repeat: r.repeat}));
  manifest.marks[name] = m;
  log(`mark ${name}: rows=${JSON.stringify(m.rows.map((r) => r.text))} value=${JSON.stringify(m.value)} console(${m.console.length})=${m.console.slice(-8).map((c) => `${c.error ? 'ERR ' : ''}${c.text.slice(0, 34)}${c.repeat > 1 ? ` x${c.repeat}` : ''}`).join(' | ')}`);
  if (SHOTS) await shots(name);
  if (check) { const err = check(m); if (err) { manifest.problems.push(`${name}: ${err}`); log(`PROBLEM ${name}: ${err}`); } else log(`check ${name} ✓`); }
}
// app-behaviour checks: return null when right, else what is wrong
// The Profiler prints the real time: 0–2 ms counts as "0 ms", 95–115 ms as "100 ms" (the script saw 100 and 101)
const msNorm = (t) => t.replace(/: (\d+) ms$/, (_, n) => (Number(n) <= 2 ? ': 0 ms' : Number(n) >= 95 && Number(n) <= 115 ? ': 100 ms' : `: ${n} ms`));
const lineTexts = (m) => m.console.flatMap((c) => Array(c.repeat).fill(msNorm(c.text)));
const short = (a) => a.map((t) => t.replace(' render', '').replace('List section ', '')).join(',');
function rowsAre(m, names) { const got = m.rows.map((r) => r.text); return JSON.stringify(got) === JSON.stringify(names) ? null : `rows ${JSON.stringify(got)}, want ${JSON.stringify(names)}`; }
function logsAre(m, want) { const got = lineTexts(m); return JSON.stringify(got) === JSON.stringify(want) ? null : `console [${short(got)}] (${got.length}), want [${short(want)}] (${want.length})`; }
function logsEnd(m, want) { const got = lineTexts(m).slice(-want.length); return JSON.stringify(got) === JSON.stringify(want) ? null : `console ends [${short(got)}], want [${short(want)}]`; }
function valueIs(m, v) { return m.value === v ? null : `box ${JSON.stringify(m.value)}, want ${JSON.stringify(v)}`; }
function noErrorLines(m) { const e = m.console.filter((c) => c.error); return e.length ? `errors/warnings: ${e.map((c) => c.text.slice(0, 40)).join(' | ')}` : null; }
function checkAll(list) { const e = list.map((x) => (typeof x === 'function' ? x() : x)).filter(Boolean); return e.length ? e.join('; ') : null; }
async function shots(name) {
  const d = path.join(dir, 'shots');
  fs.mkdirSync(d, {recursive: true});
  for (const [k, p] of [['editor', ed.p], ['app', app.p], ['devtools', app.dp]]) await p.screenshot({path: path.join(d, `${name}-${k}.png`)}).catch(() => {});
}
// C4: where the lint warning and the plugin name are in the terminal (device px inside the editor clip)
async function termMark(name) {
  if (SHOTS) await shots(`term-${name}`);
  const r = await ed.p.evaluate(() => {
    const rows = [...document.querySelectorAll('.part.panel .xterm-rows > div')];
    const box = (e) => { const b = e.getBoundingClientRect(); return {x: b.x, y: b.y, w: b.width, h: b.height}; };
    const i = rows.findIndex((e) => e.textContent.includes('warning'));
    if (i < 0) return null;
    let j = i;
    while (j + 1 < rows.length && rows[j + 1].textContent.trim() && !rows[j].textContent.includes("'tasks'")) j++;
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
  if (!/react-hooks\(exhaustive-deps\).*useCallback has a missing dependency: 'tasks'/.test(r.text.replace(/\s+/g, ' '))) { manifest.problems.push(`terminal mark ${name}: ${r.text.slice(0, 80)}`); }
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
  if (typed) {
    await appClick(INPUT);
    for (const ch of typed) { if (ch === '\n') await appClick(ADD); else await app.p.keyboard.type(ch); await sleep(150); }
    await sleep(1500);
  }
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
