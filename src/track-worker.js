// Runs body, hand and face tracking off the main thread. Frames arrive, numbers leave, frames are closed.
import { FilesetResolver, PoseLandmarker, HandLandmarker, FaceDetector } from '@mediapipe/tasks-vision';
import { model, count, POSE, HAND, FACE } from './models.js';
let fs, n = 0, gone = 0, wristAt = -1e9; const got = {}, bring = (u) => (got[u] ||= model(u, moving).catch((e) => { delete got[u]; throw lost(e); })), M = {}, making = {}, KIND = { pose: [PoseLandmarker, POSE, { numPoses: 1, minPoseDetectionConfidence: 0.4, minPosePresenceConfidence: 0.4, minTrackingConfidence: 0.4 }], hand: [HandLandmarker, HAND, { numHands: 2 }], face: [FaceDetector, FACE, { minDetectionConfidence: 0.45, minSuppressionThreshold: 0.3 }] };
// ---------- what this device can do ----------
/** Only a real fault of the device is final. A download that broke off may heal, and is marked with `lost`. */
const lost = (e) => { const x = e instanceof Error ? e : new Error(String(e)); x.lost = true; return x; }, nap = (ms) => new Promise((r) => setTimeout(r, ms));
/** What an old device is missing, in one word, or ''. Then no second try can help (iPhones before iOS 17). `webgl?` is the one that may only be busy: the graphics chip gives nothing just now. */
function lacks() {
  if (typeof WebAssembly === 'undefined') return 'wasm'; if (typeof OffscreenCanvas === 'undefined') return 'canvas'; const get = (k) => { try { return new OffscreenCanvas(1, 1).getContext(k); } catch { return null; } }; if (!get('2d')) return 'canvas';
  const g = get('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return g ? '' : typeof WebGL2RenderingContext === 'undefined' ? 'webgl' : 'webgl?';
}
/** Bytes are coming in: the page sees that a slow line is slow, and not dead. took: how long downloads (load) and setting up (set) took, in ms, apart from each other. */
let movedAt = -1e9; const moving = () => { const t = performance.now(); if (t - movedAt > 400) { movedAt = t; postMessage({ moving: true }); } }, took = { load: {}, set: {} }, clock = (o, k, p) => { const t = performance.now(); return p.then((v) => { took[o][k] = Math.round(performance.now() - t); return v; }); };

// ---------- setting up ----------
// MediaPipe's loader puts a "factory" on `self` and uses it up. A module only runs once, so for the second tracker (or the CPU after a failed GPU) it would be missing: put it back each time, and set up one tracker at a time.
let factory, engine, line = Promise.resolve(), under = '';
/** An empty picture. The very first look is the slow one, because everything gets compiled: it happens on this, and not in the middle of play. */
const blank = () => { const c = new OffscreenCanvas(320, 240); c.getContext('2d').fillRect(0, 0, 320, 240); return c; };
/** The engine is downloaded together with the models and compiled once for all three. Left alone MediaPipe starts only when the first model is there, and compiles it three times. */
const power = () => (engine ||= clock('load', 'engine', (async () => {
  const get = async () => { const r = await fetch(fs.wasmBinaryPath).catch((e) => { throw lost(e); }); if (!r.ok) throw lost(new Error(`engine ${r.status}`)); count(r, moving); return r; };
  try { return await WebAssembly.compileStreaming(await get()); } catch (e) { if (e.lost) throw e; const b = await (await get()).arrayBuffer().catch((x) => { throw lost(x); }); return WebAssembly.compile(b); }
})()).catch((e) => { engine = null; throw e; }));
/**
 * One tracker on the graphics chip or the processor. It always gets its own canvas from us: without one MediaPipe reads the NAME of the browser, and for Chrome, the Google app, Firefox or Edge on an iPhone it reaches for `document`, which a worker does not have.
 * That was the "Tracking didn't load" of 24 December. For the same reason it gets no address for its loader (it would add a script to the page). Test: test/iphone.test.js
 */
async function build(K, o, buffer, delegate) {
  const wasm = await power(); let x; self.ModuleFactory = factory;
  try { x = await new Promise((ok, no) => { self.Module = { instantiateWasm: (imports, done) => { WebAssembly.instantiate(wasm, imports).then((i) => done(i, wasm), no); return {}; } }; K.createFromOptions({ ...fs, wasmLoaderPath: '' }, { baseOptions: { modelAssetBuffer: buffer, delegate }, canvas: new OffscreenCanvas(1, 1), runningMode: 'VIDEO', ...o }).then(ok, no); }); x.detectForVideo(blank(), 1); return x; } catch (e) { try { x?.close(); } catch {} throw e; }
}
/** Sets one tracker up, once. If its download fails, everything else goes on, and it may be tried again a little later. If the device cannot do it, it is tried once more and then left alone: every try stops everything for a second. */
const make = (k) => (M[k] ? Promise.resolve(M[k]) : (making[k] ||= (async () => {
  const [K, url, o] = KIND[k], [b] = await Promise.all([clock('load', k, bring(url)), power()]), before = line; let free, bad; line = new Promise((r) => { free = r; }); await before; under = k;
  postMessage({ making: k }); /* this blocks everything for a second or more: the page must not think that we died */ try { for (const delegate of SORT[k] || ['GPU', 'CPU']) try { const x = await clock('set', k, build(K, o, b.slice(), delegate)); how[k] = delegate; got[url] = undefined; return (M[k] = x); } catch (e) { bad = e; } throw bad; } finally { under = ''; postMessage({ made: k, took }); free(); }
})().catch((e) => { if (!e.lost) failed[k] = (failed[k] || 0) + 1; setTimeout(() => { making[k] = null; }, 15000); throw e; })));
// The face model is so small that the processor is twice as fast as sending it to the graphics chip, which is busy drawing the game. The hand model is the other way round.
const SORT = { face: ['CPU', 'GPU'] }, how = {}, failed = {}; let now = []; /* what may be fetched at present, see init */ const want = (k) => { if (now.includes(k) && !M[k] && !making[k] && !(failed[k] > 1)) make(k).catch(() => {}); };
/**
 * What this game needs first gets the line for itself, together with the engine; only the tiny face model comes along. If something else is there sooner and the first one is still on its way, play starts with that: a face can already steer.
 * Whatever this game can do without comes last, when nothing it needs is still on its way.
 * cpu: the graphics chip has let us down before, so use the processor.
 */
async function init({ init: origin, first, cpu }) {
  const no = lacks(); if (no) throw Object.assign(new Error(`This device has no ${no}`), { why: no });
  if (cpu) for (const k of ['pose', 'hand', 'face']) SORT[k] = ['CPU']; fs ||= await FilesetResolver.forVisionTasks(`${origin}${__MP__}`, true); for (const k of first.filter((k, i) => !i || k === 'face')) bring(KIND[k][1]).catch(() => {}); power().catch(() => {}); factory ||= (await import(/* @vite-ignore */ fs.wasmLoaderPath).catch((e) => { throw lost(e); })).default;
  now = first; const [a, ...more] = first, late = async () => { await nap(300); while (under === a) await nap(40); }, all = [make(a), ...more.map((k) => (k === 'face' ? make(k) : bring(KIND[a][1]).catch(() => {}).then(() => make(k))))]; Promise.allSettled(all).then(() => { now = ['pose', 'hand', 'face']; for (const k of now) want(k); });
  try { await Promise.any([all[0], ...all.slice(1).map((p) => p.then(late))]); } catch (e) { if (first.includes('pose')) throw e; await make('pose').catch((x) => { throw new AggregateError([...e.errors, x]); }); } // any one of them is enough to start playing
  postMessage({ ready: true, took });
}
/** Why it did not work, for the page: `lost` may heal, everything else is the device. */
const sorry = (e) => { const l = e?.errors || [e]; return { error: l.map((x) => String(x?.message || x)).join(' | '), lost: l.some((x) => x?.lost), why: e?.why || 'setup' }; };
/**
 * DARK AND GRAINY PICTURES. The models shrink every picture to 128 to 224 dots themselves, and they do it by picking single dots. In a dark room every dot is mostly grain: the same player was found in 0 of 100 full pictures, but in 76 of
 * 100 when the picture had been shrunk SMOOTHLY first, because then many dots are averaged into one (making it brighter does not help, that makes the grain brighter, too). Once found, the full picture mostly does to follow a body, but arms are placed better, and hands are kept at all, in a small one.
 * dim: the page says that the picture is dark (src/tracking.js).
 * So whoever finds nothing takes turns: the full picture, a small smooth one, another size. Never waiting: the next picture is the next try.
 */
const TRY = { pose: [0, 0, 160, 0, 160, 320], hand: [0, 0, 0, 160, 0, 256] }, DIM = { pose: [320, 160, 0, 160], hand: [160, 160, 160, 0] } /* the first one also follows somebody who has been found */, miss = { pose: 0, hand: 0 }, small = {}; let dim = false;
const smooth = (frame, w) => { const h = Math.max(1, Math.round(w * frame.height / frame.width)), p = (small[w] ||= (() => { const c = new OffscreenCanvas(w, h); return { c, g: c.getContext('2d', { alpha: false, willReadFrequently: true }) }; })()); if (p.c.height !== h) p.c.height = h; p.g.imageSmoothingEnabled = true; p.g.imageSmoothingQuality = 'high'; p.g.drawImage(frame, 0, 0, w, h); return p.c; };
/** The picture for this look. */
const turn = (k, frame) => { const l = (dim ? DIM : TRY)[k], w = l[miss[k] % l.length]; return w && w < frame.width ? smooth(frame, w) : frame; };
const HEAD_ARMS = [0, 11, 12, 13, 14, 15, 16]; let somebody = 0;
/** Where is the body? If the model holds on to a place where nobody can be recognised (a coat, a shadow, grain), it is shown an empty picture after half a second: then it lets go and searches again. */
function body(frame, t) {
  const r = M.pose.detectForVideo(turn('pose', frame), t), l = r.landmarks[0]; if (!l) { miss.pose++; somebody = t; } else { miss.pose = 0; if (HEAD_ARMS.some((i) => seen(l[i]))) somebody = t; else if (t - somebody > 500) { M.pose.detectForVideo(blank(), t + 0.4); miss.pose = 1; somebody = t; } } return r;
}
/**
 * Where to look closely. The face detector shrinks a picture to 128 dots, so a face two metres away would be five dots wide: once it knows where the face is it only gets that part, and sees every face equally well.
 * Hands of somebody far away get the same help. Places are parts of the whole picture, 0 to 1, y down.
 */
class Eyes {
  constructor() { this.a = 1.333; this.pads = {}; this.reset(); }
  reset() { this.f = null; this.at = -1e9; this.turn = 0; this.r = null; this.on = false; this.zoom = 1; }
  /** A small canvas that lives in ordinary memory. On the graphics chip every cut-out would have to queue behind the drawing of the game: ten times slower on a busy computer. */
  pad(k, w, h) { return (this.pads[k] ||= (() => { const c = new OffscreenCanvas(w, h); return { c, g: c.getContext('2d', { alpha: false, willReadFrequently: true }) }; })()); }
  cut(frame, b, k) { const { c, g } = k === 'hand' ? this.pad(k, 512, 384) : this.pad(k, 192, 192); g.fillStyle = '#777'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(frame, -b.x / b.w * c.width, -b.y / b.h * c.height, c.width / b.w, c.height / b.h); return c; }
  square(x, y, side) { return { x: x - side / this.a / 2, y: y - side / 2, w: side / this.a, h: side }; } // side in picture heights
  /** Finds the face: six points of the whole picture, or null. Right after losing it, look at the same spot; then the whole picture and closer parts of it take turns. */
  face(M, frame, t) {
    let b = null; const f = this.f, a = this.a; if (f && t - this.at < 260) b = this.square(f.x, f.y, Math.min(1.1, Math.max(0.2, f.w * 3.2))); else { this.on = false; const n = this.turn++, h = this.near; if (h && t - h.t < 1500 && n % 2) b = this.square(h.x, h.y, h.w * 4); else if (n % 2) { const i = (n >> 1) % 4, side = i ? 0.6 : 0.95; b = this.square([0.5, 0.5, 0.5 - 0.22, 0.5 + 0.22][i], i ? 0.4 : 0.5, side); } }
    const D = M.detectForVideo(b ? this.cut(frame, b, 'face') : this.turn % 4 === 3 ? smooth(frame, 320) : frame, t).detections.map((d) => { const k = d.keypoints.map((p) => (b ? { x: b.x + p.x * b.w, y: b.y + p.y * b.h } : { x: p.x, y: p.y })); if (k.length < 6) return null; const w = Math.max(Math.hypot((k[4].x - k[5].x) * a, k[4].y - k[5].y), Math.hypot((k[0].x - k[1].x) * a, k[0].y - k[1].y) * 1.9); return { k, x: (k[4].x + k[5].x + k[2].x) / 3, y: (k[4].y + k[5].y + k[2].y) / 3, w, q: d.categories[0]?.score || 0.5 }; }).filter((d) => d && d.w > 0.015);
    if (!D.length) return null; const on = f && t - this.at < 1200, far = (d) => Math.hypot((d.x - f.x) * a, d.y - f.y) / f.w + Math.abs(Math.log(d.w / f.w)) * 2; // stay with the same person; at first, take whoever is nearest to the camera and the middle
    const d = D.sort((p, q) => (on ? far(p) - far(q) : (q.w * q.q - Math.abs(q.x - 0.5) * 0.08) - (p.w * p.q - Math.abs(p.x - 0.5) * 0.08)))[0]; if (on && far(d) > 2.2 && t - this.at < 700) return null; this.f = d; this.at = t; this.on = true; return d.k;
  }
  /** The body model saw somebody: look there. */
  hint(l, t) { const w = Math.hypot((l[7].x - l[8].x) * this.a, l[7].y - l[8].y), sw = Math.hypot((l[11].x - l[12].x) * this.a, l[11].y - l[12].y); if (seen(l[0])) this.near = { x: l[0].x, y: l[0].y, w: Math.max(w, sw * 0.38, 0.03), t }; }
  /** The part of the picture where this person can hold up a hand, if they are far away; it stays put while they do. */
  reach(t) {
    const f = this.f; if (!f || t - this.at > 1500) { this.r = null; this.zoom = 1; return null; } const cm = f.w / 14.4, h = 88 * cm; if (h > (this.r ? 0.66 : 0.58)) { this.r = null; this.zoom = 1; return null; }
    const r = this.r, y = f.y + 14 * cm, c = r && Math.hypot((f.x - r.fx) * this.a, f.y - r.fy) / cm; if (r && c < 14 && Math.abs(Math.log(f.w / r.fw)) < 0.25) return r.b; const w = h * 4 / 3 / this.a, b = { x: Math.max(Math.min(f.x - w / 2, 1 - w), w > 1 ? (1 - w) / 2 : 0), y: Math.max(0, Math.min(y - h / 2, 1 - h)), w, h };
    this.r = { b, fx: f.x, fy: f.y, fw: f.w }; this.zoom = 1 / h; return b;
  }
}
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), eyes = new Eyes(); let looked = -1e9, helped = -1e9, none = 0, asleep = 0, cost = { hand: 0, face: 0, pose: 0 }; const timed = (k, f) => { const t = performance.now(), r = f(); cost[k] += (performance.now() - t - cost[k]) * 0.08; return r; };
const found = (l, cut) => { if (!cut) miss.hand = l.length ? 0 : miss.hand + 1; return l; };
// Only "how open is this hand" survives. Individual fingers are never kept or sent.
const look = (frame, t, cut = null) => timed('hand', () => { const a = cut ? cut.w * eyes.a / cut.h : frame.width / frame.height; return found(M.hand.detectForVideo(cut ? eyes.cut(frame, cut, 'hand') : turn('hand', frame), t).landmarks, cut).map((l) => {
  const d = (p, q) => Math.hypot((l[p].x - l[q].x) * a, l[p].y - l[q].y), palm = d(0, 9) || 1e-6, h = { x: l[0].x, y: l[0].y, px: (l[0].x + l[5].x + l[17].x) / 3, py: (l[0].y + l[5].y + l[17].y) / 3, s: Math.max(d(0, 9), d(5, 17) * 1.35), open: ([8, 12, 16, 20].reduce((s, i) => s + d(0, i), 0) / 4) / palm };
  if (cut) { for (const [k, o, z] of [['x', 'x', 'w'], ['px', 'x', 'w'], ['y', 'y', 'h'], ['py', 'y', 'h']]) h[k] = cut[o] + h[k] * cut[z]; h.s *= cut.h; } return h;
}); });
const seen = (p) => (p.visibility ?? 1) > 0.5 && p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1;
/**
 * Zombies and blast: hands in every picture, sent off at once, then the face about 12 times a second. The body is a helper: once a second, and in every fourth picture while there is no face (turned sideways, or far away: then the
 * face detector learns where to look closely). Never more than one picture is waiting (src/tracking.js), so nothing here can fall behind.
 */
function play(frame, t) {
  eyes.a = frame.width / frame.height; let l, face, lm, sent = false; const due = t - looked > 70 + cl((cost.hand + cost.face - 30) * 1.2, 0, 60); /* a slow device looks at the face less often, so that hands stay quick */ if (M.hand) { l = look(frame, t, eyes.reach(t)); if (due && M.face) { postMessage({ t, hands: l, play: true, more: true }); sent = true; } }
  if (due && M.face) { looked = t; face = timed('face', () => eyes.face(M.face, frame, t)); } none = eyes.on ? 0 : none + 1;
  if (none ? none % 4 === 0 : t - helped > 1000 + cost.pose * 12) { if (M.pose) { helped = t; const r = timed('pose', () => body(frame, t)).landmarks[0]; lm = r || null; if (r) eyes.hint(r, t); } else want('pose'); } if (!M.face) { now = ['hand', 'face', 'pose']; /* the game has changed: what it needs may come at once */ want('face'); } if (!M.hand) want('hand');
  postMessage({ t, hands: sent ? undefined : l, face, lm, play: true, cost: n++ % 30 ? undefined : { ...cost, how: { ...how }, zoom: eyes.zoom } });
}
/** undefined always means "did not look", and null or [] "looked, and nobody was there". */
onmessage = async ({ data }) => {
  if (data.init) return init(data).catch((e) => postMessage(sorry(e)));
  const { frame, t } = data; let l; dim = !!data.dim;
  try {
    if (data.play) { asleep = 0; return play(frame, t); } if (!asleep++) eyes.reset();
    if (data.hands && M.hand) { // games played with bare hands need speed: look at nothing else, unless no hand can be found
      l = look(frame, t); gone = l.length ? 0 : gone + 1; if (gone < 8 || gone % 3) return postMessage({ t, hands: l, only: true });
    }
    if (!M.pose) { want('pose'); return postMessage({ t, hands: l || (M.hand ? look(frame, t) : undefined), only: true }); } // still being set up
    // The body in every picture, the hands in every third; in every one as soon as no wrist has been seen for 0.2 s, because then a hand may be all there is
    const r = timed('pose', () => body(frame, t)), lm = r.landmarks[0] || null; if (lm && [15, 16].some((i) => seen(lm[i]))) wristAt = t; if (M.hand && !l && (t - wristAt > 200 || n % 3 === 0)) l = look(frame, t);
    postMessage({ t, lm, wl: r.worldLandmarks[0], hands: l, cost: n++ % 30 ? undefined : { ...cost, how: { ...how } } });
  } catch (e) { postMessage({ t, soft: String(e) }); } finally { frame.close(); }
};
