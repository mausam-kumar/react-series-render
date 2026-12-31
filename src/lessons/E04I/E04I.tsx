/**
 * E04I · "Why does my React component render twice? Strict Mode and pure components" (interview video), LIVE-CODING version
 * (owner 2026-12-30), in the style of E03I.
 * - Code: typed live in real VS Code (code-server); the app runs in real Chrome + Chrome DevTools; the dev server runs in VS
 *   Code's own terminal (A6: build + preview). Recorded headless by video/recorder/rec-E04I.mjs in step with the voice.
 * - Sync: the final audio is the voice + short silent gaps where the screen needs more time (rec-E04I.mjs plans them,
 *   lessons/E04I/apply_gaps.py applies them). This file reads the FINAL timing: ./timing-final.json, ./wordtimes-final.json,
 *   ./words-final.json (each beat's words as hashes).
 * - Diagrams: Mermaid (video/recorder/diagrams/E04I-*.mmd → ./diagrams.gen.ts), revealed part by part on voice words.
 * Every reveal sits on a WORD of the voice: W(scene, beat, word, nth, endOf).
 * ./rec.json: the recorded segments (video frames), clips, the boxes measured in the page, console and editor, the reloads,
 * the address-bar changes and the silent-typing labels.
 */
import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {Desk, FONT, K, Label, MONO, fade, makeClock} from '../../codealong';
import timingJson from './timing-final.json';
import wordsJson from './words-final.json';
import wordTimesJson from './wordtimes-final.json';
import recJson from './rec.json';
import {SVG} from './diagrams.gen';
import {AnswerCard, TitleOnlyCard} from '../E03I/Diagrams';

type Timing = {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
type Box = {x: number; y: number; w: number; h: number};
type CRow = Box & {text: string; error?: boolean};
type Marks = {rows: (Box & {text: string})[]; add: Box; addBtn: Box; console: CRow[]};
type Seg = {a: number; b: number; dur: number; clips: Record<string, string>};
type EdMark = {line: number; top: number; bottom: number; endX: number};
type Rec = {segs: Record<string, Seg>; marks: Record<string, Marks>; edMarks?: Record<string, EdMark>; labels: {from: number; to: number; text: string}[]; reloads: number[]; devtoolsOpen: number;
  urls?: {from: number; text: string}[]};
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
const PAUSE_AT: [string, number, string][] = [['A2', 1, 'A3'], ['B2', 1, 'B3'], ['B6', 1, 'B7'], ['D3', 1, 'D4']];
const PAUSE_BEATS = new Set(PAUSE_AT.map(([id, b]) => `${id}:${b}`));

/** The frame where `word` (its nth time in that beat) is spoken; `endOf`: where it ends. Same as video/recorder/cues.mjs. */
const W = (id: string, b: number, word: string, nth = 0, endOf = false) => {
  const key = `${id}:${b}`;
  const ws = WORDS[key];
  if (!ws) throw new Error(`E04I: no beat ${key} in words-final.json`);
  const h = fnv(word);
  const idx = ws.map((w, i) => (w.split(':')[0] === h ? i : -1)).filter((i) => i >= 0)[nth];
  if (idx === undefined) throw new Error(`E04I: "${word}" #${nth} not in ${key}`);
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
const DIR = 'lessons/E04I-rec/';
const SEG_NAMES = Object.keys(REC.segs);
const segAt = (f: number) => SEG_NAMES.find((n) => f >= REC.segs[n].a && f < REC.segs[n].b);
const SPLIT_FROM = at('L1', 0);
const DT_OPEN = REC.devtoolsOpen;
const RELOADS = REC.reloads;

const Frame: React.FC<{r: typeof ED; o?: number; dx?: number; children: React.ReactNode; bg?: string}> = ({r, o = 1, dx = 0, children, bg = '#1F1F1F'}) =>
  o <= 0 ? null : (
    <div style={{position: 'absolute', left: r.x + dx, top: r.y, width: r.w, height: r.h, borderRadius: 12, overflow: 'hidden', boxShadow: shadow, background: bg, opacity: o}}>{children}</div>
  );
const Clip: React.FC<{seg: string; kind: string; w: number; h: number}> = ({seg, kind, w, h}) => {
  const s = REC.segs[seg];
  if (!s?.clips?.[kind]) return <div style={{width: w, height: h, background: kind === 'app' ? '#FFFFFF' : kind === 'editor' ? '#1F1F1F' : '#282828'}} />;
  return (
    <Sequence from={s.a} durationInFrames={s.dur} layout="none">
      <OffthreadVideo src={staticFile(DIR + s.clips[kind])} style={{width: w, height: h, display: 'block'}} muted />
    </Sequence>
  );
};

/** Chrome-like tab strip and address bar (headless Chrome has none); the address follows the recording (5173 / 4173). */
const urlAt = (f: number) => (REC.urls ?? []).filter((u) => u.from <= f).pop()?.text ?? 'localhost:5173';
const STRICT_OFF = {from: W('B5', 1, 'save', 0, true) + 4, to: W('B7', 4, 'save', 0, true) + 6};
const BrowserChrome: React.FC<{press: number; f: number}> = ({press, f}) => {
  const url = urlAt(f);
  const off = win(f, STRICT_OFF.from, STRICT_OFF.to, 10);
  return (
    <>
      <div style={{position: 'absolute', left: 0, top: 0, width: BR.w, height: BAR, background: '#1F1F1F', display: 'flex', alignItems: 'flex-end', paddingLeft: 86}}>
        {[0, 1, 2].map((i) => <div key={i} style={{position: 'absolute', left: 20 + i * 22, top: 18, width: 12, height: 12, borderRadius: 6, background: ['#FF5F57', '#FEBC2E', '#28C840'][i]}} />)}
        <div style={{height: 40, width: 260, background: '#35363A', borderRadius: '10px 10px 0 0', display: 'flex', alignItems: 'center', padding: '0 16px', fontFamily: FONT, fontSize: 19, color: '#E8EAED', gap: 10}}>
          <div style={{width: 15, height: 15, borderRadius: 4, background: 'linear-gradient(135deg,#61DAFB,#4F8CFF)'}} /> guest-list
        </div>
        {off > 0 ? (
          <div style={{position: 'absolute', right: 14, top: 9, padding: '4px 14px', borderRadius: 10, background: 'rgba(248,113,113,0.18)', border: `2px solid ${RED}`, fontFamily: FONT, fontSize: 19,
            fontWeight: 700, color: '#FFD0D0', opacity: off}}>test: no StrictMode</div>
        ) : null}
      </div>
      <div style={{position: 'absolute', left: 0, top: BAR, width: BR.w, height: URL_H, background: '#35363A', display: 'flex', alignItems: 'center', gap: 18, padding: '0 18px', borderBottom: '1px solid #4A4C50', boxSizing: 'border-box'}}>
        {['←', '→'].map((t) => <div key={t} style={{fontFamily: FONT, fontSize: 24, color: '#9AA0A6', width: 20, textAlign: 'center'}}>{t}</div>)}
        <div style={{width: 34, height: 34, borderRadius: 17, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `rgba(255,255,255,${0.18 * press})`, fontFamily: FONT, fontSize: 24, color: '#E8EAED'}}>⟳</div>
        <div style={{flex: 1, height: 38, borderRadius: 19, background: '#202124', display: 'flex', alignItems: 'center', padding: '0 18px', fontFamily: FONT, fontSize: 20, color: '#E8EAED'}}>
          <span style={{color: '#9AA0A6', marginRight: 10}}>ⓘ</span>{url}
          {url.endsWith('4173') ? <span style={{marginLeft: 'auto', fontSize: 17, fontWeight: 700, color: GREEN, padding: '2px 10px', borderRadius: 8, border: `2px solid ${GREEN}`}}>production build</span> : null}
        </div>
      </div>
    </>
  );
};
const RELOAD = {x: BR.x + 18 + 20 + 18 + 20 + 18 + 17, y: BR.y + BAR + URL_H / 2};

// ---------------------------------------------------------------- outlines on the page and in the console
type OL = {from: number; to: number; mark: string; pick: (m: Marks) => Box | null | undefined; where: 'app' | 'console'; pad?: number; color?: string};
const logRows = (m: Marks, re: RegExp) => m.console.filter((c) => re.test(c.text));
const GL = /GuestList rendered/;
const rowsOL = (mark: string, froms: number[], to: number, color?: string, first = 0): OL[] => froms.map((from, i) => ({from, to, mark, pick: (m) => m.rows[first + i], where: 'app', color, pad: 2}));
const OUTLINES: OL[] = [
  // A3: the two logs from one page load
  ...[0, 1].map((i): OL => ({from: at('A3', 1) + i * 6, to: end('A3') - 4, mark: 'A3', pick: (m) => logRows(m, GL)[i], where: 'console', pad: 2})),
  // A4: the same two logs while the voice explains them
  ...[0, 1].map((i): OL => ({from: W('A4', 1, "That's", 0) + i * 6, to: W('A4', 1, 'uses'), mark: 'A3', pick: (m) => logRows(m, GL)[i], where: 'console', pad: 2})),
  // A5: two more logs after one letter
  ...[2, 3].map((i): OL => ({from: at('A5', 2) + (i - 2) * 6, to: end('A5') - 4, mark: 'A5b', pick: (m) => logRows(m, GL)[i], where: 'console', pad: 2, color: AMBER})),
  // A6: the production build: one log, one more after N
  {from: W('A6', 2, 'GuestList'), to: W('A6', 2, 'type'), mark: 'A6a', pick: (m) => logRows(m, GL)[0], where: 'console', pad: 2, color: GREEN},
  {from: W('A6', 2, 'more'), to: at('A6', 2) + Math.round((beatEnd('A6', 2) - at('A6', 2)) * 0.55), mark: 'A6b', pick: (m) => logRows(m, GL)[1], where: 'console', pad: 2, color: GREEN},
  // B1: the three guests who should get badges 1, 2, 3
  ...rowsOL('A6c', [W('B1', 1, 'Asha'), W('B1', 1, 'Rohan'), W('B1', 1, 'Meera')], at('B1', 2), BLUE),
  // B3: 2, 4, 6 — then each card again while the voice goes step by step
  ...rowsOL('B3', [W('B3', 1, 'Asha'), W('B3', 1, 'Rohan'), W('B3', 1, 'Meera')], at('B3', 2), AMBER),
  ...rowsOL('B3', [W('B3', 2, "Asha's")], W('B3', 2, 'Rohan'), AMBER),
  ...rowsOL('B3', [W('B3', 2, 'Rohan')], W('B3', 2, 'Meera'), AMBER, 1),
  ...rowsOL('B3', [W('B3', 2, 'Meera')], end('B3') - 4, AMBER, 2),
  // B5: 1, 2, 3 without Strict Mode; B7: 4, 5, 6 after one letter
  ...rowsOL('B5', [W('B5', 2, 'badges'), W('B5', 2, 'badges') + 5, W('B5', 2, 'badges') + 10], end('B5') - 4),
  ...rowsOL('B7', [W('B7', 1, 'Asha'), W('B7', 1, 'Rohan'), W('B7', 1, 'Meera')], at('B7', 2), RED),
  ...rowsOL('B7', [W('B7', 2, 'four')], W('B7', 2, 'five'), RED, 0),
  ...rowsOL('B7', [W('B7', 2, 'five')], W('B7', 2, 'six'), RED, 1),
  ...rowsOL('B7', [W('B7', 2, 'six')], at('B7', 3), RED, 2),
  // C2: 1, 2, 3 with Strict Mode on, and after N
  ...rowsOL('C2a', [W('C2', 0, 'Asha'), W('C2', 0, 'Rohan'), W('C2', 0, 'Meera')], at('C2', 1), GREEN),
  ...rowsOL('C2b', [W('C2', 1, 'stay'), W('C2', 1, 'stay') + 5, W('C2', 1, 'stay') + 10], at('C2', 2), GREEN),
  // D4: two Neha rows, the duplicate-key error, the one "handleAdd ran" line above it
  ...rowsOL('D4', [W('D4', 1, 'Neha'), W('D4', 1, 'Neha') + 6], at('D4', 2), RED, 3),
  {from: W('D4', 1, 'red'), to: at('D4', 2), mark: 'D4', pick: (m) => m.console.find((c) => c.error), where: 'console', pad: 1, color: RED},
  {from: W('D4', 2, 'above'), to: end('D4') - 4, mark: 'D4', pick: (m) => logRows(m, /handleAdd ran/)[0], where: 'console', pad: 2},
  // D6: one Neha
  ...rowsOL('D6', [W('D6', 1, 'only')], at('D6', 2), GREEN, 3),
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

// ---------------------------------------------------------------- the viewer's pointer for the address-bar Reload
const Arrow: React.FC<{x: number; y: number; o: number; ring: number}> = ({x, y, o, ring}) => (
  <>
    {ring > 0 && ring < 1 ? <div style={{position: 'absolute', left: x - 24, top: y - 24, width: 48, height: 48, borderRadius: 24, border: '3px solid rgba(80,180,255,0.9)', opacity: 1 - ring, transform: `scale(${0.4 + ring})`}} /> : null}
    <svg width={34} height={40} viewBox="0 0 17 20" style={{position: 'absolute', left: x - 2, top: y - 2, opacity: o, filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.45))'}}>
      <path d="M1 1 L1 15.5 L4.6 12.2 L7.2 18.2 L9.6 17.2 L7.1 11.3 L12.2 11.3 Z" fill="#fff" stroke="#111" strokeWidth={1.1} strokeLinejoin="round" />
    </svg>
  </>
);
// before the two predicted reloads (A3, B3) the pointer already waits on Reload during the pause
const WAIT_FROM: Record<number, number> = {0: W('A2', 1, 'how'), 2: W('B2', 1, 'what')};
const reloadPointer = (f: number) => {
  const i = RELOADS.findIndex((r, k) => f >= Math.min(r - 30, WAIT_FROM[k] ?? r - 30) && f < r + 36);
  if (i < 0) return {el: null, press: 0};
  const t = RELOADS[i];
  const a = Math.min(t - 30, WAIT_FROM[i] ?? t - 30);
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
const cluster = (dg: string, name: string, o: number) => `#d-${dg}-${name}{opacity:${o}}`;
const edge = (dg: string, e: string, p: number, color?: string, width = 0) =>
  `#d-${dg}-${e}{stroke-dasharray:900;stroke-dashoffset:${900 * (1 - p)};opacity:${p > 0 ? 1 : 0};${color ? `stroke:${color} !important;stroke-width:${2 + width}px !important;` : ''}}`;
const elabel = (dg: string, e: string, o: number) => `#d-${dg} .edgeLabels .label[data-id="${e}"]{opacity:${o}}`;
const span = (dg: string, cls: string, o: number, color: string) => `#d-${dg} span.${cls}{opacity:${o};color:${color};font-weight:700}`;

// ---------------------------------------------------------------- side panels over the browser column
const SidePanel: React.FC<{o: number; children: React.ReactNode; top?: number; h?: number}> = ({o, children, top = 0, h = BR.h}) =>
  o <= 0 ? null : (
    <div style={{position: 'absolute', left: 0, top, width: BR.w, height: h, background: 'radial-gradient(900px 700px at 50% 30%, #13213B 0%, #0B1222 75%)', opacity: o, fontFamily: FONT,
      boxSizing: 'border-box', padding: '30px 40px', color: T, borderTop: top ? '1px solid rgba(255,255,255,0.12)' : 'none'}}>{children}</div>
  );
const Chip: React.FC<{o: number; color?: string; children: React.ReactNode; size?: number}> = ({o, color = BLUE, children, size = 30}) => (
  <div style={{display: 'inline-block', fontFamily: FONT, padding: '10px 22px', borderRadius: 14, border: `3px solid ${color}`, background: `${color}22`, fontSize: size, fontWeight: 700, color: '#FFFFFF',
    opacity: o, transform: `translateY(${(1 - o) * 8}px)`}}>{children}</div>
);
const Step: React.FC<{o: number; children: React.ReactNode; color?: string; size?: number; mt?: number}> = ({o, children, color = T, size = 31, mt = 16}) => (
  <div style={{display: 'flex', gap: 14, alignItems: 'baseline', fontSize: size, lineHeight: 1.3, color, opacity: o, transform: `translateX(${(1 - o) * -14}px)`, marginTop: mt}}>{children}</div>
);
const Extra: React.FC<{o?: number}> = ({o = 1}) => (
  <span style={{display: 'inline-block', fontSize: 20, fontWeight: 700, letterSpacing: 2, color: '#FFE1A6', padding: '3px 12px', borderRadius: 8, border: '2px solid rgba(245,158,11,0.6)', opacity: o}}>EXTRA DETAIL</span>
);

/** B1 save → B3 reload: Vite's hot update shows the new badges at once, which would give away the B2 predict. The rows are
 * covered (honestly labelled) from the save until the reload, so the reload is the reveal. */
const HIDE_FROM = W('B1', 4, 'save', 0, true) - 2;
const HIDE_TO = RELOADS[2] + 4; // the B3 reload (0: A3, 1: A5, 2: B3)
const RowMask: React.FC<{f: number}> = ({f}) => {
  if (f < HIDE_FROM || f >= HIDE_TO) return null;
  const rows = REC.marks.B3?.rows ?? [];
  if (rows.length < 3) return null;
  const y0 = Math.min(...rows.map((r) => r.y)) - 6;
  const y1 = Math.max(...rows.map((r) => r.y + r.h)) + 6;
  const x0 = Math.min(...rows.map((r) => r.x)) - 6;
  const x1 = Math.max(...rows.map((r) => r.x + r.w)) + 6;
  const o = Math.min(fade(f, HIDE_FROM, 4), 1 - fade(f, HIDE_TO - 4, 4));
  return (
    <div style={{position: 'absolute', left: x0, top: CH + y0, width: x1 - x0, height: y1 - y0, borderRadius: 10, opacity: o, overflow: 'hidden',
      background: 'rgba(240,242,246,0.97)', backdropFilter: 'blur(10px)', border: '2px dashed #9AA4B8', boxSizing: 'border-box',
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22, fontFamily: FONT}}>
      <span style={{fontSize: 44, fontWeight: 700, color: '#4F8CFF'}}>?</span>
      <span style={{fontSize: 22, fontWeight: 700, color: '#3A4252'}}>result after reload</span>
    </div>
  );
};

/** A4: what Strict Mode does (under the two logs), then the React DevTools extra detail. */
const StrictPanel: React.FC<{f: number; dtTop: number}> = ({f}) => {
  const a = at('A4', 1);
  const o = win(f, a, end('A4'), 12);
  if (o <= 0) return null;
  const dev = ramp(f, W('A4', 1, 'development', 0));
  const two = ramp(f, W('A4', 1, 'times'));
  const one = ramp(f, W('A4', 1, 'uses'));
  const x = ramp(f, at('A4', 2), 12);
  const lr = REC.marks.A3 ? logRows(REC.marks.A3, GL)[1] : null;
  const top = Math.max(CH + APP_H + 112, lr ? CH + APP_H + lr.y + lr.h + 14 : 0);
  return (
    <SidePanel o={o} top={top} h={BR.h - top}>
      <div style={{opacity: 1 - x}}>
        <div style={{fontSize: 30, fontWeight: 700}}><span style={{fontFamily: MONO, color: '#7FB2FF'}}>&lt;StrictMode&gt;</span>  <span style={{color: GREY, fontWeight: 600, opacity: dev}}>· development only</span></div>
        <Step o={two}><span style={{color: AMBER}}>↻</span> calls each component <b>two times</b></Step>
        <Step o={one}><span style={{color: GREEN}}>✓</span> uses one result, ignores the other</Step>
      </div>
      {x > 0 ? (
        <div style={{position: 'absolute', left: 40, right: 40, top: 26, opacity: x}}>
          <Extra />
          <div style={{fontSize: 29, marginTop: 14, lineHeight: 1.35}}>React DevTools installed → the 2nd log is <span style={{opacity: 0.45}}>dimmed</span></div>
          <div style={{fontSize: 26, marginTop: 12, color: GREY, opacity: ramp(f, W('A4', 2, "don't"))}}>not installed here: both lines look the same</div>
        </div>
      ) : null}
    </SidePanel>
  );
};

/** B8: pure functions and pure components (the whole browser column). */
const PurePanel: React.FC<{f: number}> = ({f}) => {
  const o = win(f, at('B8', 0) + 4, end('B8'), 12);
  if (o <= 0) return null;
  const r1 = ramp(f, at('B8', 1));
  const r2 = ramp(f, at('B8', 2));
  const comp = ramp(f, at('B8', 3));
  const inputs = ramp(f, W('B8', 3, 'props'));
  const notPure = ramp(f, W('B8', 3, 'different'));
  const pc = win(f, at('B8', 4), at('B8', 5), 12);
  const why = ramp(f, at('B8', 5), 12);
  return (
    <SidePanel o={o}>
      <div style={{fontSize: 30, color: K.dim, fontWeight: 600}}>A pure function</div>
      <Step o={r1} size={32} mt={20}><b style={{color: '#7FB2FF'}}>1</b><span>doesn't change anything that existed <b>before the call</b></span></Step>
      <Step o={r2} size={32} mt={16}><b style={{color: '#7FB2FF'}}>2</b><span>same inputs → <b>same output</b></span></Step>
      <div style={{marginTop: 34, opacity: comp}}>
        <div style={{fontSize: 30, color: K.dim, fontWeight: 600}}>A pure component</div>
        <div style={{fontSize: 33, fontWeight: 700, marginTop: 12, lineHeight: 1.3}}>same <span style={{color: '#7FB2FF', opacity: inputs}}>props, state, context</span><br />→ same JSX</div>
        <div style={{fontSize: 28, marginTop: 16, color: RED, opacity: notPure}}>❌ GuestCard: same name, different badge</div>
      </div>
      {pc > 0 ? (
        <div style={{position: 'absolute', left: 40, right: 40, bottom: 40, opacity: pc, padding: '18px 22px', borderRadius: 16, border: '2px dashed rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.04)'}}>
          <div style={{fontSize: 27, lineHeight: 1.35}}>pure rendering ≠ <span style={{fontFamily: MONO, color: '#7FB2FF'}}>React.PureComponent</span></div>
          <div style={{fontSize: 24, color: GREY, marginTop: 8, lineHeight: 1.35, opacity: ramp(f, W('B8', 4, 'class'))}}>a class component API: it can skip a re-render when props and state are shallowly equal</div>
        </div>
      ) : null}
      {why > 0 ? (
        <div style={{position: 'absolute', left: 40, right: 40, bottom: 40, opacity: why}}>
          <div style={{fontSize: 28, color: K.dim, fontWeight: 600}}>Strict Mode: two calls</div>
          <div style={{display: 'flex', gap: 18, marginTop: 14}}>
            <Chip o={ramp(f, W('B8', 5, 'pure'))} color={GREEN} size={27}>pure: same result ✅</Chip>
            <Chip o={ramp(f, W('B8', 5, 'impure'))} color={RED} size={27}>impure: different ❌</Chip>
          </div>
        </div>
      ) : null}
    </SidePanel>
  );
};

/** C4: why React wants pure components. */
const WhyPanel: React.FC<{f: number}> = ({f}) => {
  const o = win(f, at('C4', 0) + 4, end('C4'), 12);
  if (o <= 0) return null;
  return (
    <SidePanel o={o}>
      <div style={{fontSize: 30, color: K.dim, fontWeight: 600}}>Why React wants pure components</div>
      <div style={{fontSize: 40, fontWeight: 700, marginTop: 24, lineHeight: 1.25, opacity: ramp(f, W('C4', 0, 'safe'))}}>{grad('safe to call again')}</div>
      <Step o={ramp(f, W('C4', 0, 'same'))} size={32} mt={20}><span style={{color: GREEN}}>✓</span> same inputs → same JSX</Step>
      <div style={{marginTop: 40, opacity: ramp(f, W('C4', 1, 'memo'))}}>
        <div style={{borderRadius: 14, background: '#0D111B', border: '2px solid rgba(255,255,255,0.12)', padding: '16px 22px', fontFamily: MONO, fontSize: 27, color: '#D4D4D4'}}>
          const Card = <span style={{color: '#DCDCAA'}}>memo</span>(GuestCard)
        </div>
        <Step o={ramp(f, W('C4', 1, 'skip'))} size={30} mt={18}><span style={{color: '#7FB2FF'}}>⤼</span> props didn't change → skip the re-render</Step>
      </div>
    </SidePanel>
  );
};

/** D5: event handler vs updater, then the push picture (over the DevTools area; the two Neha rows stay visible). */
const PushPanel: React.FC<{f: number}> = ({f}) => {
  const o = win(f, at('D5', 1), end('D5'), 12);
  if (o <= 0) return null;
  const top = CH + APP_H;
  const s1 = win(f, at('D5', 1), at('D5', 3), 10);
  const s2 = ramp(f, at('D5', 3), 10);
  const box = (txt: React.ReactNode, c: string, on: number) => (
    <div style={{opacity: on, transform: `translateX(${(1 - on) * -14}px)`, marginTop: 14, padding: '12px 18px', borderRadius: 12, background: '#1B2130', border: `3px solid ${c}`, fontSize: 26, lineHeight: 1.35}}>{txt}</div>
  );
  return (
    <SidePanel o={o} top={top} h={DT_H}>
      {s1 > 0 ? (
        <div style={{opacity: s1}}>
          {box(<><b style={{fontFamily: MONO, color: '#7FB2FF'}}>handleAdd</b> · event handler<br /><span style={{color: GREY}}>runs on the click, not during render →</span> <b>1 call</b></>, BLUE, ramp(f, W('D5', 1, 'event')))}
          {box(<><b style={{fontFamily: MONO, color: AMBER}}>(g) =&gt; …</b> · updater<br /><span style={{color: GREY}}>called during render →</span> <b>2 calls</b> in Strict Mode</>, AMBER, ramp(f, W('D5', 2, 'updater')))}
        </div>
      ) : null}
      {s2 > 0 ? (
        <div style={{position: 'absolute', left: 40, right: 40, top: 26, opacity: s2}}>
          <div style={{fontSize: 26, color: K.dim, fontWeight: 600}}>the same old array, both times</div>
          {box(<><b>call 1</b>: [Asha, Rohan, Meera] <span style={{color: AMBER}}>+ Neha</span></>, AMBER, ramp(f, W('D5', 3, 'first')))}
          {box(<><b>call 2</b>: [Asha, Rohan, Meera, Neha] <span style={{color: RED}}>+ Neha again</span></>, RED, ramp(f, W('D5', 3, 'second')))}
          <div style={{fontSize: 25, marginTop: 16, color: GREY, opacity: ramp(f, W('D5', 3, 'ignores'))}}>one result is ignored, but the push already changed the array</div>
          <div style={{fontSize: 25, marginTop: 10, color: '#FFD0D0', opacity: ramp(f, at('D5', 4))}}>production: one call, but the bug is still there</div>
        </div>
      ) : null}
    </SidePanel>
  );
};

/** D1: what a side effect is, item by item as the voice lists it (over the DevTools area). */
const SidePanelD1: React.FC<{f: number}> = ({f}) => {
  const o = win(f, W('D1', 1, 'side', 1), at('D2', 0), 12);
  if (o <= 0) return null;
  const top = CH + APP_H;
  return (
    <SidePanel o={o} top={top} h={DT_H}>
      <div style={{fontSize: 30, fontWeight: 700}}>side effect = more than calculating the JSX</div>
      <Step o={ramp(f, W('D1', 1, 'changes', 1))} size={30} mt={22}><span style={{color: AMBER}}>•</span><span>change a variable outside the component</span></Step>
      <Step o={ramp(f, W('D1', 1, 'saves', 1))} size={30} mt={14}><span style={{color: AMBER}}>•</span><span>save data</span></Step>
      <Step o={ramp(f, W('D1', 1, 'sends'))} size={30} mt={14}><span style={{color: AMBER}}>•</span><span>send a request to a server</span></Step>
      <div style={{fontSize: 27, marginTop: 26, color: '#B9D3FF', opacity: ramp(f, at('D1', 2))}}>so where should they go?</div>
    </SidePanel>
  );
};

/** D7: extra detail — useEffect. */
const EffectPanel: React.FC<{f: number}> = ({f}) => {
  const o = win(f, at('D7', 0) + 4, end('D7'), 12);
  if (o <= 0) return null;
  return (
    <SidePanel o={o}>
      <Extra />
      <div style={{fontSize: 34, fontWeight: 700, marginTop: 20}}>A side effect with no event</div>
      <Step o={ramp(f, W('D7', 0, 'use', 0))} size={31} mt={24}><b style={{color: '#7FB2FF'}}>→</b><span><b style={{fontFamily: MONO}}>useEffect</b>: keep my component in sync with something outside React<br /><span style={{color: GREY, fontSize: 26}}>like a chat connection</span></span></Step>
      <div style={{marginTop: 26, opacity: ramp(f, W('D7', 0, 'later'))}}>
        <Chip o={1} size={27}>runs after React updates the page, not during render</Chip>
      </div>
      <Step o={ramp(f, W('D7', 0, 'user'))} size={31} mt={34}><b style={{color: GREEN}}>✓</b><span>the user did something?<br /><b>an event handler</b> is the first choice</span></Step>
    </SidePanel>
  );
};

/** The ❌ next to a line in the editor (measured in the recording). */
const EditorMarks: React.FC<{f: number}> = ({f}) => {
  const m = REC.edMarks?.B8;
  const o = win(f, W('B8', 1, 'broke'), end('B8') - 6, 10);
  if (!m || o <= 0) return null;
  return <div style={{position: 'absolute', left: m.endX + 26, top: (m.top + m.bottom) / 2 - 22, fontSize: 36, opacity: o, transform: `scale(${0.7 + 0.3 * o})`}}>❌</div>;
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
        <EditorMarks f={f} />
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
        <BrowserChrome press={rp.press} f={f} />
        <RowMask f={f} />
        <Outlines f={f} dtTop={dtTop} />
        <StrictPanel f={f} dtTop={dtTop} />
        <PurePanel f={f} />
        <WhyPanel f={f} />
        <PushPanel f={f} />
        <EffectPanel f={f} />
        <SidePanelD1 f={f} />
      </Frame>
      {rp.el}
    </>
  );
};

// =====================================================================================================================
// Full-screen parts: Mermaid diagrams and cards (one per scene); a run of them shares one solid background
// =====================================================================================================================
type Part = (f: number, o: number) => React.ReactNode;
const DiagramCard: React.FC<{o: number; title: React.ReactNode; name: string; css: string; caption?: React.ReactNode; capO?: number; top?: number; h?: number; children?: React.ReactNode; patch?: (svg: string) => string}> = ({o, title, name, css, caption, capO = 0, top = 150, h = 700, children, patch}) => (
  <AbsoluteFill style={{opacity: o}}>
    <div style={{position: 'absolute', left: 30, top: 24, width: 1860, height: 966, borderRadius: 14, background: 'radial-gradient(1200px 700px at 50% 40%, #12203A 0%, #0A1222 70%)', boxShadow: shadow}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 64, textAlign: 'center', fontFamily: FONT, fontWeight: 700, fontSize: 46, color: '#EAF2FF'}}>{title}</div>
    <div style={{position: 'absolute', left: 180, top, width: 1560, height: h}}>
      <Mermaid name={name} css={css} w={1560} h={h} patch={patch} />
    </div>
    {children}
    {caption ? <div style={{position: 'absolute', left: 0, right: 0, top: 880, textAlign: 'center', opacity: capO, fontFamily: FONT, fontSize: 38, color: '#B9D3FF'}}>{caption}</div> : null}
  </AbsoluteFill>
);

/** B4: two calls per card, one shared badgeCount: the value steps 0 → 6 as the calls light up. */
const CALLS = [['asha', 'a1'], ['asha', 'a2'], ['rohan', 'r1'], ['rohan', 'r2'], ['meera', 'm1'], ['meera', 'm2']];
const B4: Part = (f, o) => {
  const box = ramp(f, at('B4', 0) + 6, 12);
  const cards = ramp(f, W('B4', 0, 'share'), 12);
  const calls = ramp(f, W('B4', 0, 'calls'), 12);
  const t0 = W('B4', 0, 'every');
  const t1 = Math.max(t0 + 60, beatEnd('B4', 0) - 10);
  const stepAt = (i: number) => t0 + ((t1 - t0) * i) / 6;
  const n = CALLS.filter((_, i) => f >= stepAt(i)).length; // badgeCount value now
  const cur = n > 0 ? n - 1 : -1;
  const changes = ramp(f, W('B4', 1, 'changes'), 12);
  const css = [
    show('B4', 'box', box), hot('B4', 'box', Math.max(changes, n > 0 ? 0.6 : 0), RED),
    ...['asha', 'rohan', 'meera'].map((c) => show('B4', c, cards)),
    ...CALLS.map(([c, k]) => show('B4', k, calls)),
    ...CALLS.map(([c, k]) => edge('B4', `L_${c}_${k}_0`, calls)),
    ...CALLS.map(([c, k], i) => edge('B4', `L_${k}_box_0`, ramp(f, stepAt(i), 10), i === cur ? AMBER : undefined, i === cur ? 3 : 0)),
    ...CALLS.map(([c, k], i) => elabel('B4', `L_${k}_box_0`, ramp(f, stepAt(i), 8))),
    ...CALLS.map(([c, k], i) => hot('B4', k, i === cur ? 1 : 0, AMBER)),
    span('B4', 'sa', ramp(f, stepAt(1) + 4, 8), AMBER), span('B4', 'sr', ramp(f, stepAt(3) + 4, 8), AMBER), span('B4', 'sm', ramp(f, stepAt(5) + 4, 8), AMBER),
    `#d-B4 span.v{font-weight:700;color:${n ? AMBER : '#EAF2FF'}}`,
    `#d-B4 marker path{fill:#5EC8FF !important}`,
  ].join('\n');
  return <DiagramCard o={o} title={<>Two calls per card, {grad('one shared variable')}</>} name="B4" css={css} patch={(svg) => svg.replace('class="v">0<', `class="v">${n}<`)}
    caption={<>every call changes the same <b style={{color: RED}}>outside</b> variable, and the change stays</>} capO={ramp(f, W('B4', 1, 'stays'), 12)} />;
};
/** C3: local variable (a new badge per call) vs the outside variable. */
const C3_FROM = at('C3', 1);
const C3: Part = (f, o) => {
  const loc = ramp(f, C3_FROM, 14);
  const c1 = ramp(f, W('C3', 1, 'first'), 12);
  const c2 = ramp(f, W('C3', 1, 'second'), 12);
  const same = ramp(f, W('C3', 1, 'Both'), 12);
  const out = ramp(f, at('C3', 3), 14);
  const css = [
    cluster('C3', 'LOC', loc), show('C3', 'l1', c1), show('C3', 'lb1', c1), edge('C3', 'L_l1_lb1_0', c1),
    show('C3', 'l2', c2), show('C3', 'lb2', c2), edge('C3', 'L_l2_lb2_0', c2),
    show('C3', 'lr', same), edge('C3', 'L_lb1_lr_0', same), edge('C3', 'L_lb2_lr_0', same), hot('C3', 'lr', same, GREEN),
    hot('C3', 'lb1', win(f, W('C3', 1, 'first'), W('C3', 1, 'second'), 8), GREEN), hot('C3', 'lb2', win(f, W('C3', 1, 'second'), W('C3', 1, 'Both'), 8), GREEN),
    cluster('C3', 'OUT', out), ...['o1', 'o2', 'ob'].map((n) => show('C3', n, out)), edge('C3', 'L_o1_ob_0', out), edge('C3', 'L_o2_ob_0', out),
    show('C3', 'orr', ramp(f, W('C3', 3, 'different'), 12)), edge('C3', 'L_ob_orr_0', ramp(f, W('C3', 3, 'different'), 12)), hot('C3', 'ob', ramp(f, W('C3', 3, 'same'), 12), RED), hot('C3', 'orr', ramp(f, W('C3', 3, 'different'), 12), RED),
  ].join('\n');
  return (
    <DiagramCard o={o} title={<>Local mutation: {grad('changing a value you just created')}</>} name="C3" css={css} top={140} h={690}
      caption={<>created in this render = <b style={{color: GREEN}}>safe to change</b></>} capO={ramp(f, at('C3', 2), 12)} />
  );
};
const Z1: Part = (f, o) => {
  const css = [
    show('Z1', 'S', 1), hot('Z1', 'S', win(f, at('Z1', 1), at('Z1', 2), 10), BLUE),
    show('Z1', 'I', ramp(f, at('Z1', 2), 12)), edge('Z1', 'L_S_I_0', ramp(f, at('Z1', 2), 18)), hot('Z1', 'I', ramp(f, W('Z1', 2, 'first'), 12), RED),
    show('Z1', 'P', ramp(f, W('Z1', 2, 'pure', 1), 12)), edge('Z1', 'L_S_P_0', ramp(f, W('Z1', 2, 'pure', 1), 18)), hot('Z1', 'P', ramp(f, at('Z1', 3), 12), GREEN),
    show('Z1', 'E', ramp(f, at('Z1', 4), 12)), edge('Z1', 'L_P_E_0', ramp(f, at('Z1', 4), 18)),
    show('Z1', 'U', ramp(f, W('Z1', 4, 'updater'), 12)), edge('Z1', 'L_P_U_0', ramp(f, W('Z1', 4, 'updater'), 18)),
  ].join('\n');
  return <DiagramCard o={o} title="Strict Mode and pure components in one picture" name="Z1" css={css}
    caption={<>something runs twice? ask: <b style={{color: '#FFFFFF'}}>is my component pure?</b>  ·  Good luck with your interview!</>} capO={ramp(f, at('Z1', 5), 12)} />;
};

const ans = (id: string, b: number, words: [string, number?][], txt: string[]): [number, string][] => words.map(([w, n], i) => [W(id, b, w, n ?? 0), txt[i]]);
/** Q1–Q6: the question card, plus a small code snippet or mini-diagram on the right that builds with the voice. */
type CL = {t: React.ReactNode; o?: number; c?: string; hl?: number; hc?: string};
const CodeBox: React.FC<{lines: CL[]; title?: React.ReactNode; o?: number; size?: number}> = ({lines, title, o = 1, size = 27}) => (
  <div style={{opacity: o, transform: `translateY(${(1 - o) * 12}px)`, borderRadius: 16, background: '#0D111B', border: '2px solid rgba(255,255,255,0.12)', padding: '18px 24px',
    fontFamily: MONO, fontSize: size, lineHeight: 1.6, color: '#D4D4D4', marginBottom: 18}}>
    {title ? <div style={{fontFamily: FONT, fontSize: 24, fontWeight: 600, color: K.dim, marginBottom: 6}}>{title}</div> : null}
    {lines.map((l, i) => (
      <div key={i} style={{whiteSpace: 'pre', opacity: l.o ?? 1, color: l.c, borderRadius: 6, paddingLeft: 12, marginLeft: -12, background: l.hl ? `${l.hc ?? BLUE}${Math.round(0x33 * l.hl).toString(16).padStart(2, '0')}` : 'transparent',
        boxShadow: l.hl ? `inset 4px 0 0 ${l.hc ?? BLUE}` : 'none'}}>{l.t}</div>
    ))}
  </div>
);
const Note: React.FC<{o: number; color?: string; children: React.ReactNode}> = ({o, color = K.dim, children}) => (
  <div style={{fontFamily: FONT, fontSize: 27, color, opacity: o, marginTop: 4, marginBottom: 14}}>{children}</div>
);
const XRow: React.FC<{o: number; name: React.ReactNode; n: string; color?: string}> = ({o, name, n, color = AMBER}) => (
  <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 20px', borderRadius: 12, background: '#1B2130', marginBottom: 12,
    border: `3px solid ${o > 0.5 ? color : 'rgba(255,255,255,0.15)'}`, fontFamily: FONT, fontSize: 28, color: T, opacity: o, transform: `translateX(${(1 - o) * -10}px)`}}>
    <span>{name}</span><b style={{fontFamily: MONO, color, fontSize: 30}}>{n}</b>
  </div>
);
const Badges: React.FC<{nums: number[]; color: string; o: number; label: string}> = ({nums, color, o, label}) => (
  <div style={{opacity: o, transform: `translateY(${(1 - o) * 10}px)`, marginBottom: 20}}>
    <div style={{fontFamily: FONT, fontSize: 25, color: K.dim, marginBottom: 8}}>{label}</div>
    <div style={{display: 'flex', gap: 14}}>
      {nums.map((n, i) => (
        <div key={i} style={{padding: '8px 18px', borderRadius: 12, background: '#1B2130', border: `3px solid ${color}`, fontFamily: FONT, fontSize: 27, fontWeight: 700, color: T}}>
          Badge <span style={{color}}>{n}</span> · {['Asha', 'Rohan', 'Meera'][i]}
        </div>
      ))}
    </div>
  </div>
);
const QCard: React.FC<{f: number; o: number; n: number; question: string; answer: string; notes: [number, string][]; visual: React.ReactNode}> = ({f, o, n, question, answer, notes, visual}) => {
  const qA = at(`Q${n}`, 0);
  const aA = at(`Q${n}`, 1);
  const ao = fade(f, aA, 12);
  return (
    <AbsoluteFill style={{background: K.desk, opacity: o}}>
      <div style={{position: 'absolute', left: 120, right: 120, top: 80, bottom: 80, borderRadius: 28, background: '#141925', border: '2px solid rgba(255,255,255,0.12)',
        padding: '54px 70px', boxSizing: 'border-box', fontFamily: FONT, fontVariantLigatures: 'none', fontFeatureSettings: '"calt" 0, "liga" 0'}}>
        <div style={{fontSize: 32, fontWeight: 700, color: K.dim, letterSpacing: 1}}>Interview question {n} of 7</div>
        <div style={{fontSize: 50, fontWeight: 700, color: T, marginTop: 18, lineHeight: 1.2, opacity: fade(f, qA, 12)}}>“{question}”</div>
        <div style={{display: 'flex', gap: 50, marginTop: 40}}>
          <div style={{flex: 1}}>
            <div style={{opacity: ao, transform: `translateY(${(1 - ao) * 10}px)`}}>
              <span style={{display: 'inline-block', padding: '10px 26px', borderRadius: 14, background: 'rgba(79,140,255,0.18)', border: `3px solid ${BLUE}`, fontSize: 40, fontWeight: 700, color: '#FFFFFF', lineHeight: 1.3}}>{answer}</span>
            </div>
            {notes.map(([a, l], i) => (
              <div key={i} style={{display: 'flex', gap: 18, fontSize: 32, lineHeight: 1.35, color: T, marginTop: 22, opacity: fade(f, a, 12)}}>
                <span style={{color: BLUE, fontWeight: 700}}>•</span><span>{l}</span>
              </div>
            ))}
          </div>
          <div style={{width: 700, flexShrink: 0, opacity: ao, zoom: 1.4}}>{visual}</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
const r = (f: number, a: number, d = 10) => ramp(f, a, d);
const QV: Record<number, (f: number) => React.ReactNode> = {
  1: (f) => (
    <>
      <Note o={1}>called two times in development:</Note>
      <XRow o={r(f, W('Q1', 1, 'component'))} name="component functions" n="×2" />
      <XRow o={r(f, W('Q1', 1, 'updater'))} name="updater functions" n="×2" />
      <XRow o={r(f, W('Q1', 1, 'initializer', 0))} name={<>initializers <span style={{fontFamily: MONO, fontSize: 24, color: GREY}}>useState(() =&gt; …)</span></>} n="×2" />
      <XRow o={r(f, W('Q1', 1, 'memo'))} name={<><span style={{fontFamily: MONO, fontSize: 25}}>useMemo</span> and reducers</>} n="×2" />
      <XRow o={r(f, W('Q1', 1, 'event'))} name="event handlers" n="×1" color={GREEN} />
    </>
  ),
  2: (f) => (
    <>
      <CodeBox o={r(f, W('Q2', 1, 'development'))} title="npm run dev · development" lines={[{t: 'GuestList rendered'}, {t: 'GuestList rendered', hl: r(f, W('Q2', 1, 'development')), hc: AMBER}]} />
      <CodeBox o={r(f, W('Q2', 1, 'preview'))} title="npm run preview · production build" lines={[{t: 'GuestList rendered', hl: r(f, W('Q2', 1, 'once')), hc: GREEN}]} />
      <Note o={r(f, W('Q2', 1, 'slower'))} color={GREEN}>no extra cost for your users</Note>
    </>
  ),
  3: (f) => (
    <>
      <Badges nums={[1, 2, 3]} color={BLUE} o={r(f, W('Q3', 1, 'Without'))} label="without Strict Mode: looks right" />
      <Badges nums={[4, 5, 6]} color={RED} o={r(f, W('Q3', 1, 'letter'))} label="after one letter: the bug" />
      <Note o={r(f, W('Q3', 1, 'keep'))} color={GREEN}>✓ keep Strict Mode on, fix the component</Note>
    </>
  ),
  4: (f) => {
    const ren = r(f, W('Q4', 1, 'render'));
    const com = r(f, W('Q4', 1, 'commit'));
    const stage = (o: number, title: string, sub: string, n: string, c: string) => (
      <div style={{opacity: o, transform: `translateY(${(1 - o) * 10}px)`, padding: '18px 24px', borderRadius: 16, background: '#1B2130', border: `3px solid ${c}`, display: 'flex', alignItems: 'center', gap: 20}}>
        <div style={{flex: 1}}>
          <div style={{fontFamily: FONT, fontSize: 32, fontWeight: 700, color: T}}>{title}</div>
          <div style={{fontFamily: FONT, fontSize: 25, color: GREY, marginTop: 4}}>{sub}</div>
        </div>
        <b style={{fontFamily: MONO, fontSize: 34, color: c}}>{n}</b>
      </div>
    );
    return (
      <>
        {stage(ren, 'Render', 'React calls GuestList()', '×2', AMBER)}
        <div style={{fontSize: 40, color: GREY, textAlign: 'center', margin: '6px 0', opacity: com}}>↓</div>
        {stage(com, 'Commit', 'React updates the page', '×1', GREEN)}
      </>
    );
  },
  5: (f) => (
    <>
      <CodeBox o={r(f, W('Q5', 1, 'push'))} title={<span style={{color: RED}}>❌ changes the old array</span>} size={25}
        lines={[{t: 'setGuests((g) => {'}, {t: '  g.push(newGuest)', hl: r(f, W('Q5', 1, 'push')), hc: RED}, {t: '  return [...g]'}, {t: '})'}]} />
      <Note o={r(f, W('Q5', 1, 'twice'))} color={RED}>Strict Mode: two calls → two Neha rows</Note>
      <CodeBox o={r(f, W('Q5', 1, 'Create'))} title={<span style={{color: GREEN}}>✅ a new array</span>} size={25} lines={[{t: 'setGuests((g) => [...g, newGuest])', hl: r(f, W('Q5', 1, 'Create')), hc: GREEN}]} />
    </>
  ),
  7: (f) => {
    const css = [
      cluster('Q7', 'DEV', ramp(f, W('Q7', 1, 'appears', 0), 14)),
      show('Q7', 'd1', ramp(f, W('Q7', 1, 'runs', 0), 12)), hot('Q7', 'd1', win(f, W('Q7', 1, 'runs', 0), W('Q7', 1, 'cleanup', 2), 8), BLUE),
      show('Q7', 'd2', ramp(f, W('Q7', 1, 'cleanup', 2), 12)), edge('Q7', 'L_d1_d2_0', ramp(f, W('Q7', 1, 'cleanup', 2), 14)), hot('Q7', 'd2', win(f, W('Q7', 1, 'cleanup', 2), W('Q7', 1, 'again', 1), 8), AMBER),
      show('Q7', 'd3', ramp(f, W('Q7', 1, 'again', 1), 12)), edge('Q7', 'L_d2_d3_0', ramp(f, W('Q7', 1, 'again', 1), 14)), hot('Q7', 'd3', win(f, W('Q7', 1, 'again', 1), W('Q7', 1, 'production'), 8), BLUE),
      cluster('Q7', 'PROD', ramp(f, W('Q7', 1, 'production'), 14)), show('Q7', 'p1', ramp(f, W('Q7', 1, 'once'), 12)), hot('Q7', 'p1', ramp(f, W('Q7', 1, 'once'), 12), GREEN),
    ].join('\n');
    return (
      <>
        <CodeBox o={r(f, W('Q7', 1, 'cleanup', 0))} size={22} lines={[{t: 'useEffect(() => {'}, {t: <>{'  '}<span style={{color: BLUE}}>connect()</span>{'  // setup'}</>},
          {t: <>{'  return () => '}<span style={{color: AMBER}}>disconnect()</span></>, hl: r(f, W('Q7', 1, 'cleanup', 1)), hc: AMBER}, {t: '}, [roomId])'}]} />
        <Mermaid name="Q7" css={css} w={700} h={230} />
      </>
    );
  },
  6: (f) => (
    <>
      <CodeBox o={r(f, W('Q6', 1, 'memo'))} lines={[{t: <>const Card = <span style={{color: '#DCDCAA'}}>memo</span>(GuestCard)</>}]} />
      <Note o={r(f, W('Q6', 1, 'skip'))} color={T}>same props → React can <b>skip</b> the re-render</Note>
      <Note o={r(f, W('Q6', 1, 'safe', 1))} color={GREEN}>safe only if the same inputs give the same JSX</Note>
    </>
  ),
};
const Q = (n: number, question: string, answer: string, notes: [number, string][]): Part => (f, o) => (
  <QCard f={f} o={o} n={n} question={question} answer={answer} notes={notes} visual={QV[n](f)} />
);
const PARTS: Record<string, Part> = {
  A7: (f, o) => <AnswerCard f={f} opacity={o} size={35} question="Why does my component render twice?" qAt={at('A7', 0)}
    lines={ans('A7', 1, [['My'], ['So', 0], ['React', 1], ['production'], ['So', 1]], [
      'My app is inside Strict Mode, and I am in development.',
      'So in development, Strict Mode makes React call my component function two times.',
      'React does this on purpose, to help me find bugs.',
      'In the production build, this extra check is off.',
      'So my real users never get the extra call.'])} />,
  B4,
  B9: (f, o) => <AnswerCard f={f} opacity={o} size={33} question="What is a pure component?" qAt={at('B9', 0)}
    lines={ans('B9', 1, [['A', 0], ['During'], ['example'], ['development'], ['If'], ["That's"]], [
      'A pure component returns the same JSX for the same props, state and context.',
      'During render, it does not change anything that existed before the render.',
      'For example, it does not change a variable outside the component.',
      'In development, Strict Mode calls my component two times.',
      'If the component is not pure, the two calls can give different results.',
      "That's how I can see the bug early."])} />,
  C3,
  C5: (f, o) => <AnswerCard f={f} opacity={o} size={34} question="Is it okay to change a variable during render?" qAt={at('C5', 0)}
    lines={ans('C5', 1, [['depends'], ['If', 0], ['local'], ['But'], ['If', 1]], [
      'It depends on where the variable was created.',
      'If I create it during the same render, I can change it.',
      'This is called local mutation, and the component is still pure.',
      'But I must not change anything that existed before the render, like a variable outside my component.',
      'If I do, every call can give a different result.'])} />,
  D8: (f, o) => <AnswerCard f={f} opacity={o} size={33} question="Where should side effects go in React?" qAt={at('D8', 0)}
    lines={ans('D8', 1, [['Side'], ['Usually'], ['If'], ['updater'], ['development']], [
      'Side effects should not run during render.',
      'Usually, I put them in event handlers, because React runs them when the user does something.',
      'If I need to keep my component in sync with an external system, I can use the useEffect hook, because it runs after render.',
      'And updater functions must be pure, because React calls them during render.',
      'In development, Strict Mode calls them two times.'])} />,
  Q0: (f, o) => <TitleOnlyCard f={f} opacity={o} title="Interview questions" sub="Try to answer each one yourself first" subAt={W('Q0', 0, 'try')} />,
  Q1: Q(1, 'Which functions does Strict Mode call two times?', 'Components, updaters, initializers.',
    [[W('Q1', 1, 'memo'), 'Also useMemo calculations and reducers.'], [W('Q1', 1, 'event'), 'Not event handlers.']]),
  Q2: Q(2, 'Does Strict Mode run in production?', 'No. Development only.',
    [[W('Q2', 1, 'production'), 'The production build printed our log once.']]),
  Q3: Q(3, 'Should I remove Strict Mode to stop the double render?', 'No. It shows the bug, it is not the bug.',
    [[W('Q3', 1, 'keep'), 'Keep Strict Mode on and fix the component.']]),
  Q4: Q(4, 'Does Strict Mode update the page two times?', 'No. Two renders, one commit.',
    [[W('Q4', 1, 'commit'), 'Render = React calls your function. Commit = React updates the page.']]),
  Q5: Q(5, 'Why should I not push into a state array?', 'push changes the old array: an impure updater.',
    [[W('Q5', 1, 'Create'), 'Create a new array: [...g, newGuest]']]),
  Q6: Q(6, 'Why does React want pure components?', 'They are safe to call again.',
    [[W('Q6', 1, 'same', 0), 'Same inputs → same result, so React can call it again or skip it (memo).']]),
  Q7: Q(7, 'Why does my useEffect run two times?', 'Strict Mode, in development only: it checks your cleanup.',
    [[W('Q7', 1, 'cleanup', 1), 'The cleanup stops what the effect started.'], [W('Q7', 1, 'dependencies'), 'Later, it runs again when its dependencies change.']]),
  Z1,
};
// a part that starts inside its scene (C3: the first beat stays on the editor)
const PART_FROM: Record<string, number> = {C3: C3_FROM};
const ORDER = timing.scenes.map((s) => s.id);
const isPart = (id: string | undefined) => !!id && id in PARTS;
const Parts: React.FC = () => {
  const f = useCurrentFrame();
  const i = ORDER.findIndex((id) => {
    const s = clock.scene(id);
    return f >= s.from && f < s.from + s.dur;
  });
  if (i < 0) return null;
  const id = ORDER[i];
  if (!isPart(id) || f < (PART_FROM[id] ?? -1)) return null;
  let a = i;
  while (isPart(ORDER[a - 1]) && isPart(ORDER[a]) && !PART_FROM[ORDER[a]]) a--;
  let z = i;
  while (isPart(ORDER[z + 1]) && isPart(ORDER[z]) && !PART_FROM[ORDER[z + 1]]) z++;
  const runFrom = PART_FROM[ORDER[a]] ?? clock.scene(ORDER[a]).from;
  const runEnd = end(ORDER[z]);
  const lastRun = z === ORDER.length - 1;
  const bg = Math.min(fade(f, runFrom, 12), lastRun ? 1 : 1 - fade(f, runEnd - 14, 14));
  const s = clock.scene(id);
  const sFrom = PART_FROM[id] ?? s.from;
  const o = Math.min(fade(f, sFrom, 12), lastRun && id === ORDER[z] ? 1 : 1 - fade(f, s.from + s.dur - 10, 10));
  return (
    <>
      <AbsoluteFill style={{background: K.desk, opacity: bg}} />
      {PARTS[id](f, Math.min(o, bg))}
    </>
  );
};

// =====================================================================================================================
// The opening: the hook, the question, the half answer, the channel line (like + subscribe), then the code link
// =====================================================================================================================
const CALL_AT = W('S1', 0, 'call');
const TWO_AT = W('S1', 0, 'two');
const ONCE_AT = W('S1', 0, 'once');
const PURPOSE_AT = W('S1', 0, 'purpose');
const Q_AT = W('S1', 0, 'why', 1); // #0 is "That's why"
const PURE_AT = W('S1', 0, 'pure');
const WEAK_AT = W('S1', 0, 'because');
const WHY2_AT = W('S1', 0, 'why', 2);
const BUG_AT = W('S1', 0, 'bug', 0);
const CH_AT = at('S1', 1);
const LIKE_AT = W('S1', 1, 'like');
const SUB_AT = W('S1', 1, 'subscribe');
const CODE_AT = W('T1', 0, 'code');
const Opening: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= end('T1') + 2) return null;
  const outAll = 1 - fade(f, end('T1') - 14, 14);
  const hookO = 1 - fade(f, Q_AT - 8, 12);
  const qO = win(f, Q_AT, CH_AT, 12);
  const chO = win(f, CH_AT, end('S1'), 12);
  const tO = ramp(f, at('T1', 0), 12);
  const press = fade(f, SUB_AT + 10, 6);
  const hand = fade(f, SUB_AT - 14, 22);
  const c = ramp(f, CALL_AT, 12);
  const two = ramp(f, TWO_AT, 10);
  const once = ramp(f, ONCE_AT, 12);
  const pulse = win(f, TWO_AT, TWO_AT + 18, 6);
  return (
    <AbsoluteFill style={{background: 'radial-gradient(1400px 900px at 30% 20%, #111A2E 0%, #0B0D12 70%)', opacity: outAll, fontFamily: FONT}}>
      <div style={{position: 'absolute', left: 160, top: 96, fontSize: 30, fontWeight: 700, letterSpacing: 3, color: K.dim, opacity: ramp(f, at('S1', 0), 14) * (1 - chO) * (1 - tO)}}>REACT INTERVIEW QUESTIONS</div>
      {hookO > 0 ? (
        <div style={{position: 'absolute', left: 160, right: 160, top: 300, opacity: hookO * c}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 46}}>
            <div style={{opacity: two, transform: `scale(${1 + 0.1 * pulse})`, padding: '26px 40px', borderRadius: 24, border: `4px solid ${AMBER}`, background: 'rgba(245,158,11,0.12)'}}>
              <div style={{fontSize: 34, color: '#FFE1A6', fontWeight: 600}}>component calls</div>
              <div style={{fontSize: 110, fontWeight: 700, color: AMBER, lineHeight: 1}}>2</div>
            </div>
            <div style={{fontSize: 44, fontWeight: 700, color: GREY, opacity: once}}>but only</div>
            <div style={{opacity: once, transform: `translateX(${(1 - once) * 20}px)`, padding: '26px 40px', borderRadius: 24, border: '4px solid rgba(255,255,255,0.25)', background: 'rgba(255,255,255,0.05)'}}>
              <div style={{fontSize: 34, color: K.dim, fontWeight: 600}}>page load</div>
              <div style={{fontSize: 110, fontWeight: 700, color: '#F3F5F9', lineHeight: 1}}>1</div>
            </div>
          </div>
          <div style={{marginTop: 50, opacity: ramp(f, PURPOSE_AT, 12)}}><Chip o={1} color={GREEN} size={40}>and React does it on purpose</Chip></div>
        </div>
      ) : null}
      {qO > 0 ? (
        <div style={{position: 'absolute', left: 160, right: 160, top: 190, opacity: qO}}>
          <div style={{fontSize: 100, fontWeight: 700, color: '#F3F5F9', lineHeight: 1.08}}>Why does my React<br />component {grad('render twice')}?</div>
          <div style={{fontSize: 48, color: '#C9D2E3', marginTop: 30, opacity: ramp(f, PURE_AT, 12)}}>And how is it connected to <b>pure components</b>?</div>
          <div style={{marginTop: 60, display: 'flex', alignItems: 'center', gap: 24, opacity: ramp(f, WEAK_AT, 12)}}>
            <span style={{fontSize: 46, color: K.dim}}>“Because of Strict Mode.”</span>
            <span style={{fontSize: 46, fontWeight: 700, color: AMBER, opacity: ramp(f, WHY2_AT, 10)}}>…but why?</span>
          </div>
          <div style={{marginTop: 44, opacity: ramp(f, BUG_AT, 12)}}><Chip o={1} color={RED} size={40}>What bug does it find?</Chip></div>
        </div>
      ) : null}
      {chO > 0 ? (
        <div style={{position: 'absolute', left: 160, right: 160, top: 250, opacity: chO}}>
          <div style={{fontSize: 44, color: K.dim}}>On this channel</div>
          <div style={{fontSize: 76, fontWeight: 700, color: '#F3F5F9', marginTop: 16, lineHeight: 1.15}}>
            Videos on <span style={{opacity: ramp(f, W('S1', 1, 'web'), 10)}}>{grad('web development')}</span><br />
            <span style={{opacity: ramp(f, W('S1', 1, 'AI'), 10)}}>and {grad('AI engineering')}</span>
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
      ) : null}
      {tO > 0 ? (
        <div style={{position: 'absolute', left: 160, right: 160, top: 300, opacity: tO}}>
          <div style={{fontSize: 30, fontWeight: 700, letterSpacing: 3, color: K.dim}}>REACT INTERVIEW QUESTIONS</div>
          <div style={{fontSize: 112, fontWeight: 700, color: '#F3F5F9', marginTop: 14}}>Why React {grad('renders twice')}</div>
          <div style={{height: 5, width: 160, background: BLUE, borderRadius: 3, marginTop: 36}} />
          <div style={{marginTop: 60, opacity: ramp(f, CODE_AT, 12)}}><Chip o={1} size={40}>Code: link in the description  ↓</Chip></div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// Labels (one at a time): the pause prompt, the silent typing labels, the topic of each part, short facts
// =====================================================================================================================
type L = {from: number; to: number; v: string};
const PAUSES: L[] = PAUSE_AT.map(([id, beat, next]) => ({from: W(id, beat, 'pause'), to: at(next, 0), v: '⏸  Pause and think'}));
const TYPING: L[] = (REC.labels ?? []).map((x) => ({from: x.from, to: x.to, v: x.text}));
const LABELS: L[] = [
  {from: at('A1', 0), to: DT_OPEN - 4, v: 'Why does my component render twice?'},
  {from: DT_OPEN - 4, to: DT_OPEN + 80, v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: W('A1', 1, 'render'), to: end('A1') - 30 > W('A1', 1, 'render') + 90 ? W('A1', 1, 'render') + 150 : end('A1'), v: 'render = React calls your component function'},
  {from: at('A5', 2) + 30, to: end('A5') - 4, v: 're-render: state changed → React calls GuestList again'},
  {from: W('A6', 1, 'stop', 0), to: W('A6', 1, 'browser'), v: 'npm run build → the production build'},
  {from: W('A6', 2, 'console'), to: at('A6', 3), v: 'production build: one call'},
  {from: W('A6', 2, 'remember'), to: end('A6') - 4, v: 'production can still re-render for other reasons'},
  {from: at('B1', 0), to: at('B1', 2), v: 'What bug can the second call find?'},
  {from: W('B5', 1, 'editor'), to: W('B5', 1, 'save'), v: 'unused import: OK for this short test'},
  {from: W('B7', 3, 'Strict', 0), to: at('B7', 4), v: 'Strict Mode did not create the bug: it showed it'},
  {from: at('C1', 0), to: at('C1', 2), v: 'How do we make the card pure?'},
  {from: W('C2', 2, 'index', 0), to: end('C2') - 4, v: 'index + 1 for a badge: fine · index as a key: no'},
  {from: at('D1', 0), to: at('D2', 0), v: 'Where do side effects go?'},
  {from: W('D2', 2, 'updater'), to: W('D2', 2, 'Many'), v: 'updater function: old list → new list'},
  {from: W('D6', 1, 'error'), to: at('D6', 2), v: 'console: no error ✓'},
  {from: at('D6', 2), to: end('D6') - 4, v: 'pure updater: a new array, the old one unchanged'},
];
const labelAt = (f: number) => {
  const s = PAUSES.find((x) => f >= x.from && f < x.to) ?? TYPING.find((x) => f >= x.from && f < x.to) ?? LABELS.find((x) => f >= x.from && f < x.to);
  if (!s) return null;
  return {text: s.v, opacity: Math.min(fade(f, s.from, 8), 1 - fade(f, s.to - 8, 8))};
};

const VOICE = 'lessons/E04I/voice-final.wav';
export const E04I: React.FC = () => {
  const f = useCurrentFrame();
  const lab = f >= end('T1') ? labelAt(f) : null;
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
export const E04I_TOTAL = TOTAL;
