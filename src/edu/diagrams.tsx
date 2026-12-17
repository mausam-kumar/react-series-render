/** Reusable diagram types for the React series (production/DIAGRAMS.md).
 *  Every diagram grows beat by beat: each part has its own `at` frame, and nothing is shown before its part is introduced.
 *  Colours follow STANDARDS.md §4 and always come with a text label. */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {C, CL, FONT, MONO, glass} from '../theme';

const on = (f: number, at: number | undefined, d = 12) => (at === undefined ? 0 : interpolate(f, [at, at + d], [0, 1], CL));
const GREY = '#6B7280';

/* ---------------------------------------------------------------- draft and send (DG1 companion: the analogy) */
/** A chat: an incoming message (trigger), a draft box being typed (render), send (commit). `erase` deletes the draft unsent. */
export const ChatDraft: React.FC<{x: number; y: number; w?: number; h?: number; at: number; incoming?: number; typing?: number; send?: number; erase?: number;
  question?: string; reply?: string; labels?: boolean}> = ({x, y, w = 820, h = 640, at, incoming, typing, send, erase, question = 'Are we still on for Friday?',
  reply = "Yes! See you at 7.", labels = true}) => {
  const f = useCurrentFrame();
  const p = on(f, at), pi = on(f, incoming), pt = on(f, typing, 40), ps = on(f, send), pe = on(f, erase, 20);
  const typed = reply.slice(0, Math.round(reply.length * pt * (1 - pe)));
  const sent = ps > 0 && pe === 0;
  return <div style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 28, ...glass('#ffffff33'), opacity: p, fontFamily: FONT}}>
    <div style={{padding: '22px 30px', borderBottom: '1px solid rgba(255,255,255,0.12)', fontSize: 30, fontWeight: 700, color: C.dim}}>💬 Chat</div>
    <div style={{position: 'absolute', left: 30, top: 110, maxWidth: w * 0.7, padding: '18px 26px', borderRadius: 22, background: 'rgba(255,255,255,0.1)',
      fontSize: 34, opacity: pi, transform: `translateY(${(1 - pi) * 20}px)`}}>{question}</div>
    {sent && <div style={{position: 'absolute', right: 30, top: 230, maxWidth: w * 0.7, padding: '18px 26px', borderRadius: 22, background: `${C.commit}cc`,
      fontSize: 34, fontWeight: 600, opacity: ps, transform: `translateY(${(1 - ps) * 20}px)`}}>{reply}</div>}
    <div style={{position: 'absolute', left: 30, right: 170, bottom: 30, height: 96, boxSizing: 'border-box', borderRadius: 20, border: `2px dashed ${pe > 0 ? C.red : pt > 0 && !sent ? C.amber : 'rgba(255,255,255,0.25)'}`,
      padding: '22px 24px', fontSize: 34, lineHeight: 1.2, color: C.text, fontFamily: FONT, whiteSpace: 'nowrap', overflow: 'hidden'}}>
      {sent ? <span style={{color: C.faint}}>Write a reply…</span> : typed || <span style={{color: C.faint}}>{pe > 0.5 ? <span style={{color: C.red}}>Draft deleted</span> : 'Write a reply…'}</span>}
      {pt > 0 && pt < 1 && !sent && <span style={{color: C.amber}}>|</span>}
    </div>
    <div style={{position: 'absolute', right: 30, bottom: 30, width: 120, height: 96, borderRadius: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 30, fontWeight: 800, background: ps > 0 ? C.commit : 'rgba(255,255,255,0.1)', transform: `scale(${1 - 0.08 * Math.sin(Math.min(1, ps) * Math.PI)})`}}>Send</div>
    {labels && <>
      <DraftLabel t="1 Trigger" c={C.cyan} o={pi} top={110} />
      <DraftLabel t="2 Render" c={C.amber} o={pt > 0 ? 1 : 0} top={h - 126} />
      <DraftLabel t="3 Commit" c={C.commit} o={ps} top={230} />
    </>}
  </div>;
};
/** Step label beside the chat (hoisted so it is not re-created every frame). */
const DraftLabel: React.FC<{t: string; c: string; o: number; top: number}> = ({t, c, o, top}) => (
  <div style={{position: 'absolute', right: -250, top, width: 230, padding: '10px 18px', borderRadius: 999, fontSize: 32, fontWeight: 750, color: C.text,
    background: `${c}26`, border: `2px solid ${c}`, opacity: o, textAlign: 'center', boxSizing: 'border-box'}}>{t}</div>
);

/* ---------------------------------------------------------------- DG3 ELEMENT-OBJECT */
export type ObjField = {k: string; v: string; at: number; dim?: boolean; hi?: number};
/** What JSX turns into: an optional `_jsx(…)` call, an arrow "returns", then the plain JS object, growing field by field.
 *  Space for every field is reserved from the start, so nothing moves when a field appears. `hi` highlights one field from that frame. */
export const ElementObject: React.FC<{x: number; y: number; w?: number; at: number; title?: string; call?: {text: string; at: number};
  fields: ObjField[]; size?: number; out?: number}> = ({x, y, w = 1100, at, title, call, fields, size = 30, out}) => {
  const f = useCurrentFrame();
  const o = on(f, at) * (out === undefined ? 1 : 1 - on(f, out, 10));
  const lh = size * 1.5;
  const row = (content: React.ReactNode, p: number, key: string, style: React.CSSProperties = {}) => <div key={key} style={{height: lh, lineHeight: `${lh}px`,
    paddingLeft: 24, whiteSpace: 'pre', opacity: p, transform: `translateX(${(1 - p) * -12}px)`, ...style}}>{content}</div>;
  return <div style={{position: 'absolute', left: x, top: y, width: w, opacity: o, fontFamily: FONT}}>
    {title && <div style={{fontSize: 26, lineHeight: 1.3, fontWeight: 700, letterSpacing: 3, color: C.react, marginBottom: 10}}>{title}</div>}
    {call && <>
      <div style={{padding: '14px 24px', borderRadius: 16, border: '2px solid rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.05)', fontFamily: MONO,
        fontSize: size, whiteSpace: 'pre', opacity: on(f, call.at)}}>{call.text}</div>
      <div style={{height: 56, display: 'flex', alignItems: 'center', gap: 14, paddingLeft: 40, fontSize: 28, color: C.dim, opacity: on(f, call.at + 10)}}>
        <span style={{fontSize: 36}}>↓</span> returns
      </div>
    </>}
    <div style={{boxSizing: 'border-box', padding: '20px 0', borderRadius: 18, border: `3px solid ${C.react}`, background: 'rgba(97,218,251,0.06)', fontFamily: MONO,
      fontSize: size, color: '#E6E9F2'}}>
      {row('{', 1, 'open')}
      {fields.map((fd) => {
        const hi = fd.hi !== undefined ? on(f, fd.hi, 10) : 0;
        return row(<><span style={{color: fd.dim ? C.dim : C.react}}>{'  ' + fd.k}</span>: <span style={{color: fd.dim ? C.dim : '#E6E9F2'}}>{fd.v}</span>,</>,
          on(f, fd.at) * (fd.dim ? 0.55 : 1), fd.k, {background: `rgba(97,218,251,${0.16 * hi})`, borderLeft: `4px solid rgba(97,218,251,${hi})`});
      })}
      {row('}', 1, 'close')}
    </div>
  </div>;
};

/* ---------------------------------------------------------------- DG6 TIMELINE */
export type Seg = {label: string; color: string; at: number; sub?: string; grey?: number};
/** Segments laid along one time axis, each appearing at its beat. */
export const Timeline: React.FC<{x?: number; y: number; w?: number; segs: Seg[]; at: number; title?: string; marks?: {at: number; seg: number; text: string; color?: string}[]}> = ({
  x = 160, y, w = 1600, segs, at, title, marks = []}) => {
  const f = useCurrentFrame();
  const segW = (w - (segs.length - 1) * 24) / segs.length;
  return <div style={{position: 'absolute', left: x, top: y, width: w, opacity: on(f, at)}}>
    {title && <div style={{fontSize: 32, color: C.dim, fontWeight: 700, marginBottom: 18}}>{title}</div>}
    <div style={{position: 'relative', height: 150}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 150, height: 4, background: 'rgba(255,255,255,0.25)'}} />
      <div style={{position: 'absolute', right: -14, top: 140, fontSize: 28, color: C.dim}}>time →</div>
      {segs.map((s, i) => {
        const p = on(f, s.at), g = on(f, s.grey);
        return <div key={i} style={{position: 'absolute', left: i * (segW + 24), top: 0, width: segW, height: 130, borderRadius: 18, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', background: `${s.color}${g ? '10' : '2a'}`, border: `3px solid ${s.color}`, opacity: p * (1 - 0.6 * g),
          transform: `translateY(${(1 - p) * 16}px)`}}>
          <div style={{fontSize: 38, fontWeight: 800}}>{s.label}</div>
          {s.sub && <div style={{fontSize: 32, color: '#C9CFDC'}}>{s.sub}</div>}
        </div>;
      })}
    </div>
    {marks.map((m, i) => <div key={i} style={{position: 'absolute', left: m.seg * (segW + 24), top: 210 + (title ? 54 : 0), width: segW, textAlign: 'center', fontSize: 32,
      fontWeight: 650, color: m.color ?? C.text, opacity: on(f, m.at)}}>{m.text}</div>)}
  </div>;
};

/* ---------------------------------------------------------------- DG7 REF-BOX */
/** A box (the ref) that React fills at the commit; an arrow points at the live element, which never leaves the page. */
export const RefBox: React.FC<{x: number; y: number; at: number; attach?: number; fill?: number; empty?: number; point?: number}> = ({x, y, at, attach, fill, empty, point}) => {
  const f = useCurrentFrame();
  const pa = on(f, attach), pf = on(f, fill) * (1 - on(f, empty)), pp = on(f, point);
  return <div style={{position: 'absolute', left: x, top: y, width: 1500, height: 420, opacity: on(f, at), fontFamily: FONT}}>
    <div style={{position: 'absolute', left: 0, top: 60, width: 420, height: 280, borderRadius: 24, border: `4px solid ${C.cyan}`, background: 'rgba(34,211,238,0.06)'}}>
      <div style={{position: 'absolute', top: -54, left: 0, fontSize: 34, fontWeight: 750, fontFamily: MONO}}>ref.current</div>
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34, color: pf > 0.5 ? C.text : C.faint}}>
        {pf > 0.5 ? <span style={{fontFamily: MONO, color: C.commit, fontWeight: 700}}>→ the &lt;li&gt;</span> : 'null (empty)'}
      </div>
    </div>
    <div style={{position: 'absolute', left: 420, top: 196, width: 520 * Math.max(pa, pp), height: 4, background: pp > 0 ? C.commit : C.dim}} />
    <div style={{position: 'absolute', left: 950, top: 120, width: 520, padding: '28px 30px', borderRadius: 20, ...glass('#ffffff44'), fontFamily: MONO, fontSize: 32,
      opacity: Math.max(pa, 0.35)}}>
      <div style={{fontSize: 26, color: C.dim, fontFamily: FONT, marginBottom: 10}}>on the page (live)</div>
      &lt;li ref=&#123;ref&#125;&gt;Write the plan&lt;/li&gt;
    </div>
    {fill !== undefined && <div style={{position: 'absolute', left: 0, top: 370, fontSize: 32, color: C.commit, fontWeight: 700, opacity: on(f, fill)}}>filled by React during the commit</div>}
    {empty !== undefined && <div style={{position: 'absolute', left: 0, top: 370, fontSize: 32, color: GREY, fontWeight: 700, opacity: on(f, empty), background: '#0b0f17'}}>emptied when the element goes away</div>}
  </div>;
};

/* ---------------------------------------------------------------- DG8 BAIL-OUT-GATE */
/** Same value? Full shortcut only when nothing is pending; otherwise call once, see the same state, stop before the children. */
export const BailGate: React.FC<{x?: number; y: number; at: number; shortcut?: number; callOnce?: number; stop?: number; commitNone?: number; strict?: boolean}> = ({
  x = 160, y, at, shortcut, callOnce, stop, commitNone, strict}) => {
  const f = useCurrentFrame();
  const box = (left: number, top: number, w: number, text: React.ReactNode, color: string, o: number) => <div style={{position: 'absolute', left, top, width: w,
    padding: '20px 24px', borderRadius: 18, border: `3px solid ${color}`, background: `${color}1f`, fontSize: 32, fontWeight: 650, textAlign: 'center', opacity: o}}>{text}</div>;
  return <div style={{position: 'absolute', left: x, top: y, width: 1600, height: 600, opacity: on(f, at), fontFamily: FONT}}>
    {box(560, 0, 480, 'set state to the same value', C.react, 1)}
    {box(80, 200, 640, <>nothing pending? <span style={{color: C.dim}}>→ skip the call completely</span></>, GREY, on(f, shortcut))}
    {box(840, 200, 720, <>just updated? → call {strict ? '×2 (Strict Mode)' : 'once'}</>, C.amber, on(f, callOnce))}
    {box(840, 340, 720, 'same state → stop before the children', GREY, on(f, stop))}
    {box(840, 490, 720, <span style={{color: C.red}}>committed: nothing (result discarded)</span>, C.red, on(f, commitNone))}
  </div>;
};

/* ---------------------------------------------------------------- DG9 DEV-VS-PROD */
/** Two columns, development | production; each row appears at its own frame. `same` marks a row that is true in both builds (shown in red: the bug). */
export const BuildSplit: React.FC<{x?: number; y: number; w?: number; at: number; rows: {dev: string; prod: string; at: number; same?: boolean}[]}> = ({x = 160, y, w = 1600, at, rows}) => {
  const f = useCurrentFrame();
  return <div style={{position: 'absolute', left: x, top: y, width: w, opacity: on(f, at), fontFamily: FONT}}>
    <div style={{display: 'flex', gap: 40, fontSize: 36, fontWeight: 800}}>
      <div style={{flex: 1, color: C.text}}>npm run dev <span style={{fontSize: 28, color: C.dim}}>(development)</span></div>
      <div style={{flex: 1, color: C.text}}>npm run build <span style={{fontSize: 28, color: C.dim}}>(production)</span></div>
    </div>
    {rows.map((r, i) => <div key={i} style={{display: 'flex', gap: 40, marginTop: 22, opacity: on(f, r.at)}}>
      {[r.dev, r.prod].map((t, j) => <div key={j} style={{flex: 1, padding: '18px 24px', borderRadius: 16, fontSize: 32,
        border: `2px solid ${r.same ? C.red : 'rgba(255,255,255,0.2)'}`, background: r.same ? `${C.red}18` : 'rgba(255,255,255,0.04)'}}>{t}</div>)}
    </div>)}
  </div>;
};

/* ---------------------------------------------------------------- DG10 DECISION-TREE */
export type Branch = {q: string; a: string; at: number; leaf?: string; leafAt?: number};
/** "Why did this render?" — the root, then one branch per beat, each with an optional grey side leaf; a final leaf under all of them. */
export const DecisionTree: React.FC<{at: number; branches: Branch[]; final?: {text: string; at: number}; shrink?: number}> = ({at, branches, final, shrink}) => {
  const f = useCurrentFrame();
  const s = 1 - 0.55 * on(f, shrink, 20);
  return <div style={{position: 'absolute', left: 120, top: 110, width: 1680, height: 900, opacity: on(f, at), transform: `scale(${s})`, transformOrigin: 'top right', fontFamily: FONT}}>
    <div style={{margin: '0 auto', width: 680, padding: '22px 30px', borderRadius: 22, textAlign: 'center', fontSize: 44, fontWeight: 850, background: `${C.react}22`,
      border: `3px solid ${C.react}`}}>Why did this render?</div>
    {branches.map((b, i) => {
      const p = on(f, b.at), pl = on(f, b.leafAt);
      return <div key={i} style={{position: 'absolute', left: 0, top: 130 + i * 200, width: 1680, display: 'flex', gap: 24, alignItems: 'center', opacity: p,
        transform: `translateX(${(1 - p) * -30}px)`}}>
        <div style={{width: 620, padding: '18px 24px', borderRadius: 18, border: `2px solid ${C.react}88`, background: 'rgba(255,255,255,0.05)', fontSize: 34, fontWeight: 700}}>{b.q}</div>
        <div style={{fontSize: 40, color: C.dim}}>→</div>
        <div style={{width: 420, padding: '18px 24px', borderRadius: 18, border: `2px solid ${C.amber}`, background: `${C.amber}1f`, fontSize: 34, fontWeight: 700}}>{b.a}</div>
        {b.leaf && <div style={{width: 520, padding: '16px 22px', borderRadius: 18, border: `2px dashed ${GREY}`, color: '#C9CFDC', fontSize: 30, opacity: pl}}>{b.leaf}</div>}
      </div>;
    })}
    {final && <div style={{position: 'absolute', left: 0, top: 130 + branches.length * 200, width: 1680, padding: '20px 30px', borderRadius: 20, textAlign: 'center',
      border: `3px solid ${C.commit}`, background: `${C.commit}1c`, fontSize: 38, fontWeight: 800, opacity: on(f, final.at)}}>{final.text}</div>}
  </div>;
};
