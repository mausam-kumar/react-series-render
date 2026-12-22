/**
 * E03 chapter 2 (scene B9): the ONE full-screen diagram of the episode (FORMAT-CODEALONG.md §5: an idea you can't see in the
 * code or the browser). Two arrays share the same task objects after a spread. Built one part per beat:
 *   step 0: the old array (previous / tasks) → three task objects
 *   step 1: `next` (the spread copy) → the SAME three objects
 *   step 2: both array boxes outlined ("shallow copy")
 *   step 3: the first task becomes done: true; both arrows into it outlined
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO, K} from '../../codealong';

const TASKS = ['Write the plan', 'Build the demo', 'Record the video'];
const AX = 300; // array boxes, left
const NX = 300;
const OY = 210; // old array top
const NY = 610; // next array top
const SLOT_W = 110;
const SLOT_H = 96;
const TX = 1150; // task boxes, left
const TY = (i: number) => 170 + i * 250;
const TW = 560;
const TH = 150;

const Box: React.FC<{x: number; y: number; w: number; h: number; focus?: boolean; children?: React.ReactNode; o?: number}> = ({x, y, w, h, focus, children, o = 1}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: w,
      height: h,
      borderRadius: 14,
      background: '#1B2130',
      border: `3px solid ${focus ? K.focusBar : 'rgba(255,255,255,0.28)'}`,
      boxShadow: focus ? '0 0 0 8px rgba(79,140,255,0.18)' : undefined,
      opacity: o,
      boxSizing: 'border-box',
    }}
  >
    {children}
  </div>
);

export const ShallowDiagram: React.FC<{step: number; fade: (k: number) => number; opacity: number}> = ({step, fade, opacity}) => {
  const slots = (x: number, y: number) => [0, 1, 2].map((i) => ({x: x + 30 + i * (SLOT_W + 16) + SLOT_W / 2, y: y + 70 + SLOT_H / 2}));
  const oldS = slots(AX, OY);
  const newS = slots(NX, NY);
  const arrow = (from: {x: number; y: number}, i: number, o: number, focus: boolean, key: string) => {
    const to = {x: TX, y: TY(i) + TH / 2};
    const mx = (from.x + to.x) / 2;
    return (
      <path
        key={key}
        d={`M ${from.x} ${from.y} C ${mx} ${from.y}, ${mx} ${to.y}, ${to.x - 14} ${to.y}`}
        fill="none"
        stroke={focus ? K.focusBar : '#9AA4B8'}
        strokeWidth={focus ? 6 : 4}
        markerEnd={focus ? 'url(#hdF)' : 'url(#hd)'}
        opacity={o}
      />
    );
  };
  const arrBox = (x: number, y: number, label: string, o: number, focus: boolean) => (
    <Box x={x} y={y} w={30 * 2 + 3 * SLOT_W + 2 * 16} h={70 + SLOT_H + 30} o={o} focus={focus}>
      <div style={{position: 'absolute', left: 24, top: 14, fontFamily: MONO, fontSize: 34, color: '#FFFFFF'}}>{label}</div>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{position: 'absolute', left: 30 + i * (SLOT_W + 16), top: 70, width: SLOT_W, height: SLOT_H, borderRadius: 10, border: '2px solid rgba(255,255,255,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <span style={{width: 18, height: 18, borderRadius: 9, background: '#9AA4B8'}} />
        </div>
      ))}
    </Box>
  );
  const f1 = fade(1);
  const done0 = step >= 3;
  return (
    <AbsoluteFill style={{background: K.desk, opacity}}>
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <defs>
          <marker id="hd" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="#9AA4B8" />
          </marker>
          <marker id="hdF" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill={K.focusBar} />
          </marker>
        </defs>
        {oldS.map((s, i) => arrow(s, i, 1, done0 && i === 0, `o${i}`))}
        {step >= 1 ? newS.map((s, i) => arrow(s, i, f1, done0 && i === 0, `n${i}`)) : null}
      </svg>
      {arrBox(AX, OY, 'previous = tasks', 1, step === 2)}
      {step >= 1 ? arrBox(NX, NY, 'next = [...tasks]', f1, step === 2) : null}
      {TASKS.map((t, i) => (
        <Box key={t} x={TX} y={TY(i)} w={TW} h={TH} focus={done0 && i === 0}>
          <div style={{padding: '22px 30px', fontFamily: MONO, fontSize: 32, lineHeight: '50px', color: '#E6E9EF'}}>
            <div>title: '{t}'</div>
            <div>
              done: <span style={{color: done0 && i === 0 ? '#FBBF24' : '#B5CEA8', fontWeight: done0 && i === 0 ? 700 : 400}}>{done0 && i === 0 ? 'true' : 'false'}</span>
            </div>
          </div>
        </Box>
      ))}
      <div style={{position: 'absolute', left: TX, top: 70, fontFamily: FONT, fontSize: 30, color: K.dim}}>task objects</div>
      <div style={{position: 'absolute', left: AX, top: 140, fontFamily: FONT, fontSize: 30, color: K.dim}}>arrays</div>
    </AbsoluteFill>
  );
};
