// Songs and effects come from public/audio (made by tools/sound.mjs with ElevenLabs). Anything missing there is synthesised live instead.
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const SC = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10] };
const seq = (s) => s.trim().split(/\s+/).map((x) => (x === '.' ? null : x === '-' ? '-' : +x));
const TRACKS = {
  peach: { bpm: 116, root: 53, scale: 'maj', prog: [[3, 5, 7, 9], [2, 4, 6, 8], [1, 3, 5, 7], [4, 6, 8, 10]], bass: 'O . o O . o O . O . o O . O o .', kick: 'x...x...x...x...', clap: '....x.......x..x', hat: 'x.o.x.oxx.o.x.oo', swing: 0.12, leadType: 'square',
    lead: seq('4 . . 4 . 5 . 4 . 2 . . 0 . 2 .  4 . . 4 . 5 . 7 . . 6 . 4 . . .  5 . . 5 . 7 . 5 . 4 . . 2 . 4 .  8 . 7 . 6 . 4 . 6 . . 4 . 2 . .'),
    hook: seq('7 . 7 . 9 . 7 . . 6 . 4 . 6 7 .  6 . 6 . 8 . 6 . . 4 . 2 . 4 6 .  5 . 5 . 7 . 9 . . 11 . 9 . 7 5 .  8 - . 8 . 9 10 . 11 - - . 9 . 8 .') },
  moon: { bpm: 124, root: 57, scale: 'min', prog: [[0, 2, 4, 6], [5, 7, 9, 11], [2, 4, 6, 8], [6, 8, 10, 12]], bass: '. . O . . . O . . . O . . o O o', kick: 'x...x...x...x...', clap: '....x.......x...', hat: '..x...x...x...xo', swing: 0, leadType: 'triangle',
    lead: seq('7 - - . 4 . 6 . 7 - . . 9 . 7 .  9 - - . 7 . 4 . 5 - . . . . . .  6 - - . 4 . 2 . 4 - . . 6 . 4 .  8 - - . 6 . 5 . 6 - - - . . . .'),
    hook: seq('11 . 9 . 7 . 9 . 11 . 9 . 7 . 4 .  12 . 11 . 9 . 11 . 12 . 9 . 7 . 5 .  11 . 9 . 8 . 9 . 11 . 13 . 11 . 9 .  13 - . 12 - . 11 - 10 . 8 . 6 . 8 .') },
  sauce: { bpm: 104, root: 55, scale: 'dor', prog: [[0, 2, 4, 6], [0, 2, 4, 7], [3, 5, 7, 9], [4, 6, 8, 10]], bass: 'O . . O . . O . O . . O . o O .', kick: 'x...x...x...x...', clap: '...x..x....x..x.', hat: 'x.xox.xox.xox.xx', swing: 0.06, leadType: 'sawtooth',
    lead: seq('0 . 0 2 . 4 . . 4 . 2 . 0 . . .  0 . 0 2 . 4 . 6 . 4 . . 2 . . .  3 . 3 5 . 7 . . 7 . 5 . 3 . . .  4 . 4 6 . 8 . 6 . 4 . 3 . 2 . .'),
    hook: seq('7 . . 7 . . 9 . 7 . 6 . 4 . 6 .  7 . . 7 . . 9 . 11 . 9 . 7 . . .  10 . . 10 . . 12 . 10 . 9 . 7 . 9 .  8 . . 8 . 9 . 11 . . 8 . 6 . 4 .') },
};
for (const [id, bpm, root, scale, from] of [['mango', 106, 50, 'min', 'sauce'], ['bubble', 126, 52, 'maj', 'peach'], ['sunny', 112, 55, 'maj', 'peach'], ['potato', 98, 57, 'min', 'sauce'], ['sock', 102, 48, 'min', 'sauce'], ['neon', 120, 53, 'min', 'moon'], ['pixel', 128, 48, 'maj', 'peach'], ['coconut', 110, 50, 'maj', 'sauce'], ['chai', 118, 52, 'min', 'moon'], ['glow', 130, 57, 'min', 'moon'], ['barn', 116, 55, 'maj', 'peach'], ['goat', 122, 50, 'min', 'sauce'], ['twist', 120, 57, 'maj', 'peach'], ['banana', 128, 53, 'min', 'sauce'], ['lantern', 112, 52, 'maj', 'moon']]) TRACKS[id] = { ...TRACKS[from], bpm, root, scale };
TRACKS.lounge = { ...TRACKS.peach, bpm: 96, swing: 0.18 };
TRACKS.court = { ...TRACKS.peach, bpm: 122, root: 55 };
TRACKS.fright = { ...TRACKS.moon, bpm: 126, root: 52 }; TRACKS.ring = { ...TRACKS.sauce, bpm: 100, root: 50 };
const LAYERS = { // which instruments play in each part of a song
  intro: 'hat chord', groove: 'kick clap hat bass chord lead', build: 'roll clap chord arp rise', drop: 'kick clap hat bass chord hook arp', solo0: 'kick clap hat bass wah', solo1: 'kick clap hat bass wah chord', final: 'kick clap hat bass chord hook arp', end: 'chord',
  lounge: 'softkick hat bass chord', court: 'kick clap hat bass chord',
};
TRACKS.tinsel = { ...TRACKS.peach, bpm: 120, swing: 0.18 }; // only while its recording is missing
import { sectionAt } from '../shared/songs.js';
import { XMAS } from './xmas.js';
import { oops } from './oops.js';

/** The Christmas sounds in the list, effects before the tune. They sit with the songs because a song has its own file and comes only when asked for: outside Christmas nobody downloads them. */
export const festive = (man) => Object.keys(man?.songs || {}).filter((k) => man.songs[k].xmas).sort((a, b) => man.songs[a].loop - man.songs[b].loop);
/** What each piece of music says about the game being played. Any song at all means dancing. */
const GAME_OF = { lounge: 'menu', court: 'tennis', fright: 'arena', ring: 'fight' };
/**
 * Which sound to get ready next: anything somebody just asked for and missed, then the menu, then the game being played, then sounds no game is known to use.
 * Sounds that belong to another game wait until that game is chosen. `have` holds what is ready or on its way. Pure, so the order can be tested.
 */
export function nextSound(man, have, { game = '', missed = [], all = true } = {}) {
  const need = man.need || {}, first = [...missed, ...(need.menu || []), ...(need[game] || [])]; for (const k of first) if (man.fx[k] && !have.has(k)) return k;
  if (!all) return undefined; const spoken = new Set(Object.values(need).flat()); return Object.keys(man.fx).find((k) => !have.has(k) && !spoken.has(k));
}
const soon = (fn) => (globalThis.requestIdleCallback ? requestIdleCallback(fn, { timeout: 1200 }) : setTimeout(fn, 60)), browser = typeof document !== 'undefined';

export class Audio {
  constructor() { this.songs = {}; this.shots = {}; this.have = new Set(); this.missed = []; this.packs = new Map(); this.tries = {}; this.busy = 0; this.later = new Map(); this.want = 'menu'; this.on = false; this.playing = null; this.kickT = -9; this.bands = new Float32Array(16); this.vol = 1; if (browser) setTimeout(() => this.prime(), 700);
    // A sound is never worth a stopped game: whatever goes wrong in here is told (src/oops.js) and stays in here. levels() and kickNow() are asked for every picture.
    for (const k of ['unlock', 'setVolume', 'need', 'more', 'play', 'attach', 'stop', 'tick', 'flinch', 'say', 'fx', 'toy', 'hush', 'mood', 'levels', 'kickNow']) { const f = this[k]; this[k] = (...a) => { try { return f.apply(this, a); } catch (e) { oops(e); return k === 'levels' ? this.bands : k === 'kickNow' ? 0 : undefined; } }; }
    for (const k of ['say', 'fx', 'toy']) { const f = this[k]; this[k] = (...a) => (this.asleep ? undefined : f(...a)); }
  }
  /** No loudspeaker for more than a second after a tap: a phone call, or a browser that does not let us. Sounds asked for now would all come at once later, so they are left out. */
  get asleep() { return this.on && this.c.state !== 'running' && performance.now() - this.tapped > 1000; }
  /** From a tap or a key. Only when the whole machine stands are we `on`: a browser that has none, or gives us none (three tries), simply plays without sound. */
  unlock() {
    this.tapped = performance.now(); if (this.on) { this.c.resume()?.catch?.(() => {}); return; } const Machine = globalThis.AudioContext || globalThis.webkitAudioContext; if (!Machine || this.tried > 2) return; this.tried = (this.tried || 0) + 1; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; /* iPhone: play even on silent */ } catch {} const c = this.c = new Machine();
    const g = (v, to) => { const x = c.createGain(); x.gain.value = v; x.connect(to); return x; };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = 0.003; lim.release.value = 0.12; lim.connect(c.destination); this.an = c.createAnalyser(); this.an.fftSize = 256; this.an.smoothingTimeConstant = 0.72; this.fft = new Uint8Array(128); lim.connect(this.an);
    this.out = g(0.8 * this.vol, lim); this.swell = g(1, this.out); this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 20000; this.tone.Q.value = 0.4; this.tone.connect(this.swell); this.music = g(0.62, this.tone); this.sfx = g(0.8, this.out); this.duck = g(1, this.music); this.drums = g(1, this.music);
    const ir = c.createBuffer(2, c.sampleRate * 1.8, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
    this.rev = c.createConvolver(); this.rev.buffer = ir; this.rev.connect(g(0.32, this.music)); this.dly = c.createDelay(1); const fb = g(0.36, this.dly); this.dly.connect(fb); this.dly.connect(g(0.5, this.duck));
    const nb = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.on = true; setInterval(() => this.tick(), 25); this.library().then(() => this.more());
  }
  /** The list of sounds. Fetched once, before the first tap if the page is ready early. */
  library() {
    return (this.files ||= (async () => { try { const r = await fetch((browser && document.querySelector('meta[name=sounds]')?.content) || '/audio/manifest.json', { priority: 'low' }); if (!r.ok || !r.headers.get('content-type')?.includes('json')) return null; return (this.man = await r.json()); } catch { this.files = null; return null; } })());
  }
  /** Before anyone has tapped: the menu's own sounds and its music come in quietly, so the very first tap already sounds right. Browsers let us unpack sound before a tap, just not play it. */
  async prime() { if (navigator.connection?.saveData) return; if (await this.library()) { this.more(); while (this.busy) await new Promise((ok) => setTimeout(ok, 100)); if (!this.off?.()) this.load('lounge'); } }
  /** Unpacking happens on the browser's own audio thread, at the rate the files were made in. */
  decode(b) { try { this.oc ||= new OfflineAudioContext(2, 1, 44100); } catch { this.oc = this.c; } if (!this.oc) throw new Error('no audio yet'); return this.oc.decodeAudioData(b); }
  /** Is this a fast line, by what has come so far (4 Mbit/s and more, with the waiting counted in)? Then the music of the town is here in half a second at most and need not make room for anybody. */
  get quick() { return this.pace > 500 && !navigator.connection?.saveData; }
  /** later: the name of something nobody waits for yet. `clear` can stop it on its way. */
  async get(url, low, later) { const c = later && new AbortController(), t = performance.now(); if (c) this.later.set(later, c); try { const b = await this.fetch(url, low, c?.signal); this.pace = Math.max(this.pace || 0, b.byteLength / Math.max(1, performance.now() - t)); return b; } finally { if (c && this.later.get(later) === c) this.later.delete(later); } }
  async fetch(url, low, signal) { for (let i = 0; ; i++) { try { const r = await fetch(url, { priority: low ? 'low' : 'high', signal }); if (!r.ok) throw new Error(r.status); return await r.arrayBuffer(); } catch (e) { if (i > 1 || signal?.aborted) throw e; await new Promise((ok) => setTimeout(ok, 400 * 3 ** i)); } } }
  /**
   * A game has been picked, and `id` is its music: whatever is on its way but only for later stops, and comes again when there is time.
   * On a thin line a megabyte of music for the town, or for another game, stands in front of the game itself: the lesson, the line to the match server and the first ball all came seconds late.
   */
  clear(id) { const m = this.man, used = new Set((m?.need?.[GAME_OF[id] || 'dance'] || []).map((k) => m.fx[k]?.pack)); for (const [k, c] of [...this.later]) if (k !== id && !used.has(k) && !(k === 'lounge' && this.quick)) { this.later.delete(k); delete this.songs[k]; this.packs.delete(k); c.abort(); } this.recheck(); }
  /** Look again in a while whether there is time now. */
  recheck() { this.T ||= setTimeout(() => { this.T = 0; this.more(); }, 3000); }
  /** One short sound, cut out of its pack (or, while developing, from its own file). */
  async raw(k) { const x = this.man.fx[k]; return this.man.packs?.[x.pack] ? (await this.pack(x.pack)).slice(x.at, x.at + x.len) : this.get(`/audio/${k}.mp3`, true); }
  /** Christmas: once the town is up and its own sounds are in, the bells and snowballs come over one by one, then the tune. It takes over from the usual one by itself. */
  async xmas() {
    if (!XMAS || this.elf || !this.on || navigator.connection?.saveData) return; this.elf = true; let bad = false; const town = () => this.playing?.mode === 'lounge' && !this.off?.();
    for (const k of festive(this.man)) { if (!town()) break; const s = this.man.songs[k]; if (s.loop) { await this.load(k); if (this.songs[k]?.buf) this.lounge(); else bad = !this.off?.(); } else if (!this.shots[k]) try { this.shots[k] = await this.clip(await this.get(s.file || `/audio/${k}.mp3`, true), s.secs); } catch { bad = true; } }
    if (bad && (this.elves = (this.elves || 0) + 1) < 4) setTimeout(() => { this.elf = false; this.xmas(); }, 4000); else this.elf = bad; // four tries, then the usual tune will do
  }
  /** The usual town tune is playing and the Christmas one is ready: swap them. */
  lounge() { const p = this.playing; if (p?.mode === 'lounge' && p.id === 'lounge' && this.songs.tinsel?.buf) this.play('lounge', performance.now() + 180, 'lounge'); }
  /** Fill the shelf a few at a time, most needed first. In the middle of a match nothing is fetched that the match does not use, so the line stays clear for the rival's moves. The same from the moment a game is picked (`off`, set by src/main.js): the town's music is still playing then, but its Christmas tune alone would block a thin line for five seconds, just when the first ball comes. */
  more() {
    const m = this.man; if (!m) return; const off = !!this.off?.(), calm = !off && (!this.playing || this.playing.mode === 'lounge'), all = this.on && calm && !navigator.connection?.saveData, o = { game: this.on ? this.want : 'menu', missed: this.missed }; let k;
    while (this.busy < 6 && (k = nextSound(m, this.have, { ...o, all }))) { const id = k; this.have.add(id); this.missed = o.missed = this.missed.filter((v) => v !== id); this.busy++; this.raw(id).then((b) => this.clip(b, m.fx[id].secs)).then((b) => { if (this.have.has(id)) this.shots[id] = b; }, () => { if ((this.tries[id] = (this.tries[id] || 0) + 1) < 3) this.have.delete(id); }).finally(() => { this.busy--; nextSound(m, this.have, { ...o, all: false }) ? this.more() : soon(() => this.more()); }); }
    if (off) this.recheck(); const p = this.playing; if ((all || (this.on && this.quick)) && !k && !this.busy && p?.id === 'lounge' && !this.songs.lounge) this.load('lounge').then((b) => { if (b && this.playing === p) this.attach(p, b); }); // it had made room for a game that was not played after all
    if (all && !k && !this.busy) this.xmas(); if (all && !k && !this.busy && m.packs) { const p = Object.keys(m.packs).find((x) => !this.packs.has(x)); if (p) { this.busy++; this.pack(p, true).catch(() => {}).finally(() => { this.busy--; setTimeout(() => this.more(), 300); }); } } // everything is quiet: bring the other games' packs over too, still wrapped
  }
  pack(x, later) { if (!this.packs.has(x)) { const p = this.get(this.man.packs[x], true, later && x); this.packs.set(x, p); p.catch(() => setTimeout(() => this.packs.get(x) === p && this.packs.delete(x), 5000)); } return this.packs.get(x); }
  /** Tell the shelf which game is coming (dance, tennis, arena or fight): its sounds jump the queue, and the last game's are put away to save memory. */
  need(game) {
    if (this.want === game) return; this.want = game; const n = this.man?.need; if (n) for (const [g, l] of Object.entries(n)) if (g !== game && g !== 'menu') for (const k of l) if (!n.menu.includes(k) && !n[game]?.includes(k)) { delete this.shots[k]; this.have.delete(k); } if (this.on) this.more();
  }
  /** Browsers may leave the mp3 encoder's lead-in on the front; cut it so beat zero is beat zero. */
  async clip(bytes, secs) { const b = await this.decode(bytes); b.lead = b.duration - secs > 0.012 ? 1105 / 44100 : 0; b.secs = secs; return b; }
  /** Fetch a song early. Decoded songs are big, so phones keep only the last two. later: it is only in case somebody wants it, like the music of the town. */
  async load(id, later = id === 'lounge' || id === 'tinsel') {
    if (!later) { this.later.delete(id); this.need(GAME_OF[id] || 'dance'); } const m = await this.library(), s = m?.songs[id]; if (!s || (later && !this.songs[id] && this.off?.() && !(id === 'lounge' && this.quick))) return null; // the tap that starts the music of the town may be the one that picks a game
    if (!this.songs[id]) { const old = Object.keys(this.songs).filter((k) => k !== this.playing?.id && k !== 'lounge'); if (old.length > 1) delete this.songs[old[0]]; const p = this.songs[id] = this.get(s.file || `/audio/${id}.mp3`, !this.on || later, later && id).then((b) => this.clip(b, s.secs)).then((b) => { b.loops = s.loop; p.buf = b; return b; }).catch(() => { if (this.songs[id] === p) delete this.songs[id]; }); } return this.songs[id];
  }
  setVolume(v) { this.vol = v; if (this.on) this.out.gain.value = 0.8 * v; }
  /** startPerf: performance.now() time of beat 0 */
  play(id, startPerf = performance.now() + 100, mode) { if (!this.on) return; if (id === 'lounge' && XMAS && this.songs.tinsel?.buf) id = 'tinsel'; this.stop(); const T = TRACKS[id], c = this.c; this.playing = { T, id, t0: c.currentTime + (startPerf - performance.now()) / 1000, step: 0, mode, from: startPerf }; const p = this.playing, buf = this.songs?.[id]?.buf; if (buf) this.attach(p, buf); else this.load(id).then((b) => { if (b && this.playing === p) this.attach(p, b); }); this.dly.delayTime.value = 60 / T.bpm * 0.75; this.duck.gain.cancelScheduledValues(0); this.duck.gain.value = 1; this.more(); }
  /** Start a recording exactly where the beat clock says it should be. If it arrives late the built-in band has already started, and hands over on the next bar line so nobody hears a join. */
  attach(p, buf) { const c = this.c, s = p.src = c.createBufferSource(), g = p.g = c.createGain(), bar = 240 / p.T.bpm, now = c.currentTime + 0.03, late = now > p.t0 && p.step > 0, at = late ? p.t0 + Math.ceil((now - p.t0) / bar) * bar : Math.max(now, p.t0), into = at - p.t0; p.at = late ? at : -1; if (!buf.loops && into >= buf.secs) return void (p.src = null); s.buffer = buf; if (buf.loops) { s.loop = true; s.loopStart = buf.lead; s.loopEnd = buf.lead + buf.secs; } g.gain.value = p.id === 'tinsel' ? 0.56 : p.mode === 'lounge' ? 0.7 : 1; /* bells carry further, so a little softer */ s.connect(g).connect(this.music); s.start(at, buf.lead + (buf.loops ? into % buf.secs : into)); }
  /** A taste of a song: straight to the good bit. */
  async preview(id) { if (!this.on) return; const n = this.tasting = {}; const b = await this.load(id); if (!b || this.tasting !== n) return; const T = TRACKS[id], from = 60 / T.bpm * 64000; this.play(id, performance.now() + 60 - from, 'preview'); const p = this.playing; setTimeout(() => { if (this.playing === p) this.play('lounge', undefined, 'lounge'); }, 9000); }
  /** The music itself flinches when you mess up. */
  flinch() { if (!this.on) return; const g = this.music.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.14, t, 0.012); g.setTargetAtTime(0.62, t + 0.3, 0.07); }
  /** How the music feels: 0 calm, 1 as bad as it gets, -1 holding its breath, null as it always is. Softer and further away when nothing is going on, brighter and with more drums when a lot is. */
  mood(v) {
    if (v === (this.feels ?? null)) return; this.feels = v; if (!this.on) return; const t = this.c.currentTime, [f, k, s] = v === null ? [20000, 1, 0.1] : v < 0 ? [420, 0.3, 0.5] : [2600 * 7 ** Math.min(1, v * 1.4), 0.78 + 0.34 * v, 0.35]; for (const [q, x] of [[this.tone.frequency, f], [this.swell.gain, k]]) { q.cancelScheduledValues(t); q.setTargetAtTime(x, t, s); }
  }
  /** The extra drums, on the beat of whatever is playing. */
  drum(p, now) {
    const v = this.feels ?? 0; if (!(v > 0.5) || p.mode !== 'court') { p.more = 0; return; } const d = 30 / p.T.bpm; p.more = Math.max(p.more || 0, Math.ceil((now - p.t0) / d)); for (; p.t0 + p.more * d < now + 0.14; p.more++) { const t = p.t0 + p.more * d, i = p.more; if (t < now) continue; this.hat(t, 0.05 + 0.1 * (v - 0.5), i % 2 === 1); if (v > 0.72 && i % 2 === 0) { const o = this.osc('sine', 110, t, 0.2, this.drums, 0.5 * v, 0.003); o.frequency.exponentialRampToValueAtTime(48, t + 0.12); } }
  }
  stop() { this.mood(null); const p = this.playing; this.playing = null; if (p?.src) { p.g.gain.setTargetAtTime(0, this.c.currentTime, 0.05); p.src.stop(this.c.currentTime + 0.3); } }
  /** Forty times a second: what the built-in band plays next. The clock of the audio machine stands still before the first tap, in a phone call, and for a while on a phone that is only just waking its loudspeaker. Then nothing can be planned: a time before zero is an error.
      The game does not wait for it. So when the clock goes again and the music would now be late against the dance steps, it starts once more, right where the game is. */
  tick() {
    if (!this.on) return; const p = this.playing, c = this.c, now = c.currentTime, still = now === this.clock || c.state !== 'running', real = performance.now(); this.clock = now; if (!p || still) return;
    if (!['lounge', 'preview'].includes(p.mode) && Math.abs((real - p.from) / 1000 - (now - p.t0)) > 0.25 && real - (this.again || -1e9) > 4000) { this.again = real; return this.play(p.id, p.from, p.mode); }
    this.drum(p, now); if (p.src && now > p.at) return; const s16 = 60 / p.T.bpm / 4; for (;;) { const t = p.t0 + p.step * s16; if (t > now + 0.14 || (p.src && t >= p.at - 0.01)) break; const i = p.step++; /* counted before it is played: a step that breaks is over, too */ if (t > now - 0.05) this.step(p, i, Math.max(now, t + (i % 2 ? p.T.swing * s16 : 0)), s16); }
  }
  step(p, i, t, d) {
    const T = p.T, st = i % 16, bar = Math.floor(i / 16), beat = i / 4, sec = p.mode || sectionAt(beat), L = LAYERS[sec].split(' '), has = (k) => L.includes(k), ch = T.prog[bar % 4], sc = SC[T.scale], note = (deg, oct = 0) => T.root + sc[((deg % 7) + 7) % 7] + 12 * (Math.floor(deg / 7) + oct);
    if (sec === 'end') { if (beat >= 162) { this.playing = null; return; } if (beat === 160) { this.kick(t, 1.1); this.crash(t); [0, 2, 4, 7, 9].forEach((n) => this.pad(note(n), t, 2.2, 0.09)); } return; }
    if (!p.mode && [16, 64, 128].includes(beat)) { this.crash(t); this.kick(t, 1.2); }
    if (has('kick') && T.kick[st] === 'x') this.kick(t); if (has('softkick') && st % 8 === 0) this.kick(t, 0.5);
    if (has('roll')) { const b = beat - 48; if (i % (b < 8 ? 4 : b < 12 ? 2 : 1) === 0 && b < 15) this.clap(t, 0.12 + b * 0.02, 1 + b * 0.05); if (b < 8 && st % 4 === 0) this.kick(t, 0.8); }
    if (has('rise') && beat === 48) this.riser(t, d * 64);
    if (has('clap') && T.clap[st] === 'x') this.clap(t, 0.42); if (has('hat') && T.hat[st] !== '.') this.hat(t, T.hat[st] === 'x' ? 0.13 : 0.07, T.hat[st] === 'o');
    if (has('bass')) { const b = T.bass.split(' ')[st]; if (b !== '.') this.bass(note(ch[0] % 7, b === 'O' ? -2 : -1), t, d * 1.5); }
    if (has('chord')) { if (sec === 'build' || sec === 'intro' ? st % 8 === 0 : [0, 3, 6, 10, 13].includes(st)) ch.forEach((n) => this.stab(note(n), t, sec === 'intro' ? d * 6 : d * 1.6, 0.045, sec === 'build' ? 500 + (beat - 48) * 320 : 2400)); if (st === 0 && ['drop', 'final'].includes(sec)) ch.forEach((n) => this.pad(note(n, 1), t, d * 15, 0.018)); }
    if (has('arp')) this.pluck(note(ch[i % 4] + (i % 8 > 3 ? 7 : 0), 1), t, 0.05);
    for (const k of ['lead', 'hook']) if (has(k)) { const l = T[k], q = i % 64, n = l[q]; if (typeof n === 'number') { let len = 1; while (l[q + len] === '-') len++; this.lead(note(n, k === 'hook' ? 0 : 1), t, d * (len + 0.6), T.leadType, k === 'hook' ? 0.15 : 0.1); } }
    if (has('wah') && [0, 3, 6, 8, 11, 14].includes(st)) this.wah(note([0, 2, 4, 2, 6, 4, 7][(i * 7 + bar) % 7], 0), t, d * 2);
    if (!p.mode && ['drop', 'final'].includes(sec) && st === 14 && bar % 2) this.hey(t);
  }
  osc(type, f, t, d, to, v, a = 0.005, det = 0) { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(to); o.start(t); o.stop(t + d + 0.02); return o; }
  nz(t, d, v, type, f, q = 1, to = this.drums) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(g).connect(to); s.start(t, Math.random()); s.stop(t + d); return { b, g }; }
  filt(f, q, to) { const b = this.c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }
  kick(t, v = 1) { const o = this.osc('sine', 150, t, 0.34, this.drums, 0.95 * v, 0.002); o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.11); this.nz(t, 0.02, 0.25 * v, 'highpass', 2500); const g = this.duck.gain; g.setValueAtTime(0.32, t); g.linearRampToValueAtTime(1, t + 0.24); const w = Math.max(0, (t - this.c.currentTime) * 1000); setTimeout(() => { this.kickT = performance.now(); }, w); }
  clap(t, v, p = 1) { for (const k of [0, 0.011, 0.023]) this.nz(t + k, k ? 0.16 : 0.03, v, 'bandpass', 1500 * p, 0.9); }
  hat(t, v, open) { this.nz(t, open ? 0.16 : 0.045, v, 'highpass', 8200); }
  crash(t) { this.nz(t, 1.6, 0.3, 'highpass', 4800); this.nz(t, 0.5, 0.35, 'lowpass', 300); }
  riser(t, d) { const { b, g } = this.nz(t, d, 0.01, 'bandpass', 300, 2); b.frequency.exponentialRampToValueAtTime(7000, t + d); g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.01, t); g.gain.linearRampToValueAtTime(0.22, t + d * 0.98); g.gain.linearRampToValueAtTime(0, t + d); }
  bass(n, t, d) { const f = this.filt(260, 7, this.duck); f.frequency.setValueAtTime(1100, t); f.frequency.exponentialRampToValueAtTime(190, t + d); this.osc('sawtooth', hz(n), t, d, f, 0.3); this.osc('sine', hz(n), t, d, this.duck, 0.32); }
  stab(n, t, d, v, cut) { const f = this.filt(cut, 1.5, this.duck); f.connect(this.rev); f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(cut * 0.4, t + d); for (const k of [-9, 8]) this.osc('sawtooth', hz(n), t, d, f, v, 0.006, k); }
  pad(n, t, d, v) { const f = this.filt(1800, 0.5, this.duck); f.connect(this.rev); for (const k of [-12, 0, 12]) this.osc('sawtooth', hz(n), t, d, f, v, 0.06, k); }
  pluck(n, t, v) { this.osc('triangle', hz(n), t, 0.16, this.dly, v); this.osc('triangle', hz(n), t, 0.13, this.duck, v); }
  lead(n, t, d, type, v) { const f = this.filt(3400, 2, this.duck); f.connect(this.dly); f.connect(this.rev); const o = this.osc(type, hz(n), t, d, f, v * 0.8, 0.012), o2 = this.osc('square', hz(n + 12), t, d * 0.6, f, v * 0.16); for (const x of [o, o2]) { x.frequency.setValueAtTime(x.frequency.value * 0.96, t); x.frequency.exponentialRampToValueAtTime(x.frequency.value * (1 / 0.96) * 0.96, t + 0.001); x.detune.setValueAtTime(-70, t); x.detune.linearRampToValueAtTime(0, t + 0.045); } }
  wah(n, t, d) { const c = this.c, b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 5; b.frequency.setValueAtTime(420, t); b.frequency.exponentialRampToValueAtTime(1900, t + d * 0.35); b.frequency.exponentialRampToValueAtTime(500, t + d); b.connect(this.duck); b.connect(this.dly); this.osc('sawtooth', hz(n), t, d, b, 0.4); }
  hey(t) { for (let i = 0; i < 6; i++) { const f = 210 + i * 26 + Math.random() * 20; for (const [F, v] of [[620, 0.09], [1800, 0.05]]) { const b = this.c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = F; b.Q.value = 4; b.connect(this.rev); b.connect(this.music); const o = this.osc('sawtooth', f, t, 0.22, b, v, 0.02); o.frequency.linearRampToValueAtTime(f * 1.16, t + 0.06); } } }
  /** Several takes of the same sound (grade3a, grade3b…): a random one, never the same twice running. */
  take(name) { if (this.man) for (const l of ['', 'a', 'b', 'c']) { const k = name + l; if (this.man.fx[k] && !this.have.has(k) && !this.missed.includes(k)) { this.missed.push(k); queueMicrotask(() => this.more()); } } const all = this.shots || {}, last = (this.lastTake ||= {}), c = ['', 'a', 'b', 'c'].map((l) => name + l).filter((k) => all[k]), k = c.length > 1 ? c.filter((v) => v !== last[name])[Math.floor(Math.random() * (c.length - 1))] : c[0]; last[name] = k; return all[k]; }
  shoot(buf, vol, rate = 1) { const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(this.sfx); s.start(0, buf.lead); return s; }
  /** The announcer. One line at a time; small talk waits its turn, big news cuts in. */
  say(line, big = false) {
    if (!this.on) return; const now = this.c.currentTime; if (!big && now < (this.quiet || 0)) return; const buf = this.take(`v_${line}`); if (!buf) return; try { if (now < (this.talkEnd || 0)) this.talk.stop(); } catch {}
    this.talk = this.shoot(buf, 1.15); this.talkEnd = now + buf.secs; this.quiet = this.talkEnd + 3; const g = this.music.gain; g.cancelScheduledValues(now); g.setTargetAtTime(0.34, now, 0.03); g.setTargetAtTime(0.62, this.talkEnd - 0.1, 0.12);
  }
  // ---- one-shots ----
  fx(n, x = 0) {
    if (!this.on) return; const file = { grade: `grade${x}`, count: x ? 'count' : 'go', hit: x > 0.8 ? 'smash' : 'hit', pop: 'tap', back: 'shut', emote: 'chat' }[n] || n, shot = this.take(file);
    if (shot) return void this.shoot(shot, n === 'cheer' ? 0.35 + x * 0.65 : 1, /^(tap|shut|chat|whoosh|hit|bounce|snow|grade[012])/.test(file) ? 0.93 + Math.random() * 0.14 : 1);
    n = { aww: 'back', lose: 'back', roll: 'count', point: 'win', lead: 'pop', snowthrow: 'whoosh', snowsplat: 'bounce' }[n] || n; // built-in stand-ins
    const t = this.c.currentTime, S = this.sfx, tone = (f, d, v, type = 'triangle', at = 0) => this.osc(type, f, t + at, d, S, v), k = hz((this.playing?.T.root ?? 60) + 12);
    if (n === 'pop') { const o = tone(420, 0.09, 0.22, 'sine'); o.frequency.exponentialRampToValueAtTime(980, t + 0.07); }
    if (n === 'back') { const o = tone(700, 0.1, 0.18, 'sine'); o.frequency.exponentialRampToValueAtTime(330, t + 0.08); }
    if (n === 'grade') { if (!x) { const o = tone(210, 0.18, 0.1); o.frequency.exponentialRampToValueAtTime(130, t + 0.16); } else [1, 1.25, 1.5, 2].slice(0, x + 1).forEach((r, i) => tone(k * r, 0.25, 0.11, 'triangle', i * 0.045)); }
    if (n === 'count') { tone(x ? k / 2 : k, x ? 0.18 : 0.5, 0.3, 'square'); }
    if (n === 'super') { for (let i = 0; i < 14; i++) tone(k * 2 ** ([0, 4, 7, 12][i % 4] / 12 + Math.floor(i / 4) * 0.5), 0.2, 0.1, 'square', i * 0.035); this.nz(t, 0.9, 0.3, 'highpass', 3000, 1, S); }
    if (n === 'whoosh') { const { b } = this.nz(t, 0.24, 0.35, 'bandpass', 500, 1.4, S); b.frequency.exponentialRampToValueAtTime(3200, t + 0.13); }
    if (n === 'hit') { const o = tone(330 + x * 200, 0.13, 0.5, 'sine'); o.frequency.exponentialRampToValueAtTime(130, t + 0.1); this.nz(t, 0.05, 0.5, 'bandpass', 1500 + x * 1400, 1, S); if (x > 0.8) [1, 1.5, 2].forEach((r, i) => tone(k * r, 0.3, 0.1, 'triangle', i * 0.04)); }
    if (n === 'bounce') { const o = tone(240, 0.09, 0.28, 'sine'); o.frequency.exponentialRampToValueAtTime(120, t + 0.07); }
    if (n === 'cheer') { const v = 0.12 + x * 0.16; for (const F of [900, 1500, 2300]) { const { b, g } = this.nz(t, 1.6 + x, v, 'bandpass', F, 1.6, S); g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(v, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6 + x); b.frequency.linearRampToValueAtTime(F * 1.15, t + 0.4); } }
    if (n === 'win') [0, 4, 7, 12, 7, 12, 16, 19].forEach((s, i) => tone(k * 2 ** (s / 12), 0.4, 0.16, 'square', i * 0.1));
    if (n === 'sleigh') for (let i = 0; i < 9; i++) tone(3100 + (i * 7 % 5) * 420, 0.22, 0.05, 'sine', (i >> 1) * 0.09 + (i % 2) * 0.03);
    if (n === 'emote') [1, 1.5].forEach((r, i) => tone(k * r, 0.12, 0.14, 'sine', i * 0.07));
  }
  // ---- the toys of the town: seeds, growing things, the sleepers ---- All made here, no files.
  /** One short toy sound. semi: half tones above the key of the music that is playing. vol: 0 to 1, how near it is. secs: only for those that swell. At most six begin at once; what would be the seventh is left out. */
  toy(n, { semi = 0, vol = 1, secs = 1 } = {}) {
    if (!this.on || vol < 0.03 || (typeof document !== 'undefined' && document.hidden)) return; const c = this.c, t = c.currentTime + 0.005, busy = (this.toys ||= []); while (busy.length && busy[0] <= t) busy.shift(); if (busy.length > 5 && n !== 'sneeze') return; busy.push(t + 0.16); busy.sort((a, b) => a - b);
    const S = c.createGain(), k = hz((this.playing?.T.root ?? 60) + 12 + semi), life = Math.max(2.5, secs + 1.5); S.gain.value = vol; S.connect(this.sfx); setTimeout(() => S.disconnect(), life * 1000 + 200);
    /** A tone that glides along f: [[seconds, Hz], ...]. */
    const say = (type, f, d, v, at = 0, to = S, a = 0.008) => { const o = this.osc(type, f[0][1], t + at, d, to, v, a); for (const [s, h] of f.slice(1)) o.frequency.exponentialRampToValueAtTime(h, t + at + s); return o; };
    const band = (type, f, q, to = S) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }, air = (d, v, type, f, q = 0.8, at = 0) => this.nz(t + at, d, v, type, f, q, S);
    /** Air that swells instead of dying away. */
    const swell = (d, v, type, f, to, at = 0) => { const { b, g } = this.nz(t + at, d + 0.12, 0.001, type, f, 0.9, S), G = g.gain; G.cancelScheduledValues(t + at); G.setValueAtTime(0.001, t + at); G.linearRampToValueAtTime(v, t + at + d); G.linearRampToValueAtTime(0.0001, t + at + d + 0.1); b.frequency.exponentialRampToValueAtTime(to, t + at + d); };
    const wobble = (o, hzs, by) => { const l = c.createOscillator(), g = c.createGain(); l.frequency.value = hzs; g.gain.value = by; l.connect(g).connect(o.frequency); l.start(t); l.stop(t + life); };
    if (n === 'boing') wobble(say('triangle', [[0, 180 * 2 ** (semi / 12)], [0.07, 520 * 2 ** (semi / 12)], [0.3, 260 * 2 ** (semi / 12)]], 0.7, 0.3), 14, 40);
    else if (n === 'plip') say('sine', [[0, k], [0.04, k * 2]], 0.26, 0.2);
    else if (n === 'dive') { const { b } = air(0.34, 0.34, 'bandpass', 500, 1.1); b.frequency.exponentialRampToValueAtTime(2400, t + 0.14); say('sine', [[0, 300], [0.18, 900]], 0.2, 0.1); }
    else if (n === 'puff') { const { b } = air(0.32, 0.8, 'lowpass', 900); b.frequency.exponentialRampToValueAtTime(260, t + 0.18); }
    else if (n === 'blub') say('sine', [[0, 150 * 2 ** (semi / 12)], [0.07, 400 * 2 ** (semi / 12)], [0.12, 230 * 2 ** (semi / 12)]], 0.3, 0.32);
    else if (n === 'creak') { const o = say('sawtooth', [[0, 90], [0.38, 190]], 0.8, 0.42, 0, band('bandpass', 900, 2.5), 0.1); wobble(o, 23, 14); }
    else if (n === 'pop!') { say('sine', [[0, 700], [0.09, 130]], 0.16, 0.5, 0, S, 0.002); air(0.07, 0.5, 'bandpass', 1900, 0.8); say('triangle', [[0, k], [0.02, k]], 0.3, 0.12, 0.03); }
    else if (n === 'thump') { say('sine', [[0, 170], [0.1, 62]], 0.2, 0.45, 0, S, 0.003); air(0.09, 0.16, 'lowpass', 500); }
    else if (n === 'bell') { say('sine', [[0, k]], 1.7, 0.16); say('sine', [[0, k * 4]], 0.3, 0.035); say('triangle', [[0, k / 2]], 0.6, 0.05); }
    else if (n === 'note') { say('triangle', [[0, k]], 0.42, 0.17, 0, S, 0.004); say('sine', [[0, k * 2]], 0.2, 0.05); }
    else if (n === 'giggle') for (let i = 0; i < 5; i++) say('sine', [[0, 900 - i * 70 + (i % 2) * 160], [0.05, 760 - i * 60]], 0.075, 0.15, i * 0.08);
    else if (n === 'boop') { say('sine', [[0, 420], [0.07, 880], [0.2, 640]], 0.24, 0.32); say('square', [[0, 210], [0.07, 440], [0.2, 320]], 0.16, 0.035); }
    else if (n === 'boo') wobble(say('triangle', [[0, 300], [0.42, 200]], 0.9, 0.38, 0, band('bandpass', 420, 1), 0.06), 7, 12);
    else if (n === 'yawn') { const b = band('bandpass', 420, 1.6), d = secs; b.frequency.setValueAtTime(420, t); b.frequency.linearRampToValueAtTime(1100, t + d * 0.5); b.frequency.linearRampToValueAtTime(330, t + d); const o = say('triangle', [[0, 200], [d * 0.45, 330], [d, 120]], d + 0.1, 0.0001, 0, b), g = c.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.5, t + d * 0.4); g.gain.linearRampToValueAtTime(0.001, t + d); o.disconnect(); o.connect(g).connect(b); wobble(o, 5, 5); }
    else if (n === 'steam') { swell(0.3, 0.1, 'highpass', 2400, 4200); say('sine', [[0, 1250], [0.3, 1700]], 0.42, 0.05, 0.05); }
    else if (n === 'cuckoo') { say('sine', [[0, k * 1.25]], 0.22, 0.24, 0, S, 0.015); say('sine', [[0, k]], 0.3, 0.24, 0.25, S, 0.015); }
    else if (n === 'yip') say('sine', [[0, 620], [0.07, 1150]], 0.11, 0.2);
    else if (n === 'hic') { for (const [type, f, v] of [['triangle', 260, 0.5], ['sine', 520, 0.16]]) say(type, [[0, f], [0.06, f * 2.8], [0.075, f * 2.6]], 1.2, v, 0, S, 0.004).stop(t + 0.08); say('sine', [[0, 2100], [0.03, 2700]], 0.05, 0.06, 0.11); }
    else if (n === 'grumble') wobble(say('sawtooth', [[0, 105], [0.5, 78]], 1.1, 0.34, 0, band('lowpass', 520, 1), 0.05), 21, 14);
    else if (n === 'flap') for (const at of [0, 0.09]) air(0.13, 0.8, 'lowpass', 850 - at * 2000, 0.7, at);
    else if (n === 'rustle') for (const at of [0, 0.11, 0.2]) air(0.12, 0.24, 'bandpass', 1500 + at * 3000, 0.9, at);
    else if (n === 'rumble') { say('sine', [[0, 48], [0.35, 72], [0.9, 40]], 1, 0.42, 0, S, 0.12); air(0.7, 0.24, 'lowpass', 190); say('sine', [[0, 170], [0.3, 420]], 0.36, 0.12, 0.05); }
    else if (n === 'ooh') { const b = band('lowpass', 900, 1); wobble(say('triangle', [[0, 250], [0.16, 420], [0.42, 360]], 0.9, 0.3, 0, b, 0.05), 6, 6); }
    else if (n === 'sniff') { swell(0.13, 0.2, 'bandpass', 900, 2200); say('sine', [[0, k], [0.05, k]], 0.12, 0.08, 0.16); }
    else if (n === 'aah') { const d = secs; swell(d * 0.9, 0.17, 'bandpass', 420, 1900); const o = say('triangle', [[0, 220], [d * 0.9, 620]], d, 0.0001, 0, S), g = c.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.17, t + d * 0.85); g.gain.linearRampToValueAtTime(0.0001, t + d * 0.93); o.disconnect(); o.connect(g).connect(S); wobble(o, 9, 10); }
    else if (n === 'sneeze') { const { b } = air(0.55, 0.85, 'bandpass', 2600, 0.6); b.frequency.exponentialRampToValueAtTime(420, t + 0.4); air(0.5, 0.55, 'lowpass', 340); say('triangle', [[0, 760], [0.3, 170]], 0.36, 0.36, 0, S, 0.003); [0, 4, 7, 12, 16].forEach((s, i) => say('sine', [[0, k * 2 ** (s / 12)]], 0.5, 0.07, 0.35 + i * 0.07)); }
    else if (n === 'snore') { const { b, g } = this.nz(t, 1.15, 0.001, 'bandpass', 150, 1.6, S), G = g.gain; G.cancelScheduledValues(t); G.setValueAtTime(0.001, t); G.linearRampToValueAtTime(0.34, t + 0.7); G.linearRampToValueAtTime(0.0001, t + 1.1); b.frequency.linearRampToValueAtTime(330, t + 0.7); wobble(say('sawtooth', [[0, 62], [0.8, 74]], 0.95, 0.11, 0, band('lowpass', 230, 1), 0.3), 26, 7); }
    else if (n === 'purr') wobble(say('sawtooth', [[0, 52], [1, 46]], 1.9, 0.24, 0, band('lowpass', 260, 1), 0.3), 24, 9);
    // the garden of the islands
    else if (n === 'burp') { const o = say('sawtooth', [[0, 135 * 2 ** (semi / 24)], [0.09, 92 * 2 ** (semi / 24)], [0.3, 70 * 2 ** (semi / 24)]], 0.42, 0.5, 0, band('lowpass', 640, 3), 0.015); wobble(o, 31, 26); }
    else if (n === 'pat') { air(0.08, 0.5, 'lowpass', 700); say('sine', [[0, 260 * 2 ** (semi / 12)], [0.07, 150 * 2 ** (semi / 12)]], 0.13, 0.3, 0, S, 0.003); }
    else if (n === 'squeak') { const f = 760 * 2 ** (semi / 12); wobble(say('triangle', [[0, f], [0.06, f * 1.7], [0.13, f * 1.25]], 0.18, 0.13), 40, 60); }
    else if (n === 'slip') { say('triangle', [[0, 1500], [0.13, 420]], 0.16, 0.18); air(0.12, 0.2, 'bandpass', 2400, 2); }
    else if (n === 'bonk') { say('sine', [[0, 520], [0.05, 260]], 0.2, 0.42, 0, S, 0.002); say('triangle', [[0, 1040], [0.05, 610]], 0.09, 0.16, 0, S, 0.002); wobble(say('triangle', [[0, 240], [0.25, 330]], 0.32, 0.12, 0.07), 17, 45); }
    else if (n === 'knock') { say('sine', [[0, 230], [0.05, 110]], 0.16, 0.5, 0, S, 0.002); air(0.06, 0.5, 'lowpass', 1500); air(0.05, 0.16, 'bandpass', 900, 2, 0.1); }
    else if (n === 'gasp') { swell(0.2, 0.2, 'bandpass', 800, 2600); say('triangle', [[0, 420], [0.18, 900]], 0.3, 0.16, 0.03, S, 0.05); }
    else if (n === 'hic') { say('triangle', [[0, 330], [0.05, 820]], 0.08, 0.3, 0, S, 0.003); say('triangle', [[0, 340], [0.05, 880]], 0.08, 0.28, 0.45, S, 0.003); say('triangle', [[0, 320], [0.05, 980]], 0.08, 0.3, 0.9, S, 0.003); }
    else if (n === 'wring') { const { b } = air(0.5, 0.3, 'bandpass', 500, 1.5); b.frequency.exponentialRampToValueAtTime(1500, t + 0.3); wobble(say('sawtooth', [[0, 160], [0.3, 330]], 0.36, 0.2, 0, band('bandpass', 700, 2), 0.05), 27, 22); }
    else if (n === 'whistle') { say('sine', [[0, 900], [0.5, 1500], [0.9, 820]], 1, 0.07, 0.1, S, 0.3); air(0.5, 0.05, 'bandpass', 1300, 2); }
  }
  /** Hold the music back for a moment, or let it come again: the silence before somebody wakes. */
  hush(on) { if (!this.on) return; const g = this.music.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(on ? 0.07 : 0.62, t, on ? 0.16 : 0.5); }
  levels() { if (this.on) { this.an.getByteFrequencyData(this.fft); for (let i = 0; i < 16; i++) { const v = this.fft[2 + Math.floor(i * i * 0.36)] / 255; this.bands[i] = v; } } return this.bands; }
  kickNow() { const p = this.playing; if (p?.src) { const b = (this.c.currentTime - p.t0) * p.T.bpm / 60; return b < 0 || (!p.mode && (b > 161 || sectionAt(b) === 'intro')) ? 0 : Math.exp(-(b % 1) * 60 / p.T.bpm / 0.13); } return Math.exp(-(performance.now() - this.kickT) / 130); }
}
