// The planting ring: where the beds are, what grows in them, and that the town stays out of the rules of the matches. No browser, no server.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { ARRIVE, GROWS, HAND, HUSH, ROUND, SEEDS, SIBS, SPACING, SPOTS, TALL, clash, earned, gain, plantAt, robotSeed, seedOf, sibAt, stone, thingAt } from '../shared/ring.js'; import { BEDS, BODY, DOOR, PLACES, SOLID, bedside, roll, solid, stand, step } from '../shared/town.js'; import { season } from '../shared/catalog.js'; import { GAMES } from '../shared/games.js'; import { TOWN, played, rules } from '../server/wire.js';
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), KINDS = Object.keys(GROWS), read = (f) => fs.readFileSync(f, 'utf8'), summer = (t, yes = false) => { const was = season.xmas; season.xmas = () => yes; t.after(() => { season.xmas = was; }); };
test('the beds are far enough apart, out of the way of newcomers, and a phone sees all seven', () => {
  assert.equal(SPOTS.length, 7); for (const [i, a] of SPOTS.entries()) for (const b of SPOTS.slice(i + 1)) assert.ok(d(a, b) >= SPACING); assert.ok(SPOTS.every(([x, z]) => x < ARRIVE.x[0] - 0.5 || x > ARRIVE.x[1] + 0.5 || z < ARRIVE.z[0] - 0.8 || z > ARRIVE.z[1] + 0.8));
  const px = (me, [x, z], w = 390, h = 844) => { const cx = me[0] * 0.93, cz = me[1] * 0.86, pos = [cx, 9, cz + 15], look = [cx, 0.8, cz + 1.3], f = [0, look[1] - 9, look[2] - pos[2]], l = Math.hypot(f[1], f[2]), v = [x - pos[0], 0.5 - pos[1], z - pos[2]], deep = (v[1] * f[1] + v[2] * f[2]) / l; return w / 2 + v[0] / deep * (h / 2) / Math.tan(41 * Math.PI / 360); }; // the town's own camera on a phone of 390 by 844
  assert.ok(SPOTS.every((s) => { const x = px([0, 8.4], s); return x > 12 && x < 378; }), 'from the middle of the arrival strip'); assert.ok(SPOTS.filter((s) => { const x = px([2.5, 8.4], s); return x > 0 && x < 390; }).length >= 4, 'and four from its far end');
});
test('the neighbours of later steps stay clear of the beds, of each other and of the buttons', { skip: !fs.existsSync('src/neighbours.js') }, () => {
  const home = Object.fromEntries([...read('src/neighbours.js').match(/HOMES = \{(.*?)\};/)[1].matchAll(/(\w+): \[(-?[\d.]+), (-?[\d.]+)/g)].map((m) => [m[1], [+m[2], +m[3]]])), big = ['nibbs', 'plume', 'nan'];
  for (const [i, k] of big.entries()) { assert.ok(SPOTS.every((s) => d(home[k], s) >= 3), k); assert.ok(big.slice(i + 1).every((o) => d(home[k], home[o]) >= 3), k); assert.ok(Object.values(PLACES).every((p) => d(p.at, home[k]) >= p.r + 0.5), k); }
});
test('every one of 147,456 ways to plant fills the ring, with no unlucky neighbours', () => {
  let n = 0; for (const order of [[0, 1, 2, 3, 4, 5, 6], [6, 5, 4, 3, 2, 1, 0], [3, 2, 4, 1, 5, 0, 6]]) for (let e = 0; e < 3; e++) for (let c = 0; c < 4 ** 7; c++) { const ring = Array(7).fill(null); let q = c; for (const i of order) { const r = plantAt(ring, i, KINDS[q % 4], e); q = Math.floor(q / 4); if (!r || ring[r.spot]) assert.fail(`${order} ${e} ${c}`); ring[r.spot] = r.thing; } n++; if (!ring.every(Boolean) || clash(ring)) assert.fail(ring.join()); }
  assert.equal(n, 147456); for (const e of [0, 1, 2]) assert.equal(new Set(SPOTS.map((_, i) => stone(i, e))).size, 3, 'sun, moon and rain in every ring'); assert.equal(new Set(KINDS.flatMap((k) => GROWS[k])).size, 12); assert.deepEqual(KINDS, SEEDS); assert.ok([...TALL, ...ROUND].every((x) => KINDS.some((k) => GROWS[k].includes(x))));
});
test('a taken bed: the seed hops on to the nearest free one, and nonsense grows nothing', () => {
  const ring = Array(7).fill(null); ring[3] = 'jelly-armchair'; assert.deepEqual(plantAt(ring, 3, 'dance'), { spot: 2, thing: thingAt(2, 'dance') }); assert.equal(plantAt(ring.map(() => 'grumble-rug'), 3, 'dance'), null); for (const k of ['__proto__', 'constructor', 'blast', '', null, undefined, 3, ['dance']]) assert.equal(plantAt(ring, 0, k), null); for (let i = 0; i < 200; i++) assert.ok(!['dance', 'fight'].includes(robotSeed(['dance', null, 'fight', null, null, null, null], 1)));
});
test('the sleepers wake in one fixed order, and their times are those of the pictures', () => {
  assert.deepEqual(SIBS.map((s) => s.id), ['peep', 'snug', 'boop']); assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(sibAt), [0, 1, 2, 0, 1, 2, 0]); for (const s of SIBS) assert.ok(s.sneeze > 5000 && s.ms > s.sneeze + 2000 && s.ms < 20000, s.id);
  if (fs.existsSync('src/giants/times.json')) assert.deepEqual(SIBS, JSON.parse(read('src/giants/times.json'))); assert.ok(HUSH >= 2620, 'the last thing has landed, also when it is the long first planting');
});
test('a dancer who only ever came a little late still gets a seed, somebody who did nothing does not', () => { assert.ok(earned({ game: 'dance', p: [{ best: 0, score: 586 }] }, 0)); assert.equal(earned({ game: 'dance', p: [{ best: 0, score: 0 }] }, 0), false); assert.equal(earned({ game: 'tennis', p: [{ best: 0, score: 3 }] }, 0), false, 'points somebody else lost'); });
test('every game gives a seed that exists, a hand holds three of a kind, and one single hit has earned one', () => {
  for (const g in GAMES) assert.ok(SEEDS.includes(seedOf(g)), g); for (const g of ['__proto__', 'x', undefined]) assert.equal(seedOf(g), null); const h = {}; for (let i = 0; i < 9; i++) assert.equal(gain(h, 'dance'), i < HAND); assert.deepEqual(h, { dance: HAND }); assert.equal(gain(h, 'x'), false);
  for (const game in GAMES) for (let best = 0; best < 6; best++) { const m = { game, p: [{ best, score: 0 }, { best: 0, score: 0 }] }; assert.equal(earned(m, 0), best > 0, `${game} ${best}`); assert.ok(earned(m, 0) || !played(m, 0), 'never stricter than the ranking'); assert.equal(earned(m, 1), false); } assert.equal(played({ game: 'dance', p: [{ best: 2 }] }, 0), false, 'the ranking stays as strict as it was');
});
test('with the beds in the way a walk still always ends, nobody walks through one, and you can stand at each', (t) => {
  summer(t); const all = [...SOLID, ...BEDS];
  for (let i = 0; i < 3000; i++) { // half of them right across the ring
    const at = () => (i % 2 ? [Math.random() * 12 - 6, Math.random() * 8 + 2] : [Math.random() * 46 - 23, Math.random() * 23 - 11.5]), [x, z] = stand(...at()), [tx, tz] = stand(...at()), hz = [60, 120, 10][i % 3], p = { x, z, tx, tz }; let n = 0, turns = 0, px = 0, pz = 0;
    for (;;) { const a = p.x, b = p.z, on = step(p, 1 / hz); n += 1 / hz; if ((p.x - a) * px + (p.z - b) * pz < -1e-6) turns++; px = p.x - a; pz = p.z - b; if (!on) break; if (n > 14) assert.fail(`never arrived: ${[x, z, tx, tz]}`); if (all.some(([q, r, s]) => Math.hypot(p.x - q, p.z - r) < s + BODY - 0.03)) assert.fail(`went through something: ${[x, z, tx, tz]}`); } assert.ok(turns < 3, `shuffled: ${[x, z, tx, tz]}`);
  }
  SPOTS.forEach((s, i) => { const b = bedside(i), q = stand(...b); assert.ok(d(b, q) < 1e-6 && Math.abs(d(b, s) - 0.78) < 1e-6, `bed ${i}`); }); for (const k in PLACES) assert.deepEqual(stand(...PLACES[k].at), PLACES[k].at, k); for (let i = 0; i < 300; i++) { const x = ARRIVE.x[0] + Math.random() * 5, z = ARRIVE.z[0] + Math.random() * 1.3; assert.deepEqual(stand(x, z), [x, z]); }
  const b = { x: 0, z: 9, vx: 1, vz: -9 }; for (let i = 0; i < 100; i++) { roll(b, 0.05); assert.ok(BEDS.every(([x, z, r]) => Math.hypot(b.x - x, b.z - z) >= r)); }
});
test('at Christmas there are no beds in the way, and everything else is as solid as ever', (t) => { summer(t, true); for (const s of SPOTS) assert.deepEqual(stand(...s), s); assert.deepEqual(solid(), SOLID); assert.notDeepEqual(stand(...DOOR.at), DOOR.at); season.xmas = () => false; assert.deepEqual(solid(), [...SOLID, ...BEDS]); });

// ---------- the fingerprint of the rules ----------
/** Every file that `from` loads, directly or not, and which of them loads a town file. */
const reach = (from) => { const seen = new Set(), uses = [], go = (f) => { if (seen.has(f)) return; seen.add(f); for (const [, what, rel] of read(f).matchAll(/import\s+([^;'"]*?)\s*from\s*'(\.[^']+)'/g)) { const to = path.join(path.dirname(f), rel); if (TOWN.includes(path.basename(to)) && !TOWN.includes(path.basename(f))) uses.push([path.basename(f), path.basename(to), what.replace(/\s/g, '')]); go(to); } }; go(from); return { seen, uses }; };
test('no match is played by a town file: all a match server ever loads from there is the date of Christmas', () => {
  const { seen, uses } = reach('server/relay.js'); assert.ok(seen.has('shared/arena.js') && seen.has('shared/bout.js') && seen.has('shared/match.js'), 'the search really follows the imports'); assert.deepEqual(uses, [['catalog.js', 'town.js', '{isXmas}']]); assert.ok(!seen.has('shared/square.js'));
  assert.deepEqual(reach('shared/games.js').uses, []); assert.deepEqual(reach('shared/robot.js').uses, [], 'no game and no robot goes near one'); assert.match(read('server/relay.js'), /import \{ EMOTES \} from '\.\.\/shared\/catalog\.js'/, 'and of names and outfits it only uses the list of emotes'); assert.doesNotMatch(read('server/relay.js'), /import\(/);
});
test('a change to the town leaves the fingerprint alone, a change to any other rule does not', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fd-ring-')); t.after(() => fs.rmSync(dir, { recursive: true, force: true })); for (const k of ['server', 'shared']) fs.cpSync(k, path.join(dir, k), { recursive: true }); fs.copyFileSync('package.json', path.join(dir, 'package.json'));
  const mine = (await import(pathToFileURL(path.join(dir, 'server', 'wire.js')))).rules, was = mine(), edit = (f, fn) => { const p = path.join(dir, 'shared', f), s = read(p); fn(p); const r = mine(); fs.writeFileSync(p, s); return r; }, add = (p) => fs.appendFileSync(p, '\n// new\n');
  for (const f of fs.readdirSync(path.join(dir, 'shared'))) assert.equal(edit(f, add) === was, TOWN.includes(f), f); assert.equal(edit('ring.js', (p) => fs.rmSync(p)), was, 'a match server from before the ring counts as the same'); assert.equal(mine(), was); assert.equal(rules().length, 16);
});
