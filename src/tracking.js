/*
 * WHO DOES WHAT. This file keeps the camera alive and turns pictures into numbers. shared/mover.js decides what those numbers mean, and its head comment is THE agreement: input, output, names.
 * They meet in one call, in every camera game: for (const e of this.mover.see({ t, now, a, body, hands, face, motion })). This half promises:
 *   - ORDER: the motion eyes answer first. One picture gives { t, now, a, motion } at once, and 30 to 200 ms later the models' answer { t, now, a, body, hands, face } with the SAME t. So a call with body, hands or face can be
 *     OLDER than the last call with motion. Each kind on its own always runs forward in time: please keep one clock per kind, and never let a late body look like time running backwards.
 *   - In zombies the hands of a picture come first, its face a moment later in a second call. Pictures come 5 to 30 times a second, unevenly, sometimes with a hole; motion often comes faster than the models.
 *   - hands and face are undefined when nobody looked, [] and null when nothing was there. The worker no longer repeats old hands.
 *   - motion = { amount, x, y, dx, dy, on, dark, box } (src/motion.js). amount is measured inside a box around the player as soon as a head or shoulders are known, compared with the picture about 66 ms earlier, whatever the speed of the camera.
 *     It keeps coming while the models are still loading, restarting or see nobody, so a wave can count from the first second.
 *   - mover.lost(now) is called when no picture came for 0.7 s; mover.reset('fight' | 'punch' | '') when a game starts or ends.
 * A move of a fight that was named wrongly comes once more, corrected, to onFix(e): the same move, not another one. A swing in tennis with more: true takes the place of the last one.
 * Moves go on to onMove(e) in a fight and to onHand(e) in zombies and blaster.
 */
import { restPose, matchArm } from '../shared/pose.js';
import { Hand } from '../shared/hand.js';
import { Hands } from '../shared/hands.js';
import { Mover } from '../shared/mover.js';
import { MotionEyes } from './motion.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
class Euro { // smooth when still, instant when fast
  constructor(min = 1.6, beta = 0.5) { this.m = min; this.b = beta; this.d = 0; }
  f(x, dt) { if (this.x === undefined) return (this.x = x); const al = (c) => 1 / (1 + 1 / (6.283 * c * dt)); this.d += ((x - this.x) / dt - this.d) * al(1); return (this.x += (x - this.x) * al(this.m + this.b * Math.abs(this.d))); }
}
/** What went wrong, in one word the cards understand (src/camcard.js). */
const WHY = { NotAllowedError: 'refused', SecurityError: 'refused', NotReadableError: 'busy', AbortError: 'busy', TrackStartError: 'busy', NotFoundError: 'missing', DevicesNotFoundError: 'missing', OverconstrainedError: 'missing', Insecure: 'insecure' };
/** Darker than this (0 to 255) the models get smoother pictures, and if nobody can be seen, the card says that it is dark. An ordinary room has 80 to 160. */
const DIM = 50;
const AGAIN = [500, 1000, 2000, 4000, 8000, 8000, 30000], named = (name, m = name) => Object.assign(new Error(m), { name }), hidden = () => !!globalThis.document?.hidden;
/** What the page itself is missing on an old device, in one word, or ''. The worker looks more closely (src/track-worker.js). */
const lacks = () => (typeof Worker === 'undefined' ? 'worker' : typeof WebAssembly === 'undefined' ? 'wasm' : typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined' ? 'canvas' : '');
/** Can workers be modules here? Only asked when one did not start. The address is broken on purpose: a browser that knows them has read `type` before it notices, and nothing is loaded. */
const modules = () => { let yes = false; try { new Worker('http://:', { get type() { yes = true; return 'module'; } }).terminate(); } catch {} return yes; };
/** Webcam -> avatar pose. The video element never leaves this page; nothing here records or uploads. */
/** One arm, one swing (tennis). far: how long a swing is at least, in shoulder widths. part, most: and how quick, as a part of this player's own swings, but never more than most. same: ms in which a second stretch belongs to the same swing, more: how much stronger it must be to take its place. back, weak: an arm on its way back. other: ms the other arm may help. wait, lift: a hand that comes from below, gets no higher than this (shoulder widths above the shoulders) and is no quicker than this part of an ordinary swing is only being raised. chop: a hand that is suddenly below the picture swung if it went at least so fast */
const ARC = { far: 0.35, part: 0.2, most: 5, same: 420, more: 1.1, back: 1100, weak: 0.7, other: 700, wait: 0.35, lift: 0.65, chop: 0.45 };
export class Tracker {
  constructor() {
    this.pose = restPose(); this.state = 'off'; this.ok = false; this.lm = null; this.onSwing = this.onWind = this.onHand = this.onMove = this.onFix = null; this.base = null; this.cool = [0, 0]; this.fps = 0; this.hand = new Hand(); this.see = ''; this.cand = ''; this.act = [0, 0, 0]; this.fore = [false, false]; this.pow = [];
    this.mover = new Mover(); this.eyes = new MotionEyes(); this.fists_ = this.hands = new Hands(); this.head = this.mover.head; this.playing = this.bare = this.mixed = false;
    // for shared use and for the recorder: what a fight holds comes from the move finder
    const M = this.mover; this.body = { get guard() { return M.guard; }, get charge() { return M.charge; }, get raise() { return M.raise; } };
    this.never = ''; this.duds = this.falls = 0; this.took = null; /* never: why this device cannot track at all, duds: set-ups that failed in a row, falls: breakdowns without 20 good seconds between them */ this.wanted = false; this.trouble = ''; this.tries = this.hurt = this.bad = this.soft = 0; this.health = { state: 'off', fps: 0, since: 0, why: '' }; this.onHealth = null; this.lags = []; this.delay = 120; this.sawAt = this.picAt = this.ansAt = -1e9;
  }
  mode(m) { this.bare = m === 'bare'; this.playing = m === 'play'; this.mixed = m === 'brawl'; const M = this.mover; M.reset(this.mixed ? 'fight' : this.playing ? 'punch' : ''); this.hands = this.playing ? M.hands : this.fists_; this.fists_.reset(); this.head.reset(); this.hand.reset(); this.pow.length = 0; this.see = this.cand = ''; this.ok = false; this.lm = null; this.fing = null; }
  /** Bare hands only, or the whole body (dance and tennis). */
  hold(on) { this.mode(on ? 'bare' : ''); }
  /**
   * Zombies and blast: one body part, one job. tracker.head = { ok, turn, nod, lean } steers and walks (shared/head.js), tracker.hands = { aim, aiming, both } points and casts (PlayHands in shared/hands.js),
   * onHand({ m: 'jab' | 'hook', side }) is a punch: how clear it has to be depends on tracker.hands.expect(1 or 0), with which the game says all the time whether there is anybody to punch. tracker.see says 'hand', 'head' (nobody's hand is up) or ''.
   */
  play(on) { this.mode(on ? 'play' : ''); }
  /** Super fight: whatever can be seen of the player fights. Every move comes from the move finder to onMove(e), what is held is in tracker.mover (.guard, .charge). tracker.see says 'body', 'hand', 'arm' or '', for pictures and texts only. */
  brawl(on) { this.mode(on ? 'brawl' : ''); }

  // ---------- staying alive ----------
  // `wanted` is what the game asks for, `state` what there is: 'off', 'camera' (asking for it), 'model' (pictures come, the models are still loading) or 'on'. Everything that takes time belongs to a `run`; stop() and every failure
  // end the run, so an old one can never finish into a new one. health says it all in one word, and is what the player gets to see.
  // Two words for models that do not run: 'models' = the download failed, it goes on trying by itself. 'unable' = final: this device cannot do it (health.why says what: 'canvas', 'webgl', 'wasm', 'worker', 'setup', or 'breaks' = it broke down
  // again and again). Then the camera is off, nothing is tried any more, and only ask() (a button) has another go.
  /**
   * Switch it on, and keep it on until stop(). The promise tells how the first try went: true = on, false = stopped meanwhile, or an error whose name says why. Whatever happens, it goes on trying by itself.
   * Only after a refusal it waits to be asked: ask() is for a button that the player has pressed.
   */
  start() {
    if (!this.wanted) { this.wanted = true; this.tries = this.bad = this.falls = 0; if (this.trouble !== 'refused') this.trouble = ''; } this.never ||= lacks(); if (this.never || this.trouble === 'unable') { this.give(this.never || this.why); return Promise.resolve(false); } this.watchdog(); if (this.state === 'on') return Promise.resolve(true); if (this.starting) return this.starting; if (this.state === 'model') return this.brain().then(() => true, () => false);
    if (this.trouble === 'refused') { this.mark(); this.allowed(); return Promise.resolve(false); } return this.go();
  }
  ask() { this.wanted = true; this.trouble = ''; this.never = lacks(); this.tries = this.bad = this.duds = this.falls = 0; if (this.never) { this.give(this.never); return Promise.resolve(false); } this.watchdog(); if (this.state !== 'off') this.halt(); return this.go(); }
  go() { clearTimeout(this.again); const run = (this.run = {}), p = this._start(run).finally(() => { if (this.starting === p) this.starting = null; }); return (this.starting = p); }
  async _start(run) {
    const gone = () => run !== this.run; let s = null;
    try {
      this.state = 'camera'; this.mark(); if (!navigator.mediaDevices?.getUserMedia) throw named(globalThis.isSecureContext ? 'NotFoundError' : 'Insecure');
      const size = { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } }, get = (video) => navigator.mediaDevices.getUserMedia({ video, audio: false }); try { s = await get({ ...size, facingMode: 'user' }); } catch (e) { if (e?.name !== 'OverconstrainedError' || gone()) throw e; s = await get(true); }
      if (gone()) { s.getTracks().forEach((t) => t.stop()); return false; } this.stream = s; const tr = s.getVideoTracks()[0]; if (!tr) throw named('NotFoundError'); this.muted = false;
      tr.onended = () => { if (!gone()) this.fail('stuck'); }; tr.onmute = () => { if (!gone()) { this.muted = true; this.mark(); } }; tr.onunmute = () => { this.muted = false; this.picAt = performance.now(); }; // unplugged, or taken back by the phone; covered up by the system for a while
      const v = document.createElement('video'); v.playsInline = v.muted = true; v.srcObject = s; let to; try { await Promise.race([v.play().catch((e) => { throw named('NoPicture', e?.message); }) /* the browser did not want to play it: that is not the player saying no */, new Promise((_, no) => { to = setTimeout(() => no(named('NoPicture')), 5000); })]); } finally { clearTimeout(to); } if (gone()) return false;
      this.video = v; this.vt = -1; this.pt = 0; this.fresh = 0; this.trouble = ''; this.picAt = this.newAt = performance.now(); this.eyes.reset(); this.state = 'model'; this.mark(); this.loop(run);
    } catch (e) { s?.getTracks().forEach((t) => t.stop()); if (gone()) return false; this.fail(WHY[e?.name] || 'stuck', e); throw e; }
    try { await this.brain(); } catch (e) { if (gone()) return false; this.heal('load'); throw e; } if (gone()) return false; this.ready_(); return true;
  }
  ready_() { this.hand.reset(); this.state = 'on'; this.onAt = performance.now(); this.busy = false; this.ansAt = this.picAt = performance.now(); this.lookAt = 0; this.emptyAt = this.ansAt; this.mark(); if (this.fresh) this.ship(); }
  /** The player or the game says stop: no more trying. */
  stop() { this.wanted = false; clearTimeout(this.again); clearInterval(this.dog); this.dog = 0; this.halt(); if (this.trouble !== 'refused') this.trouble = ''; this.mark(); }
  /** Ends this run, whatever it was doing, and lets go of the camera. */
  halt() {
    this.run = null; this.starting = null; clearInterval(this.beat); clearTimeout(this.fix); if (this.stream) { for (const t of this.stream.getTracks()) { t.onended = t.onmute = t.onunmute = null; t.stop(); } this.stream = null; } if (this.video) this.video.srcObject = null; this.state = 'off'; this.busy = false; this.fps = 0; this.sawAt = -1e9; this.blind(); this.base = null; this.act.fill(0); this.hand.reset(); this.fists_.reset(); this.head.reset(); this.eyes.reset(); this.mover.hands.reset();
  }
  /** Nobody and nothing is seen any more: let go of everything at once. */
  blind() { this.see = this.cand = ''; this.ok = false; this.lm = null; this.arc = null; this.arms_ = null; this.hand.reset(); this.mover.lost(performance.now()); }
  /** The one way out for everything that can go wrong with the camera. It says why, and tries again: after 0.5, 1, 2, 4 and then every 8 seconds. */
  fail(why, e) { if (e) console.warn('camera', e.name, e.message); this.halt(); this.trouble = why; this.mark(); if (why === 'refused') this.allowed(); else if (why !== 'insecure') this.retry(); }
  /** The end of trying, quietly: camera off, models gone, keys and touch play on. */
  give(why) { this.halt(); this.w?.terminate(); this.w = this.ready = null; clearTimeout(this.again); this.trouble = 'unable'; this.why = why; this.mark(); }
  /** A camera that never gives a picture is left alone after half a minute: on an iPhone every try may bring the question again. A button, coming back to the page or plugging in a camera starts afresh. */
  retry(ms = AGAIN[Math.min(this.tries++, AGAIN.length - 1)]) { clearTimeout(this.again); if (this.trouble === 'stuck' && this.tries > 6) return; if (this.wanted && !hidden()) this.again = setTimeout(() => { if (this.wanted && this.state === 'off' && !this.starting) this.go().catch(() => {}); }, ms); }
  /** Refused: only a button asks again. But if the player changes it in the browser itself, that is a yes, too. blocked: the browser will not even ask any more. */
  async allowed() { try { const p = (this.perm ||= await navigator.permissions.query({ name: 'camera' })), look = () => { this.blocked = p.state === 'denied'; if (p.state === 'granted' && this.trouble === 'refused' && this.wanted && this.state === 'off') { this.trouble = ''; this.tries = 0; this.go().catch(() => {}); } this.mark(); }; p.onchange = look; look(); } catch {} }
  /**
   * Before a round begins: wait until the models have looked at the first picture, so that the first moves count. Never long, and not at all if there is no camera to wait for or the player would rather start: any key or tap does.
   * ms: at most so long for the models, ask: at most so long for somebody who has not answered the browser's question yet.
   */
  settled(ms = 8000, ask = 4000) {
    const t0 = performance.now(), late = () => { const s = this.state, d = performance.now() - t0; return !this.wanted || !!this.trouble || hidden() || d > ms || (s === 'camera' && d > ask) || (s === 'on' && this.lookAt > 0) || s === 'off'; }; if (late()) return Promise.resolve();
    return new Promise((ok) => { const L = globalThis, go = () => { clearInterval(iv); L.removeEventListener?.('keydown', go); L.removeEventListener?.('pointerdown', go); ok(); }, iv = setInterval(() => { if (late()) go(); }, 60); L.addEventListener?.('keydown', go); L.addEventListener?.('pointerdown', go); });
  }
  /** Back from another tab or program. */
  wake() { this.tickAt = 0; this.picAt = this.newAt = this.ansAt = performance.now(); const v = this.video; if (this.wanted && this.stream) { if (this.stream.getVideoTracks()[0]?.readyState === 'ended') return this.fail('stuck'); if (v?.paused) v.play().catch(() => {}); } /* a phone takes the camera away from a page out of sight, sometimes without a word */ if (this.wanted && this.state === 'off' && !this.starting && !['refused', 'unable'].includes(this.trouble)) { this.tries = 0; this.retry(50); } }

  // ---------- the models ----------
  /** The models live in a worker. It is made when it is first needed, or a little earlier: prepare() loads everything quietly, without the camera, so that a match does not start blind. */
  prepare(kind = this.playing ? 'play' : '') { return this.brain(kind).then(() => true, () => false); }
  brain(kind = this.playing ? 'play' : '') {
    if (this.ready) return this.ready; this.never ||= lacks(); if (this.never) return Promise.reject(new Error(`This device cannot track: ${this.never}`)); const cpu = this.hurt > 1; let w;
    return (this.ready = new Promise((ok, no) => {
      let to; const wait = () => { clearTimeout(to); to = setTimeout(() => bad(new Error('The body tracker took too long to load')), 45000); } /* as long as something still arrives, a slow line gets all the time it needs */, bad = (e, d) => { clearTimeout(to); if (d && !d.lost) { this.duds += d.why === 'webgl?' ? 2 : 1; if (!['setup', 'webgl?'].includes(d.why) || this.duds > 2) this.never = d.why.replace('?', ''); } if (this.w === w) { this.w = this.ready = null; this.busy = false; } w?.terminate(); no(e); }; let up = false;
      wait(); w = this.w = new Worker(new URL('./track-worker.js', import.meta.url), { type: 'module' }); this.busy = false; this.soft = this.making = 0;
      w.onerror = (e) => { e.preventDefault?.(); if (this.w !== w) return; if (up) this.heal('died'); else bad(new Error(e.message || 'Tracker failed'), modules() ? null : { why: 'worker' }); };
      w.onmessage = ({ data }) => { if (this.w !== w) return; if (data.moving) { if (!up) wait(); } else if (data.ready) { clearTimeout(to); up = true; this.took = data.took; this.duds = 0; ok(); } else if (data.error) { console.warn('tracker', data.error); bad(new Error(data.error), data); } else if (data.making) { this.making = performance.now(); if (!up) wait(); } else if (data.made) { this.making = 0; this.took = data.took; this.ansAt = performance.now(); } else this.hear(data); };
      w.postMessage({ init: location.origin, first: kind === 'play' ? ['hand', 'face'] : ['pose', 'hand'], cpu });
    }));
  }
  /** The models died, hang, or see nothing where there is plenty: throw them away and make new ones, the second time without the graphics chip. Pictures and motion eyes go on meanwhile. */
  heal(why) {
    if (why !== 'load') { console.warn('tracker', why); this.hurt++; if (why !== 'blind') this.falls++; } if ((this.never || this.falls > 4) && this.wanted) return this.give(this.never || 'breaks'); this.w?.terminate(); this.w = this.ready = null; this.busy = false; this.why = why; const run = this.run; if (!run || !this.wanted) return; if (this.state === 'on') { this.state = 'model'; this.blind(); } this.mark(); clearTimeout(this.fix);
    this.fix = setTimeout(() => { if (run !== this.run) return; this.brain().then(() => { if (run === this.run) { this.bad = 0; this.ready_(); } }, () => { if (run === this.run) { this.bad++; this.heal('load'); } }); }, why === 'load' ? AGAIN[Math.min(this.bad + 1, AGAIN.length - 1)] : 0);
  }
  /** An answer from the worker. */
  hear(d) {
    const now = performance.now(); this.ansAt = now; if (!d.more) this.busy = false; if (d.soft) { if (++this.soft >= 5) this.heal('errors'); } else if (d.t) { this.soft = 0; if (!d.more) { const L = this.lags; L.push(now - d.t); if (L.length > 30) L.shift(); if (L.length % 5 === 0) this.delay = cl(mid(L) + (this.timed ? 15 : 60), 30, 400); } if (this.state === 'on') this.result(d); }
    if (!this.busy && this.fresh && this.state === 'on') this.ship();
  }

  // ---------- one picture after another ----------
  /** The video itself tells when there is a new picture. A slow clock is the second trigger, for browsers without that and for pages in the background. */
  loop(run) {
    const v = this.video, every = v.requestVideoFrameCallback ? 100 : 12; if (v.requestVideoFrameCallback) { const on = (_, m) => { if (run !== this.run) return; v.requestVideoFrameCallback(on); this.picture(m); }; v.requestVideoFrameCallback(on); }
    clearInterval(this.beat); this.beat = setInterval(() => { if (run !== this.run) return; const now = performance.now(); if (this.playing) this.head.tick(now); if (now - this.picAt > every) this.picture(); if (now - (this.markT || 0) > 90) this.mark(); }, 12);
  }
  /** A new picture: the motion eyes look at once, and the models as soon as they are free. t is when it was taken, if the camera tells. */
  picture(m) {
    const v = this.video, now = performance.now(); if (!v || v.readyState < 2 || v.currentTime === this.vt) return; this.vt = v.currentTime; const c = m?.captureTime, t = Math.max(c > now - 400 && c <= now ? c : now, this.pt + 1); if (c) this.timed = true; this.pt = t; this.picAt = this.newAt = now; this.fresh = t;
    const shape = `${v.videoWidth}x${v.videoHeight}`; if (shape !== this.shape) { this.shape = shape; this.eyes.reset(); } let o = null; try { o = this.eyes.look(v, t); } catch {} if (o) this.stir(o, t, now); if (!this.busy && this.state === 'on') this.ship();
  }
  /** What the motion eyes saw. It goes to the move finder at once; in tennis a big wave counts as a swing while nothing better can be seen. */
  stir(o, t, now) {
    this.motion = o; if (o.on && (this.mixed || this.playing)) this.tell({ t, now, a: this.video.videoWidth / this.video.videoHeight, motion: o }); else if (o.on && !this.bare) this.sweep(o, t); if (o.on && !(o.light < DIM) && o.amount > 0.02) this.stirs = Math.min(40, (this.stirs || 0) + 1);
  }
  async ship() {
    const v = this.video, w = this.w, t = this.fresh, run = this.run; if (!w || !v) return; this.busy = true; this.fresh = 0; this.sentAt = performance.now(); let f = null;
    try { f = await (this.odd > 2 ? createImageBitmap(this.copy(v)) : createImageBitmap(v)); } catch { this.odd = (this.odd || 0) + 1; } if (f && f.width !== f.height && f.width > f.height !== v.videoWidth > v.videoHeight) { f.close(); f = null; this.odd = 9; } /* lying on its side: a phone held upright, and a browser that forgot to turn the picture */ // some browsers cannot take a picture straight out of a video: go by way of a canvas
    if (run !== this.run || w !== this.w || !f) { f?.close(); if (w === this.w) this.busy = false; return; } w.postMessage({ frame: f, play: this.playing, hands: this.bare, dim: this.motion?.light < DIM, t }, [f]);
  }
  copy(v) { const c = (this.cv ||= document.createElement('canvas')); if (c.width !== v.videoWidth || c.height !== v.videoHeight) { c.width = v.videoWidth; c.height = v.videoHeight; } c.getContext('2d', { alpha: false }).drawImage(v, 0, 0); return c; }

  // ---------- how is it going? ----------
  watchdog() { if (this.dog) return; this.tickAt = performance.now(); this.dog = setInterval(() => this.check(), 500); if (!this.plug && navigator.mediaDevices?.addEventListener) { this.plug = true; navigator.mediaDevices.addEventListener('devicechange', async () => { const more = await this.plugged(); if (this.wanted && this.state === 'off' && !this.starting && !['refused', 'insecure', 'unable'].includes(this.trouble) && (more || this.trouble !== 'stuck')) { this.tries = 0; this.retry(200); } }); this.plugged(); } }
  /** Is there a camera we have not met yet? Some browsers report a change whenever a camera is opened or closed: that alone must not start the asking all over again. */
  async plugged() { const met = (this.met ||= { n: 0, ids: new Set() }); let l = []; try { l = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput'); } catch {} const more = l.length > met.n || l.some((d) => d.deviceId && !met.ids.has(d.deviceId)); met.n = Math.max(met.n, l.length); for (const d of l) if (d.deviceId) met.ids.add(d.deviceId); return more; }
  /** Twice a second: is everything still moving? A page that was asleep itself, or in the background, blames nobody. */
  check() {
    const now = performance.now(), slept = now - (this.tickAt || now) > 1200; this.tickAt = now; if (slept || hidden()) { this.picAt = this.ansAt = now; this.tickAt = now; return this.mark(); } const v = this.video;
    if ((this.state === 'on' || this.state === 'model') && v) {
      if (now - this.picAt > 650 && v.paused) v.play().catch(() => {}); if (now - this.picAt > (this.muted ? 5000 : 1500)) return this.fail('stuck', named('NoPicture')); /* muted: a call, or the page has just come back. The phone gives the camera back by itself, and asking again would only disturb that */
      if (this.motion?.still > 2000 && !this.motion.dark && !this.thawed) { this.thawed = true; return this.fail('stuck', named('Frozen')); } if (this.motion?.still < 500 && now - (this.newAt || 0) < 500) this.thawed = false; } // a real picture always trembles a little. If it is still the same after a new start, it is just a very clean picture
    if (this.state === 'on') {
      if (now - this.onAt > 20000 && now - this.ansAt < 1000) { this.falls = 0; this.tries = 0; }
      const lag = this.lags.length ? mid(this.lags) : 100, limit = this.making ? 15000 : cl(lag * 8, this.lookAt ? 1800 : 8000, 8000); if (this.busy && now - Math.max(this.ansAt, this.sentAt || 0, this.making || 0) > limit) return this.heal('hangs');
      // The worker itself tries something else with every picture. Plenty of movement in good light, and still nobody for six seconds: on some devices the graphics chip gives nonsense, so use the processor. If that sees nobody either, it was not the chip: go back to it, it is much faster
      if (now - this.sawAt < 1000) { this.stirs = 0; this.emptyAt = now; if (this.cured) this.cured = 2; } else if (this.stirs > 30 && now - Math.max(this.emptyAt || 0, this.healedAt || -1e9) > 6000 && (this.cured || 0) < 2) { const back = !!this.cured; this.cured = back ? 2 : 1; this.stirs = 0; this.emptyAt = now; this.hurt = back ? -1 : Math.max(1, this.hurt); return this.heal('blind'); }
    } this.mark();
  }
  /** One word for how it is going. Nobody seen for 0.3 s (a little longer if pictures come slowly): keys and touch come back. */
  mark() {
    const now = (this.markT = performance.now()), H = this.health, hold = cl(2400 / Math.max(4, this.fps), 300, 600), seen = this.state === 'on' && now - this.sawAt < hold, late = now - this.picAt; let s;
    if (!seen && this.see) { this.see = this.cand = ''; this.ok = false; this.lm = null; } if (late > 700 && !this.lostAt && (this.state === 'on' || this.state === 'model')) { this.lostAt = now; this.blind(); } else if (late < 200) this.lostAt = 0;
    if (!this.wanted) s = 'off'; else if (this.trouble) s = this.trouble; else if (this.state === 'camera' || this.state === 'off') s = 'asking'; else if (late > 650 || (this.muted && late > 250) || (this.motion?.still > 750 && !this.motion.dark && !this.thawed)) s = 'stuck'; else if (this.state === 'model') s = this.bad > 1 ? 'models' : 'waking'; else {
      const f = this.fps; if (f > 0 && f < 5 && now - this.ansAt < 2000) this.slowT ||= now; else if (f > 6.5) this.slowT = 0; const dark = (this.motion?.dark || this.motion?.light < DIM) && now - this.sawAt > 700; s = this.slowT && now - this.slowT > 3500 ? 'slow' : seen ? 'seeing' : this.making || (this.busy && now - Math.max(this.ansAt, this.sentAt || 0) > cl((this.lags.length ? mid(this.lags) : 200) * 4, 550, 1200)) ? 'waking' : dark ? 'dark' : 'nobody'; }
    if (s === 'slow') this.see = ''; if (!this.motion?.dark || !this.video) H.dim = 0; else H.dim ||= now; H.edge = seen ? this.edgeT || 0 : 0; /* since when: very dark, half out of the picture */ H.fps = Math.round(this.fps * 10) / 10; H.why = this.why || ''; H.blocked = !!this.blocked; if (s !== H.state) { H.state = s; H.since = now; if (s === 'seeing' && this.bad) this.bad = 0; this.onHealth?.(H); }
  }

  // ---------- numbers ----------
  /**
   * Works out by itself how this person is playing: 'body' (standing back, both arms in view), 'arm' (phone in one hand, so whatever is free) or '' (nobody, or only tapping).
   * It has to look the same for a moment before it switches, so it never flickers. When nothing is seen at all, mark() is quicker.
   */
  watch(what, dt) { if (this.health.state === 'slow') what = ''; if (what === this.see) { this.cand = what; this.candT = 0; return; } if (what !== this.cand) { this.cand = what; this.candT = 0; } this.candT += dt; if (this.candT > (!this.see ? (what === 'body' ? 0.3 : 0.12) : what === 'body' ? 0.5 : this.see === 'body' ? 1.6 : 0.35)) this.see = what; }
  /** How well a free arm or hand did this move just now: 0 not moving, 1 to 3. */
  arm(key) { let q = 0; for (const s of [0, 1]) if (this.act[s] > 1.1) { const m = matchArm(this.pose, key, s * 6, this.fore[s]); q = Math.max(q, m > 0.78 ? 3 : m > 0.58 ? 2 : 1); } return q || (this.act[2] > 5 ? 2 : this.act[2] > 2.2 ? 1 : 0); }
  /** Only a hand in view: the one nearest to where it was. Mirrored, so your right is the screen's right. */
  palm(t, hands) { if (hands === undefined && this.hand.p) return true; const v = this.video, a = v.videoWidth / v.videoHeight, H = this.hand, l = (hands || []).map((h) => ({ x: (1 - h.x) * a, y: 1 - h.y, s: h.s })).sort((p, q) => (H.p ? Math.hypot(p.x - H.p[0], p.y - H.p[1]) - Math.hypot(q.x - H.p[0], q.y - H.p[1]) : q.s - p.s)), w = H.see(l[0] || null, t), e = w && t > Math.max(...this.cool) && this.known(w, t); if (e) { this.onWind?.(e); this.swung(e); } this.act[2] = Math.max(this.act[2], H.v); return !!H.p; }
  /** A swing of a bare hand. If the arms could be seen a moment ago, it is measured in the same way as theirs and has to pass the same check (whose): a hand that comes up from below must not count more than the arm it belongs to. */
  known(e, t) {
    const H = this.hand, P = this.pace_, k = H.size / this.U; if (!P?.v || !(k > 0) || t - (this.topAt ?? -1e9) > 1000) return e; const x = e.vx * k, y = e.vy * k, d = Math.hypot(x, y), s = H.p[0] < this.midX ? 1 : 0, w = { v: H.v * k, b: { d, x, y, t: t - 120, low: true, y1: 0 } }, one = this.whose(s, w, t); if (!one) { H.cool = t; return null; } return { side: s ? -1 : 1, vx: x, vy: y, v: Math.max(5.2, w.v), t, from: w.b.t, more: one === 'more', raise: one === 'raise' };
  }
  /** The skeleton in the player's own mirror view, depth in shoulder widths. */
  skeleton(lm, wl) { const v = this.video, a = v.videoWidth / v.videoHeight, w = wl ? Math.max(0.12, Math.hypot(wl[11].x - wl[12].x, wl[11].y - wl[12].y, wl[11].z - wl[12].z)) : 1, z = wl ? (wl[11].z + wl[12].z) / 2 : 0; return lm.map((l, i) => ({ x: (1 - l.x) * a, y: 1 - l.y, z: wl ? (z - wl[i].z) / w : 0, v: l.x < -0.02 || l.x > 1.02 || l.y < -0.02 || l.y > 1.02 ? 0 : (l.visibility ?? 1) })); }
  /** Bare hands. From too far away to see fingers, the wrists still point. */
  bareHands({ t, lm, hands, only }, dt) {
    const v = this.video, a = v.videoWidth / v.videoHeight; let l = ((only && hands) || []).map((h) => ({ x: (1 - h.px) * a, y: 1 - h.py, s: h.s, open: h.open })); this.ok = false; this.lm = null;
    if (!only && lm) { const sw = Math.max(0.08, Math.hypot((lm[11].x - lm[12].x) * a, lm[11].y - lm[12].y)); l = [16, 15].filter((i) => (lm[i].visibility ?? 1) > 0.5 && lm[i].y < Math.max(lm[23].y, lm[24].y) - 0.03 && lm[i].y < 1 && lm[i].x > 0 && lm[i].x < 1).map((i) => ({ x: (1 - lm[i].x) * a, y: 1 - lm[i].y, s: sw * 0.5, open: null })); }
    for (const g of this.hands.see(l, t)) this.onHand?.(g); this.watch(this.hands.lost ? '' : 'hand', dt);
  }
  /** Everything the camera saw goes through here, and every move comes out of here. */
  tell(input) {
    for (const e of this.mover.see(input)) { const now = performance.now(), l = this.lm, i = e.side > 0 ? 16 : 15, h = this.hands.all.find((q) => (e.side > 0) === (q.x >= input.a / 2)) || this.hands.all[0], at = l && (l[i].visibility ?? 1) > 0.3 ? [(1 - l[i].x) * input.a, 1 - l[i].y] : h ? [h.x, h.y] : this.motion ? [this.motion.x, this.motion.y] : [input.a / 2, 0.5]; this.pow.push({ t: now, side: e.side, m: e.m, x: at[0], y: at[1] }); if (this.pow.length > 4) this.pow.shift(); (this.playing ? this.onHand : e.fix ? this.onFix : this.onMove)?.(e); }
  }
  /** The models' answer to one picture, for the move finder: see the agreement at the top. */
  report(d, now) { const a = this.video.videoWidth / this.video.videoHeight, I = { t: d.t, now, a }; if (d.lm !== undefined) I.body = d.lm ? this.skeleton(d.lm, d.wl) : null; if (d.hands !== undefined) I.hands = d.hands.map((h) => ({ x: (1 - h.px) * a, y: 1 - h.py, s: h.s, open: h.open })); if (d.face !== undefined) I.face = d.face && d.face.map((p) => ({ x: (1 - p.x) * a, y: 1 - p.y })); this.tell(I); return I; }
  /** Tell the motion eyes where the player is. */
  around(I, t) {
    { const f = I.face, b = I.body, l = f ? f : b ? [0, 11, 12].filter((i) => b[i].v > 0.3).map((i) => b[i]) : []; if (l.length) { const x = l.reduce((s, p) => s + p.x, 0) / l.length / I.a; if (x < 0.13 || x > 0.87) this.edgeT ||= performance.now(); else if (x > 0.17 && x < 0.83) this.edgeT = 0; } }
    const f = I.face, b = I.body; if (f) { const w = Math.max(Math.hypot(f[4].x - f[5].x, f[4].y - f[5].y), Math.hypot(f[0].x - f[1].x, f[0].y - f[1].y) * 2.2); return this.eyes.around.see((f[4].x + f[5].x) / 2, (f[0].y + f[2].y) / 2, w, I.a, t); }
    if (!b) return; const n = [11, 12].filter((i) => b[i].v > 0.3); if (!n.length) return; const w = Math.max(Math.hypot(b[7].x - b[8].x, b[7].y - b[8].y), Math.hypot(b[11].x - b[12].x, b[11].y - b[12].y) * 0.42), x = n.reduce((s, i) => s + b[i].x, 0) / n.length, y = n.reduce((s, i) => s + b[i].y, 0) / n.length; this.eyes.around.see(b[0].v > 0.3 ? b[0].x : x, b[0].v > 0.3 ? b[0].y : y + w * 1.3, w, I.a, t);
  }
  result(d) {
    let { lm, wl } = d; const { t, hands, only, play } = d, now = performance.now(); if (d.cost) this.cost = d.cost; if (!!play !== this.playing) return; this.lookAt = now; if (hands?.length || d.face || (lm && [0, 11, 12, 13, 14, 15, 16].some((i) => (lm[i].visibility ?? 1) > 0.5 && lm[i].x > 0 && lm[i].x < 1 && lm[i].y > 0 && lm[i].y < 1))) this.sawAt = now;
    if (d.more || !play || hands !== undefined) { const gap = t - (this.t || t - 66); if (gap > 0) this.fps += (1000 / cl(gap, 8, 2000) - this.fps) * cl(gap / 700, 0.03, 0.6); } const dt = cl((t - (this.t || t - 33)) / 1000, 0.008, 0.2);
    if (this.playing) { this.t = t; this.ok = false; this.lm = null; const I = this.report(d, now); this.around(I, t); this.watch(this.hands.aiming ? 'hand' : this.head.ok ? 'head' : '', dt); return; }
    if (this.bare) { this.t = t; return this.bareHands({ t, lm: lm || null, hands, only }, dt); } this.t = t; for (let i = 0; i < 3; i++) this.act[i] *= Math.exp(-dt / 0.3);
    if (this.mixed) { this.lm = lm || null; const I = this.report(d, now); this.around(I, t); if (hands) this.fists_.see(I.hands, t); const B = I.body, arm = B && [13, 14, 15, 16].some((i) => B[i].v > 0.3); this.watch(arm && (B[11].v > 0.3 || B[12].v > 0.3) ? 'body' : !this.fists_.lost ? 'hand' : B ? 'arm' : '', dt); if (!lm) { this.ok = false; return; } }
    else { if (!lm) { this.ok = false; this.lm = null; if (only && hands === undefined) return; this.watch(this.palm(t, hands) ? 'arm' : '', dt); return; } this.around({ a: this.video.videoWidth / this.video.videoHeight, body: this.skeleton(lm, wl) }, t); }
    this.F ||= Array.from({ length: 33 * 3 }, () => new Euro()); this.G ||= Array.from({ length: 66 }, () => new Euro(1.8, 1.2));
    const asp = this.video.videoWidth / this.video.videoHeight;
    // mirror view: x to the player's own right-hand side of the screen, y up, z towards the camera
    { const o = this.sorted(lm, wl, t, asp); lm = o[0]; wl = o[1]; }
    const W = wl.map((p, i) => [this.F[i * 3].f(-p.x, dt), this.F[i * 3 + 1].f(-p.y, dt), this.F[i * 3 + 2].f(-p.z * 0.65, dt)]);
    const I = lm.map((p, i) => [this.G[i * 2].f((1 - p.x) * asp, dt), this.G[i * 2 + 1].f(1 - p.y, dt)]); this.lm = lm;
    const sure = (lim, ...k) => k.every((i) => (lm[i].visibility ?? 1) > lim && lm[i].x > -0.02 && lm[i].x < 1.02 && lm[i].y > -0.02 && lm[i].y < 1.02), vis = (...k) => sure(0.5, ...k);
    const near = (i) => (lm[i].visibility ?? 1) > 0.35 && Math.abs(lm[i].x - 0.5) < 0.85 && Math.abs(lm[i].y - 0.5) < 0.85, top = near(11) || near(12), hips = vis(23, 24), sw = Math.hypot(I[11][0] - I[12][0], I[11][1] - I[12][1]) || 0.2;
    this.ok = sure(this.ok ? 0.3 : 0.5, 11, 12, 13, 14); this.fore = [vis(16), vis(15)]; const wrist = this.fore[0] || this.fore[1], free = top && (wrist || vis(13) || vis(14)), whole = this.ok && (hips || (sw < 0.4 * asp && wrist)), palm = !this.mixed && !wrist && this.palm(t, hands);
    if (!this.mixed) this.watch(whole ? 'body' : free || palm ? 'arm' : '', dt);
    const p = this.pose, dir = (o, a, b) => { const d = [0, 1, 2].map((k) => W[b][k] - W[a][k]), l = Math.hypot(...d) || 1; for (let k = 0; k < 3; k++) p[o + k] = d[k] / l; };
    if (top) {
      if (vis(14) || vis(16)) dir(0, 12, 14); if (vis(16)) dir(3, 14, 16); if (vis(13) || vis(15)) dir(6, 11, 13); if (vis(15)) dir(9, 13, 15);
      const legs = vis(25, 26) && hips; p[34] = legs ? 1 : 0; if (legs) { dir(12, 24, 26); dir(18, 23, 25); vis(28) ? dir(15, 26, 28) : dir(15, 24, 26); vis(27) ? dir(21, 25, 27) : dir(21, 23, 25); }
      const sx = (I[11][0] + I[12][0]) / 2, sy = (I[11][1] + I[12][1]) / 2;
      if (hips) { const hx = (I[23][0] + I[24][0]) / 2, hy = (I[23][1] + I[24][1]) / 2; p[24] = Math.atan2(sx - hx, Math.max(0.05, sy - hy)); } else p[24] *= 0.9;
      p[26] = cl((W[11][2] - W[12][2]) * 1.6, -0.7, 0.7) * 0.8;
      const er = I[8], el = I[7], ed = Math.hypot(er[0] - el[0], er[1] - el[1]) || 0.1; p[27] = -Math.atan2(er[1] - el[1], Math.abs(er[0] - el[0]) + 0.01); p[28] = cl(((I[0][0] - (er[0] + el[0]) / 2) / ed) * 1.3, -0.8, 0.8); p[29] = cl(((I[0][1] - (er[1] + el[1]) / 2) / ed + 0.25) * 0.8, -0.4, 0.4);
      this.topAt = t; this.midX = sx;
      // where you naturally stand is "centre"; it drifts slowly so nobody has to recalibrate
      this.base ||= { x: sx, y: sy, w: sw }; const q = this.base, k = Math.min(1, dt * 0.25); q.x += (sx - q.x) * k * 0.6; q.y += (sy - q.y) * k; q.w += (sw - q.w) * k;
      p[30] = cl((sx - q.x) / q.w * 0.7, -1, 1); const h = (sy - q.y) / q.w; p[31] = cl(Math.abs(h) < 0.12 ? 0 : (h - Math.sign(h) * 0.12) * 1.3, -1, 1);
      if (hands) for (const [k2, wr] of [[32, 16], [33, 15]]) { let b = null, bd = 0.22; for (const h2 of hands) { const d = Math.hypot(h2.x - lm[wr].x, h2.y - lm[wr].y); if (d < bd) { bd = d; b = h2; } } p[k2] = !b ? 0 : b.open > 1.62 ? 2 : b.open < 1.2 ? 1 : 0; }
      // The ruler: how wide these shoulders are when they face the camera. Turned sideways they look narrow, so the back and the head measure too, and the longest one counts for a while
      const S = Math.max(sw, sure(0.3, 23, 24) ? Math.hypot(sx - (I[23][0] + I[24][0]) / 2, sy - (I[23][1] + I[24][1]) / 2) * 0.68 : 0, sure(0.5, 7, 8) ? ed * 2.3 : 0, sure(0.5, 0) ? (I[0][1] - sy) * 1.45 : 0, 0.03), U = (this.U = this.U ? this.U + (S - this.U) * Math.min(1, dt * (S > this.U ? 8 : 0.4)) : S);
      if (!this.mixed) this.arms(lm, I, sx, sy, U, t, dt, sure); // a fight has its own finder
    }
  }
  /** Left and right wrist sometimes change places for a picture and then slide back. Nobody swung: until they are back they stay where they were. */
  sorted(lm, wl, t, asp) {
    const U = this.U || 0.3, at = (k) => [lm[k].x * asp / U, lm[k].y / U], a = at(16), b = at(15), d = (c, o) => Math.hypot(c[0] - o[0], c[1] - o[1]), Q = this.pairs, K = Q && t - Q.t < 260 ? Q : null, st = K ? d(a, K.a) + d(b, K.b) : 0;
    if (K && st > (K.swap ? 0.2 : 0.6) && (d(a, K.b) + d(b, K.a) < st * 0.4 || (K.swap && Math.hypot(a[0] + b[0] - K.a[0] - K.b[0], a[1] + b[1] - K.a[1] - K.b[1]) < st * 0.3))) { K.swap = true; lm = [...lm]; wl = [...wl]; for (const k of [0, 1]) { lm[15 + k] = K.lm[k]; wl[15 + k] = K.wl[k]; } return [lm, wl]; }
    this.pairs = { t, a, b, lm: [lm[15], lm[16]], wl: [wl[15], wl[16]] }; return [lm, wl];
  }
  /**
   * Swings, for tennis (and how much each arm is moving, for dance). Each arm on its own, so half a body is enough: the wrist, or the elbow (it goes slower) if the wrist cannot be seen, compared over the last tenths of a second and not over a number of pictures.
   * onWind({ side, t }) comes with the first quick picture: a swing has begun, wind up. onSwing({ side, vx, vy, v, t, from, f?, raise? }) follows one or two pictures later with direction and strength; t is when the hand was fastest, that is when it hits, from is when it began, camera delay not taken off.
   * raise: only a hand that came up from below to where it waits. It may still be all there is, so it is told, but the real swing is probably yet to come.
   */
  arms(lm, I, sx, sy, U, t, dt, sure) {
    [[16, 14], [15, 13]].forEach(([wr, el], s) => {
      const A = ((this.arms_ ||= [])[s] ||= { log: { [wr]: [], [el]: [] }, jit: { [wr]: 0.5, [el]: 0.5 } }), at = (i) => { const l = lm[i], twin = i === wr && Math.hypot(l.x - lm[31 - wr].x, l.y - lm[31 - wr].y) < 0.035 && (l.visibility ?? 1) <= (lm[31 - wr].visibility ?? 1), L = A.log[i], o = l.x < 0 || l.x > 1 || l.y < 0 || l.y > (i === wr ? (L.some((q) => q.up && t - q.t < 260) ? 1.02 : 0.96) : 1); if (twin) return null; /* a hand resting on the table, or one that the model has put on top of the other, only seems to move. A hand that comes down from above is followed to the very edge: a chop ends there */ if (L.length && t - L.at(-1).t > 260) L.length = 0; if (!o && !sure(0.3, i)) return null; const q = { t, x: (I[i][0] - sx) / U, y: (I[i][1] - sy) / U, in: !o, up: !o && l.y < 0.96 }; L.push(q); while (t - L[0].t > 260) L.shift(); return q; }; // outside the picture the model still guesses: good enough for where a swing came from
      const a = at(wr), b = at(el), j = a?.in && A.log[wr].length > 1 ? wr : b?.in && A.log[el].length > 1 ? el : 0; if (a?.in) this.wristAt = t; A.far = 0;
      { const w = this.arc, Z = this.lastSw; if (w?.s === s && w.j === wr && !a?.in) { this.arc = null; const one = this.whose(s, w, t); if (one !== null) A.log[wr].length = 0; if (one) this.swung({ side: s ? -1 : 1, vx: w.b.x, vy: w.b.y * 0.85, v: Math.max(5.2, w.v), t: w.top, from: w.b.t, more: one === 'more', raise: one === 'raise' }); if (one !== null) return; } } // it swung right out of the picture
      if (a && !a.in && !this.arc && t > this.cool[s] && (lm[wr].visibility ?? 1) > 0.5) { const h = A.log[wr].findLast((o) => o.up), T = h && (t - h.t) / 1000, x = h && (a.x - h.x), y = h && (a.y - h.y), d = h && Math.hypot(x, y), v = h && d / Math.max(0.038, T); if (h && y < -0.7 * d && d > ARC.far && v > (this.pace_?.v || 8) * ARC.chop) { const w = { v, b: { d, x, y, t: h.t } }, one = this.whose(s, w, t), top = (h.t + t) / 2, side = s ? -1 : 1; A.log[wr].length = 0; if (one) { this.onWind?.({ side, t: top, from: h.t }); this.swung({ side, vx: x, vy: y * 0.85, v: Math.max(5.2, v), t: top, from: h.t, more: one === 'more' }); } return; } } // a chop so quick that it was gone within one picture
      if (!j) return; const L = A.log[j], q = L.at(-1), p = L.findLast((o) => t - o.t >= 38) || L[0], m = j === el ? 1.6 : 1, v = Math.hypot(q.x - p.x, q.y - p.y) / Math.max(0.038, (t - p.t) / 1000) * m, N = A.jit[j]; this.act[s] = Math.max(this.act[s], v * (N > 1.6 ? 1.2 / N : 1)); // N: how much this joint trembles by itself, in bad light a lot
      A.jit[j] = cl(N + (v > N ? 0.8 : -0.2) * Math.max(0.03, N * 0.07), 0.15, 5); let best = null; for (const o of L) { const T = (t - o.t) / 1000; if (T < 0.03) continue; const x = (q.x - o.x) * m, y = (q.y - o.y) * m, d = Math.hypot(x, y), r = d / T; A.far = Math.max(A.far, d); if (!best || d > best.d * 1.08) best = { d, r, x, y, t: o.t, low: !o.up || o.y < -0.95, y1: q.y }; } if (!best) return;
      const w = this.arc?.s === s ? this.arc : null, Z = this.lastSw, least = 0.3 + Math.min(0.4, Math.max(0, N - 0.9) * 0.2), need = Math.max(1.75, Math.min(N * 1.35, (this.pace_?.v || 99) * 0.6)) /* whoever waves without a pause seems to tremble: what is nearly as quick as their own swings is a swing all the same */, turned = Z && t - Z.t > 60 && (best.x * Z.vx + best.y * Z.vy < 0.35 * best.d * Math.hypot(Z.vx, Z.vy) || (Z.side === (s ? -1 : 1) && best.r > Z.v * 1.35)); // first the arm goes back, then the real swing comes: that one counts at once
      if (w) { if (v > w.v) w.top = (t + p.t) / 2; w.v = Math.max(w.v, v); if (best.d > w.b.d) w.b = best; if (t - w.at < 45 && v > w.v * 0.5) return; const one = this.whose(s, w, t); if (one === 'raise' && v > w.v * 0.5 && t - w.at < 200) return; /* still on its way: it may yet become a lob */ if (one === null) { if (t - w.at > 260) { this.arc = null; L.splice(0, L.length - 1); } return; } this.arc = null; if (one === '') { L.splice(0, L.length - 1); return; } const h = L.findLast((o) => o.t <= (w.b.t + t) / 2) || L[0], hx = (q.x - h.x) * m, hy = (q.y - h.y) * m, late = Math.hypot(hx, hy) > w.b.d * 0.35; /* where it goes is decided in its second half */ this.swung({ side: s ? -1 : 1, vx: late ? hx : w.b.x, vy: (late ? hy : w.b.y) * 0.85, v: Math.max(5.2, w.v), t: w.top, from: w.b.t, more: one === 'more', raise: one === 'raise' }); L.splice(0, L.length - 1); return; }
      if (this.arc && t - this.arc.at > 300) this.arc = null; if (!this.arc && best.d > least && best.r > need && (t > this.cool[s] || turned)) { this.arc = { s, j, at: t, v, top: (t + p.t) / 2, b: best, more: turned && t - Z.t < 600 && Z.side === (s ? -1 : 1) }; /* more: the same arm, straight after going back, and faster: this is the real swing, the one before was only the winding up. The way home is slower */ this.onWind?.({ side: s ? -1 : 1, t: this.arc.top, from: best.t }); }
    });
  }
  /**
   * One swing is one arc of one arm. Is this quick stretch a new one ('new'), the stronger piece of the same one ('more': it takes the place of what was just told, because that was only the arm going back, or the other arm helping), nothing ('': the way back, or the arm that keeps the balance), only a hand being raised ('raise'), or not clear yet (null)?
   * How strong this player swings is learned as they play; a hand that wanders about at a fraction of it does not swing.
   */
  whose(s, w, t) {
    const P = this.pace_ ||= { v: 0, one: null }, O = P.one, K = ARC, x = w.b.x, y = w.b.y; if (w.b.d < K.far || w.v < Math.min(K.most, P.v * K.part)) return null; const since = O ? t - O.t : 1e9, back = O && O.s === s && x * O.x + y * O.y < 0, usual = P.v || 8; let is = 'new';
    if (since < K.same) is = w.v > O.v * (O.s === s ? K.more : 1) ? 'more' : ''; else if (back && since < K.back && w.v < O.v * K.weak) is = ''; else if (O && O.s !== s && since < K.other && w.v < O.v * 0.6) is = ''; if (is === 'new' && w.b.low && y > 0.5 * w.b.d && w.b.y1 < K.wait && w.v < usual * K.lift) return 'raise'; P.v = P.v ? P.v + (w.v - P.v) * (w.v > P.v ? 0.5 : 0.12) : w.v;
    if (is) P.one = { t, s, v: w.v, x, y }; return is;
  }
  /** A pause for each hand on its own: what the balancing arm does never costs the real swing. */
  swung(e) { if (e.raise) { this.gust = null; this.onSwing?.(e); return; } this.lastSw = e; this.swAt = this.pt; if (e.f === undefined) this.cool[e.side > 0 ? 0 : 1] = this.t + 250; else this.cool.fill(this.t + 250); this.hand.cool = Math.max(this.hand.cool, this.t + 250); this.gust = null; this.onSwing?.(e); }
  /**
   * Dance and tennis: the hand that swings is often too quick or too blurred for the models, or leaves the picture. A big wave seen by the motion eyes is a swing if the models see no wrist, or see one that has begun to move and then lose the thread.
   * If they do see the hand and it rests, it was the body that moved.
   */
  sweep(o, t) {
    const q = this.quiet ?? 0.02, big = o.amount > Math.max(0.05, q * 3); this.quiet = cl(q + (o.amount > q ? 0.9 : -0.1) * Math.max(0.0012, q * 0.05), 0.002, 0.25); if (big) { const g = (this.gust ||= { n: 0, x: 0, y: 0, a: 0, t }); g.n++; g.x += o.dx; g.y += o.dy; if (o.amount > g.a) { g.a = o.amount; g.top = t; } g.end = t; } else if (this.gust && t - this.gust.end > 260) this.gust = null;
    const g = this.gust; if (!g || g.done || g.n < 2 || this.arc || t < Math.max(...this.cool, this.hand.cool)) return; const hid = t - (this.wristAt ?? -1e9) > 180, moved = (this.arms_ || []).some((A) => A.far > 0.16); if (!hid && (!moved || t - g.t < 170)) return; /* the models may still find it */ const l = Math.hypot(g.x, g.y); if (l < 0.025) return;
    g.done = true; const e = { side: g.x < 0 ? -1 : 1, vx: g.x / l, vy: g.y / l, v: cl(1.6 + g.a * 6, 1.6, 3.4), f: cl(0.25 + g.a * 5, 0.3, 0.8), t: g.top, from: g.t }; this.onWind?.(e); this.swung(e); this.gust = g;
  }
  /** Self-only preview: a doodle skeleton, drawn on this device for this player. */
  draw(cv, showVideo) {
    if (this.playing) return this.drawPlay(cv, showVideo); const tall = cv.clientHeight > cv.clientWidth; if (cv.dataset.fit !== `b${tall}`) { cv.width = tall ? 190 : 240; cv.height = tall ? 240 : 180; cv.dataset.fit = `b${tall}`; }
    const g = cv.getContext('2d'), w = cv.width, h = cv.height; g.save(); g.fillStyle = '#26202f'; g.fillRect(0, 0, w, h); g.translate(w, 0); g.scale(-1, 1);
    const v = this.video; if (!v?.videoWidth) { g.restore(); return; } const s = Math.max(w / v.videoWidth, h / v.videoHeight), vw = v.videoWidth * s, vh = v.videoHeight * s, ox = (w - vw) / 2, oy = (h - vh) / 2;
    if (showVideo) { g.globalAlpha = 0.55; g.drawImage(v, ox, oy, vw, vh); g.globalAlpha = 1; }
    if (this.bare || (this.mixed && !(this.lm && this.fore[0] && this.fore[1]))) for (const q of this.hands.all) { g.fillStyle = q.fist ? '#ff6f59' : '#4be08c'; g.beginPath(); g.arc(ox + (1 - q.x / (v.videoWidth / v.videoHeight)) * vw, oy + (1 - q.y) * vh, w * (q.fist ? 0.075 : 0.11), 0, 7); g.fill(); }
    { const H = this.hand; if (H.p && this.see === 'arm') { g.fillStyle = '#4be08c'; g.beginPath(); g.arc(ox + (1 - H.p[0] / (v.videoWidth / v.videoHeight)) * vw, oy + (1 - H.p[1]) * vh, w * 0.08, 0, 7); g.fill(); } }
    const l = this.lm; if (l) { g.lineCap = 'round'; g.lineWidth = w * 0.028; const P = (i) => [ox + l[i].x * vw, oy + l[i].y * vh]; for (const [c, ...k] of [['#ffd23f', 11, 12, 24, 23, 11], ['#ff6f59', 12, 14, 16], ['#2fd6c3', 11, 13, 15], ['#fff3dc', 24, 26, 28], ['#fff3dc', 23, 25, 27]]) { g.strokeStyle = c; g.beginPath(); k.filter((i) => (l[i].visibility ?? 1) > 0.4).forEach((i, n) => g[n ? 'lineTo' : 'moveTo'](...P(i))); g.stroke(); } const [x, y] = P(0); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, y, w * 0.05, 0, 7); g.fill(); }
    g.restore(); this.flash(g, w, h, ox, oy, vw, vh);
  }
  /** Nobody there: a dotted outline of where to be. Blocking: a blue shield. A move that counted: a flash where it happened, and an arrow for what it was. */
  flash(g, w, h, ox, oy, vw, vh) {
    const now = performance.now(), u = Math.min(w, h), v = this.video, a = v.videoWidth / v.videoHeight; g.save(); g.lineCap = g.lineJoin = 'round';
    if (now - this.sawAt > 500) { g.globalAlpha = 0.45 + 0.3 * Math.sin(now / 260); g.setLineDash([u * 0.07, u * 0.08]); g.lineWidth = u * 0.035; g.strokeStyle = '#fff3dc'; g.beginPath(); g.arc(w / 2, h * 0.36, u * 0.16, 0, 7); g.stroke(); g.beginPath(); g.arc(w / 2, h * 1.02, u * 0.38, 3.3, 6.12); g.stroke(); g.restore(); return; }
    if (this.mixed && this.mover.guard) { const x = w / 2, y = h * 0.5, r = u * 0.34; g.globalAlpha = 0.9; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.8, y - r * 0.62); g.lineTo(x + r * 0.8, y); g.quadraticCurveTo(x + r * 0.7, y + r * 0.7, x, y + r); g.quadraticCurveTo(x - r * 0.7, y + r * 0.7, x - r * 0.8, y); g.lineTo(x - r * 0.8, y - r * 0.62); g.closePath(); g.lineWidth = u * 0.09; g.strokeStyle = '#26202f'; g.stroke(); g.lineWidth = u * 0.05; g.strokeStyle = '#4fb4ff'; g.stroke(); }
    const p = this.pow.at(-1), k = p ? 1 - (now - p.t) / 480 : 0; if (k > 0) {
      const x = cl(ox + p.x / a * vw, u * 0.2, w - u * 0.2), y = cl(oy + (1 - p.y) * vh, u * 0.2, h - u * 0.2), q = Math.min(1, k * 1.6); g.globalAlpha = q; g.fillStyle = '#ffd21f'; g.strokeStyle = '#26202f'; g.lineWidth = u * 0.03; g.beginPath(); for (let i = 0; i < 16; i++) { const e = i * Math.PI / 8 + 0.2, l = u * (i % 2 ? 0.18 : 0.33) * (1.25 - k * 0.35); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(e) * l, y + Math.sin(e) * l); } g.closePath(); g.fill(); g.stroke();
      const s = p.side || 1, d = { upper: [0, -1], high: [0, -1], jump: [0, -1], final: [0, -1], duck: [0, 1], step: [s, 0], hook: [-s, 0], kick: [s * 0.7, -0.7], knee: [s * 0.3, -0.95] }[p.m]; g.lineWidth = u * 0.065; if (d) { const l = u * 0.14, X = x + d[0] * l, Y = y + d[1] * l, n = [-d[1], d[0]], b = u * 0.1; g.beginPath(); g.moveTo(x - d[0] * l, y - d[1] * l); g.lineTo(X, Y); g.moveTo(X - (d[0] - n[0]) * b, Y - (d[1] - n[1]) * b); g.lineTo(X, Y); g.lineTo(X - (d[0] + n[0]) * b, Y - (d[1] + n[1]) * b); g.stroke(); } else { g.beginPath(); g.arc(x, y, u * 0.065, 0, 7); g.fillStyle = '#ff6f59'; g.fill(); g.stroke(); }
    } g.restore();
  }
  /** Zombies and blast: just what is seen, and what it does. A little face with an arrow for where it takes you, a dot for each hand; both light up when they do something. */
  drawPlay(cv, showVideo) {
    const cw = cv.clientWidth, ch = cv.clientHeight; if (cw && ch) { const W = Math.round(cw * 2), H = Math.round(ch * 2); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.dataset.fit = 'p'; } }
    const g = cv.getContext('2d'), w = cv.width, h = cv.height, u = Math.min(w, h), now = performance.now(), D = this.head, H = this.mover.hands, v = this.video, a = v?.videoWidth ? v.videoWidth / v.videoHeight : 4 / 3, k = Math.max(w / a, h), X = (x) => w / 2 + (x - a / 2) * k, Y = (y) => h / 2 - (y - 0.5) * k, INK = '#26202f', dot = (x, y, r, c, line = 0) => { g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, 7); g.fillStyle = c; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } };
    g.save(); g.fillStyle = '#3a3147'; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round'; if (showVideo && v?.videoWidth) { g.globalAlpha = 0.5; g.translate(w, 0); g.scale(-1, 1); g.drawImage(v, (w - a * k) / 2, (h - k) / 2, a * k, k); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; }
    const f = D.ok ? D.face : null, hands = H.all.filter((m) => m.up && now - m.at < 400), pulse = 0.5 + 0.5 * Math.sin(now / 260);
    if (!f && !hands.length) { g.globalAlpha = 0.3 + 0.3 * pulse; g.setLineDash([u * 0.06, u * 0.08]); g.lineWidth = u * 0.035; g.strokeStyle = '#fff3dc'; g.beginPath(); g.arc(w / 2, h * 0.45, u * 0.2, 0, 7); g.stroke(); g.beginPath(); g.arc(w / 2 + u * 0.36, h * 0.66, u * 0.09, 0, 7); g.stroke(); g.restore(); return; } // nobody there: this is where you go
    if (H.both && hands.length > 1) { g.globalAlpha = 0.5 + 0.4 * pulse; g.lineWidth = u * 0.05; g.strokeStyle = '#ffd23f'; g.beginPath(); hands.forEach((m, i) => g[i ? 'lineTo' : 'moveTo'](X(m.x), Y(m.y))); g.stroke(); g.globalAlpha = 1; }
    if (f) {
      const r = cl(f.s * 13 * k, u * 0.18, u * 0.27), x = cl(X(f.x), r * 1.5, w - r * 1.5), y = cl(Y(f.y), r * 1.5, h - r * 1.5), on = Math.max(Math.abs(D.turn), Math.abs(D.lean), Math.abs(D.nod) * 0.7), c = on > 0.02 ? '#ffd23f' : '#cfc4d8', R = D.raw, ex = cl(R.yaw / 26, -1, 1) * r * 0.42, ey = -cl(R.pitch / 26, -1, 1) * r * 0.36;
      if (on > 0.02) { g.globalAlpha = 0.28; dot(x, y, r * 1.35, '#ffd23f'); g.globalAlpha = 1; } dot(x, y, r, c, u * 0.022); for (const s of [-1, 1]) dot(x + ex + s * r * 0.34, y + ey - r * 0.08, r * 0.13, INK); g.lineWidth = r * 0.12; g.strokeStyle = INK; g.beginPath(); g.arc(x + ex, y + ey + r * 0.16, r * 0.26, 0.35, 2.79); g.stroke();
      // the arrow: sideways turns, up walks, down backs off
      const ax = D.turn, ay = D.lean, l = Math.hypot(ax, ay); if (l > 0.03) { const p = [ax / l, -ay / l], n = [-p[1], p[0]], s = r * 1.3, e = s + r * (0.25 + 0.55 * Math.min(1, l)), tip = [x + p[0] * (e + r * 0.62), y + p[1] * (e + r * 0.62)], at = (q, o) => [x + p[0] * q + n[0] * o, y + p[1] * q + n[1] * o], path = () => { g.beginPath(); g.moveTo(...at(s, r * 0.26)); g.lineTo(...at(e, r * 0.26)); g.lineTo(...at(e, r * 0.62)); g.lineTo(...tip); g.lineTo(...at(e, -r * 0.62)); g.lineTo(...at(e, -r * 0.26)); g.lineTo(...at(s, -r * 0.26)); g.closePath(); };
        const over = Math.max(0, tip[0] - w + u * 0.05, u * 0.05 - tip[0]), up = Math.max(0, tip[1] - h + u * 0.05, u * 0.05 - tip[1]); g.save(); g.translate(-Math.sign(p[0]) * over, -Math.sign(p[1]) * up); path(); g.fillStyle = '#4be08c'; g.fill(); g.lineWidth = u * 0.022; g.strokeStyle = INK; g.stroke(); g.restore(); }
    }
    for (const m of hands) {
      const x = cl(X(m.x), u * 0.15, w - u * 0.15), y = cl(Y(m.y), u * 0.15, h - u * 0.15), pw = this.pow.findLast((p) => p.side === m.side), hit = pw && now - pw.t < 420 ? 1 - (now - pw.t) / 420 : 0, lead = m === H.lead, r = u * (lead ? 0.115 : 0.09) * (1 + hit * 0.7), c = H.both ? '#ffd23f' : hit ? '#ff6f59' : lead ? '#4be08c' : '#cfc4d8';
      if (hit) { g.lineWidth = u * 0.035 * hit; g.strokeStyle = '#ff6f59'; g.beginPath(); g.arc(x, y, r + u * 0.17 * (1 - hit), 0, 7); g.stroke(); } else if (lead || H.both) { g.globalAlpha = 0.28; dot(x, y, r * 1.6, c); g.globalAlpha = 1; } dot(x, y, r, c, u * 0.022);
    }
    g.restore();
  }
}

