/**
 * E05 YouTube thumbnail (1280×720 still), in the look of E01Thumb: few words, big shapes, readable at phone-list size.
 * Left: "STATE THAT CAN'T LIE" (no subtitle). Right: the episode's first surprise, as captured (e5-s1-delete): two tasks, neither done,
 * and a stored count that says "1 of 2 done" (wrong = pink ✗); below it the count worked out from the list, "0 of 2 done"
 * (correct = green ✓, e5-s2-delete).
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT} from '../theme';
import {K} from '../codealong/tokens';

const LIT = '#FF5FA2'; // the same pink as E01's thumbnail
const BLUE = '#4F8CFF';
const GOOD = '#34D399';

const Box: React.FC = () => (
  <div style={{width: 40, height: 40, borderRadius: 8, border: '4px solid rgba(255,255,255,0.7)', boxSizing: 'border-box'}} />
);

const Count: React.FC<{text: string; color: string; mark: string; glow: string; top: number; tasks?: boolean}> = ({text, color, mark, glow, top, tasks}) => (
  <div style={{position: 'absolute', left: 690, top, width: 540, padding: '22px 30px', boxSizing: 'border-box', borderRadius: 18,
    border: `5px solid ${color}`, background: `${color}22`, boxShadow: `0 0 38px ${glow}`}}>
    <div style={{fontSize: 70, fontWeight: 800, color: '#FFF', letterSpacing: -1}}>{text}</div>
    {tasks ? (
      <div style={{display: 'flex', gap: 26, marginTop: 14}}>
        {[0, 1].map((i) => (
          <div key={i} style={{display: 'flex', alignItems: 'center', gap: 12}}>
            <Box />
            <div style={{width: 130, height: 18, borderRadius: 9, background: 'rgba(255,255,255,0.45)'}} />
          </div>
        ))}
      </div>
    ) : null}
    <div style={{position: 'absolute', right: 24, top: 12, fontSize: 92, fontWeight: 900, color, lineHeight: 1}}>{mark}</div>
  </div>
);

export const E05Thumb: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(circle at 78% 45%, #1d2340 0%, ${K.desk} 62%)`, fontFamily: FONT}}>
    {/* left: the words */}
    <div style={{position: 'absolute', left: 64, top: 70}}>
      <div style={{display: 'inline-block', padding: '10px 22px', borderRadius: 12, background: BLUE, color: '#FFF',
        fontSize: 30, fontWeight: 800, letterSpacing: 1.5}}>REACT · EP 05</div>
      <div style={{marginTop: 34, fontSize: 124, fontWeight: 800, lineHeight: 0.98, color: '#FFF', letterSpacing: -3}}>
        STATE<br />THAT<br /><span style={{color: GOOD}}>CAN'T LIE</span>
      </div>
    </div>

    {/* right: the stored count lies (two tasks, none done) … */}
    <Count text="1 of 2 done" color={LIT} mark="✗" glow="rgba(255,95,162,0.5)" top={96} tasks />
    {/* … the worked-out count is right */}
    <Count text="0 of 2 done" color={GOOD} mark="✓" glow="rgba(52,211,153,0.45)" top={400} tasks />
  </AbsoluteFill>
);
