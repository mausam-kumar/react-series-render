/**
 * E07: the three full-screen diagrams (FORMAT-CODEALONG.md §5; the E01 treatment, 2026-12-24). Each is an idea the code, console
 * and page can't show, built one part per beat of its scene (lessons/E07/script_src.py), in E01/E02's diagram look
 * (video/src/lessons/E02/Diagrams.tsx: desk background, editor colours; primitives copied, E01/E02 are not imported or changed).
 *   B3D · DG6 TIMELINE: time runs left to right. Home's request (1.5 s) and Work's (0.1 → 0.6 s); Work's answer shows Work's
 *         tasks (green, correct), then Home's late answer replaces them (red, wrong board). "asked: Home, Work · answered: Work, Home".
 *   C2D · ABORT-SIGNAL (new): AbortController with its signal → the request listens (amber, waiting) → abort(): the signal
 *         fires, the request stops and rejects with AbortError (red) → a real fetch takes { signal }; our fake server listens itself.
 *   D7D · SHARED-CACHE (new): Board and BoardSummary each ask the server and keep their own copy (4 vs 3 tasks, red) → below,
 *         both read ONE cache (green, one saved copy), and only the cache asks the server.
 * Colours (production/DIAGRAMS.md), always with a word: amber = waiting, green = correct / kept, red = wrong / cancelled,
 * grey = old, blue = the focus colour. The background is solid for the whole scene; `opacity` (from E07.tsx) is 1 until the speech
 * has ended, so the last part is fully visible for its whole beat. Smallest text 28 px.
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO, K, fade} from '../../codealong';

const BLUE = K.focusBar;
const GREY = '#9AA4B8';
const AMBER = '#F59E0B';
const GREEN = '#34D399';
const RED = '#F87171';
const INK = '#E6E9EF';
const CARD = '#1B2130';

export type DProps = {f: number; beats: number[]; opacity: number};

const Caption: React.FC<{text: string; o: number; top?: number}> = ({text, o, top = 46}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', fontFamily: FONT, fontSize: 40, fontWeight: 600, color: INK, opacity: o}}>{text}</div>
);

const Arrow: React.FC<{x1: number; y1: number; x2: number; y2: number; o?: number; color?: string; dashed?: boolean}> = ({x1, y1, x2, y2, o = 1, color = GREY, dashed}) => {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const hx = (a: number) => x2 - 20 * Math.cos(ang + a);
  const hy = (a: number) => y2 - 20 * Math.sin(ang + a);
  return (
    <g opacity={o}>
      <path d={`M ${x1} ${y1} L ${x2} ${y2}`} fill="none" stroke={color} strokeWidth={5} strokeDasharray={dashed ? '14 10' : undefined} />
      <path d={`M ${hx(0.5)} ${hy(0.5)} L ${x2} ${y2} L ${hx(-0.5)} ${hy(-0.5)}`} fill="none" stroke={color} strokeWidth={5} />
    </g>
  );
};

const Pill: React.FC<{text: React.ReactNode; o: number; top: number; color?: string; mono?: boolean; size?: number}> = ({text, o, top, color = BLUE, mono, size = 38}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', opacity: o}}>
    <div style={{display: 'inline-block', padding: '12px 34px', borderRadius: 40, border: `3px solid ${color}`, background: 'rgba(79,140,255,0.14)', fontFamily: mono ? MONO : FONT,
      fontSize: size, fontWeight: 700, color: '#FFFFFF'}}>{text}</div>
  </div>
);

/** A labelled box; `tone` sets the border (and a soft fill). */
const Box: React.FC<{x: number; y: number; w: number; h: number; o: number; tone?: string; children: React.ReactNode}> = ({x, y, w, h, o, tone = 'rgba(255,255,255,0.28)', children}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, opacity: o, borderRadius: 16, background: CARD, border: `4px solid ${tone}`, boxSizing: 'border-box',
    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8}}>{children}</div>
);

const Tag: React.FC<{text: string; color: string; size?: number}> = ({text, color, size = 30}) => (
  <div style={{fontFamily: FONT, fontSize: size, fontWeight: 700, color}}>{text}</div>
);

// =====================================================================================================================
// B3D · DG6 TIMELINE (the race)
// =====================================================================================================================
export const TimelineDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p3 = fade(f, t3, 12);
  const X0 = 330; // 0 s
  const PX = 640; // px per second
  const xs = (s: number) => X0 + s * PX;
  const grow = (t: number, from: number, to: number) => from + (to - from) * fade(f, t, 24); // a bar that grows over 0.8 s
  const HOME_Y = 230, WORK_Y = 380, SCREEN_Y = 560, AXIS_Y = 800;
  const bar = (y: number, s0: number, s1: number, t: number, label: string, color: string, o: number) => (
    <div style={{position: 'absolute', left: xs(s0), top: y, width: grow(t, 0, (s1 - s0) * PX), height: 84, borderRadius: 14, background: `${color}33`, border: `4px solid ${color}`,
      boxSizing: 'border-box', opacity: o, overflow: 'hidden', display: 'flex', alignItems: 'center', paddingLeft: 20, fontFamily: FONT, fontSize: 32, fontWeight: 700, color: '#FFFFFF',
      whiteSpace: 'nowrap'}}>{label}</div>
  );
  const rowLabel = (y: number, text: string, o: number) => (
    <div style={{position: 'absolute', left: 60, width: 240, top: y + 20, fontFamily: FONT, fontSize: 36, fontWeight: 700, color: INK, opacity: o}}>{text}</div>
  );
  const screenCard = (cx: number, title: string, note: string, color: string, o: number, dim = 0) => (
    <div style={{position: 'absolute', left: cx - 170, top: SCREEN_Y, width: 340, height: 130, borderRadius: 16, background: CARD, border: `4px solid ${dim > 0.5 ? GREY : color}`,
      boxSizing: 'border-box', opacity: o * (1 - 0.3 * dim), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{fontFamily: FONT, fontSize: 36, fontWeight: 700, color: '#FFFFFF'}}>{title}</div>
      <div style={{fontFamily: FONT, fontSize: 30, fontWeight: 700, color: dim > 0.5 ? GREY : color}}>{dim > 0.5 ? 'replaced' : note}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="Two requests, answered out of order" o={p0} />
      {rowLabel(HOME_Y, 'Home', p0)}
      {rowLabel(WORK_Y, 'Work', p1)}
      {rowLabel(SCREEN_Y + 24, 'On screen', p1)}
      {bar(HOME_Y, 0, 1.5, t0 + 6, 'Home · 1.5 s', AMBER, p0)}
      {bar(WORK_Y, 0.1, 0.6, t1 + 6, 'Work · 0.5 s', BLUE, p1)}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        {/* the time axis */}
        <Arrow x1={X0 - 10} y1={AXIS_Y} x2={xs(2.05)} y2={AXIS_Y} o={p0} />
        {[0, 0.5, 1, 1.5, 2].map((s) => <path key={s} d={`M ${xs(s)} ${AXIS_Y - 12} L ${xs(s)} ${AXIS_Y + 12}`} stroke={GREY} strokeWidth={4} opacity={p0} />)}
        {/* the answers going to the screen */}
        <Arrow x1={xs(0.6)} y1={WORK_Y + 88} x2={xs(0.6)} y2={SCREEN_Y - 8} o={fade(f, t1 + 24, 10)} color={GREEN} />
        <Arrow x1={xs(1.5)} y1={HOME_Y + 88} x2={xs(1.5)} y2={SCREEN_Y - 8} o={p2} color={RED} />
      </svg>
      {[0, 0.5, 1, 1.5, 2].map((s) => (
        <div key={s} style={{position: 'absolute', left: xs(s) - 60, width: 120, top: AXIS_Y + 22, textAlign: 'center', fontFamily: MONO, fontSize: 30, color: GREY, opacity: p0}}>{s} s</div>
      ))}
      {screenCard(xs(0.6), "Work's tasks", 'correct', GREEN, fade(f, t1 + 30, 10), p2)}
      {screenCard(xs(1.5), "Home's tasks", 'wrong board', RED, p2)}
      <Pill o={p3} top={930} text="asked: Home, Work   ·   answered: Work, Home" />
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// C2D · ABORT-SIGNAL
// =====================================================================================================================
export const AbortDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p3 = fade(f, t3, 12);
  const fired = p2 > 0.5;
  const C = {x: 150, y: 300, w: 620, h: 300}; // the controller
  const S = {x: C.x + 330, y: C.y + 170, w: 250, h: 96}; // its signal
  const Q = {x: 1090, y: 330, w: 680, h: 240}; // the request
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="An abort controller cancels a request" o={p0} />
      {/* the controller and its signal */}
      <div style={{position: 'absolute', left: C.x, top: C.y, width: C.w, height: C.h, opacity: p0, borderRadius: 18, background: CARD, border: `4px solid ${BLUE}`, boxSizing: 'border-box'}}>
        <div style={{position: 'absolute', left: 36, top: 30, fontFamily: MONO, fontSize: 44, color: '#FFFFFF'}}>AbortController</div>
        <div style={{position: 'absolute', left: 36, top: 100, fontFamily: FONT, fontSize: 30, color: K.dim}}>one per run of the effect</div>
      </div>
      <div style={{position: 'absolute', left: S.x, top: S.y, width: S.w, height: S.h, opacity: p0, borderRadius: 14, boxSizing: 'border-box',
        border: `4px solid ${fired ? RED : 'rgba(255,255,255,0.4)'}`, background: fired ? 'rgba(248,113,113,0.22)' : '#232A3A',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
        <div style={{fontFamily: MONO, fontSize: 36, color: '#FFFFFF'}}>signal</div>
        {fired ? <div style={{fontFamily: FONT, fontSize: 28, fontWeight: 700, color: RED}}>fired</div> : null}
      </div>
      {/* b2: abort() on the controller */}
      <div style={{position: 'absolute', left: C.x + 40, top: C.y - 130, opacity: p2, padding: '10px 24px', borderRadius: 12, border: `3px solid ${RED}`, background: 'rgba(248,113,113,0.16)',
        fontFamily: MONO, fontSize: 38, color: '#FFFFFF'}}>controller.abort()</div>
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <Arrow x1={C.x + 200} y1={C.y - 56} x2={C.x + 200} y2={C.y - 6} o={p2} color={RED} />
        {/* b1: the request listens to the signal */}
        <Arrow x1={S.x + S.w + 6} y1={S.y + S.h / 2} x2={Q.x - 8} y2={S.y + S.h / 2} o={p1} color={fired ? RED : AMBER} dashed={!fired} />
      </svg>
      <div style={{position: 'absolute', left: S.x + S.w + 40, width: Q.x - S.x - S.w - 80, top: S.y + S.h / 2 + 18, textAlign: 'center', fontFamily: FONT, fontSize: 30, fontWeight: 600,
        color: fired ? RED : AMBER, opacity: p1}}>{fired ? 'stop!' : 'listens'}</div>
      {/* the request */}
      <div style={{position: 'absolute', left: Q.x, top: Q.y, width: Q.w, height: Q.h, opacity: p1, borderRadius: 18, background: CARD, boxSizing: 'border-box',
        border: `4px solid ${fired ? RED : AMBER}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14}}>
        <div style={{fontFamily: MONO, fontSize: 36, color: '#FFFFFF'}}>fetchTasks(boardId, signal)</div>
        <Tag text={fired ? 'cancelled · rejects with AbortError' : 'waiting for the server…'} color={fired ? RED : AMBER} size={32} />
      </div>
      {/* b3: how a real fetch and our fake server listen */}
      <div style={{position: 'absolute', left: Q.x, width: Q.w, top: Q.y + Q.h + 40, opacity: p3, fontFamily: FONT, fontSize: 30, color: K.dim, lineHeight: 1.6, textAlign: 'center'}}>
        a real fetch: <span style={{fontFamily: MONO, color: '#FFFFFF'}}>fetch(url, {'{'} signal {'}'})</span>
        <br />
        our fake server: <span style={{fontFamily: MONO, color: '#FFFFFF'}}>signal.onabort</span>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// D7D · SHARED-CACHE
// =====================================================================================================================
export const CacheDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p3 = fade(f, t3, 12);
  const comp = (x: number, y: number, name: string, o: number, copy?: string, copyO = 0) => (
    <div style={{position: 'absolute', left: x, top: y, width: 600, height: 110, opacity: o, borderRadius: 16, background: CARD, border: '4px solid rgba(255,255,255,0.28)',
      boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 26px'}}>
      <div style={{fontFamily: MONO, fontSize: 38, color: '#FFFFFF'}}>{name}</div>
      {copy ? (
        <div style={{opacity: copyO, padding: '6px 16px', borderRadius: 10, border: `3px solid ${RED}`, background: 'rgba(248,113,113,0.16)', fontFamily: FONT, fontSize: 30, fontWeight: 700,
          color: '#FFFFFF'}}>copy: {copy}</div>
      ) : null}
    </div>
  );
  const server = (y: number, o: number) => (
    <Box x={1480} y={y} w={300} h={120} o={o}>
      <div style={{fontFamily: FONT, fontSize: 38, fontWeight: 700, color: '#FFFFFF'}}>server</div>
    </Box>
  );
  // top: now (two requests, two copies) · bottom: with a shared cache
  const T1 = 170, T2 = 330, B1 = 640, B2 = 800;
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="Server data: two copies, or one shared cache" o={p0} top={40} />
      <div style={{position: 'absolute', left: 120, top: T1 - 4, fontFamily: FONT, fontSize: 30, fontWeight: 700, color: K.dim, opacity: p0, transform: 'translateY(-44px)'}}>now</div>
      {comp(120, T1, 'Board', p0, '4 tasks', p1)}
      {comp(120, T2, 'BoardSummary', p0, '3 tasks', p1)}
      {server(T1 + 85, p0)}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <Arrow x1={726} y1={T1 + 55} x2={1472} y2={T1 + 120} o={p0} />
        <Arrow x1={726} y1={T2 + 55} x2={1472} y2={T1 + 170} o={p0} />
      </svg>
      <div style={{position: 'absolute', left: 800, width: 560, top: T2 + 120, textAlign: 'center', fontFamily: FONT, fontSize: 32, fontWeight: 700, color: RED, opacity: p1}}>
        two requests · two copies disagree
      </div>
      {/* b2: the shared cache */}
      <div style={{position: 'absolute', left: 120, right: 120, top: 560, height: 3, background: 'rgba(255,255,255,0.18)', opacity: p2}} />
      <div style={{position: 'absolute', left: 120, top: B1 - 48, fontFamily: FONT, fontSize: 30, fontWeight: 700, color: K.dim, opacity: p2}}>with a shared cache</div>
      {comp(120, B1, 'Board', p2)}
      {comp(120, B2, 'BoardSummary', p2)}
      <Box x={880} y={B1 + 60} w={420} h={150} o={p2} tone={GREEN}>
        <div style={{fontFamily: FONT, fontSize: 38, fontWeight: 700, color: '#FFFFFF'}}>cache</div>
        <Tag text="one saved copy" color={GREEN} />
      </Box>
      {server(B1 + 75, p2)}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <Arrow x1={726} y1={B1 + 55} x2={872} y2={B1 + 110} o={p2} />
        <Arrow x1={726} y1={B2 + 55} x2={872} y2={B1 + 160} o={p2} />
        <Arrow x1={1306} y1={B1 + 135} x2={1472} y2={B1 + 135} o={p2} />
      </svg>
      <div style={{position: 'absolute', left: 740, width: 700, top: B1 + 230, textAlign: 'center', fontFamily: FONT, fontSize: 30, color: K.dim, opacity: p3}}>
        for example <span style={{color: '#FFFFFF', fontWeight: 700}}>TanStack Query</span> · Part 6
      </div>
    </AbsoluteFill>
  );
};
