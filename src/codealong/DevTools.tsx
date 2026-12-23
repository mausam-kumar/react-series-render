/**
 * React addition to the code-along kit (E01, owner 2026-12-23): the DevTools Elements panel, docked under the page like
 * ConsolePanel, shown from REAL screenshots of Chrome's own DevTools front end (inspector.html, light theme) attached to the
 * captured tab. Each shot is the tree area only (430 × 469 CSS px, captured at 3×). The panel shows Chrome's tab strip
 * (shot rows 0–27) and the tree scrolled to the app (shot rows treeTop…treeTop+treeH), so the lines we talk about are big
 * enough to read. A list of frames plays the real capture: each frame cross-fades into the next over `blend` frames.
 */
import React from 'react';
import {Img, staticFile} from 'remotion';
import {K} from './tokens';
import {fade} from './timeline';

export const DT_SHOT = {w: 430, h: 469}; // CSS px of each shot (the PNGs are 3×)
export const DT_TABS_H = 27; // Chrome's tab strip, in shot CSS px

/** frames: [video frame, public/ path], time-ordered; the latest at or before f is shown. */
export type DevToolsFrames = [number, string][];
/** A box in shot CSS px (x, y from the shot's top-left), outlined in the focus colour. */
export type DevToolsBox = {x: number; y: number; w: number; h: number};

export const ElementsShotPanel: React.FC<{
  w: number;
  h: number;
  f: number;
  frames: DevToolsFrames;
  treeTop: number; // first tree row shown (shot CSS px)
  focus?: DevToolsBox | null;
  blend?: number;
}> = ({w, h, f, frames, treeTop, focus, blend = 6}) => {
  const s = w / DT_SHOT.w;
  const tabsH = DT_TABS_H * s;
  let i = 0;
  for (let k = 0; k < frames.length; k++) if (f >= frames[k][0]) i = k;
  const cur = frames[i];
  const prev = i > 0 ? frames[i - 1] : null;
  const a = prev ? fade(f, cur[0], blend) : 1;
  const shot = (src: string, cropY: number, opacity: number) => (
    <Img src={staticFile(src)} style={{position: 'absolute', left: 0, top: -cropY * s, width: DT_SHOT.w * s, height: DT_SHOT.h * s, opacity}} />
  );
  const layer = (cropY: number, top: number, height: number) => (
    <div style={{position: 'absolute', left: 0, top, width: w, height, overflow: 'hidden'}}>
      {prev && a < 1 ? shot(prev[1], cropY, 1) : null}
      {shot(cur[1], cropY, a)}
    </div>
  );
  const treeH = h - tabsH;
  return (
    <div style={{width: w, height: h, position: 'relative', overflow: 'hidden', background: '#FCFCFC'}}>
      {layer(0, 0, tabsH)}
      <div style={{position: 'absolute', left: 0, right: 0, top: tabsH - 1, height: 1, background: '#D3E3FD'}} />
      {layer(treeTop, tabsH, treeH)}
      {focus ? (
        <div
          style={{
            position: 'absolute',
            left: focus.x * s - 8,
            top: tabsH + (focus.y - treeTop) * s - 6,
            width: focus.w * s + 16,
            height: focus.h * s + 12,
            borderRadius: 10,
            border: `4px solid ${K.focusBar}`,
            boxShadow: '0 0 0 6px rgba(79,140,255,0.18)',
          }}
        />
      ) : null}
    </div>
  );
};
