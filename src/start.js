// The loading picture (index.html) has the town's four buttons on it, long before the game is here. Whoever has pressed one goes straight on: first the game, and the town when they come back from it.
import './start.css';
const $ = (s) => document.querySelector(s);
/** play: what a tap on the same button in town does. home: the town. line: opens the line to the server, as the town would. Returns true if somebody has chosen, and then nobody else has to open the town. */
export function early(app, play, home, line) {
  const c = $('#boot'), on = () => c?.querySelector('input:checked')?.value; let g = on();
  const go = () => { app.tally?.early(); app.audio.unlock(); c.classList.add('q'); c.inert = true; play(g); }; // .q: the question stands in front of the picture
  c?.addEventListener('change', () => { g = on(); go(); }); // the town was already being built behind the picture
  if (!g) return false;
  app.early = true; line(); go();
  // The picture stays behind the question, because there is no town yet. As soon as nothing is left in front of it, somebody has turned back.
  const back = (e) => { if (e.target.closest?.('[data-back]')) app.going = 0; }, stop = () => { clearInterval(t); document.removeEventListener('click', back, true); }; document.addEventListener('click', back, true);
  const t = setInterval(() => {
    if (app.town || app.room || app.guide || app.game || app.wait) return stop(); if (app.mode !== 'home' || app.seeking || $('.modal') || performance.now() < (app.going || 0)) return;
    stop(); c.querySelectorAll('input').forEach((r) => { r.checked = false; r.parentNode.classList.remove('on'); }); delete c.dataset.g; c.classList.remove('q'); c.inert = false; c.querySelector('p').textContent = 'Waking up the town…'; home();
  }, 100);
  return true;
}
