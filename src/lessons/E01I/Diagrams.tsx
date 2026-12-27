/**
 * E01I (interview version): the full-screen diagrams and cards. Every part appears on a frame the caller gives (a WORD of the
 * voice, see E01I.tsx W()), so a picture lands when the teacher says it. Colours as E01: blue = rendered, green = the same /
 * kept, pink = different (the commit's change), red = removed.
 *   A6  RenderTree     Playlist → SongList → three Songs; Playlist lights on its state change, then each level, top-down.
 *   B4  HouseDrawing   the real page (a house) and the virtual DOM (a drawing of it): new drawing, compare, fix one part.
 *   B8  TriggerRenderCommit  three boxes (+ paint), lit one by one; first render vs re-render line under them.
 *   C5  CompareTrees   old and new tree of Blue Sky's <li>; pairs turn green top-down; the button text turns pink; 1 change.
 *   C13 TwoRules       div → div (kept) · div → section (removed, built new); keys line.
 *   AnswerCard / QuestionCard / TitleOnlyCard / SummaryCard: the interview cards.
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO, K, fade} from '../../codealong';

const PINK = '#EC4899';
const GREEN = '#34D399';
const RED = '#F87171';
const BLUE = K.focusBar;
const TEXT = '#E6E9EF';

const Box: React.FC<{x: number; y: number; w: number; h: number; o?: number; lit?: number; color?: string; dashed?: boolean; children?: React.ReactNode}> = ({
  x, y, w, h, o = 1, lit = 0, color = BLUE, dashed, children}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, opacity: o}}>
    <div style={{position: 'absolute', inset: 0, borderRadius: 14, background: '#1B2130', border: '3px solid rgba(255,255,255,0.28)', boxSizing: 'border-box'}} />
    <div style={{position: 'absolute', inset: 0, borderRadius: 14, background: `${color}2E`, border: `4px ${dashed ? 'dashed' : 'solid'} ${color}`, boxSizing: 'border-box',
      boxShadow: `0 0 0 8px ${color}2A`, opacity: lit}} />
    <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>{children}</div>
  </div>
);
const Name: React.FC<{t: string; sub?: string; size?: number; c?: string}> = ({t, sub, size = 38, c = K.comp}) => (
  <>
    <div style={{fontFamily: MONO, fontSize: size, color: c}}>{t}</div>
    {sub ? <div style={{fontFamily: FONT, fontSize: 26, color: K.dim, marginTop: 2}}>{sub}</div> : null}
  </>
);
const Line: React.FC<{x1: number; y1: number; x2: number; y2: number; o?: number; color?: string; head?: boolean; straight?: boolean; w?: number}> = ({
  x1, y1, x2, y2, o = 1, color = '#9AA4B8', head, straight, w = 4}) => {
  const d = straight ? `M ${x1} ${y1} L ${x2} ${y2}` : `M ${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}`;
  const ang = straight ? Math.atan2(y2 - y1, x2 - x1) : Math.PI / 2;
  const hx = (a: number) => x2 - 20 * Math.cos(ang + a);
  const hy = (a: number) => y2 - 20 * Math.sin(ang + a);
  return (
    <g opacity={o}>
      <path d={d} fill="none" stroke={color} strokeWidth={w} />
      {head ? <path d={`M ${hx(0.5)} ${hy(0.5)} L ${x2} ${y2} L ${hx(-0.5)} ${hy(-0.5)}`} fill="none" stroke={color} strokeWidth={w} /> : null}
    </g>
  );
};
const Title: React.FC<{text: string; o: number; top?: number}> = ({text, o, top = 50}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', fontFamily: FONT, fontSize: 44, fontWeight: 700, color: TEXT, opacity: o}}>{text}</div>
);
const Pill: React.FC<{text: React.ReactNode; o: number; top: number; color?: string}> = ({text, o, top, color = PINK}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', opacity: o}}>
    <div style={{padding: '12px 34px', borderRadius: 40, background: `${color}29`, border: `3px solid ${color}`, fontFamily: FONT, fontSize: 38, fontWeight: 700, color: '#FFFFFF', whiteSpace: 'nowrap'}}>{text}</div>
  </div>
);
type P = {f: number; opacity: number};

// =====================================================================================================================
// A6 · the render tree: t = [boxes Playlist, SongList, songs, Playlist lit, SongList lit, songs lit, rule arrow]
// =====================================================================================================================
export const RenderTree: React.FC<P & {t: number[]}> = ({f, opacity, t}) => {
  const [aP, aL, aS, lP, lL, lS, rule] = t;
  const W = 420, H = 104, CX = 760, Y = [200, 470, 760];
  const songX = (i: number) => CX + (i - 1) * 520 - W / 2;
  const SONGS = ['Blue Sky', 'Long Road', 'Night Drive'];
  const ru = fade(f, rule, 14);
  return (
    <AbsoluteFill style={{background: K.desk, opacity}}>
      <Title text="Our app as a tree" o={fade(f, aP, 12)} />
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <Line x1={CX} y1={Y[0] + H} x2={CX} y2={Y[1]} o={fade(f, aL, 12)} />
        {SONGS.map((_, i) => <Line key={i} x1={CX} y1={Y[1] + H} x2={songX(i) + W / 2} y2={Y[2]} o={fade(f, aS, 12)} />)}
        <Line x1={1690} y1={230} x2={1690} y2={820} o={ru} color={BLUE} head straight w={6} />
      </svg>
      <Box x={CX - W / 2} y={Y[0]} w={W} h={H} o={fade(f, aP, 12)} lit={fade(f, lP, 10)}><Name t="Playlist" /></Box>
      <div style={{position: 'absolute', left: CX + W / 2 - 120, top: Y[0] - 28, padding: '4px 14px', borderRadius: 10, background: '#2A3142', border: `2px solid ${BLUE}`,
        fontFamily: MONO, fontSize: 28, color: TEXT, opacity: fade(f, lP - 20, 10)}}>likes</div>
      <Box x={CX - W / 2} y={Y[1]} w={W} h={H} o={fade(f, aL, 12)} lit={fade(f, lL, 10)}><Name t="SongList" /></Box>
      {SONGS.map((s, i) => (
        <Box key={s} x={songX(i)} y={Y[2]} w={W} h={H + 16} o={fade(f, aS + i * 4, 12)} lit={fade(f, lS + i * 4, 10)}><Name t="Song" sub={s} /></Box>
      ))}
      <div style={{position: 'absolute', left: 1450, width: 480, top: 850, textAlign: 'center', fontFamily: FONT, fontSize: 36, fontWeight: 600, color: TEXT, opacity: ru}}>
        from the state, down<br /><span style={{color: K.dim}}>never up</span>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// B4 · house and drawing: t = [house + drawing, new drawing, compare (one part pink), fix that part in the house]
// =====================================================================================================================
const House: React.FC<{x: number; y: number; s?: number; door: string; o: number; paper?: boolean; hi?: number}> = ({x, y, s = 1, door, o, paper, hi = 0}) => {
  const st = paper ? '#9AA4B8' : TEXT;
  const fill = paper ? 'none' : '#2A3142';
  return (
    <svg width={360 * s} height={340 * s} viewBox="0 0 360 340" style={{position: 'absolute', left: x, top: y, opacity: o, overflow: 'visible'}}>
      {paper ? <rect x={-20} y={-20} width={400} height={380} rx={12} fill="#F4F1E8" opacity={0.08} stroke="#9AA4B8" strokeWidth={3} strokeDasharray="10 8" /> : null}
      <path d="M 30 150 L 180 30 L 330 150 Z" fill={fill} stroke={st} strokeWidth={6} strokeDasharray={paper ? '14 8' : undefined} />
      <rect x={60} y={150} width={240} height={170} fill={fill} stroke={st} strokeWidth={6} strokeDasharray={paper ? '14 8' : undefined} />
      <rect x={95} y={185} width={60} height={50} fill="none" stroke={st} strokeWidth={5} />
      <rect x={205} y={220} width={62} height={100} fill={hi > 0 ? `rgba(236,72,153,${0.5 * hi})` : 'none'} stroke={hi > 0 ? PINK : st} strokeWidth={hi > 0 ? 7 : 5} />
      <text x={236} y={282} textAnchor="middle" fontFamily="JetBrains Mono" fontSize={38} fill={hi > 0.5 ? '#FFFFFF' : st}>{door}</text>
    </svg>
  );
};
export const HouseDrawing: React.FC<P & {t: number[]}> = ({f, opacity, t}) => {
  const [a0, a1, a2, a3] = t;
  const lab = (x: number, text: string, o: number, c = K.dim) => (
    <div style={{position: 'absolute', left: x, width: 420, top: 690, textAlign: 'center', fontFamily: FONT, fontSize: 34, fontWeight: 600, color: c, opacity: o}}>{text}</div>
  );
  const fixed = fade(f, a3 + 20, 12);
  return (
    <AbsoluteFill style={{background: K.desk, opacity}}>
      <Title text="The real page and its drawing" o={fade(f, a0, 12)} />
      <House x={170} y={300} door={fixed > 0.5 ? '2' : '1'} o={fade(f, a0, 12)} hi={fade(f, a3 + 20, 10) * (1 - fade(f, a3 + 70, 20))} />
      {lab(140, 'the real page (the house)', fade(f, a0, 12), TEXT)}
      <House x={790} y={300} door="1" o={fade(f, a0 + 12, 12)} paper />
      {lab(760, 'old drawing', fade(f, a0 + 12, 12))}
      <House x={1400} y={300} door="2" o={fade(f, a1, 12)} paper hi={fade(f, a2 + 10, 10)} />
      {lab(1370, 'new drawing', fade(f, a1, 12))}
      <div style={{position: 'absolute', left: 1210, top: 450, fontFamily: FONT, fontSize: 44, fontWeight: 700, color: K.dim, opacity: fade(f, a2, 12)}}>vs</div>
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <Line x1={1580} y1={790} x2={420} y2={790} o={fade(f, a3, 12)} color={PINK} head straight w={5} />
      </svg>
      <Pill text="fix only the part that is different" o={fade(f, a3, 12)} top={830} />
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// B8 · trigger → render → commit (→ paint): t = [trigger, render, commit, paint, the bottom line]
// =====================================================================================================================
export const TriggerRenderCommit: React.FC<P & {t: number[]}> = ({f, opacity, t}) => {
  const [aT, aR, aC, aPaint, aLine] = t;
  const BX = [90, 670, 1250];
  const BW = 520, BH = 300, Y = 300;
  const boxes = [
    {n: '1', h: 'Trigger', a: aT, l1: 'setLikes(…)', l2: 'tells React to update'},
    {n: '2', h: 'Render', a: aR, l1: 'call the components', l2: 'build the new tree · page unchanged'},
    {n: '3', h: 'Commit', a: aC, l1: 'change the real DOM', l2: 'only what is different'},
  ];
  const cur = f >= aC ? 2 : f >= aR ? 1 : 0;
  return (
    <AbsoluteFill style={{background: K.desk, opacity}}>
      <Title text="Every screen update: three steps" o={fade(f, aT - 10, 12)} />
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <Line x1={BX[0] + BW + 6} y1={Y + BH / 2} x2={BX[1] - 8} y2={Y + BH / 2} o={fade(f, aR, 12)} head straight />
        <Line x1={BX[1] + BW + 6} y1={Y + BH / 2} x2={BX[2] - 8} y2={Y + BH / 2} o={fade(f, aC, 12)} head straight />
      </svg>
      {boxes.map((b, i) => (
        <Box key={b.h} x={BX[i]} y={Y} w={BW} h={BH} o={fade(f, b.a, 12)} lit={i === cur ? fade(f, b.a, 10) : 0.25} color={i === 2 ? PINK : BLUE}>
          <div style={{fontFamily: FONT, fontSize: 30, color: K.dim}}>step {b.n}</div>
          <div style={{fontFamily: FONT, fontSize: 58, fontWeight: 700, color: TEXT, marginTop: 4}}>{b.h}</div>
          <div style={{fontFamily: MONO, fontSize: 30, color: K.comp, marginTop: 18}}>{b.l1}</div>
          <div style={{fontFamily: FONT, fontSize: 28, color: K.dim, marginTop: 8}}>{b.l2}</div>
        </Box>
      ))}
      <div style={{position: 'absolute', left: BX[2] + BW - 200, top: Y + BH + 30, fontFamily: FONT, fontSize: 32, color: TEXT, opacity: fade(f, aPaint, 12)}}>
        → the browser paints 🖌
      </div>
      <div style={{position: 'absolute', left: 120, right: 120, top: 800, textAlign: 'center', fontFamily: FONT, fontSize: 36, fontWeight: 600, color: TEXT, opacity: fade(f, aLine, 12)}}>
        first render: the commit <span style={{color: GREEN}}>creates everything</span>
        <span style={{color: K.dim}}>{'   ·   '}</span>
        re-render: the commit <span style={{color: PINK}}>changes only the difference</span>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// C5 · compare the old and new tree of Blue Sky: t = [trees, li same, title same, input same, button different, 1 change]
// =====================================================================================================================
export const CompareTrees: React.FC<P & {t: number[]}> = ({f, opacity, t}) => {
  const [a0, sLi, sTitle, sInput, sBtn, sOne] = t;
  const PW = 760;
  const side = (k: number) => {
    const X = k === 0 ? 140 : 1020;
    const cx = X + PW / 2;
    const o = fade(f, a0 + k * 20, 12);
    const kids = [{t: '"Blue Sky"', s: sTitle}, {t: 'input', s: sInput}, {t: 'button', s: sBtn}];
    const kx = (i: number) => X + i * 260;
    return (
      <React.Fragment key={k}>
        <div style={{position: 'absolute', left: X, width: PW, top: 150, textAlign: 'center', fontFamily: FONT, fontSize: 34, fontWeight: 600, color: K.dim, opacity: o}}>
          {k === 0 ? 'before the click' : 'the re-render'}
        </div>
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
          {kids.map((_, i) => <Line key={i} x1={cx} y1={330} x2={kx(i) + 120} y2={470} o={o} />)}
        </svg>
        <Box x={cx - 120} y={230} w={240} h={100} o={o} lit={fade(f, sLi, 10)} color={GREEN}><Name t="li" /></Box>
        {kids.map((c, i) => {
          const isBtn = i === 2;
          const pink = isBtn ? fade(f, sBtn, 10) : 0;
          return (
            <Box key={i} x={kx(i)} y={470} w={240} h={150} o={o} lit={isBtn ? fade(f, sBtn - 30, 10) : fade(f, c.s, 10)} color={GREEN}>
              <Name t={c.t} size={34} c={i === 0 ? '#CE9178' : K.comp} />
              {isBtn ? (
                <div style={{fontFamily: MONO, fontSize: 28, color: TEXT, marginTop: 6, padding: '0 10px', borderRadius: 8, background: `rgba(236,72,153,${0.3 * pink})`,
                  outline: pink > 0 && k === 1 ? `3px solid rgba(236,72,153,${pink})` : undefined}}>Plays: {k === 0 ? 0 : 1}</div>
              ) : i === 1 ? <div style={{fontFamily: FONT, fontSize: 24, color: K.dim, marginTop: 6}}>with your text</div> : null}
            </Box>
          );
        })}
      </React.Fragment>
    );
  };
  return (
    <AbsoluteFill style={{background: K.desk, opacity}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 50, textAlign: 'center', fontFamily: FONT, fontSize: 34, fontWeight: 600, opacity: fade(f, sLi, 10)}}>
        <span style={{color: GREEN}}>green: same type, kept</span><span style={{color: K.dim}}>{'   ·   '}</span><span style={{color: PINK}}>pink: different</span>
      </div>
      <div style={{position: 'absolute', left: 900, width: 120, top: 400, textAlign: 'center', fontFamily: FONT, fontSize: 40, fontWeight: 700, color: K.dim, opacity: fade(f, a0 + 20, 12)}}>vs</div>
      {side(0)}
      {side(1)}
      <Pill text={<>1 change → the page <span style={{fontFamily: MONO, fontWeight: 400, color: '#F9A8D4'}}>(0 → 1)</span></>} o={fade(f, sOne, 12)} top={760} />
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// C13 · the two rules: t = [rule one, rule two, the place line, keys line]
// =====================================================================================================================
export const TwoRules: React.FC<P & {t: number[]}> = ({f, opacity, t}) => {
  const [r1, r2, place, keys] = t;
  const col = (x: number, o: number, to: string, color: string, head: string, l1: string, l2: string) => (
    <div style={{position: 'absolute', left: x, top: 170, width: 760, opacity: o}}>
      <div style={{textAlign: 'center', fontFamily: FONT, fontSize: 40, fontWeight: 700, color}}>{head}</div>
      <div style={{position: 'relative', height: 360}}>
        <Box x={60} y={60} w={240} h={110} lit={1} color={K.dim}><Name t="div" /></Box>
        <div style={{position: 'absolute', left: 320, top: 88, fontFamily: FONT, fontSize: 48, color: K.dim}}>→</div>
        <Box x={430} y={60} w={260} h={110} lit={1} color={color}><Name t={to} /></Box>
        <div style={{position: 'absolute', left: 0, right: 0, top: 210, textAlign: 'center', fontFamily: FONT, fontSize: 36, fontWeight: 600, color: TEXT}}>{l1}</div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 262, textAlign: 'center', fontFamily: FONT, fontSize: 32, color}}>{l2}</div>
      </div>
    </div>
  );
  return (
    <AbsoluteFill style={{background: K.desk, opacity}}>
      <Title text="Reconciliation: two rules" o={fade(f, r1 - 10, 12)} />
      {col(120, fade(f, r1, 12), 'div', GREEN, 'Rule 1 · same type, same place', 'kept', 'its state stays')}
      {col(1040, fade(f, r2, 12), 'section', RED, 'Rule 2 · different type, same place', 'removed, built new', 'its state is lost')}
      <Pill text="state belongs to a place in the tree" o={fade(f, place, 12)} top={660} color={BLUE} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 820, textAlign: 'center', fontFamily: FONT, fontSize: 34, color: K.dim, opacity: fade(f, keys, 12)}}>
        In lists, <span style={{fontFamily: MONO, color: TEXT}}>key</span> tells React which item is which
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// Cards
// =====================================================================================================================
const CardShell: React.FC<{opacity: number; children: React.ReactNode}> = ({opacity, children}) => (
  <AbsoluteFill style={{background: K.desk, opacity}}>
    <div style={{position: 'absolute', left: 170, right: 170, top: 110, bottom: 120, borderRadius: 28, background: '#141925', border: '2px solid rgba(255,255,255,0.12)',
      padding: '60px 80px', boxSizing: 'border-box', fontFamily: FONT}}>{children}</div>
  </AbsoluteFill>
);
/** 🎤 answer card: the question, then each answer line from its frame. */
export const AnswerCard: React.FC<P & {question: string; qAt: number; lines: [number, string][]}> = ({f, opacity, question, qAt, lines}) => (
  <CardShell opacity={opacity}>
    <div style={{fontSize: 34, fontWeight: 700, color: BLUE, letterSpacing: 1}}>🎤  Answer it like this</div>
    <div style={{fontSize: 46, fontWeight: 700, color: TEXT, marginTop: 22, opacity: fade(f, qAt, 12)}}>“{question}”</div>
    <div style={{height: 3, width: 120, background: BLUE, borderRadius: 2, margin: '30px 0 26px', opacity: fade(f, qAt, 12)}} />
    {lines.map(([a, l], i) => (
      <div key={i} style={{display: 'flex', gap: 22, alignItems: 'flex-start', fontSize: 36, lineHeight: 1.35, color: TEXT, marginTop: 16, opacity: fade(f, a, 12), transform: `translateY(${(1 - fade(f, a, 12)) * 10}px)`}}>
        <span style={{color: BLUE, fontWeight: 700}}>•</span><span>{l}</span>
      </div>
    ))}
  </CardShell>
);
/** Interview question card: "Qn" + the question; the short answer (and its notes) from its frames. */
export const QuestionCard: React.FC<P & {n: number; question: string; qAt: number; answer: string; aAt: number; notes: [number, string][]}> = ({
  f, opacity, n, question, qAt, answer, aAt, notes}) => (
  <CardShell opacity={opacity}>
    <div style={{fontSize: 34, fontWeight: 700, color: K.dim, letterSpacing: 1}}>Interview question {n} of 8</div>
    <div style={{fontSize: 54, fontWeight: 700, color: TEXT, marginTop: 22, lineHeight: 1.2, opacity: fade(f, qAt, 12)}}>“{question}”</div>
    <div style={{marginTop: 54, opacity: fade(f, aAt, 12), transform: `translateY(${(1 - fade(f, aAt, 12)) * 10}px)`}}>
      <span style={{display: 'inline-block', padding: '10px 28px', borderRadius: 14, background: 'rgba(79,140,255,0.18)', border: `3px solid ${BLUE}`, fontSize: 46, fontWeight: 700, color: '#FFFFFF'}}>{answer}</span>
    </div>
    {notes.map(([a, l], i) => (
      <div key={i} style={{display: 'flex', gap: 22, fontSize: 36, lineHeight: 1.35, color: TEXT, marginTop: 22, opacity: fade(f, a, 12)}}>
        <span style={{color: BLUE, fontWeight: 700}}>•</span><span>{l}</span>
      </div>
    ))}
  </CardShell>
);
export const TitleOnlyCard: React.FC<P & {title: string; sub: string; subAt: number}> = ({f, opacity, title, sub, subAt}) => (
  <AbsoluteFill style={{background: K.desk, opacity, fontFamily: FONT}}>
    <div style={{position: 'absolute', left: 260, right: 260, top: 380}}>
      <div style={{fontSize: 96, fontWeight: 700, color: '#F3F5F9'}}>{title}</div>
      <div style={{height: 4, width: 140, background: BLUE, borderRadius: 2, marginTop: 30}} />
      <div style={{fontSize: 40, color: K.dim, marginTop: 40, opacity: fade(f, subAt, 12)}}>{sub}</div>
    </div>
  </AbsoluteFill>
);
/** The close: trigger -> render -> commit, built step by step. Reconciliation is shown INSIDE render (the comparison is
 * part of rendering, as react.dev describes it): t = [trigger, render, its "compare" line, commit]. */
export const SummaryCard: React.FC<P & {t: number[]; tail: number}> = ({f, opacity, t, tail}) => {
  const steps: [string, string, string?][] = [['state change', 'trigger'], ['render', 'new tree (virtual DOM)', 'compare with the old tree = reconciliation'], ['commit', 'change only the difference']];
  const at = [t[0], t[1], t[3]];
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontFamily: FONT}}>
      <Title text="Say it in an interview" o={fade(f, t[0] - 20, 12)} top={150} />
      <div style={{position: 'absolute', left: 80, right: 80, top: 380, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22}}>
        {steps.map(([h, s, extra], i) => (
          <React.Fragment key={h}>
            {i > 0 ? <div style={{fontSize: 52, color: K.dim, opacity: fade(f, at[i], 12)}}>→</div> : null}
            <div style={{width: i === 1 ? 520 : 400, height: 260, borderRadius: 18, background: '#1B2130', border: `4px solid ${i === 2 ? PINK : BLUE}`, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', opacity: fade(f, at[i], 12)}}>
              <div style={{fontSize: 46, fontWeight: 700, color: TEXT}}>{h}</div>
              <div style={{fontSize: 28, color: K.dim, marginTop: 10, textAlign: 'center', padding: '0 16px'}}>{s}</div>
              {extra ? <div style={{fontSize: 28, color: TEXT, marginTop: 14, textAlign: 'center', padding: '0 16px', opacity: fade(f, t[2], 12)}}>+ {extra}</div> : null}
            </div>
          </React.Fragment>
        ))}
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 760, textAlign: 'center', fontSize: 38, color: K.dim, opacity: fade(f, tail, 12)}}>
        Learn next: <span style={{color: TEXT}}>keys in lists</span> and <span style={{fontFamily: MONO, color: TEXT}}>memo</span>
      </div>
    </AbsoluteFill>
  );
};
