// The ballpoint pen of YOUR TURN. Pure: the same pen strokes as in the design's pictures, but instead of colouring pixels they are written down (Rec) and become geometry (look-gl.js).
// So a line stays sharp at any size, trembles from drawing to drawing, is drawn stroke by stroke, and a drawing can move its arms.
let seed = 1; export const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const reseed = (n) => { seed = n * 7919 + 13; }, rr = (a, b) => a + (b - a) * R(), pick = (l) => l[Math.floor(R() * l.length)];
/** Inks (they darken what is under them) and flat colours (they hide it). Numbers are places in the palettes of look-gl.js. */
export const INK = { blue: 0, green: 1, red: 2, black: 3, pencil: 4 }, FLAT = { paper: 0, squares: 1, white: 2, cream: 3, dark: 4, skin: 5, side: 6, top: 7, redline: 8, crumbB: 9, crumbP: 10, bed: 11 };
/** kinds of strokes: always there, the pattern of a jumper or a tyre, the scribble that says "coloured in, heavy" */
export const LINE = 0, PATTERN = 1, EXTRA = 2;
export class Rec {
  /** s: how many of the design's pixels are one unit. */
  constructor(s = 300) { this.s = s; this.ink = []; this.flat = []; this.z = 0; this.bone = 0; this.kind = LINE; this.part = 0; this.k = 1; }
  /** Everything inside f belongs to this bone, kind or part (parts are drawn one after the other). */
  as(o, f) { const old = { bone: this.bone, kind: this.kind, part: this.part, k: this.k }; Object.assign(this, o); f(); Object.assign(this, old); return this; }
}
export function curve(p, closed) { if (p.length < 3) return line(p); const o = [], n = p.length, g = (i) => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], L = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 5)); for (let k = 0; k < L; k++) { const t = k / L, t2 = t * t, t3 = t2 * t; o.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } o.push(closed ? o[0] : p[n - 1]); return o; }
export function line(p, closed) { const q = closed ? [...p, p[0]] : p, o = []; for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], L = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (let k = 0; k < L; k++) o.push([a[0] + (b[0] - a[0]) * k / L, a[1] + (b[1] - a[1]) * k / L]); } o.push(q[q.length - 1]); return o; }
export const ell = (x, y, a, b = a, rot = 0, n = 14, from = 0, to = 1) => Array.from({ length: n + (to - from < 1 ? 1 : 0) }, (_, i) => { const t = (from + (to - from) * i / n) * 6.2832, c = Math.cos(t) * a, s = Math.sin(t) * b; return [x + c * Math.cos(rot) - s * Math.sin(rot), y + c * Math.sin(rot) + s * Math.cos(rot)]; });
export const at = (x, y, s, rot = 0, flip = 1) => { const c = Math.cos(rot), n = Math.sin(rot); return (p) => p.map(([a, b]) => { a *= flip; return [x + (a * c - b * n) * s, y + (a * n + b * c) * s]; }); };
/** An arm or a leg: a way and how thick it is at each point. */
export const limb = (p, w) => { const L = [], Q = []; p.forEach((a, i) => { const b = p[Math.min(p.length - 1, i + 1)], d = p[Math.max(0, i - 1)], dx = b[0] - d[0], dy = b[1] - d[1], l = Math.hypot(dx, dy) || 1, k = (w[i] ?? w[w.length - 1]) / 2; L.push([a[0] - dy / l * k, a[1] + dx / l * k]); Q.unshift([a[0] + dy / l * k, a[1] - dx / l * k]); }); return [...L, ...Q]; };
/** Only the points a line needs: at corners, on bends, and every so often, so that it can tremble. */
export function thin(p, step = 13, bend = 0.3) { const o = [p[0]]; let d = 0, turn = 0; for (let i = 1; i < p.length - 1; i++) { const a = p[i - 1], b = p[i], c = p[i + 1], ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1]; d += Math.hypot(ux, uy); if (!ux && !uy) continue; const t = Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)); turn += t; if (t > 0.5 || turn > bend || d > step) { o.push(b); d = 0; turn = 0; } } if (p.length > 1) o.push(p[p.length - 1]); return o; }
/** One pull of the pen along a finished line. */
export function pull(c, p, o = {}) {
  const w = (o.w ?? 2.4) * c.k; if (p.length < 2) return; const q = thin(p, o.step ?? 18 + w, o.bend ?? 0.36);
  c.ink.push({ p: q, w, rough: (o.rough ?? 1.3) * (o.still ? 0 : 1), col: INK[o.col] ?? 0, a: o.a ?? 0.86, f: o.f ?? 0.035, seed: Math.floor(R() * 900), z: c.z + 0.5, bone: c.bone, kind: c.kind, part: c.part, taper: !!o.taper, limb: -1, skip: o.skip ?? 0.86 });
  if (o.blob !== false && w > 1.4) for (const e of [q[0], q[q.length - 1]]) if (R() < (o.blobs ?? 0.5)) c.ink.push({ blob: e, w: w * rr(1.1, 1.75), col: INK[o.col] ?? 0, a: 0.8, seed: 0, z: c.z + 0.5, bone: c.bone, kind: c.kind, part: c.part, limb: -1 });
}
/** An outline: two quick lines that never quite agree. */
export function pen(c, p, o = {}) { const q = (o.sharp ? line : curve)(p, o.close), off = o.off ?? 1.6; if (o.close) { const k = Math.floor(R() * q.length * 0.3), over = Math.floor(q.length * 0.04) + 1; pull(c, [...q.slice(k), ...q.slice(1, k + over)], o); if (o.two !== false) { const m = Math.floor(R() * q.length), r2 = [...q.slice(m), ...q.slice(1, m + over)]; pull(c, r2.map((a) => [a[0] + off * 0.6, a[1] - off * 0.4]), { ...o, w: (o.w ?? 2.4) * 0.8, rough: (o.rough ?? 1.3) * 1.7 }); } } else { pull(c, q, o); if (o.two !== false) pull(c, q.map((a) => [a[0] + rr(0, off) * 0.5, a[1] + off * 0.5]), { ...o, w: (o.w ?? 2.4) * 0.8, rough: (o.rough ?? 1.3) * 1.7 }); } }
/** A flat shape that hides what is behind it. Everything drawn afterwards lies on top. */
export function solid(c, p, col = 'paper', o = {}) { c.z++; c.flat.push({ p: thin(o.raw ? p : (o.sharp ? line : curve)(p, true), o.step ?? 60, 0.34), z: c.z, col: FLAT[col], bone: c.bone, part: c.part, kind: c.kind }); }
/** The bare sheet inside a shape. */
export const bare = (c, p, o = {}) => solid(c, p, o.fill || (o.sq === false ? 'paper' : 'squares'), o);
/** A shape full of ink: eyes, blots. */
export function inky(c, p, col = 'blue', a = 0.92, o = {}) { c.ink.push({ fill: thin(o.raw ? p : curve(p, true), 40, 0.5), col: INK[col] ?? 0, a, seed: 0, z: c.z + 0.5, bone: c.bone, kind: c.kind, part: c.part, limb: -1 }); }
export const flatEye = (c, m, x, y, r, col = 'blue') => inky(c, m(ell(x, y, r * 0.82, r, 0.1, 9)), col, 0.92, { raw: true });
/** Colouring in: one long zigzag that follows an angle, bends a little, leaves gaps and goes over the edge. */
export function scrib(c, p, o = {}) {
  const q = o.raw ? p : (o.sharp ? line : curve)(p, true), an = o.ang ?? -0.7, gap = o.gap ?? 6, ca = Math.cos(-an), sa = Math.sin(-an), r = q.map((a) => [a[0] * ca - a[1] * sa, a[0] * sa + a[1] * ca]), back = (x, y) => [x * ca + y * sa, -x * sa + y * ca], ys = r.map((a) => a[1]), y1 = Math.max(...ys), over = o.over ?? 4, bow = o.bow ?? 0.05, P = { w: 1.7, a: 0.72, rough: 1, blob: false, skip: 0.8, step: 34, ...o }; let z = [], side = 0, lastx = null; const flush = () => { if (z.length > 1) pull(c, z, P); z = []; lastx = null; };
  c.as({ kind: c.kind || PATTERN }, () => {
    for (let y = Math.min(...ys) + gap * 0.4; y < y1; y += gap * rr(0.65, 1.4)) { const xs = []; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); } if (xs.length < 2) { flush(); continue; } xs.sort((a, b) => a - b); let k = 0; if (xs.length > 3) { let best = -1; for (let i = 0; i + 1 < xs.length; i += 2) { const L = xs[i + 1] - xs[i]; if (L > best) { best = L; k = i; } } for (let i = 0; i + 1 < xs.length; i += 2) if (i !== k) pull(c, line([back(xs[i], y), back(xs[i + 1], y + gap * 0.5)]), P); }
      if (R() < (o.miss ?? 0.02)) { flush(); continue; } let a = xs[k] + rr(-over, over * 0.8), b = xs[k + 1] + rr(-over * 0.8, over); if (lastx !== null && Math.abs((side ? b : a) - lastx) > gap * 7 + 30) flush(); if (side) [a, b] = [b, a]; const L = b - a, n = Math.max(2, Math.ceil(Math.abs(L) / 8)); for (let i = 0; i <= n; i++) { const t = i / n; z.push(back(a + L * t, y + t * gap * 0.45 + Math.sin(t * 3.14) * Math.abs(L) * bow)); } lastx = b; side ^= 1; }
    flush();
  });
}
/** An arm or leg made of nothing but line. The two ends and the bend come later, from whoever moves it (look-gl.js, uL). l: which one. */
export function noodle(c, l, w, o = {}) { const n = o.n ?? 8, one = (off, k, ro) => c.ink.push({ p: Array.from({ length: n + 1 }, (_, i) => [i / n, off]), w: w * k * c.k, rough: ro, col: INK[o.col] ?? 0, a: 0.86, f: (o.len ?? 0.45) * c.s * 0.035, seed: Math.floor(R() * 900), z: c.z + 0.5, bone: 16 + l, kind: LINE, part: c.part, limb: l, skip: 0.86 }); one(0, 1, w * 0.7); if (o.two !== false) one(w * 0.55, 0.8, w * 1.2); }
// ---- careful capitals, one per square: strokes on a 4 x 6 field ----
const F = { A: '0,6 2,0 4,6|0.8,4 3.2,4', B: '0,6 0,0 2.6,0 3.4,1.5 2.4,2.8 0,2.9|2.4,2.8 4,4.3 2.8,6 0,6', C: '4,1 2.4,0 0.5,1.2 0,3 0.6,5 2.4,6 4,5', E: '4,0 0,0 0,6 4,6|0,3 3,3', H: '0,0 0,6|4,0 4,6|0,3 4,3', K: '0,0 0,6|4,0 0,3.4 4,6', M: '0,6 0.3,0 2,3.6 3.7,0 4,6', N: '0,6 0,0 4,6 4,0', O: '2,0 0.4,1.2 0,3 0.5,5 2,6 3.6,5 4,3 3.5,1 2,0', P: '0,6 0,0 2.8,0 4,1.6 2.8,3.2 0,3.2', R: '0,6 0,0 2.8,0 4,1.6 2.8,3.1 0,3.2|1.8,3.2 4,6', S: '3.8,0.8 2.2,0 0.4,1 0.8,2.6 3.2,3.4 3.8,4.9 2,6 0,5.2', T: '0,0 4,0|2,0 2,6', U: '0,0 0,4.4 1.8,6 4,4.4 4,0', W: '0,0 1,6 2,2.4 3,6 4,0', Y: '0,0 2,3 4,0|2,3 2,6', '.': '1.8,5.8 2.1,6', '?': '0.2,1.4 1.8,0 3.8,1.3 2.2,3.2 2,4.4|2,5.8 2.1,6' };
/** size = height of a capital, step = one square. */
export function write(c, t, x, y, o = {}) { const h = o.size ?? 20, st = o.step ?? h * 1.1, k = h / 6; [...t].forEach((ch, i) => { const g = F[ch]; if (!g) return; const jx = rr(-1, 1) * h * 0.03, jy = rr(-1, 1) * h * (o.wild ?? 0.035), tl = rr(-1, 1) * (o.tilt ?? 0.04), sc = k * (o.wild ? rr(0.88, 1.14) : 1); for (const s of g.split('|')) { const p = s.split(' ').map((v) => { const [a, b] = v.split(',').map(Number); return [x + i * st + jx + a * 0.86 * sc - b * sc * tl, y + jy + b * sc + a * sc * tl]; }); pen(c, p, { sharp: !(p.length > 3 && !'AEFHKMNTWY'.includes(ch)), w: h * 0.11, rough: h * 0.03, a: 0.9, blobs: 0.4, two: false, ...o, step: 12, blobs: 0 }); } }); }
/** The one sign that looks the same in every world: cream, thick dark line, three fingers and a thumb. */
export function palm(c, x, y, s, rot = 0, flip = 1) {
  const m = at(x, y, s / 100, rot, flip), fin = [[-27, -22, -36, -74, 25], [1, -30, 0, -88, 26], [28, -20, 37, -70, 24], [-38, 14, -72, -14, 25]], pill = (a, b, d, e, r) => { const g = Math.atan2(e - b, d - a); return [...Array.from({ length: 7 }, (_, i) => { const t = g - 1.571 + i / 6 * 3.1416; return [d + Math.cos(t) * r, e + Math.sin(t) * r]; }), ...Array.from({ length: 5 }, (_, i) => { const t = g + 1.571 + i / 4 * 3.1416; return [a + Math.cos(t) * r, b + Math.sin(t) * r]; })]; }, O = { raw: true, step: 1 };
  const lay = (w, col) => { const z = c.z + 1; for (const [a, b, d, e, f] of fin) { solid(c, m(pill(a, b, d, e, (f + w) / 2)), col, O); c.z = z - 1; } solid(c, m(ell(-1, 14, 40 + w / 2, 42 + w / 2, 0, 18)), col, O); c.z = z; }; lay(15, 'dark'); lay(0, 'cream');
  solid(c, m([...ell(2, 22, 19.5, 19.5, 0, 6, 0.06, 0.43), ...ell(2, 22, 14.5, 14.5, 0, 6, 0.06, 0.43).reverse()]), 'skin', O);
}
