// One Node process: serves the game, pairs players, referees matches.
// Players are only ever told each other's catalogue name, country and look. No IPs, no ids, no video.
import http from 'node:http';
import path from 'node:path';
import { createHash, createHmac, randomInt } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Match } from '../shared/match.js';
import { SONGS } from '../shared/songs.js';
import { validMove } from '../shared/pose.js';
import { Robot } from '../shared/robot.js';
import { Square, ROOM } from '../shared/square.js';
import { Board } from './board.js';
import { Store } from './store.js';
import { files } from './files.js';
import { randomProfile, cleanProfile, EMOTES, REPORTS, NOUN } from '../shared/catalog.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +process.env.PORT || 5190, dev = process.argv.includes('--dev');
const DATA = process.env.DATA_FILE || path.join(root, 'data', 'moderation.json');

const HOST = process.env.PUBLIC_HOST || '', PROXY = !!(process.env.WEBSITE_SITE_NAME || process.env.TRUST_PROXY); // the public address; and whether a trusted front door tells us who is calling
const MAX_ALL = +process.env.MAX_PEOPLE || 3000, MAX_NET = +process.env.MAX_PER_NET || 80, NEW_NET = +process.env.MAX_NEW_PER_NET || 240; // open at once; open at once from one connection; new per minute from one connection

// ---------- moderation memory: hashed anonymous ids only ----------
const store = new Store(DATA), board = new Board(store.d.board); store.onload = (d) => { board.d = d.board; }; board.change = (fn) => store.change((d) => fn(d.board));
const blocked = (a, b) => store.d.blocks[a.id]?.includes(b.id) || store.d.blocks[b.id]?.includes(a.id);
const block = (a, id) => store.change((d) => { const l = (d.blocks[a.id] ||= []); if (!l.includes(id)) l.push(id); if (l.length > 500) l.shift(); });
const DAY = 864e5;
const reporters = (id) => new Set((store.d.reports[id] || []).filter((r) => Date.now() - r.at < 7 * DAY).map((r) => r.net || r.by)).size; // several reports from one connection count once, so nobody can gang up alone
const timedOut = (id) => reporters(id) >= 5; // five different people in a week = friends-only for now

// ---------- lobby ----------
const queues = { dance: [], tennis: [] }, rooms = new Map(), clients = new Set();
const tell = (c, m) => { if (c?.ws.readyState !== 1) return; if (c.ws.bufferedAmount > 5e5) return c.ws.terminate(); c.ws.send(JSON.stringify(m)); }; // never pile up news for someone who has stopped listening
const isGame = (g) => typeof g === 'string' && Object.hasOwn(queues, g), okSong = (i) => (Number.isInteger(i) && SONGS[i] ? i : 0), has = (list, i) => Number.isInteger(i) && i >= 0 && i < list.length;
const unqueue = (c) => { for (const g in queues) queues[g] = queues[g].filter((x) => x !== c); };

/** After a finished match: points for the flag each person played under, if they really played. */
function award(m, ps, bot) {
  const s = m.p.map((p) => p.score);
  ps.forEach((p, i) => { if (!p || m.p[i].best < (m.game === 'dance' ? 3 : 1)) return; const pts = timedOut(p.id) ? 0 : board.add(p.id, p.flag, s[i] === s[1 - i] ? 'tie' : s[i] > s[1 - i] ? 'win' : 'lose', bot, Date.now(), p.net); tell(p, { t: 'ranks', pts, bot, country: p.flag, place: board.place(p.flag) }); });
}
function robotMatch(c, game, song, rival = randomProfile()) {
  leave(c); exitTown(c); let r; const m = new Match({ game, song, send: (i, msg) => (i ? r?.hear(msg) : tell(c, msg)), onEnd: () => award(m, [c], true) });
  c.match = m; c.seat = 0; c.rival = null; c.lastRival = null; c.flag = c.profile.country; r = c.robot = new Robot(m); tell(c, { t: 'match', game, song, you: 0, rival: { ...rival, bot: true } });
}
function pair(a, b, game, song, wait) {
  unqueue(a); unqueue(b); exitTown(a); exitTown(b);
  const ps = [a, b];
  const m = new Match({ game, wait, song: song ?? randomInt(SONGS.length), send: (i, msg) => tell(ps[i], msg), onEnd: () => ps.forEach((p) => { p.lastRival = ps[1 - p.seat]?.id; }) || award(m, ps, false) });
  ps.forEach((p, i) => { p.match = m; p.seat = i; p.rival = ps[1 - i]; p.lastRival = ps[1 - i].id; p.again = false; p.flag = p.profile.country; });
  ps.forEach((p, i) => tell(p, { t: 'match', game, song: m.song, you: i, rival: ps[1 - i].profile }));
}
function enqueue(c, game) {
  leave(c);
  if (timedOut(c.id)) return tell(c, { t: 'notice', code: 'timeout' });
  const other = queues[game].find((o) => o !== c && o.id !== c.id && !blocked(o, c));
  if (other) return pair(other, c, game);
  queues[game].push(c); tell(c, { t: 'queued' });
}
function leave(c) {
  unqueue(c);
  if (c.room) { const r = rooms.get(c.room); if (r?.host === c && !r.guest) rooms.delete(c.room); c.room = null; }
  c.robot?.stop(); c.robot = null;
  if (c.match) {
    const r = c.rival; c.match.stop(); c.match = null; c.rival = null;
    if (r) { r.match = null; r.rival = null; tell(r, { t: 'left' }); }
  }
}
// ---------- town squares ----------
let squares = [];
function exitTown(c) { if (!c.square) return; c.spot = [c.me.x, c.me.z]; c.square.leave(c.me); c.square = c.me = c.ask = null; squares = squares.filter((s) => s.people.length); }
function enterTown(c, away) {
  exitTown(c); const solo = timedOut(c.id), ok = (s) => !solo && !s.solo && s !== away && s.people.length < ROOM - 6 && !s.people.some((p) => p.c.id === c.id || blocked(p.c, c));
  let s = squares.filter(ok).sort((a, b) => b.people.length - a.people.length)[0]; if (!s) { s = new Square({ solo }); squares.push(s); } // reported players get a town of robots
  c.square = s; c.me = s.join(c.profile, (m) => tell(c, m), c.spot); c.me.c = c;
}
const neighbour = (c, id) => (c.square && Number.isInteger(id) ? c.square.who.get(id) : null);
/** Who a block or report is about: a person in the same square, or the match rival. */
const target = (c, m) => (m.id === undefined ? c.rival?.id || c.lastRival : neighbour(c, m.id)?.c?.id);
const newCode = () => { let k; do k = `${NOUN[randomInt(NOUN.length)]}-${NOUN[randomInt(NOUN.length)]}-${randomInt(10, 100)}`.toUpperCase(); while (rooms.has(k)); return k; };

const on = {
  hello(c, m) {
    if (typeof m.token !== 'string' || !/^[\w-]{16,64}$/.test(m.token)) return;
    const id = createHash('sha256').update(m.token).digest('hex').slice(0, 24); if (c.id && c.id !== id) return; // nobody changes who they are half way, for instance to dodge a report
    c.id = id;
    c.profile = cleanProfile(m.profile);
    tell(c, { t: 'hello', v: send.version });
  },
  ping(c, m) { tell(c, { t: 'pong', c: m.c, s: Date.now() }); },
  queue(c, m) { if (isGame(m.game)) enqueue(c, m.game); },
  create(c, m) {
    if (!isGame(m.game)) return; leave(c);
    const code = newCode(); rooms.set(code, { host: c, game: m.game, song: okSong(m.song), at: Date.now() });
    c.room = code; tell(c, { t: 'room', code });
  },
  join(c, m) {
    if ((c.joins = (c.joins || 0) + 1) > 20 || ++c.n.joins > 60) return tell(c, { t: 'notice', code: 'slow' }); // no guessing codes
    const r = rooms.get(String(m.code || '').toUpperCase().trim());
    if (!r || r.host === c || r.host.id === c.id || blocked(r.host, c)) return tell(c, { t: 'notice', code: 'noroom' });
    leave(c); rooms.delete(r.host.room); r.host.room = null; pair(r.host, c, r.game, r.song, 120000); // friends may still be propping up a phone
  },
  robot(c, m) { if (isGame(m.game)) robotMatch(c, m.game, okSong(m.song)); },
  leave,
  town(c) { leave(c); enterTown(c); },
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
    const now = Date.now(); if (!c.rival || !has(EMOTES, m.i) || now - (c.lastEmote || 0) < 2000) return;
    c.lastEmote = now; tell(c.rival, { t: 'emote', i: m.i });
  },
  again(c) {
    if (!c.match?.over || !c.rival) return; c.again = true;
    if (c.rival.again) { const { game, song } = c.match; pair(c.rival, c, game, game === 'dance' ? (song + 1) % SONGS.length : 0); } else tell(c.rival, { t: 'again' });
  },
  block(c, m) { const id = target(c, m); if (id) { block(c, id); leave(c); if (c.square) enterTown(c, c.square); tell(c, { t: 'notice', code: 'blocked' }); } },
  report(c, m) {
    const id = target(c, m); if (!id || !has(REPORTS, m.reason)) return;
    const r = { by: c.id, net: c.net, reason: m.reason, at: Date.now() }; store.change((d) => { const l = (d.reports[id] ||= []); if (!l.some((o) => o.by === r.by && r.at - o.at < DAY)) l.push(r); if (l.length > 100) l.shift(); });
    block(c, id); leave(c); if (c.square) enterTown(c, c.square); tell(c, { t: 'notice', code: 'reported' });
  },
};

// ---------- http ----------
let vite, closing = false; const send = files(path.join(root, 'dist'), HOST), json = (res, code, o) => res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }).end(JSON.stringify(o));
const server = http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return res.writeHead(400).end(); }
  if (p === '/healthz') return json(res, closing ? 503 : 200, { ok: !closing });
  if (p === '/ranks') return json(res, 200, { now: board.list('now').slice(0, 250), all: board.list('all').slice(0, 250), ends: board.ends() });
  if (vite) return vite.middlewares(req, res);
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405, { allow: 'GET, HEAD' }).end();
  if (HOST && req.headers.host && req.headers.host !== HOST) return res.writeHead(301, { location: `https://${HOST}${req.url.startsWith('/') && !req.url.startsWith('//') ? req.url : '/'}` }).end(); // one home address, so your outfit and blocks are always there
  send(req, res, p);
});
if (dev) { const { createServer } = await import('vite'); vite = await createServer({ root, server: { middlewareMode: true, hmr: { server } }, appType: 'spa' }); }

// ---------- who is calling ----------
/** Connections are counted by a scrambled form of the address. The address itself is never kept. */
const nets = new Map();
function netOf(req) {
  let a = (PROXY && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress || ''; a = a.replace(/^\[(.*)\](:\d+)?$/, '$1').replace(/^::ffff:/, ''); if (/^[\d.]+:\d+$/.test(a)) a = a.split(':')[0]; if (a.includes(':')) a = a.split(':').slice(0, 4).join(':');
  return createHmac('sha256', store.d.salt).update(a).digest('hex').slice(0, 16);
}
const wss = new WebSocketServer({ noServer: true, maxPayload: 2048 }), refuse = (sock, code) => { sock.on('error', () => {}); sock.end(`HTTP/1.1 ${code}\r\nconnection: close\r\ncontent-length: 0\r\n\r\n`); };
server.on('upgrade', (req, sock, head) => {
  let p = ''; try { p = new URL(req.url, 'http://x').pathname; } catch {} if (p !== '/play') { if (!dev || !p) refuse(sock, '404 Not Found'); return; }
  const o = req.headers.origin; let same = !o; try { same ||= new URL(o).host === req.headers.host; } catch {}
  if (!same) return refuse(sock, '403 Forbidden');
  const key = netOf(req), n = nets.get(key) || { open: 0, fresh: 0, joins: 0 }; nets.set(key, n); if (closing || clients.size >= MAX_ALL || n.open >= MAX_NET || ++n.fresh > NEW_NET) return refuse(sock, '503 Busy');
  wss.handleUpgrade(req, sock, head, (ws) => {
    const c = { ws, net: key, n, tokens: 80, at: Date.now(), alive: true }; clients.add(c); n.open++; const idle = setTimeout(() => { if (!c.id) ws.terminate(); }, 10000);
    ws.on('pong', () => { c.alive = true; }); ws.on('error', () => {});
    ws.on('message', (raw) => {
      const now = Date.now(); c.tokens = Math.min(80, c.tokens + (now - c.at) * 0.04); c.at = now; // 40 msgs/s
      if (--c.tokens < 0) { if (c.tokens < -400) ws.terminate(); return; }
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (!m || typeof m.t !== 'string' || !Object.hasOwn(on, m.t) || (!c.id && m.t !== 'hello' && m.t !== 'ping')) return;
      try { on[m.t](c, m); } catch (e) { console.error('message failed', m.t, e.message); }
    });
    ws.on('close', () => { clearTimeout(idle); clients.delete(c); n.open--; try { leave(c); exitTown(c); } catch (e) { console.error('goodbye failed', e.message); } });
  });
});
setInterval(() => {
  for (const c of clients) { if (!c.alive) { c.ws.terminate(); continue; } c.alive = false; c.ws.ping(); c.joins = 0; }
  for (const [k, r] of rooms) if (Date.now() - r.at > 36e5) rooms.delete(k);
}, 20000).unref();
setInterval(() => { for (const [k, n] of nets) { n.fresh = n.joins = 0; if (!n.open) nets.delete(k); } }, 60000).unref();
setInterval(() => { if (clients.size) console.log(JSON.stringify({ people: clients.size, squares: squares.length, playing: [...clients].filter((c) => c.match).length, mb: Math.round(process.memoryUsage().rss / 1048576) })); }, 300000).unref();
/** A restart must not lose the ranking, and everyone's page is told straight away so it can reconnect. */
async function goodbye(code) { if (closing) return; closing = true; setTimeout(() => process.exit(code), 4000).unref(); server.close(); for (const c of clients) c.ws.close(1012); await store.close(); process.exit(code); }
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => goodbye(0));
for (const bad of ['uncaughtException', 'unhandledRejection']) process.on(bad, (e) => { console.error(bad, e); goodbye(1); });
server.listen(PORT, () => console.log(`Fluffdown is on http://localhost:${PORT}`));
