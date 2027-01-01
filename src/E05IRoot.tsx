import React from 'react';
import {Composition, Still} from 'remotion';
import './theme';
import {E05I, E05I_TOTAL} from './lessons/E05I/E05I';
import {E05IThumb} from './thumbs/E05IThumb';
export const E05IRoot: React.FC = () => (
  <>
    <Composition id="E05I" component={E05I} durationInFrames={E05I_TOTAL} fps={30} width={1920} height={1080} />
    <Still id="E05IThumb" component={E05IThumb} width={1280} height={720} />
  </>
);
