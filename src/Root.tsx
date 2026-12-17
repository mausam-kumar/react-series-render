import React from 'react';
import {Composition} from 'remotion';
import {V01, V01_TOTAL} from './lessons/V01/V01';
import {V02, V02_TOTAL} from './lessons/V02/V02';

// One <Composition> per React-series video (id = VNN, 1920x1080, 30 fps).
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="V01" component={V01} durationInFrames={V01_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="V02" component={V02} durationInFrames={V02_TOTAL} fps={30} width={1920} height={1080} />
  </>
);
