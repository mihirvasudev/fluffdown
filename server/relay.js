// A match server: a small referee close to the players. It knows a match number, two seats and a game, and nothing about who is sitting there. It stores nothing.
// Started with ROLE=relay (node server/index.js or node server/relay.js). Needs RELAY_ID (us), RELAY_SECRET (the same as at home) and HOME_URL, the address of the page (https://fluffdown.com). LINE_URL is where home itself can be reached, if that is somewhere else (https://live.fluffdown.com).
//
// How a page uses it. Home sends { t:'match', ..., at: { url: 'https://us.example', ticket } }. url is the plain address, the same as in hello's relays: [{ id, url }].
//   measure    GET url/healthz (any page may read it), or open wss url/match and send { t:'ping', c } before any ticket: { t:'pong', c, s } comes back.
//   connect    wss url/match?ticket=... or connect to url/match and send { t:'ticket', ticket } first. { t:'in' } means you have your seat.
//   then       ready, ev, pose, emote, leave and ping work exactly as at home. s in a pong is this server's clock, and every `at` in the match is on that clock.
//              leaving after the start gives the match to whoever stays, if they played and are not behind (settle in wire.js). { t:'leave', no: true } goes with a block or a report: nobody gets anything.
//   closed     4000 the match is over (normal: use home again). Anything else, or no { t:'in' } within about 4 seconds: use the home socket and send { t:'ready' } there, once.
//              Home then takes over and carries on with the same game. If this whole server is lost or replaced after the match began, a fresh { t:'match' } without `at` arrives (moved: true).
//   come back  { t:'in', key } carries a key. If the line breaks after { t:'start' }, open a new one within 10 seconds and send { t:'ticket', back: key, got } first. got: how many start, ev and end messages you have heard.
//              { t:'in', key } (a new key) and then everything you missed follow. The match has gone on meanwhile. The other one hears { t:'hang', on: true } and { t:'hang', on: false }.
//   line home  if only the line to home breaks, the match goes on here and counts. The page finds its way home and says { t:'hello', ..., back: true }; { t:'still' } means home still knows its match and its room.
//              Home may also say { t:'home' }: stop using the match server, the game stays the same, send { t:'ready' } at home if you were ready.
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket, { WebSocketServer } from 'ws';
import { GAMES, referee, isGame } from '../shared/games.js';
import { SONGS } from '../shared/songs.js';
import { validMove } from '../shared/pose.js';
import { Robot } from '../shared/robot.js';
import { EMOTES } from '../shared/catalog.js';
import { sign, open, Once, newId, goodSecret } from './ticket.js';
import { post, moan, acted, Lag, Meter, Nets, refuse, rules, nameOk, near, ours, PAYLOAD, KEEP, Tape, broke, settle } from './wire.js';

export const DONE = 4000, BAD = 4001, HOME = 4002; // why a page's line was closed
const LONGEST = 45 * 60000, ALONE = 12000; // no match goes on for ever; and when home cannot be reached this long, matches that have not begun are given up
const ORPHAN = 5000, TALK = 12, SURE = 6; // a caller without a ticket gets this long and this many pings; and this many answers make a delay we may tell home about

export function relay({ id, secret, home, line = home, port, proxy = false, max = 300, maxNet = 300, newNet = 240, log = console.log }) {
  const boot = newId(), same = rules(), used = new Once(), dead = new Once(), nets = new Nets({ proxy, open: maxNet, fresh: newNet }), courts = new Map(), lines = new Set(), H = new URL(home), local = (h) => h === '127.0.0.1' || near(h);
  let closing = false;

  // ---------- the matches ----------
  class Court {
    constructor(d) {
      Object.assign(this, { id: d.m, game: d.g, song: d.n, wait: d.w, bot: d.b === 1, pride: d.p, lead: d.l, seats: [null, null], ready: [false, false], done: [0, 0], keys: [null, null], out: [null, null], tapes: [new Tape(), new Tape()], ref: null, began: false, over: false, home: link.was }); courts.set(this.id, this);
      this.cap = setTimeout(() => (this.ref ? this.ref.end() : this.close(HOME)), LONGEST); this.cap.unref?.();
    }
    /** The seat is yours, and with this key you get it back if your line breaks. */
    give(c, s) { this.seats[s] = c; c.court = this; c.seat = s; c.lag.ask(3); post(c.ws, { t: 'in', key: (this.keys[s] = `${this.id}.${s}.${newId()}`) }); }
    sit(c, s) { this.give(c, s); tellHome({ t: 'in', m: this.id, s }); if (this.seats[0] && (this.bot || this.seats[1])) this.open(); }
    /** Everyone is here: now there is a referee. */
    open() {
      let r, winner = null; const m = this.ref = referee({ game: this.game, song: this.song, wait: this.wait, lead: this.lead, delay: (i) => this.seats[i]?.lag.ms ?? null, send: (i, x) => {
        if (x.t === 'start' && !this.began) { this.began = true; tellHome({ t: 'began', m: this.id }); } if (x.t === 'end') { winner = x.winner; if (this.left !== undefined) x = { ...x, gone: this.left }; } if (x.k === 'saved' && m.banked && !this.told) { this.told = true; tellHome({ t: 'won', m: this.id }); }
        if (i && this.bot) r?.hear(x); else this.tapes[i].say(this.seats[i]?.ws, x);
      }, onEnd: () => { const w = m.p.map((_, i) => m.outcome?.(i) ?? null); this.finish({ s: m.p.map((p) => p.score), b: m.p.map((p) => p.best), w, win: winner }); } });
      if (this.bot) r = this.robot = new Robot(m, this); this.ready.forEach((x, i) => x && m.setReady(i));
    }
    /** Home hears once that somebody is ready (1), and once that they are really playing (2): it decides whose fault it is when a match ends early. */
    did(s, n) { if (n > this.done[s]) { this.done[s] = n; tellHome({ t: 'did', m: this.id, s, n }); } }
    setReady(i) { this.did(i, 1); this.ready[i] = true; this.ref?.setReady(i); }
    /** The best delay we ever saw for each of them in this match. Few answers say little, so then we say nothing. */
    far() { tellHome({ t: 'ms', m: this.id, ms: this.seats.map((c) => (c?.pings >= SURE ? c.ms : null)) }); }
    finish(res) { this.over = true; this.far(); const x = { m: this.id, ...res, ...(this.left === undefined ? {} : { gone: this.left, quit: this.chose }) }; owed.set(this.id, x); sendResult(x); setTimeout(() => this.close(DONE), this.seats.every((o, i) => o || (this.bot && i)) ? 1500 : KEEP); } // somebody may still be on their way back, to hear how it ended
    /** Someone's line has closed. If it broke in the middle of the match their seat is kept for a while, and the match goes on. */
    gone(c, quit, code, free) {
      const s = c.seat; if (!this.over && !this.shut && !this.lost) this.far(); this.seats[s] = null; c.court = null; if (this.over || this.shut || this.lost) return; if (quit || !this.began || !broke(code)) return this.end(s, quit, free);
      post(this.seats[1 - s]?.ws, { t: 'hang', on: true }); tellHome({ t: 'out', m: this.id, s, on: true }); this.out[s] = setTimeout(() => this.end(s), KEEP);
    }
    /** They are back, with their key, on a new line. The old one may not even have noticed yet that it is dead. */
    again(c, s, got) {
      const old = this.seats[s]; if (old) { old.court = null; old.ws.terminate(); } clearTimeout(this.out[s]); if (this.out[s]) { post(this.seats[1 - s]?.ws, { t: 'hang', on: false }); tellHome({ t: 'out', m: this.id, s, on: false }); } this.out[s] = null; this.give(c, s); this.tapes[s].again(c.ws, got);
    }
    /** Seat s is empty for good before the end. If the other one is not behind, that is a result. Otherwise the game stops, and home says what happens next: before the start it knows whether they are still around.
        quit: they chose to. That is free if the other one's line is broken. free: they blocked or reported the other one, who gets nothing for it. */
    end(s, quit, free) {
      if (this.over || this.shut || this.lost || (this.sub && s === this.left)) return; if (this.began && !this.bot && !this.sub && !free && this.ref.takes?.(s)) { this.left = s; this.chose = !!quit; this.sub = true; return tellHome({ t: 'sub', m: this.id, s, cut: !quit }); } /* a robot takes the seat, and the night goes on */ if (this.began && !free && this.ref.banked) return this.ref.end(); // it was settled already
      if (this.began && !this.bot && !this.sub && !free && !(quit && this.out[1 - s])) { this.left = s; this.chose = !!quit; if (settle(this.ref, s, GAMES[this.game].team)) return; } this.lost = true; const cut = !quit; quit ||= this.began; this.ref?.stop(); this.robot?.stop(); const last = link.up ? this.home !== link.was : quit; // home was restarted since this match began, so it cannot say anything about it
      tellHome({ t: quit ? 'quit' : 'gone', m: this.id, s, cut, began: this.began }); if (last) { for (const o of this.seats) if (o) post(o.ws, { t: 'left' }); this.close(DONE); } else this.bye = setTimeout(() => this.close(HOME), 6000);
    }
    close(code) { if (this.shut) return; this.shut = true; clearTimeout(this.cap); clearTimeout(this.bye); this.out.forEach(clearTimeout); this.ref?.stop(); this.robot?.stop(); courts.delete(this.id); dead.use(this.id); for (const c of this.seats) if (c) { c.court = null; c.ws.close(code); } }
  }
  /** A ticket is good for one seat, once, here, now. Returns false if it is not. */
  function admit(c, text) {
    const d = open(secret, 'seat', text); if (!d || d.r !== id || typeof d.m !== 'string' || ![0, 1].includes(d.s) || (d.b === 1 && d.s) || !isGame(d.g) || !SONGS[d.n] || !(d.w >= 0 && d.w <= 120000)) return false;
    if (closing || !link.up || courts.get(d.m)?.lost || dead.has(d.m) || used.has(`${d.m} ${d.s}`)) return false; const k = courts.get(d.m); if (k ? k.seats[d.s] || k.game !== d.g || k.song !== d.n || k.bot !== (d.b === 1) : courts.size >= max) return false;
    used.use(`${d.m} ${d.s}`); clearTimeout(c.idle); (k || new Court(d)).sit(c, d.s); return true;
  }
  /** Back to your own seat, with the key this server gave you. */
  function readmit(c, m) { const [id, s] = typeof m.back === 'string' ? m.back.split('.') : [], k = courts.get(id); if (closing || !k || k.shut || k.lost || k.keys[s] !== m.back) return false; clearTimeout(c.idle); k.again(c, +s, m.got); return true; }
  const on = {
    ready(c) { c.court.setReady(c.seat); },
    ev(c, m) { const k = c.court; if (k.began && acted(m.e)) k.did(c.seat, 2); k.ref?.event(c.seat, m.e); },
    /** Only the number of a move from our own library gets through. Raw body data is dropped, whoever sends it. */
    pose(c, m) { const k = c.court, now = Date.now(), to = k.seats[1 - c.seat]; if (k.game !== 'dance' || !to || !validMove(m.m) || now - (c.lastPose || 0) < 90) return; c.lastPose = now; post(to.ws, { t: 'pose', m: m.m }); },
    emote(c, m) { const now = Date.now(), to = c.court.seats[1 - c.seat]; if (!to || !Number.isInteger(m.i) || m.i < 0 || m.i >= EMOTES.length || now - (c.lastEmote || 0) < 2000) return; c.lastEmote = now; post(to.ws, { t: 'emote', i: m.i }); },
    leave(c, m) { c.court.gone(c, true, 0, m.no === true); c.ws.close(DONE); },
  };

  // ---------- the line home ---------- one connection that we open, so a match server never has to know a password for anything at home
  const link = { up: false, ws: null, tries: 0, was: null }, owed = new Map(), queue = []; let T, alone;
  const tellHome = (m) => { if (link.up) link.ws.send(JSON.stringify(m)); else if (queue.push(m) > 2000) queue.shift(); };
  const sendResult = (x) => { if (link.up) link.ws.send(JSON.stringify({ t: 'result', r: sign(secret, 'result', { ...x, r: id }) })); }; // sent again on every new line until home says it has it
  function dial() {
    if (closing) return; const ws = link.ws = new WebSocket(`${line.replace(/^http/, 'ws')}/relay`, { headers: { authorization: `Bearer ${sign(secret, 'link', { r: id, boot, v: same })}` }, handshakeTimeout: 8000, maxPayload: 4096, perMessageDeflate: false }); let heard = Date.now(), beat;
    ws.on('error', () => {}); ws.on('ping', () => { heard = Date.now(); });
    ws.on('open', () => { beat = setInterval(() => { if (Date.now() - heard > 12000) return ws.terminate(); ws.ping(); }, 3000); });
    ws.on('pong', () => { heard = Date.now(); });
    ws.on('message', (raw) => {
      heard = Date.now(); let m; try { m = JSON.parse(raw); } catch { return; } if (!m) return;
      if (m.t === 'home') { // another boot: home was restarted and no longer knows these matches. Every new version of the game does that, so whoever is playing plays on: it just does not count
        if (link.was && link.was !== m.boot) { queue.length = 0; owed.clear(); for (const k of [...courts.values()]) if (!k.ref || k.lost) k.close(HOME); } link.was = m.boot; link.up = true; link.tries = 0; clearTimeout(alone); alone = null; log(`match server ${id}: connected to home${m.same ? '' : ', but its game rules differ, so it is not being used: update it'}`);
        for (const x of queue.splice(0)) tellHome(x); for (const x of owed.values()) sendResult(x); return;
      }
      if (m.t === 'leave') { const k = courts.get(m.m), o = k?.seats[m.s]; if (o) on.leave(o, m); else if (m.s === 0 || m.s === 1) k?.end(m.s, true); }
      if (m.t === 'got') owed.delete(m.m); if (m.t === 'cancel' && typeof m.m === 'string') { dead.use(m.m); const k = courts.get(m.m), o = k?.seats[m.left]; if (o) post(o.ws, { t: 'left' }); k?.close(o ? DONE : HOME); } // left: this one has no line home at the moment, so they hear it from us
    });
    ws.on('close', () => { clearInterval(beat); if (link.ws !== ws) return; link.up = false; if (closing) return; alone ||= setTimeout(() => { for (const k of [...courts.values()]) if (!k.over && !k.ref) k.close(HOME); }, ALONE); clearTimeout(T); T = setTimeout(dial, Math.min(10000, 400 * 2 ** link.tries++) * (0.7 + Math.random() * 0.6)); });
  }

  // ---------- who is calling ----------
  const okOrigin = (o) => { if (!o) return true; try { const u = new URL(o); return u.host === H.host || ours(o, H.host) || (local(H.hostname) && local(u.hostname) && u.port === H.port); } catch { return false; } };
  const server = http.createServer((req, res) => {
    const h = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'access-control-allow-origin': '*', 'timing-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin', 'content-security-policy': "default-src 'none'; frame-ancestors 'none'", ...(proxy ? { 'strict-transport-security': 'max-age=31536000' } : {}) };
    if (req.url.split('?')[0] === '/healthz' && ['GET', 'HEAD'].includes(req.method)) return res.writeHead(closing ? 503 : 200, { ...h, 'content-type': 'application/json' }).end(req.method === 'HEAD' ? undefined : JSON.stringify({ ok: !closing }));
    res.writeHead(404, h).end();
  }); server.headersTimeout = 10000; server.requestTimeout = 15000; server.keepAliveTimeout = 20000; server.maxConnections = max * 2 + 600;
  const wss = new WebSocketServer({ noServer: true, maxPayload: PAYLOAD });
  server.on('upgrade', (req, sock, head) => {
    let u; try { u = new URL(req.url, 'http://x'); } catch {} if (u?.pathname !== '/match') return refuse(sock, '404 Not Found'); if (!okOrigin(req.headers.origin)) return refuse(sock, '403 Forbidden');
    const n = closing || lines.size >= max * 2 + 300 ? null : nets.let(req); if (!n) return refuse(sock, '503 Busy');
    wss.handleUpgrade(req, sock, head, (ws) => {
      const c = { ws, meter: new Meter(ws), lag: new Lag(ws), ms: null, quiet: 0, talk: 0, court: null }; lines.add(c); n.open++; c.idle = setTimeout(() => ws.close(BAD), ORPHAN); const time = () => { c.sent = performance.now(); ws.ping(); };
      ws.on('error', () => {}); ws.on('pong', (data) => { c.quiet = 0; if (c.lag.heard(data)) return; if (c.sent) { const ms = Math.round(performance.now() - c.sent); c.ms = Math.min(c.ms ?? 1e4, ms); c.sent = 0; if ((c.pings = (c.pings || 0) + 1) < 4) setTimeout(() => ws.readyState === 1 && time(), 120); } });
      ws.on('message', (raw, bin) => {
        if (bin || !c.meter.ok()) return; let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m.t !== 'string') return; c.quiet = 0;
        if (m.t === 'ping') { if (c.court || ++c.talk <= TALK) post(ws, { t: 'pong', c: Number.isFinite(m.c) ? m.c : 0, s: Date.now() }); return; }
        if (!c.court) { if (!c.let && !(c.let = m.back === undefined ? admit(c, m.ticket) : readmit(c, m))) ws.close(BAD); return; }
        if (Object.hasOwn(on, m.t)) try { on[m.t](c, m); } catch (e) { moan(`message failed ${m.t}`, e.message); }
      });
      ws.on('close', (code) => { clearTimeout(c.idle); lines.delete(c); n.open--; try { c.court?.gone(c, false, code); } catch (e) { console.error('goodbye failed', e.message); } });
      time(); const t = u.searchParams.get('ticket'); if (t && !(c.let = admit(c, t))) ws.close(BAD);
    });
  });
  setInterval(() => { for (const c of lines) { if (++c.quiet > 3) { c.ws.terminate(); continue; } if (!c.sent) c.sent = performance.now(); c.ws.ping(); if (c.court) c.lag.ask(); } }, 3500).unref(); // a phone that has gone is noticed within about ten seconds
  setInterval(() => { if (lines.size) log(JSON.stringify({ relay: id, lines: lines.size, matches: courts.size, mb: Math.round(process.memoryUsage().rss / 1048576) })); }, 300000).unref();
  /** Being replaced: matches go home, so nobody is left in a room without a referee. */
  function stop() { if (closing) return Promise.resolve(); if (link.up) link.ws.send('{"t":"drain"}'); for (const k of [...courts.values()]) if (!k.over) { tellHome({ t: 'gone', m: k.id, s: -1, began: k.began }); k.close(HOME); } closing = true; clearTimeout(T); clearTimeout(alone); server.close(); return new Promise((r) => setTimeout(() => { for (const c of lines) c.ws.terminate(); link.ws?.close(); setTimeout(r, 100); }, 500)); }
  server.listen(port, () => { log(`Match server ${id} is on http://localhost:${port}`); dial(); });
  return { stop, courts, server };
}

if (process.env.ROLE === 'relay' || path.resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  const { RELAY_ID: id, RELAY_SECRET: secret, HOME_URL, LINE_URL } = process.env, place = (x) => { try { const u = new URL(x); return u.protocol === 'https:' || u.hostname === '127.0.0.1' || near(u.host) ? u.origin : ''; } catch { return ''; } }, home = place(HOME_URL), line = place(LINE_URL || HOME_URL);
  if (!nameOk(id) || !goodSecret(secret) || !home || !line) { console.error('A match server needs RELAY_ID, RELAY_SECRET (32 characters or more) and HOME_URL (https://...). LINE_URL, if there is one, is such an address, too.'); process.exit(1); }
  const r = relay({ id, secret, home, line, port: +process.env.PORT || 5191, proxy: !!(process.env.WEBSITE_SITE_NAME || process.env.TRUST_PROXY), max: +process.env.MAX_MATCHES || 300, maxNet: +process.env.MAX_PER_NET || 300, newNet: +process.env.MAX_NEW_PER_NET || 240 });
  const bye = (code) => r.stop().then(() => process.exit(code)); for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => bye(0)); for (const bad of ['uncaughtException', 'unhandledRejection']) process.on(bad, (e) => { console.error(bad, e); bye(1); });
}
