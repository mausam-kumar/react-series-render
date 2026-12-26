/**
 * E01S: 5-minute SAMPLE of the interview-style E01 script (owner 2026-12-26), voiced at PAUSE_S 0.6, on E01's scenes A1 -> A7.
 * Same picture as E01 (makeE01) on a merged timing, like E01T; two labels changed and two term labels added.
 * ./frac.json moves E01's word-share action points (clicks, typing, focus) onto the new text (lessons/E01S/script_src.py).
 * Until the voice exists ./timing.json is an ESTIMATE (provisional: no audio).
 */
import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {makeE01, type E01Timing} from '../E01/E01';
import e01Timing from '../E01/timing.json';
import trialTiming from './timing.json';
import fracJson from './frac.json';

const FIRST = 'A1';
const LAST = 'A7';

const base = e01Timing as unknown as E01Timing;
const trial = trialTiming as unknown as E01Timing;
const i0 = base.scenes.findIndex((s) => s.id === FIRST);
const i1 = base.scenes.findIndex((s) => s.id === LAST);
const ids = base.scenes.slice(i0, i1 + 1).map((s) => s.id);
if (trial.scenes.map((s) => s.id).join() !== ids.join()) throw new Error(`E01S: timing.json must hold exactly ${ids.join(', ')}`);

const OFFSET = base.scenes[i0].from;
const oldLen = base.scenes[i1].from + base.scenes[i1].dur - OFFSET;
export const E01S_TOTAL = trial.total;
const shift = E01S_TOTAL - oldLen;

const merged: E01Timing = {
  fps: base.fps,
  provisional: trial.provisional,
  total: base.total + shift,
  scenes: [
    ...base.scenes.slice(0, i0),
    ...trial.scenes.map((s) => ({...s, from: s.from + OFFSET})),
    ...base.scenes.slice(i1 + 1).map((s) => ({...s, from: s.from + shift})),
  ],
};

const built = makeE01(merged, null, (fracJson as {frac: Record<string, number>}).frac, {
  labels: {'Chapter 1 · Render and commit': 'What triggers a re-render?'},
  extra: [
    ['A2', 0, 0.2, 0.5, 'render = React calls your component'],
    ['A2', 0, 0.55, 0.92, 'first render = on page load  ·  re-render = any render after that'],
  ],
});
export const E01S_SPEED = built.SPEED;
const Inner = built.Comp;

export const E01S: React.FC = () => (
  <AbsoluteFill>
    <Sequence from={-OFFSET} layout="none">
      <Inner />
    </Sequence>
    {!trial.provisional && <Audio src={staticFile('lessons/E01S/voice.wav')} />}
  </AbsoluteFill>
);
