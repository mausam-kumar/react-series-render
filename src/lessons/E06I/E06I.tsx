/**
 * E06I · "useMemo vs useCallback vs React.memo: Stop Unnecessary Re-renders in React" (interview video), LIVE-CODING
 * version (owner 2027-01-02, script locked), built like E05I.
 * - Code: typed live in real VS Code (code-server); the app ("task-board") runs in real Chrome + Chrome DevTools (console);
 *   C4 runs npm run lint in VS Code's own terminal. Recorded headless by video/recorder/rec-E06I.mjs in step with the voice.
 * - Sync: the final audio is the voice + short silent gaps where the screen needs more time (rec-E06I.mjs plans them,
 *   lessons/E06I/apply_gaps.py applies them). This file reads the FINAL timing: ./timing-final.json, ./wordtimes-final.json,
 *   ./words-final.json (each beat's words as hashes).
 * - Diagrams: Mermaid (video/recorder/diagrams/E06I-*.mmd → ./diagrams.gen.ts), revealed part by part on voice words.
 *   Tables and the code cards that are NOT typed into the file (Object.is, the updater version, the conceptual comparison)
 *   are drawn here.
 * Every reveal sits on a WORD of the voice: W(scene, beat, word, nth, endOf).
 * ./rec.json: the recorded segments (video frames), clips, the boxes measured in the page, console, terminal; the reloads;
 * the S1 opening's moments (the B5 lag, the C3 deletes).
 * No answer cards, no pause beats, no interview-questions chapter; the channel line is at the end of B2.
 */
import React from 'react';
import {AbsoluteFill, Audio, Freeze, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {CodeLine, Desk, FONT, K, Label, MONO, fade, makeClock} from '../../codealong';
import timingJson from './timing-final.json';
import wordsJson from './words-final.json';
import wordTimesJson from './wordtimes-final.json';
import recJson from './rec.json';
import {SVG} from './diagrams.gen';

type Timing = {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
type Box = {x: number; y: number; w: number; h: number};
type CRow = Box & {text: string; error?: boolean; repeat?: number};
type Row = Box & {text: string; del?: Box | null};
type Marks = {rows: Row[]; input: Box | null; add: Box | null; console: CRow[]};
type Seg = {a: number; b: number; dur: number; clips: Record<string, string>};
type Rec = {segs: Record<string, Seg>; marks: Record<string, Marks>; termMarks?: Record<string, {line: Box; plugin: Box | null}>; labels: {from: number; to: number; text: string}[];
  reloads: number[]; devtoolsOpen: number; hook?: {b5Type: number; c3Click1: number; c3Click2: number}};
const timing = timingJson as unknown as Timing;
const REC = recJson as unknown as Rec;
const TOTAL = timing.total;
const clock = makeClock(timing);
const {at, beatEnd, end} = clock;
const WORDS = wordsJson as unknown as Record<string, string[]>;
const WT = wordTimesJson as unknown as Record<string, [number, number][]>;
const fnv = (word: string) => {
  let h = 0x811c9dc5;
  for (const ch of new TextEncoder().encode(word.toLowerCase())) h = Math.imul(h ^ ch, 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
};
const LEN = (w: string) => Number(w.split(':')[1]);

/** The frame where `word` (its nth time in that beat) is spoken; `endOf`: where it ends. Same as video/recorder/cues.mjs. */
const W = (id: string, b: number, word: string, nth = 0, endOf = false) => {
  const key = `${id}:${b}`;
  const ws = WORDS[key];
  if (!ws) throw new Error(`E06I: no beat ${key} in words-final.json`);
  const h = fnv(word);
  const idx = ws.map((w, i) => (w.split(':')[0] === h ? i : -1)).filter((i) => i >= 0)[nth];
  if (idx === undefined) throw new Error(`E06I: "${word}" #${nth} not in ${key}`);
  const real = WT[key]?.[idx];
  if (real) return endOf ? real[1] : real[0];
  const a = at(id, b);
  const z = beatEnd(id, b) - 18;
  const len = ws.reduce((s, w) => s + LEN(w) + 1, 0);
  let x = 0;
  for (let i = 0; i < idx; i++) x += LEN(ws[i]) + 1;
  if (endOf) x += LEN(ws[idx]);
  return Math.round(a + ((z - a) * x) / len);
};
const ramp = (f: number, a: number, d = 10) => fade(f, a, d);
const win = (f: number, a: number, b: number, d = 8) => Math.min(fade(f, a, d), 1 - fade(f, b - d, d));
const T = '#E6E9EF';
const GREEN = '#34D399';
const RED = '#F87171';
const AMBER = '#F59E0B';
const BLUE = K.focusBar;
const PINK = '#FF6FA8';
const GREY = '#9AA4B8';
const shadow = '0 30px 80px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.09)';
const grad = (s: string) => <span style={{background: 'linear-gradient(90deg,#4F8CFF,#5EC8FF)', WebkitBackgroundClip: 'text', color: 'transparent'}}>{s}</span>;
const mono = (s: string, c = '#7FB2FF') => <span style={{fontFamily: MONO, color: c}}>{s}</span>;

// =====================================================================================================================
// The real recordings: editor left, browser right (page + DevTools console)
// =====================================================================================================================
const ED = {x: 20, y: 24, w: 1110, h: 966};
const BR = {x: 1142, y: 24, w: 758, h: 966};
const BAR = 50;
const URL_H = 64;
const CH = BAR + URL_H;
const APP_H = 430;
const DT_H = 422;
const DIR = 'lessons/E06I-rec/';
const SEG_NAMES = Object.keys(REC.segs);
// a segment starts a few frames after its scene: show its frame (empty until the clip starts) so no bare desk flashes
const segAt = (f: number) => SEG_NAMES.find((n) => f >= REC.segs[n].a && f < REC.segs[n].b) ?? SEG_NAMES.find((n) => f >= REC.segs[n].a - 30 && f < REC.segs[n].a);
const SPLIT_FROM = at('L1', 0);
const DT_OPEN = REC.devtoolsOpen;
const RELOADS = REC.reloads;

const Frame: React.FC<{r: typeof ED; o?: number; dx?: number; children: React.ReactNode; bg?: string}> = ({r, o = 1, dx = 0, children, bg = '#1F1F1F'}) =>
  o <= 0 ? null : (
    <div style={{position: 'absolute', left: r.x + dx, top: r.y, width: r.w, height: r.h, borderRadius: 12, overflow: 'hidden', boxShadow: shadow, background: bg, opacity: o}}>{children}</div>
  );
const blankOf = (kind: string) => (kind === 'app' ? '#FFFFFF' : kind === 'editor' ? '#1F1F1F' : '#282828');
const Clip: React.FC<{seg: string; kind: string; w: number; h: number}> = ({seg, kind, w, h}) => {
  const s = REC.segs[seg];
  if (!s?.clips?.[kind]) return <div style={{width: w, height: h, background: blankOf(kind)}} />;
  return (
    <Sequence from={s.a} durationInFrames={s.dur} layout="none">
      <OffthreadVideo src={staticFile(DIR + s.clips[kind])} style={{width: w, height: h, display: 'block'}} muted />
    </Sequence>
  );
};
/** A clip that starts at another time of its segment (S1: the B5 lag and the C3 deletes, shown first). */
const ClipFrom: React.FC<{seg: string; kind: string; w: number; h: number; from: number; at: number; dur: number}> = ({seg, kind, w, h, from, at: start, dur}) => {
  const s = REC.segs[seg];
  if (!s?.clips?.[kind]) return <div style={{width: w, height: h, background: blankOf(kind)}} />;
  return (
    <Sequence from={start} durationInFrames={dur} layout="none">
      <OffthreadVideo src={staticFile(DIR + s.clips[kind])} startFrom={Math.max(0, from - s.a)} style={{width: w, height: h, display: 'block'}} muted />
    </Sequence>
  );
};

/** Chrome-like tab strip and address bar (headless Chrome has none). */
const BrowserChrome: React.FC<{press: number}> = ({press}) => (
  <>
    <div style={{position: 'absolute', left: 0, top: 0, width: BR.w, height: BAR, background: '#1F1F1F', display: 'flex', alignItems: 'flex-end', paddingLeft: 86}}>
      {[0, 1, 2].map((i) => <div key={i} style={{position: 'absolute', left: 20 + i * 22, top: 18, width: 12, height: 12, borderRadius: 6, background: ['#FF5F57', '#FEBC2E', '#28C840'][i]}} />)}
      <div style={{height: 40, width: 280, background: '#35363A', borderRadius: '10px 10px 0 0', display: 'flex', alignItems: 'center', padding: '0 16px', fontFamily: FONT, fontSize: 19, color: '#E8EAED', gap: 10}}>
        <div style={{width: 15, height: 15, borderRadius: 4, background: 'linear-gradient(135deg,#61DAFB,#4F8CFF)'}} /> task-board
      </div>
    </div>
    <div style={{position: 'absolute', left: 0, top: BAR, width: BR.w, height: URL_H, background: '#35363A', display: 'flex', alignItems: 'center', gap: 18, padding: '0 18px', borderBottom: '1px solid #4A4C50', boxSizing: 'border-box'}}>
      {['←', '→'].map((t) => <div key={t} style={{fontFamily: FONT, fontSize: 24, color: '#9AA0A6', width: 20, textAlign: 'center'}}>{t}</div>)}
      <div style={{width: 34, height: 34, borderRadius: 17, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `rgba(255,255,255,${0.18 * press})`, fontFamily: FONT, fontSize: 24, color: '#E8EAED'}}>⟳</div>
      <div style={{flex: 1, height: 38, borderRadius: 19, background: '#202124', display: 'flex', alignItems: 'center', padding: '0 18px', fontFamily: FONT, fontSize: 20, color: '#E8EAED'}}>
        <span style={{color: '#9AA0A6', marginRight: 10}}>ⓘ</span>localhost:5173
      </div>
    </div>
  </>
);
const RELOAD = {x: BR.x + 18 + 20 + 18 + 20 + 18 + 17, y: BR.y + BAR + URL_H / 2};

// ---------------------------------------------------------------- outlines on the page, in the console and in the terminal
type OL = {from: number; to: number; mark: string; pick: (m: Marks) => Box | null | undefined; where: 'app' | 'console'; pad?: number; color?: string};
const rowsOf = (m: Marks, re: RegExp) => m.console.filter((c) => re.test(c.text));
const union = (bs: (Box | null | undefined)[]): Box | null => {
  const b = bs.filter(Boolean) as Box[];
  if (!b.length) return null;
  const x0 = Math.min(...b.map((r) => r.x)), y0 = Math.min(...b.map((r) => r.y));
  return {x: x0, y: y0, w: Math.max(...b.map((r) => r.x + r.w)) - x0, h: Math.max(...b.map((r) => r.y + r.h)) - y0};
};
/** one outline per matching console row; `pick`: which of the matching rows (negative = from the end) */
const consoleOL = (mark: string, re: RegExp, picks: number[], from: number | number[], to: number, color?: string): OL[] =>
  picks.map((k, i) => ({from: Array.isArray(from) ? from[i] : from, to, mark, pick: (m) => rowsOf(m, re).at(k), where: 'console', color, pad: 2}));
/** the last n console rows (any text) */
const lastOL = (mark: string, n: number, from: number, to: number, color?: string): OL[] =>
  Array.from({length: n}, (_, i) => ({from, to, mark, pick: (m: Marks) => m.console.at(-n + i), where: 'console' as const, color, pad: 2}));
const rowOL = (mark: string, i: number, from: number, to: number, color?: string): OL => ({from, to, mark, pick: (m) => m.rows[i], where: 'app', color, pad: 2});
const TL_RE = /^TaskList render/;
const UP_RE = /^List section update/;
const NT_RE = /^NewTask render/;
const OUTLINES: OL[] = [
  // A2: the four TaskList render lines (the first one is the load)
  ...consoleOL('A2', TL_RE, [1, 2, 3, 4], W('A2', 1, 'TaskList'), end('A2') - 4, AMBER),
  // A6: the 100 ms of every letter
  ...consoleOL('A6b', UP_RE, [-4, -3, -2, -1], W('A6', 4, 'update'), at('A6', 5), AMBER),
  // B2: 0 ms for every letter, no TaskList render; then Add → TaskList render + 100 ms
  ...consoleOL('B2a', UP_RE, [-5, -4, -3, -2, -1], W('B2', 1, 'zero'), at('B2', 3), GREEN),
  ...lastOL('B2b', 2, W('B2', 3, 'time'), at('B2', 4), AMBER),
  // B5: TaskList render + 100 ms are back
  ...lastOL('B5', 2, W('B5', 1, 'TaskList'), end('B5') - 4, RED),
  // C3: Buy milk is back
  rowOL('C3b', 1, W('C3', 2, 'Buy'), end('C3') - 4, RED),
  // C5: one TaskList render + 100 ms for each delete
  ...consoleOL('C5a', TL_RE, [-2, -1], W('C5', 1, 'TaskList'), at('C5', 2), AMBER),
  ...consoleOL('C5a', UP_RE, [-2, -1], W('C5', 1, 'TaskList'), at('C5', 2), AMBER),
  // C7: 0 ms (through the time explanation), then 100 ms for the new task
  ...consoleOL('C7a', UP_RE, [-5, -4, -3, -2, -1], W('C7', 2, 'zero'), at('C7', 4), GREEN),
  ...consoleOL('C7b', UP_RE, [-1], W('C7', 4, 'expected'), end('C7') - 4, AMBER),
  // D4: only NewTask render (DevTools folds the same line printed again into one row with a count)
  ...consoleOL('D4a', NT_RE, [-1], W('D4', 1, 'NewTask'), at('D4', 2), GREEN),
];
const Outlines: React.FC<{f: number; dtTop: number}> = ({f, dtTop}) => (
  <>
    {OUTLINES.map((o, i) => {
      if (f < o.from - 2 || f >= o.to) return null;
      const m = REC.marks[o.mark];
      const b = m && o.pick(m);
      if (!b) return null;
      if (o.where === 'console' && (b.y < 0 || b.y + b.h > DT_H)) return null; // scrolled out of the console
      const op = win(f, o.from, o.to, 8);
      const pad = o.pad ?? 6;
      const top = o.where === 'app' ? CH : dtTop;
      const c = o.color ?? BLUE;
      return (
        <div key={i} style={{position: 'absolute', left: b.x - pad, top: top + b.y - pad, width: b.w + pad * 2, height: b.h + pad * 2, border: `4px solid ${c}`, borderRadius: 10,
          opacity: op, boxShadow: `0 0 0 4px ${c}33`, boxSizing: 'border-box'}} />
      );
    })}
  </>
);
/** C4: the lint warning and the plugin name in the terminal (inside the editor frame). */
const TermMarks: React.FC<{f: number}> = ({f}) => {
  const m = REC.termMarks?.C4;
  if (!m) return null;
  const lo = win(f, W('C4', 3, 'says'), end('C4'), 8);
  const bx = (b: Box, c: string, o: number, pad: number) =>
    o > 0 ? <div style={{position: 'absolute', left: b.x - pad, top: b.y - pad, width: b.w + pad * 2, height: b.h + pad * 2, border: `4px solid ${c}`, borderRadius: 8, opacity: o, boxShadow: `0 0 0 4px ${c}33`, boxSizing: 'border-box'}} /> : null;
  return bx(m.line, AMBER, lo, 4);
};

// ---------------------------------------------------------------- the viewer's pointer for the address-bar Reload
const Arrow: React.FC<{x: number; y: number; o: number; ring: number}> = ({x, y, o, ring}) => (
  <>
    {ring > 0 && ring < 1 ? <div style={{position: 'absolute', left: x - 24, top: y - 24, width: 48, height: 48, borderRadius: 24, border: '3px solid rgba(80,180,255,0.9)', opacity: 1 - ring, transform: `scale(${0.4 + ring})`}} /> : null}
    <svg width={34} height={40} viewBox="0 0 17 20" style={{position: 'absolute', left: x - 2, top: y - 2, opacity: o, filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.45))'}}>
      <path d="M1 1 L1 15.5 L4.6 12.2 L7.2 18.2 L9.6 17.2 L7.1 11.3 L12.2 11.3 Z" fill="#fff" stroke="#111" strokeWidth={1.1} strokeLinejoin="round" />
    </svg>
  </>
);
const reloadPointer = (f: number) => {
  const i = RELOADS.findIndex((r) => f >= r - 30 && f < r + 36);
  if (i < 0) return {el: null, press: 0};
  const t = RELOADS[i];
  const a = t - 30;
  const p = fade(f, a + 4, 24);
  const x = BR.x + 380 + (RELOAD.x - BR.x - 380) * p;
  const y = BR.y + 330 + (RELOAD.y - BR.y - 330) * p;
  return {el: <Arrow x={x} y={y} o={win(f, a, t + 36, 8)} ring={(f - t) / 14} />, press: win(f, t - 2, t + 10, 3)};
};

/** A Mermaid SVG with frame-driven CSS (reveals, highlights). */
const Mermaid: React.FC<{name: string; css: string; w: number; h: number}> = ({name, css, w, h}) => (
  <div style={{width: w, height: h}}>
    <style>{css}</style>
    <div style={{width: w, height: h}} dangerouslySetInnerHTML={{__html: SVG[name].replace('<svg ', '<svg preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%" ')}} />
  </div>
);
const show = (dg: string, node: string, o: number, extra = '') => `#d-${dg} [id^="d-${dg}-flowchart-${node}-"]{opacity:${o};${extra}}`;
const hot = (dg: string, node: string, o: number, color = PINK) =>
  o > 0 ? `#d-${dg} [id^="d-${dg}-flowchart-${node}-"] rect, #d-${dg} [id^="d-${dg}-flowchart-${node}-"] path{stroke:${color} !important;stroke-width:${2 + 3 * o}px !important;}` : '';
const grey = (dg: string, node: string, o: number) => (o > 0 ? `#d-${dg} [id^="d-${dg}-flowchart-${node}-"] rect{fill:#1A1F2A !important;stroke:#5A6478 !important;stroke-dasharray:8 6} #d-${dg} [id^="d-${dg}-flowchart-${node}-"] .nodeLabel{color:#9AA4B8 !important}` : '');
const cluster = (dg: string, name: string, o: number) => `#d-${dg}-${name}{opacity:${o}}`;
const edge = (dg: string, e: string, p: number, color?: string, width = 0) =>
  `#d-${dg}-${e}{stroke-dasharray:900;stroke-dashoffset:${900 * (1 - p)};opacity:${p > 0 ? 1 : 0};${color ? `stroke:${color} !important;stroke-width:${2 + width}px !important;` : ''}}`;
const elabel = (dg: string, e: string, o: number) => `#d-${dg} .edgeLabels .label[data-id="${e}"], #d-${dg} .edgeLabels [data-id="${e}"]{opacity:${o}}`;
const span = (dg: string, cls: string, o: number, color: string) => `#d-${dg} span.${cls}{opacity:${o};color:${color};font-weight:700}`;
const noClusterBox = (dg: string) => `#d-${dg} .cluster rect{stroke-opacity:0 !important;fill-opacity:0 !important}`;
const arrows = (dg: string) => `#d-${dg} marker path{fill:#5EC8FF !important}`;

// ---------------------------------------------------------------- side panels over the browser column
const SidePanel: React.FC<{o: number; children: React.ReactNode; top?: number; h?: number}> = ({o, children, top = 0, h = BR.h}) =>
  o <= 0 ? null : (
    <div style={{position: 'absolute', left: 0, top, width: BR.w, height: h, background: 'radial-gradient(900px 700px at 50% 30%, #13213B 0%, #0B1222 75%)', opacity: o, fontFamily: FONT,
      boxSizing: 'border-box', padding: '30px 40px', color: T, borderTop: top ? '1px solid rgba(255,255,255,0.12)' : 'none'}}>{children}</div>
  );
const Chip: React.FC<{o: number; color?: string; children: React.ReactNode; size?: number}> = ({o, color = BLUE, children, size = 32}) => (
  <div style={{display: 'inline-block', fontFamily: FONT, padding: '10px 22px', borderRadius: 14, border: `3px solid ${color}`, background: `${color}22`, fontSize: size, fontWeight: 700, color: '#FFFFFF',
    opacity: o, transform: `translateY(${(1 - o) * 8}px)`}}>{children}</div>
);
const Step: React.FC<{o: number; children: React.ReactNode; color?: string; size?: number; mt?: number}> = ({o, children, color = T, size = 32, mt = 16}) => (
  <div style={{display: 'flex', gap: 14, alignItems: 'baseline', fontSize: size, lineHeight: 1.3, color, opacity: o, transform: `translateX(${(1 - o) * -14}px)`, marginTop: mt}}>{children}</div>
);
/** an outline box that fades in (cards, code) */
const Ring: React.FC<{o: number; color?: string; children: React.ReactNode; pad?: string}> = ({o, color = PINK, children, pad = '0 6px'}) => (
  <span style={{padding: pad, borderRadius: 8, boxShadow: `0 0 0 ${3 * o}px ${color}`, background: o > 0 ? `${color}${Math.round(0x22 * o).toString(16).padStart(2, '0')}` : 'transparent'}}>{children}</span>
);

/** L1: the StrictMode label next to main.tsx (over the editor). */
const StrictChip: React.FC<{f: number}> = ({f}) => {
  const o = win(f, W('L1', 1, 'development'), W('L1', 1, 'remove'), 10);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 60, right: 60, bottom: 60, opacity: o, padding: '18px 26px', borderRadius: 16, background: 'rgba(11,18,34,0.94)', border: `3px solid ${AMBER}`, fontFamily: FONT, color: T}}>
      <div style={{fontSize: 32, fontWeight: 700}}>{mono('<StrictMode>', '#FFD58A')} · development only: renders every component two times</div>
    </div>
  );
};
/** A2: the counter next to the console. */
const CounterA2: React.FC<{f: number; dtTop: number}> = ({f, dtTop}) => {
  const o = win(f, W('A2', 1, 'four'), end('A2'), 10);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', right: 18, top: CH + APP_H - 80, opacity: o}}>{/* in the empty part of the page, not over the console lines */}
      <div style={{padding: '10px 22px', borderRadius: 14, border: `3px solid ${AMBER}`, background: '#0B1222', fontFamily: FONT, fontSize: 30, fontWeight: 700, color: '#FFFFFF'}}>TaskList: 4 renders, tasks changed: 0</div>
    </div>
  );
};
/** A6 beat 1: the line we want the Profiler to print; its three parts outlined one by one. */
const ProfilerCard: React.FC<{f: number}> = ({f}) => {
  const o = win(f, at('A6', 1), at('A6', 2), 12);
  if (o <= 0) return null;
  const a = ramp(f, W('A6', 1, 'Which'), 8), b = ramp(f, W('A6', 1, 'Is'), 8), c = ramp(f, W('A6', 1, 'long'), 8);
  return (
    <SidePanel o={o}>
      <div style={{fontSize: 34, fontWeight: 700, marginTop: 120}}>What we want to print</div>
      <div style={{marginTop: 40, padding: '26px 24px', borderRadius: 14, background: '#1B1B1B', border: '1px solid #3C3C3C', fontFamily: MONO, fontSize: 31, color: '#E8EAED', whiteSpace: 'nowrap'}}>
        <Ring o={a} color={BLUE}>List section</Ring> <Ring o={b} color={AMBER}>update</Ring>: <Ring o={c} color={GREEN}>100 ms</Ring>
      </div>
      <Step o={a} size={30} mt={40}><span style={{color: BLUE}}>●</span><span>which part are we measuring?</span></Step>
      <Step o={b} size={30} mt={14}><span style={{color: AMBER}}>●</span><span>the first time, or an update?</span></Step>
      <Step o={c} size={30} mt={14}><span style={{color: GREEN}}>●</span><span>how long did React spend on it?</span></Step>
    </SidePanel>
  );
};
/** A6 beat 5: three ways to look at the app. */
const ThreeWays: React.FC<{f: number}> = ({f}) => {
  const o = win(f, W('A6', 5, 'render') - 8, end('A6'), 12); // no empty panel before the first row
  if (o <= 0) return null;
  const row = (o2: number, a: string, b: string, c: string) => (
    <Step o={o2} size={32} mt={26}><span style={{color: c, fontWeight: 700, minWidth: 190}}>{a}</span><span style={{color: GREY}}>→</span><span>{b}</span></Step>
  );
  return (
    <SidePanel o={o} top={CH + APP_H} h={DT_H}>
      {row(ramp(f, W('A6', 5, 'render')), 'render logs', 'which components ran', BLUE)}
      {row(ramp(f, W('A6', 5, 'lag')), 'lag', 'what the user feels', AMBER)}
      {row(ramp(f, W('A6', 5, 'Profiler')), 'Profiler', 'where the time went', GREEN)}
    </SidePanel>
  );
};
/** B1 beat 3: the Object.is card (NOT typed into the file) and the a / b / c reference picture. */
const ObjectIsCard: React.FC<{f: number}> = ({f}) => {
  const o = win(f, W('B1', 3, 'strings') - 8, end('B1'), 12); // no empty panel before the first line
  if (o <= 0) return null;
  const l1 = ramp(f, W('B1', 3, 'strings'), 8);
  const l2 = ramp(f, W('B1', 3, 'arrays'), 8);
  const l3 = ramp(f, W('B1', 3, 'Two'), 8);
  const l4 = ramp(f, W('B1', 3, 'c'), 8);
  const l5 = ramp(f, W('B1', 3, "That's"), 8);
  const pic = ramp(f, W('B1', 3, 'Both'), 10);
  const line = (op: number, code: string, cmt = '', c = GREY) => (
    <div style={{opacity: op, whiteSpace: 'pre'}}>{code}{cmt ? <span style={{color: c}}>{cmt}</span> : null}</div>
  );
  const arr = (name: string, target: string, c: string, op: number) => (
    <div style={{display: 'flex', alignItems: 'center', gap: 16, opacity: op, marginTop: 14}}>
      <div style={{width: 56, textAlign: 'center', fontFamily: MONO, fontSize: 32, color: '#FFD58A'}}>{name}</div>
      <div style={{fontSize: 30, color: GREY}}>→</div>
      <div style={{padding: '8px 18px', borderRadius: 10, border: `3px solid ${c}`, background: `${c}22`, fontSize: 28, fontWeight: 700}}>{target}</div>
    </div>
  );
  return (
    <SidePanel o={o}>
      <div style={{fontSize: 30, fontWeight: 700, color: GREY}}>not in the file · only to read</div>
      <div style={{marginTop: 18, padding: '20px 22px', borderRadius: 14, background: '#1B1B1B', border: '1px solid #3C3C3C', fontFamily: MONO, fontSize: 25, lineHeight: 1.55, color: '#E8EAED'}}>
        {line(l1, "Object.is('milk', 'milk')", ' // true', GREEN)}
        {line(l2, "const a = ['Buy milk']")}
        {line(l2, "const b = ['Buy milk']")}
        {line(l3, 'Object.is(a, b)', ' // false', RED)}
        {line(l4, 'const c = a')}
        {line(l5, 'Object.is(a, c)', ' // true', GREEN)}
      </div>
      <div style={{marginTop: 30, opacity: pic}}>
        {arr('a', 'Array 1', GREEN, pic)}
        {arr('c', 'Array 1', GREEN, pic)}
        {arr('b', 'Array 2', AMBER, pic)}
      </div>
    </SidePanel>
  );
};
/** B2 beat 4: what memo checks. */
const MemoRules: React.FC<{f: number}> = ({f}) => {
  const o = win(f, at('B2', 4), at('B2', 5), 12);
  if (o <= 0) return null;
  const row = (op: number, a: string, b: string, c: string) => (
    <div style={{display: 'flex', justifyContent: 'space-between', gap: 16, padding: '16px 18px', borderRadius: 12, background: '#1B2130', border: `2px solid ${c}55`, marginTop: 14, opacity: op, fontSize: 28}}>
      <span>{a}</span><span style={{color: c, fontWeight: 700, whiteSpace: 'nowrap'}}>{b}</span>
    </div>
  );
  return (
    <SidePanel o={o}>
      <div style={{fontSize: 34, fontWeight: 700, marginTop: 60, marginBottom: 14}}>{mono('memo')}: when does TaskList render?</div>
      {row(1, 'parent renders, props the same', 'usually skipped', GREEN)}
      {row(ramp(f, at('B2', 4) + 14), 'props changed', 'renders', AMBER)}
      {row(ramp(f, W('B2', 4, 'own')), 'its own state changes', 'renders', AMBER)}
      {row(ramp(f, W('B2', 4, 'context')), 'a context it reads changes', 'renders', AMBER)}
      <div style={{fontSize: 27, color: GREY, marginTop: 30, opacity: ramp(f, W('B2', 4, 'performance'))}}>a performance optimization, not a promise</div>
    </SidePanel>
  );
};
/** D2: MOVE-DOWN (Mermaid) over the browser column while the code moves. */
const MoveDown: React.FC<{f: number}> = ({f}) => {
  const o = win(f, at('D2', 1), end('D2'), 12);
  if (o <= 0) return null;
  const aft = ramp(f, W('D2', 1, 'component'), 12);
  const css = [
    cluster('MOVE-DOWN', 'BEFORE', 1), show('MOVE-DOWN', 'b1', 1), show('MOVE-DOWN', 'b2', 1), edge('MOVE-DOWN', 'L_b1_b2_0', 1),
    cluster('MOVE-DOWN', 'AFTER', aft), show('MOVE-DOWN', 'a1', aft), show('MOVE-DOWN', 'a2', aft), show('MOVE-DOWN', 'a3', aft),
    edge('MOVE-DOWN', 'L_a1_a2_0', aft), edge('MOVE-DOWN', 'L_a1_a3_0', aft), hot('MOVE-DOWN', 'a2', aft, GREEN), hot('MOVE-DOWN', 'b1', 1, AMBER),
    arrows('MOVE-DOWN'),
  ].join('\n');
  return (
    <SidePanel o={o}>
      <div style={{fontSize: 34, fontWeight: 700}}>Move the state down</div>
      <div style={{marginTop: 20}}><Mermaid name="MOVE-DOWN" css={css} w={678} h={380} /></div>
      <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 24, fontSize: 25}}>
        <div style={{width: 320, color: '#FFD0D0'}}>key → TaskBoard → TaskList (100 ms)</div>
        <div style={{width: 300, color: '#B9F5D0', opacity: aft}}>key → NewTask only</div>
      </div>
    </SidePanel>
  );
};

const Screens: React.FC = () => {
  const f = useCurrentFrame();
  const seg = segAt(f);
  if (f < SPLIT_FROM - 20 || !seg) return null;
  const o = ramp(f, SPLIT_FROM - 18, 18);
  const dtOpen = ramp(f, DT_OPEN - 4, 14);
  const dtTop = CH + APP_H + DT_H * (1 - dtOpen);
  const rp = reloadPointer(f);
  const blank = RELOADS.some((r) => f >= r + 2 && f < r + 7);
  return (
    <>
      <Frame r={ED} o={o}>
        {SEG_NAMES.map((n) => (n === seg ? <Clip key={n} seg={n} kind="editor" w={ED.w} h={ED.h} /> : null))}
        <TermMarks f={f} />
        <StrictChip f={f} />
      </Frame>
      <Frame r={BR} o={o} dx={(1 - o) * 120} bg="#FFFFFF">
        <div style={{position: 'absolute', left: 0, top: CH, width: BR.w, height: APP_H, opacity: blank ? 0 : 1}}>
          {SEG_NAMES.map((n) => (n === seg ? <Clip key={n} seg={n} kind="app" w={BR.w} h={APP_H} /> : null))}
        </div>
        {dtOpen > 0 ? (
          <div style={{position: 'absolute', left: 0, top: dtTop, width: BR.w, height: DT_H, borderTop: '1px solid #3C3C3C', background: '#282828'}}>
            {SEG_NAMES.map((n) => (n === seg ? <Clip key={n} seg={n} kind="devtools" w={BR.w} h={DT_H} /> : null))}
          </div>
        ) : null}
        <BrowserChrome press={rp.press} />
        <Outlines f={f} dtTop={dtTop} />
        <CounterA2 f={f} dtTop={dtTop} />
        <ProfilerCard f={f} />
        <ThreeWays f={f} />
        <ObjectIsCard f={f} />
        <MemoRules f={f} />
        <MoveDown f={f} />
      </Frame>
      {rp.el}
    </>
  );
};

// =====================================================================================================================
// Full-screen parts: Mermaid diagrams, tables, code cards, the channel line. Each part has a window [from, to); parts
// that touch share one background.
// =====================================================================================================================
const Card: React.FC<{o: number; title: React.ReactNode; children?: React.ReactNode; caption?: React.ReactNode; capO?: number}> = ({o, title, children, caption, capO = 0}) => (
  <AbsoluteFill style={{opacity: o}}>
    <div style={{position: 'absolute', left: 30, top: 24, width: 1860, height: 966, borderRadius: 14, background: 'radial-gradient(1200px 700px at 50% 40%, #12203A 0%, #0A1222 70%)', boxShadow: shadow}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 64, textAlign: 'center', fontFamily: FONT, fontWeight: 700, fontSize: 46, color: '#EAF2FF'}}>{title}</div>
    {children}
    {caption ? <div style={{position: 'absolute', left: 0, right: 0, top: 880, textAlign: 'center', opacity: capO, fontFamily: FONT, fontSize: 38, color: '#B9D3FF'}}>{caption}</div> : null}
  </AbsoluteFill>
);
const DiagramCard: React.FC<{o: number; title: React.ReactNode; name: string; css: string; caption?: React.ReactNode; capO?: number; left?: number; top?: number; w?: number; h?: number; children?: React.ReactNode}> = ({o, title, name, css, caption, capO, left = 180, top = 150, w = 1560, h = 700, children}) => (
  <Card o={o} title={title} caption={caption} capO={capO}>
    <div style={{position: 'absolute', left, top, width: w, height: h}}>
      <Mermaid name={name} css={css} w={w} h={h} />
    </div>
    {children}
  </Card>
);
/** A simple table: cols (the first may be ''), rows revealed one by one (op per row), cells as React nodes. */
const Table: React.FC<{cols: React.ReactNode[]; rows: {cells: React.ReactNode[]; o: number; hot?: string}[]; widths: number[]; size?: number; left?: number; top?: number}> = ({cols, rows, widths, size = 34, left, top = 210}) => {
  const total = widths.reduce((a, b) => a + b, 0);
  const x0 = left ?? (1920 - total) / 2;
  const cell = (c: React.ReactNode, i: number, head: boolean, color?: string) => (
    <div key={i} style={{width: widths[i], boxSizing: 'border-box', padding: '18px 22px', fontSize: head ? size - 4 : size, fontWeight: head || i === 0 ? 700 : 500,
      color: head ? '#9CC9FF' : i === 0 ? '#EAF2FF' : color ?? T, borderLeft: i ? '1px solid rgba(255,255,255,0.10)' : 'none'}}>{c}</div>
  );
  return (
    <div style={{position: 'absolute', left: x0, top, width: total, fontFamily: FONT}}>
      <div style={{display: 'flex', borderBottom: '2px solid #3B82F6'}}>{cols.map((c, i) => cell(c, i, true))}</div>
      {rows.map((r, k) => (
        <div key={k} style={{display: 'flex', opacity: r.o, transform: `translateY(${(1 - r.o) * 10}px)`, borderBottom: '1px solid rgba(255,255,255,0.10)', background: r.hot ? `${r.hot}18` : 'transparent'}}>
          {r.cells.map((c, i) => cell(c, i, false))}
        </div>
      ))}
    </div>
  );
};
type Part = (f: number, o: number) => React.ReactNode;

/**
 * A3: the parent renders its children; render vs commit. Built in React (no Mermaid): every element has its final place
 * from the first frame and only fades / highlights in, so nothing moves. Left stage: the real app (frozen frames of the
 * A2 typing) → the TaskBoard code → the four TaskList renders. Right column: the component tree; under it the rule card
 * (beat 1), then the render → compare → commit steps (beat 2).
 */
const A3_SEG = 'SA';
const A3_BEFORE = 6638; // recorded frame: the box is still empty, two console lines (the load)
const A3_AFTER = 6644;  // recorded frame: "m" typed, TaskBoard render + TaskList render printed again
const A3_CODE: [number, string][] = [
  [18, 'function TaskBoard() {'],
  [19, '  const [tasks, setTasks] = useState(FIRST_TASKS)'],
  [20, "  const [text, setText] = useState('')"],
  [21, "  console.log('TaskBoard render')"],
  [22, ''],
  [23, '  function handleAdd() { ··· }'],
  [30, ''],
  [31, '  return ('],
  [32, '    <main>'],
  [33, '      <h1>My tasks</h1>'],
  [34, '      <div className="add">'],
  [35, '        <input'],
  [36, '          placeholder="New task"'],
  [37, '          value={text}'],
  [38, '          onChange={(e) => setText(e.target.value)}'],
  [39, '        />'],
  [40, '        <button onClick={handleAdd}>Add</button>'],
  [41, '      </div>'],
  [42, '      <TaskList tasks={tasks} />'],
  [43, '    </main>'],
  [44, '  )'],
  [45, '}'],
];
const A3_FS = 26, A3_LH = 34;
const A3_STAGE = {x: 70, y: 150, w: 1090, h: 830};
const A3_NODE = {x: 1310, w: 440, h: 120, tb: 180, tl: 390};
const A3_RX = 1215, A3_RW = 630; // the card / steps under the tree

const FrozenClip: React.FC<{kind: string; at: number; w: number; h: number}> = ({kind, at: fr, w, h}) => {
  const s = REC.segs[A3_SEG];
  if (!s?.clips?.[kind]) return <div style={{width: w, height: h, background: blankOf(kind)}} />;
  return (
    <Freeze frame={fr - s.a}>
      <OffthreadVideo src={staticFile(DIR + s.clips[kind])} style={{width: w, height: h, display: 'block'}} muted />
    </Freeze>
  );
};
const Box3: React.FC<{x: number; y: number; w: number; h: number; o: number; color: string; pad?: number}> = ({x, y, w, h, o, color, pad = 4}) =>
  o > 0 ? <div style={{position: 'absolute', left: x - pad, top: y - pad, width: w + pad * 2, height: h + pad * 2, border: `4px solid ${color}`, borderRadius: 10, opacity: o, boxShadow: `0 0 0 4px ${color}33`, boxSizing: 'border-box'}} /> : null;
const Arrow3: React.FC<{x: number; y1: number; y2: number; o: number; color?: string}> = ({x, y1, y2, o, color = '#5EC8FF'}) =>
  o > 0 ? (
    <svg style={{position: 'absolute', left: x - 14, top: y1, opacity: o}} width={28} height={y2 - y1}>
      <line x1={14} y1={0} x2={14} y2={y2 - y1 - 12} stroke={color} strokeWidth={4} />
      <path d={`M3 ${y2 - y1 - 14} L14 ${y2 - y1} L25 ${y2 - y1 - 14} Z`} fill={color} />
    </svg>
  ) : null;

const TREE: Part = (f, o) => {
  const w0 = (word: string, nth = 0) => W('A3', 0, word, nth);
  const w1 = (word: string, nth = 0) => W('A3', 1, word, nth);
  const w2 = (word: string, nth = 0) => W('A3', 2, word, nth);
  const B1 = at('A3', 1), B2 = at('A3', 2);
  // ---- beat 0: the app, then the code
  const typed = f >= w0('M');
  const codeIn = ramp(f, w0('input'), 10);
  const app = 1 - codeIn;
  const s = 1.25, APPC = 290, DTC = 250;
  const bw = BR.w * s, bh = (CH + APPC + DTC) * s;
  const bx = (1920 - bw) / 2, by = A3_STAGE.y + 4; // nothing else is on screen yet: centred
  const inputO = ramp(f, w0('M'), 6), logO = ramp(f, w0('M') + 4, 8);
  const code = codeIn * (1 - fade(f, B2 - 12, 12));
  const band: [number, number, string][] = [ // [line index, opacity, colour]
    [14, win(f, w0('calls'), w0('when'), 8), BLUE],
    [2, win(f, w0('text', 1), w0('when'), 8), BLUE],
    [0, win(f, w0('renders'), w0('returns'), 8), BLUE],
    [7, win(f, w0('returns'), w0('TaskList'), 8), BLUE],
    [18, win(f, w0('TaskList'), B2, 8), AMBER],
  ];
  const badge = win(f, w0('state'), B1, 10);
  const cardTop = A3_STAGE.y + 2;
  const lineY = (i: number) => cardTop + 52 + 12 + i * A3_LH;
  // ---- the tree
  const tbO = ramp(f, w0('renders'), 10);
  const pulse = win(f, w0('calls', 1), w0('calls', 1) + 36, 8);
  const tlO = ramp(f, w0('TaskList'), 10);
  const tlHot = ramp(f, w1('TaskList'), 10);
  const same = ramp(f, w1('same'), 10);
  const node = (y: number, name: string, op: number, ring: number, ringC: string, cap: React.ReactNode) =>
    op > 0 ? (
      <div style={{position: 'absolute', left: A3_NODE.x, top: y, width: A3_NODE.w, height: A3_NODE.h, boxSizing: 'border-box', borderRadius: 16, opacity: op,
        background: '#15203A', border: `3px solid ${ring > 0 ? ringC : '#3A4A6A'}`, boxShadow: ring > 0 ? `0 0 ${10 + 30 * ring}px ${ringC}${Math.round(0x99 * ring).toString(16).padStart(2, '0')}` : 'none',
        fontFamily: FONT, textAlign: 'center'}}>
        <div style={{marginTop: 16, fontFamily: MONO, fontSize: 38, fontWeight: 700, color: K.comp}}>{name}</div>
        <div style={{marginTop: 8, fontSize: 27, height: 34}}>{cap}</div>
      </div>
    ) : null;
  // ---- beat 1: the rule card
  const rule = ramp(f, w1('rule'), 10) * (1 - fade(f, B2 - 12, 12));
  const r1 = ramp(f, w1('default'), 10), r2 = ramp(f, w1('does'), 10);
  // ---- beat 2: four renders, No, render → compare → commit
  const cnt = ramp(f, B2, 10);
  const q = ramp(f, w2('updates'), 10), no = ramp(f, w2('No'), 8);
  const rd = ramp(f, w2('Render'), 10);
  const cp = ramp(f, w2('compares'), 10), sm = ramp(f, w2('same'), 10), nth = ramp(f, w2('nothing'), 10);
  const up = ramp(f, w2('Updating'), 10), cm = ramp(f, w2('commit'), 10);
  const endO = ramp(f, w2('so', 1), 12);
  const stepBox = (y: number, h: number, op: number, color: string, children: React.ReactNode) =>
    op > 0 ? (
      <div style={{position: 'absolute', left: A3_RX, top: y, width: A3_RW, height: h, boxSizing: 'border-box', padding: '12px 22px', borderRadius: 14, opacity: op,
        background: `${color}1A`, border: `3px solid ${color}`, fontFamily: FONT, color: T}}>{children}</div>
    ) : null;
  const tlBottom = A3_NODE.tl + A3_NODE.h;
  return (
    <Card o={o} title={<>Why does the child component {grad('re-render')}?</>}>
      {/* left stage: the real app, frozen on the moment of the letter */}
      {app > 0 ? (
        <div style={{position: 'absolute', left: bx, top: by, width: BR.w, height: CH + APPC + DTC, transform: `scale(${s})`, transformOrigin: '0 0', opacity: app,
          borderRadius: 12, overflow: 'hidden', boxShadow: shadow, background: '#FFFFFF'}}>
          <div style={{position: 'absolute', left: 0, top: CH, width: BR.w, height: APPC, overflow: 'hidden'}}>
            <FrozenClip kind="app" at={typed ? A3_AFTER : A3_BEFORE} w={BR.w} h={APP_H} />
          </div>
          <div style={{position: 'absolute', left: 0, top: CH + APPC, width: BR.w, height: DTC, overflow: 'hidden', background: '#282828'}}>
            <FrozenClip kind="devtools" at={typed ? A3_AFTER : A3_BEFORE} w={BR.w} h={DT_H} />
          </div>
          <BrowserChrome press={0} />
          <Box3 x={32} y={CH + 69} w={608} h={44} o={inputO} color={BLUE} />
          <Box3 x={6} y={CH + APPC + 148} w={746} h={70} o={logO} color={AMBER} pad={2} />
        </div>
      ) : null}
      {/* left stage: the TaskBoard code (App.tsx, as typed in L03) */}
      {code > 0 ? (
        <div style={{position: 'absolute', left: A3_STAGE.x, top: cardTop, width: A3_STAGE.w, height: 52 + 24 + A3_CODE.length * A3_LH, opacity: code,
          borderRadius: 12, overflow: 'hidden', background: K.win, boxShadow: shadow}}>
          <div style={{height: 52, background: K.side, display: 'flex', alignItems: 'flex-end'}}>
            <div style={{height: 44, padding: '0 22px', display: 'flex', alignItems: 'center', gap: 10, background: K.win, borderTop: `2px solid ${BLUE}`, fontFamily: FONT, fontSize: 22, color: '#E8EAED'}}>
              <span style={{color: '#4FC1FF', fontWeight: 700, fontSize: 18}}>TSX</span> App.tsx
            </div>
          </div>
          {band.map(([i, op, c]) => (op > 0 ? (
            <div key={i} style={{position: 'absolute', left: 0, top: lineY(i) - cardTop - 2, width: A3_STAGE.w, height: A3_LH + 4, opacity: op, background: `${c}2E`, borderLeft: `6px solid ${c}`, boxSizing: 'border-box'}} />
          ) : null))}
          {A3_CODE.map(([n, t], i) => (
            <div key={i} style={{position: 'absolute', left: 0, top: lineY(i) - cardTop, height: A3_LH, display: 'flex', alignItems: 'center', fontFamily: MONO, fontSize: A3_FS, whiteSpace: 'pre'}}>
              <span style={{width: 70, textAlign: 'right', color: K.gutter, marginRight: 28}}>{n}</span>
              <CodeLine text={t} lang="tsx" />
            </div>
          ))}
          {badge > 0 ? (
            <div style={{position: 'absolute', left: 700, top: lineY(2) - cardTop - 6, opacity: badge, padding: '2px 16px', borderRadius: 10, background: '#0B1222', border: `3px solid ${GREEN}`,
              fontFamily: MONO, fontSize: 26, color: '#FFFFFF'}}>text: <span style={{color: K.str}}>''</span> → <span style={{color: K.str}}>'m'</span></div>
          ) : null}
        </div>
      ) : null}
      {/* left stage, beat 2: the four TaskList renders from the typing */}
      {cnt > 0 ? (
        <div style={{opacity: cnt}}>
          <div style={{position: 'absolute', left: 110, top: 210, width: 580, borderRadius: 12, overflow: 'hidden', background: '#282828', boxShadow: shadow}}>
            <div style={{height: 50, background: '#3C3C3C', display: 'flex', alignItems: 'center', padding: '0 22px', fontFamily: FONT, fontSize: 24, color: '#A8C7FA'}}>Console</div>
            {[0, 1, 2, 3].map((i) => {
              const n = ramp(f, w2('four') + i * 5, 6);
              return (
                <div key={i} style={{height: 66, display: 'flex', alignItems: 'center', gap: 22, padding: '0 22px', borderTop: '1px solid #3A3A3A', fontFamily: MONO, fontSize: 32, color: '#E8EAED'}}>
                  <div style={{width: 44, height: 44, borderRadius: 22, background: AMBER, color: '#111', fontFamily: FONT, fontWeight: 700, fontSize: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: n,
                    transform: `scale(${0.6 + 0.4 * n})`}}>{i + 1}</div>
                  TaskList render
                </div>
              );
            })}
          </div>
          <div style={{position: 'absolute', left: 740, top: 225, width: 400, fontFamily: FONT, fontSize: 38, lineHeight: 1.3, color: T, opacity: q}}>
            React updates the list on the page <b style={{color: AMBER}}>4 times</b>?
          </div>
          <div style={{position: 'absolute', left: 740, top: 420, fontFamily: FONT, fontSize: 110, fontWeight: 800, color: RED, opacity: no, transform: `scale(${0.85 + 0.15 * no})`, transformOrigin: 'left center'}}>No</div>
          <div style={{position: 'absolute', left: A3_STAGE.x, width: A3_STAGE.w, top: 720, textAlign: 'center', fontFamily: FONT, fontSize: 46, fontWeight: 700, color: '#FFFFFF', opacity: endO,
            padding: '26px 0', borderRadius: 16, background: 'rgba(255,255,255,0.05)', border: '2px solid rgba(255,255,255,0.16)'}}>
            a re-render does <span style={{color: AMBER}}>not</span> always<br />change the page
          </div>
        </div>
      ) : null}
      {/* right column: the component tree */}
      {node(A3_NODE.tb, 'TaskBoard', tbO, pulse, BLUE, <span style={{color: '#B9D3FF'}}>renders again</span>)}
      <Arrow3 x={A3_NODE.x + A3_NODE.w / 2} y1={A3_NODE.tb + A3_NODE.h} y2={A3_NODE.tl} o={tlO} />
      {tlO > 0 ? <div style={{position: 'absolute', left: A3_NODE.x + A3_NODE.w / 2 + 26, top: A3_NODE.tb + A3_NODE.h + 20, fontFamily: FONT, fontSize: 25, color: GREY, opacity: tlO}}>child in its JSX</div> : null}
      {node(A3_NODE.tl, 'TaskList', tlO, tlHot, AMBER, <>
        <span style={{color: '#FFD58A', opacity: tlHot}}>renders again</span>
        <span style={{color: GREY, opacity: same}}>  ·  </span>
        <span style={{color: GREEN, opacity: same}}>tasks: same</span>
      </>)}
      {/* beat 1: the rule */}
      {rule > 0 ? (
        <div style={{position: 'absolute', left: A3_RX, top: 570, width: A3_RW, height: 350, boxSizing: 'border-box', padding: '26px 30px', borderRadius: 18, opacity: rule,
          background: 'rgba(245,158,11,0.10)', border: `3px solid ${AMBER}`, fontFamily: FONT, color: T}}>
          <div style={{fontSize: 26, fontWeight: 700, letterSpacing: 3, color: AMBER}}>THE RULE</div>
          <div style={{marginTop: 14, fontSize: 36, fontWeight: 700, lineHeight: 1.3, color: '#FFFFFF', opacity: r1}}>By default, when a component renders, React also renders every child in its JSX.</div>
          <div style={{marginTop: 20, fontSize: 32, lineHeight: 1.3, color: '#FFD58A', opacity: r2}}>It does not check if the child's props changed.</div>
        </div>
      ) : null}
      {/* beat 2: render → compare → commit, joined to the TaskList node */}
      <Arrow3 x={A3_RX + A3_RW / 2} y1={tlBottom + 6} y2={572} o={rd} color={BLUE} />
      {stepBox(575, 100, rd, BLUE, <>
        <div style={{fontSize: 33, fontWeight: 800, color: '#9CC9FF'}}>1. Render</div>
        <div style={{fontSize: 27, marginTop: 2}}>React calls the components → JSX</div>
      </>)}
      <Arrow3 x={A3_RX + A3_RW / 2} y1={677} y2={707} o={cp} color={GREY} />
      {stepBox(709, 104, cp, GREY, <>
        <div style={{fontSize: 29, fontWeight: 700}}>compare old vs new: <span style={{color: GREEN, opacity: sm}}>same list</span></div>
        <div style={{fontSize: 26, marginTop: 4, color: '#B9F5D0', opacity: nth}}>→ nothing to change in the list</div>
      </>)}
      <Arrow3 x={A3_RX + A3_RW / 2} y1={815} y2={845} o={up} color={GREEN} />
      {stepBox(847, 118, up, GREEN, <>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
          <div style={{fontSize: 33, fontWeight: 800, color: '#B9F5D0'}}>2. Update the page</div>
          <div style={{fontSize: 30, fontWeight: 800, color: '#111', background: GREEN, borderRadius: 10, padding: '2px 14px', opacity: cm}}>= commit</div>
        </div>
        <div style={{fontSize: 27, marginTop: 4, color: '#B9F5D0', opacity: cm}}>this list: nothing to change</div>
      </>)}
    </Card>
  );
};
/** B6: a new function on every render. */
const OBJECTIS: Part = (f, o) => {
  const a = ramp(f, W('B6', 0, 'create'), 12);
  const b = ramp(f, W('B6', 0, 'new'), 12);
  const bad = ramp(f, W('B6', 0, 'different'), 12);
  const t = ramp(f, W('B6', 1, 'tasks'), 12);
  const ok = ramp(f, W('B6', 1, 'passes'), 12);
  const res = ramp(f, W('B6', 1, 'One'), 12);
  const css = [
    cluster('OBJECT-IS', 'FN', ramp(f, W('B6', 0, 'Delete'), 12)), show('OBJECT-IS', 'f1', a), show('OBJECT-IS', 'f2', b), show('OBJECT-IS', 'cf', bad), span('OBJECT-IS', 'bad', bad, RED), hot('OBJECT-IS', 'cf', bad, RED),
    cluster('OBJECT-IS', 'TASKS', t), show('OBJECT-IS', 't1', t), show('OBJECT-IS', 't2', t), show('OBJECT-IS', 'ct', ok), span('OBJECT-IS', 'ok', ok, GREEN), hot('OBJECT-IS', 'ct', ok, GREEN),
    show('OBJECT-IS', 'res', res), edge('OBJECT-IS', 'L_FN_res_0', res), hot('OBJECT-IS', 'res', res, AMBER),
    arrows('OBJECT-IS'),
  ].join('\n');
  const also = ramp(f, at('B6', 2), 12);
  return (
    <DiagramCard o={o} title={<>A new function on {grad('every render')}</>} name="OBJECT-IS" css={css} top={140} h={660}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 850, textAlign: 'center', opacity: also}}>
        <Chip o={1} color={AMBER} size={32}>also new every render: {mono('{ }', '#FFD58A')} objects, {mono('[ ]', '#FFD58A')} arrays</Chip>
      </div>
    </DiagramCard>
  );
};
/** C4 beats 0–2: why Buy milk came back (a stale closure). Fixed layout, built in React: the handleDelete code (L07) and
 * what it sees (left), one snapshot card per render (right), the Call mom delete step by step (bottom), then the name.
 * Every element has its place from the first frame and only fades in or lights up. Runs until "So here is the rule". */
const STALE_TO = at('C4', 3);
const C4_R = {x: 1010, w: 790, h: 165, y1: 160, y2: 362};
const STALE: Part = (f, o) => {
  const w0 = (word: string, nth = 0) => W('C4', 0, word, nth);
  const w1 = (word: string, nth = 0) => W('C4', 1, word, nth);
  const w2 = (word: string, nth = 0) => W('C4', 2, word, nth);
  // beat 0
  const r1 = ramp(f, w0('calls'), 10), r1t = ramp(f, w0('own'), 10), snap = ramp(f, w0('snapshot'), 10);
  const codeO = ramp(f, w0('function'), 10), made = ramp(f, w0('function'), 10);
  const hiTasks = Math.max(win(f, w0('sees'), w0('After'), 8), win(f, w1('took'), w1('It'), 8));
  const r2 = ramp(f, w0('After'), 10), r2t = ramp(f, w0('two'), 10);
  const old = ramp(f, w0('returned'), 10);
  const hiArr = win(f, w0('empty'), w0('So'), 8);
  const scr = ramp(f, w0('screen'), 10), fnw = ramp(f, w0('while'), 10);
  // beat 1
  const del = ramp(f, at('C4', 1), 10);
  const s1 = ramp(f, w1('took'), 10), s2 = ramp(f, w1('removed'), 10), s3 = ramp(f, w1('gave'), 10), s4 = ramp(f, w1('came'), 10);
  // beat 2
  const name = ramp(f, w2('stale'), 12);
  const glow = ramp(f, w2('created'), 10);
  const chip = (t: string, c = '#EAF2FF', strike = 0) => (
    <span key={t} style={{display: 'inline-block', padding: '3px 14px', marginRight: 10, borderRadius: 10, background: 'rgba(255,255,255,0.08)', border: '2px solid rgba(255,255,255,0.18)', color: c,
      textDecoration: strike > 0.5 ? 'line-through' : 'none', textDecorationThickness: 3}}>{t}</span>
  );
  const card = (y: number, op: number, head: React.ReactNode, tasks: React.ReactNode, tOp: number, slot: React.ReactNode, sOp: number, glowO = 0) =>
    op > 0 ? (
      <div style={{position: 'absolute', left: C4_R.x, top: y, width: C4_R.w, height: C4_R.h, boxSizing: 'border-box', padding: '14px 24px', borderRadius: 16, opacity: op,
        background: '#15203A', border: `3px solid ${glowO > 0 ? AMBER : '#3A4A6A'}`, boxShadow: glowO > 0 ? `0 0 ${30 * glowO}px ${AMBER}88` : 'none', fontFamily: FONT, color: T}}>
        <div style={{fontSize: 31, fontWeight: 700}}>{head}</div>
        <div style={{marginTop: 10, fontSize: 28, opacity: tOp}}><span style={{color: GREY, marginRight: 12}}>tasks:</span>{tasks}</div>
        <div style={{marginTop: 12, fontSize: 27, opacity: sOp}}>{slot}</div>
      </div>
    ) : null;
  const ring = (on: number, c: string, s: string) => <Ring o={on} color={c} pad="0"><CodeLine text={s} lang="tsx" /></Ring>;
  const step = (x: number, w: number, op: number, c: string, children: React.ReactNode) =>
    op > 0 ? (
      <div style={{position: 'absolute', left: x, top: 640, width: w, height: 120, boxSizing: 'border-box', padding: '12px 18px', borderRadius: 14, opacity: op, background: `${c}1A`, border: `3px solid ${c}`,
        display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', fontFamily: FONT, fontSize: 28, lineHeight: 1.3, color: T}}>{children}</div>
    ) : null;
  const sArrow = (x: number, op: number) => (op > 0 ? <div style={{position: 'absolute', left: x, top: 672, width: 50, textAlign: 'center', fontFamily: FONT, fontSize: 40, color: '#5EC8FF', opacity: op}}>→</div> : null);
  const slotY1 = C4_R.y1 + 128, slotY2 = C4_R.y2 + 128;
  return (
    <Card o={o} title={<>Why did {grad('Buy milk')} come back?</>}>
      {/* the code (L07-callback-empty App.tsx, lines 53–55) */}
      {codeO > 0 ? (
        <div style={{position: 'absolute', left: 70, top: 160, width: 900, borderRadius: 12, overflow: 'hidden', background: K.win, boxShadow: shadow, opacity: codeO}}>
          <div style={{height: 44, background: K.side, display: 'flex', alignItems: 'center', padding: '0 22px', fontFamily: FONT, fontSize: 21, color: '#E8EAED'}}>
            <span style={{color: '#4FC1FF', fontWeight: 700, fontSize: 17, marginRight: 10}}>TSX</span>App.tsx
          </div>
          <div style={{padding: '14px 0 16px', fontFamily: MONO, fontSize: 26, lineHeight: '40px', whiteSpace: 'pre', fontVariantLigatures: 'none'}}>
            {[[53, <CodeLine key="a" text="const handleDelete = useCallback((id: string) => {" lang="tsx" />],
              [54, <><span>{'  '}</span><CodeLine text="setTasks(" lang="tsx" />{ring(hiTasks, AMBER, 'tasks')}<CodeLine text=".filter((t) => t.id !== id))" lang="tsx" /></>],
              [55, <><CodeLine text="}, " lang="tsx" />{ring(hiArr, AMBER, '[]')}<CodeLine text=")" lang="tsx" /></>]].map(([n, el]) => (
              <div key={n as number} style={{display: 'flex'}}><span style={{width: 60, textAlign: 'right', color: K.gutter, marginRight: 24}}>{n as number}</span><span>{el as React.ReactNode}</span></div>
            ))}
          </div>
        </div>
      ) : null}
      {/* what the screen shows vs what the function uses */}
      <div style={{position: 'absolute', left: 70, top: 380, width: 900, fontFamily: FONT, fontSize: 30, color: T}}>
        <div style={{opacity: scr, padding: '12px 20px', borderRadius: 12, background: 'rgba(52,211,153,0.10)', border: `2px solid ${GREEN}88`}}>
          <b style={{color: GREEN}}>screen</b> (Render 2): Pay rent, Call mom
        </div>
        <div style={{opacity: fnw, marginTop: 14, padding: '12px 20px', borderRadius: 12, background: 'rgba(245,158,11,0.10)', border: `2px solid ${AMBER}88`}}>
          <b style={{color: AMBER}}>function</b> (Render 1): Pay rent, Buy milk, Call mom
        </div>
      </div>
      {/* one snapshot per render */}
      {card(C4_R.y1, r1, <>Render 1 <span style={{fontSize: 25, fontWeight: 500, color: GREY, opacity: snap}}>· a snapshot</span></>,
        <>{chip('Pay rent')}{chip('Buy milk')}{chip('Call mom')}</>, r1t,
        <><span style={{fontFamily: MONO, color: K.fn}}>handleDelete</span>: <b style={{color: '#FFD58A'}}>created here</b></>, made, glow)}
      {card(C4_R.y2, r2, <>Render 2 <span style={{fontSize: 25, fontWeight: 500, color: GREY}}>· after deleting Buy milk</span></>,
        <>{chip('Pay rent')}{chip('Call mom')}</>, r2t,
        <><span style={{fontFamily: MONO, color: K.fn}}>handleDelete</span>: <b style={{color: '#FFD58A'}}>same old function from Render 1</b></>, old)}
      {old > 0 ? (
        <svg style={{position: 'absolute', left: 0, top: 0, opacity: old}} width={1920} height={1080}>
          <polyline points={`1790,${slotY2} 1840,${slotY2} 1840,${slotY1} 1806,${slotY1}`} fill="none" stroke={AMBER} strokeWidth={4} />
          <path d={`M1794 ${slotY1} L1810 ${slotY1 - 9} L1810 ${slotY1 + 9} Z`} fill={AMBER} />
        </svg>
      ) : null}
      {/* the Call mom delete, step by step */}
      {del > 0 ? <div style={{position: 'absolute', left: 70, top: 592, fontFamily: FONT, fontSize: 30, fontWeight: 700, color: '#9CC9FF', opacity: del}}>Delete Call mom:</div> : null}
      {step(70, 520, s1, AMBER, <><span>old function uses Render 1 tasks:</span><span style={{fontWeight: 700}}>Pay rent, Buy milk, Call mom</span></>)}
      {sArrow(595, s2)}
      {step(650, 330, s2, BLUE, <span>removes <s style={{textDecorationThickness: 3}}>Call mom</s></span>)}
      {sArrow(985, s3)}
      {step(1040, 360, s3, GREY, <b>Pay rent, Buy milk</b>)}
      {sArrow(1405, s4)}
      {step(1460, 380, s4, RED, <b style={{fontSize: 34, color: '#FFD0D0'}}>Buy milk is back!</b>)}
      {/* the name */}
      {name > 0 ? (
        <div style={{position: 'absolute', left: 70, width: 1780, top: 805, textAlign: 'center', padding: '22px 0', borderRadius: 16, opacity: name, background: 'rgba(245,158,11,0.10)', border: `3px solid ${AMBER}`,
          fontFamily: FONT, fontSize: 40, color: '#FFFFFF'}}>
          <b style={{color: AMBER}}>stale closure</b> = a function that still uses values from an old render
        </div>
      ) : null}
    </Card>
  );
};
/** A code card drawn here (not typed): each line is a list of pieces; a piece [text, o, colour] gets an outline when o > 0,
 * a piece [text, o, colour, n] also a numbered badge (kept once shown). No ligatures, so => and !== look as typed. */
type Piece = string | [string, number, string] | [string, number, string, number, number];
const CodeBox: React.FC<{x: number; y: number; w: number; o: number; head: React.ReactNode; lines: Piece[][]; nums?: number[]; size?: number; lh?: number}> = ({x, y, w, o, head, lines, nums, size = 28, lh = 44}) =>
  o <= 0 ? null : (
    <div style={{position: 'absolute', left: x, top: y, width: w, borderRadius: 12, overflow: 'hidden', background: K.win, boxShadow: shadow, opacity: o}}>
      <div style={{height: 50, background: K.side, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 22px', fontFamily: FONT, fontSize: 26, color: '#E8EAED'}}>{head}</div>
      <div style={{padding: '14px 0 18px', fontFamily: MONO, fontSize: size, lineHeight: `${lh}px`, whiteSpace: 'pre', fontVariantLigatures: 'none'}}>
        {lines.map((ln, i) => (
          <div key={i} style={{display: 'flex'}}>
            {nums ? <span style={{width: 56, textAlign: 'right', color: K.gutter, marginRight: 22}}>{nums[i]}</span> : (() => {
              const bp = ln.find((p) => typeof p !== 'string' && p[3] && p[4]) as [string, number, string, number, number] | undefined;
              return (
                <span style={{width: 50, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  {bp ? <span style={{width: 34, height: 34, borderRadius: 17, background: bp[2], color: '#111', fontFamily: FONT, fontWeight: 800, fontSize: 22, display: 'flex', alignItems: 'center',
                    justifyContent: 'center', opacity: bp[4], lineHeight: 1}}>{bp[3]}</span> : null}
                </span>
              );
            })()}
            <span>
              {ln.map((p, j) => {
                if (typeof p === 'string') return <CodeLine key={j} text={p} lang="tsx" />;
                const [t, po, c] = p;
                return (
                  <span key={j}>
                    <Ring o={po} color={c} pad="0"><CodeLine text={t} lang="tsx" /></Ring>
                  </span>
                );
              })}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
const Note: React.FC<{o: number; color?: string; size?: number; mt?: number; children: React.ReactNode}> = ({o, color = T, size = 30, mt = 10, children}) => (
  <div style={{opacity: o, marginTop: mt, fontFamily: FONT, fontSize: size, lineHeight: 1.3, color}}>{children}</div>
);

/** C5b: useCallback does not stop function creation; React returns the cached function. Fixed layout, one row per sentence. */
const CACHE: Part = (f, o) => {
  const w = (word: string, nth = 0) => W('C5b', 0, word, nth);
  const code = ramp(f, w('Does'), 10);
  const no = ramp(f, w('No'), 8);
  const r1 = ramp(f, w('JavaScript', 1), 10);
  const r2 = ramp(f, w('dependencies'), 10), r2b = ramp(f, w('returns'), 10);
  const r3 = ramp(f, w('TaskList'), 10);
  const dep = win(f, w('dependencies'), w("That's"), 8);
  const row = (y: number, op: number, n: string, left: React.ReactNode, right: React.ReactNode, rOp: number, c: string) =>
    op > 0 ? (
      <div style={{position: 'absolute', left: 110, top: y, width: 1700, height: 110, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 26, padding: '0 30px', borderRadius: 16, opacity: op,
        background: `${c}14`, border: `3px solid ${c}88`, fontFamily: FONT, fontSize: 36, color: T}}>
        <div style={{width: 54, height: 54, borderRadius: 27, background: c, color: '#111', fontWeight: 800, fontSize: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>{n}</div>
        <div>{left}</div>
        <div style={{fontSize: 40, color: GREY, opacity: rOp}}>→</div>
        <div style={{opacity: rOp}}>{right}</div>
      </div>
    ) : null;
  return (
    <Card o={o} title={<>Does {mono('useCallback', '#5EC8FF')} stop {grad('function creation')}?</>}>
      <CodeBox x={110} y={160} w={1240} o={code} nums={[53, 54, 55]} size={32} lh={48} head={<span><span style={{color: '#4FC1FF', fontWeight: 700, fontSize: 20, marginRight: 10}}>TSX</span>App.tsx</span>}
        lines={[['const handleDelete = useCallback((id: string) => {'], ['  setTasks(tasks.filter((t) => t.id !== id))'], ['}, ', ['[tasks]', dep, AMBER], ')']]} />
      {no > 0 ? (
        <div style={{position: 'absolute', left: 1410, top: 160, width: 400, height: 244, boxSizing: 'border-box', borderRadius: 16, border: `3px solid ${RED}`, background: 'rgba(248,113,113,0.10)', opacity: no,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 120, fontWeight: 800, color: RED}}>No</div>
      ) : null}
      {row(460, r1, '1', <>TaskBoard runs</>, <>JavaScript creates a <b style={{color: '#FFD58A'}}>new function</b> every time</>, r1, AMBER)}
      {row(600, r2, '2', <>{mono('[tasks]', '#FFD58A')} did not change</>, <>React returns the <b style={{color: '#B9F5D0'}}>cached function</b></>, r2b, GREEN)}
      {row(740, r3, '3', <>TaskList gets</>, <>the <b style={{color: '#B9F5D0'}}>same function reference</b></>, r3, GREEN)}
    </Card>
  );
};
/** C5c: the updater version, read (NOT typed). Both cards have fixed slots; notes under each; the three functions numbered. */
const UPDATER: Part = (f, o) => {
  const w0 = (word: string, nth = 0) => W('C5c', 0, word, nth);
  const w1 = (word: string, nth = 0) => W('C5c', 1, word, nth);
  const w2 = (word: string, nth = 0) => W('C5c', 2, word, nth);
  const w3 = (word: string, nth = 0) => W('C5c', 3, word, nth);
  const w4 = (word: string, nth = 0) => W('C5c', 4, word, nth);
  const B2 = at('C5c', 2), B3 = at('C5c', 3), B4 = at('C5c', 4);
  const v1 = ramp(f, w0('another'), 10);
  const v2 = ramp(f, w2('second'), 10);
  // version 1
  const line1 = win(f, w1('Look'), w1('reads'), 8);
  const t1 = win(f, w1('reads'), w1("That's"), 8);
  const dep1 = win(f, w1("That's"), B2, 8);
  // version 2
  const fnArg = Math.max(win(f, w2('take'), w2('Then'), 8));
  const ret = win(f, w2('returns'), B3, 8);
  const f1 = win(f, w3('Delete'), w3('React'), 8), f2 = win(f, w3('React'), w3('and', 1), 8), f3 = win(f, w3('and', 1), B4, 8);
  const n1 = ramp(f, w3('Delete'), 8), n2 = ramp(f, w3('React'), 8), n3 = ramp(f, w3('and', 1), 8);
  const empty = win(f, w4('means'), w4('and'), 8);
  const setT = win(f, w4('set'), w4('Both'), 8);
  // notes
  const old1 = ramp(f, w1('if'), 10);
  const notes2 = 1 - fade(f, B3 - 10, 10);
  const a2 = ramp(f, w2('take'), 10), b2 = ramp(f, w2('latest'), 10), p2 = ramp(f, w2('previous'), 10), c2 = ramp(f, w2('returns'), 10);
  const leg = ramp(f, B3, 10), l1 = ramp(f, w3('Delete'), 10), l2 = ramp(f, w3('React'), 10), l3 = ramp(f, w3('filter'), 10);
  const who1 = ramp(f, w1('reads'), 10), who2 = ramp(f, w2('Does'), 10);
  const d1 = ramp(f, w1('dependency'), 10), d2 = ramp(f, w4('dependency'), 10);
  const st = ramp(f, w4('always'), 10), st2 = ramp(f, w4('need'), 10);
  const ok = ramp(f, w4('Both'), 10);
  const head = (name: string) => (
    <>
      <span style={{fontWeight: 700}}>{name}</span>
      <span style={{color: GREEN, fontWeight: 700, opacity: ok}}>✓ deletes correctly</span>
    </>
  );
  const cell = (x: number, y: number, op: number, c: string, children: React.ReactNode) =>
    op > 0 ? (
      <div style={{position: 'absolute', left: x, top: y, width: 860, boxSizing: 'border-box', padding: '12px 22px', borderRadius: 12, opacity: op, background: `${c}14`, border: `2px solid ${c}88`,
        fontFamily: FONT, fontSize: 30, lineHeight: 1.3, color: T}}>{children}</div>
    ) : null;
  const X1 = 70, X2 = 990;
  return (
    <Card o={o} title={<>Another way to write {mono('handleDelete', '#5EC8FF')}</>}>
      <CodeBox x={X1} y={150} w={860} o={v1} head={head('version 1')}
        lines={[['useCallback((id: string) => {'], ['  ', ['setTasks(', line1, BLUE], ['tasks', Math.max(line1, t1), t1 > 0 ? AMBER : BLUE], ['.filter((t) => t.id !== id))', line1, BLUE]], ['}, ', ['[tasks]', dep1, AMBER], ')']]} />
      <CodeBox x={X2} y={150} w={860} o={v2} head={head('version 2')}
        lines={[
          ['useCallback(', ['(id: string) => {', f1, BLUE, 1, n1]],
          ['  ', ['setTasks', setT, GREEN], '(', ['(previous) =>', Math.max(fnArg, f2), AMBER, 2, n2]],
          ['    ', ['previous.filter(', ret, GREEN], ['(t) => t.id !== id', Math.max(ret, f3), ret > 0 && f3 <= 0 ? GREEN : PINK, 3, n3], [')', ret, GREEN], ','],
          ['  )'],
          ['}, ', ['[]', empty, AMBER], ')'],
        ]} />
      {/* notes under version 1 */}
      <div style={{position: 'absolute', left: X1 + 10, top: 480, width: 840}}>
        <Note o={old1} color="#FFD58A">If this function were old, it would see old tasks.</Note>
      </div>
      {/* notes under version 2: the updater (beat 2), then the three functions (beat 3) */}
      {notes2 > 0 ? (
        <div style={{position: 'absolute', left: X2 + 10, top: 480, width: 840, opacity: notes2}}>
          <Note o={a2} mt={0}>{mono('setTasks', '#DCDCAA')} can also take a function</Note>
          <Note o={b2}>React calls it with the latest tasks <span style={{opacity: p2}}>→ {mono('previous', '#9CDCFE')}</span></Note>
          <Note o={c2}>it returns the new array</Note>
        </div>
      ) : null}
      {leg > 0 ? (
        <div style={{position: 'absolute', left: X2 + 10, top: 480, width: 840, opacity: leg}}>
          <Note o={l1} mt={0}><b style={{color: BLUE}}>1</b>  {mono('handleDelete', '#DCDCAA')}: the Delete button calls it</Note>
          <Note o={l2}><b style={{color: AMBER}}>2</b>  the updater: React calls it with the previous tasks</Note>
          <Note o={l3}><b style={{color: PINK}}>3</b>  filter calls it for each task</Note>
        </div>
      ) : null}
      {/* summary rows */}
      {cell(X1, 650, who1, BLUE, <>tasks come from: <b>the component</b></>)}
      {cell(X2, 650, who2, BLUE, <>tasks come from: <b>React</b></>)}
      {cell(X1, 735, d1, AMBER, <>{mono('[tasks]', '#FFD58A')}: tasks must be a dependency</>)}
      {cell(X2, 735, d2, AMBER, <>{mono('[]', '#FFD58A')}: tasks is not read from the component → not a dependency</>)}
      {cell(X2, 855, st, GREEN, <>{mono('setTasks', '#DCDCAA')}: always the same function (React keeps it stable) <span style={{opacity: st2}}>→ not in the array</span></>)}
    </Card>
  );
};
/** C8: useCallback vs useMemo, USEMEMO-MEMO, THREE-TOOLS, the conceptual comparison card. */
const TOOLS: Part = (f, o) => {
  const b1 = at('C8', 1), b2 = at('C8', 2), b3 = at('C8', 3);
  const mm = win(f, b1, b2, 10);
  const three = f < b1 ? ramp(f, at('C8', 0), 12) : ramp(f, b2, 12);
  const full = f >= b2;
  const yes = <span style={{color: GREEN}}>✅</span>;
  const no = <span style={{color: RED}}>❌</span>;
  const code = (s: string) => mono(s, '#FFD58A');
  const colW = [360, 400, 400, 420]; // fixed: the React.memo column keeps its place (empty) until it is talked about
  const cells = (a: React.ReactNode, m: React.ReactNode, c: React.ReactNode, u: React.ReactNode) => (full ? [a, m, c, u] : [a, null, c, u]);
  const threeRows = [
    {o: full ? ramp(f, b2, 10) : 1, cells: cells('What is it?', 'wraps a component', 'hook', 'hook')},
    {o: full ? ramp(f, W('C8', 2, 'skip'), 10) : ramp(f, W('C8', 0, 'caches'), 10), cells: cells('What does it reuse?', 'the component result', 'a function', 'a calculated value')},
    {o: full ? ramp(f, W('C8', 2, 'reuse'), 10) : ramp(f, W('C8', 0, 'Both'), 10), cells: cells('What does it compare?', 'props', 'dependencies', 'dependencies')},
    {o: full ? ramp(f, W('C8', 2, 'jobs'), 10) : ramp(f, W('C8', 0, 'like'), 10), cells: cells('Example here', code('TaskList'), code('handleDelete'), code('sorted'))},
  ];
  const cmp = ramp(f, b3, 12);
  return (
    <Card o={o} title={f >= b1 && f < b2 ? <>{mono('useMemo', '#5EC8FF')} + {mono('memo', '#5EC8FF')}: {grad('who skips what')}</> : <>{mono('React.memo', '#5EC8FF')} · {mono('useCallback', '#5EC8FF')} · {mono('useMemo', '#5EC8FF')}</>}>
      {mm > 0 ? (
        <div style={{opacity: mm}}>
          <div style={{position: 'absolute', left: 0, right: 0, top: 160, textAlign: 'center', fontFamily: FONT, fontSize: 32, color: GREY}}>while we type: {code('tasks')} and {code('onDelete')} stay the same</div>
          <Table widths={[560, 440, 480]} top={250} size={34} cols={['', 'skips the sort', 'skips the child render']}
            rows={[
              {o: ramp(f, b1 + 6, 10), cells: [<>{code('useMemo')} alone</>, yes, no]},
              {o: ramp(f, W('C8', 1, 'Without'), 10), cells: [<>{code('memo')} with a new {code('sorted')} array</>, no, no]},
              {o: ramp(f, W('C8', 1, 'memo', 0), 10), hot: GREEN, cells: [<>{code('useMemo')} + {code('memo')}</>, yes, yes]},
            ]} />
        </div>
      ) : null}
      {f < b1 || f >= b2 ? (
        <div style={{opacity: three * (f < b1 ? 1 - fade(f, b1 - 10, 10) : 1)}}>
          <Table widths={colW} top={190} size={31}
            cols={['', full ? code('React.memo') : null, code('useCallback'), code('useMemo')]}
            rows={threeRows} />
        </div>
      ) : null}
      {cmp > 0 ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 720, display: 'flex', justifyContent: 'center', gap: 40, alignItems: 'center', opacity: cmp, fontFamily: FONT}}>
          <div style={{fontSize: 26, color: GREY}}>conceptual comparison</div>
          <div style={{padding: '18px 26px', borderRadius: 14, background: '#1B1B1B', border: '1px solid #3C3C3C', fontFamily: MONO, fontSize: 30, color: '#E8EAED'}}>useCallback(fn, dependencies)</div>
          <div style={{fontSize: 34, color: GREY}}>≈</div>
          <div style={{padding: '18px 26px', borderRadius: 14, background: '#1B1B1B', border: '1px solid #3C3C3C', fontFamily: MONO, fontSize: 30, color: '#E8EAED'}}>useMemo(() =&gt; fn, dependencies)</div>
        </div>
      ) : null}
    </Card>
  );
};
/** D1: when memo is worth it. */
const WHEN: Part = (f, o) => {
  const q1 = ramp(f, W('D1', 2, 'Memo'), 12);
  const q2 = ramp(f, W('D1', 2, 'slow'), 12);
  const n = ramp(f, W('D1', 2, 'needed'), 12);
  const y = ramp(f, W('D1', 3, 'drawing'), 12);
  const css = [
    show('WHEN', 'q1', q1), show('WHEN', 'q2', q2), edge('WHEN', 'L_q1_q2_0', q2), elabel('WHEN', 'L_q1_q2_0', q2),
    show('WHEN', 'n1', n), show('WHEN', 'n2', n), edge('WHEN', 'L_q1_n1_0', n), edge('WHEN', 'L_q2_n2_0', n), elabel('WHEN', 'L_q1_n1_0', n), elabel('WHEN', 'L_q2_n2_0', n),
    grey('WHEN', 'n1', n), grey('WHEN', 'n2', n),
    show('WHEN', 'y', y), edge('WHEN', 'L_q2_y_0', y), elabel('WHEN', 'L_q2_y_0', y), hot('WHEN', 'y', y, GREEN),
    arrows('WHEN'),
  ].join('\n');
  const side = ramp(f, at('D1', 4), 12);
  // beats 0–1 (before the diagram): the question, then the first task list (four renders, no lag)
  const intro = 1 - fade(f, W('D1', 2, 'Memo') - 12, 12);
  const iq = ramp(f, W('D1', 0, 'Should'), 12), i4 = ramp(f, W('D1', 1, 'four'), 12), iNo = ramp(f, W('D1', 1, 'No'), 12), iSlow = ramp(f, W('D1', 1, 'problem'), 12);
  return (
    <DiagramCard o={o} title={<>Do we {grad('always')} need them?</>} name="WHEN" css={css} left={120} top={170} w={1680} h={560}>
      {intro > 0 ? (
        <div style={{position: 'absolute', left: 160, right: 160, top: 200, opacity: intro, fontFamily: FONT, color: T, textAlign: 'center'}}>
          <div style={{opacity: iq, fontSize: 46, fontWeight: 700, lineHeight: 1.3, color: '#FFFFFF'}}>
            Wrap every component in {mono('memo', '#5EC8FF')}<br />and every function in {mono('useCallback', '#5EC8FF')}?
          </div>
          <div style={{marginTop: 80, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 36, fontSize: 38}}>
            <div style={{opacity: i4, padding: '18px 30px', borderRadius: 14, background: '#282828', border: '2px solid #3C3C3C', fontFamily: MONO, fontSize: 34, color: '#E8EAED'}}>
              TaskList render <b style={{color: AMBER}}>× 4</b> <span style={{fontFamily: FONT, fontSize: 28, color: GREY}}>(typing milk)</span>
            </div>
            <div style={{opacity: iNo, fontSize: 44, color: GREY}}>→</div>
            <div style={{opacity: iNo, padding: '18px 30px', borderRadius: 14, background: 'rgba(52,211,153,0.10)', border: `3px solid ${GREEN}`}}>
              did we feel it? <b style={{color: GREEN}}>No</b>
            </div>
          </div>
          <div style={{opacity: iSlow, marginTop: 70, fontSize: 38, color: '#FFD58A'}}>the problem started only after we made each render slow</div>
        </div>
      ) : null}
      <div style={{position: 'absolute', left: 0, right: 0, top: 790, textAlign: 'center', opacity: side}}>
        <Chip o={1} color={BLUE} size={32}>measure during the slow action → try {mono('useMemo', '#B9D3FF')} → measure again · ~1 ms = rough starting point</Chip>
      </div>
    </DiagramCard>
  );
};
/** E1: the React Compiler. */
const COMPILER: Part = (f, o) => {
  const css = [
    show('COMPILER', 'src', 1), // on screen from the scene start (the question: writing memo / useMemo / useCallback by hand in our components)
    show('COMPILER', 'rc', ramp(f, W('E1', 0, 'Compiler'), 12)), hot('COMPILER', 'rc', ramp(f, W('E1', 1, 'build'), 12), AMBER), edge('COMPILER', 'L_src_rc_0', ramp(f, W('E1', 1, 'reads'), 14)),
    show('COMPILER', 'out', ramp(f, W('E1', 1, 'adds'), 12)), edge('COMPILER', 'L_rc_out_0', ramp(f, W('E1', 1, 'adds'), 14)),
    show('COMPILER', 'br', ramp(f, W('E1', 1, 'browser'), 12)), edge('COMPILER', 'L_out_br_0', ramp(f, W('E1', 1, 'adds'), 14)),
    arrows('COMPILER'),
  ].join('\n');
  const l1 = ramp(f, W('E1', 1, 'skip'), 12);
  const l2 = ramp(f, W('E1', 1, 'cache'), 12);
  const card = ramp(f, at('E1', 2), 12);
  return (
    <DiagramCard o={o} title={<>What does the {grad('React Compiler')} change?</>} name="COMPILER" css={css} left={160} top={150} w={1600} h={300}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 470, display: 'flex', justifyContent: 'center', gap: 30}}>
        <Chip o={l1} color={GREEN} size={30}>like {mono('memo', '#B9F5D0')}: skips child renders it can skip safely</Chip>
        <Chip o={l2} color={GREEN} size={30}>like {mono('useMemo', '#B9F5D0')} / {mono('useCallback', '#B9F5D0')}: caches values and functions</Chip>
      </div>
      <div style={{position: 'absolute', left: 260, right: 260, top: 590, opacity: card, padding: '24px 34px', borderRadius: 16, background: 'rgba(255,255,255,0.05)', border: '2px solid rgba(255,255,255,0.18)', fontFamily: FONT, color: T}}>
        <Step o={ramp(f, at('E1', 2), 10)} size={32} mt={0}><span style={{color: BLUE}}>●</span><span>new code: let the compiler do it</span></Step>
        <Step o={ramp(f, W('E1', 2, 'control'), 10)} size={32} mt={12}><span style={{color: BLUE}}>●</span><span>{mono('useMemo')} / {mono('useCallback')} for control over one optimization</span></Step>
        <Step o={ramp(f, W('E1', 2, 'must'), 10)} size={32} mt={12}><span style={{color: AMBER}}>●</span><span>your code must work without this caching</span></Step>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 900, textAlign: 'center', fontFamily: FONT, fontSize: 26, color: GREY, opacity: ramp(f, W('E1', 0, 'stable'), 12)}}>React Compiler 1.0 · stable since Oct 2025</div>
    </DiagramCard>
  );
};
/** Z1: the decision flow, revealed with the story (beats 1–5) and walked through (beat 6). Same boxes, words and cues as
 * the Mermaid SUMMARY diagram, but drawn here on three rows so the text is large enough for a phone. Fixed positions:
 * boxes and arrows only fade in and light up. */
type ZN = {x: number; y: number; w: number; h: number; lines: React.ReactNode[]};
const ZN_: Record<string, ZN> = {
  a: {x: 60, y: 225, w: 230, h: 90, lines: ['It feels slow']},
  m: {x: 350, y: 215, w: 230, h: 110, lines: ['Measure', '(Profiler)']},
  q: {x: 640, y: 190, w: 340, h: 160, lines: ['Can the state move', 'closer to where', 'it is used?']},
  mv: {x: 1190, y: 225, w: 290, h: 90, lines: ['Move state down']},
  ag: {x: 1560, y: 225, w: 280, h: 90, lines: ['Measure again']},
  w: {x: 640, y: 445, w: 340, h: 110, lines: ['Where is the', 'time spent?']},
  me: {x: 1230, y: 455, w: 200, h: 90, lines: [<b key="b">memo</b>]},
  cb: {x: 1510, y: 400, w: 330, h: 110, lines: ['new function prop?', <b key="b">useCallback</b>]},
  um: {x: 1510, y: 540, w: 330, h: 110, lines: ['new calculated prop?', <b key="b">useMemo</b>]},
  um2: {x: 1230, y: 665, w: 200, h: 90, lines: [<b key="b">useMemo</b>]},
};
const RAIL = 1868;
// edges: points (the last one gets the arrow head), label, label position
const ZE: Record<string, {pts: [number, number][]; label?: string; lx?: number; ly?: number}> = {
  am: {pts: [[290, 270], [350, 270]]},
  mq: {pts: [[580, 270], [640, 270]]},
  qmv: {pts: [[980, 270], [1190, 270]], label: 'yes', lx: 1085, ly: 254},
  qw: {pts: [[810, 350], [810, 445]], label: 'no', lx: 842, ly: 406},
  wme: {pts: [[980, 500], [1230, 500]], label: 'slow child render', lx: 1105, ly: 484},
  mecb: {pts: [[1430, 500], [1470, 500], [1470, 455], [1510, 455]]},
  meum: {pts: [[1430, 500], [1470, 500], [1470, 595], [1510, 595]]},
  wum2: {pts: [[810, 555], [810, 710], [1230, 710]], label: 'slow calculation', lx: 1020, ly: 694},
  mvag: {pts: [[1480, 270], [1560, 270]]},
  cbag: {pts: [[1700, 400], [1700, 315]]},
  umag: {pts: [[1840, 595], [RAIL, 595], [RAIL, 270], [1840, 270]]},
  um2ag: {pts: [[1430, 710], [RAIL, 710], [RAIL, 600]]},
};
const SUMMARY: Part = (f, o) => {
  const s = (w: number) => ramp(f, w, 12);
  const a = s(W('Z1', 2, 'Profiler')), m = a, me = s(W('Z1', 2, 'memo'));
  const cb = s(W('Z1', 3, 'callback')), um = s(W('Z1', 4, 'memo'));
  const q = s(W('Z1', 5, 'moved')), mv = q;
  const w6 = at('Z1', 6);
  const w = s(W('Z1', 6, 'If', 1)), um2 = s(W('Z1', 6, 'calculation')), ag = s(W('Z1', 6, 'measure', 1));
  const walk = (a0: number, b0: number) => win(f, a0, b0, 6);
  const wShow = Math.max(w, me);
  const qw = Math.max(w, q > 0 ? me : 0);
  const nodeO: Record<string, number> = {a, m, q, mv, w: wShow, me, cb, um, um2, ag};
  const hotO: Record<string, [number, string]> = {
    m: [walk(Math.max(w6, W('Z1', 6, 'measure')), W('Z1', 6, 'ask')), AMBER],
    q: [walk(W('Z1', 6, 'ask'), W('Z1', 6, 'If', 1)), AMBER],
    mv: [walk(W('Z1', 6, 'closer'), W('Z1', 6, 'If', 1)), GREEN],
    me: [walk(W('Z1', 6, 'If', 1), W('Z1', 6, 'If', 2)), GREEN],
    cb: [walk(W('Z1', 6, 'If', 2), W('Z1', 6, 'if', 3)), GREEN],
    um2: [walk(W('Z1', 6, 'calculation'), W('Z1', 6, 'And', 1)), GREEN],
    um: [walk(W('Z1', 6, 'result'), W('Z1', 6, 'And', 1)), GREEN],
    ag: [walk(W('Z1', 6, 'And', 1), W('Z1', 6, 'Good')), AMBER],
  };
  const edgeO: Record<string, number> = {am: m, mq: Math.min(q, m), qmv: mv, qw, wme: me, mecb: cb, meum: um, wum2: um2, mvag: ag, cbag: ag, umag: ag, um2ag: ag};
  const C = '#5EC8FF';
  return (
    <Card o={o} title="When something feels slow"
      caption={<>the React Compiler can add this caching for you  ·  Good luck with your interview!</>} capO={Math.max(win(f, W('Z1', 5, 'Compiler'), w6, 10), ramp(f, W('Z1', 6, 'Good'), 12))}>
      <div style={{position: 'absolute', left: 0, top: 40, width: 1920, height: 1040}}>{/* fixed offset: centres the rows on the stage */}
      <svg style={{position: 'absolute', left: 0, top: 0}} width={1920} height={1080}>
        {Object.entries(ZE).map(([k, e]) => {
          const op = edgeO[k];
          if (op <= 0) return null;
          const [x1, y1] = e.pts[e.pts.length - 2], [x2, y2] = e.pts[e.pts.length - 1];
          const ang = Math.atan2(y2 - y1, x2 - x1);
          const hx = (d: number, s2: number) => x2 - 14 * Math.cos(ang) + d * s2 * Math.sin(ang);
          const hy = (d: number, s2: number) => y2 - 14 * Math.sin(ang) - d * s2 * Math.cos(ang);
          const arrow = k !== 'um2ag'; // joins the rail of umag
          return (
            <g key={k} opacity={op}>
              <polyline points={e.pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={C} strokeWidth={3} />
              {arrow ? <path d={`M${x2} ${y2} L${hx(7, 1)} ${hy(7, 1)} L${hx(7, -1)} ${hy(7, -1)} Z`} fill={C} /> : null}
            </g>
          );
        })}
      </svg>
      {Object.entries(ZE).map(([k, e]) => (e.label && edgeO[k] > 0 ? (
        <div key={k} style={{position: 'absolute', left: e.lx! - 200, width: 400, top: e.ly! - 34, textAlign: 'center', opacity: edgeO[k], fontFamily: FONT, fontSize: 27, color: '#B9D3FF'}}>{e.label}</div>
      ) : null))}
      {Object.entries(ZN_).map(([k, n]) => {
        const op = nodeO[k];
        if (op <= 0) return null;
        const [h, hc] = hotO[k] ?? [0, BLUE];
        return (
          <div key={k} style={{position: 'absolute', left: n.x, top: n.y, width: n.w, height: n.h, boxSizing: 'border-box', borderRadius: 12, opacity: op,
            background: '#15203A', border: `${3 + 2 * h}px solid ${h > 0 ? hc : '#4A5C80'}`, boxShadow: h > 0 ? `0 0 ${24 * h}px ${hc}88` : 'none',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 30, lineHeight: 1.25, color: '#EAF2FF', textAlign: 'center'}}>
            {n.lines.map((l, i) => <div key={i}>{l}</div>)}
          </div>
        );
      })}
      </div>
    </Card>
  );
};
/** B2 (last beat): the channel line, like + subscribe. */
const CH_AT = at('B2', 5);
const LIKE_AT = W('B2', 5, 'like');
const SUB_AT = W('B2', 5, 'subscribe');
const CHANNEL: Part = (f, o) => {
  const press = fade(f, SUB_AT + 10, 6);
  const hand = fade(f, SUB_AT - 14, 22);
  return (
    <AbsoluteFill style={{opacity: o, fontFamily: FONT}}>
      <div style={{position: 'absolute', left: 30, top: 24, width: 1860, height: 966, borderRadius: 14, background: 'radial-gradient(1400px 900px at 30% 20%, #111A2E 0%, #0B0D12 70%)', boxShadow: shadow}} />
      <div style={{position: 'absolute', left: 160, right: 160, top: 170}}>
        <Chip o={ramp(f, CH_AT, 10)} color={GREEN} size={36}>✓ first problem fixed</Chip>
        <div style={{fontSize: 44, color: K.dim, marginTop: 60}}>On this channel</div>
        <div style={{fontSize: 76, fontWeight: 700, color: '#F3F5F9', marginTop: 16, lineHeight: 1.15}}>
          Videos on <span style={{opacity: ramp(f, W('B2', 5, 'web'), 10)}}>{grad('web development')}</span><br />
          <span style={{opacity: ramp(f, W('B2', 5, 'AI'), 10)}}>and {grad('AI engineering')}</span>
        </div>
        <div style={{marginTop: 80, display: 'flex', gap: 34, alignItems: 'center', position: 'relative'}}>
          <div style={{padding: '18px 34px', borderRadius: 40, background: ramp(f, LIKE_AT, 8) > 0.5 ? 'rgba(79,140,255,0.22)' : 'rgba(255,255,255,0.08)', border: `3px solid ${ramp(f, LIKE_AT, 8) > 0.5 ? BLUE : 'rgba(255,255,255,0.2)'}`,
            fontSize: 40, fontWeight: 700, color: '#FFFFFF', transform: `scale(${1 + 0.12 * win(f, LIKE_AT, LIKE_AT + 16, 6)})`, opacity: ramp(f, LIKE_AT - 10, 10)}}>👍  Like</div>
          <div style={{padding: '18px 40px', borderRadius: 40, background: press > 0.5 ? '#3A3F4B' : '#E02424', fontSize: 40, fontWeight: 700, color: '#FFFFFF', opacity: ramp(f, SUB_AT - 20, 10),
            transform: `scale(${1 - 0.06 * win(f, SUB_AT + 8, SUB_AT + 16, 3)})`}}>{press > 0.5 ? 'Subscribed  🔔' : 'Subscribe'}</div>
          <svg width={44} height={52} viewBox="0 0 17 20" style={{position: 'absolute', left: 360 + 120 * (1 - hand), top: 70 + 90 * (1 - hand), opacity: win(f, SUB_AT - 14, SUB_AT + 40, 8), filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.45))'}}>
            <path d="M1 1 L1 15.5 L4.6 12.2 L7.2 18.2 L9.6 17.2 L7.1 11.3 L12.2 11.3 Z" fill="#fff" stroke="#111" strokeWidth={1.1} strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const scn = (id: string) => ({from: clock.scene(id).from, to: end(id)});
const PARTS: {name: string; from: number; to: number; render: Part}[] = [
  {name: 'TREE', ...scn('A3'), render: TREE},
  {name: 'CHANNEL', from: CH_AT, to: end('B2'), render: CHANNEL},
  {name: 'OBJECT-IS', ...scn('B6'), render: OBJECTIS},
  {name: 'STALE', from: at('C4', 0), to: STALE_TO, render: STALE},
  {name: 'CACHE', ...scn('C5b'), render: CACHE},
  {name: 'UPDATER', ...scn('C5c'), render: UPDATER},
  {name: 'TOOLS', ...scn('C8'), render: TOOLS},
  {name: 'WHEN', ...scn('D1'), render: WHEN},
  {name: 'COMPILER', ...scn('E1'), render: COMPILER},
  {name: 'SUMMARY', ...scn('Z1'), render: SUMMARY},
];
const Parts: React.FC = () => {
  const f = useCurrentFrame();
  const i = PARTS.findIndex((p) => f >= p.from && f < p.to);
  if (i < 0) return null;
  const p = PARTS[i];
  let a = i;
  while (a > 0 && PARTS[a - 1].to === PARTS[a].from) a--;
  let z = i;
  while (z < PARTS.length - 1 && PARTS[z].to === PARTS[z + 1].from) z++;
  const last = PARTS[z].to >= TOTAL - 1;
  const bg = Math.min(fade(f, PARTS[a].from, 12), last ? 1 : 1 - fade(f, PARTS[z].to - 14, 14));
  const o = Math.min(fade(f, p.from, 12), last && i === z ? 1 : 1 - fade(f, p.to - 10, 10));
  return (
    <>
      <AbsoluteFill style={{background: K.desk, opacity: bg}} />
      {p.render(f, Math.min(o, bg))}
    </>
  );
};

// =====================================================================================================================
// The opening: silent clips of the real app (the B5 lag, the C3 deleted task coming back), then the title card + code link
// =====================================================================================================================
const CLIP2_AT = W('S1', 0, 'and', 1); // "And sometimes they even create a bug"
const CARD_AT = W('S1', 0, 'Then');    // the title card: "Then we will fix it, one step at a time."
const HOOK = REC.hook ?? {b5Type: 0, c3Click1: 0, c3Click2: 0};
/** the browser column, full screen, scaled (page + console); `parts`: clip pieces [start frame in the video, source frame, frames] */
const HookBrowser: React.FC<{f: number; seg: string; parts: [number, number, number][]; mark?: string; outline?: (m: Marks) => Box | null | undefined; olFrom?: number; where?: 'app' | 'console'; color?: string; note: string}> = ({f, seg, parts, mark, outline, olFrom = 0, where = 'app', color = RED, note}) => {
  const s = 1.02;
  const w = BR.w * s;
  const h = (CH + APP_H + DT_H) * s;
  const has = !!REC.segs[seg]?.clips?.app;
  const m = mark ? REC.marks[mark] : undefined;
  const b = m && outline ? outline(m) : null;
  const olo = b ? ramp(f, olFrom, 8) : 0;
  return (
    <div style={{position: 'absolute', left: (1920 - w) / 2, top: (1080 - h) / 2, width: BR.w, height: CH + APP_H + DT_H, transform: `scale(${s})`, transformOrigin: '0 0', borderRadius: 12, overflow: 'hidden', boxShadow: shadow, background: '#FFFFFF'}}>
      <div style={{position: 'absolute', left: 0, top: CH, width: BR.w, height: APP_H}}>
        {parts.map(([start, src, dur], i) => <ClipFrom key={i} seg={seg} kind="app" w={BR.w} h={APP_H} from={src} at={start} dur={dur} />)}
      </div>
      <div style={{position: 'absolute', left: 0, top: CH + APP_H, width: BR.w, height: DT_H, background: '#282828'}}>
        {parts.map(([start, src, dur], i) => <ClipFrom key={i} seg={seg} kind="devtools" w={BR.w} h={DT_H} from={src} at={start} dur={dur} />)}
      </div>
      <BrowserChrome press={0} />
      {b && olo > 0 ? <div style={{position: 'absolute', left: b.x - 4, top: (where === 'app' ? CH : CH + APP_H) + b.y - 4, width: b.w + 8, height: b.h + 8, border: `4px solid ${color}`, borderRadius: 10, opacity: olo, boxSizing: 'border-box'}} /> : null}
      {!has ? <div style={{position: 'absolute', left: 0, right: 0, top: CH + 160, textAlign: 'center', fontFamily: FONT, fontSize: 30, color: '#3A4252'}}>{note}</div> : null}
    </div>
  );
};
const Hook: React.FC<{f: number}> = ({f}) => {
  const o = 1 - fade(f, CARD_AT - 10, 10);
  if (o <= 0) return null;
  // clip 1: the B5 lag; the typing starts on "Sometimes they do nothing"
  const typeAt = W('S1', 0, 'Sometimes');
  const src1 = Math.max(REC.segs.SB?.a ?? 0, HOOK.b5Type - typeAt);
  // clip 2: the first delete (1.6 s), then the second delete from just before the click until the title card
  const d1 = Math.max(REC.segs.SC?.a ?? 0, HOOK.c3Click1 - 14);
  const cut = CLIP2_AT + 48;
  const d2 = HOOK.c3Click2 - 14;
  const last = (m: Marks) => m.console.at(-1);
  return (
    <AbsoluteFill style={{background: K.desk, opacity: o}}>
      {f < CLIP2_AT ? (
        <HookBrowser f={f} seg="SB" parts={[[0, src1, CLIP2_AT]]} mark="B5" outline={last} where="console" olFrom={typeAt + 40} color={RED} note="(the B5 recording: Buy bread typed, the letters lag)" />
      ) : (
        <HookBrowser f={f} seg="SC" parts={[[CLIP2_AT, d1, cut - CLIP2_AT], [cut, d2, CARD_AT - cut]]} mark="C3b" outline={(m) => m.rows[1]} olFrom={cut + 30} color={RED} note="(the C3 recording: Delete Buy milk, Delete Call mom → Buy milk is back)" />
      )}
    </AbsoluteFill>
  );
};
const CODE_AT = W('T1', 0, 'code');
const TitleBlock: React.FC<{f: number; code: number}> = ({code}) => (
  <div style={{position: 'absolute', left: 160, right: 160, top: 270}}>
    <div style={{fontSize: 30, fontWeight: 700, letterSpacing: 3, color: K.dim}}>REACT INTERVIEW QUESTIONS</div>
    <div style={{fontSize: 124, fontWeight: 700, color: '#F3F5F9', marginTop: 14}}>{grad('useMemo')} vs {grad('useCallback')}</div>
    <div style={{height: 5, width: 160, background: BLUE, borderRadius: 3, marginTop: 36}} />
    <div style={{marginTop: 40, fontFamily: MONO, fontSize: 44, color: '#B9D3FF'}}>useMemo  ·  useCallback  ·  React.memo</div>
    <div style={{marginTop: 60, opacity: code}}><Chip o={1} size={40}>Code: link in the description  ↓</Chip></div>
  </div>
);
const Opening: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= end('T1') + 2) return null;
  const outAll = 1 - fade(f, end('T1') - 14, 14);
  const cardO = ramp(f, CARD_AT - 6, 12);
  return (
    <AbsoluteFill style={{opacity: outAll, fontFamily: FONT}}>
      {cardO > 0 ? (
        <AbsoluteFill style={{background: 'radial-gradient(1400px 900px at 30% 20%, #111A2E 0%, #0B0D12 70%)', opacity: cardO}}>
          <TitleBlock f={f} code={ramp(f, CODE_AT, 12)} />
        </AbsoluteFill>
      ) : null}
      <Hook f={f} />
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// Labels (one at a time): the silent typing labels, the question of each part, short facts
// =====================================================================================================================
type L = {from: number; to: number; v: string};
const TYPING: L[] = (REC.labels ?? []).map((x) => ({from: x.from, to: x.to, v: x.text}));
const LABELS: L[] = [
  {from: at('L1', 2), to: end('L1'), v: 'React Compiler: off in this project'},
  {from: DT_OPEN - 4, to: DT_OPEN + 80, v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: at('A1', 0), to: W('A1', 0, 'Typing'), v: 'Why does the child component re-render?'},
  {from: W('A4', 1, 'call'), to: end('A4'), v: 'every TaskList render = 100 ms'},
  {from: W('A5', 1, 'For'), to: end('A5'), v: 'key → TaskBoard → TaskList (100 ms) → letter appears'},
  {from: at('B1', 0), to: at('B1', 1), v: 'How does React.memo skip a render?'},
  {from: W('B1', 2, 'First'), to: at('B1', 3), v: 'memo: compare every prop with Object.is → all the same → skip'},
  {from: at('B2', 1), to: at('B2', 3), v: 'key → TaskBoard → TaskList skipped → letter appears'},
  {from: at('C1', 0), to: at('C1', 1), v: 'What do useCallback and useMemo do?'},
  {from: W('C4', 3, 'run'), to: W('C4', 3, 'says'), v: 'npm run lint'},
  {from: W('D4', 2, 'still', 1), to: at('D4', 3), v: 'state moved down → TaskBoard does not render → TaskList does not render'},
  {from: at('F1', 0), to: W('F1', 0, 'delete'), v: 'Cleaning up'},
];
const labelAt = (f: number) => {
  const s = TYPING.find((x) => f >= x.from && f < x.to) ?? LABELS.find((x) => f >= x.from && f < x.to);
  if (!s) return null;
  return {text: s.v, opacity: Math.min(fade(f, s.from, 8), 1 - fade(f, s.to - 8, 8))};
};

const VOICE = 'lessons/E06I/voice-final.wav';
export const E06I: React.FC = () => {
  const f = useCurrentFrame();
  const inPart = PARTS.some((p) => f >= p.from && f < p.to);
  const lab = f >= end('T1') && !inPart ? labelAt(f) : null;
  return (
    <Desk>
      <div style={{display: 'contents', fontVariantLigatures: 'none'}}>
      {!timing.provisional && <Audio src={staticFile(VOICE)} />}
      <Screens />
      <Parts />
      <Opening />
      {lab ? <Label text={lab.text} opacity={lab.opacity} /> : null}
      </div>
    </Desk>
  );
};
export const E06I_TOTAL = TOTAL;
