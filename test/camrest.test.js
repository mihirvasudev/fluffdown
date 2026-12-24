// The promise of the privacy page: about 20 seconds after you are back in town the camera is off, whichever way you came.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CamRest, REST, idle, resting } from '../src/camrest.js';

/** The page with a clock of our own. The camera is on, as after any match. */
function page(o = {}) {
  const p = { t: 1000, away: false, stops: 0, app: { mode: 'game', game: { over: false }, town: null, room: null, seeking: false, search: null, ...o } };
  p.app.tracker = { wanted: true, health: { state: 'seeing' }, stop() { this.wanted = false; p.stops++; } }; p.rest = new CamRest(p.app, { now: () => p.t, hidden: () => p.away });
  p.run = (s, each) => { for (let i = 0; i < s; i++) { p.t += 1000; each?.(i); p.rest.tick(); } }; p.town = () => { p.app.mode = 'town'; p.app.town = {}; p.app.game = p.app.guide = null; p.app.room = null; p.app.seeking = false; p.rest.tick(); }; p.on = () => p.app.tracker.wanted; return p;
}
/** On for the first seconds, off soon after the twentieth. */
const goesOff = (p, why, each) => { p.run(17, each); assert.ok(p.on(), `${why}: not at once`); p.run(5, each); assert.ok(!p.on(), `${why}: off after 20 s`); };

test('after a match, whatever the camera says about you meanwhile', () => {
  const p = page(); p.run(300); assert.ok(p.on(), 'never during a match'); p.town(); goesOff(p, 'half in the picture', (i) => { p.app.tracker.health.state = ['seeing', 'nobody', 'dark', 'waking', 'stuck'][i % 5]; });
  p.run(60); assert.equal(p.stops, 1, 'and once is enough');
});
test('after Cancel, and after a search whose window went away in any other manner', () => {
  const search = () => { const p = page({ mode: 'town', town: {}, seeking: true, search: { isConnected: true } }); p.run(120); assert.ok(p.on(), 'on while somebody is being looked for'); return p; };
  let p = search(); p.app.seeking = false; p.app.search.isConnected = false; goesOff(p, 'Cancel');
  p = search(); p.app.search.isConnected = false; goesOff(p, 'the timeout notice, or another window in its place, with seeking left behind');
});
test('after a lesson, also one that was interrupted, and in the dressing room', () => {
  let p = page({ mode: 'guide' }); p.run(200); assert.ok(p.on()); p.town(); goesOff(p, 'lesson over');
  p = page({ mode: 'guide' }); p.app.town = {}; goesOff(p, 'town is there, mode was left behind');
  p = page(); p.town(); p.run(10); p.app.mode = 'home'; p.app.town = null; p.run(8); assert.ok(p.on()); p.run(4); assert.ok(!p.on(), 'the dressing room does not start the count again');
});
test('after a friends’ room, and in it until you are ready', () => {
  const room = (s, go = 0) => ({ m: { go }, mine: { s } }); let p = page({ mode: 'room', room: room(2) }); p.run(200); assert.ok(p.on(), 'ready: it is about to begin'); p.town(); goesOff(p, 'left the room');
  p = page({ mode: 'room', room: room(0, 3000) }); p.run(60); assert.ok(p.on(), 'counting down'); p.app.room = room(0); goesOff(p, 'waiting in the room'); assert.equal(resting({ mode: 'room', room: { m: null } }), true);
});
test('a hidden page does not get the 20 seconds, and a page that slept notices when it wakes', () => {
  let p = page(); p.away = true; p.run(30); assert.ok(p.on(), 'a match goes on'); p.town(); assert.ok(!p.on(), 'the line broke while nobody was looking');
  p = page(); p.town(); p.t += 3600e3; p.rest.tick(); assert.ok(!p.on());
});
test('a hidden page keeps the camera only for a match that is running: not for its results, not for a lesson, not for a search', () => {
  let p = page(); p.away = true; p.run(120); assert.ok(p.on(), 'the match goes on'); p.app.game.over = true; p.run(1); assert.ok(!p.on(), 'it ended while nobody was looking'); assert.ok(p.rest.back(), 'and the raised hand on the results needs it again'); assert.ok(!p.rest.back(), 'once');
  p = page(); p.app.game.over = true; p.run(120); assert.ok(p.on(), 'results you are looking at keep it'); p.away = true; p.rest.tick(); assert.ok(!p.on(), 'and lose it at once');
  p.app.game = null; p.app.wait = {}; p.rest.fresh(); p.app.tracker.wanted = true; p.run(60); assert.ok(p.on(), 'your friend began the next match: on for it'); assert.ok(!p.rest.back(), 'nothing to bring back');
  p = page({ guide: {} }); p.run(300); assert.ok(p.on(), 'a lesson sets the mode of a match'); p.away = true; p.rest.tick(); assert.ok(!p.on() && p.rest.back(), 'and is still only a lesson');
  p = page({ mode: 'town', town: {}, game: null, seeking: true, search: { isConnected: true } }); p.away = true; p.rest.tick(); assert.ok(!p.on() && p.rest.back()); assert.ok(idle({}) && !idle({ wait: {} }));
  p = page({ mode: 'town', town: {}, game: null }); p.app.tracker.wanted = false; p.away = true; p.rest.tick(); assert.ok(!p.rest.back(), 'it was off before');
});
test('a new game gets the camera again, and the full time afterwards', () => {
  const p = page(); p.town(); p.run(19); p.rest.fresh(); p.run(10); assert.ok(p.on(), 'asked for a game in the last second'); p.app.mode = 'game'; p.app.town = null; p.run(90); assert.ok(p.on()); p.town(); goesOff(p, 'second match');
});
test('the page uses this rule, once a second, and has no second one', () => {
  const s = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), privacy = fs.readFileSync(new URL('../public/privacy.html', import.meta.url), 'utf8'); assert.match(s, /setInterval\(\(\) => camRest\.tick\(\), 1000\)/); assert.equal(REST, 20000); assert.match(privacy, /about 20 seconds after you are back in town/);
  const vis = s.slice(s.indexOf("addEventListener('visibilitychange'"), s.indexOf("addEventListener('webglcontextlost'")); assert.match(vis, /document\.hidden\) \{ camRest\.tick\(\)/, 'at once, not a second later'); assert.match(vis, /camRest\.back\(\)/); assert.doesNotMatch(vis, /tracker\.stop/);
  assert.doesNotMatch(s, /tracker\.onHealth/); assert.doesNotMatch(fs.readFileSync(new URL('../src/camcard.js', import.meta.url), 'utf8'), /camRest|\brest\(/, 'what the camera sees never touches the count');
});
