// The rules of the line, the same for the home server and the match servers: who may connect, how much they may say, and how much news may pile up.
import { createHash, createHmac, randomBytes } from 'node:crypto';
import fs from 'node:fs';
export const SAY = 40, BURST = 120, PAYLOAD = 2048; // messages a second; how many may arrive at once after a hiccup on the line (4 seconds of the busiest game: 12 steps and 11 shots a second); bytes in one
export const PILE = 5e5, STALE = 24e3; // bytes waiting for one person: hopeless; and enough to skip pictures of the world that a newer one replaces anyway
/** Send a message, but never pile up news for someone who has stopped listening. A slow line skips old snapshots, so it catches up instead of falling further behind. */
export function post(ws, m, text) {
  if (ws?.readyState !== 1) return; const b = ws.bufferedAmount; if (b > PILE) return ws.terminate(); if (b > STALE && picture(m)) return true;
  ws.send(text || JSON.stringify(m));
}
const picture = (m) => m.t === 'ev' && m.k === 's';
// ---------- coming back to your seat ----------
// A phone that goes from wifi to mobile data loses its line without a goodbye. The seat stays theirs for KEEP ms, and the game simply goes on: nobody can win time, save a point or wipe a score by pulling the plug.
// Whoever closes the line properly (a closed page, code 1000 to 1005) has left. AWAY is what our own page says when it drops a dead line and is coming back.
export const KEEP = 10000, AWAY = 4010, broke = (code) => code === 1006 || code === AWAY;
/** Everything the referee has said to one seat, numbered. The page counts what it hears, so when it is back it gets exactly what it missed. Of the pictures of the world only the newest is worth keeping. */
export class Tape {
  constructor() { this.n = 0; this.l = []; }
  say(ws, m) { const text = JSON.stringify(m); if (post(ws, m, text)) return; if (picture(m)) this.l = this.l.filter((x) => !x.pic); this.l.push({ n: ++this.n, text, m, pic: picture(m) }); if (this.l.length > 600) this.l.shift(); }
  /** They had heard `got` of them. From here on we count the way they do. */
  again(ws, got) { const from = Number.isInteger(got) && got >= 0 && got <= this.n ? got : this.n; this.l = this.l.filter((x) => x.n > from).map((x, i) => ({ ...x, n: from + i + 1 })); this.n = from + this.l.length; for (const x of this.l) post(ws, x.m, x.text); }
}
export const played = (m, i) => m.p[i].best >= (m.game === 'dance' ? 3 : 1);
/** Seat `s` has gone for good in the middle of a match. If the other one really played and is not behind, that is their win, here and now. A team simply gets its result. False: nobody won anything. */
export function settle(m, s, team) { const me = m.p[1 - s]; if (!m.started || m.over || !played(m, 1 - s) || (!team && me.score < m.p[s].score)) return false; if (!team && me.score === m.p[s].score) me.score++; m.end(); return true; }
/** Did somebody do something? A page left alone also talks: where it stands, and every ball and step it misses. In the fight a punch is an 'm' too, but it says which one (m.m); a step never does. */
export const acted = (e) => typeof e?.k === 'string' && !(e.k === 'm' && typeof e.m !== 'string') && !['miss', 'style', 'f'].includes(e.k) && !(e.k === 'g' && !e.q);
/** One person's allowance. ok() is true if this message may be read; a real flood ends the connection. */
/** How long the line to one page takes, there and back, measured by us: no page can claim a longer one (see Bout.when). A marker keeps these pings apart from all the others. The middle one of the last six, so that neither one lucky nor one slow moment decides; null until there are three. */
export class Lag {
  constructor(ws) { this.ws = ws; this.n = 0; this.asked = new Map(); this.got = []; }
  ask(times = 1) { if (this.ws.readyState !== 1) return; const k = `lag${++this.n}`; if (this.asked.size > 9) this.asked.delete(this.asked.keys().next().value); this.asked.set(k, performance.now()); this.ws.ping(k); if (times > 1) setTimeout(() => this.ask(times - 1), 150).unref(); }
  /** Was this answer one of ours? */
  heard(data) { const k = String(data), at = this.asked.get(k); if (at === undefined) return false; this.asked.delete(k); this.got.push(performance.now() - at); if (this.got.length > 6) this.got.shift(); return true; }
  get ms() { return this.got.length < 3 ? null : [...this.got].sort((a, b) => a - b)[this.got.length >> 1]; }
}
export class Meter {
  constructor(ws) { this.ws = ws; this.n = BURST; this.at = Date.now(); }
  ok() { const now = Date.now(); this.n = Math.min(BURST, this.n + (now - this.at) * SAY / 1000); this.at = now; if (--this.n >= 0) return true; if (this.n < -400) this.ws.terminate(); return false; }
}
/** A complaint for the log, the same one at most once a minute: a script can cause thousands. */
export const moan = (() => { const m = new Map(); return (what, more = '', now = Date.now()) => { const s = m.get(what); if (s && now - s.at < 60000) { s.n++; return false; } if (m.size > 200) m.clear(); m.set(what, { at: now, n: 0 }); console.error(what, more, ...(s?.n ? [`(and ${s.n} more like it)`] : [])); return true; }; })();
export const refuse = (sock, code) => { sock.on('error', () => {}); sock.end(`HTTP/1.1 ${code}\r\nconnection: close\r\ncontent-length: 0\r\n\r\n`); };
/** Connections are counted by a scrambled form of the address. The address itself is never kept. */
export function netKey(req, proxy, salt) {
  let a = (proxy && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress || ''; a = a.replace(/^\[(.*)\](:\d+)?$/, '$1').replace(/^::ffff:/, ''); if (/^[\d.]+:\d+$/.test(a)) a = a.split(':')[0]; if (a.includes(':')) a = a.split(':').slice(0, 4).join(':');
  return createHmac('sha256', salt).update(a).digest('hex').slice(0, 16);
}
export class Nets {
  /** spare(key): the address is full. Close a line from there that does nothing, if there is one, and say whether you did. */
  constructor({ proxy, open, fresh, salt, spare = () => false }) { Object.assign(this, { proxy, open, fresh, spare, salt: salt || (() => this.own) }); this.own = randomBytes(16); this.m = new Map(); setInterval(() => { for (const [k, n] of this.m) { n.fresh = n.joins = 0; if (!n.open) this.m.delete(k); } }, 60000).unref(); }
  /** The tally for whoever is calling, or null if they have used up their share. */
  let(req) { const k = netKey(req, this.proxy, this.salt()), n = this.m.get(k) || { key: k, open: 0, fresh: 0, joins: 0 }; this.m.set(k, n); return ++n.fresh > this.fresh || (n.open >= this.open && !this.spare(k)) ? null : n; }
}
/** Files in shared/ that only the town uses. No match is played by them, so they are not part of the fingerprint, and a change to the town does not put the match servers out of use.
    Safe, because the rules of town, ring and island only ever run at home (and in the page): a match server never opens a square. The one thing it loads from here is isXmas, by way of the list of names and outfits, and there only for the hats of random robots, which home makes up. test/ring.test.js follows every import and fails if a game ever starts to use one of these. */
export const TOWN = ['garden.js', 'isle.js', 'ring.js', 'square.js', 'town.js'];
/** A fingerprint of the rules of every game. Home only uses match servers that play by exactly the same ones. */
export function rules() { const h = createHash('sha256'), d = new URL('../shared/', import.meta.url); for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.js') && !TOWN.includes(x)).sort()) h.update(f).update(fs.readFileSync(new URL(f, d), 'utf8').replaceAll('\r\n', '\n')); for (const f of ['ticket.js', 'wire.js', 'relay.js']) h.update(fs.readFileSync(new URL(f, import.meta.url))); return h.digest('base64url').slice(0, 16); }
export const nameOk = (s) => typeof s === 'string' && /^[a-z0-9-]{1,12}$/.test(s);
/** "us=https://...,eu=https://..." Only plain https addresses count (http only on this computer, for trying things out). */
export function relayList(text) {
  const out = []; for (const x of String(text || '').split(',').map((s) => s.trim()).filter(Boolean)) {
    const i = x.indexOf('='), id = x.slice(0, i); let u; try { u = new URL(x.slice(i + 1)); } catch {} const near = u && ['localhost', '127.0.0.1'].includes(u.hostname);
    if (i > 0 && nameOk(id) && id !== 'home' && u && (u.protocol === 'https:' || (near && u.protocol === 'http:')) && !out.some((o) => o.id === id)) out.push({ id, url: u.origin }); else console.error('RELAYS: skipped an entry that is not name=https://address');
  } return out.slice(0, 12);
}
