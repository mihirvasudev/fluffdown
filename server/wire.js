// The rules of the line, the same for the home server and the match servers: who may connect, how much they may say, and how much news may pile up.
import { createHash, createHmac, randomBytes } from 'node:crypto';
import fs from 'node:fs';
export const SAY = 40, BURST = 120, PAYLOAD = 2048; // messages a second; how many may arrive at once after a hiccup on the line (4 seconds of the busiest game: 12 steps and 11 shots a second); bytes in one
export const PILE = 5e5, STALE = 24e3; // bytes waiting for one person: hopeless; and enough to skip pictures of the world that a newer one replaces anyway
/** Send a message, but never pile up news for someone who has stopped listening. A slow line skips old snapshots, so it catches up instead of falling further behind. */
export function post(ws, m) {
  if (ws?.readyState !== 1) return; const b = ws.bufferedAmount; if (b > PILE) return ws.terminate(); if (b > STALE && m.t === 'ev' && m.k === 's') return;
  ws.send(JSON.stringify(m));
}
/** One person's allowance. ok() is true if this message may be read; a real flood ends the connection. */
export class Meter {
  constructor(ws) { this.ws = ws; this.n = BURST; this.at = Date.now(); }
  ok() { const now = Date.now(); this.n = Math.min(BURST, this.n + (now - this.at) * SAY / 1000); this.at = now; if (--this.n >= 0) return true; if (this.n < -400) this.ws.terminate(); return false; }
}
export const refuse = (sock, code) => { sock.on('error', () => {}); sock.end(`HTTP/1.1 ${code}\r\nconnection: close\r\ncontent-length: 0\r\n\r\n`); };
/** Connections are counted by a scrambled form of the address. The address itself is never kept. */
export function netKey(req, proxy, salt) {
  let a = (proxy && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress || ''; a = a.replace(/^\[(.*)\](:\d+)?$/, '$1').replace(/^::ffff:/, ''); if (/^[\d.]+:\d+$/.test(a)) a = a.split(':')[0]; if (a.includes(':')) a = a.split(':').slice(0, 4).join(':');
  return createHmac('sha256', salt).update(a).digest('hex').slice(0, 16);
}
export class Nets {
  constructor({ proxy, open, fresh, salt }) { Object.assign(this, { proxy, open, fresh, salt: salt || (() => this.own) }); this.own = randomBytes(16); this.m = new Map(); setInterval(() => { for (const [k, n] of this.m) { n.fresh = n.joins = 0; if (!n.open) this.m.delete(k); } }, 60000).unref(); }
  /** The tally for whoever is calling, or null if they have used up their share. */
  let(req) { const k = netKey(req, this.proxy, this.salt()), n = this.m.get(k) || { key: k, open: 0, fresh: 0, joins: 0 }; this.m.set(k, n); return n.open >= this.open || ++n.fresh > this.fresh ? null : n; }
}
/** A fingerprint of the rules of every game. Home only uses match servers that play by exactly the same ones. */
export function rules() { const h = createHash('sha256'), d = new URL('../shared/', import.meta.url); for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.js')).sort()) h.update(f).update(fs.readFileSync(new URL(f, d), 'utf8').replaceAll('\r\n', '\n')); for (const f of ['ticket.js', 'relay.js']) h.update(fs.readFileSync(new URL(f, import.meta.url))); return h.digest('base64url').slice(0, 16); }
export const nameOk = (s) => typeof s === 'string' && /^[a-z0-9-]{1,12}$/.test(s);
/** "us=https://...,eu=https://..." Only plain https addresses count (http only on this computer, for trying things out). */
export function relayList(text) {
  const out = []; for (const x of String(text || '').split(',').map((s) => s.trim()).filter(Boolean)) {
    const i = x.indexOf('='), id = x.slice(0, i); let u; try { u = new URL(x.slice(i + 1)); } catch {} const near = u && ['localhost', '127.0.0.1'].includes(u.hostname);
    if (i > 0 && nameOk(id) && id !== 'home' && u && (u.protocol === 'https:' || (near && u.protocol === 'http:')) && !out.some((o) => o.id === id)) out.push({ id, url: u.origin }); else console.error('RELAYS: skipped an entry that is not name=https://address');
  } return out.slice(0, 12);
}
