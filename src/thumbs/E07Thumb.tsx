/**
 * E07 YouTube thumbnail (1280×720 still) in The Dev Lane look (ModernThumb). Few words, big shapes: it must read at 320×180.
 * Left: "FETCHING IN AN EFFECT" + "Wrong board?". Right: the episode's key surprise, as captured (e7-s4-race-late): the
 * heading says work, but the list shows Home's tasks, because Home's late answer won. Wrong = ✗.
 */
import React from 'react';
import {ModernThumb, PALETTES, Mark, BAD} from './ModernThumb';

export const E07Thumb: React.FC = () => (
  <ModernThumb ep={7} palette={PALETTES.ocean} title={[['FETCHING'], ['IN AN'], [{a: 'EFFECT'}]]} titleSize={110} sticker="Wrong board?">
    <div style={{position: 'absolute', left: 30, top: 70, width: 400, borderRadius: 20, background: '#FFF', overflow: 'hidden',
      boxShadow: `0 0 0 5px ${BAD}, 0 0 50px rgba(255,77,126,0.6)`}}>
      <div style={{padding: '18px 24px 8px', fontSize: 46, fontWeight: 900, color: '#202124', letterSpacing: -1}}>Tasklane: work</div>
      {['Buy milk', 'Fix the tap'].map((t) => (
        <div key={t} style={{margin: '10px 24px', padding: '12px 18px', borderRadius: 12, background: '#FDE7F1', fontSize: 36, fontWeight: 800, color: '#202124'}}>{t}</div>
      ))}
      <div style={{height: 14}} />
    </div>
    <Mark ok={false} size={84} style={{position: 'absolute', left: 362, top: 26}} />
  </ModernThumb>
);
