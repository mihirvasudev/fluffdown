// Short signed notes between the home server and the match servers. A ticket says "whoever holds this may take seat 1 of match X on server Y for the next minute", and nothing about who that is.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
export const TICKET_MS = 60000, MIN_SECRET = 32, SLACK = 5000; // two servers' clocks may differ a little
const mac = (secret, kind, body) => createHmac('sha256', secret).update(`fluffdown ${kind}\n${body}`).digest();
export const newId = () => randomBytes(12).toString('base64url');
export const goodSecret = (s) => typeof s === 'string' && s.length >= MIN_SECRET;
/** kind ('seat', 'link', 'result') is part of the signature, so one sort of note can never be used as another. */
export function sign(secret, kind, data, ms = TICKET_MS, now = Date.now()) {
  if (!goodSecret(secret)) throw new Error(`RELAY_SECRET needs at least ${MIN_SECRET} characters`);
  const body = Buffer.from(JSON.stringify({ ...data, j: newId(), x: now + ms })).toString('base64url'); return `${body}.${mac(secret, kind, body).toString('base64url')}`;
}
/** What the note says, or null if it is forged, changed, too old, or dated oddly far ahead. */
export function open(secret, kind, text, now = Date.now(), most = TICKET_MS) {
  if (!goodSecret(secret) || typeof text !== 'string' || text.length > 1500) return null; const [body, sig, more] = text.split('.'); if (!body || !sig || more !== undefined) return null;
  const a = Buffer.from(sig, 'base64url'), b = mac(secret, kind, body); if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  let d; try { d = JSON.parse(Buffer.from(body, 'base64url')); } catch { return null; }
  return d && Number.isFinite(d.x) && typeof d.j === 'string' && d.x > now && d.x <= now + most + SLACK ? d : null;
}
/** Remembers what has been used until it could not be used any more anyway. */
export class Once {
  constructor(keep = TICKET_MS + SLACK * 2, max = 50000) { this.keep = keep; this.max = max; this.m = new Map(); }
  has(k, now = Date.now()) { return (this.m.get(k) || 0) > now; }
  /** True the first time only. */
  use(k, now = Date.now()) { if (this.has(k, now)) return false; this.m.delete(k); this.m.set(k, now + this.keep); for (const [o, t] of this.m) { if (t > now && this.m.size <= this.max) break; this.m.delete(o); } return true; }
}
