/**
 * E10: the three full-screen diagrams (FORMAT-CODEALONG.md §5). Each is an idea the code, console and page can't show, built one
 * part per beat of its scene (lessons/E10/script_src.py), in E07's diagram look (primitives copied from
 * video/src/lessons/E07/Diagrams.tsx; E07 is not imported or changed).
 *   B9D · DEBOUNCE (new): time runs left to right. Fast typing: keys p, l, a, n 0.1 s apart; each starts a 300 ms timer (amber),
 *         the next key's cleanup cancels it (grey); only the last one fires (green) and search becomes 'plan'. Slow typing below:
 *         keys 0.5 s apart, every timer fires (four green bars).
 *   C9D · TEARING (new): one render paused in the middle (Board, pause, Panel) while an outside store flips; Board shows "online",
 *         Panel "offline" (torn, red) → useSyncExternalStore sees the snapshot changed and renders again: both "offline" (green).
 *   D10D · FRAGMENT-GROUP (new): a <ul> with three cards; the Fragment is only a dashed outline (no element); its ref is a handle
 *         on the group; observeUsing gives one observer to every card; a card added later is watched too (green).
 * Colours (production/DIAGRAMS.md), always with a word: amber = waiting, green = correct / kept, red = wrong, grey = old /
 * cancelled, blue = the focus colour. The background is solid for the whole scene; `opacity` (from E10.tsx) is 1 until the speech
 * has ended, so the last part is fully visible for its whole beat. Smallest text 28 px.
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT, MONO, K, fade} from '../../codealong';

const BLUE = K.focusBar;
const GREY = '#9AA4B8';
const AMBER = '#F59E0B';
const GREEN = '#34D399';
const RED = '#F87171';
const INK = '#E6E9EF';
const CARD = '#1B2130';

export type DProps = {f: number; beats: number[]; opacity: number};

const Caption: React.FC<{text: string; o: number; top?: number}> = ({text, o, top = 46}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', fontFamily: FONT, fontSize: 40, fontWeight: 600, color: INK, opacity: o}}>{text}</div>
);

const Arrow: React.FC<{x1: number; y1: number; x2: number; y2: number; o?: number; color?: string; dashed?: boolean}> = ({x1, y1, x2, y2, o = 1, color = GREY, dashed}) => {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const hx = (a: number) => x2 - 20 * Math.cos(ang + a);
  const hy = (a: number) => y2 - 20 * Math.sin(ang + a);
  return (
    <g opacity={o}>
      <path d={`M ${x1} ${y1} L ${x2} ${y2}`} fill="none" stroke={color} strokeWidth={5} strokeDasharray={dashed ? '14 10' : undefined} />
      <path d={`M ${hx(0.5)} ${hy(0.5)} L ${x2} ${y2} L ${hx(-0.5)} ${hy(-0.5)}`} fill="none" stroke={color} strokeWidth={5} />
    </g>
  );
};

const Pill: React.FC<{text: React.ReactNode; o: number; top: number; color?: string; mono?: boolean; size?: number}> = ({text, o, top, color = BLUE, mono, size = 38}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', opacity: o}}>
    <div style={{display: 'inline-block', padding: '12px 34px', borderRadius: 40, border: `3px solid ${color}`, background: 'rgba(79,140,255,0.14)', fontFamily: mono ? MONO : FONT,
      fontSize: size, fontWeight: 700, color: '#FFFFFF'}}>{text}</div>
  </div>
);

// =====================================================================================================================
// B9D · DEBOUNCE
// =====================================================================================================================
export const DebounceDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p3 = fade(f, t3, 12);
  const X0 = 300; // 0 s
  const PX = 700; // px per second (0 … 2.2 s)
  const xs = (s: number) => X0 + s * PX;
  const grow = (t: number) => fade(f, t, 18);
  const KEY_Y = 150, BAR_Y = 240, BAR_H = 52, GAP = 64; // fast block: key caps, then one timer row per key
  const SLOW_KEY = 600, SLOW_BAR = 690;
  const AXIS_Y = 900;
  const keyCap = (s: number, y: number, ch: string, o: number) => (
    <div key={`${ch}${s}${y}`} style={{position: 'absolute', left: xs(s) - 30, top: y, width: 60, height: 60, borderRadius: 10, background: '#2A3246', border: '3px solid rgba(255,255,255,0.5)',
      boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontSize: 34, color: '#FFFFFF', opacity: o}}>{ch}</div>
  );
  /** A timer bar from s0 lasting 0.3 s; `cutAt` (seconds) = cancelled there (grey); `fired` = green. */
  const bar = (s0: number, y: number, o: number, state: 'wait' | 'cut' | 'fired', cutAt = s0 + 0.1, g = 1) => {
    const len = state === 'cut' ? cutAt - s0 : 0.3;
    const color = state === 'wait' ? AMBER : state === 'cut' ? GREY : GREEN;
    return (
      <div key={`${s0}${y}`} style={{position: 'absolute', left: xs(s0), top: y, width: Math.max(4, len * PX * g), height: BAR_H, borderRadius: 10, background: `${color}33`, border: `4px solid ${color}`,
        boxSizing: 'border-box', opacity: o}} />
    );
  };
  const FAST = [0, 0.1, 0.2, 0.3];
  const SLOW = [0, 0.5, 1.0, 1.5];
  const word = 'plan';
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="Debounce: a new key cancels the waiting timer" o={p0} />
      <div style={{position: 'absolute', left: 60, top: KEY_Y + 10, fontFamily: FONT, fontSize: 36, fontWeight: 700, color: INK, opacity: p0}}>fast</div>
      {FAST.map((s, i) => keyCap(s, KEY_Y, word[i], i === 0 ? p0 : p1))}
      {/* b0: the first timer, waiting · b1: each next key cancels the one before (grey), the last one waits */}
      {bar(0, BAR_Y, p0, p1 > 0.5 ? 'cut' : 'wait', 0.1, p1 > 0.5 ? 1 : grow(t0 + 4))}
      {FAST.slice(1, 3).map((s, i) => bar(s, BAR_Y + GAP * (i + 1), p1, 'cut', s + 0.1))}
      {bar(0.3, BAR_Y + GAP * 3, p1, p2 > 0.5 ? 'fired' : 'wait', 0, p2 > 0.5 ? 1 : 1)}
      <div style={{position: 'absolute', left: xs(0.12), top: BAR_Y + 4, fontFamily: FONT, fontSize: 30, fontWeight: 700, color: GREY, opacity: p1}}>cancelled by the next key</div>
      <div style={{position: 'absolute', left: xs(0) + 20, top: BAR_Y + 8, fontFamily: FONT, fontSize: 28, fontWeight: 700, color: AMBER, opacity: p0 * (1 - p1)}}>300 ms</div>
      {/* b2: the last timer fires once */}
      <div style={{position: 'absolute', left: xs(0.6) + 20, top: BAR_Y + GAP * 3 - 10, opacity: p2, padding: '10px 22px', borderRadius: 12, border: `3px solid ${GREEN}`, background: 'rgba(52,211,153,0.16)',
        fontFamily: MONO, fontSize: 34, color: '#FFFFFF'}}>search = 'plan'</div>
      {/* b3: slow typing: every timer fires */}
      <div style={{position: 'absolute', left: 60, top: SLOW_KEY + 10, fontFamily: FONT, fontSize: 36, fontWeight: 700, color: INK, opacity: p3}}>slow</div>
      {SLOW.map((s, i) => keyCap(s, SLOW_KEY, word[i], p3))}
      {SLOW.map((s) => bar(s, SLOW_BAR, p3, 'fired'))}
      {SLOW.map((s, i) => (
        <div key={`w${s}`} style={{position: 'absolute', left: xs(s + 0.3) - 40, width: 140, top: SLOW_BAR + BAR_H + 14, textAlign: 'center', fontFamily: MONO, fontSize: 30, color: GREEN, opacity: p3}}>'{word.slice(0, i + 1)}'</div>
      ))}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <Arrow x1={X0 - 10} y1={AXIS_Y} x2={xs(2.25)} y2={AXIS_Y} o={p0} />
        {[0, 0.5, 1, 1.5, 2].map((s) => <path key={s} d={`M ${xs(s)} ${AXIS_Y - 12} L ${xs(s)} ${AXIS_Y + 12}`} stroke={GREY} strokeWidth={4} opacity={p0} />)}
      </svg>
      {[0, 0.5, 1, 1.5, 2].map((s) => (
        <div key={s} style={{position: 'absolute', left: xs(s) - 60, width: 120, top: AXIS_Y + 22, textAlign: 'center', fontFamily: MONO, fontSize: 30, color: GREY, opacity: p0}}>{s} s</div>
      ))}
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// C9D · TEARING
// =====================================================================================================================
export const TearingDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p3 = fade(f, t3, 12);
  const torn = p1 > 0.5 && p2 < 0.5;
  const fixed = p2 > 0.5;
  const RY = 230; // the render bar
  const seg = (x: number, w: number, text: string, o: number, color = BLUE) => (
    <div style={{position: 'absolute', left: x, top: RY, width: w, height: 96, borderRadius: 14, background: `${color}26`, border: `4px solid ${color}`, boxSizing: 'border-box', opacity: o,
      display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontSize: 36, color: '#FFFFFF'}}>{text}</div>
  );
  const card = (x: number, title: string, value: string, note: string, color: string, o: number) => (
    <div style={{position: 'absolute', left: x, top: 470, width: 480, height: 170, borderRadius: 16, background: CARD, border: `4px solid ${color}`, boxSizing: 'border-box', opacity: o,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6}}>
      <div style={{fontFamily: MONO, fontSize: 36, color: '#FFFFFF'}}>{title}</div>
      <div style={{fontFamily: FONT, fontSize: 40, fontWeight: 800, color: '#FFFFFF'}}>{value}</div>
      <div style={{fontFamily: FONT, fontSize: 30, fontWeight: 700, color}}>{note}</div>
    </div>
  );
  const storeOnline = p1 < 0.5;
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="One render, paused in the middle" o={p0} />
      {seg(240, 520, 'render Board', p0)}
      <div style={{position: 'absolute', left: 780, width: 360, top: RY + 26, textAlign: 'center', fontFamily: FONT, fontSize: 34, fontWeight: 700, color: GREY, opacity: p0}}>… pause …</div>
      {seg(1160, 520, 'render Panel', p0)}
      {/* the outside store, between the two halves */}
      <div style={{position: 'absolute', left: 760, top: RY + 130, width: 400, height: 110, borderRadius: 16, background: CARD, boxSizing: 'border-box', opacity: p0,
        border: `4px solid ${storeOnline ? 'rgba(255,255,255,0.4)' : RED}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
        <div style={{fontFamily: FONT, fontSize: 28, fontWeight: 700, color: K.dim}}>outside store</div>
        <div style={{fontFamily: MONO, fontSize: 34, color: '#FFFFFF'}}>onLine: {storeOnline ? 'true' : 'false'}</div>
      </div>
      {/* b1: the two halves read different values · b2: React renders again, both read the new snapshot */}
      {card(260, 'Board', fixed ? 'offline' : 'online', fixed ? 'same value' : 'old value', fixed ? GREEN : GREY, p1)}
      {card(1180, 'Panel', 'offline', fixed ? 'same value' : 'new value', fixed ? GREEN : RED, p1)}
      <Pill o={torn ? p1 : 0} top={700} color={RED} text="two answers on one screen: tearing" />
      <Pill o={p2} top={700} color={GREEN} text="snapshot changed → render again" />
      <div style={{position: 'absolute', left: 0, right: 0, top: 820, textAlign: 'center', fontFamily: FONT, fontSize: 32, color: K.dim, opacity: p2}}>
        <span style={{fontFamily: MONO, color: '#FFFFFF'}}>useSyncExternalStore</span> checks the snapshot
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 920, textAlign: 'center', fontFamily: FONT, fontSize: 32, color: K.dim, opacity: p3}}>
        shown for real in <span style={{color: '#FFFFFF', fontWeight: 700}}>episode 41</span>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// D12D · FRAGMENT-GROUP
// =====================================================================================================================
export const FragmentDiagram: React.FC<DProps> = ({f, beats, opacity}) => {
  const [t0, t1, t2, t3] = beats;
  const p0 = fade(f, t0, 12);
  const p1 = fade(f, t1, 12);
  const p2 = fade(f, t2, 12);
  const p3 = fade(f, t3, 12);
  const UL = {x: 180, y: 170, w: 760, h: 780};
  const CX = UL.x + 70, CW = UL.w - 140, CH = 110;
  const cardY = (i: number) => UL.y + 170 + i * 150;
  const OBS = {x: 1300, y: 420, w: 480, h: 130};
  const slide = fade(f, t3 + 4, 18);
  const cards = ['Write the plan', 'Build the demo', 'Record the video'];
  return (
    <AbsoluteFill style={{background: K.desk, opacity, fontVariantLigatures: 'none'}}>
      <Caption text="A Fragment ref: one handle on a group" o={p0} top={40} />
      <div style={{position: 'absolute', left: UL.x, top: UL.y, width: UL.w, height: UL.h, borderRadius: 18, background: CARD, border: '4px solid rgba(255,255,255,0.28)', boxSizing: 'border-box', opacity: p0}}>
        <div style={{position: 'absolute', left: 30, top: 24, fontFamily: MONO, fontSize: 36, color: INK}}>{'<ul>'}</div>
      </div>
      {/* the Fragment: only an outline, it adds no element */}
      <div style={{position: 'absolute', left: CX - 30, top: cardY(0) - 30, width: CW + 60, height: 3 * 150 + 40 + (CH + 20) * slide, borderRadius: 16, border: `4px dashed ${BLUE}`, boxSizing: 'border-box', opacity: p0}} />
      <div style={{position: 'absolute', left: CX - 26, top: cardY(0) - 76, fontFamily: MONO, fontSize: 30, color: BLUE, opacity: p0}}>{'<Fragment>'} · adds no element</div>
      {cards.map((t, i) => (
        <div key={t} style={{position: 'absolute', left: CX, top: cardY(i), width: CW, height: CH, borderRadius: 12, background: '#2A3246', border: `4px solid ${p2 > 0.5 ? BLUE : 'rgba(255,255,255,0.4)'}`,
          boxSizing: 'border-box', display: 'flex', alignItems: 'center', paddingLeft: 26, fontFamily: FONT, fontSize: 34, fontWeight: 700, color: '#FFFFFF', opacity: p0}}>
          {'<li>'}&nbsp;{t}
        </div>
      ))}
      {/* b3: a card added later */}
      <div style={{position: 'absolute', left: CX, top: cardY(3), width: CW, height: CH, borderRadius: 12, background: '#2A3246', border: `4px solid ${GREEN}`, boxSizing: 'border-box',
        display: 'flex', alignItems: 'center', paddingLeft: 26, fontFamily: FONT, fontSize: 34, fontWeight: 700, color: '#FFFFFF', opacity: p3 * slide, transform: `translateY(${(1 - slide) * 40}px)`}}>
        {'<li>'}&nbsp;Plan the launch
      </div>
      {/* b1: the ref is a handle on the group */}
      <div style={{position: 'absolute', left: 1180, top: 210, opacity: p1, padding: '12px 26px', borderRadius: 12, border: `3px solid ${BLUE}`, background: 'rgba(79,140,255,0.14)',
        fontFamily: MONO, fontSize: 34, color: '#FFFFFF'}}>watchCards(group)</div>
      {/* b2: one observer for every card */}
      <div style={{position: 'absolute', left: OBS.x, top: OBS.y, width: OBS.w, height: OBS.h, borderRadius: 16, background: CARD, border: `4px solid ${BLUE}`, boxSizing: 'border-box', opacity: p2,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
        <div style={{fontFamily: MONO, fontSize: 32, color: '#FFFFFF'}}>IntersectionObserver</div>
        <div style={{fontFamily: FONT, fontSize: 28, fontWeight: 700, color: K.dim}}>one, for the whole group</div>
      </div>
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        <Arrow x1={1176} y1={240} x2={CX + CW + 40} y2={cardY(0) - 10} o={p1} color={BLUE} />
        {cards.map((_, i) => <Arrow key={i} x1={OBS.x - 6} y1={OBS.y + 40 + i * 25} x2={CX + CW + 8} y2={cardY(i) + CH / 2} o={p2} color={BLUE} />)}
        <Arrow x1={OBS.x - 6} y1={OBS.y + OBS.h - 10} x2={CX + CW + 8} y2={cardY(3) + CH / 2} o={p3 * slide} color={GREEN} />
      </svg>
      <div style={{position: 'absolute', left: CX + CW + 40, width: 260, top: cardY(3) + CH - 10, textAlign: 'left', fontFamily: FONT, fontSize: 32, fontWeight: 700, color: GREEN, opacity: p3 * slide}}>watched too</div>
    </AbsoluteFill>
  );
};
