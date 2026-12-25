/**
 * E10 YouTube thumbnail (1280×720 still), in E01Thumb's look (video/src/thumbs/E01Thumb.tsx, as E07Thumb). Few words, big shapes:
 * it must read at phone-list size (checked at 320×180; no small subtitle). Left: "YOUR OWN HOOKS". Right: the episode's result,
 * the src/hooks folder with the four hooks built in it (the real file names of e10-end).
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO} from '../theme';
import {K} from '../codealong/tokens';

const LIT = '#FF5FA2'; // E01Thumb's pink
const BLUE = '#4F8CFF';
const GREEN = '#34D399';

export const E10Thumb: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(circle at 78% 45%, #1d2340 0%, ${K.desk} 62%)`, fontFamily: FONT}}>
    {/* left: the words */}
    <div style={{position: 'absolute', left: 64, top: 70}}>
      <div style={{display: 'inline-block', padding: '10px 22px', borderRadius: 12, background: BLUE, color: '#FFF',
        fontSize: 30, fontWeight: 800, letterSpacing: 1.5}}>REACT · EP 10</div>
      <div style={{marginTop: 34, fontSize: 128, fontWeight: 800, lineHeight: 0.98, color: '#FFF', letterSpacing: -3}}>
        YOUR<br />OWN<br /><span style={{color: LIT}}>HOOKS</span>
      </div>
    </div>

    {/* right: src/hooks with the four hooks */}
    <div style={{position: 'absolute', left: 690, top: 120, width: 540, borderRadius: 18, background: '#151A26', overflow: 'hidden',
      border: `5px solid ${GREEN}`, boxShadow: '0 0 38px rgba(52,211,153,0.45)'}}>
      <div style={{padding: '18px 28px 10px', fontSize: 40, fontWeight: 800, color: '#9AA4B8', fontFamily: MONO}}>src/hooks/</div>
      {['useLocalStorage', 'useDebounce', 'useOnlineStatus', 'useInView'].map((t) => (
        <div key={t} style={{margin: '10px 24px', padding: '10px 18px', borderRadius: 10, background: '#232B3D', fontSize: 42, fontWeight: 700, color: '#FFFFFF', fontFamily: MONO}}>
          <span style={{color: LIT}}>use</span>{t.slice(3)}
        </div>
      ))}
      <div style={{height: 14}} />
    </div>
  </AbsoluteFill>
);
