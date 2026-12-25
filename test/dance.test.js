import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Fall, KINDS, DOWN } from '../src/falls.js';
import { Judge, Raise, Solo, Lights, Slips, Doze, Fuse, ENOUGH, why, TIME, FADE, STAY, NAP } from '../src/judge.js';
import { Match, SUPER_WAIT, GIFT, worth } from '../shared/match.js';
import { Robot } from '../shared/robot.js';
import { SONGS, END } from '../shared/songs.js';
import { restPose, setArm, MOVES, movePose, matchPose, wristsUp } from '../shared/pose.js';
// ---------- a clock of our own ----------
const clock = { now: 1e6, q: [], id: 1 }; Object.defineProperty(globalThis, 'performance', { configurable: true, value: { now: () => clock.now, mark() {}, measure() {} } });
globalThis.setTimeout = (f, ms = 0) => { clock.q.push({ id: clock.id, at: clock.now + Math.max(0, ms), f }); return clock.id++; }; globalThis.clearTimeout = (id) => { const i = clock.q.findIndex((x) => x.id === id); if (i >= 0) clock.q.splice(i, 1); }; globalThis.setInterval = () => 0; globalThis.clearInterval = () => {};
const to = (t) => { for (;;) { const b = clock.q.filter((x) => x.at <= t).sort((p, q) => p.at - q.at || p.id - q.id)[0]; if (!b) break; clock.q.splice(clock.q.indexOf(b), 1); clock.now = Math.max(clock.now, b.at); b.f(); } clock.now = t; };
const fresh = () => { clock.q.length = 0; clock.now = 1e6; }, dice = (s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Two seats and a referee; act(m, i, x) hears what seat i hears. */
const court = (song, act = () => {}) => { const out = []; const m = new Match({ game: 'dance', song, now: () => clock.now, send: (i, x) => { if (!i) out.push({ ...x, at: clock.now }); act(m, i, x); } }); return { m, out, ms: 60000 / SONGS[song].bpm }; };

// ---------- the end ----------
test('what the page notes on a game at the end is not a name that the dance uses for something else', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), dance = readFileSync(new URL('../src/dance.js', import.meta.url), 'utf8'), play = main.slice(main.indexOf('\nfunction play(m)'), main.indexOf('\nfunction results(m)'));
  const names = [...play.matchAll(/\bg\.(\w+) = /g)].map((x) => x[1]); assert.deepEqual(names, ['skip'], 'main.js puts one thing on a game: the way to skip the end'); for (const n of names) assert.ok(!new RegExp(`this\\.${n} = `).test(dance), `${n} belongs to the page`);
  for (const [, n] of play.matchAll(/\bg\.(\w+)\b(?! =)/g)) assert.ok(['msg', 'finish', 'skip'].includes(n), `play() looks at g.${n}: is that really what it thinks it is?`); // it once asked g.shown, which in the dance is the list of the two numbers, and no result ever came
});

// ---------- the strings ----------
test('the cords have no size until somebody holds them, and the cross is thrown away once', async () => {
  const { Strings } = await import('../src/strings.js'); const scene = new THREE.Group(), S = new Strings(scene, ['#f00', '#0f0', '#00f', '#ff0']), M = new THREE.Matrix4(), size = (k) => { S.cords.getMatrixAt(k, M); return Math.max(...M.elements.slice(0, 11).map(Math.abs)); };
  for (let k = 0; k < S.cords.count; k++) assert.equal(size(k), 0, 'a cord nobody has asked for must not stand on the stage as a fat drum'); assert.equal(S.cross.visible, false);
  const hand = new THREE.Vector3(0, 2, 1), to = [0, 1, 2, 3].map((i) => new THREE.Vector3(1 + i * 0.2, 1, -1)); S.show(true); for (let i = 0; i < 40; i++) S.update(1 / 60, hand, to, false); assert.ok(size(0) > 0.05 && S.cross.visible, 'now they hang there'); assert.ok(Math.abs(S.cross.position.y - 2.2) < 0.1, 'and it is in the hand');
  S.drop(); for (let i = 0; i < 30; i++) S.update(1 / 60, hand, to, false); S.toss(); let top = 0; for (let i = 0; i < 180 && S.on; i++) { S.update(1 / 60, hand, to, false); if (S.on) top = Math.max(top, S.cross.position.y); } assert.ok(top > 3, 'up it goes'); assert.equal(S.on, false, 'and it is gone within three seconds'); S.toss(); assert.equal(S.on, false); S.show(false);
  S.show(true); S.update(1 / 60, hand, to, true); S.toss(); S.update(1 / 60, hand, to, true); assert.equal(S.on, false, 'with reduced motion it is simply gone'); S.dispose(); assert.equal(scene.children.length, 0);
});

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
test('no right tap is too early: it winds up and lands on the beat, and nothing spoils it', () => {
  const at = 2 * spb, J = () => new Judge(FAST, spb), run = (j, from, to_) => { for (let t = from; t <= to_; t += 1 / 60) { const g = j.see({ t, how: '', tap: true }); if (g) return { ...g, t }; } return null; };
  let j = J(); assert.equal(j.tap(at - 2 * spb, true), 'free', 'no button is lit yet, so it is just dancing'); assert.equal(j.i, 0);
  for (const early of [1.85 * spb, 0.6, 0.37, 0.19]) { j = J(); assert.equal(j.tap(at - early, true), 'wind', `${early} s early`); const g = run(j, at - early, at + 0.1); assert.ok(g.q === 1 && g.wound && Math.abs(g.t - at) < 0.02, `an OK, on the beat: ${JSON.stringify(g)}`); }
  j = J(); j.tap(at - 0.6, true); assert.equal(j.tap(at - 0.4, false), 'wind', 'a wrong one afterwards does no harm'); assert.equal(run(j, at - 0.4, at + 0.1).q, 1); j = J(); j.tap(at - 0.6, true); j.tap(at - 0.1, true); assert.equal(run(j, at - 0.1, at + 0.1).q, 2, 'a second tap on the beat makes it a Great');
  for (const [d, q] of [[-0.17, 2], [-0.05, 3], [0.05, 3], [0.15, 2], [0.3, 1]]) assert.equal(J().tap(at + d, true).q, q, `${d} s beside the beat`); for (const d of [-0.8, -0.3, 0, 0.2]) assert.equal(J().tap(at + d, false).q, 0, 'only a wrong button is a splat');
  j = J(); run(j, 0, at + 0.4); assert.equal(j.i, 1); assert.equal(j.tap(at + 0.45, false, true), 'echo', 'a late one for the card before does no harm to the next'); assert.equal(j.tap(at + TIME.echo + 0.05, false, true).q, 0);
});
test('a right tap on a card that is up, but whose button is not lit yet, is kept', () => {
  const C = [[6, 'frog'], [10, 'sky']], at = 6 * spb, go = (taps) => { const j = new Judge(C, spb), out = []; let k = 0, due = 0; for (let t = 0; t < at + 0.6; t += 1 / 60) { while (k < taps.length && t >= taps[k][0] * spb) out.push(j.tap(t, taps[k][1], false, taps[k++][2] ?? true)); if (j.due(t)) due++; const g = j.see({ t, how: '', tap: true }); if (g) return { ...g, due, out, off: t - at }; } return null; };
  let g = go([[2, true]]); assert.deepEqual([g.q, g.due, g.out], [1, 1, ['free']], 'dancing now, and done on the beat'); assert.ok(Math.abs(g.off) < 0.02); assert.equal(go([[2, false], [3, true]]).q, 1); assert.equal(go([[2, true], [3, false]]).q, 0, 'the last tap before the light counts'); assert.equal(go([[2, true, false]]).q, 0, 'nobody can mean a card that is not there yet');
  g = go([[2, true], [5, false]]); assert.deepEqual([g.q, g.out], [1, ['free', 'wind']], 'nothing spoils it once the light is on'); assert.equal(go([[2, true], [5.95, true]]).q, 2, 'and a second one on the beat makes it a Great'); assert.equal(go([[2, true], [4.1001, false]]).q, 1, 'not even in the same picture');
});
test('with a body, too, the right thing never comes too early, but standing there is not striking it', () => {
  const chart = [[4, 'sky'], [8, 'teapot']], go = (f, how = 'body') => { const J = new Judge(chart, spb), out = []; for (let t = 0, pic = 0; t < 10 * spb; t += 1 / 60) { if (t * 1000 - pic > 50) pic = t * 1000; const g = J.see({ t, how, ok: true, pose: movePose(f(t)), pic, arm: () => 0 }); if (g) out.push(g.q); } return out; };
  const at = (b, m, was) => (t) => (t > (b - 1.5) * spb && t < (b - 0.8) * spb ? m : was); assert.deepEqual(go((t) => (t < 6 * spb ? at(4, 'sky', 'noodle')(t) : at(8, 'teapot', 'noodle')(t))), [1, 1], 'done a second too early, and then arms down again'); assert.deepEqual(go(() => 'noodle'), [0, 0]);
  assert.deepEqual(go((t) => (t < 2.3 * spb ? 'sky' : 'noodle')).slice(0, 1), [0], 'already there when the card opened, and gone before the beat');
  const soon = (b, m, was) => (t) => (t > (b - 3.4) * spb && t < (b - 2.6) * spb ? m : was); assert.deepEqual(go((t) => (t < 4.2 * spb ? soon(4, 'sky', 'noodle')(t) : soon(8, 'teapot', 'noodle')(t))), [1, 1], 'done as soon as the card was up, long before its light'); assert.deepEqual(go((t) => (t > 3.6 * spb && t < 4.2 * spb ? 'teapot' : 'noodle')).slice(1), [0], 'nobody can mean a card that is not up yet');
});
test('the next card moves up on the beat for a camera, and keys are judged as before', () => {
  const J = new Judge(FAST, spb); assert.equal(J.big(2 * spb + TIME.up - 0.01, true), 0); assert.equal(J.big(2 * spb + TIME.up + 0.01, true), 1, 'although nothing is decided yet'); assert.equal(J.i, 0); assert.equal(J.big(2 * spb + 0.3, false), 0);
  const K = new Judge(FAST, spb); let g = null, t = 0; while (!g) g = K.see({ t: t += 1 / 60, how: '', tap: true }); assert.ok(g.q === 0 && Math.abs(t - 2 * spb - TIME.tap) < 0.02, `a key that never comes is a miss after ${t - 2 * spb}`);
});

// ---------- the stage ----------
test('the light of the stage fades and never flickers', () => {
  const L = new Lights(), r = dice(5), dt = 1 / 60; let was = 0, turns = [], up = 0; for (let t = 0; t < 60; t += dt) { const c = L.see(t, dt, r() < 0.5); assert.ok(Math.abs(c - was) <= dt / FADE + 1e-9, 'never a jump'); const d = Math.sign(c - was); if (d && d !== up) { turns.push(t); up = d; } was = c; } assert.ok(turns.length > 5 && turns.every((t, i) => !i || t - turns[i - 1] >= STAY - 0.02), 'and it stays for a while');
  const M = new Lights(); for (let t = 0; t < 3; t += dt) M.see(t, dt, false); assert.equal(M.see(3, dt, false), 1, 'quiet while a card is due'); M.party(3, 1.5); for (let t = 3; t < 3.4; t += dt) was = M.see(t, dt, false); assert.equal(was, 0, 'a super switches it on'); for (let t = 3.4; t < 5.2; t += dt) was = M.see(t, dt, false); assert.equal(was, 1);
});
test('every kind of fall goes towards the middle, hits the floor once and ends on the feet', () => {
  const figure = () => ({ root: new THREE.Group(), feet: null, own: false, land: 0, setPose() {} }), top = (av) => { av.root.updateMatrixWorld(true); return av.root.localToWorld(new THREE.Vector3(0, 2, 0)); };
  for (const kind of [...KINDS, 'bonk']) for (const side of [-1, 1]) for (const calm of [false, true]) { const av = figure(), F = new Fall(av, side, 1.12, calm); let hits = 0, far = 0, n = 0; F.start(kind, 1); for (let t = 0; t < 1.4; t += 1 / 60) { av.root.position.set(0, 0, 0); if (F.tick(1 / 60)) { hits++; assert.ok(Math.abs(F.t - DOWN) < 0.04, 'and soon'); } const x = top(av).x * side; far = Math.max(far, x); if (F.on) { n++; assert.ok(av.own); if (calm && kind !== 'bonk') assert.ok(F.k === 0 || F.k === 1, 'a cut, nothing in between'); } }
    assert.equal(hits, 1, kind); assert.ok(n > 50 && !F.on && !av.own && av.feet === null); assert.deepEqual([av.root.rotation.x, av.root.rotation.y, av.root.rotation.z, av.root.scale.x], [0, 0, 0, 1.12], `${kind} ends as it began`); if (['tip', 'plank', 'bonk'].includes(kind)) assert.ok(far > 0.2, `${kind} goes the right way: ${far}`); }
  const F = new Fall(figure(), 1, 1); F.start('sit', 99); for (let t = 0; t < 5; t += 1 / 60) F.tick(1 / 60); assert.ok(F.on, 'the last fall stays'); F.up(); for (let t = 0; t < 0.2; t += 1 / 60) F.tick(1 / 60); assert.ok(!F.on);
});
test('two falls at once meet wherever the two stand: close together on a phone, further apart on a wide picture', () => {
  for (const far of [1.58, 2.65]) for (const calm of [false, true]) { const mk = () => ({ root: new THREE.Group(), feet: null, own: false, land: 0, setPose() {} }), two = [mk(), mk()], x = [0, far], F = two.map((av, i) => new Fall(av, i ? -1 : 1, 1, calm)), gap = Math.max(0, far - 1.6) / 2; F.forEach((f) => f.start('bonk', 1.2, gap)); let near = 9, end = 0;
    for (let t = 0; t < 1.4; t += 1 / 60) { two.forEach((av, i) => av.root.position.set(x[i], 0, 0)); F.forEach((f) => f.tick(1 / 60)); const [a, b] = two.map((av) => { av.root.updateMatrixWorld(true); return av.root.localToWorld(new THREE.Vector3(0, 2, 0)).x; }); if (t > 0.2 && t < 0.4) near = Math.min(near, b - a); end = b - a; }
    assert.ok(near > 0 && near < 0.5, `${far} apart, their heads come as near as ${near.toFixed(2)}`); assert.ok(Math.abs(end - far) < 0.01, 'and back to their places'); }
});
test('every fall is another one, and the crowd joins in from the second miss in a row', () => {
  const kinds = ['a', 'b', 'c', 'd'], S = new Slips(kinds, dice(9)), l = Array.from({ length: 40 }, () => S.miss(2).kind); for (let i = 0; i < 40; i += 4) assert.deepEqual([...l.slice(i, i + 4)].sort(), kinds, 'each once before one comes again'); assert.ok(l.every((k, i) => k !== l[i - 1]), 'never the same twice running');
  const T = new Slips(kinds, dice(1)); assert.equal(T.miss().reach, 0); assert.ok(T.miss().reach > 1); assert.ok(T.miss().reach > 20, 'all of them'); T.hit(); assert.equal(T.miss().reach, 0); assert.ok(T.miss(0.9, true).secs < 0.5, 'a mirror has to be up again'); assert.ok(T.miss(0.4).secs < 0.6);
});
test('whoever stands still dozes off, and the first tap wakes them', () => {
  const D = new Doze(); D.stir(0); D.miss(); assert.ok(!D.see(20), 'one move is not enough'); D.miss(); assert.ok(!D.see(NAP - 0.1)); assert.ok(D.see(NAP + 0.1)); assert.ok(D.on && !D.see(NAP + 0.2), 'said once'); assert.equal(D.stir(8), true); assert.ok(!D.on); assert.equal(D.stir(9), false);
});
test('the strings: more than about six pulls in a second end the solo, but never at its beginning', () => {
  const pulls = (gap, seed = 1) => { const F = new Fuse(dice(seed)); let n = 0; for (let t = 0; t < 7; t += gap) { n++; if (F.pull(t)) return n; } return 0; }; for (let s = 1; s < 20; s++) { assert.equal(pulls(0.25, s), 0, 'four a second is dancing'); const n = pulls(0.1, s); assert.ok(n > 9 && n < 12, `ten a second: after ${n}`); } const F = new Fuse(dice(3)); for (let t = 0; t < 3; t += 0.08) F.pull(t); assert.ok(F.blown && !F.pull(3.1), 'only once');
});
test('the strings: a slow hand ends the solo as soon as half of it is over', () => {
  for (const gap of [0.4, 0.6, 0.9]) { const F = new Fuse(dice(1)); let n = 0, heat = 0; for (let t = 0; t < 3.5; t += gap) { assert.ok(!F.pull(t), 'never in the first half'); n++; const h = F.heat(t); assert.ok(h >= heat - 0.15); heat = h; } while (n < ENOUGH) { assert.ok(!F.pull(3.5 + n * gap, true)); n++; } assert.ok(heat > 0.4, `it is announced: ${heat}`); assert.ok(F.pull(9, true)); }
  for (const seat of [0, 1]) { const from = seat ? 96 : 112, M = match(null, { seat, until: 126, press: (G, b) => { const n = Math.floor((b - from) / 1.5); if (b > from + 0.5 && b < from + 12 && n !== G.n) { G.n = n; G.press(K[n % 4]); } } }), l = M.sent.filter((e) => e.k === 'pull' && e.m === 5); assert.equal(l.length, 1, 'a tap every beat and a half is enough'); assert.ok(l[0].at >= from + 8 && l[0].at < from + 13, `at beat ${l[0].at}`); }
  const Z = match(null, { until: 126 }); assert.ok(!Z.sent.some((e) => e.k === 'pull' && e.m < 4 || e.m === 5), 'and nobody who does nothing');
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
const fill = (m, i, ms, from = 0, q = 3) => { let n = from; for (; m.p[i].charge < 1; n++) { to(m.t0 + m.s.chart[n][0] * ms); m.event(i, { k: 'g', i: n, q }); } return n; }, later = (m) => m.p.forEach((p) => { p.full = 1; p.had = ['bighead']; }); // later: the present is gone already
test('the first super is a present: with the second card, whatever became of it, and it is the big head by beat 24', () => {
  for (const song of [0, 5, 11]) for (const i of [0, 1]) for (const q of [0, 3]) for (const bot of [false, true]) { fresh(); const { m, out, ms } = court(song), at = (x) => (x.at - m.t0) / ms; if (bot) m.bot(i); m.setReady(0); m.setReady(1); m.s.chart.slice(0, 6).forEach(([b], n) => { to(m.t0 + b * ms + 370); m.event(i, { k: 'g', i: n, q }); }); to(m.t0 + 30 * ms); const g = out.filter((x) => x.k === 'g'), s = out.filter((x) => x.k === 'super'); assert.ok(g[0].charge < 1 && g[GIFT.card].charge === 1 && g[GIFT.card].fx === 'bighead', 'the button knows which one'); assert.equal(g[0].fx, undefined); assert.equal(s.length, 1); assert.equal(s[0].fx, 'bighead'); assert.ok(at(s[0]) > 18 && at(s[0]) < 24, `beat ${at(s[0])}`); m.stop(); }
});
test('the button tells the truth about which super is loaded, and none comes twice running', () => {
  for (let s = 1; s < 12; s++) { fresh(); const random = Math.random; Math.random = dice(s); const { m, out, ms } = court(3); m.setReady(0); m.setReady(1); m.s.chart.forEach(([b], n) => { to(m.t0 + b * ms); m.event(0, { k: 'g', i: n, q: 3 }); if (m.p[0].charge >= 1) m.event(0, { k: 'super' }); }); Math.random = random; const l = out.filter((x) => x.k === 'super').map((x) => x.fx), told = out.filter((x) => x.k === 'g' && x.charge >= 1).map((x) => x.fx); assert.deepEqual(l, told); assert.ok(l.length > 5 && l.every((x, i) => x !== l[i - 1]), l.join(' ')); assert.equal(new Set(l.slice(0, 4)).size, 4, 'all four before one comes again'); m.stop(); }
});
test('in the robot’s solo you hold the strings: its points come from your pulls, an old page leaves them to the dice, and nobody pulls a person', (t) => {
  const random = Math.random; t.after(() => { Math.random = random; }); const solo = (pull, bot = true) => { fresh(); Math.random = dice(7); let R = null; const c = court(4, (m, i, x) => { if (i) bot ? R?.hear(structuredClone(x)) : heard.push(x); }), heard = []; if (bot) R = new Robot(c.m); else c.m.setReady(1); c.m.setReady(0); for (let b = 90; b < 130; b += 0.25) { to(c.m.t0 + b * c.ms); pull?.(b, (m) => c.m.event(0, { k: 'pull', m })); } R?.stop(); c.m.stop(); return { pts: c.out.filter((x) => x.k === 'f' && x.who === 1).map((x) => x.pts), heard }; }, sum = (l) => l.reduce((a, b) => a + b, 0);
  const old = solo(null).pts, idle = solo((b, p) => b === 112 && p(4)).pts, slow = solo((b, p) => { if (b === 112) p(4); if (b > 112 && b < 125 && b % 1 === 0.25) p(1); }).pts, fast = solo((b, p) => { if (b === 112) p(4); if (b > 112 && b < 125) p(2); }).pts, broken = solo((b, p) => { if (b === 112) p(4); if (b > 112 && b < 116) p(2); if (b === 116) p(5); }).pts;
  assert.equal(old.length, 16); assert.ok(sum(old) > 1400, `dice: ${sum(old)}`); assert.equal(sum(idle), 0, 'nobody pulls'); assert.ok(sum(slow) > 1000 && sum(fast) > sum(slow), `${sum(slow)} and ${sum(fast)}`); assert.ok(broken.slice(0, 4).every((p) => p > 100) && broken.slice(4).every((p) => p === 0), 'after its end it earns nothing'); assert.ok(!solo((b, p) => p(1), false).heard.some((x) => x.k === 'pull'), 'a person never hears of it'); assert.equal(solo((b, p) => b < 111 && p(1)).pts.join(), old.join(), 'and not before its solo');
});
test('a full super goes off by itself after eight seconds, for both seats alike, and only once', () => {
  for (const i of [0, 1]) { fresh(); const { m, out, ms } = court(0), sup = () => out.filter((x) => x.k === 'super'); m.setReady(0); m.setReady(1); later(m); fill(m, i, ms); const t = clock.now; to(t + SUPER_WAIT - 50); assert.equal(sup().length, 0); to(t + SUPER_WAIT + 50); assert.deepEqual(sup().map((x) => x.who), [i]); to(t + 3 * SUPER_WAIT); assert.equal(sup().length, 1); m.stop(); }
  fresh(); const { m, out, ms } = court(0); m.setReady(0); m.setReady(1); later(m); let n = fill(m, 0, ms); to(clock.now + 6000); m.event(0, { k: 'super' }); while (m.s.chart[n][0] * ms + m.t0 < clock.now) n++; fill(m, 0, ms, n); const t = clock.now; to(t + SUPER_WAIT - 50); assert.equal(out.filter((x) => x.k === 'super').length, 1, 'the clock of the first one does not set off the second'); m.stop();
});
test('nobody takes a full super home: the last card sets it off, and it counts', () => {
  for (const i of [0, 1]) { fresh(); const { m, out, ms } = court(3), last = m.game && SONGS[3].chart.length - 1; m.setReady(0); m.setReady(1); later(m); m.p[i].charge = 0.9; to(m.t0 + 158 * ms + 300); m.event(i, { k: 'g', i: last, q: 3 }); const before = m.p[i].score; to(m.t0 + (END + 1) * ms); assert.equal(m.p[i].score, before + 500); const end = out.find((x) => x.t === 'end'), s = out.find((x) => x.k === 'super'); assert.ok(s.at < end.at - 500, 'seen before the result'); assert.equal(end.scores[i], before + 500); }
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
function match(body, { song = 16, seat = 0, until = END, press = null, bot = true, calm = false, stay = false, rival = null, worn } = {}) {
  fresh(); const look = cleanProfile({}).look, W = new Proxy({ scene: { add() {}, remove() {} }, cam: { position: { distanceTo: () => 9 } }, look: {}, project: () => [0, 0], portrait: () => new El(), tall: true, calm, confetti: { emit() {} }, calmStage: (v) => stage.push([G ? G.beat : -99, +v]), topple: (x, reach) => tops.push([G.beat, reach]) }, { get: (t, k) => (k in t ? t[k] : () => {}) }), T = { state: 'on', video: { videoWidth: 640, videoHeight: 480 }, act: [0, 0, 0], fore: [true, true], arm: () => 0, see: '', ok: false, lm: null, pose: movePose('scare'), t: 0 }, said = [], sent = [], words = [], seen = [], notes = [], told = [], stage = [], tops = [], falls = [], poses = [], noise = []; let G = null;
  const c = court(song, (m, i, x) => { if (i === seat) G.msg(structuredClone(x)); }), app = { world: W, worn, profile: { look }, hud: new El(), plate: () => '', tracker: T, seat, audio: new Proxy({}, { get: (t, k) => (k === 'levels' ? () => [0, 0, 0, 0] : (n) => { if (k === 'fx' || k === 'toy' || k === 'say') noise.push([G?.beat, n]); return 0; }) }), closeVersus() {}, pop() {} };
  G = new DanceGame(app, { song, rival: rival || { look }, link: { bot, now: () => clock.now, send: (m) => { if (m.t === 'pose') poses.push([G.beat, m.m]); if (m.t === 'ev') { sent.push({ ...m.e, at: (clock.now - c.m.t0) / c.ms }); c.m.event(seat, m.e); } } } }); const say = G.say; G.say = (t, ...a) => { said.push([G.beat, t]); say.call(G, t, ...a); }; const note = G.note, tell = G.tell; G.note = (t, ...a) => { notes.push([G.beat, t]); note.call(G, t, ...a); }; G.tell = (i, t, ...a) => { told.push([G.beat, i, t]); tell.call(G, i, t, ...a); }; G.fall.forEach((f, i) => { const start = f.start; f.start = (k, secs) => { falls.push([G.beat, i, k, secs]); start.call(f, k, secs); }; }); c.m.setReady(0); c.m.setReady(1); const lane = G.parade.update; G.parade.update = (b, on, next, big, solo, soon) => { seen.push({ b, on, next, big, solo, soon }); lane.call(G.parade, b, on, next, big, solo, soon); };
  for (let t = -1; t * 1000 / c.ms < until; t += 1 / 40) { to(c.m.t0 + t * 1000); const s = body?.(t, c.ms / 1000); Object.assign(T, { see: s ? s.see || 'body' : '', ok: !!s && !s.see, lm: s?.lm || null, pose: s?.pose || T.pose, t: s ? Math.floor(t * 20) * 50 : T.t }); press?.(G, t * 1000 / c.ms); G.update(1 / 40); const w = (G.$.charge.lastElementChild.innerHTML || '').replace(/<svg.*<\/svg>|<[^>]*>/g, ''); if (w !== words.at(-1)?.[1]) words.push([G.beat, w]); } if (!stay) c.m.stop(); return { ...c, G, said, sent, words, seen, notes, told, stage, tops, falls, poses, noise };
}
const REST = person({ up: [20, 15, 20, 15] }), dancer = (late, extra = () => ({})) => (t, s) => { let k = 'scare'; for (const [b, m] of SONGS[16].chart) if (t > b * s + late) k = m; return { pose: movePose(k), lm: REST, ...extra(t / s) }; };
test('in the match: late poses score, every solo beat is sent, the final is announced four beats early with its card', () => {
  const M = match(dancer(0.6)); assert.ok(M.told.filter(([, i, t]) => !i && /^Phew!/.test(t)).length > 40); const g = M.sent.filter((e) => e.k === 'g'); assert.equal(g.length, SONGS[16].chart.length); assert.ok(g.filter((e) => e.q === 1 && e.l).length > 40, JSON.stringify(g.map((e) => e.q))); const C = SONGS[16].chart; assert.deepEqual(g.filter((e) => e.q > 1).map((e) => [C[e.i - 1]?.[1], C[e.i][1]]).filter(([a, b]) => matchPose(movePose(a), b) < 0.62), [], 'better than OK only where the move before was nearly the same'); assert.equal(M.sent.filter((e) => e.k === 'f').length, 16);
  const at = (re) => M.notes.find(([, s]) => re.test(s))?.[0]; assert.ok(Math.abs(at(/solo next/) - 92) < 0.3, 'the solo'); assert.ok(Math.abs(at(/Double points next/) - 124) < 0.3, 'the final'); assert.ok(M.seen.filter((x) => x.b > 124.1 && x.b < 127.9).every((x) => x.on && x.big === SONGS[16].chart.findIndex(([b]) => b === 128)), 'its first card can be seen'); assert.ok(M.seen.some((x) => x.b < 95 && x.solo > 0) && M.seen.some((x) => x.solo < -8)); assert.ok(M.seen.some((x) => x.big === x.next + 1), 'the next card does not wait for the judge');
});
test('the super button speaks to the way you play, and hands up sets it off', () => {
  const away = match(dancer(0.05, (b) => (b > 60 && b < 75 ? { see: 'arm', lm: null } : {})), { until: 76 }); assert.ok(away.words.every(([, w]) => !/Space|Tap/.test(w)), JSON.stringify(away.words)); assert.ok(away.words.some(([, w]) => w === 'Hands up!'));
  const keys = match(null, { until: 90, press: (G) => { const c = G.cards[G.J.i]; if (c && G.beat > c.b) G.press(c.k); } }); assert.ok(keys.words.some(([, w]) => w === 'Space!'), JSON.stringify(keys.words)); assert.ok(!keys.words.some(([, w]) => /Hand/.test(w)));
  let full = 0; const up = match(dancer(0.05, () => ({})), { until: 60 }); full = up.words.find(([, w]) => w === 'Hands up!')?.[0]; assert.ok(full >= 16 && full < 17.5, `it is there with the second card: ${full}`); const M = match(dancer(0.05, (b) => (b > full + 1 ? { lm: person({ up: BENT }) } : {})), { until: full + 4 }), s = M.out.find((x) => x.k === 'super'); assert.ok(s && (s.at - M.m.t0) / M.ms - full < 2.2, 'a second is enough');
  const one = match(dancer(0.05, () => ({ lm: person({ up: [20, 15, 20, 15], gone: [14, 16] }) })), { until: 60 }); assert.ok(one.words.some(([, w]) => w === 'Hand up!'), 'one arm is asked for one hand');
});
test('a key pressed a little early for the first card of the final counts for the card, not for the solo', () => {
  for (const seat of [0, 1]) { const M = match(null, { seat, until: 130, press: (G, b) => { if (b > 127.8 && !G.did) { G.did = true; G.press(G.cards[G.J.i].k); } } }), i = SONGS[16].chart.findIndex(([b]) => b === 128); assert.ok(M.sent.find((e) => e.i === i)?.q >= 2, `seat ${seat}`); }
});
test('a miss in a fast part is short, because the mirror has to be up again', () => {
  const M = match(null, { until: 1 }), secs = () => M.G.fall[0].secs; M.G.app.tracker.see = 'body'; M.G.react(0, 0, 0.1); const a = secs(); M.G.react(0, 0, 1.5); assert.ok(a < 0.5 && secs() > 0.7, `${a} and ${secs()}`);
});
const K = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'], player = (f) => { let i = -1; return (G) => { const c = G.cards[G.J.i]; if (c && c.i !== i && G.J.lit(G.time()) && f(G, c)) i = c.i; }; }, wrong = (c) => K[(K.indexOf(c.k) + 1) % 4];
test('tapping as soon as the button lights up lands every single card, and nobody falls', () => {
  for (const song of [0, 11]) { const M = match(null, { song, press: player((G, c) => (G.press(c.k), true)) }), g = M.sent.filter((e) => e.k === 'g'), C = SONGS[song].chart; assert.equal(g.length, C.length); assert.ok(g.every((e) => e.q === 1 && !e.l), JSON.stringify(g.map((e) => e.q))); assert.ok(g.every((e) => Math.abs(e.at - C[e.i][0]) < 0.1), 'and on the beat'); assert.deepEqual(M.falls.filter(([b, i, k]) => !i && k !== 'spin' && b < 158.5), [], 'nobody falls'); assert.equal(M.falls.filter(([b, i]) => !i && b > 158.5).length, 1, 'only after the last one, together with everybody'); }
});
test('tapping a card as soon as it is the big one lands every single card as well', () => {
  for (const seat of [0, 1]) { let i = -1; const word = [], M = match(null, { seat, song: 11, press: (G) => { const c = G.cards[G.J.i]; if (c && c.i !== i && G.parade.bare === false) { i = c.i; if (!G.J.lit(G.time())) word.push(c.i); G.press(c.k); } } }), g = M.sent.filter((e) => e.k === 'g'), C = SONGS[11].chart; assert.ok(word.length > 8 && word.includes(0) && word.includes(C.findIndex(([b]) => b === 128)), `many of them long before the light, the first of the final too: ${word}`); assert.equal(g.length, C.length); assert.ok(g.every((e) => e.q >= 1), JSON.stringify(g.map((e) => e.q))); assert.deepEqual(M.falls.filter(([b, n]) => !n && b < 158.5 && !(b > 96 && b < 128)).map((f) => f[2]).filter((k) => k !== 'spin'), [], 'nobody falls'); assert.ok(M.seen.some((x) => x.soon), 'and the card says so at once'); }
});
test('taps without a card are dancing, and the robot does the same thing a moment later', () => {
  const M = match(null, { until: 9, press: (G, b) => { if (b > 2 && !G.did) { G.did = true; G.press('ArrowUp'); G.tapped = G.av[0].target; } if (b > 2.05 && b < 2.1) G.mine = [...G.keyPose.p]; if (G.did && !G.his && clock.now - G.tapAt > 420) G.his = [...G.av[1].target]; } }); assert.equal(M.sent.filter((e) => e.k === 'g').length, 0); const d = M.G.mine.slice(0, 12).reduce((s, v, i) => s + Math.abs(v - M.G.his[i]), 0); assert.ok(d < 1.5, `as good as the same pose: ${d}`); assert.equal(M.falls.length, 0);
  const P = match(null, { until: 9, bot: false, press: (G, b) => { if (b > 2 && !G.did) { G.did = true; G.press('ArrowUp'); } } }); assert.ok(P.poses.some(([, m]) => m > 0), 'a person is told');
});
test('whoever taps fast is followed just as fast', () => {
  for (const gap of [700, 350, 250, 180, 120]) { let last = 0, taps = 0, hops = 0; match(null, { until: 11, press: (G, b) => { if (!G.seen_) { G.seen_ = true; G.invite = () => {}; const f = G.av[1].hop; G.av[1].hop = function (v) { hops++; return f.call(this, v); }; } if (b > 1 && b < 9 && clock.now - last >= gap) { last = clock.now; taps++; G.press(K[taps % 3]); } } }); assert.ok(taps > 5 && Math.abs(hops - taps) <= 1, `a tap every ${gap} ms: ${taps} of yours, ${hops} of its`); }
});
test('falls go towards the middle, two of them at once meet, and the crowd joins in', () => {
  const M = match(null, { until: 47, press: player((G, c) => (G.press(wrong(c)), true)) }), mine = M.falls.filter(([, i]) => !i); assert.ok(mine.length > 7); assert.equal(new Set(mine.slice(0, 6).map(([, , k]) => k)).size, 6, mine.map((x) => x[2]).join(' ')); assert.equal(M.G.fall[0].side, 1); assert.equal(M.G.fall[1].side, -1); assert.ok(M.tops.length >= mine.length - 1, 'from the second in a row on'); assert.ok(!M.said.some(([b]) => b > 6), `no big word lies on the cards: ${JSON.stringify(M.said)}`); assert.ok(!M.told.some(([, i, t]) => !i && /miss|splat|oops/i.test(t)));
  M.G.fall.forEach((f) => f.stop()); M.G.react(0, 0, 3); M.G.react(1, 0); assert.deepEqual(M.G.fall.map((f) => f.kind), ['bonk', 'bonk']); const C = match(null, { until: 40, calm: true, press: player((G, c) => (G.press(wrong(c)), true)) }); assert.ok(!C.falls.some((f) => f[2] === 'spin'), 'no spinning for people who want less movement');
});
test('nobody does anything: two misses, then everybody sleeps, and one tap wakes them', () => {
  let slept = 0, woke = 0; const M = match(null, { until: 60, press: (G, b) => { if (G.doze.on) slept ||= b; if (b > 40 && !woke) { woke = b; G.press('ArrowUp'); assert.ok(!G.doze.on); } } }), before = M.falls.filter(([b, i]) => !i && b < 40); assert.ok(slept > 17 && slept < 24, `asleep at beat ${slept}`); assert.equal(before.length, 2); assert.equal(M.sent.filter((e) => e.k === 'g' && e.at < 40).length, 7, 'the referee hears of every card'); assert.ok(M.noise.some(([b, n]) => n === 'snore' && b < 40)); assert.ok(M.noise.some(([b, n]) => n === 'cuckoo' && b > 39.5));
});
test('the stage is on while nobody has to read, and quiet while a card is due', () => {
  const at = (M, a, b) => M.stage.filter(([x]) => x > a && x < b).map((x) => x[1]), all = (l, v) => l.length > 5 && l.every((x) => x === v); const M = match(null, { press: player((G, c) => (c.i % 5 === 4 ? (G.press(wrong(c)), true) : (G.press(c.k), true))) });
  assert.ok(all(at(M, 0, 9), 0), 'before the first card'); assert.ok(all(at(M, 50, 63), 1), 'cards are due'); assert.ok(all(at(M, 97, 124), 0), 'both solos'); assert.ok(all(at(M, 159, 162), 0), 'after the last card'); const S = match(null, { press: player((G, c) => (G.press(c.k), true)) }); assert.ok(all(at(S, 66, 94), 0), 'and all the time from ten in a row on'); assert.ok(S.stage.every((x, i) => !i || Math.abs(x[1] - S.stage[i - 1][1]) < 0.1), 'without a jump');
});
test('a rival with a flaw gets the stage at five moments, and nothing else moves him meanwhile', () => {
  const plays = [], put = (G, on = () => false) => { G.show = { play: (k, how = {}) => { plays.push([G.beat, k, how.hit && (how.hit - G.t0) * G.S.bpm / 60000]); return true; }, tick: () => on(G), stop: (s) => plays.push([G.beat, 'stop', s]), get busy() { return on(G); }, dispose: () => plays.push([0, 'dispose']) }; }; let moved = 0, lay = 0;
  const M = match(null, { until: 60, press: (G, b) => { if (!G.show) { put(G, () => G.beat > 5 && G.beat < 6); G.msg({ t: 'start', at: G.t0 }); const set = G.av[1].setPose; G.av[1].setPose = function (p) { if (G.beat > 5.1 && G.beat < 5.9) moved++; set.call(this, p); }; } if (b > 5.2 && !G.lay_) { G.lay_ = true; G.fall[1].start('squash', 9); } if (b > 5.3 && b < 5.9 && G.fall[1].on) lay++; if (b > 13.5 && !G.miss_) { G.miss_ = true; G.msg({ t: 'ev', k: 'g', who: 1, i: 0, q: 0, pts: 0, score: 0, combo: 0, charge: 0 }); } if (b > 40 && !G.did) { G.did = true; G.press('ArrowUp'); } if (b > 50 && !G.told_) { G.told_ = true; const i = G.J.i + 1; G.msg({ t: 'ev', k: 'gag', who: 1, yes: 'trip', i, n: 1 }); G.want_ = G.cards[i].b; } } });
  const first = (k) => plays.find((x) => x[1] === k); assert.ok(Math.abs(first('again')[2]) < 0.01, 'the entrance is over by the first beat'); assert.equal(moved, 0, 'while he belongs to the show nobody else moves him'); assert.ok(first('wait')[0] > 17 && first('wait')[0] < 24, 'as soon as everybody dozes off'); assert.ok(plays.some(([b, k, s]) => k === 'stop' && s === 0.25 && b > 39.9 && b < 41), 'and up again with the first tap');
  assert.ok(plays.some(([b, k, hit]) => k === 'trip' && b > 49.5 && Math.abs(hit - M.G.want_) < 0.01), 'an idea is told beforehand, and the accident falls on its card'); assert.ok(plays.some(([b, k, hit]) => k === 'trip' && Math.abs(hit - b) < 0.2), 'an ordinary miss has its accident now'); assert.equal(M.falls.filter(([b, i]) => i && b > 6).length, 0, 'none of the usual falls while there is a gag for it'); assert.equal(lay, 0, 'and nobody lies about in the middle of a scene'); M.G.fall[1].start('squash', 9); M.G.joke('trip', {}); assert.equal(M.G.fall[1].on, false); assert.equal(M.G.av[1].root.scale.y, 0.95, 'a scene begins with him on his feet, and in his own size'); M.G.dispose(); assert.equal(plays.at(-1)[1], 'dispose');
  for (const win of [0, 1]) { plays.length = 0; const E = match(null, { until: 3, press: (G) => { if (!G.show) put(G); } }); E.G.finish(win); for (let t = 0; t < 2.5; t += 1 / 40) { clock.now += 25; E.G.update(1 / 40); } assert.deepEqual(plays.map((x) => x[1]).filter((k) => /win|lose/.test(k)), [win ? 'win' : 'lose']); }
});
test('he comes on at the start: long, short for a rematch, and not at all when his jokes come too late', async () => {
  const start = async (lead, late = 0) => { const { G } = match(null, { until: 0.5 }), l = []; let here; G.show = { play: (k, { hit }) => { l.push([k, Math.round(hit - clock.now)]); return true; }, tick: () => false, stop() {}, dispose() {}, loaded: new Promise((r) => { here = r; }) }; G.msg({ t: 'start', at: clock.now + lead }); await null; assert.equal(l.length, 0, 'nothing before his jokes are here'); clock.now += late; here(); await G.show.loaded; await null; return l; };
  assert.deepEqual(await start(3800), [['enter', 3800]]); assert.deepEqual(await start(3800, 1500), [['again', 2300]]); assert.deepEqual(await start(2000), [['again', 2000]]); assert.deepEqual(await start(3800, 3500), []);
});
test('somebody asleep in front of a camera only has to move, not to be right, and whoever moves never dozes off', () => {
  const hang = (a, b) => { const p = restPose(); for (const o of [0, 6]) setArm(p, o, a, b); return p; }, wave = (t) => hang(20 + 18 * Math.sin(t * 9), 8 + 30 * Math.sin(t * 9)), seen = [], look = (G, b) => { seen.push([b, G.doze.on]); };
  const from = 50.4, M = match((t, s) => ({ pose: t / s < from ? hang(9, 5) : wave(t), lm: REST }), { until: 52, press: look }); assert.ok(seen.some(([b, on]) => on && b > from - 0.3 && b < from), 'who stands still sleeps'); assert.ok(seen.filter(([b]) => b > from + 0.8).every(([, on]) => !on), 'moving is enough'); assert.equal(M.sent.filter((e) => e.q > 0 && e.at > from - 1).length, 0, 'no card was right'); assert.ok(M.sent.some((e) => e.q > 0) && seen.filter(([b, on]) => on && b < from).length > 400, 'hanging arms are right by accident now and then, and nobody wakes up from that');
  seen.length = 0; match((t) => ({ pose: wave(t), lm: REST }), { until: 80, press: (G, b) => { look(G, b); if (b > 13 && !G.did) { G.did = true; G.press('ArrowUp'); } } }); assert.ok(seen.every(([, on]) => !on), 'and one tap long ago changes nothing about that');
});
test('the balloon super: its height, until the next fall', () => {
  const y = [], low = []; match(null, { until: 14, press: (G, b) => { if (b > 1 && !G.blown_) { G.blown_ = true; G.msg({ t: 'ev', k: 'super', who: 1, fx: 'balloon', score: 0 }); } if (b > 3 && b < 5) y.push(G.av[0].root.position.y); if (b > 6 && !G.fell_) { G.fell_ = true; G.fall[0].start('squash', 2); } if (b > 6.9 && b < 8.5) low.push(G.av[0].root.position.y); } });
  assert.ok(Math.min(...y) > 0.1 && Math.max(...y) < 0.6, `the height is ${Math.min(...y).toFixed(2)} to ${Math.max(...y).toFixed(2)}`); assert.ok(low.length > 5 && Math.max(...low) < 0.05, `and on the floor: ${Math.max(...low).toFixed(2)}`);
});
test('the two bubbles over the heads never lie on each other', () => {
  const { G } = match(null, { until: 5 }), was = globalThis.innerWidth; globalThis.innerWidth = 390; const [me, them] = G.who, at = (d) => +/translate\(([\d.-]+)px/.exec(d.style.transform)[1]; me.offsetWidth = 170; them.offsetWidth = 70; G.wide = [0, 0]; G.hush = [0, 0]; const spots = [[150, 300], [250, 300]]; let n = 0; G.W.project = () => spots[n++ % 2];
  G.tags(clock.now); assert.ok(at(them) - 35 >= at(me) + 85 - 1, `${at(me)} and ${at(them)}`); assert.ok(at(them) + 35 <= 390); spots[1] = [250, 400]; G.tags(clock.now); assert.equal(at(them), 250, 'one above the other is fine'); spots[1] = [250, 300]; G.hush[0] = clock.now + 500; n = 1; G.tags(clock.now); assert.equal(at(them), 250, 'and so is one alone'); globalThis.innerWidth = was;
});
test('no bubble leaves the picture or lies under the round buttons', (t) => {
  const { G } = match(null, { until: 5 }), was = globalThis.innerWidth, all = document.querySelectorAll; t.after(() => { globalThis.innerWidth = was; document.querySelectorAll = all; }); const [me, them] = G.who, at = (d) => +/translate\(([\d.-]+)px/.exec(d.style.transform)[1]; let n = 0, spots;
  document.querySelectorAll = (s) => (/gbar/.test(s) ? [{ getBoundingClientRect: () => ({ left: G.L_, top: 112, bottom: 162, width: 44 }) }] : []); const go = (w, mine, his, p) => { globalThis.innerWidth = w; me.offsetWidth = mine; them.offsetWidth = his; spots = p; n = 0; G.wide = [0, 0]; G.hush = [0, 0]; G.roofAt = 0; G.L_ = w - 106; G.W.project = () => spots[n++ % 2]; G.tags(clock.now); };
  go(320, 230, 60, [[80, 190], [235, 300]]); assert.ok(at(me) - 115 >= 0, 'the first letter can be read'); go(390, 90, 60, [[100, 190], [300, 185]]); assert.ok(at(them) + 30 <= 390 - 106, 'left of the buttons'); assert.equal(G.hush[1], 0); go(390, 90, 60, [[100, 190], [300, 300]]); assert.equal(at(them), 300, 'further down there are none');
  go(320, 200, 70, [[100, 190], [250, 185]]); assert.ok(G.hush[1] > clock.now, 'no room at all: then rather nothing');
});
test('five in a row: what the stage does, and that it costs the robot nothing; a rival and a person stay on their feet', () => {
  const run = (o, show) => { let at = 0; const M = match(null, { until: 40, ...o, press: (G, b) => { if (show) G.show ||= { play: () => false, tick: () => false, stop() {}, dispose() {} }; player((g, c) => (g.press(c.k), true))(G, b); if (G.combo[0] >= 5 && !at) at = b; } }); return { at, M, sits: M.falls.filter(([b, i, k, s]) => i && k === 'sit' && s === 1.1 && Math.abs(b - at) < 0.3) }; };
  const a = run({}); assert.ok(a.at > 10 && a.at < 40); assert.equal(a.sits.length, 1); assert.ok(a.M.stage.some(([b, v]) => b > a.at + 1 && b < a.at + 3 && v === 0), 'the stage is on'); assert.equal(run({ bot: false }).sits.length, 0); assert.equal(run({}, true).sits.length, 0);
});
test('the lesson: the super button can be seen, a miss is not red, and you fall towards the coach', () => {
  const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), css = read('guide.css'), js = read('guide.js'); assert.match(css, /\.guide \.g-hud \.charge\.full\{[^}]*opacity:1/); for (const l of read('dance.css').match(/body:not\(\.cammode\)[^{]*\.dg \.charge\{/g)) assert.match(l, /:not\(\.guiding\)/); assert.match(js, /tumble\(0\.6, false, 1\); this\.oops/); assert.match(js, /if \(this\.game === 'dance'\) \{ this\.word\(word\)/);
});
test('a giant head on a short phone: the bubble moves up to the bar, and if a line stands there it rather says nothing than lie on the face', () => {
  const { G } = match(null, { until: 5 }), low = (d) => +/translate\([\d.-]+px,([\d.-]+)px/.exec(d.style.transform)[1], go = (top, face, note = '') => { G.hush = [0, 0]; G.roofAt = 0; G.$.sect.textContent = note; G.W.project = (v) => [100, v === G.nose ? face : top]; G.tags(clock.now); return G.hush[0] > clock.now ? 'nothing' : low(G.who[0]); }; G.$.tug.parentElement.getBoundingClientRect = () => ({ bottom: 98 });
  assert.equal(go(300, 340), 270, 'usually just above the head'); assert.equal(go(120, 180), 152, 'little room: on the hat, but not lower'); assert.equal(go(120, 180, 'Your solo next!'), 'nothing'); assert.equal(go(210, 250, 'Your solo next!'), 182, 'below the line');
});
test('before the first card a robot begins by itself, with your first card at the end, and stops as soon as you do something', () => {
  const asked = (press, bot = true) => { const l = []; match(null, { until: 11, bot, press: (G, b) => { if (!G.inv) { G.inv = true; const f = G.invite; G.invite = function (...a) { const was = this.copy; f.apply(this, a); if (this.copy && this.copy !== was) l.push([Math.round(a[0]), this.copy.m, this.cards[0].m]); }; } press?.(G, b); } }); return l; };
  const l = asked(null); assert.deepEqual(l.map((x) => x[0]), [2, 4, 6, 8]); assert.equal(l[3][1], l[3][2], 'the last one is the card that is waiting'); assert.ok(asked((G, b) => { if (b > 1.5 && Math.floor(b) !== G.k) { G.k = Math.floor(b); G.press('ArrowUp'); } }).length === 0, 'you lead, it follows'); assert.equal(asked(null, false).length, 0, 'a person does what a person wants');
});
test('in its solo you have the strings on the same four buttons', () => {
  const M = match(null, { until: 134, press: (G, b) => { const n = Math.floor(b * 1.5); if (b > 112.3 && b < 119 && n !== G.n) { G.n = n; G.press(K[n % 4]); } } }), p = M.sent.filter((e) => e.k === 'pull'); assert.equal(p[0].m, 4, 'this page holds them'); assert.ok(p.length > 5 &&  p.slice(1).every((e) => e.m < 4)); assert.ok(!M.G.pulling && !M.G.neck.off, 'let go before the cards come back');
  const B = match(null, { until: 134, press: (G, b) => { if (b > 113 && b < 122) G.press(K[Math.floor(b * 40) % 4]); if (G.neck.off) G.high = Math.max(G.high || 0, G.neck.h); if (b > 128.5 && b < 131) G.back = G.backwards; } }); assert.ok(B.sent.some((e) => e.k === 'pull' && e.m === 5), 'too many'); assert.ok(B.G.high > 1 && B.G.high < 1.9, `not up to the round buttons: ${B.G.high}`); assert.ok(B.G.back && !B.G.backwards && !B.G.neck.off, 'and back, in two steps'); const N = match(null, { until: 126, bot: false, press: (G, b) => { if (b > 113 && b < 114) G.press('ArrowUp'); if (G.came?.[0] > 0.8) G.jumped = b; } }); assert.ok(!N.sent.some((e) => e.k === 'pull')); assert.ok(N.G.jumped > 113, 'a person keeps the solo, but you may jump into the light');
});
test('after the last move: everybody stands again when the winner is called', () => {
  const run = (how, o = {}) => { const at = {}; const M = match(null, { until: 162, press: (G, b) => { how(G, b); for (const x of [158.5, 159.2, 159.9, 161.9]) if (b >= x && !at[x]) at[x] = G.fall.map((f) => f.on); }, ...o }); return { M, at }; }, good = player((G, c) => (G.press(c.k), true));
  for (const bot of [true, false]) { const { M, at } = run(good, { bot }); assert.deepEqual(at[159.2], [true, true], 'both of them'); assert.deepEqual(at[159.9], [true, true], 'whatever the other one still gets for his last move'); assert.deepEqual(at[161.9], [false, false], 'on their feet again'); assert.ok(M.tops.some(([b, r]) => b > 158.5 && b < 159.6 && r > 20), 'and the whole crowd'); assert.equal(M.sent.filter((e) => e.k === 'g').length, SONGS[16].chart.length); }
  const { at } = run((G, b) => { good(G, b); if (b > 158.6) G.press('ArrowUp'); }); assert.deepEqual(at[159.2], [true, true], 'somebody who is still tapping sees it too'); const none = run(() => {}); assert.deepEqual(none.at[159.2], [false, false], 'whoever is asleep sleeps on');
});
test('the end is a secret until the figures tell it', () => {
  const M = match(null, { until: 163, press: (G, b) => { if (b > 146 && b < 158) { assert.equal(G.sc[0].textContent, '???'); assert.equal(G.sc[1].textContent, '???'); } } }); const how = M.G.finish(1); assert.deepEqual([how.words, how.card], [3000, 4600]); assert.ok(!/you/i.test(how.word), `nobody is told that they have lost: ${how.word}`); const step = (ms) => { for (let t = 0; t < ms; t += 25) { to(clock.now + 25); M.G.update(0.025); } }; step(900); assert.ok(!M.G.fall[0].on && !M.G.fall[1].on, 'not yet'); step(1100); assert.ok(M.G.fall[0].on && !M.G.fall[1].on, 'the one who lost'); assert.notEqual(M.G.sc[0].textContent, '???'); step(3000); assert.ok(M.G.fall[0].on, 'and stays there'); assert.ok(M.G.fall[1].on, 'a robot that has won'); M.G.dispose();
  const ends = (has) => { const { G } = match(null, { until: 3 }); G.show = { play: (k) => k === has, tick: () => false, stop() {}, dispose() {} }; G.finish(1); for (let t = 0; t < 4500; t += 25) { to(clock.now + 25); G.update(0.025); } return G.fall.map((f) => f.on); }; assert.deepEqual(ends('win'), [true, false], 'a rival plays his own scene instead'); assert.deepEqual(ends(''), [true, true], 'or the ordinary one if he has none');
  const T = match(null, { until: 162 }); assert.deepEqual(T.G.finish(-1), { words: 3000, card: 4600 }); let skipped = 0; T.G.skip = () => skipped++; T.G.press('ArrowUp'); assert.equal(skipped, 0); for (let t = 0; t < 2600; t += 25) { to(clock.now + 25); T.G.update(0.025); if (t % 200 === 0) T.G.press('ArrowUp'); } assert.equal(skipped, 0, 'somebody who is still tapping from the match does not skip the end by accident'); assert.ok(!T.G.fall.some((f) => f.on), 'nobody lost'); for (let t = 0; t < 700; t += 25) { to(clock.now + 25); T.G.update(0.025); } T.G.press('ArrowUp'); assert.equal(skipped, 1, 'a tap skips the rest');
});
// ---------- the hiccups (src/hic.js) in the real dance ----------
test('the hiccups hang in the dance: news first, just before the picture, before anything is taken away', () => {
  const js = readFileSync(new URL('../src/dance.js', import.meta.url), 'utf8'); assert.match(js, /\n {2}msg\(m\) \{\s*hic\.hear\(this, 'dance', m\);/); assert.match(js, /this\.camera\(sec, solo\);[^\n]*\s*hic\.draw\(this, dt\);\s*W\.update\(dt,[^;]*;\s*this\.tags\(now\);/); assert.match(js, /\n {2}dispose\(\) \{\s*hic\.end\(this\);/); assert.equal(js.match(/hic\.(hear|draw|end)\(/g).length, 3);
});
/** A real dance with one hiccup, from its breath to its end. looks: what the two wear, each: after every picture. */
async function silly(id, { from = 60, to: end = 95, looks = [{}, {}], press, each, bot = true, rival = null } = {}) {
  const THREE = await import('three'), { Hic } = await import('../src/hic.js'), rules = await import('../src/hic/dance.js'), heads = await import('../src/hic/heads.js'), { cleanProfile } = await import('../shared/catalog.js'), M = match(null, { until: from, bot, rival, stay: true, press: player((g, x) => (g.press(x.k), true)) }), { G } = M, c = M, base = cleanProfile({}).look;
  const cam = Object.assign(new THREE.PerspectiveCamera(42, 0.5, 0.1, 99)); cam.position.set(0, 2, 9); cam.updateMatrixWorld(); const hush = [], W = G.W; Object.assign(W, { cam, look: new THREE.Vector3(), camPos: cam.position, shake: 0, sparks: { emit() {} }, project: (v) => [195 + v.x * 60, 600 - v.y * 90], r: { domElement: { after() {} } } }); W.scene.traverseVisible = () => {};
  G.app.audio = new Proxy(G.app.audio, { get: (t, k) => (k === 'hush' ? (on) => hush.push([G.beat, on]) : t[k]) }); if (!rival) G.av.forEach((a, i) => { a.setLook({ ...base, ...looks[i] }); a.sticker('#fff', 0.05); }); G.mixed = false; G.fall.forEach((f) => f.stop());
  const h = (G.hic = new Hic(G, 'dance')), f = (id === 'heads' ? heads : rules)[id]; Object.assign(h, { id, start: c.m.t0, gag: f, when: rules.when, tick: rules.tick, word() {}, photo() {} }); h.page = (at) => performance.now() + at - clock.now; f.ready?.(h);
  while (G.beat < end) { to(clock.now + 25); press?.(G); W.scene.onAfterRender = undefined; G.update(1 / 40); await null; each?.(G, h); } c.m.stop(); return { ...M, h, hush, THREE };
}
test('five in a row at the moment of the hiccup', async () => {
  let up = 0, sat = 0; await silly('trampoline', { from: 62, to: 72, press: (G) => { if (G.hic.busy && !G.did) { G.did = true; const n = G.fall[1].on; G.streak(5, clock.now / 1000); if (!n && G.fall[1].on) sat++; up++; } } }); assert.equal(up, 1); assert.equal(sat, 0); const { G } = await silly('trampoline', { from: 62, to: 62.2 }); G.hic = null; G.streak(5, clock.now / 1000); assert.equal(G.fall[1].kind, 'sit', 'at any other time as ever');
});
test('a hiccup wakes everybody, and where everybody sleeps the music stays low', async () => {
  let slept = 0, woke = false; const { hush, G } = await silly('trampoline', { from: 62, to: 66, each: (g, h) => { if (h.step === 1 && !slept) { slept = g.beat; g.doze.on = true; } if (h.step === 2 || h.step === 3) woke ||= !g.doze.on; } }); assert.ok(slept > 60); assert.ok(woke, 'nobody sleeps through this'); assert.equal(hush.at(-1)[1], false, 'and the music is back'); G.doze.on = true; G.hic.mute(false); assert.equal(hush.at(-1)[1], true);
});
test('hats: a name goes by the hat that is really there, also after a hiccup', async () => {
  for (const mixed of [false, true]) { let n = 0; const { G, h } = await silly('heads', { to: 99, looks: [{ hat: 1 }, { hat: 9 }], press: (g) => { if (mixed && !g.did) { g.did = true; g.hats(true); g.fall.forEach((f) => f.stop()); } }, each: (g, x) => {
    if (x.step < 9 || x.u < 1.5) return; n++; } }); const own = (i) => [0, 1].find((k) => G.av[k].head.children[0] === G.av[i].hat.parent); assert.ok(n > 20); assert.equal(G.traded, true); const loans = []; h.loan.put = (o) => loans.push(o); const where = []; h.gag.stay({ ...h, g: G, av: G.av, s: h.s, calm: true, seen: () => true, loan: { take: (o) => o, put: (o, m) => { const p = [m.elements[12], m.elements[13], m.elements[14]]; where.push(G.av.map((a) => a.head.getWorldPosition(G.peak).distanceTo({ x: p[0], y: p[1], z: p[2] }))); } } }, 1, 3);
    for (const i of [0, 1]) { const seen = where[i][0] < where[i][1] ? 0 : 1; assert.equal(seen, 1 - own(i), `hat ${i} is on the other head`); } G.dispose(); assert.equal(G.crown, null); }
});
test('heads: no names, but how good a move was is said, above the head that is there now', async () => {
  let words = 0, high = 0; await silly('heads', { from: 62, to: 90, press: player((g, x) => (g.press(x.k), true)), each: (g, h) => { if (h.step !== 4 || h.t < 1.3) return; for (const i of [0, 1]) assert.equal(g.who[i].style.visibility === 'hidden', !g.saying[i]); if (!g.saying[0]) return; words++; assert.equal(g.crown[0].a, g.av[1]); if (Math.abs(g.crown[0].m.elements[12] - g.av[0].root.position.x) < 0.6) high++; } }); assert.ok(words > 20, `${words}`); assert.ok(high > words * 0.9);
});
test('trampoline: a word over a head never climbs into the bar, and it is over in his solo', async () => {
  let n = 0, still = 0, was = 0; await silly('trampoline', { from: 62, to: 126, press: (g) => { if (!g.did && g.beat > 80) { g.did = true; g.$.tug.parentElement.getBoundingClientRect = () => ({ bottom: 330 }); g.roofAt = 0; } }, each: (g, h) => { const up = -parseFloat(g.who[0].style.translate?.split(' ')[1] || 0); if (h.step === 4) { n++; assert.ok(up <= was + 0.1, `${up} of ${was}`); } was = g.who[0].room; /* as the last picture left it */ if (g.beat > 116 && g.beat < 124) { still++; assert.ok(g.puppet.on); assert.ok(h.s.own > 0.98); } } }); assert.ok(n > 100); assert.ok(still > 50);
});
test('in the final the end of an early solo comes first', async () => {
  const { landing, FINAL } = await import('../src/hic/dance.js'), at = async (off) => { let lands = 0; await silly('trampoline', { from: 118, to: 140, press: (g) => { if (!g.did) { g.did = true; g.hic.worked = 90; g.hic.when = () => {}; if (off) { g.neck.spring(1); } } }, each: (g, h) => { if (h.step === 1) { lands = h.lands; if (off) assert.ok(!g.backwards && !g.neck.off); } } }); return lands; }; assert.equal(landing(90), FINAL); assert.equal(await at(false), FINAL); assert.equal(await at(true), FINAL + 6);
});
test('trampoline: one jump at a time', async () => {
  let own = 0, most = 0, high = 0; await silly('trampoline', { from: 62, to: 90, press: (g) => { if (g.hic.step === 4 && !g.av[0].air) g.av[0].hop(4.6); }, each: (g, h) => { if (h.step !== 4) return; const up = -parseFloat(g.who[0].style.translate?.split(' ')[1] || 0); if (g.av[0].air > 0.4) { own++; most = Math.max(most, up); } else high = Math.max(high, up); } }); assert.ok(own > 100); assert.ok(most < 1, `${most}`); assert.ok(high > 5, `${high}`);
});
test('somebody leaves in the middle: the music may play on, but nothing more is announced over the result', () => {
  const { G, notes, said, sent } = match(null, { until: 80, bot: false, stay: true }), n = [notes.length, said.length, sent.length], kicks = G.sec; G.finish(0); for (let t = 0; t < 50000; t += 25) { to(clock.now + 25); G.update(0.025); } assert.ok(G.beat > 160); assert.deepEqual([notes.length, said.length, sent.length], n); assert.equal(G.sec, kicks); G.dispose();
});
test('somebody who is ahead leaves, and there is no result: no winner is shown, nobody falls, no solo card, and the numbers stay', () => {
  const { G, noise, falls, seen } = match(null, { until: 80, bot: false, stay: true }); G.fall.forEach((f) => f.stop()); G.over = true; const n = [noise.length, falls.length], from = seen.length; for (let t = 0; t < 50000; t += 25) { to(clock.now + 25); G.update(0.025); } assert.ok(G.beat > 160); assert.equal(falls.length, n[1]); assert.ok(!noise.slice(n[0]).some(([, x]) => ['fanfare', 'cheer', 'note', 'flap'].includes(x))); assert.ok(!G.open && !G.hidden); assert.ok(seen.slice(from).every((x) => !x.on && x.solo === null)); G.dispose();
});

// ---------- the six rivals (src/rivals.js, src/gags.js) in the real dance ----------
const { ORDER, rivalProfile, rivalOf } = await import('../shared/rivals.js'), { fetchGags } = await import('../src/gags.js'), wait = async () => { for (let i = 0; i < 6; i++) await null; };
/** A real dance against one of the six, from his entrance on, with a real camera. go(ms, each) lets time pass. */
async function one(id, { calm = false, worn, press, until = -0.5 } = {}) {
  const piles = await fetchGags(id), M = match(null, { until: until < 0 ? 0.5 : until, calm, worn, press, rival: rivalProfile(id), stay: true }), { G } = M, cam = Object.assign(new THREE.PerspectiveCamera(42, 0.5, 0.1, 99)); cam.position.set(0, 2, 9); cam.updateMatrixWorld();
  Object.assign(G.W, { cam, look: new THREE.Vector3(), camPos: cam.position, shake: 0, sparks: { emit() {} }, project: (v) => [195 + v.x * 60, 600 - v.y * 90] }); await wait(); const plays = [], play = G.show.play; G.show.play = function (k, how) { const g = play.call(this, k, how); plays.push([k, !!g]); return g; };
  const go = (ms, each) => { for (let t = 0; t < ms; t += 25) { to(clock.now + 25); G.update(0.025); each?.(G); for (const a of G.av) assert.ok([...a.root.position.toArray(), ...a.root.scale.toArray()].every(Number.isFinite), `${id} is somewhere`); } }; return { ...M, piles, plays, go };
}
test('each of the six comes on in his own way, is himself, and stands on his spot when the cards come', async () => {
  for (const id of ORDER) for (const calm of [false, true]) {
    const { G, plays, go, piles, c } = await one(id, { calm }); assert.equal(G.six, id); assert.ok(piles.enter.length && piles.wait.length && piles.win.length && piles.lose.length); assert.equal(G.show.rival.id, id); assert.deepEqual(G.looks[1].species === rivalProfile(id).look.species, id !== 'copycat' || G.looks[0].species === rivalProfile(id).look.species);
    G.msg({ t: 'start', at: clock.now + 3800 }); await wait(); let named = 0, busy = 0; go(3000, (g) => { if (g.show.busy) { busy++; if (!g.who[1].off) named++; } }); assert.deepEqual(plays[0], ['enter', true], id); assert.ok(busy > 40, `${id}: ${busy}`); assert.equal(named, 0, 'no name over a scene of his'); go(3000); assert.equal(G.show.busy, false); assert.ok(!G.who[1].off, 'and now it is there'); G.dispose();
  }
});
test('one of the six who misses a card falls over like everybody else, because his jokes about a miss need a ball', async () => {
  for (const id of ORDER) { const { G, plays, falls, go } = await one(id); go(1500); const n = falls.length; G.react(1, 0); assert.equal(falls.length, n + 1, id); assert.ok(G.fall[1].on); assert.ok(!plays.some(([k]) => k === 'trip')); assert.equal(G.joke('trip', {}), false); G.dispose(); }
});
test('he waits, wins and loses in his own way, the result card leaves time for it, and a stranger gets none of that', async () => {
  for (const id of ORDER) for (const win of [0, 1]) { const { G, plays, go } = await one(id); go(1000); const how = G.finish(win); assert.equal(how.card, 5200); go(5200); assert.deepEqual(plays.filter(([k]) => /win|lose/.test(k)), [[win ? 'win' : 'lose', true]], id); G.dispose(); }
  const W = await one('dozy'); W.go(1000); assert.ok(W.G.joke('wait')); W.go(500); assert.ok(W.G.show.busy); assert.ok(!W.G.fall[1].on); W.G.dispose();
  for (const bot of [true, false]) { const { G } = match(null, { until: 1, bot }); assert.equal(G.six, ''); assert.equal(G.show, undefined); G.dispose(); } const P = match(null, { until: 1, bot: false, rival: rivalProfile('flump') }); assert.equal(P.G.six, '', 'a person is never one of the six'); P.G.dispose();
});
test('what sticks to him in one game is still there in the next one', async () => {
  const worn = { clonk: ['cone', 'nobody', 'ball'] }, { G } = await one('clonk', { worn }), on = [...G.show.rival.worn]; assert.ok(on.length >= 1 && on.every((k) => worn.clonk.includes(k)), on.join()); G.dispose(); assert.deepEqual(G.app.worn.clonk, on);
  const { G: F } = await one('flump'); F.dispose(); assert.deepEqual(F.app.worn, { flump: [] });
});
test('a whole dance against each of the six: strings, solos and the final, and he is whole afterwards', async () => {
  for (const id of ORDER) { const { G, go, m } = await one(id, { until: 90 }); G.app.worn = {}; let strings = 0, i = 0; go(33000, (g) => { if (g.pulling) strings++; if (g.beat > 112.3 && g.beat < 119 && ++i % 12 === 0) g.press(K[(i / 12) % 4]); }); m.stop(); assert.ok(strings > 20, `${id} has his solo`); assert.ok(G.beat > 140); G.finish(0); go(5000); assert.equal(G.av[1].root.visible, true); G.dispose(); }
});
test('every hiccup with every one of the six: it comes, it goes, and he is whole afterwards', async () => {
  for (const id of ORDER) for (const hic of ['heads', 'ducklings', 'trampoline']) {
    let seen = 0, home; const { G, h } = await silly(hic, { from: 60, to: 97, rival: rivalProfile(id), press: (g) => { home ||= g.show.rival.prop?.parent || 1; }, each: (g, x) => { if (x.step === 4) seen++; } });
    assert.ok(seen > 60, `${id}, ${hic}: ${seen}`); assert.equal(h.step, 9, `${id}, ${hic}`); if (G.show.rival.prop) assert.equal(G.show.rival.prop.parent, home, `${id}, ${hic}`); assert.equal(rivalOf(G.rivalP), id); G.dispose();
  }
});
