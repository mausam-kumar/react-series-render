/** V01 scenes: chapter 4 (why children render) and chapter 5 (render must be pure). */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {
  ALL_ELS, AppWindow, Big, CheckIn, Code, ConceptTag, Console, Counter, Deeper, Next, Opener, Panel, Pill, Question, Snip, Station,
  TerminalLines, Tree, Txt, boardLogs, fnRange, lineOf, stepVal, useBeats, C, MONO,
} from './parts';
import {BuildSplit} from '../../edu/diagrams';

const B3 = 's03-logs/src/Board.tsx';
const SV = 's05a-same-value/src/demos/SameValue.tsx';
const CD = 's05b-children/src/demos/ChildrenDemo.tsx';
const G6A = 's06a-impure/src/demos/Guests.tsx';
const G6C = 's06c-fixed/src/demos/Guests.tsx';
const M6B = 's06b-strict-on/src/main.tsx';
const LINT = 'captures/g2-lint-s06a.txt';
const ALL_LIT = (t: number) => ({board: t, header: t + 6, list: t + 6, c0: t + 12, c1: t + 12, c2: t + 12});

/* ============================== CHAPTER 4 · WHY CHILDREN RENDER */
const H1: React.FC = () => {
  const {b, f} = useBeats();
  const click = b(3, 10);
  return <AbsoluteFill>
    <Opener num={4} title="Why children render with their parent" sub="TaskList's props never change. So why does it render?" until={b(0, 100)}>
      {f < b(3) && <Code file={B3} lines={fnRange(B3, 'Board')} at={b(0, 100)} x={120} y={150} w={1280} focus={[{lines: [lineOf(B3, '<TaskList tasks={TASKS}')], at: b(0, 130)}]} />}
      <Question at={b(1, 10)} out={b(3)} y={740} label="PREDICT" q="Click 👍 — does TaskList render?" />
      <Txt at={b(2)} out={b(3)} x={1440} y={300} w={420} size={44} color={C.dim} weight={700}>“No — props didn't change.”</Txt>
      {f >= b(3) && <AppWindow at={b(3)} x={120} y={150} w={1000} h={760} view={{kind: 'board', likes: f >= click ? 1 : 0}} click={[click]} />}
      {f >= b(3) && <Console at={b(3)} lines={boardLogs(click + 3).map((l) => ({...l, dim: !/TaskList|TaskCard/.test(l.t) || f < b(4)}))} />}
    </Opener>
  </AbsoluteFill>;
};
const H2: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Panel at={b(0)} x={120} y={120} w={1680} h={240} accent={C.react} pad={30}>
      <div style={{fontSize: 26, letterSpacing: 5, color: C.react, fontWeight: 700}}>THE RULE</div>
      <div style={{fontSize: 44, fontWeight: 750, marginTop: 10}}>A parent renders → every component in its output renders</div>
      <Txt at={b(1)} x={30} y={150} size={36} color={C.text} weight={700}>…without checking whether props changed.</Txt>
    </Panel>
    <Tree at={b(2)} x={120} y={460} scale={0.85} lit={{board: b(2), header: b(2, 20), list: b(2, 20), c0: b(3), c1: b(3, 6), c2: b(3, 12)}} />
  </AbsoluteFill>;
};
const H3: React.FC = () => {
  const {b} = useBeats();
  const ln = lineOf(B3, 'onLike={() => setLikes');
  return <AbsoluteFill>
    <Code file={B3} lines={fnRange(B3, 'Board')} at={b(0)} x={120} y={150} w={1280} focus={[{lines: [ln], at: b(0, 10)}]} />
    <Pill at={b(1)} x={1430} y={220} accent={C.green}>new function every time ✓</Pill>
    <Pill at={b(1, 30)} x={1430} y={320} accent={C.red}>…but not the reason ✗</Pill>
    <Txt at={b(2)} x={1430} y={440} w={400} size={36}>Header renders because Board rendered.</Txt>
    <Next at={b(2, 40)} x={1430} y={640} topic="memo" n={36} />
  </AbsoluteFill>;
};
const H4: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Question at={b(0)} y={120} label="IS THIS A PROBLEM?" q="Usually, no." accent={C.green} />
    <Counter at={b(1)} x={420} y={420} n="6" label="calls (cheap)" accent={C.amber} />
    <Counter at={b(1, 20)} x={1040} y={420} n="1" label="DOM change" accent={C.commit} />
    <Pill at={b(2)} x={420} y={840} accent={C.grey} size={30}>slow component or huge tree → measure, then fix</Pill>
    <Next at={b(2, 30)} x={1220} y={840} topic="performance · Part 5" n="35+" />
  </AbsoluteFill>;
};
const H4B: React.FC = () => {
  const {b, f} = useBeats();
  const moved = f >= b(2);
  return <AbsoluteFill>
    <Pill at={b(0)} x={120} y={70} accent={C.cyan} size={26}>PREVIEW</Pill>
    <Tree at={b(1)} x={120} y={260} scale={0.85} state={[{node: moved ? 'header' : 'board', at: b(1)}]}
      lit={moved ? {header: b(2, 20)} : ALL_LIT(b(1, 20))} />
    <Big at={b(3)} y={760} size={52}>Where state lives decides what renders.</Big>
  </AbsoluteFill>;
};
const H5: React.FC = () => {
  const {b, f} = useBeats();
  const fs = lineOf(SV, 'function SameValue'), fc = lineOf(SV, 'function Child');
  return <AbsoluteFill>
    <Deeper at={b(0)} />
    <Txt at={b(0, 10)} out={b(1)} x={120} y={300} w={1680} size={44} weight={700} color={C.text}>Two cases where React skips work: ① same value · ② children</Txt>
    <Big at={b(1)} y={130} size={52}>Case 1 · setting the value it already has</Big>
    <Question at={b(1, 10)} out={b(2)} y={400} label="CASE 1" q="Set state to the value it already has?" />
    {f >= b(2) && f < b(3) && <Code file="s05a-same-value/src/App.tsx" at={b(2)} x={120} y={230} w={1100} size={30} title="App.tsx" />}
    {/* SameValue + Child (lines 4–18) at 30 px; the closing brace of Child is left out to fit */}
    {f >= b(3) && f < b(5) && <Code file={SV} lines={[fs, fc + 2]} at={b(3)} x={120} y={200} w={1280} size={30}
      focus={[{lines: [lineOf(SV, 'useState(0)'), lineOf(SV, 'Set count to 1'), lineOf(SV, 'Set count to 0'), lineOf(SV, '<Child count')], at: b(3, 6)},
        {lines: [lineOf(SV, "'SameValue rendered'"), lineOf(SV, "'Child rendered'")], at: b(4)}]} />}
    <Pill at={b(4, 30)} out={b(5)} x={1430} y={560} accent={C.amber}>real change → 2 logs</Pill>
    {f >= b(5) && <>
      <ConceptTag at={b(5)} term="Object.is" y={260} />
      <Snip at={b(6)} x={120} y={360} w={1100} title="like ===" size={36} code={'Object.is(1, 1)  // true  → same\nObject.is(1, 0)  // false → different'} />
    </>}
  </AbsoluteFill>;
};
const H6: React.FC = () => {
  const {b, f} = useBeats();
  const c0 = b(0, 30), c1 = b(2, 15), c2 = b(3, 30), c3 = b(8, 30);
  const count = stepVal(f, [[0, 0], [c1, 1]]);
  const logs = [{t: 'SameValue rendered', at: c1 + 3}, {t: 'Child rendered', at: c1 + 5}, {t: 'SameValue rendered', at: c2 + 3}];
  const badge = {last: stepVal<number | null>(f, [[0, null], [c0, 0], [c1 + 4, 1], [c2, 0]]), total: f >= c1 + 4 ? 2 : 1};
  const narrow = f >= b(5) && f < b(8);
  return <AbsoluteFill>
    {!narrow && <AppWindow at={0} x={120} y={150} w={1000} h={620} view={{kind: 'same', count}} click={[c1, c0, c2, -9999, c3]} badge={badge} />}
    {!narrow && <Console at={0} y={150} h={620} lines={logs} clearAt={[c1 - 2, c2 - 2]} />}
    <Pill at={b(1)} out={b(2)} x={140} y={820} accent={C.green} size={30}>same value → not even called</Pill>
    <Question at={b(3)} out={b(4)} y={800} label="PREDICT" q="Set it to 1 again?" />
    <Pill at={b(4)} out={b(5)} x={140} y={820} accent={C.amber} size={30}>1 log · child skipped · 0 DOM changes</Pill>
    {narrow && <>
      <Panel at={b(5)} x={120} y={150} w={1680} accent={C.cyan} pad={30}>
        <div style={{fontSize: 24, color: C.cyan, letterSpacing: 4, fontWeight: 700}}>REACT.DEV · useState CAVEATS</div>
        <div style={{fontSize: 40, marginTop: 12, fontStyle: 'italic'}}>“…React may still need to call your component before skipping the children…”</div>
      </Panel>
      <Station at={b(6)} x={260} y={460} icon="🚪" label="Shortcut" sub="only when nothing is pending" accent={C.green} />
      <Station at={b(7)} x={1160} y={460} icon="📞" label="Call once" sub="same state → stop before children" accent={C.amber} />
    </>}
    <Pill at={b(8)} out={b(9)} x={1180} y={820} accent={C.dim} size={30}>third click → 0 logs</Pill>
    <Pill at={b(9)} x={1180} y={820} accent={C.rose} size={30}>👨‍🍳 → 🗑️ a dish thrown away</Pill>
  </AbsoluteFill>;
};
const H7: React.FC = () => {
  const {b, f} = useBeats();
  const click = b(3, 40);
  const likes = f >= click ? 1 : 0;
  const ln = lineOf(CD, '<TaskList tasks={TASKS} />');
  const code = f < b(4) || f >= b(5);
  return <AbsoluteFill>
    {f < b(2) && <Code file={CD} at={b(0)} x={120} y={150} w={1100} size={26} focus={[{lines: [ln - 1, ln, ln + 1], at: b(1)}]} />}
    {f >= b(2) && f < b(3) && <>
      <ConceptTag at={b(2)} term="children" y={160} />
      <Snip at={b(2, 8)} x={120} y={260} w={1100} title="children" size={36} code={'<Frame>\n  <TaskList tasks={TASKS} />   ← arrives as children\n</Frame>'} />
    </>}
    {f >= b(3) && f < b(5) && <>
      <AppWindow at={b(3)} x={120} y={150} w={1000} h={760} view={{kind: 'children', likes}} click={[click]} />
      <Console at={b(3)} lines={[{t: 'Frame rendered', at: click + 3}]} />
      <Question at={b(3, 6)} out={click} y={760} label="PREDICT" q="Does the list render too?" />
    </>}
    {f >= b(5) && code && <Code file={CD} at={b(5)} x={120} y={150} w={1100} size={26} focus={[{lines: [ln], at: b(5, 10)}]} />}
    <Pill at={b(6)} x={1280} y={260} accent={C.green} size={30}>same element object</Pill>
    <Pill at={b(7)} x={1280} y={360} accent={C.dim} size={30}>TaskList + cards skipped</Pill>
    <Txt at={b(8)} x={1280} y={480} w={540} size={32}>A state update renders what that component builds. Children were built higher up.</Txt>
    <Next at={b(9)} x={1280} y={760} topic="performance" n="Part 5" />
  </AbsoluteFill>;
};
const H8: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Question at={b(0)} out={b(4)} y={100} label="SHOULD YOU…" q="wrap everything in memo? Not yet." />
    <Panel at={b(1)} out={b(4)} x={120} y={460} w={820} accent={C.react}><div style={{fontSize: 44, fontWeight: 800, fontFamily: MONO}}>memo</div>
      <div style={{fontSize: 32, color: '#C9CFDC', marginTop: 10}}>skip if props same · has a cost · video 36</div></Panel>
    <Panel at={b(2)} out={b(4)} x={980} y={460} w={820} accent={C.react}><div style={{fontSize: 44, fontWeight: 800}}>React Compiler</div>
      <div style={{fontSize: 32, color: '#C9CFDC', marginTop: 10}}>adds that skipping automatically · video 37</div></Panel>
    <Pill at={b(3)} out={b(4)} x={120} y={730} accent={C.grey}>both off in this video</Pill>
    <CheckIn at={b(4)} y={200} lines={[{t: 'Children render with their parent.', at: b(4, 6)}, {t: <>Except: <span style={{color: C.green}}>same value</span> · <span style={{color: C.green}}>children content</span></>, at: b(4, 40)}]} />
    <Pill at={b(5)} x={260} y={720} accent={C.react} size={32}>→ calling them must be safe</Pill>
  </AbsoluteFill>;
};

/* ============================== CHAPTER 5 · RENDER MUST BE PURE */
const P1: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Pill at={b(1)} out={b(2)} x={120} y={700} accent={C.red} size={32}>⚠ mistake on purpose, coming up</Pill>
    <Opener num={5} title="Render must be pure" sub="If React calls your component twice, should anything be different?" until={b(2)}>
      <ConceptTag at={b(2)} term="Pure function" />
      <Txt at={b(2, 6)} x={120} y={150} w={1680} size={40} color={C.text}>Same inputs → same output. Every single time.</Txt>
      <Panel at={b(3)} x={120} y={260} w={800} accent={C.cyan}>
        <div style={{fontSize: 90, textAlign: 'center'}}>🧮</div>
        <div style={{fontFamily: MONO, fontSize: 52, textAlign: 'center'}}>2 + 2 = 4</div>
        <div style={{fontSize: 30, color: C.dim, textAlign: 'center'}}>today · tomorrow · the 100th time</div>
      </Panel>
      <Panel at={b(4)} x={1000} y={260} w={800} accent={C.red} pad={24}>
        <div style={{fontSize: 30, color: C.red, fontWeight: 800, letterSpacing: 3}}>SIDE EFFECTS</div>
        <div style={{fontFamily: MONO, fontSize: 32, marginTop: 14, lineHeight: 1.6}}>count = count + 1  // outside variable<br />document.title = …  // the page</div>
      </Panel>
      <Txt at={b(5)} x={120} y={620} w={1680} size={32} color="#C9CFDC">Where the calculator breaks: a component returns a description of UI, not a number. Same rule.</Txt>
      <Pill at={b(6)} x={120} y={760} accent={C.react} size={34}>React may call components more often than you think</Pill>
    </Opener>
  </AbsoluteFill>;
};
const P1B: React.FC = () => {
  const {b} = useBeats();
  const cards: [string, string][] = [['🗑️', 'thrown away'], ['✌️', 'called twice'], ['⏸️', 'paused & restarted']];
  return <AbsoluteFill>
    <Big at={b(0)} y={110} size={60}>Why does React care so much?</Big>
    {cards.map(([i, t], k) => <Station key={t} at={b(1, k * 14)} x={140 + k * 560} y={260} icon={i} label={t} accent={k === 0 ? C.red : C.amber} />)}
    <Txt at={b(2)} x={140} y={640} w={1640} size={38}>Impure: every extra call changes things again. Pure: extra calls are harmless.</Txt>
    <Pill at={b(3)} x={140} y={780} accent={C.green} size={34}>🤝 you keep render pure ↔ React calls whenever it needs</Pill>
  </AbsoluteFill>;
};
const P2: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Code file={G6A} lines={[4, 9]} at={b(0)} x={120} y={150} w={860} focus={[{lines: [lineOf(G6A, 'guestCount = guestCount + 1'), lineOf(G6A, 'Guest #{guestCount}')], at: b(0, 30)},
      {lines: [lineOf(G6A, 'let guestCount = 0')], at: b(1)}]} />
    <Pill at={b(1, 10)} out={b(3)} x={1020} y={200} accent={C.red} size={30}>outside the component → survives renders</Pill>
    {f >= b(2) && <AppWindow at={b(2)} x={1020} y={330} w={800} h={620} view={{kind: 'guests', likes: 0, guests: [1, 2, 3]}} />}
    <Pill at={b(3)} x={1020} y={200} accent={C.green} size={30}>looks fine… right?</Pill>
  </AbsoluteFill>;
};
const P3: React.FC = () => {
  const {b, f} = useBeats();
  const errL = lineOf(LINT, 'Cannot reassign');
  return <AbsoluteFill>
    {f < b(2) && <Code file={G6A} lines={[4, 9]} at={b(0)} x={120} y={150} w={1100} focus={[{lines: [lineOf(G6A, 'guestCount = guestCount + 1')], at: b(0, 10)}]} />}
    {/* squiggle under "guestCount = guestCount + 1": panel top + tab row (~58) + padding 18 + rows above × 45 + baseline; x = panel + gutter 67 + 2 chars */}
    {f < b(2) && <div style={{position: 'absolute', left: 120 + 67 + 36, top: 150 + 58 + 18 + (lineOf(G6A, 'guestCount = guestCount + 1') - 4) * 45 + 40, width: 27 * 18, height: 6,
      background: `repeating-linear-gradient(90deg, ${C.red} 0 8px, transparent 8px 12px)`, opacity: f >= b(0, 20) ? 1 : 0}} />}
    {f < b(2) && <ConceptTag at={b(1)} term="ESLint" x={1260} y={160} />}
    <Txt at={b(1, 6)} out={b(2)} x={1260} y={240} w={560} size={32}>ESLint + eslint-plugin-react-hooks: reads your code without running it, and flags likely bugs.</Txt>
    {f >= b(2) && <TerminalLines at={b(2)} y={150} lines={[
      {text: 'npm run lint', at: b(2, 4), kind: 'cmd'},
      {text: 'src/demos/Guests.tsx', at: b(2, 40), kind: 'dim'},
      {text: '  7:3  error  Error: Cannot reassign variables declared', at: b(2, 46), kind: 'err', hi: b(3)},
      {text: '               outside of the component/hook', at: b(2, 46), kind: 'err', hi: b(3)},
      {text: '  Reassigning this value during render is a form of', at: b(2, 52), kind: 'out', hi: b(3, 50)},
      {text: '  side effect…', at: b(2, 52), kind: 'out', hi: b(3, 50)},
      {text: '   7 |   guestCount = guestCount + 1', at: b(2, 58), kind: 'out'},
      {text: '     |   ^^^^^^^^^^ `guestCount` cannot be reassigned', at: b(2, 58), kind: 'warn'},
      {text: '  react-hooks/globals', at: b(2, 64), kind: 'warn', hi: b(4)},
      {text: '✖ 1 problem (1 error, 0 warnings)', at: b(2, 70), kind: 'err'},
    ]} />}
    <Txt at={b(4, 30)} x={120} y={760} w={1680} size={28} color={C.dim}>{errL ? '(real ESLint output, wrapped to fit)' : ''}</Txt>
  </AbsoluteFill>;
};
const P4: React.FC = () => {
  const {b, f} = useBeats();
  const c1 = b(2, 6), c2 = b(3, 40);
  const guests = stepVal(f, [[0, [1, 2, 3]], [c1, [4, 5, 6]], [c2, [7, 8, 9]]]);
  const likes = stepVal(f, [[0, 0], [c1, 1], [c2, 2]]);
  return <AbsoluteFill>
    <AppWindow at={b(0)} x={120} y={150} w={1000} h={760} view={{kind: 'guests', likes, guests}} click={[c1, c2]} />
    <Panel at={b(1)} out={b(2)} x={1240} y={170} w={560} accent={C.react}>
      <div style={{fontSize: 26, letterSpacing: 5, color: C.react, fontWeight: 700}}>PREDICT</div>
      <div style={{fontSize: 44, fontWeight: 700, marginTop: 12}}>After a click: #1 #2 #3 again?</div>
    </Panel>
    <Counter at={b(3)} x={1240} y={170} n={<span style={{color: C.red}}>#{guests[0]}</span>} label="Same inputs, different output" accent={C.red} w={560} />
    <Pill at={b(4)} x={1240} y={520} accent={C.red} size={30}>each render leaves something behind</Pill>
    <Pill at={b(5)} x={1240} y={620} accent={C.red} size={30}>real apps: wrong total · duplicate ID</Pill>
  </AbsoluteFill>;
};
const P5: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Code file={M6B} at={b(0)} x={120} y={150} w={1000} size={28} focus={[{lines: [lineOf(M6B, '<StrictMode>'), lineOf(M6B, '</StrictMode>')], at: b(0, 10)}]} />
    {f >= b(1) && <AppWindow at={b(1)} x={1160} y={150} w={660} h={620} view={{kind: 'guests', likes: 0, guests: [2, 4, 6]}} />}
    <Pill at={b(2)} x={1160} y={800} accent={C.amber} size={30}>each Guest called ×2 → +2 per guest</Pill>
    <Pill at={b(3)} x={120} y={800} accent={C.green} size={30}>bug on the first load, not the tenth click</Pill>
  </AbsoluteFill>;
};
const P6: React.FC = () => {
  const {b, f} = useBeats();
  const click = b(3, 40);
  const buildRows = [{dev: 'extra checks · warnings', prod: 'small · fast · what users get', at: b(1, 10)},
    {dev: 'Strict Mode double calls', prod: 'each component called once', at: b(1, 20)}];
  return <AbsoluteFill>
    <Question at={b(0)} out={b(1)} y={300} label="YOU MIGHT BE THINKING" q="“Strict Mode is dev-only, so production is safe?”" />
    {f >= b(1) && f < b(2) && <>
      <ConceptTag at={b(1)} term="Dev build vs production build" />
      <BuildSplit y={220} at={b(1)} rows={buildRows} />
    </>}
    {/* b4: the diagram returns and grows one row: the same bug in both builds */}
    {f >= b(4, 30) && <BuildSplit y={220} at={b(4, 30)} rows={[...buildRows, {dev: 'the bug: #2 #4 #6 on load', prod: 'the bug: #4 #5 #6 after a click', at: b(4, 45), same: true}]} />}
    {f >= b(2) && f < b(4, 30) && <>
      <TerminalLines at={b(2)} x={120} y={150} w={800} lines={[{text: 'npm run build', at: b(2, 4), kind: 'cmd'}, {text: '✓ built', at: b(2, 30), kind: 'ok'},
        {text: 'npm run preview', at: b(2, 36), kind: 'cmd'}, {text: 'production build ready', at: b(2, 60), kind: 'ok'}]} />
      <AppWindow at={b(2, 20)} x={980} y={150} w={840} h={620} url="localhost:4173 · production" view={{kind: 'guests', likes: f >= click ? 1 : 0, guests: f >= click ? [4, 5, 6] : [1, 2, 3]}} click={[click]} />
    </>}
    <Pill at={b(4)} x={120} y={820} accent={C.red} size={34}>the bug is real in production — Strict Mode only showed it sooner</Pill>
  </AbsoluteFill>;
};
const P7: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    {/* lines 4–18 at 30 px; lines 8 and 13 are ~1,330 px wide, so the panel is wide and the browser takes its place at b2 */}
    {f < b(2) && <Code file={G6C} lines={[4, 18]} at={b(0)} x={120} y={150} w={1440} size={30}
      focus={[{lines: [lineOf(G6C, 'function Guest')], at: b(0, 20)}, {lines: [lineOf(G6C, '.map((n)'), lineOf(G6C, '<Guest key={n}')], at: b(1)}]} />}
    {f >= b(2) && f < b(3) && <AppWindow at={b(2)} x={120} y={150} w={1000} h={700} click={[b(2, 30), b(2, 45), b(2, 60)]}
      view={{kind: 'guests', likes: stepVal(f, [[0, 0], [b(2, 30), 1], [b(2, 45), 2], [b(2, 60), 3]]), guests: [1, 2, 3]}} />}
    <Pill at={b(2, 20)} out={b(3)} x={1180} y={300} accent={C.green} size={30}>same props → same output: #1 #2 #3</Pill>
    <Pill at={b(2, 70)} out={b(3)} x={1180} y={400} accent={C.green} size={30}>✓ lint clean</Pill>
    <CheckIn at={b(3)} y={240} lines={[{t: 'Render must be pure.', at: b(3, 6)}, {t: 'Strict Mode exposes impure renders early.', at: b(3, 30)}, {t: 'Fix: calculate from props and state.', at: b(3, 60)}]} />
  </AbsoluteFill>;
};
const P7B: React.FC = () => {
  const {b} = useBeats();
  const bad: [string, string][] = [['outsideList.push(task)', 'an array from outside'], ['task.title = title.trim()', "the parent's prop object"], ["document.title = 'Tasklane'", 'the browser, mid-render']];
  return <AbsoluteFill>
    <Deeper at={b(0)} />
    <Big at={b(1)} y={110} size={54}>Three more ways to break purity</Big>
    {bad.map(([code, why], i) => <Panel key={code} at={b(2 + i)} x={120} y={240 + i * 150} w={1680} pad={24} accent={C.rose}>
      <span style={{fontFamily: MONO, fontSize: 34}}>❌ {code}</span><span style={{fontSize: 30, color: C.dim, marginLeft: 30}}>— {why}</span>
    </Panel>)}
    <Pill at={b(5)} x={120} y={720} accent={C.green} size={30}>fix: calculate from props & state · side effects → handlers</Pill>
    <Pill at={b(6)} x={1100} y={720} accent={C.green} size={30}>…or effects (next chapter)</Pill>
    <Snip at={b(7)} x={120} y={820} w={1680} title="✅ fine: local" size={28} code={'const list = []; list.push(task)   // created inside the component'} accent={C.green} />
  </AbsoluteFill>;
};
const P8: React.FC = () => {
  const {b, f} = useBeats();
  const t = b(2, 10);
  return <AbsoluteFill>
    <Snip at={b(0)} x={120} y={110} w={1000} title="Board.tsx" size={30} code={"console.log('Header rendered')   // side effect?"} />
    <Pill at={b(1)} x={1180} y={130} accent={C.green} size={30}>yes — a harmless debugging one</Pill>
    {f >= b(2) && <Console at={b(2)} x={120} y={290} w={1000} h={690} lines={boardLogs(t, true)} />}
    <Pill at={b(3)} x={1180} y={560} accent={C.amber} size={34}>why doubled? → next chapter</Pill>
  </AbsoluteFill>;
};

export const SCENES_B: Record<string, React.FC> = {H1, H2, H3, H4, H4B, H5, H6, H7, H8, P1, P1B, P2, P3, P4, P5, P6, P7, P7B, P8};
export const _unused = {ALL_ELS};
