// What stands round the picture of each new zombie world, and is the same for all of them: the note and the house in the corner, the two ways to play, and after the end a small way on.
const $ = (s) => document.querySelector(s), make = (tag, cls, html, say) => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; if (say) e.setAttribute('aria-label', say); return e; };
const HOUSE = '<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 20 20 7l14 13M10 17v16h20V17M17 33v-9h6v9"/></svg>';
/** The note switches the sound off, for every one of these worlds and also the next time. The house leads back to the town at any time. But in the middle of a game (busy) one stray tap must not throw anybody out: at the first one the house only grows and wiggles, and a second one within three seconds leaves. Without a net it only wiggles, because the town could not come. */
export function corner(SPOKEN, sound, busy = () => false) {
  const mute = make('button', 'pg-mute', '♪', SPOKEN.mute), home = make('a', 'pg-home', HOUSE, SPOKEN.back); mute.setAttribute('aria-pressed', 'false'); home.href = '/'; $('#hud').append(mute, home);
  const quiet = (m) => { mute.setAttribute('aria-pressed', m); sound.mute(m); }; try { if (localStorage.fd_hush === '1') quiet(true); } catch { /* no memory here */ }
  mute.onclick = () => { const m = mute.getAttribute('aria-pressed') !== 'true'; quiet(m); try { if (m) localStorage.fd_hush = '1'; else delete localStorage.fd_hush; } catch { /* no memory here */ } };
  let sure = 0; const calm = () => { clearTimeout(sure); sure = 0; home.classList.remove('sure'); home.setAttribute('aria-label', SPOKEN.back); };
  home.onclick = (e) => { const far = navigator.onLine === false; if (!far && (!busy() || sure)) { calm(); return; } e.preventDefault(); calm(); void home.offsetWidth; /* so that it wiggles again */ home.classList.add('sure'); if (!far) home.setAttribute('aria-label', SPOKEN.sure); sure = setTimeout(calm, 3000); };
}
/** Fingers or camera: the two buttons under the big one. What was chosen in the town is chosen here as well, and what was chosen in the world before (its way on says so behind the #), so Play is all there is to press. pick(way): somebody has pressed one of them here. */
export function ways(WAYS, pick) {
  const box = $('#ways'), W = { way: '', mark(w) { W.way = w; for (const x of box.children) { x.classList.toggle('on', x.dataset.w === w); x.setAttribute('aria-pressed', x.dataset.w === w); } } }; let w = /^#(fingers|camera)$/.exec(location.hash)?.[1];
  box.innerHTML = `<button data-w="fingers">${matchMedia('(pointer:coarse)').matches ? WAYS.thumb : WAYS.mouse}</button><button data-w="camera">${WAYS.camera}</button>`; try { w ||= JSON.parse(localStorage.fd_cam || '""') === 'on' && 'camera'; } catch { /* no memory here */ } W.mark(w || 'fingers');
  box.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; W.mark(b.dataset.w); pick(W.way); }; return W;
}
/** The end page comes in the middle of somebody's tapping. For a moment its buttons are not there yet: otherwise the next tap would begin a new game, and he would never have seen the end. */
export const SOON = 1200;
export function settle(front) { front.classList.add('soon'); setTimeout(() => front.classList.remove('soon'), SOON); }
/** After the end: a small way on to another world. It stands beside the buttons of the front page (page.css) and takes the way of playing along. */
export function onward(page, name, W) { if ($('.pg-next')) return; const a = make('a', 'pg-next', `<b>${name}</b>`); a.href = page; a.onclick = () => { a.href = `${page}#${W.way}`; }; $('#front').append(a); }
