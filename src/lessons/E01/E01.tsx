/**
 * E01 · "How React renders": STANDALONE rebuild (owner 2026-12-25: every episode stands alone, with its own small app).
 * The app is "Road trip", a tiny playlist (lessons/E01/steps, made by make_steps.py): App → Playlist → SongList → 3 × Song,
 * one file (src/App.tsx) plus the template's main.tsx. Script: lessons/E01/script.json (source: script_src.py).
 * Format: production/FORMAT-CODEALONG.md. Kit: ../../codealong. The first build (V01CA + V02CA + V03CA as three chapters) is
 * archived in lessons/_archive/E01-v1/.
 *
 * Timing: ./timing.json (the voice builder's shape). Until the voice exists it is an ESTIMATE; every screen action sits on a
 * beat with at(scene, beat) / mid(scene, beat, fraction).
 * Facts: real screenshots (lessons/E01/captures/e01-*.png, Chrome 158, React 19.3.1, Vite 8.4.4) and the console drawn from
 * the REAL console messages of the same run (CONSOLE in app.gen.ts: per shot, the messages since the shot before); the
 * terminal panel shows the real `npm run lint` output (LINT). The code is the real step files (app.gen.ts); every save is
 * checked to end on its step file (checkStages), and no typing is faster than 26 characters a second (E01_SPEED).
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
  SIZE,
  Stage,
  Span,
  TermStep,
  TLine,
  TitleCard,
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
import {APP_CH1, APP_CH2, APP_END, APP_PEEK, APP_S1, APP_S2, APP_S4, APP_START, CONSOLE, LINT, MAIN_OFF, MAIN_ON, RECTS} from './app.gen';
import {CommitDiffDiagram, RenderTreeDiagram} from './Diagrams';

type Cap = {type: string; text: string};
export type E01Timing = {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
// makeE01: the whole episode as a function of its timing, so a trial (E01T) can reuse every screen action with other narration.
//   frac: optional word-share overrides, keyed "SCENE:beat:fraction" as written in the code below (e.g. "B4:0:0.7" -> 0.55);
//   voice: the static voice file, or null (the caller adds the audio). E01 itself passes no overrides: its output is unchanged.
//   opts (E01S sample): labels = replace a label's text; extra = more labels [scene, beat, from-fraction, to-fraction, text].
export type E01Opts = {labels?: Record<string, string>; extra?: [string, number, number, number, string][]};
export function makeE01(timingIn: unknown, voice: string | null, frac: Record<string, number> = {}, opts: E01Opts = {}) {
const timing = timingIn as E01Timing;
const TOTAL = timing.total;
const clock = makeClock(timing);
const {at, beatEnd} = clock;
const mid = (id: string, b: number, x: number) => clock.mid(id, b, frac[`${id}:${b}:${x}`] ?? x);
const scene = (id: string) => {
  const s = timing.scenes.find((x) => x.id === id);
  if (!s) throw new Error(`E01: no scene ${id} in timing.json`);
  return s;
};
const end = (id: string) => scene(id).from + scene(id).dur;
const E = (id: string, b: number) => beatEnd(id, b) - 4;
const B = (id: string, b: number, a = 0.05, z = 0.95): [number, number] => [mid(id, b, a), mid(id, b, z)];

// =====================================================================================================================
// Files: typed stages, checked against the real step files at every save
// =====================================================================================================================
const MAX_CPS = 26;
const SPEED: string[] = [];
type FileKey = 'app' | 'main';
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
    if (ls.join('') !== block) throw new Error(`E01: block must end with a newline: ${block.slice(0, 30)}`);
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
const app = builder('app', APP_START);
const main = builder('main', MAIN_ON);
const SAVES: [FileKey, number][] = [];
const saveAt = (fb: ReturnType<typeof builder>, frame: number, expected: string, name: string) => {
  checkStages(fb.base, fb.list, expected, `${fb.key} ${name}`);
  SAVES.push([fb.key, frame]);
  return frame;
};

// ---------- Chapter 1
app.lines(app.after('function Playlist() {\n'), "  console.log('Playlist rendered')\n", ...B('A2', 1, 0.45));
app.lines(app.after('function SongList() {\n'), "  console.log('SongList rendered')\n", ...B('A2', 2, 0.1));
app.lines(app.after('}: { title: string }) {\n'), "  console.log('Song rendered:', title)\n", ...B('A3', 0, 0.15));
const saveS1 = saveAt(app, mid('A3', 1, 0.5), APP_S1, 's1-logs');
app.add(app.after('<li>{title}'), ' <input placeholder="Note" />', mid('A9', 2, 0.35), mid('A9', 2, 0.8));
const saveCh1 = saveAt(app, mid('A9', 2, 0.9), APP_CH1, 'ch1');
app.lines(app.before("  console.log('Playlist rendered')"), "  const btn = document.querySelector('button')\n", ...B('A12', 1, 0.2, 0.98));
app.replaceAt(app.before("')\n  const [likes"), 2, ", page says:',\n    btn?.textContent)", mid('A12', 2, 0.05), mid('A12', 2, 0.82));
const savePeek = saveAt(app, mid('A12', 2, 0.9), APP_PEEK, 'x-peek');
app.replace("  const btn = document.querySelector('button')\n", '', mid('A14', 3, 0.02), mid('A14', 3, 0.08));
app.replaceAt(app.before(", page says:'"), ", page says:',\n    btn?.textContent)".length, "')", mid('A14', 3, 0.09), mid('A14', 3, 0.16));
const savePeekUndo = saveAt(app, mid('A14', 3, 0.19), APP_CH1, 'ch1 (test removed)');

// ---------- Chapter 2
app.lines(app.after("  console.log('Song rendered:', title)\n"), '  const [plays, setPlays] = useState(0)\n', ...B('B2', 0, 0.35));
app.replace('  return <li>{title} <input placeholder="Note" /></li>\n', '  return (\n    <li>\n      {title} <input placeholder="Note" />\n    </li>\n  )\n', mid('B2', 1, 0.05), mid('B2', 1, 0.98));
app.lines(app.before('    </li>\n  )'), '      <button onClick={() => setPlays(plays + 1)}>\n        Plays: {plays}\n      </button>\n', ...B('B2', 2, 0.02, 0.82));
const saveS2 = saveAt(app, mid('B2', 2, 0.9), APP_S2, 's2-plays');
app.lines(app.before('function SongList() {'), "function LikeButton() {\n  console.log('LikeButton rendered')\n", ...B('B8', 1, 0.3));
app.lines(app.before('function SongList() {'), '  const [likes, setLikes] = useState(0)\n', ...B('B9', 0, 0.1));
app.lines(app.before('function SongList() {'), '  return (\n    <button onClick={() => setLikes(likes + 1)}>\n      Likes: {likes}\n    </button>\n  )\n}\n\n', ...B('B9', 1, 0.15, 0.99));
app.replace('  const [likes, setLikes] = useState(0)\n', '', mid('B10', 0, 0.3), mid('B10', 0, 0.55));
app.replace('      <button onClick={() => setLikes(likes + 1)}>\n        Likes: {likes}\n      </button>\n', '', mid('B10', 0, 0.62), mid('B10', 0, 0.9));
app.lines(app.before('      <SongList />'), '      <LikeButton />\n', ...B('B10', 1, 0.05, 0.6));
const saveCh2 = saveAt(app, mid('B10', 1, 0.8), APP_CH2, 'ch2');

// ---------- Chapter 3: main.tsx (Strict Mode off, then on again) and App.tsx (the counter, then the fix)
main.replace('  <StrictMode>\n', '', mid('C3', 2, 0.1), mid('C3', 2, 0.4));
main.replace('  </StrictMode>,\n', '', mid('C3', 2, 0.5), mid('C3', 2, 0.85));
main.replace("import { StrictMode } from 'react'\n", '', mid('C3', 3, 0.36), mid('C3', 3, 0.46));
const saveOff = saveAt(main, mid('C3', 3, 0.61), MAIN_OFF, 's3-off');
app.lines(app.before('function Song({'), 'let trackNumber = 0\n\n', ...B('C5', 1, 0.5, 0.75));
app.lines(app.after("  console.log('Song rendered:', title)\n"), '  trackNumber = trackNumber + 1\n', ...B('C5', 2, 0.35));
app.add(app.before('{title} <input'), '#{trackNumber} ', mid('C5', 3, 0.3), mid('C5', 3, 0.7));
const saveS4 = saveAt(app, mid('C5', 3, 0.85), APP_S4, 's4-count');
main.lines(0, "import { StrictMode } from 'react'\n", ...B('C10', 0, 0.3));
main.lines(main.before('    <App />'), '  <StrictMode>\n', ...B('C10', 1, 0.05, 0.4));
main.lines(main.after('    <App />\n'), '  </StrictMode>,\n', ...B('C10', 1, 0.42, 0.62));
const saveOn = saveAt(main, mid('C10', 1, 0.73), MAIN_ON, 's5-on');
app.replace('let trackNumber = 0\n\n', '', mid('C15', 2, 0.35), mid('C15', 2, 0.55));
app.replace('  trackNumber = trackNumber + 1\n', '', mid('C15', 2, 0.65), mid('C15', 2, 0.92));
app.add(app.before(' title="Blue Sky"'), ' number={1}', mid('C16', 0, 0.45), mid('C16', 0, 0.62));
app.add(app.before(' title="Long Road"'), ' number={2}', mid('C16', 0, 0.64), mid('C16', 0, 0.8));
app.add(app.before(' title="Night Drive"'), ' number={3}', mid('C16', 0, 0.82), mid('C16', 0, 0.98));
app.add(app.after('function Song({ '), 'number, ', mid('C16', 1, 0.1), mid('C16', 1, 0.25));
app.replace('{ title: string }', '{\n  number: number\n  title: string\n}', mid('C16', 1, 0.3), mid('C16', 1, 0.75));
app.replace('#{trackNumber}', '#{number}', mid('C16', 2, 0.2), mid('C16', 2, 0.7));
const saveEnd = saveAt(app, mid('C16', 2, 0.85), APP_END, 'end');

// ---------- tabs, the active file, the file tree
const mainOpen = mid('C2', 2, 0.25);
const ACTIVE: [number, FileKey][] = [[0, 'app'], [mainOpen, 'main'], [mid('C4', 2, 0.92), 'app'], [mid('C9', 0, 0.85), 'main'], [mid('C13', 0, 0.85), 'app']];
const activeAt = (f: number) => current(ACTIVE, f, 'app' as FileKey);
const FB: Record<FileKey, ReturnType<typeof builder>> = {app, main};
const view = (k: FileKey, f: number) => stagesAt(FB[k].base, FB[k].list, f);
const lineIn = (t: string, needle: string, nth = 0) => {
  let i = -1;
  for (let q = 0; q <= nth; q++) i = t.indexOf(needle, i + 1);
  if (i < 0) throw new Error(`E01: "${needle}" not in the file at that moment`);
  return t.slice(0, i).split('\n').length;
};
const TREE: TreeItem[] = [
  {name: 'node_modules', path: 'node_modules', depth: 0, dir: true},
  {name: 'public', path: 'public', depth: 0, dir: true},
  {name: 'src', path: 'src', depth: 0, dir: true, open: true},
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
const TREE_FOCUS: Span<string>[] = [
  {from: at('T1', 1), to: at('T1', 2), v: 'ALL'},
  {from: at('T1', 2), to: at('T2', 0), v: 'src/App.tsx'},
];
// C2: ⌘ B shows the tree for a moment in the split, to open main.tsx
const treeIn = mid('C2', 1, 0.75);
const treeOut = mid('C2', 2, 0.6);
const sidebarSplit = (f: number) => SIDEBAR_W * (prog(f, treeIn, treeIn + 12) - prog(f, treeOut, treeOut + 12));

// ---------- layout (each change has a spoken reason in the script)
const toSplit = mid('T3', 0, 0.75);
const panelOpen1 = mid('C13', 2, 0.75);
const panelHide1 = mid('C15', 0, 0.55);
const panelOpen2 = mid('C19', 0, 0.12);
const panelHide2 = mid('C19', 2, 0.4);
const MODES: [number, Mode][] = [[0, 'editor'], [toSplit, 'split'], [panelOpen1, 'editor+term'], [panelHide1, 'split'], [panelOpen2, 'editor+term'], [panelHide2, 'split']];

// ---------- code focus (one band at a time)
type CF = {k: FileKey; from: number; to: number; v: [number, number]};
const CODE_FOCUS: CF[] = [];
const hl = (k: FileKey, id: string, b: number, a: string, z?: string, f0 = 0, f1 = 1, nth = 0) => {
  const from = mid(id, b, f0);
  const to = f1 >= 1 ? beatEnd(id, b) : mid(id, b, f1);
  const t = view(k, from).text;
  CODE_FOCUS.push({k, from, to, v: [lineIn(t, a, nth), lineIn(t, z ?? a, nth)]});
};
hl('app', 'T2', 0, 'export default function App', '  return <Playlist />');
hl('app', 'T2', 1, 'function Playlist() {', '    </main>', 0, 0.5);
hl('app', 'T2', 1, 'const [likes, setLikes]', undefined, 0.5, 1);
hl('app', 'T2', 2, '<Song title="Blue Sky"', '<Song title="Night Drive"', 0, 0.55);
hl('app', 'T2', 2, 'function Song({', '  return <li>', 0.55, 1);
hl('app', 'A2', 0, 'function Playlist() {');
hl('app', 'A6', 0, 'const [likes, setLikes]');
hl('app', 'A8', 0, 'onClick={() => setLikes');
hl('app', 'A8B', 1, "console.log('Playlist rendered')");
hl('app', 'A12', 0, "console.log('Playlist rendered')");
hl('app', 'A16', 0, 'const [likes, setLikes]', undefined, 0.05, 0.45);
hl('app', 'B1', 1, 'function Song({');
hl('app', 'B4', 3, 'const [plays, setPlays]');
hl('app', 'B5', 3, '      <SongList />', undefined, 0, 0.4);
hl('app', 'B5', 3, '<Song title="Blue Sky"', '<Song title="Night Drive"', 0.4, 1);
hl('app', 'B7', 1, 'function Song({');
hl('app', 'B7', 3, 'const [likes, setLikes]');
hl('app', 'B8', 0, 'const [likes, setLikes]', undefined, 0.3, 0.6);
hl('app', 'B8', 0, '      <button onClick={() => setLikes', '      </button>', 0.6, 1);
hl('app', 'B12', 2, 'function LikeButton() {', '    </button>\n  )\n}');
hl('app', 'B13', 0, 'const [likes, setLikes]', undefined, 0.02, 0.97);
hl('main', 'C3', 0, '  <StrictMode>', '  </StrictMode>,');
hl('main', 'C3', 1, '  <StrictMode>', '  </StrictMode>,');
hl('app', 'C6', 1, 'let trackNumber = 0', undefined, 0, 0.55);
hl('app', 'C6', 1, 'trackNumber = trackNumber + 1', undefined, 0.55, 1);
hl('app', 'C8', 0, 'function Song({');
hl('app', 'C8', 1, 'function Song({');
hl('app', 'C8', 2, 'let trackNumber = 0', undefined, 0.45, 0.75);
hl('app', 'C8', 2, 'trackNumber = trackNumber + 1', undefined, 0.75, 1);
hl('main', 'C12', 0, '  <StrictMode>', '  </StrictMode>,');
hl('main', 'C12', 1, '  <StrictMode>', '  </StrictMode>,');
hl('app', 'C13', 1, 'trackNumber = trackNumber + 1');
hl('app', 'C15', 1, '<Song title="Blue Sky"', '<Song title="Night Drive"');
hl('app', 'C18', 0, '#{number} {title}');
hl('app', 'C18', 1, 'onClick={() => setPlays');
hl('app', 'C20', 0, 'number={1}', 'number={3}', 0.6, 0.97);
const codeFocus = (k: FileKey, f: number) => {
  let v: [number, number] | undefined;
  for (const s of CODE_FOCUS) if (s.k === k && f >= s.from && f < s.to) v = s.v;
  return v;
};

// ---------- scrolling: keep the line being typed (or the focused line) in view (~17 rows; 3 rows above the terminal panel)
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
const LA = (f: number, needle: string) => lineIn(view('app', f).text, needle);
const SCROLL_APP = scrollFor('app', [
  [at('T2', 0), 0],
  [at('Z1', 0), Math.max(0, LA(at('Z1', 0), 'function SongList') - 2)],
]);
const scrollTop = (k: FileKey, f: number) => {
  if (k === 'main') return 0;
  // above the terminal panel: the counter line (C14) / the Song function top (C19)
  if (f >= panelOpen1 && f < panelHide1 + 10) return LA(panelOpen1, 'trackNumber = trackNumber + 1') - 2;
  if (f >= panelOpen2 && f < panelHide2 + 10) return LA(panelOpen2, '#{number} {title}') - 2;
  return Math.min(glide(SCROLL_APP, f, 20), Math.max(0, view(k, f).text.split('\n').length - ROWS + 2));
};
const caretOn = (k: FileKey, f: number) => FB[k].list.some((s) => f >= (s.selectFrom ?? s.typeFrom) - 8 && f < s.typeTo + 40);
const dirtyAt = (k: FileKey, f: number) => {
  let last = -1;
  for (const [kk, sf] of SAVES) if (kk === k && sf <= f) last = sf;
  return FB[k].list.some((s) => (s.selectFrom ?? s.typeFrom) > last && (s.selectFrom ?? s.typeFrom) <= f);
};
const FILE: Record<FileKey, {path: string; name: string}> = {
  app: {path: 'src/App.tsx', name: 'App.tsx'},
  main: {path: 'src/main.tsx', name: 'main.tsx'},
};

// =====================================================================================================================
// The terminal panel (a second terminal; the dev server keeps running in the first): the real `npm run lint` output
// =====================================================================================================================
const P1 = '~/projects/playlist $ ';
const lintLines = (txt: string): TLine[] =>
  ['', ...txt.replace(/\n$/, '').split('\n')].map((t) => (/^\s*⚠/.test(t) ? {t, c: K.warn} : /^\s*(help|note):/.test(t) ? {t, c: K.dim} : t));
const lint1 = typeSpan(mid('C14', 0, 0.3), 12, mid('C14', 0, 0.62));
const lint1Enter = mid('C14', 0, 0.85);
const lint2 = typeSpan(mid('C19', 0, 0.55), 12, mid('C19', 0, 0.85));
const lint2Enter = mid('C19', 0, 0.92);
const PANEL: TermStep[] = [
  {kind: 'cmd', prompt: P1, text: 'npm run lint', show: 0, typeFrom: lint1.from, typeTo: lint1.to, enter: lint1Enter},
  {kind: 'out', lines: lintLines(LINT['e01-lint-impure'] ?? ''), from: lint1Enter + 15},
  {kind: 'cmd', prompt: P1, text: 'npm run lint', show: lint1Enter + 17, typeFrom: lint2.from, typeTo: lint2.to, enter: lint2Enter},
  {kind: 'out', lines: lintLines(LINT['e01-lint-fixed'] ?? ''), from: lint2Enter + 12},
  {kind: 'cmd', prompt: P1, text: '', show: lint2Enter + 14, typeFrom: 1e9, typeTo: 1e9, enter: 1e9},
];
const PANEL_FOCUS: Span<string | string[]>[] = [
  {from: at('C14', 1), to: at('C14', 2), v: ['react(globals)', 'trackNumber = trackNumber + 1', '─────┬─────']},
  {from: at('C14', 2), to: at('C14', 3), v: 'cannot be reassigned'},
  {from: at('C14', 3), to: at('C15', 0), v: 'Found 1 warning'},
  {from: at('C19', 1), to: at('C19', 2), v: 'Found 0 warnings'},
];

// =====================================================================================================================
// Browser: real screenshots (the content column), the console docked under the page from A4
// =====================================================================================================================
const BR_SPLIT = rectOf('split', 'browser');
const ED_SPLIT = rectOf('split', 'editor');
const VIEW: Rect = {x: 384, y: 0, w: 512, h: 300};
const CONSOLE_H = 410;
const SHOT = (n: string) => `lessons/E01/${n}.png`;
const consoleOpen = mid('A4', 0, 0.3);
const consoleH = (f: number) => (f < consoleOpen ? 0 : CONSOLE_H * (1 - Math.pow(1 - prog(f, consoleOpen, consoleOpen + 12), 3)));

const SHOTS: [number, string][] = [[0, 'e01-start']];
const CLEARS: number[] = [];
const RELOADS: number[] = [];
const shotAt = (f: number, name: string) => {
  SHOTS.push([f, name]);
  return f;
};
const clickThen = (f: number, name: string) => {
  shotAt(f + 4, name);
  return f;
};
const clearAt = (f: number) => {
  CLEARS.push(f);
  return f;
};
const reloadAt = (f: number, name: string, blank = 14) => {
  RELOADS.push(f);
  shotAt(f + blank, name);
  return f;
};
shotAt(saveS1 + 14, 'e01-s1-saved');
const reloadA4 = reloadAt(mid('A4', 1, 0.62), 'e01-s1-reload');
const clearA6 = clearAt(mid('A6', 1, 0.5));
const clickA7 = clickThen(mid('A7', 0, 0.55), 'e01-s1-likes');
shotAt(saveCh1 + 14, 'e01-ch1-saved');
const clearA10 = clearAt(mid('A10', 0, 0.75));
const clickBoxA10 = mid('A10', 1, 0.45);
for (let i = 1; i <= 11; i++) shotAt(Math.round(clickBoxA10 + 8 + ((mid('A10', 1, 0.97) - clickBoxA10 - 8) * i) / 11), `e01-ch1-type-${String(i).padStart(2, '0')}`);
const clickA11 = clickThen(mid('A11', 0, 0.55), 'e01-ch1-likes');
shotAt(savePeek + 14, 'e01-peek-saved');
const clearA13 = clearAt(mid('A13', 1, 0.4));
const clickA14 = clickThen(mid('A14', 0, 0.55), 'e01-peek-likes');
shotAt(savePeekUndo + 14, 'e01-peek-undo');
shotAt(saveS2 + 14, 'e01-s2-saved');
const clearB3 = clearAt(mid('B3', 1, 0.12));
const clickB4 = clickThen(mid('B4', 0, 0.7), 'e01-s2-plays');
const clearB5 = clearAt(mid('B5', 0, 0.70));
const clickB5 = clickThen(mid('B5', 0, 0.9), 'e01-s2-likes');
shotAt(saveCh2 + 14, 'e01-ch2-saved');
const clearB11 = clearAt(mid('B11', 1, 0.12));
const clickB12 = clickThen(mid('B12', 0, 0.55), 'e01-ch2-likes');
const clearC1 = clearAt(mid('C1', 1, 0.55));
const clickC1 = clickThen(mid('C1', 1, 0.9), 'e01-ch3-plays');
const reloadOff = reloadAt(saveOff + 4, 'e01-s3-reload');
const clearC4 = clearAt(mid('C4', 0, 0.3));
const clickC4 = clickThen(mid('C4', 0, 0.8), 'e01-s3-plays');
shotAt(saveS4 + 14, 'e01-s4-saved');
const clearC6 = clearAt(mid('C6', 2, 0.1));
const clickC7a = clickThen(mid('C7', 0, 0.5), 'e01-s4-plays1');
const clickC7b = clickThen(mid('C7', 2, 0.3), 'e01-s4-plays2');
const reloadOn = reloadAt(saveOn + 4, 'e01-s5-reload');
const clickC11B = clickThen(mid('C11B', 0, 0.3), 'e01-s5-plays');
shotAt(saveEnd + 14, 'e01-end-saved');
const clickC17a = clickThen(mid('C17', 1, 0.3), 'e01-end-plays1');
const clickC17b = clickThen(mid('C17', 1, 0.8), 'e01-end-plays2');
SHOTS.sort((a, b) => a[0] - b[0]);
if (SHOTS.some(([t, n], i) => i > 0 && t === SHOTS[i - 1][0] && n !== SHOTS[i - 1][1])) throw new Error('E01: two shots at one frame');

const shotState = (f: number) => {
  let i = 0;
  for (let q = 0; q < SHOTS.length; q++) if (f >= SHOTS[q][0]) i = q;
  const [t, name] = SHOTS[i];
  const afterReload = RELOADS.some((r) => t > r && t <= r + 20);
  return {name, shot: SHOT(name), swapAt: i > 0 ? t : undefined, prevShot: i > 0 && !afterReload ? SHOT(SHOTS[i - 1][1]) : null};
};
const reloading = (f: number) => RELOADS.some((r) => {
  const s = SHOTS.find(([t]) => t > r);
  return f >= r && f < (s ? s[0] : r + 14);
});

// ---------- the console: REAL captured messages (per shot, the new ones), grouped like Chrome; a clear adds Chrome's grey line
/** The first page load: the capture navigated, then reloaded; Chrome keeps only the last load's messages. */
const startMsgs = (() => {
  const m = CONSOLE['e01-start'] ?? [];
  let k = 0;
  m.forEach((x, i) => {
    if (x.text.startsWith('[vite] connecting')) k = i;
  });
  return m.slice(k);
})();
const msgsOf = (name: string): Cap[] => (name === 'e01-start' ? startMsgs : CONSOLE[name] ?? []);
const CLEARED: ConsoleRow = {text: 'Console was cleared', count: 1, cleared: true};
const consoleRowsAt = (f: number): ConsoleRow[] => {
  let start = -1;
  let cleared = false;
  for (const c of CLEARS) if (c <= f && c > start) {
    start = c;
    cleared = true;
  }
  for (const r of RELOADS) if (r <= f && r > start) {
    start = r;
    cleared = false;
  }
  const msgs: Cap[] = [];
  for (const [t, name] of SHOTS) if (t <= f && t > start) msgs.push(...msgsOf(name));
  const rows = groupConsole(msgs);
  return cleared ? [CLEARED, ...rows] : rows;
};
const rowH = (r: ConsoleRow) => (r.info ? CONSOLE_ROW_H + 30 : CONSOLE_ROW_H);
/** Like Chrome, the console stays scrolled to the newest message: keep the last rows that fit. */
const visibleRows = (rows: ConsoleRow[]) => {
  const room = CONSOLE_H - CONSOLE_TABS_H - CONSOLE_BAR_H - 6;
  const out: ConsoleRow[] = [];
  let used = 0;
  for (let i = rows.length - 1; i >= 0; i--) {
    used += rowH(rows[i]);
    if (used > room) break;
    out.unshift(rows[i]);
  }
  return {rows: out, shift: rows.length - out.length};
};
/** Console focus: from the first row starting with `text` to the last row starting with `text2` (or the same text); `badge`
 *  outlines that row's count badge instead (or as well). `last`: the last matching row only. */
type CFocus = {from: number; to: number; text: string; text2?: string; badge?: boolean; noRows?: boolean; last?: boolean};
const ALL5 = {text: 'Playlist rendered', text2: 'Song rendered: Night Drive'};
const CONSOLE_FOCUS: CFocus[] = [
  {from: at('A5', 0), to: at('A5', 1), ...ALL5},
  {from: at('A5', 1), to: at('A5', 2), text: 'Download the React DevTools'},
  {from: at('A5', 2), to: at('A5', 3), text: 'Playlist rendered', badge: true, noRows: true},
  {from: at('A7', 1), to: at('A7', 2), ...ALL5},
  {from: at('A7', 2), to: mid('A7', 2, 0.6), text: 'Playlist rendered'},
  {from: at('A8', 1), to: at('A8', 2), ...ALL5},
  {from: at('A11', 2), to: at('A11', 3), ...ALL5},
  {from: at('A13', 0), to: at('A13', 1), text: 'Playlist rendered, page says'},
  {from: mid('A14', 1, 0.5), to: at('A14', 2), text: 'Playlist rendered, page says'},
  {from: at('B4', 1), to: at('B4', 2), text: 'Song rendered: Blue Sky'},
  {from: at('B5', 1), to: at('B5', 2), ...ALL5},
  {from: at('B12', 1), to: at('B12', 2), text: 'LikeButton rendered'},
  {from: at('C2', 0), to: at('C2', 1), text: 'Song rendered: Blue Sky', badge: true, noRows: true},
  {from: at('C4', 1), to: at('C4', 2), text: 'Song rendered: Blue Sky'},
  {from: at('C7', 3), to: at('C8', 0), text: 'Song rendered: Blue Sky', text2: 'Song rendered: Long Road'},
  {from: at('C11', 0), to: at('C11', 1), text: 'Song rendered: Blue Sky', text2: 'Song rendered: Night Drive'},
  {from: at('C11B', 1), to: at('C12', 0), text: 'Song rendered: Blue Sky', badge: true, last: true},
];
const consoleFocus = (f: number, all: ConsoleRow[]) => {
  const s = CONSOLE_FOCUS.find((x) => f >= x.from && f < x.to);
  if (!s) return undefined;
  const idx = all.map((r, i) => (r.text.startsWith(s.text) ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return undefined;
  const a = s.last ? idx[idx.length - 1] : idx[0];
  let z = a;
  if (s.text2) {
    const j = all.map((r, i) => (r.text.startsWith(s.text2!) ? i : -1)).filter((i) => i >= 0);
    if (j.length) z = Math.max(a, j[j.length - 1]);
  }
  return {rows: s.noRows ? undefined : ([a, z] as [number, number]), badge: s.badge ? a : undefined};
};

// ---------- browser focus boxes: element rects of the screenshot (e01-browser.json)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const R = (shot: string): any => RECTS[shot] ?? {};
const none: Rect = {x: 0, y: 0, w: 0, h: 0};
type NR = Rect & {text: string};
const btnR = (shot: string, label: string, nth = 0): Rect => ((R(shot).buttons ?? []) as NR[]).filter((b) => b.text.trim().startsWith(label))[nth] ?? none;
const liR = (shot: string, i: number): Rect => ((R(shot).lis ?? []) as NR[])[i] ?? none;
const inputR = (shot: string, i: number): Rect => ((R(shot).inputs ?? []) as Rect[])[i] ?? none;
const h1R = (shot: string): Rect => ((R(shot).h1 ?? [])[0] as Rect) ?? none;
const listR = (shot: string): Rect => {
  const ls = (R(shot).lis ?? []) as Rect[];
  if (!ls.length) return none;
  const y0 = Math.min(...ls.map((l) => l.y));
  const y1 = Math.max(...ls.map((l) => l.y + l.h));
  return {x: ls[0].x - 6, y: y0, w: ls[0].w + 12, h: y1 - y0};
};
const BROWSER_FOCUS: Span<Rect>[] = [
  {from: at('T3', 1), to: mid('T3', 1, 0.35), v: h1R('e01-start')},
  {from: mid('T3', 1, 0.35), to: mid('T3', 1, 0.65), v: btnR('e01-start', 'Likes')},
  {from: mid('T3', 1, 0.65), to: at('A1', 0), v: listR('e01-start')},
  {from: at('A8', 2), to: at('A8B', 0), v: btnR('e01-s1-likes', 'Likes')},
  {from: at('A8B', 2), to: at('A9', 0), v: btnR('e01-s1-likes', 'Likes')},
  {from: at('A9', 0), to: at('A9', 1), v: listR('e01-s1-likes')},
  {from: at('A10', 2), to: at('A10', 3), v: inputR('e01-ch1-type-11', 0)},
  {from: at('A11', 1), to: at('A11', 2), v: inputR('e01-ch1-likes', 0)},
  {from: at('A11', 3), to: at('A12', 0), v: btnR('e01-ch1-likes', 'Likes')},
  {from: at('A14', 1), to: mid('A14', 1, 0.5), v: btnR('e01-peek-likes', 'Likes')},
  {from: mid('A16', 0, 0.45), to: mid('A16', 0, 0.97), v: btnR('e01-peek-undo', 'Likes')},
  {from: at('B3', 0), to: mid('B3', 0, 0.26), v: listR('e01-s2-saved')},
  {from: mid('B3', 0, 0.26), to: at('B3', 1), v: inputR('e01-s2-saved', 0)},
  {from: at('B5', 2), to: at('B5', 3), v: btnR('e01-s2-likes', 'Plays', 0)},
  {from: at('B7', 0), to: at('B7', 1), v: listR('e01-s2-likes')},
  {from: at('B11', 0), to: at('B11', 1), v: btnR('e01-ch2-saved', 'Likes')},
  {from: at('C5', 0), to: at('C5', 1), v: listR('e01-s3-plays')},
  {from: saveS4 + 24, to: at('C6', 1), v: listR('e01-s4-saved')},
  {from: at('C7', 1), to: at('C7', 2), v: liR('e01-s4-plays1', 0)},
  {from: clickC7b + 10, to: at('C7', 3), v: liR('e01-s4-plays2', 1)},
  {from: at('C10', 2), to: at('C11', 0), v: listR('e01-s5-reload')},
  {from: at('C11', 1), to: mid('C11', 1, 0.36), v: liR('e01-s5-reload', 0)},
  {from: mid('C11', 1, 0.36), to: mid('C11', 1, 0.7), v: liR('e01-s5-reload', 1)},
  {from: mid('C11', 1, 0.7), to: at('C11', 2), v: liR('e01-s5-reload', 2)},
  {from: at('C11', 2), to: at('C11B', 0), v: listR('e01-s5-reload')},
  {from: clickC11B + 10, to: at('C11B', 1), v: liR('e01-s5-plays', 0)},
  {from: saveEnd + 24, to: at('C17', 1), v: listR('e01-end-saved')},
  {from: at('C17', 2), to: at('C18', 0), v: listR('e01-end-plays2')},
];

// =====================================================================================================================
// The mouse pointer
// =====================================================================================================================
const inBrowser = (x: number, y: number) => {
  const p = shotToWindow(BR_SPLIT.w, BR_SPLIT.h, VIEW, x, y, CONSOLE_H, true);
  return {x: BR_SPLIT.x + p.x, y: BR_SPLIT.y + p.y};
};
const centre = (r: Rect) => inBrowser(r.x + r.w / 2, r.y + r.h / 2);
const near = (r: Rect, dx = 70, dy = 30) => ({x: centre(r).x + dx, y: centre(r).y + dy});
const REST = {x: 1840, y: 260};
const clearBtn = {x: BR_SPLIT.x + 30, y: BR_SPLIT.y + BR_SPLIT.h - CONSOLE_H + CONSOLE_TABS_H + CONSOLE_BAR_H / 2};
const ADDRESS = {x: BR_SPLIT.x + 300, y: BR_SPLIT.y + 82};
const TAB_Y = ED_SPLIT.y + 44 + 29;
const tabX = (k: FileKey) => ED_SPLIT.x + (k === 'app' ? 80 : 255);
const mainRow = {x: ED_SPLIT.x + 1 + 8 + 14 + 26 + 28 + 34 + 40, y: ED_SPLIT.y + 44 + treeRowY(rowOf(TREE, 'src/main.tsx')) + SIZE.treeRow / 2};
const ED_FULL = rectOf('editor', 'editor');
const appRowFull = {x: ED_FULL.x + 120, y: ED_FULL.y + 44 + treeRowY(rowOf(TREE, 'src/App.tsx')) + SIZE.treeRow / 2};
const go = (atF: number, to: {x: number; y: number}, arrive: number, click = false): PointerMove => ({at: atF, x: to.x + 4, y: to.y + 6, dur: Math.max(4, arrive - atF), click});
const rest = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 30});
const hide = (f: number): PointerMove => ({at: f, x: REST.x, y: REST.y, dur: 1, hide: true});
const show = (f: number, x = 1700, y = 700): PointerMove => ({at: f, x, y, dur: 1});
const LIKES = btnR('e01-start', 'Likes');
const PLAYS = (shot: string, i: number) => btnR(shot, 'Plays', i);
const POINTER: PointerMove[] = [
  show(end('S1') - 10, 1500, 820),
  {at: at('T1', 0) + 10, x: 1300, y: 560, dur: 110},
  go(at('T1', 2), appRowFull, mid('T1', 2, 0.6)),
  hide(at('T2', 0) + 10),
  show(at('A4', 1)),
  go(at('A4', 1) + 1, ADDRESS, reloadA4 - 4),
  rest(reloadA4 + 10),
  go(at('A6', 1), clearBtn, clearA6, true),
  go(clearA6 + 6, near(LIKES, 90, 26), clearA6 + 40),
  go(at('A7', 0), centre(LIKES), clickA7, true),
  rest(clickA7 + 14),
  hide(at('A8', 0)),
  show(at('A10', 0)),
  go(at('A10', 0) + 1, clearBtn, clearA10, true),
  go(at('A10', 1), centre(inputR('e01-ch1-saved', 0)), clickBoxA10, true),
  go(at('A10', 3), near(LIKES, 90, 26), at('A10', 3) + 30),
  go(at('A11', 0), centre(LIKES), clickA11, true),
  rest(clickA11 + 14),
  hide(at('A12', 0)),
  show(at('A13', 1)),
  go(at('A13', 1) + 1, clearBtn, clearA13, true),
  go(clearA13 + 6, near(LIKES, 90, 26), clearA13 + 40),
  go(at('A14', 0), centre(LIKES), clickA14, true),
  rest(clickA14 + 14),
  hide(at('A14', 3)),
  show(at('B3', 1)),
  go(at('B3', 1) + 1, clearBtn, clearB3, true),
  go(clearB3 + 6, near(PLAYS('e01-s2-saved', 0), 80, 26), clearB3 + 40),
  go(at('B4', 0), centre(PLAYS('e01-s2-saved', 0)), clickB4, true),
  rest(clickB4 + 14),
  go(at('B5', 0) + 10, clearBtn, clearB5, true),
  go(clearB5 + 4, centre(LIKES), clickB5, true),
  rest(clickB5 + 14),
  hide(at('B6', 0)),
  show(at('B11', 1)),
  go(at('B11', 1) + 1, clearBtn, clearB11, true),
  go(clearB11 + 6, near(LIKES, 90, 26), clearB11 + 40),
  go(at('B12', 0), centre(LIKES), clickB12, true),
  rest(clickB12 + 14),
  hide(at('B13', 0)),
  show(at('C1', 1)),
  go(at('C1', 1) + 1, clearBtn, clearC1, true),
  go(clearC1 + 4, centre(PLAYS('e01-ch2-likes', 0)), clickC1, true),
  rest(clickC1 + 14),
  go(at('C2', 2), mainRow, mainOpen - 2, true),
  hide(mainOpen + 16),
  show(at('C4', 0)),
  go(at('C4', 0) + 1, clearBtn, clearC4, true),
  go(clearC4 + 4, centre(PLAYS('e01-s3-reload', 0)), clickC4, true),
  go(mid('C4', 2, 0.6), {x: tabX('app'), y: TAB_Y}, mid('C4', 2, 0.92), true),
  hide(mid('C4', 2, 0.92) + 16),
  show(at('C6', 2)),
  go(at('C6', 2) + 1, clearBtn, clearC6, true),
  go(clearC6 + 6, near(PLAYS('e01-s4-saved', 0), 80, 26), clearC6 + 40),
  go(at('C7', 0), centre(PLAYS('e01-s4-saved', 0)), clickC7a, true),
  go(at('C7', 2), centre(PLAYS('e01-s4-plays1', 1)), clickC7b, true),
  rest(clickC7b + 14),
  go(mid('C9', 0, 0.5), {x: tabX('main'), y: TAB_Y}, mid('C9', 0, 0.85), true),
  hide(mid('C9', 0, 0.85) + 16),
  show(at('C11B', 0)),
  go(at('C11B', 0) + 1, centre(PLAYS('e01-s5-reload', 0)), clickC11B, true),
  rest(clickC11B + 14),
  go(mid('C13', 0, 0.5), {x: tabX('app'), y: TAB_Y}, mid('C13', 0, 0.85), true),
  hide(mid('C13', 0, 0.85) + 16),
  show(at('C17', 1)),
  go(at('C17', 1) + 1, centre(PLAYS('e01-end-saved', 0)), clickC17a, true),
  go(clickC17a + 6, centre(PLAYS('e01-end-plays1', 1)), clickC17b, true),
  rest(clickC17b + 14),
  hide(at('C18', 0)),
];

// =====================================================================================================================
// The one label (step names are in the description, never on screen)
// =====================================================================================================================
const LABELS0: Span<string>[] = [
  {from: at('A1', 0), to: at('A1', 1), v: 'Chapter 1 · Render and commit'},
  {from: at('A4', 0), to: mid('A4', 0, 0.6), v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: at('A4', 1), to: reloadA4 + 10, v: '⌘ R   /   Ctrl + R'},
  {from: at('B1', 0), to: at('B1', 1), v: 'Chapter 2 · Why the children render too'},
  {from: at('C1', 0), to: at('C1', 1), v: 'Chapter 3 · Why render must be pure'},
  {from: at('C2', 1), to: at('C2', 2), v: '⌘ B   /   Ctrl + B'},
  {from: at('C13', 2), to: at('C14', 0), v: 'Ctrl + Shift + `'},
  {from: at('C15', 0), to: at('C15', 1), v: 'Ctrl + `'},
];
const LABELS: Span<string>[] = [
  ...(opts.extra ?? []).map(([id, b, f0, f1, v]) => ({from: mid(id, b, f0), to: mid(id, b, f1), v})),
  ...LABELS0.map((s) => ({...s, v: opts.labels?.[s.v] ?? s.v})),
];
const PAUSE_LABEL = '⏸  Pause and think';
const PROMPT_TO_ANSWER_S = 2.75;
const PROMPT_LEAD_S = 0.5;
const PAUSE_HOLD_S = 1.5;
const PAUSE_AT: [string, number, string][] = [['A6', 2, 'A7'], ['A10', 3, 'A11'], ['A13', 2, 'A14'], ['B3', 1, 'B4'], ['B11', 1, 'B12'], ['C6', 2, 'C7'], ['C9', 1, 'C10']];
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

// ---------- full-screen diagrams: parts on the scene's beats; solid background; out only after the speech
const TAIL = 18;
const DIAGRAMS: {id: string; C: typeof RenderTreeDiagram}[] = [
  {id: 'A15', C: CommitDiffDiagram},
  {id: 'B6', C: RenderTreeDiagram},
];
const Diagram: React.FC = () => {
  const f = useCurrentFrame();
  for (const d of DIAGRAMS) {
    const s = scene(d.id);
    const endF = s.from + s.dur;
    if (f < s.from || f >= endF) continue;
    const out = endF - TAIL + 4;
    const o = Math.min(fade(f, s.from, 12), 1 - fade(f, out, endF - out));
    // A15: the button turns pink on "different" (word share in b1, PROVISIONAL: re-check on the voice)
    const cue = d.id === 'A15' ? mid('A15', 1, 0.82) : undefined;
    return <d.C f={f} beats={(s.sents ?? [0]).map((_, q) => at(d.id, q))} opacity={o} cue={cue} />;
  }
  return null;
};

// ---------- the title card: one point per beat; it fades into the editor at the scene end
const Opening: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= end('S1')) return null;
  return (
    <TitleCard
      episode="React series · Episode 1"
      title="How React rendering works"
      points={['What React does after a click', 'Why the children render too', 'Why render must be pure']}
      at={[at('S1', 0), at('S1', 1), at('S1', 2), at('S1', 3)]}
      out={end('S1') - 12}
    />
  );
};

const Comp: React.FC = () => {
  const f = useCurrentFrame();
  const Lt = layoutAt(MODES, f);
  const lab = labelAt(f);
  const k = activeAt(f);
  const v = view(k, f);
  const bs = shotState(f);
  const cH = consoleH(f);
  const all = consoleRowsAt(f);
  const {rows, shift} = visibleRows(all);
  const cf = consoleFocus(f, all);
  const blank = reloading(f);
  const sidebar = f < toSplit + 15 ? Lt.sidebar : sidebarSplit(f); // the tour's tree; later only ⌘ B (C2), never in editor + terminal
  const tabs = [
    {...FILE.app, dirty: dirtyAt('app', f)},
    ...(f >= mainOpen ? [{...FILE.main, dirty: dirtyAt('main', f)}] : []),
  ];
  const panelH = Lt.panel;
  return (
    <Desk>
      {voice && !timing.provisional && <Audio src={staticFile(voice)} />}
      <Place s={Lt.editor}>
        {(w, h) => (
          <EditorWindow
            w={w}
            h={h}
            f={f}
            project="playlist"
            tree={TREE}
            treeFocus={active(TREE_FOCUS, f)}
            sidebar={sidebar}
            tabs={tabs}
            activeTab={FILE[k].path}
            text={v.text}
            lang="tsx"
            scrollTop={scrollTop(k, f)}
            focus={codeFocus(k, f)}
            cursor={caretOn(k, f) ? v.cursor : null}
            selection={v.selection}
            typing={!!v.typing}
            panel={panelH}
            panelSteps={PANEL}
            panelFocus={active(PANEL_FOCUS, f)}
            panelLineHeight={36}
            panelAnchor={f < lint2Enter ? '⚠' : undefined}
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
            tabTitle="playlist"
            url="localhost:5173"
            shot={blank ? null : bs.shot}
            prevShot={blank ? null : bs.prevShot}
            swapAt={bs.swapAt}
            view={VIEW}
            top
            focus={active(BROWSER_FOCUS, f) ?? null}
            focusMargin={6}
            consoleH={cH}
            consolePanel={
              <ConsolePanel
                w={w}
                h={CONSOLE_H}
                rows={blank ? [] : rows}
                focusRows={cf?.rows && cf.rows[1] - shift >= 0 ? [Math.max(0, cf.rows[0] - shift), cf.rows[1] - shift] : undefined}
                badgeFocus={cf?.badge !== undefined ? cf.badge - shift : undefined}
              />
            }
          />
        )}
      </Place>
      {f >= end('S1') - 12 ? <Pointer moves={POINTER} f={f} /> : null}
      <Diagram />
      <Opening />
      {lab ? <Label text={lab.text} opacity={lab.opacity} /> : null}
    </Desk>
  );
};
return {Comp, TOTAL, SPEED, timing};
}

const base = makeE01(timingJson, 'lessons/E01/voice.wav');
export const E01 = base.Comp;
export const E01_TOTAL = base.TOTAL;
export const E01_SPEED = base.SPEED;
