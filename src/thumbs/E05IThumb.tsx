/**
 * E05I YouTube thumbnail (1280×720 still), The Dev Lane look (ModernThumb). Fifth interview video: why a useEffect runs in
 * a loop (dependencies, stale closures, cleanup). Must read at 320×180.
 * Left: "useEffect" + "WHY IT LOOPS?" + "+ stale closures" sticker. Right: the video's real result: an effect with no
 * dependency array, and the console climbing Request 28, 29, 30. No episode number.
 */
import React from 'react';
import {MONO} from '../theme';
import {ModernThumb, PALETTES, PINK} from './ModernThumb';

const CYAN = '#7FE7F5';
const Req: React.FC<{y: number; n: number; o?: number}> = ({y, n, o = 1}) => (
  <div style={{position: 'absolute', left: 24, top: y, right: 24, height: 44, borderRadius: 8, background: '#202124', opacity: o,
    display: 'flex', alignItems: 'center', padding: '0 14px', fontFamily: MONO, fontSize: 27, color: '#E8EAED'}}>
    Request <span style={{color: '#FFB4B4', fontWeight: 800}}>&nbsp;{n}</span>: ""
  </div>
);

export const E05IThumb: React.FC = () => (
  <ModernThumb ep={5} chip="React interview" palette={PALETTES.ocean}
    kicker="useEffect" title={[['WHY IT'], [{a: 'LOOPS?'}]]} titleSize={132} sticker="+ stale closures"
    bgCode={{left: 'useEffect(() => {\n  fetchProducts(options)\n}, [options])', right: '}, [query])'}}>
    <div style={{position: 'absolute', left: 24, top: 20, right: 24, height: 158, borderRadius: 12, background: '#0D111B', border: '2px solid rgba(255,255,255,0.14)',
      padding: '14px 18px', boxSizing: 'border-box', fontFamily: MONO, fontSize: 29, lineHeight: 1.45, color: '#D4D4D4', whiteSpace: 'pre'}}>
      <span style={{color: '#DCDCAA'}}>useEffect</span>(() =&gt; {'{'}{'\n'}  fetch…{'\n'}{'}'})
    </div>
    <div style={{position: 'absolute', left: 178, top: 118, padding: '4px 14px', borderRadius: 10, background: PINK, fontSize: 26, fontWeight: 900, color: '#fff', whiteSpace: 'nowrap',
      transform: 'rotate(-4deg)'}}>no [ ]</div>
    <div style={{position: 'absolute', left: 24, top: 196, fontSize: 22, fontWeight: 700, color: CYAN}}>console:</div>
    <Req y={228} n={28} o={0.55} />
    <Req y={280} n={29} o={0.8} />
    <Req y={332} n={30} />
    <div style={{position: 'absolute', right: 30, top: 384, padding: '4px 16px', borderRadius: 12, background: '#FFF', fontSize: 30, fontWeight: 900, color: '#111', whiteSpace: 'nowrap'}}>
      never stops ↓
    </div>
  </ModernThumb>
);
