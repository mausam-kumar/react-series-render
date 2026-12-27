/**
 * Shared thumbnail frame (1280×720) in The Dev Lane channel look (the channel banner): a deep blue→purple glow with a dark
 * vignette, faint code in the corners, a perspective grid floor and a glowing cyan road running to the horizon. The
 * episode's visual sits on a frosted glass card at the end of the road. The title is heavy white with a blue→cyan
 * accent word, as "Lane" is in the banner. The chip carries the channel logo, a cyan React dot and the episode number.
 * Few words, big shapes: it must still read at 320×180.
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO} from '../theme';

/** Hue shift per episode, so a playlist row isn't ten identical backgrounds. Same family as the banner. */
export type Palette = {glowA: string; glowB: string};
export const PALETTES = {
  violet: {glowA: '#3B4FC4', glowB: '#6A3BB5'},
  indigo: {glowA: '#3446B8', glowB: '#4B3DB0'},
  plum: {glowA: '#4537B5', glowB: '#8A3BB0'},
  ocean: {glowA: '#2F5BC9', glowB: '#5B3DB8'},
  dusk: {glowA: '#3A43B0', glowB: '#7A35A8'},
} satisfies Record<string, Palette>;

const CYAN = '#7FE7F5';
const BLUE = '#6EA8FF';
const EDGE = 'rgba(140,160,255,0.55)';
export const ACCENT_GRAD = `linear-gradient(90deg, ${BLUE} 0%, ${CYAN} 100%)`;

/** The channel logo: code brackets around a road, in a glowing ring. */
export const DevLaneLogo: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <defs>
      <radialGradient id="dl-fill" cx="50%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#7B3FC0" />
        <stop offset="100%" stopColor="#141A4A" />
      </radialGradient>
    </defs>
    <circle cx={50} cy={50} r={46} fill="url(#dl-fill)" stroke="#9AA8FF" strokeWidth={5} />
    <path d="M33 32 L20 50 L33 68" fill="none" stroke="#E4E2FF" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M67 32 L80 50 L67 68" fill="none" stroke="#E4E2FF" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M47 28 L53 28 L62 74 L38 74 Z" fill="#2B3FB0" stroke="#7FE7F5" strokeWidth={1.5} />
    <path d="M50 34 L50 40 M50 46 L50 54 M50 60 L50 70" stroke="#FFFFFF" strokeWidth={2.2} />
  </svg>
);

/** A title line: plain strings are white; {a: 'WORD'} gets the blue→cyan accent. */
export type TitleLine = (string | {a: string})[];

export const ModernThumb: React.FC<{
  ep: number;
  palette: Palette;
  title: TitleLine[];
  titleSize?: number;
  kicker?: string; // small mono line above the title, e.g. "useEffect"
  sticker?: string; // the hook question, as a glowing pill under the title
  chip?: string; // chip text; default 'React · EP NN'
  bgCode?: {left?: string; right?: string}; // the faint corner code (left: up to 3 lines; right: one short line). Defaults name no app.
  children: React.ReactNode; // the visual, laid out inside the 460×440 glass card
}> = ({ep, palette: p, title, titleSize = 116, kicker, sticker, chip, bgCode, children}) => {
  const n = String(ep).padStart(2, '0');
  return (
    <AbsoluteFill style={{background: '#070A1C', fontFamily: FONT, overflow: 'hidden'}}>
      {/* glow: blue left-centre, purple top-right, dark vignette at the edges */}
      <div style={{position: 'absolute', inset: 0, background:
        `radial-gradient(ellipse 60% 70% at 42% 38%, ${p.glowA}EE 0%, transparent 70%),` +
        `radial-gradient(ellipse 45% 60% at 82% 18%, ${p.glowB}DD 0%, transparent 70%),` +
        'radial-gradient(ellipse 85% 85% at 50% 40%, transparent 55%, rgba(2,3,10,0.9) 100%)'}} />

      {/* faint code in the corners */}
      <div style={{position: 'absolute', left: 40, top: 610, fontFamily: MONO, fontSize: 20, lineHeight: 1.6, color: 'rgba(200,210,255,0.13)', whiteSpace: 'pre'}}>
        {bgCode?.left ?? 'function App() {\n  return <h1>Hello</h1>;\n}'}
      </div>
      {/* one line, above the glass card (card top = 64): it must not touch the card */}
      <div style={{position: 'absolute', right: 30, top: 14, fontFamily: MONO, fontSize: 18, lineHeight: 1.6, color: 'rgba(200,210,255,0.13)', whiteSpace: 'pre', textAlign: 'right'}}>
        {bgCode?.right ?? 'const [count, setCount] = useState(0);'}
      </div>

      {/* grid floor + road */}
      <svg width={1280} height={720} style={{position: 'absolute', left: 0, top: 0}}>
        <defs>
          <linearGradient id="floor-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8FA0FF" stopOpacity={0} />
            <stop offset="100%" stopColor="#8FA0FF" stopOpacity={0.22} />
          </linearGradient>
          <filter id="road-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        {/* floor lines toward the vanishing point (990, 500) */}
        {Array.from({length: 15}, (_, i) => -420 + i * 180).map((x) => (
          <line key={x} x1={990} y1={500} x2={x} y2={720} stroke="url(#floor-fade)" strokeWidth={1.5} />
        ))}
        {[520, 548, 588, 642, 712].map((y) => (
          <line key={y} x1={0} y1={y} x2={1280} y2={y} stroke="url(#floor-fade)" strokeWidth={1.5} />
        ))}
        {/* road */}
        <polygon points="972,500 1008,500 1250,720 730,720" fill="#1C2466" />
        <g filter="url(#road-glow)" stroke={CYAN} strokeWidth={3} fill="none" opacity={0.95}>
          <line x1={972} y1={500} x2={730} y2={720} />
          <line x1={1008} y1={500} x2={1250} y2={720} />
        </g>
        <g stroke="#DFFBFF" strokeLinecap="butt" filter="url(#road-glow)">
          <line x1={990} y1={520} x2={990} y2={540} strokeWidth={4} />
          <line x1={990} y1={566} x2={990} y2={606} strokeWidth={6} />
          <line x1={990} y1={642} x2={990} y2={720} strokeWidth={9} />
        </g>
      </svg>

      {/* chip: logo · React dot · episode */}
      <div style={{position: 'absolute', left: 56, top: 48, display: 'flex', alignItems: 'center', gap: 14, padding: '8px 24px 8px 8px',
        borderRadius: 999, background: 'rgba(20,26,70,0.65)', border: `2px solid ${EDGE}`, boxShadow: '0 8px 30px rgba(0,0,0,0.35)'}}>
        <DevLaneLogo size={52} />
        <span style={{width: 14, height: 14, borderRadius: 7, background: CYAN, boxShadow: `0 0 12px ${CYAN}`}} />
        <span style={{fontSize: 30, fontWeight: 700, color: '#F2F4FF', letterSpacing: 0.5}}>{chip ?? `React · EP ${n}`}</span>
      </div>

      {/* title */}
      <div style={{position: 'absolute', left: 60, top: 150, width: 660}}>
        {kicker && <div style={{fontFamily: MONO, fontSize: 40, fontWeight: 800, color: CYAN, marginBottom: 8}}>{kicker}</div>}
        {title.map((line, i) => (
          <div key={i} style={{fontSize: titleSize, fontWeight: 900, lineHeight: 1.0, letterSpacing: -3.5, color: '#FFFFFF',
            textShadow: '0 8px 30px rgba(0,0,0,0.5)', whiteSpace: 'nowrap', marginBottom: 8}}>
            {line.map((w, j) => typeof w === 'string'
              ? <span key={j}>{w}</span>
              : <span key={j} style={{background: ACCENT_GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
                  textShadow: 'none', filter: 'drop-shadow(0 6px 24px rgba(110,168,255,0.45))'}}>{w.a}</span>)}
          </div>
        ))}
        {sticker && (
          <div style={{display: 'inline-flex', alignItems: 'center', gap: 14, marginTop: 18, padding: '12px 28px 12px 22px', borderRadius: 999,
            background: 'rgba(20,26,70,0.7)', border: `3px solid ${CYAN}`, boxShadow: `0 0 28px rgba(127,231,245,0.45)`,
            fontSize: 46, fontWeight: 800, color: '#FFF', letterSpacing: -0.5}}>
            <span style={{width: 16, height: 16, borderRadius: 8, background: '#FF6BA8', boxShadow: '0 0 12px #FF6BA8'}} />
            {sticker}
          </div>
        )}
      </div>

      {/* the visual on a frosted glass card, at the end of the road */}
      <div style={{position: 'absolute', left: 760, top: 64, width: 460, height: 440, borderRadius: 28,
        background: 'linear-gradient(180deg, rgba(48,58,140,0.72) 0%, rgba(22,28,78,0.82) 100%)', border: `2px solid ${EDGE}`,
        boxShadow: `0 30px 80px rgba(0,0,0,0.55), 0 0 70px ${p.glowA}99, inset 0 1px 0 rgba(255,255,255,0.25)`, overflow: 'hidden'}}>
        {children}
      </div>
    </AbsoluteFill>
  );
};

/** Small shared pieces for the visuals. Wrong = pink-red, right = green (the same colours as Mark). */
export const BAD = '#FF4D7E';
export const GOOD = '#22C55E';
export const PINK = '#FF6BA8';

export const CodeLine: React.FC<{children: React.ReactNode; color?: string; size?: number}> = ({children, color = '#E6E9F2', size = 32}) => (
  <div style={{fontFamily: MONO, fontSize: size, fontWeight: 700, color, whiteSpace: 'pre', lineHeight: 1.35}}>{children}</div>
);

export const Mark: React.FC<{ok: boolean; size?: number; style?: React.CSSProperties}> = ({ok, size = 72, style}) => (
  <div style={{width: size, height: size, borderRadius: size / 2, background: ok ? GOOD : BAD, color: '#FFF', display: 'flex',
    alignItems: 'center', justifyContent: 'center', fontSize: size * 0.6, fontWeight: 900, lineHeight: 1,
    boxShadow: `0 0 26px ${ok ? 'rgba(34,197,94,0.7)' : 'rgba(255,77,126,0.7)'}`, ...style}}>{ok ? '✓' : '✗'}</div>
);
