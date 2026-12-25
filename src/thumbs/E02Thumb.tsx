/**
 * E02 YouTube thumbnail (1280×720 still) in The Dev Lane look (ModernThumb). Few words, big shapes: it must read at 320×180.
 * Left: "STATE IS A SNAPSHOT" + "Why 0?". Right: the episode's first surprise, as captured (e2-s1-click1): the button says 1
 * while the console says `likes is 0`.
 */
import React from 'react';
import {MONO} from '../theme';
import {ModernThumb, PALETTES, BAD} from './ModernThumb';

const BLUE = '#6EA8FF';

export const E02Thumb: React.FC = () => (
  <ModernThumb ep={2} palette={PALETTES.indigo} title={[['STATE'], ['IS A'], [{a: 'SNAPSHOT'}]]} titleSize={104} sticker="Why 0?">
    {/* the button says 1 … */}
    <div style={{position: 'absolute', left: 60, top: 48, width: 340, boxSizing: 'border-box', padding: '20px 0', borderRadius: 18,
      background: '#2A2F3C', border: `5px solid ${BLUE}`, boxShadow: '0 0 40px rgba(110,168,255,0.55)', textAlign: 'center',
      fontSize: 64, fontWeight: 800, color: '#FFF'}}>Likes: 1</div>
    <svg width={60} height={70} viewBox="0 0 24 28" style={{position: 'absolute', left: 348, top: 132}}>
      <path d="M2 2 L2 22 L7.5 17 L11 25 L14.5 23.5 L11 16 L18 16 Z" fill="#FFF" stroke="#000" strokeWidth={1.6} strokeLinejoin="round" />
    </svg>
    {/* … the console says 0 */}
    <div style={{position: 'absolute', left: 30, top: 226, width: 400, borderRadius: 16, background: '#FFFFFF', overflow: 'hidden',
      boxShadow: `0 0 0 5px ${BAD}, 0 0 40px rgba(255,77,126,0.55)`}}>
      <div style={{padding: '8px 20px', background: '#F1F3F4', fontSize: 26, fontWeight: 700, color: '#5F6368'}}>Console</div>
      <div style={{padding: '18px 22px 22px', fontFamily: MONO, fontSize: 50, fontWeight: 800, color: '#202124'}}>likes is <span style={{color: BAD}}>0</span></div>
    </div>
  </ModernThumb>
);
