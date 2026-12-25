// Daily totals for the owner: how many people came, what they played, where it was slow. Never who.
// Everything here is a number under a name from a fixed list. No ids, addresses, names, looks or journeys are kept, in memory or on disk.
// "How many different people today" needs to recognise someone twice: that is done with their scrambled id, scrambled again with a random salt that only lives in memory and is thrown away with the day.
import fs from 'node:fs';
import path from 'node:path';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { GAMES } from '../shared/games.js';
import { SONGS } from '../shared/songs.js';
import { COUNTRIES, cleanCountry } from '../shared/catalog.js';
import { PRIDE } from '../shared/rivals.js';
import { below, netKey, ours } from './wire.js';
import { alone, unread } from './store.js';
const DAY = 864e5, dayOf = (t) => new Date(t).toISOString().slice(0, 10), G = Object.keys(GAMES), five = [0, 1, 2, 3, 4], each = (a, l) => l.map((x) => `${a}:${x}`), pairs = (a, l) => G.flatMap((g) => each(`${a}:${g}`, l));
export const FEW = 5, KEEP = 400, MAX_BYTES = 5e6, MAX_LANDS = 30, MAX_ERRORS = 40, MIN_KEY = 24, MAX_SEEN = 200000, MAX_NETS = 20000;
/** What one internet connection may add to the totals in a day. Far more than a school or a phone company's shared address needs, far less than a script can send. When a share is used up we stop counting; the game goes on as if nothing had happened. A quit only counts together with its match, so it needs no share of its own. */
export const SHARE = { people: 600, match: 2400, room: 300, friend: 300, visit: 1500, plant: 3000, eye: 2000, isle: 3000, guest: 1500, pull: 3000, home: 400, facts: 40000, err: 100 }, GLANCE = 3000; // a match left within three seconds is not a match
/** The only error types there are. The same list as in src/stats.js, which is not on the live server; the test compares them. */
export const TYPES = ['Error', 'TypeError', 'ReferenceError', 'RangeError', 'SyntaxError', 'EvalError', 'URIError', 'AggregateError', 'NetworkError', 'NotAllowedError', 'InvalidStateError', 'AbortError', 'QuotaExceededError', 'NotSupportedError', 'SecurityError'];
/** Does this request ask not to be tracked? */
export const hush = (req) => req.headers['sec-gpc'] === '1' || req.headers.dnt === '1';
/** The new zombie worlds, the newest first. Each is a page of its own and says two things: opened, and played to its end (src/page/count.js). */
export const WORLDS = [['hide', 'Nobody home'], ['turn', 'Your turn']];
/** The only things a page can say. Anything else is dropped. */
export const SAYS = new Set(['visit', 'invite', 'track', 'drop', 'flap', 'tickle', 'early', 'poke', ...each('back', ['new', 'next', 'week', 'month', 'long']), ...each('from', ['direct', 'x', 'reddit', 'search', 'room', 'trailer', 'other']), ...each('step', ['town', 'tap', 'pick', 'start', 'end', 'again']), ...each('town', five), ...each('size', five), ...each('ping', five), ...each('cam', ['yes', 'no', 'none']),
  ...each('fps:town', five), ...pairs('fps', five), ...pairs('ctl', ['body', 'arm', 'hand', 'touch', 'keys']), ...pairs('first', [0, 1, 2, 3, 'none']), ...each('play', G), ...each('off', G), ...['dance', 'tennis'].flatMap((g) => each(`guide:${g}`, ['done', 'skip'])), ...each('wave', Array.from({ length: 30 }, (_, i) => i + 1)), ...WORLDS.flatMap(([w]) => each(`world:${w}`, ['open', 'end']))]);
/** What the server counts itself, because it was there. full: a connection used up a share. busy: there was no room to count everybody. */
const OWN = new Set(['people', 'players', 'room', 'friend', 'plant', 'eye', 'isle', 'guest', 'pull', 'home', 'err', 'full', 'busy', ...pairs('start', ['bot', 'duo']), ...pairs('end', ['bot', 'duo']), ...each('secs', G), ...pairs('quit', [0, 1, 2, 3, 'lost']), ...pairs('gone', [0, 1, 2, 3]), ...pairs('res', ['win', 'lose', 'tie', 'duo', 'draw']), ...each('song', SONGS.map((s) => s.id)), 'from:few', 'back:few']);
const KINDS = ['phone', 'desk'], LONG = 45 * 864e5; // after 45 days a country keeps only the headline numbers
for (const g of G) if (!GAMES[g].team) for (const i of PRIDE.keys()) for (const x of ['win', 'lose']) OWN.add(`pride:${g}:${i}:${x}`); // how a match against one of the six ends, for each step (rivals.js): are the steps right for real people?
const HEAD = /^(people|players|visit|start:.*|end:.*)$/, known = (k) => SAYS.has(k) || OWN.has(k), num = (v) => Number.isFinite(v) && v > 0;
const plus = (to, from, ok = known) => { for (const k in from) if (ok(k) && num(from[k])) to[k] = (to[k] || 0) + from[k]; return to; }, empty = () => ({ t: {}, d: {}, c: {}, k: {}, e: {}, peak: 0 });
const land = (c) => c === 'earth' || c === 'other' || COUNTRIES.includes(c), kind = (d) => d === 'other' || KINDS.includes(d), mistake = (k) => k === 'more' || (/^\w+ [\w.-]{1,40}\.js \d{1,5}(:\d{1,7})?$/.test(k) && TYPES.includes(k.split(' ')[0]));
/** Adds one day's numbers to another's. Everything is a sum, except the busiest moment and the size of a group: those are the larger of the two, so a restart can never make a small group look big enough to show.
    A day that is over gets no new groups: a latecomer goes to a group that is already there, or only into the totals. */
function join(a, b) {
  plus(a.t, b.t || {}); for (const [s, ok] of [['d', kind], ['c', land]]) for (const g in b[s] || {}) { const to = !a.shut || a[s][g] ? g : a[s].other ? 'other' : ''; if (ok(g) && to) plus(a[s][to] ||= {}, b[s][g]); } plus(a.e, b.e || {}, mistake);
  if (!a.shut) for (const g in b.k || {}) if (/^[dc]:\w{2,5}$/.test(g) && num(b.k[g])) a.k[g] = Math.max(a.k[g] || 0, b.k[g]); a.peak = Math.max(a.peak || 0, num(b.peak) ? b.peak : 0); if (b.shut) a.shut = 1; return a;
}
/** Sources and "how long since last time" with fewer than five people behind them become one group. */
const blur = (t) => { const o = { ...t }; for (const p of ['from:', 'back:']) for (const k of Object.keys(o)) if (k.startsWith(p) && k !== `${p}few` && o[k] < FEW) { o[`${p}few`] = (o[`${p}few`] || 0) + o[k]; delete o[k]; } return o; };
/** A day as it may be shown: groups of fewer than five people are poured together into "other". If that still makes fewer than five, the smallest group we would have shown goes in too, and so on.
    Just hiding "other" would not do: everybody minus the groups you can see is exactly the one person you should not see. If not even everybody together makes five, there is no split that day. */
export function fold(day) {
  const o = { ...empty(), t: blur(day.t), e: { ...day.e }, peak: day.peak || 0 }; if (day.shut) o.shut = 1;
  for (const s of ['d', 'c']) {
    const size = (g) => day.k[`${s}:${g}`] || 0, all = Object.keys(day[s]).filter((g) => g !== 'other').sort((a, b) => size(b) - size(a)), big = all.filter((g) => size(g) >= FEW).slice(0, MAX_LANDS), rest = all.filter((g) => !big.includes(g)); let n = Math.max(size('other'), rest.reduce((a, g) => a + size(g), 0)); // the larger, not the sum: after a restart they could be the same people
    if (day[s].other || rest.length) { while (n < FEW && big.length) { const g = big.pop(); rest.push(g); n = Math.max(n, size(g)); } if (n >= FEW) { const t = o[s].other = { ...day[s].other }; for (const g of rest) plus(t, day[s][g]); o[s].other = blur(t); o.k[`${s}:other`] = n; } }
    for (const g of big) { o[s][g] = blur(day[s][g]); o.k[`${s}:${g}`] = size(g); }
  }
  return o;
}

export class Stats {
  /** file: where to keep it (null: nowhere). dist: the built game, to know which files are ours. clients(): everybody who is connected; only the ones who may be counted are looked at. */
  constructor({ file = null, dist = null, key = '', proxy = false, host = '', clients = () => [], now = Date.now, own = null, wait = 60000 } = {}) {
    Object.assign(this, { file, proxy, host, clients, now, own, days: {}, pend: {}, text: {}, nets: new Map(), bad: new Map(), stamp: '', id: randomBytes(4).readUInt32LE() }); this.key = typeof key === 'string' && key.length >= MIN_KEY ? key : ''; if (key && !this.key) console.error(`STATS_KEY needs at least ${MIN_KEY} characters: the numbers page stays closed`);
    // Counting must never hurt the game: whatever goes wrong in here stays in here.
    for (const k of ['hello', 'start', 'end', 'quit', 'add']) { const f = this[k].bind(this); this[k] = (...a) => { try { return f(...a); } catch (e) { this.moan(e); } }; }
    try { const a = path.join(dist || '', 'assets'), l = dist && fs.existsSync(a) ? fs.readdirSync(a) : []; this.own ||= new Set(l.filter((f) => f.endsWith('.js')).flatMap((f) => [f, f.replace(/-[\w-]{8}\.js$/, '.js')])); const f = (n) => { const x = l.find((y) => y.startsWith(n) && y.endsWith('.woff2')); return x && `/assets/${x}`; }; this.html = page({ title: f('shrikhand-latin-400'), body: f('familjen-grotesk-latin-wght') }); } catch (e) { this.own ||= new Set(); this.moan(e); }
    this.roll(); if (file) { try { fs.mkdirSync(path.dirname(file), { recursive: true }); this.days = this.first(); this.tidy(); this.trim(); if (this.save) this.flush(); } catch (e) { this.moan(e); } }
    this.T = setInterval(() => { try { this.roll(); const l = this.live(); if (l.people > (this.today.peak || 0)) { this.today.peak = this.later.peak = l.people; } } catch (e) { this.moan(e); } this.flush(); }, wait); this.T.unref?.();
    this.H = setInterval(() => this.bad.clear(), 3600000); this.H.unref?.();
  }
  moan(e) { const t = this.now(); if (t - (this.moaned || 0) > 60000) { this.moaned = t; console.error('stats:', e?.message); } }

  // ---------- counting ----------
  /** A new day: yesterday's small groups are poured together for good, and yesterday's salt is gone, so nobody can ever work out who was who. */
  roll() { const d = dayOf(this.now()); if (d === this.day) return; this.day = d; this.salt = randomBytes(32); this.seen = new Set(); this.size = {}; this.much = new Map(); this.nets.clear(); this.bad.clear(); this.told = false; this.tidy(); this.trim(); }
  get today() { this.roll(); return (this.days[this.day] ||= empty()); }
  /** What has been counted since the last save. */
  get later() { this.roll(); return (this.pend[this.day] ||= empty()); }
  put(k, n, who) { if (!known(k)) return; for (const d of [this.today, this.later]) { d.t[k] = (d.t[k] || 0) + n; this.part(d, k, n, who); } }
  part(d, k, n, who) { if (!who) return; for (const [s, g] of [['d', who.d], ['c', who.c]]) if (g) { const t = (d[s][g] ||= {}); t[k] = (t[k] || 0) + n; } }
  scramble(what, id) { this.roll(); return createHmac('sha256', this.salt).update(`${what} ${id}`).digest('base64url').slice(0, 12); }
  /** There was no room left to count somebody. Said once a day, so the numbers page can say it too. */
  crowded() { if (!this.told) { this.told = true; this.put('busy', 1); } return false; }
  /** Takes n from what this internet connection may still add today. false: its share is used up, so do not count. */
  take(net, what, n = 1) {
    const h = this.scramble('net', net); let b = this.much.get(h); if (!b) { if (this.much.size >= 100000) return this.crowded(); this.much.set(h, b = {}); }
    if ((b[what] || 0) + n > SHARE[what]) { if (!b.full) { b.full = true; this.put('full', 1); } return false; } b[what] = (b[what] || 0) + n; return true;
  }
  /** Who may be counted, and as what. null for everybody else. */
  who(c) { return c?.tally ? { d: c.tally, c: cleanCountry(c.profile?.country) } : null; }
  /** Counted once a day. true if this person is in today's numbers. */
  person(c) {
    const w = this.who(c); if (!w) return false; const h = this.scramble('person', c.id); if (this.seen.has(h)) return true; if (this.seen.size >= MAX_SEEN) return this.crowded(); if (!this.take(c.net, 'people')) return false; this.seen.add(h); this.put('people', 1, w);
    for (const g of [`d:${w.d}`, `c:${w.c}`]) { const n = this.size[g] = (this.size[g] || 0) + 1; for (const d of [this.today, this.later]) d.k[g] = Math.max(d.k[g] || 0, n); } return true;
  }
  /** Someone's line to the game. s is 'phone' or 'desk', or 0 from a page that is asked not to track (c.hush: the browser asked us directly). Without one of the two words nothing about this line is counted. A hello that says nothing about it, for a new outfit perhaps, changes nothing. */
  hello(c, s) { if (c.hush || (s !== undefined && !KINDS.includes(s))) { c.tally = null; return; } if (s === undefined || c.tally) return; c.tally = s; this.person(c); }
  add(k, c) { const w = this.who(c); if (w && this.take(c.net, k)) this.put(k, 1, w); }
  /** Right now, and only those who may be counted. */
  live() { const on = new Set(), busy = new Set(); for (const c of this.clients()) if (c.tally && c.id) { on.add(c.id); if (c.match && !c.match.over) busy.add(c.id); } return { people: on.size, playing: busy.size }; }
  /** A match begins. ps: who sits where (one or two), song: which one if it is a dance, pride: the robot's step, if it is one of the six. Nothing is counted before it is over. With somebody at the table who asked not to be tracked it never is: a match belongs to both. */
  start(ps, game, bot, song, pride) { for (const p of ps) p.run = null; if (!ps.length || !ps.every((p) => p.tally)) return; const run = { game, song, pride, how: bot ? 'bot' : 'duo', at: this.now(), ps, l: ps.map((p) => this.who(p)) }; for (const p of ps) p.run = run; }
  /** It is over, one way or the other: does it count? Then so does everybody who played it. */
  counts(run) {
    if (run.done) return false; run.done = true; const { ps, game, how, song } = run; if (this.now() - run.at < GLANCE || !ps.every((p) => p.tally)) return false; const nets = [...new Set(ps.map((p) => p.net))]; if (!nets.filter((n) => this.take(n, 'match')).length) return false; // two people on two connections: one of them with something left is enough
    this.both(run, `start:${game}:${how}`); if (game === 'dance' && SONGS[song]) this.put(`song:${SONGS[song].id}`, 1); ps.forEach((p, i) => { const h = this.person(p) && this.scramble('player', p.id); if (h && !this.seen.has(h)) { this.seen.add(h); this.put('players', 1, run.l[i]); } }); return true;
  }
  /** One match is one in the totals, and one for every phone, computer or country that took part. */
  both(run, k, n = 1) { if (!known(k)) return; for (const d of [this.today, this.later]) { d.t[k] = (d.t[k] || 0) + n; const done = new Set(); for (const w of run.l) for (const s of ['d', 'c']) if (!done.has(s + w[s])) { done.add(s + w[s]); this.part(d, k, n, { [s]: w[s] }); } } }
  /** A match was played to the end. m: the referee, or what a match server said about it. */
  end(ps, m) {
    const run = ps[0]?.run; if (!run || !this.counts(run)) return; const s = m.p.map((p) => p.score), res = m.outcome?.(0) ?? (s[0] === s[1] ? 'tie' : s[0] > s[1] ? 'win' : 'lose'), g = run.game;
    this.both(run, `end:${g}:${run.how}`); this.both(run, `secs:${g}`, Math.min(3600, Math.round((this.now() - run.at) / 1000))); this.both(run, `res:${g}:${run.how === 'bot' || GAMES[g].team ? res : res === 'tie' ? 'draw' : 'duo'}`); if (run.how === 'bot') this.both(run, `pride:${g}:${run.pride}:${res}`); // no step, no such name on the list: then nothing is counted
  }
  /** Someone went away in the middle of a match: when, and was it on purpose? If their page was closed or the line broke it is a `quit:…:lost`, and `gone` says when that was, in the same four groups. A broken line is only noticed after a while, so what counts is when we last heard of them. */
  quit(c) {
    const run = c?.run; if (!run) return; c.run = null; if (!this.counts(run)) return; const p = c.real || c, lost = p.ws?.readyState > 1, t = this.now(), s = ((lost && p.seenAt ? Math.max(run.at, Math.min(t, p.seenAt)) : t) - run.at) / 1000, i = s < 15 ? 0 : s < 45 ? 1 : s < 90 ? 2 : 3;
    this.both(run, `quit:${run.game}:${lost ? 'lost' : i}`); if (lost) this.both(run, `gone:${run.game}:${i}`);
  }

  // ---------- what pages say ----------
  /** One internet connection may send 80 notes at once, then one a second. Kept under a scrambled address, in memory only. A connection that has been quiet for a moment is forgotten: it would start with 80 again anyway. */
  room(net) {
    const t = this.now(), fill = (b) => Math.min(80, b.n + (t - b.at) / 1000); let b = this.nets.get(net);
    if (!b) { if (this.nets.size >= MAX_NETS && !(t - this.swept < 1000)) { this.swept = t; for (const [k, x] of this.nets) if (fill(x) >= 80) this.nets.delete(k); } if (this.nets.size >= MAX_NETS) return this.crowded(); this.nets.set(net, b = { n: 80, at: t }); }
    b.n = fill(b); b.at = t; if (b.n < 1) return false; b.n--; return true;
  }
  /** One note from a page: { c: flag, d: 'phone'|'desk', e: [words], x: [[error type, file, line, column, version]] }. Pages from before say no column and no version. Returns how many facts were counted. */
  /** The name an error is counted under: "TypeError main-BqadbED6.js 53:12345". The version only if we have that very file ourselves, so that nobody can write words into it: without one, it comes from an older page. */
  spot([type, file, line, col, v]) { const own = typeof v === 'string' && file.replace(/\.js$/, `-${v}.js`); return `${type} ${own && this.own.has(own) ? own : file} ${line}${Number.isInteger(col) && col > 0 && col < 1e7 ? `:${col}` : ''}`; }
  tally(text, net = '') {
    this.roll(); let m; try { m = JSON.parse(text); } catch { return 0; } if (!m || typeof m !== 'object' || !KINDS.includes(m.d) || !Array.isArray(m.e) || m.e.length > 40) return 0;
    const l = [...new Set(m.e)].filter((k) => typeof k === 'string' && SAYS.has(k)), x = (Array.isArray(m.x) ? m.x.slice(0, 5) : []).filter((e) => Array.isArray(e) && typeof e[0] === 'string' && TYPES.includes(e[0]) && typeof e[1] === 'string' && this.own.has(e[1]) && Number.isInteger(e[2]) && e[2] > 0 && e[2] < 1e5), one = (p) => l.filter((k) => k.startsWith(p)).length < 2; // a page came from one place, once
    if (!(l.length + x.length) || !['from:', 'back:', 'town:', 'size:', 'ping:'].every(one) || !this.room(net) || (l.includes('visit') && !this.take(net, 'visit')) || !this.take(net, 'facts', l.length + x.length)) return 0;
    if (x.length && !this.take(net, 'err', x.length)) x.length = 0; const w = { d: m.d, c: cleanCountry(m.c) }; for (const k of l) this.put(k, 1, w);
    for (const e of x) { this.put('err', 1, w); for (const d of [this.today, this.later]) { let k = this.spot(e); if (!d.e[k] && Object.keys(d.e).length >= MAX_ERRORS) k = 'more'; d.e[k] = (d.e[k] || 0) + 1; } } return l.length + x.length;
  }

  // ---------- keeping it ----------
  shape(d) { if (!d || typeof d !== 'object' || !d.days || typeof d.days !== 'object') throw new Error('not a numbers file'); const o = {}; for (const k in d.days) if (/^\d{4}-\d\d-\d\d$/.test(k) && d.days[k] && typeof d.days[k] === 'object') o[k] = join(empty(), d.days[k]); return o; }
  /** The file, or if it is damaged or gone the newest daily copy, which is then saved as the file straight away. A damaged file is kept aside until its day is over. */
  first() {
    try { const m = this.mark(), o = this.shape(JSON.parse(fs.readFileSync(this.file, 'utf8'))); this.stamp = m; return o; } catch (e) { if (e.code !== 'ENOENT') { this.moan(e); if (!unread(e)) try { fs.renameSync(this.file, `${this.file}.bad`); } catch {} } }
    const old = five.map((i) => `${this.file}.day${i}`).filter((f) => fs.existsSync(f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs); for (const f of old) try { const o = this.shape(JSON.parse(fs.readFileSync(f, 'utf8'))); this.save = true; console.error('stats: restored from', path.basename(f)); return o; } catch {} return {};
  }
  /** Damaged and half-written files can still hold a day with its small groups, so they go when that day is over. */
  tidy() { if (!this.file) return; try { const d = path.dirname(this.file), b = `${path.basename(this.file)}.`; for (const f of fs.readdirSync(d)) if (f.startsWith(b) && /^(bad|\d+\.tmp)$/.test(f.slice(b.length)) && dayOf(fs.statSync(path.join(d, f)).mtimeMs) < this.day) fs.rmSync(path.join(d, f)); } catch (e) { if (e.code !== 'ENOENT') this.moan(e); } }
  mark(f = this.file) { try { const s = fs.statSync(f, { bigint: true }); return `${s.ino} ${s.size} ${s.mtimeNs}`; } catch { return ''; } }
  /** Old days are dropped, finished days have their small groups poured together, and if the file still grows too big the oldest details go first. */
  trim() {
    const old = dayOf(this.now() - KEEP * DAY), long = dayOf(this.now() - LONG), one = (k) => (this.text[k] ||= JSON.stringify(this.days[k])).length;
    for (const k of Object.keys(this.days)) { if (k <= old || k > dayOf(this.now() + DAY)) { delete this.days[k]; delete this.text[k]; this.save = true; continue; } if (k < this.day && (!this.days[k].shut || this.dirty?.has(k))) { this.save = true; this.days[k] = { ...fold(this.days[k]), shut: 1 }; delete this.text[k]; } if (k < long && !this.days[k].slim) this.slim(k, (t) => HEAD.test(t)); } this.dirty = null;
    const l = Object.keys(this.days).sort(); let all = l.reduce((a, k) => a + (k === this.day ? 0 : one(k)), 0); for (const f of [(k) => this.slim(k, () => false), (k) => { if (k !== this.day) delete this.days[k]; }]) for (const k of l) { if (all < MAX_BYTES) return; if (k === this.day || !this.days[k]) continue; all -= one(k); f(k); delete this.text[k]; if (this.days[k]) all += one(k); }
  }
  slim(k, ok) { const d = this.days[k]; for (const g in d.c) { if (Object.keys(d.c[g]).some((t) => !ok(t))) this.save = true; d.c[g] = Object.fromEntries(Object.entries(d.c[g]).filter(([t]) => ok(t))); if (!Object.keys(d.c[g]).length) delete d.c[g]; } Object.defineProperty(d, 'slim', { value: true }); delete this.text[k]; }
  flush() { return (this.busy = (this.busy || Promise.resolve()).then(() => this.write()).catch((e) => this.moan(e))); }
  /** Only what is new is added to whatever is on disk, so when a new version of the game starts while the old one is still finishing, neither loses the other's numbers. */
  async write() {
    this.roll(); if (!this.file || (!this.save && !Object.keys(this.pend).length)) return; return alone(this.file, () => this.merge());
  }
  async merge() {
    const pend = this.pend; this.pend = {}; this.save = true;
    try {
      if (this.mark() !== this.stamp) { let disk = null; try { disk = this.shape(JSON.parse(await fs.promises.readFile(this.file, 'utf8'))); } catch (e) { if (unread(e)) throw e; } if (disk) { for (const l of [pend, this.pend]) for (const k in l) join(disk[k] ||= empty(), l[k]); this.days = disk; this.text = {}; } }
      for (const k in this.pend) join(pend[k] ||= empty(), this.pend[k]); this.pend = {}; // counted while we were reading: it goes into this very file, so it is not waiting any more
      this.dirty = new Set(Object.keys(pend)); for (const k in pend) delete this.text[k]; this.trim();
      const day = this.day, all = Object.keys(this.days).sort(), old = all.filter((k) => k < day), pack = (l) => `{"v":1,"days":{${l.map((k) => `"${k}":${k === day ? JSON.stringify(this.days[k]) : (this.text[k] ||= JSON.stringify(this.days[k]))}`).join(',')}}}`, text = pack(all), copy = this.copied !== day && old.length ? pack(old) : '', tmp = `${this.file}.${this.id}.tmp`; this.save = false;
      await fs.promises.writeFile(tmp, text, { mode: 0o600 }); const m = this.mark(tmp); await fs.promises.rename(tmp, this.file); this.stamp = m;
      if (copy) { this.copied = day; await fs.promises.writeFile(`${this.file}.day${Math.floor(Date.parse(day) / DAY) % 5}`, copy, { mode: 0o600 }).catch((e) => this.moan(e)); } // today is never in a copy: it still has its small groups
    } catch (e) { this.save = true; for (const k in pend) this.pend[k] = this.pend[k] ? join(pend[k], this.pend[k]) : pend[k]; this.moan(e); }
  }
  async close() { clearInterval(this.T); clearInterval(this.H); await this.flush(); }

  // ---------- showing it ----------
  /** Everything the page needs for one choice. days: 1, 7 or 30. who: '' for everybody, 'd:phone', 'c:in'. Small groups are already gone when it leaves here, and "other" cannot be asked for by itself.
      done: the days of this choice that are over, since we began to count. hid: how many more there were on which this group was too small to show, so nobody knows its number; they are in no average.
      "A day" on the page means the average of those: today is not finished, and days before we began are not days without visitors.
      full and busy: how often a connection used up its share, and on how many days there was no room to count everybody. */
  view(days = 7, who = '') {
    this.roll(); const n = [1, 7, 30].includes(days) ? days : 7, t0 = this.now(), miss = (d, x, y) => !!d && !d[x][y] && (!!d[x].other || (!Object.keys(d[x]).length && d.t.people > 0)), names = (a, b) => Array.from({ length: b - a }, (_, i) => dayOf(t0 - (b - 1 - i) * DAY)), folded = new Map(), get = (k) => { if (!folded.has(k)) folded.set(k, this.days[k] ? (this.days[k].shut ? this.days[k] : fold(this.days[k])) : null); return folded.get(k); };
    const [s, g] = /^(d:(phone|desk)|c:(earth|[a-z]{2}))$/.test(who) ? who.split(':') : [], cut = (d) => (!d ? {} : s ? d[s][g] || {} : d.t), sum = (l) => l.reduce((a, k) => plus(a, cut(get(k))), {}), all = Object.keys(this.days).sort(), now = names(0, n), over = now.filter((k) => k < this.day && all.length && k >= all[0]), done = s ? over.filter((k) => !miss(get(k), s, g)) : over, before = names(n, n * 2), lands = {}, kinds = {}, e = {}, note = { full: 0, busy: 0 };
    for (const k of now) { const d = get(k); if (!d) continue; for (const [o, l] of [[lands, d.c], [kinds, d.d]]) for (const c in l) { const x = o[c] ||= [{}, 0]; plus(x[0], l[c]); if (k < this.day) x[1] += l[c].people || 0; } plus(e, d.e, mistake); note.full += d.t.full || 0; if (d.t.busy) note.busy++; }
    for (const [o, x] of [[lands, 'c'], [kinds, 'd']]) for (const c in o) { const n = c === 'other' ? over.length : over.filter((k) => !miss(get(k), x, c)).length; o[c][1] = n ? o[c][1] / n * done.length : 0; } // the page divides by the number of days in done
    const tot = (t, p) => Object.keys(t).reduce((a, k) => a + (k.startsWith(p) ? t[k] : 0), 0), order = (o) => Object.entries(o).map(([c, x]) => [c, ...x]).sort((a, b) => (a[0] === 'other') - (b[0] === 'other') || (b[1].people || 0) - (a[1].people || 0));
    return { at: t0, today: this.day, since: all[0] || this.day, days: n, who: s ? who : '', live: this.live() || {}, few: FEW, share: SHARE, ...note, series: names(0, Math.max(7, n)).filter((k) => k === this.day || (all.length && k >= all[0])).map((k) => { const t = cut(get(k)); return { day: k, visits: t.visit || 0, people: t.people || 0, players: t.players || 0, starts: tot(t, 'start:'), ends: tot(t, 'end:'), ...(s && miss(get(k), s, g) ? { hid: true } : {}) }; }), t: sum(now), done: { n: done.length, t: sum(done), hid: over.length - done.length }, prev: n > 1 && all[0] <= before[0] && !(s && before.some((k) => miss(get(k), s, g))) ? sum(before) : null, peak: Math.max(0, ...now.map((k) => get(k)?.peak || 0)), lands: order(lands), kinds: order(kinds), errors: Object.entries(e).sort((a, b) => b[1] - a[1]).slice(0, 8), games: G.map((id) => [id, GAMES[id].name]), worlds: WORLDS, songs: SONGS.map((x) => [x.id, x.title]) };
  }

  // ---------- over http ----------
  /** Ten wrong keys and the connection has to wait, up to an hour. The right key always opens: somebody guessing on the same wifi cannot lock the owner out.
      true if the request was for us. POST /tally: from pages. GET /stats: an empty page with a lock. POST /stats: the numbers, for whoever has the key. */
  http(req, res, p) {
    if (p !== '/tally' && p !== '/stats') return false; const end = (code, h = {}, b) => { res.writeHead(code, { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h }).end(b); }, ip = () => netKey(req, this.proxy, this.salt);
    try {
      this.roll(); const o = req.headers.origin, site = req.headers['sec-fetch-site']; let same = !!o || site === 'same-origin'; if (o) try { same = new URL(o).host === req.headers.host; } catch { same = false; }
      if (p === '/tally') { if (req.method !== 'POST') { end(405, { allow: 'POST' }); return true; } // the page itself may come from another address (src/line.js). Our policy asks browsers not to say where somebody comes from, and some take that so seriously that a beacon has the origin "null": then sec-fetch-site knows, which no page can write itself
        same ||= ours(o, this.host) || (o === 'null' && (site === 'same-origin' || (site === 'same-site' && below(req.headers.host, this.host)))); if (!same || hush(req)) { req.resume(); end(204); return true; } this.read(req, (text) => { this.tally(text, ip()); end(204); }, () => end(413, { connection: 'close' })); return true; } // always the same answer, counted or not
      if (!this.key || !this.html) { req.resume(); end(404, { 'content-type': 'text/plain' }, 'Not found'); return true; }
      if (req.method === 'GET' || req.method === 'HEAD') { end(200, this.html.head, req.method === 'GET' ? this.html.body : undefined); return true; }
      if (req.method !== 'POST') { end(405, { allow: 'GET, POST' }); return true; } const json = (code, x) => end(code, { 'content-type': 'application/json' }, JSON.stringify(x)); if (!same && (o || site)) { req.resume(); json(403, { no: 'site' }); return true; } // other websites may not even try; a program such as tools/stats.mjs sends neither header
      const net = ip(), k = /^Bearer (.{1,300})$/.exec(req.headers.authorization || '')?.[1]; if (!k) { req.resume(); json(401, { no: 'key' }); return true; }
      if (!this.fits(k)) { if ((this.bad.get(net) || 0) >= 10) { req.resume(); json(429, { no: 'wait' }); return true; } if (this.bad.size > 20000) this.bad.clear(); this.bad.set(net, (this.bad.get(net) || 0) + 1); req.resume(); json(401, { no: 'wrong' }); return true; }
      this.read(req, (text) => { let q = {}; try { q = JSON.parse(text || '{}') || {}; } catch {} json(200, this.view(q.days, typeof q.who === 'string' ? q.who : '')); }, () => end(413, { connection: 'close' }));
    } catch (e) { this.moan(e); if (!res.headersSent) end(500); } return true;
  }
  /** Compared as two scrambled values of the same length, in the same time whatever is wrong with it. */
  fits(k) { const h = (x) => createHash('sha256').update(x).digest(); return !!this.key && timingSafeEqual(h(k), h(this.key)); }
  read(req, ok, big) { let b = [], n = 0; const t = setTimeout(() => req.destroy(), 10000); req.on('data', (d) => { if (!b) return; if ((n += d.length) > 3000) { b = null; clearTimeout(t); big(); return; } b.push(d); }); req.on('end', () => { clearTimeout(t); if (!b) return; try { ok(Buffer.concat(b).toString('utf8')); } catch (e) { this.moan(e); } }); req.on('error', () => clearTimeout(t)); req.on('close', () => clearTimeout(t)); }
}
/** The page with the numbers on it (without any numbers in it), and a policy that lets it run nothing but itself. Fonts: where to get the two we use. */
export function page(font = {}, open = false) {
  const face = (n, u, w) => (u ? `@font-face{font-family:'${n}';src:url(${u}) format('woff2');font-weight:${w};font-display:swap}` : ''), html = fs.readFileSync(new URL('./stats.html', import.meta.url), 'utf8').replace('<body>', open ? '<body data-open="1">' : '<body>').replace('/*FONTS*/', () => face('Shrikhand', font.title, 400) + face('Familjen', font.body, '400 700')), sha = (t) => `'sha256-${createHash('sha256').update(new RegExp(`<${t}>([^]*?)</${t}>`).exec(html)[1]).digest('base64')}'`;
  return { body: html, head: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY', 'cross-origin-opener-policy': 'same-origin', 'permissions-policy': 'camera=(), microphone=(), geolocation=()', 'content-security-policy': `default-src 'none'; script-src ${sha('script')}; style-src ${sha('style')}; connect-src 'self'; font-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` } };
}
