// Runs body + hand tracking off the main thread. Frames arrive, numbers leave, frames are closed.
import { FilesetResolver, PoseLandmarker, HandLandmarker } from '@mediapipe/tasks-vision';
const M = 'https://storage.googleapis.com/mediapipe-models/';
let pose, hand, gone = 0, n = 0, hands = [], fs;
const make = async (K, path, o) => { for (const delegate of ['GPU', 'CPU']) try { return await K.createFromOptions(fs, { baseOptions: { modelAssetPath: M + path, delegate }, runningMode: 'VIDEO', ...o }); } catch (e) { if (delegate === 'CPU') throw e; } };
async function init(origin) {
  fs ||= await FilesetResolver.forVisionTasks(`${origin}/mp`, true); pose ||= await make(PoseLandmarker, 'pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', { numPoses: 1, minPoseDetectionConfidence: 0.5, minTrackingConfidence: 0.5 }); postMessage({ ready: true });
  if (!hand) make(HandLandmarker, 'hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', { numHands: 2 }).then((k) => { hand = k; }, () => {}); // hands are a bonus: body tracking works without
}
onmessage = async ({ data }) => {
  if (data.init) return init(data.init).catch((e) => postMessage({ error: String(e?.message || e) }));
  const { frame, t } = data, a = frame.width / frame.height;
  // Only "how open is this hand" survives. Individual fingers are never kept or sent.
  const look = () => hand.detectForVideo(frame, t).landmarks.map((l) => {
    const d = (p, q) => Math.hypot((l[p].x - l[q].x) * a, l[p].y - l[q].y), palm = d(0, 9) || 1e-6;
    return { x: l[0].x, y: l[0].y, px: (l[0].x + l[5].x + l[17].x) / 3, py: (l[0].y + l[5].y + l[17].y) / 3, s: Math.max(d(0, 9), d(5, 17) * 1.35), open: ([8, 12, 16, 20].reduce((s, i) => s + d(0, i), 0) / 4) / palm };
  });
  try {
    if (data.hands && hand) { // games played with bare hands need speed: look at nothing else, unless no hand can be found
      const l = look(); gone = l.length ? 0 : gone + 1; if (gone < 8 || gone % 3) return postMessage({ t, hands: l, only: true });
    }
    const r = pose.detectForVideo(frame, t);
    const l0 = r.landmarks[0], wrists = l0 && [15, 16].some((i) => (l0[i].visibility ?? 1) > 0.5 && l0[i].x > 0 && l0[i].x < 1 && l0[i].y > 0 && l0[i].y < 1);
    if (hand && (!wrists || n++ % 3 === 0)) { // no wrist in view means someone is holding the phone close: then the hand is all there is, so look every time
      hands = look();
    }
    postMessage({ t, lm: r.landmarks[0], wl: r.worldLandmarks[0], hands });
  } catch (e) { postMessage({ t, soft: String(e) }); } finally { frame.close(); }
};
