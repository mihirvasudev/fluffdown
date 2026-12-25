import * as THREE from 'three';
/** THREE siblings sleep in one pile under the town: peep, snug, boop (shared/ring.js: SIBS, sibAt). Only the one whose turn it is gets loaded and built.
 *  const G = giant(s, W, { fountain });  W.townG.add(G.g);
 *    G.nudge(n)  somebody planted, n of 7        G.wake(ago)  the show, `ago` seconds late (false: too late, it sleeps on)     G.update(t, calm, me)  once a picture
 *    G.poke(ray, x, z)  a thumb (ray and where it meets the ground), or a key (null and where you stand). True: it was meant for the sibling
 *    G.push(x, z, o)  where somebody at x, z stands meanwhile: fills o.x, o.y, o.z      G.spout(o)  where the fountain's drops come from while it is a hat
 *    G.awake  G.clock  G.puff  G.low (0 to 1: the grown things duck)  G.beats (crowd.js reads them)  G.shadow(on)  G.dispose()
 *    G.onSneeze()  G.onSniff(bed)  G.onBeat(name, at): stir giggle boop pop big you yawn wink doze again aah sneeze home, for the sounds.   G.missing = 0  leaves out the glance to the side.
 *  ahead(s, W, { fountain }) builds the next one while the page is idle; the next giant(s) then takes it. */
const LOAD = [() => import('./peep.js'), () => import('./snug.js'), () => import('./boop.js')], EVENTS = ['onSneeze', 'onSniff', 'onBeat'];
let spare = null;
const idle = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 4000 }) : setTimeout(r, 300)));
async function build(s, W, o) { const { default: Sib } = await LOAD[s](); return new Sib(W, o); }
/** Shaders too, so that nothing stops when the lid goes up. */
async function warm(W, sib) { try { await W.r.compileAsync(sib.g, W.cam, W.scene); } catch { /* then it compiles when it is seen */ } }
export function ahead(s, W, o = {}) { if (spare && spare.s === s && spare.W === W) return spare.p; drop(); const me = (spare = { s, W, p: null }); me.p = idle().then(() => build(s, W, o)).then(async (sib) => { if (spare !== me && !me.used) { sib.dispose(); return null; } await warm(W, sib); return sib; }); me.p.catch(() => { if (spare === me) spare = null; }); return me.p; }
/** Forget the one that was built ahead (the town is closed). */
export function drop() { const l = spare; spare = null; if (l) l.p?.then((sib) => sib && !l.used && sib.dispose(), () => {}); }
/** Only the files of all three (they are small), so that a line that breaks later takes nobody away. */
export const fetchAll = () => Promise.allSettled(LOAD.map((f) => f()));
export function giant(s, W, o = {}) { return new Giant(s, W, o); }
class Giant {
  constructor(s, W, o) {
    Object.assign(this, { s, W, g: new THREE.Group(), sib: null, stir_: 0, due: null, t: 0, missing: 1, onSneeze: null, onSniff: null, onBeat: null, dead: false }); let p; if (spare?.s === s && spare.W === W) { spare.used = true; p = spare.p; spare = null; } else p = build(s, W, o).then(async (sib) => { await warm(W, sib); return sib; });
    this.ready = p.then((sib) => { if (!sib) return; if (this.dead) return sib.dispose(); this.sib = sib; this.g.add(sib.g); for (const k of EVENTS) sib[k] = (...a) => this[k]?.(...a); sib.now = this.t; sib.missing = this.missing; if (this.stir_) sib.stir = this.stir_; if (this.due !== null) { sib.wake(this.t - this.due); this.due = null; } });
  }
  nudge(n) { this.stir_ = n / 7; this.sib?.nudge(n); }
  /** Not loaded yet? Then it joins in the middle as soon as it is. */
  wake(ago = 0) { if (this.sib) { this.sib.missing = this.missing; return this.sib.wake(ago); } this.due = this.t - ago; return true; }
  update(t, calm, me) { this.t = t; this.sib?.update(t, calm, me); }
  poke(ray, x, z) { return !!this.sib?.poke(ray, x, z); }
  push(x, z, o) { if (this.sib?.awake) return this.sib.push(x, z, o); o.x = x; o.y = 0; o.z = z; return false; }
  spout(o) { return !!this.sib?.spout(o); }
  shadow(on) { this.sib?.shadow(on); }
  get now() { return this.t; } get clock() { return this.sib ? this.sib.clock : -1; } get awake() { return !!this.sib?.awake || this.due !== null; } get puff() { return this.sib?.puff || 0; } get low() { return this.sib?.low || 0; } get beats() { return this.sib?.beats || null; }
  dispose() { this.dead = true; this.sib?.dispose(); this.sib = null; this.g.removeFromParent(); }
}
