/**
 * E02I YouTube thumbnail (1280×720 still), The Dev Lane look (ModernThumb). Second interview video: why setState doesn't
 * update immediately (state snapshot, batching, updater functions). Must read at 320×180.
 * Left: "setState NOT UPDATING?" + a "+ batching" sticker. Right: the video's main surprise, from the real app:
 * the page says "Cups: 1" but the console says "cups is 0" (glowing), with "why 0?". No episode number.
 */
import React from 'react';
import {MONO} from '../theme';
import {ModernThumb, PALETTES, PINK} from './ModernThumb';

const CYAN = '#7FE7F5';

export const E02IThumb: React.FC = () => (
  <ModernThumb ep={2} chip="React interview" palette={PALETTES.plum}
    kicker="setState" title={[['NOT'], [{a: 'UPDATING?'}]]} titleSize={124} sticker="+ batching & updaters"
    bgCode={{left: 'function handleAdd() {\n  setCups(cups + 1);\n}', right: 'setCups(c => c + 1);'}}>
    {/* the code */}
    <div style={{position: 'absolute', left: 24, top: 34, right: 24, padding: '14px 18px', borderRadius: 14, background: 'rgba(8,12,40,0.7)',
      border: '2px solid rgba(200,210,255,0.35)', fontFamily: MONO, fontSize: 26, lineHeight: 1.5, color: '#E8ECFF', whiteSpace: 'pre'}}>
      {'setCups(cups + 1)\nconsole.log(cups)'}
    </div>
    {/* the page */}
    <div style={{position: 'absolute', left: 24, top: 170, width: 190, height: 120, borderRadius: 16, background: '#FFFFFF',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 28px ${CYAN}88`}}>
      <div style={{fontSize: 22, fontWeight: 700, color: '#5B6275'}}>page</div>
      <div style={{fontSize: 40, fontWeight: 900, color: '#111'}}>Cups: 1</div>
    </div>
    {/* the console */}
    <div style={{position: 'absolute', left: 236, top: 170, width: 200, height: 120, borderRadius: 16,
      background: 'linear-gradient(180deg, rgba(255,107,168,0.45), rgba(255,107,168,0.18))', border: `4px solid ${PINK}`,
      boxShadow: '0 0 30px rgba(255,107,168,0.8)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{fontSize: 22, fontWeight: 700, color: '#FFE3F0'}}>console</div>
      <div style={{fontFamily: MONO, fontSize: 30, fontWeight: 800, color: '#FFFFFF'}}>cups is 0</div>
    </div>
    <div style={{position: 'absolute', left: 250, top: 320, padding: '8px 20px', borderRadius: 14, background: '#FFF',
      fontSize: 34, fontWeight: 900, color: '#111', whiteSpace: 'nowrap'}}>why 0?</div>
  </ModernThumb>
);
