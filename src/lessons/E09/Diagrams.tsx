/**
 * E09: the four full-screen diagrams (FORMAT-CODEALONG.md §5). Each shows an idea that the code, the console and the page
 * can't show. Each is built one part per beat of its scene (lessons/E09/script_src.py), in the E07 diagram look (desk background,
 * editor colours; the primitives are copied from E07/Diagrams.tsx, which is not imported or changed).
 *   A9D · DG11 SNAPSHOT-STRIP + DG7 REF-BOX: render 1 stores the timer id in ITS variable; render 2 has its own `timer = 0`
 *         (red, fresh variable), render 1 greys out; then ONE ref box under both (green, kept); a side line about state (grey).
 *   B5D · DG7 REF-BOX: render (working out the page; the box is empty) → commit (pink) creates the <input> and fills the box
 *         → handlers and effects read it; "don't read here" under render (red).
 *   C6D · DG6 TIMELINE: handleAdd runs top to bottom; change(…) only asks for a render (amber, waiting); cards.get(id) → undefined
 *         (red); after the handler: render, commit (pink), the ref callback fills the map (green). Row 2: flushSync(…) holds
 *         render + commit inside the handler, so cards.get(id) → <li> (green).
 *   D7D · DG6 TIMELINE: render, commit, PAINT (the tooltip in its first spot: wrong place, on screen, red), then useEffect
 *         measures and React renders and paints again (green). Row 2: useLayoutEffect between commit and paint: ONE paint, right.
 * Colours (production/DIAGRAMS.md), always with a word: amber = waiting, green = kept / correct, red = wrong / discarded,
 * grey = old, pink (#EC4899) = commit, blue = the focus colour (render). Solid background for the whole scene; `opacity` (from
 * E09.tsx) is 1 until the speech has ended. Smallest text 28 px.
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO, K, fade} from '../../codealong';

const BLUE = K.focusBar;
const GREY = '#9AA4B8';
const AMBER = '#F59E0B';
const GREEN = '#34D399';
const RED = '#F87171';
const PINK = '#EC4899';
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

const Svg: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
    {children}
  </svg>
);

/** A labelled box; `tone` sets the border. */
const Box: React.FC<{x: number; y: number; w: number; h: number; o: number; tone?: string; fill?: string; children: React.ReactNode}> = ({x, y, w, h, o, tone = 'rgba(255,255,255,0.28)', fill = CARD, children}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, opacity: o, borderRadius: 16, background: fill, border: `4px solid ${tone}`, boxSizing: 'border-box',
    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8}}>{children}</div>
);

const Tag: React.FC<{text: string; color: string; size?: number}> = ({text, color, size = 30}) => (
  <div style={{fontFamily: FONT, fontSize: size, fontWeight: 700, color}}>{text}</div>
);

const Code: React.FC<{text: string; size?: number; color?: string}> = ({text, size = 38, color = '#FFFFFF'}) => (
  <div style={{fontFamily: MONO, fontSize: size, color, whiteSpace: 'nowrap'}}>{text}</div>
);

const Note: React.FC<{x: number; y: number; w: number; o: number; color: string; text: string; size?: number; align?: 'left' | 'center'}> = ({x, y, w, o, color, text, size = 30, align = 'center'}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, textAlign: align, fontFamily: FONT, fontSize: size, fontWeight: 700, color, opacity: o}}>{text}</div>
);

// =====================================================================================================================
// A9D · DG11 SNAPSHOT-STRIP, then DG7 REF-BOX: where the timer id goes
// =====================================================================================================================
/** The id the first delete stored: the real one from the capture (e9-s4-del2 logged `clear timer 5`). */
export const TIMER_ID = 5;
export const SnapshotDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p0b = fade(f, t0 + 50, 12); // the click lands a little after the card
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p3 = fade(f, t3, 12);
  const R1 = {x: 240, y: 190, w: 600, h: 250};
  const R2 = {x: 1080, y: 190, w: 600, h: 250};
  const REF = {x: 610, y: 640, w: 700, h: 190};
  const old = p1 > 0.5;
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="Each render has its own variables" o={p0} />
      {/* render 1 */}
      <Box x={R1.x} y={R1.y} w={R1.w} h={R1.h} o={p0 * (old ? 0.6 : 1)} tone={old ? GREY : BLUE}>
        <Tag text="render 1" color={old ? GREY : INK} size={34} />
        <Code text={p0b > 0.5 ? `timer = ${TIMER_ID}` : 'timer = 0'} size={44} color={p0b > 0.5 && !old ? AMBER : '#FFFFFF'} />
        <Tag text={old ? 'old render' : p0b > 0.5 ? 'id stored' : ' '} color={old ? GREY : AMBER} />
      </Box>
      <div style={{position: 'absolute', left: R1.x - 10, top: R1.y - 92, opacity: p0b, padding: '8px 22px', borderRadius: 12, border: `3px solid ${AMBER}`, background: 'rgba(245,158,11,0.14)',
        fontFamily: FONT, fontSize: 32, fontWeight: 700, color: '#FFFFFF'}}>click Delete</div>
      {/* render 2 */}
      <Box x={R2.x} y={R2.y} w={R2.w} h={R2.h} o={p1} tone={RED}>
        <Tag text="render 2" color={INK} size={34} />
        <Code text="timer = 0" size={44} />
        <Tag text="fresh variable" color={RED} />
      </Box>
      <Svg>
        <Arrow x1={R1.x + 150} y1={R1.y - 40} x2={R1.x + 150} y2={R1.y - 6} o={p0b} color={AMBER} />
        <Arrow x1={R1.x + R1.w + 12} y1={R1.y + R1.h / 2} x2={R2.x - 12} y2={R2.y + R2.h / 2} o={p1} color={GREY} />
        {/* b2: both renders point to the same box */}
        <Arrow x1={R1.x + R1.w / 2} y1={R1.y + R1.h + 10} x2={REF.x + 160} y2={REF.y - 10} o={p2} color={GREEN} />
        <Arrow x1={R2.x + R2.w / 2} y1={R2.y + R2.h + 10} x2={REF.x + REF.w - 160} y2={REF.y - 10} o={p2} color={GREEN} />
      </Svg>
      <Note x={R1.x + R1.w + 20} y={R1.y + R1.h / 2 + 14} w={R2.x - R1.x - R1.w - 40} o={p1} color={GREY} text="renders again" size={28} />
      {/* b2: the ref */}
      <Box x={REF.x} y={REF.y} w={REF.w} h={REF.h} o={p2} tone={GREEN}>
        <Tag text="timer ref · kept by React" color={INK} size={32} />
        <Code text={`current: ${TIMER_ID}`} size={44} color={GREEN} />
        <Tag text="the same box in every render" color={GREEN} size={28} />
      </Box>
      {/* b3: state */}
      <Note x={0} y={REF.y + REF.h + 50} w={1920} o={p3} color={GREY} text="state: kept too, but every set asks for a render" size={32} />
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// B5D · DG7 REF-BOX: when React fills the ref
// =====================================================================================================================
export const RefFillDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const filled = p1 > 0.5;
  const ST_Y = 200, ST_H = 200, ST_W = 470;
  const XS = [150, 725, 1300];
  const BOX = {x: 640, y: 600, w: 640, h: 170};
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="When React fills a ref" o={p0} />
      <Box x={XS[0]} y={ST_Y} w={ST_W} h={ST_H} o={p0} tone={BLUE}>
        <Tag text="render" color={INK} size={40} />
        <Tag text="working out the page" color={BLUE} />
      </Box>
      <Box x={XS[1]} y={ST_Y} w={ST_W} h={ST_H} o={p1} tone={PINK}>
        <Tag text="commit" color={INK} size={40} />
        <div style={{padding: '6px 18px', borderRadius: 10, background: '#FFFFFF'}}>
          <Code text="<input>" size={34} color="#202124" />
        </div>
        <Tag text="on the real page" color={PINK} size={28} />
      </Box>
      <Box x={XS[2]} y={ST_Y} w={ST_W} h={ST_H} o={p2} tone={GREEN}>
        <Tag text="handlers · effects" color={INK} size={40} />
        <Code text="inputRef.current.focus()" size={28} color={GREEN} />
      </Box>
      <Svg>
        <Arrow x1={XS[0] + ST_W + 10} y1={ST_Y + ST_H / 2} x2={XS[1] - 10} y2={ST_Y + ST_H / 2} o={p1} />
        <Arrow x1={XS[1] + ST_W + 10} y1={ST_Y + ST_H / 2} x2={XS[2] - 10} y2={ST_Y + ST_H / 2} o={p2} />
        {/* b1: the commit fills the box; b2: handlers read it */}
        <Arrow x1={XS[1] + ST_W / 2} y1={ST_Y + ST_H + 10} x2={BOX.x + BOX.w / 2} y2={BOX.y - 10} o={p1} color={PINK} />
        <Arrow x1={BOX.x + BOX.w - 80} y1={BOX.y - 10} x2={XS[2] + ST_W / 2} y2={ST_Y + ST_H + 10} o={p2} color={GREEN} dashed />
      </Svg>
      <Box x={BOX.x} y={BOX.y} w={BOX.w} h={BOX.h} o={p0} tone={filled ? GREEN : GREY}>
        <Tag text="inputRef" color={INK} size={32} />
        <Code text={filled ? 'current: <input>' : 'current: null'} size={42} color={filled ? GREEN : GREY} />
        <Tag text={filled ? 'filled at the commit' : 'empty'} color={filled ? GREEN : GREY} size={28} />
      </Box>
      <Note x={XS[0]} y={ST_Y + ST_H + 30} w={ST_W} o={p2} color={RED} text="don't read here" size={32} />
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// Timeline pieces (C6D, D7D): segments along a row, time left to right
// =====================================================================================================================
const Seg: React.FC<{x: number; y: number; w: number; h?: number; o: number; color: string; label: string; mono?: boolean; size?: number}> = ({x, y, w, h = 84, o, color, label, mono, size = 30}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 14, background: `${color}33`, border: `4px solid ${color}`, boxSizing: 'border-box', opacity: o,
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: mono ? MONO : FONT, fontSize: size, fontWeight: mono ? 400 : 700, color: '#FFFFFF', whiteSpace: 'nowrap',
    overflow: 'hidden'}}>{label}</div>
);
const RowLabel: React.FC<{y: number; text: string; o: number}> = ({y, text, o}) => (
  <div style={{position: 'absolute', left: 50, top: y, fontFamily: FONT, fontSize: 32, fontWeight: 700, color: K.dim, opacity: o}}>{text}</div>
);

// =====================================================================================================================
// C6D · DG6 TIMELINE: the handler, then the render (row 1); flushSync (row 2)
// =====================================================================================================================
export const FlushDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p0b = fade(f, t0 + 45, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p2b = fade(f, t2 + 40, 12);
  const p3 = fade(f, t3, 12);
  const Y1 = 260, Y2 = 690;
  const H0 = 120, HW = 900; // the handler bar
  const mark = (x: number, y: number, code: string, o: number, color: string) => (
    <>
      <div style={{position: 'absolute', left: x - 3, top: y - 18, width: 6, height: 120, background: color, opacity: o}} />
      <div style={{position: 'absolute', left: x - 200, width: 400, top: y - 74, textAlign: 'center', opacity: o}}>
        <Code text={code} size={32} color="#FFFFFF" />
      </div>
    </>
  );
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="React updates the page after the handler" o={p0} />
      <RowLabel y={Y1 - 70} text="now" o={p0} />
      <Seg x={H0} y={Y1} w={HW} o={p0} color={BLUE} label="handleAdd" mono size={36} />
      {mark(H0 + 260, Y1, 'change(…)', p0b, AMBER)}
      <Note x={H0 + 60} y={Y1 + 110} w={400} o={p0b} color={AMBER} text="render asked for · waiting" size={28} />
      {mark(H0 + 680, Y1, 'cards.get(id)', p1, RED)}
      <Note x={H0 + 520} y={Y1 + 110} w={320} o={p1} color={RED} text="undefined" size={32} />
      {/* b2: after the handler */}
      <Seg x={H0 + HW + 30} y={Y1} w={200} o={p2} color={BLUE} label="render" />
      <Seg x={H0 + HW + 250} y={Y1} w={200} o={p2} color={PINK} label="commit" />
      <Seg x={H0 + HW + 470} y={Y1} w={330} o={p2b} color={GREEN} label="map.set(id, <li>)" mono size={28} />
      <Note x={H0 + HW + 470} y={Y1 + 110} w={330} o={p2b} color={GREEN} text="ref callback · too late" size={28} />
      {/* b3: flushSync */}
      <div style={{position: 'absolute', left: 50, right: 50, top: Y2 - 150, height: 3, background: 'rgba(255,255,255,0.18)', opacity: p3}} />
      <RowLabel y={Y2 - 110} text="with flushSync" o={p3} />
      <Seg x={H0} y={Y2} w={HW + 500} o={p3} color={BLUE} label="" />
      <div style={{position: 'absolute', left: H0 + 26, top: Y2 + 22, opacity: p3}}>
        <Code text="handleAdd" size={36} />
      </div>
      <div style={{position: 'absolute', left: H0 + 260, top: Y2 - 60, width: 640, height: 204, borderRadius: 16, border: `4px dashed ${INK}`, boxSizing: 'border-box', opacity: p3}}>
        <div style={{position: 'absolute', left: 16, top: 6}}>
          <Code text="flushSync(…)" size={30} />
        </div>
      </div>
      <Seg x={H0 + 290} y={Y2 + 10} w={180} h={64} o={p3} color={BLUE} label="render" size={28} />
      <Seg x={H0 + 490} y={Y2 + 10} w={180} h={64} o={p3} color={PINK} label="commit" size={28} />
      <Seg x={H0 + 690} y={Y2 + 10} w={190} h={64} o={p3} color={GREEN} label="map.set" mono size={28} />
      {mark(H0 + 1100, Y2, 'cards.get(id)', p3, GREEN)}
      <Note x={H0 + 940} y={Y2 + 110} w={320} o={p3} color={GREEN} text="<li>" size={34} />
      <Svg>
        <Arrow x1={H0} y1={1000} x2={1820} y2={1000} o={p0} />
      </Svg>
      <Note x={1600} y={1012} w={220} o={p0} color={GREY} text="time" size={28} />
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// D7D · DG6 TIMELINE: paint before the effect (row 1), the layout effect before the paint (row 2)
// =====================================================================================================================
/** A tiny page: one card line, and the tooltip under it (cut off by the window's bottom edge) or above it. */
const MiniPage: React.FC<{x: number; y: number; o: number; above: boolean; tone: string; note: string}> = ({x, y, o, above, tone, note}) => (
  <div style={{position: 'absolute', left: x, top: y, width: 200, opacity: o}}>
    <div style={{position: 'relative', width: 200, height: 130, borderRadius: 10, background: '#FFFFFF', border: `4px solid ${tone}`, boxSizing: 'border-box', overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 20, right: 20, top: 74, height: 16, borderRadius: 4, background: '#9AA0A6'}} />
      <div style={{position: 'absolute', left: 40, width: 110, top: above ? 30 : 100, height: 36, borderRadius: 4, background: '#333333'}} />
    </div>
    <div style={{textAlign: 'center', marginTop: 8, fontFamily: FONT, fontSize: 28, fontWeight: 700, color: tone, whiteSpace: 'nowrap', marginLeft: -60, marginRight: -60}}>{note}</div>
  </div>
);
export const PaintDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p2b = fade(f, t2 + 40, 12);
  const p3 = fade(f, t3, 12);
  const p3b = fade(f, t3 + 40, 12);
  const Y1 = 220, Y2 = 680;
  const X = 220;
  const W = 150; // render / commit / paint width
  const G = 16;
  const x = (i: number) => X + i * (W + G);
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="When the browser paints" o={p0} />
      <RowLabel y={Y1 - 64} text="useEffect" o={p0} />
      <Seg x={x(0)} y={Y1} w={W} o={p0} color={BLUE} label="render" />
      <Seg x={x(1)} y={Y1} w={W} o={p0} color={PINK} label="commit" />
      <Seg x={x(2)} y={Y1} w={W} o={p1} color={INK} label="paint" />
      <MiniPage x={x(2) - 25} y={Y1 + 110} o={p0} above={false} tone={p1 > 0.5 ? RED : GREY} note={p1 > 0.5 ? 'wrong place, on screen' : 'first spot'} />
      {/* b2: the effect after the paint, then everything again */}
      <Seg x={x(3)} y={Y1} w={340} o={p2} color={AMBER} label="effect: measure, setTop" size={28} />
      <Seg x={x(3) + 340 + G} y={Y1} w={W} o={p2b} color={BLUE} label="render" />
      <Seg x={x(3) + 340 + G + (W + G)} y={Y1} w={W} o={p2b} color={PINK} label="commit" />
      <Seg x={x(3) + 340 + G + 2 * (W + G)} y={Y1} w={W} o={p2b} color={INK} label="paint" />
      <MiniPage x={x(3) + 340 + G + 2 * (W + G) - 25} y={Y1 + 110} o={p2b} above tone={GREEN} note="right place" />
      {/* b3: the layout effect */}
      <div style={{position: 'absolute', left: 50, right: 50, top: Y2 - 110, height: 3, background: 'rgba(255,255,255,0.18)', opacity: p3}} />
      <RowLabel y={Y2 - 64} text="useLayoutEffect" o={p3} />
      <Seg x={x(0)} y={Y2} w={W} o={p3} color={BLUE} label="render" />
      <Seg x={x(1)} y={Y2} w={W} o={p3} color={PINK} label="commit" />
      <Seg x={x(2)} y={Y2} w={380} o={p3} color={GREEN} label="layout effect: measure" size={28} />
      <Seg x={x(2) + 380 + G} y={Y2} w={W} o={p3b} color={BLUE} label="render" />
      <Seg x={x(2) + 380 + G + (W + G)} y={Y2} w={W} o={p3b} color={PINK} label="commit" />
      <Seg x={x(2) + 380 + G + 2 * (W + G)} y={Y2} w={W} o={p3b} color={INK} label="paint" />
      <MiniPage x={x(2) + 380 + G + 2 * (W + G) - 25} y={Y2 + 110} o={p3b} above tone={GREEN} note="first paint: right place" />
      <Svg>
        <Arrow x1={X} y1={1030} x2={1840} y2={1030} o={p0} />
      </Svg>
    </AbsoluteFill>
  );
};
