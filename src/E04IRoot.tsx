import React from 'react';
import {Composition} from 'remotion';
import './theme';
import {E04I, E04I_TOTAL} from './lessons/E04I/E04I';
export const E04IRoot: React.FC = () => (
  <Composition id="E04I" component={E04I} durationInFrames={E04I_TOTAL} fps={30} width={1920} height={1080} />
);
