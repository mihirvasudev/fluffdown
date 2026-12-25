// Friends. Both people have to agree, nobody types a word, and the only handle anyone ever gets is a friend code made from our own word list.
import { randomInt } from 'node:crypto';
import { NOUN } from '../shared/catalog.js';
import { tidy } from './rooms.js';
import { Asks } from './queue.js';
export const MAX_FRIENDS = 100, MAX_ASKS = 20, NEW_A_DAY = 1500; // new friend codes from one internet connection in a day: enough for a big school, or for everybody who shares an address of a phone company
const DAY = 864e5, NOBODY = Object.freeze({ code: '', p: null, f: [], q: [] });
export class Friends {
  /** find(id) gives that person's open connection, or nothing. taken(code): is it the code of a room? home(id): is there an island to visit? */
  constructor({ store, tell, find, blocked, invite, enter, taken = () => false, home = () => false, most = NEW_A_DAY }) { Object.assign(this, { store, tell, find, blocked, invite, enter, taken, home, most, fresh: new Map(), day: 0, rings: new Asks({ crowd: Infinity }) }); this.index(); }
  get all() { return (this.store.d.people ||= {}); }
  index() { this.codes = new Map(Object.entries(this.all).map(([id, p]) => [p.code, id])); }
  /** Counted in memory, by the scrambled address of the connection, and forgotten with the day. */
  room(net) { const d = Math.floor(Date.now() / DAY); if (d !== this.day) { this.day = d; this.fresh.clear(); } const n = this.fresh.get(net) || 0; if (n >= this.most) return false; this.fresh.set(net, n + 1); return true; }
  /** Everyone gets a code the first time they need one, and keeps it. If too many new ones came from one connection today, there is none until tomorrow. */
  me(c) { let p = this.all[c.id]; if (p) return p; if (!this.room(c.net)) return NOBODY; let code; do code = `${NOUN[randomInt(NOUN.length)]}-${NOUN[randomInt(NOUN.length)]}-${randomInt(1000, 10000)}`.toUpperCase(); while (this.codes.has(code) || this.taken(code)); this.codes.set(code, c.id); const profile = c.profile; this.store.change((d) => { (d.people ||= {})[c.id] ||= { code, p: profile, f: [], q: [], at: Date.now() }; }); return this.all[c.id]; }
  seen(c) { const p = this.all[c.id], now = Date.now(); if (!p || (JSON.stringify(p.p) === JSON.stringify(c.profile) && now - p.at < DAY)) return; const profile = c.profile; this.store.change((d) => { const q = d.people?.[c.id]; if (q) { q.p = profile; q.at = now; } }); }
  are(a, b) { return !!this.all[a]?.f.includes(b); }
  /** pals: they are friends already. Only then it says whether there is an island. */
  card(id, pals) { const p = this.all[id], c = this.find(id); return p && { code: p.code, ...p.p, on: !c ? '' : c.match && !c.match.over ? 'playing' : 'here', ...(pals && this.home(id) ? { isle: true } : {}) }; }
  list(c) { const p = this.me(c), rank = { here: 0, playing: 1, '': 2 }, cards = (l, pals) => l.map((id) => this.card(id, pals)).filter(Boolean); return { t: 'friends', code: p.code, list: cards(p.f, true).sort((a, b) => rank[a.on] - rank[b.on]), asks: cards(p.q) }; }
  /** Send the list if it has changed since last time. */
  push(c, force) { if (!c?.id) return; const m = this.list(c), k = JSON.stringify(m); if (k === c.bookWas && !force) return; c.bookWas = k; this.tell(c, m); }
  both(a, b) { for (const id of [a, b]) this.push(this.find(id), true); }
  ask(c, id) {
    const say = (state) => this.tell(c, { t: 'friended', state }), p = this.me(c); if (!id || id === c.id) return say(id ? 'self' : 'nocode'); if (this.are(c.id, id)) return say('already'); if (this.blocked(c, { id })) return say('nocode');
    if (!this.all[id]) { const o = this.find(id); if (!o) return say('nocode'); this.me(o); } const q = this.all[id]; if (!p.code || !q) return say('full'); if (p.f.length >= MAX_FRIENDS || q.f.length >= MAX_FRIENDS) return say('full');
    if (p.q.includes(id)) return this.accept(c, q.code, true); if (q.q.includes(c.id)) return say('sent'); if (q.q.length >= MAX_ASKS) return say('full'); this.store.change((d) => { const x = d.people?.[id]; if (x && !x.q.includes(c.id)) x.q.push(c.id); }); say('sent');
    const o = this.find(id); if (o) { this.push(o, true); this.tell(o, { t: 'wants', from: this.card(c.id) }); }
  }
  real(raw) { return this.codes.has(tidy(raw)); }
  byCode(c, raw) { this.ask(c, this.codes.get(tidy(raw))); }
  accept(c, raw, yes) {
    const id = this.codes.get(tidy(raw)), p = this.me(c); if (!id || !p.q.includes(id)) return; const me = c.id, ok = yes && p.f.length < MAX_FRIENDS && this.all[id].f.length < MAX_FRIENDS;
    this.store.change((d) => { const a = d.people?.[me], b = d.people?.[id]; if (!a || !b) return; a.q = a.q.filter((x) => x !== id); if (!ok) return; b.q = b.q.filter((x) => x !== me); if (!a.f.includes(id)) a.f.push(id); if (!b.f.includes(me)) b.f.push(me); });
    this.push(c, true); if (ok) { this.made?.(c); this.tell(c, { t: 'friended', state: 'now', name: this.all[id].p.name }); const o = this.find(id); this.push(o, true); this.tell(o, { t: 'friended', state: 'now', name: p.p.name }); }
  }
  part(a, b) { if (!this.all[a] && !this.all[b]) return; this.store.change((d) => { for (const [x, y] of [[a, b], [b, a]]) { const p = d.people?.[x]; if (p) { p.f = p.f.filter((i) => i !== y); p.q = p.q.filter((i) => i !== y); } } }); }
  remove(c, raw) { const id = this.codes.get(tidy(raw)); if (!id || !this.are(c.id, id)) return; this.part(c.id, id); this.both(c.id, id); }
  /** One tap: opens your room if you have none, and asks them in wherever they are. Tapping again and again rings only once, whatever the game or the room. */
  call(c, raw, game) {
    const id = this.codes.get(tidy(raw)), no = (why) => this.tell(c, { t: 'called', state: why }); if (!id || !this.are(c.id, id)) return no('nocode'); const o = this.find(id); if (!o) return no('away'); if (Date.now() - (c.calledAt || 0) < 1500) return; c.calledAt = Date.now();
    const back = this.rings.get(o, c); if (back && !back.no && o.room && o.room !== c.room && !o.match && o.room.seats.some((s) => !s || s.id === c.id)) { this.rings.m.delete(this.rings.key(o, c)); return this.enter(c, o.room.code); } // they have just called you: that is a yes, and one room for both
    const say = this.rings.ask(c, o, { to: o }), q = this.rings.get(c, o); if (say === 'no' || say === 'later') { if (c.room) q.now = c.room.code; return this.tell(c, { t: 'called', state: 'no', name: o.profile.name }); }
    const code = this.invite(c, game); if (!code) return void this.rings.m.delete(this.rings.key(c, o)); q.now = code; if (say === 'new') { q.room = code; this.tell(o, { t: 'invited', from: this.card(c.id), room: code, game: c.room.game }); } no(o.match && !o.match.over ? 'playing' : 'sent');
  }
  /** Someone comes in with this code. If it is from an invitation, it leads to where their friend is now, and that was a yes. */
  door(c, raw) {
    const code = tidy(raw); for (const id of this.all[c.id]?.f || []) { const q = this.rings.get({ id }, c); if (!q || (q.room !== code && q.now !== code)) continue; this.rings.m.delete(this.rings.key({ id }, c)); return this.find(id)?.room?.code || q.now; } return raw;
  }
  /** "Not now" holds for a minute. The friend hears it once, and only if they are really waiting for an answer. */
  nope(c, raw) { const id = this.codes.get(tidy(raw)), o = id && this.are(c.id, id) && this.find(id); if (!o) return; const q = this.rings.get(o, c); if (q?.no) return; this.rings.no(o, c); if (q) this.tell(o, { t: 'called', state: 'no', name: c.profile.name }); }
}
