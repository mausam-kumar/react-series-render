/**
 * E03I · "Why React needs keys": the third INTERVIEW video (owner 2026-12-27). Standalone, own app ("Shopping list":
 * App → ShoppingList with `items`, `text`, `selectedId`; Item rows with their own `amount`; ShopPanel with its own `where`),
 * lessons/E03I/steps by make_steps.py. Script: lessons/E03I/script.json (script_src.py, from lessons/E03I/script-draft.md).
 * Kit: ../../codealong. Model: ../E02I/E02I.tsx.
 *
 * Timing: every screen action sits on a WORD of the voice: W(scene, beat, word, nth, end). ./words.json holds each beat's
 * words as hashes (script_src.py); ./wordtimes.json holds their real times (lessons/E03I/retime.py, after the voice import).
 * Facts: real screenshots (lessons/E03I/captures, Chrome headless, React 19.3.1, Vite 8.4.4); the console is drawn from the
 * REAL messages of the same run (CONSOLE in app.gen.ts). Typing in the page replays one real frame per character (`-vN`).
 * Every save is checked to end on its step file (checkStages); no typing is faster than 26 characters a second (E03I_SPEED).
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
  shotToWindow,
  stagesAt,
  typeSpan,
} from '../../codealong';
import timingJson from './timing.json';
import wordsJson from './words.json';
import wordTimesJson from './wordtimes.json';
import {APP_A1, APP_B1, APP_C1, APP_C2, APP_C3, APP_END, APP_START, CONSOLE, MS, RECTS} from './app.gen';
import {AnswerCard, KeyMatchDiagram, QuestionCard, ResetDiagram, SummaryCard, TitleOnlyCard} from './Diagrams';

type Cap = {type: string; text: string; ms: number};
type Timing = {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
const timing = timingJson as unknown as Timing;
const TOTAL = timing.total;
const clock = makeClock(timing);
const {at, beatEnd, end} = clock;
const WORDS = wordsJson as unknown as Record<string, string[]>;
const fnv = (word: string) => {
  let h = 0x811c9dc5;
  for (const ch of new TextEncoder().encode(word.toLowerCase())) h = Math.imul(h ^ ch, 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
};
const LEN = (w: string) => Number(w.split(':')[1]);
const WT = wordTimesJson as unknown as Record<string, [number, number][]>;
const PAUSE_AT: [string, number, string][] = [['B2', 1, 'B3'], ['C2', 1, 'C3'], ['D2', 0, 'D3']];
const PAUSE_BEATS = new Set(PAUSE_AT.map(([id, b]) => `${id}:${b}`));

/** The frame where `word` (its nth time in that beat) is spoken; `endOf`: where it ends. */
const W = (id: string, b: number, word: string, nth = 0, endOf = false) => {
  const key = `${id}:${b}`;
  const ws = WORDS[key];
  if (!ws) throw new Error(`E03I: no beat ${key} in words.json`);
  const h = fnv(word);
  const idx = ws.map((w, i) => (w.split(':')[0] === h ? i : -1)).filter((i) => i >= 0)[nth];
  if (idx === undefined) throw new Error(`E03I: "${word}" #${nth} not in ${key}`);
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
const said = (id: string, b: number) => beatEnd(id, b) - 4;

// =====================================================================================================================
// App.tsx: typed stages, checked against the real step files at every save
// =====================================================================================================================
const MAX_CPS = 26;
export const E03I_SPEED: string[] = [];
let text = APP_START;
const LIST: Stage[] = [];
const push = (s: Stage) => {
  const n = s.ins.replace(/^ +/, '').replace(/\n */g, '\n').length;
  if (n > 4 && (n / Math.max(1, s.typeTo - s.typeFrom)) * 30 > MAX_CPS) E03I_SPEED.push(`"${s.ins.slice(0, 30)}" ${((n / (s.typeTo - s.typeFrom)) * 30).toFixed(0)} cps`);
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
const lines = (pos: number, block: string, from: number, to: number) => {
  const ls = block.match(/[^\n]*\n/g) ?? [];
  if (ls.join('') !== block) throw new Error(`E03I: block must end with a newline: ${block.slice(0, 30)}`);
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

// ---------- A3: key={index}
add(after('{items.map((item'), ', index', W('A3', 1, 'add'), W('A3', 1, 'Then'));
lines(after('          <Item\n'), '            key={index}\n', W('A3', 1, 'add', 1), said('A3', 1));
const saveA3 = saveAt(W('A3', 2, 'file', 0, true), APP_A1, 'a1-index');
// ---------- B5: key={item.id}
replace('key={index}', 'key={item.id}', W('B5', 1, 'change'), W('B5', 1, 'Now'));
replace(', index', '', W('B5', 1, 'remove'), W('B5', 1, 'Save'));
const saveB5 = saveAt(W('B5', 1, 'file', 0, true), APP_B1, 'b1-id');
// ---------- C1: key={Math.random()}
replace('key={item.id}', 'key={Math.random()}', W('C1', 2, 'Change'), W('C1', 2, 'and'));
const saveC1 = saveAt(W('C1', 2, 'save', 0, true), APP_C1, 'c1-random');
// ---------- C4: key={item.name}
replace('key={Math.random()}', 'key={item.name}', W('C4', 0, 'change'), W('C4', 0, 'and'));
const saveC4 = saveAt(W('C4', 0, 'save', 0, true), APP_C2, 'c2-name');
// ---------- C5: key={item.id} again
replace('key={item.name}', 'key={item.id}', W('C5', 3, 'change'), W('C5', 3, 'Save'));
const saveC5 = saveAt(W('C5', 3, 'file', 0, true), APP_C3, 'c3-id');
// ---------- D4: key on the panel
add(before('item={selected} />'), 'key={selected.id} ', W('D4', 0, 'add'), W('D4', 0, 'Save'));
const saveD4 = saveAt(W('D4', 0, 'file', 0, true), APP_END, 'end');

const view = (f: number) => stagesAt(APP_START, LIST, f);
const lineIn = (t: string, needle: string, nth = 0) => {
  let i = -1;
  for (let q = 0; q <= nth; q++) i = t.indexOf(needle, i + 1);
  if (i < 0) throw new Error(`E03I: "${needle}" not in the file at that moment`);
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
  {from: W('T1B', 0, 'App'), to: at('T1B', 1), v: 'src/App.tsx'},
];

// ---------- layout
const toSplit = W('T2', 1, 'browser');
const MODES: [number, Mode][] = [[0, 'editor'], [toSplit, 'split']];

// ---------- code focus (one band at a time)
type CF = {from: number; to: number; v: [number, number]};
const CODE_FOCUS: CF[] = [];
const hl = (from: number, to: number, a: string, z?: string, na = 0, nz = na) => {
  const t = view(from).text;
  CODE_FOCUS.push({from, to, v: [lineIn(t, a, na), lineIn(t, z ?? a, nz)]});
};
hl(at('T1B', 1), at('T1B', 2), 'export default function App', '  return <ShoppingList />');
hl(at('T1B', 2), W('T1B', 2, 'second'), 'const [items, setItems]', "{ id: 'bread', name: 'Bread' },");
hl(W('T1B', 2, 'second'), W('T1B', 2, 'third'), 'const [text, setText]');
hl(W('T1B', 2, 'third'), at('T1B', 3), 'const [selectedId, setSelectedId]');
hl(at('T1B', 3), end('T1B'), 'function handleAdd', 'setItems([item, ...items])');
hl(at('T1C', 0), at('T1C', 1), '{items.map((item) => (', '))}');
hl(at('T1C', 1), at('T1C', 2), 'function Item(', 'onChange={(e) => setAmount');
hl(at('T1C', 2), end('T1C'), 'function ShopPanel', 'onChange={(e) => setWhere');
hl(at('A2', 1), end('A2B'), '{items.map(', '))}');
hl(at('B2', 0), end('B2'), 'key={index}');
hl(at('B7', 0), end('B7'), 'key={item.id}');
hl(at('C2', 0), end('C2'), 'key={Math.random()}');
hl(W('C3', 2, 'Add'), W('C3', 2, 'map'), 'const [text, setText]');
hl(W('C3', 2, 'map'), at('C3', 3), 'key={Math.random()}');
hl(at('C3', 3), end('C3'), 'const [amount, setAmount]');
hl(W('C5B', 0, 'Look'), end('C5B'), 'crypto.randomUUID()');
hl(W('D1', 1, 'panel'), at('D1', 2), '<ShopPanel item={selected} />');
hl(at('D1', 2), W('D1', 2, 'Type', 1), 'const [where, setWhere]');
hl(at('D3', 2), end('D3'), '<ShopPanel item={selected} />');
hl(at('D4', 1), end('D4'), '<ShopPanel key={selected.id}');
const codeFocus = (f: number) => {
  let v: [number, number] | undefined;
  for (const s of CODE_FOCUS) if (f >= s.from && f < s.to) v = s.v;
  return v;
};

// ---------- scrolling: keep the line being typed (or the focused line) in view
const ROWS = 17;
const SCROLL = (() => {
  const events: [number, number][] = [[at('T1B', 1), 0]];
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
// Browser: real screenshots, the console docked under the page from A1
// =====================================================================================================================
const BR_SPLIT = rectOf('split', 'browser');
const VIEW: Rect = {x: 374, y: 0, w: 532, h: 320};
const CONSOLE_H = 420;
const SHOT = (n: string) => `lessons/E03I/${n}.png`;
const consoleOpen = W('A1', 1, 'open');
const SHOTS: [number, string][] = [[0, 'e-start']];
const RELOADS: number[] = [];
const MSGS: [number, Cap][] = [];
const shotAt = (f: number, name: string, msgs = true) => {
  SHOTS.push([f, name]);
  if (msgs) for (const m of (CONSOLE[name] ?? []) as Cap[]) MSGS.push([f, m]);
  return f;
};
const clickThen = (f: number, name: string) => {
  shotAt(f + 4, name);
  return f;
};
const reloadAt = (f: number, name: string, blank = 14) => {
  RELOADS.push(f);
  shotAt(f + blank, name);
  return f;
};
/** Typing in the page from frame a to z: one real frame per character (`name-vN`), then the final shot. */
const typeAt = (a: number, z: number, name: string) => {
  let n = 0;
  while (MS[`${name}-v${n + 1}`] !== undefined) n++;
  if (!n) throw new Error(`E03I: no typing frames for ${name}`);
  const step = Math.max(3, Math.min(8, (z - a) / n));
  for (let k = 1; k <= n; k++) SHOTS.push([Math.round(a + step * (k - 1)) + 1, `${name}-v${k}`]);
  SHOTS.push([Math.round(a + step * n) + 2, name]);
  return {from: a, to: Math.round(a + step * n)};
};
const reloadT2 = 0;
const reloadA1 = reloadAt(W('A1', 1, 'reload', 0, true) + 6, 'e-a1-reload');
shotAt(saveA3 + 14, 'e-a3-saved');
const reloadA3 = reloadAt(W('A3', 2, 'reload', 0, true) + 6, 'e-a3-reload');
const typeB1a = typeAt(W('B1', 1, 'type', 0, true) + 2, W('B1', 1, 'So'), 'e-b1-typed');
const typeB1b = typeAt(W('B1', 2, 'type', 0, true) + 2, W('B1', 2, 'When'), 'e-b1-milk');
const clickB3 = clickThen(W('B3', 0, 'click', 0, true), 'e-b3-add-index');
shotAt(saveB5 + 14, 'e-b5-saved');
const reloadB5 = reloadAt(W('B5', 1, 'reload', 0, true) + 6, 'e-b5-reload');
const typeB5a = typeAt(W('B5', 2, 'type', 0, true) + 2, W('B5', 2, 'In', 1), 'e-b5-typed');
const typeB5b = typeAt(W('B5', 2, 'type', 1, true) + 2, W('B5', 2, 'click'), 'e-b5-milk');
const clickB5 = clickThen(W('B5', 2, 'top', 0, true), 'e-b5-add-id');
shotAt(saveC1 + 14, 'e-c1-saved');
const reloadC1 = reloadAt(W('C1', 2, 'reload', 0, true) + 6, 'e-c1-reload');
const typeC1 = typeAt(W('C1', 3, 'type', 0, true) + 2, said('C1', 3), 'e-c1-typed');
const typeC3 = typeAt(W('C3', 0, 'M', 0, true) + 2, W('C3', 0, 'M', 0, true) + 10, 'e-c3-typed-m');
shotAt(saveC4 + 14, 'e-c4-saved');
const delC4 = clickThen(W('C4', 1, 'box', 0, true), 'e-c4-cleared');
const typeC4 = typeAt(W('C4', 1, 'type', 0, true) + 2, W('C4', 1, 'click'), 'e-c4-rice');
const clickC4 = clickThen(W('C4', 1, 'top', 0, true), 'e-c4-dup');
// the leftover duplicate Rice row (from C4) shows only for a moment: reload right after the save
const reloadC5 = reloadAt(saveC5 + 10, 'e-c5-reload');
const typeD1 = typeAt(W('D1', 2, 'Type', 1, true) + 2, said('D1', 2) + 30, 'e-d1-typed');
const clickD3 = clickThen(W('D3', 0, 'Apples', 0, true), 'e-d3-apples');
shotAt(saveD4 + 14, 'e-d4-saved');
const clickD4a = clickThen(W('D4', 2, 'Rice', 0, true), 'e-d4-rice');
const typeD4 = typeAt(W('D4', 2, 'type', 0, true) + 2, W('D4', 2, 'Then'), 'e-d4-typed');
const clickD4b = clickThen(W('D4', 2, 'Apples', 0, true), 'e-d4-apples-key');
const clickD4c = clickThen(W('D4', 4, 'Rice', 0, true), 'e-d4-rice-again');
SHOTS.sort((a, b) => a[0] - b[0]);
MSGS.sort((a, b) => a[0] - b[0]);
if (SHOTS.some(([t, n], i) => i > 0 && t === SHOTS[i - 1][0] && n !== SHOTS[i - 1][1])) throw new Error('E03I: two shots at one frame');
for (let i = 1; i < SHOTS.length; i++) if (SHOTS[i][0] < SHOTS[i - 1][0]) throw new Error('E03I: shots out of order');
void reloadT2;

const shotState = (f: number) => {
  let i = 0;
  for (let q = 0; q < SHOTS.length; q++) if (f >= SHOTS[q][0]) i = q;
  const [t, name] = SHOTS[i];
  const afterReload = RELOADS.some((r) => t > r && t <= r + 20);
  const typing = /-v\d+$/.test(name) || /-v\d+$/.test(SHOTS[i - 1]?.[1] ?? '');
  return {name, shot: SHOT(name), swapAt: i > 0 && !typing ? t : undefined, prevShot: i > 0 && !afterReload && !typing ? SHOT(SHOTS[i - 1][1]) : null};
};
const reloading = (f: number) => RELOADS.some((r) => {
  const s = SHOTS.find(([t]) => t > r);
  return f >= r && f < (s ? s[0] : r + 14);
});

// ---------- the console: REAL captured messages (React's %s formats filled in, like Chrome), grouped like Chrome
const chromeText = (m: Cap): Cap => {
  let t = m.text;
  const a = t.match(/^([\s\S]*?)%s%s([\s\S]*?information\.) ([\s\S]*?) ?$/);
  if (a) t = a[1] + a[3] + a[2];
  const b = t.match(/^([\s\S]*?)`%s`([\s\S]*) (\S+)$/);
  if (b) t = `${b[1]}\`${b[3]}\`${b[2]}`;
  return {...m, text: t};
};
const consoleRowsAt = (f: number): ConsoleRow[] => {
  let start = -1;
  for (const r of RELOADS) if (r <= f && r > start) start = r;
  const msgs: Cap[] = [];
  for (const [t, m] of MSGS) if (t <= f && t > start) msgs.push(chromeText(m));
  return groupConsole(msgs).map((r) => (/^(Each child|Encountered two)/.test(r.text) ? {...r, error: true} : r));
};
const textLines = (s: string, per: number) => s.split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length / per)), 0);
const rowH = (r: ConsoleRow) => CONSOLE_ROW_H + 30 * (textLines(r.text, r.info ? 52 : 44) - 1);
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
type CFocus = {from: number; to: number; text: string};
const CONSOLE_FOCUS: CFocus[] = [
  {from: at('A1', 2), to: at('A1', 3), text: 'Download the React DevTools'},
  {from: at('A1', 3), to: at('A1', 4), text: 'Each child'},
  {from: at('C4', 2), to: end('C4'), text: 'Encountered two'},
];
const consoleFocus = (f: number, all: ConsoleRow[]) => {
  const s = CONSOLE_FOCUS.find((x) => f >= x.from && f < x.to);
  if (!s) return undefined;
  const a = all.findIndex((r) => r.text.startsWith(s.text));
  return a < 0 ? undefined : ([a, a] as [number, number]);
};
const consoleHeight = (f: number) => {
  if (f < consoleOpen) return 0;
  const x = Math.min(1, Math.max(0, (f - consoleOpen) / 12));
  return CONSOLE_H * (1 - Math.pow(1 - x, 3));
};

// ---------- browser focus boxes: element rects of the screenshot
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const R = (shot: string): any => RECTS[shot] ?? {};
const none: Rect = {x: 0, y: 0, w: 0, h: 0};
const first = (shot: string, k: string, i = 0): Rect => ((R(shot)[k] ?? [])[i] as Rect) ?? none;
const union = (...rs: Rect[]): Rect => {
  const ok = rs.filter((r) => r.w > 0);
  if (!ok.length) return none;
  const x = Math.min(...ok.map((r) => r.x));
  const y = Math.min(...ok.map((r) => r.y));
  return {x, y, w: Math.max(...ok.map((r) => r.x + r.w)) - x, h: Math.max(...ok.map((r) => r.y + r.h)) - y};
};
const row = (shot: string, i: number) => first(shot, 'rows', i);
const BROWSER_FOCUS: Span<Rect>[] = [
  {from: W('T2', 2, 'heading'), to: W('T2', 2, 'Below'), v: first('e-start', 'h1')},
  {from: W('T2', 2, 'Below'), to: W('T2', 2, 'Then'), v: union(first('e-start', 'add'), first('e-start', 'addBtn'))},
  {from: W('T2', 2, 'Then'), to: W('T2', 2, 'each'), v: first('e-start', 'ul')},
  {from: W('T2', 2, 'each'), to: W('T2', 2, 'bottom'), v: union(first('e-start', 'amounts', 0), first('e-start', 'amounts', 2))},
  {from: W('T2', 2, 'bottom'), to: at('A1', 0), v: first('e-start', 'panel')},
  {from: W('A1', 4, 'see'), to: end('A1'), v: first('e-a1-reload', 'ul')},
  {from: W('B1', 1, 'So'), to: at('B1', 2), v: row('e-b1-typed', 1)},
  {from: W('B3', 1, 'Two'), to: W('B3', 1, 'And', 1), v: row('e-b3-add-index', 1)},
  {from: W('B3', 1, 'And', 1), to: at('B3', 2), v: row('e-b3-add-index', 2)},
  {from: at('B5', 3), to: W('B5', 3, 'And', 1), v: row('e-b5-add-id', 2)},
  {from: W('B5', 3, 'And', 1), to: end('B5'), v: row('e-b5-add-id', 0)},
  {from: at('C3', 1), to: at('C3', 2), v: row('e-c3-typed-m', 1)},
  {from: W('D3', 1, 'But'), to: at('D3', 2), v: first('e-d3-apples', 'panel')},
  {from: at('D4', 3), to: at('D4', 4), v: first('e-d4-apples-key', 'panel')},
  {from: W('D4', 4, 'empty'), to: end('D4'), v: first('e-d4-rice-again', 'panel')},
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
const ADDRESS = {x: BR_SPLIT.x + 300, y: BR_SPLIT.y + 82};
const go = (atF: number, to: {x: number; y: number}, arrive: number, click = false): PointerMove => ({at: atF, x: to.x + 4, y: to.y + 6, dur: Math.max(4, arrive - atF), click});
const rest = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 30});
const hide = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 1, hide: true});
const showP = (f: number, x = 1700, y = 700): PointerMove => ({at: f, x, y, dur: 1});
const lead = (f: number, arrive: number, min = 16) => Math.min(f, arrive - min);
const AMOUNT2 = first('e-start', 'amounts', 1);
const ADDBOX = first('e-start', 'add');
const ADDBTN = first('e-start', 'addBtn');
const WHERE = first('e-start', 'where');
const nameR = (shot: string, label: string): Rect => ((R(shot).names ?? []) as (Rect & {text: string})[]).find((n) => n.text === label) ?? none;
const POINTER: PointerMove[] = [
  showP(at('A1', 1)),
  go(lead(at('A1', 1) + 1, reloadA1), ADDRESS, reloadA1 - 4),
  rest(reloadA1 + 10),
  hide(at('A2', 0)),
  showP(at('A3', 2) - 10),
  go(lead(at('A3', 2), reloadA3), ADDRESS, reloadA3 - 4),
  rest(reloadA3 + 10),
  hide(at('A4', 0)),
  showP(at('B1', 1)),
  go(lead(W('B1', 1, 'click'), typeB1a.from), centre(AMOUNT2), W('B1', 1, 'click', 0, true) + 4, true),
  go(lead(W('B1', 2, 'type'), typeB1b.from), centre(ADDBOX), W('B1', 2, 'type', 0, true), true),
  go(at('B2', 1), near(ADDBTN, 60, 30), at('B2', 1) + 30),
  go(lead(at('B3', 0), clickB3), centre(ADDBTN), clickB3, true),
  rest(clickB3 + 14),
  hide(at('B4', 0)),
  showP(at('B5', 1) + 10),
  go(lead(W('B5', 1, 'reload'), reloadB5), ADDRESS, reloadB5 - 4),
  go(lead(at('B5', 2), typeB5a.from), centre(AMOUNT2), typeB5a.from - 2, true),
  go(lead(typeB5a.to + 2, typeB5b.from), centre(ADDBOX), typeB5b.from - 2, true),
  go(lead(typeB5b.to + 2, clickB5), centre(ADDBTN), clickB5, true),
  rest(clickB5 + 14),
  hide(at('B6', 0)),
  showP(at('C1', 2)),
  go(lead(W('C1', 2, 'reload'), reloadC1), ADDRESS, reloadC1 - 4),
  go(lead(at('C1', 3), typeC1.from), centre(AMOUNT2), typeC1.from - 2, true),
  go(at('C2', 0), centre(ADDBOX), W('C2', 0, 'Add') + 4, true),
  go(lead(at('C3', 0), typeC3.from), centre(ADDBOX), typeC3.from - 2),
  rest(typeC3.to + 30),
  go(lead(W('C4', 1, 'delete'), delC4), centre(ADDBOX), delC4 - 2, true),
  go(lead(typeC4.to + 2, clickC4), centre(ADDBTN), clickC4, true),
  rest(clickC4 + 14),
  hide(at('C5', 0)),
  showP(at('C5', 3)),
  go(lead(W('C5', 3, 'reload'), reloadC5), ADDRESS, reloadC5 - 4),
  rest(reloadC5 + 10),
  hide(at('C5B', 0)),
  showP(at('D1', 2)),
  go(lead(W('D1', 2, 'Type', 1), typeD1.from), centre(WHERE), typeD1.from - 2, true),
  go(at('D2', 0), centre(nameR('e-d1-typed', 'Apples')), W('D2', 0, 'Apples')),
  go(lead(at('D3', 0), clickD3), centre(nameR('e-d1-typed', 'Apples')), clickD3, true),
  rest(clickD3 + 14),
  hide(at('D4', 0)),
  showP(at('D4', 2)),
  go(lead(at('D4', 2), clickD4a), centre(nameR('e-d4-saved', 'Rice')), clickD4a, true),
  go(clickD4a + 6, centre(WHERE), typeD4.from - 2, true),
  go(lead(typeD4.to + 2, clickD4b), centre(nameR('e-d4-saved', 'Apples')), clickD4b, true),
  go(lead(at('D4', 4), clickD4c), centre(nameR('e-d4-saved', 'Rice')), clickD4c, true),
  rest(clickD4c + 14),
  hide(at('D5', 0)),
];

// =====================================================================================================================
// Labels (one at a time): the topic of each part, the keys, the code link; the pause prompt
// =====================================================================================================================
const LABELS: Span<string>[] = [
  {from: W('T1', 1, 'link'), to: at('T1', 2), v: 'Starter code: link in the description'},
  {from: at('A1', 0), to: at('A1', 1), v: 'Why does React need keys?'},
  {from: consoleOpen - 20, to: W('A1', 1, 'reload'), v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: W('A1', 1, 'reload'), to: reloadA1 + 20, v: '⌘ R   /   Ctrl + R'},
  {from: at('B1', 0), to: at('B1', 1), v: 'Why not use the index as a key?'},
  {from: at('C1', 0), to: at('C1', 1), v: 'What makes a good key?'},
  {from: at('D1', 0), to: at('D1', 1), v: 'How do you reset state with a key?'},
];
const PAUSE_LABEL = '⏸  Pause and think';
const PAUSES: Span<string>[] = PAUSE_AT.map(([id, beat, next]) => ({from: W(id, beat, 'Pause'), to: at(next, 0), v: PAUSE_LABEL}));
const labelAt = (f: number) => {
  const s = PAUSES.find((x) => f >= x.from && f < x.to) ?? LABELS.find((x) => f >= x.from && f < x.to);
  if (!s) return null;
  return {text: s.v, opacity: Math.min(fade(f, s.from, 8), 1 - fade(f, s.to - 8, 8))};
};

// =====================================================================================================================
// Small cards over the split screen (A2 siblings + name tags, B7 index rule, C3B random keys, C5 the two rules)
// =====================================================================================================================
const Panel: React.FC<{from: number; to: number; children: React.ReactNode; top?: number}> = ({from, to, children, top = 780}) => {
  const f = useCurrentFrame();
  if (f < from - 2 || f >= to) return null;
  const o = Math.min(fade(f, from, 10), 1 - fade(f, to - 10, 10));
  return (
    <div style={{position: 'absolute', left: 60, top, width: 1000, padding: '24px 32px', borderRadius: 20, background: '#141925', border: `2px solid ${K.focusBar}`,
      boxShadow: '0 24px 60px rgba(0,0,0,0.5)', opacity: o, fontFamily: FONT, boxSizing: 'border-box'}}>{children}</div>
  );
};
const T = '#E6E9EF';
const GREEN = '#34D399';
const RED = '#F87171';
const AMBER = '#F59E0B';
const Cards: React.FC = () => {
  const f = useCurrentFrame();
  const tag = fade(f, W('A2', 2, 'name'), 10);
  return (
    <>
      <Panel from={at('A2', 1)} to={end('A2B')} top={700}>
        <div style={{fontSize: 26, color: K.dim}}>one parent: the list</div>
        <div style={{display: 'flex', gap: 18, marginTop: 14}}>
          {['Rice', 'Apples', 'Bread'].map((n) => (
            <div key={n} style={{flex: 1, padding: '12px 14px', borderRadius: 12, background: '#1B2130', border: '3px solid rgba(255,255,255,0.28)', textAlign: 'center'}}>
              <div style={{fontFamily: MONO, fontSize: 28, color: T}}>&lt;Item&gt; {n}</div>
              <div style={{display: 'inline-block', marginTop: 10, padding: '2px 14px', borderRadius: 8, border: `3px solid ${K.focusBar}`, fontFamily: MONO, fontSize: 24, color: '#FFFFFF',
                opacity: tag}}>key</div>
            </div>
          ))}
        </div>
        <div style={{fontSize: 28, color: T, marginTop: 14, opacity: fade(f, W('A2', 1, 'siblings', 1), 10)}}>side by side, inside the same parent = <b>siblings</b></div>
        <div style={{fontSize: 28, color: RED, marginTop: 8, opacity: fade(f, W('A2B', 1, 'without'), 10)}}>no key → React matches the rows by position</div>
        <div style={{fontSize: 28, color: GREEN, marginTop: 6, opacity: fade(f, W('A2B', 1, 'With'), 10)}}>a key → React matches each row to the right item</div>
      </Panel>
      <Panel from={at('B7', 1)} to={end('B7')}>
        <div style={{fontSize: 32, color: T}}>index key: OK only if the list never changes order</div>
        <div style={{fontSize: 30, color: RED, marginTop: 12}}>❌  add at the top or in the middle · delete · sort</div>
        <div style={{fontSize: 30, color: GREEN, marginTop: 8, opacity: fade(f, at('B7', 2), 10)}}>✅  a fixed list of menu links in your code</div>
      </Panel>
      <Panel from={at('C3B', 0)} to={end('C3B')}>
        <div style={{fontFamily: MONO, fontSize: 28, color: K.dim}}>old keys: 0.12 · 0.87 · 0.45</div>
        <div style={{fontFamily: MONO, fontSize: 28, color: T, marginTop: 8}}>new keys: 0.33 · 0.91 · 0.06</div>
        <div style={{fontSize: 30, color: AMBER, marginTop: 12, opacity: fade(f, W('C3B', 0, 'That\'s'), 10)}}>no match → every row is new → empty state</div>
      </Panel>
      <Panel from={at('C5', 0)} to={at('C5', 3)}>
        <div style={{fontSize: 32, color: T}}>A good key:</div>
        <div style={{fontSize: 30, color: T, marginTop: 12, opacity: fade(f, at('C5', 1), 10)}}>1 · unique among its siblings <span style={{color: RED}}>(❌ item.name)</span></div>
        <div style={{fontSize: 30, color: T, marginTop: 8, opacity: fade(f, at('C5', 2), 10)}}>2 · the same key on every render <span style={{color: RED}}>(❌ Math.random())</span></div>
      </Panel>
    </>
  );
};

// =====================================================================================================================
// Full-screen parts: diagrams and cards (one per scene); a run of them shares one solid background
// =====================================================================================================================
type Part = (f: number, o: number) => React.ReactNode;
const ans = (id: string, b: number, words: [string, number?][], txt: string[]): [number, string][] => words.map(([w, n], i) => [W(id, b, w, n ?? 0), txt[i]]);
const Q = (n: number, question: string, answer: string, aAt: number, notes: [number, string][]): Part => (f, o) => (
  <QuestionCard f={f} opacity={o} n={n} of={8} question={question} qAt={at(`Q${n}`, 0)} answer={answer} aAt={aAt} notes={notes} />
);
const PARTS: Record<string, Part> = {
  A4: (f, o) => <AnswerCard f={f} opacity={o} question="Why does React need keys?" qAt={W('A4', 1, 'Why')}
    lines={ans('A4', 2, [['When'], ['tells'], ['So'], ['Without']], [
      'When a list changes, React renders it again and compares the new items with the old items.',
      'The key tells React which old item each new item belongs to.',
      'So React can keep the right state for each item.',
      'Without a key: a warning, and React matches the items by their position.'])} />,
  B4: (f, o) => <KeyMatchDiagram f={f} opacity={o} mode="index" t={[at('B4', 0) + 10, at('B4', 2), at('B4', 3), W('B4', 3, "That's"), at('B4', 4)]} />,
  B6: (f, o) => <KeyMatchDiagram f={f} opacity={o} mode="id" t={[at('B6', 0) + 10, at('B6', 2), W('B6', 2, 'matches'), W('B6', 2, 'matches'), at('B6', 3)]} newAt={W('B6', 2, 'Milk', 1)} />,
  B8: (f, o) => <AnswerCard f={f} opacity={o} question="Why should we not use the index as a key?" qAt={W('B8', 1, 'Why')}
    lines={ans('B8', 2, [['belongs'], ['So'], ['Then'], ['shows'], ['So', 1], ['index', 1]], [
      'The index belongs to a position, not to an item.',
      'Add at the top, delete or sort: the items move, but the keys stay.',
      'React matches the wrong items, and the state stays on the wrong row.',
      'React shows no warning for this bug.',
      'So I use a stable id from my data.',
      'The index is safe only when the list never changes order.'])} />,
  C6: (f, o) => <AnswerCard f={f} opacity={o} question="What makes a good key?" qAt={W('C6', 1, 'What')}
    lines={ans('C6', 2, [['good'], ['best'], ['If'], ["don't"]], [
      'Unique among its siblings, and the same on every render.',
      'The best key: an id from my data.',
      'New item in the browser? Create its id once, when the item is created.',
      'Not Math.random() in render: new keys every render → rows recreated, state lost.'])} />,
  D5: (f, o) => <ResetDiagram f={f} opacity={o} t={[at('D5', 0) + 10, W('D5', 1, 'changes'), W('D5', 1, 'keeps'), at('D5', 2), W('D5', 2, 'removes'), W('D5', 2, 'creates'), at('D5', 3)]} />,
  D6: (f, o) => <AnswerCard f={f} opacity={o} question="How do you reset a component's state?" qAt={W('D6', 1, 'How')}
    lines={ans('D6', 2, [['keeps'], ['If'], ['When'], ['useful']], [
      'React keeps the state while the component stays at the same position, in the same parent.',
      'For fresh state, I give it a key, like the id of the selected item.',
      'Key changes → React removes the old component and its state, and creates a new one.',
      'Useful for a form that should start empty for each item.'])} />,
  Q0: (f, o) => <TitleOnlyCard f={f} opacity={o} title="Interview questions" sub="Answer each one in your mind first" subAt={at('Q0', 1)} />,
  Q1: Q(1, 'What happens if you forget the key?', 'A console warning, and React uses the index.', at('Q1', 1),
    [[W('Q1', 1, 'So'), 'Same bugs as an index key: the state can stay on the wrong item.']]),
  Q2: Q(2, 'When is it okay to use the index as a key?', 'Only when the list never changes order.', at('Q2', 1),
    [[W('Q2', 1, 'That'), 'Never inserted, deleted or sorted, like a fixed list in your code.'], [W('Q2', 1, 'every'), 'In every other case: a stable id.']]),
  Q3: Q(3, 'Can I use Math.random() or crypto.randomUUID() as a key?', 'Not inside the render.', at('Q3', 1),
    [[W('Q3', 1, 'If'), 'A new key on every render → rows recreated, state lost.'], [W('Q3', 1, 'But'), 'OK: create the id once, when the item is created.']]),
  Q4: Q(4, 'Must a key be unique in the whole app?', 'No: only among its siblings.', at('Q4', 1),
    [[W('Q4', 1, 'So'), 'Two different lists can use the same keys.']]),
  Q5: Q(5, 'Can a component read its own key?', 'No: key is not passed as a prop.', at('Q5', 1),
    [[W('Q5', 1, 'If'), 'Need the id? Pass it as its own prop: id={item.id}']]),
  Q6: Q(6, 'In a map, I return two elements in a short fragment. Where do I put the key?', '<Fragment key={item.id}>', at('Q6', 1),
    [[at('Q6', 1), 'A fragment groups elements and adds no element to the page.'], [W('Q6', 1, 'But'), 'The short form <> … </> cannot take a key.'],
      [W('Q6', 1, 'So'), "import { Fragment } from 'react'"]]),
  Q7: Q(7, 'Why did my text box keep the old text when the data changed?', 'Same position + same component = state kept.', at('Q7', 1),
    [[W('Q7', 1, 'If', 1), 'To start fresh: add key={item.id} to the component.']]),
  Q8: Q(8, 'Does a key make the list faster?', 'Not by itself.', at('Q8', 1),
    [[W('Q8', 1, 'Because'), 'Stable keys: React keeps and moves items, and creates only new ones.'], [W('Q8', 1, 'But'), 'Random keys: React creates every item again.']]),
  Z1: (f, o) => <SummaryCard f={f} opacity={o} items={[
    [at('Z1', 1), 'key', 'a name tag: React matches each new item with its old item'],
    [at('Z1', 2), 'index', 'follows the position ❌'],
    [W('Z1', 2, 'random'), 'Math.random()', 'changes on every render ❌'],
    [W('Z1', 2, 'best'), 'item.id', 'follows the item ✅'],
    [at('Z1', 3), 'a new key', 'a new component, with fresh state'],
  ]} />,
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
  let a = i;
  while (isPart(ORDER[a - 1]) && isPart(ORDER[a])) a--;
  let z = i;
  while (isPart(ORDER[z + 1]) && isPart(ORDER[z])) z++;
  if (!isPart(id)) return null;
  const runFrom = clock.scene(ORDER[a]).from;
  const runEnd = end(ORDER[z]);
  const last = z === ORDER.length - 1; // the video ends on the summary card: no fade back to the editor
  const bg = Math.min(fade(f, runFrom, 12), last ? 1 : 1 - fade(f, runEnd - 14, 14));
  const s = clock.scene(id);
  const o = Math.min(fade(f, s.from, 12), last && id === ORDER[z] ? 1 : 1 - fade(f, s.from + s.dur - 10, 10));
  return (
    <>
      <AbsoluteFill style={{background: K.desk, opacity: bg}} />
      {PARTS[id](f, Math.min(o, bg))}
    </>
  );
};

const Opening: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= end('S1')) return null;
  return (
    <TitleCard
      episode="React interview questions"
      title="Why React needs keys"
      points={['Why React needs keys', 'Why not use the index as a key', 'What makes a good key', 'How a key resets a component', 'Interview questions and answers']}
      at={[at('S1', 0), W('S1', 0, 'Why'), W('S1', 1, 'Why'), W('S1', 2, 'good'), W('S1', 2, 'reset'), W('S1', 2, 'explain')]}
      out={end('S1') - 12}
    />
  );
};

const VOICE = 'lessons/E03I/voice.wav';
export const E03I: React.FC = () => {
  const f = useCurrentFrame();
  const Lt = layoutAt(MODES, f);
  const lab = labelAt(f);
  const v = view(f);
  const bs = shotState(f);
  const cH = consoleHeight(f);
  const all = consoleRowsAt(f);
  const {rows, shift} = visibleRows(all, CONSOLE_H);
  const cf = consoleFocus(f, all);
  const blank = reloading(f);
  return (
    <Desk>
      {!timing.provisional && <Audio src={staticFile(VOICE)} />}
      <Place s={Lt.editor}>
        {(w, h) => (
          <EditorWindow
            w={w}
            h={h}
            f={f}
            project="shopping-list"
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
            tabTitle="shopping-list"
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
              <ConsolePanel
                w={w}
                h={CONSOLE_H}
                rows={blank ? [] : rows}
                focusRows={cf && cf[1] - shift >= 0 ? [Math.max(0, cf[0] - shift), cf[1] - shift] : undefined}
              />
            }
          />
        )}
      </Place>
      <Cards />
      {f >= end('S1') - 12 ? <Pointer moves={POINTER} f={f} /> : null}
      <Parts />
      <Opening />
      {lab ? <Label text={lab.text} opacity={lab.opacity} /> : null}
    </Desk>
  );
};
export const E03I_TOTAL = TOTAL;
