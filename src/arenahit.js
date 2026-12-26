// The pictures for shared/arenahit.js.
import * as THREE from 'three';
import { KINDS, PUNCH } from '../shared/arena.js';
import { clear } from '../shared/fair.js';
import { LONG, free, heavy, row } from '../shared/arenahit.js';
import { ball, box } from './avatar.js';
import { Clay, K, P, bit, cyl, eye, glove, held, toy } from './fair.js';
import { buzz } from './phone.js';

const S = Math.sin, C = Math.cos, cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, wrap = (a) => Math.atan2(S(a), C(a)), ease = (u) => u * u * (3 - 2 * u), pick = (l) => l[Math.floor(Math.random() * l.length)];
/** Seconds of the pictures, but tells, known: counts. */
const FIST = { out: LONG.out / 1000, fly: LONG.fly / 1000, back: 0.14, tock: 0.42, tell: 6, tells: 5, known: 2, wait: 1.5, dwell: 1 }, FACE = { fly: 0.42, stay: 1.15, slip: 0.35 }, ENDS = { far: 17, most: 6, near: 3 };
const WAIT = ['Hey!', 'Wait!', 'Come back!'], SKIN = { 0: ['#8fd14f', '#c6ec8c', '#d8468a'], 1: ['#ff8a1f', '#ffbe6e', '#3b8f3f'], 3: ['#e9e4ff', '#ffffff', '#e9e4ff'] };

// ---------- figures ----------
/** A coil from here to z = 1. */
function spring() { class Coil extends THREE.Curve { getPoint(t, p = new THREE.Vector3()) { const a = t * 6.2832 * 6; return p.set(C(a) * 0.1, S(a) * 0.1, t); } } return new Clay().add(new THREE.TubeGeometry(new Coil(), 84, 0.02, 4), '#d6900f').done(); }
/** A small figure. */
function little() { const k = new Clay(), pink = '#ffb0cf'; for (const s of [-1, 1]) k.add(cyl(0.055, 0.06, 0.26, 7), pink, s * 0.12, 0.17).add(ball(0.09, 8, 6).scale(1, 0.6, 1.5), pink, s * 0.13, 0.05, 0.05).add(cyl(0.05, 0.045, 0.3, 7).rotateZ(s * 0.75).rotateX(-0.5), pink, s * 0.24, 0.56, 0.2).add(ball(0.075, 8, 6), pink, s * 0.1, 0.42, 0.33); k.add(ball(0.3, 14, 11).scale(1, 1.25, 0.95), pink, 0, 0.62).add(cyl(0.29, 0.24, 0.24, 14), '#37c8f0', 0, 0.39); for (let i = 0; i < 8; i++) k.add(box(0.05, 0.25, 0.03, 0.01), '#fffbe8', S(i * 0.785 + 0.4) * 0.27, 0.39, C(i * 0.785 + 0.4) * 0.27, i * 0.785 + 0.4); for (const s of [-1, 1]) eye(k, s * 0.11, 0.84, 0.22, 0.105); k.add(ball(0.055, 8, 6).scale(1, 1.3, 0.5), '#7a1f3a', 0, 0.68, 0.28); for (const s of [-0.5, 0, 0.5]) k.add(new THREE.ConeGeometry(0.022, 0.17, 4).rotateZ(-s), K, s * 0.1, 1.02); return k.done(); }
/** A figure for one of the kinds. It looks along z. */
function upended() { const k = new Clay(), b = '#4fb8c9', d = '#37889c'; k.add(ball(0.86, 18, 13).scale(1.05, 0.98, 0.92), P, 0, 1.12, -0.3); for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 26 * 1.25, a = i * 2.4, r = Math.sqrt(1 - y * y); k.add(ball(0.1, 7, 5), '#f4402c', C(a) * r * 0.88, 1.12 + y * 0.82, -0.3 + S(a) * r * 0.77); } k.add(ball(0.78, 16, 12).scale(1.02, 0.72, 1.1), b, 0, 0.6, 0.55).add(new THREE.TorusGeometry(0.66, 0.07, 6, 20).rotateX(0.75), '#f4402c', 0, 0.98, 0.26);
    for (const s of [-1, 1]) { k.add(cyl(0.17, 0.17, 0.7, 9), b, s * 0.4, 0.42, -0.62).add(box(0.36, 0.44, 0.2, 0.07), K, s * 0.42, 0.22, -1.06).add(cyl(0.2, 0.17, 0.8, 9).rotateX(1.35).rotateY(s * 0.75), b, s * 0.95, 0.28, 0.95).add(ball(0.36, 12, 9).scale(1, 0.85, 1), d, s * 1.3, 0.3, 1.3); eye(k, s * 0.15, 0.5, 1.62, 0.12, s * 0.03, 0.03); } k.add(cyl(0.62, 0.66, 0.22, 14).scale(1, 1, 0.7), '#f4402c', 0, 0.16, -0.7).add(ball(0.35, 13, 10).scale(1.2, 0.8, 1), b, 0, 0.28, 1.5).add(box(0.5, 0.08, 0.1, 0.03), d, 0, 0.64, 1.68); return k.done(); }
/** A flat figure, two wide. */
function pressed(kind) {
    const [skin, pale, shirt] = SKIN[kind], k = new Clay(), flat = (r, sx, sy, c, x, y, z) => k.add(ball(r, 18, 11).scale(sx, sy, 0.22), c, x, y, z), ghost = kind === 3;
    if (ghost) { flat(0.62, 1.25, 1, skin, 0, 0.02, 0); for (let i = 0; i < 5; i++) k.add(new THREE.ConeGeometry(0.17, 0.34, 4).rotateX(Math.PI).scale(1, 1, 0.3), skin, -0.56 + i * 0.28, -0.52 - (i % 2) * 0.06, 0); } else { flat(0.42, 1.25, 0.7, shirt, 0, -0.56, -0.06); flat(0.62, 1.22, kind ? 0.82 : 0.88, skin, 0, 0.08, 0); }
    if (kind === 1) { for (const x of [-0.42, -0.15, 0.15, 0.42]) flat(0.3, 0.5, 1.5, '#ff9d3c', x, 0.08, 0.05); k.add(cyl(0.06, 0.1, 0.28, 6).rotateZ(0.4), '#3b8f3f', 0.05, 0.64, 0); } if (!kind) for (const x of [-0.2, -0.05, 0.1, 0.24]) k.add(new THREE.ConeGeometry(0.05, 0.3, 4).rotateZ(-x * 1.4), K, x, 0.66, 0);
    flat(0.24, 1.3, 0.8, pale, -0.42, -0.12, 0.11); flat(0.2, 1.2, 0.8, pale, 0.44, -0.1, 0.11); flat(0.15, 1.35, 0.85, pale, 0.02, 0.02, 0.15); /* the pale parts */ for (const [s, r, x, y] of [[-1, 0.25, 0.04, 0.05], [1, 0.19, -0.06, -0.04]]) { flat(r, 1, 1.08, '#fffbe8', s * 0.27, 0.3, 0.13); flat(r * 0.36, 1, 1, K, s * 0.27 + x, 0.3 + y, 0.2); }
    flat(0.24, 1.35, 0.72, '#5a1433', 0.02, -0.27, 0.14); flat(0.15, 1.1, 1, '#ff7fa8', 0.13, -0.36, 0.19); if (!ghost) for (const x of [-0.17, -0.02, 0.17]) k.add(box(0.09, 0.1, 0.03, 0.01), '#fffbe8', x, -0.16, 0.2);
    for (const s of [-1, 1]) { const x = s * 0.86, y = s > 0 ? 0.02 : 0.2; if (!ghost) k.add(cyl(0.07, 0.09, 0.5, 7).rotateZ(s * 1.05).scale(1, 1, 0.4), kind ? shirt : skin, s * 0.62, y - 0.24, -0.03); flat(0.17, 1, 1.05, kind === 1 ? '#3b8f3f' : skin, x, y, 0.08); flat(0.11, 1, 1, kind === 1 ? '#7fcf5a' : pale, x, y, 0.14); for (let i = 0; i < 4; i++) { const a = s * (-0.75 + i * 0.5), fx = x + S(a) * 0.25, fy = y + C(a) * 0.25; k.add(new THREE.CapsuleGeometry(0.052, 0.14, 4, 8).rotateZ(-a).scale(1, 1, 0.4), kind === 1 ? '#3b8f3f' : skin, fx, fy, 0.08); flat(0.05, 1, 1, kind === 1 ? '#7fcf5a' : pale, x + S(a) * 0.33, y + C(a) * 0.33, 0.12); } }
    return k.done();
}

// ---------- helpers ----------
/** A tone of our own that glides. */
function glide(g, f0, f1, d, v, type = 'triangle') { const a = g.app.audio; if (!a.on || !a.c || !a.sfx || v < 0.004) return; const t = a.c.currentTime, o = a.osc(type, f0, t, d, a.sfx, v); o.frequency.exponentialRampToValueAtTime(f1, t + d * 0.9); }
const loud = (g, x, z) => cl(1.35 - Math.hypot(x - g.me.x, z - g.me.z) / 14, 0, 1), sing = (g, n, d, semi = 0) => g.app.audio.toy?.(n, { semi, vol: loud(g, d.x ?? d.vx, d.z ?? d.vz) });
/** Would an ordinary punch hit somebody? The same sum as the referee's. */
function close(g, k, a) { const p = g.me, fx = -S(a), fz = -C(a); for (const o of g.mon.values()) { if (o.air) continue; const dx = o.vx - p.x, dz = o.vz - p.z, d = Math.hypot(dx, dz) || 0.01; if (d - o.k.r * 0.7 < k.reach && (d < 1.2 + o.k.r * 0.7 || (dx * fx + dz * fz) / d > C(k.wide)) && clear(p.x, p.z, o.vx, o.vz, g.open)) return true; } return false; }
/** The first one in line. */
function inLine(g, a) { const p = g.me, fx = -S(a), fz = -C(a), w = C(LONG.wide); let best = null, bd = LONG.reach; for (const o of g.mon.values()) { if (o.air || (o.late && g.T < o.holdT) || g.T - o.born < (tough(o) ? 0.9 : LONG.seen)) continue; const dx = o.vx - p.x, dz = o.vz - p.z, d = Math.hypot(dx, dz) || 0.01; if (d - o.k.r * 0.7 < bd && (dx * fx + dz * fz) / d > w && clear(p.x, p.z, o.vx, o.vz, g.open)) { best = o; bd = d - o.k.r * 0.7; } } return best; }
const tough = (o) => !!o.box || heavy(o.kind, o.size, !!o.name && !o.k.boss);
/** Starts one picture. who: 0 me, 1 the friend. */
function shoot(g, who, s, o, a) { const H = g.reach_, q = H.arm[who]; Object.assign(q, { on: true, t: g.T, s, o, a, tock: !!o && tough(o), got: false, sure: !!who, hit: false, end: 0 }); glide(g, 160, 900, 0.22, who ? 0.1 * loud(g, g.you.tr.x, g.you.tr.z) : 0.13); return q; }
/** The way from one place to the other, always in view. */
function yank(g, who, o) { const t = Math.max(g.T, g.reach_.arm[who].t + FIST.out); o.yank = { t, x: o.vx, z: o.vz, who, y: o.y || 0, on: false, show: !!g.reach_.show }; o.spin = 0; }
/** The place of its owner. */
const puller = (g, w) => (w ? g.you.tr : g.me);
/** Where the chest of o is. */
function chest(g, o, v) { return v.set(o.vx, o.k.h * o.size * g.sizeOf() * 0.6 + (o.y || 0), o.vz); }
/** One picture: where it is just now, from v0 (its owner) outwards. False: it is over. */
function along(g, q, v0, v1, dt) {
    const T = g.T, u = T - q.t, live = q.o && g.mon.get(q.o.id) === q.o ? q.o : null, H = g.reach_; if (live) chest(g, live, q.at); else if (!q.o || !q.aimed) q.at.set(v0.x - S(q.a) * LONG.short, 1.25, v0.z - C(q.a) * LONG.short); q.aimed = true; let e = u < FIST.out ? 1 - (1 - u / FIST.out) ** 2 : 1, wob = 0;
    if (u >= FIST.out && !q.hit) { q.hit = true; if (q.tock) { glide(g, 420, 210, 0.09, 0.2, 'square'); g.app.audio.toy('thump', { semi: 5, vol: 0.8 }); if (!q.o?.b && g.T > (H.tockT || 0)) { H.tockT = g.T + 6; g.pop(q.at.x, q.at.y + 0.9, q.at.z, 'Tock!', 'hot'); } /* the sound is always there, the word only now and then */ if (live) live.rv += live.k.boss ? 0.6 : 1.6; } q.end = q.tock ? u + FIST.tock : u + 0.03; }
    const y = live?.yank; if (q.got && y) { if (!y.done) q.end = u + 0.05; } else if (!q.sure && q.o && !q.tock && u < 0.55) q.end = Math.max(q.end, u + 0.02); /* it waits for the referee's answer */
    if (q.hit && u > q.end) { e = 1 - (u - q.end) / FIST.back; if (e <= 0) { q.on = false; return false; } } if (q.tock && u >= FIST.out) wob = S((u - FIST.out) * 62) * 0.32 * Math.exp(-(u - FIST.out) * 7); v1.lerpVectors(v0, q.at, e * (live && !q.got ? 0.94 : 0.9)); if (wob) { v1.x += C(q.a) * wob; v1.z -= S(q.a) * wob; v1.y += Math.abs(wob) * 0.5; } H.e = e; return true;
}
function stretch(m, a, b) { const d = a.distanceTo(b); m.visible = d > 0.25; if (!m.visible) return; m.position.copy(a); m.lookAt(b); const w = 0.85 + Math.min(1, d / 8) * 1.1; m.scale.set(w, w, d); }
/** The hint: on the button if there is one, otherwise on the picture of the left hand. */
function hint(g) {
    const H = g.reach_, T = g.T; if (T < H.look) return; H.look = T + 0.25; if (H.known >= FIST.known || H.tells >= FIST.tells || T < H.tellT || g.me.state || H.show || T < (H.shownT ?? -9) + FIST.wait || (g.link.bot && !H.shown && T < 30)) return; const a = g.aimYaw ?? g.me.yaw, o = inLine(g, a); if (!o || tough(o) || (o.k.boom && g.short)) return; for (const q of g.mon.values()) if (Math.hypot(q.vx - g.me.x, q.vz - g.me.z) < 3) return; if (Math.hypot(o.vx - g.me.x, o.vz - g.me.z) < 3.6) return;
    H.tells++; H.tellT = T + FIST.tell; H.wob = T; if (g.inp === 'touch') { const c = g.W.calm ? 0.35 : 1; H.btn ||= g.root.querySelector('.ar-b.punch'); H.btn?.animate([0, -14, 13, -11, 9, 0].map((r, i) => ({ transform: `rotate(${r * c}deg) scale(${1 + (i && i < 5 ? 0.16 : 0) * c})` })), { duration: 500, easing: 'ease-in-out' }); }
}
/** A small word: every third time, one at a time, and never where a price is. */
function word(g, d, h, l) { const H = g.reach_; if (d.dear || g.T < (H.wordT || 0) || (H.words = (H.words || 0) + 1) % 3 !== 1) return; H.wordT = g.T + 1.3; g.pop(d.x, h, d.z, pick(l)); }

/** Is something else on the screen, or about to begin? */
const silly = (g) => { const x = g.hic; return !!x?.at && performance.now() < (x.till || x.at + 15000) + 800; };

// ---------- close to the camera ----------
function onGlass(g, o, m, w) {
    const H = g.reach_, d = { o, x: w.x, z: w.z, y: w.y, t: 0, play: null }; H.faces = (H.faces || 0) + 1; H.faceK = o.kind; H.side = Math.random() < 0.5 ? -1 : 1; o.lost &= 64; g.snd('launch');
    d.play = (q, h, dt) => {
        const cam = g.W.cam, tan = Math.tan(cam.fov * Math.PI / 360), D = 0.62, u = q.t / FACE.fly, f = H.face[o.kind], s0 = g.sizeOf() * o.size; if (u < 1) { const p = g.me, a = Math.atan2(w.x - p.x, w.z - p.z), e = u * u * 0.6 + u * 0.4, far = mix(Math.hypot(w.x - p.x, w.z - p.z), 0.75, e); h.put(o.kind, p.x + S(a) * far, p.z + C(a) * far, a + Math.PI, g.T * 30, 1, 0, 1, s0 * mix(1, 0.8, u), mix(w.y, 1.62 - o.k.h * 0.75 * s0, e) + 2.2 * 4 * u * (1 - u) * (1 - u * 0.5), -6.283 * ease(u), 1, H.ex0); return false; }
        const v = q.t - FACE.fly, end = FACE.stay + FACE.slip; if (v > end) { f.visible = false; return true; } if (!f.visible) { f.visible = true; g.snd('splat'); sing(g, 'thump', g.me, -3); sing(g, 'blub', g.me, -4); buzz(35); g.W.shake = Math.max(g.W.shake, 0.7); } const hw = tan * cam.aspect * D, hh = tan * D, s = Math.min(0.92 * hw, 0.74 * hh), k = Math.exp(-v * 9) * C(v * 24), slip = v > FACE.stay ? (v - FACE.stay) / FACE.slip : 0, creep = v > 0.6 ? 0.05 * ease(cl((v - 0.6) / 0.3, 0, 1)) : 0;
        if (v > 0.6 && !q.a) { q.a = 1; glide(g, 1200, 900, 0.16, 0.045, 'sine'); } if (slip > 0 && !q.b) { q.b = 1; glide(g, 1500, 620, 0.35, 0.07, 'sine'); } const twitch = v > 0.25 && v < FACE.stay ? S(v * 38) * 0.012 * (v > 0.5 && v < 0.62 ? 3 : 1) : 0;
        f.position.set(H.side * hw * 0.03, -0.05 * hh - 0.8 * s - hh * (creep + 1.9 * slip * slip), -D); f.rotation.set(0, 0, H.side * (0.2 + 0.12 * creep * 20 * 0.5 + 0.35 * slip) + twitch); f.scale.set(s * (1 + 0.3 * k) * (1 - 0.12 * slip), s * (1 - 0.24 * k) * (1 + 0.3 * slip + creep), s); return false;
    };
    g.dead.push(d); return true;
}

// ---------- one picture for each kind ----------
/** The last hit still shows for a moment. */
const wink = (d) => Math.max(0, 0.8 - d.t * 6) * (d.o.lamp ?? 0);
const GO = {
    /** The lower half has a timing of its own. */
    0: (g, d, h, dt) => {
        const o = d.o, t = d.t, X = g.fx, L = d.L, s = d.s, f = cl((t - 0.1) / 0.16, 0, 1), v = t - 0.26, run = t > 0.62, blink = wink(d); if (d.b < 1 && f >= 1) { d.b = 1; sing(g, 'thump', d); X.puff(d.x, 0.15, d.z, ['#d8468a', '#8fd14f'], 5, 0.25, 2.6, 1); }
        if (run) { if (d.b < 2) { d.b = 2; sing(g, 'yip', d); word(g, d, 1.5 * s, WAIT); g.reach_.legs++; } d.ph += dt * 24; const w = d.a - d.turn * 1.15 * ease(cl((t - 0.8) / 0.6, 0, 1)) + S((t - 0.62) * 9) * 0.5, l = 4 * dt; d.gx += S(w) * l; d.gz += C(w) * l; d.w = w; } else d.ph = t > 0.34 ? S(t * 60) * 0.5 : 0;
        if (t < 2.2) { const out = t > 2.05 ? (2.2 - t) / 0.15 : 1; L.lost = 64; L.hz = 0; h.put(0, d.gx, d.gz, run ? d.w : d.yaw, d.ph, 0, 0, 1, s * out, run ? Math.abs(S(d.ph)) * 0.12 : 0, run ? 0.12 : 0, 1, L); L.lost = 128 | (o.lost & 7); const to = Math.atan2(d.gx - d.x, d.gz - d.z); d.look = d.look + wrap((run ? to : d.yaw) - d.look) * Math.min(1, dt * 9); L.hz = run ? 0 : 0.2 * f; h.put(0, d.x - S(d.yaw) * 0.25 * f, d.z - C(d.yaw) * 0.25 * f, d.look, g.T * 9, run ? 1 : 0.2, blink, 1, s * out, -0.56 * f * f * s, 0, v > 0 ? 1 - 0.3 * Math.exp(-v * 8) * C(v * 24) : 1, L); return false; }
        X.puff(d.gx, 0.4, d.gz, ['#4a3f7a', '#fff1d6'], 6, 0.3, 3); X.puff(d.x, 0.6, d.z, ['#8fd14f', '#d8468a'], 8, 0.3, 3); sing(g, 'pop!', d); return true;
    },
    /** First kind. */
    1: (g, d, h, dt) => {
        const t = d.t, X = g.fx, L = d.L, D = [0.44, 0.34, 0.24], H = [1.9, 1, 0.45], s = d.s; let u = t, i = 0; while (i < 3 && u > D[i]) u -= D[i++]; if (i !== d.b) { d.b = i; sing(g, i < 3 ? 'boing' : 'blub', d, 7 - i * 5); X.puff(d.gx, 0.12, d.gz, ['#ff8a1f', '#fff36b'], 4 + i * 2, 0.24, 2.6, 0.8); if (i === 3) { X.stain(d.gx, d.gz, 0.9, '#ff8a1f', 12); word(g, { x: d.gx, z: d.gz, dear: d.dear }, 0.9, ['Pie!']); } } if (t > 1.75) return true; L.lost = 128;
        if (i < 3) { const q = u / D[i], l = (3.1 - i * 0.7) * dt * d.go; d.gx += S(d.a) * l; d.gz += C(d.a) * l; const f = 1 - 0.16 * i, sq = 1 - 0.42 * Math.exp(-u * 16) + 0.12 * S(q * 3.14); L.foot = false; h.put(1, d.gx, d.gz, d.yaw, g.T * 20, 1, wink(d), 1, s, (H[i] * d.low * 4 * q * (1 - q) - 0.3 * f) * s, i < 2 ? q * 6.283 : 0, f * sq, L); } else { const v = t - 1.02; h.put(1, d.gx, d.gz, d.yaw, 0, 0, 0, 1, 0.62 * s * (t > 1.6 ? cl((1.75 - t) / 0.15, 0.01, 1) : 1), 0, 0, 0.24 + 0.09 * Math.exp(-v * 6) * C(v * 30), L); } return false;
    },
    /** Second kind. */
    2: (g, d, h, dt) => {
        const t = d.t, X = g.fx, L = d.L, s = d.s, a = cl((t - 0.72) / 0.42, 0, 1), th = 1.5 * a * a, v = t - 1.14, m = g.reach_.up[d.n]; L.lost = 64 | (d.o.lost & 7); if (d.b < 1) { d.b = 1; sing(g, 'dive', d, -7); } if (d.b < 2 && t > 0.3) { d.b = 2; word(g, d, 2.6 * s, ['Oh no.', 'Not again.', 'My trousers!']); } if (d.b < 3 && t > 0.72) { d.b = 3; sing(g, 'creak', d); }
        const cx = d.x + S(d.yaw) * 0.75 * s, cz = d.z + C(d.yaw) * 0.75 * s; if (v > 0 && d.b < 4) { d.b = 4; g.snd('quake'); X.ring(cx, cz, 3.4, 380, P); X.puff(cx, 0.3, cz, ['#c98b4d', P, '#4fb8c9'], 14, 0.45, 5, 1.8); g.W.shake = Math.max(g.W.shake, (g.W.calm ? 0 : 1.5) * loud(g, cx, cz)); sing(g, 'boing', d, -9); }
        if (v > 0.9) { m.visible = false; X.puff(cx, 0.7, cz, ['#4fb8c9', '#8fe0e6', P, '#f4402c'], 14, 0.45, 4); g.snd('splat'); return true; } if (v > 0) { const j = Math.exp(-v * 4.5) * C(v * 27) * 0.24, w = v > 0.72 ? S(v * 60) * 0.03 : 0; m.visible = true; m.position.set(cx, 0, cz); m.rotation.set(0, d.yaw + w, 0); m.scale.set(s * (1 + j * 0.5), s * (1 - j), s * (1 + j * 0.3)); h.shade(cx, cz, 1.25 * s); return false; }
        L.hz = t < 0.72 ? 0.32 * cl((t - 0.15) * 6, 0, 1) : -0.1; h.put(2, d.x, d.z, d.yaw, t < 0.72 ? 0 : g.T * 14, a > 0 ? 1 : 0, wink(d), 1, s, 0.35 * a, th - 0.1 * S(cl(t / 0.72, 0, 1) * 3.14), 1, L); return false;
    },
    /** Third kind. */
    3: (g, d, h, dt) => {
        const t = d.t, X = g.fx, L = d.L, H = g.reach_, O = X.o, s = d.s, u = cl((t - 0.08) / 1.1, 0, 1), run = t > 0.85; if (u < 1) { L.lost = d.o.lost & 64; h.put(3, d.x - S(d.a) * u * 1.6 + S(t * 9) * 0.3 * u, d.z - C(d.a) * u * 1.6, d.yaw + u * 2.5, g.T * 16, 0, wink(d), 1, s * (1 - u * u * 0.75), 3.8 * ease(u), -0.5 * u, 1 - 0.3 * u, L); }
        if (d.b < 1 && t > 0.3) { d.b = 1; g.snd('gasp'); word(g, d, 1.5, ['Eek!', 'Oops!', 'Brrr!']); } if (run) { if (d.b < 2) { d.b = 2; sing(g, 'giggle', d); H.cloth = true; } d.w = d.a - d.turn * 1 * ease(cl((t - 0.95) / 0.5, 0, 1)); d.gx += S(d.w) * 4.6 * dt; d.gz += C(d.w) * 4.6 * dt; d.ph += dt * 21; } if (t > 1.8) { X.puff(d.gx, 0.4, d.gz, ['#ffb0cf', '#37c8f0', '#fff'], 7, 0.28, 3); sing(g, 'pop!', d); return true; }
        const j = cl((t - 0.3) / 0.22, 0, 1), hop = run ? Math.abs(S(d.ph)) * 0.22 : 0.4 * 4 * j * (1 - j); O.position.set(d.gx, hop * s, d.gz); O.rotation.set(run ? 0.2 : 0, run ? d.w : d.yaw + (t > 0.55 ? S((t - 0.55) * 20) * 0.5 : 0), run ? S(d.ph) * 0.16 : 0); O.scale.setScalar(1.25 * s); O.updateMatrix(); if (H.n < 4) H.little.setMatrixAt(H.n++, O.matrix); O.rotation.set(0, 0, 0); h.shade(d.gx, d.gz, 0.35); return false;
    },
};

// ---------- the end of the evening ----------
/** Small extras in it. */
function after(g, h) {
    const H = g.reach_, T = g.T, cam = g.W.cam, E = H.last ||= { t: T, k: g.law || g.dawn_ || g.box_?.seen ? 0 : H.faces && (H.tidy ?? Math.random() < 1 / 3) ? 1 : H.legs > 1 ? 2 : 0, b: 0 }, t = T - E.t, tan = Math.tan(cam.fov * Math.PI / 360), hw = tan * cam.aspect, O = g.fx.o, X = H.ex0, toy_ = (n, semi = 0) => g.app.audio.toy(n, { semi, vol: 0.7 }), at = (x, y, z, s, sy = s) => { O.position.set(x, y, z); O.rotation.set(0, 0, 0); O.scale.set(s, sy, s); }, put = (k, ph, a) => { O.updateMatrix(); H.m.multiplyMatrices(cam.matrixWorld, O.matrix); h.putM(k, H.m, ph, a, 0, X); O.rotation.set(0, 0, 0); }; if (!E.k || !H.disc) return;
    if (E.k === 2) { const D = 34, m = H.disc, R = Math.min(hw * 0.3, tan * 0.24) * D, u = cl((t - 1.1) / 3.6, 0, 1), out = cl((t - 0.5) / 0.4, 0, 1), x = -hw * D * 0.5, y = tan * D * 0.5; m.visible = out > 0; m.position.set(x, y, -D); m.scale.setScalar(R * (out + 0.18 * S(out * 3.14)) || 0.01); if (t < 1.1 || u >= 1) return; const e = mix(1, 0.12, u * u), s = R * 0.85 * e; X.lost = 64; X.foot = true; for (const q of [-1, 1]) { at(x + mix(R * 0.95, 0, ease(u)) + q * 0.27 * s, y - R * mix(0.8, 0.05, u), -D + 3, s); O.rotation.y = Math.PI * 0.86; put(0, t * 11 + (q > 0 ? 0.5 : 0), 0); } X.lost = 0; if (E.b < 1) { E.b = 1; toy_('plip'); } else if (E.b < 6 && t > 1.1 + E.b * 0.28) toy_('plip', E.b++ % 2 ? 3 : 0); return; }
    if (t > 3.5) { H.rag.visible = H.mist.visible = false; return; } const D = 1.1, q = Math.min(hw, tan * 0.62) * D, up = ease(cl((t - 0.5) / 0.3, 0, 1)) * (1 - ease(cl((t - 3.15) / 0.3, 0, 1))), blow = cl((t - 0.95) / 0.45, 0, 1), w = cl((t - 1.55) / 1, 0, 1), a = w * 9.42, cx = q * 0.12, cy = -tan * D * 0.36, wx = cx + C(a) * q * 0.36 * (w ? 1 : 1.4), s = q * 0.86, glad = t > 2.6 ? Math.abs(S((t - 2.6) * 13)) : 0;
    at(cx + (w && w < 1 ? C(a) * q * 0.12 : 0), -tan * D - s * 1.25 + up * s * 1.12 + glad * s * 0.1, -D - 0.25, s, s * (1 + 0.1 * S(blow * 3.14))); put(1, t * 6, blow > 0 && blow < 1 ? 1 : 0.3); const m = H.mist, k = blow * (1 - w); m.visible = k > 0.02; m.position.set(cx + q * 0.3 * w, cy, -D + 0.05); m.scale.set(q * 0.55 * blow * (1 - 0.6 * w), q * 0.42 * blow, 1); m.material.opacity = 0.62 * Math.min(1, k * 2); const l = H.rag; l.visible = up > 0.1; l.position.set(wx, w > 0 && w < 1 ? cy + S(a * 2) * q * 0.12 : mix(-tan * D * 1.2, cy - q * 0.3, up), -D + 0.1); l.rotation.z = S(a) * 0.4; l.scale.setScalar(q * 0.3);
    if (E.b < 1 && t > 0.5) { E.b = 1; toy_('boing', 5); } if (E.b < 2 && blow > 0) { E.b = 2; toy_('puff'); } if (E.b > 1 && E.b < 5 && w > (E.b - 2) / 3) { glide(g, E.b % 2 ? 1500 : 1050, E.b % 2 ? 1050 : 1500, 0.24, 0.05, 'sine'); E.b++; } if (E.b === 5 && glad) { E.b = 6; toy_('giggle'); }
}

export const hooks = {
  open(g) {
    const grp = new THREE.Group(), add = (m) => { m.visible = false; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; grp.add(m); return m; }, V = () => new THREE.Vector3(), arm = () => ({ on: false, at: V() }), coil = spring(); g.g.add(grp); let known = 0; try { known = +localStorage.fd_reach || 0; } catch {}
    const H = g.reach_ = { grp, arm: [arm(), arm()], coil: [add(toy(coil)), add(toy(coil))], mitt: add(glove(false, 1, '#ffc91f', '#f4402c', true)), up: [], little: null, n: 0, face: {}, ex0: { lost: 0, hx: 0, hz: 0, tw: 0, foot: false, hat: 0 }, seq: { seq: [], fresh: false }, known, tells: 0, tellT: 0, look: 0, wob: -9, next: 0, legs: 0, a: V(), b: V(), m: new THREE.Matrix4(), q: new THREE.Matrix4(), eu: new THREE.Euler(0, 0, 0, 'YXZ') };
    const late = () => { if (g.gone) return; const up = upended(); H.up = [0, 1].map(() => add(toy(up))); const l = little(), im = H.little = new THREE.InstancedMesh(l, toy(l, 'hat').material, 4); im.count = 0; im.frustumCulled = false; im.castShadow = im.receiveShadow = false; grp.add(im); for (const k of [0, 1, 3]) { const f = H.face[k] = held(pressed(k)); f.visible = false; g.view.add(f); }
      const disc = new Clay().add(ball(1, 26, 16).scale(1, 1, 0.04), '#fff3b0'), rag = new Clay().add(box(1, 0.8, 0.1, 0.05), '#ffc91f'); for (const [x, y, q] of [[-0.4, 0.3, 0.2], [0.35, 0.5, 0.13], [0.45, -0.2, 0.17], [-0.2, -0.45, 0.12]]) { disc.add(ball(q, 10, 8).scale(1, 1, 0.1), '#f3dc86', x, y, 0.05); rag.add(ball(q * 0.6, 8, 6).scale(1, 1, 0.3), '#f4402c', x * 0.7, y * 0.6, 0.05); }
      H.disc = held(disc.done()); H.rag = held(rag.done()); H.mist = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false, depthWrite: false })); H.mist.userData.noInk = true; H.cam = new THREE.Group(); for (const m of [H.disc, H.rag, H.mist]) { m.visible = false; H.cam.add(m); } H.disc.material = H.rag.material = new THREE.MeshBasicMaterial({ vertexColors: true }); g.W.cam.add(H.cam); }; (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(late, { timeout: 4000 });
    /* the next thrust after this one is always the same move */ const own = g.fist; g.fist = (m, side) => { if ((!m || m === 'jab') && g.T < H.next && g.T >= g.rest && !g.me.state) { H.next = 0; g.autoT = g.T; return own.call(g, 'upper', side || 1); } return own.call(g, m, side); };
  },
  close(g) { const H = g.reach_; if (!H) return; const had = new Set(); for (const o of [...H.grp.children, ...Object.values(H.face), ...(H.cam?.children || [])]) for (const q of [o.geometry, o.material]) if (q && !had.has(q)) { had.add(q); q.dispose(); } H.grp.removeFromParent(); H.cam?.removeFromParent(); },
  /** The picture starts at once; what comes of it is up to the referee. */
  fist(g, m, side, a) {
    if (g.reach_) g.reach_.arm[0].on = false; const H = g.reach_, k = PUNCH[m], now = g.link.now(); if (!H || !k.reach) { if (H) row(H.seq, m, side, now, false); return; } const hit = close(g, k, a), can = !hit && m === 'jab' && free(H.seq, now), o = can ? inLine(g, a) : null, grab = !!o && !tough(o); row(H.seq, m, side, now, hit || grab); if (hit || m !== 'jab' || (!o && g.T < (H.empty || 0))) return; if (!o) H.empty = g.T + LONG.empty; shoot(g, 0, side, o, a); if (grab) H.next = g.T + LONG.turn;
  },
  did_punch(g, m) {
    const H = g.reach_, w = g.who(m.who), q = H?.arm[w]; if (m.m !== 'jab') for (const id of m.ids) { const o = g.mon.get(id); if (o?.yank) o.hit = 0; } if (!H || m.m !== 'jab') return; const id = m.tock ?? (m.far ? m.ids[0] : undefined), o = id === undefined ? null : g.mon.get(id); if (!o) { if (!w && q.on && !q.sure && !q.tock) { q.sure = true; if (q.o) H.next = 0; } return; }
    if (q.o !== o || g.T - q.t > 0.9) shoot(g, w, m.s, o, m.a); q.sure = true; if (m.tock !== undefined) { q.tock = true; return; } q.tock = false; q.got = true; o.hit = 0; /* one blink less */ yank(g, w, o); if (w) { if (H.show) g.quietT = g.T + 1.3; /* your own blaster pauses */ if (!g.link.bot) { H.shown = true; H.shownT = g.T + 1; } return; } o.holdT = Math.max(o.holdT, g.T + FIST.out + FIST.fly + FIST.dwell); H.next = Math.max(H.next, g.T + LONG.turn - 0.2); H.known++; try { localStorage.fd_reach = H.known; } catch {}
  },
  /** For these few seconds everything else on the screen is quiet. */
  on_show(g, m) { const H = g.reach_, o = g.mon.get(m.id); if (!H) return; H.show = { t: g.T, o }; if (o) o.holdT = g.T + 5; g.fx.still = true; for (const d of g.pops) d.className = 'ar-pop'; for (const k of ['hint', 'folk']) g.$[k].classList.remove('on'); g.lesT = 0; g.lesN = g.T + 4.5; g.app.audio.toy('boing', { semi: 7, vol: 0.6 }); },
  on_shown(g, m) { const H = g.reach_; if (!H?.show) return; if (H.show.o) H.show.o.holdT = g.T; H.show = null; g.fx.still = false; g.quietT = 0; g.lesN = g.T + FIST.wait; if (m.ok) { H.shown = true; H.shownT = g.T; } },
  hush(g, t, cls, l) { const s = g.reach_?.show; return s && g.T - s.t < 6 && l < 3 && !/^Wave/.test(t) ? true : undefined; },
  born(g, o) { const H = g.reach_; if (H?.cloth && o.kind === 3) { H.cloth = false; o.lost |= 64; } },
  /** On the way his place comes from the picture; after that from the referee. */
  where(g, o, px, pz, mv, dt) {
    const y = o.yank; if (!y) return; if (o.air) { o.yank = null; return; } const T = g.T, p = puller(g, y.who), u = (T - y.t) / FIST.fly, dx = y.x - p.x, dz = y.z - p.z, d = Math.hypot(dx, dz) || 1, to = Math.min(d, LONG.to); o.spin = 0; o.yaw = Math.atan2(-dx, -dz); if (u <= 0) { o.vx = y.x; o.vz = y.z; return; }
    if (!y.on) { y.on = true; g.snd('bonk'); if (!y.show) g.fx.star(y.x, o.k.h * 0.6, y.z, ['#ffc91f', '#e89a10'], 0.8); if (!y.who) { buzz(25); if (!g.W.calm) g.W.punch = Math.max(g.W.punch, 0.4); } if (!o.lord && !y.show) g.pop(y.x, y.who ? o.k.h * o.size + 0.4 : 1.5 + 0.36 * d, y.z, 'Come here!', 'hot'); }
    if (u < 1) { const e = u * (2 - u), q = mix(d, to, e) / d; o.vx = p.x + dx * q; o.vz = p.z + dz * q; return; } if (!y.done) { y.done = T; y.dx = p.x + dx / d * to; y.dz = p.z + dz / d * to; sing(g, 'boing', o, 4); g.fx.puff(y.dx, 0.15, y.dz, ['#c98b4d', '#fff1d6'], 5, 0.25, 2.6, 0.8); }
    const v = T - y.done, here = Math.hypot(o.vx - y.dx, o.vz - y.dz); if (y.free === undefined && (here < 1 || v > 0.7)) y.free = T; const k = y.free === undefined ? 0 : cl((T - y.free) / 0.2, 0, 1); o.vx = mix(y.dx, o.vx, k); o.vz = mix(y.dz, o.vz, k); if (v > 1.4) o.yank = null;
  },
  pose(g, o, P_) {
    if (o.kind === 2 && !(o.lost & 64) && o.hp <= 50 && o.size <= 1.5) { o.lost |= 64; o.oops = g.T; sing(g, 'dive', o, -5); g.pop(o.vx, 2.2 * o.size, o.vz, 'Oi!'); } if (o.oops) { const u = g.T - o.oops; if (u > 0.7) o.oops = 0; else { o.hz = 0.3; P_.flat *= 1 + 0.12 * Math.exp(-u * 6) * C(u * 30); } }
    const y = o.yank; if (!y || o.air) return undefined; const u = (g.T - y.t) / FIST.fly; if (u <= 0) return undefined; if (u < 1) { o.at = 1; o.foot = false; if (!g.W.calm) { P_.y += 0.7 * 4 * u * (1 - u); P_.tip = -1.15 * (u < 0.25 ? u * 4 : (1 - u) / 0.75); o.ph += 0.6; } return undefined; } const v = g.T - y.done; if (v < 0.6) { P_.flat *= 1 - 0.26 * Math.exp(-v * 9) * C(v * 13); P_.tip = 0.08 * S(v * 9) * Math.exp(-v * 4); o.at = 0.4; } else P_.tip += 0.09 * S(v * 7); return undefined;
  },
  begin(g) { const H = g.reach_; if (H) { H.n = 0; H.coil[0].visible = H.coil[1].visible = H.mitt.visible = false; if (g.over) for (const f of [...Object.values(H.face), ...H.up]) f.visible = false; } },
  /** Your own one, drawn in the world. */
  hand(g, h, i) {
    const H = g.reach_; if (!H) return; const T = g.T, w = T - H.wob; if (!i && w < 0.5 && g.inp !== 'touch') { h.rotation.z += S(w * 38) * 0.4 * (1 - w * 2); h.scale.multiplyScalar(1 + 0.25 * S(w * 6.28)); } const q = H.arm[0]; if (!q.on || i !== (q.s > 0 ? 1 : 0)) return; const f = g.W.fp, cam = g.W.cam, tan = Math.tan(cam.fov * Math.PI / 360), hw = tan * cam.aspect, sd = i ? 1 : -1; H.m.makeRotationFromEuler(H.eu.set(f.pitch, f.yaw, f.roll || 0)).setPosition(f.x, f.y, f.z); H.q.copy(H.m).invert();
    const a = H.a.set(sd * hw * 0.5, -tan * 0.62, -0.8).applyMatrix4(H.m), b = H.b; if (!along(g, q, a, b)) return; if (!g.arms[i] || g.arms[i].t > 0.2) g.arms[i] = { m: 'jab', t: 0.12, s: q.s }; stretch(H.coil[0], a, b); const far = a.distanceTo(b), s = h.scale.x; b.applyMatrix4(H.q); h.position.copy(b); h.rotation.set(0.05, 0, sd * 0.5); h.scale.setScalar(Math.max(s, 1) * (1 + far * 0.13)); h.userData.o.visible = false; h.userData.f.visible = true;
  },
  drawn(g, dt, h) {
    const H = g.reach_; if (!H) return; if (g.over) after(g, h); if (H.little) { H.little.count = H.n; if (H.n) H.little.instanceMatrix.needsUpdate = true; } const q = H.arm[1], y = g.you.tr; if (g.over) return; if (!q.on) { /* higher up, big enough for a phone */ const s = H.show, u = s ? g.T - s.t : 9; if (!s || u > 4 || H.arm[1].t > s.t) return; const m = H.mitt, k = Math.min(1, u * 5); m.visible = true; m.position.set(y.x + C(g.me.yaw) * 0.55, 2.7 + 0.12 * Math.abs(S(u * 11)) * (g.W.calm ? 0 : 1), y.z - S(g.me.yaw) * 0.55); m.rotation.set(Math.PI / 2, 0, 0.35 * S(u * 11) * (g.W.calm ? 0.3 : 1)); m.scale.setScalar(1.5 * k); return; } const a = H.a.set(y.x - S(q.a) * 0.45 + C(q.a) * 0.3, 1.25, y.z - C(q.a) * 0.45 - S(q.a) * 0.3), b = H.b; if (!along(g, q, a, b)) return; stretch(H.coil[1], a, b); const m = H.mitt; m.visible = true; m.position.copy(b); m.lookAt(a); m.scale.setScalar(1.7);
  },
  screen(g) { if (g.reach_ && !g.over && g.t0) hint(g); },
  /** Does this one get a picture of its own? Not after a big hit. */
  ending(g, o, m, w) {
    const H = g.reach_, p = g.me, near = Math.hypot(w.x - p.x, w.z - p.z); if (!H || silly(g)) return undefined; /* not while something else is on the screen, or just before it: then the ordinary one */ if (m.glass) { if (w.mine && !g.W.calm && H.face[o.kind] && !(H.arm[0].on && H.arm[0].got)) return onGlass(g, o, m, w); if (!w.mine) { o.foot = false; g.dead.push({ o, x: w.x, z: w.z, y: w.y, t: 0, yaw: o.yaw, fly: true, way: 1, vx: w.dx * -7, vz: w.dz * -7, vy: 8 }); return true; } }
    if (!(m.who >= 0) || m.how || m.big || m.up || o.kind > 3 || o.air || o.snowed || o.st === 7 || o.st === 5 || near > ENDS.far || o.stk || o.pile || (g.law && (o.size < 0.8 || o.size > 1.5)) || (o.kind === 0 && m.part === 1 && o.id % 2) || (o.kind === 3 && !H.little)) return undefined; let n = 0, tw = 0; for (const d of g.dead) if (d.play) { n++; if (d.o.kind === 2) tw |= 1 << d.n; } if (n >= ENDS.most || (o.kind === 2 && (tw === 3 || !H.up.length))) return undefined;
    const lat = (w.x - p.x) * C(p.yaw) - (w.z - p.z) * S(p.yaw), side = Math.abs(lat) > 0.4 ? (lat > 0 ? 1 : -1) : o.id % 2 ? 1 : -1, tight = near < ENDS.near, s = g.sizeOf() * o.size * (tight ? 0.8 : 1), x = w.x + (tight ? w.dz * side : 0), z = w.z - (tight ? w.dx * side : 0), yaw = Math.atan2(p.x - x, p.z - z), d = { o, x, z, gx: x, gz: z, y: 0, t: 0, b: 0, ph: 0, s, yaw, look: yaw, a: 0, w: 0, go: 1, turn: side, low: tight ? 0.5 : 1, n: tw & 1 ? 1 : 0, dear: !!(w.mine && m.pay && !g.short), L: { lost: 0, hx: 0, hz: 0, tw: 0, foot: true, hat: 0 }, play: null };
    if (o.kind === 0) { g.snd('gasp'); d.a = w.a + side * 1.75; } else if (o.kind === 1) { d.a = yaw - side * 0.45; d.go = cl((near - 4.8) / 2.6, -0.6, 1); } else if (o.kind === 2) d.yaw -= side * 0.62; else { sing(g, 'flap', o); d.a = w.a + side * 1.3; } const f = GO[o.kind]; d.play = (q, h, dt) => f(g, q, h, dt); g.dead.push(d); return true;
  },
};
