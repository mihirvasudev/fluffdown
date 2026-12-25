// Where the eyes are. Pure: state in, camera out. All feeling of tilt, being flat and flying lives here; src/page/look.js only obeys.
import { EYE, APEX } from '../../shared/page.js';
const near = (dt, r) => 1 - Math.exp(-dt * r), lerp = (a, b, k) => a + (b - a) * k;
/** fov is the upright angle in degrees. top: how far from standing (0) to looking straight down (1). high: metres of the camera at the top, so that the whole drawing fits on this screen. */
export const newView = () => ({ x: 0, y: EYE, z: 0, yaw: 0, pitch: 0, roll: 0, fov: 60, top: 0, high: 30, aimX: 0, aimY: 0, tilt: 0, nod: -0.035, giddy: 0, way: 0, since: 9 });
/** Whoever swings to and fro gets giddy: the head follows more and more slowly, until he looks at one thing again. Hatching that races past must not flicker. Radians a second. */
const QUICK = 1.6, SLOW = 0.35, cl = (v, a, b) => Math.max(a, Math.min(b, v));
function neck(V, turn, dt, calm) { V.since += dt; V.giddy = Math.max(0, V.giddy - dt * 0.35); if (turn && turn !== V.way) { if (V.way) V.giddy = Math.min(3.5, V.giddy + (V.since < 0.4 ? 1.5 : V.since < 0.65 ? 1 : V.since < 1 ? 0.35 : 0)); V.way = turn; V.since = 0; } const k = cl(V.giddy - 0.9, 0, 1); return calm ? SLOW * (1 - 0.6 * k) : QUICK + (SLOW * 0.75 - QUICK) * k; }
export function see(V, S, aspect, dt) {
  const M = S.me, tall = aspect < 1, I = S.it, fly = S.phase === 'fly' || S.phase === 'vista' || S.phase === 'plunge'; V.fov = tall ? 80 : 60; const v = Math.tan(V.fov * Math.PI / 360), h = v * aspect; V.high = Math.max(25.5 / h, 21 / v);
  const k = !fly ? 0 : S.calm ? (S.phase === 'fly' ? S.pt > 0.75 : S.phase === 'vista' || S.pt < 0.65) ? 1 : 0 /* calm: a sheet of paper slides past, and behind it one is already up there (look.js) */ : Math.min(1, M.y / APEX), land = S.phase === 'land' || S.phase === 'empty', want = land ? 0.04 : S.phase === 'clack' && S.pt > 1.4 ? (tall ? -0.5 : -0.62) /* the red pen is drawing round your feet */ : I.mode === 'come' ? (tall ? 0.12 : 0.26) : S.fall.on ? (tall ? 0.06 : 0.12) : M.up || S.phase === 'clack' ? (tall ? 0.14 : 0.22) : 0;
  V.top = k * k * (3 - 2 * k); const flat = M.flat * M.flat * (3 - 2 * M.flat);
  V.x = lerp(M.x, 0, V.top); V.z = lerp(M.z, tall ? 11 : 0.4, V.top); V.y = lerp(EYE, 0.22, flat) + V.high * k; const way = (land ? 0 : M.yaw * (0.55 + 0.35 * (S.fall.on || S.phase === 'after' ? 1 : M.hand))) - V.yaw, most = neck(V, Math.abs(way) > 0.06 ? Math.sign(way) : 0, dt, S.calm) * dt; V.yaw += cl(way * near(dt, 9), -most, most); if (V.top > 0.5) V.yaw *= 1 - near(dt, 8);
  V.tilt += cl((want - V.tilt) * near(dt, 5), -most, most); V.nod += cl(((land ? 0 : M.pitch * 0.35) - V.nod) * near(dt, 25), -most, most); V.pitch = lerp(V.nod + V.tilt + flat * 0.45, -Math.PI / 2 + 0.001, V.top); V.roll = flat * 0.16 + (S.calm ? 0 : M.bonk * Math.sin(M.bonk * 9) * 0.05); if (!S.calm) V.y -= M.bonk * 0.18;
  // where the pen points, on the screen: -1 to 1
  V.aimX = Math.tan(M.yaw - V.yaw) / h; V.aimY = Math.tan(M.pitch - V.pitch) / v; return V;
}
