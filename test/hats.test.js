import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { FESTIVE, LOOK, cleanLook, randomLook, season } from '../shared/catalog.js'; import { styleOf } from '../shared/bout.js'; import { isXmas } from '../shared/town.js'; import { XMAS } from '../src/xmas.js'; import { festive } from '../src/audio.js'; import { plan } from '../vite.config.js';
// a pretend drawing board: faces are drawn with a 2D canvas, and node has none
const pen = new Proxy({}, { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => { o[k] = v; return true; } }); globalThis.document = { createElement: () => ({ getContext: () => pen }), createElementNS: () => ({ getContext: () => pen }) };
const { Avatar, hatTop, worn } = await import('../src/avatar.js'), { Box3 } = await import('three');
const bare = { species: 0, build: 0, c1: 1, c2: 10, pattern: 0, eyes: 0, hat: 0, face: 0, top: 0, c3: 6, legs: 0, c4: 13, back: 0 };
test('old hat numbers mean what they always meant, and the Christmas hats come after them', () => {
  assert.deepEqual(LOOK.hat, ['None', 'Beanie', 'Backwards cap', 'Bucket hat', 'Headphones', 'Crown', 'Bandana', 'Mohawk', 'Santa hat', 'Reindeer antlers', 'Snowman head']); assert.equal(FESTIVE, 8); for (let h = 0; h < 11; h++) assert.equal(cleanLook({ ...bare, hat: h }).hat, h); assert.equal(cleanLook({ ...bare, hat: 11 }).hat, 0);
});
test('a bare head wears a Santa hat at Christmas on screen only', () => {
  assert.equal(worn(bare, true), 8); assert.equal(worn(bare, false), 0); assert.equal(worn({ ...bare, hat: 5 }, true), 5); assert.equal(worn({ ...bare, bare: true }, true), 0, 'whoever picks None gets it'); assert.equal(cleanLook({ ...bare, bare: true }).bare, true, 'and the others see it too'); for (const no of [{ bare: 1 }, { bare: 'rude' }, { bare: true, hat: 5 }, {}]) assert.ok(!('bare' in cleanLook({ ...bare, ...no })), 'only ever a plain yes, on a bare head');
  const look = Object.freeze({ ...bare }), style = styleOf(look), a = new Avatar(look); assert.equal(a.look, look); assert.equal(a.look.hat, 0); assert.equal(styleOf(a.look), style, 'the fighting style goes by what was chosen'); a.dispose();
});
test('Christmas is 1 December to 6 January, on the server and on the page', async () => {
  const on = [[11, 1], [11, 24], [11, 31], [0, 1], [0, 6]], off = [[10, 30], [0, 7], [5, 15]]; for (const [m, d] of on) assert.ok(isXmas(new Date(2026, m, d, 23)), `${m} ${d}`); for (const [m, d] of off) assert.ok(!isXmas(new Date(2026, m, d)), `${m} ${d}`);
  assert.equal(season.xmas(), XMAS); assert.equal((await import('../shared/catalog.js?own')).season.xmas(), isXmas(), 'a second copy, as the server has it');
});
test('random looks are festive at Christmas and never afterwards', () => {
  const was = season.xmas, n = () => { let k = 0; for (let i = 0; i < 4000; i++) { const l = randomLook(); assert.deepEqual(cleanLook(l), l); if (l.hat >= FESTIVE) k++; } return k / 4000; }; season.xmas = () => true; const yes = n(); season.xmas = () => false; const no = n(); season.xmas = was; assert.ok(yes > 0.44 && yes < 0.56, `${yes}`); assert.equal(no, 0);
});
test('every Christmas hat fits every character and build, and its loose parts really swing', () => {
  for (let species = 0; species < 8; species++) for (let build = 0; build < 3; build++) for (const hat of [8, 9, 10]) {
    const a = new Avatar({ ...bare, species, build, hat, top: species % 6, back: species % 6 }), plain = new Avatar({ ...bare, species, build, hat: 1 }), extra = a.springs.length - plain.springs.length, name = `${LOOK.species[species]} ${build} ${LOOK.hat[hat]}`; assert.ok(extra >= 1, name); let swing = 0; a.update(0.016, 0); a.hop(4);
    for (let i = 0; i < 40; i++) { a.update(0.016, i / 30); for (const s of a.springs.slice(-extra)) swing = Math.max(swing, Math.abs(s.a) + Math.abs(s.b)); } assert.ok(swing > 0.05 && swing <= 1.4, `${name} ${swing}`); a.root.traverse((o) => { if (o.isMesh && !o.userData.hull) { const p = o.geometry.attributes.position.array; for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) assert.fail(`${name} has a hole in it`); } }); a.dispose(); plain.dispose();
  }
});
test('whatever lands on somebody lands on the hat: not in their face, and not in the air above', () => {
  const top = (hat) => { const a = new Avatar({ ...bare, species: 3, hat, bare: true }, { mode: 'mirror' }); a.update(0.05, 0); a.root.updateMatrixWorld(true); const y = new Box3().setFromObject(a.head, true).max.y; a.dispose(); return y; }, low = top(0); for (let hat = 0; hat < LOOK.hat.length; hat++) { const up = top(hat) - low, put = hatTop({ ...bare, hat, bare: true }); assert.ok(put <= up + 0.02 && put >= up - 0.12, `${LOOK.hat[hat]}: ${put.toFixed(2)}, it is ${up.toFixed(2)} high`); }
});
test('Christmas sounds are listed, there, small, and in nobody’s pack', () => {
  const man = JSON.parse(fs.readFileSync('public/audio/manifest.json')), l = festive(man), kb = (k) => fs.statSync(`public/audio/${k}.mp3`).size / 1024; assert.deepEqual([...l].sort(), ['sleigh', 'snowsplat', 'snowthrow', 'tinsel']); assert.equal(l.at(-1), 'tinsel', 'the big one comes last'); assert.ok(man.songs.tinsel.loop && man.songs.tinsel.secs >= 45 && man.songs.tinsel.secs <= 60);
  assert.ok(l.slice(0, 3).reduce((s, k) => s + kb(k), 0) < 40 && kb('tinsel') < 1000); const { home, need } = plan(man); for (const k of l) { assert.ok(!home[k]); for (const g in need) assert.ok(!need[g].includes(k)); } assert.deepEqual(festive(null), []);
});
test('two pictures at the very same moment do no harm: no hole in a tail or a cape, not then and not later', () => {
  const say = console.error; let holes = 0; console.error = () => holes++; try { for (const back of [0, 1, 4]) for (const steps of [[0, 0.016, 0.016], [0.016, 0, 0.016]]) { const a = new Avatar({ ...bare, species: 1, back }); for (const [i, dt] of steps.entries()) { a.snap = true; a.update(dt, i); } assert.ok(Number.isFinite(a.energy + a.lag.x + a.lag.y), `${back} ${steps}`); a.root.traverse((o) => { if (o.isMesh) { o.geometry.boundingSphere = null; o.geometry.computeBoundingSphere(); assert.ok(Number.isFinite(o.geometry.boundingSphere.radius), `${back} ${steps}`); } }); a.dispose(); } } finally { console.error = say; } assert.equal(holes, 0);
});
