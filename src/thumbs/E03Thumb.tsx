/**
 * E03 YouTube thumbnail (1280×720 still) in The Dev Lane look (ModernThumb). Few words, big shapes: it must read at 320×180.
 * Left: "WHY IT DIDN'T UPDATE" (no sticker: the old thumbnail had no hook line). Right: the episode's key idea: push changes the
 * same array (no update, ✗), a spread gives React a new array (it renders, ✓).
 */
import React from 'react';
import {MONO} from '../theme';
import {ModernThumb, PALETTES, Mark, BAD, GOOD} from './ModernThumb';

const Slots: React.FC<{color: string}> = ({color}) => (
  <div style={{display: 'flex', gap: 10, marginTop: 12}}>
    {[0, 1, 2, 3].map((i) => (
      <div key={i} style={{width: 62, height: 44, borderRadius: 9, boxSizing: 'border-box',
        border: i === 3 ? `4px solid ${color}` : '3px solid rgba(255,255,255,0.4)', background: i === 3 ? `${color}44` : 'transparent'}} />
    ))}
  </div>
);

const Panel: React.FC<{top: number; ok: boolean; code: string; label: string}> = ({top, ok, code, label}) => {
  const c = ok ? GOOD : BAD;
  return (
    <div style={{position: 'absolute', left: 24, top, width: 412, height: 186, boxSizing: 'border-box', padding: '18px 22px', borderRadius: 18,
      border: ok ? `4px solid ${c}` : `4px dashed ${c}`, background: ok ? 'rgba(34,197,94,0.16)' : 'rgba(10,12,30,0.6)',
      boxShadow: ok ? '0 0 34px rgba(34,197,94,0.45)' : 'none'}}>
      <div style={{fontFamily: MONO, fontSize: 32, fontWeight: 800, color: '#FFF', whiteSpace: 'nowrap'}}>{code}</div>
      <Slots color={c} />
      <div style={{marginTop: 12, fontSize: 30, fontWeight: 800, color: ok ? '#FFF' : '#C9CEE8', whiteSpace: 'nowrap'}}>{label}</div>
      <Mark ok={ok} size={64} style={{position: 'absolute', right: 16, top: 62}} />
    </div>
  );
};

export const E03Thumb: React.FC = () => (
  <ModernThumb ep={3} palette={PALETTES.plum} title={[['WHY IT'], ["DIDN'T"], [{a: 'UPDATE'}]]} titleSize={124}>
    <Panel top={24} ok={false} code="tasks.push(task)" label="same array → no update" />
    <Panel top={230} ok code="[...tasks, task]" label="new array → renders" />
  </ModernThumb>
);
