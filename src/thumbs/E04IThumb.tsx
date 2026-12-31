/**
 * E04I YouTube thumbnail (1280×720 still), The Dev Lane look (ModernThumb). Fourth interview video: why a component
 * renders twice (Strict Mode) and pure components. Must read at 320×180.
 * Left: "RENDERS TWICE?" + "+ pure components" sticker. Right: the video's real results: the console shows the same log
 * two times, and the impure badge counter shows 2, 4, 6 instead of 1, 2, 3. No episode number.
 */
import React from 'react';
import {MONO} from '../theme';
import {ModernThumb, PALETTES, PINK} from './ModernThumb';

const CYAN = '#7FE7F5';
const Log: React.FC<{y: number}> = ({y}) => (
  <div style={{position: 'absolute', left: 24, top: y, right: 24, height: 44, borderRadius: 8, background: '#202124',
    display: 'flex', alignItems: 'center', padding: '0 14px', fontFamily: MONO, fontSize: 26, color: '#E8EAED'}}>
    GuestList rendered
  </div>
);
const Badge: React.FC<{y: number; n: number; name: string}> = ({y, n, name}) => (
  <div style={{position: 'absolute', left: 24, top: y, width: 290, height: 50, borderRadius: 10, background: '#FFFFFF',
    display: 'flex', alignItems: 'center', padding: '0 14px', boxSizing: 'border-box', fontSize: 28, fontWeight: 800, color: '#111'}}>
    Badge&nbsp;<span style={{color: PINK}}>{n}</span>&nbsp;· {name}
  </div>
);

export const E04IThumb: React.FC = () => (
  <ModernThumb ep={4} chip="React interview" palette={PALETTES.violet}
    kicker="console.log" title={[['WHY IT'], ['RENDERS'], [{a: 'TWICE?'}]]} titleSize={112} sticker="+ pure components"
    bgCode={{left: '<StrictMode>\n  <App />\n</StrictMode>', right: 'badgeCount = badgeCount + 1'}}>
    <div style={{position: 'absolute', left: 24, top: 22, fontSize: 22, fontWeight: 700, color: CYAN}}>console:</div>
    <Log y={54} />
    <Log y={104} />
    <div style={{position: 'absolute', right: 30, top: 70, padding: '6px 16px', borderRadius: 12, background: PINK,
      fontSize: 34, fontWeight: 900, color: '#fff'}}>×2</div>
    <div style={{position: 'absolute', left: 24, top: 168, fontSize: 22, fontWeight: 700, color: CYAN}}>expected 1, 2, 3:</div>
    <Badge y={200} n={2} name="Asha" />
    <Badge y={258} n={4} name="Rohan" />
    <Badge y={316} n={6} name="Meera" />
    <div style={{position: 'absolute', left: 326, top: 262, padding: '8px 16px', borderRadius: 14, background: '#FFF',
      fontSize: 32, fontWeight: 900, color: '#111', whiteSpace: 'nowrap'}}>why?</div>
  </ModernThumb>
);
