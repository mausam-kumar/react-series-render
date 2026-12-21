/** Building blocks for V02 ("Why is my state not updating?").
 *  Generic pieces (text, panels, console, check-in…) come from edu/lesson.tsx, shared with V01. This file adds the V02 app
 *  (likes + super like, the Add row, checkboxes, Undo, Delete, Sort, the scrolling list) and a few V02 labels. */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {C, CL, MONO, glass, Icon} from '../../theme';
import {codeKit, fitCodeSize, useOn, Btn, useFlash, flashStyle, fade, Pill as BasePill, Txt as BaseTxt} from '../../edu/lesson';
import {CodePanel} from '../../edu/kit';
import type {FlashSet, LogLine} from '../../edu/lesson';
import {CODE} from './code';

export * from '../../edu/lesson';
/** V02 rule: no font ligatures on screen. These shadow the shared Txt / Pill (V01 keeps the shared ones unchanged). */
const NOLIG: React.CSSProperties = {fontVariantLigatures: 'none', fontFeatureSettings: '"liga" 0, "calt" 0'};
export const Txt: typeof BaseTxt = (p) => <BaseTxt {...p} noLig />;
export const Pill: typeof BasePill = (p) => <BasePill {...p} noLig />;
export const {Code, lineOf, fnRange} = codeKit(CODE, {fit: true});
/** Plain code text (screen-only snippets named in the script), auto-fitted so no line is clipped. Shadows the shared Snip. */
export const Snip: React.FC<{code: string; x: number; y: number; w: number; at: number; title?: string; size?: number; accent?: string; focus?: {lines: number[]; at: number}[]}> = ({
  code, x, y, w, at, title = 'example.tsx', size = 30, accent, focus,
}) => <CodePanel file={title} code={code} x={x} y={y} w={w} at={at} size={fitCodeSize(code, w, size)} accent={accent} focus={focus} />;

/* ------------------------------------------------------------------ step files used on screen */
export const SF = {
  b00: 's00-cold-open/src/Board.tsx', b01: 's01-starter/src/Board.tsx', b02: 's02-log-after-set/src/Board.tsx', b03: 's03-async-like/src/Board.tsx',
  b04: 's04-plus-three/src/Board.tsx', b05: 's05-updater/src/Board.tsx', b06: 's06-tasks-state/src/Board.tsx', b07: 's07-add-spread/src/Board.tsx',
  b08: 's08-toggle-mutate/src/Board.tsx', b09: 's09-toggle-map/src/Board.tsx', b10a: 's10a-impure-updater/src/Board.tsx', b10b: 's10b-pure-updater/src/Board.tsx',
  b11: 's11-sort/src/Board.tsx', b12: 's12-scroll-lag/src/Board.tsx', b13: 's13-flushsync/src/Board.tsx',
  api: 's01-starter/src/api.ts', tasks: 's06-tasks-state/src/tasks.ts', tsconfig: 's11-sort/tsconfig.json',
  noawait: 'variants/s03-noawait/src/Board.tsx', timer: 'variants/s03-timer/src/Board.tsx', mixed6: 'variants/s05-mixed6/src/Board.tsx',
  mixed42: 'variants/s05-mixed42/src/Board.tsx', sortMut: 'variants/s11-sort-mutate/src/Board.tsx', votes: 'companion/Votes.tsx',
} as const;
/** Line range of a function inside Board (nested, two-space indent): from `function name` to its closing `  }`. */
export const innerFn = (file: string, name: string): [number, number] => {
  const ls = CODE[file].split('\n');
  const a = ls.findIndex((l) => l.includes(`function ${name}(`));
  if (a < 0) throw new Error(`function ${name} not in ${file}`);
  let z = a;
  while (z < ls.length && ls[z] !== '  }') z++;
  return [a + 1, z + 1];
};
/** All 1-based lines containing a substring. */
export const linesOf = (file: string, needle: string): number[] =>
  CODE[file].split('\n').map((l, i) => (l.includes(needle) ? i + 1 : 0)).filter(Boolean);

/* ------------------------------------------------------------------ small labels */
/** "NEW TERM" tag for [TERM x] / "NAME" for [NAME x] (the name of a thing, not a concept to learn now). */
export const Term: React.FC<{at: number; term: string; x?: number; y?: number; name?: boolean; out?: number}> = ({at, term, x = 120, y = 60, name, out}) => {
  const f = useCurrentFrame();
  const p = useOn(at);
  const o = out !== undefined ? 1 - fade(f, out) : 1;
  return <div style={{position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'center', gap: 14, opacity: p * o, transform: `translateY(${(1 - p) * 10}px)`}}>
    <span style={{fontSize: 24, letterSpacing: 4, fontWeight: 800, color: C.cyan, display: 'flex', alignItems: 'center', gap: 8}}>
      <Icon name="bolt" size={24} color={C.cyan} /> {name ? 'NAME' : 'NEW TERM'}</span>
    <span style={{fontSize: 42, fontWeight: 780, padding: '2px 18px', borderRadius: 12, background: `${C.cyan}18`, border: `1px solid ${C.cyan}66`}}>{term}</span>
  </div>;
};
/** Accuracy label (STANDARDS §9): measured / dev / prod / version / illustration. */
export const Label: React.FC<{at: number; x: number; y: number; children: React.ReactNode; out?: number; color?: string}> = ({at, x, y, children, out, color = C.dim}) => {
  const f = useCurrentFrame();
  const p = useOn(at);
  const o = out !== undefined ? 1 - fade(f, out) : 1;
  return <div style={{position: 'absolute', left: x, top: y, padding: '6px 16px', borderRadius: 10, fontSize: 28, fontWeight: 650, color, whiteSpace: 'nowrap',
    border: `1px dashed ${color}`, opacity: p * o, ...NOLIG}}>{children}</div>;
};
/** "Going deeper" screen tag (never spoken). SVG bolt instead of an emoji. */
export const Deeper2: React.FC<{at?: number; x?: number; y?: number}> = ({at = 2, x = 120, y = 40}) => (
  <Pill at={at} x={x} y={y} accent={'#9CA3AF'} size={26}><span style={{display: 'inline-flex', alignItems: 'center', gap: 10}}><Icon name="bolt" size={24} color="#C9CFDC" /> GOING DEEPER</span></Pill>
);
/** Card with a heading and lines that appear one by one. */
export const ListCard: React.FC<{at: number; x: number; y: number; w: number; title?: string; accent?: string; lines: {t: React.ReactNode; at: number; color?: string}[];
  size?: number; out?: number; h?: number}> = ({at, x, y, w, title, accent = C.react, lines, size = 36, out, h}) => {
  const f = useCurrentFrame();
  const p = useOn(at);
  const o = out !== undefined ? 1 - fade(f, out) : 1;
  return <div style={{position: 'absolute', left: x, top: y, width: w, height: h, boxSizing: 'border-box', padding: '28px 34px', borderRadius: 22, ...glass(`${accent}55`),
    opacity: p * o, transform: `translateY(${(1 - p) * 18}px)`}}>
    {title && <div style={{fontSize: 26, letterSpacing: 4, fontWeight: 750, color: accent, marginBottom: 6}}>{title}</div>}
    {lines.map((l, i) => <div key={i} style={{marginTop: 14, fontSize: size, fontWeight: 650, lineHeight: 1.3, color: l.color ?? C.text,
      opacity: fade(f, l.at, 12), transform: `translateX(${(1 - fade(f, l.at, 12)) * -14}px)`}}>{l.t}</div>)}
  </div>;
};
/** A short mono line of illustration code (not from a step; labelled where needed). */
export const M: React.FC<{children: React.ReactNode; color?: string}> = ({children, color}) => <span style={{fontFamily: MONO, color, ...NOLIG}}>{children}</span>;
/** Thumbs-up drawn in SVG (emoji differ on the Linux render machine). */
export const Thumb: React.FC<{size?: number}> = ({size = 30}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{verticalAlign: '-0.12em'}}>
    <path d="M7 10v12" fill="none" stroke="#B7791F" strokeWidth={1.8} />
    <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"
      fill="#FBBF24" stroke="#B7791F" strokeWidth={1.6} strokeLinejoin="round" />
  </svg>
);
/** Mouse pointer (SVG). */
export const Pointer: React.FC<{size?: number}> = ({size = 40}) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><path d="M4 2 4 19l4.5-4.2 3 6.6 3-1.4-3-6.5H18z" fill="#0f172a" stroke="#fff" strokeWidth={1.4} strokeLinejoin="round" /></svg>
);

/* ------------------------------------------------------------------ the V02 app (index.css styles, drawn live) */
export type TaskV = {t: string; done?: boolean};
export type BoardV = {
  likes: number;
  plus3?: boolean; // s04+: the 👍 +3 button
  toolbar?: {text: string; undo?: boolean; sort?: boolean}; // s06+: input + Add task (+ Undo s08+, + Sort s11+)
  tasks: TaskV[];
  checks?: boolean; // s08+: a checkbox on each task
  del?: boolean; // s09+: Delete on each task
  scroll?: number; // s12+: list inside the 240 px scroll box, scrolled so the first `scroll` items end at the bottom
};
export type ClickKey = 'like' | 'plus3' | 'add' | 'undo' | 'sort' | 'box0' | 'del1';
export type Clicks = Partial<Record<ClickKey, number[]>>;
export const TASKS3: TaskV[] = [{t: 'Write the plan'}, {t: 'Build the demo'}, {t: 'Record the video', done: true}];
/** Elements that flash on a full commit of Board with n tasks. */
export const allEls = (n = 3) => ['main', 'header', 'ul', ...Array.from({length: n}, (_, i) => `li${i}`)];

/** 0 = pointer on the button, 1 = moved off it (down and to the right). It leaves ~6 frames after a click and is back for the next one. */
const useAway = (ts: number[] = []) => {
  const f = useCurrentFrame();
  const prev = ts.filter((t) => t <= f).slice(-1)[0], next = ts.find((t) => t > f);
  let a = prev !== undefined ? interpolate(f, [prev + 6, prev + 18], [0, 1], CL) : 0;
  if (next !== undefined) a = Math.min(a, interpolate(f, [next - 14, next - 2], [1, 0], CL));
  return a;
};
const AppBtn: React.FC<{id?: ClickKey; clicks: Clicks; cursor?: ClickKey; s: number; small?: boolean; hide?: number; children: React.ReactNode}> = ({id, clicks, cursor, s, small, hide = 0, children}) => {
  const away = useAway(id ? clicks[id] : undefined);
  return <span style={{position: 'relative', display: 'inline-block', flexShrink: 0, ...(small ? {transform: 'scale(0.8)', transformOrigin: 'right center'} : {})}}>
    <Btn click={id ? clicks[id] : undefined} s={s}>{children}</Btn>
    {id !== undefined && cursor === id && <span style={{position: 'absolute', left: `${62 + 34 * away}%`, top: `${58 + 52 * away}%`, zIndex: 5, opacity: 1 - away * hide}}><Pointer size={34 * s} /></span>}
  </span>;
};
/** `hide`: 0–1, how far a zoom is in. A pointer that has moved off its button fades by that much, so it never shows clipped at a zoomed window's edge (G7 r2 N-2). */
const AppBody: React.FC<{v: BoardV; flashes: FlashSet; clicks: Clicks; cursor?: ClickKey; s: number; hide?: number}> = ({v, flashes, clicks, cursor, s, hide = 0}) => {
  const fm = useFlash(flashes, 'main'), fh = useFlash(flashes, 'header'), fu = useFlash(flashes, 'ul');
  // one call per list item slot, written out so the hook order never depends on data
  const fl = [useFlash(flashes, 'li0'), useFlash(flashes, 'li1'), useFlash(flashes, 'li2'), useFlash(flashes, 'li3'), useFlash(flashes, 'li4'), useFlash(flashes, 'li5'), useFlash(flashes, 'li6')];
  const liH = 64 * s, gap = 12 * s;
  const boxH = 240 * s;
  const scrollTop = v.scroll !== undefined ? Math.max(0, Math.min(v.scroll, v.tasks.length) * (liH + gap) - gap + 16 * s - boxH) : 0;
  const list = (
    <div style={{display: 'grid', gap, padding: 8 * s, marginTop: v.scroll !== undefined ? 0 : 20 * s, borderRadius: 12 * s, ...flashStyle(fu),
      transform: `translateY(${-scrollTop}px)`}}>
      {v.tasks.map((t, i) => <div key={i} style={{height: liH, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 14 * s, fontSize: 22 * s,
        padding: `0 ${20 * s}px`, border: `${s}px solid #e2e8f0`, borderRadius: 12 * s, background: '#f8fafc', color: '#0f172a', ...flashStyle(fl[i] ?? 0)}}>
        {v.checks && <span style={{width: 24 * s, height: 24 * s, borderRadius: 5 * s, flexShrink: 0, boxSizing: 'border-box', border: `${2 * s}px solid ${t.done ? '#2563eb' : '#64748b'}`,
          background: t.done ? '#2563eb' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative'}}>
          {t.done && <Icon name="check" size={20 * s} color="#fff" stroke={3} />}
          {i === 0 && cursor === 'box0' && <span style={{position: 'absolute', left: '50%', top: '50%'}}><Pointer size={34 * s} /></span>}
        </span>}
        <span style={{flex: 1, whiteSpace: 'nowrap'}}>{t.t}</span>
        {v.del && <AppBtn id={i === 1 ? 'del1' : undefined} clicks={clicks} cursor={cursor} hide={hide} s={s * 0.75}>Delete</AppBtn>}
      </div>)}
    </div>
  );
  return (
    <div style={{background: '#fff', borderRadius: 16 * s, padding: `${28 * s}px ${32 * s}px`, boxShadow: '0 1px 3px #0f172a1a', ...flashStyle(fm)}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 12 * s, padding: 8 * s, borderRadius: 12 * s, ...flashStyle(fh)}}>
        <span style={{fontSize: 36 * s, fontWeight: 800, color: '#0f172a', marginRight: 'auto'}}>Tasklane</span>
        <AppBtn id="like" clicks={clicks} cursor={cursor} hide={hide} s={s}><Thumb size={22 * s} /> {v.likes}</AppBtn>
        {v.plus3 && <AppBtn id="plus3" clicks={clicks} cursor={cursor} hide={hide} s={s}><Thumb size={22 * s} /> +3</AppBtn>}
      </div>
      {v.toolbar && <div style={{display: 'flex', gap: 12 * s, marginTop: 20 * s, padding: 8 * s}}>
        <div style={{flex: 1, minWidth: 0, fontSize: 22 * s, padding: `${10 * s}px ${14 * s}px`, border: `${s}px solid #cbd5e1`, borderRadius: 12 * s, color: '#0f172a',
          whiteSpace: 'nowrap', overflow: 'hidden', height: 28 * s, lineHeight: `${28 * s}px`, boxSizing: 'content-box'}}>{v.toolbar.text}</div>
        <AppBtn id="add" clicks={clicks} cursor={cursor} hide={hide} s={s}>Add task</AppBtn>
        {v.toolbar.undo && <AppBtn id="undo" clicks={clicks} cursor={cursor} hide={hide} s={s}>Undo</AppBtn>}
        {v.toolbar.sort && <AppBtn id="sort" clicks={clicks} cursor={cursor} hide={hide} s={s}>Sort A–Z</AppBtn>}
      </div>}
      {v.scroll !== undefined
        ? <div style={{height: boxH, overflow: 'hidden', marginTop: 20 * s, padding: `0 ${8 * s}px`, border: `${s}px solid #e2e8f0`, borderRadius: 16 * s}}>{list}</div>
        : list}
    </div>
  );
};

/** A zoom on part of the app: from `at` (18 frames in) until `out` (18 frames back). Either ox / oy = the fixed point, in app-content pixels,
 *  or x0 / y0 = the app point at the window's top-left corner once zoomed in (see appFrame in appgeo.ts). A later zoom moves on from the current view. */
export type AppZoom = {at: number; scale: number; ox?: number; oy?: number; x0?: number; y0?: number; out?: number};
/** Where things sit in the app content (approximate, from the AppBody layout), for zoom origins. innerW = min(w - 60, 980). */
export const appPt = (w: number, s: number, v: BoardV, what: 'like' | 'plus3' | 'input' | 'sort' | 'list') => {
  const iw = Math.min(w - 60, 980);
  const listTop = (v.toolbar ? 194 : 108) * s;
  switch (what) {
    case 'like': return {ox: iw - (v.plus3 ? 180 : 79) * s, oy: 62 * s};
    case 'plus3': return {ox: iw - 85 * s, oy: 62 * s};
    case 'input': return {ox: 40 * s, oy: 141 * s};
    case 'sort': return {ox: iw - 90 * s, oy: 141 * s};
    case 'list': return {ox: 0, oy: listTop};
  }
};
/** Browser window with the live V02 app. Change `v` over time with stepVal in the scene. `s` = app scale (fit to the window). */
export const App2: React.FC<{at: number; x?: number; y?: number; w?: number; h?: number; v: BoardV; flashes?: FlashSet; clicks?: Clicks; cursor?: ClickKey;
  badge?: {last: number | null; total?: number}; badgeHi?: number; out?: number; s?: number; zoom?: AppZoom | AppZoom[]}> = ({
  at, x = 120, y = 150, w = 1000, h = 760, v, flashes = [], clicks = {}, cursor, badge, badgeHi, out, s = 1.25, zoom,
}) => {
  const f = useCurrentFrame();
  const p = useOn(at, 24);
  const o = out !== undefined ? 1 - fade(f, out) : 1;
  // badge highlight: an amber ring (pink is for commits only), held ~2 s, then it fades
  const bh = badgeHi !== undefined ? interpolate(f, [badgeHi, badgeHi + 10, badgeHi + 60, badgeHi + 75], [0, 1, 1, 0], CL) : 0;
  // zoom as translate + scale from the column's top-left (same picture as a scale about ox / oy); each zoom eases from the current view
  const iw = Math.min(w - 60, 980), L = 30 + (w - 60 - iw) / 2;
  const zs = zoom === undefined ? [] : Array.isArray(zoom) ? zoom : [zoom];
  let cz = 1, cdx = 0, cdy = 0, amt = 0;
  for (const q of zs) {
    if (f < q.at) continue;
    const dx = q.x0 !== undefined ? -q.scale * q.x0 - L : (q.ox ?? 0) * (1 - q.scale);
    const dy = q.y0 !== undefined ? -q.scale * q.y0 - 30 : (q.oy ?? 0) * (1 - q.scale);
    const pi = interpolate(f, [q.at, q.at + 18], [0, 1], CL);
    cz += (q.scale - cz) * pi; cdx += (dx - cdx) * pi; cdy += (dy - cdy) * pi; amt += (1 - amt) * pi;
    if (q.out !== undefined && f >= q.out) {
      const po = interpolate(f, [q.out, q.out + 18], [0, 1], CL);
      cz += (1 - cz) * po; cdx -= cdx * po; cdy -= cdy * po; amt -= amt * po;
    }
  }
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 18, overflow: 'hidden', ...glass('#4F8CFF44'),
      opacity: p * o, transform: `translateY(${(1 - p) * 24}px) scale(${0.96 + 0.04 * p})`, boxShadow: '0 40px 90px -30px #000'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '12px 18px', background: 'rgba(20,23,32,0.95)'}}>
        <div style={{display: 'flex', gap: 8}}>{['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <div key={c} style={{width: 12, height: 12, borderRadius: 6, background: c, opacity: 0.8}} />)}</div>
        <div style={{flex: 1, marginLeft: 12, padding: '6px 16px', borderRadius: 8, background: 'rgba(255,255,255,0.06)', fontFamily: MONO, fontSize: 26, color: '#C9CFDC'}}>localhost:5173</div>
      </div>
      <div style={{position: 'relative', height: h - 50, background: '#f1f5f9', fontFamily: 'Inter, system-ui', padding: '30px 30px', boxSizing: 'border-box', overflow: 'hidden'}}>
        <div style={{width: iw, margin: '0 auto', transform: zs.length ? `translate(${cdx}px, ${cdy}px) scale(${cz})` : undefined, transformOrigin: '0 0'}}>
          <AppBody v={v} flashes={flashes} clicks={clicks} cursor={cursor} s={s} hide={amt} />
        </div>
        {badge && <div style={{position: 'absolute', right: 24, bottom: 24, padding: '12px 18px', borderRadius: 12, background: '#0f172a', color: '#fff',
          font: `600 ${w >= 900 ? 30 : 26}px system-ui, sans-serif`, boxShadow: bh ? `0 0 0 ${6 * bh}px ${C.amber}cc` : undefined, transform: `scale(${1 + 0.08 * bh})`, transformOrigin: 'right bottom'}}>
          DOM changes — last click: {badge.last ?? '–'}{badge.total !== undefined ? ` · total: ${badge.total}` : ''}</div>}
      </div>
    </div>
  );
};

/** "Board rendered" logs: ×2 in dev with Strict Mode on (the second dimmed, as Chrome shows it). */
export const boardRendered = (at: number, strict = true): LogLine[] =>
  strict ? [{t: 'Board rendered', at}, {t: 'Board rendered', at: at + 1, dim: true}] : [{t: 'Board rendered', at}];

/** A small "tag" chip in a colour, for screen notes like "tag: 1 commit". */
export const Tag: React.FC<{at: number; x: number; y: number; children: React.ReactNode; color?: string; out?: number; size?: number}> = ({at, x, y, children, color = C.react, out, size = 30}) => (
  <Pill at={at} x={x} y={y} accent={color} size={size} out={out}>{children}</Pill>
);
/** Solid marker drawn on top of the (white) app, so it stays readable there. */
export const AppMark: React.FC<{at: number; x: number; y: number; children: React.ReactNode; color?: string; out?: number}> = ({at, x, y, children, color = C.red, out}) => {
  const f = useCurrentFrame();
  const p = useOn(at);
  const o = out !== undefined ? 1 - fade(f, out) : 1;
  return <div style={{position: 'absolute', left: x, top: y, padding: '8px 20px', borderRadius: 12, background: color, color: '#fff', fontSize: 30, fontWeight: 800,
    whiteSpace: 'nowrap', boxShadow: '0 10px 30px -10px #000', opacity: p * o, transform: `translateY(${(1 - p) * 10}px)`, ...NOLIG}}>{children}</div>;
};
export {C, MONO, Icon};
