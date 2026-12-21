/** Layout of the V02 app (parts.tsx AppBody), for zoom framing (G7 round 2).
 *  All numbers are px inside the app's own box (the white card's column, before any zoom), measured from the round-2 stills.
 *  No React here, so the framing can be checked outside Remotion. */
export type Rect = [number, number, number, number]; // x0, y0, x1, y1
export type AppShape = {likes: number; plus3?: boolean; toolbar?: {undo?: boolean; sort?: boolean}; tasks: {length: number}; del?: boolean; scroll?: number};
/** Browser title bar height: the app's content area is h - TITLE_H tall. */
export const TITLE_H = 66;

export const appGeo = (w: number, s: number, v: AppShape) => {
  const iw = Math.min(w - 60, 980);
  const L = 30 + (w - 60 - iw) / 2; // left of the app column inside the window
  const g = 12 * s, R = iw - 38 * s; // gap between buttons; right edge of the right-most button
  const hy = [32 * s, 88 * s], ty = [122 * s, 172 * s];
  const plus3: Rect | undefined = v.plus3 ? [R - 96 * s, hy[0], R, hy[1]] : undefined;
  const likeR = plus3 ? plus3[0] - g : R;
  const like: Rect = [likeR - (String(v.likes).length > 1 ? 92 : 80) * s, hy[0], likeR, hy[1]];
  const btn: Partial<Record<'add' | 'undo' | 'sort', Rect>> = {};
  let x = R;
  if (v.toolbar) for (const [k, bw] of [['sort', 120], ['undo', 90], ['add', 124]] as const) {
    if (k === 'add' || v.toolbar[k]) { btn[k] = [x - bw * s, ty[0], x, ty[1]]; x -= bw * s + g; }
  }
  const input: Rect | undefined = v.toolbar ? [40 * s, ty[0], x, ty[1]] : undefined;
  const box: Rect | undefined = v.scroll !== undefined ? [32 * s, 200 * s, iw - 32 * s, 446 * s] : undefined; // the scroll box (s12+)
  const top0 = (v.toolbar ? 210 : 124) * s;
  const row = (i: number): Rect => [40 * s, top0 + 76 * s * i, iw - 40 * s, top0 + 76 * s * i + 64 * s];
  const del = (i: number): Rect => [iw - 141 * s, row(i)[1] + 14 * s, iw - 61 * s, row(i)[3] - 14 * s];
  const n = v.tasks.length;
  const cardH = box ? box[3] + 28 * s : top0 + 76 * s * n - 12 * s + 36 * s;
  return {iw, L, like, plus3, ...btn, input, box, row, del, n, cardH, header: [40 * s, hy[0], iw - 40 * s, hy[1]] as Rect};
};
export const union = (...rs: (Rect | undefined)[]): Rect => {
  const q = rs.filter((r): r is Rect => !!r);
  return [Math.min(...q.map((r) => r[0])), Math.min(...q.map((r) => r[1])), Math.max(...q.map((r) => r[2])), Math.max(...q.map((r) => r[3]))];
};
/** A framed zoom: scale `z`, with (x0, y0) = the app point at the window's top-left corner once zoomed in.
 *  Centres `r` in the window, then keeps the window on the card where it can. `pin` nudges the edges: e.g. {y0: 160} forces a top edge. */
export const appFrame = (w: number, h: number, s: number, v: AppShape, r: Rect, z: number, pin: {x0?: number; y0?: number} = {}) => {
  const g = appGeo(w, s, v);
  const vw = w / z, vh = (h - TITLE_H) / z;
  const clamp = (a: number, lo: number, hi: number, short: number) => (lo > hi ? short : Math.min(hi, Math.max(lo, a)));
  const xl = -g.L / z, xh = g.iw + g.L / z - vw, yl = -30 / z, yh = g.cardH + 30 / z - vh;
  const x0 = pin.x0 ?? clamp((r[0] + r[2]) / 2 - vw / 2, xl, xh, (xl + xh) / 2); // card narrower than the window: centre it
  const y0 = pin.y0 ?? clamp((r[1] + r[3]) / 2 - vh / 2, yl, yh, yl); // card shorter than the window: keep it at the top
  return {scale: z, x0, y0};
};
