/**
 * E09 · "Refs and the DOM" (code-along, Part 1, Episode 9; 4 chapters).
 * Script: lessons/E09/script.json (source: script_src.py). Format rules: production/FORMAT-CODEALONG.md. Kit: ../../codealong.
 *
 * Timing: ./timing.json, the shape build_lesson_audio.py writes. Until the voice exists it is an ESTIMATE (word counts + marked
 * holds); every screen action is placed on a beat with at(scene, beat) / mid(scene, beat, fraction).
 *
 * Facts: real screenshots (lessons/E09/captures/e9-*.png: Chrome 158, React 19.3.1, Strict Mode on) and the console drawn from
 * the REAL console messages of the same run (CONSOLE in files.gen.ts), filtered as the voice says (Chrome's filter box: "timer"
 * from A8, "ref" from B4). Timers are real: the shots after a click sit at their captured milliseconds (MS in files.gen.ts).
 * The page is captured at the size the split browser shows: 1280×652 before the console opens, 1280×410 after (SIZE), so the
 * window's bottom edge in the shot is the edge the viewer sees (chapter 4's tooltip is cut off by it).
 * Chapter 4 replays REAL paint frames (Page.startScreencast, e9-s18-cast-f*, e9-s19-cast-f*) at their milliseconds after the hover.
 * The code is the real step files (files.gen.ts, from lessons/E09/steps via make_steps.py): six files, each edited by typed
 * stages and checked at every save against its step file. The terminal panel shows the REAL `npm run lint` output (A9L, B6).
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
  Span,
  Stage,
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
import {FlushDiagram, PaintDiagram, RefFillDiagram, SnapshotDiagram} from './Diagrams';

const F = FILES as unknown as Record<string, unknown>;
const S = (name: string) => {
  const v = F[name];
  if (typeof v !== 'string') throw new Error(`E09: no ${name} in files.gen.ts`);
  return v;
};
type Cap = {type: string; text: string};
const CONSOLE = (F.CONSOLE ?? {}) as Record<string, Cap[]>;
const RECTS = (F.RECTS ?? {}) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const MSOF = (F.MS ?? {}) as Record<string, number>;
const VHOF = (F.SIZE ?? {}) as Record<string, number>;
const LINT_TIMER = (F.LINT_TIMER ?? '') as string;
const LINT = (F.LINT ?? '') as string;
const LINT_CLEAN = (F.LINT_CLEAN ?? '') as string;

const timing = timingJson as unknown as {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
export const E09_TOTAL = timing.total;
const {at, mid, beatEnd} = makeClock(timing);
const scene = (id: string) => {
  const s = timing.scenes.find((x) => x.id === id);
  if (!s) throw new Error(`E09: no scene ${id} in timing.json`);
  return s;
};
const end = (id: string) => scene(id).from + scene(id).dur;
const E = (id: string, b: number) => beatEnd(id, b) - 4;
const MS = (ms: number) => Math.round((ms * 30) / 1000);
const after = (shot: string) => MS(MSOF[shot] ?? 0);

// =====================================================================================================================
// Files: typed stages per file, checked against the real step files at every save
// =====================================================================================================================
const MAX_CPS = 26; // FORMAT-CODEALONG.md §3
const SPEED: string[] = [];
type FileKey = 'board' | 'red' | 'ti' | 'tl' | 'tc' | 'tt';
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
    if (ls.join('') !== block) throw new Error(`E09: block must end with a newline: ${block.slice(0, 30)}`);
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
const board = builder('board', S('BOARD_S0'));
const red = builder('red', S('RED_S0'));
const ti = builder('ti', S('TI_S0'));
const tl = builder('tl', S('TL_S0'));
const tc = builder('tc', S('TC_S0'));
const tt = builder('tt', S('TT_S0'));
const B = (id: string, b: number, a = 0.05, z = 0.95): [number, number] => [mid(id, b, a), mid(id, b, z)];

const SAVES: [FileKey, number][] = [];
const saveAt = (fb: ReturnType<typeof builder>, frame: number, expected: string, name: string) => {
  checkStages(fb.base, fb.list, expected, `${fb.key} ${name}`);
  SAVES.push([fb.key, frame]);
  return frame;
};

// ---------- Chapter 1: the undo notice, its timer in a plain variable (s1–s3), then in a ref (s4), Undo (s5)
board.add(board.after('import { type Status'), ', type Task', mid('A2', 1, 0.1), mid('A2', 1, 0.3));
board.lines(board.after('  const [attempt, setAttempt] = useState(0)\n'), '  const [deleted, setDeleted] =\n    useState<Task | null>(null)\n', ...B('A2', 1, 0.4, 0.98));
board.lines(board.after("    change({ type: 'deleted', id })\n"), '    setDeleted(tasks.find(t => t.id === id) ?? null)\n', ...B('A3', 0, 0.1));
board.lines(board.after('      <p>Showing {visibleCount} of {tasks.length}</p>\n'), '      {deleted && <p>Deleted: {deleted.title}</p>}\n', ...B('A3', 1, 0.3));
const saveS1 = saveAt(board, mid('A4', 0, 0.05), S('BOARD_S1'), 's1');
board.lines(board.after('    useState<Task | null>(null)\n'), '  let timer = 0\n', ...B('A5', 1, 0.55));
board.lines(board.after('    setDeleted(tasks.find(t => t.id === id) ?? null)\n'), '    clearTimeout(timer)\n    timer = setTimeout(() => {\n      setDeleted(null)\n    }, 5000)\n', ...B('A5', 2, 0.05, 0.97));
const saveS2 = saveAt(board, mid('A6', 0, 0.05), S('BOARD_S2'), 's2');
board.lines(board.before('    clearTimeout(timer)\n'), "    console.log('clear timer', timer)\n", ...B('A8', 0, 0.6));
const saveS3 = saveAt(board, mid('A8', 2, 0.02), S('BOARD_S3'), 's3');
board.lines(board.before('  useState,\n} from'), '  useRef,\n', ...B('A10', 0, 0.2, 0.42));
board.replace('let timer = 0', 'const timer = useRef(0)', mid('A10', 0, 0.5), E('A10', 0));
board.add(board.after("'clear timer', timer"), '.current', mid('A10', 1, 0.35), mid('A10', 1, 0.52));
board.add(board.after('    clearTimeout(timer'), '.current', mid('A10', 1, 0.56), mid('A10', 1, 0.73));
board.add(board.before(' = setTimeout(() => {'), '.current', mid('A10', 1, 0.77), mid('A10', 1, 0.94));
const saveS4 = saveAt(board, mid('A11', 0, 0.04), S('BOARD_S4'), 's4');
board.replace("    console.log('clear timer', timer.current)\n", '', mid('A12', 0, 0.04), mid('A12', 0, 0.2));
const tabRed = mid('A12', 0, 0.3);
red.lines(red.after("  | { type: 'loaded'; tasks: Task[] }\n"), "  | { type: 'restored'; task: Task }\n", mid('A12', 0, 0.32), mid('A12', 0, 0.5));
red.lines(red.before('    default: {'), "    case 'restored':\n      return [...tasks, action.task]\n", mid('A12', 0, 0.52), mid('A12', 0, 0.76)); // real voice: tightened so undo() can start in b0
const saveRed = saveAt(red, mid('A12', 0, 0.79), S('RED_S5'), 's5');
const tabBoardA12 = mid('A12', 0, 0.83);
board.lines(board.after('    }, 5000)\n  }\n\n'), '  function undo() {\n    if (!deleted) return\n    clearTimeout(timer.current)\n    change({ type: \'restored\', task: deleted })\n    setDeleted(null)\n  }\n\n', mid('A12', 0, 0.86), mid('A12', 1, 0.88)); // real voice: b1 is only 5 s, so typing starts at the end of b0
board.replace('      {deleted && <p>Deleted: {deleted.title}</p>}\n',
  "      {deleted && (\n        <p>\n          Deleted: {deleted.title}{' '}\n          <button onClick={undo}>Undo</button>\n        </p>\n      )}\n", mid('A12', 1, 0.9), E('A12', 2));
const saveS5 = saveAt(board, mid('A13', 0, 0.04), S('BOARD_S5'), 's5');

// ---------- Chapter 2: a ref to the input (s6), read while rendering (s7, s8), TextInput with ref as a prop (s9), a handle (s10, s11)
board.lines(board.after('  const timer = useRef(0)\n'), '  const inputRef = useRef<HTMLInputElement>(null)\n', ...B('B2', 1, 0.3));
board.lines(board.after('      <input\n'), '        ref={inputRef}\n', ...B('B2', 2, 0.4, 0.8));
board.lines(board.after("    setText('')\n"), '    inputRef.current?.focus()\n', ...B('B3', 0, 0.35, 0.9));
const saveS6 = saveAt(board, mid('B3', 1, 0.04), S('BOARD_S6'), 's6');
board.lines(board.after('  const inputRef = useRef<HTMLInputElement>(null)\n'), "  console.log('input ref:', inputRef.current)\n", ...B('B4', 0, 0.22, 0.62));
const saveS7 = saveAt(board, mid('B4', 1, 0.03), S('BOARD_S7'), 's7');
board.replace("  console.log('input ref:', inputRef.current)\n", '', mid('B6', 2, 0.03), mid('B6', 2, 0.18));
const saveS8 = saveAt(board, mid('B6', 2, 0.24), S('BOARD_S8'), 's8');
const tabTi = mid('B7', 0, 0.86);
ti.lines(0, 'export function TextInput({\n  value, onChange, placeholder,\n}: {\n  value: string\n  onChange: (value: string) => void\n  placeholder: string\n}) {\n', ...B('B7', 1, 0.02, 0.98));
ti.lines(ti.text().length, '  return (\n    <input\n      value={value}\n      onChange={e => onChange(e.target.value)}\n      placeholder={placeholder}\n    />\n  )\n}\n', ...B('B7', 2, 0.02, 0.97));
const tabBoardB8 = at('B8', 0);
board.lines(board.after("import { FilterBar } from './FilterBar'\n"), "import { TextInput } from './TextInput'\n", ...B('B8', 0, 0.03, 0.22));
board.replace('<input\n', '<TextInput\n', mid('B8', 0, 0.25), mid('B8', 0, 0.42));
board.replace('e => setText(e.target.value)', 'setText', mid('B8', 0, 0.48), mid('B8', 0, 0.7));
board.lines(board.after('        onChange={setText}\n'), '        placeholder="New task"\n', ...B('B8', 0, 0.74, 0.99));
const tabTiB8 = at('B8', 1);
ti.add(ti.before('value, onChange, placeholder,'), 'ref, ', mid('B8', 1, 0.35), mid('B8', 1, 0.45));
ti.lines(ti.before('  value: string\n'), '  ref: Ref<HTMLInputElement>\n', ...B('B8', 1, 0.47, 0.66));
ti.lines(ti.before('      value={value}\n'), '      ref={ref}\n', ...B('B8', 1, 0.68, 0.78));
ti.lines(0, "import { type Ref } from 'react'\n\n", ...B('B8', 1, 0.8, 0.99));
const saveTi9 = saveAt(ti, mid('B9', 0, 0.04), S('TI_S9'), 's9');
const saveS9 = saveAt(board, mid('B9', 0, 0.06), S('BOARD_S9'), 's9');
ti.replace("import { type Ref } from 'react'", "import {\n  useImperativeHandle,\n  useRef,\n  type Ref,\n} from 'react'", mid('B10', 1, 0.02), mid('B10', 1, 0.52));
ti.lines(ti.before('  return (\n'), '  const inputRef = useRef<HTMLInputElement>(null)\n', ...B('B10', 1, 0.54, 0.8));
ti.replace('{ref}', '{inputRef}', mid('B10', 1, 0.82), E('B10', 1));
ti.lines(ti.after("} from 'react'\n\n"), 'export type TextInputHandle = {\n  focus: () => void\n}\n\n', ...B('B10', 2, 0.03, 0.28));
ti.lines(ti.before('  return (\n'), '  useImperativeHandle(ref, () => ({\n    focus() {\n      inputRef.current?.focus()\n    },\n  }))\n\n', ...B('B10', 2, 0.3, 0.72));
ti.replace('ref: Ref<HTMLInputElement>', 'ref: Ref<TextInputHandle>', mid('B10', 2, 0.76), E('B10', 2));
const tabBoardB11 = at('B11', 0) - 12;
board.replace("import { TextInput } from './TextInput'\n", "import {\n  TextInput,\n  type TextInputHandle,\n} from './TextInput'\n", mid('B11', 0, -0.04), mid('B11', 0, 0.46)); // real voice: starts in the scene lead
board.replace('HTMLInputElement>(null)', 'TextInputHandle>(null)', mid('B11', 0, 0.47), mid('B11', 0, 0.72));
board.lines(board.after('    inputRef.current?.focus()\n'), "    console.log('input ref:', inputRef.current)\n", mid('B11', 0, 0.74), mid('B11', 1, 0.03));
const saveTi10 = saveAt(ti, mid('B11', 1, 0.05), S('TI_S10'), 's10');
const saveS10 = saveAt(board, mid('B11', 1, 0.07), S('BOARD_S10'), 's10');
board.replace("    console.log('input ref:', inputRef.current)\n", '', mid('B12', 2, 0.1), mid('B12', 2, 0.45));
const saveS11 = saveAt(board, mid('B12', 2, 0.6), S('BOARD_S11'), 's11');

// ---------- Chapter 3: a map of card refs with ref callbacks (s12), flushSync (s13, s14), callbacks on every render (s15, s16)
board.lines(board.after('  const inputRef = useRef<TextInputHandle>(null)\n'), '  const cards = useRef(new Map<string, HTMLLIElement>())\n', ...B('C2', 0, 0.45, 0.98));
board.lines(board.after('              onEdit={setSelectedId}\n'), '              cards={cards}\n', ...B('C2', 1, 0.1, 0.9));
const tabTl = at('C2', 2);
tl.lines(0, "import type { RefObject } from 'react'\n", ...B('C2', 2, 0.02, 0.31));
tl.add(tl.after('onToggleItem, onEdit,'), ' cards,', mid('C2', 2, 0.33), mid('C2', 2, 0.42));
tl.lines(tl.after('  onEdit: (id: string) => void\n'), '  cards: RefObject<Map<string, HTMLLIElement>>\n', ...B('C2', 2, 0.44, 0.75));
tl.lines(tl.after('          onEdit={() => onEdit(task.id)}\n'), '          cards={cards}\n', ...B('C2', 2, 0.78, 0.97));
const tabTc = at('C3', 0);
tc.add(tc.after('import { useState'), ', type RefObject', mid('C3', 0, 0.03), mid('C3', 0, 0.16));
tc.lines(tc.after('  number, task, onMove, onDelete, onToggleItem, onEdit,\n'), '  cards,\n', ...B('C3', 0, 0.18, 0.24));
tc.lines(tc.after('  onEdit: () => void\n'), '  cards: RefObject<Map<string, HTMLLIElement>>\n', ...B('C3', 0, 0.26, 0.5));
tc.replace('    <li>\n', '    <li ref={(node: HTMLLIElement) => {\n      cards.current.set(task.id, node)\n', mid('C3', 0, 0.53), E('C3', 0));
tc.lines(tc.after('      cards.current.set(task.id, node)\n'), '      return () => {\n        cards.current.delete(task.id)\n      }\n    }}>\n', ...B('C3', 1, 0.3, 0.97));
const tabBoardC4 = at('C4', 0);
board.lines(board.after('  function handleAdd() {\n'), '    const id = crypto.randomUUID()\n', ...B('C4', 0, 0.3, 0.75));
board.replace('id: crypto.randomUUID(),', 'id,', mid('C4', 0, 0.77), E('C4', 0));
board.lines(board.after('    inputRef.current?.focus()\n'), "    console.log('card ref:', cards.current.get(id))\n    cards.current.get(id)?.scrollIntoView()\n", ...B('C4', 1, 0.05, 0.97));
const saveS12 = saveAt(board, mid('C4', 2, 0.1), S('BOARD_S12'), 's12');
const saveTl12 = saveAt(tl, mid('C4', 2, 0.12), S('TL_S12'), 's12');
const saveTc12 = saveAt(tc, mid('C4', 2, 0.14), S('TC_S12'), 's12');
board.lines(board.after("} from 'react'\n"), "import { flushSync } from 'react-dom'\n", ...B('C7', 0, 0.03, 0.3));
board.lines(board.before("    change({\n      type: 'added'"), '    flushSync(() => {\n', ...B('C7', 0, 0.34, 0.55));
board.add(board.before("    change({\n      type: 'added'"), '  ', mid('C7', 0, 0.57), mid('C7', 0, 0.6));
board.add(board.before("      type: 'added',"), '  ', mid('C7', 0, 0.61), mid('C7', 0, 0.64));
board.add(board.before('      id,\n      title: text'), '  ', mid('C7', 0, 0.65), mid('C7', 0, 0.68));
board.add(board.before('      title: text,'), '  ', mid('C7', 0, 0.69), mid('C7', 0, 0.72));
board.add(board.before("    })\n    setText('')"), '  ', mid('C7', 0, 0.73), mid('C7', 0, 0.76));
board.lines(board.before("    setText('')"), '    })\n', ...B('C7', 0, 0.8, 0.97));
const saveS13 = saveAt(board, mid('C7', 1, 0.04), S('BOARD_S13'), 's13');
board.replace("    console.log('card ref:', cards.current.get(id))\n", '', mid('C8', 1, 0.05), mid('C8', 1, 0.3));
const saveS14 = saveAt(board, mid('C8', 1, 0.4), S('BOARD_S14'), 's14');
const tabTcC9 = at('C9', 0);
tc.lines(tc.after('      cards.current.set(task.id, node)\n'), "      console.log('ref set', task.title)\n", ...B('C9', 0, 0.3, 0.6));
tc.lines(tc.after('        cards.current.delete(task.id)\n'), "        console.log('ref cleanup', task.title)\n", ...B('C9', 0, 0.62, 0.97));
const saveTc15 = saveAt(tc, mid('C9', 1, 0.04), S('TC_S15'), 's15');
tc.replace("      console.log('ref set', task.title)\n", '', mid('C11', 0, 0.01), mid('C11', 0, 0.1));
tc.replace("        console.log('ref cleanup', task.title)\n", '', mid('C11', 0, 0.11), mid('C11', 0, 0.2));
const saveTc16 = saveAt(tc, mid('C11', 0, 0.22), S('TC_S16'), 's16');

// ---------- Chapter 4: a tooltip placed in an effect (s17), slowed down (s18), a layout effect (s19), the end (s20)
const tabTt = mid('D2', 0, 0.3);
tt.lines(0, "import { useEffect, useRef, useState } from 'react'\n\nexport function Tooltip({ anchor, text }: {\n  anchor: DOMRect\n  text: string\n}) {\n", ...B('D2', 0, 0.12, 0.98));
tt.lines(tt.text().length,
  "  const [top, setTop] = useState(anchor.bottom)\n\n  return (\n    <div\n      style={{\n        position: 'fixed',\n        left: anchor.left,\n        top,\n        background: '#333',\n        color: 'white',\n        padding: 8,\n      }}\n    >\n      {text}\n    </div>\n  )\n}\n",
  ...B('D2', 1, 0.02, 0.98));
tt.lines(tt.before('  const [top, setTop]'), '  const ref = useRef<HTMLDivElement>(null)\n', ...B('D2', 2, 0.25, 0.7));
tt.lines(tt.after('    <div\n'), '      ref={ref}\n', ...B('D2', 2, 0.72, 0.95));
tt.lines(tt.before('  return (\n'),
  '  useEffect(() => {\n    const tip = ref.current\n    if (!tip) return\n    if (anchor.bottom + tip.offsetHeight > innerHeight) {\n      setTop(anchor.top - tip.offsetHeight)\n    }\n  }, [anchor])\n\n',
  ...B('D3', 0, 0.04, 0.97));
const tabTcD4 = at('D4', 0);
tc.lines(tc.after('  const [votes, setVotes] = useState(0)\n'), '  const [tipAt, setTipAt] =\n    useState<DOMRect | null>(null)\n', ...B('D4', 0, 0.3, 0.97));
tc.replace('      #{number} {task.title} <CommentBox />\n',
  "      #{number}{' '}\n      <span\n        onMouseEnter={e => {\n          const title = e.currentTarget\n          setTipAt(title.getBoundingClientRect())\n        }}\n        onMouseLeave={() => setTipAt(null)}\n      >\n        {task.title}\n      </span>{' '}\n      <CommentBox />\n",
  mid('D4', 1, 0.02), E('D4', 1));
tc.lines(tc.after("import { CommentBox } from './CommentBox'\n"), "import { Tooltip } from './Tooltip'\n", ...B('D4', 2, 0.03, 0.3));
tc.lines(tc.after('      <CommentBox />\n'), '      {tipAt && (\n        <Tooltip\n          anchor={tipAt}\n          text={`${task.items.length} checklist items`}\n        />\n      )}\n', ...B('D4', 2, 0.32, 0.98));
const saveTt17 = saveAt(tt, mid('D4', 3, 0.05), S('TT_S17'), 's17');
const saveTc17 = saveAt(tc, mid('D4', 3, 0.07), S('TC_S17'), 's17');
const tabTtD6 = at('D6', 0);
tt.lines(tt.after('  text: string\n}) {\n'), '  const start = performance.now()\n  while (performance.now() - start < 150) {\n    // slow on purpose, to see the first frame\n  }\n', ...B('D6', 0, 0.3, 0.9));
const saveTt18 = saveAt(tt, mid('D6', 0, 0.96), S('TT_S18'), 's18');
tt.replace('useEffect', 'useLayoutEffect', mid('D8', 0, 0.2), mid('D8', 0, 0.42)); // the import
tt.replace('useEffect', 'useLayoutEffect', mid('D8', 0, 0.44), mid('D8', 0, 0.66)); // the call
const saveTt19 = saveAt(tt, mid('D8', 0, 0.72), S('TT_S19'), 's19');
tt.replace('  const start = performance.now()\n  while (performance.now() - start < 150) {\n    // slow on purpose, to see the first frame\n  }\n', '', mid('D9', 0, 0.04), mid('D9', 0, 0.22));
const saveTt20 = saveAt(tt, mid('D9', 0, 0.3), S('TT_S20'), 's20');
// every file ends as the final step (e09-end = s20-end)
checkStages(board.base, board.list, S('BOARD_S20'), 'board s20');
checkStages(red.base, red.list, S('RED_S20'), 'red s20');
checkStages(ti.base, ti.list, S('TI_S20'), 'ti s20');
checkStages(tl.base, tl.list, S('TL_S20'), 'tl s20');
checkStages(tc.base, tc.list, S('TC_S20'), 'tc s20');
export const E09_SPEED = SPEED;
export const E09_SAVES = [saveRed, saveTi9, saveTi10, saveTl12, saveTc12, saveTc15, saveTc16, saveTt17, saveTc17, saveTt18, saveTt19, saveTt20].length;

// ---------- tabs and the active file
const tabBoardZ1 = at('Z1', 0);
const ACTIVE: [number, FileKey][] = ([
  [0, 'board'], [tabRed, 'red'], [tabBoardA12, 'board'], [tabTi, 'ti'], [tabBoardB8, 'board'], [tabTiB8, 'ti'], [tabBoardB11, 'board'],
  [mid('B13', 0, 0.6), 'ti'], [at('C1', 0), 'board'], [tabTl, 'tl'], [tabTc, 'tc'], [tabBoardC4, 'board'], [tabTcC9, 'tc'],
  [at('C12', 0), 'board'], [mid('C12', 0, 0.55), 'tc'], [at('D1', 0), 'tc'], [tabTt, 'tt'], [tabTcD4, 'tc'], [tabTtD6, 'tt'], [tabBoardZ1, 'board'],
] as [number, FileKey][]).sort((a, b) => a[0] - b[0]);
const activeAt = (f: number) => current(ACTIVE, f, 'board' as FileKey);
/** Open tabs: the files of the current chapter (a tab bar of six would not fit the split editor). */
const TABS: [number, FileKey[]][] = [
  [0, ['board']], [tabRed, ['board', 'red']], [at('B1', 0), ['board']], [tabTi, ['board', 'ti']], [at('C1', 0), ['board']], [tabTl, ['board', 'tl']],
  [tabTc, ['board', 'tl', 'tc']], [at('D1', 0), ['tc']], [tabTt, ['tc', 'tt']], [tabBoardZ1, ['board', 'tc', 'tt']],
];
const FB: Record<FileKey, ReturnType<typeof builder>> = {board, red, ti, tl, tc, tt};
const view = (k: FileKey, f: number) => stagesAt(FB[k].base, FB[k].list, f);
const lineIn = (t: string, needle: string, nth = 0) => {
  let i = -1;
  for (let k = 0; k <= nth; k++) i = t.indexOf(needle, i + 1);
  if (i < 0) throw new Error(`E09: "${needle}" not in the file at that moment`);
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
hl('board', 'A2', 0, '  function remove', "    change({ type: 'deleted', id })");
hl('board', 'A9', 1, '  let timer = 0');
// A14 recap, real voice (caption times): "A ref keeps" at 0.507, "quietly: change current" at 0.645
hl('board', 'A14', 0, '  const timer = useRef(0)', undefined, 0.51, 0.645);
hl('board', 'A14', 0, '    clearTimeout(timer.current)', '    timer.current = setTimeout', 0.645, 0.95);
hl('board', 'B2', 0, '      <input');
hl('ti', 'B8', 2, '  ref, value, onChange, placeholder,');
// B13 recap, real voice: "Read refs" at 0.373, "In React nineteen" at 0.557
hl('board', 'B13', 0, '  const inputRef = useRef', undefined, 0.02, 0.37);
hl('board', 'B13', 0, '    inputRef.current?.focus()', undefined, 0.37, 0.55);
hl('ti', 'B13', 0, '  useImperativeHandle(ref', '  }))', 0.56, 0.97);
hl('tc', 'C3', 2, '    <li ref={(node: HTMLLIElement) => {');
hl('board', 'C6', 2, '  function handleAdd() {', '    cards.current.get(id)?.scrollIntoView()');
hl('board', 'C8', 0, '    flushSync(() => {', "    })\n    setText('')");
hl('tc', 'C10', 1, '    <li ref={(node: HTMLLIElement) => {', undefined, 0.38, 1); // real voice: "Our arrow function" at 0.382
hl('tc', 'C10', 2, '        cards.current.delete(task.id)', undefined, 0, 0.5);
hl('tc', 'C10', 2, '      cards.current.set(task.id, node)', undefined, 0.5, 1);
// C12 recap, real voice: "Flush sync" at 0.34, "A ref callback" at 0.558, "and its cleanup" at 0.72
hl('board', 'C12', 0, '    flushSync(() => {', "    })\n    setText('')", 0.34, 0.54);
hl('tc', 'C12', 0, '    <li ref={(node: HTMLLIElement) => {', '      cards.current.set(task.id, node)', 0.56, 0.72);
hl('tc', 'C12', 0, '      return () => {', '        cards.current.delete(task.id)', 0.72, 0.97);
hl('tt', 'D9', 1, '  useLayoutEffect(() => {');
// D10 recap, real voice: "A layout effect" at 0.385
hl('tt', 'D10', 0, '  useLayoutEffect(() => {', '  }, [anchor])', 0.39, 0.97);
const codeFocus = (k: FileKey, f: number) => {
  let v: [number, number] | undefined;
  for (const s of CODE_FOCUS) if (s.k === k && f >= s.from && f < s.to) v = s.v;
  return v;
};

// ---------- scrolling per file: keep the line being typed (or the focused line) in view; split shows ~17 rows
const ROWS = 17;
const scrollFor = (k: FileKey, force: [number, number][] = []) => {
  const events: [number, number][] = [];
  for (const s of FB[k].list) {
    const f = (s.selectFrom ?? s.typeFrom) - 8;
    const t = view(k, Math.max(0, s.selectFrom ?? s.typeFrom)).text;
    events.push([f, t.slice(0, s.at).split('\n').length]);
  }
  for (const c of CODE_FOCUS) if (c.k === k) events.push([c.from - 6, Math.round((c.v[0] + c.v[1]) / 2)]);
  events.sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [[0, 0]];
  let top = 0;
  const forced = [...force].sort((a, b) => a[0] - b[0]);
  for (const [f, line] of events) {
    while (forced.length && forced[0][0] <= f) {
      const [ff, tp] = forced.shift()!;
      top = tp;
      out.push([ff, top]);
    }
    if (line < top + 2 || line > top + ROWS - 3) {
      top = Math.max(0, line - 7);
      out.push([f, top]);
    }
  }
  for (const [ff, tp] of forced) out.push([ff, tp]);
  return out.sort((a, b) => a[0] - b[0]);
};
const LB = (f: number, needle: string) => lineIn(view('board', f).text, needle);
const SCROLL: Record<FileKey, [number, number][]> = {
  board: scrollFor('board', [
    // B6: the editor is short while the terminal panel is open: the log line at the top
    [at('B6', 0) + 4, LB(at('B6', 0), "  console.log('input ref:'") - 2],
    [mid('B7', 0, 0.2), Math.max(0, LB(mid('B7', 0, 0.2), '  const inputRef') - 7)],
    [at('Z1', 0), Math.max(0, LB(at('Z1', 0), '  function handleAdd') - 2)],
  ]),
  red: scrollFor('red'),
  ti: scrollFor('ti'),
  tl: scrollFor('tl'),
  tc: scrollFor('tc'),
  tt: scrollFor('tt'),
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
  red: {path: 'src/tasksReducer.ts', name: 'tasksReducer.ts'},
  ti: {path: 'src/TextInput.tsx', name: 'TextInput.tsx'},
  tl: {path: 'src/TaskList.tsx', name: 'TaskList.tsx'},
  tc: {path: 'src/TaskCard.tsx', name: 'TaskCard.tsx'},
  tt: {path: 'src/Tooltip.tsx', name: 'Tooltip.tsx'},
};

// =====================================================================================================================
// Layout: split, and the editor's terminal panel for `npm run lint` (A9L, B6)
// =====================================================================================================================
const termOpen1 = mid('A9L', 0, 0.35);
const termClose1 = mid('A9L', 2, 0.78);
const termOpen2 = mid('B6', 0, 0.55);
const termClose2 = mid('B7', 0, 0.08);
const MODES: [number, Mode][] = [[0, 'split'], [termOpen1, 'editor+term'], [termClose1, 'split'], [termOpen2, 'editor+term'], [termClose2, 'split']];
const PROMPT = '~/projects/tasklane $ ';
const outLines = (t: string) => t.split('\n').map((l) => (/^\s*! /.test(l) ? {t: l, c: '#E5C07B'} : /^\s*help:/.test(l) ? {t: l, c: '#56B6C2'} : l));
const lint1 = mid('A9L', 0, 0.86);
const lint2 = mid('B6', 0, 0.93);
const lint3 = mid('B6', 2, 0.6);
const PANEL: TermStep[] = [
  {kind: 'cmd', prompt: PROMPT, text: 'npm run lint', show: termOpen1 + 8, typeFrom: mid('A9L', 0, 0.68), typeTo: mid('A9L', 0, 0.82), enter: lint1},
  {kind: 'out', lines: outLines(LINT_TIMER), from: lint1 + 8},
  {kind: 'cmd', prompt: PROMPT, text: 'npm run lint', show: lint1 + 9, typeFrom: mid('B6', 0, 0.78), typeTo: mid('B6', 0, 0.9), enter: lint2},
  {kind: 'out', lines: outLines(LINT), from: lint2 + 8},
  {kind: 'cmd', prompt: PROMPT, text: 'npm run lint', show: lint2 + 9, typeFrom: mid('B6', 2, 0.4), typeTo: mid('B6', 2, 0.55), enter: lint3},
  {kind: 'out', lines: outLines(LINT_CLEAN), from: lint3 + 8},
];
const PANEL_FOCUS: Span<string | string[]>[] = [
  {from: at('A9L', 1), to: mid('A9L', 1, 0.6), v: 'react(immutability)'},
  {from: mid('A9L', 1, 0.6), to: at('A9L', 2), v: ['46 |   let timer = 0', '90 |     timer = setTimeout']},
  {from: at('B6', 1), to: mid('B6', 1, 0.55), v: 'react(refs)'},
  {from: mid('B6', 1, 0.55), to: at('B6', 2), v: "49 |   console.log('input ref:', inputRef.current)"},
  {from: lint3 + 14, to: termClose2, v: 'Found 0 warnings'},
];
/** Long output: keep the warning's first line at the top while it is discussed. */
const panelAnchor = (f: number) => (f < termClose1 ? 'react(immutability)' : f < lint3 ? 'react(refs)' : undefined);

// =====================================================================================================================
// Browser: real screenshots (content column), the console docked under the page from A8
// =====================================================================================================================
const BR_SPLIT = rectOf('split', 'browser');
const vhOf = (shot: string) => VHOF[shot] ?? 410;
const viewOf = (shot: string): Rect => ({x: 350, y: 0, w: 580, h: vhOf(shot)});
const CONSOLE_H = 320;
const CONSOLE_TALL = 720; // C10: fourteen ref rows (seven cleanups, then seven callbacks)
const SHOT = (n: string) => `lessons/E09/${n}.png`;
const consoleOpen = mid('A8', 1, 0.12);
const panelH = (f: number) => CONSOLE_H + (CONSOLE_TALL - CONSOLE_H) * glide([[0, 0], [at('C10', 0) - 2, 1], [at('C11', 0) + 10, 0]], f, 14);
const consoleH = (f: number) => (f < consoleOpen ? 0 : panelH(f) * (1 - Math.pow(1 - prog(f, consoleOpen, consoleOpen + 12), 3)));
const filterFrom = mid('A8', 1, 0.62);
const filter2From = mid('B4', 0, 0.8);
const filterText = (f: number) =>
  f < filterFrom ? '' : f < filter2From ? 'timer'.slice(0, Math.min(5, Math.floor((f - filterFrom) / 3) + 1)) : f < filter2From + 6 ? '' : 'ref'.slice(0, Math.min(3, Math.floor((f - filter2From - 6) / 3) + 1));

const SHOTS: [number, string][] = [[0, 'e9-s0-start']];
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
const DEL2 = 60; // the capture clicked the second Delete 2.0 s after the first (capture.mjs twoDeletes)
// chapter 1
shotAt(saveS1 + 14, 'e9-s1-saved');
const delA4 = clickThen(mid('A4', 0, 0.5), 'e9-s1-deleted');
shotAt(mid('A4', 1, 0.5), 'e9-s1-still');
shotAt(saveS2 + 14, 'e9-s2-saved');
const reloadA6 = reloadAt(mid('A6', 0, 0.55), 'e9-s2-reload');
// real voice: the 2nd delete lands just before b1 ("The second notice is up"), so the vanish (+3 s) comes just before b2 ("Gone…")
const delA7 = clickThen(at('A7', 1) - after('e9-s2-del2') - 5, 'e9-s2-del1', 'e9-s2-del2', 'e9-s2-del2-later', 'e9-s2-5s');
shotAt(consoleOpen, 'e9-s2-console');
shotAt(saveS3 + 14, 'e9-s3-saved');
const reloadA8 = reloadAt(mid('A8', 2, 0.07), 'e9-s3-reload'); // real voice: earlier, so both rows are up when A9 says "Zero, both times"
const delA8 = clickThen(reloadA8 + after('e9-s3-reload') + 3, 'e9-s3-del1', 'e9-s3-del2', 'e9-s3-del2-later', 'e9-s3-5s');
shotAt(saveS4 + 14, 'e9-s4-saved');
const reloadA11 = reloadAt(mid('A11', 0, 0.14), 'e9-s4-reload');
const delA11 = clickThen(reloadA11 + after('e9-s4-reload') + 18, // real voice: +10 so the vanish lands at b2 ("And there it goes")
  'e9-s4-del1', 'e9-s4-del2', 'e9-s4-del2-later', 'e9-s4-5s', 'e9-s4-gone');
shotAt(saveS5 + 14, 'e9-s5-saved');
const reloadA13 = reloadAt(mid('A13', 0, 0.1), 'e9-s5-reload');
const delA13 = clickThen(reloadA13 + after('e9-s5-reload') + 8, 'e9-s5-deleted', 'e9-s5-undone');
const undoA13 = delA13 + after('e9-s5-undone') - 10;
// chapter 2 (the typed text appears at once: the capture typed it with one insertText; see NOTES.md)
const boxB1 = clickThen(at('B1', 1) + 6, 'e9-s5-typed', 'e9-s5-added');
const addB1 = boxB1 + after('e9-s5-added') - 12;
shotAt(saveS6 + 14, 'e9-s6-saved');
const boxB3 = clickThen(mid('B3', 1, 0.35), 'e9-s6-typed', 'e9-s6-added');
const addB3 = boxB3 + after('e9-s6-added') - 12;
shotAt(saveS7 + 14, 'e9-s7-saved');
const clearB4 = mid('B4', 1, 0.2);
CLEARS.push(clearB4);
const reloadB5 = reloadAt(at('B5', 0) + 3, 'e9-s7-reload-early', 'e9-s7-reload');
shotAt(saveS8 + 14, 'e9-s8-saved');
shotAt(saveS9 + 14, 'e9-s9-saved');
const boxB9 = clickThen(mid('B9', 0, 0.55), 'e9-s9-typed', 'e9-s9-added');
const addB9 = boxB9 + after('e9-s9-added') - 12;
shotAt(saveS10 + 14, 'e9-s10-saved');
const clearB11 = mid('B11', 1, 0.14); // review r1 M1/S2: the console is cleared before the handle log
CLEARS.push(clearB11);
const boxB11 = clickThen(mid('B11', 1, 0.36), 'e9-s10-typed');
const addB12 = shotAt(at('B12', 0) + 3, 'e9-s10-added') - 1;
shotAt(saveS11 + 14, 'e9-s11-saved');
// chapter 3
shotAt(saveTc12 + 14, 'e9-s12-saved');
const clearC4 = mid('C4', 2, 0.6);
CLEARS.push(clearC4);
const boxC5 = clickThen(at('C5', 0) + 4, 'e9-s12-typed');
const addC6 = shotAt(at('C6', 0) + 12, 'e9-s12-added') - 10;
shotAt(saveS13 + 14, 'e9-s13-saved');
const boxC7 = clickThen(mid('C7', 1, 0.35), 'e9-s13-typed', 'e9-s13-added');
const addC7 = boxC7 + after('e9-s13-added') - 16;
shotAt(saveS14 + 14, 'e9-s14-saved');
const scrollC8 = shotAt(mid('C8', 1, 0.8), 'e9-s14-top');
shotAt(saveTc15 + 14, 'e9-s15-saved');
const clearC9 = mid('C9', 1, 0.14);
CLEARS.push(clearC9);
const boxC9 = mid('C9', 1, 0.3);
const typeC10 = shotAt(at('C10', 0) + 8, 'e9-s15-typed') - 2;
/** The save's messages (the old callbacks' cleanups, logged by the HMR swap) arrive at the save; the shot (letter deleted) later. */
const MSG_AT: Record<string, number> = {'e9-s16-end': saveTc16 + 14};
const clearC11 = mid('C11', 0, 0.7);
CLEARS.push(clearC11);
const backC11 = shotAt(mid('C11', 0, 0.93), 'e9-s16-end') - 2;
// chapter 4
shotAt(saveTc17 + 14, 'e9-s17-saved');
const hoverTopD4 = shotAt(mid('D4', 3, 0.55) + 6, 'e9-s17-hover-top') - 6;
const scrollD5 = shotAt(mid('D5', 0, 0.22), 'e9-s17-scrolled');
const hoverLowD5 = shotAt(mid('D5', 0, 0.5) + 6, 'e9-s17-hover-low') - 6;
const awayD5 = shotAt(mid('D5', 1, 0.3), 'e9-s17-scrolled');
shotAt(saveTt18 + 14, 'e9-s18-saved');
/** The paint frames (e9-browser.json "e9-s18-cast" / "e9-s19-cast"): the ms after the hover at which Chrome painted each one. */
const CASTS: Record<string, [string, number][]> = {
  s18: [['e9-s18-cast-f03', 315], ['e9-s18-cast-f04', 615], ['e9-s18-cast-f05', 619], ['e9-s18-cast-f06', 1119], ['e9-s18-cast-f07', 1619]],
  s19: [['e9-s19-cast-f03', 618], /* f04 (619 ms) lands on the same video frame as f03 */ ['e9-s19-cast-f05', 867], ['e9-s19-cast-f06', 1366]],
};
const hoverD7 = at('D7', 0) + 4;
// D7 b1: the same frames again, 8× slower: before (f02), the wrong spot (f03, 300 ms → 2.4 s), then above (f04)
const SLOW = 8;
const replayD7 = Math.max(at('D7', 1) + 4, hoverD7 + MS(700));
for (const [n, ms] of CASTS.s18) if (hoverD7 + MS(ms) < replayD7 - 1) shotAt(hoverD7 + MS(ms), n); // real time, until the replay
shotAt(replayD7, 'e9-s18-cast-f02');
const wrongD7 = shotAt(replayD7 + 20, 'e9-s18-cast-f03');
const rightD7 = shotAt(wrongD7 + MS((615 - 315) * SLOW), 'e9-s18-cast-f04');
shotAt(at('D7', 2), 'e9-s18-hover');
const awayD8 = shotAt(saveTt19 + 14, 'e9-s19-saved');
const hoverD8 = mid('D8', 0, 0.9);
for (const [n, ms] of CASTS.s19) shotAt(hoverD8 + MS(ms), n);
shotAt(hoverD8 + MS(1700), 'e9-s19-hover');
shotAt(saveTt20 + 14, 'e9-s20-saved');
const hoverD9 = shotAt(mid('D9', 0, 0.62) + 3, 'e9-s20-hover') - 3;
const awayD9 = shotAt(mid('D9', 1, 0.1), 'e9-s20-end');
SHOTS.sort((a, b) => a[0] - b[0]);
{
  const dup = SHOTS.filter(([t, n], i) => i > 0 && t === SHOTS[i - 1][0] && n !== SHOTS[i - 1][1]);
  if (dup.length) throw new Error(`E09: two shots at one frame: ${JSON.stringify(dup)}`);
}

const shotState = (f: number) => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (f >= SHOTS[k][0]) i = k;
  const [t, name] = SHOTS[i];
  const prev = i > 0 ? SHOTS[i - 1][1] : name;
  return {name, shot: SHOT(name), swapAt: i > 0 ? t : undefined, prevShot: i > 0 ? SHOT(prev) : null, prevName: prev};
};
const isCast = (name: string) => name.includes('-cast-');
const reloading = (f: number) => RELOADS.some((r) => f >= r && f < r + 4);

// ---------- the console: REAL captured messages, grouped like Chrome, then filtered as the voice says
const consoleRowsAt = (f: number): ConsoleRow[] => {
  let start = 0;
  for (const c of CLEARS) if (c <= f && c >= start) start = c;
  for (const r of RELOADS) if (r <= f && r >= start) start = r;
  const msgs: Cap[] = [];
  const seen = new Set<string>();
  for (const [t, name] of SHOTS) {
    const tm = MSG_AT[name] ?? t;
    if (tm > f || tm < start || tm <= 0 || seen.has(name)) continue; // a shot shown twice adds its messages once
    seen.add(name);
    msgs.push(...(CONSOLE[name] ?? []));
  }
  const rows = groupConsole(msgs);
  const q = filterText(f);
  return q ? rows.filter((r) => r.text.includes(q)) : rows;
};
const visibleRows = (rows: ConsoleRow[], h: number) => {
  const n = Math.floor((h - CONSOLE_TABS_H - CONSOLE_BAR_H - 6) / CONSOLE_ROW_H);
  const shift = Math.max(0, rows.length - n);
  return {rows: rows.slice(shift), shift};
};
/** Console focus: rows whose text equals `text` (or starts with `prefix`), among the rows at that frame. */
type CFocus = {from: number; to: number; text?: string; prefix?: string};
const ID_ROW = (CONSOLE['e9-s4-del2'] ?? []).find((m) => m.text.startsWith('clear timer'))?.text ?? 'clear timer';
const CONSOLE_FOCUS: CFocus[] = [
  {from: at('A9', 0), to: at('A9', 1), text: 'clear timer 0'},
  {from: Math.max(at('A11', 1), delA11 + after('e9-s4-del2')), to: delA11 + after('e9-s4-gone'), text: ID_ROW}, // from the moment the row appears (review r1) until the vanish (G8 M3)
  {from: at('B5', 1), to: mid('B5', 1, 0.55), text: 'input ref: null'},
  {from: mid('B5', 1, 0.55), to: at('B5', 2), text: 'input ref: <input>'},
  {from: at('B12', 1), to: mid('B12', 1, 0.45), text: 'input ref: {focus: ƒ}'},
  {from: at('C6', 1), to: mid('C6', 1, 0.4), text: 'card ref: undefined'},
  {from: at('C7', 2), to: mid('C7', 2, 0.45), text: 'card ref: <li>'},
  {from: at('C10', 1), to: mid('C10', 1, 0.15), prefix: 'ref cleanup'}, // real voice: "and then every card…" at 0.145 (G8 S2), sentence 2 at 0.382
  {from: mid('C10', 1, 0.15), to: mid('C10', 1, 0.38), prefix: 'ref set'},
];
const consoleFocus = (f: number, all: ConsoleRow[]): [number, number] | undefined => {
  const s = CONSOLE_FOCUS.find((x) => f >= x.from && f < x.to);
  if (!s) return undefined;
  const idx = all.map((r, i) => ((s.text !== undefined ? r.text === s.text : r.text.startsWith(s.prefix ?? '\u0000')) ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return undefined;
  return [Math.min(...idx), Math.max(...idx)];
};
export const E09_CONSOLE_CHECK = () => CONSOLE_FOCUS.map((s) => [s.text ?? s.prefix, consoleFocus(s.from + 1, consoleRowsAt(s.from + 1))] as const);

// ---------- browser focus boxes: element rects of the screenshot on screen (e9-browser.json)
const R = (shot: string) => RECTS[shot] ?? {};
const none: Rect = {x: 0, y: 0, w: 0, h: 0};
const VIEW_X = 350, VIEW_W = 580;
const clampX = (r: Rect): Rect => {
  const x0 = Math.max(r.x, VIEW_X + 4);
  const x1 = Math.min(r.x + r.w, VIEW_X + VIEW_W - 4);
  return {x: x0, y: r.y, w: Math.max(0, x1 - x0), h: r.h};
};
type TR = Rect & {text: string};
const btnR = (shot: string, label: string, nth = 0): Rect => ((R(shot).buttons ?? []) as TR[]).filter((b) => b.text.trim().startsWith(label))[nth] ?? none;
const pR = (shot: string, start: string): Rect => ((R(shot).ps ?? []) as TR[]).find((p) => p.text.startsWith(start)) ?? none;
const boxR = (shot: string): Rect => (((R(shot).inputs ?? []) as (Rect & {type: string; ph: string})[]).find((i) => i.type === 'text' && (i.ph === '' || i.ph === 'New task')) ?? none);
const tipR = (shot: string): Rect => ((R(shot).tips ?? []) as Rect[])[0] ?? none;
const spanR = (shot: string, text: string): Rect => ((R(shot).spans ?? []) as TR[]).find((s) => s.text === text) ?? none;
/** The To do list: from the column heading to its last card (cards span the page width: clamped to the crop). */
const listR = (shot: string, maxY = vhOf(shot) - 6): Rect => {
  const cs = (R(shot).cards ?? []) as TR[];
  const hs = (R(shot).h2 ?? []) as TR[];
  const todo = hs.find((h) => h.text === 'To do');
  const doing = hs.find((h) => h.text === 'Doing');
  if (!cs.length || !todo) return none;
  const y0 = todo.y;
  const y1 = Math.min(doing ? doing.y - 4 : 1e9, maxY, Math.max(...cs.map((c) => c.y + c.h)));
  return {x: VIEW_X + 8, y: y0, w: VIEW_W - 16, h: y1 - y0};
};
const lastCardR = (shot: string): Rect => {
  const cs = (R(shot).cards ?? []) as TR[];
  const c = cs.filter((x) => /Write the docs/.test(x.text))[0];
  return c ? {x: VIEW_X + 8, y: c.y, w: VIEW_W - 16, h: c.h} : none;
};
// D7: the wrong frame has no element rects (it is a paint frame): the tooltip's first spot is computed from the real rects:
// left = the anchor's left, top = the anchor's bottom (useState(anchor.bottom)), the tooltip's own size from e9-s17-hover-low
const LOW = spanR('e9-s17-scrolled', 'Send the invite');
const TIP = tipR('e9-s17-hover-low');
const WRONG: Rect = {x: LOW.x, y: LOW.y + LOW.h, w: TIP.w, h: Math.max(4, vhOf('e9-s17-scrolled') - 3 - (LOW.y + LOW.h))};
const BROWSER_FOCUS: Span<Rect>[] = [
  {from: at('A4', 1), to: at('A5', 0), v: clampX(pR('e9-s1-deleted', 'Deleted'))},
  {from: Math.max(at('A7', 1), delA7 + after('e9-s2-del2') + 4), to: delA7 + after('e9-s2-5s'), v: clampX(pR('e9-s2-del2', 'Deleted'))},
  {from: Math.max(at('A7', 2), delA7 + after('e9-s2-5s') + 4), to: at('A8', 0), v: clampX(pR('e9-s2-5s', 'Showing'))},
  {from: delA11 + after('e9-s4-gone') + 4, to: at('A12', 0), v: clampX(pR('e9-s4-gone', 'Showing'))}, // G8 M3: as A7 b2 (the notice is gone before b2)
  {from: at('A13', 1), to: at('A14', 0), v: listR('e9-s5-undone')},
  {from: at('B1', 2), to: at('B2', 0), v: boxR('e9-s5-added')},
  {from: at('B3', 2), to: at('B4', 0), v: boxR('e9-s6-added')},
  {from: at('B9', 1), to: at('B10', 0), v: boxR('e9-s9-added')},
  {from: mid('B12', 1, 0.45), to: at('B12', 2), v: boxR('e9-s10-added')},
  {from: at('C1', 1), to: at('C2', 0), v: listR('e9-s11-saved')},
  {from: mid('C6', 1, 0.4), to: at('C6', 2), v: listR('e9-s12-added')},
  {from: mid('C7', 2, 0.45), to: at('C8', 0), v: lastCardR('e9-s13-added')},
  {from: hoverLowD5 + 10, to: at('D5', 1), v: clampX(TIP)},
  {from: wrongD7 + 4, to: rightD7, v: clampX(WRONG)},
  {from: at('D8', 1), to: at('D9', 0), v: clampX(tipR('e9-s19-hover'))},
];

// =====================================================================================================================
// The mouse pointer
// =====================================================================================================================
const inBrowser = (f: number, x: number, y: number) => {
  const p = shotToWindow(BR_SPLIT.w, BR_SPLIT.h, viewOf(shotState(f).name), x, y, f < consoleOpen ? 0 : CONSOLE_H, true);
  return {x: BR_SPLIT.x + p.x, y: BR_SPLIT.y + p.y};
};
const centre = (f: number, r: Rect) => inBrowser(f, r.x + r.w / 2, r.y + r.h / 2);
const REST = {x: 1868, y: 150};
const clearBtnAt = (h: number) => ({x: BR_SPLIT.x + 30, y: BR_SPLIT.y + BR_SPLIT.h - h + CONSOLE_TABS_H + CONSOLE_BAR_H / 2});
const clearBtn = clearBtnAt(CONSOLE_H);
const go = (atF: number, to: {x: number; y: number}, arrive: number, click = false): PointerMove => ({at: atF, x: to.x + 4, y: to.y + 6, dur: Math.max(4, arrive - atF), click});
const rest = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 30});
const hide = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 1, hide: true});
const show = (f: number, x = 1700, y = 700): PointerMove => ({at: f, x, y, dur: 1});
const ADDRESS = {x: BR_SPLIT.x + 300, y: BR_SPLIT.y + 82};
const DEL1 = (shot: string) => btnR(shot, 'Delete', 0);
const P = (f: number, r: Rect) => centre(f, r);
const POINTER: PointerMove[] = [
  {at: 6, x: 1700, y: 930, dur: 1},
  {at: at('A1', 0) + 12, x: 1500, y: 520, dur: 120},
  {at: at('A1', 1) + 6, x: REST.x, y: REST.y, dur: 90},
  hide(at('A2', 0)),
  show(at('A4', 0)),
  go(at('A4', 0) + 1, P(delA4 - 1, DEL1('e9-s1-saved')), delA4, true),
  rest(delA4 + 14),
  hide(at('A5', 0)),
  show(at('A6', 0)),
  go(mid('A6', 0, 0.3), ADDRESS, reloadA6),
  go(reloadA6 + after('e9-s2-reload') + 4, P(delA7 - 1, DEL1('e9-s2-reload')), at('A6', 1) + 30),
  go(delA7 - 6, P(delA7 - 1, DEL1('e9-s2-reload')), delA7, true),
  go(delA7 + 20, P(delA7 + DEL2 - 1, DEL1('e9-s2-del1')), delA7 + DEL2, true),
  rest(delA7 + DEL2 + 14),
  hide(at('A8', 0)),
  show(at('A8', 1)),
  go(at('A8', 1) + 1, {x: BR_SPLIT.x + 520, y: BR_SPLIT.y + BR_SPLIT.h - CONSOLE_H + 70}, filterFrom - 2),
  go(at('A8', 2), ADDRESS, reloadA8),
  go(reloadA8 + 6, P(delA8 - 1, DEL1('e9-s3-reload')), delA8, true),
  go(delA8 + 20, P(delA8 + DEL2 - 1, DEL1('e9-s3-del1')), delA8 + DEL2, true),
  rest(delA8 + DEL2 + 14),
  hide(at('A9', 1)),
  show(at('A11', 0)),
  go(at('A11', 0) + 1, ADDRESS, reloadA11),
  go(reloadA11 + 6, P(delA11 - 1, DEL1('e9-s4-reload')), delA11, true),
  go(delA11 + 20, P(delA11 + DEL2 - 1, DEL1('e9-s4-del1')), delA11 + DEL2, true),
  rest(delA11 + DEL2 + 14),
  hide(at('A12', 0)),
  show(at('A13', 0)),
  go(at('A13', 0) + 1, ADDRESS, reloadA13),
  go(reloadA13 + 6, P(delA13 - 1, DEL1('e9-s5-reload')), delA13, true),
  go(delA13 + 8, P(undoA13 - 1, btnR('e9-s5-deleted', 'Undo')), undoA13, true),
  rest(undoA13 + 14),
  hide(at('A14', 0)),
  show(at('B1', 1)),
  go(at('B1', 1) + 1, P(boxB1 - 1, boxR('e9-s5-undone')), boxB1, true),
  go(boxB1 + 4, P(addB1 - 1, btnR('e9-s5-typed', 'Add')), addB1, true),
  rest(addB1 + 20),
  hide(at('B2', 0)),
  show(at('B3', 1)),
  go(at('B3', 1) + 1, P(boxB3 - 1, boxR('e9-s6-saved')), boxB3, true),
  go(boxB3 + 4, P(addB3 - 1, btnR('e9-s6-typed', 'Add')), addB3, true),
  rest(addB3 + 20),
  hide(at('B4', 0)),
  show(at('B4', 1)),
  go(at('B4', 1) + 1, clearBtn, clearB4, true),
  go(clearB4 + 8, ADDRESS, clearB4 + 40),
  rest(reloadB5 + 16),
  hide(at('B5', 2)),
  show(at('B9', 0)),
  go(at('B9', 0) + 1, P(boxB9 - 1, boxR('e9-s9-saved')), boxB9, true),
  go(boxB9 + 4, P(addB9 - 1, btnR('e9-s9-typed', 'Add')), addB9, true),
  rest(addB9 + 20),
  hide(at('B10', 0)),
  show(at('B11', 1)),
  go(at('B11', 1) + 1, clearBtn, clearB11, true),
  go(clearB11 + 6, P(boxB11 - 1, boxR('e9-s10-saved')), boxB11, true),
  go(boxB11 + 20, P(addB12 - 1, btnR('e9-s10-typed', 'Add')), boxB11 + 40),
  go(addB12 - 4, P(addB12 - 1, btnR('e9-s10-typed', 'Add')), addB12, true),
  rest(addB12 + 20),
  hide(at('B13', 0)),
  show(at('C4', 2)),
  go(at('C4', 2) + 1, clearBtn, clearC4, true),
  go(at('C5', 0) - 20, P(boxC5 - 1, boxR('e9-s12-saved')), boxC5, true),
  go(boxC5 + 20, P(addC6 - 1, btnR('e9-s12-typed', 'Add')), boxC5 + 50),
  go(addC6 - 4, P(addC6 - 1, btnR('e9-s12-typed', 'Add')), addC6, true),
  rest(addC6 + 20),
  hide(at('C6', 2)),
  show(at('C7', 1)),
  go(at('C7', 1) + 1, P(boxC7 - 1, boxR('e9-s13-saved')), boxC7, true),
  go(boxC7 + 4, P(addC7 - 1, btnR('e9-s13-typed', 'Add')), addC7, true),
  rest(addC7 + 20),
  hide(at('C8', 0)),
  show(at('C8', 1)),
  go(mid('C8', 1, 0.6), {x: BR_SPLIT.x + 600, y: BR_SPLIT.y + 300}, scrollC8),
  rest(scrollC8 + 20),
  hide(at('C9', 0)),
  show(at('C9', 1)),
  go(at('C9', 1) + 1, clearBtn, clearC9, true),
  go(clearC9 + 6, P(boxC9 - 1, boxR('e9-s15-saved')), boxC9, true),
  go(boxC9 + 10, {...P(boxC9, boxR('e9-s15-saved')), y: P(boxC9, boxR('e9-s15-saved')).y + 40}, boxC9 + 30),
  hide(typeC10 + 30),
  show(mid('C11', 0, 0.55)),
  go(mid('C11', 0, 0.55) + 1, clearBtn, clearC11, true),
  go(clearC11 + 6, P(backC11 - 1, boxR('e9-s15-typed')), backC11, true),
  rest(backC11 + 20),
  hide(at('C12', 0)),
  show(at('D4', 3)),
  go(at('D4', 3) + 1, P(hoverTopD4, spanR('e9-s17-saved', 'Write the plan')), hoverTopD4),
  go(at('D5', 0), {x: BR_SPLIT.x + 700, y: BR_SPLIT.y + 400}, scrollD5 - 4),
  go(scrollD5 + 6, P(hoverLowD5, LOW), hoverLowD5),
  go(awayD5 - 4, {x: BR_SPLIT.x + 735, y: P(awayD5, LOW).y}, awayD5),
  go(at('D7', 0) - 8, P(hoverD7, LOW), hoverD7),
  go(at('D7', 2) - 6, {x: BR_SPLIT.x + 735, y: P(hoverD7, LOW).y}, at('D7', 2)),
  hide(at('D7D', 0)),
  show(at('D8', 0), BR_SPLIT.x + 735, P(awayD8, LOW).y),
  go(hoverD8 - 12, P(hoverD8, LOW), hoverD8),
  go(saveTt20 - 10, {x: BR_SPLIT.x + 735, y: P(hoverD8, LOW).y}, saveTt20),
  go(hoverD9 - 12, P(hoverD9, LOW), hoverD9),
  go(awayD9 - 6, {x: BR_SPLIT.x + 735, y: P(hoverD9, LOW).y}, awayD9),
  rest(awayD9 + 10),
  hide(at('D10', 0)),
];

// =====================================================================================================================
// The one label (checkpoint names are in the description, never on screen: FORMAT-CODEALONG §4)
// =====================================================================================================================
const LABELS: Span<string>[] = [
  {from: at('A1', 0), to: at('A1', 1), v: 'Chapter 1 · Refs remember without rendering'},
  {from: mid('A6', 0, 0.35), to: at('A6', 1), v: '⌘ R   /   Ctrl + R'},
  {from: at('A8', 1), to: filterFrom, v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: termOpen1, to: at('A9L', 1), v: 'Ctrl + `   (backtick)'},
  {from: at('B1', 0), to: at('B1', 1), v: 'Chapter 2 · Refs to DOM nodes, and ref as a prop'},
  {from: termOpen2, to: at('B6', 1), v: 'Ctrl + `   (backtick)'},
  {from: at('C1', 0), to: at('C1', 1), v: 'Chapter 3 · flushSync and ref callbacks'},
  {from: at('D1', 0), to: at('D1', 1), v: 'Chapter 4 · Measure before paint with useLayoutEffect'},
  {from: replayD7, to: rightD7 + 20, v: `Replay · ${SLOW}× slower`},
  // review r1 S1: real numbers. The notice's timer starts at a click; the capture clicked the second Delete 2.0 s after the first.
  // s2: the timer set at the FIRST click (5 s) hides the second notice 5.0 − 2.0 = 3 s after the second delete (gone between the
  // +4750 and +5444 ms shots). s4: the timer is set at the second click, so the notice goes 5 s after it (gone between +5431, +7426).
  {from: delA7 + after('e9-s2-5s'), to: delA7 + after('e9-s2-5s') + 60, v: 'since 2nd delete: 3 s'},
  {from: delA11 + after('e9-s4-gone'), to: delA11 + after('e9-s4-gone') + 60, v: 'since 2nd delete: 5 s'},
];
// ---------- predict prompts: "Pause the video and think about it." + a 1.5 s hold, with ONE label from that sentence until the
// answer beat (the next scene's first beat), counted back from the answer beat's start (as E07). The list = script.json "pauses".
const PAUSE_LABEL = '⏸  Pause and think';
const PROMPT_TO_ANSWER_S = 2.75;
const PROMPT_LEAD_S = 0.5;
const PAUSE_HOLD_S = 1.5;
const PAUSE_AT: [string, number, string][] = [['A6', 1, 'A7'], ['B4', 1, 'B5'], ['C5', 1, 'C6'], ['C9', 1, 'C10'], ['D6', 1, 'D7']]; // review r1 M1: B11 is a plain check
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

// ---------- full-screen diagrams: parts appear on the scene's beats; solid background; fade out only after the speech
const TAIL = 18;
const DIAGRAMS: {id: string; C: React.FC<{f: number; beats: number[]; opacity: number}>}[] = [
  {id: 'A9D', C: SnapshotDiagram},
  {id: 'B5D', C: RefFillDiagram},
  {id: 'C6D', C: FlushDiagram},
  {id: 'D7D', C: PaintDiagram},
];
const Diagram: React.FC = () => {
  const f = useCurrentFrame();
  for (const d of DIAGRAMS) {
    const s = scene(d.id);
    const endF = s.from + s.dur;
    if (f < s.from || f >= endF) continue;
    const out = endF - TAIL + 4;
    const o = Math.min(fade(f, s.from, 12), 1 - fade(f, out, endF - out));
    return <d.C f={f} beats={(s.sents ?? [0]).map((_, k) => at(d.id, k))} opacity={o} />;
  }
  return null;
};

// ---------- the opening title card: S1, one point per beat; it fades into the split at the scene end
const Opening: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= end('S1')) return null;
  return (
    <TitleCard
      episode="React series · Episode 9"
      title="Refs and the DOM"
      points={['Keep a value without causing a render', 'Point a ref at an element, through a component', 'Update the page now, and measure before paint']}
      at={[at('S1', 0), at('S1', 1), at('S1', 2), at('S1', 3)]}
      out={end('S1') - 12}
    />
  );
};

export const E09: React.FC = () => {
  const f = useCurrentFrame();
  const Lt = layoutAt(MODES, f);
  const lab = labelAt(f);
  const k = activeAt(f);
  const v = view(k, f);
  const bs = shotState(f);
  const cH = consoleH(f);
  const all = consoleRowsAt(f);
  const pH = panelH(f);
  const {rows, shift} = visibleRows(all, pH);
  const cf = consoleFocus(f, all);
  const blank = reloading(f);
  const open = current(TABS, f, ['board'] as FileKey[]);
  const tabs = open.map((kk) => ({...FILE[kk], dirty: dirtyAt(kk, f)}));
  return (
    <Desk>
      {!timing.provisional && <Audio src={staticFile('lessons/E09/voice.wav')} />}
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
            focus={Lt.mode === 'editor+term' ? undefined : codeFocus(k, f)}
            cursor={caretOn(k, f) ? v.cursor : null}
            selection={v.selection}
            typing={!!v.typing}
            breadcrumb={`src  ›  ${FILE[k].name}`}
            wrap
            panel={Lt.panel}
            panelSteps={PANEL}
            panelFocus={active(PANEL_FOCUS, f)}
            panelLineHeight={32}
            panelAnchor={panelAnchor(f)}
          />
        )}
      </Place>
      <Place s={Lt.browser}>
        {(w, h) => (
          <BrowserWindow
            w={w}
            h={h}
            f={f}
            tabTitle="Tasklane"
            url="localhost:5173"
            shot={blank ? null : bs.shot}
            prevShot={blank ? null : bs.prevShot}
            swapAt={isCast(bs.name) || isCast(bs.prevName) ? undefined : bs.swapAt /* real paint frames cut, never cross-fade */}
            shotSize={{w: 1280, h: vhOf(bs.name)}}
            prevShotSize={{w: 1280, h: vhOf(bs.prevName)}}
            view={viewOf(bs.name)}
            prevView={viewOf(bs.prevName)}
            top
            focus={active(BROWSER_FOCUS, f) ?? null}
            focusMargin={4}
            consoleH={cH}
            consolePanel={
              <ConsolePanel
                w={w}
                h={pH}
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

/** Module check (not used by the composition): when key captured moments land, against the beats that talk about them. */
export const E09_MOMENTS = () => ({
  A7: {del2Shown: delA7 + after('e9-s2-del2'), gone: delA7 + after('e9-s2-5s'), b1: at('A7', 1), b2: at('A7', 2), A8: at('A8', 0)},
  A8: {row2: delA8 + after('e9-s3-del2'), A9b0: at('A9', 0), A9b1: at('A9', 1)},
  A11: {row2: delA11 + after('e9-s4-del2'), b1: at('A11', 1), fiveS: delA11 + after('e9-s4-5s'), b2: at('A11', 2), gone: delA11 + after('e9-s4-gone'), A12: at('A12', 0)},
  A13: {undone: undoA13 + 10, b1: at('A13', 1)},
  B5: {early: reloadB5 + after('e9-s7-reload-early'), loaded: reloadB5 + after('e9-s7-reload'), b1: at('B5', 1)},
  D7: {wrong: hoverD7 + MS(315), right: hoverD7 + MS(615), b1: at('D7', 1), replay: replayD7, rightSlow: rightD7, b2: at('D7', 2)},
  D8: {hover: hoverD8, first: hoverD8 + MS(618), b1: at('D8', 1)},
});

/** Review stills (lessons/E09/stills): the title card, every diagram beat, every pause prompt, every demo. Not used by the composition. */
export const E09_STILLS = (): [string, number][] => {
  const L: [string, number][] = [['title', end('S1') - 30]];
  for (const d of DIAGRAMS) (scene(d.id).sents ?? [0]).forEach((_, b) => L.push([`diagram-${d.id}-b${b}`, beatEnd(d.id, b) - 24]));
  PAUSE_AT.forEach(([id, , next]) => L.push([`pause-${id}`, at(next, 0) - 20]));
  const demo: [string, number][] = [
    ['A4-notice', E('A4', 1)], ['A7-second-notice', at('A7', 1) + 20], ['A7-gone', delA7 + after('e9-s2-5s') + 20], ['A11-gone', delA11 + after('e9-s4-gone') + 20], ['A9-timer-rows', E('A9', 0)],
    ['A9L-lint-timer', E('A9L', 1)], ['A11-real-id', E('A11', 1)], ['A11-still-there', delA11 + after('e9-s4-5s') + 4], ['A13-undone', E('A13', 1)],
    ['B1-focus-lost', E('B1', 2)], ['B3-focus-back', E('B3', 2)], ['B5-null-rows', mid('B5', 1, 0.3)], ['B5-input-rows', E('B5', 1)],
    ['B6-lint-refs', E('B6', 1)], ['B6-lint-clean', E('B6', 2)], ['B8-ref-prop', E('B8', 2)], ['B10-handle', E('B10', 2)], ['B12-handle-row', mid('B12', 1, 0.3)],
    ['C1-tall-list', E('C1', 1)], ['C3-ref-callback', E('C3', 1)], ['C6-undefined', mid('C6', 1, 0.3)], ['C7-li-scrolled', mid('C7', 2, 0.3)],
    ['C7-new-card', E('C7', 2)], ['C10-cleanups', mid('C10', 1, 0.2)], ['C10-sets', mid('C10', 1, 0.5)], ['C11-cleared', E('C11', 0)], ['D4-hover-top', E('D4', 3)],
    ['D5-scrolled-above', E('D5', 0)], ['D7-real-wrong-frame', hoverD7 + MS(315) + 3], ['D7-replay-wrong', wrongD7 + 30], ['D7-replay-right', rightD7 + 20],
    ['D8-layout-above', E('D8', 1)], ['D9-instant', E('D9', 0)], ['Z1-end', E('Z1', 1)],
  ];
  return [...L, ...demo.map(([n, f]) => [`demo-${n}`, f] as [string, number])];
};
