import * as THREE from 'three';
import { People, F } from './people.js';
import { beachBall, buildTown } from './townworld.js';
import { PRINT, PUFF, dress } from './winter.js';
import { XMAS } from './xmas.js';
import { PLACES, SAY, ACTS, SNOWBALL, aimAt, hit, placeAt, roll, stand, step } from '../shared/town.js';
import { nameText } from '../shared/catalog.js';
import { GAMES, isGame } from '../shared/games.js';
import { act, picks } from './picks.js';
/** The town square on screen. Everyone is a paper cut-out walking the same rules the server walks. */
const DO = XMAS ? ACTS : ACTS.filter((_, i) => i !== SNOWBALL), FLAKE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 24C5 18 13 15 15 21l1 4h17c6 0 8 3 7 8-1 4-4 7-8 8H19c-6-1-9-9-11-17z" fill="#f4402c" stroke="#241c2b" stroke-width="3.5" stroke-linejoin="round"/><path d="M17 40.500h17v5H17z" fill="#fff1d6" stroke="#241c2b" stroke-width="3" stroke-linejoin="round"/><path d="M39.500 17c1 8-5 13.500-12.500 13.500S14 25 14.500 17 20 4 27 3.500 39 9 39.500 17z" fill="#fff" stroke="#241c2b" stroke-width="3.5"/><path d="M36 13c1.500 9-4 14-15 12.500 3 3 7 3.500 11 2 4-2 6-8 4-14.500z" fill="#a9b8ff"/><path d="M19 13.500c1-3 3-4.500 5.500-5" stroke="#cfd8ff" stroke-width="3" stroke-linecap="round" fill="none"/></svg>';
const LOLLY = ['', '#f4402c', '#ffc91f', '#0fa398'], $ = (s, r = document) => r.querySelector(s), esc = nameText;
export class Town {
  constructor(app, ui) {
    Object.assign(this, { app, ui, W: app.world, ps: new Map(), t: 0, sel: null, keys: new Set(), sent: 0, place: undefined }); const W = this.W; W.setPalette(XMAS ? 'snowtown' : 'town'); if (!W.townG) { buildTown(W); if (XMAS) dress(W); } this.winter = W.townG.userData.winter; W.setMode('town'); W.hype = 0.2; W.lines = 0;
    this.g = new THREE.Group(); W.scene.add(this.g); this.people = new People(W); this.ball = { x: 3.4, z: 4.2, vx: 0, vz: 0, m: beachBall(), h: 0, vh: 0 }; this.g.add(this.ball.m);
    this.blob = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20).rotateX(-1.5708), new THREE.MeshBasicMaterial({ color: '#4a2354', transparent: true, opacity: 0.42, depthWrite: false })); this.ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 30).rotateX(-1.5708), new THREE.MeshBasicMaterial({ color: '#ffc91f' })); this.ring.visible = false; this.g.add(this.ring);
    this.mark = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.36, 24).rotateX(-1.5708), new THREE.MeshBasicMaterial({ color: '#fffaf0' })); this.mark.position.y = 0.06; this.mark.visible = false; this.g.add(this.mark); this.shade = this.blob.clone(); this.g.add(this.shade); this.cast = new THREE.Raycaster(); this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.lay = document.createElement('div'); this.lay.className = 'folk'; $('#pops').append(this.lay); this.bar();
    const c = $('#c'), at = (e) => { const p = this.ground(e.clientX, e.clientY); if (p) this.go(p.x, p.z); };
    this.on = { down: (e) => { if (e.target !== c) return; app.audio.unlock(); this.closeCard(); this.menu?.remove(); this.menu = null; const p = this.hit(e.clientX, e.clientY); if (p) return this.card(p); this.held = true; const q = this.ground(e.clientX, e.clientY); if (!q) return; const k = Object.keys(PLACES).find((n) => this.near(n, e.clientX, e.clientY)); if (k) this.go(...PLACES[k].at); else this.go(q.x, q.z); }, move: (e) => { if (this.held && performance.now() - this.sent > 160) at(e); }, up: () => { this.held = false; },
      kd: (e) => { if (/INPUT|SELECT/.test(e.target.tagName) || $('.modal')) return; const k = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd' }[e.key]; if (k) { e.preventDefault(); this.keys.add(k); } }, ku: (e) => { this.keys.delete({ ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd' }[e.key]); }, blur: () => { this.keys.clear(); this.held = false; } };
    addEventListener('pointerdown', this.on.down); addEventListener('pointermove', this.on.move); addEventListener('pointerup', this.on.up); addEventListener('pointercancel', this.on.up); addEventListener('keydown', this.on.kd); addEventListener('keyup', this.on.ku); addEventListener('blur', this.on.blur);
    fetch('/ranks', { cache: 'no-store' }).then((r) => r.json()).then((d) => { const l = d.now.slice(0, 3).map(([k, pts]) => ({ name: ui.land(k), pts, img: null, k })); W.townG.userData.setTop(l); l.forEach((r) => { const i = new Image(); i.onload = () => { r.img = i; W.townG.userData.setTop(l); }; i.src = ui.flag(r.k); }); }).catch(() => {});
    this.cam(true);
  }
  // ---- words and buttons ----
  bar() {
    const g = $('#game-ui');
    g.innerHTML = `<div class="tbar"><div class="tlogo">${this.ui.LOGO}</div><button class="btn small" id="tf">Friends</button><button class="tag" id="me" aria-label="Your name, flag and settings"></button></div><span class="here"></span><div class="tdo${XMAS ? ' aside' : ''}"></div><div class="tsay">${XMAS ? `<button class="btn snowy" id="tb" aria-label="Throw a snowball">${FLAKE}</button>` : ''}<button class="btn" id="ts">Say</button><button class="btn" id="tm">Move</button></div>
      <div class="play">${['dance', 'tennis', 'zombies', 'fight'].map((k) => `<button class="big ${k}" data-g="${k}">${act(k)}<b>${GAMES[k].go}</b></button>`).join('')}</div>`;
    this.tag = () => { const p = this.app.profile; $('#me').innerHTML = `<img class="flag" src="${this.ui.flag(p.country)}" alt="${this.ui.land(p.country)}"><span>${esc(p.name)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg>`; this.app.save(); };
    $('#me', g).onclick = this.ui.settings; $('#tf', g).onclick = this.ui.friend; $('.play', g).onclick = (e) => { const b = e.target.closest('button'); if (b) this.ui.go(b.dataset.g); };
    $('#ts', g).onclick = () => this.list(SAY, (i) => { this.send({ t: 'say', i }); this.speak(this.me, i); }); $('#tm', g).onclick = () => this.list(DO, (i) => { if (i === SNOWBALL) return this.snowball(); this.send({ t: 'act', i }); this.act(this.me, i); }); if (XMAS) $('#tb', g).onclick = () => { this.menu?.remove(); this.menu = null; this.snowball(); };
    g.querySelector('.tdo').onclick = (e) => { if (e.target.closest('button')) this.use(this.place); };
  }
  list(words, fn) { const same = this.menu?.words === words; this.menu?.remove(); this.menu = null; if (same) return; const d = document.createElement('div'); d.className = 'saylist panel'; d.words = words; d.innerHTML = words.map((w, i) => `<button data-i="${i}">${w}</button>`).join(''); d.onclick = (e) => { const i = e.target.dataset.i; if (i === undefined || performance.now() - (this.lastSay || -9e3) < 1250) return; this.lastSay = performance.now(); fn(+i); d.remove(); this.menu = null; }; $('#game-ui').append(d); this.menu = d; }
  use(k) { if (k === 'lolly') { this.send({ t: 'lolly' }); this.app.audio.fx('grade', 2); } else if (k) this.ui.use(k); }
  /** Tapping someone: who they are, and what you can do together. */
  card(p) {
    this.closeCard(); if (p === this.me) return; this.sel = p; const d = document.createElement('div'); d.className = 'pcard panel'; d.innerHTML = `<div class="pwho"><img class="flag" src="${this.ui.flag(p.country)}" alt=""><span><b>${esc(p.name)}</b>${p.bot ? 'Robot' : this.ui.land(p.country)}</span><button class="x" aria-label="Close" data-back>✕</button></div><p class="pask">Play together!${XMAS ? `<button class="btn toss" data-a="snow">${FLAKE}Snowball!</button>` : ''}</p>${picks('a')}${p.bot ? '' : '<div class="safe"><button data-a="befriend">Add friend</button><button data-a="block">Block</button><button data-a="report">Report</button></div>'}`;
    d.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; const ask = () => { this.go(p.x + (this.me.x < p.x ? -1.3 : 1.3), p.z + 0.2); this.send({ t: 'ask', id: p.id, game: a, song: this.app.song }); this.speak(this.me, GAMES[a].say); if (this.local) this.ui.robot(a, p); }; if (isGame(a)) p.bot ? this.ui.lesson(a, ask) : ask(); if (a === 'snow') this.snowball(p); if (a === 'befriend') this.send({ t: 'befriend', id: p.id }); if (a === 'block') this.send({ t: 'block', id: p.id }); if (a === 'report') this.ui.report(p.id); this.closeCard(); };
    $('#game-ui').append(d); this.pc = d; this.app.audio.fx('pop');
  }
  closeCard() { this.pc?.remove(); this.pc = null; this.sel = null; }
  asked(p, game) {
    if (!isGame(game)) return;
    if (this.inv) this.inv.from === p.id ? this.inv.drop() : this.inv.done(false); const d = document.createElement('div'); d.className = 'invite panel'; d.setAttribute('role', 'alert'); d.innerHTML = `${act(game)}<b>${GAMES[game].ask}</b><span><img class="flag" src="${this.ui.flag(p.country)}" alt=""> ${esc(p.name)} ${GAMES[game].want}</span><div class="duo"><button class="btn go" data-y="1">Let’s go!</button><button class="btn" data-y="0">Not now</button></div><i></i>`;
    const drop = () => { clearTimeout(t); d.remove(); if (this.inv === d) this.inv = null; }, done = (yes) => { drop(); this.send({ t: 'answer', id: p.id, yes }); }, t = setTimeout(() => done(false), 15000); Object.assign(d, { from: p.id, drop, done }); // a card that is thrown away takes its timer along, or it would say no by itself later
    d.onclick = (e) => { const b = e.target.closest('button'); if (b) done(b.dataset.y === '1'); }; $('#game-ui').append(d); this.inv = d; this.app.audio.fx('super'); this.speak(p, GAMES[game].say);
  }
  speak(p, i) { if (!p || !SAY[i] || (p !== this.me && this.app.muted)) return; p.bub?.remove(); const b = document.createElement('div'); b.className = 'bubble tb'; b.textContent = SAY[i]; this.lay.append(b); p.bub = b; setTimeout(() => { b.remove(); if (p.bub === b) p.bub = null; }, 3200); if (this.seen(p)) this.app.audio.fx('emote'); }
  act(p, i) { if (!p) return; p.act = { i, t: 0 }; if (i === 3 && this.seen(p)) this.app.audio.fx('grade', 0); if (i === 2 && p === this.me) { this.app.audio.fx('grade', 3); this.W.burst({ x: p.x, y: 2.6, z: p.z }, 1); } }
  /** Throw one: at this person, or at the nearest who may be hit. Nobody there, or it is too soon to get the same person again? Then it lands on your own head. */
  snowball(q) { const me = this.me, now = performance.now(); if (!me || now - (this.threw ?? -9e3) < 1000) return; this.threw = now; const to = aimAt(me, this.ps.values(), now, q?.id, 400) || me; this.send({ t: 'act', i: [SNOWBALL, to.id] }); this.toss(me, to); }
  toss(p, q) {
    hit(p, q, performance.now()); if (q !== p) p.face = Math.sign(q.x - p.x) || p.face; p.act = { i: SNOWBALL, t: 0 }; if (this.seen(p)) this.app.audio.fx('snowthrow');
    this.winter.toss(p, q, () => { if (this.ps.get(q.id) !== q) return; q.cold = 2.6; q.act = null; if (q === this.me && !this.W.calm) this.W.shake = 0.6; if (this.seen(q)) this.app.audio.fx('snowsplat'); });
  }
  seen(p) { return this.me && Math.hypot(p.x - this.me.x, p.z - this.me.z) < 8; }
  // ---- the server's news ----
  add(c, mine) {
    this.gone(c.id); const p = { ...c, snowed: this.me && !c.bot ? performance.now() : undefined, cold: 0, walked: 0, br: Math.random() * 3, m: this.people.add(c.look, mine), s: this.blob.clone(), face: 1, back: false, hop: 0, ph: Math.random() * 9 }; this.g.add(p.m, p.s); p.el = document.createElement('div'); p.el.className = `nm${mine ? ' me' : ''}`; p.el.innerHTML = `<img src="${this.ui.flag(c.country)}" alt="">${mine ? 'You' : esc(c.name)}${c.bot ? '<small>robot</small>' : ''}`; this.lay.append(p.el); if (c.lolly) this.give(p, c.lolly); this.ps.set(c.id, p); return p;
  }
  give(p, i) { p.lol?.removeFromParent(); const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.17, 4, 10), new THREE.MeshBasicMaterial({ color: LOLLY[i] || LOLLY[1] })); const s = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.04), new THREE.MeshBasicMaterial({ color: '#c98b5a' })); s.position.y = -0.28; m.add(s); p.lol = m; this.g.add(m); }
  gone(id) { const p = this.ps.get(id); if (!p) return; this.people.drop(p.m); p.s.removeFromParent(); p.lol?.removeFromParent(); p.el.remove(); p.bub?.remove(); this.ps.delete(id); if (this.sel === p) this.closeCard(); }
  msg(m) {
    const p = this.ps.get(m.id);
    if (m.t === 'town') { for (const id of [...this.ps.keys()]) this.gone(id); this.meId = m.you; this.me = null; for (const c of m.all) this.add(c, c.id === m.you); this.me = this.ps.get(m.you); this.inv?.drop(); Object.assign(this.ball, m.ball); this.cam(true); this.count(); }
    else if (m.t === 'in') { this.add(m.p); this.count(); } else if (m.t === 'out') { this.gone(m.id); this.count(); }
    else if (m.t === 'walk') { if (p) { p.ex = m.x - p.x; p.ez = m.z - p.z; if (Math.hypot(p.ex, p.ez) > 4) { p.x = m.x; p.z = m.z; p.ex = p.ez = 0; p.m.userData.born = performance.now(); } p.tx = m.tx; p.tz = m.tz; } }
    else if (m.t === 'say') this.speak(p, m.i); else if (m.t === 'act') this.act(p, m.i); else if (m.t === 'lolly') { if (p) this.give(p, m.i); }
    else if (m.t === 'snow') { const q = this.ps.get(m.to); if (XMAS && p && q && (p.bot || !this.app.muted)) this.toss(p, q); }
    else if (m.t === 'ball') { const b = this.ball; b.nx = m.x; b.nz = m.z; if (m.kick) { b.vh = 3.4; if (this.me && Math.hypot(b.x - this.me.x, b.z - this.me.z) < 7) this.app.audio.fx('hit', 0.4); } }
    else if (m.t === 'ask') { if (p) this.asked(p, m.game); } else if (m.t === 'asked') this.ui.toast('Asked! Waiting for their answer…'); else if (m.t === 'soon') this.ui.toast('Yes! They’re just getting ready…', 9000); else if (m.t === 'no') this.ui.toast(m.code === 'busy' ? 'They can’t play right now. Try someone else!' : m.code === 'later' ? 'They said not now. Try them again in a minute.' : 'Not this time! Try someone else.');
    else return false; return true;
  }
  count() { const n = [...this.ps.values()].filter((p) => !p.bot).length; $('.here').textContent = n > 1 ? `${n} people here` : 'Just you and the robots'; }
  // ---- moving ----
  send(m) { this.ui.send(m); }
  go(x, z) { if (!this.me) return; this.sent = performance.now(); [this.me.tx, this.me.tz] = stand(x, z); this.send({ t: 'walk', x: this.me.tx, z: this.me.tz }); this.mark.position.set(this.me.tx, 0.06, this.me.tz); this.markT = 0.6; }
  ray(x, y) { this.cast.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), this.W.cam); return this.cast.ray; }
  ground(x, y) { return this.ray(x, y).intersectPlane(this.plane, new THREE.Vector3()); }
  hit(x, y) { let best = null, bd = 1; for (const p of this.ps.values()) { if (p === this.me || !p.m.visible) continue; const a = this.W.project(new THREE.Vector3(p.x, 0, p.z)), b = this.W.project(new THREE.Vector3(p.x, 2.3, p.z)), h = a[1] - b[1], u = Math.abs(x - a[0]) / Math.max(24, h * 0.34), v = (a[1] - y) / h; if (u < 1 && v > -0.12 && v < 1.08 && u < bd) { bd = u; best = p; } } return best; }
  /** Tapping a sign or stall walks you to it. */
  near(k, x, y) { const A = { dance: [-9.5, 4.5, -7.8, 2.8, 0.9], tennis: [10.2, 4, -8, 2.6, 0.8], ranks: [0, 3.2, -10.5, 2.5, 1.7], shop: [-18.4, 2.6, 3.2, 2.2, 2.2], zombies: [-17.6, 3.4, -6.9, 3.2, 3.4], fight: [18, 4.4, -6.2, 3, 1.7], lolly: [-6.2, 2, 6.5, 1.5, 1.7] }[k]; if (!A) return false; const [cx, cy] = this.W.project(new THREE.Vector3(A[0], A[1], A[2])), [rx] = this.W.project(new THREE.Vector3(A[0] + A[3], A[1], A[2])), s = (rx - cx) / A[3]; return Math.abs(x - cx) < A[3] * s && Math.abs(y - cy) < A[4] * s; }
  cam(cut) {
    const m = this.me || { x: 0, z: 5 }, W = this.W, x = m.x * 0.93, z = m.z * 0.86;
    if (XMAS) W.aim([x, W.tall ? 8.8 : 7.3, z + (W.tall ? 14.6 : 13.9)], [x, W.tall ? 0.9 : innerHeight < 560 ? 1.4 : 1.62, z + (W.tall ? 1.2 : innerHeight < 560 ? 0.9 : 0.1)], 3.2, 42); else // a little lower and further back, to get the tree and the evening sky in
    W.aim([x, W.tall ? 9 : 7.6, z + (W.tall ? 15 : 12.4)], [x, 0.8, z + (W.tall ? 1.3 : 0.5)], 3.2, W.tall ? 41 : 36); if (cut) W.cut();
  }
  update(dt) {
    const W = this.W, A = this.app.audio, now = performance.now(), beat = A.playing ? Math.max(0, (A.c.currentTime - A.playing.t0) * A.playing.T.bpm / 60) : now / 560; this.t += dt; this.people.work(this.ps.size > 3 && this.me?.m.visible ? 3 : 12);
    if (this.keys.size && this.me && now - this.sent > 130) { const k = this.keys, dx = k.has('r') - k.has('l'), dz = k.has('d') - k.has('u'), n = Math.hypot(dx, dz); if (n) { this.go(this.me.x + dx / n * 1.1, this.me.z + dz / n * 1.1); this.markT = 0; } }
    const tw = Math.floor(this.t * 9), M = this.winter?.marks; let folk = 0;
    const away = now - (this.seenAt || now), gone = Math.min(1, away / 1000); this.seenAt = now; // walking goes by the real clock, also when pictures are slow
    for (const p of this.ps.values()) {
      if (away > 5000) { p.x = p.tx; p.z = p.tz; } const e = Math.hypot(p.ex || 0, p.ez || 0); if (e > 0.01) { const k = Math.min(1, 3 * gone, 2.5 * gone / e); p.x += p.ex * k; p.z += p.ez * k; p.ex *= 1 - k; p.ez *= 1 - k; } // a small correction from the server is walked off, never jumped
      const ox = p.x, oz = p.z, mv = step(p, gone), dx = p.x - ox, dz = p.z - oz, pl = mv ? null : placeAt(p.x, p.z), m = p.m, u = m.material.uniforms; if (Math.abs(dx) > 0.004) p.face = Math.sign(dx); if (mv && Math.hypot(dx, dz) > 0.002) p.back = dz < -Math.abs(dx) * 0.6;
      let f = mv ? (p.back ? F.walkBack : F.walk)[(tw + p.id) % 2] : F.stand, y = mv ? Math.abs(Math.sin(this.t * 14 + p.id)) * 0.1 : 0, r = mv ? Math.sin(this.t * 14 + p.id) * 0.06 : 0, sx = 1, sy = 1; const br = mv ? 0 : Math.sin(beat * Math.PI * 2) * 0.015; sy += br; sx -= br;
      if (pl === 'dance') { f = F.dance[(Math.floor(beat * 2) + p.id) % 4]; y = Math.abs(Math.sin(beat * Math.PI)) * 0.14; }
      if (pl === 'bounce') { const q = (this.t * 1.15 + p.id * 0.37) % 1; y = 0.3 + 4 * q * (1 - q) * 2.3; f = q > 0.2 && q < 0.8 ? F.cheer[0] : F.stand; if (q < 0.1) { sy = 0.8; sx = 1.15; } if (p === this.me && q < p.bq) A.fx('bounce'); p.bq = q; } else if (placeAt(p.x, p.z) === 'bounce') y += 0.3;
      const spot = pl || placeAt(p.x, p.z); if (spot === 'fight') { y += 0.3; if (pl) { f = F.dance[Math.floor(this.t * 2 + p.id * 0.7) % 2]; y += Math.abs(Math.sin(this.t * 4 + p.id)) * 0.09; } } if (pl === 'zombies') { f = F.wave[Math.floor(this.t * 3 + p.id) % 2]; sx = 1 + Math.sin(this.t * 13 + p.id) * 0.015; } // sparring in the ring, shivering at the gate
      if (p.act) { const a = p.act; a.t += dt; if (mv || a.t > (a.i === 1 ? 4 : 1.8)) p.act = null; else if (a.i === SNOWBALL) { if (a.t > 0.6) p.act = null; else { f = a.t < 0.13 ? F.wave[1] : F.dance[1]; r = (a.t < 0.13 ? -0.24 : 0.3 * Math.max(0, 1 - (a.t - 0.13) / 0.4)) * p.face; } } else if (a.i === 0) f = F.wave[Math.floor(a.t * 7) % 2]; else if (a.i === 1) { f = F.dance[Math.floor(beat * 2) % 4]; y = Math.abs(Math.sin(beat * Math.PI)) * 0.14; } else if (a.i === 2) { f = F.cheer[0]; y = Math.abs(Math.sin(a.t * 8)) * 0.45; } else { r = Math.min(1, a.t / 0.14) * 1.5 * (a.t > 1.5 ? (1.8 - a.t) / 0.3 : 1) * p.face; y = 0.14; } }
      if (p.cold > 0) { p.cold -= dt; const c = 2.6 - p.cold, e = Math.exp(-c * 2.4); if (!mv) f = c < 0.5 ? F.cheer[1] : F.stand; if (!W.calm) { r += Math.sin(c * 21) * 0.34 * e; sx *= 1 + Math.sin(c * 17) * 0.2 * e; sy *= 1 - Math.sin(c * 17) * 0.2 * e; } } u.snow.value = p.cold > 0 ? Math.min(1, Math.ceil(p.cold * 5) / 5) : 0;
      if (M) {
        if (p.x * p.x + p.z * p.z < 17) folk++;
        if (mv && !spot && this.me && Math.abs(p.x - this.me.x) < 15) { p.walked += Math.hypot(dx, dz); if (p.walked > 0.58) { p.walked = 0; p.foot = -(p.foot || 1); const h = Math.hypot(dx, dz) || 1; M.put(PRINT, p.x + dz / h * 0.17 * p.foot, 0.035, p.z - dx / h * 0.17 * p.foot, 0, 0, 0, W.small ? 7 : 11, 0.46, Math.atan2(dx, dz)); } }
        if (!W.calm && (p.br -= dt * (mv ? 1.7 : 1)) < 0) { p.br = 2.4 + Math.random() * 1.8; if (this.seen(p) && !p.back) M.put(PUFF, p.x + p.face * 0.5, y + 1.72, p.z + 0.7, p.face * 0.4, 0.3, 0.1, 1.5, 0.62); }
      }
      const born = m.visible ? Math.min(1, (now - m.userData.born) / 260) : 0, pop = born < 1 ? 1 + Math.sin(born * 3.1) * 0.3 : 1; u.f.value = f; u.flip.value = p.face; u.glow.value = this.sel === p ? 0.25 : 0; m.position.set(p.x, y, p.z); m.quaternion.copy(W.cam.quaternion); m.rotateZ(-r); m.scale.set(sx * born * (2 - pop), sy * born * pop, 1); p.s.position.set(p.x, 0.05, p.z); p.s.scale.setScalar(Math.max(0.35, 1.1 - y * 0.25) * born);
      if (p.lol) { p.lol.position.set(p.x + p.face * 0.62, y + 1.15 + Math.sin(this.t * 3 + p.id) * 0.04, p.z + 0.5); p.lol.visible = m.visible; }
      const [X, Y] = W.project(new THREE.Vector3(p.x, 0, p.z + 0.35)), on = X > -80 && X < innerWidth + 80 && Y > 0 && Y < innerHeight + 60; p.el.style.display = on && m.visible && !(this.winter && p !== this.me && this.sel !== p && this.behind(p)) ? '' : 'none'; if (on) p.el.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,4px)`; if (p.bub) { const [bx, by] = W.project(new THREE.Vector3(p.x, y + 2.35, p.z)); p.bub.style.display = on ? '' : 'none'; p.bub.style.left = `${Math.max(80, Math.min(innerWidth - 80, bx))}px`; p.bub.style.top = `${Math.max(120, by)}px`; }
    }
    const b = this.ball; if (b.nx !== undefined) { const k = 1 - Math.exp(-dt * 12), ax = b.x, az = b.z; b.x += (b.nx - b.x) * k; b.z += (b.nz - b.z) * k; b.m.rotation.x += (b.z - az) / 0.55; b.m.rotation.z -= (b.x - ax) / 0.55; } else if (this.local) roll(b, 0); b.vh -= 11 * dt; b.h += b.vh * dt; if (b.h < 0) { b.h = 0; b.vh = b.vh < -1.5 ? -b.vh * 0.55 : 0; } b.m.position.set(b.x, 0.55 + b.h, b.z); this.shade.position.set(b.x, 0.05, b.z);
    if (this.me) { const k = placeAt(this.me.x, this.me.z); if (k !== this.place) { this.place = k; const big = isGame(k), say = big ? null : PLACES[k]?.say, d = $('.tdo'); document.querySelectorAll('.play .big').forEach((b) => b.classList.toggle('here_', b.dataset.g === k)); d.innerHTML = say ? `<button class="btn go">${say}</button>` : ''; if (say) A.fx('pop'); } this.ring.visible = !!this.sel; if (this.sel) this.ring.position.set(this.sel.x, 0.07, this.sel.z); } this.markT = (this.markT || 0) - dt; this.mark.visible = this.markT > 0; this.mark.scale.setScalar(1 + Math.max(0, this.markT) * 1.2);
    { const at = this.me && placeAt(this.me.x, this.me.z), near = at === 'fight'; for (const f of W.townG.userData.moves) f(this.t, W.calm, near, this.me); if (near && !this.rang) A.fx('bell'); this.rang = near; } for (const s of W.townG.userData.spin) s.rotation.y = Math.floor(this.t * 12) / 12 * 1.4; if (this.winter) { this.winter.update(this.t, dt, folk); if (!this.rung && A.on && this.me && Math.hypot(this.me.x, this.me.z) < 4) { this.rung = true; A.fx('sleigh'); } } else if (Math.random() < dt * 5) W.sparks.emit({ at: { x: 0, y: 2.2, z: 0 }, n: 2, colors: ['#bfeaf6', '#4fc3e8'], size: 0.22, speed: 1.2, up: 3.2, life: 0.8, shape: 0, gravity: 9, drag: 0.6 });
    this.cam(); W.update(dt, beat, A.playing ? A.kickNow() * 0.3 : 0, A.on ? A.levels() : null);
  }
  /** Hidden by the Christmas tree? Then the name stays away too, or it would lie across the tree's face. When you are back there yourself the tree ducks, and everybody can be seen. */
  behind(p) { const c = this.W.cam.position, me = this.me; return p.z < 0 && !(me && me.z < 0.4 && Math.abs(me.x) < 4.6) && Math.abs(c.x + (p.x - c.x) * c.z / (c.z - p.z)) < 2.2; }
  dispose() { this.inv?.drop(); removeEventListener('pointerdown', this.on.down); removeEventListener('pointermove', this.on.move); removeEventListener('pointerup', this.on.up); removeEventListener('pointercancel', this.on.up); removeEventListener('keydown', this.on.kd); removeEventListener('keyup', this.on.ku); removeEventListener('blur', this.on.blur); for (const id of [...this.ps.keys()]) this.gone(id); this.people.dispose(); for (const m of [this.blob, this.ring, this.mark]) { m.geometry.dispose(); m.material.dispose(); } this.g.removeFromParent(); this.lay.remove(); $('#game-ui').innerHTML = ''; this.local?.stop(); }
}
