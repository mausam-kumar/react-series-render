/**
 * E06: the two full-screen diagrams (FORMAT-CODEALONG.md §5; the E01 treatment, 2026-12-24). Each is an idea the code, console
 * and page can't show, built one part per beat of its scene (lessons/E06/script_src.py), in E01's/E02's diagram look
 * (desk background, editor colours; primitives copied, no other episode is imported or changed).
 *   B9D · DG14 EFFECT-LOOP (production/DIAGRAMS.md): the effect sets state → Board renders → a new storage object → Object.is says
 *         "changed" → the effect runs again.
 *   C6D · DG6 TIMELINE: Strict Mode's setup → cleanup → setup, once without a cleanup (2 listeners) and once with (1).
 * Colours (production/DIAGRAMS.md), always with a word: blue = rendered, amber = waiting (asks for a render), red = rebuilt /
 * wrong, green = kept / right, grey = nothing happens.
 * The background is solid for the whole scene; `opacity` (from E06.tsx) is 1 until the speech has ended, so the last part is
 * fully visible for its whole beat. Every text is at least 28 px.
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO, K, fade} from '../../codealong';

const BLUE = K.focusBar;
const GREY = '#6B7280';
const AMBER = '#F59E0B';
const GREEN = '#34D399';
const RED = '#F87171';
const INK = '#E6E9EF';

export type DProps = {f: number; beats: number[]; opacity: number};

const Caption: React.FC<{text: string; o: number; top?: number}> = ({text, o, top = 46}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', fontFamily: FONT, fontSize: 40, fontWeight: 600, color: INK, opacity: o}}>{text}</div>
);

const Arrow: React.FC<{x1: number; y1: number; x2: number; y2: number; o?: number; color?: string}> = ({x1, y1, x2, y2, o = 1, color = '#9AA4B8'}) => {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const hx = (a: number) => x2 - 20 * Math.cos(ang + a);
  const hy = (a: number) => y2 - 20 * Math.sin(ang + a);
  return (
    <g opacity={o}>
      <path d={`M ${x1} ${y1} L ${x2} ${y2}`} fill="none" stroke={color} strokeWidth={5} />
      <path d={`M ${hx(0.5)} ${hy(0.5)} L ${x2} ${y2} L ${hx(-0.5)} ${hy(-0.5)}`} fill="none" stroke={color} strokeWidth={5} />
    </g>
  );
};

const Pill: React.FC<{text: string; color: string; o?: number}> = ({text, color, o = 1}) => (
  <span style={{display: 'inline-block', padding: '4px 16px', borderRadius: 10, border: `3px solid ${color}`, fontFamily: FONT, fontSize: 28, fontWeight: 600, color, opacity: o}}>{text}</span>
);

// =====================================================================================================================
// B9D · DG14 EFFECT-LOOP
// =====================================================================================================================
const W = 560;
const H = 190;
const Node: React.FC<{x: number; y: number; title: string; code?: string; tag?: React.ReactNode; color: string; o: number}> = ({x, y, title, code, tag, color, o}) => (
  <div style={{position: 'absolute', left: x, top: y, width: W, height: H, opacity: o}}>
    <div style={{position: 'absolute', inset: 0, borderRadius: 18, background: '#1B2130', border: `4px solid ${color}`, boxSizing: 'border-box'}} />
    <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10}}>
      <div style={{fontFamily: FONT, fontSize: 38, fontWeight: 700, color: INK}}>{title}</div>
      {code ? <div style={{fontFamily: MONO, fontSize: 32, color: INK}}>{code}</div> : null}
      {tag ?? null}
    </div>
  </div>
);

export const LoopDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p0b = fade(f, t0 + 30, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p3 = fade(f, t3, 12);
  // four stations, clockwise: top, right, bottom, left
  const TOP = {x: 680, y: 140};
  const RIGHT = {x: 1240, y: 445};
  const BOTTOM = {x: 680, y: 750};
  const LEFT = {x: 120, y: 445};
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="Why the effect never stops" o={p0} top={40} />
      <Node x={TOP.x} y={TOP.y} title="the effect runs" code="setSavedAt(new Date())" color={AMBER} o={p0} tag={<Pill text="asks for a render" color={AMBER} />} />
      <Node x={RIGHT.x} y={RIGHT.y} title="Board renders" color={BLUE} o={p0b} />
      <Node x={BOTTOM.x} y={BOTTOM.y} title="a new storage object" code="{ key: 'tasklane-tasks' }" color={RED} o={p1} />
      <Node x={LEFT.x} y={LEFT.y} title="React compares" code="Object.is(old, new)" color={RED} o={p2} tag={<Pill text="false: changed" color={RED} />} />
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        {/* top → right, right → bottom, bottom → left, left → top (the arrow that closes the circle) */}
        <Arrow x1={TOP.x + W} y1={TOP.y + H / 2} x2={RIGHT.x + W / 2} y2={RIGHT.y - 12} o={p0b} />
        <Arrow x1={RIGHT.x + W / 2} y1={RIGHT.y + H} x2={BOTTOM.x + W + 12} y2={BOTTOM.y + H / 2} o={p1} />
        <Arrow x1={BOTTOM.x} y1={BOTTOM.y + H / 2} x2={LEFT.x + W / 2} y2={LEFT.y + H + 12} o={p2} />
        <Arrow x1={LEFT.x + W / 2} y1={LEFT.y} x2={TOP.x - 12} y2={TOP.y + H / 2} o={p2} color={RED} />
      </svg>
      {/* b3: the rule, in the middle of the circle */}
      <div style={{position: 'absolute', left: 700, width: 520, top: 455, textAlign: 'center', opacity: p3}}>
        <div style={{display: 'inline-block', padding: '14px 26px', borderRadius: 24, border: `3px solid ${RED}`, background: 'rgba(248,113,113,0.12)', fontFamily: FONT, fontSize: 34,
          fontWeight: 700, color: '#FFFFFF', lineHeight: 1.3}}>new object every render<br />→ effect every render</div>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// C6D · DG6 TIMELINE: setup → cleanup → setup
// =====================================================================================================================
const COLX = [560, 960, 1360]; // column centres
const CW = 320;
const Cell: React.FC<{cx: number; y: number; text: string; color: string; dashed?: boolean; o: number}> = ({cx, y, text, color, dashed, o}) => (
  <div style={{position: 'absolute', left: cx - CW / 2, top: y, width: CW, height: 120, opacity: o, borderRadius: 16, background: '#1B2130',
    border: `4px ${dashed ? 'dashed' : 'solid'} ${color}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: FONT, fontSize: 36, fontWeight: 600, color: dashed ? '#9AA4B8' : INK}}>{text}</div>
);
const Result: React.FC<{y: number; text: string; sub: string; color: string; o: number}> = ({y, text, sub, color, o}) => (
  <div style={{position: 'absolute', left: 1570, top: y - 10, width: 300, height: 140, opacity: o, borderRadius: 18, border: `4px solid ${color}`,
    background: color === GREEN ? 'rgba(52,211,153,0.14)' : 'rgba(248,113,113,0.14)', boxSizing: 'border-box', display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center', gap: 4}}>
    <div style={{fontFamily: FONT, fontSize: 40, fontWeight: 800, color: '#FFFFFF'}}>{text}</div>
    <div style={{fontFamily: FONT, fontSize: 28, fontWeight: 600, color}}>{sub}</div>
  </div>
);

export const CleanupDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p3 = fade(f, t3, 12);
  const step = 16; // the three cells of a row appear one after another
  const q = (t: number, k: number) => fade(f, t + 4 + k * step, 10);
  const R1 = 380;
  const R2 = 640;
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="Strict Mode, in development: mount, unmount, mount" o={p0} top={46} />
      {/* the axis: setup → cleanup → setup */}
      {['setup', 'cleanup', 'setup'].map((h, i) => (
        <div key={i} style={{position: 'absolute', left: COLX[i] - CW / 2, width: CW, top: 190, textAlign: 'center', fontFamily: MONO, fontSize: 40, fontWeight: 700, color: INK, opacity: p0}}>{h}</div>
      ))}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <Arrow x1={COLX[0] + 90} y1={218} x2={COLX[1] - 110} y2={218} o={p0} />
        <Arrow x1={COLX[1] + 110} y1={218} x2={COLX[2] - 90} y2={218} o={p0} />
      </svg>
      <div style={{position: 'absolute', left: 60, top: R1 + 38, width: 300, fontFamily: FONT, fontSize: 36, fontWeight: 700, color: INK, opacity: p1}}>no cleanup</div>
      <Cell cx={COLX[0]} y={R1} text="+1 listener" color={BLUE} o={p1 * q(t1, 0)} />
      <Cell cx={COLX[1]} y={R1} text="nothing" color={GREY} dashed o={p1 * q(t1, 1)} />
      <Cell cx={COLX[2]} y={R1} text="+1 listener" color={BLUE} o={p1 * q(t1, 2)} />
      <Result y={R1} text="2 listeners" sub="one key, two toggles" color={RED} o={q(t1, 3)} />
      <div style={{position: 'absolute', left: 60, top: R2 + 38, width: 300, fontFamily: FONT, fontSize: 36, fontWeight: 700, color: INK, opacity: p2}}>with cleanup</div>
      <Cell cx={COLX[0]} y={R2} text="+1 listener" color={BLUE} o={p2 * q(t2, 0)} />
      <Cell cx={COLX[1]} y={R2} text="−1 listener" color={GREEN} o={p2 * q(t2, 1)} />
      <Cell cx={COLX[2]} y={R2} text="+1 listener" color={BLUE} o={p2 * q(t2, 2)} />
      <Result y={R2} text="1 listener" sub="one key, one toggle" color={GREEN} o={q(t2, 3)} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 880, textAlign: 'center', opacity: p3}}>
        <div style={{display: 'inline-block', padding: '12px 34px', borderRadius: 40, border: `3px solid ${GREEN}`, background: 'rgba(52,211,153,0.12)', fontFamily: FONT, fontSize: 38,
          fontWeight: 700, color: '#FFFFFF'}}>cleanup undoes setup → the double run does no harm</div>
      </div>
    </AbsoluteFill>
  );
};
