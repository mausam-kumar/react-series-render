/**
 * V03CA · Episode 3, code-along: "Render must be pure: Strict Mode and debugging renders" (~10.3 min).
 * Script: lessons/V03CA/script.json (source: script_src.py). Format rules: production/FORMAT-CODEALONG.md. Kit: ../../codealong.
 *
 * Timing: ./timing.json, the shape build_lesson_audio.py writes. Until the voice exists it is an ESTIMATE
 * (word counts at 155 wpm + marked holds, written by script_src.py); the builder overwrites it and everything below
 * follows, because every screen action is placed on a beat: at(scene, beat) or mid(scene, beat, fraction).
 *
 * Facts: the browser shows real screenshots (lessons/V03CA/captures/v3-*.png, Chrome 158, React 19.3.1, vite 8.4.4) and
 * the console panel is drawn from the real console messages of the same run (CONSOLE in files.gen.ts); the terminal panel
 * shows the real `npm run lint` output (LINT_IMPURE / LINT_FIXED, Oxlint 1.98.0); the code is the real step files
 * (files.gen.ts, from lessons/V03CA/steps via make_steps.py). Every staged edit is checked to end on its step file.
 * Saving main.tsx reloads the page (captured: Page.frameNavigated), so the console starts fresh after those saves.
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
  K,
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
  TermStep,
  TLine,
  TreeItem,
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
import {APP_S0, APP_S2, APP_S4, CONSOLE, LINT_FIXED, LINT_IMPURE, MAIN_OFF, MAIN_TEMPLATE, RECTS} from './files.gen';

export type Timing = {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
const DEFAULT_TIMING = timingJson as unknown as Timing;
/** join (E01 only): the screen the episode's previous chapter ended on. The console is then open from the start, and
 *  A2B reloads the page (blank, then v3-s0-start) instead of opening the console. */
type BuildOpt = {join?: {shot: string; rows: ConsoleRow[]; view: Rect}};
export const V03CA_TOTAL = DEFAULT_TIMING.total;

// Everything below depends on the timing, so it is built per timing (E01 passes its own; the default is ./timing.json).
const build = (timing: Timing, opt: BuildOpt = {}) => {
  const {at, mid, beatEnd} = makeClock(timing);
  const E = (id: string, b: number) => beatEnd(id, b) - 4;

  // ---------- layout: one mode at a time, changed only on a beat (each change has a spoken reason in the script)
  const panelOpen1 = mid('D1', 2, 0.55); // "open a second one with control, shift, and backtick"
  const panelHide1 = mid('E1', 0, 0.8); // "Hide the terminal panel with control and backtick"
  const panelOpen2 = mid('E4', 0, 0.12); // "Open the terminal panel again"
  const panelHide2 = mid('E4', 1, 0.82); // "Hide the panel again"
  const MODES: [number, Mode][] = [
    [0, 'split'],
    [panelOpen1, 'editor+term'],
    [panelHide1, 'split'],
    [panelOpen2, 'editor+term'],
    [panelHide2, 'split'],
  ];
  const ED_SPLIT = rectOf('split', 'editor');
  const ED_FULL = rectOf('editor', 'editor');
  const BR_SPLIT = rectOf('split', 'browser');
  // D1 b3: the viewer drags the panel's top edge up (VS Code keeps that size when the panel opens again)
  const PANEL_BIG = 864; // the whole editor area (the breadcrumb hides, as in a maximised VS Code panel)
  const dragFrom = mid('D1', 3, 0.3);
  const dragTo = mid('D1', 3, 0.75);
  const panelScale = (f: number) => 1 + (PANEL_BIG / 680 - 1) * prog(f, dragFrom, dragTo);

  // =====================================================================================================================
  // Files: App.tsx (Episode 2's final file) and main.tsx (the template's), each edited by typed stages that end on real steps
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
    /** Select `old` (the sweep), delete it, then type `ins` in its place ('' = just delete). */
    const replace = (old: string, ins: string, selectFrom: number, selectTo: number, deleteAt: number, latest?: number) => {
      const pos = insertAt(text, old, '', {before: true});
      const t = typeSpan(deleteAt + 4, ins.replace(/\n */g, '\n').length, latest ?? deleteAt + 4);
      const s: Stage = {at: pos, del: old.length, ins, selectFrom, selectTo, deleteAt, typeFrom: ins ? t.from : deleteAt, typeTo: ins ? t.to : deleteAt + 1};
      list.push(s);
      text = applyStage(text, s);
      return s;
    };
    /** A new line typed at the start of an existing line: Enter first (the old line moves down), then the text. */
    const addLine = (pos: number, line: string, typeFrom: number, latest: number) => {
      const nl = line.match(/\n+$/)![0];
      add(pos, nl, typeFrom, typeFrom + 1);
      return add(pos, line.slice(0, -nl.length), typeFrom + 3, latest);
    };
    const after = (anchor: string) => insertAt(text, anchor, '');
    const before = (anchor: string) => insertAt(text, anchor, '', {before: true});
    return {add, addLine, replace, after, before, list, text: () => text};
  };
  const MAX_CPS = 26; // FORMAT-CODEALONG.md §3: never faster than ~25 characters a second
  const checkSpeed = (stages: Stage[]) => {
    for (const s of stages) {
      const n = s.ins.replace(/\n */g, '\n').length;
      if (n > 2 && (n / Math.max(1, s.typeTo - s.typeFrom)) * 30 > MAX_CPS) throw new Error(`V03CA: typing "${s.ins.slice(0, 24)}…" is faster than ${MAX_CPS} chars/s; give the beat more words`);
    }
  };

  // ---- main.tsx: Strict Mode off (A6), back on (C2)
  const main = builder(MAIN_TEMPLATE);
  main.replace('  <StrictMode>\n', '', mid('A6', 0, 0.3), mid('A6', 0, 0.42), mid('A6', 0, 0.48));
  main.replace('  </StrictMode>,\n', '', mid('A6', 0, 0.72), mid('A6', 0, 0.84), mid('A6', 0, 0.9));
  main.replace("import { StrictMode } from 'react'\n", '', mid('A6', 1, 0.62), mid('A6', 1, 0.78), mid('A6', 1, 0.86));
  const saveMainOff = mid('A6', 2, 0.08);
  checkStages(MAIN_TEMPLATE, main.list, MAIN_OFF, 'main.tsx (s1)');
  const mainOnFirst = main.list.length;
  main.addLine(0, "import { StrictMode } from 'react'\n", mid('C2', 0, 0.42), E('C2', 0));
  main.addLine(main.before('    <App />'), '  <StrictMode>\n', mid('C2', 1, 0.12), mid('C2', 1, 0.5));
  main.addLine(main.after('    <App />\n'), '  </StrictMode>,\n', mid('C2', 1, 0.58), E('C2', 1));
  const saveMainOn = mid('C2', 2, 0.06);
  const MAIN_STAGES = checkStages(MAIN_TEMPLATE, main.list, MAIN_TEMPLATE, 'main.tsx (s3)');

  // ---- App.tsx: the mistake (B1–B2), the fix (E1–E2)
  const app = builder(APP_S0);
  app.addLine(app.before('function TaskCard'), 'let cardNumber = 0\n\n', mid('B1', 2, 0.12), mid('B1', 2, 0.55));
  app.add(app.after("  console.log('TaskCard rendered:', title)"), '\n  cardNumber = cardNumber + 1', mid('B2', 1, 0.45), E('B2', 1));
  app.add(app.before('{title} <input'), '#{cardNumber} ', mid('B2', 2, 0.35), mid('B2', 2, 0.6));
  const saveImpure = mid('B3', 0, 0.1);
  checkStages(APP_S0, app.list, APP_S2, 'App.tsx (s2)');
  const fixFirst = app.list.length;
  app.replace('let cardNumber = 0\n\n', '', mid('E1', 2, 0.1), mid('E1', 2, 0.25), mid('E1', 2, 0.32));
  app.replace('  cardNumber = cardNumber + 1\n', '', mid('E1', 2, 0.6), mid('E1', 2, 0.75), mid('E1', 2, 0.82));
  app.add(app.before(' title="Write the plan"'), ' number={1}', mid('E2', 0, 0.12), mid('E2', 0, 0.3));
  app.add(app.before(' title="Build the demo"'), ' number={2}', mid('E2', 0, 0.36), mid('E2', 0, 0.52));
  app.add(app.before(' title="Record the video"'), ' number={3}', mid('E2', 0, 0.56), mid('E2', 0, 0.72));
  app.add(app.after('function TaskCard({ '), 'number, ', mid('E2', 1, 0.45), E('E2', 1));
  app.replace('{ title: string }', '{\n  number: number\n  title: string\n}', mid('E2', 2, 0.1), mid('E2', 2, 0.25), mid('E2', 2, 0.3), E('E2', 2));
  app.replace('#{cardNumber}', '#{number}', mid('E2', 3, 0.15), mid('E2', 3, 0.3), mid('E2', 3, 0.36), mid('E2', 3, 0.55));
  const saveFix = mid('E3', 0, 0.1);
  const APP_STAGES = checkStages(APP_S0, app.list, APP_S4, 'App.tsx (s4)');
  checkSpeed(APP_STAGES);
  checkSpeed(MAIN_STAGES);

  type FileKey = 'app' | 'main';
  const view = (k: FileKey, f: number) => (k === 'app' ? stagesAt(APP_S0, APP_STAGES, f) : stagesAt(MAIN_TEMPLATE, MAIN_STAGES, f));
  const lineIn = (text: string, needle: string) => {
    const i = text.indexOf(needle);
    if (i < 0) throw new Error(`V03CA: "${needle}" not in the file at that moment`);
    return text.slice(0, i).split('\n').length; // 1-based
  };
  const L = (k: FileKey, f: number, needle: string) => lineIn(view(k, f).text, needle);
  const one = (k: FileKey, f: number, needle: string): [number, number] => [L(k, f, needle), L(k, f, needle)];

  // ---------- tabs: App.tsx always open; main.tsx from A4
  const mainOpen = mid('A4', 1, 0.3);
  const tabApp1 = mid('B1', 0, 0.86);
  const tabMain2 = mid('C1', 0, 0.86);
  const tabApp3 = mid('D1', 0, 0.6);
  const ACTIVE: [number, FileKey][] = [
    [0, 'app'],
    [mainOpen, 'main'],
    [tabApp1, 'app'],
    [tabMain2, 'main'],
    [tabApp3, 'app'],
  ];
  const activeAt = (f: number) => current(ACTIVE, f, 'app' as FileKey);

  // ---------- scrolling (App.tsx; main.tsx is 10 lines): split editor shows ~17 rows
  const top = (k: FileKey, f: number, needle: string, above = 4) => Math.max(0, L(k, f, needle) - above);
  const SCROLL_APP: [number, number][] = (
    [
      [0, 0],
      // A2: "Board shows a Panel … each card has its own votes": <Panel>, function Panel, then (scrolled) the votes state
      [at('A2', 0) + 10, 3],
      [mid('A2', 0, 0.68), 36],
      [mainOpen - 1, 36],
      [tabApp1 - 1, top('app', tabApp1, 'function TaskCard', 6)],
      [mid('B2', 1, 0.3), top('app', mid('B2', 1, 0.3), 'function TaskCard', 6)],
      // D1: the TaskCard lines above the terminal panel
      [tabApp3 - 1, top('app', tabApp3, 'cardNumber = cardNumber', 5)],
      // E1: TaskList's cards and TaskCard together (lines 33-49)
      [at('E1', 1) - 6, 32],
      [mid('E2', 2, 0.05), 35],
      [mid('E3B', 1, 0.02), 38],
      [at('Z1', 0), 36],
      [at('Z1', 2), 32],
    ] as [number, number][]
  ).sort((a, b) => a[0] - b[0]);

  type CF = {file: FileKey; from: number; to: number; v: [number, number]};
  const CODE_FOCUS: CF[] = [
    {file: 'app', from: mid('A2', 0, 0.3), to: mid('A2', 0, 0.5), v: one('app', at('A2', 0), '<Panel>')},
    {file: 'app', from: mid('A2', 0, 0.5), to: mid('A2', 0, 0.68), v: one('app', at('A2', 0), 'function Panel')},
    {file: 'app', from: mid('A2', 0, 0.74), to: at('A2B', 0), v: one('app', at('A2', 0), 'const [votes')},
    {file: 'main', from: at('A5', 0), to: at('A5', 1), v: one('main', at('A5', 0), 'createRoot(')},
    {file: 'main', from: at('A5', 1), to: at('A5', 3), v: [L('main', at('A5', 1), '  <StrictMode>'), L('main', at('A5', 1), '  </StrictMode>,')]},
    {file: 'main', from: at('A6', 1), to: mid('A6', 1, 0.6), v: [1, 1]},
    {file: 'app', from: at('B1', 1), to: at('B1', 2), v: one('app', at('B1', 1), 'function TaskCard')},
    {file: 'app', from: at('B2', 0), to: at('B2', 1), v: one('app', at('B2', 0), 'let cardNumber')},
    {file: 'app', from: at('B3', 1), to: mid('B3', 1, 0.5), v: one('app', at('B3', 1), 'let cardNumber')},
    {file: 'app', from: mid('B3', 1, 0.5), to: at('B3', 2), v: one('app', at('B3', 1), 'cardNumber = cardNumber')},
    {file: 'app', from: at('B4B', 1), to: at('B5', 0), v: one('app', at('B4B', 1), 'cardNumber = cardNumber')},
    {file: 'app', from: at('B5', 1), to: at('B5', 2), v: one('app', at('B5', 1), 'function TaskCard')},
    {file: 'app', from: at('B5', 2), to: at('B5B', 0), v: one('app', at('B5', 2), 'cardNumber = cardNumber')},
    {file: 'main', from: at('C3B', 1), to: at('C3C', 0), v: [L('main', at('C3B', 1), '  <StrictMode>'), L('main', at('C3B', 1), '  </StrictMode>,')]}, // E01 G8 r1 S3: off during C3C (card outline is the focus)
    {file: 'main', from: at('C4', 0), to: at('C4', 1), v: [L('main', at('C4', 0), '  <StrictMode>'), L('main', at('C4', 0), '  </StrictMode>,')]},
    {file: 'app', from: at('E1', 1), to: at('E1', 2), v: [L('app', at('E1', 1), '<TaskCard title="Write'), L('app', at('E1', 1), '<TaskCard title="Record')]},
    {file: 'app', from: at('E3B', 0), to: at('E3B', 1), v: one('app', at('E3B', 0), '#{number} {title}')},
    {file: 'app', from: at('E3B', 1), to: at('E4', 0), v: one('app', at('E3B', 1), 'setVotes(votes + 1)')},
    {file: 'app', from: at('Z1', 0), to: at('Z1', 1), v: one('app', at('Z1', 0), 'function TaskCard')},
    {file: 'app', from: at('Z1', 2), to: at('Z1', 3), v: [L('app', at('Z1', 2), 'number={1}'), L('app', at('Z1', 2), 'number={3}')]},
  ];
  const codeFocus = (k: FileKey, f: number) => {
    let v: [number, number] | undefined;
    for (const s of CODE_FOCUS) if (s.file === k && f >= s.from && f < s.to) v = s.v;
    return v;
  };

  const DIRTY: [FileKey, number, number][] = [
    ['main', MAIN_STAGES[0].selectFrom ?? 0, saveMainOff],
    ['main', MAIN_STAGES[mainOnFirst].typeFrom, saveMainOn],
    ['app', APP_STAGES[0].typeFrom, saveImpure],
    ['app', APP_STAGES[fixFirst].selectFrom ?? 0, saveFix],
  ];
  const isDirty = (k: FileKey, f: number) => DIRTY.some(([kk, a, b]) => kk === k && f >= a && f < b);
  /** The editor's caret shows only around our own edits (never while we work in the browser). */
  const caretOn = (k: FileKey, f: number) =>
    (k === 'app' ? APP_STAGES : MAIN_STAGES).some((s) => f >= (s.selectFrom ?? s.typeFrom) - 8 && f < s.typeTo + 40);
  const TAB_FOCUS: Span<boolean>[] = [];

  // ---------- the file tree, shown for a moment with ⌘ B (A4) to open main.tsx
  const treeIn = mid('A4', 0, 0.78);
  const treeOut = mid('A4', 2, 0.45);
  const sidebarAt = (f: number) => SIDEBAR_W * (prog(f, treeIn, treeIn + 12) - prog(f, treeOut, treeOut + 12));
  const TREE: TreeItem[] = [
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
  const mainRow = {
    x: ED_SPLIT.x + 1 + 8 + 14 + 26 + 28 + 34 + 40,
    y: ED_SPLIT.y + 44 + treeRowY(rowOf(TREE, 'src/main.tsx')) + SIZE.treeRow / 2,
  };
  // tab centres (tabs: 24 px Inter, 22 px padding, a 14 px gap and an 18 px close mark): App.tsx ≈ 170 px wide
  const TAB_Y = ED_SPLIT.y + 44 + 29;
  const tabX = (k: FileKey) => ED_SPLIT.x + (k === 'app' ? 80 : 255);

  // =====================================================================================================================
  // The terminal panel: a SECOND terminal (the dev server keeps running in the first); real `npm run lint` output
  // =====================================================================================================================
  const P1 = '~/projects/tasklane $ ';
  const lintLines = (txt: string): TLine[] =>
    ['', ...txt.replace(/\n$/, '').split('\n')].map((t) => (/^\s*⚠/.test(t) ? {t, c: K.warn} : /^\s*(help|note):/.test(t) ? {t, c: K.dim} : t));
  const lint1 = typeSpan(mid('D2', 0, 0.06), 12, mid('D2', 0, 0.3));
  const lint1Enter = mid('D2', 0, 0.34);
  const lint2 = typeSpan(mid('E4', 0, 0.45), 12, mid('E4', 0, 0.8));
  const lint2Enter = mid('E4', 0, 0.86);
  const PANEL: TermStep[] = [
    {kind: 'cmd', prompt: P1, text: 'npm run lint', show: 0, typeFrom: lint1.from, typeTo: lint1.to, enter: lint1Enter},
    {kind: 'out', lines: lintLines(LINT_IMPURE), from: lint1Enter + 15},
    {kind: 'cmd', prompt: P1, text: 'npm run lint', show: lint1Enter + 17, typeFrom: lint2.from, typeTo: lint2.to, enter: lint2Enter},
    {kind: 'out', lines: lintLines(LINT_FIXED), from: lint2Enter + 12},
    {kind: 'cmd', prompt: P1, text: '', show: lint2Enter + 14, typeFrom: 1e9, typeTo: 1e9, enter: 1e9},
  ];
  const PANEL_FOCUS: Span<string | string[]>[] = [
    {from: at('D2', 1), to: at('D2', 2), v: ['cardNumber = cardNumber + 1', '─────┬────', 'cannot be reassigned']},
    {from: at('D2', 2), to: at('D2', 3), v: 'react(globals)'},
    {from: at('D2', 3), to: at('E1', 0), v: 'Found 1 warning'},
    {from: at('E4', 1), to: panelHide2, v: 'Found 0 warnings'},
  ];

  // =====================================================================================================================
  // Browser: real screenshots, cropped to the content column; the console docked under the page from A2B
  // =====================================================================================================================
  const VIEW: Rect = {x: 450, y: 14, w: 420, h: 210};
  const SHOT = (n: string) => (n === '__join' && opt.join ? opt.join.shot : `lessons/V03CA/${n}.png`);
  const consoleOpen = mid('A2B', 0, 0.2);
  const clear1 = mid('A2B', 0, 0.85);
  const joinReload = consoleOpen + 18; // E01: "Reload the page" (the page is blank from consoleOpen + 4)
  const clickA3 = mid('A3', 0, 0.55);
  const reload1 = saveMainOff + 18;
  const clearA7 = mid('A7', 0, 0.32);
  const clickA7 = mid('A7', 0, 0.85);
  const clearB3 = mid('B3', 2, 0.1);
  const clickB4a = mid('B4', 0, 0.5);
  const clickB4b = mid('B4', 2, 0.35);
  const clickLikes = mid('B4B', 0, 0.2);
  const reload2 = saveMainOn + 18;
  const clickC3C = mid('C3C', 0, 0.3);
  const clickE3a = mid('E3', 1, 0.35);
  const clickE3b = mid('E3', 1, 0.8);

  const SHOTS: [number, string][] = [
    ...(opt.join ? ([[0, '__join'], [joinReload, 'v3-s0-start']] as [number, string][]) : ([[0, 'v3-s0-start']] as [number, string][])),
    [clickA3 + 4, 'v3-s0-votes'],
    [reload1, 'v3-s1-reload'],
    [clickA7 + 4, 'v3-s1-votes'],
    [saveImpure + 15, 'v3-s2-saved'],
    [clickB4a + 4, 'v3-s2-votes1'],
    [clickB4b + 4, 'v3-s2-votes2'],
    [clickLikes + 4, 'v3-s2-likes'],
    [reload2, 'v3-s3-strict'],
    [clickC3C + 4, 'v3-s3-votes'],
    [saveFix + 15, 'v3-s4-saved'],
    [clickE3a + 4, 'v3-s4-votes1'],
    [clickE3b + 4, 'v3-s4-votes2'],
  ];
  const shotState = (f: number) => {
    let i = 0;
    for (let k = 0; k < SHOTS.length; k++) if (f >= SHOTS[k][0]) i = k;
    const [t, name] = SHOTS[i];
    const afterReload = t === reload1 || t === reload2 || (!!opt.join && t === joinReload); // the page was blank, so nothing old shows under the fade
    return {name, shot: SHOT(name), swapAt: i > 0 ? t : undefined, prevShot: i > 0 && !afterReload ? SHOT(SHOTS[i - 1][1]) : null};
  };
  /** A reload blanks the page for a moment before the new screenshot fades in (the real page goes white while it reloads). */
  const reloading = (f: number) =>
    (f >= saveMainOff + 4 && f < reload1) || (f >= saveMainOn + 4 && f < reload2) || (!!opt.join && f >= consoleOpen + 4 && f < joinReload);

  // ---------- the console: rows from the REAL captured messages (Chrome grouping), newest rows kept in view
  const CONSOLE_H = 432;
  const consoleH = (f: number) => CONSOLE_H * (1 - Math.pow(1 - prog(f, consoleOpen, consoleOpen + 12), 3));
  const CLEARED: ConsoleRow = {text: 'Console was cleared', count: 1, cleared: true};
  const G = (...names: string[]) => groupConsole(names.flatMap((n) => CONSOLE[n]));
  // Chrome clears the console on a page reload (Preserve log is off by default), so the reloads start a fresh list.
  const CONSOLE_AT: [number, ConsoleRow[]][] = [
    ...(opt.join ? ([[0, opt.join.rows], [joinReload, G('v3-s0-start')]] as [number, ConsoleRow[]][]) : ([[0, G('v3-s0-start')]] as [number, ConsoleRow[]][])),
    [clear1, [CLEARED]],
    [clickA3 + 2, [CLEARED, ...G('v3-s0-votes')]],
    [reload1, G('v3-s1-reload')],
    [clearA7, [CLEARED]],
    [clickA7 + 2, [CLEARED, ...G('v3-s1-votes')]],
    [saveImpure + 12, [CLEARED, ...G('v3-s1-votes', 'v3-s2-saved')]],
    [clearB3, [CLEARED]],
    [clickB4a + 2, [CLEARED, ...G('v3-s2-votes1')]],
    [clickB4b + 2, [CLEARED, ...G('v3-s2-votes1', 'v3-s2-votes2')]],
    [clickLikes + 2, [CLEARED, ...G('v3-s2-votes1', 'v3-s2-votes2', 'v3-s2-likes')]],
    [reload2, G('v3-s3-strict')],
    [clickC3C + 2, G('v3-s3-strict', 'v3-s3-votes')],
    [saveFix + 12, G('v3-s3-strict', 'v3-s3-votes', 'v3-s4-saved')],
    [clickE3a + 2, G('v3-s3-strict', 'v3-s3-votes', 'v3-s4-saved', 'v3-s4-votes1')],
    [clickE3b + 2, G('v3-s3-strict', 'v3-s3-votes', 'v3-s4-saved', 'v3-s4-votes1', 'v3-s4-votes2')],
  ];
  const consoleRows = (f: number) => current(CONSOLE_AT, f, CONSOLE_AT[0][1]);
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
  const lastRow = (f: number) => consoleRows(f).length - 1;
  const CONSOLE_FOCUS: Span<{rows?: [number, number]; badge?: number}>[] = [
    {from: at('A3', 1), to: mid('A3', 1, 0.5), v: {rows: [1, 1]}},
    {from: mid('A3', 1, 0.5), to: at('A3', 2), v: {badge: 1}},
    {from: at('A7', 1), to: at('A7', 2), v: {rows: [1, 1]}},
    {from: at('B5B', 0), to: at('B5B', 1), v: {rows: [1, 2]}}, // the two TaskCard runs (not 'Panel rendered')
    {from: at('C4', 1), to: mid('C4', 1, 0.5), v: {rows: [1, consoleRows(at('C4', 1)).length - 1]}}, // all rows after the info line
    {from: mid('C4', 1, 0.5), to: at('C4', 2), v: {badge: consoleRows(at('C4', 1)).length - 1}},
    {from: at('Z1', 1), to: at('Z1', 2), v: {rows: [lastRow(at('Z1', 1)), lastRow(at('Z1', 1))], badge: lastRow(at('Z1', 1))}},
  ];

  // browser focus boxes (screenshot coordinates, from the captured rects in v3-browser.json)
  const CARD = (i: number): Rect => ({x: 466, y: 139 + 26 * i, w: 388, h: 17}); // inset: rows are only 26 px apart
  const CARDS: Rect = {x: 462, y: 135, w: 396, h: 76};
  const PAGE: Rect = {x: 462, y: 24, w: 396, h: 190};
  const BROWSER_FOCUS: Span<Rect>[] = [
    {from: saveImpure + 24, to: at('B3', 1), v: CARDS},
    {from: at('B4', 1), to: at('B4', 2), v: CARD(0)},
    {from: clickB4b + 10, to: at('B4', 3), v: CARD(1)},
    {from: clickLikes + 10, to: at('B4B', 1), v: CARDS},
    {from: reload2 + 12, to: at('C3', 0), v: CARDS},
    {from: at('C3', 0), to: at('C3', 1), v: CARD(0)},
    {from: at('C3', 1), to: mid('C3', 1, 0.36), v: CARD(0)},
    {from: mid('C3', 1, 0.36), to: mid('C3', 1, 0.7), v: CARD(1)},
    {from: mid('C3', 1, 0.7), to: at('C3B', 0), v: CARD(2)},
    {from: at('C3B', 0), to: at('C3B', 1), v: CARDS},
    {from: clickC3C + 10, to: mid('C3C', 1, 0.6), v: CARD(0)},
    {from: at('B5B', 1), to: at('C1', 0), v: {x: 462, y: 135, w: 396, h: 50}},
    {from: saveFix + 24, to: at('E3', 1), v: CARDS},
    {from: at('E3', 2), to: at('E3B', 0), v: CARDS},
  ];

  // =====================================================================================================================
  // The mouse pointer
  // =====================================================================================================================
  const inBrowser = (x: number, y: number, cH: number) => {
    const p = shotToWindow(BR_SPLIT.w, BR_SPLIT.h, VIEW, x, y, cH, true);
    return {x: BR_SPLIT.x + p.x, y: BR_SPLIT.y + p.y};
  };
  const votesAt = (shot: string, i: number) => {
    const r = RECTS[shot].votes[i];
    return inBrowser(r.x + r.w / 2, r.y + 10, CONSOLE_H);
  };
  const likesAt = inBrowser(615, 104, CONSOLE_H);
  const REST = {x: 1810, y: 300}; // empty page area right of the cards: the pointer waits here, never over text
  const clearBtn = {x: BR_SPLIT.x + 30, y: BR_SPLIT.y + BR_SPLIT.h - CONSOLE_H + CONSOLE_TABS_H + CONSOLE_BAR_H / 2};
  const panelTopY = (h: number) => ED_FULL.y + ED_FULL.h - h;
  const go = (atF: number, to: {x: number; y: number}, arrive: number, click = false): PointerMove => ({at: atF, x: to.x + 4, y: to.y + 6, dur: Math.max(4, arrive - atF), click});
  const POINTER: PointerMove[] = [
    // the opening: the pointer drifts while the first sentences are said (never a still screen for long)
    {at: 6, x: 1700, y: 930, dur: 1},
    {at: at('A1', 0) + 12, x: 1500, y: 520, dur: 150},
    {at: at('A1', 1) + 6, x: 1820, y: 420, dur: 110},
    {at: at('A1', 2) + 6, x: REST.x, y: REST.y, dur: 60},
    {at: at('A2', 0), x: REST.x, y: REST.y, dur: 1, hide: true},
    // A2B: the console's clear button
    {at: consoleOpen + 6, x: 1700, y: 700, dur: 1},
    go(consoleOpen + 8, clearBtn, clear1, true),
    // A3: Votes on the first card
    go(at('A3', 0), votesAt('v3-s0-start', 0), clickA3, true),
    {at: clickA3 + 14, x: REST.x, y: REST.y, dur: 40},
    // A4: open main.tsx from the tree
    go(at('A4', 1), mainRow, mainOpen - 2, true),
    {at: mainOpen + 16, x: mainRow.x, y: mainRow.y, dur: 1, hide: true},
    // A7: clear, then Votes on the first card
    {at: at('A7', 0), x: 1700, y: 700, dur: 1},
    go(at('A7', 0) + 2, clearBtn, clearA7, true),
    go(clearA7 + 4, votesAt('v3-s1-reload', 0), clickA7, true),
    {at: clickA7 + 14, x: REST.x, y: REST.y, dur: 40},
    // B1: the App.tsx tab
    go(mid('B1', 0, 0.6), {x: tabX('app'), y: TAB_Y}, tabApp1, true),
    {at: tabApp1 + 16, x: tabX('app'), y: TAB_Y, dur: 1, hide: true},
    // B3: clear, then wait right of the first Votes button (the prediction)
    {at: at('B3', 2), x: 1700, y: 700, dur: 1},
    go(at('B3', 2) + 2, clearBtn, clearB3, true),
    {at: clearB3 + 6, x: Math.min(1865, votesAt('v3-s2-saved', 0).x + 90), y: votesAt('v3-s2-saved', 0).y + 30, dur: 40},
    // B4: Votes on card 1, then card 2; B4B: Likes
    go(at('B4', 0), votesAt('v3-s2-saved', 0), clickB4a, true),
    {at: clickB4a + 14, x: REST.x, y: REST.y, dur: 40},
    go(at('B4', 2), votesAt('v3-s2-votes1', 1), clickB4b, true),
    {at: clickB4b + 14, x: REST.x, y: REST.y, dur: 40},
    go(at('B4B', 0), likesAt, clickLikes, true),
    {at: clickLikes + 14, x: REST.x, y: REST.y, dur: 40},
    {at: clickLikes + 70, x: REST.x, y: REST.y, dur: 1, hide: true},
    // C1: the main.tsx tab
    {at: mid('C1', 0, 0.55), x: 900, y: 500, dur: 1},
    go(mid('C1', 0, 0.58), {x: tabX('main'), y: TAB_Y}, tabMain2, true),
    {at: tabMain2 + 16, x: tabX('main'), y: TAB_Y, dur: 1, hide: true},
    // C3C: Votes on card 1 (Strict Mode on)
    {at: at('C3C', 0), x: 1700, y: 700, dur: 1},
    go(at('C3C', 0) + 2, votesAt('v3-s3-strict', 0), clickC3C, true),
    {at: clickC3C + 14, x: REST.x, y: REST.y, dur: 40},
    {at: clickC3C + 70, x: REST.x, y: REST.y, dur: 1, hide: true},
    // D1: the App.tsx tab, then drag the panel's top edge up
    {at: mid('D1', 0, 0.3), x: 900, y: 500, dur: 1},
    go(mid('D1', 0, 0.32), {x: tabX('app'), y: TAB_Y}, tabApp3, true),
    {at: tabApp3 + 16, x: tabX('app'), y: TAB_Y, dur: 1, hide: true},
    {at: mid('D1', 3, 0.05), x: 1100, y: panelTopY(680) + 2, dur: 1},
    {at: mid('D1', 3, 0.08), x: 1100, y: panelTopY(680) + 2, dur: dragFrom - mid('D1', 3, 0.08)},
    {at: dragFrom, x: 1100, y: panelTopY(PANEL_BIG) + 2, dur: dragTo - dragFrom},
    {at: dragTo + 20, x: 1100, y: panelTopY(PANEL_BIG) + 2, dur: 1, hide: true},
    // E3: Votes on card 1, then card 2 (fixed)
    {at: at('E3', 1), x: 1700, y: 700, dur: 1},
    go(at('E3', 1) + 2, votesAt('v3-s4-saved', 0), clickE3a, true),
    go(clickE3a + 6, votesAt('v3-s4-votes1', 1), clickE3b, true),
    {at: clickE3b + 14, x: REST.x, y: REST.y, dur: 40},
    {at: clickE3b + 80, x: REST.x, y: REST.y, dur: 1, hide: true},
  ];

  // =====================================================================================================================
  // The one label
  // =====================================================================================================================
  const LABELS: Span<string>[] = [
    {from: at('A1', 2), to: at('A2', 0), v: 'Part 1 · Where the double logs come from'},
    {from: at('A2B', 0), to: at('A3', 0), v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
    {from: at('A4', 0), to: at('A4', 1), v: '⌘ B   /   Ctrl + B'},
    {from: at('B1', 0), to: at('B1', 1), v: 'Part 2 · A mistake on purpose'},
    {from: at('C1', 0), to: at('C1', 1), v: 'Part 3 · Strict Mode catches it'},
    {from: at('D1', 0), to: at('D1', 1), v: 'Part 4 · Let a tool spot it'},
    {from: at('D1', 2), to: at('D1', 3), v: 'Ctrl + Shift + `'},
    {from: at('E1', 0), to: at('E1', 1), v: 'Part 5 · The fix'},
  ];
  const labelAt = (f: number, keep?: (text: string) => boolean) => {
    const s = LABELS.find((x) => f >= x.from && f < x.to && (!keep || keep(x.v)));
    if (!s) return null;
    return {text: s.v, opacity: Math.min(fade(f, s.from, 8), 1 - fade(f, s.to - 8, 8))};
  };

  const render = (f: number, keepLabel?: (text: string) => boolean, audio = true) => {
    const Lt = layoutAt(MODES, f);
    const lab = labelAt(f, keepLabel);
    const k = activeAt(f);
    const v = view(k, f);
    const bs = shotState(f);
    const cH = opt.join ? CONSOLE_H : f >= consoleOpen ? consoleH(f) : 0;
    const cf = active(CONSOLE_FOCUS, f);
    const all = consoleRows(f);
    const rows = visibleRows(all);
    const shift = all.length - rows.length; // focus indices are for the full list
    const sidebar = sidebarAt(f); // the tree stays hidden after ⌘ B (also in the full-width editor + terminal layout)
    const panelH = Lt.panel * panelScale(f);
    const tabs = [
      {path: 'src/App.tsx', name: 'App.tsx', dirty: isDirty('app', f)},
      ...(f >= mainOpen ? [{path: 'src/main.tsx', name: 'main.tsx', dirty: isDirty('main', f)}] : []),
    ];
    const blank = reloading(f);
    return (
      <Desk>
        {audio && !timing.provisional && <Audio src={staticFile('lessons/V03CA/voice.wav')} />}
        <Place s={Lt.editor}>
          {(w, h) => (
            <EditorWindow
              w={w}
              h={h}
              f={f}
              project="tasklane"
              tree={TREE}
              sidebar={sidebar}
              tabs={tabs}
              activeTab={k === 'app' ? 'src/App.tsx' : 'src/main.tsx'}
              tabFocus={!!active(TAB_FOCUS, f)}
              text={v.text}
              lang="tsx"
              scrollTop={k === 'app' ? glide(SCROLL_APP, f, 20) : 0}
              focus={codeFocus(k, f)}
              cursor={caretOn(k, f) ? v.cursor : null}
              selection={v.selection}
              typing={!!v.typing}
              panel={panelH}
              panelSteps={PANEL}
              panelFocus={active(PANEL_FOCUS, f)}
              breadcrumb={panelH > 700 ? undefined : k === 'app' ? 'src  ›  App.tsx' : 'src  ›  main.tsx'}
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
              shot={blank ? null : bs.shot}
              prevShot={blank ? null : bs.prevShot}
              swapAt={bs.swapAt}
              view={opt.join && f < joinReload ? opt.join.view : VIEW}
              top
              focus={active(BROWSER_FOCUS, f) ?? null}
              consoleH={cH}
              consolePanel={
                <ConsolePanel
                  w={w}
                  h={CONSOLE_H}
                  rows={blank ? [] : rows}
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

// One build per timing object (E01 passes its own module-level timing together with its join, so the cache key is the timing).
const cache = new Map<Timing, ReturnType<typeof build>>();
const built = (t: Timing, o: BuildOpt) => {
  let r = cache.get(t);
  if (!r) {
    r = build(t, o);
    cache.set(t, r);
  }
  return r;
};
/**
 * Props are all OPTIONAL; with none, the composition renders exactly as before (own timing.json, own voice).
 * timing: E01's slice for this chapter (lessons/E01): scene ids mapped back, shifted to start at 0. No own voice then.
 * keepLabel: which of this lesson's labels to show (E01 shows chapter titles itself and drops the "Part" labels).
 * join: the screen the previous chapter ended on (see BuildOpt); used only together with `timing`.
 */
export type V03CAProps = {timing?: Timing; keepLabel?: (text: string) => boolean; join?: BuildOpt['join']};
export const V03CA: React.FC<V03CAProps> = ({timing, keepLabel, join}) => {
  const f = useCurrentFrame();
  return built(timing ?? DEFAULT_TIMING, timing ? {join} : {})(f, keepLabel, !timing);
};
