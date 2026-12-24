// What the teacher drew: from the ground low red lines, from above a dinosaur with its hands behind its back. From the design's page-map.js. Only for the eye: nobody bumps into it, people step over.
// Metres, x right, z towards the player. walls: [{ id, p: [[x, z]...], t: how thick }], strokes also has the faint ones that never became a wall
const T = 0.5; // how thick a wall is
const smooth = (p) => { const o = [], n = p.length, g = (i) => p[Math.max(0, Math.min(n - 1, i))]; for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; for (let k = 0; k < 6; k++) { const t = k / 6, t2 = t * t, t3 = t2 * t; o.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } o.push(p[n - 1]); return o; };
// p: the way the pen went. gap: where it pressed too lightly to make a wall [x, z, how wide]. faint: only a line on the floor
const strokes = [
  { id: 'back', p: smooth([[-21, -8], [-19.6, -2.2], [-15.5, 0.3], [-12, -1.8], [-8.5, -6], [-3, -9], [2, -9.8], [5.5, -12.2], [8.2, -16], [12.5, -17.8], [18, -17.2], [21.6, -14.8], [22.2, -12.6]]), gap: [[-16, 0.2, 2.9], [-1, -9.4, 2.9]] },
  { id: 'upper teeth', p: [[22.2, -12.6], [20.3, -12.3], [19.3, -9.9], [17.8, -12], [16.7, -9.5], [15.2, -11.5], [13.8, -9.1], [12.4, -10.5], [11, -9.2]], gap: [[11, -9, 2.6]] },
  { id: 'lower teeth', p: [[11, -7.6], [13.2, -6.2], [15, -7.3], [15.2, -5], [17.1, -6], [17.3, -3.8], [19.2, -4.8], [19.5, -2.6], [20.9, -1.9]], gap: [[11.2, -7.6, 2.2]] },
  { id: 'throat', p: smooth([[20.9, -1.9], [18.6, -0.9], [15, -2.2], [12, -2.6], [10.9, -0.4], [11.3, 3], [11.1, 6.5], [10.1, 9.4], [9.9, 13], [10.6, 14.2], [13.6, 14.6], [14.2, 16], [13, 16.9]]), gap: [[11.3, 3.4, 2.9]] },
  { id: 'foot', p: [[13, 16.9], [5.2, 17], [5.3, 12]], gap: [[9.6, 17, 2.8]] },
  { id: 'tummy', p: smooth([[5.3, 12], [3.6, 10.4], [0.6, 10.3], [-1.6, 11.8]]), gap: [[2, 10.3, 3]] },
  { id: 'foot', p: smooth([[-1.6, 11.8], [-1.8, 13.8], [0.9, 14.4], [2, 15.8], [1, 16.9]]), gap: [] },
  { id: 'foot', p: smooth([[1, 16.9], [-3, 17], [-7, 16.9], [-7.6, 13], [-10, 9.6], [-13, 6.8], [-17.5, 5.8], [-21, 2.2], [-21.8, -3.6], [-21, -8]]), gap: [[-3, 17, 2.8], [-17.6, 5.8, 2.9]] },
  { id: 'arm', p: [[8, -5.6], [7, -1.6], [4.9, 1.7], [-0.4, -1.1], [-6, -4.3]], gap: [] },
  { id: 'sleeve', p: [[5.4, -6.2], [4.7, -3.8], [3.7, -2.1], [0.4, -3.7], [-4.3, -6.5]], gap: [], faint: true }, { id: 'sleeve', p: smooth([[8, -5.6], [7.2, -6.9], [6, -7], [5.4, -6.2]]), gap: [], faint: true },
  ...[[[-12.4, -1.6], [-13.4, -5.4], [-9.6, -4.6]], [[-8.9, -5.4], [-9.6, -9.6], [-5.6, -7.6]], [[-4.8, -8.1], [-4.4, -12.4], [-1.2, -9.4]], [[0.2, -9.6], [1.6, -13.8], [4, -10.8]], [[4.6, -11.4], [5.2, -15.8], [7.5, -14.8]]].map((p) => ({ id: 'spike', p, gap: [[(p[1][0] + p[2][0]) / 2, (p[1][1] + p[2][1]) / 2, 2.8]] })),
  { id: 'eye ring', p: Array.from({ length: 17 }, (_, i) => [15.35 + Math.cos(i * 0.393) * 1.5, -14.9 + Math.sin(i * 0.393) * 1.35]), gap: [], faint: true }, { id: 'brow', p: [[13.2, -16.5], [15, -17], [17, -16.6]], gap: [], faint: true },
  { id: 'eye', p: [[15.3, -14.9], [15.5, -14.9]], gap: [], fat: 1.1 },
  { id: '?', p: smooth([[-19, -14.6], [-18.2, -17], [-16, -17.9], [-13.8, -16.9], [-13.5, -14.6], [-15.2, -12.8], [-16.2, -11.4], [-16.2, -9.8]]), gap: [] },
  { id: '?', p: [[-16.2, -7], [-16.1, -7]], gap: [], fat: 1.1 },
];
const len = (p) => p.reduce((a, q, i) => a + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
function walk(p, step = 0.4) { const o = [p[0]]; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; }
const walls = []; for (const s of strokes) { if (s.faint) continue; let cur = []; const flush = () => { if (cur.length > 1) walls.push({ id: s.id, p: cur, t: s.fat || T }); cur = []; }; for (const q of walk(s.p)) if (s.gap.some(([x, z, w]) => Math.hypot(q[0] - x, q[1] - z) < w / 2 + T / 2)) flush(); else cur.push(q); flush(); }
const near = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); };
export { strokes, walls };
