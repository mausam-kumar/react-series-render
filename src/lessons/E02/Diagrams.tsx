/**
 * E02: the two full-screen diagrams (FORMAT-CODEALONG.md §5; the E01 treatment, 2026-12-24). Each is an idea the code, console
 * and page can't show, built one part per beat of its scene (lessons/E02/script_src.py), in E01's diagram look
 * (video/src/lessons/E01/Diagrams.tsx: desk background, editor colours; primitives copied, E01 is not imported or changed).
 *   A8D · DG11 SNAPSHOT-STRIP: Render 1 (likes = 0, its handler sees 0) → the click asks for a new render (amber, waiting) →
 *         Render 2 (likes = 1, a new handler that sees 1); Render 1 goes grey and keeps its 0.
 *   C8D · DG12 UPDATE-QUEUE: three `likes + 1` entries ("replace with 1") → 0, 1, 1, 1 = 1; three `l => l + 1` → 1, 2, 3, 4 = 4;
 *         one pass, one render.
 * Colours (production/DIAGRAMS.md), always with a word: blue = rendered, grey = old / inactive, amber = waiting, green = result.
 * The background is solid for the whole scene; `opacity` (from E02.tsx) is 1 until the speech has ended, so the last part is
 * fully visible for its whole beat.
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO, K, fade} from '../../codealong';

const BLUE = K.focusBar;
const GREY = '#6B7280';
const AMBER = '#F59E0B';
const GREEN = '#34D399';
const INK = '#E6E9EF';

export type DProps = {f: number; beats: number[]; opacity: number};

const Caption: React.FC<{text: string; o: number; top?: number}> = ({text, o, top = 46}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', fontFamily: FONT, fontSize: 40, fontWeight: 600, color: INK, opacity: o}}>{text}</div>
);

const Arrow: React.FC<{x1: number; y1: number; x2: number; y2: number; o?: number; color?: string; dashed?: boolean}> = ({x1, y1, x2, y2, o = 1, color = '#9AA4B8', dashed}) => {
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

// =====================================================================================================================
// A8D · DG11 SNAPSHOT-STRIP
// =====================================================================================================================
const RenderCard: React.FC<{x: number; y: number; title: string; likes: number; o: number; old: number; tag?: string; tagO?: number; lit: number}> = ({
  x, y, title, likes, o, old, tag, tagO = 0, lit}) => {
  const W = 620, H = 470;
  const border = old > 0.5 ? GREY : lit > 0.5 ? BLUE : 'rgba(255,255,255,0.28)';
  return (
    <div style={{position: 'absolute', left: x, top: y, width: W, height: H, opacity: o * (1 - 0.2 * old)}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: 18, background: '#1B2130', border: `4px ${old > 0.5 ? 'dashed' : 'solid'} ${border}`, boxSizing: 'border-box',
        boxShadow: lit > 0.5 && old < 0.5 ? `0 0 0 8px rgba(79,140,255,${0.18 * lit})` : undefined}} />
      <div style={{position: 'absolute', left: 36, top: 26, fontFamily: FONT, fontSize: 38, fontWeight: 700, color: INK}}>{title}</div>
      <div style={{position: 'absolute', left: 36, top: 84, fontFamily: FONT, fontSize: 28, color: old > 0.5 ? '#9AA4B8' : lit > 0.5 ? BLUE : K.dim, fontWeight: 600}}>
        {old > 0.5 ? 'old render' : 'a call of Panel'}
      </div>
      <div style={{position: 'absolute', left: 36, top: 150, fontFamily: MONO, fontSize: 56, color: INK}}>
        <span style={{color: K.attr ?? INK}}>likes</span> = <span style={{fontWeight: 700}}>{likes}</span>
      </div>
      {tag ? (
        <div style={{position: 'absolute', left: 380, top: 160, padding: '4px 16px', borderRadius: 10, border: `3px solid ${GREY}`, fontFamily: FONT, fontSize: 28, fontWeight: 600,
          color: '#C9CED8', opacity: tagO}}>{tag}</div>
      ) : null}
      <div style={{position: 'absolute', left: 36, right: 36, top: 270, height: 150, borderRadius: 14, border: '3px solid rgba(255,255,255,0.28)', background: '#232A3A',
        display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: 30}}>
        <div style={{fontFamily: MONO, fontSize: 40, color: K.fn ?? INK}}>handleLike</div>
        <div style={{fontFamily: FONT, fontSize: 32, color: K.dim, marginTop: 6}}>sees <span style={{fontFamily: MONO, color: INK}}>likes = {likes}</span></div>
      </div>
    </div>
  );
};

export const SnapshotDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p3 = fade(f, t3, 12);
  const C1 = {x: 140, y: 230};
  const C2 = {x: 1160, y: 230};
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="Each render is its own call of Panel" o={p0} />
      <RenderCard x={C1.x} y={C1.y} title="Render 1" likes={0} o={p0} old={p2} lit={p0} tag="still 0" tagO={p1} />
      {/* b1: the click on the handler, and the request it makes (amber: waiting for React) */}
      <div style={{position: 'absolute', left: C1.x + 520, top: C1.y + 300, fontSize: 54, opacity: p1}}>
        <svg width={48} height={56} viewBox="0 0 24 28">
          <path d="M2 2 L2 22 L7.5 17 L11 25 L14.5 23.5 L11 16 L18 16 Z" fill="#FFF" stroke="#000" strokeWidth={1.6} strokeLinejoin="round" />
        </svg>
      </div>
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <Arrow x1={C1.x + 600} y1={C1.y + 345} x2={C2.x - 10} y2={C1.y + 345} o={p1} color={AMBER} dashed />
      </svg>
      <div style={{position: 'absolute', left: C1.x + 640, width: 360, top: C1.y + 200, textAlign: 'center', opacity: p1}}>
        <div style={{display: 'inline-block', padding: '8px 18px', borderRadius: 12, border: `3px solid ${AMBER}`, background: 'rgba(245,158,11,0.14)', fontFamily: MONO, fontSize: 36, color: INK}}>setLikes(1)</div>
      </div>
      <div style={{position: 'absolute', left: C1.x + 640, width: 360, top: C1.y + 380, textAlign: 'center', fontFamily: FONT, fontSize: 30, fontWeight: 600, color: AMBER, opacity: p1}}>
        asks for a new render
      </div>
      {/* b2: the new render, with its own value and a new handler */}
      <RenderCard x={C2.x} y={C2.y} title="Render 2" likes={1} o={p2} old={0} lit={p2} />
      {/* b3: the rule */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 800, textAlign: 'center', opacity: p3}}>
        <div style={{display: 'inline-block', padding: '12px 34px', borderRadius: 40, border: `3px solid ${BLUE}`, background: 'rgba(79,140,255,0.14)', fontFamily: FONT, fontSize: 40,
          fontWeight: 700, color: '#FFFFFF'}}>each render keeps its own likes</div>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// C8D · DG12 UPDATE-QUEUE
// =====================================================================================================================
const Entry: React.FC<{x: number; y: number; code: string; note?: string; o: number; done: number}> = ({x, y, code, note, o, done}) => (
  <div style={{position: 'absolute', left: x, top: y, width: 300, height: 130, opacity: o}}>
    <div style={{position: 'absolute', inset: 0, borderRadius: 14, background: '#1B2130', border: `3px solid ${done > 0.5 ? BLUE : 'rgba(255,255,255,0.28)'}`, boxSizing: 'border-box'}} />
    <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{fontFamily: MONO, fontSize: 38, color: INK}}>{code}</div>
      {note ? <div style={{fontFamily: FONT, fontSize: 28, color: K.dim, marginTop: 6}}>{note}</div> : null}
    </div>
  </div>
);

const Value: React.FC<{x: number; y: number; v: number; o: number; strong?: boolean}> = ({x, y, v, o, strong}) => (
  <div style={{position: 'absolute', left: x - 40, top: y, width: 80, height: 70, borderRadius: 35, display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: strong ? 'rgba(52,211,153,0.18)' : '#232A3A', border: `3px solid ${strong ? GREEN : '#9AA4B8'}`, fontFamily: MONO, fontSize: 40, fontWeight: 700, color: '#FFFFFF', opacity: o}}>{v}</div>
);

export const QueueDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p3 = fade(f, t3, 12);
  const X0 = 140; // the start value
  const EX = (i: number) => 330 + i * 360; // entries
  const RX = 1460; // the result
  const row = (y: number, title: string, code: string, note: string | undefined, vals: number[], t: number) => {
    const step = 14; // frames between steps
    const vo = (k: number) => (t === undefined ? 0 : fade(f, t + 6 + k * step, 8));
    return (
      <>
        <div style={{position: 'absolute', left: X0 - 40, top: y - 64, fontFamily: MONO, fontSize: 34, color: K.dim, opacity: p0}}>{title}</div>
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
          {[0, 1, 2].map((i) => <Arrow key={i} x1={i === 0 ? X0 + 44 : EX(i - 1) + 300} y1={y + 65} x2={EX(i) - 8} y2={y + 65} o={p0} />)}
          <Arrow x1={EX(2) + 300} y1={y + 65} x2={RX - 8} y2={y + 65} o={p0} />
        </svg>
        <Value x={X0} y={y + 30} v={vals[0]} o={p0 * Math.max(0.35, vo(0))} />
        {[0, 1, 2].map((i) => (
          <React.Fragment key={i}>
            <Entry x={EX(i)} y={y} code={code} note={note} o={p0} done={vo(i + 1)} />
            <Value x={EX(i) + 150} y={y + 150} v={vals[i + 1]} o={vo(i + 1)} />
          </React.Fragment>
        ))}
        <div style={{position: 'absolute', left: RX, top: y + 18, width: 230, height: 94, borderRadius: 16, border: `4px solid ${GREEN}`, background: 'rgba(52,211,153,0.16)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontSize: 50, fontWeight: 700, color: '#FFFFFF', opacity: vo(4)}}>= {vals[3]}</div>
      </>
    );
  };
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="One click on +3: the queue, in order" o={p0} />
      {row(230, 'setLikes(likes + 1) ×3   ·   likes was 0', 'likes + 1', 'replace with 1', [0, 1, 1, 1], t1)}
      {row(590, 'setLikes(l => l + 1) ×3   ·   likes was 1', 'l => l + 1', 'adds 1', [1, 2, 3, 4], t2)}
      <div style={{position: 'absolute', left: 0, right: 0, top: 930, textAlign: 'center', opacity: p3}}>
        <div style={{display: 'inline-block', padding: '12px 34px', borderRadius: 40, border: `3px solid ${BLUE}`, background: 'rgba(79,140,255,0.14)', fontFamily: FONT, fontSize: 38,
          fontWeight: 700, color: '#FFFFFF'}}>one pass · one render · after the handler</div>
      </div>
    </AbsoluteFill>
  );
};
