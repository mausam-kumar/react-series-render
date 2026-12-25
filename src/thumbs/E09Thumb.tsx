/**
 * E09 YouTube thumbnail (1280×720 still), in E07Thumb's look. Few words, big shapes: it must read at phone-list size (checked
 * at 320×180). Left: "REFS & THE DOM". Right: the episode's key surprise, as captured (e9-s18-cast-f03, a real paint frame):
 * the tooltip first painted UNDER "Send the invite", cut off by the window's bottom edge, before the effect moved it above.
 * Wrong = pink (E01's colour), with a ✗.
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT} from '../theme';
import {K} from '../codealong/tokens';

const LIT = '#FF5FA2'; // E01Thumb's pink
const BLUE = '#4F8CFF';

export const E09Thumb: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(circle at 78% 45%, #1d2340 0%, ${K.desk} 62%)`, fontFamily: FONT}}>
    {/* left: the words */}
    <div style={{position: 'absolute', left: 64, top: 70}}>
      <div style={{display: 'inline-block', padding: '10px 22px', borderRadius: 12, background: BLUE, color: '#FFF',
        fontSize: 30, fontWeight: 800, letterSpacing: 1.5}}>REACT · EP 09</div>
      <div style={{marginTop: 34, fontSize: 124, fontWeight: 800, lineHeight: 0.98, color: '#FFF', letterSpacing: -3}}>
        REFS<br />&amp; THE<br /><span style={{color: LIT}}>DOM</span>
      </div>
    </div>

    {/* right: the page window; the tooltip painted under the task, cut off by the window's bottom edge */}
    <div style={{position: 'absolute', left: 720, top: 110, width: 500, height: 300, borderRadius: 18, background: '#FFFFFF', overflow: 'hidden',
      border: `5px solid ${LIT}`, boxShadow: '0 0 38px rgba(255,95,162,0.5)'}}>
      {['Send the invite'].map((t, i) => (
        <div key={t} style={{position: 'absolute', left: 26, right: 26, top: 158 + i * 104, padding: '12px 18px', borderRadius: 10, background: '#EEF1F5', fontSize: 42,
          fontWeight: 700, color: '#202124'}}>{t}</div>
      ))}
      <div style={{position: 'absolute', left: 60, top: 246, padding: '14px 22px', borderRadius: 8, background: '#333333', color: '#FFFFFF', fontSize: 40, fontWeight: 700,
        whiteSpace: 'nowrap'}}>0 checklist items</div>
    </div>
    {/* the ✗ as a badge on the window's corner */}
    <div style={{position: 'absolute', left: 1158, top: 62, width: 96, height: 96, borderRadius: 48, background: LIT, display: 'flex', alignItems: 'center',
      justifyContent: 'center', fontSize: 70, fontWeight: 900, color: '#FFF', lineHeight: 1, boxShadow: '0 0 24px rgba(255,95,162,0.6)'}}>✗</div>
    <div style={{position: 'absolute', left: 720, top: 450, width: 500, textAlign: 'center', fontSize: 60, fontWeight: 800, color: LIT, lineHeight: 1.05}}>
      WRONG<br />FIRST FRAME?
    </div>
  </AbsoluteFill>
);
