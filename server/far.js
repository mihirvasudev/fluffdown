// What the home server knows about the match servers: which are up, how far each player is from them, and which matches are being played there.
// Home stays in charge. It believes a match server about the score of a match it was given, and nothing else; and whatever goes wrong out there, the players come back here.
import { WebSocketServer } from 'ws';
import { GAMES } from '../shared/games.js';
import { sign, open, Once, newId, goodSecret } from './ticket.js';
import { refuse, rules } from './wire.js';
const ARRIVE = 9000, QUIET = 15000, LONGEST = 47 * 60000, SHUN = 10 * 60000; // everyone must have taken their seat; a silent match server; no match is longer; do not try again with someone whose network could not reach it
const TOP = 400, FINE = 180; // a home delay above TOP counts as TOP, so a page cannot drag a rival far away by answering slowly; nobody is moved above FINE unless it is better than what they have here
const fine = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;

/** A match that is being refereed elsewhere. To the rest of the home server it looks like any other referee. */
class Remote {
  constructor(far, relay, d) { Object.assign(this, { far, relay, d, id: newId(), game: d.game, song: d.song, began: false, over: false, in: [false, !!d.bot], ready: [false, false], boot: null, at: Date.now(), timers: [], p: [0, 1].map(() => ({ score: 0, best: 0 })) }); }
  /** These two only arrive here when a page could not reach, or has lost, the match server. */
  setReady(i) { this.ready[i] = true; this.far.back(this, i); }
  event(i) { if (this.began || Date.now() - this.at > 4000) this.far.back(this, i); } // the very last moves of the game before may still be on their way
  outcome(i) { return this.w?.[i] ?? null; }
  close() { this.over = true; this.timers.forEach(clearTimeout); this.far.games.delete(this.id); }
  stop() { if (this.over) return; this.close(); this.far.cancel(this); }
}

export class Far {
  /** home(d, remote): carry on here. done(d, remote): it finished, scores are in remote.p. quit(c, remote): that player left. */
  constructor({ list, secret, home, done, quit }) {
    this.on = list.length > 0 && goodSecret(secret); if (list.length && !this.on) console.error('RELAYS is set but RELAY_SECRET is missing or too short: every match stays here');
    Object.assign(this, { list: this.on ? list : [], secret, home, done, quit, games: new Map(), lines: new Set(), used: new Once(), boot: newId(), rules: this.on ? rules() : '' }); this.wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
    if (this.on) setInterval(() => { for (const l of this.lines) { if (Date.now() - l.heard > 12000) l.ws.terminate(); else l.ws.ping(); } }, 3000).unref();
  }
  up(id) { for (const l of this.lines) if (l.id === id && l.ok && l.ws.readyState === 1) return true; return false; }

  // ---------- how far everyone is ----------
  /** Our own measurement of someone's delay to home, with a number in it that they cannot know beforehand. */
  time(c) { const now = performance.now(); if (!this.on || now - (c.timeAt ?? -1e4) < 2500) return; c.timeAt = now; c.asks = new Map(); let n = 0; const go = () => { if (c.ws.readyState !== 1 || ++n > 4) return; const k = newId(); c.asks.set(k, performance.now()); c.ws.ping(k); setTimeout(go, 250).unref(); }; go(); }
  pong(c, data) { const k = c.asks && String(data), at = k && c.asks.get(k); if (at) { c.homeMs = Math.min(c.homeMs ?? 1e4, performance.now() - at); c.asks.delete(k); } }
  /** What a page says about its delay to the match servers. Only names we know, only sensible numbers, not too often. */
  near(c, ms) { const now = Date.now(); if (!this.on || c.fibs > 1 || !ms || typeof ms !== 'object' || now - (c.nearAt || 0) < 3000) return; c.nearAt = now; const o = {}; for (const { id } of this.list) if (Object.hasOwn(ms, id) && fine(ms[id], 0.1, 5000)) o[id] = ms[id]; c.near = o; this.time(c); }
  /** The match server with the lowest delay for whoever is worst off, if that is clearly better than playing here. Otherwise null. */
  pick(ps) {
    const now = Date.now(); if (!this.on || ps.some((c) => c.homeMs === undefined || !c.near || now - (c.farAt || 0) < 1500)) return null; const home = Math.max(...ps.map((c) => Math.min(TOP, c.homeMs))); let best = null, low = Math.min(home * 0.8, home - 25);
    for (const r of this.list) { const d = ps.map((c) => (c.shun?.[r.id] > now ? Infinity : c.near[r.id] ?? Infinity)), worst = Math.max(...d); if (worst <= low && this.up(r.id) && d.every((x, i) => x <= FINE || x <= ps[i].homeMs)) { best = r; low = worst; } }
    return best;
  }

  // ---------- matches out there ----------
  play(relay, d) {
    const m = new Remote(this, relay, d); this.games.set(m.id, m); for (const c of d.ps) c.farAt = m.at;
    m.timers.push(setTimeout(() => { if (!m.in[0] || !m.in[1]) { m.in.forEach((x, i) => x || this.shun(d.ps[i], relay.id)); this.back(m); } }, ARRIVE), setTimeout(() => this.back(m), LONGEST)); return m;
  }
  ticket(m, s) { const { d, relay } = m; return { url: relay.url, ticket: sign(this.secret, 'seat', { m: m.id, s, r: relay.id, g: d.game, n: d.song, b: d.bot ? 1 : 0, w: d.wait ?? 25000 }) }; }
  cancel(m) { for (const l of this.lines) if (l.id === m.relay.id && l.ws.readyState === 1) l.ws.send(JSON.stringify({ t: 'cancel', m: m.id })); }
  shun(c, id) { if (c) (c.shun ||= {})[id] = Date.now() + SHUN; }
  /** Bring a match home. i is the player who asked for it, if any. */
  back(m, i) { if (m.over) return; this.shun(m.d.ps[i], m.relay.id); m.stop(); try { this.home(m.d, m); } catch (e) { console.error('could not bring a match home', e); } }
  /** A player's line to the match server broke. If they are still on the line here the match comes home; if they have gone altogether, they have left. */
  gone(m, i) {
    const c = m.d.ps[i], t = Date.now(); if (!c) return this.back(m); if (c.ws.readyState === 1) c.ws.ping(); let n = 0;
    const look = () => { if (m.over) return; if (c.ws.readyState !== 1 || ++n > 12) return c.ws.terminate(); if (c.seenAt > t && n > 1) return this.back(m, i); m.timers.push(setTimeout(look, 350)); }; m.timers.push(setTimeout(look, 350));
  }

  // ---------- the lines to the match servers ---------- they call us, and prove who they are with a signed note that works once
  upgrade(req, sock, head) {
    const d = this.on && open(this.secret, 'link', String(req.headers.authorization || '').replace(/^Bearer /, '')); if (!d || typeof d.boot !== 'string' || !this.list.some((r) => r.id === d.r) || !this.used.use(d.j)) return refuse(sock, '403 Forbidden');
    for (const l of [...this.lines]) if (l.boot === d.boot) l.ws.terminate(); if ([...this.lines].filter((l) => l.id === d.r).length >= 4) return refuse(sock, '503 Busy');
    this.wss.handleUpgrade(req, sock, head, (ws) => {
      const l = { ws, id: d.r, boot: d.boot, ok: d.v === this.rules, heard: Date.now() }; this.lines.add(l); ws.on('error', () => {}); ws.on('pong', () => { l.heard = Date.now(); }); ws.on('ping', () => { l.heard = Date.now(); });
      if (!l.ok) console.error(`match server ${l.id} has other game rules than home: not used until it is updated`); else console.log(`match server ${l.id} is ready`);
      ws.on('message', (raw) => { l.heard = Date.now(); let m; try { m = JSON.parse(raw); } catch { return; } try { if (m) this.hear(l, m); } catch (e) { console.error('match server message failed', e.message); } });
      ws.on('close', () => { this.lines.delete(l); console.log(`match server ${l.id}: line closed`); const t = setTimeout(() => this.lost(l.boot), QUIET); t.unref(); for (const o of this.lines) if (o.id === l.id && o.boot !== l.boot) { clearTimeout(t); this.lost(l.boot); break; } });
      ws.send(JSON.stringify({ t: 'home', boot: this.boot, same: l.ok })); for (const m of [...this.games.values()]) if (m.relay.id === l.id && m.boot && m.boot !== l.boot) this.lost(m.boot); // it was restarted: whatever it was refereeing is gone
    });
  }
  /** Matches on a machine that is no longer there come home, all of them. */
  lost(boot) { for (const l of this.lines) if (l.boot === boot) return; for (const m of [...this.games.values()]) if (m.boot === boot) this.back(m); }
  hear(l, x) {
    if (x.t === 'drain') { l.ok = false; return; }
    if (x.t === 'result') {
      const r = open(this.secret, 'result', x.r); if (!r || r.r !== l.id || typeof r.m !== 'string') return console.error('a result with a bad signature was refused'); l.ws.send(JSON.stringify({ t: 'got', m: r.m })); const m = this.games.get(r.m); if (!m || m.over || m.boot !== l.boot) return; // unknown, already counted, or already brought home
      const two = (v, ok) => Array.isArray(v) && v.length === 2 && v.every(ok), sane = m.began && Date.now() - m.at > 4500 && two(r.s, (v) => fine(v, -1e7, 1e7)) && two(r.b, (v) => fine(v, 0, 1e7)) && two(r.w, (v) => [null, 'win', 'lose', 'tie'].includes(v)) && (GAMES[m.game].team ? r.win === -2 : [-1, 0, 1].includes(r.win));
      if (!sane) { console.error(`match server ${l.id} sent an impossible result for ${m.game}`); return this.back(m); }
      m.p = [0, 1].map((i) => ({ score: r.s[i], best: r.b[i] })); m.w = r.w; m.win = r.win; m.close(); return this.done(m.d, m);
    }
    const m = this.games.get(x.m); if (!m || m.relay.id !== l.id || m.over) return; const s = x.s === 1 ? 1 : 0; if (m.boot && m.boot !== l.boot) return x.t === 'in' ? this.back(m) : undefined; // the two ended up on different machines, which can happen while one is being replaced
    if (x.t === 'in') { m.boot = l.boot; m.in[s] = true; }
    if (x.t === 'began') { m.began = true; m.d.ps.forEach((c, i) => this.check(c, l.id, x.ms?.[i])); }
    if (x.t === 'gone') { m.began ||= x.began === true; x.s === -1 ? this.back(m) : this.gone(m, s); }
    if (x.t === 'quit') this.quit(m.d.ps[s], m);
  }
  /** The match server measures the delay too. If a page's own number was far too good, we use the real one; do that twice and we stop listening to it. */
  check(c, id, ms) { if (!c?.near || !fine(ms, 0, 1e4)) return; const said = c.near[id]; if (said !== undefined && ms > said * 1.6 + 60) { c.near[id] = ms; if ((c.fibs = (c.fibs || 0) + 1) > 1) c.near = null; } }
}
