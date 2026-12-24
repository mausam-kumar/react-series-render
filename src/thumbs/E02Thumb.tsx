/**
 * E02 YouTube thumbnail (1280×720 still), in E01Thumb's look (video/src/thumbs/E01Thumb.tsx). Few words, big shapes: it must
 * read at phone-list size. Left: "STATE IS A SNAPSHOT". Right: the episode's first surprise, as captured (e2-s1-click1): the
 * button says 1 while the console says `likes is 0`.
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO} from '../theme';
import {K} from '../codealong/tokens';

const LIT = '#FF5FA2'; // E01Thumb's pink
const BLUE = '#4F8CFF';

export const E02Thumb: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(circle at 78% 45%, #1d2340 0%, ${K.desk} 62%)`, fontFamily: FONT}}>
    {/* left: the words */}
    <div style={{position: 'absolute', left: 64, top: 70}}>
      <div style={{display: 'inline-block', padding: '10px 22px', borderRadius: 12, background: BLUE, color: '#FFF',
        fontSize: 30, fontWeight: 800, letterSpacing: 1.5}}>REACT · EP 02</div>
      <div style={{marginTop: 34, fontSize: 108, fontWeight: 800, lineHeight: 0.98, color: '#FFF', letterSpacing: -3}}>
        STATE<br />IS A<br /><span style={{color: LIT}}>SNAPSHOT</span>
      </div>
      <div style={{marginTop: 34, fontFamily: MONO, fontSize: 38, fontWeight: 700, color: K.dim}}>
        set <span style={{color: '#FFF'}}>≠</span> instant
      </div>
    </div>

    {/* right: the button says 1 … */}
    <div style={{position: 'absolute', left: 800, top: 120, padding: '22px 40px', borderRadius: 18, background: '#2A2F3C',
      border: `5px solid ${BLUE}`, boxShadow: '0 0 40px rgba(79,140,255,0.45)', fontSize: 64, fontWeight: 800, color: '#FFF'}}>Likes: 1</div>
    <svg width={64} height={74} viewBox="0 0 24 28" style={{position: 'absolute', left: 1112, top: 214}}>
      <path d="M2 2 L2 22 L7.5 17 L11 25 L14.5 23.5 L11 16 L18 16 Z" fill="#FFF" stroke="#000" strokeWidth={1.6} strokeLinejoin="round" />
    </svg>
    {/* … the console says 0 */}
    <div style={{position: 'absolute', left: 740, top: 340, width: 480, borderRadius: 16, background: '#FFFFFF', overflow: 'hidden',
      border: `5px solid ${LIT}`, boxShadow: '0 0 34px rgba(255,95,162,0.55)'}}>
      <div style={{padding: '8px 20px', background: '#F1F3F4', fontSize: 26, fontWeight: 700, color: '#5F6368'}}>Console</div>
      <div style={{padding: '16px 20px', fontFamily: MONO, fontSize: 46, fontWeight: 700, color: '#202124'}}>likes is <span style={{color: LIT}}>0</span></div>
    </div>
    <div style={{position: 'absolute', left: 740, top: 540, width: 480, textAlign: 'center', fontSize: 64, fontWeight: 800, color: LIT}}>
      WHY 0?
    </div>
  </AbsoluteFill>
);
