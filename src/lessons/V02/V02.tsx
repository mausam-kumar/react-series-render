/** V02 · Why is my state not updating? State is a snapshot (React 19) — the full episode. */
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
export const V02_TOTAL = timing.total;

const CHAPTER: [RegExp, string][] = [
  [/^N/, 'Chapter 1 · State is a snapshot'], [/^L/, 'Chapter 2 · Stale closures'], [/^B/, 'Chapter 3 · Batching and updaters'],
  [/^A/, 'Chapter 4 · Objects and arrays'], [/^F/, 'Chapter 5 · flushSync'], [/^M/, 'Chapter 6 · React 19'], [/^X/, 'Chapter 7 · Mistakes'], [/^E/, 'Chapter 8 · Your turn'],
];
const CARDS = new Set(['N1', 'L1', 'B1', 'A1', 'F1', 'M1', 'X1']); // chapter-card scenes (no label during the card)

/* STANDARDS §9 overlays, driven by the script tags (tools/gen_tags.py) — shared in edu/overlays.tsx */
const QTEXT: Record<string, string> = {
  Q1: 'Where did two likes go?', Q2: 'What does set actually change?', Q3: 'How do I add to the latest value?',
  Q4: 'The array has it, so why not the screen?', Q5: "We copied it, so why can't Undo go back?", Q6: 'The page has 4, why does tasks say 3?',
};
const {ChapterLabel, OpenQuestions, Checkpoint, Versions} = makeOverlays({timing, tags: TAGS, qtext: QTEXT, chapters: CHAPTER, cards: CARDS});

export const V02: React.FC = () => (
  <AbsoluteFill style={{fontFamily: FONT, color: C.text}}>
    <Background />
    {!timing.stub && <Audio src={staticFile('lessons/V02/voice.wav')} />}
    <LessonTrack timing={timing} scenes={ALL} />
    <ChapterLabel />
    <OpenQuestions />
    <Checkpoint />
    <Versions />
    <Progress total={timing.total} />
  </AbsoluteFill>
);
