/**
 * V01CA · Episode 1 as a code-along sample (~11.6 min). Script: lessons/V01CA/script.json (source: script_src.py).
 * Format rules: production/FORMAT-CODEALONG.md. Kit: ../../codealong (copied from the Next.js series, React additions).
 *
 * Timing: ./timing.json, the shape build_lesson_audio.py writes. Until the voice exists it is an ESTIMATE
 * (word counts at 155 wpm + marked holds, written by script_src.py); the builder overwrites it and everything below
 * follows, because every screen action is placed on a beat: at(scene, beat) or mid(scene, beat, fraction).
 * Audio: add <Audio src={staticFile('lessons/V01CA/voice.wav')} /> once the voice exists.
 *
 * Facts: terminal text is real output (lessons/V01CA/captures/ca-create-prompts.txt, ca-create-terminal.txt,
 * ca-install-terminal.txt, ca-dev-terminal.txt: create-vite 9.4.1, npm 10.9.2, vite 8.4.4; masked); the browser shows real
 * screenshots (captures/ca-*.png, Chrome 158, React 19.3.1) and the console panel is drawn from the real console messages
 * of the same run (CONSOLE in files.gen.ts); the code is the real template and the real step files (files.gen.ts, from
 * lessons/V01CA/steps via make_steps.py). Every staged edit is checked to end on its step file.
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
  DT_SHOT,
  DT_TABS_H,
  Desk,
  DevToolsBox,
  DevToolsFrames,
  EditorWindow,
  ElementsShotPanel,
  K,
  Label,
  Mode,
  Place,
  Pointer,
  PointerMove,
  Rect,
  Stage,
  TerminalWindow,
  TermStep,
  TLine,
  TreeItem,
  Span,
  SIZE,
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
  rowOf,
  shotToWindow,
  stagesAt,
  treeRowY,
  typeSpan,
} from '../../codealong';
import timingJson from './timing.json';
import {APP_S1, APP_S2, APP_S3, APP_S4, APP_S5, APP_TEMPLATE, CONSOLE} from './files.gen';
import {APP_PEEK, CONSOLE_E01} from '../E01/files.gen';

export type Timing = {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
const DEFAULT_TIMING = timingJson as unknown as Timing;
type BuildOpt = Record<string, never>;
/** The crop of our pages in the browser (E01's chapter 2 starts on it). */
export const V01CA_VIEW_PAGE: Rect = {x: 470, y: 6, w: 380, h: 230};
export const V01CA_TOTAL = DEFAULT_TIMING.total;
/** E01's 1H2 replay (E01.tsx shows its label): it starts at this fraction of H2's beat 1 and lasts this many frames. */
export const E01_REPLAY = {frac: 0.06, frames: 15 + 155 + 12}; // 155 = the real frames at 1/3 speed (1.73 s × 3)

// Everything below depends on the timing, so it is built per timing (E01 passes its own; the default is ./timing.json).
const build = (timing: Timing, opt: BuildOpt = {}) => {
  const {at, mid, beatEnd, scene} = makeClock(timing);
  // E01 (its own timing slice): its 1Z1 recap says "the console showed every card ran" on b1 and "the number on the button … the note" on b2 (E01 G8 r1 M1)
  const inE01 = timing !== DEFAULT_TIMING;
  // E01's commit depth (owner 2026-12-23, "Add all three"): E01 adds scenes G1–G4 and H1–H2 to this lesson's timing, after F4
  // (lessons/E01/script_src.py EXTRA1). G: Board logs the button's text while it renders (the old number: render runs before
  // commit), then the experiment is removed. H: the real DevTools Elements panel shows only the changed text node flash.
  // Real captures of one run continuing V01CA's end state: lessons/E01/captures (e1c-*; make_steps.py header).
  const hasG = inE01 && timing.scenes.some((s) => s.id === 'G1');

  // ---------- layout: one mode at a time, changed only on a beat (each change has a spoken reason in the script)
  const MODES: [number, Mode][] = [
    [0, 'term'],
    [mid('B1', 0, 0.74), 'editor'], // G8 r1: cross-fades as "Close the terminal now" is said (voice 2:13.49; pause before it 2:13.34)
    [at('B2', 0), 'editor+term'], // "open the editor's built-in terminal"
    [at('C1', 0), 'split'], // "open a browser … next to the editor, and hide the terminal panel"
  ];
  const ED_FULL = rectOf('editor', 'editor');
  const BR_SPLIT = rectOf('split', 'browser');
  const TERM_R = rectOf('term', 'term');

  // =====================================================================================================================
  // The terminal app (A1–A5): real create-vite 9.4.1 prompts (clack), npm install, all masked
  // =====================================================================================================================
  const P0 = '~/projects $ ';
  const P1 = '~/projects/tasklane $ ';
  const GREY = K.gutter;
  const BAR = (c = K.cyan): TLine => ({t: '│', c});
  const seg = (parts: [string, string?, boolean?][]): TLine => ({t: parts.map((p) => p[0]).join(''), segs: parts.map(([t, c, dim]) => ({t, c, dim}))});
  const ask = (q: string): TLine => seg([['◆', K.cyan], [`  ${q}`]]);
  const done = (q: string, a: string): TLine[] => [BAR(GREY), seg([['◇', K.ok], [`  ${q}`]]), seg([['│', GREY], [`  ${a}`, K.dim]])];
  const HINT = seg([['│', K.cyan], ['  ↑/↓', K.dim, true], [' to navigate • '], ['Enter:', K.dim, true], [' confirm']]);
  const menu = (opts: [string, string][], sel: number): TLine[] =>
    opts.map(([name, c], i) => (i === sel ? seg([['│', K.cyan], ['  '], ['●', K.ok], [' '], [name, c]]) : seg([['│', K.cyan], ['  '], ['○', K.dim, true], [' '], [name, K.dim, true]])));
  const YELLOW = '#E5C07B';
  const MAGENTA = '#C678DD';
  const BLUE = '#61AFEF';
  const RED = '#E06C75';
  const FRAMEWORKS: [string, string][] = [
    ['Vanilla', YELLOW], ['Vue', K.ok], ['React', K.cyan], ['Preact', MAGENTA], ['Lit', RED], ['Svelte', RED], ['Solid', BLUE], ['Ember', RED], ['Qwik', BLUE], ['Angular', RED], ['Marko', MAGENTA], ['Others', K.text],
  ];
  const VARIANTS: [string, string][] = [
    ['TypeScript', BLUE], ['TypeScript + React Compiler', BLUE], ['JavaScript', YELLOW], ['JavaScript + React Compiler', YELLOW], ['RSC', MAGENTA],
    ['React Router v7 ↗ https://reactrouter.com', K.cyan], ['TanStack Start ↗ https://tanstack.com/start', K.cyan], ['TanStack Router ↗ https://tanstack.com/router', K.cyan],
    ['RedwoodSDK ↗ https://rwsdk.com', K.cyan], ['Vike ↗ https://vike.dev', K.cyan],
  ];

  const nodeV = typeSpan(mid('A2', 2, 0.25), 7, mid('A2', 2, 0.8));
  const nodeEnter = mid('A2', 2, 0.92);
  const cva = typeSpan(mid('A3', 2, 0.15), 22, mid('A3', 2, 0.85));
  const cvaEnter = mid('A3', 2, 0.93);
  const yesY = typeSpan(mid('A3B', 0, 0.55), 1, mid('A3B', 0, 0.62));
  const yEnter = mid('A3B', 0, 0.7);
  const nameT = typeSpan(mid('A3B', 1, 0.5), 8, mid('A3B', 1, 0.85));
  const nameEnter = mid('A3B', 1, 0.92);
  const fwDown1 = mid('A3B', 2, 0.5);
  const fwDown2 = mid('A3B', 2, 0.65);
  const fwEnter = mid('A3B', 2, 0.85);
  const varEnter = mid('A3B', 3, 0.92);
  const lintEnter = mid('A4', 0, 0.62);
  const dtEnter = mid('A4', 0, 0.85);
  const startRight = mid('A4', 1, 0.42);
  const startEnter = mid('A4', 1, 0.55);
  const cdT = typeSpan(mid('A5', 0, 0.12), 11, mid('A5', 0, 0.38));
  const cdEnter = mid('A5', 0, 0.42);
  const instT = typeSpan(mid('A5', 1, 0.12), 11, mid('A5', 1, 0.33));
  const instEnter = mid('A5', 1, 0.36);
  const instDone = beatEnd('A5', 1) - 6;

  const SPIN = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';
  const spinner = (from: number, to: number): TermStep[] => {
    const out: TermStep[] = [];
    for (let f = from, i = 0; f < to; f += 3, i++) out.push({kind: 'out', lines: [{t: SPIN[i % SPIN.length], c: K.text}], from: f, until: Math.min(f + 3, to)});
    return out;
  };

  const TERM: TermStep[] = [
    {kind: 'cmd', prompt: P0, text: 'node -v', show: 0, typeFrom: nodeV.from, typeTo: nodeV.to, enter: nodeEnter},
    {kind: 'out', lines: ['v22.17.0'], from: nodeEnter + 4},
    {kind: 'cmd', prompt: P0, text: 'npm create vite@latest', show: nodeEnter + 10, typeFrom: cva.from, typeTo: cva.to, enter: cvaEnter},
    ...spinner(cvaEnter + 2, cvaEnter + 20),
    {kind: 'out', lines: ['Need to install the following packages:', 'create-vite@9.4.1'], from: cvaEnter + 20},
    {kind: 'cmd', prompt: 'Ok to proceed? (y) ', text: 'y', show: cvaEnter + 22, typeFrom: yesY.from, typeTo: yesY.to, enter: yEnter},
    {kind: 'out', lines: ['', '', '> npx', '> cva', '', '', {t: 'create-vite v9.4.1', c: K.cyan}, '', '', 'To create in one go, run: create-vite <DIRECTORY> --no-interactive --template <TEMPLATE>', ''], from: yEnter + 18},
    // Project name (text prompt): the grey default disappears when typing starts
    {kind: 'out', lines: [BAR(GREY), ask('Project name:')], from: yEnter + 20, until: nameEnter},
    {kind: 'out', lines: [seg([['│', K.cyan], ['  '], ['vite-project', K.dim, true]])], from: yEnter + 20, until: nameT.from},
    {kind: 'cmd', prompt: '│  ', promptColor: K.cyan, text: 'tasklane', show: nameT.from, typeFrom: nameT.from, typeTo: nameT.to, enter: nameEnter, until: nameEnter},
    {kind: 'out', lines: [{t: '└', c: K.cyan}], from: yEnter + 20, until: nameEnter},
    {kind: 'out', lines: done('Project name:', 'tasklane'), from: nameEnter},
    // Framework menu: the dot moves down twice to React
    {kind: 'out', lines: [BAR(GREY), ask('Select a framework:'), ...menu(FRAMEWORKS, 0), HINT, {t: '└', c: K.cyan}], from: nameEnter + 1, until: fwDown1},
    {kind: 'out', lines: [BAR(GREY), ask('Select a framework:'), ...menu(FRAMEWORKS, 1), HINT, {t: '└', c: K.cyan}], from: fwDown1, until: fwDown2},
    {kind: 'out', lines: [BAR(GREY), ask('Select a framework:'), ...menu(FRAMEWORKS, 2), HINT, {t: '└', c: K.cyan}], from: fwDown2, until: fwEnter},
    {kind: 'out', lines: done('Select a framework:', 'React'), from: fwEnter},
    {kind: 'out', lines: [BAR(GREY), ask('Select a variant:'), ...menu(VARIANTS, 0), HINT, {t: '└', c: K.cyan}], from: fwEnter + 1, until: varEnter},
    {kind: 'out', lines: done('Select a variant:', 'TypeScript'), from: varEnter},
    {kind: 'out', lines: [BAR(GREY), ask('Which linter to use?'), ...menu([['Oxlint', K.text], ['ESLint', K.text]], 0), HINT, {t: '└', c: K.cyan}], from: varEnter + 1, until: lintEnter},
    {kind: 'out', lines: done('Which linter to use?', 'Oxlint'), from: lintEnter},
    {kind: 'out', lines: [BAR(GREY), ask('Add Vite DevTools?'), ...menu([['No', K.text], ['Yes', K.text]], 0), HINT, {t: '└', c: K.cyan}], from: lintEnter + 1, until: dtEnter},
    {kind: 'out', lines: done('Add Vite DevTools?', 'No'), from: dtEnter},
    {kind: 'out', lines: [BAR(GREY), ask('Install with npm and start now?'), seg([['│', K.cyan], ['  '], ['●', K.ok], [' Yes / '], ['○', K.dim, true], [' No', K.dim, true]]), {t: '└', c: K.cyan}], from: dtEnter + 1, until: startRight},
    {kind: 'out', lines: [BAR(GREY), ask('Install with npm and start now?'), seg([['│', K.cyan], ['  '], ['○', K.dim, true], [' Yes', K.dim, true], [' / '], ['●', K.ok], [' No']]), {t: '└', c: K.cyan}], from: startRight, until: startEnter},
    {kind: 'out', lines: done('Install with npm and start now?', 'No'), from: startEnter},
    // npm's own "New major version of npm available" notice after this is left out (machine-specific, unrelated; NOTES.md)
    {kind: 'out', lines: [BAR(GREY), seg([['◇', K.ok], ['  Scaffolding project in ~/projects/tasklane...']]), BAR(GREY), seg([['└', GREY], ['  Done. Now run:']]), '', '  cd tasklane', '  npm install', '  npm run dev', ''], from: startEnter + 3},
    {kind: 'cmd', prompt: P0, text: 'cd tasklane', show: startEnter + 10, typeFrom: cdT.from, typeTo: cdT.to, enter: cdEnter},
    {kind: 'cmd', prompt: P1, text: 'npm install', show: cdEnter + 3, typeFrom: instT.from, typeTo: instT.to, enter: instEnter},
    ...spinner(instEnter + 2, instDone),
    {kind: 'out', lines: ['', 'added 28 packages, and audited 29 packages in 25s', '', '9 packages are looking for funding', '  run `npm fund` for details', '', 'found 0 vulnerabilities'], from: instDone},
    {kind: 'cmd', prompt: P1, text: '', show: instDone + 4, typeFrom: 1e9, typeTo: 1e9, enter: 1e9},
  ];
  const TERM_FOCUS: Span<string | string[]>[] = [
    {from: nodeEnter + 8, to: at('A3', 0), v: 'v22.17.0'},
    {from: at('A3', 1), to: at('A3', 2), v: '=~/projects $'},
    {from: at('A4', 2), to: at('A5', 0), v: ['=cd tasklane', '=npm install', '=npm run dev']},
    {from: cdEnter + 4, to: at('A5', 1), v: '=' + P1},
    {from: at('A5', 2), to: at('B1', 0), v: 'found 0 vulnerabilities'},
  ];

  // ---------- the editor's built-in terminal (B2): npm run dev; vite clears the screen and prints its banner
  const dev = typeSpan(mid('B2', 1, 0.5), 11, mid('B2', 1, 0.82));
  const devEnter = mid('B2', 1, 0.9);
  const PANEL: TermStep[] = [
    {kind: 'cmd', prompt: P1, text: 'npm run dev', show: 0, typeFrom: dev.from, typeTo: dev.to, enter: devEnter},
    {kind: 'out', lines: ['', '> tasklane@0.0.0 dev', '> vite', ''], from: devEnter + 4},
    {kind: 'clear', at: devEnter + 18, count: 999},
    {
      kind: 'out',
      lines: [
        '',
        seg([['  '], ['VITE', K.ok], [' v8.4.4', K.ok], ['  '], ['ready in ', K.dim, true], ['328'], [' ms', K.dim, true]]),
        '',
        seg([['  '], ['➜', K.ok], ['  '], ['Local'], [':   '], ['http://localhost:5173/', K.cyan]]),
        seg([['  '], ['➜', K.ok, true], ['  '], ['Network', K.text, true], [': use ', K.dim, true], ['--host', K.text, true], [' to expose', K.dim, true]]),
        seg([['  '], ['➜', K.ok, true], ['  '], ['press ', K.dim, true], ['h + enter', K.text, true], [' to show help', K.dim, true]]),
      ],
      from: devEnter + 18,
    },
  ];
  const PANEL_FOCUS: Span<string>[] = [
    {from: at('B2', 1), to: dev.from, v: '=' + P1},
    {from: at('B2', 2), to: at('B2', 4), v: 'VITE v8.4.4'},
    {from: at('B2', 4), to: at('C1', 0), v: 'Local:'},
  ];

  // =====================================================================================================================
  // src/App.tsx: select all + delete the template, then typed stages that end on each real step file
  // =====================================================================================================================
  const builder = (base: string) => {
    let text = base;
    const list: Stage[] = [];
    const add = (anchor: string | number, ins: string, typeFrom: number, latest: number, opt: {before?: boolean} = {}) => {
      const pos = typeof anchor === 'number' ? anchor : insertAt(text, anchor, '', opt);
      const t = typeSpan(typeFrom, ins.replace(/\n */g, '\n').length, latest);
      const s: Stage = {at: pos, ins, typeFrom: t.from, typeTo: t.to};
      list.push(s);
      text = applyStage(text, s);
      return s;
    };
    const sel = (from: number, len: number, selectFrom: number, selectTo: number, deleteAt: number) => {
      const s: Stage = {at: from, del: len, ins: '', selectFrom, selectTo, deleteAt, typeFrom: deleteAt, typeTo: deleteAt + 1};
      list.push(s);
      text = applyStage(text, s);
    };
    return {add, sel, list, text: () => text};
  };
  const MAX_CPS = 26; // FORMAT-CODEALONG.md §3: never faster than ~25 characters a second
  const checkSpeed = (stages: Stage[]) => {
    for (const s of stages) {
      const n = s.ins.replace(/\n */g, '\n').length;
      if (n > 2 && (n / Math.max(1, s.typeTo - s.typeFrom)) * 30 > MAX_CPS) throw new Error(`V01CA: typing "${s.ins.slice(0, 24)}…" is faster than ${MAX_CPS} chars/s; give the beat more words`);
    }
  };
  const E = (id: string, b: number) => beatEnd(id, b) - 4;
  const app = builder(APP_TEMPLATE);
  app.sel(0, APP_TEMPLATE.length, mid('D1', 2, 0.55), mid('D1', 2, 0.75), mid('D1', 2, 0.88));
  // Part 2: App, Board (s1)
  app.add(0, 'export default function App() {\n', mid('D2', 0, 0.2), E('D2', 0));
  app.add(app.text().length, '  return <Board />\n}\n', mid('D2', 2, 0.35), E('D2', 2));
  app.add(app.text().length, '\nfunction Board() {\n', mid('D2B', 2, 0.45), E('D2B', 2));
  // G8 r1: staged with the voice: "Type return and an opening round bracket" (4:34.6), "Inside, a main tag" (4:40.4), "and an H one" (~4:42.6)
  app.add(app.text().length, '  return (\n', mid('D3', 0, 0.03), mid('D3', 0, 0.4));
  app.add(app.text().length, '    <main>\n', mid('D3', 0, 0.5), mid('D3', 0, 0.62));
  app.add(app.text().length, '      <h1>Tasklane</h1>\n', mid('D3', 0, 0.67), E('D3', 0));
  app.add(app.text().length, '    </main>\n  )\n}\n', mid('D3', 1, 0.3), E('D3', 1));
  const save1 = mid('D3', 2, 0.8);
  checkStages(APP_TEMPLATE, app.list, APP_S1, 'App.tsx (s1)');
  // TaskList, TaskCard, then TaskList inside Board (s2)
  const s2First = app.list.length;
  app.add(app.text().length, '\nfunction TaskList() {\n', mid('D5', 0, 0.62), E('D5', 0));
  app.add(app.text().length, '  return (\n    <ul>\n', mid('D5', 1, 0.3), E('D5', 1));
  app.add(app.text().length, '      <TaskCard title="Write the plan" />\n', mid('D5', 2, 0.3), E('D5', 2));
  app.add(app.text().length, '      <TaskCard title="Build the demo" />\n      <TaskCard title="Record the video" />\n    </ul>\n  )\n}\n', mid('D5B', 1, 0.05), E('D5B', 1));
  app.add(app.text().length, '\nfunction TaskCard({ title }', mid('D6', 0, 0.35), E('D6', 0));
  app.add(app.text().length, ': { title: string }) {\n', mid('D6', 1, 0.33), mid('D6', 1, 0.52)); // G8 r1: at "Then type a colon" (6:07.48)
  app.add(app.text().length, '  return <li>{title}</li>\n}\n', mid('D6', 2, 0.05), mid('D6', 2, 0.5));
  app.add('      <h1>Tasklane</h1>', '\n      <TaskList />', mid('D7', 0, 0.55), E('D7', 0));
  const save2 = mid('D7', 1, 0.1);
  checkStages(APP_TEMPLATE, app.list, APP_S2, 'App.tsx (s2)');
  // Part 3: state and the like button (s3)
  const s3First = app.list.length;
  app.add(0, "import { useState } from 'react'\n\n", mid('E1', 2, 0.08), mid('E1', 2, 0.6));
  app.add('function Board() {', '\n  const [likes, setLikes] = useState(0)', mid('E2', 0, 0.12), E('E2', 0));
  app.add('      <h1>Tasklane</h1>', '\n      <button onClick={', mid('E2B', 0, 0.3), E('E2B', 0));
  app.add('<button onClick={', '() =>', mid('E2B', 1, 0.12), mid('E2B', 1, 0.45));
  app.add('<button onClick={() =>', ' setLikes(likes + 1)}>', mid('E2B', 2, 0.1), mid('E2B', 2, 0.85));
  app.add('setLikes(likes + 1)}>', '\n        Likes: {likes}\n      </button>', mid('E2B', 3, 0.45), E('E2B', 3));
  const save3 = mid('E3', 0, 0.12);
  checkStages(APP_TEMPLATE, app.list, APP_S3, 'App.tsx (s3)');
  // console.log in each component (s4)
  const s4First = app.list.length;
  app.add('function Board() {', "\n  console.log('Board rendered')", mid('E4', 0, 0.55), E('E4', 0));
  app.add('function TaskList() {', "\n  console.log('TaskList rendered')", mid('E4', 1, 0.6), E('E4', 1));
  app.add('function TaskCard({ title }: { title: string }) {', "\n  console.log('TaskCard rendered:', title)", mid('E4', 2, 0.05), mid('E4', 2, 0.78));
  const save4 = mid('E4', 2, 0.9);
  checkStages(APP_TEMPLATE, app.list, APP_S4, 'App.tsx (s4)');
  // Part 4: a note box in each card (s5)
  const s5First = app.list.length;
  app.add('  return <li>{title}', ' <input placeholder="Note" />', mid('F1', 2, 0.1), mid('F1', 2, 0.6));
  const save5 = mid('F1', 3, 0.2);
  checkStages(APP_TEMPLATE, app.list, APP_S5, 'App.tsx (s5)');
  // E01 only (hasG): type the experiment (lessons/E01/steps/c1-peek), save; later delete it piece by piece, back to s5, save
  const G = hasG
    ? (() => {
        const first = app.list.length;
        app.add('function Board() {', "\n  const btn = document.querySelector('button')", mid('G1', 1, 0.3), mid('G1', 1, 0.8));
        app.add("console.log('Board rendered", ', page:', mid('G1', 2, 0.36), mid('G1', 2, 0.52));
        app.add("console.log('Board rendered, page:'", ', btn?.textContent', mid('G1', 2, 0.7), E('G1', 2));
        const saveP = mid('G1', 3, 0.42);
        checkStages(APP_TEMPLATE, app.list, APP_PEEK, 'App.tsx (E01 experiment, lessons/E01/steps/c1-peek)');
        const delFirst = app.list.length;
        const cut = (piece: string, a: number, b: number, d: number) => {
          const i = app.text().indexOf(piece);
          if (i < 0 || app.text().indexOf(piece, i + 1) >= 0) throw new Error(`V01CA (E01): "${piece}" not found once`);
          app.sel(i, piece.length, a, b, d);
        };
        cut("\n  const btn = document.querySelector('button')", mid('G4', 0, 0.2), mid('G4', 0, 0.3), mid('G4', 0, 0.34));
        cut(', btn?.textContent', mid('G4', 0, 0.44), mid('G4', 0, 0.49), mid('G4', 0, 0.52));
        cut(', page:', mid('G4', 0, 0.55), mid('G4', 0, 0.59), mid('G4', 0, 0.62));
        const saveB = mid('G4', 0, 0.66);
        checkStages(APP_TEMPLATE, app.list, APP_S5, 'App.tsx (E01: experiment removed, back to s5)');
        return {first, saveP, delFirst, saveB};
      })()
    : null;
  const APP_STAGES = app.list;
  checkSpeed(APP_STAGES);

  const appView = (f: number) => stagesAt(APP_TEMPLATE, APP_STAGES, f);
  const lineIn = (text: string, needle: string) => {
    const i = text.indexOf(needle);
    if (i < 0) throw new Error(`V01CA: "${needle}" not in App.tsx at that moment`);
    return text.slice(0, i).split('\n').length; // 1-based
  };
  /** The line (1-based) holding `needle` in App.tsx as it is at frame f. */
  const L = (f: number, needle: string) => lineIn(appView(f).text, needle);
  const one = (f: number, needle: string): [number, number] => [L(f, needle), L(f, needle)];

  // ---------- scrolling: keep the line being typed in view (split editor shows ~17 rows), plus a few chosen views
  const ROWS = 17;
  const SCROLL: [number, number][] = (() => {
    const keys: [number, number][] = [[0, 0]];
    let top = 0;
    let text = APP_TEMPLATE;
    for (const s of APP_STAGES) {
      const line = text.slice(0, s.at).split('\n').length - 1; // 0-based line where typing starts
      const endLine = line + s.ins.split('\n').length - 1;
      if (s.del) {
        keys.push([s.deleteAt ?? s.typeFrom, 0]);
        top = 0;
      } else if (line < top + 1 || endLine > top + ROWS - 3) {
        top = Math.max(0, Math.min(line - 3, endLine - ROWS + 4));
        keys.push([s.typeFrom - 10, top]);
      }
      text = applyStage(text, s);
    }
    return keys;
  })();
  // chosen views: the whole small file while talking about it (after the stage-driven keys, by frame)
  const SCROLL_ALL: [number, number][] = ([...SCROLL, [at("D7", 2), 0], [at("E7", 1), 6], [at("F1", 1), 21], [at("Z1", 0), 6], ...(hasG ? [[at('G1', 0) + 10, 0]] : [])] as [number, number][]).sort((a, b) => a[0] - b[0]);

  const CODE_FOCUS: Span<[number, number]>[] = [
    {from: at('D1', 1), to: at('D1', 2), v: [7, 7]},
    {from: at('D2', 1), to: at('D2', 2), v: [1, 1]},
    {from: at('D2B', 0), to: at('D2B', 2), v: [2, 2]},
    {from: at('D5B', 0), to: at('D5B', 1), v: one(at('D5B', 0), '<TaskCard title="Write the plan"')},
    {from: mid('D6', 1, 0.55), to: at('D6', 2), v: one(mid('D6', 1, 0.55), 'function TaskCard')},
    {from: mid('D6', 2, 0.6), to: at('D7', 0), v: one(mid('D6', 2, 0.6), 'return <li>')},
    {from: at('E2', 1), to: at('E2B', 0), v: one(at('E2', 1), 'const [likes')},
    {from: mid('E2B', 2, 0.9), to: at('E2B', 3), v: one(mid('E2B', 2, 0.9), '<button onClick')},
    {from: at('Z1', 1), to: inE01 ? at('Z1', 1) : at('Z1', 2), v: [L(at('Z1', 1), 'function Board'), L(at('Z1', 1), 'const [likes')]}, // E01: none (the console is the focus)
    {from: at('E7', 1), to: at('E7', 2), v: one(at('E7', 1), '<button onClick')},
    ...(G ? [{from: at('G3', 2), to: beatEnd('G3', 2), v: [L(at('G3', 2), 'const btn'), L(at('G3', 2), "console.log('Board rendered, page")] as [number, number]}] : []), // E01: the experiment
  ];

  // =====================================================================================================================
  // File tree, tabs
  // =====================================================================================================================
  const folderOpened = mid('B1', 1, 0.5);
  const srcOpen = mid('B1', 2, 0.42);
  const appClick = mid('B1', 2, 0.85);
  const tree = (f: number): TreeItem[] => [
    {name: 'node_modules', path: 'node_modules', depth: 0, dir: true},
    {name: 'public', path: 'public', depth: 0, dir: true},
    {name: 'src', path: 'src', depth: 0, dir: true, open: f >= srcOpen},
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
  const TREE_FOCUS: Span<string>[] = [{from: at('B1', 2), to: appClick - 4, v: 'src'}];
  const SIDE_X = ED_FULL.x + 1;
  const SIDE_Y = ED_FULL.y + 44;
  const rowCenter = (items: TreeItem[], path: string) => {
    const r = rowOf(items, path);
    const it = items.find((x) => x.path === path)!;
    return {x: SIDE_X + 8 + 14 + it.depth * 26 + 28 + (it.dir ? 0 : 34) + 30, y: SIDE_Y + treeRowY(r) + SIZE.treeRow / 2};
  };

  const DIRTY: [number, number][] = [
    [APP_STAGES[0].selectFrom ?? 0, save1],
    [APP_STAGES[s2First].typeFrom, save2],
    [APP_STAGES[s3First].typeFrom, save3],
    [APP_STAGES[s4First].typeFrom, save4],
    [APP_STAGES[s5First].typeFrom, save5],
    ...(G ? ([[APP_STAGES[G.first].typeFrom, G.saveP], [APP_STAGES[G.delFirst].selectFrom ?? 0, G.saveB]] as [number, number][]) : []),
  ];
  const isDirty = (f: number) => DIRTY.some(([a, b]) => f >= a && f < b);
  // G8 r1: no editor caret while we work in the browser (typing the URL, clicking, the console); it comes back when typing resumes
  const caretHidden = (f: number) =>
    (f >= at('C1', 1) && f < (APP_STAGES[0].selectFrom ?? 0)) ||
    (f >= at('E3', 1) && f < APP_STAGES[s4First].typeFrom) ||
    (f >= at('E5', 0) && f < APP_STAGES[s5First].typeFrom) ||
    (f >= at('F2', 0) && !(G && ((f >= at('G1', 1) && f < G.saveP) || (f >= at('G4', 0) && f < G.saveB))));
  const TAB_FOCUS: Span<boolean>[] = [
    {from: at('D3', 2), to: save1 + 20, v: true},
    {from: at('D4', 2), to: at('D5', 0), v: true},
  ];

  // =====================================================================================================================
  // Browser: real screenshots, cropped to the content column; the console docked under the page from E5
  // =====================================================================================================================
  const VIEW_TEMPLATE: Rect = {x: 420, y: 0, w: 440, h: 450}; // hero column only: logo, Get started, count button
  const VIEW_PAGE: Rect = V01CA_VIEW_PAGE; // our pages: body text ≈ 36 px on screen
  const SHOT = (n: string) => `lessons/V01CA/${n}.png`;

  const url = typeSpan(mid('C1', 1, 0.15), 14, mid('C1', 1, 0.8));
  const urlEnter = mid('C1', 1, 0.9);
  const pageLoad = at('C1', 3) + 4;
  const click1 = mid('E3', 1, 0.45);
  const consoleOpen = mid('E5', 0, 0.75);
  const clear1 = mid('E5', 1, 0.62);
  const click2 = mid('E6', 0, 0.55);
  const clear2 = mid('F2', 0, 0.22);
  const noteClick = mid('F2', 0, 0.55);
  const noteTyped = typeSpan(mid('F2', 0, 0.62), 10, beatEnd('F2', 0) - 2);
  const click3 = mid('F3', 0, 0.55);
  // E01 only (hasG): the clicks and clears of G and H; hBack = the dock shows the console again (inside E01's diagram 1J1)
  const gClear1 = G ? mid('G2', 0, 0.55) : 0;
  const gClick = G ? mid('G3', 0, 0.55) : 0;
  const gClear2 = G ? Math.max(mid('G4', 0, 0.92), G.saveB + 12 + 32) : 0; // G8 r3 S5: the save's console stays ~1 s
  const hTab = G ? mid('H1', 0, 0.82) : 0;
  const hClick = G ? mid('H1', 2, 0.68) : 0;
  const hReplay = G ? mid('H2', 1, E01_REPLAY.frac) : 0;
  const hBack = G ? mid('Z1', 0, 0.4) : 0; // G8 r3 M2: "Switch DevTools back to the Console tab" (E01 1Z1 b0): the click
  const E1SHOT = (n: string) => `lessons/E01/${n}.png`;

  const SHOTS: [number, string, Rect][] = [
    [pageLoad, SHOT('ca-template'), VIEW_TEMPLATE],
    [save1 + 15, SHOT('ca-s1-board'), VIEW_PAGE],
    [save2 + 15, SHOT('ca-s2-cards'), VIEW_PAGE],
    [save3 + 15, SHOT('ca-s3-likes'), VIEW_PAGE],
    [click1 + 5, SHOT('ca-s3-click1'), VIEW_PAGE],
    [save4 + 15, SHOT('ca-s4-saved'), VIEW_PAGE],
    [click2 + 5, SHOT('ca-s4-click'), VIEW_PAGE],
    [save5 + 15, SHOT('ca-s5-saved'), VIEW_PAGE],
    [noteTyped.to, SHOT('ca-s5-typed'), VIEW_PAGE],
    [click3 + 5, SHOT('ca-s5-click'), VIEW_PAGE],
    ...(G
      ? ([
          [G.saveP + 15, E1SHOT('e1c-peek-saved'), VIEW_PAGE],
          [gClick + 5, E1SHOT('e1c-peek-click'), VIEW_PAGE],
          [G.saveB + 15, E1SHOT('e1c-back-saved'), VIEW_PAGE],
          [hClick + 5, E1SHOT('e1c-flash-click'), VIEW_PAGE],
          // G8 r3 S3: the replay replays the page too: Likes: 4 (the page just before that click) until the replayed flash
          [hReplay, E1SHOT('e1c-back-saved'), VIEW_PAGE],
          [hReplay + 15 + Math.round((3 * 266 * 30) / 1000), E1SHOT('e1c-flash-click'), VIEW_PAGE],
        ] as [number, string, Rect][])
      : []),
  ];
  const shotState = (f: number) => {
    let i = -1;
    for (let k = 0; k < SHOTS.length; k++) if (f >= SHOTS[k][0]) i = k;
    if (i < 0) return {shot: null, view: VIEW_TEMPLATE};
    const [t, src, view] = SHOTS[i];
    const prev = i > 0 ? SHOTS[i - 1] : null;
    return {shot: src, view, swapAt: t, prevShot: prev ? prev[1] : null, prevView: prev ? prev[2] : undefined};
  };

  // ---------- the console: rows from the REAL captured messages (Chrome grouping), newest rows kept in view
  const CONSOLE_H = 432;
  const consoleH = (f: number) => CONSOLE_H * (1 - Math.pow(1 - prog(f, consoleOpen, consoleOpen + 12), 3));
  const CLEARED: ConsoleRow = {text: 'Console was cleared', count: 1, cleared: true};
  // What Chrome keeps from page load (C1) to the first open: the info line, then fast refresh's logs from the s4 save
  const BEFORE_OPEN = groupConsole([...CONSOLE['ca-template'], ...CONSOLE['ca-s1-board'], ...CONSOLE['ca-s2-cards'], ...CONSOLE['ca-s3-likes'], ...CONSOLE['ca-s4-saved']]);
  const AFTER_CLICK2 = [CLEARED, ...groupConsole(CONSOLE['ca-s4-click'])];
  const AFTER_SAVE5 = [...AFTER_CLICK2, ...groupConsole(CONSOLE['ca-s5-saved'])];
  const AFTER_CLICK3 = [CLEARED, ...groupConsole(CONSOLE['ca-s5-click'])];
  const GE = (n: string) => {
    if (!CONSOLE_E01[n]) throw new Error(`V01CA (E01): no captured console for ${n}`);
    return groupConsole(CONSOLE_E01[n]);
  };
  const E_PEEK_SAVED = [...AFTER_CLICK3, ...GE('e1c-peek-saved')];
  const E_PEEK_CLICK = [CLEARED, ...GE('e1c-peek-click')];
  const E_BACK_SAVED = [...E_PEEK_CLICK, ...GE('e1c-back-saved')];
  const E_H_CLICK = [CLEARED, ...GE('e1c-flash-click')];
  const consoleRows = (f: number): ConsoleRow[] => {
    if (G) {
      if (f >= hClick + 4) return E_H_CLICK;
      if (f >= gClear2) return [CLEARED];
      if (f >= G.saveB + 12) return E_BACK_SAVED;
      if (f >= gClick + 4) return E_PEEK_CLICK;
      if (f >= gClear1) return [CLEARED];
      if (f >= G.saveP + 12) return E_PEEK_SAVED;
    }
    if (f >= click3 + 4) return AFTER_CLICK3;
    if (f >= clear2) return [CLEARED];
    if (f >= save5 + 12) return AFTER_SAVE5;
    if (f >= click2 + 4) return AFTER_CLICK2;
    if (f >= clear1) return [CLEARED];
    return BEFORE_OPEN;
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
  const CONSOLE_FOCUS: Span<{rows?: [number, number]; badge?: number}>[] = [
    {from: mid('E7', 0, 0.35), to: at('E7', 1), v: {rows: [1, 5]}}, // G8 r1: "React calls your component functions" (9:34.7): these rows
    {from: at('E6', 1), to: at('E6', 2), v: {rows: [1, 5]}},
    {from: at('E6', 2), to: at('E6', 3), v: {badge: 1}},
    {from: at('E7', 2), to: at('E7', 3), v: {rows: [1, 5]}},
    {from: mid('F3', 1, 0.5), to: at('F3', 2), v: {rows: [1, 5]}},
    {from: at('F4', 0) + 45, to: mid('F4', 0, 0.45), v: {rows: [1, 5]}}, // Render is…
    inE01 ? {from: mid('Z1', 1, 0.35), to: at('Z1', 2), v: {rows: [1, 5]}} : {from: at('Z1', 2), to: mid('Z1', 2, 0.55), v: {rows: [1, 5]}},
    ...(G
      ? [
          {from: G.saveP + 14, to: at('G2', 0), v: {rows: [AFTER_CLICK3.length, AFTER_CLICK3.length] as [number, number]}}, // "Board rendered, page: Likes: 3"
          {from: mid('G3', 1, 0.45), to: at('G3', 2), v: {rows: [1, 1] as [number, number]}}, // the click's: still "Likes: 3"
        ]
      : []),
  ];

  const inBrowser = (view: Rect, x: number, y: number, cH: number) => {
    const p = shotToWindow(BR_SPLIT.w, BR_SPLIT.h, view, x, y, cH, true);
    return {x: BR_SPLIT.x + p.x, y: BR_SPLIT.y + p.y};
  };
  const BROWSER_FOCUS: Span<Rect>[] = [
    {from: at('D4', 0) + 10, to: at('D4', 1), v: {x: 532, y: 20, w: 216, h: 54}}, // the heading
    {from: save2 + 24, to: at('D7', 2), v: {x: 584, y: 89, w: 152, h: 78}}, // three list items
    {from: save3 + 24, to: at('E3', 1), v: {x: 603, y: 90, w: 74, h: 28}}, // the button
    {from: at('E7', 3), to: at('F1', 0), v: {x: 480, y: 14, w: 360, h: 206}}, // the page
    {from: at('F2', 1), to: at('F2', 2), v: {x: 645, y: 135, w: 149, h: 27}}, // the note box
    {from: at('F3', 1), to: mid('F3', 1, 0.5), v: {x: 645, y: 135, w: 149, h: 27}},
    {from: at('F3', 2), to: at('F3', 3), v: {x: 603, y: 90, w: 74, h: 28}},
    {from: at('F3', 3), to: at('F4', 0), v: {x: 645, y: 135, w: 149, h: 27}},
    {from: mid('F4', 0, 0.45), to: hasG ? at('G1', 0) : at('Z1', 0), v: {x: 603, y: 90, w: 74, h: 28}}, // Commit is…: the button
    ...(G
      ? [
          {from: at('G3', 1), to: mid('G3', 1, 0.45), v: {x: 603, y: 90, w: 74, h: 28}}, // "The page now says four"
          {from: hReplay + E01_REPLAY.frames - 12, to: scene('H2').from + scene('H2').dur, v: {x: 645, y: 135, w: 149, h: 27}}, // "the note is still there"
        ]
      : []),
    ...(inE01 ? [{from: mid('Z1', 2, 0.15), to: mid('Z1', 2, 0.62), v: {x: 603, y: 90, w: 74, h: 28}}] : []), // E01: the number on the button
    {from: mid('Z1', 2, inE01 ? 0.7 : 0.55), to: at('Z1', 3), v: {x: 645, y: 135, w: 149, h: 27}}, // the note box
  ];
  const urlFocusSpans: Span<boolean>[] = [{from: at('C1', 2), to: at('C1', 3), v: true}, ...(inE01 ? [] : [{from: at('Z1', 0), to: at('Z1', 1), v: true}])]; // E01: its 1Z1 b0 is the switch back to the Console tab
  const urlAt = (f: number) => {
    if (f < url.from) return '';
    if (f < url.to + 1) return 'localhost:5173'.slice(0, Math.round(14 * prog(f, url.from, url.to)));
    return 'localhost:5173';
  };

  // =====================================================================================================================
  // The mouse pointer
  // =====================================================================================================================
  const T0 = {x: TERM_R.x, y: TERM_R.y};
  const treeAtB1 = tree(appClick);
  const btnAt = (cH: number) => inBrowser(VIEW_PAGE, 640, 104, cH);
  const noteAt = inBrowser(VIEW_PAGE, 700, 148, CONSOLE_H);
  const REST = {x: 1780, y: 340}; // empty page area right of the button: the pointer waits here, never over text
  const clearBtn = {x: BR_SPLIT.x + 30, y: BR_SPLIT.y + BR_SPLIT.h - CONSOLE_H + CONSOLE_TABS_H + CONSOLE_BAR_H / 2};
  const elemTab = {x: BR_SPLIT.x + 66, y: BR_SPLIT.y + BR_SPLIT.h - CONSOLE_H + CONSOLE_TABS_H / 2}; // the kit console's "Elements" tab (E01)
  const dtS = BR_SPLIT.w / DT_SHOT.w; // the real Elements panel's scale: its "Console" tab sits at shot x ≈ 172 (E01 1Z1)
  const consoleTab = {x: BR_SPLIT.x + 172 * dtS, y: BR_SPLIT.y + BR_SPLIT.h - CONSOLE_H + (DT_TABS_H * dtS) / 2};
  const POINTER: PointerMove[] = [
    // the opening: the pointer drifts while the first terms are explained (never a still screen for long)
    {at: 6, x: 1640, y: 930, dur: 1},
    {at: at('A1', 0) + 12, x: 1180, y: 640, dur: 150},
    {at: at('A1', 1) + 6, x: T0.x + 760, y: T0.y + 330, dur: 100},
    {at: at('A1', 2) + 6, x: T0.x + 640, y: T0.y + 260, dur: 50, click: true},
    {at: at('A2', 0) + 6, x: T0.x + 120, y: T0.y + 120, dur: 70},
    {at: mid('A2', 0, 0.45), x: T0.x + 520, y: T0.y + 124, dur: 110},
    {at: at('A2', 1) + 4, x: 1560, y: 760, dur: 140},
    {at: at('A2', 2), x: 1560, y: 760, dur: 1, hide: true},
    // B1: open App.tsx from the tree
    {at: at('B1', 2), x: 1100, y: 640, dur: 1},
    {at: at('B1', 2) + 2, x: rowCenter(treeAtB1, 'src/App.tsx').x, y: rowCenter(treeAtB1, 'src/App.tsx').y, dur: appClick - at('B1', 2) - 4, click: true},
    {at: appClick + 16, x: rowCenter(treeAtB1, 'src/App.tsx').x, y: rowCenter(treeAtB1, 'src/App.tsx').y, dur: 1, hide: true}, // G8 r1: hide after the click ring, never over the code
    // E3: click the like button
    {at: at('E3', 1), x: 1700, y: 760, dur: 1},
    {at: at('E3', 1) + 2, x: btnAt(0).x + 4, y: btnAt(0).y + 6, dur: click1 - at('E3', 1) - 2, click: true},
    {at: click1 + 14, x: REST.x, y: REST.y, dur: 40},
    {at: click1 + 90, x: REST.x, y: REST.y, dur: 1, hide: true},
    // E5: the console's clear button, then wait near the button for the prediction
    {at: at('E5', 1) + 4, x: clearBtn.x + 4, y: clearBtn.y + 6, dur: clear1 - at('E5', 1) - 4, click: true},
    {at: clear1 + 16, x: REST.x, y: REST.y, dur: 40},
    // E6: click
    {at: at('E6', 0), x: btnAt(CONSOLE_H).x + 4, y: btnAt(CONSOLE_H).y + 6, dur: click2 - at('E6', 0), click: true},
    {at: click2 + 14, x: REST.x, y: REST.y, dur: 40},
    {at: click2 + 80, x: REST.x, y: REST.y, dur: 1, hide: true},
    // F2: clear again, click the first note box, type; wait near the button
    {at: at('F2', 0), x: 1700, y: 700, dur: 1},
    {at: at('F2', 0) + 2, x: clearBtn.x + 4, y: clearBtn.y + 6, dur: clear2 - at('F2', 0) - 2, click: true},
    {at: clear2 + 4, x: noteAt.x + 4, y: noteAt.y + 6, dur: noteClick - clear2 - 4, click: true},
    {at: noteTyped.to + 10, x: REST.x, y: REST.y, dur: 40},
    // F3: click
    {at: at('F3', 0), x: btnAt(CONSOLE_H).x + 4, y: btnAt(CONSOLE_H).y + 6, dur: click3 - at('F3', 0), click: true},
    {at: click3 + 14, x: REST.x, y: REST.y, dur: 40},
    {at: click3 + 80, x: REST.x, y: REST.y, dur: 1, hide: true},
    ...(G
      ? [
          // G2: clear; G3: click; G4: clear (E01)
          {at: at('G2', 0), x: 1700, y: 700, dur: 1},
          {at: at('G2', 0) + 2, x: clearBtn.x + 4, y: clearBtn.y + 6, dur: gClear1 - at('G2', 0) - 2, click: true},
          {at: gClear1 + 14, x: REST.x, y: REST.y, dur: 40},
          {at: at('G3', 0), x: btnAt(CONSOLE_H).x + 4, y: btnAt(CONSOLE_H).y + 6, dur: gClick - at('G3', 0), click: true},
          {at: gClick + 14, x: REST.x, y: REST.y, dur: 40},
          {at: gClick + 80, x: REST.x, y: REST.y, dur: 1, hide: true},
          {at: G.saveB + 2, x: 1700, y: 700, dur: 1},
          {at: G.saveB + 4, x: clearBtn.x + 4, y: clearBtn.y + 6, dur: gClear2 - G.saveB - 4, click: true},
          {at: gClear2 + 14, x: REST.x, y: REST.y, dur: 40},
          {at: gClear2 + 80, x: REST.x, y: REST.y, dur: 1, hide: true},
          // H1: the Elements tab, then Likes
          {at: at('H1', 0), x: 1700, y: 700, dur: 1},
          {at: at('H1', 0) + 2, x: elemTab.x, y: elemTab.y + 4, dur: hTab - at('H1', 0) - 2, click: true},
          {at: hTab + 3, x: REST.x, y: REST.y, dur: 30}, // off the tab strip at once: the real panel's tabs sit elsewhere
          {at: mid('H1', 2, 0.3), x: btnAt(CONSOLE_H).x + 4, y: btnAt(CONSOLE_H).y + 6, dur: hClick - mid('H1', 2, 0.3), click: true},
          {at: hClick + 14, x: REST.x, y: REST.y, dur: 40},
          {at: hClick + 80, x: REST.x, y: REST.y, dur: 1, hide: true},
          // 1Z1 b0 (G8 r3 M2): back to the Console tab, on the real panel's own tab strip
          {at: at('Z1', 0), x: 1700, y: 700, dur: 1},
          {at: at('Z1', 0) + 2, x: consoleTab.x, y: consoleTab.y + 4, dur: hBack - at('Z1', 0) - 2, click: true},
          {at: hBack + 14, x: REST.x, y: REST.y, dur: 40},
          {at: hBack + 80, x: REST.x, y: REST.y, dur: 1, hide: true},
        ]
      : []),
  ];

  // =====================================================================================================================
  // The one label
  // =====================================================================================================================
  const LABELS: Span<string>[] = [
    {from: at('A1', 2), to: at('A2', 0), v: 'Part 1 · Create and run the app'},
    {from: at('B1', 1), to: at('B1', 2), v: 'File → Open Folder… → tasklane'},
    {from: at('B2', 0), to: at('B2', 1), v: 'Ctrl + `   (backtick)'},
    {from: at('D1', 0), to: at('D1', 1), v: 'Part 2 · Build the board'},
    {from: at('D1', 2), to: at('D2', 0), v: '⌘ A   /   Ctrl + A'},
    {from: at('D3', 2), to: at('D4', 0), v: '⌘ S   /   Ctrl + S'},
    {from: at('E1', 0), to: at('E1', 1), v: 'Part 3 · A like button'},
    {from: at('E5', 0), to: at('E5', 1), v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
    {from: at('F1', 0), to: at('F1', 1), v: 'Part 4 · What the commit changes'},
  ];
  const labelAt = (f: number, keep?: (text: string) => boolean) => {
    const s = LABELS.find((x) => f >= x.from && f < x.to && (!keep || keep(x.v)));
    if (!s) return null;
    return {text: s.v, opacity: Math.min(fade(f, s.from, 8), 1 - fade(f, s.to - 8, 8))};
  };

  // ---------- E01 (hasG): the real Elements panel (lessons/E01/captures/e1c-dt-*): before the click, the 7 frames the burst
  // caught after it (ms after the click, from the capture log), then after; H2 replays the same frames at a third of the speed
  const DT = (n: string) => `lessons/E01/e1c-dt-${n}.png`;
  const FLASH_MS = [266, 477, 697, 913, 1125, 1330, 1527]; // capture run 4 (captures/e1c-browser.json notes)
  const ms = (x: number) => Math.round((x * 30) / 1000);
  const DT_FRAMES: DevToolsFrames = G
    ? [
        [0, DT('before')],
        ...FLASH_MS.map((t, i) => [hClick + ms(t), DT(`flash-${i + 1}`)] as [number, string]),
        [hClick + ms(1727), DT('after')],
        [hReplay, DT('before')],
        ...FLASH_MS.map((t, i) => [hReplay + 15 + ms(3 * t), DT(`flash-${i + 1}`)] as [number, string]),
        [hReplay + 15 + ms(3 * 1727), DT('after')],
      ]
    : [];
  const DT_FOCUS: Span<DevToolsBox>[] = G
    ? [
        {from: mid('H1', 1, 0.3), to: at('H1', 2), v: {x: 60, y: 140, w: 100, h: 48}}, // <button>, "Likes: ", "4"
        {from: at('H2', 0), to: at('H2', 1), v: {x: 70, y: 172, w: 26, h: 16}}, // "5"
      ]
    : [];
  const elementsShown = (f: number) => !!G && f >= hTab + 2 && f < hBack;
  // G8 r3 S2: zoom in on the button node for the live flash (from "Click Likes, and watch") through the replay, so the flash
  // reads on a phone; back out before the note box is outlined
  const zoomIn = G ? at('H1', 2) : 0;
  const zoomOut = G ? hReplay + E01_REPLAY.frames - 26 : 0;
  const dtZoom = (f: number) => {
    const p = Math.min(fade(f, zoomIn, 15), 1 - fade(f, zoomOut, 15));
    const e = 1 - Math.pow(1 - p, 3);
    return {z: 1 + 1.3 * e, cx: 97, cy: 150}; // at 2.3×: rows <h1> … <ul>, the <button> tag in full
  };

  const render = (f: number, keepLabel?: (text: string) => boolean, audio = true) => {
    const Lt = layoutAt(MODES, f);
    const lab = labelAt(f, keepLabel);
    const appOpen = f >= appClick;
    const view = appOpen ? appView(f) : null;
    const items = f >= folderOpened ? tree(f) : null;
    const bs = shotState(f);
    const cH = f >= consoleOpen ? consoleH(f) : 0;
    const cf = active(CONSOLE_FOCUS, f);
    const rows = visibleRows(consoleRows(f));
    const shift = consoleRows(f).length - rows.length; // focus indices are for the full list
    return (
      <Desk>
        {audio && !timing.provisional && <Audio src={staticFile('lessons/V01CA/voice.wav')} />}
        <Place s={Lt.term}>{(w, h) => <TerminalWindow title={f >= cdEnter ? '~/projects/tasklane' : '~/projects'} steps={TERM} f={f} w={w} h={h} focus={active(TERM_FOCUS, f)} />}</Place>
        <Place s={Lt.editor}>
          {(w, h) => (
            <EditorWindow
              w={w}
              h={h}
              f={f}
              project="tasklane"
              tree={items}
              treeReveal={Math.min(1, (f - folderOpened) / 12)}
              treeFocus={active(TREE_FOCUS, f)}
              sidebar={Lt.sidebar}
              tabs={appOpen ? [{path: 'src/App.tsx', name: 'App.tsx', dirty: isDirty(f)}] : []}
              activeTab={appOpen ? 'src/App.tsx' : undefined}
              tabFocus={!!active(TAB_FOCUS, f)}
              text={view ? view.text : undefined}
              lang="tsx"
              scrollTop={glide(SCROLL_ALL, f)}
              focus={active(CODE_FOCUS, f)}
              cursor={view && !caretHidden(f) ? view.cursor : null}
              selection={view ? view.selection : null}
              typing={!!view?.typing}
              panel={Lt.panel}
              panelSteps={PANEL}
              panelFocus={active(PANEL_FOCUS, f)}
              breadcrumb={appOpen ? 'src  ›  App.tsx' : undefined}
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
              tabTitle={f >= pageLoad ? 'tasklane' : 'New Tab'}
              url={urlAt(f)}
              typingUrl={f >= at('C1', 1) && f < urlEnter}
              urlFocus={!!active(urlFocusSpans, f)}
              shot={bs.shot}
              prevShot={bs.prevShot}
              prevView={bs.prevView}
              swapAt={bs.swapAt}
              view={bs.view}
              top
              focus={active(BROWSER_FOCUS, f) ?? null}
              consoleH={cH}
              consolePanel={
                elementsShown(f) ? (
                  <ElementsShotPanel w={w} h={CONSOLE_H} f={f} frames={DT_FRAMES} treeTop={92} focus={active(DT_FOCUS, f) ?? null} zoom={dtZoom(f)} />
                ) : (
                <ConsolePanel
                  w={w}
                  h={CONSOLE_H}
                  rows={rows}
                  focusRows={cf?.rows ? [cf.rows[0] - shift, cf.rows[1] - shift] : undefined}
                  badgeFocus={cf?.badge !== undefined ? cf.badge - shift : undefined}
                />
                )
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
 * frameMap: plays another frame of the timeline (E01's time-lapse of the setup, A1–C1, at about 10×).
 */
export type V01CAProps = {timing?: Timing; keepLabel?: (text: string) => boolean, frameMap?: (f: number) => number};
export const V01CA: React.FC<V01CAProps> = ({timing, keepLabel, frameMap}) => {
  const raw = useCurrentFrame();
  return built(timing ?? DEFAULT_TIMING)(frameMap ? frameMap(raw) : raw, keepLabel, !timing);
};
