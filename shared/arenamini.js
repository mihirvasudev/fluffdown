// Mini bosses. Each has a body, a trick, and one funny way to beat it. Rules only, the pictures are in src/arenamini.js.
// Never two at once. Each one is a small test: he shows what he is going to do, and whoever has an answer to it gets a moment in which he is weak. Whoever only keeps shooting needs twice as long and gets hurt.
import { KINDS, MINIS, THEMES } from './arena.js';
import { first } from './arenahooks.js';
import { GUNS, blocked, clear, downhill, slide } from './fair.js';
/** The first of them in the list of monsters; his number less this is his place in MINIS. PIE: a thing one of them throws. ON: who comes at all, FIRST: who comes on the first evening. */
export const STAR = 16, PIE = 18, ON = [16, 20, 17, 21, 23, 19], FIRST = [16, 20];
/** Shares of his health for each second under fire: guard while he looks after himself, open while he does not. gap: the most one hit counts (more with a slow blaster), fury: below this he does something new as well, late: after so many seconds everything goes faster, friend: what the hits of the robot count, rest: seconds after a weak moment, every: waves from one to the next, call: seconds until somebody comes to help him, calls: how often, pay: tickets for each weak moment. */
export const WEAR = { guard: 0.013, open: 0.113, gap: 0.8, fury: 0.34, late: 44, friend: 0.35, rest: 0.9, every: 2, call: 8, calls: 4, pay: 250 };
/** The long night: in these waves somebody with a name comes, and sometimes in one of `maybe` as well. */
export const WAVES = { sure: [3, 7, 9, 13], maybe: [5, 11] };
/** How long a pie is in the air, and how near it has to come down. */
export const PIES = { ms: 2300, back: 0.38, r: 1.1 };
const S = Math.sin, C = Math.cos, mix = (x, y, u) => x + (y - x) * u, T_ = (v) => v || -9, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), cl = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = (v) => Math.round(v * 50) / 50, far = (p, m) => Math.hypot(m.x - p.x, m.z - p.z);
const person = (a) => a.p.some((q) => !q.bot && !q.state), say = (a, m, what, more) => a.ev({ k: 'mini', id: m.id, do: what, ...more });
/** Who is on? */
export const living = (a) => (a.star_ && a.mon.get(a.star_.id) === a.star_ ? a.star_ : null);
/** The weak moment begins. */
function open(a, m, what, secs, more) { const s = m.star; s.n++; s.meter = 0; s.wind = 0; s.act = ''; s.open = s.c + secs; s.what = what; for (const p of a.real()) a.pay(p, WEAR.pay); say(a, m, what, { ms: Math.round(secs * 1000), n: s.n, ...more }); }
/** A free place in the middle of somebody's picture, want metres away. */
function stage(a, p, m, want, side = 0) { const y = p.yaw + cl(wrap(Math.atan2(-(m.x - p.x), -(m.z - p.z)) - p.yaw), -0.16, 0.16) + side; for (const k of [0, 0.3, -0.3, 0.7, -0.7]) for (let d = want; d > 2.6; d -= 0.7) { const x = p.x - Math.sin(y + k) * d, z = p.z - Math.cos(y + k) * d; if (!blocked(x, z, 0.6, a.open) && clear(p.x, p.z, x, z, a.open, 0.3)) return [x, z]; } return null; }
/** One step on the way to (x, z). Returns how far it still is. */
function go(a, m, p, x, z, v, dt) { const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz); if (d < 0.08) return d; if (T_(m.slow) > a.T) v *= 0.6; const l = Math.min(d, v * dt), see = clear(m.x, m.z, x, z, a.open, 0.3), f = see ? null : a.fields[p.i], [ux, uz] = f ? downhill(f, m.x, m.z) : [dx / d, dz / d]; slide(m, ux * l, uz * l, 0.4, a.open); return d; }
/** Something comes down at (x, z) in so many seconds: step aside, or duck. */
function thump(a, m, what, x, z, r, secs) { const s = m.star; s.act = what; s.t0 = a.T; s.wind = s.c + secs + 0.15; a.goo.push({ x, z, r, dmg: KINDS[m.kind].dmg, at: a.T + secs, slam: true, of: m }); say(a, m, what, { ms: secs * 1000, x: r2(x), z: r2(z), r }); }
/** He takes aim, and then comes straight at where you stand. */
function rush(a, m, p, secs, what = 'rush') { const s = m.star, d = far(p, m) || 0.1, l = Math.max(1, d - 1.3); s.dir = [(p.x - m.x) / d, (p.z - m.z) / d]; s.act = 'aim'; s.t0 = a.T; s.wind = s.c + secs; s.len = l; s.ran = 0; say(a, m, what, { ms: secs * 1000, x: r2(m.x), z: r2(m.z), dx: r2(s.dir[0]), dz: r2(s.dir[1]), l: r2(l) }); }
/** Nobody was hit since it began. */
const missed = (s) => !(s.hit >= s.t0);
/** Hits that count towards his weak moment. */
function fill(a, m, s, n, need, what, secs) { s.meter += n; if (s.meter < need) return false; open(a, m, what, secs); return true; }
const soon = (s, secs) => { s.next = s.c + secs * (s.fury ? 0.7 : 1); };

/** step: what he does while he looks after himself. over: his attack is over, was it for nothing? hit: hits while he is not weak, u: seconds under fire. */
const ROLES = {
  // the doorman: behind his door nothing gets through. Out of the way when it comes down, and he has to look where you are. A fist while he lifts it turns him round
  '16': { enter: 1.8, gift: 10, keep: 0,
    step(a, m, s, dt, p, d) { const at = stage(a, p, m, 4.7); if (at) go(a, m, p, at[0], at[1], 2.3, dt); if (s.c < s.next || d > 6.2) return; if (s.fury && (s.odd = !s.odd)) rush(a, m, p, 1); else thump(a, m, 'slam', p.x, p.z, 1.7, 1.15); },
    over(a, m, s, ok, was) { soon(s, 2.6); if (ok) was === 'run' ? open(a, m, 'spin', 3.1) : open(a, m, 'peek', 2.7); },
    hit(a, m, s) { if (a.how === 1 && s.act === 'slam') { drop(a, m); open(a, m, 'spin', 3.1); } } },
  // the small one who would like to be a big one: up on his stilts he steps on people, and stilts have legs
  '20': { enter: 1.9, gift: 13, keep: 2, tough: () => 1,
    step(a, m, s, dt, p, d) {
      if (!s.up) { if (!s.go) { s.go = s.c + (s.n ? 0.9 : 1.6); s.flip = 0; s.side = 1; } if (s.act === 'climb') { if (s.c > s.wind) { s.act = ''; s.up = 1; s.meter = 0; soon(s, 0.3); } return; } if (s.c > s.flip) { s.flip = s.c + 0.55; s.side = -s.side; } const at = stage(a, p, m, 4.3, s.side * 0.2); if (at) go(a, m, p, at[0], at[1], 3.4, dt); if (s.c > s.go) { s.act = 'climb'; s.wind = s.c + 0.8; s.go = 0; say(a, m, 'climb', { ms: 800, n: s.n }); } return; }
      const at = stage(a, p, m, 4); if (at) go(a, m, p, at[0], at[1], 1.8, dt); if (s.c > s.next && d < 7) { s.row = s.fury ? 3 : 1; thump(a, m, 'stomp', p.x, p.z, 1.35, 1.1); }
    },
    over(a, m, s, ok, was, p) { if (ok && --s.row > 0) return thump(a, m, 'stomp', p.x, p.z, 1.35, 0.8); soon(s, 2.2); if (ok) fill(a, m, s, s.fury ? 9 : 2, 2.4, 'fall', 3.5); },
    hit(a, m, s, u, part) { if (s.up) fill(a, m, s, a.how === 1 ? 9 : u * (part > 1 ? 1.6 : 0.2), 2.4, 'fall', 3.5); } },
  // the aunt with the tea trolley: her pies fly high and slow, and whoever hits one sends it back to her. Whoever does not wears it
  '17': { enter: 1.8, gift: 24, keep: 'cake',
    step(a, m, s, dt, p, d) {
      if (s.act === 'wind') { if (s.c < s.wind) return; const n = s.fury ? 3 : Math.min(3, s.n + 1); s.act = ''; soon(s, 3.2); for (let i = 0; i < n; i++) { const w = (i - (n - 1) / 2) * 0.2, y = Math.atan2(p.x - m.x, p.z - m.z) + w, ms = PIES.ms + i * 260, q = a.spawn(PIE, [m.x, m.z], undefined, { wait: 1, size: 1, exact: 1, more: { ax: r2(m.x + S(y) * d), az: r2(m.z + C(y) * d), ms } }); q.apart = true; q.fly = { by: m, x: m.x, z: m.z, tx: m.x + S(y) * d, tz: m.z + C(y) * d, t: 0, T: ms / 1000 }; } return; }
      const at = stage(a, p, m, 5.4); if (at) go(a, m, p, at[0], at[1], 1.6, dt); if (s.c < s.next || d > 9) return; if (s.fury && (s.odd = !s.odd)) return rush(a, m, p, 1.05); s.act = 'wind'; s.wind = s.c + 0.6; say(a, m, 'wind', { ms: 600 });
    },
    over(a, m, s, ok) { soon(s, 1.6); if (ok) open(a, m, 'oops', 2.5); } },
  // the fast one: to and fro in front of you, and then straight at you. She has to stop somewhere if you are not there any more. And whoever hits her well while she blows her horn sends her round and round, right through her own people
  '21': { enter: 1.7, gift: 11, keep: 1,
    weak(a, m, s, dt) { if (s.what !== 'spin') return; s.a = (s.a || 0) + dt * 5; slide(m, S(s.a) * 3.4 * dt, C(s.a) * 3.4 * dt, 0.5, a.open); for (const q of [...a.mon.values()]) if (q !== m && !q.star && !KINDS[q.kind].part && !(T_(q.air) > a.T) && far(q, m) < 1.5 && a.launch(q, 1.1)) { q.by = m.last; s.bowl = (s.bowl || 0) + 1; say(a, m, 'bowl', { of: q.id, c: s.bowl }); } },
    step(a, m, s, dt, p) {
      const y = p.yaw, R = [C(y), -S(y)], F = [-S(y), -C(y)]; if (!s.act) { s.act = 'cross'; s.side = s.side || 1; s.turn = s.c + 2; }
      let k = 1.9, x, z; do { x = p.x + F[0] * 6 + R[0] * s.side * k; z = p.z + F[1] * 6 + R[1] * s.side * k; k -= 0.6; } while (k > 0 && (blocked(x, z, 0.5, a.open) || !clear(p.x, p.z, x, z, a.open, 0.3)));
      const l = go(a, m, p, x, z, 4.8, dt); if (l > 0.5 && s.c < s.turn) return; s.side = -s.side; s.turn = s.c + 2.2; if (s.c > s.next && (clear(m.x, m.z, p.x, p.z, a.open, 0.4) || s.c > s.next + 5)) { s.row = s.fury ? 2 : 1; s.meter = 0; rush(a, m, p, 1.1, 'horn'); }
    },
    over(a, m, s, ok, was, p) { if (ok && --s.row > 0) { s.meter = 0; return rush(a, m, p, 0.8, 'horn'); } soon(s, 3); if (ok) open(a, m, 'beep', 2.5); else say(a, m, 'back', { n: s.n }); },
    hit(a, m, s, u, part) { if (s.act === 'aim' && fill(a, m, s, a.how === 1 ? 9 : u * (part > 1 ? 1.5 : 0.35), 0.75, 'spin', 2.9)) { m.star.a = 0; } } },
  // the one with the music: as long as it plays, more and more people come. His loudspeakers do not like being hit
  '23': { enter: 1.8, gift: 14, keep: 'up', call: 0.8, tough: () => 0.8,
    step(a, m, s, dt, p, d) {
      const at = stage(a, p, m, 5.8); if (at) go(a, m, p, at[0], at[1], 1.1, dt); if (s.c < s.next || d > 8) return; const x = p.x, z = p.z; thump(a, m, 'bass', x, z, 1.5, 1.2);
      if (s.fury) { const u = [(p.z - m.z) / d, -(p.x - m.x) / d]; for (const k of [-2.7, 2.7]) { a.goo.push({ x: x + u[0] * k, z: z + u[1] * k, r: 1.5, dmg: KINDS[23].dmg, at: a.T + 1.2, slam: true, of: m }); say(a, m, 'bass', { ms: 1200, x: r2(x + u[0] * k), z: r2(z + u[1] * k), r: 1.5 }); } }
    },
    over(a, m, s, ok) { soon(s, 2.7); if (ok) fill(a, m, s, 0.5, 1.4, 'stuck', 3.1); },
    hit(a, m, s, u, part) { fill(a, m, s, part === 3 ? u * 0.75 : a.how === 1 ? 0.7 : 0, 1.4, 'stuck', 3.1); } },
  // the knight: step aside, and every miss costs him something
  '19': { enter: 1.8, gift: 1, keep: 'up',
    step(a, m, s, dt, p, d) { const at = stage(a, p, m, 4); if (at) go(a, m, p, at[0], at[1], 2.4, dt); if (s.c < s.next || d > 5.4) return; s.row = s.fury ? 2 : 1; thump(a, m, 'swing', p.x, p.z, 1.6, 1.15); },
    over(a, m, s, ok, was, p) { if (ok && --s.row > 0) return thump(a, m, 'swing', p.x, p.z, 1.6, 0.85); soon(s, 2.4); if (ok) open(a, m, 'jam', 2.6); },
    hit(a, m, s) { if (a.how === 1 && s.act === 'swing') { drop(a, m); open(a, m, 'clank', 2.6); } } },
};
/** What he was about to do does not happen. */
function drop(a, m) { a.goo = a.goo.filter((g) => g.of !== m); }
/** Somebody comes to help him, from the side. */
function call(a, m, p) { for (const k of [-1, 1]) for (const [y, d] of [[1.5, 8], [1.9, 7], [1.1, 7], [1.5, 5]]) { const w = p.yaw + k * y, x = p.x - S(w) * d, z = p.z - C(w) * d; if (!blocked(x, z, 0.5, a.open) && clear(p.x, p.z, x, z, a.open, 0.3)) { a.spawn(k > 0 && a.wave > 4 ? 1 : 0, [x, z], undefined, { wait: 1.2 }); break; } } }
/** Better blasters hurt him more, and the further the night, the better they have to be. */
const power = (a, p) => { const q = p.guns[p.cur], g = GUNS[q?.g] || GUNS[0]; return cl(((g.boom || g.dmg) * g.rate * (q?.up ? 2 : 1) / 130) ** 0.24 * (1.1 - 0.012 * (a.wave || 1)), 0.9, 1.32); };
/** Something for the rest of the night. */
function reward(a, p, what) {
  const w = typeof what === 'number' ? !p.perks.includes(what) && ['perk', what] : what === 'cake' ? !p.guns.some((g) => g.g === 4) && ['gun', 4] : p.guns.some((g) => !g.up) && ['up', 0]; if (!w) { a.pay(p, 1500); return ['cash', 1500]; }
  if (w[0] === 'perk') { p.perks.push(what); if (!what) p.max = p.hp = 200; } else if (w[0] === 'gun') a.gain(p, 4); else { const g = p.guns[p.cur].up ? p.guns.find((q) => !q.up) : p.guns[p.cur]; g.up = true; w[1] = g.g; } a.me(p.i); return w;
}
/** A pie on its way. */
function pie(a, m, dt) {
  const f = m.fly, b = f.by; f.t += dt; const u = Math.min(1, f.t / f.T); if (f.back) { m.x = mix(f.x, b.x, u); m.z = mix(f.z, b.z, u); if (u < 1) return; a.mon.delete(m.id); a.ev({ k: 'die', id: m.id, who: -1, head: 0, pay: 0 }); const s = b.star; if (a.mon.get(b.id) !== b) return; if (s.what) { s.open = Math.max(s.open, s.c + 1.2); say(a, b, 'more', {}); } else { s.act = ''; drop(a, b); open(a, b, 'pied', 2.7); } return; }
  m.x = mix(f.x, f.tx, u); m.z = mix(f.z, f.tz, u); if (u < 1) return; a.mon.delete(m.id); a.ev({ k: 'die', id: m.id, who: -1, head: 0, pay: 0 }); for (const p of a.up()) if (far(p, m) < PIES.r) a.wound(p, KINDS[PIE].dmg, m);
}

export const hooks = {
  full(a) { if (a.old(4)) return; const more = WAVES.maybe[Math.floor(a.rand() * 3)]; for (const w of [2, 3, 5, 7, 9, 11, 13, 14]) a.plan[w] = w === 2 ? '' : WAVES.sure.includes(w) || w === more ? 'mini' : 'party'; const l = a.cards.theme, i = THEMES.length - 1; l.splice(l.indexOf(i), 1); if (more === 5) l.push(i); else l.unshift(i); /* the wave of the big ones is one of the early ones, or it does not come: late in the night nobody gets through it */ },
  /** Time for somebody with a name. An open page from before gets the old ones. */
  mini(a, p) {
    if (!p || a.short || a.old(4)) return undefined; if (living(a)) return true; if (a.miniW && !a.went && a.wave - a.miniW < WEAR.every) { a.left++; return true; }
    const l = a.stars_ ||= [...new Set([...a.cards.mini.map((i) => i + STAR), ...ON])].filter((k) => ON.includes(k) && ROLES[k]), n = a.miniW ? 0 : Math.max(0, l.findIndex((k) => FIRST.includes(k))), kind = l.splice(n, 1)[0]; if (!a.full || (!l.length && !a.went)) l.push(kind); else if (!l.length) a.stars_ = null; /* in the long night nobody comes twice, and after it nobody before all the others have been */ a.miniW = a.wave;
    const m = a.star_ = a.spawn(kind, first('place', a, p, 0, 'mini') || a.sight(p, 5.5, 8, 1) || a.sight(p, 4, 6, 0.5), kind - STAR, { wait: 0, size: 1, safe: ROLES[kind].enter }); m.apart = true; m.firm = Infinity; m.star = { c: 0, h: 1, n: 0, meter: 0, last: -9, open: 0, rest: 0, next: 2.6, wind: 0, act: '', lost: 0, hit: -9, fury: false, calls: 0, call: WEAR.call * 0.7 }; return true;
  },
  move(a, m, dt) {
    if (m.fly) { pie(a, m, dt); return true; } const r = ROLES[m.kind], s = m.star, T = a.T; if (!s) return undefined; if (m.calm > T) return true; m.air = 0; if (m.ice > T + 1.5) m.ice = T + 1.5; if (m.ice > T) return true; s.c += dt; m.hold = 0;
    if (s.what) { r.weak?.(a, m, s, dt); if (s.c < s.open) return true; s.what = ''; s.rest = s.c + WEAR.rest; s.next = Math.max(s.next, s.c + 1.3); s.up = s.go = 0; if (s.h <= WEAR.fury && !s.fury) { s.fury = true; s.next = s.c + 1.6; say(a, m, 'fury', { n: s.n }); } else say(a, m, 'back', { n: s.n }); }
    const l = a.real().filter((q) => !a.has(q, 2)), p = l.length ? l.reduce((q, w) => (far(w, m) < far(q, m) - 1.5 ? w : q)) : null; if (!p) return true;
    if (clear(m.x, m.z, p.x, p.z, a.open)) s.lost = 0; else if ((s.lost += dt) > 4) { const h = a.sight(p, 5, 7, 0.8) || a.sight(p, 3.5, 6, 0.4); s.lost = 0; if (h) { m.x = h[0]; m.z = h[1]; a.ev({ k: 'blink', id: m.id, x: r2(h[0]), z: r2(h[1]) }); } }
    if (s.c > s.call && s.calls < WEAR.calls && a.mon.size < 4) { s.calls++; s.call = s.c + WEAR.call * (r.call || 1); call(a, m, p); }
    const done = () => { const was = s.act, ok = missed(s); s.act = ''; r.over(a, m, s, ok, was, p); if (!s.what && !s.act && (was === 'swing' || (was === 'run' && m.kind !== 21))) say(a, m, 'back', { n: s.n }); };
    if (s.act === 'aim') { if (s.c > s.wind) { s.act = 'run'; s.wind = s.c + 1.5; say(a, m, m.kind === 21 ? 'dash' : 'go'); } return true; }
    if (s.act === 'run') { const x = m.x, z = m.z, l = 10.5 * dt; slide(m, s.dir[0] * l, s.dir[1] * l, 0.4, a.open); s.ran += l; for (const q of a.up()) if (far(q, m) < 1.6 && !(q.ran_ > s.t0)) { q.ran_ = a.T; a.wound(q, KINDS[m.kind].dmg, m); } if (s.ran >= s.len || s.c > s.wind || Math.hypot(m.x - x, m.z - z) < l * 0.4) done(); return true; }
    if (s.act === 'slam' || s.act === 'stomp' || s.act === 'bass' || s.act === 'swing') { if (s.c > s.wind) done(); return true; }
    if (s.lost > 1 && (!s.act || s.act === 'cross') && far(p, m) > 3) { go(a, m, p, p.x, p.z, 4.2, dt); return true; } // round the corner, wherever you stand
    r.step(a, m, s, dt, p, far(p, m)); return true;
  },
  /** Seconds under fire. */
  hurt(a, m, dmg, p, part) {
    if (m.fly) { const f = m.fly; if (!f.back && !(p.bot && person(a))) { f.back = true; f.x = m.x; f.z = m.z; f.t = 0; f.T = PIES.back; a.pay(p, 25); a.ev({ k: 'mini', id: f.by.id, do: 'return', of: m.id, who: p.i, ms: PIES.back * 1000 }); } return false; } const s = m.star, T = a.T; if (!s) return undefined; if (!(dmg > 0)) return false; const r = ROLES[m.kind], help = p.bot && person(a), weak = s.what && s.c < s.open, fist = a.how === 1, u = cl(s.c - s.last, 0, Math.max(WEAR.gap, 1.25 / a.gun(p).rate)); s.last = s.c;
    if (!weak && !help && s.c >= s.rest) r.hit?.(a, m, s, u, part); let w = (u * (weak ? WEAR.open : WEAR.guard * (r.tough?.(s, part) ?? 1)) + (a.how === 2 ? 0.02 : 0) + (fist && weak ? 0.012 : 0)) * power(a, p) * (help ? WEAR.friend : 1) * (weak && part === 1 ? 1.15 : 1) * (p.wild > T ? 1.5 : 1) * (a.insta > T ? 1.6 : 1); if (s.c > WEAR.late) w *= 1 + (s.c - WEAR.late) / 5;
    s.h = Math.max(s.h - w, help ? 0.03 : 0, s.fury ? 0 : WEAR.fury); if (!s.fury && !weak && s.h <= WEAR.fury && (!s.act || s.act === 'cross')) { s.fury = true; s.next = s.c + 1.6; say(a, m, 'fury', { n: s.n }); } m.last = p; if (s.h <= 0) { m.hp = 1; return 1e6; } m.hp = m.max * s.h; if (T > (m.tip || 0)) { m.tip = T + 0.12; a.pay(p, weak ? 10 : 2); } return false;
  },
  /** Was it one of his? */
  ouch(a, p, dmg, by) { const m = by?.of || by; if (m?.star && !p.bot && !(a.T < p.duck)) m.star.hit = a.T; return undefined; },
  /** One thing at a time: no portals and no surprises while one of them is here, and not too many of the others. */
  still(a) { return living(a) ? true : undefined; },
  step(a) { a.gift_ = null; if (living(a) && a.mon.size > 7) a.pace = Math.max(a.pace || 0, a.T + 0.4); },
  /** What he leaves behind: something for now, and something for the rest of the night. */
  fell(a, m) { if (!m.star) return; a.gift_ = ROLES[m.kind].gift; drop(a, m); for (const p of a.real()) a.ev({ k: 'mini', id: m.id, do: 'keep', who: p.i, what: reward(a, p, ROLES[m.kind].keep) }); for (const q of [...a.mon.values()]) if (q.fly) { a.mon.delete(q.id); a.ev({ k: 'die', id: q.id, who: -1, head: 0, pay: 0 }); } },
  drop(a, x, z) { const g = a.gift_; if (!g) return undefined; a.gift_ = null; a.drop(x, z, g); return true; },
};
export const titleOf = (kind) => MINIS[kind - STAR];
