import { ACTS, PLACES, RX, RZ, SAY, SNOWBALL, aimAt, hit, isXmas, placeAt, roll, stand, step } from './town.js';
import { randomProfile } from './catalog.js';
/** One copy of the town square. Runs on the server, or in the page when offline. People are known only by a small number that means nothing elsewhere. */
export const ROOM = 22, LOCALS = 6, TICK = 100;
const pick = (a) => a[Math.floor(Math.random() * a.length)], REPLY = { 0: [0], 1: [4], 2: [4], 3: [4], 6: [11, 6], 7: [11], 8: [8], 10: [11], 12: [11], 15: [15], 16: [4], 17: [4], 18: [4] };
let ids = 0;
export class Square {
  constructor({ now = Date.now, solo = false } = {}) {
    Object.assign(this, { now, solo }); this.who = new Map(); this.ball = { x: 3.4, z: 4.2, vx: 0, vz: 0 }; this.rest = true;
    for (let i = 0; i < LOCALS; i++) this.local();
  }
  get people() { return [...this.who.values()].filter((p) => !p.bot); }
  card(p) { return { id: p.id, ...p.profile, bot: p.bot || undefined, x: +p.x.toFixed(2), z: +p.z.toFixed(2), tx: +p.tx.toFixed(2), tz: +p.tz.toFixed(2), lolly: p.lolly || undefined }; }
  all(m, but) { for (const p of this.who.values()) if (p !== but) p.send?.(m); }
  put(profile, at, more) { const [x, z] = stand(...at), p = { id: ++ids, profile, x, z, tx: x, tz: z, said: 0, acted: 0, moved: 0, snowed: more.bot ? undefined : this.now(), ...more }; this.who.set(p.id, p); this.all({ t: 'in', p: this.card(p) }, p); return p; }
  local() { const at = pick(Object.values(PLACES)).at; return this.put(randomProfile(), [at[0] + Math.random() * 3 - 1.5, at[1] + Math.random() * 3 - 1.5], { bot: true, next: this.now() + 1000 + Math.random() * 5000 }); }
  join(profile, send, at) {
    const p = this.put(profile, at || [Math.random() * 5 - 2.5, 5 + Math.random() * 3], { send }); send({ t: 'town', you: p.id, all: [...this.who.values()].map((q) => this.card(q)), ball: this.ball });
    this.timer ||= setInterval(() => { try { this.tick(); } catch (err) { console.error('square step failed', err); } }, TICK); this.last = this.now(); return p;
  }
  leave(p) { if (!this.who.delete(p.id)) return; this.all({ t: 'out', id: p.id }); if (!this.people.length) this.stop(); }
  stop() { clearInterval(this.timer); this.timer = null; }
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
  tick() {
    const now = this.now(), dt = Math.min(1, (now - this.last) / 1000), b = this.ball; this.last = now; let kick = false;
    for (const p of this.who.values()) {
      if (p.turned) this.tellWalk(p); const moving = step(p, dt), dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 1;
      if (moving && d < 1.05) { const v = 7.5 + Math.random() * 1.5; b.vx = dx / d * v; b.vz = dz / d * v; kick = true; }
      if (p.bot) this.think(p, now, moving);
    }
    if (b.vx || b.vz || !this.rest) { roll(b, dt); this.rest = !(b.vx || b.vz); this.all({ t: 'ball', x: +b.x.toFixed(2), z: +b.z.toFixed(2), kick: kick || undefined }); }
  }
  /** What the robot locals get up to. */
  think(p, now, moving) {
    if (p.answer && now > p.answer.at) { this.say(p, p.answer.i); p.answer = null; }
    if (p.back && now > p.back.at) { const at = p.back.to; p.back = null; if (aimAt(p, this.who.values(), now, at)) return this.act(p, [SNOWBALL, at]); }
    if (moving || now < p.next || p.busy) return; const r = Math.random(), folk = this.people.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < 6); p.next = now + 3000 + Math.random() * 6000;
    if (Math.random() < 0.12 && isXmas()) { const q = aimAt(p, [...this.who.values()].filter((o) => o.bot), now); if (q) return this.act(p, [SNOWBALL, q.id]); } // out of the blue they only throw at each other
    if (r < 0.16) this.act(p, pick([0, 1, 1, 2, 3])); else if (r < 0.34) this.say(p, folk.length ? pick([0, 1, 2, 6, 6, 9]) : pick([0, 8, 9, 13]));
    else if (r < 0.5 && !this.ball.vx) this.walk(p, this.ball.x, this.ball.z);
    else if (r < 0.8) { const k = pick(Object.values(PLACES)); this.walk(p, k.at[0] + (Math.random() - 0.5) * k.r, k.at[1] + (Math.random() - 0.5) * k.r); }
    else this.walk(p, (Math.random() * 2 - 1) * RX * 0.8, (Math.random() * 2 - 1) * RZ * 0.8);
  }
}
