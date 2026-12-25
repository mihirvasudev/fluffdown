// Whose home is whose, and who is on which island right now. The rules are in shared/garden.js, what happens on an island in shared/isle.js, the disk in homes.js; this file joins them to the people on the line.
import { AWAY, absorb, breeze, fresh, holds, match, outside, ringed, ripe, settle, tuft, worth } from '../shared/garden.js';
import { Isle } from '../shared/isle.js';
import { gain } from '../shared/ring.js';
import { DOOR } from '../shared/town.js';
import { isKey, lock } from './homes.js';
import { tidy } from './rooms.js';
const HANDS = 50000, DAY = 864e5, AGAIN = 3600000, ASK = 60000, SLOW = 5000, GREET = 600000;
/** Said to the page when a home could not be deleted from the disk at once: it is closed, and we go on trying. */
const LATER = { t: 'nohome', ok: false, later: 1 };
export class Isles {
  /** clients(): everybody on the line. free(c): out of the match, the room and the square. slow(c): too much coming and going? count(what, c): for the daily totals. */
  constructor({ homes, friends, tell, blocked, clients, free, slow, count, now = Date.now }) { Object.assign(this, { homes, friends, tell, blocked, clients, free, slow, count, now, open: new Map(), wet: new Map() }); homes.heal = (h) => this.heal(h);
    /** What everybody holds, by their scrambled number, in memory: { home, eyes, at, been }. home is their garden: one of server/homes.js if it is kept, else only here, and forgotten a day after the last visit. been: they have set foot on it. So a broken line costs nothing, and coming back does not bring a new first seed. */
    this.hands = new Map(); }
  hand(c) {
    let e = this.hands.get(c.id); this.hands.delete(c.id); e ||= { home: fresh() }; const k = c.lock && this.find(c); if (k && k !== e.home) this.adopt(c, e, k); if (k) this.homes.seen(k, c.id);
    e.at = this.now(); this.hands.set(c.id, e); if (this.hands.size > HANDS) this.hands.delete(this.hands.keys().next().value); return e;
  }
  /** The kept home of this line. If it has a secret that nobody here knows, the disk is asked again now and then: the server before us may still have been writing. fresh: they have only just come, so what we know may be a moment old, too. */
  find(c, fresh) { const h = this.homes.get(c.lock), t = this.now(); if ((h && !fresh) || c.looks > 9 || t - (c.lookAt ?? -1e12) < 2500) return h; c.lookAt = t; c.looks = (c.looks || 0) + 1; const l = c.lock, k = this.homes.look(l); this.homes.reading(l)?.then(() => { if (c.lock === l && c.ws?.readyState !== 3) { this.hand(c); this.keep(c); if (c.square) this.gate(c); } }); return k; }
  home(c) { return this.hand(c).home; }
  /** Their kept home has been found. Whatever they had already done without it goes in there. */
  adopt(c, e, k) { const d = e.home; e.home = k; if (!this.homes.has(d) && worth(d)) { const copy = structuredClone(d); this.homes.change(k, (h) => absorb(h, copy)); } this.bag(c, k); if (c.land?.home === d) { this.exit(c); setImmediate(() => { if (c.ws?.readyState !== 3 && !c.land && !c.square) this.enter(c, {}, true); }); } } // they stand on an island that was only for now: out of the door once more, on the real one
  /** The square holds on to the seeds of a home. */
  bag(c, h) { for (const o of this.clients()) if (o.id === c.id && o.me) { o.me.seeds = h.seeds; if (o.knows) this.tell(o, { t: 'bag', seeds: { ...h.seeds }, fluff: h.fluff }); } }
  /** isle: 1, this page knows the island. h: the secret of its home, if it has one. The secret itself is forgotten here at once. */
  hello(c, m) { if (m.isle === 1) c.knows = true; if (m.h !== undefined) this.key(c, m.h); else if (c.lock) this.hand(c); }
  key(c, k) { if (!isKey(k)) return; const l = lock(k); if (c.lock && c.lock !== l && this.homes.get(c.lock) !== null) return; c.lock = l; c.lookAt = undefined; this.find(c, true); this.hand(c); this.keep(c); }
  /** Is there something worth keeping that is not kept yet? Then ask the page for a secret, or use the one it has. */
  keep(c) {
    if (!c.knows) return; const h = this.home(c), t = this.now(); if (this.homes.has(h) || !worth(h) || (c.lock && (this.homes.erasing(c.lock) || this.homes.reading(c.lock)))) return; if (!c.lock) { if (t - (c.keyAt ?? -1e12) >= ASK) { c.keyAt = t; this.tell(c, { t: 'key' }); } return; }
    if (t < (c.makeAt || 0)) return; const r = this.homes.make(c.lock, h, c.id, c.net); if (r !== true) c.makeAt = t + ASK; else this.count('home', c); this.tell(c, { t: 'kept', ok: r === true });
  }
  /** What the purple door in the square shows: is something new behind it, is something ripe, is a friend in there right now? It never calls anybody back; but who is there at this moment is said once (hi), and again for the same friend after ten minutes at the earliest. */
  gate(c) { if (!c.knows) return; const { home: h, been } = this.hand(c); this.tell(c, { t: 'gate', kept: this.homes.has(h), ...outside(h, this.now(), been), ...this.caller(c, h) }); }
  caller(c, h) { const p = [...(this.open.get(h)?.who.values() || [])].filter((x) => !x.host).at(-1); if (!p) return {}; const t = this.now(), l = (c.greets ||= new Map()), hi = !(t - l.get(p.key) < GREET), { name, country, look } = p.profile; if (hi && c.square) l.set(p.key, t); return { guest: { name, country, look, ...(hi ? { hi: 1 } : {}) } }; }
  /** Somebody has come to this home or left it, and its owner is out in the square. */
  ring(owner) { for (const o of this.clients()) if (o.id === owner && o.square) this.gate(o); }
  // ---------- what the square and the matches bring ----------
  /** The square has taken the seed out of the hand already, so that is only written down here. */
  planted(c, k, g) { const h = this.home(c), t = this.now(); this.homes.did(h, (x) => { x.seeds[k] = Math.max(0, (x.seeds[k] || 0) - 1); }); const e = this.homes.change(h, (x) => ringed(x, t, g)); this.live(h, e); if (e.length && c.knows) { this.tell(c, { t: 'came', g }); this.gate(c); } this.keep(c); }
  tipped(c, k) { this.homes.did(this.home(c), (x) => { gain(x.seeds, k); }); }
  /** A sleeper has sneezed: a fluff for everybody who planted. */
  fluffed(c) { const h = this.home(c), most = holds(this.homes.has(h)); let ok; this.homes.change(h, (x) => { ok = tuft(x, most); }); if (ok && c.knows) this.tell(c, { t: 'fluff', n: h.fluff }); this.live(h, []); }
  /** The end of a match: a seed, and everything at home has grown a step. */
  won(c, k) { const h = this.home(c), most = holds(this.homes.has(h)), t = this.now(); let got; const e = this.homes.change(h, (x) => { const l = match(x, t); got = gain(x.seeds, k, most); return l; }); this.live(h, e); return { t: 'seed', k, n: h.seeds[k], ...(got ? {} : { full: 1 }), ...(e[0].n.length ? { grew: e[0].n.length } : {}), ...(h.pots.some(ripe) ? { ripe: h.pots.filter(ripe).length } : {}) }; }
  live(h, e) { const r = this.open.get(h); if (r && e) r.tell(e); }
  // ---------- on the island ----------
  /** The home of this person, if there is anything to see. */
  homeOf(id) { const h = this.hands.get(id)?.home; return h && (this.homes.has(h) || worth(h)) ? h : this.homes.of(id); }
  /** To your own island, or with a friend's code to theirs. Whoever is not a friend hears the same as whoever makes a code up. again: it is the server that asks, not the page. */
  enter(c, m, again = false) {
    const no = (why) => this.tell(c, { t: 'away', why }), t = this.now(); if (!c.knows) return; const id = m.code === undefined ? c.id : typeof m.code === 'string' ? this.friends.codes.get(tidy(m.code)) : null, mine = id === c.id;
    const wait = mine && !again && c.lock && this.homes.reading(c.lock); if (wait) return void Promise.race([wait, new Promise((r) => setTimeout(r, 1500))]).then(() => { if (c.ws?.readyState !== 3) this.enter(c, m, true); }); // their home is being read this very moment
    if (mine && c.lock) { const e = this.hand(c); if (!e.been && !this.homes.has(e.home) && this.homes.get(c.lock) === undefined) return no('later'); } // they may have an island, but the disk does not say: better a door that is stuck than a home that looks empty
    if (c.land && c.land.owner === id && t - c.landAt < 1000) return this.tell(c, c.land.picture(c.lander)); if (!again && this.slow(c)) return; if (!id || (!mine && !this.friends.are(c.id, id))) return no('no'); const h = mine ? this.home(c) : this.homeOf(id); if (!h) return no('nohome');
    const old = [...(this.open.get(h)?.who.values() || [])].filter((p) => p.c.id === c.id), room = this.open.get(h); if (!mine && room) { if ([...room.who.values()].some((p) => p.c.id !== id && this.blocked(p.c, c))) return no('full'); if (!old.length && [...room.who.values()].filter((p) => !p.host).length >= 4) return no('full'); }
    this.free(c); for (const p of old) if (p.c !== c) this.exit(p.c, 'moved'); // the same person in a second window: the newer one counts
    const r = this.room(h, id); if (mine) { this.hand(c).been = true; this.homes.change(h, (x) => { settle(x, t); breeze(x, t); }); } else if (!r.host && h.at && t - h.at >= AWAY) this.homes.change(h, (x) => { settle(x, t); });
    const p = r.join(c.profile, (x) => this.tell(c, x), { host: mine, key: c.id }); p.c = c; c.land = r; c.lander = p; c.landAt = t; this.count(mine ? 'isle' : 'guest', c); if (r.who.size > 1 && mine) r.tell([]); if (!mine) this.ring(id); this.keep(c); // the guests see what the break has done, too
  }
  room(h, id) {
    let r = this.open.get(h); if (r) { r.owner = id; return r; } const faces = (l) => l.map((n) => { if (n.e !== 'guest') return n; const p = this.friends.are(r.owner, n.who) && this.friends.all[n.who]?.p; return p ? { e: 'guest', n: n.n, from: { name: p.name, country: p.country, look: p.look } } : null; }).filter(Boolean), of = [...this.clients()].find((o) => o.id === id)?.profile || this.friends.all[id]?.p;
    r = new Isle({ home: h, of: of && { name: of.name, country: of.country, look: of.look }, now: this.now, change: (fn) => this.homes.change(h, fn), kept: () => this.homes.has(h), names: faces, note: (k, p) => this.count(k, p.c), may: (p, done) => { const m = this.wet.get(h) || new Map(); if (done) this.wet.set(h, m); if (done) { m.delete(p.key); m.set(p.key, this.now()); if (m.size > 200) m.delete(m.keys().next().value); } return this.now() - (m.get(p.key) ?? -1e12) >= AGAIN; } }); r.owner = id; this.open.set(h, r); return r;
  }
  /** Off the island. why: it was not their own idea, so the page has to be told that it stands nowhere now. */
  exit(c, why) { const r = c.land, p = c.lander; if (!r) return; c.land = c.lander = null; c.spot = [...DOOR.stand]; r.leave(p); const t = this.now(); if (p.host) this.homes.change(r.home, (h) => { h.at = t; }); if (!r.who.size && this.open.get(r.home) === r) this.open.delete(r.home); if (!p.host) this.ring(r.owner); if (why) this.tell(c, { t: 'away', why, out: true }); }
  /** Somebody wants something done in the garden. A quick child is fine, a machine gun is not. */
  deed(c, i, fn) { const r = c.land, p = c.lander; if (!r) return; const t = this.now(); p.left = Math.min(10, (p.left ?? 10) + (t - (p.leftAt ?? t)) / 200); p.leftAt = t; if (p.left < 1) return r.done(p, 'slow', Number.isInteger(i) ? i : undefined); p.left--; if (fn(r, p)) this.keep(c); }
  /** These two are not friends any more, or one has blocked the other. */
  part(a, b) { for (const c of [...this.clients()]) if (c.land && ((c.id === a && c.land.owner === b) || (c.id === b && c.land.owner === a))) this.exit(c, 'gone'); }
  // ---------- the end of a home ----------
  /** Delete my home. The answer comes when it is off the disk. It goes by the secret and not by what we know: a home that only the disk has is deleted just the same. If that takes too long the page hears so, and keeps its secret until it is really done. */
  async nohome(c, m) {
    if (m.sure !== true) return; const t = this.now(); if (c.erasing || t - (c.byeAt ?? -1e12) < 3000) return this.tell(c, LATER); c.byeAt = t; /* it walks through everybody who was here today, so not forty times a second */ const lock = c.lock, h = this.home(c); c.erasing = true; const slow = setTimeout(() => this.tell(c, LATER), SLOW), gone = lock ? this.homes.erase(lock) : this.homes.drop(h), all = this.forget(h, c); await gone; clearTimeout(slow);
    for (const o of this.clients()) if (lock && o.lock === lock) { o.lock = null; o.keyAt = o.makeAt = undefined; if (!all.includes(o)) all.push(o); } c.erasing = false; for (const o of all) if (o.knows) this.tell(o, { t: 'nohome', ok: true });
  }
  /** This home is no more: everybody off it, and its owner begins again, with nothing. Returns all windows of the owner. */
  forget(h, me) { const r = this.open.get(h), all = []; for (const p of r ? [...r.who.values()] : []) this.exit(p.c, 'gone'); this.open.delete(h); this.wet.delete(h); for (const [id, e] of this.hands) if (e.home === h) { e.home = fresh(); for (const o of this.clients()) if (o.id === id) { o.lock = null; o.keyAt = o.makeAt = undefined; all.push(o); if (o.me) this.bag(o, e.home); this.gate(o); } } if (me && !all.includes(me)) all.push(me); return all; }
  /** A home was changed by the other server while a new version was starting, or deleted there. */
  heal(h) { if (this.homes.has(h)) return this.live(h, []); for (const o of this.forget(h)) if (o.knows) this.tell(o, { t: 'nohome', ok: true }); }
  sweep() { const t = this.now(); for (const [h, m] of this.wet) { for (const [k, at] of m) if (t - at >= AGAIN) m.delete(k); if (!m.size) this.wet.delete(h); } for (const [id, e] of this.hands) { if (t - e.at < DAY) break; this.hands.delete(id); } }
}
