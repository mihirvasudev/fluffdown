/** Somebody's floating island while people are on it: who is there, where they stand, and what they do in the garden. Runs on the server, or in the page when there is no server (src/localisle.js). Nobody but the owner can change a home; a friend can water it. */
import { ACTS, SAY, SNOWBALL } from './town.js';
import { PLACES, help, pull, read, sow, view, water, wear } from './garden.js';
/** The same numbers as in src/island.js (test/garden.test.js compares them). Walls and furniture are the page's business: a page that walks through one only looks silly itself. */
export const RX = 4.35, RZ = 5.9, MIDZ = 0.35, STEP = 100, GUESTS = 4;
/** Where you appear: thrown out of the purple door on to the path, where you stand in front of none of your things. The owner first, then the guests. */
export const ARRIVE = [[0.25, 2], [-0.95, 1.2], [-1.6, 2.95], [1, 3], [-0.4, 3.05]];
/** The nearest spot on the grass, whatever somebody claims. */
export function onIsle(x, z) { x = Number.isFinite(x) ? x : ARRIVE[0][0]; z = Number.isFinite(z) ? z : ARRIVE[0][1]; const k = Math.hypot(x / (RX - 0.4), (z - MIDZ) / (RZ - 0.4)); return k > 1 ? [x / k, MIDZ + (z - MIDZ) / k] : [x, z]; }
const r2 = (v) => +v.toFixed(2);
export class Isle {
  /** home: the state of shared/garden.js. of: the profile of its owner. change(fn): do fn(home) and see that it is kept; returns what fn returns. kept(): is it stored? names(news): puts faces to the friends in the news. may(p): may this friend water now, or was that only just? note(what, p): something worth counting. */
  constructor({ home, of, now = Date.now, change = (fn) => fn(home), kept = () => false, names = (l) => l.filter((m) => m.e !== 'guest'), may = () => true, note = () => {} }) { Object.assign(this, { home, of, now, change, kept, names, may, note, who: new Map(), ids: 0, T: null }); }
  get host() { for (const p of this.who.values()) if (p.host) return p; return null; }
  card(p) { return { id: p.id, ...p.profile, x: r2(p.x), z: r2(p.z), ...(p.host ? { host: 1 } : {}) }; }
  all(m, but) { for (const p of this.who.values()) if (p !== but) p.send(m); }
  /** Everything there is to see, for one person. The news is read out once, to the owner. */
  picture(p) { const news = p.host && this.home.news.length ? this.names(this.change(read)) : []; return { t: 'isle', mine: p.host, you: p.id, of: this.of, all: [...this.who.values()].map((q) => this.card(q)), home: view(this.home, this.now(), p.host), news, kept: this.kept() }; }
  /** Null: no room for another guest. key: how to know them again. */
  join(profile, send, { host = false, key } = {}) {
    if (!host && [...this.who.values()].filter((p) => !p.host).length >= GUESTS) return null; if (host) this.of = profile; const taken = new Set([...this.who.values()].map((p) => p.spot)), spot = host ? 0 : [1, 2, 3, 4].find((i) => !taken.has(i)) ?? 1, [x, z] = ARRIVE[spot];
    const p = { id: ++this.ids, profile, send, host, key, spot, x, z, said: -1e9, acted: -1e9, touched: -1e9 }; this.who.set(p.id, p); this.all({ t: 'in', p: this.card(p) }, p); send(this.picture(p)); return p;
  }
  leave(p) { if (!this.who.delete(p.id)) return; this.all({ t: 'out', id: p.id }); if (!this.who.size) this.stop(); }
  stop() { clearTimeout(this.T); this.T = null; }
  /** Only the newest step counts, and the others hear it a tenth of a second later at most, so nobody can flood the island by tapping fast. */
  walk(p, x, z) { [p.x, p.z] = onIsle(x, z); p.turned = true; this.T ||= setTimeout(() => { this.T = null; for (const q of this.who.values()) if (q.turned) { q.turned = false; this.all({ t: 'walk', id: q.id, x: r2(q.x), z: r2(q.z) }, q); } }, STEP); }
  say(p, i) { const t = this.now(); if (!Number.isInteger(i) || !SAY[i] || t - p.said < 1200) return; p.said = t; this.all({ t: 'say', id: p.id, i }, p); }
  act(p, i) { const t = this.now(); if (!Number.isInteger(i) || !ACTS[i] || i === SNOWBALL || t - p.acted < 900) return; p.acted = t; this.all({ t: 'act', id: p.id, i }, p); }
  /** Somebody touches the thing at a place; every page works out the chain by itself. */
  touch(p, at) { const t = this.now(); if (!PLACES.includes(at) || !Object.hasOwn(view(this.home, t).things, at) || t - p.touched < 250) return; p.touched = t; this.all({ t: 'touch', id: p.id, at }, p); }
  // ---------- the garden ----------
  /** Something has changed: everybody hears what, and how the home looks now. by: who did it, 0 for nobody. */
  tell(e, by = 0) { const t = this.now(); for (const p of this.who.values()) p.send({ t: 'grow', id: by, e, home: view(this.home, t, p.host) }); }
  /** r is a list of events, or the word why not. A no goes only to whoever asked, together with how things really are. */
  done(p, r, i) { if (typeof r !== 'string') { this.tell(r, p.id); return r; } if (r !== 'odd') p.send({ t: 'nogrow', why: r, i, home: view(this.home, this.now(), p.host) }); return null; }
  sow(p, i, l, w) { if (!p.host) return null; const t = this.now(); return this.done(p, this.change((h) => sow(h, t, i, l, w)), i); }
  pull(p, i) { if (!p.host) return null; const t = this.now(), r = this.done(p, this.change((h) => pull(h, t, i)), i); if (r) this.note('pull', p); return r; }
  coat(p, g, n) { if (!p.host) return null; const t = this.now(); return this.done(p, this.change((h) => wear(h, t, g, n))); }
  /** The owner waters by the cloud, a friend once a visit. Whoever may not just now sprinkles for fun. */
  water(p) {
    const t = this.now(); if (p.host) return this.done(p, this.change((h) => water(h, t))); if (!this.may(p)) return this.done(p, [{ e: 'sprinkle', why: 'again' }]);
    const seen = !!this.host, r = this.done(p, this.change((h) => help(h, t, p.key, seen))); if (r[0].e === 'water') this.may(p, true); return r;
  }
}
