// Recording kit for the React series: real VS Code (code-server) + Chrome, headless (never on the owner's screen).
// Each page is recorded with the Chrome DevTools Protocol screencast (JPEG frames + timestamps), then encoded to a
// constant 30 fps H.264 clip with ffmpeg. Actions are scheduled on a clock that starts with the recording, so a clip
// lines up with the voice segment it belongs to.
import {chromium} from 'playwright-core';
import {spawn, execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch({debugPort = 9333, dsf = null} = {}) {
  // dsf: Chrome's real device scale factor. Without it the CDP screencast sends frames at CSS-pixel size (it ignores the
  // emulated deviceScaleFactor), and the clip has to be scaled up: soft text. With it, frames come at device pixels.
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      `--remote-debugging-port=${debugPort}`,
      '--hide-scrollbars',
      '--mute-audio',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-features=Translate,MediaRouter',
      '--force-color-profile=srgb',
      '--font-render-hinting=none',
      ...(dsf ? [`--force-device-scale-factor=${dsf}`, '--window-size=3000,2400'] : []),
    ],
  });
  return {browser, debugPort};
}

// A visible mouse pointer for headless pages (headless Chrome draws none). Follows real mouse events.
export const CURSOR_SCRIPT = `
(() => {
  const add = () => {
    if (document.getElementById('__rec_cursor')) return;
    const c = document.createElement('div');
    c.id = '__rec_cursor';
    c.innerHTML = '<svg width="34" height="40" viewBox="0 0 17 20"><path d="M1 1 L1 15.5 L4.6 12.2 L7.2 18.2 L9.6 17.2 L7.1 11.3 L12.2 11.3 Z" fill="#fff" stroke="#111" stroke-width="1.1" stroke-linejoin="round"/></svg>';
    Object.assign(c.style, {position:'fixed', left:'-100px', top:'-100px', zIndex:2147483647, pointerEvents:'none', filter:'drop-shadow(0 2px 3px rgba(0,0,0,.45))', transition:'none'});
    const ring = document.createElement('div');
    ring.id = '__rec_ring';
    Object.assign(ring.style, {position:'fixed', width:'44px', height:'44px', marginLeft:'-22px', marginTop:'-22px', borderRadius:'50%', border:'3px solid rgba(80,180,255,.9)', opacity:0, zIndex:2147483646, pointerEvents:'none', transform:'scale(.4)', transition:'transform .35s ease-out, opacity .35s ease-out'});
    document.documentElement.appendChild(ring);
    document.documentElement.appendChild(c);
    window.__recCursor = (v) => { c.style.display = v ? '' : 'none'; };
    addEventListener('mousemove', (e) => { c.style.display = ''; c.style.left = (e.clientX - 2) + 'px'; c.style.top = (e.clientY - 2) + 'px'; }, true);
    addEventListener('mousedown', (e) => {
      ring.style.transition = 'none'; ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px';
      ring.style.opacity = 1; ring.style.transform = 'scale(.4)';
      requestAnimationFrame(() => { ring.style.transition = 'transform .35s ease-out, opacity .45s ease-out'; ring.style.transform = 'scale(1.3)'; ring.style.opacity = 0; });
    }, true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();`;

export class Screencast {
  constructor(page, name, outDir, {w, h, quality = 100, format = 'jpeg'} = {}) {
    Object.assign(this, {page, name, outDir, w, h, quality, format});
    this.frames = [];
    this.dir = path.join(outDir, `${name}-frames`);
    fs.rmSync(this.dir, {recursive: true, force: true});
    fs.mkdirSync(this.dir, {recursive: true});
  }
  async start() {
    this.cdp = await this.page.context().newCDPSession(this.page);
    this.cdp.on('Page.screencastFrame', async (ev) => {
      if (this.stopped) return; // a frame still in flight after stop(): its folder may be gone already
      const i = this.frames.length;
      const file = path.join(this.dir, `${String(i).padStart(6, '0')}.${this.format === 'png' ? 'png' : 'jpg'}`);
      fs.writeFileSync(file, Buffer.from(ev.data, 'base64'));
      this.frames.push({file, t: ev.metadata.timestamp});
      try { await this.cdp.send('Page.screencastFrameAck', {sessionId: ev.sessionId}); } catch {}
    });
    await this.cdp.send('Page.startScreencast', {format: this.format, ...(this.format === 'jpeg' ? {quality: this.quality} : {}), maxWidth: this.w, maxHeight: this.h, everyNthFrame: 1});
    this.t0 = Date.now() / 1000;
  }
  // Force a fresh frame now (a static page sends none).
  async poke() {
    await this.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => { document.documentElement.style.outline = document.documentElement.style.outline ? '' : '0px solid transparent'; r(); })));
  }
  async stop() {
    this.t1 = Date.now() / 1000;
    this.stopped = true;
    try { await this.cdp.send('Page.stopScreencast'); } catch {}
  }
  // Encode to constant-fps H.264 between wall-clock times a..b (seconds since start()).
  encode(out, {fps = 30, from = 0, to = null} = {}) {
    const fr = this.frames.slice().sort((x, y) => x.t - y.t);
    if (!fr.length) throw new Error(`${this.name}: no frames`);
    const A = this.t0 + from;
    const B = to == null ? this.t1 : this.t0 + to;
    const list = [];
    let cur = fr[0];
    for (const f of fr) if (f.t <= A) cur = f;
    let t = A;
    const after = fr.filter((f) => f.t > A && f.t < B);
    for (const f of after) {
      list.push({file: cur.file, d: f.t - t});
      cur = f;
      t = f.t;
    }
    list.push({file: cur.file, d: B - t});
    const txt = list.filter((x) => x.d > 0).map((x) => `file '${x.file}'\nduration ${x.d.toFixed(4)}`).join('\n') + `\nfile '${cur.file}'\n`;
    const lst = path.join(this.outDir, `${this.name}.txt`);
    fs.writeFileSync(lst, txt);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst,
      '-vf', `fps=${fps},scale=${this.w}:${this.h}:flags=lanczos,format=yuv420p`,
      '-t', (B - A).toFixed(3), '-c:v', 'libx264', '-preset', 'slow', '-crf', '12', '-tune', 'stillimage',
      '-movflags', '+faststart', out]);
    return {out, dur: B - A, frames: after.length};
  }
}

// Schedule actions on a clock: each step is [secondsFromStart, async fn]. Steps run in order; a late step runs at once.
export async function runTimeline(t0ms, steps, log = () => {}) {
  for (const [at, fn, label] of steps) {
    const wait = t0ms + at * 1000 - Date.now();
    if (wait > 0) await sleep(wait);
    const lag = (Date.now() - (t0ms + at * 1000)) / 1000;
    log(`${at.toFixed(2)}s ${label ?? ''}${lag > 0.25 ? ` (late ${lag.toFixed(2)}s)` : ''}`);
    await fn();
  }
}

// Human-like typing: per-character delay around `cps` characters per second, a little random.
export async function typeHuman(page, text, {cps = 14} = {}) {
  for (const ch of text) {
    if (ch === '\n') await page.keyboard.press('Enter');
    else await page.keyboard.type(ch);
    const base = 1000 / cps;
    await sleep(base * (0.6 + Math.random() * 0.8) + (ch === ' ' ? 25 : 0));
  }
}

// Smooth mouse move then click.
export async function moveClick(page, x, y, {steps = 28, from = null, click = true} = {}) {
  if (from) await page.mouse.move(from[0], from[1]);
  await page.mouse.move(x, y, {steps});
  if (click) { await sleep(120); await page.mouse.down(); await sleep(70); await page.mouse.up(); }
}

export function startProc(cmd, args, opts, logFile) {
  const out = fs.openSync(logFile, 'a');
  const p = spawn(cmd, args, {...opts, stdio: ['ignore', out, out], detached: false});
  return p;
}
