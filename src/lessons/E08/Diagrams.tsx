/**
 * E08: the three full-screen diagrams (FORMAT-CODEALONG.md §5). Each is an idea the code, console and page can't show, built
 * one part per beat of its scene (lessons/E08/script_src.py), in E07's diagram look (primitives copied from
 * video/src/lessons/E07/Diagrams.tsx; E07 is not imported or changed).
 *   A8D · DG-RENDERS: one letter with the effect = render (old count, red) → effect sets the count (amber) → render again
 *         (green); calculated = one render, right the first time (green).
 *   B12D · DG-WHY: what a "save when tasks change" effect sees: three causes (starts empty, server answered, user added a task)
 *         all arrive as "tasks changed"; the first two are not user changes (red). A click handler knows why (green).
 *   C7D · DG-EFFECT-EVENT: boardId → the effect runs again (green); hideDone → no reason to run again (red, crossed); the read
 *         moves into an effect event inside the effect, which reads hideDone's latest value (blue, dashed).
 * Colours (production/DIAGRAMS.md), always with a word: amber = one more step, green = right / kept, red = wrong, blue = the
 * focus colour. The background is solid for the whole scene; `opacity` (from E08.tsx) is 1 until the speech has ended, so the
 * last part is fully visible for its whole beat. Smallest text 28 px.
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

/** A labelled box; `tone` sets the border (and a soft fill). */
const Box: React.FC<{x: number; y: number; w: number; h: number; o: number; tone?: string; children: React.ReactNode}> = ({x, y, w, h, o, tone = 'rgba(255,255,255,0.28)', children}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, opacity: o, borderRadius: 16, background: CARD, border: `4px solid ${tone}`, boxSizing: 'border-box',
    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8}}>{children}</div>
);

const Tag: React.FC<{text: string; color: string; size?: number}> = ({text, color, size = 30}) => (
  <div style={{fontFamily: FONT, fontSize: size, fontWeight: 700, color}}>{text}</div>
);

/** A step box: a title line and a coloured note. */
const Step: React.FC<{x: number; y: number; w?: number; h?: number; o: number; title: React.ReactNode; note?: string; tone: string; mono?: boolean}> = ({x, y, w = 360, h = 150, o, title, note, tone, mono}) => (
  <Box x={x} y={y} w={w} h={h} o={o} tone={tone}>
    <div style={{fontFamily: mono ? MONO : FONT, fontSize: mono ? 34 : 36, fontWeight: 700, color: '#FFFFFF', textAlign: 'center'}}>{title}</div>
    {note ? <Tag text={note} color={tone} /> : null}
  </Box>
);

const RowLabel: React.FC<{y: number; text: string; o: number}> = ({y, text, o}) => (
  <div style={{position: 'absolute', left: 120, top: y, fontFamily: FONT, fontSize: 32, fontWeight: 700, color: K.dim, opacity: o}}>{text}</div>
);

// =====================================================================================================================
// A8D · DG-RENDERS (one letter: the effect version renders twice, the first time with the old count)
// =====================================================================================================================
export const RendersDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p3 = fade(f, t3, 12);
  const X = [120, 560, 1000, 1440];
  const Y1 = 250, Y2 = 690, H = 150, W = 360;
  const arrow = (i: number, y: number, o: number) => <Arrow x1={X[i] + W + 8} y1={y + H / 2} x2={X[i + 1] - 10} y2={y + H / 2} o={o} />;
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="One letter typed in the filter" o={p0} />
      <RowLabel y={Y1 - 52} text="with the effect" o={p0} />
      <Step x={X[0]} y={Y1} o={p0} title="type w" tone="rgba(255,255,255,0.28)" />
      <Step x={X[1]} y={Y1} o={p0} title="render · count 3" note="old value" tone={RED} />
      <Step x={X[2]} y={Y1} o={p1} title="effect · set count 1" note="one more step" tone={AMBER} />
      <Step x={X[3]} y={Y1} o={p2} title="render · count 1" note="right" tone={GREEN} />
      <div style={{position: 'absolute', left: 120, right: 120, top: 560, height: 3, background: 'rgba(255,255,255,0.18)', opacity: p3}} />
      <RowLabel y={Y2 - 52} text="calculated during render" o={p3} />
      <Step x={X[0]} y={Y2} o={p3} title="type w" tone="rgba(255,255,255,0.28)" />
      <Step x={X[1]} y={Y2} w={W + 160} o={p3} title="render · count 1" note="right the first time" tone={GREEN} />
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        {arrow(0, Y1, p0)}
        {arrow(1, Y1, p1)}
        {arrow(2, Y1, p2)}
        {arrow(0, Y2, p3)}
      </svg>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// B12D · DG-WHY (a save effect only sees "tasks changed"; a click handler knows why)
// =====================================================================================================================
export const WhyDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  // the three causes appear one after another within beat 1 (about 1.5 s apart)
  const c = [fade(f, t1, 12), fade(f, t1 + 45, 12), fade(f, t1 + 90, 12)];
  const red = fade(f, t1 + 140, 12);
  const E = {x: 1140, y: 250, w: 660, h: 200};
  const L = {x: 120, w: 560, h: 104};
  const ys = [170, 300, 430];
  const causes = ['starts empty', 'server answered', 'user added a task'];
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="What the save effect sees" o={p0} />
      <Box x={E.x} y={E.y} w={E.w} h={E.h} o={p0} tone={AMBER}>
        <div style={{fontFamily: MONO, fontSize: 38, color: '#FFFFFF'}}>useEffect</div>
        <Tag text="tasks changed → save" color={AMBER} size={34} />
      </Box>
      {causes.map((t, i) => (
        <Box key={t} x={L.x} y={ys[i]} w={L.w} h={L.h} o={c[i]} tone={i < 2 && red > 0.5 ? RED : 'rgba(255,255,255,0.28)'}>
          <div style={{fontFamily: FONT, fontSize: 34, fontWeight: 700, color: '#FFFFFF'}}>{t}</div>
          {i < 2 ? <div style={{opacity: red}}><Tag text="not a user change" color={RED} size={28} /></div> : null}
        </Box>
      ))}
      <div style={{position: 'absolute', left: 120, right: 120, top: 640, height: 3, background: 'rgba(255,255,255,0.18)', opacity: p2}} />
      <Step x={120} y={720} w={560} h={130} o={p2} title="click Add" tone="rgba(255,255,255,0.28)" />
      <Step x={E.x} y={705} w={E.w} h={160} o={p2} title={<span style={{fontFamily: MONO}}>handleAdd: save</span>} note="knows why" tone={GREEN} />
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        {ys.map((y, i) => <Arrow key={y} x1={L.x + L.w + 8} y1={y + L.h / 2} x2={E.x - 10} y2={E.y + 60 + i * 40} o={c[i]} color={i < 2 && red > 0.5 ? RED : GREY} />)}
        <Arrow x1={688} y1={785} x2={E.x - 10} y2={785} o={p2} color={GREEN} />
      </svg>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// C7D · DG-EFFECT-EVENT (what the effect syncs with vs a value it only reads)
// =====================================================================================================================
export const EffectEventDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const EF = {x: 820, y: 200, w: 980, h: 600};
  const IN = {x: 900, y: 500, w: 820, h: 220};
  const BID = {x: 120, y: 250, w: 420, h: 120};
  const HD = {x: 120, y: 560, w: 420, h: 120};
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="What the effect syncs with, and what it only reads" o={p0} />
      <div style={{position: 'absolute', left: EF.x, top: EF.y, width: EF.w, height: EF.h, opacity: p0, borderRadius: 18, background: CARD, border: `4px solid ${BLUE}`, boxSizing: 'border-box'}}>
        <div style={{position: 'absolute', left: 40, top: 34, fontFamily: MONO, fontSize: 40, color: '#FFFFFF'}}>effect · load the board</div>
        <div style={{position: 'absolute', left: 40, top: 96, fontFamily: MONO, fontSize: 32, color: K.dim}}>deps: [boardId, attempt]</div>
      </div>
      <Step x={BID.x} y={BID.y} w={BID.w} h={BID.h} o={p0} title={<span style={{fontFamily: MONO}}>boardId</span>} tone={GREEN} />
      <div style={{position: 'absolute', left: BID.x + BID.w + 20, width: EF.x - BID.x - BID.w - 40, top: BID.y + BID.h / 2 + 16, textAlign: 'center', fontFamily: FONT, fontSize: 30, fontWeight: 700, color: GREEN, opacity: p0}}>run again</div>
      <Step x={HD.x} y={HD.y} w={HD.w} h={HD.h} o={p1} title={<span style={{fontFamily: MONO}}>hideDone</span>} tone={p2 > 0.5 ? BLUE : RED} />
      <div style={{position: 'absolute', left: HD.x, width: HD.w, top: HD.y + HD.h + 18, textAlign: 'center', fontFamily: FONT, fontSize: 30, fontWeight: 700, color: RED, opacity: p1 * (1 - p2)}}>no reason to run again</div>
      {/* b2: the effect event inside the effect */}
      <div style={{position: 'absolute', left: IN.x, top: IN.y, width: IN.w, height: IN.h, opacity: p2, borderRadius: 16, background: '#232A3A', border: `4px dashed ${BLUE}`, boxSizing: 'border-box',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12}}>
        <div style={{fontFamily: FONT, fontSize: 34, fontWeight: 700, color: '#FFFFFF'}}>effect event</div>
        <div style={{fontFamily: MONO, fontSize: 34, color: '#FFFFFF'}}>logVisit(id, hideDone)</div>
      </div>
      <div style={{position: 'absolute', left: HD.x + HD.w + 20, width: IN.x - HD.x - HD.w - 40, top: HD.y + HD.h / 2 + 16, textAlign: 'center', fontFamily: FONT, fontSize: 30, fontWeight: 700, color: BLUE, opacity: p2}}>latest value</div>
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <Arrow x1={BID.x + BID.w + 8} y1={BID.y + BID.h / 2} x2={EF.x - 10} y2={BID.y + BID.h / 2} o={p0} color={GREEN} />
        {/* b1: a red arrow to the effect, crossed out */}
        <g opacity={p1 * (1 - p2)}>
          <Arrow x1={HD.x + HD.w + 8} y1={HD.y + HD.h / 2} x2={EF.x - 10} y2={HD.y + HD.h / 2} color={RED} />
          <path d={`M ${(HD.x + HD.w + EF.x) / 2 - 26} ${HD.y + HD.h / 2 - 26} l 52 52 M ${(HD.x + HD.w + EF.x) / 2 + 26} ${HD.y + HD.h / 2 - 26} l -52 52`} stroke={RED} strokeWidth={7} />
        </g>
        {/* b2: read, dashed, into the effect event */}
        <Arrow x1={HD.x + HD.w + 8} y1={HD.y + HD.h / 2} x2={IN.x - 10} y2={HD.y + HD.h / 2} o={p2} color={BLUE} dashed />
      </svg>
    </AbsoluteFill>
  );
};
