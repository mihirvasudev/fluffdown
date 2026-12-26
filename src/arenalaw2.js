// The pictures for shared/arenalaw2.js.
import * as THREE from 'three';
import { SPOTS, blocked, clear } from '../shared/fair.js';
import { SWELL, fit, room, tough } from '../shared/arenalaw2.js';
import { ball } from './avatar.js';
import { Clay, K, P, cyl } from './fair.js';

const cl = (v, a, b) => Math.max(a, Math.min(b, v)), S = Math.sin, wrap = (a) => Math.atan2(S(a), Math.cos(a)), BIG = 1.25, GROW = 0.55;
const COLS = [['#8fd14f', '#d8468a'], ['#ff8a1f', '#fff36b'], ['#4fb8c9', '#8fe0e6'], ['#e9e4ff', '#7dff5a'], ['#5fcf3a', '#ffc91f'], ['#ffc91f', '#ff4f9a', '#37c8f0']];
const LOFTY = ['Higher! HIGHER!', 'I can see the sea!', 'Left! No, LEFT!', 'I am VERY tall!', 'Faster, horse!', 'Do not look down!'];
/** Seconds of the two longer pictures, step by step. */
const END = [null, { fat: 0.3, row: 0.3, up: 1, n: 5, all: 1.05 }, { fat: 0.5, row: 1.1, up: 2.7, n: 8, all: 2.75 }];
/** A tone that slides, by size. */
function hoot(g, s, vol = 0.16) { const a = g.app.audio; if (!a.on || !a.c || !a.sfx) return; const t = a.c.currentTime, f = 560 / Math.max(0.5, s), o = a.osc(s > 1.5 ? 'sawtooth' : 'triangle', f * 0.72, t, 0.34, a.sfx, s > 1.5 ? vol * 0.5 : vol); o.frequency.exponentialRampToValueAtTime(f, t + 0.12); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.32); }
const colours = (o) => COLS[o.kind] || COLS[0], near = (g, o) => Math.hypot(o.vx - g.me.x, o.vz - g.me.z);
/** A figure beside the friend. line: what it says just now, or nothing. */
export function rider(g, h, line, again) {
  const a = g.av[1], r = a.root, T = g.T, p = g.me; if (!r.visible || g.you.state || g.you.fly) return; const R = g.rider ||= { talks: true, vx: 0, vz: 0, y: 0, n: again || 0, on: false, eye: 0 }, y = r.position.y + 2 + 0.03 * S(T * 9); R.vx = r.position.x; R.vz = r.position.z; R.y = y - 1.45;
  const dx = R.vx - p.x, dz = R.vz - p.z, d = Math.hypot(dx, dz) || 1, seen = Math.abs(wrap(Math.atan2(-dx, -dz) - (g.aimYaw ?? p.yaw))) < 0.32 / d + 0.02 && Math.abs(Math.atan2(y + 0.3 - 1.55, d) - (g.aimPitch || 0)) < 0.42 / d + 0.02; if (seen) { if (T > (R.hey || 0)) g.app.audio.toy('yip', { vol: 0.5 }); R.hey = T + 1.1; } const hey = T < (R.hey || 0);
  if (line && !R.on) { g.yell(R, line, 2100); g.app.audio.toy('grumble', { vol: 0.35, semi: 14 }); } R.on = !!line; h.put(11, R.vx, R.vz, Math.atan2(-dx, -dz), hey ? 0 : T * 5, hey ? 1 : line ? 0.55 + 0.45 * S(T * 21) : 0.08, 0, 1, 0.3, y, hey ? -0.12 : 0.05 * S(T * 3), hey ? 1.2 : 1);
}
/** A place that can be seen: right here, or nearer on the way to you, or else in front of you. */
export function spot(g, x, z) {
  const p = g.last_.seat || g.me, f = g.you?.tr, d = Math.hypot(x - p.x, z - p.z) || 1, off = (o, X, Z) => { const dx = X - p.x, dz = Z - p.z, u = cl(((o.x - p.x) * dx + (o.z - p.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(p.x + dx * u - o.x, p.z + dz * u - o.z); };
  for (const strict of [true, false]) { /* no lever box, no machine and no friend in between, if there is such a place */
    const see = (X, Z) => clear(p.x, p.z, X, Z, g.open, 0.1) && !(strict && (SPOTS.some((o) => o.k !== 'gate' && off(o, X, Z) < 0.95) || (f && off(f, X, Z) < 0.75)));
    for (let r = Math.min(d, 6); r > 1.6; r -= 0.4) { const X = p.x + (x - p.x) / d * r, Z = p.z + (z - p.z) / d * r; if (see(X, Z)) return { x: X, z: Z }; }
    for (const r of [3.4, 2.4]) for (let i = 0; i < 24; i++) { const a = Math.atan2(p.x - x, p.z - z) + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.262, X = p.x - S(a) * r, Z = p.z - Math.cos(a) * r; if (see(X, Z)) return { x: X, z: Z }; }
  } return { x, z };
}
/** A camera place from which all of it fits into the picture: where you are, if that will do, or else as near to it as possible, with a free view. */
function seat(g, x, z, H) {
  const p = g.me, q = g.you.tr, D = Math.max(6, Math.min(12, H * 0.95 + 2)), a = Math.atan2(p.x - x, p.z - z), d = Math.hypot(p.x - x, p.z - z), ok = (X, Z) => { const dx = x - X, dz = z - Z, l = dx * dx + dz * dz, u = cl(((q.x - X) * dx + (q.z - Z) * dz) / l, 0, 1); return clear(X, Z, x, z, g.open, 0.3) && Math.hypot(X + dx * u - q.x, Z + dz * u - q.z) > 0.9; }; if (d > D * 0.8 && d < D * 1.5 && ok(p.x, p.z)) return null;
  for (const k of [1, 0.8, 0.62]) for (let i = 0; i < 24; i++) { const b = a + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.262, X = x + S(b) * D * k, Z = z + Math.cos(b) * D * k; if (!blocked(X, Z, 0.5, g.open) && ok(X, Z)) return { x: X, z: Z }; } return null;
}
/** The picture at the end of a group. */
function finale(g, o, m) {
  const E = END[m.fin], c = colours(o), x = o.vx, z = o.vz, H = o.k.h * o.size, big = m.fin === 2, q = { hic: 0, step: 0 }; if (big) g.last_ = { x, z, t: 1e9, s: g.T, H, seat: seat(g, x, z, H) }; g.snd('gasp'); if (big) { g.slowmo(0.25); g.root.classList.add('over'); g.view.scale.setScalar(1e-4); }
  g.dead.push({ o, x, z, t: 0, play(d, h) {
    const t = d.t, T = g.T, fat = 1 + 0.1 * cl(t / E.fat, 0, 1); if (t >= E.all) { if (big) { Object.assign(g.last_, spot(g, x, z), { t: T, yaw: o.yaw }); g.app.audio.toy('plip', { semi: 9 }); } return true; }
    if (big && q.hic < 2 && t > 0.55 + q.hic * 0.3) { q.hic++; q.at = t; g.app.audio.toy('boop', { semi: q.hic * 3, vol: 0.9 }); } const hop = q.at !== undefined && t - q.at < 0.22 ? S((t - q.at) / 0.22 * Math.PI) : 0, v = cl((t - E.row) / (E.up - E.row), 0, 1);
    if (t < E.up) g.flyAt = { x, y: H * 0.86 * (1 - v * 0.3), z, t: T }; while (q.step < E.n && t >= E.row + (E.up - E.row) * q.step / E.n) { const u = q.step++ / (E.n - 1), a = q.step * 2.4, r = 0.32 * o.size, X = x + S(a) * r, Z = z + Math.cos(a) * r, Y = 0.25 + u * H * 0.92; g.fx.puff(X, Y, Z, ['#fff1d6', ...c], 8, 0.42, 4.6, 3.4); g.fx.lumps(X, Y, Z, 0, 0, c, 3, 5, 1.5); g.fx.stain(x + S(a) * r * 2.6, z + Math.cos(a) * r * 2.6, 1.1, c[q.step % c.length], 26); if (q.step % 3 === 1) g.fx.star(X, Y, Z, [c[0], '#fff'], 1.6); g.snd('splat'); hoot(g, 1.9 - u * 1.2, 0.1); g.W.shake = Math.max(g.W.shake, 0.7); if (big && q.step === E.n) for (let i = 0; i < 26; i++) g.fx.loose(0, x + (Math.random() - 0.5) * 6, 5 + Math.random() * 4, z + (Math.random() - 0.5) * 6, 0, -1, 0, c[i % c.length], 1 + Math.random(), 1.6); }
    if (v < 1) h.put(o.kind, x, z, o.yaw, 0, 0.6 + 0.4 * S(t * 26), 0, 1, o.size * fat * Math.cbrt(1 - v), H * 0.6 * v + hop * 0.35, -0.18 + 0.05 * S(t * 30), (1 - v) ** (2 / 3) * (1 + 0.05 * S(t * 34)) * (1 + hop * 0.12), o); return false;
  } });
}
/** What is drawn after it. */
function little(g, h, dt) {
  const L = g.last_, u = L ? g.T - L.t : -1; if (u < 0 || g.over) return; const p = L.seat || g.me, q = L.m ||= shorts(g), pop = cl(u / 0.22, 0, 1), s = 0.24 * (pop * (1.5 - 0.5 * pop)), a = Math.atan2(p.x - L.x, p.z - L.z); if (L.shot === undefined) L.shot = g.shotT || 0; if ((g.shotT || 0) > L.shot) { L.shot = g.shotT; L.hit = g.T; if (u > 1.3 && g.T - (L.bow || 0) > 0.9) L.bow = g.T; } if (u > 1.3 && !L.bow) { L.bow = g.T; g.app.audio.toy('note', { semi: 4, vol: 0.6 }); }
  const b = L.bow ? cl((g.T - L.bow) / 0.9, 0, 1) : 0, bow = S(b * Math.PI), up = u < 0.75 ? cl(u / 0.3, 0, 1) : cl((1.05 - u) / 0.3, 0, 1), yaw = u < 0.75 ? L.yaw ?? a : a, o = L.o ||= { lost: 0, hx: 0, hz: 0, tw: 0, foot: true }; o.hz = -0.24 * up + 0.12 * bow; L.y = (L.y ?? yaw) + wrap(yaw - (L.y ?? yaw)) * Math.min(1, dt * 9);
  h.put(0, L.x, L.z, L.y, u * 2, 0.05, 0, 1, s, 0, 0.85 * bow, 1, o); q.visible = true; q.position.set(L.x + S(L.y) * 0.1 * bow, 0, L.z + Math.cos(L.y) * 0.1 * bow); q.rotation.set(0.35 * bow, L.y, 0, 'YXZ'); q.scale.setScalar(s / 0.24);
}
/** One more piece of clothing. */
function shorts(g) { const k = new Clay(); k.add(cyl(0.3, 0.2, 0.24, 14), '#f4402c', 0, 0.16).add(cyl(0.31, 0.31, 0.04, 14), P, 0, 0.29); for (const s of [-1, 1]) k.add(cyl(0.14, 0.17, 0.1, 10), '#f4402c', s * 0.12, 0.05); for (let i = 0; i < 9; i++) k.add(ball(0.035, 7, 5), P, S(i * 0.7) * (0.25 + (i % 2) * 0.03), 0.12 + (i % 2) * 0.1, Math.cos(i * 0.7) * (0.25 + (i % 2) * 0.03)); const m = new THREE.Mesh(k.done(), g.F.whirl[0].material); m.visible = false; g.g.add(m); (g.own_ ||= []).push(m); return m; }
/** The places at the end of the evening. */
function sorry(g, h) {
  const t = g.T - g.party_, x = g.X0_ - 2.5, z = 9.5, calm = g.W.calm ? 0.3 : 1, o = g.big_ ||= { lost: 0, hx: 0, hz: 0, tw: 0, foot: true }, turn = cl((t - 1.35) / 0.3, 0, 1) - cl((t - 2.75) / 0.25, 0, 1), sit = cl((t - 2.95) / 0.35, 0, 1); o.tw = t < 1.35 ? 1.1 * cl((t - 0.95) / 0.2, 0, 1) : 0; const oh = t > 1.35 && t < 2.8, hop = t < 0.95 ? Math.abs(S(g.beat * Math.PI)) * 0.3 * calm : 0;
  if (t > 0.95 && !g.oops_) { g.oops_ = 1; g.app.audio.toy('boop', { semi: -5 }); } if (sit && g.oops_ < 2) { g.oops_ = 2; g.snd('squash'); g.app.audio.toy('thump'); }
  h.put(0, x, z + sit * 0.1, Math.PI / 2 + turn * Math.PI, g.T * (oh ? 2 : 6), oh ? 0.55 + 0.45 * S(t * 15) : t < 0.95 ? 0.7 : 0, 0, 1, 1.05, hop - sit * 0.95, oh ? 0.2 * Math.abs(S(t * 5)) : 0, 1 - 0.12 * S(sit * Math.PI), o);
}
/** A small extra in the background. */
function lamp(g, h) {
  const t = g.T - g.party_, w = g.W.tall ? 1.55 : 3.7, x = g.X0_ + 3.1, z = 9.5 + w, on = !g.W.calm && t > 1.2 && t % 1.1 < 0.6; let l = g.lamp_; if (!l) { const k = new Clay(); k.add(cyl(0.06, 0.08, 3, 7), K, 0, 1.5).add(cyl(0.34, 0.14, 0.2, 12), '#f4402c', 0, 3.02); l = g.lamp_ = new THREE.Group(); l.add(new THREE.Mesh(k.done(), g.F.whirl[0].material), new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 9), new THREE.MeshBasicMaterial({ color: '#4a3a5e' })), new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), new THREE.MeshBasicMaterial({ color: '#ffe9a0', transparent: true, opacity: 0.4, depthWrite: false }))); l.children[1].position.y = 2.86; l.children[2].position.set(-0.24, 2.86, 0); l.children[2].rotation.y = -Math.PI / 2; l.position.set(x, 0, z); g.g.add(l); (g.own_ ||= []).push(...l.children); }
  if (on !== l.on) { l.on = on; l.children[1].material.color.set(on ? '#fff3b0' : '#4a3a5e'); if (t < 9) g.snd('tap'); } l.children[2].visible = on; h.put(1, x - 0.1, z - 0.55, -Math.PI / 2 + 0.9, g.T * 3, on ? 1 : 0.2, 0, 1, 0.75, on ? 0.12 : 0, 0, 1);
}

export const hooks = {
  born(g, o, m) {
    o.nodance = true; o.hi = o.holdT; const c = m.out; if (c) { o.kx = c[0] - m.x; o.kz = c[1] - m.z; o.born -= 1; o.air = { t0: g.T, T: 0.6, h: 1.5 + 0.8 * Math.random(), own: 0.6 }; } if (g.T > (g.rowT || 0)) { g.rowT = g.T + 0.5; g.app.audio.toy('giggle', { vol: 0.8, semi: 3 }); }
  },
  on_act(g) { g.snd('bell'); g.W.punch = Math.max(g.W.punch, 0.6); return true; },
  on_swell(g, m) {
    const T = g.T; for (const id of m.l) { const o = g.mon.get(id); if (!o) continue; o.grow = { a: o.size, b: m.s * fit(o.kind), t: T + Math.random() * 0.08 }; o.bulk = m.s; o.top = 26 * tough(m.s, o.kind); o.pend.length = 0; o.safeT = Math.max(o.safeT, T + SWELL.rest[m.s > 1.5 ? 1 : 0]); if (m.s >= BIG) g.fx.puff(o.vx, 0.2, o.vz, ['#fff1d6', '#c98b4d'], 5, 0.4, 3.4, 1); }
    hoot(g, m.s); g.snd(m.s > 2 ? 'roar' : m.s > 1.5 ? 'aura' : 'bubble'); if (m.s > 2) g.W.shake = Math.max(g.W.shake, 1.2); return true;
  },
  on_leap(g, m) {
    const o = g.mon.get(m.id); if (!o) return true; o.kx = o.vx - m.x; o.kz = o.vz - m.z; o.tr.set(m.x, m.z, g.link.now()); o.air = { t0: g.T, T: SWELL.fly, h: 2.6, own: SWELL.fly }; o.leapt = g.T; g.snd('launch'); setTimeout(() => { if (g.over || !g.mon.has(m.id)) return; o.air = null; o.squash = g.T; g.snd('quake'); g.W.shake = Math.max(g.W.shake, 1.4); g.fx.ring(m.x, m.z, 3 + o.size, 420, '#fff1d6'); g.fx.puff(m.x, 0.2, m.z, ['#c98b4d', '#fff1d6'], 14, 0.6, 5, 3); }, SWELL.fly * 1000); return true;
  },
  on_thud(g, m) {
    const o = g.mon.get(m.id); if (o) { o.squash = g.T; o.lift = null; } g.snd('quake'); g.W.shake = Math.max(g.W.shake, 1.6); g.fx.ring(m.x, m.z, room(o?.bulk || 2) + 1.4, 460, '#fff1d6'); g.fx.puff(m.x, 0.2, m.z, ['#c98b4d', '#fff1d6'], 14, 0.5, 6, 2); g.thudT = g.T; if (!g.you.state) g.av[1].hop(3); return true;
  },
  /** Not for large sizes. */
  on_float(g, m) { const o = g.mon.get(m.id); return o && o.size > BIG ? true : undefined; },
  did_punch(g, m) { for (const id of m.ups || []) { const o = g.mon.get(id); if (o && o.size > BIG) o.air = null; } const o = m.tock === undefined ? null : g.mon.get(m.tock); if (o) o.tock = g.T; },
  on_die(g, m) {
    const o = g.mon.get(m.id); if (!o) return true; if (!m.fin) { if (o.size < 1.5 && m.how !== 3) m.big ||= 1; return undefined; } g.mon.delete(m.id); o.gone = true; const mine = m.who === g.seat, t = g.tal ||= { n: {}, all: 0, heads: 0, most: 0, air: 0, boss: 0 }; if (mine) { t.n[o.kind] = (t.n[o.kind] || 0) + 1; t.all++; if (m.head) t.heads++; g.hitMark(3); } finale(g, o, m); return true;
  },
  /** The size changes softly. */
  where(g, o) { const G = o.grow; if (!G) return; const u = (g.T - G.t) / GROW; if (u >= 1) { o.size = G.b; o.grow = null; } else if (u > 0) o.size = G.a + (G.b - G.a) * (1 - Math.exp(-u * 6) * Math.cos(u * (g.W.calm ? 4 : 14))); },
  pose(g, o, p, dt) {
    const T = g.T, calm = g.W.calm ? 0.35 : 1; if (T < o.hi) { o.at = 0.5 + 0.5 * S(T * 9 + o.id * 1.7); p.y += Math.abs(S(T * 4.5 + o.id)) * 0.12 * calm; } const G = o.grow; if (G) { o.hz = 0.2; o.tw = 0.5 * S((T - G.t) * 11); o.at = Math.max(o.at, 0.5); }
    if (o.size < BIG) return undefined; o.pend.length = 0; if (o.hit > (o.was || 0) + 0.2) o.lean = Math.min(1, (o.lean || 0) + 0.2); o.was = o.hit; o.lean = Math.max(0, (o.lean || 0) - dt * 0.55); const l = Math.min(1, o.lean + 0.35 * (1 - o.hp / 100)); if (l > 0.06) o.at = Math.max(o.at, l * (0.55 + 0.45 * S(T * (8 + 6 * l)))); p.tip -= (0.3 * l + 0.05 * l * S(T * 13)) * (g.W.calm ? 0.6 : 1); o.hx = 0.12 * l * S(T * 11);
    if (o.st === 1) { o.lift ??= T; const u = cl((T - o.lift) / 0.95, 0, 1); p.y += o.size * 0.24 * S(u * u * Math.PI) * calm; } else o.lift = null; const q = T - (o.squash ?? -9); if (q < 0.5) p.flat *= 1 - 0.28 * Math.exp(-q * 8) * Math.cos(q * 22); if (T - (o.tock ?? -9) < 1.1) { o.hz = 0.3; p.tip += 0.12; } return undefined;
  },
  /** The camera keeps all of it in view as long as it fits. */
  look(g, o, K_) {
    if (o.size < BIG) return undefined; const d = Math.max(1.5, near(g, o)), vh = g.W.cam.fov * Math.PI / 360, Y = o.k.h * o.size * 0.94 + (o.air ? 1.2 : 0), a = Math.atan2(Y - 1.55, d), f = Math.atan2(-1.45, d), tilt = Math.min(a - K_ * vh, Math.max(f + 0.94 * vh, a - (g.W.tall ? 0.62 : 0.7) * vh)); return [Y, (a - tilt) / vh, 0];
  },
  camera(g, f, dt) {
    let s = 0; for (const o of g.mon.values()) if (o.size > s) s = o.size; if (g.last_ && !g.mon.size && g.last_.t > g.T) s = 4; g.fatK = (g.fatK || 0) + (11 * cl((s - 1.2) / 1.6, 0, 1) - (g.fatK || 0)) * Math.min(1, dt * 3); g.W.fov += g.fatK; const u = g.T - (g.thudT ?? -9); if (u < 0.4 && !g.W.calm) f.y += 0.2 * S(u / 0.4 * Math.PI);
    if (!g.last_ && !g.me.state && !g.over && g.inp !== 'keys' && g.spinTo == null) { /* half of it at the edge of the picture: the view turns a little by itself */ let big = null, o_ = 9; const hh = Math.atan(Math.tan(g.W.cam.fov * Math.PI / 360) * g.W.cam.aspect); for (const o of g.mon.values()) if (o.size > BIG) { const q = wrap(Math.atan2(-(o.vx - g.me.x), -(o.vz - g.me.z)) - g.me.yaw); if (Math.abs(q) < Math.abs(o_)) { big = o; o_ = q; } } if (big && Math.abs(o_) > hh * 0.7 && Math.abs(o_) < hh + 0.45) g.me.yaw += Math.sign(o_) * Math.min(dt * 0.8, Math.abs(o_) - hh * 0.7); }
    const L = g.last_; if (!L || g.me.state) return; if (L.seat) { f.x = L.seat.x; f.z = L.seat.z; f.roll = 0; } const v = g.T - L.t, dx = L.x - f.x, dz = L.z - f.z, d = Math.hypot(dx, dz) || 1, ease = (e) => e * e * (3 - 2 * e), off = wrap(Math.atan2(-dx, -dz) - f.yaw); f.yaw += off * (L.seat ? 1 : ease(cl((g.T - L.s) / 0.45, 0, 1))); if (v < 0) { const top = Math.atan2(L.H * 1.12 - f.y, d), low = Math.atan2(-f.y - 0.3, d), k = L.seat ? 1 : ease(cl((g.T - L.s) / 0.45, 0, 1)); L.from = f.yaw; f.pitch += ((top + low) / 2 + 0.04 - f.pitch) * k; g.W.fov += (cl((top - low) * 180 / Math.PI + 8, 60, 104) - g.W.fov) * k; return; } const k = ease(cl(v / 0.5, 0, 1)); if (L.from !== undefined) f.yaw -= wrap(f.yaw - L.from) * (1 - k); f.pitch += (Math.atan2(0.3 - f.y, d) - f.pitch) * k; g.W.fov += (cl(150 / d, 14, 44) - g.W.fov) * k;
  },
  /** Fewer words on the screen this evening. */
  hush(g, text, cls, level) { return level < 2 && cls !== 'num' && cls !== 'run' ? true : undefined; },
  guests(g, X0, w) { const L = [], put = (dx, n, l) => { for (let i = 0; i < n; i++) L.push([l[i % l.length], X0 + dx + (i % 2) * 0.25, 9.5 + ((i / (n - 1)) - 0.5) * 2 * w * (1 + dx * 0.1), 0.1 + L.length * 0.05, 0.36 * fit(l[i % l.length])]); }; put(-1.5, 5, [1, 0, 5]); put(1.3, 7, [0, 5, 1, 3]); put(2.5, 7, [5, 0, 3, 1, 0]); return L; },
  curtain(g, X0) { g.X0_ = X0; for (const m of g.own_ || []) m.visible = false; },
  drawn(g, dt, h) { if (g.over) { if (g.guests) { sorry(g, h); lamp(g, h); } return; } if (g.last_) little(g, h, dt); const u = g.t0 ? (performance.now() - g.t0) / 1000 : 0; rider(g, h, g.again_ && u < 6 ? (u > 1 && u < 3.4 ? 'You again.' : '') : !g.last_ && u % 11 < 2.2 && u > 3 ? LOFTY[Math.floor(u / 11) % LOFTY.length] : ''); },
  close(g) { for (const m of g.own_ || []) { m.geometry.dispose(); if (m.material.isMeshBasicMaterial) m.material.dispose(); } g.own_ = null; },
};
