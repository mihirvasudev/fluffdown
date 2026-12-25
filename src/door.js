import './door.css';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mesh, grp, ball, shape } from './avatar.js';
import { ink, outline } from './ink.js';
import { Lump } from './townworld.js';
import { doorPic } from './doorpic.js';
import { nameOf } from './thingwords.js';
import { buzz } from './phone.js';
import { DOOR, atDoor } from '../shared/town.js';
import { XMAS } from './xmas.js';
import { SNOW, cap, frost } from './winter.js';
import { wayTo } from './way.js';
/** The purple door in the town square. Behind it is nothing but paving; inside it is evening. Over it floats your island, very small, with a light for every thing you have found. Its moon window sleeps, and wakes when something is waiting behind it. Beside it stands the letterbox, which nobody has written to yet.
 *  Loaded and called by src/town.js, all year. The way through it: src/crossing.js. */
const { sin, cos, PI, abs, max, min, exp } = Math, DARK = '#241c2b', PAPER = '#fff1d6', PLUM = '#7b4bd1', GOLD = '#ffc91f', RED = '#f4402c', WOOD = '#c98b5a', W0 = 0.74, H0 = 2.5, UP = XMAS ? 4.02 : 3.72, cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
/** The same soft shapes as everywhere, cut for something this small on the screen: with those for a whole figure the door weighed as much as three of its visitors. */
const box = (x, y, z, r = 0.03, n = 1) => new RoundedBoxGeometry(x, y, z, n, r), tor = (r, t, a = 24, arc) => new THREE.TorusGeometry(r, t, 6, a, arc), lathe = (l, n, rows = 9) => new THREE.LatheGeometry(new THREE.SplineCurve(l.map((p) => new THREE.Vector2(...p))).getPoints(rows), n);
const LIGHTS = ['#ffe27a', '#ff8fc4', '#7fdcf2', '#fffaf0'], secs = () => performance.now() / 1000;
const arch = (w, h, d, bev = 0.02) => { const p = [[-w, 0], [-w, h - w]]; for (let i = 1; i <= 12; i++) p.push([-cos(i / 12 * PI) * w, h - w + sin(i / 12 * PI) * w]); p.push([w, 0]); return shape(p, d, bev); };
const calmly = (o) => { o.traverse((m) => { m.castShadow = false; }); return o; }, plain = (k) => { const m = k.done(); m.userData.noInk = true; return calmly(m); };
/** A tuft of the giant's fluff, pushing up between the stones. That is how the door got here. */
const tuft = (k, x, z, s, n = 4) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 1.7; k.add(lathe([[0.01, 0], [0.13, 0.02], [0.15, 0.14], [0.08, 0.32], [0.005, 0.46]], 7, 7).scale(s, s * (1 - abs(a) * 0.25), s).rotateZ(-a * 0.62), i % 2 ? '#ffe3d6' : '#fff6e6', x + a * 0.16 * s, 0, z + (i % 2) * 0.07); } };
/** At Christmas the door is cold: it has pulled its nightcap down to the window. The cap is far too long, so the tip hangs over. One ring after the other: x, y, which way it leans, half as wide, half as deep. */
const CAP = [[0, 2.12, -0.06, 1.03, 0.37], [0.01, 2.36, 0.05, 1.04, 0.39], [0.06, 2.62, 0.2, 0.9, 0.37], [0.17, 2.85, 0.5, 0.66, 0.33], [0.39, 3, 1, 0.45, 0.28], [0.7, 3.02, 1.6, 0.33, 0.24], [0.98, 2.88, 2.15, 0.25, 0.2], [1.16, 2.62, 2.65, 0.18, 0.15], [1.24, 2.34, 2.95, 0.1, 0.1]], TIP = [1.25, 2.34];
function nightcap(k) {
  const N = 22, ring = ([x, y, t, w, d]) => Array.from({ length: N }, (_, i) => { const q = i / N * 2 * PI, u = sin(q) * w; return [x + cos(t) * u, y - sin(t) * u, cos(q) * d]; }), rows = []; CAP.forEach((r, j) => { if (j) rows.push(ring(CAP[j - 1].map((n, i) => (n + r[i]) / 2))); rows.push(ring(r)); });
  const g = new THREE.BufferGeometry(), ix = []; for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N; ix.push(a, b, a + N, b, b + N, a + N); } g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3)); g.setIndex(ix); g.computeVertexNormals(); // round as one, then cut into stripes
  for (let j = 0; j + 1 < rows.length; j++) { const s = new THREE.BufferGeometry(); for (const n of ['position', 'normal']) s.setAttribute(n, g.attributes[n]); s.setIndex(ix.slice(j * N * 6, (j + 1) * N * 6)); k.add(s, j % 2 ? '#fffaf0' : RED); }
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring(CAP[0]).map((p) => new THREE.Vector3(...p)), true), 28, 0.17, 6, true), '#fffaf0');
}
export class Door {
  constructor(town) {
    this.T = town; this.W = town.W; this.A = town.app.audio; Object.assign(this, { state: { things: 0, ripe: 0, gift: null }, turn: 0, v: 0, goal: null, going: -9, box: -9, lit: null, news: [], t: 0, bump: 0 });
    const g = this.g = new THREE.Group(), [x, z] = DOOR.at, f = new Lump(); g.position.set(x, 0, z); this.W.scene.add(g);
    f.add(arch(W0 + 0.24, H0 + 0.24, 0.3), PAPER).add(box(2.3, 0.12, 0.8, 0.05, 2), WOOD, 0, 0.06, 0.3); for (const s of [-1, 1]) f.add(ball(0.19, 10, 7), GOLD, s * (W0 + 0.12), H0 - 0.62, 0.06); tuft(f, -1.02, 0.12, 1.25, 5); tuft(f, 1.06, 0.2, 0.95); if (XMAS) nightcap(f); const frame = outline(f.done(), 0.03); g.add(frame); if (XMAS) frost(frame, true);
    // inside it is evening
    g.add(calmly(mesh(arch(W0, H0, 0.05, 0), ink('#fff', { key: 'dusk', noRim: true, paint: `float y=vRest.y/${H0.toFixed(1)};base=mix(vec3(.98,.55,.5),vec3(.36,.22,.68),smoothstep(.0,.42,y));base=mix(base,vec3(.13,.08,.36),smoothstep(.4,.95,y));vec2 q=vRest.xy*4.2;vec2 id=floor(q);float h=hh(id+3.);if(h>.62&&y>.3&&length(fract(q)-vec2(.3+h*.4,.5))<.1*(1.+.4*sin(uTime*2.+h*40.)))base=vec3(1.,.93,.7);flatten_=1.;` }), 0, 0.1, 0.15)));
    const e = new Lump(); for (const s of [-1, 1]) e.add(ball(0.13, 12, 9).scale(1, 1.15, 0.4), '#fffaf0', s * 0.16, 0, 0).add(ball(0.065, 9, 7).scale(1, 1.2, 0.5), DARK, s * 0.16 + 0.025, -0.01, 0.045); this.eyes = plain(e); this.eyes.visible = false; g.add(this.eyes);
    // the leaf of the door hangs on the left
    const p = new Lump(), n = new Lump(); p.add(arch(W0, H0, 0.1), PLUM, W0).add(arch(0.5, 1.98, 0.05), '#9468ea', W0, 0.16, 0.06).add(tor(0.31, 0.06), PAPER, W0, 1.62, 0.1).add(ball(0.095, 9, 7), GOLD, W0 * 1.72, 0.98, 0.15); for (const y of [0.45, 0.8]) p.add(box(0.62, 0.05, 0.03, 0.01), PLUM, W0, y, 0.1);
    n.add(cyl(0.29, 0.29, 0.03, 22).rotateX(PI / 2), '#c5b2f2', W0, 1.62, 0.1); for (const s of [-1, 1]) n.add(tor(0.06, 0.017, 7, PI).rotateZ(PI), '#3a2470', W0 + s * 0.11, 1.64, 0.125); n.add(tor(0.035, 0.014, 7, PI).rotateZ(PI), '#3a2470', W0, 1.55, 0.125); this.nap = plain(n);
    const a = new Lump(); a.add(cyl(0.29, 0.29, 0.03, 22).rotateX(PI / 2), '#ffe27a', W0, 1.62, 0.1); for (const s of [-1, 1]) a.add(ball(0.052, 10, 8).scale(1, 1.35, 0.4), DARK, W0 + s * 0.11, 1.65, 0.12).add(ball(0.018, 6, 5), '#ffffff', W0 + s * 0.11 + 0.016, 1.675, 0.142).add(ball(0.035, 7, 5).scale(1.3, 0.7, 0.3), '#ff9d6a', W0 + s * 0.2, 1.555, 0.12); a.add(ball(0.05, 9, 7).scale(1, 1, 0.3), '#a11d3f', W0, 1.535, 0.12); this.up = plain(a); this.up.visible = false;
    this.leaf = grp(calmly(outline(p.done(), 0.024)), this.nap, this.up); this.leaf.position.set(-W0, 0.1, 0.22); g.add(this.leaf);
    /** Warm light on the stones when somebody is waiting. */
    this.glow = calmly(mesh(new THREE.CircleGeometry(1.25, 26).rotateX(-PI / 2).scale(1, 1, 0.62), ink('#fff', { key: 'doorglow', noRim: true, paint: 'float r=length(vRest.xz/vec2(1.25,.775));if(length(fract(mat2(.8,-.6,.6,.8)*vRest.xz*6.)-.5)>(1.05-r)*.8)discard;base=vec3(1.,.83,.36);flatten_=1.;' }), 0, 0.03, 1.15)); this.glow.visible = false; g.add(this.glow);
    // your island, very small
    const m = new Lump(), I = this.mini = new THREE.Group(); m.add(cyl(0.66, 0.6, 0.12, 20), '#4fb189').add(lathe([[0.01, -0.62], [0.12, -0.5], [0.34, -0.3], [0.56, -0.1], [0.6, 0]], 14, 6), '#fff0e2', 0, -0.05); for (let i = 0; i < 7; i++) { const q = i / 7 * 2 * PI; m.add(ball(0.19, 8, 5).scale(1, 1.25, 1), i % 2 ? '#e2cdf6' : '#fff0e2', sin(q) * 0.44, -0.17, cos(q) * 0.44); }
    { const w = lathe([[0.34, 0], [0.4, 0.2], [0.37, 0.42]], 18, 5), q = w.attributes.position; for (let i = 0; i < q.count; i++) if (q.getZ(i) > 0) q.setY(i, q.getY(i) * max(0.04, 1 - q.getZ(i) * 4.5)); w.computeVertexNormals(); m.add(w, '#ff7d74', 0, 0.05, -0.12); const wi = lathe([[0.355, 0.41], [0.385, 0.2], [0.325, 0]], 18, 5), r = wi.attributes.position; for (let i = 0; i < r.count; i++) if (r.getZ(i) > 0) r.setY(i, r.getY(i) * max(0.04, 1 - r.getZ(i) * 4.5)); wi.computeVertexNormals(); m.add(wi, '#ffd9a0', 0, 0.055, -0.12); }
    m.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.3, -0.5], [-0.12, 0.6, -0.4], [0.02, 0.76, -0.2], [0.14, 0.62, -0.1]].map((v) => new THREE.Vector3(...v))), 10, 0.035, 6), '#3f9e6a'); ['#ff5d8f', '#a6d93a', '#8a5fe0', '#ff8a1f'].forEach((c, i) => m.add(cyl(0.075, 0.055, 0.11, 9), c, (i - 1.5) * 0.24, 0.11, 0.44 - abs(i - 1.5) * 0.06)); if (XMAS) for (let i = 0; i < 16; i++) { const q = i / 16 * 2 * PI; m.add(ball(0.12, 6, 4).scale(1.2, i % 2 ? 0.5 : 0.95, 0.6).rotateY(q), SNOW, sin(q) * 0.61, i % 2 ? 0 : -0.05, cos(q) * 0.61); } I.add(calmly(outline(m.done(), 0.02))); I.position.set(0, UP, 0.05); g.add(I); if (XMAS) { const b = new Lump(); b.add(ball(0.23, 10, 7), GOLD, 0, -0.2); for (let i = 0; i < 16; i++) { const a = i * 2.4, y = 1 - (i + 0.5) / 8, r = Math.sqrt(1 - y * y); b.add(ball(0.1, 6, 4), i % 2 ? GOLD : '#ffdc6e', sin(a) * r * 0.2, -0.2 + y * 0.2, cos(a) * r * 0.2); } this.bob = calmly(outline(b.done(), 0.024)); this.bob.position.set(...TIP, 0); g.add(this.bob); }
    // the letterbox
    const [bx, bz] = DOOR.box, L = this.post = new THREE.Group(), b = new Lump(), y = new Lump(); L.position.set(bx - x, 0, bz - z); b.add(cyl(0.07, 0.09, 0.85, 9), '#8a5a34', 0, 0.42).add(ball(0.17, 10, 7).scale(1.2, 0.6, 1.4), PLUM, 0, 0.08, 0.06).add(box(0.78, 0.5, 0.5, 0.12, 2), RED, 0, 1.08).add(cyl(0.25, 0.25, 0.78, 16).rotateZ(PI / 2), RED, 0, 1.3).add(box(0.05, 0.42, 0.06, 0.015), GOLD, 0.44, 1.4).add(box(0.06, 0.17, 0.24, 0.015), GOLD, 0.44, 1.54, 0.1);
    for (const s of [-1, 1]) y.add(ball(0.055, 9, 7).scale(1, 1.3, 0.4), DARK, s * 0.17, 1.4, 0.235).add(ball(0.019, 5, 4), '#ffffff', s * 0.17 + 0.016, 1.425, 0.257); const mo = new Lump(); mo.add(box(0.46, 0.08, 0.03, 0.012), DARK); this.mouth = plain(mo); this.mouth.position.set(0, 1.12, 0.262); if (XMAS) b.add(cap(0.8, 0.36, 5, 0.13, 0.05), SNOW, 0, 1.5); L.add(outline(b.done(), 0.024), plain(y), this.mouth); if (XMAS) frost(L.children[0], true); g.add(L); L.traverse((o) => { if (o !== L.children[0]) o.castShadow = false; });
    g.traverse((o) => { if (o.userData.hull) o.castShadow = false; }); this.W.r.shadowMap.needsUpdate = true; if (town.app.out) { town.app.out = false; this.fresh = true; this.turn = -1.9; this.shutAt = 0.75; } this.look();
  }
  /** gate, came, fluff and bag come from server/isles.js. What is waiting is told by the door itself; words come only once, and never over somebody's first plant or over a waking sleeper. */
  msg(m) {
    if (m.t === 'gate') { const was = this.state.guest; this.state = this.T.app.gate = m; this.look(); this.T.count(); const f = m.guest; if (JSON.stringify(was?.name) !== JSON.stringify(f?.name)) { this.T.doing = undefined; if (!f) this.news = this.news.filter((n) => !n.who); } if (f?.hi) this.news.unshift({ after: secs() + 0.3, who: true }); }
    if (m.t === 'came') this.news.push({ after: secs() + 9, say: `Your ${nameOf(m.g)} went home! <span class="dsay">${doorPic}</span>`, hop: true });
    if (m.t === 'fluff') this.news.push({ after: secs() + 1, say: 'You caught some fluff! It can copy any seed.' }); return true;
  }
  /** Is a sleeper on the stage, or has my very first plant only just begun? */
  get hush() { const P = this.T.plot, B = P?.sib; return !!(P?.debut || P?.full || (P?.state === 'eye' && B && B.clock < (B.beats?.sneeze ?? 0) + 2.5)); }
  get waits() { return !!(this.state.gift || this.state.ripe); }
  /** At Christmas, for whoever has never had anything in there: it stands open, and its light falls on the snow. */
  get lures() { return XMAS && this.state.kept === false; }
  /** Somebody of yours is behind it, right now: their face is at the window. */
  get calls() { return this.waits || !!this.state.guest; }
  look() {
    const on = this.calls; this.face(); this.nap.visible = !on; this.up.visible = on; this.glow.visible = on || this.lures; const n = min(12, this.state.things || 0); if (n === this.lit) return; this.lit = n; this.dots?.removeFromParent(); this.dots?.geometry.dispose(); this.dots?.material.dispose(); this.dots = null; if (!n) return;
    const k = new Lump(); for (let i = 0; i < n; i++) { const a = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.42; k.add(ball(0.05, 7, 5), LIGHTS[i % 4], sin(a) * 0.68, 0.08, cos(a) * 0.68); } this.dots = plain(k); this.mini.add(this.dots);
  }
  face() {
    const l = this.state.guest?.look, k = l ? JSON.stringify(l) : ''; if (k === this.faceOf) return; this.faceOf = k; this.pane?.removeFromParent(); this.pane?.material.map?.dispose(); this.pane?.material.dispose(); this.pane?.geometry.dispose(); this.pane = null; if (!l) return; const src = this.T.ui.face?.(l); if (!src) return;
    const m = this.pane = new THREE.Mesh(new THREE.CircleGeometry(0.285, 26), new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load(src, (x) => { x.colorSpace = THREE.SRGBColorSpace; x.needsUpdate = true; }), transparent: true })); m.position.set(W0, 1.62, 0.21); this.leaf.add(m);
  }
  /** Where it stands on the screen: [middle, foot, width], for the way through. Null if it cannot be seen. */
  rect() { const [x, z] = DOOR.at, P = (a, b) => this.W.project(new THREE.Vector3(a, b, z + 0.2)), [l, y] = P(x - W0, 0.1), [r] = P(x + W0, 0.1), [, top] = P(x, H0); return r < 0 || l > innerWidth || y < 0 || top > innerHeight ? null : [(l + r) / 2, y, r - l]; }
  get here() { const me = this.T.me; return !!me && atDoor(me.x, me.z); }
  /** There is no ring round the fountain: at Christmas, by this page's calendar or by that of the server. */
  get bare() { const P = this.T.plot; return XMAS || !!(P && !P.ring); }
  /** The one button above the games: while you stand there, but not when you are on your way in anyway or have only just come out; and after the show at the fountain, when the beds are asleep and something of yours is at home, or a seed in your hand could go there. Without a ring: as soon as something waits at home, or two of your seeds could go into a pot; never for whoever has not been there and has nothing but the first seed. Whenever a friend is in there now it is the first thing to do; a bed in the square can still be touched. own: what the ring would say. */
  say(own) {
    if (!this.T.me || this.hush) return null; const { waits } = this, here = this.here && !this.goal && !(secs() - this.going < 1.2), f = this.state.guest; if (f) return ['door', () => `<button class="btn go doorb" aria-label="My island"><img class="dface" src="${this.T.ui.face(f.look)}" alt=""><span>My island</span></button>`]; if (!here) this.fresh = false; if (!(here ? waits || !this.fresh : this.bare ? waits || this.state.ready : own && /^rest/.test(own[0]) && (waits || !/play/.test(own[0])))) return null; return ['door', () => `<button class="btn go doorb" aria-label="My island">${doorPic}<span>My island</span></button>`];
  }
  press() { if (!this.here) { this.A.fx('pop'); return this.walk(); } if (secs() - this.going < 1.2) return; this.going = secs(); this.goal = null; this.A.toy('creak', { vol: 0.5 }); buzz(10); this.T.ui.use('door'); }
  /** A finger on the door: you walk there and go in. A finger on the letterbox: it has nothing for you, and is a little embarrassed. */
  tap(x, y) {
    const P = (a, h, b) => this.W.project(new THREE.Vector3(a, h, b)), inside = (at, w, h, pad) => { const [l, y0] = P(at[0] - w, 0, at[1]), [r, y1] = P(at[0] + w, h, at[1]); return x > l - pad && x < r + pad && y < y0 + pad && y > y1 - pad; };
    if (inside(DOOR.box, 0.4, 1.6, 6)) { this.box = this.t; this.A.toy('blub', { semi: -2 }); this.A.toy('puff', { vol: 0.4 }); buzz(8); this.W.sparks.emit({ at: { x: DOOR.box[0], y: 1.15, z: DOOR.box[1] + 0.4 }, n: 5, colors: ['#fff8ec', '#ffe3d6'], size: 0.26, speed: 1, up: 0.8, life: 0.9, shape: 1, gravity: -0.4, drag: 1.5 }); return true; }
    if (!inside(DOOR.at, W0 + 0.2, UP + 0.58, 4)) return false; const me = this.T.me; if (!me) return false; this.bump = 1; if (atDoor(me.x, me.z)) { this.press(); return true; } this.walk(); this.A.fx('pop'); return true;
  }
  update(dt) {
    const T = this.T, me = T.me, calm = this.W.calm, t = this.t += dt, now = secs(); if (this.goal && me) { if (me.tx !== this.goal[0] || me.tz !== this.goal[1]) this.goal = null; else if (Math.hypot(me.x - this.goal[0], me.z - this.goal[1]) < 0.3) { if (this.legs.length) this.step(); else this.press(); } }
    const n = this.news[0]; if (n && now > n.after && !this.hush && !document.querySelector('.modal,.toast')) { this.news.shift(); this.bump = 1; this.A.toy('bell', { vol: 0.6, semi: 7 }); if (n.say) T.ui.toast(n.say, 4500, 'low'); /* a friend at your island: the button with their face and the line at the top say so already */ }
    // closed; a crack when you come near or somebody peeps out; wide open for whoever goes in, has just come out, or has never had anything in there: they see the evening inside
    const near = me && Math.hypot(me.x - DOOR.at[0], me.z - DOOR.at[1]) < 3.1, peep = this.calls && !calm && t % 7 > 4.6, open = now - this.going < 2.5 || this.shutAt > 0 || this.state.kept === false; if (this.shutAt > 0) { this.shutAt -= dt; if (this.shutAt <= 0) this.slam = true; }
    const to = open ? -1.9 + (this.lures && !calm ? sin(t * 1.7) * 0.13 : 0) : near ? -0.55 : peep ? -0.42 : 0; if (calm) this.turn = to; else { this.v += ((to - this.turn) * 90 - this.v * 11) * min(dt, 0.03); this.turn = min(0.03, this.turn + this.v * min(dt, 0.03)); } if (this.slam && this.turn > -0.6) { this.slam = false; this.A.toy('thump', { vol: 0.6 }); }
    this.leaf.rotation.y = this.turn; this.bump *= exp(-dt * 3); const b = calm ? 0 : this.bump * sin(t * 24) * 0.07; this.leaf.scale.set(1 + b, 1 - b, 1); this.eyes.visible = this.calls && this.turn < -0.12 && this.turn > -1.2; if (this.eyes.visible) this.eyes.position.set(0.3 + (calm ? 0 : sin(t * 2.1) * 0.05), 1.02 + (calm ? 0 : abs(sin(t * 3.4)) * 0.06), 0.24);
    if (this.bob) this.bob.rotation.z = calm ? 0 : sin(t * 1.9) * 0.09 + this.bump * sin(t * 15) * 0.7; this.mini.position.y = UP + (calm ? 0 : sin(t * 1.3) * 0.07); this.mini.rotation.y = calm ? 0.2 : sin(t * 0.5) * 0.45; const q = t - this.box, u = q < 1 && !calm ? 1 - q : 0; this.post.scale.set(1 + sin(q * 22) * 0.12 * u, 1 - sin(q * 22) * 0.12 * u, 1); this.point(me); this.mouth.scale.set(1, q < 0.8 ? 1 + 2.4 * sin(min(1, q / 0.8) * PI) : 1, 1); this.post.rotation.z = calm ? 0 : sin(t * 0.9) * 0.015;
    if ((this.calls || this.lures) && !calm && Math.random() < dt * 1.6) this.W.sparks.emit({ at: { x: DOOR.at[0] + (Math.random() - 0.5) * 1.4, y: 0.4 + Math.random(), z: DOOR.at[1] + 0.5 }, n: 1, colors: ['#ffe27a', '#fff8ec'], size: 0.24, speed: 0.3, up: 0.9, life: 1.4, shape: 5, gravity: -0.3, drag: 0.8 });
  }
  /** When the door is out of the picture, a small one waits at the edge, on the side where it is. Tap it and you walk home. */
  point(me) {
    const L = this.W.calm ? 0 : sin(this.t * 2.6) * 3, [x, y] = this.W.project(new THREE.Vector3(DOOR.at[0], 1.3, DOOR.at[1])), w = innerWidth, h = innerHeight, gone = me && this.t > 0.5 && !this.goal && !this.hush && (x < 24 || x > w - 24 || y < (h < 560 ? 0 : w > 900 ? 34 : 60) || y > h * 0.7); if (!gone) { if (this.arrow) this.arrow.hidden = true; return; }
    if (!this.arrow?.isConnected) { const b = this.arrow = document.createElement('button'); b.className = 'doorat'; b.setAttribute('aria-label', 'Walk to my island'); b.innerHTML = `<i></i>${doorPic}`; b.onclick = () => { this.A.fx('pop'); this.walk(); }; document.querySelector('#game-ui').append(b); }
    const X = max(46, min(w - 46, x)), Y = max(h < 560 || w > 900 ? 104 : 152, min(h * 0.5, y)), a = Math.atan2(y - Y, x - X), b = this.arrow; b.hidden = false; b.classList.toggle('wakes', this.calls); b.style.transform = `translate(${(X + cos(a) * L).toFixed(1)}px,${(Y + sin(a) * L).toFixed(1)}px)`; b.firstChild.style.transform = `rotate(${a.toFixed(2)}rad)`;
  }
  /** Round the fountain, if it is in between. */
  walk() { const me = this.T.me; if (!me) return; this.legs = wayTo([me.x, me.z], DOOR.stand); this.step(); }
  step() { const me = this.T.me; this.T.go(...this.legs.shift()); this.goal = [me.tx, me.tz]; }
  dispose() { this.arrow?.remove(); this.pane?.material.map?.dispose(); this.g.removeFromParent(); this.g.traverse((m) => { if (!m.isMesh || m.userData.hull) return; m.geometry.dispose(); m.material.dispose(); }); }
}
