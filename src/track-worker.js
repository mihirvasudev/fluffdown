// Runs body + hand tracking off the main thread. Frames arrive, numbers leave, frames are closed.
import { FilesetResolver, PoseLandmarker, HandLandmarker } from '@mediapipe/tasks-vision';
const M = 'https://storage.googleapis.com/mediapipe-models/';
let pose, hand, n = 0, hands = [];
async function init(origin) {
  const fs = await FilesetResolver.forVisionTasks(`${origin}/mp`, true);
  const make = async (K, path, o) => { for (const delegate of ['GPU', 'CPU']) try { return await K.createFromOptions(fs, { baseOptions: { modelAssetPath: M + path, delegate }, runningMode: 'VIDEO', ...o }); } catch (e) { if (delegate === 'CPU') throw e; } };
  pose = await make(PoseLandmarker, 'pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', { numPoses: 1, minPoseDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
  postMessage({ ready: true });
  try { hand = await make(HandLandmarker, 'hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', { numHands: 2 }); } catch { /* hands are a bonus: body tracking works without */ }
}
onmessage = async ({ data }) => {
  if (data.init) return init(data.init).catch((e) => postMessage({ error: String(e?.message || e) }));
  const { frame, t } = data;
  try {
    const r = pose.detectForVideo(frame, t);
    if (hand && n++ % 3 === 0) {
      // Only "how open is this hand" survives. Individual fingers are never kept or sent.
      hands = hand.detectForVideo(frame, t).landmarks.map((l) => {
        const d = (a, b) => Math.hypot(l[a].x - l[b].x, (l[a].y - l[b].y) * 0.75), palm = d(0, 9) || 1e-6;
        return { x: l[0].x, y: l[0].y, open: ([8, 12, 16, 20].reduce((s, i) => s + d(0, i), 0) / 4) / palm };
      });
    }
    postMessage({ t, lm: r.landmarks[0], wl: r.worldLandmarks[0], hands });
  } catch (e) { postMessage({ t, soft: String(e) }); } finally { frame.close(); }
};
