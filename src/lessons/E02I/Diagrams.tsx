/**
 * E02I (interview version, "Why state doesn't update immediately"): the full-screen diagrams and cards. Every part appears on
 * a frame the caller gives (a WORD of the voice, see E02I.tsx W()). Colours: blue = rendered, grey = old render,
 * amber = waiting (a request for a new render), green = result.
 *   A6  SnapshotDiagram  Render 1 (cups = 0, its handleAdd sees 0) → the click asks for a new render → Render 2 (cups = 1).
 *   C8  QueueDiagram     three `cups + 1` entries ("set to 1") → 1; three `c => c + 1` → 1, 2, 3; one render.
 *   AnswerCard / QuestionCard / TitleOnlyCard / TermCard / SummaryCard: the interview cards.
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO, K, fade} from '../../codealong';

const BLUE = K.focusBar;
const GREY = '#6B7280';
const AMBER = '#F59E0B';
const GREEN = '#34D399';
const TEXT = '#E6E9EF';
type P = {f: number; opacity: number};

const Caption: React.FC<{text: string; o: number; top?: number}> = ({text, o, top = 60}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', fontFamily: FONT, fontSize: 44, fontWeight: 700, color: TEXT, opacity: o}}>{text}</div>
);
const Rule: React.FC<{text: string; o: number; top: number}> = ({text, o, top}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', opacity: o}}>
    <div style={{display: 'inline-block', padding: '12px 34px', borderRadius: 40, border: `3px solid ${BLUE}`, background: 'rgba(79,140,255,0.14)', fontFamily: FONT, fontSize: 40,
      fontWeight: 700, color: '#FFFFFF'}}>{text}</div>
  </div>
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
// A6 · SNAPSHOT-STRIP: t = [first render, the click + request, the new render (first goes grey), the rule]
// =====================================================================================================================
const RenderCard: React.FC<{x: number; y: number; title: string; cups: number; o: number; old: number; tag?: string; tagO?: number; lit: number}> = ({
  x, y, title, cups, o, old, tag, tagO = 0, lit}) => {
  const W = 620, H = 470;
  const border = old > 0.5 ? GREY : lit > 0.5 ? BLUE : 'rgba(255,255,255,0.28)';
  return (
    <div style={{position: 'absolute', left: x, top: y, width: W, height: H, opacity: o * (1 - 0.2 * old)}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: 18, background: '#1B2130', border: `4px ${old > 0.5 ? 'dashed' : 'solid'} ${border}`, boxSizing: 'border-box',
        boxShadow: lit > 0.5 && old < 0.5 ? `0 0 0 8px rgba(79,140,255,${0.18 * lit})` : undefined}} />
      <div style={{position: 'absolute', left: 36, top: 26, fontFamily: FONT, fontSize: 38, fontWeight: 700, color: TEXT}}>{title}</div>
      <div style={{position: 'absolute', left: 36, top: 84, fontFamily: FONT, fontSize: 28, color: old > 0.5 ? '#9AA4B8' : lit > 0.5 ? BLUE : K.dim, fontWeight: 600}}>
        {old > 0.5 ? 'old render' : 'a call of TeaShop'}
      </div>
      <div style={{position: 'absolute', left: 36, top: 150, fontFamily: MONO, fontSize: 56, color: TEXT}}>
        <span style={{color: K.attr ?? TEXT}}>cups</span> = <span style={{fontWeight: 700}}>{cups}</span>
      </div>
      {tag ? (
        <div style={{position: 'absolute', left: 380, top: 160, padding: '4px 16px', borderRadius: 10, border: `3px solid ${GREY}`, fontFamily: FONT, fontSize: 28, fontWeight: 600,
          color: '#C9CED8', opacity: tagO}}>{tag}</div>
      ) : null}
      <div style={{position: 'absolute', left: 36, right: 36, top: 270, height: 150, borderRadius: 14, border: '3px solid rgba(255,255,255,0.28)', background: '#232A3A',
        display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: 30}}>
        <div style={{fontFamily: MONO, fontSize: 40, color: K.fn ?? TEXT}}>handleAdd</div>
        <div style={{fontFamily: FONT, fontSize: 32, color: K.dim, marginTop: 6}}>sees <span style={{fontFamily: MONO, color: TEXT}}>cups = {cups}</span></div>
      </div>
    </div>
  );
};

export const SnapshotDiagram: React.FC<P & {t: number[]}> = ({f, opacity, t}) => {
  const [p0, p1, p2, p3] = t.map((x) => fade(f, x, 12));
  const C1 = {x: 140, y: 230};
  const C2 = {x: 1160, y: 230};
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="Each render is its own call of TeaShop" o={p0} />
      <RenderCard x={C1.x} y={C1.y} title="Render 1" cups={0} o={p0} old={p2} lit={p0} tag="still 0" tagO={p1} />
      <div style={{position: 'absolute', left: C1.x + 520, top: C1.y + 300, opacity: p1}}>
        <svg width={48} height={56} viewBox="0 0 24 28">
          <path d="M2 2 L2 22 L7.5 17 L11 25 L14.5 23.5 L11 16 L18 16 Z" fill="#FFF" stroke="#000" strokeWidth={1.6} strokeLinejoin="round" />
        </svg>
      </div>
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <Arrow x1={C1.x + 600} y1={C1.y + 345} x2={C2.x - 10} y2={C1.y + 345} o={p1} color={AMBER} dashed />
      </svg>
      <div style={{position: 'absolute', left: C1.x + 640, width: 360, top: C1.y + 200, textAlign: 'center', opacity: p1}}>
        <div style={{display: 'inline-block', padding: '8px 18px', borderRadius: 12, border: `3px solid ${AMBER}`, background: 'rgba(245,158,11,0.14)', fontFamily: MONO, fontSize: 36, color: TEXT}}>setCups(1)</div>
      </div>
      <div style={{position: 'absolute', left: C1.x + 640, width: 360, top: C1.y + 380, textAlign: 'center', fontFamily: FONT, fontSize: 30, fontWeight: 600, color: AMBER, opacity: p1}}>
        asks for a new render
      </div>
      <RenderCard x={C2.x} y={C2.y} title="Render 2" cups={1} o={p2} old={0} lit={p2} />
      <Rule text="each render keeps its own state (a snapshot)" o={p3} top={800} />
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// C8 · UPDATE-QUEUE: t = [the queue idea, the values row, the updaters row, one render]
// =====================================================================================================================
const Entry: React.FC<{x: number; y: number; code: string; note?: string; o: number; done: number}> = ({x, y, code, note, o, done}) => (
  <div style={{position: 'absolute', left: x, top: y, width: 300, height: 130, opacity: o}}>
    <div style={{position: 'absolute', inset: 0, borderRadius: 14, background: '#1B2130', border: `3px solid ${done > 0.5 ? BLUE : 'rgba(255,255,255,0.28)'}`, boxSizing: 'border-box'}} />
    <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{fontFamily: MONO, fontSize: 38, color: TEXT}}>{code}</div>
      {note ? <div style={{fontFamily: FONT, fontSize: 28, color: K.dim, marginTop: 6}}>{note}</div> : null}
    </div>
  </div>
);
const Value: React.FC<{x: number; y: number; v: number; o: number}> = ({x, y, v, o}) => (
  <div style={{position: 'absolute', left: x - 40, top: y, width: 80, height: 70, borderRadius: 35, display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: '#232A3A', border: '3px solid #9AA4B8', fontFamily: MONO, fontSize: 40, fontWeight: 700, color: '#FFFFFF', opacity: o}}>{v}</div>
);

export const QueueDiagram: React.FC<P & {t: number[]; steps: [number[], number[]]}> = ({f, opacity, t, steps}) => {
  const p0 = fade(f, t[0], 12);
  const p3 = fade(f, t[3], 12);
  const X0 = 140;
  const EX = (i: number) => 330 + i * 360;
  const RX = 1460;
  // vals[0] = the start value, vals[1..3] = after each entry; at[k] = the frame value k appears (at[4] = the result)
  const row = (y: number, title: string, code: string, note: string | undefined, vals: number[], at: number[], rowO: number) => {
    const vo = (k: number) => fade(f, at[k], 8);
    return (
      <div style={{position: 'absolute', inset: 0, opacity: rowO}}>
        <div style={{position: 'absolute', left: X0 - 40, top: y - 64, fontFamily: MONO, fontSize: 34, color: K.dim}}>{title}</div>
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
          {[0, 1, 2].map((i) => <Arrow key={i} x1={i === 0 ? X0 + 44 : EX(i - 1) + 300} y1={y + 65} x2={EX(i) - 8} y2={y + 65} />)}
          <Arrow x1={EX(2) + 300} y1={y + 65} x2={RX - 8} y2={y + 65} />
        </svg>
        <Value x={X0} y={y + 30} v={vals[0]} o={Math.max(0.35, vo(0))} />
        {[0, 1, 2].map((i) => (
          <React.Fragment key={i}>
            <Entry x={EX(i)} y={y} code={code} note={note} o={1} done={vo(i + 1)} />
            <Value x={EX(i) + 150} y={y + 150} v={vals[i + 1]} o={vo(i + 1)} />
          </React.Fragment>
        ))}
        <div style={{position: 'absolute', left: RX, top: y + 18, width: 230, height: 94, borderRadius: 16, border: `4px solid ${GREEN}`, background: 'rgba(52,211,153,0.16)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontSize: 50, fontWeight: 700, color: '#FFFFFF', opacity: vo(4)}}>= {vals[3]}</div>
      </div>
    );
  };
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="One click on Add three: React handles the queue" o={p0} />
      {row(230, 'setCups(cups + 1) ×3   ·   cups was 0', 'cups + 1', 'set to 1', [0, 1, 1, 1], steps[0], fade(f, t[1], 12))}
      {row(590, 'setCups(c => c + 1) ×3   ·   cups was 0', 'c => c + 1', 'adds 1', [0, 1, 2, 3], steps[1], fade(f, t[2], 12))}
      <Rule text="one render · the queue in order" o={p3} top={930} />
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// Cards
// =====================================================================================================================
const CardShell: React.FC<{opacity: number; children: React.ReactNode}> = ({opacity, children}) => (
  <AbsoluteFill style={{background: K.desk, opacity}}>
    <div style={{position: 'absolute', left: 170, right: 170, top: 110, bottom: 120, borderRadius: 28, background: '#141925', border: '2px solid rgba(255,255,255,0.12)',
      padding: '60px 80px', boxSizing: 'border-box', fontFamily: FONT, fontVariantLigatures: 'none', fontFeatureSettings: '"calt" 0, "liga" 0'}}>{children}</div>
  </AbsoluteFill>
);
/** 🎤 answer card: the question(s), then each answer line from its frame. `heads` (optional): a small heading before line i. */
export const AnswerCard: React.FC<P & {question: string; qAt: number; lines: [number, string][]; heads?: Record<number, [number, string]>; size?: number}> = ({
  f, opacity, question, qAt, lines, heads, size = 36}) => (
  <CardShell opacity={opacity}>
    <div style={{fontSize: 34, fontWeight: 700, color: BLUE, letterSpacing: 1}}>🎤  Answer it like this</div>
    {question ? <div style={{fontSize: 46, fontWeight: 700, color: TEXT, marginTop: 22, opacity: fade(f, qAt, 12)}}>“{question}”</div> : null}
    {question ? <div style={{height: 3, width: 120, background: BLUE, borderRadius: 2, margin: '30px 0 26px', opacity: fade(f, qAt, 12)}} /> : null}
    {lines.map(([a, l], i) => (
      <React.Fragment key={i}>
        {heads?.[i] ? <div style={{fontSize: 40, fontWeight: 700, color: TEXT, marginTop: i ? 34 : 26, opacity: fade(f, heads[i][0], 12)}}>“{heads[i][1]}”</div> : null}
        <div style={{display: 'flex', gap: 22, alignItems: 'flex-start', fontSize: size, lineHeight: 1.35, color: TEXT, marginTop: 14, opacity: fade(f, a, 12), transform: `translateY(${(1 - fade(f, a, 12)) * 10}px)`}}>
          <span style={{color: BLUE, fontWeight: 700}}>•</span><span>{l}</span>
        </div>
      </React.Fragment>
    ))}
  </CardShell>
);
/** Interview question card: "Question n of N" + the question; the short answer (and its notes) from its frames. */
export const QuestionCard: React.FC<P & {n: number; of: number; question: string; qAt: number; answer: string; aAt: number; notes: [number, string][]}> = ({
  f, opacity, n, of, question, qAt, answer, aAt, notes}) => (
  <CardShell opacity={opacity}>
    <div style={{fontSize: 34, fontWeight: 700, color: K.dim, letterSpacing: 1}}>Interview question {n} of {of}</div>
    <div style={{fontSize: 52, fontWeight: 700, color: TEXT, marginTop: 22, lineHeight: 1.2, opacity: fade(f, qAt, 12)}}>“{question}”</div>
    <div style={{marginTop: 50, opacity: fade(f, aAt, 12), transform: `translateY(${(1 - fade(f, aAt, 12)) * 10}px)`}}>
      <span style={{display: 'inline-block', padding: '10px 28px', borderRadius: 14, background: 'rgba(79,140,255,0.18)', border: `3px solid ${BLUE}`, fontSize: 44, fontWeight: 700, color: '#FFFFFF'}}>{answer}</span>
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
/** A word and its meaning, then a tip (B5: stale). */
export const TermCard: React.FC<P & {term: string; means: string; at: number; tipHead: string; tip: string[]; tipAt: number}> = ({f, opacity, term, means, at, tipHead, tip, tipAt}) => (
  <CardShell opacity={opacity}>
    <div style={{fontSize: 34, fontWeight: 700, color: K.dim, letterSpacing: 1}}>A word you will hear</div>
    <div style={{display: 'flex', gap: 30, alignItems: 'baseline', marginTop: 30, opacity: fade(f, at, 12)}}>
      <span style={{fontFamily: MONO, fontSize: 80, fontWeight: 700, color: AMBER}}>{term}</span>
      <span style={{fontSize: 48, color: TEXT}}>= {means}</span>
    </div>
    <div style={{marginTop: 70, opacity: fade(f, tipAt, 12)}}>
      <div style={{fontSize: 38, fontWeight: 700, color: BLUE}}>{tipHead}</div>
      {tip.map((l, i) => (
        <div key={i} style={{display: 'flex', gap: 22, fontSize: 36, lineHeight: 1.35, color: TEXT, marginTop: 18}}>
          <span style={{color: BLUE, fontWeight: 700}}>{i + 1}.</span><span>{l}</span>
        </div>
      ))}
    </div>
  </CardShell>
);
/** The close: one line per idea, each from its frame. */
export const SummaryCard: React.FC<P & {items: [number, string, string][]}> = ({f, opacity, items}) => (
  <CardShell opacity={opacity}>
    <div style={{fontSize: 46, fontWeight: 700, color: TEXT, opacity: fade(f, items[0][0] - 20, 12)}}>Say it in an interview</div>
    <div style={{height: 3, width: 120, background: BLUE, borderRadius: 2, margin: '26px 0 20px'}} />
    {items.map(([a, h, d]) => (
      <div key={h} style={{display: 'flex', gap: 26, alignItems: 'baseline', fontSize: 38, lineHeight: 1.3, marginTop: 26, opacity: fade(f, a, 12), transform: `translateY(${(1 - fade(f, a, 12)) * 10}px)`}}>
        <span style={{fontFamily: MONO, color: K.comp, minWidth: 300, whiteSpace: 'nowrap'}}>{h}</span>
        <span style={{color: TEXT}}>{d}</span>
      </div>
    ))}
  </CardShell>
);
