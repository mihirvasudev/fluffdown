// The pictures for shared/arenalaw1.js.
import * as THREE from 'three';
import { Clay, bit, faceOf, toy } from './fair.js';
import { ball, box } from './avatar.js';
import { crown } from './arenafx.js';
import { KINDS } from '../shared/arena.js';
import { order } from '../shared/arenalaws.js';
const LINES = ['I can see the sea!', 'Bow! BOW! Lower!', 'Who is wobbling?!', 'Stop shooting my stairs!', 'I was taller before.', 'Nobody saw that.'], AGAIN = ['Look, I can fly!', 'Mind my eggs!', 'I am NOT a chicken!', 'I get dizzy easily!', 'That was my best side.', 'Cluck.'], FALL = 26, SIDE = [1, -1], cl = (v, a, b) => Math.max(a, Math.min(b, v)), out = (u) => 1 - (1 - cl(u, 0, 1)) ** 2;
/** Metres from one to the next. */
export const seat = (o) => [1.72, 0.92, 2.2, 1.6, 0, 1.95][o.kind] * o.size || 1.2 * o.size;
/** One step towards its place. True when it is there. */
export function lower(o, dt) { if (!(o.lift > o.up + 0.01)) { o.lift = o.up; o.lv = 0; o.sq = Math.max(0, (o.sq || 0) - dt * 4); return false; } o.lv = (o.lv || 0) - FALL * dt; o.lift += o.lv * dt; if (o.lift > o.up) return false; o.lift = o.up; o.lv = 0; o.sq = 1; return true; }
/** One long shape. One metre high, it is stretched to fit. */
export function coatShape() {
    const k = new Clay(), c = '#b5763a', d = '#8a5426', turned = (l, col) => k.add(new THREE.LatheGeometry(l.map((p) => new THREE.Vector2(...p)), 18), col); turned([[0.8, 0.02], [0.75, 0.1], [0.63, 0.45], [0.58, 0.8], [0.5, 0.95], [0.34, 1]], c); turned([[0.82, 0.015], [0.82, 0.045], [0.77, 0.05]], d);
    for (let i = 0; i < 7; i++) k.add(ball(0.08, 8, 6).scale(1, 0.32, 0.6), '#ffc91f', 0.04, 0.12 + i * 0.12, 0.79 - i * 0.032); for (const s of SIDE) k.add(box(0.26, 0.05, 0.08, 0.02), d, s * 0.4, 0.34, 0.6).add(box(0.36, 0.1, 0.08, 0.02).rotateZ(s * 0.5), d, s * 0.21, 0.92, 0.5); return k.done();
}
const S = (g) => g.pl1 ||= { P: new Map(), coat: null, flap: null }, near = (g, x, z) => Math.hypot(x - g.me.x, z - g.me.z);
/** Made before the evening begins, never in the middle of it. */
function ready(g) { const s = S(g); if (s.coat) return s; const t = new THREE.Group(), c = toy(coatShape(), 'coat'), h = toy(bit(2), 'coat'); h.scale.setScalar(1.75); t.add(c, h); t.visible = false; t.userData = { c, h }; g.g.add(t); s.coat = t; const P = g.F.pics ||= {}; try { P.f11 ||= faceOf(g.W, 4); } catch {} return s; }
function leave(g, o, y0) { o.pile = null; o.noAim = false; if (o.air) o.air.y0 = o.lift || 0; else if (y0 !== undefined) o.air = y0; o.lift = o.up = 0; o.lv = 0; }
const calm = (g) => (g.W.calm ? 0.35 : 1);
function word(g, t, wait = 5) { const s = S(g); if (g.T < (s.said || 0)) return; s.said = g.T + wait; s.mine = true; g.small(t, 'gold'); s.mine = false; }
/** One picture for leaving the group. */
function drawer(g, o, y, dx, dz) {
    const s = S(g), w = s.side = -(s.side || 1), x = o.vx, z = o.vz, yaw = o.yaw; let vy = 0, h = y, hit = false; return (d, H, dt) => {
        const u = d.t, e = out(u / 0.16), far = 1.5 * e + Math.max(0, u - 0.24) * 5.5; if (u > 0.24) { vy -= FALL * dt; h = Math.max(0, h + vy * dt); } const X = x - dz * w * far, Z = z + dx * w * far; if (!h && u > 0.3 && !hit) { hit = true; d.end = u + 0.16; g.fx.puff(X, 0.3, Z, ['#fff1d6', '#5fcf3a'], 7, 0.3, 4); }
        H.put(o.kind, X, Z, yaw, u * 50, 1, 0, 1, o.size, h, -Math.max(0, u - 0.2) * 7 * (hit ? 0 : 1), hit ? 0.35 : 1 - 0.18 * (1 - e), o); return hit ? u > d.end : u > 1.6;
    };
}
/** Flat, with one part that goes on turning. */
function last(g, o) {
    const x = o.vx, z = o.vz, c = crown(); c.visible = true; g.g.add(c); return (d, H, dt) => {
        const u = d.t, q = cl(u / 0.5, 0, 1); if (u < 0.75) H.put(o.as ?? o.kind, x, z, o.yaw + u * 14, u * 40, 1, 0, 1, o.size * (o.asK || 1) * (1 + 0.5 * Math.sin(q * 3.14)), 0, 0, u < 0.5 ? 1 : Math.max(0.08, 1 - (u - 0.5) * 4), o); else if (!d.b) { d.b = true; g.snd('bell'); g.fx.puff(x, 0.4, z, ['#ff8fb8', '#ffc91f', '#fff1d6'], 14, 0.4, 5); }
        const w = cl((u - 0.75) / 2.2, 0, 1); c.position.set(x, 0.12 + 1.6 * 4 * q * (1 - q) * 0.6 + 0.22 * (1 - w), z); c.scale.setScalar(0.62); c.rotation.set(0.75 * (1 - w) * Math.cos(u * (9 + 12 * w)), u * 3, 0.75 * (1 - w) * Math.sin(u * (9 + 12 * w))); if (u < 3.4) return false; c.removeFromParent(); return true;
    };
}
/** The places at the end of the evening: metres behind and to the side. */
const CROWD = (tall) => (tall ? [[2.3, 0, [2, 0, 1]], [1.7, -1.75, [0, 1]], [1.7, 1.75, [5, 1]], [3.4, -1.5, [0, 0, 1]], [3.4, 1.5, [0, 3]]] : [[2.3, 0, [2, 0, 1]], [1.6, -2.4, [0, 1]], [1.6, 2.4, [5, 1]], [2.6, -3.9, [0, 0, 1]], [2.6, 3.9, [0, 3]], [3.4, -1.7, [1, 1, 1]], [3.4, 1.7, [0, 0]]]);

/** Two variants, turn about. */
const second = (g) => Math.floor((g.nightN - 2) / order().length) % 2 === 1, tall = (g) => { for (const o of g.mon.values()) if (o.lord) return true; return false; };

export const hooks = {
  did_dealt(g) { ready(g); },
  close(g) { const s = g.pl1; if (!s) return; s.coat?.traverse((m) => m.geometry?.dispose()); },
  born(g, o) { if (o.kind === 11 && o.name) { const k = second(g) ? 6 : 4; o.name = KINDS[k].name; if (k > 4) { o.as = k; o.asK = KINDS[11].h / KINDS[k].h; } o.noAim = true; o.lord = true; } },
  on_pile(g, m) {
    const s = ready(g), T = g.T, l = m.l.map((id) => g.mon.get(id)).filter(Boolean); let q = s.P.get(m.q); const fresh = !q; if (!q) s.P.set(m.q, q = { n: m.q, l: [], t: T, coat: false, tall: !!m.tall }); for (const o of q.l) if (!l.includes(o) && o.pile === q) leave(g, o); q.l = l;
    let y = 0; l.forEach((o, i) => { o.pile = q; o.up = y; o.lv_ = i; if (o.air) { o.air = null; o.spin = 0; } if (fresh) { o.lift = y; o.born = T - 2; o.nodance = true; } if (i < l.length - 1) o.hat = 0; y += seat(o); }); q.top = y; if (fresh) { q.up = q.tall ? 2.8 : 0.9; g.snd(q.tall ? 'quake' : 'gate'); if (q.tall) g.W.shake = 1.2 * calm(g); }
    if (m.coat && fresh) { q.coat = true; q.free = T + m.free / 1000; for (const o of l) { o.noAim = true; o.hat = 0; } s.coat.visible = true; } if (l.length < 2 && !q.tall) { for (const o of l) { o.pile = null; o.up = 0; } s.P.delete(m.q); } return true;
  },
  on_coat(g, m) {
    const s = S(g), q = s.P.get(m.q); if (!q?.coat) return true; q.coat = false; s.flap = { t: g.T, x: q.l[0]?.vx || 0, z: q.l[0]?.vz || 0, H: s.coat.userData.c.scale.y }; s.coat.userData.h.visible = false; q.l.forEach((o, i) => { o.noAim = false; o.hit = 0.6; o.jolt = g.T + 0.09 * i; }); const b = q.l.at(-1); if (b) b.hat = 1; g.snd('whoosh'); g.snd('gasp'); g.fx.puff(s.flap.x, 2, s.flap.z, ['#c98b4d', '#fff1d6'], 14, 0.4, 5, 2); if (!g.W.calm) g.W.punch = 1; return true;
  },
  on_topple(g, m) { m.l.forEach((id, i) => { const o = g.mon.get(id); if (!o) return; const y0 = o.lift || 0; o.tp = { x: o.vx, z: o.vz, t: g.T, T: m.ms[i] / 1000 }; o.pile = null; o.lift = o.up = 0; o.air = { t0: g.T, T: m.ms[i] / 1000, own: m.ms[i] / 1000, h: 0.5, y0 }; o.tumble = true; o.noAim = false; }); g.snd('launch'); if (!m.soft && !g.W.calm) g.W.shake = Math.max(g.W.shake, 1); word(g, 'Timber!'); return true; },
  on_pull(g, m) { const o = g.mon.get(m.id); if (!o) return true; o.tp = { x: o.vx, z: o.vz, t: g.T, T: 0.3 }; o.pile = null; o.lift = o.up = 0; o.air = { t0: g.T, T: m.ms / 1000, own: m.ms / 1000, h: 1.4, y0: 0 }; o.spin = 9; g.snd('whoosh'); return true; },
  on_ground(g, m) { const o = g.mon.get(m.id); if (!o) return true; if (o.pile) S(g).P.delete(o.pile.n); o.pile = null; o.up = 0; o.noAim = false; o.shy = true; g.snd('gasp'); return true; },
  on_held(g, m) { const o = g.mon.get(m.id); if (!o) return true; o.held = { who: g.who(m.who), t: g.T, T: m.ms / 1000 }; o.noAim = true; o.fall = 0; g.snd('shove'); return true; },
  on_act(g) { g.snd('bell'); if (!g.W.calm) g.W.punch = 0.6; return true; },
  on_punch(g, m) { if (m.ups?.length > 1) { const had = new Set(); m.ups = m.ups.filter((id) => { const o = g.mon.get(id), q = o?.pile; if (!q) return true; if (q.tall || q.coat || had.has(q)) return false; had.add(q); return true; }); } },
  did_blink(g, m) { const q = g.mon.get(m.id)?.pile; if (!q) return; q.t = g.T; q.up = q.tall ? 0.7 : 0.6; for (const o of q.l) o.born = g.T - 2; },
  begin(g, dt) {
    const s = S(g), T = g.T; for (const [n, q] of s.P) { if (!q.l.some((o) => o.pile === q && g.mon.get(o.id) === o)) s.P.delete(n); if (q.coat) for (const o of q.l) o.noAim = T < q.free + 0.15; } const c = s.coat; if (!c?.visible) return; const { h } = c.userData, k = c.userData.c, f = s.flap;
    if (f) { const u = (T - f.t) / 1.15; if (u > 1) { c.visible = false; s.flap = null; return; } c.position.set(f.x, 0.5 + 9 * out(u), f.z); c.rotation.z += dt * 4.5; c.rotation.x += dt * 2.6; k.scale.set(1.2 + u, f.H * (1 - 0.75 * u), 1.2 + u); return; }
    let q = null; for (const p of s.P.values()) if (p.coat) q = p; if (!q || g.over) { c.visible = false; return; } const b = q.l[0], t = q.l.at(-1), e = out((T - q.t) / 1.05), H = (t.up + 1.36) * e, w = calm(g), x = (T - q.t - 1.15) / 0.8, tip = x > 0 && x < 1 ? Math.sin(x * 3.14) : 0, stride = Math.sin(T * 5.2) * 0.05 * w; c.position.set(b.vx, 0, b.vz); c.rotation.set(0, Math.atan2(g.me.x - b.vx, g.me.z - b.vz), stride); k.scale.set(1.12, Math.max(0.05, H), 1.12); h.visible = true; h.position.set(0.5 * tip, H + 0.78 + 0.7 * tip, -0.05); h.rotation.set(0, 0, -0.55 * tip + 0.06); if (tip && !q.bid) { q.bid = true; g.app.audio.toy('boop'); }
  },
  where(g, o) {
    const q = o.pile, T = g.T; if (o.tp) { const u = (T - o.tp.t) / o.tp.T; if (u >= 1) o.tp = null; else { o.vx = o.tp.x + (o.vx - o.tp.x) * u; o.vz = o.tp.z + (o.vz - o.tp.z) * u; } } if (o.held) { const p = o.held.who ? g.you.tr : g.me, y = o.held.who ? g.you.yaw || 0 : g.me.yaw, e = out((T - o.held.t) / 0.28), d = 1.75; o.vx += (p.x - Math.sin(y) * d - o.vx) * e; o.vz += (p.z - Math.cos(y) * d - o.vz) * e; } if (!q) return; const b = q.l[0]; if (b !== o && b) { o.vx = b.vx; o.vz = b.vz; o.kx = o.kz = 0; }
    const h = Math.max(0, o.lift || 0), a = Math.sin(T * 1.5 + q.n) * calm(g), w = a * 0.022 * h ** 1.35 * (q.tall ? 0.5 : 1), dx = o.vx - g.me.x, dz = o.vz - g.me.z, d = Math.hypot(dx, dz) || 1; if (h > 0) { o.vx += -dz / d * w; o.vz += dx / d * w; } o.lean = a * (h > 0 ? 0.1 : 0.03);
  },
  pose(g, o, P, dt) {
    const q = o.pile, T = g.T; if (q || o.lift > 0) {
      if (lower(o, dt)) { const s = S(g); g.fx.puff(o.vx, o.lift + 0.1, o.vz, ['#fff1d6'], 4, 0.25, 3, 1); if (T > (s.th || 0)) { s.th = T + 0.07; g.snd(o.lv_ % 2 ? 'bonka' : 'bonkb'); } } const up = q ? out((T - q.t) / q.up) : 1; P.y += o.lift - (q ? (q.top + 1.5) * (1 - up) : 0); P.flat *= 1 - 0.34 * (o.sq || 0); P.tip += o.lean || 0; if (q && o !== q.l[0]) { o.at = Math.max(o.at, 0.35 + 0.3 * Math.sin(T * 5 + o.id * 2)); o.ph += dt * 3; } if (q && (P.y < -2 || (q.coat && o !== q.l.at(-1)))) { o.y = P.y; return true; }
    }
    if (o.tumble) { if (o.air) P.tip = Math.min(1.5, (T - o.air.t0) / o.air.T * 1.5); else { o.tumble = false; o.fall = 0.9; o.fd = 1; if (near(g, o.vx, o.vz) < 16) { g.snd(o.id % 2 ? 'bonka' : 'bonkb'); g.fx.puff(o.vx, 0.3, o.vz, ['#fff1d6', '#c98b4d'], 7, 0.35, 4); } } }
    if (o.jolt && T > o.jolt) { const u = (T - o.jolt) / 0.45; if (u > 1) o.jolt = 0; else { P.y += 0.5 * 4 * u * (1 - u) * calm(g); o.at = 1; } } if (o.shy) { o.ph += dt * (o.st === 5 ? 26 : 14); if (o.st !== 5) o.at = 0.8; } if (o.held) { const u = T - o.held.t; P.y = (g.W.tall ? 0.75 : 0.95) * out(u / 0.3) + 0.03 * Math.sin(u * 9); P.tip = 0.12 * Math.sin(u * 7); o.ph += dt * 24; o.at = 1; o.yaw = Math.atan2(g.me.x - o.vx, g.me.z - o.vz); }
  },
  ending(g, o, m, w) {
    if (o.lord && !g.over) { g.snd('splat'); g.dead.push({ o, x: w.x, z: w.z, t: 0, play: last(g, o) }); return true; } const q = o.pile; if (!q || !(o.lift > 0 || q.l.length > 1) || o.snowed || g.dead.length > 20) return; o.foot = false; g.dead.push({ o, x: o.vx, z: o.vz, t: 0, play: drawer(g, o, Math.max(0, o.lift || 0), w.dx, w.dz) }); o.pile = null; q.l = q.l.filter((p) => p !== o); return true;
  },
  look(g, o, K) { const q = o.pile; if (o.tumble || o.held) return false; if (!q) return; if (q.l.at(-1) !== o || near(g, o.vx, o.vz) > 14) return false; const e = out((g.T - q.t) / q.up); return [Math.max(1.2, Math.min(17, (q.top - seat(o) + o.k.h * o.size) * e)), q.coat ? K : 0.62]; },
  words(g, o, m) { return (second(g) ? AGAIN : LINES)[m.n]; },
  /** Fewer words on the screen in this part. */
  hush(g, t, cls, level) { if (cls === 'folk') return true; if (level === 0 && tall(g)) return true; return level === 1 ? !S(g).mine : undefined; },
  guests() { return []; },
  curtain(g, x0) { const s = S(g); if (s.end) return; if (s.coat) s.coat.visible = false; let n = 0; s.end = CROWD(g.W.tall).map(([x, z, l], i) => { let y = 0; return l.map((k, j) => { const e = { k, x: x0 + x, z: 9.5 + z, y, i, j, at: 0.25 + n++ * 0.07, s: 1 }; y += seat({ kind: k, size: 1 }); return e; }); }); const top = s.end[0].at(-1); s.lord = { k: second(g) ? 6 : 11, x: top.x, z: top.z, y: top.y + 0.92, i: 0, j: 3, at: 2.7, s: second(g) ? 0.42 * KINDS[11].h / KINDS[6].h : 0.42 }; s.crown = crown(); g.g.add(s.crown); },
  drawn(g, dt, h) {
    const s = S(g); if (!g.over || !s.end) return; const t = g.T - g.party_, b = g.beat, c = calm(g); const one = (e, n) => { const u = t - e.at; if (u < 0) return; const r = out(u / 0.7), w = Math.sin(t * 1.9 + e.i * 1.3) * c, hop = Math.abs(Math.sin(b * Math.PI + e.i * 0.9)) * 0.35 * c, lag = Math.abs(Math.sin(b * Math.PI + e.i * 0.9 - e.j * 0.35)) * 0.12 * e.j * c; h.put(e.k, e.x, e.z + w * 0.03 * e.y ** 1.3, -Math.PI / 2 + 0.2 * Math.sin(b * 1.57 + e.i), t * 7 + n, 0.55 + 0.45 * Math.sin(t * 9 + n), 0, r, e.s, e.y * r + hop + lag, w * 0.06, 1 + 0.07 * Math.sin(b * 6.283 + n) * c); }; let n = 0; for (const l of s.end) for (const e of l) one(e, n++); one(s.lord, 3);
    const k = (t - 1) / 1.5, C = s.crown; C.visible = k > 0 && k < 1; if (C.visible) { const p = g.W.cam.position, v = s.v ||= new THREE.Vector3(); v.set((k * 2 - 1) * 1.15, -0.93 + 0.045 * Math.abs(Math.sin(k * 19)), 0.5).unproject(g.W.cam).sub(p).normalize(); C.position.copy(p).addScaledVector(v, 1.1); C.scale.setScalar(0.15); C.rotation.set(0, k * 2, 0.16 * Math.sin(k * 19)); }
  },
  again() { return 'One more night!'; },
};
