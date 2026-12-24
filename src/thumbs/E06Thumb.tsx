/**
 * E06 YouTube thumbnail (1280×720 still), in the look of E01Thumb: few words, big shapes, readable at phone-list size.
 * Left: "WHY IT RUNS TWICE" (no subtitle). Right: the episode's chapter-3 idea, as captured: without a cleanup the console shows
 * `shortcut on` twice, no `off` (two listeners, pink = wrong); with a cleanup, on · off · on leaves one listener (green = right).
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO} from '../theme';
import {K} from '../codealong/tokens';

const LIT = '#FF5FA2'; // the same pink as E01's thumbnail
const BLUE = '#4F8CFF';
const GOOD = '#34D399';

const Row: React.FC<{text: string; badge?: string}> = ({text, badge}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 16, fontFamily: MONO, fontSize: 40, fontWeight: 700, color: '#202124', padding: '6px 0'}}>
    {badge ? <span style={{minWidth: 46, height: 46, borderRadius: 23, background: '#5F6368', color: '#FFF', fontSize: 30, display: 'flex',
      alignItems: 'center', justifyContent: 'center'}}>{badge}</span> : null}
    {text}
  </div>
);

export const E06Thumb: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(circle at 78% 45%, #1d2340 0%, ${K.desk} 62%)`, fontFamily: FONT}}>
    {/* left: the words */}
    <div style={{position: 'absolute', left: 64, top: 70}}>
      <div style={{display: 'inline-block', padding: '10px 22px', borderRadius: 12, background: BLUE, color: '#FFF',
        fontSize: 30, fontWeight: 800, letterSpacing: 1.5}}>REACT · EP 06</div>
      <div style={{marginTop: 30, fontFamily: MONO, fontSize: 60, fontWeight: 700, color: '#C9CED8'}}>useEffect</div>
      <div style={{marginTop: 10, fontSize: 124, fontWeight: 800, lineHeight: 0.98, color: '#FFF', letterSpacing: -3}}>
        WHY IT<br />RUNS<br /><span style={{color: LIT}}>TWICE</span>
      </div>
    </div>

    {/* right, top: no cleanup → two listeners */}
    <div style={{position: 'absolute', left: 720, top: 96, width: 500, borderRadius: 16, background: '#FFFFFF', overflow: 'hidden',
      border: `5px solid ${LIT}`, boxShadow: '0 0 34px rgba(255,95,162,0.5)'}}>
      <div style={{padding: '8px 20px', background: '#F1F3F4', fontSize: 26, fontWeight: 700, color: '#5F6368'}}>Console</div>
      <div style={{padding: '8px 22px 12px'}}>
        <Row text="shortcut on" />
        <Row text="shortcut on" />
      </div>
      <div style={{position: 'absolute', right: 18, top: 2, fontSize: 64, fontWeight: 900, color: LIT, lineHeight: 1}}>✗</div>
    </div>

    {/* right, bottom: with a cleanup → on, off, on: one listener */}
    <div style={{position: 'absolute', left: 720, top: 352, width: 500, borderRadius: 16, background: '#FFFFFF', overflow: 'hidden',
      border: `5px solid ${GOOD}`, boxShadow: '0 0 34px rgba(52,211,153,0.5)'}}>
      <div style={{padding: '8px 20px', background: '#F1F3F4', fontSize: 26, fontWeight: 700, color: '#5F6368'}}>Console</div>
      <div style={{padding: '8px 22px 12px'}}>
        <Row text="shortcut on" />
        <Row text="shortcut off" />
        <Row text="shortcut on" />
      </div>
      <div style={{position: 'absolute', right: 18, top: 2, fontSize: 60, fontWeight: 900, color: GOOD, lineHeight: 1}}>✓</div>
    </div>
  </AbsoluteFill>
);
