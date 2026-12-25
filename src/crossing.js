/** The way through a purple door: it swallows you, you tumble past door after door, and out you fall on the other side. Meanwhile, out of sight, one place is put away and the next one is built and compiled, so nobody ever looks at a stuck picture.
 *  shut() closes the picture and says when nothing of the old place can be seen any more; open() waits until the new one stands and lets you out. Whoever is not let in falls out of the same door again. src/main.js is the only one that calls them. */
const CLOSE = 430, LEAST = 330, OPEN = 480, MOST = 10000, INK = '#241c2b', PAPER = '#fff1d6', HALL = ['#7b4bd1', '#5a35ac', '#8f63e6', '#43288f'], { sin, cos, PI, min, max, hypot } = Math, cl = (v) => max(0, min(1, v));
let trip = null;
const secs = () => performance.now(), later = (ms) => new Promise((r) => setTimeout(r, ms));
/** The shape of the door, standing on (x, y), w wide. */
function arch(g, x, y, w) { const r = w / 2, h = w * 0.95; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x - r, y - h); g.arc(x, y - h, r, PI, 0); g.lineTo(x + r, y); g.closePath(); }
/** A ball of fluff with two eyes; they tumble along. */
function fluff(g, x, y, r, a) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = max(2, r * 0.16); g.beginPath(); for (let i = 0; i <= 40; i++) { const b = i / 40 * 2 * PI, q = r * (1 + 0.09 * sin(b * 7)); g.lineTo(cos(b) * q, sin(b) * q); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * r * 0.32, -r * 0.05, r * 0.11, r * 0.17, 0, 0, 7); g.fill(); } g.restore(); }
function draw(T) {
  const { g, W, H, calm, x, y, w } = T, t = secs(), full = hypot(W, H) * 2.3, cx = W / 2, cy = H * 0.56; g.setTransform(T.k, 0, 0, T.k, 0, 0); g.clearRect(0, 0, W, H);
  if (calm) { const a = T.out ? 1 - cl((t - T.out) / 220) : cl((t - T.t0) / 200); g.globalAlpha = a; g.fillStyle = HALL[1]; g.fillRect(0, 0, W, H); g.fillStyle = HALL[0]; arch(g, cx, cy + 90, 150); g.fill(); g.globalAlpha = 1; return; }
  // the mouth: the door you went into grows until it is all there is
  const c = cl((t - T.t0) / CLOSE), e = c * c * (1.6 - 0.6 * c), size = c >= 1 ? 0 : w * (full / w) ** e, m = min(1, e * 1.5), X = x + (cx - x) * m, Y = y + (H * 1.5 - y) * e ** 1.6; g.save();
  if (size) { arch(g, X, Y, size + 22); g.fillStyle = INK; g.fill(); arch(g, X, Y, size + 12); g.fillStyle = PAPER; g.fill(); arch(g, X, Y, size); g.clip(); }
  // the hall of doors, one inside the other, coming towards you
  const z = size ? Y + (cy - Y) * m : cy, fx = size ? X : cx, run = (t - T.t0) / 260, n0 = Math.floor(run); g.fillStyle = HALL[(n0 + 7) % 4]; g.fillRect(0, 0, W, H); g.lineWidth = 5; g.strokeStyle = INK;
  for (let i = 7; i >= 0; i--) { const s = 34 * 1.75 ** (i + run - n0), k = ((n0 - i) % 4 + 4) % 4, q = max(0, 1 - i / 7); arch(g, fx + sin(run * 1.3) * 14 * q, z + s * 0.62, s); g.fillStyle = HALL[k]; g.fill(); g.lineWidth = min(7, 1.5 + s * 0.02); g.stroke(); }
  for (let i = 0; i < 7; i++) { const p = (run * 0.42 + i / 7) % 1, r = 20 * 26 ** p, a = i * 2.4 + run * 0.5; fluff(g, fx + cos(a) * r, z + sin(a) * r * 0.8, 3 + 22 * p, a * 2 + run * 2); }
  g.restore();
  // the other side: the last door is open
  const o = T.out ? cl((t - T.out) / OPEN) : 0, f = o * o * (1.5 - 0.5 * o), hole = o ? 30 * (full / 30) ** f : 0;
  if (o) { const hy = cy + hole * 0.62 + (H * 0.4) * f * f; arch(g, cx, hy, hole + 24); g.fillStyle = INK; g.fill(); arch(g, cx, hy, hole + 13); g.fillStyle = PAPER; g.fill(); g.globalCompositeOperation = 'destination-out'; arch(g, cx, hy, hole); g.fill(); g.globalCompositeOperation = 'source-over'; }
  // you
  if (T.face?.complete && T.face.naturalWidth) { const u = cl((t - T.t0 - 90) / 320), s = min(W, H) * 0.4 * (0.55 + 0.45 * sin(u * PI / 2)) * (1 - 0.8 * o), a = sin((t - T.t0) / 170) * 0.5 + (t - T.t0) / 900; if (u > 0 && o < 0.62) { g.save(); g.translate(fx + sin(t / 230) * 16 * (1 - o), z + (1 - u) * 60 + cos(t / 190) * 12 * (1 - o)); g.rotate(a); g.scale(1 + 0.1 * sin(t / 90), 1 - 0.1 * sin(t / 90)); g.drawImage(T.face, -s / 2, -s / 2, s, s); g.restore(); } }
}
/** Is somebody between two places right now? */
export const between = () => !!trip;
/** Close the picture. at: [x, foot y, width] of the door on the screen, if there is one there; else one drops into the middle. face: your picture, as an address. The promise is kept when everything is covered. */
export function shut({ at = null, face = null, calm = false, audio = null } = {}) {
  if (trip && !trip.out) return trip.covered; end(); const el = document.createElement('canvas'), W = innerWidth, H = innerHeight, k = min(1.5, devicePixelRatio || 1); el.className = 'crossing'; el.width = W * k; el.height = H * k; el.setAttribute('aria-hidden', 'true'); document.body.append(el);
  const [x, y, w] = at || [W / 2, H * 0.62, 36], T = trip = { el, g: el.getContext('2d'), W, H, k, x, y, w: max(24, w), calm, audio, t0: secs(), out: 0 }; if (face) { T.face = new Image(); T.face.src = face; }
  const frame = () => { if (trip !== T) return; draw(T); T.raf = requestAnimationFrame(frame); }; frame(); audio?.toy('dive', { semi: -3 }); T.covered = later(calm ? 210 : CLOSE); T.late = setTimeout(() => { if (trip === T && !T.out) open(); }, MOST + 4000); return T.covered; // whatever goes wrong, nobody is left in the hall
}
/** Let them out as soon as ready() says so. */
export async function open(ready = () => true) {
  const T = trip; if (!T || T.opening) return; T.opening = true; await T.covered; const t = secs(); while (trip === T && secs() - t < MOST && !(ready() && (T.calm || secs() - T.t0 > CLOSE + LEAST))) await later(40);
  await Promise.race([new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))), later(250)]); if (trip !== T) return; T.out = secs(); T.el.style.pointerEvents = 'none'; T.audio?.toy('pop!', { vol: 0.8 }); setTimeout(() => T.audio?.toy('boing', { semi: 4, vol: 0.6 }), 150); await later(T.calm ? 220 : OPEN); if (trip === T) end();
}
function end() { if (!trip) return; cancelAnimationFrame(trip.raf); clearTimeout(trip.late); trip.el.remove(); trip = null; }
