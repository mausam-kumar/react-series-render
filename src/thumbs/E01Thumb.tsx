/**
 * E01 YouTube thumbnail (1280×720 still) in The Dev Lane look (ModernThumb). Few words, big shapes: it must read at 320×180.
 * Left: "HOW REACT RENDERS" + "ALL of them?". Right: the episode app's real component tree (Playlist → SongList → three
 * Songs) after a click on Likes, every box lit (they all rendered). Standalone rebuild 2026-12-25: names from the new app.
 */
import React from 'react';
import {MONO} from '../theme';
import {ModernThumb, PALETTES, PINK} from './ModernThumb';

const TreeBox: React.FC<{x: number; y: number; w: number; label: string; small?: boolean}> = ({x, y, w, label, small}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: small ? 58 : 70, borderRadius: 14,
    background: 'linear-gradient(180deg, rgba(255,107,168,0.38), rgba(255,107,168,0.14))', border: `4px solid ${PINK}`,
    boxShadow: `0 0 26px rgba(255,107,168,0.7)`, display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: MONO, fontWeight: 800, fontSize: small ? 24 : 32, color: '#FFF'}}>{label}</div>
);

export const E01Thumb: React.FC = () => (
  <ModernThumb ep={1} palette={PALETTES.violet} title={[['HOW'], ['REACT'], [{a: 'RENDERS'}]]} titleSize={124} sticker="ALL of them?"
    bgCode={{left: 'function Playlist() {\n  return <SongList />;\n}', right: 'const [likes, setLikes] = useState(0);'}}>
    <svg width={460} height={440} style={{position: 'absolute', left: 0, top: 0}}>
      {[[230, 150, 230, 222], [230, 292, 90, 352], [230, 292, 230, 352], [230, 292, 370, 352]].map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={PINK} strokeWidth={6} strokeLinecap="round" />
      ))}
    </svg>
    <div style={{position: 'absolute', left: 150, top: 22, padding: '6px 18px', borderRadius: 12, background: '#FFF', fontSize: 28,
      fontWeight: 800, color: '#111'}}>Likes: 3 👆</div>
    <TreeBox x={125} y={80} w={210} label="Playlist" />
    <TreeBox x={105} y={222} w={250} label="SongList" />
    <TreeBox x={30} y={352} w={120} label="Song" small />
    <TreeBox x={170} y={352} w={120} label="Song" small />
    <TreeBox x={310} y={352} w={120} label="Song" small />
  </ModernThumb>
);
