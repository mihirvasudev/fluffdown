// Runs body + hand tracking off the main thread. Frames arrive, numbers leave, frames are closed.
import { FilesetResolver, PoseLandmarker, HandLandmarker } from '@mediapipe/tasks-vision';
import { model, POSE, HAND } from './models.js';
let pose, hand, gone = 0, n = 0, hands = [], fs; const got = {}, bring = (u) => (got[u] ||= model(u).catch((e) => { delete got[u]; throw e; }));
// MediaPipe's loader puts a "factory" on `self` and uses it up. A module only runs once, so for the second tracker (or the CPU after a failed GPU) it would be missing: put it back each time.
let factory; const make = async (K, url, o) => { const modelAssetBuffer = await bring(url); for (const delegate of ['GPU', 'CPU']) try { self.ModuleFactory = factory; return await K.createFromOptions(fs, { baseOptions: { modelAssetBuffer: modelAssetBuffer.slice(), delegate }, runningMode: 'VIDEO', ...o }); } catch (e) { if (delegate === 'CPU') throw e; } };
const makeHand = async () => { hand ||= await make(HandLandmarker, HAND, { numHands: 2 }); }, makePose = async () => { pose ||= await make(PoseLandmarker, POSE, { numPoses: 1, minPoseDetectionConfidence: 0.5, minTrackingConfidence: 0.5 }); };
/** Everything downloads side by side. What this game needs first is set up first, and play starts as soon as that one is ready; the other follows. */
async function init(origin, bare) {
  bring(POSE).catch(() => {}); bring(HAND).catch(() => {}); fs ||= await FilesetResolver.forVisionTasks(`${origin}${__MP__}`, true); factory ||= (await import(/* @vite-ignore */ fs.wasmLoaderPath)).default; let ok = false;
  if (bare) try { await makeHand(); ok = true; } catch {} // hands are a bonus: body tracking works without
  if (ok) { postMessage({ ready: true }); makePose().catch(() => {}); } else { await makePose(); postMessage({ ready: true }); makeHand().catch(() => {}); }
  got[POSE] = got[HAND] = undefined;
}
onmessage = async ({ data }) => {
  if (data.init) return init(data.init, data.hands).catch((e) => postMessage({ error: String(e?.message || e) }));
  const { frame, t } = data, a = frame.width / frame.height;
  // Only "how open is this hand" survives. Individual fingers are never kept or sent.
  const look = () => hand.detectForVideo(frame, t).landmarks.map((l) => {
    const d = (p, q) => Math.hypot((l[p].x - l[q].x) * a, l[p].y - l[q].y), palm = d(0, 9) || 1e-6;
    return { x: l[0].x, y: l[0].y, px: (l[0].x + l[5].x + l[17].x) / 3, py: (l[0].y + l[5].y + l[17].y) / 3, s: Math.max(d(0, 9), d(5, 17) * 1.35), open: ([8, 12, 16, 20].reduce((s, i) => s + d(0, i), 0) / 4) / palm };
  });
  let l = null; // what the hand tracker saw in this picture: it may only look once at each
  try {
    if (data.hands && hand) { // games played with bare hands need speed: look at nothing else, unless no hand can be found
      l = look(); gone = l.length ? 0 : gone + 1; if (gone < 8 || gone % 3) return postMessage({ t, hands: l, only: true });
    }
    if (!pose) return postMessage({ t, hands: l || (hand ? look() : []), only: true }); // still being set up
    const r = pose.detectForVideo(frame, t);
    const l0 = r.landmarks[0], wrists = l0 && [15, 16].some((i) => (l0[i].visibility ?? 1) > 0.5 && l0[i].x > 0 && l0[i].x < 1 && l0[i].y > 0 && l0[i].y < 1);
    if (hand && (!wrists || n++ % 3 === 0)) { // no wrist in view means someone is holding the phone close: then the hand is all there is, so look every time
      hands = l || look();
    }
    postMessage({ t, lm: r.landmarks[0], wl: r.worldLandmarks[0], hands });
  } catch (e) { postMessage({ t, soft: String(e) }); } finally { frame.close(); }
};
