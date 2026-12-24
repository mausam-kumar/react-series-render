/**
 * E03 · "Updating arrays and objects" (code-along, Part 1, Episode 3; 4 chapters + a short opening step).
 * Script: lessons/E03/script.json (source: script_src.py). Format rules: production/FORMAT-CODEALONG.md. Kit: ../../codealong.
 *
 * Timing: ./timing.json, the shape build_lesson_audio.py writes. Until the voice exists it is an ESTIMATE (word counts at
 * 155 wpm + marked holds); the builder overwrites it and everything below follows, because every screen action is placed on
 * a beat: at(scene, beat) or mid(scene, beat, fraction).
 *
 * Facts: the browser shows real screenshots (lessons/E03/captures/e3-*.png: Chrome 158, React 19.3.1, vite 8.4.4, Strict
 * Mode on) and the console panel is drawn from the real console messages of the same run (CONSOLE in files.gen.ts). The code
 * is the real step files (files.gen.ts, from lessons/E03/steps via make_steps.py): every save point is checked to equal its
 * step file (checkStages), so the screen always ends on what the viewer has.
 *
 * The E01 treatment (owner 2026-12-24, "same treatment as ep 01"): T1 = the opening title card (kit TitleCard); every predict
 * question ends with "Pause the video and think about it." + a 1.5 s hold, with the one label "⏸  Pause and think" (PAUSES);
 * three full-screen diagrams (A7D, B9, D12D, ./Diagram.tsx), each fully visible until its speech ends; and a real experiment in
 * ch2 (B8B–B8C): a temporary log in toggle shows `false true` (a new array, the same first task). That log is typed, saved
 * (real captures e3-s4-log-*) and deleted again with toggle's body in B10, so the s5-map save still equals its step file.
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
import {PathCopyDiagram, SameArrayDiagram, ShallowDiagram} from './Diagram';

const {APP_S0, APP_S1, APP_S2, APP_S3, APP_S4, APP_S5, APP_S6, APP_S7, APP_S8, APP_S9, APP_S10, APP_S11, APP_S12} = FILES;
type Cap = {type: string; text: string};
const CONSOLE = ((FILES as Record<string, unknown>).CONSOLE ?? {}) as Record<string, Cap[]>;
const RECTS = ((FILES as Record<string, unknown>).RECTS ?? {}) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const timing = timingJson as unknown as {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
export const E03_TOTAL = timing.total;
const {at, mid, beatEnd, end, scene} = makeClock(timing);
const E = (id: string, b: number) => beatEnd(id, b) - 4;

// =====================================================================================================================
// App.tsx: typed stages, checked against the real step file at every save
// =====================================================================================================================
const stages: Stage[] = [];
let text = APP_S0;
const MAX_CPS = 26; // FORMAT-CODEALONG.md §3: never faster than ~25 characters a second
const SPEED: string[] = [];
const push = (s: Stage) => {
  const n = s.ins.replace(/^ +/, '').replace(/\n */g, '\n').length; // leading indentation: the editor indents for you
  if (n > 4 && (n / Math.max(1, s.typeTo - s.typeFrom)) * 30 > MAX_CPS) SPEED.push(`"${s.ins.slice(0, 30)}" ${((n / (s.typeTo - s.typeFrom)) * 30).toFixed(0)} cps`);
  stages.push(s);
  text = applyStage(text, s);
  return s;
};
const before = (anchor: string) => insertAt(text, anchor, '', {before: true});
const after = (anchor: string) => insertAt(text, anchor, '');
/** Type `ins` at `pos`, from frame `from`, done by `latest` at the latest. */
const add = (pos: number, ins: string, from: number, latest: number) => {
  const t = typeSpan(from, ins.replace(/\n */g, '\n').length, latest);
  return push({at: pos, ins, typeFrom: t.from, typeTo: t.to});
};
/** Select `old` (the sweep), delete it, then type `ins` in its place ('' = just delete). */
const replaceAt = (pos: number, del: number, ins: string, from: number, to: number) => {
  const selectTo = from + Math.min(14, Math.max(6, Math.round((to - from) * 0.25)));
  const deleteAt = selectTo + 4;
  const t = typeSpan(deleteAt + 3, ins.replace(/\n */g, '\n').length, to);
  return push({at: pos, del, ins, selectFrom: from, selectTo, deleteAt, typeFrom: ins ? t.from : deleteAt, typeTo: ins ? t.to : deleteAt + 1});
};
const replace = (old: string, ins: string, from: number, to: number) => replaceAt(before(old), old.length, ins, from, to);
/** New whole lines typed at the start of the line at `pos`: for each line, Enter first (the old line moves down), then the text.
 * The window [from, to] is shared between the lines by their length. */
const lines = (pos: number, block: string, from: number, to: number) => {
  const ls = block.match(/[^\n]*\n/g) ?? [];
  if (ls.join('') !== block) throw new Error(`E03: block must end with a newline: ${block.slice(0, 30)}`);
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

const SAVES: [number, string][] = [];
const saveAt = (frame: number, expected: string, name: string) => {
  checkStages(APP_S0, stages, expected, name);
  SAVES.push([frame, name]);
  return frame;
};
const B = (id: string, b: number, a = 0.05, z = 0.95): [number, number] => [mid(id, b, a), mid(id, b, z)];

// ---------- Opening: tasks become data (s1)
linesBefore('export default function App() {', 'type Task = {\n  id: string\n  title: string\n  done: boolean\n}\n\n', ...B('O3', 0, 0.3));
linesBefore('export default function App() {', 'const TASKS: Task[] = [\n', ...B('O3', 1, 0.35));
linesBefore('export default function App() {',
  "  { id: 't1', title: 'Write the plan', done: false },\n  { id: 't2', title: 'Build the demo', done: false },\n  { id: 't3', title: 'Record the video', done: false },\n]\n\n",
  ...B('O3', 2, 0.02, 0.98));
lines(after("  console.log('Board rendered')\n"), '  const [tasks] = useState(TASKS)\n', ...B('O4', 0, 0.3, 0.75));
add(after('<TaskList'), ' tasks={tasks}', mid('O4', 1, 0.3), E('O4', 1));
add(after('function TaskList('), '{ tasks }: { tasks: Task[] }', mid('O5', 0, 0.3), E('O5', 0));
replace('      <TaskCard number={1} title="Write the plan" />\n      <TaskCard number={2} title="Build the demo" />\n      <TaskCard number={3} title="Record the video" />\n',
  '      {tasks.map((task, i) => (\n', ...B('O5', 1, 0.1));
linesBefore('    </ul>', '        <TaskCard\n          key={task.id}\n          number={i + 1}\n          task={task}\n        />\n      ))}\n', ...B('O5', 2, 0.05));
replace('title }: {', 'task }: {', mid('O6', 0, 0.12), mid('O6', 0, 0.3));
replace('  title: string\n}) {', '  task: Task\n}) {', mid('O6', 0, 0.32), mid('O6', 0, 0.55));
add(before("title)\n  const [votes"), 'task.', mid('O6', 0, 0.62), mid('O6', 0, 0.75));
add(before('title} <input'), 'task.', mid('O6', 0, 0.8), mid('O6', 0, 0.95));
const saveS1 = saveAt(mid('O6', 1, 0.04), APP_S1, 's1-data');

// ---------- Chapter 1 (s2, s3)
add(after('const [tasks'), ', setTasks', mid('A1', 1, 0.12), mid('A1', 1, 0.3));
lines(after('useState(TASKS)\n'), "  const [text, setText] = useState('')\n", ...B('A1', 1, 0.45));
const RET = '  return (\n    <main>';
linesBefore(RET, '\n  function handleAdd() {\n    const task = {\n', ...B('A2', 0, 0.2));
linesBefore(RET, '      id: crypto.randomUUID(),\n      title: text,\n      done: false,\n    }\n', ...B('A2', 1, 0.1));
linesBefore(RET, '    tasks.push(task)\n    setTasks(tasks)\n', ...B('A2', 2, 0.35));
linesBefore(RET, "    console.log('tasks has', tasks.length)\n  }\n\n", ...B('A2', 3, 0.1));
linesBefore('      <Panel>', '      <input\n        value={text}\n        onChange={e => setText(e.target.value)}\n      />\n', ...B('A3', 0, 0.15));
linesBefore('      <Panel>', '      <button onClick={handleAdd}>Add</button>\n', ...B('A3', 1, 0.2));
const saveS2 = saveAt(mid('A3', 2, 0.06), APP_S2, 's2-push');
replace('    tasks.push(task)\n    setTasks(tasks)\n', '    setTasks([...tasks, task])\n', ...B('A10B', 1, 0.25, 0.98));
replace("console.log('tasks has', tasks.length)", "setText('')", mid('A11', 1, 0.05), mid('A11', 1, 0.75));
const saveS3 = saveAt(mid('A11', 1, 0.9), APP_S3, 's3-spread');

// ---------- Chapter 2 (s4, s5)
lines(after("useState('')\n"), '  const [previous, setPrevious] = useState(tasks)\n', ...B('B1', 1, 0.4));
const UNDER_ADD = "    setText('')\n  }\n\n";
linesBefore(RET, '  function toggle(id: string) {\n', ...B('B2', 0, 0.3));
linesBefore(RET, '    const next = [...tasks]\n', ...B('B2', 1, 0.45));
linesBefore(RET, '    const task = next.find(t => t.id === id)!\n', ...B('B2', 2, 0.1));
linesBefore(RET, '    task.done = !task.done\n    setPrevious(tasks)\n    setTasks(next)\n  }\n\n', ...B('B2', 3, 0.05));
linesBefore(RET, '  function undo() {\n    setTasks(previous)\n  }\n\n', ...B('B3', 0, 0.3));
linesBefore('      <Panel>', '      <button onClick={undo}>Undo</button>\n', mid('B3', 1, 0.02), mid('B3', 1, 0.45));
add(after('<TaskList tasks={tasks}'), ' onToggle={toggle}', mid('B3', 1, 0.55), E('B3', 1));
replace('{ tasks }: { tasks: Task[] }', '{ tasks, onToggle }: {\n  tasks: Task[]\n  onToggle: (id: string) => void\n}', ...B('B4', 0, 0.1));
linesBefore('        />\n      ))}', '          onToggle={() => onToggle(task.id)}\n', ...B('B4', 1, 0.25));
add(after('function TaskCard({ number, task'), ', onToggle', mid('B5', 0, 0.2), mid('B5', 0, 0.45));
linesBefore("}) {\n  console.log('TaskCard", '  onToggle: () => void\n', ...B('B5', 0, 0.5));
linesBefore('      #{number}', '      <input\n        type="checkbox"\n        checked={task.done}\n        onChange={onToggle}\n      />\n', ...B('B5', 1, 0.2));
const saveS4 = saveAt(mid('B6', 0, 0.06), APP_S4, 's4-mutate');
// B8B (depth, temporary): a log of two identity checks under the copy; deleted again with toggle's body in B10
const TEST_LOG = '    console.log(next === tasks, next[0] === tasks[0])\n';
lines(after('    const next = [...tasks]\n'), TEST_LOG, ...B('B8B', 1, 0.3));
const saveLog = saveAt(mid('B8B', 2, 0.82), APP_S4.replace('    const next = [...tasks]\n', '    const next = [...tasks]\n' + TEST_LOG), 's4-log (temporary)');
replace('    const next = [...tasks]\n' + TEST_LOG + '    const task = next.find(t => t.id === id)!\n    task.done = !task.done\n    setPrevious(tasks)\n    setTasks(next)\n', '', ...B('B10', 0, 0.6));
linesBefore('  }\n\n  function undo', '    setPrevious(tasks)\n    setTasks(tasks.map(t =>\n', ...B('B10', 1, 0.05));
linesBefore('  }\n\n  function undo', '      t.id === id ? { ...t, done: !t.done } : t\n    ))\n', ...B('B10', 2, 0.05));
const saveS5 = saveAt(mid('B11', 0, 0.03), APP_S5, 's5-map');

// ---------- Chapter 3 (s6, s7, s8)
linesBefore('  function undo() {', '  function remove(id: string) {\n    setTasks(tasks.filter(t => t.id !== id))\n  }\n\n', ...B('C1', 1, 0.25));
replace('        <TaskList tasks={tasks} onToggle={toggle} />\n', '        <TaskList\n          tasks={tasks}\n          onToggle={toggle}\n          onDelete={remove}\n        />\n', ...B('C2', 0, 0.02, 0.98));
add(after('TaskList({ tasks, onToggle'), ', onDelete', mid('C2', 1, 0.08), mid('C2', 1, 0.2));
linesBefore("}) {\n  console.log('TaskList", '  onDelete: (id: string) => void\n', ...B('C2', 1, 0.22, 0.5));
linesBefore('        />\n      ))}', '          onDelete={() => onDelete(task.id)}\n', ...B('C2', 1, 0.55));
add(after('TaskCard({ number, task, onToggle'), ', onDelete', mid('C2', 2, 0.05), mid('C2', 2, 0.2));
linesBefore("}) {\n  console.log('TaskCard", '  onDelete: () => void\n', ...B('C2', 2, 0.22, 0.45));
linesBefore('    </li>\n  )\n}', '      <button onClick={onDelete}>Delete</button>\n', ...B('C2', 2, 0.5));
const saveS6 = saveAt(mid('C3', 0, 0.05), APP_S6, 's6-delete');
linesBefore('  function undo() {', '  function sortByTitle() {\n    setTasks(tasks.sort((a, b) =>\n', ...B('C5', 0, 0.3));
linesBefore('  function undo() {', '      a.title.localeCompare(b.title)\n    ))\n  }\n\n', ...B('C5', 1, 0.05, 0.9));
linesBefore('      <Panel>', '      <button onClick={sortByTitle}>Sort A-Z</button>\n', ...B('C5', 2, 0.05, 0.7));
const saveS7 = saveAt(mid('C5', 2, 0.8), APP_S7, 's7-sort');
replaceAt(before('tasks.sort(') + 'tasks.'.length, 4, 'toSorted', mid('C10', 0, 0.2), mid('C10', 0, 0.7));
const saveS8 = saveAt(mid('C10', 0, 0.85), APP_S8, 's8-sorted');

// ---------- Chapter 4 (s9 … s12)
linesBefore('type Task = {', 'type Item = { id: string; text: string; done: boolean }\n\n', ...B('D1', 1, 0.3));
linesBefore('}\n\nconst TASKS', '  items: Item[]\n', ...B('D1', 2, 0.35));
add(after("'Write the plan', done: false"),
  ",\n    items: [\n      { id: 'c1', text: 'List the steps', done: false },\n      { id: 'c2', text: 'Pick a date', done: false },\n    ]",
  mid('D2', 0, 0.3), E('D2', 0));
add(after("'Build the demo', done: false"), ",\n    items: [{ id: 'c3', text: 'Set up', done: false }]", mid('D2', 1, 0.03), mid('D2', 1, 0.7));
add(after("'Record the video', done: false"), ',\n    items: []', mid('D2', 1, 0.72), mid('D2', 1, 0.98));
linesBefore('    }\n    setTasks([...tasks, task])', '      items: [],\n', ...B('D2', 2, 0.35));
const saveS9 = saveAt(mid('D3', 0, 0.05), APP_S9, 's9-items-data');
linesBefore('    </li>\n  )\n}', '      <ul>\n        {task.items.map(item => (\n          <li key={item.id}>\n', ...B('D4', 0, 0.2));
linesBefore('    </li>\n  )\n}', '            <input\n              type="checkbox"\n              checked={item.done}\n              onChange={() => onToggleItem(item.id)}\n            />\n', ...B('D4', 1, 0.15));
linesBefore('    </li>\n  )\n}', '            {item.text}\n          </li>\n        ))}\n      </ul>\n', ...B('D4', 2, 0.15));
replace('{ number, task, onToggle, onDelete }: {', '{\n  number, task, onToggle, onDelete, onToggleItem,\n}: {', mid('D5', 0, 0.1), mid('D5', 0, 0.6));
linesBefore("}) {\n  console.log('TaskCard", '  onToggleItem: (itemId: string) => void\n', ...B('D5', 0, 0.62));
replace('{ tasks, onToggle, onDelete }: {', '{\n  tasks, onToggle, onDelete, onToggleItem,\n}: {', mid('D5', 1, 0.05), mid('D5', 1, 0.5));
linesBefore("}) {\n  console.log('TaskList", '  onToggleItem: (id: string, itemId: string) => void\n', ...B('D5', 1, 0.52));
linesBefore('        />\n      ))}', '          onToggleItem={itemId =>\n            onToggleItem(task.id, itemId)\n          }\n', ...B('D5', 2, 0.05, 0.62));
linesBefore('        />\n      </Panel>', '          onToggleItem={toggleItem}\n', ...B('D5', 2, 0.66));
linesBefore('  function remove(id: string) {', '  function toggleItem(id: string, itemId: string) {\n', ...B('D6', 0, 0.45));
linesBefore('  function remove(id: string) {', '    const next = structuredClone(tasks)\n', ...B('D6', 1, 0.55));
linesBefore('  function remove(id: string) {',
  '    const task = next.find(t => t.id === id)!\n    const item = task.items.find(i => i.id === itemId)!\n    item.done = !item.done\n', ...B('D6', 2, 0.05));
linesBefore('  function remove(id: string) {', '    console.log(next.map((t, i) => t === tasks[i]))\n', ...B('D7', 0, 0.3));
linesBefore('  function remove(id: string) {', '    setTasks(next)\n  }\n\n', mid('D7', 1, 0.05), mid('D7', 1, 0.3));
const saveS10 = saveAt(mid('D7', 1, 0.38), APP_S10, 's10-clone');
replace('    const next = structuredClone(tasks)\n    const task = next.find(t => t.id === id)!\n    const item = task.items.find(i => i.id === itemId)!\n    item.done = !item.done\n', '', ...B('D10', 0, 0.6));
const LOG = '    console.log(next.map((t, i) => t === tasks[i]))';
linesBefore(LOG, '    const next = tasks.map(t => {\n      if (t.id !== id) return t\n', ...B('D10', 1, 0.05));
linesBefore(LOG, '      const items = t.items.map(i =>\n        i.id === itemId ? { ...i, done: !i.done } : i\n      )\n', ...B('D10', 2, 0.1));
linesBefore(LOG, '      return { ...t, items }\n    })\n', ...B('D10', 3, 0.15));
const saveS11 = saveAt(mid('D11', 0, 0.04), APP_S11, 's11-path');
replace(LOG + '\n', '', mid('D15', 0, 0.2), mid('D15', 0, 0.55));
const saveS12 = saveAt(mid('D15', 0, 0.75), APP_S12, 's12-end');
export const E03_SPEED = SPEED; // typing faster than MAX_CPS (checked by the stills script; must be empty)

const view = (f: number) => stagesAt(APP_S0, stages, f);
const lineIn = (t: string, needle: string) => {
  const i = t.indexOf(needle);
  if (i < 0) throw new Error(`E03: "${needle}" not in the file at that moment`);
  return t.slice(0, i).split('\n').length; // 1-based
};
const L = (f: number, needle: string) => lineIn(view(f).text, needle);

// ---------- code focus (one band at a time): [scene, beat, needle(s), fromFrac, toFrac]
type CF = {from: number; to: number; v: [number, number]};
const CODE_FOCUS: CF[] = [];
const hl = (id: string, b: number, a: string, z?: string, f0 = 0, f1 = 1) => {
  const from = mid(id, b, f0);
  const to = f1 >= 1 ? beatEnd(id, b) : mid(id, b, f1);
  CODE_FOCUS.push({from, to, v: [L(from, a), L(from, z ?? a)]});
};
hl('O2', 0, '<Panel>', undefined, 0.15, 0.45);
hl('O2', 0, 'number={1}', 'number={3}', 0.5, 1);
hl('A7', 0, '    tasks.push(task)');
hl('A7', 1, '    setTasks(tasks)');
hl('A7B', 1, '    setTasks(tasks)');
hl('A10', 1, '    tasks.push(task)');
hl('A11', 0, 'setTasks([...tasks, task])');
hl('A12', 2, 'setTasks([...tasks, task])');
hl('A13', 0, 'setTasks([...tasks, task])', undefined, 0, 0.7);
hl('B12', 2, '? { ...t, done: !t.done }');
hl('B13', 0, 'setTasks(tasks.map', '? { ...t, done: !t.done }', 0, 0.7);
hl('C1', 2, 'tasks.filter(');
hl('C4', 2, '          key={task.id}');
hl('C7', 2, 'tasks.sort(');
hl('C7', 3, 'tasks.sort(');
hl('C9', 0, 'tasks.sort(');
hl('C9', 1, 'tasks.filter(', undefined, 0, 0.5);
hl('C9', 1, 'setTasks(tasks.map', undefined, 0.5, 1);
hl('C9', 2, 'tasks.sort(');
hl('C11', 0, 'tasks.toSorted(', undefined, 0.53, 0.73); // E03 G8 r1 S1: on "to sorted" … "filter and map" (word share; re-check on the voice)
hl('D3', 1, 'const [tasks, setTasks]');
hl('D9', 0, 'structuredClone(tasks)');
hl('D9', 2, 'structuredClone(tasks)');
hl('D10B', 0, 'const next = tasks.map', undefined, 0, 0.69); // E03 G8 r1 M3: on the words ("the list" … "the task" … "the item")
hl('D10B', 0, 'return { ...t, items }', undefined, 0.69, 0.8);
hl('D10B', 0, '? { ...i, done: !i.done }', undefined, 0.8, 1);
hl('D10B', 1, 'return { ...t, items }');
hl('D15', 1, 'const next = tasks.map', undefined, 0.22, 0.29); // on the words (treatment r1 wording; word share, re-check on the voice)
hl('D15', 1, 'return { ...t, items }', undefined, 0.29, 0.34);
hl('D15', 1, '? { ...i, done: !i.done }', undefined, 0.34, 0.41);
hl('D15', 1, 'if (t.id !== id) return t', undefined, 0.41, 0.56);
const codeFocus = (f: number) => {
  let v: [number, number] | undefined;
  for (const s of CODE_FOCUS) if (f >= s.from && f < s.to) v = s.v;
  return v;
};

// ---------- scrolling: keep the line being typed (or the focused line) in view; split shows ~17 rows
const ROWS = 17;
const scrollKeys: [number, number][] = (() => {
  const events: [number, number][] = [];
  for (const s of stages) {
    const f = (s.selectFrom ?? s.typeFrom) - 8;
    const t = view(Math.max(0, s.selectFrom ?? s.typeFrom)).text;
    events.push([f, t.slice(0, s.at).split('\n').length]);
  }
  for (const c of CODE_FOCUS) events.push([c.from - 6, Math.round((c.v[0] + c.v[1]) / 2)]);
  // chosen views
  events.push([at('O2', 0) + 5, 6]);
  events.push([mid('O2', 1, 0.3), 1]);
  events.push([at('D1', 0), 1]);
  events.push([at('A1', 0) - 6, L(at('A1', 0), 'function Board()') + 6]);
  events.push([at('C1', 0) - 6, L(at('C1', 0), 'function Board()') + 6]);
  events.push([at('B1', 0) - 6, L(at('B1', 0), 'function Board()') + 6]); // E03 G8 r1 S4
  events.push([at('B8B', 0), L(at('B8B', 0), 'function toggle(') + 6]);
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

const caretOn = (f: number) => stages.some((s) => f >= (s.selectFrom ?? s.typeFrom) - 8 && f < s.typeTo + 40);
const dirtyAt = (f: number) => {
  let last = -1;
  for (const [sf] of SAVES) if (sf <= f) last = sf;
  return stages.some((s) => (s.selectFrom ?? s.typeFrom) > last && (s.selectFrom ?? s.typeFrom) <= f);
};

// =====================================================================================================================
// Browser: real screenshots, cropped to the content column; the console docked under the page from A4
// =====================================================================================================================
const BR_SPLIT = rectOf('split', 'browser');
const VIEW: Rect = {x: 405, y: 10, w: 500, h: 320};
const CONSOLE_H = 370;
const SHOT = (n: string) => `lessons/E03/${n}.png`;
const consoleOpen = mid('A4', 0, 0.3);
const consoleH = (f: number) => (f < consoleOpen ? 0 : CONSOLE_H * (1 - Math.pow(1 - prog(f, consoleOpen, consoleOpen + 12), 3)));

const SHOTS: [number, string][] = [[0, 'e3-s0-start']];
const CLEARS: number[] = [];
const RELOADS: number[] = [];
const shotAt = (f: number, name: string) => {
  SHOTS.push([f, name]);
  return f;
};
const typeShots = (prefix: string, n: number, from: number, to: number) => {
  for (let i = 1; i <= n; i++) shotAt(Math.round(from + ((to - from) * i) / (n + 0.3)), `${prefix}-${String(i).padStart(2, '0')}`);
};
shotAt(saveS1 + 14, 'e3-s1-saved');
shotAt(saveS2 + 14, 'e3-s2-saved');
// A4: click the box, type "Fix the bug"
const clickBox1 = mid('A4', 1, 0.18);
shotAt(clickBox1 + 3, 'e3-s2-focus');
typeShots('e3-s2-type', 11, mid('A4', 1, 0.3), E('A4', 1));
const clearA5 = mid('A5', 0, 0.12);
CLEARS.push(clearA5);
const clickAdd1 = mid('A6', 0, 0.5);
shotAt(clickAdd1 + 3, 'e3-s2-add');
const clearA8 = mid('A8', 0, 0.3);
CLEARS.push(clearA8);
const clickEnd = mid('A8', 0, 0.55);
const typeS = mid('A9', 0, 0.4);
shotAt(typeS, 'e3-s2-ghost');
shotAt(saveS3 + 14, 'e3-s3-saved');
const clickBox2 = mid('A12', 0, 0.08);
shotAt(clickBox2 + 8, 'e3-s3-selected');
typeShots('e3-s3-type', 15, mid('A12', 0, 0.3), mid('A12', 0, 0.85));
const clickAdd2 = mid('A12', 0, 0.94);
shotAt(clickAdd2 + 3, 'e3-s3-add');
shotAt(saveS4 + 14, 'e3-s4-saved');
const tick1 = mid('B7', 0, 0.12);
shotAt(tick1 + 3, 'e3-s4-tick1');
const clearB7 = mid('B7', 1, 0.2);
CLEARS.push(clearB7);
const undo1 = mid('B8', 0, 0.5);
shotAt(undo1 + 3, 'e3-s4-undo1');
shotAt(saveLog + 14, 'e3-s4-log-saved');
const clearB8C = mid('B8C', 0, 0.18);
CLEARS.push(clearB8C);
const logClick1 = mid('B8C', 0, 0.6);
shotAt(logClick1 + 3, 'e3-s4-log-click1');
const logClick2 = mid('B8C', 0, 0.85);
shotAt(logClick2 + 3, 'e3-s4-log-click2');
shotAt(saveS5 + 14, 'e3-s5-saved');
const tick2 = mid('B11', 1, 0.15);
shotAt(tick2 + 3, 'e3-s5-tick2');
const undo2 = mid('B12', 0, 0.5);
shotAt(undo2 + 3, 'e3-s5-undo2');
shotAt(saveS6 + 14, 'e3-s6-saved');
const clickNote = mid('C3', 1, 0.3);
shotAt(clickNote + 3, 'e3-s6-notefocus');
typeShots('e3-s6-type', 8, mid('C3', 1, 0.55), E('C3', 1));
const del1 = mid('C4', 0, 0.5);
shotAt(del1 + 3, 'e3-s6-deleted');
shotAt(saveS7 + 14, 'e3-s7-saved');
const clickBox3 = mid('C6', 0, 0.45);
typeShots('e3-s7-type', 8, mid('C6', 0, 0.55), mid('C6', 0, 0.85));
const clickAdd3 = mid('C6', 0, 0.95);
shotAt(clickAdd3 + 3, 'e3-s7-add');
const clearC6 = mid('C6', 1, 0.7);
CLEARS.push(clearC6);
const sort1 = mid('C7', 0, 0.5);
shotAt(sort1 + 3, 'e3-s7-sort');
const clearC8 = mid('C8', 0, 0.58);
CLEARS.push(clearC8);
const typeA = mid('C8', 0, 0.92);
shotAt(typeA, 'e3-s7-ghost');
shotAt(saveS8 + 14, 'e3-s8-saved');
const clickBox5 = mid('C10', 1, 0.12);
typeShots('e3-s8-type', 15, mid('C10', 1, 0.25), mid('C10', 1, 0.62));
const clickAdd5 = mid('C10', 1, 0.7);
shotAt(clickAdd5 + 3, 'e3-s8-add');
const sort2 = mid('C10', 2, 0.25);
shotAt(sort2 + 3, 'e3-s8-sort');
shotAt(saveS9 + 14, 'e3-s9-saved');
const reloadAt = mid('D3', 2, 0.55);
RELOADS.push(reloadAt);
shotAt(reloadAt + 15, 'e3-s9-reload');
shotAt(saveS10 + 14, 'e3-s10-saved');
const clearD8 = mid('D8', 0, 0.3);
CLEARS.push(clearD8);
const tickItem1 = mid('D8', 0, 0.8);
shotAt(tickItem1 + 3, 'e3-s10-tick');
shotAt(saveS11 + 14, 'e3-s11-saved');
const clearD11 = mid('D11', 0, 0.3);
CLEARS.push(clearD11);
const tickItem2 = mid('D12', 0, 0.5);
shotAt(tickItem2 + 3, 'e3-s11-tick');
const clearD13 = mid('D13', 0, 0.3);
CLEARS.push(clearD13);
const tickItem3 = mid('D14', 0, 0.5);
shotAt(tickItem3 + 3, 'e3-s11-untick');
shotAt(saveS12 + 14, 'e3-s12-saved');
SHOTS.sort((a, b) => a[0] - b[0]);

const shotState = (f: number) => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (f >= SHOTS[k][0]) i = k;
  const [t, name] = SHOTS[i];
  const afterReload = RELOADS.includes(t - 15);
  return {name, shot: SHOT(name), swapAt: i > 0 ? t : undefined, prevShot: i > 0 && !afterReload ? SHOT(SHOTS[i - 1][1]) : null, swapLen: name.includes('-type-') ? 3 : 10};
};
const reloading = (f: number) => RELOADS.some((r) => f >= r && f < r + 15);

// ---------- the console: rows from the REAL captured messages (Chrome grouping), newest kept in view
const DATA_CLONE: ConsoleRow[] = [
  {text: "> structuredClone({ id: 't1', onDone() {} })", count: 1},
  {text: "Uncaught DataCloneError: Failed to execute 'structuredClone' on 'Window': onDone() {} could not be cloned.", count: 1, error: true},
];
const CLEARED: ConsoleRow = {text: 'Console was cleared', count: 1, cleared: true};
const consoleRowsAt = (f: number): ConsoleRow[] => {
  // the last clear or reload before f
  let start = 0;
  let cleared = false;
  for (const c of CLEARS) if (c <= f && c >= start) { start = c; cleared = true; }
  for (const r of RELOADS) if (r <= f && r >= start) { start = r; cleared = false; }
  const msgs: Cap[] = [];
  for (const [t, name] of SHOTS) if (t - 1 <= f && t - 1 >= start && (t > 0 || start === 0)) msgs.push(...(CONSOLE[name] ?? []));
  // D9 b2: the real Chrome result of structuredClone on a task with a function (captured as a fact, typed here)
  const extra: ConsoleRow[] = f >= mid('D9', 2, 0.3) && f < at('D10', 0) ? DATA_CLONE : [];
  return [...(cleared ? [CLEARED] : []), ...groupConsole(msgs), ...extra];
};
const rowsH = (r: ConsoleRow) => (r.info ? CONSOLE_ROW_H + 30 : r.error ? CONSOLE_ROW_H + 60 : CONSOLE_ROW_H);
/** Like Chrome, the console keeps the newest rows in view; when the voice points at an older row, it is scrolled up to it. */
const visibleRows = (rows: ConsoleRow[], focusFrom?: number) => {
  const room = CONSOLE_H - CONSOLE_TABS_H - CONSOLE_BAR_H - 6;
  const fit = (from: number) => {
    const out: ConsoleRow[] = [];
    let used = 0;
    for (let i = from; i < rows.length; i++) {
      used += rowsH(rows[i]);
      if (used > room) break;
      out.push(rows[i]);
    }
    return out;
  };
  const out: ConsoleRow[] = [];
  let used = 0;
  let first = rows.length;
  for (let i = rows.length - 1; i >= 0; i--) {
    used += rowsH(rows[i]);
    if (used > room) break;
    out.unshift(rows[i]);
    first = i;
  }
  if (focusFrom !== undefined && focusFrom < first) {
    const from = Math.max(0, focusFrom - 1);
    return {rows: fit(from), shift: from};
  }
  return {rows: out, shift: first};
};
/** Console focus by row text (first match from the end of the full list at that frame). */
type CFocus = {from: number; to: number; rows: string[]; badge?: boolean; first?: boolean};
const CONSOLE_FOCUS: CFocus[] = [
  {from: at('A4', 2), to: at('A5', 0), rows: ['Board rendered', 'TaskCard rendered: Record the video']},
  {from: mid('A6', 1, 0.5), to: at('A6', 2), rows: ['tasks has 4']},
  {from: at('A6', 2), to: at('A7', 0), rows: ['Board rendered'], badge: true},
  {from: at('A9', 2), to: mid('A9', 2, 0.45), rows: ['Board rendered'], badge: true},
  {from: mid('A9', 2, 0.45), to: at('A10', 0), rows: ['TaskCard rendered: Write the plan', 'TaskCard rendered: Fix the bug']},
  {from: at('B8C', 1), to: mid('B8C', 1, 0.5), rows: ['false true'], first: true}, // review r1 S7: both rows, one after the other
  {from: mid('B8C', 1, 0.5), to: at('B8C', 2), rows: ['false true']},
  {from: mid('C7', 1, 0.5), to: at('C7', 2), rows: ['Board rendered'], badge: true},
  {from: at('D8', 1), to: at('D9', 0), rows: ['(3) [false, false, false]']},
  {from: at('D9', 1), to: at('D9', 2), rows: ['(3) [false, false, false]']},
  {from: at('D12', 1), to: at('D12', 2), rows: ['(3) [false, true, true]']},
  {from: at('D14', 1), to: at('D14', 2), rows: ['TaskCard rendered: Write the plan', 'TaskCard rendered: Record the video']},
  {from: at('D14', 2), to: at('D15', 0), rows: ['(3) [false, true, true]']},
];
const consoleFocus = (f: number, all: ConsoleRow[]) => {
  const s = CONSOLE_FOCUS.find((x) => f >= x.from && f < x.to);
  if (!s) return undefined;
  const idx = (t: string, last: boolean) => {
    if (s.first) for (let i = 0; i < all.length; i++) if (all[i].text === t) return i;
    for (let i = all.length - 1; i >= 0; i--) if (all[i].text === t) return i;
    return last ? all.length - 1 : 0;
  };
  const a = idx(s.rows[0], false);
  const z = s.rows.length > 1 ? idx(s.rows[1], true) : a;
  return {rows: [Math.min(a, z), Math.max(a, z)] as [number, number], badge: s.badge ? a : undefined};
};

// ---------- browser focus boxes: element rects of the current screenshot (captured in e3-browser.json)
const pad = (r: {x: number; y: number; w: number; h: number}, d = 3): Rect => ({x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d});
const R = (shot: string) => RECTS[shot] ?? {cards: [], inputs: [], buttons: [], items: []};
/** A card row: the li spans the whole page width, so keep the box inside the crop. */
const card = (shot: string, i: number): Rect => {
  const c = R(shot).cards[i] ?? {x: 0, y: 0, w: 0, h: 0};
  return {x: VIEW.x + 5, y: c.y + 1, w: VIEW.w - 10, h: c.h - 2};
};
const cards = (shot: string): Rect => {
  const cs = R(shot).cards as Rect[];
  if (!cs.length) return {x: 0, y: 0, w: 0, h: 0};
  const y0 = Math.min(...cs.map((c) => c.y));
  const y1 = Math.max(...cs.map((c) => c.y + c.h));
  return {x: VIEW.x + 5, y: y0 + 1, w: VIEW.w - 10, h: y1 - y0 - 2};
};
const textBox = (shot: string): Rect => pad(R(shot).inputs.find((i: {type: string; ph: string}) => i.type === 'text' && !i.ph) ?? {x: 0, y: 0, w: 0, h: 0});
const btnR = (shot: string, label: string, nth = 0) => R(shot).buttons.filter((b: {text: string}) => b.text.startsWith(label))[nth] ?? {x: 0, y: 0, w: 0, h: 0};
const noteBox = (shot: string, i: number) => R(shot).inputs.filter((x: {ph: string}) => x.ph === 'Note')[i] ?? {x: 0, y: 0, w: 0, h: 0};
const taskBox = (shot: string, i: number) => {
  const items = (R(shot).items ?? []) as {y: number}[];
  const cbs = (R(shot).inputs as {type: string; y: number; x: number; w: number; h: number}[]).filter((x) => x.type === 'checkbox' && !items.some((it) => Math.abs(it.y + 4 - x.y) < 14));
  return cbs[i] ?? {x: 0, y: 0, w: 0, h: 0};
};
const itemBox = (shot: string, i: number) => {
  const it = (R(shot).items ?? [])[i];
  if (!it) return {x: 0, y: 0, w: 0, h: 0};
  const cb = (R(shot).inputs as {type: string; y: number; x: number; w: number; h: number}[]).find((x) => x.type === 'checkbox' && Math.abs(x.y - it.y) < 14 && x.x > it.x - 30);
  return cb ?? it;
};

const BROWSER_FOCUS: Span<Rect>[] = [
  {from: saveS1 + 24, to: E('O6', 1), v: cards('e3-s1-saved')},
  {from: saveS2 + 24, to: E('A3', 2), v: pad({...textBox('e3-s2-saved'), w: btnR('e3-s2-saved', 'Add').x + btnR('e3-s2-saved', 'Add').w - textBox('e3-s2-saved').x})},
  {from: at('A6', 1), to: mid('A6', 1, 0.55), v: cards('e3-s2-add')},
  {from: mid('A9', 1, 0.05), to: at('A9', 2), v: card('e3-s2-ghost', 3)},
  {from: at('A10', 0), to: at('A10', 1), v: card('e3-s2-ghost', 3)},
  {from: at('A11', 2), to: at('A12', 0), v: card('e3-s3-saved', 3)},
  {from: at('A12', 1), to: mid('A12', 1, 0.55), v: card('e3-s3-add', 4)},
  {from: mid('A12', 1, 0.55), to: at('A12', 2), v: textBox('e3-s3-add')},
  {from: at('B6', 1), to: at('B7', 0), v: cards('e3-s4-saved')},
  {from: tick1 + 12, to: at('B7', 1), v: card('e3-s4-tick1', 0)},
  {from: at('B8', 1), to: at('B8B', 0), v: card('e3-s4-undo1', 0)},
  {from: at('B8C', 2), to: at('B9', 0) - 6, v: card('e3-s4-log-click2', 0)},
  {from: saveS5 + 24, to: at('B11', 1), v: card('e3-s5-saved', 0)},
  {from: at('B12', 1), to: at('B12', 2), v: card('e3-s5-undo2', 1)},
  {from: saveS6 + 24, to: at('C3', 1), v: pad({...btnR('e3-s6-saved', 'Delete', 0), h: btnR('e3-s6-saved', 'Delete', 2).y + btnR('e3-s6-saved', 'Delete', 2).h - btnR('e3-s6-saved', 'Delete', 0).y})},
  {from: at('C4', 1), to: mid('C4', 1, 0.6), v: card('e3-s6-deleted', 0)},
  {from: mid('C4', 1, 0.6), to: at('C4', 2), v: pad(noteBox('e3-s6-deleted', 0))},
  {from: at('C6', 1), to: mid('C6', 1, 0.6), v: card('e3-s7-add', 2)},
  {from: at('C7', 1), to: mid('C7', 1, 0.5), v: cards('e3-s7-sort')},
  {from: at('C8', 1), to: at('C9', 0), v: cards('e3-s7-ghost')},
  {from: clickAdd5 + 12, to: at('C10', 2), v: card('e3-s8-add', 3)},
  {from: sort2 + 14, to: at('C11', 0), v: card('e3-s8-sort', 0)},
  {from: reloadAt + 30, to: at('D4', 0), v: cards('e3-s9-reload')},
  {from: saveS10 + 24, to: at('D8', 0), v: cards('e3-s10-saved')},
  {from: at('Z1', 0) + 10, to: at('Z1', 1), v: cards('e3-s12-saved')},
];

// =====================================================================================================================
// Layout: split for the whole episode; ONE full-screen diagram in chapter 2 (B9) covers the windows
// =====================================================================================================================
const MODES: [number, Mode][] = [[0, 'split']];
// Each diagram fades in at its scene start and out only over the scene's silent tail (0.6 s after "Back to the code"), so the
// last part is fully visible for its whole beat (the E01 lesson). Solid desk background for the whole diagram.
const TAIL = 18;
const diaOpacity = (id: string) => (f: number) => {
  const s = scene(id);
  const out = s.from + s.dur - Math.min(14, TAIL);
  return Math.min(fade(f, s.from - 6, 12), 1 - fade(f, out, 12));
};
const beatsOf = (id: string) => (scene(id).sents ?? [0]).map((_, k) => at(id, k));
const diaStep = (f: number) => (f < at('B9', 1) ? 0 : f < at('B9', 2) ? 1 : f < at('B9', 3) ? 2 : 3);

// =====================================================================================================================
// The mouse pointer
// =====================================================================================================================
const inBrowser = (x: number, y: number) => {
  const p = shotToWindow(BR_SPLIT.w, BR_SPLIT.h, VIEW, x, y, CONSOLE_H, true);
  return {x: BR_SPLIT.x + p.x, y: BR_SPLIT.y + p.y};
};
const centre = (r: {x: number; y: number; w: number; h: number}) => inBrowser(r.x + r.w / 2, r.y + r.h / 2);
const REST = {x: 1860, y: 330};
const clearBtn = {x: BR_SPLIT.x + 30, y: BR_SPLIT.y + BR_SPLIT.h - CONSOLE_H + CONSOLE_TABS_H + CONSOLE_BAR_H / 2};
const go = (atF: number, to: {x: number; y: number}, arrive: number, click = false): PointerMove => ({at: atF, x: to.x + 4, y: to.y + 6, dur: Math.max(4, arrive - atF), click});
const rest = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 30});
const hide = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 1, hide: true});
const show = (f: number, x = 1700, y = 700): PointerMove => ({at: f, x, y, dur: 1});
const box = (shot: string) => centre({...textBox(shot), w: textBox(shot).w * 0.6});
const boxEnd = (shot: string) => inBrowser(textBox(shot).x + textBox(shot).w - 20, textBox(shot).y + textBox(shot).h / 2);
const POINTER: PointerMove[] = [
  hide(0), // under the title card
  {at: at('O1', 0), x: 1700, y: 930, dur: 1},
  {at: at('O1', 0) + 12, x: 1500, y: 520, dur: 110},
  {at: mid('O1', 0, 0.75), x: 1820, y: 420, dur: 70},
  {at: at('O1', 1) + 6, x: REST.x, y: REST.y, dur: 60},
  hide(at('O2', 0)),
  // A4: click the box, type
  show(at('A4', 1)),
  go(at('A4', 1) + 1, box('e3-s2-saved'), clickBox1, true),
  go(clickBox1 + 10, {x: centre(textBox('e3-s2-saved')).x + 40, y: centre(textBox('e3-s2-saved')).y + 70}, clickBox1 + 30),
  // A5: clear, wait right of Add
  show(at('A5', 0)),
  go(at('A5', 0) + 1, clearBtn, clearA5, true),
  go(clearA5 + 8, {x: centre(btnR('e3-s2-type-11', 'Add')).x + 70, y: centre(btnR('e3-s2-type-11', 'Add')).y + 30}, clearA5 + 40),
  go(at('A6', 0), centre(btnR('e3-s2-type-11', 'Add')), clickAdd1, true),
  rest(clickAdd1 + 12),
  hide(at('A7D', 0) - 8),
  // A8: click at the end of the text
  show(at('A8', 0), REST.x, REST.y),
  go(at('A8', 0) + 4, clearBtn, clearA8, true),
  go(clearA8 + 6, boxEnd('e3-s2-add'), clickEnd, true),
  rest(typeS + 10),
  hide(at('A10', 0) + 30),
  // A12: select the text, type, Add
  show(at('A12', 0)),
  go(at('A12', 0) + 1, box('e3-s3-saved'), clickBox2, true),
  go(mid('A12', 0, 0.88), centre(btnR('e3-s3-type-15', 'Add')), clickAdd2, true),
  rest(clickAdd2 + 12),
  hide(at('A13', 0)),
  // B7: tick the first task, then wait at Undo
  show(at('B7', 0)),
  go(at('B7', 0) + 1, centre(taskBox('e3-s4-saved', 0)), tick1, true),
  rest(tick1 + 12),
  go(at('B7', 1) + 2, clearBtn, clearB7, true),
  go(clearB7 + 6, {x: centre(btnR('e3-s4-tick1', 'Undo')).x + 6, y: centre(btnR('e3-s4-tick1', 'Undo')).y + 8} /* review r1 S11: waits ON Undo */, clearB7 + 40),
  go(at('B8', 0), centre(btnR('e3-s4-tick1', 'Undo')), undo1, true),
  rest(undo1 + 12),
  hide(at('B8B', 0)),
  // B8C: clear, click the first box twice
  show(at('B8C', 0)),
  go(at('B8C', 0) + 1, clearBtn, clearB8C, true),
  go(clearB8C + 6, centre(taskBox('e3-s4-log-saved', 0)), logClick1, true),
  go(logClick1 + 4, centre(taskBox('e3-s4-log-click1', 0)), logClick2, true),
  rest(logClick2 + 12),
  hide(at('B9', 0) - 8),
  // B11: tick the second task, wait at Undo; B12: Undo
  show(at('B11', 1)),
  go(at('B11', 1) + 1, centre(taskBox('e3-s5-saved', 1)), tick2, true),
  go(tick2 + 10, {x: centre(btnR('e3-s5-tick2', 'Undo')).x + 6, y: centre(btnR('e3-s5-tick2', 'Undo')).y + 8}, tick2 + 40),
  go(at('B12', 0), centre(btnR('e3-s5-tick2', 'Undo')), undo2, true),
  rest(undo2 + 12),
  hide(at('B13', 0)),
  // C3: the second card's box, type; wait at the first Delete
  show(at('C3', 1)),
  go(at('C3', 1) + 1, centre(noteBox('e3-s6-saved', 1)), clickNote, true),
  go(at('C3', 2) + 4, centre(btnR('e3-s6-type-08', 'Delete', 0)) /* E03 G8 r1 M2: rests on the FIRST card's Delete during the hold */, at('C3', 2) + 40),
  go(at('C4', 0), centre(btnR('e3-s6-type-08', 'Delete', 0)), del1, true),
  rest(del1 + 12),
  hide(at('C5', 0)),
  // C6: box, type, Add; clear; wait at Sort; C7: click Sort
  show(at('C6', 0)),
  go(at('C6', 0) + 1, box('e3-s7-saved'), clickBox3, true),
  go(mid('C6', 0, 0.86), centre(btnR('e3-s7-type-08', 'Add')), clickAdd3, true),
  go(at('C6', 1) + 4, clearBtn, clearC6, true),
  go(at('C6', 2) + 2, {x: centre(btnR('e3-s7-add', 'Sort')).x + 50, y: centre(btnR('e3-s7-add', 'Sort')).y + 30}, at('C6', 2) + 36),
  go(at('C7', 0), centre(btnR('e3-s7-add', 'Sort')), sort1, true),
  rest(sort1 + 12),
  // C8: click the box, type A
  go(at('C8', 0) + 4, clearBtn, clearC8, true),
  go(clearC8 + 6, box('e3-s7-sort'), mid('C8', 0, 0.8), true),
  rest(typeA + 12),
  hide(at('C9', 0) + 20),
  // C10: box end, type, Add, Sort
  show(at('C10', 1)),
  go(at('C10', 1) + 1, boxEnd('e3-s8-saved'), clickBox5, true),
  go(mid('C10', 1, 0.64), centre(btnR('e3-s8-type-15', 'Add')), clickAdd5, true),
  go(at('C10', 2) + 2, centre(btnR('e3-s8-add', 'Sort')), sort2, true),
  rest(sort2 + 12),
  hide(at('C11', 0)),
  // D8: clear, tick List the steps
  show(at('D8', 0)),
  go(at('D8', 0) + 1, clearBtn, clearD8, true),
  go(clearD8 + 6, centre(itemBox('e3-s10-saved', 0)), tickItem1, true),
  rest(tickItem1 + 12),
  hide(at('D9', 0) + 20),
  // D11: clear, wait at Pick a date; D12: click
  show(at('D11', 0)),
  go(at('D11', 0) + 1, clearBtn, clearD11, true),
  go(clearD11 + 8, {x: centre(itemBox('e3-s11-saved', 1)).x + 120, y: centre(itemBox('e3-s11-saved', 1)).y + 10}, clearD11 + 40),
  go(at('D12', 0), centre(itemBox('e3-s11-saved', 1)), tickItem2, true),
  rest(tickItem2 + 12),
  hide(at('D12D', 0) - 8),
  // D13: clear, wait; D14: click
  show(at('D13', 0), REST.x, REST.y),
  go(at('D13', 0) + 1, clearBtn, clearD13, true),
  go(clearD13 + 8, {x: centre(itemBox('e3-s11-tick', 1)).x + 120, y: centre(itemBox('e3-s11-tick', 1)).y + 10}, clearD13 + 40),
  go(at('D14', 0), centre(itemBox('e3-s11-tick', 1)), tickItem3, true),
  rest(tickItem3 + 12),
  hide(at('D15', 0)),
];

// =====================================================================================================================
// The one label
// =====================================================================================================================
// Checkpoint names go in the description, not on screen (FORMAT-CODEALONG §4; same as E01).
const LABELS: Span<string>[] = [
  {from: at('A1', 0), to: at('A1', 1), v: 'Chapter 1 · React only sees new values'},
  {from: at('A4', 0), to: at('A4', 1), v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: mid('A12', 0, 0.05), to: mid('A12', 0, 0.6), v: '⌘ A   /   Ctrl + A'},
  {from: at('B1', 0), to: at('B1', 1), v: 'Chapter 2 · A copy shares the items inside it'},
  {from: at('C1', 0), to: at('C1', 1), v: 'Chapter 3 · Methods that change the original'},
  {from: at('D1', 0), to: at('D1', 1), v: 'Chapter 4 · Nested updates: copy every level you change'},
  {from: at('D3', 2), to: at('D4', 0), v: '⌘ R   /   Ctrl + R'},
];
// Predict prompts (owner 2026-12-23, as E01): "Pause the video and think about it." + a 1.5 s hold, with ONE label from that
// sentence until the answer beat (the next scene's first beat); it wins over any other label in that span. Counted back from
// the answer's start (E01 G8 r2 S5): the prompt sentence + tail + lead ≈ 2.75 s, plus the hold, plus 0.5 s lead-in, but never
// before the question beat starts. Same list as script.json "pauses" (script_src.py prints it).
const PAUSE_LABEL = '⏸  Pause and think';
const PAUSE_HOLD_S = 1.5;
const PROMPT_TO_ANSWER_S = 2.75;
const PROMPT_LEAD_S = 0.5;
const PAUSES: Span<string>[] = ([['A5', 0, 'A6'], ['A8', 0, 'A9'], ['B7', 1, 'B8'], ['B11', 1, 'B12'], ['C3', 2, 'C4'], ['C6', 2, 'C7'], ['D11', 0, 'D12'], ['D13', 0, 'D14']] as [string, number, string][]).map(
  ([id, b, next]) => {
    const answer = at(next, 0);
    return {from: Math.max(at(id, b), answer - Math.round((PAUSE_HOLD_S + PROMPT_TO_ANSWER_S + PROMPT_LEAD_S) * 30)), to: answer, v: PAUSE_LABEL};
  });
const labelAt = (f: number) => {
  const s = PAUSES.find((x) => f >= x.from && f < x.to) ?? LABELS.find((x) => f >= x.from && f < x.to);
  if (!s) return null;
  return {text: s.v, opacity: Math.min(fade(f, s.from, 8), 1 - fade(f, s.to - 8, 8))};
};

export const E03: React.FC = () => {
  const f = useCurrentFrame();
  const Lt = layoutAt(MODES, f);
  const lab = labelAt(f);
  const v = view(f);
  const bs = shotState(f);
  const cH = consoleH(f);
  const all = consoleRowsAt(f);
  const cf = consoleFocus(f, all);
  const {rows, shift} = visibleRows(all, cf?.rows[0]);
  const blank = reloading(f);
  const dB9 = diaOpacity('B9')(f);
  const dA7 = diaOpacity('A7D')(f);
  const dD12 = diaOpacity('D12D')(f);
  return (
    <Desk>
      {!timing.provisional && <Audio src={staticFile('lessons/E03/voice.wav')} />}
      <Place s={Lt.editor}>
        {(w, h) => (
          <EditorWindow
            w={w}
            h={h}
            f={f}
            project="tasklane"
            tree={null}
            sidebar={0}
            tabs={[
              {path: 'src/App.tsx', name: 'App.tsx', dirty: dirtyAt(f)},
              {path: 'src/api.ts', name: 'api.ts'},
            ]}
            activeTab="src/App.tsx"
            text={v.text}
            lang="tsx"
            scrollTop={glide(scrollKeys, f, 20)}
            focus={codeFocus(f)}
            cursor={caretOn(f) ? v.cursor : null}
            selection={v.selection}
            typing={!!v.typing}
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
            shot={blank ? null : bs.shot}
            prevShot={blank ? null : bs.prevShot}
            swapAt={bs.swapAt}
            view={VIEW}
            top
            focus={active(BROWSER_FOCUS, f) ?? null}
            focusMargin={2} // E03 G8 r1 S2: outlines no longer cut into the neighbouring rows
            consoleH={cH}
            consolePanel={
              <ConsolePanel
                w={w}
                h={CONSOLE_H}
                rows={blank ? [] : rows}
                focusRows={cf && cf.rows[1] - shift >= 0 ? [Math.max(0, cf.rows[0] - shift), cf.rows[1] - shift] : undefined}
                badgeFocus={cf?.badge !== undefined ? cf.badge - shift : undefined}
              />
            }
          />
        )}
      </Place>
      {dA7 > 0 ? <SameArrayDiagram f={f} beats={beatsOf('A7D')} opacity={dA7} /> : null}
      {dB9 > 0 ? <ShallowDiagram step={diaStep(f)} opacity={dB9} fade={(k) => fade(f, at('B9', k), 12)} /> : null}
      {dD12 > 0 ? <PathCopyDiagram f={f} beats={beatsOf('D12D')} opacity={dD12} /> : null}
      <Pointer moves={POINTER} f={f} />
      {f < end('T1') ? (
        <TitleCard
          episode="React series · Episode 3"
          title="Updating arrays and objects"
          points={['New arrays, and the methods that make them', 'Why a copy still shares its items', 'How to update nested data']}
          at={[at('T1', 0), mid('T1', 1, 0.4), at('T1', 2), at('T1', 3)]} // point 1 on "First," (after "You'll learn three things.")
          out={end('T1') - 12}
        />
      ) : null}
      {lab ? <Label text={lab.text} opacity={lab.opacity} /> : null}
    </Desk>
  );
};
