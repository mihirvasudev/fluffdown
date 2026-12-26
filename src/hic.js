import * as THREE from 'three';
import { oops } from './oops.js';
/**
 * The hiccups. Once in a match, for 10 to 20 seconds, the picture of both bodies changes, and changes back.
 * Nothing is sent: both pages work out the same one at the same moment, from the start time, which is the same number on both, and from what the referee says (`when` and `tick` in src/hic/*.js).
 * And only the picture ever changes. Whatever is moved, turned or stretched here is put back as soon as the picture is drawn, so the game always finds every body where it left it, and what you have to do, and when, stays as it is.
 */
/** Every hiccup: its name, the games it is for, and since when there is one (ms, like Date.now). A new one gets a day a little ahead: two people may have pages of a different age open, and both draw from those that existed when their match began. */
export const GAGS = [
  { id: 'heads', tennis: 1, dance: 1, fight: 1 }, { id: 'accordion', tennis: 1 }, { id: 'moon', tennis: 1 }, { id: 'what', tennis: 1 },
  { id: 'ducklings', dance: 1 }, { id: 'trampoline', dance: 1 }, { id: 'dough', fight: 1 }, { id: 'jelly', fight: 1 }, ...(typeof __FAIR__ !== 'undefined' && __FAIR__ ? [{ id: 'fair', zombies: 1 }] : []), // the last one may be missing, see vite.config.js
];
const FILES = { heads: () => import('./hic/heads.js'), tennis: () => import('./hic/tennis.js'), dance: () => import('./hic/dance.js'), fight: () => import('./hic/fight.js'), zombies: async () => Object.values(import.meta.glob('./hic/fair.js'))[0]() };
/** A number from 0 to 1 that is the same for everybody who has the same start time. n: which one. */
export function luck(at, n = 0) { let h = (Math.round(at) % 4294967296) ^ Math.imul(n + 1, 0x9e3779b1); h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
/**
 * Which one, and after which chance (nth, 1 to 3) it comes. Two people: from the start time alone. Against a robot: out of a bag, nothing twice before everything was there, never the same twice running, and `heads` before all others.
 * seen: all that this page remembers, the last one at the end.
 */
export function plan(game, at, { bot = false, seen = [], rnd = Math.random } = {}) {
  const l = GAGS.filter((g) => g[game] && (bot || !(g.since > at))).map((g) => g.id); if (!l.length) return null; if (!bot) return { id: l[Math.floor(luck(at) * l.length)], nth: 1 + Math.floor(luck(at, 1) * 3) };
  const times = (x) => seen.filter((s) => s === x).length, least = Math.min(...l.map(times)), left = l.filter((x) => times(x) === least), new_ = left.filter((x) => x !== seen.at(-1)), pick = new_.length ? new_ : left; // new_: with only one in the bag it has to be that one
  return { id: l.includes('heads') && !times('heads') ? 'heads' : pick[Math.floor(rnd() * pick.length)], nth: seen.length ? 1 + Math.floor(rnd() * 3) : 2 };
}
const memory = () => { try { const l = JSON.parse(localStorage.fd_hic); return Array.isArray(l) ? l.filter((x) => typeof x === 'string') : []; } catch { return []; } }, remember = (id) => { try { localStorage.fd_hic = JSON.stringify([...memory(), id].slice(-60)); } catch {} };
const here = typeof location === 'undefined' ? null : location, asked = here && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(here.hostname) ? new URLSearchParams(here.search).get('hic') : null;
/** On this computer only: ?hic=moon always brings the one with that id, ?hic=moon,4 brings it 4 seconds after the game has begun, ?hic=no brings none at all. */
export const FORCE = asked ? { id: asked.split(',')[0], secs: +asked.split(',')[1] || 0 } : null;
/** Seconds, counted from the start of it: the sign before it, the change, the landing. HOP: metres. */
export const BREATH = 0.5, POP = 0.15, LAND = 0.45, HOP = 0.32;
export const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = (k) => k * k * (3 - 2 * k);
/** How high everybody is, so many seconds after it began. */
export const hopAt = (t) => (t > 0 && t < LAND ? 4 * HOP * (t / LAND) * (1 - t / LAND) : 0);

/** What somebody wears: the glasses, and the hat. */
export const part = (a) => { const l = a.head.children[0].children, k = l.findLastIndex((o) => o.isGroup && !o.position.x && o.position.y === 0.06); return [a.hat || l[k - 1], l[k]]; };
/** Tennis: who has hit the ball since we last asked, 0 me, 1 the other one, or -1. */
export function struck(h) { const s = h.g.shot; if (h.g.phase === 'serve') h.by = -1; if (!s?.hitDone || s.who === h.by) return -1; return (h.by = s.who); }

/** Things that are different for one picture. take() remembers how something is, back() puts everything back exactly so. */
export class Loan {
  constructor() { this.l = []; this.n = 0; this.f = []; this.m = 0; }
  take(o) {
    for (let i = 0; i < this.n; i++) if (this.l[i].o === o) return o; const s = (this.l[this.n] ||= { o: null, p: new THREE.Vector3(), e: new THREE.Euler(), q: new THREE.Quaternion(), s: new THREE.Vector3(), a: true, v: true }); this.n++;
    s.o = o; s.p.copy(o.position); s.e.copy(o.rotation); s.q.copy(o.quaternion); s.s.copy(o.scale); s.a = o.matrixAutoUpdate; s.v = o.visible; return o;
  }
  /** For this picture the thing has just this place in the world, whatever it hangs on. */
  put(o, world) { this.take(o); o.parent.updateWorldMatrix(true, false); o.matrixAutoUpdate = false; o.matrix.copy(o.parent.matrixWorld).invert().multiply(world); o.matrixWorldNeedsUpdate = true; }
  /** The same for a single value of anything. */
  fix(o, k, v) { const f = (this.f[this.m++] ||= {}); f.o = o; f.k = k; f.v = o[k]; o[k] = v; }
  back() { while (this.m) { const f = this.f[--this.m]; f.o[f.k] = f.v; f.o = null; } while (this.n) { const s = this.l[--this.n], o = s.o; s.o = null; o.position.copy(s.p); if (!o.quaternion.equals(s.q) || !o.rotation.equals(s.e)) o.rotation.copy(s.e); o.scale.copy(s.s); o.visible = s.v; if (o.matrixAutoUpdate !== s.a) { o.matrixAutoUpdate = s.a; o.updateMatrix(); } } }
}

/** s: what the gag itself wants to remember. Steps: 0 nothing yet, 1 the sign, 2 begun, 3 changed, 4 landed. 5 to 9: the same on the way back. */
export class Hic {
  constructor(g, game) { Object.assign(this, { g, game, [game]: true, W: g.W, app: g.app, loan: new Loan(), id: '', nth: 1, start: 0, at: 0, till: 0, step: 0, q: [], gag: null, s: {}, when: null, t: -9, u: -9 }); this.undo = () => this.loan.back(); this.after = () => { this.loan.back(); if (this.snap) this.photo(); }; }
  get calm() { return this.W.calm; }
  get av() { return this.g.av; }
  /** What carries the whole figure, with the feet at its zero. */
  fig(i) { return this.g.f ? this.g.f[i].rig : this.g.av[i].root; }
  /** Does a hiccup begin in the next second, or end just now? Then others wait with their own scenes. */
  get busy() { const n = performance.now(), near = (x) => !!x && n > x - 1100 && n < x + 1500; return near(this.at) || near(this.till); }
  /** Does the other one play a scene of his own just now? Then his body is his own, too, and nothing here pulls at it. */
  get acts() { return !!this.g.show?.busy; }
  /** Is this one in the picture at all? Some scenes hide somebody for a while. */
  seen(i) { for (let o = this.av[i].root; o; o = o.parent) if (!o.visible) return false; return true; }
  /** How much of the change is there, 0 to 1. */
  much(secs = 0.2) { const back = this.u > -BREATH; return this.calm ? (this.step > 7 ? 0 : 1) : back ? 1 - cl((this.u - POP) / secs) : cl((this.t - POP) / secs); }
  /** 0 to 1 when it is over. */
  get left() { return this.u > POP ? cl((this.u - POP) / 0.3) : 0; }
  /** A moment on the referee's clock, on ours. */
  page(at) { return performance.now() + at - this.g.link.now(); }
  hear(m) { const now = performance.now(); if (m.t === 'start') return this.begin(m); if (m.t !== 'ev' || !this.id) return; this.when ? this.tell(m, now) : this.q.push([m, now]); }
  /** now: when the message came, on our clock. */
  tell(m, now) { this.when(this, m, now); this.gag.hear?.(this, m, now); }
  begin(m) {
    const g = this.g; if (this.id || g.train || FORCE?.id === 'no') return; const p = plan(this.game, m.at, { bot: !!g.link.bot, seen: memory() }); if (!p) return; if (FORCE && GAGS.some((x) => x.id === FORCE.id && x[this.game])) p.id = FORCE.id; Object.assign(this, p, { start: m.at }); if (FORCE?.secs) { this.forced = true; this.at = this.page(m.at) + FORCE.secs * 1000; }
    Promise.all([FILES[this.game](), p.id === 'heads' ? FILES.heads() : null]).then(([f, h]) => { if (this.gone) return; const gag = (h || f)[p.id]; gag.ready?.(this); this.gag = gag; this.tick = f.tick; this.when = f.when; for (const [x, t] of this.q.splice(0)) this.tell(x, t); }).catch((e) => { this.id = ''; oops(e); }); // on a line that is too slow for this the match goes on without it
  }
  /** Once per picture, just before it is drawn, when the game has put everybody in their place. */
  draw(dt) {
    this.loan.back(); if (!this.gag) return; const now = performance.now(), W = this.W; this.tick?.(this, now); if (this.step < 3) this.gag.ahead?.(this, now); if (!this.at) { if (this.step) this.off(); return; }
    if (this.g.over && this.step < 5 && !(this.till && this.till <= now)) { this.till = now; this.mum = true; } /* the match is over, so this is too, and the big words belong to the winner */ const t = (this.t = (now - this.at) / 1000), u = (this.u = this.till ? (now - this.till) / 1000 : -9), again = this.step > 4 || u > -BREATH; if (t < -BREATH) return; if (again && this.step < 3) return this.off(); if (again && this.step < 5) this.step = 5;
    const x = again ? u : t, k = this.step % 5; if (k < 1 && x < 0) this.breathe(); else if (k < 2 && x >= 0) { this.step += 2 - k; this.hic(again); }
    if (this.step % 5 === 2 && x >= (this.calm ? 0 : POP)) { if (this.calm && !this.film) this.snap = true; else { this.step++; if (!this.gag.quiet && !this.calm) this.puff(); } } if (this.step % 5 === 3 && x >= LAND) { this.step++; this.land(again); }
    W.scene.onAfterRender = this.undo; queueMicrotask(this.after); /* the picture is drawn: everything back. The second one is for a picture that was not drawn at all */ if (!this.calm) this.sway(x); if (this.step > 2) this.gag.draw(this, t, u, dt);
  }
  /** The music goes quiet. Where everybody sleeps it stays low afterwards, too. */
  mute(on) { this.app.audio.hush(on || !!this.g.doze?.on); }
  breathe() { this.step++; this.mute(true); this.app.audio.toy('sniff', { vol: 0.8 }); }
  /** The movement of the bodies and of the crowd at the start. */
  sway(x) {
    if (x > LAND + 0.4) return; const near = this.g.cine ? 0.25 : 1 /* in a close-up a whole hop would throw him across the picture and back: that flickers */, b = x < 0 ? near * soft(cl(x / BREATH + 1)) : 0, y = near * hopAt(x), l = x > LAND ? near * Math.exp((LAND - x) * 11) * Math.cos((x - LAND) * 28) * 0.15 : 0, up = 1 + b * 0.05 + y * 0.35 - l, wide = 1 + b * 0.09 - y * 0.12 + l * 0.6;
    for (let i = 0; i < 2; i++) { const o = this.loan.take(this.fig(i)); o.position.y += y; o.scale.x *= wide; o.scale.y *= up; o.scale.z *= wide; } for (const c of (this.crowd ||= this.folk())) { this.loan.take(c); c.position.y += y * 0.9 - b * 0.06; }
  }
  /** The people who watch. */
  folk() { if (this.zombies) { const { k, hats } = this.g.F.horde; return [...k, ...hats].map((x) => x.im); } const l = []; this.W.scene.traverseVisible((o) => { if (o.isInstancedMesh && o.geometry.attributes.ph) l.push(o); }); return l; }
  hic(again) { if (this.g.doze?.on) this.g.stir(); /* everybody wakes up */ if (!again && this.g.link.bot && !FORCE) remember(this.id); this.app.audio.toy('hic'); this.knock(); if (!again || !this.mum) this.word(); /* mum: the referee has something to say at this very moment */ for (const e of document.querySelectorAll('#hud .who')) e.animate([{ opacity: 0 }, { opacity: 0, offset: 0.9 }, { opacity: 1 }], { duration: 1500 }); /* names over the heads are hidden for a moment */ this.up(); }
  /** Nobody stays on the floor, and a scene of a rival stops. */
  up() { const { fall, show } = this.g; for (const a of this.av) if (a.tum) a.tum.t = Math.max(a.tum.t, a.tum.secs - 0.2); if (Array.isArray(fall)) for (const f of fall) f.up?.(); show?.stop?.(0.25); }
  /** A cloud where the change happens. */
  puff() { this.app.audio.toy('pop!'); for (let i = 0; i < 2; i++) this.cloud(this.fig(i).position, 1.1, 8); }
  cloud(p, up = 0, n = 6, size = 0.55) { this.W.sparks.emit({ at: { x: p.x, y: p.y + up, z: p.z }, n, colors: ['#fff1d6', '#ffffff', '#ffd9ec'], size, speed: 2.2, up: 0.6, life: 0.45, shape: 0, gravity: -0.4, drag: 3, spread: 0.6 }); }
  land(again) { const { audio } = this.app; if (!this.calm) audio.toy('thump'); this.mute(false); if (again) return; for (const a of this.av) a.setFace('wow', 0.9); audio.say('whoa'); }
  /** Words that stand on the screen go away. */
  knock() {
    for (const e of document.querySelectorAll('#pops .splash,#pops .verdict,#hud .bigmsg.show,#hud .shot.on')) {
      const parts = (e.matches('.splash') ? [...e.children] : [e]).filter((p) => p.tagName !== 'I' || p.remove()), l = parts.map((p, i) => { const s = i % 2 ? 1 : -1; return this.calm ? p.animate([{ opacity: 0 }], { duration: 250, fill: 'forwards' }) : p.animate([{ translate: '0 0', rotate: '0deg' }, { translate: `${s * 6}px -26px`, rotate: `${s * -5}deg`, offset: 0.22, easing: 'cubic-bezier(.5,0,.9,.6)' }, { translate: `${s * (30 + i * 25)}px 105vh`, rotate: `${s * (25 + i * 14)}deg` }], { duration: 560 + i * 50, fill: 'forwards' }); });
      if (l.length) l.at(-1).onfinish = () => { if (e.closest('#pops')) return e.remove(); e.classList.remove('show', 'on'); l.forEach((a) => a.cancel()); };
    }
  }
  /** The word stands between the two for half a second. */
  word() {
    const a = this.fig(0).position, b = this.fig(1).position, p = (this.v ||= new THREE.Vector3()).addVectors(a, b).multiplyScalar(0.5); p.y += 1.2; const [x, y] = this.zombies ? [innerWidth / 2, 0] : this.W.project(p), d = (this.w = document.createElement('div')); d.textContent = 'Hic!'; d.className = 'hicword';
    d.style.cssText = `position:absolute;left:${Math.round(cl(x, innerWidth * 0.3, innerWidth * 0.7))}px;top:${Math.round(cl(y, innerHeight * 0.3, innerHeight * 0.62))}px;transform:translate(-50%,-50%) rotate(-8deg);font:400 min(30vw,26vh)/1 var(--disp);color:var(--sun);-webkit-text-stroke:.14em var(--ink);paint-order:stroke fill;stroke-linejoin:round;white-space:nowrap`; document.querySelector('#pops').append(d);
    d.animate(this.calm ? [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }] : [{ scale: 0.2, rotate: '-14deg' }, { scale: 1.3, rotate: '6deg', offset: 0.16 }, { scale: 0.92, offset: 0.3 }, { scale: 1.04, offset: 0.42 }, { scale: 1, rotate: '0deg', offset: 0.74 }, { scale: 0.1, rotate: '20deg' }], { duration: 520, fill: 'forwards' }).onfinish = () => d.remove();
  }
  /** With reduced motion: the last picture lies on top and fades, and the new one is already behind it. */
  photo() {
    this.snap = false; const c = this.W.r.domElement, f = (this.film = document.createElement('canvas')), k = Math.min(1, 1100 / Math.max(c.width, c.height)); f.width = Math.round(c.width * k); f.height = Math.round(c.height * k); f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none'; f.getContext('2d').drawImage(c, 0, 0, f.width, f.height); c.after(f);
    f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).onfinish = () => { f.remove(); this.film = null; };
  }
  /** It was coming, and now it does not come after all. */
  off() { if (this.step) this.mute(false); this.step = this.at = 0; if (this.till) this.id = ''; }
  end() { this.gone = true; this.id = ''; this.loan.back(); delete this.W.scene.onAfterRender; if (this.step % 5 && this.step % 5 < 4) this.app.audio.hush(false); this.film?.remove(); this.w?.remove(); const g = this.gag; this.gag = null; g?.end?.(this); }
}

const broke = (h, e) => { oops(e); try { h.end(); } catch {} }; // a gag that breaks is over, and the match goes on
/** The three places where a game calls: with every message, just before a picture is drawn, and when the match is taken away. */
export function hear(g, game, m) { if (!g.hic && m.t === 'start' && g.W?.scene) g.hic = new Hic(g, game); /* without a stage there is nothing to see */ const h = g.hic; if (h && !h.gone) try { h.hear(m); } catch (e) { broke(h, e); } }
export function draw(g, dt) { const h = g.hic; if (h?.id) try { h.draw(dt); } catch (e) { broke(h, e); } }
export function end(g) { const h = g.hic; if (h && !h.gone) try { h.end(); } catch (e) { oops(e); } }
