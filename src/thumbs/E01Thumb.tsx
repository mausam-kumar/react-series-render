/**
 * E01 YouTube thumbnail (1280×720 still). Few words, big shapes: it must read at phone-list size.
 * Left: "HOW REACT RENDERS". Right: Tasklane's component tree after a click on Likes — every box lit (they all rendered).
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO} from '../theme';
import {K} from '../codealong/tokens';

const LIT = '#FF5FA2'; // the same pink as the episode's "rendered" highlight
const BLUE = '#4F8CFF';

const Box: React.FC<{x: number; y: number; w: number; label: string; small?: boolean}> = ({x, y, w, label, small}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: small ? 64 : 78, borderRadius: 16,
    background: 'rgba(255,95,162,0.16)', border: `4px solid ${LIT}`, boxShadow: `0 0 34px rgba(255,95,162,0.55)`,
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontWeight: 700,
    fontSize: small ? 26 : 34, color: '#FFF'}}>
    {label}
  </div>
);

const Line: React.FC<{x1: number; y1: number; x2: number; y2: number}> = (p) => (
  <line {...p} stroke={LIT} strokeWidth={5} strokeLinecap="round" opacity={0.85} />
);

export const E01Thumb: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(circle at 78% 45%, #1d2340 0%, ${K.desk} 62%)`, fontFamily: FONT}}>
    {/* left: the words */}
    <div style={{position: 'absolute', left: 64, top: 70}}>
      <div style={{display: 'inline-block', padding: '10px 22px', borderRadius: 12, background: BLUE, color: '#FFF',
        fontSize: 30, fontWeight: 800, letterSpacing: 1.5}}>REACT · EP 01</div>
      <div style={{marginTop: 34, fontSize: 132, fontWeight: 800, lineHeight: 0.98, color: '#FFF', letterSpacing: -3}}>
        HOW<br />REACT<br /><span style={{color: LIT}}>RENDERS</span>
      </div>
      <div style={{marginTop: 34, fontFamily: MONO, fontSize: 38, fontWeight: 700, color: K.dim}}>
        render <span style={{color: '#FFF'}}>→</span> commit
      </div>
    </div>

    {/* right: the tree, all lit */}
    <svg width={1280} height={720} style={{position: 'absolute', left: 0, top: 0}}>
      <Line x1={960} y1={218} x2={960} y2={330} />
      <Line x1={960} y1={408} x2={784} y2={520} />
      <Line x1={960} y1={408} x2={960} y2={520} />
      <Line x1={960} y1={408} x2={1136} y2={520} />
    </svg>
    {/* the click that started it */}
    <div style={{position: 'absolute', left: 724, top: 60, padding: '12px 22px', borderRadius: 12, background: '#2A2F3C',
      border: '3px solid #5A6070', fontSize: 30, fontWeight: 700, color: '#FFF'}}>Likes: 5</div>
    <svg width={56} height={64} viewBox="0 0 24 28" style={{position: 'absolute', left: 884, top: 100}}>
      <path d="M2 2 L2 22 L7.5 17 L11 25 L14.5 23.5 L11 16 L18 16 Z" fill="#FFF" stroke="#000" strokeWidth={1.6} strokeLinejoin="round" />
    </svg>
    <Box x={850} y={140} w={220} label="Board" />
    <Box x={830} y={330} w={260} label="TaskList" />
    <Box x={704} y={520} w={160} label="TaskCard" small />
    <Box x={880} y={520} w={160} label="TaskCard" small />
    <Box x={1056} y={520} w={160} label="TaskCard" small />
    <div style={{position: 'absolute', left: 704, top: 606, width: 512, textAlign: 'center', fontSize: 44, fontWeight: 800, color: LIT}}>
      ALL of them?
    </div>
  </AbsoluteFill>
);
