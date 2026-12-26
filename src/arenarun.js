// The pictures for shared/arenarun.js: the whole night as a string of lamps, the break with its shops and its button, and the two special waves coming and going.
import * as THREE from 'three';
import { yours } from '../shared/arenatoys.js';
import { SPOTS, clear } from '../shared/fair.js';
import { shop } from '../shared/arenafeel.js';
import * as law1 from './arenalaw1.js';
import * as law2 from './arenalaw2.js';
import './arenarun.css';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), dist = (g, s) => Math.hypot(s.x - g.me.x, s.z - g.me.z), LAWS = [null, law1, law2];
/** Pointing at the bell for so many seconds rings it (camera only), and so near to it, in radians. arrows: so many shops at once get one, seen: from so far. */
const BELL = { hold: 1.2, near: 0.16, lost: 3 }, SHOW = { arrows: 3, near: 4 };
export const S = (g) => g.run_ ||= { k: 0, of: 1 };

/** One lamp for every wave, a big one for every boss, and the sun at the end. */
function lamps(g, m) { g.$.wave.innerHTML = `<div class="ar-run">${m.from ? `<em>${m.wave}</em>` : ''}${Array.from({ length: m.last }, (_, i) => `<i${m.bosses.includes(i + 1) ? ' class="b"' : ''}><u></u></i>`).join('')}</div>`; S(g).l = [...g.$.wave.querySelectorAll('i')]; }
const light = (g) => { const s = S(g), w = g.wave - (s.from || 0); s.l?.forEach((e, i) => { e.classList.toggle('ok', i < w - (s.till ? 0 : 1)); e.classList.toggle('now', !s.till && i === w - 1); e.firstChild.style.transform = ''; }); g.$.wave.firstChild?.setAttribute('aria-label', s.from ? `Wave ${g.wave}` : `Wave ${g.wave} of ${s.l?.length}`); s.k = -1; };

/** The row of lamps from wave `from` on: kinds says what each of them is, 'boss' is a big one. */
export function string(g, from, kinds) { const s = S(g); s.from = from; s.kinds = kinds; lamps(g, { from, wave: from, last: kinds.length, bosses: kinds.map((k, i) => (k === 'boss' ? i + 1 : 0)) }); light(g); }

/** What is worth a walk right now: not yours yet, and you have the tickets. */
export const worth = (g) => SPOTS.map((s, i) => [s, i, dist(g, s)]).filter(([s, i, d]) => {
  const p = g.me; if (d < SHOW.near || p.cash < (g.F?.spots[i]?.cost ?? s.cost) || g.rest_?.[i] > g.T) return false; if (s.k === 'gate') return !g.open[s.i]; if (!there(g, s)) return false;
  return s.k === 'gun' ? !p.guns.some((q) => q[0] === s.g) : s.k === 'perk' || s.k === 'oven' ? !yours(p, s, g.full) : s.k === 'potion' ? !p.potion : true;
});
/** Behind a gate that is still shut? */
const there = (g, s) => (s.z > -0.9 || (s.x < 0 ? g.open[0] : g.open[1]) || (g.open[0] && g.open[1]));
/** Best first: a gate, a blaster, a drink for good, and then whatever is near. One of each kind. */
const RANK = { gate: 0, gun: 1, perk: 2, oven: 2, box: 3, ride: 4, potion: 5 };
export function picks(g) { const seen = new Set(); return worth(g).sort((a, b) => RANK[a[0].k] - RANK[b[0].k] || a[2] - b[2]).filter(([s]) => !seen.has(s.k) && seen.add(s.k)).slice(0, SHOW.arrows); }

/** Somebody who has never bought anything and has the tickets: the arrow at the edge shows the way to the nearest blaster. after: seconds into the break (and never beside the arrow to a hole), secs: so long, waves: in the breaks after these, most: so many breaks in a night. */
export const TELL = { after: 3.5, secs: 12, waves: [2, 6], most: 2, key: 'fd_shop' };
const knows = () => { try { return !!localStorage[TELL.key]; } catch { return false; } };
/** Which stand the arrow means now, or null. */
export function tell(g) {
  const s = S(g), T = g.T; if (!s.till || g.portalAt || g.me.state) return null; const t = T - Math.max((s.brk ?? T) + TELL.after, s.holeT || 0); if (t < 0 || t > TELL.secs || g.wave < TELL.waves[0] || g.wave > TELL.waves[1] || (s.ever ??= knows())) return null;
  if (s.toldW !== g.wave) { if ((s.told || 0) >= TELL.most) return null; const p = g.me, i = shop({ open: g.open }, { x: p.x, z: p.z, cash: p.cash, guns: p.guns.map(([n]) => ({ g: n })) }); if (i < 0) return null; s.told = (s.told || 0) + 1; s.toldW = g.wave; s.tellI = g.lead_ ?? i; } return SPOTS[s.tellI];
}

function arrow() { const m = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.62, 5).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffc91f', fog: false, depthTest: false, transparent: true })), o = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.9, 5).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#1a1220', fog: false, depthTest: false, transparent: true, side: THREE.BackSide })); const q = new THREE.Group(); q.add(o, m); o.renderOrder = 20; m.renderOrder = 21; q.visible = false; return q; }
/** The bell with the seconds on it, for people who have no hand free for a button. */
function bell() { const c = document.createElement('canvas'); c.width = c.height = 256; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, depthTest: false })); s.scale.setScalar(1.25); s.renderOrder = 22; s.visible = false; s.userData = { c, n: '' }; return s; }
function paint(b, secs, k) {
  const n = `${secs}|${Math.round(k * 20)}`; if (n === b.userData.n) return; b.userData.n = n; const x = b.userData.c.getContext('2d'); x.clearRect(0, 0, 256, 256); x.lineJoin = 'round'; x.beginPath(); x.arc(128, 128, 104, 0, 7); x.fillStyle = '#ffc91f'; x.fill(); x.lineWidth = 16; x.strokeStyle = '#1a1220'; x.stroke();
  if (k > 0.02) { x.beginPath(); x.arc(128, 128, 104, -Math.PI / 2, -Math.PI / 2 + Math.min(1, k) * Math.PI * 2); x.lineWidth = 18; x.strokeStyle = '#7dff5a'; x.stroke(); } x.fillStyle = '#1a1220'; x.beginPath(); x.moveTo(76, 62); x.lineTo(76, 134); x.lineTo(134, 98); x.fill(); x.beginPath(); x.moveTo(124, 62); x.lineTo(124, 134); x.lineTo(182, 98); x.fill(); x.font = '700 84px sans-serif'; x.textAlign = 'center'; x.fillText(secs, 128, 212); b.material.map.needsUpdate = true;
}
function hang(g, b) { const p = g.me; for (const a of [0.42, -0.42, 0.25, -0.25, 0]) for (const d of [5, 4, 3]) { const x = p.x - Math.sin(p.yaw + a) * d, z = p.z - Math.cos(p.yaw + a) * d; if (clear(p.x, p.z, x, z, g.open, 0.2) || (a === 0 && d === 3)) { b.position.set(x, 2.15, z); return; } } }

function go(g) { const s = S(g); if (!s.till || s.said || g.over) return; s.said = true; g.link.send({ t: 'ev', e: { k: 'go' } }); g.snd('bell'); }
function shut(g) { const s = S(g); s.till = 0; s.btn?.classList.remove('on'); s.arrows?.forEach((a) => { a.visible = false; }); if (s.bell) s.bell.visible = false; }

/** The special wave is over: everything it has put on the screen goes, and the ordinary night is back. */
function leave(g) {
  const n = g.law; g.law = 0; if (n === 1 && g.pl1) { g.pl1.P.clear(); g.pl1.flap = null; if (g.pl1.coat) g.pl1.coat.visible = false; }
  if (n === 2) { if (g.last_?.m) g.last_.m.visible = false; g.last_ = null; g.fatK = 0; g.view.scale.setScalar(1); if (!g.over) g.root.classList.remove('over'); for (const m of g.own_ || []) m.visible = false; }
}

export const hooks = {
  open(g) {
    const s = S(g), b = s.btn = document.createElement('button'); b.className = 'ar-late ar-ready'; b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M2 4l9 8-9 8zM12 4l9 8-9 8z"/></svg> Next wave in <b></b><kbd>N</kbd>'; g.root.append(b); b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); go(g); }); b.addEventListener('click', () => go(g));
    const key = (e) => { if (e.code === 'KeyN' && !e.repeat && !/INPUT|SELECT/.test(e.target.tagName || '')) go(g); }; window.addEventListener('keydown', key); g.off.push(() => window.removeEventListener('keydown', key));
    s.arrows = Array.from({ length: SHOW.arrows }, arrow); s.bell = bell(); g.g.add(...s.arrows, s.bell);
  },
  did_dealt(g, m) { if (!m.full) return; g.root.classList.add('full'); lamps(g, m); light(g); },
  did_wave(g, m) { if (!g.full) return; const s = S(g); shut(g); s.of = Math.max(1, m.of || 1); if (s.from && g.wave > s.from + s.kinds.length) s.from += s.kinds.length; lamps(g, { from: s.from, wave: g.wave, last: s.l.length, bosses: s.l.map((e, i) => (e.className.includes('b') ? i + 1 : 0)) }); light(g); },
  did_clear(g, m) { if (!g.full) return; const s = S(g); s.till = g.T + (m.ms || 0) / 1000; s.brk = g.T; s.said = false; s.held = 0; s.btn.classList.add('on'); light(g); if (g.wave === 5) law1.hooks.did_dealt?.(g); hang(g, s.bell); s.lost = g.T; },
  on_ready(g, m) { const s = S(g); s.till = g.T + m.ms / 1000; s.btn.classList.toggle('ok', !!s.said); return true; },
  on_law(g, m) { if (!m.n) { leave(g); return true; } g.law = m.n; LAWS[m.n].hooks.did_dealt?.(g, m); return true; },
  /** The first thing you buy yourself: the arrow has done its work, for good. A gate is no shop. */
  did_use(g, m) { if (!g.full || g.who(m.who) || SPOTS[m.i]?.k === 'gate') return; S(g).ever = true; try { localStorage[TELL.key] = '1'; } catch {} },
  screen(g, dt) {
    if (g.portalAt) S(g).holeT = g.T; /* one arrow at a time: the hole goes first */ g.buyAt = g.full && !g.over ? tell(g) : null; if (!g.full || g.over) return; const s = S(g), T = g.T, p = g.me; if (!s.till) { const l = s.l?.[g.wave - (s.from || 0) - 1]; if (l && !g.law) { const k = Math.round(20 * Math.max(0, Math.min(1, 1 - g.left / s.of))); if (k > s.k) { s.k = k; l.firstChild.style.transform = `scaleX(${k / 20})`; } } return; }
    const secs = Math.max(0, Math.ceil(s.till - T)); g.put('rdy', secs, (v) => { s.btn.querySelector('b').textContent = v; }); if (T > (s.pickT || 0)) { s.pickT = T + 0.4; s.pick = g.lead_ === undefined ? picks(g) : [[SPOTS[g.lead_], g.lead_, dist(g, SPOTS[g.lead_])]]; /* one thing at a time: where the friend is waiting */ }
    const quiet = g.portalAt && T < g.portalAt.gone && s.till - T > 12; s.arrows.forEach((a, i) => { const q = !p.state && !quiet && s.pick?.[i]; a.visible = !!q; if (!q) return; const [o] = q, k = Math.min(1.6, Math.max(1, q[2] / 11)); a.position.set(o.x, (o.k === 'gate' ? 3.3 : 3.75) + (g.W.calm ? 0 : 0.22 * Math.sin(T * 5 + i)), o.z); a.scale.setScalar(k); a.rotation.y = T * 1.6; });
    const b = s.bell; b.visible = g.inp === 'hand' && !p.state && !s.said; if (!b.visible) return; const dx = b.position.x - p.x, dz = b.position.z - p.z, d = Math.hypot(dx, dz) || 1, a = Math.atan2(-dx, -dz), up = Math.atan2(b.position.y - 1.55, d);
    if (Math.abs(wrap(a - p.yaw)) > 0.75 || d > 9 || d < 1.2) { if (T - s.lost > BELL.lost) { hang(g, b); s.lost = T; } } else s.lost = T; const on = Math.abs(wrap(a - (g.aimYaw ?? p.yaw))) < BELL.near && Math.abs(up - (g.aimPitch || 0)) < BELL.near && g.spotNow < 0 && !g.near; s.held = Math.max(0, (s.held || 0) + (on ? dt : -dt * 2)); paint(b, secs, s.held / BELL.hold); if (s.held > BELL.hold) go(g);
  },
  curtain(g) { shut(g); },
  close(g) { const s = g.run_; if (!s) return; for (const a of s.arrows || []) for (const m of a.children) { m.geometry.dispose(); m.material.dispose(); } if (s.bell) { s.bell.material.map.dispose(); s.bell.material.dispose(); } for (const n of [1, 2]) if (g.full && g.law !== n) LAWS[n].hooks.close?.(g); },
};
