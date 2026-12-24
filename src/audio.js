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
  constructor() { this.songs = {}; this.shots = {}; this.have = new Set(); this.missed = []; this.packs = new Map(); this.tries = {}; this.busy = 0; this.want = 'menu'; this.on = false; this.playing = null; this.kickT = -9; this.bands = new Float32Array(16); this.vol = 1; if (browser) setTimeout(() => this.prime(), 700); }
  unlock() {
    if (this.on) { this.c.resume(); return; } this.on = true; if (navigator.audioSession) navigator.audioSession.type = 'playback'; /* iPhone: play even on silent */ const c = this.c = new AudioContext();
    const g = (v, to) => { const x = c.createGain(); x.gain.value = v; x.connect(to); return x; };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = 0.003; lim.release.value = 0.12; lim.connect(c.destination); this.an = c.createAnalyser(); this.an.fftSize = 256; this.an.smoothingTimeConstant = 0.72; this.fft = new Uint8Array(128); lim.connect(this.an);
    this.out = g(0.8 * this.vol, lim); this.music = g(0.62, this.out); this.sfx = g(0.8, this.out); this.duck = g(1, this.music); this.drums = g(1, this.music);
    const ir = c.createBuffer(2, c.sampleRate * 1.8, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
    this.rev = c.createConvolver(); this.rev.buffer = ir; this.rev.connect(g(0.32, this.music)); this.dly = c.createDelay(1); const fb = g(0.36, this.dly); this.dly.connect(fb); this.dly.connect(g(0.5, this.duck));
    const nb = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    setInterval(() => this.tick(), 25); this.library().then(() => this.more());
  }
  /** The list of sounds. Fetched once, before the first tap if the page is ready early. */
  library() {
    return (this.files ||= (async () => { try { const r = await fetch((browser && document.querySelector('meta[name=sounds]')?.content) || '/audio/manifest.json', { priority: 'low' }); if (!r.ok || !r.headers.get('content-type')?.includes('json')) return null; return (this.man = await r.json()); } catch { this.files = null; return null; } })());
  }
  /** Before anyone has tapped: the menu's own sounds and its music come in quietly, so the very first tap already sounds right. Browsers let us unpack sound before a tap, just not play it. */
  async prime() { if (navigator.connection?.saveData) return; if (await this.library()) { this.more(); while (this.busy) await new Promise((ok) => setTimeout(ok, 100)); this.load('lounge'); } }
  /** Unpacking happens on the browser's own audio thread, at the rate the files were made in. */
  decode(b) { try { this.oc ||= new OfflineAudioContext(2, 1, 44100); } catch { this.oc = this.c; } if (!this.oc) throw new Error('no audio yet'); return this.oc.decodeAudioData(b); }
  async get(url, low) { for (let i = 0; ; i++) { try { const r = await fetch(url, { priority: low ? 'low' : 'high' }); if (!r.ok) throw new Error(r.status); return await r.arrayBuffer(); } catch (e) { if (i > 1) throw e; await new Promise((ok) => setTimeout(ok, 400 * 3 ** i)); } } }
  /** One short sound, cut out of its pack (or, while developing, from its own file). */
  async raw(k) { const x = this.man.fx[k]; return this.man.packs?.[x.pack] ? (await this.pack(x.pack)).slice(x.at, x.at + x.len) : this.get(`/audio/${k}.mp3`, true); }
  /** Christmas: once the town is up and its own sounds are in, the bells and snowballs come over one by one, then the tune. It takes over from the usual one by itself. */
  async xmas() {
    if (!XMAS || this.elf || !this.on || navigator.connection?.saveData) return; this.elf = true; let bad = false; const town = () => this.playing?.mode === 'lounge';
    for (const k of festive(this.man)) { if (!town()) break; const s = this.man.songs[k]; if (s.loop) { await this.load(k); if (this.songs[k]?.buf) this.lounge(); else bad = true; } else if (!this.shots[k]) try { this.shots[k] = await this.clip(await this.get(s.file || `/audio/${k}.mp3`, true), s.secs); } catch { bad = true; } }
    if (bad && (this.elves = (this.elves || 0) + 1) < 4) setTimeout(() => { this.elf = false; this.xmas(); }, 4000); else this.elf = bad; // four tries, then the usual tune will do
  }
  /** The usual town tune is playing and the Christmas one is ready: swap them. */
  lounge() { const p = this.playing; if (p?.mode === 'lounge' && p.id === 'lounge' && this.songs.tinsel?.buf) this.play('lounge', performance.now() + 180, 'lounge'); }
  /** Fill the shelf a few at a time, most needed first. In the middle of a match nothing is fetched that the match does not use, so the line stays clear for the rival's moves. */
  more() {
    const m = this.man; if (!m) return; const calm = !this.playing || this.playing.mode === 'lounge', all = this.on && calm && !navigator.connection?.saveData, o = { game: this.on ? this.want : 'menu', missed: this.missed }; let k;
    while (this.busy < 6 && (k = nextSound(m, this.have, { ...o, all }))) { const id = k; this.have.add(id); this.missed = o.missed = this.missed.filter((v) => v !== id); this.busy++; this.raw(id).then((b) => this.clip(b, m.fx[id].secs)).then((b) => { if (this.have.has(id)) this.shots[id] = b; }, () => { if ((this.tries[id] = (this.tries[id] || 0) + 1) < 3) this.have.delete(id); }).finally(() => { this.busy--; nextSound(m, this.have, { ...o, all: false }) ? this.more() : soon(() => this.more()); }); }
    if (all && !k && !this.busy) this.xmas(); if (all && !k && !this.busy && m.packs) { const p = Object.keys(m.packs).find((x) => !this.packs.has(x)); if (p) { this.busy++; this.pack(p).catch(() => {}).finally(() => { this.busy--; setTimeout(() => this.more(), 300); }); } } // everything is quiet: bring the other games' packs over too, still wrapped
  }
  pack(x) { if (!this.packs.has(x)) { const p = this.get(this.man.packs[x], true); this.packs.set(x, p); p.catch(() => setTimeout(() => this.packs.delete(x), 5000)); } return this.packs.get(x); }
  /** Tell the shelf which game is coming (dance, tennis, arena or fight): its sounds jump the queue, and the last game's are put away to save memory. */
  need(game) {
    if (this.want === game) return; this.want = game; const n = this.man?.need; if (n) for (const [g, l] of Object.entries(n)) if (g !== game && g !== 'menu') for (const k of l) if (!n.menu.includes(k) && !n[game]?.includes(k)) { delete this.shots[k]; this.have.delete(k); } if (this.on) this.more();
  }
  /** Browsers may leave the mp3 encoder's lead-in on the front; cut it so beat zero is beat zero. */
  async clip(bytes, secs) { const b = await this.decode(bytes); b.lead = b.duration - secs > 0.012 ? 1105 / 44100 : 0; b.secs = secs; return b; }
  /** Fetch a song early. Decoded songs are big, so phones keep only the last two. */
  async load(id) {
    if (id !== 'lounge' && id !== 'tinsel') this.need(GAME_OF[id] || 'dance'); const m = await this.library(), s = m?.songs[id]; if (!s) return null;
    if (!this.songs[id]) { const old = Object.keys(this.songs).filter((k) => k !== this.playing?.id && k !== 'lounge'); if (old.length > 1) delete this.songs[old[0]]; const p = this.songs[id] = this.get(s.file || `/audio/${id}.mp3`, !this.on || id === 'lounge').then((b) => this.clip(b, s.secs)).then((b) => { b.loops = s.loop; p.buf = b; return b; }).catch(() => { delete this.songs[id]; }); } return this.songs[id];
  }
  setVolume(v) { this.vol = v; if (this.on) this.out.gain.value = 0.8 * v; }
  /** startPerf: performance.now() time of beat 0 */
  play(id, startPerf = performance.now() + 100, mode) { if (!this.on) return; if (id === 'lounge' && XMAS && this.songs.tinsel?.buf) id = 'tinsel'; this.stop(); const T = TRACKS[id], c = this.c; this.playing = { T, id, t0: c.currentTime + (startPerf - performance.now()) / 1000, step: 0, mode }; const p = this.playing, buf = this.songs?.[id]?.buf; if (buf) this.attach(p, buf); else this.load(id).then((b) => { if (b && this.playing === p) this.attach(p, b); }); this.dly.delayTime.value = 60 / T.bpm * 0.75; this.duck.gain.cancelScheduledValues(0); this.duck.gain.value = 1; this.more(); }
  /** Start a recording exactly where the beat clock says it should be. If it arrives late the built-in band has already started, and hands over on the next bar line so nobody hears a join. */
  attach(p, buf) { const c = this.c, s = p.src = c.createBufferSource(), g = p.g = c.createGain(), bar = 240 / p.T.bpm, now = c.currentTime + 0.03, late = now > p.t0 && p.step > 0, at = late ? p.t0 + Math.ceil((now - p.t0) / bar) * bar : Math.max(now, p.t0), into = at - p.t0; p.at = late ? at : -1; if (!buf.loops && into >= buf.secs) return void (p.src = null); s.buffer = buf; if (buf.loops) { s.loop = true; s.loopStart = buf.lead; s.loopEnd = buf.lead + buf.secs; } g.gain.value = p.id === 'tinsel' ? 0.56 : p.mode === 'lounge' ? 0.7 : 1; /* bells carry further, so a little softer */ s.connect(g).connect(this.music); s.start(at, buf.lead + (buf.loops ? into % buf.secs : into)); }
  /** A taste of a song: straight to the good bit. */
  async preview(id) { if (!this.on) return; const n = this.tasting = {}; const b = await this.load(id); if (!b || this.tasting !== n) return; const T = TRACKS[id], from = 60 / T.bpm * 64000; this.play(id, performance.now() + 60 - from, 'preview'); const p = this.playing; setTimeout(() => { if (this.playing === p) this.play('lounge', undefined, 'lounge'); }, 9000); }
  /** The music itself flinches when you mess up. */
  flinch() { if (!this.on) return; const g = this.music.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.14, t, 0.012); g.setTargetAtTime(0.62, t + 0.3, 0.07); }
  stop() { const p = this.playing; this.playing = null; if (p?.src) { p.g.gain.setTargetAtTime(0, this.c.currentTime, 0.05); p.src.stop(this.c.currentTime + 0.3); } }
  tick() { const p = this.playing; if (!p || this.c.state === 'suspended' /* its clock stands still until the first tap */ || (p.src && this.c.currentTime > p.at)) return; const s16 = 60 / p.T.bpm / 4; for (;;) { const t = p.t0 + p.step * s16; if (t > this.c.currentTime + 0.14 || (p.src && t >= p.at - 0.01)) break; if (t > this.c.currentTime - 0.05) this.step(p, p.step, Math.max(0, t + (p.step % 2 ? p.T.swing * s16 : 0)), s16); p.step++; } }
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
  nz(t, d, v, type, f, q = 1, to = this.drums) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.setValueAtTime(f, t); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(g).connect(to); s.start(t, Math.random()); s.stop(t + d); return { b, g }; }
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
  levels() { if (this.on) { this.an.getByteFrequencyData(this.fft); for (let i = 0; i < 16; i++) { const v = this.fft[2 + Math.floor(i * i * 0.36)] / 255; this.bands[i] = v; } } return this.bands; }
  kickNow() { const p = this.playing; if (p?.src) { const b = (this.c.currentTime - p.t0) * p.T.bpm / 60; return b < 0 || (!p.mode && (b > 161 || sectionAt(b) === 'intro')) ? 0 : Math.exp(-(b % 1) * 60 / p.T.bpm / 0.13); } return Math.exp(-(performance.now() - this.kickT) / 130); }
}
