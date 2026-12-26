// Everything a phone needs when it is propped on a shelf and you are two metres away.
export const isPhone = matchMedia('(pointer:coarse)').matches;
let lock = null, want = false;
const hold = async () => { if (!want || lock || document.hidden) return; try { lock = await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => { lock = null; }); } catch { lock = null; } };
document.addEventListener('visibilitychange', hold);
/** Dancing never touches the glass, so without this the screen would dim mid-song. */
export function stayAwake(on) { want = on; if (on) hold(); else { lock?.release().catch(() => {}); lock = null; } }
export function goFull() { if (isPhone && !document.fullscreenElement && !matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); }
/** Only where the device can, and never for people who asked for less motion. A long pattern is not cut short by a small tap. */
let till = 0; const calm = matchMedia('(prefers-reduced-motion:reduce)');
export const buzz = (ms) => { if (!isPhone || calm.matches || !navigator.vibrate) return; const t = performance.now(), long = Array.isArray(ms); if (!long && ms < 45 && t < till) return; if (long) till = t + ms.reduce((a, b) => a + b, 0); navigator.vibrate(ms); };
/** Whole body: one hand clearly above the shoulder. Bare hand: a still, open palm. */
export const raised = (t) => (t.see === 'hand' ? !!t.hands?.guard : t.ok && [0, 6].some((o) => t.pose[o + 1] > 0.4 && t.pose[o + 4] > 0.6));
/** Press a button by holding a hand up. The hand has to come down first, so a victory pose never counts. */
export function handsFree(btn, tracker, secs = 1) {
  let t = 0, armed = false, last = performance.now(); btn.classList.add('hf');
  const step = (now) => { if (!btn.isConnected) return; const dt = Math.min(0.1, (now - last) / 1000), up = raised(tracker); last = now; if ((tracker.ok || tracker.see === 'hand') && !up) armed = true; t = armed && up && !btn.disabled ? t + dt : Math.max(0, t - dt * 2); btn.style.setProperty('--p', Math.min(1, t / secs)); if (t >= secs) { btn.click(); return; } requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
