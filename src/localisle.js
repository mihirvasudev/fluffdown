import { AWAY, breeze, fresh, holds, match, outside, ringed, ripe, settle, tuft } from '../shared/garden.js';
import { Isle } from '../shared/isle.js';
import { gain } from '../shared/ring.js';
import { DOOR } from '../shared/town.js';
/** Your hand, your garden and your island when there is no server: the same rules and the very same messages, only that nothing is kept when the page is closed.
    On this computer ?isle=demo starts with a full bag and half a home and never asks the server, ?isle=new with nothing, ?isle=friend lets you visit somebody who has everything. So every screen can be built and looked at without a server. */
const here = typeof location === 'undefined' ? null : location, DEMO = here && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(here.hostname) ? new URLSearchParams(here.search).get('isle') : null;
const PAL = { name: [3, 5, 12], country: 'nl', look: { species: 1, build: 1, c1: 4, c2: 2, pattern: 1, eyes: 1, hat: 0, face: 0, top: 2, c3: 3, legs: 1, c4: 5, back: 0, bare: true } };
/** Homes to look at. */
export function sample(kind) {
  const h = fresh(); if (kind === 'demo') Object.assign(h, { seeds: { dance: 3, tennis: 2, zombies: 1, fight: 4 }, fluff: 2, begun: true, pots: [{ l: ['tennis', 'tennis'], w: 2, n: 3, need: 3 }, { l: ['dance', 'fluff'], w: 1, n: 1, need: 3 }, { l: ['zombies'], w: 1, n: 0, need: 3 }, null], got: { 'jelly-armchair': 3, 'puddle-piano': 1, 'yawning-moon': 1, 'tuck-in-bed': 1, 'grumble-rug': 1 }, wear: { 'jelly-armchair': 1 }, news: [{ e: 'came', g: 'puddle-piano' }, { e: 'night', i: 1 }, { e: 'ripe', i: 0 }] });
  if (kind === 'friend') Object.assign(h, { begun: true, pots: [{ l: ['fight', 'fight'], w: 0, n: 1, need: 3 }, null, { l: ['dance', 'dance'], w: 2, n: 2, need: 3 }, { l: ['tennis'], w: 0, n: 0, need: 3 }], got: Object.fromEntries(['jelly-armchair', 'disco-lamp', 'puddle-piano', 'trampomelon', 'yawning-moon', 'fish-window', 'beach-ghost', 'tuck-in-bed', 'grumble-rug', 'hothead-toaster', 'cuckoo-chop', 'huffy-kettle'].map((g) => [g, 1])) }); return h;
}
export class LocalHome {
  /** kept(): does the server keep a home of this browser? */
  constructor(demo = DEMO, kept = () => false) { this.kept = kept; this.demo = ['demo', 'new', 'friend'].includes(demo) ? demo : null; this.home = sample(this.demo === 'demo' ? 'demo' : 'new'); this.isle = null; }
  /** Are we on our own island without a server right now? */
  get on() { return !!this.isle; }
  /** Coming out of the door, you stand in front of it. */
  spot() { const o = this.out; this.out = false; return o ? DOOR.stand : undefined; }
  /** Your real island is on the server, and that does not answer. It is safe there; an empty one in its place would look as if everything were lost. So the door is shut until the line is back, and nothing here grows meanwhile. */
  get shut() { return !this.demo && this.kept(); }
  /** last: what the server's own gate said last, for the lights on the little island. */
  gate(last) { return this.shut ? { t: 'gate', kept: true, things: last?.things || 0, ripe: 0, gift: null, fluff: 0, been: 1 } : { t: 'gate', kept: false, ...outside(this.home, Date.now(), this.been) }; }
  open(profile, hear) {
    this.close(); const now = Date.now(), pal = this.demo === 'friend', h = pal ? sample('friend') : this.home; settle(h, now); if (!pal) { this.been = true; breeze(h, now); } let wet = -1e12; this.isle = new Isle({ home: h, of: pal ? PAL : profile, may: (p, done) => { if (done) wet = Date.now(); return Date.now() - wet >= AWAY * 2; } });
    if (pal) { const o = this.isle.join(PAL, () => {}, { host: true, key: 'pal' }); this.T = setInterval(() => { const r = Math.random(); if (r < 0.5) this.isle?.walk(o, Math.random() * 6 - 3, 1.5 + Math.random() * 1.6); else if (r < 0.7) this.isle?.say(o, [0, 6, 9, 11][Math.floor(Math.random() * 4)]); else this.isle?.act(o, Math.floor(Math.random() * 3)); }, 2600); }
    this.me = this.isle.join(profile, (m) => queueMicrotask(() => this.isle && hear(structuredClone(m))), { host: !pal, key: 'me' });
  }
  /** What the page would have told the server. */
  send(m) { const r = this.isle, p = this.me; if (!r) return; if (m.t === 'walk') r.walk(p, m.x, m.z); if (m.t === 'say') r.say(p, m.i); if (m.t === 'act') r.act(p, m.i); if (m.t === 'touch') r.touch(p, m.at); if (m.t === 'sow') r.sow(p, m.i, m.l, m.w); if (m.t === 'water') r.water(p); if (m.t === 'pull') r.pull(p, m.i); if (m.t === 'coat') r.coat(p, m.g, m.n); }
  close() { clearInterval(this.T); if (!this.isle) return; this.isle.stop(); this.isle = null; this.home.at = Date.now(); this.out = true; }
  /** From the page's own square: see Isles in server/isles.js. */
  note(k, x, tell) { if (this.shut) return; const h = this.home, t = Date.now(); if (k === 'plant' && ringed(h, t, x.g).length) { tell({ t: 'came', g: x.g }); tell(this.gate()); } if (k === 'wake' && x.did && tuft(h, holds(false))) tell({ t: 'fluff', n: h.fluff }); }
  /** The end of a match without a server: its seed, and a step for the garden. null: there is no garden here to put it in. */
  won(k) { if (this.shut) return null; const h = this.home, [e] = match(h, Date.now()), got = gain(h.seeds, k), n = h.pots.filter(ripe).length; return { t: 'seed', k, n: h.seeds[k], ...(got ? {} : { full: 1 }), ...(e.n.length ? { grew: e.n.length } : {}), ...(n ? { ripe: n } : {}) }; }
}
