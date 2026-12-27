/**
 * E01I YouTube thumbnail (1280×720 still), The Dev Lane look (ModernThumb). Interview version of the first video:
 * re-renders, virtual DOM, reconciliation. Few words, big shapes: it must read at 320×180.
 * Left: "VIRTUAL DOM" + "RECONCILIATION" with an interview sticker. Right: old tree vs new tree; only the one box that
 * differs glows, with "only this changes" (the video's main idea). No episode number (standalone videos).
 */
import React from 'react';
import {MONO} from '../theme';
import {ModernThumb, PALETTES, PINK} from './ModernThumb';

const Box: React.FC<{x: number; y: number; w: number; label: string; hot?: boolean}> = ({x, y, w, label, hot}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: 54, borderRadius: 12,
    background: hot ? 'linear-gradient(180deg, rgba(255,107,168,0.45), rgba(255,107,168,0.18))' : 'rgba(255,255,255,0.08)',
    border: hot ? `4px solid ${PINK}` : '3px solid rgba(200,210,255,0.55)', boxShadow: hot ? '0 0 30px rgba(255,107,168,0.8)' : 'none',
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontWeight: 800,
    fontSize: 24, color: hot ? '#FFF' : 'rgba(235,240,255,0.85)'}}>{label}</div>
);

const Tree: React.FC<{x: number; title: string; leaf: string; hot?: boolean}> = ({x, title, leaf, hot}) => (
  <>
    <div style={{position: 'absolute', left: x, top: 40, width: 190, textAlign: 'center', fontSize: 26, fontWeight: 800,
      color: 'rgba(235,240,255,0.9)'}}>{title}</div>
    <svg width={190} height={300} style={{position: 'absolute', left: x, top: 90}}>
      {[[95, 54, 95, 110], [95, 164, 95, 220]].map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(200,210,255,0.6)" strokeWidth={5} strokeLinecap="round" />
      ))}
    </svg>
    <Box x={x + 15} y={90} w={160} label="App" />
    <Box x={x + 15} y={200} w={160} label="Playlist" />
    <Box x={x + 15} y={310} w={160} label={leaf} hot={hot} />
  </>
);

export const E01IThumb: React.FC = () => (
  <ModernThumb ep={1} chip="React interview" palette={PALETTES.ocean}
    title={[['VIRTUAL'], [{a: 'DOM'}], ['EXPLAINED']]} titleSize={120} sticker="+ reconciliation"
    bgCode={{left: 'function Playlist() {\n  return <SongList />;\n}', right: 'setLikes(likes + 1);'}}>
    <Tree x={20} title="old" leaf="<div>" />
    <div style={{position: 'absolute', left: 205, top: 318, fontSize: 44, fontWeight: 900, color: '#7FE7F5'}}>→</div>
    <Tree x={250} title="new" leaf="<section>" hot />
    <div style={{position: 'absolute', left: 222, top: 382, padding: '6px 14px', borderRadius: 12, background: '#FFF',
      fontSize: 22, fontWeight: 800, color: '#111', whiteSpace: 'nowrap'}}>only this changes</div>
  </ModernThumb>
);
