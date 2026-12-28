// Helpers that drive the real VS Code (code-server) like a person: mouse moves, clicks on line numbers and characters,
// wheel scrolling, typing, Cmd+S. Positions come from VS Code's own DOM, so nothing is guessed.
import {sleep, typeHuman} from './lib.mjs';

export const LINE_H = 30; // editor.fontSize 20 × lineHeight 1.5 (CSS px)

// Visible lines: number -> {top, bottom, numX, numY} (CSS px, viewport).
export async function visibleLines(p) {
  return p.evaluate(() => {
    const ed = [...document.querySelectorAll('.editor-instance .monaco-editor .overflow-guard')].find((e) => e.getBoundingClientRect().width > 0 && e.checkVisibility());
    const g = ed.getBoundingClientRect();
    const out = {};
    for (const n of ed.querySelectorAll('.margin-view-overlays .line-numbers')) {
      const r = n.getBoundingClientRect();
      const k = Number(n.textContent.trim());
      if (!k || r.top < g.top - 1 || r.bottom > g.bottom + 1) continue;
      out[k] = {top: r.top, bottom: r.bottom, numX: r.left + r.width / 2, numY: r.top + r.height / 2};
    }
    return out;
  });
}
export async function firstVisible(p) {
  const v = await visibleLines(p);
  return Math.min(...Object.keys(v).map(Number));
}

// Screen point of the character at column `col` (0-based) of line `n`; col = 'end' for the line end.
export async function charPoint(p, n, col) {
  return p.evaluate(({n, col}) => {
    const ed = [...document.querySelectorAll('.editor-instance .monaco-editor .overflow-guard')].find((e) => e.getBoundingClientRect().width > 0 && e.checkVisibility());
    const num = [...ed.querySelectorAll('.margin-view-overlays .line-numbers')].find((e) => Number(e.textContent.trim()) === n);
    if (!num) return null;
    const nr = num.getBoundingClientRect();
    const line = [...ed.querySelectorAll('.view-lines .view-line')].find((e) => Math.abs(e.getBoundingClientRect().top - nr.top) < 3);
    if (!line) return null;
    const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let t;
    while ((t = walker.nextNode())) nodes.push(t);
    const total = nodes.reduce((s, x) => s + x.data.length, 0);
    const c = col === 'end' ? total : col;
    let acc = 0;
    for (const x of nodes) {
      if (c <= acc + x.data.length) {
        const r = document.createRange();
        const o = c - acc;
        if (o < x.data.length) { r.setStart(x, o); r.setEnd(x, o + 1); const b = r.getBoundingClientRect(); return {x: b.left, y: b.top + b.height / 2}; }
        r.setStart(x, o - 1); r.setEnd(x, o); const b = r.getBoundingClientRect(); return {x: b.right, y: b.top + b.height / 2};
      }
      acc += x.data.length;
    }
    const b = line.getBoundingClientRect();
    return {x: b.left, y: b.top + b.height / 2};
  }, {n, col});
}

const POS = new WeakMap();
export const mouseAt = (p) => POS.get(p) ?? {x: 400, y: 300};
export async function glideTo(p, x, y, ms = 450) {
  const steps = Math.max(4, Math.round(ms / 16));
  const from = {...mouseAt(p)};
  for (let i = 1; i <= steps; i++) {
    const k = i / steps;
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    await p.mouse.move(from.x + (x - from.x) * e, from.y + (y - from.y) * e);
    await sleep(ms / steps);
  }
  POS.set(p, {x, y});
}
export async function click(p, x, y, {shift = false, count = 1} = {}) {
  await glideTo(p, x, y, 380);
  await sleep(90);
  if (shift) await p.keyboard.down('Shift');
  await p.mouse.click(x, y, {clickCount: count});
  if (shift) await p.keyboard.up('Shift');
}

// Wheel-scroll (smoothly, like a hand) until `line` is the first visible line.
// Wheel-scroll like a hand, one notch at a time, until `line` is the first visible line. (VS Code treats big wheel deltas
// unpredictably; one small notch moves about one line.)
export async function scrollTo(p, line, {x = null, y = null} = {}) {
  const vp = p.viewportSize();
  await glideTo(p, x ?? vp.width * 0.6, y ?? vp.height * 0.5, 250);
  let flips = 0;
  let lastSign = 0;
  let stuck = 0;
  for (let i = 0; i < 120; i++) {
    const cur = await firstVisible(p);
    const d = line - cur;
    if (d === 0 || (flips >= 3 && Math.abs(d) <= 1)) return true;
    const sign = Math.sign(d);
    if (lastSign && sign !== lastSign) flips++;
    lastSign = sign;
    await p.mouse.wheel(0, sign * 30);
    await sleep(16);
    if ((await firstVisible(p)) === cur && ++stuck > 6) return false; // the end of the file
  }
  return false;
}
export async function ensureVisible(p, a, b, {top = null} = {}) {
  const v = await visibleLines(p);
  if (v[a] && v[b]) return;
  await scrollTo(p, top ?? Math.max(1, a - 2));
}

// Select whole lines a..b with the line numbers (click, then Shift+click), like pointing at code while talking.
export async function selectLines(p, a, b = a) {
  let v = await visibleLines(p);
  if (!(v[a] && v[b])) { await scrollTo(p, Math.max(1, a - 2)); v = await visibleLines(p); }
  if (!v[a]) { await sleep(300); await scrollTo(p, Math.max(1, a - 1)); v = await visibleLines(p); }
  if (!v[a]) throw new Error(`line ${a} not visible (visible: ${Object.keys(v).join(',')})`);
  await click(p, v[a].numX, v[a].numY);
  if (b === a) return;
  await sleep(120);
  v = await visibleLines(p);
  if (v[b]) { await click(p, v[b].numX, v[b].numY, {shift: true}); return; }
  await p.keyboard.down('Shift');
  for (let i = a + 1; i <= b; i++) { await p.keyboard.press('ArrowDown'); await sleep(30); }
  await p.keyboard.up('Shift');
}
export async function clickChar(p, n, col) {
  await ensureVisible(p, n, n);
  const c = await charPoint(p, n, col);
  await click(p, c.x + 1, c.y);
}
export async function selectChars(p, n, c0, c1) {
  await clickChar(p, n, c0);
  await sleep(150);
  const c = await charPoint(p, n, c1);
  await click(p, c.x + 1, c.y, {shift: true});
}
export async function deselect(p) {
  await p.keyboard.press('ArrowRight');
}
export const type = (p, s, cps = 13) => typeHuman(p, s, {cps});
export async function save(p) {
  await p.keyboard.press('Meta+S');
  await sleep(300);
}
export async function hideCursor(p) { await p.evaluate(() => window.__recCursor?.(false)).catch(() => {}); }
