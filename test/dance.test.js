import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { Judge, Raise, Solo, why, TIME } from '../src/judge.js';
import { Match, SUPER_WAIT, worth } from '../shared/match.js';
import { Robot } from '../shared/robot.js';
import { SONGS, END } from '../shared/songs.js';
import { MOVES, movePose, matchPose, wristsUp } from '../shared/pose.js';
// ---------- a clock of our own ----------
const clock = { now: 1e6, q: [], id: 1 }; Object.defineProperty(globalThis, 'performance', { configurable: true, value: { now: () => clock.now, mark() {}, measure() {} } });
globalThis.setTimeout = (f, ms = 0) => { clock.q.push({ id: clock.id, at: clock.now + Math.max(0, ms), f }); return clock.id++; }; globalThis.clearTimeout = (id) => { const i = clock.q.findIndex((x) => x.id === id); if (i >= 0) clock.q.splice(i, 1); }; globalThis.setInterval = () => 0; globalThis.clearInterval = () => {};
const to = (t) => { for (;;) { const b = clock.q.filter((x) => x.at <= t).sort((p, q) => p.at - q.at || p.id - q.id)[0]; if (!b) break; clock.q.splice(clock.q.indexOf(b), 1); clock.now = Math.max(clock.now, b.at); b.f(); } clock.now = t; };
const fresh = () => { clock.q.length = 0; clock.now = 1e6; }, dice = (s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Two seats and a referee; act(m, i, x) hears what seat i hears. */
const court = (song, act = () => {}) => { const out = []; const m = new Match({ game: 'dance', song, now: () => clock.now, send: (i, x) => { if (!i) out.push({ ...x, at: clock.now }); act(m, i, x); } }); return { m, out, ms: 60000 / SONGS[song].bpm }; };

// ---------- the judge ----------
const FAST = [[2, 'frog'], [4, 'sky'], [6, 'frog'], [8, 'teapot']], spb = 0.47;
/** Somebody who reaches every pose `late` seconds after its beat. Gives the decisions and when they fell. */
function dance(chart, late, { hz = 25, only = null, how = 'body', arm = () => 0, start = 'scare' } = {}) {
  const J = new Judge(chart, spb), out = []; let pose = movePose(start), pic = 0;
  for (let t = 0; t < chart.at(-1)[0] * spb + 1.4; t += 1 / 60) { if (t * 1000 - pic >= 1000 / hz) { pic = t * 1000; let k = null; for (const [i, c] of chart.entries()) if (t > c[0] * spb + late && (!only || only.includes(i))) k = c[1]; if (k) pose = movePose(k); } const g = J.see({ t, how, ok: how === 'body', pose, pic, arm: (m) => arm(m, t) }); if (g) out.push({ ...g, at: t - chart[g.i][0] * spb }); } return out;
}
test('a right pose that comes late is OK and no more; clean timing pays better', () => {
  for (const hz of [10, 15, 30]) {
    assert.deepEqual(dance(FAST, 0.05, { hz }).map((g) => [g.q, g.late]), FAST.map(() => [3, false]), `on time at ${hz} pictures a second`);
    assert.deepEqual(dance(FAST, 0.58, { hz }).map((g) => [g.q, g.late]), FAST.map(() => [1, true]), `0.58 s late at ${hz} pictures a second`);
  } assert.ok(dance(FAST, 0.58).every((g) => g.at < 0.95), 'and it is said before the next one is due'); assert.ok(dance([[2, 'frog'], [6, 'sky']], 1.2).every((g) => !g.q), 'far too late is still too late');
});
test('one stretch of movement serves one card only', () => {
  const held = dance(FAST, 0.6, { only: [0] }).map((g) => g.q); assert.deepEqual(held, [1, 0, 3, 0], 'who stays in the frog gets the frogs, not the sky or the teapot');
  const like = [[2, 'plane'], [4, 'cactus'], [6, 'scare']]; assert.deepEqual(dance(like, 0.6, { only: [0], start: 'frog' }).map((g) => g.q), [1, 0, 0], 'half right by standing still is not a pose'); // plane is like both to a half
  const early = dance([[2, 'frog'], [4, 'sky']], -0.3).map((g) => g.q); assert.equal(early[1], 3, 'a pose that is there early and stays is right');
});
test('one free arm may be late too, and mere waving is not a late pose', () => {
  const c = [[2, 'sky'], [4, 'plane']], at = (m, t) => (m === 'sky' && t > 2 * spb + 0.6 && t < 2 * spb + 0.75 ? 2 : 0); assert.deepEqual(dance(c, 0, { how: 'arm', arm: at }).map((g) => [g.q, g.late]), [[1, true], [0, false]]);
  assert.equal(dance([[2, 'sky']], 0, { how: 'arm', arm: (m, t) => (t > 2 * spb + 0.6 ? 1 : 0) })[0].q, 0);
});
test('the next card moves up on the beat for a camera, and keys are judged as before', () => {
  const J = new Judge(FAST, spb); assert.equal(J.big(2 * spb + TIME.up - 0.01, true), 0); assert.equal(J.big(2 * spb + TIME.up + 0.01, true), 1, 'although nothing is decided yet'); assert.equal(J.i, 0); assert.equal(J.big(2 * spb + 0.3, false), 0);
  const K = new Judge(FAST, spb); let g = null, t = 0; while (!g) g = K.see({ t: t += 1 / 60, how: '', tap: true }); assert.ok(g.q === 0 && Math.abs(t - 2 * spb - TIME.tap) < 0.02, `a key that never comes is a miss after ${t - 2 * spb}`);
});

// ---------- the super ----------
/** Points of an invented person as the camera gives them. up: upper arm and forearm in degrees, as in setArm. */
function person({ x = 0.5, y = 0.6, u = 0.24, a = 4 / 3, up = [150, 175, 150, 175], gone = [], roll = 0 }) {
  const lm = Array.from({ length: 33 }, () => ({ x, y, visibility: 1 })), D = Math.PI / 180, put = (i, px, py) => { const c = Math.cos(roll), s = Math.sin(roll), X = x - (px * c - py * s) * u / a, Y = y - (px * s + py * c) * u; lm[i] = { x: X, y: Y, visibility: Y > 1 || gone.includes(i) ? 0.1 : 1 }; };
  put(2, -0.12, 0.75); put(5, 0.12, 0.75); put(12, 0.5, 0); put(11, -0.5, 0); for (const [s, k, e] of [[1, 0, 14], [-1, 2, 13]]) { const ex = s * (0.5 + Math.sin(up[k] * D) * 0.8), ey = -Math.cos(up[k] * D) * 0.8; put(e, ex, ey); put(e + 2, ex + s * Math.sin(up[k + 1] * D) * 0.7, ey - Math.cos(up[k + 1] * D) * 0.7); } return lm;
}
const BENT = [112, 172, 112, 172], HALF = [60, 175, 60, 175], raised = (o, ms = 300, hz = 15, before = 2000) => { const R = new Raise(), a = o.a || 4 / 3; let t = 5000; for (; t < 5000 + before; t += 1000 / hz) R.see(wristsUp(person({ ...o, up: [20, 15, 20, 15] }), a), t); for (const s = t; t < s + ms; t += 1000 / hz) if (R.see(wristsUp(person(o), a), t)) return true; return false; };
test('hands up is hands above the eyes, whatever the elbows do, near, far, crooked or with one arm', () => {
  for (const hz of [10, 15, 30]) for (const [n, o] of Object.entries({ standing: { u: 0.18, y: 0.35 }, 'seated, elbows bent': { u: 0.24, y: 0.7, up: BENT }, near: { u: 0.36, y: 0.8, up: BENT }, 'hands above the picture': { u: 0.4, y: 0.6 }, far: { u: 0.07, y: 0.4 }, child: { u: 0.12, y: 0.75, up: BENT }, phone: { a: 3 / 4, u: 0.16 }, 'camera crooked': { roll: 0.35, up: BENT }, 'one arm': { gone: [13, 15], up: BENT }, 'the other arm': { gone: [14, 16], up: BENT } })) assert.ok(raised(o, 460, hz), `${n} at ${hz}`);
  for (const [n, o] of Object.entries({ 'hands at the shoulders': { up: HALF }, resting: { up: [20, 15, 20, 15] }, 'one of two hands': { up: [112, 172, 20, 15] }, chicken: { up: MOVES.chicken.slice(1, 5) }, teapot: { up: MOVES.teapot.slice(1, 5) } })) assert.ok(!raised(o, 3000), n);
  assert.ok(!raised({}, 160, 30), 'a hand that flies past is not up');
});
const fill = (m, i, ms, from = 0, q = 3) => { let n = from; for (; m.p[i].charge < 1; n++) { to(m.t0 + m.s.chart[n][0] * ms); m.event(i, { k: 'g', i: n, q }); } return n; };
test('a full super goes off by itself after eight seconds, for both seats alike, and only once', () => {
  for (const i of [0, 1]) { fresh(); const { m, out, ms } = court(0), sup = () => out.filter((x) => x.k === 'super'); m.setReady(0); m.setReady(1); fill(m, i, ms); const t = clock.now; to(t + SUPER_WAIT - 50); assert.equal(sup().length, 0); to(t + SUPER_WAIT + 50); assert.deepEqual(sup().map((x) => x.who), [i]); to(t + 3 * SUPER_WAIT); assert.equal(sup().length, 1); m.stop(); }
  fresh(); const { m, out, ms } = court(0); m.setReady(0); m.setReady(1); let n = fill(m, 0, ms); to(clock.now + 6000); m.event(0, { k: 'super' }); while (m.s.chart[n][0] * ms + m.t0 < clock.now) n++; fill(m, 0, ms, n); const t = clock.now; to(t + SUPER_WAIT - 50); assert.equal(out.filter((x) => x.k === 'super').length, 1, 'the clock of the first one does not set off the second'); m.stop();
});
test('nobody takes a full super home: the last card sets it off, and it counts', () => {
  for (const i of [0, 1]) { fresh(); const { m, out, ms } = court(3), last = m.game && SONGS[3].chart.length - 1; m.setReady(0); m.setReady(1); m.p[i].charge = 0.9; to(m.t0 + 158 * ms + 300); m.event(i, { k: 'g', i: last, q: 3 }); const before = m.p[i].score; to(m.t0 + (END + 1) * ms); assert.equal(m.p[i].score, before + 500); const end = out.find((x) => x.t === 'end'), s = out.find((x) => x.k === 'super'); assert.ok(s.at < end.at - 500, 'seen before the result'); assert.equal(end.scores[i], before + 500); }
  fresh(); const { m, out, ms } = court(3); m.setReady(0); m.setReady(1); m.p[0].charge = 1; to(m.t0 + 161.8 * ms); m.event(0, { k: 'super' }); assert.equal(m.p[0].score, 500, 'and hands up works until the music ends'); m.stop(); assert.ok(out.length);
});
test('the robot keeps its super about as long as you keep yours and leaves the last moves alone', (t) => {
  const random = Math.random; t.after(() => { Math.random = random; }); const left = [], waits = (mine) => { const l = []; for (let s = 0; s < 40; s++) { fresh(); Math.random = dice(s + 1); let R = null, full = 0, on = false; const c = court(s % SONGS.length, (m, i, x) => { if (i) { R?.hear(structuredClone(x)); return; } if (x.k === 'g' && x.who && x.charge >= 1) full ||= clock.now; if (x.k === 'super' && x.who) { l.push(clock.now - full); full = 0; left.push(END - (clock.now - m.t0) * SONGS[m.song].bpm / 60000); } if (mine && x.k === 'g' && !x.who && x.charge >= 1 && !on) { on = true; setTimeout(() => { on = false; m.event(0, { k: 'super' }); }, mine); } }); R = new Robot(c.m); c.m.setReady(0); SONGS[c.m.song].chart.forEach(([b], i) => setTimeout(() => c.m.event(0, { k: 'g', i, q: 3 }), c.m.t0 - clock.now + b * c.ms)); to(c.m.t0 + (END + 2) * c.ms); R.stop(); } return l.reduce((a, b) => a + b, 0) / l.length; };
  const quick = waits(500), slow = waits(7000); assert.ok(quick < 3200 && slow > 4500, `${quick} and ${slow} ms`); assert.ok(left.length > 40 && Math.min(...left) > 7.99, `the last one came ${Math.min(...left)} beats before the end`);
});

// ---------- the solo ----------
test('sixteen beats of solo are sixteen messages, the last one too, for both seats', () => {
  for (const seat of [0, 1]) for (const fps of [60, 12]) { fresh(); const { m, out, ms } = court(16), S = new Solo(seat), sent = []; m.setReady(0); m.setReady(1); for (let b = 90; b < 135; b += 1000 / fps / ms) { to(m.t0 + b * ms); for (const k of S.over(b)) { sent.push(k); m.event(seat, { k: 'f', b: k, v: 0.5 }); } } assert.deepEqual(sent, Array.from({ length: 16 }, (_, k) => (seat ? 112 : 96) + k)); assert.equal(out.filter((x) => x.k === 'f' && x.who === seat).length, 16); assert.equal(m.p[seat].score, 1600); m.stop(); }
  const S = new Solo(0); S.over(97); assert.deepEqual(S.over(140), [], 'a page that slept through it owes nothing');
});

// ---------- the score ----------
test('both pages and the referee count the same, late poses too', () => {
  fresh(); const { m, out, ms } = court(2), my = { score: 0, combo: 0 }, r = dice(4); m.setReady(0); m.setReady(1); SONGS[2].chart.forEach(([b], i) => { to(m.t0 + b * ms + 200); const q = Math.floor(r() * 4), l = q === 1 && r() < 0.5, w = worth(q, b, my.combo, l); my.combo = w.combo; my.score += w.pts; m.event(0, { k: 'g', i, q, ...(l && { l: 1 }) }); const e = out.filter((x) => x.k === 'g').at(-1); assert.deepEqual([e.pts, e.combo], [w.pts, w.combo]); });
  assert.equal(m.p[0].score - m.p[0].supers * 500, my.score); m.stop(); assert.deepEqual(worth(1, 20, 7, true), { combo: 7, pts: 100 }, 'late: the streak lives, but it does not grow'); assert.ok(worth(1, 20, 7).pts > 100); assert.deepEqual(worth(3, 20, 7, true), worth(3, 20, 7), 'only an OK can be late');
});
test('whoever loses hears one true thing', () => {
  const me = { score: 9000, solo: 1000, supers: 1, run: 9 }; assert.match(why(me, { ...me, score: 9090 }), /Only 90 short! One more super wins it/); assert.match(why(me, { ...me, score: 9600, solo: 1700 }), /solo/); assert.match(why(me, { ...me, score: 9900, supers: 3 }), /supers/); assert.match(why(me, { ...me, score: 15000 }), /9 good moves/); assert.match(why({ ...me, run: 1 }, { ...me, score: 15000 }), /double/); assert.equal(why(me, { ...me, score: 8000 }), '');
});

// ---------- the real game, with a pretend page ----------
registerHooks({ load: (url, ctx, next) => (url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, ctx)) });
const any = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k in t ? t[k] : any), set: (t, k, v) => { t[k] = v; return true; }, apply: () => any });
class El { constructor() { this.dataset = {}; this.style = { setProperty() {} }; this.kids = {}; this.cls = new Set(); this.classList = { add: (c) => this.cls.add(c), remove: (c) => this.cls.delete(c), toggle: (c, on) => (on ? this.cls.add(c) : this.cls.delete(c)) }; this.textContent = ''; } querySelector(s) { return (this.kids[s] ||= new El()); } querySelectorAll(s) { return /pad button/.test(s) ? ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'].map((k) => Object.assign(new El(), { dataset: { k } })) : /plate b|who/.test(s) ? [this.querySelector(`${s}0`), this.querySelector(`${s}1`)] : []; } get lastElementChild() { return this.querySelector('>'); } get parentElement() { return this.querySelector('<'); } append() {} remove() {} insertAdjacentHTML() {} addEventListener() {} getContext() { return any; } toDataURL() { return ''; } animate() { return {}; } getBoundingClientRect() { return { left: 0, top: 0, width: 9, height: 9, bottom: 9 }; } }
Object.assign(globalThis, { document: { body: new El(), createElement: () => new El(), querySelector: () => new El(), querySelectorAll: () => [], addEventListener() {} }, Image: El, window: globalThis, addEventListener() {}, removeEventListener() {}, innerWidth: 1400, innerHeight: 870, location: { search: '', hostname: 'localhost' }, matchMedia: () => ({ matches: false }) });
const { DanceGame } = await import('../src/dance.js'), { cleanProfile } = await import('../shared/catalog.js');
/** body(t): what the camera sees t seconds after the music began, as { pose, lm, see }. */
function match(body, { song = 16, seat = 0, until = END, press = null } = {}) {
  fresh(); const look = cleanProfile({}).look, W = new Proxy({ scene: { add() {}, remove() {} }, cam: { position: { distanceTo: () => 9 } }, look: {}, project: () => [0, 0], portrait: () => new El() }, { get: (t, k) => (k in t ? t[k] : () => {}) }), T = { state: 'on', video: { videoWidth: 640, videoHeight: 480 }, act: [0, 0, 0], fore: [true, true], arm: () => 0, see: '', ok: false, lm: null, pose: movePose('scare'), t: 0 }, said = [], sent = [], words = [], seen = []; let G = null;
  const c = court(song, (m, i, x) => { if (i === seat) G.msg(structuredClone(x)); }), app = { world: W, profile: { look }, hud: new El(), plate: () => '', tracker: T, seat, audio: new Proxy({}, { get: (t, k) => (k === 'levels' ? () => [0, 0, 0, 0] : () => 0) }), closeVersus() {}, pop() {} };
  G = new DanceGame(app, { song, rival: { look }, link: { bot: true, now: () => clock.now, send: (m) => { if (m.t === 'ev') { sent.push({ ...m.e, at: (clock.now - c.m.t0) / c.ms }); c.m.event(seat, m.e); } } } }); const say = G.say; G.say = (t, ...a) => { said.push([G.beat, t]); say.call(G, t, ...a); }; c.m.setReady(0); c.m.setReady(1); const lane = G.parade.update; G.parade.update = (b, on, next, big, solo) => { seen.push({ b, on, next, big, solo }); lane.call(G.parade, b, on, next, big, solo); };
  for (let t = -1; t * 1000 / c.ms < until; t += 1 / 40) { to(c.m.t0 + t * 1000); const s = body?.(t, c.ms / 1000); Object.assign(T, { see: s ? s.see || 'body' : '', ok: !!s && !s.see, lm: s?.lm || null, pose: s?.pose || T.pose, t: s ? Math.floor(t * 20) * 50 : T.t }); press?.(G, t * 1000 / c.ms); G.update(1 / 40); const w = G.$.charge.lastElementChild.textContent; if (w !== words.at(-1)?.[1]) words.push([G.beat, w]); } c.m.stop(); return { ...c, G, said, sent, words, seen };
}
const REST = person({ up: [20, 15, 20, 15] }), dancer = (late, extra = () => ({})) => (t, s) => { let k = 'scare'; for (const [b, m] of SONGS[16].chart) if (t > b * s + late) k = m; return { pose: movePose(k), lm: REST, ...extra(t / s) }; };
test('in the match: late poses score, every solo beat is sent, the final is announced four beats early with its card', () => {
  const made = [], create = document.createElement; document.createElement = () => { const e = new El(); made.push(e); return e; }; const M = match(dancer(0.6)); document.createElement = create; assert.ok(made.filter((e) => /Late, but/.test(e.innerHTML)).length > 40 && made.filter((e) => /^verdict/.test(e.className)).every((e) => /Late, but/.test(e.innerHTML) === e.cls.has('late')), 'long words are written smaller'); const g = M.sent.filter((e) => e.k === 'g'); assert.equal(g.length, SONGS[16].chart.length); assert.ok(g.filter((e) => e.q === 1 && e.l).length > 40, JSON.stringify(g.map((e) => e.q))); const C = SONGS[16].chart; assert.deepEqual(g.filter((e) => e.q > 1).map((e) => [C[e.i - 1]?.[1], C[e.i][1]]).filter(([a, b]) => matchPose(movePose(a), b) < 0.62), [], 'better than OK only where the move before was nearly the same'); assert.equal(M.sent.filter((e) => e.k === 'f').length, 16);
  const at = (re) => M.said.find(([, s]) => re.test(s))?.[0]; assert.ok(Math.abs(at(/solo next/) - 92) < 0.3, 'the solo'); assert.ok(Math.abs(at(/Get ready: double/) - 124) < 0.3, 'the final'); assert.ok(M.seen.filter((x) => x.b > 124.1 && x.b < 127.9).every((x) => x.on && x.big === SONGS[16].chart.findIndex(([b]) => b === 128)), 'its first card can be seen'); assert.ok(M.seen.some((x) => x.b < 95 && x.solo > 0) && M.seen.some((x) => x.solo < -8)); assert.ok(M.seen.some((x) => x.big === x.next + 1), 'the next card does not wait for the judge');
});
test('the super button speaks to the way you play, and hands up sets it off', () => {
  const away = match(dancer(0.05, (b) => (b > 60 && b < 75 ? { see: 'arm', lm: null } : {})), { until: 76 }); assert.ok(away.words.every(([, w]) => !/space|Tap/.test(w)), JSON.stringify(away.words)); assert.ok(away.words.some(([, w]) => w === 'Hands up!'));
  const keys = match(null, { until: 90, press: (G) => { const c = G.S.chart[G.J.i]; if (c && G.beat > c[0]) G.press(['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'].find((k) => G.cards[G.J.i].k === k)); } }); assert.ok(keys.words.some(([, w]) => w === 'Press space!'), JSON.stringify(keys.words)); assert.ok(!keys.words.some(([, w]) => /Hand/.test(w)));
  let full = 0; const up = match(dancer(0.05, () => ({})), { until: 60 }); full = up.words.find(([, w]) => w === 'Hands up!')?.[0]; assert.ok(full > 20); const M = match(dancer(0.05, (b) => (b > full + 1 ? { lm: person({ up: BENT }) } : {})), { until: full + 4 }), s = M.out.find((x) => x.k === 'super'); assert.ok(s && (s.at - M.m.t0) / M.ms - full < 2.2, 'a second is enough');
  const one = match(dancer(0.05, () => ({ lm: person({ up: [20, 15, 20, 15], gone: [14, 16] }) })), { until: 60 }); assert.ok(one.words.some(([, w]) => w === 'Hand up!'), 'one arm is asked for one hand');
});
test('a key pressed a little early for the first card of the final counts for the card, not for the solo', () => {
  for (const seat of [0, 1]) { const M = match(null, { seat, until: 130, press: (G, b) => { if (b > 127.8 && !G.did) { G.did = true; G.press(G.cards[G.J.i].k); } } }), i = SONGS[16].chart.findIndex(([b]) => b === 128); assert.ok(M.sent.find((e) => e.i === i)?.q >= 2, `seat ${seat}`); }
});
test('a miss in a fast part only staggers, because the mirror has to be up again', () => {
  const M = match(null, { until: 1 }), T = []; M.G.av[0].tumble = (s) => T.push(s); M.G.react(0, 0, 0.1); M.G.react(0, 0, 1.5); assert.ok(T[0] < 0.3 && T[1] > 0.7);
});
