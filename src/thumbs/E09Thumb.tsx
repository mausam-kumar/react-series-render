/**
 * E09 YouTube thumbnail (1280×720 still) in The Dev Lane look (ModernThumb). Few words, big shapes: it must read at 320×180.
 * Left: "REFS & THE DOM" + "Wrong first frame?". Right: the episode's key surprise, as captured (e9-s18-cast-f03, a real paint
 * frame): the tooltip first painted UNDER "Send the invite", cut off by the window's bottom edge, before the effect moved it
 * above. Wrong = ✗.
 */
import React from 'react';
import {ModernThumb, PALETTES, Mark, BAD} from './ModernThumb';

export const E09Thumb: React.FC = () => (
  <ModernThumb ep={9} palette={PALETTES.violet} title={[['REFS'], ['& THE'], [{a: 'DOM'}]]} titleSize={124} sticker="Wrong first frame?">
    {/* the page window; the tooltip painted under the task, cut off by the window's bottom edge */}
    <div style={{position: 'absolute', left: 30, top: 70, width: 400, height: 300, borderRadius: 18, background: '#FFFFFF', overflow: 'hidden',
      boxShadow: `0 0 0 5px ${BAD}, 0 0 46px rgba(255,77,126,0.55)`}}>
      <div style={{position: 'absolute', left: 22, right: 22, top: 150, padding: '12px 18px', borderRadius: 10, background: '#EEF1F5', fontSize: 38,
        fontWeight: 800, color: '#202124', whiteSpace: 'nowrap'}}>Send the invite</div>
      <div style={{position: 'absolute', left: 44, top: 240, padding: '14px 22px', borderRadius: 8, background: '#333333', color: '#FFFFFF', fontSize: 38,
        fontWeight: 700, whiteSpace: 'nowrap'}}>0 checklist items</div>
    </div>
    <Mark ok={false} size={84} style={{position: 'absolute', left: 362, top: 26}} />
  </ModernThumb>
);
