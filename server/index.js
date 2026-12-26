// One Node process: serves the game, pairs players, referees matches.
// Players are only ever told each other's catalogue name, country and look. No IPs, no ids, no video.
import http from 'node:http';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { GAMES, isGame, referee } from '../shared/games.js';
import { SONGS, shuffled } from '../shared/songs.js';
import { validMove } from '../shared/pose.js';
import { Robot, wanted } from '../shared/robot.js';
import { Square, ROOM } from '../shared/square.js';
import { earned, seedOf } from '../shared/ring.js';
import { Board } from './board.js';
import { Store, Blocks } from './store.js';
import { files, lineNames } from './files.js';
import { Rooms, tidy } from './rooms.js';
import { Friends } from './friends.js';
import { Homes } from './homes.js';
import { Isles } from './isles.js';
import { Far } from './far.js';
import { Stats, hush } from './stats.js';
import { Queue, Asks } from './queue.js';
import { post, acted, Lag, Meter, Nets, refuse, relayList, moan, ours, PAYLOAD, KEEP, Tape, broke, played, settle } from './wire.js';
import { randomProfile, cleanProfile, season, EMOTES, REPORTS } from '../shared/catalog.js';

if (process.env.ROLE === 'relay') { await import('./relay.js'); await new Promise(() => {}); } // the same package can run as a match server: then nothing below this line ever happens

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +process.env.PORT || 5190, dev = process.argv.includes('--dev');
const DATA = process.env.DATA_FILE || path.join(root, 'data', 'moderation.json');

const HOST = process.env.PUBLIC_HOST || '', PROXY = !!(process.env.WEBSITE_SITE_NAME || process.env.TRUST_PROXY); // the public address; and whether a trusted front door tells us who is calling
const MAX_ALL = +process.env.MAX_PEOPLE || 3000, MAX_NET = +process.env.MAX_PER_NET || 300, NEW_NET = +process.env.MAX_NEW_PER_NET || 240; // open at once; open at once from one connection; new per minute from one connection

// ---------- moderation memory: hashed anonymous ids only ----------
const store = new Store(DATA), board = new Board(store.d.board); store.onload = (d) => { board.d = d.board; friends.index(); }; board.change = (fn) => store.change((d) => fn(d.board));
const blocks = new Blocks(store, { most: +process.env.MAX_NEW_BLOCKS || undefined }), blocked = (a, b) => blocks.has(a.id, b.id);
const block = (a, id) => { friends.part(a.id, id); blocks.add(a.id, id, a.net); isles.part(a.id, id); };
const DAY = 864e5;
const homes = new Homes({ dir: DATA.replace(/(\.json)?$/, '-homes'), most: +process.env.MAX_HOMES || undefined, fresh: +process.env.MAX_NEW_HOMES || undefined }); // the floating islands, each under a scrambled secret
const stats = new Stats({ file: DATA.replace(/(\.json)?$/, '-stats.json'), dist: process.env.DIST_DIR || path.join(root, 'dist'), key: process.env.STATS_KEY, proxy: PROXY, host: HOST, clients: () => clients }); // daily totals for the owner, never who
const reporters = (id) => new Set((store.d.reports[id] || []).filter((r) => Date.now() - r.at < 7 * DAY).map((r) => r.net || r.by)).size; // several reports from one connection count once, so nobody can gang up alone
const timedOut = (id) => reporters(id) >= 5; // five different people in a week = friends-only for now

// ---------- lobby ----------
const clients = new Set(), asks = new Asks(), line = new Queue({ games: Object.keys(GAMES), ok: (a, b) => a.id !== b.id && !blocked(a, b), pair: (a, b, game) => pair(a, b, game, undefined, 12000) }); // strangers: after 12 seconds it begins, whoever is still loading joins in
const tell = (c, m) => post(c?.ws, m);
const okSong = (i) => (Number.isInteger(i) && SONGS[i] ? i : 0), has = (list, i) => Number.isInteger(i) && i >= 0 && i < list.length;

/** After a finished match: points for the flag each person played under, if they really played. A game may decide for itself who won (a team wins together), otherwise the scores do. */
function award(m, ps, bot) {
  const s = m.p.map((p) => p.score);
  ps.forEach((p, i) => { if (!p || !played(m, i)) return; const res = m.outcome?.(i) ?? (s[i] === s[1 - i] ? 'tie' : s[i] > s[1 - i] ? 'win' : 'lose'); const pts = timedOut(p.id) ? 0 : board.add(p.id, p.flag, res, bot, Date.now(), p.net); if (m.quit && i === m.gone) return; p.owed = { t: 'ranks', pts, bot, country: p.flag, place: board.place(p.flag) }; tell(p, p.owed); });
}
/** Whoever played a match to its end and hit at least once gets a seed of that game, win or lose, wherever it was refereed (earned() is kinder than played(), which guards the ranking). Not whoever walked out. full: they cannot hold any more of that kind. grew, ripe: what the match has done to their garden. The page is only told; it never says that it has one. */
function seed(d, m) {
  const k = seedOf(d.game); if (!k) return;
  d.ps.forEach((p, i) => { if (!p || i === m.gone || !earned(m, i)) return; p.gift = isles.won(p, k); gift(p); });
}
/** Not to a page from before the ring. And at Christmas, while there is no ring, only to one that knows the garden: the others keep their seed all the same, and find it in January. */
const gift = (c) => { if (c.gift && c.news && (c.knows || !season.xmas())) tell(c, c.gift); };
/** Starts a match for one or two people: on a match server if one is clearly closer to everybody, else right here. d: { game, song, wait, ps, bot (what the robot looks like), room }.
    how, when a match comes back from a match server: { quiet, ready } it had not begun, so only the referee changes; { moved } it had, so it starts afresh. */
function play(d, how = {}) {
  const { game, song, ps, bot } = d; d.did ||= [0, 0]; d.tapes = [new Tape(), new Tape()]; const at = how.quiet || how.moved ? null : far.pick(ps); let r;
  const m = at ? far.play(at, d) : referee({ game, song, wait: d.wait, lead: d.lead, delay: (i) => ps[i]?.lag?.ms ?? null, send: (i, x) => { if (x.t === 'start') d.at ||= Date.now(); if (x.t === 'end') { m.win = x.winner; if (m.gone === 0 || m.gone === 1) x = { ...x, gone: m.gone }; } if (ps[i]) d.tapes[i].say(ps[i].ws, x); else r?.hear(x); }, onEnd: () => finish(d, m) });
  ps.forEach((p, i) => { p.match = m; p.seat = i; p.rival = ps[1 - i] || null; p.lastRival = ps[1 - i]?.id || null; p.again = false; p.after = p.owed = p.gift = null; p.flag = p.profile.country; p.play = d; if (d.room || bot || (how.moved && i !== how.by)) p.met = 0; }); // it began anew because of somebody else: free to go
  if (!at) for (const p of ps) p?.lag?.ask(3); if (bot && !at) r = ps[0].robot = new Robot(m, d); if (!how.quiet && !how.moved) stats.start(ps, game, !!bot, song, d.pride);
  if (how.quiet) { for (const p of ps) tell(p, { t: 'home' }); how.ready.forEach((x, i) => x && ps[i] && m.setReady(i)); return; }
  ps.forEach((p, i) => tell(p, { t: 'match', game, song, you: i, rival: bot ? { ...bot, bot: true } : ps[1 - i].profile, ...(bot ? {} : { friend: friends.are(p.id, ps[1 - i].id) }), ...(at ? { at: far.ticket(m, i) } : {}), ...(how.moved ? { moved: true } : {}) }));
}
/** The end of a match, wherever it was played. */
function finish(d, m) {
  const { ps, room, bot } = d, gone = m.gone, left = ps[gone]; if (!m.far) d.endAt = Date.now(); ps.forEach((p, i) => p !== left && line.played(p, !bot && played(m, i) && p.net !== ps[1 - i].net)); if (left) line.left(left, ps[1 - gone], { at: d.at, did: [d.did[gone], d.did[1 - gone]] });
  ps.forEach((p, i) => { p.lastRival = ps[1 - i]?.id || null; if (room) p.match = p.rival = null; }); stats.end(ps, m); award(m, ps, !!bot); seed(d, m); // friends simply go back to their room
  if (room) { if (d.game === 'dance') room.song = fresh(ps[0], ps[1]); rooms.won(room, ps[m.win] || null); } // a new song is already waiting for the rematch; nobody beats anybody in a team game
  ps.forEach((p, i) => { const f = p.after; p.after = null; f?.(); if (i === gone) { if (p.away || p.ws.readyState !== 1) bye(p); else { if (!m.quit) tell(p, { t: 'left' }); leave(p); } } else if (p.away) setTimeout(() => p.away && p.play === d && bye(p), KEEP); }); // whoever did not make it back to the match server has lost it
}
const far = new Far({ list: relayList(process.env.RELAYS), secret: process.env.RELAY_SECRET, done: finish, home: (d, m) => { const g = d.ps.find((p) => p.real); if (g) return leave(g); /* one of them has walked out already: nobody begins again with an empty seat */ play(d, m.began ? { moved: true, by: m.by } : { quiet: true, ready: m.ready }); for (const p of d.ps) if (p.away) bye(p); }, quit: (c, m, cut) => { if (c?.match !== m) return; if (cut) tell(c, { t: 'left' }); (c.away ? bye : leave)(c); },
  sub: (m, s, cut) => { const p = m.d.ps[s]; if (!p) return; if (p.real) { p.stays = true; return gave(m, p); } if (p.match !== m) return; const g = ghost(p); g.stays = true; gave(m, g); if (p.away || p.ws.readyState !== 1) return bye(p); if (cut) tell(p, { t: 'left' }); leave(p); if (p.room) rooms.show(p.room); } });
/** On a match server the last word may take a moment to get here. Whatever someone taps on the results screen meanwhile waits for it. */
const later = (c, fn) => { if (!c.match?.far || c.match.over || !c.match.began) return false; c.after = fn; return true; };
/** The last argument is what the page asked for (wanted in robot.js): which rival, his step, and how soon it begins. */
function robotMatch(c, game, song, { bot = randomProfile(), pride, lead }) { walkOut(c); exitTown(c); rooms.quit(c); play({ game, song, ps: [c], bot, pride, lead }); }
/** A song neither of them has had lately. */
const fresh = (a, b) => shuffled([...new Set([...(a.heard || []), ...(b.heard || [])])]), hear = (c, song) => { c.heard = [...(c.heard || []).filter((x) => x !== song), song].slice(-(SONGS.length >> 1)); };
function pair(a, b, game, song, wait, room) {
  if (!room) { rooms.quit(a); rooms.quit(b); } line.take(a); line.take(b); exitTown(a); exitTown(b);
  asks.clear(a, b); const d = { game, song: song ?? fresh(a, b), wait, ps: [a, b], room }; if (game === 'dance') for (const p of d.ps) hear(p, d.song); play(d);
}
const did = (c, n) => { const d = c.play.did; d[c.seat] = Math.max(d[c.seat], n); }; // how far they are: 1 ready, 2 playing
function enqueue(c, game) {
  const out = timedOut(c.id); if (!out && line.all[game].includes(c)) return tell(c, { t: 'queued' }); // they already wait for this one
  walkOut(c); rooms.quit(c);
  if (out) return tell(c, { t: 'notice', code: 'timeout' });
  if (!line.put(c, game)) tell(c, { t: 'queued' });
}
function leave(c) {
  line.take(c); c.after = null; away.delete(c); c.away = false;
  c.robot?.stop(); c.robot = null;
  if (c.match) {
    const r = c.rival, { at, did } = c.play; if (r && !c.match.over) line.left(c, r, { at, did: [did[c.seat], did[1 - c.seat]], free: c.match.far ? c.match.out[r.seat] : r.away }); c.met = 0; if (r) r.met = 0; stats.quit(c); c.match.stop(r?.away ? r.seat : undefined); c.match = null; c.rival = null;
    if (r) { r.match = null; r.rival = null; tell(r, { t: 'left' }); if (r.away) bye(r); }
    if (c.room) rooms.show(c.room);
  }
}
const GONE = { readyState: 3, send() {}, ping() {}, close() {}, terminate() {} };
/** A stand-in keeps the seat of c, who is free from now on: whoever stays goes on playing, and in the end everything is counted as if c still sat there. */
function ghost(c) { const g = { ...c, ws: GONE, real: c, away: true, room: null, square: null, me: null, land: null, lander: null, after: null, robot: null }; c.play.ps[c.seat] = g; if (c.rival) c.rival.rival = g; if (c.robot) c.robot = null; c.match = c.rival = c.run = null; c.met = 0; return g; }
/** A robot sits there now and the match goes on: the one who has gone has left now, not when it ends. */
function gave(m, g) { const { at, did } = g.play, r = g.rival; if (r) line.left(g, r, { at, did: [did[g.seat], did[1 - g.seat]], free: m.far ? m.out[r.seat] : r.away }); }
/** Free at once, and back in their room if they came from one. */
const freed = (c) => { leave(c); if (c.room) rooms.show(c.room); };
/** Somebody taps Leave, or goes off to do something else, in the middle of a match with a person: the same as closing the page. Whoever stays has won if they really played and are not behind; a team gets its result.
    Free, with nothing for anybody: before the start, a robot, and a rival whose line is broken. A block or a report never comes through here but takes the plain leave(): the one it is about gets nothing for it, and hears just what everybody hears whose rival had to go.
    They are free at once. A stand-in keeps their seat until the result is known, because on a match server that takes a moment. */
function walkOut(c) {
  const m = c.match, r = c.rival; if (m && !m.over && !m.far && r && !r.real && m.takes?.(c.seat)) { const g = ghost(c); m.gone = g.seat; gave(m, g); return freed(c); } if (m?.banked && !m.over && (!m.far || !r || r.real)) { if (!m.far) { m.end(); return leave(c); } const g = ghost(c); far.leave(m, g.seat); setTimeout(() => g.match === m && !m.over && leave(g), 20000).unref(); return freed(c); } // the result is settled already
  if (!r || m.over || !(m.far ? m.began : m.started) || (m.far ? m.out[r.seat] && !GAMES[m.game].team : r.away)) return leave(c);
  const g = ghost(c); leave(c);
  if (m.far) { far.leave(m, g.seat); setTimeout(() => g.match === m && !m.over && !g.stays && leave(g), 20000).unref(); } else { m.gone = g.seat; if (!settle(m, g.seat, GAMES[m.game].team)) { m.gone = undefined; leave(g); } }
  if (c.room) rooms.show(c.room);
}
// ---------- away ----------
// The line to us broke while somebody was playing on a match server. Whatever the reason, the match goes on there and counts, so cutting the line gains nothing. We keep their place until it is over.
const away = new Set();
function bye(c) { leave(c); rooms.drop(c); exitTown(c); }
/** Playing right here, and the match has begun (or ended so recently that they may not know yet how; friends are back in their room by then). */
const plays = (c, ms = 3000) => (c.match && !c.match.over ? !c.match.far && !!c.play.at : (!!c.match || (!!c.room && c.play?.room === c.room)) && Date.now() - (c.play.endAt || 0) < ms);
/** The line of somebody who plays here has closed. If it broke, their seat is kept for a while and the match goes on. If not, or if they do not come back, they have gone: whoever stayed and is not behind has won. */
function lost(c, code) {
  const m = c.match; if (broke(code)) { c.away = true; away.add(c); if (c.rival && !m.over) tell(c.rival, { t: 'hang', on: true }); setTimeout(() => c.away && c.match === m && lost(c), KEEP); return; }
  if (c.rival && !c.rival.real && !m.over && !m.far && m.takes?.(c.seat)) { const g = ghost(c); m.gone = g.seat; gave(m, g); return bye(c); } if (m && !m.over && m.banked) { if (!m.far) m.end(); else { const g = ghost(c); setTimeout(() => g.match === m && !m.over && leave(g), 20000).unref(); } return bye(c); }
  if (c.rival && !c.rival.real && !m.over) { m.gone = c.seat; if (!settle(m, c.seat, GAMES[m.game].team)) m.gone = undefined; } bye(c);
}
/** Their page has found its way back, on a new line: it takes over from the old one. A second tab never says `back`, so it never does. */
function resume(c, got) {
  const o = c.match || c.room ? null : [...away, ...clients].find((x) => x !== c && x.id === c.id && (x.away || far.plays(x.match, x.seat) || plays(x, 15000))); if (!o) return got !== undefined && tell(c, { t: 'lost' }); // got: it was playing here, and that is over. 15 seconds: a line that dies without a word takes that long to be noticed
  const chair = rooms.seat(o); if (chair) chair.c = c; for (const k of ['match', 'seat', 'rival', 'lastRival', 'play', 'flag', 'met', 'again', 'run', 'heard', 'spot', 'room', 'robot', 'after', 'owed', 'gift']) c[k] = o[k];
  if (c.match) { c.play.ps[c.seat] = c; if (!c.match.far) c.lag.ask(3); } if (c.rival) c.rival.rival = c; const was = o.away; away.delete(o); o.away = false; o.match = o.rival = o.room = o.run = o.robot = null; o.ws.terminate(); tell(c, { t: 'still' });
  if (was && c.match && !c.match.far && c.rival && !c.match.over) tell(c.rival, { t: 'hang', on: false });
  if (c.match ? !c.match.far : got !== undefined && c.play) c.play.tapes[c.seat].again(c.ws, got); if (c.room && !c.match) rooms.show(c.room); // friends whose match ended meanwhile are back in their room already, but have yet to hear how it ended
  if (c.owed) tell(c, c.owed); gift(c); // it says how many they have now, so hearing it twice does no harm
}
// ---------- town squares ----------
let squares = [];
/** The last one out goes to play a match: their square waits, standing still, for ten minutes, for everybody who was in it lately. So whoever comes back finds the ring as it was, and meets the next sleeper and not the first one again and again. By scrambled number, in memory only. */
const naps = new Map(), NAP = 600000, NAPS = 400;
function exitTown(c) {
  isles.exit(c); const s = c.square; if (!s) return; c.spot = [c.me.x, c.me.z]; s.leave(c.me); c.square = c.me = null; s.left = Date.now(); // two friends go off together: whichever of them is back first has to find it
  if (s.on) { isles.hand(c).eyes = s.eyes + (s.state === 'grow' ? 0 : 1); naps.delete(c.id); naps.set(c.id, s); if (naps.size > NAPS) naps.delete(naps.keys().next().value); } if (!s.people.length) squares = squares.filter((q) => q !== s);
}
/** A square holds sixteen people and six robots, then the next one opens. You land with your friends if they are out, else wherever it is busiest. */
function enterTown(c, away) {
  exitTown(c); const solo = timedOut(c.id), ok = (s) => !solo && !s.solo && s !== away && s.people.length < ROOM - 6 && !s.people.some((p) => p.c.id === c.id || blocked(p.c, c));
  const pals = (s) => s.people.filter((p) => p.c && friends.are(c.id, p.c.id)).length; const nap = naps.get(c.id); naps.delete(c.id); let s = squares.filter(ok).sort((a, b) => pals(b) - pals(a) || (b === nap) - (a === nap) || b.people.length - a.people.length)[0]; if (!s && nap && nap !== away && nap.solo === solo && !squares.includes(nap) && Date.now() - nap.left < NAP) squares.push(s = nap);
  if (!s) { s = new Square({ solo, note: (k, p, x) => { if (!p.c) return; if (k === 'plant') { stats.add('plant', p.c); isles.planted(p.c, x.k, x.g); } else if (k === 'wake') { stats.add('eye', p.c); if (x.did) isles.fluffed(p.c); } else if (k === 'tip') isles.tipped(p.c, x.k); } }); s.eyes = isles.hand(c).eyes || 0; squares.push(s); } // reported players get a town of robots
  c.square = s; c.me = s.join(c.profile, (m, text) => post(c.ws, m, text), c.spot, { n: c.news ? 1 : 0, seeds: isles.home(c).seeds, key: c.id }); c.me.c = c; isles.gate(c);
}
const neighbour = (c, id) => (Number.isInteger(id) ? (c.square || c.land)?.who.get(id) : null);
/** Who a block or report is about: a person in the same square or on the same island, the match rival, or the friend in the room. */
const target = (c, m) => (m.id === undefined ? c.rival?.id || rooms.other(c)?.id || c.lastRival : neighbour(c, m.id)?.c?.id);
const rooms = new Rooms({ tell, blocked, begin: (a, b, r) => pair(a, b, r.game, r.song, 25000, r), free: (c) => { walkOut(c); exitTown(c); }, taken: (code) => friends.codes.has(code), friend: (a, b) => friends.are(a, b) });
const people = new Map(); // who is connected right now
const friends = new Friends({ most: +process.env.MAX_NEW_FRIENDS || undefined, store, tell, blocked, taken: (code) => rooms.all.has(code), home: (id) => !!isles.homeOf(id), find: (id) => people.get(id), invite: (c, game) => { if (!c.room) { walkOut(c); rooms.create(c, isGame(game) ? game : 'dance', 0); if (c.room) stats.add('room', c); } else if (isGame(game) && game !== c.room.game) rooms.set(c, game); return c.room?.code; }, enter: (c, code) => rooms.join(c, code) });
friends.made = (c) => stats.add('friend', c);
const slow = (c) => { if ((c.joins = (c.joins || 0) + 1) <= 20) return false; tell(c, { t: 'notice', code: 'slow' }); return true; };
const isles = new Isles({ homes, friends, tell, blocked, clients: () => clients, free: (c) => { walkOut(c); rooms.quit(c); exitTown(c); }, slow, count: (k, c) => stats.add(k, c) });
/** No guessing codes. Wrong ones are counted: ten a minute for each line, or four once their whole address has had sixty. A right one gets through, however many wrong ones the rest of a school has typed, unless this very line has been guessing. A link to a room that is not there counts too, although it opens one: otherwise links would be a way to guess for ever. */
const guess = (c, right) => { const t = Date.now(); if (t - (c.missAt || 0) > 60000) { c.missAt = t; c.miss = 0; } if (c.miss >= (c.n.joins >= 60 ? 4 : 10)) { tell(c, { t: 'notice', code: 'slow' }); return true; } if (!right) { c.miss++; c.n.joins++; } return false; };

const on = {
  hello(c, m) {
    if (typeof m.token !== 'string' || !/^[\w-]{16,64}$/.test(m.token)) return;
    const id = createHash('sha256').update(m.token).digest('hex').slice(0, 24); if (c.id && c.id !== id) return; // nobody changes who they are half way, for instance to dodge a report
    c.id = id;
    if (m.n === 1) c.news = true; // this page understands bundled news and the ring (c.n is something else: the tally of its address)
    c.profile = cleanProfile(m.profile); people.set(c.id, c); stats.hello(c, m.s); rooms.profile(c); friends.seen(c); isles.hello(c, m);
    tell(c, { t: 'hello', v: send.version, js: send.entry, ...(far.list.length ? { relays: far.list } : {}) }); far.time(c); if (store.d.people?.[c.id]?.q.length) friends.push(c, true); if (m.back === true) resume(c, m.got);
  },
  ping(c, m) { tell(c, { t: 'pong', c: m.c, s: Date.now() }); },
  near(c, m) { far.near(c, m.ms); },
  queue(c, m) { if (isGame(m.game)) enqueue(c, m.game); },
  create(c, m) { if (isGame(m.game) && !slow(c)) { rooms.create(c, m.game, okSong(m.song)); if (c.room) stats.add('room', c); } },
  join(c, m) { const code = friends.door(c, m.code); if (c.room && code === c.room.code) return rooms.show(c.room); if (!slow(c) && !guess(c, rooms.real(code))) rooms.join(c, code, m.make === true, isGame(m.game) ? m.game : 'dance', okSong(m.song)); },
  set(c, m) { rooms.set(c, isGame(m.game) ? m.game : undefined, Number.isInteger(m.song) ? okSong(m.song) : undefined); },
  rdy(c, m) { if (!later(c, () => on.rdy(c, m))) rooms.ready(c, m.s); },
  quit(c) { walkOut(c); rooms.quit(c); },
  // friends: ask by code, by tapping someone in town, or whoever you just played with
  friends(c, m) { c.book = m.open !== false; if (c.book) friends.push(c, true); },
  /** Room codes and friend codes look alike, and no code is ever both, so whoever types one need not know which it is. m.any: the page understands `door`. An older page takes every code with four digits for a friend code; it gets a room as an invitation, which it does understand. */
  befriend(c, m) {
    if (slow(c)) return; const typed = m.code !== undefined, pal = typed && friends.real(m.code), room = typed && !pal && rooms.real(m.code); if (typed && guess(c, pal || room)) return;
    if (room) { const r = rooms.peek(c, m.code); return tell(c, !r ? { t: 'friended', state: 'nocode' } : m.any === true ? { t: 'door', code: r.code } : { t: 'invited', from: { ...r.seats.find((s) => s && s.id !== c.id)?.profile || c.profile, code: '' }, room: r.code, game: r.game }); }
    if (timedOut(c.id)) return tell(c, { t: 'friended', state: 'full' }); if (typed) friends.byCode(c, m.code); else friends.ask(c, target(c, m));
  },
  accept(c, m) { friends.accept(c, m.code, m.yes === true); },
  unfriend(c, m) { const id = typeof m.code === 'string' && friends.codes.get(tidy(m.code)); friends.remove(c, m.code); if (id) isles.part(c.id, id); },
  call(c, m) { friends.call(c, m.code, m.game); },
  nope(c, m) { friends.nope(c, m.code); },
  robot(c, m) { if (isGame(m.game)) robotMatch(c, m.game, okSong(m.song), wanted(m)); },
  leave: walkOut,
  /** Everybody in the square sees somebody come and go, so nobody does it all the time. Asked again within a second: they stay where they are, and only their own page gets the picture again. */
  town(c) { walkOut(c); rooms.quit(c); const t = Date.now(), s = c.square; if (s && t - (c.townAt || 0) < 1000) return tell(c, s.picture(c.me)); if (slow(c)) return; c.townAt = t; enterTown(c); },
  untown: exitTown,
  walk(c, m) { if (c.square) c.square.walk(c.me, m.x, m.z); else if (c.land) c.land.walk(c.lander, m.x, m.z); },
  say(c, m) { if (c.square) c.square.say(c.me, m.i); else if (c.land) c.land.say(c.lander, m.i); },
  act(c, m) { if (c.square) c.square.act(c.me, m.i); else if (c.land) c.land.act(c.lander, m.i); },
  lolly(c) { if (c.square) c.square.lolly(c.me); },
  plant(c, m) { if (c.square) c.square.plant(c.me, m.i, m.k); },
  // the floating islands. The page only asks; what grows is decided here
  isle(c, m) { isles.enter(c, m); },
  sow(c, m) { isles.deed(c, m.i, (r, p) => r.sow(p, m.i, m.l, m.w)); },
  water(c) { isles.deed(c, 0, (r, p) => r.water(p)); },
  pull(c, m) { isles.deed(c, m.i, (r, p) => r.pull(p, m.i)); },
  coat(c, m) { isles.deed(c, 0, (r, p) => r.coat(p, m.g, m.n)); },
  touch(c, m) { if (c.land) c.land.touch(c.lander, m.at); },
  homekey(c, m) { isles.key(c, m.key); },
  nohome(c, m) { isles.nohome(c, m).catch((e) => console.error('homes: delete', e.message)); },
  /** Challenge someone in the square. One open question for each pair, and a "not now" or no answer at all counts for a minute. */
  ask(c, m) {
    const p = c.square && neighbour(c, m.id), now = Date.now(); if (!p || p === c.me || !isGame(m.game) || now - (c.askedAt || 0) < 1500) return; c.askedAt = now;
    if (p.bot) { const sq = c.square, me = c.me; p.busy = true; sq.say(p, 4); setTimeout(() => { p.busy = false; if (c.square === sq && c.me === me) robotMatch(c, m.game, okSong(m.song), wanted(m, p.profile)); }, 1100); return; }
    const say = asks.ask(c, p.c, { game: m.game, song: okSong(m.song), me: c.me.id, to: p.id }); if (say === 'no' || say === 'later') return tell(c, { t: 'no', id: p.id, code: say === 'no' ? 'later' : undefined }); // `code` makes the page say "They said not now", so only if they did
    if (say === 'new') { p.c.movedAt = now; tell(p.c, { t: 'ask', id: c.me.id, game: m.game }); } tell(c, { t: 'asked', id: p.id });
  },
  /** Yes, in a moment. Whoever asked is told, and goes on waiting. */
  soon(c, m) { const o = neighbour(c, m.id)?.c || neighbour(c, people.get(asks.from(c, m.id))?.me?.id)?.c; if (o && asks.soon(o, c)) tell(o, { t: 'soon', id: c.me.id }); },
  answer(c, m) {
    const o = neighbour(c, m.id)?.c || neighbour(c, people.get(asks.from(c, m.id))?.me?.id)?.c, a = o && asks.answer(o, c, !!m.yes); if (!a) return m.yes === true && !c.match ? tell(c, { t: 'no', id: m.id, code: 'busy' }) : undefined; // a yes always gets an answer
    if (!m.yes) return tell(o, { t: 'no', id: c.me.id });
    leave(c); leave(o); pair(o, c, a.game, a.song, 60000);
  },
  ready(c) { if (!c.match) return; did(c, 1); c.match.setReady(c.seat); },
  pose(c, m) {
    // Only the number of a move from our own library gets through. Raw body data is dropped, whoever sends it.
    const now = Date.now(); if (c.match?.game !== 'dance' || !c.rival || !validMove(m.m) || now - (c.lastPose || 0) < 90) return;
    c.lastPose = now; tell(c.rival, { t: 'pose', m: m.m });
  },
  ev(c, m) { if (c.play?.at && acted(m.e)) did(c, 2); c.match?.event(c.seat, m.e); },
  emote(c, m) {
    const now = Date.now(); const to = c.rival || rooms.other(c)?.c; if (!to || !has(EMOTES, m.i) || now - (c.lastEmote || 0) < 2000) return;
    c.lastEmote = now; tell(to, { t: 'emote', i: m.i });
  },
  again(c) {
    if (later(c, () => on.again(c))) return; if (!c.match?.over || !c.rival || c.room || c.again) return; c.again = true; // asking once is enough: play() forgets it for the next match
    if (c.rival.again) { const { game } = c.match; pair(c.rival, c, game, game === 'dance' ? undefined : 0); } else tell(c.rival, { t: 'again' });
  },
  block(c, m) { const id = target(c, m); if (id && id !== c.id) { block(c, id); leave(c); rooms.quit(c); if (c.square) enterTown(c, c.square); else if (c.land && c.land.owner !== c.id) isles.exit(c, 'gone'); tell(c, { t: 'notice', code: 'blocked' }); } },
  report(c, m) {
    const id = target(c, m); if (!id || id === c.id || !has(REPORTS, m.reason)) return;
    const r = { by: c.id, net: c.net, reason: m.reason, at: Date.now() }; store.change((d) => { const l = (d.reports[id] ||= []); if (!l.some((o) => o.by === r.by && r.at - o.at < DAY)) l.push(r); if (l.length > 100) l.shift(); });
    block(c, id); leave(c); rooms.quit(c); if (c.square) enterTown(c, c.square); else if (c.land && c.land.owner !== c.id) isles.exit(c, 'gone'); tell(c, { t: 'notice', code: 'reported' });
  },
};

// ---------- http ----------
// The page and its files may come from a machine near the visitor, and only the line, the ranking and the counting from here, under a name of their own: LINE_HOST="live.fluffdown.com fluffdown.azurewebsites.net", the same as for the build (vite.config.js, src/line.js). Any page may read /healthz and /ranks, because the page has another address then, and because nothing in them is about anybody.
let vite, closing = false; const send = files(process.env.DIST_DIR || path.join(root, 'dist'), HOST, far.list.map((r) => r.url), lineNames(process.env.LINE_HOST)), json = (res, code, o) => res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff' }).end(JSON.stringify(o));
const server = http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return res.writeHead(400).end(); }
  if (p === '/healthz') return json(res, closing ? 503 : 200, { ok: !closing, homes: homes.well, v: send.version }); // a disk in trouble is said, but a restart would not help it, and the matches go on without. v: which page belongs to this home
  if (stats.http(req, res, p)) return;
  if (p === '/ranks') return json(res, 200, { now: board.list('now').slice(0, 250), all: board.list('all').slice(0, 250), ends: board.ends() });
  if (vite) return /[\u017f\u212a]/.test(p) ? res.writeHead(404).end() : vite.middlewares(req, res); // a Mac's disk takes these two letters for s and k, the list of private folders does not
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405, { allow: 'GET, HEAD' }).end();
  if (HOST && req.headers.host && req.headers.host !== HOST) return res.writeHead(301, { location: `https://${HOST}${req.url.startsWith('/') && !req.url.startsWith('//') ? req.url : '/'}` }).end(); // one home address, so your outfit and blocks are always there
  send(req, res, p);
});
/** While developing, vite hands out any file of the project folder, so the private ones are taken out by name (its own list first, because ours replaces it), and nobody but this computer can reach it (see listen, at the end). */
const secret = () => { const at = (f) => f.split(path.sep).join('/').replace(/[\\()[\]{}!*?+@|]/g, '\\$&'), dirs = ['.recordings', '.trailer', 'data', 'sound-raw', '.azure-pack', '.git', '.claude'].map((d) => `${at(path.join(root, d))}/**`); return ['.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**', '.azure-last', ...dirs, `${at(path.resolve(DATA).replace(/\.json$/, ''))}*`, `${at(path.resolve(DATA).replace(/\.json$/, ''))}*/**`]; };
if (dev) { const { createServer } = await import('vite'); vite = await createServer({ root, server: { middlewareMode: true, hmr: { server }, fs: { deny: secret() } }, appType: 'spa' }); }

// ---------- who is calling ----------
const nets = new Nets({ proxy: PROXY, open: MAX_NET, fresh: NEW_NET, salt: () => store.d.salt, spare: (key) => spare((c) => c.net === key) || spare((c) => c.net === key, STILL) });
const STILL = +process.env.STILL_MS || 60000; // standing about in town without doing anything for so long
/** Full? Then the oldest line that does nothing makes room. Never somebody who is playing, waiting, walking about or in a room, and never somebody who has only just arrived.
    still: an address that is full has no such line either. Then it is the oldest one that is only in town and has not done anything for this long. */
function spare(who, still) { let old = null; const t = Date.now() - 5000; for (const c of clients) if (c.at < t && !c.match && !c.room && ((!c.square && !c.land) || (still && Date.now() - c.movedAt >= still)) && !c.shed && !line.waits(c) && who(c) && (!old || c.at < old.at)) old = c; if (!old) return false; old.shed = true; old.ws.terminate(); return true; }
const wss = new WebSocketServer({ noServer: true, maxPayload: PAYLOAD });
server.on('upgrade', (req, sock, head) => {
  let p = ''; try { p = new URL(req.url, 'http://x').pathname; } catch {} if (p === '/relay') return closing ? refuse(sock, '503 Busy') : far.upgrade(req, sock, head); if (p !== '/play') { if (!dev || !p) refuse(sock, '404 Not Found'); return; }
  const o = req.headers.origin; let same = !o || ours(o, HOST); try { same ||= new URL(o).host === req.headers.host; } catch {}
  if (!same) return refuse(sock, '403 Forbidden');
  const n = closing || (clients.size >= MAX_ALL && !spare(() => true)) ? null : nets.let(req); if (!n) return refuse(sock, '503 Busy');
  wss.handleUpgrade(req, sock, head, (ws) => {
    const c = { ws, net: n.key, n, hush: hush(req), meter: new Meter(ws), lag: new Lag(ws), seenAt: Date.now(), at: Date.now(), alive: true }; clients.add(c); n.open++; const idle = setTimeout(() => { if (!c.id) ws.terminate(); }, 10000);
    ws.on('pong', (data) => { c.alive = true; c.unheard = 0; c.seenAt = Date.now(); c.lag.heard(data) || far.pong(c, data); }); ws.on('error', () => {});
    ws.on('message', (raw) => {
      c.seenAt = Date.now(); if (!c.meter.ok()) return;
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (!m || typeof m.t !== 'string' || !Object.hasOwn(on, m.t) || (!c.id && m.t !== 'hello' && m.t !== 'ping')) return;
      if (!['ping', 'near'].includes(m.t)) c.movedAt = Date.now(); try { on[m.t](c, m); } catch (e) { moan(`message failed ${m.t}`, e.message); }
    });
    ws.on('close', (code) => { clearTimeout(idle); clients.delete(c); if (people.get(c.id) === c) people.delete(c.id); n.open--; try { if (far.plays(c.match, c.seat)) { c.away = true; away.add(c); } else if (plays(c)) lost(c, code); else bye(c); } catch (e) { console.error('goodbye failed', e.message); } });
  });
});
setInterval(() => {
  for (const c of clients) { if (!c.alive) { c.ws.terminate(); continue; } c.alive = false; c.ws.ping(); c.joins = 0; }
  isles.sweep();
  for (const [id, s] of naps) if (Date.now() - s.left >= NAP) naps.delete(id);
  rooms.sweep(); asks.sweep(); friends.rings.sweep(); blocks.sweep((id) => people.has(id));
}, 20000).unref();
setInterval(() => { for (const c of clients) if (c.book) friends.push(c); }, 1500).unref(); // an open friends list stays up to date
setInterval(() => { for (const c of clients) if (c.room || c.match) { if ((c.unheard = (c.unheard || 0) + 1) > 2) c.ws.terminate(); else c.lag.ask(); } }, 4000).unref(); // friends and rivals should know within seconds if the other one has gone
setInterval(() => { if (clients.size) console.log(JSON.stringify({ people: clients.size, squares: squares.length, playing: [...clients].filter((c) => c.match).length, mb: Math.round(process.memoryUsage().rss / 1048576) })); }, 300000).unref();
/** A restart must not lose the ranking or an island, and everyone's page is told so it can reconnect. The islands are written first, while everybody is still here: whoever reconnects finds them on the disk. Then the last changes. A slow disk gets up to 25 seconds for that; tools/azure.mjs asks the machine to wait 30. */
async function goodbye(code) { if (closing) return; closing = true; setTimeout(() => process.exit(code), 25000).unref(); server.close(); await Promise.race([homes.flush(16), new Promise((r) => setTimeout(r, 8000))]).catch(() => {}); for (const c of clients) c.ws.close(1012); await Promise.all([store.close(), stats.close(), homes.close()]); process.exit(code); }
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => goodbye(0));
for (const bad of ['uncaughtException', 'unhandledRejection']) process.on(bad, (e) => { console.error(bad, e); goodbye(1); });
server.listen({ port: PORT, ...(dev ? { host: '127.0.0.1' } : {}) }, () => console.log(`Fluffdown is on http://localhost:${PORT}`));
