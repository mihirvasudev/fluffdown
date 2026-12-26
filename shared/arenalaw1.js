// An evening with a rule of its own. Rules only, the pictures are in src/arenalaw1.js.
// In the messages to the page: q: group, l: ids in order, free, ms: milliseconds, n: which part.
import { PUNCH } from './arena.js';
import { BODY, GUNS, blocked, clear, downhill, slide } from './fair.js';
import { clock, over } from './arenarun.js';
/** Numbers of this evening. hp: in hits of the first blaster, rest, step, air, late, quick: seconds, reach: metres, wide: radians, first: a count. */
export const PILE = { hp: 4, rest: 0.32, slow: 0.85, step: 0.9, air: 0.5, reach: 9.5, wide: 0.2, stand: 1.4, stroll: 3, keep: 8, far: 13, lob: 3.4, floors: 1, first: 3, quick: [0.6, 0.35], late: [170, 200, 224] };
const T_ = (v) => v || -9, r2 = (v) => Math.round(v * 50) / 50, SH = 0, IMP = 1, BRUTE = 2, CLOWN = 5, GLOB = 11, off = (a, b) => Math.abs(((((a - b) % 6.28319) + 9.42478) % 6.28319) - 3.14159);
/** The parts of the evening: kinds in order, seconds, how many groups at once. */
export const ACTS = [
    { secs: 0, at: 1, l: [[SH, SH, SH]], coat: true },
    { secs: 24, at: 3, l: [[SH, IMP], [SH, SH, IMP], [BRUTE, IMP], [SH, SH, SH], [IMP, IMP, IMP, IMP]] },
    { secs: 40, at: 4, l: [[SH, SH, SH, SH], [IMP, IMP, IMP, IMP, IMP], [BRUTE, SH, IMP, IMP], [SH, CLOWN, SH, SH], [SH, SH, IMP, SH, IMP]] },
];
export const TALL = [BRUTE, SH, SH, IMP, SH, SH, IMP, SH, SH, IMP, SH];

const night = (a) => a.pl ||= { act: -1, at: 0, sent: 0, pace: 0, l: [], n: 0, king: null };
const people = (a) => a.p.filter((p) => !p.bot).length, low = (q) => q.l[0], angle = (p, m) => Math.atan2(p.x - m.x, p.z - m.z);
/** Is it roughly in this person's view? */
const sees = (a, p, m, wide = 0.36) => { const d = Math.hypot(m.x - p.x, m.z - p.z); return d < 14 && (d < 0.6 || off(angle(p, m), p.yaw) < wide) && clear(p.x, p.z, m.x, m.z, a.open, 0.2); };
const tell = (a, q) => a.ev({ k: 'pile', q: q.n, l: q.l.map((m) => m.id), ...(q.coat ? { coat: 1, free: Math.max(0, Math.round((q.free - a.T) * 1000)) } : {}), ...(q.tall ? { tall: 1 } : {}) });
const free = (m) => { m.pile = null; m.apart = false; };

export function build(a, kinds, at, o = {}) {
    const s = night(a), base = GUNS[0].dmg * (o.hp || PILE.hp) * (people(a) > 1 ? 1.3 : 1), q = { l: [], n: ++s.n, t: a.T, rest: 0, free: 0, coat: false, tall: 0, ...o };
    q.l = kinds.map((k, i) => { const m = a.spawn(k, at, undefined, { wait: 1.3, slow: PILE.slow, exact: base * (k === BRUTE ? 2 : k === IMP ? 0.7 : 1), ...(q.tall && i === kinds.length - 1 ? { size: 0.42, name: 1, exact: GUNS[0].dmg * 16 } : {}) }); m.own = true; m.pile = q; return m; });
    if (q.coat) q.free = a.T + PILE.stand + PILE.stroll; q.rest = a.T + (q.tall ? 3 : 0.8); s.l.push(q); tell(a, q); return q;
}
/** For a moment nobody else of the group can be hurt. */
const pause = (q) => (q.tall ? (haste(q) ? PILE.quick[0] : PILE.floors) : PILE.rest), shut = (a, q) => { q.rest = a.T + pause(q); };
/** The pace: slow at first, then quicker. */
const haste = (q) => q.tall - (q.l.length - 1) >= PILE.first;
/** How far this step has got, 1: done. */
const ripe = (a, q) => (q.tall ? (a.T - q.rest) / (haste(q) ? PILE.quick[1] : Math.min(2.2, Math.max(0.3, (165 - clock(a)) / (q.l.length + 3)))) : 1);
/** The next state of the group. */
function uncoat(a, q) { q.coat = false; q.rest = a.T + 0.9; for (const m of q.l) m.dizzy = a.T + 1.1; low(q).wait = 0; a.ev({ k: 'coat', q: q.n }); }
/** The group ends as a whole, one after the other. soft: without harm. */
function topple(a, q, dir, soft) {
    const T = a.T, d = Math.hypot(dir[0], dir[1]) || 1, ids = [], ms = []; q.l.forEach((m, i) => {
        free(m); m.let = T + PILE.rest; m.hold = 0; m.lob = null; if (!i) { m.leg = 0; soft ? (m.dizzy = T + 1.2) : (m.flat = T + 1.6); return; }
        const s = PILE.air + i * 0.1; slide(m, dir[0] / d * i * PILE.step, dir[1] / d * i * PILE.step, 0.36, a.open); m.air = T + s; m.tumble = soft ? 1 : 2; m.by = m.last || a.p[0]; ids.push(m.id); ms.push(Math.round(s * 1000));
    }); q.l = []; a.ev({ k: 'topple', q: q.n, l: ids, ms, ...(soft ? { soft: 1 } : {}) });
}
/** One leaves the group, and the list closes up. */
function pull(a, q, m, p) {
    const T = a.T, w = angle(p, m), s = m.id % 2 ? 1 : -1; free(m); q.rest = T + PILE.rest; m.let = T + PILE.rest; m.air = T + 0.9; m.tumble = 2; m.by = p; slide(m, Math.cos(w) * 1.7 * s, -Math.sin(w) * 1.7 * s, 0.36, a.open); a.ev({ k: 'pull', id: m.id, x: r2(m.x), z: r2(m.z), ms: 900 });
}
/** Once a step: closes gaps in the list. */
function settle(a) {
    const s = night(a), T = a.T; for (const q of s.l) {
        const b = low(q); if (!b) continue; if (!q.tall && !q.coat && q.l.length > 1 && b.pile === q && a.mon.has(b.id) && T_(b.flat) > T) { const p = b.last || a.p[0]; topple(a, q, b.dir || [b.x - p.x, b.z - p.z], false); continue; }
        let one = q.tall || q.coat ? 1 : 0, l = q.l.filter((m) => { if (a.mon.get(m.id) !== m || m.pile !== q) return false; if (T_(m.air) > T && !one++) { free(m); return false; } m.air = 0; return true; });
        for (const m of l) if (q.tall || q.coat || m !== l[0]) m.ice = m.flat = m.snowed = 0;
        if (l.length !== q.l.length) {
            q.l = l; q.rest = Math.max(q.rest, T + pause(q)); const c = l[0]; if (!c) continue; if (c !== b) { c.x = b.x; c.z = b.z; c.wait = 0.25; } c.hold = 0; c.cool = Math.max(c.cool, 0.5); if (l.length < 2 && !q.tall) q.l = []; tell(a, { ...q, l });
            if (!q.l.length) { free(c); c.let = q.rest; }
        }
    } s.l = s.l.filter((q) => q.l.length);
}
/** Nobody in view for a while: the nearest group gets a new place in view, but not while that person is turning. */
function stray(a, dt) {
    const s = night(a), T = a.T, l = a.real(); if (a.next === Infinity) return; const lost = a.full ? 4 : 1.2; for (const p of l) {
        const v = off(p.yaw, p.yaw0 ?? p.yaw) / Math.max(0.05, dt); p.yaw0 = p.yaw; if (v > 2.2) p.turned = T; let near = null, bd = 1e9, seen = false;
        for (const m of a.mon.values()) { if (m.pile && low(m.pile) !== m) continue; if (sees(a, p, m)) { seen = true; break; } if (m === s.king || m.pile?.tall || m.pile?.coat || T_(m.air) > T || T_(m.flat) > T || m.hold > 0 || l.some((o) => o !== p && sees(a, o, m, 0.6))) continue; const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < bd) { bd = d; near = m; } }
        if (seen || !near) { p.lostT = T; continue; } if (T - (p.lostT ?? T) < lost || T - T_(p.turned) < 0.5) continue; const at = a.sight(p, 6, 8.5, 0.6); if (!at) continue; p.lostT = T; near.x = at[0]; near.z = at[1]; near.wait = 0.5; near.st = T; a.ev({ k: 'blink', id: near.id, x: at[0], z: at[1] });
    }
}
function presents(a) { const s = night(a); s.give = true; for (const p of a.p) if (!p.bot) { const l = [7, 9, 3, 11], [x, z] = a.handy(p); a.drop(x, z, 20 + l[Math.floor(a.rand() * l.length)]); } s.give = false; }
function turn(a) { const s = night(a); s.act++; s.at = a.T; s.sent = 0; for (const p of a.p) if (p.state === 1 || p.state === 2) a.stand(p); if (s.act) a.ev({ k: 'act', n: s.act }); }

/** The last part of the evening: distance, place in view, timing. */
function reign(a, q, m, dt) {
    const s = night(a), T = a.T, K = s.king, l = a.real(), p = l[0]; if (m.wait > 0) { m.wait -= dt; return; } if (!p) return;
    K.hp = K.max * Math.max(0.12, (q.l.length - 1) / q.tall); if (T > (q.lob ||= T + 4)) { q.lob = T + PILE.lob; const o = l[(q.who = (q.who || 0) + 1) % l.length], g = { x: o.x, z: o.z, r: 1.5, dmg: 14, at: T + 1.5 }; a.goo.push(g); a.ev({ k: 'goo', id: K.id, x: r2(g.x), z: r2(g.z), r: g.r, ms: 1500 }); }
    if (T > (q.say ||= T + 1.2) && (q.words ?? -1) < 3) { q.say = T + 6; a.ev({ k: 'shout', id: K.id, n: q.words = (q.words ?? -1) + 1, ms: 2400 }); } /* every line once */
    const d = Math.hypot(p.x - m.x, p.z - m.z) || 1, open = clear(p.x, p.z, m.x, m.z, a.open, 0.35), good = sees(a, p, m, 0.3) && open; if (open && d < PILE.far) q.lost = T; q.good = good ? T : q.good ?? T;
    if (T - (q.lost ?? T) > 1.5 || (T - q.good > 2 && T - T_(p.turned) > 0.4)) { const at = a.sight(p, 7, 9, 0.8); if (at) { q.lost = q.good = T; q.goal = null; m.x = at[0]; m.z = at[1]; m.wait = 0.5; a.ev({ k: 'blink', id: m.id, x: r2(at[0]), z: r2(at[1]) }); return; } }
    if (good && d > 6 && d < 10) { q.goal = null; return; } if (good && d <= 6) return a.retreat(m, (p.x - m.x) / d, (p.z - m.z) / d, 1.6 * dt, 0.5);
    if (!q.goal || T > q.goalT) { q.goal = a.sight(p, 7, PILE.keep, 0.8); q.goalT = T + 0.6; } if (!q.goal) return; const ex = q.goal[0] - m.x, ez = q.goal[1] - m.z, e = Math.hypot(ex, ez) || 1, [ux, uz] = clear(m.x, m.z, q.goal[0], q.goal[1], a.open, 0.35) ? [ex / e, ez / e] : downhill(a.fields[p.i], m.x, m.z), v = Math.min(e, (off(angle(p, m), p.yaw) < 0.5 && open ? 2 : 6) * dt); slide(m, ux * v, uz * v, 0.36, a.open);
}
/** Moves in short steps, with pauses. */
function scurry(a, m, dt) {
    const T = a.T, p = a.real()[0]; if (!p || T_(m.held) > T || T_(m.ice) > T || T_(m.flat) > T || T_(m.dizzy) > T) return; const d = Math.hypot(p.x - m.x, p.z - m.z) || 1; if (sees(a, p, m)) m.seenT = T;
    if (T - (m.seenT ??= T) > 1.1 || d > 9) { const at = a.sight(p, 4, 5.5, 0.5); if (at) { m.seenT = T; m.x = at[0]; m.z = at[1]; m.flat = T + 1.3; a.ev({ k: 'blink', id: m.id, x: r2(at[0]), z: r2(at[1]) }); return; } }
    if (T > (m.trip ||= T + 1.8)) { m.trip = T + 3.4; m.flat = T + 1.3; return; } const w = angle(m, p) + Math.sin(T * 1.7) * 1.25, back = d < 4.5 ? 1 : d > 7 ? -1 : 0, x = back ? Math.sin(w) * back : Math.cos(w) * Math.sign(Math.sin(T * 1.1)), z = back ? Math.cos(w) * back : -Math.sin(w) * Math.sign(Math.sin(T * 1.1)); slide(m, x * 3 * dt, z * 3 * dt, 0.36, a.open);
}

export const hooks = {
  waves(a, T) {
    if (a.next === Infinity) return true; const s = night(a); a.left = 0; if (clock(a) < 0.4) return true; if (s.act < 0) { if (!a.full) { a.wave = 5; a.short = true; } turn(a); } if (clock(a) > PILE.late[2]) return over(a, 0);
    const l = a.real(), p = l[(s.sent + s.act) % (l.length || 1)], A = ACTS[s.act], n = s.l.length; if (!p) return true;
    if (!A) {
        if (!s.king) { if (T < s.at + 1.2) return true; const q = build(a, [...TALL, GLOB], a.sight(p, 7.5, 9, 1.1) || a.sight(p, 5, 9, 0.8) || a.hole(), { tall: TALL.length, hp: clock(a) > 115 ? 3 : 5 }); s.king = q.l.at(-1); return true; }
        if (!a.mon.has(s.king.id)) return over(a, 4); return true;
    }
    const more = !s.sent || T < s.at + A.secs, most = A.coat ? 1 : A.at + (people(a) > 1 ? 1 : 0);
    if (more && T >= s.pace && n < most && a.mon.size < 6 + s.act * 4) { s.pace = T + (a.mon.size < 3 ? 0.5 : 1.6); const side = A.coat ? 0 : ((s.sent % 3) - 1) * 0.2, at = a.sight(p, 7, A.coat ? 7.8 : 8.5 + a.rand() * 2, 0.9, side) || a.hole(); build(a, A.l[s.sent++ % A.l.length], at, A.coat ? { coat: true } : {}); }
    if (!more && a.mon.size < (s.act ? 3 : 1)) { if (s.act === 1) presents(a); turn(a); s.pace = T + 0.8; } return true;
  },
  walk(a) { settle(a); for (const p of a.p) if (p.bot) p.box = a.T + 1; }, // the robot friend uses fewer kinds of attack here
  step(a, dt) { stray(a, dt); },
  move(a, m, dt) {
    const s = night(a), T = a.T, q = m.pile; if (m === s.king && !q) { if (T_(m.air) > T || m.air) return; scurry(a, m, dt); return true; } if (!q) return; const b = low(q); if (b !== m) { m.x = b.x; m.z = b.z; m.hold = 0; m.lob = null; m.wait = Math.min(m.wait, Math.max(0, b.wait)); return true; }
    if (q.tall) {
        if (q.l.length > 1) reign(a, q, m, dt); else if (m === s.king) { free(m); q.l = []; m.hp = m.max; m.wait = 0; m.dizzy = T + 1.1; m.let = T + 1.3; m.seenT = m.downT = T; a.ev({ k: 'ground', id: m.id }); a.after(600, () => a.mon.has(m.id) && a.ev({ k: 'shout', id: m.id, n: 4, ms: 2400 })); }
        return true;
    }
    if (!q.coat) return; if (T < q.t + PILE.stand) return true; m.wait = 0; const p = a.real()[0]; if (!p) return true; if (T > q.free + 5) { uncoat(a, q); return true; } // after a while it goes on by itself
    const d = Math.hypot(p.x - m.x, p.z - m.z) || 1; if (d > 3.6) { const v = (T < q.free ? 1.15 : 0.7) * dt; slide(m, (p.x - m.x) / d * v, (p.z - m.z) / d * v, 0.36, a.open); } return true;
  },
  land(a, m) { const T = a.T; if (m === night(a).king) { m.dizzy = T + 0.8; return true; } if (!m.tumble) return; if (m.tumble > 1) { m.flat = T + 1.1; m.hp = Math.min(m.hp, GUNS[0].dmg * 0.9); } m.dizzy = T + (m.tumble > 1 ? 1.6 : 1); m.tumble = 0; return true; },
  struck(a, m, p) { const q = m.pile; if (q && !q.tall && low(q) === m) topple(a, q, [m.x - p.x, m.z - p.z], true); },
  hurt(a, m, dmg, p) {
    const s = night(a), T = a.T, q = m.pile, A = ACTS[s.act], late = Math.max(clock(a) > PILE.late[1] ? 4 : clock(a) > PILE.late[0] ? 2 : 1, A ? 1 + Math.max(0, T - s.at - A.secs - 6) / 6 : 1 + Math.max(0, T - s.at - (s.at - (a.lawT || 0) > 115 ? 15 : 45)) / 8); if (m === s.king) m.snow = 0; if (T < (m.let || 0) || T_(m.held) > T) return false; if (m === s.king && !q) { if (a.how === 1 && dmg >= 1e6) return dmg; if (T < (m.sore || 0)) return false; m.sore = T + 0.3; const d = Math.min(dmg, m.max / 16) * (clock(a) > PILE.late[0] || T > (m.downT || T) + 8 ? 2 : 1); return p.bot && T < (m.downT || 0) + 14 ? Math.min(d, Math.max(0, m.hp - 1)) / (p.wild > T ? 2 : 1) : d; } if (!q) return late > 1 ? dmg * late : undefined;
    if (q.coat) { if (T >= q.free) uncoat(a, q); return false; } if (m === s.king || T < q.rest) return false; const b = low(q);
    if (a.how === 2) {
        const ice = T_(m.ice) > T && !a.hot && dmg < 60; if (ice && (m !== b || q.tall)) { m.ice = 0; return false; } // the group waits as long as its first one does
        if (!ice && !a.hot && dmg < 60) { if (a.twist && q.wind !== a.twist && q.l.length > 1) { q.wind = a.twist; pull(a, q, b, p); } return false; } if (!ice) { if (ripe(a, q) < 0.6) return false; shut(a, q); return 1e6; }
    }
    if (a.how === 1 && !q.tall && q.l.length > 1 && [PUNCH.hook.dizzy, 2.2].some((v) => Math.abs((m.dizzy || 0) - T - v) < 0.01)) { topple(a, q, [b.x - p.x, b.z - p.z], false); return false; }
    if (T_(m.snowed) > T) { m.snowed = 0; dmg = 1e6; } dmg *= late; if (q.tall) { dmg = Math.min(dmg, Math.max(0.01, m.hp - m.max * (1 - ripe(a, q)), ripe(a, q) >= 1 ? 1e6 : 0), p.bot && late === 1 ? Math.max(0, m.hp - 1) : 1e9) / (p.wild > T ? 2 : 1); } /* one step at a time */ if (dmg * (p.wild > T ? 2 : 1) >= m.hp) shut(a, q); return dmg;
  },
  fell(a, m) { const q = m.pile; if (q) shut(a, q); },
  shove(a, m) { return m.pile || m === night(a).king ? true : undefined; },
  reach(a, p, e, k, ids) {
    if (e.m !== 'jab' || (p.seq.length && a.now() - (p.moved ?? -1e9) < 1400)) return; const s = night(a), T = a.T, m = a.front(p, e.a, PILE.reach, PILE.wide, 1)[0]; if (!m || T < (m.let || 0)) return; const q = m.pile, d = Math.hypot(m.x - p.x, m.z - p.z) || 1;
    const bring = (o, to, ms) => a.after(ms, () => { if (!a.mon.has(o.id)) return; const u = Math.min(1, to / d), x = p.x + (o.x - p.x) * u, z = p.z + (o.z - p.z) * u; if (!blocked(x, z, 0.36, a.open)) { o.x = x; o.z = z; } });
    if (m === s.king && !q) { ids.push(m.id); m.held = T + 1.7; m.flat = m.dizzy = m.ice = 0; bring(m, 1.5, 130); a.ev({ k: 'held', id: m.id, who: p.i, ms: 1700 }); a.after(500, () => a.mon.has(m.id) && a.ev({ k: 'shout', id: m.id, n: 5, ms: 1200 })); a.after(1700, () => { if (!a.mon.has(m.id) || a.over) return; m.held = 0; a.how = 1; a.hit(m, 1e6, p, 0, 2); }); return { far: r2(d) }; }
    if (!q) return; if (q.coat) { if (T >= q.free) uncoat(a, q); return { far: r2(d), tock: m.id }; } if (T < q.rest) return {}; if (ripe(a, q) < 0.6) return { far: r2(d), tock: m.id }; const b = low(q); if (b === s.king) return {}; if (b.kind === BRUTE && q.l.length < 2) return; free(b); q.rest = T + pause(q); b.let = T + 0.2; b.hold = 0; b.lob = null; b.dash = null; b.wait = 0; b.dizzy = T + 1.5; b.x0 = [b.x, b.z]; ids.push(b.id); settle(a); bring(b, 2.1, 130); return { far: r2(d) };
  },
  still() { return true; },
  ouch(a, p, dmg) { return dmg * (a.full ? 0.7 : 0.45); },
  drop(a) { return night(a).give ? undefined : true; },
  heat() { return 0.4; },
  lucky(a, p) { const q = p.eye?.pile; return q && (T_(q.t) + 2 > a.T || (q.coat && a.T < q.free + 2.5)) ? 0 : 0.6; },
  beside(a, p, o) {
    const f = p.by1 ||= { s: 1, t: -9 }; for (const s of f.s > 0 ? [0.5, -0.5, 0.9, -0.9] : [-0.5, 0.5, -0.9, 0.9]) for (const d of [3.4, 2.4]) { const x = o.x - Math.sin(o.yaw + s) * d, z = o.z - Math.cos(o.yaw + s) * d; if (blocked(x, z, BODY, a.open) || !clear(o.x, o.z, x, z, a.open)) continue; if (Math.sign(s) !== f.s && a.T - f.t > 4) { f.s = Math.sign(s); f.t = a.T; } return [x, z]; }
  },
};
