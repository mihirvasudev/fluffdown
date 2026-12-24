// Friend rooms. A room is a place, not a moment: it stays open when someone switches apps, loses signal or refreshes, and both people always see the same picture of it.
import { randomInt } from 'node:crypto';
import { NOUN } from '../shared/catalog.js';
export const COUNT = 3000, KEEP = 45 * 60000, MAX = 5000;
const SHAPE = new RegExp(`^(${NOUN.join('|')})-(${NOUN.join('|')})-[1-9]\\d(\\d\\d)?$`, 'i'); // four digits, like friend codes; links from before still have two
/** People type codes in all sorts of ways: "mango teapot 42" is fine. */
export const tidy = (s) => (typeof s === 'string' || typeof s === 'number' ? String(s) : '').slice(0, 60).toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');
export class Rooms {
  /** taken(code): is it somebody's friend code? begin(a, b, room) starts the match. free(c) takes someone out of whatever else they were doing. */
  constructor({ tell, blocked, begin, free, friend = () => false, taken = () => false }) { Object.assign(this, { tell, blocked, begin, free, friend, taken }); this.all = new Map(); }
  code() { let k; do k = `${NOUN[randomInt(NOUN.length)]}-${NOUN[randomInt(NOUN.length)]}-${randomInt(1000, 10000)}`.toUpperCase(); while (this.all.has(k) || this.taken(k)); return k; }
  open(code, game, song) { if (this.all.size >= MAX) this.sweep(0); if (this.all.size >= MAX) return null; const r = { code, game, song, seats: [null, null], at: Date.now(), go: null }; this.all.set(code, r); return r; }
  create(c, game, song) { const r = this.open(this.code(), game, song); return r ? this.sit(c, r) : this.tell(c, { t: 'notice', code: 'busy' }); }
  /** A link always works: if the room has gone (nobody for a while, or a restart) it opens again under the same code. A typed code has to exist, so a typo is noticed. */
  join(c, raw, make, game, song) {
    const code = tidy(raw), r = this.all.get(code) || (make && SHAPE.test(code) ? this.open(code, game, song) : null); if (!r) return this.tell(c, { t: 'notice', code: 'noroom' });
    if (r.seats.some((s) => s && s.id !== c.id && this.blocked(s, c))) return this.tell(c, { t: 'notice', code: 'noroom' }); return this.sit(c, r);
  }
  /** Is there a room with this code? */
  real(raw) { return this.all.has(tidy(raw)); }
  /** That room, if c may know about it. */
  peek(c, raw) { const r = this.all.get(tidy(raw)); return r && !r.seats.some((s) => s && s.id !== c.id && this.blocked(s, c)) ? r : null; }
  sit(c, r) {
    let i = r.seats.findIndex((s) => s?.id === c.id); if (i < 0) i = r.seats.indexOf(null); if (i < 0) i = r.seats.findIndex((s) => !s.c); // someone who opened the link again in another browser takes the empty chair
    if (i < 0) return this.tell(c, { t: 'notice', code: 'full' }); if (c.room && c.room !== r) this.quit(c); const old = r.seats[i]; if (old?.c && old.c !== c) { this.free(old.c); old.c.room = null; this.tell(old.c, { t: 'notice', code: 'moved' }); }
    this.free(c); r.seats[i] = { id: c.id, c, s: 0, wins: old?.id === c.id ? old.wins : 0 }; r.seats[i].profile = c.profile; c.room = r; this.stop(r); this.show(r);
  }
  seat(c) { return c.room?.seats.find((s) => s?.c === c); }
  other(c) { return c.room?.seats.find((s) => s && s.c !== c); }
  /** Left on purpose: the chair is free. */
  quit(c) { const r = c.room, i = r ? r.seats.indexOf(this.seat(c)) : -1; c.room = null; if (i < 0) return; r.seats[i] = null; this.stop(r); if (!r.seats[0] && !r.seats[1]) this.all.delete(r.code); else this.show(r); }
  /** Lost the line: the chair is kept. */
  drop(c) { const r = c.room, s = this.seat(c); c.room = null; if (!s) return; s.c = null; s.s = 0; this.stop(r); this.show(r); }
  set(c, game, song) { const r = c.room; if (!r || r.go || c.match) return; if (game !== undefined) r.game = game; if (song !== undefined) r.song = song; for (const s of r.seats) if (s?.s === 2) s.s = 0; this.show(r); }
  /** 0 not ready, 1 setting up, 2 ready. Two readies start the countdown; changing your mind stops it. */
  ready(c, s) {
    const r = c.room, me = this.seat(c); if (!me || c.match || ![0, 1, 2].includes(s) || me.s === s) return; me.s = s; this.stop(r);
    if (r.seats.every((x) => x?.c && x.s === 2)) { r.goAt = Date.now() + COUNT; r.go = setTimeout(() => { r.go = null; const [a, b] = r.seats; if (!a?.c || !b?.c) return; a.s = b.s = 0; this.show(r); try { this.begin(a.c, b.c, r); } catch (e) { console.error('room could not start', e); } }, COUNT); } this.show(r);
  }
  stop(r) { clearTimeout(r.go); r.go = null; }
  won(r, c) { const s = r.seats.find((x) => x?.c === c); if (s) s.wins++; this.show(r); }
  profile(c) { const s = this.seat(c); if (s) { s.profile = c.profile; this.show(c.room); } }
  show(r) { r.at = Date.now(); const all = r.seats.map((s) => s && { ...s.profile, here: !!s.c, s: s.s, wins: s.wins }); r.seats.forEach((s, i) => s?.c && this.tell(s.c, { t: 'room', code: r.code, game: r.game, song: r.song, me: i, all, friend: !!r.seats[1 - i] && this.friend(s.id, r.seats[1 - i].id), go: r.go ? Math.max(0, r.goAt - Date.now()) : undefined })); }
  sweep(keep = KEEP) { const now = Date.now(); for (const [k, r] of this.all) if (!r.seats.some((s) => s?.c) && now - r.at > keep) { this.stop(r); this.all.delete(k); } }
}
