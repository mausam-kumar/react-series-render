/** V01 scenes: cold open → chapter 3 (C1 … M6). Beat numbers (b(0), b(1)…) follow script.json. */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {
  ALL_ELS, AppWindow, Arrow, Big, CheckIn, Code, ConceptTag, Console, Counter, Deeper, Kicker, Next, Opener, Panel, Pill, Question,
  Snip, Station, Strike, ThreeSteps, Tree, Txt, boardLogs, fnRange, lineOf, stepVal, useBeats, C, MONO, Icon,
} from './parts';
import {ElementObject} from '../../edu/diagrams';

const B1 = 's01-starter/src/Board.tsx';
const B3 = 's03-logs/src/Board.tsx';
const JSXC = 'captures/g2-jsx-compiled-s03.txt';

/* ============================== COLD OPEN */
const C1: React.FC = () => {
  const {b, f} = useBeats();
  const click = b(1, 6);
  const likes = stepVal(f, [[0, 0], [click, 1]]);
  const zoom = f >= b(4) ? 1 : 0;
  return <AbsoluteFill>
    <AppWindow at={0} x={zoom ? 200 : 360} y={110} w={1200} h={660} view={{kind: 'board', likes}} click={[click]}
      flashes={[{at: click + 4, els: ALL_ELS}, {at: b(2), els: ALL_ELS}, {at: b(3), els: ['main']}, {at: b(3, 12), els: ['header']}, {at: b(3, 24), els: ['ul']}, {at: b(3, 36), els: ['li0', 'li1', 'li2']}]} />
    {(['Board', 'Header', 'TaskList', 'TaskCard ×3'] as const).map((l, i) => (
      <Pill key={l} at={b(3, i * 12)} out={b(4)} x={1540} y={200 + i * 110} accent={C.commit} mono>{`<${l}>`}</Pill>
    ))}
    {zoom ? <Panel at={b(4, 12)} x={1440} y={260} w={380} accent={C.commit}>
      <div style={{fontSize: 30, color: C.dim}}>what actually changed</div>
      <div style={{fontSize: 120, fontWeight: 850, color: C.commit, lineHeight: 1.1}}>👍 1</div>
    </Panel> : null}
    {f >= b(5) && <Question at={b(5)} y={776} label="IS THAT A PERFORMANCE BUG?" q="Redraw the whole page for one number?" />}
  </AbsoluteFill>;
};
const C2: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <AppWindow at={0} x={120} y={130} w={1100} h={780} view={{kind: 'board', likes: 1}} badge={{last: 1, total: 2}} badgeHi={b(0, 10)} out={b(3)} />
    <Pill at={b(1)} out={b(2)} x={1290} y={200} size={44} accent={C.commit}>last click: 1</Pill>
    {f < b(3) && <>
      <Counter at={b(2)} x={1290} y={170} n="6" label="components flashed" accent={C.amber} />
      <Counter at={b(2, 14)} x={1290} y={520} n="1" label="change on the page" accent={C.commit} />
    </>}
    {f >= b(3) && <>
      <Txt at={b(3)} x={0} y={330} w={1920} size={30} color={C.react} weight={700}><div style={{textAlign: 'center', letterSpacing: 6}}>VIDEO 1</div></Txt>
      <Big at={b(3, 6)} y={380} size={104} center>Why did my component render?</Big>
      <Txt at={b(3, 20)} x={0} y={560} w={1920} size={38}><div style={{textAlign: 'center'}}>How React really renders · React 19</div></Txt>
    </>}
  </AbsoluteFill>;
};

/* ============================== INTRO */
const I1: React.FC = () => {
  const {b} = useBeats();
  const parts = ['Mental models', 'State & effects', 'Components', 'Data', 'Performance', 'Concurrency', 'Server', 'Testing', 'Architecture'];
  return <AbsoluteFill>
    <Kicker at={b(0)}>REACT · INTERMEDIATE TO ADVANCED</Kicker>
    <Big at={b(0)} y={120} size={76}>How React really works</Big>
    {['components', 'props', 'useState', 'onClick'].map((t, i) => <Pill key={t} at={b(1, i * 8)} out={b(3)} x={120 + i * 330} y={300} mono accent={C.react}>{t}</Pill>)}
    <Txt at={b(2)} out={b(3)} x={120} y={420} size={36}>New to React? Build one small app first, then come back.</Txt>
    {parts.map((p, i) => {
      const on = i === 0;
      return <Panel key={p} at={b(3, i * 4)} x={120 + (i % 5) * 340} y={300 + Math.floor(i / 5) * 190} w={310} pad={24} accent={on ? C.react : '#ffffff'}>
        <div style={{fontSize: 22, color: C.dim, fontWeight: 700}}>PART {i + 1}</div>
        <div style={{fontSize: 32, fontWeight: 700, color: on ? C.react : C.text}}>{p}</div>
      </Panel>;
    })}
    <Pill at={b(3, 40)} x={1440} y={680} accent={C.green}>🛠 Rescue: Tasklane</Pill>
    <Pill at={b(4)} x={120} y={720} accent={C.react}>📍 you are here · video 1</Pill>
  </AbsoluteFill>;
};
const I2: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Kicker at={0}>FOLLOW ALONG</Kicker>
    <Panel at={b(0)} x={120} y={150} w={900} accent={C.react}>
      <div style={{fontSize: 28, color: C.dim}}>starter project</div>
      <div style={{fontFamily: MONO, fontSize: 38, marginTop: 8}}>steps/s01-starter</div>
      <div style={{fontFamily: MONO, fontSize: 30, marginTop: 24, color: '#C9CFDC', lineHeight: 1.6}}>$ npm install<br />$ npm run dev</div>
      <div style={{marginTop: 20, fontSize: 28, color: C.dim}}>React 19 · TypeScript · ESLint + React Hooks rules</div>
    </Panel>
    <Panel at={b(1)} x={120} y={560} w={900} accent={C.amber} pad={26}>
      <div style={{fontSize: 32}}>⚠️ Use this starter, not a fresh template — one lint message looks different there.</div>
    </Panel>
    <Panel at={b(2)} x={1100} y={150} w={700} accent={C.violet}>
      {['s00-cold-open', 's01-starter', 's02-strict-off', 's03-logs', 's05a-same-value', 's05b-children', 's06a-impure', 's06b-strict-on', 's06c-fixed', 's07a-flash', 's07b-same-flash', 's11-final'].map((s) =>
        <div key={s} style={{fontFamily: MONO, fontSize: 30, lineHeight: 1.55, color: '#C9CFDC'}}>📁 {s}</div>)}
    </Panel>
  </AbsoluteFill>;
};

/* ============================== CHAPTER 1 · THE THREE STEPS */
const T1: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Opener num={1} title="The three steps" sub="Every update in React: trigger, render, commit" until={b(1)}>
      <ThreeSteps at={b(1)} y={300} out={b(2)} />
      <Big at={b(2)} y={260} size={58} center>Like a restaurant 🍽️</Big>
      <Station at={b(2, 8)} x={180} y={420} icon="🧾" label="Order" accent={C.cyan} />
      <Station at={b(2, 16)} x={730} y={420} icon="👨‍🍳" label="Kitchen" accent={C.amber} />
      <Station at={b(2, 24)} x={1280} y={420} icon="🍽️" label="Table" accent={C.green} />
    </Opener>
  </AbsoluteFill>;
};
const T2: React.FC = () => {
  const {b, f} = useBeats();
  const out = b(4);
  return <AbsoluteFill>
    <Station at={b(0)} x={180} y={260} icon="🧾" label="Trigger" sub="an order goes to the kitchen" accent={C.cyan} lit={b(0, 10)} out={out} />
    <Station at={b(1)} x={730} y={260} icon="👨‍🍳" label="Render" sub="prepare the dish" accent={C.amber} lit={b(1, 10)} out={out} />
    <Station at={b(2)} x={1280} y={260} icon="🍽️" label="Commit" sub="put it on the table" accent={C.green} lit={b(2, 10)} out={out} />
    <Arrow at={b(1)} x={660} y={420} w={60} />
    <Arrow at={b(2)} x={1210} y={420} w={60} />
    {f >= b(3) && f < out && <div style={{position: 'absolute', left: 1235, top: 220, width: 6, height: 480, background: C.rose, borderRadius: 3, opacity: 0.8}} />}
    <Txt at={b(3)} out={out} x={760} y={740} w={900} size={34} color={C.rose}>kitchen ≠ table: cooking changes nothing on your table yet</Txt>
    <Big at={b(4)} y={300} size={60} center>Render ≠ changing the page</Big>
    <AppWindow at={b(4, 8)} x={660} y={430} w={600} h={420} view={{kind: 'board', likes: 1}} flashes={[{at: b(4, 16), els: ALL_ELS}]} />
  </AbsoluteFill>;
};
const T3: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Big at={b(0)} y={140} size={60}>Where the analogy breaks 💥</Big>
    <Station at={b(1)} x={300} y={300} icon="👨‍🍳" label="Dish ready" accent={C.amber} />
    <Arrow at={b(1, 20)} x={800} y={460} w={280} color={C.rose} label="thrown away" />
    <Station at={b(1, 30)} x={1140} y={300} icon="🗑️" label="Bin" accent={C.rose} />
    <Pill at={b(1, 40)} x={560} y={720} accent={C.rose} size={34}>React may render, then throw the result away</Pill>
    <Pill at={b(2)} x={740} y={830} accent={C.violet} size={30}>later: 2 logs · 0 flashes 👀</Pill>
  </AbsoluteFill>;
};
const T4: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Big at={b(0)} y={140} size={64}>What triggers a render?</Big>
    <Panel at={b(1)} x={160} y={320} w={760} h={330} accent={C.cyan}>
      <div style={{fontSize: 30, color: C.cyan, fontWeight: 800}}>1</div>
      <Txt at={b(2)} x={32} y={90} w={690} size={44} color={C.text} weight={700}>The first render</Txt>
      <Txt at={b(2, 10)} x={32} y={170} w={690} size={32}>when your app starts</Txt>
    </Panel>
    <Panel at={b(1, 8)} x={1000} y={320} w={760} h={330} accent={C.react}>
      <div style={{fontSize: 30, color: C.react, fontWeight: 800}}>2</div>
      <Txt at={b(3)} x={32} y={90} w={690} size={44} color={C.text} weight={700}>A state update</Txt>
      <Txt at={b(3, 10)} x={32} y={170} w={690} size={32}>in the component, or in a parent higher up</Txt>
    </Panel>
    <Next at={b(4)} x={160} y={740} topic="context" n="13 & 19" />
  </AbsoluteFill>;
};
const MAIN1 = 's01-starter/src/main.tsx';
/** Corner tag through T5–T6: which step folder the viewer should have open. */
const StarterTag: React.FC<{at: number}> = ({at}) => <Pill at={at} x={1280} y={975} accent={C.grey} size={28}>steps/s01-starter · link below</Pill>;
const T5: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Code file={MAIN1} at={b(0)} x={120} y={150} w={1040} focus={[
      {lines: [lineOf(MAIN1, "getElementById")], at: b(2)},
      {lines: [lineOf(MAIN1, 'createRoot(root)')], at: b(4)},
      {lines: [lineOf(MAIN1, '.render(')], at: b(5)},
      {lines: [lineOf(MAIN1, 'startDomCounter(root)')], at: b(6)},
    ]} />
    <ConceptTag at={b(1)} term="Entry file" x={1200} y={150} />
    <Txt at={b(1, 6)} out={b(2)} x={1200} y={220} w={620} size={36}>The first file that runs. It connects React to the page.</Txt>
    {f >= b(2) && f < b(3) && <Snip at={b(2)} x={1200} y={230} w={620} title="index.html" code={'<body>\n  <div id="root"></div>\n</body>'} />}
    {f >= b(3) && f < b(4) && <Panel at={b(3)} x={1200} y={230} w={620} accent={C.cyan} pad={26}>
      <div style={{fontSize: 30, color: C.cyan, fontWeight: 700}}>DOM = the page's live tree</div>
      <div style={{fontFamily: MONO, fontSize: 30, lineHeight: 1.6, marginTop: 12}}>html<br />└ body<br />&nbsp;&nbsp;└ div#root<br />&nbsp;&nbsp;&nbsp;&nbsp;└ … nodes</div>
    </Panel>}
    <Txt at={b(4)} out={b(5)} x={1200} y={260} w={620} size={38} color={C.text}>“This div is yours now.”</Txt>
    <Pill at={b(5)} out={b(6)} x={1200} y={260} accent={C.cyan} size={34}>🔔 trigger 1: show the app</Pill>
    <Pill at={b(6)} x={1200} y={260} accent={C.cyan} size={30}>a measuring tool · used in chapter 3</Pill>
    <StarterTag at={b(0)} />
  </AbsoluteFill>;
};
const T5B: React.FC = () => {
  const {b, f} = useBeats();
  const tree = ['src/', '  main.tsx', '  App.tsx', '  tasks.ts', '  Board.tsx', '  index.css', '  tools/domCounter.ts'];
  return <AbsoluteFill>
    <Panel at={b(0)} x={120} y={150} w={460} pad={24} accent="#ffffff">
      {tree.map((t, i) => <div key={t} style={{fontFamily: MONO, fontSize: 32, lineHeight: 1.6, whiteSpace: 'pre', color: i >= 5 ? C.faint : '#E6E9F2'}}>{t}</div>)}
    </Panel>
    {f < b(1) && <Code file="s01-starter/src/App.tsx" at={b(0, 10)} x={600} y={150} w={1280} />}
    {f >= b(1) && f < b(1, 40) && <Code file="s01-starter/src/tasks.ts" at={b(1)} x={600} y={150} w={1280} />}
    {f >= b(1, 40) && f < b(2) && <Code file={B1} lines={fnRange(B1, 'Board')} at={b(1, 40)} x={600} y={150} w={1280} />}
    {f >= b(2) && <Code file={B1} lines={[fnRange(B1, 'TaskList')[0], fnRange(B1, 'TaskCard')[1]]} at={b(2)} x={600} y={150} w={1280} size={30} />}
    <Pill at={b(2, 30)} x={120} y={860} accent={C.react}>4 components · 1 piece of state</Pill>
    <StarterTag at={b(0)} />
  </AbsoluteFill>;
};
const T6: React.FC = () => {
  const {b, f} = useBeats();
  const st = lineOf(B1, 'useState(0)');
  return <AbsoluteFill>
    {/* Board's line 8 is ~1,240 px wide at 30 px, so the code is wide and the browser cutaway sits under it (where the tree goes at b2) */}
    {f < b(2) && <Code file={B1} lines={fnRange(B1, 'Board')} at={b(0)} x={120} y={150} w={1280} focus={[{lines: [st], at: b(0, 10)}, {lines: [lineOf(B1, 'setLikes(likes + 1)')], at: b(1)}]} />}
    {f >= b(1) && f < b(2) && <AppWindow at={b(1)} x={120} y={670} w={760} h={300} view={{kind: 'board', likes: f >= b(1, 20) ? 1 : 0}} click={[b(1, 20)]}
      flashes={[{at: b(1, 24), els: ALL_ELS}]} />}
    <Pill at={b(1, 10)} out={b(2)} x={920} y={740} accent={C.react} mono>click → setLikes(likes + 1) → Board</Pill>
    <Tree at={b(2)} x={-70} y={300} scale={1} lit={f >= b(2) ? {board: b(2, 4), header: b(2, 14), list: b(2, 14), c0: b(2, 24), c1: b(2, 24), c2: b(2, 24)} : {}} />
    <StarterTag at={b(0)} />
  </AbsoluteFill>;
};
const MAIN2 = 's02-strict-off/src/main.tsx';
const T7: React.FC = () => {
  const {b, f} = useBeats();
  const off = f >= b(4);
  return <AbsoluteFill>
    {!off && <Code file={MAIN1} at={b(0)} x={120} y={150} w={1040} focus={[{lines: [lineOf(MAIN1, '<StrictMode>'), lineOf(MAIN1, '</StrictMode>')], at: b(0, 10)}]} />}
    {off && <Code file={MAIN2} at={b(4)} x={120} y={150} w={1360} focus={[{lines: [lineOf(MAIN2, 'Strict Mode is off'), lineOf(MAIN2, 'createRoot(root).render')], at: b(4, 10)}]} />}
    <Pill at={b(2)} out={b(4)} x={1220} y={200} accent={C.amber} size={34}>development only · calls ×2</Pill>
    <Txt at={b(3)} out={b(4)} x={1220} y={320} w={600} size={44} color={C.text} weight={800}>6 → <span style={{color: C.amber}}>12</span> 😵</Txt>
    <Pill at={b(5)} x={120} y={720} accent={C.green} size={30}>back on later in this video ✓</Pill>
    <Console at={b(6)} x={1480} y={320} w={340} h={460} title="Console" lines={[
      {t: 'Header rendered', at: b(6, 6)}, {t: 'Header rendered', at: b(6, 8)}, {t: 'Header rendered', at: b(6, 14)}, {t: 'Header rendered', at: b(6, 16)}]} />
    <Pill at={b(6, 30)} x={1500} y={800} accent={C.amber} size={36}>? twice</Pill>
  </AbsoluteFill>;
};
const T8: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <CheckIn at={b(0)} y={160} lines={[{t: 'Something triggers a render.', at: b(0, 10)}, {t: 'React renders, then React commits.', at: b(0, 50)}]} />
    <ThreeSteps at={b(0, 60)} y={560} small glow={[{i: 1, at: b(0, 100)}]} />
  </AbsoluteFill>;
};

/* ============================== CHAPTER 2 · RENDER = CALLING YOUR FUNCTION */
const R1: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Opener num={2} title="Render means React calls your function" sub="What does React actually do when it renders?" until={b(1)}>
      <Question at={b(1)} out={b(3)} y={180} label="INTERVIEW QUESTION" q="When React renders a component, what does it actually do?" />
      <Txt at={b(2)} out={b(3)} x={560} y={560} size={52} color={C.dim} weight={700}>“It updates the screen.”</Txt>
      {f < b(3) && <Strike at={b(2, 20)} x={552} y={598} w={615} />}
      {f >= b(3) && <>
        <Big at={b(3)} y={150} size={60} center color={C.react}>React calls your component function.</Big>
        <Pill at={b(3, 10)} x={120} y={290} accent={C.react} size={34}>⚛ React</Pill>
        <Arrow at={b(3, 16)} x={190} y={370} w={70} rot={90} color={C.react} />
        <Txt at={b(3, 20)} x={240} y={378} size={30} color={C.dim}>React calls this</Txt>
        <Code file={B3} lines={fnRange(B3, 'Header')} at={b(3, 6)} x={120} y={450} w={1480} size={30} focus={[{lines: [fnRange(B3, 'Header')[0]], at: b(3, 24)}]} />
      </>}
    </Opener>
  </AbsoluteFill>;
};
const R2: React.FC = () => {
  const {b, f} = useBeats();
  const [h1] = fnRange(B3, 'Header');
  const clicks = [b(1, 25), b(2, 20), b(4, 25)];
  const likes = stepVal(f, [[0, 0], [clicks[0], 1], [clicks[1], 2], [clicks[2], 3]]);
  const lines = [
    {t: 'Header rendered', at: clicks[0] + 3}, {t: 'Header rendered', at: clicks[1] + 3},
    ...boardLogs(clicks[2] + 3),
  ];
  // b0: type the log in Header · b1–b3: browser + console, click · b3: the other three logs · b4 on: browser again, clear, click
  const browser = (f >= b(1) && f < b(3)) || f >= b(4);
  return <AbsoluteFill>
    {f < b(1) && <Code file={B3} lines={fnRange(B3, 'Header')} at={b(0)} x={120} y={150} w={1480} size={30} focus={[{lines: [h1 + 1], at: b(0, 10)}]}
      title="Board.tsx · Header (s03-logs)" />}
    {f >= b(3) && f < b(4) && <Snip at={b(3)} x={120} y={150} w={1000} size={30} title="Board.tsx · one line at the top of each component (s03-logs)"
      code={"// Board\nconsole.log('Board rendered')\n// Header\nconsole.log('Header rendered')\n// TaskList\nconsole.log('TaskList rendered')\n// TaskCard\nconsole.log('TaskCard rendered')"}
      focus={[{lines: [2, 6, 8], at: b(3, 10)}]} />}
    {browser && <AppWindow at={f >= b(4) ? b(4) : b(1)} x={120} y={150} w={1000} h={f >= b(4) ? 760 : 700} view={{kind: 'board', likes}} click={clicks} />}
    <Console at={b(1)} lines={lines} clearAt={[b(4, 10)]} />
    <Pill at={b(6)} out={b(7)} x={760} y={930} accent={C.amber} size={30}>6 flashes at the start = 6 function calls</Pill>
    <Pill at={b(7)} x={760} y={930} accent={C.green} size={30}>Strict Mode off → each component called once</Pill>
  </AbsoluteFill>;
};
const R3: React.FC = () => {
  const {b} = useBeats();
  const [a] = fnRange(B3, 'Header');
  return <AbsoluteFill>
    <Code file={B3} lines={[a, a]} at={b(0)} x={120} y={170} w={1680} size={34} />
    <ConceptTag at={b(1)} term="Reading prop types" y={360} />
    <Snip at={b(1, 10)} x={120} y={440} w={1000} title="the shape of the props" code={'{\n  likes: number\n  onLike: () => void\n}'} size={34} />
    <Txt at={b(2)} x={1180} y={500} w={640} size={34}>likes → a number</Txt>
    <Txt at={b(2, 30)} x={1180} y={570} w={640} size={34}>onLike → a function: no arguments, returns nothing</Txt>
    <Next at={b(3)} x={1180} y={760} topic="TypeScript for React" n={12} />
  </AbsoluteFill>;
};
const R4: React.FC = () => {
  const {b, f} = useBeats();
  const [a, z] = fnRange(B3, 'Header');
  // The real build output (captures/g2-jsx-compiled-s03.txt): its line 15 is ~140 characters, so it is wrapped by hand (tabs → 2 spaces) to stay ≥ 30 px.
  const compiled = [
    'import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";',
    'function Header({ likes, onLike }) {',
    '  console.log("Header rendered");',
    '  return /* @__PURE__ */ _jsxs("header", { children: [',
    '    /* @__PURE__ */ _jsx("h1", { children: "Tasklane" }),',
    '    /* @__PURE__ */ _jsxs("button", {',
    '      onClick: onLike,',
    '      children: ["👍 ", likes]',
    '    })] });',
    '}',
  ].join('\n');
  void JSXC;
  return <AbsoluteFill>
    {f < b(2) && <Code file={B3} lines={[a, z]} at={b(0)} x={120} y={170} w={1480} focus={[{lines: [z - 6, z - 5, z - 4, z - 3, z - 2], at: b(0, 10)}]} />}
    <Pill at={b(1)} out={b(2)} x={1200} y={700} accent={C.grey} size={40}>HTML? 🤔</Pill>
    {f >= b(2) && f < b(5) && <Snip at={b(2)} x={120} y={170} w={1300} size={30} code={compiled}
      title="Header — production build output Header: production build output (wrapped to fit)" focus={[{lines: [1], at: b(3)}, {lines: [5], at: b(4)}]} />}
    <Txt at={b(4, 30)} out={b(5)} x={120} y={740} w={1680} size={30} color={C.dim}>(real output, one long line wrapped by hand; /* @__PURE__ */ is a hint for the bundler)</Txt>
    {f >= b(5) && <ElementObject at={b(5)} x={120} y={170} w={1300} title="WHAT _jsx(…) RETURNS"
      call={{text: '_jsx("h1", { children: "Tasklane" })', at: b(5)}}
      fields={[{k: 'type', v: "'h1'", at: b(5, 20)}, {k: 'props', v: "{ children: 'Tasklane' }", at: b(5, 28)}, {k: 'key', v: 'null', at: b(5, 36)}]} />}
    <Pill at={b(5, 45)} x={120} y={800} accent={C.green} size={34}>a plain object — no page touched</Pill>
  </AbsoluteFill>;
};
const R5: React.FC = () => {
  const {b, f} = useBeats();
  // [DG3 ELEMENT-OBJECT], grown from R4: the same card, now as the console shows it (field order as logged).
  const obj = [
    {k: '$$typeof', v: 'Symbol(react.transitional.element)', at: b(3), hi: b(3, 10)}, {k: 'type', v: "'h1'", at: b(2, 10)},
    {k: 'key', v: 'null', at: b(2, 40)}, {k: 'props', v: "{ children: 'Tasklane' }", at: b(2, 25)}, {k: '_owner, _store', v: '… (development bookkeeping)', at: b(5), dim: true},
  ];
  return <AbsoluteFill>
    <ConceptTag at={b(0)} term="React element" />
    <Txt at={b(0, 10)} x={120} y={140} w={1680} size={36}>A plain object that describes a piece of UI.</Txt>
    {f < b(6) && <Snip at={b(1)} x={120} y={230} w={1680} title="App.tsx (temporary)" code={"console.log(<h1>Tasklane</h1>)"} accent={C.amber} />}
    {f >= b(6) && <Snip at={b(6)} x={120} y={230} w={1680} title="App.tsx" code={"// temporary log deleted ✓"} accent={C.green} />}
    <ElementObject at={b(2)} x={120} y={390} w={1300} title="CONSOLE · THE LOGGED ELEMENT" fields={obj} />
    <Pill at={b(4)} x={1460} y={470} accent={C.green} size={30}>genuine element ✓</Pill>
    <Pill at={b(5, 20)} x={1460} y={580} accent={C.cyan} size={30}>❄️ frozen (dev)</Pill>
  </AbsoluteFill>;
};
const R5B: React.FC = () => {
  const {b, f} = useBeats();
  const note = (at: number, x: number, y: number, t: string, c: string = C.amber, w = 380) => <Panel at={at} x={x} y={y} w={w} accent={c} pad={22}>
    <div style={{fontSize: 28, fontFamily: MONO}}>{t}</div></Panel>;
  return <AbsoluteFill>
    <Deeper />
    {f < b(2) && <Console at={b(0)} x={120} y={170} w={1100} h={190} count={false} lines={[{t: 'console.log(<TaskList tasks={TASKS} />)', at: b(0, 10), dim: true}]} />}
    {/* [DG3 ELEMENT-OBJECT] grows: the type is now the TaskList function itself */}
    <ElementObject at={b(1)} x={120} y={375} w={1100} title="THE ELEMENT FOR <TaskList tasks={TASKS} />" fields={[
      {k: 'type', v: 'ƒ TaskList', at: b(1), hi: b(1, 10)}, {k: 'props', v: '{ tasks: […] }', at: b(1, 12)}, {k: 'key', v: 'null', at: b(1, 20)}]} />
    {f >= b(2) && <>
      <Arrow at={b(2)} x={1240} y={530} w={70} color={C.amber} />
      {note(b(2, 6), 1320, 470, '📝 call TaskList({tasks})', C.amber, 500)}
      <Txt at={b(3)} x={120} y={200} w={1680} size={34}>Board returns a note → React calls <span style={{fontFamily: MONO, color: C.react}}>TaskList()</span></Txt>
      {/* b5: the previous render's notes, kept behind the new ones */}
      {f >= b(5) && <>
        <Txt at={b(5)} x={144} y={696} size={26} color={C.dim}>previous render (kept, to compare)</Txt>
        {[0, 1, 2].map((i) => <div key={i} style={{opacity: 0.5}}>{note(b(5, i * 4), 144 + i * 440, 736, '\u00a0', C.grey)}</div>)}
      </>}
      {[0, 1, 2].map((i) => <React.Fragment key={i}>{note(b(4, i * 6), 120 + i * 440, 760, '📝 call TaskCard')}</React.Fragment>)}
      <Pill at={b(4, 30)} x={1440} y={772} accent={C.grey} mono>{'<h1> → stop'}</Pill>
      <Txt at={b(5)} x={120} y={880} w={1680} size={34} color={C.dim}>Where the note idea breaks: React keeps old notes, to compare with the next ones.</Txt>
    </>}
  </AbsoluteFill>;
};
const R6: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Panel at={b(0)} x={120} y={200} w={480} accent={C.react}><div style={{fontSize: 44, fontWeight: 800}}>React</div></Panel>
    <Arrow at={b(0, 10)} x={640} y={250} w={160} label="calls" />
    <Panel at={b(0, 16)} x={840} y={200} w={420} accent={C.amber}><div style={{fontSize: 40, fontWeight: 800, fontFamily: MONO}}>Header()</div></Panel>
    <Arrow at={b(0, 26)} x={1300} y={250} w={160} label="returns" />
    <Panel at={b(0, 32)} x={1500} y={200} w={320} accent={C.green}><div style={{fontSize: 40, fontWeight: 800, fontFamily: MONO}}>{'{ … }'}</div></Panel>
    <Station at={b(1)} x={420} y={460} icon="👨‍🍳" label="Ready in the kitchen" accent={C.amber} />
    <Station at={b(1, 12)} x={1040} y={460} icon="🍽️" label="Table: still empty" accent={C.faint} />
    <Pill at={b(2)} x={1300} y={900} accent={C.green} size={34}>→ the commit</Pill>
  </AbsoluteFill>;
};

/* ============================== CHAPTER 3 · COMMIT */
const M2: React.FC = () => {
  const {b, f} = useBeats();
  const click = b(4, 10);
  const likes = stepVal(f, [[0, 0], [click, 1]]);
  return <AbsoluteFill>
    <Opener num={3} title="Commit: React touches only what differs" sub="Six renders — how many changes to the page?" until={b(1)}>
      <AppWindow at={b(1)} x={120} y={150} w={1000} h={760} view={{kind: 'board', likes}} click={[click]} badge={{last: f >= click + 4 ? 1 : null, total: f >= click + 4 ? 2 : 1}}
        badgeHi={b(5)} />
      <Panel at={b(1)} out={b(3)} x={1170} y={160} w={640} h={450} accent={C.cyan} pad={26}>
        <div style={{fontSize: 26, letterSpacing: 4, color: C.cyan, fontWeight: 700}}>MUTATION OBSERVER</div>
        <div style={{fontSize: 32, marginTop: 10}}>A browser tool that counts changes to the page. Comes with the starter.</div>
        {['node added', 'node removed', 'text changed', 'attribute changed'].map((t, i) => <Txt key={t} at={b(2, i * 8)} x={26} y={200 + i * 52} size={30}>+1 · {t}</Txt>)}
      </Panel>
      {f >= b(3) && <Console at={b(3)} x={1170} y={150} w={640} h={460} lines={boardLogs(click + 3)} />}
      <Panel at={b(3, 10)} out={b(4)} x={1170} y={640} w={640} accent={C.amber}><div style={{fontSize: 26, letterSpacing: 5, color: C.amber, fontWeight: 700}}>PREDICT</div><div style={{fontSize: 52, fontWeight: 700, marginTop: 12}}>DOM changes?</div></Panel>
      {f >= b(5) && <Counter at={b(5)} x={1260} y={640} n="1" label="DOM change" accent={C.commit} />}
      <Pill at={b(7)} out={b(8)} x={1170} y={930} accent={C.commit} size={30}>the text inside the button: 0 → 1</Pill>
      <Pill at={b(8)} x={1170} y={930} accent={C.commit} size={30}>six flashes ≠ six rebuilt parts</Pill>
    </Opener>
  </AbsoluteFill>;
};
const M1: React.FC = () => {
  const {b, f} = useBeats();
  const cols: [string, string, string, string][] = [['1', 'React render', 'calling your components', C.amber], ['2', 'root.render()', 'the call that starts the app', C.cyan], ['3', 'Paint', 'the browser draws pixels', C.grey]];
  return <AbsoluteFill>
    <Big at={b(0)} y={120} size={64}>Three meanings of “render”</Big>
    {cols.map(([n, t, s, a], i) => <Panel key={n} at={b(i + 1)} x={120 + i * 580} y={300} w={530} h={340} accent={a}>
      <div style={{fontSize: 30, color: a, fontWeight: 800}}>{n}</div>
      <div style={{fontSize: 44, fontWeight: 800, marginTop: 12, fontFamily: i === 1 ? MONO : undefined}}>{t}</div>
      <div style={{fontSize: 32, marginTop: 16, color: '#C9CFDC'}}>{s}</div>
    </Panel>)}
    {f >= b(4) && <div style={{position: 'absolute', left: 104, top: 284, width: 562, height: 372, borderRadius: 30, border: `4px solid ${C.amber}`,
      boxShadow: `0 0 60px -10px ${C.amber}`, opacity: Math.min(1, (f - b(4)) / 10)}} />}
    <Pill at={b(4)} x={150} y={740} accent={C.amber} size={34}>⭕ in this video, “render” = number 1</Pill>
  </AbsoluteFill>;
};
export const Diff: React.FC<{at: number; rows: {l: string; r: string; at: number; kind?: 'same' | 'diff' | 'replace'}[]; y?: number}> = ({at, rows, y = 200}) => {
  const f = useCurrentFrame();
  return <>
    <Txt at={at} x={240} y={y - 70} size={30} color={C.dim} weight={700}>BEFORE</Txt>
    <Txt at={at} x={1080} y={y - 70} size={30} color={C.dim} weight={700}>AFTER</Txt>
    {rows.map((r, i) => {
      const on = f >= r.at;
      const c = !on ? '#ffffff22' : r.kind === 'diff' ? C.commit : r.kind === 'replace' ? C.red : C.green;
      return <React.Fragment key={i}>
        {[r.l, r.r].map((t, j) => <div key={j} style={{position: 'absolute', left: 240 + j * 840, top: y + i * 92, width: 600, padding: '14px 24px', borderRadius: 14,
          fontFamily: MONO, fontSize: 30, background: on ? `${c}22` : 'rgba(255,255,255,0.04)', border: `2px solid ${c}`, color: C.text,
          height: 64, boxSizing: 'border-box', display: 'flex', alignItems: 'center', whiteSpace: 'pre'}}>{t}</div>)}
        {on && <div style={{position: 'absolute', left: 905, top: y + i * 92 + 14, fontSize: 30, fontWeight: 800, color: c}}>{r.kind === 'diff' ? 'update' : r.kind === 'replace' ? 'rebuild' : 'keep'}</div>}
      </React.Fragment>;
    })}
  </>;
};
const M3: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    {f < b(2) && <>
      <Big at={b(0)} y={150} size={60}>How did React know only the number changed?</Big>
      <Panel at={b(1)} x={300} y={360} w={600} h={380} accent={C.cyan}><div style={{fontSize: 140, textAlign: 'center'}}>🏠🌳☀️</div></Panel>
      <Panel at={b(1, 8)} x={1020} y={360} w={600} h={380} accent={C.cyan}><div style={{fontSize: 140, textAlign: 'center'}}>🏠🌳🌙</div></Panel>
      <Txt at={b(1, 20)} x={0} y={780} w={1920} size={36}><div style={{textAlign: 'center'}}>spot the difference</div></Txt>
    </>}
    {f >= b(2) && <>
      <ConceptTag at={b(2)} term="Reconciliation" />
      <Diff at={b(2)} y={260} rows={[
        {l: '<main>', r: '<main>', at: b(3)}, {l: '<button>👍 0', r: '<button>👍 1', at: b(3, 30), kind: 'diff'},
        {l: '<div>', r: '<span>', at: b(4), kind: 'replace'}, {l: '<li key=2>', r: '<li key=2>', at: b(4, 40)},
      ]} />
      <Pill at={b(5)} x={240} y={720} accent={C.rose} size={30}>breaks down: React compares mostly by position → lists need keys</Pill>
    </>}
  </AbsoluteFill>;
};
const M3B: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Diff at={b(0)} y={190} rows={[
      {l: '<main>', r: '<main>', at: b(1)}, {l: '<header>', r: '<header>', at: b(2)}, {l: '<h1>Tasklane', r: '<h1>Tasklane', at: b(3)},
      {l: '<button>👍 0', r: '<button>👍 1', at: b(4), kind: 'diff'}, {l: '<ul> + 3 × <li key>', r: '<ul> + 3 × <li key>', at: b(5)},
    ]} />
    <Pill at={b(2, 20)} out={b(3)} x={1080} y={640} accent={C.cyan} size={30} mono>{'<header> ≠ <Header>'}</Pill>
    <AppWindow at={b(6)} x={1240} y={640} w={560} h={360} view={{kind: 'board', likes: 1}} badge={{last: 1, total: 2}} badgeHi={b(6, 10)} />
    <Pill at={b(6)} x={240} y={760} accent={C.commit} size={34}>every element checked · 1 text updated</Pill>
  </AbsoluteFill>;
};
const M4: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Deeper at={b(0)} />
    <Big at={b(1)} y={130} size={64}>The “Virtual DOM” myth</Big>
    <Pill at={b(1, 20)} out={b(3)} x={1200} y={150} accent={C.rose} size={34}>MYTH</Pill>
    <Question at={b(2)} out={b(3)} y={340} label="THE MYTH" q="“The virtual DOM is faster than the real DOM.”" accent={C.rose} />
    {f >= b(3) && f < b(5) && <Snip at={b(3)} x={120} y={300} w={1100} title="by hand" code={"button.textContent = '👍 1'"} accent={C.green} />}
    <Pill at={b(3, 30)} out={b(5)} x={1260} y={320} accent={C.green} size={32}>nothing beats this</Pill>
    <Pill at={b(4)} out={b(5)} x={120} y={520} accent={C.amber} size={32}>rule-of-thumb diff (type + key) · not the minimal change</Pill>
    {f >= b(5) && <>
      <Snip at={b(5)} x={120} y={300} w={820} title="imperative" size={24} accent={C.rose} code={"const btn = document.querySelector('button')\nbtn.textContent = `👍 ${likes}`\nif (tasks.changed) {\n  const ul = document.querySelector('ul')\n  ul.replaceChildren(...tasks.map(makeLi))\n}\n// …and every other case, by hand"} />
      <Snip at={b(5, 14)} x={1000} y={300} w={800} title="declarative (JSX)" size={30} accent={C.green} code={"<button onClick={onLike}>\n  👍 {likes}\n</button>"} />
    </>}
    <Pill at={b(6)} x={1000} y={620} accent={C.green} size={32}>simple code · fast-enough updates</Pill>
    <Pill at={b(7)} x={120} y={800} accent={C.react} size={30}>react.dev talks about render and commit</Pill>
  </AbsoluteFill>;
};
const M5: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Question at={b(0)} y={120} label="A WORRY" q="Does a re-render wipe a card's state?" />
    <Panel at={b(1)} x={120} y={480} w={820} h={300} accent={C.cyan}>
      <div style={{fontSize: 44, fontWeight: 800}}>Mount</div>
      <div style={{fontSize: 32, marginTop: 14, color: '#C9CFDC'}}>first appearance · created · state starts fresh</div>
    </Panel>
    <Panel at={b(2)} x={980} y={480} w={820} h={300} accent={C.green}>
      <div style={{fontSize: 44, fontWeight: 800}}>Re-render</div>
      <div style={{fontSize: 32, marginTop: 14, color: '#C9CFDC'}}>same component called again · state kept</div>
    </Panel>
    <Next at={b(3)} x={120} y={840} topic="keys & remounting" n={3} />
  </AbsoluteFill>;
};
const M6: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <CheckIn at={b(0)} y={360} lines={[{t: <>Render = <span style={{color: C.amber}}>cheap planning</span>: calling functions, small objects</>, at: b(0, 10)},
      {t: <>Commit = <span style={{color: C.commit}}>the real work</span>, kept as small as possible</>, at: b(1)}]} />
  </AbsoluteFill>;
};

export const SCENES_A: Record<string, React.FC> = {C1, C2, I1, I2, T1, T2, T3, T4, T5, T5B, T6, T7, T8, R1, R2, R3, R4, R5, R5B, R6, M2, M1, M3, M3B, M4, M5, M6};
export {Icon};
