/** V02 scenes: chapter 5 (flushSync), chapter 6 (React 19), chapter 7 (mistakes), chapter 8 (your turn, decision tree, interview).
 *  Beat numbers (b(0), b(1)…) follow script.json; timing comes from timing.json `sents`. */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {
  App2, Big, CheckIn, Code, Console, Interview, Label, ListCard, M, Next, Opener, Panel, Pause, Pill, SF, Snip, TASKS3, Tag, Term,
  Txt, innerFn, lineOf, stepVal, useBeats, C, MONO, Icon,
} from './parts';
import type {LogLine, TaskV} from './parts';
import {DecisionTree, SnapshotStrip, Timeline, UpdateQueue} from '../../edu/diagrams';

const EXTRA: TaskV[] = [{t: 'Task 4'}, {t: 'Task 5'}, {t: 'Task 6'}];
/** Tasks after k adds. */
const afterAdds = (k: number) => [...TASKS3, ...EXTRA.slice(0, k)];

/* ============================== CHAPTER 5 · FLUSHSYNC */
const F1: React.FC = () => {
  const {b, f} = useBeats();
  const sec = lineOf(SF.b12, '<section className="task-scroll"');
  const ref = lineOf(SF.b12, 'useRef<HTMLElement>(null)');
  const H = innerFn(SF.b12, 'handleAdd');
  const sc = lineOf(SF.b12, 'scrollIntoView()');
  return <AbsoluteFill>
    <Opener num={5} title="flushSync: when the page must update now" sub="One last bug: the page, not the variable" until={b(1)}>
      {f < b(3) && <>
        <Code file={SF.b12} lines={[sec, sec + 2]} at={b(1)} x={120} y={150} w={1680} size={30} title="Board.tsx (s12) · the list scrolls" focus={[{lines: [sec, sec + 2], at: b(1, 20)}]} />
        <Label at={b(1, 40)} x={120} y={370}>.task-scroll styles came with the starter</Label>
        <Code file={SF.b12} lines={[ref, ref]} at={b(2)} x={120} y={460} w={1000} size={32} />
        <Tag at={b(2, 30)} x={1160} y={480} color={C.cyan}>the ref box from video 1 · React fills it</Tag>
      </>}
      {f >= b(3) && <>
        <Code file={SF.b12} lines={H} at={b(3)} x={120} y={150} w={1680} size={32} focus={[{lines: [sc], at: b(3, 20)}]} />
        <Txt at={b(3, 60)} x={120} y={600} w={1680} size={34} color={C.text}><M>querySelector('li:last-child')</M> finds the last item · <M>scrollIntoView()</M> scrolls to it</Txt>
        <Tag at={b(4)} x={120} y={700} color={C.cyan}><M>?.</M> optional chaining: nothing there? skip the rest</Tag>
      </>}
    </Opener>
  </AbsoluteFill>;
};
const F2: React.FC = () => {
  const {b, f} = useBeats();
  const adds = [b(0, 10), b(0, 40), b(0, 70)];
  const k = stepVal(f, [[0, 0], [adds[0] + 2, 1], [adds[1] + 2, 2], [adds[2] + 2, 3]]);
  return <AbsoluteFill>
    <App2 at={0} x={120} y={150} w={1100} h={820} s={1.0} v={{likes: 0, plus3: true, toolbar: {text: k < 3 ? `Task ${4 + k}` : '', undo: true, sort: true}, checks: true, del: true,
      tasks: afterAdds(k), scroll: 3 + Math.max(0, k - 1)}} clicks={{add: adds}} cursor="add" flashes={adds.map((a, i) => ({at: a + 4, els: ['ul', `li${3 + i}`]}))} />
    <Tag at={b(1)} out={b(2)} x={1260} y={200} color={C.grey}>Add 1: the box moves a little</Tag>
    <Tag at={b(1, 40)} out={b(2)} x={1260} y={300} color={C.amber}>watch Adds 2 and 3</Tag>
    <Tag at={b(2)} x={1260} y={200} color={C.red}>the previous task in view · the new one cut off</Tag>
    <Label at={b(2, 20)} x={1260} y={300}>measured · dev and prod</Label>
    {f >= b(3) && <Panel at={b(3)} x={1260} y={420} w={540} accent={C.amber} pad={28}>
      <div style={{fontSize: 26, color: C.dim}}>chapter 1, again?</div>
      <div style={{fontFamily: MONO, fontSize: 40, marginTop: 8}}>likes is 0</div>
      <div style={{fontSize: 30, marginTop: 8}}>one step behind</div>
    </Panel>}
  </AbsoluteFill>;
};
const F3: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Txt at={b(0)} x={160} y={150} w={1600} size={38} color={C.text} weight={700}>the page isn't updated until the handler finishes</Txt>
    <Timeline x={160} y={300} w={1600} at={b(0)} title="handleAdd (s12) · in order" segs={[
      {label: 'setTasks', sub: '→ queue', color: C.react, at: b(0, 10)}, {label: 'scroll', sub: 'old list', color: C.amber, at: b(0, 30)},
      {label: 'handler ends', color: C.grey, at: b(0, 50)}, {label: 'render', color: C.amber, at: b(0, 70)}, {label: 'commit', sub: 'new task on the page', color: C.commit, at: b(0, 90)}]}
      marks={[{at: b(1), seg: 1, text: '↑ before the commit', color: C.red},
        ...['1', '2', '3', '4'].map((t, i) => ({at: b(2, 20 + i * 50), seg: [0, 1, 2, 4][i], text: `step ${t}`, color: C.text}))].filter((m) => f < b(2) ? m.text.startsWith('↑') : !m.text.startsWith('↑'))} />
    <Txt at={b(1)} x={160} y={620} w={1600} size={34} color={C.text}>when the scroll line runs, the last item on the page is still the old last item</Txt>
    {f >= b(3) && <Panel at={b(3)} x={160} y={740} w={1600} accent={C.cyan} pad={28}>
      <div style={{fontSize: 36, fontWeight: 750}}>chapter 3's batching: one render after the handler · it saved renders · here it's in the way</div>
    </Panel>}
  </AbsoluteFill>;
};
const F4: React.FC = () => {
  const {b, f} = useBeats();
  const H = innerFn(SF.b13, 'handleAdd');
  const fl = lineOf(SF.b13, 'flushSync(() =>');
  const adds = [b(2, 60), b(2, 90), b(2, 120)];
  const k = stepVal(f, [[0, 0], [adds[0] + 1, 1], [adds[1] + 1, 2], [adds[2] + 1, 3]]);
  return <AbsoluteFill>
    <Term at={b(0)} term="flushSync" />
    <Code file={SF.b13} lines={[H[0], fl]} at={b(0)} x={120} y={150} w={1680} size={30} title="Board.tsx (s13)" focus={[{lines: [fl], at: b(0, 20)}]} />
    {f >= b(1) && f < b(2) && <ListCard at={b(1)} x={120} y={540} w={1000} accent={C.cyan} size={38} lines={[
      {t: <><b style={{color: C.cyan}}>flush</b> = stop waiting, do the pending work now</>, at: b(1, 10)}, {t: <><b style={{color: C.cyan}}>sync</b> = before the next line runs</>, at: b(1, 60)}]} />}
    {f >= b(2) && <>
      <Timeline x={120} y={540} w={1000} at={b(2)} title="handleAdd (s13)" segs={[
        {label: 'flushSync', sub: 'render + commit', color: C.commit, at: b(2)}, {label: 'scroll', sub: 'new list', color: C.green, at: b(2, 15)}, {label: 'ends', color: C.grey, at: b(2, 30)}]} />
      <App2 at={b(2)} x={1160} y={520} w={640} h={460} s={0.5} v={{likes: 0, plus3: true, toolbar: {text: '', undo: true, sort: true}, checks: true, del: true,
        tasks: afterAdds(k), scroll: 3 + k}} clicks={{add: adds}} cursor="add" flashes={adds.map((a, i) => ({at: a + 3, els: ['ul', `li${3 + i}`]}))} />
      <Tag at={b(2, 130)} x={120} y={880} color={C.green}>each new task fully visible</Tag>
    </>}
  </AbsoluteFill>;
};
const F5: React.FC = () => {
  const {b, f} = useBeats();
  const H = innerFn(SF.b13, 'handleAdd');
  const ms = lineOf(SF.b13, '// measurement');
  const a1 = b(1) - 4, a2 = b(4, 10), a3 = b(4, 60);
  const logs: LogLine[] = [{t: '3 4', at: a1 + 2}, {t: '4 5', at: a2 + 2}, {t: '5 6', at: a3 + 2}];
  return <AbsoluteFill>
    <Code file={SF.b13} lines={H} at={b(0)} x={120} y={130} w={1680} size={30} focus={[{lines: [ms, ms + 1], at: b(0, 20)}]} />
    <Console at={b(0)} x={120} y={640} w={800} h={340} count={false} lines={logs} />
    <Label at={b(1, 20)} out={b(3)} x={940} y={620}>tasks.length · &lt;li&gt; on the page</Label>
    {f >= b(3) && <>
      <SnapshotStrip x={960} y={640} at={b(3)} w={360} size={30} cards={[{n: 'N', at: b(3), photo: b(3), vals: [{k: 'tasks.length', v: '3'}]}]} />
      <Txt at={b(3, 20)} x={1360} y={660} w={440} size={30} color={C.text}>tasks is this render's snapshot · flushSync updates the page, never your const</Txt>
    </>}
    <Tag at={b(4, 70)} out={b(5)} x={1360} y={900} color={C.amber} size={28}>the page is always one ahead</Tag>
    <Tag at={b(5)} x={1360} y={900} color={C.green} size={28}>page yes · variables no</Tag>
  </AbsoluteFill>;
};
const F6: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Timeline x={120} y={180} w={1680} at={b(0)} title="a handler with flushSync" segs={[
      {label: 'handler…', color: C.grey, at: b(0)}, {label: f >= b(2) ? 'render + commit (forced, long)' : 'render + commit', sub: 'forced, right now', color: C.commit, at: b(0, 20)},
      {label: '…handler', color: C.grey, at: b(0, 40)}, {label: 'browser frame', sub: f >= b(2) ? 'waits behind it' : 'paint', color: C.amber, at: b(0, 60), grey: b(2)}]} />
    <Label at={b(0, 30)} x={1160} y={60}>full list of caveats → companion (react.dev)</Label>
    {[['render now', C.commit], ['can be slow', C.amber], ['not in render or effects (warns)', C.red]].map(([t, c], i) =>
      <Pill key={t} at={b(1, 20 + i * 60)} x={120 + i * 520} y={460} accent={c} size={34}>{t}</Pill>)}
    <Label at={b(1, 200)} x={1240} y={560}>19.3.1 · we observed</Label>
    <Tag at={b(2, 20)} x={120} y={580} color={C.amber}>main thread busy · no paint, no input until it's done</Tag>
    <Panel at={b(3)} x={120} y={700} w={820} accent={C.green} pad={28}>
      <div style={{fontSize: 26, color: C.green, fontWeight: 750, letterSpacing: 3}}>USE IT FOR</div>
      <div style={{fontSize: 38, fontWeight: 750, marginTop: 6}}>scroll · focus · measuring</div>
    </Panel>
    <Panel at={b(4)} x={980} y={700} w={820} accent={C.violet} pad={28}>
      <div style={{fontSize: 26, color: C.violet, fontWeight: 750, letterSpacing: 3}}>OFTEN BETTER</div>
      <div style={{fontSize: 38, fontWeight: 750, marginTop: 6}}>an effect · a ref callback</div>
    </Panel>
    <Next at={b(4, 30)} x={980} y={920} topic="effects · refs" n="5 & 7" />
  </AbsoluteFill>;
};
const F7: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <CheckIn at={b(0)} y={260} lines={[
      {t: <>React updates the page <span style={{color: C.amber}}>after your handler</span> · <M color={C.commit}>flushSync</M> = commit now</>, at: b(0, 10)},
      {t: <>your variables still belong to <span style={{color: C.react}}>their snapshot</span></>, at: b(1)}]} />
  </AbsoluteFill>;
};

/* ============================== CHAPTER 6 · REACT 19 */
const M1: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Opener num={6} title="What React 19 changes here" sub="Less than you'd think, and that's good news" until={b(1)}>
      <ListCard at={b(1)} x={120} y={140} w={1040} title="1 · EVERY ROOT BATCHES" accent={C.react} size={32} lines={[
        {t: <><M>ReactDOM.render</M> removed in 19</>, at: b(1, 30)},
        {t: <span style={{color: C.dim}}>deprecated in 18 · removed in 19</span>, at: b(2)},
        {t: <><M color={C.commit}>flushSync</M> = the opt-out</>, at: b(3, 30)},
        {t: <><M>createRoot</M>? nothing to do</>, at: b(4)},
        {t: <span style={{color: C.amber}}>upgrading? check code that reads the page after set in timeouts or promises</span>, at: b(5)}]} />
      <Term at={b(3)} term="automatic batching" name x={120} y={60} />
      <ListCard at={b(6)} x={1200} y={140} w={600} title="2 · STRICT MODE" accent={C.amber} size={32} lines={[
        {t: 'calls updaters twice (dev)', at: b(6, 10)}, {t: <span style={{color: C.dim}}>same idea as video 1's double render</span>, at: b(6, 40)}]} />
      <ListCard at={b(7)} x={1200} y={520} w={600} title="3 · THE LINT RULE" accent={C.red} size={30} lines={[
        {t: <><M>react-hooks/immutability</M> flags direct writes, not push or sort</>, at: b(7, 10)}, {t: <b>clean lint ≠ no mutation</b>, at: b(7, 120)}]} />
      <Label at={b(7, 40)} x={1200} y={940}>7.1.1 · we observed</Label>
    </Opener>
  </AbsoluteFill>;
};
const M2: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <ListCard at={b(0)} x={120} y={150} w={820} title="4 · PREVIEW: THE SAVING LIKE" accent={C.green} size={36} lines={[
      {t: 'show it now', at: b(0, 30)}, {t: 'undo on failure', at: b(0, 80)}, {t: <><M color={C.green}>useOptimistic</M> + Actions</>, at: b(1)}]} />
    <Next at={b(1, 30)} x={120} y={560} topic="useOptimistic · Actions" n="24–25" />
    {f >= b(2) && <Panel at={b(2)} x={980} y={150} w={820} accent={C.violet} pad={34}>
      <div style={{fontSize: 40, fontWeight: 700, lineHeight: 1.3}}>“The compiler relies on your code following these rules.”</div>
      <div style={{fontSize: 28, color: C.dim, marginTop: 12}}>react.dev · React Compiler (video 37)</div>
    </Panel>}
    {f >= b(3) && <Panel at={b(3)} x={980} y={500} w={820} accent={C.red} pad={30}>
      <div style={{fontSize: 36, fontWeight: 750}}>linter misses (push, sort) → compiler can't detect</div>
      <div style={{fontSize: 26, color: C.dim, marginTop: 10}}>react.dev · the lint rules run on the compiler's analysis</div>
    </Panel>}
    <Tag at={b(3, 60)} x={120} y={700} color={C.green}>never mutate props or state · the habit pays off twice</Tag>
  </AbsoluteFill>;
};

/* ============================== CHAPTER 7 · SPOT THE BUG */
const Review: React.FC<{i: number; at: number; fixAt: number; title: string; bug: string; fix: string; chip: string; label?: string}> = ({i, at, fixAt, title, bug, fix, chip, label}) => {
  const x = 120 + i * 580;
  return <>
    <Snip at={at} x={x} y={150} w={560} title={label ?? `${i + 1} · ${title}`} size={26} code={bug} accent={C.red} />
    <Snip at={fixAt} x={x} y={500} w={560} title="fix" size={26} code={fix} accent={C.green} />
    <Pill at={fixAt + 30} x={x} y={880} accent={C.react} size={26}>{chip}</Pill>
  </>;
};
const X1: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Opener num={7} title="Spot the bug" sub="Three quick code reviews · three different apps" until={b(1)}>
      <Review i={0} at={b(1)} fixAt={b(2)} title="a shop" bug={'setCount(count + 1)\nshowToast(count)'} fix={'const next = count + 1\nsetCount(next)\nshowToast(next)'} chip="chapter 1 · snapshot" />
      <Review i={1} at={b(3)} fixAt={b(4)} title="a chat" label="2 · a chat (illustration)" bug={'async function send(m) {\n  await post(m)\n  setMessages(\n    [...messages, m])\n}'}
        fix={'setMessages(\n  (prev) => [...prev, m])'} chip="chapters 2 and 3 · updater" />
      <Review i={2} at={b(5)} fixAt={b(6)} title="a settings form" bug={"const next = { ...user }\nnext.settings.theme = 'dark'\nsetUser(next)"}
        fix={"{\n  ...user,\n  settings: {\n    ...user.settings,\n    theme: 'dark',\n  },\n}"} chip="chapter 4 · copy each level" />
      <Pill at={b(7)} x={820} y={960} accent={C.amber} size={34}>3 / 3?</Pill>
      <Pill at={b(8)} x={120} y={960} accent={C.green} size={26}>updaters stay pure</Pill>
      <Pill at={b(8, 30)} x={1260} y={960} accent={C.red} size={26}>flushSync ≠ a stale-value fix</Pill>
    </Opener>
  </AbsoluteFill>;
};

/* ============================== CHAPTER 8 · YOUR TURN */
const E1: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Pill at={b(0)} x={120} y={60} accent={C.green} size={28}>YOUR TURN · exercise in the companion</Pill>
    <Code file={SF.votes} at={b(0)} x={120} y={150} w={1300} size={36} title="Votes.tsx" focus={[
      {lines: [lineOf(SF.votes, 'setVotes(votes + 2)'), lineOf(SF.votes, 'setVotes((v) => v * 3)')], at: b(1)},
      {lines: [lineOf(SF.votes, "console.log('now'"), lineOf(SF.votes, 'setTimeout(')], at: b(2)}, {lines: [], at: b(3)}]} />
    {f >= b(3) && <>
      <Pause at={b(3)} />
      <Txt at={b(3)} x={1460} y={300} w={400} size={34} color={C.text}>click once · wait · click again</Txt>
      <Txt at={b(3, 20)} x={1460} y={440} w={400} size={30} color={C.dim}>screen? logs? commits?</Txt>
    </>}
  </AbsoluteFill>;
};
const Result: React.FC<{at: number; y: number; click: string; screen: string; now: string; later: string}> = ({at, y, click, screen, now, later}) => (
  <Panel at={at} x={120} y={y} w={860} accent={C.commit} pad={26}>
    <div style={{fontSize: 28, color: C.dim, fontWeight: 700}}>{click}</div>
    <div style={{display: 'flex', gap: 30, marginTop: 8, fontSize: 36, fontWeight: 750}}>
      <span>screen <span style={{color: C.commit}}>{screen}</span></span><M>now {now}</M><M>later {later}</M><span style={{color: C.dim}}>1 commit</span>
    </div>
  </Panel>
);
const E2: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Result at={b(0)} y={150} click="click 1" screen="6" now="0" later="0" />
    <Result at={b(3)} y={360} click="click 2" screen="24" now="6" later="6" />
    {f < b(3) && <UpdateQueue x={1040} y={150} at={b(1)} w={780} title="click 1 · the queue" entries={[{text: 'replace with 2', kind: 'value', at: b(1)}, {text: 'v → v * 3', kind: 'fn', at: b(1, 10)}]}
      start={{v: '0', at: b(1, 20)}} steps={[{v: '2', at: b(1, 40)}, {v: '6', at: b(1, 60)}]} />}
    {f >= b(3) && <UpdateQueue x={1040} y={150} at={b(3)} w={780} title="click 2 · the queue" entries={[{text: 'replace with 8', kind: 'value', at: b(3)}, {text: 'v → v * 3', kind: 'fn', at: b(3, 10)}]}
      start={{v: '6', at: b(3, 20)}} steps={[{v: '8', at: b(3, 40)}, {v: '24', at: b(3, 60)}]} />}
    {f >= b(1) && f < b(3) && <SnapshotStrip x={120} y={580} at={b(1, 30)} w={400} size={30} cards={[{n: 0, at: b(1, 30), photo: b(1, 30), vals: [{k: 'votes', v: '0'}],
      handlers: [{name: 'handleClick'}, {name: 'timer (1 s)', at: b(2), hi: b(2, 10)}]}]} />}
    <Txt at={b(2, 20)} out={b(3)} x={580} y={640} w={420} size={30} color={C.text}>the timer was made in the votes 0 render · chapter 2</Txt>
    <Label at={b(3, 40)} x={120} y={580}>measured in Chrome · dev and prod</Label>
    {f >= b(4) && <Panel at={b(4)} x={120} y={680} w={1680} accent={C.green} pad={28}>
      <div style={{fontSize: 26, color: C.green, fontWeight: 750, letterSpacing: 3}}>COMPANION · BONUS</div>
      <div style={{fontSize: 38, fontWeight: 750, marginTop: 6}}>Shelf: a shallow copy and a saved first list · try it before the answer</div>
    </Panel>}
  </AbsoluteFill>;
};
const E3: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <DecisionTree at={b(0)} root="My state isn't updating" gap={122} top={120} size={28} widths={[560, 420, 600]} branches={[
      {q: 'only the log is old', a: 'the snapshot', at: b(1), leaf: 'read it next render · or compute next', leafAt: b(1, 60)},
      {q: 'behind by some updates', a: 'an old photo', at: b(2), leaf: '×3 · after await · timer → updater', leafAt: b(2, 80)},
      {q: 'nothing changes', a: 'same address', at: b(3), leaf: 'copy: spread · map · filter · toSorted', leafAt: b(3, 80)},
      {q: 'undo / history breaks', a: 'shared inner object', at: b(4), leaf: 'copy every level you change', leafAt: b(4, 60)},
      {q: 'doubled in dev only', a: 'impure updater', at: b(5), leaf: 'return new data, never push', leafAt: b(5, 50)},
      {q: 'need the page right now', a: 'flushSync', at: b(6), leaf: 'rarely', leafAt: b(6, 40)},
    ]} final={{text: 'Each render is a snapshot · set only asks for the next one', at: b(7)}} />
  </AbsoluteFill>;
};
const E4: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    {f < b(3) && <Interview n="1 / 5" q="Why does a console.log right after setState show the old value?" qAt={b(0)} pauseAt={b(0, 40)} ansAt={b(1)} answer={[
      {t: 'State is a snapshot. set asks for a new render; it never changes the variable in running code.', at: b(1)},
      {t: 'The new value arrives next render. Need it now? Compute it into a variable first.', at: b(2)}]} />}
    {f >= b(3) && f < b(6) && <Interview n="2 / 5" q="What is batching?" qAt={b(3)} pauseAt={b(3, 30)} ansAt={b(4)} answer={[
      {t: 'React waits for the event handler to finish, then handles all queued updates in one render.', at: b(4)},
      {t: 'In React 19 that includes timeouts and promises. Separate clicks are not merged.', at: b(5)}]} />}
    {f >= b(6) && <Interview n="FOLLOW-UP" q="So is setState synchronous or asynchronous?" qAt={b(6)} pauseAt={b(6, 30)} ansAt={b(7)} answer={[
      {t: 'Neither label fits: the call returns at once and only queues an update.', at: b(7)},
      {t: 'Your variable never changes. React renders after the handler, unless you use flushSync.', at: b(7, 120)}]} />}
  </AbsoluteFill>;
};
const E5: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    {f < b(2) && <Interview n="3 / 5" q="When do you need an updater function?" qAt={b(0)} pauseAt={b(0, 40)} ansAt={b(1)} answer={[
      {t: 'When the next value depends on the previous one, and other updates may run first:', at: b(1)},
      {t: 'several set calls, an await, or a timer. And it must be pure.', at: b(1, 120)}]} />}
    {f >= b(2) && f < b(5) && <Interview n="4 / 5" q="Why should state be updated without mutating it?" qAt={b(2)} pauseAt={b(2, 40)} ansAt={b(3)} answer={[
      {t: 'React compares references with Object.is. A mutated object keeps its reference, so the update is skipped.', at: b(3)},
      {t: 'Old snapshots you kept, like an undo list, change too. Copy what you change, reuse what you don\'t.', at: b(4)}]} />}
    {f >= b(5) && <Interview n="5 / 5" q="What's a stale closure, and how do you fix one?" qAt={b(5)} pauseAt={b(5, 40)} ansAt={b(6)} answer={[
      {t: 'A function from an old render runs later (await, timer, interval) and still sees that render\'s values.', at: b(6)},
      {t: 'Stop reading the old value: an updater · a ref · an effect with the right dependencies (videos 5–7).', at: b(7)}]} />}
  </AbsoluteFill>;
};
const E6: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    {f < b(2) && <Interview n="BONUS" q="When would you use flushSync?" qAt={b(0)} pauseAt={b(0, 9999)} ansAt={b(0, 60)} answer={[
      {t: 'Rarely: when the very next line must read or measure the new page (scroll, focus).', at: b(0, 60)},
      {t: 'It forces a render right away, and it can hurt performance.', at: b(1)}]} />}
    {f >= b(2) && f < b(3) && <>
      <Big at={b(2)} y={150} size={56} center>Three things to keep</Big>
      {[['each render is a snapshot', C.react, 'camera'], ['set only adds to a queue', C.cyan, 'clock'], ['a change = a new reference', C.commit, 'home']].map(([t, c, ic], i) =>
        <Panel key={t} at={b(2, i * 60)} x={120 + i * 570} y={340} w={540} accent={c} pad={34}>
          <Icon name={ic} size={70} color={c} />
          <div style={{fontSize: 40, fontWeight: 800, marginTop: 14}}>{t}</div>
        </Panel>)}
    </>}
    {f >= b(3) && <>
      <Txt at={b(3)} x={0} y={300} w={1920} size={30} color={C.react} weight={700}><div style={{textAlign: 'center', letterSpacing: 6}}>NEXT · VIDEO 3</div></Txt>
      <Big at={b(3, 6)} y={360} size={92} center>Why did my state reset?</Big>
      <Txt at={b(3, 30)} x={0} y={540} w={1920} size={38}><div style={{textAlign: 'center'}}>state lives by position · what keys are really for</div></Txt>
      <Txt at={b(4)} x={0} y={720} w={1920} size={44} color={C.text} weight={700}><div style={{textAlign: 'center'}}>See you there</div></Txt>
    </>}
  </AbsoluteFill>;
};

export const SCENES_3: Record<string, React.FC> = {F1, F2, F3, F4, F5, F6, F7, M1, M2, X1, E1, E2, E3, E4, E5, E6};
