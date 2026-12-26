// The pictures for shared/arenaview.js, and how many small words there are.
import * as THREE from 'three';
import { ink } from './ink.js';
import { Clay, K, P, cube, cyl } from './fair.js';
import { ball, box } from './avatar.js';
import { BODY, GUNS, clear } from '../shared/fair.js';
import { POTIONS, SPELLS } from '../shared/arena.js';
import { BOX, GIFTED, NESTED, ONLY, PLAIN } from '../shared/arenaview.js';
/** Seconds for the pictures and between small words, but wow: a count. */
export const LOOK = { nerves: 0.6, fire: 1.15, sum: 0.4, word: 2.5, pop: 0.5, night: 2, hush: 0.8, hi: 1.2, wow: 2, calm: 0.35 };
const S = Math.sin, cl = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), HI = ['Delivery?', 'Oh. Hi!', 'Wrong box!', 'Too early?'];
// ---- shapes ----
function crate() {
  const k = new Clay(); k.add(box(1.15, 1.4, 0.95, 0.04), '#d9a05c', 0, 0.72).add(cube(0.2, 1.42, 0.97), '#f3d9a4', 0, 0.72); for (const s of [-1, 1]) k.add(box(0.54, 0.05, 0.94, 0.02).rotateZ(s * 0.35), '#c98b4d', s * 0.78, 1.5, 0).add(ball(0.2, 14, 10).scale(1, 0.85, 0.25), K, s * 0.27, 1.05, 0.47).add(ball(0.155, 12, 9).scale(1, 0.85, 0.3), '#fffbe8', s * 0.27, 1.05, 0.5);
  return k.add(new THREE.ConeGeometry(0.12, 0.2, 3), '#8a5a2a', 0.36, 0.52, 0.49).add(cube(0.05, 0.2, 0.02), '#8a5a2a', 0.36, 0.34, 0.49).done();
}
const foot = () => { const k = new Clay().add(cyl(0.075, 0.09, 0.4, 9), '#ffb03a', 0, 0.36, -0.08).add(ball(0.2, 14, 10).scale(1.05, 0.62, 1.55), '#ff8a1f', 0, 0.12, 0.08); for (const q of [-1, 0, 1]) k.add(ball(0.085, 9, 7), '#ffb03a', q * 0.13, 0.09, 0.36 - Math.abs(q) * 0.04); return k.done(); };
const parcel = () => new Clay().add(box(0.6, 0.42, 0.5, 0.05), '#ff5a9a', 0, 0.21).add(cube(0.13, 0.44, 0.52), '#ffe14a', 0, 0.21).add(cube(0.62, 0.44, 0.12), '#ffe14a', 0, 0.21).add(ball(0.13, 9, 7).scale(1.3, 0.8, 0.8), P, -0.14, 0.48).add(ball(0.13, 9, 7).scale(1.3, 0.8, 0.8), P, 0.14, 0.48).done();
const pupil = () => new Clay().add(ball(0.072, 9, 7).scale(1, 1, 0.5), K).done();
/** One shape, a few copies, one draw, and none at all while there is no use for it. */
function some(g, geo, n) {
  const m = new THREE.InstancedMesh(geo, ink('#fff', { key: 'crate', vertexColors: true, noRim: true, paint: 'flatten_=.45;' }), n); m.frustumCulled = m.castShadow = m.receiveShadow = m.visible = false; m.userData.noInk = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(m); let i = 0;
  return { m, put: (mx) => { if (i < n) m.setMatrixAt(i++, mx); }, end: () => { m.visible = i > 0; m.count = i; if (i) m.instanceMatrix.needsUpdate = true; i = 0; } };
}
const kit = (g) => (g.box_ ||= { crate: some(g.g, crate(), 6), foot: some(g.g, foot(), 12), gift: some(g.g, parcel(), 3), eye: some(g.g, pupil(), 12), o: new THREE.Object3D(), q: new THREE.Object3D(), m: new THREE.Matrix4(), off: [], legs: null });
const calm = (g) => (g.W.calm ? LOOK.calm : 1), stored = () => { try { return Math.max(0, Math.floor(+localStorage.fd_boxes || 0)); } catch { return 0; } };
/** Two small parts. dir: where they point, ph: how far they have walked, up: 0 = away, 1 = out. */
function feet(B, x, z, side, dir, ph, up, s, y = 0) { const o = B.o, cs = Math.cos(side), sn = Math.sin(side); for (const q of [-1, 1]) { const w = ph + (q > 0 ? Math.PI : 0), f = 0.24 * S(w) * up; o.rotation.set(-0.5 * Math.max(0, Math.cos(w)) * up, dir, 0, 'YXZ'); o.position.set(x + (cs * q * 0.3 + S(dir) * f) * s, y + Math.max(0, Math.cos(w)) * 0.17 * s, z + (-sn * q * 0.3 + Math.cos(dir) * f) * s); o.scale.setScalar(s * up); o.updateMatrix(); B.foot.put(o.matrix); } }
/** It flies off, up and away from you. */
function lift(g, o) { const B = kit(g), a = Math.atan2(o.vx - g.me.x, o.vz - g.me.z) + (o.id % 2 ? 0.7 : -0.7); B.off.push({ x: o.vx, z: o.vz, y: 0.2, a, t: 0, s: o.small ? 0.66 : 1 }); g.snd('smash'); g.app.audio.toy('pop!'); g.fx.puff(o.vx, 0.5, o.vz, ['#d9a05c', '#f3d9a4', '#fff1d6'], 9, 0.3, 3.6, 2.2); g.fx.star(o.vx, 1.1, o.vz, ['#ffe14a', '#fff'], 1.5); }
/** Prices close together are one price, and there is never more than one of them. */
function price(g, t) { const L = g.price ||= { t: -9, n: 0 }, n = +t.slice(1), d = g.pops.find((q) => q.textContent[0] === '+' && q.classList.contains('on')); if (d && g.T - L.t < LOOK.sum) { L.n += n; d.textContent = `+${L.n}`; d.animate?.([{ scale: g.W.calm ? 1.05 : 1.35 }, { scale: 1 }], 160); return true; } if (d) d.className = 'ar-pop'; L.t = g.T; L.n = n; return undefined; }
let NAMES = null; const named = (t) => (NAMES ||= new Set([...GUNS, ...POTIONS, ...SPELLS].map((q) => q.name))).has(t);
export const hooks = {
  open(g) { kit(g); }, tell() { const n = stored(); return n ? { bx: n } : {}; },
  close(g) { const B = g.box_; if (B) for (const q of [B.crate, B.foot, B.gift, B.eye]) { q.m.removeFromParent(); q.m.geometry.dispose(); q.m.material.dispose(); q.m.dispose(); } g.box_ = null; },
  born(g, o, m) { if (m.glad) { o.glad = o.noAim = o.nodance = true; g.app.audio.toy(o.id % 2 ? 'giggle' : 'yip', { vol: 0.7 }); } if (o.k.boss || m.mini !== undefined) g.bigT = g.T; if (!m.box) return; o.box = m.box; o.noAim = o.nodance = true; o.hat = 0; o.b = { look: 0, out: 0, ph: 0, dir: 0, mv: 0, step: 0, down: false }; },
  where(g, o, px, pz, mv, dt) { if (!o.box) return; const b = o.b; b.mv += (mv / Math.max(dt, 1e-3) - b.mv) * Math.min(1, dt * 9); if (mv > 0.002) b.dir = Math.atan2(o.tr.x - px, o.tr.z - pz); },
  pose(g, o, Q, dt, h) {
    const T = g.T; if (o.glad) { const v = (T - o.born) * 9 + o.id; Q.y += Math.abs(S(v)) * 0.55 * calm(g); o.at = 0.75 + 0.25 * S(v * 2); o.ph += dt * 12; o.yaw = Math.atan2(g.me.x - o.vx, g.me.z - o.vz) + 0.3 * S(v / 2); return undefined; } if (!o.box) { /* right after it: a movement of its own */ const u = T - (o.outT ?? -9); if (u < 1.5) { Q.flat *= 1 + 0.3 * Math.exp(-u * 4) * Math.cos(u * 17); Q.y += u < 0.45 ? 2.6 * u * (0.45 - u) * calm(g) * 3 : 0; if (u > 0.5) o.yaw += S((u - 0.5) * 6.3) * 2.4 * dt; o.at = u < 0.6 ? 1 : 0; } return undefined; }
    const B = kit(g), b = o.b, p = g.me, dx = p.x - o.vx, dz = p.z - o.vz, d = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), near = Math.min(Math.abs(wrap(yaw - p.yaw)), Math.abs(wrap(yaw - (g.aimYaw ?? p.yaw)))), stare = near < BOX.turn && d < 14 && !p.state && clear(p.x, p.z, o.vx, o.vz, g.open), s = o.small ? 0.66 : 1, c = calm(g), lid = o.box === ONLY;
    b.look = cl(b.look + (stare ? dt : -dt * 1.5), 0, LOOK.fire + 0.5); o.noAim = b.look < LOOK.fire; const was = b.out; b.out = cl(b.out + (stare || lid ? -dt * 9 : dt * 4), 0, 1); if (was > 0.6 && b.out <= 0.6 && d < 12) g.app.audio.toy('plip', { vol: 0.5 });
    const go = b.mv > 0.25 && !stare; b.ph += go ? dt * 11 : 0; if (go) { const n = Math.floor(b.ph / Math.PI); if (n !== b.step) { b.step = n; if (d < 10) g.app.audio.toy('plip', { vol: 0.28, semi: n % 2 ? 3 : 0 }); } }
    const u = (T - o.born) / 0.34; if (u >= 1 && !b.down) { b.down = true; g.app.audio.toy('thump'); g.fx.puff(o.vx, 0.15, o.vz, ['#c98b4d', '#fff1d6'], 6, 0.26, 2.6, 1); } const drop = u < 1 ? (g.W.calm ? 0 : 3.4 * (1 - u * u)) : 0, k = b.look > LOOK.nerves ? cl((b.look - LOOK.nerves) * 3, 0.4, 1) * (g.W.calm ? 1 / 3 : 1) : 0, land = u >= 1 ? 0.16 * Math.exp(-(u - 1) * 2.6) * Math.cos((u - 1) * 7) : 0, bob = go ? Math.abs(S(b.ph)) * 0.09 * c : 0, y = drop + (0.42 * b.out + bob) * s;
    const O = B.o; feet(B, o.vx, o.vz, yaw, go ? b.dir : yaw, go ? b.ph : 0, b.out, s, drop); O.rotation.set(0, yaw + S(T * 47) * 0.05 * k, (go ? S(b.ph) * 0.07 * c : 0) + S(T * 53) * 0.035 * k, 'YXZ'); O.position.set(o.vx + S(T * 61) * 0.03 * k, y, o.vz); O.scale.set(s * (1 + land * 0.5), s * (1 - land) * (g.W.calm && u < 1 ? Math.max(0.05, u) : 1), s * (1 + land * 0.5)); O.updateMatrix(); B.crate.put(O.matrix);
    { /* in view it looks up. Otherwise it looks where it is going, or at you */ const side = go ? cl(S(b.dir - yaw) * 0.09, -0.07, 0.07) : 0, q = B.q; for (const e of [-1, 1]) { q.position.set(e * 0.27 + (stare ? 0.06 : side), 1.05 + (stare ? 0.075 : 0), 0.555); q.updateMatrix(); B.eye.put(B.m.multiplyMatrices(O.matrix, q.matrix)); } if (o.box === GIFTED) { q.position.set(0.05, 1.44 + bob * 0.6, 0); q.updateMatrix(); B.gift.put(B.m.multiplyMatrices(O.matrix, q.matrix)); } }
    h.shade(o.vx, o.vz, 0.72 * s); return true;
  },
  on_unbox(g, m) {
    const o = g.mon.get(m.id); if (!o?.box) return true; const T = g.T, me = m.who >= 0 && !g.who(m.who); lift(g, o); if (me && (m.w === PLAIN || m.w === 5)) try { localStorage.fd_boxes = stored() + 1; } catch { /* not kept, then */ }
    if (m.w === NESTED) { o.box = PLAIN; o.small = true; o.b.look = Math.min(o.b.look, LOOK.nerves); o.b.down = true; g.app.audio.toy('boing', { semi: 5 }); return true; }
    if (m.w === ONLY) { g.mon.delete(m.id); g.pop(o.vx, 1.5, o.vz, 'Just a box', 'gold'); g.app.audio.toy('whistle'); return true; }
    if (m.w === 5) { g.mon.delete(m.id); const a = Math.atan2(o.vx - g.me.x, o.vz - g.me.z), B = kit(g); B.legs = { x: o.vx, z: o.vz, a: a + (o.id % 2 ? 0.8 : -0.8), t: 0, ph: 0 }; B.seen = true; g.app.audio.toy('yip'); return true; }
    o.box = 0; o.late = true; o.noAim = false; o.outT = T; o.born = T - 9; o.holdT = T + BOX.peace + (m.who < 0 ? 0 : BOX.dash); o.hit = 0; if (o.b) o.b.look = 0; g.hiT = T + LOOK.hi; for (const d of g.pops) d.className = 'ar-pop'; g.$.word.className = 'ar-word'; g.app.audio.toy(m.who < 0 ? 'yawn' : 'yip'); g.yell(o, m.who < 0 ? 'Hello?' : HI[g.hiN = ((g.hiN ?? -1) + 1) % HI.length], 1500); return true;
  },
  on_die(g, m) { const o = g.mon.get(m.id); if (o?.box) { g.mon.delete(m.id); lift(g, o); return true; } g.late_ = o?.late && m.who >= 0 && !g.who(m.who) && !g.short ? o : null; return undefined; },
  did_die(g) { const o = g.late_; if (o) { g.late_ = null; g.pop(o.vx, o.k.h, o.vz, `+${BOX.pay}`, 'gold'); } },
  drawn(g, dt, h) {
    const B = kit(g), O = B.o; for (let i = B.off.length; i--;) { const q = B.off[i]; q.t += dt; if (q.t > 1.1) { B.off.splice(i, 1); continue; } const u = q.t, k = calm(g); O.position.set(q.x + S(q.a) * 4.5 * u, q.y + 7.5 * u - 6.5 * u * u, q.z + Math.cos(q.a) * 4.5 * u); O.rotation.set(-7 * u * k, q.a, 5 * u * k, 'YXZ'); O.scale.setScalar(q.s * Math.min(1, (1.1 - u) * 4)); O.updateMatrix(); B.crate.put(O.matrix); }
    const L = B.legs; if (L && !g.over) { L.t += dt; L.ph += dt * 19; if (L.t > 0.45) { const v = 5.2 * dt; for (const a of [0, 0.6, -0.6, 1.3, -1.3, 2.2]) { const x = L.x + S(L.a + a) * v, z = L.z + Math.cos(L.a + a) * v; if (clear(L.x, L.z, L.x + S(L.a + a) * 0.6, L.z + Math.cos(L.a + a) * 0.6, g.open, BODY)) { L.a += a; L.x = x; L.z = z; break; } } } if (L.t > 4) B.legs = null; else { feet(B, L.x, L.z, L.a, L.a, L.t > 0.45 ? L.ph : 0, Math.min(1, (4 - L.t) * 3), 1.1, L.t < 0.45 ? 0.5 * S(L.t * 7) : 0); h.shade(L.x, L.z, 0.4); } }
    if (g.over && B.seen && g.guests) { const a = -Math.PI / 2, b = (g.beat || 0) * Math.PI; feet(B, B.x0 - 0.9, 9.5, a, a, b, 1, 1.3, Math.abs(S(b)) * 0.25 * calm(g)); h.shade(B.x0 - 0.9, 9.5, 0.5); }
    B.crate.end(); B.foot.end(); B.gift.end(); B.eye.end();
  },
  curtain(g, x0) { kit(g).x0 = x0; },
  hush(g, t, cls, l) {
    const T = g.T; if (g.duel || g.train || cls === 'folk' || cls === 'run') return undefined; if (l < 3 && T < (g.hiT || 0) && !/^Wave/.test(t)) return true; if (cls === 'num') return T < (g.wordT || 0) || (g.bubO && T < g.bubO.t) ? true : undefined; if (l < 2 && g.hic?.busy) return true; /* one word at a time: nothing over a big one or over what somebody says */ if (l === 0 && (T < (g.wordT || 0) || (g.bubO && T < g.bubO.t))) return true; if (l === 0) { if (t === g.lastPop && T < g.lastPopT) return true; g.lastPop = t; g.lastPopT = T + 5; } if (t === 'Surprise!') return (g.wowN = (g.wowN || 0) + 1) > LOOK.wow ? true : undefined; if (l === 0) { if (/^\+\d+$/.test(t)) return price(g, t); if (/gold/.test(cls)) return undefined; if (T < (g.popT || 0)) return true; g.popT = T + (g.law ? LOOK.night : LOOK.pop); return undefined; } if (l > 2 || (l === 2 && !named(t))) return undefined;
    if (l === 1 && (g.law === 1 || g.law === 2)) return true; if (T - (g.bigT ?? -9) < LOOK.hush || T - (g.smallT ?? -9) < LOOK.word) return true; g.smallT = T; return undefined;
  },
  /** The portal has eight seconds of its own, whatever the wave does. */
  on_wave(g) { if (g.portalAt && g.T < g.portalAt.gone) { g.portal_ = g.portalAt; g.portalAt = null; } return undefined; },
  did_wave(g) { if (g.portal_) { g.portalAt = g.portal_; g.portal_ = null; } },
};
