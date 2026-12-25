import * as THREE from 'three';
import { BREATH, LAND, cl, part, soft } from '../hic.js';
import { LOW, PUNCH } from '../../shared/bout.js';
import { clay, paint, warm } from './clay.js';
/**
 * Boxing: it comes with the first ordinary punch that is thrown 14.6 seconds after the bell, just after it has landed, stays for 15 seconds, and goes in the pause if somebody is knocked out. If a rival is in a scene of his own it comes when that is over.
 * Two people must get it at the same moment, although one of them hears everything later than the other. So nothing here goes by when we heard it, only by what the referee says: when a punch was thrown and how long it takes, how many were thrown since, how strong everybody still is.
 */
export const FROM = 14600, LONG = 15000, AFTER = 120, MOST = 6000, HOPE = 8000; // HOPE: so long it waits for the end of one of his scenes
const BEAM = ['blast', 'final'], SCENE = ['open', 'trip', 'back'], AWAY = 1500, OWN = ['hit', 'show', 'wall', 'air', 'down'];
const SURE = 300, LATE = 800, HARD = 2.4, SPARE = 15; // SURE and LATE: so long before it comes or goes nothing changes any more, the other page may have begun already. HARD: a lucky punch hurts so many times as much as an ordinary one. SPARE: with less left than this it waits for the next round
export function when(h, m, now) {
  const o = (h.told ||= { hit: [0, 0], hurt: [0, 0], up: [0, 0], wait: 0, show: 0, pull: 0, last: 0, lag: 400, scenes: 0, out: 0 }), first = h.page(h.start) + FROM, punch = m.k === 'm', bot = h.g.link.bot; if (punch) o.lag = Math.min(o.lag, Math.max(0, now - h.page(m.at)));
  const at = punch ? h.page(m.at) : m.k === 'clash' ? h.page(m.at) - 900 : m.k === 'land' ? o.hit[m.who] : m.k === 'clashed' ? o.pull : ['won', 'power'].includes(m.k) && !m.time && now - o.last < 1000 ? o.last : now - (bot ? 0 : o.lag); // a knock-out and a second wind come with the punch that did it
  if (m.k === 'clash') o.pull = at + 900 + m.ms; if (m.k === 'land' || m.k === 'clashed') o.last = at; if (m.k === 'power') o.up[m.who] = 1; if (m.k === 'power' || m.k === 'clashed') o.wait = Math.max(o.wait, 2); if (m.k === 'won') { o.wait = 3; o.up = [0, 0]; }
  const big = punch && BEAM.includes(m.m), scene = SCENE.includes(m.k) || ((m.k === 'clashed' || (m.k === 'land' && m.wall)) && m.stun > AWAY), until = scene ? at + (m.ms || m.stun) + 300 : m.k === 'won' ? at + 2000 : m.k === 'power' ? at + m.ms + 900 : m.k === 'clash' ? at + m.ms + 1800 : big ? at + m.T + 1500 : 0; // something bigger is on until then
  if (until) { o.show = Math.max(o.show, until); if (h.at > now && !h.forced && at < h.at - (!bot ? SURE : m.k === 'open' ? BREATH * 1000 : 0)) h.at = h.till = 0; else if (h.at && !o.out && at < (h.till ||= h.at + LONG) - (bot ? BREATH * 1000 : LATE)) h.till = m.k === 'won' ? Math.max(until, h.at + 1500) : Math.max(h.till, Math.min(until, h.at + LONG + MOST)); if (h.at && m.k === 'won') o.out = 1; }
  if (h.at && !h.till) h.till = h.at + LONG; if (punch) { o.hit[m.who] = at + m.T; o.hurt[m.who] = big ? 99 : (PUNCH[m.m]?.dmg || 9) * HARD; } const his = bot && scene && m.k !== 'open', fit = () => !m.s || m.s.hp.every((hp, i) => hp > (o.up[i] ? 0 : LOW) + SPARE + (o.hit[1 - i] > at ? o.hurt[1 - i] : 0)); if (his) o.scenes++; if (h.at) return;
  if (his) { if (o.show >= first && fit()) { h.at = o.show; h.till = h.at + LONG; } return; } if (!punch || big || m.fin) return; if (o.wait) return void o.wait--; if (at >= Math.max(o.show, first + (o.scenes ? HOPE : 0)) && fit()) { h.at = at + m.T + AFTER; h.till = h.at + LONG; }
}

const PI = Math.PI, me = (h, w) => (w === h.app.seat ? 0 : 1), HITS = ['hit', 'counter', 'break', 'caught'], KICKS = ['knee', 'kick', 'high'];
/** What he hits with: the glove, or the shoe. */
const fist = (f) => { const k = f.act.side > 0 ? 1 : 0; return KICKS.includes(f.act.m) ? f.av.legs[k].f : f.av.arms[k].hand; };
/** `dough` */
const GROW = [2.6, 3.1], RISE = 200, SINK = 0.34;
/** A shape made of a palm, a thumb and four knuckles. */
function print() {
  const l = [], blob = (r, x, y) => { l.push([new THREE.CircleGeometry(r + 0.035, 20), '#1a1220', x, y, 0], [new THREE.CircleGeometry(r, 20), '#fff1d6', x, y, 0.012]); }; for (let i = 0; i < 4; i++) blob(0.075, -0.165 + i * 0.11, 0.1 - Math.abs(i - 1.5) * 0.018); for (const x of [-0.11, 0, 0.11]) blob(0.115, x, -0.03); blob(0.06, -0.225, -0.05); blob(0.06, -0.185, -0.1);
  for (const x of [-0.11, 0, 0.11]) l.push([new THREE.CapsuleGeometry(0.009, 0.075, 3, 6), '#1a1220', x, 0.06, 0.012]); return new THREE.Mesh(clay(l), paint());
}
/** Once in a match, for his own hand. Seconds of its three parts. */
const HEAVY = [0.22, 0.42, 1.05, 1.3];
export const dough = {
  ready(h) { h.s.k = [0, 0]; h.s.with = [null, null]; h.s.flat = [-9e9, -9e9]; h.s.n = 0; h.s.heavy = -9e9; h.s.hold = h.s.bump = 0; h.s.print = print(); warm(h, h.s.print); },
  hear(h, m, now) { if (m.k !== 'land' || h.t < LAND || h.u > -0.5) return; const w = me(h, m.who); if (HITS.includes(m.res) && !BEAM.includes(m.m)) { h.s.flat[1 - w] = now; h.app.audio.toy('boing', { semi: -7, vol: 0.6 }); } },
  draw(h, t, u, dt) {
    const { g, s } = h, now = performance.now(), much = h.much(), a = h.app.audio;
    for (const i of [0, 1]) {
      const f = g.f[i], x = f.act, hits = x?.k === 'hit' && !BEAM.includes(x.m); let to = 0; if (hits) { s.with[i] = fist(f); to = x.st ? 1 - soft(cl((x.s - 0.05) / SINK)) : soft(cl(1 - (x.hit - now) / RISE)); if (!x.st && to > 0 && !s.k[i] && much === 1 && ++s.n % 2) a.toy('ooh', { semi: i ? -5 : 0, vol: 0.4 }); }
      s.k[i] = Math.max(to, s.k[i] - dt / SINK); if (s.k[i] > 0.01 && s.with[i]) { const o = h.loan.take(s.with[i]), k = 1 + GROW[i] * s.k[i] * much; o.scale.multiplyScalar(k); }
      const q = (now - s.flat[i]) / 1000, long = i ? 0.62 : 0.4; if (q > 0 && q < long + 0.5) { const p = much * (q < long ? 1 - Math.exp(-q * 40) : Math.exp(-(q - long) * 9) * Math.cos((q - long) * 26)), o = h.loan.take(f.av.head); o.scale.x *= 1 + 0.3 * p; o.scale.y *= 1 + 0.12 * p; o.scale.z *= Math.max(0.2, 1 - 0.75 * p); if (i) { const m = s.print; if (q < long + 0.12 && much === 1) { if (!m.parent) { o.children[0].add(m); m.position.set(0, -0.02, 0.62); m.rotation.z = 0.25; } } else m.removeFromParent(); } if (i && q > long && s.pop !== s.flat[1]) { s.pop = s.flat[1]; a.toy('pop!', { vol: 0.6 }); } }
    }
    const f = g.f[1], hand = f.av.arms[0].hand, his = f.act?.k === 'hit', own = OWN.includes(f.act?.k); if (h.left) return void h.loan.take(hand).scale.multiplyScalar(1 + 0.6 * h.left); if (s.his && !own && !s.bump && t > 4 && u < -2 && !h.calm && g.phase === 'fight') { s.heavy = now; s.hold = 1; } s.his = his; const q = (now - s.heavy) / 1000; if (q > HEAVY[3] || !s.hold) return; if (own) s.hold = Math.max(0, s.hold - dt / 0.12);
    const free = 1 - soft(cl((q - HEAVY[2]) / (HEAVY[3] - HEAVY[2]))), big = soft(cl(q / HEAVY[0])) * free * s.hold, down = cl((q - HEAVY[0]) / (HEAVY[1] - HEAVY[0])) ** 2 * free * s.hold, r = h.loan.take(f.av.root); h.loan.take(hand).scale.multiplyScalar(1 + 3.4 * big); if (!s.swell) { s.swell = 1; a.toy('ooh', { semi: -7, vol: 0.7 }); f.av.setFace('wow', 0.5); }
    if (down >= 0.99 && !s.bump) { s.bump = 1; a.toy('thump'); a.fx('bonk'); f.av.setFace('oops', 1.2); h.W.shake = Math.max(h.W.shake, 0.9); h.cloud(f.av.handW[0], -0.6, 8, 0.6); } r.rotation.z += down * 0.75 + (s.bump && q < HEAVY[2] ? 0.05 * Math.sin(q * 40) * Math.exp(-(q - HEAVY[1]) * 6) : 0); r.position.x -= down * 0.35; hand.position.y -= down * 0.55;
  },
  end(h) { const m = h.s.print; m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); },
};

/** `jelly` */
export const jelly = {
  ready(h) { h.s.at = [-9e9, -9e9]; h.s.amp = [0, 0]; h.s.slide = 0; h.s.to = 0; h.s.hat = part(h.av[1])[1]; },
  hear(h, m, now) { if (m.k !== 'land' || !['block', ...HITS].includes(m.res) || h.t < LAND || h.u > -0.5) return; const w = 1 - me(h, m.who); this.shake(h, w, m.res === 'block' ? 0.6 : 1, now); this.shake(h, 1 - w, 0.35, now); if (w) h.s.to += 2.1; },
  shake(h, i, k, now) { h.s.at[i] = now; h.s.amp[i] = Math.max(k, 0); if (k > 0.5) h.app.audio.toy('blub', { semi: i ? 0 : 5, vol: 0.8 }); },
  draw(h, t, u, dt) {
    const { g, s } = h, now = performance.now(), much = h.much(); if (!s.first && t > LAND) { s.first = 1; for (const i of [0, 1]) this.shake(h, i, 1.25, now); } s.slide += (s.to - s.slide) * (1 - Math.exp(-dt * 5));
    for (const i of [0, 1]) {
      const f = g.f[i], q = (now - s.at[i]) / 1000, tells = f.act?.k === 'hit' && !f.act.st ? 0.55 : 1, A = much * tells * (h.calm ? s.amp[i] * (i ? 0.48 : 0.38) * Math.exp(-q * (i ? 1.5 : 2.4)) + 0.035 : Math.min(0.62, s.amp[i] * (i ? 0.7 : 0.55) * Math.exp(-q * (i ? 1.1 : 1.6)) + 0.1)), up = (x) => (x > 0 ? x : x * 0.5), w = A * up(Math.sin(q * 13 + 1.2)) /* not so tall that the face leaves the picture */, r = h.loan.take(f.rig), o = h.loan.take(f.av.torso), e = h.loan.take(f.av.head); if (h.calm) { r.scale.y *= 1 - A * 0.7; r.scale.x *= 1 + A * 0.5; r.scale.z *= 1 + A * 0.5; continue; } // with reduced motion: slowly, once
      r.scale.y *= 1 - w; r.scale.x *= 1 + w * 0.75; r.scale.z *= 1 + w * 0.75; o.rotation.z += A * 0.55 * Math.sin(q * 11); e.rotation.z -= A * 0.9 * Math.sin(q * 11 - 0.9); e.scale.y *= 1 - A * 0.7 * up(-Math.sin(q * 13 - 0.6)); e.scale.x *= 1 - A * 0.5 * Math.sin(q * 13 - 0.6);
    }
    if (s.hat && h.left) { const o = h.loan.take(s.hat); o.rotation.z += 0.42 * h.left; o.position.x -= 0.1 * h.left; o.position.y -= 0.04 * h.left; } else if (s.hat && !h.calm) { const o = h.loan.take(s.hat), k = much * cl(s.slide); o.rotation.y += s.slide * much; o.rotation.z += 0.34 * k; o.position.x += 0.05 * k * Math.cos(s.slide); o.position.z += 0.05 * k * Math.sin(s.slide); o.position.y -= 0.05 * k; }
  },
};
