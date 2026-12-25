/**
 * E01 (standalone rebuild, 2026-12-25): the two full-screen diagrams (FORMAT-CODEALONG.md §5), for the "Road trip" app.
 * Each is an idea the code, console and page can't show, built one part per beat of its scene (lessons/E01/script_src.py).
 *   A15 · DG4 COMMIT-DIFF: the result before the click and the new render's, side by side; everything the same (green) except
 *         the button's text (pink, the commit colour): one change goes to the page (2 → 3, the real numbers of A13/A14).
 *   B6  · DG2 RENDER-TREE: Playlist → SongList → three Songs; a Plays click lights one Song, a Likes click lights all, top-down.
 * Primitives and colours copied from the first E01 build (lessons/_archive/E01-v1): blue = rendered, grey = skipped,
 * green = the same in both, pink = different (commit).
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO, K, fade} from '../../codealong';

const PINK = '#EC4899';
const GREEN = '#34D399';
const GREY = '#6B7280';
const BLUE = K.focusBar;

type Kind = 'rendered' | 'skipped' | 'same';
const KIND: Record<Kind, {c: string; fill: string; word: string}> = {
  rendered: {c: BLUE, fill: 'rgba(79,140,255,0.22)', word: 'rendered'},
  skipped: {c: GREY, fill: 'rgba(20,24,32,0.85)', word: 'skipped'},
  same: {c: GREEN, fill: 'rgba(52,211,153,0.16)', word: 'same object as before'},
};
/** A box's look over time: [frame, kind | null]; the latest key at or before f wins, faded in over 10 frames. */
type Keys = [number, Kind | null][];
const kindAt = (keys: Keys, f: number) => {
  let cur: {k: Kind | null; t: number} = {k: null, t: -1e9};
  for (const [t, k] of keys) if (f >= t) cur = {k, t};
  return {kind: cur.k, p: cur.k ? fade(f, cur.t, 10) : 0};
};

const Box: React.FC<{x: number; y: number; w: number; h: number; f: number; keys?: Keys; o?: number; tagBelow?: boolean; tag?: boolean; children?: React.ReactNode}> = ({
  x, y, w, h, f, keys = [], o = 1, tagBelow = true, tag = true, children}) => {
  const {kind, p} = kindAt(keys, f);
  const k = kind ? KIND[kind] : null;
  const dim = kind === 'skipped' ? 1 - 0.3 * p : 1; // skipped names stay readable (E01 G8 r2 S4)
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, opacity: o}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: 14, background: '#1B2130', border: '3px solid rgba(255,255,255,0.28)', boxSizing: 'border-box'}} />
      {k ? (
        <div style={{position: 'absolute', inset: 0, borderRadius: 14, background: k.fill, border: `4px ${kind === 'skipped' ? 'dashed' : 'solid'} ${k.c}`, boxSizing: 'border-box',
          boxShadow: kind === 'rendered' ? `0 0 0 8px rgba(79,140,255,${0.18 * p})` : undefined, opacity: p}} />
      ) : null}
      <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: dim}}>{children}</div>
      {k && tag ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: tagBelow ? h + 8 : -44, textAlign: 'center', fontFamily: FONT, fontSize: 28, fontWeight: 600, color: k.c, opacity: p}}>{k.word}</div>
      ) : null}
    </div>
  );
};

const Name: React.FC<{t: string; sub?: string; size?: number}> = ({t, sub, size = 38}) => (
  <>
    <div style={{fontFamily: MONO, fontSize: size, color: K.comp}}>{t}</div>
    {sub ? <div style={{fontFamily: FONT, fontSize: 26, color: K.dim, marginTop: 2}}>{sub}</div> : null}
  </>
);

const Caption: React.FC<{text: string; o: number}> = ({text, o}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top: 46, textAlign: 'center', fontFamily: FONT, fontSize: 40, fontWeight: 600, color: '#E6E9EF', opacity: o}}>{text}</div>
);

/** A curved connector (SVG path) between two points, optionally with an arrow head at the end. */
const Line: React.FC<{x1: number; y1: number; x2: number; y2: number; o?: number; color?: string; dashed?: boolean; head?: boolean; straight?: boolean}> = ({
  x1, y1, x2, y2, o = 1, color = '#9AA4B8', dashed, head, straight}) => {
  const d = straight ? `M ${x1} ${y1} L ${x2} ${y2}` : `M ${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}`;
  const ang = straight ? Math.atan2(y2 - y1, x2 - x1) : Math.PI / 2;
  const hx = (a: number) => x2 - 18 * Math.cos(ang + a);
  const hy = (a: number) => y2 - 18 * Math.sin(ang + a);
  return (
    <g opacity={o}>
      <path d={d} fill="none" stroke={color} strokeWidth={4} strokeDasharray={dashed ? '12 10' : undefined} />
      {head ? <path d={`M ${hx(0.5)} ${hy(0.5)} L ${x2} ${y2} L ${hx(-0.5)} ${hy(-0.5)}`} fill="none" stroke={color} strokeWidth={4} /> : null}
    </g>
  );
};

type DProps = {f: number; beats: number[]; opacity: number; cue?: number /* optional: the frame of the scene's timed word (timing.json cues.h0) */};

const SONGS = ['Blue Sky', 'Long Road', 'Night Drive'];

// =====================================================================================================================
// B6 · DG2 RENDER-TREE
// =====================================================================================================================
export const RenderTreeDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const W = 420;
  const H = 104;
  const CX = 830;
  const Y = [180, 450, 740];
  const GAP = 48;
  const songX = (i: number) => CX + (i - 1) * 520 - W / 2;
  const top = (i: number) => fade(f, t0 + i * 8, 12);
  const rootK: Keys = [[t1, 'skipped'], [t2, null], [t2 + 4, 'rendered']];
  const listK: Keys = [[t1, 'skipped'], [t2, null], [t2 + 22, 'rendered']];
  const songK = (i: number): Keys => [[t1, i === 0 ? 'rendered' : 'skipped'], [t2, null], [t2 + 40 + i * 4, 'rendered']];
  const cap1 = Math.min(fade(f, t1, 10), 1 - fade(f, t2 - 8, 8));
  const cap2 = fade(f, t2, 10);
  const stateChip = (x: number, y: number, text: string, o: number) => (
    <div style={{position: 'absolute', left: x, top: y, padding: '4px 14px', borderRadius: 10, background: '#2A3142', border: `2px solid ${BLUE}`, fontFamily: MONO, fontSize: 28, color: '#E6E9EF', opacity: o}}>{text}</div>
  );
  const a3 = fade(f, t3, 14);
  return (
    <AbsoluteFill style={{background: K.desk, opacity}}>
      {f < t2 ? <Caption text="A Plays click on “Blue Sky”" o={cap1} /> : <Caption text="A Likes click (Playlist's state)" o={cap2} />}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <Line x1={CX} y1={Y[0] + H + GAP} x2={CX} y2={Y[1]} o={top(1)} />
        {SONGS.map((_, i) => <Line key={i} x1={CX} y1={Y[1] + H + GAP} x2={songX(i) + W / 2} y2={Y[2]} o={top(2)} />)}
        <Line x1={1650} y1={200} x2={1650} y2={680} o={a3} color={BLUE} head straight />
      </svg>
      <Box x={CX - W / 2} y={Y[0]} w={W} h={H} f={f} keys={rootK} o={top(0)}><Name t="Playlist" /></Box>
      <Box x={CX - W / 2} y={Y[1]} w={W} h={H} f={f} keys={listK} o={top(1)}><Name t="SongList" /></Box>
      {SONGS.map((t, i) => (
        <Box key={t} x={songX(i)} y={Y[2]} w={W} h={H + 16} f={f} keys={songK(i)} o={top(2)}><Name t="Song" sub={t} /></Box>
      ))}
      {f < t2 ? stateChip(songX(0) + W - 150, Y[2] - 26, 'plays', fade(f, t1, 10)) : stateChip(CX + W / 2 - 130, Y[0] - 26, 'likes', fade(f, t2, 10))}
      <div style={{position: 'absolute', left: 0, right: 0, top: 930, textAlign: 'center', fontFamily: FONT, fontSize: 38, fontWeight: 600, color: '#E6E9EF', opacity: a3}}>
        from the state, down <span style={{color: K.dim}}>· never up</span>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// A15 · DG4 COMMIT-DIFF: b0 both results; b1 pairs turn "same", top-down, then the button's number turns pink (`cue`, or
// a fixed delay into b1); b2 the one change goes to the page.
// =====================================================================================================================
export const CommitDiffDiagram: React.FC<DProps> = ({f, beats, opacity, cue}) => {
  const [t0, t1, t2] = beats;
  const PANEL = [{x: 110, title: 'before the click', n: '2'}, {x: 1010, title: 'the new render', n: '3'}];
  const PW = 800;
  const Y = [200, 400, 640];
  const grow = (side: number, level: number) => fade(f, t0 + side * 30 + level * 8, 12);
  const same = (level: number): Keys => [[t1 + 6 + level * 14, 'same']];
  const pinkP = fade(f, cue ?? t1 + 90, 10);
  const a2 = fade(f, t2, 12);
  const legend = fade(f, t1, 10);
  const tree = (side: number) => {
    const {x: X, title, n} = PANEL[side];
    const cx = X + PW / 2;
    const row2 = [X + 30, X + 290, X + 550];
    const songX = (i: number) => X + 20 + i * 260;
    const listC = row2[2] + 110;
    return (
      <React.Fragment key={side}>
        <div style={{position: 'absolute', left: X, width: PW, top: 112, textAlign: 'center', fontFamily: FONT, fontSize: 34, fontWeight: 600, color: K.dim, opacity: grow(side, 0)}}>{title}</div>
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
          {row2.map((x, i) => <Line key={i} x1={cx} y1={Y[0] + 84} x2={x + 110} y2={Y[1]} o={grow(side, 1)} />)}
          {[0, 1, 2].map((i) => <Line key={i} x1={listC} y1={Y[1] + 110} x2={songX(i) + 120} y2={Y[2]} o={grow(side, 2)} />)}
        </svg>
        <Box x={cx - 150} y={Y[0]} w={300} h={84} f={f} keys={same(0)} o={grow(side, 0)} tag={false}><Name t="Playlist" /></Box>
        <Box x={row2[0]} y={Y[1]} w={220} h={110} f={f} keys={same(1)} o={grow(side, 1)} tag={false}><Name t="h1" sub="Road trip" size={34} /></Box>
        <Box x={row2[1]} y={Y[1]} w={220} h={110} f={f} keys={same(1)} o={grow(side, 1)} tag={false}>
          <div style={{fontFamily: MONO, fontSize: 34, color: K.comp}}>button</div>
          <div style={{fontFamily: MONO, fontSize: 30, color: '#E6E9EF', marginTop: 4, padding: '0 10px', borderRadius: 8,
            background: `rgba(236,72,153,${0.28 * pinkP})`, outline: pinkP > 0 ? `3px solid rgba(236,72,153,${pinkP})` : undefined}}>
            Likes: <span style={{color: pinkP > 0.5 ? '#FFFFFF' : '#E6E9EF', fontWeight: 700}}>{n}</span>
          </div>
        </Box>
        <Box x={row2[2]} y={Y[1]} w={220} h={110} f={f} keys={same(1)} o={grow(side, 1)} tag={false}><Name t="SongList" size={34} /></Box>
        {SONGS.map((t, i) => (
          <Box key={t} x={songX(i)} y={Y[2]} w={240} h={116} f={f} keys={same(2)} o={grow(side, 2)} tag={false}><Name t="Song" sub={t} size={32} /></Box>
        ))}
      </React.Fragment>
    );
  };
  return (
    <AbsoluteFill style={{background: K.desk, opacity}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 36, textAlign: 'center', fontFamily: FONT, fontSize: 34, fontWeight: 600, opacity: legend}}>
        <span style={{color: GREEN}}>green: the same in both</span>
        <span style={{color: K.dim}}>{'   ·   '}</span>
        <span style={{color: PINK}}>pink: different</span>
      </div>
      <div style={{position: 'absolute', left: 910, width: 100, top: 470, textAlign: 'center', fontFamily: FONT, fontSize: 40, fontWeight: 700, color: K.dim, opacity: grow(1, 0)}}>vs</div>
      {tree(0)}
      {tree(1)}
      <div style={{position: 'absolute', left: 0, right: 0, top: 830, display: 'flex', justifyContent: 'center', opacity: a2}}>
        <div style={{padding: '12px 34px', borderRadius: 40, background: 'rgba(236,72,153,0.16)', border: `3px solid ${PINK}`, fontFamily: FONT, fontSize: 38, fontWeight: 700, color: '#FFFFFF', whiteSpace: 'nowrap'}}>
          1 change → the page <span style={{fontFamily: MONO, fontWeight: 400, color: '#F9A8D4'}}>(2 → 3)</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
