// npm run sound: makes every song and effect with ElevenLabs, then fits the songs to the dance charts.
// Raw takes are kept in sound-raw/, so running it again only makes what is missing. Redo some: npm run sound -- hit moon
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const RAW = 'sound-raw', OUT = 'public/audio', SR = 44100;
const cli = (a) => promisify(execFile)('elevenlabs', a, { maxBuffer: 1e8 });
const ff = (a, input) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { input, maxBuffer: 1e9 });

const NO = ['vocals', 'singing', 'lyrics', 'rap', 'tempo changes', 'rubato', 'half-time', 'ambient drift', 'lo-fi hiss', 'long fade'];
const part = (beats, text, ...styles) => ({ beats, text, styles });
const SONGS = {
  peach: { bpm: 116, key: 'F major', base: ['cartoon street funk', 'nu-disco', 'live slap bass', 'brass section stabs', 'clavinet', 'four on the floor kick', 'tight handclaps', 'playful and cheeky'], parts: [
    part(16, '[Intro]', 'filtered clavinet riff', 'finger snaps', 'light hi-hat', 'anticipation'), part(32, '[Groove]', 'full funk groove', 'bouncy slap bass lead', 'short horn answers'), part(16, '[Build]', 'snare roll getting faster', 'rising horns', 'rising filter sweep'), part(32, '[Drop]', 'huge brass hook', 'maximum energy', 'party whistles', 'fat bass'),
    part(16, '[Solo one]', 'stripped to drums and bass', 'wah guitar licks'), part(16, '[Solo two]', 'drums and bass', 'squelchy synth solo'), part(32, '[Finale]', 'biggest brass hook', 'extra percussion', 'triumphant', 'maximum energy'), part(8, '[Ending]', 'one final brass hit then ring out', 'hard stop')] },
  moon: { bpm: 124, key: 'A minor', base: ['midnight house', 'uk garage bassline', 'rooftop party at night', 'rubbery sub bass', 'four on the floor kick', 'crisp shuffled hats', 'glassy synth stabs', 'cool and mischievous'], parts: [
    part(16, '[Intro]', 'muted synth chords', 'ticking hats', 'distant siren sweep'), part(32, '[Groove]', 'rolling garage bass', 'organ stabs', 'steady kick'), part(16, '[Build]', 'snare roll getting faster', 'rising synth', 'filter opening'), part(32, '[Drop]', 'massive wobbling bass hook', 'maximum energy', 'bright lead synth'),
    part(16, '[Solo one]', 'only drums and sub bass', 'vinyl scratches'), part(16, '[Solo two]', 'drums and bass', 'talkbox style synth licks'), part(32, '[Finale]', 'biggest bass hook', 'euphoric chords', 'maximum energy'), part(8, '[Ending]', 'one final stab then echo out', 'hard stop')] },
  sauce: { bpm: 104, key: 'G dorian', base: ['spicy carnival dancehall', 'brass band', 'steel pan', 'talking drum', 'heavy kick on every beat', 'cowbell', 'distorted bass', 'hot, rude and funny'], parts: [
    part(16, '[Intro]', 'solo cowbell and shakers', 'low brass growl'), part(32, '[Groove]', 'steel pan melody', 'stomping bass', 'steady kick'), part(16, '[Build]', 'snare roll getting faster', 'rising brass', 'crowd stomps'), part(32, '[Drop]', 'explosive tuba and trumpet hook', 'maximum energy', 'carnival drums'),
    part(16, '[Solo one]', 'only drums and bass', 'cheeky trombone slides'), part(16, '[Solo two]', 'drums and bass', 'steel pan solo'), part(32, '[Finale]', 'biggest brass hook', 'carnival whistles', 'maximum energy'), part(8, '[Ending]', 'one final brass hit then ring out', 'hard stop')] },
  lounge: { bpm: 96, loop: 32, key: 'F major', base: ['laid-back cartoon funk', 'upright bass', 'brushed drums', 'steady soft kick', 'vibraphone', 'muted trumpet', 'warm rooftop afternoon', 'relaxed swagger'], parts: [part(8, '[Intro]', 'already grooving'), part(40, '[Groove]', 'steady loop', 'constant energy')] },
  court: { bpm: 122, loop: 32, key: 'G major', base: ['upbeat sporty breakbeat funk', 'surf guitar', 'hammond organ', 'driving bass', 'four on the floor kick', 'tambourine', 'handclaps', 'sunny competition'], parts: [part(8, '[Intro]', 'already grooving'), part(40, '[Groove]', 'steady loop', 'constant energy')] },
};
// name: [what it is, seconds, loudness]. A letter at the end is another take of the same moment; the game shuffles them.
// Hits happen sixty times a match, so nothing here may ring: people, claps, thumps and scratches, no bells or boings.
const DRY = ', dry, close, no melody, no bell, no boing, no ringing tone';
const FX = {
  tap: ['single crisp finger snap' + DRY, 0.5, 0.4], shut: ['single quick flick of a playing card' + DRY, 0.5, 0.4], chat: ['two quick finger snaps' + DRY, 0.5, 0.4],
  grade0a: ['DJ record scratch stop, one sharp rip, music cut off' + DRY, 0.7, 0.6], grade0b: ['person tripping and falling flat with a heavy body thud, slapstick' + DRY, 0.8, 0.7], grade0c: ['small crowd going OOF together, one short shout, comedic' + DRY, 0.7, 0.6],
  grade1a: ['one single hand clap' + DRY, 0.5, 0.35], grade1b: ['one single hand clap with a foot stomp' + DRY, 0.5, 0.38],
  grade2a: ['group of friends shouting HEY once, short and sharp, with one clap' + DRY, 0.6, 0.5], grade2b: ['group of friends shouting HO once, short and sharp, with one stomp' + DRY, 0.6, 0.5],
  grade3a: ['excited crowd shouting OHHH once, hyped, with a huge clap' + DRY, 0.9, 0.7], grade3b: ['excited crowd shouting WOO once, hyped, with a deep drum thump' + DRY, 0.9, 0.7], grade3c: ['comic book punch impact with crowd shouting YEAH once' + DRY, 0.9, 0.7],
  count: ['one deep stadium stomp and clap together' + DRY, 0.6, 0.65], go: ['short reggae dancehall air horn blast, hyped', 0.9, 0.55], super: ['cartoon super move: huge inhale then enormous comic explosion with crowd screaming', 2, 0.85],
  whoosh: ['fast paddle swinging through air, single short whoosh' + DRY, 0.5, 0.4], hita: ['wooden paddle smacking a tennis ball, single punchy thwack' + DRY, 0.5, 0.65], hitb: ['racket hitting a tennis ball hard, single dull thump' + DRY, 0.5, 0.65], smash: ['massive tennis smash, whip crack and deep cannon boom, single', 0.9, 0.9], bounce: ['tennis ball landing on clay, one soft dull thud' + DRY, 0.5, 0.3],
  point: ['stadium crowd exploding in celebration with an air horn, sudden start', 1.8, 0.75], lead: ['crowd going WOOOAH rising with excitement, sudden start, no music', 1.2, 0.55], aww: ['small outdoor crowd groaning together in disappointment, comedic, no words', 1.6, 0.6],
  lose: ['short comedic sad trombone wah wah wah waaah, cartoon defeat', 2.6, 0.7], roll: ['tense short snare drum roll building up, ends on a cymbal choke', 1.4, 0.6], cheer: ['small outdoor crowd bursting into an excited cheer with whistles, no words', 2.6, 0.6], win: ['short triumphant cartoon funk brass fanfare with a cheering crowd, victory', 3, 0.75],
};
// The announcer: a stock ElevenLabs voice, nobody's clone.
const HOST = 'IKne3meq5aSn9XLyUdCD';
const LINES = { dance: "Let's DANCE!", tennis: 'Game ON!', perfecta: 'PERFECT!', perfectb: 'OHHH, yes!', perfectc: 'Beautiful!', missa: 'Ooooh, MISSED it!', missb: 'Oh NO!', missc: 'What was THAT?!', fire: "You're on FIRE!", legend: 'LEGENDARY!', lead: 'You take the LEAD!', behind: "They're AHEAD! Come on!", solo: 'YOUR solo! Go CRAZY!', drop: 'Here... we... GO!', final: 'DOUBLE points!', super: 'SUPER MOVE!', pointa: 'POINT! Get IN!', pointb: 'What a SHOT!', losta: 'Ohhh, so close!', lostb: 'They got you!', matchpt: 'MATCH point!', who: 'And the winner is...', win: 'YOU WIN! YOU WIN!', lose: 'You LOSE! Ha! Go again!', tie: "It's a TIE!" };

const pcm = (f, extra = []) => { const b = ff(['-i', f, ...extra, '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-']); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const save = (x, f, rate = '128k') => ff(['-f', 'f32le', '-ac', '2', '-ar', String(SR), '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, f], Buffer.from(x.buffer, x.byteOffset, x.byteLength));
const gain = (x, peak) => { let m = 1e-6; for (const v of x) m = Math.max(m, Math.abs(v)); const g = peak / m; for (let i = 0; i < x.length; i++) x[i] *= g; return x; };
/** Same average loudness for every song, so none jumps out, and never clipped. */
const level = (x, rms = 0.14) => { let e = 0, m = 0; for (const v of x) { e += v * v; m = Math.max(m, Math.abs(v)); } const g = Math.min(rms / Math.sqrt(e / x.length), 0.95 / m); for (let i = 0; i < x.length; i++) x[i] *= g; return x; };
const HOP = 220, FPS = SR / HOP;
/** How hard the low drums and the bright drums strike, every 5 ms, each scaled so its average is 1. */
function strikes(x) {
  const kl = 1 - Math.exp(-6.283 * 140 / SR), kh = 1 - Math.exp(-6.283 * 3000 / SR), n = Math.floor(x.length / 2 / HOP), lo = new Float32Array(n), hi = new Float32Array(n); let a = 0, b = 0, c = 0;
  for (let i = 0; i < n; i++) { let s = 0, h = 0; for (let j = 0; j < HOP; j++) { const v = (x[(i * HOP + j) * 2] + x[(i * HOP + j) * 2 + 1]) / 2; a += (v - a) * kl; b += (a - b) * kl; c += (v - c) * kh; s += b * b; h += (v - c) * (v - c); } lo[i] = Math.sqrt(s / HOP); hi[i] = Math.log1p(200 * Math.sqrt(h / HOP)); }
  const rise = (e) => { const o = new Float32Array(n); let m = 0; for (let i = 2; i < n; i++) m += o[i] = Math.max(0, e[i] - e[i - 2]); m = m / n || 1; for (let i = 0; i < n; i++) o[i] /= m; return o; }; return [rise(lo), rise(hi)];
}
/** Real tempo and where the first beat falls. Tempo uses all drums, on beats and half beats; the beat itself is where the low drums land. */
export function measure(x, bpm) {
  const [lo, hi] = strikes(x), N = lo.length, all = lo.map((v, i) => v + hi[i]);
  const pull = (q) => { let t = 0; for (const h of [1, 2]) { let r = 0, i = 0, w = 0; for (let n = 0; n < N; n++) { const p = 6.28318530718 * q / 60 * h * n / FPS; r += all[n] * Math.cos(p); i += all[n] * Math.sin(p); w += all[n]; } t += Math.hypot(r, i) / (w || 1); } return t; };
  let best = [0, bpm]; const scan = (c, w, s) => { for (let q = c - w; q <= c + w; q += s) { const v = pull(q); if (v > best[0]) best = [v, q]; } }; scan(bpm, bpm * 0.05, 0.1); scan(best[1], 0.1, 0.01);
  const f = best[1] / 60, B = 64, phase = (a, b) => { const h = new Float32Array(B), s = new Float32Array(B); for (let n = a; n < b; n++) h[Math.floor(((n / FPS * f) % 1) * B) % B] += lo[n] + 0.35 * hi[n]; let m = 0; for (let k = 0; k < B; k++) { for (let d = -2; d <= 2; d++) s[k] += h[(k + d + B) % B] * (3 - Math.abs(d)); if (s[k] > s[m]) m = k; } return [(m + 0.5) / B, s[m] / (s.reduce((p, v) => p + v) / B)]; };
  const [first, sure] = phase(0, N), W = Math.round(FPS * 32 / f); let drift = 0; for (let a = 0; a + W < N; a += W) { const [p, c] = phase(a, a + W); if (c < 1.8) continue; const d = ((p - first) % 1 + 1.5) % 1 - 0.5; if (Math.abs(d) < 0.2) drift = Math.max(drift, Math.abs(d) / f * 1000); }
  return { bpm: best[1], first: first / f, sure, drift };
}
/** Stretch to the exact tempo and slide so a beat lands on zero. */
export function fit(file, bpm) {
  const m = measure(pcm(file), bpm), x = pcm(file, ['-af', `atempo=${(bpm / m.bpm).toFixed(6)}`]), again = measure(x, bpm), beat = 60 / bpm, s = again.first > beat / 2 ? again.first - beat : again.first, n = Math.round(s * SR);
  if (n >= 0) return { x: x.slice(n * 2), m, again }; const y = new Float32Array(x.length - n * 2); y.set(x, -n * 2); return { x: y, m, again };
}
export function loopOf(x, bpm, beats, from = 8) { const L = Math.round(beats * 60 / bpm * SR), s = Math.round(from * 60 / bpm * SR), F = Math.round(0.03 * SR), y = x.slice(s * 2, (s + L) * 2); for (let i = 0; i < F * 2; i++) { const w = Math.floor(i / 2) / F; y[y.length - F * 2 + i] = y[y.length - F * 2 + i] * Math.cos(w * 1.5708) + (x[(s - F) * 2 + i] || 0) * Math.sin(w * 1.5708); } return y; }

async function main() {
  const redo = process.argv.slice(2); fs.mkdirSync(RAW, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
  const failed = [], man = { songs: {}, fx: {} }, jobs = [], want = (name, args) => { if (!fs.existsSync(`${RAW}/${name}.mp3`) || redo.includes(name)) jobs.push([name, args]); }, get = (name) => fs.existsSync(`${RAW}/${name}.mp3`) ? `${RAW}/${name}.mp3` : null;
  const make = async ([name, args]) => { const f = `${RAW}/${name}.mp3`, tmp = `${RAW}/${name}.part.mp3`; try { await cli([...args, '-o', tmp]); fs.renameSync(tmp, f); console.log(`made ${name}`); } catch (e) { fs.rmSync(tmp, { force: true }); failed.push(name); console.log(`failed ${name}\n  ${String(e.stderr || e.stdout || e.message).trim().slice(0, 400)}`); } };
  for (const [id, s] of Object.entries(SONGS)) want(id, ['music', 'compose', '--output-format', 'mp3_44100_128', '--json', JSON.stringify({ model_id: 'music_v2_5', music_prompt: null, composition_plan: { chunks: s.parts.map((p) => ({ text: p.text, duration_ms: Math.max(3000, Math.round(p.beats * 60000 / s.bpm)), positive_styles: ['instrumental', `exactly ${s.bpm} bpm`, 'steady metronomic tempo', s.key, ...s.base, ...p.styles], negative_styles: NO })) } })]);
  for (const [id, [text, secs]] of Object.entries(FX)) want(id, ['text-to-sound-effects', 'convert', '--text', text, '--duration-seconds', String(secs), '--prompt-influence', '0.6', '--output-format', 'mp3_44100_128']);
  for (const [id, line] of Object.entries(LINES)) want(`v_${id}`, ['text-to-speech', 'convert', '--voice-id', HOST, '--model-id', 'eleven_v3', '--text', `[shouting] [excited] ${line}`, '--output-format', 'mp3_44100_128']);
  const only = process.env.ONLY?.split(','); let queue = only ? jobs.filter((j) => only.includes(j[0])) : jobs;
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) await make(queue.shift()); }));
  for (const [id, s] of Object.entries(SONGS)) {
    const f = get(id); if (!f) continue;
    const { x, m, again } = fit(f, s.bpm), y = level(s.loop ? loopOf(x, s.bpm, s.loop) : x); save(y, `${OUT}/${id}.mp3`); man.songs[id] = { secs: y.length / 2 / SR, loop: !!s.loop };
    console.log(`  ${id}: came back at ${m.bpm.toFixed(2)} bpm, wanted ${s.bpm}; beat strength ${again.sure.toFixed(1)}x, worst drift ${again.drift.toFixed(0)} ms${again.sure < 1.5 || again.drift > 45 ? `  <- shaky, try: npm run sound -- ${id}` : ''}`);
  }
  for (const [id, [, , vol]] of [...Object.entries(FX), ...Object.keys(LINES).map((k) => [`v_${k}`, [0, 0, 0.8]])]) {
    const f = get(id); if (!f) continue;
    let x = pcm(f), pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); let i = 0; while (i < x.length && Math.abs(x[i]) < pk * 0.06) i++; let e = x.length - 1; while (e > i && Math.abs(x[e]) < pk * 0.01) e--; x = gain(x.slice(Math.max(0, (i >> 1) - 60) * 2, Math.min(x.length, ((e >> 1) + 1200) * 2)), vol); save(x, `${OUT}/${id}.mp3`, '96k'); man.fx[id] = { secs: x.length / 2 / SR };
  }
  for (const f of fs.readdirSync(OUT)) if (f.endsWith('.mp3') && !man.songs[f.slice(0, -4)] && !man.fx[f.slice(0, -4)]) fs.rmSync(`${OUT}/${f}`); // sounds the game no longer uses
  fs.writeFileSync(`${OUT}/manifest.json`, JSON.stringify(man)); console.log(`\n${Object.keys(man.songs).length} of 5 songs and ${Object.keys(man.fx).length} of ${Object.keys(FX).length + Object.keys(LINES).length} effects are in the game.${failed.length ? ` Could not make: ${failed.join(', ')}.` : ''}`); if (failed.length) process.exitCode = 1;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
