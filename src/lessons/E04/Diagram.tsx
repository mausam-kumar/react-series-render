/**
 * E04 chapter 1 (scene A7): the ONE full-screen diagram of the episode (FORMAT-CODEALONG.md §5: an idea you can't see in the
 * code or the browser). The tree of components React keeps, and where each card's state is stored. Built one part per beat:
 *   step 0: Board → Panel → TaskList → three TaskCards
 *   step 1: a state box next to each TaskCard (votes: 1 / 0 / 2, the third with its box text): the real numbers of e4-c1-tick
 *   step 2: the third TaskCard and its state box outlined
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO, K} from '../../codealong';

const CARDS = [
  {title: 'Write the plan', state: ['votes: 1']},
  {title: 'Build the demo', state: ['votes: 0']},
  {title: 'Record the video', state: ['votes: 2', "<input> 'ask Ana'"]},
];
const W = 420; // component box width
const H = 96;
const CX = 960;
const ROW = (i: number) => 90 + i * 170; // Board, Panel, TaskList
const CARD_Y = ROW(3);
const CARD_X = (i: number) => 960 + (i - 1) * 590 - W / 2;
const STATE_Y = CARD_Y + H + 70;

const Box: React.FC<{x: number; y: number; w: number; h: number; focus?: boolean; o?: number; dashed?: boolean; children?: React.ReactNode}> = ({x, y, w, h, focus, o = 1, dashed, children}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: w,
      height: h,
      borderRadius: 14,
      background: dashed ? '#141922' : '#1B2130',
      border: `3px ${dashed ? 'dashed' : 'solid'} ${focus ? K.focusBar : 'rgba(255,255,255,0.28)'}`,
      boxShadow: focus ? '0 0 0 8px rgba(79,140,255,0.18)' : undefined,
      opacity: o,
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    {children}
  </div>
);

const Name: React.FC<{t: string; sub?: string}> = ({t, sub}) => (
  <>
    <div style={{fontFamily: MONO, fontSize: 36, color: K.comp}}>{t}</div>
    {sub ? <div style={{fontFamily: FONT, fontSize: 24, color: K.dim, marginTop: 2}}>{sub}</div> : null}
  </>
);

export const TreeDiagram: React.FC<{step: number; fade: (k: number) => number; opacity: number}> = ({step, fade, opacity}) => {
  const f1 = fade(1);
  const line = (x1: number, y1: number, x2: number, y2: number, key: string, o = 1, focus = false) => (
    <path key={key} d={`M ${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}`} fill="none" stroke={focus ? K.focusBar : '#9AA4B8'} strokeWidth={focus ? 5 : 4} opacity={o} />
  );
  const third = step >= 2;
  return (
    <AbsoluteFill style={{background: K.desk, opacity}}>
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        {line(CX, ROW(0) + H, CX, ROW(1), 'bp')}
        {line(CX, ROW(1) + H, CX, ROW(2), 'pt')}
        {CARDS.map((_, i) => line(CX, ROW(2) + H, CARD_X(i) + W / 2, CARD_Y, `tc${i}`))}
        {step >= 1 ? CARDS.map((_, i) => line(CARD_X(i) + W / 2, CARD_Y + H, CARD_X(i) + W / 2, STATE_Y, `cs${i}`, f1, third && i === 2)) : null}
      </svg>
      <Box x={CX - W / 2} y={ROW(0)} w={W} h={H}>
        <Name t="Board" />
      </Box>
      <Box x={CX - W / 2} y={ROW(1)} w={W} h={H}>
        <Name t="Panel" />
      </Box>
      <Box x={CX - W / 2} y={ROW(2)} w={W} h={H}>
        <Name t="TaskList" />
      </Box>
      {CARDS.map((c, i) => (
        <Box key={c.title} x={CARD_X(i)} y={CARD_Y} w={W} h={H + 14} focus={third && i === 2}>
          <Name t="TaskCard" sub={c.title} />
        </Box>
      ))}
      {step >= 1
        ? CARDS.map((c, i) => (
            <Box key={`s${i}`} x={CARD_X(i) + 40} y={STATE_Y} w={W - 80} h={44 + c.state.length * 48} o={f1} dashed focus={third && i === 2}>
              {c.state.map((s) => (
                <div key={s} style={{fontFamily: MONO, fontSize: 32, lineHeight: '48px', color: '#E6E9EF'}}>
                  {s}
                </div>
              ))}
            </Box>
          ))
        : null}
      {step >= 1 ? <div style={{position: 'absolute', left: 0, right: 0, top: STATE_Y + 200, textAlign: 'center', fontFamily: FONT, fontSize: 30, color: K.dim, opacity: f1}}>state and the input, kept at each card's spot in the tree</div> : null}
    </AbsoluteFill>
  );
};
