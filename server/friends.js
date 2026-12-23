// Friends. Both people have to agree, nobody types a word, and the only handle anyone ever gets is a friend code made from our own word list.
import { randomInt } from 'node:crypto';
import { NOUN } from '../shared/catalog.js';
import { tidy } from './rooms.js';
export const MAX_FRIENDS = 100, MAX_ASKS = 20;
const DAY = 864e5;
export class Friends {
  /** find(id) gives that person's open connection, or nothing. */
  constructor({ store, tell, find, blocked, invite }) { Object.assign(this, { store, tell, find, blocked, invite }); this.index(); }
  get all() { return (this.store.d.people ||= {}); }
  index() { this.codes = new Map(Object.entries(this.all).map(([id, p]) => [p.code, id])); }
  /** Everyone gets a code the first time they need one, and keeps it. */
  me(c) { let p = this.all[c.id]; if (p) return p; let code; do code = `${NOUN[randomInt(NOUN.length)]}-${NOUN[randomInt(NOUN.length)]}-${randomInt(1000, 10000)}`.toUpperCase(); while (this.codes.has(code)); this.codes.set(code, c.id); const profile = c.profile; this.store.change((d) => { (d.people ||= {})[c.id] ||= { code, p: profile, f: [], q: [], at: Date.now() }; }); return this.all[c.id]; }
  seen(c) { const p = this.all[c.id], now = Date.now(); if (!p || (JSON.stringify(p.p) === JSON.stringify(c.profile) && now - p.at < DAY)) return; const profile = c.profile; this.store.change((d) => { const q = d.people?.[c.id]; if (q) { q.p = profile; q.at = now; } }); }
  are(a, b) { return !!this.all[a]?.f.includes(b); }
  card(id) { const p = this.all[id], c = this.find(id); return p && { code: p.code, ...p.p, on: !c ? '' : c.match && !c.match.over ? 'playing' : 'here' }; }
  list(c) { const p = this.me(c), rank = { here: 0, playing: 1, '': 2 }, cards = (l) => l.map((id) => this.card(id)).filter(Boolean); return { t: 'friends', code: p.code, list: cards(p.f).sort((a, b) => rank[a.on] - rank[b.on]), asks: cards(p.q) }; }
  /** Send the list if it has changed since last time. */
  push(c, force) { if (!c?.id) return; const m = this.list(c), k = JSON.stringify(m); if (k === c.bookWas && !force) return; c.bookWas = k; this.tell(c, m); }
  both(a, b) { for (const id of [a, b]) this.push(this.find(id), true); }
  ask(c, id) {
    const say = (state) => this.tell(c, { t: 'friended', state }), p = this.me(c); if (!id || id === c.id) return say(id ? 'self' : 'nocode'); if (this.are(c.id, id)) return say('already'); if (this.blocked(c, { id })) return say('nocode');
    if (!this.all[id]) { const o = this.find(id); if (!o) return say('nocode'); this.me(o); } const q = this.all[id]; if (p.f.length >= MAX_FRIENDS || q.f.length >= MAX_FRIENDS) return say('full');
    if (p.q.includes(id)) return this.accept(c, q.code, true); if (q.q.includes(c.id)) return say('sent'); if (q.q.length >= MAX_ASKS) return say('full'); this.store.change((d) => { const x = d.people?.[id]; if (x && !x.q.includes(c.id)) x.q.push(c.id); }); say('sent');
    const o = this.find(id); if (o) { this.push(o, true); this.tell(o, { t: 'wants', from: this.card(c.id) }); }
  }
  byCode(c, raw) { this.ask(c, this.codes.get(tidy(raw))); }
  accept(c, raw, yes) {
    const id = this.codes.get(tidy(raw)), p = this.me(c); if (!id || !p.q.includes(id)) return; const me = c.id, ok = yes && p.f.length < MAX_FRIENDS && this.all[id].f.length < MAX_FRIENDS;
    this.store.change((d) => { const a = d.people?.[me], b = d.people?.[id]; if (!a || !b) return; a.q = a.q.filter((x) => x !== id); if (!ok) return; b.q = b.q.filter((x) => x !== me); if (!a.f.includes(id)) a.f.push(id); if (!b.f.includes(me)) b.f.push(me); });
    this.push(c, true); if (ok) { this.made?.(c); this.tell(c, { t: 'friended', state: 'now', name: this.all[id].p.name }); const o = this.find(id); this.push(o, true); this.tell(o, { t: 'friended', state: 'now', name: p.p.name }); }
  }
  part(a, b) { if (!this.all[a] && !this.all[b]) return; this.store.change((d) => { for (const [x, y] of [[a, b], [b, a]]) { const p = d.people?.[x]; if (p) { p.f = p.f.filter((i) => i !== y); p.q = p.q.filter((i) => i !== y); } } }); }
  remove(c, raw) { const id = this.codes.get(tidy(raw)); if (!id || !this.are(c.id, id)) return; this.part(c.id, id); this.both(c.id, id); }
  /** One tap: opens your room if you have none, and asks them in wherever they are. */
  call(c, raw, game) {
    const id = this.codes.get(tidy(raw)), no = (why) => this.tell(c, { t: 'called', state: why }); if (!id || !this.are(c.id, id)) return no('nocode'); const o = this.find(id); if (!o) return no('away'); if (Date.now() - (c.calledAt || 0) < 1500) return; c.calledAt = Date.now();
    const code = this.invite(c, game); if (!code) return; this.tell(o, { t: 'invited', from: this.card(c.id), room: code, game: c.room.game }); no(o.match && !o.match.over ? 'playing' : 'sent');
  }
  nope(c, raw) { const id = this.codes.get(tidy(raw)); if (id && this.are(c.id, id)) this.tell(this.find(id), { t: 'called', state: 'no', name: c.profile.name }); }
}
