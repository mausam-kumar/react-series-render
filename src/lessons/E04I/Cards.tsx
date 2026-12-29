/**
 * E04I ("Why does my component render twice?"): the interview cards (answer, question, title, summary), the same look as
 * the other interview videos. Every part appears on a frame the caller gives (a WORD of the voice, see E04I.tsx W()).
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO, K, fade} from '../../codealong';

const BLUE = K.focusBar;
const TEXT = '#E6E9EF';
type P = {f: number; opacity: number};

export const CardShell: React.FC<{opacity: number; children: React.ReactNode}> = ({opacity, children}) => (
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
