// Word cues from the voice timing. Uses the hashed words (video/src/lessons/<ID>/words.json: "fnv1a:len" per word),
// wordtimes.json (real word times after the voice import) and timing.json, so no script text is needed.
// cue('A1', 1, 'reload') -> absolute frame where that word starts. Without real word times it estimates the frame inside
// the beat exactly like W() in the lesson's .tsx does, so the recorder and the composition always agree.
import fs from 'node:fs';
export const fnv = (word) => {
  let h = 0x811c9dc5;
  for (const b of Buffer.from(word.toLowerCase(), 'utf8')) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
};
export function loadCues(root, id, {wordsFile, pauses = [], dir: tdir = null} = {}) {
  const dir = tdir ?? `${root}/video/src/lessons/${id}`;
  const words = JSON.parse(fs.readFileSync(wordsFile ?? `${dir}/words.json`, 'utf8'));
  const wt = fs.existsSync(`${dir}/wordtimes.json`) ? JSON.parse(fs.readFileSync(`${dir}/wordtimes.json`, 'utf8')) : {};
  const timing = JSON.parse(fs.readFileSync(`${dir}/timing.json`, 'utf8'));
  const PAUSE = new Set(pauses);
  const scene = (sid) => {
    const s = timing.scenes.find((x) => x.id === sid);
    if (!s) throw new Error(`timing.json has no scene ${sid}`);
    return s;
  };
  const at = (sid, b = 0) => { const s = scene(sid); const se = s.sents ?? [0]; return s.from + (b < se.length ? se[b] : s.dur); };
  const beatEnd = (sid, b) => { const s = scene(sid); const se = s.sents ?? [0]; return s.from + (b + 1 < se.length ? se[b + 1] : s.dur); };
  const end = (sid) => scene(sid).from + scene(sid).dur;
  const LEN = (w) => Number(w.split(':')[1]);
  const cue = (sid, beat, word, nth = 0, endOf = false) => {
    const key = `${sid}:${beat}`;
    const ws = words[key];
    if (!ws) throw new Error(`no words for ${key}`);
    const h = fnv(word);
    const idx = ws.map((w, i) => (w.split(':')[0] === h ? i : -1)).filter((i) => i >= 0)[nth];
    if (idx === undefined) throw new Error(`cue not found: ${key} "${word}" #${nth}`);
    const ts = wt[key];
    if (ts && ts.length !== ws.length) throw new Error(`${key}: ${ws.length} words but ${ts.length} times (words.json is from another draft?)`);
    if (ts?.[idx]) return ts[idx][endOf ? 1 : 0];
    const a = at(sid, beat);
    const z = beatEnd(sid, beat) - 18 - (PAUSE.has(key) ? 45 : 0);
    const len = ws.reduce((s, w) => s + LEN(w) + 1, 0);
    let x = 0;
    for (let i = 0; i < idx; i++) x += LEN(ws[i]) + 1;
    if (endOf) x += LEN(ws[idx]);
    return Math.round(a + ((z - a) * x) / len);
  };
  return {cue, scene, at, beatEnd, end, fps: timing.fps, total: timing.total, provisional: !!timing.provisional, timing, words, wt};
}
