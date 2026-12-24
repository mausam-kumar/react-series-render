/**
 * E02 · code-along Episode 2: "State is a snapshot" (4 chapters).
 * Script: lessons/E02/script.json (source: script_src.py). Format rules: production/FORMAT-CODEALONG.md. Kit: ../../codealong.
 *
 * Timing: ./timing.json, the shape build_lesson_audio.py writes. Until the voice exists it is an ESTIMATE (script_src.py);
 * every screen action is placed on a beat with at(scene, beat) / mid(scene, beat, fraction), so the voice build re-times it.
 *
 * Facts: real screenshots (lessons/E02/captures/e2-*.png, Chrome 158, React 19.3.1, vite 8.4.4) and the console drawn from the
 * REAL console messages of the same run (CONSOLE / TIMELINES in files.gen.ts). Where the timing matters (the timers in B4,
 * the saves in D7 and D12), messages and page changes appear at their captured milliseconds after the first click.
 * The code is the real step files (files.gen.ts, from lessons/E02/steps via make_steps.py); every staged edit is checked to end
 * on its step file.
 *
 * 2026-12-24, the E01 treatment (lessons/E02/NOTES.md): S1 is the opening title card (kit TitleCard); chapter labels
 * "Chapter N · …"; predict questions end with the pause prompt (one "⏸  Pause and think" label from that sentence until the
 * answer, PAUSES below; 1.5 s hold); two full-screen diagrams (./Diagrams.tsx: A8D, C8D); A5 b3 points at the console order;
 * D9B–D9C remove `await` for a moment and run the real three clicks (captures x-noawait-*), then type it back (= s9 again).
 */
import React from 'react';
import {Audio, staticFile, useCurrentFrame} from 'remotion';
import {
  BrowserWindow,
  ConsolePanel,
  ConsoleRow,
  CONSOLE_BAR_H,
  CONSOLE_ROW_H,
  CONSOLE_TABS_H,
  Desk,
  EditorWindow,
  Label,
  Mode,
  Place,
  Pointer,
  PointerMove,
  Rect,
  Stage,
  Span,
  SIDEBAR_W,
  SIZE,
  TitleCard,
  TreeItem,
  TreeMenu,
  active,
  applyStage,
  checkStages,
  current,
  fade,
  glide,
  groupConsole,
  insertAt,
  layoutAt,
  makeClock,
  prog,
  rectOf,
  rowOf,
  shotToWindow,
  stagesAt,
  treeRowY,
  typeSpan,
} from '../../codealong';
import timingJson from './timing.json';
import {QueueDiagram, SnapshotDiagram} from './Diagrams';
import {API, APP_S0, APP_S1, APP_S10, APP_S2, APP_S3, APP_S4, APP_S5, APP_S6, APP_S7, APP_S9, CONSOLE, RECTS, TIMELINES} from './files.gen';

const timing = timingJson as unknown as {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
export const E02_TOTAL = timing.total;
const {at, mid, beatEnd, end, scene} = makeClock(timing);
const E = (id: string, b: number) => beatEnd(id, b) - 4;
const MS = (ms: number) => Math.round((ms * 30) / 1000);

const MODES: [number, Mode][] = [[0, 'split']];
const ED_SPLIT = rectOf('split', 'editor');
const BR_SPLIT = rectOf('split', 'browser');

// =====================================================================================================================
// Files: App.tsx (e01-end) and api.ts (new in part 4), each edited by typed stages that end on real steps
// =====================================================================================================================
const builder = (base: string) => {
  let text = base;
  const list: Stage[] = [];
  const add = (pos: number, ins: string, typeFrom: number, latest: number) => {
    const t = typeSpan(typeFrom, ins.replace(/\n */g, '\n').length, latest);
    const s: Stage = {at: pos, ins, typeFrom: t.from, typeTo: t.to};
    list.push(s);
    text = applyStage(text, s);
    return s;
  };
  /** Select `len` characters at `pos` (the sweep), delete them, then type `ins` in their place ('' = just delete). */
  const replaceAt = (pos: number, len: number, ins: string, selectFrom: number, selectTo: number, deleteAt: number, latest?: number) => {
    const t = typeSpan(deleteAt + 4, ins.replace(/\n */g, '\n').length, latest ?? deleteAt + 4);
    const s: Stage = {at: pos, del: len, ins, selectFrom, selectTo, deleteAt, typeFrom: ins ? t.from : deleteAt, typeTo: ins ? t.to : deleteAt + 1};
    list.push(s);
    text = applyStage(text, s);
    return s;
  };
  const replace = (old: string, ins: string, selectFrom: number, selectTo: number, deleteAt: number, latest?: number, nth?: number) =>
    replaceAt(insertAt(text, old, '', {before: true, nth}), old.length, ins, selectFrom, selectTo, deleteAt, latest);
  /** A new line typed at the start of an existing line: Enter first (the old line moves down), then the text. */
  const addLine = (pos: number, line: string, typeFrom: number, latest: number) => {
    const nl = line.match(/\n+$/)![0];
    add(pos, nl, typeFrom, typeFrom + 1);
    return add(pos, line.slice(0, -nl.length), typeFrom + 3, latest);
  };
  const after = (anchor: string, nth?: number) => insertAt(text, anchor, '', {nth});
  const before = (anchor: string, nth?: number) => insertAt(text, anchor, '', {before: true, nth});
  return {add, addLine, replace, replaceAt, after, before, list, text: () => text};
};
const MAX_CPS = 26; // FORMAT-CODEALONG.md §3: never faster than ~25 characters a second
const checkSpeed = (stages: Stage[]) => {
  for (const s of stages) {
    const n = s.ins.replace(/\n */g, '\n').length;
    if (n > 2 && (n / Math.max(1, s.typeTo - s.typeFrom)) * 30 > MAX_CPS) throw new Error(`E02: typing "${s.ins.slice(0, 24)}…" is faster than ${MAX_CPS} chars/s; give the beat more words`);
  }
};

const app = builder(APP_S0);
const firstOf: Record<string, number> = {};
const mark = (k: string) => (firstOf[k] = app.list.length);
// ---- A2–A3: handleLike with the log (s1)
mark('s1');
app.add(app.after('  const [likes, setLikes] = useState(0)'), '\n\n  function handleLike() {\n  }\n', mid('A2', 0, 0.52), E('A2', 0));
app.addLine(app.before('  }\n\n  return ('), '    setLikes(likes + 1)\n', mid('A2', 1, 0.1), mid('A2', 1, 0.45));
app.addLine(app.before('  }\n\n  return ('), "    console.log('likes is', likes)\n", mid('A2', 1, 0.5), E('A2', 1));
app.replace('() => setLikes(likes + 1)', 'handleLike', mid('A3', 0, 0.45), mid('A3', 0, 0.62), mid('A3', 0, 0.68), E('A3', 0));
const saveS1 = mid('A3', 1, 0.05);
checkStages(APP_S0, app.list, APP_S1, 'App.tsx (s1)');
// ---- A9: const next (s2)
mark('s2');
app.addLine(app.before('    setLikes(likes + 1)\n'), '    const next = likes + 1\n', mid('A9', 1, 0.4), E('A9', 1));
app.replace('likes + 1', 'next', mid('A9', 2, 0.04), mid('A9', 2, 0.14), mid('A9', 2, 0.18), mid('A9', 2, 0.3), 1);
app.addLine(app.after("    console.log('likes is', likes)\n"), "    console.log('next is', next)\n", mid('A9', 2, 0.5), E('A9', 2));
const saveS2 = mid('A10', 0, 0.06);
checkStages(APP_S0, app.list, APP_S2, 'App.tsx (s2)');
// ---- B1–B2: the timer (s3)
mark('s3');
app.replace("    console.log('likes is', likes)\n    console.log('next is', next)\n", '', mid('B1', 1, 0.55), mid('B1', 1, 0.75), mid('B1', 1, 0.86));
app.addLine(app.before('  }\n\n  return ('), '    setTimeout(() => {\n    }, 3000)\n', mid('B2', 0, 0.3), E('B2', 0));
app.addLine(app.before('    }, 3000)'), "      console.log('timer sees', likes)\n", mid('B2', 1, 0.08), mid('B2', 1, 0.5));
const saveS3 = mid('B2', 2, 0.1);
checkStages(APP_S0, app.list, APP_S3, 'App.tsx (s3)');
// ---- C1–C2: the +3 button (s4)
mark('s4');
app.add(app.after('    }, 3000)\n  }'), '\n\n  function handleAddThree() {\n  }', mid('C1', 1, 0.4), E('C1', 1));
app.addLine(app.before('  }\n\n  return ('), '    setLikes(likes + 1)\n    setLikes(likes + 1)\n    setLikes(likes + 1)\n', mid('C1', 2, 0.15), E('C1', 2));
app.addLine(app.after('        Likes: {likes}\n      </button>\n'), '      <button onClick={handleAddThree}>+3</button>\n', mid('C2', 0, 0.42), E('C2', 0));
const saveS4 = mid('C2', 1, 0.05);
checkStages(APP_S0, app.list, APP_S4, 'App.tsx (s4)');
// ---- C6: updaters (s5). 'likes + 1' occurrences: [0] const next, then the three in handleAddThree
mark('s5');
app.replace('likes + 1', 'l => l + 1', mid('C6', 1, 0.6), mid('C6', 1, 0.72), mid('C6', 1, 0.77), E('C6', 1), 1);
app.replace('likes + 1', 'l => l + 1', mid('C6', 2, 0.05), mid('C6', 2, 0.12), mid('C6', 2, 0.15), mid('C6', 2, 0.5), 1);
app.replace('likes + 1', 'l => l + 1', mid('C6', 2, 0.55), mid('C6', 2, 0.62), mid('C6', 2, 0.65), E('C6', 2), 1);
const saveS5 = mid('C7', 0, 0.08);
checkStages(APP_S0, app.list, APP_S5, 'App.tsx (s5)');
// ---- C9: the temporary updater log (s6)
mark('s6');
const updLog = (k: number, from: number, to: number) => {
  const m = (a: number) => from + (to - from) * a;
  app.add(app.before('l + 1)\n', 0), '{ console.log(l); return ', m(0), m(0.75));
  app.add(app.after('return l + 1', k), ' }', m(0.8), m(1));
};
updLog(0, mid('C9', 1, 0.35), E('C9', 1));
updLog(1, mid('C9', 2, 0.02), mid('C9', 2, 0.45));
updLog(2, mid('C9', 2, 0.5), E('C9', 2));
const saveS6 = mid('C10', 0, 0.06);
checkStages(APP_S0, app.list, APP_S6, 'App.tsx (s6)');
// ---- C11: the log removed again (= s5)
mark('s6b');
for (let k = 0; k < 3; k++) {
  const a = mid('C11', 1, 0.08 + k * 0.17);
  app.replace('{ console.log(l); return ', '', a, a + 6, a + 9, undefined, 0);
  const p = app.after('l => l + 1', k);
  app.replaceAt(p, 2, '', a + 13, a + 18, a + 21);
}
const saveS6b = mid('C11', 1, 0.92);
checkStages(APP_S0, app.list, APP_S5, 'App.tsx (s6 → s5)');
// ---- D1: tidy (s7)
mark('s7');
app.replace('      <button onClick={handleAddThree}>+3</button>\n', '', mid('D1', 1, 0.35), mid('D1', 1, 0.45), mid('D1', 1, 0.5));
app.replace('  function handleAddThree() {\n    setLikes(l => l + 1)\n    setLikes(l => l + 1)\n    setLikes(l => l + 1)\n  }\n\n', '', mid('D1', 1, 0.62), mid('D1', 1, 0.8), mid('D1', 1, 0.88));
const saveS7 = mid('D1', 2, 0.06);
checkStages(APP_S0, app.list, APP_S7, 'App.tsx (s7)');
// ---- D4–D5: async handleLike (s9)
mark('s9');
const tabApp = mid('D4', 0, 0.2);
app.addLine(app.after("from 'react'\n"), "import { saveLike } from './api'\n", mid('D4', 0, 0.5), E('D4', 0));
app.add(app.before('function handleLike'), 'async ', mid('D4', 1, 0.5), E('D4', 1));
app.replace("    const next = likes + 1\n    setLikes(next)\n    setTimeout(() => {\n      console.log('timer sees', likes)\n    }, 3000)\n", '', mid('D4', 2, 0.55), mid('D4', 2, 0.8), mid('D4', 2, 0.9));
app.addLine(app.before('  }\n\n  return ('), '    await saveLike()\n    setLikes(likes + 1)\n', mid('D5', 0, 0.05), mid('D5', 0, 0.6));
const saveS9 = mid('D5', 1, 0.05);
checkStages(APP_S0, app.list, APP_S9, 'App.tsx (s9)');
// ---- D9B–D9C: the temporary experiment: `await` deleted and saved (the real capture x-noawait), then typed back (= s9 again)
mark('x1');
app.replace('await ', '', mid('D9B', 0, 0.3), mid('D9B', 0, 0.45), mid('D9B', 0, 0.5));
const saveX1 = mid('D9B', 0, 0.86);
mark('x2');
app.add(app.before('saveLike()\n'), 'await ', mid('D9C', 2, 0.62), E('D9C', 2));
checkStages(APP_S0, app.list, APP_S9, 'App.tsx (s9 again, after the no-await experiment)');
// ---- D10: the updater (s10)
mark('s10');
app.replace('likes + 1', 'l => l + 1', mid('D10', 0, 0.62), mid('D10', 0, 0.72), mid('D10', 0, 0.77), E('D10', 0));
const saveS10 = mid('D10', 2, 0.05);
const APP_STAGES = checkStages(APP_S0, app.list, APP_S10, 'App.tsx (s10)');
checkSpeed(APP_STAGES);

// ---- api.ts (D2–D3)
const api = builder('');
api.add(0, '// A fake server: it answers after 800 milliseconds.\n', mid('D3', 0, 0.12), E('D3', 0));
api.add(api.after('milliseconds.\n'), 'export async function saveLike() {\n}\n', mid('D3', 1, 0.2), E('D3', 1));
api.addLine(api.before('}\n'), '  await new Promise(resolve => setTimeout(resolve, 800))\n', mid('D3', 2, 0.05), E('D3', 2));
api.addLine(api.before('}\n'), "  console.log('like saved')\n", mid('D3', 3, 0.05), mid('D3', 3, 0.45));
const saveApi = mid('D3', 3, 0.85);
const API_STAGES = checkStages('', api.list, API, 'api.ts (s8)');
checkSpeed(API_STAGES);

type FileKey = 'app' | 'api';
const view = (k: FileKey, f: number) => (k === 'app' ? stagesAt(APP_S0, APP_STAGES, f) : stagesAt('', API_STAGES, f));
const lineIn = (text: string, needle: string, nth = 0) => {
  let i = -1;
  for (let k = 0; k <= nth; k++) i = text.indexOf(needle, i + 1);
  if (i < 0) throw new Error(`E02: "${needle}" not in the file at that moment`);
  return text.slice(0, i).split('\n').length; // 1-based
};
const L = (f: number, needle: string, nth = 0) => lineIn(view('app', f).text, needle, nth);
const one = (f: number, needle: string, nth = 0): [number, number] => [L(f, needle, nth), L(f, needle, nth)];
const span = (f: number, a: string, b: string): [number, number] => [L(f, a), L(f, b)];

// ---------- tabs: App.tsx always; api.ts from D2 (new file)
const apiOpen = mid('D2', 1, 0.9);
const ACTIVE: [number, FileKey][] = [
  [0, 'app'],
  [apiOpen, 'api'],
  [tabApp, 'app'],
];
const activeAt = (f: number) => current(ACTIVE, f, 'app' as FileKey);

// ---------- code focus (App.tsx)
type CF = {from: number; to: number; v: (f: number) => [number, number]};
const F = (from: number, to: number, v: (f: number) => [number, number]): CF => ({from, to, v});
const CODE_FOCUS: CF[] = [
  F(at('A1', 1), at('A2', 0), (f) => one(f, 'const [likes')),
  F(at('A2', 0), mid('A2', 0, 0.42), (f) => one(f, '<button onClick={() => setLikes')),
  F(at('A4', 0), at('A5', 0), (f) => one(f, "console.log('likes is'")),
  F(mid('A6', 1, 0), at('A7', 0), (f) => one(f, 'setLikes(likes + 1)')),
  F(at('A7', 0), at('A7', 1), (f) => one(f, 'const [likes')),
  F(at('A7', 1), at('A7', 2), (f) => one(f, 'function handleLike')),
  F(at('A7', 2), at('A8D', 0), (f) => one(f, 'setLikes(likes + 1)')),
  F(at('A8', 0), at('A8', 1), (f) => one(f, 'const [likes')),
  F(at('A8', 1), at('A9', 0), (f) => [L(f, 'function handleLike'), L(f, "console.log('likes is'") + 1]),
  F(at('A10', 2), at('A11', 0), (f) => one(f, 'const next')),
  F(at('A11', 0), at('A11', 1), (f) => one(f, 'setLikes(next)')),
  F(at('A11', 1), at('B1', 0), (f) => one(f, 'const next')),
  F(at('B5', 0), at('B5', 1), (f) => one(f, 'function handleLike')),
  F(at('B5', 2), at('B6', 0), (f) => span(f, 'setTimeout(', '}, 3000)')),
  F(at('B6', 0), at('B6', 1), (f) => one(f, "console.log('timer sees'")),
  F(at('B6', 1), at('B6', 2), (f) => one(f, 'const [likes')),
  F(at('B8', 0), at('B8', 1), (f) => one(f, 'function handleLike')),
  F(at('B8', 1), at('C1', 0), (f) => one(f, "console.log('timer sees'")),
  F(at('C3', 0), at('C4', 0), (f) => [L(f, 'setLikes(likes + 1)', 0), L(f, 'setLikes(likes + 1)', 2)]),
  F(at('C4', 2), at('C5', 0), (f) => [L(f, 'setLikes(likes + 1)', 0), L(f, 'setLikes(likes + 1)', 2)]),
  F(at('C5', 0), at('C5', 2), (f) => span(f, 'function handleAddThree', 'setLikes(likes + 1)\n  }')),
  F(at('C5', 2), mid('C5', 2, 0.45), (f) => one(f, 'setLikes(likes + 1)', 0)),
  F(mid('C5', 2, 0.45), mid('C5', 2, 0.7), (f) => one(f, 'setLikes(likes + 1)', 1)),
  F(mid('C5', 2, 0.7), at('C6', 0), (f) => one(f, 'setLikes(likes + 1)', 2)),
  F(at('C6', 0), mid('C6', 1, 0.55), (f) => one(f, 'setLikes(likes + 1)', 0)),
  F(at('C9', 0), at('C9', 1), (f) => [L(f, 'setLikes(l => l + 1)', 0), L(f, 'setLikes(l => l + 1)', 2)]),
  F(at('C11', 0), at('C11', 1), (f) => [L(f, 'setLikes(l => {', 0), L(f, 'setLikes(l => {', 2)]),
  F(at('C12', 0), at('C13', 0), (f) => one(f, '<button onClick={handleLike}>')),
  F(at('C13', 0), at('C13', 1), (f) => [L(f, 'setLikes(l => l + 1)', 0), L(f, 'setLikes(l => l + 1)', 2)]),
  F(at('D8', 0), at('D8', 1), (f) => span(f, 'async function handleLike', 'setLikes(likes + 1)')),
  F(at('D8', 1), at('D8', 2), (f) => one(f, 'setLikes(likes + 1)')),
  F(at('D9', 0), at('D9', 1), (f) => one(f, 'setLikes(likes + 1)')),
  F(at('D9', 1), at('D9B', 0), (f) => one(f, 'await saveLike()')),
  F(at('D9C', 1), at('D9C', 2), (f) => span(f, '    saveLike()', 'setLikes(likes + 1)')),
  F(at('D10', 1), at('D10', 2), (f) => one(f, 'setLikes(l => l + 1)')),
  F(mid('D12', 2, 0.5), at('D13', 0), (f) => one(f, 'setLikes(l => l + 1)')),
  F(at('D13', 0), at('D13', 1), (f) => one(f, 'async function handleLike')),
  F(at('D13', 1), at('D13', 2), (f) => one(f, 'await saveLike()')),
  F(at('D13', 2), at('Z1', 0), (f) => one(f, 'setLikes(l => l + 1)')),
  F(at('Z1', 1), at('Z1', 2), (f) => one(f, 'setLikes(l => l + 1)')),
];
const codeFocus = (f: number) => {
  const s = CODE_FOCUS.find((x) => f >= x.from && f < x.to);
  return s ? s.v(s.from) : undefined;
};

// ---------- scrolling (App.tsx): follow the caret of each stage, and each focus; split shows ~17 rows
const scrollFor = (line: number) => Math.max(0, line - 7);
const VIEW_ROWS = 17; // the split editor shows about 17 code rows
const SCROLL_APP: [number, number][] = (() => {
  const want: [number, number, number][] = []; // [frame, first line needed, last line needed]
  for (const s of APP_STAGES) {
    const f = (s.selectFrom ?? s.typeFrom) - 10;
    const v = stagesAt(APP_S0, APP_STAGES, s.typeTo + 1).text;
    const a = v.slice(0, s.at).split('\n').length;
    want.push([f, a, a + s.ins.split('\n').length - 1]);
  }
  for (const c of CODE_FOCUS) {
    const [a, b] = c.v(c.from);
    want.push([c.from - 8, a, b]);
  }
  want.sort((x, y) => x[0] - y[0]);
  // scroll only when the lines needed are not comfortably in view (avoids a jump on every beat)
  let top = scrollFor(L(0, 'const [likes'));
  const out: [number, number][] = [[0, top]];
  for (const [f, a, b] of want) {
    if (a - 1 >= top + 1 && b - 1 <= top + VIEW_ROWS - 3) continue;
    top = Math.max(0, Math.min(a - 3, Math.round((a + b) / 2) - 7));
    out.push([f, top]);
  }
  return out;
})();

const DIRTY: [FileKey, number, number][] = [
  ['app', APP_STAGES[firstOf.s1].typeFrom, saveS1],
  ['app', APP_STAGES[firstOf.s2].typeFrom, saveS2],
  ['app', APP_STAGES[firstOf.s3].selectFrom ?? 0, saveS3],
  ['app', APP_STAGES[firstOf.s4].typeFrom, saveS4],
  ['app', APP_STAGES[firstOf.s5].selectFrom ?? 0, saveS5],
  ['app', APP_STAGES[firstOf.s6].typeFrom, saveS6],
  ['app', APP_STAGES[firstOf.s6b].selectFrom ?? 0, saveS6b],
  ['app', APP_STAGES[firstOf.s7].selectFrom ?? 0, saveS7],
  ['app', APP_STAGES[firstOf.s9].typeFrom, saveS9],
  ['app', APP_STAGES[firstOf.x1].selectFrom ?? 0, saveX1],
  ['app', APP_STAGES[firstOf.x2].typeFrom, saveS10], // `await` typed back (D9C), then the updater (D10), saved once
  ['app', APP_STAGES[firstOf.s10].selectFrom ?? 0, saveS10],
  ['api', API_STAGES[0].typeFrom, saveApi],
];
const isDirty = (k: FileKey, f: number) => DIRTY.some(([kk, a, b]) => kk === k && f >= a && f < b);
const caretOn = (k: FileKey, f: number) => (k === 'app' ? APP_STAGES : API_STAGES).some((s) => f >= (s.selectFrom ?? s.typeFrom) - 8 && f < s.typeTo + 40);

// ---------- the file tree (D2–D3): ⌘ B, right-click src → New File…, type api.ts
const treeIn = mid('D2', 0, 0.75);
const treeOut = mid('D2', 2, 0.4);
const sidebarAt = (f: number) => SIDEBAR_W * (prog(f, treeIn, treeIn + 12) - prog(f, treeOut, treeOut + 12));
const rightClick = mid('D2', 1, 0.2);
const menuPick = mid('D2', 1, 0.38);
const nameFrom = mid('D2', 1, 0.45);
const nameTo = mid('D2', 1, 0.8);
const BASE_TREE: TreeItem[] = [
  {name: 'node_modules', path: 'node_modules', depth: 0, dir: true},
  {name: 'public', path: 'public', depth: 0, dir: true},
  {name: 'src', path: 'src', depth: 0, dir: true, open: true},
  {name: 'assets', path: 'src/assets', depth: 1, dir: true},
  {name: 'App.css', path: 'src/App.css', depth: 1},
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
const treeAt = (f: number): TreeItem[] => {
  if (f < menuPick + 4) return BASE_TREE;
  const typed = 'api.ts'.slice(0, Math.round(6 * prog(f, nameFrom, nameTo)));
  const item: TreeItem = f < apiOpen ? {name: typed, path: 'src/api.ts', depth: 1, naming: true} : {name: 'api.ts', path: 'src/api.ts', depth: 1};
  return [...BASE_TREE.slice(0, 4), item, ...BASE_TREE.slice(4)]; // VS Code: folders first, then a–z (api.ts before App.css)
};
const treeRow = (path: string) => ({
  x: ED_SPLIT.x + 1 + 8 + 14 + 26 + 28 + 34 + 30,
  y: ED_SPLIT.y + 44 + treeRowY(rowOf(BASE_TREE, path)) + SIZE.treeRow / 2,
});
const srcRow = treeRow('src');
const MENU = {x: 60, y: treeRowY(rowOf(BASE_TREE, 'src')) + 30};
const menuItem = {x: ED_SPLIT.x + 1 + MENU.x + 90, y: ED_SPLIT.y + 44 + MENU.y + 8 + 22};
// tab centres (24 px Inter): App.tsx ≈ 170 px wide, api.ts after it
const TAB_Y = ED_SPLIT.y + 44 + 29;
const tabX = (k: FileKey) => ED_SPLIT.x + (k === 'app' ? 80 : 245);

// =====================================================================================================================
// Browser: real screenshots, cropped to the content column; the console docked under the page from A3
// =====================================================================================================================
const VIEW: Rect = {x: 450, y: 14, w: 420, h: 210};
const SHOT = (n: string) => `lessons/E02/${n}.png`;
const consoleOpen = mid('A3', 2, 0.45);
const clearA3 = mid('A3', 2, 0.9);
const clickA5 = mid('A5', 0, 0.5);
const clickA6 = mid('A6', 0, 0.12);
const clearA10 = mid('A10', 0, 0.45);
const clickA10 = mid('A10', 0, 0.85);
const resetB3 = mid('B3', 0, 0.3);
const clearB3 = mid('B3', 0, 0.75);
// B4: the four quick clicks and the timers, at their captured milliseconds
const TL_T = TIMELINES.timer;
const B4_0 = at('B4', 0) + 4 - MS(TL_T.clicks[0]);
const clickB4 = TL_T.clicks.map((ms) => B4_0 + MS(ms));
const resetC2 = mid('C2', 2, 0.3);
const clearC2 = mid('C2', 2, 0.75);
const clickC4 = mid('C4', 0, 0.5);
const clearC7 = mid('C7', 0, 0.7);
const clickC8 = mid('C8', 0, 0.5);
const clearC10 = mid('C10', 0, 0.35);
const clickC10 = mid('C10', 0, 0.85);
const resetD5 = mid('D5', 2, 0.3);
const clearD5 = mid('D5', 2, 0.75);
const TL9 = TIMELINES['e2-s9'];
const D7_0 = at('D7', 0) + 4 - MS(TL9.clicks[0]);
const clickD7 = TL9.clicks.map((ms) => D7_0 + MS(ms));
// D9B: the no-await experiment (real timeline x-noawait: three clicks ~150 ms apart, renders at once, saves ~0.8 s later)
const resetD9B = mid('D9B', 1, 0.3);
const clearD9B = mid('D9B', 1, 0.75);
const TLX = TIMELINES['x-noawait'];
const D9B_0 = mid('D9B', 2, 0.3) - MS(TLX.clicks[0]);
const clickD9B = TLX.clicks.map((ms) => D9B_0 + MS(ms));
const resetD10 = mid('D10', 2, 0.45);
const clearD10 = mid('D10', 2, 0.8);
const TL10 = TIMELINES['e2-s10'];
const D12_0 = at('D12', 0) + 4 - MS(TL10.clicks[0]);
const clickD12 = TL10.clicks.map((ms) => D12_0 + MS(ms));
const btnAt = (tl: typeof TL9, base: number, label: string) => base + MS(tl.button!.find(([, t]) => t === label)![0]);

const SHOTS: [number, string][] = [
  [0, 'e2-s0-start'],
  [saveS1 + 15, 'e2-s1-saved'],
  [clickA5 + 4, 'e2-s1-click1'],
  [clickA6 + 4, 'e2-s1-click2'],
  [saveS2 + 15, 'e2-s2-saved'],
  [clickA10 + 4, 'e2-s2-click'],
  [saveS3 + 15, 'e2-s3-saved'],
  [resetB3 + 4, 'e2-s3-reset'],
  ...clickB4.map((c, i) => [c + 3, `e2-s3-c${i + 1}`] as [number, string]),
  [saveS4 + 15, 'e2-s4-saved'],
  [resetC2 + 4, 'e2-s4-reset'],
  [clickC4 + 4, 'e2-s4-plus3'],
  [saveS5 + 15, 'e2-s5-saved'],
  [clickC8 + 4, 'e2-s5-plus3'],
  [saveS6 + 15, 'e2-s6-saved'],
  [clickC10 + 4, 'e2-s6-plus3'],
  [saveS6b + 15, 'e2-s6-removed'],
  [saveS7 + 15, 'e2-s7-saved'],
  [saveS9 + 15, 'e2-s9-saved'],
  [resetD5 + 4, 'e2-s9-reset'],
  [btnAt(TL9, D7_0, 'Likes: 1'), 'e2-s9-l1'],
  // D9B: the page doesn't change on the save (fast refresh keeps Likes 1); Reset → 0; the three clicks → 3 (captured at 480 ms,
  // 170 ms after the third click; the 1 and 2 in between last ~150 ms each and weren't captured, so the swap is at the last click)
  [resetD9B + 4, 'x-noawait-reset'],
  [clickD9B[2] + 3, 'x-noawait-clicked'],
  // D10's save keeps Likes 3 (fast refresh), so no new page until Reset (e2-s10-saved was captured on Likes 1: not used now)
  [resetD10 + 4, 'e2-s10-reset'],
  [btnAt(TL10, D12_0, 'Likes: 1'), 'e2-s10-l1'],
  [btnAt(TL10, D12_0, 'Likes: 2'), 'e2-s10-l2'],
  [btnAt(TL10, D12_0, 'Likes: 3'), 'e2-s10-l3'],
];
SHOTS.sort((a, b) => a[0] - b[0]);
const shotState = (f: number) => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (f >= SHOTS[k][0]) i = k;
  const [t, name] = SHOTS[i];
  return {name, shot: SHOT(name), swapAt: i > 0 ? t : undefined, prevShot: i > 0 ? SHOT(SHOTS[i - 1][1]) : null};
};

// ---------- the console: rows from the REAL captured messages (Chrome grouping), newest rows kept in view
const CONSOLE_H = 432;
const consoleH = (f: number) => CONSOLE_H * (1 - Math.pow(1 - prog(f, consoleOpen, consoleOpen + 12), 3));
const CLEARED: ConsoleRow = {text: 'Console was cleared', count: 1, cleared: true};
const G = (...names: string[]) => groupConsole(names.flatMap((n) => CONSOLE[n]));
/** Messages of a timed run that have happened `f - base` frames after its time zero. */
const timed = (tl: typeof TL9, base: number, f: number) => tl.console.filter((m) => (m.ms ?? 0) <= ((f - base) * 1000) / 30);
type CStep = [number, ConsoleRow[] | ((f: number) => ConsoleRow[])];
const CONSOLE_AT: CStep[] = [
  [0, G('e2-s0-start')],
  [clearA3, [CLEARED]],
  [saveS1 + 12, G('e2-s0-start', 'e2-s1-saved')], // the save happens before the console opens (A3 b1, then b2)
  [clickA5 + 2, [CLEARED, ...G('e2-s1-click1')]],
  [clickA6 + 2, [CLEARED, ...G('e2-s1-click1', 'e2-s1-click2')]],
  [saveS2 + 12, [CLEARED, ...G('e2-s1-click1', 'e2-s1-click2', 'e2-s2-saved')]],
  [clearA10, [CLEARED]],
  [clickA10 + 2, [CLEARED, ...G('e2-s2-click')]],
  [saveS3 + 12, [CLEARED, ...G('e2-s2-click', 'e2-s3-saved')]],
  [resetB3 + 2, [CLEARED, ...G('e2-s2-click', 'e2-s3-saved', 'e2-s3-reset')]],
  [clearB3, [CLEARED]],
  [clickB4[0], (f) => [CLEARED, ...groupConsole(timed(TL_T, B4_0, f))]],
  [saveS4 + 12, [CLEARED, ...groupConsole(TL_T.console), ...G('e2-s4-saved')]],
  [resetC2 + 2, [CLEARED, ...groupConsole(TL_T.console), ...G('e2-s4-saved', 'e2-s4-reset')]],
  [clearC2, [CLEARED]],
  [clickC4 + 2, [CLEARED, ...G('e2-s4-plus3')]],
  [saveS5 + 12, [CLEARED, ...G('e2-s4-plus3', 'e2-s5-saved')]],
  [clearC7, [CLEARED]],
  [clickC8 + 2, [CLEARED, ...G('e2-s5-plus3')]],
  [saveS6 + 12, [CLEARED, ...G('e2-s5-plus3', 'e2-s6-saved')]],
  [clearC10, [CLEARED]],
  [clickC10 + 2, [CLEARED, ...G('e2-s6-plus3')]],
  [saveS6b + 12, [CLEARED, ...G('e2-s6-plus3', 'e2-s6-removed')]],
  [saveS7 + 12, [CLEARED, ...G('e2-s6-plus3', 'e2-s6-removed', 'e2-s7-saved')]],
  [saveS9 + 12, [CLEARED, ...G('e2-s6-plus3', 'e2-s6-removed', 'e2-s7-saved', 'e2-s9-saved')]],
  [resetD5 + 2, [CLEARED, ...G('e2-s6-plus3', 'e2-s6-removed', 'e2-s7-saved', 'e2-s9-saved', 'e2-s9-reset')]],
  [clearD5, [CLEARED]],
  [clickD7[0], (f) => [CLEARED, ...groupConsole(timed(TL9, D7_0, f))]],
  [saveX1 + 12, [CLEARED, ...groupConsole(TL9.console), ...G('x-noawait-saved')]],
  [resetD9B + 2, [CLEARED, ...groupConsole(TL9.console), ...G('x-noawait-saved', 'x-noawait-reset')]],
  [clearD9B, [CLEARED]],
  [clickD9B[0], (f) => [CLEARED, ...groupConsole(timed(TLX, D9B_0, f))]],
  [saveS10 + 12, [CLEARED, ...groupConsole(TLX.console), ...G('e2-s10-saved')]],
  [resetD10 + 2, [CLEARED, ...groupConsole(TLX.console), ...G('e2-s10-saved', 'e2-s10-reset')]],
  [clearD10, [CLEARED]],
  [clickD12[0], (f) => [CLEARED, ...groupConsole(timed(TL10, D12_0, f))]],
];
CONSOLE_AT.sort((a, b) => a[0] - b[0]);
const consoleRows = (f: number): ConsoleRow[] => {
  const v = current(CONSOLE_AT as [number, ConsoleRow[] | ((f: number) => ConsoleRow[])][], f, CONSOLE_AT[0][1]);
  return typeof v === 'function' ? v(f) : v;
};
const rowsH = (r: ConsoleRow) => (r.info ? CONSOLE_ROW_H + 30 : CONSOLE_ROW_H);
const visibleRows = (rows: ConsoleRow[]) => {
  const room = CONSOLE_H - CONSOLE_TABS_H - CONSOLE_BAR_H - 6;
  const out: ConsoleRow[] = [];
  let used = 0;
  for (let i = rows.length - 1; i >= 0; i--) {
    used += rowsH(rows[i]);
    if (used > room) break;
    out.unshift(rows[i]);
  }
  return out;
};
/** Console focus by text: the band from the first to the last matching row (or the badge of the last match). */
type CFocus = {match: (t: string) => boolean; badge?: boolean; last?: boolean};
const CONSOLE_FOCUS: Span<CFocus>[] = [
  {from: at('A5', 1), to: at('A5', 2), v: {match: (t) => t === 'likes is 0'}},
  {from: at('A5', 2), to: mid('A5', 2, 0.35), v: {match: (t) => t === 'Panel rendered', last: true}},
  {from: mid('A5', 2, 0.35), to: at('A5', 3), v: {match: (t) => t === 'Panel rendered', last: true, badge: true}},
  // A5 b3 (depth): the real order: our log first, then Panel's render
  {from: at('A5', 3), to: mid('A5', 3, 0.45), v: {match: (t) => t === 'likes is 0'}},
  {from: mid('A5', 3, 0.45), to: at('A6', 0), v: {match: (t) => t === 'Panel rendered', last: true}},
  {from: clickA6 + 8, to: at('A6', 1), v: {match: (t) => t === 'likes is 1'}},
  {from: at('A10', 1), to: at('A10', 2), v: {match: (t) => t === 'likes is 2' || t === 'next is 3'}},
  {from: at('B4', 2), to: at('B5', 0), v: {match: (t) => t.startsWith('timer sees')}},
  {from: at('B5', 1), to: at('B5', 2), v: {match: (t) => t === 'timer sees 0' || t === 'timer sees 1'}},
  {from: at('B7', 0), to: at('B7', 1), v: {match: (t) => t === 'timer sees 3'}},
  {from: mid('C4', 1, 0.35), to: at('C4', 2), v: {match: (t) => t === 'Panel rendered', last: true, badge: true}},
  {from: mid('C8', 1, 0.45), to: at('C8D', 0), v: {match: (t) => t === 'Panel rendered', last: true}},
  {from: at('C10', 1), to: mid('C10', 1, 0.45), v: {match: (t) => /^\d+$/.test(t)}},
  {from: mid('C10', 1, 0.45), to: at('C10', 2), v: {match: (t) => t === 'Panel rendered'}},
  {from: at('C10', 2), to: mid('C10', 2, 0.45), v: {match: (t) => /^\d+$/.test(t), last: true, badge: true}},
  {from: mid('D7', 2, 0.05), to: mid('D7', 2, 0.55), v: {match: (t) => t === 'like saved'}},
  {from: mid('D8', 2, 0.05), to: mid('D8', 2, 0.6), v: {match: (t) => t === 'Panel rendered', last: true}},
  {from: mid('D8', 2, 0.6), to: at('D9', 0), v: {match: (t) => t === 'like saved', last: true}},
  // D9C: the renders came first, the saves afterwards
  {from: mid('D9C', 0, 0.25), to: mid('D9C', 0, 0.45), v: {match: (t) => t === 'Panel rendered'}},
  {from: mid('D9C', 0, 0.45), to: mid('D9C', 0, 0.78), v: {match: (t) => t === 'Panel rendered', badge: true}}, // review r1 M1: the 6
  {from: mid('D9C', 0, 0.78), to: at('D9C', 1), v: {match: (t) => t === 'like saved'}},
  // D12 b1 (G8 r1 S4): what the viewer can see is the three renders, one per save
  {from: at('D12', 1), to: mid('D12', 1, 0.6), v: {match: (t) => t === 'Panel rendered'}},
];
const resolveFocus = (rows: ConsoleRow[], c: CFocus | undefined) => {
  if (!c) return {};
  const idx = rows.map((r, i) => (c.match(r.text) ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return {};
  if (c.badge) return {badge: idx[idx.length - 1]};
  if (c.last) return {rows: [idx[idx.length - 1], idx[idx.length - 1]] as [number, number]};
  return {rows: [idx[0], idx[idx.length - 1]] as [number, number]};
};

// browser focus boxes (screenshot coordinates, from the captured rects)
const pad = (r: {x: number; y: number; w: number; h: number}, p = 4): Rect => ({x: r.x - p, y: r.y - p, w: r.w + 2 * p, h: r.h + 2 * p});
const BTN = (shot: string, i: number) => pad(RECTS[shot].buttons[i], 0);
const FOCUS_MARGIN = -4; // G8 r1 S2: the 4 px outline sits exactly on the button's own edge (the buttons touch each other)
const BROWSER_FOCUS: Span<Rect>[] = [
  {from: at('B4', 1), to: mid('B4', 1, 0.5), v: BTN('e2-s3-c4', 0)},
  {from: mid('B4', 2, 0.6), to: at('B5', 0), v: BTN('e2-s3-c4', 0)},
  {from: mid('B7', 0, 0.5), to: at('B7', 1), v: BTN('e2-s3-c4', 0)},
  {from: mid('C2', 1, 0.3), to: at('C2', 2), v: BTN('e2-s4-saved', 1)},
  {from: at('C4', 1), to: mid('C4', 1, 0.35), v: BTN('e2-s4-plus3', 0)},
  {from: at('C8', 1), to: mid('C8', 1, 0.45), v: BTN('e2-s5-plus3', 0)},
  {from: mid('C10', 2, 0.6), to: at('C11', 0), v: BTN('e2-s6-plus3', 0)},
  {from: mid('D7', 1, 0.6), to: at('D7', 2), v: BTN('e2-s9-l1', 0)},
  {from: mid('D7', 2, 0.55), to: at('D8', 0), v: BTN('e2-s9-l1', 0)},
  {from: at('D9C', 0), to: mid('D9C', 0, 0.25), v: BTN('x-noawait-clicked', 0)},
  {from: mid('D12', 1, 0.6), to: at('D12', 2), v: BTN('e2-s10-l3', 0)},
  {from: at('D12', 2), to: mid('D12', 2, 0.6), v: BTN('e2-s10-l3', 0)},
];

// =====================================================================================================================
// The mouse pointer
// =====================================================================================================================
const inBrowser = (x: number, y: number, cH: number) => {
  const p = shotToWindow(BR_SPLIT.w, BR_SPLIT.h, VIEW, x, y, cH, true);
  return {x: BR_SPLIT.x + p.x, y: BR_SPLIT.y + p.y};
};
const btnPt = (shot: string, i: number, cH = CONSOLE_H) => {
  const r = RECTS[shot].buttons[i];
  return inBrowser(r.x + r.w / 2, r.y + r.h / 2, cH);
};
const REST = {x: 1810, y: 300};
const clearBtn = {x: BR_SPLIT.x + 30, y: BR_SPLIT.y + BR_SPLIT.h - CONSOLE_H + CONSOLE_TABS_H + CONSOLE_BAR_H / 2};
const go = (atF: number, to: {x: number; y: number}, arrive: number, click = false, right = false): PointerMove => ({at: atF, x: to.x + 4, y: to.y + 6, dur: Math.max(4, arrive - atF), click, right});
const waitRight = (p: {x: number; y: number}) => ({x: 1850, y: p.y + 4}); // right edge of the button row: empty page
const LIKES = (shot: string) => btnPt(shot, 0);
const quickClicks = (frames: number[], p: {x: number; y: number}): PointerMove[] => frames.slice(1).map((c) => ({at: c - 3, x: p.x + 4, y: p.y + 6, dur: 3, click: true}));
const POINTER: PointerMove[] = [
  // the opening drift (never still for long)
  {at: 6, x: 1700, y: 930, dur: 1},
  {at: at('A1', 0) + 12, x: 1500, y: 520, dur: 150},
  {at: at('A1', 1) + 6, x: 1820, y: 420, dur: 110},
  {at: mid('A1', 1, 0.6), x: REST.x, y: REST.y, dur: 60},
  {at: at('A2', 0), x: REST.x, y: REST.y, dur: 1, hide: true},
  // A3: open + clear the console
  {at: consoleOpen + 6, x: 1700, y: 700, dur: 1},
  go(consoleOpen + 8, clearBtn, clearA3, true),
  // A4: wait right of Likes (the prediction); A5/A6 clicks
  {at: at('A4', 0) + 4, ...waitRight(LIKES('e2-s1-saved')), dur: 30},
  go(at('A5', 0), LIKES('e2-s1-saved'), clickA5, true),
  {at: clickA5 + 14, x: REST.x, y: REST.y, dur: 40},
  go(at('A6', 0) - 2, LIKES('e2-s1-click1'), clickA6, true),
  {at: clickA6 + 14, x: REST.x, y: REST.y, dur: 40},
  {at: clickA6 + 60, x: REST.x, y: REST.y, dur: 1, hide: true},
  // A10: clear, Likes
  {at: at('A10', 0), x: 1700, y: 700, dur: 1},
  go(at('A10', 0) + 2, clearBtn, clearA10, true),
  go(clearA10 + 4, LIKES('e2-s2-saved'), clickA10, true),
  {at: clickA10 + 14, x: REST.x, y: REST.y, dur: 40},
  {at: clickA10 + 70, x: REST.x, y: REST.y, dur: 1, hide: true},
  // B3: Reset, clear, wait (prediction); B4: four quick clicks
  {at: at('B3', 0), x: 1700, y: 600, dur: 1},
  go(at('B3', 0) + 2, btnPt('e2-s3-saved', 1), resetB3, true),
  go(resetB3 + 4, clearBtn, clearB3, true),
  {at: clearB3 + 6, ...waitRight(LIKES('e2-s3-reset')), dur: 30},
  go(at('B4', 0) - 8, LIKES('e2-s3-reset'), clickB4[0], true),
  ...quickClicks(clickB4, LIKES('e2-s3-reset')),
  {at: clickB4[3] + 14, x: REST.x, y: REST.y, dur: 40},
  {at: at('B5', 0), x: REST.x, y: REST.y, dur: 1, hide: true},
  // C2: Reset, clear; C3 wait; C4 +3
  {at: at('C2', 2), x: 1700, y: 600, dur: 1},
  go(at('C2', 2) + 2, btnPt('e2-s4-saved', 2), resetC2, true),
  go(resetC2 + 4, clearBtn, clearC2, true),
  {at: at('C3', 0) + 4, ...waitRight(btnPt('e2-s4-reset', 1)), dur: 30},
  go(at('C4', 0), btnPt('e2-s4-reset', 1), clickC4, true),
  {at: clickC4 + 14, x: REST.x, y: REST.y, dur: 40},
  {at: clickC4 + 60, x: REST.x, y: REST.y, dur: 1, hide: true},
  // C7: clear, wait; C8 +3
  {at: at('C7', 0) + 4, x: 1700, y: 700, dur: 1},
  go(at('C7', 0) + 6, clearBtn, clearC7, true),
  {at: at('C7', 1) + 4, ...waitRight(btnPt('e2-s5-saved', 1)), dur: 30},
  go(at('C8', 0), btnPt('e2-s5-saved', 1), clickC8, true),
  {at: clickC8 + 14, x: REST.x, y: REST.y, dur: 40},
  {at: clickC8 + 60, x: REST.x, y: REST.y, dur: 1, hide: true},
  // C10: clear, +3
  {at: at('C10', 0) + 2, x: 1700, y: 700, dur: 1},
  go(at('C10', 0) + 4, clearBtn, clearC10, true),
  go(clearC10 + 4, btnPt('e2-s6-saved', 1), clickC10, true),
  {at: clickC10 + 14, x: REST.x, y: REST.y, dur: 40},
  {at: clickC10 + 60, x: REST.x, y: REST.y, dur: 1, hide: true},
  // D2: right-click src, New File…
  {at: treeIn + 14, x: 900, y: 500, dur: 1},
  go(treeIn + 16, srcRow, rightClick, true, true),
  go(rightClick + 4, menuItem, menuPick, true),
  {at: menuPick + 20, x: menuItem.x, y: menuItem.y, dur: 1, hide: true},
  // D4: the App.tsx tab
  {at: mid('D4', 0, 0.02), x: 900, y: 500, dur: 1},
  go(mid('D4', 0, 0.04), {x: tabX('app'), y: TAB_Y}, tabApp, true),
  {at: tabApp + 16, x: tabX('app'), y: TAB_Y, dur: 1, hide: true},
  // D5: Reset, clear; D6 wait; D7 three quick clicks
  {at: at('D5', 2), x: 1700, y: 600, dur: 1},
  go(at('D5', 2) + 2, btnPt('e2-s9-saved', 1), resetD5, true),
  go(resetD5 + 4, clearBtn, clearD5, true),
  {at: at('D6', 0) + 4, ...waitRight(LIKES('e2-s9-reset')), dur: 30},
  go(at('D7', 0) - 8, LIKES('e2-s9-reset'), clickD7[0], true),
  ...quickClicks(clickD7, LIKES('e2-s9-reset')),
  {at: clickD7[2] + 14, x: REST.x, y: REST.y, dur: 40},
  {at: at('D8', 0), x: REST.x, y: REST.y, dur: 1, hide: true},
  // D9B: Reset, clear, three quick clicks (no await)
  {at: at('D9B', 1), x: 1700, y: 600, dur: 1},
  go(at('D9B', 1) + 2, btnPt('e2-s9-l1', 1), resetD9B, true),
  go(resetD9B + 4, clearBtn, clearD9B, true),
  go(clickD9B[0] - 10, LIKES('x-noawait-reset'), clickD9B[0], true),
  ...quickClicks(clickD9B, LIKES('x-noawait-reset')),
  {at: clickD9B[2] + 14, x: REST.x, y: REST.y, dur: 40},
  {at: at('D9C', 1), x: REST.x, y: REST.y, dur: 1, hide: true},
  // D10: Reset, clear; D11 wait; D12 three quick clicks
  {at: at('D10', 2), x: 1700, y: 600, dur: 1},
  go(at('D10', 2) + 2, btnPt('x-noawait-done', 1), resetD10, true), // the page shows Likes 3 (the experiment's end) until Reset
  go(resetD10 + 4, clearBtn, clearD10, true),
  {at: at('D11', 0) + 4, ...waitRight(LIKES('e2-s10-reset')), dur: 30},
  go(at('D12', 0) - 8, LIKES('e2-s10-reset'), clickD12[0], true),
  ...quickClicks(clickD12, LIKES('e2-s10-reset')),
  {at: clickD12[2] + 14, x: REST.x, y: REST.y, dur: 40},
  {at: at('D13', 0), x: REST.x, y: REST.y, dur: 1, hide: true},
];
POINTER.sort((a, b) => a.at - b.at);

// =====================================================================================================================
// The one label
// =====================================================================================================================
const LABELS: Span<string>[] = [
  {from: at('A1', 0), to: at('A1', 1), v: "Chapter 1 · set doesn't change your variable"},
  {from: at('A3', 2), to: at('A4', 0), v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: at('B1', 0), to: at('B1', 1), v: 'Chapter 2 · Functions keep the values of their render'},
  {from: at('C1', 0), to: at('C1', 1), v: 'Chapter 3 · Batching and updater functions'},
  {from: at('D1', 0), to: at('D1', 1), v: 'Chapter 4 · Stale state after await'},
  {from: at('D2', 0), to: at('D2', 1), v: '⌘ B   /   Ctrl + B'},
];
// ---------- predict prompts (owner 2026-12-23, as E01.tsx): "Pause the video and think about it." + a 1.5 s hold, with ONE label
// from that sentence until the answer beat (the next scene's first beat). It wins over any other label in that span. It is
// counted back from the answer beat's start (E01 G8 r2 S5): prompt speech + tail + lead ≈ 2.75 s, plus the hold, plus 0.5 s
// so the label lands in the pause after "…?", before "Pause the video". The list = script.json "pauses" (script_src.py).
const PAUSE_LABEL = '⏸  Pause and think';
const PROMPT_TO_ANSWER_S = 2.75;
const PROMPT_LEAD_S = 0.5;
const PAUSE_HOLD_S = 1.5;
const PAUSE_AT: [string, number, string][] = [['A4', 0, 'A5'], ['B3', 1, 'B4'], ['C3', 0, 'C4'], ['C7', 1, 'C8'], ['D6', 0, 'D7'], ['D11', 0, 'D12']];
const PAUSES: Span<string>[] = PAUSE_AT.map(([id, beat, next]) => {
  const answer = at(next, 0);
  const from = answer - Math.round((PAUSE_HOLD_S + PROMPT_TO_ANSWER_S + PROMPT_LEAD_S) * 30);
  return {from: Math.max(at(id, beat), from), to: answer, v: PAUSE_LABEL};
});
const labelAt = (f: number) => {
  const s = PAUSES.find((x) => f >= x.from && f < x.to) ?? LABELS.find((x) => f >= x.from && f < x.to);
  if (!s) return null;
  return {text: s.v, opacity: Math.min(fade(f, s.from, 8), 1 - fade(f, s.to - 8, 8))};
};

// ---------- full-screen diagrams (A8D, C8D): parts appear on the scene's beats; solid background; fade in at the scene start, out
// only after the speech ("Back to the code"), so the last part is fully visible for its whole beat
const TAIL = 18; // frames of silence after a scene's speech (0.6 s, build_lesson_audio.py / script_src.py)
const DIAGRAMS: {id: string; C: typeof SnapshotDiagram}[] = [
  {id: 'A8D', C: SnapshotDiagram},
  {id: 'C8D', C: QueueDiagram},
];
const Diagram: React.FC = () => {
  const f = useCurrentFrame();
  for (const d of DIAGRAMS) {
    const s = scene(d.id);
    const endF = s.from + s.dur;
    if (f < s.from || f >= endF) continue;
    const out = endF - TAIL + 4; // speech has ended
    const o = Math.min(fade(f, s.from, 12), 1 - fade(f, out, endF - out));
    return <d.C f={f} beats={(s.sents ?? [0]).map((_, k) => at(d.id, k))} opacity={o} />;
  }
  return null;
};

// ---------- the opening title card (owner 2026-12-23, series rule): S1, one point per beat; it fades into the split at the scene end
const Opening: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= end('S1')) return null;
  return (
    <TitleCard
      episode="React series · Episode 2"
      title="State is a snapshot"
      points={["Why set doesn't change your variable", 'Why a timer sees an old value', 'How batching and updater functions work']}
      at={[at('S1', 0), mid('S1', 1, 0.4), at('S1', 2), at('S1', 3)]} // point 1 on "First," (after "You'll learn three things.")
      out={end('S1') - 12}
    />
  );
};

export const E02: React.FC = () => {
  const f = useCurrentFrame();
  const Lt = layoutAt(MODES, f);
  const lab = labelAt(f);
  const k = activeAt(f);
  const v = view(k, f);
  const bs = shotState(f);
  const cH = f >= consoleOpen ? consoleH(f) : 0;
  const all = consoleRows(f);
  const rows = visibleRows(all);
  const shift = all.length - rows.length;
  const cf = resolveFocus(all, active(CONSOLE_FOCUS, f));
  const sidebar = sidebarAt(f);
  const tabs = [
    {path: 'src/App.tsx', name: 'App.tsx', dirty: isDirty('app', f)},
    ...(f >= apiOpen ? [{path: 'src/api.ts', name: 'api.ts', dirty: isDirty('api', f)}] : []),
  ];
  const menuOn = f >= rightClick && f < menuPick + 4;
  return (
    <Desk>
      {!timing.provisional && <Audio src={staticFile('lessons/E02/voice.wav')} />}
      <Place s={Lt.editor}>
        {(w, h) => (
          <EditorWindow
            w={w}
            h={h}
            f={f}
            project="tasklane"
            tree={treeAt(f)}
            sidebar={sidebar}
            tabs={tabs}
            activeTab={k === 'app' ? 'src/App.tsx' : 'src/api.ts'}
            text={v.text}
            lang="tsx"
            scrollTop={k === 'app' ? glide(SCROLL_APP, f, 20) : 0}
            focus={k === 'app' ? codeFocus(f) : undefined}
            cursor={caretOn(k, f) ? v.cursor : null}
            selection={v.selection}
            typing={!!v.typing}
            breadcrumb={k === 'app' ? 'src  ›  App.tsx' : 'src  ›  api.ts'}
            sidebarSlot={menuOn ? <TreeMenu x={MENU.x} y={MENU.y} items={['New File…', 'New Folder…', '-', 'Reveal in Finder', 'Open in Integrated Terminal']} hi={f >= menuPick - 6 ? 0 : undefined} /> : undefined}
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
            tabTitle="tasklane"
            url="localhost:5173"
            shot={bs.shot}
            prevShot={bs.prevShot}
            swapAt={bs.swapAt}
            view={VIEW}
            top
            focus={active(BROWSER_FOCUS, f) ?? null}
            focusMargin={FOCUS_MARGIN}
            consoleH={cH}
            consolePanel={
              <ConsolePanel
                w={w}
                h={CONSOLE_H}
                rows={rows}
                focusRows={cf.rows ? [Math.max(0, cf.rows[0] - shift), cf.rows[1] - shift] : undefined}
                badgeFocus={cf.badge !== undefined ? cf.badge - shift : undefined}
              />
            }
          />
        )}
      </Place>
      {f >= end('S1') - 12 ? <Pointer moves={POINTER} f={f} /> : null /* not over the title card */}
      <Diagram />
      <Opening />
      {lab ? <Label text={lab.text} opacity={lab.opacity} /> : null}
    </Desk>
  );
};
