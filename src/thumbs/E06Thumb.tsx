/**
 * E06 YouTube thumbnail (1280×720 still) in The Dev Lane look (ModernThumb). Few words, big shapes: it must read at 320×180.
 * Left: kicker "useEffect", "WHY IT RUNS TWICE" (no sticker: the old thumbnail had no hook line). Right: the episode's chapter-3
 * idea, as captured: without a cleanup the console shows `shortcut on` twice, no `off` (two listeners, ✗); with a cleanup,
 * on · off · on leaves one listener (✓).
 */
import React from 'react';
import {MONO} from '../theme';
import {ModernThumb, PALETTES, Mark, BAD, GOOD} from './ModernThumb';

const Console: React.FC<{top: number; ok: boolean; rows: string[]}> = ({top, ok, rows}) => {
  const c = ok ? GOOD : BAD;
  return (
    <div style={{position: 'absolute', left: 30, top, width: 400, borderRadius: 16, background: '#FFFFFF', overflow: 'hidden',
      boxShadow: `0 0 0 5px ${c}, 0 0 36px ${c}99`}}>
      <div style={{padding: '6px 20px', background: '#F1F3F4', fontSize: 24, fontWeight: 700, color: '#5F6368'}}>Console</div>
      <div style={{padding: '6px 22px 10px'}}>
        {rows.map((r, i) => (
          <div key={i} style={{fontFamily: MONO, fontSize: 36, fontWeight: 800, color: '#202124', lineHeight: 1.3}}>{r}</div>
        ))}
      </div>
    </div>
  );
};

export const E06Thumb: React.FC = () => (
  <ModernThumb ep={6} palette={PALETTES.indigo} kicker="useEffect" title={[['WHY IT'], ['RUNS'], [{a: 'TWICE'}]]} titleSize={116}>
    <Console top={28} ok={false} rows={['shortcut on', 'shortcut on']} />
    <Console top={208} ok rows={['shortcut on', 'shortcut off', 'shortcut on']} />
    <Mark ok={false} size={60} style={{position: 'absolute', right: 18, top: 14}} />
    <Mark ok size={60} style={{position: 'absolute', right: 18, top: 194}} />
  </ModernThumb>
);
