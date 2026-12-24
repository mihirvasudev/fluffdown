// Swings for tennis and dance, through the real Tracker (src/tracking.js): made-up skeletons and motion numbers in, swings out. No camera, no models. Real people still have to confirm the numbers.
import test from 'node:test'; import assert from 'node:assert/strict';
let now = 0; performance.now = () => now; const { Tracker } = await import('../src/tracking.js');
let seed = 5; const R = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296), G = () => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.283 * R());
/** A person seen from the front (turn 0) to the side (90), size = shoulder width in the picture. hand: where the right wrist is, in shoulder widths from its shoulder; hidden: joints nobody can see. */
function look({ turn = 0, size = 0.16, noise = 0.0015, hand = [0.3, 1.1], hidden = [] } = {}) {
  const c = Math.cos(turn * Math.PI / 180), at = {}, S = size, put = (i, x, y) => { at[i] = [0.5 - x * S * 0.75, 0.42 + y * S]; }; // the picture is 4 to 3, and the player's right is on the left of it
  put(0, 0, -0.95); put(7, -0.3 * c, -0.85); put(8, 0.3 * c, -0.85); put(11, -0.5 * c, 0); put(12, 0.5 * c, 0); put(13, -0.6 * c, 0.7); put(15, -0.6 * c, 1.2); put(14, 0.5 * c + hand[0] * 0.5, hand[1] * 0.5); put(16, 0.5 * c + hand[0], hand[1]); put(23, -0.32 * c, 1.5); put(24, 0.32 * c, 1.5);
  return Array.from({ length: 33 }, (_, i) => { const p = at[i]; return p ? { x: p[0] + G() * noise * 0.75, y: p[1] + G() * noise, z: 0, visibility: hidden.includes(i) ? 0.05 : 0.9 } : { x: 0.5, y: 0.9, z: 0, visibility: 0.05 }; });
}
function court() { const T = new Tracker(), out = []; T.video = { videoWidth: 640, videoHeight: 480 }; T.state = 'on'; T.mode(''); T.onSwing = (e) => out.push({ ...e, at: now }); T.onWind = (e) => out.push({ wind: true, ...e, at: now }); return { T, out, swings: () => out.filter((e) => !e.wind) }; }
const see = (C, o) => { const lm = look(o); C.T.result({ t: now, lm, wl: lm.map((p) => ({ x: p.x - 0.5, y: p.y - 0.6, z: 0, visibility: p.visibility })), hands: undefined }); };
/** Stands, then swings from the right to the left in 220 ms, then stands. */
function swing(fps, o, far = 1.7) { const C = court(), t0 = (now += 5000), dt = 1000 / fps; let when = 0; for (; now < t0 + 3400; now += dt * (0.85 + 0.3 * R())) { const u = Math.max(0, Math.min(1, (now - t0 - 2000) / 220)), k = u * u * (3 - 2 * u); see(C, { ...o, hand: [0.9 - far * k, 0.6 - 0.2 * k] }); } return { ...C, start: t0 + 2000 }; }

test('a swing is reported facing, half turned and sideways, at 10, 15 and 30 pictures a second, wound up first and soon after', () => {
  for (const fps of [10, 15, 30]) for (const turn of [0, 45, 80]) { const C = swing(fps, { turn }), s = C.swings(), w = C.out.find((e) => e.wind); assert.ok(s.length >= 1, `${fps}/s, ${turn} degrees: nothing`); assert.equal(s[0].side, 1); assert.ok(s[0].at - C.start < 460, `${fps} ${turn}: ${s[0].at - C.start} ms`); assert.ok(w && w.at <= s[0].at); assert.ok(s.length <= 2); }
});
test('half a body is enough: no hips, no other arm, or only the elbow', () => { for (const hidden of [[23, 24], [23, 24, 11, 13, 15], [16, 15, 23, 24]]) { let n = 0; for (let i = 0; i < 10; i++) n += swing(15, { hidden, size: 0.3 }).swings().length > 0; assert.ok(n >= 8, `${hidden}: ${n} of 10`); } });
test('somebody who stands still never swings, sideways neither', () => { for (const turn of [0, 60, 80, 90]) for (const noise of [0.0008, 0.002]) { const C = court(), t0 = (now += 5000); for (; now < t0 + 60000; now += 66) see(C, { turn, noise }); assert.equal(C.swings().length, 0, `${turn} degrees, noise ${noise}`); } });
test('a hand the models cannot see still swings, by the motion eyes; a body that sways with a resting hand does not', () => {
  const run = (hand) => { const C = court(), t0 = (now += 5000); for (; now < t0 + 3000; now += 66) { C.T.pt = now; const big = now - t0 > 2000 && now - t0 < 2300; if (hand) see(C, {}); C.T.stir({ on: true, amount: big ? 0.12 : 0.004, dx: big ? 0.08 : 0, dy: 0, x: 0.67, y: 0.5, light: 90 }, now, now); } return C.swings(); };
  const s = run(false); assert.equal(s.length, 1); assert.ok(s[0].f > 0 && s[0].vx > 0.9); assert.equal(run(true).length, 0);
});
test('two wrists that change places for a picture or two are no swing', () => {
  for (const fps of [15, 30]) { const C = court(), t0 = (now += 5000), far = [0.3, 0.2]; for (let n = 0; now < t0 + 30000; now += 1000 / fps, n++) { const lm = look({ hand: far, size: 0.3 }); lm[15] = { ...lm[15], y: lm[16].y }; if (n > 30 && n % 23 < 2) [lm[15], lm[16]] = [lm[16], lm[15]]; C.T.result({ t: now, lm, wl: lm.map((p) => ({ x: p.x - 0.5, y: p.y - 0.6, z: 0, visibility: p.visibility })), hands: undefined }); } assert.equal(C.swings().length, 0, `${fps}/s`); }
});
test('a swing that ends outside the picture still counts, once', () => {
  let n = 0, twice = 0; for (let i = 0; i < 12; i++) { const C = court(), t0 = (now += 5000); for (; now < t0 + 3400; now += 66 * (0.85 + 0.3 * R())) { const u = Math.max(0, Math.min(1, (now - t0 - 2000) / 260)), k = u * u * (3 - 2 * u); see(C, { size: 0.3, hand: [0.9 - 2 * k, 0.6 - 0.2 * k], hidden: k > 0.8 ? [16] : [] }); } const s = C.swings().length; n += s > 0; twice += s > 1; } assert.ok(n >= 11, `${n} of 12`); assert.ok(twice <= 2, `${twice} counted twice`);
});
test('the time of a swing is when the hand was fastest, not when it began: that is when it hits', () => {
  for (const fps of [10, 15, 30]) for (const o of [{}, { size: 0.08 }, { size: 0.3, hidden: [11, 13, 15, 23, 24] }]) { const l = []; for (let i = 0; i < 12; i++) { const C = swing(fps, o), e = C.swings().at(-1); l.push(e.t - C.start - 110); assert.ok(e.from < e.t && e.from > C.start - 120, `began at ${e.from - C.start}`); } const m = l.sort((a, b) => a - b)[6]; assert.ok(Math.abs(m) < 70, `${fps}/s, size ${o.size}: ${m} ms beside the middle of the swing`); }
});
/** Somebody sitting close: the lower edge of the picture is just below the shoulders. path: [ms, hand] one after the other. */
function sit(fps, path, size = 0.36, hidden = []) { const C = court(), t0 = (now += 5000), end = path.at(-1)[0]; C.T.pace_ = { v: 9, one: null }; for (; now < t0 + end; now += 1000 / fps * (0.9 + 0.2 * R())) { const i = path.findIndex(([ms]) => t0 + ms > now), [t1, b] = path[i], [ta, a] = path[Math.max(0, i - 1)], u = i ? (now - t0 - ta) / (t1 - ta) : 1, k = u * u * (3 - 2 * u), lm = look({ size, hidden, hand: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] }).map((p) => ({ ...p, y: p.y + 0.3 })); C.T.result({ t: now, lm, wl: lm.map((p) => ({ x: p.x - 0.5, y: p.y - 0.6, z: 0, visibility: p.visibility })), hands: undefined }); } return { ...C, start: t0 }; }
test('a chop that ends below the picture is a swing, a hand that lies at the lower edge is not', () => {
  for (const fps of [10, 15, 30]) for (const size of [0.36, 0.5]) { let n = 0; for (let i = 0; i < 12; i++) n += sit(fps, [[1500, [0.4, -0.1]], [1660, [0.3, 1.1]], [2400, [0.3, 1.1]]], size, [13, 14, 15]).swings().length > 0; assert.ok(n >= (fps > 10 ? 10 : 8), `${fps}/s, size ${size}: ${n} of 12`); } // at 10 a second such a chop is in one picture only, or in none
  for (const fps of [10, 30]) for (const y of [0.62, 0.72]) { const path = [[1, [0.2, y]]]; for (let t = 400; t < 40000; t += 400) path.push([t - 250, path.at(-1)[1]], [t, [0.2 + G() * 0.1, y + G() * 0.04]]); assert.ok(sit(fps, path).swings().length <= 1, `typing, ${fps}/s`); }
});
test('a hand that only comes up from below is told as raised, the real swing right after it counts, and a gentle lob is still a swing', () => {
  for (const fps of [15, 30]) { let raised = 0, real = 0, lob = 0; for (let i = 0; i < 12; i++) { const up = sit(fps, [[1500, [0.4, 1.7]], [1900, [0.4, 0.1]], [2020, [0.4, 0.1]], [2220, [-1.2, 0.2]], [3000, [-1.2, 0.2]]]), l = up.swings(); raised += !!l[0].raise; real += l.some((e) => !e.raise && e.vx < -0.4 && e.t > up.start + 1980); const g = sit(fps, [[1500, [0.5, 1]], [1920, [0.5, -0.9]], [2600, [0.5, -0.9]]], 0.3).swings(); lob += g.some((e) => !e.raise && e.vy > 0); } assert.ok(raised >= 11, `${fps}/s: raised ${raised} of 12`); assert.ok(real >= 11, `${fps}/s: the real one ${real} of 12`); assert.ok(lob >= 10, `${fps}/s: lob ${lob} of 12`); }
});
test('somebody who waves the arm without a pause is still seen after ten seconds: waving is no trembling', () => {
  for (const fps of [10, 15, 30]) for (const size of [0.1, 0.16, 0.36]) { const C = court(), t0 = (now += 5000), leg = 380; for (; now < t0 + 16000; now += 1000 / fps * (0.9 + 0.2 * R())) { const n = Math.floor((now - t0) / leg), u = Math.min(1, ((now - t0) % leg) / 230), k = u * u * (3 - 2 * u), x = n % 2 ? 1 - k : k; see(C, { size, hand: [0.65 - 1.6 * x, 0.6] }); } const n = C.swings().filter((e) => e.at > t0 + 8000).length; assert.ok(n >= 8, `${fps}/s, size ${size}: ${n} in the last eight seconds`); }
});
test('a bare hand that belongs to an arm seen a moment ago is measured like the arm', () => {
  const C = court(), T = C.T; T.pace_ = { v: 12, one: null }; T.U = 0.34; T.midX = 0.6; now += 5000; const up = (t0, v) => { for (let k = 0; k < 5; k++) { T.topAt = now = t0 + k * 33; T.palm(now, [{ x: 0.3, y: 0.8 - k * v, s: 0.11 }]); } }; up(now, 0.06); assert.equal(C.swings().length, 1); assert.ok(C.swings()[0].raise && C.swings()[0].side === 1); up(now + 1000, 0.16); assert.ok(C.swings().some((e) => !e.raise && e.v > 9), 'a really quick one is a swing');
});
test('a round waits for the camera, but never for long, and not for somebody who presses a key', async () => {
  const T = new Tracker(); assert.equal(await Promise.race([T.settled(8000).then(() => 'on'), new Promise((r) => setTimeout(() => r('waits'), 300))]), 'on', 'no camera: at once');
});
