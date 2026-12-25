/**
 * E10 YouTube thumbnail (1280×720 still) in The Dev Lane look (ModernThumb). Few words, big shapes: it must read at 320×180.
 * Left: "YOUR OWN HOOKS" (no sticker: the old thumbnail had no hook line). Right: the episode's result, the src/hooks folder with
 * the four hooks built in it (the real file names of e10-end).
 */
import React from 'react';
import {MONO} from '../theme';
import {ModernThumb, PALETTES, GOOD, PINK} from './ModernThumb';

export const E10Thumb: React.FC = () => (
  <ModernThumb ep={10} palette={PALETTES.dusk} title={[['YOUR'], ['OWN'], [{a: 'HOOKS'}]]} titleSize={128}>
    <div style={{position: 'absolute', left: 24, top: 40, width: 412, borderRadius: 18, background: '#121729', overflow: 'hidden',
      boxShadow: `0 0 0 5px ${GOOD}, 0 0 40px rgba(34,197,94,0.5)`}}>
      <div style={{padding: '16px 24px 4px', fontSize: 32, fontWeight: 800, color: '#9AA4C8', fontFamily: MONO}}>src/hooks/</div>
      {['useLocalStorage', 'useDebounce', 'useOnlineStatus', 'useInView'].map((t) => (
        <div key={t} style={{margin: '10px 20px', padding: '8px 16px', borderRadius: 10, background: '#232B45', fontSize: 33, fontWeight: 800,
          color: '#FFFFFF', fontFamily: MONO, whiteSpace: 'nowrap'}}>
          <span style={{color: PINK}}>use</span>{t.slice(3)}
        </div>
      ))}
      <div style={{height: 6}} />
    </div>
  </ModernThumb>
);
