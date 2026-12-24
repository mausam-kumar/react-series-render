import React from 'react';
import {Composition, Still} from 'remotion';
import {E01Thumb} from './thumbs/E01Thumb';
import {E02Thumb} from './thumbs/E02Thumb';
import {E03Thumb} from './thumbs/E03Thumb';
import {V01, V01_TOTAL} from './lessons/V01/V01';
import {V02, V02_TOTAL} from './lessons/V02/V02';
import {V01CA, V01CA_TOTAL} from './lessons/V01CA/V01CA';
import {V02CA, V02CA_TOTAL} from './lessons/V02CA/V02CA';
import {V03CA, V03CA_TOTAL} from './lessons/V03CA/V03CA';
import {E01, E01_TOTAL} from './lessons/E01/E01';
import {E02, E02_TOTAL} from './lessons/E02/E02';
import {E03, E03_TOTAL} from './lessons/E03/E03';
import {E04, E04_TOTAL} from './lessons/E04/E04';
import {E05, E05_TOTAL} from './lessons/E05/E05';
import {E06, E06_TOTAL} from './lessons/E06/E06';
import {E07, E07_TOTAL} from './lessons/E07/E07';

// One <Composition> per React-series video (id = VNN, 1920x1080, 30 fps).
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="V01" component={V01} durationInFrames={V01_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="V02" component={V02} durationInFrames={V02_TOTAL} fps={30} width={1920} height={1080} />
    {/* code-along format sample (production/FORMAT-CODEALONG.md) */}
    <Composition id="V01CA" component={V01CA} durationInFrames={V01CA_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="V02CA" component={V02CA} durationInFrames={V02CA_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="V03CA" component={V03CA} durationInFrames={V03CA_TOTAL} fps={30} width={1920} height={1080} />
    {/* Episode 1 of plan v2: V01CA + V02CA + V03CA as three chapters, one voice (lessons/E01) */}
    <Still id="E01Thumb" component={E01Thumb} width={1280} height={720} />
    <Composition id="E01" component={E01} durationInFrames={E01_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="E02" component={E02} durationInFrames={E02_TOTAL} fps={30} width={1920} height={1080} />
    <Still id="E02Thumb" component={E02Thumb} width={1280} height={720} />
    <Still id="E03Thumb" component={E03Thumb} width={1280} height={720} />
    <Composition id="E03" component={E03} durationInFrames={E03_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="E04" component={E04} durationInFrames={E04_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="E05" component={E05} durationInFrames={E05_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="E06" component={E06} durationInFrames={E06_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="E07" component={E07} durationInFrames={E07_TOTAL} fps={30} width={1920} height={1080} />
  </>
);
