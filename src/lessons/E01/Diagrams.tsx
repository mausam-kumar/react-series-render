/**
 * E01 chapter 2: the three full-screen diagrams (FORMAT-CODEALONG.md §5, owner 2026-12-23: "put few diagrams where needed").
 * Each is an idea the code, console and page can't show, built one part per beat of its scene (lessons/E01/script_src.py,
 * NEW2 "D1"–"D3"), in the code-along look (desk background, editor colours, like E04's Diagram.tsx).
 *   2D1 · DG2 RENDER-TREE: Board → TaskList → three cards; a Votes click lights one card, a Likes click lights all, top-down.
 *   2D2 · DG8 BAIL-OUT-GATE: setLikes(…) → "same value?" → different: render + commit (pink) / same: stop before the children (grey).
 *   2D3 · DG3 ELEMENT-OBJECT: Board made the TaskList element; Panel holds it as children and passes the same object on.
 * E01 chapter 1 (owner 2026-12-23, commit depth):
 *   1J1 · DG4 COMMIT-DIFF: the result before the click and this render's, side by side; every part the same (green) except the
 *   button's text (pink, the commit colour): one change goes to the page. "Same box" rules are Episode 4's, only pointed at.
 * Colours (production/DIAGRAMS.md), always with a word: blue = rendered (the focus colour of the editor), grey = skipped,
 * green = kept (the same object), pink = commit.
 */
import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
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

// =====================================================================================================================
// 2D1 · DG2 RENDER-TREE
// =====================================================================================================================
const TITLES = ['Write the plan', 'Build the demo', 'Record the video'];
export const RenderTreeDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const W = 420;
  const H = 104;
  const CX = 830;
  const Y = [180, 450, 740];
  const GAP = 48; // lines start under each box's word (rendered / skipped)
  const cardX = (i: number) => CX + (i - 1) * 520 - W / 2;
  const top = (i: number) => fade(f, t0 + i * 8, 12); // the tree grows top-down on beat 0
  // b1: the Votes click (one card); b2: the Likes click (Board, TaskList, cards, one after another); keys reset at t2
  // review r1 S2: one level every ~0.6 s, so "Board, then TaskList, then all three cards" reads as a cascade
  const boardK: Keys = [[t1, 'skipped'], [t2, null], [t2 + 4, 'rendered']];
  const listK: Keys = [[t1, 'skipped'], [t2, null], [t2 + 22, 'rendered']];
  const cardK = (i: number): Keys => [[t1, i === 0 ? 'rendered' : 'skipped'], [t2, null], [t2 + 40 + i * 4, 'rendered']];
  const cap1 = Math.min(fade(f, t1, 10), 1 - fade(f, t2 - 8, 8));
  const cap2 = fade(f, t2, 10);
  const stateChip = (x: number, y: number, text: string, o: number) => (
    <div style={{position: 'absolute', left: x, top: y, padding: '4px 14px', borderRadius: 10, background: '#2A3142', border: `2px solid ${BLUE}`, fontFamily: MONO, fontSize: 26, color: '#E6E9EF', opacity: o}}>{text}</div>
  );
  const a3 = fade(f, t3, 14);
  return (
    <AbsoluteFill style={{background: K.desk, opacity}}>
      {f < t2 ? <Caption text="A Votes click on “Write the plan”" o={cap1} /> : <Caption text="A Likes click (Board's state)" o={cap2} />}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <Line x1={CX} y1={Y[0] + H + GAP} x2={CX} y2={Y[1]} o={top(1)} />
        {TITLES.map((_, i) => <Line key={i} x1={CX} y1={Y[1] + H + GAP} x2={cardX(i) + W / 2} y2={Y[2]} o={top(2)} />)}
        <Line x1={1650} y1={200} x2={1650} y2={680} o={a3} color={BLUE} head straight />
      </svg>
      <Box x={CX - W / 2} y={Y[0]} w={W} h={H} f={f} keys={boardK} o={top(0)}><Name t="Board" /></Box>
      <Box x={CX - W / 2} y={Y[1]} w={W} h={H} f={f} keys={listK} o={top(1)}><Name t="TaskList" /></Box>
      {TITLES.map((t, i) => (
        <Box key={t} x={cardX(i)} y={Y[2]} w={W} h={H + 16} f={f} keys={cardK(i)} o={top(2)}><Name t="TaskCard" sub={t} /></Box>
      ))}
      {/* where the changed state lives: votes in the first card (b1), likes in Board (b2) */}
      {f < t2 ? stateChip(cardX(0) + W - 150, Y[2] - 26, 'votes', fade(f, t1, 10)) : stateChip(CX + W / 2 - 130, Y[0] - 26, 'likes', fade(f, t2, 10))}
      {/* review r1 S3: the rule as a centred bottom caption, inside title-safe */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 930, textAlign: 'center', fontFamily: FONT, fontSize: 38, fontWeight: 600, color: '#E6E9EF', opacity: a3}}>
        from the state, down <span style={{color: K.dim}}>· never up</span>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// 2D2 · DG8 BAIL-OUT-GATE
// =====================================================================================================================
export const SameValueGateDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p3 = fade(f, t3, 12);
  const GX = 600, GY = 430, GW = 400, GH = 150; // the gate
  const BX = 1170, BW = 640; // the two branches
  const branch = (y: number, color: string, head: string, body: string, note: string | null, o: number, dashed = false, then?: string) => (
    <div style={{position: 'absolute', left: BX, top: y, width: BW, boxSizing: 'border-box', padding: '22px 28px', borderRadius: 16, border: `4px ${dashed ? 'dashed' : 'solid'} ${color}`,
      background: `${color}22`, fontFamily: FONT, opacity: o}}>
      <div style={{fontSize: 34, fontWeight: 700, color}}>{head}</div>
      <div style={{fontSize: 34, color: '#E6E9EF', marginTop: 6}}>{body}</div>
      {note ? <div style={{fontSize: 28, color: K.dim, marginTop: 6}}>{note}</div> : null}
      {then ? <div style={{fontSize: 34, fontWeight: 700, color, marginTop: 6}}>{then}</div> : null}
    </div>
  );
  return (
    <AbsoluteFill style={{background: K.desk, opacity}}>
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <Line x1={500} y1={GY + GH / 2} x2={GX - 6} y2={GY + GH / 2} o={p0} head straight />
        <Line x1={GX + GW} y1={GY + 40} x2={BX - 6} y2={250} o={p1} color={PINK} head straight />
        <Line x1={GX + GW} y1={GY + GH - 40} x2={BX - 6} y2={720} o={p2} color={GREY} head straight />
        <Line x1={BX + BW / 2} y1={860} x2={BX + BW / 2} y2={900} o={p3} color={GREY} straight />
      </svg>
      {/* the set call: old and new value */}
      <div style={{position: 'absolute', left: 110, top: GY - 50, width: 390, opacity: p0}}>
        <div style={{fontFamily: MONO, fontSize: 34, color: K.fn, marginBottom: 16}}>setLikes(…)</div>
        {['old value', 'new value'].map((t) => (
          <div key={t} style={{padding: '14px 20px', borderRadius: 14, border: '3px solid rgba(255,255,255,0.28)', background: '#1B2130', fontFamily: FONT, fontSize: 32, color: '#E6E9EF', marginBottom: 14}}>{t}</div>
        ))}
      </div>
      <div style={{position: 'absolute', left: GX, top: GY, width: GW, height: GH, boxSizing: 'border-box', borderRadius: 20, border: `4px solid ${BLUE}`, background: 'rgba(79,140,255,0.14)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 40, fontWeight: 700, color: '#E6E9EF', opacity: p0}}>same value?</div>
      {/* E01 G8 r2 S3: the commit is the branch's last step, in the flow (not a floating badge) */}
      {branch(140, PINK, 'different  (1 → 0)', 'render Board and its children', null, p1, false, '→ then commit the change')}
      {branch(610, GREY, 'same  (0 → 0)', 'stop before the children', 'Board may still run, to be sure', p2, true)}
      <div style={{position: 'absolute', left: BX, top: 910, width: BW, textAlign: 'center', padding: '12px 0', borderRadius: 999, border: `3px solid ${GREY}`, fontFamily: FONT, fontSize: 29,
        fontWeight: 600, color: '#C9CED8', whiteSpace: 'nowrap', opacity: p3}}>nothing new to commit · page unchanged</div>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// 2D3 · DG3 ELEMENT-OBJECT (with the tree under Panel)
// =====================================================================================================================
export const ChildrenElementDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p3 = fade(f, t3, 12);
  const DY = 50; // the whole picture sits a little lower than the caption
  const BOARD = {x: 140, y: 150 + DY, w: 400, h: 110};
  const PANEL = {x: 640, y: 420 + DY, w: 640, h: 340};
  // the element card: beside Board (b0), then moves into Panel's children slot (b1)
  // E01 G8 r2 S1: no slide across Panel's title. Panel fades in first (t1…t1+12); then the element fades out beside Board
  // and fades in, in Panel's children slot (t1+18…t1+42), so the two never overlap.
  const mv = interpolate(f, [t1 + 18, t1 + 42], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const ease = mv >= 0.5 ? 1 : 0; // where it is: beside Board, or in the slot
  const hop = mv <= 0 || mv >= 1 ? 1 : Math.abs(1 - 2 * mv); // its opacity through the hop
  const EW = 470, EH = 120;
  const ex = interpolate(ease, [0, 1], [700, PANEL.x + (PANEL.w - EW) / 2]);
  const ey = interpolate(ease, [0, 1], [145 + DY, PANEL.y + 150]); // review r1 S4: room for the tag above Panel's border
  const elemK: Keys = [[t2 + 20, 'same']];
  const el = kindAt(elemK, f);
  const LIST = {x: 1420, w: 380, h: 84};
  const LY = [250 + DY, 420 + DY, 560 + DY, 700 + DY];
  return (
    <AbsoluteFill style={{background: K.desk, opacity}}>
      {f >= t2 ? <Caption text="A Likes click (Panel's state)" o={fade(f, t2, 10)} /> : null}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        {/* Board → the element it made (b0) */}
        <Line x1={BOARD.x + BOARD.w} y1={BOARD.y + 55} x2={694} y2={205 + DY} o={p0 * (1 - ease) * hop} head straight />
        {/* Board → Panel: "gives it as children" (b1) */}
        <Line x1={BOARD.x + BOARD.w / 2} y1={BOARD.y + BOARD.h + 48} x2={PANEL.x - 6} y2={PANEL.y + 60} o={p1} dashed head />
        {/* the element → TaskList and the cards, all skipped (b3) */}
        <Line x1={ex + EW} y1={ey + EH / 2} x2={LIST.x - 6} y2={LY[0] + LIST.h / 2} o={p3} color={GREY} dashed head straight />
        <Line x1={LIST.x + 40} y1={LY[0] + LIST.h} x2={LIST.x + 40} y2={LY[3] + LIST.h / 2} o={p3} color={GREY} straight />
        {[1, 2, 3].map((i) => <Line key={i} x1={LIST.x + 40} y1={LY[i] + LIST.h / 2} x2={LIST.x + 80} y2={LY[i] + LIST.h / 2} o={p3} color={GREY} straight />)}
      </svg>
      <Box x={BOARD.x} y={BOARD.y} w={BOARD.w} h={BOARD.h} f={f} o={p0} keys={[[t2, 'skipped']]}><Name t="Board" /></Box>
      <div style={{position: 'absolute', left: 700, top: 110 + DY, width: EW, textAlign: 'right', fontFamily: FONT, fontSize: 28, color: K.dim, opacity: p0 * (1 - ease) * hop}}>made when Board rendered</div>
      <div style={{position: 'absolute', left: 60, top: 430 + DY, width: 400, textAlign: 'right', fontFamily: FONT, fontSize: 30, color: K.dim, opacity: p1}}>gives it to Panel<br />as children</div>
      {/* Panel, with its children slot */}
      <Box x={PANEL.x} y={PANEL.y} w={PANEL.w} h={PANEL.h} f={f} o={p1} keys={[[t2 + 6, 'rendered']]}>
        <div style={{position: 'absolute', left: 30, top: 22}}><Name t="Panel" /></div>
        <div style={{position: 'absolute', left: 30, top: 108, fontFamily: MONO, fontSize: 30, color: K.attr}}>children:</div>
      </Box>
      {/* the element: a small plain object */}
      <div style={{position: 'absolute', left: ex, top: ey, width: EW, height: EH, opacity: p0 * hop}}>
        <div style={{position: 'absolute', inset: 0, borderRadius: 14, background: '#232A3A', border: `4px solid ${el.kind ? GREEN : '#C9CED8'}`, boxSizing: 'border-box',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontSize: 36, color: '#E6E9EF'}}>
          <span>{'{'}</span><span style={{marginLeft: 14}}>type:</span><span style={{color: K.comp, marginLeft: 14}}>TaskList</span><span style={{marginLeft: 14}}>{'}'}</span>
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, top: EH + 8, textAlign: 'center', fontFamily: FONT, fontSize: 28, fontWeight: 600, color: el.kind ? GREEN : K.dim}}>
          {el.kind ? 'same element as before' : 'element'}
        </div>
      </div>
      {/* TaskList and the cards: skipped */}
      <Box x={LIST.x} y={LY[0]} w={LIST.w} h={LIST.h} f={f} o={p3} keys={[[t3, 'skipped']]} tag={false}><Name t="TaskList" size={34} /></Box>
      {TITLES.map((t, i) => (
        <Box key={t} x={LIST.x + 80} y={LY[i + 1]} w={LIST.w - 80} h={LIST.h} f={f} o={p3} keys={[[t3, 'skipped']]} tag={false}>
          <Name t="TaskCard" size={30} />
        </Box>
      ))}
      <div style={{position: 'absolute', left: LIST.x, top: LY[3] + LIST.h + 14, width: LIST.w, textAlign: 'center', fontFamily: FONT, fontSize: 30, fontWeight: 600, color: '#9AA4B8', opacity: p3}}>
        skipped: not called at all
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// 1J1 · DG4 COMMIT-DIFF (E01 chapter 1): before the click vs this render. b0: both trees; b1: pairs turn "same", top-down,
// and the button's text turns pink; b2: the one change goes to the page, and a pointer to Episode 4.
// =====================================================================================================================
export const CommitDiffDiagram: React.FC<DProps> = ({f, beats, opacity, cue}) => {
  const [t0, t1, t2] = beats;
  const PANEL = [{x: 110, title: 'before the click', n: '4'}, {x: 1010, title: 'this render', n: '5'}];
  const PW = 800;
  const Y = [200, 400, 640];
  const grow = (side: number, level: number) => fade(f, t0 + side * 30 + level * 8, 12);
  const same = (level: number): Keys => [[t1 + 6 + level * 14, 'same']];
  const pinkP = fade(f, cue ?? t1 + 6 + 1 * 14 + 30, 10); // G8 r3 S1: on the word "different" (E01.tsx passes its frame)
  const a2 = fade(f, t2, 12);
  const a2b = fade(f, t2 + 45, 12);
  const legend = fade(f, t1, 10);
  const tree = (side: number) => {
    const {x: X, title, n} = PANEL[side];
    const cx = X + PW / 2;
    const row2 = [X + 30, X + 290, X + 550]; // h1, button, TaskList (w 220)
    const cardX = (i: number) => X + 20 + i * 260; // w 240
    const listC = row2[2] + 110;
    return (
      <React.Fragment key={side}>
        <div style={{position: 'absolute', left: X, width: PW, top: 112, textAlign: 'center', fontFamily: FONT, fontSize: 34, fontWeight: 600, color: K.dim, opacity: grow(side, 0)}}>{title}</div>
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
          {row2.map((x, i) => <Line key={i} x1={cx} y1={Y[0] + 84} x2={x + 110} y2={Y[1]} o={grow(side, 1)} />)}
          {[0, 1, 2].map((i) => <Line key={i} x1={listC} y1={Y[1] + 110} x2={cardX(i) + 120} y2={Y[2]} o={grow(side, 2)} />)}
        </svg>
        <Box x={cx - 150} y={Y[0]} w={300} h={84} f={f} keys={same(0)} o={grow(side, 0)} tag={false}><Name t="Board" /></Box>
        <Box x={row2[0]} y={Y[1]} w={220} h={110} f={f} keys={same(1)} o={grow(side, 1)} tag={false}><Name t="h1" sub="Tasklane" size={34} /></Box>
        <Box x={row2[1]} y={Y[1]} w={220} h={110} f={f} keys={same(1)} o={grow(side, 1)} tag={false}>
          <div style={{fontFamily: MONO, fontSize: 34, color: K.comp}}>button</div>
          <div style={{fontFamily: MONO, fontSize: 30, color: '#E6E9EF', marginTop: 4, padding: '0 10px', borderRadius: 8,
            background: `rgba(236,72,153,${0.28 * pinkP})`, outline: pinkP > 0 ? `3px solid rgba(236,72,153,${pinkP})` : undefined}}>
            Likes: <span style={{color: pinkP > 0.5 ? '#FFFFFF' : '#E6E9EF', fontWeight: 700}}>{n}</span>
          </div>
        </Box>
        <Box x={row2[2]} y={Y[1]} w={220} h={110} f={f} keys={same(1)} o={grow(side, 1)} tag={false}><Name t="TaskList" size={34} /></Box>
        {TITLES.map((t, i) => (
          <Box key={t} x={cardX(i)} y={Y[2]} w={240} h={116} f={f} keys={same(2)} o={grow(side, 2)} tag={false}><Name t="TaskCard" sub={t} size={32} /></Box>
        ))}
      </React.Fragment>
    );
  };
  // the one change (b2): a pink pill under the trees, the same pink as the changed text (no arrow: it would cross the cards)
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
      <div style={{position: 'absolute', left: 0, right: 0, top: 812, display: 'flex', justifyContent: 'center', opacity: a2}}>
        <div style={{padding: '12px 34px', borderRadius: 40, background: 'rgba(236,72,153,0.16)', border: `3px solid ${PINK}`, fontFamily: FONT, fontSize: 38, fontWeight: 700, color: '#FFFFFF', whiteSpace: 'nowrap'}}>
          1 change → the page <span style={{fontFamily: MONO, fontWeight: 400, color: '#F9A8D4'}}>(4 → 5)</span>
        </div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 912, textAlign: 'center', fontFamily: FONT, fontSize: 30, color: K.dim, opacity: a2b}}>
        How React matches “the same box”: Episode 4
      </div>
    </AbsoluteFill>
  );
};
