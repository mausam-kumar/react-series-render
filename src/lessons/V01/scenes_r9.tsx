/** V01 scenes rewritten for script r4–r9 (draft-and-send analogy, STANDARDS §9 diagrams). These override scenes_a/b/c by id.
 *  Beat numbers b(i) follow script.json. Colours follow STANDARDS §4: pink = committed, amber = pending/working, green = kept, red = discarded, grey = inactive. */
import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {CL} from '../../theme';
import {
  ALL_ELS, AppWindow, Arrow, Big, Code, Console, Counter, Kicker, Next, Opener, Panel, Pill, Question, Snip, ThreeSteps, Tree, Txt, boardLogs,
  lineOf, stepVal, useBeats, C, MONO,
} from './parts';
import {Diff} from './scenes_a';
import {DevSetting, DevWin, Interview} from './scenes_c';
import {BailGate, ChatDraft, DecisionTree, RefBox, Timeline} from '../../edu/diagrams';

/* ============================== INTRO */
const I1: React.FC = () => {
  const {b, f} = useBeats();
  const parts = ['Mental models', 'State & effects', 'Components', 'Data', 'Performance', 'Concurrency', 'Server', 'Testing', 'Architecture'];
  return <AbsoluteFill>
    <Kicker at={b(0)}>REACT · INTERMEDIATE TO ADVANCED</Kicker>
    <Big at={b(0)} y={120} size={76}>How React really works</Big>
    {f < b(1) && <Panel at={b(0, 20)} x={120} y={300} w={1100} accent={C.react}>
      <div style={{fontSize: 30, color: C.dim, fontWeight: 700}}>BEFORE YOU START, YOU SHOULD KNOW</div>
      <div style={{display: 'flex', gap: 18, marginTop: 18}}>{['components', 'props', 'useState', 'onClick'].map((t) =>
        <span key={t} style={{fontFamily: MONO, fontSize: 32, padding: '8px 18px', borderRadius: 12, background: 'rgba(97,218,251,0.12)'}}>{t}</span>)}</div>
      <div style={{fontSize: 30, marginTop: 22, color: '#C9CFDC'}}>New to React? Build one small app first, then come back.</div>
    </Panel>}
    {f >= b(1) && parts.map((p, i) => {
      const on = i === 0 && f >= b(2);
      return <Panel key={p} at={b(1, i * 4)} x={120 + (i % 5) * 340} y={300 + Math.floor(i / 5) * 190} w={310} pad={20} accent={on ? C.react : '#ffffff'}>
        <div style={{fontSize: 26, color: C.dim, fontWeight: 700}}>PART {i + 1}</div>
        <div style={{fontSize: 32, fontWeight: 700, color: on ? C.react : C.text}}>{p}</div>
      </Panel>;
    })}
    <Pill at={b(1, 40)} x={1440} y={680} accent={C.green}>🛠 Rescue: Tasklane</Pill>
    <Pill at={b(2)} x={120} y={700} accent={C.react}>📍 you are here · video 1</Pill>
    {/* starter card, silent: holds to the end of the scene (about 5 s) */}
    <Panel at={b(2, 30)} x={120} y={780} w={1200} pad={22} accent={C.green}>
      <div style={{display: 'flex', gap: 30, alignItems: 'baseline', fontFamily: MONO, fontSize: 32}}>
        <span>steps/s01-starter</span><span style={{color: '#C9CFDC'}}>$ npm install · $ npm run dev</span>
      </div>
      <div style={{fontSize: 30, color: C.dim, marginTop: 6}}>Use this starter, not a fresh template: one lint message looks different there.</div>
      <div style={{fontSize: 30, color: C.dim, marginTop: 4}}>every step is its own folder (<span style={{fontFamily: MONO}}>steps/…</span>)</div>
    </Panel>
  </AbsoluteFill>;
};

/* ============================== CHAPTER 1 · draft and send */
const T1: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Opener num={1} title="The three steps" sub="Every update in React: trigger, render, commit" until={b(1)}>
      <ThreeSteps at={b(1)} y={300} out={b(2)} />
      <ChatDraft at={b(2, 10)} x={550} y={260} incoming={b(2, 20)} labels={false} />
    </Opener>
  </AbsoluteFill>;
};
const T2: React.FC = () => {
  const {b, f} = useBeats();
  const click = b(0, 30);
  return <AbsoluteFill>
    <Kicker at={0}>DRAFT AND SEND</Kicker>
    <ChatDraft at={0} x={100} y={160} w={760} h={600} incoming={b(0, 6)} typing={b(1, 6)} send={b(2, 12)} />
    {/* the real app on the right does the same three steps */}
    <AppWindow at={b(0, 20)} x={1110} y={160} w={720} h={740} view={{kind: 'board', likes: f >= b(2, 12) ? 1 : 0}} click={[click]}
      flashes={[{at: b(4, 6), els: ALL_ELS}]} badge={f >= b(2, 12) ? {last: 1, total: 2} : undefined} badgeHi={b(2, 16)} />
    <Pill at={b(1, 20)} out={b(2)} x={120} y={800} accent={C.amber} size={30}>6 calls (drafts)</Pill>
    {/* a line between the chat and the draft box (not a strike-out) */}
    {f >= b(3) && <div style={{position: 'absolute', left: 120, top: 618, width: 720, height: 5, borderRadius: 3, background: 'rgba(255,255,255,0.5)'}} />}
    <Txt at={b(3, 6)} out={b(4)} x={120} y={800} w={760} size={34} color="#C9CFDC">a draft sends nothing · nobody sees it until you press send</Txt>
    {/* compact counters under the chat (the browser fills the right side down to y 900) */}
    {([['6', 'drafts', C.amber, b(4), 180], ['1', 'sent', C.commit, b(4, 12), 520]] as const).map(([n, l, c, at, x]) =>
      <Panel key={l} at={at} x={x} y={792} w={300} pad={18} accent={c}>
        <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 20}}>
          <span style={{fontSize: 96, fontWeight: 850, color: c, lineHeight: 1}}>{n}</span><span style={{fontSize: 36, fontWeight: 650}}>{l}</span>
        </div>
      </Panel>)}
  </AbsoluteFill>;
};
const T3: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    {f < b(2) && <ChatDraft at={0} x={160} y={170} w={760} h={600} incoming={0} typing={0} erase={b(0, 30)} reply="Hmm, maybe not Friday…" labels={false} />}
    <Pill at={b(0, 50)} out={b(2)} x={160} y={810} accent={C.grey} size={30}>draft erased · send untouched</Pill>
    <Panel at={b(1)} out={b(2)} x={1040} y={240} w={720} accent={C.red}>
      <div style={{fontSize: 38, fontWeight: 800}}>React may render, then throw the result away</div>
    </Panel>
    <Panel at={b(1, 30)} out={b(2)} x={1040} y={520} w={720} accent={C.grey} pad={24}>
      <div style={{opacity: 0.55, fontSize: 34, fontFamily: MONO}}>later in this video: 1 log · 0 changes 👀</div>
    </Panel>
    {f >= b(2) && <>
      <Big at={b(2)} y={140} size={56}>Where the picture breaks</Big>
      <Panel at={b(2, 10)} x={160} y={300} w={720} accent="#ffffff">
        <div style={{fontSize: 32, color: C.dim}}>a message</div>
        <div style={{fontSize: 40, fontWeight: 700, marginTop: 10}}>is sent whole</div>
      </Panel>
      <AppWindow at={b(2, 30)} x={1000} y={260} w={760} h={740}view={{kind: 'board', likes: 1}} flashes={[]} badge={{last: 1, total: 2}} badgeHi={b(2, 50)} />
      <Txt at={b(2, 50)} x={160} y={560} w={720} size={34} color={C.commit} weight={700}>React only changes the parts that are different</Txt>
      <Next at={b(2, 70)} x={160} y={700} topic="how it knows" n="· chapter 3" />
    </>}
  </AbsoluteFill>;
};

/* ============================== CHAPTER 2 · end */
const R6: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Panel at={b(0)} x={120} y={170} w={420} accent={C.react}><div style={{fontSize: 44, fontWeight: 800}}>React</div></Panel>
    <Arrow at={b(0, 10)} x={580} y={220} w={180} label="calls" />
    <Panel at={b(0, 16)} x={800} y={170} w={420} accent={C.amber}><div style={{fontSize: 40, fontWeight: 800, fontFamily: MONO}}>Header()</div></Panel>
    <Arrow at={b(0, 26)} x={1260} y={220} w={180} label="returns" />
    <Panel at={b(0, 32)} x={1480} y={170} w={320} accent={C.amber}><div style={{fontSize: 40, fontWeight: 800, fontFamily: MONO}}>{'{ … }'}</div></Panel>
    {f < b(2) && <>
      <ChatDraft at={b(1)} x={120} y={330} w={760} h={480} incoming={b(1)} typing={b(1)} reply="<header>…</header>" labels={false} />
      <Txt at={b(1, 20)} x={960} y={520} w={820} size={36} color="#C9CFDC">a description, written in the draft box · the chat is still empty</Txt>
    </>}
    <ThreeSteps at={b(2)} y={640} small glow={[{i: 2, at: b(2, 10)}]} />
  </AbsoluteFill>;
};

/* ============================== CHAPTER 3 · compare */
const M3: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Big at={b(0)} y={130} size={56}>How did React know only the number changed?</Big>
    {f >= b(1) && <Diff at={b(1)} y={356} rows={[
      {l: '<main>', r: '<main>', at: b(3)}, {l: '<button>👍 0', r: '<button>👍 1', at: b(3, 30), kind: 'diff'},
      {l: '<div>', r: '<span>  (example)', at: b(4), kind: 'replace'}, {l: '<li key="2">', r: '<li key="2">', at: b(5)},
    ]} />}
    <Pill at={b(2)} x={120} y={40} accent={C.cyan} size={26}>⚡ QUICK CONCEPT · reconciliation</Pill>
    <Txt at={b(2, 10)} x={240} y={212} w={1400} size={32} color="#C9CFDC">compare old and new, piece by piece</Txt>
    <Pill at={b(5, 20)} x={240} y={740} accent={C.react} size={30}>keys tell React which item is which <span style={{color: C.dim}}>→ video 3</span></Pill>
  </AbsoluteFill>;
};
const M4: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Pill at={b(0)} x={120} y={40} accent="#9CA3AF" size={26}>⚡ GOING DEEPER</Pill>
    <Big at={b(0)} y={130} size={64}>The “virtual DOM” myth</Big>
    <Pill at={b(0, 20)} out={b(2)} x={1200} y={150} accent={C.red} size={34}>MYTH</Pill>
    <Question at={b(1)} out={b(2)} y={340} label="THE MYTH" q="“The virtual DOM is faster than the real DOM.”" accent={C.red} />
    {f >= b(2) && f < b(4) && <Snip at={b(2)} x={120} y={300} w={1100} title="by hand" code={"button.textContent = '👍 1'"} accent={C.green} />}
    <Pill at={b(2, 30)} out={b(4)} x={1260} y={320} accent={C.green} size={32}>nothing beats this</Pill>
    <Panel at={b(2, 40)} out={b(4)} x={120} y={500} w={1100} accent={C.green} pad={28}>
      <div style={{fontSize: 26, color: C.dim, fontWeight: 700, letterSpacing: 3}}>WORK FOR ONE UPDATE (shorter = faster)</div>
      <div style={{display: 'flex', alignItems: 'center', marginTop: 16, fontSize: 32}}><span style={{width: 600, whiteSpace: 'nowrap'}}>by hand: 1 write</span>
        <span style={{display: 'inline-block', width: 160, height: 24, background: C.green, borderRadius: 8}} /></div>
      <div style={{display: 'flex', alignItems: 'center', marginTop: 16, fontSize: 32}}><span style={{width: 600, whiteSpace: 'nowrap'}}>virtual DOM: diff + the same write</span>
        <span style={{display: 'inline-block', width: 420, height: 24, background: C.grey, borderRadius: 8}} /></div>
    </Panel>
    <Pill at={b(3)} out={b(4)} x={120} y={790} accent={C.grey} size={32}>rule-of-thumb diff (type + key) · not the smallest change</Pill>
    {f >= b(4) && <>
      <Snip at={b(4)} x={120} y={300} w={890} title="by hand" size={30} accent={C.grey} code={"const btn = document.querySelector('button')\nbtn.textContent = `👍 ${likes}`\nconst ul = document.querySelector('ul')\nul.replaceChildren(...tasks.map(makeLi))"} />
      <Snip at={b(4, 14)} x={1040} y={300} w={760} title="JSX: describe it" size={30} accent={C.green} code={"<button onClick={onLike}>\n  👍 {likes}\n</button>"} />
    </>}
    <Pill at={b(5)} x={1040} y={620} accent={C.green} size={32}>simple code · fast-enough updates</Pill>
    <Pill at={b(6)} x={120} y={800} accent={C.react} size={30}>react.dev: render and commit</Pill>
  </AbsoluteFill>;
};


/* ============================== CHAPTER 4 · same value, children */
const SV = 's05a-same-value/src/demos/SameValue.tsx';
const CD = 's05b-children/src/demos/ChildrenDemo.tsx';
const H6: React.FC = () => {
  const {b, f} = useBeats();
  const c0 = b(0, 30), c1 = b(2, 15), c2 = b(3, 30);
  const count = stepVal(f, [[0, 0], [c1, 1]]);
  const logs = [{t: 'SameValue rendered', at: c1 + 3}, {t: 'Child rendered', at: c1 + 5}, {t: 'SameValue rendered', at: b(4, 3)}];
  const badge = {last: stepVal<number | null>(f, [[0, null], [c0, 0], [c1 + 4, 1], [b(4), 0]]), total: f >= c1 + 4 ? 2 : 1};
  return <AbsoluteFill>
    <AppWindow at={0} x={120} y={150} w={1000} h={560} view={{kind: 'same', count}} click={[c1, c0, b(4)]} badge={badge} flashes={[]} />
    <Console at={0} y={150} h={560} lines={logs} clearAt={[c1 - 2, b(4) - 2]} />
    <Pill at={b(1)} out={b(2)} x={140} y={820} accent={C.grey} size={30}>same value → not even called</Pill>
    <Question at={b(3)} out={b(4)} y={740} label="PREDICT" q="Set it to 1 again?" />
    <Pill at={b(4, 10)} x={140} y={820} accent={C.amber} size={30}>1 log · child skipped · 0 changes</Pill>
  </AbsoluteFill>;
};
void SV;
const H6B: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Panel at={b(0)} x={120} y={110} w={1680} accent={C.cyan} pad={26}>
      <div style={{fontSize: 26, color: C.cyan, letterSpacing: 4, fontWeight: 700}}>REACT.DEV · useState CAVEATS</div>
      <div style={{fontSize: 38, marginTop: 10, fontStyle: 'italic'}}>“…React may still need to call your component before skipping the children…”</div>
    </Panel>
    {f < b(3) && <BailGate y={340} at={b(0, 30)} shortcut={b(0, 50)} callOnce={b(1)} stop={b(1, 30)} commitNone={b(2)} />}
    <Txt at={b(0, 50)} out={b(3)} x={240} y={830} w={640} size={26} color={C.dim}>shortcut gate: from React's source</Txt>
    <Pill at={b(2, 30)} out={b(3)} x={1040} y={960} accent={C.grey} size={28}>third click → 0 logs</Pill>
    {f >= b(3) && <ChatDraft at={b(3)} x={560} y={330} h={520} incoming={b(3)} typing={b(3)} erase={b(3, 20)} reply="count: 1 (again)" />}
  </AbsoluteFill>;
};
const H7: React.FC = () => {
  const {b, f} = useBeats();
  const click = b(4);
  const likes = f >= click ? 1 : 0;
  const ln = lineOf(CD, '<TaskList tasks={TASKS} />');
  const nodes = [
    {id: 'demo', label: 'ChildrenDemo', x: 760, y: 0}, {id: 'frame', label: 'Frame', x: 760, y: 170, parent: 'demo'},
    {id: 'list', label: 'TaskList', x: 760, y: 340, parent: 'frame'},
    {id: 'c0', label: 'TaskCard', x: 460, y: 510, parent: 'list'}, {id: 'c1', label: 'TaskCard', x: 760, y: 510, parent: 'list'},
    {id: 'c2', label: 'TaskCard', x: 1060, y: 510, parent: 'list'},
  ];
  return <AbsoluteFill>
    {/* the ChildrenDemo function (lines 6–13; line 5 is a long comment the narration doesn't need) */}
    {f < b(2) && <Code file={CD} lines={[6, 13]} at={b(0)} x={120} y={150} w={1360} size={30} focus={[{lines: [ln - 1, ln, ln + 1], at: b(1)}]} />}
    {f >= b(2) && f < b(3) && <>
      <Pill at={b(2)} x={120} y={40} accent={C.cyan} size={26}>⚡ QUICK CONCEPT · children</Pill>
      <Snip at={b(2, 8)} x={120} y={260} w={1300} title="children" size={36} code={'<Frame>\n  <TaskList tasks={TASKS} />   ← arrives as children\n</Frame>'} />
    </>}
    {f >= b(3) && f < b(5) && <>
      <AppWindow at={b(3)} x={120} y={150} w={1000} h={630} view={{kind: 'children', likes}} click={[click]} />
      <Console at={b(3)} h={630} lines={[{t: 'Frame rendered', at: Math.max(click + 3, b(4))}]} />
      <Question at={b(3, 6)} out={b(4)} y={800} label="PREDICT" q="Does the list render too?" />
    </>}
    {f >= b(5) && f < b(7) && <Code file={CD} lines={[6, 13]} at={b(5)} x={120} y={150} w={1000} size={30} focus={[{lines: [ln], at: b(5, 10)}]} />}
    <Pill at={b(6)} out={b(7)} x={1160} y={260} accent={C.green} size={30}>same element object → Frame's children</Pill>
    {f >= b(7) && f < b(8) && <>
      <Tree at={b(7)} x={0} y={200} scale={0.85} nodes={nodes} lit={{frame: b(7)}} grey={{list: b(7, 15), c0: b(7, 20), c1: b(7, 20), c2: b(7, 20)}} />
      <Pill at={b(7, 20)} x={1180} y={600} accent={C.grey} size={30}>TaskList + 3 cards: branch skipped</Pill>
    </>}
    {f >= b(8) && <>
      <Panel at={b(8)} x={120} y={340} w={1680} h={200} accent={C.react}>
        <div style={{fontSize: 40, fontWeight: 750}}>A state update renders the elements that component creates.</div>
        <Txt at={b(9)} x={32} y={110} w={1600} size={34} color="#C9CFDC">footnote: children were created higher up, in ChildrenDemo, which didn't render</Txt>
      </Panel>
      <Pill at={b(10)} x={120} y={700} accent={C.react} size={28}>we use this on purpose <span style={{color: C.dim}}>→ Part 5 · performance</span></Pill>
    </>}
  </AbsoluteFill>;
};

/* ============================== CHAPTER 5 · purity */
const M6B = 's06b-strict-on/src/main.tsx';
const P5: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    {f < b(2) && <Code file={M6B} at={b(0)} x={120} y={150} w={1000} size={30} focus={[{lines: [lineOf(M6B, '<StrictMode>'), lineOf(M6B, '</StrictMode>')], at: b(0, 10)}]} />}
    {f >= b(1) && <AppWindow at={b(1)} x={1160} y={150} w={660} h={640} view={{kind: 'guests', likes: 0, guests: [2, 4, 6]}} />}
    {f >= b(2) && <Timeline x={120} y={200} w={980} at={b(2)} title="dev, Strict Mode on · counter value" segs={[
      {label: 'Guest 1', sub: 'calls 1, 2 → #2', color: C.amber, at: b(2, 6)},
      {label: 'Guest 2', sub: 'calls 3, 4 → #4', color: C.amber, at: b(2, 18)},
      {label: 'Guest 3', sub: 'calls 5, 6 → #6', color: C.amber, at: b(2, 30)},
    ]} />}
    <Pill at={b(3)} x={120} y={860} accent={C.green} size={32}>Strict Mode: the bug shows up on the first load, not the tenth click</Pill>
  </AbsoluteFill>;
};
const P7B: React.FC = () => {
  const {b} = useBeats();
  const bad: [string, string][] = [['outsideList.push(task)', 'an array from outside'], ['task.title = title.trim()', "the parent's prop object"], ["document.title = 'Tasklane'", 'the browser, mid-render']];
  return <AbsoluteFill>
    <Pill at={b(0)} x={120} y={40} accent="#9CA3AF" size={26}>⚡ GOING DEEPER</Pill>
    <Big at={b(0)} y={110} size={54}>Three more ways to break purity</Big>
    {bad.map(([code, why], i) => <Panel key={code} at={b(1 + i)} x={120} y={240 + i * 150} w={1680} pad={24} accent={C.red}>
      <span style={{fontFamily: MONO, fontSize: 34}}>❌ {code}</span><span style={{fontSize: 30, color: C.dim, marginLeft: 30}}>— {why}</span>
    </Panel>)}
    <Pill at={b(4)} x={120} y={720} accent={C.green} size={30}>fix: calculate from props & state · side effects → handlers</Pill>
    <Pill at={b(5)} x={1180} y={720} accent={C.green} size={30}>…or effects (chapter 6)</Pill>
    <Snip at={b(6)} x={120} y={795} w={1680} title="✅ fine: local" size={30} code={'const list = []; list.push(task)   // created inside the component'} accent={C.green} />
  </AbsoluteFill>;
};

/* ============================== CHAPTER 6 · ref, effect, hook */
const FL = 's07a-flash/src/useRenderFlash.ts';
const B7 = 's07a-flash/src/Board.tsx';
const S2: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Pill at={b(0)} x={120} y={70} accent={C.cyan} size={28}>step 1 of 2 · the real element</Pill>
    {f < b(1) && <Snip at={b(0, 10)} x={1100} y={330} w={640} title="on the page (live)" size={32} code={'<li>Write the plan</li>'} />}
    <Pill at={b(1)} x={1400} y={110} accent={C.cyan} size={26}>⚡ QUICK CONCEPT · useRef</Pill>
    <RefBox x={200} y={220} at={b(1)} attach={b(2)} fill={b(3)} point={b(5)} />
    <Pill at={b(3, 20)} x={200} y={680} accent={C.green} size={30}>changing it causes no render</Pill>
    <Txt at={b(4)} x={200} y={760} w={1500} size={32} color="#C9CFDC">you never fill it yourself: React fills it in the commit, and empties it when the element goes away</Txt>
    <Pill at={b(5)} x={1100} y={680} accent={C.commit} size={30}>points at it · never moved <span style={{color: C.dim}}>→ video 7</span></Pill>
    <Pill at={b(6)} x={200} y={880} accent={C.commit} size={32}>touch it only after the commit</Pill>
  </AbsoluteFill>;
};
const S2B: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Pill at={b(0)} x={120} y={70} accent={C.commit} size={28}>step 2 of 2 · after the commit</Pill>
    <Panel at={b(0)} x={120} y={310} w={320} accent={C.cyan} pad={22}>
      <div style={{fontFamily: MONO, fontSize: 30}}>📦 ref.current</div><div style={{fontSize: 26, color: C.commit}}>filled at commit</div>
    </Panel>
    <Timeline x={520} y={300} w={1280} at={b(0, 10)} segs={[
      {label: 'Render', color: C.amber, at: b(0, 10)}, {label: 'Commit', sub: 'box filled', color: C.commit, at: b(0, 20)},
      {label: 'Effect', sub: 'may touch the page', color: C.green, at: b(1)},
    ]} />
    {f >= b(2) && <Snip at={b(2)} x={120} y={560} w={900} title="useEffect" size={34} code={'useEffect(fn, [deps])'} accent={C.grey} />}
    {f >= b(2) && f < b(3) && <div style={{position: 'absolute', left: 490, top: 650, width: 135, height: 6, background: C.red, transform: 'rotate(-8deg)'}} />}
    {f >= b(3) && <Snip at={b(3)} x={1060} y={560} w={740} title="no list" size={34} code={'useEffect(() => { … })'} accent={C.green} />}
    <Pill at={b(3, 20)} x={1060} y={800} accent={C.green} size={30}>runs after every commit</Pill>
    <Next at={b(4)} x={120} y={800} topic="effects" n={5} />
  </AbsoluteFill>;
};
const S3: React.FC = () => {
  const {b, f} = useBeats();
  const code = f >= b(2);
  return <AbsoluteFill>
    {!code && <>
      <Panel at={b(0)} x={120} y={170} w={560} accent={C.cyan}><div style={{fontSize: 40, fontWeight: 750}}>📦 ref box</div></Panel>
      <Panel at={b(0, 8)} x={760} y={170} w={560} accent={C.green}><div style={{fontSize: 40, fontWeight: 750}}>⏱ effect after commit</div></Panel>
      {['Board', 'Header', 'TaskList', 'TaskCard'].map((n, i) => <Pill key={n} at={b(0, 20 + i * 6)} x={120 + i * 330} y={400} mono accent={C.react}>{`<${n}>`}</Pill>)}
      <Pill at={b(1)} x={1380} y={110} accent={C.cyan} size={26}>⚡ QUICK CONCEPT · custom hook</Pill>
      <Snip at={b(1, 10)} x={120} y={520} w={1100} title="a function whose name starts with use" size={34} code={'function useSomething() {\n  useRef(…); useEffect(…)\n}'} />
      <Next at={b(1, 30)} x={1280} y={560} topic="custom hooks" n={8} />
    </>}
    {/* the function only (lines 6–15) at 30 px; line 10 is ~1,490 px wide, so the panel is wide and the tags go underneath */}
    {code && <Code file={FL} lines={[6, 15]} at={b(2)} x={120} y={150} w={1540} size={30}
      reveal={[b(2), b(2, 10), b(3), b(4), b(4, 4), b(4, 8), b(5), b(5), b(6), b(6)]}
      focus={[{lines: [lineOf(FL, 'useRef<T>(null)')], at: b(2, 20)}, {lines: [lineOf(FL, 'useEffect(() => {')], at: b(3)},
        {lines: [lineOf(FL, '.animate(')], at: b(4)}, {lines: [lineOf(FL, 'duration: 600')], at: b(5)}, {lines: [lineOf(FL, 'return ref')], at: b(6)}, {lines: [], at: b(7)}]} />}
    {code && <Pill at={b(4, 30)} x={120} y={730} accent={C.grey} size={28}>element.animate: built in</Pill>}
    {/* b5: the outline fading, as three still steps (0 → 300 → 600 ms) */}
    {f >= b(5) && f < b(6) && [1, 0.5, 0].map((o, i) => <div key={i} style={{position: 'absolute', left: 420 + i * 440, top: 820,
      opacity: interpolate(f, [b(5) + i * 6, b(5) + i * 6 + 10], [0, 1], CL)}}>
      <div style={{width: 360, padding: '16px 24px', boxSizing: 'border-box', borderRadius: 14, background: '#f8fafc', color: '#0f172a', fontSize: 30, fontWeight: 600,
        outline: `5px solid rgba(236,72,153,${o})`, outlineOffset: 3}}>Write the plan</div>
      <div style={{marginTop: 14, textAlign: 'center', fontFamily: MONO, fontSize: 30, color: C.commit}}>{[0, 300, 600][i]} ms</div>
    </div>)}
    {f >= b(7) && <>
      <Pill at={b(7)} x={120} y={830} accent={C.cyan} size={28}>📦 ref box</Pill>
      <Pill at={b(7, 10)} x={420} y={830} accent={C.green} size={28}>⏱ effect after commit</Pill>
      <Pill at={b(7, 20)} x={850} y={830} accent={C.react} size={28}>🎁 one hook wraps both</Pill>
    </>}
  </AbsoluteFill>;
};
const S4: React.FC = () => {
  const {b, f} = useBeats();
  // b0: Board (lines 5–15) · from b1: TaskList + TaskCard (lines 28–44) and the Header line, all at 30 px (the whole file would run off the frame)
  return <AbsoluteFill>
    {f < b(1) && <Code file={B7} lines={[5, 15]} at={b(0)} x={120} y={130} w={1300} size={30}
      focus={[{lines: [lineOf(B7, 'useRenderFlash<HTMLElement>()'), lineOf(B7, '<main ref={ref}>')], at: b(0, 10)}]} />}
    {f >= b(1) && <>
      <Code file={B7} lines={[28, 44]} at={b(1)} x={120} y={96} w={1130} size={30}
        focus={[{lines: [lineOf(B7, '<ul ref={ref}>'), lineOf(B7, '<li ref={ref}>')], at: b(1, 6)}, {lines: [lineOf(B7, 'useRenderFlash<HTMLLIElement>()')], at: b(2)}]} />
      <Snip at={b(1)} x={1280} y={96} w={520} title="Board.tsx · Header" size={30} code={'<header ref={ref}>'} focus={[{lines: [1], at: b(1, 6)}]} />
    </>}
    <Pill at={b(1, 10)} x={1280} y={330} accent={C.react} size={28} mono>main · header · ul · li</Pill>
    <Pill at={b(2, 10)} x={1280} y={430} accent={C.cyan} size={28}>{'<T> = which kind of element'}</Pill>
    <Next at={b(3)} x={1280} y={530} topic="generics" n={14} />
  </AbsoluteFill>;
};
const S6: React.FC = () => {
  const {b, f} = useBeats();
  const r = b(0, 20);
  return <AbsoluteFill>
    <Pill at={b(0)} x={120} y={40} accent="#9CA3AF" size={26}>⚡ GOING DEEPER</Pill>
    {f < b(2) && <AppWindow at={b(0)} x={120} y={150} w={1000} h={700} view={{kind: 'board', likes: 0}} flashes={[{at: r, els: ALL_ELS}]} />}
    {f < b(2) && <Counter at={b(1)} x={1240} y={240} n="12" label="animation calls on load" accent={C.commit} />}
    <Txt at={b(1, 20)} out={b(2)} x={1240} y={560} w={640} size={30} color={C.dim}>measured · dev · Strict Mode on<br />(6 expected)</Txt>
    {f >= b(2) && <Timeline y={220} at={b(2)} title="dev, Strict Mode on · on first load only" segs={[
      {label: 'run', color: C.green, at: b(2, 6)}, {label: 'undo', sub: f >= b(3) ? 'nothing to undo' : undefined, color: C.grey, at: b(2, 18), grey: b(3)},
      {label: 'run again', color: C.green, at: b(2, 30)},
    ]} />}
    <Pill at={b(3, 10)} x={160} y={560} accent={C.green} size={30}>our flash: runs ×2</Pill>
    {/* one element, enlarged: two identical outlines stacked exactly (drawn as one), label ×2 */}
    {f >= b(4) && <div style={{position: 'absolute', left: 1000, top: 620, width: 600, padding: '28px 34px', boxSizing: 'border-box', borderRadius: 16, background: '#f8fafc',
      color: '#0f172a', fontSize: 40, fontWeight: 600, outline: `5px solid ${C.commit}`, outlineOffset: 4, boxShadow: `0 0 0 14px ${C.commit}44`,
      opacity: interpolate(f, [b(4), b(4) + 12], [0, 1], CL)}}>Write the plan</div>}
    <Pill at={b(4, 20)} x={1530} y={560} accent={C.commit} size={30}>×2</Pill>
    <Txt at={b(4, 20)} x={160} y={660} w={800} size={32}>two identical outlines, same instant → one flash to your eye</Txt>
    <Pill at={b(5)} x={160} y={800} accent={C.cyan} size={30}>undo = cleanup <span style={{color: C.dim}}>→ video 5</span></Pill>
  </AbsoluteFill>;
};
const S7: React.FC = () => {
  const {b, f} = useBeats();
  const c1 = b(1, 10), c2 = b(2, 8);
  const logs = [...['SameValue rendered', 'SameValue rendered', 'Child rendered', 'Child rendered'].map((t, i) => ({t, at: c1 + 3 + i, dim: i % 2 === 1})),
    {t: 'SameValue rendered', at: c2 + 3}, {t: 'SameValue rendered', at: c2 + 4, dim: true}];
  return <AbsoluteFill>
    {f < b(3) && <>
      <AppWindow at={b(0)} x={120} y={150} w={1000} h={620} view={{kind: 'same', count: f >= c1 ? 1 : 0}} click={[c1, -9999, c2]}
        flashes={[{at: c1 + 4, els: ['div', 'p']}]} badge={{last: stepVal<number | null>(f, [[0, null], [c1 + 4, 1], [c2, 0]]), total: f >= c1 + 4 ? 2 : 1}} />
      <Console at={b(0)} y={150} h={620} lines={logs} clearAt={[c2 - 2]} />
    </>}
    {f >= b(2) && f < b(4) && <>
      <Counter at={b(2, 10)} x={f >= b(3) ? 120 : 1290} y={f >= b(3) ? 110 : 780} w={300} n="2" label="calls" accent={C.amber} />
    </>}
    {f >= b(3) && f < b(4) && <BailGate y={330} at={b(3)} callOnce={b(3)} stop={b(3, 40)} commitNone={b(3, 70)} strict />}
    {f >= b(4) && <>
      <ChatDraft at={b(4)} x={160} y={200} w={760} h={600} incoming={b(4)} typing={b(4)} erase={b(4, 20)} reply="count: 1 (again)" labels={false} />
      <Pill at={b(4, 30)} x={1020} y={380} accent={C.grey} size={34}>nothing committed → nothing flashed</Pill>
      <Pill at={b(4, 50)} x={1020} y={500} accent={C.grey} size={32}>the deleted draft, caught on camera</Pill>
    </>}
  </AbsoluteFill>;
};

/* ============================== CHAPTER 7 · React 19 */
const N1: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Opener num={7} title="What React 19 changes here" sub="Four differences, each tied to something we saw" until={b(1)}>
      {f < b(3) && <>
        <Pill at={b(1)} x={120} y={150} accent={C.react} size={28}>1 · the element marker</Pill>
        <Console at={b(1, 10)} x={120} y={260} w={1680} h={300} count={false} lines={[
          {t: 'older:     $$typeof: Symbol(react.element)', at: b(1, 16), dim: true},
          {t: 'React 19:  $$typeof: Symbol(react.transitional.element)', at: b(1, 40)}]} />
        <Pill at={b(2)} x={120} y={620} accent={C.green} size={30}>you'll see it · never write it</Pill>
      </>}
      {f >= b(3) && <>
        <Pill at={b(3)} x={120} y={150} accent={C.react} size={28}>2 · useMemo / useCallback in Strict Mode</Pill>
        <Snip at={b(3, 10)} x={120} y={250} w={1100} title="remembered between renders" size={30} code={'const visible = useMemo(\n  () => tasks.filter((t) => !t.done),\n  [tasks],\n)'} />
        <Snip at={b(4)} x={120} y={560} w={1100} title="same idea, for a function" size={30} code={'const onLike = useCallback(() => …, [])'} />
        <Pill at={b(5)} x={1260} y={280} accent={C.green} size={28}>2nd call reuses the 1st result</Pill>
        <Pill at={b(6)} x={1260} y={390} accent={C.amber} size={28}>first mount: calculation still runs ×2</Pill>
        <Txt at={b(6, 30)} x={1260} y={490} w={560} size={30} color={C.dim}>measured · dev · Strict Mode on · React 19.3.1 · keep it pure</Txt>
      </>}
    </Opener>
  </AbsoluteFill>;
};

/* ============================== CHAPTER 8 · DevTools */
const APP11 = 's11-final/src/App.tsx';
const D1: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Opener num={8} title="Seeing renders yourself" sub="A tool that does what our flash hook did" until={b(1)}>
      {f < b(2) && <Code file={APP11} at={b(1)} x={420} y={260} w={1080} size={36} focus={[{lines: [lineOf(APP11, 'return <Board />')], at: b(1, 10)}]} />}
      {f >= b(2) && <Pill at={b(2)} x={120} y={60} accent={C.cyan} size={26}>⚡ QUICK CONCEPT · React DevTools</Pill>}
      {f >= b(2) && f < b(6) && <DevWin at={b(2)} tab={f >= b(5) ? 'Profiler' : f >= b(4) ? 'Settings' : f >= b(3) ? 'Profiler' : 'Components'}>
        <div style={{fontSize: 30, color: C.dim}}>A browser extension from the React team · adds two tabs: Components and Profiler</div>
        {f >= b(4) && <div style={{position: 'relative', height: 200}}><DevSetting at={b(4)} on={b(4, 30)} y={40} x={0} label="Highlight updates when components render." /></div>}
        {f >= b(5) && <div style={{position: 'relative', height: 120}}><DevSetting at={b(5)} on={b(5, 30)} y={0} x={0} label="Record why each component rendered while profiling." /></div>}
      </DevWin>}
      {f >= b(6) && <DevWin at={b(6)} tab="Profiler">
        <div style={{display: 'flex', gap: 40}}>
          <div style={{fontFamily: MONO, fontSize: 32, lineHeight: 1.8, width: 600}}>{[['Board', -1], ['  Header', 8], ['  TaskList', 7], ['    TaskCard ×3', -1]].map(([t, i]) =>
            <div key={t as string} style={{whiteSpace: 'pre', color: (i as number) >= 0 && f >= b(i as number) && (i === 8 || f < b(8)) ? C.react : C.text}}>{t}</div>)}</div>
          <div style={{position: 'relative', flex: 1, padding: 24, borderRadius: 14, background: 'rgba(255,255,255,0.05)'}}>
            <div style={{fontSize: 30, color: C.dim, fontWeight: 700}}>Why did this render?</div>
            {f < b(8) ? <Txt at={b(7)} x={24} y={70} size={34} color={C.text}>• The parent component rendered.</Txt>
              : <Txt at={b(8)} x={24} y={70} size={34} color={C.text}>• Props changed: (likes, onLike)</Txt>}
          </div>
        </div>
      </DevWin>}
      <Pill at={b(8, 40)} x={480} y={930} accent={C.grey} size={28}>what changed ≠ why it rendered</Pill>
      <Next at={b(8, 50)} x={1100} y={930} topic="profiling" n={35} />
    </Opener>
  </AbsoluteFill>;
};

/* ============================== CHAPTER 9 · mistakes */
const X1: React.FC = () => {
  const {b} = useBeats();
  const rows: [number, number, string, string][] = [
    [1, 2, '❌ “A re-render rebuilt the page.” · 6 renders → 1 change', '✅ check the page, not the render count'],
    [3, 3, '❌ Side effects during render', '✅ keep render pure · side effects in handlers or effects'],
    [4, 4, '❌ Strict Mode off because logs print twice', '✅ keep the check · fix the bug'],
    [5, 6, '❌ memo everywhere · memo compares props on every render', '✅ measure first'],
  ];
  return <AbsoluteFill>
    <Opener num={9} title="Common mistakes" sub="Four of them, now that you know how this works" until={b(1)}>
      {rows.map(([i, j, bad, good], k) => <Panel key={bad} at={b(i)} x={120} y={130 + k * 205} w={1680} h={130} pad={22} accent={C.red}>
        <div style={{fontSize: 34, fontWeight: 750}}>{bad}</div>
        <Txt at={j === i ? b(i, 40) : b(j)} x={22} y={70} w={1600} size={30} color={C.green}>{good}</Txt>
      </Panel>)}
    </Opener>
  </AbsoluteFill>;
};

/* ============================== CHAPTER 10 · decision-tree recap */
const E2: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <DecisionTree at={b(0)} shrink={b(7)} branches={[
      {q: 'Its own state got a new value?', a: 'renders', at: b(1), leaf: 'same value → stops early · commits nothing (react.dev + measured)', leafAt: b(2)},
      {q: 'Own state unchanged: did a parent render?', a: 'renders too', at: b(3), leaf: 'except children content: created above, not re-rendered', leafAt: b(4)},
      {q: 'Twice in dev, once in production?', a: 'Strict Mode', at: b(5), leaf: 'dev only · measured', leafAt: b(5, 30)},
    ]} final={{text: 'Did the page actually change? Check the DOM, not the render count.', at: b(6)}} />
    {f >= b(7) && <>
      <AppWindow at={b(7)} x={120} y={150} w={900} h={760} view={{kind: 'board', likes: 1}} flashes={[{at: b(7, 10), els: ALL_ELS}]} badge={{last: 1, total: 2}} badgeHi={b(7, 30)} />
      <Counter at={b(7, 20)} x={1100} y={560} w={300} n="6" label="drafts" accent={C.amber} />
      <Counter at={b(7, 34)} x={1460} y={560} w={300} n="1" label="sent" accent={C.commit} />
    </>}
    <Pill at={b(8, 10)} x={1240} y={880} accent={C.green} size={30}>no redraw · no performance bug</Pill>
  </AbsoluteFill>;
};
const E5: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    {f < b(4) && <Interview n="3 / 3" q="Why does my component render twice?" qAt={b(0)} pauseAt={b(1)} ansAt={b(2)} answer={[
      {t: 'Strict Mode, in development, calls components twice to catch impure renders.', at: b(2)},
      {t: 'On mount, effects also run, undo, and run again.', at: b(2, 60)},
      {t: 'A production build renders once.', at: b(3)}]} />}
    {f >= b(4) && <Interview n="BONUS" q="Why did a child render when its props didn't change?" qAt={b(4)} pauseAt={b(4, 60)} ansAt={b(5)} answer={[
      {t: 'Its parent rendered and created a new element for it.', at: b(5)},
      {t: 'Without memo, React doesn\'t compare props.', at: b(5, 50)},
      {t: 'Exception: content passed in as children.', at: b(5, 90)}]} />}
  </AbsoluteFill>;
};

export const SCENES_R9: Record<string, React.FC> = {I1, T1, T2, T3, R6, M3, M4, H6, H6B, H7, P5, P7B, S2, S2B, S3, S4, S6, S7, N1, D1, X1, E2, E5};
void [Console, boardLogs, Code];
