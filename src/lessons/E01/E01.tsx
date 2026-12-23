/**
 * E01 · "How React renders" (React series, plan v2): three code-along chapters in one episode, ONE voice track.
 * Script: lessons/E01/script.json (source: lessons/E01/script_src.py). Chapters:
 *   ch1 = V01CA (setup and basics cut), ch2 = V02CA, ch3 = V03CA, played in sequence with <Series>.
 *
 * Timing: ./timing.json (E01's scenes, ids prefixed 1…, 2…, 3…). Each chapter composition gets the slice of its own scenes,
 * shifted to start at 0, with the ids mapped back (sliceTiming below, driven by ./beatmap.json from script_src.py):
 *   - every E01 beat plays a list of original beats (split in proportion to their original lengths);
 *   - original beats that E01 drops get zero length where the next kept beat starts, so their actions happen at once there
 *     (only focus/label beats are dropped; every typing beat is kept, which V01CA's checkSpeed proves at build time);
 *   - ch1's setup (A1–C1) is PRE: it plays as a time-lapse of V01CA's own real frames during 1S2 (about 10×; 1S1 is the opening title card),
 *     and in the chapter slice it sits at negative frames, so the screen at 1D1 is exactly V01CA's at D1.
 * Labels: only E01's own: the chapter title at each chapter's "In chapter …" beat, and "Checkpoint: e01-chN" on each
 * chapter's last 3 s of speech (ch1, ch2: over the recap's end; ch3: the next-episode line) (plan v2 §2). The chapters' "Part" labels (and ch1's shortcut labels, no longer spoken) are dropped.
 * Joins: ch2 starts on ch1's last screen (V02CA was built for it; startView keeps ch1's crop until V02CA's reload);
 * ch3 starts on ch2's last screen with the console open, and its A2B reloads the page (V03CA `join`).
 * Diagrams (owner 2026-12-23; FORMAT-CODEALONG.md §5): ch2's scenes 2D1, 2D2, 2D3 are full-screen diagrams (./Diagrams.tsx), drawn
 * over the chapter. They map no V02CA beat, so V02CA's screen simply waits underneath; each fades in at its scene start and
 * out over the scene's tail, after "Back to the code". Each part appears on its own beat (at(scene, k)).
 */
import React from 'react';
import {Audio, Series, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Desk, Label, TitleCard, fade, makeClock} from '../../codealong';
import timingJson from './timing.json';
import beatmapJson from './beatmap.json';
import v01Json from '../V01CA/timing.json';
import v02Json from '../V02CA/timing.json';
import v03Json from '../V03CA/timing.json';
import {V01CA, V01CA_VIEW_PAGE, Timing} from '../V01CA/V01CA';
import {V02CA, V02CA_END} from '../V02CA/V02CA';
import {V03CA} from '../V03CA/V03CA';
import {ChildrenElementDiagram, RenderTreeDiagram, SameValueGateDiagram} from './Diagrams';

const timing = timingJson as unknown as Timing;
export const E01_TOTAL = timing.total;
const {at, mid, scene, end} = makeClock(timing);
/** The last 3 s of a scene's speech (before its 0.6 s tail): where a chapter's checkpoint label goes. */
const last3s = (id: string) => ({from: end(id) - 18 - 90, to: end(id) - 18});
const V01 = v01Json as unknown as Timing;
const V02 = v02Json as unknown as Timing;
const V03 = v03Json as unknown as Timing;

type BeatMap = Record<string, [string, number][][]>;
type ChapterMap = {comp: string; prefix: string; map: BeatMap; pre?: string[]; timelapse?: string[]};
type Pause = {id: string; beat: number; frac: number; next: string; hold: number};
const BEATMAP = beatmapJson as unknown as {ch1: ChapterMap; ch2: ChapterMap; ch3: ChapterMap; pauses: Pause[]};

/** A chapter composition's timing, taken from E01's timing (see the header). */
const sliceTiming = (orig: Timing, cm: ChapterMap, chStart: number, chEnd: number): Timing => {
  const O = new Map(orig.scenes.map((s) => [s.id, s]));
  const pre = cm.pre ?? [];
  const sentsOf = (id: string) => O.get(id)?.sents ?? [0];
  const len = (id: string, k: number) => {
    const s = O.get(id);
    if (!s) throw new Error(`E01 beatmap: ${cm.comp} has no scene ${id}`);
    const st = s.sents ?? [0];
    return Math.max(1, (k + 1 < st.length ? st[k + 1] : s.dur) - st[k]);
  };
  const span = new Map<string, [number, number]>(); // "id.k" -> [start, end) in chapter frames
  for (const [nid, beats] of Object.entries(cm.map)) {
    const s = scene(nid);
    const st = s.sents ?? [0];
    if (beats.length !== st.length) throw new Error(`E01: ${nid} has ${st.length} beats in timing.json, ${beats.length} in beatmap.json`);
    beats.forEach((list, k) => {
      const a = s.from + st[k] - chStart;
      const b = s.from + (k + 1 < st.length ? st[k + 1] : s.dur) - chStart;
      const tot = list.reduce((acc, [id, j]) => acc + len(id, j), 0) || 1;
      let x = a;
      for (const [id, j] of list) {
        const d = ((b - a) * len(id, j)) / tot;
        span.set(`${id}.${j}`, [Math.round(x), Math.round(x + d)]);
        x += d;
      }
    });
  }
  // dropped beats: zero length at the start of the next kept beat (in the original order), or at the chapter end
  const all = orig.scenes.filter((s) => !pre.includes(s.id)).flatMap((s) => sentsOf(s.id).map((_, k) => `${s.id}.${k}`));
  let next = chEnd - chStart;
  for (let i = all.length - 1; i >= 0; i--) {
    const v = span.get(all[i]);
    if (v) next = v[0];
    else span.set(all[i], [next, next]);
  }
  const firstKept = orig.scenes.find((s) => !pre.includes(s.id));
  const preShift = firstKept ? -firstKept.from : 0; // PRE scenes keep their real timing and end at frame 0
  const scenes = orig.scenes.map((s) => {
    if (pre.includes(s.id)) return {id: s.id, from: s.from + preShift, dur: s.dur, sents: s.sents};
    const st = s.sents ?? [0];
    const starts = st.map((_, k) => span.get(`${s.id}.${k}`)![0]);
    const from = starts[0] - st[0]; // keep the scene's lead silence before its first beat
    return {id: s.id, from, dur: span.get(`${s.id}.${st.length - 1}`)![1] - from, sents: starts.map((x) => x - from)};
  });
  return {fps: 30, total: chEnd - chStart, provisional: timing.provisional, scenes};
};

// ---------- where each piece starts in E01
const START_1 = scene('1S1').from; // the opening title card (1S1), then the time-lapse (1S2, V01CA's own frames)
const START_1B = scene('1D1').from; // chapter 1 proper
const START_2 = scene('2A1').from;
const START_3 = scene('3A1').from;
const T1 = sliceTiming(V01, BEATMAP.ch1, START_1B, START_2);
const T2 = sliceTiming(V02, BEATMAP.ch2, START_2, START_3);
const T3 = sliceTiming(V03, BEATMAP.ch3, START_3, timing.total);

// ---------- the time-lapse: E01 frame -> V01CA frame (piecewise linear)
const v01 = makeClock(V01);
const S2 = scene('1S2');
// 1S1 is the title card (V01CA's first frame waits under it). The voice names each step as it flies past: 1S2 b0 (the chapter
// lead-in over the node check) · b1 (create, prompts, install, editor) · b2 (dev server, browser) · b3 (the starter page, about 1×).
const LAPSE_IN = [S2.from, at('1S2', 0), at('1S2', 1), at('1S2', 2), at('1S2', 3), S2.from + S2.dur - 18];
const LAPSE_OUT = [0, v01.at('A1', 2), v01.at('A3', 2), v01.at('B2', 1), v01.at('C1', 3), v01.scene('D1').from - 1];
const lapse = (f: number) => Math.round(interpolate(f + START_1, LAPSE_IN, LAPSE_OUT, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
export const E01_LAPSE_SPEED = (LAPSE_OUT[4] - LAPSE_OUT[1]) / (LAPSE_IN[4] - LAPSE_IN[1]); // about 10× overall

// ---------- E01's own labels: chapter titles only (checkpoint names go in the description: FORMAT §4, owner rule wins over plan v2) (one label at a time; the chapters' labels never overlap them)
const LABELS: {from: number; to: number; v: string}[] = [
  {from: at('1S2', 0), to: at('1S2', 1), v: 'Chapter 1 · Render and commit'},
  {from: at('2A1', 0), to: at('2A1', 1), v: 'Chapter 2 · Why the children render too'},
  {from: at('3A1', 0), to: at('3A1', 1), v: 'Chapter 3 · Why render must be pure'},
];
const noLabels = () => false;
const noParts = (t: string) => !t.startsWith('Part ');
const ch3Labels = (t: string) => noParts(t) && !t.startsWith('⌥'); // the console is already open in E01 (A2B reloads instead)

// ---------- predict prompts (owner 2026-12-23): "Pause the video and think about it." + a 1.5 s hold, with ONE label from that
// sentence until the answer beat (the next scene's first beat). It wins over any other label in that span; none of E01's
// own labels, and none the chapters keep (ch1/ch2: none; ch3: two shortcut labels, at A4 and D1), falls in these spans.
const PAUSE_LABEL = '⏸  Pause and think';
const TAIL_F = 18;
const PAUSES = BEATMAP.pauses.map((p) => {
  const a = at(p.id, p.beat);
  const spoken = Math.max(1, end(p.id) - TAIL_F - Math.round(p.hold * 30) - a); // the beat's speech, without the hold and tail
  return {from: a + Math.round(spoken * p.frac), to: at(p.next, 0), v: PAUSE_LABEL};
});

const Overlay: React.FC = () => {
  const f = useCurrentFrame();
  const s = PAUSES.find((x) => f >= x.from && f < x.to) ?? LABELS.find((x) => f >= x.from && f < x.to);
  if (!s) return null;
  return <Label text={s.v} opacity={Math.min(fade(f, s.from, 8), 1 - fade(f, s.to - 8, 8))} />;
};

// ---------- full-screen diagrams (ch2): scene id -> component; parts appear on the scene's beats
const DIAGRAMS: {id: string; C: typeof RenderTreeDiagram}[] = [
  {id: '2D1', C: RenderTreeDiagram},
  {id: '2D2', C: SameValueGateDiagram},
  {id: '2D3', C: ChildrenElementDiagram},
];
const TAIL = 18; // frames of silence after a scene's speech (0.6 s, build_lesson_audio.py / script_src.py)
const Diagram: React.FC = () => {
  const f = useCurrentFrame();
  for (const d of DIAGRAMS) {
    const s = scene(d.id);
    if (f < s.from || f >= s.from + s.dur) continue;
    // fade out only after the speech ("Back to the code"): speech ends a TAIL before the scene end (review r1 S1)
    const endF = s.from + s.dur;
    const out = Math.max(endF - 14, endF - TAIL);
    const o = Math.min(fade(f, s.from, 12), 1 - fade(f, out, Math.max(1, Math.min(12, endF - out))));
    const beats = (s.sents ?? [0]).map((_, k) => at(d.id, k));
    return <d.C f={f} beats={beats} opacity={o} />;
  }
  return null;
};

// ---------- the opening title card (owner 2026-12-23): 1S1, one line per beat; it fades into the terminal at the scene end
const Opening: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= end('1S1')) return null;
  return (
    <TitleCard
      episode="React series · Episode 1"
      title="How React renders"
      points={['What React does when you click', 'Why child components render too', 'Why your component must be pure']}
      at={[at('1S1', 0), mid('1S1', 1, 0.4), at('1S1', 2), at('1S1', 3)]} // point 1 on "First," (after "You'll learn three things.")
      out={end('1S1') - 12}
    />
  );
};

export const E01: React.FC = () => (
  <Desk>
    {!timing.provisional && <Audio src={staticFile('lessons/E01/voice.wav')} />}
    <Series>
      <Series.Sequence durationInFrames={START_1B - START_1}>
        <V01CA timing={V01} frameMap={lapse} keepLabel={noLabels} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={START_2 - START_1B}>
        <V01CA timing={T1} keepLabel={noLabels} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={START_3 - START_2}>
        <V02CA timing={T2} keepLabel={noParts} startView={V01CA_VIEW_PAGE} windowTitle="tasklane" />
      </Series.Sequence>
      <Series.Sequence durationInFrames={timing.total - START_3}>
        <V03CA timing={T3} keepLabel={ch3Labels} join={V02CA_END} />
      </Series.Sequence>
    </Series>
    <Diagram />
    <Opening />
    <Overlay />
  </Desk>
);
