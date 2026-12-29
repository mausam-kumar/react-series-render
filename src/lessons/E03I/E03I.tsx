/**
 * E03I · "Why React needs keys" (interview video), REAL-RECORDING version (owner decision 2026-12-28).
 * - Code: real VS Code (code-server), recorded headless by video/recorder/rec-E03I.mjs.
 * - Browser: the real page in Chrome, with the real Chrome DevTools console under it (both recorded headless).
 * - Diagrams: Mermaid (video/recorder/diagrams/E03I-*.mmd → ./diagrams.gen.ts), revealed part by part on voice words.
 * - Cards (answers, interview questions, title) are drawn here.
 * Every action and every reveal sits on a WORD of the voice: W(scene, beat, word, nth, endOf). ./words.json holds each beat's
 * words as hashes; ./wordtimes.json their real times after the voice import (else W() estimates, exactly like
 * video/recorder/cues.mjs, so the recorder and this file always agree). ./rec.json: the recorded segments, clip sizes and the
 * boxes the recorder measured in the page and the console (for the outlines).
 */
import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {Desk, FONT, K, Label, MONO, Span, TitleCard, active, fade, makeClock} from '../../codealong';
import timingJson from './timing.json';
import wordsJson from './words.json';
import wordTimesJson from './wordtimes.json';
import recJson from './rec.json';
import {SVG} from './diagrams.gen';
import {AnswerCard, QuestionCard, TitleOnlyCard} from './Diagrams';

type Timing = {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
type Box = {x: number; y: number; w: number; h: number};
type Marks = {names: (Box & {text: string})[]; amounts: Box[]; rows: Box[]; add: Box; addBtn: Box; panel: Box; where: Box; console: (Box & {text: string})[]; consoleArea: Box | null};
type Seg = {a: number; b: number; dur: number; clips: Record<string, string>};
type Rec = {segs: Record<string, Seg>; marks: Record<string, Marks>; toSplit?: number};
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
const PAUSE_AT: [string, number, string][] = [['B2', 1, 'B3'], ['C2', 1, 'C3'], ['D2', 0, 'D3'], ['D4', 4, 'D4B']];
const PAUSE_BEATS = new Set(PAUSE_AT.map(([id, b]) => `${id}:${b}`));

/** The frame where `word` (its nth time in that beat) is spoken; `endOf`: where it ends. Same as video/recorder/cues.mjs. */
const W = (id: string, b: number, word: string, nth = 0, endOf = false) => {
  const key = `${id}:${b}`;
  const ws = WORDS[key];
  if (!ws) throw new Error(`E03I: no beat ${key} in words.json`);
  const h = fnv(word);
  const idx = ws.map((w, i) => (w.split(':')[0] === h ? i : -1)).filter((i) => i >= 0)[nth];
  if (idx === undefined) throw new Error(`E03I: "${word}" #${nth} not in ${key}`);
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

// =====================================================================================================================
// Windows: the real recordings
// =====================================================================================================================
const FULL = {x: 30, y: 24, w: 1860, h: 966};
const ED = {x: 20, y: 24, w: 1110, h: 966};
const BR = {x: 1142, y: 24, w: 758, h: 966};
const BAR = 50;
const URL_H = 64;
const CH = BAR + URL_H;
const APP_H = 512;
const DT_H = 340;
const DIR = 'lessons/E03I-rec/';
const toSplit = W('T2', 1, 'browser');
const consoleOpen = W('A1', 1, 'console');
const SPLIT_SEGS = ['A', 'B1', 'B5', 'B7', 'C', 'D'];
const segAt = (f: number) => Object.entries(REC.segs).find(([n, s]) => n !== 'T1' && f >= s.a && f < s.b)?.[0];

const shadow = '0 30px 80px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.09)';
const Frame: React.FC<{r: typeof FULL; o?: number; dx?: number; children: React.ReactNode; bg?: string}> = ({r, o = 1, dx = 0, children, bg = '#1F1F1F'}) =>
  o <= 0 ? null : (
    <div style={{position: 'absolute', left: r.x + dx, top: r.y, width: r.w, height: r.h, borderRadius: 12, overflow: 'hidden', boxShadow: shadow, background: bg, opacity: o}}>{children}</div>
  );
const Clip: React.FC<{seg: string; kind: string; w: number; h: number}> = ({seg, kind, w, h}) => {
  const s = REC.segs[seg];
  if (!s?.clips?.[kind]) return <div style={{width: w, height: h, background: kind === 'app' ? '#FFFFFF' : '#1E1E1E'}} />;
  return (
    <Sequence from={s.a} durationInFrames={s.dur} layout="none">
      <OffthreadVideo src={staticFile(DIR + s.clips[kind])} style={{width: w, height: h, display: 'block'}} muted />
    </Sequence>
  );
};

/** Chrome-like tab strip and address bar (headless Chrome has none). */
const BrowserChrome: React.FC<{press: number}> = ({press}) => (
  <>
    <div style={{position: 'absolute', left: 0, top: 0, width: BR.w, height: BAR, background: '#1F1F1F', display: 'flex', alignItems: 'flex-end', paddingLeft: 86}}>
      {[0, 1, 2].map((i) => <div key={i} style={{position: 'absolute', left: 20 + i * 22, top: 18, width: 12, height: 12, borderRadius: 6, background: ['#FF5F57', '#FEBC2E', '#28C840'][i]}} />)}
      <div style={{height: 40, width: 260, background: '#35363A', borderRadius: '10px 10px 0 0', display: 'flex', alignItems: 'center', padding: '0 16px', fontFamily: FONT, fontSize: 19, color: '#E8EAED', gap: 10}}>
        <div style={{width: 15, height: 15, borderRadius: 4, background: 'linear-gradient(135deg,#61DAFB,#4F8CFF)'}} /> shopping-list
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
const RELOADS = [W('A1', 1, 'reload'), W('A3', 2, 'reload'), W('B5', 1, 'reload'), W('C1', 2, 'Reload'), W('C5', 3, 'reload')];

// ---------------------------------------------------------------- outlines on the page and in the console
type OL = {from: number; to: number; mark: string; pick: (m: Marks) => Box | null | undefined; where: 'app' | 'console'; pad?: number};
const last = <T,>(a: T[] | undefined) => (a && a.length ? a[a.length - 1] : undefined);
const OUTLINES: OL[] = [
  {from: W('A1', 2, 'top'), to: at('A1', 3), mark: 'A1', pick: (m) => m.console[0], where: 'console', pad: 2},
  {from: W('A1', 3, 'red'), to: end('A1') - 4, mark: 'A1', pick: (m) => m.console[1], where: 'console', pad: 2},
  {from: W('A3', 2, 'old'), to: W('A3', 2, 'reload'), mark: 'A3', pick: (m) => last(m.console), where: 'console', pad: 2},
  {from: at('A3', 3), to: at('A3', 4), mark: 'A3b', pick: (m) => m.consoleArea, where: 'console', pad: -4},
  {from: W('B3', 1, 'Rice'), to: W('B3', 1, 'Apples'), mark: 'B3', pick: (m) => m.amounts[1], where: 'app'},
  {from: W('B3', 1, 'Apples'), to: W('B3', 1, 'Add'), mark: 'B3', pick: (m) => m.amounts[2], where: 'app'},
  {from: W('B3', 1, 'Add'), to: at('B3', 2), mark: 'B3', pick: (m) => m.add, where: 'app'},
  {from: W('B3', 2, 'second'), to: at('B3', 3), mark: 'B3', pick: (m) => m.rows[1], where: 'app', pad: 2},
  {from: W('B3', 3, 'console'), to: end('B3') - 4, mark: 'B3', pick: (m) => m.consoleArea, where: 'console', pad: -4},
  {from: W('B5', 3, 'Two'), to: W('B5', 3, 'Milk'), mark: 'B5', pick: (m) => m.amounts[2], where: 'app'},
  {from: W('B5', 3, 'Milk'), to: end('B5') - 4, mark: 'B5', pick: (m) => m.amounts[0], where: 'app'},
  {from: W('C3', 1, 'Apples'), to: at('C3', 2), mark: 'C3', pick: (m) => m.amounts[1], where: 'app'},
  {from: W('C4', 2, 'console'), to: end('C4') - 4, mark: 'C4', pick: (m) => last(m.console), where: 'console', pad: 2},
  {from: W('C5', 3, 'console'), to: end('C5') - 4, mark: 'C5', pick: (m) => m.consoleArea, where: 'console', pad: -4},
  {from: W('D1', 1, 'panel'), to: W('D1', 2, 'own'), mark: 'D1', pick: (m) => m.panel, where: 'app'},
  {from: W('D3', 1, 'still'), to: at('D3', 2), mark: 'D3', pick: (m) => m.where, where: 'app'},
  {from: W('D4', 0, 'empty'), to: at('D4', 1), mark: 'D4a', pick: (m) => m.where, where: 'app'},
  {from: at('D4', 3), to: at('D4', 4), mark: 'D4b', pick: (m) => m.where, where: 'app'},
  {from: W('D4B', 0, 'empty'), to: end('D4B') - 4, mark: 'D4c', pick: (m) => m.where, where: 'app'},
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
      return (
        <div key={i} style={{position: 'absolute', left: b.x - pad, top: top + b.y - pad, width: b.w + pad * 2, height: b.h + pad * 2, border: `4px solid ${K.focusBar}`, borderRadius: 10,
          opacity: op, boxShadow: '0 0 0 4px rgba(79,140,255,0.18)', boxSizing: 'border-box'}} />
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
const reloadPointer = (f: number) => {
  const t = RELOADS.find((r) => f >= r - 30 && f < r + 36);
  if (t === undefined) return {el: null, press: 0};
  const p = fade(f, t - 26, 24);
  const x = BR.x + 380 + (RELOAD.x - BR.x - 380) * p;
  const y = BR.y + 330 + (RELOAD.y - BR.y - 330) * p;
  return {el: <Arrow x={x} y={y} o={win(f, t - 30, t + 36, 8)} ring={(f - t) / 14} />, press: win(f, t - 2, t + 10, 3)};
};

const Screens: React.FC = () => {
  const f = useCurrentFrame();
  const t1 = REC.segs.T1;
  const split = ramp(f, toSplit, 18);
  const fullO = t1 && f < t1.b ? 1 - split : 0;
  const seg = segAt(f);
  const dtOpen = ramp(f, consoleOpen - 4, 14);
  const dtTop = CH + APP_H + DT_H * (1 - dtOpen);
  const rp = reloadPointer(f);
  const blank = RELOADS.some((r) => f >= r + 4 && f < r + 9);
  return (
    <>
      {t1 && f < t1.b ? (
        <Frame r={FULL} o={fullO}>
          <Clip seg="T1" kind="editor" w={FULL.w} h={FULL.h} />
        </Frame>
      ) : null}
      {f >= toSplit && seg ? (
        <>
          <Frame r={ED} o={split}>
            {SPLIT_SEGS.map((n) => (n === seg ? <Clip key={n} seg={n} kind="editor" w={ED.w} h={ED.h} /> : null))}
          </Frame>
          <Frame r={BR} o={split} dx={(1 - split) * 120} bg="#FFFFFF">
            <div style={{position: 'absolute', left: 0, top: CH, width: BR.w, height: APP_H, opacity: blank ? 0 : 1}}>
              {SPLIT_SEGS.map((n) => (n === seg ? <Clip key={n} seg={n} kind="app" w={BR.w} h={APP_H} /> : null))}
            </div>
            {dtOpen > 0 ? (
              <div style={{position: 'absolute', left: 0, top: dtTop, width: BR.w, height: DT_H, borderTop: '1px solid #3C3C3C', background: '#282828'}}>
                {SPLIT_SEGS.map((n) => (n === seg ? <Clip key={n} seg={n} kind="devtools" w={BR.w} h={DT_H} /> : null))}
              </div>
            ) : null}
            <BrowserChrome press={rp.press} />
            <Outlines f={f} dtTop={dtTop} />
          </Frame>
        </>
      ) : null}
      {rp.el}
    </>
  );
};

// =====================================================================================================================
// Small cards over the editor (A2 siblings + name tags, B7 index rule, C3B random keys, C5 the two rules)
// =====================================================================================================================
const T = '#E6E9EF';
const GREEN = '#34D399';
const RED = '#F87171';
const AMBER = '#F59E0B';
const Panel: React.FC<{from: number; to: number; children: React.ReactNode; top?: number}> = ({from, to, children, top = 780}) => {
  const f = useCurrentFrame();
  if (f < from - 2 || f >= to) return null;
  const o = Math.min(fade(f, from, 10), 1 - fade(f, to - 10, 10));
  return (
    <div style={{position: 'absolute', left: 50, top, width: 1050, padding: '22px 30px', borderRadius: 20, background: '#141925', border: `2px solid ${K.focusBar}`,
      boxShadow: '0 24px 60px rgba(0,0,0,0.5)', opacity: o, fontFamily: FONT, boxSizing: 'border-box'}}>{children}</div>
  );
};

/** A Mermaid SVG with frame-driven CSS (reveals, highlights). */
const Mermaid: React.FC<{name: string; css: string; w: number; h: number}> = ({name, css, w, h}) => (
  <div style={{width: w, height: h}}>
    <style>{css}</style>
    <div style={{width: w, height: h}} dangerouslySetInnerHTML={{__html: SVG[name].replace('<svg ', '<svg preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%" ')}} />
  </div>
);
const show = (dg: string, node: string, o: number, extra = '') => `#d-${dg} [id^="d-${dg}-flowchart-${node}-"]{opacity:${o};${extra}}`;
const hot = (dg: string, node: string, o: number, color = '#FF6FA8') =>
  o > 0 ? `#d-${dg} [id^="d-${dg}-flowchart-${node}-"] rect, #d-${dg} [id^="d-${dg}-flowchart-${node}-"] path{stroke:${color} !important;stroke-width:${2 + 3 * o}px !important;}` : '';
const cluster = (dg: string, name: string, o: number) => `#d-${dg}-${name}{opacity:${o}}`;
const edge = (dg: string, e: string, p: number, color?: string, width = 0) =>
  `#d-${dg}-${e}{stroke-dasharray:900;stroke-dashoffset:${900 * (1 - p)};opacity:${p > 0 ? 1 : 0};${color ? `stroke:${color} !important;stroke-width:${2 + width}px !important;` : ''}}`;
const elabel = (dg: string, e: string, o: number) => `#d-${dg} .edgeLabels .label[data-id="${e}"]{opacity:${o}}`;
const span = (dg: string, cls: string, o: number, color: string) => `#d-${dg} span.${cls}{opacity:${o};color:${color};font-weight:700}`;

const Cards: React.FC = () => {
  const f = useCurrentFrame();
  const tags = ramp(f, W('A2', 2, 'name'), 12);
  const a2css = [
    show('A2', 'P', ramp(f, at('A2', 1), 12)),
    ...['R', 'A', 'B'].map((n) => show('A2', n, ramp(f, W('A2', 1, 'siblings', 1), 12))),
    ...['kr', 'ka', 'kb'].map((n) => show('A2', n, tags)),
    `#d-A2 .edgePaths path{opacity:${ramp(f, W('A2', 1, 'siblings', 1), 12)}}`,
    `#d-A2 .edgePaths path[id*="_k"]{opacity:${tags}}`,
  ];
  // A2B: the picture follows the voice. "which old row is this?" visits each row; without a name tag the tags fade and
  // the rows are matched by place ("Rice can be first now..."); with a name tag the tags come back, green.
  const dim = 1 - 0.75 * win(f, W('A2B', 1, 'Without'), W('A2B', 1, 'With'), 10);
  a2css.push(...['kr', 'ka', 'kb'].map((n) => show('A2', n, tags * dim)), `#d-A2 .edgePaths path[id*="_k"]{opacity:${tags * dim}}`);
  const w0 = W('A2B', 0, 'which');
  ['R', 'A', 'B'].forEach((n, i) => a2css.push(hot('A2', n, win(f, w0 + i * 16, w0 + i * 16 + 34, 6), '#4F8CFF')));
  a2css.push(hot('A2', 'R', win(f, W('A2B', 1, 'Rice'), W('A2B', 1, 'So'), 8), AMBER));
  const good = win(f, W('A2B', 1, 'With'), end('A2B'), 10);
  ['kr', 'ka', 'kb'].forEach((n) => a2css.push(hot('A2', n, good, GREEN)));
  const a2style = a2css.join('\n');
  return (
    <>
      <Panel from={at('A2', 1)} to={end('A2B')} top={520}>
        <Mermaid name="A2" css={a2style} w={990} h={260} />
        <div style={{fontSize: 28, color: T, marginTop: 10, opacity: fade(f, W('A2', 1, 'siblings', 1), 10)}}>side by side, inside the same parent = <b>siblings</b></div>
        <div style={{fontSize: 28, color: RED, marginTop: 8, opacity: fade(f, W('A2B', 1, 'Without'), 10)}}>no key → React matches the rows by their place</div>
        <div style={{fontSize: 28, color: GREEN, marginTop: 6, opacity: fade(f, W('A2B', 1, 'With'), 10)}}>a key → React matches each row to the right item</div>
      </Panel>
      <Panel from={at('B7', 1)} to={end('B7')}>
        <div style={{fontSize: 32, color: T}}>index key: OK only if the list never changes order</div>
        <div style={{fontSize: 30, color: RED, marginTop: 12}}>❌  add at the top or in the middle · delete · sort</div>
        <div style={{fontSize: 30, color: GREEN, marginTop: 8, opacity: fade(f, at('B7', 2), 10)}}>✅  a fixed list of menu links in your code</div>
      </Panel>
      <Panel from={at('C3B', 0)} to={at('C3B', 2)}>
        <div style={{fontFamily: MONO, fontSize: 28, color: K.dim}}>old keys: 0.12 · 0.87 · 0.45</div>
        <div style={{fontFamily: MONO, fontSize: 28, color: T, marginTop: 8}}>new keys: 0.33 · 0.91 · 0.06</div>
        <div style={{fontSize: 30, color: AMBER, marginTop: 12, opacity: fade(f, W('C3B', 0, "That's"), 10)}}>no match → every row is new → empty state</div>
        <div style={{fontSize: 30, color: RED, marginTop: 8, opacity: fade(f, at('C3B', 1), 10)}}>and slow: every row is made again on every render</div>
      </Panel>
      <Panel from={at('C5', 0)} to={at('C5', 3)}>
        <div style={{fontSize: 32, color: T}}>A good key:</div>
        <div style={{fontSize: 30, color: T, marginTop: 12, opacity: fade(f, at('C5', 1), 10)}}>1 · unique among its siblings <span style={{color: RED}}>(❌ item.name)</span></div>
        <div style={{fontSize: 30, color: T, marginTop: 8, opacity: fade(f, at('C5', 2), 10)}}>2 · the same key on every render <span style={{color: RED}}>(❌ Math.random())</span></div>
      </Panel>
    </>
  );
};

// =====================================================================================================================
// Full-screen parts: Mermaid diagrams and cards (one per scene); a run of them shares one solid background
// =====================================================================================================================
type Part = (f: number, o: number) => React.ReactNode;
const DiagramCard: React.FC<{o: number; title: React.ReactNode; name: string; css: string; caption?: React.ReactNode; capO?: number}> = ({o, title, name, css, caption, capO = 0}) => (
  <AbsoluteFill style={{opacity: o}}>
    <div style={{position: 'absolute', left: 30, top: 24, width: 1860, height: 966, borderRadius: 14, background: 'radial-gradient(1200px 700px at 50% 40%, #12203A 0%, #0A1222 70%)', boxShadow: shadow}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 64, textAlign: 'center', fontFamily: FONT, fontWeight: 700, fontSize: 46, color: '#EAF2FF'}}>{title}</div>
    <div style={{position: 'absolute', left: 180, top: 150, width: 1560, height: 700}}>
      <Mermaid name={name} css={css} w={1560} h={700} />
    </div>
    {caption ? <div style={{position: 'absolute', left: 0, right: 0, top: 880, textAlign: 'center', opacity: capO, fontFamily: FONT, fontSize: 36, color: '#B9D3FF'}}>{caption}</div> : null}
  </AbsoluteFill>
);
const grad = (s: string) => <span style={{background: 'linear-gradient(90deg,#4F8CFF,#5EC8FF)', WebkitBackgroundClip: 'text', color: 'transparent'}}>{s}</span>;
const PINK = '#FF6FA8';

const B4: Part = (f, o) => {
  const css = [
    cluster('B4', 'BEFORE', ramp(f, at('B4', 0) + 10, 14)),
    cluster('B4', 'AFTER', ramp(f, at('B4', 2), 14)),
    show('B4', 'b0', ramp(f, at('B4', 1), 12)), show('B4', 'b1', ramp(f, W('B4', 1, 'Apples'), 12)), show('B4', 'b2', ramp(f, at('B4', 1), 12)),
    hot('B4', 'b1', ramp(f, W('B4', 1, 'two'), 12)),
    show('B4', 'a0', ramp(f, W('B4', 2, 'Milk'), 12)),
    ...['a1', 'a2', 'a3'].map((n) => show('B4', n, ramp(f, W('B4', 2, 'Every'), 12))),
    edge('B4', 'L_b0_a0_0', ramp(f, W('B4', 3, 'key'), 18)), edge('B4', 'L_b2_a2_0', ramp(f, W('B4', 3, 'key'), 18)),
    edge('B4', 'L_b1_a1_0', ramp(f, W('B4', 3, 'key'), 18), PINK, 3 * ramp(f, W('B4', 3, 'key', 1), 12)),
    elabel('B4', 'L_b1_a1_0', ramp(f, W('B4', 3, 'Apples'), 12)),
    hot('B4', 'a1', ramp(f, W('B4', 3, 'Rice'), 12)),
    `#d-B4 marker path{fill:${PINK} !important;stroke:${PINK} !important}`,
    `#d-B4 .edgeLabels p{color:#FFE3EE !important}`,
  ].join('\n');
  return <DiagramCard o={o} title={<>Index as key: {grad('what React matches')}</>} name="B4" css={css}
    caption={<>index keys follow the <b style={{color: PINK}}>position</b>, not the item</>} capO={ramp(f, at('B4', 4), 12)} />;
};
const B6: Part = (f, o) => {
  const css = [
    cluster('B6', 'BEFORE', ramp(f, at('B6', 0) + 10, 14)),
    ...['br', 'ba', 'bb'].map((n) => show('B6', n, ramp(f, at('B6', 1), 12))),
    hot('B6', 'ba', ramp(f, W('B6', 1, 'two'), 12), AMBER),
    cluster('B6', 'AFTER', ramp(f, at('B6', 2), 14)),
    show('B6', 'an', ramp(f, W('B6', 2, 'Milk'), 12)),
    ...['ar', 'aa', 'ab'].map((n) => show('B6', n, ramp(f, W('B6', 2, 'other'), 12))),
    edge('B6', 'L_ba_aa_0', ramp(f, W('B6', 2, 'Apples'), 18), GREEN, 2),
    edge('B6', 'L_br_ar_0', ramp(f, W('B6', 2, 'Rice'), 18)),
    edge('B6', 'L_bb_ab_0', ramp(f, W('B6', 2, 'Bread'), 18)),
    elabel('B6', 'L_ba_aa_0', ramp(f, W('B6', 2, 'Apples', 1), 12)),
    hot('B6', 'aa', ramp(f, W('B6', 2, 'Apples', 1), 12), AMBER),
    hot('B6', 'an', ramp(f, W('B6', 2, 'Milk', 1), 12), GREEN),
    `#d-B6 marker path{fill:${GREEN} !important;stroke:${GREEN} !important}`,
  ].join('\n');
  return <DiagramCard o={o} title={<>id as key: {grad('the state follows the item')}</>} name="B6" css={css}
    caption={<>id keys follow the <b style={{color: GREEN}}>item</b></>} capO={ramp(f, at('B6', 3), 12)} />;
};
const D5: Part = (f, o) => {
  const css = [
    cluster('D5', 'NOKEY', ramp(f, at('D5', 1), 14)),
    show('D5', 'p1', ramp(f, at('D5', 1), 12)),
    span('D5', 'chg', ramp(f, W('D5', 1, 'changes'), 12), '#FFFFFF'),
    span('D5', 'kept', ramp(f, W('D5', 1, 'keeps'), 12), AMBER),
    hot('D5', 'p1', ramp(f, W('D5', 1, 'keeps'), 12), AMBER),
    cluster('D5', 'WITHKEY', ramp(f, at('D5', 2), 14)),
    show('D5', 'old', ramp(f, at('D5', 2), 12) * (1 - 0.55 * ramp(f, W('D5', 2, 'deletes'), 14))),
    span('D5', 'removed', ramp(f, W('D5', 2, 'deletes'), 12), RED),
    show('D5', 'new', ramp(f, W('D5', 2, 'makes'), 12)),
    span('D5', 'fresh', ramp(f, W('D5', 2, 'makes'), 12), GREEN),
    hot('D5', 'new', ramp(f, W('D5', 2, 'empty'), 12), GREEN),
    edge('D5', 'L_old_new_0', ramp(f, W('D5', 2, 'changes'), 18)),
    elabel('D5', 'L_old_new_0', ramp(f, W('D5', 2, 'changes'), 12)),
  ].join('\n');
  return <DiagramCard o={o} title={<>A key on a component: {grad('reset its state')}</>} name="D5" css={css}
    caption={<>a new key = a new component, with <b style={{color: GREEN}}>fresh state</b></>} capO={ramp(f, at('D5', 3), 12)} />;
};
const Z1: Part = (f, o) => {
  const css = [
    show('Z1', 'K', ramp(f, at('Z1', 1), 12)),
    show('Z1', 'I', ramp(f, at('Z1', 2), 12)), edge('Z1', 'L_K_I_0', ramp(f, at('Z1', 2), 18)),
    show('Z1', 'R', ramp(f, W('Z1', 2, 'random'), 12)), edge('Z1', 'L_K_R_0', ramp(f, W('Z1', 2, 'random'), 18)),
    show('Z1', 'D', ramp(f, W('Z1', 2, 'best'), 12)), edge('Z1', 'L_K_D_0', ramp(f, W('Z1', 2, 'best'), 18)),
    show('Z1', 'N', ramp(f, at('Z1', 3), 12)), edge('Z1', 'L_K_N_0', ramp(f, at('Z1', 3), 18)),
  ].join('\n');
  return <DiagramCard o={o} title="Keys in one picture" name="Z1" css={css} />;
};

const ans = (id: string, b: number, words: [string, number?][], txt: string[]): [number, string][] => words.map(([w, n], i) => [W(id, b, w, n ?? 0), txt[i]]);
const Q = (n: number, question: string, answer: string, notes: [number, string][]): Part => (f, o) => (
  <QuestionCard f={f} opacity={o} n={n} of={8} question={question} qAt={at(`Q${n}`, 0)} answer={answer} aAt={at(`Q${n}`, 1)} notes={notes} />
);
const PARTS: Record<string, Part> = {
  A4: (f, o) => <AnswerCard f={f} opacity={o} question="Why does React need keys?" qAt={W('A4', 1, 'Why')}
    lines={ans('A4', 2, [['When'], ['tells'], ['way'], ['Without']], [
      'When a list changes, React renders it again and compares the new items with the old items.',
      'The key tells React which old item each new item belongs to.',
      'That way, React can keep the right state for each item.',
      'Without a key: a warning, and React matches the items by their position.'])} />,
  B4,
  B6,
  B8: (f, o) => <AnswerCard f={f} opacity={o} question="Why should we not use the index as a key?" qAt={at('B8', 1)}
    lines={ans('B8', 2, [['belongs'], ['add'], ['So'], ['shows'], ["That's"], ['safe']], [
      'The index belongs to a position, not to an item.',
      'Add an item at the top: the items move, but the keys stay with the positions.',
      'React matches the wrong items, and the state stays on the wrong row.',
      'React shows no warning for this bug.',
      'So I use a stable id from my data.',
      'The index is only safe when you never add, delete or move items.'])} />,
  C6: (f, o) => <AnswerCard f={f} opacity={o} question="What makes a good key?" qAt={at('C6', 0)}
    lines={ans('C6', 1, [['good'], ['best'], ['If'], ["don't"]], [
      'Unique among its siblings, and the same on every render.',
      'The best key: an id from my data.',
      'New item in the browser? Create its id once, when the item is made.',
      'Not Math.random() in render: new keys every render → rows made again, state lost.'])} />,
  D5,
  D6: (f, o) => <AnswerCard f={f} opacity={o} question="How do you reset a component's state?" qAt={at('D6', 1)}
    lines={ans('D6', 2, [['keeps'], ['If'], ['When'], ['useful']], [
      'React keeps the state while the same component stays at the same position.',
      'For fresh state, I give the component a key, like the id of the selected item.',
      'Key changes → React starts a new component, and the old state is gone.',
      'Useful when a text box should start empty for each item.'])} />,
  Q0: (f, o) => <TitleOnlyCard f={f} opacity={o} title="Interview questions" sub="Answer each one in your mind first" subAt={at('Q0', 1)} />,
  Q1: Q(1, 'What happens if you forget the key?', 'A console warning, and React uses the index.',
    [[W('Q1', 1, 'same'), 'Same bugs as an index key: the state can stay on the wrong item.']]),
  Q2: Q(2, 'When is it okay to use the index as a key?', 'Only when you never add, delete or move items in the list.',
    [[W('Q2', 1, 'fixed'), 'A fixed list in your code is a good example.'], [W('Q2', 1, 'every'), 'In every other case: a stable id.']]),
  Q3: Q(3, 'Can I use Math.random() or crypto.randomUUID() as a key?', 'Not in render.',
    [[W('Q3', 1, 'If'), 'A new key every render → rows made again, state lost.'], [W('Q3', 1, 'But'), 'Create the id once, when the item is created.']]),
  Q4: Q(4, 'Must a key be unique in the whole app?', 'No: only among siblings (inside one list).',
    [[W('Q4', 1, 'Two'), 'Two different lists can use the same keys.']]),
  Q5: Q(5, 'Can a component read its own key?', 'No: key is not passed as a prop.',
    [[W('Q5', 1, 'Then'), 'Pass the id as its own prop: id={item.id}']]),
  Q6: Q(6, 'In a map, I return two elements in a short fragment. Where do I put the key?', '<Fragment key={item.id}>',
    [[at('Q6', 1), 'A fragment groups elements and adds no element to the page.'], [W('Q6', 1, 'cannot'), 'The short form <> … </> cannot take a key.'],
      [W('Q6', 1, 'import'), "import { Fragment } from 'react'"]]),
  Q7: Q(7, 'Why did my text box keep the old text when the data changed?', 'Same position + same component = state kept.',
    [[W('Q7', 1, 'If'), 'To start fresh: add key={item.id} to the component.']]),
  Q8: Q(8, 'Does a key make the list faster?', 'Not by itself.',
    [[W('Q8', 1, 'But'), 'Stable keys: React keeps and moves rows, and creates only new ones.'], [W('Q8', 1, 'random'), 'Random keys: React creates every row again (slow).']]),
  Z1,
};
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
  let a = i;
  while (isPart(ORDER[a - 1]) && isPart(ORDER[a])) a--;
  let z = i;
  while (isPart(ORDER[z + 1]) && isPart(ORDER[z])) z++;
  if (!isPart(id)) return null;
  const runFrom = clock.scene(ORDER[a]).from;
  const runEnd = end(ORDER[z]);
  const lastRun = z === ORDER.length - 1; // the video ends on the summary: no fade back
  const bg = Math.min(fade(f, runFrom, 12), lastRun ? 1 : 1 - fade(f, runEnd - 14, 14));
  const s = clock.scene(id);
  const o = Math.min(fade(f, s.from, 12), lastRun && id === ORDER[z] ? 1 : 1 - fade(f, s.from + s.dur - 10, 10));
  return (
    <>
      <AbsoluteFill style={{background: K.desk, opacity: bg}} />
      {PARTS[id](f, Math.min(o, bg))}
    </>
  );
};

const Opening: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= end('S1')) return null;
  return (
    <TitleCard
      episode="React interview questions"
      title="Why React needs keys"
      // only what S1 says (it does not mention the interview questions; the Q part opens with its own "Interview questions" card)
      points={['What a key does', 'Why not use the index as a key', 'What makes a good key', 'How a key resets a component']}
      at={[at('S1', 0), W('S1', 0, 'Why'), W('S1', 1, 'Why'), W('S1', 2, 'good'), W('S1', 2, 'reset')]}
      out={end('S1') - 12}
    />
  );
};

// =====================================================================================================================
// Labels (one at a time): the topic of each part, the code link, the keys; the pause prompt
// =====================================================================================================================
const LABELS: Span<string>[] = [
  {from: W('T1', 1, 'link'), to: at('T1', 2), v: 'Starter code: link in the description'},
  {from: at('A1', 0), to: consoleOpen - 20, v: 'Why does React need keys?'},
  {from: consoleOpen - 20, to: W('A1', 1, 'reload'), v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: W('A1', 1, 'reload'), to: W('A1', 1, 'reload') + 50, v: '⌘ R   /   Ctrl + R'},
  {from: at('B1', 0), to: at('B1', 1), v: 'Why not use the index as a key?'},
  {from: at('C1', 0), to: at('C1', 1), v: 'What makes a good key?'},
  {from: at('D1', 0), to: at('D1', 1), v: 'How do you reset state with a key?'},
];
const PAUSE_LABEL = '⏸  Pause and think';
const PAUSES: Span<string>[] = PAUSE_AT.map(([id, beat, next]) => ({from: W(id, beat, 'Pause'), to: at(next, 0), v: PAUSE_LABEL}));
const labelAt = (f: number) => {
  const s = PAUSES.find((x) => f >= x.from && f < x.to) ?? LABELS.find((x) => f >= x.from && f < x.to);
  if (!s) return null;
  return {text: s.v, opacity: Math.min(fade(f, s.from, 8), 1 - fade(f, s.to - 8, 8))};
};
void active;

const VOICE = 'lessons/E03I/voice.wav';
export const E03I: React.FC = () => {
  const f = useCurrentFrame();
  const lab = labelAt(f);
  return (
    <Desk>
      {!timing.provisional && <Audio src={staticFile(VOICE)} />}
      <Screens />
      <Cards />
      <Parts />
      <Opening />
      {lab ? <Label text={lab.text} opacity={lab.opacity} /> : null}
    </Desk>
  );
};
export const E03I_TOTAL = TOTAL;
