/** V02 scenes: cold open, intro, chapter 1 (state is a snapshot), chapter 2 (stale closures).
 *  Beat numbers (b(0), b(1)…) follow script.json; timing comes from timing.json `sents`. */
import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {CL} from '../../theme';
import {
  App2, Arrow, Big, CheckIn, Code, Console, Deeper2, Label, ListCard, M, Next, Opener, Panel, Pill, Question, SF, Snip, Strike, TASKS3, Tag, Term,
  Thumb, Txt, allEls, appPt, boardRendered, innerFn, lineOf, stepVal, useBeats, C, MONO, Icon,
} from './parts';
import type {LogLine} from './parts';
import {SnapshotStrip, TimeAxis, Timeline} from '../../edu/diagrams';

const three = (t: number, gap = 3) => [t, t + gap, t + 2 * gap];
const saves = (t: number, from = 1, gap = 3): LogLine[] => [0, 1, 2].map((i) => ({t: `like saved (#${from + i})`, at: t + i * gap}));

/* ============================== COLD OPEN */
const C1: React.FC = () => {
  const {b, f} = useBeats();
  const clicks = three(b(1, 8));
  const save = b(2);
  const likes = stepVal(f, [[0, 0], [save, 1]]);
  return <AbsoluteFill>
    <App2 at={0} x={120} y={150} w={1000} h={760} v={{likes, tasks: TASKS3}} clicks={{like: clicks}} cursor={f < b(3) ? 'like' : undefined}
      flashes={[{at: save + 2, els: allEls()}]} zoom={{at: b(3), scale: 2.2, ox: 860, oy: 50}} out={b(5)} />
    <Label at={b(0, 10)} out={b(2)} x={140} y={930}>api.ts · fake server · 800 ms</Label>
    <Console at={b(0)} lines={saves(save)} />
    <Label at={b(4)} x={1180} y={420} color={C.green}>no errors · no warnings</Label>
    {f >= b(5) && <Code file={SF.b00} lines={innerFn(SF.b00, 'handleLike')} at={b(5)} x={120} y={170} w={1000} size={32}
      focus={[{lines: [lineOf(SF.b00, 'await saveLike()'), lineOf(SF.b00, 'setLikes(likes + 1)')], at: b(5, 30)}]} />}
    {f >= b(6) && <Panel at={b(6)} x={120} y={480} w={1000} accent={C.red} pad={36}>
      <div style={{display: 'flex', alignItems: 'center', gap: 40}}>
        <Icon name="cart" size={120} color={C.amber} />
        <div>
          <div style={{fontSize: 30, color: C.dim}}>same bug, in a shop</div>
          <div style={{fontSize: 60, fontWeight: 850}}>3 added → <span style={{color: C.red}}>1 shown</span></div>
        </div>
      </div>
    </Panel>}
  </AbsoluteFill>;
};
const Clip: React.FC<{at: number; x: number; y: number; label: string; out: number; children: React.ReactNode}> = ({at, x, y, label, out, children}) => <>
  {children}
  <Pill at={at} out={out} x={x} y={y - 64} accent={C.amber} size={28}>{label}</Pill>
</>;
const C2: React.FC = () => {
  const {b, f} = useBeats();
  const out = b(3);
  const addAt = b(1, 20), plusAt = b(1, 60), undoAt = b(2, 40);
  return <AbsoluteFill>
    {f < out + 12 && <>
      <Clip at={b(0)} x={120} y={200} label="1 · the log is one step behind" out={out}>
        <App2 at={b(0)} out={out} x={120} y={200} w={500} h={360} s={0.62} v={{likes: 1, tasks: TASKS3}} />
        <Console at={b(0)} out={out} x={630} y={200} w={320} h={360} count={false} lines={[{t: 'likes is 0', at: b(0, 10)}]} />
      </Clip>
      <Clip at={b(1)} x={1000} y={200} label="2 · the new task shows up late" out={out}>
        <App2 at={b(1)} out={out} x={1000} y={200} w={800} h={360} s={0.46} clicks={{add: [addAt], plus3: [plusAt]}}
          v={{likes: stepVal(f, [[0, 0], [plusAt, 3]]), plus3: true, toolbar: {text: 'Ghost task'}, tasks: f >= plusAt ? [...TASKS3, {t: 'Ghost task'}] : TASKS3}} />
      </Clip>
      <Clip at={b(2)} x={120} y={640} label="3 · Undo doesn't undo" out={out}>
        <App2 at={b(2)} out={out} x={120} y={640} w={830} h={330} s={0.54} clicks={{undo: [undoAt]}}
          v={{likes: 0, plus3: true, toolbar: {text: '', undo: true}, checks: true, tasks: [{t: 'Write the plan', done: true}, TASKS3[1], TASKS3[2]]}} />
      </Clip>
      <Clip at={b(2, 20)} x={1000} y={640} label="4 · the scroll stops one short" out={out}>
        <App2 at={b(2, 20)} out={out} x={1000} y={640} w={800} h={330} s={0.52}
          v={{likes: 0, plus3: true, toolbar: {text: '', undo: true, sort: true}, checks: true, del: true, scroll: 5,
            tasks: [...TASKS3, {t: 'Task 4'}, {t: 'Task 5'}, {t: 'Task 6'}]}} />
      </Clip>
    </>}
    {f >= out && <>
      <Txt at={out} x={0} y={330} w={1920} size={30} color={C.react} weight={700}><div style={{textAlign: 'center', letterSpacing: 6}}>VIDEO 2</div></Txt>
      <Big at={out + 6} y={380} size={100} center>Why is my state not updating?</Big>
      <Txt at={out + 20} x={0} y={560} w={1920} size={38}><div style={{textAlign: 'center'}}>State is a snapshot · React 19</div></Txt>
    </>}
  </AbsoluteFill>;
};

/* ============================== INTRO */
const I1: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Panel at={b(0)} x={120} y={150} w={820} accent={C.react}>
      <div style={{fontSize: 26, letterSpacing: 4, color: C.react, fontWeight: 750}}>BEFORE THIS VIDEO</div>
      <div style={{fontSize: 40, fontWeight: 750, marginTop: 12}}>Video 1 · Why did my component render?</div>
      <div style={{fontSize: 32, color: '#C9CFDC', marginTop: 14}}>render · commit · Strict Mode</div>
    </Panel>
    <Panel at={b(0, 20)} x={980} y={150} w={820} accent={C.violet}>
      <div style={{fontSize: 26, letterSpacing: 4, color: C.violet, fontWeight: 750}}>SERIES MAP</div>
      <div style={{display: 'flex', gap: 14, marginTop: 18}}>
        {[1, 2, 3, 4, 5, 6].map((n) => <div key={n} style={{width: 96, height: 72, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32,
          fontWeight: 800, background: n === 2 ? `${C.react}33` : 'rgba(255,255,255,0.05)', border: `2px solid ${n === 2 ? C.react : 'rgba(255,255,255,0.15)'}`,
          color: n === 2 ? C.react : C.dim}}>{n}</div>)}
      </div>
      <div style={{fontSize: 30, marginTop: 14, color: C.react, fontWeight: 700}}>you are here · video 2</div>
    </Panel>
    <Panel at={b(1)} x={120} y={470} w={1000} accent={C.green}>
      <div style={{fontSize: 26, letterSpacing: 4, color: C.green, fontWeight: 750}}>CODE ALONG</div>
      <div style={{fontFamily: MONO, fontSize: 38, marginTop: 10}}>steps/s01-starter</div>
      <div style={{fontFamily: MONO, fontSize: 32, marginTop: 18, color: '#C9CFDC', lineHeight: 1.6}}>$ npm install<br />$ npm run dev</div>
      <div style={{fontSize: 30, marginTop: 16, color: C.dim}}>every step has its own folder · link below</div>
    </Panel>
    <Panel at={b(1, 30)} x={1160} y={470} w={640} accent={C.amber} pad={30}>
      <div style={{fontSize: 34, fontWeight: 650, lineHeight: 1.35}}>What's new in the starter is shown when we first use it.</div>
    </Panel>
  </AbsoluteFill>;
};

/* ============================== CHAPTER 1 · STATE IS A SNAPSHOT */
const N1: React.FC = () => {
  const {b, f} = useBeats();
  const BOARD1: [number, number] = [6, 13]; // Board's body: the log, likes, the JSX
  const BOARD2: [number, number] = [10, 18]; // s02: the JSX with the new onLike body
  const flashes = [0, 1, 2, 3].map((k) => ({at: b(1, 30 + k * 40), els: allEls()}));
  return <AbsoluteFill>
    <Opener num={1} title="Set doesn't change your variable" sub="State is a snapshot" until={b(1)}>
      {f < b(3) && <Code file={SF.b01} lines={BOARD1} at={b(1)} x={120} y={130} w={1680} focus={[{lines: [lineOf(SF.b01, "console.log('Board rendered')")], at: b(1, 10)}]} />}
      {f >= b(3) && f < b(4) && <>
        <ListCard at={b(3)} x={120} y={130} w={1680} title="THREE TOOLS, THREE COUNTS" lines={[
          {t: <><span style={{color: C.amber}}>console log</span> = Board was <b>called</b></>, at: b(3, 6)},
          {t: <><span style={{color: C.commit}}>pink flash</span> = a component was <b>committed</b></>, at: b(3, 40)},
          {t: <><span style={{color: C.react}}>badge</span> = the <b>page changed</b> · keep all three in view</>, at: b(3, 80)}]} size={40} />
      </>}
      {f >= b(4) && f < b(5) && <Code file={SF.b01} lines={BOARD1} at={b(4)} x={120} y={130} w={1680} focus={[{lines: [lineOf(SF.b01, 'onLike={() => setLikes(likes + 1)}')], at: b(4, 10)}]} />}
      {f >= b(5) && <Code file={SF.b02} lines={BOARD2} at={b(5)} x={120} y={130} w={1680} size={30}
        reveal={[b(5), b(5), b(5), b(5), b(5), b(5, 10), b(5, 20), b(5, 10), b(5, 10)]}
        focus={[{lines: [lineOf(SF.b02, "console.log('likes is', likes)")], at: b(5, 30)}]} />}
      <App2 at={b(1)} x={120} y={650} w={1000} h={340} s={0.62} v={{likes: 0, tasks: TASKS3}} flashes={flashes} badge={{last: null, total: 0}} badgeHi={b(2)} />
      <Console at={b(1)} x={1160} y={650} w={640} h={340} lines={boardRendered(b(1, 6))} />
    </Opener>
  </AbsoluteFill>;
};
const N2: React.FC = () => {
  const {b, f} = useBeats();
  const c1 = b(0, 4), c2 = b(2, 40);
  const logs: LogLine[] = [{t: 'likes is 0', at: c1 + 1}, ...boardRendered(c1 + 3), {t: 'likes is 1', at: c2 + 1}, ...boardRendered(c2 + 3)];
  const likes = stepVal(f, [[0, 0], [c1 + 3, 1], [c2 + 3, 2]]);
  return <AbsoluteFill>
    <App2 at={0} x={120} y={150} w={1000} h={760} v={{likes, tasks: TASKS3}} clicks={{like: [c1, c2]}} cursor="like"
      flashes={[{at: c1 + 5, els: allEls()}, {at: c2 + 5, els: allEls()}, ...[0, 1, 2].map((k) => ({at: b(4, 20 + k * 36), els: allEls()}))]}
      badge={{last: f >= c1 + 3 ? 1 : null, total: f >= c2 + 3 ? 2 : f >= c1 + 3 ? 1 : 0}} />
    <Console at={0} lines={logs} />
    {f >= b(1) && f < b(2) && <>
      <Pill at={b(1)} x={300} y={930} accent={C.commit} size={34}><span style={{display: 'inline-flex', alignItems: 'center', gap: 10}}>screen: <Thumb size={30} /> 1</span></Pill>
      <Pill at={b(1, 20)} x={1240} y={930} accent={C.amber} size={34}>console: likes is 0</Pill>
    </>}
    <Tag at={b(2, 60)} out={b(3)} x={680} y={930} color={C.amber} size={32}>the log is always one step behind</Tag>
    <Label at={b(3)} out={b(4)} x={1130} y={930}>dev · Strict Mode on · Board rendered ×2 per click</Label>
    <Tag at={b(4, 10)} out={b(5)} x={1240} y={930} color={C.commit}>one round of flashes = 1 commit</Tag>
    <Tag at={b(5, 20)} x={1060} y={930} color={C.green}>handlers run once · likes is … ×1 per click</Tag>
  </AbsoluteFill>;
};
const N3: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    {f < b(4) && <>
      <div style={{position: 'absolute', left: 160, top: 150}}>
        <Panel at={b(0)} x={0} y={0} w={820} accent={C.amber} pad={36}>
          <div style={{fontSize: 26, color: C.dim}}>the usual explanation</div>
          <div style={{fontSize: 52, fontWeight: 800, marginTop: 8}}>“set is async, just wait”</div>
        </Panel>
        <Txt at={b(1)} x={840} y={10} size={120} color={C.amber} weight={900}>?</Txt>
      </div>
      <Timeline x={1040} y={180} w={760} at={b(1, 10)} segs={[
        {label: 'handler', color: C.amber, at: b(1, 10)}, {label: 'screen updates', color: C.commit, at: b(1, 40), sub: 'a moment later'}]} />
      <Panel at={b(2)} x={160} y={470} w={760} accent={C.green} pad={30}>
        <div style={{fontSize: 30, color: C.dim}}>later</div>
        <div style={{fontSize: 44, fontWeight: 800}}>→ the next render <span style={{color: C.green}}>✓</span></div>
      </Panel>
      <Panel at={b(2, 60)} x={1000} y={470} w={760} accent={C.red} pad={30}>
        <div style={{fontSize: 30, color: C.dim}}>your variable</div>
        <div style={{fontSize: 44, fontWeight: 800}}>→ never changes <span style={{color: C.red}}>✗</span></div>
      </Panel>
      {f >= b(3) && <>
        <div style={{position: 'absolute', left: 160, top: 720, transform: `rotate(${(f - b(3)) * 6}deg)`}}><Icon name="clock" size={150} color={C.amber} /></div>
        <Txt at={b(3)} x={360} y={740} w={900} size={44} color={C.text} weight={700}>an hour later: likes is still 0</Txt>
        <Tag at={b(3, 60)} x={360} y={830} color={C.react}>proof in chapter 2</Tag>
      </>}
    </>}
    {f >= b(4) && <>
      <Code file={SF.b02} lines={[5, 9]} at={b(4)} x={120} y={200} w={1200} size={36} focus={[{lines: [lineOf(SF.b02, 'const [likes, setLikes] = useState(0)')], at: b(4, 20)}]} />
      <Tag at={b(5)} x={1380} y={330} color={C.react} size={34}>const · never reassigned</Tag>
      <Txt at={b(5, 30)} x={120} y={560} w={1600} size={40} color={C.text} weight={650}>Not by you, and not by React.</Txt>
    </>}
  </AbsoluteFill>;
};
const N4: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Kick at={b(0)}>ONE CARD PER RENDER</Kick>
    <SnapshotStrip x={160} y={230} at={b(0)} gap={160} cards={[
      {n: 0, at: b(0), vals: [{k: 'likes', v: '0'}], handlers: [{name: 'onLike', hi: b(3)}], grey: b(4)},
      {n: 1, at: b(2), vals: [{k: 'likes', v: '1'}], handlers: [{name: 'onLike', at: b(3), hi: b(3)}]},
    ]} />
    <Arrow at={b(2)} x={608} y={330} w={140} color={C.react} />
    <Txt at={b(2)} x={608} y={238} w={140} size={28} color={C.dim}><div style={{textAlign: 'center', lineHeight: 1.15}}>renders<br />again</div></Txt>
    <ListCard at={b(1)} x={1240} y={230} w={560} title="THE CLICK, STEP BY STEP" accent={C.amber} size={34} lines={[
      {t: <>1 · <M>setLikes(0 + 1)</M></>, at: b(1, 30)},
      {t: <>2 · <M>log → 'likes is 0'</M></>, at: b(1, 90)},
      {t: <span style={{color: C.dim}}>3 · handler ends</span>, at: b(1, 150)},
      {t: <span style={{color: C.react}}>4 · React calls Board: useState → 1</span>, at: b(2, 20)}]} />
    <Txt at={b(3)} x={160} y={640} w={1000} size={38} color={C.text} weight={650}>a brand new likes · a brand new onLike · a new call of Board</Txt>
    <Tag at={b(4, 20)} x={160} y={760} color={C.grey}>render #0 still exists · its onLike still reads 0</Tag>
  </AbsoluteFill>;
};
/** Small top-left kicker for the diagram type (screen only). */
const Kick: React.FC<{at: number; children: React.ReactNode}> = ({at, children}) => <Txt at={at} x={120} y={130} size={26} color={C.dim} weight={700}>{children}</Txt>;
const N5: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Term at={b(0)} term="snapshot" />
    <SnapshotStrip x={120} y={290} at={b(0)} w={400} gap={40} cards={[
      {n: 0, at: b(0), label: b(0, 20), vals: [{k: 'props', v: '{…}', at: b(2), hi: b(2, 10)}, {k: 'likes', v: '0', hi: b(1, 20)}],
        handlers: [{name: 'onLike', hi: b(1, 20)}]},
      {n: 1, at: b(0, 10), label: b(0, 20), vals: [{k: 'props', v: '{…}', at: b(2)}, {k: 'likes', v: '1'}], handlers: [{name: 'onLike'}]},
    ]} />
    <Tag at={b(1, 20)} out={b(2)} x={120} y={720} color={C.amber}>onLike sees likes = 0 · nothing else</Tag>
    <Tag at={b(2, 10)} x={120} y={720} color={C.react}>each render: its own props · state · handlers</Tag>
    {f >= b(3) && f < b(5) && <>
      <Code file={SF.b02} lines={[14, 17]} at={b(3)} x={1000} y={220} w={820} size={30} title="Board.tsx · real code" />
      <Snip at={b(3, 40)} x={1000} y={520} w={820} title="the same handler in render #0 (likes → 0)" size={32}
        code={"onLike={() => {\n  setLikes(0 + 1)\n  console.log('likes is', 0)\n}}"} focus={[{lines: [3], at: b(4)}]} />
      <Tag at={b(4, 10)} x={1000} y={830} color={C.red}>can't possibly log 1</Tag>
    </>}
    {f >= b(5) && <>
      <Snip at={b(5)} x={1000} y={220} w={820} title={`Board.tsx · Header (line ${lineOf(SF.b02, '<button onClick={onLike}>')})`} size={30} code={'<button onClick={onLike}>👍 {likes}</button>'} />
      <Snip at={b(5, 40)} x={1000} y={420} w={820} title="render #0 (likes → 0)" size={30} code={'<button onClick={onLike}>👍 {0}</button>'} />
      <Tag at={b(5, 70)} x={1000} y={600} color={C.react}>baked in, like the handler</Tag>
    </>}
  </AbsoluteFill>;
};
/** An elbow arrow (SVG polyline) that draws itself from `at`; `label` sits above the last segment. */
const Elbow: React.FC<{at: number; pts: [number, number][]; color: string; label?: string; out?: number}> = ({at, pts, color, label, out}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [at, at + 18], [0, 1], CL) * (out !== undefined ? 1 - interpolate(f, [out, out + 10], [0, 1], CL) : 1);
  const len = pts.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
  const [ax, ay] = pts[pts.length - 2], [ex, ey] = pts[pts.length - 1];
  const ang = Math.atan2(ey - ay, ex - ax);
  return <>
    <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: p > 0 ? 1 : 0}}>
      <polyline points={pts.map((q) => q.join(',')).join(' ')} fill="none" stroke={color} strokeWidth={4} strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} />
      {p > 0.95 && <polygon points={`${ex},${ey} ${ex - 20 * Math.cos(ang - 0.45)},${ey - 20 * Math.sin(ang - 0.45)} ${ex - 20 * Math.cos(ang + 0.45)},${ey - 20 * Math.sin(ang + 0.45)}`} fill={color} />}
    </svg>
    {label && <div style={{position: 'absolute', left: Math.min(ax, ex), width: Math.abs(ex - ax), top: Math.min(ay, ey) - 48, textAlign: 'center', fontSize: 30, color: C.dim, opacity: p}}>{label}</div>}
  </>;
};
const N4B: React.FC = () => {
  const {b} = useBeats();
  const like = appPt(620, 0.72, {likes: 1, tasks: TASKS3}, 'like');
  return <AbsoluteFill>
    <SnapshotStrip x={120} y={200} at={b(0)} w={440} gap={80} cards={[
      {n: 0, at: b(0), vals: [{k: 'likes', v: '0'}], handlers: [{name: 'onLike', hi: b(2)}]},
      {n: 1, at: b(0, 10), vals: [{k: 'likes', v: '1'}, {k: 'button', v: '{1}', at: b(1), hi: b(1, 10)}], handlers: [{name: 'onLike'}]},
    ]} />
    <Txt at={b(0)} x={120} y={140} size={28} color={C.dim}>handler from render #0</Txt>
    <Txt at={b(0, 10)} x={640} y={140} size={28} color={C.dim}>button from render #1</Txt>
    {/* b1: zoom on the like button so 👍 1 is big; the arrow runs from render #1's button row to it (G7 F-4) */}
    <App2 at={b(0)} x={1180} y={150} w={620} h={400} s={0.72} v={{likes: 1, tasks: TASKS3}} zoom={{at: b(1), scale: 2.4, ...like}} />
    <Console at={b(0)} x={1180} y={580} w={620} h={200} count={false} lines={[{t: 'likes is 0', at: b(0)}]} />
    <Arrow at={b(1, 10)} x={1090} y={346} w={545} rot={-5.5} color={C.commit} />
    <Tag at={b(1, 30)} out={b(3)} x={640} y={490} color={C.commit} size={30}>drawn by render #1</Tag>
    {/* b2: from render #0's onLike, down and across to the console line it logged (G7 F-5) */}
    <Elbow at={b(2, 10)} pts={[[206, 388], [206, 690], [1168, 690]]} color={C.amber} label="render #0's onLike logged this" />
    {/* b3 */}
    <Code file={SF.b02} lines={[7, 7]} at={b(3)} x={120} y={800} w={1000} size={32} focus={[{lines: [7], at: b(3, 10)}]} />
    <Tag at={b(3, 30)} x={1180} y={830} color={C.react}>useState(0): initial value · first render only</Tag>
  </AbsoluteFill>;
};
const N5B: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Question at={b(0)} out={b(1)} y={360} label="THINK ABOUT IT" q="Why snapshots?" />
    {f >= b(1) && f < b(4) && <>
      <SnapshotStrip x={120} y={200} at={b(1)} cards={[{n: 0, at: b(1), vals: [{k: 'likes', v: '0', hi: b(1, 20)}, {k: 'button', v: '{0}', hi: b(1, 30)}],
        handlers: [{name: 'onLike', hi: b(1, 40)}, {name: 'every line', hi: b(1, 50)}]}]} />
      <Txt at={b(1, 60)} x={120} y={600} w={440} size={34} color={C.green} weight={700}>inside one render, everything agrees</Txt>
    </>}
    {f >= b(2) && f < b(3) && <>
      <Snip at={b(2)} x={660} y={220} w={1100} title="what if likes changed mid-handler? (not how React works)" size={34}
        code={'console.log(likes)   // 0\nsetLikes(likes + 1)\nconsole.log(likes)   // 1 ?'} />
      <Strike at={b(2, 80)} x={680} y={380} w={1060} />
      <Txt at={b(2, 80)} x={1340} y={388} size={52} color={C.red} weight={900}>✗</Txt>
      <Tag at={b(2, 100)} x={660} y={560} color={C.red}>two lines disagree = a hard bug to read</Tag>
    </>}
    {f >= b(3) && f < b(4) && <>
      <Panel at={b(3)} x={660} y={200} w={420} accent={C.green} pad={30}>
        <div style={{fontSize: 26, color: C.green, fontWeight: 750, letterSpacing: 3}}>REACT'S STORE</div>
        <div style={{fontFamily: MONO, fontSize: 40, marginTop: 10}}>likes: 0 → 1 → …</div>
        <div style={{fontSize: 28, color: C.dim, marginTop: 8}}>outside your function</div>
      </Panel>
      <Arrow at={b(3, 30)} x={1100} y={290} w={100} color={C.green} />
      <SnapshotStrip x={1220} y={200} at={b(3, 40)} w={280} gap={30} size={30} cards={[{n: 0, at: b(3, 40), vals: [{k: 'likes', v: '0'}]}, {n: 1, at: b(3, 60), vals: [{k: 'likes', v: '1'}]}]} />
    </>}
    {f >= b(4) && <>
      <Question at={b(4)} y={150} label="QUICK CHECK · FIRST CLICK" q="What do the two logs print?" />
      <Snip at={b(4, 20)} x={410} y={480} w={1100} title="on screen only" size={36} code={'console.log(likes)\nsetLikes(likes + 1)\nconsole.log(likes)'} />
      <Console at={b(5)} x={1540} y={480} w={300} h={260} count={false} lines={[{t: '0', at: b(5)}, {t: '0', at: b(5, 10)}]} />
      <Tag at={b(5, 30)} x={410} y={800} color={C.react}>same snapshot, before and after</Tag>
    </>}
  </AbsoluteFill>;
};
const N6: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <SnapshotStrip x={160} y={240} at={b(0)} cards={[
      {n: 0, at: b(0), photo: b(0, 20), vals: [{k: 'likes', v: '0'}], handlers: [{name: 'onLike', hi: b(3)}]},
      {n: 1, at: b(1, 10), photo: b(1, 10), vals: [{k: 'likes', v: '1'}], handlers: [{name: 'onLike'}]},
    ]} />
    <div style={{position: 'absolute', left: 160, top: 110}}><Icon name="camera" size={64} color={C.react} /></div>
    <Txt at={b(0)} x={250} y={118} size={34} color={C.text} weight={700}>each render takes a photo of the state</Txt>
    <Txt at={b(1)} x={760} y={660} size={32} color={C.dim}>clicking later: React just takes a new photo</Txt>
    {f >= b(2) && f < b(3) && <Panel at={b(2)} x={1180} y={240} w={640} accent={C.react} pad={34}>
      <div style={{fontSize: 40, fontWeight: 700, lineHeight: 1.3}}>“Unlike a photograph … the UI snapshot is interactive.”</div>
      <div style={{fontSize: 28, color: C.dim, marginTop: 14}}>react.dev</div>
    </Panel>}
    {f >= b(3) && <>
      <Arrow at={b(3, 10)} x={420} y={600} w={300} rot={30} color={C.amber} />
      <Pill at={b(3, 30)} x={560} y={780} accent={C.amber} size={34}><span style={{display: 'inline-flex', alignItems: 'center', gap: 10}}>old onLike → setLikes(0 + 1) → <Thumb size={32} /></span></Pill>
    </>}
    {f >= b(4) && <>
      <App2 at={b(4)} x={1240} y={300} w={560} h={330} s={0.6} v={{likes: 1, tasks: TASKS3}} />
      <Pill at={b(4, 10)} x={1240} y={760} accent={C.red} size={30}>cold open: 3 clicks → 1</Pill>
    </>}
  </AbsoluteFill>;
};
const N7: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Big at={b(0)} y={300} size={70} center>If <M color={C.react}>setLikes</M> doesn't change <M color={C.react}>likes</M>…</Big>
    <Big at={b(0, 60)} y={420} size={70} center color={C.amber}>what does it actually change?</Big>
    {f >= b(1) && <Pill at={b(1)} x={800} y={600} accent={C.react} size={32}>answer: chapter 3</Pill>}
  </AbsoluteFill>;
};
const N8: React.FC = () => {
  const {b, f} = useBeats();
  const click = b(1, 10);
  return <AbsoluteFill>
    {f < b(4) && <>
      <Snip at={b(0)} x={120} y={150} w={1000} title="on screen only · not a step" size={36} code={'const next = likes + 1\nsetLikes(next)\nconsole.log(next)'}
        focus={[{lines: [1], at: b(1)}, {lines: [2], at: b(1, 30)}, {lines: [3], at: b(1, 60)}]} />
      <App2 at={b(1)} x={1160} y={150} w={640} h={420} s={0.75} v={{likes: f >= click + 3 ? 1 : 0, tasks: TASKS3}} clicks={{like: [click]}} flashes={[{at: click + 5, els: allEls()}]} />
      <Console at={b(1)} x={1160} y={600} w={640} h={200} count={false} lines={[{t: '1', at: click + 1}]} />
    </>}
    {f >= b(2) && f < b(4) && <>
      <Panel at={b(2)} x={120} y={460} w={480} accent={C.amber} pad={28}>
        <div style={{fontFamily: MONO, fontSize: 40, fontWeight: 800}}>next = 1</div>
        <div style={{fontSize: 30, color: C.dim, marginTop: 6}}>yours · lives in this handler</div>
      </Panel>
      <Panel at={b(2, 40)} x={640} y={460} w={480} accent={C.react} pad={28}>
        <div style={{fontFamily: MONO, fontSize: 40, fontWeight: 800}}>likes = 1</div>
        <div style={{fontSize: 30, color: C.dim, marginTop: 6}}>React's · arrives in render #1</div>
      </Panel>
      <Txt at={b(2, 80)} x={120} y={660} w={1000} size={34} color={C.text}>equal values · not the same variable</Txt>
    </>}
    {f >= b(3) && f < b(4) && <Snip at={b(3)} x={120} y={760} w={1000} title="example · not our app" size={32} code={"setLikes(next)\nshowMessage(next + ' likes')"} />}
    {f >= b(4) && <>
      <Code file={SF.b02} lines={[11, 18]} at={b(4)} x={120} y={200} w={1100} size={34} focus={[{lines: [16], at: b(4, 20)}]} />
      <Tag at={b(4, 30)} x={1280} y={400} color={C.grey}>back to s02 · the log returns</Tag>
    </>}
  </AbsoluteFill>;
};
const N9: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <CheckIn at={b(0)} y={260} lines={[
      {t: <>set → asks for a new render · <span style={{color: C.green}}>your snapshot never changes</span></>, at: b(0, 10)},
      {t: <>need it now? <span style={{color: C.amber}}>compute <M>next</M></span> from the snapshot you have</>, at: b(1)}]} />
  </AbsoluteFill>;
};

/* ============================== CHAPTER 2 · STALE CLOSURES */
const L1: React.FC = () => {
  const {b, f} = useBeats();
  const H = innerFn(SF.b03, 'handleLike');
  return <AbsoluteFill>
    <Opener num={2} title="Stale closures" sub="The bug from the cold open" until={b(1)}>
      <Code file={SF.b03} lines={[6, H[1]]} at={b(1)} x={120} y={150} w={940} size={32}
        reveal={[b(1), b(1), b(1), b(1), b(1), b(1, 20), b(1, 30), b(1, 40), b(1, 50)]}
        focus={[{lines: [lineOf(SF.b03, 'await saveLike()'), lineOf(SF.b03, 'setLikes(likes + 1)')], at: b(2)}, {lines: [lineOf(SF.b03, 'await saveLike()')], at: b(5)}]} />
      {f >= b(3) && <Code file={SF.api} lines={[5, 13]} at={b(3)} x={1090} y={150} w={770} size={26} title="api.ts · came with the starter"
        focus={[{lines: [lineOf(SF.api, 'console.log'), lineOf(SF.api, '}, 800)')], at: b(3, 30)}]} />}
      <Tag at={b(4)} x={1090} y={780} color={C.amber}>fixed delay = repeatable bug</Tag>
      <Tag at={b(5)} x={120} y={780} color={C.react}>await = pause this function, not the page</Tag>
    </Opener>
  </AbsoluteFill>;
};
const L2: React.FC = () => {
  const {b, f} = useBeats();
  const clicks = three(b(0, 6));
  const save = clicks[0] + 24;
  return <AbsoluteFill>
    <App2 at={0} x={120} y={150} w={1000} h={760} v={{likes: f >= save ? 1 : 0, tasks: TASKS3}} clicks={{like: clicks}} cursor="like" flashes={[{at: save + 2, els: allEls()}]} />
    <Console at={0} lines={saves(save)} />
    <Label at={b(0)} x={140} y={922}>three clicks · 100 ms apart</Label>
    <Tag at={b(1, 20)} x={1180} y={560} color={C.red} size={34}>3 saved · button says 1</Tag>
  </AbsoluteFill>;
};
const L3: React.FC = () => {
  const {b, f} = useBeats();
  const clicks = three(b(1, 6));
  const likes = stepVal(f, [[0, 0], [clicks[0] + 2, 1], [clicks[1] + 2, 2], [clicks[2] + 2, 3]]);
  return <AbsoluteFill>
    {f < b(4) && <Code file={SF.noawait} lines={innerFn(SF.noawait, 'handleLike')} at={b(0)} x={120} y={150} w={1000} size={32} title="Board.tsx · on screen only (variant s03-noawait)"
      focus={[{lines: [lineOf(SF.noawait, 'saveLike()')], at: b(0, 20)}]} />}
    {f >= b(4) && <Code file={SF.b03} lines={innerFn(SF.b03, 'handleLike')} at={b(4)} x={120} y={150} w={1000} size={32} title="Board.tsx · await restored (s03)"
      focus={[{lines: [lineOf(SF.b03, 'await saveLike()')], at: b(4, 10)}]} />}
    {f < b(3) && <App2 at={b(1)} out={b(3)} x={120} y={470} w={1000} h={510} s={1.0} v={{likes, tasks: TASKS3}} clicks={{like: clicks}} cursor="like"
      flashes={clicks.map((c) => ({at: c + 4, els: allEls()}))} />}
    <Console at={b(1)} x={1160} y={150} w={640} h={600} lines={saves(clicks[0] + 24)} />
    <Tag at={b(2)} out={b(3)} x={1160} y={800} color={C.amber}>counted before the server said yes</Tag>
    {f >= b(3) && <>
      <SnapshotStrip x={120} y={520} at={b(3)} out={b(4)} w={300} gap={40} size={32} cards={[0, 1, 2].map((n) => ({n, at: b(3, n * 20), vals: [{k: 'likes', v: String(n)}]}))} />
      <Txt at={b(3, 60)} out={b(4)} x={120} y={830} w={1000} size={32} color={C.commit} weight={700}>3 commits, right after the 3 clicks · each click ran a newer handler</Txt>
    </>}
    <Tag at={b(4, 30)} x={1160} y={800} color={C.green}>the server isn't broken: 3 saves</Tag>
  </AbsoluteFill>;
};
const L3B: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Snip at={b(0)} x={120} y={200} w={1100} title="Board.tsx · on screen only" size={36}
      code={'async function handleLike() {\n  await saveLike()\n  const current = likes\n  setLikes(likes + 1)\n}'} focus={[{lines: [3], at: b(0, 30)}]} />
    <Pill at={b(1)} x={1260} y={330} accent={C.red} size={40}>current → 0</Pill>
    <Tag at={b(1, 40)} x={1260} y={450} color={C.grey}>same const · same call of Board</Tag>
    <Txt at={b(1, 80)} x={120} y={630} w={1500} size={38} color={C.text} weight={650}>Waiting doesn't swap it for a newer one.</Txt>
  </AbsoluteFill>;
};
const Bubble: React.FC<{at: number; x: number; y: number; text: string; pin?: number; color?: string}> = ({at, x, y, text, pin, color = C.grey}) => <>
  <Pill at={at} x={x} y={y} accent={color} size={36}><M>{text}</M></Pill>
  {pin !== undefined && <Pill at={pin} x={x + 24} y={y - 66} accent={C.react} size={28}>pinned</Pill>}
</>;
const L4: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    {f < b(1) && <Big at={b(0)} y={400} size={80} center>A JavaScript idea</Big>}
    {f >= b(1) && f < b(2) && <>
      <Term at={b(1)} term="closure" />
      <SnapshotStrip x={160} y={240} at={b(1)} cards={[{n: 0, at: b(1), vals: [{k: 'likes', v: '0'}], handlers: [{name: 'handleLike', hi: b(1, 30)}]}]} />
      <Bubble at={b(1, 40)} x={700} y={420} text="handleLike remembers: likes = 0" />
      <Txt at={b(1, 60)} x={700} y={260} w={1100} size={38} color={C.text} weight={650}>A function remembers the variables from where it was created.</Txt>
    </>}
    {f >= b(2) && f < b(5) && <>
      <Snip at={b(2)} x={120} y={170} w={1100} title="plain JavaScript · illustration" size={34} code={'function makeGreeter(name) {\n  return () => console.log(name)\n}'} />
      <Snip at={b(3)} x={120} y={440} w={1100} title="plain JavaScript · illustration" size={34}
        code={"const hiAna = makeGreeter('Ana')\nconst hiBen = makeGreeter('Ben')\n// an hour later…\nhiAna()"} />
      <Console at={b(3, 60)} x={1280} y={440} w={520} h={220} count={false} lines={[{t: 'Ana', at: b(3, 80)}]} />
      <Bubble at={b(4)} x={1280} y={180} text="name = Ana" />
      <Bubble at={b(4, 20)} x={1280} y={290} text="name = Ben" />
      <Tag at={b(4, 40)} x={120} y={800} color={C.grey}>each closure keeps its own name</Tag>
    </>}
    {f >= b(5) && <>
      <SnapshotStrip x={160} y={240} at={b(5)} cards={[{n: 0, at: b(5), photo: b(6), vals: [{k: 'likes', v: '0'}], handlers: [{name: 'handleLike'}]}]} />
      <Bubble at={b(5, 10)} x={720} y={360} text="handleLike: likes = 0" pin={b(5, 40)} />
      <Txt at={b(5, 60)} x={720} y={480} w={1080} size={34} color={C.text}>for as long as that function exists</Txt>
      <Txt at={b(6, 10)} x={720} y={620} w={1080} size={38} color={C.react} weight={700}>a closure is how the photo travels with the function</Txt>
    </>}
  </AbsoluteFill>;
};

/** The three-clicks timeline (DG6), shared by L5 and L5B. `t` = beat frames.
 *  `compact` (L5B): only the axis and the three saves, full size, with the axis at `compact.y` (no clicks, photo or dashed lines). */
const ColdTimeline: React.FC<{t: {axis: number; clicks: number; none: number; photo: number; s1: number; s2: number; s3: number; ans: number}; hi2?: number; hi3?: number;
  compact?: {y: number}}> = ({t, hi2, hi3, compact}) => {
  const f = useCurrentFrame();
  const lineO = (at: number) => interpolate(f, [at, at + 12], [0, 1], CL) * (f >= t.ans ? 1 : 0.7);
  // compact (L5B): a 60 px shorter axis, so save 2's highlighted card and its glow stay inside the frame (G7 r2 N-3)
  const ax = {x: 160, y: compact ? compact.y : 520, w: compact ? 1440 : 1500};
  const X = (ms: number) => ax.x + (ms / 1100) * ax.w;
  // save cards are wide enough for one line each, so the rows never run into each other (G7 F-8)
  const saveEvents = [
    {t: 800, at: t.s1, label: <>like saved (#1) → <M>setLikes(0 + 1)</M> → <span style={{color: C.commit}}>commit · <Thumb size={26} /> 1</span></>, color: C.commit, row: -1, w: 840},
    {t: 900, at: t.s2, label: <>like saved (#2) → <M>setLikes(0 + 1)</M> → same value · no commit</>, color: C.grey, row: -2, w: 960, hi: hi2},
    {t: 1000, at: t.s3, label: <>like saved (#3) → nothing</>, color: C.grey, row: -3, w: 420, hi: hi3},
  ];
  return <>
    <TimeAxis x={ax.x} y={ax.y} w={ax.w} t0={0} t1={1100} at={t.axis} ticks={[0, 800]} rowH={86} events={[
      ...(compact ? [] : [0, 1, 2].map((i) => ({t: i * 100, at: t.clicks + i * 6, label: `click ${i + 1}`, color: C.cyan, w: 130, row: i}))),
      ...saveEvents,
    ]} />
    {!compact && <>
      <Label at={t.none} x={ax.x} y={ax.y + 60}>no renders between the clicks</Label>
      <SnapshotStrip x={760} y={110} at={t.photo} w={380} size={32} cards={[{n: 0, at: t.photo, photo: t.photo, vals: [{k: 'likes', v: '0', hi: t.ans}], handlers: [{name: 'handleLike'}]}]} />
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        {[0, 1, 2].map((i) => <line key={i} x1={X(i * 100)} y1={ax.y - 24 - (i + 1) * 86 + 4} x2={850 + i * 100} y2={420} stroke={C.cyan} strokeWidth={3}
          strokeDasharray="8 8" opacity={lineO(t.photo + 10 + i * 6)} />)}
      </svg>
    </>}
  </>;
};
const L5: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <ColdTimeline t={{axis: b(0), clicks: b(1), none: b(2), photo: b(3), s1: b(4), s2: b(5), s3: b(6), ans: b(7)}} />
    <Label at={b(6, 30)} x={1200} y={960}>measured · dev · Strict Mode on</Label>
    <Txt at={b(7, 20)} x={160} y={150} w={560} size={36} color={C.text} weight={700}>all three clicks read the same photo: likes 0</Txt>
  </AbsoluteFill>;
};
/** L5B: the same timeline (axis + saves) at full size in the lower half; text above it (G7 F-9). */
const L5B: React.FC = () => {
  const {b, f} = useBeats();
  const NOW = -999;
  return <AbsoluteFill>
    <ColdTimeline t={{axis: NOW, clicks: NOW, none: NOW, photo: NOW, s1: NOW, s2: NOW, s3: NOW, ans: NOW}} hi2={b(2)} hi3={b(3)} compact={{y: 600}} />
    {f < b(1) && <ListCard at={b(0)} x={120} y={130} w={620} title="WHAT REACT WAS ASKED" accent={C.amber} size={34} lines={[
      {t: <M>set to 1</M>, at: b(0, 20)}, {t: <M>set to 1</M>, at: b(0, 40)}, {t: <M>set to 1</M>, at: b(0, 60)},
      {t: <span style={{color: C.green}}>React: done ✓</span>, at: b(0, 100)}]} />}
    {f >= b(1) && <ListCard at={b(1)} x={120} y={130} w={620} title="ONE DETAIL" accent={C.react} size={34} lines={[
      {t: <>save 2: <span style={{color: C.amber}}>call</span>, no commit</>, at: b(1, 20)},
      {t: <>save 3: <span style={{color: C.grey}}>no call</span></>, at: b(1, 50)}]} />}
    <Tag at={b(2)} x={800} y={140} color={C.amber}>V01 bail-out · the shortcut needs nothing waiting</Tag>
    <Txt at={b(2, 30)} x={800} y={240} w={1000} size={34} color={C.text}>save 2: right after a real change → React calls Board, sees the same value, stops</Txt>
    <Txt at={b(3)} x={800} y={380} w={1000} size={34} color={C.text}>save 3: nothing waiting → React skips the call entirely</Txt>
    <Label at={b(3, 20)} x={1460} y={960}>measured · dev</Label>
  </AbsoluteFill>;
};
const L6: React.FC = () => {
  const {b, f} = useBeats();
  const typed = stepVal(f, [[0, ''], [b(2, 10), 'r'], [b(2, 16), 're'], [b(3, 10), 'rea'], [b(3, 16), 'reac'], [b(3, 22), 'react']]);
  return <AbsoluteFill>
    <Term at={b(0)} term="stale" />
    <SnapshotStrip x={120} y={220} at={b(0)} w={400} cards={[{n: 0, at: b(0), photo: b(0), stale: b(0, 20), vals: [{k: 'likes', v: '0'}], handlers: [{name: 'handleLike'}]}]} />
    <Txt at={b(0, 40)} x={120} y={620} w={420} size={30} color={C.dim}>from an old render, used after newer renders exist</Txt>
    {f >= b(1) && f < b(5) && ['wrong count', 'old results', 'old form data'].map((t, i) =>
      <Pill key={t} at={b(1, i * 20)} x={640 + i * 400} y={200} accent={C.red} size={32}>{t}</Pill>)}
    {f >= b(2) && f < b(5) && <Panel at={b(2)} x={640} y={320} w={1160} accent={C.blue} pad={30}>
      <div style={{display: 'flex', gap: 20, alignItems: 'center'}}>
        <Icon name="search" size={44} color={C.blue} />
        <div style={{flex: 1, padding: '12px 20px', borderRadius: 12, background: '#fff', color: '#0f172a', fontSize: 38, fontFamily: MONO}}>{typed}<span style={{color: '#94a3b8'}}>|</span></div>
      </div>
      <Txt at={b(2, 30)} x={30} y={130} size={32} color={C.blue}>request sent: q = 're' →</Txt>
      <Txt at={b(3, 40)} x={30} y={190} w={1100} size={32} color={C.red} weight={700}>← results for 're' arrive · but you typed 'react'</Txt>
    </Panel>}
    <Next at={b(4)} x={640} y={640} topic="race conditions" n={5} />
    {f >= b(5) && <Timeline x={640} y={260} w={1160} at={b(5)} title="the pattern" segs={[
      {label: 'start', sub: 'in render N', color: C.cyan, at: b(5, 10)}, {label: 'wait', sub: 'await · timer', color: C.amber, at: b(5, 40)},
      {label: 'finish', sub: 'in render N + k', color: C.red, at: b(5, 70)}]} />}
  </AbsoluteFill>;
};
const L7: React.FC = () => {
  const {b, f} = useBeats();
  const c1 = b(2) - 24, c2 = b(5, 10);
  const likes = stepVal(f, [[0, 0], [b(2), 1], [c2 + 24, 2]]);
  const logs: LogLine[] = [{t: 'like saved (#1)', at: b(2)}, {t: 'timer sees 0', at: b(3)}, {t: 'like saved (#2)', at: c2 + 24}, {t: 'timer sees 1', at: c2 + 90}];
  return <AbsoluteFill>
    {(f < b(4) || f >= b(7)) && <Code file={f >= b(7) ? SF.b03 : SF.timer} lines={innerFn(f >= b(7) ? SF.b03 : SF.timer, 'handleLike')} at={f >= b(7) ? b(7) : b(0)}
      x={120} y={130} w={1680} size={30} title={f >= b(7) ? 'Board.tsx · timer deleted (s03)' : 'Board.tsx · on screen only (variant s03-timer)'}
      reveal={f >= b(7) ? undefined : [b(0), b(1, 10), b(0), b(0), b(0)]} focus={f >= b(7) ? undefined : [{lines: [lineOf(SF.timer, 'setTimeout')], at: b(1, 20)}]} />}
    <App2 at={b(0)} x={120} y={460} w={1000} h={520} s={0.9} v={{likes, tasks: TASKS3}} clicks={{like: [c1, c2]}} cursor="like"
      flashes={[{at: b(2, 2), els: allEls()}, {at: c2 + 26, els: allEls()}]}
      zoom={{at: b(2), out: b(4), scale: 2.2, ...appPt(1000, 0.9, {likes, tasks: TASKS3}, 'like')}} />
    <Console at={b(0)} x={1160} y={460} w={640} h={380} lines={logs} />
    <Label at={b(2)} out={b(4)} x={1160} y={870}>~0.8 s: like saved · 3.0 s: timer</Label>
    {f >= b(4) && f < b(7) && <>
      <SnapshotStrip x={120} y={140} at={b(4)} w={380} size={30} cards={[{n: 0, at: b(4), photo: b(4), vals: [{k: 'likes', v: '0'}], handlers: [{name: 'timer (3 s)', hi: b(4, 20)}]}]} />
      <Txt at={b(4, 20)} out={b(6)} x={560} y={200} w={1200} size={34} color={C.text}>the screen moved on · the timer was born in render #0</Txt>
    </>}
    <Label at={b(5, 40)} out={b(6)} x={1160} y={870} color={C.green}>measured: same in dev and prod</Label>
    {f >= b(6) && f < b(7) && <>
      <ListCard at={b(6)} x={560} y={140} w={720} title="DEBUGGING TIP" accent={C.green} size={32} lines={[
        {t: 'log inside the delayed code', at: b(6, 10)}, {t: 'compare it with the screen', at: b(6, 50)}]} />
      <Label at={b(6, 80)} x={1160} y={870}>react.dev uses alert() · we use console.log</Label>
    </>}
  </AbsoluteFill>;
};
const L8: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Deeper2 at={b(0)} />
    <Snip at={b(0, 10)} x={120} y={150} w={1100} title="illustration · not our app" size={34}
      code={'useEffect(() => {\n  const id = setInterval(() => {\n    setCount(count + 1)\n  }, 1000)\n  return () => clearInterval(id)\n}, [])'}
      focus={[{lines: [3, 6], at: b(0, 80)}]} />
    <Tag at={b(0, 120)} x={1280} y={260} color={C.red}>every tick sees the first count</Tag>
    <Next at={b(1)} x={120} y={620} topic="effects" n={5} />
    <Next at={b(1, 15)} x={520} y={620} topic="effect dependencies" n={6} />
  </AbsoluteFill>;
};
const L9: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <CheckIn at={b(0)} y={240} lines={[
      {t: <>a closure keeps the values of <span style={{color: C.react}}>the render it was born in</span></>, at: b(0, 10)},
      {t: <>later code (await, timer) → <span style={{color: C.red}}>old values</span></>, at: b(0, 90)}]} />
    <Question at={b(1)} y={680} label="NEXT" q="How do I add to the latest value?" />
  </AbsoluteFill>;
};

export const SCENES_1: Record<string, React.FC> = {C1, C2, I1, N1, N2, N3, N4, N5, N4B, N5B, N6, N7, N8, N9, L1, L2, L3, L3B, L4, L5, L5B, L6, L7, L8, L9};
void Strike;
