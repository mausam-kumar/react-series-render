/**
 * E03 chapter 2 (scene B9): the ONE full-screen diagram of the episode (FORMAT-CODEALONG.md §5: an idea you can't see in the
 * code or the browser). Two arrays share the same task objects after a spread. Built one part per beat:
 *   step 0: the old array (previous / tasks) → three task objects
 *   step 1: `next` (the spread copy) → the SAME three objects
 *   step 2: both array boxes outlined ("shallow copy")
 *   step 3: the first task becomes done: true; both arrows into it outlined
 * E01 treatment (2026-12-24, owner: "put few diagrams where needed"): two more, in the same look, one part per beat:
 *   A7D · SameArrayDiagram (ch1): state and `tasks` point at ONE array; push changes it in place; setTasks(tasks) → "same
 *         array?" yes → stop before the children (grey); a spread's new array → no → render (blue).
 *   D12D · PathCopyDiagram (ch4): before / after trees; the copied path (list → task → items → item) is blue ("new"), the rest
 *         green ("same object"). Colours always with a word (production/DIAGRAMS.md: green = kept, grey = skipped).
 * Every part stays fully visible until the scene's speech ends; E03.tsx fades a diagram out only over the scene's tail.
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO, K, fade} from '../../codealong';

const TASKS = ['Write the plan', 'Build the demo', 'Record the video'];
// review r1 S9: the slots stand one under the other, and each arrow starts at its slot's dot (drawn over the array box)
const AX = 300; // array boxes, left
const AW = 420;
const OY = 150; // old array top
const NY = 590; // next array top
const SLOT_H = 76;
const SLOT_GAP = 12;
const AH = 70 + 3 * SLOT_H + 2 * SLOT_GAP + 24;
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
  const dot = (y: number, i: number) => ({x: AX + AW - 70, y: y + 70 + i * (SLOT_H + SLOT_GAP) + SLOT_H / 2});
  const arrow = (from: {x: number; y: number}, i: number, o: number, focus: boolean, key: string) => {
    const to = {x: TX, y: TY(i) + TH / 2};
    const mx = (from.x + to.x) / 2 + 40;
    return (
      <path key={key} d={`M ${from.x} ${from.y} C ${mx} ${from.y}, ${mx} ${to.y}, ${to.x - 14} ${to.y}`} fill="none"
        stroke={focus ? K.focusBar : '#9AA4B8'} strokeWidth={focus ? 6 : 4} markerEnd={focus ? 'url(#hdF)' : 'url(#hd)'} opacity={o} />
    );
  };
  const arrBox = (y: number, label: string, o: number, focus: boolean) => (
    <Box x={AX} y={y} w={AW} h={AH} o={o} focus={focus}>
      <div style={{position: 'absolute', left: 24, top: 14, fontFamily: MONO, fontSize: 34, color: '#FFFFFF'}}>{label}</div>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{position: 'absolute', left: 30, right: 30, top: 70 + i * (SLOT_H + SLOT_GAP), height: SLOT_H, borderRadius: 10, border: '2px solid rgba(255,255,255,0.35)',
          display: 'flex', alignItems: 'center', paddingLeft: 20, fontFamily: FONT, fontSize: 28, color: K.dim}}>
          slot {i}
        </div>
      ))}
    </Box>
  );
  const f1 = fade(1);
  const done0 = step >= 3;
  return (
    <AbsoluteFill style={{background: K.desk, opacity}}>
      {arrBox(OY, 'previous = tasks', 1, step === 2)}
      {step >= 1 ? arrBox(NY, 'next = [...tasks]', f1, step === 2) : null}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <defs>
          <marker id="hd" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="#9AA4B8" />
          </marker>
          <marker id="hdF" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill={K.focusBar} />
          </marker>
        </defs>
        {[0, 1, 2].map((i) => arrow(dot(OY, i), i, 1, done0 && i === 0, `o${i}`))}
        {step >= 1 ? [0, 1, 2].map((i) => arrow(dot(NY, i), i, f1, done0 && i === 0, `n${i}`)) : null}
        {[0, 1, 2].map((i) => <circle key={`do${i}`} cx={dot(OY, i).x} cy={dot(OY, i).y} r={10} fill="#C9CED8" />)}
        {step >= 1 ? [0, 1, 2].map((i) => <circle key={`dn${i}`} cx={dot(NY, i).x} cy={dot(NY, i).y} r={10} fill="#C9CED8" opacity={f1} />) : null}
      </svg>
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
      <div style={{position: 'absolute', left: TX, top: 100, fontFamily: FONT, fontSize: 30, color: K.dim}}>task objects</div>
      <div style={{position: 'absolute', left: AX, top: 90, fontFamily: FONT, fontSize: 30, color: K.dim}}>arrays</div>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// Shared bits for the two diagrams below
// =====================================================================================================================
const GREEN = '#34D399';
const GREY = '#6B7280';
const AMBER = K.warn;
const BLUE = K.focusBar;
type DProps = {f: number; beats: number[]; opacity: number};

const Card: React.FC<{x: number; y: number; w: number; h: number; o?: number; color?: string; dashed?: boolean; fill?: string; children?: React.ReactNode}> = ({
  x, y, w, h, o = 1, color = 'rgba(255,255,255,0.28)', dashed, fill = '#1B2130', children}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, opacity: o, borderRadius: 14, background: fill, boxSizing: 'border-box',
    border: `${color.startsWith('rgba') ? 3 : 4}px ${dashed ? 'dashed' : 'solid'} ${color}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
    {children}
  </div>
);
const Tag: React.FC<{x: number; y: number; w: number; color: string; o: number; children: React.ReactNode}> = ({x, y, w, color, o, children}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, textAlign: 'center', fontFamily: FONT, fontSize: 28, fontWeight: 600, color, opacity: o}}>{children}</div>
);
const Arrow: React.FC<{x1: number; y1: number; x2: number; y2: number; o?: number; color?: string; w?: number}> = ({x1, y1, x2, y2, o = 1, color = '#9AA4B8', w = 4}) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = (d: number) => `${x2 - 18 * Math.cos(a + d)} ${y2 - 18 * Math.sin(a + d)}`;
  return (
    <g opacity={o}>
      <path d={`M ${x1} ${y1} L ${x2} ${y2}`} stroke={color} strokeWidth={w} fill="none" />
      <path d={`M ${h(0.5)} L ${x2} ${y2} L ${h(-0.5)}`} stroke={color} strokeWidth={w} fill="none" />
    </g>
  );
};
const Link: React.FC<{x1: number; y1: number; x2: number; y2: number; o?: number; color?: string; w?: number}> = ({x1, y1, x2, y2, o = 1, color = '#9AA4B8', w = 4}) => (
  <path d={`M ${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}`} stroke={color} strokeWidth={w} fill="none" opacity={o} />
);

// =====================================================================================================================
// A7D · SameArrayDiagram (review r1 S8: 7 parts, ONE gate; the new array's arrow goes into the same gate)
// =====================================================================================================================
const SW = 84; // slot width
const arrW = (n: number) => 30 * 2 + n * SW + (n - 1) * 14;
const ArrayBox: React.FC<{x: number; y: number; label: string; n: number; o?: number; color?: string; newSlot?: number; slotColor?: string}> = ({x, y, label, n, o = 1, color, newSlot = 0, slotColor = AMBER}) => (
  <Card x={x} y={y} w={arrW(4)} h={170} o={o} color={color}>
    <div style={{position: 'absolute', left: 24, top: 12, fontFamily: MONO, fontSize: 32, color: '#FFFFFF'}}>{label}</div>
    {Array.from({length: n}, (_, i) => {
      const extra = i === 3;
      return (
        <div key={i} style={{position: 'absolute', left: 30 + i * (SW + 14), top: 64, width: SW, height: 80, borderRadius: 10, boxSizing: 'border-box',
          border: extra ? `4px solid ${slotColor}` : '2px solid rgba(255,255,255,0.35)', background: extra ? `${slotColor}33` : 'transparent', opacity: extra ? newSlot : 1}} />
      );
    })}
  </Card>
);

export const SameArrayDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p2b = fade(f, t2 + 24, 12);
  const p3 = fade(f, t3, 12);
  const p3b = fade(f, t3 + 24, 12);
  const AX = 560;
  const AY = 220; // the array React has
  const BY = 690; // a new array (b3)
  const GX = 1150;
  const GY = 470;
  const GW = 300;
  const GH = 116;
  const BRX = 1530;
  const BRW = 340;
  const AR = AX + arrW(4);
  return (
    <AbsoluteFill style={{background: K.desk, opacity}}>
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <Arrow x1={440} y1={280} x2={AX - 8} y2={AY + 60} o={p0} />
        <Arrow x1={440} y1={440} x2={AX - 8} y2={AY + 120} o={p0} />
        <Arrow x1={AR + 8} y1={AY + 110} x2={GX - 8} y2={GY + 30} o={p2} />
        <Arrow x1={GX + GW + 6} y1={GY + 30} x2={BRX - 8} y2={360} o={p2b} color={GREY} />
        <Arrow x1={AR + 8} y1={BY + 60} x2={GX - 8} y2={GY + GH - 30} o={p3} color={BLUE} />
        <Arrow x1={GX + GW + 6} y1={GY + GH - 30} x2={BRX - 8} y2={720} o={p3b} color={BLUE} />
      </svg>
      <Card x={80} y={230} w={360} h={100} o={p0}><div style={{fontFamily: FONT, fontSize: 34, color: '#E6E9EF'}}>React's state</div></Card>
      <Card x={80} y={390} w={360} h={100} o={p0}><div style={{fontFamily: MONO, fontSize: 36, color: K.attr}}>tasks</div></Card>
      <ArrayBox x={AX} y={AY} label="the array" n={4} o={p0} newSlot={p1} />
      <Tag x={AX - 40} y={AY + 180} w={arrW(4) + 80} color={AMBER} o={p1}>push: changed in place</Tag>
      <ArrayBox x={AX} y={BY} label="[...tasks, task]" n={4} o={p3} color={BLUE} newSlot={1} slotColor={BLUE} />
      <Tag x={AX - 40} y={BY + 180} w={arrW(4) + 80} color={BLUE} o={p3}>a spread: a new array</Tag>
      <Card x={GX} y={GY} w={GW} h={GH} o={p2} color={BLUE} fill="rgba(79,140,255,0.14)">
        <div style={{fontFamily: FONT, fontSize: 38, fontWeight: 700, color: '#E6E9EF'}}>same array?</div>
      </Card>
      <Card x={BRX} y={280} w={BRW} h={150} o={p2b} color={GREY} dashed fill="rgba(20,24,32,0.85)">
        <div style={{fontFamily: FONT, fontSize: 32, fontWeight: 700, color: '#C9CED8', textAlign: 'center', lineHeight: 1.25}}>yes → stop before<br />the children</div>
      </Card>
      <Card x={BRX} y={660} w={BRW} h={120} o={p3b} color={BLUE} fill="rgba(79,140,255,0.16)">
        <div style={{fontFamily: FONT, fontSize: 32, fontWeight: 700, color: '#FFFFFF', textAlign: 'center', lineHeight: 1.25}}>no → render<br />the list</div>
      </Card>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// D12D · PathCopyDiagram
// =====================================================================================================================
type Look = 'plain' | 'new' | 'same';
const LOOK: Record<Look, {c: string; fill: string; word: string}> = {
  plain: {c: 'rgba(255,255,255,0.28)', fill: '#1B2130', word: ''},
  new: {c: BLUE, fill: 'rgba(79,140,255,0.20)', word: 'new'},
  same: {c: GREEN, fill: 'rgba(52,211,153,0.14)', word: 'same'},
};
const PW = 820;
const Y = {list: 170, task: 350, items: 545, item: 715};
const TASK_W = 260;
const node = (X: number) => ({
  list: {x: X + PW / 2 - 110, y: Y.list, w: 220, h: 84},
  tasks: [0, 1, 2].map((i) => ({x: X + i * (TASK_W + 20), y: Y.task, w: TASK_W, h: 100})),
  items: {x: X + 36, y: Y.items, w: 200, h: 80},
  item: [0, 1].map((i) => ({x: X + i * 268, y: Y.item, w: 250, h: 96})),
});
const TASK_NAMES = ['Write the plan', 'Build the demo', 'Record the video'];

export const PathCopyDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const grow = (lvl: number) => fade(f, t0 + lvl * 8, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p3 = fade(f, t3, 12);
  const L = node(80);
  const R = node(1020);
  const box = (r: {x: number; y: number; w: number; h: number}, look: Look, o: number, title: string, sub?: string, mono = false) => {
    const k = LOOK[look];
    return (
      <React.Fragment key={`${r.x}-${r.y}`}>
        <Card x={r.x} y={r.y} w={r.w} h={r.h} o={o} color={k.c} fill={k.fill}>
          <div style={{fontFamily: mono ? MONO : FONT, fontSize: mono ? 32 : 27, fontWeight: 600, color: mono ? K.attr : '#E6E9EF', whiteSpace: 'nowrap'}}>{title}</div>
          {sub ? <div style={{fontFamily: FONT, fontSize: 28, color: K.dim}}>{sub}</div> : null}
        </Card>
      </React.Fragment>
    );
  };
  const links = (N: ReturnType<typeof node>, o1: number, o2: number, path: boolean) => {
    const bot = (r: {x: number; y: number; w: number; h: number}) => [r.x + r.w / 2, r.y + r.h] as const;
    const top = (r: {x: number; y: number; w: number; h: number}) => [r.x + r.w / 2, r.y] as const;
    const pc = (on: boolean) => (path && on ? BLUE : '#9AA4B8');
    const pw = (on: boolean) => (path && on ? 7 : 4);
    return (
      <>
        {N.tasks.map((t, i) => <Link key={`t${i}`} x1={bot(N.list)[0]} y1={bot(N.list)[1]} x2={top(t)[0]} y2={top(t)[1]} o={o1} color={pc(i === 0)} w={pw(i === 0)} />)}
        <Link x1={bot(N.tasks[0])[0]} y1={bot(N.tasks[0])[1]} x2={top(N.items)[0]} y2={top(N.items)[1]} o={o2} color={pc(true)} w={pw(true)} />
        {N.item.map((t, i) => <Link key={`i${i}`} x1={bot(N.items)[0]} y1={bot(N.items)[1]} x2={top(t)[0]} y2={top(t)[1]} o={o2} color={pc(i === 1)} w={pw(i === 1)} />)}
      </>
    );
  };
  return (
    <AbsoluteFill style={{background: K.desk, opacity}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 34, textAlign: 'center', fontFamily: FONT, fontSize: 32, fontWeight: 600, opacity: p1}}>
        <span style={{color: BLUE}}>blue: a new object</span>
        <span style={{color: K.dim}}>{'   ·   '}</span>
        <span style={{color: GREEN}}>green: the same object as before</span>
      </div>
      <div style={{position: 'absolute', left: 80, width: PW, top: 96, textAlign: 'center', fontFamily: FONT, fontSize: 32, fontWeight: 600, color: K.dim, opacity: grow(0)}}>before</div>
      <div style={{position: 'absolute', left: 1020, width: PW, top: 96, textAlign: 'center', fontFamily: FONT, fontSize: 32, fontWeight: 600, color: K.dim, opacity: p1}}>after ticking Pick a date</div>
      <div style={{position: 'absolute', left: 940, top: 120, width: 2, height: 760, background: 'rgba(255,255,255,0.12)', opacity: p1}} />
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        {links(L, grow(1), grow(2), false)}
        {links(R, p1, p2, p3 > 0)}
      </svg>
      {box(L.list, 'plain', grow(0), 'list', undefined, true)}
      {L.tasks.map((t, i) => box(t, 'plain', grow(1), TASK_NAMES[i]))}
      {box(L.items, 'plain', grow(2), 'items', undefined, true)}
      {box(L.item[0], 'plain', grow(3), 'List the steps')}
      {box(L.item[1], 'plain', grow(3), 'Pick a date', 'done: false')}
      {box(R.list, 'new', p1, 'list', undefined, true)}
      {R.tasks.map((t, i) => box(t, i === 0 ? 'new' : 'same', p1, TASK_NAMES[i]))}
      {box(R.items, 'new', p2, 'items', undefined, true)}
      {box(R.item[0], 'same', p2, 'List the steps')}
      {box(R.item[1], 'new', p2, 'Pick a date', 'done: true')}
      <div style={{position: 'absolute', left: 0, right: 0, top: 880, display: 'flex', justifyContent: 'center', opacity: p3}}>
        <div style={{padding: '12px 34px', borderRadius: 40, background: 'rgba(79,140,255,0.16)', border: `3px solid ${BLUE}`, fontFamily: FONT, fontSize: 38, fontWeight: 700, color: '#FFFFFF'}}>
          copy the path · share the rest
        </div>
      </div>
    </AbsoluteFill>
  );
};
