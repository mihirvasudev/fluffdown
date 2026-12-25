// Starts the game. (The line to the server has been opened before that, by public/line.js.)
const store = (k, v) => { try { if (v === undefined) return sessionStorage[k]; sessionStorage[k] = v; } catch {} };
const playing = () => { const a = globalThis.__app; return !!a?.game && !a.game.over; };
/** A new version went live and the old pieces are gone: fetch the new page, once a minute at most. Never in the middle of a match, and only once the server answers: while it restarts, a reload would end on an error page that nobody comes back from. If the page does not come from home (src/line.js), it is the page itself that has to answer. */
addEventListener('vite:preloadError', () => { if (playing() || Date.now() - (+store('fd_new') || 0) < 60000) return; fetch(document.querySelector('meta[name=line]') ? '/' : '/healthz', { cache: 'no-store' }).then((r) => { if (!r.ok || playing()) return; store('fd_new', Date.now()); location.reload(); }).catch(() => {}); });
const sheet = () => new Promise((ok) => { const l = document.querySelector('body link[rel=stylesheet]'); if (!l || l.sheet) return ok(); l.onload = l.onerror = ok; setTimeout(ok, 6000); });
const page = document.readyState === 'loading' ? new Promise((ok) => document.addEventListener('readystatechange', ok, { once: true })) : null;
const cover = () => document.querySelector('#boot');
/** Three frames after the world has its shaders (src/world.js: `fresh` and `prep`), or seven seconds, whichever is first. Only seconds in which somebody can see the page count: in a tab behind another one nothing is drawn, and the cover would be gone before the town is there. */
const drawn = () => new Promise((ok) => { let n = 3, s = 0; const f = () => { const w = globalThis.__app?.world; if (!w || (!w.fresh && !w.prep)) n--; if (n > 0) requestAnimationFrame(f); else ok(); }; f(); const t = setInterval(() => { if (document.hidden || ++s < 28) return; clearInterval(t); ok(); }, 250); });
/** The cover stays until the town has really been drawn, so nobody ever sees a half-built or empty screen. */
async function start() {
  await page; await sheet();
  try { await import('./main.js'); await drawn(); const c = cover(); c?.classList.add('off'); setTimeout(() => c?.remove(), 320); }
  catch (e) { (globalThis.reportError || console.error)(e); /* so that src/stats.js hears of it */ const c = cover(); if (document.querySelector('.modal')) return c?.remove(); if (c) { c.querySelector('p').textContent = 'The line dropped. Tap to try again.'; c.style.pointerEvents = 'auto'; c.onclick = () => location.reload(); } }
}
start();
/** Body tracking is big. Someone who has used the camera before will want it again, so it comes over quietly once the town is up; then the camera starts in a moment. */
const again = () => { try { return JSON.parse(localStorage.fd_cam) === 'on'; } catch { return false; } };
addEventListener('load', () => setTimeout(() => { if (!again() || navigator.connection?.saveData) return; const idle = globalThis.requestIdleCallback || setTimeout; idle(async () => { try { const m = await import('./models.js'); await m.stock(__MP__); } catch {} }); }, 6000));
