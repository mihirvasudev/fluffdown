// The steps of the six robots: what a page may ask for, what the person in the other seat hears and when, that an old page notices nothing, and that the steps are as hard as they should be.
// The real referee and the real robot, on a clock of our own. With real servers: online.test.js and relay.test.js.
import test from 'node:test'; import assert from 'node:assert/strict';
import { clock, dice, tennis, dance, careers, TENNIS, DANCE as DANCERS } from '../tools/careers.mjs';
import { Robot, wanted } from '../shared/robot.js'; import { Match, LEAD, FAST } from '../shared/match.js'; import { DANCE, ORDER, PRIDE, rivalOf, rivalProfile } from '../shared/rivals.js';
import { SONGS, END } from '../shared/songs.js'; import { robotSwing, robotMiss, robotLevel, TOSS } from '../shared/tennis.js'; import { LocalLink } from '../src/net.js';
clock.on(); const random = Math.random; test.after(() => { clock.off(); Math.random = random; });
const about = (a, b) => Math.abs(a - b) < 0.01, mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;

test('what a page may ask for: one of the six, how proud, and a quick start. Anything else is as it always was', () => {
  const nothing = { bot: undefined, pride: null, lead: undefined }; for (const m of [undefined, null, 7, 'dozy', {}, { t: 'robot', game: 'dance' }, { who: 'nobody', pride: 3 }, { who: '__proto__', pride: 0 }, { who: 'constructor' }, { who: ['dozy'], pride: 1 }, { who: { toString: () => 'dozy' } }, { pride: 5 }, { fast: 1 }, { fast: 'true' }, { fast: {} }]) assert.deepEqual(wanted(m), nothing, JSON.stringify(m));
  for (const who of ORDER) for (let pride = 0; pride < 6; pride++) assert.deepEqual(wanted({ who, pride, fast: true }), { bot: rivalProfile(who), pride, lead: FAST });
  for (const pride of [undefined, null, -1, 6, 1.5, '3', NaN, Infinity, [2], {}, true]) { assert.deepEqual(wanted({ who: 'dozy', pride }), { bot: rivalProfile('dozy'), pride: null, lead: undefined }, 'he has his name, and plays like the old robot'); assert.equal(new Robot(new Match({ game: 'dance', send() {} }), { pride }).pride, null); }
  const tapped = { name: [1, 2, 3] }; assert.deepEqual(wanted({ who: 'dozy', pride: 2, fast: true }, tapped), { bot: tapped, pride: 2, lead: FAST }, 'the one you tapped in town is the one you get');
  const lead = (x) => new Match({ game: 'tennis', send() {}, lead: x }).lead; assert.deepEqual([undefined, null, 'x', NaN, {}, FAST, 5000].map(lead), [LEAD, LEAD, LEAD, LEAD, LEAD, FAST, 5000]); assert.deepEqual([0, -5, 1e9].map(lead), [1000, 1000, 10000]);
});
test('the first ball and the first beat come after as long as the order says', () => {
  for (const game of ['tennis', 'dance']) for (const ms of [LEAD, FAST]) { const log = [], m = new Match({ game, now: clock.now, lead: ms, send: (i, x) => i || log.push({ ...x, sent: clock.now() }) }), t = clock.now(); m.setReady(0); m.setReady(1); clock.to(t + ms + 10); assert.equal(log[0].at, t + ms); if (game === 'tennis') assert.equal(log.find((x) => x.k === 'serve').sent, t + ms); else { clock.to(t + ms + END * m.beatMs - 10); assert.ok(!log.some((x) => x.t === 'end')); clock.to(t + ms + END * m.beatMs + 10); assert.ok(log.some((x) => x.t === 'end'), 'and the end moves along'); } m.stop(); }
});

/** The robot from before there were rivals, as he was. Whoever makes him play differently on purpose changes him here too. */
class Old {
  constructor(match) { this.m = match; this.T = new Set(); this.skill = 0.45; this.wait = 3500; this.full = 0; match.bot?.(1); match.setReady(1); }
  at(ms, fn) { const t = setTimeout(() => { this.T.delete(t); fn(); }, Math.max(0, ms)); this.T.add(t); }
  stop() { for (const t of this.T) clearTimeout(t); this.T.clear(); }
  hear(x) {
    const ev = (e) => this.m.event(1, e);
    if (x.t === 'start' && this.m.game === 'dance') {
      const s = SONGS[this.m.song], b = 60000 / s.bpm, t0 = x.at - this.m.now();
      s.chart.forEach(([bt], i) => this.at(t0 + bt * b + 160, () => { const r = Math.random(); ev({ k: 'g', i, q: r < 0.2 ? 3 : r < 0.55 ? 2 : r < 0.83 ? 1 : 0 }); if (this.m.p[1].charge < 1 || this.armed) return; this.armed = true; const wait = Math.max(1200, Math.min(8000, Math.max(this.wait, this.full && this.m.now() - this.full) * (0.8 + Math.random() * 0.4))); this.at(wait, () => { this.armed = false; if (this.m.now() - x.at < (END - 8) * b) ev({ k: 'super' }); }); }));
      for (let k = 112; k < 128; k++) this.at(t0 + (k + 1) * b, () => ev({ k: 'f', b: k, v: 0.35 + Math.random() * 0.5 }));
    }
    if (x.t === 'ev' && this.m.game === 'dance' && x.who === 0) { const t = this.m.now(); if (x.k === 'g' && x.charge >= 1) this.full ||= t; if (x.k === 'super' && this.full) { this.wait += (t - this.full - this.wait) * 0.6; this.full = 0; } }
    if (x.t === 'ev' && this.m.game === 'tennis') {
      const { p } = this.m, L = robotLevel(this.skill, p[0].score - p[1].score), kind = Math.max(0, 1 - L * 1.5 - (p[0].score + p[1].score) * 0.1), hit = (prev) => { this.m.slack = 1 + 0.28 * kind; if (L < 0.6) p[1].power = Math.min(0.9, p[1].power); ev({ k: 'hit', ...robotSwing(prev, p[1].power, Math.random, L), at: this.m.now() }); };
      if (x.k === 'shot' && x.by === 0 && !x.serve) this.skill += (x.q * (0.8 + 0.2 * x.f) - this.skill) * 0.16;
      if (x.k === 'serve' && x.who === 1) this.at(x.lead + TOSS.top + (Math.random() < 0.3 ? TOSS.every : 0) + (Math.random() - 0.4) * 160, () => hit(null));
      if (x.k === 'shot' && x.by === 0) { const left = x.at + x.T - this.m.now(); Math.random() < robotMiss(x, x.rally, L) ? this.at(left + 330, () => ev({ k: 'miss' })) : this.at(left + (x.el && L < 0.7 ? 150 + 50 * Math.random() : (Math.random() + Math.random() - 1) * (x.el ? 190 - 120 * L : 250 - 185 * L)), () => hit(x)); }
    }
  }
}
test('the robot of an old page plays as he always did, stroke for stroke and step for step', () => {
  let n = 0; for (const [play, kinds] of [[tennis, ['newcomer', 'average', 'very good', 'taps all the time']], [dance, ['does nothing', 'average', 'very good']]]) for (const kind of kinds) for (let seed = 1; seed < 5; seed++) {
    const go = (bot) => { clock.set(1e12); Math.random = dice(seed * 77); return play(kind, null, bot).log; }, now = go(Robot); assert.deepEqual(now, go(Old), `${kind}, ${seed}`); assert.ok(!now.some((x) => x.k === 'gag')); n += now.length;
  } assert.ok(n > 2500, `${n} messages compared`);
});

test('tennis: you hear of his flaw right behind your stroke, and then it does what it said', () => {
  const seen = { trip: 0, save: 0 }; Math.random = dice(5);
  for (let pride = 0; pride < 6; pride++) for (const kind of ['newcomer', 'average', 'very good', 'taps all the time']) for (let k = 0; k < 8; k++) {
    const { log } = tennis(kind, pride); log.forEach((x, i) => {
      if (x.k === 'point' && x.who === 0) assert.equal(log[i - 1].yes, 'trip', 'whatever point you win: it was a trip'); if (x.k !== 'gag') return;
      const shot = log[i - 1], next = log[i + 1]; seen[x.yes]++; assert.deepEqual(Object.keys(x).sort(), ['at', 'k', 'sent', 't', 'who', 'yes']); assert.deepEqual([shot.k, shot.by, x.who, x.sent], ['shot', 0, 1, shot.sent]); assert.ok(about(x.at, shot.at + shot.T), 'at: when your ball arrives');
      if (x.yes === 'trip') { assert.deepEqual([next.k, next.who], ['point', 0]); assert.ok(about(next.sent, x.at + 330), `${next.sent - x.at} ms after your ball`); } else { assert.deepEqual([next.k, next.by], ['shot', 1]); assert.ok(about(next.sent, x.at) && about(next.at, x.at), 'saved exactly when your ball arrives'); }
    });
  } assert.ok(seen.trip > 600 && seen.save > 60, JSON.stringify(seen));
});

test('dance: his result waits for yours and follows it, and his ideas are told before they cost him anything', () => {
  let ideas = 0, waited = 0; Math.random = dice(6);
  for (let pride = 0; pride < 6; pride++) for (const kind in DANCERS) for (let song = 0; song < SONGS.length; song++) {
    const { log, t0, b, chart, end } = dance(kind, pride, Robot, song), his = log.filter((x) => x.k === 'g' && x.who === 1), mine = log.filter((x) => x.k === 'g' && x.who === 0), what = `${kind}, step ${pride}, song ${song}`; assert.ok(end); assert.deepEqual(his.map((x) => x.i ?? null), mine.map((x) => x.i ?? null), what); assert.equal(his.length, chart.length, what);
    his.forEach((x, i) => { const beat = t0 + chart[i][0] * b, late = x.sent - beat; assert.ok(late > 159 && late < 701, `${what}: card ${i} after ${late} ms`); assert.ok(x.sent >= Math.min(mine[i].sent + 250, beat + 700) - 0.01, `${what}: he waits for you`); waited += x.sent >= mine[i].sent; });
    let free = 1; for (const g of log.filter((x) => x.k === 'gag')) { ideas++; assert.deepEqual([Object.keys(g).sort().join(), g.who, g.yes], ['i,k,n,sent,t,who,yes', 1, 'trip']); assert.ok(g.n >= 1 && g.n <= 3 && g.i >= free, `${what}: never the first card, and one good one between two ideas`); free = g.i + g.n + 1; assert.ok(t0 + chart[g.i][0] * b - g.sent >= 200, 'time enough to show what is coming'); for (let i = g.i; i < g.i + g.n; i++) assert.equal(his[i].q, 0, `${what}: card ${i}`); }
  } assert.ok(ideas > 300 && waited > 5000, `${ideas} ideas, waited ${waited} times`);
});
test('dance: nobody loses by standing still, and nobody wins by much with it', () => {
  Math.random = dice(8); for (let pride = 0; pride < 6; pride++) for (let song = 0; song < SONGS.length; song++) { const [a, b] = dance('does nothing', pride, Robot, song).end.scores; assert.ok(a > b && a - b < 500, `${a} : ${b}`); }
});
test('dance: he never stands in the way of his own super, and it does not come in the middle of an idea', () => {
  Math.random = dice(9); let supers = 0; for (let k = 0; k < 40; k++) { const { log, chart } = dance('average', k % 6); let n = -1, till = -1; for (const x of log) { if (x.who !== 1) continue; if (x.k === 'gag') till = x.i + x.n - 1; if (x.k === 'g') n++; if (x.k === 'super') { supers++; assert.ok(n >= till, 'after the idea'); } } assert.equal(n, chart.length - 1); } assert.ok(supers > 40);
});
test('dance: next to somebody shy his solo is hardly wilder than theirs, and before he has an idea he lets off the super he is holding', () => {
  Math.random = dice(12); const solo = (log, who) => log.filter((x) => x.k === 'f' && x.who === who).map((x) => x.v); let wild = 0, held = 0;
  for (let pride = 0; pride < 6; pride++) for (const [kind, v] of [['camera, newcomer', 0], ['camera, good', 0.3], ['good', 0.6]]) { const { log } = dance({ ...DANCERS[kind], solo: v, pull: undefined }, pride), me = solo(log, 0), his = solo(log, 1); assert.deepEqual([me.length, his.length], [16, 16]); his.forEach((x, i) => { assert.ok(x <= me[i] + 0.2001, `${kind}, step ${pride}: ${x} after ${me[i]}`); wild += x > me[i]; }); }
  for (let k = 0; k < 40; k++) { const { log } = dance('good', k % 6); let full = false; for (const x of log) { if (x.who !== 1) continue; if (x.k === 'g') full = x.charge >= 1; if (x.k === 'super') { full = false; held++; } if (x.k === 'gag') assert.ok(!full, 'one after the other'); } } assert.ok(wild > 60 && held > 40, `${wild} ${held}`);
});

test('the tables: six steps, chances that add up, and he gets more careful from step to step', () => {
  assert.equal(DANCE.length, PRIDE.length); for (const [i, d] of DANCE.entries()) {
    assert.equal(d.after.length, 3); d.after.forEach((l, q) => { assert.equal(l.length, 4); assert.equal(l.reduce((a, b) => a + b, 0), 100); assert.ok(l.every((x) => x >= 0)); if (q) assert.ok(l[3] > d.after[q - 1][3] && l[0] <= d.after[q - 1][0], 'the better you are, the better he is'); }); assert.ok(d.long >= 3 && d.long <= 6 && d.mind[1] > 0);
    if (i) { const p = DANCE[i - 1]; assert.ok(d.show < p.show && d.care > p.care && d.long <= p.long && d.mind[0] <= p.mind[0] && d.after[2][3] >= p.after[2][3], `step ${i}`); }
  }
});
test('dance: from the fourth step on a pull at his strings is worth more, they end as on the page, and without a pride nothing changes', () => {
  const tug = (pride, n, apart) => { const m = new Match({ game: 'dance', now: clock.now, send() {} }), o = m.p[1]; pride === undefined ? m.bot(1) : m.bot(1, pride); o.cords = { 112: n }; o.apart = apart; const v = m.tug(o, 112); m.stop(); return v; };
  for (const p of [undefined, null, 0, 1, 2, 6, 'x']) assert.deepEqual([0, 1, 2, 3, 9].map((n) => +tug(p, n).toFixed(2)), [0, 0.44, 0.58, 0.72, 0.85], `${p}`); for (const p of [3, 4, 5]) { assert.ok(tug(p, 1) > tug(p === 3 ? null : p - 1, 1)); assert.equal(tug(p, 9), 1, 'never more than a perfect beat'); assert.equal(tug(p, 0), 0, 'nobody pulls'); assert.equal(tug(p, 3, 112), 0, 'in pieces'); }
  Math.random = dice(13); for (const kind of ['newcomer, taps after the beat', 'good', 'taps any button all the time']) for (let k = 0; k < 6; k++) { const v = dance(kind, 5).log.filter((x) => x.k === 'f' && x.who).map((x) => x.v); assert.equal(v.length, 16); assert.ok(v.slice(0, 8).some((x) => x > 0), kind); assert.ok(v.slice(-3).every((x) => !x), `${kind}: the strings are gone by the end`); }
});
test('the steps are as hard as they should be: a newcomer wins the first match, later it is a match, and nobody only loses', () => {
  for (const [play, kinds] of [[tennis, ['newcomer', 'quick newcomer', 'camera, newcomer', 'good']], [dance, ['newcomer, taps when it lights up', 'newcomer, taps after the beat', 'camera, newcomer', 'camera, newcomer, shy', 'good']]]) for (const kind of kinds) {
    Math.random = dice(11); const { wins, dry } = careers(play, kind, 60, 6), later = mean(wins.slice(2)), what = `${kind}: ${wins.map(Math.round)}`; if (kind === 'good') { assert.equal(wins[0], 100, what); assert.ok(mean(wins.slice(3)) > 62 && mean(wins.slice(3)) < 93, what); } else { assert.ok(wins[0] >= 88, what); assert.ok(later > 50 && later < 83, what); } assert.ok(dry <= 6, `${what}, ${dry} of 100 lose three in a row`);
  } assert.ok(Object.keys(TENNIS).length > 10);
});

test('without a server the page is its own referee, and asks itself with the same words', async () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'performance'); Object.defineProperty(globalThis, 'performance', { configurable: true, value: { now: clock.now } }); Math.random = dice(3);
  const go = async (ask, stop) => { const log = [], t = clock.now(), l = new LocalLink('tennis', 0, (x) => { log.push(x); if (x.k === 'serve' && x.who === 0) setTimeout(() => l.send({ t: 'ev', e: { k: 'hit', at: l.now() } }), x.lead + TOSS.top); if (x.k === 'shot' && x.by) setTimeout(() => l.send({ t: 'ev', e: { k: 'hit', at: l.now() } }), x.at + x.T - l.now()); }, ask); l.send({ t: 'ready' }); for (let i = 0; i < 4000 && !log.some(stop); i++) { clock.to(clock.now() + 50); await null; } l.close(); return { l, log, lead: log.find((x) => x.t === 'start').at - t }; };
  const a = await go({ who: 'dozy', pride: 0, fast: true }, (x) => x.k === 'gag'); assert.equal(rivalOf(a.l.rival), 'dozy'); assert.equal(a.lead, FAST); const g = a.log.find((x) => x.k === 'gag'), s = a.log[a.log.indexOf(g) - 1]; assert.deepEqual([s.k, s.by, s.at + s.T], ['shot', 0, g.at]);
  for (const ask of [undefined, {}, { who: 'nobody', pride: 0, fast: 'yes' }]) { const b = await go(ask, (x) => x.t === 'end'); assert.equal(b.l.rival, undefined); assert.equal(b.lead, LEAD); assert.ok(b.log.some((x) => x.t === 'end') && !b.log.some((x) => x.k === 'gag')); } Object.defineProperty(globalThis, 'performance', was);
});
