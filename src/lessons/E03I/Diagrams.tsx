/**
 * E03I (interview version, "Why React needs keys"): the full-screen diagrams and cards. Every part appears on a frame the
 * caller gives (a WORD of the voice, see E03I.tsx W()). Colours: blue = key / matched, amber = state (the amount), grey =
 * old, green = new / right, red = wrong.
 *   B4  KeyMatchDiagram mode "index"  before 0 Rice / 1 Apples·2 kg / 2 Bread → after 0 Milk / 1 Rice / 2 Apples / 3 Bread;
 *       lines join equal keys; "2 kg" slides along 1–1 onto Rice; 3 Bread is "new".
 *   B6  KeyMatchDiagram mode "id"     the same with ids: rice / apples·2 kg / bread → milk (new) / rice / apples / bread.
 *   D5  ResetDiagram                  no key: one panel, item Rice → Apples, where kept; key: rice panel removed, apples new.
 *   AnswerCard / QuestionCard / TitleOnlyCard / SummaryCard: the interview cards.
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

const RED = '#F87171';
const mix = (a: number, b: number, p: number) => a + (b - a) * p;

// =====================================================================================================================
// B4 / B6 · KEY-MATCH: t = [before column, after column, the matching lines, the amount moves, the caption]
// =====================================================================================================================
type Row = {key: string; name: string; amount?: boolean; isNew?: boolean};
const ROW_W = 560, ROW_H = 104, GAP = 132, TOP = 250, LX = 230, RX = 1130;
const KeyRow: React.FC<{x: number; y: number; r: Row; o: number; newO?: number; dim?: number}> = ({x, y, r, o, newO = 0, dim = 0}) => (
  <div style={{position: 'absolute', left: x, top: y, width: ROW_W, height: ROW_H, opacity: o * (1 - 0.35 * dim), borderRadius: 16, background: '#1B2130',
    border: `4px solid ${r.isNew && newO > 0.5 ? GREEN : 'rgba(255,255,255,0.28)'}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 24, padding: '0 26px',
    fontFamily: FONT}}>
    <span style={{fontFamily: MONO, fontSize: 34, fontWeight: 700, color: '#FFFFFF', padding: '6px 16px', borderRadius: 10, background: 'rgba(79,140,255,0.22)', border: `3px solid ${BLUE}`,
      minWidth: 44, textAlign: 'center'}}>{r.key}</span>
    <span style={{fontSize: 40, fontWeight: 700, color: TEXT}}>{r.name}</span>
    {r.isNew ? <span style={{marginLeft: 'auto', fontSize: 28, fontWeight: 700, color: GREEN, opacity: newO}}>new key</span> : null}
  </div>
);
const Badge: React.FC<{x: number; y: number; o: number}> = ({x, y, o}) => (
  <div style={{position: 'absolute', left: x, top: y, padding: '8px 18px', borderRadius: 12, background: 'rgba(245,158,11,0.18)', border: `3px solid ${AMBER}`, fontFamily: MONO,
    fontSize: 32, fontWeight: 700, color: AMBER, opacity: o}}>2 kg</div>
);
export const KeyMatchDiagram: React.FC<P & {mode: 'index' | 'id'; t: number[]; newAt?: number}> = ({f, opacity, mode, t, newAt}) => {
  const [p0, p1, p2, p3, p4] = t.map((x) => fade(f, x, 12));
  const pNew = fade(f, newAt ?? t[4], 12);
  const move = fade(f, t[3], 30);
  const idx = mode === 'index';
  const before: Row[] = idx
    ? [{key: '0', name: 'Rice'}, {key: '1', name: 'Apples', amount: true}, {key: '2', name: 'Bread'}]
    : [{key: 'rice', name: 'Rice'}, {key: 'apples', name: 'Apples', amount: true}, {key: 'bread', name: 'Bread'}];
  const after: Row[] = idx
    ? [{key: '0', name: 'Milk'}, {key: '1', name: 'Rice'}, {key: '2', name: 'Apples'}, {key: '3', name: 'Bread', isNew: true}]
    : [{key: 'milk', name: 'Milk', isNew: true}, {key: 'rice', name: 'Rice'}, {key: 'apples', name: 'Apples'}, {key: 'bread', name: 'Bread'}];
  // which after-row each before-row is matched with (same key)
  const match = before.map((b) => after.findIndex((a) => a.key === b.key));
  const from = {x: LX + ROW_W - 150, y: TOP + GAP + 30};
  const toRow = match[1];
  const to = {x: RX + ROW_W - 150, y: TOP + toRow * GAP + 30};
  const wrong = idx;
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text={idx ? 'Keys = the index' : 'Keys = the item’s id'} o={p0} />
      <div style={{position: 'absolute', left: LX, top: 170, fontFamily: FONT, fontSize: 34, fontWeight: 700, color: K.dim, opacity: p0}}>before the click</div>
      <div style={{position: 'absolute', left: RX, top: 170, fontFamily: FONT, fontSize: 34, fontWeight: 700, color: K.dim, opacity: p1}}>after the click</div>
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        {match.map((m, i) => (
          <path key={i} d={`M ${LX + ROW_W} ${TOP + i * GAP + ROW_H / 2} L ${RX} ${TOP + m * GAP + ROW_H / 2}`} stroke={i === 1 ? (wrong ? RED : GREEN) : BLUE} strokeWidth={i === 1 ? 6 : 4}
            strokeDasharray={i === 1 ? undefined : '12 10'} opacity={p2} fill="none" />
        ))}
      </svg>
      {before.map((r, i) => <KeyRow key={i} x={LX} y={TOP + i * GAP} r={r} o={p0} dim={p1 * 0.6} />)}
      {after.map((r, i) => <KeyRow key={i} x={RX} y={TOP + i * GAP} r={r} o={p1} newO={pNew} />)}
      <Badge x={mix(from.x, to.x, move)} y={mix(from.y, to.y, move)} o={p0} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 830, textAlign: 'center', fontFamily: FONT, fontSize: 40, fontWeight: 700, opacity: p4,
        color: wrong ? RED : GREEN}}>
        {wrong ? 'Index keys follow the position, not the item' : 'Id keys follow the item'}
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 900, textAlign: 'center', fontFamily: FONT, fontSize: 32, color: K.dim, opacity: p3}}>
        {wrong ? 'key 1 kept its state: “2 kg” is now on Rice' : 'apples kept its state: “2 kg” stays on Apples'}
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// D5 · RESET-KEY: t = [left side, item changes, "kept", right side, rice panel removed, apples panel new, caption]
// =====================================================================================================================
const PanelBox: React.FC<{x: number; y: number; head: string; where: string; o: number; tone?: string; tag?: string; tagO?: number; strike?: number}> = ({x, y, head, where, o, tone = 'rgba(255,255,255,0.28)', tag, tagO = 0, strike = 0}) => (
  <div style={{position: 'absolute', left: x, top: y, width: 640, height: 200, opacity: o * (1 - 0.6 * strike), borderRadius: 18, background: '#1B2130', border: `4px solid ${tone}`, boxSizing: 'border-box',
    padding: '26px 32px', fontFamily: FONT}}>
    <div style={{fontFamily: MONO, fontSize: 32, color: TEXT}}>{head}</div>
    <div style={{fontFamily: MONO, fontSize: 32, color: AMBER, marginTop: 22}}>where = {where}</div>
    {tag ? <div style={{position: 'absolute', right: 22, bottom: 20, padding: '4px 16px', borderRadius: 10, border: `3px solid ${tone}`, background: '#141925', fontSize: 28, fontWeight: 700, color: tone, opacity: tagO}}>{tag}</div> : null}
  </div>
);
export const ResetDiagram: React.FC<P & {t: number[]}> = ({f, opacity, t}) => {
  const [p0, p1, p2, p3, p4, p5, p6] = t.map((x) => fade(f, x, 12));
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="Same position: is it the same panel?" o={p0} />
      <div style={{position: 'absolute', left: 160, top: 180, fontFamily: FONT, fontSize: 38, fontWeight: 700, color: K.dim, opacity: p0}}>no key</div>
      <PanelBox x={160} y={260} head={`<ShopPanel item={${p1 > 0.5 ? 'Apples' : 'Rice'}} />`} where="'corner shop'" o={p0} tone={p2 > 0.5 ? AMBER : undefined} tag="kept" tagO={p2} />
      <div style={{position: 'absolute', left: 160, top: 500, width: 640, fontFamily: FONT, fontSize: 32, color: TEXT, opacity: p1}}>the item changes: Rice → Apples</div>
      <div style={{position: 'absolute', left: 160, top: 550, width: 800, fontFamily: FONT, fontSize: 32, color: AMBER, opacity: p2}}>same position, same component → state kept</div>
      <div style={{position: 'absolute', left: 1040, top: 180, fontFamily: MONO, fontSize: 36, fontWeight: 700, color: K.dim, opacity: p3}}>key = selected.id</div>
      <PanelBox x={1040} y={260} head={'<ShopPanel key="rice" />'} where="'corner shop'" o={p3} tone={p4 > 0.5 ? RED : undefined} tag="removed" tagO={p4} strike={p4} />
      <PanelBox x={1040} y={500} head={'<ShopPanel key="apples" />'} where="''" o={p5} tone={GREEN} tag="new" tagO={p5} />
      <Rule text="a new key = a new component, with fresh state" o={p6} top={820} />
    </AbsoluteFill>
  );
};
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
/** The close: one line per idea, each from its frame. */
export const SummaryCard: React.FC<P & {items: [number, string, string][]}> = ({f, opacity, items}) => (
  <CardShell opacity={opacity}>
    <div style={{fontSize: 46, fontWeight: 700, color: TEXT}}>Say it in an interview</div>
    <div style={{height: 3, width: 120, background: BLUE, borderRadius: 2, margin: '26px 0 20px'}} />
    {items.map(([a, h, d]) => (
      <div key={h} style={{display: 'flex', gap: 26, alignItems: 'baseline', fontSize: 38, lineHeight: 1.3, marginTop: 26, opacity: fade(f, a, 12), transform: `translateY(${(1 - fade(f, a, 12)) * 10}px)`}}>
        <span style={{fontFamily: MONO, color: K.comp, minWidth: 300, whiteSpace: 'nowrap'}}>{h}</span>
        <span style={{color: TEXT}}>{d}</span>
      </div>
    ))}
  </CardShell>
);
