import React from 'react';
import {Composition, Still} from 'remotion';
import {E01Thumb} from './thumbs/E01Thumb';
import {E01IThumb} from './thumbs/E01IThumb';
import {E02IThumb} from './thumbs/E02IThumb';
import {E03IThumb} from './thumbs/E03IThumb';
import {E04IThumb} from './thumbs/E04IThumb';
import {E05IThumb} from './thumbs/E05IThumb';
import {E02Thumb} from './thumbs/E02Thumb';
import {E03Thumb} from './thumbs/E03Thumb';
import {E04Thumb} from './thumbs/E04Thumb';
import {E05Thumb} from './thumbs/E05Thumb';
import {E06Thumb} from './thumbs/E06Thumb';
import {E07Thumb} from './thumbs/E07Thumb';
import {E08Thumb} from './thumbs/E08Thumb';
import {E09Thumb} from './thumbs/E09Thumb';
import {E10Thumb} from './thumbs/E10Thumb';
import {V01, V01_TOTAL} from './lessons/V01/V01';
import {V02, V02_TOTAL} from './lessons/V02/V02';
import {V01CA, V01CA_TOTAL} from './lessons/V01CA/V01CA';
import {V02CA, V02CA_TOTAL} from './lessons/V02CA/V02CA';
import {V03CA, V03CA_TOTAL} from './lessons/V03CA/V03CA';
import {E01, E01_TOTAL} from './lessons/E01/E01';
import {E01T, E01T_TOTAL} from './lessons/E01T/E01T';
import {E01S, E01S_TOTAL} from './lessons/E01S/E01S';
import {E01I, E01I_TOTAL} from './lessons/E01I/E01I';
import {E02I, E02I_TOTAL} from './lessons/E02I/E02I';
import {E03I, E03I_TOTAL} from './lessons/E03I/E03I';
import {E04I, E04I_TOTAL} from './lessons/E04I/E04I';
import {E05I, E05I_TOTAL} from './lessons/E05I/E05I';
import {E06I, E06I_TOTAL} from './lessons/E06I/E06I';
import {E02, E02_TOTAL} from './lessons/E02/E02';
import {E03, E03_TOTAL} from './lessons/E03/E03';
import {E04, E04_TOTAL} from './lessons/E04/E04';
import {E05, E05_TOTAL} from './lessons/E05/E05';
import {E06, E06_TOTAL} from './lessons/E06/E06';
import {E07, E07_TOTAL} from './lessons/E07/E07';
import {E08, E08_TOTAL} from './lessons/E08/E08';
import {E09, E09_TOTAL} from './lessons/E09/E09';
import {E10, E10_TOTAL} from './lessons/E10/E10';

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
    <Still id="E01IThumb" component={E01IThumb} width={1280} height={720} />
    <Still id="E02IThumb" component={E02IThumb} width={1280} height={720} />
    <Still id="E03IThumb" component={E03IThumb} width={1280} height={720} />
    <Still id="E04IThumb" component={E04IThumb} width={1280} height={720} />
    <Still id="E05IThumb" component={E05IThumb} width={1280} height={720} />
    <Composition id="E01" component={E01} durationInFrames={E01_TOTAL} fps={30} width={1920} height={1080} />
    {/* TRIAL 2026-12-26: E01 scenes A13-B13 in the "talkative teacher" style (lessons/E01T) */}
    <Composition id="E01T" component={E01T} durationInFrames={E01T_TOTAL} fps={30} width={1920} height={1080} />
    {/* SAMPLE 2026-12-26: interview-style E01 script, first 5 minutes, PAUSE_S 0.6 (lessons/E01S) */}
    <Composition id="E01S" component={E01S} durationInFrames={E01S_TOTAL} fps={30} width={1920} height={1080} />
    {/* 2026-12-26: E01 interview version, whole video (lessons/E01I) */}
    <Composition id="E01I" component={E01I} durationInFrames={E01I_TOTAL} fps={30} width={1920} height={1080} />
    {/* 2026-12-27: second interview video, state snapshot (lessons/E02I) */}
    <Composition id="E02I" component={E02I} durationInFrames={E02I_TOTAL} fps={30} width={1920} height={1080} />
    {/* 2026-12-27: third interview video, keys (lessons/E03I) */}
    <Composition id="E03I" component={E03I} durationInFrames={E03I_TOTAL} fps={30} width={1920} height={1080} />
    {/* 2026-12-28: fourth interview video, Strict Mode and pure components (lessons/E04I), real recordings */}
    <Composition id="E04I" component={E04I} durationInFrames={E04I_TOTAL} fps={30} width={1920} height={1080} />
    {/* 2027-01-01: fifth interview video, useEffect loops (lessons/E05I), real recordings */}
    <Composition id="E05I" component={E05I} durationInFrames={E05I_TOTAL} fps={30} width={1920} height={1080} />
    {/* 2027-01-02: sixth interview video, useMemo vs useCallback vs React.memo (lessons/E06I), real recordings */}
    <Composition id="E06I" component={E06I} durationInFrames={E06I_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="E02" component={E02} durationInFrames={E02_TOTAL} fps={30} width={1920} height={1080} />
    <Still id="E02Thumb" component={E02Thumb} width={1280} height={720} />
    <Still id="E03Thumb" component={E03Thumb} width={1280} height={720} />
    <Composition id="E03" component={E03} durationInFrames={E03_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="E04" component={E04} durationInFrames={E04_TOTAL} fps={30} width={1920} height={1080} />
    <Still id="E04Thumb" component={E04Thumb} width={1280} height={720} />
    <Composition id="E05" component={E05} durationInFrames={E05_TOTAL} fps={30} width={1920} height={1080} />
    <Still id="E05Thumb" component={E05Thumb} width={1280} height={720} />
    <Composition id="E06" component={E06} durationInFrames={E06_TOTAL} fps={30} width={1920} height={1080} />
    <Still id="E06Thumb" component={E06Thumb} width={1280} height={720} />
    <Composition id="E07" component={E07} durationInFrames={E07_TOTAL} fps={30} width={1920} height={1080} />
    <Still id="E07Thumb" component={E07Thumb} width={1280} height={720} />
    <Composition id="E08" component={E08} durationInFrames={E08_TOTAL} fps={30} width={1920} height={1080} />
    <Still id="E08Thumb" component={E08Thumb} width={1280} height={720} />
    <Composition id="E09" component={E09} durationInFrames={E09_TOTAL} fps={30} width={1920} height={1080} />
    <Still id="E09Thumb" component={E09Thumb} width={1280} height={720} />
    <Composition id="E10" component={E10} durationInFrames={E10_TOTAL} fps={30} width={1920} height={1080} />
    <Still id="E10Thumb" component={E10Thumb} width={1280} height={720} />
  </>
);
