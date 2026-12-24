/**
 * E07 · "Fetching in an effect" (code-along, Part 1, Episode 7; 4 chapters + a short opening step).
 * Script: lessons/E07/script.json (source: script_src.py). Format rules: production/FORMAT-CODEALONG.md. Kit: ../../codealong.
 *
 * Timing: ./timing.json, the shape build_lesson_audio.py writes. Until the voice exists it is an ESTIMATE (word counts at
 * 155 wpm + marked holds); every screen action is placed on a beat with at(scene, beat) / mid(scene, beat, fraction).
 *
 * Facts: real screenshots (lessons/E07/captures/e7-*.png: Chrome 158, React 19.3.1, vite 8.4.4, Strict Mode on) and the
 * console drawn from the REAL console messages of the same run (CONSOLE in files.gen.ts), filtered on "server" from A4 as
 * the voice says (Chrome's filter box). The fake server answers after FIXED delays (Work 500 ms, Home 1500 ms), so the page
 * changes after a click are placed at their captured milliseconds (MS in files.gen.ts).
 * The code is the real step files (files.gen.ts, from lessons/E07/steps via make_steps.py): three files (Board.tsx, api.ts,
 * tasksReducer.ts), each edited by typed stages, checked at every save against its step file.
 *
 * 2026-12-24, the E01 treatment (lessons/E07/NOTES.md): S1 is the opening title card (kit TitleCard); predict questions end
 * with the pause prompt (one "⏸  Pause and think" label from that sentence until the answer, PAUSES below; 1.5 s hold); three
 * full-screen diagrams (./Diagrams.tsx: B3D race timeline, C2D abort signal, D7D shared cache); B8–B8R show WHEN cleanup runs
 * with a temporary log (real captures x-cleanup-*, demo.gen.ts), typed, saved, then deleted and saved again (= s5).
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
import {BOARD_X, XCONSOLE, XMS, XRECTS} from './demo.gen';
import {AbortDiagram, CacheDiagram, TimelineDiagram} from './Diagrams';

const {API_S0, BOARD_S0, RED_S0, API_S1, BOARD_S1, BOARD_S2, RED_S2, BOARD_S3, API_S4, BOARD_S4, BOARD_S5, API_S6, BOARD_S6, BOARD_S7, BOARD_S8} = FILES;
type Cap = {type: string; text: string};
// the step captures (files.gen.ts) + the chapter-2 demo captures (demo.gen.ts: x-cleanup-*, a second real run on s5)
const CONSOLE = {...((FILES as Record<string, unknown>).CONSOLE ?? {}), ...XCONSOLE} as Record<string, Cap[]>;
const RECTS = {...((FILES as Record<string, unknown>).RECTS ?? {}), ...XRECTS} as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const MSOF = {...((FILES as Record<string, unknown>).MS ?? {}), ...XMS} as Record<string, number>;

const timing = timingJson as unknown as {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
export const E07_TOTAL = timing.total;
const {at, mid, beatEnd} = makeClock(timing);
const scene = (id: string) => {
  const s = timing.scenes.find((x) => x.id === id);
  if (!s) throw new Error(`E07: no scene ${id} in timing.json`);
  return s;
};
const end = (id: string) => scene(id).from + scene(id).dur;
const E = (id: string, b: number) => beatEnd(id, b) - 4;
const MS = (ms: number) => Math.round((ms * 30) / 1000);
/** Frames after the click at which a captured shot was taken (its real milliseconds after the click). */
// Three shots were not timed from their click in the capture (it slept a fixed time after the click instead): capture.mjs.
const SINCE_CLICK: Record<string, number> = {'e7-s1-home': 400, 'e7-s1-work': 400, 'e7-s7-added': 300, 'e7-s2-home-wait': 150};
const after = (shot: string) => MS(SINCE_CLICK[shot] ?? MSOF[shot] ?? 0);

// =====================================================================================================================
// Files: typed stages per file, checked against the real step files at every save
// =====================================================================================================================
const MAX_CPS = 26; // FORMAT-CODEALONG.md §3
const SPEED: string[] = [];
type FileKey = 'board' | 'api' | 'red';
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
    if (ls.join('') !== block) throw new Error(`E07: block must end with a newline: ${block.slice(0, 30)}`);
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
const red = builder('red', RED_S0);
const B = (id: string, b: number, a = 0.05, z = 0.95): [number, number] => [mid(id, b, a), mid(id, b, z)];

const SAVES: [FileKey, number][] = [];
const saveAt = (fb: ReturnType<typeof builder>, frame: number, expected: string, name: string) => {
  checkStages(fb.base, fb.list, expected, `${fb.key} ${name}`);
  SAVES.push([fb.key, frame]);
  return frame;
};

// ---------- Opening: the fake server (api.ts, O3–O5) and the board buttons (Board.tsx, O6)
api.lines(api.text().length, "\nimport { TASKS, type Task } from './tasks'\n\nexport type BoardId = 'work' | 'home'\n", ...B('O3', 0, 0.1));
api.lines(api.text().length, '\nconst BOARDS: Record<BoardId, Task[]> = {\n  work: TASKS,\n  home: [\n', ...B('O3', 1, 0.1));
api.lines(api.text().length, "    { id: 'h1', title: 'Buy milk', status: 'todo',\n      items: [] },\n    { id: 'h2', title: 'Fix the tap', status: 'doing',\n      items: [] },\n  ],\n}\n", ...B('O3', 2, 0.03, 0.9));
api.lines(api.text().length, '\nconst DELAY = { work: 500, home: 1500 }\n', ...B('O3', 3, 0.3));
api.lines(api.text().length, "\nexport function fetchTasks(boardId: BoardId) {\n  console.log('server: GET', boardId)\n", ...B('O4', 1, 0.15));
api.lines(api.text().length, '  return new Promise<Task[]>(resolve => {\n    setTimeout(() => {\n', ...B('O5', 0, 0.1));
api.lines(api.text().length, "      console.log('server: answered', boardId)\n      resolve(structuredClone(BOARDS[boardId]))\n    }, DELAY[boardId])\n  })\n}\n", ...B('O5', 1, 0.05, 0.9));
const saveApi1 = saveAt(api, mid('O5', 1, 0.96), API_S1, 's1');

const tabBoardO6 = at('O6', 0);
board.lines(board.after("import { FilterBar } from './FilterBar'\n"), "import { type BoardId } from './api'\n", ...B('O6', 0, 0.2, 0.5));
board.lines(board.after('    useState<string | null>(null)\n'), "  const [boardId, setBoardId] =\n    useState<BoardId>('work')\n", ...B('O6', 0, 0.5, 0.95));
board.lines(board.before('  function handleAdd() {'), '  function chooseBoard(id: BoardId) {\n    setBoardId(id)\n  }\n\n', ...B('O6', 1, 0.03, 0.55));
board.add(board.after('<h1>Tasklane'), ': {boardId}', mid('O6', 1, 0.65), E('O6', 1));
board.lines(board.after('      <h1>Tasklane: {boardId}</h1>\n'),
  "      <button\n        disabled={boardId === 'work'}\n        onClick={() => chooseBoard('work')}\n      >\n        Work\n      </button>\n",
  ...B('O6', 2, 0.03, 0.98));
board.lines(board.before('      <p>{doneCount}'),
  "      <button\n        disabled={boardId === 'home'}\n        onClick={() => chooseBoard('home')}\n      >\n        Home\n      </button>\n",
  ...B('O6', 3, 0.02, 0.99));
const saveS1 = saveAt(board, mid('O7', 0, 0.04), BOARD_S1, 's1');

// ---------- Chapter 1 (s2, s3, s4)
board.replace("const KEY = 'tasklane-tasks'\n\nfunction loadTasks(fallback: Task[]): Task[] {\n  const saved = localStorage.getItem(KEY)\n  return saved ? JSON.parse(saved) : fallback\n}\n\n", '', mid('A2', 0, 0.3), mid('A2', 0, 0.6));
board.replace("  useEffect(() => {\n    const json = JSON.stringify(tasks)\n    localStorage.setItem(KEY, json)\n    console.log('saved')\n  }, [tasks])\n\n", '', mid('A2', 0, 0.7), mid('A2', 0, 0.98));
board.replace('  const [tasks, dispatch] =\n    useReducer(tasksReducer, TASKS, loadTasks)\n', '  const [tasks, dispatch] = useReducer(tasksReducer, [])\n', mid('A2', 1, 0.02), mid('A2', 1, 0.55));
board.replace('{ TASKS, type Status, type Task }', '{ type Status }', mid('A2', 1, 0.62), mid('A2', 1, 0.95));
const tabRed = at('A2B', 0);
red.lines(red.after("  | { type: 'cleared' }\n"), "  | { type: 'loaded'; tasks: Task[] }\n", ...B('A2B', 0, 0.55));
red.lines(red.before('    default: {'), "    case 'loaded':\n      return action.tasks\n", ...B('A2B', 1, 0.6, 0.92));
const saveRed = saveAt(red, mid('A2B', 1, 0.97), RED_S2, 's2');
const tabBoardA3 = at('A3', 0);
board.add(board.before('type BoardId } from'), 'fetchTasks, ', mid('A3', 0, 0.1), mid('A3', 0, 0.3));
board.lines(board.before("  useEffect(() => {\n    function onKey"), '  useEffect(() => {\n    fetchTasks(boardId)\n', ...B('A3', 0, 0.5));
board.lines(board.before("  useEffect(() => {\n    function onKey"), "      .then(data => {\n        dispatch({ type: 'loaded', tasks: data })\n      })\n", ...B('A3', 1, 0.1));
board.lines(board.before("  useEffect(() => {\n    function onKey"), '  }, [boardId])\n\n', ...B('A3', 2, 0.4, 0.8));
const saveS2 = saveAt(board, mid('A5', 0, 0.2), BOARD_S2, 's2');

board.lines(board.before('export function Board() {'), "type FetchStatus = 'loading' | 'ready' | 'error'\n\n", ...B('A7', 1, 0.18, 0.42));
board.lines(board.after("useState<BoardId>('work')\n"), '  const [fetchStatus, setFetchStatus] =\n    useState<FetchStatus>(\'loading\')\n', ...B('A7', 1, 0.45, 0.99));
board.lines(board.before('      })\n  }, [boardId])'), "        setFetchStatus('ready')\n", ...B('A8', 0, 0.35));
board.lines(board.after('    setBoardId(id)\n'), "    setFetchStatus('loading')\n", ...B('A8', 1, 0.6));
board.lines(board.before('      <Panel>'), "      {fetchStatus === 'loading' && <p>Loading…</p>}\n", ...B('A9', 0, 0.2, 0.98));
// review r1 S4: b0 no longer mentions the constant, so `const ready` is typed in b1 ("only when the data is ready")
board.lines(board.after('  const selected = tasks.find(t => t.id === selectedId)\n'), "  const ready = fetchStatus === 'ready'\n", ...B('A9', 1, 0.03, 0.5));
board.add(board.before('COLUMNS.map('), 'ready && ', mid('A9', 1, 0.6), E('A9', 1));
const saveS3 = saveAt(board, mid('A10', 0, 0.1), BOARD_S3, 's3');

const tabApiA11 = at('A11', 0);
api.replace('Promise<Task[]>(resolve =>', 'Promise<Task[]>((resolve, reject) =>', mid('A11', 1, 0.05), mid('A11', 1, 0.3));
api.lines(api.after('    setTimeout(() => {\n'), "      if (!navigator.onLine) {\n        console.log('server: failed', boardId)\n        reject(new Error('You are offline'))\n        return\n      }\n", ...B('A11', 1, 0.32, 0.93));
const saveApi4 = saveAt(api, mid('A11', 1, 0.97), API_S4, 's4');
const tabBoardA12 = at('A12', 0);
board.lines(board.after("        setFetchStatus('ready')\n      })\n"), "      .catch(() => setFetchStatus('error'))\n", ...B('A12', 0, 0.3));
board.lines(board.after("    useState<FetchStatus>('loading')\n"), '  const [attempt, setAttempt] = useState(0)\n', ...B('A12', 1, 0.45, 0.8));
board.add(board.after('}, [boardId'), ', attempt', mid('A12', 1, 0.83), E('A12', 1));
board.lines(board.after("    setFetchStatus('loading')\n  }\n\n"), "  function retry() {\n    setFetchStatus('loading')\n    setAttempt(a => a + 1)\n  }\n\n", ...B('A12', 2, 0.03, 0.88));
board.lines(board.after("      {fetchStatus === 'loading' && <p>Loading…</p>}\n"),
  "      {fetchStatus === 'error' && (\n        <p>\n          Could not load the board.{' '}\n          <button onClick={retry}>Retry</button>\n        </p>\n      )}\n",
  ...B('A13', 0, 0.03, 0.80));
const saveS4 = saveAt(board, mid('A13', 0, 0.84), BOARD_S4, 's4');

// ---------- Chapter 2 (s5)
board.lines(board.before('    fetchTasks(boardId)\n'), '    let ignore = false\n', ...B('B5', 0, 0.3));
board.lines(board.before("        dispatch({ type: 'loaded'"), '        if (ignore) return\n', ...B('B5', 1, 0.05, 0.3));
board.replace("      .catch(() => setFetchStatus('error'))\n", "      .catch(() => {\n        if (ignore) return\n        setFetchStatus('error')\n      })\n", mid('B5', 1, 0.33), E('B5', 1));
board.lines(board.before('  }, [boardId, attempt])'), '    return () => {\n      ignore = true\n    }\n', ...B('B5', 2, 0.05, 0.75));
const saveS5 = saveAt(board, mid('B5', 2, 0.85), BOARD_S5, 's5');
// the demo (B8–B8R): a temporary log in the cleanup, saved (= BOARD_X, the captured file), then deleted and saved (= s5 again)
board.lines(board.after('      ignore = true\n'), "      console.log('cleanup', boardId)\n", ...B('B8', 0, 0.55, 0.95));
const saveX = saveAt(board, mid('B8', 1, 0.84), BOARD_X, 'x-cleanup');
board.replace("      console.log('cleanup', boardId)\n", '', mid('B8R', 2, 0.35), mid('B8R', 2, 0.6));
const saveS5b = saveAt(board, mid('B8R', 2, 0.72), BOARD_S5, 's5 (log deleted)');

// ---------- Chapter 3 (s6)
const tabApiC2 = at('C3', 0);
api.replace('boardId: BoardId) {', '\n  boardId: BoardId,\n  signal: AbortSignal,\n) {', mid('C3', 0, 0.1), mid('C3', 0, 0.98));
api.add(api.before('setTimeout(() => {'), 'const timer = ', mid('C3', 1, 0.05), mid('C3', 1, 0.2));
api.lines(api.before('  })\n}\n'), "    signal.onabort = () => {\n      clearTimeout(timer)\n      console.log('server: cancelled', boardId)\n      reject(signal.reason)\n    }\n", ...B('C3', 1, 0.25, 0.98));
api.lines(api.after('    const timer = setTimeout(() => {\n'), '      signal.onabort = null\n', ...B('C4', 0, 0.4, 0.85));
const saveApi6 = saveAt(api, mid('C4', 0, 0.87), API_S6, 's6');
const tabBoardC4 = at('C4', 1);
board.replace('let ignore = false', 'const controller = new AbortController()', mid('C4', 1, 0.15), mid('C4', 1, 0.88));
board.add(board.after('fetchTasks(boardId'), ', controller.signal', mid('C4', 2, 0.05), mid('C4', 2, 0.45));
board.replace('ignore = true', 'controller.abort()', mid('C4', 2, 0.55), E('C4', 2));
board.replace('        if (ignore) return\n', '', mid('C5', 0, 0.6), mid('C5', 0, 0.95));
board.replace('ignore) return', 'controller.signal.aborted) return', mid('C5', 2, 0.15), mid('C5', 2, 0.75));
const saveS6 = saveAt(board, mid('C5', 2, 0.88), BOARD_S6, 's6');

// ---------- Chapter 4 (s7, s8)
const SUMMARY = '\nfunction BoardSummary({ boardId }: {\n  boardId: BoardId\n}) {\n  const [count, setCount] =\n    useState<number | null>(null)\n\n';
board.lines(board.text().length, SUMMARY, ...B('D2', 0, 0.08, 0.99));
board.lines(board.text().length, '  useEffect(() => {\n    const controller = new AbortController()\n    fetchTasks(boardId, controller.signal)\n', ...B('D2', 1, 0.15, 0.99));
board.lines(board.text().length, '      .then(data => setCount(data.length))\n      .catch(() => {})\n    return () => {\n      controller.abort()\n    }\n  }, [boardId])\n\n', ...B('D2', 2, 0.02, 0.99));
board.lines(board.text().length, "  return <p>Summary: {count ?? '…'} tasks</p>\n}\n", ...B('D2', 3, 0.45));
board.lines(board.after('      <h1>Tasklane: {boardId}</h1>\n'), '      <BoardSummary boardId={boardId} />\n', ...B('D3', 0, 0.2, 0.75));
const saveS7 = saveAt(board, mid('D3', 0, 0.85), BOARD_S7, 's7');
board.replace('      <BoardSummary boardId={boardId} />\n', '', mid('D8', 0, 0.5), mid('D8', 0, 0.62));
board.replace(board.text().slice(board.text().indexOf('\nfunction BoardSummary')), '', mid('D8', 0, 0.66), mid('D8', 0, 0.82));
const saveS8 = saveAt(board, mid('D8', 0, 0.9), BOARD_S8, 's8');
export const E07_SPEED = SPEED;

// ---------- tabs and the active file
const tabApiO2 = mid('O2', 1, 0.45);
const ACTIVE: [number, FileKey][] = ([
  [0, 'board'], [tabApiO2, 'api'], [tabBoardO6, 'board'], [tabRed, 'red'], [tabBoardA3, 'board'],
  [tabApiA11, 'api'], [tabBoardA12, 'board'], [tabApiC2, 'api'], [tabBoardC4, 'board'],
] as [number, FileKey][]).sort((a, b) => a[0] - b[0]);
const activeAt = (f: number) => current(ACTIVE, f, 'board' as FileKey);
const FB: Record<FileKey, ReturnType<typeof builder>> = {board, api, red};
const view = (k: FileKey, f: number) => stagesAt(FB[k].base, FB[k].list, f);
const lineIn = (t: string, needle: string, nth = 0) => {
  let i = -1;
  for (let k = 0; k <= nth; k++) i = t.indexOf(needle, i + 1);
  if (i < 0) throw new Error(`E07: "${needle}" not in the file at that moment`);
  return t.slice(0, i).split('\n').length;
};

// ---------- code focus (one band at a time)
type CF = {k: FileKey; from: number; to: number; v: [number, number]};
const CODE_FOCUS: CF[] = [];
const hl = (k: FileKey, id: string, b: number, a: string, z?: string, f0 = 0, f1 = 1) => {
  const from = mid(id, b, f0);
  const to = f1 >= 1 ? beatEnd(id, b) : mid(id, b, f1);
  const t = view(k, from).text;
  CODE_FOCUS.push({k, from, to, v: [lineIn(t, a), lineIn(t, z ?? a)]});
};
hl('board', 'O2', 0, 'function loadTasks', 'return saved ?', 0.1, 0.5);
hl('board', 'O2', 0, 'localStorage.setItem', undefined, 0.6, 1);
hl('api', 'O4', 0, 'const DELAY');
hl('board', 'A1', 2, 'document.title', undefined, 0, 0.8);
hl('red', 'A2B', 1, 'const unhandled: never', undefined, 0, 0.55);
hl('board', 'A3B', 0, '    fetchTasks(boardId)');
hl('board', 'A3B', 1, '      .then(data => {', undefined, 0, 0.8);
hl('board', 'A8', 2, 'function chooseBoard', "    setFetchStatus('loading')\n  }");
hl('board', 'A15', 0, 'const [fetchStatus', "useState<FetchStatus>('loading')", 0.27, 0.45);
hl('board', 'A15', 0, 'function chooseBoard', "    setFetchStatus('loading')\n  }", 0.46, 0.58);
hl('board', 'A15', 0, '    fetchTasks(boardId)', '  }, [boardId, attempt])', 0.6, 0.97);
hl('board', 'B4', 0, '  }, [boardId, attempt])');
hl('board', 'B6', 0, '    let ignore = false');
hl('board', 'B6', 1, '        if (ignore) return');
hl('board', 'B6', 2, '    return () => {\n      ignore', '      ignore = true');
// B9 recap (52 words): sentence 2 at 16/52, sentence 3 at 25/52, sentence 4 at 42/52 (word shares: PROVISIONAL, re-check on the voice)
hl('board', 'B9', 0, '    let ignore = false', undefined, 0.31, 0.48);
hl('board', 'B9', 0, '      ignore = true', undefined, 0.48, 0.8);
hl('board', 'B9', 0, '        if (ignore) return', undefined, 0.8, 0.97);
hl('board', 'C1', 1, '        if (ignore) return');
hl('api', 'C3', 2, 'reject(signal.reason)');
hl('board', 'C4B', 0, 'new AbortController()');
hl('board', 'C5', 1, '      .catch(() => {', "        setFetchStatus('error')\n      })");
hl('board', 'C9', 0, '      controller.abort()', undefined, 0.02, 0.3);
hl('board', 'C9', 0, '    fetchTasks(boardId, controller.signal)', undefined, 0.3, 0.55);
hl('board', 'C9', 0, 'if (controller.signal.aborted)', undefined, 0.72, 0.97);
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
    [at('D1', 1) + 20, LB(at('D1', 1), 'export function Board') + 200], // to the end of the file (clamped below)
    [at('Z1', 0), LB(at('Z1', 0), '    fetchTasks(boardId')],
  ]),
  api: scrollFor('api', [[mid('O2', 1, 0.5), 1]]),
  red: scrollFor('red', [[at('A2B', 0) + 2, 6]]),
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
  red: {path: 'src/tasksReducer.ts', name: 'tasksReducer.ts'},
};

// =====================================================================================================================
// Browser: real screenshots (content column), the console docked under the page from A4, filtered on "server"
// =====================================================================================================================
const BR_SPLIT = rectOf('split', 'browser');
const VIEW: Rect = {x: 350, y: 0, w: 580, h: 420};
const CONSOLE_H = 320;
const SHOT = (n: string) => `lessons/E07/${n}.png`;
const consoleOpen = mid('A4', 0, 0.15);
/** Chapter 4 needs eight console rows (two components, Strict Mode): the console grows while the summary is on screen. */
const CONSOLE_TALL = 420;
const panelH = (f: number) => CONSOLE_H + (CONSOLE_TALL - CONSOLE_H) * glide([[0, 0], [at('D3', 1) - 14, 1], [at('D5', 0), 0]], f, 14);
/** From D6 on the console has nothing more to say: it closes, so the whole To do column (with the added task) shows. */
const consoleClose = at('D6', 0);
const consoleH = (f: number) =>
  f < consoleOpen ? 0 : panelH(f) * (1 - Math.pow(1 - prog(f, consoleOpen, consoleOpen + 12), 3)) * (1 - prog(f, consoleClose, consoleClose + 12));
const filterFrom = mid('A4', 0, 0.55);
/** B8 b1: the filter becomes a pattern (Chrome's /regex/ filter) so the temporary cleanup lines show too; it stays for the episode. */
const FILTER2 = '/server|cleanup/';
const filter2From = mid('B8', 1, 0.45);
const filterText = (f: number) =>
  f < filterFrom ? '' : f < filter2From ? 'server'.slice(0, Math.min(6, Math.floor((f - filterFrom) / 3) + 1)) : FILTER2.slice(0, Math.min(FILTER2.length, Math.floor((f - filter2From) / 2) + 1));
/** Chrome: text between slashes is a regular expression; anything else (also a half-typed pattern) matches as plain text. */
const passes = (q: string, t: string) => {
  const m = /^\/(.+)\/$/.exec(q);
  return m ? new RegExp(m[1]).test(t) : t.includes(q);
};

const SHOTS: [number, string][] = [[0, 'e7-s0-start']];
const CLEARS: number[] = [];
const RELOADS: number[] = [];
const shotAt = (f: number, name: string) => {
  SHOTS.push([f, name]);
  return f;
};
/** A click at `f`, then the captured shots at their real milliseconds after it. */
const clickThen = (f: number, ...names: string[]) => {
  for (const n of names) shotAt(f + Math.max(2, after(n)), n);
  return f;
};
const reloadAt = (f: number, ...names: string[]) => {
  RELOADS.push(f);
  for (const n of names) shotAt(f + Math.max(4, after(n)), n);
  return f;
};
shotAt(saveS1 + 14, 'e7-s1-saved');
const clickHomeO7 = clickThen(mid('O7', 1, 0.08), 'e7-s1-home');
const clickWorkO7 = clickThen(mid('O7', 1, 0.86), 'e7-s1-work');
shotAt(saveS2 + 14, 'e7-s2-saved');
const reloadA5B = reloadAt(mid('A5B', 0, 0.7), 'e7-s2-reload-early', 'e7-s2-reload');
const clickHomeA6 = clickThen(mid('A6', 0, 0.3), 'e7-s2-home-wait', 'e7-s2-home'); // on "Click Home"; b1 says it afterwards (past tense)
shotAt(saveS3 + 14, 'e7-s3-saved');
const clickHomeA10 = clickThen(at('A10', 1) - 20, 'e7-s3-home-loading', 'e7-s3-home');
const clickWorkA10 = clickThen(mid('A10', 2, 0.1), 'e7-s3-work-loading', 'e7-s3-work');
shotAt(saveS4 + 14, 'e7-s4-saved');
const clickHomeA13 = clickThen(mid('A13', 2, 0.1), 'e7-s4-home-loading', 'e7-s4-error');
const retryA14a = clickThen(mid('A14', 0, 0.1), 'e7-s4-retry-loading', 'e7-s4-retry-error');
const retryA14b = clickThen(mid('A14', 1, 0.55), 'e7-s4-retry2-loading', 'e7-s4-retry-ok');
const clickWorkB1 = clickThen(mid('B1', 1, 0.08), 'e7-s4-work-loading', 'e7-s4-work');
const clearB1 = mid('B1', 1, 0.4);
CLEARS.push(clearB1);
const raceB2 = mid('B2', 0, 0.15); // on "Home, then Work."; b1 says what happened afterwards (past tense)
clickThen(raceB2, 'e7-s4-race-early', 'e7-s4-race-late');
shotAt(saveS5 + 14, 'e7-s5-saved');
const clearB7 = mid('B7', 0, 0.5);
CLEARS.push(clearB7);
const raceB7 = mid('B7', 0, 0.75);
clickThen(raceB7, 'e7-s5-race-early', 'e7-s5-race-late');
// the demo: save with the log (nothing new in the filtered console), clear, race, reload, delete + save (real run x-cleanup-*)
shotAt(saveX + 14, 'x-cleanup-saved');
const clearB8P = mid('B8P', 0, 0.2);
CLEARS.push(clearB8P);
const raceB8A = mid('B8A', 0, 0.15);
clickThen(raceB8A, 'x-cleanup-race-early', 'x-cleanup-race-late');
const reloadB8R = reloadAt(mid('B8R', 0, 0.84), 'x-cleanup-reload-early', 'x-cleanup-reload');
shotAt(saveS5b + 14, 'x-cleanup-removed');
shotAt(saveS6 + 14, 'e7-s6-saved');
const clearC6 = mid('C6', 0, 0.08);
CLEARS.push(clearC6);
const reloadC7 = reloadAt(mid('C7', 0, 0.3), 'e7-s6-reload-early', 'e7-s6-reload');
const clearC8 = mid('C8', 0, 0.15);
CLEARS.push(clearC8);
const raceC8 = mid('C8', 0, 0.55);
clickThen(raceC8, 'e7-s6-race-early', 'e7-s6-race');
shotAt(saveS7 + 14, 'e7-s7-saved');
const clearD3 = mid('D3', 1, 0.08);
CLEARS.push(clearD3);
const reloadD4 = reloadAt(mid('D4', 0, 0.3), 'e7-s7-reload-early', 'e7-s7-reload');
const clickHomeD5 = clickThen(mid('D5', 0, 0.02), 'e7-s7-home-loading', 'e7-s7-home');
const clickWorkD5 = clickThen(Math.max(clickHomeD5 + after('e7-s7-home') + 12, mid('D5', 0, 0.5) - after('e7-s7-work-again')), 'e7-s7-work-again', 'e7-s7-work');
const clickBoxD6 = mid('D6', 0, 0.3);
for (let i = 1; i <= 15; i++) shotAt(Math.round(mid('D6', 0, 0.38) + ((mid('D6', 0, 0.86) - mid('D6', 0, 0.38)) * i) / 15.3), `e7-s7-type-${String(i).padStart(2, '0')}`);
const clickAddD6 = clickThen(mid('D6', 0, 0.94), 'e7-s7-added');
shotAt(saveS8 + 14, 'e7-s8-saved');
SHOTS.sort((a, b) => a[0] - b[0]);
if (SHOTS.some(([t, n], i) => i > 0 && t === SHOTS[i - 1][0] && n !== SHOTS[i - 1][1])) throw new Error('E07: two shots at one frame');

const shotState = (f: number) => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (f >= SHOTS[k][0]) i = k;
  const [t, name] = SHOTS[i];
  return {name, shot: SHOT(name), swapAt: i > 0 ? t : undefined, prevShot: i > 0 ? SHOT(SHOTS[i - 1][1]) : null};
};
const reloading = (f: number) => RELOADS.some((r) => f >= r && f < r + 4);

// ---------- the console: REAL captured messages, grouped like Chrome, then filtered on "server" (the filter box, from A4)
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
  {from: at('A5', 1), to: at('A5', 2), text: 'server: GET work'},
  {from: at('A5', 2), to: at('A5B', 0), text: 'server: answered work'},
  {from: at('A5B', 1), to: at('A6', 0), text: 'server: GET work', text2: 'server: answered work'},
  {from: mid('B2', 2, 0.55), to: mid('B2', 2, 0.8), text: 'server: answered work'},
  {from: mid('B2', 2, 0.8), to: at('B3D', 0), text: 'server: answered home'},
  {from: at('B7', 2), to: at('B8', 0), text: 'server: answered home'},
  {from: at('B8A', 1), to: at('B8A', 2), text: 'server: GET home', text2: 'server: GET work'},
  {from: at('B8A', 2), to: at('B8R', 0), text: 'server: answered home'},
  {from: at('B8R', 1), to: mid('B8R', 1, 0.42), text: 'server: GET work'},
  {from: mid('B8R', 1, 0.42), to: at('B8R', 2), text: 'server: answered work'},
  {from: at('C7', 1), to: mid('C7', 1, 0.5), text: 'server: GET work', pick: [0], text2: 'server: cancelled work'},
  {from: mid('C7', 1, 0.5), to: at('C7', 2), text: 'server: GET work', pick: [1], text2: 'server: answered work'},
  {from: at('C7', 2), to: at('C8', 0), text: 'server: cancelled work'},
  {from: mid('C8', 1, 0.5), to: at('C9', 0), text: 'server: GET home', text2: 'server: cancelled home'},
  {from: at('D4', 1), to: at('D4', 2), text: 'server: answered work'},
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
    const j = all.findIndex((r, i) => i > a && r.text === s.text2);
    const last = all.map((r, i) => (r.text === s.text2 ? i : -1)).filter((i) => i >= 0);
    z = Math.max(z, s.pick ? j : Math.max(...last, z));
  }
  if (z < a) [a, z] = [z, a];
  return [a, z];
};

// ---------- browser focus boxes: element rects of the screenshot on screen (e7-browser.json)
const R = (shot: string) => RECTS[shot] ?? {};
const none: Rect = {x: 0, y: 0, w: 0, h: 0};
const clampX = (r: Rect): Rect => {
  const x0 = Math.max(r.x, VIEW.x + 4);
  const x1 = Math.min(r.x + r.w, VIEW.x + VIEW.w - 4);
  return {x: x0, y: r.y, w: Math.max(0, x1 - x0), h: r.h};
};
const btnR = (shot: string, label: string, nth = 0): Rect => ((R(shot).buttons ?? []) as (Rect & {text: string})[]).filter((b) => b.text.trim().startsWith(label))[nth] ?? none;
const pR = (shot: string, start: string): Rect => ((R(shot).ps ?? []) as (Rect & {text: string})[]).find((p) => p.text.startsWith(start)) ?? none;
const h1R = (shot: string): Rect => ((R(shot).h1 ?? [])[0] as Rect) ?? none;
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
const both = (a: Rect, b: Rect): Rect => {
  const x0 = Math.min(a.x, b.x), y0 = Math.min(a.y, b.y);
  return {x: x0, y: y0, w: Math.max(a.x + a.w, b.x + b.w) - x0, h: Math.max(a.y + a.h, b.y + b.h) - y0};
};
const BROWSER_FOCUS: Span<Rect>[] = [
  {from: saveS1 + 24, to: mid('O7', 0, 0.6), v: clampX(h1R('e7-s1-saved'))},
  {from: mid('O7', 0, 0.6), to: at('O7', 1), v: both(btnR('e7-s1-saved', 'Work'), btnR('e7-s1-saved', 'Home'))},
  {from: clickHomeO7 + 14, to: clickWorkO7 - 6, v: listR('e7-s1-home')},
  {from: clickHomeA6 + 14, to: clickHomeA6 + after('e7-s2-home'), v: listR('e7-s2-home-wait')},
  {from: clickHomeA6 + after('e7-s2-home'), to: at('A6', 2), v: listR('e7-s2-home')},
  {from: at('A10', 1) + 6, to: at('A10', 2), v: listR('e7-s3-home')},
  {from: clickHomeA13 + after('e7-s4-error') + 6, to: mid('A13', 2, 0.53), v: clampX(pR('e7-s4-error', 'Could not'))},
  {from: mid('A13', 2, 0.53), to: at('A14', 0), v: clampX(pR('e7-s4-error', '0 of 3'))},
  {from: Math.max(at('B2', 1), raceB2 + after('e7-s4-race-late') + 6), to: mid('B2', 2, 0.5), v: listR('e7-s4-race-late')},
  {from: at('B7', 0), to: clearB7 - 4, v: listR('e7-s5-saved')},
  {from: at('B7', 1), to: at('B7', 2), v: listR('e7-s5-race-late')},
  {from: at('C8', 1), to: mid('C8', 1, 0.5), v: listR('e7-s6-race')},
  {from: at('D1', 1), to: mid('D1', 1, 0.5), v: clampX(h1R('e7-s6-race'))},
  {from: saveS7 + 24, to: at('D3', 1), v: clampX(pR('e7-s7-saved', 'Summary'))},
  {from: at('D4', 2), to: mid('D4', 2, 0.5), v: clampX(pR('e7-s7-reload', 'Summary'))},
  {from: mid('D4', 2, 0.5), to: at('D5', 0), v: listR('e7-s7-reload')},
  {from: at('D5', 1), to: at('D6', 0), v: listR('e7-s7-work')},
  {from: at('D6', 1), to: mid('D6', 1, 0.55), v: clampX(pR('e7-s7-added', '0 of 4'))},
  {from: mid('D6', 1, 0.55), to: at('D6', 2), v: clampX(pR('e7-s7-added', 'Summary'))},
  {from: at('D6', 2), to: mid('D6', 2, 0.5), v: clampX(pR('e7-s7-added', 'Summary'))},
  {from: mid('D6', 2, 0.5), to: at('D7D', 0), v: listR('e7-s7-added', 1000)},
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
const clearBtnAt = (h: number) => ({x: BR_SPLIT.x + 30, y: BR_SPLIT.y + BR_SPLIT.h - h + CONSOLE_TABS_H + CONSOLE_BAR_H / 2});
const clearBtn = clearBtnAt(CONSOLE_H);
const go = (atF: number, to: {x: number; y: number}, arrive: number, click = false): PointerMove => ({at: atF, x: to.x + 4, y: to.y + 6, dur: Math.max(4, arrive - atF), click});
const rest = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 30});
const hide = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 1, hide: true});
const show = (f: number, x = 1700, y = 700): PointerMove => ({at: f, x, y, dur: 1});
const near = (r: Rect, dx = 60, dy = 30) => ({x: centre(r).x + dx, y: centre(r).y + dy});
const HOME = btnR('e7-s1-saved', 'Home');
const WORK = btnR('e7-s1-saved', 'Work');
const HOME7 = btnR('e7-s7-saved', 'Home');
const WORK7 = btnR('e7-s7-saved', 'Work');
const RETRY = btnR('e7-s4-error', 'Retry');
const ADDBOX = (((R('e7-s7-work').inputs ?? []) as (Rect & {type: string; ph: string})[]).find((i) => i.type === 'text' && !i.ph) ?? none);
const ADDBTN = btnR('e7-s7-type-15', 'Add');
const ADDRESS = {x: BR_SPLIT.x + 300, y: BR_SPLIT.y + 82};
const POINTER: PointerMove[] = [
  {at: 6, x: 1700, y: 930, dur: 1},
  {at: at('O1', 0) + 12, x: 1500, y: 520, dur: 120},
  {at: at('O1', 1) + 6, x: REST.x, y: REST.y, dur: 90},
  hide(at('O2', 0)),
  show(at('O7', 1)),
  go(at('O7', 1) + 1, centre(HOME), clickHomeO7, true),
  go(clickWorkO7 - 20, centre(WORK), clickWorkO7, true),
  rest(clickWorkO7 + 12),
  hide(at('A1', 0)),
  show(at('A4', 1)),
  go(at('A4', 1) + 1, {x: BR_SPLIT.x + 520, y: BR_SPLIT.y + BR_SPLIT.h - CONSOLE_H + 160}, at('A4', 1) + 40),
  hide(at('A5', 1)),
  show(at('A6', 0)),
  go(at('A6', 0) + 1, centre(HOME), clickHomeA6, true),
  rest(clickHomeA6 + 12),
  hide(at('A7', 0)),
  show(at('A10', 0)),
  go(at('A10', 0) + 1, centre(HOME), clickHomeA10, true),
  rest(clickHomeA10 + 12),
  go(at('A10', 2), centre(WORK), clickWorkA10, true),
  rest(clickWorkA10 + 12),
  hide(at('A11', 0)),
  show(at('A13', 2)),
  go(at('A13', 2) + 1, centre(HOME), clickHomeA13, true),
  go(clickHomeA13 + after('e7-s4-error') + 6, near(RETRY, 50, 20), clickHomeA13 + after('e7-s4-error') + 30),
  go(at('A14', 0), centre(RETRY), retryA14a, true),
  go(retryA14a + after('e7-s4-retry-error') + 6, near(RETRY, 50, 20), retryA14a + after('e7-s4-retry-error') + 30),
  go(mid('A14', 1, 0.4), centre(RETRY), retryA14b, true),
  rest(retryA14b + 12),
  hide(at('A15', 0)),
  show(at('B1', 1)),
  go(at('B1', 1) + 1, centre(WORK), clickWorkB1, true),
  go(clickWorkB1 + 6, clearBtn, clearB1, true),
  go(clearB1 + 8, near(HOME, 40, 26), clearB1 + 40),
  go(at('B1', 2), centre(HOME), at('B1', 2) + 30),
  go(raceB2 - 8, centre(HOME), raceB2, true),
  go(raceB2 + 1, centre(WORK), raceB2 + MS(100), true),
  rest(raceB2 + 40),
  hide(at('B3D', 0)),
  show(at('B7', 0)),
  go(at('B7', 0) + 1, clearBtn, clearB7, true),
  go(clearB7 + 4, centre(HOME), raceB7, true),
  go(raceB7 + 1, centre(WORK), raceB7 + MS(100), true),
  rest(raceB7 + 40),
  hide(at('B8', 0)),
  show(at('B8P', 0)),
  go(at('B8P', 0) + 1, clearBtn, clearB8P, true),
  go(clearB8P + 8, near(HOME, 40, 26), clearB8P + 40),
  go(at('B8P', 1), centre(HOME), at('B8P', 1) + 30),
  go(raceB8A - 8, centre(HOME), raceB8A, true),
  go(raceB8A + 1, centre(WORK), raceB8A + MS(100), true),
  rest(raceB8A + 40),
  go(at('B8R', 0), ADDRESS, reloadB8R),
  rest(reloadB8R + 20),
  hide(at('B8R', 2)),
  show(at('C6', 0)),
  go(at('C6', 0) + 1, clearBtn, clearC6, true),
  go(clearC6 + 8, ADDRESS, clearC6 + 40),
  rest(reloadC7 + 20),
  go(at('C8', 0) + 1, clearBtn, clearC8, true),
  go(clearC8 + 4, centre(HOME), raceC8, true),
  go(raceC8 + 1, centre(WORK), raceC8 + MS(100), true),
  rest(raceC8 + 40),
  hide(at('C9', 0)),
  show(at('D3', 1)),
  go(at('D3', 1) + 1, clearBtnAt(CONSOLE_TALL), clearD3, true),
  go(clearD3 + 8, ADDRESS, clearD3 + 40),
  rest(reloadD4 + 20),
  go(at('D5', 0), centre(HOME7), clickHomeD5, true),
  go(clickWorkD5 - 16, centre(WORK7), clickWorkD5, true),
  rest(clickWorkD5 + 14),
  go(at('D6', 0), centre({...ADDBOX, w: ADDBOX.w * 0.6}), clickBoxD6, true),
  go(mid('D6', 0, 0.88), centre(ADDBTN), clickAddD6, true),
  rest(clickAddD6 + 14),
  hide(at('D7D', 0)),
];

// =====================================================================================================================
// The one label (checkpoint names are in the description, never on screen: FORMAT-CODEALONG §4)
// =====================================================================================================================
const LABELS: Span<string>[] = [
  {from: at('O1', 0), to: at('O1', 1), v: 'Setup · Two boards and a fake server'},
  {from: at('A1', 0), to: at('A1', 1), v: 'Chapter 1 · Loading and error states'},
  {from: at('A4', 0), to: mid('A4', 0, 0.55), v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: at('A5B', 0), to: at('A5B', 1), v: '⌘ R   /   Ctrl + R'},
  {from: at('A13', 1), to: at('A13', 2), v: 'Network  ›  No throttling ▾  ›  Offline'},
  {from: at('A14', 1), to: mid('A14', 1, 0.5), v: 'Network  ›  Offline ▾  ›  No throttling'},
  {from: at('B1', 0), to: at('B1', 1), v: 'Chapter 2 · Race conditions'},
  {from: at('C1', 0), to: at('C1', 1), v: 'Chapter 3 · Cancel with AbortController'},
  {from: at('D1', 0), to: at('D1', 1), v: "Chapter 4 · What this still doesn't do"},
];
// ---------- predict prompts (owner 2026-12-23, as E01/E02): "Pause the video and think about it." + a 1.5 s hold, with ONE label
// from that sentence until the answer beat (the next scene's first beat). It wins over any other label in that span. It is
// counted back from the answer beat's start (E01 G8 r2 S5): prompt speech + tail + lead ≈ 2.75 s, plus the hold, plus 0.5 s
// so the label lands in the pause after "…?", before "Pause the video". The list = script.json "pauses" (script_src.py).
const PAUSE_LABEL = '⏸  Pause and think';
const PROMPT_TO_ANSWER_S = 2.75;
const PROMPT_LEAD_S = 0.5;
const PAUSE_HOLD_S = 1.5;
const PAUSE_AT: [string, number, string][] = [['A4', 1, 'A5'], ['B1', 2, 'B2'], ['B8P', 1, 'B8A'], ['C6', 0, 'C7'], ['D3', 1, 'D4']];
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
const MODES: [number, Mode][] = [[0, 'split']];

// ---------- full-screen diagrams (B3D, C2D, D7D): parts appear on the scene's beats; solid background; fade in at the scene start,
// out only after the speech ("Back to the code"), so the last part is fully visible for its whole beat
const TAIL = 18; // frames of silence after a scene's speech (0.6 s, build_lesson_audio.py / script_src.py)
const DIAGRAMS: {id: string; C: typeof TimelineDiagram}[] = [
  {id: 'B3D', C: TimelineDiagram},
  {id: 'C2D', C: AbortDiagram},
  {id: 'D7D', C: CacheDiagram},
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
      episode="React series · Episode 7"
      title="Fetching in an effect"
      points={['How to show loading and error states', 'Why an old answer can beat a new one', "Cancelling requests, and what effects can't do"]}
      at={[at('S1', 0), at('S1', 1), at('S1', 2), at('S1', 3)]} // each point on the beat that says it
      out={end('S1') - 12}
    />
  );
};

export const E07: React.FC = () => {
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
    ...(f >= tabApiO2 ? [{...FILE.api, dirty: dirtyAt('api', f)}] : []),
    ...(f >= tabRed ? [{...FILE.red, dirty: dirtyAt('red', f)}] : []),
  ];
  return (
    <Desk>
      {!timing.provisional && <Audio src={staticFile('lessons/E07/voice.wav')} />}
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
            focus={codeFocus(k, f)}
            cursor={caretOn(k, f) ? v.cursor : null}
            selection={v.selection}
            typing={!!v.typing}
            breadcrumb={`src  ›  ${FILE[k].name}`}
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
      {f >= end('S1') - 12 ? <Pointer moves={POINTER} f={f} /> : null /* not over the title card */}
      <Diagram />
      <Opening />
      {lab ? <Label text={lab.text} opacity={lab.opacity} /> : null}
    </Desk>
  );
};
