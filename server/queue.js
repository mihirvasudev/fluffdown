// Finding somebody to play with. First come, first served, except for whoever keeps walking out on people: they wait longer and longer, and stand behind everybody else.
// Only what somebody did themselves makes them wait. A script can take a new name for every exit, though, so two things look at the address, and neither locks anybody out, because a whole school or mobile network can share one:
//   order       new names from an address whose new names keep walking out are chosen last, but at once if nobody else is there.
//   protection  somebody who was just walked out on does not get the next new name from that same address, unless it has stood in line for TRUST ms. Everybody else meets them at once.
// "New" is over once they have really played a match to its end, against a person from another address: a robot, or two names of one script, would vouch for anybody. Everything here lives in memory only and is forgotten after a few minutes (that they once played one: after an hour).
import { Once } from './ticket.js';
export const SOON = 20000, FORGET = 10 * 60000; // walking out this soon after the real start spoils it for the other one; and how long that is remembered
const GLIMPSE = 3000, LOAD = 15000, ASLEEP = 10000; // so long anybody may still be loading before a rival may give up on them; that is enough for loading, in one match; and a rival who has not moved so long after the start is not playing
export const TRUST = 3000; const HURT = 60000; // how long being walked out on makes you careful
const TICK = 100, WORK = 10000; // in every tenth of a second, each game may compare so many pairs of people: a hundred arrivals in a line of a hundred
/** How often somebody walked out. The first few are free, because lines drop and doorbells ring. After that every one doubles the wait. */
class Strikes {
  constructor(free, first, most, now) { Object.assign(this, { free, first, most, now, m: new Map() }); }
  get(k) { const s = this.m.get(k); if (s && this.now() - s.at > FORGET) { this.m.delete(k); return; } return s; }
  pause(s) { return s && s.n > this.free ? Math.min(this.most, this.first * 2 ** Math.min(20, s.n - this.free - 1)) : 0; }
  add(k) { const s = this.get(k) || { n: 0, next: 0 }; s.n++; s.at = this.now(); s.next = Math.max(s.next, s.at + this.pause(s)); this.m.delete(k); this.m.set(k, s); for (const [o, x] of this.m) { if (s.at - x.at <= FORGET && this.m.size <= 50000) break; this.m.delete(o); } }
  /** They played one to the end: that makes up for one. */
  good(k) { const s = this.get(k); if (s && --s.n <= 0) this.m.delete(k); }
  wait(k) { return Math.max(0, (this.get(k)?.next || 0) - this.now()); }
  bad(k) { return this.pause(this.get(k)) > 0; }
}
export class Queue {
  /** ok(a, b): may these two meet? pair(a, b, game) starts their match. */
  constructor({ games, ok, pair, now = Date.now }) { Object.assign(this, { ok, pair, now, timers: {}, at: {} }); this.work = Object.fromEntries(games.map((g) => [g, { at: now(), left: WORK }])); this.all = Object.fromEntries(games.map((g) => [g, []])); this.who = new Strikes(2, 5000, 120000, now); this.from = new Strikes(2, 1, 1, now); this.known = new Once(60 * 60000); }
  waits(c) { return Object.values(this.all).some((l) => l.includes(c)); }
  wait(c) { return this.who.wait(c.id); }
  /** True if they were paired straight away. Asking again while waiting for the same game changes nothing. */
  put(c, game) { if (this.all[game].includes(c)) return false; c.inAt = c.due = this.now(); this.all[game].push(c); if (this.room(game, WORK / 2) && this.scan(c, game)) return true; this.again(game, c.due); return false; }
  take(c) { for (const g in this.all) if (this.all[g].includes(c)) { this.all[g] = this.all[g].filter((x) => x !== c); c.stood = this.stood(c); } }
  stood(c) { return (c.stood || 0) + this.now() - (c.inAt ?? this.now()); }
  fresh(c) { return !this.known.has(c.id, this.now()); }
  /** How long until a may meet b, as far as a has reason to be careful. */
  shy(a, b) { return this.now() - (a.hurt?.get(b.net) ?? -1e15) < HURT && this.fresh(b) ? Math.max(0, TRUST - this.stood(b)) : 0; }
  /** Who is chosen last. */
  rank(c) { return this.who.bad(c.id) ? 2 : this.from.bad(c.net) && this.fresh(c) ? 1 : 0; }
  /** Compares c, and only c, with everybody who waits for the same game: whoever has waited longest among those chosen first gets them. If nobody may meet them yet, c.due is when that may change.
      So whoever has been compared needs no second look before their due, however many others come and go: a newcomer is compared with them. That keeps it at one walk along the line for each arrival. */
  scan(c, game) {
    const t = this.now(), l = this.all[game], mine = this.wait(c); c.due = Infinity; if (mine) { c.due = t + mine; return false; } this.work[game].left -= l.length; // whoever has to wait is not compared, so costs nothing
    let best = null, top = 3, soon = Infinity; const young = this.fresh(c) ? Math.max(0, TRUST - this.stood(c)) : 0;
    for (const x of l) {
      if (x === c) continue; const w = Math.max(this.wait(x), young && x.hurt ? this.shy(x, c) : 0, c.hurt ? this.shy(c, x) : 0); if (w) { soon = Math.min(soon, w); continue; }
      const r = this.rank(x); if (r < top && this.ok(x, c)) { best = x; top = r; if (!r) break; }
    }
    if (!best) { c.due = t + soon; return false; } this.take(best); this.take(c); best.met = c.met = t; this.pair(best, c, game); return true;
  }
  /** Is there time left for comparing? Only so much of it in every TICK for each game, whatever a thousand lines may ask for. An ordinary evening never gets near it.
      keep: whoever has just come leaves half of it to those who are due already, or a crowd that comes and goes could take every turn from them. */
  room(game, keep = 0) { const w = this.work[game], t = this.now(); if (t - w.at >= TICK || t < w.at) { w.at = t; w.left = WORK; } return w.left > keep; }
  /** Compares everybody who is due: those chosen first before the others, then whoever has been due longest. Who does not get their turn has it next time. */
  look(game) {
    const t = this.now(); let next = Infinity; const l = this.all[game].filter((c) => (c.due ?? 0) <= t).map((c) => ({ c, r: this.rank(c), due: c.due ?? 0 })).sort((a, b) => a.r - b.r || a.due - b.due);
    for (const { c } of l) { if (!this.room(game)) break; if (this.all[game].includes(c)) this.scan(c, game); }
    clearTimeout(this.timers[game]); this.timers[game] = null; for (const c of this.all[game]) next = Math.min(next, c.due ?? 0); this.again(game, next);
  }
  /** Look again when somebody is due, unless that is planned already. */
  again(game, due) {
    if (due === Infinity || (this.timers[game] && this.at[game] <= due)) return; const t = this.now(); clearTimeout(this.timers[game]); this.at[game] = due; this.timers[game] = setTimeout(() => this.look(game), due <= t ? TICK : due - t + 20); this.timers[game].unref?.();
  }
  /** c walks out of a match that began in here, r stays behind. at: when it really started, if it did. did: how far c and r got (0 still loading, 1 ready, 2 has played).
      It counts against whoever never got ready, and against whoever leaves somebody who is there. Giving up on a rival who does nothing, or whose line is broken (free), costs nothing. */
  left(c, r, { at = 0, did: [me, other], free = false }) {
    const since = c.met, t = this.now(); if (!since) return; c.met = r.met = 0; if (!other && t - since >= LOAD) this.who.add(r.id); // only this match counts: a slow phone is not to blame when one rival after another gives up on it
    const dead = free || (other ? other === 1 && at && t - at >= ASLEEP : t - since >= GLIMPSE), soon = t - (at || t) < SOON; if (!dead && soon && c.net) (r.hurt ||= new Map()).set(c.net, t);
    if (!me || (!dead && soon)) { this.who.add(c.id); if (c.net && this.fresh(c)) this.from.add(c.net); }
  }
  /** The match was played to the end. real: they did something in it, and their rival was a person from elsewhere. */
  played(c, real) { if (real) this.known.use(c.id, this.now()); if (!c.met) return; c.met = 0; this.who.good(c.id); }
}
/** "Want to play?" One open question for each pair, wherever they walk meanwhile, and no answer means no for a minute, just like a real no. Kept by person, so a page that is opened again changes nothing. */
export class Asks {
  constructor({ now = Date.now, open = 20000, rest = 60000, crowd = 15 } = {}) { Object.assign(this, { now, open, rest, crowd, m: new Map() }); } // crowd: everybody else in a full square may ask the same person, also when they are one school class
  key(a, b) { return `${a.id} ${b.id}`; }
  get(a, b) { const q = this.m.get(this.key(a, b)); return q && this.now() < q.till ? q : null; }
  sweep() { const t = this.now(); for (const [k, q] of this.m) if (t >= q.till) this.m.delete(k); }
  /** 'new': pass it on. 'open': they already have it on their screen. 'later': they have not answered. 'no': they said no. what.to: which page of theirs it is shown on, if that can change. */
  ask(a, b, what) {
    const t = this.now(), k = this.key(a, b), was = this.get(a, b), net = `${a.net} > ${b.id}`; if (was?.no) return 'no'; if (was && t - was.at >= this.open) return 'later'; if (was && was.to === what.to) return 'open';
    if (was) { Object.assign(was, what, { at: t, till: t + this.open + this.rest, twice: true }); return 'new'; } // they walked out and in again, and their page has lost it
    let n = this.m.get(net); if (!n || t >= n.till) n = { n: 0, till: t + this.rest }; if (n.n >= this.crowd) return 'later'; n.n++; this.m.set(net, n); // nor may one connection ask the same person under a new name for ever
    this.m.set(k, { ...what, at: t, till: t + this.open + this.rest }); if (this.m.size > 5000) this.sweep(); return 'new';
  }
  /** b answers a. What was asked, or null if there is no such question (any more). If it was shown twice, a no may come from the one they never saw, so a yes still counts. */
  answer(a, b, yes) { const q = this.get(a, b), t = this.now(); if (!q || (q.no && !(yes && q.twice))) return null; const late = t - q.at >= this.open; if (!yes) this.no(a, b); else if (!late) this.m.delete(this.key(a, b)); return late ? null : q; }
  /** b said yes, but is still choosing how to play for the first time: once, 25 seconds more. */
  soon(a, b) { const q = this.get(a, b), t = this.now(); if (!q || q.no || q.held || t - q.at >= this.open) return false; q.held = true; q.at = t + 25000; q.till = q.at + this.open + this.rest; return true; }
  /** Not now: leave them alone for a minute. */
  no(a, b) { const t = this.now(), q = this.get(a, b); this.m.set(this.key(a, b), Object.assign(q || { at: t }, { no: true, till: t + this.rest })); }
  /** They are playing together: whatever they asked each other is settled. */
  clear(a, b) { this.m.delete(this.key(a, b)); this.m.delete(this.key(b, a)); }
  /** Who asked b under this number? They may have walked out and in again since, and have another one now. */
  from(b, me) { for (const [k, q] of this.m) if (q.me === me && k.endsWith(` ${b.id}`)) return k.split(' ')[0]; }
}
