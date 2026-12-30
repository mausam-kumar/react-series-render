/**
 * E03I · "Why React needs keys" (interview video), LIVE-CODING version (owner 2026-12-29).
 * - Code: typed live in real VS Code (code-server) and run in real Chrome + Chrome DevTools, recorded headless by
 *   video/recorder/rec-E03I.mjs in step with the voice (sharp: one real device scale for every surface).
 * - Sync: the final audio is the voice + short silent gaps where the screen needs more time (rec-E03I.mjs plans them,
 *   lessons/E03I/apply_gaps.py applies them). This file reads the FINAL timing: ./timing-final.json, ./wordtimes-final.json.
 * - Diagrams: Mermaid (video/recorder/diagrams/E03I-*.mmd → ./diagrams.gen.ts), revealed part by part on voice words.
 * Every reveal sits on a WORD of the voice: W(scene, beat, word, nth, endOf). ./words.json holds each beat's words as hashes.
 * ./rec.json: the recorded segments (video frames), clips, the boxes measured in the page and console, the reloads and labels.
 */
import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {Desk, FONT, K, Label, MONO, fade, makeClock} from '../../codealong';
import timingJson from './timing-final.json';
import wordsJson from './words.json';
import wordTimesJson from './wordtimes-final.json';
import recJson from './rec.json';
import {SVG} from './diagrams.gen';
import {AnswerCard, TitleOnlyCard} from './Diagrams';

type Timing = {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
type Box = {x: number; y: number; w: number; h: number};
type Marks = {names: (Box & {text: string})[]; amounts: Box[]; rows: Box[]; add: Box; addBtn: Box; panel: Box; where: Box; console: (Box & {text: string})[]};
type Seg = {a: number; b: number; dur: number; clips: Record<string, string>};
type Rec = {segs: Record<string, Seg>; marks: Record<string, Marks>; labels: {from: number; to: number; text: string}[]; reloads: number[]; devtoolsOpen: number};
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
const PAUSE_AT: [string, number, string][] = [['A5', 1, 'A6'], ['C2', 1, 'C3'], ['D3', 1, 'D4'], ['D5', 4, 'D6']];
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
const T = '#E6E9EF';
const GREEN = '#34D399';
const RED = '#F87171';
const AMBER = '#F59E0B';
const BLUE = K.focusBar;
const PINK = '#FF6FA8';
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
const APP_H = 512;
const DT_H = 340;
const DIR = 'lessons/E03I-rec/';
const SEG_NAMES = Object.keys(REC.segs);
const segAt = (f: number) => SEG_NAMES.find((n) => f >= REC.segs[n].a && f < REC.segs[n].b);
const SPLIT_FROM = at('L1', 0);
const DT_OPEN = REC.devtoolsOpen;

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
const RELOADS = REC.reloads;

// ---------------------------------------------------------------- outlines on the page and in the console; the dimmed tip
type OL = {from: number; to: number; mark: string; pick: (m: Marks) => Box | null | undefined; where: 'app' | 'console'; pad?: number; color?: string};
const last = <T,>(a: T[] | undefined) => (a && a.length ? a[a.length - 1] : undefined);
const warnRow = (m: Marks, re: RegExp) => m.console.find((c) => re.test(c.text));
const OUTLINES: OL[] = [
  {from: W('A1', 0, 'red'), to: end('A1') - 4, mark: 'A1', pick: (m) => warnRow(m, /unique "?key"?|key" prop/i), where: 'console', pad: 2, color: RED},
  {from: W('A6', 1, 'Rice'), to: W('A6', 1, 'Apples'), mark: 'A6', pick: (m) => m.amounts[1], where: 'app', color: AMBER},
  {from: W('A6', 1, 'Apples'), to: at('A6', 2), mark: 'A6', pick: (m) => m.amounts[2], where: 'app'},
  ...[0, 1, 2, 3].map((i): OL => ({from: W('A6B', 0, 'item') + i * 5, to: W('A6B', 1, 'teacher') - 4, mark: 'A6', pick: (m) => m.rows[i], where: 'app', pad: 1})),
  {from: W('B1', 4, 'Rice'), to: end('B1') - 4, mark: 'B1b', pick: (m) => m.amounts[1], where: 'app', color: AMBER},
  {from: at('B3', 3), to: end('B3') - 4, mark: 'B3', pick: (m) => m.amounts[2], where: 'app', color: GREEN},
  {from: W('C3', 0, 'M'), to: W('C3', 1, 'Apples'), mark: 'C3', pick: (m) => m.add, where: 'app'},
  {from: W('C3', 1, 'Apples'), to: at('C3', 2), mark: 'C3', pick: (m) => m.amounts[1], where: 'app', color: AMBER},
  {from: W('C4', 1, 'M'), to: W('C4', 1, 'delete'), mark: 'C4a', pick: (m) => m.add, where: 'app'},
  {from: W('C4', 3, 'warning'), to: end('C4') - 4, mark: 'C4b', pick: (m) => warnRow(m, /two children with the same key/i) ?? last(m.console), where: 'console', pad: 2, color: RED},
  {from: W('D4', 1, 'still'), to: end('D4') - 4, mark: 'D4', pick: (m) => m.where, where: 'app', color: AMBER},
  {from: W('D5', 1, 'empty'), to: at('D5', 2), mark: 'D5a', pick: (m) => m.where, where: 'app', color: GREEN},
  {from: W('D5', 3, 'empty'), to: end('D5') - 4, mark: 'D5b', pick: (m) => m.where, where: 'app', color: GREEN},
  {from: W('D6', 0, 'empty'), to: end('D6') - 4, mark: 'D6', pick: (m) => m.where, where: 'app', color: GREEN},
];
// the React DevTools tip line: dimmed while the console is about the key warning
const DIMS: {from: number; to: number; mark: string}[] = [{from: DT_OPEN, to: end('A1'), mark: 'A1'}, {from: RELOADS[0] ?? 0, to: end('A6'), mark: 'A4'}, {from: RELOADS[1] ?? 0, to: end('B1'), mark: 'B1a'},
  {from: RELOADS[RELOADS.length - 1] ?? 0, to: end('C5'), mark: 'C5'}];
const Outlines: React.FC<{f: number; dtTop: number}> = ({f, dtTop}) => (
  <>
    {DIMS.map((d, i) => {
      if (f < d.from + 6 || f >= d.to) return null;
      const r = REC.marks[d.mark]?.console.find((c) => /React DevTools/i.test(c.text));
      if (!r) return null;
      return <div key={`d${i}`} style={{position: 'absolute', left: r.x, top: dtTop + r.y, width: r.w, height: r.h, background: 'rgba(40,40,40,0.62)'}} />;
    })}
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
const reloadPointer = (f: number) => {
  const t = RELOADS.find((r) => f >= r - 30 && f < r + 36);
  if (t === undefined) return {el: null, press: 0};
  const p = fade(f, t - 26, 24);
  const x = BR.x + 380 + (RELOAD.x - BR.x - 380) * p;
  const y = BR.y + 330 + (RELOAD.y - BR.y - 330) * p;
  return {el: <Arrow x={x} y={y} o={win(f, t - 30, t + 36, 8)} ring={(f - t) / 14} />, press: win(f, t - 2, t + 10, 3)};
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
const cluster = (dg: string, name: string, o: number) => `#d-${dg}-${name}{opacity:${o}}`;
const edge = (dg: string, e: string, p: number, color?: string, width = 0) =>
  `#d-${dg}-${e}{stroke-dasharray:900;stroke-dashoffset:${900 * (1 - p)};opacity:${p > 0 ? 1 : 0};${color ? `stroke:${color} !important;stroke-width:${2 + width}px !important;` : ''}}`;
const elabel = (dg: string, e: string, o: number) => `#d-${dg} .edgeLabels .label[data-id="${e}"]{opacity:${o}}`;
const span = (dg: string, cls: string, o: number, color: string) => `#d-${dg} span.${cls}{opacity:${o};color:${color};font-weight:700}`;

// ---------------------------------------------------------------- side panels over the browser column
const SidePanel: React.FC<{o: number; children: React.ReactNode; top?: number; h?: number}> = ({o, children, top = 0, h = BR.h}) =>
  o <= 0 ? null : (
    <div style={{position: 'absolute', left: 0, top, width: BR.w, height: h, background: 'radial-gradient(900px 700px at 50% 30%, #13213B 0%, #0B1222 75%)', opacity: o, fontFamily: FONT,
      boxSizing: 'border-box', padding: '34px 40px', color: T}}>{children}</div>
  );
const Chip: React.FC<{o: number; color?: string; children: React.ReactNode; size?: number}> = ({o, color = BLUE, children, size = 30}) => (
  <div style={{display: 'inline-block', fontFamily: FONT, padding: '10px 22px', borderRadius: 14, border: `3px solid ${color}`, background: `${color}22`, fontSize: size, fontWeight: 700, color: '#FFFFFF',
    opacity: o, transform: `translateY(${(1 - o) * 8}px)`}}>{children}</div>
);

/** L3: render → commit, under the page (the console is not open yet). */
const RenderCommit: React.FC<{f: number}> = ({f}) => {
  const a = W('L3', 1, 'render');
  const c = W('L3', 1, 'commit');
  const o = win(f, a - 6, end('L3'), 10);
  if (o <= 0) return null;
  const css = [show('RC', 'C', ramp(f, a - 6)), show('RC', 'J', ramp(f, a, 12)), edge('RC', 'L_C_J_0', ramp(f, a, 16)), elabel('RC', 'L_C_J_0', ramp(f, a, 10)),
    show('RC', 'P', ramp(f, c, 12)), edge('RC', 'L_J_P_0', ramp(f, c, 16)), elabel('RC', 'L_J_P_0', ramp(f, c, 10)),
    hot('RC', 'J', win(f, a, c, 8), BLUE), hot('RC', 'P', ramp(f, c, 10), GREEN)].join('\n');
  return (
    <SidePanel o={o} top={CH + APP_H} h={DT_H}>
      <div style={{fontSize: 26, color: K.dim, fontWeight: 600}}>What React just did</div>
      <div style={{marginTop: 10}}><Mermaid name="RC" css={css} w={678} h={250} /></div>
    </SidePanel>
  );
};

/** A6B: siblings + name tags; the classroom; how React uses the key; reconciliation + the channel video; the answer. */
const STUDENTS = ['Asha', 'Ravi', 'Meena'];
const Classroom: React.FC<{f: number}> = ({f}) => {
  const seat = ramp(f, W('A6B', 1, 'seat'), 10);
  const swap = fade(f, W('A6B', 1, 'change'), 24);
  const wrong = ramp(f, W('A6B', 1, 'wrong'), 10);
  const tags = ramp(f, W('A6B', 1, 'name', 1), 12);
  const ok = ramp(f, W('A6B', 1, 'always'), 10);
  const order = [1, 2, 0]; // after the swap: seat i holds student order[i]
  return (
    <div style={{position: 'relative', height: 420, marginTop: 20}}>
      <div style={{fontSize: 34, fontWeight: 700}}>A teacher and her class</div>
      {[0, 1, 2].map((s) => (
        <div key={s} style={{position: 'absolute', left: 20 + s * 225, top: 250, width: 190, height: 70, borderRadius: 12, background: '#1B2130', border: `3px solid ${seat > 0.5 && tags < 0.5 ? AMBER : 'rgba(255,255,255,0.25)'}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontSize: 28, color: seat > 0.5 ? '#FFFFFF' : K.dim}}>seat {s + 1}</div>
      ))}
      {STUDENTS.map((n, i) => {
        const to = order.indexOf(i);
        const x = 20 + (i + (to - i) * swap) * 225;
        return (
          <div key={n} style={{position: 'absolute', left: x + 45, top: 90, width: 100, textAlign: 'center'}}>
            <div style={{width: 100, height: 100, borderRadius: 50, background: ['#4F8CFF', '#A78BFA', '#34D399'][i], display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 44, fontWeight: 700, color: '#0B1222'}}>{n[0]}</div>
            <div style={{marginTop: 8, display: 'inline-block', padding: '2px 10px', borderRadius: 8, background: '#FFFFFF', color: '#0B1222', fontSize: 26, fontWeight: 700, opacity: tags}}>{n}</div>
          </div>
        );
      })}
      <div style={{position: 'absolute', left: 0, top: 350, fontSize: 28, color: RED, opacity: wrong * (1 - tags)}}>❌  by seat number: marks go to the wrong students</div>
      <div style={{position: 'absolute', left: 0, top: 350, fontSize: 28, color: GREEN, opacity: ok}}>✅  with name tags: always the right student</div>
    </div>
  );
};
const A6BPanel: React.FC<{f: number}> = ({f}) => {
  const a = at('A6B', 0);
  const o = win(f, a, end('A6B'), 12);
  if (o <= 0) return null;
  // beat 0: the panel covers only the lower part, so the rows (the siblings) stay visible and outlined in the page
  const full = ramp(f, W('A6B', 1, 'teacher') - 10, 14);
  const TOP0 = CH + 345;
  const top = Math.round(TOP0 * (1 - full));
  const s1 = 1 - full; // siblings
  const s2 = win(f, W('A6B', 1, 'teacher'), at('A6B', 2), 12); // classroom
  const s3 = win(f, at('A6B', 2), at('A6B', 3), 12); // re-render: type + key
  const s4 = win(f, at('A6B', 3), at('A6B', 4), 12); // reconciliation
  const s5 = ramp(f, at('A6B', 4), 12); // the answer
  const kids = ramp(f, W('A6B', 0, 'siblings'), 12);
  const tags = ramp(f, W('A6B', 1, 'name'), 12);
  const css = [show('A6B', 'P', ramp(f, W('A6B', 0, 'same'), 12)), ...['M', 'R', 'A', 'B'].map((n, i) => show('A6B', n, ramp(f, W('A6B', 0, 'item') + i * 5, 10))),
    ...['km', 'kr', 'ka', 'kb'].map((n, i) => show('A6B', n, ramp(f, W('A6B', 1, 'name') + i * 5, 10))), ...['M', 'R', 'A', 'B'].map((n) => hot('A6B', n, win(f, W('A6B', 0, 'siblings'), W('A6B', 1, 'key'), 8), BLUE)),
    `#d-A6B .edgePaths path{opacity:${ramp(f, W('A6B', 0, 'same'), 12)}}`, `#d-A6B .edgePaths path[id*="_k"]{opacity:${tags}}`].join('\n');
  const rr = ramp(f, W('A6B', 2, 'again'), 10);
  const mp = ramp(f, W('A6B', 2, 'map'), 10);
  const looks = ramp(f, W('A6B', 2, 'looks'), 10);
  const rowT = ramp(f, W('A6B', 2, 'type'), 10);
  const rowK = ramp(f, W('A6B', 2, 'key', 0), 10);
  const decide = win(f, W('A6B', 2, 'decides'), at('A6B', 3), 8);
  const kept = ramp(f, W('A6B', 2, 'preserves'), 10);
  const rec = ramp(f, W('A6B', 3, 'reconciliation'), 12);
  const helps = ramp(f, W('A6B', 3, 'help'), 12);
  // the channel video: a short, separate card (only while the voice talks about it)
  const vid = win(f, W('A6B', 3, 'full'), W('A6B', 3, 'description', 0, true) + 24, 12);
  const step = (on: number, txt: React.ReactNode, color = T) => (
    <div style={{display: 'flex', gap: 16, alignItems: 'baseline', fontSize: 33, lineHeight: 1.3, color, opacity: on, transform: `translateX(${(1 - on) * -14}px)`, marginTop: 18}}>{txt}</div>
  );
  return (
    <SidePanel o={o} top={top} h={BR.h - top}>
      {s1 > 0 ? (
        <div style={{opacity: s1}}>
          <div style={{fontSize: 34, fontWeight: 700}}>Same parent = <span style={{color: '#7FB2FF', opacity: kids}}>siblings</span></div>
          <div style={{marginTop: 10}}><Mermaid name="A6B" css={css} w={678} h={320} /></div>
          <div style={{marginTop: 12, fontSize: 32, opacity: tags}}>a <b style={{color: '#7FB2FF'}}>key</b> = a name tag for each sibling</div>
        </div>
      ) : null}
      {s2 > 0 ? <div style={{position: 'absolute', left: 40, right: 40, top: 34, opacity: s2}}><Classroom f={f} /></div> : null}
      {s3 > 0 ? (
        <div style={{position: 'absolute', left: 40, right: 40, top: 34, opacity: s3}}>
          <div style={{fontSize: 36, fontWeight: 700}}>When state changes</div>
          {step(rr, <><span style={{color: '#7FB2FF'}}>↻</span> ShoppingList runs again: a <b>re-render</b></>)}
          {step(mp, <><span style={{color: '#7FB2FF'}}>↻</span> the map makes a new list of rows</>)}
          <div style={{marginTop: 34, fontSize: 30, color: K.dim, opacity: looks}}>for each new row, React checks:</div>
          <div style={{marginTop: 16, display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'flex-start'}}>
            <Chip o={rowT} color={GREY} size={32}>1 · the component type: Item = Item ✓</Chip>
            <Chip o={rowK} color={decide > 0 ? PINK : BLUE} size={32}>2 · the key: the same key?</Chip>
          </div>
          <div style={{marginTop: 30, fontSize: 33, color: GREEN, opacity: kept, lineHeight: 1.35}}>same key, same parent → React keeps it<br />and <b>preserves its state</b></div>
        </div>
      ) : null}
      {s4 > 0 ? (
        <div style={{position: 'absolute', left: 40, right: 40, top: 34, opacity: s4}}>
          <div style={{fontSize: 30, color: K.dim}}>comparing the old rows with the new rows:</div>
          <div style={{marginTop: 16, fontSize: 64, fontWeight: 700, opacity: rec}}>{grad('reconciliation')}</div>
          <div style={{marginTop: 30, display: 'flex', alignItems: 'center', gap: 18, fontSize: 32, opacity: helps}}>
            <div style={{padding: '10px 18px', borderRadius: 12, background: '#1B2130', border: '2px solid rgba(255,255,255,0.2)'}}>old rows</div>
            <div style={{color: '#7FB2FF', fontSize: 40}}>⇄</div>
            <div style={{padding: '10px 18px', borderRadius: 12, background: '#1B2130', border: '2px solid rgba(255,255,255,0.2)'}}>new rows</div>
          </div>
          <div style={{marginTop: 18, fontSize: 32, color: GREEN, opacity: helps}}>matched by <b>key</b></div>
        </div>
      ) : null}
      {s4 > 0 && vid > 0 ? (
        <div style={{position: 'absolute', left: 40, right: 40, bottom: 40, opacity: vid * s4, transform: `translateY(${(1 - vid) * 30}px)`}}>
          <div style={{fontSize: 22, letterSpacing: 2, fontWeight: 700, color: '#FFB4B4', marginBottom: 10}}>ON THIS CHANNEL</div>
          <div style={{display: 'flex', gap: 22, alignItems: 'center', padding: '20px 24px', borderRadius: 18, background: '#1A1414', border: '2px dashed rgba(255,120,120,0.45)'}}>
            <div style={{width: 140, height: 84, borderRadius: 12, background: '#E02424', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
              <div style={{width: 0, height: 0, borderTop: '16px solid transparent', borderBottom: '16px solid transparent', borderLeft: '28px solid #FFFFFF', marginLeft: 8}} />
            </div>
            <div>
              <div style={{fontSize: 30, fontWeight: 700}}>React reconciliation</div>
              <div style={{fontSize: 24, color: K.dim, marginTop: 6}}>full video · link in the description</div>
            </div>
          </div>
        </div>
      ) : null}
      {s5 > 0 ? (
        <div style={{position: 'absolute', left: 40, right: 40, top: 200, opacity: s5}}>
          <div style={{fontSize: 30, color: K.dim}}>Answer 1</div>
          <div style={{fontSize: 46, fontWeight: 700, marginTop: 14, lineHeight: 1.25}}>React needs keys to {grad('identify each item')}</div>
          <div style={{fontSize: 32, marginTop: 26, lineHeight: 1.4, opacity: ramp(f, W('A6B', 4, 'even'), 10)}}>so even when the list changes, each item keeps its old row and its state</div>
        </div>
      ) : null}
    </SidePanel>
  );
};
const GREY = '#9AA4B8';

/** B5 / C5 small cards over the page. */
const SmallCards: React.FC<{f: number}> = ({f}) => {
  const b5 = win(f, at('B5', 0) + 4, end('B5'), 12);
  const c5 = win(f, at('C5', 0) + 4, at('C5', 3), 12);
  return (
    <>
      {b5 > 0 ? (
        <SidePanel o={b5}>
          <div style={{fontSize: 30, color: K.dim, fontWeight: 600}}>Index as a key</div>
          <div style={{fontSize: 40, fontWeight: 700, marginTop: 14, lineHeight: 1.25}}>OK while each item stays at the same position</div>
          <div style={{marginTop: 40, fontSize: 32, color: RED, opacity: ramp(f, at('B5', 1), 10)}}>❌  add at the top · delete from the middle · sort</div>
          <div style={{marginTop: 22, fontSize: 32, color: GREEN, opacity: ramp(f, at('B5', 2), 10)}}>✅  a fixed list · adding only at the end</div>
          <div style={{marginTop: 40, opacity: ramp(f, W('B5', 2, 'sure'), 10)}}><Chip o={1}>not sure? use a stable id</Chip></div>
        </SidePanel>
      ) : null}
      {c5 > 0 ? (
        <SidePanel o={c5}>
          <div style={{fontSize: 30, color: K.dim, fontWeight: 600}}>A good key</div>
          <div style={{marginTop: 30, fontSize: 38, fontWeight: 700, opacity: ramp(f, at('C5', 1), 10)}}>1 · unique among its siblings</div>
          <div style={{marginTop: 10, fontSize: 30, color: RED, opacity: ramp(f, W('C5', 1, 'name'), 10)}}>❌  item.name: two Rice rows</div>
          <div style={{marginTop: 40, fontSize: 38, fontWeight: 700, opacity: ramp(f, at('C5', 2), 10)}}>2 · the same key on every render</div>
          <div style={{marginTop: 10, fontSize: 30, color: RED, opacity: ramp(f, W('C5', 2, 'random'), 10)}}>❌  Math.random(): new keys every render</div>
        </SidePanel>
      ) : null}
    </>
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
        <RenderCommit f={f} />
        <A6BPanel f={f} />
        <SmallCards f={f} />
      </Frame>
      {rp.el}
    </>
  );
};

// =====================================================================================================================
// Full-screen parts: Mermaid diagrams and cards (one per scene); a run of them shares one solid background
// =====================================================================================================================
type Part = (f: number, o: number) => React.ReactNode;
const DiagramCard: React.FC<{o: number; title: React.ReactNode; name: string; css: string; caption?: React.ReactNode; capO?: number; top?: number; h?: number}> = ({o, title, name, css, caption, capO = 0, top = 150, h = 700}) => (
  <AbsoluteFill style={{opacity: o}}>
    <div style={{position: 'absolute', left: 30, top: 24, width: 1860, height: 966, borderRadius: 14, background: 'radial-gradient(1200px 700px at 50% 40%, #12203A 0%, #0A1222 70%)', boxShadow: shadow}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 64, textAlign: 'center', fontFamily: FONT, fontWeight: 700, fontSize: 46, color: '#EAF2FF'}}>{title}</div>
    <div style={{position: 'absolute', left: 180, top, width: 1560, height: h}}>
      <Mermaid name={name} css={css} w={1560} h={h} />
    </div>
    {caption ? <div style={{position: 'absolute', left: 0, right: 0, top: 880, textAlign: 'center', opacity: capO, fontFamily: FONT, fontSize: 36, color: '#B9D3FF'}}>{caption}</div> : null}
  </AbsoluteFill>
);

const B2: Part = (f, o) => {
  const css = [
    cluster('B2', 'BEFORE', ramp(f, at('B2', 0) + 10, 14)),
    show('B2', 'b0', ramp(f, W('B2', 0, 'Rice'), 12)), show('B2', 'b2', ramp(f, W('B2', 0, 'Rice'), 12)), show('B2', 'b1', ramp(f, W('B2', 0, 'Apples'), 12)),
    hot('B2', 'b1', ramp(f, W('B2', 0, 'two'), 12), AMBER),
    cluster('B2', 'AFTER', ramp(f, at('B2', 1), 14)),
    show('B2', 'a0', ramp(f, W('B2', 1, 'Milk'), 12)),
    ...['a1', 'a2', 'a3'].map((n) => show('B2', n, ramp(f, W('B2', 1, 'Rice'), 12))),
    hot('B2', 'a1', win(f, W('B2', 1, 'Rice'), at('B2', 2), 10), BLUE),
    edge('B2', 'L_b0_a0_0', ramp(f, W('B2', 2, 'matches'), 18)), edge('B2', 'L_b2_a2_0', ramp(f, W('B2', 2, 'matches'), 18)),
    edge('B2', 'L_b1_a1_0', ramp(f, W('B2', 2, 'matches'), 18), PINK, 3 * ramp(f, W('B2', 2, 'gets'), 12)),
    elabel('B2', 'L_b1_a1_0', ramp(f, W('B2', 2, 'Apples'), 12)),
    hot('B2', 'a1', ramp(f, W('B2', 2, "that's"), 12)),
    `#d-B2 marker path{fill:${PINK} !important;stroke:${PINK} !important}`,
    `#d-B2 .edgeLabels p{color:#FFE3EE !important}`,
  ].join('\n');
  return <DiagramCard o={o} title={<>Index as key: {grad('what React matches')}</>} name="B2" css={css}
    caption={<>index keys follow the <b style={{color: PINK}}>position</b>, not the item</>} capO={ramp(f, at('B2', 3), 12)} />;
};
const B4: Part = (f, o) => {
  const css = [
    cluster('B4', 'BEFORE', ramp(f, at('B4', 0) + 10, 14)),
    ...['br', 'ba', 'bb'].map((n) => show('B4', n, ramp(f, W('B4', 0, 'key'), 12))),
    hot('B4', 'ba', ramp(f, W('B4', 0, 'key'), 12), AMBER),
    cluster('B4', 'AFTER', ramp(f, at('B4', 1), 14)),
    show('B4', 'an', ramp(f, W('B4', 1, 'Milk'), 12)),
    ...['ar', 'aa', 'ab'].map((n) => show('B4', n, ramp(f, W('B4', 1, 'Rice'), 12))),
    edge('B4', 'L_br_ar_0', ramp(f, W('B4', 1, 'matches'), 18)),
    edge('B4', 'L_ba_aa_0', ramp(f, W('B4', 1, 'Apples', 1), 18), GREEN, 2),
    edge('B4', 'L_bb_ab_0', ramp(f, W('B4', 1, 'Bread', 1), 18)),
    elabel('B4', 'L_ba_aa_0', ramp(f, W('B4', 1, 'Apples', 1), 12)),
    hot('B4', 'aa', ramp(f, W('B4', 1, 'Apples', 1), 12), AMBER),
    hot('B4', 'an', ramp(f, W('B4', 1, 'never'), 12), GREEN),
    `#d-B4 marker path{fill:${GREEN} !important;stroke:${GREEN} !important}`,
  ].join('\n');
  return <DiagramCard o={o} title={<>id as key: {grad('the state follows the item')}</>} name="B4" css={css}
    caption={<>id keys follow the <b style={{color: GREEN}}>item</b></>} capO={ramp(f, at('B4', 2), 12)} />;
};
const D7: Part = (f, o) => {
  const css = [
    cluster('D7', 'NOKEY', ramp(f, W('D7', 0, 'left'), 14)),
    show('D7', 'p1', ramp(f, W('D7', 0, 'left'), 12)),
    span('D7', 'chg', ramp(f, W('D7', 0, 'prop'), 12), '#FFFFFF'),
    span('D7', 'kept', ramp(f, W('D7', 0, 'stay'), 12), AMBER),
    hot('D7', 'p1', ramp(f, W('D7', 0, 'stay'), 12), AMBER),
    cluster('D7', 'WITHKEY', ramp(f, W('D7', 0, 'right'), 14)),
    show('D7', 'old', ramp(f, W('D7', 0, 'right'), 12) * (1 - 0.55 * ramp(f, W('D7', 0, 'clears'), 14))),
    span('D7', 'removed', ramp(f, W('D7', 0, 'clears'), 12), RED),
    show('D7', 'new', ramp(f, W('D7', 0, 'creates'), 12)),
    span('D7', 'fresh', ramp(f, W('D7', 0, 'creates'), 12), GREEN),
    hot('D7', 'new', ramp(f, W('D7', 0, 'creates'), 12), GREEN),
    edge('D7', 'L_old_new_0', ramp(f, W('D7', 0, 'changes'), 18)),
    elabel('D7', 'L_old_new_0', ramp(f, W('D7', 0, 'changes'), 12)),
  ].join('\n');
  return <DiagramCard o={o} title={<>Same position, {grad('different key')}</>} name="D7" css={css}
    caption={<>a new key = a new component, with <b style={{color: GREEN}}>fresh state</b> · the key is its <b>identity</b></>} capO={ramp(f, at('D7', 1), 12)} />;
};
const Z1: Part = (f, o) => {
  const css = [
    show('Z1', 'K', ramp(f, at('Z1', 0), 12)),
    show('Z1', 'I', ramp(f, at('Z1', 2), 12)), edge('Z1', 'L_K_I_0', ramp(f, at('Z1', 2), 18)),
    show('Z1', 'R', ramp(f, W('Z1', 2, 'random'), 12)), edge('Z1', 'L_K_R_0', ramp(f, W('Z1', 2, 'random'), 18)),
    show('Z1', 'D', ramp(f, W('Z1', 2, 'good'), 12)), edge('Z1', 'L_K_D_0', ramp(f, W('Z1', 2, 'good'), 18)),
    show('Z1', 'N', ramp(f, at('Z1', 3), 12)), edge('Z1', 'L_K_N_0', ramp(f, at('Z1', 3), 18)),
  ].join('\n');
  return <DiagramCard o={o} title="Keys in one picture" name="Z1" css={css}
    caption={<>Good luck with your interview!</>} capO={ramp(f, at('Z1', 4), 12)} />;
};
const Q7: Part = (f, o) => {
  const a = at('Q7', 1);
  const css = [
    cluster('Q7', 'RR', ramp(f, W('Q7', 1, 'reuse'), 14)), show('Q7', 'r1', ramp(f, W('Q7', 1, 'reuse'), 12)), show('Q7', 'r2', ramp(f, W('Q7', 1, 'reuse'), 12)),
    edge('Q7', 'L_r1_r2_0', ramp(f, W('Q7', 1, 'reuse'), 18), GREEN, 2), elabel('Q7', 'L_r1_r2_0', ramp(f, W('Q7', 1, 'reuse'), 12)),
    cluster('Q7', 'RM', ramp(f, W('Q7', 1, 'remounting'), 14)), show('Q7', 'm1', ramp(f, W('Q7', 1, 'remounting'), 12)), show('Q7', 'm2', ramp(f, W('Q7', 1, 'remount'), 12)),
    edge('Q7', 'L_m1_m2_0', ramp(f, W('Q7', 1, 'remount'), 18), RED, 2), elabel('Q7', 'L_m1_m2_0', ramp(f, W('Q7', 1, 'remount'), 12)),
  ].join('\n');
  return (
    <AbsoluteFill style={{opacity: o}}>
      <div style={{position: 'absolute', left: 30, top: 24, width: 1860, height: 966, borderRadius: 14, background: 'radial-gradient(1200px 700px at 50% 40%, #12203A 0%, #0A1222 70%)', boxShadow: shadow}} />
      <div style={{position: 'absolute', left: 120, top: 70, fontFamily: FONT, fontSize: 32, fontWeight: 700, color: K.dim}}>Interview question 7 of 7</div>
      <div style={{position: 'absolute', left: 120, top: 120, fontFamily: FONT, fontSize: 54, fontWeight: 700, color: T, opacity: ramp(f, at('Q7', 0), 12)}}>“Does a key make the list faster?”</div>
      <div style={{position: 'absolute', left: 120, top: 230, opacity: ramp(f, a, 12)}}>
        <Chip o={1} size={36}>Compared to a random key, yes. But a key does not stop re-renders.</Chip>
      </div>
      <div style={{position: 'absolute', left: 260, top: 330, width: 1400, height: 470}}><Mermaid name="Q7" css={css} w={1400} h={470} /></div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 860, textAlign: 'center', fontFamily: FONT, fontSize: 38, color: '#B9D3FF', opacity: ramp(f, W('Q7', 1, 'remember'), 12)}}>
        re-rendering ≠ <b style={{color: '#FFFFFF'}}>remounting</b>
      </div>
    </AbsoluteFill>
  );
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
const KeyChip: React.FC<{k: string; name: string; hot?: number}> = ({k, name, hot = 0}) => (
  <div style={{display: 'flex', gap: 12, alignItems: 'center', padding: '10px 16px', borderRadius: 12, background: '#1B2130', marginTop: 12,
    border: `3px solid ${hot > 0.5 ? PINK : 'rgba(255,255,255,0.18)'}`, fontFamily: FONT, fontSize: 28, color: T}}>
    <span style={{fontFamily: MONO, color: hot > 0.5 ? PINK : '#7FB2FF', fontWeight: 700}}>key {k}</span><span>{name}</span>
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
        <div style={{display: 'flex', gap: 60, marginTop: 44}}>
          <div style={{flex: 1}}>
            <div style={{opacity: ao, transform: `translateY(${(1 - ao) * 10}px)`}}>
              <span style={{display: 'inline-block', padding: '10px 26px', borderRadius: 14, background: 'rgba(79,140,255,0.18)', border: `3px solid ${BLUE}`, fontSize: 40, fontWeight: 700, color: '#FFFFFF', lineHeight: 1.3}}>{answer}</span>
            </div>
            {notes.map(([a, l], i) => (
              <div key={i} style={{display: 'flex', gap: 20, fontSize: 34, lineHeight: 1.35, color: T, marginTop: 24, opacity: fade(f, a, 12)}}>
                <span style={{color: BLUE, fontWeight: 700}}>•</span><span>{l}</span>
              </div>
            ))}
          </div>
          <div style={{width: 640, flexShrink: 0, opacity: ao}}>{visual}</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
const r = (f: number, a: number, d = 10) => ramp(f, a, d);
const QV: Record<number, (f: number) => React.ReactNode> = {
  1: (f) => {
    const idx = r(f, W('Q1', 1, 'index'));
    return (
      <>
        <div style={{opacity: r(f, W('Q1', 1, 'warning')), borderRadius: 12, background: '#2B1616', border: `2px solid ${RED}`, padding: '12px 18px', fontFamily: MONO, fontSize: 22, color: '#FFB4B4', marginBottom: 18, lineHeight: 1.45}}>
          ⚠ Each child in a list should have a unique "key" prop.
        </div>
        <CodeBox title="no key in the map" lines={[{t: '{items.map((item) => ('}, {t: <>  &lt;Item<span style={{color: AMBER, opacity: idx}}> key={'{index}'}</span> item={'{item}'} /&gt;</>, hl: idx, hc: AMBER}, {t: '))}'}]} />
        <Note o={idx} color={AMBER}>React falls back to the index</Note>
      </>
    );
  },
  2: (f) => (
    <>
      <CodeBox o={r(f, W('Q2', 1, 'if'))} title={<span style={{color: RED}}>❌ inside the render</span>} lines={[{t: '<Item key={Math.random()} />', hl: r(f, W('Q2', 1, 'changes')), hc: RED}]} />
      <CodeBox o={r(f, W('Q2', 1, 'but'))} title={<span style={{color: GREEN}}>✅ once, in handleAdd</span>} lines={[{t: 'const item = {'}, {t: '  id: crypto.randomUUID(),', hl: r(f, W('Q2', 1, 'once')), hc: GREEN}, {t: '  name: text,'}, {t: '}'}]} />
    </>
  ),
  3: (f) => {
    const two = r(f, W('Q3', 1, 'two'));
    const one = r(f, W('Q3', 1, 'one', 1));
    const list = (title: string, items: string[], d: number) => (
      <div style={{flex: 1, opacity: ramp(f, W('Q3', 1, 'two') + d, 10), borderRadius: 16, background: '#0D111B', border: '2px solid rgba(255,255,255,0.12)', padding: '18px 20px'}}>
        <div style={{fontFamily: MONO, fontSize: 26, color: '#7FB2FF'}}>&lt;ul&gt; {title}</div>
        {items.map((x, i) => <KeyChip key={x} k={String(i + 1)} name={x} hot={i === 0 ? one : 0} />)}
      </div>
    );
    return (
      <>
        <Note o={r(f, W('Q3', 1, 'siblings'))} color={T}>unique only <b>inside one list</b></Note>
        <div style={{display: 'flex', gap: 24, opacity: two}}>{list('fruits', ['Apple', 'Mango'], 0)}{list('drinks', ['Tea', 'Milk'], 8)}</div>
        <Note o={one} color={GREEN}>✓ both lists can use key 1</Note>
      </>
    );
  },
  4: (f) => {
    const no = r(f, W('Q4', 1, 'pass'));
    const sep = r(f, W('Q4', 1, 'write'));
    return (
      <>
        <CodeBox lines={[{t: <>&lt;Item <span style={{color: '#7FB2FF'}}>key={'{item.id}'}</span> item={'{item}'} /&gt;</>, hl: no, hc: '#7FB2FF'}]} size={25} />
        <div style={{display: 'flex', alignItems: 'center', gap: 18, opacity: no, marginBottom: 18}}>
          <div style={{fontSize: 40, color: GREY}}>↓</div>
          <div style={{fontFamily: MONO, fontSize: 27, color: T, padding: '10px 18px', borderRadius: 12, background: '#1B2130'}}>props = {'{ item }'}</div>
          <div style={{fontFamily: FONT, fontSize: 27, color: RED, fontWeight: 700}}>key ✗ not passed</div>
        </div>
        <CodeBox o={sep} title={<span style={{color: GREEN}}>✅ pass the id as its own prop</span>} size={25}
          lines={[{t: '<Item'}, {t: '  key={item.id}'}, {t: '  id={item.id}', hl: sep, hc: GREEN}, {t: '  item={item}'}, {t: '/>'}]} />
      </>
    );
  },
  5: (f) => {
    const short = r(f, W('Q5', 1, 'short'));
    const long = r(f, W('Q5', 1, 'long'));
    const imp = r(f, W('Q5', 1, 'import'));
    const ex = r(f, W('Q5', 1, 'example'));
    return (
      <>
        <CodeBox o={short} lines={[{t: <><span style={{color: RED, textDecoration: long > 0.5 ? 'line-through' : 'none'}}>&lt;&gt; … &lt;/&gt;</span><span style={{fontFamily: FONT, fontSize: 24, color: RED}}>   short form: no key</span></>}]} />
        <CodeBox o={long} size={25} lines={[
          {t: "import { Fragment } from 'react'", o: imp, hl: imp, hc: '#7FB2FF'},
          {t: ' '},
          {t: '{items.map((item) => ('},
          {t: <>  &lt;Fragment <span style={{color: GREEN}}>key={'{item.id}'}</span>&gt;</>, hl: ex, hc: GREEN},
          {t: '    <dt>{item.name}</dt>'},
          {t: '    <dd>{item.note}</dd>'},
          {t: '  </Fragment>'},
          {t: '))}'},
        ]} />
      </>
    );
  },
  6: (f) => {
    const kept = r(f, W('Q6', 1, 'preserves'));
    const key = r(f, W('Q6', 1, 'key'));
    return (
      <>
        <CodeBox lines={[{t: '<ShopPanel item={selected} />', hl: kept, hc: AMBER}]} />
        <Note o={kept} color={AMBER}>same position + same type → state kept</Note>
        <CodeBox o={key} lines={[{t: '<ShopPanel'}, {t: '  key={selected.id}', hl: key, hc: GREEN}, {t: '  item={selected}'}, {t: '/>'}]} />
        <Note o={key} color={GREEN}>a new key → a new component, fresh state</Note>
      </>
    );
  },
};
const Q = (n: number, question: string, answer: string, notes: [number, string][]): Part => (f, o) => (
  <QCard f={f} o={o} n={n} question={question} answer={answer} notes={notes} visual={QV[n](f)} />
);
const PARTS: Record<string, Part> = {
  A7: (f, o) => <AnswerCard f={f} opacity={o} question="Why does React need keys?" qAt={W('A7', 0, 'why')}
    lines={ans('A7', 1, [['keys'], ['when'], ['so'], ['without']], [
      'Keys help React identify each item in a list.',
      'When the list re-renders, React matches the new items with the old items by their key.',
      'So each item keeps its own state, even when the list changes.',
      'Without keys, React matches the items by their position, and state can move to the wrong item.'])} />,
  B2,
  B4,
  B6: (f, o) => <AnswerCard f={f} opacity={o} size={33} question="Why should we not use the index as a key?" qAt={W('B6', 0, 'why')}
    lines={ans('B6', 1, [['index'], ['when'], ['matches'], ["that's"], ['safe']], [
      'The index belongs to a position, not to an item.',
      'When I add an item at the top, the other items move. But their keys stay with the positions.',
      'React matches the wrong items, and state can appear on the wrong row. React shows no warning for this.',
      "That's why I use a stable ID from my data.",
      'The index is only safe when each item always stays at the same position, like in a fixed list. When items can move, I use a stable ID.'])} />,
  C6: (f, o) => <AnswerCard f={f} opacity={o} question="What makes a good key?" qAt={W('C6', 0, 'what')}
    lines={ans('C6', 1, [['good'], ['best'], ['if'], ['never'], ['creates']], [
      'A good key is unique among its siblings, and it stays the same on every render.',
      'The best key is an ID from my data.',
      'If I create items in the browser, I generate the ID once, when I create the item.',
      'I never use Math.random() in the render, because then the keys change on every render.',
      'React creates all the rows again, and they lose their state.'])} />,
  D7,
  D8: (f, o) => <AnswerCard f={f} opacity={o} question="How do you reset a component's state?" qAt={W('D8', 0, 'how')}
    lines={ans('D8', 1, [['preserves'], ['if'], ['example'], ['when'], ['useful']], [
      "React preserves a component's state while the same component stays at the same position.",
      'If I want fresh state, I give the component a key.',
      'For example, I use the ID of the selected item.',
      'When the key changes, React creates a new component, and the old state is gone.',
      'This is useful when a form should start empty for each item.'])} />,
  Q0: (f, o) => <TitleOnlyCard f={f} opacity={o} title="Interview questions" sub="Try to answer each one yourself first" subAt={W('Q0', 0, 'try')} />,
  Q1: Q(1, 'What happens if you forget the key?', 'A console warning, and React uses the index.',
    [[W('Q1', 1, 'same'), 'The same bug as an index key: when items move, state can stay on the wrong item.']]),
  Q2: Q(2, 'Can I use Math.random() or crypto.randomUUID() as a key?', 'Not inside the render.',
    [[W('Q2', 1, 'if'), 'A new key every render → every row is created again and loses its state.'], [W('Q2', 1, 'but'), 'Call crypto.randomUUID() once, when you create the item.']]),
  Q3: Q(3, 'Must a key be unique in the whole app?', 'No. Only among its siblings (inside one list).',
    [[W('Q3', 1, 'two'), 'A fruit list and a drink list can both have the key 1.']]),
  Q4: Q(4, 'Can a component read its own key?', 'No. React does not pass key as a prop.',
    [[W('Q4', 1, 'if'), 'Need the id? Pass it as its own prop: id={item.id}']]),
  Q5: Q(5, 'In a map, I return two elements inside an empty tag. Where does the key go?', 'On <Fragment key={item.id}>',
    [[W('Q5', 1, 'short'), 'The short form <> … </> cannot take a key.'], [W('Q5', 1, 'import'), "import { Fragment } from 'react'"]]),
  Q6: Q(6, 'Why did my input box keep the old text when the data changed?', 'Same position + same component = state kept.',
    [[W('Q6', 1, 'if'), 'To start fresh: give the component a key, like key={item.id}']]),
  Q7,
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
  const lastRun = z === ORDER.length - 1;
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

// =====================================================================================================================
// The opening: hook lines, the question, the weak answer, the channel line (like + subscribe), then the code link
// =====================================================================================================================
const HOOK: [number, string, boolean][] = [[W('S1', 0, 'fix'), 'No key warning', true], [W('S1', 0, 'clean'), 'Clean console', true], [W('S1', 0, 'serious'), 'Serious bug', false]];
const Q_AT = W('S1', 0, 'why', 0);
const Q2_AT = W('S1', 0, 'why', 1);
const WEAK_AT = W('S1', 0, 'because');
const BUG_AT = W('S1', 0, 'bug', 1);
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
  return (
    <AbsoluteFill style={{background: 'radial-gradient(1400px 900px at 30% 20%, #111A2E 0%, #0B0D12 70%)', opacity: outAll, fontFamily: FONT}}>
      <div style={{position: 'absolute', left: 160, top: 96, fontSize: 30, fontWeight: 700, letterSpacing: 3, color: K.dim, opacity: ramp(f, at('S1', 0), 14) * (1 - chO) * (1 - tO)}}>REACT INTERVIEW QUESTIONS</div>
      {hookO > 0 ? (
        <div style={{position: 'absolute', left: 160, top: 300, opacity: hookO}}>
          {HOOK.map(([a, t, good], i) => {
            const q = ramp(f, a, 12);
            return (
              <div key={t} style={{display: 'flex', alignItems: 'center', gap: 34, height: 140, opacity: q, transform: `translateX(${(1 - q) * -24}px)`}}>
                <div style={{width: 92, height: 92, borderRadius: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 58, fontWeight: 700,
                  background: good ? 'rgba(52,211,153,0.16)' : 'rgba(248,113,113,0.18)', border: `4px solid ${good ? GREEN : RED}`, color: good ? GREEN : RED}}>{good ? '✓' : '✗'}</div>
                <div style={{fontSize: 80, fontWeight: 700, color: good ? '#F3F5F9' : RED}}>{t}</div>
              </div>
            );
          })}
        </div>
      ) : null}
      {qO > 0 ? (
        <div style={{position: 'absolute', left: 160, right: 160, top: 210, opacity: qO}}>
          <div style={{fontSize: 108, fontWeight: 700, color: '#F3F5F9', lineHeight: 1.08}}>Why does React<br />need {grad('keys')}?</div>
          <div style={{fontSize: 46, color: '#C9D2E3', marginTop: 30, opacity: ramp(f, Q2_AT, 12)}}>And why is the index sometimes a bad key?</div>
          <div style={{marginTop: 64, display: 'flex', alignItems: 'center', gap: 24, opacity: ramp(f, WEAK_AT, 12)}}>
            <span style={{fontSize: 48, color: RED}}>❌</span>
            <span style={{fontSize: 46, color: K.dim, textDecoration: ramp(f, WEAK_AT + 40, 8) > 0.5 ? 'line-through' : 'none'}}>“Because React shows a warning.”</span>
          </div>
          <div style={{marginTop: 46, opacity: ramp(f, BUG_AT, 12)}}><Chip o={1} color={RED} size={40}>There is a real bug</Chip></div>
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
          <div style={{fontSize: 112, fontWeight: 700, color: '#F3F5F9', marginTop: 14}}>Why React needs {grad('keys')}</div>
          <div style={{height: 5, width: 160, background: BLUE, borderRadius: 3, marginTop: 36}} />
          <div style={{marginTop: 60, opacity: ramp(f, CODE_AT, 12)}}><Chip o={1} size={40}>Code: link in the description  ↓</Chip></div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// Labels (one at a time): the pause prompt, the silent typing labels, the topic of each part
// =====================================================================================================================
type L = {from: number; to: number; v: string};
const PAUSES: L[] = PAUSE_AT.map(([id, beat, next]) => ({from: W(id, beat, 'pause'), to: at(next, 0), v: '⏸  Pause and think'}));
const TYPING: L[] = (REC.labels ?? []).map((x) => ({from: x.from, to: x.to, v: x.text}));
const LABELS: L[] = [
  {from: at('A1', 0), to: DT_OPEN - 4, v: 'Why does React need keys?'},
  {from: DT_OPEN - 4, to: DT_OPEN + 80, v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: at('A6', 2), to: end('A6') - 4, v: 'no key = React matches by position'},
  {from: at('B1', 0), to: at('B1', 1), v: 'Why not use the index as a key?'},
  {from: at('C1', 0), to: at('C1', 1), v: 'What makes a good key?'},
  {from: at('D1', 0), to: at('D1', 2), v: 'How do you reset state with a key?'},
];
const labelAt = (f: number) => {
  const s = PAUSES.find((x) => f >= x.from && f < x.to) ?? TYPING.find((x) => f >= x.from && f < x.to) ?? LABELS.find((x) => f >= x.from && f < x.to);
  if (!s) return null;
  return {text: s.v, opacity: Math.min(fade(f, s.from, 8), 1 - fade(f, s.to - 8, 8))};
};

const VOICE = 'lessons/E03I/voice-final.wav';
export const E03I: React.FC = () => {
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
export const E03I_TOTAL = TOTAL;
