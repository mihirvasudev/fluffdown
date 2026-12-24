// The page's side of Zombies and Blast without a page: who has the aim, the hand or the head, and what the screen asks for. The real methods run, only the pictures and sounds are missing.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as mod from 'node:module';
import { KINDS, KNOWS, PUNCH, REST } from '../shared/arena.js';
const can = !!mod.registerHooks; let ArenaGame, THREE; const nothing = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'then' ? undefined : nothing), set: () => true, apply: () => nothing, construct: () => nothing });
if (can) {
  mod.registerHooks({ load: (url, ctx, next) => (/\.css$/.test(url) ? { format: 'module', source: '', shortCircuit: true } : next(url, ctx)) }); const put = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  put('matchMedia', () => ({ matches: false, addEventListener() {} })); put('navigator', { userAgent: '', maxTouchPoints: 0 }); put('window', globalThis); put('location', { hostname: 'x', search: '', href: '' }); put('localStorage', {}); put('innerWidth', 1400); put('innerHeight', 880); put('addEventListener', () => {}); put('document', { pointerLockElement: null, createElement: () => nothing, addEventListener() {}, documentElement: nothing, body: nothing, querySelector: () => null });
  THREE = await import('three'); ({ ArenaGame } = await import('../src/arena.js'));
}
/** A player in an open corner of the fairground with a head in sight and, if you like, a hand. mon: [kind, metres away, radians to the right]. go(seconds) plays on. */
const scene = ({ duel = false, hand = null, mon = [], low = false } = {}) => {
  const G = Object.create(ArenaGame.prototype), sent = [], H = { aiming: !!hand, aim: hand || { x: 0, y: 0 }, low, all: [], both: false }, D = { ok: true, turn: 0, nod: 0, lean: 0 }, cam = new THREE.PerspectiveCamera(60, 1.6, 0.1, 100), said = [];
  Object.assign(G, { app: { tracker: { state: 'on', hands: H, head: D, draw() {} }, audio: { on: false } }, link: { now: () => 0, send: (m) => sent.push(m.e) }, duel, train: false, seat: 0, W: { cam, shake: 0, punch: 0, confetti: nothing }, fx: nothing, bang: nothing, $: nothing, av: [nothing, nothing], me: { x: 9, z: 14, yaw: 0, pitch: 0, hp: 100, max: 100, state: 0, cash: 0, guns: [[0, 0]], cur: 0, perks: [], mana: 0, fx: 0 }, you: { tr: { x: 20, z: 14 }, state: 0, fx: 0 }, mon: new Map(), drops: new Map(), T: 10, t0: 1, lag: 0, open: [true, true], cross: { x: 0, y: 0 }, tgt: { m: null }, ammo: 1e9, next: 0, rest: 0, reT: 0, sentAt: 0, sent: [0, 0, 0], ptr: new Map(), keys: new Set(), stick: { x: 0, y: 0 }, inp: 'hand', inpT: -9, spellN: 0, roll: 0, recoil: 0, arms: [null, null], dom: {}, turnV: 0, swayX: 0, muzzle: { x: 0, y: 1, z: 0 }, dwell: 0, useT: 0, dim: 0, chaos: -1, chaosT: 0, gold: 0, castAt: [-9, -9, -9, -9], gunsAmmo: {}, score: [0, 0] });
  for (const k of ['word', 'folk', 'pop', 'num', 'snd', 'hitMark', 'thunk', 'learned', 'fly_', 'flinch', 'offHat', 'on_nomana', 'small', 'say']) G[k] = () => {}; G.put = (k, v) => { if (k === 'eye' && v !== said.at(-1)) said.push(v); };
  mon.forEach(([kind, d, a], id) => { const k = KINDS[kind], x = 9 + d * Math.sin(a), z = 14 - d * Math.cos(a); G.mon.set(id, { id, kind, k, size: 1, born: 0, vx: x, vz: z, y: 0, hit: 0, pend: [], hp: 100, top: 1e9, tr: { h: [0] }, spots: [], lost: 0, yaw: 0, ph: 0 }); });
  return { G, H, D, sent, said, shots: () => sent.filter((e) => e.k === 'f'), go(secs, dt = 1 / 60) { for (let t = 0; t < secs; t += dt) { G.T += dt; G.next = 0; G.inputs(dt, true); G.steer(dt, true); G.camOn = true; G.eyes(); } } };
};
const t_ = (name, f) => test(name, { skip: !can && 'needs a newer node' }, f);

t_('a raised hand that points at nobody lends the aim to the head, and has it back the moment it points at somebody', () => {
  const s = scene({ hand: { x: 0, y: -1 }, mon: [[0, 7, 0.45]] }); s.go(0.2); assert.equal(s.shots().length, 0, 'the hand has a moment to itself'); s.go(1.3); assert.ok(s.G.lent); assert.ok(s.shots().some((e) => e.h.length), 'nobody shoots while a monster stands there');
  s.H.aim = { x: s.G.cross.x / 0.88, y: s.G.cross.y / 0.8 }; s.go(1 / 60); assert.equal(s.G.lent, false); s.go(3); assert.equal(s.G.lent, false, 'a hand that points at somebody never loses the aim');
});
t_('when a match starts the page says what it knows, with or without a memory of the last one, and also if the browser refuses to remember', () => {
  const start = (had, broken) => { const s = scene(); s.G.app.audio.play = () => {}; s.G.app.closeVersus = () => {}; const put = (v) => Object.defineProperty(globalThis, 'localStorage', { value: v, configurable: true, writable: true }), old = globalThis.localStorage; put(broken ? new Proxy({}, { get() { throw new Error('no'); } }) : { fd_had0: had }); try { s.G.msg({ t: 'start', at: 4000 }); } finally { put(old); } return s.sent.filter((e) => e.k === 'm'); };
  assert.deepEqual(start(undefined), [{ k: 'm', v: KNOWS }]); assert.deepEqual(start('[4,1,2,3,0]'), [{ k: 'm', v: KNOWS, had: [4, 1, 2, 3, 0] }]); assert.deepEqual(start('{oops'), [{ k: 'm', v: KNOWS }]); assert.deepEqual(start('', true), [{ k: 'm', v: KNOWS }]);
});
t_('against another player the hand aims for itself', () => { const s = scene({ duel: true, hand: { x: 0, y: -1 } }); s.G.you.tr = { x: 11, z: 8 }; s.go(3); assert.ok(!s.G.lent); assert.equal(s.shots().length, 0); });
t_('a hand that points high hits the head, the head alone hardly ever does', () => {
  const part = (s) => { s.go(1.5); const l = s.shots(); assert.ok(l.length > 5); return l.slice(5).filter((e) => e.h[0]?.[1] === 1).length / (l.length - 5); }; assert.ok(part(scene({ mon: [[0, 6, 0]] })) < 0.1); assert.ok(part(scene({ hand: { x: 0.03, y: 0.06 }, mon: [[0, 6, 0]] })) > 0.9);
});
t_('a hand that was only put down gives the aim away at once; one that got lost is waited for', () => {
  const first = (low) => { const s = scene({ hand: { x: 0, y: -1 }, mon: [[0, 7, 0.4]], low }); s.go(0.1); s.H.aiming = false; s.go(0.45); return s.shots().filter((e) => e.h.length).length; }; assert.ok(first(true) > 0); assert.equal(first(false), 0);
});
t_('Hand up: not while you hit something, only after three seconds of nothing, and three times a match at most', () => {
  const s = scene({ mon: [[0, 7, 0]] }); s.go(8); assert.deepEqual(s.said.filter(Boolean), [], 'it works without a hand, so nobody is told off'); s.G.shoot = () => false; s.go(2.5); assert.ok(!s.said.includes('hand')); s.go(1); assert.ok(s.said.includes('hand')); s.go(60); assert.equal(s.said.filter((v) => v === 'hand').length, 3);
});
t_('turning your head towards a friend who is down goes faster, turning away does not', () => {
  const turn = (state, way) => { const s = scene(); s.G.you = { tr: { x: 0, z: 14 }, state, fx: 0 }; s.D.turn = -way; s.go(0.4); return Math.abs(s.G.me.yaw); }; assert.ok(turn(1, 1) > turn(0, 1) * 1.3); assert.equal(turn(1, -1), turn(0, -1));
});
t_('no power for a spell: both hands push instead, and the referee is told who walks by leaning', () => {
  const s = scene({ mon: [[0, 2, 0]] }); s.go(0.3); assert.equal(s.sent.find((e) => e.k === 'm').c, 1); s.H.both = true; s.go(0.3); const p = s.sent.filter((e) => e.k === 'p'); assert.equal(p.length, 1); assert.equal(p[0].m, 'palm'); assert.ok(s.G.arms[0]?.m === 'palm' && s.G.arms[1]?.m === 'palm'); assert.ok(PUNCH.palm.dmg < PUNCH.jab.dmg / 2);
  const k = scene(); k.G.inp = 'keys'; k.D.ok = false; k.go(0.3); assert.equal(k.sent.find((e) => e.k === 'm').c, undefined);
});
t_('the hand rests: said at once and only then, and every shot of the head says so too', () => {
  const s = scene({ hand: { x: 0, y: 0 }, low: true, mon: [[0, 6, 0]] }), said = () => s.sent.filter((e) => e.k === 'm').at(-1)?.l; s.go(1); assert.equal(said(), undefined); assert.ok(s.shots().every((e) => e.l === undefined)); s.H.aiming = false; s.go(0.25); assert.equal(said(), undefined, 'not at once'); s.go(0.3); assert.equal(said(), 1); s.sent.length = 0; s.go(2); assert.ok(s.shots().length > 3); assert.ok(s.shots().every((e) => e.l === 1 && e.h[0]?.[1] !== 1));
  s.H.aiming = true; s.go(1 / 60); assert.equal(said(), undefined); assert.ok(s.sent.some((e) => e.k === 'm'), 'the referee hears it in the same picture'); assert.equal(s.G.resting, false); const lost = scene({ hand: { x: 0, y: 0 }, mon: [[0, 6, 0]] }); lost.go(1); lost.H.aiming = false; lost.go(0.7); assert.equal(lost.G.resting, false, 'a hand the camera lost for a moment is not at rest'); lost.go(0.6); assert.equal(lost.G.resting, true);
});
t_('the surprise is ready only when the referee says so, and goes off at somebody the hand points at', () => {
  const s = scene({ mon: [[0, 6, 0]], low: true }); s.go(4); assert.ok(!s.G.wow); s.G.on_charge({ ms: 1700 }); s.go(1); assert.ok(!s.G.wow); s.go(1); assert.ok(s.G.wow); s.go(1); assert.ok(s.shots().every((e) => !e.b), 'not while the head aims'); s.H.aim = { x: 0, y: -0.05 }; s.H.aiming = true; s.sent.length = 0; s.go(1.5); const big = s.shots().filter((e) => e.b); assert.equal(big.length, 1); assert.ok(big[0].h.length && !big[0].l); assert.ok(!s.G.wow);
  const c = scene({ mon: [[0, 6, 0]], low: true }); c.go(1); c.G.on_charge({ ms: 1700 }); c.go(1); c.H.aiming = true; c.go(0.1); c.H.aiming = false; c.go(1.5); assert.ok(!c.G.wow, 'lifted too early: from the beginning');
});
t_('pocket reload: with nobody about or hardly a shot left, never a good load in the middle of a fight; and lifting the hand is the slap', () => {
  const run = (mon, ammo, resting = true) => { const s = scene({ mon, low: true, hand: resting ? null : { x: 0, y: 0 } }); s.G.ammo = ammo; if (mon.length) s.G.shoot = () => false; s.go(1.2); return s; }, asked = (s) => s.sent.some((e) => e.k === 'r'); assert.ok(asked(run([], 9))); assert.ok(!asked(run([], 13)), 'one shot missing is no reason'); assert.ok(!asked(run([], 9, false))); assert.ok(!asked(run([[0, 5, 0]], 9))); assert.ok(!asked(run([[0, 5, 2.6]], 9)), 'behind you is a fight, too'); assert.ok(asked(run([[0, 5, 0]], 2)));
  const s = run([], 9); s.G.reT = 0; s.G.ammo = 5; s.G.reload(); const n = s.G.reN; s.G.on_pocket({ ms: 630 }); assert.ok(Math.abs(s.G.reN - 0.63) < 1e-9 && s.G.reN < n); s.go(0.35); assert.ok(s.G.reT > 0); s.H.aiming = true; s.go(1 / 60); assert.equal(s.G.reT, 0); assert.ok(s.G.gold > 0, 'golden'); assert.ok(s.sent.some((e) => e.k === 'r' && e.q === 1)); assert.ok(REST.load < 1);
});
t_('without a camera: quiet for a moment is rest, and the next shot is the surprise', () => {
  const s = scene({ mon: [[0, 6, 0]] }); s.G.inp = 'keys'; s.D.ok = false; s.G.clicked = true; s.G.trig = true; s.go(1); assert.ok(s.shots().length > 2 && s.shots().every((e) => !e.l && !e.b)); assert.ok(!s.G.resting); s.G.trig = false; s.go(0.8); assert.ok(s.G.resting); s.G.on_charge({ ms: 1700 }); s.go(2); assert.ok(s.G.wow); s.sent.length = 0; s.G.trig = true; s.go(0.6); assert.equal(s.shots()[0].b, 1); assert.equal(s.shots().filter((e) => e.b).length, 1); assert.ok(s.shots().every((e) => !e.l));
});
t_('an auto bonk never gets in the way of the blaster, and nothing of all this in the lessons', () => {
  const s = scene({ mon: [[0, 2, 0]], low: true }); s.go(1); s.G.on_bonk({ who: 0, id: 0, s: -1 }); assert.equal(s.G.arms[0].m, 'jab'); assert.equal(s.G.arms[1], null); const n = s.shots().length; s.go(0.4); assert.ok(s.shots().length > n); const t = scene({ low: true }); t.G.train = true; t.go(3); assert.ok(!t.G.resting && t.sent.every((e) => !e.l));
});
test('the recorder keeps its own clock, and writes down who was there to aim at and what the server answered, but no snapshot storm and nothing private', async () => {
  const vm = await import('node:vm'), fs = await import('node:fs'), saved = [], beats = [], on = {}; let clock = 0; class Rec { static isTypeSupported() { return true; } } class WS { constructor() { this.l = []; } send() {} addEventListener(k, f) { this.l.push(f); } say(m) { for (const f of this.l) f({ data: JSON.stringify(m) }); } }
  const el = () => ({ style: {}, blur() {}, kids: [], append(...l) { this.kids.push(...l); }, replaceChildren(...l) { this.kids = l; } }), body = el(), near = { t: 777, m: 'jab', was: 'x', need: 'y' }, mover = { miss: null, see() { this.miss = { t: 999, m: 'jab' }; return []; } }, tracker = { mover, hands: { aim: { x: 0.1, y: -0.2 }, all: [{ side: 1, near_: near }] }, health: {}, result() {}, stir() {} };
  const game = { app: { tracker }, me: { x: 1, z: 2, yaw: 0, pitch: 0 }, cross: { x: 0, y: 0 }, tgt: { m: null }, inp: 'hand', handUp: true, lent: true, mon: new Map([[5, { id: 5, kind: 0, vx: 3, vz: 4 }]]) }, w = { location: { hostname: 'localhost' }, performance: { now: () => clock }, navigator: { userAgent: '' }, MediaRecorder: Rec, WebSocket: WS, MutationObserver: class { observe() {} disconnect() {} }, Blob: class { constructor(l) { this.s = l.join(''); } }, fetch: async (u, o) => { saved.push(o.body.s); return { ok: true }; }, console: { error() {}, warn() {} }, addEventListener: (k, f) => { (on[k] ||= []).push(f); }, setInterval: (f, ms) => beats.push([ms, f]), clearInterval() {}, setTimeout, document: { createElement: el, body, scripts: [], querySelector: () => null }, innerWidth: 9, innerHeight: 9, devicePixelRatio: 1, __app: { tracker, game } }; w.window = w;
  vm.runInNewContext(fs.readFileSync(new URL('../tools/playtest-page.js', import.meta.url), 'utf8'), w); for (const f of on.DOMContentLoaded) f(); body.kids[0].kids[0].onclick({ stopPropagation() {} }); clock = 1000; mover.see({}); const s = new WS(); s.send('{"t":"ev","e":{"k":"f"}}'); s.say({ t: 'ev', k: 'clear', n: 1 }); s.say({ t: 'hello', token: 'secret' }); for (let i = 0; i < 9; i++) { clock += 100; s.say({ t: 'ev', k: 's', at: 1 }); for (const [ms, f] of beats) if (ms === 100) f(); }
  for (const [ms, f] of beats) if (ms === 1000) f(); await new Promise((ok) => setTimeout(ok, 20)); const l = saved.join('').trim().split('\n').map((x) => JSON.parse(x)), all = (k) => l.filter((e) => e.k === k); assert.deepEqual([all('miss')[0].t, all('miss')[0].at], [1000, 999]); assert.deepEqual([all('near')[0].t, all('near')[0].at], [1000, 777]);
  const a = all('aim'); assert.ok(a.length >= 8); assert.equal(a[0].by, 'lent'); assert.deepEqual(a[0].mon, [[5, 0, 3, 4]]); const g = all('got').map((e) => JSON.parse(e.m).k); assert.equal(g.filter((k) => k === 'clear').length, 1); assert.ok(g.filter((k) => k === 's').length <= 2); assert.ok(!saved.join('').includes('secret'));
});

test('phone held sideways: the pictures wait for the line about your video, and "All clear!" stands beside whoever talks', async () => {
  const { readFileSync } = await import('node:fs'), css = readFileSync(new URL('../src/arena.css', import.meta.url), 'utf8'), js = readFileSync(new URL('../src/arena.js', import.meta.url), 'utf8');
  const side = css.slice(css.indexOf('@media (max-height:560px){'));
  assert.match(side, /body:has\(\.versus\) \.ar \.ar-hint\.on\{opacity:0\}/); assert.match(side, /\.ar-word\.clear\{left:calc\(46vw/); assert.match(js, /word\('All clear!', 'good clear'/);
});
