// Starts the game. (The line to the server has been opened before that, by public/line.js.)
const store = (k, v) => { try { if (v === undefined) return sessionStorage[k]; sessionStorage[k] = v; } catch {} };
const playing = () => { const a = globalThis.__app; return !!a?.game && !a.game.over; };
/** A new version went live and the old pieces are gone: fetch the new page, once a minute at most. Never in the middle of a match, and only once the server answers: while it restarts, a reload would end on an error page that nobody comes back from. If the page does not come from home (src/line.js), it is the page itself that has to answer. */
addEventListener('vite:preloadError', () => { if (playing() || Date.now() - (+store('fd_new') || 0) < 60000) return; fetch(document.querySelector('meta[name=line]') ? '/' : '/healthz', { cache: 'no-store' }).then((r) => { if (!r.ok || playing()) return; store('fd_new', Date.now()); again(); }).catch(() => {}); });
const sheet = () => new Promise((ok) => { const l = document.querySelector('body link[rel=stylesheet]'); if (!l || l.sheet) return ok(); l.onload = l.onerror = ok; setTimeout(ok, 6000); });
const page = document.readyState === 'loading' ? new Promise((ok) => document.addEventListener('readystatechange', ok, { once: true })) : null;
const cover = () => document.querySelector('#boot');
/** Fetch the page once more. What somebody has already chosen on it is still chosen afterwards (public/line.js). */
const again = () => { store('fd_pick', document.querySelector('#boot input:checked')?.value || ''); location.reload(); };
/** The game that was chosen on the cover has begun: a lesson or both faces. These come with a curtain of their own, and behind it the cover goes. */
const begun = (a = globalThis.__app) => a?.guide || a?.wait || a?.game;
/** Three frames after the world has its shaders (src/world.js: `fresh` and `prep`), or seven seconds, whichever is first. Only seconds in which somebody can see the page count: in a tab behind another one nothing is drawn, and the cover would be gone before the town is there. Nothing counts either while there is no town or room yet, because somebody who chose early is still reading the question; and the cover is not pulled away from under a finger that is just pressing a game or the cat, nor while the cat is moving. */
const drawn = () => new Promise((ok) => { let n = 3, s = 0; const there = (a = globalThis.__app) => a?.town || a?.room, end = () => { clearInterval(t); ok(); }, t = setInterval(() => { if (!document.hidden && there() && ++s >= 28) end(); }, 250), f = () => { const w = globalThis.__app?.world; if (begun()) return setTimeout(end, w?.calm ? 170 : 360); if (there() && !w?.fresh && !w?.prep && !document.querySelector('#boot :active,#boot:is([data-s=puff],[data-s=whizz],[data-s=dizzy])')) n--; if (n > 0) requestAnimationFrame(f); else end(); }; f(); });
/** The town's four buttons take over from the ones on the cover: the same wobble at the same moment, and whoever stood on one with the keyboard still does. */
const meet = (c) => { try { const all = (e) => [...e.querySelectorAll('.play .big')], to = all(document.querySelector('#game-ui')), on = document.activeElement; all(c).forEach((b, i) => { const x = b.getAnimations()[0], y = to[i]?.getAnimations()[0]; if (x && y) y.startTime = x.startTime; if (b.contains(on)) to[i]?.focus({ preventScroll: true }); }); } catch {} };
/** The pictures on the four buttons: a hundred kilobytes that nobody needs in order to press one. They are asked for when all the code is here and the phone is busy starting it, so they never stand in its way; the town finds them ready. Somebody who has chosen has better things coming over the line. */
const dress = () => { if (cover()?.matches('.guest') || document.querySelector('#boot input:checked') || navigator.connection?.saveData) return; for (const r of document.querySelectorAll('#boot input')) r.insertAdjacentHTML('afterend', `<span class="act"><img src="/art/${r.value}-0.png" alt=""></span>`); };
/** The cover stays until the town has really been drawn, so nobody ever sees a half-built or empty screen. */
async function start() {
  await page; await sheet(); dress();
  try { await import('./main.js'); await drawn(); const c = cover(); if (!c || begun()) return c?.remove(); meet(c); c.classList.add('off'); setTimeout(() => c.remove(), 320); }
  catch (e) { (globalThis.reportError || console.error)(e); /* so that src/stats.js hears of it */ const c = cover(); if (document.querySelector('.modal')) return c?.remove(); if (c) { c.classList.add('lost'); c.querySelector('p').textContent = 'The line dropped. Tap to try again.'; c.onclick = again; } }
}
start();
/** Body tracking is big. Someone who has used the camera before will want it again, so it comes over quietly once the town is up; then the camera starts in a moment. */
const seen = () => { try { return JSON.parse(localStorage.fd_cam) === 'on'; } catch { return false; } };
addEventListener('load', () => setTimeout(() => { if (!seen() || navigator.connection?.saveData) return; const idle = globalThis.requestIdleCallback || setTimeout; idle(async () => { try { const m = await import('./models.js'); await m.stock(__MP__); } catch {} }); }, 6000));
