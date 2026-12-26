// The Zombies menu: every way to meet them, each of them a picture. The fair with its horde is what everybody comes for, so it is by far the largest; then the duel, then the small games, which are pages of their own.
// This piece comes over when the town stands (stock in src/main.js), or with the tap. So a world more in here costs nobody a moment before the town is there.
import './monsters.css';
/** The small games beside it, each with one line that says what one does there: [card, page, name, line]. The first may be missing: vite.config.js looks whether its page is in this copy of the game. */
const WORLDS = [...(__HIDE__ ? [['dark', '/nobody-home.html', 'Nobody home!', 'Hide and seek']] : []), ['paper', '/your-turn.html', 'Your turn!', 'Lift and drop']];
/** What src/main.js lends: a window, the way out of it, the way into a match, and the moving pictures of the matches (act). They are lent and not imported: a second piece that imports what the town needs would cut the town into more files to wait for. */
export function monsters({ dialog, closeDialog, go, act }) {
  const card = (cls, at, pic, name, line) => `<button class="${cls}" ${at}>${pic}<b>${name}</b><small>${line}</small></button>`;
  const d = dialog(`<h2>Zombies!</h2><div class="mzs${WORLDS.length > 1 ? '' : ' one'}">${card('huge zombies', 'data-g="zombies"', '<img class="mob" src="/art/horde.png" alt="">', 'Blast zombies!', 'Team up and survive the night')}${card('huge blast', 'data-g="blast"', act('blast'), 'Blast each other!', 'You against a rival')}${WORLDS.map(([k, page, name, line]) => card(`mzw ${k}`, `data-page="${page}"`, '', name, line)).join('')}</div><button class="btn small" data-back>Back</button>`); d.classList.add('mz');
  d.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (!b.dataset.page) { closeDialog(); if (b.dataset.g) go(b.dataset.g); return; }
    b.classList.add('on'); addEventListener('pageshow', () => b.classList.remove('on'), { once: true }); location.assign(b.dataset.page); }; // the page takes a moment to come: until then one sees which card was pressed. Whoever comes back with the browser's button finds the menu as it was
}
