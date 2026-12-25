/**
 * E05 YouTube thumbnail (1280×720 still) in The Dev Lane look (ModernThumb). Few words, big shapes: it must read at 320×180.
 * Left: "STATE THAT CAN'T LIE" (no sticker: the old thumbnail had no hook line). Right: the episode's first surprise, as captured
 * (e5-s1-delete): two tasks, neither done, and a stored count that says "1 of 2 done" (✗); below it the count worked out from
 * the list, "0 of 2 done" (✓, e5-s2-delete).
 */
import React from 'react';
import {ModernThumb, PALETTES, Mark, BAD, GOOD} from './ModernThumb';

const Count: React.FC<{top: number; ok: boolean; text: string}> = ({top, ok, text}) => {
  const c = ok ? GOOD : BAD;
  return (
    <div style={{position: 'absolute', left: 24, top, width: 412, height: 186, boxSizing: 'border-box', padding: '20px 24px', borderRadius: 18,
      border: `5px solid ${c}`, background: `${c}26`, boxShadow: `0 0 34px ${c}77`}}>
      <div style={{fontSize: 58, fontWeight: 900, color: '#FFF', letterSpacing: -1.5, whiteSpace: 'nowrap'}}>{text}</div>
      <div style={{display: 'flex', gap: 22, marginTop: 22}}>
        {[0, 1].map((i) => (
          <div key={i} style={{display: 'flex', alignItems: 'center', gap: 10}}>
            <div style={{width: 38, height: 38, borderRadius: 8, border: '4px solid rgba(255,255,255,0.75)', boxSizing: 'border-box'}} />
            <div style={{width: 110, height: 16, borderRadius: 8, background: 'rgba(255,255,255,0.5)'}} />
          </div>
        ))}
      </div>
    </div>
  );
};

export const E05Thumb: React.FC = () => (
  <ModernThumb ep={5} palette={PALETTES.dusk} title={[['STATE'], ['THAT'], [{a: "CAN'T LIE"}]]} titleSize={116}>
    <Count top={30} ok={false} text="1 of 2 done" />
    <Count top={236} ok text="0 of 2 done" />
    {/* the marks sit on each card's top-right corner, clear of the text */}
    <Mark ok={false} size={60} style={{position: 'absolute', right: 10, top: 12}} />
    <Mark ok size={60} style={{position: 'absolute', right: 10, top: 218}} />
  </ModernThumb>
);
