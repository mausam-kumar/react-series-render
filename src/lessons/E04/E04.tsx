/**
 * E04 · "Identity, position and keys" (code-along, Part 1, Episode 4; a 20-s time-lapse + 4 chapters).
 * Script: lessons/E04/script.json (source: script_src.py). Format rules: production/FORMAT-CODEALONG.md. Kit: ../../codealong.
 *
 * Timing: ./timing.json, the shape build_lesson_audio.py writes. Until the voice exists it is an ESTIMATE (word counts at
 * 155 wpm + marked holds); the builder overwrites it and everything below follows, because every screen action is placed on
 * a beat: at(scene, beat) or mid(scene, beat, fraction).
 *
 * Facts: the browser shows real screenshots (lessons/E04/captures/e4-*.png: Chrome 158, React 19.3.1, vite 8.4.4, Strict
 * Mode on), taken after every save the video shows (make_steps.py SAVES, replayed by the capture script). The console panel is
 * drawn from the real console messages of the same run; the terminal shows the real `npm run lint` output. Several files are
 * edited: every save is checked to equal make_steps.py's text for that file (checkStages), so the screen always ends on what
 * the viewer has.
 *
 * The E01 treatment (owner 2026-12-24, "same treatment as ep 01"): T1 = the opening title card (kit TitleCard); every predict
 * question ends with "Pause the video and think about it." + a 1.5 s hold, with the one label "⏸  Pause and think" (PAUSES);
 * three full-screen diagrams (A7, B7D, C6D, ./Diagram.tsx), each fully visible until its speech ends; and the depth demo: the
 * console is open from A4 (not C7), so the real render rows show which components ran (only the clicked card for Votes,
 * nothing while typing, everything from Board for a tick; TaskCard rendering again before the box resets, and after the fix).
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
  SIDEBAR_W,
  Stage,
  Span,
  TerminalView,
  TermStep,
  TitleCard,
  TLine,
  TreeItem,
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
  shotToWindow,
  stagesAt,
  typeSpan,
} from '../../codealong';
import timingJson from './timing.json';
import * as FILES from './files.gen';
import {KeyDiagram, TreeDiagram, TypeDiagram} from './Diagram';

type Cap = {type: string; text: string};
const G = FILES as Record<string, unknown>;
const CONSOLE = (G.CONSOLE ?? {}) as Record<string, Cap[]>;
const RECTS = (G.RECTS ?? {}) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const LINT = (G.LINT ?? {}) as Record<string, string>;
const {APP_S0, FILES_S1, SAVES} = FILES;

const timing = timingJson as unknown as {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
export const E04_TOTAL = timing.total;
const {at, mid, beatEnd, end, scene} = makeClock(timing);
const E = (id: string, b: number) => beatEnd(id, b) - 4;
const B = (id: string, b: number, a = 0.05, z = 0.95): [number, number] => [mid(id, b, a), mid(id, b, z)];

// =====================================================================================================================
// The files: one stage list per file, each save checked against make_steps.py's text for that file
// =====================================================================================================================
const P = {app: 'src/App.tsx', board: 'src/Board.tsx', card: 'src/TaskCard.tsx', list: 'src/TaskList.tsx', box: 'src/CommentBox.tsx', editor: 'src/TaskEditor.tsx', tasks: 'src/tasks.ts', panel: 'src/Panel.tsx'};
type Doc = {base: string; stages: Stage[]; text: string; saves: number[]};
const docs: Record<string, Doc> = {};
const doc = (p: string): Doc => (docs[p] ??= {base: FILES_S1[p] ?? '', stages: [], text: FILES_S1[p] ?? '', saves: []});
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
const before = (anchor: string) => insertAt(doc(cur).text, anchor, '', {before: true});
const after = (anchor: string) => insertAt(doc(cur).text, anchor, '');
const add = (pos: number, ins: string, from: number, latest: number) => {
  const t = typeSpan(from, ins.replace(/\n */g, '\n').length, latest);
  return push({at: pos, ins, typeFrom: t.from, typeTo: t.to});
};
const replaceAt = (pos: number, del: number, ins: string, from: number, to: number) => {
  const selectTo = from + Math.min(14, Math.max(6, Math.round((to - from) * 0.25)));
  const deleteAt = selectTo + 4;
  const t = typeSpan(deleteAt + 3, ins.replace(/\n */g, '\n').length, to);
  return push({at: pos, del, ins, selectFrom: from, selectTo, deleteAt, typeFrom: ins ? t.from : deleteAt, typeTo: ins ? t.to : deleteAt + 1});
};
const replace = (old: string, ins: string, from: number, to: number) => replaceAt(before(old), old.length, ins, from, to);
/** New whole lines typed at the start of the line at `pos`: for each line, Enter first, then the text. */
const lines = (pos: number, block: string, from: number, to: number) => {
  const ls = block.match(/[^\n]*\n/g) ?? [];
  if (ls.join('') !== block) throw new Error(`E04: block must end with a newline: ${block.slice(0, 30)}`);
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
const endOf = () => doc(cur).text.length;

const SAVE_TEXT = Object.fromEntries(SAVES.map((s) => [s.name, s])) as Record<string, {path: string; text: string; step: string | null}>;
const SAVED: [number, string][] = []; // [frame, save name]
const saveAt = (frame: number, name: string) => {
  const s = SAVE_TEXT[name];
  if (s.path !== cur) throw new Error(`E04: save ${name} is for ${s.path}, not ${cur}`);
  const d = doc(cur);
  checkStages(d.base, d.stages, s.text, name);
  d.saves.push(frame);
  SAVED.push([frame, name]);
  return frame;
};

// ---------- Chapter 1 (Board: s2-hide)
inFile(P.board);
lines(after('  const [previous, setPrevious] = useState(tasks)\n'), '  const [hideDone, setHideDone] = useState(false)\n', ...B('A1', 1, 0.5));
linesBefore('  return (\n    <main>', '  const shown = hideDone\n    ? tasks.filter(t => !t.done)\n    : tasks\n\n', ...B('A2', 0, 0.3));
linesBefore('      <Panel>', "      <button onClick={() => setHideDone(!hideDone)}>\n        {hideDone ? 'Show done' : 'Hide done'}\n      </button>\n", ...B('A2', 1, 0.05));
replaceAt(before('tasks={tasks}\n') + 'tasks={'.length, 5, 'shown', mid('A2', 2, 0.35), mid('A2', 2, 0.9));
const saveV1 = saveAt(mid('A3', 0, 0.06), 'v1-board');

// ---------- Chapter 2 (TaskCard: s3-nested; CommentBox.tsx; TaskCard: s4-boxout)
inFile(P.card);
const RET_LI = '  return (\n    <li>';
linesBefore(RET_LI, '\n  function CommentBox() {\n', ...B('B2', 1, 0.45));
linesBefore(RET_LI, "    const [text, setText] = useState('')\n    return (\n      <input\n", ...B('B2', 2, 0.0, 0.37));
linesBefore(RET_LI, '        value={text}\n        onChange={e => setText(e.target.value)}\n', ...B('B2', 2, 0.38, 0.75));
linesBefore(RET_LI, '        placeholder="Comment"\n      />\n    )\n  }\n\n', ...B('B2', 2, 0.76, 0.99));
replace('<input placeholder="Note" />', '<CommentBox />', ...B('B3', 0, 0.3));
const saveV2 = saveAt(mid('B3', 1, 0.05), 'v2-nested');
inFile(P.box);
lines(0, "import { useState } from 'react'\n\nexport function CommentBox() {\n", ...B('B11', 1, 0.04, 0.62));
lines(endOf(), "  const [text, setText] = useState('')\n", ...B('B11', 1, 0.64, 0.99));
lines(endOf(), '  return (\n    <input\n      value={text}\n', mid('B11', 2, 0.0), mid('B11', 2, 0.4));
lines(endOf(), '      onChange={e => setText(e.target.value)}\n      placeholder="Comment"\n    />\n  )\n}\n', mid('B11', 2, 0.42), E('B11', 2));
const saveV3 = saveAt(mid('B11', 3, 0.08), 'v3-commentbox');
inFile(P.card);
const INNER = "  function CommentBox() {\n    const [text, setText] = useState('')\n    return (\n      <input\n        value={text}\n        onChange={e => setText(e.target.value)}\n        placeholder=\"Comment\"\n      />\n    )\n  }\n\n";
replace(INNER, '', ...B('B12', 0, 0.35, 0.9));
lines(after("import type { Task } from './tasks'\n"), "import { CommentBox } from './CommentBox'\n", ...B('B12', 1, 0.05, 0.55));
const saveV4 = saveAt(mid('B12', 1, 0.6), 'v4-cardout');

// ---------- Chapter 3 (TaskList: s5 … s8)
inFile(P.list);
replaceAt(before('task.id}\n          number'), 'task.id'.length, 'i', mid('C2', 1, 0.7), mid('C2', 1, 0.95));
const saveV5 = saveAt(mid('C2', 2, 0.05), 'v5-index');
replace('          key={i}\n', '', ...B('C7', 1, 0.05, 0.45));
const saveV6 = saveAt(mid('C7', 1, 0.85), 'v6-nokey'); // its own beat: the save lands right after "and save" (old G8 r1 M1)
lines(before('          number={i + 1}'), '          key={task.title}\n', mid('C10', 0, 0.66), mid('C10', 0, 0.88)); // G8 treat r1 S2
const saveV7 = saveAt(mid('C10', 0, 0.96), 'v7-title');
replaceAt(before('title}\n          number'), 'title'.length, 'id', mid('C12', 0, 0.62), mid('C12', 0, 0.84));
const saveV8 = saveAt(mid('C12', 0, 0.94), 'v8-id');

// ---------- Chapter 4 (TaskEditor.tsx; Board; TaskList; TaskCard: s9-editor; Board: s10-key)
inFile(P.editor);
lines(0, "import { useState } from 'react'\nimport type { Task } from './tasks'\n\n", ...B('D2', 0, 0.42, 0.99)); // G8 treat r1 S3: on "It needs use state"
lines(endOf(), 'export function TaskEditor({ task, onSave }: {\n  task: Task\n  onSave: (title: string) => void\n}) {\n', mid('D2', 1, 0.0), E('D2', 1));
lines(endOf(), '  const [draft, setDraft] = useState(task.title)\n', ...B('D2', 2, 0.45, 0.99));
lines(endOf(), '  return (\n    <div>\n      Editing: {task.title}{\' \'}\n', mid('D2B', 0, 0.05), mid('D2B', 0, 0.78));
lines(endOf(), '      <input\n        value={draft}\n        onChange={e => setDraft(e.target.value)}\n      />\n', mid('D2B', 0, 0.84), E('D2B', 1)); // typing speed: b1 is 2.7 s; starts in b0's closing pause (speech ends 0.81), just before "Then a box for the draft"
lines(endOf(), '      <button onClick={() => onSave(draft)}>\n        Save\n      </button>\n    </div>\n  )\n}\n', mid('D2B', 2, 0.0), mid('D2B', 2, 0.58));
const saveV9 = saveAt(mid('D2B', 2, 0.68), 'v9-editor'); // on "Save the file" (word share; old G8 r1 S1)
inFile(P.board);
lines(after("import { TaskList } from './TaskList'\n"), "import { TaskEditor } from './TaskEditor'\n", ...B('D3', 0, 0.4, 0.62));
lines(after('  const [hideDone, setHideDone] = useState(false)\n'), '  const [selectedId, setSelectedId] =\n    useState<string | null>(null)\n', ...B('D3', 0, 0.64, 0.99));
linesBefore('  function remove(id: string) {', '  function rename(id: string, title: string) {\n    setTasks(tasks.map(t =>\n      t.id === id ? { ...t, title } : t\n    ))\n  }\n\n', ...B('D3', 1, 0.12, 0.99)); // typing speed: from "Then rename" to the beat end
lines(after('    : tasks\n'), '  const selected = tasks.find(t => t.id === selectedId)\n', ...B('D3', 2, 0.12, 0.85));
linesBefore('      <Panel>', '      {selected && (\n        <TaskEditor\n          task={selected}\n          onSave={title => rename(selected.id, title)}\n        />\n      )}\n', ...B('D4', 0, 0.1, 0.98));
lines(after('          onToggleItem={toggleItem}\n'), '          onEdit={setSelectedId}\n', ...B('D4', 1, 0.15, 0.6));
const saveV10 = saveAt(mid('D4', 1, 0.88), 'v10-board'); // on "Save." (G8 treat r1 S3: 0.95 was 0.64 s late)
inFile(P.list);
add(after('onDelete, onToggleItem'), ', onEdit', mid('D5', 0, 0.1), mid('D5', 0, 0.2));
lines(after('  onToggleItem: (id: string, itemId: string) => void\n'), '  onEdit: (id: string) => void\n', ...B('D5', 0, 0.22, 0.45));
lines(after('            onToggleItem(task.id, itemId)\n          }\n'), '          onEdit={() => onEdit(task.id)}\n', ...B('D5', 0, 0.5, 0.86));
const saveV11 = saveAt(mid('D5', 0, 0.93), 'v11-list');
inFile(P.card);
lines(after('  number, task, onToggle, onDelete, onToggleItem,\n'), '  onEdit,\n', ...B('D6', 0, 0.1, 0.24));
lines(after('  onToggleItem: (itemId: string) => void\n'), '  onEdit: () => void\n', ...B('D6', 0, 0.26, 0.45));
lines(after('      <button onClick={onDelete}>Delete</button>\n'), '      <button onClick={onEdit}>Edit</button>\n', ...B('D6', 0, 0.5, 0.84));
const saveV12 = saveAt(mid('D6', 0, 0.92), 'v12-card');
inFile(P.board);
lines(after('        <TaskEditor\n'), '          key={selectedId}\n', ...B('D11', 1, 0.3, 0.7));
const saveV13 = saveAt(mid('D11', 1, 0.85), 'v13-key');
export const E04_SPEED = SPEED; // typing faster than MAX_CPS (must be empty)

const view = (p: string, f: number) => stagesAt(doc(p).base, doc(p).stages, f);
const lineIn = (t: string, needle: string) => {
  const i = t.indexOf(needle);
  if (i < 0) throw new Error(`E04: "${needle}" not in the file at that moment`);
  return t.slice(0, i).split('\n').length; // 1-based
};
const L = (p: string, f: number, needle: string) => lineIn(view(p, f).text, needle);

// ---------- which file is in front (tabs), per frame
const OPEN0 = at('O2', 0); // the time-lapse starts
const TL_END = at('O2', 2); // back to split
// the time-lapse: [fraction of O2 b0..b1, file shown]
const TL: [number, string][] = [
  [0.0, P.app],
  [0.14, P.board],
  [0.28, P.panel],
  [0.4, P.list],
  [0.52, P.card],
  [0.64, P.tasks],
  [0.78, P.app],
  [0.88, P.board],
];
const tlFrame = (x: number) => Math.round(OPEN0 + (TL_END - OPEN0) * x);
const ACTIVE: [number, string][] = [
  [0, P.app],
  ...TL.map(([x, p]) => [tlFrame(x), p] as [number, string]),
  [at('B1', 0) + 8, P.card],
  [mid('B11', 0, 0.75), P.box], // G8 treat r1 S1: on "create a new file"
  [at('B12', 0), P.card],
  [at('C1', 0) + 8, P.list],
  [mid('D1', 1, 0.62), P.editor], // G8 treat r1 S1
  [at('D3', 0), P.board],
  [at('D5', 0), P.list],
  [at('D6', 0), P.card],
  [at('D10', 0), P.board],
  [at('D10', 1), P.editor],
  [at('D11', 0), P.board],
];
const activeAt = (f: number) => {
  let p = P.app;
  for (const [t, x] of ACTIVE) if (f >= t) p = x;
  return p;
};
const NAME = (p: string) => p.replace('src/', '');
const tabsAt = (f: number): string[] => {
  if (f < OPEN0) return [P.app, 'src/api.ts'];
  if (f < TL_END) {
    const seen: string[] = [];
    for (const [x, p] of TL) if (f >= tlFrame(x) && !seen.includes(p)) seen.push(p);
    return seen;
  }
  // after the time-lapse: tabs open as files are used; CommentBox.tsx closes when chapter 3 starts (room in the tab strip)
  const order = [P.board, P.card, P.box, P.list, P.editor];
  const firstUse = (p: string) => (p === P.board ? 0 : ACTIVE.find(([t, x]) => x === p && t >= TL_END)?.[0] ?? Infinity);
  return order.filter((p) => f >= firstUse(p) && !(p === P.box && f >= at('C1', 0)));
};
// the time-lapse text of each file (all saved): App.tsx is E03's file until it is replaced near the end
const tlText = (p: string, f: number) => (p === P.app && f < tlFrame(0.78) ? APP_S0 : FILES_S1[p]);
const textAt = (p: string, f: number) => (f < TL_END ? (f < OPEN0 ? APP_S0 : tlText(p, f)) : view(p, f).text);

// ---------- code focus (one band at a time)
type CF = {from: number; to: number; path: string; v: [number, number]};
const CODE_FOCUS: CF[] = [];
const hl = (path: string, id: string, b: number, a: string, z?: string, f0 = 0, f1 = 1) => {
  const from = mid(id, b, f0);
  const to = f1 >= 1 ? beatEnd(id, b) : mid(id, b, f1);
  CODE_FOCUS.push({from, to, path, v: [L(path, from, a), L(path, from, z ?? a)]});
};
hl(P.board, 'A10', 0, '? tasks.filter(t => !t.done)');
hl(P.board, 'A11', 0, '  const shown = hideDone', '    : tasks', 0, 0.3);
hl(P.card, 'B1', 1, '<input placeholder="Note" />');
hl(P.card, 'B6', 2, '  function CommentBox() {', undefined, 0.35); // after the console row (word share; re-check on the voice)
hl(P.card, 'B7', 0, '  function CommentBox() {');
hl(P.card, 'B14', 2, '<CommentBox />', undefined, 0.45); // after the console row (word share)
hl(P.card, 'B15', 0, '<CommentBox />', undefined, 0.42, 0.75);
hl(P.list, 'C1', 1, 'key={task.id}');
hl(P.list, 'C2', 0, 'key={task.id}');
hl(P.list, 'C13', 0, 'key={task.id}', undefined, 0.5, 0.82); // "Keys must be unique … stable" (word share)
hl(P.board, 'D10', 0, '        <TaskEditor', '          onSave=');
hl(P.editor, 'D10', 1, 'useState(task.title)');
hl(P.board, 'D11', 0, '        <TaskEditor');
hl(P.board, 'D14', 1, 'key={selectedId}', undefined, 0.45);
hl(P.board, 'D15', 0, 'key={selectedId}', undefined, 0.3, 0.75);
const codeFocus = (f: number, p: string) => {
  let v: [number, number] | undefined;
  for (const s of CODE_FOCUS) if (s.path === p && f >= s.from && f < s.to) v = s.v;
  return v;
};

// ---------- scrolling, per file: keep the line being typed (or the focused line) in view; split shows ~17 rows
const ROWS = 17;
const VIEWS: [string, number, string][] = [
  // [file, frame, needle]: chosen views
  [P.board, at('A1', 0) - 6, 'export function Board() {'],
  [P.board, at('Z1', 0), '  return ('],
  [P.card, at('B1', 0), "  console.log('TaskCard rendered:"],
  [P.list, at('C1', 0), '  return ('],
];
const scrollKeys: Record<string, [number, number][]> = {};
for (const p of Object.keys(docs)) {
  const events: [number, number][] = [];
  for (const s of doc(p).stages) {
    const f = (s.selectFrom ?? s.typeFrom) - 8;
    const t = view(p, Math.max(0, s.selectFrom ?? s.typeFrom)).text;
    events.push([f, t.slice(0, s.at).split('\n').length]);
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
const scrollOf = (p: string, f: number) => (f < TL_END ? 0 : glide(scrollKeys[p] ?? [[0, 0]], f, 20));

const caretOn = (p: string, f: number) => doc(p).stages.some((s) => f >= (s.selectFrom ?? s.typeFrom) - 8 && f < s.typeTo + 40);
const dirtyAt = (p: string, f: number) => {
  if (f < TL_END) return false;
  let last = -1;
  for (const sf of doc(p).saves) if (sf <= f) last = sf;
  return doc(p).stages.some((s) => (s.selectFrom ?? s.typeFrom) > last && (s.selectFrom ?? s.typeFrom) <= f);
};

// ---------- the file tree (only in the time-lapse: layout `editor`)
const treeAt = (f: number): TreeItem[] => {
  const later: Record<string, number> = {[P.box]: mid('B11', 0, 0.75), [P.editor]: mid('D1', 1, 0.62)}; // new files, made in the video
  const shownNew = (p: string) => (p in later ? f >= later[p] : f >= TL_END || TL.some(([x, q]) => q === p && f >= tlFrame(x)));
  const src: TreeItem[] = [
    {name: 'assets', depth: 1, dir: true, open: false, path: 'src/assets'},
    {name: 'api.ts', depth: 1, path: 'src/api.ts'},
    {name: 'App.css', depth: 1, path: 'src/App.css'},
    {name: 'App.tsx', depth: 1, path: P.app},
    ...[P.board, P.panel, P.card, P.list, P.box, P.editor].filter(shownNew).map((p) => ({name: NAME(p), depth: 1, path: p})),
    {name: 'index.css', depth: 1, path: 'src/index.css'},
    {name: 'main.tsx', depth: 1, path: 'src/main.tsx'},
    ...(shownNew(P.tasks) ? [{name: 'tasks.ts', depth: 1, path: P.tasks}] : []),
  ];
  // VS Code sorts case-insensitively: api.ts, App.css, App.tsx, Board.tsx, index.css, main.tsx, Panel.tsx, TaskCard.tsx, …
  const files = src.filter((x) => !x.dir).sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  return [
    {name: 'node_modules', depth: 0, dir: true, open: false, path: 'node_modules'},
    {name: 'public', depth: 0, dir: true, open: false, path: 'public'},
    {name: 'src', depth: 0, dir: true, open: true, path: 'src'},
    src[0],
    ...files,
    {name: 'index.html', depth: 0, path: 'index.html'},
    {name: 'package.json', depth: 0, path: 'package.json'},
  ];
};

// =====================================================================================================================
// Browser: real screenshots, cropped to the content column; the console docked under the page in chapter 3
// =====================================================================================================================
const BR_SPLIT = rectOf('split', 'browser');
const VIEW: Rect = {x: 388, y: 10, w: 548, h: 330};
const CONSOLE_H = 370;
const SHOT = (n: string) => `lessons/E04/${n}.png`;
const consoleOpen = mid('A4', 0, 0.14); // the depth demo: open from chapter 1 (was C7)
const consoleClose = mid('D1', 1, 0.15);
const consoleH = (f: number) => {
  if (f < consoleOpen || f >= consoleClose + 12) return 0;
  const k = f < consoleClose ? prog(f, consoleOpen, consoleOpen + 12) : 1 - prog(f, consoleClose, consoleClose + 12);
  return CONSOLE_H * (1 - Math.pow(1 - k, 3));
};

const SHOTS: [number, string][] = [[0, 'e4-s0-start']];
const CLEARS: number[] = [];
const RELOADS: number[] = [];
const shotAt = (f: number, name: string) => {
  SHOTS.push([f, name]);
  return f;
};
const typeShots = (prefix: string, n: number, from: number, to: number) => {
  for (let i = 1; i <= n; i++) shotAt(Math.round(from + ((to - from) * i) / (n + 0.3)), `${prefix}-${String(i).padStart(2, '0')}`);
};
shotAt(TL_END + 4, 'e4-s1-saved');
// ch1
shotAt(saveV1 + 14, 'e4-v1-saved');
const clear0 = mid('A4', 0, 0.38); // "and clear it" (word share)
CLEARS.push(clear0);
const vote0 = mid('A4', 1, 0.55);
shotAt(vote0 + 3, 'e4-c1-vote0');
const vote2a = mid('A4', 1, 0.8);
shotAt(vote2a + 3, 'e4-c1-vote2a');
const vote2b = mid('A4', 1, 0.91);
shotAt(vote2b + 3, 'e4-c1-vote2b');
const clickBox1 = mid('A4B', 0, 0.3);
shotAt(clickBox1 + 3, 'e4-c1-focus');
typeShots('e4-c1-type', 7, mid('A4B', 0, 0.62), E('A4B', 0));
const tick1 = at('A6', 0) + 6;
shotAt(tick1 + 3, 'e4-c1-tick');
const hide1 = at('A9', 0) + 6;
shotAt(hide1 + 3, 'e4-c1-hide');
const show1 = at('A9', 2) + 8;
shotAt(show1 + 3, 'e4-c1-show');
// ch2
shotAt(saveV2 + 14, 'e4-v2-saved');
const clearB4 = mid('B4', 0, 0.12);
CLEARS.push(clearB4);
const clickBox2 = mid('B4', 0, 0.42);
shotAt(clickBox2 + 3, 'e4-c2-focus');
typeShots('e4-c2-type', 8, mid('B4', 0, 0.62), E('B4', 0));
const vote3 = at('B6', 0) + 6;
shotAt(vote3 + 3, 'e4-c2-vote');
const clickBox3 = mid('B8', 0, 0.42);
typeShots('e4-c2-typeb', 2, mid('B8', 0, 0.5), mid('B8', 0, 0.62));
const clickAdd1 = mid('B8', 0, 0.82);
const keyX = mid('B8', 0, 0.94);
shotAt(keyX, 'e4-c2-addkey');
shotAt(saveV3 + 14, 'e4-v3-saved');
shotAt(saveV4 + 14, 'e4-v4-saved');
const clearB13 = mid('B13', 0, 0.14);
CLEARS.push(clearB13);
const clickBox4 = mid('B13', 0, 0.45);
typeShots('e4-c2b-type', 8, mid('B13', 0, 0.55), E('B13', 0));
const vote4 = at('B14', 0) + 6;
shotAt(vote4 + 3, 'e4-c2b-vote');
const clickAdd2 = mid('B14', 1, 0.62);
const keyY = mid('B14', 1, 0.75);
shotAt(keyY, 'e4-c2b-addkey');
// ch3
shotAt(saveV5 + 14, 'e4-v5-saved');
const reload1 = mid('C2', 2, 0.36); // G8 treat r1 S3: on "and reload the page"
RELOADS.push(reload1);
shotAt(reload1 + 15, 'e4-c3-reload');
const clickBox5 = mid('C3', 0, 0.12);
typeShots('e4-c3-type', 8, mid('C3', 0, 0.2), mid('C3', 0, 0.55));
const vote5 = mid('C3', 0, 0.85);
shotAt(vote5 + 3, 'e4-c3-vote');
const del1 = at('C5', 0) + 6;
shotAt(del1 + 3, 'e4-c3-del');
const clear1 = mid('C7', 0, 0.5);
CLEARS.push(clear1);
shotAt(saveV6 + 14, 'e4-v6-saved');
shotAt(saveV7 + 14, 'e4-v7-saved');
const clickAdd3 = mid('C10', 1, 0.2);
typeShots('e4-c3-addtype', 14, mid('C10', 1, 0.3), E('C10', 1));
const add3 = at('C11', 0) + 6;
shotAt(add3 + 3, 'e4-c3-dup');
shotAt(saveV8 + 14, 'e4-v8-saved');
const reload2 = mid('C12', 2, 0.6);
RELOADS.push(reload2);
shotAt(reload2 + 15, 'e4-c3-reload2');
// C12B (treat review r1 M1): the same delete test with id keys, from a separate real capture run at steps/s8-id (e4-c12b-*);
// its fresh start equals e4-c3-reload2 (both are a reload of s8-id), so the video goes on from reload2's page
const clickBox6 = mid('C12B', 0, 0.3);
typeShots('e4-c12b-type', 8, mid('C12B', 0, 0.36), mid('C12B', 0, 0.6));
const vote6 = mid('C12B', 0, 0.76);
shotAt(vote6 + 3, 'e4-c12b-vote');
const del2 = mid('C12B', 0, 0.95);
shotAt(del2 + 3, 'e4-c12b-del');
const reload2b = mid('C12B', 2, 0.25);
RELOADS.push(reload2b);
shotAt(reload2b + 15, 'e4-c12b-reload');
// ch4
shotAt(saveV9 + 14, 'e4-v9-saved');
shotAt(saveV10 + 14, 'e4-v10-saved');
shotAt(saveV11 + 14, 'e4-v11-saved');
shotAt(saveV12 + 14, 'e4-v12-saved');
const edit1 = mid('D7', 0, 0.5);
shotAt(edit1 + 3, 'e4-c4-edit1');
const clickEd1 = mid('D7', 2, 0.35);
typeShots('e4-c4-type', 6, mid('D7', 2, 0.62), E('D7', 2));
const edit2 = at('D9', 0) + 6;
shotAt(edit2 + 3, 'e4-c4-edit2');
const save1 = mid('D9', 2, 0.14); // G8 treat r1 S3: on "Click Save"
shotAt(save1 + 3, 'e4-c4-save');
shotAt(saveV13 + 14, 'e4-v13-saved');
const reload3 = mid('D12', 0, 0.2);
RELOADS.push(reload3);
shotAt(reload3 + 15, 'e4-c4b-reload');
const edit3 = mid('D12', 1, 0.25);
shotAt(edit3 + 3, 'e4-c4b-edit1');
const clickEd2 = mid('D12', 1, 0.45);
typeShots('e4-c4b-type', 6, mid('D12', 1, 0.55), E('D12', 1));
const edit4 = at('D14', 0) + 6;
shotAt(edit4 + 3, 'e4-c4b-edit2');
SHOTS.sort((a, b) => a[0] - b[0]);

const shotState = (f: number) => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (f >= SHOTS[k][0]) i = k;
  const [t, name] = SHOTS[i];
  const afterReload = RELOADS.includes(t - 15);
  return {name, shot: SHOT(name), swapAt: i > 0 ? t : undefined, prevShot: i > 0 && !afterReload ? SHOT(SHOTS[i - 1][1]) : null};
};
const reloading = (f: number) => RELOADS.some((r) => f >= r && f < r + 15);

// ---------- the console (chapter 3): rows from the REAL captured messages (Chrome grouping; React's warnings are red rows)
const CLEARED: ConsoleRow = {text: 'Console was cleared', count: 1, cleared: true};
const group = (msgs: Cap[]): ConsoleRow[] => {
  const rows: ConsoleRow[] = [];
  for (const m of msgs) {
    if (m.type === 'debug') continue;
    const last = rows[rows.length - 1];
    if (last && last.text === m.text) last.count++;
    else rows.push({text: m.text, count: 1, info: m.type === 'info', error: m.type === 'error'});
  }
  return rows;
};
const consoleRowsAt = (f: number): ConsoleRow[] => {
  let start = 0;
  let cleared = false;
  for (const c of CLEARS) if (c <= f && c >= start) { start = c; cleared = true; }
  for (const r of RELOADS) if (r <= f && r >= start) { start = r; cleared = false; }
  const msgs: Cap[] = [];
  for (const [t, name] of SHOTS) if (t - 1 <= f && t - 1 >= start && (t > 0 || start === 0)) msgs.push(...(CONSOLE[name] ?? []));
  return [...(cleared ? [CLEARED] : []), ...group(msgs)];
};
const CHARS = 46; // console characters per row at 24 px in the split browser (758 px)
const rowsH = (r: ConsoleRow) => {
  const n = r.text.split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(l.length / CHARS)), 0);
  return Math.max(CONSOLE_ROW_H, 13 + 30 * n);
};
const visibleRows = (rows: ConsoleRow[], focusFrom?: number) => {
  const room = CONSOLE_H - CONSOLE_TABS_H - CONSOLE_BAR_H - 6;
  const fit = (from: number) => {
    const out: ConsoleRow[] = [];
    let used = 0;
    for (let i = from; i < rows.length; i++) {
      used += rowsH(rows[i]);
      if (used > room && out.length) break;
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
  if (focusFrom !== undefined && focusFrom < first) return {rows: fit(focusFrom), shift: focusFrom};
  return {rows: out, shift: first};
};
type CFocus = {from: number; to: number; row: string};
const CONSOLE_FOCUS: CFocus[] = [
  {from: at('A4', 2), to: mid('A4', 2, 0.45), row: 'TaskCard rendered: Write the plan'},
  {from: mid('A4', 2, 0.45), to: at('A4B', 0), row: 'TaskCard rendered: Record the video'},
  {from: at('A6', 2), to: at('A6', 3), row: 'TaskCard rendered: Record the video'},
  {from: at('B6', 2), to: mid('B6', 2, 0.35), row: 'TaskCard rendered: Write the plan'}, // G8 treat r1 S3
  {from: at('B14', 2), to: mid('B14', 2, 0.45), row: 'TaskCard rendered: Write the plan'},
  {from: at('C7', 3), to: at('C8', 0), row: 'Each child in a list'},
  {from: at('C11', 1), to: at('C12', 0), row: 'Encountered two children'},
];
const consoleFocus = (f: number, all: ConsoleRow[]) => {
  const s = CONSOLE_FOCUS.find((x) => f >= x.from && f < x.to);
  if (!s) return undefined;
  for (let i = all.length - 1; i >= 0; i--) if (all[i].text.startsWith(s.row)) return i;
  return undefined;
};

// ---------- browser focus boxes: element rects of the current screenshot (captured in e4-browser.json)
const pad = (r: {x: number; y: number; w: number; h: number}, d = 3): Rect => ({x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d});
const ZERO = {x: 0, y: 0, w: 0, h: 0};
const R = (shot: string) => RECTS[shot] ?? {cards: [], inputs: [], buttons: [], items: [], editor: []};
/** A card row: from its checkbox to its last button (the li spans the page width). Kept inside its own row. */
const card = (shot: string, i: number): Rect => {
  const c = R(shot).cards[i] ?? ZERO;
  const inRow = (r: {y: number; h: number}) => r.y + r.h / 2 > c.y && r.y + r.h / 2 < c.y + 30;
  const els = [...R(shot).inputs, ...R(shot).buttons].filter(inRow) as Rect[];
  if (!els.length) return ZERO;
  const x0 = Math.min(...els.map((e) => e.x)) - 6;
  const x1 = Math.max(...els.map((e) => e.x + e.w)) + 4;
  return {x: x0, y: c.y + 1, w: x1 - x0, h: 26};
};
const boxes = (shot: string): Rect[] => (R(shot).inputs as {ph: string}[]).filter((x) => x.ph === 'Note' || x.ph === 'Comment') as unknown as Rect[];
const boxR = (shot: string, i: number) => pad(boxes(shot)[i] ?? ZERO, 2);
const allBoxes = (shot: string): Rect => {
  const bs = boxes(shot);
  if (!bs.length) return ZERO;
  const y0 = Math.min(...bs.map((b) => b.y));
  const y1 = Math.max(...bs.map((b) => b.y + b.h));
  return pad({x: Math.min(...bs.map((b) => b.x)), y: y0, w: Math.max(...bs.map((b) => b.x + b.w)) - Math.min(...bs.map((b) => b.x)), h: y1 - y0}, 2);
};
const btnR = (shot: string, label: string, nth = 0): Rect => R(shot).buttons.filter((b: {text: string}) => b.text.startsWith(label))[nth] ?? ZERO;
const btnsR = (shot: string, label: string): Rect => {
  const bs = R(shot).buttons.filter((b: {text: string}) => b.text.startsWith(label)) as Rect[];
  if (!bs.length) return ZERO;
  const y0 = bs[0].y;
  const last = bs[bs.length - 1];
  return pad({x: Math.min(...bs.map((b) => b.x)), y: y0, w: Math.max(...bs.map((b) => b.x + b.w)) - Math.min(...bs.map((b) => b.x)), h: last.y + last.h - y0}, 2);
};
const cardCheck = (shot: string, i: number): Rect => {
  const c = R(shot).cards[i] ?? ZERO;
  return (R(shot).inputs as {type: string; y: number; x: number; w: number; h: number}[]).find((x) => x.type === 'checkbox' && Math.abs(x.y + x.h / 2 - (c.y + 13)) < 10) ?? ZERO;
};
const editorRow = (shot: string): Rect => {
  const e = (R(shot).editor ?? [])[0];
  if (!e) return ZERO;
  const els = [...R(shot).inputs, ...R(shot).buttons].filter((r: Rect) => r.y + r.h / 2 > e.y && r.y + r.h / 2 < e.y + e.h) as Rect[];
  const x0 = Math.min(...els.map((x) => x.x)) - 200; // the "Editing: …" text sits left of the input
  const x1 = Math.max(...els.map((x) => x.x + x.w));
  return pad({x: Math.max(VIEW.x + 4, x0), y: e.y, w: x1 - Math.max(VIEW.x + 4, x0), h: e.h}, 2);
};
const editorBox = (shot: string): Rect => (R(shot).inputs as {inEditor: boolean}[]).find((x) => x.inEditor) as unknown as Rect ?? ZERO;
const addBox = (shot: string): Rect => (R(shot).inputs as {type: string; ph: string; inEditor: boolean; y: number}[]).find((x) => x.type === 'text' && !x.ph && !x.inEditor && x.y < 120) as unknown as Rect ?? ZERO;
const twoCards = (shot: string, a: number, b: number): Rect => {
  const ca = card(shot, a);
  const cb = card(shot, b);
  const x0 = Math.min(ca.x, cb.x);
  const full = R(shot).cards[b] ?? ZERO; // the whole li, checklist included (old G8 r1 S3: the outline stopped at the title row)
  return {x: x0, y: ca.y, w: Math.max(ca.x + ca.w, cb.x + cb.w) - x0, h: Math.max(cb.y + cb.h, full.y + full.h) - ca.y};
};
const threeCards = (shot: string): Rect => twoCards(shot, 0, (R(shot).cards as unknown[]).length - 1);

/** "the three boxes": one outline at a time, walking down (FORMAT: one focus at a time; no box across the column). */
const oneByOne = (from: number, to: number, rs: Rect[]): Span<Rect>[] =>
  rs.map((v, i) => ({from: Math.round(from + ((to - from) * i) / rs.length), to: i === rs.length - 1 ? to : Math.round(from + ((to - from) * (i + 1)) / rs.length), v}));
const BROWSER_FOCUS: Span<Rect>[] = [
  {from: TL_END + 20, to: E('O2', 2), v: threeCards('e4-s1-saved')},
  {from: saveV1 + 24, to: E('A3', 0), v: pad(btnR('e4-v1-saved', 'Hide done'))},
  {from: at('A4B', 1), to: mid('A4B', 1, 0.45), v: card('e4-c1-type-07', 2)},
  {from: mid('A4B', 1, 0.45), to: at('A5', 0), v: boxR('e4-c1-type-07', 2)},
  {from: at('A6', 1), to: at('A6', 2), v: card('e4-c1-tick', 2)},
  {from: at('A6', 3), to: at('A7', 0), v: card('e4-c1-tick', 2)},
  {from: at('A9', 1), to: at('A9', 2) - 16, v: twoCards('e4-c1-hide', 0, 1)},
  {from: at('A9', 3), to: mid('A9', 3, 0.6), v: card('e4-c1-show', 2)},
  {from: mid('A9', 3, 0.6), to: at('A10', 0), v: pad(cardCheck('e4-c1-show', 2))},
  {from: at('A10', 1), to: at('A10', 2), v: card('e4-c1-show', 2)},
  {from: at('A10', 2), to: mid('A10', 2, 0.5), v: pad(cardCheck('e4-c1-show', 2))},
  {from: mid('A10', 2, 0.5), to: at('A11', 0), v: card('e4-c1-show', 0)},
  ...oneByOne(saveV2 + 24, at('B4', 0), [0, 1, 2].map((i) => boxR('e4-v2-saved', i))),
  {from: at('B4', 1), to: at('B5', 0), v: boxR('e4-c2-type-08', 0)},
  {from: at('B6', 1), to: at('B6', 2), v: boxR('e4-c2-vote', 0)},
  ...oneByOne(at('B8', 1), at('B9', 0), [0, 1, 2].map((i) => boxR('e4-c2-addkey', i))),
  {from: at('B14', 1), to: mid('B14', 1, 0.55), v: boxR('e4-c2b-vote', 0)},
  {from: keyY + 6, to: at('B14', 2), v: boxR('e4-c2b-addkey', 0)},
  {from: at('C5', 1), to: mid('C5', 1, 0.45), v: card('e4-c3-del', 0)},
  {from: mid('C5', 1, 0.45), to: at('C6D', 0), v: card('e4-c3-del', 1)},
  {from: saveV6 + 24, to: at('C7', 3), v: threeCards('e4-v6-saved')},
  {from: at('C12', 1), to: at('C12', 2), v: twoCards('e4-v8-saved', 0, 1)},
  {from: at('C12B', 1), to: mid('C12B', 1, 0.6), v: card('e4-c12b-del', 0)},
  {from: mid('C12B', 1, 0.6), to: at('C12B', 2), v: card('e4-c12b-del', 1)},
  {from: at('D4', 2), to: at('D5', 0), v: threeCards('e4-v10-saved')},
  ...oneByOne(at('D6', 1), at('D7', 0), [0, 1, 2].map((i) => pad(btnR('e4-v12-saved', 'Edit', i), 2))),
  {from: at('D7', 1), to: at('D7', 2), v: editorRow('e4-c4-edit1')},
  {from: at('D9', 1), to: at('D9', 2), v: editorRow('e4-c4-edit2')},
  {from: save1 + 14, to: at('D10', 0), v: card('e4-c4-save', 1)},
  {from: at('D14', 1), to: mid('D14', 1, 0.45), v: editorRow('e4-c4b-edit2')},
  {from: at('Z1', 0) + 10, to: at('Z1', 1), v: threeCards('e4-c4b-edit2')},
];

// =====================================================================================================================
// Layout: split; the full editor for the time-lapse; editor+term for `npm run lint`; three diagrams (A7, B7D, C6D) cover it
// =====================================================================================================================
const panel1 = mid('B9', 0, 0.8);
const panel1Hide = mid('B11', 0, 0.47); // G8 treat r1 S1: on "Hide the panel"
const panel2 = mid('C8', 0, 0.45);
const panel2Hide = mid('C10', 0, 0.58); // G8 treat r1 S2: on "Hide the panel"
const MODES: [number, Mode][] = [
  [0, 'split'],
  [OPEN0, 'editor'],
  [TL_END, 'split'],
  [panel1, 'editor+term'],
  [panel1Hide, 'split'],
  [panel2, 'editor+term'],
  [panel2Hide, 'split'],
];
const PANEL_BIG = 860; // tall enough for the whole lint warning (VS Code keeps the size)
// Each diagram fades in at its scene start and out only over the scene's silent tail (after "Back to the code"), so the last
// part is fully visible for its whole beat (the E01 lesson; the old A7 started fading inside its last beat). Solid background.
const diaOpacity = (id: string) => (f: number) => {
  const s = scene(id);
  const out = s.from + s.dur - 14;
  return Math.min(fade(f, s.from - 6, 12), 1 - fade(f, out, 12));
};
const beatsOf = (id: string) => (scene(id).sents ?? [0]).map((_, k) => at(id, k));

// ---------- the terminal panel: a SECOND terminal; the real `npm run lint` output
const PROMPT = '~/projects/tasklane $ ';
const lintLines = (txt: string): TLine[] =>
  ['', ...txt.replace(/\n$/, '').split('\n')].map((t) => (/^\s*!/.test(t) ? {t, c: K.warn} : /^\s*(help|note):/.test(t) ? {t, c: K.dim} : t));
const lint1 = typeSpan(mid('B10', 0, 0.1), 12, mid('B10', 0, 0.55));
const lint1Enter = mid('B10', 0, 0.62);
const lint2 = typeSpan(mid('C8', 0, 0.7), 12, mid('C8', 0, 0.9));
const lint2Enter = mid('C8', 0, 0.95);
const PANEL_STEPS: TermStep[] = [
  {kind: 'cmd', prompt: PROMPT, text: 'npm run lint', show: 0, typeFrom: lint1.from, typeTo: lint1.to, enter: lint1Enter},
  {kind: 'out', lines: lintLines(LINT['s3-nested'] ?? ''), from: lint1Enter + 15},
  {kind: 'cmd', prompt: PROMPT, text: 'npm run lint', show: lint1Enter + 17, typeFrom: lint2.from, typeTo: lint2.to, enter: lint2Enter},
  {kind: 'out', lines: lintLines(LINT['s6-nokey'] ?? ''), from: lint2Enter + 15},
  {kind: 'cmd', prompt: PROMPT, text: '', show: lint2Enter + 17, typeFrom: 1e9, typeTo: 1e9, enter: 1e9},
];
const PANEL_FOCUS: Span<string | string[]>[] = [
  {from: at('B10', 1), to: mid('B10', 1, 0.55), v: 'react(static-components)'},
  {from: mid('B10', 1, 0.55), to: at('B10', 2), v: ['function CommentBox()', '<CommentBox />']},
  {from: at('B10', 2), to: panel1Hide, v: 'help: Components created during render'},
  {from: at('C9', 0), to: mid('C9', 0, 0.3), v: 'react(jsx-key)'},
  {from: mid('C9', 0, 0.3), to: panel2Hide, v: 'Found 1 warning'},
];
// terminal scroll (in rows): the view starts at the latest command, then follows the line being pointed at
const TERM_COLS = Math.floor((rectOf('editor+term', 'editor').w - SIDEBAR_W - 44) / (28 * 0.6)); // right of the file tree
const TERM_ROWS = Math.floor((PANEL_BIG - 44 - 44) / 41);
const screenRows = (f: number): string[] => {
  const out: string[] = [];
  const all: string[] = [];
  for (const s of PANEL_STEPS) {
    if (s.kind === 'cmd') {
      if (f >= s.show) all.push(s.prompt + (f >= s.typeFrom ? s.text : '')); // a prompt waits empty until its command is typed
    } else if (s.kind === 'out' && f >= s.from) all.push(...s.lines.map((l) => (typeof l === 'string' ? l : l.t)));
  }
  for (const full of all) for (let i = 0; i < Math.max(1, full.length); i += TERM_COLS) out.push(full.slice(i, i + TERM_COLS));
  return out;
};
const termTop = (f: number) => {
  const rows = screenRows(f);
  const lastCmd = (() => {
    let k = 0;
    rows.forEach((r, i) => {
      if (r.startsWith(PROMPT + 'npm')) k = i;
    });
    return k;
  })();
  const focus = active(PANEL_FOCUS, f);
  let want = lastCmd;
  if (focus) {
    const needles = Array.isArray(focus) ? focus : [focus];
    const idx = rows.findIndex((r) => needles.some((n) => r.includes(n)));
    if (idx >= 0 && idx > want + TERM_ROWS - 3) want = idx - TERM_ROWS + 4;
  }
  return Math.max(0, Math.min(want, Math.max(0, rows.length - TERM_ROWS)));
};

// =====================================================================================================================
// The mouse pointer
// =====================================================================================================================
const inBrowser = (x: number, y: number, cH = 0) => {
  const p = shotToWindow(BR_SPLIT.w, BR_SPLIT.h, VIEW, x, y, cH, true);
  return {x: BR_SPLIT.x + p.x, y: BR_SPLIT.y + p.y};
};
const centre = (r: {x: number; y: number; w: number; h: number}, cH = 0) => inBrowser(r.x + r.w / 2, r.y + r.h / 2, cH);
const REST = {x: 1860, y: 330};
const clearBtn = {x: BR_SPLIT.x + 30, y: BR_SPLIT.y + BR_SPLIT.h - CONSOLE_H + CONSOLE_TABS_H + CONSOLE_BAR_H / 2};
const go = (atF: number, to: {x: number; y: number}, arrive: number, click = false): PointerMove => ({at: atF, x: to.x + 4, y: to.y + 6, dur: Math.max(4, arrive - atF), click});
const rest = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 30});
const hide = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 1, hide: true});
const show = (f: number, x = 1700, y = 700): PointerMove => ({at: f, x, y, dur: 1});
const near = (p: {x: number; y: number}, dx = 50, dy = 30) => ({x: p.x + dx, y: p.y + dy});
const C = CONSOLE_H;
const POINTER: PointerMove[] = [
  hide(0), // under the title card
  {at: at('O1', 0), x: 1700, y: 930, dur: 1},
  {at: at('O1', 0) + 12, x: 1500, y: 520, dur: 110},
  {at: mid('O1', 0, 0.75), x: 1820, y: 420, dur: 70},
  {at: at('O1', 1) + 6, x: REST.x, y: REST.y, dur: 60},
  hide(at('O2', 0)),
  // A4: the console opens; clear it; then votes. A4B: the third card's box
  show(at('A4', 0)),
  go(mid('A4', 0, 0.16), clearBtn, clear0, true),
  rest(clear0 + 10),
  go(at('A4', 1) + 1, centre(btnR('e4-v1-saved', 'Votes', 0)), vote0, true),
  go(vote0 + 6, centre(btnR('e4-c1-vote0', 'Votes', 2)), vote2a, true),
  go(vote2a + 2, centre(btnR('e4-c1-vote2a', 'Votes', 2)), vote2b, true),
  rest(vote2b + 10),
  go(at('A4B', 0), centre(boxR('e4-c1-vote2b', 2)), clickBox1, true),
  go(clickBox1 + 10, near(centre(boxR('e4-c1-vote2b', 2)), 40, 70), clickBox1 + 30),
  // A5: wait at Record the video's checkbox; A6: tick
  go(at('A5', 0) + 2, centre(cardCheck('e4-c1-type-07', 2)), at('A5', 0) + 40),
  go(at('A6', 0), centre(cardCheck('e4-c1-type-07', 2)), tick1, true),
  rest(tick1 + 14),
  hide(at('A7', 0) - 8),
  // A8: wait at Hide done; A9: Hide, Show
  show(at('A8', 0)),
  go(at('A8', 0) + 1, centre(btnR('e4-c1-tick', 'Hide done')), at('A8', 0) + 40),
  go(at('A9', 0), centre(btnR('e4-c1-tick', 'Hide done')), hide1, true),
  go(at('A9', 2) - 14, centre(btnR('e4-c1-hide', 'Show done')), show1, true),
  rest(show1 + 14),
  hide(at('A10', 0)),
  // B4: clear the console, the first box, type; B5: wait at Votes; B6: click
  show(at('B4', 0)),
  go(at('B4', 0) + 1, clearBtn, clearB4, true),
  go(clearB4 + 6, centre(boxR('e4-v2-saved', 0)), clickBox2, true),
  go(clickBox2 + 10, near(centre(boxR('e4-v2-saved', 0)), 30, 70), clickBox2 + 30),
  go(at('B5', 0) + 2, centre(btnR('e4-c2-type-08', 'Votes', 0)), at('B5', 0) + 40),
  go(at('B6', 0), centre(btnR('e4-c2-type-08', 'Votes', 0)), vote3, true),
  rest(vote3 + 14),
  hide(at('B7D', 0) - 8),
  // B8: second box "ok", Add box "x"
  show(at('B8', 0)),
  go(at('B8', 0) + 2, centre(boxR('e4-c2-vote', 1)), clickBox3, true),
  go(mid('B8', 0, 0.66), centre({...addBox('e4-c2-vote'), w: addBox('e4-c2-vote').w * 0.6}), clickAdd1, true),
  rest(keyX + 14),
  hide(at('B9', 0)),
  // B13: the first box again; wait at Votes; B14: click, then the Add box
  show(at('B13', 0)),
  go(at('B13', 0) + 1, clearBtn, clearB13, true),
  go(clearB13 + 6, centre(boxR('e4-v4-saved', 0)), clickBox4, true),
  go(at('B13', 1), centre(btnR('e4-c2b-type-08', 'Votes', 0)), at('B13', 1) + 30),
  go(at('B14', 0), centre(btnR('e4-c2b-type-08', 'Votes', 0)), vote4, true),
  go(mid('B14', 1, 0.45), centre({...addBox('e4-c2b-vote'), w: addBox('e4-c2b-vote').w * 0.6}), clickAdd2, true),
  rest(keyY + 14),
  hide(at('B15', 0)),
  // C3: the second box, type, Votes on #2; C4: wait at the FIRST Delete; C5: click
  show(at('C3', 0)),
  go(at('C3', 0) + 1, centre(boxR('e4-c3-reload', 1)), clickBox5, true),
  go(mid('C3', 0, 0.62), centre(btnR('e4-c3-type-08', 'Votes', 1)), vote5, true),
  go(at('C4', 0) + 2, centre(btnR('e4-c3-vote', 'Delete', 0)), at('C4', 0) + 40),
  go(at('C5', 0), centre(btnR('e4-c3-vote', 'Delete', 0)), del1, true),
  rest(del1 + 14),
  hide(at('C6D', 0) - 8),
  // C7: clear the console (open since A4)
  show(at('C7', 0)),
  go(mid('C7', 0, 0.2), clearBtn, clear1, true),
  rest(clear1 + 14),
  hide(at('C7', 1)),
  // C10: the Add box (console open), type, wait at Add; C11: click
  show(at('C10', 1)),
  go(at('C10', 1) + 1, centre({...addBox('e4-v7-saved'), w: addBox('e4-v7-saved').w * 0.6}, C), clickAdd3, true),
  go(at('C10', 2) + 2, centre(btnR('e4-c3-addtype-14', 'Add'), C), at('C10', 2) + 40),
  go(at('C11', 0), centre(btnR('e4-c3-addtype-14', 'Add'), C), add3, true),
  rest(add3 + 14),
  hide(at('C12', 0)),
  // C12B: the second box, type, Votes on #2, Delete on #1 (id keys)
  show(at('C12B', 0)),
  go(at('C12B', 0) + 1, centre(boxR('e4-c3-reload2', 1)), clickBox6, true),
  go(mid('C12B', 0, 0.64), centre(btnR('e4-c12b-type-08', 'Votes', 1)), vote6, true),
  go(vote6 + 6, centre(btnR('e4-c12b-vote', 'Delete', 0)), del2, true),
  rest(del2 + 14),
  hide(at('C13', 0)),
  // D7: Edit on #1, the end of the editor box, type
  show(at('D7', 0)),
  go(at('D7', 0) + 1, centre(btnR('e4-v12-saved', 'Edit', 0)), edit1, true),
  rest(edit1 + 14),
  go(at('D7', 2), inBrowser(editorBox('e4-c4-edit1').x + editorBox('e4-c4-edit1').w - 14, editorBox('e4-c4-edit1').y + editorBox('e4-c4-edit1').h / 2), clickEd1, true),
  // D8: wait at Edit on #2; D9: click, then Save
  go(at('D8', 0) + 2, centre(btnR('e4-c4-type-06', 'Edit', 1)), at('D8', 0) + 40),
  go(at('D9', 0), centre(btnR('e4-c4-type-06', 'Edit', 1)), edit2, true),
  go(at('D9', 2), centre(btnR('e4-c4-edit2', 'Save')), save1, true),
  rest(save1 + 14),
  hide(at('D10', 0)),
  // D12: Edit on #1, the end of the box, type; D13: wait at Edit on #2; D14: click
  show(at('D12', 1)),
  go(at('D12', 1) + 1, centre(btnR('e4-c4b-reload', 'Edit', 0)), edit3, true),
  go(edit3 + 8, inBrowser(editorBox('e4-c4b-edit1').x + editorBox('e4-c4b-edit1').w - 14, editorBox('e4-c4b-edit1').y + editorBox('e4-c4b-edit1').h / 2), clickEd2, true),
  go(at('D13', 0) + 2, centre(btnR('e4-c4b-type-06', 'Edit', 1)), at('D13', 0) + 40),
  go(at('D14', 0), centre(btnR('e4-c4b-type-06', 'Edit', 1)), edit4, true),
  rest(edit4 + 14),
  hide(at('D15', 0)),
];

// =====================================================================================================================
// The one label (checkpoint names go in the description, not on screen: FORMAT-CODEALONG §4)
// =====================================================================================================================
const LABELS: Span<string>[] = [
  {from: at('A1', 0), to: at('A1', 1), v: 'Chapter 1 · State lives at a place in the tree'},
  {from: at('A4', 0), to: at('A4', 1), v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: at('B1', 0), to: at('B1', 1), v: 'Chapter 2 · Same place, different type: fresh state'},
  {from: mid('B11', 0, 0.33), to: mid('B11', 0, 0.6), v: 'Ctrl + `'}, // G8 treat r1 S1
  {from: mid('B9', 0, 0.55), to: at('B10', 0), v: 'Ctrl + Shift + `'},
  {from: at('C1', 0), to: at('C1', 1), v: 'Chapter 3 · Keys tell React which item is which'},
  {from: mid('C8', 0, 0.3), to: lint2.from, v: 'Ctrl + `'}, // G8 treat r1 S2
  {from: mid('C10', 0, 0.52), to: mid('C10', 0, 0.66), v: 'Ctrl + `'}, // G8 treat r1 S2
  {from: mid('C2', 2, 0.18), to: at('C3', 0), v: '⌘ R   /   Ctrl + R'}, // G8 treat r1 S3
  {from: mid('C12', 2, 0.3), to: at('C12B', 0), v: '⌘ R   /   Ctrl + R'},
  {from: at('C12B', 2), to: at('C13', 0), v: '⌘ R   /   Ctrl + R'},
  {from: at('D1', 0), to: at('D1', 1), v: 'Chapter 4 · Reset state on purpose with a key'},
  {from: at('D12', 0), to: at('D12', 1), v: '⌘ R   /   Ctrl + R'},
];
// Predict prompts (owner 2026-12-23, as E01/E03): "Pause the video and think about it." + a 1.5 s hold, with ONE label from that
// sentence until the answer beat (the next scene's first beat); it wins over any other label in that span. Counted back from
// the answer's start (E01 G8 r2 S5): the prompt sentence + tail + lead ≈ 2.75 s, plus the hold, plus 0.5 s lead-in, but never
// before the question beat starts. Same list as script.json "pauses" (script_src.py prints it).
const PAUSE_LABEL = '⏸  Pause and think';
const PAUSE_HOLD_S = 1.5;
const PROMPT_TO_ANSWER_S = 2.75;
const PROMPT_LEAD_S = 0.5;
const PAUSES: Span<string>[] = ([['A5', 0, 'A6'], ['A8', 0, 'A9'], ['B5', 0, 'B6'], ['B13', 1, 'B14'], ['C4', 0, 'C5'], ['C10', 2, 'C11'], ['D8', 0, 'D9'], ['D13', 0, 'D14']] as [string, number, string][]).map(
  ([id, b, next]) => {
    const answer = at(next, 0);
    return {from: Math.max(at(id, b), answer - Math.round((PAUSE_HOLD_S + PROMPT_TO_ANSWER_S + PROMPT_LEAD_S) * 30)), to: answer, v: PAUSE_LABEL};
  });
const labelAt = (f: number) => {
  const s = PAUSES.find((x) => f >= x.from && f < x.to) ?? LABELS.find((x) => f >= x.from && f < x.to);
  if (!s) return null;
  return {text: s.v, opacity: Math.min(fade(f, s.from, 8), 1 - fade(f, s.to - 8, 8))};
};

export const E04: React.FC = () => {
  const f = useCurrentFrame();
  const Lt = layoutAt(MODES, f);
  const lab = labelAt(f);
  const p = activeAt(f);
  const inTL = f >= OPEN0 && f < TL_END;
  const v = f < TL_END ? null : view(p, f);
  const bs = shotState(f);
  const cH = consoleH(f);
  const all = consoleRowsAt(f);
  const cf = consoleFocus(f, all);
  const {rows, shift} = visibleRows(all, cf);
  const blank = reloading(f);
  const dA7 = diaOpacity('A7')(f);
  const dB7 = diaOpacity('B7D')(f);
  const dC6 = diaOpacity('C6D')(f);
  const panelH = Lt.panel * (PANEL_BIG / 680);
  const ed = Lt.editor;
  return (
    <Desk>
      {!timing.provisional && <Audio src={staticFile('lessons/E04/voice.wav')} />}
      <Place s={Lt.editor}>
        {(w, h) => (
          <EditorWindow
            w={w}
            h={h}
            f={f}
            project="tasklane"
            title={inTL ? 'tasklane' : undefined}
            tree={treeAt(f)}
            sidebar={Lt.sidebar}
            tabs={tabsAt(f).map((t) => ({path: t, name: NAME(t), dirty: dirtyAt(t, f)}))}
            activeTab={p}
            text={textAt(p, f)}
            lang="tsx"
            scrollTop={scrollOf(p, f)}
            focus={codeFocus(f, p)}
            cursor={v && caretOn(p, f) ? v.cursor : null}
            selection={v?.selection ?? null}
            typing={!!v?.typing}
            breadcrumb={panelH > 700 ? undefined : `src  ›  ${NAME(p)}`}
            panel={panelH}
            panelSteps={[]}
            wrap
          />
        )}
      </Place>
      {ed && panelH > 50 ? (
        <div style={{position: 'absolute', left: ed.rect.x + 1 + Lt.sidebar, top: ed.rect.y + ed.rect.h - panelH + 44, width: ed.rect.w - 2 - Lt.sidebar, height: panelH - 46, overflow: 'hidden', opacity: ed.opacity}}>
          <div style={{position: 'absolute', left: 0, top: -termTop(f) * 41 - (termTop(f) > 0 ? 18 : 0) /* old G8 r1 S4: no half row at the top */, width: ed.rect.w - 2 - Lt.sidebar}}>
            <TerminalView steps={PANEL_STEPS} f={f} width={ed.rect.w - 2 - Lt.sidebar} height={(screenRows(f).length * 2 + 8) * 41 + 44} pad={22} focus={active(PANEL_FOCUS, f)} />
          </div>
        </div>
      ) : null}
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
            focusMargin={1}
            consoleH={cH}
            consolePanel={
              <ConsolePanel
                w={w}
                h={CONSOLE_H}
                rows={blank ? [] : rows}
                focusRows={cf !== undefined && cf - shift >= 0 ? [cf - shift, cf - shift] : undefined}
              />
            }
          />
        )}
      </Place>
      {dA7 > 0 ? <TreeDiagram f={f} beats={beatsOf('A7')} opacity={dA7} /> : null}
      {dB7 > 0 ? <TypeDiagram f={f} beats={beatsOf('B7D')} opacity={dB7} /> : null}
      {dC6 > 0 ? <KeyDiagram f={f} beats={beatsOf('C6D')} opacity={dC6} /> : null}
      <Pointer moves={POINTER} f={f} />
      {f < end('T1') ? (
        <TitleCard
          episode="React series · Episode 4"
          title="Identity, position and keys"
          points={['Why state belongs to a place in the tree', 'Why a nested component loses its state', 'How keys tell items apart, and reset a form']}
          at={[at('T1', 0), at('T1', 1), at('T1', 2), at('T1', 3)]} // each point on the beat that says it
          out={end('T1') - 12}
        />
      ) : null}
      {lab ? <Label text={lab.text} opacity={lab.opacity} /> : null}
    </Desk>
  );
};
