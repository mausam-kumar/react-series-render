/** Shared building blocks for V01 ("Why did my component render?").
 *  Every scene is beat-driven: useBeats() gives the start frame of each narration sentence (from timing.json `sents`),
 *  and visuals appear or change on those frames, so the picture moves with the voice. */
import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {C, CL, FONT, MONO, glass, Icon} from '../../theme';
import {codeKit, useOn, Btn, useFlash, flashStyle, fade, Station, Arrow, S} from '../../edu/lesson';
import type {FlashSet, LogLine} from '../../edu/lesson';
import {CODE} from './code';

// Generic lesson pieces (text, panels, console, stations…) live in edu/lesson.tsx and are shared with later videos.
export * from '../../edu/lesson';

/* ------------------------------------------------------------------ code (real files from this lesson's steps) */
export const {Code, lineOf, fnRange} = codeKit(CODE);

const card: React.CSSProperties = {background: '#fff', borderRadius: 16 * S, padding: `${28 * S}px ${32 * S}px`, boxShadow: '0 1px 3px #0f172a1a'};
const liStyle: React.CSSProperties = {fontSize: 22 * S, padding: `${16 * S}px ${20 * S}px`, border: `${S}px solid #e2e8f0`, borderRadius: 12 * S, background: '#f8fafc', color: '#0f172a'};

export type AppView =
  | {kind: 'board'; likes: number; tasks?: string[]}
  | {kind: 'same'; count: number}
  | {kind: 'children'; likes: number}
  | {kind: 'guests'; likes: number; guests: number[]};

const AppBody: React.FC<{view: AppView; flashes: FlashSet; click: number[]}> = ({view, flashes, click}) => {
  const fm = useFlash(flashes, 'main'), fh = useFlash(flashes, 'header'), fu = useFlash(flashes, 'ul');
  const fl = [useFlash(flashes, 'li0'), useFlash(flashes, 'li1'), useFlash(flashes, 'li2')];
  const fd = useFlash(flashes, 'div'), fp = useFlash(flashes, 'p');
  const tasks = (view.kind === 'board' && view.tasks) || ['Write the plan', 'Build the demo', 'Record the video'];
  const list = (items: string[]) => (
    <div style={{display: 'grid', gap: 12 * S, padding: 8 * S, marginTop: 20 * S, borderRadius: 12 * S, ...flashStyle(fu)}}>
      {items.map((t, i) => <div key={i} style={{...liStyle, ...flashStyle(fl[i] ?? 0)}}>{t}</div>)}
    </div>
  );
  if (view.kind === 'board') return (
    <div style={{...card, ...flashStyle(fm)}}>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 8 * S, borderRadius: 12 * S, ...flashStyle(fh)}}>
        <span style={{fontSize: 36 * S, fontWeight: 800, color: '#0f172a'}}>Tasklane</span>
        <Btn click={click}>👍 {view.likes}</Btn>
      </div>
      {list(tasks)}
    </div>
  );
  if (view.kind === 'children') return (
    <div style={card}>
      <Btn click={click}>👍 {view.likes}</Btn>
      {list(tasks)}
    </div>
  );
  if (view.kind === 'guests') return (
    <div style={card}>
      <Btn click={click}>👍 {view.likes}</Btn>
      {list(view.guests.map((n) => `Guest #${n}`))}
    </div>
  );
  return (
    <div style={{...card, ...flashStyle(fd)}}>
      <Btn click={click.filter((_, i) => i % 2 === 0)}>Set count to 1</Btn>
      <span style={{display: 'inline-block', width: 12 * S}} />
      <Btn click={click.filter((_, i) => i % 2 === 1)}>Set count to 0</Btn>
      <div style={{fontSize: 22 * S, marginTop: 20 * S, color: '#0f172a', display: 'inline-block', padding: '2px 6px', ...flashStyle(fp)}}>Count: {view.count}</div>
    </div>
  );
};

/** Browser window showing the live app. `view` may change over time via stepVal in the caller. */
export const AppWindow: React.FC<{at: number; x?: number; y?: number; w?: number; h?: number; view: AppView; flashes?: FlashSet; click?: number[];
  badge?: {last: number | null; total: number}; badgeHi?: number; url?: string; out?: number}> = ({
  at, x = 120, y = 150, w = 1000, h = 760, view, flashes = [], click = [], badge, badgeHi, url = 'localhost:5173', out,
}) => {
  const f = useCurrentFrame();
  const p = useOn(at, 24);
  const o = out !== undefined ? 1 - fade(f, out) : 1;
  const bh = badgeHi !== undefined ? interpolate(f, [badgeHi, badgeHi + 10], [0, 1], CL) : 0;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 18, overflow: 'hidden', ...glass('#4F8CFF44'),
      opacity: p * o, transform: `translateY(${(1 - p) * 24}px) scale(${0.96 + 0.04 * p})`, boxShadow: '0 40px 90px -30px #000'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '12px 18px', background: 'rgba(20,23,32,0.95)'}}>
        <div style={{display: 'flex', gap: 8}}>{['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <div key={c} style={{width: 12, height: 12, borderRadius: 6, background: c, opacity: 0.8}} />)}</div>
        <div style={{flex: 1, marginLeft: 12, padding: '6px 16px', borderRadius: 8, background: 'rgba(255,255,255,0.06)', fontFamily: MONO, fontSize: 26, color: '#C9CFDC'}}>{url}</div>
      </div>
      <div style={{position: 'relative', height: h - 50, background: '#f1f5f9', fontFamily: 'Inter, system-ui', padding: `${36}px ${Math.max(30, (w - 720 * 0.0 - 900) / 2)}px`}}>
        <div style={{width: Math.min(w - 80, 900), margin: '0 auto', transformOrigin: 'top center'}}><AppBody view={view} flashes={flashes} click={click} /></div>
        {badge && <div style={{position: 'absolute', right: 24, bottom: 24, padding: '12px 18px', borderRadius: 12, background: '#0f172a', color: '#fff',
          font: `600 ${w >= 900 ? 32 : 26}px system-ui, sans-serif`, boxShadow: bh ? `0 0 0 ${6 * bh}px ${C.commit}aa` : undefined, transform: `scale(${1 + 0.08 * bh})`, transformOrigin: 'right bottom'}}>
          DOM changes — last click: {badge.last ?? '–'} · total: {badge.total}</div>}
      </div>
    </div>
  );
};

/** Six "… rendered" logs for one Board click, starting at frame `at`. strict doubles them. */
export const boardLogs = (at: number, strict = false): LogLine[] => {
  const names = ['Board', 'Header', 'TaskList', 'TaskCard', 'TaskCard', 'TaskCard'];
  const out: LogLine[] = [];
  names.forEach((n, i) => {
    out.push({t: `${n} rendered`, at: at + i * 2});
    if (strict) out.push({t: `${n} rendered`, at: at + i * 2 + 1, dim: true});
  });
  return out;
};
export const ALL_ELS = ['main', 'header', 'ul', 'li0', 'li1', 'li2'];

/* ------------------------------------------------------------------ the component tree */
export type TreeNode = {id: string; label: string; x: number; y: number; parent?: string; at?: number};
export const TREE: TreeNode[] = [
  {id: 'board', label: 'Board', x: 760, y: 0},
  {id: 'header', label: 'Header', x: 380, y: 170, parent: 'board'},
  {id: 'list', label: 'TaskList', x: 1140, y: 170, parent: 'board'},
  {id: 'c0', label: 'TaskCard', x: 840, y: 340, parent: 'list'},
  {id: 'c1', label: 'TaskCard', x: 1140, y: 340, parent: 'list'},
  {id: 'c2', label: 'TaskCard', x: 1440, y: 340, parent: 'list'},
];
export const Tree: React.FC<{at: number; x?: number; y?: number; lit?: Record<string, number>; grey?: Record<string, number>; state?: {node: string; at: number}[];
  nodes?: TreeNode[]; scale?: number; out?: number}> = ({at, x = 0, y = 300, lit = {}, grey = {}, state = [], nodes = TREE, scale = 1, out}) => {
  const f = useCurrentFrame();
  const p = useOn(at);
  const o = out !== undefined ? 1 - fade(f, out) : 1;
  const W = 240, H = 84;
  const st = state.filter((s) => f >= s.at).slice(-1)[0];
  const pos = (id: string) => nodes.find((n) => n.id === id)!;
  const nodeOn = (n: TreeNode) => (n.at === undefined ? 1 : fade(f, n.at, 12)); // per-node reveal (grow with the beats)
  return (
    <div style={{position: 'absolute', left: x, top: y, width: 1920, height: 500, opacity: p * o, transform: `scale(${scale})`, transformOrigin: 'top left'}}>
      <svg width={1920} height={500} style={{position: 'absolute'}}>
        {nodes.filter((n) => n.parent).map((n) => {
          const a = pos(n.parent!);
          return <line key={n.id} x1={a.x + W / 2} y1={a.y + H} x2={n.x + W / 2} y2={n.y} stroke="rgba(255,255,255,0.25)" strokeWidth={3} opacity={nodeOn(n)} />;
        })}
      </svg>
      {nodes.map((n) => {
        const l = lit[n.id] !== undefined ? fade(f, lit[n.id]) : 0;
        const g = grey[n.id] !== undefined ? fade(f, grey[n.id]) : 0;
        const pulse = l && f - lit[n.id] < 18 ? 1 + 0.06 * Math.sin(((f - lit[n.id]) / 18) * Math.PI) : 1;
        const nw = Math.max(W, (n.label.length + 2) * 18 + 50); // long labels widen the node, centred on the same spot
        return <div key={n.id} style={{position: 'absolute', left: n.x + (W - nw) / 2, top: n.y, width: nw, height: H, borderRadius: 18, display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontFamily: MONO, fontSize: 30, fontWeight: 600, color: C.text, opacity: (1 - 0.65 * g) * nodeOn(n), transform: `scale(${pulse})`,
          background: l ? `rgba(245,158,11,${0.22 * l})` : 'rgba(255,255,255,0.05)', border: `2px solid ${l ? `rgba(245,158,11,${0.4 + 0.6 * l})` : 'rgba(255,255,255,0.18)'}`,
          boxShadow: l ? `0 0 40px -10px rgba(245,158,11,${l})` : undefined}}>{`<${n.label}>`}</div>;
      })}
      {st && (() => {
        const n = pos(st.node);
        return <div style={{position: 'absolute', left: n.x + W - 36, top: n.y - 26, padding: '6px 14px', borderRadius: 999, background: C.green, fontSize: 26,
          fontWeight: 750, color: '#05060A', opacity: f >= st.at ? fade(f, st.at) : 0}}>state</div>;
      })()}
    </div>
  );
};

/** Three steps row: Trigger → Render → Commit, with optional glow on one. */
export const ThreeSteps: React.FC<{at: number; y?: number; glow?: {i: number; at: number}[]; out?: number; small?: boolean}> = ({at, y = 360, glow = [], out, small}) => {
  const f = useCurrentFrame();
  const g = glow.filter((x) => f >= x.at).slice(-1)[0];
  const items: [string, string, string][] = [['🔔', 'Trigger', C.cyan], ['🧠', 'Render', C.amber], ['🖥️', 'Commit', C.commit]];
  const w = small ? 380 : 460, gap = small ? 140 : 140;
  const x0 = (1920 - (3 * w + 2 * gap)) / 2;
  return <>
    {items.map(([icon, label, accent], i) => (
      <Station key={label} at={at + i * 10} x={x0 + i * (w + gap)} y={y} w={w} icon={icon} label={label} accent={accent} lit={g && g.i === i ? g.at : undefined} out={out} />
    ))}
    {[0, 1].map((i) => <Arrow key={i} at={at + 10 + i * 10} x={x0 + w + 20 + i * (w + gap)} y={y + 120} w={gap - 40} out={out} />)}
  </>;
};

export {C, MONO, FONT, Icon};
