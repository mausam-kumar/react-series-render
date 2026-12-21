/** V02 scenes: chapter 3 (batching and updater functions), chapter 4 (objects and arrays).
 *  Beat numbers (b(0), b(1)…) follow script.json; timing comes from timing.json `sents`. */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {
  App2, Arrow, Big, CheckIn, Code, Console, Counter, Deeper2, Label, ListCard, M, Next, Opener, Panel, Pill, Question, SF, Snip, Strike, TASKS3, Tag, Term,
  TerminalLines, Thumb, Txt, allEls, appPt, boardRendered, innerFn, lineOf, linesOf, stepVal, useBeats, useOn, C, MONO, Icon,
} from './parts';
import type {LogLine, TaskV} from './parts';
import {ReferenceMap, SameCheckGate, SnapshotStrip, TimeAxis, Timeline, UpdateQueue} from '../../edu/diagrams';
import type {RHouse} from '../../edu/diagrams';
import {CodePanel} from '../../edu/kit';
import {CODE} from './code';
import {appFrame, appGeo, union} from './appgeo';

/** Left-column predict card (the right column holds the app). */
const Predict: React.FC<{at: number; y: number; q: string}> = ({at, y, q}) => (
  <Panel at={at} x={120} y={y} w={1000} accent={C.amber} pad={30}>
    <div style={{fontSize: 26, letterSpacing: 4, color: C.amber, fontWeight: 750}}>PREDICT</div>
    <div style={{fontSize: 44, fontWeight: 750, marginTop: 8}}>{q}</div>
  </Panel>
);
const three = (t: number, gap = 3) => [t, t + gap, t + 2 * gap];
/** 2× zoom that frames 👍 N and 👍 +3 together, so neither button is cut by the window edge (G7 r2 N-1). */
const likeZoom = (w: number, h: number, s: number, likes: number) => {
  const v = {likes, plus3: true, tasks: TASKS3};
  const g = appGeo(w, s, v);
  return appFrame(w, h, s, v, union(g.like, g.plus3), 2);
};
const SORTED: TaskV[] = [{t: 'Build the demo'}, {t: 'Record the video', done: true}, {t: 'Write the plan'}];
const GHOST: TaskV[] = [...TASKS3, {t: 'Ghost task'}];

/* ============================== CHAPTER 3 · BATCHING AND UPDATER FUNCTIONS */
const B1: React.FC = () => {
  const {b, f} = useBeats();
  const HD = SF.b04;
  const hStart = lineOf(HD, 'function Header({');
  return <AbsoluteFill>
    <Opener num={3} title="Batching and updater functions" sub="Three set calls, one render" until={b(1)}>
      {f < b(4) && <Code file={HD} lines={[hStart, hStart + 16]} at={b(1)} x={120} y={150} w={1000} size={28}
        focus={[{lines: [lineOf(HD, '<button onClick={onSuperLike}>')], at: b(1, 20)},
          {lines: [hStart + 3, hStart + 7, lineOf(HD, '<button onClick={onSuperLike}>')], at: b(3)}]} />}
      <Tag at={b(2)} out={b(4)} x={1160} y={700} color={C.amber}>a teaching button</Tag>
      <Pill at={b(3, 60)} out={b(4)} x={1160} y={800} accent={C.react} size={28} mono>Board: onSuperLike=&#123;handleSuperLike&#125;</Pill>
      {f >= b(4) && <Code file={SF.b04} lines={innerFn(SF.b04, 'handleSuperLike')} at={b(4)} x={120} y={200} w={1000} size={36}
        focus={[{lines: linesOf(SF.b04, 'setLikes(likes + 1)').slice(1), at: b(4, 20)}]} />}
      <App2 at={b(1)} x={1160} y={150} w={640} h={500} s={0.72} v={{likes: 0, plus3: true, tasks: TASKS3}} cursor={f >= b(1, 40) ? 'plus3' : undefined} />
    </Opener>
  </AbsoluteFill>;
};
const B2: React.FC = () => {
  const {b, f} = useBeats();
  const click = b(1, 6);
  return <AbsoluteFill>
    <App2 at={0} x={120} y={150} w={1000} h={530} s={1.0} v={{likes: f >= click + 2 ? 1 : 0, plus3: true, tasks: TASKS3}} clicks={{plus3: [click]}} cursor="plus3"
      flashes={[{at: click + 4, els: allEls()}]} badge={{last: f >= click + 2 ? 1 : null}} badgeHi={b(4)} />
    <Console at={0} x={1160} y={150} w={640} h={560} lines={boardRendered(click + 2)} />
    <Counter at={b(2)} x={120} y={700} w={320} n="2" label="calls of Board" accent={C.amber} />
    <Counter at={b(3)} x={470} y={700} w={320} n="1" label="commit" accent={C.commit} />
    <Counter at={b(4)} x={820} y={700} w={320} n="1" label="DOM change" accent={C.react} />
    <Label at={b(2, 10)} x={1160} y={760}>measured · dev · Strict Mode on</Label>
    <Tag at={b(3, 40)} x={1160} y={850} color={C.red} size={30}>3 set calls ≠ 3 renders</Tag>
  </AbsoluteFill>;
};
const B3: React.FC = () => {
  const {b, f} = useBeats();
  const SL = innerFn(SF.b04, 'handleSuperLike');
  return <AbsoluteFill>
    {f < b(2) && <>
      <Code file={SF.b04} lines={SL} at={b(0)} x={120} y={200} w={900} size={36} />
      {f >= b(1) && <div style={{position: 'absolute', left: 104, top: 325, width: 932, height: 178, borderRadius: 22, border: `4px dashed ${C.cyan}`}} />}
      <Arrow at={b(0, 40)} x={1060} y={360} w={180} color={C.amber} label="handler ends" />
      <Panel at={b(0, 60)} x={1280} y={280} w={520} accent={C.amber} pad={30}><div style={{fontSize: 50, fontWeight: 850, textAlign: 'center'}}>1 render</div></Panel>
      <Term at={b(1)} term="batching" y={70} />
      <Txt at={b(1, 30)} x={120} y={620} w={1600} size={38} color={C.text} weight={650}>one event → React collects its updates → one render</Txt>
    </>}
    {f >= b(2) && f < b(3) && <Panel at={b(2)} x={260} y={240} w={1400} accent={C.commit} pad={44}>
      <div style={{display: 'flex', gap: 40, alignItems: 'center'}}>
        <Icon name="chat" size={120} color={C.commit} />
        <div>
          <div style={{fontSize: 28, color: C.dim, letterSpacing: 3, fontWeight: 700}}>FROM VIDEO 1 · DRAFT AND SEND</div>
          <div style={{fontSize: 48, fontWeight: 800, marginTop: 10}}>React finishes the whole draft, then presses send.</div>
          <div style={{fontSize: 34, color: '#C9CFDC', marginTop: 10}}>not after every word</div>
        </div>
      </div>
    </Panel>}
    {f >= b(3) && f < b(5) && <>
      <Snip at={b(3)} x={120} y={200} w={760} title="illustration · one click" size={36} code={'setTitle(title)\nsetStatus(status)\nsetSaved(true)'} />
      <Arrow at={b(3, 40)} x={900} y={330} w={160} color={C.amber} />
      <Panel at={b(3, 60)} x={1090} y={250} w={460} accent={C.amber} pad={30}><div style={{fontSize: 46, fontWeight: 850, textAlign: 'center'}}>1 render</div></Panel>
      {f >= b(4) && <>
        <Panel at={b(4)} x={120} y={560} w={1100} accent={C.red} pad={30}>
          <div style={{fontSize: 26, color: C.dim}}>a half-finished screen (never happens)</div>
          <div style={{fontSize: 40, fontWeight: 700, marginTop: 10}}>Title: <span style={{color: C.green}}>new</span> · Status: <span style={{color: C.red}}>old</span></div>
        </Panel>
        <Strike at={b(4, 30)} x={140} y={650} w={1060} />
      </>}
    </>}
    {f >= b(5) && <>
      <Code file={SF.b07} lines={innerFn(SF.b07, 'handleAdd')} at={b(5)} x={120} y={200} w={1680} size={32} title="Board.tsx · coming in chapter 4"
        focus={[{lines: [lineOf(SF.b07, "setText('')"), lineOf(SF.b07, 'setTasks([...tasks, newTask])')], at: b(5, 20)}]} />
      <Tag at={b(5, 40)} x={120} y={620} color={C.commit}>two states → one commit</Tag>
    </>}
  </AbsoluteFill>;
};
const B4: React.FC = () => {
  const {b, f} = useBeats();
  const txt = f >= b(1) ? 'replace with 1' : 'setLikes(likes + 1)';
  return <AbsoluteFill>
    <Term at={b(0)} term="queue" />
    <Code file={SF.b04} lines={innerFn(SF.b04, 'handleSuperLike')} at={b(0)} x={120} y={200} w={760} size={32} focus={[{lines: [], at: b(1)}]} />
    <Txt at={b(1)} x={120} y={562} w={760} size={34} color={C.text}>likes is 0 in this render → each call says <b>replace with 1</b></Txt>
    <UpdateQueue x={960} y={180} at={b(0)} w={860} entries={[0, 1, 2].map((i) => ({text: txt, kind: 'value' as const, at: b(0, 20 + i * 25)}))}
      start={{v: '0', at: b(2)}} steps={[{v: '1', at: b(2, 50)}, {v: '1', at: b(2, 90)}, {v: '1', at: b(2, 130)}]} />
    <Panel at={b(3)} x={120} y={680} w={1700} accent={C.green} pad={30}>
      <div style={{fontSize: 40, fontWeight: 750}}><M color={C.react}>setLikes</M> doesn't change <M color={C.react}>likes</M>. It adds an entry to React's queue, for the next render.</div>
    </Panel>
  </AbsoluteFill>;
};
const B5: React.FC = () => {
  const {b, f} = useBeats();
  const click = b(2, 6);
  return <AbsoluteFill>
    {f < b(1) && <Code file={SF.b04} lines={innerFn(SF.b04, 'handleSuperLike')} at={b(0)} x={120} y={150} w={860} size={34}
      focus={[{lines: [linesOf(SF.b04, 'setLikes(likes + 1)')[1]], at: b(0, 20)}]} />}
    {f >= b(1) && <Code file={SF.b05} lines={innerFn(SF.b05, 'handleSuperLike')} at={b(1)} x={120} y={150} w={860} size={34} title="Board.tsx (s05)"
      focus={[{lines: linesOf(SF.b05, 'setLikes((l) => l + 1)').slice(1), at: b(1, 20)}]} />}
    <Txt at={b(0, 60)} out={b(1)} x={120} y={540} w={1700} size={36} color={C.text}><M>setLikes(likes + 1)</M> → <M color={C.cyan}>setLikes(l =&gt; l + 1)</M></Txt>
    <Term at={b(1)} term="updater function" y={60} />
    {f >= b(2) && f < b(4) && <App2 at={b(2)} x={120} y={530} w={860} h={450} s={0.85} v={{likes: f >= click + 2 ? 3 : 0, plus3: true, tasks: TASKS3}} clicks={{plus3: [click]}}
      cursor="plus3" flashes={[{at: click + 4, els: allEls()}]} zoom={{at: click + 14, ...likeZoom(860, 450, 0.85, 3)}} />}
    <Tag at={b(2, 30)} out={b(4)} x={1040} y={880} color={C.commit}>+3 · still 1 commit</Tag>
    <UpdateQueue x={1040} y={150} at={b(3)} w={800} entries={[0, 1, 2].map((i) => ({text: 'l → l + 1', kind: 'fn' as const, at: b(3, i * 15)}))}
      start={{v: '0', at: b(3, 30)}} steps={[{v: '1', at: b(3, 50)}, {v: '2', at: b(3, 80)}, {v: '3', at: b(3, 110)}]} />
    {f >= b(4) && <>
      <SnapshotStrip x={120} y={540} at={b(4)} w={380} size={32} cards={[{n: 0, at: b(4), photo: b(4), vals: [{k: 'likes', v: '0', strike: b(4, 20)}], handlers: [{name: 'handleSuperLike'}]}]} />
      <Txt at={b(4, 30)} x={560} y={600} w={420} size={32} color={C.cyan} weight={700}>never reads likes from the photo · React hands it <M>l</M></Txt>
      <Arrow at={b(4, 40)} x={1030} y={640} w={50} rot={180} color={C.cyan} />
    </>}
    <Tag at={b(5)} x={1040} y={800} color={C.cyan}><M>(l)</M> or <M>(prevLikes)</M> · the name doesn't matter</Tag>
  </AbsoluteFill>;
};
const B6: React.FC = () => {
  const {b, f} = useBeats();
  const c1 = b(2, 4), c2 = b(4, 4);
  const likes = stepVal(f, [[0, 0], [c1 + 2, 6], [b(3, 40), 0], [c2 + 2, 42]]);
  const file = f >= b(7) ? SF.b05 : f >= b(3) ? SF.mixed42 : SF.mixed6;
  return <AbsoluteFill>
    <Code file={file} lines={innerFn(file, 'handleSuperLike')} at={f >= b(7) ? b(7) : f >= b(3) ? b(3) : b(0)} x={120} y={150} w={860} size={32}
      title={f >= b(7) ? 'Board.tsx · back to s05' : `Board.tsx · on screen only (variant ${f >= b(3) ? 's05-mixed42' : 's05-mixed6'})`}
      focus={f >= b(7) ? undefined : [{lines: [lineOf(file, 'setLikes(likes + 5)')], at: b(1)}, {lines: [lineOf(file, 'setLikes((l) => l + 1)')], at: b(1, 60)},
        ...(f >= b(3) ? [{lines: [lineOf(SF.mixed42, 'setLikes(42)')], at: b(3, 10)}] : [])]} />
    <App2 at={b(0)} x={120} y={510} w={860} h={470} s={0.85} v={{likes, plus3: true, tasks: TASKS3}} clicks={{plus3: [c1, c2]}}
      cursor={f >= b(3) && f < c2 ? 'plus3' : undefined} flashes={[{at: c1 + 4, els: allEls()}, {at: c2 + 4, els: allEls()}]}
      zoom={[{at: c1 + 12, out: b(3), ...likeZoom(860, 470, 0.85, 6)}, {at: c2 + 12, out: b(6), ...likeZoom(860, 470, 0.85, 42)}]} />
    <Tag at={b(0, 60)} out={b(1)} x={1040} y={180} color={C.grey}>reload → likes starts at 0</Tag>
    <Tag at={b(3, 40)} out={b(4)} x={1040} y={860} color={C.grey}>reload again → 0</Tag>
    {f < b(3) && <UpdateQueue x={1040} y={150} at={b(1)} w={800} entries={[{text: 'replace with 5', kind: 'value', at: b(1)}, {text: 'l → l + 1', kind: 'fn', at: b(1, 40)}]}
      start={{v: '0', at: b(2)}} steps={[{v: '5', at: b(2, 20)}, {v: '6', at: b(2, 50)}]} />}
    {f >= b(3) && <UpdateQueue x={1040} y={150} at={b(3)} w={800} entries={[{text: 'replace with 5', kind: 'value', at: b(3)}, {text: 'l → l + 1', kind: 'fn', at: b(3)},
      {text: 'replace with 42', kind: 'value', at: b(3, 20), hi: b(6)}]} out={b(7)} start={{v: '0', at: b(4)}} steps={[{v: '5', at: b(4, 10)}, {v: '6', at: b(4, 25)}, {v: '42', at: b(4, 40)}]} />}
    {f >= b(5) && f < b(7) && <ListCard at={b(5)} x={1040} y={680} w={780} title="THE RULE" accent={C.green} size={36} lines={[
      {t: <><span style={{color: C.amber}}>value</span> = replace</>, at: b(5, 10)}, {t: <><span style={{color: C.cyan}}>function</span> = compute from the queue</>, at: b(5, 40)}]} />}
    <Tag at={b(6, 20)} out={b(7)} x={1040} y={590} color={C.amber}>top to bottom · the last value wins</Tag>
  </AbsoluteFill>;
};
const B7: React.FC = () => {
  const {b, f} = useBeats();
  const clicks = three(b(1, 4));
  const sv = clicks.map((c) => c + 24);
  const likes = stepVal(f, [[0, 0], [sv[0] + 1, 1], [sv[1] + 1, 2], [sv[2] + 1, 3]]);
  const logs: LogLine[] = sv.map((t, i) => ({t: `like saved (#${i + 1})`, at: t}));
  return <AbsoluteFill>
    {f < b(3) && <>
      <Code file={SF.b05} lines={innerFn(SF.b05, 'handleLike')} at={b(0)} x={120} y={150} w={1000} size={32} title="Board.tsx (s05)"
        focus={[{lines: [lineOf(SF.b05, 'setLikes((l) => l + 1)')], at: b(0, 20)}]} />
      <App2 at={b(0)} x={120} y={470} w={1000} h={510} s={1.0} v={{likes, plus3: true, tasks: TASKS3}} clicks={{like: clicks}} cursor="like"
        flashes={sv.map((t) => ({at: t + 3, els: allEls()}))} zoom={{at: b(2), ...likeZoom(1000, 510, 1, 3)}} />
      <Console at={b(0)} x={1160} y={150} w={640} h={520} lines={logs} />
      <Counter at={b(2)} x={1160} y={700} w={300} n="3" label="commits" accent={C.commit} />
      <Label at={b(2, 10)} x={1490} y={760}>measured · dev</Label>
    </>}
    {f >= b(3) && <>
      <TimeAxis x={160} y={560} w={1500} t0={0} t1={1100} at={b(3)} ticks={[0, 800]} rowH={86} events={[
        ...[0, 1, 2].map((i) => ({t: i * 100, at: b(3), label: `click ${i + 1}`, color: C.cyan, w: 130, row: i})),
        ...[0, 1, 2].map((i) => ({t: 800 + i * 100, at: b(3, 20 + i * 40), label: <>save {i + 1}: <M>l → l + 1</M> gets {i} → <span style={{color: C.commit}}>{i + 1}</span></>,
          color: C.commit, row: -1 - i, w: 580}))]} />
      {f >= b(4) && <SnapshotStrip x={760} y={110} at={b(4)} w={400} size={30} cards={[{n: 0, at: b(4), photo: b(4), vals: [{k: 'likes', v: '0', strike: b(4, 30)}], handlers: [{name: 'handleLike'}]}]} />}
      {f >= b(5) && <Panel at={b(5)} x={1200} y={130} w={620} accent={C.green} pad={28}>
        <div style={{fontSize: 26, color: C.green, fontWeight: 750, letterSpacing: 3}}>STALE FIX</div>
        <div style={{fontSize: 36, fontWeight: 750, marginTop: 8}}>don't read it · let React pass it in</div>
      </Panel>}
    </>}
  </AbsoluteFill>;
};
const B8: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Question at={b(0)} out={b(1)} y={380} label="QUESTION" q="Should every set call use an updater?" />
    {f >= b(1) && f < b(4) && <>
      <UpdateQueue x={120} y={160} at={b(1)} w={860} entries={[{text: 'other update: replace with 5', kind: 'other', at: b(1, 20)}, {text: 'yours: l → l + 1', kind: 'fn', at: b(1)}]}
        start={{v: '0', at: b(1, 60)}} steps={[{v: '5', at: b(1, 80)}, {v: '6', at: b(1, 110)}]} />
      <ListCard at={b(1, 40)} x={1060} y={160} w={740} title="YOU NEED ONE WHEN" accent={C.cyan} size={34} lines={[
        {t: 'the new value uses the old value', at: b(1, 50)}, {t: 'and something may land first', at: b(1, 90)}]} />
      <ListCard at={b(2)} x={1060} y={460} w={740} title="FOR EXAMPLE" accent={C.amber} size={34} lines={[
        {t: <><M>×3</M> set calls in a row</>, at: b(2, 10)}, {t: 'after an await', at: b(2, 40)}, {t: <M>setTimeout</M>, at: b(2, 70)}]} />
      <Panel at={b(3)} x={120} y={680} w={860} accent={C.green} pad={28}>
        <div style={{fontSize: 36, fontWeight: 750}}>one update in a click → a value is fine</div>
        <div style={{fontSize: 28, color: C.dim, marginTop: 6}}>react.dev: several updates is uncommon</div>
      </Panel>
    </>}
    {f >= b(4) && f < b(6) && <>
      <Txt at={b(4)} x={120} y={140} size={34} color={C.text} weight={700}><M>setOpen(!open)</M> ×2</Txt>
      <UpdateQueue x={120} y={200} at={b(4)} w={820} title="open starts false" entries={[{text: 'replace with true', kind: 'value', at: b(4, 20)}, {text: 'replace with true', kind: 'value', at: b(4, 30)}]}
        start={{v: 'false', at: b(4, 40)}} steps={[{v: 'true', at: b(4, 60)}, {v: 'true', at: b(4, 80)}]} />
      <Tag at={b(4, 100)} x={120} y={640} color={C.red}>flips once</Tag>
      <Txt at={b(5)} x={1000} y={140} size={34} color={C.text} weight={700}><M>setOpen(o =&gt; !o)</M> ×2</Txt>
      <UpdateQueue x={1000} y={200} at={b(5)} w={820} title="open starts false" entries={[{text: 'o → !o', kind: 'fn', at: b(5, 20)}, {text: 'o → !o', kind: 'fn', at: b(5, 30)}]}
        start={{v: 'false', at: b(5, 40)}} steps={[{v: 'true', at: b(5, 60)}, {v: 'false', at: b(5, 80)}]} resultColor={C.grey} />
      <Tag at={b(5, 100)} x={1000} y={640} color={C.green}>flips twice → back to start · no commit</Tag>
      <Label at={b(4, 60)} x={120} y={760}>measured · jsdom · React 19.3.1</Label>
      <Label at={b(5, 100)} x={1000} y={760}>measured · jsdom · React 19.3.1</Label>
    </>}
    {f >= b(6) && f < b(7) && <Panel at={b(6)} x={260} y={300} w={1400} accent={C.cyan} pad={40}>
      <div style={{fontSize: 30, color: C.dim}}>anything that arrives later</div>
      <div style={{fontSize: 46, fontWeight: 800, marginTop: 12}}>socket message → <M color={C.cyan}>setCount(c =&gt; c + 1)</M></div>
      <div style={{fontSize: 32, color: '#C9CFDC', marginTop: 12}}>you can't know what happened while it was on its way</div>
    </Panel>}
    {f >= b(7) && <>
      <Deeper2 at={b(7)} />
      <Panel at={b(7)} x={120} y={200} w={1680} accent={C.cyan} pad={30}><div style={{fontSize: 40, fontWeight: 750}}>an updater = the latest value <u>of this state</u></div></Panel>
      <Panel at={b(8)} x={120} y={400} w={1680} accent={C.violet} pad={30}>
        <div style={{fontSize: 40, fontWeight: 750}}>other state after an await → a ref</div>
      </Panel>
      <Next at={b(8, 30)} x={120} y={580} topic="refs" n={7} />
      <Tag at={b(9)} x={120} y={700} color={C.grey}>updaters everywhere? a style choice, not a rule</Tag>
    </>}
  </AbsoluteFill>;
};
const B9: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Panel at={b(0)} x={120} y={170} w={1680} accent={C.green} pad={36}>
      <div style={{fontSize: 26, letterSpacing: 4, color: C.green, fontWeight: 750}}>UPDATER = PURE, LIKE A COMPONENT</div>
      <div style={{fontSize: 48, fontWeight: 800, marginTop: 12}}>in: the value · out: the next value · nothing else</div>
    </Panel>
    {['fetch / server call', 'push into an array', 'setX(…) other state'].map((t, i) => <React.Fragment key={t}>
      <Pill at={b(1, i * 20)} x={120 + i * 580} y={480} accent={C.red} size={36}>
        <span style={{display: 'inline-flex', alignItems: 'center', gap: 14}}><Icon name="x" size={34} color={C.red} stroke={3.5} />
          <span style={{textDecoration: 'line-through', textDecorationColor: `${C.red}cc`, textDecorationThickness: 3}}>{t}</span></span>
      </Pill>
    </React.Fragment>)}
    <Label at={b(2)} x={120} y={640}>dev only · Strict Mode · updater called ×2 · one result kept</Label>
    <Tag at={b(2, 40)} x={120} y={720} color={C.amber}>we'll catch an impure one in chapter 4</Tag>
  </AbsoluteFill>;
};
const B10: React.FC = () => {
  const {b, f} = useBeats();
  const rows: [string, string, number, string][] = [
    ['setTimeout', '1 commit', b(0, 20), C.commit], ['promise', '1 commit', b(0, 40), C.commit], ['native listener', '1 commit', b(0, 60), C.commit],
    ['before / after an await', '2 commits', b(2), C.amber], ['two real clicks', '+2 · 2 commits', b(4), C.amber]];
  return <AbsoluteFill>
    <Deeper2 at={b(0)} />
    <Txt at={b(0)} x={120} y={116} size={32} color={C.dim}>two updates in each case · since React 18</Txt>
    {rows.map(([k, v, at, c], i) => <Panel key={k} at={at} x={120} y={180 + i * 96} w={1000} pad={18} accent={c}>
      <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 34}}><span style={{fontFamily: MONO}}>{k}</span><b style={{color: c}}>{v}</b></div>
    </Panel>)}
    <Label at={b(1)} x={1160} y={200}>measured · React 19.3.1 · dev and prod</Label>
    {f >= b(3) && <Timeline x={120} y={720} w={1680} at={b(3)} segs={[
      {label: 'batch 1', color: C.cyan, at: b(3, 10)}, {label: 'render', sub: '+ commit', color: C.commit, at: b(3, 30)}, {label: 'await …', color: C.amber, at: b(3, 50)},
      {label: 'batch 2', color: C.cyan, at: b(3, 70)}, {label: 'render', sub: '+ commit', color: C.commit, at: b(3, 90)}]} />}
    {f >= b(5) && <Panel at={b(5)} x={1160} y={300} w={640} accent={C.react} pad={30}>
      <div style={{fontSize: 34, fontWeight: 700, lineHeight: 1.35}}>If the first click disables a form, the second click can't submit it again.</div>
      <div style={{fontSize: 28, color: C.dim, marginTop: 10}}>paraphrased from react.dev · why clicks aren't merged</div>
    </Panel>}
  </AbsoluteFill>;
};
const B11: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <CheckIn at={b(0)} y={260} lines={[
      {t: <>every set call → <span style={{color: C.react}}>a queue entry</span> · one render after the handler</>, at: b(0, 10)},
      {t: <><span style={{color: C.amber}}>value = replace</span> · <span style={{color: C.cyan}}>updater = latest</span></>, at: b(1)}]} />
  </AbsoluteFill>;
};

/* ============================== CHAPTER 4 · OBJECTS AND ARRAYS */
const A1: React.FC = () => {
  const {b, f} = useBeats();
  const tl = lineOf(SF.b06, 'useState<Task[]>(TASKS)');
  return <AbsoluteFill>
    <Opener num={4} title="Objects and arrays" sub="Why nothing happens" until={b(1)}>
      {f < b(2) && <>
        <Panel at={b(1)} x={200} y={340} w={500} accent={C.react} pad={36}>
          <div style={{fontSize: 30, color: C.dim}}>a number</div>
          <div style={{fontFamily: MONO, fontSize: 90, fontWeight: 850}}>1</div>
        </Panel>
        <Txt at={b(1, 20)} x={760} y={420} size={60} color={C.dim}>vs</Txt>
        <ListCard at={b(1, 30)} x={900} y={340} w={760} title="A LIST OF TASKS" accent={C.amber} size={36}
          lines={TASKS3.map((t, i) => ({t: t.t, at: b(1, 40 + i * 10)}))} />
      </>}
      {f >= b(2) && <>
        <Code file={SF.b06} lines={[lineOf(SF.b06, 'export function Board'), tl]} at={b(2)} x={120} y={230} w={1300} size={34}
          reveal={[b(2), b(2), b(2), b(2, 20)]} focus={[{lines: [tl], at: b(3)}]} />
        <Tag at={b(3, 20)} x={1460} y={410} color={C.cyan}>&lt;Task[]&gt; = a list of tasks</Tag>
        <Next at={b(3, 40)} x={1460} y={500} topic="generics" n={1} />
        <Code file={SF.b06} lines={[lineOf(SF.b06, '<TaskList tasks={tasks} />'), lineOf(SF.b06, '<TaskList tasks={tasks} />')]} at={b(4)} x={120} y={640} w={1300} size={34}
          title="Board.tsx · TaskList now reads state" />
      </>}
    </Opener>
  </AbsoluteFill>;
};
const A2: React.FC = () => {
  const {b, f} = useBeats();
  const word = 'Ghost task';
  const n = Math.max(0, Math.min(word.length, Math.floor((f - b(1, 10)) / 6) + 1));
  const typed = f >= b(1, 10) ? word.slice(0, n) : '';
  const keys = Array.from({length: word.length}, (_, i) => b(1, 10 + i * 6));
  const tb = lineOf(SF.b06, '<div className="toolbar">');
  return <AbsoluteFill>
    <Code file={SF.b06} lines={[lineOf(SF.b06, "useState('')"), lineOf(SF.b06, "useState('')")]} at={b(0)} x={120} y={130} w={1680} size={32} />
    <Code file={SF.b06} lines={[tb, tb + 3]} at={b(0, 30)} x={120} y={280} w={1680} size={30} />
    <App2 at={b(0)} x={120} y={570} w={1000} h={420} s={0.62} v={{likes: 0, plus3: true, toolbar: {text: typed}, tasks: TASKS3}}
      flashes={keys.map((k) => ({at: k, els: allEls()}))} zoom={{at: b(1), scale: 1.8, ...appPt(1000, 0.62, {likes: 0, plus3: true, toolbar: {text: ''}, tasks: TASKS3}, 'input')}} />
    <Tag at={b(1, 20)} x={1160} y={600} color={C.react} size={28}>every key → Board renders</Tag>
    <Tag at={b(1, 40)} x={1160} y={690} color={C.react} size={28}>→ everything inside flashes</Tag>
    <Txt at={b(1, 60)} x={1160} y={790} w={660} size={32} color={C.dim}>text is Board's state, like likes in video 1</Txt>
  </AbsoluteFill>;
};
const A3: React.FC = () => {
  const {b, f} = useBeats();
  const H = innerFn(SF.b06, 'handleAdd');
  return <AbsoluteFill>
    <Code file={SF.b06} lines={H} at={b(0)} x={120} y={130} w={1680} size={30} focus={[
      {lines: [lineOf(SF.b06, 'const newTask')], at: b(1)}, {lines: [lineOf(SF.b06, 'tasks.push(newTask)')], at: b(1, 50)},
      {lines: [lineOf(SF.b06, 'setTasks(tasks)')], at: b(1, 100)}, {lines: [lineOf(SF.b06, "console.log('tasks.length'")], at: b(1, 150)}, {lines: [], at: b(2)}]} />
    {f >= b(2) && f < b(3) && <Code file={SF.tasks} lines={[9, 14]} at={b(2)} x={120} y={560} w={1000} size={30} title="tasks.ts · came with the starter"
      focus={[{lines: [11, 12, 13], at: b(2, 20)}]} />}
    {f >= b(3) && <App2 at={b(3)} x={120} y={540} w={1000} h={440} s={0.62} v={{likes: 0, plus3: true, toolbar: {text: 'Ghost task'}, tasks: TASKS3}} cursor="add" />}
    <Console at={b(0)} x={1160} y={560} w={640} h={420} clearAt={[b(3)]} lines={boardRendered(b(0) - 40)} />
    <Tag at={b(3, 30)} x={1180} y={880} color={C.amber}>console cleared · what do you expect?</Tag>
  </AbsoluteFill>;
};
const A4: React.FC = () => {
  const {b} = useBeats();
  const click = b(0, 2);
  return <AbsoluteFill>
    <App2 at={0} x={120} y={150} w={1000} h={700} s={1.0} v={{likes: 0, plus3: true, toolbar: {text: 'Ghost task'}, tasks: TASKS3}} clicks={{add: [click]}} cursor="add"
      badge={{last: 0}} badgeHi={b(1)} />
    <Console at={0} x={1160} y={150} w={640} h={500} count={false} lines={[{t: 'tasks.length 4', at: click + 1}, {t: 'Board rendered', at: click + 3, dim: true}]} />
    <Tag at={b(0, 20)} x={140} y={875} color={C.grey}>list unchanged · text stays</Tag>
    <Tag at={b(1)} x={620} y={875} color={C.grey}>no flash · last click: 0</Tag>
    <Tag at={b(2)} x={1160} y={680} color={C.amber}>the array has 4 tasks</Tag>
    <Tag at={b(3)} x={1160} y={770} color={C.grey}>Board called · nothing new</Tag>
    <Tag at={b(3, 20)} x={1160} y={860} color={C.grey}>stopped (V01 bail-out)</Tag>
  </AbsoluteFill>;
};
const A5: React.FC = () => {
  const {b, f} = useBeats();
  const click = b(1, 4);
  return <AbsoluteFill>
    <App2 at={0} x={120} y={150} w={1000} h={800} s={1.0} v={{likes: f >= click + 2 ? 3 : 0, plus3: true, toolbar: {text: 'Ghost task'}, tasks: f >= click + 2 ? GHOST : TASKS3}}
      clicks={{plus3: [click]}} cursor={f >= b(0, 10) ? 'plus3' : undefined} flashes={[{at: click + 4, els: allEls(4)}]} />
    <Tag at={b(0, 10)} x={1160} y={200} color={C.grey}>no touching the input</Tag>
    <Tag at={b(1, 10)} x={1160} y={320} color={C.amber}>Ghost task appears</Tag>
    <Txt at={b(2)} x={1300} y={480} size={240} color={C.amber} weight={900}>?</Txt>
  </AbsoluteFill>;
};
const A6: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <SameCheckGate x={160} y={290} w={1500} at={b(0)} inputs={b(1)} oldV={f >= b(4) ? <M>#A1</M> : <M>tasks</M>} newV={f >= b(4) ? <M>#A1</M> : <M>tasks → ?</M>} same={b(4, 20)} />
    <Txt at={b(1, 30)} out={b(2)} x={160} y={560} w={1600} size={36} color={C.text}>number → compares the numbers · array → compares something else</Txt>
    {f >= b(2) && f < b(3) && <TerminalLines at={b(2)} x={160} y={540} w={1100} size={34} title="node" lines={[
      {text: 'Object.is(list, [...list])', at: b(2, 10), kind: 'cmd'}, {text: 'false', at: b(2, 50), kind: 'err'},
      {text: 'Object.is(list, list)', at: b(2, 90), kind: 'cmd'}, {text: 'true', at: b(2, 130), kind: 'ok'}]} />}
    {f >= b(3) && <>
      <Term at={b(3)} term="reference" x={160} y={60} />
      <ReferenceMap at={b(3)} cards={[{id: 'c', name: 'tasks', addr: '#A1', x: 160, y: 600, at: b(3, 10), to: 'h'}]}
        houses={[{id: 'h', x: 700, y: 500, at: b(3, 20), addr: '#A1', title: 'the array', rooms: houseRooms(3, {at: b(3, 20)})}]} />
      <Txt at={b(3, 40)} x={1140} y={560} w={680} size={32} color={C.text}>a variable holds a reference: where the array lives</Txt>
    </>}
  </AbsoluteFill>;
};
const houseRooms = (n = 3, extra?: {at: number}) => [...TASKS3.slice(0, n).map((t) => ({t: t.t})), ...(extra ? [{t: 'Ghost task', at: extra.at, color: C.amber}] : [])];
const A7: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <ReferenceMap at={b(0)} cards={[{id: 'c', name: 'tasks', addr: '#A1', x: 160, y: 400, at: b(0), to: 'h'}]}
      houses={[{id: 'h', x: 620, y: 260, at: b(0, 10), addr: '#A1', title: 'house', rooms: houseRooms(3, {at: b(1)})}]} />
    <Txt at={b(0, 30)} x={160} y={150} w={1600} size={36} color={C.text}>tasks is a card with an address on it, pointing at one house</Txt>
    <Panel at={b(1, 60)} x={1120} y={320} w={680} accent={C.grey} pad={28}>
      <div style={{fontSize: 26, color: C.dim, letterSpacing: 3, fontWeight: 700}}>REACT'S CHECK</div>
      <div style={{fontFamily: MONO, fontSize: 40, marginTop: 10}}>#A1 === #A1</div>
      <div style={{fontSize: 32, marginTop: 8}}>same address → doesn't go and look</div>
    </Panel>
    <Tag at={b(2)} x={160} y={790} color={C.green}>copies are cheap: copying addresses is normal</Tag>
    <Tag at={b(3)} x={160} y={880} color={C.react}>Object.is compares addresses only · never the paint</Tag>
  </AbsoluteFill>;
};
const A8: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <ReferenceMap at={b(0)} cards={[{id: 'c', name: 'tasks', addr: '#A1', x: 120, y: 300, at: b(0), to: 'h'}]}
      houses={[{id: 'h', x: 520, y: 180, at: b(0), addr: '#A1', title: 'house', rooms: houseRooms(3, {at: -999})}]} />
    <Pill at={b(0, 10)} x={120} y={160} accent={C.react} size={32}><span style={{display: 'inline-flex', alignItems: 'center', gap: 10}}><Thumb size={30} /> +3 → Board renders</span></Pill>
    <Arrow at={b(1)} x={920} y={420} w={220} color={C.react} label="reads the same house" />
    {f >= b(1) && <App2 at={b(1)} x={1180} y={180} w={640} h={640} s={0.66} v={{likes: 3, plus3: true, toolbar: {text: 'Ghost task'}, tasks: GHOST}} flashes={[{at: b(1, 10), els: allEls(4)}]}
      zoom={{at: b(1, 30), scale: 1.6, ...appPt(640, 0.66, {likes: 3, plus3: true, toolbar: {text: ''}, tasks: GHOST}, 'list')}} />}
    <Tag at={b(2)} x={120} y={760} color={C.amber}>shows up on someone else's render</Tag>
  </AbsoluteFill>;
};
const A9: React.FC = () => {
  const {b} = useBeats();
  const push = lineOf(SF.b06, 'tasks.push(newTask)');
  return <AbsoluteFill>
    <Term at={b(0)} term="mutation" />
    <Code file={SF.b06} lines={innerFn(SF.b06, 'handleAdd')} at={b(0)} x={120} y={150} w={1680} size={30} focus={[{lines: [push], at: b(0, 20)}]} />
    <Txt at={b(0, 40)} x={700} y={322} size={56} color={C.red} weight={900}><span style={{display: 'inline-block', border: `5px solid ${C.red}`, padding: '4px 18px', borderRadius: 10, transform: 'rotate(-8deg)'}}>MUTATION</span></Txt>
    <Panel at={b(1)} x={120} y={700} w={1680} accent={C.green} pad={34}>
      <div style={{fontSize: 26, letterSpacing: 4, color: C.green, fontWeight: 750}}>THE RULE</div>
      <div style={{fontSize: 50, fontWeight: 800, marginTop: 8}}>state is read-only · replace it, don't mutate it</div>
    </Panel>
  </AbsoluteFill>;
};
const A10_V = {likes: 0, plus3: true, toolbar: {}, tasks: GHOST};
const A10_G = appGeo(580, 0.95, A10_V);
/** Input, Add and all four rows; top edge pinned between the header and the toolbar, so no button is cut. */
const a10Zoom = appFrame(580, 540, 0.95, A10_V, union(A10_G.input, A10_G.add, A10_G.row(3)), 1.15, {y0: 100});
const A10: React.FC = () => {
  const {b, f} = useBeats();
  const click = b(3, 10);
  return <AbsoluteFill>
    {f < b(2) && <CodePanel file="Board.tsx (s06 → s07)" startLine={innerFn(SF.b06, 'handleAdd')[0]} x={120} y={130} w={1680} size={30} at={b(0)}
      code={A10_STEP1} focus={[{lines: [innerFn(SF.b06, 'handleAdd')[0] + 2], at: b(0, 20)}]} />}
    {f >= b(2) && <Code file={SF.b07} lines={innerFn(SF.b07, 'handleAdd')} at={b(2) - 30} x={120} y={130} w={1680} size={30} title="Board.tsx (s07)"
      focus={[{lines: [lineOf(SF.b07, 'if (!text) return'), lineOf(SF.b07, "setText('')")], at: b(2)}]} />}
    {f >= b(1) && f < b(4) && <ReferenceMap at={b(1)} cards={[{id: 'c', name: 'tasks', addr: '#A1', x: 120, y: 620, at: b(1), to: 'h1', w: 260}]}
      houses={[{id: 'h1', x: 440, y: 530, at: b(1), addr: '#A1', title: 'old', rooms: houseRooms(3), w: 340},
        {id: 'h2', x: 840, y: 530, at: b(1, 20), addr: '#B7', title: 'new', rooms: [...houseRooms(3), {t: 'Ghost task', color: C.green}], color: C.green, w: 340}]} />}
    <Tag at={b(1, 40)} out={b(3)} x={1240} y={560} color={C.green}>a new array = a new address</Tag>
    <Tag at={b(2, 40)} out={b(3)} x={1240} y={660} color={C.grey}>the length log is gone</Tag>
    {/* b3 only (G7 r2 NEW-F2): the window keeps the empty box, Add and the new row fully in view, with list text ≈ 24 px */}
    {f >= b(3) && f < b(4) && <App2 at={b(3)} x={1240} y={500} w={580} h={540} s={0.95} v={{likes: 0, plus3: true, toolbar: {text: f >= click + 2 ? '' : 'Ghost task'}, tasks: f >= click + 2 ? GHOST : TASKS3}}
      clicks={{add: [click]}} cursor="add" flashes={[{at: click + 4, els: allEls(4)}]} zoom={{at: click + 12, ...a10Zoom}} />}
    <Tag at={b(3, 30)} out={b(4)} x={120} y={945} color={C.commit}>appears · 1 commit · input cleared</Tag>
    {f >= b(4) && <>
      <Snip at={b(4)} x={120} y={500} w={1080} title="objects: one field" size={34} code={'{ ...task, done: true }'} />
      <Snip at={b(5)} x={120} y={690} w={1080} title="nested: spread at each level" size={30} code={"{\n  ...user,\n  settings: { ...user.settings, theme: 'dark' },\n}"} />
    </>}
  </AbsoluteFill>;
};
/** A11 split screen: both panels and their headings from b0; each side's code fills in on its own beat (G7 B3). */
const LintSide: React.FC<{at: number; fill: number; x: number; accent: string; head: string; children: React.ReactNode}> = ({at, fill, x, accent, head, children}) => {
  const p = useOn(fill);
  return <Panel at={at} x={x} y={230} w={820} h={360} accent={accent} pad={34}>
    <div style={{fontSize: 32, fontWeight: 700, color: C.text}}>{head}</div>
    <div style={{opacity: p, transform: `translateY(${(1 - p) * 12}px)`}}>{children}</div>
  </Panel>;
};
/** A10 b0–b1: s06's handleAdd with only the push + set(tasks) pair replaced by the spread (derived from the real s06 file). */
const A10_STEP1 = (() => {
  const [a, z] = innerFn(SF.b06, 'handleAdd');
  return CODE[SF.b06].split('\n').slice(a - 1, z).filter((l) => !l.includes('tasks.push(newTask)'))
    .map((l) => (l.includes('setTasks(tasks)') ? l.replace('setTasks(tasks)', 'setTasks([...tasks, newTask])') : l)).join('\n');
})();
const A11: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Label at={b(0)} x={120} y={150}>eslint-plugin-react-hooks 7.1.1 · we observed</Label>
    <LintSide at={b(0)} fill={b(1)} x={120} accent={C.red} head="direct write to state">
      <div style={{fontSize: 30, color: C.dim, marginTop: 14}}>a write to the state itself</div>
      <div style={{fontFamily: MONO, fontSize: 44, marginTop: 18, textDecoration: `underline wavy ${C.red}`, textUnderlineOffset: 10}}>tasks[0].done = true</div>
      <div style={{fontFamily: MONO, fontSize: 32, marginTop: 24, color: C.rose}}>react-hooks/immutability</div>
    </LintSide>
    <LintSide at={b(0)} fill={b(2)} x={980} accent={C.grey} head="our push">
      <div style={{fontSize: 30, color: C.dim, marginTop: 14}}>and a change through a found item</div>
      <div style={{fontFamily: MONO, fontSize: 44, marginTop: 18}}>tasks.push(newTask)</div>
      <div style={{fontFamily: MONO, fontSize: 44, marginTop: 10}}>t.done = !t.done</div>
      <div style={{fontSize: 30, marginTop: 14, color: C.dim}}>no underline</div>
    </LintSide>
    <ListCard at={b(3)} x={120} y={640} w={1680} title="SO THE LINTER" accent={C.amber} size={38} lines={[
      {t: <><span style={{color: C.green}}>catches</span> direct writes to state · <span style={{color: C.red}}>misses</span> push, sort</>, at: b(3, 10)},
      {t: <><span style={{color: C.red}}>misses</span> changes through copies and found items</>, at: b(4)}]} />
  </AbsoluteFill>;
};
const A12: React.FC = () => {
  const {b, f} = useBeats();
  const T = innerFn(SF.b08, 'handleToggle');
  const prev = lineOf(SF.b08, 'useState<Task[]>(TASKS)', 1);
  return <AbsoluteFill>
    {f < b(2) && <>
      <Code file={SF.b08} lines={[prev, prev]} at={b(0)} x={120} y={150} w={1000} size={30} />
      <Code file={SF.b08} lines={innerFn(SF.b08, 'handleUndo')} at={b(1, 40)} x={120} y={300} w={1000} size={32} />
      {['Board', 'TaskList', 'TaskCard'].map((n, i) => <React.Fragment key={n}>
        <Pill at={b(1, i * 15)} x={[120, 480, 900][i]} y={560} accent={C.react} size={32} mono>{`<${n}>`}</Pill>
        {i < 2 && <Arrow at={b(1, i * 15 + 8)} x={[340, 760][i]} y={590} w={100} label="onToggle" />}
      </React.Fragment>)}
    </>}
    {f >= b(2) && <Code file={SF.b08} lines={T} at={b(2)} x={120} y={150} w={1000} size={30} focus={[
      {lines: [T[0] + 1], at: b(2, 10)}, {lines: [T[0] + 2], at: b(2, 50)}, {lines: [T[0] + 3], at: b(2, 90)}, {lines: [T[0] + 4, T[0] + 5], at: b(2, 130)},
      {lines: [T[0] + 2], at: b(4)}]} />}
    {f >= b(3) && f < b(4) && <>
      <Code file={SF.b08} lines={[prev, prev]} at={b(3)} x={120} y={600} w={1000} size={30} focus={[{lines: [prev], at: b(3, 10)}]} />
      <Tag at={b(3, 30)} x={120} y={775} color={C.grey}>previous starts as the original tasks</Tag>
    </>}
    <Tag at={b(4, 20)} x={120} y={600} color={C.cyan}>find(…)! = “trust me, it exists” (non-null assertion)</Tag>
    <Next at={b(4, 40)} x={120} y={700} topic="typing it properly" n={12} />
    <App2 at={b(0)} x={1160} y={150} w={640} h={600} s={0.62} v={{likes: 0, plus3: true, toolbar: {text: '', undo: true}, checks: true, tasks: TASKS3}} />
  </AbsoluteFill>;
};
const A13: React.FC = () => {
  const {b, f} = useBeats();
  const tick = b(0, 20), undo = b(2, 10);
  return <AbsoluteFill>
    <App2 at={0} x={120} y={150} w={1100} h={800} s={1.0} v={{likes: 0, plus3: true, toolbar: {text: '', undo: true}, checks: true,
      tasks: f >= tick + 2 ? [{t: 'Write the plan', done: true}, TASKS3[1], TASKS3[2]] : TASKS3}} clicks={{undo: [undo]}} cursor={f < undo - 10 ? 'box0' : 'undo'}
      flashes={[{at: tick + 4, els: allEls()}, {at: undo + 4, els: ['main']}]} />
    <Tag at={b(0, 30)} x={1260} y={200} color={C.commit}>✓ ticked · 1 commit</Tag>
    <Tag at={b(1)} x={1260} y={300} color={C.green}>looks fixed?</Tag>
    <Tag at={b(2, 20)} x={1260} y={400} color={C.red}>Undo → still ticked</Tag>
  </AbsoluteFill>;
};
/** previous / next lists as houses whose rooms hold addresses of task houses (DG13).
 *  `tasksAt`: when the task houses (and the slot arrows) appear; `red`: slot 1 / #T1 turn red; `doneAt`: #T1 shows done ✓ and previous's slot 1 lights up. */
const listHouses = (at: number, f: number, p: {tasksAt?: number; red?: number; newSlot?: number; doneAt?: number; reuse?: number}): RHouse[] => {
  const shared = p.newSlot === undefined;
  const ta = p.tasksAt ?? at;
  const isRed = p.red !== undefined && f >= p.red, isDone = p.doneAt !== undefined && f >= p.doneAt;
  // A15 (newSlot): one column of four task houses in slot order #T1, #T9, #T2, #T3, 20 px apart, so no arrows from the same list cross
  // and #T9 overlaps nothing (G7 r2 NEW-B3). A14 (shared) keeps its three-house layout.
  const ty = shared ? {t1: 140, t2: 400, t3: 660, t9: 0} : {t1: 104, t9: 336, t2: 568, t3: 800};
  const t1: RHouse = {id: 't1', x: 1360, y: ty.t1, at: ta, addr: '#T1', title: 'task', w: 440, red: p.red,
    rooms: [{t: <>Write the plan ·{'\u00a0'}{isDone ? <b style={{color: C.red}}>done ✓</b> : 'done: false'}</>}]};
  return [
    {id: 'prev', x: 520, y: 120, at, addr: '#P1', title: 'previous', w: 360,
      rooms: [{to: 't1', at: ta, color: isDone ? C.red : undefined}, {to: 't2', at: ta}, {to: 't3', at: ta}]},
    {id: 'next', x: 520, y: 560, at, addr: '#N1', title: 'next', w: 360, color: C.green,
      rooms: [{to: shared ? 't1' : 't1b', at: ta, color: shared ? (isRed ? C.red : undefined) : C.green}, {to: 't2', at: ta, color: p.reuse !== undefined && f >= p.reuse ? C.green : undefined},
        {to: 't3', at: ta, color: p.reuse !== undefined && f >= p.reuse ? C.green : undefined}]},
    t1,
    {id: 't2', x: 1360, y: ty.t2, at: ta, addr: '#T2', title: 'task', w: 440, rooms: [{t: 'Build the demo'}]},
    {id: 't3', x: 1360, y: ty.t3, at: ta, addr: '#T3', title: 'task', w: 440, rooms: [{t: 'Record the video'}]},
    ...(shared ? [] : [{id: 't1b', x: 1360, y: ty.t9, at: p.newSlot!, addr: '#T9', title: 'new task', w: 440, color: C.green, rooms: [{t: 'Write the plan · done ✓'}]} as RHouse]),
  ];
};
const A14: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <ReferenceMap at={b(0)} cards={[{id: 'cp', name: 'previous', addr: '#P1', x: 120, y: 200, at: b(0), to: 'prev', w: 330}, {id: 'cn', name: 'next', addr: '#N1', x: 120, y: 640, at: b(0, 10), to: 'next', w: 330}]}
      houses={listHouses(b(0), f, {tasksAt: b(1), red: b(1, 30), doneAt: b(3)})} />
    <Tag at={b(1, 20)} x={680} y={40} color={C.red}>slot 1 in both → one shared task house</Tag>
    <Term at={b(2)} term="shallow copy" x={120} y={40} />
    <Txt at={b(2, 20)} x={120} y={905} w={1150} size={32} color={C.text}>only the top level is new · everything inside is shared</Txt>
    <Tag at={b(4)} x={1290} y={960} color={C.amber}>looks right · breaks history</Tag>
  </AbsoluteFill>;
};
const A15: React.FC = () => {
  const {b, f} = useBeats();
  const T = innerFn(SF.b09, 'handleToggle');
  const mapLine = lineOf(SF.b09, 'tasks.map(');
  const tick = b(3, 6), undo = b(3, 40);
  const del = b(5, 60), undo2 = b(5, 110);
  const tasks = stepVal<TaskV[]>(f, [[0, TASKS3], [tick + 2, [{t: 'Write the plan', done: true}, TASKS3[1], TASKS3[2]]], [undo + 2, TASKS3], [del + 2, [TASKS3[0], TASKS3[2]]], [undo2 + 2, TASKS3]]);
  return <AbsoluteFill>
    {f < b(4) && <>
      <Code file={SF.b09} lines={T} at={b(0)} x={120} y={150} w={1640} size={30} title="Board.tsx (s09)" focus={[{lines: [mapLine], at: b(1)}]} />
      <Tag at={b(1, 10)} out={b(2)} x={120} y={420} color={C.green} size={32}>the one we change? → a new object: {'{ ...t, done: !t.done }'}</Tag>
      <Tag at={b(2)} out={b(3)} x={120} y={420} color={C.green} size={32}>not the one? → <M>: t</M> · the same task as it was</Tag>
    </>}
    {f >= b(3) && f < b(4) && <App2 at={b(3)} x={1160} y={400} w={640} h={580} s={0.6} v={{likes: 0, plus3: true, toolbar: {text: '', undo: true}, checks: true, tasks}}
      clicks={{undo: [undo]}} cursor={f < undo - 10 ? 'box0' : 'undo'} flashes={[{at: tick + 4, els: allEls()}, {at: undo + 4, els: allEls()}]} />}
    <Tag at={b(3, 50)} out={b(4)} x={120} y={520} color={C.green}>tick → ✓ · Undo → unticked</Tag>
    {f >= b(4) && f < b(5) && <ReferenceMap at={b(4)} cards={[{id: 'cp', name: 'previous', addr: '#P1', x: 120, y: 200, at: b(4), to: 'prev', w: 330}, {id: 'cn', name: 'next', addr: '#N1', x: 120, y: 640, at: b(4), to: 'next', w: 330}]}
      houses={listHouses(b(4), f, {newSlot: b(4, 20), reuse: b(4, 50)})} edgeStart />}
    {f >= b(4) && f < b(5) && <Tag at={b(4, 60)} x={560} y={40} color={C.green}>copy what you change · reuse what you don't</Tag>}
    {f >= b(5) && <>
      <Code file={SF.b09} lines={innerFn(SF.b09, 'handleDelete')} at={b(5)} x={120} y={150} w={1000} size={32} focus={[{lines: [lineOf(SF.b09, 'tasks.filter(')], at: b(5, 20)}]} />
      <App2 at={b(5)} x={1160} y={150} w={640} h={620} s={0.6} v={{likes: 0, plus3: true, toolbar: {text: '', undo: true}, checks: true, del: true, tasks}}
        clicks={{del1: [del], undo: [undo2]}} cursor={f < undo2 - 10 ? 'del1' : 'undo'} flashes={[{at: del + 4, els: allEls(2)}, {at: undo2 + 4, els: allEls()}]} />
      <Tag at={b(5, 40)} x={120} y={460} color={C.green}>filter → a new array · Undo brings it back</Tag>
    </>}
  </AbsoluteFill>;
};
const A16_V = {likes: 0, plus3: true, toolbar: {undo: true}, del: true, tasks: {length: 5}};
const A16_G = appGeo(640, 0.9, A16_V);
/** After the Add: all five rows, Delete buttons included; the top edge sits just under the toolbar, so Add is fully out (G7 r2 NEW-F4). */
const a16Zoom = appFrame(640, 560, 0.9, A16_V, union(A16_G.row(0), A16_G.row(4)), 1.2, {y0: A16_G.add![3] + 4});
const A16: React.FC = () => {
  const {b, f} = useBeats();
  const add = b(2, 6);
  const tasks = f >= add + 2 ? [...TASKS3, {t: 'Task 4'}, {t: 'Task 4'}] : TASKS3;
  const sl = linesOf(SF.b10a, 'setTasks((prev) => {')[0];
  return <AbsoluteFill>
    <Code file={SF.b10a} lines={[sl - 1, sl + 4]} at={b(0)} x={120} y={150} w={1000} size={32} title="Board.tsx (s10a) · handleAdd"
      focus={[{lines: [sl, sl + 1, sl + 2, sl + 3], at: b(0, 20)}, {lines: [sl + 1], at: b(1, 40)}]} />
    <App2 at={b(0)} x={1160} y={150} w={640} h={560} s={0.9} v={{likes: 0, plus3: true, toolbar: {text: f >= add ? '' : 'Task 4', undo: true}, checks: true, del: true, tasks}}
      clicks={{add: [add]}} cursor="add" flashes={[{at: add + 4, els: allEls(5)}]} zoom={{at: add + 14, ...a16Zoom}} />
    <Tag at={b(2, 20)} x={1160} y={740} color={C.red}>the task twice</Tag>
    {f >= b(3) && f < b(5) && <Console at={b(3)} x={120} y={560} w={1000} h={420} count={false} lines={[{t: 'Encountered two children with the same key, `4`. …', at: b(3), kind: 'err'}]} />}
    <Tag at={b(4)} x={1160} y={840} color={C.amber} size={28}>key = task id · two equal keys → warning</Tag>
    <Next at={b(4, 30)} x={1160} y={930} topic="keys" n={3} />
    {f >= b(5) && <Panel at={b(5)} x={120} y={560} w={1000} accent={C.react} pad={26}>
      <div style={{fontFamily: MONO, fontSize: 30, lineHeight: 1.45}}>&lt;ul&gt;<br />
        {['1', '2', '3', '4', '4'].map((k, i) => <div key={i} style={{paddingLeft: 40, color: i >= 3 ? C.red : '#C9CFDC'}}>&lt;li key={'{'}{k}{'}'}&gt;{i >= 3 ? ' ← same id' : ''}</div>)}
      &lt;/ul&gt;</div>
    </Panel>}
  </AbsoluteFill>;
};
const A17_V = {likes: 0, plus3: true, toolbar: {undo: true}, del: true, tasks: {length: 4}};
const A17_G = appGeo(640, 1, A17_V);
const a17Zoom = appFrame(640, 420, 1, A17_V, union(A17_G.row(0), A17_G.row(3)), 1.1);
const A17: React.FC = () => {
  const {b, f} = useBeats();
  // dev-on = a warning (red); the other two look fine but still mutate (amber). Task title unchanged (owner item).
  const cols: [string, string, number, string][] = [['dev · Strict Mode on', '2 tasks + key warning', b(0, 20), C.red], ['dev · Strict Mode off', '1 task', b(1, 10), C.amber],
    ['production build', '1 task', b(1, 30), C.amber]];
  return <AbsoluteFill>
    <Txt at={b(0)} x={120} y={150} size={32} color={C.dim}>dev vs prod · why twice? the updater ran twice, and so did push</Txt>
    {cols.map(([h, v, at, c], i) => <Panel key={h} at={at} x={120 + i * 570} y={230} w={540} accent={c} pad={28}>
      <div style={{fontSize: 30, color: c, fontWeight: 700}}>{h}</div><div style={{fontSize: 44, fontWeight: 800, marginTop: 8}}>{v}</div>
      <div style={{fontSize: 30, fontWeight: 700, marginTop: 8, color: c, display: 'flex', alignItems: 'center', gap: 10}}>
        {i === 0 ? <><Icon name="warn" size={30} color={c} /> warning</> : 'looks fine · still mutates'}</div></Panel>)}
    <Label at={b(1, 40)} x={120} y={450}>measured</Label>
    <Panel at={b(2)} x={120} y={510} w={1680} accent={C.red} pad={26}>
      <div style={{fontSize: 32, fontWeight: 750, whiteSpace: 'nowrap'}}>in every build: each Add still mutates the old list · an undo history would quietly change</div>
    </Panel>
    {f >= b(3) && f < b(4) && <Console at={b(3)} x={120} y={680} w={1680} h={300} count={false} lines={[
      {t: 'Encountered two children with the same key, `4`. …', at: b(3, 10), kind: 'err'}, {t: 'Encountered two children with the same key, `5`. …', at: b(3, 20), kind: 'err'}]} />}
    {f >= b(4) && <>
      <Code file={SF.b10b} lines={[lineOf(SF.b10b, 'setTasks((prev) => [...prev, newTask])'), lineOf(SF.b10b, 'setTasks((prev) => [...prev, newTask])')]} at={b(4)} x={120} y={660} w={1000} size={32} title="Board.tsx (s10b) · the pure version" />
      {/* G7 r2 NEW-B1: all four rows (Task 4 once), Delete buttons included, list text ≈ 24 px; the toolbar is fully out of the crop */}
      <App2 at={b(4, 20)} x={1160} y={630} w={640} h={420} s={1} v={{likes: 0, plus3: true, toolbar: {text: '', undo: true}, checks: true, del: true, tasks: [...TASKS3, {t: 'Task 4'}]}}
        flashes={[{at: b(4, 40), els: allEls(4)}]} zoom={{at: b(4, 20), ...a17Zoom}} />
      <Tag at={b(4, 50)} x={120} y={840} color={C.green}>Add → once</Tag>
    </>}
  </AbsoluteFill>;
};
const A18: React.FC = () => {
  const {b, f} = useBeats();
  const sort = b(3, 4), like = b(5, 6);
  const tasks = f >= like + 2 ? SORTED : TASKS3;
  return <AbsoluteFill>
    {f < b(4) && <Code file={SF.sortMut} lines={innerFn(SF.sortMut, 'handleSort')} at={b(0)} x={120} y={150} w={1000} size={32} title="Board.tsx · on screen only (variant s11-sort-mutate)"
      focus={[{lines: [lineOf(SF.sortMut, 'tasks.sort(byTitle)')], at: b(0, 20)}]} />}
    {f >= b(1) && f < b(4) && <Code file={SF.sortMut} lines={[lineOf(SF.sortMut, 'const byTitle'), lineOf(SF.sortMut, 'const byTitle')]} at={b(1)} x={120} y={830} w={1680} size={30} />}
    {f >= b(4) && <SameCheckGate x={120} y={180} at={b(4)} w={1000} below inputs={b(4)} oldV={<M>#A1</M>} newV={<M>#A1</M>} same={b(4, 30)} />}
    <Tag at={b(4, 50)} out={b(5)} x={120} y={520} color={C.grey}>sort reorders in place · returns the same array</Tag>
    {/* G7 r2 NEW-B2: no crop. The whole app at list text ≈ 23 px, so the titles, Sort A–Z and 👍 all stay readable; the badge sits under the last row */}
    <App2 at={b(0)} x={1160} y={150} w={640} h={650} s={1.05} v={{likes: f >= like + 2 ? 1 : 0, plus3: true, toolbar: {text: '', undo: true, sort: true}, checks: true, del: true, tasks}}
      clicks={{sort: [sort], like: [like]}} cursor={f >= b(2) && f < b(5) ? 'sort' : f >= b(5) ? 'like' : undefined}
      flashes={[{at: like + 4, els: allEls()}]} badge={f >= sort && f < like ? {last: 0} : undefined} badgeHi={b(3, 10)} />
    {f >= b(2) && f < b(3) && <Predict at={b(2)} y={400} q="You know the gate now. Click Sort A–Z?" />}
    <Tag at={b(3, 20)} out={b(5)} x={120} y={640} color={C.grey}>order unchanged · last click: 0</Tag>
    <Tag at={b(5, 30)} x={120} y={640} color={C.amber}>the like re-renders → the sorted order appears</Tag>
  </AbsoluteFill>;
};
const A19: React.FC = () => {
  const {b, f} = useBeats();
  const sort = b(1, 4);
  return <AbsoluteFill>
    <Code file={SF.b11} lines={innerFn(SF.b11, 'handleSort')} at={b(0)} x={120} y={150} w={1000} size={32} title="Board.tsx (s11)" focus={[{lines: [lineOf(SF.b11, 'toSorted')], at: b(0, 20)}]} />
    {/* G7 r2 NEW-F4: no crop, so Sort A–Z (just clicked) and Add stay whole; list text ≈ 23 px */}
    <App2 at={b(0)} x={1160} y={150} w={640} h={660} s={1.05} v={{likes: 0, plus3: true, toolbar: {text: '', undo: true, sort: true}, checks: true, del: true, tasks: f >= sort + 2 ? SORTED : TASKS3}}
      clicks={{sort: [sort]}} cursor="sort" flashes={[{at: sort + 4, els: allEls()}]} badge={f >= sort + 2 ? {last: 1} : undefined} />
    <Tag at={b(1, 20)} x={1160} y={840} color={C.commit}>reordered · 1 commit</Tag>
    {f >= b(2) && f < b(3) && <ListCard at={b(2)} x={120} y={380} w={1000} title="COPYING TWINS" accent={C.cyan} size={34} lines={[
      {t: <><M>sort</M> → <M color={C.cyan}>toSorted</M></>, at: b(2, 10)}, {t: <><M>reverse</M> → <M color={C.cyan}>toReversed</M></>, at: b(2, 30)},
      {t: <><M>splice</M> → <M color={C.cyan}>toSpliced</M></>, at: b(2, 50)}, {t: <><M>arr[i] = x</M> → <M color={C.cyan}>with(i, x)</M></>, at: b(2, 70)}]} />}
    {f >= b(3) && f < b(4) && <Code file={SF.tsconfig} lines={[4, 8]} at={b(3)} x={120} y={380} w={1000} size={32} title="tsconfig.json (starter)" focus={[{lines: [5], at: b(3, 10)}]} />}
    {f >= b(4) && <Snip at={b(4)} x={120} y={380} w={1000} title="before toSorted · still works (react.dev)" size={34} code={'const next = [...tasks]\nnext.sort(byTitle)'} />}
  </AbsoluteFill>;
};
const A20: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Deeper2 at={b(0)} />
    <Term at={b(0)} term="deep copy" name x={520} y={44} />
    <Snip at={b(0, 20)} x={120} y={150} w={1000} title="built into the browser" size={34} code={'structuredClone(task)'} />
    <Tag at={b(0, 50)} x={1160} y={180} color={C.cyan}>every level new</Tag>
    {f >= b(1) && <Console at={b(1)} x={120} y={360} w={1680} h={200} title="Chrome console" count={false} lines={[
      {t: "DataCloneError: Failed to execute 'structuredClone' on 'Window': onDone() {} could not be cloned.", at: b(1, 60), kind: 'err'}]} />}
    <Tag at={b(1, 20)} x={1160} y={280} color={C.red} size={26}>no functions · class objects → plain</Tag>
    {f >= b(2) && <Panel at={b(2)} x={120} y={600} w={820} accent={C.amber} pad={28}>
      <div style={{fontSize: 34, fontWeight: 750}}>everything new → memo sees all of it as changed</div>
    </Panel>}
    <Next at={b(2, 30)} x={120} y={800} topic="memo" n={36} />
    {f >= b(3) && <Panel at={b(3)} x={980} y={600} w={820} accent={C.green} pad={28}>
      <div style={{fontSize: 34, fontWeight: 750}}>default: copy the path you change · share the rest</div>
      <div style={{fontSize: 28, color: C.dim, marginTop: 8}}>Immer: a later video</div>
    </Panel>}
  </AbsoluteFill>;
};
const A21: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <CheckIn at={b(0)} y={260} lines={[
      {t: <>React compares <span style={{color: C.react}}>addresses</span> · change in place → React can't see it</>, at: b(0, 10)},
      {t: <><span style={{color: C.green}}>copy the path</span> you change · keep updaters <span style={{color: C.green}}>pure</span></>, at: b(1)}]} />
  </AbsoluteFill>;
};

export const SCENES_2: Record<string, React.FC> = {B1, B2, B3, B4, B5, B6, B7, B8, B9, B10, B11, A1, A2, A3, A4, A5, A6, A7, A8, A9, A10, A11, A12, A13, A14, A15, A16, A17, A18, A19, A20, A21};
void [Big, Icon];
