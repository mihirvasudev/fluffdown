// The pictures for shared/arenalaws.js, and which night this browser is up to.
import * as THREE from 'three';
import { EVENING, KINDS } from '../shared/arena.js';
import { LONG, lawOf, order } from '../shared/arenalaws.js';
import { rider } from './arenalaw2.js';

const kept = (k) => { try { return localStorage[k]; } catch { return undefined; } }, keep = (k, v) => { try { localStorage[k] = v; } catch {} }, S = Math.sin, cl = (v, a, b) => Math.max(a, Math.min(b, v));
/** How many evenings after the first one this browser has finished. */
const nights = () => { const n = Math.floor(+kept('fd_nights')); return n > 0 && n < 1e6 ? n : 0; }, list = (k) => { try { const l = JSON.parse(kept(k) || '[]'); return Array.isArray(l) ? l.filter((n) => KINDS[n]?.boss) : []; } catch { return []; } };
/** To try one out: fd_law is 1, 2 or 3. It does not count. */
const wanted = () => { const f = +kept('fd_law'); return f === 1 || f === 2 || f === 3 ? f % 3 : -1; };
const next = () => { let q = nights() + 1; const w = wanted(); if (w >= 0 && order().includes(w)) while (lawOf(q) !== w) q++; return q; };
/** Fewer words on the screen. Seconds between two of the same: shouts in the world, small words, somebody from the fair. */
const QUIET = { pop: 5, small: 9, folk: 22 };
const HANDS = { 4: 2, 6: 1.9, 7: 1.5, 8: 2.7 }, long = (g) => !!g.nightN && !g.law;

/** Places at the end of the evening, first kind. */
function row(g, h) {
  const l = g.row_, T = g.T, s = l.length > 2 ? 0.5 : 0.6, b = g.beat, calm = g.W.calm ? 0.3 : 1; let z = 9.5 - l.reduce((a, k) => a + HANDS[k] * s, 0) * 0.86; for (const k of l) { z += HANDS[k] * s * 0.86; h.put(k, g.X0_ + 3.3, z, -Math.PI / 2, T * 3, 0.75 + 0.15 * S(b * Math.PI), 0, 1, s, Math.abs(S(b * Math.PI / 2)) * 0.25 * calm, 0.05 * S(b * Math.PI / 2) * calm, 1); z += HANDS[k] * s * 0.86; }
}
const TOWER = [[0, 1], [5, 0, 1], [0, 0, 5, 0], [1, 0, 3], [5, 1]], DAWN = { uSky: '#ffc48a', uSky2: '#ff9a94', uCloud: '#ffe6cf', uFar: '#c2577f', uNear: '#4a2354' };
/** Places at the end of the evening, second kind. */
function morning(g, h) {
  const D = g.dawn_, t = g.T - g.party_, still = g.W.calm, k = still ? 1 : cl((t - 0.8) / 5.2, 0, 1), e = k * k * (3 - 2 * k); if (!D.sun) { D.sun = new THREE.Mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshBasicMaterial({ color: '#fff0b8', fog: false })); D.sun.rotation.y = -Math.PI / 2; g.g.add(D.sun); D.from = {}; D.to = {}; for (const n in DAWN) { D.from[n] = g.W.u[n].value.clone(); D.to[n] = new THREE.Color(DAWN[n]); } } D.sun.position.set(62, -8 + 34 * e, 9.5 + (g.W.tall ? 3.2 : 12)); for (const n in DAWN) g.W.u[n].value.copy(D.from[n]).lerp(D.to[n], e);
  g.rocket = 9; let top = 0; TOWER.forEach((l, i) => { let y = 0; const z = 9.5 + (i - 2) * (g.W.tall ? 0.82 : 1.05); l.forEach((kind, j) => { const s = 0.62 * (kind === 1 ? 1.25 : 1); h.put(kind, g.X0_ + 2.7, z + (still ? 0 : S(t * 1.1 + i) * 0.03 * j), Math.PI / 2, t * 1.2 + i, 0.05, 0, 1, s, y, 0, 1); y += KINDS[kind].h * s * (kind === 1 ? 0.8 : 0.9); }); if (i === 2) top = y; });
  h.put(11, g.X0_ + 2.7, 9.5, Math.PI / 2 + (t > 6.2 ? Math.min(1, (t - 6.2) / 0.6) * Math.PI : 0), t * 1.5, 0.05, 0, 1, 0.42, top, 0, 1); if (t > (still ? 1 : 3.4) && !D.said) { D.said = true; g.$.bub.style.display = 'block'; g.yell({ talks: true, vx: g.X0_ + 2.7, vz: 9.5, y: top - 1.1 }, 'Oh. That is pretty.', 2800); }
}

export const hooks = {
  /** w: this page knows the one long night (shared/arenarun.js), and that is what everybody gets. Only who tries out one of the others (fd_law) asks for a night by its number. */
  tell(g) { return g.duel ? {} : wanted() < 0 ? { w: 1, n: EVENING.again } : { q: next(), b: list('fd_boss').slice(-LONG.met) }; },
  did_dealt(g, m) { if (m.full) { g.full = true; g.nightN = nights() + 2; g.last = m.last; if (kept('fd_sun') === '1') { keep('fd_sun', 2); g.again_ = true; } return; } if (!m.night) return; g.nightN = m.night; if (m.last) g.last = m.last; if (kept('fd_sun') === '1') { keep('fd_sun', 2); g.again_ = true; } g.folkT = m.law ? Infinity : g.folkT; g.word(`Night ${m.night}`, 'gold', 900); },
  hush(g, t, cls, l) {
    if (!long(g) || l > 1 || cls === 'num') return undefined; const T = g.T, L = g.said_ ||= {}, k = cls === 'folk' ? 'folk' : l ? 'small' : 'pop'; if (cls === 'run') return T < (g.wordT || 0) ? true : undefined; if (/^\+/.test(t) || T < (g.wordT || 0) || T < (g.stg?.t || 0) || T < (L[k] || 0)) return true; L[k] = T + QUIET[k]; return undefined;
  },
  opening(g) { if (g.full) { g.word_('Hold out till morning!', 'gold', 2300, '', null); return false; } return g.nightN ? false : undefined; },
  again() { return 'One more night!'; },
  born(g, o) { if (!o.k.boss || !(o.kind in HANDS)) return; (g.met_ ||= {})[o.id] = o.kind; keep('fd_boss', JSON.stringify([...list('fd_boss'), o.kind].slice(-LONG.met))); },
  did_die(g, m) { const k = g.met_?.[m.id]; if (k) keep('fd_beat', JSON.stringify([...new Set([...list('fd_beat'), k])])); },
  /** After the last wave: straight to the end of the evening. */
  on_saved(g, m) { if (!m.long) return undefined; g.won = true; keep('fd_saved', 1); g.snd('win'); const first = !kept('fd_sun'); g.dawn_ = first ? {} : null; g.finish(-2, first ? 0 : 5200); return true; },
  guests(g, X0, w) { if (!long(g)) return undefined; if (g.dawn_) return []; const L = []; for (const [dx, n, l] of [[1.3, 6, [1, 0, 5]], [-0.5, 2, [1]]]) for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5; L.push([l[i % l.length], X0 + dx, 9.5 + u * 2 * w * (dx < 0 ? 1.05 : 1.15), 0.25 + L.length * 0.09, 0.85]); } return L; },
  curtain(g, X0, early) {
    if (!g.nightN) return; g.X0_ = X0; if (long(g)) { g.row_ = list('fd_beat').slice(-4); if (g.won) keep('fd_beat', '[]'); }
    if (g.dawn_) { keep('fd_sun', 1); g.wide_ = true; g.frame(X0, true); const show = g.trophies; g.trophies = () => setTimeout(() => !g.gone && show.call(g), 4600); const party = g.party; g.party = (dt, beat) => { const t = g.T - g.party_; if (t > 6.6) { g.party = party; g.$.bub.style.display = ''; return; } g.av.forEach((a) => { a.yaw = a.root.rotation.y = Math.PI / 2 - (t > 6.2 ? Math.min(1, (t - 6.2) / 0.4) * Math.PI : 0); a.groove = 0.15; a.setFace('smile', 1); a.setPose(g.rest_ ||= a.target ? Float32Array.from(a.target) : []); a.update(dt, beat); }); }; }
    if (!(g.short && g.won)) g.onceMore(early); const n = g.nightN - 1; if (wanted() < 0) setTimeout(() => { if (g.won || g.T > 30 || g.app.lastEnd?.gone === undefined) /* it also counts if the other one leaves */ keep('fd_nights', Math.max(nights(), n)); }, 0);
  },
  drawn(g, dt, h) {
    if (!g.over) { const u = g.again_ && g.law !== 2 && g.t0 ? (performance.now() - g.t0) / 1000 : 0; if (u > 0.4 && u < 6) rider(g, h, u > 1.2 && u < 3.6 ? 'You again.' : ''); return; } if (!long(g)) return; if (g.dawn_) morning(g, h); if (g.row_?.length && !(g.dawn_ && g.T - g.party_ < 7)) row(g, h);
  },
  close(g) { const s = g.dawn_?.sun; if (s) { s.geometry.dispose(); s.material.dispose(); } },
};
