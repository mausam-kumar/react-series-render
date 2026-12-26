/**
 * E01T: TRIAL of the "talkative teacher" style (owner 2026-12-26) on E01's scenes A13 -> B13. Same picture as E01: it runs
 * E01's own scene code (makeE01) on a merged timing, where A13-B13 come from ./timing.json (this trial's voice, from frame 0)
 * and every other scene keeps E01's timing, moved by the difference. The composition shows only A13-B13.
 * ./frac.json moves E01's word-share action points (clicks, typing, focus) onto the new text (lessons/E01T/script_src.py).
 * Until the voice exists ./timing.json is an ESTIMATE (provisional: no audio).
 */
import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {makeE01, type E01Timing} from '../E01/E01';
import e01Timing from '../E01/timing.json';
import trialTiming from './timing.json';
import fracJson from './frac.json';

const FIRST = 'A13';
const LAST = 'B13';

const base = e01Timing as unknown as E01Timing;
const trial = trialTiming as unknown as E01Timing;
const i0 = base.scenes.findIndex((s) => s.id === FIRST);
const i1 = base.scenes.findIndex((s) => s.id === LAST);
const ids = base.scenes.slice(i0, i1 + 1).map((s) => s.id);
if (trial.scenes.map((s) => s.id).join() !== ids.join()) throw new Error(`E01T: timing.json must hold exactly ${ids.join(', ')}`);

const OFFSET = base.scenes[i0].from;
const oldLen = base.scenes[i1].from + base.scenes[i1].dur - OFFSET;
export const E01T_TOTAL = trial.total;
const shift = E01T_TOTAL - oldLen;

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

const built = makeE01(merged, null, (fracJson as {frac: Record<string, number>}).frac);
export const E01T_SPEED = built.SPEED;
const Inner = built.Comp;

export const E01T: React.FC = () => (
  <AbsoluteFill>
    <Sequence from={-OFFSET} layout="none">
      <Inner />
    </Sequence>
    {!trial.provisional && <Audio src={staticFile('lessons/E01T/voice.wav')} />}
  </AbsoluteFill>
);
