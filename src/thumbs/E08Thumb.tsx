/**
 * E08 YouTube thumbnail (1280×720 still), in E01Thumb's / E07Thumb's look. Few words, big shapes: it must read at phone-list
 * size (checked at 320×180; no small subtitle). Left: "YOU MIGHT NOT NEED AN EFFECT". Right: the episode's chapter-1 swap, as
 * built on screen: an effect that copies a value into state (pink = wrong, struck out with a ✗) → the value calculated during
 * render (green = correct, ✓).
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT} from '../theme';
import {K} from '../codealong/tokens';

const LIT = '#FF5FA2'; // E01Thumb's pink (wrong)
const OK = '#34D399'; // green (correct)
const BLUE = '#4F8CFF';
const MONO = "'JetBrains Mono', monospace";

const Badge: React.FC<{c: string; ch: string; left: number; top: number}> = ({c, ch, left, top}) => (
  <div style={{position: 'absolute', left, top, width: 92, height: 92, borderRadius: 46, background: c, display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 64, fontWeight: 900, color: '#FFF', lineHeight: 1, boxShadow: `0 0 24px ${c}99`}}>{ch}</div>
);

export const E08Thumb: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(circle at 78% 45%, #1d2340 0%, ${K.desk} 62%)`, fontFamily: FONT, fontVariantLigatures: 'none'}}>
    {/* left: the words */}
    <div style={{position: 'absolute', left: 64, top: 70}}>
      <div style={{display: 'inline-block', padding: '10px 22px', borderRadius: 12, background: BLUE, color: '#FFF',
        fontSize: 30, fontWeight: 800, letterSpacing: 1.5}}>REACT · EP 08</div>
      <div style={{marginTop: 34, fontSize: 100, fontWeight: 800, lineHeight: 0.98, color: '#FFF', letterSpacing: -3}}>
        YOU MIGHT<br />NOT NEED<br />AN <span style={{color: LIT}}>EFFECT</span>
      </div>
    </div>

    {/* right, top: the effect that copies a value into state (wrong) */}
    <div style={{position: 'absolute', left: 690, top: 110, width: 540, padding: '22px 28px', borderRadius: 18, background: '#161B26',
      border: `5px solid ${LIT}`, boxShadow: '0 0 38px rgba(255,95,162,0.45)', fontFamily: MONO, fontSize: 42, lineHeight: 1.3, fontFeatureSettings: '"liga" 0, "calt" 0', color: '#E6E9EF', whiteSpace: 'pre'}}>
      {'useEffect(() => {\n  setCount(n)\n}, [n])'}
      <div style={{position: 'absolute', left: 20, right: 20, top: '50%', height: 8, borderRadius: 4, background: LIT, transform: 'rotate(-9deg)'}} />
    </div>
    <Badge c={LIT} ch="✗" left={1160} top={70} />

    {/* right, bottom: calculated during render (correct) */}
    <div style={{position: 'absolute', left: 690, top: 420, width: 540, padding: '24px 28px', borderRadius: 18, background: '#161B26',
      border: `5px solid ${OK}`, boxShadow: '0 0 38px rgba(52,211,153,0.4)', fontFamily: MONO, fontSize: 44, color: '#E6E9EF', whiteSpace: 'pre'}}>
      {'const count = n'}
    </div>
    <Badge c={OK} ch="✓" left={1160} top={385} />
  </AbsoluteFill>
);
