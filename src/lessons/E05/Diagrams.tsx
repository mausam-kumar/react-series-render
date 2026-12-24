/**
 * E05: the two full-screen diagrams (FORMAT-CODEALONG.md §5; the E01 treatment, 2026-12-24). Each is an idea the code, terminal and
 * page can't show, built one part per beat of its scene (lessons/E05/script_src.py), in E01/E02's diagram look
 * (video/src/lessons/E02/Diagrams.tsx: desk background, editor colours; primitives copied, E01/E02 are not imported or changed).
 *   C5D · DG2 RENDER-TREE: Board → FilterBar and Board → Panel → TaskList (b0); the `query` state badge sits in FilterBar and
 *         TaskList can't reach it (b1, red = can't); the badge moves up into Board and turns green, "lifted" (b2); blue props
 *         down (b3): to FilterBar on its line, and from Board straight to TaskList, past Panel (Panel only places it).
 *   D1D · DG1 THREE-STEPS: a handler sends an action (b0) → React passes it with the current tasks to the reducer (b1) → the next
 *         tasks, Board renders (b2, green = result) → "every change goes through one function" (b3).
 * Colours (production/DIAGRAMS.md), always with a word: green = kept state / result, red = can't / discarded, amber = sent and
 * waiting, blue = props passed down (E02's "rendered" blue), grey = neutral lines. Labels are at least 28 px.
 * The background is solid for the whole scene; `opacity` (from E05.tsx) is 1 until the speech has ended, so the last part is
 * fully visible for its whole beat.
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO, K, fade} from '../../codealong';

const BLUE = K.focusBar;
const AMBER = '#F59E0B';
const GREEN = '#34D399';
const RED = '#F87171';
const INK = '#E6E9EF';
const LINE = '#9AA4B8';

export type DProps = {f: number; beats: number[]; opacity: number};

const Caption: React.FC<{text: string; o: number; top?: number}> = ({text, o, top = 46}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', fontFamily: FONT, fontSize: 40, fontWeight: 600, color: INK, opacity: o}}>{text}</div>
);

const Pill: React.FC<{text: string; o: number; top: number}> = ({text, o, top}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', opacity: o}}>
    <div style={{display: 'inline-block', padding: '12px 34px', borderRadius: 40, border: `3px solid ${BLUE}`, background: 'rgba(79,140,255,0.14)', fontFamily: FONT, fontSize: 40,
      fontWeight: 700, color: '#FFFFFF'}}>{text}</div>
  </div>
);

const Arrow: React.FC<{x1: number; y1: number; x2: number; y2: number; o?: number; color?: string; dashed?: boolean; head?: boolean; width?: number}> = ({
  x1, y1, x2, y2, o = 1, color = LINE, dashed, head = true, width = 5}) => {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const hx = (a: number) => x2 - 22 * Math.cos(ang + a);
  const hy = (a: number) => y2 - 22 * Math.sin(ang + a);
  return (
    <g opacity={o}>
      <path d={`M ${x1} ${y1} L ${x2} ${y2}`} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dashed ? '14 10' : undefined} />
      {head ? <path d={`M ${hx(0.5)} ${hy(0.5)} L ${x2} ${y2} L ${hx(-0.5)} ${hy(-0.5)}`} fill="none" stroke={color} strokeWidth={width} /> : null}
    </g>
  );
};

const Node: React.FC<{x: number; y: number; w: number; h: number; name: string; o: number; lit?: number}> = ({x, y, w, h, name, o, lit = 0}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, opacity: o, borderRadius: 18, background: '#1B2130', boxSizing: 'border-box',
    border: `4px solid ${lit > 0.5 ? BLUE : 'rgba(255,255,255,0.32)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: MONO, fontSize: 46, fontWeight: 700, color: INK}}>{name}</div>
);

// =====================================================================================================================
// C5D · DG2 RENDER-TREE: query stuck in FilterBar, then lifted into Board
// =====================================================================================================================
export const LiftDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const move = fade(f, t2 + 6, 24); // the badge glides up
  const p3 = fade(f, t3, 12);
  const BOARD = {x: 810, y: 170, w: 300, h: 110};
  const FB = {x: 300, y: 560, w: 360, h: 110};
  const PANEL = {x: 1260, y: 460, w: 300, h: 110};
  const TL = {x: 1240, y: 760, w: 340, h: 110};
  const bottom = (r: typeof BOARD) => ({x: r.x + r.w / 2, y: r.y + r.h});
  const topOf = (r: typeof BOARD) => ({x: r.x + r.w / 2, y: r.y});
  // the state badge: just right of FilterBar, then just right of Board (never on a box's border)
  const BADGE_W = 200;
  const from = {x: FB.x + FB.w + 18, y: FB.y + 8};
  const to = {x: BOARD.x + BOARD.w + 18, y: BOARD.y + 8};
  const bx = from.x + (to.x - from.x) * move;
  const by = from.y + (to.y - from.y) * move;
  const lifted = move > 0.5;
  const b = bottom(BOARD);
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="Who can see query?" o={p0} />
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        {/* b0: the tree (neutral lines: parent → child) */}
        <Arrow x1={b.x - 40} y1={b.y} x2={topOf(FB).x} y2={FB.y - 6} o={p0 * (1 - p3)} head={false} />
        <Arrow x1={b.x + 40} y1={b.y} x2={topOf(PANEL).x} y2={PANEL.y - 6} o={p0} head={false} />
        <Arrow x1={bottom(PANEL).x} y1={PANEL.y + PANEL.h} x2={topOf(TL).x} y2={TL.y - 6} o={p0} head={false} />
        {/* b1: TaskList can't reach across to FilterBar's state (red, crossed); fades when the state is lifted */}
        <Arrow x1={TL.x - 10} y1={TL.y + 40} x2={FB.x + FB.w - 10} y2={FB.y + FB.h + 14} o={p1 * (1 - p2)} color={RED} dashed /> {/* under the badge's label */}
        {/* b3: props passed down (blue). FilterBar's on the tree line (its grey line fades). The found tasks go from Board
            straight to TaskList, past Panel (Board passes tasks={…} to TaskList; Panel only places it as children, so its
            links stay grey) - review r1 should-fix 4 */}
        <Arrow x1={b.x - 40} y1={b.y} x2={topOf(FB).x} y2={FB.y - 8} o={p3} color={BLUE} width={7} />
        <Arrow x1={b.x} y1={b.y + 4} x2={b.x} y2={TL.y + 55} o={p3} color={BLUE} width={7} head={false} />
        <Arrow x1={b.x - 3} y1={TL.y + 55} x2={TL.x - 10} y2={TL.y + 55} o={p3} color={BLUE} width={7} />
      </svg>
      <Node {...BOARD} name="Board" o={p0} lit={p3} />
      <Node {...FB} name="FilterBar" o={p0} />
      <Node {...PANEL} name="Panel" o={p0} />
      <Node {...TL} name="TaskList" o={p0} />
      {/* b1: the red "can't reach" mark on the dashed line */}
      <div style={{position: 'absolute', left: 700, top: 805, width: 400, textAlign: 'center', fontFamily: FONT, fontSize: 32, fontWeight: 700, color: RED, opacity: p1 * (1 - p2)}}>
        ✕  can't reach it
      </div>
      {/* the state badge: neutral in FilterBar, green "lifted" in Board */}
      <div style={{position: 'absolute', left: bx, top: by, width: BADGE_W, opacity: p1}}>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, height: 64, borderRadius: 32, boxSizing: 'border-box',
          border: `4px solid ${lifted ? GREEN : LINE}`, background: lifted ? 'rgba(52,211,153,0.2)' : '#2A3142', fontFamily: MONO, fontSize: 34, fontWeight: 700, color: '#FFFFFF'}}>
          query
        </div>
        <div style={{textAlign: 'center', marginTop: 6, fontFamily: FONT, fontSize: 28, fontWeight: 600, color: lifted ? GREEN : LINE}}>{lifted ? 'lifted' : 'state'}</div>
      </div>
      {/* b3: what flows down */}
      <div style={{position: 'absolute', left: 290, top: 370, width: 420, textAlign: 'center', fontFamily: MONO, fontSize: 32, fontWeight: 700, color: BLUE, opacity: p3}}>query, onQuery</div>
      <div style={{position: 'absolute', left: 990, top: 600, width: 260, fontFamily: FONT, fontSize: 32, fontWeight: 700, color: BLUE, opacity: p3}}>found tasks</div>
      <Pill text="state lives in the closest common parent" o={p3} top={940} />
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// D1D · DG1 THREE-STEPS: handler → action → reducer (with the current tasks) → next tasks → Board renders
// =====================================================================================================================
const Station: React.FC<{x: number; y: number; w: number; h: number; head: string; code: string; o: number; color?: string}> = ({x, y, w, h, head, code, o, color}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, opacity: o, borderRadius: 18, background: '#1B2130', boxSizing: 'border-box',
    border: `4px solid ${color ?? 'rgba(255,255,255,0.32)'}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10}}>
    <div style={{fontFamily: FONT, fontSize: 32, fontWeight: 600, color: color ?? K.dim}}>{head}</div>
    <div style={{fontFamily: MONO, fontSize: 36, fontWeight: 700, color: INK}}>{code}</div>
  </div>
);

export const ReducerDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p3 = fade(f, t3, 12);
  const Y = 330;
  const H = 170;
  const S1 = {x: 70, w: 430};
  const S2 = {x: 640, w: 660};
  const S3 = {x: 1440, w: 410};
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="One change to the tasks, with a reducer" o={p0} />
      {/* b0: the handler, and the action it sends (amber: sent, waiting for React) */}
      <Station x={S1.x} y={Y} w={S1.w} h={H} head="a handler" code="move(id, status)" o={p0} />
      <div style={{position: 'absolute', left: S1.x - 10, top: Y + H + 70, width: S1.w + 20, opacity: p0}}>
        <div style={{borderRadius: 16, border: `4px solid ${AMBER}`, background: 'rgba(245,158,11,0.14)', padding: '18px 24px', fontFamily: MONO, fontSize: 34, color: INK, lineHeight: 1.35}}>
          {"{ type: 'moved',"}<br />{'  id, status }'}
        </div>
        <div style={{marginTop: 10, textAlign: 'center', fontFamily: FONT, fontSize: 30, fontWeight: 600, color: AMBER}}>an action: what happened</div>
      </div>
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <Arrow x1={S1.x + S1.w / 2} y1={Y + H + 4} x2={S1.x + S1.w / 2} y2={Y + H + 62} o={p0} color={AMBER} />
        {/* b1: action → reducer, and the current tasks come in from above */}
        <Arrow x1={S1.x + S1.w + 10} y1={Y + H + 150} x2={S2.x - 12} y2={Y + H / 2 + 30} o={p1} color={AMBER} />
        <Arrow x1={S2.x + S2.w / 2} y1={Y - 120} x2={S2.x + S2.w / 2} y2={Y - 10} o={p1} />
        {/* b2: reducer → next tasks */}
        <Arrow x1={S2.x + S2.w + 10} y1={Y + H / 2} x2={S3.x - 12} y2={Y + H / 2} o={p2} color={GREEN} />
        <Arrow x1={S3.x + S3.w / 2} y1={Y + H + 4} x2={S3.x + S3.w / 2} y2={Y + H + 70} o={p2} color={GREEN} />
      </svg>
      <div style={{position: 'absolute', left: S2.x, width: S2.w, top: Y - 170, textAlign: 'center', fontFamily: FONT, fontSize: 32, fontWeight: 600, color: INK, opacity: p1}}>the current tasks</div>
      <Station x={S2.x} y={Y} w={S2.w} h={H} head="the reducer" code="tasksReducer(tasks, action)" o={p1} color={p1 > 0.5 ? BLUE : undefined} />
      {/* b2: the result */}
      <Station x={S3.x} y={Y} w={S3.w} h={H} head="returns" code="next tasks" o={p2} color={GREEN} />
      <div style={{position: 'absolute', left: S3.x, top: Y + H + 80, width: S3.w, height: 110, opacity: p2, borderRadius: 18, boxSizing: 'border-box', border: `4px solid ${GREEN}`,
        background: 'rgba(52,211,153,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 38, fontWeight: 700, color: '#FFFFFF'}}>Board renders</div>
      {/* b3: the rule */}
      <Pill text="every change goes through one function" o={p3} top={900} />
    </AbsoluteFill>
  );
};
