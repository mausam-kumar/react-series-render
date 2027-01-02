import React from 'react';
import {Composition} from 'remotion';
import './theme';
import {E06I, E06I_TOTAL} from './lessons/E06I/E06I';
export const E06IRoot: React.FC = () => (
  <>
    <Composition id="E06I" component={E06I} durationInFrames={E06I_TOTAL} fps={30} width={1920} height={1080} />
  </>
);
