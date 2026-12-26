// What is in view: places, breaks, and an extra figure. Rules only, the pictures are in src/arenaview.js. (Where the friend stands is in shared/arenafriend.js.)
import { BODY, HOLES, areas, blocked, clear, slide } from './fair.js';
import { POST, mind, roomy } from './arenafriend.js';
import { KINDS } from './arena.js';
import { about } from './arenarun.js';
/** half: how far to the side an upright phone shows, in radians. pause, soon, breath, least, soonest, first: seconds for the breaks between waves, few: a count. gone, rest, hunt: for the last ones of a wave. again, still, wild: seconds until somebody gets a new place in view, spin: radians a second. here: the share of places in view. */
export const VIEW = { half: 0.37, pause: 4.5, short: 2.9, soon: 2.5, breath: 1.2, gone: 1, again: 1.2, still: 0.8, wild: 1.2, spin: 1.5, here: 0.85, least: 10.5, rest: 2, hunt: 8, few: 3, soonest: 0.15, first: 0.6 };
/** Numbers of the extra figure. first, alone, peace, dash, flee: seconds, turn: radians, speed: metres a second, pay, just: points. */
export const BOX = { first: 0.4, turn: 0.2, speed: 1.05, rest: 0.6, alone: 5, peace: 1.5, dash: 0.6, flee: 2.6, run: 3.4, pay: 100, just: 50, gap: 0.5 };
/** Somebody large out of view: seconds until he goes to a place in view, at this speed, or is put there. */
export const BIG = { lost: 1.5, late: 3, half: 0.5, speed: 7, jump: 1.6 };
/** The variants in order. */
export const PLAIN = 1, GIFTED = 2, ONLY = 3, NESTED = 4, TURNS = [[PLAIN], [GIFTED], [PLAIN, ONLY], [NESTED]];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), off = (p, m) => Math.abs(wrap(Math.atan2(p.x - m.x, p.z - m.z) - p.yaw)), dist = (p, m) => Math.hypot(p.x - m.x, p.z - m.z), special = (a) => a.law === 1 || a.law === 2;
const spot = (p, s, d) => [p.x - Math.sin(p.yaw + s) * d, p.z - Math.cos(p.yaw + s) * d], free = (a, p, [x, z], r) => !blocked(x, z, r, a.open) && clear(p.x, p.z, x, z, a.open, 0.25), players = (a) => a.p.filter((p) => !p.bot && !p.state);
/** Is m in view of p? */
export const sees = (a, p, m, half = VIEW.half) => off(p, m) < half && clear(p.x, p.z, m.x, m.z, a.open);
/** A free place in front of p, lo to hi metres away, as near to s radians to the side as it gets, and never further out than that on either side. r: how much room it needs. */
export function ahead(a, p, lo, hi, s, r = 0.6) { const d0 = lo + (hi - lo) * a.rand(); for (const k of [1, 0.6, 0.2, -0.3, -0.7, -1]) for (let i = 0; i < 6; i++) { const d = i ? hi - (hi - lo) * (i - 1) / 4 : d0, at = spot(p, s * k, d); if (free(a, p, at, r)) return at; } return null; }
/** Left, right, left: the sides take turns. */
const flip = (p) => (p.half = -(p.half || 1));
/** A place at the edge of the picture. s: the side it should be on, apart: [x, z] it must not be near to. */
function corner(a, p, s, apart = []) { for (const k of [s, -s]) for (const d of [5.8, 6.4, 5.1]) for (const q of [0.3, 0.35, 0.26]) { const at = spot(p, k * q, d); if (free(a, p, at, 0.6) && apart.every((b) => Math.hypot(b[0] - at[0], b[1] - at[1]) > 1.3)) return at; } const at = ahead(a, p, 4.2, 6.5, s * 0.35, 0.5); return at && apart.every((b) => Math.hypot(b[0] - at[0], b[1] - at[1]) > 1) ? at : null; }
/** They are there from the start, without coming up. */
function boxes(a) {
  const l = a.real().filter((p) => !p.bot), p = l[(a.boxN = (a.boxN || 0) + 1) % (l.length || 1)]; if (!p) return; const f = a.p[1 - p.i], s = a.mate(f) ? -(mind(f, p).side || 1) : flip(p), full = a.portal ? [[a.portal.x, a.portal.z]] : [];
  const L = TURNS[(a.boxN - 1) % TURNS.length], places = L.map((n, i) => { const at = corner(a, p, i ? -s : s, full); if (at) full.push(at); return at; }); if (!places[0] && !(places[0] = a.sight(p, 3.8, 6.2, 0.6, s * 0.25))) return void (a.boxN--); /* nose against a wall: wherever there is room, and the view turns there */
  L.forEach((n, i) => { const at = places[i]; if (!at) return; const m = a.spawn(0, at, undefined, { wait: 1, more: { box: n } }); m.apart = true; m.box = { n, p, go: null, rest: 0, alone: 0, safe: 0 }; });
}
/** The next state of the extra figure. p: who caused it, null if nobody did. */
function open(a, m, p) {
  const T = a.T, b = m.box, say = (w) => a.ev({ k: 'unbox', id: m.id, x: Math.round(m.x * 50) / 50, z: Math.round(m.z * 50) / 50, who: p ? p.i : -1, w }); if (T < b.safe) return;
  if (b.n === NESTED) { b.n = PLAIN; b.safe = T + BOX.gap; return say(NESTED); }
  if (b.n === ONLY) { a.mon.delete(m.id); if (p) a.pay(p, BOX.just); return say(ONLY); }
  if (b.n === GIFTED) a.drop(m.x, m.z, a.toy()); if (p && (p.boxes = (p.boxes || 0) + 1) === 7) { a.mon.delete(m.id); return say(5); }
  m.box = null; m.late = true; m.calm = T + BOX.peace + (p ? BOX.dash : 0); m.wait = p ? BOX.peace - 0.4 : BOX.peace; m.shy = T + BOX.peace + (p ? BOX.flee : 0); m.st = T; say(PLAIN);
}
/** Nobody in view: the nearest ordinary one gets a new place there. */
function comeback(a, dt) {
  const T = a.T, all = [...a.mon.values()].filter((m) => !m.box), gone = a.full ? VIEW.hunt : VIEW.gone; if (a.full && (a.left || a.next || all.length > VIEW.rest)) { for (const p of a.p) if (p.view) p.view.seen = T; return; } for (const p of a.p) {
    if (p.bot) continue; const v = p.view ||= { seen: T, spun: -9, last: -9, yaw: p.yaw }; if (Math.abs(wrap(p.yaw - v.yaw)) > VIEW.spin * dt) v.spun = T; v.yaw = p.yaw; if (p.state || !all.length || all.some((m) => (KINDS[m.kind].boss && m.calm > T) || sees(a, p, m, VIEW.half + 0.03))) { v.seen = T; continue; }
    if (T - v.seen < gone || (T - v.spun < VIEW.still && T - v.seen < Math.max(gone, VIEW.wild)) || T - v.last < VIEW.again) continue; let best = null, bd = 1e9; const busy = (t) => t > T, o = a.p[1 - p.i];
    for (const m of all) { const k = KINDS[m.kind]; if (k.boss || k.part || m.mini || m.pile || m.apart || m.wait > 0 || m.hold > 0 || m.dash || busy(m.air) || busy(m.ice) || busy(m.flat) || busy(m.reel) || busy(m.snowed) || busy(m.dizzy) || busy(m.calm)) continue; if (!o.bot && !o.state && sees(a, o, m)) continue; const d = dist(p, m) + (m.q >= T - dt ? 9 : 0) /* rather nobody out of the queue */; if (d < bd) { bd = d; best = m; } }
    if (!best && a.left > 0 && !(a.restT > T)) a.pace = Math.min(a.pace, T); const at = best && (ahead(a, p, 6, 8, flip(p) * 0.22) || a.sight(p, 4, 7)); v.last = T - (at ? 0 : VIEW.again / 2); if (!at) continue; [best.x, best.z] = at; best.wait = 0.8; best.st = T; best.sx = best.x; best.sz = best.z; best.tr = []; v.seen = T; a.ev({ k: 'blink', id: best.id, x: Math.round(best.x * 50) / 50, z: Math.round(best.z * 50) / 50 });
  }
}
/** A way round whatever stands between. True: he is on his way. */
function round(a, m, dt) {
  const T = a.T, l = players(a); if (m.hold > 0 || m.dash || !l.length || l.some((p) => (m.nookT > T || off(p, m) < BIG.half) && clear(p.x, p.z, m.x, m.z, a.open, 0.35))) { m.seenT = T; m.trek = m.trekT = null; return false; } if (T - (m.seenT ??= T) < (l.some((p) => clear(p.x, p.z, m.x, m.z, a.open)) ? BIG.late : BIG.lost)) return false;
  const p = l.sort((x, y) => dist(x, m) - dist(y, m))[0]; if (!m.trek || T > m.trek.t) { let at = ahead(a, p, 6, 8.5, (a.rand() - 0.5) * 0.2, 1.3); if (!at) { at = a.sight(p, 5, 8, 1.2); m.nookT = T + 5; } /* your nose is against a wall: wherever there is room, and the view turns there */ if (!at) return false; m.trek = { at, t: T + 0.7 }; } const [x, z] = m.trek.at, dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz) || 1; m.st = T;
  if (T > (m.trekT ??= T) + BIG.jump || !clear(m.x, m.z, x, z, a.open, 0.35)) { m.x = x; m.z = z; m.wait = 0.5; m.seenT = T; m.trek = m.trekT = null; a.ev({ k: 'blink', id: m.id, x: Math.round(x * 50) / 50, z: Math.round(z * 50) / 50 }); return true; } slide(m, dx / d * Math.min(d, BIG.speed * dt), dz / d * Math.min(d, BIG.speed * dt), 0.5, a.open); return true;
}
export const hooks = {
  says(a, p, e) { if (Number.isInteger(e.bx) && e.bx >= 0) p.boxes = e.bx; },
  pause(a) { return a.full ? undefined : a.short ? VIEW.short : VIEW.pause; },
  place(a, p, kind, what) {
    if (!p) return undefined; if (what === 'boss') return ahead(a, p, 8, 12, (a.rand() - 0.5) * 0.2, 1.7) || undefined; if (what === 'mini') return ahead(a, p, 7, 9.5, (a.rand() - 0.5) * 0.2, 1) || undefined;
    if (a.full) return a.hole(); /* out of every hole there is, on all sides: only the first pack of all (greet) and the big ones begin in front of you */ if (a.wave > POST.wave && a.rand() > VIEW.here) { const l = HOLES.filter((h) => areas(a.open)[h[2]] && a.p.every((q) => dist(q, { x: h[0], z: h[1] }) > 6 && !sees(a, q, { x: h[0], z: h[1] }, 0.5))); if (l.length) return l[Math.floor(a.rand() * l.length)]; }
    const s = flip(p) * (0.08 + 0.22 * a.rand()); return ahead(a, p, 6.5, 9.5, s) || ahead(a, p, 4.5, 6.5, s) || a.sight(p, 5, 9, 0.6, s) || undefined;
  },
  door(a) { const p = a.real().find((q) => !q.bot); if (!p) return undefined; const s = flip(p); for (const q of [0.25, 0.32, 0.18]) for (const k of [s, -s]) for (const d of [6.3, 7, 5.6]) { const at = spot(p, q * k, d); if (free(a, p, at, 1.1)) return at; } return undefined; },
  drop(a, x, z, type) { /* what the base puts in the middle of the map after a wave gets a place in view */
    if (z !== 3.2 || (x !== 0 && x !== 1.4) || !a.next || a.handing) return undefined; const l = a.real().filter((p) => !p.bot), p = (x && l[1]) || l[0]; if (!p) return undefined; let at = a.handy(p); if (x && !l[1]) at = [0.5, -0.5].map((s) => spot(p, s, 2.6)).find((q) => free(a, p, q, BODY)) || at; a.handing = true; a.drop(at[0], at[1], type === 2 ? 3 : type) /* not when nobody is there to see it */; a.handing = false; return true;
  },
  /** After it, a few small ones come nearer. */
  bow(a) { if (a.law || a.old(2)) return; const p = a.real().find((q) => !q.bot); if (!p) return; [-0.24, 0.2, 0.02].forEach((s, i) => a.after(250 + i * 260, () => { const at = !a.over && (ahead(a, p, 4.2, 5.4, s, 0.4) || a.sight(p, 3.4, 5, 0.4, s)); if (at) { const m = a.spawn(i % 2 ? 0 : 1, at, undefined, { wait: 99, safe: 99, size: i % 2 ? 0.8 : 1, more: { glad: 1 } }); m.apart = m.glad = true; } })); },
  begin(a) { a.breakT = a.boxAt = 0; },
  clear(a, w) { if (special(a)) return; a.breakT = a.bareT = a.T; if (!a.old(2) && a.plan[w] !== 'boss') a.boxAt = a.T + BOX.first; },
  step(a, dt) {
    if (special(a) || !a.wave) return; const T = a.T; if (a.next && a.next !== Infinity && a.breakT) { if (a.boxAt && T >= a.boxAt) { a.boxAt = 0; boxes(a); } if (a.mon.size) a.bareT = T; else if (!a.boxAt && !a.full) a.next = Math.min(a.next, Math.max(a.breakT + VIEW.soon, a.bareT + VIEW.breath)); } if (a.short && !a.left && !a.next && !a.chief && T - a.waveT < VIEW.least) { a.left++; a.sent++; } const soon = a.wave === 1 && !a.short ? VIEW.first : VIEW.soonest; if (a.left > 0 && !a.boss && !a.next && a.pace > T + soon && !(a.restT > T) && [...a.mon.values()].filter((m) => !m.box).length < (a.full ? about(a) : a.plan[a.wave] !== 'boss' && (a.wave > 1 || a.short) ? VIEW.few : 1)) a.pace = T + soon; comeback(a, dt); for (const p of a.p) if (a.mate(p) && !p.state && !a.p[1 - p.i].state && !a.guide) roomy(p, a.p[1 - p.i], dt, a.open);
  },
  move(a, m, dt) {
    const b = m.box; if (!b) return undefined; const T = a.T; m.wait = 1; m.st = T; m.air = m.ice = m.flat = m.reel = m.snowed = m.dizzy = 0; const l = players(a), p = l.includes(b.p) ? b.p : l[0];
    if (!a.next && !a.left && ![...a.mon.values()].some((q) => !q.box && !q.late)) { b.alone += dt; if (b.alone > BOX.alone) { open(a, m, null); return true; } } if (!p || b.n === ONLY || l.some((q) => off(q, m) < BOX.turn && dist(q, m) < 14 && clear(q.x, q.z, m.x, m.z, a.open))) return true; /* in view: no walking */
    if (b.go && (b.rest -= dt) > 0) return true; if (!b.go || off(p, { x: b.go[0], z: b.go[1] }) > 0.42) { const s = Math.sign(wrap(Math.atan2(p.x - m.x, p.z - m.z) - p.yaw)) || 1; b.go = corner(a, p, s, [[m.x, m.z]]); if (!b.go) return true; }
    const dx = b.go[0] - m.x, dz = b.go[1] - m.z, d = Math.hypot(dx, dz), v = Math.min(d, BOX.speed * dt), x = m.x, z = m.z; if (d > 0.05) slide(m, dx / d * v, dz / d * v, 0.4, a.open); if (d < 0.1 || Math.hypot(m.x - x, m.z - z) < v * 0.3) { b.go = null; b.rest = BOX.rest; b.go = corner(a, p, Math.sign(wrap(Math.atan2(p.x - m.x, p.z - m.z) - p.yaw)) || 1, [[m.x, m.z]]); } return true;
  },
  act(a, m, dt) { if (KINDS[m.kind].boss) return round(a, m, dt) ? true : undefined; if (!m.shy) return undefined; const T = a.T; if (T >= m.shy) { m.shy = 0; m.apart = false; return undefined; } const l = players(a).sort((x, y) => dist(x, m) - dist(y, m))[0]; if (l) { const d = dist(l, m) || 1; a.retreat(m, (l.x - m.x) / d, (l.z - m.z) / d, BOX.run * dt, 0.36); } m.st = T; return true; },
  hurt(a, m, dmg, p) { if (!m.box) return undefined; if (!p.bot) open(a, m, p); return false; },
  shove(a, m) { return m.box ? true : undefined; },
  fell(a, m, p) { if (m.late) a.pay(p, BOX.pay); },
};
