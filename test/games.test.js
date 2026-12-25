import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAMES, isGame, referee, tale } from '../shared/games.js';
import { Robot } from '../shared/robot.js';
import { SAY, PLACES, placeAt, stand } from '../shared/town.js';
import { SONGS } from '../shared/songs.js';
import { lucky } from '../src/stats.js';

const here = (p) => new URL(`../${p}`, import.meta.url), plain = (s) => typeof s === 'string' && s.length > 0 && !/[—"<>]|\w'\w/.test(s);

/** A world with its own clock, so a ten-minute match takes no time. Timers and Date.now both run on it. */
function fast(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1e6 });
  return (until, ms, step = 50) => { for (let s = 0; s < ms && !until(); s += step) t.mock.timers.tick(step); };
}
/** Two robots, refereed exactly as on the server and offline. */
function robots(game, song = 0) {
  const out = [[], []]; let ended = 0; const R = [];
  const m = referee({ game, song, now: () => Date.now(), send: (i, x) => { const y = structuredClone(x); out[i].push(y); R[i]?.hear(y); }, onEnd: () => { ended++; } });
  R[1] = new Robot(m);
  if (m.bot) { m.bot(0); m.setReady(0); }
  else { // The older games keep their robot outside, always in seat 1. Seat 0 gets a mirrored view of the same match, so the same robot can sit there too.
    const me = Object.create(m, { p: { get: () => [m.p[1], m.p[0]] } }), of = (i) => 1 - i, swap = (x) => { const y = { ...x }; for (const k of ['who', 'to', 'by', 'from']) if (y[k] === 0 || y[k] === 1) y[k] = of(y[k]); if (Array.isArray(y.scores)) y.scores = [...y.scores].reverse(); return y; };
    me.event = (i, e) => m.event(of(i), e); me.setReady = (i) => m.setReady(of(i)); me.serve = (i, ...a) => m.serve(of(i), ...a); const r = new Robot(me); R[0] = { hear: (x) => r.hear(swap(x)), stop: () => r.stop() };
  }
  return { m, out, ended: () => ended, stop: () => { m.stop(); R.forEach((r) => r?.stop?.()); } };
}

for (const game of Object.keys(GAMES)) test(`${game}: starts, robots play it, and it finishes with a result every screen can tell`, (t) => {
  const go = fast(t), M = robots(game); go(() => M.ended(), 45 * 60000); M.stop();
  assert.equal(M.ended(), 1, 'ends exactly once');
  for (const i of [0, 1]) {
    const start = M.out[i].filter((x) => x.t === 'start'), end = M.out[i].filter((x) => x.t === 'end'); assert.ok(start.length >= 1 && Number.isFinite(start[0].at), `seat ${i} hears the start`); assert.equal(end.length, 1, `seat ${i} hears one end`);
    const e = end[0]; assert.equal(e.scores.length, 2); assert.ok(e.scores.every(Number.isFinite)); assert.equal(e.stats.length, 2); assert.ok((GAMES[game].team ? [-2] : [-1, 0, 1]).includes(e.winner), `winner ${e.winner}`);
    if (GAMES[game].team) assert.ok(e.wave >= 1 && typeof e.saved === 'boolean', 'a team hears how far it got');
    assert.ok(['win', 'lose', 'tie', null, undefined].includes(M.m.outcome?.(i))); said(tale(game, e, i));
  }
  assert.ok(M.m.p.every((p) => Number.isFinite(p.score) && Number.isFinite(p.best)), 'the ranking can read it'); assert.ok(Math.max(...M.m.p.map((p) => p.best)) >= 1, 'somebody really played');
});
for (const game of Object.keys(GAMES)) test(`${game}: the page notices the first thing that goes right for you`, (t) => { // for the counting: src/stats.js only knows the referee's words, so a new referee must not lose it
  const go = fast(t), M = robots(game); go(() => M.ended(), 45 * 60000); M.stop(); const end = M.out[0].find((x) => x.t === 'end');
  for (const me of [0, 1]) { const n = M.out[me].filter((x) => lucky(game, x, me)).length; if (game === 'tennis' || game === 'blast') assert.equal(n, end.scores[me]); else assert.equal(n > 0, end.stats[me].best > 0); } assert.ok(M.out[0].some((x) => lucky(game, x, 0) || lucky(game, x, 1)));
});
/** Everything the end screens print is there, short and clean. */
function said(T) {
  assert.ok(['win', 'lose', 'tie', 'team'].includes(T.res)); for (const k of ['word', 'line', 'title']) assert.ok(plain(T[k]), `${k}: ${T[k]}`); assert.equal(T.unit.length, 2); assert.ok(T.unit.every(plain)); assert.equal(T.big.length, 2); assert.ok(T.big.every(Number.isFinite)); assert.ok(T.lines.length >= 1 && T.lines.every(plain)); assert.ok(!/undefined|NaN|null/.test(JSON.stringify(T)));
}
test('every ending of every game reads well from both seats', () => {
  const st = { best: 1, perfect: 1, supers: 1 }, none = {};
  for (const g in GAMES) for (const stats of [[st, none], [none, none], undefined]) for (const seat of [0, 1]) for (const winner of GAMES[g].team ? [-2] : [-1, 0, 1]) for (const saved of GAMES[g].team ? [true, false] : [false]) {
    const T = tale(g, { t: 'end', winner, scores: winner === -1 ? [3, 3] : [5 - 3 * winner, 2 + 3 * winner], wave: 3, saved, stats }, seat); said(T); if (winner >= 0) assert.equal(T.res, winner === seat ? 'win' : 'lose');
  }
  assert.deepEqual(tale('fight', { winner: 0, scores: [2, 1], stats: [st, st] }, 0).unit, ['rounds', 'round']);
  assert.match(tale('zombies', { winner: -2, wave: 15, saved: true, scores: [0, 0], stats: [st, st] }, 0).word, /saved the fair/); assert.equal(tale('zombies', { winner: -2, wave: 2, saved: false, scores: [0, 0], stats: [st, st] }, 0).res, 'team');
  assert.equal(tale('zombies', { winner: -2, wave: 2, scores: [0, 0], stats: [st, st] }, 0).lines[0], '1 head bonk');
});
test('every game has all that the screens need', () => {
  assert.deepEqual(Object.keys(GAMES), ['dance', 'tennis', 'zombies', 'blast', 'fight']); const loops = JSON.parse(fs.readFileSync(here('public/audio/manifest.json'), 'utf8')), css = fs.readFileSync(here('src/picks.css'), 'utf8');
  for (const [k, g] of Object.entries(GAMES)) {
    for (const f of ['name', 'tab', 'go', 'ask', 'want', 'note']) assert.ok(plain(g[f]) && g[f].length < 40, `${k}.${f}`); assert.ok(g.tab.length <= 9, 'fits a small button'); assert.match(g.ask, /\?$/); assert.match(SAY[g.say], /\?$/, `${k} can be asked for in town`);
    assert.equal(g.art.length, 3); for (const a of g.art) assert.ok(fs.statSync(here(`public/art/${a}.png`)).size < 60000, `${a} is there and small`); assert.ok(g.how.length >= 2 && g.how.length <= 4 && g.how.every((l) => plain(l) && l.length < 60), `${k}.how`);
    for (const w of ['touch', 'keys']) { if (['zombies', 'blast', 'fight'].includes(k)) assert.ok(g[w], `${k} tells what to do without a camera`); if (g[w]) { assert.ok(g[w].length >= 2 && g[w].length <= 4 && g[w].every((l) => plain(l) && l.length < 60), `${k}.${w}`); assert.doesNotMatch(g[w].join(' '), /head|hands? up|lean|fists/i, `${k}.${w} asks for no body`); } }
    assert.ok(g.music === null ? k === 'dance' && SONGS.length > 0 : JSON.stringify(loops).includes(g.music), `${k} has music`); assert.ok(css.includes(`.${k}{--g:`), `${k} has a colour`);
  }
  assert.equal(new Set(Object.values(GAMES).map((g) => g.say)).size, 5);
  for (const bad of ['constructor', '__proto__', '', null, 3, ['dance']]) assert.equal(isGame(bad), false);
});
test('each game has a place in town that you can stand in', () => {
  for (const p of ['dance', 'tennis', 'zombies', 'fight']) { const [x, z] = stand(...PLACES[p].at); assert.equal(placeAt(x, z), p); assert.ok(plain(PLACES[p].say)); }
});

test('a match that ends normally never says that somebody left: no referee uses the names the server writes on it', () => {
  for (const game of Object.keys(GAMES)) { const r = referee({ game, song: 0, send() {}, onEnd() {} }); for (const k of ['gone', 'quit', 'win', 'far']) assert.equal(r[k], undefined, `${game}.${k}`); r.stop?.(); }
});
test('the end of a match: each game says when the card comes, and the six wait in tennis and in the ring', () => {
  const page = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), when = page.match(/setTimeout\(card, (.+?)\); g\.skip = card/)?.[1]; assert.ok(when);
  const at = (last, T = {}, m = {}) => new Function('T', 'm', 'app', `return ${when}`)(T, m, { last }); assert.equal(at('dance'), 3000); assert.equal(at('fight'), 1600); assert.equal(at('zombies', {}, { short: 1 }), 1000); assert.equal(at('zombies'), 3000); assert.equal(at('tennis', { card: 4200 }), 4200, 'he may finish what he is doing');
  assert.deepEqual(page.match(/const SIX = \[([^\]]*)\]/)?.[1].match(/\w+/g), ['tennis', 'fight', 'dance']);
});
