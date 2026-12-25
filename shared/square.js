import { ACTS, PLACES, RX, RZ, SAY, SNOWBALL, aimAt, bedside, hit, placeAt, roll, stand, step } from './town.js';
import { randomProfile, season } from './catalog.js';
import { ALONE, ARM, ARRIVE, EACH, FIRST, HUSH, LATE, LONG, NEXT, PAUSE, REST, SEEDS, SIBS, SOON, SPOTS, STAND, TIP, gain, plantAt, robotSeed, sibAt } from './ring.js';
/** One copy of the town square. Runs on the server, or in the page when offline. People are known only by a small number that means nothing elsewhere. */
export const ROOM = 22, LOCALS = 6, TICK = 100;
const pick = (a) => a[Math.floor(Math.random() * a.length)], REPLY = { 0: [0], 1: [4], 2: [4], 3: [4], 6: [11, 6], 7: [11], 8: [8], 10: [11], 12: [11], 15: [15], 16: [4], 17: [4], 18: [4] };
/** Where the robots stand while a sibling is awake: beside the face, never in front of it, and clear of the beds, the ice cart and the bouncy ring. */
export const SEATS = [[-4.4, 5.6], [4.4, 5.6], [-4.7, 3.4], [4.7, 3.4], [-5.2, 1.6], [5.2, 1.6]];
/** Where you arrive at Christmas: beside the tree, so that a phone, too, sees the tree and the purple door from the first moment on. */
export const SNOWY = [[1.3, 3], [5, 8]];
let ids = 0;
export class Square {
  /** note(what, person, more): something happened to a person: 'plant' (more: { k: the seed, g: what grew }), 'tip' (a seed found, { k }), or 'wake' for everybody who is there when a sibling wakes ({ did: how many they planted }). */
  constructor({ now = Date.now, solo = false, note = () => {} } = {}) {
    Object.assign(this, { now, solo, note }); this.who = new Map(); this.rest = true; this.news = []; this.eyes = 0; this.on = !season.xmas(); this.ball = { x: this.on ? 4.8 : 3.4, z: this.on ? 1.8 : 4.2, vx: 0, vz: 0 }; this.clear(); // the ball starts beside the beds, not in one
    for (let i = 0; i < LOCALS; i++) this.local();
  }
  get people() { return [...this.who.values()].filter((p) => !p.bot); }
  card(p) { return { id: p.id, ...p.profile, bot: p.bot || undefined, x: +p.x.toFixed(2), z: +p.z.toFixed(2), tx: +p.tx.toFixed(2), tz: +p.tz.toFixed(2), lolly: p.lolly || undefined }; }
  /** News for everybody but one. Whoever understands bundles (p.n is 1) hears it all together at the end of the step, the others at once. ring: news of the ring, which a page from before the ring (p.n is 0) never hears. */
  all(m, but, ring) { let pack = false; for (const p of this.who.values()) if (p !== but && p.send) { if (p.n === 1) pack = true; else if (!ring || p.n !== 0) p.send(m); } if (pack) this.news.push({ m, but }); }
  /** One message a step for each person, written out once for all of them; only whoever caused some of it gets a list of their own. p.from: what happened before they came is in their first picture already. */
  tell() {
    const l = this.news; if (!l.length) return; this.news = []; let m = null, text = ''; for (const p of this.who.values()) {
      if (p.n !== 1 || !p.send) continue; const from = p.from; p.from = 0; if (!from && !l.some((x) => x.but === p)) { m ||= { t: 'news', l: l.map((x) => x.m) }; p.send(m, (text ||= JSON.stringify(m))); continue; }
      const own = l.filter((x, i) => i >= from && x.but !== p).map((x) => x.m); if (own.length) p.send({ t: 'news', l: own });
    }
  }
  /** The whole square as it is now, for one person. */
  picture(p) { p.from = this.news.length; return { t: 'town', you: p.id, all: [...this.who.values()].map((q) => this.card(q)), ball: this.ball, ...(this.on && p.n !== 0 ? { ring: this.show(), seeds: { ...p.seeds }, did: this.did.get(p.key) || 0 } : {}) }; }
  put(profile, at, more) { const [x, z] = stand(...at), p = { id: ++ids, profile, x, z, tx: x, tz: z, said: 0, acted: 0, moved: 0, snowed: more.bot ? undefined : this.now(), ...more }; this.who.set(p.id, p); this.all({ t: 'in', p: this.card(p) }, p); return p; }
  local() { const at = pick(Object.values(PLACES)).at; return this.put(randomProfile(), [at[0] + Math.random() * 3 - 1.5, at[1] + Math.random() * 3 - 1.5], { bot: true, next: this.now() + 1000 + Math.random() * 5000 }); }
  /** n: 1 understands bundled news and the ring, 0 is a page from before both; left out (the page's own square): the ring, but every piece of news by itself.
      seeds: the hand of this person. It is used as it is, so it can outlive the square. key: how to know them again if they walk out and back in. */
  join(profile, send, at, { n, seeds = { dance: 1 }, key } = {}) {
    const [x, z] = this.on ? [ARRIVE.x, ARRIVE.z] : SNOWY, p = this.put(profile, at || this.room(x, z), { send, n, seeds, grew: -1e9, noAt: -1e9 }); p.key = key ?? p.id; send(this.picture(p));
    this.timer ||= setInterval(() => { try { this.tick(); } catch (err) { console.error('square step failed', err); try { this.tell(); } catch { this.news = []; } } }, TICK); this.last = this.now(); return p;
  }
  /** Of eight places in this strip the one with the most room round it, so that nobody lands inside somebody else. */
  room([x0, x1], [z0, z1]) {
    let best = null, far = -1; for (let i = 0; i < 8; i++) { const at = stand(x0 + Math.random() * (x1 - x0), z0 + Math.random() * (z1 - z0)); let d = 1e9; for (const q of this.who.values()) d = Math.min(d, Math.hypot(q.x - at[0], q.z - at[1]), Math.hypot(q.tx - at[0], q.tz - at[1])); if (d > far) { far = d; best = at; } } return best;
  }
  leave(p) { if (!this.who.delete(p.id)) return; this.all({ t: 'out', id: p.id }); if (!this.people.length) this.stop(); }
  stop() { clearInterval(this.timer); this.timer = null; this.news = []; }
  /** Only the newest step counts, and the others hear it on the next tick, so nobody can flood the square by tapping fast. */
  walk(p, x, z) { [p.tx, p.tz] = stand(+x, +z); p.turned = true; }
  tellWalk(p) { p.turned = false; const { id, x, z, tx, tz } = this.card(p); this.all({ t: 'walk', id, x, z, tx, tz }, p); }
  say(p, i) {
    const now = this.now(); if (!Number.isInteger(i) || !SAY[i] || now - p.said < 1200) return; p.said = now; this.all({ t: 'say', id: p.id, i }, p);
    if (p.bot || !REPLY[i]) return; const near = [...this.who.values()].filter((q) => q.bot && Math.hypot(q.x - p.x, q.z - p.z) < 5).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    if (near) { near.next = now + 4000; near.answer = { at: now + 900, i: pick(REPLY[i]) }; }
  }
  /** i is the number of an action, or [SNOWBALL, id] to throw one at somebody in particular. */
  act(p, i) {
    const now = this.now(), at = Array.isArray(i) && i[0] === SNOWBALL && Number.isInteger(i[1]) ? i[1] : undefined; if (at !== undefined) i = SNOWBALL;
    if (!Number.isInteger(i) || !ACTS[i] || now - p.acted < 900) return; p.acted = now; if (i === SNOWBALL) this.snow(p, aimAt(p, this.who.values(), now, at) || p, now); else this.all({ t: 'act', id: p.id, i }, p);
  }
  /** Its own kind of news, so a page from before the snow simply lets it pass. A robot that is hit by a person throws back now and then. */
  snow(p, q, now) { hit(p, q, now); this.all({ t: 'snow', id: p.id, to: q.id }, p); if (q.bot && !p.bot && !q.back && Math.random() < 0.55) q.back = { at: now + 1300 + Math.random() * 1200, to: p.id }; }
  lolly(p) { const at = this.now(); if (placeAt(p.x, p.z) !== 'lolly' || at - (p.fed || 0) < 600) return; p.fed = at; p.lolly = 1 + Math.floor(Math.random() * 3); this.all({ t: 'lolly', id: p.id, i: p.lolly }); }
  // ---------- the planting ring ---------- 'grow' until the seventh thing stands, 'eye' while a sibling is awake, then 'rest'. Only the square decides what grows where.
  /** Seven empty beds. ring: the things, kinds: the seeds they came from, order: the beds in the order of planting, full: when the sibling wakes, did: who planted how many. */
  clear() { Object.assign(this, { ring: Array(7).fill(null), kinds: Array(7).fill(null), order: [], did: new Map(), state: 'grow', until: 0, full: 0, robotAt: 0 }); for (const p of this.who.values()) p.job = p.tip = null; }
  /** s: who comes next, or who is awake now (then ms says for how long). left: ms until the next change, 0 if nothing is planned. Never a time of day. */
  show() { const t = this.now(), eye = this.state === 'eye', left = Math.max(0, Math.round((this.full && !eye ? this.full : this.until || t) - t)), s = sibAt(this.eyes + (this.state === 'rest' ? 1 : 0)); return { l: this.order.map((i) => [i, this.kinds[i], this.ring[i]]), eyes: this.eyes, s, state: this.state, left, ...(eye ? { ms: Math.max(0, SIBS[s].ms - left) } : {}) }; }
  /** At Christmas there is no ring at all: `off` takes the beds away on a page that is still open from November. */
  tellRing() { this.all(this.on ? { t: 'ring', ...this.show() } : { t: 'ring', off: 1 }, null, true); }
  /** Somebody wants to plant in bed `want`. The page only asks. Nonsense gets no answer; a wish that cannot be granted gets one `noplant`, at most three a second. */
  plant(p, want, kind) {
    if (!Number.isInteger(want) || !SPOTS[want] || !SEEDS.includes(kind) || p.n === 0) return; const now = this.now(), [x, z] = SPOTS[want], did = this.did.get(p.key) || 0;
    if (!this.on || this.state !== 'grow' || this.full || !(p.seeds[kind] > 0) || now - p.grew < PAUSE || Math.hypot(p.x - x, p.z - z) > (p.grown ? ARM : LONG) || did >= (this.people.length > 1 ? EACH : ALONE)) { if (now - p.noAt >= 330) { p.noAt = now; p.send?.({ t: 'noplant' }); } return; } // the very first one may come from further away: they may still be walking
    p.seeds[kind]--; p.grew = now; p.grown = true; this.did.set(p.key, did + 1); this.robotAt ||= now + (this.eyes ? FIRST : SOON[0]); p.tip = this.eyes || did + 1 >= ALONE ? null : { at: now + TIP, k: SEEDS[(SEEDS.indexOf(kind) + 1) % SEEDS.length] }; this.grow(p, want, kind); this.note('plant', p, { k: kind, g: this.ring[this.order.at(-1)] });
  }
  grow(p, want, kind) { const now = this.now(), r = plantAt(this.ring, want, kind, this.eyes); this.ring[r.spot] = r.thing; this.kinds[r.spot] = kind; this.order.push(r.spot); this.until = now + STAND; if (this.order.length === SPOTS.length) { this.full = now + HUSH; for (const q of this.who.values()) q.job = null; this.part(); } this.all({ t: 'plant', id: p.id, i: r.spot, k: kind, g: r.thing }, null, true); }
  /** A robot sets off five seconds early, so that it stands at the bed when it plants. */
  help(now) {
    if (!this.robotAt || this.full || now < this.robotAt - 5000) return; let p = [...this.who.values()].find((q) => q.job);
    if (!p) { const free = SPOTS.map((_, i) => i).filter((i) => !this.ring[i]), i = pick(free), [x, z] = bedside(i), far = (q) => Math.hypot(q.x - x, q.z - z); p = [...this.who.values()].filter((q) => q.bot && !q.busy).sort((a, b) => far(a) - far(b))[0]; if (!p) return; p.job = { i }; this.walk(p, x, z); }
    if (now < this.robotAt) return; const { i } = p.job; if (now < this.robotAt + LATE && Math.hypot(p.x - SPOTS[i][0], p.z - SPOTS[i][1]) > 1.5) return; p.job = null; p.next = now + 2500; this.robotAt = now + (this.eyes ? NEXT : SOON[1]); this.grow(p, i, robotSeed(this.kinds, i));
  }
  /** Whoever is alone in the very first ring finds another seed a while after planting, so that there is something to do until somebody wakes. Never with others there, and never beside one they still hold. */
  tips(now) { for (const p of this.who.values()) if (p.tip && now >= p.tip.at) { const { k } = p.tip; p.tip = null; if (this.full || this.people.length > 1 || SEEDS.some((s) => p.seeds[s] > 0) || !gain(p.seeds, k)) continue; this.note('tip', p, { k }); p.send({ t: 'seed', k, n: p.seeds[k] }); } }
  /** Somebody is about to wake: the robots in front of the face go and stand at its side. */
  part() { const l = [...this.who.values()].filter((p) => p.bot && !p.busy && Math.abs(p.x) < 7 && p.z > -1 && p.z < 10); for (const [x, z] of SEATS) { if (!l.length) return; l.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)); this.walk(l.shift(), x, z); } }
  /** What the clock does to the ring. One change a step, also after a long sleep of the computer. */
  tend(now) {
    const on = !season.xmas(); if (on !== this.on) { this.on = on; this.eyes = 0; this.clear(); this.tellRing(); } if (!on) return;
    if (this.state === 'grow') {
      if (!this.full) { if (this.order.length && now >= this.until) { const i = this.order.shift(); this.ring[i] = this.kinds[i] = null; this.until = now + STAND; this.tellRing(); } this.tips(now); return this.help(now); }
      if (now < this.full) return; const s = sibAt(this.eyes); this.state = 'eye'; this.full = 0; this.until = now + SIBS[s].ms; this.all({ t: 'wake', s, ms: 0 }, null, true); for (const p of this.people) if (p.n !== 0) this.note('wake', p, { did: this.did.get(p.key) || 0 });
    } else if (now >= this.until) { if (this.state === 'eye') { this.state = 'rest'; this.until = now + REST; } else { this.eyes++; this.clear(); this.tellRing(); } }
  }
  tick() {
    const now = this.now(), dt = Math.min(1, (now - this.last) / 1000), b = this.ball; this.last = now; let kick = false;
    for (const p of this.who.values()) {
      if (p.turned) this.tellWalk(p); const moving = step(p, dt), dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 1;
      if (moving && d < 1.05) { const v = 7.5 + Math.random() * 1.5; b.vx = dx / d * v; b.vz = dz / d * v; kick = true; }
      if (p.bot) this.think(p, now, moving);
    }
    if (b.vx || b.vz || !this.rest) { roll(b, dt); this.rest = !(b.vx || b.vz); this.all({ t: 'ball', x: +b.x.toFixed(2), z: +b.z.toFixed(2), kick: kick || undefined }); }
    this.tend(now); this.tell();
  }
  /** What the robot locals get up to. */
  think(p, now, moving) {
    if (p.answer && now > p.answer.at) { this.say(p, p.answer.i); p.answer = null; }
    if (p.back && now > p.back.at) { const at = p.back.to; p.back = null; if (aimAt(p, this.who.values(), now, at)) return this.act(p, [SNOWBALL, at]); }
    if (moving || now < p.next || p.busy || p.job || this.full || this.state === 'eye') return; // while somebody wakes they stand still and watch
    const r = Math.random(), folk = this.people.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < 6); p.next = now + 3000 + Math.random() * 6000;
    if (Math.random() < 0.12 && season.xmas()) { const q = aimAt(p, [...this.who.values()].filter((o) => o.bot), now); if (q) return this.act(p, [SNOWBALL, q.id]); } // out of the blue they only throw at each other
    if (r < 0.16) this.act(p, pick([0, 1, 1, 2, 3])); else if (r < 0.34) this.say(p, folk.length ? pick([0, 1, 2, 6, 6, 9]) : pick([0, 8, 9, 13]));
    else if (r < 0.5 && !this.ball.vx) this.walk(p, this.ball.x, this.ball.z);
    else if (r < 0.8) { const k = pick(Object.values(PLACES)); this.walk(p, k.at[0] + (Math.random() - 0.5) * k.r, k.at[1] + (Math.random() - 0.5) * k.r); }
    else this.walk(p, (Math.random() * 2 - 1) * RX * 0.8, (Math.random() * 2 - 1) * RZ * 0.8);
  }
}
