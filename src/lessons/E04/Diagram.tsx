/**
 * E04: the three full-screen diagrams (FORMAT-CODEALONG.md §5; the E01 treatment, 2026-12-24). Each is an idea the code, console
 * and page can't show, built one part per beat of its scene (lessons/E04/script_src.py), in the E01/E02 diagram look (desk
 * background, editor colours).
 *   A7  · DG2 RENDER-TREE: Board → Panel → TaskList → three TaskCards; each card's state at its spot (the real numbers of
 *         e4-c1-tick); the third card and its state outlined: same component, same spot → same state.
 *   B7D · a new function = a new type: before the click, CommentBox (function #1) with 'call Sam'; after it, CommentBox
 *         (function #2); "≠ different type"; the old one removed with its state, the new one starts empty.
 *   C6D · state follows the key: before the delete, keys 0/1/2 with their tasks and card state (key 1 = Build the demo, votes 1,
 *         'call Sam'); after it, keys 0/1 get Build the demo / Record the video; each card's state slides down to the SAME key
 *         (key 1's lands on Record the video: wrong task, red; key 0's is neutral grey "kept", review r1 M2); key 2 is removed.
 * Colours (production/DIAGRAMS.md), always with a word: green = kept state, red = discarded / wrong, grey = inactive,
 * blue = the focus / new. The background is solid for the whole scene; `opacity` (from E04.tsx) is 1 until the speech has ended,
 * so the last part is fully visible for its whole beat. Small text ≥ 28 px.
 */
import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {FONT, MONO, K, fade} from '../../codealong';

const BLUE = K.focusBar;
const GREY = '#6B7280';
const GREEN = '#34D399';
const RED = '#F87171';
const INK = '#E6E9EF';
const EDGE = 'rgba(255,255,255,0.28)';

export type DProps = {f: number; beats: number[]; opacity: number};

const Caption: React.FC<{text: string; o: number; top?: number}> = ({text, o, top = 40}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', fontFamily: FONT, fontSize: 40, fontWeight: 600, color: INK, opacity: o}}>{text}</div>
);

const Pill: React.FC<{text: string; o: number; top: number; color?: string}> = ({text, o, top, color = BLUE}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', opacity: o}}>
    <div style={{display: 'inline-block', padding: '12px 34px', borderRadius: 40, border: `3px solid ${color}`, background: 'rgba(79,140,255,0.14)', fontFamily: FONT, fontSize: 40,
      fontWeight: 700, color: '#FFFFFF'}}>{text}</div>
  </div>
);

const Box: React.FC<{x: number; y: number; w: number; h: number; color?: string; glow?: boolean; o?: number; dashed?: boolean; bg?: string; children?: React.ReactNode}> = ({
  x, y, w, h, color = EDGE, glow, o = 1, dashed, bg = '#1B2130', children}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 14, background: bg, border: `3px ${dashed ? 'dashed' : 'solid'} ${color}`,
    boxShadow: glow ? `0 0 0 8px ${color}2E` : undefined, opacity: o, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center'}}>
    {children}
  </div>
);

const Name: React.FC<{t: string; sub?: string; size?: number; color?: string}> = ({t, sub, size = 36, color = K.comp}) => (
  <>
    <div style={{fontFamily: MONO, fontSize: size, color}}>{t}</div>
    {sub ? <div style={{fontFamily: FONT, fontSize: 28, color: K.dim, marginTop: 2}}>{sub}</div> : null}
  </>
);

const Tag: React.FC<{x: number; y: number; text: string; color: string; o: number}> = ({x, y, text, color, o}) => (
  <div style={{position: 'absolute', left: x, top: y, padding: '4px 16px', borderRadius: 10, border: `3px solid ${color}`, background: '#0B0D12', fontFamily: FONT, fontSize: 28,
    fontWeight: 700, color, opacity: o, whiteSpace: 'nowrap'}}>{text}</div>
);

const curve = (x1: number, y1: number, x2: number, y2: number) => `M ${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}`;

// =====================================================================================================================
// A7 · DG2 RENDER-TREE: where each card's state is kept
// =====================================================================================================================
const CARDS = [
  {title: 'Write the plan', state: ['votes: 1']},
  {title: 'Build the demo', state: ['votes: 0']},
  {title: 'Record the video', state: ['votes: 2', "input: 'ask Ana'"]},
];
export const TreeDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const W = 420, H = 96, CX = 960;
  const ROW = (i: number) => 70 + i * 160;
  const CARD_Y = ROW(3);
  const CARD_X = (i: number) => 960 + (i - 1) * 590 - W / 2;
  const STATE_Y = CARD_Y + H + 14 + 60;
  const third = p2 > 0.5;
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <g opacity={p0} fill="none" stroke="#9AA4B8" strokeWidth={4}>
          <path d={curve(CX, ROW(0) + H, CX, ROW(1))} />
          <path d={curve(CX, ROW(1) + H, CX, ROW(2))} />
          {CARDS.map((_, i) => <path key={i} d={curve(CX, ROW(2) + H, CARD_X(i) + W / 2, CARD_Y)} />)}
        </g>
        {CARDS.map((_, i) => (
          <path key={`s${i}`} d={curve(CARD_X(i) + W / 2, CARD_Y + H + 14, CARD_X(i) + W / 2, STATE_Y)} fill="none" stroke={third && i === 2 ? GREEN : '#9AA4B8'} strokeWidth={4} opacity={p1} />
        ))}
      </svg>
      <div style={{opacity: p0}}>
        <Box x={CX - W / 2} y={ROW(0)} w={W} h={H}><Name t="Board" /></Box>
        <Box x={CX - W / 2} y={ROW(1)} w={W} h={H}><Name t="Panel" /></Box>
        <Box x={CX - W / 2} y={ROW(2)} w={W} h={H}><Name t="TaskList" /></Box>
        {CARDS.map((c, i) => (
          <Box key={c.title} x={CARD_X(i)} y={CARD_Y} w={W} h={H + 14} color={third && i === 2 ? BLUE : EDGE} glow={third && i === 2}>
            <Name t="TaskCard" sub={c.title} />
          </Box>
        ))}
      </div>
      {CARDS.map((c, i) => (
        <Box key={`b${i}`} x={CARD_X(i) + 30} y={STATE_Y} w={W - 60} h={40 + c.state.length * 48} o={p1} dashed bg="#141922" color={third && i === 2 ? GREEN : EDGE} glow={third && i === 2}>
          {c.state.map((s) => (
            <div key={s} style={{fontFamily: MONO, fontSize: 32, lineHeight: '48px', color: INK}}>{s}</div>
          ))}
        </Box>
      ))}
      <div style={{position: 'absolute', left: 0, right: 0, top: STATE_Y + 160, textAlign: 'center', fontFamily: FONT, fontSize: 32, color: K.dim, opacity: p1 * (1 - p2)}}>
        each card's state is kept at its spot in the tree
      </div>
      <Pill text="same component, same spot → same state" o={p2} top={STATE_Y + 150} color={GREEN} />
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// B7D · a new function = a new type (a component defined inside TaskCard)
// =====================================================================================================================
export const TypeDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p3 = fade(f, t3, 12);
  const W = 480, H = 110;
  const L = 520, R = 1400; // column centres
  const Y_HEAD = 130, Y_CARD = 200, Y_BOX = 410, Y_STATE = 620;
  const col = (cx: number, head: string, fn: string, o: number, gone: number) => (
    <div style={{opacity: o}}>
      <div style={{position: 'absolute', left: cx - 300, width: 600, top: Y_HEAD, textAlign: 'center', fontFamily: FONT, fontSize: 34, fontWeight: 600, color: K.dim}}>{head}</div>
      <Box x={cx - W / 2} y={Y_CARD} w={W} h={H}><Name t="TaskCard" sub="Write the plan" /></Box>
      <Box x={cx - W / 2} y={Y_BOX} w={W} h={H} color={gone > 0.5 ? RED : EDGE} dashed={gone > 0.5} o={1 - 0.45 * gone}>
        <Name t="CommentBox" sub={fn} />
      </Box>
    </div>
  );
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="The same spot in TaskCard, two renders" o={p0} />
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <path d={curve(L, Y_CARD + H, L, Y_BOX)} stroke="#9AA4B8" strokeWidth={4} fill="none" opacity={p0 * (1 - 0.45 * p3)} />
        <path d={curve(L, Y_BOX + H, L, Y_STATE)} stroke={p3 > 0.5 ? RED : '#9AA4B8'} strokeWidth={4} fill="none" opacity={p0 * (1 - 0.45 * p3)} />
        <path d={curve(R, Y_CARD + H, R, Y_BOX)} stroke="#9AA4B8" strokeWidth={4} fill="none" opacity={p1} />
        <path d={curve(R, Y_BOX + H, R, Y_STATE)} stroke={BLUE} strokeWidth={4} fill="none" opacity={p3} />
      </svg>
      {col(L, 'before the click', 'function #1', p0, p3)}
      <Box x={L - 190} y={Y_STATE} w={380} h={90} o={p0 * (1 - 0.45 * p3)} dashed bg="#141922" color={p3 > 0.5 ? RED : EDGE}>
        <div style={{fontFamily: MONO, fontSize: 32, color: INK}}>text: 'call Sam'</div>
      </Box>
      <Tag x={L + 120} y={Y_BOX - 26} text="removed" color={RED} o={p3} />
      {col(R, 'after the click', 'function #2', p1, 0)}
      <Box x={R - 190} y={Y_STATE} w={380} h={90} o={p3} dashed bg="#141922" color={BLUE} glow>
        <div style={{fontFamily: MONO, fontSize: 32, color: INK}}>text: ''</div>
      </Box>
      <Tag x={R + 120} y={Y_STATE - 26} text="new" color={BLUE} o={p3} />
      {/* b2: the comparison */}
      <div style={{position: 'absolute', left: (L + R) / 2 - 200, width: 400, top: Y_BOX - 6, textAlign: 'center', opacity: p2}}>
        <div style={{fontFamily: FONT, fontSize: 96, fontWeight: 800, color: RED, lineHeight: 1}}>≠</div>
        <div style={{fontFamily: FONT, fontSize: 34, fontWeight: 700, color: RED, marginTop: 4}}>different type</div>
      </div>
      <Pill text="new type in the same spot → fresh state" o={p3} top={800} />
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// C6D · state follows the key (index keys, after deleting the first task)
// =====================================================================================================================
const KEYS = [
  {before: 'Write the plan', after: 'Build the demo', state: ['votes: 0', 'empty box']},
  {before: 'Build the demo', after: 'Record the video', state: ['votes: 1', "'call Sam'"]},
  {before: 'Record the video', after: null as string | null, state: ['votes: 0', 'empty box']},
];
export const KeyDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const move = interpolate(f, [t2, t2 + 24], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const p3 = fade(f, t3, 12);
  const CX = (i: number) => 520 + i * 500;
  const W = 420;
  const Y_B_KEY = 120, Y_B_TASK = 190, Y_B_STATE = 300; // before
  const Y_A_KEY = 560, Y_A_TASK = 630, Y_A_STATE = 740; // after
  const ease = 1 - Math.pow(1 - move, 3);
  const stateY = Y_B_STATE + (Y_A_STATE - Y_B_STATE) * ease;
  const rowLabel = (t: string, y: number, o: number) => (
    <div style={{position: 'absolute', left: 50, top: y, fontFamily: FONT, fontSize: 34, fontWeight: 700, color: K.dim, opacity: o}}>{t}</div>
  );
  const keyChip = (i: number, y: number, o: number, dim = false) => (
    <div style={{position: 'absolute', left: CX(i) - 70, top: y, width: 140, height: 52, borderRadius: 26, border: `3px solid ${dim ? GREY : K.attr}`, background: '#141922',
      display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontSize: 30, color: dim ? GREY : K.attr, opacity: o}}>key {i}</div>
  );
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      {rowLabel('before', Y_B_TASK + 20, p0)}
      {rowLabel('after', Y_A_TASK + 20, p1)}
      {KEYS.map((k, i) => (
        <React.Fragment key={i}>
          {keyChip(i, Y_B_KEY, p0)}
          <Box x={CX(i) - W / 2} y={Y_B_TASK} w={W} h={86} o={p0}><Name t={k.before} size={32} color={INK} /></Box>
          {keyChip(i, Y_A_KEY, p1, k.after === null)}
          {k.after ? (
            <Box x={CX(i) - W / 2} y={Y_A_TASK} w={W} h={86} o={p1}><Name t={k.after} size={32} color={INK} /></Box>
          ) : (
            <Box x={CX(i) - W / 2} y={Y_A_TASK} w={W} h={86} o={p1} dashed color={GREY} bg="transparent">
              <div style={{fontFamily: FONT, fontSize: 30, color: GREY}}>no task</div>
            </Box>
          )}
        </React.Fragment>
      ))}
      {/* the card state of each key: before, then (b2) sliding down to the SAME key */}
      {KEYS.map((k, i) => {
        const gone = i === 2 && move > 0.5;
        const wrong = i === 1 && move > 0.5;
        const kept = i === 0 && move > 0.5;
        const color = gone ? RED : wrong ? RED : kept ? GREY : i === 1 ? K.attr : EDGE; // review r1 M2: key 0 is neutral grey, not "correct" green
        return (
          <Box key={`s${i}`} x={CX(i) - 150} y={i === 2 ? Y_B_STATE : stateY} w={300} h={96} o={p0 * (gone ? 0.55 : 1)} dashed bg="#141922" color={color}>
            {k.state.map((s) => (
              <div key={s} style={{fontFamily: MONO, fontSize: 28, lineHeight: '38px', color: INK}}>{s}</div>
            ))}
          </Box>
        );
      })}
      <Tag x={CX(1) + 100} y={Y_A_STATE + 74} text="wrong task" color={RED} o={p2 * move} />
      <Tag x={CX(2) + 90} y={Y_B_STATE + 74} text="removed" color={RED} o={p2 * move} />
      <Tag x={CX(0) + 120} y={Y_A_STATE + 74} text="kept" color="#9AA4B8" o={p2 * move} />
      <Pill text="state follows the key, not the task" o={p3} top={920} />
    </AbsoluteFill>
  );
};
