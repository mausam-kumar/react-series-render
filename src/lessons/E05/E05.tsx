/**
 * E05 · "Structuring state" (code-along, Part 1, Episode 5; 4 chapters + a short opening).
 * Script: lessons/E05/script.json (source: script_src.py). Format rules: production/FORMAT-CODEALONG.md. Kit: ../../codealong.
 *
 * Timing: ./timing.json, the shape build_lesson_audio.py writes. Until the voice exists it is an ESTIMATE (word counts at
 * 155 wpm + marked holds); the builder overwrites it and everything below follows, because every screen action is placed on
 * a beat: at(scene, beat) or mid(scene, beat, fraction).
 *
 * Facts: the browser shows real screenshots (lessons/E05/captures/e5-*.png: Chrome 158, React 19.3.1, vite 8.4.4, Strict
 * Mode on, 1280×1200) and the terminal panel shows the real `npx tsc -b` output of the same run (TSC in files.gen.ts).
 * The code is the real step files: every save is checked to equal make_steps.py's text for that file (checkStages), so the
 * screen always ends on what the viewer has. The project has one file per component (from E04), so each file has its own
 * stage list, tab and scroll.
 *
 * 2026-12-24, the E01 treatment (lessons/E05/NOTES.md): S1 is the opening title card (kit TitleCard), O1 a short lead-in (the
 * old "E05 · Structuring state" label is gone); predict questions end with the pause prompt (one "⏸  Pause and think" label from
 * that sentence until the answer, PAUSES below; 1.5 s hold); two full-screen diagrams (./Diagrams.tsx: C5D, D1D); the depth demo
 * D11B–D11F: a temporary log in the reducer, the DevTools console with the REAL captured rows (CONSOLE in files.gen.ts), then
 * the log is deleted again (save x2-nolog = v14's text, checked like every save).
 */
import React from 'react';
import {Audio, staticFile, useCurrentFrame} from 'remotion';
import {
  BrowserWindow,
  CONSOLE_BAR_H,
  CONSOLE_ROW_H,
  CONSOLE_TABS_H,
  ConsolePanel,
  ConsoleRow,
  Desk,
  TitleCard,
  groupConsole,
  EditorWindow,
  K,
  Label,
  Mode,
  Place,
  Pointer,
  PointerMove,
  Rect,
  SIDEBAR_W,
  SIZE,
  Span,
  Stage,
  TermStep,
  TLine,
  TreeItem,
  TreeMenu,
  active,
  applyStage,
  checkStages,
  fade,
  glide,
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
import * as FILES from './files.gen';
import {LiftDiagram, ReducerDiagram} from './Diagrams';

const G = FILES as Record<string, unknown>;
const RECTS = (G.RECTS ?? {}) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const TSC = (G.TSC ?? {}) as Record<string, string>;
const CONSOLE = (G.CONSOLE ?? {}) as Record<string, {type: string; text: string}[]>;
const {FILES_S0, SAVES} = FILES;

const timing = timingJson as unknown as {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
export const E05_TOTAL = timing.total;
const {at, mid, beatEnd, end, scene} = makeClock(timing);
const E = (id: string, b: number) => beatEnd(id, b) - 4;
const B = (id: string, b: number, a = 0.05, z = 0.95): [number, number] => [mid(id, b, a), mid(id, b, z)];

// =====================================================================================================================
// The files: one stage list per file, each save checked against make_steps.py's text for that file
// =====================================================================================================================
const P = {board: 'src/Board.tsx', tasks: 'src/tasks.ts', list: 'src/TaskList.tsx', card: 'src/TaskCard.tsx', filter: 'src/FilterBar.tsx', reducer: 'src/tasksReducer.ts'};
type Doc = {base: string; stages: Stage[]; text: string; saves: number[]};
const docs: Record<string, Doc> = {};
const doc = (p: string): Doc => (docs[p] ??= {base: (FILES_S0 as Record<string, string>)[p] ?? '', stages: [], text: (FILES_S0 as Record<string, string>)[p] ?? '', saves: []});
let cur = P.board;
const inFile = (p: string) => {
  cur = p;
  doc(p);
};
const MAX_CPS = 26; // FORMAT-CODEALONG.md §3: never faster than ~25 characters a second
const SPEED: string[] = [];
const push = (s: Stage) => {
  const n = s.ins.replace(/^ +/, '').replace(/\n */g, '\n').length; // leading indentation: the editor indents for you
  if (n > 4 && (n / Math.max(1, s.typeTo - s.typeFrom)) * 30 > MAX_CPS) SPEED.push(`${cur} "${s.ins.slice(0, 30)}" ${((n / (s.typeTo - s.typeFrom)) * 30).toFixed(0)} cps`);
  const d = doc(cur);
  d.stages.push(s);
  d.text = applyStage(d.text, s);
  return s;
};
const before = (anchor: string, nth?: number) => insertAt(doc(cur).text, anchor, '', {before: true, nth});
const after = (anchor: string, nth?: number) => insertAt(doc(cur).text, anchor, '', {nth});
const add = (pos: number, ins: string, from: number, latest: number) => {
  const t = typeSpan(from, ins.replace(/\n */g, '\n').length, latest);
  return push({at: pos, ins, typeFrom: t.from, typeTo: t.to});
};
/** Select `del` characters at `pos` (the sweep), delete them, then type `ins` in their place ('' = just delete). */
const replaceAt = (pos: number, del: number, ins: string, from: number, to: number) => {
  const selectTo = from + Math.min(14, Math.max(6, Math.round((to - from) * 0.25)));
  const deleteAt = selectTo + 4;
  const t = typeSpan(deleteAt + 3, ins.replace(/\n */g, '\n').length, to);
  return push({at: pos, del, ins, selectFrom: from, selectTo, deleteAt, typeFrom: ins ? t.from : deleteAt, typeTo: ins ? t.to : deleteAt + 1});
};
const replace = (old: string, ins: string, from: number, to: number) => {
  // whole lines for whole lines: keep the last newline, so the next line never joins this one while typing
  if (old.endsWith('\n') && ins.endsWith('\n')) return replaceAt(before(old), old.length - 1, ins.slice(0, -1), from, to);
  return replaceAt(before(old), old.length, ins, from, to);
};
/** Replace only `part`, found inside the unique `ctx`. */
const replaceIn = (ctx: string, part: string, ins: string, from: number, to: number) => {
  const k = ctx.indexOf(part);
  if (k < 0) throw new Error(`E05: "${part}" not in "${ctx}"`);
  return replaceAt(before(ctx) + k, part.length, ins, from, to);
};
/** New whole lines typed at the start of the line at `pos`: for each line, Enter first, then the text. */
const lines = (pos: number, block: string, from: number, to: number) => {
  const ls = block.match(/[^\n]*\n/g) ?? [];
  if (ls.join('') !== block) throw new Error(`E05: block must end with a newline: ${block.slice(0, 30)}`);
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
const linesBefore = (anchor: string, block: string, from: number, to: number) => lines(before(anchor), block, from, to);
const linesAfter = (anchor: string, block: string, from: number, to: number) => lines(after(anchor), block, from, to);
/** Type a block at the end of a new file, line by line (Enter, then the line), in a time window. The first line of an empty file needs no Enter. */
const typeEnd = (block: string, from: number, to: number) => {
  const ls = block.replace(/\n$/, '').split('\n');
  const w = ls.map((l) => Math.max(3, l.trim().length + 2));
  const sum = w.reduce((x, y) => x + y, 0);
  let t = from;
  ls.forEach((l, i) => {
    const d = ((to - from) * w[i]) / sum;
    const first = doc(cur).text === '';
    if (!first) push({at: doc(cur).text.length, ins: '\n', typeFrom: Math.round(t), typeTo: Math.round(t) + 1});
    if (l) {
      const sp = typeSpan(Math.round(t) + 2, l.replace(/^ */, '').length, Math.round(t + d) - 1);
      push({at: doc(cur).text.length, ins: l, typeFrom: sp.from, typeTo: sp.to});
    }
    t += d;
  });
};

const SAVE_TEXT = Object.fromEntries(SAVES.map((s) => [s.name, s])) as Record<string, {path: string; text: string; step: string | null}>;
const saveAt = (frame: number, name: string) => {
  const s = SAVE_TEXT[name];
  if (s.path !== cur) throw new Error(`E05: save ${name} is for ${s.path}, not ${cur}`);
  const d = doc(cur);
  // a new file: VS Code adds the final newline on save (files.insertFinalNewline), so the saved text ends like the step file
  if (s.text.endsWith('\n') && !d.text.endsWith('\n')) push({at: d.text.length, ins: '\n', typeFrom: frame - 1, typeTo: frame});
  if (d.text !== s.text) throw new Error(`E05: ${name} differs\n--- got\n${d.text}\n--- want\n${s.text}`);
  checkStages(d.base, d.stages, s.text, name);
  d.saves.push(frame);
  return frame;
};

// ---------- Chapter 1 (Board: s1-stored, s2-computed)
inFile(P.board);
linesAfter('    useState<string | null>(null)\n', '  const [doneCount, setDoneCount] = useState(0)\n', ...B('A1', 1, 0.5));
linesAfter('  function toggle(id: string) {\n', '    const task = tasks.find(t => t.id === id)!\n', ...B('A2', 0, 0.55));
linesAfter('    const task = tasks.find(t => t.id === id)!\n', '    setDoneCount(doneCount + (task.done ? -1 : 1))\n', ...B('A2', 1, 0.05));
linesAfter('      <h1>Tasklane</h1>\n', '      <p>{doneCount} of {tasks.length} done</p>\n', ...B('A2', 2, 0.35));
const saveV1 = saveAt(mid('A3', 0, 0.05), 'v1-stored');
replace('  const [doneCount, setDoneCount] = useState(0)\n', '', ...B('A7', 0, 0.55));
replace('    const task = tasks.find(t => t.id === id)!\n    setDoneCount(doneCount + (task.done ? -1 : 1))\n', '', ...B('A7', 1, 0.45));
linesBefore('  const shown = hideDone', '  const doneCount = tasks.filter(t => t.done).length\n', ...B('A7', 2, 0.25));
const saveV2 = saveAt(mid('A8', 0, 0.04), 'v2-computed');

// ---------- Chapter 2 (Board: s3-copy, back; tasks.ts, Board, TaskList, TaskCard: s4-status)
replace('  const [selectedId, setSelectedId] =\n    useState<string | null>(null)\n', '  const [selected, setSelected] =\n    useState<Task | null>(null)\n', mid('B2', 0, 0.05), mid('B2', 0, 0.62));
add(after('import { TASKS'), ', type Task', mid('B2', 0, 0.7), E('B2', 0));
replace('  const selected = tasks.find(t => t.id === selectedId)\n', '', mid('B2', 1, 0.05), mid('B2', 1, 0.35));
replaceIn('key={selectedId}', 'selectedId', 'selected.id', mid('B2', 1, 0.55), E('B2', 1));
replace('          onEdit={setSelectedId}\n', '          onEdit={id =>\n            setSelected(tasks.find(t => t.id === id)!)\n          }\n', ...B('B2', 2, 0.35));
const saveV3 = saveAt(mid('B3', 0, 0.04), 'v3-copy');
replace('  const [selected, setSelected] =\n    useState<Task | null>(null)\n', '  const [selectedId, setSelectedId] =\n    useState<string | null>(null)\n', mid('B6', 1, 0.2), mid('B6', 1, 0.6));
linesAfter('    : tasks\n', '  const selected = tasks.find(t => t.id === selectedId)\n', mid('B6', 1, 0.63), E('B6', 1));
replaceIn('key={selected.id}', 'selected.id', 'selectedId', mid('B6', 2, 0.03), mid('B6', 2, 0.2));
replace('          onEdit={id =>\n            setSelected(tasks.find(t => t.id === id)!)\n          }\n', '          onEdit={setSelectedId}\n', mid('B6', 2, 0.25), mid('B6', 2, 0.6));
replace(', type Task', '', mid('B6', 2, 0.65), mid('B6', 2, 0.85));
const saveV4 = saveAt(mid('B6', 2, 0.93), 'v4-id');

inFile(P.tasks);
linesAfter('  title: string\n  done: boolean\n', '  doing: boolean\n', ...B('B8', 1, 0.6));
replace('  done: boolean\n  doing: boolean\n', '', mid('B10', 0, 0.03), mid('B10', 0, 0.2));
linesBefore('export type Task = {', "export type Status = 'todo' | 'doing' | 'done'\n\n", ...B('B10', 0, 0.3));
linesAfter('  title: string\n', '  status: Status\n', ...B('B10', 1, 0.4));
[0, 1, 2].forEach((k) => {
  const t = ['Write the plan', 'Build the demo', 'Record the video'][k];
  replaceIn(`'${t}', done: false,`, 'done: false', "status: 'todo'", mid('B10', 2, 0.06 + k * 0.24), mid('B10', 2, 0.27 + k * 0.24));
});
const saveV5 = saveAt(mid('B10', 2, 0.95), 'v5-tasks');

inFile(P.board);
add(after('import { TASKS'), ', type Status, type Task', mid('B12', 0, 0.08), mid('B12', 0, 0.3));
add(after('    const task'), ': Task', mid('B12', 0, 0.42), mid('B12', 0, 0.55));
replaceIn("      done: false,\n      items: [],", 'done: false', "status: 'todo'", mid('B12', 0, 0.68), E('B12', 0));
replaceIn('  function toggle(id: string) {', 'toggle(id: string)', 'move(id: string, status: Status)', mid('B12', 1, 0.05), mid('B12', 1, 0.5));
replace('    setPrevious(tasks)\n', '', mid('B12', 1, 0.55), mid('B12', 1, 0.68));
replaceIn('{ ...t, done: !t.done }', 'done: !t.done', 'status', mid('B12', 1, 0.74), E('B12', 1));
replace('  const [previous, setPrevious] = useState(tasks)\n', '', mid('B12', 2, 0.25), mid('B12', 2, 0.42));
replace('  function undo() {\n    setTasks(previous)\n  }\n\n', '', mid('B12', 2, 0.48), mid('B12', 2, 0.66));
replace('      <button onClick={undo}>Undo</button>\n', '', mid('B12', 2, 0.72), E('B12', 2));
replace('  const doneCount = tasks.filter(t => t.done).length\n', "  const doneCount =\n    tasks.filter(t => t.status === 'done').length\n", mid('B13', 0, 0.05), mid('B13', 0, 0.55));
replaceIn('tasks.filter(t => !t.done)', '!t.done', "t.status !== 'done'", mid('B13', 0, 0.62), E('B13', 0));
replace('onToggle={toggle}', 'onMove={move}', mid('B13', 1, 0.03), mid('B13', 1, 0.33));
const saveV6 = saveAt(mid('B13', 1, 0.4), 'v6-board');

inFile(P.list);
add(after('import type { '), 'Status, ', mid('B14', 0, 0.05), mid('B14', 0, 0.18));
replaceIn('  tasks, onToggle, onDelete', 'onToggle', 'onMove', mid('B14', 0, 0.22), mid('B14', 0, 0.42));
replace('  onToggle: (id: string) => void\n', '  onMove: (id: string, status: Status) => void\n', mid('B14', 0, 0.48), E('B14', 0));
replace('onToggle={() => onToggle(task.id)}', 'onMove={status => onMove(task.id, status)}', mid('B14', 1, 0.05), mid('B14', 1, 0.78));
const saveV7 = saveAt(mid('B14', 1, 0.9), 'v7-list');

inFile(P.card);
add(after('import type { '), 'Status, ', mid('B15', 0, 0.03), mid('B15', 0, 0.12));
replaceIn('  number, task, onToggle, onDelete', 'onToggle', 'onMove', mid('B15', 0, 0.14), mid('B15', 0, 0.3));
replace('  onToggle: () => void\n', '  onMove: (status: Status) => void\n', mid('B15', 0, 0.32), mid('B15', 0, 0.67));
replace('      <input\n        type="checkbox"\n        checked={task.done}\n        onChange={onToggle}\n      />\n', '', mid('B15', 0, 0.7), E('B15', 0));
linesBefore('      #{number}', '      <select\n        value={task.status}\n        onChange={e => onMove(e.target.value as Status)}\n      >\n', ...B('B15', 1, 0.08));
linesBefore('      #{number}', '        <option value="todo">To do</option>\n        <option value="doing">Doing</option>\n        <option value="done">Done</option>\n      </select>\n', mid('B15', 2, 0.05), mid('B15', 2, 0.8));
const saveV8 = saveAt(mid('B15', 2, 0.9), 'v8-card');

// ---------- Chapter 3 (FilterBar.tsx, Board: s5-filterbar, s6-lifted, s7-columns)
inFile(P.filter);
typeEnd("import { useState } from 'react'\n\nexport function FilterBar() {\n  const [query, setQuery] = useState('')\n", ...B('C2', 0, 0.05));
typeEnd('  return (\n    <input\n      value={query}\n      onChange={e => setQuery(e.target.value)}\n      placeholder="Filter"\n    />\n  )\n}\n', mid('C2', 1, 0.05), mid('C2', 1, 0.86));
const saveV9 = saveAt(mid('C2', 1, 0.93), 'v9-filter');
inFile(P.board);
linesAfter("import { TaskEditor } from './TaskEditor'\n", "import { FilterBar } from './FilterBar'\n", mid('C3', 0, 0.08), mid('C3', 0, 0.42));
linesBefore('      {selected && (', '      <FilterBar />\n', mid('C3', 0, 0.48), mid('C3', 0, 0.75));
const saveV10 = saveAt(mid('C3', 0, 0.94), 'v10-board'); // G8 r1 S3: on the word "Save" (the beat's last word)
inFile(P.filter);
replace("  const [query, setQuery] = useState('')\n", '', mid('C6', 0, 0.03), mid('C6', 0, 0.2));
replaceIn('FilterBar() {', '()', '({ query, onQuery }: {\n  query: string\n  onQuery: (query: string) => void\n})', mid('C6', 0, 0.25), E('C6', 0));
replaceIn('setQuery(e.target.value)', 'setQuery', 'onQuery', mid('C6', 1, 0.05), mid('C6', 1, 0.35));
replace("import { useState } from 'react'\n\n", '', mid('C6', 2, 0.03), mid('C6', 2, 0.22));
const saveV11 = saveAt(mid('C6', 2, 0.33), 'v11-filter'); // then "FilterBar lost its hook, so it was reset" (G8 r1 S4)
inFile(P.board);
linesAfter('  const [hideDone, setHideDone] = useState(false)\n', "  const [query, setQuery] = useState('')\n", ...B('C7', 0, 0.05, 0.45));
add(after('<FilterBar'), ' query={query} onQuery={setQuery}', mid('C7', 0, 0.5), E('C7', 0));
linesAfter('    : tasks\n', '  const found = shown.filter(t =>\n    t.title.toLowerCase().includes(query.toLowerCase())\n  )\n', ...B('C7', 1, 0.2));
replaceIn('tasks={shown}', 'shown', 'found', mid('C7', 2, 0.0), mid('C7', 2, 0.13));
const saveV12 = saveAt(mid('C7', 2, 0.18), 'v12-board');
linesAfter("import { FilterBar } from './FilterBar'\n", "\nconst COLUMNS: [Status, string][] = [\n  ['todo', 'To do'],\n  ['doing', 'Doing'],\n  ['done', 'Done'],\n]\n", ...B('C10', 0, 0.2));
linesAfter('    t.title.toLowerCase().includes(query.toLowerCase())\n  )\n', '  const inColumn = (status: Status) =>\n    found.filter(t => t.status === status)\n', ...B('C10', 1, 0.25));
replace('        <TaskList\n          tasks={found}\n          onMove={move}\n          onDelete={remove}\n          onToggleItem={toggleItem}\n          onEdit={setSelectedId}\n        />\n',
  '        {COLUMNS.map(([status, title]) => (\n          <div key={status}>\n            <h2>{title}</h2>\n', mid('C11', 0, 0.05), E('C11', 0));
linesBefore('      </Panel>', '            <TaskList\n              tasks={inColumn(status)}\n              onMove={move}\n              onDelete={remove}\n              onToggleItem={toggleItem}\n              onEdit={setSelectedId}\n            />\n          </div>\n        ))}\n', mid('C11', 1, 0.03), mid('C11', 1, 0.86));
const saveV13 = saveAt(mid('C11', 1, 0.93), 'v13-columns');

// ---------- Chapter 4 (tasksReducer.ts, Board: s8-reducer, s9-missing, s10-end)
inFile(P.reducer);
typeEnd("import type { Status, Task } from './tasks'\n\n", mid('D2', 1, 0.03), mid('D2', 1, 0.6));
typeEnd('export type Action =\n', mid('D2', 1, 0.66), E('D2', 1));
typeEnd("  | { type: 'added'; id: string; title: string }\n", ...B('D3', 0, 0.3, 0.97));
typeEnd("  | { type: 'moved'; id: string; status: Status }\n  | { type: 'renamed'; id: string; title: string }\n  | { type: 'deleted'; id: string }\n", ...B('D3', 1, 0.05));
typeEnd("  | { type: 'sorted' }\n  | { type: 'itemToggled'; id: string; itemId: string }\n\n", ...B('D3', 2, 0.05));
typeEnd('export function tasksReducer(\n  tasks: Task[],\n  action: Action,\n): Task[] {\n', ...B('D4', 1, 0.1));
typeEnd('  switch (action.type) {\n', ...B('D4', 2, 0.2));
typeEnd("    case 'added':\n      return [...tasks, {\n        id: action.id,\n        title: action.title,\n        status: 'todo',\n        items: [],\n      }]\n", ...B('D5', 0, 0.05, 0.97));
typeEnd("    case 'moved':\n      return tasks.map(t =>\n        t.id === action.id\n          ? { ...t, status: action.status }\n          : t\n      )\n    case 'renamed':\n      return tasks.map(t =>\n        t.id === action.id\n          ? { ...t, title: action.title }\n          : t\n      )\n", ...B('D5', 1, 0.03, 0.98));
typeEnd("    case 'deleted':\n      return tasks.filter(t => t.id !== action.id)\n    case 'sorted':\n      return tasks.toSorted((a, b) =>\n        a.title.localeCompare(b.title)\n      )\n", ...B('D5', 2, 0.03, 0.98));
typeEnd("    case 'itemToggled':\n      return tasks.map(t => {\n        if (t.id !== action.id) return t\n        const items = t.items.map(i =>\n          i.id === action.itemId\n            ? { ...i, done: !i.done }\n            : i\n        )\n        return { ...t, items }\n      })\n", ...B('D6', 0, 0.03, 0.98));
typeEnd("    default: {\n      const unhandled: never = action\n      throw new Error('Unknown action: ' + unhandled)\n    }\n  }\n}\n", ...B('D7', 0, 0.2, 0.98));
const saveV14 = saveAt(mid('D7', 2, 0.9), 'v14-reducer');

inFile(P.board);
add(before('useState } from'), 'useReducer, ', mid('D8', 0, 0.05), mid('D8', 0, 0.2));
linesAfter("import { TASKS, type Status, type Task } from './tasks'\n", "import { tasksReducer } from './tasksReducer'\n", mid('D8', 0, 0.22), mid('D8', 0, 0.5));
replace('  const [tasks, setTasks] = useState(TASKS)\n', '  const [tasks, dispatch] =\n    useReducer(tasksReducer, TASKS)\n', mid('D8', 0, 0.52), E('D8', 0));
replace("    const task: Task = {\n      id: crypto.randomUUID(),\n      title: text,\n      status: 'todo',\n      items: [],\n    }\n    setTasks([...tasks, task])\n",
  "    dispatch({\n      type: 'added',\n      id: crypto.randomUUID(),\n      title: text,\n    })\n", ...B('D9', 0, 0.35));
replace('    setTasks(tasks.map(t =>\n      t.id === id ? { ...t, status } : t\n    ))\n', "    dispatch({ type: 'moved', id, status })\n", mid('D10', 0, 0.02), mid('D10', 0, 0.32));
replace('    const next = tasks.map(t => {\n      if (t.id !== id) return t\n      const items = t.items.map(i =>\n        i.id === itemId ? { ...i, done: !i.done } : i\n      )\n      return { ...t, items }\n    })\n    setTasks(next)\n',
  "    dispatch({ type: 'itemToggled', id, itemId })\n", mid('D10', 0, 0.34), mid('D10', 0, 0.67));
replace('    setTasks(tasks.map(t =>\n      t.id === id ? { ...t, title } : t\n    ))\n', "    dispatch({ type: 'renamed', id, title })\n", mid('D10', 0, 0.69), E('D10', 0));
replace('    setTasks(tasks.filter(t => t.id !== id))\n', "    dispatch({ type: 'deleted', id })\n", mid('D10', 1, 0.03), mid('D10', 1, 0.3));
replace('    setTasks(tasks.toSorted((a, b) =>\n      a.title.localeCompare(b.title)\n    ))\n', "    dispatch({ type: 'sorted' })\n", mid('D10', 1, 0.32), mid('D10', 1, 0.62));
replace(', type Task', '', mid('D10', 1, 0.66), mid('D10', 1, 0.8));
const saveV15 = saveAt(mid('D10', 1, 0.9), 'v15-board');

inFile(P.reducer);
linesAfter('): Task[] {\n', '  console.log(action.type, Math.random())\n', mid('D11B', 1, 0.08), mid('D11B', 1, 0.78));
const saveX1 = saveAt(mid('D11B', 1, 0.93), 'x1-log');
replace('  console.log(action.type, Math.random())\n', '', mid('D11F', 0, 0.4), mid('D11F', 0, 0.56));
const saveX2 = saveAt(mid('D11F', 0, 0.64), 'x2-nolog');

inFile(P.reducer);
linesAfter("  | { type: 'itemToggled'; id: string; itemId: string }\n", "  | { type: 'cleared' }\n", mid('D12', 0, 0.5), mid('D12', 0, 0.82));
const saveV16 = saveAt(mid('D12', 0, 0.92), 'v16-action');
inFile(P.board);
linesBefore('  function sortByTitle() {', "  function clearDone() {\n    dispatch({ type: 'cleared' })\n  }\n\n", mid('D12', 1, 0.05), mid('D12', 1, 0.5));
linesAfter('      <button onClick={sortByTitle}>Sort A-Z</button>\n', '      <button onClick={clearDone}>Clear done</button>\n', mid('D12', 1, 0.53), mid('D12', 1, 0.86));
const saveV17 = saveAt(mid('D12', 1, 0.93), 'v17-button');
inFile(P.reducer);
linesBefore('    default: {', "    case 'cleared':\n      return tasks.filter(t => t.status !== 'done')\n", mid('D15', 0, 0.3), mid('D15', 0, 0.82));
const saveV18 = saveAt(mid('D15', 0, 0.92), 'v18-case');
export const E05_SPEED = SPEED; // typing faster than MAX_CPS (checked by the stills script; must be empty)

const view = (p: string, f: number) => stagesAt(doc(p).base, doc(p).stages, f);
const lineIn = (t: string, needle: string, nth = 0) => {
  let i = -1;
  for (let k = 0; k <= nth; k++) i = t.indexOf(needle, i + 1);
  if (i < 0) throw new Error(`E05: "${needle}" not in the file at that moment`);
  return t.slice(0, i).split('\n').length; // 1-based
};
const L = (p: string, f: number, needle: string, nth = 0) => lineIn(view(p, f).text, needle, nth);

// ---------- which file is in front (tabs), per frame. Each switch is a click on the tab (pointer below).
const ACTIVE: [number, string][] = [
  [0, P.board],
  [mid('B8', 0, 0.35), P.tasks],
  [at('B12', 0) + 2, P.board],
  [at('B14', 0) + 2, P.list],
  [at('B15', 0) + 2, P.card],
  [at('B17', 0) + 2, P.board],
  [mid('B17', 0, 0.66), P.tasks],
  [at('C1', 0), P.board],
];
const NEW_FILTER = {rclick: mid('C1', 1, 0.5), pick: mid('C1', 1, 0.6), nameFrom: mid('C1', 1, 0.64), nameTo: mid('C1', 1, 0.88), open: mid('C1', 1, 0.94), treeIn: mid('C1', 1, 0.3), treeOut: mid('C1', 1, 0.94) + 6};
const NEW_REDUCER = {rclick: mid('D2', 0, 0.48), pick: mid('D2', 0, 0.56), nameFrom: mid('D2', 0, 0.6), nameTo: mid('D2', 0, 0.84), open: mid('D2', 0, 0.92), treeIn: mid('D2', 0, 0.3), treeOut: mid('D2', 0, 0.92) + 6};
ACTIVE.push(
  [NEW_FILTER.open, P.filter],
  [at('C3', 0) + 2, P.board],
  [at('C6', 0) + 2, P.filter],
  [at('C7', 0) + 2, P.board],
  [NEW_REDUCER.open, P.reducer],
  [at('D8', 0) + 2, P.board],
  [mid('D11B', 0, 0.3), P.reducer], // the depth demo: the log goes into the reducer
  [at('D12', 0) + 2, P.reducer],
  [at('D12', 1) + 2, P.board],
  [at('D13', 0) + 2, P.reducer],
  [at('Z1', 0), P.board],
);
ACTIVE.sort((a, b) => a[0] - b[0]);
const activeAt = (f: number) => {
  let p = P.board;
  for (const [t, x] of ACTIVE) if (f >= t) p = x;
  return p;
};
const NAME = (p: string) => p.replace('src/', '');
const TAB_ORDER = [P.board, P.tasks, P.list, P.card, P.filter, P.reducer];
const tabOpenAt = (p: string) => (p === P.filter ? NEW_FILTER.open : p === P.reducer ? NEW_REDUCER.open : 0);
// chapter 3 starts with only Board open (the chapter-2 files are done with), so six tabs never overflow the strip
// C1 b1: "Close the other tabs": the pointer closes tasks.ts, TaskList.tsx and TaskCard.tsx (the strip then never overflows)
const CLOSES: [string, number][] = [[P.tasks, mid('C1', 1, 0.06)], [P.list, mid('C1', 1, 0.12)], [P.card, mid('C1', 1, 0.18)]];
const closedAt = (p: string) => CLOSES.find(([q]) => q === p)?.[1] ?? 1e9;
const tabsAt = (f: number) => TAB_ORDER.filter((p) => f >= tabOpenAt(p) && f < closedAt(p));

// ---------- code focus (one band at a time)
type CF = {from: number; to: number; path: string; v: [number, number]};
const CODE_FOCUS: CF[] = [];
const hl = (path: string, id: string, b: number, a: string, z?: string, f0 = 0, f1 = 1) => {
  const from = mid(id, b, f0);
  const to = f1 >= 1 ? beatEnd(id, b) : mid(id, b, f1);
  const v: [number, number] = [L(path, from, a), L(path, from, z ?? a)];
  if (v[1] < v[0] || v[1] - v[0] > 14) throw new Error(`E05: focus ${id} b${b} lines ${v}`);
  CODE_FOCUS.push({from, to, path, v});
};
hl(P.board, 'O1', 1, '  const [tasks, setTasks]', '    useState<string | null>(null)', 0.1);
hl(P.board, 'A4', 0, '  function remove(id: string) {', undefined, 0.4); // on "which calls remove" (provisional fraction)
hl(P.board, 'A5', 2, '  function remove(id: string) {', "    setTasks(tasks.filter(t => t.id !== id))");
hl(P.board, 'A6', 0, '  const [doneCount, setDoneCount]');
hl(P.board, 'A6', 1, '<p>{doneCount} of {tasks.length} done</p>', undefined, 0.15);
hl(P.board, 'A9', 0, '  const shown = hideDone', '    : tasks', 0.05, 0.6);
hl(P.board, 'A9', 0, '  const selected = tasks.find', undefined, 0.6);
hl(P.board, 'A9', 1, '  const doneCount = tasks.filter');
hl(P.board, 'A10', 0, '  function remove(id: string) {', undefined, 0.1, 0.52);
hl(P.board, 'A10', 0, '  const doneCount = tasks.filter', undefined, 0.55, 1);
hl(P.board, 'B1', 1, '  const [selectedId, setSelectedId]', '    useState<string | null>(null)', 0.05, 0.42);
hl(P.board, 'B1', 1, '  const selected = tasks.find', undefined, 0.42, 0.75);
hl(P.board, 'B5', 2, '  const [selected, setSelected]', '    useState<Task | null>(null)', 0, 0.55);
hl(P.board, 'B5', 2, 'onSave={title => rename(selected.id, title)}', undefined, 0.55);
hl(P.tasks, 'B9', 0, '  done: boolean\n  doing', '  doing: boolean');
hl(P.tasks, 'B9', 1, '  done: boolean\n  doing', '  doing: boolean');
hl(P.board, 'B17', 0, '  const selected = tasks.find', undefined, 0.05, 0.66);
hl(P.tasks, 'B17', 0, 'export type Status', undefined, 0.67, 0.85);
hl(P.tasks, 'B17', 0, '  status: Status', undefined, 0.85);
hl(P.card, 'B16', 2, '        value={task.status}');
hl(P.board, 'C4', 0, '        <TaskList', '          onEdit={setSelectedId}', 0.05, 0.36); // provisional word-share fraction (NOTES)
// G8 r1 S5: the `<FilterBar />` focus is held from C4 b0 through the pause and the scene cut to the end of C5 b0 (no flicker)
CODE_FOCUS.push({from: mid('C4', 0, 0.36), to: mid('C5', 0, 0.62), path: P.board, v: [L(P.board, mid('C4', 0, 0.36), '      <FilterBar />'), L(P.board, mid('C4', 0, 0.36), '      <FilterBar />')]});
hl(P.board, 'C5', 0, '      <Panel>', '        <TaskList', 0.62); // "and TaskList isn't FilterBar's child" (provisional fraction)
hl(P.board, 'C8', 1, '  const found = shown.filter', '    t.title.toLowerCase()', 0.45);
hl(P.board, 'C9', 0, '  const [tasks, setTasks]');
hl(P.board, 'C9', 1, '  const found = shown.filter', '    t.title.toLowerCase()');
hl(P.board, 'C14', 2, '          <div key={status}>', '            <TaskList', 0.1);
hl(P.board, 'C15', 0, "  const [query, setQuery]", undefined, 0.2, 0.55);
hl(P.board, 'C15', 0, '  const inColumn = (status: Status) =>', '    found.filter(t => t.status === status)', 0.72);
hl(P.board, 'D1', 1, '  function handleAdd() {', undefined, 0.2, 0.32);
hl(P.board, 'D1', 1, '  function move(id: string', undefined, 0.32, 0.4);
hl(P.board, 'D1', 1, '  function toggleItem(', undefined, 0.4, 0.5);
hl(P.board, 'D1', 1, '  function rename(', undefined, 0.5, 0.57);
hl(P.board, 'D1', 1, '  function remove(', undefined, 0.57, 0.64);
hl(P.board, 'D1', 1, '  function sortByTitle(', undefined, 0.64, 0.76);
hl(P.reducer, 'D4', 0, "  | { type: 'added'", "  | { type: 'itemToggled'");
hl(P.reducer, 'D6', 1, '? { ...t, status: action.status }', undefined, 0.45);
hl(P.reducer, 'D7', 1, '      const unhandled: never = action');
hl(P.reducer, 'D7', 2, '      const unhandled: never = action', undefined, 0, 0.75);
hl(P.board, 'D8', 1, '  const [tasks, dispatch] =', '    useReducer(tasksReducer, TASKS)');
hl(P.board, 'D8', 2, '  const [tasks, dispatch] =', '    useReducer(tasksReducer, TASKS)');
hl(P.board, 'D9', 1, '      id: crypto.randomUUID(),');
hl(P.reducer, 'D11E', 0, '  console.log(action.type', undefined, 0.05);
hl(P.reducer, 'D13', 0, '  switch (action.type) {', undefined, 0, 0.4);
hl(P.reducer, 'D13', 0, '    default: {', '      const unhandled: never = action', 0.4);
hl(P.reducer, 'D16', 0, 'export function tasksReducer(', '): Task[] {', 0.05, 0.5); // provisional word-share fractions (NOTES)
hl(P.reducer, 'D16', 0, "  | { type: 'added'", "  | { type: 'cleared' }", 0.52, 0.67);
hl(P.reducer, 'D16', 0, '    default: {', '    }\n  }', 0.7);
const codeFocus = (f: number, p: string) => {
  let v: [number, number] | undefined;
  for (const s of CODE_FOCUS) if (s.path === p && f >= s.from && f < s.to) v = s.v;
  return v;
};

// ---------- scrolling, per file: keep the line being typed (or the focused line) in view; split shows ~17 rows
const ROWS = 17;
const VIEWS: [string, number, string][] = [
  // [file, frame, needle]: chosen views (the line given goes near the top third)
  [P.board, at('O1', 0), 'export function Board() {'],
  [P.board, at('A1', 0) - 6, '  const [tasks, setTasks]'],
  [P.board, at('B1', 0) - 6, '  const [tasks, setTasks]'],
  [P.tasks, mid('B8', 0, 0.35), 'export type Task = {'],
  [P.board, at('C1', 0) - 6, '      <h1>Tasklane</h1>'],
  [P.board, at('D1', 0) - 6, '  function handleAdd() {'],
  [P.board, at('D11', 0), '  function handleAdd() {'],
  [P.board, at('Z1', 0), '      <h1>Tasklane</h1>'],
];
const scrollKeys: Record<string, [number, number][]> = {};
for (const p of Object.keys(docs)) {
  const events: [number, number][] = [];
  for (const s of doc(p).stages) {
    const f = (s.selectFrom ?? s.typeFrom) - 8;
    const t = view(p, Math.max(0, s.selectFrom ?? s.typeFrom)).text;
    const a = t.slice(0, s.at).split('\n').length;
    events.push([f, a + Math.min(4, s.ins.split('\n').length - 1)]);
  }
  for (const c of CODE_FOCUS) if (c.path === p) events.push([c.from - 6, Math.round((c.v[0] + c.v[1]) / 2)]);
  for (const [vp, f, needle] of VIEWS) if (vp === p) events.push([f, L(p, f, needle) + 6]);
  events.sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [[0, 0]];
  let top = 0;
  for (const [f, line] of events) {
    if (line < top + 2 || line > top + ROWS - 3) {
      top = Math.max(0, line - 7);
      out.push([f, top]);
    }
  }
  scrollKeys[p] = out;
}
const scrollOf = (p: string, f: number) => glide(scrollKeys[p] ?? [[0, 0]], f, 20);

const caretOn = (p: string, f: number) => doc(p).stages.some((s) => f >= (s.selectFrom ?? s.typeFrom) - 8 && f < s.typeTo + 40);
const dirtyAt = (p: string, f: number) => {
  let last = -1;
  for (const sf of doc(p).saves) if (sf <= f) last = sf;
  return doc(p).stages.some((s) => (s.selectFrom ?? s.typeFrom) > last && (s.selectFrom ?? s.typeFrom) <= f);
};

// ---------- the file tree: only while a new file is created (C1 FilterBar.tsx, D2 tasksReducer.ts)
const ED_SPLIT = rectOf('split', 'editor');
const SRC0 = ['api.ts', 'App.css', 'App.tsx', 'Board.tsx', 'CommentBox.tsx', 'index.css', 'main.tsx', 'Panel.tsx', 'TaskCard.tsx', 'TaskEditor.tsx', 'TaskList.tsx', 'tasks.ts'];
const sortNames = (xs: string[]) => [...xs].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
const NEWS = [
  {path: P.filter, ...NEW_FILTER},
  {path: P.reducer, ...NEW_REDUCER},
];
const treeAt = (f: number): TreeItem[] => {
  const names = [...SRC0];
  let naming: {name: string} | null = null;
  for (const n of NEWS) {
    if (f >= n.open) names.push(NAME(n.path));
    else if (f >= n.pick + 4) {
      const full = NAME(n.path);
      naming = {name: full.slice(0, Math.round(full.length * prog(f, n.nameFrom, n.nameTo)))};
      names.push(NAME(n.path));
    }
  }
  const files = sortNames(names).map((name): TreeItem => ({name: naming && name === NAME(NEWS.find((n) => f >= n.pick + 4 && f < n.open)!.path) ? naming.name : name, depth: 1, path: `src/${name}`, naming: !!naming && NEWS.some((n) => f >= n.pick + 4 && f < n.open && NAME(n.path) === name)}));
  return [
    {name: 'node_modules', depth: 0, dir: true, open: false, path: 'node_modules'},
    {name: 'public', depth: 0, dir: true, open: false, path: 'public'},
    {name: 'src', depth: 0, dir: true, open: true, path: 'src'},
    {name: 'assets', depth: 1, dir: true, open: false, path: 'src/assets'},
    ...files,
    {name: 'index.html', depth: 0, path: 'index.html'},
    {name: 'package.json', depth: 0, path: 'package.json'},
  ];
};
const sidebarAt = (f: number) => {
  let s = 0;
  for (const n of NEWS) s = Math.max(s, prog(f, n.treeIn, n.treeIn + 12) - prog(f, n.treeOut, n.treeOut + 12));
  return SIDEBAR_W * s;
};
const menuOn = (f: number) => NEWS.find((n) => f >= n.rclick && f < n.pick + 4);
const SRC_ROW = rowOf(treeAt(0), 'src');
const MENU = {x: 60, y: treeRowY(SRC_ROW) + 30};
const srcRowPt = {x: ED_SPLIT.x + 1 + 8 + 14 + 26 + 28 + 34 + 30, y: ED_SPLIT.y + 44 + treeRowY(SRC_ROW) + SIZE.treeRow / 2};
const menuItemPt = {x: ED_SPLIT.x + 1 + MENU.x + 90, y: ED_SPLIT.y + 44 + MENU.y + 8 + 22};

// tab centres (24 px Inter ≈ 13.3 px a character, 22 px padding each side, 14 px gap, 18 px close mark, 1 px border)
const tabX = (p: string, f: number) => {
  let x = ED_SPLIT.x + 1 + sidebarAt(f);
  for (const q of tabsAt(f)) {
    const w = 22 + NAME(q).length * 13.3 + 14 + 18 + 22 + 1;
    if (q === p) return x + w / 2;
    x += w;
  }
  return x;
};
const TAB_Y = ED_SPLIT.y + 44 + 29;
/** The close mark (×) of a tab: 22 px from its right edge. */
const tabCloseX = (p: string, f: number) => tabX(p, f) + (22 + NAME(p).length * 13.3 + 14 + 18 + 22 + 1) / 2 - 22 - 9;

// =====================================================================================================================
// Layout: split; editor + terminal panel for the two `npx tsc -b` runs (B11, D14)
// =====================================================================================================================
const term1 = mid('B11', 0, 0.42);
const term1Hide = mid('B11', 2, 0.35);
const term2 = mid('D14', 0, 0.25);
const term2Hide = mid('D15', 0, 0.12);
const MODES: [number, Mode][] = [
  [0, 'split'],
  [term1, 'editor+term'],
  [term1Hide, 'split'],
  [term2, 'editor+term'],
  [term2Hide, 'split'],
];

// ---------- the terminal panel: a second terminal (the dev server keeps running in the first); the real tsc output
const PROMPT = '~/projects/tasklane $ ';
const tscLines = (txt: string): TLine[] =>
  ['', ...txt.replace(/^\^D/, '').split('\n').filter((t, i, a) => !(t === '' && a[i - 1] === ''))].map((t) =>
    / - error TS\d+:/.test(t) ? {t, c: '#F48771'} : /^\s*~+\s*$/.test(t) ? {t, c: '#F48771'} : /^Found \d+ error/.test(t) ? {t, c: '#F48771'} : t,
  );
const cmd1 = typeSpan(mid('B11', 0, 0.6), 10, mid('B11', 0, 0.86));
const enter1 = mid('B11', 0, 0.9);
const cmd2 = typeSpan(mid('D14', 0, 0.45), 10, mid('D14', 0, 0.8));
const enter2 = mid('D14', 0, 0.86);
const TSC_DELAY = 45; // tsc takes about 1.5 s to answer (the capture run)
const PANEL_STEPS: TermStep[] = [
  {kind: 'cmd', prompt: PROMPT, text: 'npx tsc -b', show: 0, typeFrom: cmd1.from, typeTo: cmd1.to, enter: enter1},
  {kind: 'out', lines: tscLines(TSC.v5 ?? ''), from: enter1 + TSC_DELAY},
  {kind: 'cmd', prompt: PROMPT, text: '', show: enter1 + TSC_DELAY + 1, typeFrom: 1e9, typeTo: 1e9, enter: term2 - 1},
  {kind: 'clear', at: term2 - 1, count: 1000}, // D14 opens a fresh terminal: the chapter-2 output is gone
  {kind: 'cmd', prompt: PROMPT, text: 'npx tsc -b', show: term2 - 1, typeFrom: cmd2.from, typeTo: cmd2.to, enter: enter2},
  {kind: 'out', lines: tscLines(TSC.v17 ?? ''), from: enter2 + TSC_DELAY},
  {kind: 'cmd', prompt: PROMPT, text: '', show: enter2 + TSC_DELAY + 1, typeFrom: 1e9, typeTo: 1e9, enter: 1e9},
];
const PANEL_FOCUS: Span<string | string[]>[] = [
  {from: at('B11', 1), to: at('B11', 2), v: ['=5  src/Board.tsx:23', '=1  src/TaskCard.tsx:22']},
  {from: at('D14', 1), to: at('D14', 2), v: "error TS2322: Type '{ type: \"cleared\"; }'"},
  {from: at('D14', 2), to: term2Hide, v: '=53       const unhandled: never = action'},
];

// =====================================================================================================================
// Browser: real screenshots (1280×1200), cropped to the content column
// =====================================================================================================================
const BR_SPLIT = rectOf('split', 'browser');
const SHOT_SIZE = {w: 1280, h: 1200};
const VIEW: Rect = {x: 330, y: 6, w: 620, h: 640};
const SHOT = (n: string) => `lessons/E05/${n}.png`;

const SHOTS: [number, string][] = [[0, 'e5-s0-start']];
const shotAt = (f: number, name: string) => {
  SHOTS.push([f, name]);
  return f;
};
const typeShots = (prefix: string, n: number, from: number, to: number) => {
  for (let i = 1; i <= n; i++) shotAt(Math.round(from + ((to - from) * i) / (n + 0.3)), `${prefix}-${String(i).padStart(2, '0')}`);
};
// ch1
shotAt(saveV1 + 14, 'e5-v1-stored');
const tick1 = mid('A3', 1, 0.45);
shotAt(tick1 + 3, 'e5-s1-tick');
const del1 = mid('A5', 0, 0.5);
shotAt(del1 + 3, 'e5-s1-delete');
shotAt(saveV2 + 14, 'e5-v2-computed');
const tick2 = mid('A8', 1, 0.3);
shotAt(tick2 + 3, 'e5-s2-tick');
const del2 = mid('A8', 1, 0.8);
shotAt(del2 + 3, 'e5-s2-delete');
// ch2: the copy
shotAt(saveV3 + 14, 'e5-v3-copy');
const edit1 = mid('B3', 0, 0.85);
shotAt(edit1 + 3, 'e5-s3-edit');
const sel1 = mid('B3', 1, 0.2);
shotAt(sel1 + 3, 'e5-s3-selected');
typeShots('e5-s3-type', 17, mid('B3', 1, 0.38), E('B3', 1));
const save1 = mid('B5', 0, 0.5);
shotAt(save1 + 3, 'e5-s3-save');
shotAt(saveV4 + 14, 'e5-v4-id');
const edit2 = mid('B7', 0, 0.4);
shotAt(edit2 + 3, 'e5-s4-edit');
const sel2 = mid('B7', 0, 0.49);
shotAt(sel2 + 3, 'e5-s4-selected');
typeShots('e5-s4-type', 17, mid('B7', 0, 0.53), mid('B7', 0, 0.86));
const save2 = mid('B7', 0, 0.95);
shotAt(save2 + 3, 'e5-s4-save');
// ch2: one status
shotAt(saveV5 + 14, 'e5-v5-tasks');
shotAt(saveV6 + 14, 'e5-v6-board');
shotAt(saveV7 + 14, 'e5-v7-list');
shotAt(saveV8 + 14, 'e5-v8-card');
const menu1 = mid('B16', 0, 0.45);
shotAt(menu1 + 3, 'e5-s5-doing');
const menu2 = mid('B16', 0, 0.85);
shotAt(menu2 + 3, 'e5-s5-done');
// ch3
shotAt(saveV9 + 14, 'e5-v9-filter');
shotAt(saveV10 + 14, 'e5-v10-board');
const clickF1 = mid('C3', 1, 0.45);
shotAt(clickF1 + 3, 'e5-s5-focus');
typeShots('e5-s5-type', 4, mid('C3', 1, 0.6), E('C3', 1));
shotAt(saveV11 + 14, 'e5-v11-filter');
shotAt(saveV12 + 14, 'e5-v12-board');
const clickF2 = mid('C8', 0, 0.3);
shotAt(clickF2 + 3, 'e5-s6-focus');
typeShots('e5-s6-type', 4, mid('C8', 0, 0.5), E('C8', 0));
const clear1 = mid('C8', 2, 0.55);
shotAt(clear1 + 3, 'e5-s6-clear');
shotAt(saveV13 + 14, 'e5-v13-columns');
const menu3 = mid('C12', 1, 0.3);
shotAt(menu3 + 3, 'e5-s7-doing');
const clickBox = mid('C13', 0, 0.08);
shotAt(clickBox + 3, 'e5-s7-focus');
typeShots('e5-s7-type', 8, mid('C13', 0, 0.12), mid('C13', 0, 0.32));
const vote = mid('C13', 0, 0.42);
shotAt(vote + 3, 'e5-s7-vote');
const menu4 = mid('C14', 0, 0.5);
shotAt(menu4 + 3, 'e5-s7-moved');
// ch4
shotAt(saveV14 + 14, 'e5-v14-reducer');
shotAt(saveV15 + 14, 'e5-v15-board');
shotAt(saveX1 + 14, 'e5-x1-log'); // the page doesn't change (fast refresh keeps Board's state)
const menu5 = mid('D11D', 0, 0.5);
shotAt(menu5 + 3, 'e5-s8-done');
const menu6 = mid('D11E', 2, 0.45);
shotAt(menu6 + 3, 'e5-s8-doing');
shotAt(saveX2 + 14, 'e5-x2-nolog');
shotAt(saveV16 + 14, 'e5-v16-action');
shotAt(saveV17 + 14, 'e5-v17-button');
shotAt(saveV18 + 14, 'e5-v18-case');
const clearDone = mid('D15', 1, 0.2);
shotAt(clearDone + 3, 'e5-s10-cleared');
SHOTS.sort((a, b) => a[0] - b[0]);

const shotState = (f: number) => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (f >= SHOTS[k][0]) i = k;
  const [t, name] = SHOTS[i];
  return {name, shot: SHOT(name), swapAt: i > 0 ? t : undefined, prevShot: i > 0 ? SHOT(SHOTS[i - 1][1]) : null};
};

// ---------- browser focus boxes: element rects of the screenshot (captured in e5-browser.json)
const ZERO = {x: 0, y: 0, w: 0, h: 0};
const pad = (r: {x: number; y: number; w: number; h: number}, d = 3): Rect => ({x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d});
const R = (shot: string) => RECTS[shot] ?? {cards: [], cardButtons: [], cardSelects: [], cardChecks: [], cardBoxes: [], inputs: [], buttons: [], p: [], h2: [], editor: []};
const cardIdx = (shot: string, title: string) => (R(shot).cards as {text: string}[]).findIndex((c) => c.text.includes(title));
/** A card's first row: from its checkbox/menu to its last button (the li spans the page width). */
const card = (shot: string, title: string): Rect => {
  const i = cardIdx(shot, title);
  if (i < 0) return ZERO;
  const r = R(shot);
  const els = [r.cardSelects[i], r.cardChecks[i], r.cardBoxes[i], ...(r.cardButtons[i] ?? [])].filter(Boolean) as Rect[];
  const x0 = Math.min(...els.map((e) => e.x)) - 4;
  const x1 = Math.max(...els.map((e) => e.x + e.w)) + 4;
  const y0 = Math.min(...els.map((e) => e.y)) - 2;
  const y1 = Math.max(...els.map((e) => e.y + e.h)) + 2;
  return {x: x0, y: y0, w: x1 - x0, h: y1 - y0};
};
const cardsAll = (shot: string): Rect => {
  const cs = (R(shot).cards as {text: string}[]).map((c) => card(shot, c.text.split(' ').slice(1, 3).join(' ')));
  if (!cs.length) return ZERO;
  const x0 = Math.min(...cs.map((c) => c.x));
  const y0 = Math.min(...cs.map((c) => c.y));
  return {x: x0, y: y0, w: Math.max(...cs.map((c) => c.x + c.w)) - x0, h: Math.max(...cs.map((c) => c.y + c.h)) - y0};
};
const cardEl = (shot: string, title: string, kind: 'check' | 'select' | 'box' | 'votes' | 'delete' | 'edit'): Rect => {
  const i = cardIdx(shot, title);
  if (i < 0) return ZERO;
  const r = R(shot);
  if (kind === 'check') return r.cardChecks[i] ?? ZERO;
  if (kind === 'select') return r.cardSelects[i] ?? ZERO;
  if (kind === 'box') return r.cardBoxes[i] ?? ZERO;
  return (r.cardButtons[i] ?? [])[{votes: 0, delete: 1, edit: 2}[kind]] ?? ZERO;
};
const countLine = (shot: string): Rect => {
  const p0 = (R(shot).p ?? [])[0];
  if (!p0) return ZERO;
  return pad({x: 640 - 60, y: p0.y, w: 120, h: p0.h}, 3); // the text is centred in a full-width <p>
};
const editorLine = (shot: string): Rect => {
  const e = (R(shot).editor ?? [])[0];
  if (!e) return ZERO;
  const inp = (R(shot).inputs as {inEditor: boolean; x: number}[]).find((x) => x.inEditor);
  const x0 = inp ? inp.x - 210 : 450; // "Editing: …" sits left of the draft box
  return pad({x: x0, y: e.y, w: inp ? inp.x - x0 - 4 : 180, h: e.h}, 2);
};
const filterBox = (shot: string): Rect => (R(shot).inputs as {ph: string}[]).find((x) => x.ph === 'Filter') as unknown as Rect ?? ZERO;
const draftBox = (shot: string): Rect => (R(shot).inputs as {inEditor: boolean}[]).find((x) => x.inEditor) as unknown as Rect ?? ZERO;
const btnR = (shot: string, label: string, nth = 0): Rect => R(shot).buttons.filter((b: {text: string}) => b.text.startsWith(label))[nth] ?? ZERO;
const columnsR = (shot: string): Rect => {
  const h = R(shot).h2 as Rect[];
  const c = cardsAll(shot);
  if (!h.length) return c;
  const y0 = h[0].y;
  const y1 = Math.max(c.y + c.h, h[h.length - 1].y + h[h.length - 1].h);
  return {x: Math.min(c.x, 560), y: y0 + 2, w: Math.max(c.x + c.w, 720) - Math.min(c.x, 560), h: y1 - y0 + 24}; // + the last card's checklist row
};

const BROWSER_FOCUS: Span<Rect>[] = [
  {from: saveV1 + 24, to: at('A3', 1), v: countLine('e5-v1-stored')},
  {from: at('A3', 2), to: at('A4', 0), v: countLine('e5-s1-tick')},
  {from: at('A5', 1), to: mid('A5', 1, 0.5), v: countLine('e5-s1-delete')},
  {from: mid('A5', 1, 0.5), to: at('A5', 2), v: cardsAll('e5-s1-delete')},
  {from: saveV2 + 24, to: at('A8', 1), v: countLine('e5-v2-computed')},
  {from: at('A8', 2), to: at('A9', 0), v: countLine('e5-s2-delete')},
  {from: at('B5', 1), to: mid('B5', 1, 0.5), v: card('e5-s3-save', 'Write the outline')},
  {from: mid('B5', 1, 0.5), to: at('B5', 2), v: editorLine('e5-s3-save')},
  {from: at('B7', 1), to: at('B8', 0), v: editorLine('e5-s4-save')},
  {from: menu2 + 14, to: at('B16', 1), v: card('e5-s5-done', 'Record the video')},
  {from: at('B16', 1), to: at('B16', 2), v: countLine('e5-s5-done')},
  {from: saveV10 + 24, to: at('C3', 1), v: pad(filterBox('e5-v10-board'))},
  {from: at('C3', 2), to: at('C4', 0), v: cardsAll('e5-s5-type-04')},
  {from: at('C8', 1), to: mid('C8', 1, 0.45), v: cardsAll('e5-s6-type-04')},
  {from: at('C12', 0), to: at('C12', 1), v: columnsR('e5-v13-columns')},
  {from: menu3 + 14, to: at('C13', 0), v: card('e5-s7-doing', 'Build the demo')},
  {from: at('C14', 1), to: at('C14', 2), v: card('e5-s7-moved', 'Write the plan')},
  {from: menu6 + 14, to: at('D11F', 0), v: columnsR('e5-s8-doing')},
  {from: clearDone + 14, to: at('D16', 0), v: countLine('e5-s10-cleared')},
  {from: at('Z1', 0) + 10, to: at('Z1', 1), v: columnsR('e5-s10-cleared')},
];

// =====================================================================================================================
// The depth demo's DevTools console (D11B–D11F): REAL captured rows (CONSOLE in files.gen.ts, Chrome's grouping). While it is
// docked, the page view scrolls down a little (VIEW_C) so all three columns stay visible above it.
// =====================================================================================================================
const CONSOLE_H = 330;
const consoleOpen = mid('D11B', 2, 0.3);
const clearX = mid('D11B', 2, 0.75);
const consoleClose = mid('D11F', 0, 0.8);
const ease3 = (t: number) => 1 - Math.pow(1 - t, 3);
const consoleK = (f: number) => ease3(prog(f, consoleOpen, consoleOpen + 12)) * (1 - ease3(prog(f, consoleClose, consoleClose + 12)));
const consoleH = (f: number) => CONSOLE_H * consoleK(f);
const VIEW_C: Rect = {...VIEW, y: 150};
const viewAt = (f: number): Rect => ({...VIEW, y: VIEW.y + (VIEW_C.y - VIEW.y) * consoleK(f)});
const CLEARED: ConsoleRow = {text: 'Console was cleared', count: 1, cleared: true};
const logged = (name: string) => (CONSOLE[name] ?? []).filter((m) => m.type !== 'debug'); // Chrome hides [vite] debug rows by default
const consoleRowsAt = (f: number): ConsoleRow[] => {
  if (f < clearX) return groupConsole(logged('e5-x1-log')); // the save's fast-refresh rows, until we clear
  const msgs = [];
  if (f >= menu5 + 3) msgs.push(...logged('e5-s8-done'));
  if (f >= menu6 + 3) msgs.push(...logged('e5-s8-doing'));
  if (f >= saveX2 + 12) msgs.push(...logged('e5-x2-nolog'));
  return [CLEARED, ...groupConsole(msgs)];
};
/** Like Chrome, the console keeps the newest rows in view; when the voice points at an older row, it is scrolled up to it. */
const visibleRows = (rows: ConsoleRow[], focusFrom?: number) => {
  const room = CONSOLE_H - CONSOLE_TABS_H - CONSOLE_BAR_H - 6;
  const fits = (from: number) => {
    const out: ConsoleRow[] = [];
    let used = 0;
    for (let i = from; i < rows.length; i++) {
      used += CONSOLE_ROW_H;
      if (used > room) break;
      out.push(rows[i]);
    }
    return out;
  };
  const n = Math.floor(room / CONSOLE_ROW_H);
  const first = Math.max(0, rows.length - n);
  if (focusFrom !== undefined && focusFrom < first) {
    const from = Math.max(0, focusFrom - 1);
    return {rows: fits(from), shift: from};
  }
  return {rows: rows.slice(first), shift: first};
};
// console focus: the k-th `moved …` row of the full list at that frame
type CSel = {kind: 'moved'; k: number};
const CONSOLE_FOCUS: Span<[CSel, CSel]>[] = [
  {from: at('D11D', 1), to: mid('D11D', 1, 0.5), v: [{kind: 'moved', k: 0}, {kind: 'moved', k: 0}]},
  {from: mid('D11D', 1, 0.5), to: at('D11D', 2), v: [{kind: 'moved', k: 1}, {kind: 'moved', k: 1}]},
  {from: at('D11D', 2), to: at('D11E', 0), v: [{kind: 'moved', k: 0}, {kind: 'moved', k: 1}]}, // both rows, the whole beat (review r1 M2)
  {from: at('D11E', 1), to: at('D11E', 2), v: [{kind: 'moved', k: 0}, {kind: 'moved', k: 1}]},
];
const consoleFocus = (f: number, all: ConsoleRow[]): [number, number] | undefined => {
  const s = active(CONSOLE_FOCUS, f);
  if (!s) return undefined;
  const idx = (c: CSel) => {
    return all.map((r, i) => (r.text.startsWith('moved ') ? i : -1)).filter((i) => i >= 0)[c.k] ?? -1;
  };
  const a = idx(s[0]);
  const z = idx(s[1]);
  return a < 0 || z < 0 ? undefined : [a, z];
};

// =====================================================================================================================
// The mouse pointer
// =====================================================================================================================
const inBrowser = (x: number, y: number) => {
  const p = shotToWindow(BR_SPLIT.w, BR_SPLIT.h, VIEW, x, y, 0, true);
  return {x: BR_SPLIT.x + p.x, y: BR_SPLIT.y + p.y};
};
const centre = (r: {x: number; y: number; w: number; h: number}) => inBrowser(r.x + r.w / 2, r.y + r.h / 2);
/** The centre of a page element while the console may be docked (the view and the page height at frame f). */
const centreC = (r: {x: number; y: number; w: number; h: number}, f: number) => {
  const p = shotToWindow(BR_SPLIT.w, BR_SPLIT.h, viewAt(f), r.x + r.w / 2, r.y + r.h / 2, consoleH(f), true);
  return {x: BR_SPLIT.x + p.x, y: BR_SPLIT.y + p.y};
};
const clearBtn = {x: BR_SPLIT.x + 30, y: BR_SPLIT.y + BR_SPLIT.h - CONSOLE_H + CONSOLE_TABS_H + CONSOLE_BAR_H / 2};
const REST = {x: 1860, y: 330};
const go = (atF: number, to: {x: number; y: number}, arrive: number, click = false, right = false): PointerMove => ({at: atF, x: to.x + 4, y: to.y + 6, dur: Math.max(4, arrive - atF), click, right});
const rest = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 30});
const hide = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 1, hide: true});
const show = (f: number, x = 1700, y = 700): PointerMove => ({at: f, x, y, dur: 1});
const near = (r: Rect, dx = 60, dy = 30) => ({x: centre(r).x + dx, y: centre(r).y + dy});
const tab = (p: string, f: number, arrive: number): PointerMove[] => [show(f - 1, 900, 300), go(f, {x: tabX(p, arrive), y: TAB_Y}, arrive, true)];
const POINTER: PointerMove[] = [
  {at: 6, x: 1700, y: 930, dur: 1},
  {at: at('O1', 0) + 12, x: 1500, y: 520, dur: 120},
  {at: mid('O1', 0, 0.75), x: REST.x, y: REST.y, dur: 50},
  hide(at('O1', 1)),
  // A3: tick; A4: wait on the first Delete; A5: click it
  show(at('A3', 1)),
  go(at('A3', 1) + 1, centre(cardEl('e5-v1-stored', 'Write the plan', 'check')), tick1, true),
  rest(tick1 + 12),
  go(at('A4', 0) + 6, centre(cardEl('e5-s1-tick', 'Write the plan', 'delete')), at('A4', 0) + 40),
  go(at('A5', 0), centre(cardEl('e5-s1-tick', 'Write the plan', 'delete')), del1, true),
  rest(del1 + 12),
  hide(at('A6', 0)),
  // A8: tick and delete again
  show(at('A8', 1)),
  go(at('A8', 1) + 1, centre(cardEl('e5-v2-computed', 'Write the plan', 'check')), tick2, true),
  go(tick2 + 6, centre(cardEl('e5-s2-tick', 'Write the plan', 'delete')), del2, true),
  rest(del2 + 12),
  hide(at('A9', 0)),
  // B3: Edit, select the draft, type; B4: wait on Save; B5: click it
  show(at('B3', 0)),
  go(at('B3', 0) + 1, centre(cardEl('e5-v3-copy', 'Write the plan', 'edit')), edit1, true),
  go(at('B3', 1), centre(draftBox('e5-s3-edit')), sel1, true),
  go(sel1 + 8, near(draftBox('e5-s3-edit'), 40, 60), sel1 + 30),
  go(at('B4', 0) + 4, centre(btnR('e5-s3-type-17', 'Save')), at('B4', 0) + 40),
  go(at('B5', 0), centre(btnR('e5-s3-type-17', 'Save')), save1, true),
  rest(save1 + 12),
  hide(at('B6', 0)),
  // B7: the same with the id
  show(at('B7', 0)),
  go(mid('B7', 0, 0.3), centre(cardEl('e5-v4-id', 'Write the plan', 'edit')), edit2, true),
  go(edit2 + 4, centre(draftBox('e5-s4-edit')), sel2, true),
  go(mid('B7', 0, 0.88), centre(btnR('e5-s4-type-17', 'Save')), save2, true),
  rest(save2 + 12),
  hide(at('B7', 1) + 30),
  // B8: the tasks.ts tab
  ...tab(P.tasks, mid('B8', 0, 0.2), mid('B8', 0, 0.35)),
  hide(mid('B8', 0, 0.5)),
  ...tab(P.board, at('B12', 0) - 18, at('B12', 0) + 2),
  hide(at('B12', 0) + 14),
  ...tab(P.list, at('B14', 0) - 18, at('B14', 0) + 2),
  hide(at('B14', 0) + 14),
  ...tab(P.card, at('B15', 0) - 18, at('B15', 0) + 2),
  hide(at('B15', 0) + 14),
  // B16: two menus
  show(at('B16', 0)),
  go(at('B16', 0) + 1, centre(cardEl('e5-v8-card', 'Write the plan', 'select')), menu1, true),
  go(menu1 + 6, centre(cardEl('e5-s5-doing', 'Record the video', 'select')), menu2, true),
  rest(menu2 + 12),
  // C1: the new file
  ...tab(P.board, at('B17', 0) - 16, at('B17', 0) + 2),
  hide(at('B17', 0) + 14),
  ...tab(P.tasks, mid('B17', 0, 0.66) - 16, mid('B17', 0, 0.66)),
  hide(mid('B17', 0, 0.66) + 12),
  ...tab(P.board, at('C1', 0) - 18, at('C1', 0) + 2),
  ...CLOSES.map(([q, t]): PointerMove => go(t - 10, {x: tabCloseX(q, t - 10), y: TAB_Y}, t, true)),
  go(NEW_FILTER.treeIn + 14, srcRowPt, NEW_FILTER.rclick, true, true),
  go(NEW_FILTER.rclick + 4, menuItemPt, NEW_FILTER.pick, true),
  hide(NEW_FILTER.open),
  ...tab(P.board, at('C3', 0) - 18, at('C3', 0) + 2),
  hide(at('C3', 0) + 14),
  // C3: the filter box, type
  show(at('C3', 1)),
  go(at('C3', 1) + 1, centre(filterBox('e5-v10-board')), clickF1, true),
  go(clickF1 + 8, near(filterBox('e5-v10-board'), 80, -50), clickF1 + 30),
  hide(at('C4', 0)),
  ...tab(P.filter, at('C6', 0) - 18, at('C6', 0) + 2),
  hide(at('C6', 0) + 14),
  ...tab(P.board, at('C7', 0) - 18, at('C7', 0) + 2),
  hide(at('C7', 0) + 14),
  // C8: the filter box again, then clear it
  show(at('C8', 0)),
  go(at('C8', 0) + 1, centre(filterBox('e5-v12-board')), clickF2, true),
  go(clickF2 + 8, near(filterBox('e5-v12-board'), 80, -50), clickF2 + 30),
  rest(at('C9', 0)),
  hide(at('C9', 0) + 30),
  // C12: Build the demo to Doing; C13: box, type, vote, wait on the menu; C14: choose Doing
  show(at('C12', 1)),
  go(at('C12', 1) + 1, centre(cardEl('e5-v13-columns', 'Build the demo', 'select')), menu3, true),
  go(at('C13', 0) + 1, centre(cardEl('e5-s7-doing', 'Write the plan', 'box')), clickBox, true),
  go(mid('C13', 0, 0.34), centre(cardEl('e5-s7-doing', 'Write the plan', 'votes')), vote, true),
  go(vote + 8, centre(cardEl('e5-s7-vote', 'Write the plan', 'select')), vote + 40),
  go(at('C14', 0), centre(cardEl('e5-s7-vote', 'Write the plan', 'select')), menu4, true),
  rest(menu4 + 12),
  hide(at('C15', 0)),
  // D2: the new file
  go(NEW_REDUCER.treeIn + 10, srcRowPt, NEW_REDUCER.rclick, true, true),
  go(NEW_REDUCER.rclick + 3, menuItemPt, NEW_REDUCER.pick, true),
  hide(NEW_REDUCER.open),
  ...tab(P.board, at('D8', 0) - 18, at('D8', 0) + 2),
  hide(at('D8', 0) + 14),
  // D11B: the reducer tab; the console's clear button. D11C: wait on Build the demo's menu; D11D: Done. D11E: Record the video.
  ...tab(P.reducer, mid('D11B', 0, 0.3) - 16, mid('D11B', 0, 0.3)),
  hide(mid('D11B', 0, 0.3) + 12),
  show(clearX - 24, 1700, 640),
  go(clearX - 22, clearBtn, clearX, true),
  go(at('D11C', 0) + 4, centreC(cardEl('e5-x1-log', 'Build the demo', 'select'), at('D11C', 0)), at('D11C', 0) + 40),
  go(at('D11D', 0), centreC(cardEl('e5-x1-log', 'Build the demo', 'select'), at('D11D', 0)), menu5, true),
  hide(menu5 + 14), // REST would sit on a card's Edit button in the scrolled view
  show(at('D11E', 2), 1700, 640),
  go(at('D11E', 2) + 2, centreC(cardEl('e5-s8-done', 'Record the video', 'select'), at('D11E', 2)), menu6, true),
  hide(menu6 + 14),
  hide(at('D11F', 0)),
  ...tab(P.board, at('D12', 1) - 16, at('D12', 1) + 2),
  hide(at('D12', 1) + 14),
  ...tab(P.reducer, at('D13', 0) - 16, at('D13', 0) + 2),
  hide(at('D13', 0) + 14),
  // D15: Clear done
  show(at('D15', 1)),
  go(at('D15', 1) + 1, centre(btnR('e5-v18-case', 'Clear done')), clearDone, true),
  rest(clearDone + 12),
  hide(at('D16', 0)),
  ...tab(P.board, at('Z1', 0) - 16, at('Z1', 0) + 2),
  hide(at('Z1', 0) + 14),
];
POINTER.sort((a, b) => a.at - b.at);

// =====================================================================================================================
// The one label
// =====================================================================================================================
// Checkpoint names go in the description, not on screen (FORMAT-CODEALONG §4).
const LABELS: Span<string>[] = [
  {from: at('A1', 0), to: at('A1', 1), v: "Chapter 1 · Calculate, don't store"},
  {from: at('B1', 0), to: at('B1', 1), v: 'Chapter 2 · Store the id, and one status'},
  {from: at('B3', 1), to: mid('B3', 1, 0.5), v: '⌘ A   /   Ctrl + A'},
  {from: term1, to: at('B11', 1), v: '⌃ `   /   Ctrl + `'},
  {from: at('C1', 0), to: at('C1', 1), v: 'Chapter 3 · Lift state up, and group while rendering'},
  {from: at('D1', 0), to: at('D1', 1), v: 'Chapter 4 · useReducer with typed actions'},
  {from: at('D11B', 2), to: at('D11C', 0), v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: at('D14', 0), to: at('D14', 1), v: '⌃ `   /   Ctrl + `'},
];
// ---------- predict prompts (owner 2026-12-23, as E01.tsx/E02.tsx): "Pause the video and think about it." + a 1.5 s hold, with ONE
// label from that sentence until the answer beat (the next scene's first beat). It wins over any other label in that span. It is
// counted back from the answer beat's start (E01 G8 r2 S5): prompt speech + tail + lead ≈ 2.75 s, plus the hold, plus 0.5 s
// so the label lands in the pause after "…?", before "Pause the video". The list = script.json "pauses" (script_src.py).
const PAUSE_LABEL = '⏸  Pause and think';
const PROMPT_TO_ANSWER_S = 2.75;
const PROMPT_LEAD_S = 0.5;
const PAUSE_HOLD_S = 1.5;
const PAUSE_AT: [string, number, string][] = [['A4', 0, 'A5'], ['B4', 0, 'B5'], ['C4', 0, 'C5'], ['C13', 0, 'C14'], ['D11C', 0, 'D11D'], ['D13', 0, 'D14']];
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

// ---------- full-screen diagrams (C5D, D1D): parts appear on the scene's beats; solid background; fade in at the scene start, out
// only after the speech ("Back to the code"), so the last part is fully visible for its whole beat
const TAIL = 18; // frames of silence after a scene's speech (0.6 s, build_lesson_audio.py / script_src.py)
const DIAGRAMS: {id: string; C: typeof LiftDiagram}[] = [
  {id: 'C5D', C: LiftDiagram},
  {id: 'D1D', C: ReducerDiagram},
];
const Diagram: React.FC = () => {
  const f = useCurrentFrame();
  for (const d of DIAGRAMS) {
    const sc = scene(d.id);
    const endF = sc.from + sc.dur;
    if (f < sc.from || f >= endF) continue;
    const out = endF - TAIL + 4; // speech has ended
    const o = Math.min(fade(f, sc.from, 12), 1 - fade(f, out, endF - out));
    return <d.C f={f} beats={(sc.sents ?? [0]).map((_, k) => at(d.id, k))} opacity={o} />;
  }
  return null;
};

// ---------- the opening title card (owner 2026-12-23, series rule): S1, one point per beat; it fades into the split at the scene end
const Opening: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= end('S1')) return null;
  return (
    <TitleCard
      episode="React series · Episode 5"
      title="Structuring state"
      points={['What belongs in state, and in what shape', 'How two components share state', 'How a reducer keeps changes in one place']}
      at={[at('S1', 0), at('S1', 1), at('S1', 2), at('S1', 3)]} // each point on the beat that says it ("First," / "Second," / "And third,")
      out={end('S1') - 12}
    />
  );
};

export const E05: React.FC = () => {
  const f = useCurrentFrame();
  const Lt = layoutAt(MODES, f);
  const lab = labelAt(f);
  const p = activeAt(f);
  const v = view(p, f);
  const bs = shotState(f);
  const sidebar = Math.max(Lt.sidebar, sidebarAt(f));
  const menu = menuOn(f);
  const ft = Lt.panel > 0 && Lt.mode === 'editor+term' ? undefined : codeFocus(f, p);
  const cH = consoleH(f);
  const all = cH > 0 ? consoleRowsAt(f) : [];
  const cf = cH > 0 ? consoleFocus(f, all) : undefined;
  // review r1 M3: from the Done click until the Doing click, the list stays scrolled to just above the first `Board rendered`
  // (the two `moved` rows), focus or not; after the Doing click it stays on that click's rows (the 3rd/4th `moved`), until the
  // log is deleted. So it never jumps between the demo's beats.
  const movedIdx = all.map((r, i) => (r.text.startsWith('moved ') ? i : -1)).filter((i) => i >= 0);
  const boardRow = all.findIndex((r) => r.text === 'Board rendered');
  const anchor =
    f >= menu6 + 3 && f < saveX2 + 12 && movedIdx.length >= 4
      ? movedIdx[2] - 1
      : f >= menu5 + 3 && f < menu6 + 3 && boardRow >= 0
        ? boardRow
        : undefined;
  const focusFrom = cf ? (anchor === undefined ? cf[0] : Math.min(cf[0], anchor)) : anchor;
  const {rows, shift} = visibleRows(all, focusFrom);
  return (
    <Desk>
      {!timing.provisional && <Audio src={staticFile('lessons/E05/voice.wav')} />}
      <Place s={Lt.editor}>
        {(w, h) => (
          <EditorWindow
            w={w}
            h={h}
            f={f}
            project="tasklane"
            title="tasklane — Visual Studio Code"
            tree={sidebar > 4 ? treeAt(f) : null}
            sidebar={sidebar}
            tabs={tabsAt(f).map((q) => ({path: q, name: NAME(q), dirty: dirtyAt(q, f)}))}
            activeTab={p}
            text={v.text}
            lang="tsx"
            scrollTop={scrollOf(p, f)}
            focus={ft}
            cursor={caretOn(p, f) ? v.cursor : null}
            selection={v.selection}
            typing={!!v.typing}
            breadcrumb={`src  ›  ${NAME(p)}`}
            panel={Lt.panel}
            panelSteps={PANEL_STEPS}
            panelFocus={active(PANEL_FOCUS, f)}
            sidebarSlot={menu ? <TreeMenu x={MENU.x} y={MENU.y} items={['New File…', 'New Folder…', '-', 'Reveal in Finder', 'Open in Integrated Terminal']} hi={f >= menu.pick - 6 ? 0 : undefined} /> : undefined}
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
            shotSize={SHOT_SIZE}
            view={viewAt(f)}
            top
            focus={active(BROWSER_FOCUS, f) ?? null}
            focusMargin={4}
            consoleH={cH}
            consolePanel={
              <ConsolePanel
                w={w}
                h={CONSOLE_H}
                rows={rows}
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

// keep the kit's colour import used (the terminal colours above are literal, matching VS Code's error red)
void K;
