/** V01 · Why did my component render? — the full episode. */
import React from 'react';
import {AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Background, C, CL, FONT, MONO} from '../../theme';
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
const ChapterLabel: React.FC = () => {
  const f = useCurrentFrame();
  const s = timing.scenes.find((x) => f >= x.from && f < x.from + x.dur);
  if (!s || (CARDS.has(s.id) && f < beatFrame(s.id, s.id === 'P1' ? 2 : 1))) return null; // card scenes: no label while the chapter card shows
  const label = CHAPTER.find(([r]) => r.test(s.id))?.[1];
  if (!label) return null;
  return <div style={{position: 'absolute', right: 48, top: 30, padding: '8px 20px', borderRadius: 999, fontSize: 26, fontWeight: 650, color: '#C9CFDC',
    background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.14)'}}>{label}</div>;
};


/* ---------------- STANDARDS §9 overlays, driven by the script tags (tools/gen_tags.py) */
const QTEXT: Record<string, string> = {
  Q1: 'Did React redraw the whole page?', Q2: 'Can React render and throw it away?', Q3: 'Why are my logs printed twice?',
  Q4: 'Will TaskList render?', Q5: 'How do we flash without breaking purity?', Q6: 'How many calls reached the page?',
};
/** Absolute frame where beat `beat` of scene `id` starts (falls back to the scene start). */
const beatFrame = (id: string, beat: number) => {
  const s = timing.scenes.find((x) => x.id === id);
  if (!s) return Number.POSITIVE_INFINITY;
  return s.from + (s.sents?.[beat] ?? 0);
};
const HOLD = 150; // a ticked chip stays 5 s, then leaves
const FULL = 240; // a newly planted chip shows its full text for 8 s, then shrinks to a compact "? Qn" pill
const OpenQuestions: React.FC = () => {
  const f = useCurrentFrame();
  const qs = Array.from(new Set(TAGS.chips.map((c) => c.q)));
  const live = qs.map((q) => {
    const plant = TAGS.chips.find((c) => c.q === q && c.kind === 'plant')!, done = TAGS.chips.find((c) => c.q === q && c.kind === 'done')!;
    return {q, from: beatFrame(plant.scene, plant.beat), done: beatFrame(done.scene, done.beat)};
  }).filter((x) => f >= x.from && f < x.done + HOLD);
  // One row along the bottom-left (x 48 → ~440 when compact), so the chips never stack up into the scene content.
  const newest = Math.max(...live.filter((y) => f < y.done).map((y) => y.from));
  return <div style={{position: 'absolute', left: 48, bottom: 40, display: 'flex', flexDirection: 'row', alignItems: 'flex-end', gap: 10}}>
    {live.map((x) => {
      const ok = f >= x.done;
      const full = ok || (f < x.from + FULL && x.from === newest); // full text while new, and for the whole 150-frame hold after the tick
      const p = interpolate(f, [x.from, x.from + 12], [0, 1], CL) * (1 - interpolate(f, [x.done + HOLD - 15, x.done + HOLD], [0, 1], CL));
      const pulse = ok && f - x.done < 20 ? 1 + 0.08 * Math.sin(((f - x.done) / 20) * Math.PI) : 1;
      return <div key={x.q} style={{display: 'flex', alignItems: 'center', gap: 12, padding: '8px 18px', borderRadius: 999, fontSize: 28, fontWeight: 650,
        color: C.text, opacity: p, transform: `scale(${pulse})`, transformOrigin: 'left center', whiteSpace: 'nowrap',
        background: ok ? `${C.green}26` : `${C.amber}1f`, border: `1px solid ${ok ? C.green : C.amber}99`}}>
        <span style={{fontWeight: 800, color: ok ? C.green : C.amber}}>{ok ? '✓' : '?'} {x.q}</span>
        {full && <>{QTEXT[x.q]}<span style={{fontSize: 26, color: C.dim}}>{ok ? 'answered' : 'open question'}</span></>}
      </div>;
    })}
  </div>;
};
const Checkpoint: React.FC = () => {
  const f = useCurrentFrame();
  // A badge never starts later than 180 frames before the end, so the last one (E6) gets its full time on screen.
  const c = TAGS.checkpoints.map((x) => ({...x, at: Math.min(beatFrame(x.scene, x.beat), timing.total - 180)})).find((x) => f >= x.at && f < x.at + 180);
  if (!c) return null;
  const p = interpolate(f, [c.at, c.at + 12, c.at + 165, c.at + 180], [0, 1, 1, 0], CL);
  return <div style={{position: 'absolute', right: 48, bottom: 40, padding: '12px 24px', borderRadius: 16, fontSize: 26, fontWeight: 700, opacity: p,
    background: 'rgba(52,211,153,0.12)', border: `1px solid ${C.green}99`}}>
    ✅ Checkpoint · code so far: <span style={{fontFamily: MONO, color: C.green}}>steps/{c.step}</span>
  </div>;
};
const Versions: React.FC = () => {
  const f = useCurrentFrame();
  const v = TAGS.versions[0];
  if (!v) return null;
  const at = beatFrame(v.scene, v.beat);
  const p = interpolate(f, [at, at + 15, at + 285, at + 300], [0, 1, 1, 0], CL);
  return <div style={{position: 'absolute', left: 0, right: 0, bottom: 120, textAlign: 'center', fontSize: 30, color: '#C9CFDC', opacity: p, fontFamily: MONO}}>{v.text}</div>;
};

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
