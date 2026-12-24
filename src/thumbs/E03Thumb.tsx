/**
 * E03 YouTube thumbnail (1280×720 still), in the look of E01Thumb: few words, big shapes, readable at phone-list size.
 * Left: "WHY IT DIDN'T UPDATE" (no subtitle: unreadable at 320 px). Right: the episode's key idea: push changes the same array (no update),
 * a spread gives React a new array (it renders).
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO} from '../theme';
import {K} from '../codealong/tokens';

const LIT = '#FF5FA2'; // the same pink as E01's thumbnail
const BLUE = '#4F8CFF';
const GREY = '#6B7280';
const GOOD = '#34D399'; // the correct card is green (review r1: pink is the ✗'s colour)

const Slots: React.FC<{n: number; lit?: number; color: string}> = ({n, lit, color}) => (
  <div style={{display: 'flex', gap: 12, marginTop: 14}}>
    {Array.from({length: n}, (_, i) => (
      <div key={i} style={{width: 74, height: 58, borderRadius: 10, boxSizing: 'border-box',
        border: i === lit ? `4px solid ${color}` : '3px solid rgba(255,255,255,0.35)', background: i === lit ? `${color}33` : 'transparent'}} />
    ))}
  </div>
);

export const E03Thumb: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(circle at 78% 45%, #1d2340 0%, ${K.desk} 62%)`, fontFamily: FONT}}>
    {/* left: the words */}
    <div style={{position: 'absolute', left: 64, top: 70}}>
      <div style={{display: 'inline-block', padding: '10px 22px', borderRadius: 12, background: BLUE, color: '#FFF',
        fontSize: 30, fontWeight: 800, letterSpacing: 1.5}}>REACT · EP 03</div>
      <div style={{marginTop: 34, fontSize: 124, fontWeight: 800, lineHeight: 0.98, color: '#FFF', letterSpacing: -3}}>
        WHY IT<br />DIDN'T<br /><span style={{color: LIT}}>UPDATE</span>
      </div>
    </div>

    {/* right, top: push → the same array, nothing new */}
    <div style={{position: 'absolute', left: 700, top: 92, width: 520, padding: '22px 28px', boxSizing: 'border-box', borderRadius: 18,
      border: `4px dashed ${GREY}`, background: 'rgba(20,24,32,0.85)'}}>
      <div style={{fontFamily: MONO, fontSize: 36, fontWeight: 700, color: '#C9CED8'}}>tasks.push(task)</div>
      <Slots n={4} lit={3} color={GREY} />
      <div style={{marginTop: 14, fontSize: 34, fontWeight: 800, color: '#9AA4B8'}}>same array → no update</div>
      <div style={{position: 'absolute', right: 20, top: 8, fontSize: 92, fontWeight: 900, color: LIT, lineHeight: 1}}>✗</div>
    </div>

    {/* right, bottom: a spread → a new array, React renders */}
    <div style={{position: 'absolute', left: 700, top: 382, width: 520, padding: '22px 28px', boxSizing: 'border-box', borderRadius: 18,
      border: `4px solid ${GOOD}`, background: 'rgba(52,211,153,0.13)', boxShadow: '0 0 38px rgba(52,211,153,0.45)'}}>
      <div style={{fontFamily: MONO, fontSize: 36, fontWeight: 700, color: '#FFF'}}>[...tasks, task]</div>
      <Slots n={4} lit={3} color={GOOD} />
      <div style={{marginTop: 14, fontSize: 34, fontWeight: 800, color: '#FFF'}}>new array → renders</div>
      <div style={{position: 'absolute', right: 22, top: 10, fontSize: 84, fontWeight: 900, color: GOOD, lineHeight: 1}}>✓</div>
    </div>
  </AbsoluteFill>
);
