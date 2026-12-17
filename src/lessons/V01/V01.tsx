/** V01 · Why did my component render? — the full episode. */
import React from 'react';
import {AbsoluteFill, Audio, staticFile} from 'remotion';
import {Background, C, FONT} from '../../theme';
import {makeOverlays} from '../../edu/overlays';
import {LessonTrack, Progress} from '../../edu/kit';
import type {SceneTiming} from '../../edu/kit';
import timingJson from './timing.json';
import {ALL} from './scenes';
import {TAGS} from './tags';

const timing = timingJson as unknown as {fps: number; total: number; stub?: boolean; scenes: SceneTiming[]};
export const V01_TOTAL = timing.total;

const CHAPTER: [RegExp, string][] = [
  [/^T/, 'Chapter 1 · The three steps'], [/^R/, 'Chapter 2 · Render = calling your function'], [/^M/, 'Chapter 3 · Commit'],
  [/^H/, 'Chapter 4 · Why children render'], [/^P/, 'Chapter 5 · Render must be pure'], [/^S/, 'Chapter 6 · Strict Mode'],
  [/^N/, 'Chapter 7 · React 19'], [/^D/, 'Chapter 8 · DevTools'], [/^X/, 'Chapter 9 · Mistakes'], [/^E/, 'Chapter 10 · Your turn'],
];
const CARDS = new Set(['T1', 'R1', 'M2', 'H1', 'P1', 'S1', 'N1', 'D1', 'X1', 'E1']); // chapter-card scenes (no label during the card)

/* ---------------- STANDARDS §9 overlays, driven by the script tags (tools/gen_tags.py) — shared in edu/overlays.tsx */
const QTEXT: Record<string, string> = {
  Q1: 'Did React redraw the whole page?', Q2: 'Can React render and throw it away?', Q3: 'Why are my logs printed twice?',
  Q4: 'Will TaskList render?', Q5: 'How do we flash without breaking purity?', Q6: 'How many calls reached the page?',
};
const {ChapterLabel, OpenQuestions, Checkpoint, Versions} = makeOverlays({
  timing, tags: TAGS, qtext: QTEXT, chapters: CHAPTER, cards: CARDS, cardBeat: (id) => (id === 'P1' ? 2 : 1),
});

export const V01: React.FC = () => (
  <AbsoluteFill style={{fontFamily: FONT, color: C.text}}>
    <Background />
    {!timing.stub && <Audio src={staticFile('lessons/V01/voice.wav')} />}
    <LessonTrack timing={timing} scenes={ALL} />
    <ChapterLabel />
    <OpenQuestions />
    <Checkpoint />
    <Versions />
    <Progress total={timing.total} />
  </AbsoluteFill>
);
