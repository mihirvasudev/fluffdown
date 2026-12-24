// The body, hand and face models, and where to keep them. Shared by the tracker worker and the page, so whoever fetches them first, fetches them once.
const M = 'https://storage.googleapis.com/mediapipe-models/', SHELF = 'fd-models-1';
export const POSE = `${M}pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task`, HAND = `${M}hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`, FACE = `${M}face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite`; // the last one is small: 0.2 MB
/** Google lets browsers keep these 14 MB for one hour only. Each address holds one fixed version, so we keep our own copy for good. */
export async function model(url) {
  let c = null; try { c = await caches.open(SHELF); const hit = await c.match(url); if (hit) return new Uint8Array(await hit.arrayBuffer()); } catch {}
  const r = await fetch(url); if (!r.ok) throw new Error(`model ${r.status}`); const b = await r.arrayBuffer(); try { await c?.put(url, new Response(b.slice(0), { headers: { 'content-type': 'application/octet-stream' } })); } catch {} return new Uint8Array(b);
}
/** One after the other and at low priority: this must never get in the way of play. */
export async function stock(mp) { for (const f of ['js', 'wasm']) await (await fetch(`${mp}/vision_wasm_module_internal.${f}`, { priority: 'low' })).arrayBuffer(); for (const u of [FACE, HAND, POSE]) await model(u); }
