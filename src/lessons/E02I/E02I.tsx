/**
 * E02I · "Why state doesn't update immediately": the second INTERVIEW video (owner 2026-12-27). Standalone, own app
 * ("Tea shop": App → TeaShop with `cups`, lessons/E02I/steps by make_steps.py; api.ts = a fake server). Script:
 * lessons/E02I/script.json (script_src.py, from lessons/E02I/script-draft.md). Kit: ../../codealong. Model: ../E01I/E01I.tsx.
 *
 * Timing: every screen action sits on a WORD of the voice: W(scene, beat, word, nth, end). ./words.json holds each beat's
 * words as hashes (script_src.py); ./wordtimes.json holds their real times (lessons/E02I/retime.py, after the voice import).
 * Facts: real screenshots (lessons/E02I/captures, Chrome headless, React 19.3.1, Vite 8.4.4); the console is drawn from the
 * REAL messages of the same run (CONSOLE in app.gen.ts, each with its real time after the action). The quick-click bursts
 * (B3, D4, D8) replay the real click times, page changes and message times (CLICKS, MS). Every save is checked to end on its
 * step file (checkStages); no typing is faster than 26 characters a second (E02I_SPEED).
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
import {API, APP_A1, APP_A2, APP_B1, APP_C1, APP_C2, APP_D0, APP_D1, APP_END, APP_START, CLICKS, CONSOLE, MS, RECTS} from './app.gen';
import {AnswerCard, QuestionCard, QueueDiagram, SnapshotDiagram, SummaryCard, TermCard, TitleOnlyCard} from './Diagrams';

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
const PAUSE_AT: [string, number, string][] = [['A3', 1, 'A4'], ['B2', 1, 'B3'], ['C2', 1, 'C3'], ['C6', 1, 'C7'], ['D3', 1, 'D4'], ['D7', 0, 'D8']];
const PAUSE_BEATS = new Set(PAUSE_AT.map(([id, b]) => `${id}:${b}`));

/** The frame where `word` (its nth time in that beat) is spoken; `endOf`: where it ends. */
const W = (id: string, b: number, word: string, nth = 0, endOf = false) => {
  const key = `${id}:${b}`;
  const ws = WORDS[key];
  if (!ws) throw new Error(`E02I: no beat ${key} in words.json`);
  const h = fnv(word);
  const idx = ws.map((w, i) => (w.split(':')[0] === h ? i : -1)).filter((i) => i >= 0)[nth];
  if (idx === undefined) throw new Error(`E02I: "${word}" #${nth} not in ${key}`);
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
const MSF = (ms: number) => Math.round((ms * 30) / 1000);

// =====================================================================================================================
// App.tsx: typed stages, checked against the real step files at every save
// =====================================================================================================================
const MAX_CPS = 26;
export const E02I_SPEED: string[] = [];
let text = APP_START;
const LIST: Stage[] = [];
const push = (s: Stage) => {
  const n = s.ins.replace(/^ +/, '').replace(/\n */g, '\n').length;
  if (n > 4 && (n / Math.max(1, s.typeTo - s.typeFrom)) * 30 > MAX_CPS) E02I_SPEED.push(`"${s.ins.slice(0, 30)}" ${((n / (s.typeTo - s.typeFrom)) * 30).toFixed(0)} cps`);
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
  if (ls.join('') !== block) throw new Error(`E02I: block must end with a newline: ${block.slice(0, 30)}`);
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
const END_FN = '  }\n\n  return (';

// ---------- A: handleAdd with the log; const next
lines(before('  return ('), '  function handleAdd() {\n  }\n\n', W('A1', 2, 'add'), W('A1', 2, 'Inside'));
lines(before(END_FN), '    setCups(cups + 1)\n', W('A1', 2, 'Inside'), said('A1', 2));
lines(before(END_FN), "    console.log('cups is', cups)\n", W('A1', 3, 'log'), said('A1', 3));
replace('() => setCups(cups + 1)', 'handleAdd', W('A1', 4, 'remove'), W('A1', 4, 'So'));
const saveA1 = saveAt(W('A1', 5, 'file', 0, true), APP_A1, 'a1-log');
lines(before('    setCups(cups + 1)\n'), '    const next = cups + 1\n', W('A7', 2, 'Above'), W('A7', 2, 'Then'));
replaceAt(before('cups + 1)\n    console'), 'cups + 1'.length, 'next', W('A7', 2, 'Then'), W('A7', 2, 'change'));
replace("console.log('cups is', cups)", "console.log('next is', next)", W('A7', 2, 'change'), said('A7', 2));
const saveA2 = saveAt(W('A7', 3, 'Save', 0, true), APP_A2, 'a2-next');

// ---------- B: the timer
replace('    const next = cups + 1\n', '', W('B1', 2, 'delete'), W('B1', 2, 'and'));
replace("    console.log('next is', next)\n", '', W('B1', 2, 'delete', 1), W('B1', 2, 'Then'));
replace('setCups(next)', 'setCups(cups + 1)', W('B1', 2, 'Then'), said('B1', 2));
lines(before(END_FN), '    setTimeout(() => {\n', W('B1', 3, 'add'), W('B1', 3, 'Inside'));
lines(before(END_FN), "      console.log('timer sees', cups)\n", W('B1', 3, 'Inside'), W('B1', 3, 'And', 1));
lines(before(END_FN), '    }, 3000)\n', W('B1', 3, 'give'), W('B1', 3, "That's"));
const saveB1 = saveAt(W('B1', 4, 'file', 0, true), APP_B1, 'b1-timer');

// ---------- C: Add three, then updaters
replace("    setTimeout(() => {\n      console.log('timer sees', cups)\n    }, 3000)\n", '', W('C1', 1, 'delete'), said('C1', 1));
lines(before('  return ('), '  function handleAddThree() {\n  }\n\n', W('C1', 2, 'add'), W('C1', 2, 'Inside'));
lines(before(END_FN), '    setCups(cups + 1)\n    setCups(cups + 1)\n    setCups(cups + 1)\n', W('C1', 2, 'Inside'), said('C1', 2));
lines(after('        Add cup\n      </button>\n'), '      <button onClick={handleAddThree}>Add three</button>\n', W('C1', 3, 'add'), said('C1', 3));
const saveC1 = saveAt(W('C1', 4, 'file', 0, true), APP_C1, 'c1-three');
replace('cups + 1', 'c => c + 1', W('C5', 2, 'replace'), said('C5', 2), 1);
replace('cups + 1', 'c => c + 1', W('C5', 3, 'Now'), W('C5', 3, 'and'), 1);
replace('cups + 1', 'c => c + 1', W('C5', 3, 'and'), W('C5', 4, 'file'), 1);
const saveC2 = saveAt(W('C5', 4, 'file', 0, true), APP_C2, 'c2-updaters');

// ---------- D: remove Add three; await; the updater
replace('      <button onClick={handleAddThree}>Add three</button>\n', '', W('D1', 2, 'delete'), W('D1', 2, 'and'));
replace('  function handleAddThree() {\n    setCups(c => c + 1)\n    setCups(c => c + 1)\n    setCups(c => c + 1)\n  }\n\n', '', W('D1', 2, 'delete', 1), W('D1', 2, 'Save'));
const saveD0 = saveAt(W('D1', 2, 'file', 0, true), APP_D0, 'd0-clean');
lines(after("import { useState } from 'react'\n"), "import { saveOrder } from './api'\n", W('D2', 1, 'import'), said('D2', 1));
add(before('function handleAdd()'), 'async ', W('D2', 2, 'write'), W('D2', 2, 'We'));
lines(after('  async function handleAdd() {\n'), '    await saveOrder()\n', W('D2', 2, 'write', 1), W('D2', 2, 'keyword'));
const saveD1 = saveAt(W('D2', 3, 'file', 0, true), APP_D1, 'd1-await');
replace('cups + 1', 'c => c + 1', W('D6', 1, 'replace'), W('D6', 1, 'Now'));
const saveEnd = saveAt(W('D6', 2, 'file', 0, true), APP_END, 'end');

const view = (f: number) => stagesAt(APP_START, LIST, f);
const lineIn = (t: string, needle: string, nth = 0) => {
  let i = -1;
  for (let q = 0; q <= nth; q++) i = t.indexOf(needle, i + 1);
  if (i < 0) throw new Error(`E02I: "${needle}" not in the file at that moment`);
  return t.slice(0, i).split('\n').length;
};
const TREE: TreeItem[] = [
  {name: 'node_modules', path: 'node_modules', depth: 0, dir: true},
  {name: 'public', path: 'public', depth: 0, dir: true},
  {name: 'src', path: 'src', depth: 0, dir: true, open: true},
  {name: 'api.ts', path: 'src/api.ts', depth: 1},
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
  {from: at('T1B', 6), to: end('T1B'), v: 'src/api.ts'},
];

// ---------- the two files: App.tsx; api.ts (shown in D1, from "open")
const apiOpen = W('D1', 3, 'open', 0, true);
const appBack = W('D2', 0, 'App');
const apiActive = (f: number) => f >= apiOpen && f < appBack;

// ---------- layout
const toSplit = W('T2', 1, 'browser');
const MODES: [number, Mode][] = [[0, 'editor'], [toSplit, 'split']];

// ---------- code focus (one band at a time, App.tsx only)
type CF = {from: number; to: number; v: [number, number]};
const CODE_FOCUS: CF[] = [];
const hl = (from: number, to: number, a: string, z?: string, na = 0, nz = na) => {
  const t = view(from).text;
  CODE_FOCUS.push({from, to, v: [lineIn(t, a, na), lineIn(t, z ?? a, nz)]});
};
hl(at('T1B', 2), at('T1B', 3), 'export default function App', '  return <TeaShop />');
hl(at('T1B', 3), at('T1B', 4), 'const [cups, setCups]');
hl(at('T1B', 4), at('T1B', 5), "console.log('TeaShop rendered')");
hl(at('T1B', 5), at('T1B', 6), '<p>Cups', '<button onClick={() => setCups(0)}>');
hl(at('A3', 0), beatEnd('A3', 1), 'setCups(cups + 1)', "console.log('cups is'");
hl(at('A5', 1), at('A5', 3), 'const [cups, setCups]');
hl(at('A5', 3), at('A5', 4), 'function handleAdd');
hl(at('A5', 4), beatEnd('A5', 4), 'setCups(cups + 1)');
hl(W('A7', 4, 'next'), beatEnd('A7', 4), 'const next', "console.log('next is'");
hl(at('B2', 0), beatEnd('B2', 1), 'setTimeout(', '}, 3000)');
hl(at('B4', 1), end('B4B'), 'setTimeout(', '}, 3000)');
hl(at('C2', 0), beatEnd('C2', 1), 'setCups(cups + 1)', 'setCups(cups + 1)', 1, 3);
hl(at('C4', 1), beatEnd('C4', 1), 'setCups(cups + 1)', 'setCups(cups + 1)', 1, 3);
hl(at('C6', 0), beatEnd('C6', 1), 'setCups(c => c + 1)', 'setCups(c => c + 1)', 0, 2);
hl(at('C9', 0), beatEnd('C9', 1), 'setCups(c => c + 1)');
hl(W('D2', 2, 'After'), beatEnd('D2', 2), 'setCups(cups + 1)');
hl(at('D3', 0), beatEnd('D3', 1), 'await saveOrder()', 'setCups(cups + 1)');
hl(at('D5', 1), beatEnd('D5', 2), 'setCups(cups + 1)');
hl(at('D7', 0), beatEnd('D7', 0), 'setCups(c => c + 1)');
const codeFocus = (f: number) => {
  let v: [number, number] | undefined;
  for (const s of CODE_FOCUS) if (f >= s.from && f < s.to) v = s.v;
  return v;
};

// ---------- scrolling: keep the line being typed (or the focused line) in view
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
// Browser: real screenshots, the console docked under the page from A2
// =====================================================================================================================
const BR_SPLIT = rectOf('split', 'browser');
const VIEW: Rect = {x: 384, y: 0, w: 512, h: 340};
const CONSOLE_H = 410;
const SHOT = (n: string) => `lessons/E02I/${n}.png`;
const consoleOpen = W('A2', 0, 'open');
const SHOTS: [number, string][] = [[0, 'e-start']];
const CLEARS: number[] = [];
const RELOADS: number[] = [];
/** Console messages: [frame, message]; a normal shot shows its messages at the shot, a burst at their real times. */
const MSGS: [number, Cap][] = [];
const shotAt = (f: number, name: string) => {
  SHOTS.push([f, name]);
  for (const m of (CONSOLE[name] ?? []) as Cap[]) MSGS.push([f, m]);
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
/** Quick clicks from frame f: the real click times; the page frames (`-vN`) and every message at their real times. */
const burstAt = (f: number, name: string) => {
  const clicks = (CLICKS[name] ?? []).map((ms) => f + MSF(ms));
  for (let k = 1; MS[`${name}-v${k}`] !== undefined; k++) SHOTS.push([f + MSF(MS[`${name}-v${k}`]) + 1, `${name}-v${k}`]);
  for (const m of (CONSOLE[name] ?? []) as Cap[]) MSGS.push([f + MSF(m.ms) + 1, m]);
  return clicks;
};
shotAt(saveA1 + 14, 'e-a1-saved');
const reloadA2 = reloadAt(W('A2', 0, 'reload', 0, true) + 6, 'e-a2-reload');
const clearA2 = clearAt(W('A2', 4, 'clear', 0, true));
const clickA4a = clickThen(W('A4', 0, 'click', 0, true), 'e-a-click1');
const clickA4b = clickThen(W('A4', 4, 'click', 0, true), 'e-a-click2');
shotAt(saveA2 + 14, 'e-a2-saved');
const clearA7 = clearAt(W('A7', 3, 'clear', 0, true));
const clickA7 = clickThen(W('A7', 3, 'cup', 0, true), 'e-a-next');
shotAt(saveB1 + 14, 'e-b1-saved');
const resetB1 = clickThen(W('B1', 4, 'Reset', 0, true), 'e-b-reset');
const clearB1 = clearAt(W('B1', 4, 'clear', 0, true));
const clicksB3 = burstAt(W('B3', 0, 'click', 0, true), 'e-b-clicks');
shotAt(saveC1 + 14, 'e-c1-saved');
const resetC1 = clickThen(W('C1', 4, 'Reset', 0, true), 'e-c-reset1');
const clearC1 = clearAt(W('C1', 4, 'clear', 0, true));
const clickC3 = clickThen(W('C3', 0, 'click', 0, true), 'e-c-three');
shotAt(saveC2 + 14, 'e-c2-saved');
const resetC5 = clickThen(W('C5', 4, 'Reset', 0, true), 'e-c-reset2');
const clearC5 = clearAt(W('C5', 4, 'clear', 0, true));
const clickC7 = clickThen(W('C7', 0, 'click', 0, true), 'e-c-upd');
shotAt(saveD0 + 14, 'e-d0-saved');
shotAt(saveD1 + 14, 'e-d1-saved');
const resetD2 = clickThen(W('D2', 3, 'Reset', 0, true), 'e-d-reset1');
const clearD2 = clearAt(W('D2', 3, 'clear', 0, true));
const clicksD4 = burstAt(W('D4', 0, 'click', 0, true), 'e-d-await');
shotAt(saveEnd + 14, 'e-end-saved');
const resetD6 = clickThen(W('D6', 2, 'Reset', 0, true), 'e-d-reset2');
const clearD6 = clearAt(W('D6', 2, 'clear', 0, true));
const clicksD8 = burstAt(W('D8', 0, 'click', 0, true), 'e-d-upd');
SHOTS.sort((a, b) => a[0] - b[0]);
MSGS.sort((a, b) => a[0] - b[0]);
if (SHOTS.some(([t, n], i) => i > 0 && t === SHOTS[i - 1][0] && n !== SHOTS[i - 1][1])) throw new Error('E02I: two shots at one frame');
if (CLEARS.some((c, i) => i > 0 && c <= CLEARS[i - 1])) throw new Error('E02I: clears out of order');
// every clear must come after the click/save messages it removes, and before the next test click
for (const [c, nextClick] of [[clearA2, clickA4a], [clearA7, clickA7], [clearB1, clicksB3[0]], [clearC1, clickC3], [clearC5, clickC7], [clearD2, clicksD4[0]], [clearD6, clicksD8[0]]] as [number, number][]) {
  if (c >= nextClick) throw new Error(`E02I: a clear at ${c} is not before its click at ${nextClick}`);
}
if (resetB1 >= clearB1 || resetC1 >= clearC1 || resetC5 >= clearC5 || resetD2 >= clearD2 || resetD6 >= clearD6) throw new Error('E02I: Reset must come before its clear');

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
  for (const [t, m] of MSGS) if (t <= f && t > start) msgs.push(m);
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
const CONSOLE_FOCUS: CFocus[] = [
  {from: at('A2', 1), to: at('A2', 2), text: 'Download the React DevTools'},
  {from: at('A2', 2), to: at('A2', 4), text: 'TeaShop rendered', badge: true},
  {from: W('A4', 2, 'console'), to: at('A4', 3), text: 'cups is 0'},
  {from: W('A4', 3, 'Our'), to: at('A4', 4), text: 'cups is 0', text2: 'TeaShop rendered'},
  {from: W('A4', 4, 'console'), to: at('A5', 0), text: 'cups is 1'},
  {from: W('A7', 4, 'console'), to: at('A8', 0), text: 'next is 3'},
  {from: at('B3', 2), to: at('B3', 3), text: 'timer sees 0', text2: 'timer sees 3'},
  {from: at('B3', 3), to: at('B4', 0), text: 'TeaShop rendered', badge: true},
  {from: W('C3', 2, 'console'), to: at('C4', 0), text: 'TeaShop rendered', badge: true},
  {from: W('C7', 1, 'console'), to: at('C8', 0), text: 'TeaShop rendered', badge: true},
  {from: W('D4', 1, 'order'), to: W('D4', 1, 'But'), text: 'order saved', text2: 'order saved'},
  {from: W('D8', 1, 'order'), to: W('D8', 1, 'And'), text: 'order saved', text2: 'order saved'},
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
const consoleHeight = (f: number) => {
  if (f < consoleOpen) return 0;
  const x = Math.min(1, Math.max(0, (f - consoleOpen) / 12));
  return CONSOLE_H * (1 - Math.pow(1 - x, 3));
};

// ---------- browser focus boxes: element rects of the screenshot
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const R = (shot: string): any => RECTS[shot] ?? {};
const none: Rect = {x: 0, y: 0, w: 0, h: 0};
type NR = Rect & {text: string};
const btnR = (shot: string, label: string, nth = 0): Rect => ((R(shot).buttons ?? []) as NR[]).filter((b) => b.text.trim().startsWith(label))[nth] ?? none;
const allBtnR = (shot: string): Rect => {
  const bs = (R(shot).buttons ?? []) as NR[];
  if (!bs.length) return none;
  const x = Math.min(...bs.map((b) => b.x));
  const y = Math.min(...bs.map((b) => b.y));
  return {x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y};
};
const pR = (shot: string): Rect => ((R(shot).p ?? [])[0] as Rect) ?? none;
const h1R = (shot: string): Rect => ((R(shot).h1 ?? [])[0] as Rect) ?? none;
const BROWSER_FOCUS: Span<Rect>[] = [
  {from: W('T2', 2, 'heading'), to: W('T2', 2, 'Below'), v: h1R('e-start')},
  {from: W('T2', 2, 'Below'), to: W('T2', 2, 'And'), v: pR('e-start')},
  {from: W('T2', 2, 'And'), to: at('A1', 0), v: allBtnR('e-start')},
  {from: at('A4', 1), to: at('A4', 2), v: pR('e-a-click1')},
  {from: W('A4', 4, 'page'), to: W('A4', 4, 'but'), v: pR('e-a-click2')},
  {from: at('A7', 4), to: W('A7', 4, 'console'), v: pR('e-a-next')},
  {from: at('B3', 1), to: at('B3', 2), v: pR('e-b-clicks')},
  {from: W('B3', 2, 'But'), to: at('B3', 3), v: pR('e-b-clicks')},
  {from: at('C3', 1), to: at('C3', 2), v: pR('e-c-three')},
  {from: at('C7', 1), to: W('C7', 1, 'And'), v: pR('e-c-upd')},
  {from: W('D4', 1, 'But'), to: at('D5', 0), v: pR('e-d-await')},
  {from: W('D8', 1, 'And'), to: at('D8', 2), v: pR('e-d-upd')},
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
const go = (atF: number, to: {x: number; y: number}, arrive: number, click = false): PointerMove => ({at: atF, x: to.x + 4, y: to.y + 6, dur: Math.max(4, arrive - atF), click});
const rest = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 30});
const hide = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 1, hide: true});
const showP = (f: number, x = 1700, y = 700): PointerMove => ({at: f, x, y, dur: 1});
const lead = (f: number, arrive: number, min = 16) => Math.min(f, arrive - min);
const ADD = btnR('e-start', 'Add cup');
const RESET = btnR('e-start', 'Reset');
const THREE = btnR('e-c1-saved', 'Add three');
const RESET3 = btnR('e-c1-saved', 'Reset');
/** Reset, then clear: one pointer trip. */
const resetClear = (from: number, reset: number, clear: number, r: Rect): PointerMove[] => [
  go(lead(from, reset), centre(r), reset, true),
  go(reset + 6, clearBtn, clear, true),
];
const burstMoves = (clicks: number[]): PointerMove[] => clicks.map((c, i) => (i === 0 ? go(c - 16, centre(ADD), c, true) : go(c - 4, centre(ADD), c, true)));
const POINTER: PointerMove[] = [
  showP(at('A2', 0)),
  go(lead(at('A2', 0) + 1, reloadA2), ADDRESS, reloadA2 - 4),
  rest(reloadA2 + 10),
  go(lead(at('A2', 4), clearA2), clearBtn, clearA2, true),
  go(clearA2 + 6, near(ADD, 90, 26), clearA2 + 40),
  go(lead(at('A4', 0), clickA4a), centre(ADD), clickA4a, true),
  rest(clickA4a + 14),
  go(lead(at('A4', 4), clickA4b), centre(ADD), clickA4b, true),
  rest(clickA4b + 14),
  hide(at('A5', 0)),
  showP(at('A7', 3) - 10),
  go(lead(at('A7', 3), clearA7), clearBtn, clearA7, true),
  go(clearA7 + 4, centre(ADD), clickA7, true),
  rest(clickA7 + 14),
  hide(at('A8', 0)),
  showP(at('B1', 4) - 10),
  ...resetClear(at('B1', 4), resetB1, clearB1, RESET),
  go(clearB1 + 6, near(ADD, 90, 26), clearB1 + 40),
  ...burstMoves(clicksB3),
  rest(clicksB3[clicksB3.length - 1] + 14),
  hide(at('B4', 0)),
  showP(at('C1', 4) - 10),
  ...resetClear(at('C1', 4), resetC1, clearC1, RESET3),
  go(at('C2', 1), near(THREE, 90, 26), at('C2', 1) + 30),
  go(lead(at('C3', 0), clickC3), centre(THREE), clickC3, true),
  rest(clickC3 + 14),
  hide(at('C4', 0)),
  showP(at('C5', 4) - 10),
  ...resetClear(at('C5', 4), resetC5, clearC5, RESET3),
  go(at('C6', 1), near(THREE, 90, 26), at('C6', 1) + 30),
  go(lead(at('C7', 0), clickC7), centre(THREE), clickC7, true),
  rest(clickC7 + 14),
  hide(at('C8', 0)),
  showP(at('D2', 3) - 10),
  ...resetClear(at('D2', 3), resetD2, clearD2, RESET),
  go(at('D3', 1), near(ADD, 90, 26), at('D3', 1) + 30),
  ...burstMoves(clicksD4),
  rest(clicksD4[clicksD4.length - 1] + 14),
  hide(at('D5', 0)),
  showP(at('D6', 2) - 10),
  ...resetClear(at('D6', 2), resetD6, clearD6, RESET),
  go(at('D7', 0), near(ADD, 90, 26), at('D7', 0) + 30),
  ...burstMoves(clicksD8),
  rest(clicksD8[clicksD8.length - 1] + 14),
  hide(at('D9', 0)),
];

// =====================================================================================================================
// Labels (one at a time): the topic of each part, the keys, the code link; the pause prompt
// =====================================================================================================================
const LABELS: Span<string>[] = [
  {from: W('T1', 1, 'link'), to: at('T1', 2), v: 'Starter code: link in the description'},
  {from: at('A1', 0), to: at('A1', 1), v: "Why doesn't state update immediately?"},
  {from: consoleOpen - 20, to: W('A2', 0, 'reload'), v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: W('A2', 0, 'reload'), to: reloadA2 + 20, v: '⌘ R   /   Ctrl + R'},
  {from: at('B1', 0), to: at('B1', 1), v: 'Why does a timer show an old value?'},
  {from: at('C1', 0), to: at('C1', 1), v: 'Batching and updater functions'},
  {from: at('D1', 0), to: at('D1', 1), v: 'Why is state wrong after await?'},
];
const PAUSE_LABEL = '⏸  Pause and think';
const PAUSES: Span<string>[] = PAUSE_AT.map(([id, beat, next]) => ({from: W(id, beat, 'Pause'), to: at(next, 0), v: PAUSE_LABEL}));
const labelAt = (f: number) => {
  const s = PAUSES.find((x) => f >= x.from && f < x.to) ?? LABELS.find((x) => f >= x.from && f < x.to);
  if (!s) return null;
  return {text: s.v, opacity: Math.min(fade(f, s.from, 8), 1 - fade(f, s.to - 8, 8))};
};

// =====================================================================================================================
// Small cards over the split screen (B4 strip, C4 batching, C9 one event)
// =====================================================================================================================
const Panel: React.FC<{from: number; to: number; children: React.ReactNode; top?: number}> = ({from, to, children, top = 840}) => {
  const f = useCurrentFrame();
  if (f < from - 2 || f >= to) return null;
  const o = Math.min(fade(f, from, 10), 1 - fade(f, to - 10, 10));
  return (
    <div style={{position: 'absolute', left: 60, top, width: 1000, padding: '26px 34px', borderRadius: 20, background: '#141925', border: `2px solid ${K.focusBar}`,
      boxShadow: '0 24px 60px rgba(0,0,0,0.5)', opacity: o, fontFamily: FONT, boxSizing: 'border-box'}}>{children}</div>
  );
};
const TimerStrip: React.FC = () => {
  const f = useCurrentFrame();
  const cards: [number, string, string][] = [
    [W('B4', 2, 'first'), 'cups = 0', 'timer sees 0'],
    [W('B4', 3, 'second'), 'cups = 1', 'sees 1'],
    [W('B4', 3, 'third'), 'cups = 2', 'sees 2'],
    [W('B4', 3, 'fourth'), 'cups = 3', 'sees 3'],
  ];
  return (
    <Panel from={at('B4', 1)} to={end('B4')}>
      <div style={{fontSize: 28, color: K.dim, marginBottom: 14}}>one render per click · each timer keeps its render's cups</div>
      <div style={{display: 'flex', gap: 14, alignItems: 'center'}}>
        {cards.map(([a, c, s], i) => (
          <div key={i} style={{width: 200, padding: '12px 10px', borderRadius: 12, background: '#1B2130', border: '3px solid rgba(255,255,255,0.28)', textAlign: 'center', opacity: fade(f, a, 10)}}>
            <div style={{fontSize: 22, color: K.dim}}>render with</div>
            <div style={{fontFamily: MONO, fontSize: 28, color: '#E6E9EF'}}>{c}</div>
            <div style={{fontSize: 24, color: '#F59E0B', marginTop: 6}}>→ {s}</div>
          </div>
        ))}
        <div style={{width: 120, padding: '12px 10px', borderRadius: 12, border: '3px solid #34D399', textAlign: 'center', opacity: fade(f, W('B4', 3, 'fourth'), 10)}}>
          <div style={{fontSize: 22, color: K.dim}}>page</div>
          <div style={{fontFamily: MONO, fontSize: 34, color: '#FFFFFF'}}>4</div>
        </div>
      </div>
    </Panel>
  );
};
const BatchCard: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <Panel from={W('C4', 1, 'That', 1)} to={at('C4', 2)}>
        <div style={{fontSize: 34, color: '#E6E9EF'}}>all three calls: <span style={{fontFamily: MONO, color: '#F59E0B'}}>set cups to 1</span></div>
      </Panel>
      <Panel from={W('C4', 2, 'batching')} to={end('C4')}>
        <div style={{fontSize: 34, color: '#E6E9EF'}}><b>batching</b> = React waits for the handler to finish, then renders once</div>
        <div style={{fontSize: 28, color: K.dim, marginTop: 10, opacity: fade(f, at('C4', 3), 10)}}>like a waiter who takes the whole table's order first</div>
      </Panel>
      <Panel from={W('C9', 0, 'only')} to={at('C9', 1)}>
        <div style={{fontSize: 34, color: '#E6E9EF'}}>an updater: <b>calculate only</b> (no changes outside)</div>
      </Panel>
      <Panel from={W('C9', 2, 'React')} to={end('C9')}>
        <div style={{fontSize: 34, color: '#E6E9EF'}}>one event → one render</div>
        <div style={{fontSize: 34, color: '#E6E9EF', marginTop: 8, opacity: fade(f, W('C9', 2, 'separate'), 10)}}>two clicks → two renders</div>
      </Panel>
      <Panel from={W('D5', 2, 'zero')} to={end('D5')}>
        <div style={{fontSize: 30, color: '#E6E9EF'}}>three clicks → one render <span style={{fontFamily: MONO}}>(cups = 0)</span> → three times <span style={{fontFamily: MONO, color: '#F59E0B'}}>set cups to 1</span></div>
      </Panel>
    </>
  );
};

// =====================================================================================================================
// Full-screen parts: diagrams and cards (one per scene); a run of them shares one solid background
// =====================================================================================================================
type Part = (f: number, o: number) => React.ReactNode;
const ans = (id: string, b: number, words: [string, number?][], text: string[]): [number, string][] => words.map(([w, n], i) => [W(id, b, w, n ?? 0), text[i]]);
const Q = (n: number, question: string, answer: string, aAt: number, notes: [number, string][]): Part => (f, o) => (
  <QuestionCard f={f} opacity={o} n={n} of={9} question={question} qAt={at(`Q${n}`, 0)} answer={answer} aAt={aAt} notes={notes} />
);
const PARTS: Record<string, Part> = {
  A6: (f, o) => <SnapshotDiagram f={f} opacity={o} t={[at('A6', 1), at('A6', 2), at('A6', 3), W('A6', 4, 'snapshot')]} />,
  A8: (f, o) => <AnswerCard f={f} opacity={o} question="Why does the log show the old value after setState?" qAt={W('A8', 1, 'Why')}
    lines={ans('A8', 2, [['Each'], ['Inside'], ['When'], ['Instead'], ['only'], ['So', 1]], [
      'Each render has its own state value, like a snapshot.',
      'Inside one render, the state is a constant: it cannot change.',
      'setState does not change this value.',
      'React stores the new value and renders the component again.',
      'Only the new render gets the new value.',
      'Need it now? Calculate it first and keep it in a variable.'])} />,
  B5: (f, o) => <TermCard f={f} opacity={o} term="stale" means="a value from an old render" at={W('B5', 0, 'stale')}
    tipHead="Debugging tip" tip={['Log the value inside the timer.', 'Compare it with the screen.', 'Different? The code reads a value from an old render.']} tipAt={at('B5', 1)} />,
  B6: (f, o) => <AnswerCard f={f} opacity={o} question="Why does my timer show an old state value?" qAt={W('B6', 1, 'Why')}
    lines={ans('B6', 2, [['timer'], ['created'], ['When'], ['But'], ['So', 1], ['Each', 0]], [
      'The timer function is a closure.',
      'It was created in one render, so it keeps that render’s state value.',
      'Later, the component may have new renders with new values.',
      'But the timer still sees its own render’s value.',
      'So the value is stale.',
      'Each render has its own state and its own functions.'])} />,
  C8: (f, o) => <QueueDiagram f={f} opacity={o} t={[at('C8', 1), at('C8', 2), at('C8', 3), at('C8', 4)]}
    steps={[
      [at('C8', 2), W('C8', 2, 'one', 1), W('C8', 2, 'one', 2), W('C8', 2, 'one', 3), W('C8', 2, 'result')],
      [W('C8', 3, 'zero'), W('C8', 3, 'one'), W('C8', 3, 'two'), W('C8', 3, 'three'), W('C8', 3, 'So')],
    ]} />,
  C10: (f, o) => <AnswerCard f={f} opacity={o} question="" qAt={0} size={33}
    heads={{0: [W('C10', 1, 'What'), 'What is batching?'], 3: [W('C10', 3, 'What'), 'What is an updater function?']}}
    lines={[...ans('C10', 2, [['Batching'], ['Then'], ['So']], [
      'React waits until the event handler finishes.',
      'Then it applies all the state updates in one render.',
      'setState three times in one click → one render.']),
    ...ans('C10', 4, [['An'], ['React'], ['During'], ['So']], [
      'A function I pass to setState, like c => c + 1.',
      'React puts it in a queue.',
      'In the next render, React calls it with the latest value from the queue.',
      'Use it when the new state depends on the old state.'])]} />,
  D9: (f, o) => <AnswerCard f={f} opacity={o} question="I update state after await, and I lose some updates. Why?" qAt={W('D9', 1, 'I')}
    lines={ans('D9', 2, [['After'], ['If'], ['So'], ['To']], [
      'After await, the function still uses the state value from the render where it started.',
      'Many clicks before the server answers: all the calls use the same old value.',
      'So some updates are lost.',
      'Fix: an updater function, because React gives it the latest state value.'])} />,
  Q0: (f, o) => <TitleOnlyCard f={f} opacity={o} title="Interview questions" sub="Answer each one in your mind first" subAt={at('Q0', 1)} />,
  Q1: Q(1, 'Is setState asynchronous?', 'It does not return a promise.', at('Q1', 2),
    [[W('Q1', 2, 'But'), 'It asks React for a new render.'], [at('Q1', 3), 'The variable in the current render never changes. The new value comes in the next render.']]),
  Q2: Q(2, 'I call setCount(count + 1) three times. Why does it add only one?', 'All three use the same snapshot.', W('Q2', 1, 'All'),
    [[W('Q2', 1, 'To'), 'To add three: setCount(c => c + 1).']]),
  Q3: Q(3, 'Does React batch updates inside a setTimeout or a promise?', 'Yes, since React 18.', at('Q3', 1),
    [[W('Q3', 1, 'So'), 'Updates in one timeout or one promise → one render.'], [W('Q3', 1, 'But', 0), 'Updates at different times (two clicks) are not batched together.']]),
  Q4: Q(4, 'setNumber(number + 5); setNumber(n => n + 1). number is 0. Result?', '6', W('Q4', 1, 'six', 1),
    [[W('Q4', 1, 'first'), 'Queue: "set to 5" (a value)'], [W('Q4', 1, 'second'), 'then n => n + 1: 5 → 6']]),
  Q5: Q(5, 'When should you use an updater function?', 'When the new state depends on the old state.', at('Q5', 1),
    [[W('Q5', 1, 'For'), 'Many updates in one event, in a timer, after await.'], [at('Q5', 2), 'Not needed for a fixed value, like setCups(0).']]),
  Q6: Q(6, 'My timer needs the latest value. What can I do?', 'Two cases', at('Q6', 1),
    [[W('Q6', 1, 'If'), 'To change the state: an updater function.'], [at('Q6', 2), 'To read the latest value: also write it into a ref (useRef) each time you set the state.'],
      [W('Q6', 2, 'remember'), 'Changing a ref does not re-render.']]),
  Q7: Q(7, 'Can I make React update the screen immediately?', 'flushSync (from react-dom)', W('Q7', 1, 'flush'),
    [[at('Q7', 2), 'The state variable in your code still keeps its old value.'], [W('Q7', 2, 'rare'), 'Rare. It can make your app slower.']]),
  Q8: Q(8, 'When should a value be state, and when a ref?', 'Is it shown on the screen?', W('Q8', 1, 'Does'),
    [[W('Q8', 1, 'If'), 'Yes → state (a change re-renders).'], [at('Q8', 2), 'No, like a timer ID → a ref (a change does not re-render).']]),
  Q9: Q(9, 'How do I run code after the state changes?', 'No callback in function components.', at('Q9', 1),
    [[W('Q9', 1, 'So'), 'Calculate the new value first (const next), then use it.'], [W('Q9', 1, 'And', 1), 'The new render shows the new value.']]),
  Z1: (f, o) => <SummaryCard f={f} opacity={o} items={[
    [at('Z1', 1), 'snapshot', 'state is fixed in each render'],
    [at('Z1', 2), 'setState', 'asks for a new render'],
    [at('Z1', 3), 'closures', 'timers and code after await can see a stale value'],
    [at('Z1', 4), 'batching', 'one event → one render'],
    [at('Z1', 5), 'updater', 'gets the latest value from the queue'],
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

const Opening: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= end('S1')) return null;
  return (
    <TitleCard
      episode="React interview questions"
      title="Why state doesn't update immediately"
      points={['Why the log shows the old value', 'Why a timer sees an old value', 'What batching is', 'What an updater function does', 'Interview questions and answers']}
      at={[at('S1', 0), W('S1', 0, 'Why'), W('S1', 0, 'Why') + 24, W('S1', 1, 'batching'), W('S1', 1, 'updater'), W('S1', 2, 'answer')]}
      out={end('S1') - 12}
    />
  );
};

const VOICE = 'lessons/E02I/voice.wav';
export const E02I: React.FC = () => {
  const f = useCurrentFrame();
  const Lt = layoutAt(MODES, f);
  const lab = labelAt(f);
  const api = apiActive(f);
  const v = view(f);
  const bs = shotState(f);
  const cH = consoleHeight(f);
  const all = consoleRowsAt(f);
  const {rows, shift} = visibleRows(all, CONSOLE_H);
  const cf = consoleFocus(f, all);
  const blank = reloading(f);
  const tabs = [
    {path: 'src/App.tsx', name: 'App.tsx', dirty: dirtyAt(f)},
    ...(f >= apiOpen ? [{path: 'src/api.ts', name: 'api.ts', dirty: false}] : []),
  ];
  return (
    <Desk>
      {!timing.provisional && <Audio src={staticFile(VOICE)} />}
      <Place s={Lt.editor}>
        {(w, h) => (
          <EditorWindow
            w={w}
            h={h}
            f={f}
            project="tea-shop"
            tree={TREE}
            treeFocus={active(TREE_FOCUS, f)}
            sidebar={Lt.sidebar}
            tabs={tabs}
            activeTab={api ? 'src/api.ts' : 'src/App.tsx'}
            text={api ? API : v.text}
            lang="tsx"
            scrollTop={api ? 0 : scrollTop(f)}
            focus={api ? undefined : codeFocus(f)}
            cursor={!api && caretOn(f) ? v.cursor : null}
            selection={api ? undefined : v.selection}
            typing={!api && !!v.typing}
            panel={Lt.panel}
            breadcrumb={api ? 'src  ›  api.ts' : 'src  ›  App.tsx'}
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
            tabTitle="tea-shop"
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
                focusRows={cf?.rows && cf.rows[1] - shift >= 0 ? [Math.max(0, cf.rows[0] - shift), cf.rows[1] - shift] : undefined}
                badgeFocus={cf?.badge !== undefined ? cf.badge - shift : undefined}
              />
            }
          />
        )}
      </Place>
      <TimerStrip />
      <BatchCard />
      {f >= end('S1') - 12 ? <Pointer moves={POINTER} f={f} /> : null}
      <Parts />
      <Opening />
      {lab ? <Label text={lab.text} opacity={lab.opacity} /> : null}
    </Desk>
  );
};
export const E02I_TOTAL = TOTAL;
