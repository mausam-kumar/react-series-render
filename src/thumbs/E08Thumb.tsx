/**
 * E08 YouTube thumbnail (1280×720 still) in The Dev Lane look (ModernThumb). Few words, big shapes: it must read at 320×180.
 * Left: "YOU MIGHT NOT NEED AN EFFECT" (no sticker: the old thumbnail had no hook line). Right: the episode's chapter-1 swap, as
 * built on screen: an effect that copies a value into state (struck out, ✗) → the value calculated during render (✓).
 */
import React from 'react';
import {MONO} from '../theme';
import {ModernThumb, PALETTES, Mark, BAD, GOOD} from './ModernThumb';

const code: React.CSSProperties = {fontFamily: MONO, fontWeight: 700, color: '#E6E9EF', whiteSpace: 'pre', fontVariantLigatures: 'none',
  fontFeatureSettings: '"liga" 0, "calt" 0'};

export const E08Thumb: React.FC = () => (
  <ModernThumb ep={8} palette={PALETTES.plum} title={[['YOU MIGHT'], ['NOT NEED'], ['AN ', {a: 'EFFECT'}]]} titleSize={96}>
    {/* the effect that copies a value into state (wrong) */}
    <div style={{position: 'absolute', left: 24, top: 40, width: 412, boxSizing: 'border-box', padding: '20px 24px', borderRadius: 18,
      background: '#121729', border: `5px solid ${BAD}`, boxShadow: '0 0 36px rgba(255,77,126,0.5)', ...code, fontSize: 34, lineHeight: 1.35}}>
      {'useEffect(() => {\n  setCount(n)\n}, [n])'}
      <div style={{position: 'absolute', left: 16, right: 16, top: '50%', height: 8, borderRadius: 4, background: BAD, transform: 'rotate(-9deg)'}} />
    </div>
    <Mark ok={false} size={64} style={{position: 'absolute', right: 10, top: 10}} />

    {/* calculated during render (correct) */}
    <div style={{position: 'absolute', left: 24, top: 290, width: 412, boxSizing: 'border-box', padding: '26px 24px', borderRadius: 18,
      background: '#121729', border: `5px solid ${GOOD}`, boxShadow: '0 0 36px rgba(34,197,94,0.45)', ...code, fontSize: 36}}>
      {'const count = n'}
    </div>
    <Mark ok size={64} style={{position: 'absolute', right: 10, top: 258}} />
  </ModernThumb>
);
