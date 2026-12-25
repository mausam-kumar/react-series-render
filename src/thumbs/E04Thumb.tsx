/**
 * E04 YouTube thumbnail (1280×720 still) in The Dev Lane look (ModernThumb). Few words, big shapes: it must read at 320×180.
 * Left: "WHERE DID MY STATE GO?" (the title is the question, so no sticker). Right: the episode's key idea, from chapter 3: with
 * index keys the typed text lands on the wrong task (✗); with the task's id as the key it stays (✓).
 */
import React from 'react';
import {MONO} from '../theme';
import {ModernThumb, PALETTES, Mark, BAD, GOOD} from './ModernThumb';

const Row: React.FC<{title: string; text?: string; color: string}> = ({title, text, color}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 10, marginTop: 12}}>
    <div style={{fontSize: 25, fontWeight: 700, color: '#FFF', width: 206, whiteSpace: 'nowrap'}}>{title}</div>
    <div style={{width: 146, height: 44, borderRadius: 9, boxSizing: 'border-box', border: `3px solid ${text ? color : 'rgba(255,255,255,0.4)'}`,
      background: text ? `${color}44` : 'transparent', display: 'flex', alignItems: 'center', paddingLeft: 12, fontSize: 25, fontWeight: 800,
      color: '#FFF', whiteSpace: 'nowrap'}}>{text ?? ''}</div>
  </div>
);

const Panel: React.FC<{top: number; ok: boolean; code: string; typedOn: 0 | 1}> = ({top, ok, code, typedOn}) => {
  const c = ok ? GOOD : BAD;
  return (
    <div style={{position: 'absolute', left: 24, top, width: 412, height: 192, boxSizing: 'border-box', padding: '16px 20px', borderRadius: 18,
      border: ok ? `4px solid ${c}` : `4px dashed ${c}`, background: ok ? 'rgba(34,197,94,0.16)' : 'rgba(10,12,30,0.6)',
      boxShadow: ok ? '0 0 34px rgba(34,197,94,0.45)' : 'none'}}>
      <div style={{fontFamily: MONO, fontSize: 34, fontWeight: 800, color: '#FFF'}}>{code}</div>
      <Row title="Build the demo" text={typedOn === 0 ? 'call Sam' : undefined} color={c} />
      <Row title="Record the video" text={typedOn === 1 ? 'call Sam' : undefined} color={c} />
      <Mark ok={ok} size={60} style={{position: 'absolute', right: 14, top: 10}} />
    </div>
  );
};

export const E04Thumb: React.FC = () => (
  <ModernThumb ep={4} palette={PALETTES.ocean} title={[['WHERE'], ['DID MY'], ['STATE ', {a: 'GO?'}]]} titleSize={116}>
    <Panel top={20} ok={false} code="key={i}" typedOn={1} />
    <Panel top={228} ok code="key={task.id}" typedOn={0} />
  </ModernThumb>
);
