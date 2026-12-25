// How often do invented people beat the six robots, match after match? The real referee, the real robot and the real climbing rule, on a clock that does not wait.
// node tools/careers.mjs [careers] [matches]      300 careers of 6 matches take about half a minute
// The tables PRIDE and DANCE in shared/rivals.js were tried with this, and whoever changes them tries again. What we want: a newcomer wins nearly every first match and later 6 or 7 of 10, a good player later about 8 of 10, hardly anybody loses three in a row, and most matches are close.
import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { Match } from '../shared/match.js'; import { Robot } from '../shared/robot.js'; import { SONGS, END } from '../shared/songs.js'; import { climb, tooEasy } from '../shared/rivals.js'; import { Timing, REACH, TOSS, toss, quality, green, cleanSwing } from '../shared/tennis.js';
import { Judge, Fuse, TIME } from '../src/judge.js'; import { groove } from '../src/groove.js'; import { movePose } from '../shared/pose.js';

// ---------- a clock of our own, and dice that always fall the same way ----------
const real = [globalThis.setTimeout, globalThis.clearTimeout], q = []; let T = 1e12; // q: what is still to come, the next one last
export const clock = {
  now: () => T,
  on() { globalThis.setTimeout = (f, ms = 0) => { const e = { t: T + Math.max(0, ms || 0), f }; let a = 0, b = q.length; while (a < b) { const c = (a + b) >> 1; if (q[c].t > e.t) a = c + 1; else b = c; } q.splice(a, 0, e); return e; }; globalThis.clearTimeout = (e) => { if (e) e.f = null; }; },
  off() { [globalThis.setTimeout, globalThis.clearTimeout] = real; q.length = 0; },
  set(t) { q.length = 0; T = t; },
  to(t, done = () => false) { while (!done() && q.length && q.at(-1).t <= t) { const e = q.pop(); if (!e.f) continue; T = Math.max(T, e.t); e.f(); } if (!done() && t < Infinity) T = Math.max(T, t); },
};
export const dice = (s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const some = (a, b) => a + (b - a) * Math.random(), bell = () => { let u = 0; for (let i = 0; i < 6; i++) u += Math.random(); return (u - 3) / 0.707; };

// ---------- people who play tennis ----------
/** forget: how often there is no swing at all. off: [so many ms late on average, spread]. serve: [how long until the first swing at their own serve, spread]. f: how hard, from and to. mash: a swing every so many ms, whatever happens. cam: the camera sees it so many ms later. */
export const TENNIS = {
  'does nothing': { forget: 1 },
  'lost newcomer': { forget: 0.5, off: [130, 190], serve: [2600, 330], f: [0.3, 0.7] },
  newcomer: { forget: 0.3, off: [90, 160], serve: [1800, 260], f: [0.3, 0.75] },
  'quick newcomer': { forget: 0.15, off: [50, 130], serve: [1200, 200], f: [0.35, 0.8] },
  'taps all the time': { mash: 330, f: [0.4, 0.4] },
  'swings too early': { forget: 0.1, off: [-520, 160], serve: [900, 260], f: [0.4, 0.8] },
  average: { forget: 0.06, off: [25, 95], serve: [900, 130], f: [0.4, 0.9] },
  good: { forget: 0.02, off: [5, 55], serve: [700, 80], f: [0.5, 1] },
  'very good': { forget: 0.005, off: [0, 32], serve: [600, 50], f: [0.55, 1] },
  'camera, newcomer': { cam: 210, forget: 0.3, off: [60, 190], serve: [1800, 260], f: [0.35, 0.8] },
  'camera, average': { cam: 170, forget: 0.06, off: [15, 115], serve: [900, 130], f: [0.4, 0.9] },
  'camera, waves all the time': { cam: 200, mash: 420, f: [0.4, 0.8] },
};
/** One match. Gives everything the person heard, each with the moment it was sent, and the end. A swing is judged the way the page does it (touch in src/tennis.js). */
export function tennis(kind, pride, bot = Robot) {
  const K = TENNIS[kind], w = K.cam ? 1 : 0, log = [], time = new Timing(!!K.cam, null); let end = null, robot, serve = null, shot = null, tried = true, held = null, last = -1; q.length = 0;
  const m = new Match({ game: 'tennis', now: clock.now, send: (i, x) => { x = structuredClone(x); if (i) return robot?.hear(x); log.push({ ...x, sent: T }); if (x.t === 'end') end = x; else if (x.t === 'ev') setTimeout(() => hear(x), 0); } }); robot = new bot(m, { pride }); m.setReady(0);
  const way = () => { const a = Math.random() * 7, x = Math.random() < 0.55 ? Math.cos(a) : Math.sign(Math.cos(a)), y = Math.random() < 0.9 ? Math.abs(Math.sin(a)) * 0.6 : -0.9, l = Math.hypot(x, y); return cleanSwing({ x: x / l, y: y / l, f: some(...K.f), c: 0, w }); }, send = (e) => m.event(0, e), at = (t, f) => setTimeout(() => !end && f(), t - T);
  const swing = (t, e = way()) => at(t + (K.cam ? K.cam * some(0.75, 1.25) : 0), () => {
    if (serve && !serve.who) { const s = serve, up = s.at + s.lead; if (s.done || T < up - 900) return; s.done = true; const hit = (o, d) => send({ k: 'hit', ...e, d, o: Math.round(o), at: Math.round(t) }); if (T < up - 60) return at(up + TOSS.top, () => hit(-260, time.d)); const raw = toss(t - s.at, s.lead).err; hit(toss(t - time.d - s.at, s.lead).err, time.d); if (Math.abs(raw) < 400) time.learn(raw); return; }
    if (!shot?.by || tried) return time.more(t, T); const s = shot, j = time.judge(t, s.end, T, s.from, e.f, null, green(s, !!K.cam) * 1000); if (!j || (held && Math.abs(held.o) <= Math.abs(j.o))) return;
    held = { ...j, e }; const go = () => { if (shot !== s || !held) return; const h = held; held = null; tried = true; time.learn(h.raw); send({ k: 'hit', ...h.e, d: h.d, o: Math.round(h.o), at: Math.round(h.wait > 0 ? Math.min(T, s.end + h.d + Math.abs(h.o)) : h.t) }); }; j.wait > 0 ? at(T + j.wait, go) : go();
  });
  const hear = (x) => {
    if (x.k === 'serve') { serve = x; shot = held = null; if (!x.who && K.serve) swing(x.at + x.lead + TOSS.top + Math.max(0, Math.round((K.serve[0] * some(0.4, 1.1) - TOSS.top) / TOSS.every)) * TOSS.every + bell() * K.serve[1]); }
    if (x.k === 'shot') { const s = { ...x, end: x.at + x.T }; s.from = Math.max(T + 90, Math.min(x.at + x.rel, s.end - 700)); serve = held = null; shot = s; tried = !x.by; if (x.by) { if (!K.mash && Math.random() >= K.forget) swing(Math.max(s.from + 60, s.end + K.off[0] + bell() * K.off[1])); at(s.end + REACH[w].wait + 8, () => { if (shot === s && !tried && !held) { tried = true; send({ k: 'miss' }); } }); } }
    if (x.k === 'point') serve = shot = held = null;
  };
  if (K.mash) { const go = () => { swing(T); at(T + K.mash * some(0.7, 1.3), go); }; at(T + 4000, go); }
  clock.to(Infinity, () => end); robot.stop(); return { log, end, t0: m.t0, skill: robot.skill, robot };
}

// ---------- people who dance ----------
/** tap: when they tap for a card, in ms from its beat on, and whether it is the right button. b is the length of a beat: the right one lights up 1.9 beats before. cam: the result comes from the camera, late and already judged. mash: a tap at any button every so many ms, whatever happens. rate: how many taps a second in their own solo; what that is worth the page works out from the figure (wild). solo: that worth itself, 0 to 1; 0.03 is what a figure gets that does nothing. sup: how long they keep a super. pull: how often they pull at his strings on every beat of his solo; without it the page is one that has no strings. */
export const DANCE = {
  'does nothing': { tap: () => [], solo: 0.03, sup: Infinity, pull: 0 },
  'newcomer, taps when it lights up': { tap: (b) => [[-1.9 * b + 450 + bell() * 130, Math.random() > 0.1]], rate: 1, sup: 4000, pull: 1 },
  'newcomer, taps after the beat': { tap: (b) => (Math.random() < 0.15 ? [] : [[-0.22 * b + 420 + bell() * 130, Math.random() > 0.12]]), rate: 1, sup: 4000, pull: 1 },
  'newcomer, misses every other card': { tap: () => (Math.random() < 0.5 ? [] : [[60 + bell() * 170, true]]), rate: 1, sup: 3000, pull: 1 },
  'lands one card in eight': { tap: () => (Math.random() < 0.125 ? [[60 + bell() * 150, true]] : []), rate: 0.5, sup: 4000, pull: 0.3 },
  'taps any button all the time': { mash: [220, 310], sup: 2000 },
  average: { tap: () => (Math.random() < 0.08 ? [] : [[20 + bell() * 110, Math.random() > 0.03]]), rate: 1.5, sup: 2000, pull: 1.5 },
  good: { tap: () => (Math.random() < 0.02 ? [] : [[bell() * 60, true]]), rate: 2, sup: 1000, pull: 2 },
  'very good': { tap: () => [[bell() * 35, true]], rate: 3, sup: 700, pull: 2.5 },
  'camera, newcomer': { cam: true, tap: () => { const r = Math.random(); return r < 0.35 ? [[950, 0]] : r < 0.55 ? [[some(500, 950), 1]] : [[some(120, 340), r < 0.8 ? 1 : r < 0.93 ? 2 : 3]]; }, solo: 0.55, sup: 2500, pull: 1 },
  get 'camera, newcomer, shy'() { return { ...this['camera, newcomer'], solo: 0, pull: 0.3 }; },
  'camera, good': { cam: true, tap: () => { const r = Math.random(); return r < 0.06 ? [[950, 0]] : [[some(120, 340), r < 0.2 ? 1 : r < 0.6 ? 2 : 3]]; }, solo: 0.7, sup: 1500, pull: 1.5 },
};
/** The moves behind the four buttons while somebody dances freely, as in src/dance.js. */
const FREE = [['whooshL', 'dabL', 'pokeL', 'robotL'], ['sky', 'sun', 'heart', 'muscle'], ['frog', 'chicken', 'teapot', 'scare'], ['whooshR', 'dabR', 'pokeR', 'robotR']];
/** What the page gives each of the sixteen beats of somebody's own solo, 0 to 1, when they tap `rate` times a second: the figure swings from move to move (src/avatar.js), and how much it moves is what counts (src/dance.js). */
export function wild(rate, bpm) {
  const p = Float32Array.from(groove(0)), pv = new Float32Array(32), turns = [0, 0, 0, 0], hist = [], out = [], dt = 1 / 60, spb = 60 / bpm; let e = 0, next = Math.random() / rate, key = null, until = 0, fb = -1, n = 0;
  for (let t = 0; out.length < 16; t += dt) {
    const beat = 96 + t / spb, b = Math.floor(beat); if (t >= next) { const k = Math.floor(Math.random() * 4); key = movePose(FREE[k][turns[k]++ % 4]); until = t + 1.3 * spb; next = t + some(0.75, 1.25) / rate; } const to = key && t < until ? key : groove(beat);
    if (b > 96 + n) { let far = 0; for (let i = 0; i < 12; i++) far += Math.abs(hist[0][i] - to[i]); out.push(Math.min(1, e * 0.85 + Math.min(0.35, far * 0.05))); n++; } if (b !== fb) { fb = b; hist.push(Float32Array.from(to)); if (hist.length > 3) hist.shift(); }
    let go = 0; for (let i = 0; i < 32; i++) { const was = p[i], h = dt / 2; for (let j = 0; j < 2; j++) { pv[i] += ((to[i] - p[i]) * 330 - pv[i] * 21) * h; p[i] += pv[i] * h; } if (i < 12) go += Math.abs(p[i] - was); } e += (Math.min(1, go / dt / 14) - e) * (1 - Math.exp(-dt * 6));
  } return out;
}
/** Which of the four buttons a card has. Only that it is always the same one matters here. */
const buttonOf = (chart, i) => (i * 5 + chart[i][1].length * 3 + chart[i][1].charCodeAt(0)) % 4;
/** One dance. Taps are judged by the page's own Judge, and his solo ends early when the page's own Fuse says so (src/judge.js). */
export function dance(kind, pride, bot = Robot, song = Math.floor(Math.random() * SONGS.length)) {
  const K = DANCE[kind] || kind, log = [], { chart, bpm } = SONGS[song], b = 60000 / bpm; let end = null, robot, busy = false, blown = false; q.length = 0;
  const m = new Match({ game: 'dance', song, now: clock.now, send: (s, x) => { x = structuredClone(x); if (s) return robot?.hear(x); log.push({ ...x, sent: T }); if (x.t === 'end') end = x; if (x.k === 'g' && !x.who && x.charge >= 1 && !busy && K.sup < Infinity) { busy = true; setTimeout(() => { busy = false; m.event(0, { k: 'super' }); }, K.sup); } } }); robot = new bot(m, { pride }); m.setReady(0);
  const { t0 } = m, J = new Judge(chart, b / 1000), fuse = new Fuse(), at = (t, f) => setTimeout(f, t0 + t - T), secs = () => (T - t0) / 1000, any = () => Math.floor(Math.random() * 4), g = (n, z, l) => m.event(0, { k: 'g', i: n, q: z, ...(l ? { l: 1 } : {}) }), see = () => { J.due(secs()); const r = J.see({ t: secs(), how: '' }); if (r) g(r.i, r.q); };
  const pull = (k, beat) => { if (blown) return; m.event(0, { k: 'pull', m: k }); if (fuse.pull(secs(), beat % 16 >= 8)) { blown = true; m.event(0, { k: 'pull', m: 5 }); } };
  /** A button goes down, as in src/dance.js: a card, a string, or just dancing. */
  const press = (k) => {
    const t = secs(), beat = (T - t0) / b, c = chart[J.i], right = !!c && buttonOf(chart, J.i) === k, open = !!c && c[0] - beat < 5.5 && !(beat >= 96 && beat < 124);
    if (beat >= 112 && beat < 124.5) { if (open && !J.lit(t)) J.tap(t, right, false, true); if (K.pull !== undefined || K.mash) pull(k, beat); return; } if (beat >= 96 && beat < 128 && !(right && (open || J.lit(t)))) return;
    const r = J.tap(t, right, J.i > 0 && buttonOf(chart, J.i - 1) === k, open); if (typeof r === 'object') g(r.i, r.q);
  };
  if (K.mash) { const go = () => { press(any()); setTimeout(go, some(...K.mash)); }; at(some(0, 3000), go); }
  chart.forEach(([x], n) => { const card = x * b; if (!K.cam) for (const t of [card - TIME.lit * b, card, card + TIME.tap * 1000]) at(t + 1, see); if (K.tap) for (const [dt, ok] of K.tap(b)) at(card + dt, () => { if (K.cam) return g(n, ok, dt > 440 && ok); const k = buttonOf(chart, n); press(ok ? k : (k + 1 + Math.floor(Math.random() * 3)) % 4); }); });
  const v = K.solo === undefined ? wild(K.rate ?? 2000 / (K.mash[0] + K.mash[1]), bpm) : null; for (let k = 96; k < 112; k++) at((k + 1) * b + 16, () => m.event(0, { k: 'f', b: k, v: v ? v[k - 96] : Math.max(0, Math.min(1, K.solo + some(-0.15, 0.15))) }));
  if (K.pull >= 0 || K.mash) at(112 * b, () => m.event(0, { k: 'pull', m: 4 })); if (K.pull) for (let k = 112; k < 124; k++) for (let n = K.pull + Math.random(); n >= 1; n--) at((k + Math.random()) * b, () => pull(any(), (T - t0) / b));
  clock.to(Infinity, () => end); robot.stop(); return { log, end, t0, b, chart, robot };
}

// ---------- match after match ----------
/** n people of one kind, each with `matches` matches one after the other. wins: how many of 100 win the first, the second and so on. dry: how many of 100 lose three in a row. by: by how much a match is decided, in the middle. */
export function careers(play, kind, n, matches) {
  const wins = Array(matches).fill(0), by = []; let dry = 0;
  for (let j = 0; j < n; j++) { let step = 0, lost = 0, worst = 0; for (let i = 0; i < matches; i++) { const [a, z] = play(kind, step).end.scores, won = a > z; wins[i] += won; by.push(Math.abs(a - z)); lost = won ? 0 : lost + 1; worst = Math.max(worst, lost); step = climb(step, won, play === tennis && tooEasy('tennis', z)); } dry += worst > 2; }
  return { wins: wins.map((x) => 100 * x / n), dry: 100 * dry / n, by: by.sort((a, z) => a - z)[by.length >> 1] };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [n = 300, matches = 6] = process.argv.slice(2).map(Number); clock.on();
  for (const [name, play, kinds] of [['Tennis', tennis, TENNIS], ['Dance battle', dance, DANCE]]) { console.log(`\n${name.padEnd(36)} wins of 100, match 1 to ${matches}`.padEnd(38 + matches * 5), '  lose three in a row   decided by'); for (const kind in kinds) { const r = careers(play, kind, n, matches); console.log(kind.padEnd(36), r.wins.map((x) => String(Math.round(x)).padStart(5)).join(''), String(Math.round(r.dry)).padStart(14), String(r.by).padStart(18)); } }
}
