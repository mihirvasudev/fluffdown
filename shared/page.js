// YOUR TURN, the rules of the notebook world. They fall up until your hand comes down.
// Pure and deterministic: start(seed) makes a state, step(state, input, dt) moves it on and leaves what happened in state.ev. No DOM, no Three, no clock, no Math.random: a server can run it as it is.
// The agreement with drawing, hands and sound is design/PAGE-CONTRACT.md. Metres; x to the right, y up, z towards the player, who looks along -z. yaw > 0 looks right, pitch > 0 looks up.

/** Everything that is a feeling. Seconds and metres. */
export const TUNE = {
  turn: 0.9, turnCalm: 1.8,             // the page going over
  beat: 0.33,                           // nothing at all, before the heavy one lands
  after: 0.42, afterBig: 0.95,          // looking at the mess before the page turns; longer when the last gag was the big one
  reveal: 1.1, revealBig: 1.8,          // looking at what they drew before the ring starts to close
  ring: 2.2, grace: 0.25,               // the ring round your feet, and how late a hand may be
  grab: 0.3, cling: 0.6,                // any hand that goes up while it comes has it: it hurries over, and hangs there at least so long, however short the tap was
  color: 1.0,                           // everything up there is coloured in, left to right
  rise: 0.55, g: 30, slow: 1.7,         // going up, coming down, and coming down on a parachute
  hold: 5, idle: 8,                     // somebody up there sneezes: when you hold too long, when you do nothing
  fire: 0.42, quick: 0.2, heave: 4,     // the pen shoots by itself, quicker when you click; shots until It is up
  far: 8, near: 5.5, most: 10.5,        // how far away things come down
  big: 6.2,                             // the heavy one never further than this: what you caught stays big, and lands near you
  r: 2.1, friend: 0.7, more: 0.16,      // how wide, how much wider with each friend, and with each page
  up: 8,                                // most people in the air
  ask: 2.4,                             // the ring round a palm that is waiting
  stay: 3,                              // how long the hand stays up, once
  breath: 0.5,                          // whoever has to sneeze holds his breath first
  land: 7,                              // from letting go on the empty page to the last page turn
  dog: 5,                               // nobody holds up a hand there: so soon the dog comes
};
export const TEN = ['', 'bus', 'driver', 'shark', 'parachute', 'rocket', 'hill', 'volcano', 'belt', 'jetpack'];
export const EYE = 1.55, START = { x: 1.8, z: 4.6 }, MOUTH = { x: 18.5, z: -7.5 }, HERO = { x: 5.6, y: 9.2, z: -7.4 }, APEX = 30, HALF = [24, 20], POOL = 20;
/** Where a friend stands, seen from you. The first one is on the left, where your own hand is not. */
export const BESIDE = [[-1.45, -5], [1.9, -5.8], [-2.6, -6.6], [3, -7.4]];
/** green: a page of trouble, drawn by the one on the right. blue: a page of help, drawn by the one on the left. */
export const inkOf = (n) => (n % 2 ? 'green' : 'blue');

const cl = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, near = (dt, r) => 1 - Math.exp(-dt * r), ease = (k) => k * k * (3 - 2 * k);
const rnd = (S) => { S.seed = (Math.imul(S.seed, 1664525) + 1013904223) >>> 0; return S.seed / 4294967296; };
const say = (S, k, o) => { S.ev.push(o ? { k, ...o } : { k }); };
const go = (S, phase) => { S.phase = phase; S.pt = 0; };

/** again: how many visits this player has had before. From the second one on the opening is shorter, and somebody else sits at the wheel (look.js). */
export function start(seed = 1, { calm = false, again = 0 } = {}) {
  return {
    seed: (seed * 2654435761) >>> 0, calm, again, t: 0, phase: 'open', pt: 0, step: 0, ink: 'blue', turn: 0, hush: false, hint: '', skipped: false,
    me: { x: START.x, y: 0, z: START.z, yaw: 0, pitch: -0.12, up: false, hand: 0, heldT: 0, flat: 0, bonk: 0, tired: false, pal: false },
    drop: { x: START.x, z: START.z - TUNE.far, r: TUNE.r, gather: 0, n: 0 },
    it: { mode: 'none', step: 0, x: START.x, y: 0, z: START.z - TUNE.far, ring: 0, ink: 0, heave: 0, t: 0, vy: 0, grab: 0, ax: 0, ay: 0, az: 0 },
    folk: Array.from({ length: POOL }, (_, id) => ({ id, s: 'off', kind: id % 4, hat: id % 5, x: 0, y: 0, z: 0, tx: 0, tz: 0, t: 0, wait: 0, ink: 0, ring: 0, back: false, here: false, slot: -1, vy: 0, hop: 0, spin: 0, dur: 0.7 })),
    hero: { x: HERO.x, y: HERO.y, z: HERO.z, pose: 'hang', t: 0 }, dog: { x: START.x - 7, z: START.z - 5, pose: 'away', t: 0 },
    fall: { on: false, by: '', n: 0, it: false, wait: 0 }, empty: { hold: 0, near: 0, loop: 0, loopT: 0, on: '', heard: false }, ah: { id: -1, t: 0 }, stats: { ups: 0, claps: 0, thumps: 0, catches: 0, best: 0 },
    q: { gun: 0, shots: 0, idle: 0, late: 0, down: 0, seenLook: 9, spawn: 0, asked: 0, used: false, done: false, beat: 0, want: false, click: false, bags: 0 }, ev: [],
  };
}

const aloft = (S) => S.folk.reduce((n, f) => n + (f.s === 'up' ? 1 : 0), 0), walkers = (S) => S.folk.reduce((n, f) => n + (f.s === 'walk' || f.s === 'draw' ? 1 : 0), 0);
export const friends = (S) => S.folk.reduce((n, f) => n + (f.s === 'friend' ? 1 : 0), 0);

// ---------- the hand and the eyes ----------
function hands(S, inp, dt) {
  const M = S.me, Q = S.q; let up = !!inp.hand; Q.down = up ? 0 : Q.down + dt;
  if (!up && M.up && Q.down < (S.phase === 'empty' ? 0.5 : 0.07)) up = true; // an arm may tremble
  if (up && M.tired) up = false;
  if (S.phase === 'play' && S.it.mode === 'come') { if (up) Q.want = true; else if (Q.want) up = true; } else if (S.phase === 'play' && S.it.mode === 'held' && S.it.t < TUNE.cling && !M.tired) up = true; // one short tap is a whole hand: it stays up until it has got it, and a moment longer
  S.went = up === M.up ? 0 : up ? 1 : -1; M.up = up; if (S.went === 1) M.heldT = 0; if (up) { M.heldT += dt; Q.used = true; }
  if (S.went) say(S, up ? 'hand' : 'let');
  M.hand += ((up || (inp.hand && M.tired) ? 1 : 0) - M.hand) * near(dt, up ? 16 : 22); M.flat = Math.max(0, M.flat - dt / 1.1); M.bonk = Math.max(0, M.bonk - dt / 0.45);
  // eyes: yours, or, when nobody steers, they drift to whatever is going on
  if (inp.look) { Q.seenLook = 0; M.yaw = cl(inp.look.yaw, -0.75, 0.75); M.pitch = cl(inp.look.pitch, -0.45, 0.5); }
  else if ((Q.seenLook += dt) > 1.2 && !S.hush) {
    let b = null, bd = 9; for (const f of S.folk) if (f.s === 'walk') { const a = Math.abs(Math.atan2(f.x - M.x, M.z - f.z) - M.yaw); if (a < bd) { bd = a; b = f; } }
    const y = b && S.phase !== 'empty' ? cl(Math.atan2(b.x - M.x, M.z - b.z), -0.35, 0.35) : 0; M.yaw += (y - M.yaw) * near(dt, 1.6); M.pitch += (-0.14 - M.pitch) * near(dt, 1.6);
  }
}
function aim(S) { const M = S.me, I = S.it, big = I.mode === 'held' || I.mode === 'air' || (I.mode === 'come' && I.grab > 0), d = Math.min(big ? TUNE.big : 99, M.pitch < -0.1 ? cl(EYE / Math.tan(-M.pitch), TUNE.near, TUNE.most) : TUNE.far); S.drop.x = M.x + Math.sin(M.yaw) * d; S.drop.z = M.z - Math.cos(M.yaw) * d; S.drop.r = TUNE.r + TUNE.friend * friends(S) + (big ? 0.5 + TUNE.more * S.step : 0); }

// ---------- people ----------
function draw(S, x, z, dur = 0.7) { const f = S.folk.find((q) => q.s === 'off'); if (!f) return null; Object.assign(f, { s: 'draw', x, y: 0, z, tx: x, tz: z, t: 0, wait: 0, ink: 0, ring: 0, back: false, here: false, slot: -1, vy: 0, hop: 0, dur }); f.kind = Math.floor(rnd(S) * 4); f.hat = Math.floor(rnd(S) * 5); say(S, 'draw', { id: f.id, dur }); return f; }
function spot(S, f, r = 2.6) { const a = rnd(S) * 6.283, d = 0.7 + rnd(S) * r, fy = START.z - TUNE.far; f.tx = START.x + Math.cos(a) * d; f.tz = fy + Math.sin(a) * d * 0.7; f.wait = 1.2 + rnd(S) * 2; }
function crowd(S, dt, want) {
  const Q = S.q; Q.spawn -= dt; if (Q.spawn > 0 || walkers(S) >= want) return; Q.spawn = 0.5;
  const a = (rnd(S) - 0.5) * 0.62, d = 7.5 + rnd(S) * 5; const f = draw(S, START.x + Math.sin(a) * d, START.z - Math.cos(a) * d); if (f) spot(S, f);
}
function lift(S, f) { f.s = 'up'; f.t = 0; f.back = false; f.ink = 0; f.ring = 0; f.spin = (rnd(S) - 0.5) * 1.2; f.vy = 4.4 + rnd(S) * 2; S.stats.ups++; say(S, 'pop', { id: f.id, n: aloft(S), x: f.x, z: f.z }); }
function shoot(S, inp, dt) {
  const Q = S.q, M = S.me, I = S.it; Q.gun -= dt; if (Q.gun > (inp.shoot ? TUNE.fire - TUNE.quick : 0)) return; const wide = inp.shoot ? 0.3 : 0.17; let b = null, bd = 9;
  if (aloft(S) < TUNE.up) for (const f of S.folk) if (f.s === 'walk') { const a = Math.abs(Math.atan2(f.x - M.x, M.z - f.z) - M.yaw); if (a < wide && a < bd) { bd = a; b = f; } }
  const heavy = I.mode === 'floor' && I.t > 0.9 && Math.abs(Math.atan2(I.x - M.x, M.z - I.z) - M.yaw) < 0.42;
  if (heavy && (!b || Q.shots % 2)) { Q.gun = TUNE.fire; Q.shots++; I.heave++; say(S, 'shot', { x: I.x, y: 1.5, z: I.z }); say(S, 'heave', { n: I.heave, of: TUNE.heave }); if (I.heave >= TUNE.heave) { I.mode = 'air'; I.t = 0; say(S, 'rise', { step: I.step }); } return; }
  if (!b) return; Q.gun = TUNE.fire; Q.shots++; say(S, 'shot', { x: b.x, y: 1, z: b.z }); lift(S, b);
}
const five = (S, f) => { f.s = 'friend'; f.t = 0; f.back = f.here = false; f.ring = 0; S.stats.claps++; say(S, 'clap', { id: f.id, n: friends(S) }); };
function people(S, dt) {
  const M = S.me, D = S.drop, n = aloft(S); let k = 0;
  for (const f of S.folk) {
    if (f.s === 'off') continue; f.t += dt; f.hop = Math.max(0, f.hop - dt / 0.4);
    if (f.s === 'draw') { if (f.t >= f.dur) { f.s = 'walk'; f.t = 0; } }
    else if (f.s === 'walk') {
      if (S.hush || S.it.mode === 'poise') continue; /* in the moment before it lands nobody moves */ if (f.y > 0) f.y = Math.max(0, f.y - 3 * dt); f.wait -= dt; const dx = f.tx - f.x, dz = f.tz - f.z, d = Math.hypot(dx, dz); if (d > 0.12) { const v = Math.min(d, (f.run ? 4 : 1.5) * dt); f.x += dx / d * v; f.z += dz / d * v; } else if (f.wait <= 0 && S.phase !== 'vista' && S.phase !== 'plunge') spot(S, f);
    } else if (f.s === 'ask') { // he turns his back, and comes. The ring only starts when he stands there
      // He never goes away because somebody was quick: if the page turns he comes along, waits beside you with his palm up, and his ring goes on when it is quiet again
      f.back = f.t > 0.3; const play = S.phase === 'play' || S.phase === 'after', busy = S.it.mode === 'come' || S.fall.on || S.phase !== 'play'; if (f.t > 0.5) { const w = BESIDE[f.slot] || BESIDE[3], side = S.ink === 'green', bx = M.x + (side ? w[0] : f.slot % 2 ? 0.75 : -0.75), bz = M.z + (side ? w[1] : -3.3), dx = bx - f.x, dz = bz - f.z, d = Math.hypot(dx, dz); if (d > 0.08) { const v = Math.min(d, 3.4 * dt); f.x += dx / d * v; f.z += dz / d * v; } else if (!f.here && play) { f.here = true; say(S, 'ask', { id: f.id }); } if (f.here && !busy) f.ring = Math.min(1, f.ring + dt / TUNE.ask); }
      if (f.here && play && (S.me.up || S.clap)) five(S, f);
      else if (f.ring >= 1) { f.s = 'walk'; f.back = f.here = false; f.ring = 0; f.t = 0; f.slot = -1; M.bonk = 1; spot(S, f); say(S, 'bonk', { id: f.id }); }
    } else if (f.s === 'friend') { const [x, z] = BESIDE[f.slot] || BESIDE[3], K = near(dt, f.t > 0.6 ? 4 : 0); f.x += (M.x + x - f.x) * K; f.z += (M.z + z - f.z) * K; }
    else if (f.s === 'up') {
      const i = k++, h = f.vy, up = Math.min(1, f.t / TUNE.rise); if (S.me.up && S.phase !== 'empty' && (S.it.mode !== 'come' || S.it.grab > 0)) { const a = i / Math.max(1, n) * 6.283 + 0.4, K = near(dt, 7), it = S.it.mode !== 'none'; f.x += (D.x + Math.cos(a) * 1.7 - f.x) * K; f.z += (D.z + Math.sin(a) * 0.8 - f.z) * K; f.y += ((it ? 1.8 : 4) + (i % 3) * (it ? 0.4 : 0.55) - f.y) * K; }
      else { const make = S.it.mode === 'come' || S.it.mode === 'air' || S.it.mode === 'held'; if (make) { const K = near(dt, 2.5); f.x += (START.x + (i % 2 ? 1 : -1) * (1.6 + (i >> 1) * 0.75) - f.x) * K; f.z += (START.z - TUNE.far - 5 - f.z) * K; } /* they make room for what is coming */ f.y += (h * (make ? 0.6 : 1) * ease(up) + Math.sin(f.t * 1.7 + i) * 0.12 * up - f.y) * near(dt, up < 1 ? 30 : 4); }
      const g = (f.x - D.x + 1.8) / 3.6 * 0.7; f.ink = S.me.up ? cl((D.gather - g) / 0.3, 0, 1) : f.ink * (1 - near(dt, 5));
    } else if (f.s === 'fall') { f.wait -= dt; if (f.wait <= 0) { f.vy += TUNE.g * dt; f.y -= f.vy * dt; if (f.y <= 0) { f.y = 0; f.s = 'flat'; f.t = 0; S.fall.n++; say(S, 'land', { id: f.id, x: f.x, z: f.z }); } } }
    else if (f.s === 'flat') { if (f.t > 0.8) { f.s = 'off'; say(S, 'scribble', { id: f.id, x: f.x, z: f.z }); } }
  }
}

// ---------- what comes down ----------
/** Everything that hangs comes down where you look. The heavy one goes last. by: 'hand' or 'sneeze' */
function letGo(S, by) {
  const F = S.fall, I = S.it; if (F.on) return false; const it = I.mode === 'held' || I.mode === 'air' || (I.mode === 'floor' && by === 'sneeze'); let i = 0;
  for (const f of S.folk) if (f.s === 'up') { f.s = 'fall'; f.wait = i++ * 0.07; f.vy = 0; f.ink = 1; } if (!i && !it) return false;
  Object.assign(F, { on: true, by, n: 0, it, wait: it ? TUNE.beat : 0 }); if (it) { I.mode = 'poise'; I.t = 0; I.vy = 0; if (I.y < 3) I.vy = -11; } say(S, 'drop', { n: i, it, by }); return true;
}
/** First he holds his breath, so that one sees who it was. A hand that moves meanwhile is quicker than any sneeze. */
function breathe(S) { if (S.ah.t > 0) return; const f = S.folk.find((q) => q.s === 'up') || S.folk.find((q) => q.s === 'walk'); S.ah.id = f ? f.id : -1; S.ah.t = TUNE.breath; say(S, 'breath', { id: S.ah.id }); }
function sneeze(S) { let f = S.folk[S.ah.id]; if (!f || (f.s !== 'up' && f.s !== 'walk')) f = S.folk.find((q) => q.s === 'up') || S.folk.find((q) => q.s === 'walk'); say(S, 'sneeze', { id: f ? f.id : -1 }); S.me.tired = true; letGo(S, 'sneeze'); }
/** Something big has landed: whoever stood there is a drawing now, all the others jump, and the page will turn. */
function thump(S, by, x, z, r) {
  let n = S.fall.n; for (const f of S.folk) { if (f.s !== 'walk' && f.s !== 'draw') continue; if (Math.hypot(f.x - x, f.z - z) < r && by !== 'flat') { f.s = 'flat'; f.t = 0; f.y = 0; n++; } else f.hop = 1; }
  S.fall.on = false; S.fall.n = 0; S.stats.thumps++; S.stats.best = Math.max(S.stats.best, n); say(S, 'thump', { n, step: S.step, by, x, z }); if (S.hero.pose === 'hang') { S.hero.pose = 'practise'; S.hero.t = 0; }
  if (S.phase === 'open' || S.phase === 'play') { go(S, 'after'); if (by !== 'flat') say(S, 'laugh', { side: -1, n }); } S.drop.gather = 0;
}
function falling(S, dt) {
  const F = S.fall, I = S.it; if (!F.on) return; if (S.folk.some((f) => f.s === 'fall')) return;
  if (!F.it) { if (S.phase === 'open') return thump(S, F.by, S.drop.x, S.drop.z, S.drop.r); F.on = false; say(S, 'plop', { n: F.n }); F.n = 0; return; } // only people: a plop, the page stays
  if (I.mode !== 'poise') return; if (I.vy < 0) return; if (F.wait === TUNE.beat) say(S, 'beat', { step: S.step }); F.wait -= dt; if (F.wait <= 0) { I.mode = 'fall'; I.t = 0; I.vy = 0; say(S, 'heavy', { step: S.step }); }
}
const HELD = 3.9; // how high it hangs
function thing(S, dt) {
  const I = S.it, M = S.me, D = S.drop; I.t += dt; const fx = START.x, fz = START.z - TUNE.far;
  if (I.mode === 'floor') { I.x = fx; I.z = fz; I.y += ((I.heave / TUNE.heave) * 1.6 - I.y) * near(dt, 14); if (M.up && !S.fall.on && I.t > 0.35) { I.mode = 'air'; I.t = 0; say(S, 'rise', { step: I.step }); } }
  else if (I.mode === 'air' || I.mode === 'held') { const K = near(dt, I.mode === 'held' ? 6 : 4.5); if (M.up) { I.x += (D.x - I.x) * K; I.z += (D.z - I.z) * K; } I.y += (HELD + Math.sin(I.t * 2) * 0.12 - I.y) * K; I.ink = M.up ? D.gather : I.ink * (1 - near(dt, 5)); }
  else if (I.mode === 'poise') { if (I.vy < 0) { I.y -= I.vy * dt; I.vy += 24 * dt; if (I.vy > 0) I.vy = 0; } I.ink = 1; }
  else if (I.mode === 'fall') { if (I.step === 4) { I.y -= HELD / TUNE.slow * dt; for (const f of S.folk) if (f.s === 'walk') { f.tx = I.x + ((f.id % 5) - 2) * 0.5; f.tz = I.z + ((f.id % 3) - 1) * 0.5; f.run = true; } } else { I.vy += TUNE.g * 1.25 * dt; I.y -= I.vy * dt; } if (I.y <= 0) { I.y = 0; I.mode = 'down'; I.t = 0; thump(S, S.fall.by, I.x, I.z, D.r); } }
  else if (I.mode === 'come') { // from the front and above, growing, and never from behind
    const rv = I.step === 3 ? TUNE.revealBig : TUNE.reveal; if (I.t < rv) { const k = ease(cl(I.t / rv, 0, 1)); I.x = fx; I.z = lerp(fz - 12, fz - 3, k); I.y = lerp(9.5, 6.4, k); return; }
    if (S.q.want) { // somebody wants it: it hurries into the hand
      if (!I.grab) { I.ax = I.x; I.ay = I.y; I.az = I.z; } I.grab = Math.min(1, I.grab + dt / TUNE.grab); const k = ease(I.grab); I.x = lerp(I.ax, D.x, k); I.z = lerp(I.az, D.z, k); I.y = lerp(I.ay, HELD, k);
      if (I.grab >= 1) { I.mode = 'held'; I.t = 0; I.ring = I.grab = 0; S.q.want = false; D.gather = 0; M.heldT = 0; S.stats.catches++; say(S, 'catch', { step: I.step }); say(S, 'gasp', { side: 1 }); } return; }
    if (!I.ring) say(S, 'closing', { step: I.step, ms: TUNE.ring * 1000 }); I.ring = Math.min(1, I.ring + dt / TUNE.ring); const k = I.ring * I.ring; I.x = fx; I.z = lerp(fz - 3, M.z - 4.6, k); I.y = lerp(6.4, 3.3, k);
    if (I.ring >= 1) { if ((S.q.late += dt) > TUNE.grace) { I.mode = 'down'; I.ring = 0; I.y = 0; I.x = M.x; I.z = M.z - 1; M.flat = 1; say(S, 'squash', { step: I.step }); thump(S, 'flat', M.x, M.z, 0); } }
  }
}

// ---------- the visit ----------
/** Hand up: it all slides together and is coloured in. Hand down: it falls. Used on every page. */
function sky(S, dt) {
  const D = S.drop, M = S.me, Q = S.q; if (!S.fall.on) aim(S); D.n = aloft(S);
  if (S.ah.t > 0) { S.ah.t -= dt; if (S.fall.on || S.went) S.ah.t = 0; else if (S.ah.t <= 0) { S.ah.t = 0; sneeze(S); } }
  if (M.up && !S.fall.on && S.it.mode !== 'come') { if (S.went === 1 || !D.gather) say(S, 'gather', { n: D.n }); const was = D.gather; D.gather = Math.min(1, D.gather + dt / TUNE.color); if (was < 1 && D.gather === 1) say(S, 'full', { n: D.n }); if (M.heldT > TUNE.hold) breathe(S); }
  else if (S.went === -1 && !S.fall.on) letGo(S, 'hand'); if (!M.up && !S.fall.on) D.gather = 0;
  // nobody does anything: somebody has to sneeze
  Q.idle = M.up || S.fall.on || S.it.mode === 'come' ? 0 : Q.idle + dt; if (Q.idle > (S.phase === 'open' ? 9 : TUNE.idle) && S.pt > 6) { Q.idle = 0; breathe(S); }
  S.hint = S.fall.on ? '' : M.up ? (M.heldT > 1.7 && S.it.mode !== 'come' ? 'down' : '') : S.it.mode === 'come' && I_(S) ? 'up' : S.phase === 'open' ? (S.pt > 4.6 - soon(S) ? 'up' : '') : Q.idle > (S.step < 3 ? 2.6 : 4.5) ? 'up' : '';
}
const soon = (S) => (S.again ? 1.7 : 0); // whoever knows the first man does not have to wait for his hands
const I_ = (S) => S.it.ring > (S.step < 3 ? 0.05 : 0.45) && !S.me.up;
function appear(S) { // the next drawing of It, on the page that has just come down
  const I = S.it; Object.assign(I, { step: S.step, ring: 0, ink: 0, heave: 0, t: 0, vy: 0, x: START.x, z: START.z - TUNE.far, y: 0, mode: S.ink === 'green' ? 'come' : 'floor' }); if (S.ink === 'green') { I.y = 9.5; I.z -= 12; } S.q.want = false; I.grab = 0; S.q.late = 0; S.q.asked = 0; S.q.idle = 0;
}
const CAP = 1.5; // so long everybody stares after the pen cap, before the red ring begins
const PHASE = {
  open(S, dt, inp) {
    const M = S.me, o = soon(S), was = S.pt - dt, at = (t) => was < t && S.pt >= t; if (at(0.35)) draw(S, M.x - 0.25, M.z - 5.2, o ? 0.7 : 2.2); if (at(3.1 - o)) { const f = S.folk.find((q) => q.s === 'walk'); if (f) { say(S, 'shot', { x: f.x, y: 1, z: f.z }); lift(S, f); say(S, 'er', { id: f.id }); } }
    for (const [i, t] of [3.5, 3.9, 4.3].entries()) if (at(t - o)) { const f = draw(S, M.x + [-1.7, 1.6, 0.4][i], M.z - [8.6, 8.2, 9.4][i]); if (f) spot(S, f, 0.9); } if (S.pt > 5.4 - o && !S.fall.on) shoot(S, inp, dt); if (S.pt > 3.6 - o) sky(S, dt); if (S.pt > 7.5 - o && !S.fall.on) crowd(S, dt, 3);
    if (at(o ? 1 : 2)) { S.dog.pose = 'trot'; S.dog.t = 0; }
  },
  play(S, dt, inp) {
    const I = S.it, Q = S.q, breath = S.step === 6 && S.pt < 2.8; S.breath = breath; if (!breath && !S.fall.on) { /* from letting go until the next page nobody goes up any more: all of them look */ shoot(S, inp, dt); crowd(S, dt, Math.min(7, 4 + S.step * 0.5)); } sky(S, dt);
    // one of them would like something. Only on quiet pages, one at a time
    if (S.ink === 'blue' && !Q.asked && S.pt > 0.7 && !breath && friends(S) < 4 && !S.fall.on && !S.folk.some((q) => q.s === 'ask')) { const f = S.folk.find((q) => q.s === 'walk'); if (f) { Q.asked = 1; f.s = 'ask'; f.t = 0; f.ring = 0; f.slot = friends(S); say(S, 'shy', { id: f.id }); } }
    if (I.step === 4 && !S.fall.on) for (const f of S.folk) f.run = false;
  },
  after(S) { // the mess, for a moment
    const big = S.step === 3 && S.pt > 0; if (S.pt < (big ? TUNE.afterBig : TUNE.after)) return; if (S.step === 9) return PHASE.toClack(S); go(S, 'turn'); S.fall.on = false; say(S, 'page', { from: S.ink, to: S.ink === 'blue' ? 'green' : 'blue', ms: (S.calm ? TUNE.turnCalm : TUNE.turn) * 1000 }); S.hint = '';
  },
  turn(S, dt) {
    const T = S.calm ? TUNE.turnCalm : TUNE.turn, was = S.turn; S.turn = Math.min(1, S.pt / T);
    if (was < 0.5 && S.turn >= 0.5) { // here the new page covers everything: now things change
      if (S.step === 10) return; let n = S.step + 1; if (S.step === 3 && S.t > 46) { n = 6; S.skipped = true; } /* slow evenings lose two drawings, never a turn */ S.step = n; S.ink = inkOf(n); for (const f of S.folk) { if (f.s === 'flat' || f.s === 'fall') f.s = 'off'; f.run = false; } S.it.mode = 'none'; S.me.flat = Math.min(S.me.flat, 0.25);
      S.ah.t = 0; if (n === 6) { let i = 0; for (const f of S.folk) if (f.s === 'walk' || f.s === 'draw') { if (i > 3) { f.s = 'off'; continue; } f.s = 'walk'; f.t = 0; f.tx = f.x = START.x + [-2.35, 2.45, -1.75, 1.85][i]; f.tz = f.z = START.z - TUNE.far - 0.9 - (i >> 1) * 0.8; f.wait = 3; i++; } Object.assign(S.dog, { x: START.x + 0.6, z: START.z - TUNE.far - 0.3, pose: 'sleep', t: 0 }); } // the hill is for looking at: everybody stands beside it, and the dog has the mattress
      if (S.ink === 'green') { let i = 0; for (const f of S.folk) if (f.s === 'up') { f.x = START.x + (i % 2 ? 1 : -1) * (1.6 + (i >> 1) * 0.75); f.z = START.z - TUNE.far - 5; f.y = f.vy * 0.6; i++; } } // on the new page nobody hangs in front of what is coming
    }
    if (S.turn >= 1) { S.turn = 0; S.me.tired = false; if (S.step === 10) { go(S, 'empty'); say(S, 'empty'); S.ink = 'blue'; return; } go(S, 'play'); S.me.heldT = 0; appear(S); say(S, 'add', { step: S.step, what: TEN[S.step], side: S.ink === 'green' ? 1 : -1 }); if (S.ink === 'green') say(S, 'laugh', { side: 1, n: S.step }); }
  },
  // a pen cap, from very high up. Everybody looks as if they had never seen a volcano
  toClack(S) { go(S, 'clack'); S.hush = true; S.hint = ''; S.it.mode = 'hide'; S.it.t = 0; say(S, 'clack'); for (const f of S.folk) if (f.s === 'ask' || f.s === 'up') { f.s = 'walk'; f.y = 0; f.back = f.here = false; f.ring = 0; } let n = 0; for (const f of S.folk) if (f.s === 'walk' || f.s === 'draw') n++; while (n++ < 6) { const f = draw(S, START.x + (n - 3.5) * 1.1, START.z - 7 - (n % 2) * 1.2, 0.3); if (!f) break; } },
  clack(S, dt) { S.it.y = 0; const b = S.pt - dt; if (b < CAP && S.pt >= CAP) say(S, 'ring', { ms: 1300 }); S.it.ring = cl((S.pt - CAP) / 1.3, 0, 1); if (S.pt > CAP + 1.5) { go(S, 'fly'); say(S, 'flight', { ms: 1500 }); S.me.tired = false; } },
  fly(S) { S.it.ring = 0; const k = cl(S.pt / 1.5, 0, 1); S.me.y = APEX * (1 - (1 - k) ** 3); if (k >= 1) { go(S, 'vista'); say(S, 'vista'); S.hush = false; S.it.mode = 'beside'; S.q.used = false; S.drop.gather = 0; let i = 0; for (const f of S.folk) { if (f.s === 'friend' || f.s === 'walk' || f.s === 'draw') { f.s = 'walk'; f.back = true; f.run = true; f.slot = -1; f.tx = MOUTH.x - 3 + (i % 4) * 1.7; f.tz = MOUTH.z - 0.9 + Math.floor(i / 4) * 1.5; if (Math.hypot(f.tx - f.x, f.tz - f.z) > 13) f.x = MOUTH.x - 6 - i; i++; } } while (i < 8) { const f = draw(S, MOUTH.x + 4.5, MOUTH.z + (i % 3) - 1); if (!f) break; f.back = true; f.run = true; f.tx = MOUTH.x - 3 + (i % 4) * 1.7; f.tz = MOUTH.z - 0.9 + Math.floor(i / 4) * 1.5; i++; } } },
  vista(S, dt) { // two seconds in which nobody has to do anything. Then: you are what comes down
    const M = S.me; S.drop.x = MOUTH.x; S.drop.z = MOUTH.z; if (S.pt < 2) { S.hint = ''; return; } if (M.up) { if (!M.pal) { M.pal = true; say(S, 'pal'); } S.drop.gather = Math.min(1, S.drop.gather + dt / TUNE.color); } S.hint = M.up ? (M.heldT > 1.7 && S.pt > 3.7 ? 'down' : '') : S.pt > 2.6 ? 'up' : '';
    const own = S.pt > (M.pal ? 5.5 : 6); if (own) say(S, 'sneeze', { id: -2 }); if (own || (S.went === -1 && M.pal)) { S.hint = ''; go(S, 'plunge'); M.tired = !!own; say(S, 'youfall', { pal: M.pal, ms: 1300 }); }
  },
  plunge(S) { const M = S.me, k = cl(S.pt / 1.3, 0, 1), e = k * k; M.y = APEX * (1 - e); M.x = lerp(START.x, MOUTH.x - 0.5, ease(k)); M.z = lerp(START.z, MOUTH.z + 5, ease(k)); if (k >= 1) { M.y = 0; S.fall.n = 0; thump(S, 'you', MOUTH.x, MOUTH.z, 6); say(S, 'snap'); go(S, 'snap'); } },
  snap(S) { if (S.pt < 0.9) return; go(S, 'turn'); S.step = 10; say(S, 'page', { from: 'blue', to: 'none', ms: (S.calm ? TUNE.turnCalm : TUNE.turn) * 1000 }); S.it.mode = 'loop'; Object.assign(S.me, { x: START.x, z: START.z, y: 0 }); let i = 0; for (const f of S.folk) { f.s = i < 7 ? 'hang' : 'off'; f.back = false; f.t = 0; i++; } S.dog.pose = 'away'; Object.assign(S.hero, { pose: 'look', t: 0 }); },
  empty(S, dt) { // the hand that stays up. Nothing comes back
    const M = S.me, E = S.empty, H = S.hero; if (S.pt > 1 && S.pt - dt <= 1) say(S, 'silence'); E.loopT = Math.max(0, E.loopT - dt); if (E.loopT > 0) E.loop += dt * 0.9 * Math.min(1, E.loopT / 0.6);
    // whenever the hand comes down, everything falls past, from the first moment on. While it is up he comes nearer, and when it goes down he slips back a little. The seconds are added up
    if (M.up && S.pt > 1.2) { if (S.pt > 2.5 && !E.heard) { E.heard = true; say(S, 'reach'); } /* first the silence where the laugh should be */ E.loopT = Math.min(E.loopT, 0.5); E.hold = Math.min(TUNE.stay, E.hold + dt); } else if (S.went === -1 && S.pt > 0.3) { E.loopT = 1.9; say(S, 'loop'); } E.near += (Math.max(0, E.hold / TUNE.stay - (M.up ? 0 : 0.1)) - E.near) * near(dt, M.up ? 9 : 4);
    const dog = S.dog; if (!M.up && S.pt > (E.hold ? TUNE.dog + 4 : TUNE.dog) && dog.pose === 'away') { dog.pose = 'paws'; dog.t = 0; say(S, 'paws'); }
    S.hint = M.up || dog.pose === 'paws' ? '' : S.pt > 3.4 || E.hold > 0 || (E.loop > 0 && E.loopT < 0.7) ? 'stay' : ''; const paws = !M.up && dog.pose === 'paws' && dog.t > 4; if (E.hold >= TUNE.stay || paws) { S.hint = ''; H.pose = 'come'; H.t = 0; E.on = paws ? 'paws' : 'hand'; go(S, 'land'); say(S, 'lets', { on: E.on }); }
  },
  land(S, dt, inp) { const Q = S.q, tap = S.went === 1 || (inp.shoot && !Q.click); Q.click = inp.shoot; if (S.bell && tap) say(S, 'bag', { n: Q.bags++ }); /* no lesson any more: every tap throws another bag */ const H = S.hero, was = S.pt - dt, at = (t) => was < t && S.pt >= t; if (at(0.45)) { H.pose = 'land'; H.t = 0; say(S, 'tk', { on: S.empty.on }); } if (at(1.5)) say(S, 'fanfare'); if (at(2.9)) say(S, 'ow'); if (at(4)) say(S, 'watch'); if (at(4.6)) { say(S, 'bell'); S.bell = true; } if (S.pt > TUNE.land) { go(S, 'old'); say(S, 'page', { from: 'blue', to: 'old', ms: 1200 }); } },
  old(S) { S.turn = cl(S.pt / 1.2, 0, 1); if (S.pt > 1.2) S.turn = 0; if (S.pt >= 0.6 && S.ink !== 'old') { S.ink = 'old'; S.it.mode = 'none'; S.dog.pose = 'away'; S.hero.pose = 'hang'; for (const f of S.folk) f.s = 'off'; } if (S.pt > 4.2 && !S.q.done) { S.q.done = true; say(S, 'end', { ...S.stats }); go(S, 'done'); } },
  done() {},
};
function extras(S, dt) {
  const H = S.hero, d = S.dog; H.t += dt; if (H.pose === 'practise' && H.t > 1.5) { H.pose = 'hang'; H.t = 0; } if (H.pose === 'practise' && H.t >= 0.4 && H.t - dt < 0.4) say(S, 'almost');
  d.t += dt; if (S.phase === 'empty' || S.phase === 'land' || d.pose === 'away') return; const go2 = S.step === 6 && S.it.mode === 'floor' ? [START.x + 0.6, START.z - TUNE.far - 0.3, 'sleep'] : [START.x - 0.95, START.z - 3.2, S.hush ? 'hide' : S.me.up ? 'paw' : 'sit'], dx = go2[0] - d.x, dz = go2[1] - d.z, D = Math.hypot(dx, dz);
  if (D > 0.1) { d.pose = 'trot'; const v = Math.min(D, 3.6 * dt); d.x += dx / D * v; d.z += dz / D * v; } else if (d.pose !== go2[2]) { if (d.pose === 'trot') say(S, 'dog', { pose: go2[2] }); d.pose = go2[2]; d.t = 0; }
}
/** HIGH FIVE by pointing: whoever stays on a raised palm for a quarter of a second has given it one. The palm pulls the pen a little, so it is easy to stay. Only pointing past it does nothing. */
export const PALM = { stay: 0.25, on: 0.11, pull: 0.2, force: 0.6 };
function stay(S, inp, dt) {
  const M = S.me, Q = S.q, f = inp.look && !M.up ? S.folk.find((q) => q.s === 'ask' && q.here) : null; if (!f) { Q.stay = 0; return; }
  const to = cl(Math.atan2(f.x - M.x, M.z - f.z), -0.75, 0.75), d = to - cl(inp.look.yaw, -0.75, 0.75), a = Math.abs(d); if (a < PALM.pull) M.yaw += d * PALM.force * (1 - a / PALM.pull);
  Q.stay = a < PALM.on ? (Q.stay || 0) + dt : Math.max(0, (Q.stay || 0) - dt * 2); if (Q.stay < PALM.stay) return; Q.stay = 0; five(S, f);
}
const NONE = { look: null, hand: false, shoot: false, clap: false }, LEAN = { look: null, hand: false, shoot: false, clap: false };
/** Whatever comes in over a line: nothing in it can break an evening. */
const safe = (i) => { if (!i) return NONE; if (!i.look || (Number.isFinite(i.look.yaw) && Number.isFinite(i.look.pitch))) return i; return Object.assign(LEAN, { hand: !!i.hand, shoot: !!i.shoot, clap: !!i.clap }); };
/** One picture further. input: { look: { yaw, pitch } or null, hand: true while it is up, shoot, clap }. dt in seconds, any size up to a twentieth. Afterwards S.ev holds what happened in this step, in order. */
export function step(S, input, dt) {
  dt = Number.isFinite(dt) ? cl(dt, 0, 0.05) : 0; input = safe(input); S.ev.length = 0; S.t += dt; S.pt += dt; S.clap = !!input.clap; hands(S, input, dt); const P = S.phase; PHASE[P](S, dt, input); if (S.phase === 'open' || S.phase === 'play' || P === 'clack' || S.phase === 'after') { people(S, dt); if (S.phase !== 'clack') thing(S, dt); if (S.phase === 'open' || S.phase === 'play') falling(S, dt); } else if (S.phase === 'turn' || S.phase === 'vista' || S.phase === 'plunge' || S.phase === 'snap') people(S, dt);
  extras(S, dt); stay(S, input, dt); return S;
}
/** The input the rules understand, empty. */
export const input = () => ({ look: null, hand: false, shoot: false, clap: false });
