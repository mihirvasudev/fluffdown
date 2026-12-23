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
import { Robot } from '../shared/robot.js';
import { Square, ROOM } from '../shared/square.js';
import { Board } from './board.js';
import { Store } from './store.js';
import { files } from './files.js';
import { Rooms } from './rooms.js';
import { Friends } from './friends.js';
import { Far } from './far.js';
import { Stats, hush } from './stats.js';
import { post, Meter, Nets, refuse, relayList, PAYLOAD } from './wire.js';
import { randomProfile, cleanProfile, EMOTES, REPORTS } from '../shared/catalog.js';

if (process.env.ROLE === 'relay') { await import('./relay.js'); await new Promise(() => {}); } // the same package can run as a match server: then nothing below this line ever happens

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +process.env.PORT || 5190, dev = process.argv.includes('--dev');
const DATA = process.env.DATA_FILE || path.join(root, 'data', 'moderation.json');

const HOST = process.env.PUBLIC_HOST || '', PROXY = !!(process.env.WEBSITE_SITE_NAME || process.env.TRUST_PROXY); // the public address; and whether a trusted front door tells us who is calling
const MAX_ALL = +process.env.MAX_PEOPLE || 3000, MAX_NET = +process.env.MAX_PER_NET || 80, NEW_NET = +process.env.MAX_NEW_PER_NET || 240; // open at once; open at once from one connection; new per minute from one connection

// ---------- moderation memory: hashed anonymous ids only ----------
const store = new Store(DATA), board = new Board(store.d.board); store.onload = (d) => { board.d = d.board; friends.index(); }; board.change = (fn) => store.change((d) => fn(d.board));
const blocked = (a, b) => store.d.blocks[a.id]?.includes(b.id) || store.d.blocks[b.id]?.includes(a.id);
const block = (a, id) => { friends.part(a.id, id); store.change((d) => { const l = (d.blocks[a.id] ||= []); if (!l.includes(id)) l.push(id); if (l.length > 500) l.shift(); }); };
const DAY = 864e5;
const stats = new Stats({ file: DATA.replace(/(\.json)?$/, '-stats.json'), dist: process.env.DIST_DIR || path.join(root, 'dist'), key: process.env.STATS_KEY, proxy: PROXY, clients: () => clients }); // daily totals for the owner, never who
const reporters = (id) => new Set((store.d.reports[id] || []).filter((r) => Date.now() - r.at < 7 * DAY).map((r) => r.net || r.by)).size; // several reports from one connection count once, so nobody can gang up alone
const timedOut = (id) => reporters(id) >= 5; // five different people in a week = friends-only for now

// ---------- lobby ----------
const queues = Object.fromEntries(Object.keys(GAMES).map((g) => [g, []])), clients = new Set();
const tell = (c, m) => post(c?.ws, m);
const okSong = (i) => (Number.isInteger(i) && SONGS[i] ? i : 0), has = (list, i) => Number.isInteger(i) && i >= 0 && i < list.length;
const unqueue = (c) => { for (const g in queues) queues[g] = queues[g].filter((x) => x !== c); };

/** After a finished match: points for the flag each person played under, if they really played. A game may decide for itself who won (a team wins together), otherwise the scores do. */
function award(m, ps, bot) {
  const s = m.p.map((p) => p.score);
  ps.forEach((p, i) => { if (!p || !(m.p[i].best >= (m.game === 'dance' ? 3 : 1))) return; const res = m.outcome?.(i) ?? (s[i] === s[1 - i] ? 'tie' : s[i] > s[1 - i] ? 'win' : 'lose'); const pts = timedOut(p.id) ? 0 : board.add(p.id, p.flag, res, bot, Date.now(), p.net); tell(p, { t: 'ranks', pts, bot, country: p.flag, place: board.place(p.flag) }); });
}
/** Starts a match for one or two people: on a match server if one is clearly closer to everybody, else right here. d: { game, song, wait, ps, bot (what the robot looks like), room }.
    how, when a match comes back from a match server: { quiet, ready } it had not begun, so only the referee changes; { moved } it had, so it starts afresh. */
function play(d, how = {}) {
  const { game, song, ps, bot } = d, at = how.quiet || how.moved ? null : far.pick(ps); let r;
  const m = at ? far.play(at, d) : referee({ game, song, wait: d.wait, send: (i, x) => { if (x.t === 'end') m.win = x.winner; if (ps[i]) tell(ps[i], x); else r?.hear(x); }, onEnd: () => finish(d, m) });
  ps.forEach((p, i) => { p.match = m; p.seat = i; p.rival = ps[1 - i] || null; p.lastRival = ps[1 - i]?.id || null; p.again = false; p.after = null; p.flag = p.profile.country; });
  if (bot && !at) r = ps[0].robot = new Robot(m); if (!how.quiet && !how.moved) stats.start(ps, game, !!bot, song);
  if (how.quiet) { for (const p of ps) tell(p, { t: 'home' }); how.ready.forEach((x, i) => x && ps[i] && m.setReady(i)); return; }
  ps.forEach((p, i) => tell(p, { t: 'match', game, song, you: i, rival: bot ? { ...bot, bot: true } : ps[1 - i].profile, ...(bot ? {} : { friend: friends.are(p.id, ps[1 - i].id) }), ...(at ? { at: far.ticket(m, i) } : {}), ...(how.moved ? { moved: true } : {}) }));
}
/** The end of a match, wherever it was played. */
function finish(d, m) {
  const { ps, room, bot } = d; ps.forEach((p, i) => { p.lastRival = ps[1 - i]?.id || null; if (room) p.match = p.rival = null; }); stats.end(ps, m); award(m, ps, !!bot); // friends simply go back to their room
  if (room) { if (d.game === 'dance') room.song = fresh(ps[0], ps[1]); rooms.won(room, ps[m.win] || null); } // a new song is already waiting for the rematch; nobody beats anybody in a team game
  for (const p of ps) { const f = p.after; p.after = null; f?.(); }
}
const far = new Far({ list: relayList(process.env.RELAYS), secret: process.env.RELAY_SECRET, done: finish, home: (d, m) => play(d, m.began ? { moved: true } : { quiet: true, ready: m.ready }), quit: (c, m) => { if (c?.match === m) leave(c); } });
/** On a match server the last word may take a moment to get here. Whatever someone taps on the results screen meanwhile waits for it. */
const later = (c, fn) => { if (!c.match?.far || c.match.over || !c.match.began) return false; c.after = fn; return true; };
function robotMatch(c, game, song, rival = randomProfile()) { leave(c); exitTown(c); rooms.quit(c); play({ game, song, ps: [c], bot: rival }); }
/** A song neither of them has had lately. */
const fresh = (a, b) => shuffled([...new Set([...(a.heard || []), ...(b.heard || [])])]), hear = (c, song) => { c.heard = [...(c.heard || []).filter((x) => x !== song), song].slice(-(SONGS.length >> 1)); };
function pair(a, b, game, song, wait, room) {
  if (!room) { rooms.quit(a); rooms.quit(b); } unqueue(a); unqueue(b); exitTown(a); exitTown(b);
  const d = { game, song: song ?? fresh(a, b), wait, ps: [a, b], room }; if (game === 'dance') for (const p of d.ps) hear(p, d.song); play(d);
}
function enqueue(c, game) {
  leave(c); rooms.quit(c);
  if (timedOut(c.id)) return tell(c, { t: 'notice', code: 'timeout' });
  const other = queues[game].find((o) => o !== c && o.id !== c.id && !blocked(o, c));
  if (other) return pair(other, c, game);
  queues[game].push(c); tell(c, { t: 'queued' });
}
function leave(c) {
  unqueue(c); c.after = null;
  c.robot?.stop(); c.robot = null;
  if (c.match) {
    stats.quit(c); const r = c.rival; c.match.stop(); c.match = null; c.rival = null;
    if (r) { r.match = null; r.rival = null; tell(r, { t: 'left' }); }
    if (c.room) rooms.show(c.room);
  }
}
// ---------- town squares ----------
let squares = [];
function exitTown(c) { if (!c.square) return; c.spot = [c.me.x, c.me.z]; c.square.leave(c.me); c.square = c.me = c.ask = null; squares = squares.filter((s) => s.people.length); }
/** A square holds sixteen people and six robots, then the next one opens. You land with your friends if they are out, else wherever it is busiest. */
function enterTown(c, away) {
  exitTown(c); const solo = timedOut(c.id), ok = (s) => !solo && !s.solo && s !== away && s.people.length < ROOM - 6 && !s.people.some((p) => p.c.id === c.id || blocked(p.c, c));
  const pals = (s) => s.people.filter((p) => p.c && friends.are(c.id, p.c.id)).length; let s = squares.filter(ok).sort((a, b) => pals(b) - pals(a) || b.people.length - a.people.length)[0]; if (!s) { s = new Square({ solo }); squares.push(s); } // reported players get a town of robots
  c.square = s; c.me = s.join(c.profile, (m) => tell(c, m), c.spot); c.me.c = c;
}
const neighbour = (c, id) => (c.square && Number.isInteger(id) ? c.square.who.get(id) : null);
/** Who a block or report is about: a person in the same square, the match rival, or the friend in the room. */
const target = (c, m) => (m.id === undefined ? c.rival?.id || rooms.other(c)?.id || c.lastRival : neighbour(c, m.id)?.c?.id);
const rooms = new Rooms({ tell, blocked, begin: (a, b, r) => pair(a, b, r.game, r.song, 25000, r), free: (c) => { leave(c); exitTown(c); }, friend: (a, b) => friends.are(a, b) });
const people = new Map(); // who is connected right now
const friends = new Friends({ store, tell, blocked, find: (id) => people.get(id), invite: (c, game) => { if (!c.room) { leave(c); rooms.create(c, isGame(game) ? game : 'dance', 0); if (c.room) stats.add('room', c); } else if (isGame(game) && game !== c.room.game) rooms.set(c, game); return c.room?.code; } });
friends.made = (c) => stats.add('friend', c);
const slow = (c) => { if ((c.joins = (c.joins || 0) + 1) <= 20 && ++c.n.joins <= 60) return false; tell(c, { t: 'notice', code: 'slow' }); return true; }; // no guessing codes

const on = {
  hello(c, m) {
    if (typeof m.token !== 'string' || !/^[\w-]{16,64}$/.test(m.token)) return;
    const id = createHash('sha256').update(m.token).digest('hex').slice(0, 24); if (c.id && c.id !== id) return; // nobody changes who they are half way, for instance to dodge a report
    c.id = id;
    c.profile = cleanProfile(m.profile); people.set(c.id, c); stats.hello(c, m.s); rooms.profile(c); friends.seen(c);
    tell(c, { t: 'hello', v: send.version, ...(far.list.length ? { relays: far.list } : {}) }); far.time(c); if (store.d.people?.[c.id]?.q.length) friends.push(c, true);
  },
  ping(c, m) { tell(c, { t: 'pong', c: m.c, s: Date.now() }); },
  near(c, m) { far.near(c, m.ms); },
  queue(c, m) { if (isGame(m.game)) enqueue(c, m.game); },
  create(c, m) { if (isGame(m.game) && !slow(c)) { rooms.create(c, m.game, okSong(m.song)); if (c.room) stats.add('room', c); } },
  join(c, m) { if (!slow(c)) rooms.join(c, m.code, m.make === true, isGame(m.game) ? m.game : 'dance', okSong(m.song)); },
  set(c, m) { rooms.set(c, isGame(m.game) ? m.game : undefined, Number.isInteger(m.song) ? okSong(m.song) : undefined); },
  rdy(c, m) { if (!later(c, () => on.rdy(c, m))) rooms.ready(c, m.s); },
  quit(c) { leave(c); rooms.quit(c); },
  // friends: ask by code, by tapping someone in town, or whoever you just played with
  friends(c, m) { c.book = m.open !== false; if (c.book) friends.push(c, true); },
  befriend(c, m) { if (timedOut(c.id)) return tell(c, { t: 'friended', state: 'full' }); if (slow(c)) return; if (m.code !== undefined) friends.byCode(c, m.code); else friends.ask(c, target(c, m)); },
  accept(c, m) { friends.accept(c, m.code, m.yes === true); },
  unfriend(c, m) { friends.remove(c, m.code); },
  call(c, m) { friends.call(c, m.code, m.game); },
  nope(c, m) { friends.nope(c, m.code); },
  robot(c, m) { if (isGame(m.game)) robotMatch(c, m.game, okSong(m.song)); },
  leave,
  town(c) { leave(c); rooms.quit(c); enterTown(c); },
  untown: exitTown,
  walk(c, m) { if (c.square) c.square.walk(c.me, m.x, m.z); },
  say(c, m) { if (c.square) c.square.say(c.me, m.i); },
  act(c, m) { if (c.square) c.square.act(c.me, m.i); },
  lolly(c) { if (c.square) c.square.lolly(c.me); },
  /** Challenge someone in the square. One at a time, and a "not now" counts for a minute. */
  ask(c, m) {
    const p = neighbour(c, m.id), now = Date.now(); if (!p || p === c.me || !isGame(m.game) || now - (c.askedAt || 0) < 1500) return; c.askedAt = now;
    if (p.bot) { const sq = c.square, me = c.me; p.busy = true; sq.say(p, 4); setTimeout(() => { p.busy = false; if (c.square === sq && c.me === me) robotMatch(c, m.game, okSong(m.song), p.profile); }, 1100); return; }
    if ((c.noes ||= new Map()).get(p.c.id) > now - 60000) return tell(c, { t: 'no', id: p.id, code: 'later' });
    c.ask = { id: p.id, game: m.game, song: okSong(m.song), at: now }; tell(p.c, { t: 'ask', id: c.me.id, game: m.game }); tell(c, { t: 'asked', id: p.id });
  },
  answer(c, m) {
    const p = neighbour(c, m.id), o = p?.c, a = o?.ask; if (!a || a.id !== c.me.id || Date.now() - a.at > 20000) return; o.ask = null;
    if (!m.yes) { (o.noes ||= new Map()).set(c.id, Date.now()); return tell(o, { t: 'no', id: c.me.id }); }
    leave(c); leave(o); pair(o, c, a.game, a.song, 60000);
  },
  ready(c) { c.match?.setReady(c.seat); },
  pose(c, m) {
    // Only the number of a move from our own library gets through. Raw body data is dropped, whoever sends it.
    const now = Date.now(); if (c.match?.game !== 'dance' || !c.rival || !validMove(m.m) || now - (c.lastPose || 0) < 90) return;
    c.lastPose = now; tell(c.rival, { t: 'pose', m: m.m });
  },
  ev(c, m) { c.match?.event(c.seat, m.e); },
  emote(c, m) {
    const now = Date.now(); const to = c.rival || rooms.other(c)?.c; if (!to || !has(EMOTES, m.i) || now - (c.lastEmote || 0) < 2000) return;
    c.lastEmote = now; tell(to, { t: 'emote', i: m.i });
  },
  again(c) {
    if (later(c, () => on.again(c))) return; if (!c.match?.over || !c.rival || c.room) return; c.again = true;
    if (c.rival.again) { const { game } = c.match; pair(c.rival, c, game, game === 'dance' ? undefined : 0); } else tell(c.rival, { t: 'again' });
  },
  block(c, m) { const id = target(c, m); if (id) { block(c, id); leave(c); rooms.quit(c); if (c.square) enterTown(c, c.square); tell(c, { t: 'notice', code: 'blocked' }); } },
  report(c, m) {
    const id = target(c, m); if (!id || !has(REPORTS, m.reason)) return;
    const r = { by: c.id, net: c.net, reason: m.reason, at: Date.now() }; store.change((d) => { const l = (d.reports[id] ||= []); if (!l.some((o) => o.by === r.by && r.at - o.at < DAY)) l.push(r); if (l.length > 100) l.shift(); });
    block(c, id); leave(c); rooms.quit(c); if (c.square) enterTown(c, c.square); tell(c, { t: 'notice', code: 'reported' });
  },
};

// ---------- http ----------
let vite, closing = false; const send = files(process.env.DIST_DIR || path.join(root, 'dist'), HOST, far.list.map((r) => r.url)), json = (res, code, o) => res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }).end(JSON.stringify(o));
const server = http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return res.writeHead(400).end(); }
  if (p === '/healthz') return json(res, closing ? 503 : 200, { ok: !closing });
  if (stats.http(req, res, p)) return;
  if (p === '/ranks') return json(res, 200, { now: board.list('now').slice(0, 250), all: board.list('all').slice(0, 250), ends: board.ends() });
  if (vite) return vite.middlewares(req, res);
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405, { allow: 'GET, HEAD' }).end();
  if (HOST && req.headers.host && req.headers.host !== HOST) return res.writeHead(301, { location: `https://${HOST}${req.url.startsWith('/') && !req.url.startsWith('//') ? req.url : '/'}` }).end(); // one home address, so your outfit and blocks are always there
  send(req, res, p);
});
if (dev) { const { createServer } = await import('vite'); vite = await createServer({ root, server: { middlewareMode: true, hmr: { server } }, appType: 'spa' }); }

// ---------- who is calling ----------
const nets = new Nets({ proxy: PROXY, open: MAX_NET, fresh: NEW_NET, salt: () => store.d.salt });
const wss = new WebSocketServer({ noServer: true, maxPayload: PAYLOAD });
server.on('upgrade', (req, sock, head) => {
  let p = ''; try { p = new URL(req.url, 'http://x').pathname; } catch {} if (p === '/relay') return closing ? refuse(sock, '503 Busy') : far.upgrade(req, sock, head); if (p !== '/play') { if (!dev || !p) refuse(sock, '404 Not Found'); return; }
  const o = req.headers.origin; let same = !o; try { same ||= new URL(o).host === req.headers.host; } catch {}
  if (!same) return refuse(sock, '403 Forbidden');
  const n = closing || clients.size >= MAX_ALL ? null : nets.let(req); if (!n) return refuse(sock, '503 Busy');
  wss.handleUpgrade(req, sock, head, (ws) => {
    const c = { ws, net: n.key, n, hush: hush(req), meter: new Meter(ws), seenAt: Date.now(), alive: true }; clients.add(c); n.open++; const idle = setTimeout(() => { if (!c.id) ws.terminate(); }, 10000);
    ws.on('pong', (data) => { c.alive = true; c.unheard = 0; c.seenAt = Date.now(); far.pong(c, data); }); ws.on('error', () => {});
    ws.on('message', (raw) => {
      c.seenAt = Date.now(); if (!c.meter.ok()) return;
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (!m || typeof m.t !== 'string' || !Object.hasOwn(on, m.t) || (!c.id && m.t !== 'hello' && m.t !== 'ping')) return;
      try { on[m.t](c, m); } catch (e) { console.error('message failed', m.t, e.message); }
    });
    ws.on('close', () => { clearTimeout(idle); clients.delete(c); if (people.get(c.id) === c) people.delete(c.id); n.open--; try { leave(c); rooms.drop(c); exitTown(c); } catch (e) { console.error('goodbye failed', e.message); } });
  });
});
setInterval(() => {
  for (const c of clients) { if (!c.alive) { c.ws.terminate(); continue; } c.alive = false; c.ws.ping(); c.joins = 0; }
  rooms.sweep();
}, 20000).unref();
setInterval(() => { for (const c of clients) if (c.book) friends.push(c); }, 1500).unref(); // an open friends list stays up to date
setInterval(() => { for (const c of clients) if (c.room) { if ((c.unheard = (c.unheard || 0) + 1) > 2) c.ws.terminate(); else c.ws.ping(); } }, 4000).unref(); // friends should know within seconds if the other one has gone
setInterval(() => { if (clients.size) console.log(JSON.stringify({ people: clients.size, squares: squares.length, playing: [...clients].filter((c) => c.match).length, mb: Math.round(process.memoryUsage().rss / 1048576) })); }, 300000).unref();
/** A restart must not lose the ranking, and everyone's page is told straight away so it can reconnect. */
async function goodbye(code) { if (closing) return; closing = true; setTimeout(() => process.exit(code), 4000).unref(); server.close(); for (const c of clients) c.ws.close(1012); await Promise.all([store.close(), stats.close()]); process.exit(code); }
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => goodbye(0));
for (const bad of ['uncaughtException', 'unhandledRejection']) process.on(bad, (e) => { console.error(bad, e); goodbye(1); });
server.listen(PORT, () => console.log(`Fluffdown is on http://localhost:${PORT}`));
