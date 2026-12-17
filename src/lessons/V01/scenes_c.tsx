/** V01 scenes: chapter 6 (Strict Mode + flash hook) → chapter 10 (your turn, recap, interview). */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {
  ALL_ELS, AppWindow, Arrow, Big, CheckIn, Code, ConceptTag, Console, Counter, Deeper, Next, Opener, Panel, Pause, Pill, Question, Snip,
  Station, Tree, Txt, boardLogs, fnRange, lineOf, stepVal, useBeats, C, MONO, Icon,
} from './parts';
import {BuildSplit} from '../../edu/diagrams';

const B7 = 's07a-flash/src/Board.tsx';
const FL = 's07a-flash/src/useRenderFlash.ts';
const SV7 = 's07b-same-flash/src/demos/SameValue.tsx';

/* ============================== CHAPTER 6 · STRICT MODE */
const S1: React.FC = () => {
  const {b, f} = useBeats();
  const click = b(1, 30);
  return <AbsoluteFill>
    <Opener num={6} title="Strict Mode: why it renders twice" sub="…and the last piece of our render logger" until={b(1)}>
      {f < b(4) && <>
        {/* b3: preview of the flash on one card, pulsing so it can be seen at any moment of the beat */}
        <AppWindow at={b(1)} x={120} y={150} w={1000} h={604} view={{kind: 'board', likes: f >= click ? 1 : 0}} click={[click]}
          flashes={[0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({at: b(3, 10 + k * 24), els: ['li0']}))} />
        <Console at={b(1)} h={604} lines={boardLogs(click + 3, true)} />
      </>}
      <Question at={b(2)} out={b(3)} y={766} label="LOGS CAN'T TELL US" q="12 calls — how many reached the page?" />
      <Pill at={b(3)} out={b(4)} x={310} y={800} accent={C.commit} size={34}>✨ need: a flash that fires on commit</Pill>
      <Panel at={b(4)} x={310} y={400} w={1300} accent={C.react} pad={34}>
        <div style={{fontSize: 26, letterSpacing: 4, color: C.react, fontWeight: 700}}>OUR OWN RULE</div>
        <div style={{fontSize: 44, fontWeight: 750, marginTop: 10}}>No touching the page during render. So how do we flash?</div>
      </Panel>
    </Opener>
  </AbsoluteFill>;
};
const S2: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Pill at={b(0)} x={120} y={70} accent={C.cyan} size={26}>1 · get the real element</Pill>
    {f < b(4) && <>
      <ConceptTag at={b(1)} term="useRef + ref" y={150} />
      <Snip at={b(1, 6)} x={120} y={240} w={1000} title="a box React fills" size={34} code={'const ref = useRef(null)\n<li ref={ref}>…</li>\n// after commit: ref.current = the <li>'} />
      <Station at={b(1, 20)} x={1260} y={220} icon="📦" label="ref.current" sub="the real <li>" accent={C.cyan} />
      <Pill at={b(2)} x={120} y={560} accent={C.green} size={30}>changing it never causes a render</Pill>
      <Next at={b(2, 30)} x={120} y={660} topic="refs" n={7} />
      <Txt at={b(3)} x={120} y={780} w={1680} size={32} color={C.amber}>Breaks down: you don't fill the box — React fills it during the commit, and empties it on removal.</Txt>
    </>}
    {f >= b(4) && <>
      <Pill at={b(4)} x={520} y={70} accent={C.green} size={26}>2 · run code after the commit</Pill>
      {[['Render', C.amber], ['Commit', C.green], ['Effect', C.violet]].map(([l, c], i) => <React.Fragment key={l}>
        <Panel at={b(4, i * 8)} x={200 + i * 560} y={360} w={420} accent={c} pad={30}><div style={{fontSize: 48, fontWeight: 800, textAlign: 'center'}}>{l}</div></Panel>
        {i < 2 && <Arrow at={b(4, i * 8 + 4)} x={640 + i * 560} y={420} w={100} />}
      </React.Fragment>)}
      <Txt at={b(4, 30)} x={1320} y={540} w={480} size={30}>useEffect: allowed to touch the page</Txt>
      <Next at={b(4, 40)} x={200} y={640} topic="effects" n={5} />
    </>}
  </AbsoluteFill>;
};
const S3: React.FC = () => {
  const {b, f} = useBeats();
  const code = f >= b(2);
  return <AbsoluteFill>
    {!code && <>
      <ConceptTag at={b(0)} term="Custom hook" />
      <Snip at={b(1)} x={120} y={180} w={1100} title="a function that starts with use" size={34} code={'function useSomething() {\n  const r = useRef(null)\n  useEffect(() => { … })\n  return r\n}'} />
      <Next at={b(1, 30)} x={1280} y={220} topic="custom hooks" n={8} />
    </>}
    {code && <Code file={FL} at={b(2)} x={120} y={150} w={1260} size={28} reveal={[b(2), b(2), b(2), b(2), b(2), b(2), b(2, 10), b(4), b(5), b(5, 4), b(5, 8), b(5, 12), b(5, 12), b(6), b(6)]}
      focus={[{lines: [lineOf(FL, 'useRef<T>(null)')], at: b(2, 20)}, {lines: [lineOf(FL, 'export function useRenderFlash')], at: b(3)},
        {lines: [lineOf(FL, 'useEffect(() => {')], at: b(4)}, {lines: [lineOf(FL, '.animate(')], at: b(5)}, {lines: [lineOf(FL, 'return ref')], at: b(6)}, {lines: [], at: b(7)}]} />}
    <Next at={b(3, 30)} x={1420} y={200} topic="generics" n={14} />
    <Pill at={b(5, 30)} x={1420} y={320} accent={C.amber} size={26}>element.animate: built-in animation</Pill>
    {f >= b(7) && <>
      <Pill at={b(7)} x={1420} y={460} accent={C.cyan} size={28}>📦 ref box</Pill>
      <Pill at={b(7, 10)} x={1420} y={550} accent={C.violet} size={28}>⏱ effect after commit</Pill>
      <Pill at={b(7, 20)} x={1420} y={640} accent={C.green} size={28}>🎁 one hook wraps both</Pill>
    </>}
  </AbsoluteFill>;
};
const S4: React.FC = () => {
  const {b} = useBeats();
  const [a] = fnRange(B7, 'Board');
  return <AbsoluteFill>
    <Code file={B7} lines={[a, fnRange(B7, 'TaskCard')[1]]} at={b(0)} x={120} y={130} w={1300} size={20}
      focus={[{lines: [lineOf(B7, "useRenderFlash<HTMLElement>()"), lineOf(B7, '<main ref={ref}>')], at: b(0, 10)},
        {lines: [lineOf(B7, '<header ref={ref}>'), lineOf(B7, '<ul ref={ref}>'), lineOf(B7, '<li ref={ref}>')], at: b(1)},
        {lines: [lineOf(B7, 'useRenderFlash<HTMLLIElement>()')], at: b(2)}]} />
    <Pill at={b(1, 10)} x={1460} y={300} accent={C.amber} size={28} mono>main · header · ul · li</Pill>
    <Pill at={b(2, 10)} x={1460} y={420} accent={C.cyan} size={28}>list item element type</Pill>
  </AbsoluteFill>;
};
const S5: React.FC = () => {
  const {b, f} = useBeats();
  const click = b(1, 6);
  return <AbsoluteFill>
    {f < b(2) && <Question at={b(0)} y={92} label="PREDICT · STRICT MODE ON" q="Logs? Flashes? DOM changes?" />}
    {f < b(2) && <AppWindow at={b(0, 10)} x={120} y={296} w={1000} h={684} view={{kind: 'board', likes: f >= click ? 1 : 0}} click={[click]} flashes={[{at: click + 4, els: ALL_ELS}]}
      badge={{last: f >= click + 4 ? 1 : null, total: f >= click + 4 ? 2 : 1}} />}
    {f < b(2) && <Console at={b(0, 10)} y={296} h={684} lines={boardLogs(click + 3, true)} />}
    {f >= b(2) && f < b(3) && <>
      <Counter at={b(2)} x={150} y={300} n="12" label="logs" accent={C.amber} />
      <Counter at={b(2, 12)} x={730} y={300} n="6" label="flashes" accent={C.commit} />
      <Counter at={b(2, 24)} x={1310} y={300} n="1" label="DOM change" accent={C.commit} />
      <Txt at={b(2, 30)} x={150} y={620} w={1600} size={30} color={C.dim}>measured · dev · Strict Mode on · React 19.3.1</Txt>
    </>}
    {f >= b(3) && <>
      {[['called ×2', C.amber], ['keep one', C.cyan], ['commit ×1', C.commit]].map(([t, c], i) => <React.Fragment key={t}>
        <Panel at={b(3, i * 10)} x={200 + i * 560} y={260} w={420} accent={c} pad={30}><div style={{fontSize: 44, fontWeight: 800, textAlign: 'center'}}>{t}</div></Panel>
        {i < 2 && <Arrow at={b(3, i * 10 + 5)} x={640 + i * 560} y={320} w={100} />}
      </React.Fragment>)}
      <Pill at={b(4)} x={360} y={560} accent={C.amber} size={40}>📝 log = called</Pill>
      <Pill at={b(4, 20)} x={1000} y={560} accent={C.commit} size={40}>✨ flash = committed</Pill>
    </>}
  </AbsoluteFill>;
};
const S6: React.FC = () => {
  const {b, f} = useBeats();
  const r = b(1, 20);
  return <AbsoluteFill>
    <Deeper at={b(0)} />
    {f < b(3) && <AppWindow at={b(1)} x={460} y={150} w={1000} h={700} view={{kind: 'board', likes: 0}} flashes={[{at: r, els: ALL_ELS}, {at: r + 8, els: ALL_ELS}]} />}
    <Pill at={b(2)} out={b(3)} x={460} y={900} accent={C.react} size={34}>12 flashes on mount — why?</Pill>
    {f >= b(3) && <>
      {[['setup', C.green], ['cleanup', C.rose], ['setup again', C.green]].map(([t, c], i) => <React.Fragment key={t}>
        <Panel at={b(3, i * 10)} x={200 + i * 560} y={300} w={420} accent={c} pad={30}><div style={{fontSize: 44, fontWeight: 800, textAlign: 'center'}}>{t}</div></Panel>
        {i < 2 && <Arrow at={b(3, i * 10 + 5)} x={640 + i * 560} y={360} w={100} />}
      </React.Fragment>)}
      <Txt at={b(3, 30)} x={200} y={520} w={1520} size={32}>On mount only, in development: an extra test of every effect.</Txt>
      <Pill at={b(4)} x={200} y={640} accent={C.violet} size={30}>your effect runs twice in dev? same reason</Pill>
      <Next at={b(4, 30)} x={1060} y={640} topic="effects" n={5} />
    </>}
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
      <Pill at={b(2, 20)} x={140} y={820} accent={C.amber} size={30}>2 logs · 0 flashes · 0 DOM changes</Pill>
    </>}
    {f >= b(3) && <>
      <Question at={b(3)} y={110} label="IS OUR HOOK BROKEN?" q="No." accent={C.green} />
      {[['called ×2', C.amber], ['same value', C.cyan], ['thrown away', C.rose]].map(([t, c], i) => <React.Fragment key={t}>
        <Panel at={b(3, 20 + i * 10)} x={200 + i * 560} y={420} w={420} accent={c} pad={30}><div style={{fontSize: 44, fontWeight: 800, textAlign: 'center'}}>{t}</div></Panel>
        {i < 2 && <Arrow at={b(3, 25 + i * 10)} x={640 + i * 560} y={480} w={100} />}
      </React.Fragment>)}
      <Pill at={b(4)} x={200} y={680} accent={C.rose} size={34}>nothing committed → nothing flashed · 👨‍🍳 → 🗑️ caught on camera</Pill>
    </>}
  </AbsoluteFill>;
};
const S7B: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Question at={b(0)} out={b(1)} y={300} label="WHY TWICE?" q="A strange way to find bugs?" />
    <Station at={b(1)} x={130} y={200} icon="🤲" label="Push it twice" accent={C.amber} />
    <Station at={b(2)} x={730} y={200} icon="🪑" label="Solid" sub="pure: same result both times" accent={C.green} />
    <Station at={b(3)} x={1330} y={200} icon="🫨" label="Wobbly" sub="impure: #1 → #2" accent={C.rose} />
    <Txt at={b(4)} x={130} y={640} w={1660} size={32} color="#C9CFDC">Breaks down: a carpenter checks now and then — Strict Mode checks every render, in development.</Txt>
    <Pill at={b(5)} x={130} y={780} accent={C.green} size={34}>make the rare bug happen early, where you can see it</Pill>
  </AbsoluteFill>;
};
const S8: React.FC = () => {
  const {b, f} = useBeats();
  const click = b(0, 30);
  return <AbsoluteFill>
    {f < b(1) && <>
      <AppWindow at={b(0)} x={120} y={150} w={1000} h={620} url="localhost:4173 · production" view={{kind: 'board', likes: f >= click ? 1 : 0}} click={[click]} flashes={[{at: click + 4, els: ALL_ELS}]} />
      <Console at={b(0)} h={620} lines={boardLogs(click + 3)} title="Console · production" />
      {/* [DG9 DEV-VS-PROD], reused from P6 */}
      <BuildSplit x={120} y={800} w={1680} at={b(0, 10)} rows={[{dev: '12 logs · 6 flashes (Strict Mode ×2)', prod: '6 logs · 6 flashes', at: click + 20}]} />
    </>}
    {f >= b(1) && <>
      <Question at={b(1)} y={110} label="WHICH CALL DOES REACT KEEP?" q="Don't rely on it." />
      <Pill at={b(2)} x={560} y={420} accent={C.green} size={36}>call 1 = call 2 → that's the point</Pill>
      <Panel at={b(3)} x={260} y={560} w={1400} accent={C.red} pad={28}><div style={{fontSize: 38, fontWeight: 700}}>⚠️ Don't turn Strict Mode off to hide double logs.</div></Panel>
      <Txt at={b(4)} x={260} y={760} w={1400} size={30}>Also in dev: ref callbacks (a function given to ref) get an extra run.</Txt>
      <Next at={b(4, 30)} x={260} y={860} topic="ref callbacks" n={7} />
    </>}
  </AbsoluteFill>;
};
export const DevSetting: React.FC<{at: number; label: string; on: number; y: number; x?: number}> = ({at, label, on, y, x = 140}) => {
  const f = useCurrentFrame();
  const checked = f >= on;
  return <Txt at={at} x={x} y={y} w={1600} size={30} color={C.text}>
    <span style={{display: 'inline-block', width: 30, height: 30, borderRadius: 6, marginRight: 18, verticalAlign: 'middle', border: `2px solid ${C.react}`,
      background: checked ? C.react : 'transparent', color: '#000', fontSize: 24, textAlign: 'center', lineHeight: '28px'}}>{checked ? '✓' : ''}</span>{label}
  </Txt>;
};
const S9: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    {f < b(3) && <>
      <Console at={b(0)} x={120} y={150} w={900} h={520} lines={boardLogs(b(0, 6), true).slice(0, 6)} />
      <Pill at={b(1)} x={1050} y={200} accent={C.react} size={30}>dimmed by React DevTools, not React</Pill>
      <Panel at={b(2)} x={1050} y={320} w={770} accent={C.react} pad={24}>
        <div style={{fontSize: 26, color: C.dim, letterSpacing: 3, fontWeight: 700}}>REACT DEVTOOLS · SETTINGS · DEBUGGING</div>
        <div style={{fontSize: 30, marginTop: 14, lineHeight: 1.4}}>☐ Hide logs during additional invocations in Strict Mode</div>
        <div style={{fontSize: 30, marginTop: 12, lineHeight: 1.4}}>☐ Disable log dimming during additional invocations in Strict Mode</div>
      </Panel>
    </>}
    {f >= b(3) && <CheckIn at={b(3)} y={260} lines={[{t: '📝 Logs count calls.', at: b(3, 4)}, {t: '✨ Flashes count commits.', at: b(3, 20)}, {t: 'Strict Mode doubles only the calls.', at: b(3, 40)}]} />}
  </AbsoluteFill>;
};

/* ============================== CHAPTER 7 · REACT 19 */
const N1: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Opener num={7} title="What React 19 changes here" sub="Four differences, each tied to something we saw" until={b(1)}>
      {f < b(3) && <>
        <Pill at={b(1)} x={120} y={150} accent={C.react} size={28}>1 · the element marker</Pill>
        <Console at={b(1, 10)} x={120} y={260} w={1680} h={260} count={false} lines={[{t: '$$typeof: Symbol(react.transitional.element)', at: b(1, 16)}]} />
        <Pill at={b(2)} x={120} y={580} accent={C.green} size={30}>you'll see it · never write it</Pill>
      </>}
      {f >= b(3) && <>
        <Pill at={b(3)} x={120} y={150} accent={C.react} size={28}>2 · useMemo / useCallback in Strict Mode</Pill>
        <Snip at={b(3, 10)} x={120} y={250} w={1100} title="remembered between renders" size={30} code={'const visible = useMemo(\n  () => tasks.filter((t) => !t.done),\n  [tasks],\n)'} />
        <Pill at={b(4)} x={1260} y={280} accent={C.green} size={28}>2nd call reuses the 1st result</Pill>
        <Pill at={b(5)} x={1260} y={390} accent={C.amber} size={28}>on mount: calculation still runs ×2</Pill>
        <Txt at={b(5, 30)} x={1260} y={490} w={560} size={28} color={C.dim}>measured · keep it pure</Txt>
      </>}
    </Opener>
  </AbsoluteFill>;
};
const N2: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    {f < b(3) && <>
      <Pill at={b(0)} x={120} y={150} accent={C.react} size={28}>3 · eslint-plugin-react-hooks v7</Pill>
      <Snip at={b(0, 10)} x={120} y={260} w={1680} title="the rule that caught our guest · Guests.tsx" size={30} accent={C.red}
        code={'guestCount = guestCount + 1   // ✗ line 7: outside the component\nreact-hooks/globals   Cannot reassign variables declared outside of the component/hook'} />
      <Pill at={b(1)} x={120} y={500} accent={C.react} size={28}>powered by the React Compiler · on in recommended</Pill>
      <Pill at={b(2)} x={120} y={600} accent={C.green} size={28}>useful even without the compiler · our guest list is the proof</Pill>
    </>}
    {f >= b(3) && <>
      <Pill at={b(3)} x={120} y={150} accent={C.react} size={28}>4 · React Compiler 1.0 — stable</Pill>
      <Big at={b(3, 10)} y={260} size={56}>Remembers parts of your components, so unchanged work is skipped.</Big>
      <Pill at={b(4)} x={120} y={560} accent={C.grey} size={32}>off until video 37 — first see React on its own</Pill>
    </>}
  </AbsoluteFill>;
};

/* ============================== CHAPTER 8 · DEVTOOLS */
export const DevWin: React.FC<{at: number; tab: 'Components' | 'Profiler' | 'Settings'; children: React.ReactNode; x?: number; y?: number; w?: number; h?: number}> = ({at, tab, children, x = 120, y = 150, w = 1680, h = 760}) => (
  <Panel at={at} x={x} y={y} w={w} h={h} accent={C.react} pad={0}>
    <div style={{display: 'flex', gap: 6, padding: '12px 18px', borderBottom: '1px solid rgba(255,255,255,0.1)', fontSize: 26}}>
      {['⚛️ Components', '⚛️ Profiler', '⚙️ Settings'].map((t) => <span key={t} style={{padding: '6px 16px', borderRadius: 8,
        background: t.includes(tab) ? `${C.react}33` : 'transparent', color: t.includes(tab) ? C.text : C.dim}}>{t}</span>)}
    </div>
    <div style={{position: 'relative', padding: 28}}>{children}</div>
  </Panel>
);
const D1: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    <Opener num={8} title="Seeing renders yourself" sub="A tool that does what our flash hook did" until={b(1)}>
      <ConceptTag at={b(1)} term="React DevTools" y={60} />
      {f < b(4) && <DevWin at={b(1, 10)} tab={f >= b(3) ? 'Profiler' : f >= b(2) ? 'Settings' : 'Components'}>
        <div style={{fontSize: 28, color: C.dim}}>A browser extension from the React team · adds Components and Profiler tabs</div>
        {f >= b(2) && <div style={{position: 'relative', height: 200}}><DevSetting at={b(2)} on={b(2, 30)} y={40} x={0} label="Highlight updates when components render." /></div>}
        {f >= b(3) && <div style={{position: 'relative', height: 120}}><DevSetting at={b(3)} on={b(3, 30)} y={0} x={0} label="Record why each component rendered while profiling." /></div>}
      </DevWin>}
      {f >= b(4) && <DevWin at={b(4)} tab="Profiler">
        <div style={{display: 'flex', gap: 40}}>
          <div style={{fontFamily: MONO, fontSize: 30, lineHeight: 1.8, width: 600}}>{['Board', '  Header ◀', '  TaskList', '    TaskCard ×3'].map((t) =>
            <div key={t} style={{whiteSpace: 'pre', color: t.includes('◀') ? C.react : C.text}}>{t}</div>)}</div>
          <div style={{flex: 1, padding: 24, borderRadius: 14, background: 'rgba(255,255,255,0.05)'}}>
            <div style={{fontSize: 26, color: C.dim, fontWeight: 700}}>Why did this render?</div>
            <Txt at={b(5)} x={24} y={70} size={34} color={C.text}>• The parent component rendered.</Txt>
            <Txt at={b(6)} x={24} y={140} size={30} color={C.dim}>other reasons: • Props changed · • Hooks changed</Txt>
          </div>
        </div>
      </DevWin>}
      <Next at={b(5, 30)} x={120} y={950} topic="profiling" n={35} />
    </Opener>
  </AbsoluteFill>;
};
const D2: React.FC = () => {
  const {b, f} = useBeats();
  const likes = stepVal(f, [[0, 1], [b(2, 40), 5]]);
  return <AbsoluteFill>
    <DevWin at={b(0)} tab="Components" w={1000}>
      <div style={{fontFamily: MONO, fontSize: 30, lineHeight: 1.8}}>{['Board', '  Header', '  TaskList', '    TaskCard ×3'].map((t, i) =>
        <div key={t} style={{whiteSpace: 'pre', color: (i === 0 && f >= b(1) && f < b(1, 50)) || (i === 1 && f >= b(1, 50) && f < b(2)) ? C.react : C.text}}>{t}</div>)}</div>
      <div style={{marginTop: 30, padding: 22, borderRadius: 12, background: 'rgba(255,255,255,0.05)', fontFamily: MONO, fontSize: 28}}>
        {f >= b(1, 50) && f < b(2) ? <>props<br />&nbsp;&nbsp;likes: 1<br />&nbsp;&nbsp;onLike: ƒ</> : <>hooks<br />&nbsp;&nbsp;State: <span style={{color: f >= b(2, 40) ? C.react : C.text}}>{likes}</span></>}
      </div>
    </DevWin>
    <AppWindow at={b(0, 10)} x={1180} y={150} w={640} h={624} view={{kind: 'board', likes}} />
    <Pill at={b(2)} x={1180} y={800} accent={C.commit} size={28}>edit state → page updates</Pill>
  </AbsoluteFill>;
};

/* ============================== CHAPTER 9 · MISTAKES */
const X1: React.FC = () => {
  const {b} = useBeats();
  const rows: [number, number | null, string, string][] = [
    [1, 2, '❌ “A re-render rebuilt the page.”', '✅ 6 renders → 1 change · check the page, not the render count'],
    [3, null, '❌ Side effects during render', '✅ keep render pure · side effects in handlers or effects'],
    [4, null, '❌ Strict Mode off to hide double logs', '✅ it\'s the warning light — fix the engine'],
    [5, 6, '❌ memo everywhere, before measuring', '✅ memo compares props on every render · measure first'],
  ];
  return <AbsoluteFill>
    <Opener num={9} title="Common mistakes" sub="Four of them, now that you know how this works" until={b(1)}>
      {rows.map(([i, j, bad, good], k) => <Panel key={bad} at={b(i)} x={120} y={130 + k * 205} w={1680} pad={22} accent={C.rose}>
        <div style={{fontSize: 34, fontWeight: 750}}>{bad}</div>
        <Txt at={j !== null ? b(j) : b(i, 30)} x={22} y={70} w={1600} size={30} color={C.green}>{good}</Txt>
      </Panel>)}
    </Opener>
  </AbsoluteFill>;
};

/* ============================== CHAPTER 10 · YOUR TURN, RECAP, INTERVIEW */
const E1: React.FC = () => {
  const {b} = useBeats();
  // [DG2 RENDER-TREE] grows with the beats: App (with its state) at b1, the rest of the tree at b2.
  const nodes = [
    {id: 'app', label: 'App', x: 840, y: 0, at: b(1)},
    {id: 'side', label: 'Sidebar', x: 440, y: 170, parent: 'app', at: b(2)}, {id: 'content', label: 'Content', x: 1240, y: 170, parent: 'app', at: b(2, 8)},
    {id: 'nav', label: 'NavItem ×4', x: 440, y: 340, parent: 'side', at: b(2, 16)}, {id: 'article', label: 'Article', x: 1240, y: 340, parent: 'content', at: b(2, 24)},
  ];
  return <AbsoluteFill>
    <Opener num={10} title="Your turn" sub="Predict, then run it" until={b(1)}>
      <Tree at={b(1)} x={0} y={260} nodes={nodes} state={[{node: 'app', at: b(1, 10)}]} />
      <Txt at={b(1, 20)} x={1110} y={286} size={28} color={C.dim}>state + a button that changes it</Txt>
      <Pill at={b(2, 30)} x={1400} y={150} accent={C.grey} size={26}>Sidebar gets none of the state</Pill>
      <Question at={b(3)} y={700} label="PAUSE AND PREDICT" q="Renders: Strict Mode off? on? DOM changes?" />
      <Pill at={b(4)} x={120} y={150} accent={C.react} size={28}>bonus: Content as children → predict again · link below</Pill>
    </Opener>
  </AbsoluteFill>;
};
const E2: React.FC = () => {
  const {b, f} = useBeats();
  const items = ['trigger → render → commit', 'render = React calls your function · commit = only what differs',
    'children render with the parent · except: same value, children content', 'render must be pure · Strict Mode ×2 in dev · production ×1'];
  return <AbsoluteFill>
    {f < b(5) && <>
      <Big at={b(0)} y={100} size={64}>Recap</Big>
      {items.map((t, i) => <Panel key={t} at={b(i + 1)} x={120} y={230 + i * 170} w={1680} pad={24} accent={C.react}>
        <span style={{fontSize: 36, color: C.react, fontWeight: 800, marginRight: 20}}>{i + 1}</span><span style={{fontSize: 36, fontWeight: 650}}>{t}</span></Panel>)}
    </>}
    {f >= b(5) && <>
      <AppWindow at={b(5)} x={120} y={150} w={1000} h={760} view={{kind: 'board', likes: 1}} flashes={[{at: b(5, 10), els: ALL_ELS}]} badge={{last: 1, total: 2}} badgeHi={b(5, 30)} />
      <Station at={b(5, 20)} x={1260} y={170} icon="👨‍🍳" label="6 calls" sub="in the kitchen" accent={C.amber} />
      <Station at={b(5, 40)} x={1260} y={560} icon="🍽️" label="1 dish" sub="on the table" accent={C.green} />
    </>}
  </AbsoluteFill>;
};
export const Interview: React.FC<{n: string; q: string; qAt: number; pauseAt: number; ansAt: number; answer: {t: string; at: number}[]}> = ({n, q, qAt, pauseAt, ansAt, answer}) => {
  const f = useCurrentFrame();
  return <>
    <Pill at={qAt} x={120} y={70} accent={C.cyan} size={26}>INTERVIEW CORNER · {n}</Pill>
    <Big at={qAt} y={150} size={58}>{q}</Big>
    {f >= pauseAt && f < ansAt && <Pause at={pauseAt} />}
    {f >= ansAt && <Panel at={ansAt} x={120} y={380} w={1680} h={400} accent={C.green} pad={34}>
      <div style={{fontSize: 26, letterSpacing: 4, color: C.green, fontWeight: 700}}>MY ANSWER</div>
      {answer.map((a, i) => <Txt key={i} at={a.at} x={34} y={70 + i * 110} w={1600} size={36} color={C.text}>{a.t}</Txt>)}
    </Panel>}
  </>;
};
const E3: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    {f < b(1) && <>
      <Big at={b(0)} y={380} size={72} center>Interview corner 🎤</Big>
      <Txt at={b(0, 30)} x={0} y={500} w={1920} size={40} color="#C9CFDC"><div style={{textAlign: 'center'}}>3 questions · pause · answer out loud · compare</div></Txt>
    </>}
    {f >= b(1) && <Interview n="1 / 3" q="What happens when you call setState?" qAt={b(1)} pauseAt={b(2)} ansAt={b(3)} answer={[
      {t: 'Queues an update; after the handler, React renders that component again.', at: b(3)},
      {t: 'Same value → stops early: may call once, skips children, commits nothing.', at: b(4)},
      {t: 'Otherwise: compare elements, commit only what differs, browser paints.', at: b(5)}]} />}
  </AbsoluteFill>;
};
const E4: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Interview n="2 / 3" q="Is the virtual DOM faster than the real DOM?" qAt={b(0)} pauseAt={b(1)} ansAt={b(2)} answer={[
      {t: 'No. Targeted hand-written DOM code is faster.', at: b(2)},
      {t: 'React works out what changed with a quick rule-of-thumb diff.', at: b(2, 50)},
      {t: 'You get a simple way to describe UI, with fast-enough updates.', at: b(3)}]} />
  </AbsoluteFill>;
};
const E5: React.FC = () => {
  const {b, f} = useBeats();
  return <AbsoluteFill>
    {f < b(4) && <Interview n="3 / 3" q="Why does my component render twice?" qAt={b(0)} pauseAt={b(1)} ansAt={b(2)} answer={[
      {t: 'Strict Mode, in development, to catch impure renders.', at: b(2)},
      {t: 'On mount, effects also run setup → cleanup → setup.', at: b(2, 60)},
      {t: 'A production build renders once.', at: b(3)}]} />}
    {f >= b(4) && <Interview n="BONUS" q="Why did a child render when its props didn't change?" qAt={b(4)} pauseAt={b(5)} ansAt={b(6)} answer={[
      {t: 'Its parent rendered and created a new element for it.', at: b(6)},
      {t: 'Without memo, React doesn\'t compare props.', at: b(6, 50)},
      {t: 'Exception: content passed in as children.', at: b(6, 90)}]} />}
  </AbsoluteFill>;
};
const E6: React.FC = () => {
  const {b} = useBeats();
  return <AbsoluteFill>
    <Txt at={b(0)} x={0} y={300} w={1920} size={30} color={C.react} weight={700}><div style={{textAlign: 'center', letterSpacing: 6}}>NEXT · VIDEO 2</div></Txt>
    <Big at={b(0, 6)} y={360} size={92} center>Why is my state not updating?</Big>
    <Txt at={b(0, 30)} x={0} y={540} w={1920} size={38}><div style={{textAlign: 'center'}}>click ×3 → +1 … why?</div></Txt>
    <Txt at={b(1)} x={0} y={720} w={1920} size={44} color={C.text} weight={700}><div style={{textAlign: 'center'}}>See you there 👋</div></Txt>
  </AbsoluteFill>;
};

export const SCENES_C: Record<string, React.FC> = {S1, S2, S3, S4, S5, S6, S7, S7B, S8, S9, N1, N2, D1, D2, X1, E1, E2, E3, E4, E5, E6};
export {Icon};
