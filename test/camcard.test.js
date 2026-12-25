// Camera or fingers: asked once, before every way into a game. And nothing about the camera ever lies on the game: measured in the browser with tools/overlap.mjs; this keeps the rules from getting lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const css = (f) => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
/** The content of every @media block with exactly this condition. */
const media = (s, q) => s.split('\n').filter((l) => l.startsWith(`@media ${q}{`)).join('\n');
const low = '(max-height:560px)', tall = '(max-width:980px) and (min-height:561px)';

const card = css('camcard.css'), main = css('main.js');

test('the slot is on the screen at every size, and the big words begin beside or below it', () => {
  const px = (s, k) => +(s.match(new RegExp(`${k}:(?:calc\\()?(\\d+)px`))?.[1] || 0), t = media(card, tall).split('\n')[0], l = media(card, low).split('\n')[0]; const w = px(t, '--sw'), right = +t.match(/--sx:calc\(100vw - (\d+)px/)[1]; assert.ok(right >= w + 8 && right <= 104, 'upright: against the right edge'); assert.ok(px(l, '--sy') + px(l, '--sh') <= 180);
  assert.match(css('dance.css'), /#hud\.dg \.bigmsg\{top:auto;[^}]*bottom:/, 'dance.css: far below it, on the floor'); for (const f of ['tennis.css', 'arena.css']) assert.match(css(f), new RegExp(`body\\.camslot[^{]*\\.(?:bigmsg|ar-word)[^{]*\\{[^}]*right:${Math.max(106, right)}`.replace('106', '10[6-9]')), `${f}: beside it on upright phones`);
  assert.match(css('fight.css'), /body\.camslot:not\(\.training\) \.ft \.ft-word\.xl:not\(\.ko\)\{top:calc\(var\(--sy\) \+ var\(--sh\)/); for (const f of ['dance.css', 'tennis.css', 'fight.css', 'arena.css', 'guide.css', 'training.css']) assert.doesNotMatch(css(f), /camcard|camchip|has\(#selfie/, `${f} only knows body.camslot`);
});
test('nothing about the camera lies on menus, windows and full-screen moments', () => {
  const rules = card.split('}').filter((r) => /\{visibility:hidden$/.test(r)).map((r) => r.replace(/\/\*[^]*?\*\//g, '')).join(','); for (const q of ['body:has(.modal) :is(.camcard,.camsign', 'body:has(#game-ui .menu) :is(.camcard,.camsign)', 'body:is(:has(.versus),:has(.ft.film)', ':has(#pops :is(.splash,.finale))']) assert.ok(rules.includes(q), q); assert.match(main, /insertAdjacentHTML\('beforeend', `<div class="menu panel">/, 'the menu is still called that');
});
test('one question before the first game, and no other way to the camera', async () => {
  for (const f of ['go(g)', 'learn(g)', 'findSomeone(again)', 'robot(offline, who, again)']) assert.match(main.slice(main.indexOf(`async function ${f}`), main.indexOf(`async function ${f}`) + 260), /await decide\(\)/, f); const room = css('room.js'); assert.match(room, /async ready\(\) \{[^;]*;?[^;]*if \(!\(await ui\.decide\(\)\)/); assert.match(room, /async learn\(g, then = 0\) \{ if \(!\(await this\.ui\.decide\(\)\)/);
  assert.match(main, /m\.t === 'ask' \|\| \(m\.t === 'answer' && m\.yes\)\) && !app\.cam/, 'asking and saying yes in town'); assert.match(main, /function camera\(\) \{ if \(app\.cam !== 'on'\) return;/); assert.match(main, /function wakeUp\(g\) \{ if \(app\.cam === 'on'/); for (const c of ['tracker.start(', 'tracker.prepare(']) assert.equal(main.split(c).length, 2, `${c} in one place`);
  const { cardOf, letGo, WAYS } = await import('../src/camcard.js'); assert.equal(WAYS.off.name, 'Keys', 'no fingers here'); assert.equal(cardOf({ state: 'off', since: 0 }, 1e6), '', 'touch: never a word about the camera');
  const to = [], g = { inp: 'hand', way: 'cam', bodyAt: 5, use_(k) { to.push(k); this.inp = k; } }; letGo({ G: g }); assert.deepEqual([to, g.way, g.bodyAt < 0], [['keys'], '', true], 'the game that is running changes at once'); letGo(null);
});
test('the rules exist for fingers and for keys in every game, and do not mention the body', async () => { const { GAMES } = await import('../shared/games.js'), { HOW } = new Function(`const GAMES={};${css('picks.js').match(/export const HOW = \{[^]*?\n\};/)[0].replace('export ', '')} return { HOW }`)(); assert.ok(!GAMES.dance.touch && !GAMES.tennis.touch, 'shared/ is compared by every match server: words for the eyes stay out of it'); for (const [k, g] of Object.entries(GAMES)) for (const w of ['touch', 'keys']) { const how = g[w] || HOW[k]?.[w]; assert.ok(how?.length >= 2 && how.length <= 4, `${k}.${w}`); for (const l of how) assert.ok(l.length < 60 && !/camera|hand up|your arm|jump, or|lean/i.test(l), l); } });
test('an offline match that is over does not turn down the next one: Play again after the server came back', () => {
  const s = css('main.js'), busy = s.match(/const busy = \(\) => (.*);/)[1], no = s.match(/if \(m\.t === 'match'\) \{ if \((.*?)\) return net\.send\(\{ t: 'leave' \}\)/)[1], refuses = (app) => !!new Function('app', 'isGame', 'm', `const busy = () => ${busy}; return ${no}`)({ link: { local: true }, ...app }, () => true, { game: 'dance' });
  assert.ok(!refuses({ game: { over: true } }), 'its results are up'); assert.ok(refuses({ game: { over: false } }), 'in the middle of it'); assert.ok(refuses({ wait: {} }), 'about to begin'); assert.ok(!refuses({ link: null, game: { over: false } }));
});
test('a dance match takes its floor discs and spotlights with it', () => { const d = css('dance.js').match(/\n  dispose\(\) \{.*/)[0]; assert.match(d, /\[\.\.\.this\.pads, \.\.\.this\.spot\]\) \{ m\.geometry\.dispose\(\); m\.material\.dispose\(\)/); });
test('held sideways the round buttons stand in one row: a column would reach the buttons of the fight and the dance, and a tap on Power would switch the camera on', () => {
  const l = media(card, low); assert.match(l, /\.gbar\{[^}]*flex-direction:row/); assert.ok(+l.match(/\.gbar \.btn\{width:(\d+)px/)[1] <= 44);
});
test('a camera that broke down is nobody’s choice: fingers fill in, and nothing about it is saved', () => {
  const store = {}, app = { profile: 1, cam: 'on', game: null }, calls = []; const save = main.match(/  (save\(\) \{.*?\}),?\s*\n/)[1], set = main.match(/\nfunction setWay\(w, lent = ''\) \{[^]*?\n\}/)[0], mend = main.match(/\nfunction mend\(\) \{.*\}/)[0];
  const f = new Function('app', 'store', 'tracker', 'letGo', 'camCard', 'busy', 'camRest', 'wakeUp', `Object.assign(app, { ${save} }); ${set}; ${mend}; return { setWay, mend }`)(app, (k, v) => { store[k] = v; }, { stop() { calls.push('stop'); }, ask: async () => {} }, () => {}, { again() {} }, () => true, { fresh() {} }, () => {});
  f.setWay('off', 'breaks'); app.save(); assert.deepEqual([app.cam, store.fd_cam, store.fd_camoff], ['off', 'on', undefined]); app.game = { over: false }; f.mend(); assert.equal(app.cam, 'off', 'not in the middle of the match'); app.game = null; f.mend(); assert.equal(app.cam, 'on', 'the next match tries again');
  f.setWay('off', 'webgl'); f.mend(); assert.deepEqual([app.cam, store.fd_cam], ['off', 'on'], 'this device cannot: not before the next visit'); f.setWay('off'); assert.deepEqual([store.fd_cam, store.fd_camoff], ['off', true], 'but what the player says is kept');
});
