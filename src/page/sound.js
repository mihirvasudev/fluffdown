// What YOUR TURN sounds like: a school desk. The instruments are in desk.js (all made of numbers, no files), here is when and how loud. The agreement is design/PAGE-CONTRACT.md, "sound.js".
// Three laws. 1. Before anything heavy lands there is nothing at all, also no music. 2. Blue sits left, Green sits right. 3. The tune waits for your hand: while it is up everybody holds one note, and that note wants to come down, too.
import { DESK, bake, R } from './desk.js';

/** How loud each one is played: [loud, how important, at most every so many seconds]. More important ones push out less important ones when too much is going on. */
const MIX = {
  shot0: [0.1, 1], shot1: [0.1, 1], shot2: [0.1, 1], shot3: [0.1, 1], man: [0.07, 0, 0.2], man2: [0.07, 0, 0.2], first: [0.2, 5], color: [0.2, 4], mess: [0.1, 0, 0.09], circle: [0.2, 4], red: [0.32, 6], dot: [0.3, 3],
  po: [0.2, 3], p: [0.36, 4], up: [0.11, 1], down: [0.11, 1], tk: [0.5, 6], snapped: [0.16, 6], whump0: [1, 9], whump1: [1.05, 9], whump2: [1.1, 9], lid: [0.2, 3], squash: [0.32, 6], page: [0.27, 6], pageSlow: [0.27, 6],
  er: [0.27, 6], ooh: [0.13, 2], whoa: [0.15, 3], shy: [0.2, 3], ask: [0.22, 4], ah: [0.22, 5], uh: [0.26, 5], ow: [0.27, 9], gasp: [0.22, 5], gulp: [0.2, 6], achoo: [0.36, 6],
  blue0: [0.26, 6], blue1: [0.28, 6], blue2: [0.3, 6], green0: [0.32, 6], green1: [0.29, 6], green2: [0.33, 6],
  horn: [0.12, 5], blink: [0.26, 5], shark: [0.28, 5], chute: [0.3, 5], glide: [0.22, 6], rocket: [0.2, 5], hill: [0.22, 5], lava: [0.3, 5], belt: [0.4, 5], jet: [0.28, 5],
  clap: [0.6, 7], spoon: [0.5, 7], shuffle: [0.12, 2], pant: [0.2, 2], snore: [0.13, 1], pats: [0.26, 5], clack: [0.5, 9], flight: [0.32, 8], wind: [0.075, 4], pal: [0.26, 6], fall: [0.32, 8], snap: [0.6, 9], past: [0.24, 5], bell: [0.24, 7], hooray: [0.24, 6],
  hum: [0.16, 2], humLow: [0.16, 2], held: [0.07, 5], ruler: [0.22, 2], band: [0.17, 1], pencil: [0.08, 0], tin: [0.1, 0], knee: [0.24, 1], zip: [0.045, 0], flute: [0.05, 2],
};
const NOTES = [57, 60, 62, 64, 67, 69, 72, 74], semi = (n) => 2 ** (n / 12), VOICES = 22, OUT = 0.86;
// The tune is the one from the carousel (design/tune.mjs), three beats to the bar. [note, beats]; 0 is a rest. Its last two notes are missing, here as everywhere.
const TUNE = [
  [[67, 2], [64, 1], [69, 2], [72, 1], [74, 2], [69, 1], [67, 3]], [[72, 1], [76, 1], [72, 1], [76, 2], [69, 1], [67, 1], [69, 1], [74, 1], [72, 2], [67, 1]],
  [[76, 3], [72, 1.5], [74, 0.5], [76, 1], [74, 3], [76, 1], [74, 1], [72, 1]], [[60, 1], [67, 1], [60, 1], [69, 1], [64, 1], [69, 1], [67, 1], [62, 1], [67, 1], [0, 3]],
].map((l) => { let t = 0; return l.map(([n, d]) => { const o = [t, n, d]; t += d; return o; }); });
const BASS = [[50, 45, 50, 50], [48, 45, 43, 48], [48, 45, 50, 45], [48, 45, 43, 50]], ROOM = 24;
/** What plays on which page. It only ever gets more, except on the hill, where one child hums alone. */
const LAYERS = { hum: 1, pah: 2, pencil: 3, second: 4, knee: 5, zip: 5, flute: 7, tin: 8, third: 9 }, FIRST = [0, 0, 1, 2, 0, 1, 2, 3, 0, 1];

export function createSound({ context = null } = {}) {
  let A = context, master = null, comp = null, tune = null, muted = false, paused = false, mum = false, worker = null, S0 = null, live = false; const raw = {}, buf = {}, last = {}, fx = [], mu = [], at = (d = 0) => A.currentTime + d, noteOf = new Int8Array(ROOM).fill(4); let hold = null, chord = [], turns = 0, blink = 0, shots = 0, men = 0;
  // the instruments are made beside the page as soon as it is open; if that is not possible, each one is made when it is first needed
  if (!context) try { worker = new Worker(new URL('./desk-worker.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data }) => { if (data) { if (!buf[data[0]]) raw[data[0]] = data[1]; } else { worker.terminate(); worker = null; } }; worker.onerror = () => { worker = null; }; } catch { worker = null; }
  const sample = (k) => { if (buf[k]) return buf[k]; const x = raw[k] || bake(k), b = A.createBuffer(1, x.length, R); b.getChannelData(0).set(x); delete raw[k]; return (buf[k] = b); };
  const gain = (v, to) => { const g = A.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, side = (v, to) => { if (!A.createStereoPanner) return gain(1, to); const n = A.createStereoPanner(); n.pan.value = v; n.connect(to); return n; };
  function wire() {
    // gently squeezed, then a curve that cannot go over the top: up to about half it changes nothing, and it never reaches 0.9
    master = gain(muted ? 0 : 1, A.destination); const N = 4097, c = new Float32Array(N), bend = A.createWaveShaper(); for (let i = 0; i < N; i++) { const x = (i / (N - 1) * 2 - 1) * 2, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.5 ? a : 0.5 + (OUT - 0.5) * Math.tanh((a - 0.5) / (OUT - 0.5))); } bend.curve = c; bend.connect(master);
    const half = gain(0.5, bend); comp = A.createDynamicsCompressor(); comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.14; comp.connect(half);
    const f = gain(0.9, comp), m = tune = gain(0.7, comp); for (const p of [-0.8, -0.4, 0, 0.4, 0.8]) fx.push(side(p, f)); for (const p of [-0.35, 0, 0.35]) mu.push(side(p, m));
  }
  // ---------- playing ----------
  const pool = Array.from({ length: VOICES }, () => ({ src: null, g: null, end: 0, pri: 0, born: 0, music: false, name: '' }));
  function end(v, fade = 0.03) { if (!v?.src) return; const t = at(); if (v.end > t) { const now = v.g.gain.value; v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(now, t); v.g.gain.setTargetAtTime(0, t, fade / 4); try { v.src.stop(t + fade * 2); } catch {} } v.src = null; v.end = 0; }
  /** p: -1 left to 1 right. d: at most so long. rise: comes in slowly. */
  function play(k, { g = 1, rate = 1, p = 0, wait = 0, d = 0, music = false, pri = MIX[k][1], loop = false, rise = 0, off = 0.05 } = {}) {
    const t = at(wait), gap = MIX[k][2]; if (gap) { if (t - (last[k] ?? -9) < gap) return null; last[k] = t; }
    let v = null; for (const q of pool) if (!q.src || q.end <= at()) { v = q; break; } if (!v) { for (const q of pool) if (q.pri < pri && (!v || q.pri < v.pri || (q.pri === v.pri && q.born < v.born))) v = q; if (!v) return null; end(v, 0.015); }
    const b = sample(k), s = A.createBufferSource(), a = A.createGain(), loud = MIX[k][0] * g, long = b.duration / rate; s.buffer = b; s.playbackRate.value = rate; s.loop = loop; if (rise) { a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(loud, t + rise); } else a.gain.setValueAtTime(loud, t);
    const stop = loop ? 1e9 : d && d + off * 4 < long ? t + d + off * 4 : t + long; if (d && !loop && d + off * 4 < long) { a.gain.setTargetAtTime(0, t + d, off); }
    const l = music ? mu : fx; s.connect(a).connect(l[Math.round((Math.max(-1, Math.min(1, p)) + 1) / 2 * (l.length - 1))]); s.start(t); if (!loop && stop < t + long) s.stop(stop); v.src = s; v.g = a; v.end = stop; v.pri = pri; v.born = t; v.music = music; v.name = k; return v;
  }
  /** Not a sound more. For the moment before it lands. */
  function nothing(fade = 0.035) { for (const v of pool) end(v, fade); hold = null; chord.length = 0; band.on = false; }

  // ---------- the band ----------
  const band = { on: false, next: 0, k: 0, mel: 0, ph: 0, lv: 0, spb: 0.45, green: false, wedding: false };
  function strike(step, green, wait = 0.05, all = false) { tune.gain.setTargetAtTime(all ? 1.15 : 0.62 + 0.055 * step, at(), 0.02); Object.assign(band, { on: true, next: at(wait), k: 0, mel: 0, ph: all ? 3 : FIRST[step] ?? 0, lv: all ? 9 : step, green, wedding: all, spb: 60 / (all ? 152 : 126 + step * 3 + (green ? 8 : 0)) }); }
  const sing = (n, d, wait, g, p, wrong) => { const low = n < 64; play(low ? 'humLow' : 'hum', { rate: semi(n - (low ? 60 : 67)) * (wrong ? 1.055 : 1), d: Math.max(0.12, d - 0.09), wait, g, p, music: true, off: 0.035 }); };
  /** Half a beat of music. Everything is counted in half beats. */
  function beat(S, wait) {
    const b = band, L = b.lv, up = S.me.up && !b.wedding, bar = Math.floor(b.mel / 6) % 4, q = b.k % 6, root = up ? 50 : BASS[b.ph][bar], half = b.spb / 2, full = !S.breath, thin = 1 - 0.03 * L;
    if (!up) { const pos = b.mel / 2;
      const line = (ph, g, p) => { for (const [t, n, d] of TUNE[ph]) if (t === pos && n) sing(n, d * b.spb, wait, g, p, b.green && !b.wedding && t === 5); }; // on Green's page one note of each line sits beside the right one
      if (L >= LAYERS.hum) { line(b.ph, 1, b.green ? 0.6 : -0.6); if (full && L >= LAYERS.second) line((b.ph + 3) % 4, 0.5, b.green ? -0.6 : 0.6); if (full && L >= LAYERS.third) line((b.ph + 2) % 4, 0.4, 0); if (full && L >= LAYERS.flute) for (const [t, n, d] of TUNE[b.ph]) if (t === pos && n) play('flute', { rate: semi(n - 74), d: Math.min(0.6, d * b.spb * 0.6), wait, g: 0.8, music: true, off: 0.03 }); }
    }
    if (full) {
      if (q === 0) play('ruler', { rate: semi(root - 50), wait, g: thin, music: true }); else if (q % 2 === 0 && L >= LAYERS.pah) { play('band', { rate: semi(root + 12 - 62), wait, g: 0.8, p: -0.5, music: true }); play('band', { rate: semi(root + 19 - 62), wait: wait + 0.008, g: 0.7, p: 0.5, music: true }); } else if (q === 2 && L < LAYERS.pah) play('band', { wait, g: 0.8, music: true });
      if (L >= LAYERS.pencil && (q % 2 === 0 || L > 6)) play('pencil', { wait, g: (q === 0 ? 1 : 0.6) * thin, rate: q % 2 ? 1.12 : 1, p: 0.6, music: true });
      if (L >= LAYERS.knee && (q === 0 || (L > 7 && q === 3))) play('knee', { wait, g: q ? 0.6 : 1, music: true }); if (L >= LAYERS.tin && q === 4) play('tin', { wait, p: -0.6, music: true }); if (L >= LAYERS.zip && bar === 3 && q === 5 && !up) play('zip', { wait: wait + half - 0.2 > 0 ? wait + half - 0.2 : wait, music: true });
    }
    b.k++; if (!up && ++b.mel >= 24) { b.mel = 0; b.ph = (b.ph + 1) % 4; if (b.wedding) b.on = false; } b.next += half;
  }
  /** Hand up: the tune stops where it is and everybody holds the hanging chord. Hand down: they let go of it. */
  function hang() { if (chord.length) return; [[62, -0.6], [67, 0], [72, 0.6]].forEach(([n, p], i) => { const v = play('held', { rate: semi(n - 67), g: i === 1 ? 1 : 0.7, p, loop: true, rise: 0.16, music: true }); if (v) chord.push([v, v.src]); }); }
  function unhang() { const t = at(); for (const [v, src] of chord) if (v.src === src) { src.playbackRate.setTargetAtTime(src.playbackRate.value * 0.84, t, 0.09); end(v, 0.3); v.src = src; v.end = t + 0.6; v.pri = 0; } // still in its place, so that nothing() can stop it too
    chord.length = 0; }
  const letHold = (f = 0.04) => { if (hold && hold[0].src === hold[1]) end(hold[0], f); hold = null; }, keep = (v) => { letHold(); hold = v ? [v, v.src] : null; };

  // ---------- what happens ----------
  const vary = () => 0.96 + 0.08 * ((turns = (turns * 31 + 17) % 101) / 100), sideOf = (S, x) => Math.max(-1, Math.min(1, (x - S.me.x) / 5)), size = (n, a, b) => (n < a ? 0 : n < b ? 1 : 2);
  const fanfare = (whole) => { const g = whole ? 4.2 : 1.7, u = whole ? 0.135 : 0.11; [69, 71, 73].forEach((n, i) => play('flute', { rate: semi(n - 74), d: u * 0.6, wait: i * u, g, p: 0.4, off: 0.015, pri: 6 })); if (whole) { play('flute', { d: 0.42, wait: 3 * u, g, off: 0.05, pri: 8 }); for (const n of [62, 66, 69]) play(n < 64 ? 'humLow' : 'hum', { rate: semi(n - (n < 64 ? 60 : 67)), d: 0.42, wait: 3 * u, g: 0.8, off: 0.05, pri: 8 }); } };
  const NEW = { bus: 'horn', driver: 'blink', shark: 'shark', parachute: 'chute', rocket: 'rocket', hill: 'hill', volcano: 'lava', belt: 'belt', jetpack: 'jet' };
  /** The ones in here may speak when all the others have to be quiet. */
  const LOUD = {
    beat() { nothing(); mum = true; }, heavy(e) { play('snapped'); if (e.step === 4) play('glide', { wait: 0.06 }); }, // the parachute takes its time; they hum politely until just before the ground
    thump(e, S) {
      mum = false; nothing(0.02); const big = e.by === 'you' ? 2 : e.by === 'flat' ? 0 : e.step === 0 ? 0 : e.step < 7 ? 1 : 2; play(`whump${big}`, { rate: e.by === 'you' ? 0.88 : 1.04 - e.step * 0.015, g: e.by === 'flat' ? 0.62 : e.step === 0 ? 0.7 : 1 });
      if (e.step === 3 && e.by !== 'flat') play('lid', { wait: 0.42, p: 0.4 }); if (e.by === 'you') mum = true;
    },
    clack() { nothing(); mum = true; play('clack', { p: -0.4 }); play('gulp', { wait: 0.9 }); }, ring() { play('red', { wait: 0.05 }); }, flight() { mum = false; play('flight'); },
    vista() { play('wind'); }, youfall() { nothing(); mum = true; play('fall'); }, snap() { play('snap', { wait: 0.2 }); play('snap', { wait: 0.72, g: 0.3, rate: 0.8 }); },
    page(e) { mum = false; if (e.to === 'none') nothing(); play(e.ms > 1300 ? 'pageSlow' : 'page', { rate: e.ms > 1300 ? 1.8 / (e.ms / 1000) : 0.9 / (e.ms / 1000) > 0.8 ? 0.9 / (e.ms / 1000) : 0.8 }); if (e.to === 'none') { mum = true; play('snap', { wait: 0.18, g: 0.22, rate: 0.72 }); } /* it chews twice, with the jaws in look.js */ if (e.to === 'old') { nothing(0.12); play('page', { rate: 0.8 }); play('first', { wait: 0.6, d: 1.7, g: 0.8 }); /* the pen from the very beginning */ play('green1', { wait: 2.3, rate: 0.74, p: 0.8 }); mum = true; } }, // the same laugh, thirty years later
    empty() { nothing(); mum = true; }, loop() { letHold(0.1); keep(play('past')); }, paws() { play('pats', { p: -0.4 }); },
    reach() { keep(play('held', { g: 1.9, loop: true, rise: 2.6 })); }, lets() { letHold(0.1); }, tk() { play('tk'); }, fanfare() { fanfare(true); }, ow() { play('ow'); }, watch() { play('dot', { g: 0.6 }); play('dot', { g: 0.6, rate: 0.84, wait: 0.3 }); },
    bell() { mum = false; play('bell', { p: 0.4 }); play('hooray', { wait: 0.3 }); strike(9, false, 0.25, true); }, sneeze(e, S) { if (e.id === -2) { play('achoo'); return; } play('achoo', { p: e.id >= 0 ? sideOf(S, S.folk[e.id].x) : 0 }); },
  };
  const SOFT = {
    draw(e, S) { if (e.dur > 2) play('first', { rate: 2.2 / e.dur }); else if (e.dur > 0.5) play(men++ % 2 ? 'man' : 'man2', { rate: vary(), p: sideOf(S, S.folk[e.id].x) }); }, shot(e, S) { play(`shot${shots++ % 4}`, { rate: vary(), p: sideOf(S, e.x) }); },
    pop(e, S) { const n = noteOf[e.id] = Math.min(7, e.n - 1); play('po', { rate: semi(NOTES[n] - 62), wait: 0.035, p: sideOf(S, e.x) }); }, land(e, S) { play('p', { rate: semi(NOTES[noteOf[e.id]] - 62) * 0.94, p: sideOf(S, e.x) }); }, er(e, S) { play('er', { wait: 0.45, p: sideOf(S, S.folk[e.id].x) }); },
    heave(e) { play('dot', { g: 0.7, rate: 0.6 + e.n * 0.05 }); play('ooh', { rate: semi([0, 0, 2, 5, 7][e.n] || 0), wait: 0.03 }); }, rise() { play('whoa'); }, hand() { play('up'); }, let() { play('down'); letHold(0.03); },
    gather() { keep(play('color', { p: 0.2 })); }, full(e, S) { play('dot'); if (S.it.step === 2 && S.it.mode !== 'come' && !blink++) play('blink', { wait: 0.08 }); }, // he indicates before he falls
    drop() { letHold(); unhang(); }, plop() {}, scribble(e, S) { play('mess', { rate: vary(), p: sideOf(S, e.x) }); },
    laugh(e, S) { const blue = e.side < 0; play(`${blue ? 'blue' : 'green'}${blue ? size(e.n, 4, 9) : size(e.n, 3, 6)}`, { wait: blue ? 0.2 : e.n === 3 ? 0.62 : 0.34, p: e.side * 0.8, rate: vary() }); }, gasp(e) { play('gasp', { wait: 0.09, p: e.side * 0.8 }); },
    add(e) { play('mess', { g: 1.6, p: e.side * 0.5 }); play(NEW[e.what], { wait: 0.1, p: e.side * 0.4 }); }, closing(e) { keep(play('circle', { rate: 2200 / e.ms })); }, catch() { letHold(0.02); play('tk'); }, squash() { letHold(0.02); play('squash'); },
    shy(e, S) { play('shy', { p: sideOf(S, S.folk[e.id].x) }); play('shuffle', { wait: 0.3 }); }, ask(e) { play('ask', { p: -0.3 }); }, clap(e) { play('clap', { p: -0.2 }); play('ah', { wait: 0.07, p: -0.3, rate: semi([0, 0, 2, 4, 7][e.n] ?? 7) }); }, bonk() { play('spoon', { p: -0.2 }); play('uh', { wait: 0.05, p: -0.3 }); },
    breath(e, S) { play('gasp', { g: 0.5, rate: 1.3, p: e.id >= 0 ? sideOf(S, S.folk[e.id].x) : 0 }); }, bag(e) { play('po', { rate: semi(NOTES[e.n % 8] - 62), p: ((e.n * 3) % 5 - 2) / 2.5 }); },
    almost() { fanfare(false); }, dog(e) { if (e.pose === 'sleep') play('snore', { wait: 0.4, p: -0.3 }); else if (e.pose !== 'hide') play('pant', { p: -0.4 }); }, pal() { play('pal', { p: -0.5 }); },
  };
  const awake = () => { if (A && !context && !paused && A.state !== 'running' && A.state !== 'closed') A.resume?.().catch?.(() => {}); };
  return {
    /** From a click only: browsers want that. */
    start() { try { if (!A) { if (navigator.audioSession) navigator.audioSession.type = 'playback'; /* iPhone: also when it is switched to silent, like the rest of Fluffdown; the note button mutes */ A = new (globalThis.AudioContext || globalThis.webkitAudioContext)({ latencyHint: 'interactive' }); for (const k of ['pointerup', 'keydown', 'touchend']) addEventListener(k, awake, { passive: true }); } if (!master) wire(); nothing(); mum = false; blink = 0; shots = men = 0; turns = 0; live = true; awake(); } catch { live = false; } },
    event(e, S) { if (!live || (!context && A.state !== 'running')) return; const f = LOUD[e.k] || (mum ? null : SOFT[e.k]); f?.(e, S); if (e.k === 'pop') noteOf[e.id] = Math.min(7, e.n - 1); },
    /** Once per step: the tune, and the hand in it. */
    tick(S) {
      if (!live || (!context && A.state !== 'running')) return; const P = S.phase, sky = P === 'open' || P === 'play', heavy = S.it.mode === 'poise' || S.it.mode === 'fall'; if (mum && sky && !heavy && S.it.mode !== 'none' && P === 'play') mum = false; const may = sky && !mum && (P === 'play' ? S.it.mode !== 'none' : S.pt > 5.4);
      if (may && !band.on && !band.wedding) strike(S.step, S.ink === 'green', P === 'open' ? 0.05 : S.ink === 'green' ? 0.75 : 0.55); if (!may && band.on && !band.wedding) band.on = false; if (P === 'open' && band.wedding) band.wedding = false; if (band.on && band.wedding && P !== 'land') band.on = false;
      if (S.me.up && !mum && !S.fall.on && (may || (P === 'vista' && S.me.pal))) hang(); else if (chord.length) unhang();
      if (P === 'empty' && hold?.[0].name === 'held' && !S.me.up) letHold(0.12); if (band.on) { const now = at(); if (band.next < now - 0.05) { const n = Math.ceil((now - band.next) / (band.spb / 2)); band.next += n * band.spb / 2; } for (let i = 0; band.on && band.next < now + 0.1 && i < 4; i++) beat(S, band.next - now); }
    },
    mute(m) { muted = !!m; if (master) master.gain.setTargetAtTime(m ? 0 : 1, at(), 0.015); }, pause(p) { paused = !!p; if (!A || context) return; if (p) A.suspend?.().catch?.(() => {}); else awake(); },
    /** For tests: how many are sounding, and what each event is for. */
    get voices() { let n = 0; if (A) for (const v of pool) if (v.src && v.end > at() && v.born <= at()) n++; return n; }, handles: [...Object.keys(LOUD), ...Object.keys(SOFT)], names: Object.keys(DESK), mix: MIX,
  };
}
