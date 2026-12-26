/**
 * E01I · "How React updates the screen": the INTERVIEW version of the first video (owner 2026-12-26). Standalone, own app
 * ("Road trip": App → Playlist → SongList → 3 × Song, lessons/E01I/steps by make_steps.py). Script: lessons/E01I/script.json
 * (script_src.py, from lessons/E01/interview-v2/script-draft.md). Kit: ../../codealong. Model: ../E01/E01.tsx.
 *
 * Timing: every screen action sits on a WORD of the voice: W(scene, beat, word, nth, end). ./words.json holds each beat's
 * words (script_src.py); ./wordtimes.json holds their real times (lessons/E01I/retime.py, after the voice import). Until then
 * a word's time is estimated from its place in the beat.
 * Facts: real screenshots (lessons/E01I/captures/i-*.png, Chrome 158, React 19.3.1, Vite 8.4.4); the console is drawn from
 * the REAL messages of the same run (CONSOLE in app.gen.ts: per shot, the new messages); the expanded React element (B3) is
 * the real object's own properties (ELEMENT). Every save is checked to end on its step file (checkStages); no typing is
 * faster than 26 characters a second (E01I_SPEED).
 */
import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {
  BrowserWindow,
  ConsolePanel,
  ConsoleRow,
  CONSOLE_BAR_H,
  CONSOLE_ROW_H,
  CONSOLE_TABS_H,
  Desk,
  EditorWindow,
  FONT,
  K,
  Label,
  MONO,
  Mode,
  Place,
  Pointer,
  PointerMove,
  Rect,
  SIZE,
  Stage,
  Span,
  TitleCard,
  TreeItem,
  active,
  applyStage,
  checkStages,
  fade,
  glide,
  groupConsole,
  insertAt,
  layoutAt,
  makeClock,
  rectOf,
  rowOf,
  shotToWindow,
  stagesAt,
  treeRowY,
  typeSpan,
} from '../../codealong';
import timingJson from './timing.json';
import wordsJson from './words.json';
import wordTimesJson from './wordtimes.json';
import {APP_CH1, APP_END, APP_ITEM, APP_NOTE, APP_PEEK, APP_S1, APP_S2, APP_SECTION, APP_START, CONSOLE, ELEMENT, RECTS} from './app.gen';
import {AnswerCard, CompareTrees, HouseDrawing, QuestionCard, RenderTree, SummaryCard, TitleOnlyCard, TriggerRenderCommit, TwoRules} from './Diagrams';

type Cap = {type: string; text: string; obj?: boolean};
type Timing = {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
const timing = timingJson as unknown as Timing;
const TOTAL = timing.total;
const clock = makeClock(timing);
const {at, beatEnd, end} = clock;
/** Each beat's words as "fnv1a:length" (the script text itself stays out of this repo). */
const WORDS = wordsJson as unknown as Record<string, string[]>;
const fnv = (word: string) => {
  let h = 0x811c9dc5;
  for (const ch of new TextEncoder().encode(word.toLowerCase())) h = Math.imul(h ^ ch, 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
};
const LEN = (w: string) => Number(w.split(':')[1]);
const WT = wordTimesJson as unknown as Record<string, [number, number][]>;
const PAUSE_BEATS = new Set(['A4:4', 'A8:2', 'A12:2', 'B6:3', 'C3:3', 'C8:2', 'C11:1']);

/** The frame where `word` (its nth time in that beat) is spoken; `endOf`: where it ends. */
const W = (id: string, b: number, word: string, nth = 0, endOf = false) => {
  const key = `${id}:${b}`;
  const ws = WORDS[key];
  if (!ws) throw new Error(`E01I: no beat ${key} in words.json`);
  const h = fnv(word);
  const idx = ws.map((w, i) => (w.split(':')[0] === h ? i : -1)).filter((i) => i >= 0)[nth];
  if (idx === undefined) throw new Error(`E01I: "${word}" #${nth} not in ${key}`);
  const real = WT[key]?.[idx];
  if (real) return endOf ? real[1] : real[0];
  const a = at(id, b);
  const z = beatEnd(id, b) - 18 - (PAUSE_BEATS.has(key) ? 45 : 0);
  const len = ws.reduce((s, w) => s + LEN(w) + 1, 0);
  let x = 0;
  for (let i = 0; i < idx; i++) x += LEN(ws[i]) + 1;
  if (endOf) x += LEN(ws[idx]);
  return Math.round(a + ((z - a) * x) / len);
};
/** The end of a beat's window for an action: just before the next beat starts. */
const said = (id: string, b: number) => beatEnd(id, b) - 4;

// =====================================================================================================================
// The file: typed stages, checked against the real step files at every save
// =====================================================================================================================
const MAX_CPS = 26;
export const E01I_SPEED: string[] = [];
let text = APP_START;
const LIST: Stage[] = [];
const push = (s: Stage) => {
  const n = s.ins.replace(/^ +/, '').replace(/\n */g, '\n').length;
  if (n > 4 && (n / Math.max(1, s.typeTo - s.typeFrom)) * 30 > MAX_CPS) E01I_SPEED.push(`"${s.ins.slice(0, 30)}" ${((n / (s.typeTo - s.typeFrom)) * 30).toFixed(0)} cps`);
  LIST.push(s);
  text = applyStage(text, s);
};
const before = (anchor: string, nth = 0) => insertAt(text, anchor, '', {before: true, nth});
const after = (anchor: string, nth = 0) => insertAt(text, anchor, '', {nth});
const add = (pos: number, ins: string, from: number, latest: number) => {
  const t = typeSpan(from, ins.replace(/\n */g, '\n').length, latest);
  push({at: pos, ins, typeFrom: t.from, typeTo: t.to});
};
const replaceAt = (pos: number, del: number, ins: string, from: number, to: number) => {
  const selectTo = from + Math.min(14, Math.max(6, Math.round((to - from) * 0.25)));
  const deleteAt = selectTo + 4;
  const t = typeSpan(deleteAt + 3, ins.replace(/\n */g, '\n').length, to);
  push({at: pos, del, ins, selectFrom: from, selectTo, deleteAt, typeFrom: ins ? t.from : deleteAt, typeTo: ins ? t.to : deleteAt + 1});
};
const replace = (old: string, ins: string, from: number, to: number, nth = 0) => replaceAt(before(old, nth), old.length, ins, from, to);
/** Whole new lines typed at the start of the line at `pos`: Enter, then the text; the window is shared by length. */
const lines = (pos: number, block: string, from: number, to: number) => {
  const ls = block.match(/[^\n]*\n/g) ?? [];
  if (ls.join('') !== block) throw new Error(`E01I: block must end with a newline: ${block.slice(0, 30)}`);
  const w = ls.map((l) => Math.max(3, l.trim().length + 2));
  const sum = w.reduce((a, b) => a + b, 0);
  let t = from;
  let p = pos;
  ls.forEach((l, i) => {
    const d = ((to - from) * w[i]) / sum;
    push({at: p, ins: '\n', typeFrom: Math.round(t), typeTo: Math.round(t) + 1});
    const body = l.slice(0, -1);
    if (body) {
      const s = typeSpan(Math.round(t) + 2, body.replace(/^ */, '').length, Math.round(t + d) - 1);
      push({at: p, ins: body, typeFrom: s.from, typeTo: s.to});
    }
    p += l.length;
    t += d;
  });
};
const SAVES: number[] = [];
const saveAt = (frame: number, expected: string, name: string) => {
  checkStages(APP_START, LIST, expected, name);
  SAVES.push(frame);
  return frame;
};

// ---------- A: the render messages, the play count, LikeButton
lines(after('function Playlist() {\n'), "  console.log('Playlist rendered')\n", W('A2B', 1, 'add'), said('A2B', 1));
lines(after('function SongList() {\n'), "  console.log('SongList rendered')\n", W('A2B', 2, 'add'), said('A2B', 2));
lines(after('}: { title: string }) {\n'), "  console.log('Song rendered:', title)\n", W('A2B', 3, 'print'), W('A2B', 3, 'Why'));
const saveS1 = saveAt(W('A2B', 4, 'save', 0, true), APP_S1, 's1-logs');
lines(after("  console.log('Song rendered:', title)\n"), '  const [plays, setPlays] = useState(0)\n', W('A7', 2, 'add'), W('A7', 2, 'set'));
replace('  return <li>{title}</li>\n', '  return (\n    <li>\n      {title}\n    </li>\n  )\n', W('A7', 2, 'set'), said('A7', 2));
lines(before('    </li>\n  )'), '      <button onClick={() => setPlays(plays + 1)}>\n        Plays: {plays}\n      </button>\n', at('A7', 3), said('A7', 3));
const saveS2 = saveAt(W('A7', 4, 'save', 0, true), APP_S2, 's2-plays');
lines(before('function SongList() {'), "function LikeButton() {\n  console.log('LikeButton rendered')\n", W('A11', 0, 'Below'), said('A11', 0));
lines(before('function SongList() {'), '  const [likes, setLikes] = useState(0)\n', W('A11', 1, 'Inside'), W('A11', 1, 'state', 0, true));
lines(before('function SongList() {'), '  return (\n    <button onClick={() => setLikes(likes + 1)}>\n      Likes: {likes}\n    </button>\n  )\n}\n\n', W('A11', 1, 'state', 0, true) + 3, W('A11', 2, 'Delete') - 6);
replace('  const [likes, setLikes] = useState(0)\n', '', W('A11', 2, 'Delete'), W('A11', 2, 'and'));
replace('      <button onClick={() => setLikes(likes + 1)}>\n        Likes: {likes}\n      </button>\n', '', W('A11', 2, 'and'), said('A11', 2));
lines(before('      <SongList />'), '      <LikeButton />\n', W('A11', 3, 'put'), said('A11', 3));
const saveCh1 = saveAt(W('A11', 4, 'save', 0, true), APP_CH1, 'ch1');

// ---------- B: the element, the peek test
replaceAt(before('return (\n    <li>'), 'return'.length, 'const item =', W('B2', 2, 'store'), said('B2', 2));
lines(after('    </li>\n  )\n'), '  console.log(item)\n', W('B2', 3, 'print'), said('B2', 3));
lines(after('  console.log(item)\n'), '  return item\n', W('B2', 4, 'return'), said('B2', 4));
const saveItem = saveAt(W('B2', 5, 'save', 0, true), APP_ITEM, 'x-item');
replaceAt(before('const item = (\n    <li>'), 'const item ='.length, 'return', W('B5', 1, 'change'), W('B5', 1, 'So'));
replace('  console.log(item)\n  return item\n', '', W('B5', 1, 'remove'), said('B5', 1));
lines(before("  console.log('LikeButton rendered')"), "  const btn = document.querySelector('button')\n", W('B5', 3, 'In'), W('B5', 3, 'Then'));
replaceAt(before("')\n  const [likes"), 2, ", page says:',\n    btn?.textContent)", W('B5', 3, 'Then'), said('B5', 3));
const savePeek = saveAt(W('B5', 5, 'save', 0, true), APP_PEEK, 'x-peek');
replace("  const btn = document.querySelector('button')\n", '', W('B9', 0, 'delete'), W('B9', 0, 'lines'));
replaceAt(before(", page says:'"), ", page says:',\n    btn?.textContent)".length, "')", W('B9', 0, 'lines', 0, true), W('B9', 0, 'save'));
const saveCh2 = saveAt(W('B9', 0, 'file', 0, true), APP_CH1, 'ch2');

// ---------- C: the note, big text, the section
add(after('      {title}'), ' <input placeholder="Note" />', W('C2', 2, 'add'), said('C2', 2));
const saveNote = saveAt(W('C2', 3, 'save', 0, true), APP_NOTE, 'c-note');
lines(after("  console.log('Playlist rendered')\n"), '  const [big, setBig] = useState(false)\n', W('C6', 2, 'First'), said('C6', 2));
lines(before('      <SongList />'),
  '      <label>\n        <input\n          type="checkbox"\n          checked={big}\n          onChange={(e) => setBig(e.target.checked)}\n        />\n        Big text\n      </label>\n',
  W('C6', 3, 'Then'), said('C6', 3));
replace('      <SongList />\n', '      <div style={{ fontSize: big ? 30 : 20 }}>\n        <SongList />\n      </div>\n', at('C7', 0), W('C7', 1, 'save'));
const saveBig = saveAt(W('C7', 1, 'save', 0, true), APP_END, 'end (big)');
const DIV = '      <div style={{ fontSize: big ? 30 : 20 }}>\n        <SongList />\n      </div>\n';
const SECTION = '      {big ? (\n        <section style={{ fontSize: 30 }}>\n          <SongList />\n        </section>\n      ) : (\n        <div style={{ fontSize: 20 }}>\n          <SongList />\n        </div>\n      )}\n';
replace(DIV, SECTION, W('C10', 1, 'For'), said('C10', 2));
const saveSect = saveAt(W('C10', 3, 'save', 0, true), APP_SECTION, 'x-section');
replace(SECTION, DIV, W('C14', 0, 'change'), W('C14', 0, 'save'));
const saveEnd = saveAt(W('C14', 0, 'file', 0, true), APP_END, 'end');

const view = (f: number) => stagesAt(APP_START, LIST, f);
const lineIn = (t: string, needle: string, nth = 0) => {
  let i = -1;
  for (let q = 0; q <= nth; q++) i = t.indexOf(needle, i + 1);
  if (i < 0) throw new Error(`E01I: "${needle}" not in the file at that moment`);
  return t.slice(0, i).split('\n').length;
};
const TREE: TreeItem[] = [
  {name: 'node_modules', path: 'node_modules', depth: 0, dir: true},
  {name: 'public', path: 'public', depth: 0, dir: true},
  {name: 'src', path: 'src', depth: 0, dir: true, open: true},
  {name: 'App.tsx', path: 'src/App.tsx', depth: 1},
  {name: 'index.css', path: 'src/index.css', depth: 1},
  {name: 'main.tsx', path: 'src/main.tsx', depth: 1},
  {name: '.gitignore', path: '.gitignore', depth: 0},
  {name: '.oxlintrc.json', path: '.oxlintrc.json', depth: 0},
  {name: 'index.html', path: 'index.html', depth: 0},
  {name: 'package-lock.json', path: 'package-lock.json', depth: 0},
  {name: 'package.json', path: 'package.json', depth: 0},
  {name: 'README.md', path: 'README.md', depth: 0},
  {name: 'tsconfig.app.json', path: 'tsconfig.app.json', depth: 0},
  {name: 'tsconfig.json', path: 'tsconfig.json', depth: 0},
  {name: 'tsconfig.node.json', path: 'tsconfig.node.json', depth: 0},
  {name: 'vite.config.ts', path: 'vite.config.ts', depth: 0},
];
const TREE_FOCUS: Span<string>[] = [
  {from: W('T1', 1, 'open', 1), to: at('T1', 2), v: 'ALL'},
  {from: W('T1B', 1, 'App'), to: at('T1B', 2), v: 'src/App.tsx'},
];

// ---------- layout
const toSplit = W('T2', 1, 'browser');
const MODES: [number, Mode][] = [[0, 'editor'], [toSplit, 'split']];

// ---------- code focus (one band at a time)
type CF = {from: number; to: number; v: [number, number]};
const CODE_FOCUS: CF[] = [];
const hl = (from: number, to: number, a: string, z?: string, nth = 0) => {
  const t = view(from).text;
  CODE_FOCUS.push({from, to, v: [lineIn(t, a, nth), lineIn(t, z ?? a, nth)]});
};
hl(at('T1B', 2), at('T1B', 3), 'export default function App', '  return <Playlist />');
hl(at('T1B', 3), W('T1B', 3, 'It'), 'function Playlist() {', '    </main>');
hl(W('T1B', 3, 'It'), at('T1B', 4), 'const [likes, setLikes]', undefined);
hl(at('T1B', 4), at('T1B', 5), 'function SongList() {', '<Song title="Night Drive"');
hl(at('T1B', 5), at('T1B', 6), 'function Song({', '  return <li>');
hl(W('A4', 2, 'In'), beatEnd('A4', 2), 'const [likes, setLikes]');
hl(at('A7', 1), beatEnd('A7', 1), 'function Song({');
hl(W('A9', 2, 'The'), beatEnd('A9', 3), 'const [plays, setPlays]');
hl(W('A10', 3, "Let's"), W('A10', 3, 'Only'), 'const [likes, setLikes]');
hl(W('A10', 3, 'Only'), beatEnd('A10', 3), '      <button onClick={() => setLikes', '      </button>');
hl(at('A12', 1), beatEnd('A12', 1), 'function LikeButton() {', '  const [likes, setLikes]');
hl(at('B2', 0), beatEnd('B2', 1), '  return (\n    <li>', '    </li>\n  )', 2);
hl(at('B9', 1), beatEnd('B9', 2), 'function LikeButton() {', "  console.log('LikeButton rendered')");
hl(at('C8', 0), beatEnd('C8', 1), '      <div style={{ fontSize: big', '      </div>');
hl(at('C11', 0), beatEnd('C11', 0), '      {big ? (', '      )}');
const codeFocus = (f: number) => {
  let v: [number, number] | undefined;
  for (const s of CODE_FOCUS) if (f >= s.from && f < s.to) v = s.v;
  return v;
};

// ---------- scrolling: keep the line being typed (or the focused line) in view (~17 rows)
const ROWS = 17;
const SCROLL = (() => {
  const events: [number, number][] = [[at('T1B', 2), 0]];
  for (const s of LIST) {
    const f = (s.selectFrom ?? s.typeFrom) - 8;
    events.push([f, view(Math.max(0, s.selectFrom ?? s.typeFrom)).text.slice(0, s.at).split('\n').length]);
  }
  for (const c of CODE_FOCUS) events.push([c.from - 6, Math.round((c.v[0] + c.v[1]) / 2)]);
  events.sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [[0, 0]];
  let top = 0;
  for (const [f, line] of events) {
    if (line < top + 2 || line > top + ROWS - 3) {
      top = Math.max(0, line - 7);
      out.push([f, top]);
    }
  }
  return out;
})();
const scrollTop = (f: number) => Math.min(glide(SCROLL, f, 20), Math.max(0, view(f).text.split('\n').length - ROWS + 2));
const caretOn = (f: number) => LIST.some((s) => f >= (s.selectFrom ?? s.typeFrom) - 8 && f < s.typeTo + 40);
const dirtyAt = (f: number) => {
  let last = -1;
  for (const sf of SAVES) if (sf <= f) last = sf;
  return LIST.some((s) => (s.selectFrom ?? s.typeFrom) > last && (s.selectFrom ?? s.typeFrom) <= f);
};

// =====================================================================================================================
// Browser: real screenshots, the console docked under the page from A3
// =====================================================================================================================
const BR_SPLIT = rectOf('split', 'browser');
const VIEW: Rect = {x: 384, y: 0, w: 512, h: 340};
const CONSOLE_H = 410;
const OBJ_H = 640; // B3: the console grows while the element is open
const SHOT = (n: string) => `lessons/E01I/${n}.png`;
const consoleOpen = W('A3', 0, 'open');
const SHOTS: [number, string][] = [[0, 'i-start']];
const CLEARS: number[] = [];
const RELOADS: number[] = [];
const shotAt = (f: number, name: string) => {
  SHOTS.push([f, name]);
  return f;
};
const clickThen = (f: number, name: string) => {
  shotAt(f + 4, name);
  return f;
};
const clearAt = (f: number) => {
  CLEARS.push(f);
  return f;
};
const reloadAt = (f: number, name: string, blank = 14) => {
  RELOADS.push(f);
  shotAt(f + blank, name);
  return f;
};
shotAt(saveS1 + 14, 'i-s1-saved');
const reloadA3 = reloadAt(W('A3', 1, 'reload', 0, true) + 6, 'i-s1-reload');
const clearA4 = clearAt(W('A4', 3, 'clear', 0, true));
const clickA5 = clickThen(W('A5', 0, 'click', 0, true), 'i-s1-likes');
shotAt(saveS2 + 14, 'i-s2-saved');
const clearA8 = clearAt(W('A8', 0, 'clear', 0, true));
const clickA9 = clickThen(W('A9', 0, 'click', 0, true), 'i-s2-plays');
shotAt(saveCh1 + 14, 'i-ch1-saved');
const clearA12 = clearAt(W('A12', 0, 'clear', 0, true));
const clickA13 = clickThen(W('A13', 0, 'click', 0, true), 'i-ch1-likes');
shotAt(saveItem + 14, 'i-item-saved');
const openObj = W('B3', 0, 'open', 0, true);
shotAt(savePeek + 14, 'i-peek-saved');
const clearB6 = clearAt(W('B6', 1, 'clear', 0, true));
const clickB7 = clickThen(W('B7', 0, 'click', 0, true), 'i-peek-likes');
shotAt(saveCh2 + 14, 'i-ch2-saved');
shotAt(saveNote + 14, 'i-note-saved');
const clickBoxC3 = W('C3', 0, 'Click', 0, true);
const typeEndC3 = said('C3', 0);
for (let i = 1; i <= 11; i++) shotAt(Math.round(clickBoxC3 + 8 + ((typeEndC3 - clickBoxC3 - 8) * i) / 11), `i-note-type-${String(i).padStart(2, '0')}`);
const clickC4 = clickThen(W('C4', 0, 'click', 0, true), 'i-note-plays');
shotAt(saveBig + 14, 'i-big-saved');
const clickBoxC7 = W('C7', 3, 'type');
const typeEndC7 = W('C7', 3, 'Then');
for (let i = 1; i <= 11; i++) shotAt(Math.round(clickBoxC7 + 8 + ((typeEndC7 - clickBoxC7 - 8) * i) / 11), `i-big-type-${String(i).padStart(2, '0')}`);
const clickC7a = clickThen(W('C7', 3, 'two'), 'i-big-plays1');
const clickC7b = clickThen(W('C7', 3, 'times', 0, true) + 4, 'i-big-plays2');
const clickC9 = clickThen(W('C9', 0, 'tick', 0, true), 'i-big-on');
const clickC10 = clickThen(W('C10', 3, 'untick', 0, true), 'i-big-off');
shotAt(saveSect + 14, 'i-sect-saved');
const clickC12 = clickThen(W('C12', 0, 'tick', 0, true), 'i-sect-on');
shotAt(saveEnd + 14, 'i-end-saved');
SHOTS.sort((a, b) => a[0] - b[0]);
if (SHOTS.some(([t, n], i) => i > 0 && t === SHOTS[i - 1][0] && n !== SHOTS[i - 1][1])) throw new Error('E01I: two shots at one frame');

const shotState = (f: number) => {
  let i = 0;
  for (let q = 0; q < SHOTS.length; q++) if (f >= SHOTS[q][0]) i = q;
  const [t, name] = SHOTS[i];
  const afterReload = RELOADS.some((r) => t > r && t <= r + 20);
  return {name, shot: SHOT(name), swapAt: i > 0 ? t : undefined, prevShot: i > 0 && !afterReload ? SHOT(SHOTS[i - 1][1]) : null};
};
const reloading = (f: number) => RELOADS.some((r) => {
  const s = SHOTS.find(([t]) => t > r);
  return f >= r && f < (s ? s[0] : r + 14);
});

// ---------- the console: REAL captured messages, grouped like Chrome; a clear adds Chrome's grey line
const msgsOf = (name: string): Cap[] => ((CONSOLE[name] ?? []) as Cap[]).map((m) => ((m as Cap).obj ? {...m, text: `▸ ${m.text}`} : m));
const CLEARED: ConsoleRow = {text: 'Console was cleared', count: 1, cleared: true};
const consoleRowsAt = (f: number): ConsoleRow[] => {
  let start = -1;
  let cleared = false;
  for (const c of CLEARS) if (c <= f && c > start) {
    start = c;
    cleared = true;
  }
  for (const r of RELOADS) if (r <= f && r > start) {
    start = r;
    cleared = false;
  }
  const msgs: Cap[] = [];
  for (const [t, name] of SHOTS) if (t <= f && t > start) msgs.push(...msgsOf(name));
  const rows = groupConsole(msgs);
  return cleared ? [CLEARED, ...rows] : rows;
};
const rowH = (r: ConsoleRow) => (r.info ? CONSOLE_ROW_H + 30 : r.text.length > 44 ? CONSOLE_ROW_H + 30 * Math.ceil(r.text.length / 44 - 1) : CONSOLE_ROW_H);
const visibleRows = (rows: ConsoleRow[], h: number) => {
  const room = h - CONSOLE_TABS_H - CONSOLE_BAR_H - 6;
  const out: ConsoleRow[] = [];
  let used = 0;
  for (let i = rows.length - 1; i >= 0; i--) {
    used += rowH(rows[i]);
    if (used > room) break;
    out.unshift(rows[i]);
  }
  return {rows: out, shift: rows.length - out.length};
};
type CFocus = {from: number; to: number; text: string; text2?: string; badge?: boolean; noRows?: boolean; last?: boolean};
const ALL = {text: 'Playlist rendered', text2: 'Song rendered: Night Drive'};
const CONSOLE_FOCUS: CFocus[] = [
  {from: at('A3', 2), to: at('A3', 4), ...ALL},
  {from: at('A3', 4), to: at('A3B', 0), text: 'Download the React DevTools'},
  {from: at('A3B', 0), to: at('A3B', 1), text: 'Playlist rendered', badge: true, noRows: true},
  {from: at('A3B', 4), to: beatEnd('A3B', 4), text: 'Playlist rendered', badge: true, noRows: true},
  {from: at('A5', 1), to: at('A5', 2), ...ALL},
  {from: at('A5', 2), to: at('A6', 0), text: 'Song rendered: Blue Sky', text2: 'Song rendered: Night Drive'},
  {from: at('A9', 1), to: at('A10', 0), text: 'Song rendered: Blue Sky'},
  {from: at('A13', 1), to: at('A13', 2), text: 'LikeButton rendered'},
  {from: W('B7', 2, 'look'), to: at('B7', 3), text: 'LikeButton rendered, page says'},
];
const consoleFocus = (f: number, all: ConsoleRow[]) => {
  const s = CONSOLE_FOCUS.find((x) => f >= x.from && f < x.to);
  if (!s) return undefined;
  const idx = all.map((r, i) => (r.text.startsWith(s.text) ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return undefined;
  const a = s.last ? idx[idx.length - 1] : idx[0];
  let z = a;
  if (s.text2) {
    const j = all.map((r, i) => (r.text.startsWith(s.text2!) ? i : -1)).filter((i) => i >= 0);
    if (j.length) z = Math.max(a, j[j.length - 1]);
  }
  return {rows: s.noRows ? undefined : ([a, z] as [number, number]), badge: s.badge ? a : undefined};
};

// ---------- B3: the open React element, Chrome's expanded view of the REAL object (own properties, A→Z like Chrome)
type Prop = {name: string; enumerable: boolean; value: {type: string; subtype: string | null; value?: unknown; description?: string}};
const PROPS = ([...(ELEMENT.properties as Prop[])]).sort((a, b) => (a.name < b.name ? -1 : 1));
const show = (p: Prop): {v: string; c: string; more: boolean} => {
  const {type, subtype, value, description} = p.value;
  if (p.name === 'props') return {v: "{children: Array(2)}", c: '#202124', more: true};
  if (p.name === '_store') return {v: '{validated: 0}', c: '#202124', more: true};
  if (subtype === 'null') return {v: 'null', c: '#80868B', more: false};
  if (type === 'string') return {v: `"${value}"`, c: '#C41A16', more: false};
  if (type === 'symbol') return {v: String(description), c: '#C41A16', more: false};
  if (subtype === 'error') return {v: 'Error: react-stack-top-frame', c: '#202124', more: true}; // the stack itself is not shown
  return {v: String(description ?? 'Object').split('\n')[0], c: '#202124', more: true};
};
const OBJ_FOCUS: Span<string[]>[] = [
  {from: W('B3', 2, 'Some'), to: at('B3', 3), v: PROPS.filter((p) => p.name.startsWith('_')).map((p) => p.name)},
  {from: at('B3', 4), to: at('B3', 5), v: ['type']},
  {from: at('B3', 5), to: at('B3', 6), v: ['props', 'props.0', 'props.1', 'props.2']},
  {from: at('B3', 6), to: at('B3', 7), v: ['type', 'props', 'props.0', 'props.1', 'props.2']},
];
const ObjectView: React.FC<{f: number; w: number; h: number}> = ({f, w, h}) => {
  const lit = active(OBJ_FOCUS, f) ?? [];
  const propsOpen = f >= at('B3', 5);
  const dimUnderscore = f >= W('B3', 2, 'ignore');
  const row = (key: string, depth: number, body: React.ReactNode, tri: '' | '▸' | '▾', opacity = 1) => (
    <div key={key} style={{display: 'flex', alignItems: 'center', height: 32, whiteSpace: 'nowrap', overflow: 'hidden', paddingLeft: 16 + depth * 26, opacity,
      background: lit.includes(key) ? 'rgba(79,140,255,0.16)' : undefined, boxShadow: lit.includes(key) ? `inset 5px 0 0 ${K.focusBar}` : undefined}}>
      <span style={{width: 22, color: '#5F6368', fontSize: 18}}>{tri}</span>
      {body}
    </div>
  );
  const name = (n: string, enumerable: boolean) => <span style={{color: enumerable ? '#881391' : '#B87FC0'}}>{n}</span>;
  const out: React.ReactNode[] = [];
  out.push(row('head', 0, <span style={{color: '#202124', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{ELEMENT.summary as string}</span>, '▾'));
  for (const p of PROPS) {
    const s = show(p);
    const o = dimUnderscore && p.name.startsWith('_') ? 0.4 : 1;
    out.push(row(p.name, 1, <span>{name(p.name, p.enumerable)}<span style={{color: '#202124'}}>: </span><span style={{color: s.c}}>{s.v}</span></span>, s.more ? (p.name === 'props' && propsOpen ? '▾' : '▸') : '', o));
    if (p.name === 'props' && propsOpen) {
      out.push(row('props.0', 2, <span>{name('children', true)}: Array(2)</span>, '▾'));
      out.push(row('props.1', 3, <span><span style={{color: '#1A1AA6'}}>0</span>: <span style={{color: '#C41A16'}}>"Blue Sky"</span></span>, ''));
      out.push(row('props.2', 3, <span style={{whiteSpace: 'nowrap'}}><span style={{color: '#1A1AA6'}}>1</span>: {"{$$typeof: Symbol(react.transitional.element), type: 'button', …}"}</span>, '▸'));
    }
  }
  out.push(row('proto', 1, <span>{name('[[Prototype]]', false)}: Object</span>, '▸'));
  return (
    <div style={{position: 'absolute', left: 0, top: CONSOLE_TABS_H + CONSOLE_BAR_H + CONSOLE_ROW_H, width: w, height: h - CONSOLE_TABS_H - CONSOLE_BAR_H - CONSOLE_ROW_H,
      background: '#FFFFFF', fontFamily: MONO, fontSize: 21, overflow: 'hidden', fontVariantLigatures: 'none', paddingTop: 4}}>{out}</div>
  );
};
const objOpen = (f: number) => f >= openObj && f < savePeek;
const consoleHeight = (f: number) => {
  if (f < consoleOpen) return 0;
  const grow = (a: number, z: number, x: number) => a + (z - a) * (1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3));
  if (f < openObj) return grow(0, CONSOLE_H, (f - consoleOpen) / 12);
  if (f < savePeek - 30) return grow(CONSOLE_H, OBJ_H, (f - openObj) / 12);
  return grow(OBJ_H, CONSOLE_H, (f - (savePeek - 30)) / 12);
};

// ---------- browser focus boxes: element rects of the screenshot
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const R = (shot: string): any => RECTS[shot] ?? {};
const none: Rect = {x: 0, y: 0, w: 0, h: 0};
type NR = Rect & {text: string};
const btnR = (shot: string, label: string, nth = 0): Rect => ((R(shot).buttons ?? []) as NR[]).filter((b) => b.text.trim().startsWith(label))[nth] ?? none;
const liR = (shot: string, i: number): Rect => ((R(shot).lis ?? []) as NR[])[i] ?? none;
const noteR = (shot: string, i: number): Rect => ((R(shot).notes ?? []) as Rect[])[i] ?? none;
const labelR = (shot: string): Rect => ((R(shot).labels ?? [])[0] as Rect) ?? none;
const checkR = (shot: string): Rect => ((R(shot).checks ?? [])[0] as Rect) ?? none;
const h1R = (shot: string): Rect => ((R(shot).h1 ?? [])[0] as Rect) ?? none;
const listR = (shot: string): Rect => ((R(shot).lists ?? [])[0] as Rect) ?? none;
const BROWSER_FOCUS: Span<Rect>[] = [
  {from: W('T2', 2, 'heading'), to: W('T2', 2, 'Below'), v: h1R('i-start')},
  {from: W('T2', 2, 'Below'), to: W('T2', 2, 'And'), v: btnR('i-start', 'Likes')},
  {from: W('T2', 2, 'And'), to: at('A1', 0), v: listR('i-start')},
  {from: W('A4', 2, 'In'), to: at('A4', 3), v: btnR('i-s1-saved', 'Likes')},
  {from: W('A9', 1, 'Blue'), to: at('A9', 2), v: liR('i-s2-plays', 0)},
  {from: at('A13', 2), to: at('A13', 3), v: btnR('i-ch1-likes', 'Likes')},
  {from: at('B6', 0), to: at('B6', 1), v: btnR('i-peek-saved', 'Likes')},
  {from: at('B7', 1), to: W('B7', 2, 'look'), v: btnR('i-peek-likes', 'Likes')},
  {from: W('B7', 2, 'real'), to: at('B7', 3), v: btnR('i-peek-likes', 'Likes')},
  {from: at('C3', 1), to: at('C3', 2), v: noteR('i-note-type-11', 0)},
  {from: W('C4', 1, 'play'), to: W('C4', 1, 'And'), v: btnR('i-note-plays', 'Plays', 0)},
  {from: W('C4', 1, 'And'), to: at('C4', 2), v: noteR('i-note-plays', 0)},
  {from: at('C4', 3), to: at('C4', 4), v: liR('i-note-plays', 0)},
  {from: at('C4', 4), to: at('C5', 0), v: btnR('i-note-plays', 'Plays', 0)},
  {from: W('C7', 2, 'note'), to: W('C7', 2, 'This'), v: liR('i-big-saved', 0)},
  {from: at('C8', 0), to: at('C8', 1), v: labelR('i-big-plays2')},
  {from: at('C8', 1), to: at('C8', 2), v: listR('i-big-plays2')},
  {from: W('C9', 1, 'The', 1), to: at('C9', 2), v: liR('i-big-on', 0)},
  {from: W('C10', 4, 'look'), to: at('C11', 0), v: liR('i-sect-saved', 0)},
  {from: at('C11', 0), to: at('C11', 1), v: labelR('i-sect-saved')},
  {from: at('C12', 1), to: at('C12', 2), v: liR('i-sect-on', 0)},
];

// =====================================================================================================================
// The mouse pointer
// =====================================================================================================================
const inBrowser = (x: number, y: number) => {
  const p = shotToWindow(BR_SPLIT.w, BR_SPLIT.h, VIEW, x, y, CONSOLE_H, true);
  return {x: BR_SPLIT.x + p.x, y: BR_SPLIT.y + p.y};
};
const centre = (r: Rect) => inBrowser(r.x + r.w / 2, r.y + r.h / 2);
const near = (r: Rect, dx = 70, dy = 30) => ({x: centre(r).x + dx, y: centre(r).y + dy});
const REST = {x: 1840, y: 260};
const clearBtn = {x: BR_SPLIT.x + 30, y: BR_SPLIT.y + BR_SPLIT.h - CONSOLE_H + CONSOLE_TABS_H + CONSOLE_BAR_H / 2};
const ADDRESS = {x: BR_SPLIT.x + 300, y: BR_SPLIT.y + 82};
const ED_FULL = rectOf('editor', 'editor');
const appRowFull = {x: ED_FULL.x + 120, y: ED_FULL.y + 44 + treeRowY(rowOf(TREE, 'src/App.tsx')) + SIZE.treeRow / 2};
const go = (atF: number, to: {x: number; y: number}, arrive: number, click = false): PointerMove => ({at: atF, x: to.x + 4, y: to.y + 6, dur: Math.max(4, arrive - atF), click});
const rest = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 30});
const hide = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 1, hide: true});
const showP = (f: number, x = 1700, y = 700): PointerMove => ({at: f, x, y, dur: 1});
const LIKES = btnR('i-start', 'Likes');
const PLAYS = (shot: string, i: number) => btnR(shot, 'Plays', i);
// B3: the first element row (the console tail before the click); its ▸ sits at the row's left
const objRow = {x: BR_SPLIT.x + 70, y: BR_SPLIT.y + BR_SPLIT.h - CONSOLE_H + CONSOLE_TABS_H + CONSOLE_BAR_H + CONSOLE_ROW_H + 24};
const lead = (f: number, arrive: number, min = 16) => Math.min(f, arrive - min);
const POINTER: PointerMove[] = [
  showP(end('S1') - 10, 1500, 820),
  go(W('T1B', 1, 'App'), appRowFull, W('T1B', 1, 'App', 0, true) + 6),
  hide(at('T2', 0) + 10),
  showP(at('A3', 1)),
  go(lead(at('A3', 1) + 1, reloadA3), ADDRESS, reloadA3 - 4),
  rest(reloadA3 + 10),
  go(lead(at('A4', 3), clearA4), clearBtn, clearA4, true),
  go(clearA4 + 6, near(LIKES, 90, 26), clearA4 + 40),
  go(lead(at('A5', 0), clickA5), centre(LIKES), clickA5, true),
  rest(clickA5 + 14),
  hide(at('A6', 0)),
  showP(at('A8', 0) - 10),
  go(lead(at('A8', 0), clearA8), clearBtn, clearA8, true),
  go(at('A8', 1), near(PLAYS('i-s2-saved', 0), 80, 26), W('A8', 1, 'Blue')),
  go(lead(at('A9', 0), clickA9), centre(PLAYS('i-s2-saved', 0)), clickA9, true),
  rest(clickA9 + 14),
  hide(at('A10', 0)),
  showP(at('A12', 0) - 10),
  go(lead(at('A12', 0), clearA12), clearBtn, clearA12, true),
  go(at('A12', 2), near(LIKES, 90, 26), at('A12', 2) + 30),
  go(lead(at('A13', 0), clickA13), centre(LIKES), clickA13, true),
  rest(clickA13 + 14),
  hide(at('A14', 0)),
  showP(at('B3', 0)),
  go(lead(at('B3', 0) + 1, openObj), objRow, openObj, true),
  rest(openObj + 20),
  hide(at('B4', 0)),
  showP(at('B6', 1) - 10),
  go(lead(at('B6', 1), clearB6), clearBtn, clearB6, true),
  go(at('B6', 3), near(LIKES, 90, 26), at('B6', 3) + 30),
  go(lead(at('B7', 0), clickB7), centre(LIKES), clickB7, true),
  rest(clickB7 + 14),
  hide(at('B8', 0)),
  showP(at('C3', 0)),
  go(lead(at('C3', 0) + 1, clickBoxC3), centre(noteR('i-note-saved', 0)), clickBoxC3, true),
  go(at('C3', 3), near(PLAYS('i-note-type-11', 0), 80, 26), at('C3', 3) + 30),
  go(lead(at('C4', 0), clickC4), centre(PLAYS('i-note-type-11', 0)), clickC4, true),
  rest(clickC4 + 14),
  hide(at('C5', 0)),
  showP(at('C7', 3) - 10),
  go(lead(at('C7', 3), clickBoxC7), centre(noteR('i-big-saved', 0)), clickBoxC7, true),
  go(lead(typeEndC7, clickC7a), centre(PLAYS('i-big-type-11', 0)), clickC7a, true),
  go(clickC7a + 6, centre(PLAYS('i-big-plays1', 0)), clickC7b, true),
  rest(clickC7b + 14),
  go(at('C8', 2), near(checkR('i-big-plays2'), 50, 24), at('C8', 2) + 30),
  go(lead(at('C9', 0), clickC9), centre(checkR('i-big-plays2')), clickC9, true),
  rest(clickC9 + 14),
  go(lead(at('C10', 3), clickC10), centre(checkR('i-big-on')), clickC10, true),
  rest(clickC10 + 14),
  go(at('C11', 1), near(checkR('i-sect-saved'), 50, 24), at('C11', 1) + 30),
  go(lead(at('C12', 0), clickC12), centre(checkR('i-sect-saved')), clickC12, true),
  rest(clickC12 + 14),
  hide(at('C13', 0)),
];

// =====================================================================================================================
// Labels (one at a time): the topic of each part, the keys, the code link; the pause prompt
// =====================================================================================================================
const LABELS: Span<string>[] = [
  {from: W('T1', 1, 'link'), to: at('T1', 2), v: 'Starter code: link in the description'},
  {from: at('A1', 0), to: at('A1', 1), v: 'What triggers a re-render?'},
  {from: W('A3', 0, 'open') - 20, to: at('A3', 1), v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: at('A3', 1), to: reloadA3 + 20, v: '⌘ R   /   Ctrl + R'},
  {from: at('B1', 0), to: at('B1', 1), v: 'What is the virtual DOM?'},
  {from: at('C1', 0), to: at('C1', 1), v: 'What is reconciliation?'},
];
const PAUSE_LABEL = '⏸  Pause and think';
const PAUSE_AT: [string, number, string][] = [['A4', 4, 'A5'], ['A8', 2, 'A9'], ['A12', 2, 'A13'], ['B6', 3, 'B7'], ['C3', 3, 'C4'], ['C8', 2, 'C9'], ['C11', 1, 'C12']];
const PAUSES: Span<string>[] = PAUSE_AT.map(([id, beat, next]) => ({from: W(id, beat, 'Pause'), to: at(next, 0), v: PAUSE_LABEL}));
const labelAt = (f: number) => {
  const s = PAUSES.find((x) => f >= x.from && f < x.to) ?? LABELS.find((x) => f >= x.from && f < x.to);
  if (!s) return null;
  return {text: s.v, opacity: Math.min(fade(f, s.from, 8), 1 - fade(f, s.to - 8, 8))};
};

// =====================================================================================================================
// Full-screen parts: diagrams and cards (one per scene); a run of them shares one solid background
// =====================================================================================================================
type Part = (f: number, o: number) => React.ReactNode;
const ans = (id: string, words: [string, number?][], text: string[]): [number, string][] => words.map(([w, n], i) => [W(id, 2, w, n ?? 0), text[i]]);
const PARTS: Record<string, Part> = {
  A6: (f, o) => <RenderTree f={f} opacity={o} t={[at('A6', 0), W('A6', 1, 'SongList'), W('A6', 1, 'three'), W('A6', 2, 're'), W('A6', 3, 'every'), W('A6', 3, 'every', 1), at('A6', 5)]} />,
  A14: (f, o) => <AnswerCard f={f} opacity={o} question="When does a component re-render?" qAt={W('A14', 1, 'When')}
    lines={ans('A14', [['A'], ['First'], ['Second'], ['third'], ['Now'], ['even']], [
      'First render: when the page loads.',
      'After that, it re-renders when its own state changes,',
      'when its parent re-renders,',
      'or when a context that it uses changes.',
      'A re-render starts where the state changed, then goes down to all children.',
      'Children re-render even if their props did not change.'])} />,
  B4: (f, o) => <HouseDrawing f={f} opacity={o} t={[W('B4', 1, 'house'), W('B4', 2, 'new'), W('B4', 3, 'compares'), W('B4', 4, 'fixes')]} />,
  B8: (f, o) => <TriggerRenderCommit f={f} opacity={o} t={[at('B8', 1), at('B8', 2), at('B8', 3), W('B8', 3, 'browser'), at('B8', 5)]} />,
  B11: (f, o) => <AnswerCard f={f} opacity={o} question="What is the virtual DOM?" qAt={W('B11', 1, 'What')}
    lines={ans('B11', [['When'], ['describe'], ['People'], ['builds'], ['commit']], [
      'When a component renders, it returns React elements: plain JavaScript objects.',
      'They describe what the screen should look like.',
      'The tree of all these objects is often called the virtual DOM.',
      'React builds this tree in the render step.',
      'In the commit step, React changes the real DOM to match it.'])} />,
  C5: (f, o) => <CompareTrees f={f} opacity={o} t={[at('C5', 1), at('C5', 3), at('C5', 4), at('C5', 5), W('C5', 6, 'different'), at('C5', 7)]} />,
  C13: (f, o) => <TwoRules f={f} opacity={o} t={[at('C13', 1), at('C13', 2), at('C13', 3), at('C13', 4)]} />,
  C15: (f, o) => <AnswerCard f={f} opacity={o} question="What is reconciliation?" qAt={W('C15', 1, 'What')}
    lines={ans('C15', [['Reconciliation'], ['compares'], ['If'], ['But'], ['lists']], [
      'Reconciliation is how React decides what to change on the page.',
      'After a render, React compares the new tree with the old tree.',
      'Same type, same place: React keeps it and updates only what changed.',
      'Different type: React removes the old element and its state, then creates a new one.',
      'In lists, React uses keys to match the items.'])} />,
  D1: (f, o) => <TitleOnlyCard f={f} opacity={o} title="Interview questions" sub="Answer each one in your mind first" subAt={at('D1', 2)} />,
  D2: (f, o) => <QuestionCard f={f} opacity={o} n={1} question="Does a re-render always change the DOM?" qAt={at('D2', 0)} answer="No." aAt={W('D2', 1, 'no')}
    notes={[[at('D2', 2), 'A re-render only makes a new tree. If nothing is different, the commit changes nothing.'], [at('D2', 3), 'Blue Sky: only one number changed on the page.']]} />,
  D3: (f, o) => <QuestionCard f={f} opacity={o} n={2} question="If a parent re-renders, do its children re-render too?" qAt={at('D3', 0)} answer="Yes, by default." aAt={W('D3', 1, 'yes')}
    notes={[[W('D3', 2, 'memo'), 'To skip a child: memo, or the React Compiler.'], [at('D3', 3), 'First try: move the state down.']]} />,
  D4: (f, o) => <QuestionCard f={f} opacity={o} n={3} question="Is the virtual DOM faster than the real DOM?" qAt={at('D4', 0)} answer="Not by itself." aAt={at('D4', 2)}
    notes={[[at('D4', 3), 'You describe the screen. React finds the smallest set of changes.']]} />,
  D5: (f, o) => <QuestionCard f={f} opacity={o} n={4} question="Why did my component's state suddenly reset?" qAt={at('D5', 0)} answer="Three common reasons" aAt={at('D5', 1)}
    notes={[[at('D5', 2), '1. An element above it changed type.'], [at('D5', 3), '2. Its key changed.'], [at('D5', 5), '3. It is written inside another component.']]} />,
  D6: (f, o) => <QuestionCard f={f} opacity={o} n={5} question="What is React Fiber?" qAt={at('D6', 0)} answer="The engine for render and reconciliation" aAt={at('D6', 2)}
    notes={[[at('D6', 3), 'It splits render work into small pieces, so urgent work can go first.'], [at('D6', 4), 'Normal updates and the commit are not paused.']]} />,
  D7: (f, o) => <QuestionCard f={f} opacity={o} n={6} question="I call setLikes three times in one click. How many renders?" qAt={at('D7', 0)} answer="One." aAt={W('D7', 1, 'one')}
    notes={[[at('D7', 2), 'React groups the updates, then renders one time.'], [at('D7', 3), 'This is called batching.']]} />,
  D8: (f, o) => <QuestionCard f={f} opacity={o} n={7} question="Does a component re-render because its props changed?" qAt={at('D8', 0)} answer="Not by itself." aAt={W('D8', 1, 'alone')}
    notes={[[at('D8', 2), 'It re-renders because its parent re-rendered.'], [at('D8', 3), 'Our songs: same props, but they still re-rendered.']]} />,
  D9: (f, o) => <QuestionCard f={f} opacity={o} n={8} question="Why does my console log print twice?" qAt={at('D9', 0)} answer="Strict Mode, only in development" aAt={at('D9', 1)}
    notes={[[at('D9', 2), 'It calls components two times to find bugs. Users never see it.'], [at('D9', 3), 'Keep it on.']]} />,
  Z1: (f, o) => <SummaryCard f={f} opacity={o} t={[at('Z1', 1), at('Z1', 2), at('Z1', 3), at('Z1', 4)]} tail={at('Z1', 6)} />,
};
const ORDER = timing.scenes.map((s) => s.id);
const isPart = (id: string | undefined) => !!id && id in PARTS;
const Parts: React.FC = () => {
  const f = useCurrentFrame();
  const i = ORDER.findIndex((id) => {
    const s = clock.scene(id);
    return f >= s.from && f < s.from + s.dur;
  });
  if (i < 0) return null;
  const id = ORDER[i];
  // the run of full-screen scenes this one belongs to: its background fades in at the run start, out at the run end
  let a = i;
  while (isPart(ORDER[a - 1]) && isPart(ORDER[a])) a--;
  let z = i;
  while (isPart(ORDER[z + 1]) && isPart(ORDER[z])) z++;
  if (!isPart(id)) return null;
  const runFrom = clock.scene(ORDER[a]).from;
  const runEnd = end(ORDER[z]);
  const bg = Math.min(fade(f, runFrom, 12), 1 - fade(f, runEnd - 14, 14));
  const s = clock.scene(id);
  const o = Math.min(fade(f, s.from, 12), 1 - fade(f, s.from + s.dur - 10, 10));
  return (
    <>
      <AbsoluteFill style={{background: K.desk, opacity: bg}} />
      {PARTS[id](f, Math.min(o, bg))}
    </>
  );
};

// ---------- A2: the small words card over the editor while the two words are explained
const WordsCard: React.FC = () => {
  const f = useCurrentFrame();
  const from = at('A2', 1);
  const to = beatEnd('A2', 4);
  if (f < from - 2 || f >= to) return null;
  const o = Math.min(fade(f, from, 10), 1 - fade(f, to - 10, 10));
  const items: [number, string, string][] = [
    [W('A2', 1, 'Rendering'), 'render', 'React calls your component'],
    [W('A2', 3, 'first', 1), 'first render', 'when the page loads'],
    [W('A2', 3, 'After'), 're-render', 'any render after that'],
  ];
  return (
    <div style={{position: 'absolute', left: 120, top: 300, width: 900, padding: '34px 44px', borderRadius: 22, background: '#141925', border: `2px solid ${K.focusBar}`,
      boxShadow: '0 24px 60px rgba(0,0,0,0.5)', opacity: o, fontFamily: FONT}}>
      {items.map(([t, h, d]) => (
        <div key={h} style={{display: 'flex', gap: 22, alignItems: 'baseline', fontSize: 36, marginTop: 10, marginBottom: 10, opacity: fade(f, t, 10)}}>
          <span style={{fontFamily: MONO, color: K.comp, minWidth: 250, whiteSpace: 'nowrap'}}>{h}</span>
          <span style={{color: K.dim}}>=</span>
          <span style={{color: '#E6E9EF'}}>{d}</span>
        </div>
      ))}
      <div style={{fontSize: 30, color: K.dim, marginTop: 18, opacity: fade(f, at('A2', 2), 10)}}>Rendering does not mean drawing on the screen.</div>
    </div>
  );
};

const Opening: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= end('S1')) return null;
  return (
    <TitleCard
      episode="React interview questions"
      title="How React updates the screen"
      points={['What triggers a re-render', 'What the virtual DOM really is', 'How reconciliation works', 'Interview questions and answers']}
      at={[at('S1', 0), W('S1', 0, 'What'), W('S1', 1, 'What'), W('S1', 1, 'What', 1), W('S1', 2, 'answer')]}
      out={end('S1') - 12}
    />
  );
};

const VOICE = 'lessons/E01I/voice.wav';
export const E01I: React.FC = () => {
  const f = useCurrentFrame();
  const Lt = layoutAt(MODES, f);
  const lab = labelAt(f);
  const v = view(f);
  const bs = shotState(f);
  const cH = consoleHeight(f);
  const panelH = Math.max(CONSOLE_H, Math.round(cH));
  const all = consoleRowsAt(f);
  const {rows, shift} = visibleRows(all, panelH);
  const cf = consoleFocus(f, all);
  const blank = reloading(f);
  const obj = objOpen(f);
  return (
    <Desk>
      {!timing.provisional && <Audio src={staticFile(VOICE)} />}
      <Place s={Lt.editor}>
        {(w, h) => (
          <EditorWindow
            w={w}
            h={h}
            f={f}
            project="playlist"
            tree={TREE}
            treeFocus={active(TREE_FOCUS, f)}
            sidebar={Lt.sidebar}
            tabs={[{path: 'src/App.tsx', name: 'App.tsx', dirty: dirtyAt(f)}]}
            activeTab="src/App.tsx"
            text={v.text}
            lang="tsx"
            scrollTop={scrollTop(f)}
            focus={codeFocus(f)}
            cursor={caretOn(f) ? v.cursor : null}
            selection={v.selection}
            typing={!!v.typing}
            panel={Lt.panel}
            breadcrumb="src  ›  App.tsx"
            wrap
          />
        )}
      </Place>
      <Place s={Lt.browser}>
        {(w, h) => (
          <BrowserWindow
            w={w}
            h={h}
            f={f}
            tabTitle="playlist"
            url="localhost:5173"
            shot={blank ? null : bs.shot}
            prevShot={blank ? null : bs.prevShot}
            swapAt={bs.swapAt}
            view={VIEW}
            top
            focus={active(BROWSER_FOCUS, f) ?? null}
            focusMargin={6}
            consoleH={cH}
            consolePanel={
              <div style={{position: 'relative', width: w, height: panelH}}>
                <ConsolePanel
                  w={w}
                  h={panelH}
                  rows={blank ? [] : obj ? [{text: 'Song rendered: Blue Sky', count: 1}] : rows}
                  focusRows={!obj && cf?.rows && cf.rows[1] - shift >= 0 ? [Math.max(0, cf.rows[0] - shift), cf.rows[1] - shift] : undefined}
                  badgeFocus={!obj && cf?.badge !== undefined ? cf.badge - shift : undefined}
                />
                {obj ? <ObjectView f={f} w={w} h={panelH} /> : null}
              </div>
            }
          />
        )}
      </Place>
      <WordsCard />
      {f >= end('S1') - 12 ? <Pointer moves={POINTER} f={f} /> : null}
      <Parts />
      <Opening />
      {lab ? <Label text={lab.text} opacity={lab.opacity} /> : null}
    </Desk>
  );
};
export const E01I_TOTAL = TOTAL;
