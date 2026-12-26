// The first minutes at the haunted funfair: the short evening, the robot friend, the duel, and how little the screen says meanwhile.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena, EVENING, GIFT, KINDS, KNOWS, LATE, RIVAL, SHORT, SPLATS, aimOf } from '../shared/arena.js';
import { BODY, DUEL, GUNS, STARTS, blocked, clear } from '../shared/fair.js';
import { POST, QUEUE, depth, lap, lost, post, room } from '../shared/arenafriend.js';
import { GAZE, Gaze, LIE, cornerOf, roomBehind, wrap, yawTo } from '../src/arenaeye.js';
import { FEW, Few, TRIP, beat, cross, crowned, flee, glad, guests, lift, shove, shoves, slip, tipped, trip, vain } from '../src/arenashow.js';
import { restPose } from '../shared/pose.js';

const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/**
 * A match as it really begins, with a clock that only moves when we say so. says: what each of the two says with the first step (which evening it is, see EVENING), 'bot' for the robot, null for a page from before that knows nothing about it.
 */
function night({ says = [0, 'bot'], game = 'zombies', seed = 7, had = [] } = {}) {
  let t = 1000; const log = [], when = [], due = []; const a = new Arena({ game, day: new Date(2026, 5, 1), now: () => t, rand: dice(seed), send: (i, m) => { if (!i && m.k !== 's') { log.push(m); when.push(a.T || 0); } } });
  for (const q of a.timers) clearTimeout(q); a.timers.clear(); a.after = (ms, fn) => { due.push([t + ms, fn]); }; a.started = true; says.forEach((n, i) => { if (n === 'bot') return a.bot(i); a.event(i, { k: 'm', ...(n === null ? {} : { v: KNOWS, n }), had: had[i] }); }); a.live = true; a.evening(); a.fresh(); a.next = a.duel ? 0 : 0.4; if (a.duel) for (const p of a.p) p.safe = 2;
  const s = { a, log, when, p: a.p[0], q: a.p[1], get t() { return t; }, had: (k) => log.filter((m) => m.k === k), tick(n = 1, each) { while (n-- > 0 && !a.over) { t += 100; for (let i = 0; i < due.length; i++) if (due[i][0] <= t) { const f = due.splice(i--, 1)[0][1]; if (!a.over) f(); } a.step(0.1); each?.(); } return s; } }; return s;
}
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), off = (p, m) => Math.abs(wrap(yawTo(p.x, p.z, m.x, m.z) - p.yaw));
/** Somebody plays: turns to the nearest one there is, and shoots twice a second. hits: how often that works. */
function plays(s, i, hits = 0.6, every = 5) {
  const { a } = s, p = a.p[i], r = dice(90 + i); let n = 0; return () => { if (p.state || ++n % every) return; const l = [...a.mon.values()].filter((m) => clear(p.x, p.z, m.x, m.z, a.open)).sort((x, y) => far(p, x) - far(p, y))[0]; if (!l) return; const y = yawTo(p.x, p.z, l.x, l.z); a.event(i, { k: 'm', x: p.x, z: p.z, y }); if (!p.guns[p.cur].mag) return a.event(i, { k: 'r' }); a.event(i, { k: 'f', a: y, x: l.x, z: l.z, h: r() < hits ? [[l.id, 0]] : [] }); };
}

// ---------- which evening ----------
test('which evening it is: short for whoever is new, and the other one plays along; nobody new: the long one, or a later start', () => {
  const kind = (says, had) => { const { a, log } = night({ says, had }), d = log.find((m) => m.k === 'dealt'); assert.equal(!!d.short, !!a.short); assert.equal(!!d.late, !!a.late); return a.short ? 'short' : a.late ? 'late' : 'long'; }, old = [4, 1, 1, 1, 1];
  assert.equal(kind([0, 'bot']), 'short'); assert.equal(kind([0, 0]), 'short'); assert.equal(kind([0, 1]), 'short'); assert.equal(kind([1, 0]), 'short'); assert.equal(kind([2, 0]), 'short');
  assert.equal(kind([1, 'bot']), 'long'); assert.equal(kind([1, 1]), 'long'); assert.equal(kind([2, 'bot']), 'late'); assert.equal(kind([1, 2]), 'late'); assert.equal(kind([2, 2]), 'late');
  /* a page from before says nothing: whoever has played before has something to say about last time */ assert.equal(kind([null, 'bot']), 'short'); assert.equal(kind([null, 'bot'], [old]), 'long'); assert.equal(kind([null, 1], [old]), 'long');
  assert.equal(kind([7, 'bot']), 'long', 'nonsense is no evening'); const d = night({ game: 'blast', says: [0, 'bot'] }); assert.ok(!d.a.short && !d.a.late, 'a duel is a duel');
});
test('a later start: only in the first seconds, only in the first wave, and never out of a short evening', () => {
  const s = night({ says: [1, 'bot'] }), { a, p } = s, cash = p.cash; s.tick(30); assert.ok(a.mon.size > 0); a.event(0, { k: 'm', n: EVENING.late }); assert.equal(a.mon.size, 0, 'the field is cleared'); assert.equal(p.cash, cash + LATE.cash); s.tick(8); assert.equal(a.wave, LATE.wave); assert.ok(a.mon.size >= 3, 'and somebody is there at once'); s.tick(10); assert.ok(p.guns.length > 1 || p.guns[0].g > 0, 'with a good blaster');
  a.event(0, { k: 'm', n: EVENING.late }); assert.equal(p.cash >= cash + LATE.cash * 2, false, 'once is enough');
  const l = night({ says: [1, 'bot'] }); l.tick(LATE.until * 10 + 5); l.a.event(0, { k: 'm', n: EVENING.late }); assert.equal(l.a.wave, 1, 'too late'); const f = night({ says: [0, 'bot'] }); f.tick(20); f.a.event(0, { k: 'm', n: EVENING.late }); assert.equal(f.a.wave, 1); assert.ok(f.a.short); for (const n of [null, 'x', {}, 1.5, NaN]) f.a.event(0, { k: 'm', n });
});
test('the short evening: a beginner and the robot finish it in good time, two beginners do as well, and nobody can lose it', () => {
  const secs = []; for (let seed = 0; seed < 8; seed++) { const s = night({ seed }), f = plays(s, 0); s.tick(2000, f); const e = s.log.at(-1); assert.equal(e.t, 'end', `seed ${seed} is still in wave ${s.a.wave}`); assert.ok(e.saved && e.short); assert.equal(e.wave, SHORT.waves); assert.equal(s.had('saved').length, 1); assert.equal(s.had('saved')[0].short, 1); assert.equal(s.a.outcome(0), 'win'); assert.equal(s.had('portal').length, 0, 'no doors to elsewhere'); assert.equal(s.had('twist').length, 0, 'no surprises on top'); secs.push(s.a.T); }
  const mid = secs.sort((a, b) => a - b)[4]; assert.ok(mid > 65 && mid < 125, `${secs.map(Math.round)}`); assert.ok(secs.at(-1) < 160, `${secs.map(Math.round)}`);
  for (let seed = 0; seed < 4; seed++) { const s = night({ seed, says: [0, 0] }), f = plays(s, 0, 0.5), g = plays(s, 1, 0.3); s.tick(2400, () => { f(); g(); }); assert.ok(s.log.at(-1).saved, `two of them, seed ${seed}: wave ${s.a.wave}`); }
  /* both on the floor: up they get, all together. On any other evening that is the end */ for (const n of [0, 1]) { const s = night({ says: [n, n] }), { a, p, q } = s; s.tick(10); p.safe = q.safe = 0; a.wound(p, 1e4, null); a.wound(q, 1e4, null); s.tick(25); assert.equal(a.over, !!n); if (!n) assert.ok(!p.state && !q.state); }
});
test('whoever does nothing at all gets to the end as well', () => { for (let seed = 0; seed < 5; seed++) { const s = night({ seed: 20 + seed }); s.tick(2600); assert.ok(s.log.at(-1).saved, `seed ${seed}: wave ${s.a.wave} after ${Math.round(s.a.T)} s`); } });
test('the short evening: its breaks and the timing of its end', () => {
  const s = night({ seed: 3 }), f = plays(s, 0, 0.9), at = {}; s.tick(2000, () => { f(); at[s.a.wave] ??= s.a.T; if (s.a.next && s.a.next !== Infinity && s.a.wave) at.gap = Math.max(at.gap || 0, s.a.next - s.a.T); }); assert.ok(at.gap <= SHORT.pause + 1e-6, `${at.gap}`); const end = s.log.findIndex((m) => m.k === 'die' && m.id === s.a.chief.id), saved = s.log.findIndex((m) => m.k === 'saved'); assert.ok(end > 0 && saved > end); assert.equal(s.log.filter((m, i) => m.k === 'ouch' && s.when[i] > s.when[end] + 0.15).length, 0, 'nobody is hurt any more'); const l = [...s.a.mon.values()]; assert.equal(l.length, 3); assert.ok(l.every((m) => m.glad && m.calm > s.a.T), 'who is left');
});

// ---------- somebody is always there ----------
test('the first ones climb out in plain sight, in front of whoever plays', () => {
  let n = 0, bad = 0; for (const says of [[0, 'bot'], [1, 'bot'], [0, 0]]) for (let seed = 0; seed < 6; seed++) { const s = night({ says, seed: 40 + seed }), { a } = s, f = plays(s, 0), sp = a.spawn; a.spawn = function (k, h, m, o) { const w = a.wave, l = a.p.filter((p) => !p.bot && !p.state), r = sp.call(a, k, h, m, o); if (w > POST.wave || !l.length || KINDS[k].part || o?.of) return r; const q = l.some((p) => far(p, r) < 13.5 && off(p, r) < 1.1 && clear(p.x, p.z, r.x, r.z, a.open)); if (w === 1) assert.ok(q, `wave 1: ${r.x}, ${r.z}`); n++; if (!q) bad++; return r; }; s.tick(500, f); }
  assert.ok(n > 200 && bad / n < 0.2, `${bad} of ${n} out of sight`);
});
test('the robot friend: in front of you, a little to one side, with a queue behind him', () => {
  let n = 0, seen = 0, wide = 0, near = 0, line = 0; for (let seed = 0; seed < 6; seed++) { const s = night({ seed: 60 + seed }), { a, p, q } = s; s.tick(450, () => { if (a.T < 4 || p.state || !a.mon.size || a.chief) return; n++; const d = far(p, q); if (!lost(q, p, a.open)) seen++; if (off(p, q) > 0.1) wide++; if (d > 2.4 && d < 7) near++; line = Math.max(line, q.mind?.line?.length || 0); }); }
  assert.ok(n > 1200, `${n}`); assert.ok(seen / n > 0.85, `in the picture ${seen / n}`); assert.ok(near / n > 0.8, `near ${near / n}`); assert.ok(wide / n > 0.55, `beside the line of fire ${wide / n}`); assert.ok(line >= 4 && line <= QUEUE.most, `the longest queue: ${line}`);
});
test('in the first waves the friend never falls; later he can', () => {
  const s = night({ seed: 5 }), { a, q } = s; s.tick(500); assert.ok(s.had('ouch').some((m) => m.who === 1), 'nobody ever caught up with him'); assert.ok(!s.had('down').some((m) => m.who === 1)); a.wave = 2; a.wound(q, 1e5, null); assert.equal(q.state, 0); a.wave = POST.wave + 1; q.safe = 0; a.wound(q, 1e5, null); assert.equal(q.state, 1);
  const two = night({ says: [0, 0] }); two.a.wave = 2; two.q.safe = 0; two.a.wound(two.q, 1e5, null); assert.equal(two.q.state, 1, 'between two people nothing of this happens');
});
test('he picks you up in the middle of your picture, and presents he runs over are for you', () => {
  const s = night({ seed: 9 }), { a, p, q } = s; s.tick(30); p.safe = 0; a.wound(p, 1e5, null); a.mon.clear(); a.left = 0; a.wave = 2; a.next = Infinity; q.x = p.x + Math.sin(p.yaw) * 5; q.z = p.z + Math.cos(p.yaw) * 5; const y = p.yaw; let d = 9, o = 9; s.tick(60, () => { if (p.state) { d = far(p, q); o = off(p, q); } }); assert.equal(p.state, 0, 'he never came'); assert.ok(d < 2 && o < 0.5, `${d} m away, ${o} beside the middle`); assert.equal(p.yaw, y);
  const g = night({ says: [1, 'bot'], seed: 9 }); g.tick(20); const D = { x: g.q.x, z: g.q.z }; g.a.drop(D.x, D.z, GIFT + 3); g.tick(25, () => Object.assign(g.q, D)); assert.ok(g.p.guns.some((x) => x.g === 3), 'yours'); assert.ok(!g.q.guns.some((x) => x.g === 3));
});
test('a boss keeps his distance from whoever plays', () => {
  for (const boss of [4, 6, 7, 8]) { const s = night({ seed: boss }), { a, p } = s; a.bosses[0] = boss; a.wave = 3; a.next = 0.1; a.left = 0; a.mon.clear(); p.hp = p.max = 1e6; let n = 0, close = 0; s.tick(260, () => { const m = a.chief; p.hp = 1e6; if (!m || !a.mon.has(m.id) || a.T < (m.t0 || 0)) return; m.hp = m.max; n++; if (far(p, m) < 4.2) close++; }); assert.ok(n > 150); assert.ok(close / n < 0.22, `boss ${boss}: too close ${close} of ${n}`); }
  const s = night({ seed: 2 }), { a, p } = s; Object.assign(p, { x: -8, z: 5, yaw: Math.PI }); for (const side of [-1.4, 1.4]) { const w = a.between(p, { x: -8, z: 12 }, side); assert.ok(w && w[1] > 7 && w[1] < 10 && Math.abs(Math.abs(w[0] + 8) - 1.4) < 0.01, `${w}`); assert.ok(!blocked(...w, 0.35, a.open)); }
});

// ---------- the duel ----------
test('a duel begins face to face, and whoever was splatted comes back in front of the other one', () => {
  for (const says of [[0, 'bot'], [0, 0]]) for (let seed = 0; seed < 5; seed++) { const s = night({ game: 'blast', says, seed }), { a, p, q } = s; for (const [x, y] of [[p, q], [q, p]]) { assert.ok(off(x, y) < 0.01, 'looks the other way'); assert.ok(!blocked(x.x, x.z, BODY + 0.1, a.open)); } assert.ok(far(p, q) >= 6 && far(p, q) <= 9); assert.ok(clear(p.x, p.z, q.x, q.z, a.open));
    for (let k = 0; k < 6; k++) { const [x, y] = k % 2 ? [p, q] : [q, p]; x.state = y.state = 0; x.safe = y.safe = 0; Object.assign(y, { x: STARTS[k % 2][0] + (k - 3), z: STARTS[k % 2][1], yaw: k }); s.log.length = 0; a.wound(x, 1e4, y); let b = null; s.tick(28, () => { y.hp = 100; y.state = 0; if (b || !(b = s.had('back').find((m) => m.who === x.i))) return; const d = Math.hypot(b.x - y.x, b.z - y.z); assert.ok(d > 4.5 && d < 11, `${d} m`); assert.ok(clear(b.x, b.z, y.x, y.z, a.open), 'out of sight'); assert.ok(Math.abs(wrap(yawTo(b.x, b.z, y.x, y.z) - b.y)) < 0.35, 'looks the other way'); }); assert.ok(b, 'never came back'); if (a.p.some((o) => o.score >= SPLATS - 1)) a.p.forEach((o) => { o.score = 0; }); } }
  const s = night({ game: 'blast', says: [0, 'bot'] }); s.tick(19); assert.equal(s.p.hp, 100, 'nobody is hurt in the first two seconds');
});
test('the rival steps to and fro in front of your eyes instead of running out of the picture', () => {
  let n = 0, seen = 0, left = 0; for (let seed = 0; seed < 8; seed++) { const s = night({ game: 'blast', seed }), { a, p, q } = s; a.pest = a.present = a.odd = 1e9; s.tick(200, () => { p.hp = q.hp = 100; p.state = q.state = 0; if (a.T < 2) return; n++; const o = wrap(yawTo(p.x, p.z, q.x, q.z) - p.yaw); if (Math.abs(o) < 0.4 && clear(p.x, p.z, q.x, q.z, a.open)) seen++; if (o > 0) left++; }); } assert.ok(seen / n > 0.8, `in the picture ${seen / n}`); assert.ok(left / n > 0.2 && left / n < 0.8, `always on the same side: ${left / n}`);
});
test('the robot shoots better the further behind he is, within limits', () => {
  assert.equal(aimOf(0), RIVAL.hit); assert.equal(aimOf(1), RIVAL.hit + RIVAL.more); assert.equal(aimOf(8), RIVAL.most); assert.equal(aimOf(-8), RIVAL.least); assert.ok(aimOf(2, 1 - RIVAL.mood) < aimOf(2) && aimOf(2) < aimOf(2, 1 + RIVAL.mood)); for (let g = -8; g < 8; g++) assert.ok(aimOf(g) <= aimOf(g + 1));
  const rate = (gap) => { let hit = 0, all = 0; for (let seed = 0; seed < 12; seed++) { const s = night({ game: 'blast', seed }), { a, p, q } = s; a.pest = a.present = 1e9; if (gap > 0) p.score = gap; else q.score = -gap; q.trip = 0; a.stumble = () => false; const f = a.fire; a.fire = function (w, e, n) { if (w === q) { all++; if (e.h.length) hit++; } return f.call(a, w, e, n); }; s.tick(80, () => { p.hp = 100; p.state = 0; q.mana = 0; }); } return hit / all; }; const [ahead, same, behind] = [rate(-3), rate(0), rate(3)]; assert.ok(ahead < 0.25 && same > 0.34 && same < 0.58 && behind > 0.58, `${ahead} ${same} ${behind}`);
});
test('after a splat the rival plays better or worse, the points do not just go to and fro, and a beginner still wins', () => {
  let to = 0, all = 0, won = 0, moods = new Set(); for (let seed = 0; seed < 24; seed++) { const s = night({ game: 'blast', seed: 100 + seed }), { a, p, q } = s, r = dice(seed), line = []; let n = 0, see = 0; s.tick(3000, () => { moods.add(q.mood); if (p.state || q.state || !clear(p.x, p.z, q.x, q.z, a.open)) { see = ++n + 8 + Math.floor(r() * 6); return; } if (++n < see || n % 3) return; const y = yawTo(p.x, p.z, q.x, q.z); a.event(0, { k: 'm', x: p.x, z: p.z, y }); if (!p.guns[p.cur].mag) return a.event(0, { k: 'r' }); a.event(0, { k: 'f', a: y, x: q.x, z: q.z, h: r() < 0.5 ? [['p', 0]] : [] }); }); for (const m of s.had('splat')) if (m.by >= 0) line.push(m.by); for (let i = 1; i < line.length; i++) { all++; if (line[i] !== line[i - 1]) to++; } if (p.score > q.score) won++; }
  assert.ok(to / all < 0.8 /* it was 86 */, `${Math.round(100 * to / all)} % go to the other one`); assert.ok(won > 14, `${won} of 24`); assert.deepEqual([...moods].filter(Boolean).sort(), [1 - RIVAL.mood, 1 + RIVAL.mood]);
});
test('after his first point he trips, and the last hit counts only near the end of it', () => {
  const s = night({ game: 'blast', seed: 8 }), { a, p, q } = s; a.pest = a.present = 1e9; p.score = 3; p.safe = 0; a.wound(p, 1e4, q); assert.ok(q.proud); const look = () => { p.yaw = yawTo(p.x, p.z, q.x, q.z); }; for (let i = 0; i < 80 && !s.had('trip').length; i++) s.tick(1, look); const at = a.T; assert.equal(s.had('trip').length, 1, 'behind, but he has just scored'); assert.ok(!q.proud);
  q.safe = 0; a.wound(q, 1e4, p); assert.equal(q.state, 0); assert.equal(q.hp, 1, 'it counts, but he is still busy'); while (a.T < at + RIVAL.trip / 1000 - RIVAL.land + 0.15) s.tick(1); a.wound(q, 5, p); assert.equal(q.state, 2, 'and now he does'); s.tick(60); q.score = 1; q.proud = false; q.fell = true; s.log.length = 0; s.tick(60, () => { look(); p.hp = 100; p.state = 0; q.proud = false; p.score = 3; q.score = 1; }); assert.equal(s.had('trip').length, 0, 'far behind and no point just now');
});
test('trips: only the robot, only while he is ahead or has just scored, and only where one can see it', () => {
  const run = (says, mine, his, look = 0) => { const s = night({ game: 'blast', says, seed: 4 }), { a, p, q } = s; a.pest = a.present = 1e9; s.tick(300, () => { p.score = mine; q.score = his; p.hp = q.hp = 100; p.state = q.state = 0; p.yaw = yawTo(p.x, p.z, q.x, q.z) + look; }); return s; }; const s = run([0, 'bot'], 0, 3), l = s.had('trip'); assert.ok(l.length >= 2 && l.length <= 8, `${l.length} times in half a minute`); assert.ok(l.every((m) => m.who === 1 && m.ms === RIVAL.trip));
  assert.equal(run([0, 'bot'], 3, 0).had('trip').length, 0, 'not when he is behind'); assert.equal(run([0, 'bot'], 2, 2).had('trip').length, 0); assert.equal(run([0, 'bot'], 0, 3, Math.PI).had('trip').length, 0, 'out of sight'); assert.equal(run([0, 0], 0, 3).had('trip').length, 0, 'never a person');
  /* and while he lies there he does nothing at all */ const { a, p, q } = s; q.trip = a.T + 1.5; const { x, z } = q; let shots = 0; const f = a.fire; a.fire = function (w, ...r) { if (w === q) shots++; return f.call(a, w, ...r); }; s.tick(14, () => { p.hp = 100; }); assert.equal(shots, 0); assert.deepEqual([q.x, q.z], [x, z]);
});

// ---------- the view ----------
test('the view swings round by itself, gently, only when nobody was in the picture for a second, and lets go at once', () => {
  const o = [true, true], half = 0.37, turnTo = (X, Z, secs, touch) => { const G = new Gaze(); let yaw = Math.PI, most = 0, first = null; for (let t = 0; t < secs; t += 1 / 60) { if (touch && touch(t)) { G.stop(); continue; } G.begin(-8, 8, yaw, half, o); G.see(X, Z); const d = G.step(1 / 60, yaw); if (d && first === null) first = t; most = Math.max(most, Math.abs(d) * 60); yaw += d; } return { yaw, most, first, off: Math.abs(wrap(yawTo(-8, 8, X, Z) - yaw)) }; };
  const a = turnTo(-12, 8, 4); assert.ok(a.first > GAZE.wait - 0.05 && a.first < GAZE.wait + 0.2, `${a.first}`); assert.ok(a.off < half * 0.5, `${a.off}`); assert.ok(a.most <= GAZE.fast + 0.01); const b = turnTo(-8, 13, 4); assert.equal(b.first, null, 'somebody is there already'); const c = turnTo(-12, 8, 6, (t) => t % 0.9 < 0.05); assert.equal(c.first, null, 'whoever turns the view is left alone'); const d = turnTo(-12, 8, 1.5, (t) => t > 1.2); assert.ok(d.off > half * 0.5, 'it lets go at once');
  const G = new Gaze(); G.begin(-8, 8, 0, half, o); assert.equal(G.see(-8, 40), false, 'far away is nobody'); assert.equal(G.to, null); for (let i = 0; i < 70; i++) G.step(1 / 60, 0, null); assert.equal(G.step(1 / 60, 0, null), 0, 'nobody anywhere: it stays'); G.stop(); let y = 0; for (let i = 0; i < 200; i++) { G.begin(-8, 8, y, half, o); y += G.step(1 / 60, y, 1.4); } assert.ok(Math.abs(y - 1.4) < half * 0.4, 'nobody to be seen from here: along the way that leads there');
});
test('a swing goes on the way it began', () => {
  const o = [true, true], G = new Gaze(); let yaw = 0, was = 0, back = 0; for (let t = 0; t < 6; t += 1 / 60) { G.begin(-8, 8, yaw, 0.37, o); const d = G.step(1 / 60, yaw, t < 1.8 ? 2.2 : -1.9); if (d && was && d * was < 0) back++; if (d) was = d; yaw += d; } assert.ok(was > 0); assert.equal(back, 0, 'to and fro'); assert.ok(Math.abs(wrap(yaw + 1.9)) < 0.2, `${yaw}`);
});
test('with reduced motion the picture jumps to somebody, after two seconds, and not again at once', () => {
  const G = new Gaze(), cuts = []; let yaw = 0; for (let t = 0; t < 9; t += 1 / 60) { G.begin(-8, 8, yaw, 0.37, [true, true]); const d = G.cut(1 / 60, yaw, t < 4 ? 2 : -1 - Math.floor(t)); if (d) { cuts.push(t); yaw += d; if (cuts.length === 1) assert.ok(Math.abs(yaw - 2) < 1e-9, 'in one go'); } } assert.ok(Math.abs(cuts[0] - GAZE.cut) < 0.1, `${cuts}`); for (let i = 1; i < cuts.length; i++) assert.ok(cuts[i] - cuts[i - 1] > GAZE.rest - 0.05, `${cuts}`);
  const H = new Gaze(); for (let i = 0; i < 600; i++) { H.begin(-8, 8, Math.PI, 0.37, [true, true]); H.see(-8, 13); assert.equal(H.cut(1 / 60, Math.PI, 1), 0, 'somebody is there'); } for (let i = 0; i < 600; i++) { H.begin(-8, 8, 0, 0.37, [true, true]); if (i % 60 === 0) H.stop(); assert.equal(H.cut(1 / 60, 0, 1), 0, 'whoever turns the view is left alone'); }
});
test('later on, too, most of them climb out where somebody looks', () => {
  let n = 0, seen = 0; for (let seed = 0; seed < 8; seed++) { const s = night({ says: [1, 'bot'], seed: 70 + seed }), { a, p } = s, sp = a.spawn; a.wave = 5; a.next = 0.1; a.spawn = function (k, h, m, o) { const r = sp.call(a, k, h, m, o); if (m === undefined && !KINDS[k].boss && !KINDS[k].part && !o) { n++; if (off(p, r) < 0.4 && far(p, r) < 13 && clear(p.x, p.z, r.x, r.z, a.open)) seen++; } return r; }; s.tick(250, () => { p.hp = 1e6; p.state = 0; if (a.T > 5) for (const m of a.mon.values()) if (a.T - m.t0 > 4) { a.mon.delete(m.id); break; } }); } assert.ok(n > 60, `${n}`); assert.ok(seen / n > 0.35 && seen / n < 0.9, `${seen} of ${n}`);
});
test('whoever lies there is looked at from where there is room, not through a box, and the other one is in the picture, too', () => {
  const r = dice(5), open = [false, false], half = 0.37; let n = 0, was = 0, near = 0, out = 0, bad = 0; while (n < 600) { const x = r() * 40 - 20, z = r() * 40 - 20, w = r() * 6.28, d = 5 + r() * 5, X = x + Math.sin(w) * d, Z = z + Math.cos(w) * d; if (blocked(x, z, BODY, open) || blocked(X, Z, BODY, open) || !clear(x, z, X, Z, open)) continue; n++;
    const a = yawTo(x, z, X, Z), [o, s] = cornerOf(x, z, a, open), b = a + o, v = roomBehind(x, z, b, s, open); assert.ok(LIE.round.includes(o) && Math.abs(s) === 1); if (roomBehind(x, z, a, 1, open) < 2.5) was++; if (v < 2.5) near++;
    const at = (l) => [x - Math.cos(b) * l * s, z + Math.sin(b) * l * s], c = at(LIE.side), h = at(LIE.long), e = [c[0] + Math.sin(b) * v, c[1] + Math.cos(b) * v], q = wrap(yawTo(...e, X, Z) - b), yaw = b + Math.sign(q) * Math.max(0, Math.min(0.3, Math.abs(q) - half * 0.7)); if (Math.abs(wrap(yawTo(...e, X, Z) - yaw)) > half || Math.abs(wrap(yawTo(...e, ...h) - yaw)) > half) out++; if (blocked(...h, 0.2, open) || !clear(...h, ...e, open, 0.05)) bad++; }
  assert.ok(was > 60 && near < was / 4, `${near} of ${was}`); assert.ok(out < n * 0.03, `${out}`); assert.ok(bad < n * 0.03, `${bad}`); assert.deepEqual(cornerOf(...DUEL[0], yawTo(...DUEL[0], ...DUEL[1]), open), [0, 1], 'on the front square right from behind');
});

// ---------- few words ----------
test('in somebody’s first match one thing is said at a time, and not many of them in the first minute', () => {
  const r = dice(5), f = new Few(); let n = 0, till = -1, last = 0; for (let t = 0; t < FEW.secs; t += 0.2) { const l = 1 + Math.floor(r() * 3), secs = 1 + r() * 2; if (f.ask(t, l, secs) !== 'now') continue; assert.ok(t >= till || l > last, 'two at a time'); last = l; assert.ok(l > 1, 'chatter'); till = t + secs; n++; } assert.equal(n, FEW.most - FEW.big, 'the rest is kept for the boss'); for (let t = 40; t < 59; t += 0.5) if (f.ask(t, 5, 0.4) === 'now') n++; assert.equal(n, FEW.most, 'and even he has no more than that');
  const g = new Few(); assert.equal(g.ask(1, 2, 2), 'now'); assert.equal(g.ask(2, 2, 2), 'wait', 'the same again waits'); assert.equal(g.ask(2, 3, 2), 'now', 'news that matter more do not'); assert.equal(g.ask(3, 1, 2), '', 'chatter never'); assert.equal(g.ask(70, 1, 2), '', 'not later either'); assert.equal(g.ask(70, 2, 2), 'now'); assert.equal(g.ask(73, 2, 2), 'wait', 'a moment of quiet in between'); assert.equal(g.ask(73, 5, 1), 'now', 'danger does not wait'); assert.equal(g.ask(73 + 1 + FEW.gap, 2, 2), 'now');
  const h = new Few(), l = []; for (let t = 0; t < 40; t += 4) l.push(h.ask(t, 5, 1, 'Step aside!')); assert.equal(l.filter((x) => x === 'now').length, FEW.twice, 'and nothing over and over again'); assert.equal(h.ask(50, 5, 1, 'Look up!'), 'now');
});

// ---------- poses ----------
test('every pose is a pose, and there is room for everybody in the last picture', () => {
  const ok = (p) => p.every(Number.isFinite); for (let T = 0; T < 12; T += 0.13) for (const f of [(p) => flee(p, T, 1, 9), (p) => flee(p, T, 1, 0.2), (p) => flee(p, T, 5, 9), (p) => glad(p, T), (p) => lift(p, T), (p) => vain(p, T), (p) => cross(p, T), (p) => shove(p), (p) => trip(p, T % 2.6)]) { const p = restPose(), face = f(p); assert.ok(ok(p)); assert.ok(['smile', 'happy', 'oops', 'wow'].includes(face), face); }
  assert.ok(Math.abs(TRIP.reduce((a, b) => a + b) - RIVAL.trip / 1000) < 1e-9, 'the picture and the referee take equally long'); assert.deepEqual([0, 0.6, 1, 1.4, 2, 2.7].map(beat), [0, 1, 2, 3, 4, 5]); assert.equal(tipped(0.3), 0); assert.equal(tipped(1), 1.5); assert.ok(tipped(1.6) < 0.2 && tipped(1.6) > 0.1, 'the third beat'); assert.equal(tipped(2.3), 0); assert.equal(tipped(9), 0); let was = 0; for (let u = 0; u < 3; u += 1 / 60) { const v = tipped(u); assert.ok(Math.abs(v - was) < 0.35, 'he jumps'); was = v; }
  for (const [r, big] of [[1.9, 4], [3.6, 6], [1.9, 7], [3.6, 8]]) { const l = guests([-9.2, 9.5], big, r, [false, false]); assert.ok(l.length > 10, `${l.length}`); assert.ok(l.some((g) => g[0] === big)); for (const [k, x, z] of l) { assert.ok(!blocked(x, z, 0.3, [false, false])); assert.ok(Math.hypot(x + 9.2, z - 8.6) > 0.7 && Math.hypot(x + 9.2, z - 10.4) > 0.7, `${k} stands on somebody`); } }
  assert.ok(far({ x: DUEL[0][0], z: DUEL[0][1] }, { x: DUEL[1][0], z: DUEL[1][1] }) > 6);
});
test('the crown: who wears it, and its size and place', () => {
  assert.equal(crowned(0), 0); assert.equal(crowned(-3), 0, 'no crown for whoever is behind'); assert.ok(crowned(0, true) > 0.5 && crowned(-3, true) === crowned(0, true), 'but a small one right after a point'); assert.ok(crowned(1) > 0.5 && crowned(2) > crowned(1) && crowned(3) > crowned(2)); assert.equal(crowned(8), crowned(5), 'big enough');
  let was = 0, on = 0, n = 0; for (let T = 0; T < 7.2; T += 1 / 60) { assert.equal(slip(1, T), 0, 'one splat ahead: it still fits'); const k = slip(3, T); assert.ok(k >= 0 && k <= 1); assert.ok(Math.abs(k - was) < 0.15 || T % 3.6 < 0.05, 'it slides, it does not jump'); was = k; n++; if (k === 1) on++; if (shoves(3, T)) assert.ok(k > 0, 'the hand comes only after that'); }
  assert.ok(on / n > 0.3 && on / n < 0.6, `down ${Math.round(100 * on / n)} % of the time`);
});
test('the evening begins with the friend in front of you, and next to a big one he finds a place that is not your nose', () => {
  for (const says of [[0, 'bot'], ['bot', 0]]) { const { a } = night({ says }); a.places(); const b = a.p[says.indexOf('bot')], o = a.p[1 - b.i]; assert.deepEqual([o.x, o.z], STARTS[o.i], 'you stay where you were'); assert.ok(!blocked(b.x, b.z, BODY, a.open)); assert.ok(far(o, b) > 2.9 && far(o, b) < 4.5); assert.ok(off(o, b) < 0.2, 'in the picture'); assert.ok(off(b, o) < 0.01, 'and he looks at you'); }
  for (const says of [[0, 0], [1, 1]]) { const { a } = night({ says }); a.places(); a.p.forEach((p, i) => assert.deepEqual([p.x, p.z], STARTS[i], 'two people begin side by side')); } const d = night({ game: 'blast' }).a; d.places(); d.p.forEach((p, i) => assert.deepEqual([p.x, p.z], DUEL[i]));
  for (let k = 0; k < 8; k++) { const o = { x: 0, z: 2.4, yaw: Math.PI / 2, state: 0 }, p = { x: -1, z: 2.4 + 0.2 * (k - 4), yaw: 0 }, g = post(p, o, 10, [true, true], [[-5.4, 2.4, 2.6]]); assert.ok(g); const at = { x: g[0], z: g[1] }; assert.ok(far(at, o) > 2.3, 'too near'); assert.ok(off(o, at) > 0.15 && off(o, at) < 0.55, 'at the side'); }
  for (let k = 0; k < 20; k++) { const w = (k - 10) * 0.04, o = { x: 0, z: 2.4, yaw: Math.PI / 2, state: 0 }, big = [-9 * Math.cos(w), 2.4 + 9 * Math.sin(w), 2.6], g = post({ x: -3, z: 2.4, yaw: 0 }, o, 10, [true, true], [big]); if (g && far(o, { x: g[0], z: g[1] }) < 8) assert.ok(Math.abs(wrap(yawTo(o.x, o.z, big[0], big[1]) - yawTo(o.x, o.z, g[0], g[1]))) > 0.13, 'he hides the big one'); }
});
test('with a wall in front of you he keeps to the side', () => {
  const r = dice(3), open = [false, false]; let n = 0, mid = 0; for (let k = 0; k < 400 && n < 12; k++) { const o = { x: r() * 40 - 20, z: r() * 40 - 20, yaw: r() * 6.28, state: 0 }; if (blocked(o.x, o.z, BODY, open)) continue; const c = depth(o, o.yaw, open); if (c < 1.6 || c > 2.6) continue; n++; const p = { x: o.x - Math.sin(o.yaw), z: o.z - Math.cos(o.yaw), yaw: 0 }; for (let i = 0; i < 60; i++) { lap(p, o, 0.1, open, 1.5); assert.ok(!blocked(p.x, p.z, BODY - 0.12, open)); if (i > 20 && far(o, p) < 2 && off(o, p) < 0.12) mid++; } } assert.ok(n > 6); assert.ok(mid / n / 40 < 0.35, `${Math.round(100 * mid / n / 40)} % of the time right in front of you`);
});
test('he walks past you if he has to, but he does not stay in your shoes', () => {
  for (const [x, z, yaw, X, Z] of [[0.2, -14.7, 6.22, 4, -11.4], [-15.4, -6.2, 0.64, -13.9, -2.3], [-16.9, -7.6, 3.2, -18.1, -10.7], [14.5, 9.4, 5.44, 9.5, 6.3], [-18.3, -9.9, 0.93, -16.9, -10.2], [-17.8, -12.7, 1.31, -13.6, -14.9]]) {
    const s = night({ seed: 3 }), { a, p, q } = s; s.tick(20); q.x = X; q.z = Z; q.mind = undefined; let shoes = 0; s.tick(50, () => { a.mon.clear(); a.left = 0; a.next = 1e9; Object.assign(p, { x, z, yaw, hp: 100, state: 0 }); if (far(p, q) < 0.8) shoes++; }); assert.ok(shoes < 12, `${x} ${z}: ${shoes / 10} s`); }
});
test('something in between, or a wall behind him: a big one walks round it instead of coming too close', () => {
  for (const boss of [4, 6, 7, 8]) for (const [me, him] of [[[-4.8, 4], [-8.7, 4]], [[-12, 3.4], [-12, 0.2]], [[19.6, 10], [19.9, 13]]]) {
    const s = night({ seed: 30 + boss }), { a, p } = s; a.bosses[0] = boss; a.wave = 3; a.next = 0.1; a.left = 0; a.mon.clear(); Object.assign(p, { x: me[0], z: me[1], yaw: yawTo(...me, ...him) }); let m = null; s.tick(60, () => { m = a.chief || m; p.hp = p.max = 1e6; }); assert.ok(m && a.mon.has(m.id)); [m.x, m.z] = him; m.way = null; m.st = m.t0 = 0;
    let n = 0, near = 0, seen = 0; s.tick(120, () => { p.hp = 1e6; m.hp = m.max; Object.assign(p, { x: me[0], z: me[1] }); if (++n < 40) return; if (far(p, m) < 4) near++; if (clear(p.x, p.z, m.x, m.z, a.open)) seen++; }); assert.ok(near < 28, `boss ${boss} from ${him}: ${near} of 80 too near`); assert.ok(seen > 25, `boss ${boss} from ${him}: only ${seen} of 80 in sight`);
  }
});
test('the friend runs where there is room: the whole width of the picture, or one half of it, or wherever there is air', () => {
  const open = [false, false], r = dice(5); assert.deepEqual(room({ x: -8, z: -9 }, Math.PI, open).slice(0, 2), [0, 0.31]); let n = 0; for (let k = 0; k < 600; k++) { const o = { x: r() * 40 - 20, z: r() * 40 - 20 }, y = r() * 6.28; if (blocked(o.x, o.z, BODY, open)) continue; const [m, s, d] = room(o, y, open); for (const a of s > 0.06 ? [m - s, m, m + s] : [m]) assert.ok(depth(o, y + a, open, 8.6) >= d - 0.01, 'there really is'); if (depth(o, y, open) >= POST.d + 1) { n++; assert.ok(Math.abs(m) < 0.3, 'and it is in your picture'); } } assert.ok(n > 100);
});
test('the boss with two parts: each keeps its distance, except at the moments meant for you', () => {
  const s = night({ seed: 61 }), { a, p } = s; a.bosses[0] = 8; a.wave = 3; a.next = 0.1; a.left = 0; a.mon.clear(); Object.assign(p, { x: -8, z: 9, yaw: Math.PI / 2 }); s.tick(60, () => { p.hp = p.max = 1e6; }); const m = a.chief; m.hp = m.max * 0.3; m.n = 2; s.tick(12); const h = [...a.mon.values()].find((o) => o.kind === 9); assert.ok(h, 'the third part has begun');
  let n = 0, nose = 0, belly = 0, caught = 0; s.tick(300, () => { p.hp = 1e6; m.hp = h.hp = m.max * 0.3; const d = far(p, h) || 1, v = 0.3; for (const [x, z] of [[p.x + (h.x - p.x) / d * v, p.z + (h.z - p.z) / d * v]]) if (d > 1 && !blocked(x, z, BODY, a.open)) { p.x = x; p.z = z; } n++; if (h.yell > a.T || h.dizzy > a.T) { if (d < 2.2) caught++; } else if (d < 1.8 && !(h.hold > 0)) nose++; if (far(p, m) < 3.4) belly++; }); assert.ok(nose / n < 0.2, `${nose} of ${n} too close`); assert.ok(belly / n < 0.35, `${belly} of ${n} too close to the other part`); assert.ok(caught > 5, 'nobody can reach it');
});
