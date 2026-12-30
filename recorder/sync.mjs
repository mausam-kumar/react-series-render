// Audio/video sync for live coding: when the screen needs longer than the voice (typing a block, a reload), a short
// SILENT GAP is put into the voice at a quiet point (a beat start or a pause between words) before the cue that would
// otherwise come too early. The final audio = the voice + these gaps; every frame of the voice timing moves by the gaps
// before it (shift()). Gaps: [{at, dur, why}] in VOICE frames (at = the voice frame where the silence goes in).
//
// planGaps(steps, {fixed, quiet, maxGap, margin}) walks the steps in order. A step = {cue, lead, est, label}: it starts
// at shift(cue) - lead and takes about `est` frames. If the step before it is still running at that time (+ margin), a
// gap goes in at the latest quiet point between the two cues (max `maxGap` frames each point; the rest goes to the
// quiet point before that one). fixed gaps (pause beats, Q beats) come first.

export function makeShift(gaps) {
  const g = [...gaps].sort((a, b) => a.at - b.at);
  return (vf) => {
    let s = vf;
    for (const x of g) if (x.at <= vf) s += x.dur; else break;
    return s;
  };
}

// cap(p): the most frames a gap may add at quiet point p (default maxGap); used to keep gap + the natural pause there short.
// minAfter: a gap never goes in less than this many frames after the cue of the step it waits for (the voice first names
// the action, then the silence; typing never starts just before a silence).
export function planGaps(steps, {fixed = [], quiet = [], maxGap = 90, margin = 12, wordEnds = [], cap = null, minAfter = 20} = {}) {
  const gaps = fixed.map((g) => ({...g}));
  // one point per pause: points closer than 20 frames are the same pause (keep the later one)
  const Q = [...new Set(quiet)].sort((a, b) => a - b).filter((p, i, arr) => i === arr.length - 1 || arr[i + 1] - p >= 20);
  const warn = [];
  let prev = null; // {cue, end (video frame)}
  for (const s of steps) {
    let shift = makeShift(gaps);
    const start = shift(s.cue) - (s.lead ?? 0);
    if (prev && prev.end + margin - (s.tol ?? 0) - 6 > start) { // up to 0.2 s late is fine
      let need = prev.end + margin - (s.tol ?? 0) - start;
      // quiet points strictly after the previous step's cue, at or before this cue
      const pts = Q.filter((p) => p > prev.cue + minAfter && p <= s.cue).reverse();
      for (const p of pts) {
        if (need <= 0) break;
        const have = gaps.filter((g) => g.at === p).reduce((a, g) => a + g.dur, 0);
        const add = Math.min(need, (cap ? cap(p) : maxGap) - have);
        if (add > 0) { gaps.push({at: p, dur: add, why: `${prev.label} → ${s.label}`}); need -= add; }
      }
      if (need > 0) {
        warn.push({need, text: `${s.label}: ${(need / 30).toFixed(1)} s at a word boundary (no pause left between "${prev.label}" and it)`});
        // no pause left: at the end of the last word before this cue (a short pause between two words, never inside a word)
        const we = wordEnds.filter((e) => e > prev.cue + minAfter && e <= s.cue).sort((a, b) => b - a)[0];
        gaps.push({at: we ? we + 1 : s.cue, dur: need, why: `FORCED ${prev.label} → ${s.label}`});
      }
      shift = makeShift(gaps);
    }
    const st = Math.max(shift(s.cue) - (s.lead ?? 0), prev ? prev.end : -1e9);
    prev = {cue: s.cue, end: st + s.est, label: s.label};
  }
  // merge gaps at the same point
  const m = new Map();
  for (const g of gaps) {
    const x = m.get(g.at);
    if (x) { x.dur += g.dur; x.why += ` + ${g.why}`; } else m.set(g.at, {...g});
  }
  const out = [...m.values()].sort((a, b) => a.at - b.at).map((g) => ({...g, dur: Math.round(g.dur)}));
  return {gaps: out, warn};
}

// Quiet points of the voice: every beat start (a little before it, inside the pause) and, with real word times, the
// middle of every silence of at least minSil frames between two words of a beat.
export function quietPoints(timing, wordtimes, {minSil = 9} = {}) {
  const pts = [];
  for (const s of timing.scenes) {
    (s.sents ?? [0]).forEach((o, b) => { if (b > 0) pts.push(s.from + o - 6); });
    pts.push(s.from + s.dur - 3);
  }
  for (const ws of Object.values(wordtimes ?? {})) {
    for (let i = 1; i < ws.length; i++) {
      const a = ws[i - 1][1], b = ws[i][0];
      if (b - a >= minSil) pts.push(Math.round((a + b) / 2));
    }
  }
  return pts;
}
