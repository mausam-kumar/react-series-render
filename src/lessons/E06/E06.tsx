/**
 * E06 · "Effects are synchronization" (code-along, Part 1, Episode 6; a short opening + 4 chapters).
 * Script: lessons/E06/script.json (source: script_src.py). Format rules: production/FORMAT-CODEALONG.md. Kit: ../../codealong.
 *
 * Timing: ./timing.json, the shape build_lesson_audio.py writes. Until the voice exists it is an ESTIMATE (word counts at
 * 155 wpm + marked holds); the builder overwrites it and everything below follows, because every screen action is placed on
 * a beat: at(scene, beat) or mid(scene, beat, fraction).
 *
 * Facts: the browser shows real screenshots (lessons/E06/captures/e6-*.png: Chrome 158, React 19.3.1, vite 8.4.4, Strict
 * Mode on); the tab title is the captured document.title of each screenshot; the console panel is drawn from the real
 * console messages of the same run (CONSOLE in files.gen.ts); the terminal shows the real `npm run lint` output
 * (captures/e6-lint*.txt). The code is the real step files (files.gen.ts, from lessons/E06/steps via make_steps.py): every
 * save point is checked to equal its step file (checkStages), so the screen always ends on what the viewer has.
 *
 * 2026-12-24, the E01 treatment (lessons/E06/NOTES.md): T1 is the opening title card (kit TitleCard; no O1 label any more);
 * B9D = DG14 EFFECT-LOOP (production/DIAGRAMS.md). Predict questions end with "Pause the video and think about it." and the "⏸  Pause and think" label until the answer
 * (PAUSES below; 1.5 s hold); two full-screen diagrams (./Diagrams.tsx: B9D, C6D); B5B-B5C is the depth demo (the dependency
 * swapped to storage.key for a moment, real captures x-key-*, then back to s2 and saved). Old G8 r1 fixes: S1 (the pointer
 * waits ON the control during a hold), S4 (A10's console ends on the newest row), S6 (Saved at outline), S7 (timing slips).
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
  TermStep,
  active,
  applyStage,
  checkStages,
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
import {CleanupDiagram, LoopDiagram} from './Diagrams';

const {BOARD_S0, BOARD_S1, BOARD_S2, BOARD_S3, BOARD_S4, BOARD_S5, BOARD_S6, BOARD_S7, BOARD_S8, BOARD_S9, BOARD_S10} = FILES;
type Cap = {type: string; text: string};
const F = FILES as Record<string, unknown>;
const CONSOLE = (F.CONSOLE ?? {}) as Record<string, Cap[]>;
const RECTS = (F.RECTS ?? {}) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const TITLES = (F.TITLES ?? {}) as Record<string, string>;
const LOOP = (F.LOOP ?? {}) as {samples?: {errors?: string[]}[]};
const LINT = ((F.LINT ?? '') as string).replace(/\n+$/, '');
const LINT_CLEAN = ((F.LINT_CLEAN ?? '') as string).replace(/\n+$/, '');

const timing = timingJson as unknown as {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
export const E06_TOTAL = timing.total;
const {at, mid, beatEnd, end, scene} = makeClock(timing);
const E = (id: string, b: number) => beatEnd(id, b) - 4;

// =====================================================================================================================
// Board.tsx: typed stages, checked against the real step file at every save
// =====================================================================================================================
const stages: Stage[] = [];
let text = BOARD_S0;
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
const lines = (pos: number, block: string, from: number, to: number) => {
  const ls = block.match(/[^\n]*\n/g) ?? [];
  if (ls.join('') !== block) throw new Error(`E06: block must end with a newline: ${block.slice(0, 30)}`);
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
  checkStages(BOARD_S0, stages, expected, name);
  SAVES.push([frame, name]);
  return frame;
};
const B = (id: string, b: number, a = 0.05, z = 0.95): [number, number] => [mid(id, b, a), mid(id, b, z)];
const SHOWN = '  const shown = hideDone';

// ---------- Chapter 1 (s1)
add(before('useReducer, useState }'), 'useEffect, ', mid('A3', 0, 0.45), E('A3', 0));
linesBefore(SHOWN, '  const open = tasks.length - doneCount\n\n', ...B('A3', 1, 0.12));
linesBefore(SHOWN, '  useEffect(() => {\n    document.title = `(${open}) Tasklane`\n', ...B('A4', 0, 0.12));
linesBefore(SHOWN, "    console.log('title effect')\n", ...B('A4', 1, 0.15));
linesBefore(SHOWN, '  }, [open])\n\n', ...B('A4', 2, 0.35, 0.6));
const saveS1 = saveAt(mid('A5', 0, 0.06), BOARD_S1, 's1-title');

// ---------- Chapter 2 (s2 … s5)
linesBefore(SHOWN, "  const storage = { key: 'tasklane-tasks' }\n\n", ...B('B2', 0, 0.45));
linesBefore(SHOWN, "  useEffect(() => {\n    const json = JSON.stringify(tasks)\n    localStorage.setItem(storage.key, json)\n    console.log('saved')\n", ...B('B2', 1, 0.05));
linesBefore(SHOWN, '  }, [tasks, storage])\n\n', ...B('B2', 2, 0.3, 0.75));
const saveS2 = saveAt(mid('B3', 0, 0.06), BOARD_S2, 's2-storage');
// B5B-B5C (depth demo, TEMPORARY): the dependency becomes the plain string for a moment, then storage again (= s2), saved
add(after('}, [tasks, storage'), '.key', mid('B5B', 0, 0.55), mid('B5B', 0, 0.85));
const XKEY = BOARD_S2.replace('}, [tasks, storage])', '}, [tasks, storage.key])');
const saveXKey = saveAt(mid('B5B', 1, 0.04), XKEY, 'x-key (temporary)');
replace('.key])', '])', mid('B5C', 2, 0.3), mid('B5C', 2, 0.5));
const saveBack = saveAt(mid('B5C', 2, 0.62), BOARD_S2, 's2-storage (again, after the demo)');
lines(after('    useState<string | null>(null)\n'), '  const [savedAt, setSavedAt] =\n    useState<Date | null>(null)\n', ...B('B6', 1, 0.1));
linesBefore("    console.log('saved')", '    setSavedAt(new Date())\n', ...B('B6', 2, 0.05, 0.4));
linesBefore('      <input\n        value={text}', '      <p>Saved at {savedAt?.toLocaleTimeString()}</p>\n', ...B('B6', 2, 0.45));
const saveS3 = saveAt(mid('B8', 0, 0.3), BOARD_S3, 's3-loop');
replace("  const storage = { key: 'tasklane-tasks' }\n\n", '', mid('B10', 0, 0.5), mid('B10', 0, 0.62));
lines(before('    const json = JSON.stringify(tasks)'), "    const storage = { key: 'tasklane-tasks' }\n", mid('B10', 0, 0.64), mid('B10', 1, 0.08));
replace(', storage])', '])', mid('B10', 1, 0.7), mid('B10', 1, 0.9));
const saveS4 = saveAt(mid('B11', 0, 0.3), BOARD_S4, 's4-inside');
replace('  const [savedAt, setSavedAt] =\n    useState<Date | null>(null)\n', '', mid('B13', 1, 0.05), mid('B13', 1, 0.2));
replace('    setSavedAt(new Date())\n', '', mid('B13', 1, 0.23), mid('B13', 1, 0.38));
replace('      <p>Saved at {savedAt?.toLocaleTimeString()}</p>\n', '', mid('B13', 1, 0.41), mid('B13', 1, 0.58));
const saveS5 = saveAt(mid('B13', 1, 0.64), BOARD_S5, 's5-saved');

// ---------- Chapter 3 (s6, s7)
linesBefore(SHOWN, '  useEffect(() => {\n    function onKey(e: KeyboardEvent) {\n', ...B('C2', 0, 0.3));
linesBefore(SHOWN, "      if (e.key === '/') setHideDone(h => !h)\n    }\n", ...B('C2', 1, 0.05, 0.6));
linesBefore(SHOWN, "    window.addEventListener('keydown', onKey)\n    console.log('shortcut on')\n", ...B('C2', 2, 0.1));
linesBefore(SHOWN, '  }, [])\n\n', ...B('C2', 3, 0.4, 0.8));
const saveS6 = saveAt(mid('C3', 0, 0.06), BOARD_S6, 's6-shortcut');
const END_SHORTCUT = '  }, [])\n\n' + SHOWN;
linesBefore(END_SHORTCUT, '    return () => {\n', ...B('C7', 1, 0.15, 0.45));
linesBefore(END_SHORTCUT, "      window.removeEventListener('keydown', onKey)\n      console.log('shortcut off')\n    }\n", ...B('C7', 2, 0.05));
const saveS7 = saveAt(mid('C8', 0, 0.1), BOARD_S7, 's7-cleanup');

// ---------- Chapter 4 (s8, s9, s10)
linesBefore('const COLUMNS', "const KEY = 'tasklane-tasks'\n\n", ...B('D2', 1, 0.2, 0.5));
linesBefore('const COLUMNS', 'function loadTasks(fallback: Task[]): Task[] {\n', ...B('D3', 0, 0.05, 0.6));
add(after('type Status'), ', type Task', mid('D3', 0, 0.7), mid('D3', 0, 0.95));
linesBefore('const COLUMNS', '  const saved = localStorage.getItem(KEY)\n  return saved ? JSON.parse(saved) : fallback\n}\n\n', ...B('D3', 1, 0.05));
add(after('useReducer(tasksReducer, TASKS'), ', loadTasks', mid('D4', 0, 0.12), mid('D4', 0, 0.3));
replace("    const storage = { key: 'tasklane-tasks' }\n", '', mid('D4', 1, 0.45), mid('D4', 1, 0.65));
replace('storage.key', 'KEY', mid('D4', 1, 0.15), mid('D4', 1, 0.4));
const saveS8 = saveAt(mid('D5', 0, 0.06), BOARD_S8, 's8-load');
replaceAt(before('tasks])\n\n  useEffect(() => {\n    function onKey'), 5, '', mid('D6', 1, 0.03), mid('D6', 1, 0.12));
const saveS9 = saveAt(mid('D6', 1, 0.16), BOARD_S9, 's9-nodeps');
add(after("    console.log('saved')\n  }, ["), 'tasks', mid('D11', 0, 0.04), mid('D11', 0, 0.16));
const saveS10 = saveAt(mid('D11', 0, 0.22), BOARD_S10, 's10-end');
export const E06_SPEED = SPEED; // typing faster than MAX_CPS (checked by the stills script; must be empty)

const view = (f: number) => stagesAt(BOARD_S0, stages, f);
const lineIn = (t: string, needle: string) => {
  const i = t.indexOf(needle);
  if (i < 0) throw new Error(`E06: "${needle}" not in the file at that moment`);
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
const TITLE_FX = ['  useEffect(() => {\n    document.title', '  }, [open])'] as const;
hl('O1', 1, '  const [tasks, dispatch] =', '    useReducer(tasksReducer, TASKS)', 0.5, 1); // "one reducer" ≈ 0.55 (G8 treat r1 M1)
hl('O2', 0, '  const doneCount =', "    tasks.filter(t => t.status === 'done').length", 0.05, 1);
hl('A8', 1, ...TITLE_FX, 0.3, 1);
hl('A10', 2, '  }, [open])', undefined, 0.1, 1);
hl('A11', 0, ...TITLE_FX, 0.0, 0.36);
hl('A11', 0, '  }, [open])', undefined, 0.5, 1); // "The dependency list tells React…" (G8 treat r1 S1)
hl('B4', 2, '  }, [tasks, storage])', undefined, 0.15, 1);
hl('B5', 0, "  const storage = { key: 'tasklane-tasks' }", undefined, 0.3, 1);
hl('B5', 1, "  const storage = { key: 'tasklane-tasks' }");
hl('B5', 2, '  }, [tasks, storage])', undefined, 0.45, 1);
hl('B13', 0, '    setSavedAt(new Date())', undefined, 0.0, 0.6);
hl('B14', 0, "    const storage = { key: 'tasklane-tasks' }", '  }, [tasks])', 0.02, 1);
hl('C6', 0, '    function onKey(e: KeyboardEvent) {', "    console.log('shortcut on')", 0.3, 1);
hl('C7', 0, "    window.addEventListener('keydown', onKey)", undefined, 0.1, 1);
hl('C11', 0, '    return () => {', "      console.log('shortcut off')", 0.3, 0.75);
hl('D1', 2, '    useReducer(tasksReducer, TASKS)', undefined, 0.4, 1);
hl('D6', 0, '  }, [tasks])', undefined, 0.6, 1);
hl('D8', 2, '    const json = JSON.stringify(tasks)', undefined, 0.0, 0.24);
hl('D8', 2, '  }, [])\n\n  useEffect(() => {\n    function onKey', undefined, 0.24, 1);
hl('D12', 0, '    const json = JSON.stringify(tasks)', '  }, [tasks])', 0.6, 1);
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
  // (the old O2-start view of Board's top is gone: O1 b1's focus scrolls there, and O2 must scroll to doneCount; G8 treat r1 M1)
  events.push([at('A1', 0) - 6, L(at('A1', 0), '  const doneCount =') + 2]);
  events.push([at('B1', 0) - 6, L(at('B1', 0), '  }, [open])')]);
  events.push([at('C1', 0) - 6, L(at('C1', 0), "    console.log('saved')")]);
  events.push([at('D1', 0) - 6, L(at('D1', 0), '    useReducer(tasksReducer, TASKS)')]);
  events.push([at('D2', 0) + 10, 1]);
  events.push([at('Z1', 0), L(at('Z1', 0), '  }, [open])')]);
  events.push([at('B7', 0) - 6, L(at('B7', 0), '    setSavedAt(new Date())')]);
  events.sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [[0, 0]];
  let top = 0;
  for (const [f, line] of events) {
    if (line < top + 2 || line > top + ROWS - 3) {
      top = Math.max(0, line - 7);
      out.push([f, top]);
    }
  }
  // the editor+term layout shows only ~3 code rows: put the edited deps line (78) in that strip, then back
  const deps = L(at('D11', 0), "    console.log('saved')\n  }, [])") + 1;
  out.push([at('D11', 0) - 12, deps - 2], [at('D11', 1) + 2, Math.max(0, deps - 8)]);
  out.sort((a, b) => a[0] - b[0]);
  return out;
})();

const caretOn = (f: number) => stages.some((s) => f >= (s.selectFrom ?? s.typeFrom) - 8 && f < s.typeTo + 40);
const dirtyAt = (f: number) => {
  let last = -1;
  for (const [sf] of SAVES) if (sf <= f) last = sf;
  return stages.some((s) => (s.selectFrom ?? s.typeFrom) > last && (s.selectFrom ?? s.typeFrom) <= f);
};

// =====================================================================================================================
// Layout: split for the whole episode, the editor's terminal panel for `npm run lint` (D9–D11)
// =====================================================================================================================
const termOpen = mid('D9', 0, 0.45); // on "Open the terminal" (G8 treat r1 S3)
const termClose = at('D11', 1);
const MODES: [number, Mode][] = [[0, 'split'], [termOpen, 'editor+term'], [termClose, 'split']];

// =====================================================================================================================
// Browser: real screenshots, cropped to the content column; the console docked under the page from A5
// =====================================================================================================================
const BR_SPLIT = rectOf('split', 'browser');
const VIEW_W = 600;
const VIEW_X = 340;
const CONSOLE_H = 370;
const SHOT = (n: string) => `lessons/E06/${n}.png`;
const consoleOpen = mid('A5', 1, 0.3);
const consoleH = (f: number) => (f < consoleOpen ? 0 : CONSOLE_H * (1 - Math.pow(1 - prog(f, consoleOpen, consoleOpen + 12), 3)));

const SHOTS: [number, string][] = [[0, 'e6-s0-start']];
const CLEARS: number[] = [];
const RELOADS: number[] = [];
const shotAt = (f: number, name: string) => {
  SHOTS.push([f, name]);
  return f;
};
// ch1
shotAt(saveS1 + 14, 'e6-s1-saved');
const clearA6 = mid('A6', 0, 0.12);
CLEARS.push(clearA6);
const pickA7 = mid('A7', 0, 0.5);
shotAt(pickA7 + 3, 'e6-s1-done');
const clearA9 = mid('A9', 0, 0.3);
CLEARS.push(clearA9);
const clickBoxA9 = mid('A9', 0, 0.55);
const typeA10 = mid('A10', 0, 0.45);
shotAt(typeA10, 'e6-s1-type');
// ch2
shotAt(saveS2 + 14, 'e6-s2-saved');
const clearB3 = mid('B3', 1, 0.12);
CLEARS.push(clearB3);
const clickBoxB3 = mid('B3', 1, 0.5);
const typeB4 = mid('B4', 0, 0.45);
shotAt(typeB4, 'e6-s2-type');
shotAt(saveXKey + 14, 'x-key-saved');
const clearB5B = mid('B5B', 1, 0.9); // after "Then clear the console" (review r1 M1: the saved row is seen first)
CLEARS.push(clearB5B);
const clickBoxB5B = mid('B5B', 2, 0.3);
const typeB5C = mid('B5C', 0, 0.45);
shotAt(typeB5C, 'x-key-type');
shotAt(saveBack + 14, 'x-back-saved');
shotAt(saveS3 + 14, 'e6-s3-loop700');
shotAt(mid('B8', 1, 0.2), 'e6-s3-loop1500');
shotAt(mid('B8', 2, 0.0), 'e6-s3-loop2500');
shotAt(saveS4 + 24, 'e6-s4-saved');
const clearB11 = mid('B11', 2, 0.05);
CLEARS.push(clearB11);
const typeB11 = mid('B11', 2, 0.3);
shotAt(typeB11, 'e6-s4-type');
const pickB11 = mid('B11', 2, 0.72);
shotAt(pickB11 + 3, 'e6-s4-done');
shotAt(saveS5 + 14, 'e6-s5-saved');
// ch3
shotAt(saveS6 + 14, 'e6-s6-saved');
const pickC3 = mid('C3', 0, 0.75);
shotAt(pickC3 + 3, 'e6-s6-done');
const slashC5 = mid('C5', 0, 0.45);
shotAt(slashC5, 'e6-s6-slash');
shotAt(saveS7 + 14, 'e6-s7-saved');
const slashC8 = mid('C8', 0, 0.75);
shotAt(slashC8, 'e6-s7-slash-noreload');
const reloadC8 = mid('C8', 2, 0.5);
RELOADS.push(reloadC8);
shotAt(reloadC8 + 15, 'e6-s7-reload');
const pickC10 = mid('C10', 0, 0.62);
shotAt(pickC10 + 3, 'e6-s7-done');
const slashC10 = mid('C10', 0, 0.92);
shotAt(slashC10, 'e6-s7-slash');
const slash2C10 = mid('C10', 1, 0.62);
shotAt(slash2C10, 'e6-s7-slash2');
// ch4
const pickD1 = mid('D1', 1, 0.62);
shotAt(pickD1 + 3, 'e6-s7-done2');
const reloadD1 = mid('D1', 1, 0.9);
RELOADS.push(reloadD1);
shotAt(reloadD1 + 15, 'e6-s7-reload2');
shotAt(saveS8 + 14, 'e6-s8-saved');
const clickBoxD5 = mid('D5', 0, 0.22);
const addD5 = mid('D5', 0, 0.62);
shotAt(addD5 + 3, 'e6-s8-add');
const pickD5 = mid('D5', 0, 0.9);
shotAt(pickD5 + 3, 'e6-s8-done');
const reloadD5 = mid('D5', 1, 0.05);
RELOADS.push(reloadD5);
shotAt(reloadD5 + 15, 'e6-s8-reload');
shotAt(saveS9 + 14, 'e6-s9-saved');
const reloadD6 = mid('D6', 1, 0.85);
RELOADS.push(reloadD6);
shotAt(reloadD6 + 15, 'e6-s9-reload');
const clickBoxD7 = mid('D7', 0, 0.6);
const addD8 = mid('D8', 0, 0.45);
shotAt(addD8 + 3, 'e6-s9-add');
const reloadD8 = mid('D8', 0, 0.85);
RELOADS.push(reloadD8);
shotAt(reloadD8 + 15, 'e6-s9-reload2');
shotAt(saveS10 + 14, 'e6-s10-saved');
const reloadD11 = mid('D11', 1, 0.42);
RELOADS.push(reloadD11);
shotAt(reloadD11 + 15, 'e6-s10-reload');
const addD11 = mid('D11', 1, 0.6);
shotAt(addD11 + 3, 'e6-s10-add');
const reload2D11 = mid('D11', 1, 0.7); // on "reload once more" (G8 treat r1 S4)
RELOADS.push(reload2D11);
shotAt(reload2D11 + 15, 'e6-s10-reload2');
SHOTS.sort((a, b) => a[0] - b[0]);

const shotState = (f: number) => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (f >= SHOTS[k][0]) i = k;
  const [t, name] = SHOTS[i];
  const afterReload = RELOADS.includes(t - 15);
  return {name, shot: SHOT(name), swapAt: i > 0 ? t : undefined, prevShot: i > 0 && !afterReload ? SHOT(SHOTS[i - 1][1]) : null};
};
const reloading = (f: number) => RELOADS.some((r) => f >= r && f < r + 15);
const R = (shot: string) => RECTS[shot] ?? {cards: [], inputs: [], buttons: [], ps: [], h2: [], selects: [], cols: []};

// ---------- the page scrolls (a real wheel scroll) so the Done column shows above the console when it matters
const SCROLLED = 100;
const viewY = (f: number) =>
  glide(
    [
      [0, 10],
      [mid('C3', 0, 0.4), SCROLLED],
      [at('D2', 0), 10],
      [mid('D5', 0, 0.75), SCROLLED],
      [at('D6', 0), 10],
    ],
    f,
    16,
  );
const viewAt = (f: number): Rect => ({x: VIEW_X, y: viewY(f), w: VIEW_W, h: 600});

// ---------- the console: rows from the REAL captured messages (Chrome grouping), newest kept in view
const CLEARED: ConsoleRow = {text: 'Console was cleared', count: 1, cleared: true};
const fmtErr = (t: string) => {
  // React's dev warning, as Chrome prints it: the %s placeholders filled with the captured arguments (React passes the two
  // dependency lists as strings, "[" + deps.join(", ") + "]")
  const m = t.match(/^([\s\S]*?Incoming: %s) (\S+) (\[[\s\S]*)$/);
  if (!m) return t;
  // the two lists are bracketed and may contain spaces ("[object Object]"): split at the first list's closing bracket
  let depth = 0;
  let cut = 0;
  for (let i = 0; i < m[3].length; i++) {
    if (m[3][i] === '[') depth++;
    if (m[3][i] === ']' && --depth === 0) { cut = i + 1; break; }
  }
  const args = [m[2], m[3].slice(0, cut), m[3].slice(cut).trim()];
  return m[1].replace(/%s/g, () => args.shift() ?? '').replace(/\n+/g, ' ');
};
const LOOP_ERR = (LOOP.samples?.[0]?.errors?.[0] ?? 'Maximum update depth exceeded.').trim();
const consoleRowsAt = (f: number): ConsoleRow[] => {
  let start = 0;
  let cleared = false;
  for (const c of CLEARS) if (c <= f && c >= start) { start = c; cleared = true; }
  for (const r of RELOADS) if (r <= f && r >= start) { start = r; cleared = false; }
  const msgs: Cap[] = [];
  let loopShot: string | null = null;
  for (const [t, name] of SHOTS) {
    if (!(t - 1 <= f && t - 1 >= start && (t > 0 || start === 0))) continue;
    if (name.startsWith('e6-s3-loop')) { loopShot = name; continue; }
    if (name === 'e6-s4-saved') loopShot = null; // the loop stopped; its rows stay above
    msgs.push(...(CONSOLE[name] ?? []));
  }
  const rows: ConsoleRow[] = [...(cleared ? [CLEARED] : []), ...groupConsole(msgs.filter((m) => m.type !== 'error'))];
  // errors: Chrome's red rows, in their place
  const out: ConsoleRow[] = [];
  for (const m of msgs) if (m.type === 'error') out.push({text: fmtErr(m.text), count: 1, error: true});
  if (out.length) {
    // the size-change error comes right after the first "Board rendered" of that save (captured order)
    const idx = rows.findIndex((r, i) => i > rows.length - 9 && r.text === 'Board rendered');
    rows.splice(idx >= 0 ? idx + 1 : rows.length, 0, ...out);
  }
  if (loopShot || (f >= saveS3 && f < saveS4 + 24)) {
    // the loop: the page's latest messages at that moment (captured), the newest at the bottom; at B8 b2 the newest row
    // is React's error, which it logs from inside setSavedAt, just before that run's 'saved' (react-dom dev build)
    const last = (CONSOLE[loopShot ?? 'e6-s3-loop2500'] ?? []).filter((m) => m.type !== 'debug');
    // a moment of the steady cycle that ends on its 'saved' (the captured tail repeats the same 17 messages)
    const cut = last.map((m) => m.text).lastIndexOf('saved');
    const cycle = last.slice(cut - 16, cut + 1); // one full cycle (17 messages) ending on its 'saved'
    // the console keeps scrolling while the loop runs: advance the cycle by 3 messages a frame (frozen during B8 b1's
    // focus on a 'saved' row and from B8 b2's error on)
    const frozen = f >= mid('B8', 1, 0.05) && f < mid('B8', 1, 0.6);
    const k = frozen ? 0 : ((Math.max(0, f - saveS3) * 3) % 17);
    const seq = [...cycle, ...cycle, ...cycle].slice(0, 34 + k);
    const tail = groupConsole(seq.slice(-24));
    if (f >= at('B8', 2) && f < at('B9D', 0)) {
      const k = tail.map((r) => r.text).lastIndexOf('saved');
      const head = k > 0 ? tail.slice(0, k) : tail;
      return [...rows, ...head, {text: LOOP_ERR, count: 1, error: true}];
    }
    return [...rows, ...tail];
  }
  return rows;
};
const rowsH = (r: ConsoleRow) => (r.info ? CONSOLE_ROW_H + 30 : r.error ? 14 + 30 * Math.ceil(r.text.length / 46) : CONSOLE_ROW_H);
const visibleRows = (rows: ConsoleRow[], focusFrom?: number, focusTo?: number) => {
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
    const from = Math.max(0, focusTo !== undefined && focusTo - focusFrom >= 4 ? focusFrom : focusFrom - 1);
    return {rows: fit(from), shift: from};
  }
  return {rows: out, shift: first};
};
/** Console focus by row text: rows[0] = first match searching back from the end (or from `fromEnd` matches back). */
type CFocus = {from: number; to: number; rows: string[]; badge?: boolean; first?: boolean};
const CONSOLE_FOCUS: CFocus[] = [
  {from: mid('A5', 2, 0.1), to: mid('A5', 2, 0.8), rows: ['title effect'], badge: true},
  {from: mid('A7', 1, 0.05), to: mid('A7', 1, 0.6), rows: ['Board rendered'], badge: true, first: true},
  {from: mid('A7', 1, 0.6), to: at('A7', 2), rows: ['title effect']},
  // A10 b1 (G8 r1 S4): first Board … the cards, then the newest rows, so the last row (no "title effect" under it) is in view
  {from: mid('A10', 1, 0.05), to: mid('A10', 1, 0.25), rows: ['Board rendered', 'TaskCard rendered: Record the video'], first: true},
  {from: mid('A10', 1, 0.25), to: at('A10', 2), rows: ['TaskCard rendered: Write the plan']},
  {from: mid('B4', 1, 0.0), to: at('B4', 2), rows: ['saved']},
  {from: mid('B8', 1, 0.05), to: mid('B8', 1, 0.6), rows: ['saved']},
  // B5B b1 (the demo, review r1 M1): the single `saved` of the save, before the clear
  {from: mid('B5B', 1, 0.15), to: mid('B5B', 1, 0.8), rows: ['saved']},
  // B5C b1 (the demo): Board … the cards rendered, then the newest row: nothing saved under it
  {from: mid('B5C', 1, 0.05), to: mid('B5C', 1, 0.15), rows: ['Board rendered', 'TaskCard rendered: Record the video'], first: true},
  {from: mid('B5C', 1, 0.15), to: at('B5C', 2), rows: ['TaskList rendered']},
  {from: at('B8', 2), to: at('B9D', 0), rows: [LOOP_ERR]},
  {from: mid('B11', 2, 0.85), to: at('B12', 0), rows: ['saved']},
  {from: mid('C5', 2, 0.1), to: at('C6', 0), rows: ['shortcut on', 'shortcut on'], first: true},
  {from: mid('C9', 0, 0.05), to: at('C9', 1), rows: ['shortcut on', 'shortcut on'], first: true},
  {from: mid('C9', 1, 0.1), to: at('C10', 0), rows: ['title effect', 'saved'], first: true},
  {from: Math.max(saveS9 + 16, mid('D6', 1, 0.3)), to: mid('D6', 1, 0.8), rows: [fmtErr(((CONSOLE['e6-s9-saved'] ?? []).find((m) => m.type === 'error') ?? {text: ''}).text)]},
];
const consoleFocus = (f: number, all: ConsoleRow[]) => {
  const s = CONSOLE_FOCUS.find((x) => f >= x.from && f < x.to);
  if (!s) return undefined;
  const lastIdx = (t: string) => {
    for (let i = all.length - 1; i >= 0; i--) if (all[i].text === t) return i;
    return -1;
  };
  const firstIdx = (t: string, from = 0) => {
    for (let i = from; i < all.length; i++) if (all[i].text === t) return i;
    return -1;
  };
  let a: number;
  let z: number;
  if (s.first) {
    // the first match after the last clear/reload marker, and the range to the (next) second needle
    a = firstIdx(s.rows[0]);
    z = s.rows.length > 1 ? firstIdx(s.rows[1], a + 1) : a;
    if (s.rows[0] === 'title effect' && s.rows[1] === 'saved') z = firstIdx('saved', firstIdx('saved', a) + 1);
  } else {
    a = lastIdx(s.rows[0]);
    z = s.rows.length > 1 ? lastIdx(s.rows[1]) : a;
  }
  if (a < 0) return undefined;
  if (z < 0) z = a;
  return {rows: [Math.min(a, z), Math.max(a, z)] as [number, number], badge: s.badge ? a : undefined};
};

// ---------- browser focus boxes: element rects of the current screenshot (captured in e6-browser.json)
type Box = {x: number; y: number; w: number; h: number};
const pad = (r: Box, d = 3): Rect => ({x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d});
const NONE: Box = {x: 0, y: 0, w: 0, h: 0};
const cardBox = (shot: string, title: string): Rect => {
  const c = (R(shot).cards as (Box & {text: string})[]).find((x) => x.text.includes(title)) ?? NONE;
  return {x: VIEW_X + 8, y: c.y + 1, w: VIEW_W - 16, h: c.h - 2};
};
const colBox = (shot: string, name: string): Rect => {
  const hs = R(shot).h2 as (Box & {text: string})[];
  const i = hs.findIndex((h) => h.text === name);
  if (i < 0) return NONE;
  const y0 = hs[i].y - 4;
  const y1 = i + 1 < hs.length ? hs[i + 1].y - 10 : Math.max(...(R(shot).cards as Box[]).map((c) => c.y + c.h), hs[i].y + hs[i].h) + 6;
  return {x: VIEW_X + 8, y: y0, w: VIEW_W - 16, h: y1 - y0};
};
const btnR = (shot: string, label: string) => (R(shot).buttons as (Box & {text: string})[]).find((b) => b.text.startsWith(label)) ?? NONE;
const pBox = (shot: string, start: string) => {
  const p = (R(shot).ps as (Box & {text: string})[]).find((x) => x.text.startsWith(start)) ?? NONE;
  const w = 220;
  return {x: p.x + p.w / 2 - w / 2, y: p.y, w, h: p.h};
};
const addBox = (shot: string) => (R(shot).inputs as (Box & {ph: string})[]).find((i) => !i.ph) ?? NONE;
const selectOf = (shot: string, title: string) => {
  const c = (R(shot).cards as (Box & {text: string})[]).find((x) => x.text.includes(title));
  if (!c) return NONE;
  return (R(shot).selects as Box[]).find((s) => Math.abs(s.y + s.h / 2 - (c.y + c.h / 2)) < 16 || (s.y >= c.y && s.y < c.y + 30)) ?? NONE;
};

const inY = (r: Rect, d: number): Rect => ({x: r.x, y: r.y + d, w: r.w, h: r.h - 2 * d});
const BROWSER_FOCUS: Span<Rect>[] = [
  {from: at('B3', 0) + 30, to: at('B3', 1), v: cardBox('e6-s2-saved', 'Write the plan')},
  {from: mid('B8', 1, 0.6), to: at('B8', 2), v: inY(pad(pBox('e6-s3-loop1500', 'Saved at'), 0), 3)},
  {from: mid('B11', 1, 0.0), to: at('B11', 2), v: inY(pad(pBox('e6-s4-saved', 'Saved at'), 0), 3)},
  {from: at('C1', 1), to: at('C2', 0), v: pad(btnR('e6-s5-saved', 'Hide done'))},
  {from: mid('C5', 1, 0.0), to: mid('C5', 1, 0.55), v: cardBox('e6-s6-slash', 'Record the video')},
  {from: mid('C5', 1, 0.55), to: at('C5', 2), v: pad(btnR('e6-s6-slash', 'Hide done'))},
  {from: at('C8', 1), to: at('C8', 2), v: pad(btnR('e6-s7-slash-noreload', 'Hide done'))},
  {from: slashC10 + 12, to: at('C10', 1) + 40, v: colBox('e6-s7-slash', 'Done')},
  {from: at('C10', 1) + 40, to: slash2C10, v: pad(btnR('e6-s7-slash', 'Show done'))},
  {from: reloadD1 + 40, to: mid('D1', 2, 0.55), v: colBox('e6-s7-reload2', 'To do')},
  {from: mid('D5', 1, 0.3), to: mid('D5', 1, 0.62), v: cardBox('e6-s8-reload', 'Buy milk')},
  {from: mid('D5', 1, 0.62), to: at('D6', 0), v: cardBox('e6-s8-reload', 'Write the plan')},
  {from: at('D8', 1), to: at('D8', 2), v: colBox('e6-s9-reload2', 'To do')},
  {from: reload2D11 + 30, to: at('D12', 0), v: cardBox('e6-s10-reload2', 'Call Sam')},
].filter((s) => s.v.w > 0 && s.to > s.from);
/** The tab title is outlined while the voice talks about it. */
const TAB_FOCUS: [number, number][] = [
  [mid('A1', 1, 0.05), at('A2', 0)],
  [saveS1 + 24, at('A5', 1)],
  [at('A7', 2), at('A8', 0)],
  [mid('A11', 0, 0.36), mid('A11', 0, 0.5)],
];
const tabFocus = (f: number) => TAB_FOCUS.some(([a, b]) => f >= a && f < b);

// =====================================================================================================================
// The editor's terminal panel (chapter 4): the REAL `npm run lint` output, before and after the fix
// =====================================================================================================================
const PROMPT = '~/projects/tasklane $ ';
const lint1 = mid('D9', 0, 0.8);
const lint2 = mid('D11', 0, 0.45);
const outLines = (t: string) => t.split('\n').map((l) => (/^\s*! /.test(l) ? {t: l, c: '#E5C07B'} : /^\s*help:/.test(l) ? {t: l, c: '#56B6C2'} : l));
const PANEL: TermStep[] = [
  {kind: 'cmd', prompt: PROMPT, text: 'npm run lint', show: termOpen + 8, typeFrom: mid('D9', 0, 0.62), typeTo: mid('D9', 0, 0.76), enter: lint1},
  {kind: 'out', lines: outLines(LINT), from: lint1 + 8},
  {kind: 'cmd', prompt: PROMPT, text: 'npm run lint', show: lint1 + 9, typeFrom: mid('D11', 0, 0.3), typeTo: mid('D11', 0, 0.42), enter: lint2},
  {kind: 'out', lines: outLines(LINT_CLEAN), from: lint2 + 8},
];
const PANEL_FOCUS: Span<string | string[]>[] = [
  {from: at('D9', 1), to: mid('D9', 1, 0.6), v: 'react-hooks(exhaustive-deps)'},
  {from: mid('D9', 1, 0.6), to: at('D9', 2), v: ['const json = JSON.stringify(tasks)', '^^|^^', 'useEffect uses `tasks` here']},
  {from: at('D9', 2), to: at('D10', 0), v: 'Found 1 warning'},
  {from: at('D10', 0), to: at('D10', 1), v: 'const json = JSON.stringify(tasks)'},
  {from: at('D10', 1), to: at('D11', 0), v: '78 |   }, [])'},
  {from: lint2 + 14, to: termClose, v: 'Found 0 warnings'},
];

// =====================================================================================================================
// The mouse pointer
// =====================================================================================================================
const inBrowser = (f: number, x: number, y: number) => {
  const p = shotToWindow(BR_SPLIT.w, BR_SPLIT.h, viewAt(f), x, y, f < consoleOpen ? 0 : CONSOLE_H, true);
  return {x: BR_SPLIT.x + p.x, y: BR_SPLIT.y + p.y};
};
const centre = (f: number, r: Box) => inBrowser(f, r.x + r.w / 2, r.y + r.h / 2);
const REST = {x: 1860, y: 330};
const clearBtn = {x: BR_SPLIT.x + 30, y: BR_SPLIT.y + BR_SPLIT.h - CONSOLE_H + CONSOLE_TABS_H + CONSOLE_BAR_H / 2};
const go = (atF: number, to: {x: number; y: number}, arrive: number, click = false): PointerMove => ({at: atF, x: to.x + 4, y: to.y + 6, dur: Math.max(4, arrive - atF), click});
const rest = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 30});
const hide = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 1, hide: true});
const show = (f: number, x = 1700, y = 700): PointerMove => ({at: f, x, y, dur: 1});
const near = (p: {x: number; y: number}) => ({x: p.x + 60, y: p.y + 30});
const sel = (f: number, shot: string, title: string) => centre(f, selectOf(shot, title));
const box = (f: number, shot: string) => centre(f, {...addBox(shot), w: addBox(shot).w * 0.6});
const addBtn = (f: number, shot: string) => centre(f, btnR(shot, 'Add'));
const POINTER: PointerMove[] = [
  {at: end('T1') - 12, x: 1700, y: 930, dur: 1},
  {at: at('O1', 0) + 12, x: 1500, y: 520, dur: 120},
  {at: mid('O1', 0, 0.75), x: 1820, y: 420, dur: 70},
  {at: at('O1', 1) + 6, x: REST.x, y: REST.y, dur: 50},
  hide(at('O2', 0)),
  // A6: clear, wait on Write the plan's menu; A7: pick Done
  show(at('A6', 0)),
  go(at('A6', 0) + 1, clearBtn, clearA6, true),
  go(clearA6 + 8, sel(clearA6 + 40, 'e6-s1-saved', 'Write the plan'), clearA6 + 40), // waits ON the menu (G8 r1 S1)
  go(at('A7', 0), sel(pickA7, 'e6-s1-saved', 'Write the plan'), pickA7, true),
  rest(pickA7 + 12),
  // A9: clear, click into the box; A10: type
  go(at('A9', 0) + 2, clearBtn, clearA9, true),
  go(clearA9 + 6, box(clickBoxA9, 'e6-s1-done'), clickBoxA9, true),
  hide(at('A10', 1) + 20),
  // B3: clear, click into the box
  show(at('B3', 1)),
  go(at('B3', 1) + 1, clearBtn, clearB3, true),
  go(clearB3 + 6, box(clickBoxB3, 'e6-s2-saved'), clickBoxB3, true),
  hide(at('B4', 1) + 20),
  // B5B: clear, click into the box (waits IN it); B5C: type
  show(at('B5B', 1)),
  go(mid('B5B', 1, 0.8), clearBtn, clearB5B, true),
  go(clearB5B + 6, box(clickBoxB5B, 'x-key-saved'), clickBoxB5B, true),
  hide(at('B5C', 1) + 20),
  // B11: clear, type a letter, pick Done
  show(at('B11', 2)),
  go(at('B11', 2) + 1, clearBtn, clearB11, true),
  go(clearB11 + 6, box(typeB11, 'e6-s4-saved'), typeB11 - 4, true),
  go(typeB11 + 8, sel(pickB11, 'e6-s4-type', 'Write the plan'), pickB11, true),
  rest(pickB11 + 12),
  hide(at('B12', 0) + 10),
  // C3: pick Done for Record the video
  show(at('C3', 0) + 20),
  go(mid('C3', 0, 0.45), sel(pickC3, 'e6-s6-saved', 'Record the video'), pickC3, true),
  rest(pickC3 + 12),
  hide(at('C4', 0) + 40),
  // C10: pick Done again (after the reload)
  show(at('C10', 0)),
  go(at('C10', 0) + 1, sel(pickC10, 'e6-s7-reload', 'Record the video'), pickC10, true),
  rest(pickC10 + 12),
  hide(at('C11', 0)),
  // D1: pick Done for Write the plan, reload
  show(at('D1', 1)),
  go(at('D1', 1) + 1, sel(pickD1, 'e6-s7-slash2', 'Write the plan'), pickD1, true),
  rest(pickD1 + 12),
  hide(at('D2', 0)),
  // D5: type Buy milk, Add, pick Done
  show(at('D5', 0) + 10),
  go(at('D5', 0) + 11, box(clickBoxD5, 'e6-s8-saved'), clickBoxD5, true),
  go(mid('D5', 0, 0.5), addBtn(addD5, 'e6-s8-saved'), addD5, true),
  go(addD5 + 8, sel(pickD5, 'e6-s8-add', 'Write the plan'), pickD5, true),
  rest(pickD5 + 12),
  hide(at('D6', 0)),
  // D7: wait in the box; D8: type Call Sam, Add
  show(at('D7', 0)),
  go(at('D7', 0) + 1, box(clickBoxD7, 'e6-s9-reload'), clickBoxD7, true),
  go(mid('D8', 0, 0.3), addBtn(addD8, 'e6-s9-reload'), addD8, true),
  rest(addD8 + 12),
  hide(at('D9', 0)),
  // D11: add Call Sam again
  show(mid('D11', 1, 0.46)),
  go(mid('D11', 1, 0.46) + 1, box(mid('D11', 1, 0.5), 'e6-s10-reload'), mid('D11', 1, 0.5), true),
  go(mid('D11', 1, 0.53), addBtn(addD11, 'e6-s10-reload'), addD11, true),
  rest(addD11 + 12),
  hide(at('D12', 0)),
];

// =====================================================================================================================
// The one label
// =====================================================================================================================
// Checkpoint names go in the description, not on screen (FORMAT-CODEALONG §4; same as E01–E03).
const RELOAD_LABEL = '⌘ R   /   Ctrl + R';
const LABELS: Span<string>[] = [
  {from: at('A1', 0), to: at('A1', 1), v: 'Chapter 1 · An effect syncs with something outside React'},
  {from: at('A5', 1), to: at('A5', 2), v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: at('B1', 0), to: at('B1', 1), v: 'Chapter 2 · Dependencies are compared with Object.is'},
  {from: at('C1', 0), to: at('C1', 1), v: "Chapter 3 · Cleanup, and Strict Mode's setup–cleanup–setup"},
  {from: at('C5', 0), to: at('C5', 1), v: '/'},
  {from: mid('C8', 0, 0.55), to: at('C8', 1), v: '/'},
  {from: at('C8', 2), to: at('C9', 0), v: RELOAD_LABEL},
  {from: mid('C10', 0, 0.8), to: at('C10', 1), v: '/'},
  {from: mid('C10', 1, 0.5), to: mid('C10', 1, 0.9), v: '/'},
  {from: at('D1', 0), to: at('D1', 1), v: "Chapter 4 · Load the board, and don't silence the dependency rule"},
  {from: mid('D1', 1, 0.86), to: at('D1', 2), v: RELOAD_LABEL},
  {from: at('D5', 1), to: mid('D5', 1, 0.6), v: RELOAD_LABEL},
  {from: mid('D6', 1, 0.75), to: at('D7', 0), v: RELOAD_LABEL},
  {from: mid('D8', 0, 0.75), to: at('D8', 1), v: RELOAD_LABEL},
  {from: termOpen, to: at('D9', 1), v: 'Ctrl + `   (backtick)'},
  {from: mid('D11', 1, 0.35), to: mid('D11', 1, 0.5), v: RELOAD_LABEL},
].filter((s) => s.to > s.from);
// ---------- predict prompts (owner 2026-12-23, as E01/E02): "Pause the video and think about it." + a 1.5 s hold, with ONE label
// from that sentence until the answer beat (the next scene's first beat). It wins over any other label in that span. Counted
// back from the answer beat's start (E01 G8 r2 S5): prompt speech + tail + lead ≈ 2.75 s, plus the hold, plus 0.5 s. The list =
// script.json "pauses" (script_src.py).
const PAUSE_LABEL = '⏸  Pause and think';
const PROMPT_TO_ANSWER_S = 2.75;
const PROMPT_LEAD_S = 0.5;
const PAUSE_HOLD_S = 1.5;
const PAUSE_AT: [string, number, string][] = [
  ['A6', 0, 'A7'], ['A9', 0, 'A10'], ['B3', 1, 'B4'], ['B5B', 2, 'B5C'], ['B7', 0, 'B8'], ['C4', 0, 'C5'], ['D7', 0, 'D8'],
];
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

// ---------- full-screen diagrams (B9D, C6D): parts appear on the scene's beats; solid background; fade in at the scene start, out
// only after the speech ("Back to the code"), so the last part is fully visible for its whole beat
const TAIL = 18; // frames of silence after a scene's speech (0.6 s, build_lesson_audio.py / script_src.py)
const DIAGRAMS: {id: string; C: typeof LoopDiagram}[] = [
  {id: 'B9D', C: LoopDiagram},
  {id: 'C6D', C: CleanupDiagram},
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

// ---------- the opening title card (owner 2026-12-23, series rule): T1, one point per beat; it fades into the split at the scene end
const Opening: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= end('T1')) return null;
  return (
    <TitleCard
      episode="React series · Episode 6"
      title="Effects are synchronization"
      points={['When an effect runs, and runs too often', 'Why it runs twice, and cleanup', 'Why every dependency must be listed']}
      at={[at('T1', 0), at('T1', 1), at('T1', 2), at('T1', 3)]} // each point on the beat that says it ("First," / "Second," / "And third,")
      out={end('T1') - 12}
    />
  );
};

export const E06: React.FC = () => {
  const f = useCurrentFrame();
  const Lt = layoutAt(MODES, f);
  const lab = labelAt(f);
  const v = view(f);
  const bs = shotState(f);
  const cH = consoleH(f);
  const all = consoleRowsAt(f);
  const cf = consoleFocus(f, all);
  const {rows, shift} = visibleRows(all, cf?.rows[0], cf?.rows[1]);
  const blank = reloading(f);
  return (
    <Desk>
      {!timing.provisional && <Audio src={staticFile('lessons/E06/voice.wav')} />}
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
              {path: 'src/Board.tsx', name: 'Board.tsx', dirty: dirtyAt(f)},
              {path: 'src/tasksReducer.ts', name: 'tasksReducer.ts'},
              {path: 'src/tasks.ts', name: 'tasks.ts'},
            ]}
            activeTab="src/Board.tsx"
            text={v.text}
            lang="tsx"
            scrollTop={glide(scrollKeys, f, 20)}
            focus={Lt.mode === 'editor+term' ? undefined : codeFocus(f)}
            cursor={caretOn(f) ? v.cursor : null}
            selection={v.selection}
            typing={!!v.typing}
            breadcrumb="src  ›  Board.tsx"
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
            tabTitle={blank ? 'localhost:5173' : TITLES[bs.name] || 'tasklane'}
            tabFocus={tabFocus(f)}
            tabFontSize={22}
            url="localhost:5173"
            shot={blank ? null : bs.shot}
            prevShot={blank ? null : bs.prevShot}
            swapAt={bs.swapAt}
            shotSize={{w: 1280, h: 1000}}
            view={viewAt(f)}
            top
            focus={active(BROWSER_FOCUS, f) ?? null}
            focusMargin={5}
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
      {f >= end('T1') - 12 ? <Pointer moves={POINTER} f={f} /> : null /* not over the title card */}
      <Diagram />
      <Opening />
      {lab ? <Label text={lab.text} opacity={lab.opacity} /> : null}
    </Desk>
  );
};
