/**
 * E04 YouTube thumbnail (1280×720 still), in the look of E01Thumb: few words, big shapes, readable at phone-list size.
 * Left: "WHERE DID MY STATE GO?" (no subtitle: unreadable at 320 px). Right: the episode's key idea, from chapter 3: with
 * index keys the typed text lands on the wrong task (✗, pink); with the task's id as the key it stays (✓, green).
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO} from '../theme';
import {K} from '../codealong/tokens';

const LIT = '#FF5FA2'; // the same pink as E01's thumbnail
const BLUE = '#4F8CFF';
const GOOD = '#34D399'; // correct = green, wrong = pink (E03 review)

const Card: React.FC<{title: string; text?: string; color: string}> = ({title, text, color}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 14, marginTop: 14}}>
    <div style={{fontSize: 30, fontWeight: 700, color: '#FFF', width: 246, whiteSpace: 'nowrap'}}>{title}</div>
    <div style={{width: 178, height: 50, borderRadius: 10, boxSizing: 'border-box', border: `3px solid ${text ? color : 'rgba(255,255,255,0.35)'}`,
      background: text ? `${color}33` : 'transparent', display: 'flex', alignItems: 'center', paddingLeft: 14, fontSize: 28, fontWeight: 700, color: '#FFF'}}>{text ?? ''}</div>
  </div>
);

export const E04Thumb: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(circle at 78% 45%, #1d2340 0%, ${K.desk} 62%)`, fontFamily: FONT}}>
    {/* left: the words */}
    <div style={{position: 'absolute', left: 64, top: 70}}>
      <div style={{display: 'inline-block', padding: '10px 22px', borderRadius: 12, background: BLUE, color: '#FFF',
        fontSize: 30, fontWeight: 800, letterSpacing: 1.5}}>REACT · EP 04</div>
      <div style={{marginTop: 34, fontSize: 108, fontWeight: 800, lineHeight: 0.98, color: '#FFF', letterSpacing: -3}}>
        WHERE<br />DID MY<br />STATE <span style={{color: LIT}}>GO?</span>
      </div>
    </div>

    {/* right, top: index keys → "call Sam" on the wrong task */}
    <div style={{position: 'absolute', left: 712, top: 84, width: 524, padding: '20px 26px', boxSizing: 'border-box', borderRadius: 18,
      border: `4px dashed ${LIT}`, background: 'rgba(20,24,32,0.85)'}}>
      <div style={{fontFamily: MONO, fontSize: 38, fontWeight: 700, color: '#C9CED8'}}>key={'{'}i{'}'}</div>
      <Card title="Build the demo" color={LIT} />
      <Card title="Record the video" text="call Sam" color={LIT} />
      <div style={{position: 'absolute', right: 20, top: 6, fontSize: 88, fontWeight: 900, color: LIT, lineHeight: 1}}>✗</div>
    </div>

    {/* right, bottom: the id as the key → it stays on its task */}
    <div style={{position: 'absolute', left: 712, top: 390, width: 524, padding: '20px 26px', boxSizing: 'border-box', borderRadius: 18,
      border: `4px solid ${GOOD}`, background: 'rgba(52,211,153,0.13)', boxShadow: '0 0 38px rgba(52,211,153,0.45)'}}>
      <div style={{fontFamily: MONO, fontSize: 38, fontWeight: 700, color: '#FFF'}}>key={'{'}task.id{'}'}</div>
      <Card title="Build the demo" text="call Sam" color={GOOD} />
      <Card title="Record the video" color={GOOD} />
      <div style={{position: 'absolute', right: 22, top: 8, fontSize: 80, fontWeight: 900, color: GOOD, lineHeight: 1}}>✓</div>
    </div>
  </AbsoluteFill>
);
