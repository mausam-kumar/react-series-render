/**
 * E08 · "You might not need an effect" (code-along, Part 1, Episode 8; 3 chapters). Built new 2026-12-25 in the approved E01
 * style, on E07's composition (video/src/lessons/E07/E07.tsx: same builder, console, pointer and label machinery).
 * Script: lessons/E08/script.json (source: script_src.py). Format rules: production/FORMAT-CODEALONG.md. Kit: ../../codealong.
 *
 * Timing: ./timing.json, the shape build_lesson_audio.py writes. Until the voice exists it is an ESTIMATE (word counts at
 * 155 wpm + the pause-prompt holds); every screen action is placed on a beat with at(scene, beat) / mid(scene, beat, fraction).
 *
 * Facts: real screenshots (lessons/E08/captures/e8-*.png: Chrome 158, React 19.3.1, vite 8.4.4, Strict Mode on), the console
 * drawn from the REAL console messages of the same run (CONSOLE in files.gen.ts), filtered as the voice says (Chrome's filter
 * box: "showing", then "server", then /server|analytics/), and the editor's terminal panel showing the REAL `npm run lint`
 * output (captures/e8-lint-s1/s4/s8/s10.txt, Oxlint 1.98.0, plain shell).
 * The code is the real step files (files.gen.ts, from lessons/E08/steps via make_steps.py): Board.tsx and api.ts, each edited
 * by typed stages, checked at every save against its step file.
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
  TermStep,
  TitleCard,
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
  shotToWindow,
  stagesAt,
  typeSpan,
} from '../../codealong';
import timingJson from './timing.json';
import * as FILES from './files.gen';
import {EffectEventDiagram, RendersDiagram, WhyDiagram} from './Diagrams';

const {API_S0, BOARD_S0, BOARD_S1, BOARD_S2, BOARD_S3, BOARD_S4, BOARD_S5, API_S6, BOARD_S6, BOARD_S7, API_S8, BOARD_S8, BOARD_S9, BOARD_S10} = FILES;
type Cap = {type: string; text: string};
const F = FILES as Record<string, unknown>;
const CONSOLE = (F.CONSOLE ?? {}) as Record<string, Cap[]>;
const RECTS = (F.RECTS ?? {}) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const MSOF = (F.MS ?? {}) as Record<string, number>;
const lintText = (k: string) => ((F[k] ?? '') as string).replace(/^\n+/, '').replace(/\n+$/, '');

const timing = timingJson as unknown as {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
export const E08_TOTAL = timing.total;
const {at, mid, beatEnd} = makeClock(timing);
const scene = (id: string) => {
  const s = timing.scenes.find((x) => x.id === id);
  if (!s) throw new Error(`E08: no scene ${id} in timing.json`);
  return s;
};
const end = (id: string) => scene(id).from + scene(id).dur;
const E = (id: string, b: number) => beatEnd(id, b) - 4;
const MS = (ms: number) => Math.round((ms * 30) / 1000);
/** Frames after the action at which a captured shot is shown. A typed filter letter shows at once (the capture waited 700 ms). */
const SINCE_CLICK: Record<string, number> = {'e8-s1-filter': 120, 'e8-s2-filter': 120, 'e8-s5-filter': 120};
const after = (shot: string) => MS(SINCE_CLICK[shot] ?? MSOF[shot] ?? 0);

// =====================================================================================================================
// Files: typed stages per file, checked against the real step files at every save
// =====================================================================================================================
const MAX_CPS = 26; // FORMAT-CODEALONG.md §3
const SPEED: string[] = [];
type FileKey = 'board' | 'api';
const builder = (key: FileKey, base: string) => {
  let text = base;
  const list: Stage[] = [];
  const push = (s: Stage) => {
    const n = s.ins.replace(/^ +/, '').replace(/\n */g, '\n').length;
    if (n > 4 && (n / Math.max(1, s.typeTo - s.typeFrom)) * 30 > MAX_CPS) SPEED.push(`${key}: "${s.ins.slice(0, 30)}" ${((n / (s.typeTo - s.typeFrom)) * 30).toFixed(0)} cps`);
    list.push(s);
    text = applyStage(text, s);
    return s;
  };
  const before = (anchor: string, nth = 0) => insertAt(text, anchor, '', {before: true, nth});
  const afterA = (anchor: string, nth = 0) => insertAt(text, anchor, '', {nth});
  const add = (pos: number, ins: string, from: number, latest: number) => {
    const t = typeSpan(from, ins.replace(/\n */g, '\n').length, latest);
    return push({at: pos, ins, typeFrom: t.from, typeTo: t.to});
  };
  /** Select `del` characters at `pos` (the sweep), delete them, then type `ins` ('' = just delete). */
  const replaceAt = (pos: number, del: number, ins: string, from: number, to: number) => {
    const selectTo = from + Math.min(14, Math.max(6, Math.round((to - from) * 0.25)));
    const deleteAt = selectTo + 4;
    const t = typeSpan(deleteAt + 3, ins.replace(/\n */g, '\n').length, to);
    return push({at: pos, del, ins, selectFrom: from, selectTo, deleteAt, typeFrom: ins ? t.from : deleteAt, typeTo: ins ? t.to : deleteAt + 1});
  };
  const replace = (old: string, ins: string, from: number, to: number, nth = 0) => replaceAt(before(old, nth), old.length, ins, from, to);
  /** Whole new lines typed at the start of the line at `pos`: Enter first, then the text; the window is shared by length. */
  const lines = (pos: number, block: string, from: number, to: number) => {
    const ls = block.match(/[^\n]*\n/g) ?? [];
    if (ls.join('') !== block) throw new Error(`E08: block must end with a newline: ${block.slice(0, 30)}`);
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
  return {key, base, list, add, replace, replaceAt, lines, before, after: afterA, text: () => text};
};
const board = builder('board', BOARD_S0);
const api = builder('api', API_S0);
const B = (id: string, b: number, a = 0.05, z = 0.95): [number, number] => [mid(id, b, a), mid(id, b, z)];

const SAVES: [FileKey, number][] = [];
const saveAt = (fb: ReturnType<typeof builder>, frame: number, expected: string, name: string) => {
  checkStages(fb.base, fb.list, expected, `${fb.key} ${name}`);
  SAVES.push([fb.key, frame]);
  return frame;
};

// ---------- Chapter 1 (s1, s2, s3)
const COUNT_EFFECT = '  useEffect(() => {\n    setVisibleCount(found.length)\n  }, [found.length])\n';
board.lines(board.after("  const ready = fetchStatus === 'ready'\n"), '  const [visibleCount, setVisibleCount] = useState(0)\n', ...B('A3', 0, 0.3, 0.97));
board.lines(board.after('  const [visibleCount, setVisibleCount] = useState(0)\n'), COUNT_EFFECT, ...B('A3', 1, 0.12, 0.97));
board.lines(board.after('      <FilterBar query={query} onQuery={setQuery} />\n'), '      <p>Showing {visibleCount} of {tasks.length}</p>\n', ...B('A4', 0, 0.15, 0.97));
board.lines(board.after('  }, [found.length])\n'), "\n  console.log('showing', visibleCount)\n", ...B('A4', 1, 0.2, 0.95));
const saveS1 = saveAt(board, mid('A5', 0, 0.04), BOARD_S1, 's1');
board.replace('  const [visibleCount, setVisibleCount] = useState(0)\n' + COUNT_EFFECT, '  const visibleCount = found.length\n', mid('A10', 1, 0.1), E('A10', 1));
const saveS2 = saveAt(board, mid('A11', 0, 0.04), BOARD_S2, 's2');
board.replace("\n  console.log('showing', visibleCount)\n", '', mid('A12', 0, 0.35), mid('A12', 0, 0.6));
const saveS3 = saveAt(board, mid('A12', 0, 0.88), BOARD_S3, 's3');

// ---------- Chapter 2 (s4, s5: the filter reset; s6, s7: the save)
const RESET_EFFECT = "  useEffect(() => {\n    setQuery('')\n  }, [boardId])\n\n";
board.lines(board.before('  useEffect(() => {\n    const controller'), RESET_EFFECT, ...B('B3', 0, 0.45, 0.98));
const saveS4 = saveAt(board, mid('B3', 1, 0.03), BOARD_S4, 's4');
board.replace(RESET_EFFECT, '', mid('B5', 1, 0.12), mid('B5', 1, 0.45));
board.lines(board.after("    setFetchStatus('loading')\n"), "    setQuery('')\n", ...B('B5', 1, 0.55, 0.97));
const saveS5 = saveAt(board, mid('B6', 0, 0.03), BOARD_S5, 's5');

const tabApiB8 = at('B8', 0);
api.lines(api.text().length, '\nexport function saveTasks(\n  boardId: BoardId,\n  tasks: Task[],\n) {\n', ...B('B8', 0, 0.45, 0.98));
api.lines(api.text().length, "  const count = tasks.length\n  console.log('server: PUT', boardId, count, 'tasks')\n  BOARDS[boardId] = structuredClone(tasks)\n}\n", ...B('B8', 1, 0.03, 0.93));
const saveApi6 = saveAt(api, mid('B8', 1, 0.97), API_S6, 's6');
const tabBoardB9 = at('B9', 0);
board.replace("{ fetchTasks, type BoardId }", '{\n  fetchTasks,\n  saveTasks,\n  type BoardId,\n}', mid('B9', 0, 0.55), E('B9', 0));
board.lines(board.before('  useEffect(() => {\n    function onKey'), '  useEffect(() => {\n    saveTasks(boardId, tasks)\n  }, [boardId, tasks])\n\n', ...B('B9', 1, 0.1, 0.97));
const saveS6 = saveAt(board, mid('B11', 0, 0.1), BOARD_S6, 's6');
board.replace('  useEffect(() => {\n    saveTasks(boardId, tasks)\n  }, [boardId, tasks])\n\n', '', mid('B13', 0, 0.45), mid('B13', 0, 0.9));
board.replace('{ tasksReducer }', '{\n  tasksReducer,\n  type Action,\n}', mid('B14', 0, 0.03), mid('B14', 0, 0.4));
board.lines(board.before('  function handleAdd() {'), '  function change(action: Action) {\n    dispatch(action)\n', ...B('B14', 0, 0.45, 0.98));
board.lines(board.after('    dispatch(action)\n'), '    saveTasks(boardId, tasksReducer(tasks, action))\n  }\n\n', ...B('B14', 1, 0.45, 0.97));
// B14 b2: `dispatch` → `change` in the seven handlers, top to bottom, one after another across the beat
const HANDLERS = ["dispatch({\n      type: 'added'", "dispatch({ type: 'moved'", "dispatch({ type: 'itemToggled'", "dispatch({ type: 'renamed'",
  "dispatch({ type: 'deleted'", "dispatch({ type: 'cleared'", "dispatch({ type: 'sorted'"];
HANDLERS.forEach((h, i) => {
  const a = mid('B14', 2, 0.04 + (0.92 * i) / 7);
  const z = mid('B14', 2, 0.04 + (0.92 * (i + 1)) / 7) - 2;
  board.replaceAt(board.before(h), 'dispatch'.length, 'change', a, z);
});
const saveS7 = saveAt(board, mid('B15', 1, 0.04), BOARD_S7, 's7');

// ---------- Chapter 3 (s8, s9, s10)
const tabApiC2 = at('C2', 0);
api.lines(api.text().length, "\nexport function logVisit(\n  boardId: BoardId,\n  hideDone: boolean,\n) {\n  console.log('analytics: visit', boardId, hideDone)\n}\n", ...B('C2', 0, 0.4, 0.95));
const saveApi8 = saveAt(api, mid('C2', 0, 0.98), API_S8, 's8');
const tabBoardC3 = at('C3', 0);
board.lines(board.after('  saveTasks,\n'), '  logVisit,\n', ...B('C3', 0, 0.08, 0.3));
board.lines(board.after("        setFetchStatus('ready')\n"), '        logVisit(boardId, hideDone)\n', ...B('C3', 0, 0.35, 0.85));
const saveS8 = saveAt(board, mid('C3', 0, 0.93), BOARD_S8, 's8');
board.add(board.after('}, [boardId, attempt'), ', hideDone', mid('C5', 0, 0.3), mid('C5', 0, 0.62));
const saveS9 = saveAt(board, mid('C5', 0, 0.8), BOARD_S9, 's9');
board.replace('{ useEffect, useReducer, useState }', '{\n  useEffect,\n  useEffectEvent,\n  useReducer,\n  useState,\n}', mid('C8', 0, 0.12), E('C8', 0));
board.lines(board.before('  useEffect(() => {\n    const controller'), '  const onLoaded = useEffectEvent((id: BoardId) => {\n    logVisit(id, hideDone)\n  })\n\n', ...B('C8', 1, 0.05, 0.97));
board.replace('logVisit(boardId, hideDone)', 'onLoaded(boardId)', mid('C9', 0, 0.1), E('C9', 0));
board.replace(', hideDone])', '])', mid('C9', 1, 0.1), mid('C9', 1, 0.8));
const saveS10 = saveAt(board, mid('C9', 2, 0.06), BOARD_S10, 's10');
export const E08_SPEED = SPEED;

// ---------- tabs and the active file
const ACTIVE: [number, FileKey][] = ([
  [0, 'board'], [tabApiB8, 'api'], [tabBoardB9, 'board'], [tabApiC2, 'api'], [tabBoardC3, 'board'],
] as [number, FileKey][]).sort((a, b) => a[0] - b[0]);
const activeAt = (f: number) => current(ACTIVE, f, 'board' as FileKey);
const FB: Record<FileKey, ReturnType<typeof builder>> = {board, api};
const view = (k: FileKey, f: number) => stagesAt(FB[k].base, FB[k].list, f);
const lineIn = (t: string, needle: string, nth = 0) => {
  let i = -1;
  for (let k = 0; k <= nth; k++) i = t.indexOf(needle, i + 1);
  if (i < 0) throw new Error(`E08: "${needle}" not in the file at that moment`);
  return t.slice(0, i).split('\n').length;
};

// =====================================================================================================================
// Layout: split for the whole episode; the editor's terminal panel (editor+term) for each `npm run lint`
// =====================================================================================================================
const LINTS: {open: number; type: [number, number]; enter: number; close: number; out: string}[] = [
  {open: mid('A9', 0, 0.3), type: [mid('A9', 0, 0.62), mid('A9', 0, 0.86)], enter: mid('A9', 0, 0.9), close: at('A10', 0), out: lintText('E8_LINT_S1')},
  {open: at('B4', 0) + 2, type: [mid('B4', 0, 0.2), mid('B4', 0, 0.75)], enter: mid('B4', 0, 0.8), close: at('B5', 0), out: lintText('E8_LINT_S4')},
  {open: at('C4', 0) + 2, type: [mid('C4', 0, 0.2), mid('C4', 0, 0.75)], enter: mid('C4', 0, 0.8), close: at('C5', 0), out: lintText('E8_LINT_S8')},
  {open: mid('C9', 2, 0.2), type: [mid('C9', 2, 0.3), mid('C9', 2, 0.42)], enter: mid('C9', 2, 0.45), close: at('C10', 0), out: lintText('E8_LINT_S10')},
];
const MODES: [number, Mode][] = [[0, 'split']];
for (const l of LINTS) MODES.push([l.open, 'editor+term'], [l.close, 'split']);
const PROMPT = '~/projects/tasklane $ ';
const outLines = (t: string) => t.split('\n').map((l) => (/^\s*! /.test(l) ? {t: l, c: '#E5C07B'} : /^\s*help:/.test(l) ? {t: l, c: '#56B6C2'} : l));
const PANEL: TermStep[] = [];
LINTS.forEach((l, i) => {
  PANEL.push({kind: 'cmd', prompt: PROMPT, text: 'npm run lint', show: i === 0 ? l.open + 8 : LINTS[i - 1].enter + 9, typeFrom: l.type[0], typeTo: l.type[1], enter: l.enter});
  PANEL.push({kind: 'out', lines: outLines(l.out), from: l.enter + 8});
});
const PANEL_FOCUS: Span<string | string[]>[] = [
  {from: at('A9', 1), to: mid('A9', 1, 0.5), v: 'react(set-state-in-effect)'},
  {from: mid('A9', 1, 0.5), to: at('A10', 0), v: '    setVisibleCount(found.length)'},
  {from: at('B4', 1), to: mid('B4', 1, 0.5), v: 'react(set-state-in-effect)'},
  {from: mid('B4', 1, 0.5), to: at('B5', 0), v: "    setQuery('')"},
  {from: at('C4', 1), to: mid('C4', 1, 0.55), v: 'react-hooks(exhaustive-deps)'},
  {from: mid('C4', 1, 0.55), to: at('C5', 0), v: '}, [boardId, attempt])'},
  {from: LINTS[3].enter + 14, to: LINTS[3].close, v: 'Found 0 warnings'},
];
/** Long lint output: the panel keeps the warning line as its top row (kit panelAnchor), so the warning and its code frame stay in view. */
const PANEL_ANCHOR: Span<string>[] = LINTS.slice(0, 3).map((l) => ({from: l.enter + 8, to: l.close, v: '  ! react'}));
const termOpen = (f: number) => LINTS.some((l) => f >= l.open && f < l.close);

// ---------- code focus (one band at a time)
type CF = {k: FileKey; from: number; to: number; v: [number, number]};
const CODE_FOCUS: CF[] = [];
const hl = (k: FileKey, id: string, b: number, a: string, z?: string, f0 = 0, f1 = 1) => {
  const from = mid(id, b, f0);
  const to = f1 >= 1 ? beatEnd(id, b) : mid(id, b, f1);
  const t = view(k, from).text;
  CODE_FOCUS.push({k, from, to, v: [lineIn(t, a), lineIn(t, z ?? a)]});
};
hl('board', 'A2', 0, '  const found = shown.filter', '  )', 0.55, 1);
hl('board', 'A10', 0, '  const [visibleCount', '  }, [found.length])', 0.1, 1);
hl('board', 'A12', 1, 'key={selectedId}', undefined, 0.3, 1);
hl('board', 'A13', 0, '  const visibleCount = found.length', undefined, 0.25, 0.8);
hl('board', 'B5', 0, '  function chooseBoard', "    setFetchStatus('loading')\n  }", 0.45, 1);
hl('board', 'B13', 1, '  function handleAdd', "    dispatch({ type: 'sorted' })\n  }", 0.3, 1);
hl('board', 'B15', 0, "        dispatch({ type: 'loaded'");
hl('board', 'B18', 0, '    document.title', "  }, [open])");
hl('board', 'B18', 1, '    const controller = new AbortController()', '  }, [boardId, attempt])');
hl('board', 'B18', 2, '    function onKey', '  }, [])', 0, 0.75);
hl('board', 'B19', 0, '  function change', '  }\n\n  function handleAdd', 0.45, 0.65);
hl('board', 'B19', 0, '  function chooseBoard', "    setQuery('')", 0.65, 0.9);
hl('board', 'C1', 1, '    const controller = new AbortController()', '  }, [boardId, attempt])', 0, 0.8);
hl('board', 'C6', 2, '  }, [boardId, attempt, hideDone])');
hl('board', 'C12', 0, '  const onLoaded', '  })\n\n  useEffect', 0.1, 0.55);
hl('board', 'C12', 0, '  }, [boardId, attempt])', undefined, 0.55, 0.9);
const codeFocus = (k: FileKey, f: number) => {
  let v: [number, number] | undefined;
  for (const s of CODE_FOCUS) if (s.k === k && f >= s.from && f < s.to) v = s.v;
  return v;
};

// ---------- scrolling per file: keep the line being typed (or the focused line) in view; split shows ~17 rows
const ROWS = 17;
const scrollFor = (k: FileKey, chosen: [number, number][]) => {
  const events: [number, number][] = [...chosen];
  for (const s of FB[k].list) {
    const f = (s.selectFrom ?? s.typeFrom) - 8;
    const t = view(k, Math.max(0, s.selectFrom ?? s.typeFrom)).text;
    events.push([f, t.slice(0, s.at).split('\n').length]);
  }
  for (const c of CODE_FOCUS) if (c.k === k) events.push([c.from - 6, Math.round((c.v[0] + c.v[1]) / 2)]);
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
};
const LB = (f: number, needle: string) => lineIn(view('board', f).text, needle);
const SCROLL: Record<FileKey, [number, number][]> = {
  board: scrollFor('board', [
    [0, LB(0, '  const found') - 6], // the episode opens near `found`
    [at('B17', 2), LB(at('B17', 2), '    document.title') - 2], // the three effects
    [mid('B17', 2, 0.5), LB(mid('B17', 2, 0.5), '    function onKey') - 6],
    [at('Z1', 0), LB(at('Z1', 0), '    fetchTasks(boardId') - 6],
  ]),
  api: scrollFor('api', [[tabApiB8 + 2, 20]]),
};
const scrollTop = (k: FileKey, f: number) => Math.min(glide(SCROLL[k], f, 20), Math.max(0, view(k, f).text.split('\n').length - ROWS + 2));
const caretOn = (k: FileKey, f: number) => FB[k].list.some((s) => f >= (s.selectFrom ?? s.typeFrom) - 8 && f < s.typeTo + 40);
const dirtyAt = (k: FileKey, f: number) => {
  let last = -1;
  for (const [kk, sf] of SAVES) if (kk === k && sf <= f) last = sf;
  return FB[k].list.some((s) => (s.selectFrom ?? s.typeFrom) > last && (s.selectFrom ?? s.typeFrom) <= f);
};
const FILE: Record<FileKey, {path: string; name: string}> = {
  board: {path: 'src/Board.tsx', name: 'Board.tsx'},
  api: {path: 'src/api.ts', name: 'api.ts'},
};

// =====================================================================================================================
// Browser: real screenshots (content column), the console docked under the page from A5
// =====================================================================================================================
const BR_SPLIT = rectOf('split', 'browser');
const VIEW: Rect = {x: 350, y: 0, w: 580, h: 420};
const CONSOLE_H = 320;
const SHOT = (n: string) => `lessons/E08/${n}.png`;
const consoleOpen = mid('A5', 1, 0.12);
/** B11 needs seven console rows (the save effect on a fresh start): the console grows while they are talked about. */
const CONSOLE_TALL = 420;
const panelH = (f: number) => CONSOLE_H + (CONSOLE_TALL - CONSOLE_H) * glide([[0, 0], [at('B10', 0), 1], [at('B12D', 0) + 20, 0]], f, 14);
const consoleH = (f: number) => (f < consoleOpen ? 0 : panelH(f) * (1 - Math.pow(1 - prog(f, consoleOpen, consoleOpen + 12), 3)));
/** The filter box: typed as the voice says (A5 "showing", B9 "server", C3 /server|analytics/). */
const FILTERS: [number, string][] = [[mid('A5', 1, 0.45), 'showing'], [mid('B9', 2, 0.45), 'server'], [mid('C3', 1, 0.1), '/server|analytics/']];
const filterText = (f: number) => {
  let q = '';
  for (const [t, s] of FILTERS) if (f >= t) q = s.slice(0, Math.min(s.length, Math.floor((f - t) / 2) + 1));
  return f < FILTERS[0][0] ? '' : q;
};
/** Chrome: text between slashes is a regular expression; anything else (also a half-typed pattern) matches as plain text. */
const passes = (q: string, t: string) => {
  const m = /^\/(.+)\/$/.exec(q);
  return m ? new RegExp(m[1]).test(t) : t.includes(q);
};

const SHOTS: [number, string][] = [[0, 'e8-s0-start']];
const CLEARS: number[] = [];
const RELOADS: number[] = [];
const shotAt = (f: number, name: string) => {
  SHOTS.push([f, name]);
  return f;
};
/** An action at `f` (a click, a typed letter, a save), then the captured shots at their real milliseconds after it. */
const clickThen = (f: number, ...names: string[]) => {
  for (const n of names) shotAt(f + Math.max(2, after(n)), n);
  return f;
};
const reloadAt = (f: number, ...names: string[]) => {
  RELOADS.push(f);
  for (const n of names) shotAt(f + Math.max(4, after(n)), n);
  return f;
};
const clear = (f: number) => {
  CLEARS.push(f);
  return f;
};
const typing = (prefix: string, a: number, z: number) => {
  for (let i = 1; i <= 15; i++) shotAt(Math.round(a + ((z - a) * i) / 15.3), `${prefix}-type-${String(i).padStart(2, '0')}`);
};
// ch1
shotAt(saveS1 + 14, 'e8-s1-saved');
const clearA5 = clear(mid('A5', 1, 0.85));
const typeA7 = clickThen(mid('A7', 0, 0.55), 'e8-s1-filter');
shotAt(saveS2 + 14, 'e8-s2-saved');
const clearA11 = clear(mid('A11', 1, 0.1));
const typeA11 = clickThen(mid('A11', 1, 0.6), 'e8-s2-filter');
shotAt(saveS3 + 14, 'e8-s3-saved');
// ch2: the filter reset
const clickHomeB2 = clickThen(mid('B2', 0, 0.4), 'e8-s3-home-loading', 'e8-s3-home');
shotAt(saveS4 + 14, 'e8-s4-saved');
shotAt(saveS5 + 14, 'e8-s5-saved');
const typeB6 = clickThen(mid('B6', 0, 0.55), 'e8-s5-filter');
const clickHomeB6 = clickThen(mid('B6', 0, 0.85), 'e8-s5-home-loading', 'e8-s5-home');
const clickWorkB6 = clickThen(mid('B6', 2, 0.3), 'e8-s5-work-loading', 'e8-s5-work');
// ch2: the save
const clickBoxB7 = mid('B7', 0, 0.42);
typing('e8-s5', mid('B7', 0, 0.48), mid('B7', 0, 0.86));
const clickAddB7 = clickThen(mid('B7', 0, 0.93), 'e8-s5-added');
const clickHomeB7 = clickThen(mid('B7', 1, 0.08), 'e8-s5-home2');
const clickWorkB7 = clickThen(Math.max(clickHomeB7 + after('e8-s5-home2') + 10, mid('B7', 1, 0.3)), 'e8-s5-work2-loading', 'e8-s5-work2');
const clearB9 = clear(mid('B9', 2, 0.85));
clickThen(saveS6, 'e8-s6-saved-early', 'e8-s6-saved');
shotAt(saveS7 + 14, 'e8-s7-saved');
const clearB15 = clear(mid('B15', 1, 0.7));
const reloadB15 = reloadAt(mid('B15', 2, 0.8), 'e8-s7-reload-early', 'e8-s7-reload');
const clearB16 = clear(mid('B16', 1, 0.05));
const clickBoxB16 = mid('B16', 1, 0.15);
typing('e8-s7', mid('B16', 1, 0.2), mid('B16', 1, 0.85));
const clickAddB16 = clickThen(mid('B16', 1, 0.93), 'e8-s7-added');
const clickHomeB17 = clickThen(mid('B17', 0, 0.2), 'e8-s7-home-loading', 'e8-s7-home');
const clickWorkB17 = clickThen(Math.max(clickHomeB17 + after('e8-s7-home') + 10, mid('B17', 0, 0.75)), 'e8-s7-work-loading', 'e8-s7-work');
// ch3
shotAt(saveS8 + 14, 'e8-s8-saved');
const reloadC3 = reloadAt(mid('C3', 1, 0.42), 'e8-s8-reload-early', 'e8-s8-reload');
shotAt(saveS9 + 14, 'e8-s9-saved');
const clearC5 = clear(mid('C5', 0, 0.92));
const clickHideC6 = clickThen(mid('C6', 0, 0.5), 'e8-s9-hide-early', 'e8-s9-hide');
shotAt(saveS10 + 14, 'e8-s10-saved');
const clearC10 = clear(mid('C10', 0, 0.72));
const clickHideC10 = clickThen(mid('C10', 0, 0.92), 'e8-s10-hide');
const clickHomeC11 = clickThen(mid('C11', 0, 0.5), 'e8-s10-home-loading', 'e8-s10-home');
SHOTS.sort((a, b) => a[0] - b[0]);
if (SHOTS.some(([t, n], i) => i > 0 && t === SHOTS[i - 1][0] && n !== SHOTS[i - 1][1])) throw new Error('E08: two shots at one frame');

const shotState = (f: number) => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (f >= SHOTS[k][0]) i = k;
  const [t, name] = SHOTS[i];
  return {name, shot: SHOT(name), swapAt: i > 0 ? t : undefined, prevShot: i > 0 ? SHOT(SHOTS[i - 1][1]) : null};
};
const reloading = (f: number) => RELOADS.some((r) => f >= r && f < r + 4);

// ---------- the console: REAL captured messages, grouped like Chrome, then filtered (the filter box)
const consoleRowsAt = (f: number): ConsoleRow[] => {
  let start = 0;
  for (const c of CLEARS) if (c <= f && c >= start) start = c;
  for (const r of RELOADS) if (r <= f && r >= start) start = r;
  const msgs: Cap[] = [];
  for (const [t, name] of SHOTS) if (t <= f && t >= start && t > 0) msgs.push(...(CONSOLE[name] ?? []));
  const rows = groupConsole(msgs);
  const q = filterText(f);
  return q ? rows.filter((r) => passes(q, r.text)) : rows;
};
const visibleRows = (rows: ConsoleRow[], h: number) => {
  const n = Math.floor((h - CONSOLE_TABS_H - CONSOLE_BAR_H - 6) / CONSOLE_ROW_H);
  const shift = Math.max(0, rows.length - n);
  return {rows: rows.slice(shift), shift};
};
/** Console focus: rows whose text matches, among the rows at that frame (all matches, or the given ones by order). */
type CFocus = {from: number; to: number; text: string; pick?: number[]; text2?: string};
const CONSOLE_FOCUS: CFocus[] = [
  {from: mid('A7', 1, 0.05), to: mid('A7', 1, 0.3), text: 'showing 3'},
  {from: mid('A7', 1, 0.3), to: at('A7', 2), text: 'showing 1'},
  {from: mid('A11', 2, 0.02), to: at('A12', 0), text: 'showing 1'},
  {from: mid('B11', 1, 0.1), to: mid('B11', 1, 0.55), text: 'server: PUT work 0 tasks', pick: [0]},
  {from: mid('B11', 1, 0.55), to: at('B11', 2), text: 'server: PUT work 0 tasks', pick: [1]},
  {from: at('B11', 2), to: mid('B11', 2, 0.5), text: 'server: answered work'},
  {from: mid('B11', 2, 0.5), to: mid('B11', 2, 0.8), text: 'server: PUT work 0 tasks', pick: [2]},
  {from: at('B16', 0), to: at('B16', 1), text: 'server: GET work', text2: 'server: answered work'},
  {from: at('B16', 2), to: at('B17', 0), text: 'server: PUT work 4 tasks'},
  {from: mid('C3', 2, 0.02), to: mid('C3', 2, 0.55), text: 'analytics: visit work false'},
  {from: mid('C3', 2, 0.55), to: at('C4', 0), text: 'server: cancelled work'},
  {from: at('C6', 1), to: mid('C6', 1, 0.55), text: 'server: GET work', text2: 'server: answered work'},
  {from: mid('C6', 1, 0.55), to: at('C6', 2), text: 'analytics: visit work true'},
  {from: at('C11', 1), to: at('C12', 0), text: 'analytics: visit home true'},
];
const consoleFocus = (f: number, all: ConsoleRow[]): [number, number] | undefined => {
  const s = CONSOLE_FOCUS.find((x) => f >= x.from && f < x.to);
  if (!s) return undefined;
  const idx = all.map((r, i) => (r.text === s.text ? i : -1)).filter((i) => i >= 0);
  const chosen = s.pick ? s.pick.map((p) => idx[p]).filter((i) => i !== undefined) : idx;
  if (!chosen.length) return undefined;
  let a = Math.min(...chosen);
  let z = Math.max(...chosen);
  if (s.text2) {
    const last = all.map((r, i) => (r.text === s.text2 ? i : -1)).filter((i) => i >= 0);
    z = Math.max(z, ...last);
  }
  if (z < a) [a, z] = [z, a];
  return [a, z];
};

// ---------- browser focus boxes: element rects of the screenshot on screen (e8-browser.json)
const R = (shot: string) => RECTS[shot] ?? {};
const none: Rect = {x: 0, y: 0, w: 0, h: 0};
const clampX = (r: Rect): Rect => {
  const x0 = Math.max(r.x, VIEW.x + 4);
  const x1 = Math.min(r.x + r.w, VIEW.x + VIEW.w - 4);
  return {x: x0, y: r.y, w: Math.max(0, x1 - x0), h: r.h};
};
const btnR = (shot: string, label: string, nth = 0): Rect => ((R(shot).buttons ?? []) as (Rect & {text: string})[]).filter((b) => b.text.trim().startsWith(label))[nth] ?? none;
const pR = (shot: string, start: string): Rect => ((R(shot).ps ?? []) as (Rect & {text: string})[]).find((p) => p.text.startsWith(start)) ?? none;
const inputR = (shot: string, ph: string): Rect => (((R(shot).inputs ?? []) as (Rect & {type: string; ph: string})[]).find((i) => i.type === 'text' && i.ph === ph) ?? none);
/** An input's outline, a little larger than the input (Chrome draws its own focus ring on it). */
const padR = (r: Rect, d = 5): Rect => ({x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d});
/** The task list: from the first column heading to the last card (cards span the page width: clamped to the crop). */
const listR = (shot: string, maxY = VIEW.h - 6): Rect => {
  const cs = (R(shot).cards ?? []) as Rect[];
  const hs = (R(shot).h2 ?? []) as Rect[];
  if (!cs.length) return none;
  const y0 = Math.min(...cs.map((c) => c.y), ...(hs.length ? [hs[0].y] : []));
  const done = (hs as (Rect & {text?: string})[]).find((h) => h.text === 'Done');
  const y1 = Math.min(Math.max(...cs.map((c) => c.y + c.h)), maxY, done ? done.y - 4 : 1e9);
  return {x: VIEW.x + 8, y: y0, w: VIEW.w - 16, h: y1 - y0};
};
const BROWSER_FOCUS: Span<Rect>[] = [
  {from: saveS1 + 24, to: at('A5', 1), v: clampX(pR('e8-s1-saved', 'Showing'))},
  {from: mid('A11', 0, 0.45), to: at('A11', 1), v: padR(inputR('e8-s2-saved', 'Filter'))},
  {from: mid('B1', 1, 0.05), to: at('B1', 2), v: padR(inputR('e8-s3-saved', 'Filter'))},
  {from: Math.max(at('B2', 1), clickHomeB2 + after('e8-s3-home') + 4), to: mid('B2', 1, 0.55), v: clampX(pR('e8-s3-home', 'Showing'))},
  {from: mid('B2', 1, 0.55), to: at('B2', 2), v: padR(inputR('e8-s3-home', 'Filter'))},
  {from: saveS4 + 24, to: at('B4', 0), v: padR(inputR('e8-s4-saved', 'Filter'))},
  {from: at('B6', 1), to: mid('B6', 1, 0.45), v: padR(inputR('e8-s5-home', 'Filter'))},
  {from: mid('B6', 1, 0.45), to: at('B6', 2), v: listR('e8-s5-home')},
  {from: Math.max(mid('B7', 1, 0.6), clickWorkB7 + after('e8-s5-work2') + 4), to: at('B8', 0), v: listR('e8-s5-work2')},
  {from: mid('B11', 2, 0.8), to: at('B12D', 0), v: clampX(pR('e8-s6-saved', '0 of 0'))},
  {from: Math.max(at('B17', 1), clickWorkB17 + after('e8-s7-work') + 4), to: at('B17', 2), v: listR('e8-s7-work', 1000)},
  {from: Math.max(mid('C3', 1, 0.72), reloadC3 + after('e8-s8-reload') + 4), to: at('C3', 2), v: listR('e8-s8-reload')},
  {from: mid('C10', 0, 0.2), to: mid('C10', 0, 0.5), v: btnR('e8-s10-saved', 'Hide done')},
];

// =====================================================================================================================
// The mouse pointer
// =====================================================================================================================
const inBrowser = (x: number, y: number) => {
  const p = shotToWindow(BR_SPLIT.w, BR_SPLIT.h, VIEW, x, y, CONSOLE_H, true);
  return {x: BR_SPLIT.x + p.x, y: BR_SPLIT.y + p.y};
};
const centre = (r: Rect) => inBrowser(r.x + r.w / 2, r.y + r.h / 2);
const REST = {x: 1868, y: 150};
const clearBtn = {x: BR_SPLIT.x + 30, y: BR_SPLIT.y + BR_SPLIT.h - CONSOLE_H + CONSOLE_TABS_H + CONSOLE_BAR_H / 2};
const go = (atF: number, to: {x: number; y: number}, arrive: number, click = false): PointerMove => ({at: atF, x: to.x + 4, y: to.y + 6, dur: Math.max(4, arrive - atF), click});
const rest = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 30});
const hide = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 1, hide: true});
const show = (f: number, x = 1700, y = 700): PointerMove => ({at: f, x, y, dur: 1});
const near = (r: Rect, dx = 60, dy = 30) => ({x: centre(r).x + dx, y: centre(r).y + dy});
const HOME = btnR('e8-s1-saved', 'Home');
const WORK = btnR('e8-s1-saved', 'Work');
const HIDE = btnR('e8-s9-saved', 'Hide done');
const FILTER = inputR('e8-s1-saved', 'Filter');
const ADDBOX = inputR('e8-s5-work', '');
const ADDBTN = btnR('e8-s5-type-15', 'Add');
const filterAt = {x: centre(FILTER).x - FILTER.w * 0.2, y: centre(FILTER).y};
const addAt = {x: centre(ADDBOX).x - ADDBOX.w * 0.2, y: centre(ADDBOX).y};
const ADDRESS = {x: BR_SPLIT.x + 300, y: BR_SPLIT.y + 82};
const POINTER: PointerMove[] = [
  {at: end('S1'), x: 1700, y: 930, dur: 1},
  {at: at('A1', 0) + 12, x: 1500, y: 520, dur: 120},
  {at: at('A1', 1) + 6, x: REST.x, y: REST.y, dur: 90},
  hide(at('A2', 0)),
  show(at('A5', 1)),
  go(mid('A5', 1, 0.7), clearBtn, clearA5, true),
  go(at('A6', 0), near(FILTER, 40, 26), mid('A6', 0, 0.5)),
  go(mid('A7', 0, 0.1), filterAt, typeA7 - 4, true),
  rest(typeA7 + 20),
  hide(at('A8D', 0)),
  show(at('A11', 1)),
  go(at('A11', 1) + 1, clearBtn, clearA11, true),
  go(clearA11 + 4, filterAt, typeA11 - 4, true),
  rest(typeA11 + 20),
  hide(at('A12', 0)),
  show(at('B1', 1)),
  go(at('B1', 2), centre(HOME), mid('B1', 2, 0.4)),
  go(clickHomeB2 - 10, centre(HOME), clickHomeB2, true),
  rest(clickHomeB2 + 20),
  hide(at('B3', 0)),
  show(at('B6', 0)),
  go(at('B6', 0) + 1, filterAt, typeB6 - 4, true),
  go(typeB6 + 4, centre(HOME), clickHomeB6, true),
  rest(clickHomeB6 + 16),
  go(at('B6', 2), centre(WORK), clickWorkB6, true),
  go(clickWorkB6 + 12, addAt, clickBoxB7, true),
  go(mid('B7', 0, 0.88), centre(ADDBTN), clickAddB7, true),
  go(clickAddB7 + 6, centre(HOME), clickHomeB7, true),
  go(clickHomeB7 + 6, centre(WORK), clickWorkB7, true),
  rest(clickWorkB7 + 14),
  hide(at('B8', 0)),
  show(at('B9', 2)),
  go(mid('B9', 2, 0.7), clearBtn, clearB9, true),
  rest(clearB9 + 8),
  hide(at('B12D', 0)),
  show(at('B15', 1)),
  go(mid('B15', 1, 0.5), clearBtn, clearB15, true),
  go(clearB15 + 6, ADDRESS, reloadB15),
  go(reloadB15 + 10, clearBtn, clearB16, true),
  go(clearB16 + 4, addAt, clickBoxB16, true),
  go(mid('B16', 1, 0.88), centre(ADDBTN), clickAddB16, true),
  go(clickAddB16 + 6, centre(HOME), clickHomeB17, true),
  go(clickHomeB17 + after('e8-s7-home') - 4, centre(WORK), clickWorkB17, true),
  rest(clickWorkB17 + 14),
  hide(at('B17', 2)),
  show(at('C3', 1)),
  go(mid('C3', 1, 0.28), ADDRESS, reloadC3),
  rest(reloadC3 + 20),
  hide(at('C4', 0)),
  show(at('C5', 0) + 20),
  go(mid('C5', 0, 0.85), clearBtn, clearC5, true),
  go(at('C5', 1), near(HIDE, 30, 26), mid('C5', 1, 0.4)),
  go(clickHideC6 - 10, centre(HIDE), clickHideC6, true),
  rest(clickHideC6 + 20),
  hide(at('C7D', 0)),
  show(at('C10', 0) + 8),
  go(mid('C10', 0, 0.6), clearBtn, clearC10, true),
  go(clearC10 + 4, centre(HIDE), clickHideC10, true),
  go(at('C10', 2), near(HOME, 30, 26), mid('C10', 2, 0.4)),
  go(clickHomeC11 - 10, centre(HOME), clickHomeC11, true),
  rest(clickHomeC11 + 20),
  hide(at('C12', 0)),
];

// =====================================================================================================================
// The one label (checkpoint names are in the description, never on screen: FORMAT-CODEALONG §4)
// =====================================================================================================================
const LABELS: Span<string>[] = [
  {from: at('A1', 0), to: at('A1', 1), v: "Chapter 1 · Calculate it, don't sync it"},
  {from: at('A5', 1), to: mid('A5', 1, 0.45), v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: LINTS[0].open, to: LINTS[0].type[1], v: 'Ctrl + `   (backtick)'},
  {from: at('B1', 0), to: at('B1', 1), v: 'Chapter 2 · Event logic goes in the handler'},
  {from: mid('B15', 2, 0.45), to: at('B16', 0), v: '⌘ R   /   Ctrl + R'},
  {from: at('C1', 0), to: at('C1', 1), v: 'Chapter 3 · useEffectEvent'},
];
// ---------- predict prompts (owner 2026-12-23, as E01/E07): "Pause the video and think about it." + a 1.5 s hold, with ONE label
// from that sentence until the answer beat (the next scene's first beat), counted back from the answer beat's start (E01 G8 r2 S5).
// The list = script.json "pauses" (script_src.py).
const PAUSE_LABEL = '⏸  Pause and think';
const PROMPT_TO_ANSWER_S = 2.75;
const PROMPT_LEAD_S = 0.5;
const PAUSE_HOLD_S = 1.5;
const PAUSE_AT: [string, number, string][] = [['A6', 0, 'A7'], ['B1', 2, 'B2'], ['B10', 0, 'B11'], ['B17', 2, 'B18'], ['C5', 1, 'C6'], ['C10', 2, 'C11']];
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

// ---------- full-screen diagrams (A8D, B12D, C7D): parts appear on the scene's beats; solid background; fade in at the scene start,
// out only after the speech ("Back to the code"), so the last part is fully visible for its whole beat
const TAIL = 18; // frames of silence after a scene's speech (0.6 s, build_lesson_audio.py / script_src.py)
const DIAGRAMS: {id: string; C: typeof RendersDiagram}[] = [
  {id: 'A8D', C: RendersDiagram},
  {id: 'B12D', C: WhyDiagram},
  {id: 'C7D', C: EffectEventDiagram},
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
      episode="React series · Episode 8"
      title="You might not need an effect"
      points={["Calculate values, don't sync them", 'Event logic goes in the handler', 'Read the latest value with useEffectEvent']}
      at={[at('S1', 0), at('S1', 1), at('S1', 2), at('S1', 3)]} // each point on the beat that says it
      out={end('S1') - 12}
    />
  );
};

export const E08: React.FC = () => {
  const f = useCurrentFrame();
  const Lt = layoutAt(MODES, f);
  const lab = labelAt(f);
  const k = activeAt(f);
  const v = view(k, f);
  const bs = shotState(f);
  const cH = consoleH(f);
  const all = consoleRowsAt(f);
  const {rows, shift} = visibleRows(all, panelH(f));
  const cf = consoleFocus(f, all);
  const blank = reloading(f);
  const tabs = [
    {...FILE.board, dirty: dirtyAt('board', f)},
    ...(f >= tabApiB8 ? [{...FILE.api, dirty: dirtyAt('api', f)}] : []),
  ];
  return (
    <Desk>
      {!timing.provisional && <Audio src={staticFile('lessons/E08/voice.wav')} />}
      <Place s={Lt.editor}>
        {(w, h) => (
          <EditorWindow
            w={w}
            h={h}
            f={f}
            project="tasklane"
            tree={null}
            sidebar={0}
            tabs={tabs}
            activeTab={FILE[k].path}
            text={v.text}
            lang="tsx"
            scrollTop={scrollTop(k, f)}
            focus={termOpen(f) ? undefined : codeFocus(k, f)}
            cursor={caretOn(k, f) ? v.cursor : null}
            selection={v.selection}
            typing={!!v.typing}
            breadcrumb={`src  ›  ${FILE[k].name}`}
            wrap
            panel={Lt.panel}
            panelSteps={PANEL}
            panelFocus={active(PANEL_FOCUS, f)}
            panelLineHeight={32}
            panelAnchor={active(PANEL_ANCHOR, f) ?? undefined}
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
            view={VIEW}
            top
            focus={active(BROWSER_FOCUS, f) ?? null}
            focusMargin={4}
            consoleH={cH}
            consolePanel={
              <ConsolePanel
                w={w}
                h={panelH(f)}
                rows={blank ? [] : rows}
                filter={filterText(f) || undefined}
                focusRows={cf && cf[1] - shift >= 0 ? [Math.max(0, cf[0] - shift), cf[1] - shift] : undefined}
              />
            }
          />
        )}
      </Place>
      {f >= end('S1') ? <Pointer moves={POINTER} f={f} /> : null /* not over the title card */}
      <Diagram />
      <Opening />
      {lab ? <Label text={lab.text} opacity={lab.opacity} /> : null}
    </Desk>
  );
};
