/**
 * E10 · "Custom hooks and outside stores" (code-along, Part 1, Episode 10, the end of Part 1; 4 chapters). Built new 2026-12-25 in
 * the approved E01 style, on E08's composition (video/src/lessons/E08/E08.tsx: same builder, console, pointer and label machinery).
 * Script: lessons/E10/script.json (source: script_src.py). Format rules: production/FORMAT-CODEALONG.md. Kit: ../../codealong.
 *
 * Timing: ./timing.json, the shape build_lesson_audio.py writes. Until the voice exists it is an ESTIMATE (word counts at
 * 155 wpm + the pause-prompt holds); every screen action is placed on a beat with at(scene, beat) / mid(scene, beat, fraction).
 *
 * Facts: real screenshots (lessons/E10/captures/e10-*.png: Chrome 158, React 19.3.1, vite 8.4.4, Strict Mode on; 1280×652 while
 * the console is closed, 1280×410 once it is open, as E09), the console drawn from the REAL console messages of the same run
 * (CONSOLE in files.gen.ts), filtered as the voice says (Chrome's filter box: "debounced", then "seen"), and the editor's terminal
 * panel showing the REAL `npm run lint` (Oxlint 1.98.0) and `npx tsc -b` output (captures/e10-lint*.txt, e10-tsc*.txt).
 * The code is the real step files (files.gen.ts, from lessons/E10/steps via make_steps.py), each file edited by typed stages and
 * checked at every save against its step file (or the demo text: BOARD_HINT, DEB_LOG, LS_NOCONST).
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
import {DebounceDiagram, FragmentDiagram, TearingDiagram} from './Diagrams';

const {BOARD_S0, PANEL_S0, TL_S0, TC_S0, LS_S1, BOARD_S2, BOARD_S3, DEB_S4, BOARD_S5, ONLINE_S6, BOARD_S7, PANEL_S7, INVIEW_S8, BOARD_S9, TL_S10, TC_S10,
  BOARD_HINT, DEB_LOG, LS_NOCONST} = FILES;
type Cap = {type: string; text: string};
const F = FILES as Record<string, unknown>;
const CONSOLE = (F.CONSOLE ?? {}) as Record<string, Cap[]>;
const RECTS = (F.RECTS ?? {}) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const MSOF = (F.MS ?? {}) as Record<string, number>;
const SIZES = (F.SIZE ?? {}) as Record<string, {w: number; h: number}>;
const termText = (k: string) => ((F[k] ?? '') as string).replace(/^\n+/, '').replace(/\n+$/, '');

const timing = timingJson as unknown as {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
export const E10_TOTAL = timing.total;
const {at, mid, beatEnd} = makeClock(timing);
const scene = (id: string) => {
  const s = timing.scenes.find((x) => x.id === id);
  if (!s) throw new Error(`E10: no scene ${id} in timing.json`);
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
type FileKey = 'board' | 'ls' | 'deb' | 'online' | 'panel' | 'inview' | 'list' | 'card';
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
    if (ls.join('') !== block) throw new Error(`E10: block must end with a newline: ${block.slice(0, 30)}`);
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
  return {key, base, list, add, replace, replaceAt, lines, before, after: afterA, text: () => text, end: () => text.length};
};
const board = builder('board', BOARD_S0);
const ls = builder('ls', '');
const deb = builder('deb', '');
const online = builder('online', '');
const panel = builder('panel', PANEL_S0);
const inview = builder('inview', '');
const list = builder('list', TL_S0);
const card = builder('card', TC_S0);
const B = (id: string, b: number, a = 0.05, z = 0.95): [number, number] => [mid(id, b, a), mid(id, b, z)];

const SAVES: [FileKey, number][] = [];
const saveAt = (fb: ReturnType<typeof builder>, frame: number, expected: string, name: string) => {
  checkStages(fb.base, fb.list, expected, `${fb.key} ${name}`);
  SAVES.push([fb.key, frame]);
  return frame;
};
const TABS: [number, FileKey][] = [[0, 'board']];
const tab = (f: number, k: FileKey) => {
  TABS.push([f, k]);
  return f;
};

// ---------- Chapter 1: useLocalStorage (s1, s2, s3; the DoneHint demo)
const tabLsA4 = tab(mid('A4', 1, 0.55), 'ls');
ls.lines(0, "import { useEffect, useState } from 'react'\n\nexport function useLocalStorage<T>(\n  key: string,\n  initial: T,\n) {\n", ...B('A5', 0, 0.03, 0.97));
ls.lines(ls.end(), '  const [value, setValue] = useState<T>(() => {\n    const saved = localStorage.getItem(key)\n    return saved ? JSON.parse(saved) : initial\n  })\n', ...B('A5', 1, 0.03, 0.97));
ls.lines(ls.end(), '\n  useEffect(() => {\n    localStorage.setItem(key, JSON.stringify(value))\n  }, [key, value])\n', ...B('A5', 2, 0.03, 0.97));
ls.lines(ls.end(), '\n  return [value, setValue] as const\n}\n', ...B('A6', 0, 0.2, 0.95));
const saveLs1 = saveAt(ls, mid('A6', 1, 0.9), LS_S1, 's1');
tab(at('A7', 0), 'board');
board.lines(board.after("import { FilterBar } from './FilterBar'\n"), "import { useLocalStorage } from './hooks/useLocalStorage'\n", ...B('A7', 0, 0.05, 0.45));
board.replace(' useState(false)', "\n    useLocalStorage('hide-done', false)", mid('A7', 0, 0.5), E('A7', 0));
const saveS2 = saveAt(board, mid('A7', 1, 0.88), BOARD_S2, 's2');
const DEPS = "      console.log('shortcut off')\n    }\n  }, [";
board.add(board.after(DEPS), 'setHideDone', mid('A9', 1, 0.02), mid('A9', 1, 0.13));
const saveS3 = saveAt(board, mid('A9', 1, 0.18), BOARD_S3, 's3');
board.lines(board.end(), "\nfunction DoneHint() {\n  const [hideDone] = useLocalStorage('hide-done', false)\n", ...B('A11', 0, 0.45, 0.97));
board.lines(board.end(), "  return <p>{hideDone ? 'Done tasks hidden' : 'All shown'}</p>\n}\n", ...B('A11', 1, 0.02, 0.52));
board.lines(board.after('      <h1>Tasklane: {boardId}</h1>\n'), '      <DoneHint />\n', ...B('A11', 1, 0.55, 0.72));
const saveHint = saveAt(board, mid('A11', 1, 0.76), BOARD_HINT, 'x-hint');
board.replace('      <DoneHint />\n', '', mid('A14', 0, 0.3), mid('A14', 0, 0.5));
board.replace("\nfunction DoneHint() {\n  const [hideDone] = useLocalStorage('hide-done', false)\n  return <p>{hideDone ? 'Done tasks hidden' : 'All shown'}</p>\n}\n", '', mid('A14', 0, 0.55), mid('A14', 0, 0.8));
const saveS3b = saveAt(board, mid('A14', 0, 0.9), BOARD_S3, 's3 (hint gone)');

// ---------- Chapter 2: useDebounce (s4, s5; the debounced log; as const)
tab(mid('B3', 0, 0.1), 'deb');
deb.lines(0, "import { useEffect, useState } from 'react'\n\nexport function useDebounce<T>(value: T, ms: number) {\n", ...B('B3', 0, 0.18, 0.97));
deb.lines(deb.end(), '  const [debounced, setDebounced] = useState(value)\n', ...B('B4', 0, 0.05, 0.95));
deb.lines(deb.end(), '\n  useEffect(() => {\n    const id = setTimeout(() => {\n      setDebounced(value)\n    }, ms)\n', ...B('B4', 1, 0.03, 0.97));
deb.lines(deb.end(), '    return () => clearTimeout(id)\n  }, [value, ms])\n\n  return debounced\n}\n', ...B('B4', 2, 0.03, 0.85));
const saveS4 = saveAt(deb, mid('B4', 2, 0.93), DEB_S4, 's4');
tab(at('B6', 0), 'board');
board.lines(board.after("import { useLocalStorage } from './hooks/useLocalStorage'\n"), "import { useDebounce } from './hooks/useDebounce'\n", ...B('B6', 0, 0.03, 0.5));
board.lines(board.after("  const [query, setQuery] = useState('')\n"), '  const search = useDebounce(query, 300)\n', ...B('B6', 0, 0.52, 0.98));
board.replace('includes(query', 'includes(search', mid('B6', 1, 0.03), mid('B6', 1, 0.45));
tab(at('B6', 2), 'deb');
deb.lines(deb.before('      setDebounced(value)\n'), "      console.log('debounced:', value)\n", ...B('B6', 2, 0.35, 0.82));
const saveDebLog = saveAt(deb, mid('B6', 2, 0.88), DEB_LOG, 'x-deblog');
const saveS5 = saveAt(board, mid('B6', 2, 0.9), BOARD_S5, 's5');
deb.replace("      console.log('debounced:', value)\n", '', mid('B10', 0, 0.5), mid('B10', 0, 0.75));
const saveS5d = saveAt(deb, mid('B10', 0, 0.85), DEB_S4, 's5 (log gone)');
tab(at('B11', 0), 'ls');
ls.replace(' as const', '', mid('B11', 1, 0.08), mid('B11', 1, 0.3));
const saveNoConst = saveAt(ls, mid('B11', 1, 0.36), LS_NOCONST, 'x-noconst');
ls.add(ls.after('  return [value, setValue]'), ' as const', mid('B12', 2, 0.05), mid('B12', 2, 0.22));
const saveConst = saveAt(ls, mid('B12', 2, 0.27), LS_S1, 's5 (as const back)');
tab(at('B14', 0), 'deb');

// ---------- Chapter 3: useSyncExternalStore (s6, s7)
tab(at('C1', 0), 'board');
tab(mid('C3', 1, 0.6), 'online');
online.lines(0, "import { useSyncExternalStore } from 'react'\n", ...B('C3', 1, 0.68, 0.97));
online.lines(online.end(), "\nfunction subscribe(onChange: () => void) {\n  window.addEventListener('online', onChange)\n  window.addEventListener('offline', onChange)\n", ...B('C4', 0, 0.03, 0.97));
online.lines(online.end(), "  return () => {\n    window.removeEventListener('online', onChange)\n    window.removeEventListener('offline', onChange)\n  }\n}\n", ...B('C4', 1, 0.02, 0.97));
online.lines(online.end(), '\nfunction getSnapshot() {\n  return navigator.onLine\n}\n', ...B('C5', 0, 0.03, 0.97));
online.lines(online.end(), '\nexport function useOnlineStatus() {\n  return useSyncExternalStore(subscribe, getSnapshot)\n}\n', ...B('C5', 2, 0.15, 0.85));
const saveS6 = saveAt(online, mid('C5', 2, 0.93), ONLINE_S6, 's6');
tab(at('C6', 0), 'board');
board.lines(board.after("import { useDebounce } from './hooks/useDebounce'\n"), "import { useOnlineStatus } from './hooks/useOnlineStatus'\n", ...B('C6', 0, 0.12, 0.45));
board.lines(board.after('  const search = useDebounce(query, 300)\n'), '  const online = useOnlineStatus()\n', ...B('C6', 0, 0.47, 0.7));
board.lines(board.after('      <h1>Tasklane: {boardId}</h1>\n'), '      {!online && <p>Offline</p>}\n', ...B('C6', 0, 0.72, 0.98));
tab(at('C6', 1), 'panel');
panel.lines(panel.after("import { saveLike } from './api'\n"), "import { useOnlineStatus } from './hooks/useOnlineStatus'\n", ...B('C6', 1, 0.06, 0.4));
panel.lines(panel.after('  const [likes, setLikes] = useState(0)\n'), '  const online = useOnlineStatus()\n', ...B('C6', 1, 0.42, 0.64));
panel.add(panel.after('<button onClick={handleLike}'), ' disabled={!online}', mid('C6', 1, 0.66), mid('C6', 1, 0.84));
const saveS7p = saveAt(panel, mid('C6', 1, 0.9), PANEL_S7, 's7 panel');
const saveS7 = saveAt(board, mid('C6', 1, 0.92), BOARD_S7, 's7');
tab(at('C11', 0), 'online');

// ---------- Chapter 4: observers (s8, s9, s10)
tab(at('D1', 0), 'board');
tab(mid('D3', 0, 0.12), 'inview');
inview.lines(0, "import { useCallback, useState } from 'react'\n\nexport function useInView<T extends Element>() {\n  const [inView, setInView] = useState(false)\n", ...B('D3', 0, 0.16, 0.98));
inview.lines(inview.end(), '\n  const ref = useCallback((node: T) => {\n    const observer = new IntersectionObserver(\n      ([entry]) => setInView(entry.isIntersecting),\n    )\n    observer.observe(node)\n', ...B('D3', 1, 0.02, 0.98));
inview.lines(inview.end(), '    return () => observer.disconnect()\n', ...B('D3', 2, 0.05, 0.9));
inview.lines(inview.end(), '  }, [])\n\n  return [ref, inView] as const\n}\n', ...B('D4', 1, 0.3, 0.86));
const saveS8 = saveAt(inview, mid('D4', 1, 0.93), INVIEW_S8, 's8');
tab(at('D5', 0), 'board');
board.lines(board.after("import { useOnlineStatus } from './hooks/useOnlineStatus'\n"), "import { useInView } from './hooks/useInView'\n", ...B('D5', 0, 0.02, 0.22));
board.lines(board.after('  const online = useOnlineStatus()\n'), '  const [topRef, atTop] =\n    useInView<HTMLHeadingElement>()\n', ...B('D5', 0, 0.24, 0.5));
board.add(board.after('      <h1'), ' ref={topRef}', mid('D5', 0, 0.52), mid('D5', 0, 0.62));
const TOP = "      {!atTop && (\n        <button\n          style={{ position: 'sticky', bottom: 20 }}\n          onClick={() => scrollTo(0, 0)}\n        >\n          Top\n        </button>\n      )}\n";
board.lines(board.before('    </main>\n'), TOP, mid('D5', 0, 0.64), mid('D5', 1, 0.5));
const saveS9 = saveAt(board, mid('D5', 1, 0.92), BOARD_S9, 's9');
tab(at('D7', 0), 'list');
tab(at('D8', 0), 'card');
card.add(card.before('>\n      <select'), ' data-title={task.title}', mid('D8', 0, 0.45), mid('D8', 0, 0.8));
const saveTc = saveAt(card, mid('D8', 0, 0.92), TC_S10, 's10 card');
tab(at('D8B', 0), 'list');
list.replace("import type { RefObject } from 'react'", 'import {\n  Fragment,\n  type FragmentInstance,\n  type RefObject,\n} from \'react\'', mid('D8B', 0, 0.03), mid('D8B', 0, 0.56));
list.lines(list.before('      {tasks.map((task, i) => (\n'), '      <Fragment ref={watchCards}>\n', ...B('D8B', 0, 0.6, 0.8));
list.lines(list.after('      ))}\n'), '      </Fragment>\n', ...B('D8B', 0, 0.82, 0.98));
list.lines(list.after("import { TaskCard } from './TaskCard'\n"), '\nfunction watchCards(group: FragmentInstance) {\n  const observer = new IntersectionObserver(entries => {\n  })\n  group.observeUsing(observer)\n', ...B('D8B', 1, 0.03, 0.97));
list.lines(list.after('  const observer = new IntersectionObserver(entries => {\n'),
  "    for (const entry of entries) {\n      if (!entry.isIntersecting) continue\n      const el = entry.target\n      console.log('seen:', el.getAttribute('data-title'))\n      observer.unobserve(el)\n    }\n",
  ...B('D8B', 2, 0.02, 0.98));
list.lines(list.after('  group.observeUsing(observer)\n'), '  return () => group.unobserveUsing(observer)\n}\n', ...B('D9', 0, 0.03, 0.3));
const saveS10 = saveAt(list, mid('D9', 0, 0.95), TL_S10, 's10');
tab(at('D13', 0), 'inview');
tab(at('Z1', 0), 'ls');
export const E10_SPEED = SPEED;
void [saveLs1, saveS3b, saveS4, saveS5d, saveConst, saveS6, saveS7p, saveS8, saveTc];

// ---------- tabs and the active file
const ACTIVE = TABS.sort((a, b) => a[0] - b[0]);
const activeAt = (f: number) => current(ACTIVE, f, 'board' as FileKey);
const FB: Record<FileKey, ReturnType<typeof builder>> = {board, ls, deb, online, panel, inview, list, card};
const view = (k: FileKey, f: number) => stagesAt(FB[k].base, FB[k].list, f);
const lineIn = (t: string, needle: string, nth = 0) => {
  let i = -1;
  for (let k = 0; k <= nth; k++) i = t.indexOf(needle, i + 1);
  if (i < 0) throw new Error(`E10: "${needle}" not in the file at that moment`);
  return t.slice(0, i).split('\n').length;
};
const opened = (k: FileKey) => ACTIVE.find(([, kk]) => kk === k)?.[0] ?? 0;

// =====================================================================================================================
// Layout: split for the whole episode; the editor's terminal panel (editor+term) for `npm run lint` (A8–A9), `npx tsc -b` (B11–B12)
// =====================================================================================================================
type Run = {cmd: string; open?: number; type: [number, number]; enter: number; out: string};
const RUNS: Run[] = [
  {cmd: 'npm run lint', open: mid('A8', 0, 0.25), type: [mid('A8', 0, 0.62), mid('A8', 0, 0.86)], enter: mid('A8', 0, 0.9), out: termText('E10_LINT')},
  {cmd: 'npm run lint', type: [mid('A9', 1, 0.45), mid('A9', 1, 0.7)], enter: mid('A9', 1, 0.74), out: termText('E10_LINT_CLEAN')},
  {cmd: 'npx tsc -b', open: mid('B11', 1, 0.45), type: [mid('B11', 1, 0.7), mid('B11', 1, 0.86)], enter: mid('B11', 1, 0.9), out: termText('E10_TSC')},
  {cmd: 'npx tsc -b', type: [mid('B12', 2, 0.35), mid('B12', 2, 0.5)], enter: mid('B12', 2, 0.53), out: termText('E10_TSC_CLEAN')},
];
const TERM_SPANS: [number, number][] = [[RUNS[0].open!, mid('A9', 2, 0.5)], [RUNS[2].open!, mid('B12', 2, 0.95)]];
const MODES: [number, Mode][] = [[0, 'split']];
for (const [o, c] of TERM_SPANS) MODES.push([o, 'editor+term'], [c, 'split']);
const PROMPT = '~/projects/tasklane $ ';
const outLines = (t: string) =>
  t.split('\n').map((l) => (/^\s*! /.test(l) ? {t: l, c: '#E5C07B'} : /^\s*help:/.test(l) ? {t: l, c: '#56B6C2'} : /error TS\d+/.test(l) ? {t: l, c: '#E06C75'} : l));
const PANEL: TermStep[] = [];
RUNS.forEach((r, i) => {
  PANEL.push({kind: 'cmd', prompt: PROMPT, text: r.cmd, show: r.open !== undefined ? r.open + 8 : RUNS[i - 1].enter + 9, typeFrom: r.type[0], typeTo: r.type[1], enter: r.enter});
  if (r.out) PANEL.push({kind: 'out', lines: outLines(r.out), from: r.enter + 8});
});
// the last tsc run prints nothing: the next prompt
PANEL.push({kind: 'cmd', prompt: PROMPT, text: '', show: RUNS[3].enter + 12, typeFrom: RUNS[3].enter + 12, typeTo: RUNS[3].enter + 13, enter: 1e9});
const PANEL_FOCUS: Span<string | string[]>[] = [
  {from: at('A8', 1), to: mid('A8', 1, 0.45), v: 'react-hooks(exhaustive-deps)'},
  {from: mid('A8', 1, 0.45), to: at('A8', 2), v: ['useEffect uses `setHideDone` here', '164 |   }, [])']},
  {from: RUNS[1].enter + 14, to: at('A9', 2), v: 'Found 0 warnings'},
  {from: at('B12', 0), to: at('B12', 1), v: "  Not all constituents of type 'boolean | Dispatch<SetStateAction<boolean>>' are callable."},
  {from: at('B12', 1), to: mid('B12', 1, 0.7), v: "src/Board.tsx:205:30 - error TS2349: This expression is not callable."},
  {from: mid('B12', 1, 0.7), to: at('B12', 2), v: 'Found 4 errors'},
];
const termOpen = (f: number) => TERM_SPANS.some(([o, c]) => f >= o && f < c);

// ---------- code focus (one band at a time)
type CF = {k: FileKey; from: number; to: number; v: [number, number]};
const CODE_FOCUS: CF[] = [];
const hl = (k: FileKey, id: string, b: number, a: string, z?: string, f0 = 0, f1 = 1) => {
  const from = mid(id, b, f0);
  const to = f1 >= 1 ? beatEnd(id, b) : mid(id, b, f1);
  const t = view(k, from).text;
  CODE_FOCUS.push({k, from, to, v: [lineIn(t, a), lineIn(t, z ?? a)]});
};
hl('board', 'A2', 1, '  const [hideDone, setHideDone] = useState(false)', undefined, 0.6, 1);
hl('ls', 'A6', 1, '  return [value, setValue] as const', undefined, 0, 0.6);
hl('board', 'A9', 0, '  }, [])\n\n  const shown', undefined, 0.1, 1);
hl('board', 'A13', 0, 'function DoneHint', "  const [hideDone] = useLocalStorage('hide-done', false)", 0.1, 0.55);
hl('board', 'A13', 0, "    useLocalStorage('hide-done', false)", undefined, 0.55, 1);
hl('deb', 'B3', 1, 'export function useDebounce', undefined, 0.1, 1);
hl('deb', 'B5', 0, '    return () => clearTimeout(id)', undefined, 0.05, 1);
hl('deb', 'B5', 1, '      setDebounced(value)', undefined, 0.05, 1);
hl('board', 'B6', 1, '      <FilterBar', undefined, 0.55, 1);
hl('ls', 'B11', 0, '  return [value, setValue] as const', undefined, 0.3, 1);
hl('deb', 'B14', 1, '    return () => clearTimeout(id)', undefined, 0, 1);
hl('online', 'C5', 1, 'function subscribe', undefined, 0.05, 0.55);
hl('online', 'C5', 1, 'function getSnapshot', undefined, 0.55, 1);
hl('online', 'C11', 1, 'function subscribe', undefined, 0, 0.5);
hl('online', 'C11', 1, 'function getSnapshot', undefined, 0.5, 1);
hl('online', 'C11', 2, '  return useSyncExternalStore', undefined, 0, 1);
hl('inview', 'D4', 0, '  const ref = useCallback(', undefined, 0.2, 1);
hl('board', 'D5', 1, "          style={{ position: 'sticky', bottom: 20 }}", undefined, 0.55, 0.88);
hl('list', 'D7', 1, '    <ul>', '    </ul>', 0.2, 1);
hl('list', 'D9', 0, 'function watchCards', undefined, 0.4, 0.9);
const codeFocus = (k: FileKey, f: number) => {
  let v: [number, number] | undefined;
  for (const s of CODE_FOCUS) if (s.k === k && f >= s.from && f < s.to) v = s.v;
  return v;
};

// ---------- scrolling per file: keep the line being typed (or the focused line) in view; split shows ~17 rows; editor+term ~4
const ROWS = 17;
/** `chosen` = [frame, line] kept in view by the usual rule; `forced` = [frame, top line] set as is (the editor+term strip). */
const scrollFor = (k: FileKey, chosen: [number, number][], forced: [number, number][] = []) => {
  const events: [number, number, boolean?][] = [...chosen, ...forced.map(([f, t]) => [f, t, true] as [number, number, boolean])];
  for (const s of FB[k].list) {
    const f = (s.selectFrom ?? s.typeFrom) - 8;
    const t = view(k, Math.max(0, s.selectFrom ?? s.typeFrom)).text;
    events.push([f, t.slice(0, s.at).split('\n').length]);
  }
  for (const c of CODE_FOCUS) if (c.k === k) events.push([c.from - 6, Math.round((c.v[0] + c.v[1]) / 2)]);
  events.sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [[0, 0]];
  let top = 0;
  for (const [f, line, force] of events) {
    if (force) {
      top = line;
      out.push([f, top]);
      continue;
    }
    const small = termOpen(f + 8);
    if (small ? line < top + 1 || line > top + 3 : line < top + 2 || line > top + ROWS - 3) {
      top = Math.max(0, small ? line - 2 : line - 7);
      out.push([f, top]);
    }
  }
  return out;
};
const LB = (f: number, needle: string) => lineIn(view('board', f).text, needle);
const SCROLL: Record<FileKey, [number, number][]> = {
  board: scrollFor('board', [
    [0, LB(0, '  const [hideDone') - 6], // the episode opens on the state
    [at('A10', 0), LB(at('A10', 0), '  const [hideDone') - 6],
    [at('A13', 0), LB(at('A13', 0), 'function DoneHint') - 8],
    [at('B1', 0), LB(at('B1', 0), '  const [query') - 6],
    [at('D1', 0), LB(at('D1', 0), '      <h1>') - 6],
  ], [[RUNS[0].open! - 10, LB(RUNS[0].open!, '  }, [])\n\n  const shown') - 2]]),
  ls: scrollFor('ls', [], [[RUNS[2].open! - 10, 14]]),
  deb: scrollFor('deb', []),
  online: scrollFor('online', []),
  panel: scrollFor('panel', []),
  inview: scrollFor('inview', []),
  list: scrollFor('list', []),
  card: scrollFor('card', [[opened('card'), 14]]),
};
const scrollTop = (k: FileKey, f: number) => Math.min(glide(SCROLL[k], f, 20), Math.max(0, view(k, f).text.split('\n').length - (termOpen(f) ? 3 : ROWS - 2)));
const caretOn = (k: FileKey, f: number) => FB[k].list.some((s) => f >= (s.selectFrom ?? s.typeFrom) - 8 && f < s.typeTo + 40);
const dirtyAt = (k: FileKey, f: number) => {
  let last = -1;
  for (const [kk, sf] of SAVES) if (kk === k && sf <= f) last = sf;
  return FB[k].list.some((s) => (s.selectFrom ?? s.typeFrom) > last && (s.selectFrom ?? s.typeFrom) <= f);
};
const FILE: Record<FileKey, {path: string; name: string; crumb: string}> = {
  board: {path: 'src/Board.tsx', name: 'Board.tsx', crumb: 'src  ›  Board.tsx'},
  ls: {path: 'src/hooks/useLocalStorage.ts', name: 'useLocalStorage.ts', crumb: 'src  ›  hooks  ›  useLocalStorage.ts'},
  deb: {path: 'src/hooks/useDebounce.ts', name: 'useDebounce.ts', crumb: 'src  ›  hooks  ›  useDebounce.ts'},
  online: {path: 'src/hooks/useOnlineStatus.ts', name: 'useOnlineStatus.ts', crumb: 'src  ›  hooks  ›  useOnlineStatus.ts'},
  panel: {path: 'src/Panel.tsx', name: 'Panel.tsx', crumb: 'src  ›  Panel.tsx'},
  inview: {path: 'src/hooks/useInView.ts', name: 'useInView.ts', crumb: 'src  ›  hooks  ›  useInView.ts'},
  list: {path: 'src/TaskList.tsx', name: 'TaskList.tsx', crumb: 'src  ›  TaskList.tsx'},
  card: {path: 'src/TaskCard.tsx', name: 'TaskCard.tsx', crumb: 'src  ›  TaskCard.tsx'},
};
/** Open tabs: the four most recently used files (a new file opens a tab; the oldest one closes), in the order they were opened. */
const tabsAt = (f: number) => {
  const used: FileKey[] = [];
  for (const [t, k] of ACTIVE) if (t <= f) {
    const i = used.indexOf(k);
    if (i >= 0) used.splice(i, 1);
    used.push(k);
  }
  const keep = used.slice(-4);
  const order = ACTIVE.filter(([t]) => t <= f).map(([, k]) => k).filter((k, i, a) => a.indexOf(k) === i && keep.includes(k));
  return order.map((k) => ({...FILE[k], dirty: dirtyAt(k, f)}));
};

// =====================================================================================================================
// Browser: real screenshots (content column); the console docked under the page from B7
// =====================================================================================================================
const BR_SPLIT = rectOf('split', 'browser');
const VIEW: Rect = {x: 350, y: 0, w: 580, h: 420};
const CONSOLE_H = 320;
const SHOT = (n: string) => `lessons/E10/${n}.png`;
const sizeOf = (n: string) => SIZES[n] ?? {w: 1280, h: 652};
const consoleOpen = mid('B7', 0, 0.1);
const consoleH = (f: number) => (f < consoleOpen ? 0 : CONSOLE_H * (1 - Math.pow(1 - prog(f, consoleOpen, consoleOpen + 12), 3)));
/** Chrome's console filter box: "debounced" from B7, "seen" from D9. */
const FILTERS: [number, string][] = [[mid('B7', 0, 0.5), 'debounced'], [mid('D9', 1, 0.2), 'seen']];
const filterText = (f: number) => {
  let q = '';
  for (const [t, s] of FILTERS) if (f >= t) q = s.slice(0, Math.min(s.length, Math.floor((f - t) / 2) + 1));
  return f < FILTERS[0][0] ? '' : q;
};

const SHOTS: [number, string][] = [[0, 'e10-s0-start']];
const CLEARS: number[] = [];
const RELOADS: number[] = [];
const shotAt = (f: number, name: string) => {
  SHOTS.push([f, name]);
  return f;
};
/** An action at `f` (a click, a key, a save), then the captured shots at their real milliseconds after it. */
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
const keys = (prefix: string, n: number) => Array.from({length: n}, (_, i) => `${prefix}-${String(i + 1).padStart(2, '0')}`);
// ch1
const clickHideA2 = clickThen(mid('A2', 0, 0.4), 'e10-s0-hide');
const reloadA2 = reloadAt(mid('A2', 1, 0.08), 'e10-s0-reload');
shotAt(saveLs1 + 14, 'e10-s1-saved');
shotAt(saveS2 + 14, 'e10-s2-saved');
shotAt(saveS3 + 14, 'e10-s3-saved');
const clickHideA10 = clickThen(mid('A10', 0, 0.35), 'e10-s3-hide');
const reloadA10 = reloadAt(mid('A10', 0, 0.8), 'e10-s3-reload');
shotAt(saveHint + 14, 'e10-x-hint');
const clickShowA12 = clickThen(mid('A12', 0, 0.3), 'e10-x-show');
const reloadA12 = reloadAt(mid('A12', 2, 0.08), 'e10-x-reload');
shotAt(saveS3b + 14, 'e10-s3-clean');
// ch2
const clickBoxB1 = mid('B1', 1, 0.3);
const typeB1 = clickThen(mid('B1', 1, 0.42), ...keys('e10-s3-type', 4));
const clearBoxB2 = clickThen(mid('B2', 0, 0.3), 'e10-s3-cleared');
shotAt(saveS5 + 14, 'e10-x-saved');
shotAt(consoleOpen + 2, 'e10-x-console');
const clearB7 = clear(mid('B7', 0, 0.85));
const clickBoxB7 = mid('B7', 1, 0.2);
const typeB8 = clickThen(mid('B8', 0, 0.05), ...keys('e10-x-fast', 4), 'e10-x-fast-after');
const clearBoxB8 = clickThen(mid('B8', 2, 0.08), 'e10-x-cleared');
const clearB8 = clear(Math.max(clearBoxB8 + after('e10-x-cleared') + 6, mid('B8', 2, 0.25)));
const typeB8slow = clickThen(mid('B8', 2, 0.42), ...keys('e10-x-slow', 4), 'e10-x-slow-after');
const clearBoxB10 = clickThen(mid('B10', 0, 0.08), 'e10-x-clear2');
const clearB10 = clear(Math.max(clearBoxB10 + after('e10-x-clear2') + 6, mid('B10', 0, 0.3)));
shotAt(saveS5d + 14, 'e10-s5-saved');
shotAt(saveNoConst + 14, 'e10-x-noconst');
shotAt(saveConst + 14, 'e10-s5-const');
// ch3
shotAt(saveS7p + 8, 'e10-s7-board');
shotAt(saveS7 + 14, 'e10-s7-saved');
const offlineC8 = clickThen(at('C8', 0), 'e10-s7-offline');
const onlineC10 = clickThen(mid('C10', 0, 0.3), 'e10-s7-online');
// ch4
shotAt(saveS9 + 14, 'e10-s9-saved');
const scrollD6 = clickThen(mid('D6', 0, 0.4), 'e10-s9-scrolled');
const clickTopD6 = clickThen(mid('D6', 1, 0.42), 'e10-s9-top');
shotAt(saveS10 + 14, 'e10-s10-saved');
const clearD11 = clear(mid('D11', 0, 0.2));
const clickBoxD12 = mid('D12', 0, 0.08);
const typeD12 = clickThen(mid('D12', 0, 0.14), ...keys('e10-s10-type', 15));
const clickAddD12 = clickThen(Math.max(mid('D12', 0, 0.9), typeD12 + after('e10-s10-type-15') + 8), 'e10-s10-added');
SHOTS.sort((a, b) => a[0] - b[0]);
if (SHOTS.some(([t, n], i) => i > 0 && t === SHOTS[i - 1][0] && n !== SHOTS[i - 1][1])) throw new Error('E10: two shots at one frame');

const shotState = (f: number) => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (f >= SHOTS[k][0]) i = k;
  const [t, name] = SHOTS[i];
  const prev = i > 0 ? SHOTS[i - 1][1] : null;
  return {name, shot: SHOT(name), size: sizeOf(name), swapAt: i > 0 ? t : undefined, prevShot: prev ? SHOT(prev) : null, prevSize: prev ? sizeOf(prev) : undefined};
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
  return q ? rows.filter((r) => r.text.includes(q)) : rows;
};
const visibleRows = (rows: ConsoleRow[], h: number) => {
  const n = Math.floor((h - CONSOLE_TABS_H - CONSOLE_BAR_H - 6) / CONSOLE_ROW_H);
  const shift = Math.max(0, rows.length - n);
  return {rows: rows.slice(shift), shift};
};
type CFocus = {from: number; to: number; text: string; all?: boolean};
const CONSOLE_FOCUS: CFocus[] = [
  {from: mid('B8', 1, 0.05), to: mid('B8', 1, 0.7), text: 'debounced: plan'},
  {from: at('D9', 1) + 30, to: at('D11', 0), text: 'seen:', all: true},
  {from: mid('D12', 1, 0.05), to: mid('D12', 1, 0.6), text: 'seen: Plan the launch'},
];
const consoleFocus = (f: number, all: ConsoleRow[]): [number, number] | undefined => {
  const s = CONSOLE_FOCUS.find((x) => f >= x.from && f < x.to);
  if (!s) return undefined;
  const idx = all.map((r, i) => ((s.all ? r.text.startsWith(s.text) : r.text === s.text) ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return undefined;
  return [Math.min(...idx), Math.max(...idx)];
};

// ---------- browser focus boxes: element rects of the screenshot on screen (e10-browser.json)
const R = (shot: string) => RECTS[shot] ?? {};
const none: Rect = {x: 0, y: 0, w: 0, h: 0};
const clampX = (r: Rect): Rect => {
  const x0 = Math.max(r.x, VIEW.x + 4);
  const x1 = Math.min(r.x + r.w, VIEW.x + VIEW.w - 4);
  return {x: x0, y: r.y, w: Math.max(0, x1 - x0), h: r.h};
};
const btnR = (shot: string, label: string, nth = 0): Rect => ((R(shot).buttons ?? []) as (Rect & {text: string})[]).filter((b) => b.text.trim().startsWith(label))[nth] ?? none;
const pR = (shot: string, start: string): Rect => clampX(((R(shot).ps ?? []) as (Rect & {text: string})[]).find((p) => p.text.startsWith(start)) ?? none);
const inputR = (shot: string, ph: string): Rect => ((R(shot).inputs ?? []) as (Rect & {type: string; ph: string})[]).find((i) => i.ph === ph) ?? none;
const h1R = (shot: string): Rect => clampX(((R(shot).h1 ?? []) as Rect[])[0] ?? none);
const cardR = (shot: string, start: string): Rect => clampX(((R(shot).cards ?? []) as (Rect & {text: string})[]).find((c) => c.text.startsWith(start)) ?? none);
/** The To do list: from its heading to the last card. */
const listR = (shot: string): Rect => {
  const cs = (R(shot).cards ?? []) as Rect[];
  const hs = (R(shot).h2 ?? []) as Rect[];
  if (!cs.length) return none;
  const y0 = Math.min(...cs.map((c) => c.y), ...(hs.length ? [hs[0].y] : []));
  const y1 = Math.min(Math.max(...cs.map((c) => c.y + c.h)), VIEW.h - 6);
  return {x: VIEW.x + 8, y: y0, w: VIEW.w - 16, h: y1 - y0};
};
const BROWSER_FOCUS: Span<Rect>[] = [
  {from: clickHideA2 + 8, to: at('A2', 1), v: btnR('e10-s0-hide', 'Show done')},
  {from: reloadA2 + after('e10-s0-reload') + 4, to: mid('A2', 1, 0.6), v: btnR('e10-s0-reload', 'Hide done')},
  {from: at('A10', 1), to: at('A11', 0), v: btnR('e10-s3-reload', 'Show done')},
  {from: mid('A11', 2, 0.02), to: mid('A11', 2, 0.3), v: pR('e10-x-hint', 'Done tasks hidden')},
  {from: at('A12', 1), to: mid('A12', 1, 0.4), v: btnR('e10-x-show', 'Hide done')},
  {from: mid('A12', 1, 0.4), to: at('A12', 2), v: pR('e10-x-show', 'Done tasks hidden')},
  {from: reloadA12 + after('e10-x-reload') + 6, to: at('A13', 0), v: pR('e10-x-reload', 'All shown')},
  {from: typeB1 + after('e10-s3-type-04') + 6, to: at('B2', 0), v: listR('e10-s3-type-04')},
  {from: mid('B8', 1, 0.7), to: at('B8', 2), v: listR('e10-x-fast-after')},
  {from: mid('C8', 1, 0.05), to: mid('C8', 1, 0.5), v: pR('e10-s7-offline', 'Offline')},
  {from: mid('C8', 1, 0.5), to: at('C8', 2), v: btnR('e10-s7-offline', 'Likes')},
  {from: onlineC10 + after('e10-s7-online') + 10, to: end('C10') - 6, v: btnR('e10-s7-online', 'Likes')},
  {from: mid('D1', 1, 0.3), to: at('D2', 0), v: h1R('e10-s7-online')},
  {from: at('D6', 1), to: mid('D6', 1, 0.35), v: btnR('e10-s9-scrolled', 'Top')},
  {from: mid('D11', 0, 0.3), to: at('D11', 1), v: listR('e10-s10-saved')},
  {from: mid('D12', 1, 0.6), to: at('D12', 2), v: cardR('e10-s10-added', '#4 Plan the launch')},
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
const filterBox = {x: BR_SPLIT.x + 200, y: clearBtn.y};
const go = (atF: number, to: {x: number; y: number}, arrive: number, click = false): PointerMove => ({at: atF, x: to.x + 4, y: to.y + 6, dur: Math.max(4, arrive - atF), click});
const rest = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 30});
const hide = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 1, hide: true});
const show = (f: number, x = 1700, y = 700): PointerMove => ({at: f, x, y, dur: 1});
const near = (r: Rect, dx = 60, dy = 30) => ({x: centre(r).x + dx, y: centre(r).y + dy});
const HIDE = btnR('e10-s0-start', 'Hide done');
const SHOWB = btnR('e10-x-hint', 'Show done');
const FILTER = inputR('e10-s3-saved', 'Filter');
const FILTER2 = inputR('e10-x-console', 'Filter');
const TOPB = btnR('e10-s9-scrolled', 'Top');
const ADDBOX = inputR('e10-s10-saved', 'New task');
const ADDBTN = btnR('e10-s10-type-15', 'Add');
const filterAt = (r: Rect) => ({x: centre(r).x - r.w * 0.2, y: centre(r).y});
const ADDRESS = {x: BR_SPLIT.x + 300, y: BR_SPLIT.y + 82};
const PAGE = {x: BR_SPLIT.x + 380, y: BR_SPLIT.y + 300};
const POINTER: PointerMove[] = [
  {at: end('S1') - 12, x: 1700, y: 930, dur: 1},
  {at: at('A1', 0) + 12, x: 1500, y: 520, dur: 120},
  {at: at('A1', 1) + 6, x: REST.x, y: REST.y, dur: 90},
  go(at('A2', 0), near(HIDE, 30, 26), mid('A2', 0, 0.3)),
  go(clickHideA2 - 8, centre(HIDE), clickHideA2, true),
  go(clickHideA2 + 6, ADDRESS, reloadA2),
  rest(reloadA2 + 16),
  hide(at('A3', 0)),
  show(at('A10', 0)),
  go(at('A10', 0) + 1, centre(HIDE), clickHideA10, true),
  go(clickHideA10 + 6, ADDRESS, reloadA10),
  rest(reloadA10 + 16),
  hide(at('A11', 0)),
  show(mid('A11', 2, 0.3)),
  go(mid('A11', 2, 0.32), near(SHOWB, 30, 26), mid('A11', 2, 0.5)),
  go(clickShowA12 - 8, centre(SHOWB), clickShowA12, true),
  go(clickShowA12 + 8, ADDRESS, reloadA12),
  rest(reloadA12 + 16),
  hide(at('A13', 0)),
  show(at('B1', 1)),
  go(at('B1', 1) + 1, filterAt(FILTER), clickBoxB1, true),
  rest(typeB1 + 40),
  go(at('B2', 0), filterAt(FILTER), clearBoxB2, true),
  rest(clearBoxB2 + 16),
  hide(at('B3', 0)),
  show(at('B7', 0) + 10),
  go(mid('B7', 0, 0.3), filterBox, mid('B7', 0, 0.48), true),
  go(mid('B7', 0, 0.75), clearBtn, clearB7, true),
  go(clearB7 + 6, filterAt(FILTER2), clickBoxB7, true),
  go(clearBoxB8 - 12, filterAt(FILTER2), clearBoxB8, true),
  go(clearBoxB8 + 4, clearBtn, clearB8, true),
  go(clearB8 + 4, filterAt(FILTER2), typeB8slow - 2, true),
  rest(typeB8slow + after('e10-x-slow-after') + 10),
  hide(at('B9D', 0)),
  show(at('B10', 0)),
  go(at('B10', 0) + 1, filterAt(FILTER2), clearBoxB10, true),
  go(clearBoxB10 + 4, clearBtn, clearB10, true),
  rest(clearB10 + 12),
  hide(mid('B10', 0, 0.5)),
  show(at('C7', 1)),
  go(at('C7', 1) + 1, PAGE, at('C7', 1) + 30),
  rest(offlineC8 + 30),
  hide(at('C9D', 0)),
  show(at('D6', 0)),
  go(at('D6', 0) + 1, PAGE, scrollD6 - 4),
  go(at('D6', 1) + 10, centre(TOPB), clickTopD6, true),
  rest(clickTopD6 + 16),
  hide(at('D7', 0)),
  show(at('D9', 1)),
  go(at('D9', 1) + 1, filterBox, FILTERS[1][0] - 2, true),
  go(mid('D11', 0, 0.05), clearBtn, clearD11, true),
  go(at('D11', 1), near(ADDBOX, 40, 26), mid('D11', 1, 0.3)),
  go(clickBoxD12 - 8, filterAt(ADDBOX), clickBoxD12, true),
  go(clickAddD12 - 12, centre(ADDBTN), clickAddD12, true),
  rest(clickAddD12 + 20),
  hide(at('D12D', 0)),
];

// =====================================================================================================================
// The one label (checkpoint names are in the description, never on screen: FORMAT-CODEALONG §4)
// =====================================================================================================================
const LABELS: Span<string>[] = [
  {from: at('A1', 0), to: at('A1', 1), v: 'Chapter 1 · Hooks share logic, not state'},
  {from: reloadA2 - 20, to: mid('A2', 1, 0.6), v: '⌘ R   /   Ctrl + R'},
  {from: RUNS[0].open!, to: RUNS[0].type[1], v: 'Ctrl + `   (backtick)'},
  {from: at('B1', 0), to: at('B1', 1), v: "Chapter 2 · Designing a hook's API"},
  {from: at('B7', 0), to: mid('B7', 0, 0.45), v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: at('C1', 0), to: at('C1', 1), v: 'Chapter 3 · useSyncExternalStore'},
  {from: at('C7', 0), to: at('C7', 1), v: 'Network  ›  No throttling ▾  ›  Offline'},
  {from: at('C10', 0), to: end('C10') - 6, v: 'Network  ›  Offline ▾  ›  No throttling'},
  {from: at('D1', 0), to: at('D1', 1), v: 'Chapter 4 · Watching elements'},
];
// ---------- predict prompts (owner 2026-12-23, as E01/E07): "Pause the video and think about it." + a 1.5 s hold, with ONE label
// from that sentence until the answer beat (the next scene's first beat), counted back from the answer beat's start.
// The list = script.json "pauses" (script_src.py).
const PAUSE_LABEL = '⏸  Pause and think';
const PROMPT_TO_ANSWER_S = 2.75;
const PROMPT_LEAD_S = 0.5;
const PAUSE_HOLD_S = 1.5;
const PAUSE_AT: [string, number, string][] = [['A11', 2, 'A12'], ['B7', 1, 'B8'], ['C7', 1, 'C8'], ['D11', 1, 'D12']];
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

// ---------- full-screen diagrams (B9D, C9D, D12D): parts appear on the scene's beats; solid background; fade in at the scene start,
// out only after the speech ("Back to the code"), so the last part is fully visible for its whole beat
const TAIL = 18; // frames of silence after a scene's speech (0.6 s, build_lesson_audio.py / script_src.py)
const DIAGRAMS: {id: string; C: typeof DebounceDiagram}[] = [
  {id: 'B9D', C: DebounceDiagram},
  {id: 'C9D', C: TearingDiagram},
  {id: 'D12D', C: FragmentDiagram},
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
      episode="React series · Episode 10"
      title="Custom hooks and outside stores"
      points={['Custom hooks share logic, not state', "Designing a hook's inputs and return value", 'Reading the browser, and watching elements']}
      at={[at('S1', 0), at('S1', 1), at('S1', 2), at('S1', 3)]} // each point on the beat that says it
      out={end('S1') - 12}
    />
  );
};

export const E10: React.FC = () => {
  const f = useCurrentFrame();
  const Lt = layoutAt(MODES, f);
  const lab = labelAt(f);
  const k = activeAt(f);
  const v = view(k, f);
  const bs = shotState(f);
  const cH = consoleH(f);
  const all = consoleRowsAt(f);
  const {rows, shift} = visibleRows(all, CONSOLE_H);
  const cf = consoleFocus(f, all);
  const blank = reloading(f);
  return (
    <Desk>
      {!timing.provisional && <Audio src={staticFile('lessons/E10/voice.wav')} />}
      <Place s={Lt.editor}>
        {(w, h) => (
          <EditorWindow
            w={w}
            h={h}
            f={f}
            project="tasklane"
            tree={null}
            sidebar={0}
            tabs={tabsAt(f)}
            activeTab={FILE[k].path}
            text={v.text}
            lang="tsx"
            scrollTop={scrollTop(k, f)}
            focus={codeFocus(k, f)}
            cursor={caretOn(k, f) ? v.cursor : null}
            selection={v.selection}
            typing={!!v.typing}
            breadcrumb={FILE[k].crumb}
            wrap
            panel={Lt.panel}
            panelSteps={PANEL}
            panelFocus={active(PANEL_FOCUS, f)}
            panelLineHeight={32}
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
            shotSize={bs.size}
            prevShotSize={bs.prevSize}
            view={VIEW}
            top
            focus={active(BROWSER_FOCUS, f) ?? null}
            focusMargin={4}
            consoleH={cH}
            consolePanel={
              <ConsolePanel
                w={w}
                h={CONSOLE_H}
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
void termOpen;
