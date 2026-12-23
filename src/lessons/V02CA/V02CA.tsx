/**
 * V02CA · Episode 2 as a code-along: "Why do child components re-render, and when does React skip work?" (~10 min).
 * Script: lessons/V02CA/script.json (source: script_src.py). Format rules: production/FORMAT-CODEALONG.md. Kit: ../../codealong.
 *
 * Timing: ./timing.json, the shape build_lesson_audio.py writes. Until the voice exists it is an ESTIMATE
 * (word counts at 155 wpm + marked holds, written by script_src.py); the builder overwrites it and everything below
 * follows, because every screen action is placed on a beat: at(scene, beat) or mid(scene, beat, fraction).
 *
 * Facts: the browser shows real screenshots (lessons/V02CA/captures/v2-*.png, Chrome 158, React 19.3.1, vite 8.4.4 dev) and
 * the console panel is drawn from the real console messages of the same run (CONSOLE in files.gen.ts); the opening frame is
 * Episode 1's last real capture (V01CA ca-s5-click, copied as v2-ep1-end.png). The code is the real step files
 * (files.gen.ts, from lessons/V02CA/steps via make_steps.py). Every staged edit is checked to end on its step file.
 * The whole episode stays in one layout (split, console docked): no window arrives or leaves.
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
import {APP_S0, APP_S1, APP_S2, APP_S3, CONSOLE} from './files.gen';

export type Timing = {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
const DEFAULT_TIMING = timingJson as unknown as Timing;
type BuildOpt = Record<string, never>;
/** The crop of our pages in the browser. */
const V02CA_VIEW_PAGE: Rect = {x: 450, y: 4, w: 440, h: 240};
/** What the screen shows when this lesson ends (E01's chapter 3 starts on it): the last real page and console. */
export const V02CA_END: {shot: string; rows: ConsoleRow[]; view: Rect} = {
  shot: 'lessons/V02CA/v2-s3-vote.png',
  rows: [{text: 'Console was cleared', count: 1, cleared: true}, ...groupConsole(CONSOLE['v2-s3-vote'])],
  view: V02CA_VIEW_PAGE,
};
export const V02CA_TOTAL = DEFAULT_TIMING.total;

// Everything below depends on the timing, so it is built per timing (E01 passes its own; the default is ./timing.json).
const build = (timing: Timing, opt: BuildOpt = {}) => {
  const {at, mid, beatEnd} = makeClock(timing);

  // ---------- one layout for the whole episode (where Episode 1 ended): editor left, browser right, console docked
  const MODES: [number, Mode][] = [[0, 'split']];
  const BR_SPLIT = rectOf('split', 'browser');

  // =====================================================================================================================
  // src/App.tsx: typed stages (and two cut/paste moves) that end on each real step file
  // =====================================================================================================================
  const builder = (base: string) => {
    let text = base;
    const list: Stage[] = [];
    /** Type `ins` at a position (an anchor string: right after it; or `before`). `paste` = appears at once (⌘V). */
    const add = (anchor: string | number, ins: string, typeFrom: number, latest: number, opt: {before?: boolean; paste?: boolean} = {}) => {
      const pos = typeof anchor === 'number' ? anchor : insertAt(text, anchor, '', opt);
      const t = opt.paste ? {from: typeFrom, to: typeFrom + 1} : typeSpan(typeFrom, ins.replace(/\n */g, '\n').length, latest);
      const s: Stage = {at: pos, ins, typeFrom: t.from, typeTo: t.to};
      list.push(s);
      text = applyStage(text, s);
      return s;
    };
    /** Select `target` (unique; the selection sweeps), delete it, then type `ins` in its place (or nothing: a cut). */
    const replace = (target: string, ins: string, selectFrom: number, selectTo: number, deleteAt: number, typeTo?: number) => {
      const pos = insertAt(text, target, '', {before: true});
      const t = ins ? typeSpan(deleteAt + 2, ins.replace(/\n */g, '\n').length, typeTo ?? deleteAt + 2) : {from: deleteAt, to: deleteAt + 1};
      const s: Stage = {at: pos, del: target.length, ins, selectFrom, selectTo, deleteAt, typeFrom: t.from, typeTo: t.to};
      list.push(s);
      text = applyStage(text, s);
      return s;
    };
    return {add, replace, list, text: () => text};
  };
  const MAX_CPS = 26; // FORMAT-CODEALONG.md §3: never faster than ~25 characters a second (pastes excepted)
  const checkSpeed = (stages: Stage[]) => {
    for (const s of stages) {
      const n = s.ins.replace(/\n */g, '\n').length;
      if (s.typeTo - s.typeFrom <= 1) continue; // a paste (⌘V)
      if (n > 2 && (n / Math.max(1, s.typeTo - s.typeFrom)) * 30 > MAX_CPS) throw new Error(`V02CA: typing "${s.ins.slice(0, 24)}…" is faster than ${MAX_CPS} chars/s; give the beat more words`);
    }
  };
  const E = (id: string, b: number) => beatEnd(id, b) - 4;
  const app = builder(APP_S0);

  // ---- Part 1: votes state in TaskCard (s1)
  app.add("  console.log('TaskCard rendered:', title)", '\n  const [votes, setVotes] = useState(0)', mid('A3', 1, 0.2), E('A3', 1));
  app.replace('<li>', '(\n    <li>\n      ', mid('A4', 0, 0.5), mid('A4', 0, 0.58), mid('A4', 0, 0.62), E('A4', 0));
  app.replace('</li>', '\n      <button onClick={() => setVotes(votes + 1)}>', mid('A4', 1, 0.2), mid('A4', 1, 0.28), mid('A4', 1, 0.32), E('A4', 1));
  app.add('<button onClick={() => setVotes(votes + 1)}>', '\n        Votes: {votes}\n      </button>\n    </li>\n  )', mid('A4', 2, 0.1), E('A4', 2));
  const save1 = mid('A5', 0, 0.1);
  checkStages(APP_S0, app.list, APP_S1, 'App.tsx (s1)');

  // ---- Part 2: a Reset button in Board (s2)
  const s2First = app.list.length;
  app.add('        Likes: {likes}\n      </button>', '\n      <button onClick={() => setLikes(0)}>Reset</button>', mid('B1', 2, 0.12), E('B1', 2));
  const save2 = mid('B2', 1, 0.1);
  checkStages(APP_S0, app.list, APP_S2, 'App.tsx (s2)');

  // ---- Part 3: Panel, with the list passed in as children (s3)
  const s3First = app.list.length;
  app.add('    </main>\n  )\n}\n', '\nfunction Panel({ children }\n', mid('C2', 0, 0.35), E('C2', 0));
  app.add('function Panel({ children }', ': { children: ReactNode }) {', mid('C2', 2, 0.08), mid('C2', 2, 0.6));
  app.add(': { children: ReactNode }) {', "\n  console.log('Panel rendered')", mid('C3', 0, 0.15), E('C3', 0));
  app.add("  console.log('Panel rendered')", '\n  return (\n    <section>\n      {children}\n    </section>\n  )\n}', mid('C3', 1, 0.05), mid('C3', 1, 0.75));
  const LIKES_LINE = '  const [likes, setLikes] = useState(0)\n';
  const BUTTONS = '      <button onClick={() => setLikes(likes + 1)}>\n        Likes: {likes}\n      </button>\n      <button onClick={() => setLikes(0)}>Reset</button>\n';
  const cut1 = mid('C4', 0, 0.85);
  app.replace(LIKES_LINE, '', mid('C4', 0, 0.45), mid('C4', 0, 0.6), cut1);
  const paste1 = mid('C4', 1, 0.75);
  app.add("  console.log('Panel rendered')\n", LIKES_LINE, paste1, paste1 + 1, {paste: true});
  const cut2 = mid('C4', 2, 0.42);
  app.replace(BUTTONS, '', mid('C4', 2, 0.18), mid('C4', 2, 0.34), cut2);
  const paste2 = mid('C4', 2, 0.85);
  app.add('      {children}', BUTTONS, paste2, paste2 + 1, {before: true, paste: true});
  app.replace('<TaskList />', '<Panel>\n        <TaskList />\n      </Panel>', mid('C5', 0, 0.3), mid('C5', 0, 0.36), mid('C5', 0, 0.4), E('C5', 0));
  app.add('import { useState', ', type ReactNode', mid('C5', 1, 0.42), mid('C5', 1, 0.7));
  const save3 = mid('C5', 2, 0.5);
  const APP_STAGES = checkStages(APP_S0, app.list, APP_S3, 'App.tsx (s3)');
  checkSpeed(APP_STAGES);

  const appView = (f: number) => stagesAt(APP_S0, APP_STAGES, f);
  const lineIn = (text: string, needle: string, nth = 0) => {
    let i = -1;
    for (let k = 0; k <= nth; k++) i = text.indexOf(needle, i + 1);
    if (i < 0) throw new Error(`V02CA: "${needle}" not in App.tsx at that moment`);
    return text.slice(0, i).split('\n').length; // 1-based
  };
  /** The line (1-based) holding `needle` in App.tsx as it is at frame f. */
  const L = (f: number, needle: string, nth = 0) => lineIn(appView(f).text, needle, nth);
  const one = (f: number, needle: string): [number, number] => [L(f, needle), L(f, needle)];
  const range = (f: number, a: string, b: string): [number, number] => [L(f, a), L(f, b)];

  // ---------- scrolling: keep the line being typed in view (split editor shows ~17 rows), plus chosen views
  const ROWS = 17;
  const SCROLL_STAGES: [number, number][] = (() => {
    const keys: [number, number][] = [];
    let top = 6;
    let text = APP_S0;
    for (const s of APP_STAGES) {
      const line = text.slice(0, s.at).split('\n').length - 1; // 0-based line where the edit starts
      const endLine = line + s.ins.split('\n').length - 1;
      const from = s.selectFrom ?? s.typeFrom;
      if (line < top + 1 || endLine > top + ROWS - 3) {
        top = Math.max(0, Math.min(line - 3, endLine - ROWS + 4));
        keys.push([from - 10, top]);
      }
      text = applyStage(text, s);
    }
    return keys;
  })();
  /** A chosen view: line `needle` about 5 rows from the top, from frame f. */
  const view = (f: number, needle: string, nth = 0): [number, number] => [f - 8, Math.max(0, L(f, needle, nth) - 6)];
  const SCROLL_ALL: [number, number][] = ([
    [0, 6],
    ...SCROLL_STAGES,
    view(at('A2', 1), 'function Board'),
    view(at('A2', 2), 'function TaskList'),
    view(at('A3', 0), 'function TaskCard'),
    view(at('A6B', 1), 'function Board'),
    view(at('A7', 3), 'function Board'),
    view(mid('A7', 3, 0.6), 'function TaskList'),
    view(at('A8', 1), 'function TaskCard'),
    view(at('A8', 3), 'function TaskList'),
    view(at('B1', 1), 'function Board'),
    view(at('B5', 1), 'function Board'),
    view(at('C1', 1), 'function Board'),
    view(at('C4', 3), 'function Panel'),
    view(at('C6', 2), 'function Panel'),
    view(at('C7', 2), 'function Board'),
    view(at('C7B', 2), 'function Panel'),
    view(at('C8', 3), 'function Board'),
    view(at('Z1', 1), 'function Panel'),
    view(at('Z1', 2), 'function Board'),
  ] as [number, number][]).sort((a, b) => a[0] - b[0]);

  const CODE_FOCUS: Span<[number, number]>[] = [
    {from: at('A2', 1), to: at('A2', 2), v: range(at('A2', 1), 'const [likes', '      </button>')},
    {from: at('A2', 2), to: at('A2', 3), v: range(at('A2', 2), '<TaskCard title="Write', '<TaskCard title="Record')},
    {from: at('A3', 2), to: at('A4', 0), v: one(at('A3', 2), 'const [votes')},
    {from: at('A6B', 0), to: at('A6B', 1), v: one(at('A6B', 0), 'const [votes')},
    {from: at('A6B', 1), to: at('A7', 0), v: one(at('A6B', 1), 'function Board')},
    {from: at('A7', 3), to: mid('A7', 3, 0.6), v: one(at('A7', 3), '<TaskList />')},
    {from: mid('A7', 3, 0.6), to: at('A8', 0), v: range(at('A7', 3), '<TaskCard title="Write', '<TaskCard title="Record')},
    {from: at('A8', 1), to: at('A8', 2), v: one(at('A8', 1), 'function TaskCard')},
    {from: at('A8', 3), to: mid('A8', 3, 0.5), v: range(at('A8', 3), '<TaskCard title="Write', '<TaskCard title="Record')}, // E01 G8 r1 S2: not held through the memo / Compiler line
    {from: at('B1', 1), to: at('B1', 2), v: range(at('B1', 1), '<button onClick={() => setLikes(likes', '      </button>')},
    {from: at('B4', 2), to: at('B4', 3), v: one(at('B4', 2), 'setLikes(0)')},
    {from: at('B5', 1), to: mid('B5', 2, 0.6), v: one(at('B5', 1), 'function Board')},
    {from: mid('B5', 2, 0.6), to: at('B5B', 0), v: one(at('B5', 1), 'setLikes(0)')},
    {from: at('B5B', 1), to: at('C1', 0), v: one(at('B5B', 1), 'setLikes(0)')},
    {from: at('C1', 1), to: at('C1', 2), v: one(at('C1', 1), '<TaskList />')},
    {from: at('C1', 2), to: mid('C1', 2, 0.45), v: one(at('C1', 2), 'const [likes')},
    {from: mid('C1', 2, 0.45), to: at('C2', 0), v: range(at('C1', 2), '<button onClick={() => setLikes(likes', 'setLikes(0)')},
    {from: at('C2', 1), to: at('C2', 2), v: one(at('C2', 1), 'function Panel')},
    {from: mid('C3', 1, 0.8), to: at('C4', 0), v: one(mid('C3', 1, 0.8), '{children}')},
    {from: at('C4', 3), to: at('C5', 0), v: range(at('C4', 3), 'const [likes', 'setLikes(0)')},
    {from: at('C6', 2), to: at('C7', 0), v: one(at('C6', 2), '{children}')},
    {from: at('C7', 2), to: at('C7B', 1), v: one(at('C7', 2), '<TaskList />')},
    {from: at('C7B', 1), to: at('C7B', 2), v: one(at('C7B', 1), 'function Board')},
    {from: at('C7B', 2), to: at('C8', 0), v: one(at('C7B', 2), '{children}')},
    {from: at('C8', 3), to: at('Z1', 0), v: range(at('C8', 3), '<Panel>', '</Panel>')},
    {from: at('Z1', 1), to: at('Z1', 2), v: one(at('Z1', 1), 'setLikes(0)')},
    {from: at('Z1', 2), to: at('Z1', 3), v: range(at('Z1', 2), '<Panel>', '</Panel>')},
  ];

  /** Area focus inside a line: the arrow function `() =>` on the Reset line (B2 b0, "See the arrow at the start…"; E01 G8 r2 S6). */
  const colsOf = (f: number, lineNeedle: string, part: string) => {
    const line = L(f, lineNeedle);
    const from = appView(f).text.split('\n')[line - 1].indexOf(part);
    if (from < 0) throw new Error(`V02CA: "${part}" not on the line of "${lineNeedle}"`);
    return {line, from, to: from + part.length};
  };
  const CODE_AREA: Span<{line: number; from: number; to: number}>[] = [
    {from: at('B2', 0), to: at('B2', 1), v: colsOf(at('B2', 0), 'setLikes(0)', '() =>')},
  ];

  // ---------- tab: the unsaved dot from the first keystroke of an edit until its save
  const firstFrom = (s: Stage) => s.selectFrom ?? s.typeFrom;
  const DIRTY: [number, number][] = [
    [firstFrom(APP_STAGES[0]), save1],
    [firstFrom(APP_STAGES[s2First]), save2],
    [firstFrom(APP_STAGES[s3First]), save3],
  ];
  const isDirty = (f: number) => DIRTY.some(([a, b]) => f >= a && f < b);
  // no editor caret while we work in the browser (clicks, the console); it comes back when editing resumes
  const caretHidden = (f: number) => f < firstFrom(APP_STAGES[0]) || (f >= save1 && f < firstFrom(APP_STAGES[s2First])) || (f >= save2 && f < firstFrom(APP_STAGES[s3First])) || f >= save3;

  // =====================================================================================================================
  // Browser: real screenshots, cropped to the content column; the DevTools console docked under the page all along
  // =====================================================================================================================
  const VIEW_PAGE: Rect = V02CA_VIEW_PAGE; // body text ≈ 27 px on screen; a free band under the list
  const SHOT = (n: string) => `lessons/V02CA/${n}.png`;

  const reload = mid('A2', 3, 0.45);
  const clear0 = mid('A2', 4, 0.75);
  const clear1 = mid('A5', 1, 0.55);
  const vote1 = mid('A6', 0, 0.6);
  const clear2 = mid('A7', 0, 0.5);
  const like1 = mid('A7', 0, 0.78);
  const clear3 = mid('B2', 3, 0.3);
  const reset1 = mid('B2', 3, 0.8);
  const clear4 = mid('B3', 0, 0.2);
  const reset2 = mid('B4', 0, 0.6);
  const clear5 = mid('B4', 4, 0.35);
  const reset3 = mid('B4', 4, 0.85);
  const clear6 = mid('C6', 1, 0.85);
  const like2 = mid('C7', 0, 0.6);
  const clear7 = mid('C8', 1, 0.45);
  const vote2 = mid('C8', 1, 0.85);

  const SHOTS: [number, string][] = [
    [0, SHOT('v2-ep1-end')],
    [reload + 6, SHOT('v2-s0-load')],
    [save1 + 15, SHOT('v2-s1-saved')],
    [vote1 + 5, SHOT('v2-s1-vote')],
    [like1 + 5, SHOT('v2-s1-like')],
    [save2 + 15, SHOT('v2-s2-saved')],
    [reset1 + 5, SHOT('v2-s2-reset1')],
    [reset2 + 5, SHOT('v2-s2-reset2')],
    [reset3 + 5, SHOT('v2-s2-reset3')],
    [save3 + 15, SHOT('v2-s3-saved')],
    [like2 + 5, SHOT('v2-s3-like')],
    [vote2 + 5, SHOT('v2-s3-vote')],
  ];
  const shotState = (f: number) => {
    let i = 0;
    for (let k = 0; k < SHOTS.length; k++) if (f >= SHOTS[k][0]) i = k;
    const [t, src] = SHOTS[i];
    return {shot: src, swapAt: i > 0 ? t : undefined, prevShot: i > 0 ? SHOTS[i - 1][1] : null};
  };

  // ---------- the console: rows from the REAL captured messages (Chrome grouping), newest rows kept in view
  const CONSOLE_H = 432;
  const CLEARED: ConsoleRow = {text: 'Console was cleared', count: 1, cleared: true};
  const G = (k: string) => groupConsole(CONSOLE[k]);
  // Episode 1's last console (V01CA: cleared, then one click on Likes)
  const EP1_END = [CLEARED, ...G('v2-ep1-end')];
  const CONSOLE_STATES: [number, ConsoleRow[]][] = [
    [0, EP1_END],
    [reload + 4, G('v2-s0-load')], // a reload starts a fresh console (Chrome's default: Preserve log off)
    [clear0, [CLEARED]],
    [save1 + 12, [CLEARED, ...G('v2-s1-saved')]],
    [clear1, [CLEARED]],
    [vote1 + 4, [CLEARED, ...G('v2-s1-vote')]],
    [clear2, [CLEARED]],
    [like1 + 4, [CLEARED, ...G('v2-s1-like')]],
    [save2 + 12, [CLEARED, ...G('v2-s1-like'), ...G('v2-s2-saved')]],
    [clear3, [CLEARED]],
    [reset1 + 4, [CLEARED, ...G('v2-s2-reset1')]],
    [clear4, [CLEARED]],
    [reset2 + 4, [CLEARED, ...G('v2-s2-reset2')]],
    [clear5, [CLEARED]],
    [reset3 + 4, [CLEARED, ...G('v2-s2-reset3')]], // nothing logged
    [save3 + 12, [CLEARED, ...G('v2-s3-saved')]],
    [clear6, [CLEARED]],
    [like2 + 4, [CLEARED, ...G('v2-s3-like')]],
    [clear7, [CLEARED]],
    [vote2 + 4, [CLEARED, ...G('v2-s3-vote')]],
  ];
  const consoleRows = (f: number): ConsoleRow[] => {
    let v = CONSOLE_STATES[0][1];
    for (const [t, rows] of CONSOLE_STATES) if (f >= t) v = rows;
    return v;
  };
  const rowsH = (r: ConsoleRow) => (r.info ? CONSOLE_ROW_H + 30 : CONSOLE_ROW_H);
  /** Like Chrome, the console stays scrolled to the newest message: keep the last rows that fit. */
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
  // focus indices are for the FULL list of the moment (0 = "Console was cleared")
  const CONSOLE_FOCUS: Span<{rows?: [number, number]; badge?: number}>[] = [
    {from: at('A2', 0), to: at('A2', 1), v: {rows: [1, 5]}},
    {from: at('A6', 1), to: at('A6', 2), v: {rows: [1, 1]}},
    {from: at('A7', 1), to: at('A7', 2), v: {rows: [1, 5]}},
    {from: at('B2', 4), to: at('B3', 0), v: {rows: [1, 5]}},
    {from: at('B4', 1), to: mid('B4', 1, 0.55), v: {rows: [1, 1]}},
    {from: at('B4', 3), to: at('B4', 4), v: {rows: [1, 1]}},
    {from: at('B5', 0), to: at('B5', 1), v: {rows: [0, 0]}},
    {from: at('B5B', 0), to: at('B5B', 1), v: {rows: [0, 0]}},
    {from: at('C6', 1), to: clear6, v: {rows: [1, 6]}},
    {from: at('C7', 1), to: at('C7', 2), v: {rows: [1, 1]}},
    {from: at('C8', 2), to: at('C8', 3), v: {rows: [1, 1]}},
  ];

  // page rects (screenshot pixels, from captures/v2-browser.json)
  const B_LIKES_S1: Rect = {x: 609, y: 94, w: 62, h: 21};
  const B_LIKES: Rect = {x: 584, y: 94, w: 62, h: 21}; // from s2 on (Likes + Reset)
  const B_RESET: Rect = {x: 646, y: 94, w: 51, h: 21};
  const B_VOTES: Rect[] = [{x: 764, y: 138, w: 64, h: 21}, {x: 768, y: 164, w: 64, h: 21}, {x: 776, y: 190, w: 64, h: 21}];
  const LIST: Rect = {x: 478, y: 136, w: 364, h: 76};
  const PAGE: Rect = {x: 470, y: 14, w: 400, h: 202};
  const VOTES_ALL: Rect = {x: 764, y: 138, w: 76, h: 73};
  const VOTES_23: Rect = {x: 768, y: 164, w: 72, h: 47};
  const BROWSER_FOCUS: Span<Rect>[] = [
    {from: save1 + 24, to: at('A5', 1), v: VOTES_ALL},
    {from: at('A6', 2), to: at('A6B', 0), v: VOTES_23},
    {from: at('A7', 2), to: at('A7', 3), v: B_VOTES[0]},
    {from: at('A8', 0), to: at('A8', 1), v: LIST},
    {from: at('A8', 2), to: at('A8', 3), v: B_LIKES_S1},
    {from: save2 + 24, to: at('B2', 2), v: B_RESET},
    {from: at('B2', 2), to: mid('B2', 2, 0.55), v: VOTES_ALL},
    {from: mid('B2', 2, 0.55), to: at('B2', 3), v: B_LIKES},
    {from: mid('B3', 0, 0.4), to: at('B3', 1), v: B_LIKES},
    {from: mid('B4', 1, 0.55), to: at('B4', 2), v: PAGE},
    {from: save3 + 24, to: at('C6', 1), v: PAGE},
    {from: at('C8', 0), to: at('C8', 1), v: LIST},
    {from: at('Z1', 0), to: at('Z1', 1), v: B_VOTES[1]},
  ];

  const inBrowser = (x: number, y: number) => {
    const p = shotToWindow(BR_SPLIT.w, BR_SPLIT.h, VIEW_PAGE, x, y, CONSOLE_H, true);
    return {x: BR_SPLIT.x + p.x, y: BR_SPLIT.y + p.y};
  };

  // =====================================================================================================================
  // The mouse pointer: every click the voice asks for; it waits beside a button (never over text) on predict holds
  // =====================================================================================================================
  const centre = (r: Rect) => inBrowser(r.x + r.w / 2, r.y + r.h / 2);
  const nudge = (p: {x: number; y: number}) => ({x: p.x + 4, y: p.y + 6});
  const REST = inBrowser(872, 116); // blank page area right of the buttons row, above the list
  const NEAR_VOTES = inBrowser(866, 150); // right of the first Votes button
  const NEAR_RESET = inBrowser(730, 104); // right of the Reset button
  const NEAR_LIKES = inBrowser(730, 104);
  const clearBtn = {x: BR_SPLIT.x + 30, y: BR_SPLIT.y + BR_SPLIT.h - CONSOLE_H + CONSOLE_TABS_H + CONSOLE_BAR_H / 2};
  const click = (from: number, at_: number, p: {x: number; y: number}): PointerMove => ({at: from, ...nudge(p), dur: Math.max(6, at_ - from), click: true});
  const POINTER: PointerMove[] = [
    // the opening: the pointer drifts while the first sentences are said (never a still screen for long)
    {at: 4, x: 1700, y: 930, dur: 1},
    {at: at('A1', 0) + 10, x: 900, y: 860, dur: 150},
    {at: mid('A1', 0, 0.6), x: 760, y: 640, dur: 110},
    {at: at('A1', 1) + 4, x: 980, y: 760, dur: 90},
    {at: at('A2', 1), x: 980, y: 760, dur: 1, hide: true},
    // A2: clear after the reload
    {at: at('A2', 4), x: 1700, y: 700, dur: 1},
    click(at('A2', 4) + 2, clear0, clearBtn),
    {at: clear0 + 4, x: REST.x, y: REST.y, dur: 18},
    {at: clear0 + 50, x: REST.x, y: REST.y, dur: 1, hide: true},
    // A5: clear, then wait beside the first Votes button
    {at: at('A5', 1), x: 1700, y: 700, dur: 1},
    click(at('A5', 1) + 2, clear1, clearBtn),
    {at: clear1 + 14, x: NEAR_VOTES.x, y: NEAR_VOTES.y, dur: 40},
    // A6: click Votes on the first card
    click(at('A6', 0), vote1, centre(B_VOTES[0])),
    {at: vote1 + 4, x: REST.x, y: REST.y, dur: 18},
    {at: vote1 + 60, x: REST.x, y: REST.y, dur: 1, hide: true},
    // A7: clear, click Likes
    {at: at('A7', 0), x: 1700, y: 700, dur: 1},
    click(at('A7', 0) + 2, clear2, clearBtn),
    click(clear2 + 4, like1, centre(B_LIKES_S1)),
    {at: like1 + 4, x: REST.x, y: REST.y, dur: 18},
    {at: like1 + 60, x: REST.x, y: REST.y, dur: 1, hide: true},
    // B2: clear, click Reset (1 -> 0)
    {at: at('B2', 3), x: 1700, y: 700, dur: 1},
    click(at('B2', 3) + 2, clear3, clearBtn),
    click(clear3 + 4, reset1, centre(B_RESET)),
    {at: reset1 + 4, x: REST.x, y: REST.y, dur: 18},
    // B3: clear, then wait beside Reset
    click(at('B3', 0), clear4, clearBtn),
    {at: clear4 + 14, x: NEAR_RESET.x, y: NEAR_RESET.y, dur: 40},
    // B4: Reset (0 -> 0), then clear + Reset again
    click(at('B4', 0), reset2, centre(B_RESET)),
    {at: reset2 + 4, x: REST.x, y: REST.y, dur: 18},
    {at: reset2 + 30, x: REST.x, y: REST.y, dur: 1, hide: true},
    {at: at('B4', 4), x: 1700, y: 700, dur: 1},
    click(at('B4', 4) + 2, clear5, clearBtn),
    click(clear5 + 4, reset3, centre(B_RESET)),
    {at: reset3 + 4, x: REST.x, y: REST.y, dur: 18},
    {at: reset3 + 70, x: REST.x, y: REST.y, dur: 1, hide: true},
    // C6: clear after the save, then wait beside Likes
    {at: at('C6', 1), x: 1700, y: 700, dur: 1},
    click(mid('C6', 1, 0.6), clear6, clearBtn),
    {at: clear6 + 14, x: NEAR_LIKES.x, y: NEAR_LIKES.y, dur: 40},
    // C7: click Likes
    click(at('C7', 0), like2, centre(B_LIKES)),
    {at: like2 + 4, x: REST.x, y: REST.y, dur: 18},
    {at: like2 + 60, x: REST.x, y: REST.y, dur: 1, hide: true},
    // C8: clear, click Votes on the second card
    {at: at('C8', 1), x: 1700, y: 700, dur: 1},
    click(at('C8', 1) + 2, clear7, clearBtn),
    click(clear7 + 4, vote2, centre(B_VOTES[1])),
    {at: vote2 + 4, x: REST.x, y: REST.y, dur: 18},
    {at: vote2 + 60, x: REST.x, y: REST.y, dur: 1, hide: true},
  ];

  // =====================================================================================================================
  // The one label (developer audience: part names only, no shortcut labels)
  // =====================================================================================================================
  const LABELS: Span<string>[] = [
    {from: at('A1', 1), to: at('A2', 0), v: 'Part 1 · A card with its own state'},
    {from: at('B1', 0), to: at('B1', 1), v: 'Part 2 · Setting the same value'},
    {from: at('C1', 0), to: at('C1', 1), v: 'Part 3 · Content passed as children'},
  ];
  const labelAt = (f: number, keep?: (text: string) => boolean) => {
    const s = LABELS.find((x) => f >= x.from && f < x.to && (!keep || keep(x.v)));
    if (!s) return null;
    return {text: s.v, opacity: Math.min(fade(f, s.from, 8), 1 - fade(f, s.to - 8, 8))};
  };

  const render = (f: number, keepLabel?: (text: string) => boolean, audio = true, startView?: Rect, windowTitle?: string, startShot?: string) => {
    const Lt = layoutAt(MODES, f);
    const lab = labelAt(f, keepLabel);
    const v = appView(f);
    const s0 = shotState(f);
    const first = SHOTS[0][1];
    const bs = startShot ? {...s0, shot: s0.shot === first ? startShot : s0.shot, prevShot: s0.prevShot === first ? startShot : s0.prevShot} : s0;
    const cf = active(CONSOLE_FOCUS, f);
    const all = consoleRows(f);
    const rows = visibleRows(all);
    const shift = all.length - rows.length; // focus indices are for the full list
    return (
      <Desk>
        {audio && !timing.provisional && <Audio src={staticFile('lessons/V02CA/voice.wav')} />}
        <Place s={Lt.editor}>
          {(w, h) => (
            <EditorWindow
              w={w}
              h={h}
              f={f}
              project="tasklane"
              title={windowTitle}
              tree={null}
              sidebar={Lt.sidebar}
              tabs={[{path: 'src/App.tsx', name: 'App.tsx', dirty: isDirty(f)}]}
              activeTab="src/App.tsx"
              text={v.text}
              lang="tsx"
              scrollTop={glide(SCROLL_ALL, f)}
              focus={active(CODE_FOCUS, f)}
              focusCols={active(CODE_AREA, f)}
              cursor={!caretHidden(f) ? v.cursor : null}
              selection={v.selection}
              typing={v.typing}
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
              tabTitle="tasklane"
              url="localhost:5173"
              shot={bs.shot}
              prevShot={bs.prevShot}
              swapAt={bs.swapAt}
              view={startView && f < reload + 6 ? startView : VIEW_PAGE}
              top
              focus={active(BROWSER_FOCUS, f) ?? null}
              consoleH={CONSOLE_H}
              consolePanel={
                <ConsolePanel
                  w={w}
                  h={CONSOLE_H}
                  rows={rows}
                  focusRows={cf?.rows ? [cf.rows[0] - shift, cf.rows[1] - shift] : undefined}
                  badgeFocus={cf?.badge !== undefined ? cf.badge - shift : undefined}
                />
              }
            />
          )}
        </Place>
        <Pointer moves={POINTER} f={f} />
        {lab ? <Label text={lab.text} opacity={lab.opacity} /> : null}
      </Desk>
    );
  };
  return render;
};

// One build per timing object (E01 passes module-level timings, so this stays small).
const cache = new Map<Timing, ReturnType<typeof build>>();
const built = (t: Timing) => {
  let r = cache.get(t);
  if (!r) {
    r = build(t);
    cache.set(t, r);
  }
  return r;
};
/**
 * Props are all OPTIONAL; with none, the composition renders exactly as before (own timing.json, own voice).
 * timing: E01's slice for this chapter (lessons/E01): scene ids mapped back, shifted to start at 0. No own voice then.
 * keepLabel: which of this lesson's labels to show (E01 shows chapter titles itself and drops the "Part" labels).
 * startView: the browser crop used until the A2 reload (E01: chapter 1's crop, so the join doesn't jump).
 * windowTitle: the editor's title bar (E01: "tasklane", as in chapters 1 and 3).
 * startShot: the page shown until the A2 reload instead of Episode 1's last capture (E01: chapter 1 now ends after its
 * commit-depth scenes, on lessons/E01/e1c-flash-click, Likes: 5; its console is the same five rows of one Likes click).
 */
export type V02CAProps = {timing?: Timing; keepLabel?: (text: string) => boolean; startView?: Rect; windowTitle?: string; startShot?: string};
export const V02CA: React.FC<V02CAProps> = ({timing, keepLabel, startView, windowTitle, startShot}) => {
  const f = useCurrentFrame();
  return built(timing ?? DEFAULT_TIMING)(f, keepLabel, !timing, startView, windowTitle, startShot);
};
