/**
 * E05I · "Why does my useEffect run in a loop? Dependencies, stale closures and cleanup" (interview video), LIVE-CODING
 * version (owner 2027-01-01, script locked), in the style of E04I.
 * - Code: typed live in real VS Code (code-server); the app runs in real Chrome + Chrome DevTools (console); B5 runs
 *   npm run lint in VS Code's own terminal. Recorded headless by video/recorder/rec-E05I.mjs in step with the voice.
 * - Sync: the final audio is the voice + short silent gaps where the screen needs more time (rec-E05I.mjs plans them,
 *   lessons/E05I/apply_gaps.py applies them). This file reads the FINAL timing: ./timing-final.json, ./wordtimes-final.json,
 *   ./words-final.json (each beat's words as hashes).
 * - Diagrams: Mermaid (video/recorder/diagrams/E05I-*.mmd → ./diagrams.gen.ts), revealed part by part on voice words.
 * Every reveal sits on a WORD of the voice: W(scene, beat, word, nth, endOf).
 * ./rec.json: the recorded segments (video frames), clips, the boxes measured in the page, console, terminal; the reloads;
 * the time of every console line and list change (events: the A4 request counter, the S1 hook clip, the C3 freeze).
 * No answer cards and no interview-questions chapter; the channel line is at the end of A6.
 */
import React from 'react';
import {AbsoluteFill, Audio, Freeze, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {Desk, FONT, K, Label, MONO, fade, makeClock} from '../../codealong';
import timingJson from './timing-final.json';
import wordsJson from './words-final.json';
import wordTimesJson from './wordtimes-final.json';
import recJson from './rec.json';
import {SVG} from './diagrams.gen';

type Timing = {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
type Box = {x: number; y: number; w: number; h: number};
type CRow = Box & {text: string; error?: boolean; repeat?: number};
type Marks = {rows: (Box & {text: string})[]; search: Box | null; check: Box | null; console: CRow[]};
type Seg = {a: number; b: number; dur: number; clips: Record<string, string>};
type Rec = {segs: Record<string, Seg>; marks: Record<string, Marks>; termMarks?: Record<string, {line: Box; plugin: Box | null}>; labels: {from: number; to: number; text: string}[];
  reloads: number[]; devtoolsOpen: number; loopSave: number; silentDemo: number; events?: {logs: {f: number; text: string}[]; list: {f: number; rows: string[]}[]}};
const timing = timingJson as unknown as Timing;
const REC = recJson as unknown as Rec;
const TOTAL = timing.total;
const clock = makeClock(timing);
const {at, beatEnd, end} = clock;
const WORDS = wordsJson as unknown as Record<string, string[]>;
const WT = wordTimesJson as unknown as Record<string, [number, number][]>;
// the first spoken word of the summary: the split screen (with the silent D6 demo) stays until here
const Z1_VOICE = WT['Z1:0'][0][0];
const EV = REC.events ?? {logs: [], list: []};
const fnv = (word: string) => {
  let h = 0x811c9dc5;
  for (const ch of new TextEncoder().encode(word.toLowerCase())) h = Math.imul(h ^ ch, 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
};
const LEN = (w: string) => Number(w.split(':')[1]);
const PAUSE_AT: [string, number, string][] = [['A3', 1, 'A4'], ['B2', 1, 'B3'], ['C2', 1, 'C3'], ['D3', 1, 'D4']];
const PAUSE_BEATS = new Set(PAUSE_AT.map(([id, b]) => `${id}:${b}`));

/** The frame where `word` (its nth time in that beat) is spoken; `endOf`: where it ends. Same as video/recorder/cues.mjs. */
const W = (id: string, b: number, word: string, nth = 0, endOf = false) => {
  const key = `${id}:${b}`;
  const ws = WORDS[key];
  if (!ws) throw new Error(`E05I: no beat ${key} in words-final.json`);
  const h = fnv(word);
  const idx = ws.map((w, i) => (w.split(':')[0] === h ? i : -1)).filter((i) => i >= 0)[nth];
  if (idx === undefined) throw new Error(`E05I: "${word}" #${nth} not in ${key}`);
  const real = WT[key]?.[idx];
  if (real) return endOf ? real[1] : real[0];
  const a = at(id, b);
  const z = beatEnd(id, b) - 18 - (PAUSE_BEATS.has(key) ? 45 : 0);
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
const DIR = 'lessons/E05I-rec/';
const SEG_NAMES = Object.keys(REC.segs);
const segAt = (f: number) => SEG_NAMES.find((n) => f >= REC.segs[n].a && f < REC.segs[n].b);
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
/** A clip held on one video frame (C3: the first list, frozen while the voice describes it). */
const FrozenClip: React.FC<{seg: string; kind: string; w: number; h: number; frame: number}> = ({seg, kind, w, h, frame}) => {
  const s = REC.segs[seg];
  if (!s?.clips?.[kind]) return <div style={{width: w, height: h, background: blankOf(kind)}} />;
  return (
    <Freeze frame={Math.max(0, frame - s.a)}>
      <OffthreadVideo src={staticFile(DIR + s.clips[kind])} style={{width: w, height: h, display: 'block'}} muted />
    </Freeze>
  );
};
/** A clip that starts at another time of its segment (S1: the A4 runaway console, shown first). */
const ClipFrom: React.FC<{seg: string; kind: string; w: number; h: number; from: number; dur: number}> = ({seg, kind, w, h, from, dur}) => {
  const s = REC.segs[seg];
  if (!s?.clips?.[kind]) return <div style={{width: w, height: h, background: blankOf(kind)}} />;
  return (
    <Sequence from={0} durationInFrames={dur} layout="none">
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
        <div style={{width: 15, height: 15, borderRadius: 4, background: 'linear-gradient(135deg,#61DAFB,#4F8CFF)'}} /> product-search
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
const consoleOL = (mark: string, re: RegExp, froms: number[], to: number, color?: string, first = 0): OL[] =>
  froms.map((from, i) => ({from, to, mark, pick: (m) => rowsOf(m, re).at(first + i), where: 'console', color, pad: 2})); // first < 0: from the end
const listOL = (mark: string, from: number, to: number, color?: string, n?: number): OL => ({from, to, mark, pick: (m) => union(m.rows.slice(0, n ?? m.rows.length)), where: 'app', color, pad: 4});
const rowOL = (mark: string, i: number, from: number, to: number, color?: string): OL => ({from, to, mark, pick: (m) => m.rows[i], where: 'app', color, pad: 2});
const boxOL = (mark: string, from: number, to: number, color?: string): OL => ({from, to, mark, pick: (m) => m.search, where: 'app', color, pad: 4});
const REQ = /^Request/;
const REQCL = /^(Request|Cleanup)/;
// C3: the first list ("la" results) is shown frozen while the voice describes it
const C3_TYPED = W('C3', 0, 'L');
const FIRST_LIST = EV.list.find((e) => e.f >= C3_TYPED && e.rows.join() === 'Laptop,Laptop stand,Desk lamp,Lamp')?.f ?? C3_TYPED + 14;
const FREEZE = {from: W('C3', 1, 'First'), to: W('C3', 1, 'wait'), frame: FIRST_LIST + 3};
const OUTLINES: OL[] = [
  // A4: the list looks normal
  listOL('A4b', W('A4', 1, 'list'), W('A4', 1, 'But', 0), BLUE),
  // A6: two requests, then nothing
  ...consoleOL('A6', REQ, [W('A6', 3, 'one'), W('A6', 3, 'two')], at('A6', 4), GREEN),
  // A7: requests 3–6 and the two lamps
  ...consoleOL('A7', REQ, [W('A7', 1, 'Four'), W('A7', 1, 'Four') + 5, W('A7', 1, 'Four') + 10, W('A7', 1, 'Four') + 15], W('A7', 1, 'Each'), AMBER, 2),
  listOL('A7', W('A7', 1, 'Desk'), end('A7') - 4, GREEN),
  // B1: the same two requests with []
  ...consoleOL('B1', REQ, [W('B1', 2, 'two'), W('B1', 2, 'two') + 5], end('B1') - 4, BLUE),
  // B3: "lamp" in the box, no new request, USB cable still in the list
  boxOL('B3', W('B3', 1, 'says'), end('B3') - 4, RED),
  ...consoleOL('B3', REQ, [W('B3', 1, 'requests'), W('B3', 1, 'requests') + 5], W('B3', 1, 'list'), RED),
  rowOL('B3', 0, W('B3', 1, 'USB'), end('B3') - 4, RED),
  // B6: requests 3–6 again, the two lamps
  ...consoleOL('B6', REQ, [W('B6', 0, 'Four'), W('B6', 0, 'Four') + 5, W('B6', 0, 'Four') + 10, W('B6', 0, 'Four') + 15], at('B6', 1), GREEN, 2),
  listOL('B6', W('B6', 0, 'Desk'), at('B6', 1), GREEN),
  // B7: Timer: "" keeps printing while the box says lamp; then Timer: "lamp"
  ...consoleOL('B7a', /^Timer: ""/, [W('B7', 1, 'timer', 1)], at('B7', 2), RED, -1), // the folded row: Timer: "" with its count
    boxOL('B7a', W('B7', 1, 'says'), W('B7', 1, 'But'), BLUE),
  ...consoleOL('B7b', /^Timer: "lamp"/, [W('B7', 3, 'prints')], W('B7', 3, 'Then'), GREEN, -1),
  // C2: two requests after the reload
  ...consoleOL('C2', REQ, [W('C2', 0, 'reload', 0, true) + 30, W('C2', 0, 'reload', 0, true) + 35], W('C2', 0, 'That'), BLUE),
  // C3: the first list (frozen), then "la" in the box and USB cable at the top
  {from: FREEZE.from, to: FREEZE.to, mark: 'C3', pick: (m) => union(m.rows.slice(0, 4)), where: 'app', color: GREEN, pad: 4},
  rowOL('C3', 0, W('C3', 1, 'USB'), end('C3') - 4, RED),
  boxOL('C3', W('C3', 1, 'says'), end('C3') - 4, RED),
  // C6: Request 1, Cleanup, Request 2; then the four new lines one by one; the LA list stays
  ...consoleOL('C6a', REQCL, [W('C6', 0, 'Request'), W('C6', 0, 'cleanup'), W('C6', 0, 'two')], at('C6', 1), AMBER),
  ...consoleOL('C6b', REQCL, [W('C6', 1, 'cleanup', 0), W('C6', 1, 'three'), W('C6', 1, 'cleanup', 1), W('C6', 1, 'four')], at('C6', 2), AMBER, 3),
  listOL('C6c', W('C6', 2, 'results'), W('C6', 2, 'slow'), GREEN),
  // D4: two commits for one click; D5: one
  ...consoleOL('D4', /Update committed/, [W('D4', 1, 'Update')], at('D4', 2), RED),
  ...consoleOL('D4', /Update committed/, [W('D4', 1, 'Update') + 5], at('D4', 2), RED, 1),
  listOL('D4', W('D4', 1, 'Laptop'), W('D4', 1, 'But'), GREEN),
  ...consoleOL('D5', /Update committed/, [W('D5', 2, 'only')], at('D5', 3), GREEN),
  listOL('D6', Z1_VOICE - 50, Z1_VOICE, GREEN),
];
const Outlines: React.FC<{f: number; dtTop: number}> = ({f, dtTop}) => (
  <>
    {OUTLINES.map((o, i) => {
      if (f < o.from - 2 || f >= o.to) return null;
      const m = REC.marks[o.mark];
      const b = m && o.pick(m);
      if (!b) return null;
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
/** B5: the lint warning and the plugin name in the terminal (inside the editor frame). */
const TermMarks: React.FC<{f: number}> = ({f}) => {
  const m = REC.termMarks?.B5;
  if (!m) return null;
  const lo = win(f, W('B5', 1, 'warning'), at('B5', 2), 8);
  const po = win(f, W('B5', 1, 'plugin'), at('B5', 2), 8);
  const bx = (b: Box, c: string, o: number, pad: number) =>
    o > 0 ? <div style={{position: 'absolute', left: b.x - pad, top: b.y - pad, width: b.w + pad * 2, height: b.h + pad * 2, border: `4px solid ${c}`, borderRadius: 8, opacity: o, boxShadow: `0 0 0 4px ${c}33`, boxSizing: 'border-box'}} /> : null;
  return (
    <>
      {bx(m.line, AMBER, lo, 4)}
      {m.plugin ? bx(m.plugin, PINK, po, 3) : null}
    </>
  );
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
const Mermaid: React.FC<{name: string; css: string; w: number; h: number; patch?: (svg: string) => string}> = ({name, css, w, h, patch}) => (
  <div style={{width: w, height: h}}>
    <style>{css}</style>
    <div style={{width: w, height: h}} dangerouslySetInnerHTML={{__html: (patch ?? ((x: string) => x))(SVG[name].replace('<svg ', '<svg preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%" '))}} />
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
const mono = (s: string, c = '#7FB2FF') => <span style={{fontFamily: MONO, color: c}}>{s}</span>;

/** A4 + A5: the request counter next to the console (from the real console lines), and "0 errors". */
const LOOP_END = RELOADS[0]; // the A6 reload
const requestsAt = (f: number) => {
  const real = EV.logs.filter((e) => e.f >= REC.loopSave && e.f <= f && e.f < LOOP_END && /^Request/.test(e.text)).length;
  if (EV.logs.length) return real;
  return Math.max(0, Math.floor(((f - REC.loopSave - 9) / 30) * 3.5)); // no recording yet: the measured rate (36 in 10 s)
};
const Counter: React.FC<{f: number; size?: number}> = ({f, size = 34}) => (
  <div style={{fontFamily: FONT, padding: '8px 20px', borderRadius: 14, background: 'rgba(248,113,113,0.2)', border: `3px solid ${RED}`, fontSize: size, fontWeight: 700, color: '#FFFFFF', whiteSpace: 'nowrap'}}>
    requests: <span style={{fontFamily: MONO, color: '#FFD0D0'}}>{requestsAt(f)}</span>
  </div>
);
const LoopBadges: React.FC<{f: number; dtTop: number}> = ({f, dtTop}) => {
  const o = win(f, REC.loopSave + 6, end('A4'), 10);
  if (o <= 0) return null;
  const e = ramp(f, W('A4', 1, 'error'));
  return (
    <div style={{position: 'absolute', right: 18, top: dtTop + 46, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12, opacity: o}}>
      <Counter f={f} />
      <div style={{opacity: e}}><Chip o={1} color={GREEN} size={32}>0 errors</Chip></div>
    </div>
  );
};

/** B5: reactive values (card over the console); B6: when [] is right. */
const CardB5: React.FC<{f: number}> = ({f}) => {
  const o = win(f, W('B5', 2, 'Props'), end('B5'), 12);
  if (o <= 0) return null;
  return (
    <SidePanel o={o} top={CH + APP_H} h={DT_H}>
      <div style={{fontSize: 34, fontWeight: 700}}>reactive values</div>
      <div style={{fontSize: 30, color: GREY, marginTop: 6}}>can change between renders</div>
      <Step o={ramp(f, W('B5', 2, 'Props'))} size={32} mt={24}><span style={{color: AMBER}}>•</span><span>props</span></Step>
      <Step o={ramp(f, W('B5', 2, 'state'))} size={32} mt={10}><span style={{color: AMBER}}>•</span><span>state {mono('query')}</span></Step>
      <Step o={ramp(f, W('B5', 2, 'variables'))} size={32} mt={10}><span style={{color: AMBER}}>•</span><span>variables in the component body</span></Step>
      <div style={{fontSize: 30, marginTop: 24, color: '#B9D3FF', opacity: ramp(f, W('B5', 2, 'must'))}}>→ they go in the dependency array</div>
    </SidePanel>
  );
};
const CardB6: React.FC<{f: number}> = ({f}) => {
  const o = win(f, W('B6', 1, 'right'), end('B6'), 12);
  if (o <= 0) return null;
  return (
    <SidePanel o={o} top={CH + APP_H} h={DT_H}>
      <div style={{fontSize: 36, fontWeight: 700, lineHeight: 1.25}}>{mono('[ ]', '#FFD58A')} is right when the effect uses <b>no reactive values</b></div>
      <Step o={ramp(f, W('B6', 1, 'chat'))} size={32} mt={24}><span style={{color: GREEN}}>✓</span><span>connect to a chat server: the address is a constant outside the component</span></Step>
      <Step o={ramp(f, W('B6', 1, 'removed'))} size={30} mt={16} color={GREY}><span>↻</span><span>runs again when the component is removed and added again (a new key)</span></Step>
    </SidePanel>
  );
};
/** A7: the StrictMode label next to main.tsx (over the editor). */
const StrictChip: React.FC<{f: number}> = ({f}) => {
  const o = win(f, W('A7', 0, 'StrictMode'), W('A7', 0, 'production') + 40, 10);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 60, right: 60, bottom: 60, opacity: o, padding: '18px 26px', borderRadius: 16, background: 'rgba(11,18,34,0.94)', border: `3px solid ${AMBER}`, fontFamily: FONT, color: T}}>
      <div style={{fontSize: 32, fontWeight: 700}}>{mono('<StrictMode>', '#FFD58A')} · development only</div>
      <div style={{fontSize: 32, marginTop: 10, opacity: ramp(f, W('A7', 0, 'mounts', 1))}}>on mount: setup → cleanup → setup</div>
    </div>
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
  const frozen = f >= FREEZE.from && f < FREEZE.to;
  return (
    <>
      <Frame r={ED} o={o}>
        {SEG_NAMES.map((n) => (n === seg ? <Clip key={n} seg={n} kind="editor" w={ED.w} h={ED.h} /> : null))}
        <TermMarks f={f} />
        <StrictChip f={f} />
      </Frame>
      <Frame r={BR} o={o} dx={(1 - o) * 120} bg="#FFFFFF">
        <div style={{position: 'absolute', left: 0, top: CH, width: BR.w, height: APP_H, opacity: blank ? 0 : 1}}>
          {frozen ? <FrozenClip seg={seg} kind="app" w={BR.w} h={APP_H} frame={FREEZE.frame} /> : SEG_NAMES.map((n) => (n === seg ? <Clip key={n} seg={n} kind="app" w={BR.w} h={APP_H} /> : null))}
          {frozen ? (
            <div style={{position: 'absolute', right: 14, top: 10, padding: '6px 16px', borderRadius: 10, background: 'rgba(11,18,34,0.9)', border: `2px solid ${BLUE}`, fontFamily: FONT, fontSize: 30, fontWeight: 700, color: '#FFFFFF'}}>
              ⏸ replay: the list 0.3 s after typing
            </div>
          ) : null}
        </div>
        {dtOpen > 0 ? (
          <div style={{position: 'absolute', left: 0, top: dtTop, width: BR.w, height: DT_H, borderTop: '1px solid #3C3C3C', background: '#282828'}}>
            {SEG_NAMES.map((n) => (n === seg ? <Clip key={n} seg={n} kind="devtools" w={BR.w} h={DT_H} /> : null))}
          </div>
        ) : null}
        <BrowserChrome press={rp.press} />
        <Outlines f={f} dtTop={dtTop} />
        <LoopBadges f={f} dtTop={dtTop} />
        <CardB5 f={f} />
        <CardB6 f={f} />
      </Frame>
      {rp.el}
    </>
  );
};

// =====================================================================================================================
// Full-screen parts: Mermaid diagrams, the two-column ignore picture, the channel line. Each part has a window
// [from, to); parts that touch share one background.
// =====================================================================================================================
const DiagramCard: React.FC<{o: number; title: React.ReactNode; name: string; css: string; caption?: React.ReactNode; capO?: number; left?: number; top?: number; w?: number; h?: number; children?: React.ReactNode; patch?: (svg: string) => string}> = ({o, title, name, css, caption, capO = 0, left = 180, top = 150, w = 1560, h = 700, children, patch}) => (
  <AbsoluteFill style={{opacity: o}}>
    <div style={{position: 'absolute', left: 30, top: 24, width: 1860, height: 966, borderRadius: 14, background: 'radial-gradient(1200px 700px at 50% 40%, #12203A 0%, #0A1222 70%)', boxShadow: shadow}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 64, textAlign: 'center', fontFamily: FONT, fontWeight: 700, fontSize: 46, color: '#EAF2FF'}}>{title}</div>
    <div style={{position: 'absolute', left, top, width: w, height: h}}>
      <Mermaid name={name} css={css} w={w} h={h} patch={patch} />
    </div>
    {children}
    {caption ? <div style={{position: 'absolute', left: 0, right: 0, top: 880, textAlign: 'center', opacity: capO, fontFamily: FONT, fontSize: 38, color: '#B9D3FF'}}>{caption}</div> : null}
  </AbsoluteFill>
);
type Part = (f: number, o: number) => React.ReactNode;

/** A5: the loop (the console keeps growing in a corner). */
const LOOP: Part = (f, o) => {
  const r = ramp(f, W('A5', 1, 'renders'), 12);
  const u = ramp(f, W('A5', 1, 'commits'), 12);
  const e = ramp(f, W('A5', 1, 'runs'), 12);
  const d = ramp(f, W('A5', 1, 'arrives'), 12);
  const back = ramp(f, W('A5', 1, 'again', 0), 14);
  const spin = f >= W('A5', 1, 'again', 2) && f < at('A5', 2) ? Math.floor((f - W('A5', 1, 'again', 2)) / 12) % 4 : -1;
  const note = ramp(f, W('A5', 2, 'Without'), 12);
  const nodes = ['r', 'u', 'e', 'd'];
  const css = [
    show('LOOP', 'r', r), show('LOOP', 'u', u), show('LOOP', 'e', e), show('LOOP', 'd', d),
    edge('LOOP', 'L_r_u_0', u), edge('LOOP', 'L_u_e_0', e), edge('LOOP', 'L_e_d_0', d), edge('LOOP', 'L_d_r_0', back, back > 0 ? AMBER : undefined, 2), elabel('LOOP', 'L_d_r_0', back),
    hot('LOOP', 'e', note, AMBER),
    ...nodes.map((n, i) => hot('LOOP', n, spin === i ? 1 : 0, AMBER)),
    hot('LOOP', 'd', win(f, at('A5', 3), end('A5'), 10), RED),
    `#d-LOOP marker path{fill:#5EC8FF !important}`,
  ].join('\n');
  const obj = ramp(f, W('A5', 3, 'Object'), 12);
  const two = win(f, at('A5', 1), W('A5', 1, 'For'), 10);
  return (
    <DiagramCard o={o} title={<>Why the effect {grad('runs in a loop')}</>} name="LOOP" css={css} left={70} top={170} w={1290} h={640}
      caption={<>{mono('Object.is(oldArray, newArray)', '#FFD58A')} → <b style={{color: RED}}>false</b>: a new array is never the same object</>} capO={obj}>
      {two > 0 ? <div style={{position: 'absolute', left: 90, top: 170, opacity: two}}><Chip o={1} color={GREY} size={32}>Request 1 + Request 2 start together: later</Chip></div> : null}
      {note > 0 ? <div style={{position: 'absolute', left: 70, width: 1290, top: 700, textAlign: 'center', opacity: note}}><Chip o={1} color={AMBER} size={36}>no dependency array = after <b>every</b> commit</Chip></div> : null}
      <div style={{position: 'absolute', left: 1390, top: 250, width: 470, opacity: ramp(f, at('A5', 0) + 10, 12)}}>
        <div style={{fontFamily: FONT, fontSize: 30, color: K.dim, marginBottom: 10}}>the console now</div>
        <div style={{width: 470, height: Math.round((470 / BR.w) * DT_H), borderRadius: 12, overflow: 'hidden', boxShadow: shadow, background: '#282828'}}>
          <div style={{transform: `scale(${470 / BR.w})`, transformOrigin: '0 0', width: BR.w, height: DT_H}}>
            {REC.segs.SA ? <Clip seg="SA" kind="devtools" w={BR.w} h={DT_H} /> : null}
          </div>
        </div>
        <div style={{marginTop: 16}}><Counter f={f} size={32} /></div>
      </div>
    </DiagramCard>
  );
};
/** A10: a new options object on every render. */
const OBJECT: Part = (f, o) => {
  const a = ramp(f, W('A10', 0, 'We'), 12);
  const b = ramp(f, W('A10', 0, 'every', 1), 12);
  const same = ramp(f, W('A10', 0, 'query'), 12);
  const obj = ramp(f, W('A10', 0, 'Object'), 12);
  const run = ramp(f, at('A10', 1), 12);
  const css = [
    cluster('OBJECT', 'R1', a), show('OBJECT', 'o1', a), cluster('OBJECT', 'R2', b), show('OBJECT', 'o2', b),
    show('OBJECT', 'cmp', same), edge('OBJECT', 'L_o1_cmp_0', same), edge('OBJECT', 'L_o2_cmp_0', same),
    span('OBJECT', 'same', same, GREEN), span('OBJECT', 'obj', obj, RED), hot('OBJECT', 'cmp', obj, RED),
    show('OBJECT', 'run', run), edge('OBJECT', 'L_cmp_run_0', run), hot('OBJECT', 'run', ramp(f, W('A10', 1, 'loop')), AMBER),
    `#d-OBJECT marker path{fill:#5EC8FF !important}`,
  ].join('\n');
  const also = ramp(f, W('A10', 1, 'arrays'), 12);
  return (
    <DiagramCard o={o} title={<>A new object on {grad('every render')}</>} name="OBJECT" css={css} top={140} h={600}
      caption={<>runs after every commit <b style={{color: '#FFFFFF'}}>+</b> sets state <b style={{color: RED}}>= loop</b></>} capO={ramp(f, W('A10', 2, 'We'), 12)}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 770, textAlign: 'center', opacity: also}}>
        <Chip o={1} color={AMBER} size={32}>also new every render: {mono('[ … ]', '#FFD58A')} arrays, {mono('() => {}', '#FFD58A')} functions</Chip>
      </div>
    </DiagramCard>
  );
};
/** B4: the missing dependency. */
const STALE: Part = (f, o) => {
  const c1 = ramp(f, W('B4', 0, 'first'), 12);
  const e1 = ramp(f, at('B4', 1), 12);
  const c2 = ramp(f, W('B4', 1, 'type'), 12);
  const c5 = ramp(f, W('B4', 1, 'lamp'), 12);
  const sk = ramp(f, W('B4', 1, 'does', 1), 12);
  const css = [
    cluster('STALE', 'C1', c1), show('STALE', 'r1', c1), show('STALE', 'e1', e1), edge('STALE', 'L_r1_e1_0', e1), hot('STALE', 'e1', e1, GREEN),
    cluster('STALE', 'C2', c2), show('STALE', 'r2', c2), edge('STALE', 'L_C1_C2_0', c2),
    cluster('STALE', 'C5', c5), show('STALE', 'r5', c5), edge('STALE', 'L_C2_C5_0', c5),
    show('STALE', 's2', sk), show('STALE', 's5', sk), edge('STALE', 'L_r2_s2_0', sk), edge('STALE', 'L_r5_s5_0', sk), grey('STALE', 's2', sk), grey('STALE', 's5', sk),
    hot('STALE', 'r1', ramp(f, at('B4', 2)), AMBER),
    `#d-STALE .cluster rect{stroke-opacity:0 !important;fill-opacity:0 !important}`,
    `#d-STALE marker path{fill:#5EC8FF !important}`,
  ].join('\n');
  return (
    <DiagramCard o={o} title={<>{mono('[ ]', '#FFD58A')}: the effect from render 1 {grad('never runs again')}</>} name="STALE" css={css}
      caption={<>missing dependency: the effect uses {mono('query')}, but {mono('query')} is not in the array</>} capO={ramp(f, W('B4', 2, 'missing'), 12)} />
  );
};
/** B7 beat 2: the stale closure of the timer. */
const TIMER_FROM = at('B7', 2);
const TIMER_TO = at('B7', 3);
const TIMER: Part = (f, o) => {
  const css = [
    show('TIMER', 'r1', ramp(f, W('B7', 2, 'first'), 12)),
    show('TIMER', 'tf', ramp(f, W('B7', 2, 'function', 0), 12)), edge('TIMER', 'L_r1_tf_0', ramp(f, W('B7', 2, 'function', 0), 14)), elabel('TIMER', 'L_r1_tf_0', ramp(f, W('B7', 2, 'function', 0), 14)),
    hot('TIMER', 'tf', ramp(f, W('B7', 2, 'remembers')), AMBER),
    show('TIMER', 'pr', ramp(f, W('B7', 2, 'closure'), 12)), edge('TIMER', 'L_tf_pr_0', ramp(f, W('B7', 2, 'closure'), 14)),
    show('TIMER', 'r5', ramp(f, W('B7', 2, 'lamp'), 12)),
    show('TIMER', 'old', ramp(f, W('B7', 2, 'old'), 12)), edge('TIMER', 'L_r5_old_0', ramp(f, W('B7', 2, 'old'), 14)), elabel('TIMER', 'L_r5_old_0', ramp(f, W('B7', 2, 'old'), 14)), grey('TIMER', 'old', 1),
    `#d-TIMER marker path{fill:#5EC8FF !important}`,
  ].join('\n');
  return (
    <DiagramCard o={o} title={<>A {grad('stale closure')}</>} name="TIMER" css={css}
      caption={<>an old function that still sees old values = a <b style={{color: '#FFFFFF'}}>stale closure</b></>} capO={ramp(f, W('B7', 2, 'An'), 12)} />
  );
};
/** C4: the race condition. */
const RACE: Part = (f, o) => {
  const t0 = ramp(f, W('C4', 0, 'two'), 12);
  const t1 = ramp(f, W('C4', 0, 'two') + 12, 12);
  const t2 = ramp(f, W('C4', 0, 'fast'), 12);
  const t3 = ramp(f, W('C4', 0, 'slow'), 12);
  const css = [
    show('RACE', 't0', t0), show('RACE', 't1', t1), edge('RACE', 'L_t0_t1_0', t1),
    show('RACE', 't2', t2), edge('RACE', 'L_t1_t2_0', t2), hot('RACE', 't2', t2, GREEN),
    show('RACE', 't3', t3), edge('RACE', 'L_t2_t3_0', t3), hot('RACE', 't3', ramp(f, W('C4', 0, 'replaced')), RED),
    `#d-RACE marker path{fill:#5EC8FF !important}`,
  ].join('\n');
  return (
    <DiagramCard o={o} title={<>A {grad('race condition')}</>} name="RACE" css={css} top={190} h={560}
      caption={<>the last <b style={{color: '#FFFFFF'}}>answer</b> wins, not the last request</>} capO={ramp(f, at('C4', 1), 12)}>
      <div style={{position: 'absolute', left: 200, right: 200, top: 790, height: 4, background: 'linear-gradient(90deg, rgba(94,200,255,0.2), #5EC8FF)', opacity: t0, borderRadius: 2}} />
      <div style={{position: 'absolute', right: 200, top: 806, fontFamily: FONT, fontSize: 30, color: '#5EC8FF', opacity: t0}}>time →</div>
    </DiagramCard>
  );
};
/** C6: setup, cleanup, setup … (from "The slow answer"), then the two ignore variables. */
const CLEAN_FROM = W('C6', 2, 'slow');
const IGNORE_FROM = W('C6', 3, 'different');
const IGNORE_TO = at('C6', 4);
const CLEANUP: Part = (f, o) => {
  const ids = ['s0', 'c0', 's1', 'c1', 's2'];
  const css = [
    ...ids.map((n, i) => show('CLEANUP', n, ramp(f, CLEAN_FROM + 4 + i * 8, 10))),
    ...ids.slice(1).map((n, i) => edge('CLEANUP', `L_${ids[i]}_${n}_0`, ramp(f, CLEAN_FROM + 8 + i * 8, 10))),
    span('CLEANUP', 'ig', ramp(f, W('C6', 2, 'ignore'), 12), AMBER), hot('CLEANUP', 'c1', ramp(f, W('C6', 2, 'ignore'), 12), AMBER),
    `#d-CLEANUP marker path{fill:#5EC8FF !important}`,
  ].join('\n');
  return <DiagramCard o={o} title={<>Every time {mono('query', '#5EC8FF')} changes: {grad('cleanup, then setup')}</>} name="CLEANUP" css={css} top={170} h={640} />;
};
const IGNORE: Part = (f, o) => {
  const col = (title: string, rows: [React.ReactNode, number, string][], on: number) => (
    <div style={{width: 700, opacity: on, transform: `translateY(${(1 - on) * 12}px)`}}>
      <div style={{fontFamily: FONT, fontSize: 40, fontWeight: 700, color: '#EAF2FF', padding: '18px 26px', borderRadius: 16, background: '#16233A', border: '3px solid #3B82F6'}}>{title}</div>
      {rows.map(([t, a, c], i) => (
        <div key={i} style={{marginTop: 18, padding: '18px 26px', borderRadius: 14, background: '#1B2130', border: `3px solid ${c}`, fontFamily: FONT, fontSize: 34, color: T, opacity: ramp(f, a, 10), transform: `translateX(${(1 - ramp(f, a, 10)) * -12}px)`}}>{t}</div>
      ))}
    </div>
  );
  return (
    <AbsoluteFill style={{opacity: o}}>
      <div style={{position: 'absolute', left: 30, top: 24, width: 1860, height: 966, borderRadius: 14, background: 'radial-gradient(1200px 700px at 50% 40%, #12203A 0%, #0A1222 70%)', boxShadow: shadow}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 64, textAlign: 'center', fontFamily: FONT, fontWeight: 700, fontSize: 46, color: '#EAF2FF'}}>Same name, {grad('two different')} {mono('ignore', '#5EC8FF')} variables</div>
      <div style={{position: 'absolute', left: 190, right: 190, top: 190, display: 'flex', justifyContent: 'space-between'}}>
        {col("Effect for 'l'", [
          [<>{mono('ignore = false')}</>, W('C6', 3, 'own'), 'rgba(255,255,255,0.18)'],
          [<>cleanup → {mono('ignore = true', '#FFD58A')}</>, W('C6', 3, 'cleanup'), AMBER],
          [<>slow answer arrives → ❌ skip</>, W('C6', 3, 'skip'), RED],
        ], ramp(f, W('C6', 3, 'L', 0), 12))}
        {col("Effect for 'la'", [
          [<>{mono('ignore = false')}</>, W('C6', 3, 'new'), 'rgba(255,255,255,0.18)'],
          [<>stays {mono('false')}</>, W('C6', 3, 'false'), 'rgba(255,255,255,0.18)'],
          [<>fast answer arrives → ✅ {mono('setResults', '#B9F5D0')}</>, W('C6', 3, 'keep'), GREEN],
        ], ramp(f, W('C6', 3, 'new'), 12))}
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 880, textAlign: 'center', fontFamily: FONT, fontSize: 38, color: '#B9D3FF', opacity: ramp(f, W('C6', 3, 'remembers'), 12)}}>each request remembers its own {mono('ignore', '#5EC8FF')}</div>
    </AbsoluteFill>
  );
};
/** D4: two renders, two commits for one click. */
const TWO_FROM = at('D4', 2);
const TWO: Part = (f, o) => {
  const css = [
    cluster('TWO', 'ROW1', 1), cluster('TWO', 'ROW2', ramp(f, W('D4', 2, 'effect'), 12)),
    show('TWO', 'k', ramp(f, W('D4', 2, 'click'), 12)),
    show('TWO', 'r1', ramp(f, W('D4', 2, 'rendered'), 12)), edge('TWO', 'L_k_r1_0', ramp(f, W('D4', 2, 'rendered'), 14)),
    show('TWO', 'u1', ramp(f, W('D4', 2, 'committed'), 12)), edge('TWO', 'L_r1_u1_0', ramp(f, W('D4', 2, 'committed'), 14)),
    show('TWO', 'ef', ramp(f, W('D4', 2, 'effect'), 12)), edge('TWO', 'L_ROW1_ROW2_0', ramp(f, W('D4', 2, 'effect'), 14)),
    show('TWO', 'r2', ramp(f, W('D4', 2, 'second'), 12)), edge('TWO', 'L_ef_r2_0', ramp(f, W('D4', 2, 'second'), 14)),
    show('TWO', 'u2', ramp(f, W('D4', 2, 'second') + 10, 12)), edge('TWO', 'L_r2_u2_0', ramp(f, W('D4', 2, 'second') + 10, 14)),
    span('TWO', 'x', ramp(f, W('D4', 2, 'first'), 12), RED), hot('TWO', 'r1', ramp(f, W('D4', 2, 'first'), 12), RED), hot('TWO', 'r2', ramp(f, W('D4', 2, 'second') + 10, 12), GREEN),
    `#d-TWO .cluster rect{stroke-opacity:0 !important;fill-opacity:0 !important}`,
    `#d-TWO marker path{fill:#5EC8FF !important}`,
  ].join('\n');
  return <DiagramCard o={o} title={<>One click, {grad('two commits')}</>} name="TWO" css={css} top={160} h={680}
    caption={<>{mono('Update committed', '#FFD58A')} × 2: render 1 still had the old {mono('visible')}</>} capO={ramp(f, W('D4', 2, 'first'), 12)} />;
};
/** Z1: everything in one picture. */
const Z1: Part = (f, o) => {
  const css = [
    show('Z1', 's', ramp(f, at('Z1', 1), 12)), show('Z1', 'n', ramp(f, W('Z1', 1, 'render'), 12)), edge('Z1', 'L_s_n_0', ramp(f, W('Z1', 1, 'render'), 14)),
    show('Z1', 'd', ramp(f, W('Z1', 1, 'render') + 10, 12)), edge('Z1', 'L_n_d_0', ramp(f, W('Z1', 1, 'render') + 10, 14)),
    show('Z1', 'a1', ramp(f, W('Z1', 1, 'loop'), 12)), edge('Z1', 'L_d_a1_0', ramp(f, W('Z1', 1, 'loop'), 14)), hot('Z1', 'a1', ramp(f, W('Z1', 1, 'loop'), 12), RED),
    show('Z1', 'a3', ramp(f, W('Z1', 1, 'stopped'), 12)), edge('Z1', 'L_d_a3_0', ramp(f, W('Z1', 1, 'stopped'), 14)), hot('Z1', 'a3', ramp(f, W('Z1', 1, 'stopped'), 12), GREEN),
    show('Z1', 'a2', ramp(f, at('Z1', 2), 12)), edge('Z1', 'L_d_a2_0', ramp(f, at('Z1', 2), 14)), hot('Z1', 'a2', ramp(f, at('Z1', 2), 12), RED),
    cluster('Z1', 'SIDE', ramp(f, at('Z1', 3), 12)),
    show('Z1', 'x1', ramp(f, at('Z1', 3), 12)), show('Z1', 'x2', ramp(f, at('Z1', 4), 12)), show('Z1', 'x3', ramp(f, at('Z1', 5), 12)),
    `#d-Z1 marker path{fill:#5EC8FF !important}`,
  ].join('\n');
  return <DiagramCard o={o} title="useEffect loops in one picture" name="Z1" css={css}
    caption={<>a loop? ask: <b style={{color: '#FFFFFF'}}>what state does it set? what is in its array?</b>  ·  Good luck with your interview!</>} capO={ramp(f, at('Z1', 6), 12)} />;
};
/** A6 (last beat): the channel line, like + subscribe. */
const CH_AT = at('A6', 4);
const LIKE_AT = W('A6', 4, 'like');
const SUB_AT = W('A6', 4, 'subscribe');
const CHANNEL: Part = (f, o) => {
  const press = fade(f, SUB_AT + 10, 6);
  const hand = fade(f, SUB_AT - 14, 22);
  return (
    <AbsoluteFill style={{opacity: o, fontFamily: FONT}}>
      <div style={{position: 'absolute', left: 30, top: 24, width: 1860, height: 966, borderRadius: 14, background: 'radial-gradient(1400px 900px at 30% 20%, #111A2E 0%, #0B0D12 70%)', boxShadow: shadow}} />
      <div style={{position: 'absolute', left: 160, right: 160, top: 170}}>
        <Chip o={ramp(f, CH_AT, 10)} color={GREEN} size={36}>✓ first loop fixed</Chip>
        <div style={{fontSize: 44, color: K.dim, marginTop: 60}}>On this channel</div>
        <div style={{fontSize: 76, fontWeight: 700, color: '#F3F5F9', marginTop: 16, lineHeight: 1.15}}>
          Videos on <span style={{opacity: ramp(f, W('A6', 4, 'web'), 10)}}>{grad('web development')}</span><br />
          <span style={{opacity: ramp(f, W('A6', 4, 'AI'), 10)}}>and {grad('AI engineering')}</span>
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
  {name: 'LOOP', ...scn('A5'), render: LOOP},
  {name: 'CHANNEL', from: CH_AT, to: end('A6'), render: CHANNEL},
  {name: 'OBJECT', ...scn('A10'), render: OBJECT},
  {name: 'STALE', ...scn('B4'), render: STALE},
  {name: 'TIMER', from: TIMER_FROM, to: TIMER_TO, render: TIMER},
  {name: 'RACE', ...scn('C4'), render: RACE},
  {name: 'CLEANUP', from: CLEAN_FROM, to: IGNORE_FROM, render: CLEANUP},
  {name: 'IGNORE', from: IGNORE_FROM, to: IGNORE_TO, render: IGNORE},
  {name: 'TWO', from: TWO_FROM, to: end('D4'), render: TWO},
  {name: 'Z1', from: Z1_VOICE, to: end('Z1'), render: Z1},  // after the silent D6 demo (it plays in the pause before the summary voice)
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
// The opening: the real runaway console (A4 footage), the question, the half answer, then the title card + code link
// =====================================================================================================================
const HOOK_END = W('S1', 0, 'It');
const HOOK_FROM = (EV.logs.find((e) => e.f >= REC.loopSave && e.text.startsWith('Request 27:'))?.f ?? REC.loopSave + 225) - 6;
const Q_AT = W('S1', 0, 'Why');
const Hook: React.FC<{f: number}> = ({f}) => {
  const o = 1 - fade(f, HOOK_END - 10, 10);
  if (o <= 0) return null;
  const s = 1.02;
  const w = BR.w * s;
  const h = (CH + APP_H + DT_H) * s;
  const has = !!REC.segs.SA?.clips?.app;
  return (
    <AbsoluteFill style={{background: K.desk, opacity: o}}>
      <div style={{position: 'absolute', left: (1920 - w) / 2, top: (1080 - h) / 2, width: BR.w, height: CH + APP_H + DT_H, transform: `scale(${s})`, transformOrigin: '0 0', borderRadius: 12, overflow: 'hidden', boxShadow: shadow, background: '#FFFFFF'}}>
        <div style={{position: 'absolute', left: 0, top: CH, width: BR.w, height: APP_H}}><ClipFrom seg="SA" kind="app" w={BR.w} h={APP_H} from={HOOK_FROM} dur={HOOK_END} /></div>
        <div style={{position: 'absolute', left: 0, top: CH + APP_H, width: BR.w, height: DT_H, background: '#282828'}}><ClipFrom seg="SA" kind="devtools" w={BR.w} h={DT_H} from={HOOK_FROM} dur={HOOK_END} /></div>
        <BrowserChrome press={0} />
        {!has ? <div style={{position: 'absolute', left: 0, right: 0, top: CH + 160, textAlign: 'center', fontFamily: FONT, fontSize: 32, color: '#3A4252'}}>(the A4 recording: empty search box, Request 28, 29, 30 …)</div> : null}
      </div>
    </AbsoluteFill>
  );
};
const CODE_AT = W('T1', 0, 'code');
const Opening: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= end('T1') + 2) return null;
  const outAll = 1 - fade(f, end('T1') - 14, 14);
  const cardO = win(f, HOOK_END - 6, end('S1'), 12);
  const qO = ramp(f, Q_AT, 12);
  const factO = 1 - fade(f, Q_AT - 8, 10);
  const tO = ramp(f, at('T1', 0), 12);
  return (
    <AbsoluteFill style={{opacity: outAll, fontFamily: FONT}}>
      {cardO > 0 || tO > 0 ? <AbsoluteFill style={{background: 'radial-gradient(1400px 900px at 30% 20%, #111A2E 0%, #0B0D12 70%)', opacity: Math.max(cardO, tO)}} /> : null}
      {cardO > 0 ? (
        <AbsoluteFill style={{opacity: cardO}}>
          <div style={{position: 'absolute', left: 160, top: 96, fontSize: 30, fontWeight: 700, letterSpacing: 3, color: K.dim}}>REACT INTERVIEW QUESTIONS</div>
          {factO > 0 ? (
            <div style={{position: 'absolute', left: 160, right: 160, top: 300, opacity: factO}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 40}}>
                <div style={{padding: '24px 36px', borderRadius: 24, border: '4px solid rgba(255,255,255,0.25)', background: 'rgba(255,255,255,0.05)'}}>
                  <div style={{fontSize: 34, color: K.dim, fontWeight: 600}}>a few lines</div>
                  <div style={{fontSize: 60, fontWeight: 700, color: '#F3F5F9', fontFamily: MONO}}>useEffect</div>
                </div>
                <div style={{fontSize: 70, fontWeight: 700, color: AMBER}}>→</div>
                <div style={{padding: '24px 36px', borderRadius: 24, border: `4px solid ${RED}`, background: 'rgba(248,113,113,0.12)'}}>
                  <div style={{fontSize: 34, color: '#FFD0D0', fontWeight: 600}}>requests</div>
                  <div style={{fontSize: 60, fontWeight: 700, color: RED}}>without stopping</div>
                </div>
              </div>
              <div style={{marginTop: 50, opacity: ramp(f, W('S1', 0, 'error'), 12)}}><Chip o={1} color={GREEN} size={44}>0 errors</Chip></div>
            </div>
          ) : null}
          {qO > 0 ? (
            <div style={{position: 'absolute', left: 160, right: 160, top: 200, opacity: qO}}>
              <div style={{fontSize: 100, fontWeight: 700, color: '#F3F5F9', lineHeight: 1.08}}>Why does my useEffect<br />{grad('run in a loop')}?</div>
              <div style={{marginTop: 64, display: 'flex', alignItems: 'center', gap: 24, opacity: ramp(f, W('S1', 0, 'Because'), 12)}}>
                <span style={{fontSize: 46, color: K.dim}}>“Because the dependency array is missing.”</span>
                <span style={{fontSize: 46, fontWeight: 700, color: AMBER}}>…?</span>
              </div>
              <div style={{marginTop: 44, display: 'flex', gap: 24}}>
                <Chip o={ramp(f, W('S1', 0, 'still'), 12)} color={AMBER} size={38}>a dependency array, still a loop</Chip>
                <Chip o={ramp(f, W('S1', 0, 'bug'), 12)} color={RED} size={38}>a quick fix → a new bug</Chip>
              </div>
            </div>
          ) : null}
        </AbsoluteFill>
      ) : null}
      {tO > 0 ? (
        <div style={{position: 'absolute', left: 160, right: 160, top: 300, opacity: tO}}>
          <div style={{fontSize: 30, fontWeight: 700, letterSpacing: 3, color: K.dim}}>REACT INTERVIEW QUESTIONS</div>
          <div style={{fontSize: 112, fontWeight: 700, color: '#F3F5F9', marginTop: 14}}>Why useEffect {grad('runs in a loop')}</div>
          <div style={{height: 5, width: 160, background: BLUE, borderRadius: 3, marginTop: 36}} />
          <div style={{marginTop: 60, opacity: ramp(f, CODE_AT, 12)}}><Chip o={1} size={40}>Code: link in the description  ↓</Chip></div>
        </div>
      ) : null}
      <Hook f={f} />
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// Labels (one at a time): the pause prompt, the silent typing labels, the question of each part, short facts
// =====================================================================================================================
type L = {from: number; to: number; v: string};
const PAUSES: L[] = PAUSE_AT.map(([id, beat, next]) => ({from: W(id, beat, 'pause'), to: at(next, 0), v: '⏸  Pause and think'}));
const TYPING: L[] = (REC.labels ?? []).map((x) => ({from: x.from, to: x.to, v: x.text}));
const LABELS: L[] = [
  {from: at('A1', 0), to: at('A1', 1), v: 'Why does my useEffect run in a loop?'},
  {from: W('A1', 2, "That's"), to: W('A1', 2, 'Next'), v: 'one console line = one request'},
  {from: W('A2', 1, 'render'), to: W('A2', 1, 'Inside'), v: 'render: React calls the component · commit: React updates the page'},
  {from: W('A2', 2, 'give'), to: end('A2'), v: 'no second argument'},
  {from: DT_OPEN - 4, to: DT_OPEN + 80, v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: at('A6', 1), to: at('A6', 2), v: '[query] → run again only when query changes'},
  {from: at('A6', 2), to: at('A6', 3), v: 'setResults never changes · fetchProducts is outside the component'},
  {from: at('A9', 0), to: end('A9'), v: 'a dependency array, and still a loop'},
  {from: W('A11', 0, 'compares'), to: at('A11', 1), v: 'Object.is compares strings by their value'},
  {from: at('B1', 0), to: at('B1', 1), v: 'Can I just use an empty array?'},
  {from: W('B5', 0, 'run'), to: W('B5', 1, 'warning'), v: 'npm run lint'},
  {from: at('B5', 3), to: end('B5'), v: "don't disable the rule: change the code"},
  {from: W('B7', 1, 'still'), to: at('B7', 2), v: 'a number before a line = the same line printed again'},
  {from: at('C1', 0), to: W('C1', 1, 'add'), v: 'Why does an effect need a cleanup?'},
  {from: W('C1', 1, 'If'), to: end('C1'), v: '1 letter → slow (1 s) · more letters → fast (0.3 s)'},
  {from: W('C5', 1, 'cleanup'), to: at('C5', 2), v: 'cleanup: runs before the next effect, and when the component is removed'},
  {from: W('C6', 0, 'Strict'), to: at('C6', 1), v: 'Strict Mode, development only: setup → cleanup → setup'},
  {from: at('C6', 4), to: end('C6'), v: 'the request still finishes · AbortController can cancel a real fetch'},
  {from: at('D1', 0), to: at('D1', 1), v: 'Do I even need an effect here?'},
  {from: W('D2', 1, 'An'), to: end('D2'), v: 'no array = runs after every commit (it sets no state: no loop)'},
  {from: at('D5', 3), to: end('D5'), v: 'derived value = calculate during render'},
];
const labelAt = (f: number) => {
  const s = PAUSES.find((x) => f >= x.from && f < x.to) ?? TYPING.find((x) => f >= x.from && f < x.to) ?? LABELS.find((x) => f >= x.from && f < x.to);
  if (!s) return null;
  return {text: s.v, opacity: Math.min(fade(f, s.from, 8), 1 - fade(f, s.to - 8, 8))};
};

const VOICE = 'lessons/E05I/voice-final.wav';
export const E05I: React.FC = () => {
  const f = useCurrentFrame();
  const inPart = PARTS.some((p) => f >= p.from && f < p.to);
  const lab = f >= end('T1') && !inPart ? labelAt(f) : null;
  return (
    <Desk>
      {!timing.provisional && <Audio src={staticFile(VOICE)} />}
      <Screens />
      <Parts />
      <Opening />
      {lab ? <Label text={lab.text} opacity={lab.opacity} /> : null}
    </Desk>
  );
};
export const E05I_TOTAL = TOTAL;
