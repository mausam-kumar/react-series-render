/**
 * E04I · "Why does my component render twice?": the fourth INTERVIEW video, Strict Mode and pure components.
 * Standalone, own app ("Guest list": App → GuestList with `guests`, `text`; GuestCard rows), lessons/E04I/steps by
 * make_steps.py. Script: lessons/E04I/script.json (script_src.py, from lessons/E04I/script-draft.md).
 *
 * The new look (owner 2026-12-28): REAL recordings, no drawn editor.
 *  - Code: real VS Code (code-server), recorded headless by video/recorder/rec-E04I.mjs.
 *  - Browser: the real Chrome page and the real Chrome DevTools console under it, recorded in the same run.
 *  - Diagrams: Mermaid (video/recorder/diagrams/E04I-*.mmd → ./diagrams.gen.ts), revealed part by part on word cues.
 * ./rec.json (written by the recorder) lists the clips of each segment (absolute voice frames a..b) and measured boxes.
 * Without clips (before the recording) each segment shows a plain placeholder, so the timing can be checked first.
 *
 * Timing: everything sits on a WORD of the voice: W(scene, beat, word, nth, end). ./words.json holds each beat's words
 * as hashes; ./wordtimes.json their real times (after the voice import). The recorder uses the same cues (recorder/cues.mjs).
 */
import React from 'react';
import {AbsoluteFill, Audio, Easing, Freeze, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {FONT, K, Label, MONO, TitleCard, fade, makeClock} from '../../codealong';
import timingJson from './timing.json';
import wordsJson from './words.json';
import wordTimesJson from './wordtimes.json';
import recJson from './rec.json';
import {SVG} from './diagrams.gen';
import {AnswerCard, CardShell, QuestionCard, TitleOnlyCard} from './Cards';

type Timing = {provisional?: boolean; fps: number; total: number; scenes: {id: string; from: number; dur: number; sents?: number[]}[]};
type Box = {x: number; y: number; w: number; h: number; text?: string; error?: boolean};
type Mark = {rows: Box[]; console: Box[]; add: Box; addBtn: Box};
type Seg = {a: number; b: number; dur: number; clips: Record<string, string>};
type Rec = {segs: Record<string, Seg>; marks: Record<string, Mark>; url: {seg: string; at: number; url: string}[]; problems: string[]};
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
const PAUSE_AT: [string, number, string][] = [['A2', 1, 'A3'], ['B2', 1, 'B3'], ['B6', 1, 'B7'], ['D3', 0, 'D4']];
const PAUSE_BEATS = new Set(PAUSE_AT.map(([id, b]) => `${id}:${b}`));

/** The frame where `word` (its nth time in that beat, any case) is spoken; `endOf`: where it ends. */
const W = (id: string, b: number, word: string, nth = 0, endOf = false) => {
  const key = `${id}:${b}`;
  const ws = WORDS[key];
  if (!ws) throw new Error(`E04I: no beat ${key} in words.json`);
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

// =====================================================================================================================
// Layout (1920×1080; the label strip is below y 990)
// =====================================================================================================================
const TOP = 12;
const FULL = {x: 30, y: TOP, w: 1860, h: 966};
const ED = {x: 20, y: TOP, w: 1110, h: 966};
const BR = {x: 1142, y: TOP, w: 758, h: 966};
const BAR = 46;
const URLH = 68;
const APP_H = 512;
const DT_H = BR.h - BAR - URLH - APP_H; // 340
const BLUE = '#4F8CFF';
const PINK = '#FF6FA8';
const GREEN = '#34D399';
const RED = '#F87171';
const AMBER = '#F59E0B';
const TEXT = '#E6E9EF';
const ease = Easing.bezier(0.22, 1, 0.36, 1);
const ramp = (f: number, a: number, d = 10) => interpolate(f, [a, a + d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
const win = (f: number, a: number, b: number, d = 8) => Math.min(ramp(f, a, d), 1 - ramp(f, b - d, d));
const DIR = 'lessons/E04I-rec/';
const ORDER_SEGS = ['T1', 'A', 'A5', 'B', 'B5', 'C', 'D'];
// the segment frames, the same as recorder/rec-E04I.mjs (rec.json wins when the recording exists)
const toSplit = W('T2', 1, 'browser');
const PLAN: Record<string, {a: number; b: number}> = {
  T1: {a: at('T1', 0) - 8, b: toSplit + 24},
  A: {a: toSplit - 24, b: end('A4') + 15},
  A5: {a: at('A5', 0) - 15, b: end('A5B') + 15},
  B: {a: at('B1', 0) - 15, b: end('B3') + 15},
  B5: {a: at('B5', 0) - 15, b: end('B7') + 15},
  C: {a: at('C1', 0) - 15, b: end('C3') + 15},
  D: {a: at('D1', 0) - 15, b: end('D5') + 15},
};
const segOf = (k: string) => REC.segs[k] ?? {...PLAN[k], dur: PLAN[k].b - PLAN[k].a, clips: {}};

const Frame: React.FC<{r: {x: number; y: number; w: number; h: number}; o: number; children: React.ReactNode; bg?: string}> = ({r, o, children, bg = '#1E1E1E'}) => (
  <div style={{position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: 14, overflow: 'hidden', opacity: o, background: bg,
    boxShadow: '0 30px 80px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.09)'}}>{children}</div>
);
const Placeholder: React.FC<{text: string; light?: boolean}> = ({text, light}) => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 30, color: light ? '#5F6672' : '#7C8596', background: light ? '#FFFFFF' : undefined}}>
    {text}
  </AbsoluteFill>
);
const Clip: React.FC<{file?: string; w: number; h: number; label: string; light?: boolean}> = ({file, w, h, label, light}) =>
  file ? <OffthreadVideo src={staticFile(DIR + file)} style={{width: w, height: h, display: 'block'}} muted /> : <Placeholder text={label} light={light} />;

const Outline: React.FC<{b: Box; dx: number; dy: number; o: number; pad?: number; color?: string}> = ({b, dx, dy, o, pad = 4, color = BLUE}) =>
  o > 0 ? (
    <div style={{position: 'absolute', left: dx + b.x - pad, top: dy + b.y - pad, width: b.w + pad * 2, height: b.h + pad * 2, border: `4px solid ${color}`,
      borderRadius: 10, opacity: o, boxShadow: `0 0 0 4px ${color}2E`, transform: `scale(${0.98 + 0.02 * o})`}} />
  ) : null;

/** Chrome's tab strip and address bar, drawn (headless Chrome has none). */
const BrowserChrome: React.FC<{url: string; press: number}> = ({url, press}) => (
  <>
    <div style={{position: 'absolute', left: 0, top: 0, width: BR.w, height: BAR, background: '#1F1F1F', display: 'flex', alignItems: 'flex-end', paddingLeft: 86}}>
      {[0, 1, 2].map((i) => <div key={i} style={{position: 'absolute', left: 18 + i * 22, top: 17, width: 12, height: 12, borderRadius: 6, background: ['#FF5F57', '#FEBC2E', '#28C840'][i]}} />)}
      <div style={{height: 36, width: 230, background: '#35363A', borderRadius: '10px 10px 0 0', display: 'flex', alignItems: 'center', padding: '0 16px', fontFamily: FONT, fontSize: 18, color: '#E8EAED', gap: 10}}>
        <div style={{width: 14, height: 14, borderRadius: 4, background: 'linear-gradient(135deg,#61DAFB,#4F8CFF)'}} /> guest-list
      </div>
    </div>
    <div style={{position: 'absolute', left: 0, top: BAR, width: BR.w, height: URLH, background: '#35363A', display: 'flex', alignItems: 'center', gap: 16, padding: '0 16px', borderBottom: '1px solid #4A4C50', boxSizing: 'border-box'}}>
      {['←', '→'].map((t) => <div key={t} style={{fontFamily: FONT, fontSize: 24, color: '#9AA0A6', width: 20, textAlign: 'center'}}>{t}</div>)}
      <div style={{width: 36, height: 36, borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `rgba(255,255,255,${0.18 * press})`, fontFamily: FONT, fontSize: 24, color: '#E8EAED'}}>⟳</div>
      <div style={{flex: 1, height: 40, borderRadius: 20, background: '#202124', display: 'flex', alignItems: 'center', padding: '0 18px', fontFamily: FONT, fontSize: 20, color: '#E8EAED'}}>
        <span style={{color: '#9AA0A6', marginRight: 10}}>ⓘ</span>{url}
      </div>
    </div>
  </>
);
const RELOAD = {x: BR.x + 16 + 20 + 16 + 20 + 16 + 18, y: BR.y + BAR + URLH / 2};

const Arrow: React.FC<{x: number; y: number; o: number; ring: number}> = ({x, y, o, ring}) => (
  <>
    {ring > 0 && ring < 1 ? <div style={{position: 'absolute', left: x - 24, top: y - 24, width: 48, height: 48, borderRadius: 24, border: '3px solid rgba(80,180,255,0.9)', opacity: 1 - ring, transform: `scale(${0.4 + ring})`}} /> : null}
    <svg width={34} height={40} viewBox="0 0 17 20" style={{position: 'absolute', left: x - 2, top: y - 2, opacity: o, filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.45))'}}>
      <path d="M1 1 L1 15.5 L4.6 12.2 L7.2 18.2 L9.6 17.2 L7.1 11.3 L12.2 11.3 Z" fill="#fff" stroke="#111" strokeWidth={1.1} strokeLinejoin="round" />
    </svg>
  </>
);

// =====================================================================================================================
// Browser events on the voice: reloads (the drawn pointer clicks the drawn reload button), console, outlines
// =====================================================================================================================
const RELOADS: {t: number; wait?: number}[] = [
  {t: W('A3', 0, 'reload'), wait: at('A2', 1)},
  {t: W('B3', 0, 'reload'), wait: at('B2', 1)},
  {t: W('B5', 1, 'reload')},
  {t: W('C2', 0, 'reload')},
  {t: W('D2', 3, 'reload')},
  {t: W('D5', 1, 'reload')},
];
const consoleOpen = W('A1', 3, 'console');
const mark = (k: string): Mark | undefined => REC.marks?.[k];
const rowsWith = (m: Mark | undefined, s: string) => (m?.console ?? []).filter((r) => r.text?.includes(s));
const lastN = <T,>(xs: T[], n: number) => xs.slice(Math.max(0, xs.length - n));
type OL = {from: number; to: number; box?: Box; where: 'app' | 'dt'; color?: string};
const OUTLINES: OL[] = (() => {
  const o: OL[] = [];
  const add = (from: number, to: number, boxes: (Box | undefined)[], where: 'app' | 'dt', color?: string) => boxes.forEach((box) => box && o.push({from, to, box, where, color}));
  add(at('A3', 2), at('A3', 3), rowsWith(mark('A3'), 'GuestList rendered'), 'dt');
  add(at('A4', 2), at('A4', 2) + 150, lastN(rowsWith(mark('A4'), 'GuestList rendered'), 2), 'dt');
  add(W('A5B', 0, 'Look'), W('A5B', 0, 'Type'), rowsWith(mark('A5a'), 'GuestList rendered'), 'dt');
  add(W('A5B', 0, 'time', 1), at('A5B', 1) + 60, lastN(rowsWith(mark('A5b'), 'GuestList rendered'), 1), 'dt');
  add(at('B3', 1), at('B3', 2), mark('B3')?.rows ?? [], 'app', PINK);
  add(at('B5', 2), end('B5'), mark('B5')?.rows ?? [], 'app', GREEN);
  add(at('B7', 1), at('B7', 3), mark('B7')?.rows ?? [], 'app', PINK);
  add(W('C2', 2, 'stay'), end('C2'), mark('C2b')?.rows ?? [], 'app', GREEN);
  add(at('D4', 1), at('D4', 2), rowsWith(mark('D4'), 'handleAdd ran'), 'dt');
  add(at('D4', 2), at('D4', 3), lastN(mark('D4')?.rows ?? [], 2), 'app', PINK);
  add(W('D4', 2, 'red'), at('D4', 3), (mark('D4')?.console ?? []).filter((r) => r.error), 'dt', RED);
  add(at('D5', 2), end('D5'), lastN(mark('D5')?.rows ?? [], 1), 'app', GREEN);
  return o;
})();
const urlAt = (f: number) => {
  let u = 'localhost:5173';
  for (const x of [...(REC.url ?? [])].sort((p, q) => p.at - q.at)) if (f >= x.at) u = x.url;
  return u;
};

// B: the hot update after the save would show the badges before the B2 pause. The page (and its console) keep their
// last frame before the save until the reload, as if the page had not updated yet.
const HOLDS: Record<string, {from: number; to: number}> = {B: {from: W('B1', 4, 'Save') - 2, to: W('B3', 0, 'reload') + 4}};
const SegView: React.FC<{k: string}> = ({k}) => {
  const lf = useCurrentFrame();
  const s = segOf(k);
  const f = lf + s.a; // absolute voice frame
  const hold = HOLDS[k] && f >= HOLDS[k].from && f < HOLDS[k].to ? HOLDS[k].from - s.a : null;
  const held = (node: React.ReactNode) => (hold === null ? node : <Freeze frame={hold}>{node}</Freeze>);
  const o = Math.min(ramp(lf, 0, 10), 1 - ramp(lf, s.dur - 10, 10));
  if (k === 'T1') {
    return (
      <Frame r={FULL} o={o}>
        <Clip file={s.clips.editor} w={FULL.w} h={FULL.h} label="VS Code recording · T1 (tour)" />
      </Frame>
    );
  }
  const dtOpen = k === 'A' ? ramp(f, consoleOpen - 4, 14) : 1;
  const appTop = BAR + URLH;
  const dtTop = appTop + APP_H + DT_H * (1 - dtOpen);
  let press = 0;
  for (const r of RELOADS) press = Math.max(press, win(f, r.t - 2, r.t + 10, 3));
  return (
    <>
      <Frame r={ED} o={o}>
        <Clip file={s.clips.editor} w={ED.w} h={ED.h} label={`VS Code recording · ${k}`} />
      </Frame>
      <Frame r={BR} o={o} bg="#FFFFFF">
        <div style={{position: 'absolute', left: 0, top: appTop, width: BR.w, height: APP_H}}>
          {held(<Clip file={s.clips.app} w={BR.w} h={APP_H} label={`page recording · ${k}`} light />)}
        </div>
        {dtOpen > 0 ? (
          <div style={{position: 'absolute', left: 0, top: dtTop, width: BR.w, height: DT_H, borderTop: '1px solid #3C3C3C', background: '#282828'}}>
            {held(<Clip file={s.clips.devtools} w={BR.w} h={DT_H} label={`DevTools console · ${k}`} />)}
          </div>
        ) : null}
        <BrowserChrome url={urlAt(f)} press={press} />
        {OUTLINES.filter((x) => f >= x.from - 2 && f < x.to + 10 && x.box).map((x, i) => (
          <Outline key={i} b={x.box!} dx={0} dy={x.where === 'app' ? appTop : dtTop} o={win(f, x.from, x.to)} color={x.color} />
        ))}
      </Frame>
    </>
  );
};

/** The viewer's pointer for the drawn reload button (the page's own pointer is in the page recording). */
const ReloadPointer: React.FC = () => {
  const f = useCurrentFrame();
  for (const r of RELOADS) {
    const from = r.wait ?? r.t - 40;
    if (f < from - 12 || f > r.t + 40) continue;
    const p = interpolate(f, [from - 12, from + 14], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
    const x = interpolate(p, [0, 1], [BR.x + 380, RELOAD.x]);
    const y = interpolate(p, [0, 1], [BR.y + 330, RELOAD.y]);
    return <Arrow x={x} y={y} o={win(f, from - 12, r.t + 40, 8)} ring={(f - r.t) / 14} />;
  }
  return null;
};

// =====================================================================================================================
// Labels (max one at a time)
// =====================================================================================================================
type Span = {from: number; to: number; v: string};
const LABELS: Span[] = [
  {from: W('T1', 1, 'link'), to: at('T1', 2), v: 'Starter code: link in the description'},
  {from: at('A1', 0), to: at('A1', 1), v: 'Why does my console log twice?'},
  {from: consoleOpen - 10, to: W('A3', 0, 'reload'), v: '⌥ ⌘ J   /   Ctrl + Shift + J'},
  {from: at('A4', 0), to: at('A4', 1), v: 'React DevTools installed → the second line looks dimmed'},
  {from: W('A5B', 0, 'Look'), to: at('A5B', 2), v: 'production build: one call'},
  {from: at('B1', 0), to: at('B1', 1), v: 'What is a pure component?'},
  {from: at('C1', 0), to: at('C1', 1), v: 'How do we make it pure?'},
  {from: at('D1', 0), to: at('D1', 1), v: 'Where do side effects go?'},
];
const PAUSE_LABEL = '⏸  Pause and think';
const PAUSES: Span[] = PAUSE_AT.map(([id, beat, next]) => ({from: W(id, beat, 'Pause'), to: at(next, 0), v: PAUSE_LABEL}));
const labelAt = (f: number) => {
  const s = PAUSES.find((x) => f >= x.from && f < x.to) ?? LABELS.find((x) => f >= x.from && f < x.to);
  if (!s) return null;
  return {text: s.v, opacity: Math.min(fade(f, s.from, 8), 1 - fade(f, s.to - 8, 8))};
};

// =====================================================================================================================
// Full-screen parts: Mermaid diagrams and cards. Spans that touch share one solid background.
// =====================================================================================================================
const Diagram: React.FC<{name: string; title: React.ReactNode; css: string; caption?: React.ReactNode; capO?: number; o: number; box?: {l: number; t: number; w: number; h: number}}> = ({
  name, title, css, caption, capO = 0, o, box = {l: 160, t: 170, w: 1600, h: 660}}) => (
  <AbsoluteFill style={{opacity: o}}>
    <div style={{position: 'absolute', left: FULL.x, top: FULL.y, width: FULL.w, height: FULL.h, borderRadius: 14, background: 'radial-gradient(1200px 700px at 50% 40%, #12203A 0%, #0A1222 70%)',
      boxShadow: '0 30px 80px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.09)'}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 64, textAlign: 'center', fontFamily: FONT, fontWeight: 700, fontSize: 46, color: '#EAF2FF'}}>{title}</div>
    <style>{css + `#d-${name} .nodeLabel .n,#d-${name} .nodeLabel .v{color:#FFE3EE;font-weight:700}`}</style>
    <div style={{position: 'absolute', left: box.l, top: box.t, width: box.w, height: box.h}}
      dangerouslySetInnerHTML={{__html: SVG[name].replace('<svg ', '<svg preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%;max-width:none" ')}} />
    {caption ? <div style={{position: 'absolute', left: 0, right: 0, top: 870, textAlign: 'center', opacity: capO, fontFamily: FONT, fontSize: 36, color: '#B9D3FF'}}>{caption}</div> : null}
  </AbsoluteFill>
);
const grad = (t: string) => <span style={{background: 'linear-gradient(90deg,#4F8CFF,#5EC8FF)', WebkitBackgroundClip: 'text', color: 'transparent'}}>{t}</span>;
const nodeCss = (d: string, id: string, o: number) => `#d-${d} [id^="d-${d}-flowchart-${id}-"]{opacity:${o}}`;
const edgeCss = (d: string, id: string, p: number) => `#d-${d} [id^="d-${d}-L_${id}_"]{stroke-dasharray:900;stroke-dashoffset:${900 * (1 - p)};opacity:${p > 0 ? 1 : 0}}`;
const groupCss = (d: string, id: string, o: number) => `#d-${d} #d-${d}-${id}{opacity:${o}}`;

/** B4 · one outside box, three cards, two calls each. */
const B4: React.FC<{f: number; o: number}> = ({f, o}) => {
  const show = (a: number) => ramp(f, a, 12);
  const pBox = show(W('B4', 1, 'box'));
  const css = [
    groupCss('B4', 'CARDS', show(W('B4', 1, 'cards'))),
    nodeCss('B4', 'box', pBox), nodeCss('B4', 'asha', show(W('B4', 1, 'cards'))), nodeCss('B4', 'ravi', show(W('B4', 1, 'cards'))), nodeCss('B4', 'meera', show(W('B4', 1, 'cards'))),
    edgeCss('B4', 'asha_box', ramp(f, W('B4', 1, 'calls'), 18)), edgeCss('B4', 'ravi_box', ramp(f, W('B4', 1, 'every'), 18)), edgeCss('B4', 'meera_box', ramp(f, W('B4', 1, 'same'), 18)),
    `#d-B4 .edgeLabels{opacity:${show(W('B4', 1, 'calls'))}}`,
    `#d-B4 .nodeLabel .n{opacity:${show(W('B4', 2, 'two'))}}`,
    `#d-B4 .nodeLabel .v{opacity:${show(W('B4', 1, 'adds'))}}`,
    `#d-B4 marker path{fill:${PINK} !important;stroke:${PINK} !important}`,
  ].join('\n');
  return <Diagram name="B4" o={o} css={css} title={<>Impure card: {grad('one shared outside variable')}</>}
    caption={<>every call changes the <b style={{color: PINK}}>same</b> outside variable</>} capO={show(W('B4', 2, 'changes'))} />;
};
/** C3 · outside variable (shared) vs local variable (new each call). */
const C3: React.FC<{f: number; o: number}> = ({f, o}) => {
  const show = (a: number) => ramp(f, a, 12);
  const lo = show(W('C3', 1, 'makes'));
  const oo = show(at('C3', 3));
  const css = [
    groupCss('C3', 'LOC', lo), groupCss('C3', 'OUT', Math.max(0.0001, oo)),
    ...['l1', 'lb1'].map((n) => nodeCss('C3', n, show(W('C3', 1, 'first')))), ...['l2', 'lb2'].map((n) => nodeCss('C3', n, show(W('C3', 1, 'second')))),
    nodeCss('C3', 'lr', show(W('C3', 1, 'Both'))),
    edgeCss('C3', 'l1', ramp(f, W('C3', 1, 'first'), 18)), edgeCss('C3', 'l2', ramp(f, W('C3', 1, 'second'), 18)),
    edgeCss('C3', 'lb1', ramp(f, W('C3', 1, 'Both'), 18)), edgeCss('C3', 'lb2', ramp(f, W('C3', 1, 'Both'), 18)),
    ...['o1', 'o2', 'ob'].map((n) => nodeCss('C3', n, show(W('C3', 3, 'Every')))), nodeCss('C3', 'or', show(W('C3', 3, 'different'))),
    edgeCss('C3', 'o1', ramp(f, W('C3', 3, 'Every'), 18)), edgeCss('C3', 'o2', ramp(f, W('C3', 3, 'Every'), 18)), edgeCss('C3', 'ob', ramp(f, W('C3', 3, 'different'), 18)),
  ].join('\n');
  return <Diagram name="C3" o={o} css={css} title={<>Local mutation: {grad('made inside this render')}</>} box={{l: 260, t: 150, w: 1400, h: 700}}
    caption={<>made inside this render = <b style={{color: GREEN}}>safe to change</b></>} capO={show(at('C3', 2))} />;
};
/** Z1 · the summary map. */
const Z1: React.FC<{f: number; o: number}> = ({f, o}) => {
  const show = (a: number) => ramp(f, a, 12);
  const css = [
    nodeCss('Z1', 'S', show(at('Z1', 1))), nodeCss('Z1', 'I', show(W('Z1', 2, 'badge'))), nodeCss('Z1', 'P', show(at('Z1', 2))), nodeCss('Z1', 'E', show(at('Z1B', 1))),
    edgeCss('Z1', 'S_I', ramp(f, W('Z1', 2, 'badge'), 18)), edgeCss('Z1', 'S_P', ramp(f, at('Z1', 2), 18)), edgeCss('Z1', 'P_E', ramp(f, at('Z1B', 1), 18)),
  ].join('\n');
  return <Diagram name="Z1" o={o} css={css} title={<>Why React renders twice: {grad('the whole picture')}</>}
    caption={<>Something runs twice? Ask: <b style={{color: '#FFFFFF'}}>is my component pure?</b></>} capO={show(at('Z1B', 2))} />;
};

const Line: React.FC<{f: number; a: number; children: React.ReactNode; size?: number; color?: string; small?: boolean}> = ({f, a, children, size = 40, color = TEXT, small}) => (
  <div style={{fontSize: small ? 32 : size, lineHeight: 1.35, color: small ? K.dim : color, marginTop: small ? 18 : 26, opacity: fade(f, a, 12), transform: `translateY(${(1 - fade(f, a, 12)) * 10}px)`}}>{children}</div>
);
const Head: React.FC<{children: React.ReactNode; sub?: string}> = ({children, sub}) => (
  <>
    {sub ? <div style={{fontSize: 30, fontWeight: 700, color: BLUE, letterSpacing: 1}}>{sub}</div> : null}
    <div style={{fontSize: 52, fontWeight: 700, color: TEXT, marginTop: sub ? 14 : 0}}>{children}</div>
    <div style={{height: 3, width: 120, background: BLUE, borderRadius: 2, margin: '26px 0 10px'}} />
  </>
);
const code = (t: string) => <span style={{fontFamily: MONO, color: '#FFE3EE'}}>{t}</span>;
const ans = (id: string, b: number, words: [string, number?][], txt: string[]): [number, string][] => words.map(([w, n], i) => [W(id, b, w, n ?? 0), txt[i]]);
type PartSpan = {from: number; to: number; id: string; render: (f: number, o: number) => React.ReactNode};
const Q = (n: number, question: string, answer: string, notes: [number, string][]): PartSpan => ({
  id: `Q${n}`, from: at(`Q${n}`, 0), to: end(`Q${n}`),
  render: (f, o) => <QuestionCard f={f} opacity={o} n={n} of={8} question={question} qAt={at(`Q${n}`, 0)} answer={answer} aAt={at(`Q${n}`, 1)} notes={notes} />,
});
const whole = (id: string, render: PartSpan['render']): PartSpan => ({id, from: at(id, 0), to: end(id), render});
const PARTS: PartSpan[] = [
  whole('A6', (f, o) => <AnswerCard f={f} opacity={o} question="Why does my console log print twice?" qAt={W('A6', 1, 'Why')}
    lines={ans('A6', 2, [['My'], ['development'], ['wants'], ['production'], ["That's"]], [
      'My app runs inside Strict Mode.',
      'In development, Strict Mode makes React call each component two times.',
      'React wants to help me find bugs in my components.',
      'In the production build, React calls each component only once.',
      'So real users never get the extra calls.'])} />),
  whole('B4', (f, o) => <B4 f={f} o={o} />),
  whole('B8', (f, o) => (
    <CardShell opacity={o}>
      <Head sub="Pure function">Two rules</Head>
      <Line f={f} a={at('B8', 1)}>1 · It changes nothing that was already there before the call.</Line>
      <Line f={f} a={W('B8', 1, 'broke')} color={RED}>❌  {code('badgeCount = badgeCount + 1')}  changes an outside variable</Line>
      <Line f={f} a={at('B8', 2)}>2 · Same inputs → same output.</Line>
      <Line f={f} a={at('B8', 3)} color={GREEN}>Pure component: same props and state → same JSX</Line>
      <Line f={f} a={at('B8', 4)} small>Strict Mode calls it twice: two different results = not pure</Line>
    </CardShell>
  )),
  whole('B9', (f, o) => <AnswerCard f={f} opacity={o} question="What is a pure component?" qAt={at('B9', 1)}
    lines={ans('B9', 2, [['Pure'], ['During'], ['example'], ['Strict'], ['If'], ['Then']], [
      'Pure components give the same JSX for the same props and state.',
      'During render, it changes nothing that was already there before the call.',
      'For example, it does not change a variable outside the component.',
      'Strict Mode calls my component two times in development.',
      'If my component is not pure, the two calls can give different results.',
      'Then I can see the bug early.'])} />),
  {id: 'C3', from: at('C3', 1), to: end('C3'), render: (f, o) => <C3 f={f} o={o} />},
  whole('C4', (f, o) => (
    <CardShell opacity={o}>
      <Head>Why React wants pure components</Head>
      <Line f={f} a={at('C4', 0) + 40}>Safe to call many times, in any order</Line>
      <Line f={f} a={at('C4', 1)}>1 · Skip a child when its props did not change (you ask for it with {code('memo')})</Line>
      <Line f={f} a={at('C4', 2)} small>extra detail · stop a render and start it again with new data</Line>
      <Line f={f} a={at('C4', 3)} small>extra detail · run the same component on a server</Line>
      <Line f={f} a={at('C4', 4)} color={AMBER}>All of this needs: the result depends on the inputs alone</Line>
    </CardShell>
  )),
  whole('C5', (f, o) => <AnswerCard f={f} opacity={o} question="Is it okay to change a variable during render?" qAt={at('C5', 1)}
    lines={ans('C5', 2, [['depends'], ['If'], ['This'], ['But'], ['example'], ['Other']], [
      'It depends on where the variable was made.',
      'If I make it inside the same render, I can change it.',
      'This is called local mutation, and the component is still pure.',
      'But I must not change a value that was already there before the render,',
      'for example, a variable outside my component.',
      'Other code can see that variable, and the result can change from call to call.'])} />),
  whole('D6', (f, o) => (
    <CardShell opacity={o}>
      <Head sub="extra detail">Where side effects go</Head>
      <Line f={f} a={at('D6', 0)} color={GREEN}>1 · Event handlers: the first choice</Line>
      <Line f={f} a={W('D6', 0, 'hook')}>2 · {code('useEffect')}: runs after render</Line>
      <Line f={f} a={at('D6', 1)} color={AMBER}>react.dev: {code('useEffect')} is the last choice</Line>
    </CardShell>
  )),
  whole('D7', (f, o) => <AnswerCard f={f} opacity={o} question="Where should I put side effects in React?" qAt={at('D7', 1)}
    lines={ans('D7', 2, [['Side'], ['Usually'], ['Strict'], ['If'], ['Updater']], [
      'Side effects should not run during render.',
      'Usually, I put them in event handlers: React runs them only when the user does something.',
      'Strict Mode does not call event handlers twice.',
      'If no event fits, I can use the useEffect hook, because it runs after render.',
      'Updater functions must be pure, because React calls them during render.'])} />),
  whole('Q0', (f, o) => <TitleOnlyCard f={f} opacity={o} title="Interview questions" sub="Answer each one in your mind first" subAt={at('Q0', 1)} />),
  Q(1, 'Why does my component render two times?', 'Strict Mode, in development.', [
    [W('Q1', 1, 'calls'), 'React calls each component two times, to find components that are not pure.'],
    [W('Q1', 1, 'include'), 'Also twice: updater functions, and the initializer function given to useState.']]),
  Q(2, 'Does Strict Mode run in production?', 'No. Development only.', [
    [W('Q2', 1, 'saw'), 'npm run preview: the production build printed our log once.'],
    [W('Q2', 1, 'slower'), 'Not slower for your users.']]),
  Q(3, 'What is a pure function?', 'Two rules.', [
    [W('Q3', 1, 'They'), '1 · It changes nothing that was already there before the call.'],
    [W('Q3', 1, 'same'), '2 · Same inputs → same output.'],
    [W('Q3', 1, 'React'), 'Pure component: same props and state → same JSX.']]),
  Q(4, 'Can I change a local variable during render?', 'Yes, if it was made in the same render.', [
    [W('Q4', 1, 'badge'), 'Our badge variable starts at zero on every call: local mutation.'],
    [W('Q4', 1, 'But'), 'Not a variable outside your component.']]),
  Q(5, 'Where should side effects go?', 'Event handlers first.', [
    [W('Q5', 1, 'React'), 'React does not run event handlers during render.'],
    [W('Q5', 1, 'If'), 'No event fits? useEffect: the last choice.']]),
  Q(6, 'Why does React want pure components?', 'Safe to call many times, in any order.', [
    [W('Q6', 1, 'skip'), 'Skip a render when the props did not change (memo).'],
    [W('Q6', 1, 'stop'), 'Stop a render and start it again.'],
    [W('Q6', 1, 'All'), 'Safe only when the same inputs give the same result.']]),
  Q(7, 'Should I remove Strict Mode to stop the double render?', 'No. It shows the bug; it is not the bug.', [
    [W('Q7', 1, 'Without'), 'Without Strict Mode, our badges looked right, until one letter changed them.'],
    [W('Q7', 1, 'keep'), 'Keep Strict Mode on, and fix the component.']]),
  Q(8, 'Why does my useEffect run two times?', 'Strict Mode, development only.', [
    [W('Q8', 1, 'first'), 'effect → cleanup → effect again, when the component first appears'],
    [W('Q8', 1, 'checks'), 'It checks that your cleanup works.'],
    [W('Q8', 1, 'production'), 'Production: the effect runs once.']]),
  {id: 'Z1', from: at('Z1', 0), to: end('Z1B'), render: (f, o) => <Z1 f={f} o={o} />},
];
const Parts: React.FC = () => {
  const f = useCurrentFrame();
  const i = PARTS.findIndex((p) => f >= p.from && f < p.to);
  if (i < 0) return null;
  let a = i;
  while (a > 0 && PARTS[a - 1].to >= PARTS[a].from - 1) a--;
  let z = i;
  while (z < PARTS.length - 1 && PARTS[z + 1].from <= PARTS[z].to + 1) z++;
  const p = PARTS[i];
  const last = z === PARTS.length - 1 && PARTS[z].to >= TOTAL - 2; // the video ends on the summary: no fade back
  const bg = Math.min(fade(f, PARTS[a].from, 12), last ? 1 : 1 - fade(f, PARTS[z].to - 14, 14));
  const o = Math.min(fade(f, p.from, 12), last && i === z ? 1 : 1 - fade(f, p.to - 10, 10));
  return (
    <>
      <AbsoluteFill style={{background: K.desk, opacity: bg}} />
      {p.render(f, Math.min(o, bg))}
    </>
  );
};

const Opening: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= end('S1')) return null;
  return (
    <TitleCard
      episode="React interview questions"
      title="Why React renders twice"
      points={['Why your log prints twice', 'What Strict Mode does', 'What a pure component is', 'Where side effects go', 'Interview questions and answers']}
      at={[at('S1', 0), W('S1', 0, 'printed'), W('S1', 2, 'Strict'), W('S1', 2, 'pure'), W('S1', 2, 'side'), W('S1', 2, 'check')]}
      out={end('S1') - 12}
    />
  );
};

const VOICE = 'lessons/E04I/voice.wav';
export const E04I: React.FC = () => {
  const f = useCurrentFrame();
  const lab = labelAt(f);
  return (
    <AbsoluteFill style={{background: K.desk}}>
      {!timing.provisional && <Audio src={staticFile(VOICE)} />}
      {ORDER_SEGS.map((k) => {
        const s = segOf(k);
        return (
          <Sequence key={k} from={s.a} durationInFrames={s.dur} premountFor={30}>
            <SegView k={k} />
          </Sequence>
        );
      })}
      <ReloadPointer />
      <Parts />
      <Opening />
      {lab ? <Label text={lab.text} opacity={lab.opacity} /> : null}
    </AbsoluteFill>
  );
};
export const E04I_TOTAL = TOTAL;
