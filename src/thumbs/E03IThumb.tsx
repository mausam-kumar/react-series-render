/**
 * E03I YouTube thumbnail (1280×720 still), The Dev Lane look (ModernThumb). Third interview video: why React needs keys,
 * and why the index is a bad key. Must read at 320×180.
 * Left: "key={index} BAD?" + a "+ key reset" sticker. Right: the video's main surprise, from the real app: after
 * "Add to top" with index keys, the "2 kg" typed for Apples jumps to Rice (glowing), with "wrong row!". No episode number.
 */
import React from 'react';
import {MONO} from '../theme';
import {ModernThumb, PALETTES, PINK} from './ModernThumb';

const CYAN = '#7FE7F5';
const Row: React.FC<{y: number; name: string; amount?: string; hot?: boolean}> = ({y, name, amount, hot}) => (
  <div style={{position: 'absolute', left: 24, top: y, width: 300, height: 58, borderRadius: 12, background: '#FFFFFF', display: 'flex',
    alignItems: 'center', justifyContent: 'space-between', padding: '0 14px', boxSizing: 'border-box'}}>
    <div style={{fontSize: 30, fontWeight: 800, color: '#111'}}>{name}</div>
    <div style={{width: 120, height: 42, borderRadius: 8, border: hot ? `4px solid ${PINK}` : '2px solid #B7BCC8', boxShadow: hot ? '0 0 22px rgba(255,107,168,0.9)' : undefined,
      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 800, color: '#111', boxSizing: 'border-box'}}>{amount ?? ''}</div>
  </div>
);

export const E03IThumb: React.FC = () => (
  <ModernThumb ep={3} chip="React interview" palette={PALETTES.dusk}
    kicker="key={index}" title={[['WHY'], ['REACT'], ['NEEDS ', {a: 'KEYS'}]]} titleSize={110} sticker="+ index as key"
    bgCode={{left: 'items.map((item, index) =>\n  <Item key={index} />', right: '<Item key={item.id} />'}}>
    <div style={{position: 'absolute', left: 24, top: 26, right: 24, padding: '10px 16px', borderRadius: 14, background: 'rgba(8,12,40,0.7)',
      border: '2px solid rgba(200,210,255,0.35)', fontFamily: MONO, fontSize: 28, color: '#E8ECFF', whiteSpace: 'pre'}}>
      {'<Item key={index} />'}
    </div>
    <div style={{position: 'absolute', left: 24, top: 100, fontSize: 22, fontWeight: 700, color: CYAN}}>after “Add to top” Milk:</div>
    <Row y={136} name="Milk" />
    <Row y={202} name="Rice" amount="2 kg" hot />
    <Row y={268} name="Apples" />
    <div style={{position: 'absolute', left: 340, top: 206, fontSize: 40, color: PINK}}>←</div>
    <div style={{position: 'absolute', left: 190, top: 344, padding: '8px 20px', borderRadius: 14, background: '#FFF',
      fontSize: 34, fontWeight: 900, color: '#111', whiteSpace: 'nowrap'}}>wrong row!</div>
  </ModernThumb>
);
