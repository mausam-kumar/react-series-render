/**
 * E07 YouTube thumbnail (1280×720 still), in E01Thumb's look (video/src/thumbs/E01Thumb.tsx). Few words, big shapes: it must
 * read at phone-list size (checked at 320×180; no small subtitle). Left: "FETCHING IN AN EFFECT". Right: the episode's key
 * surprise, as captured (e7-s4-race-late): the heading says work, but the list shows Home's tasks, because Home's late answer won.
 * Wrong = pink (E01's colour), with a ✗.
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT} from '../theme';
import {K} from '../codealong/tokens';

const LIT = '#FF5FA2'; // E01Thumb's pink
const BLUE = '#4F8CFF';

export const E07Thumb: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(circle at 78% 45%, #1d2340 0%, ${K.desk} 62%)`, fontFamily: FONT}}>
    {/* left: the words */}
    <div style={{position: 'absolute', left: 64, top: 70}}>
      <div style={{display: 'inline-block', padding: '10px 22px', borderRadius: 12, background: BLUE, color: '#FFF',
        fontSize: 30, fontWeight: 800, letterSpacing: 1.5}}>REACT · EP 07</div>
      <div style={{marginTop: 34, fontSize: 112, fontWeight: 800, lineHeight: 0.98, color: '#FFF', letterSpacing: -3}}>
        FETCHING<br />IN AN<br /><span style={{color: LIT}}>EFFECT</span>
      </div>
    </div>

    {/* right: the page says "work" … but shows Home's tasks */}
    <div style={{position: 'absolute', left: 740, top: 96, width: 480, borderRadius: 18, background: '#FFFFFF', overflow: 'hidden',
      border: `5px solid ${LIT}`, boxShadow: '0 0 38px rgba(255,95,162,0.5)'}}>
      <div style={{padding: '18px 26px 8px', fontSize: 52, fontWeight: 800, color: '#202124', letterSpacing: -1}}>Tasklane: work</div>
      {['Buy milk', 'Fix the tap'].map((t) => (
        <div key={t} style={{margin: '10px 26px', padding: '12px 18px', borderRadius: 10, background: '#FDE7F1', fontSize: 40, fontWeight: 700, color: '#202124'}}>{t}</div>
      ))}
      <div style={{height: 16}} />
    </div>
    {/* the ✗ as a badge on the card's corner, clear of the task rows */}
    <div style={{position: 'absolute', left: 1158, top: 52, width: 96, height: 96, borderRadius: 48, background: LIT, display: 'flex', alignItems: 'center',
      justifyContent: 'center', fontSize: 70, fontWeight: 900, color: '#FFF', lineHeight: 1, boxShadow: '0 0 24px rgba(255,95,162,0.6)'}}>✗</div>
    <div style={{position: 'absolute', left: 740, top: 450, width: 480, textAlign: 'center', fontSize: 66, fontWeight: 800, color: LIT, lineHeight: 1.05}}>
      WRONG<br />BOARD?
    </div>
  </AbsoluteFill>
);
